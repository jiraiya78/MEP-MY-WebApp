import {
  BOMBA_STANDARDS,
  BOMBA_NOTES,
  calcRequiredCapacity,
  calcTankVolume,
  suggestMinHeightPanels,
} from './bomba-rules.js';

const state = {
  reelCount: 4,
  standardId: 'ms1489',
  panelsW: 2,
  panelsL: 2,
  panelsH: 2,
  moduleW: 1.2,
  moduleL: 1.2,
  moduleH: 1.2,
  freeboardM: 0.1,
};

function readForm() {
  state.reelCount = Number(document.getElementById('reel-count').value) || 1;
  state.standardId = document.getElementById('bomba-standard').value;
  state.panelsW = Number(document.getElementById('panels-w').value) || 1;
  state.panelsL = Number(document.getElementById('panels-l').value) || 1;
  state.panelsH = Number(document.getElementById('panels-h').value) || 1;
  state.moduleW = Number(document.getElementById('module-w').value) || 1.2;
  state.moduleL = Number(document.getElementById('module-l').value) || 1.2;
  state.moduleH = Number(document.getElementById('module-h').value) || 1.2;
  state.freeboardM = Number(document.getElementById('freeboard').value) || 0;
}

function compute() {
  const required = calcRequiredCapacity(state.reelCount, state.standardId);
  const tank = calcTankVolume(state);
  const compareVolume = tank.effectiveLitres;
  const marginL = compareVolume - required.requiredLitres;
  const marginPct = required.requiredLitres > 0
    ? (marginL / required.requiredLitres) * 100
    : 0;
  const compliant = compareVolume >= required.requiredLitres;

  const suggestion = !compliant
    ? suggestMinHeightPanels(
        required.requiredLitres,
        tank.panelsW,
        tank.panelsL,
        tank.moduleW,
        tank.moduleL,
        tank.moduleH,
        tank.freeboardM
      )
    : null;

  return { required, tank, compareVolume, marginL, marginPct, compliant, suggestion };
}

function formatM(v) {
  return `${v.toFixed(2)} m`;
}

function formatL(v) {
  return `${v.toLocaleString()} L`;
}

