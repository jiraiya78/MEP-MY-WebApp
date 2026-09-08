import {
  CABLE_SIZES,
  AMPACITY_TABLE,
  PHYSICAL_TABLE,
  INSTALLATION_FACTORS,
  XLPE_MV_FACTOR,
} from '../cable-tools/cable-data.js';

const state = {
  loadKw: 15,
  loadCurrent: 0,
  safetyFactor: 20,
  cableLength: 50,
  supplyVoltage: 400,
  powerFactor: 0.85,
  cableSets: 1,
  insulation: 'PVC/PVC',
  armor: 'non-armored',
  cores: 3,
  selectedFactors: new Set(),
};

function kwToCurrent(kw, voltage, pf) {
  if (!kw || !voltage || !pf) return 0;
  return (kw * 1000) / (Math.sqrt(3) * voltage * pf);
}

function currentToKw(current, voltage, pf) {
  if (!current || !voltage || !pf) return 0;
  return (Math.sqrt(3) * voltage * pf * current) / 1000;
}

function getColumnId() {
  const ins = state.insulation === 'PVC/PVC' ? 'pvc' : 'xlpe';
  const ar = state.armor === 'armored' ? 'ar' : 'na';
  return `${ins}_${ar}_${state.cores}`;
}

function getCombinedFactor() {
  if (state.selectedFactors.size === 0) return 1;
  let product = 1;
  INSTALLATION_FACTORS.forEach((f) => {
    if (state.selectedFactors.has(f.id)) product *= f.value;
  });
  return product;
}

function getLoadCurrent() {
  const fromKw = kwToCurrent(Number(state.loadKw), state.supplyVoltage, state.powerFactor);
  const fromDirect = Number(state.loadCurrent) || 0;
  if (state.loadKw && Number(state.loadKw) > 0) return fromKw;
  return fromDirect;
}

function getMvPerAm(size, cores, insulation) {
  const phys = PHYSICAL_TABLE[size];
  if (!phys) return 0;
  let mv = phys[`mv_${cores}`] ?? phys.mv_3;
  if (insulation === 'XLPE/PVC') mv *= XLPE_MV_FACTOR;
  return mv;
}

function calcVoltageDrop(mvPerAm, current, lengthM, sets) {
  const parallelSets = Math.max(1, sets);
  return (mvPerAm * current * lengthM) / (1000 * parallelSets);
}

function getCableTypeLabel() {
  const armorLabel = state.armor === 'armored' ? 'Armored' : 'Non-armored';
  return `${state.insulation} · ${armorLabel} · ${state.cores}-core`;
}

function computeOptions() {
  const colId = getColumnId();
  const factor = getCombinedFactor();
  const Ib = getLoadCurrent();
  const safetyMult = 1 + (Number(state.safetyFactor) || 0) / 100;
  const IbDesign = Ib * safetyMult;
  const sets = Math.max(1, Number(state.cableSets) || 1);
  const IbPerCable = IbDesign / sets;
  const length = Number(state.cableLength) || 0;

  const allOptions = CABLE_SIZES.map((size) => {
    const base = AMPACITY_TABLE[size]?.[colId];
    if (base == null) return null;
    const corrected = Math.round(base * factor * 10) / 10;
    const mv = getMvPerAm(size, state.cores, state.insulation);
    const vdrop = calcVoltageDrop(mv, IbDesign, length, sets);
    const vdropPct = state.supplyVoltage ? (vdrop / state.supplyVoltage) * 100 : 0;
    const margin = corrected > 0 ? ((corrected - IbPerCable) / IbPerCable) * 100 : -100;

    return {
      size,
      base,
      corrected,
      mvPerAm: mv,
      vdrop,
      vdropPct,
      margin,
      meetsAmpacity: corrected >= IbPerCable,
    };
  }).filter(Boolean);

  const qualifying = allOptions.filter((o) => o.meetsAmpacity);
  let options;

  if (qualifying.length > 0) {
    const startSize = qualifying[0].size;
    const startIdx = CABLE_SIZES.indexOf(startSize);
    options = CABLE_SIZES.slice(startIdx, startIdx + 5).map((size) =>
      allOptions.find((o) => o.size === size)
    ).filter(Boolean);
  } else {
    options = allOptions.slice(-5);
  }

  return {
    Ib,
    IbDesign,
    IbPerCable,
    factor,
    sets,
    length,
    colId,
    options,
    allUndersized: qualifying.length === 0,
    requiredCorrected: IbPerCable,
  };
}

