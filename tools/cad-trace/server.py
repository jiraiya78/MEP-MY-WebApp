#!/usr/bin/env python3
"""
CAD JPEG → DXF entities helper v5.0.

Default: Convertio-style Potrace outline vectorization → closed polylines.
Hybrid: outlines + circle promotion + optional text erase/OCR.
Legacy: Image2CAD RANSAC circles + LSD (mode=legacy).

  GET  /health
  POST /trace
  POST /dxf   — build AutoCAD-safe R12 DXF from entities JSON
"""

from __future__ import annotations

import base64
import json
import math
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from io import StringIO
from urllib.parse import urlparse

import cv2
import numpy as np

from i2c_circles import detect_circles_i2c
from i2c_dims import detect_dimensions
from semantic_hybrid import (
    detect_text_boxes,
    merge_ignore_and_text_boxes,
    ocr_boxes_to_text_entities,
    promote_circles,
)
from vectorize_potrace import paint_white_boxes, vectorize_outlines

HOST = "127.0.0.1"
PORT = 8765
MAX_SIDE = 2200
HELPER_VERSION = "5.3"


def build_dxf_r12(payload: dict) -> str:
    """Build AutoCAD-compatible DXF. R2000 when DIMENSION present, else R12."""
    import ezdxf
    from tesseract_util import configure_pytesseract  # noqa: F401 — side-effect free

    width = float(payload.get("width") or 0)
    height = float(payload.get("height") or 0)
    entities = payload.get("entities") or []
    if not entities and payload.get("lines"):
        entities = [
            {
                "type": "LINE",
                "x1": ln["x1"],
                "y1": ln["y1"],
                "x2": ln["x2"],
                "y2": ln["y2"],
            }
            for ln in payload["lines"]
        ]

    has_dim = any((e.get("type") or "").upper() == "DIMENSION" for e in entities)
    # R2000 for real DIMENSION entities (ezdxf writes complete valid files)
    doc = ezdxf.new("R2000" if has_dim else "R12")

    def flip_y(y: float) -> float:
        return height - float(y)

    def image_angle_to_cad(deg: float) -> float:
        a = (360.0 - float(deg)) % 360.0
        if a < 0:
            a += 360.0
        return a

    if "TRACE" not in doc.layers:
        doc.layers.add("TRACE", color=3)
    if "DIM" not in doc.layers:
        doc.layers.add("DIM", color=1)
    msp = doc.modelspace()

    for ent in entities:
        t = (ent.get("type") or "LINE").upper()
        layer = str(ent.get("layer") or "TRACE")
        if layer not in ("TRACE", "DIM"):
            layer = "TRACE"
        try:
            if t == "DIMENSION":
                p1 = ent.get("p1") or [0, 0]
                p2 = ent.get("p2") or [0, 0]
                # Image Y-down → CAD Y-up
                a = (float(p1[0]), flip_y(p1[1]))
                b = (float(p2[0]), flip_y(p2[1]))
                # distance: offset of dim line from measured segment
                dist = float(ent.get("distance") or 0)
                if abs(dist) < 1e-6:
                    # place dim line slightly offset perpendicular in CAD space
                    dx, dy = b[0] - a[0], b[1] - a[1]
                    L = math.hypot(dx, dy) or 1.0
                    # default offset ~8 drawing units toward exterior
                    dist = 12.0
                txt = ent.get("text")
                dim = msp.add_aligned_dim(
                    p1=a,
                    p2=b,
                    distance=dist,
                    dimstyle="EZDXF",
                    override={"dimclrd": 1, "dimclre": 1, "dimclrt": 1},
                    dxfattribs={"layer": layer},
                )
                if txt:
                    dim.dxf.text = str(txt)
                dim.render()
            elif t == "CIRCLE":
                msp.add_circle(
                    (float(ent["cx"]), flip_y(ent["cy"])),
                    float(ent["r"]),
                    dxfattribs={"layer": layer},
                )
            elif t == "ARC":
                start = image_angle_to_cad(float(ent["end_deg"]))
                end = image_angle_to_cad(float(ent["start_deg"]))
                msp.add_arc(
                    (float(ent["cx"]), flip_y(ent["cy"])),
                    float(ent["r"]),
                    start,
                    end,
                    dxfattribs={"layer": layer},
                )
            elif t in ("LWPOLYLINE", "POLYLINE"):
                pts = ent.get("points") or []
                if len(pts) < 2:
                    continue
                closed = bool(ent.get("closed"))
                if (
                    closed
                    and len(pts) > 2
                    and abs(pts[0][0] - pts[-1][0]) < 0.01
                    and abs(pts[0][1] - pts[-1][1]) < 0.01
                ):
                    pts = pts[:-1]
                cad_pts = [(float(p[0]), flip_y(p[1])) for p in pts]
                if has_dim:
                    msp.add_lwpolyline(
                        cad_pts, close=closed, dxfattribs={"layer": layer}
                    )
                else:
                    msp.add_polyline2d(
                        cad_pts, close=closed, dxfattribs={"layer": layer}
                    )
            elif t == "TEXT":
                msp.add_text(
                    str(ent.get("text") or ""),
                    dxfattribs={
                        "layer": layer,
                        "height": float(ent.get("height") or 10),
                        "insert": (float(ent["x"]), flip_y(ent["y"])),
                    },
                )
            else:
                if ent.get("x1") is None:
                    continue
                msp.add_line(
                    (float(ent["x1"]), flip_y(ent["y1"])),
                    (float(ent["x2"]), flip_y(ent["y2"])),
                    dxfattribs={"layer": layer},
                )
        except Exception:  # noqa: BLE001
            continue

    if width > 0 and height > 0:
        doc.header["$EXTMIN"] = (0.0, 0.0, 0.0)
        doc.header["$EXTMAX"] = (width, height, 0.0)
        doc.header["$LIMMIN"] = (0.0, 0.0)
        doc.header["$LIMMAX"] = (width, height)

    buf = StringIO()
    doc.write(buf)
    text = buf.getvalue().replace("\r\n", "\n").replace("\n", "\r\n")
    return text