function render() {
  readForm();
  const r = compute();
  const std = r.required.standard;

  document.getElementById('standard-note').textContent = std.note;

  const banner = document.getElementById('compliance-banner');
  banner.className = `compliance-banner compliance-banner--${r.compliant ? 'pass' : 'fail'}`;
  banner.innerHTML = r.compliant
    ? `
      <span class="compliance-banner__icon">✓</span>
      <div>
        <div class="compliance-banner__title">BOMBA compliant</div>
        <div class="compliance-banner__text">
          Effective tank volume (${formatL(r.compareVolume)}) meets required capacity
          (${formatL(r.required.requiredLitres)}) with ${formatL(Math.round(r.marginL))} surplus
          (+${r.marginPct.toFixed(1)}%).
        </div>
      </div>
    `
    : `
      <span class="compliance-banner__icon">✗</span>
      <div>
        <div class="compliance-banner__title">Below BOMBA requirement</div>
        <div class="compliance-banner__text">
          Effective volume ${formatL(r.compareVolume)} is short by
          <strong>${formatL(Math.round(-r.marginL))}</strong> vs required ${formatL(r.required.requiredLitres)}.
        </div>
      </div>
    `;

  document.getElementById('formula-box').textContent = r.required.formula;

  const suggestEl = document.getElementById('suggest-box');
  if (r.suggestion && r.suggestion.minPanelsH > r.tank.panelsH) {
    suggestEl.style.display = 'block';
    suggestEl.innerHTML = `
      <strong>Suggestion:</strong> At current footprint (${r.tank.panelsW}×${r.tank.panelsL} panels),
      increase height to at least <strong>${r.suggestion.minPanelsH} panels</strong>
      (${formatM(r.suggestion.minInternalH)} internal height) to meet ${formatL(r.required.requiredLitres)}.
    `;
  } else {
    suggestEl.style.display = 'none';
  }

  const fillPct = Math.min(100, (r.compareVolume / r.required.requiredLitres) * 100);
  const tankBox = document.getElementById('tank-box');
  tankBox.style.setProperty('--fill-pct', `${fillPct}%`);
  document.getElementById('tank-box-label').textContent =
    `${r.tank.panelsW}×${r.tank.panelsL}×${r.tank.panelsH} panels`;

  document.getElementById('tank-dim-labels').innerHTML = `
    <div><strong>W</strong> ${r.tank.panelsW} × ${r.tank.moduleW} m = ${formatM(r.tank.internalW)}</div>
    <div><strong>L</strong> ${r.tank.panelsL} × ${r.tank.moduleL} m = ${formatM(r.tank.internalL)}</div>
    <div><strong>H</strong> ${r.tank.panelsH} × ${r.tank.moduleH} m = ${formatM(r.tank.internalH)}</div>
    <div>Freeboard: ${formatM(r.tank.freeboardM)} · Effective depth: ${formatM(r.tank.effectiveH)}</div>
    <div><strong>Panels</strong> ${r.tank.totalPanels} total · ${r.tank.totalPanelAreaM2.toFixed(2)} m² steel area</div>
  `;

  document.getElementById('results-grid').innerHTML = `
    <div class="result-card result-card--highlight">
      <div class="result-card__label">Required (BOMBA)</div>
      <div class="result-card__value">${formatL(r.required.requiredLitres)}</div>
      <div class="result-card__sub">${r.required.reelCount} hose reel${r.required.reelCount > 1 ? 's' : ''}${r.required.capped ? ' · capped at max' : ''}</div>
    </div>
    <div class="result-card result-card--highlight">
      <div class="result-card__label">Effective volume</div>
      <div class="result-card__value">${formatL(r.compareVolume)}</div>
      <div class="result-card__sub">After freeboard</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Gross volume</div>
      <div class="result-card__value">${formatL(r.tank.grossLitres)}</div>
      <div class="result-card__sub">Full internal height</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Margin</div>
      <div class="result-card__value" style="color:${r.compliant ? 'var(--green)' : 'var(--red)'}">
        ${r.marginL >= 0 ? '+' : ''}${formatL(Math.round(r.marginL))}
      </div>
      <div class="result-card__sub">${r.marginPct >= 0 ? '+' : ''}${r.marginPct.toFixed(1)}%</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Footprint</div>
      <div class="result-card__value">${r.tank.footprintM2.toFixed(2)} m²</div>
      <div class="result-card__sub">${r.tank.panelsW * r.tank.panelsL} base panels</div>
    </div>
    <div class="result-card result-card--highlight">
      <div class="result-card__label">Total panels</div>
      <div class="result-card__value">${r.tank.totalPanels}</div>
      <div class="result-card__sub">
        Floor/roof ${r.tank.panelBreakdown.floorRoof} · W walls ${r.tank.panelBreakdown.widthWalls} · L walls ${r.tank.panelBreakdown.lengthWalls}
      </div>
    </div>
    <div class="result-card result-card--highlight">
      <div class="result-card__label">Total panel area</div>
      <div class="result-card__value">${r.tank.totalPanelAreaM2.toFixed(2)} m²</div>
      <div class="result-card__sub">Floor, roof &amp; wall steel surface</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Panel layout</div>
      <div class="result-card__value">${r.tank.panelsW}×${r.tank.panelsL}×${r.tank.panelsH}</div>
      <div class="result-card__sub">W × L × H panels</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Module size</div>
      <div class="result-card__value">${r.tank.moduleW}×${r.tank.moduleL}×${r.tank.moduleH}</div>
      <div class="result-card__sub">metres per panel</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Max tank (standard)</div>
      <div class="result-card__value">${formatL(std.maxTankL)}</div>
      <div class="result-card__sub">Per hose reel system</div>
    </div>
  `;

  document.getElementById('bomba-notes-list').innerHTML =
    BOMBA_NOTES.map((n) => `<li>${n}</li>`).join('');
}

function bindForm() {
  document.querySelectorAll('#hr-form input, #hr-form select').forEach((el) => {
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
}

function init() {
  bindForm();
  render();
}

document.addEventListener('DOMContentLoaded', init);
