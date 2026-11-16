"""
Hybrid refine on top of Potrace outlines:
- Promote near-circular closed polylines → CIRCLE
- Optional OCR: erase text blobs before re-trace, or emit TEXT entities
"""
from __future__ import annotations

import math
from typing import Any

import cv2
import numpy as np


def _poly_area(pts: list[list[float]]) -> float:
    if len(pts) < 3:
        return 0.0
    a = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        a += x1 * y2 - x2 * y1
    return abs(a) * 0.5


def fit_circle_to_points(pts: list[list[float]]) -> tuple[float, float, float, float] | None:
    """Algebraic circle fit. Returns (cx, cy, r, rmse) or None."""
    if len(pts) < 8:
        return None
    arr = np.asarray(pts, dtype=np.float64)
    x = arr[:, 0]
    y = arr[:, 1]
    A = np.column_stack([2 * x, 2 * y, np.ones_like(x)])
    b = x * x + y * y
    try:
        sol, _, _, _ = np.linalg.lstsq(A, b, rcond=None)
    except np.linalg.LinAlgError:
        return None
    cx, cy = float(sol[0]), float(sol[1])
    r2 = float(sol[2]) + cx * cx + cy * cy
    if r2 <= 4:
        return None
    r = math.sqrt(r2)
    if r < 4 or r > 5000:
        return None
    dists = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
    rmse = float(np.sqrt(np.mean((dists - r) ** 2)))
    return cx, cy, r, rmse


def circularity_score(pts: list[list[float]]) -> float:
    """1.0 = perfect circle (4πA / P²)."""
    if len(pts) < 5:
        return 0.0
    area = _poly_area(pts)
    peri = 0.0
    n = len(pts)
    for i in range(n):
        peri += math.hypot(pts[(i + 1) % n][0] - pts[i][0], pts[(i + 1) % n][1] - pts[i][1])
    if peri <= 1e-6:
        return 0.0
    return float(4.0 * math.pi * area / (peri * peri))


def promote_circles(
    entities: list[dict[str, Any]],
    *,
    min_circ: float = 0.88,
    max_rmse_frac: float = 0.035,
    min_r: float = 8.0,
) -> list[dict[str, Any]]:
    """Replace highly circular closed polylines with CIRCLE entities."""
    out: list[dict[str, Any]] = []
    for ent in entities:
        if ent.get("type") != "LWPOLYLINE" or not ent.get("closed"):
            out.append(ent)
            continue
        pts = ent.get("points") or []
        if len(pts) < 10:
            out.append(ent)
            continue
        circ = circularity_score(pts)
        if circ < min_circ:
            out.append(ent)
            continue
        fit = fit_circle_to_points(pts)
        if fit is None:
            out.append(ent)
            continue
        cx, cy, r, rmse = fit
        if r < min_r or rmse > max_rmse_frac * r:
            out.append(ent)
            continue
        out.append(
            {
                "type": "CIRCLE",
                "cx": round(cx, 3),
                "cy": round(cy, 3),
                "r": round(r, 3),
            }
        )
    return out


def detect_text_boxes(
    gray: np.ndarray,
    *,
    min_area: float = 80.0,
    max_area_frac: float = 0.08,
) -> list[dict[str, Any]]:
    """
    Heuristic text/dimension blob boxes (absolute pixel coords).
    Uses connected components on ink; filters by size/aspect.
    """
    blur = cv2.GaussianBlur(gray, (3, 3), 0)
    _, inv = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    h, w = inv.shape[:2]
    max_area = max_area_frac * w * h
    n, labels, stats, _ = cv2.connectedComponentsWithStats(inv, connectivity=8)
    boxes: list[dict[str, Any]] = []
    for i in range(1, n):
        x, y, bw, bh, area = stats[i]
        if area < min_area or area > max_area:
            continue
        if bw < 4 or bh < 6:
            continue
        aspect = bw / float(bh)
        # text-ish: not huge solid fills; moderate aspect or tall thin dims
        if aspect > 12 or (1 / aspect if aspect else 99) > 12:
            continue
        # skip very large near-full-width strokes (ground lines etc.)
        if bw > 0.55 * w and bh < 8:
            continue
        # density: text CC usually sparse relative to bbox
        roi = inv[y : y + bh, x : x + bw]
        dens = float(np.count_nonzero(roi)) / max(1, bw * bh)
        if dens > 0.72:
            # solid block — likely geometry fill / thick line, keep
            continue
        pad = 2
        boxes.append(
            {
                "x": float(max(0, x - pad)),
                "y": float(max(0, y - pad)),
                "w": float(min(w - x, bw + 2 * pad)),
                "h": float(min(h - y, bh + 2 * pad)),
                "abs": True,
            }
        )
    return boxes


def ocr_boxes_to_text_entities(
    gray: np.ndarray,
    boxes: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Best-effort Tesseract OCR → TEXT entities. Empty if tesseract missing."""
    try:
        import pytesseract
    except ImportError:
        return []

    ents: list[dict[str, Any]] = []
    h, w = gray.shape[:2]
    for b in boxes:
        x, y, bw, bh = int(b["x"]), int(b["y"]), int(b["w"]), int(b["h"])
        x2, y2 = min(w, x + bw), min(h, y + bh)
        if x2 <= x or y2 <= y:
            continue
        roi = gray[y:y2, x:x2]
        if roi.size < 20:
            continue
        try:
            txt = pytesseract.image_to_string(roi, config="--psm 7").strip()
        except Exception:  # noqa: BLE001
            continue
        txt = " ".join(txt.split())
        if not txt or len(txt) > 48:
            continue
        # filter garbage
        if sum(ch.isalnum() for ch in txt) < max(1, len(txt) // 3):
            continue
        height_cad = max(8.0, float(bh) * 0.85)
        ents.append(
            {
                "type": "TEXT",
                "x": float(x),
                "y": float(y + bh),  # image baseline-ish (bottom of box)
                "height": height_cad,
                "text": txt,
            }
        )
    return ents


def merge_ignore_and_text_boxes(
    ignore_boxes: list,
    text_boxes: list[dict[str, Any]],
    width: int,
    height: int,
) -> list[dict[str, Any]]:
    """Normalize all erase regions to 0–1 boxes for paint_white_boxes."""
    out: list[dict[str, Any]] = []
    for b in ignore_boxes or []:
        out.append(b)
    for b in text_boxes:
        if b.get("abs"):
            out.append(
                {
                    "x": b["x"] / width,
                    "y": b["y"] / height,
                    "w": b["w"] / width,
                    "h": b["h"] / height,
                }
            )
        else:
            out.append(b)
    return out
