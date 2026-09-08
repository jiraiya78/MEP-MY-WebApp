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
];

/** @deprecated Use UTILITIES + DESIGN — kept for older scripts */
const UTILITY_REGISTRY = UTILITIES.concat(DESIGN);
