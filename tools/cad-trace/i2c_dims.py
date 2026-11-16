"""
Image2CAD-inspired dimension detection: arrows, dim leaders, dimensional text.

Ported/adapted from Image2CAD (Apache-2.0) ArrowHeadsFeature, DimensionalLines
heuristics, and TextsFeature — without the full FeatureManager dependency tree.

Returns entities in image coordinates (Y-down) plus erase boxes for Potrace cleanup.
"""
from __future__ import annotations

import math
from typing import Any

import cv2
import numpy as np


def _scale_factor(h: int, w: int) -> float:
    # Image2CAD area band (~35–70) assumed ~500–800px drawings
    return max(0.35, min(h, w) / 550.0)


def detect_arrows(bgr: np.ndarray) -> list[dict[str, Any]]:
    """
    ArrowHeadsFeature.Detect + triangle approximation for filled arrowheads.

    CAD dims often weld the arrowhead into the leader stroke — erode thin lines
    first so solid triangular tips remain as separate contours.
    """
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY) if bgr.ndim == 3 else bgr
    h, w = gray.shape[:2]
    s = _scale_factor(h, w)
    area_lo = 8.0 * s * s
    area_hi = 280.0 * s * s

    _, thr = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
    kernel = np.ones((2, 2), np.uint8)
    blackhat = cv2.morphologyEx(thr, cv2.MORPH_BLACKHAT, kernel)
    inv = cv2.bitwise_not(thr)
    arrows_img = cv2.subtract(inv, blackhat)
    k3 = np.ones((3, 3), np.uint8)
    eroded = cv2.erode(arrows_img, k3)
    dilated = cv2.dilate(eroded, k3)

    _, ink = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    ink = cv2.morphologyEx(ink, cv2.MORPH_OPEN, kernel)
    # Kill thin leaders; filled arrowheads survive 1–2 erosions
    ink_erode1 = cv2.erode(ink, k3, iterations=1)
    ink_erode2 = cv2.erode(ink, k3, iterations=2)
    # Subtract long open strokes → leftover compact tips + digits
    hk = cv2.getStructuringElement(cv2.MORPH_RECT, (max(15, int(22 * s)), 1))
    vk = cv2.getStructuringElement(cv2.MORPH_RECT, (1, max(15, int(22 * s))))
    long_lines = cv2.bitwise_or(
        cv2.morphologyEx(ink, cv2.MORPH_OPEN, hk),
        cv2.morphologyEx(ink, cv2.MORPH_OPEN, vk),
    )
    heads = cv2.subtract(ink, long_lines)
    heads = cv2.morphologyEx(heads, cv2.MORPH_OPEN, kernel)

    arrows: list[dict[str, Any]] = []
    seen: list[tuple[float, float]] = []

    def _add(cx, cy, x, y, bw, bh, area):
        for sx, sy in seen:
            if math.hypot(cx - sx, cy - sy) < max(6.0, 8.0 * s):
                return
        pad = max(3, int(4 * s))
        seen.append((cx, cy))
        arrows.append(
            {
                "cx": float(cx),
                "cy": float(cy),
                "x1": float(max(0, x - pad)),
                "y1": float(max(0, y - pad)),
                "x2": float(min(w - 1, x + bw + pad)),
                "y2": float(min(h - 1, y + bh + pad)),
                "area": float(area),
            }
        )

    for mask in (dilated, ink_erode2, ink_erode1, heads, ink):
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for cnt in contours:
            area = float(cv2.contourArea(cnt))
            if area < area_lo or area > area_hi:
                continue
            x, y, bw, bh = cv2.boundingRect(cnt)
            if max(bw, bh) < 4:
                continue
            # reject very elongated strokes (leaders, not tips)
            if max(bw, bh) > 4.5 * max(2.0, min(bw, bh)):
                continue
            peri = cv2.arcLength(cnt, True)
            approx = cv2.approxPolyDP(cnt, 0.08 * peri, True)
            nvert = len(approx)
            # prefer triangles / small polygons; allow Image2CAD blobs
            if nvert < 3 or nvert > 7:
                if area > 100 * s * s and nvert > 7:
                    continue
            # Digits are usually taller than wide; horizontal arrowheads are wider
            # or roughly square. Reject tall-thin blobs that look like OCR glyphs.
            if bh > bw * 1.35 and nvert >= 4:
                continue
            m = cv2.moments(cnt)
            if abs(m["m00"]) < 1e-6:
                continue
            cx = m["m10"] / m["m00"]
            cy = m["m01"] / m["m00"]
            _add(cx, cy, x, y, bw, bh, area)
    return arrows