function renderFactorList() {
  const container = document.getElementById('factor-list');
  container.innerHTML = INSTALLATION_FACTORS.map((f) => `
    <label>
      <input type="checkbox" data-factor="${f.id}" ${state.selectedFactors.has(f.id) ? 'checked' : ''} />
      <span>${f.label}</span>
    </label>
  `).join('');

  container.querySelectorAll('input[data-factor]').forEach((input) => {
    input.addEventListener('change', () => {
      if (input.checked) state.selectedFactors.add(input.dataset.factor);
      else state.selectedFactors.delete(input.dataset.factor);
      runWizard();
    });
  });
}

function readForm() {
  state.loadKw = document.getElementById('load-kw').value;
  state.loadCurrent = document.getElementById('load-current').value;
  state.safetyFactor = Number(document.getElementById('safety-factor').value) || 0;
  state.cableLength = Number(document.getElementById('cable-length').value) || 0;
  state.supplyVoltage = Number(document.getElementById('supply-voltage').value) || 400;
  state.powerFactor = Number(document.getElementById('power-factor').value) || 0.85;
  state.cableSets = Math.max(1, Number(document.getElementById('cable-sets').value) || 1);
  state.insulation = document.getElementById('cable-insulation').value;
  state.armor = document.getElementById('cable-armor').value;
  state.cores = Number(document.getElementById('cable-cores').value);
}

function syncKwFromCurrent() {
  const i = Number(state.loadCurrent) || 0;
  state.loadKw = i > 0
    ? Math.round(currentToKw(i, state.supplyVoltage, state.powerFactor) * 1000) / 1000
    : '';
  const kwEl = document.getElementById('load-kw');
  if (kwEl) kwEl.value = state.loadKw;
}

function syncCurrentFromKw() {
  const kw = Number(state.loadKw) || 0;
  if (kw > 0) {
    state.loadCurrent = Math.round(kwToCurrent(kw, state.supplyVoltage, state.powerFactor) * 100) / 100;
    const iEl = document.getElementById('load-current');
    if (iEl) iEl.value = state.loadCurrent;
  }
}

function renderResults() {
  const result = computeOptions();
  const summaryEl = document.getElementById('results-summary');
  const optionsEl = document.getElementById('results-options');
  const headingEl = document.getElementById('results-heading');
  const typeEl = document.getElementById('cable-type-desc');

  headingEl.textContent = 'Recommended cable sizes';
  typeEl.textContent = getCableTypeLabel() + ' · IEC 60364-5-52 Reference Method C';

  summaryEl.innerHTML = `
    <div class="summary-item">
      <div class="summary-item__label">Load current</div>
      <div class="summary-item__value">${result.Ib.toFixed(2)} A</div>
    </div>
    <div class="summary-item">
      <div class="summary-item__label">Design current (+${state.safetyFactor}%)</div>
      <div class="summary-item__value summary-item__value--accent">${result.IbDesign.toFixed(2)} A</div>
    </div>
    <div class="summary-item">
      <div class="summary-item__label">Per cable (${result.sets} set${result.sets > 1 ? 's' : ''})</div>
      <div class="summary-item__value">${result.IbPerCable.toFixed(2)} A</div>
    </div>
    <div class="summary-item">
      <div class="summary-item__label">Derating factor</div>
      <div class="summary-item__value">×${result.factor.toFixed(3)}</div>
    </div>
    <div class="summary-item">
      <div class="summary-item__label">Min. capacity needed</div>
      <div class="summary-item__value">${result.requiredCorrected.toFixed(2)} A</div>
    </div>
    <div class="summary-item">
      <div class="summary-item__label">Cable length</div>
      <div class="summary-item__value">${result.length} m</div>
    </div>
  `;

  if (result.options.length === 0) {
    optionsEl.innerHTML = `
      <div class="empty-results">
        <p>No cable data available for this selection.</p>
      </div>
    `;
    return;
  }

  if (result.allUndersized) {
    optionsEl.innerHTML = `
      <div class="empty-results" style="margin-bottom:1rem;border-color:var(--orange);">
        <p><strong>No size meets ampacity requirement.</strong></p>
        <p>Showing largest 5 sizes — consider more parallel sets or larger installation method.</p>
      </div>
      <div class="options-grid">${renderOptionCards(result.options, false)}</div>
    `;
    return;
  }

  optionsEl.innerHTML = `<div class="options-grid">${renderOptionCards(result.options, true)}</div>`;
}

