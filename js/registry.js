/**
 * Central registry — utilities, design tools, and guidelines/reference pages.
 */

const UTILITIES = [
  {
    id: 'gemini-text-stripper',
    name: 'Gemini Text Stripper',
    description:
      'Paste clipboard text from Gemini and strip LaTeX/math formatting into plain, Markdown, or Word-ready text.',
    path: 'utilities/gemini-text-stripper/index.html',
    icon: '✂️',
    type: 'utility',
  },
  {
    id: 'gemini-table-excel',
    name: 'Gemini Table to Excel',
    description:
      'Paste a table copied from Gemini — get TSV to paste into Excel, or download as .xlsx.',
    path: 'utilities/gemini-table-excel/index.html',
    icon: '📊',
    type: 'utility',
  },
  {
    id: 'snippet-saver',
    name: 'Snippet Saver',
    description:
      'Save paragraphs with rich formatting, names, and tags. Search, filter, and copy snippets to clipboard.',
    path: 'utilities/snippet-saver/index.html',
    icon: '📝',
    type: 'utility',
  },
  {
    id: 'image-ocr',
    name: 'Image OCR',
    description:
      'Paste a scanned PDF or screenshot — extract text locally with smart line breaks and table column detection.',
    path: 'utilities/image-ocr/index.html',
    icon: '📷',
    type: 'utility',
  },
  {
    id: 'rephraser',
    name: 'Rephraser',
    description:
      'Rephrase text in the browser with FLAN-T5 — polite, professional, casual, legal, and grammar-check tones.',
    path: 'utilities/rephraser/index.html',
    icon: '✍️',
    type: 'utility',
  },
  {
    id: 'chat-trimmer',
    name: 'Chat Trimmer',
    description:
      'Paste exported WhatsApp chat and keep only message text — timestamps and sender names removed, line breaks preserved.',
    path: 'utilities/chat-trimmer/index.html',
    icon: '💬',
    type: 'utility',
  },
  {
    id: 'cad-jpeg-dxf',
    name: 'CAD JPEG → DXF',
    description:
      'Paste a printed CAD photo — local OpenCV line trace + optional DeepSeek watermark filter; preview and download DXF.',
    path: 'utilities/cad-jpeg-dxf/index.html',
    icon: '📐',
    type: 'utility',
  },
  {
    id: 'mail-merge-studio',
    name: 'Mail Merge Studio',
    description:
      'Word .doc/.docx [TOKEN] template + Excel rows → batch DOCX or PDF (local .NET helper; Word required for .doc and PDF).',
    path: 'utilities/mail-merge-studio/index.html',
    icon: '📨',
    type: 'utility',
  },
  {
    id: 'gps-converter',
    name: 'GPS Converter',
    description:
      'Convert lat/long between decimal degrees, DMS, and decimal minutes — live conversion with one-click copy.',
    path: 'utilities/gps-converter/index.html',
    icon: '🧭',
    type: 'utility',
  },
];