def _near_arrow(px: float, py: float, arrows: list[dict], dist: float) -> dict | None:
    best = None
    best_d = dist
    for a in arrows:
        d = math.hypot(px - a["cx"], py - a["cy"])
        if d <= best_d:
            best_d = d
            best = a
    return best


def _pair_arrows_into_dim_lines(
    arrows: list[dict[str, Any]],
    *,
    s: float,
) -> list[dict[str, Any]]:
    """
    When LSD misses the leader, synthesize a dim line between facing arrow pairs.
    Pair arrows that share a row/column corridor and are far enough apart.
    """
    if len(arrows) < 2:
        return []
    used = [False] * len(arrows)
    out: list[dict[str, Any]] = []
    min_span = max(28.0, 36.0 * s)
    row_tol = max(10.0, 14.0 * s)
    col_tol = max(10.0, 14.0 * s)

    # Prefer longer spans first
    candidates: list[tuple[float, int, int, str]] = []
    for i in range(len(arrows)):
        for j in range(i + 1, len(arrows)):
            a, b = arrows[i], arrows[j]
            dx = abs(a["cx"] - b["cx"])
            dy = abs(a["cy"] - b["cy"])
            if dx >= dy and dy <= row_tol and dx >= min_span:
                candidates.append((dx, i, j, "h"))
            elif dy > dx and dx <= col_tol and dy >= min_span:
                candidates.append((dy, i, j, "v"))
    candidates.sort(reverse=True)

    for _span, i, j, orient in candidates:
        if used[i] or used[j]:
            continue
        used[i] = used[j] = True
        a, b = arrows[i], arrows[j]
        if orient == "h":
            y = float(np.median([a["cy"], b["cy"]]))
            out.append(
                {
                    "type": "LINE",
                    "role": "dim",
                    "x1": round(min(a["cx"], b["cx"]), 3),
                    "y1": round(y, 3),
                    "x2": round(max(a["cx"], b["cx"]), 3),
                    "y2": round(y, 3),
                    "layer": "DIM",
                    "from_arrows": True,
                }
            )
        else:
            x = float(np.median([a["cx"], b["cx"]]))
            out.append(
                {
                    "type": "LINE",
                    "role": "dim",
                    "x1": round(x, 3),
                    "y1": round(min(a["cy"], b["cy"]), 3),
                    "x2": round(x, 3),
                    "y2": round(max(a["cy"], b["cy"]), 3),
                    "layer": "DIM",
                    "from_arrows": True,
                }
            )
    return out