def decode_image(image_base64: str) -> np.ndarray:
    raw = image_base64.strip()
    if "," in raw and raw.lower().startswith("data:"):
        raw = raw.split(",", 1)[1]
    data = base64.b64decode(raw)
    arr = np.frombuffer(data, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image")
    return img


def resize_max(img: np.ndarray, max_side: int = MAX_SIDE) -> np.ndarray:
    h, w = img.shape[:2]
    m = max(h, w)
    if m <= max_side:
        return img
    scale = max_side / float(m)
    return cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)


def apply_ignore_boxes(img: np.ndarray, boxes: list) -> np.ndarray:
    if not boxes:
        return img
    out = img.copy()
    h, w = out.shape[:2]
    for b in boxes:
        try:
            x, y = float(b.get("x", 0)), float(b.get("y", 0))
            bw, bh = float(b.get("w", 0)), float(b.get("h", 0))
        except (TypeError, ValueError):
            continue
        x1, y1 = max(0, int(x * w)), max(0, int(y * h))
        x2, y2 = min(w, int((x + bw) * w)), min(h, int((y + bh) * h))
        if x2 > x1 and y2 > y1:
            out[y1:y2, x1:x2] = 255
    return out


def estimate_skew_deg(gray: np.ndarray) -> float:
    edges = cv2.Canny(gray, 50, 150)
    lines = cv2.HoughLinesP(
        edges, 1, np.pi / 180, 160, minLineLength=max(80, gray.shape[1] // 12), maxLineGap=8
    )
    if lines is None:
        return 0.0
    angs = []
    for x1, y1, x2, y2 in lines[:, 0]:
        a = np.degrees(np.arctan2(y2 - y1, x2 - x1))
        if abs(a) <= 12:
            angs.append(a)
    if not angs:
        return 0.0
    med = float(np.median(angs))
    return 0.0 if abs(med) > 8 else med


def deskew(img: np.ndarray, angle_deg: float) -> np.ndarray:
    if abs(angle_deg) < 0.2:
        return img
    h, w = img.shape[:2]
    m = cv2.getRotationMatrix2D((w / 2, h / 2), angle_deg, 1.0)
    return cv2.warpAffine(img, m, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def erase_circles(bgr: np.ndarray, circles: list[dict], band: int = 10) -> np.ndarray:
    """Paint white over circle bands (Image2CAD Eraser.EraseCircle style)."""
    out = bgr.copy()
    for c in circles:
        cv2.circle(out, (int(c["cx"]), int(c["cy"])), int(c["r"]), (255, 255, 255), max(4, band * 2))
    return out


def to_ink_mask(gray: np.ndarray) -> np.ndarray:
    blur = cv2.GaussianBlur(gray, (3, 3), 0)
    _, inv = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)
    k = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    return cv2.morphologyEx(inv, cv2.MORPH_CLOSE, k, iterations=1)


def detect_lines_lsd(ink: np.ndarray, min_len: float) -> list[dict]:
    try:
        lsd = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD)
    except Exception:
        lsd = cv2.createLineSegmentDetector()
    segs = lsd.detect(ink)[0]
    out = []
    if segs is None:
        return out
    for s in segs:
        x1, y1, x2, y2 = map(float, s[0])
        length = math.hypot(x2 - x1, y2 - y1)
        if length < max(6.0, float(min_len)):
            continue
        out.append(
            {
                "type": "LINE",
                "x1": x1,
                "y1": y1,
                "x2": x2,
                "y2": y2,
                "_len": length,
            }
        )
    return out


