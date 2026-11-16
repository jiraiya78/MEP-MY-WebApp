/**
 * Excel export — fills the openpyxl analysis workbook with current UI inputs.
 * Template: lps-risk-analysis.xlsx (formulas + printable pages).
 * Drop-downs are re-applied after fill so they survive the ExcelJS round-trip.
 */

import { labelFor } from './lps-risk.js';

const TEMPLATE_URL = new URL('./lps-risk-analysis.xlsx', import.meta.url).href;
const SHEET_ANALYSIS = 'Page 2 - Analysis';

/** Drop-down list ranges on hidden _Lists sheet (must match build_lps_excel.py). */
const DROPDOWNS = [
  { cell: 'B11', formulae: ["'_Lists'!$AI$2:$AI$6"] }, // UW
  { cell: 'B12', formulae: ["'_Lists'!$A$2:$A$8"] }, // Danger
  { cell: 'B13', formulae: ["'_Lists'!$D$2:$D$6"] }, // Occupation
  { cell: 'B14', formulae: ["'_Lists'!$I$2:$I$5"] }, // Line
  { cell: 'B15', formulae: ["'_Lists'!$O$2:$O$5"] }, // Surrounding
  { cell: 'B16', formulae: ["'_Lists'!$S$2:$S$5"] }, // Fire
  { cell: 'B17', formulae: ["'_Lists'!$V$2:$V$4"] }, // Service
  { cell: 'B18', formulae: ["'_Lists'!$Z$2:$Z$4"] }, // SPD
  { cell: 'B19', formulae: ["'_Lists'!$AC$2:$AC$6"] }, // LPS
];

function getExcelJS() {
  return window.ExcelJS ?? null;
}

function safeFileName(title) {
  return (
    String(title || 'lps-risk')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60) || 'lps-risk'
  );
}

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

/**
 * @param {import('exceljs').Worksheet} ws
 * @param {string} assessmentName
 * @param {object} inputs
 */
function applyInputs(ws, assessmentName, inputs) {
  const set = (addr, value) => {
    ws.getCell(addr).value = value;
  };

  set('B6', String(assessmentName || '').trim() || 'LPS Risk Assessment');
  set('B7', num(inputs.length, 20));
  set('B8', num(inputs.width, 15));
  set('B9', num(inputs.height, 10));
  set('B10', num(inputs.towerHeight, 0));
  set('B11', num(inputs.withstandVoltageKv, 2.5));
  set('B12', labelFor('danger', inputs.danger));
  set('B13', labelFor('occupation', inputs.occupation));
  set('B14', labelFor('electricalLine', inputs.electricalLine));
  set('B15', labelFor('surrounding', inputs.surrounding));
  set('B16', labelFor('fireRisk', inputs.fireRisk));
  set('B17', labelFor('service', inputs.service));
  set('B18', labelFor('spd', inputs.spd));
  set('B19', labelFor('protectionLevel', inputs.protectionLevel));
  set('B20', Math.max(0.1, num(inputs.ng, 8)));
  set('B21', Math.max(0, num(inputs.lineLengthM, 1000)));
}

/**
 * Re-attach list validations (ExcelJS load/save drops openpyxl DV).
 * @param {import('exceljs').Worksheet} ws
 */
function applyDropdowns(ws) {
  DROPDOWNS.forEach(({ cell, formulae }) => {
    ws.getCell(cell).dataValidation = {
      type: 'list',
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Invalid selection',
      error: 'Choose a value from the drop-down list.',
      formulae,
    };
  });
}

/**
 * @param {string} assessmentName
 * @param {object} inputs
 */
export async function generateLpsRiskExcel(assessmentName, inputs) {
  const ExcelJS = getExcelJS();
  if (!ExcelJS) {
    throw new Error('Excel library failed to load. Please refresh the page.');
  }

  const res = await fetch(TEMPLATE_URL);
  if (!res.ok) {
    throw new Error('Could not load Excel analysis template (lps-risk-analysis.xlsx).');
  }

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await res.arrayBuffer());

  const ws = wb.getWorksheet(SHEET_ANALYSIS);
  if (!ws) {
    throw new Error(`Template missing sheet "${SHEET_ANALYSIS}".`);
  }

  applyInputs(ws, assessmentName, inputs);
  applyDropdowns(ws);

  const title = String(assessmentName || '').trim() || 'LPS Risk Assessment';
  wb.title = title;
  wb.creator = 'WebApp Utility';
  wb.created = new Date();

  const out = await wb.xlsx.writeBuffer();
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `${safeFileName(title)}-${Date.now()}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