def detect_dim_lines(
    bgr: np.ndarray,
    arrows: list[dict[str, Any]],
    *,
    min_len: float = 18.0,
) -> list[dict[str, Any]]:
    """
    Dimensional line heuristic: LSD segments with an endpoint near an arrow tip,
    plus arrow-pair fallback when LSD misses the leader stroke.
    """
    if not arrows:
        return []
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY) if bgr.ndim == 3 else bgr
    h, w = gray.shape[:2]
    s = _scale_factor(h, w)
    tip_dist = max(16.0, 22.0 * s)

    dim_lines: list[dict[str, Any]] = []
    try:
        lsd = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD)
    except Exception:
        lsd = cv2.createLineSegmentDetector()
    segs = lsd.detect(gray)[0]
    if segs is not None:
        for seg in segs:
            x1, y1, x2, y2 = map(float, seg[0])
            length = math.hypot(x2 - x1, y2 - y1)
            if length < max(min_len, 12.0 * s):
                continue
            a1 = _near_arrow(x1, y1, arrows, tip_dist)
            a2 = _near_arrow(x2, y2, arrows, tip_dist)
            if a1 is None and a2 is None:
                continue
            # Prefer segments that touch arrows at both ends (true dim leader)
            if a1 is not None and a2 is not None and a1 is a2:
                continue
            dim_lines.append(
                {
                    "type": "LINE",
                    "role": "dim",
                    "x1": round(x1, 3),
                    "y1": round(y1, 3),
                    "x2": round(x2, 3),
                    "y2": round(y2, 3),
                    "layer": "DIM",
                }
            )

    merged = _merge_dim_segments(dim_lines, gap=max(8.0, 10.0 * s))
    # Always add arrow-pair corridors; they fill LSD gaps and reinforce erase
    paired = _pair_arrows_into_dim_lines(arrows, s=s)
    if not merged:
        return paired
    # Keep LSD merges; add paired lines that don't duplicate an existing span
    for p in paired:
        mx = (p["x1"] + p["x2"]) / 2
        my = (p["y1"] + p["y2"]) / 2
        dup = False
        for m in merged:
            mmx = (m["x1"] + m["x2"]) / 2
            mmy = (m["y1"] + m["y2"]) / 2
            if math.hypot(mx - mmx, my - mmy) < max(12.0, 15.0 * s):
                dup = True
                break
        if not dup:
            merged.append(p)
    return merged


def _merge_dim_segments(lines: list[dict], gap: float = 10.0) -> list[dict]:
    if not lines:
        return []
    used = [False] * len(lines)
    out: list[dict] = []
    for i, s0 in enumerate(lines):
        if used[i]:
            continue
        used[i] = True
        pts = [(s0["x1"], s0["y1"]), (s0["x2"], s0["y2"])]
        a0 = math.atan2(s0["y2"] - s0["y1"], s0["x2"] - s0["x1"])
        grew = True
        while grew:
            grew = False
            for j, s in enumerate(lines):
                if used[j]:
                    continue
                a1 = math.atan2(s["y2"] - s["y1"], s["x2"] - s["x1"])
                dang = abs(a0 - a1) % math.pi
                dang = min(dang, math.pi - dang)
                if dang > math.radians(8):
                    continue
                ends = [(s["x1"], s["y1"]), (s["x2"], s["y2"])]
                for tip_i, tip in enumerate((pts[0], pts[-1])):
                    for e in ends:
                        if math.hypot(tip[0] - e[0], tip[1] - e[1]) <= gap:
                            other = ends[0] if e is ends[1] else ends[1]
                            used[j] = True
                            if tip_i == 0:
                                pts.insert(0, other)
                            else:
                                pts.append(other)
                            a0 = math.atan2(pts[-1][1] - pts[0][1], pts[-1][0] - pts[0][0])
                            grew = True
                            break
                    if grew:
                        break
                if grew:
                    break
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        dx = pts[-1][0] - pts[0][0]
        dy = pts[-1][1] - pts[0][1]
        if abs(dx) >= abs(dy):
            y = float(np.median(ys))
            out.append(
                {
                    "type": "LINE",
                    "role": "dim",
                    "x1": round(min(xs), 3),
                    "y1": round(y, 3),
                    "x2": round(max(xs), 3),
                    "y2": round(y, 3),
                    "layer": "DIM",
                }
            )
        else:
            x = float(np.median(xs))
            out.append(
                {
                    "type": "LINE",
                    "role": "dim",
                    "x1": round(x, 3),
                    "y1": round(min(ys), 3),
                    "x2": round(x, 3),
                    "y2": round(max(ys), 3),
                    "layer": "DIM",
                }
            )
    return out