def _ang(s):
    return math.atan2(s["y2"] - s["y1"], s["x2"] - s["x1"])


def _adiff(a, b):
    d = abs(a - b) % math.pi
    return min(d, math.pi - d)


def snap_ortho(s: dict, tol_deg: float = 4.0) -> dict:
    dx, dy = s["x2"] - s["x1"], s["y2"] - s["y1"]
    ang = abs(math.degrees(math.atan2(dy, dx))) % 180
    if ang > 90:
        ang = 180 - ang
    if ang <= tol_deg:
        y = int(round((s["y1"] + s["y2"]) / 2))
        return {
            "type": "LINE",
            "x1": int(round(min(s["x1"], s["x2"]))),
            "y1": y,
            "x2": int(round(max(s["x1"], s["x2"]))),
            "y2": y,
        }
    if abs(ang - 90) <= tol_deg:
        x = int(round((s["x1"] + s["x2"]) / 2))
        return {
            "type": "LINE",
            "x1": x,
            "y1": int(round(min(s["y1"], s["y2"]))),
            "x2": x,
            "y2": int(round(max(s["y1"], s["y2"]))),
        }
    return {
        "type": "LINE",
        "x1": int(round(s["x1"])),
        "y1": int(round(s["y1"])),
        "x2": int(round(s["x2"])),
        "y2": int(round(s["y2"])),
    }


def merge_collinear(lines: list[dict], gap: float = 14.0, dist: float = 3.5) -> list[dict]:
    if not lines:
        return []
    segs = sorted(lines, key=lambda s: s.get("_len", 0), reverse=True)
    used = [False] * len(segs)
    out = []
    for i, s0 in enumerate(segs):
        if used[i]:
            continue
        used[i] = True
        pts = [(s0["x1"], s0["y1"]), (s0["x2"], s0["y2"])]
        a0 = _ang(s0)
        grew = True
        while grew:
            grew = False
            head, tail = pts[0], pts[-1]
            for j, s in enumerate(segs):
                if used[j]:
                    continue
                if _adiff(a0, _ang(s)) > math.radians(6):
                    continue
                mid = ((s["x1"] + s["x2"]) / 2, (s["y1"] + s["y2"]) / 2)
                x0, y0 = pts[0]
                x1, y1 = pts[-1]
                denom = math.hypot(x1 - x0, y1 - y0) or 1.0
                dperp = abs((mid[0] - x0) * (y1 - y0) - (mid[1] - y0) * (x1 - x0)) / denom
                if dperp > dist:
                    continue
                ends = [(s["x1"], s["y1"]), (s["x2"], s["y2"])]
                best = None
                for tip, mode in ((tail, "a"), (head, "p")):
                    for ei, e in enumerate(ends):
                        d = math.hypot(tip[0] - e[0], tip[1] - e[1])
                        if d <= gap and (best is None or d < best[0]):
                            best = (d, mode, ends[1 - ei])
                if best is None:
                    continue
                used[j] = True
                if best[1] == "a":
                    pts.append(best[2])
                else:
                    pts.insert(0, best[2])
                a0 = math.atan2(pts[-1][1] - pts[0][1], pts[-1][0] - pts[0][0])
                grew = True

        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        dx = pts[-1][0] - pts[0][0]
        dy = pts[-1][1] - pts[0][1]
        if abs(dx) >= abs(dy):
            y = float(np.median(ys))
            seg = {"type": "LINE", "x1": min(xs), "y1": y, "x2": max(xs), "y2": y}
        else:
            x = float(np.median(xs))
            seg = {"type": "LINE", "x1": x, "y1": min(ys), "x2": x, "y2": max(ys)}
        out.append(snap_ortho(seg))

    # dedupe
    final = []
    for ln in sorted(out, key=lambda s: math.hypot(s["x2"] - s["x1"], s["y2"] - s["y1"]), reverse=True):
        if any(
            min(
                math.hypot(ln["x1"] - k["x1"], ln["y1"] - k["y1"])
                + math.hypot(ln["x2"] - k["x2"], ln["y2"] - k["y2"]),
                math.hypot(ln["x1"] - k["x2"], ln["y1"] - k["y2"])
                + math.hypot(ln["x2"] - k["x1"], ln["y2"] - k["y1"]),
            )
            < 12
            for k in final
        ):
            continue
        final.append(ln)
    return final


