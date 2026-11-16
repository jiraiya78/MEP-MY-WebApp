import {
  FIELD_DEFAULTS,
  FIELD_OPTIONS,
  assessRiskWithRecommendation,
  formatRisk,
  TOLERABLE_RISK,
} from './lps-risk.js';
import { generateLpsRiskPdf } from './lps-risk-pdf.js';
import { generateLpsRiskExcel } from './lps-risk-excel.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function selectField(id, label, group, hint) {
  const opts = FIELD_OPTIONS[group]
    .map(
      (o) =>
        `<option value="${escapeHtml(o.value)}"${
          o.value === FIELD_DEFAULTS[group] ? ' selected' : ''
        }>${escapeHtml(o.label)}</option>`
    )
    .join('');

  return (
    `<label class="lps-risk__field" for="${id}">` +
    `<span class="label">${escapeHtml(label)}</span>` +
    (hint ? `<span class="lps-risk__hint">${escapeHtml(hint)}</span>` : '') +
    `<select id="${id}" class="select" data-risk-field="${group}">${opts}</select>` +
    `</label>`
  );
}

function numberField(id, label, def, step, hint) {
  return (
    `<label class="lps-risk__field" for="${id}">` +
    `<span class="label">${escapeHtml(label)}</span>` +
    (hint ? `<span class="lps-risk__hint">${escapeHtml(hint)}</span>` : '') +
    `<input type="number" id="${id}" class="input" min="0" step="${step}" value="${def}" data-risk-number />` +
    `</label>`
  );
}

function renderShell() {
  const host = document.getElementById('lps-risk-assessment');
  if (!host) return;

  host.innerHTML =
    '<section class="ref-section lps-risk" id="risk-assessment">' +
    '<h2 class="ref-section__title">Simple LPS risk assessment</h2>' +
    '<p class="ref-section__caption">Single-zone risk assessment per <strong>MS IEC 62305-2:2010</strong> (Clause 6.9.2) — Annex A event rates, Annex B probabilities, Annex C loss factors. R1, R2, R3 compared with tolerable risk RT (Table 4). Excel export is a full analysis workbook: change yellow inputs and drop-downs; formulas recalculate; Page 1 is the printable summary.</p>' +
    '<form class="lps-risk__form" id="lps-risk-form" autocomplete="off">' +
    '<label class="lps-risk__field lps-risk__field--full" for="risk-assessment-name">' +
    '<span class="label">Assessment name (report title)</span>' +
    '<input type="text" id="risk-assessment-name" class="input" placeholder="e.g. Block A — Office building LPS study" value="LPS Risk Assessment" maxlength="120" />' +
    '</label>' +
    '<div class="lps-risk__grid">' +
    numberField('risk-length', 'Structure length (m)', FIELD_DEFAULTS.length, '1', '') +
    numberField('risk-width', 'Structure width (m)', FIELD_DEFAULTS.width, '1', '') +
    numberField('risk-height', 'Structure height (m)', FIELD_DEFAULTS.height, '1', '') +
    numberField(
      'risk-tower',
      'Tower / roof protrusion height (m)',
      FIELD_DEFAULTS.towerHeight,
      '1',
      '0 if none'
    ) +
    numberField(
      'risk-ng',
      'Ground flash density Ng (strikes/km²/year)',
      FIELD_DEFAULTS.ng,
      '0.1',
      'Malaysia often 7–14; default 8'
    ) +
    selectField('risk-danger', 'Danger classification', 'danger', 'Special hazard factor h1') +
    selectField('risk-occupation', 'Occupation of structure', 'occupation', 'Loss factors Lf / Lo') +
    selectField('risk-line', 'Electrical line', 'electricalLine', 'Connected external line') +
    selectField('risk-surrounding', 'Surrounding structures', 'surrounding', 'Location factor Cd') +
    selectField('risk-fire', 'Fire / mechanical risk', 'fireRisk', 'Probability factor rf') +
    selectField('risk-service', 'Essential public service', 'service', 'Loss of service R2') +
    selectField('risk-spd', 'SPD protection', 'spd', 'Internal / line surge protection') +
    selectField(
      'risk-lps',
      'Protection level (existing LPS)',
      'protectionLevel',
      'Installed LPS class for this run'
    ) +
    '</div>' +
    '<div class="btn-row" style="margin-top: 1rem;">' +
    '<button type="button" class="btn btn--primary" id="risk-recalc">Assess risk</button>' +
    '<button type="button" class="btn btn--secondary" id="risk-reset">Reset defaults</button>' +
    '<button type="button" class="btn btn--secondary" id="risk-pdf">Download PDF report</button>' +
    '<button type="button" class="btn btn--secondary" id="risk-excel">Download Excel analysis</button>' +
    '</div>' +
    '</form>' +
    '<div class="lps-risk__results" id="lps-risk-results" aria-live="polite"></div>' +
    '</section>';
}

function readInputs() {
  return {
    length: document.getElementById('risk-length')?.value,
    width: document.getElementById('risk-width')?.value,
    height: document.getElementById('risk-height')?.value,
    towerHeight: document.getElementById('risk-tower')?.value,
    ng: document.getElementById('risk-ng')?.value,
    danger: document.getElementById('risk-danger')?.value,
    occupation: document.getElementById('risk-occupation')?.value,
    electricalLine: document.getElementById('risk-line')?.value,
    surrounding: document.getElementById('risk-surrounding')?.value,
    fireRisk: document.getElementById('risk-fire')?.value,
    service: document.getElementById('risk-service')?.value,
    spd: document.getElementById('risk-spd')?.value,
    protectionLevel: document.getElementById('risk-lps')?.value,
  };
}

