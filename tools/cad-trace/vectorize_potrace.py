"""
Convertio-style outline vectorization via potracer (Potrace).

Returns closed LWPOLYLINE entities in image coordinates (Y-down).
"""
from __future__ import annotations

import math
from typing import Any

import cv2
import numpy as np

try:
    import potrace
except ImportError as exc:  # pragma: no cover
    raise ImportError("potracer package required (pip install potracer)") from exc


def prep_gray(
    gray: np.ndarray,
    *,
    threshold: int | None = None,
    suppress_light: bool = True,
) -> np.ndarray:
    """
    Prepare grayscale for Potrace Bitmap.

    potracer.Bitmap thresholds (arr > 255*blacklevel) then inverts, so dark ink
    must stay LOW and background HIGH (normal grayscale polarity).
    """
    out = gray.copy()
    if suppress_light:
        # Lift faint watermark / grey ink toward white
        ink_pixels = out[out < 250]
        if ink_pixels.size:
            p = float(np.percentile(ink_pixels, 40))
            light_cut = max(int(p) + 30, 170)
            out = np.where(out > light_cut, 255, out).astype(np.uint8)

    # Optional hard threshold → high-contrast gray (ink=0, bg=255)
    if threshold is not None and 1 <= int(threshold) <= 254:
        # UI 15–90: higher = fewer marks (stricter → more white)
        t = int(40 + (90 - int(threshold)) * 1.8)
        t = max(40, min(220, t))
        _, inv = cv2.threshold(out, t, 255, cv2.THRESH_BINARY_INV)
        out = np.where(inv > 0, 0, 255).astype(np.uint8)
    return out


def blacklevel_from_threshold(threshold: int | None) -> float:
    """Map UI sensitivity to Potrace blacklevel (default 0.5)."""
    if threshold is None:
        return 0.5
    # 15 → more ink (lower blacklevel), 90 → less ink (higher)
    t = max(15, min(90, int(threshold)))
    return 0.35 + (t - 15) / 75.0 * 0.35  # 0.35 … 0.70


def _bezier_point(p0, c1, c2, p1, t: float):
    u = 1.0 - t
    return (
        u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
        u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
    )


def _sample_curve(curve, bezier_steps: int = 6) -> list[tuple[float, float]]:
    pts: list[tuple[float, float]] = []
    start = curve.start_point
    cur = (float(start.x), float(start.y))
    pts.append(cur)

    for seg in curve.segments:
        end = (float(seg.end_point.x), float(seg.end_point.y))
        if getattr(seg, "is_corner", False):
            c = (float(seg.c.x), float(seg.c.y))
            pts.append(c)
            pts.append(end)
            cur = end
        else:
            c1 = (float(seg.c1.x), float(seg.c1.y))
            c2 = (float(seg.c2.x), float(seg.c2.y))
            for i in range(1, bezier_steps + 1):
                t = i / float(bezier_steps)
                pts.append(_bezier_point(cur, c1, c2, end, t))
            cur = end
    return pts


def _poly_area(pts: list[tuple[float, float]]) -> float:
    if len(pts) < 3:
        return 0.0
    a = 0.0
    for i in range(len(pts)):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % len(pts)]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5


def _poly_perimeter(pts: list[tuple[float, float]], closed: bool = True) -> float:
    if len(pts) < 2:
        return 0.0
    L = 0.0
    n = len(pts)
    lim = n if closed else n - 1
    for i in range(lim):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        L += math.hypot(x2 - x1, y2 - y1)
    return L


def simplify_polyline(
    pts: list[tuple[float, float]],
    epsilon: float,
) -> list[tuple[float, float]]:
    if len(pts) < 3 or epsilon <= 0:
        return pts
    arr = np.array(pts, dtype=np.float32).reshape(-1, 1, 2)
    approx = cv2.approxPolyDP(arr, float(epsilon), True)
    out = [(float(p[0][0]), float(p[0][1])) for p in approx]
    return out if len(out) >= 3 else pts


def vectorize_outlines(
    gray: np.ndarray,
    *,
    threshold: int | None = None,
    turdsize: int = 2,
    opttolerance: float = 0.2,
    simplify: float = 0.25,
    min_area: float = 2.0,
    min_perimeter: float = 8.0,
    suppress_light: bool = True,
    hard_binarize: bool = False,
    bezier_steps: int = 6,
) -> list[dict[str, Any]]:
    """
    Potrace outline paths → closed LWPOLYLINE entities (image Y-down).

    Matching Convertio: feed grayscale (dark=ink) directly into Potrace.
    """
    # Default: soft prep (watermark lift) without hard threshold — Convertio-like.
    # hard_binarize only when UI explicitly needs aggressive cleanup.
    if hard_binarize:
        work = prep_gray(gray, threshold=threshold, suppress_light=suppress_light)
        bl = 0.5
    else:
        work = prep_gray(gray, threshold=None, suppress_light=suppress_light)
        bl = blacklevel_from_threshold(threshold)

    bm = potrace.Bitmap(work, blacklevel=bl)
    path = bm.trace(
        turdsize=max(0, int(turdsize)),
        opttolerance=float(opttolerance),
        opticurve=True,
    )

    entities: list[dict[str, Any]] = []
    for curve in path.curves:
        pts = _sample_curve(curve, bezier_steps=bezier_steps)
        if len(pts) < 3:
            continue
        if math.hypot(pts[0][0] - pts[-1][0], pts[0][1] - pts[-1][1]) < 0.5:
            pts = pts[:-1]
        pts = simplify_polyline(pts, simplify)
        area = _poly_area(pts)
        peri = _poly_perimeter(pts, closed=True)
        if area < float(min_area) and peri < float(min_perimeter):
            continue
        if peri < float(min_perimeter) * 0.4:
            continue
        entities.append(
            {
                "type": "LWPOLYLINE",
                "closed": True,
                "points": [[round(x, 3), round(y, 3)] for x, y in pts],
            }
        )

    entities.sort(key=lambda e: -_poly_area([(p[0], p[1]) for p in e["points"]]))
    return entities


def paint_white_boxes(gray: np.ndarray, boxes: list) -> np.ndarray:
    """Erase normalized ignore boxes (and OCR regions) before tracing."""
    if not boxes:
        return gray
    out = gray.copy()
    h, w = out.shape[:2]
    for b in boxes:
        try:
            x, y = float(b.get("x", 0)), float(b.get("y", 0))
            bw, bh = float(b.get("w", 0)), float(b.get("h", 0))
        except (TypeError, ValueError, AttributeError):
            continue
        if bw <= 1.5 and bh <= 1.5 and x <= 1.5 and y <= 1.5:
            x1, y1 = int(x * w), int(y * h)
            x2, y2 = int((x + bw) * w), int((y + bh) * h)
        else:
            x1, y1 = int(x), int(y)
            x2, y2 = int(x + bw), int(y + bh)
        x1, y1 = max(0, min(w, x1)), max(0, min(h, y1))
        x2, y2 = max(0, min(w, x2)), max(0, min(h, y2))
        if x2 > x1 and y2 > y1:
            out[y1:y2, x1:x2] = 255
    return out


# Back-compat alias used by older callers
def binarize_ink(gray: np.ndarray, *, threshold: int | None = None, suppress_light: bool = True) -> np.ndarray:
    g = prep_gray(gray, threshold=threshold if threshold is not None else 50, suppress_light=suppress_light)
    return np.where(g < 128, 255, 0).astype(np.uint8)
