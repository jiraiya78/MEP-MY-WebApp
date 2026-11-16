# WebApp Utility — Agent Context

## Purpose

Local-first collection of small, single-purpose web utilities for Windows. Each utility is a standalone page; the home page lists all available tools. No shared backend, no npm — open in a browser via a local HTTP server. Optional local helpers: Python (`tools/cad-trace`) and .NET (`tools/mail-merge`).

## Running locally

Clipboard API (`navigator.clipboard`) requires a **secure context** (localhost or HTTPS). Opening `index.html` as `file://` may block paste-from-clipboard.

**Recommended:** double-click `start.bat` or run:

```bat
python -m http.server 8080
```

Then open `http://localhost:8080` in Chrome or Edge.

## Dependencies (sharing / runtime)

This is **static HTML/CSS/JS**. Recipients do **not** need Visual Studio, .NET, Node, or a native Tesseract install.

| Piece | Role |
|-------|------|
| Chrome / Edge | Runtime. |
| Python 3 | Optional; `start.bat` uses `python -m http.server 8080`. Any static file server works. |
| jsPDF (+ autoTable for Cable Tools) | Bundled under `utilities/*/vendor/` — offline PDF export. |
| Tesseract.js v5 | **CDN only**, Image OCR. Browser WASM OCR — not desktop Tesseract, not .NET. First run downloads the English traineddata (~2 MB) from jsDelivr; then cache may allow offline use. |

**Image OCR script:** `https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js`

No `package.json`. Snippet Saver uses `localStorage` (`webapp-utility-snippets`).

## Project structure

```
WebApp Utility/
├── README.md               # User-facing run / share / dependencies
├── context.md              # This file — agent context
├── index.html              # Home page
├── start.bat               # Local server launcher (Windows + Python)
├── css/
│   ├── theme.css           # Shared theme — dark + desert-sand light
│   └── reference.css       # Guidelines / reference pages
├── js/
│   ├── registry.js         # UTILITIES, DESIGN, REFERENCES (home cards)
│   ├── home.js             # Renders home grids from registry
│   └── theme.js            # Dark / light toggle (localStorage `webapp-utility-theme`)
├── utilities/
│   ├── gemini-text-stripper/
│   ├── snippet-saver/
│   ├── image-ocr/
│   ├── cable-tools/        # vendor/jspdf + autotable
│   ├── cable-selection-wizard/
│   ├── hose-reel-design/
│   ├── breaker-discrimination/  # vendor/jspdf
│   ├── lv-earthing-sizing/      # vendor/jspdf
│   ├── breaker-cable-coordination/
│   └── power-factor-design/
└── references/
    ├── span-water-storage/
    └── ubbl-fire-protection/
```

Home cards come from `js/registry.js` only (`index.html` does not duplicate the list).

## Adding a new utility

1. Create `utilities/<slug>/` (or `references/<slug>/`) with `index.html` (+ JS/CSS).
2. Register in `js/registry.js` (`UTILITIES`, `DESIGN`, or `REFERENCES`):

   ```js
   {
     id: 'my-utility',
     name: 'Display Name',
     description: 'Short description for the home card.',
     path: 'utilities/my-utility/index.html',
     icon: '🔧',
     type: 'utility', // or 'design' | 'reference'
   }
   ```

3. Reuse `css/theme.css`.
4. Update this file’s lists and notes below.

## Design conventions

- **Theme:** Dark by default (`#282a36` bg, `#bd93f9` accent). Light mode uses desert sand (`#EDC9AF`) via `html[data-theme="light"]`. Toggle in every `.app-header` (`js/theme.js`).
- **UX:** Large tap/click targets, minimal steps, auto-output where possible.
- **Stack:** Vanilla HTML, CSS, JavaScript — no frameworks unless a utility truly needs one.
- **Target:** Windows desktop, Chrome/Edge, local use.

## Current tools

