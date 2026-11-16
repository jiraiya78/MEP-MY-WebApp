# CAD JPEG → DXF Trace — Design Spec

**Date:** 2026-10-14  
**Status:** Implemented (v5.1 — outlines + Image2CAD dims)  
**Utility id:** `cad-jpeg-dxf`

## 1. Intent

Convert a **JPEG/PNG of a CAD drawing** (printed or clean scan, often watermarked) into an **AutoCAD-openable DXF** with on-screen preview. Real-world scale remains out of scope (geometry only).

### Success (v5.1)

- **Convertio-parity visual fidelity** via Potrace ink outlines (closed polylines)  
- **Image2CAD-style dims:** arrowheads, dim leaders, dimensional text (OCR → DXF TEXT on layer `DIM`)  
- DXF **R12 / AC1009** via ezdxf — no APPID / handle corruption  
- Modes: `outline` (default), `hybrid` (circles + dims), `legacy` (RANSAC+LSD)  
- Deskew, DeepSeek watermark ignore boxes; erase dim ink before geometry pass  
- Preview + download `cad-trace-ezdxf-r12.dxf`  

### Non-goals (v5.1)

- Native `.dwg` writer  
- Auto scale / units  
- True AutoCAD DIMENSION objects / GD&T cognition  
- Perfect Convertio vertex-for-vertex match  
- Extreme phone-perspective beyond best-effort deskew  

## 2. Constraints

| Constraint | Decision |
|------------|----------|
| Hosting | Browser UI + local Python helper `:8765` |
| Primary vectorizer | **Potrace** (`potracer`) outline paths |
| DXF export | **ezdxf R12 only** (`POST /dxf`) — browser AC1015 writer blocked |
| AI | Optional DeepSeek Vision ignore boxes |
| Scale | Geometry only |

## 3. Architecture

```
JPEG/PNG → [optional DeepSeek ignore boxes]
        → helper /trace
             deskew → binarize → (optional text erase)
             → Potrace outlines → simplify / min-area
             → [hybrid] promote CIRCLE + optional TEXT
        → SVG preview
        → POST /dxf (ezdxf AC1009 POLYLINE/CIRCLE/TEXT)
```

### Modes

| Mode | Behaviour |
|------|-----------|
| `outline` | Potrace closed polylines (Convertio-style) |
| `hybrid` | Outlines + circularity→CIRCLE; text erase / OCR TEXT |
| `legacy` | Image2CAD RANSAC circles + OpenCV LSD |

## 4. Data contracts

### `POST /trace`

```json
{
  "image_base64": "data:image/png;base64,…",
  "ignore_boxes": [{ "x": 0.1, "y": 0.1, "w": 0.2, "h": 0.1 }],
  "params": {
    "mode": "outline",
    "threshold": 50,
    "simplify": 1.2,
    "min_area": 18,
    "erase_text": true,
    "keep_text": false,
    "deskew": true
  }
}
```

**Response:** `{ width, height, entities: [...], meta: { pipeline, counts, mode, … } }`  
Entities: `LWPOLYLINE` (closed), `CIRCLE`, `ARC`, `LINE`, `TEXT`.

### `POST /dxf`

Same entity payload → ASCII DXF **AC1009**, CRLF, layer `TRACE`.

## 5. Key files

- `tools/cad-trace/vectorize_potrace.py` — Potrace outlines  
- `tools/cad-trace/semantic_hybrid.py` — circle promote + text boxes/OCR  
- `tools/cad-trace/server.py` — v5 helper  
- `utilities/cad-jpeg-dxf/` — UI  
- `tools/cad-trace/_bench_vs_convertio.py` — gold vs Convertio tank DXF  

## 6. Testing

1. Tank 3-view PNG → tens of polylines (not thousands); DXF opens in AutoCAD  
2. Compare ballpark entity/vertex counts to Convertio gold DXF  
3. Curb drawing + erase text → wall outline without dim spaghetti  
4. Helper down / non-AC1009 → clear download error  

## 7. History

| Version | Notes |
|---------|-------|
| v1–v3 | LSD / contour experiments |
| v4 | Image2CAD RANSAC circles + LSD |
| v5 | Potrace outlines + ezdxf R12 (Convertio parity target) |