def detect_dim_texts(
    bgr: np.ndarray,
    dim_lines: list[dict[str, Any]] | None = None,
    *,
    do_ocr: bool = True,
    tesseract_cmd: str | None = None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """
    TextsFeature-style CC blobs + optional Tesseract OCR.

    Returns (text_entities, erase_boxes).
    TEXT entities are only emitted when OCR returns real strings — never "?".
    Erase boxes still cover all candidate blobs so Potrace does not trace letters.
    """
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY) if bgr.ndim == 3 else bgr
    h, w = gray.shape[:2]
    s = _scale_factor(h, w)
    _, thr = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    n, _labels, stats, _ = cv2.connectedComponentsWithStats(thr, connectivity=8)

    max_area = 0.04 * w * h
    min_area = max(25.0, 40.0 * s * s)
    max_text_h = max(28.0, 0.08 * h)  # reject huge false "text" blobs
    boxes: list[dict[str, Any]] = []

    for i in range(1, n):
        x, y, bw, bh, area = map(float, stats[i])
        if area < min_area or area > max_area:
            continue
        if bw < 4 * s or bh < 6 * s:
            continue
        if bh > max_text_h:
            continue
        aspect = bw / max(bh, 1.0)
        if aspect > 14 or aspect < 0.12:
            continue
        if bw > 0.5 * w and bh < 10 * s:
            continue
        roi = thr[int(y) : int(y + bh), int(x) : int(x + bw)]
        dens = float(np.count_nonzero(roi)) / max(1.0, bw * bh)
        if dens > 0.75:
            continue  # solid geometry

        cx, cy = x + bw / 2, y + bh / 2
        near_dim = False
        if dim_lines:
            for ln in dim_lines:
                mx = (ln["x1"] + ln["x2"]) / 2
                my = (ln["y1"] + ln["y2"]) / 2
                if math.hypot(cx - mx, cy - my) < max(40.0, 55.0 * s):
                    near_dim = True
                    break
                d = _point_seg_dist(cx, cy, ln["x1"], ln["y1"], ln["x2"], ln["y2"])
                if d < max(18.0, 22.0 * s):
                    near_dim = True
                    break

        boxes.append(
            {
                "x": x,
                "y": y,
                "w": bw,
                "h": bh,
                "near_dim": near_dim,
                "cx": cx,
                "cy": cy,
            }
        )

    near = [b for b in boxes if b["near_dim"]]
    far = [b for b in boxes if not b["near_dim"]]
    far = sorted(far, key=lambda b: b["w"] * b["h"], reverse=True)[:40]
    selected = near + far
    # Merge horizontally adjacent digit blobs into one OCR word (e.g. 3+0+0 → 300)
    selected = _merge_text_boxes(selected, gap=max(4.0, 6.0 * s))

    texts: list[dict[str, Any]] = []
    erase_boxes: list[dict[str, Any]] = []
    for b in selected:
        # Expand erase so Potrace does not leave letter outlines
        pad = max(2.0, 0.15 * max(b["w"], b["h"]))
        erase_boxes.append(
            {
                "x": b["x"] - pad,
                "y": b["y"] - pad,
                "w": b["w"] + 2 * pad,
                "h": b["h"] + 2 * pad,
            }
        )
        if not do_ocr:
            continue
        text = _try_ocr(gray, b, tesseract_cmd=tesseract_cmd)
        if not text:
            continue  # erase only — never emit "?"
        height = min(max(8.0, b["h"] * 0.85), max_text_h)
        texts.append(
            {
                "type": "TEXT",
                "role": "dim" if b["near_dim"] else "note",
                "x": round(b["x"], 3),
                "y": round(b["y"] + b["h"], 3),
                "height": round(height, 3),
                "text": text,
                "box": {
                    "x": b["x"],
                    "y": b["y"],
                    "w": b["w"],
                    "h": b["h"],
                },
                "layer": "DIM",
            }
        )
    return texts, erase_boxes