| ID | Name | Path | Description |
|----|------|------|-------------|
| `gemini-text-stripper` | Gemini Text Stripper | `utilities/gemini-text-stripper/` | Strip Gemini/LaTeX clipboard markup. Outputs: Basic, Markdown, Rich. |
| `gemini-table-excel` | Gemini Table to Excel | `utilities/gemini-table-excel/` | Markdown / TSV / spaced columns → TSV paste or .xlsx download (ExcelJS). |
| `snippet-saver` | Snippet Saver | `utilities/snippet-saver/` | Named rich-text snippets + tags in `localStorage`. |
| `image-ocr` | Image OCR | `utilities/image-ocr/` | Paste screenshot/scan; Tesseract.js OCR; wrap stitch + optional tables. |
| `rephraser` | Rephraser | `utilities/rephraser/` | Browser FLAN-T5 rephrasing via Transformers.js; 6 tone modes; WebGPU/WASM. |
| `chat-trimmer` | Chat Trimmer | `utilities/chat-trimmer/` | Strip `[time, date] Name:` WhatsApp export headers per line; preserve breaks. |
| `cad-jpeg-dxf` | CAD JPEG → DXF | `utilities/cad-jpeg-dxf/` | Printed CAD JPEG → DXF; helper `tools/cad-trace/` v4 — Image2CAD RANSAC circles + OpenCV LSD lines; optional DeepSeek; browser DXF. Sample refs in `sample repo/`. |
| `mail-merge-studio` | Mail Merge Studio | `utilities/mail-merge-studio/` | Word `.doc`/`.docx` `[TOKEN]` + Excel → DOCX/PDF ZIP; helper `tools/mail-merge/` on `:8766` (OpenXML merge; Word COM for `.doc` convert + PDF). |
| `cable-tools` | Cable Tools | `utilities/cable-tools/` | IEC 60364-5-52 ampacity, derating, PDF. |
| `cable-selection-wizard` | Cable Selection Wizard | `utilities/cable-selection-wizard/` | Load-based sizing, 5 nearest sizes, Vdrop. |
| `hose-reel-design` | Hose Reel System Design | `utilities/hose-reel-design/` | BOMBA / MS 1489 tank vs modular panels. |
| `breaker-discrimination` | Breaker Discrimination | `utilities/breaker-discrimination/` | TCC waterfall, overlap, PDF. |
| `lv-earthing-sizing` | LV Earthing Sizing | `utilities/lv-earthing-sizing/` | TNB TX/genset earth sizing, PDF. |
| `breaker-cable-coordination` | Breaker-Cable Coordination | `utilities/breaker-cable-coordination/` | Breaker vs cable thermal, PDF. |
| `power-factor-design` | Power Factor Correction | `utilities/power-factor-design/` | APFC bank sizing, PDF. |
| `span-water-storage` | SPAN Water Storage | `references/span-water-storage/` | SPAN cistern / demand tables. |
| `ubbl-fire-protection` | UBBL 10th Schedule — Fire Protection | `references/ubbl-fire-protection/` | UBBL 2021 Tenth Schedule — alarm/extinguishment codes, occupancy table, Notes 1–5, By-laws 230–231 (risers). |
| `tnb-electricity` | TNB Metering & Tariff | `references/tnb-electricity/` | Meter sizes, MD ranges, deposits (ESAH / TNB deposit sheet), RP4 tariffs Jul 2025 – Dec 2027. |
| `lightning-protection` | LPS Class & Methods | `references/lightning-protection/` | MS IEC 62305-2:2010 single-zone R1–R3 (`lps-risk.js`) + PDF/Excel (`lps-risk-analysis.xlsx` template via `build_lps_excel.py`; ExcelJS fill). 62305-3 tables. |
| `ms1525-indoor-lighting` | MS 1525 Indoor Lighting | `references/ms1525-indoor-lighting/` | MS 1525:2019 Ch. 6 — illuminance (Table 13), interior/exterior LPD (Tables 15–16), control-gear losses (Table 14). |
| `ms1525-lighting-power` | MS 1525 Lighting & Power | `references/ms1525-lighting-power/` | MS 1525:2019 — LPD (Tables 14–16 + controls); no socket W/m² table (Ch. 7 note); ACMV COP/kWe/RT (Ch. 8); office BEI ≈ 200 kWh/m²/yr (Ch. 10); no lux. |
| `my-contract-forms` | MY Contract Forms — Qty & Variation | `references/my-contract-forms/` | PAM 2018, PWD 203/203A, IEM civil & M&E (BEM does not publish a works form), FIDIC Red/Yellow/Silver 2017. BQ status, short/extra, provisional sum vs quantity, TNB substation building. |

## Image OCR — technical notes

