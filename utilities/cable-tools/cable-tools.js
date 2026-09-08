import {
  CABLE_SIZES,
  CABLE_COLUMNS,
  AMPACITY_TABLE,
  PHYSICAL_TABLE,
  INSTALLATION_FACTORS,
  XLPE_MV_FACTOR,
} from './cable-data.js';

const state = {
  selectedFactors: new Set(),
  selectedCell: null,
  loadKw: '',
  loadCurrent: 32,
  cableLength: 30,
  supplyVoltage: 400,
  powerFactor: 0.85,
};

function getColumnGroupIndex(colId) {
  if (colId.startsWith('pvc_na')) return 0;
  if (colId.startsWith('pvc_ar')) return 1;
  if (colId.startsWith('xlpe_na')) return 2;
  return 3;
}

function getCombinedFactor() {
  if (state.selectedFactors.size === 0) return 1;
  let product = 1;
  INSTALLATION_FACTORS.forEach((f) => {
    if (state.selectedFactors.has(f.id)) product *= f.value;
  });
  return product;
}

function getCorrectedAmpacity(base) {
  return Math.round(base * getCombinedFactor() * 10) / 10;
}

function getColumnById(id) {
  return CABLE_COLUMNS.find((c) => c.id === id);
}

function getPhysical(size, column) {
  const phys = PHYSICAL_TABLE[size];
  if (!phys) return null;

  const diameter = column.armor ? phys.dia_ar : phys.dia_na;
  const bendFactor = column.armor ? phys.bend_ar : phys.bend_na;
  const mvKey = `mv_${column.cores}`;
  let mv = phys[mvKey] ?? phys.mv_3;
  if (column.insulation === 'XLPE/PVC') mv *= XLPE_MV_FACTOR;

  return {
    diameter,
    bendingRadius: diameter * bendFactor,
    bendFactor,
    voltageDropPerAm: Math.round(mv * 1000) / 1000,
  };
}

function formatSize(size) {
  return `${size} mm²`;
}

function kwToCurrent(kw, voltage, pf) {
  if (!kw || !voltage || !pf) return 0;
  return (kw * 1000) / (Math.sqrt(3) * voltage * pf);
}

function currentToKw(current, voltage, pf) {
  if (!current || !voltage || !pf) return 0;
  return (Math.sqrt(3) * voltage * pf * current) / 1000;
}

function getLoadCurrent() {
  return Number(state.loadCurrent) || 0;
}

