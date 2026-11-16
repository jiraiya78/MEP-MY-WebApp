/**
 * Convert pasted Gemini / chat table text into TSV for Excel paste.
 */

const MD_SEPARATOR =
  /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)+\|?\s*$/;

/**
 * @param {string} line
 */
function isMarkdownTableRow(line) {
  const t = line.trim();
  return t.includes('|') && !MD_SEPARATOR.test(t);
}

/**
 * @param {string} line
 */
function isMarkdownSeparator(line) {
  return MD_SEPARATOR.test(line.trim());
}

/**
 * @param {string} line
 */
function splitMarkdownRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim().replace(/\\\|/g, '|'));
}

/**
 * @param {string[]} lines
 */
function parseMarkdownTable(lines) {
  const tableLines = lines.filter((l) => l.trim() && (isMarkdownTableRow(l) || isMarkdownSeparator(l)));
  if (tableLines.length < 1) return null;

  const dataLines = tableLines.filter((l) => !isMarkdownSeparator(l));
  if (dataLines.length === 0) return null;

  const rows = dataLines.map(splitMarkdownRow);
  const colCount = Math.max(...rows.map((r) => r.length));
  const normalized = rows.map((r) => {
    const copy = r.slice();
    while (copy.length < colCount) copy.push('');
    return copy.slice(0, colCount);
  });

  return { rows: normalized, source: 'markdown' };
}

/**
 * @param {string[]} lines
 */
function parseTsvTable(lines) {
  const nonEmpty = lines.filter((l) => l.trim());
  if (nonEmpty.length === 0) return null;
  const tabLines = nonEmpty.filter((l) => l.includes('\t'));
  if (tabLines.length < nonEmpty.length * 0.5) return null;

  const rows = nonEmpty.map((l) => l.split('\t').map((c) => c.trim()));
  const colCount = Math.max(...rows.map((r) => r.length));
  if (colCount < 2 && rows.length < 2) return null;

  return {
    rows: rows.map((r) => {
      const copy = r.slice();
      while (copy.length < colCount) copy.push('');
      return copy.slice(0, colCount);
    }),
    source: 'tsv',
  };
}

/**
 * Heuristic: multiple spaces between columns (Gemini plain-text tables).
 * @param {string[]} lines
 */
function parseSpacedColumns(lines) {
  const nonEmpty = lines.filter((l) => l.trim());
  if (nonEmpty.length < 2) return null;

  const splitRe = /\s{2,}/;
  const rows = nonEmpty.map((l) => l.trim().split(splitRe).map((c) => c.trim()));
  const colCounts = rows.map((r) => r.length);
  const maxCols = Math.max(...colCounts);
  const minCols = Math.min(...colCounts);
  if (maxCols < 2) return null;
  if (maxCols !== minCols && maxCols - minCols > 1) return null;

  const targetCols = maxCols;
  const consistent = colCounts.filter((n) => n === targetCols).length >= nonEmpty.length * 0.7;
  if (!consistent) return null;

  return {
    rows: rows.map((r) => {
      const copy = r.slice();
      while (copy.length < targetCols) copy.push('');
      return copy.slice(0, targetCols);
    }),
    source: 'spaces',
  };
}

/**
 * Single-column list → one column table (still useful in Excel).
 * @param {string[]} lines
 */
function parseSingleColumn(lines) {
  const nonEmpty = lines.filter((l) => l.trim());
  if (nonEmpty.length === 0) return null;
  if (nonEmpty.some((l) => l.includes('|') || l.includes('\t'))) return null;
  return {
    rows: nonEmpty.map((l) => [l.trim()]),
    source: 'lines',
  };
}

/**
 * @param {string} cell
 */
export function escapeTsvCell(cell) {
  const t = String(cell ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ');
  if (/[\t\n"]/.test(t)) return `"${t.replace(/"/g, '""')}"`;
  return t;
}

/**
 * @param {string[][]} rows
 */
export function rowsToTsv(rows) {
  return rows.map((row) => row.map(escapeTsvCell).join('\t')).join('\n');
}

/**
 * @param {string} text
 * @returns {{
 *   rows: string[][],
 *   tsv: string,
 *   source: string,
 *   rowCount: number,
 *   colCount: number,
 *   warnings: string[],
 * }}
 */
export function convertGeminiTableToExcel(text) {
  const warnings = [];
  const raw = String(text ?? '');
  if (!raw.trim()) {
    return {
      rows: [],
      tsv: '',
      source: 'empty',
      rowCount: 0,
      colCount: 0,
      warnings: [],
    };
  }

  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  let parsed =
    parseMarkdownTable(lines) ||
    parseTsvTable(lines) ||
    parseSpacedColumns(lines);

  if (!parsed) {
    parsed = parseSingleColumn(lines);
    if (parsed) {
      warnings.push('Treated input as a single column (one row per line).');
    }
  }

  if (!parsed || parsed.rows.length === 0) {
    warnings.push(
      'Could not detect a table. Use a Markdown table (| col | col |), tab-separated text, or columns separated by 2+ spaces.'
    );
    return {
      rows: [],
      tsv: '',
      source: 'unknown',
      rowCount: 0,
      colCount: 0,
      warnings,
    };
  }

  const colCount = Math.max(...parsed.rows.map((r) => r.length), 0);
  const rowCount = parsed.rows.length;

  if (parsed.source === 'markdown' && lines.some(isMarkdownSeparator)) {
    warnings.push('Markdown header separator row removed.');
  }

  const uneven = parsed.rows.some((r) => r.length !== colCount);
  if (uneven) {
    warnings.push('Some rows had fewer columns; empty cells were added.');
  }

  const tsv = rowsToTsv(parsed.rows);

  return {
    rows: parsed.rows,
    tsv,
    source: parsed.source,
    rowCount,
    colCount,
    warnings,
  };
}

/**
 * Download rows as .xlsx (requires ExcelJS on window).
 * First row is treated as header (bold).
 * @param {string[][]} rows
 * @param {string} [fileName]
 */
export async function downloadRowsAsXlsx(rows, fileName = 'gemini-table') {
  const ExcelJS = window.ExcelJS;
  if (!ExcelJS) {
    throw new Error('Excel library failed to load. Please refresh the page.');
  }
  if (!rows?.length) {
    throw new Error('No table data to download.');
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = 'WebApp Utility';
  wb.created = new Date();
  const ws = wb.addWorksheet('Table', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  rows.forEach((row, i) => {
    const excelRow = ws.addRow(row.map((c) => String(c ?? '')));
    if (i === 0) {
      excelRow.font = { bold: true };
    }
  });

  const colCount = Math.max(...rows.map((r) => r.length), 1);
  for (let c = 1; c <= colCount; c++) {
    let maxLen = 8;
    rows.forEach((row) => {
      const len = String(row[c - 1] ?? '').length;
      if (len > maxLen) maxLen = len;
    });
    ws.getColumn(c).width = Math.min(48, Math.max(10, maxLen + 2));
  }

  const safe =
    String(fileName || 'gemini-table')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 50) || 'gemini-table';

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `${safe}-${Date.now()}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