def _merge_text_boxes(boxes: list[dict[str, Any]], gap: float = 6.0) -> list[dict[str, Any]]:
    """Cluster left-to-right blobs that share a baseline into word boxes."""
    if len(boxes) <= 1:
        return boxes
    remaining = sorted(boxes, key=lambda b: (round(b["cy"] / 8), b["x"]))
    merged: list[dict[str, Any]] = []
    while remaining:
        cur = dict(remaining.pop(0))
        grew = True
        while grew:
            grew = False
            nxt = []
            for b in remaining:
                same_row = abs(b["cy"] - cur["cy"]) <= max(gap, 0.45 * max(cur["h"], b["h"]))
                # touching / small gap to the right or left
                cur_r = cur["x"] + cur["w"]
                b_r = b["x"] + b["w"]
                close = min(abs(b["x"] - cur_r), abs(cur["x"] - b_r)) <= gap * 1.5
                if same_row and close:
                    x0 = min(cur["x"], b["x"])
                    y0 = min(cur["y"], b["y"])
                    x1 = max(cur["x"] + cur["w"], b["x"] + b["w"])
                    y1 = max(cur["y"] + cur["h"], b["y"] + b["h"])
                    cur = {
                        "x": x0,
                        "y": y0,
                        "w": x1 - x0,
                        "h": y1 - y0,
                        "near_dim": cur.get("near_dim") or b.get("near_dim"),
                        "cx": (x0 + x1) / 2,
                        "cy": (y0 + y1) / 2,
                    }
                    grew = True
                else:
                    nxt.append(b)
            remaining = nxt
        merged.append(cur)
    return merged


def _point_seg_dist(px, py, x1, y1, x2, y2) -> float:
    dx, dy = x2 - x1, y2 - y1
    if abs(dx) < 1e-9 and abs(dy) < 1e-9:
        return math.hypot(px - x1, py - y1)
    t = max(0.0, min(1.0, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))


def _try_ocr(gray: np.ndarray, box: dict, tesseract_cmd: str | None = None) -> str:
    x, y, bw, bh = int(box["x"]), int(box["y"]), int(box["w"]), int(box["h"])
    h, w = gray.shape[:2]
    x2, y2 = min(w, x + bw), min(h, y + bh)
    if x2 <= x or y2 <= y:
        return ""
    roi = gray[y:y2, x:x2]

    # Prefer digit matcher for compact numeric ROIs (more reliable than tess on
    # thin CAD ink). Fall back to Tesseract for longer / alphanumeric labels.
    digit_hit = ""
    try:
        from digit_ocr import ocr_digits

        digit_hit = ocr_digits(roi) or ""
    except Exception:  # noqa: BLE001
        digit_hit = ""

    from tesseract_util import configure_pytesseract

    tess = configure_pytesseract(tesseract_cmd)
    tess_hit = ""
    if tess.get("ok"):
        try:
            import pytesseract

            scale = max(2, int(64 / max(bh, 1)))
            r = cv2.resize(
                roi,
                (max(1, bw * scale), max(1, bh * scale)),
                interpolation=cv2.INTER_CUBIC,
            )
            # pad white border — tess likes margins
            r = cv2.copyMakeBorder(r, 8, 8, 8, 8, cv2.BORDER_CONSTANT, value=255)
            raw = pytesseract.image_to_string(
                r,
                config="--psm 7 -c tessedit_char_whitelist=0123456789.ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
            )
            tess_hit = " ".join(raw.split()).strip()
        except Exception:  # noqa: BLE001
            tess_hit = ""

    # Numeric-looking: trust digit_ocr when present
    if digit_hit and any(c.isdigit() for c in digit_hit):
        if not tess_hit or not any(c.isdigit() for c in tess_hit):
            return digit_hit
        # both numeric — prefer longer / matching
        td = "".join(c for c in tess_hit if c.isdigit() or c == ".")
        if td == digit_hit or len(digit_hit) >= len(td):
            return digit_hit
        if td:
            return td
        return digit_hit
    if tess_hit and len(tess_hit) <= 32 and sum(ch.isalnum() for ch in tess_hit) >= max(
        1, len(tess_hit) // 4
    ):
        return tess_hit
    return digit_hit