function renderFactorPanel() {
  const container = document.getElementById('factor-groups');
  const groups = [...new Set(INSTALLATION_FACTORS.map((f) => f.group))];

  container.innerHTML = groups.map((group) => {
    const items = INSTALLATION_FACTORS.filter((f) => f.group === group);
    const checks = items.map((f) => `
      <label class="factor-check">
        <input type="checkbox" data-factor="${f.id}" ${state.selectedFactors.has(f.id) ? 'checked' : ''} />
        <span>${f.label}</span>
      </label>
    `).join('');

    return `
      <div class="factor-group">
        <div class="factor-group__title">${group}</div>
        <div class="factor-group__items">${checks}</div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('input[data-factor]').forEach((input) => {
    input.addEventListener('change', () => {
      const id = input.dataset.factor;
      if (input.checked) state.selectedFactors.add(id);
      else state.selectedFactors.delete(id);
      updateFactorSummary();
      renderTable();
      if (state.selectedCell) {
        renderDetailPanel();
      }
    });
  });
}

function updateFactorSummary() {
  const combined = getCombinedFactor();
  const el = document.getElementById('factor-summary');
  const active = INSTALLATION_FACTORS.filter((f) => state.selectedFactors.has(f.id));

  if (active.length === 0) {
    el.innerHTML = 'No correction factors applied — showing base tabulated values (30 °C, single circuit).';
    return;
  }

  const breakdown = active.map((f) => f.value).join(' × ');
  el.innerHTML = `Combined factor: <strong>${breakdown} = ${combined.toFixed(3)}</strong> — table values are corrected.`;
}

function renderTable() {
  const thead = document.getElementById('cable-thead');
  const tbody = document.getElementById('cable-tbody');
  const combined = getCombinedFactor();

  const groupRow = document.createElement('tr');
  groupRow.innerHTML = `
    <th class="cable-table__corner" rowspan="2">Size</th>
    <th class="cable-table__group cable-table__group--0" colspan="4">PVC / PVC — Non-armored</th>
    <th class="cable-table__group cable-table__group--1" colspan="4">PVC / PVC — Armored</th>
    <th class="cable-table__group cable-table__group--2" colspan="4">XLPE / PVC — Non-armored</th>
    <th class="cable-table__group cable-table__group--3" colspan="4">XLPE / PVC — Armored</th>
  `;
  thead.innerHTML = '';
  thead.appendChild(groupRow);

  const coreRow = document.createElement('tr');
  coreRow.innerHTML = CABLE_COLUMNS.map((col) => {
    const g = getColumnGroupIndex(col.id);
    return `<th class="cable-table__col cable-table__col--${g}">${col.cores}C</th>`;
  }).join('');
  thead.appendChild(coreRow);

  tbody.innerHTML = CABLE_SIZES.map((size) => {
    const row = AMPACITY_TABLE[size];
    const cells = CABLE_COLUMNS.map((col) => {
      const base = row[col.id];
      const corrected = getCorrectedAmpacity(base);
      const g = getColumnGroupIndex(col.id);
      const isSelected = state.selectedCell?.size === size && state.selectedCell?.colId === col.id;
      return `
        <td class="cable-table__cell cable-table__cell--group-${g}${isSelected ? ' selected' : ''}"
            data-size="${size}" data-col="${col.id}"
            title="Click for details">
          <span class="cable-table__value">${corrected}</span>
          ${combined !== 1 ? `<span class="cable-table__base">${base}</span>` : ''}
        </td>
      `;
    }).join('');

    return `<tr><th class="cable-table__size">${formatSize(size)}</th>${cells}</tr>`;
  }).join('');

  tbody.querySelectorAll('.cable-table__cell').forEach((cell) => {
    cell.addEventListener('click', () => {
      state.selectedCell = {
        size: Number(cell.dataset.size),
        colId: cell.dataset.col,
      };
      renderTable();
      renderDetailPanel();
    });
  });
}

function calcVoltageDrop(mvPerAm, current, lengthM) {
  return (mvPerAm * current * lengthM) / 1000;
}

function updateCalcResultDisplay() {
  const resultEl = document.getElementById('vdrop-result');
  if (!resultEl || !state.selectedCell) return;

  const { size, colId } = state.selectedCell;
  const column = getColumnById(colId);
  const phys = getPhysical(size, column);
  const load = getLoadCurrent();
  const length = Number(state.cableLength) || 0;
  const vdrop = calcVoltageDrop(phys.voltageDropPerAm, load, length);
  const vdropPct = state.supplyVoltage
    ? ((vdrop / state.supplyVoltage) * 100).toFixed(2)
    : '—';

  resultEl.innerHTML = `
    <div><strong>${vdrop.toFixed(2)} V</strong> voltage drop over ${length} m at ${load.toFixed(2)} A</div>
    <div class="hint">${vdropPct} % of ${state.supplyVoltage} V (3-phase) · I = P / (√3 × V × cos φ)</div>
  `;
}

function bindCalcInputs() {
  const kwEl = document.getElementById('load-kw');
  const currentEl = document.getElementById('load-current');
  const lengthEl = document.getElementById('cable-length');
  const voltageEl = document.getElementById('supply-voltage');
  const pfEl = document.getElementById('power-factor');

  kwEl?.addEventListener('input', () => {
    state.loadKw = kwEl.value;
    const kw = Number(kwEl.value);
    if (kwEl.value !== '' && !Number.isNaN(kw)) {
      const i = kwToCurrent(kw, state.supplyVoltage, state.powerFactor);
      state.loadCurrent = Math.round(i * 100) / 100;
      if (currentEl) currentEl.value = state.loadCurrent;
    }
    updateCalcResultDisplay();
  });

  currentEl?.addEventListener('input', () => {
    state.loadCurrent = Number(currentEl.value) || 0;
    const kw = currentToKw(state.loadCurrent, state.supplyVoltage, state.powerFactor);
    state.loadKw = Math.round(kw * 1000) / 1000;
    if (kwEl) kwEl.value = state.loadKw || '';
    updateCalcResultDisplay();
  });

  lengthEl?.addEventListener('input', () => {
    state.cableLength = Number(lengthEl.value) || 0;
    updateCalcResultDisplay();
  });

  voltageEl?.addEventListener('input', () => {
    state.supplyVoltage = Number(voltageEl.value) || 400;
    const kw = Number(kwEl?.value);
    if (kwEl?.value !== '' && !Number.isNaN(kw)) {
      state.loadCurrent = Math.round(kwToCurrent(kw, state.supplyVoltage, state.powerFactor) * 100) / 100;
      if (currentEl) currentEl.value = state.loadCurrent;
    } else if (state.loadCurrent) {
      state.loadKw = Math.round(currentToKw(state.loadCurrent, state.supplyVoltage, state.powerFactor) * 1000) / 1000;
      if (kwEl) kwEl.value = state.loadKw || '';
    }
    updateCalcResultDisplay();
  });

  pfEl?.addEventListener('input', () => {
    state.powerFactor = Number(pfEl.value) || 0.85;
    const kw = Number(kwEl?.value);
    if (kwEl?.value !== '' && !Number.isNaN(kw)) {
      state.loadCurrent = Math.round(kwToCurrent(kw, state.supplyVoltage, state.powerFactor) * 100) / 100;
      if (currentEl) currentEl.value = state.loadCurrent;
    } else if (state.loadCurrent) {
      state.loadKw = Math.round(currentToKw(state.loadCurrent, state.supplyVoltage, state.powerFactor) * 1000) / 1000;
      if (kwEl) kwEl.value = state.loadKw || '';
    }
    updateCalcResultDisplay();
  });
}

function renderDetailPanel() {
  const panel = document.getElementById('detail-panel');
  if (!state.selectedCell) {
    panel.classList.remove('open');
    panel.innerHTML = '<p class="detail-panel__placeholder">Click a table cell to view cable details.</p>';
    return;
  }

  const { size, colId } = state.selectedCell;
  const column = getColumnById(colId);
  const base = AMPACITY_TABLE[size][colId];
  const corrected = getCorrectedAmpacity(base);
  const phys = getPhysical(size, column);
  const combined = getCombinedFactor();
  const activeFactors = INSTALLATION_FACTORS.filter((f) => state.selectedFactors.has(f.id));

  if (!state.loadKw && state.loadCurrent) {
    state.loadKw = Math.round(currentToKw(state.loadCurrent, state.supplyVoltage, state.powerFactor) * 1000) / 1000;
  }

  panel.classList.add('open');
  panel.innerHTML = `
    <div class="detail-panel__header">
      <h3 class="detail-panel__title">${formatSize(size)} — ${column.insulation} ${column.armor ? 'Armored' : 'Non-armored'} ${column.cores}-core</h3>
      <div class="detail-panel__actions">
        <button type="button" class="btn btn--secondary" id="btn-export-detail-pdf" style="min-height:40px;font-size:0.85rem;">Export PDF</button>
        <button type="button" class="modal__close" id="btn-close-detail" aria-label="Close">&times;</button>
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-card">
        <span class="detail-card__label">Base capacity (IEC 60364-5-52)</span>
        <span class="detail-card__value">${base} A</span>
        <span class="detail-card__note">Reference Method C · 30 °C ambient · Cu</span>
      </div>
      <div class="detail-card detail-card--accent">
        <span class="detail-card__label">Corrected capacity</span>
        <span class="detail-card__value">${corrected} A</span>
        <span class="detail-card__note">${combined !== 1 ? `Factor ×${combined.toFixed(3)}` : 'No correction factors'}</span>
      </div>
      <div class="detail-card">
        <span class="detail-card__label">Overall diameter</span>
        <span class="detail-card__value">${phys.diameter} mm</span>
        <span class="detail-card__note">Typical standard cable OD</span>
      </div>
      <div class="detail-card">
        <span class="detail-card__label">Min. bending radius</span>
        <span class="detail-card__value">${phys.bendingRadius} mm</span>
        <span class="detail-card__note">${phys.bendFactor}× cable diameter</span>
      </div>
      <div class="detail-card">
        <span class="detail-card__label">Voltage drop</span>
        <span class="detail-card__value">${phys.voltageDropPerAm} mV/A/m</span>
        <span class="detail-card__note">At 70 °C conductor temp · Cu</span>
      </div>
    </div>

    <div class="detail-calc panel">
      <div class="panel__header">
        <span class="panel__title">Voltage drop calculator</span>
      </div>
      <div class="detail-calc__inputs">
        <label class="calc-field">
          <span class="label">Power (kW)</span>
          <input type="number" id="load-kw" class="text-input" min="0" step="0.1" value="${state.loadKw}" placeholder="e.g. 15" />
        </label>
        <label class="calc-field">
          <span class="label">Load current (A)</span>
          <input type="number" id="load-current" class="text-input" min="0" step="0.1" value="${state.loadCurrent}" />
        </label>
        <label class="calc-field">
          <span class="label">Supply voltage (V)</span>
          <input type="number" id="supply-voltage" class="text-input" min="0" step="1" value="${state.supplyVoltage}" />
        </label>
        <label class="calc-field">
          <span class="label">Power factor (cos φ)</span>
          <input type="number" id="power-factor" class="text-input" min="0.1" max="1" step="0.01" value="${state.powerFactor}" />
        </label>
        <label class="calc-field">
          <span class="label">Cable length (m)</span>
          <input type="number" id="cable-length" class="text-input" min="0" step="0.1" value="${state.cableLength}" />
        </label>
      </div>
      <div class="detail-calc__result" id="vdrop-result"></div>
    </div>

    ${activeFactors.length ? `
      <div class="detail-factors">
        <span class="label">Applied correction factors</span>
        <ul>${activeFactors.map((f) => `<li>${f.label}</li>`).join('')}</ul>
      </div>
    ` : ''}
  `;

  document.getElementById('btn-close-detail')?.addEventListener('click', () => {
    state.selectedCell = null;
    renderTable();
    renderDetailPanel();
  });

  document.getElementById('btn-export-detail-pdf')?.addEventListener('click', () => exportToPdf(true));

  bindCalcInputs();
  updateCalcResultDisplay();
}

function buildPdfTableData() {
  const combined = getCombinedFactor();

  const head = [
    [
      { content: 'Size', rowSpan: 2, styles: { valign: 'middle', halign: 'left' } },
      { content: 'PVC/PVC Non-armored', colSpan: 4 },
      { content: 'PVC/PVC Armored', colSpan: 4 },
      { content: 'XLPE/PVC Non-armored', colSpan: 4 },
      { content: 'XLPE/PVC Armored', colSpan: 4 },
    ],
    CABLE_COLUMNS.map((col) => `${col.cores}C`),
  ];

  const body = CABLE_SIZES.map((size) => {
    const row = AMPACITY_TABLE[size];
    return [
      formatSize(size),
      ...CABLE_COLUMNS.map((col) => {
        const base = row[col.id];
        const corrected = getCorrectedAmpacity(base);
        return combined !== 1 ? `${corrected} (${base})` : String(corrected);
      }),
    ];
  });

  return { head, body };
}

function getJsPDFConstructor() {
  return window.jspdf?.jsPDF ?? window.jsPDF ?? null;
}

function exportToPdf(detailOnly = false) {
  const JsPDF = getJsPDFConstructor();
  if (!JsPDF) {
    alert('PDF library failed to load. Please refresh the page.');
    return;
  }

  const orientation = detailOnly ? 'portrait' : 'landscape';
  const doc = new JsPDF({ orientation, unit: 'mm', format: 'a4' });
  const pageHeight = doc.internal.pageSize.getHeight();
  const combined = getCombinedFactor();
  const date = new Date().toLocaleString();
  let y = 12;

  doc.setFontSize(detailOnly ? 14 : 13);
  doc.text('Cable Tools — IEC 60364-5-52', 14, y);
  y += detailOnly ? 8 : 6;
  doc.setFontSize(8);
  doc.setTextColor(80);
  doc.text(`Reference Method C · Cu · 30 °C ambient · Generated ${date}`, 14, y);
  y += 5;

  const activeFactors = INSTALLATION_FACTORS.filter((f) => state.selectedFactors.has(f.id));
  if (activeFactors.length) {
    const factorLines = doc.splitTextToSize(
      `Correction factors: ${activeFactors.map((f) => f.label).join('; ')}`,
      270
    );
    factorLines.forEach((line) => {
      doc.text(line, 14, y);
      y += 4;
    });
    doc.text(`Combined factor: ${combined.toFixed(3)}`, 14, y);
    y += 5;
  } else {
    doc.text('No correction factors applied.', 14, y);
    y += 5;
  }

  doc.setTextColor(0);

  if (!detailOnly) {
    const { head, body } = buildPdfTableData();
    doc.autoTable({
      startY: y,
      head,
      body,
      styles: {
        fontSize: 6.5,
        cellPadding: 1,
        halign: 'center',
        valign: 'middle',
        lineWidth: 0.1,
      },
      headStyles: {
        fillColor: [45, 47, 61],
        textColor: [248, 248, 242],
        fontSize: 6,
        fontStyle: 'bold',
        halign: 'center',
      },
      columnStyles: {
        0: { halign: 'left', fontStyle: 'bold', cellWidth: 14 },
      },
      theme: 'grid',
      margin: { left: 10, right: 10 },
      showHead: 'everyPage',
      tableWidth: 'auto',
    });
    y = doc.lastAutoTable.finalY + 8;
  }

  if (state.selectedCell) {
    const { size, colId } = state.selectedCell;
    const column = getColumnById(colId);
    const base = AMPACITY_TABLE[size][colId];
    const corrected = getCorrectedAmpacity(base);
    const phys = getPhysical(size, column);
    const load = getLoadCurrent();
    const length = Number(state.cableLength) || 0;
    const vdrop = calcVoltageDrop(phys.voltageDropPerAm, load, length);

    if (!detailOnly && y > pageHeight - 55) {
      doc.addPage();
      y = 12;
    }

    doc.setFontSize(11);
    doc.text('Selected Cable Details', 14, y);
    y += 7;

    const details = [
      ['Cable', `${formatSize(size)} — ${column.insulation} ${column.armor ? 'Armored' : 'Non-armored'} ${column.cores}-core`],
      ['Base capacity', `${base} A`],
      ['Corrected capacity', `${corrected} A`],
      ['Overall diameter', `${phys.diameter} mm`],
      ['Bending radius', `${phys.bendingRadius} mm`],
      ['Voltage drop factor', `${phys.voltageDropPerAm} mV/A/m`],
      ['Load power', `${state.loadKw || '—'} kW`],
      ['Load current', `${load.toFixed(2)} A`],
      ['Cable length', `${length} m`],
      ['Calculated Vdrop', `${vdrop.toFixed(2)} V`],
    ];

    doc.autoTable({
      startY: y,
      body: details,
      styles: { fontSize: 9, cellPadding: 2.5 },
      columnStyles: { 0: { fontStyle: 'bold', cellWidth: 48 } },
      theme: 'plain',
      margin: { left: 14, right: 14 },
    });
  }

  const suffix = detailOnly && state.selectedCell ? '-detail' : '';
  doc.save(`cable-tools-iec60364${suffix}-${Date.now()}.pdf`);
}

function init() {
  renderFactorPanel();
  updateFactorSummary();
  renderTable();
  renderDetailPanel();

  document.getElementById('btn-clear-factors')?.addEventListener('click', () => {
    state.selectedFactors.clear();
    renderFactorPanel();
    updateFactorSummary();
    renderTable();
    if (state.selectedCell) renderDetailPanel();
  });

  document.getElementById('btn-export-pdf')?.addEventListener('click', () => exportToPdf(false));
}

document.addEventListener('DOMContentLoaded', init);
