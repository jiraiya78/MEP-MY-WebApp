import {
  assessRiskDetailed,
  recommendMinimumLpl,
  labelFor,
  TOLERABLE_RISK,
} from './lps-risk.js';

const MARGIN = 14;
const CONTENT_W = 182;
const LABEL_COL = 78;
const VALUE_COL = MARGIN + LABEL_COL + 4;
const VALUE_W = CONTENT_W - LABEL_COL - 4;
const PAGE_W = 210;
const FOOTER_Y = 287;
const HEADER_H = 11;
const BODY_TOP = 22;
const TOTAL_PAGES_PLACEHOLDER = '%%TP%%';

const INK = { r: 28, g: 36, b: 48 };
const MUTED = { r: 90, g: 98, b: 110 };
const LINE = { r: 200, g: 206, b: 214 };
const PASS = { r: 22, g: 120, b: 72 };
const FAIL = { r: 180, g: 48, b: 40 };

function getJsPDF() {
  return window.jspdf?.jsPDF ?? window.jsPDF ?? null;
}

/** Latin-1 safe text for Helvetica (no replacement with ?). */
function pdfText(text) {
  return String(text)
    .replace(/\u2014/g, '-')
    .replace(/\u2013/g, '-')
    .replace(/\u2212/g, '-')
    .replace(/\u00D7/g, 'x')
    .replace(/×/g, 'x')
    .replace(/²/g, '2')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** @returns {{ plain: string } | { mant: string, exp: number }} */
function riskSciParts(value) {
  if (!Number.isFinite(value) || value === 0) return { plain: '0' };
  const abs = Math.abs(value);
  const exp = Math.floor(Math.log10(abs));
  const mant = value / Math.pow(10, exp);
  return { mant: mant.toFixed(2), exp };
}

/** Plain-text fallback (tables that still need a string width estimate). */
function formatRiskPdf(value) {
  const p = riskSciParts(value);
  if (p.plain) return p.plain;
  return `${p.mant} x 10^${p.exp}`;
}

function reportDate() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function passLabel(ok) {
  return ok ? 'Within Tolerable Risk' : 'Exceeds Tolerable Risk';
}

function drawPageChrome(doc, reportTitle, pageNum) {
  doc.setFillColor(INK.r, INK.g, INK.b);
  doc.rect(0, 0, PAGE_W, HEADER_H, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text(pdfText(reportTitle).slice(0, 72), MARGIN, 7.2);
  doc.setFont('helvetica', 'normal');
  doc.text('MS IEC 62305-2', PAGE_W - MARGIN, 7.2, { align: 'right' });
  doc.setTextColor(INK.r, INK.g, INK.b);

  doc.setDrawColor(LINE.r, LINE.g, LINE.b);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, FOOTER_Y - 4, PAGE_W - MARGIN, FOOTER_Y - 4);
  doc.setFontSize(7.5);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text(`Report Date: ${reportDate()}`, MARGIN, FOOTER_Y);
  doc.text(
    pdfText(`Page ${pageNum} of ${TOTAL_PAGES_PLACEHOLDER}`),
    PAGE_W - MARGIN,
    FOOTER_Y,
    { align: 'right' }
  );
  doc.setTextColor(0);
}

function ensureSpace(doc, y, need, reportTitle) {
  if (y + need > FOOTER_Y - 10) {
    const page = doc.internal.getCurrentPageInfo().pageNumber;
    drawPageChrome(doc, reportTitle, page);
    doc.addPage();
    drawPageChrome(doc, reportTitle, doc.internal.getCurrentPageInfo().pageNumber);
    return BODY_TOP;
  }
  return y;
}

function sectionTitle(doc, y, title, reportTitle) {
  y = ensureSpace(doc, y, 14, reportTitle);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(INK.r, INK.g, INK.b);
  doc.text(pdfText(title).toUpperCase(), MARGIN, y);
  y += 2.5;
  doc.setDrawColor(INK.r, INK.g, INK.b);
  doc.setLineWidth(0.35);
  doc.line(MARGIN, y, MARGIN + CONTENT_W, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);
  return y + 5;
}

function writeSup(doc, x, y, base, sup, size = 9) {
  doc.setFontSize(size);
  doc.text(pdfText(base), x, y);
  const w = doc.getTextWidth(pdfText(base));
  doc.setFontSize(size * 0.62);
  const supY = y - size * 0.28;
  const supText = pdfText(String(sup));
  doc.text(supText, x + w + 0.15, supY);
  const sw = doc.getTextWidth(supText);
  doc.setFontSize(size);
  return x + w + sw + 0.8;
}

/**
 * Draw scientific notation with true superscript exponent: 1.23 x 10^-5
 * @returns {number} x after the drawn text
 */
function writeSci(doc, x, y, value, size = 8.5) {
  const p = riskSciParts(value);
  doc.setFontSize(size);
  if (p.plain) {
    doc.text(p.plain, x, y);
    return x + doc.getTextWidth(p.plain);
  }
  const prefix = `${p.mant} x `;
  doc.text(prefix, x, y);
  return writeSup(doc, x + doc.getTextWidth(prefix), y, '10', String(p.exp), size);
}

/** Draw "10" with superscript exponent (e.g. 10^-6). */
function writeTenPow(doc, x, y, exp, size = 8.5) {
  return writeSup(doc, x, y, '10', String(exp), size);
}

function writeAreaM2(doc, x, y, numeric, size = 9) {
  doc.setFontSize(size);
  doc.setFont('helvetica', 'normal');
  const num = pdfText(String(numeric));
  doc.text(num, x, y);
  return writeSup(doc, x + doc.getTextWidth(num) + 1.2, y, 'm', '2', size);
}

function drawNgValue(doc, x, y, ng, size = 8.5) {
  doc.setFontSize(size);
  const prefix = `${ng} strikes/`;
  doc.text(prefix, x, y);
  let cx = x + doc.getTextWidth(prefix);
  cx = writeSup(doc, cx, y, 'km', '2', size);
  doc.text('/year', cx, y);
}

function kvRow(doc, y, label, value, reportTitle, indent = 0) {
  y = ensureSpace(doc, y, 7, reportTitle);
  const lx = MARGIN + indent;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text(pdfText(label), lx, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);
  const lines = doc.splitTextToSize(pdfText(value), VALUE_W - indent);
  if (lines.length === 1) {
    doc.text(lines[0], VALUE_COL, y);
    return y + 5.5;
  }
  let cy = y;
  lines.forEach((line, i) => {
    cy = ensureSpace(doc, cy, 5, reportTitle);
    doc.text(line, i === 0 ? VALUE_COL : lx + 4, cy);
    cy += 4.5;
  });
  return cy + 1;
}

/** Label + scientific value with superscript exponent. */
function kvRowSci(doc, y, label, value, reportTitle, indent = 0) {
  y = ensureSpace(doc, y, 7, reportTitle);
  const lx = MARGIN + indent;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text(pdfText(label), lx, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);
  writeSci(doc, VALUE_COL, y, value, 8.5);
  return y + 5.5;
}

function formulaLine(doc, y, text, reportTitle, indent = 6) {
  y = ensureSpace(doc, y, 6, reportTitle);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(40, 44, 52);
  const lines = doc.splitTextToSize(pdfText(text), CONTENT_W - indent);
  doc.text(lines, MARGIN + indent, y);
  doc.setTextColor(0);
  return y + lines.length * 4.2 + 1.5;
}

function drawOutcomeTable(doc, y, detail, reportTitle) {
  y = ensureSpace(doc, y, 40, reportTitle);
  const cols = [52, 38, 38, 54];
  const headers = ['Risk Parameter', 'Calculated R', 'Tolerable RT', 'Assessment'];
  const rows = [
    {
      name: 'R1 - Loss of Human Life',
      r: detail.r1,
      rt: TOLERABLE_RISK.r1,
      status: passLabel(detail.pass.r1),
    },
    {
      name: 'R2 - Loss of Essential Service',
      r: detail.r2,
      rt: TOLERABLE_RISK.r2,
      status: passLabel(detail.pass.r2),
    },
    {
      name: 'R3 - Loss of Cultural Heritage',
      r: detail.r3,
      rt: TOLERABLE_RISK.r3,
      status: passLabel(detail.pass.r3),
    },
  ];

  const rowH = 7;
  let x = MARGIN;
  doc.setFillColor(240, 243, 247);
  doc.rect(MARGIN, y - 4.5, CONTENT_W, rowH + 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  headers.forEach((h, i) => {
    doc.text(pdfText(h), x + 2, y);
    x += cols[i];
  });
  y += rowH;
  doc.setDrawColor(LINE.r, LINE.g, LINE.b);
  doc.setLineWidth(0.15);

  rows.forEach((row) => {
    y = ensureSpace(doc, y, rowH + 2, reportTitle);
    x = MARGIN;
    doc.line(MARGIN, y - 4, MARGIN + CONTENT_W, y - 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(0);
    doc.text(pdfText(row.name), x + 2, y);
    x += cols[0];
    writeSci(doc, x + 2, y, row.r, 8);
    x += cols[1];
    writeSci(doc, x + 2, y, row.rt, 8);
    x += cols[2];
    const ok = row.status.startsWith('Within');
    doc.setTextColor(ok ? PASS.r : FAIL.r, ok ? PASS.g : FAIL.g, ok ? PASS.b : FAIL.b);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(pdfText(row.status), x + 2, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0);
    y += rowH;
  });
  doc.line(MARGIN, y - 4, MARGIN + CONTENT_W, y - 4);
  return y + 4;
}

function drawLplTable(doc, y, lplScan, reportTitle) {
  y = ensureSpace(doc, y, 30, reportTitle);
  const cols = [22, 14, 36, 36, 36, 38];
  const headers = ['LPL', 'Pb', 'R1', 'R2', 'R3', 'All RT Met'];
  let x = MARGIN;
  const rowH = 6.5;

  doc.setFillColor(240, 243, 247);
  doc.rect(MARGIN, y - 4.5, CONTENT_W, rowH + 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  headers.forEach((h, i) => {
    doc.text(pdfText(h), x + 1.5, y);
    x += cols[i];
  });
  y += rowH;

  lplScan.forEach((row) => {
    y = ensureSpace(doc, y, rowH + 1, reportTitle);
    doc.setDrawColor(LINE.r, LINE.g, LINE.b);
    doc.line(MARGIN, y - 4, MARGIN + CONTENT_W, y - 4);
    const ok = row.pass.r1 && row.pass.r2 && row.pass.r3;
    x = MARGIN;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(0);
    doc.text(pdfText(row.level === 'none' ? 'None' : row.level), x + 1.5, y);
    x += cols[0];
    doc.text(String(row.pb), x + 1.5, y);
    x += cols[1];
    writeSci(doc, x + 1.5, y, row.r1, 7.5);
    x += cols[2];
    writeSci(doc, x + 1.5, y, row.r2, 7.5);
    x += cols[3];
    writeSci(doc, x + 1.5, y, row.r3, 7.5);
    x += cols[4];
    doc.setFontSize(7.5);
    doc.text(ok ? 'Yes' : 'No', x + 1.5, y);
    y += rowH;
  });
  doc.line(MARGIN, y - 4, MARGIN + CONTENT_W, y - 4);
  return y + 5;
}

/**
 * Formula line containing a 10^n term drawn with superscript exponent.
 * @param {string} before  text before 10^n
 * @param {number} exp
 * @param {string} after   text after 10^n
 */
function formulaLineTenPow(doc, y, before, exp, after, reportTitle, indent = 6) {
  y = ensureSpace(doc, y, 6, reportTitle);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(40, 44, 52);
  const x0 = MARGIN + indent;
  const pre = pdfText(before);
  doc.text(pre, x0, y);
  let cx = x0 + doc.getTextWidth(pre);
  cx = writeTenPow(doc, cx, y, exp, 8.5);
  doc.setFontSize(8.5);
  doc.setTextColor(40, 44, 52);
  doc.text(pdfText(after), cx, y);
  doc.setTextColor(0);
  return y + 5.7;
}

function summaryBox(doc, y, reportTitle) {
  y = ensureSpace(doc, y, 28, reportTitle);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(LINE.r, LINE.g, LINE.b);
  doc.roundedRect(MARGIN, y, CONTENT_W, 24, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Standard Basis', MARGIN + 4, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  const note = doc.splitTextToSize(
    pdfText(
      'Risk components per MS IEC 62305-2:2010 Clause 6.9.2 (single zone). ND/NM/NL/NI per Annex A; PA-PZ per Annex B; loss factors per Annex C. Tolerable risk RT per Table 4.'
    ),
    CONTENT_W - 8
  );
  doc.text(note, MARGIN + 4, y + 12);
  doc.setTextColor(0);
  return y + 30;
}

/**
 * @param {string} assessmentName
 * @param {object} inputs
 */
export function generateLpsRiskPdf(assessmentName, inputs) {
  const JsPDF = getJsPDF();
  if (!JsPDF) {
    throw new Error('PDF library failed to load. Please refresh the page.');
  }

  const reportTitle = pdfText((assessmentName || '').trim() || 'LPS Risk Assessment');
  const detail = assessRiskDetailed(inputs);
  const recommendedLpl = pdfText(recommendMinimumLpl(inputs));

  const doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawPageChrome(doc, reportTitle, 1);

  let y = 28;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(reportTitle, CONTENT_W);
  doc.text(titleLines, MARGIN, y);
  y += titleLines.length * 6.5 + 3;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text('Lightning Protection Risk Assessment', MARGIN, y);
  y += 5;
  doc.setFontSize(8.5);
  doc.text('MS IEC 62305-2:2010 - Single-Zone Structure', MARGIN, y);
  doc.setTextColor(0);
  y += 10;

  y = sectionTitle(doc, y, '1.0 Input Data', reportTitle);
  y = kvRow(doc, y, 'Structure Length', `${detail.length} m`, reportTitle);
  y = kvRow(doc, y, 'Structure Width', `${detail.width} m`, reportTitle);
  y = kvRow(doc, y, 'Structure Height', `${detail.height} m`, reportTitle);
  y = kvRow(doc, y, 'Tower / Protrusion Height', `${detail.towerHeight} m`, reportTitle);
  y = kvRow(doc, y, 'Effective Height H', `${detail.effectiveHeight} m`, reportTitle);
  y = ensureSpace(doc, y, 6, reportTitle);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text('Ground Flash Density Ng', MARGIN, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);
  drawNgValue(doc, VALUE_COL, y, detail.ng);
  y += 5.5;

  y = kvRow(doc, y, 'Danger Classification', labelFor('danger', inputs.danger), reportTitle);
  y = kvRow(doc, y, 'Occupation of Structure', labelFor('occupation', inputs.occupation), reportTitle);
  y = kvRow(doc, y, 'Electrical Line', labelFor('electricalLine', inputs.electricalLine), reportTitle);
  y = kvRow(doc, y, 'Surrounding Structures', labelFor('surrounding', inputs.surrounding), reportTitle);
  y = kvRow(doc, y, 'Fire / Mechanical Risk', labelFor('fireRisk', inputs.fireRisk), reportTitle);
  y = kvRow(doc, y, 'Essential Public Service', labelFor('service', inputs.service), reportTitle);
  y = kvRow(doc, y, 'SPD Protection', labelFor('spd', inputs.spd), reportTitle);
  y = kvRow(
    doc,
    y,
    'Existing LPS Class',
    labelFor('protectionLevel', inputs.protectionLevel),
    reportTitle
  );

  y += 4;
  y = sectionTitle(doc, y, '2.0 Assessment Summary', reportTitle);
  y = ensureSpace(doc, y, 8, reportTitle);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text('Collection Area AD', MARGIN, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);
  writeAreaM2(doc, VALUE_COL, y, Math.round(detail.ad).toLocaleString('en-US'), 8.5);
  y += 5.5;

  y = kvRow(doc, y, 'ND (Events per Year)', detail.nd.toFixed(6), reportTitle);
  y = kvRow(doc, y, 'Pb (LPS Factor)', String(detail.pb), reportTitle);
  y = kvRow(doc, y, 'Required LPS (R <= RT)', recommendedLpl, reportTitle);
  y += 2;
  y = drawOutcomeTable(doc, y, detail, reportTitle);
  y = summaryBox(doc, y, reportTitle);

  doc.addPage();
  drawPageChrome(doc, reportTitle, doc.internal.getCurrentPageInfo().pageNumber);
  y = BODY_TOP;

  y = sectionTitle(doc, y, '3.0 Calculation Detail', reportTitle);
  y = formulaLine(
    doc,
    y,
    'MS IEC 62305-2:2010 Eq. (5): RX = NX x PX x LX. Single-zone structure (Clause 6.9.2).',
    reportTitle,
    0
  );

  y = sectionTitle(doc, y, '3.1 Geometry and Dangerous Events', reportTitle);
  y = formulaLine(doc, y, 'AD = L x W + 2 x (3 x H) x (L + W) + pi x (3 x H)^2  (Eq. A.2)', reportTitle);
  y = formulaLine(
    doc,
    y,
    `    L = ${detail.length} m,  W = ${detail.width} m,  H = ${detail.height} m, tower = ${detail.towerHeight} m`,
    reportTitle,
    4
  );
  y = ensureSpace(doc, y, 6, reportTitle);
  doc.setFontSize(8.5);
  doc.setTextColor(40, 44, 52);
  doc.text('    AD =', MARGIN + 4, y);
  writeAreaM2(doc, MARGIN + 22, y, detail.ad.toFixed(2), 8.5);
  y += 5;
  y = ensureSpace(doc, y, 6, reportTitle);
  doc.text('    AM =', MARGIN + 4, y);
  writeAreaM2(doc, MARGIN + 22, y, detail.am.toFixed(2), 8.5);
  doc.setTextColor(0);
  y += 5.5;
  y = formulaLine(doc, y, 'AM = 2 x 500 x (L + W) + pi x 500^2  (Eq. A.7)', reportTitle, 4);
  y = formulaLine(doc, y, `    Cd = ${detail.cd}  (Table A.1)`, reportTitle, 4);
  y = formulaLineTenPow(doc, y, '    ND = Ng x AD x Cd x ', -6, '  (Eq. A.4)', reportTitle, 4);
  y = formulaLine(doc, y, `    ND = ${detail.nd.toFixed(8)} /year`, reportTitle, 4);
  y = formulaLineTenPow(doc, y, '    NM = Ng x AM x ', -6, '  (Eq. A.6)', reportTitle, 4);
  y = formulaLine(doc, y, `    NM = ${detail.nm.toFixed(8)} /year`, reportTitle, 4);
  if (detail.nl > 0) {
    y = formulaLineTenPow(
      doc,
      y,
      '    NL = Ng x AL x CI x CE x CT x ',
      -6,
      '  (Eq. A.8, LL = 1000 m)',
      reportTitle,
      4
    );
    y = formulaLine(doc, y, `    NL = ${detail.nl.toFixed(8)} /year`, reportTitle, 4);
    y = formulaLineTenPow(
      doc,
      y,
      '    NI = Ng x AI x CI x CE x CT x ',
      -6,
      '  (Eq. A.10)',
      reportTitle,
      4
    );
    y = formulaLine(doc, y, `    NI = ${detail.ni.toFixed(8)} /year`, reportTitle, 4);
  }

  y = sectionTitle(doc, y, '3.2 Loss and Probability Factors', reportTitle);
  y = kvRow(doc, y, 'hz (Table C.6)', String(detail.hz), reportTitle, 4);
  y = kvRow(doc, y, 'rf (Table C.5)', String(detail.rf), reportTitle, 4);
  y = kvRow(doc, y, 'Lf (L1, Table C.2)', String(detail.lf1), reportTitle, 4);
  y = kvRow(doc, y, 'Lo (L1, Table C.2)', String(detail.lo1), reportTitle, 4);
  y = kvRow(doc, y, 'Lf (L2, Table C.8)', String(detail.lf2), reportTitle, 4);
  y = kvRow(doc, y, 'Lo (L2, Table C.8)', String(detail.lo2), reportTitle, 4);
  y = kvRow(doc, y, 'Lf (L3 cultural)', String(detail.lf3), reportTitle, 4);
  y = kvRowSci(doc, y, 'LA = rt x LT (Eq. C.1)', detail.la, reportTitle, 4);
  y = kvRowSci(doc, y, 'LB = rp x rf x hz x Lf (Eq. C.3)', detail.lb1, reportTitle, 4);
  y = kvRowSci(doc, y, 'LC = LO (Eq. C.4)', detail.lc1, reportTitle, 4);
  y = kvRow(doc, y, 'Pb (Table B.2)', String(detail.pb), reportTitle, 4);
  y = kvRow(doc, y, 'PA = PTA x Pb (Eq. B.1)', String(detail.pa), reportTitle, 4);
  y = kvRow(doc, y, 'PSPD (Table B.3)', String(detail.pspd), reportTitle, 4);
  y = kvRow(doc, y, 'PEB (Table B.7)', String(detail.peb), reportTitle, 4);
  y = kvRow(doc, y, 'PLI (Table B.9, UW 2.5 kV)', String(detail.pli), reportTitle, 4);
  y = kvRow(doc, y, 'PC = PSPD x CLD (Eq. B.2)', String(detail.pc), reportTitle, 4);
  y = kvRow(doc, y, 'PM = PSPD x PMS (Eq. B.3)', String(detail.pm), reportTitle, 4);
  y = kvRow(doc, y, 'PU (Eq. B.8)', String(detail.pu), reportTitle, 4);
  y = kvRow(doc, y, 'PV (Eq. B.9)', String(detail.pv), reportTitle, 4);
  y = kvRow(doc, y, 'PW (Eq. B.10)', String(detail.pw), reportTitle, 4);
  y = kvRow(doc, y, 'PZ (Eq. B.11)', String(detail.pz), reportTitle, 4);

  y = sectionTitle(doc, y, '3.3 R1 Risk Components', reportTitle);
  for (const [key, val] of Object.entries(detail.components.r1)) {
    y = kvRowSci(doc, y, key, val, reportTitle, 4);
  }
  y = kvRowSci(doc, y, 'R1 Total', detail.r1, reportTitle, 4);

  y = sectionTitle(doc, y, '3.4 R2 Risk Components', reportTitle);
  for (const [key, val] of Object.entries(detail.components.r2)) {
    y = kvRowSci(doc, y, key, val, reportTitle, 4);
  }
  y = kvRowSci(doc, y, 'R2 Total', detail.r2, reportTitle, 4);

  y = sectionTitle(doc, y, '3.5 R3 Risk Components', reportTitle);
  for (const [key, val] of Object.entries(detail.components.r3)) {
    y = kvRowSci(doc, y, key, val, reportTitle, 4);
  }
  y = kvRowSci(doc, y, 'R3 Total', detail.r3, reportTitle, 4);

  y = sectionTitle(doc, y, '3.6 LPL Sensitivity (Pb, Table B.2)', reportTitle);
  y = formulaLine(
    doc,
    y,
    'R1, R2, R3 recomputed for each LPS class (Pb) with other inputs unchanged:',
    reportTitle,
    0
  );
  y = drawLplTable(doc, y, detail.lplScan, reportTitle);

  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawPageChrome(doc, reportTitle, p);
  }

  doc.putTotalPages(TOTAL_PAGES_PLACEHOLDER);

  const safeName = reportTitle
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'lps-risk';
  doc.save(`${safeName}-${Date.now()}.pdf`);
}