def arrow_entities(arrows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Represent arrowheads as small closed triangles for DXF preview."""
    ents: list[dict[str, Any]] = []
    for a in arrows:
        cx, cy = a["cx"], a["cy"]
        x1, y1, x2, y2 = a["x1"], a["y1"], a["x2"], a["y2"]
        bw, bh = max(3.0, x2 - x1), max(3.0, y2 - y1)
        # Approximate triangle pointing along long axis of bbox
        if bw >= bh:
            pts = [
                [x1, cy],
                [x2, y1],
                [x2, y2],
            ]
        else:
            pts = [
                [cx, y1],
                [x1, y2],
                [x2, y2],
            ]
        ents.append(
            {
                "type": "LWPOLYLINE",
                "closed": True,
                "role": "arrow",
                "points": pts,
                "layer": "DIM",
            }
        )
    return ents


def erase_boxes_from_arrows_texts_lines(
    arrows: list[dict],
    text_boxes: list[dict],
    dim_lines: list[dict],
    width: int,
    height: int,
) -> list[dict[str, float]]:
    """Normalized 0–1 boxes to paint white before geometry trace."""
    boxes: list[dict[str, float]] = []
    for a in arrows:
        # Extra pad — filled arrowheads leave thick Potrace outlines otherwise
        ax1, ay1, ax2, ay2 = a["x1"], a["y1"], a["x2"], a["y2"]
        apad = max(4.0, 0.35 * max(ax2 - ax1, ay2 - ay1))
        boxes.append(
            {
                "x": max(0.0, (ax1 - apad) / width),
                "y": max(0.0, (ay1 - apad) / height),
                "w": min(1.0, (ax2 - ax1 + 2 * apad) / width),
                "h": min(1.0, (ay2 - ay1 + 2 * apad) / height),
            }
        )
    for b in text_boxes:
        # accept either raw box or TEXT entity with .box
        if "box" in b and isinstance(b["box"], dict):
            b = b["box"]
        if not b or "w" not in b:
            continue
        pad = max(3.0, 0.2 * max(float(b["w"]), float(b["h"])))
        boxes.append(
            {
                "x": max(0.0, (float(b["x"]) - pad) / width),
                "y": max(0.0, (float(b["y"]) - pad) / height),
                "w": min(1.0, (float(b["w"]) + 2 * pad) / width),
                "h": min(1.0, (float(b["h"]) + 2 * pad) / height),
            }
        )
    for ln in dim_lines:
        x1, y1, x2, y2 = ln["x1"], ln["y1"], ln["x2"], ln["y2"]
        # Thick band erase so stroke outlines of dim lines disappear from Potrace
        pad = 10.0
        band = 8.0
        xmin, xmax = min(x1, x2) - pad, max(x1, x2) + pad
        ymin, ymax = min(y1, y2) - pad, max(y1, y2) + pad
        if abs(x2 - x1) >= abs(y2 - y1):
            ymin -= band
            ymax += band
        else:
            xmin -= band
            xmax += band
        boxes.append(
            {
                "x": max(0.0, xmin / width),
                "y": max(0.0, ymin / height),
                "w": min(1.0, (xmax - xmin) / width),
                "h": min(1.0, (ymax - ymin) / height),
            }
        )
    return boxes


def build_aligned_dimensions(
    dim_lines: list[dict[str, Any]],
    texts: list[dict[str, Any]],
    arrows: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """
    Promote dim leaders + OCR text into real ALIGNED DIMENSION entities.
    Extension points = arrow tips (or line ends); text = OCR value when nearby.
    """
    dims: list[dict[str, Any]] = []
    used_text = set()
    # Sort longest first so true spans claim OCR text before stubs
    ordered = sorted(
        dim_lines,
        key=lambda ln: math.hypot(ln["x2"] - ln["x1"], ln["y2"] - ln["y1"]),
        reverse=True,
    )
    for ln in ordered:
        x1, y1, x2, y2 = ln["x1"], ln["y1"], ln["x2"], ln["y2"]
        span = math.hypot(x2 - x1, y2 - y1)
        if span < 40.0:
            continue  # reject stub segments at arrowheads
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        tip = max(24.0, span * 0.08)
        a1 = _near_arrow(x1, y1, arrows, tip)
        a2 = _near_arrow(x2, y2, arrows, tip)
        # Require a real arrow near at least one end (paired lines already do)
        if a1 is None and a2 is None and not ln.get("from_arrows"):
            continue
        p1 = (a1["cx"], a1["cy"]) if a1 else (x1, y1)
        p2 = (a2["cx"], a2["cy"]) if a2 else (x2, y2)
        if math.hypot(p2[0] - p1[0], p2[1] - p1[1]) < 40.0:
            continue
        # Dedupe near-identical spans already accepted
        dup = False
        for d in dims:
            d1, d2 = d["p1"], d["p2"]
            mid_d = ((d1[0] + d2[0]) / 2, (d1[1] + d2[1]) / 2)
            if math.hypot(mx - mid_d[0], my - mid_d[1]) < 18.0:
                dup = True
                break
        if dup:
            continue
        best_t = None
        best_d = max(60.0, span * 0.35)
        for i, t in enumerate(texts):
            if i in used_text:
                continue
            tx = t.get("x", 0) + (t.get("box", {}) or {}).get("w", 0) / 2
            ty = t.get("y", 0) - (t.get("box", {}) or {}).get("h", 0) / 2
            d = math.hypot(tx - mx, ty - my)
            if d < best_d:
                best_d = d
                best_t = (i, t)
        text_val = None
        if best_t:
            used_text.add(best_t[0])
            text_val = best_t[1].get("text")
        dims.append(
            {
                "type": "DIMENSION",
                "subtype": "aligned",
                "p1": [round(p1[0], 3), round(p1[1], 3)],
                "p2": [round(p2[0], 3), round(p2[1], 3)],
                "distance": 0.0,
                "text": text_val,
                "layer": "DIM",
            }
        )
    return dims


def detect_dimensions(
    bgr: np.ndarray,
    *,
    do_ocr: bool = True,
    emit_arrows: bool = False,
    tesseract_cmd: str | None = None,
) -> dict[str, Any]:
    """
    Full dim pass: arrows → dim lines → texts → ALIGNED DIMENSION entities.

    Does NOT emit raw dim LINE / arrow polyline spam — those looked like Potrace
    traces. Real AutoCAD DIMENSION (+ optional OCR TEXT) only; geometry is erased
    from the bitmap before outline tracing.
    """
    arrows = detect_arrows(bgr)
    dim_lines = detect_dim_lines(bgr, arrows)
    texts, text_erase_boxes = detect_dim_texts(
        bgr, dim_lines, do_ocr=do_ocr, tesseract_cmd=tesseract_cmd
    )
    dimensions = build_aligned_dimensions(dim_lines, texts, arrows)

    ents: list[dict[str, Any]] = []
    ents.extend(dimensions)
    # Fallback only: if we found arrows but could not build DIMENSION, show tips
    if emit_arrows and not dimensions:
        ents.extend(arrow_entities(arrows))
    # OCR TEXT for dim values (DIMENSION also carries text override when present)
    used_vals = {d.get("text") for d in dimensions if d.get("text")}
    for t in texts:
        # Skip duplicate measurement text already stored on DIMENSION
        if t.get("text") and t.get("text") in used_vals and t.get("role") == "dim":
            continue
        ents.append(t)

    h, w = bgr.shape[:2]
    erase = erase_boxes_from_arrows_texts_lines(
        arrows, text_erase_boxes, dim_lines, w, h
    )
    return {
        "entities": ents,
        "arrows": arrows,
        "dim_lines": dim_lines,
        "texts": texts,
        "dimensions": dimensions,
        "erase_boxes": erase,
        "counts": {
            "arrows": len(arrows),
            "dim_lines": len(dim_lines),
            "texts": len(texts),
            "dimensions": len(dimensions),
            "text_blobs": len(text_erase_boxes),
            "ocr_ok": sum(1 for t in texts if t.get("text")),
        },
    }