def strip_chords(lines: list[dict], circles: list[dict], tol: float = 8.0) -> list[dict]:
    kept = []
    for ln in lines:
        length = math.hypot(ln["x2"] - ln["x1"], ln["y2"] - ln["y1"])
        mx, my = (ln["x1"] + ln["x2"]) / 2, (ln["y1"] + ln["y2"]) / 2
        drop = False
        for c in circles:
            d_mid = math.hypot(mx - c["cx"], my - c["cy"])
            on_rim = abs(d_mid - c["r"]) <= tol
            through_centre = d_mid < 0.4 * c["r"]
            if on_rim and (not through_centre) and length < max(30, 1.8 * c["r"]):
                drop = True
                break
            d1 = abs(math.hypot(ln["x1"] - c["cx"], ln["y1"] - c["cy"]) - c["r"])
            d2 = abs(math.hypot(ln["x2"] - c["cx"], ln["y2"] - c["cy"]) - c["r"])
            if (not through_centre) and d1 <= tol and d2 <= tol and length < 2.5 * c["r"]:
                drop = True
                break
        if not drop:
            kept.append(ln)
    return kept


def leftover_boxes(ink: np.ndarray, min_len: float) -> list[dict]:
    contours, _ = cv2.findContours(ink, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    ents = []
    for cnt in contours:
        peri = cv2.arcLength(cnt, True)
        if peri < max(24, min_len * 2):
            continue
        approx = cv2.approxPolyDP(cnt, 0.04 * peri, True)
        if len(approx) != 4:
            continue
        area = cv2.contourArea(approx)
        if area < 50:
            continue
        pts = [[float(p[0][0]), float(p[0][1])] for p in approx]
        pts.append(pts[0])
        ents.append({"type": "LWPOLYLINE", "closed": True, "points": pts})
    return ents


def point_hits_box(px, py, boxes, w, h):
    if not boxes:
        return False
    mx, my = px / w, py / h
    for b in boxes:
        try:
            x, y, bw, bh = float(b["x"]), float(b["y"]), float(b["w"]), float(b["h"])
        except (KeyError, TypeError, ValueError):
            continue
        if x <= mx <= x + bw and y <= my <= y + bh:
            return True
    return False


def entity_hits_box(ent, boxes, w, h):
    t = ent["type"]
    if t == "LINE":
        return point_hits_box((ent["x1"] + ent["x2"]) / 2, (ent["y1"] + ent["y2"]) / 2, boxes, w, h)
    if t == "CIRCLE":
        return point_hits_box(ent["cx"], ent["cy"], boxes, w, h)
    pts = ent.get("points") or []
    if not pts:
        return False
    mid = pts[len(pts) // 2]
    return point_hits_box(mid[0], mid[1], boxes, w, h)


def _entity_counts(ents: list) -> dict:
    keys = ("LINE", "LWPOLYLINE", "CIRCLE", "ARC", "TEXT", "DIMENSION")
    return {k: sum(1 for e in ents if e.get("type") == k) for k in keys}


def trace_legacy(masked: np.ndarray, gray: np.ndarray, ignore_boxes: list, params: dict) -> tuple[list, dict]:
    """Image2CAD circles + LSD (previous v4 pipeline)."""
    h, w = gray.shape[:2]
    min_line_length = max(1, int(params.get("min_line_length", 12)))
    circles = detect_circles_i2c(masked, min_r=6.0, max_r=0.55 * min(h, w))
    cleaned = erase_circles(masked, circles, band=10)
    ink = to_ink_mask(cv2.cvtColor(cleaned, cv2.COLOR_BGR2GRAY))
    raw = detect_lines_lsd(ink, min_len=float(min_line_length))
    raw = strip_chords(raw, circles)
    lines = merge_collinear(raw)
    lines = strip_chords(lines, circles)
    ink2 = ink.copy()
    for ln in lines:
        cv2.line(ink2, (ln["x1"], ln["y1"]), (ln["x2"], ln["y2"]), 0, 4)
    boxes = leftover_boxes(ink2, float(min_line_length))
    entities = circles + lines + boxes
    kept = []
    ignored = 0
    for ent in entities:
        if entity_hits_box(ent, ignore_boxes, w, h):
            ignored += 1
            continue
        if ent["type"] == "LINE":
            if math.hypot(ent["x2"] - ent["x1"], ent["y2"] - ent["y1"]) < max(4, min_line_length):
                continue
        kept.append(ent)
    return kept, {"ignored_entity_count": ignored, "min_line_length": min_line_length}


def trace_outline(
    gray: np.ndarray,
    ignore_boxes: list,
    params: dict,
    *,
    hybrid: bool = False,
    bgr: np.ndarray | None = None,
) -> tuple[list, dict]:
    """Potrace outlines; hybrid/dims adds Image2CAD arrows+dim lines+text."""
    h, w = gray.shape[:2]
    threshold = int(params.get("threshold", 50))
    simplify = float(params.get("simplify", 0.25))
    min_area = float(params.get("min_area", 2))
    turdsize = int(params.get("turdsize", 2))
    erase_text = bool(params.get("erase_text", True if hybrid else False))
    keep_text_entities = bool(params.get("keep_text", False))
    promote = bool(params.get("promote_circles", True if hybrid else False))
    suppress_light = bool(params.get("suppress_light", True))
    # Dim detection on by default for hybrid; opt-in for outline via detect_dims
    detect_dims = bool(params.get("detect_dims", True if hybrid else False))
    do_ocr = bool(params.get("ocr", True))

    text_boxes: list = []
    text_ents: list = []
    dim_ents: list = []
    dim_meta: dict = {}
    work = gray
    erase_regions = list(ignore_boxes or [])

    if detect_dims:
        src_bgr = bgr if bgr is not None else cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
        tess_cmd = params.get("tesseract_cmd") or None
        dim_result = detect_dimensions(
            src_bgr,
            do_ocr=do_ocr,
            emit_arrows=True,
            tesseract_cmd=tess_cmd if tess_cmd else None,
        )
        dim_ents = dim_result["entities"]
        dim_meta = dim_result["counts"]
        erase_regions = erase_regions + list(dim_result.get("erase_boxes") or [])
        # Dim entities already include TEXT/DIMENSION — don't double-OCR
        keep_text_entities = False
        erase_text = True

    if (hybrid or erase_text or keep_text_entities) and not detect_dims:
        text_boxes = detect_text_boxes(work, min_area=max(40.0, min_area * 2))
        if keep_text_entities and not erase_text:
            text_ents = ocr_boxes_to_text_entities(work, text_boxes)

    if erase_text and text_boxes and not detect_dims:
        erase_regions = merge_ignore_and_text_boxes(erase_regions, text_boxes, w, h)

    if erase_regions:
        work = paint_white_boxes(work, erase_regions)

    entities = vectorize_outlines(
        work,
        threshold=threshold,
        turdsize=turdsize,
        simplify=simplify,
        min_area=min_area,
        min_perimeter=max(10.0, math.sqrt(max(min_area, 1.0)) * 2.5),
        suppress_light=suppress_light,
    )

    if hybrid and promote:
        entities = promote_circles(entities)

    if keep_text_entities and erase_text and not detect_dims:
        text_ents = ocr_boxes_to_text_entities(gray, text_boxes)

    # Dim layer entities first (arrows/lines/text), then geometry outlines
    entities = dim_ents + entities + text_ents
    meta = {
        "simplify": simplify,
        "min_area": min_area,
        "turdsize": turdsize,
        "erase_text": erase_text,
        "text_boxes": len(text_boxes),
        "promote_circles": promote and hybrid,
        "detect_dims": detect_dims,
        "dims": dim_meta,
    }
    return entities, meta


def trace_image(payload: dict) -> dict:
    img = decode_image(payload["image_base64"])
    img = resize_max(img)

    ignore_boxes = payload.get("ignore_boxes") or []
    if not isinstance(ignore_boxes, list):
        ignore_boxes = []

    params = payload.get("params") or {}
    mode = str(params.get("mode") or payload.get("mode") or "outline").lower()
    do_deskew = bool(params.get("deskew", True))

    masked = apply_ignore_boxes(img, ignore_boxes)
    gray = cv2.cvtColor(masked, cv2.COLOR_BGR2GRAY)

    skew = 0.0
    if do_deskew:
        skew = estimate_skew_deg(gray)
        if abs(skew) >= 0.2:
            masked = deskew(masked, skew)
            gray = cv2.cvtColor(masked, cv2.COLOR_BGR2GRAY)

    h, w = gray.shape[:2]

    if mode == "legacy":
        kept, extra = trace_legacy(masked, gray, ignore_boxes, params)
        pipeline = "image2cad-circles+lsd-legacy"
    elif mode == "hybrid":
        params = {**params, "detect_dims": params.get("detect_dims", True)}
        kept, extra = trace_outline(
            gray, ignore_boxes, params, hybrid=True, bgr=masked
        )
        pipeline = "potrace+i2c-dims+hybrid-v5.2"
    else:
        # default outline — Convertio parity; dims optional via detect_dims
        kept, extra = trace_outline(
            gray, ignore_boxes, params, hybrid=False, bgr=masked
        )
        pipeline = (
            "potrace+i2c-dims-v5.2"
            if params.get("detect_dims")
            else "potrace-outline+ezdxf-v5"
        )

    counts = _entity_counts(kept)
    counts["DIMENSION"] = sum(1 for e in kept if e.get("type") == "DIMENSION")
    from tesseract_util import configure_pytesseract

    tess = configure_pytesseract(params.get("tesseract_cmd"))
    return {
        "width": w,
        "height": h,
        "entities": kept,
        "lines": [e for e in kept if e.get("type") == "LINE"],
        "meta": {
            "deskew_deg": round(skew, 3),
            "mode": mode,
            "pipeline": pipeline,
            "counts": counts,
            "version": HELPER_VERSION,
            "tesseract": tess,
            **extra,
        },
    }


class Handler(BaseHTTPRequestHandler):
    server_version = "CadTrace/" + HELPER_VERSION

    def log_message(self, fmt, *args):
        print("%s - %s" % (self.address_string(), fmt % args))

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _json(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def _dxf_bytes(self, text: str):
        body = text.encode("ascii", errors="replace")
        self.send_response(200)
        self.send_header("Content-Type", "application/dxf")
        self.send_header("Content-Disposition", 'attachment; filename="cad-trace.dxf"')
        self.send_header("Content-Length", str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        if urlparse(self.path).path in ("/health", "/"):
            has_ezdxf = False
            try:
                import ezdxf  # noqa: F401

                has_ezdxf = True
            except ImportError:
                pass
            has_potrace = False
            try:
                import potrace  # noqa: F401

                has_potrace = True
            except ImportError:
                pass
            self._json(
                200,
                {
                    "ok": True,
                    "service": "cad-trace",
                    "port": PORT,
                    "version": HELPER_VERSION,
                    "pipeline": "potrace+i2c-dims",
                    "modes": ["outline", "hybrid", "legacy"],
                    "entities": [
                        "LWPOLYLINE",
                        "CIRCLE",
                        "ARC",
                        "LINE",
                        "TEXT",
                        "DIMENSION",
                    ],
                    "dxf_export": has_ezdxf,
                    "potrace": has_potrace,
                    "dims": True,
                    "tesseract": __import__(
                        "tesseract_util", fromlist=["configure_pytesseract"]
                    ).configure_pytesseract(),
                    "based_on": [
                        "Potrace outlines",
                        "Image2CAD arrows+dim lines",
                        "ALIGNED DIMENSION (R2000)",
                        "digit OCR fallback + Tesseract",
                    ],
                },
            )
            return
        self._json(404, {"ok": False, "error": "Not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 40 * 1024 * 1024:
                self._json(400, {"ok": False, "error": "Invalid body size"})
                return
            payload = json.loads(self.rfile.read(length).decode("utf-8"))

            if path == "/dxf":
                try:
                    import ezdxf  # noqa: F401
                except ImportError:
                    self._json(
                        500,
                        {"ok": False, "error": "ezdxf not installed (pip install ezdxf)"},
                    )
                    return
                text = build_dxf_r12(payload)
                self._dxf_bytes(text)
                return

            if path != "/trace":
                self._json(404, {"ok": False, "error": "Not found"})
                return
            if not payload.get("image_base64"):
                self._json(400, {"ok": False, "error": "image_base64 required"})
                return
            self._json(200, {"ok": True, **trace_image(payload)})
        except Exception as exc:  # noqa: BLE001
            traceback.print_exc()
            self._json(500, {"ok": False, "error": str(exc)})


def main():
    httpd = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"CAD Trace helper v{HELPER_VERSION} on http://{HOST}:{PORT}")
    print("  default: Potrace outlines | hybrid: +circles/text | DXF: ezdxf R12")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