function setDefaults() {
  document.getElementById('risk-length').value = FIELD_DEFAULTS.length;
  document.getElementById('risk-width').value = FIELD_DEFAULTS.width;
  document.getElementById('risk-height').value = FIELD_DEFAULTS.height;
  document.getElementById('risk-tower').value = FIELD_DEFAULTS.towerHeight;
  document.getElementById('risk-ng').value = FIELD_DEFAULTS.ng;
  document.getElementById('risk-danger').value = FIELD_DEFAULTS.danger;
  document.getElementById('risk-occupation').value = FIELD_DEFAULTS.occupation;
  document.getElementById('risk-line').value = FIELD_DEFAULTS.electricalLine;
  document.getElementById('risk-surrounding').value = FIELD_DEFAULTS.surrounding;
  document.getElementById('risk-fire').value = FIELD_DEFAULTS.fireRisk;
  document.getElementById('risk-service').value = FIELD_DEFAULTS.service;
  document.getElementById('risk-spd').value = FIELD_DEFAULTS.spd;
  document.getElementById('risk-lps').value = FIELD_DEFAULTS.protectionLevel;
}

function riskRow(label, value, rt, pass, tolerableLabel) {
  const cls = pass ? 'lps-risk__card--ok' : 'lps-risk__card--fail';
  return (
    `<article class="lps-risk__card ${cls}">` +
    `<h3 class="lps-risk__card-title">${escapeHtml(label)}</h3>` +
    `<p class="lps-risk__value">${escapeHtml(formatRisk(value))}</p>` +
    `<p class="lps-risk__rt">Tolerable RT: ${escapeHtml(tolerableLabel)}</p>` +
    `<p class="lps-risk__status">${pass ? 'Within tolerable risk' : 'Exceeds tolerable risk — consider protection measures'}</p>` +
    `</article>`
  );
}

function renderResults(result) {
  const el = document.getElementById('lps-risk-results');
  if (!el) return;

  el.innerHTML =
    '<div class="lps-risk__meta">' +
    `<p>Collection area AD ≈ <strong>${Math.round(result.ad).toLocaleString()} m²</strong> · ` +
    `Effective height <strong>${result.effectiveHeight} m</strong> · ` +
    `ND ≈ <strong>${result.nd.toFixed(4)}</strong> dangerous events/year · ` +
    `Pb = <strong>${result.pb}</strong> (selected LPS)</p>` +
    `<p class="lps-risk__recommend">Required LPS (all R &le; RT): <strong>${escapeHtml(result.recommendedLpl)}</strong></p>` +
    '</div>' +
    '<div class="lps-risk__cards">' +
    riskRow(
      'R1 — Risk of loss of human life',
      result.r1,
      result.rt1,
      result.pass.r1,
      formatRisk(TOLERABLE_RISK.r1) + ' / year'
    ) +
    riskRow(
      'R2 — Risk of loss of essential public service',
      result.r2,
      result.rt2,
      result.pass.r2,
      formatRisk(TOLERABLE_RISK.r2) + ' / year'
    ) +
    riskRow(
      'R3 — Risk of loss of cultural heritage',
      result.r3,
      result.rt3,
      result.pass.r3,
      formatRisk(TOLERABLE_RISK.r3) + ' / year'
    ) +
    '</div>';
}

function recalc() {
  renderResults(assessRiskWithRecommendation(readInputs()));
}

export function initLpsRiskUI() {
  renderShell();

  const form = document.getElementById('lps-risk-form');
  if (!form) return;

  document.getElementById('risk-recalc')?.addEventListener('click', recalc);
  document.getElementById('risk-reset')?.addEventListener('click', () => {
    setDefaults();
    document.getElementById('risk-assessment-name').value = 'LPS Risk Assessment';
    recalc();
  });

  document.getElementById('risk-pdf')?.addEventListener('click', () => {
    const name = document.getElementById('risk-assessment-name')?.value?.trim();
    if (!name) {
      alert('Enter an assessment name for the report title.');
      document.getElementById('risk-assessment-name')?.focus();
      return;
    }
    try {
      generateLpsRiskPdf(name, readInputs());
    } catch (err) {
      console.error(err);
      alert(err.message || 'PDF export failed.');
    }
  });

  document.getElementById('risk-excel')?.addEventListener('click', async () => {
    const name = document.getElementById('risk-assessment-name')?.value?.trim();
    if (!name) {
      alert('Enter an assessment name for the report title.');
      document.getElementById('risk-assessment-name')?.focus();
      return;
    }
    const btn = document.getElementById('risk-excel');
    const prev = btn?.textContent;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Preparing Excel…';
    }
    try {
      await generateLpsRiskExcel(name, readInputs());
    } catch (err) {
      console.error(err);
      alert(err.message || 'Excel export failed.');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = prev || 'Download Excel report';
      }
    }
  });

  form.addEventListener('change', recalc);
  form.addEventListener('input', (e) => {
    if (e.target?.matches('[data-risk-number]')) recalc();
  });

  recalc();
}
