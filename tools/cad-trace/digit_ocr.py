"""Fallback digit OCR via OpenCV template matching (no Tesseract required)."""
from __future__ import annotations

import cv2
import numpy as np

_TEMPLATES: dict[str, np.ndarray] | None = None
CHARS = "0123456789."
# Cosine / NCC thresholds — templates are synthetic; CAD ink is close enough at ~0.35+
MIN_GLYPH = 0.32
MIN_MEAN = 0.34


def _ink_trim(bw: np.ndarray, pad: int = 1) -> np.ndarray:
    ys, xs = np.where(bw > 0)
    if len(xs) < 2:
        return bw
    y0, y1 = max(0, ys.min() - pad), min(bw.shape[0], ys.max() + pad + 1)
    x0, x1 = max(0, xs.min() - pad), min(bw.shape[1], xs.max() + pad + 1)
    return bw[y0:y1, x0:x1]


def _build_templates(height: int = 40) -> dict[str, np.ndarray]:
    global _TEMPLATES
    if _TEMPLATES is not None:
        return _TEMPLATES
    out: dict[str, np.ndarray] = {}
    fonts = (
        cv2.FONT_HERSHEY_SIMPLEX,
        cv2.FONT_HERSHEY_DUPLEX,
        cv2.FONT_HERSHEY_PLAIN,
    )
    for ch in CHARS:
        best = None
        for font in fonts:
            for scale, thick in ((1.6, 2), (1.2, 2), (2.0, 3), (1.0, 1)):
                canvas = np.full((64, 64), 0, np.uint8)
                (tw, th), _ = cv2.getTextSize(ch, font, scale, thick)
                x = max(0, (64 - tw) // 2)
                y = max(th, (64 + th) // 2 - 2)
                cv2.putText(canvas, ch, (x, y), font, scale, 255, thick, cv2.LINE_AA)
                _, bw = cv2.threshold(canvas, 127, 255, cv2.THRESH_BINARY)
                bw = _ink_trim(bw)
                if bw.size < 4:
                    continue
                # normalize height
                gh, gw = bw.shape[:2]
                nh = height if ch != "." else max(6, height // 4)
                nw = max(2, int(round(gw * (nh / max(gh, 1)))))
                resized = cv2.resize(bw, (nw, nh), interpolation=cv2.INTER_AREA)
                # keep first (SIMPLEX 1.6) as primary; store widest ink for variety later
                if best is None:
                    best = resized
        if best is not None:
            out[ch] = best
    _TEMPLATES = out
    return out


def _split_glyphs(bin_roi: np.ndarray) -> list[np.ndarray]:
    """Split binary (ink=255) ROI into left-to-right glyph patches."""
    h, w = bin_roi.shape[:2]
    if w < 3 or h < 3:
        return []
    col = np.any(bin_roi > 0, axis=0)
    glyphs = []
    start = None
    for i, v in enumerate(col):
        if v and start is None:
            start = i
        elif not v and start is not None:
            if i - start >= 2:
                glyphs.append(_ink_trim(bin_roi[:, start:i]))
            start = None
    if start is not None and w - start >= 2:
        glyphs.append(_ink_trim(bin_roi[:, start:w]))
    return glyphs


def _score_glyph(glyph: np.ndarray, tmpl: np.ndarray) -> float:
    """Normalized correlation after height-matching glyph to template."""
    th, tw = tmpl.shape[:2]
    gh, gw = glyph.shape[:2]
    if gh < 2 or gw < 1 or th < 2:
        return -1.0
    ngw = max(1, int(round(gw * (th / max(gh, 1)))))
    try:
        g2 = cv2.resize(glyph, (ngw, th), interpolation=cv2.INTER_AREA)
    except Exception:  # noqa: BLE001
        return -1.0
    # pad both to same width for cosine / matchTemplate
    width = max(g2.shape[1], tw)
    if g2.shape[1] < width:
        pad = np.zeros((th, width), np.uint8)
        off = (width - g2.shape[1]) // 2
        pad[:, off : off + g2.shape[1]] = g2
        g2 = pad
    if tmpl.shape[1] < width:
        pad = np.zeros((th, width), np.uint8)
        off = (width - tw) // 2
        pad[:, off : off + tw] = tmpl
        t2 = pad
    else:
        t2 = tmpl if tmpl.shape[1] == width else cv2.resize(tmpl, (width, th))

    g2f = g2.astype(np.float32)
    tf = t2.astype(np.float32)
    # zero-mean NCC
    g2f -= g2f.mean()
    tf -= tf.mean()
    denom = (np.linalg.norm(g2f) * np.linalg.norm(tf)) or 1.0
    ncc = float(np.sum(g2f * tf) / denom)
    # also try matchTemplate if glyph fits inside template
    mt = -1.0
    if g2.shape[1] <= t2.shape[1] and g2.shape[0] <= t2.shape[0]:
        res = cv2.matchTemplate(t2, g2, cv2.TM_CCOEFF_NORMED)
        mt = float(res.max()) if res.size else -1.0
    elif t2.shape[1] <= g2.shape[1] and t2.shape[0] <= g2.shape[0]:
        res = cv2.matchTemplate(g2, t2, cv2.TM_CCOEFF_NORMED)
        mt = float(res.max()) if res.size else -1.0
    return max(ncc, mt)


def ocr_digits(gray_roi: np.ndarray) -> str:
    """
    Read a numeric string from a grayscale ROI (black ink on white).
    Returns '' if confidence is low.
    """
    if gray_roi is None or gray_roi.size < 20:
        return ""
    g = gray_roi
    if g.ndim == 3:
        g = cv2.cvtColor(g, cv2.COLOR_BGR2GRAY)
    h, w = g.shape[:2]
    scale = max(1.0, 48.0 / max(h, 1))
    if scale != 1.0:
        g = cv2.resize(
            g,
            (max(8, int(w * scale)), max(8, int(h * scale))),
            interpolation=cv2.INTER_CUBIC,
        )
    blur = cv2.GaussianBlur(g, (3, 3), 0)
    _, bw = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    bw = _ink_trim(bw)
    if bw.size < 10 or np.count_nonzero(bw) < 8:
        return ""

    templates = _build_templates()
    glyphs = _split_glyphs(bw)
    if not glyphs:
        return ""

    result: list[str] = []
    scores: list[float] = []
    for glyph in glyphs:
        gh, gw = glyph.shape[:2]
        if gw < 2 or gh < 4:
            continue
        # very small → likely decimal point
        if gw <= max(3, gh // 4) and gh <= max(6, int(bw.shape[0] * 0.45)):
            result.append(".")
            scores.append(0.5)
            continue
        best_ch, best_score = "", -1.0
        for ch, tmpl in templates.items():
            if ch == "." and gw > gh * 0.7:
                continue
            score = _score_glyph(glyph, tmpl)
            if score > best_score:
                best_score = score
                best_ch = ch
        if best_score >= MIN_GLYPH and best_ch:
            result.append(best_ch)
            scores.append(best_score)

    if not result:
        return ""
    if float(np.mean(scores)) < MIN_MEAN:
        return ""
    text = "".join(result).strip(".")
    if not text or not any(c.isdigit() for c in text):
        return ""
    return text