**Engine:** Tesseract.js v5 in the browser (`index.html` CDN script + `ocr.js` formatter). English (`eng`). First visit needs network for the worker/WASM/traineddata.

**Input:** Clipboard image (`navigator.clipboard.read` or paste event) or file picker. Optional contrast preprocess on a canvas.

**Formatting (`ocr.js`):**

- Join words with spaces; tabs only when a row looks like a table (few cells, huge repeating column gaps).
- Justified prose gaps stay spaces.
- Stitch wrapped lines: all-caps title blocks join until a list/bullet; mixed-case wraps use right-edge + punctuation; do not treat ALL CAPS as a new heading.
- Optional aligned plain-text table when tab columns repeat.

**UI:** `utilities/image-ocr/` — `index.html`, `ocr.js`, `ocr.css`.

## Rephraser — technical notes

**Engine:** `@huggingface/transformers` v3.4 (CDN ESM) — `text2text-generation` with `Xenova/flan-t5-base`, fallback `Xenova/flan-t5-small` on load/inference failure.

**Device:** `device: 'auto'` (WebGPU when available, else WASM). `env.useBrowserCache = true`.

**Tones:** Polite, Professional (default), Grammar Check, Casual, Semi-Casual, Legal. Non-grammar tones run a **two-pass** flow: grammar correction first, then tone rewrite. Beam search (`num_beams: 4`) + short-output retry to reduce over-summarization.

**Lazy load:** Pipeline singleton in `rephraser.js`; first Rephrase click triggers download (~250 MB base). Max input 2,000 chars.

**Files:** `utilities/rephraser/` — `index.html`, `rephraser.js`, `rephraser.css`.

## Breaker Discrimination — technical notes

**Breakers:** Main + Downstream 1–4 waterfall. Each: In (A), type (ACB, MCCB-B/C/D, MCB-B/C/D).

**Chart:** Log-log time–current trip bands (thermal + magnetic). Red markers = overlap zones.

**Discrimination:** Adjacent pairs — downstream must trip before upstream (`t_down_max < t_up_min` fails).

**Simulated measures:** Time-delay on upstream; current-limiting on downstream.

**Advisory only:** ZSI, backup fuses, instantaneous adjustment, manufacturer TCC tables.

**PDF:** jsPDF from `utilities/breaker-discrimination/vendor/`.

## Hose Reel System Design — technical notes

**BOMBA / MS 1489 capacity:** 2,250 L first hose reel + 1,125 L per additional (max 9,000 L). Alternate project spec: 2,275 / 1,137.5 L (max 9,100 L).

**Tank volume:** Internal W×L×H from panel counts × module sizes. Effective volume deducts freeboard from height.

**Compliance:** Effective litres ≥ required litres. Suggests minimum height panels if undersized at current footprint.

**Files:** `bomba-rules.js` — `calcRequiredCapacity`, `calcTankVolume`, `BOMBA_NOTES`.

## Cable Selection Wizard — technical notes

**Inputs:** Power (kW) ↔ current (A), safety factor % (default 20), cable length, parallel sets, supply voltage, power factor, cable type, IEC derating checkboxes.

**Logic:** Design current = load × (1 + safety%). Per-cable current = design / parallel sets. Smallest size where `base × derating ≥ per-cable current`, then that size + next 4 (5 total).

**Voltage drop:** `(mV/A/m × Ib_design × L) / (1000 × parallel_sets)`.

**Data:** Imports `cable-data.js` from `cable-tools/`.

## Cable Tools — technical notes

**Standard:** IEC 60364-5-52 (Tables B.52.2–B.52.5). Base ratings: Cu, Method C, 30 °C ambient.

**Table columns:** 16 combinations — PVC/PVC and XLPE/PVC × armored / non-armored × 1–4 cores.

**Installation factors:** Ca, Cg, Ci, Cd, Cs multiply. Struck-through base when factors active.

**Cell detail:** OD, min. bending radius, mV/A/m, corrected ampacity. Vdrop calculator.

**PDF:** jsPDF + autoTable in `utilities/cable-tools/vendor/` (offline).

**Data:** `cable-data.js` — `AMPACITY_TABLE`, `PHYSICAL_TABLE`, `INSTALLATION_FACTORS`.

## LV Earthing Sizing — technical notes

TNB transformer and genset earth conductor sizing (Isc, k-factor, adiabatic busbar and neutral cable checks). PDF via `utilities/lv-earthing-sizing/vendor/jspdf.umd.min.js`. Logic in `constants.js` + `earthing.js`.

