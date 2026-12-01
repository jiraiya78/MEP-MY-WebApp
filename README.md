# WebApp Utility

Local collection of small web tools and M&amp;E design calculators. Each tool is a standalone HTML page. There is **no installer** and **no npm build**. Most tools are static-only; **CAD JPEG → DXF** uses an optional local Python helper, and **Mail Merge Studio** uses an optional local .NET helper (+ Word for PDF).

Copy the folder, start a local web server, open Chrome or Edge.

## Run it

**Windows (recommended):** double-click `start.bat`.

That runs `start.py` (Python 3.8+ / Win7-safe), serves the folder on [http://127.0.0.1:8080](http://127.0.0.1:8080/), and opens the browser. No `timeout.exe` required.

Or from the project folder:

```bat
python start.py
```

Then open `http://127.0.0.1:8080/` if the browser did not open.

Clipboard paste (`Ctrl+V` / Paste buttons) needs a **secure context** (localhost or HTTPS). Opening `index.html` as `file://` often blocks the Clipboard API.

Press `Ctrl+C` in the server window to stop.

## What you need to share this with others

Give them the whole project folder (zip or USB). They do **not** install Visual Studio, .NET, Node.js, or a desktop Tesseract/OCR program.

| Requirement | Needed? | Notes |
|-------------|---------|--------|
| Modern browser | **Yes** | Chrome or Edge (Windows). |
| Python 3 | **Recommended** | Only used by `start.bat` as a static file server. Any other local HTTP server is fine (IIS, nginx, `npx serve`, etc.). |
| Internet | **Optional** | Most tools work fully offline. **Image OCR** / **Rephraser** need internet **once** for models. **CAD JPEG → DXF** needs internet only if using DeepSeek watermark assist. |
| .NET SDK | **Optional** | Only for **Mail Merge Studio** helper (`tools/mail-merge`). |
| Node.js / npm | **No** | No `package.json`, no install step. |
| Native Tesseract OCR | **No** | Image OCR uses **Tesseract.js in the browser**, not a Windows Tesseract install. |
| Database / cloud backend | **No** | Static files + optional local helpers (`tools/cad-trace`, `tools/mail-merge`). Snippet Saver uses browser `localStorage`. |
| Microsoft Word | **Optional** | Required only for Mail Merge **PDF** export (COM). DOCX export needs the .NET helper only. |

### Python

`start.bat` runs `start.py` (binds `127.0.0.1:8080` and opens the browser). Recipients need Python 3.8+ on PATH, **or** they can serve the folder with any static server they already have.

### Image OCR (Tesseract.js)

- **Not** desktop Tesseract, **not** .NET, **not** a system install.
- The page loads `tesseract.js` from jsDelivr CDN (`https://cdn.jsdelivr.net/npm/tesseract.js@5/...`).
- On **first run**, the English language model (~2 MB) is downloaded and cached by the browser.
- After that, OCR can run offline if the CDN script and model stay in the cache. A clean browser / no network on first visit will fail until the files download.
- Processing stays in the browser; images are not uploaded to a server.

### Rephraser (Transformers.js)

- Loads `@huggingface/transformers` from jsDelivr CDN (no npm install).
- On **first run**, downloads FLAN-T5 weights (`Xenova/flan-t5-base`, ~250 MB; falls back to `flan-t5-small` if memory is tight).
- Inference runs in the browser via WebGPU when available, otherwise WASM. Text never leaves the device.
- After the model is cached, rephrasing can work offline.

### PDF export (jsPDF)

Cable Tools, Breaker Discrimination, LV Earthing, Breaker–Cable Coordination, and Power Factor Correction load **jsPDF from `vendor/` inside this repo**. Those PDFs work **offline** with no extra install.

### CAD JPEG → DXF (local helper)

1. Start the site with `start.bat` as usual (`http://localhost:8080`).
2. Double-click `tools\cad-trace\start-cad-trace.bat` (creates a venv, installs OpenCV once, serves `http://127.0.0.1:8765`).
3. Open **CAD JPEG → DXF**, paste a printed-CAD photo, optional DeepSeek API key for watermark assist, Convert, download DXF.

Geometry only (no auto scale). Open DXF in AutoCAD and scale / clean as needed.

## What’s in the app

**Utilities**

| Tool | What it does |
|------|----------------|
| Gemini Text Stripper | Clean Gemini / LaTeX clipboard text into plain, Markdown, or Word-ready text. |
| Snippet Saver | Named rich-text snippets with tags; stored in this browser’s `localStorage`. |
| Image OCR | Paste a screenshot or scan; extract text (line wrap + optional tables). |
| Rephraser | AI text rephrasing in-browser — 6 tone modes (professional, polite, casual, legal, etc.). |
| Chat Trimmer | Remove WhatsApp export timestamps and names; keep message lines only. |
| CAD JPEG → DXF | Printed CAD photo → vector preview + DXF (OpenCV helper + optional DeepSeek). |
| Mail Merge Studio | Word `[TOKEN]` template + Excel → ZIP of DOCX or PDF (local .NET helper; Word for PDF). |
| GPS Converter | Lat/long ↔ DMS ↔ decimal minutes, with paste pair and one-click copy (works on GitHub Pages). |

### Mail Merge Studio (local helper)

1. Start the site with `start.bat` (`http://localhost:8080`).
2. Double-click `tools\mail-merge\start-mail-merge.bat` (needs .NET SDK; serves `http://127.0.0.1:8766`).
3. Open **Mail Merge Studio**, load `.docx` + Excel, then **Generate DOCX** or **Generate PDF**.

**Design**

| Tool | What it does |
|------|----------------|
| Cable Tools | IEC 60364-5-52 ampacity tables, derating, PDF. |
| Cable Selection Wizard | Load → nearest cable sizes and voltage drop. |
| Hose Reel System Design | BOMBA / MS 1489 tank vs modular panel tank. |
| Breaker Discrimination | TCC waterfall, overlap, PDF. |
| LV Earthing Sizing | TNB transformer / genset earth conductor checks, PDF. |
| Breaker–Cable Coordination | Breaker curve vs cable thermal withstand, PDF. |
| Power Factor Correction | APFC bank sizing, PDF. |
| Motor Start & System PF | Motor inrush / system PF transient sim (charts, CSV). |

**Guidelines & reference**

| Tool | What it does |
|------|----------------|
| SPAN Water Storage | Cistern capacity / demand lookup. |
| UBBL 10th Schedule — Fire Protection | UBBL 2021 occupancy table, Notes 1–5, dry/wet riser By-laws 230–231. |
| TNB Metering & Tariff | Meter sizes, MD ranges, deposits, RP4 tariff (Jul 2025 – Dec 2027). |
| LPS Class & Methods | MS IEC 62305-3 LPS classes — rolling sphere, mesh, protection angle tables. |

Design and reference pages are **advisory**. Check current official documents before using values in a submission.

## Sharing checklist

1. Zip the whole folder (include `css/`, `js/`, `utilities/`, `references/`, `start.bat`, `index.html`).
2. Recipients unzip anywhere.
3. They install Python 3 **only if** they want to use `start.bat`; otherwise they serve the folder another way.
4. They use Chrome/Edge at `http://localhost:8080`.
5. For Image OCR and Rephraser, they need internet the first time (CDN + model weights).

Snippet Saver data lives **in that browser on that PC**. It is not inside the zip.

## License / credit

Local use. © Azri 2026.