function renderOptionCards(options, meetsRequirement) {
  return options.map((opt, idx) => {
    const isBest = meetsRequirement && idx === 0;
    const cardClass = isBest ? 'option-card--best' : (!opt.meetsAmpacity ? 'option-card--warn' : '');
    const rankLabel = isBest ? '★ Recommended' : `Option ${idx + 1}`;

    return `
      <article class="option-card ${cardClass}">
        <div class="option-card__rank">${rankLabel}</div>
        <div class="option-card__size">${opt.size} mm²</div>
        <div class="option-card__row">
          <span>Capacity</span>
          <span>${opt.corrected} A</span>
        </div>
        <div class="option-card__row">
          <span>Base (table)</span>
          <span>${opt.base} A</span>
        </div>
        <div class="option-card__row">
          <span>Margin</span>
          <span>${opt.meetsAmpacity ? opt.margin.toFixed(0) + '%' : 'Insufficient'}</span>
        </div>
        <div class="option-card__vdrop">
          <div class="option-card__row">
            <span>Voltage drop</span>
            <span class="option-card__vdrop-value">${opt.vdrop.toFixed(2)} V</span>
          </div>
          <div class="option-card__vdrop-pct">${opt.vdropPct.toFixed(2)}% of ${state.supplyVoltage} V · ${opt.mvPerAm} mV/A/m</div>
        </div>
      </article>
    `;
  }).join('');
}

function runWizard() {
  readForm();
  renderResults();
}

function bindForm() {
  const kwEl = document.getElementById('load-kw');
  const iEl = document.getElementById('load-current');

  kwEl.addEventListener('input', () => {
    state.loadKw = kwEl.value;
    syncCurrentFromKw();
    runWizard();
  });

  iEl.addEventListener('input', () => {
    state.loadCurrent = iEl.value;
    syncKwFromCurrent();
    runWizard();
  });

  ['safety-factor', 'cable-length', 'supply-voltage', 'power-factor', 'cable-sets',
    'cable-insulation', 'cable-armor', 'cable-cores'].forEach((id) => {
    document.getElementById(id).addEventListener('input', runWizard);
    document.getElementById(id).addEventListener('change', runWizard);
  });

  document.getElementById('supply-voltage').addEventListener('input', () => {
    readForm();
    if (state.loadKw) syncCurrentFromKw();
    else syncKwFromCurrent();
    runWizard();
  });

  document.getElementById('power-factor').addEventListener('input', () => {
    readForm();
    if (state.loadKw) syncCurrentFromKw();
    else syncKwFromCurrent();
    runWizard();
  });
}

function init() {
  renderFactorList();
  syncCurrentFromKw();
  bindForm();
  runWizard();
}

document.addEventListener('DOMContentLoaded', init);