## Breaker–Cable Coordination — technical notes

Compare breaker trip curve with cable thermal withstand at prospective fault current. Reuses breaker `curves.js` and jsPDF from breaker-discrimination. `cable.js`, `chart.js`, `coordination.js`.

## Power Factor Correction — technical notes

APFC bank sizing from kW and target PF — stepped cap ratios, required vs designed kVAr, PDF. Uses jsPDF from `lv-earthing-sizing/vendor/`. `pf-calc.js` + `pf-design.js`.

## Snippet Saver — technical notes

**Storage:** `localStorage` key `webapp-utility-snippets` — `{ id, name, tags[], contentHtml, createdAt, updatedAt }`.

**Editor:** `contenteditable` + `document.execCommand`. Paste reads HTML or plain text.

**Copy:** Body click → HTML + plain via `ClipboardItem`. “Copy Raw” → plain text.

**Search / tags:** Case-insensitive; tag pills AND-filter.

## Gemini Text Stripper — technical notes

**Input:** Gemini clipboard (`$...$`, `\text{}`, `^` / `_`).

| Format | Use | Behaviour |
|--------|-----|-----------|
| Basic | Notepad | ASCII-ish; `W/m²` → `W/m2` |
| Markdown | Docs | Unicode, light structure |
| Rich | Word | Superscripts, × ≤ ≥ |

**Pipeline (`stripper.js`):** math delimiters → `\text{}` → fractions/symbols → scripts → cleanup → whitespace.

**Clipboard:** Paste uses `navigator.clipboard.readText()`; `input`/`paste` live-convert.

## References — technical notes

**SPAN Water Storage:** `span-data.js` + `reference.js`. Lookup tables; verify against current SPAN UTG.

## UBBL Fire Protection — technical notes

**Source:** UBBL 1984 (Amendment) 2021 — Tenth Schedule. Data in `ubbl-data.js`; UI in `reference.js` + `index.html`.

**2021 code changes (Note 2 — extinguishing):** A = sprinkler, B = water spray, C = foam, D = gaseous, F = other automatic, **G = hose reel**, **H = pressurised hydrant** (pre-2021 used A = hose reel, B = sprinkler).

**Note 3 — alarm:** 1 = auto detection, 2 = manual electric, 3 = signal indicator, 4 = PA, 5 = fireman intercom/FCC, 6 = auto monitoring, 7 = self-contained smoke detector.

**Notes 1–5:** Full text from Tenth Schedule (hazardous areas, code legends, emergency lighting, height measurement).

**Risers (not in schedule table):** By-law 230 dry riser (> 18 m and < 30 m topmost occupied floor); By-law 231 wet riser (> 30 m); MS 1489. By-law 197A(3) — riser in fire fighting access lobby.

**Open structure / corridor / open sided:** Criteria at end of Tenth Schedule (40% / 25% opening rules).

Verify against current gazetted UBBL before submission.

## TNB Metering & Tariff — technical notes

**Source:** TNB ESAH (metering §3, supply schemes Table 3-1); Connection Fee & Initial Deposit Estimation Sheet; ST jadual tarif RP4 (1 Jul 2025 – 31 Dec 2027).

**Metering:** Whole-current 10–100 A (1φ/3φ); LV CT >100 A/phase; MV/HV CT/VT per ESAH §3.5–3.6.

**Deposits:** Domestic fixed by business code (Appendix I-A); commercial/industrial by declared kW MD (Appendix I-A1, up to 60 kW tabulated); general rule = 2 months bill.

**Connection charges (Jadual 1, Kategori 3):** By kW MD and metering type (1 Fasa, 3 Fasa WC, CT ratios); columns (c)/(d) for lease vs substation land purchase scenarios.

**Tariff RP4:** Unbundled energy + capacity + network + retail; domestic ≤1,500 / >1,500 kWh energy tiers; ToU peak Mon–Fri 2pm–10pm; AFA monthly (not ICPT).

**Files:** `references/tnb-electricity/tnb-data.js`, `reference.js`, `index.html`.

## Future ideas (not implemented)

- URL encoder/decoder
- JSON formatter
- Base64 encode/decode
- Timestamp converter
- Vendor Tesseract.js locally so Image OCR needs no CDN