const DESIGN = [
  {
    id: 'cable-tools',
    name: 'Cable Tools',
    description:
      'IEC 60364-5-52 cable ampacity tables for PVC/PVC and XLPE/PVC cables with installation correction factors.',
    path: 'utilities/cable-tools/index.html',
    icon: '🔌',
    type: 'design',
  },
  {
    id: 'cable-selection-wizard',
    name: 'Cable Selection Wizard',
    description:
      'Enter load, safety factor, length, and derating — get 5 nearest cable size options with voltage drop.',
    path: 'utilities/cable-selection-wizard/index.html',
    icon: '🧙',
    type: 'design',
  },
  {
    id: 'hose-reel-design',
    name: 'Hose Reel System Design',
    description:
      'BOMBA / MS 1489 hose reel tank sizing with modular steel panel layout (W × L × H).',
    path: 'utilities/hose-reel-design/index.html',
    icon: '🚒',
    type: 'design',
  },
  {
    id: 'breaker-discrimination',
    name: 'Breaker Discrimination',
    description:
      'TCC waterfall study for ACB, MCCB, MCB — overlap alerts, time-delay & current-limiting options, PDF export.',
    path: 'utilities/breaker-discrimination/index.html',
    icon: '⚡',
    type: 'design',
  },
  {
    id: 'lv-earthing-sizing',
    name: 'LV Earthing Sizing',
    description:
      'TNB transformer & genset earth conductor sizing — Isc, k-factor, adiabatic busbar and neutral cable checks.',
    path: 'utilities/lv-earthing-sizing/index.html',
    icon: '⏚',
    type: 'design',
  },
  {
    id: 'breaker-cable-coordination',
    name: 'Breaker-Cable Coordination',
    description:
      'Compare breaker trip curve with cable thermal withstand — verify short-circuit protection at prospective fault current.',
    path: 'utilities/breaker-cable-coordination/index.html',
    icon: '🔗',
    type: 'design',
  },
  {
    id: 'power-factor-design',
    name: 'Power Factor Correction',
    description:
      'APFC bank sizing from kW and target PF — stepped cap ratios, required vs designed kVAr, PDF report.',
    path: 'utilities/power-factor-design/index.html',
    icon: '📐',
    type: 'design',
  },
  {
    id: 'motor-start-pf',
    name: 'Motor Start & System PF',
    description:
      '3-phase motor start inrush and system PF transient simulation — charts, starter methods, CSV export.',
    path: 'utilities/motor-start-pf/index.html',
    icon: '⚡',
    type: 'design',
  },
];

const REFERENCES = [
  {
    id: 'span-water-storage',
    name: 'SPAN Water Storage',
    description:
      'Minimum storage cistern capacities and water demand estimation tables from SPAN Uniform Technical Guidelines.',
    path: 'references/span-water-storage/index.html',
    icon: '💧',
    type: 'reference',
  },
  {
    id: 'ubbl-fire-protection',
    name: 'UBBL 10th Schedule — Fire Protection',
    description:
      'UBBL 2021 Tenth Schedule — fire alarm & extinguishment requirements by occupancy, Notes 1–5, and dry/wet riser By-laws 230–231.',
    path: 'references/ubbl-fire-protection/index.html',
    icon: '🧯',
    type: 'reference',
  },
  {
    id: 'tnb-electricity',
    name: 'TNB Metering & Tariff',
    description:
      'TNB meter sizes, MD ranges, security deposits, and RP4 tariff rates (domestic, LV, MV, HV) for Peninsular Malaysia.',
    path: 'references/tnb-electricity/index.html',
    icon: '⚡',
    type: 'reference',
  },
  {
    id: 'lightning-protection',
    name: 'LPS Class & Methods',
    description:
      'MS IEC 62305-2:2010 single-zone R1–R3 risk assessment; 62305-3 LPS class tables — rolling sphere, mesh, protection angle.',
    path: 'references/lightning-protection/index.html',
    icon: '🌩️',
    type: 'reference',
  },
  {
    id: 'ms1525-indoor-lighting',
    name: 'MS 1525 Indoor Lighting',
    description:
      'MS 1525:2019 Chapter 6 — recommended indoor illuminance (lux) and lighting power density (W/m²) tables.',
    path: 'references/ms1525-indoor-lighting/index.html',
    icon: '💡',
    type: 'reference',
  },
  {
    id: 'ms1525-lighting-power',
    name: 'MS 1525 Lighting & Power',
    description:
      'MS 1525:2019 — LPD (W/m²), socket/plug-load note (no W/m² table), ACMV COP/kWe/RT, office BEI; no lux.',
    path: 'references/ms1525-lighting-power/index.html',
    icon: '⚡',
    type: 'reference',
  },
  {
    id: 'my-contract-forms',
    name: 'MY Contract Forms — Qty & Variation',
    description:
      'PAM, PWD, IEM (engineer/BEM side), and FIDIC — with and without quantities: BQ status, short/extra, provisional sums, and a TNB substation building.',
    path: 'references/my-contract-forms/index.html',
    icon: '📋',
    type: 'reference',
  },
];

/** @deprecated Use UTILITIES + DESIGN — kept for older scripts */
const UTILITY_REGISTRY = UTILITIES.concat(DESIGN);
