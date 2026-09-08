/* eslint-disable no-undef */

const DEFAULT_BREAKERS = [
  { enabled: true, In: 800, type: 'ACB', timeDelayEnabled: false, timeDelayS: 0.3, currentLimiting: false },
  { enabled: true, In: 250, type: 'MCCB-C', timeDelayEnabled: false, timeDelayS: 0.2, currentLimiting: false },
  { enabled: true, In: 100, type: 'MCCB-C', timeDelayEnabled: false, timeDelayS: 0.15, currentLimiting: false },
  { enabled: true, In: 32, type: 'MCB-C', timeDelayEnabled: false, timeDelayS: 0.1, currentLimiting: false },
  { enabled: false, In: 20, type: 'MCB-B', timeDelayEnabled: false, timeDelayS: 0.1, currentLimiting: false },
];

let lastAnalysis = null;

function getOemManufacturer() {
  return document.getElementById('oem-manufacturer')?.value || 'schneider';
}

function getBreakersFromForm() {
  const { BREAKER_LEVELS, BREAKER_COLORS } = window.BDCurves;
  const manufacturer = getOemManufacturer();
  return BREAKER_LEVELS.map((level, idx) => {
    const prefix = level.id;
    const enabled = idx === 0 || document.getElementById(`${prefix}-enabled`)?.checked;
    const delayEl = document.getElementById(`${prefix}-delay-en`);
    const clEl = document.getElementById(`${prefix}-cl`);
    return {
      id: level.id,
      name: level.label,
      enabled,
      In: Number(document.getElementById(`${prefix}-in`).value) || 0,
      type: document.getElementById(`${prefix}-type`).value,
      manufacturer,
      timeDelayEnabled: delayEl ? delayEl.checked : false,
      timeDelayS: Number(document.getElementById(`${prefix}-delay`)?.value) || 0,
      currentLimiting: clEl ? clEl.checked : false,
      color: BREAKER_COLORS[idx],
    };
  });
}

function getChartBounds() {
  return { ...window.BDCurves.CHART_BOUNDS };
}

function drawChartNow() {
  if (!lastAnalysis) return;
  const canvas = document.getElementById('tcc-chart');
  if (!canvas) return;
  window.BDChart.drawChart(canvas, lastAnalysis.chartData);
}

function scheduleChartDraw() {
  requestAnimationFrame(() => {
    requestAnimationFrame(drawChartNow);
  });
}

function runAnalysis() {
  const { generateCurvePoints, checkDiscrimination, buildSuggestions } = window.BDCurves;

  const breakers = getBreakersFromForm();
  const bounds = getChartBounds();
  const curves = breakers.map((b) => generateCurvePoints(b, bounds.iMin, bounds.iMax));
  const curveData = { bounds, curves };

  const activeBreakers = breakers.filter((b) => b.enabled && b.In > 0);
  const results = [];
  const overlapRegions = [];

  for (let i = 0; i < activeBreakers.length - 1; i++) {
    const up = activeBreakers[i];
    const down = activeBreakers[i + 1];
    const result = checkDiscrimination(up, down, bounds.iMin, bounds.iMax);
    results.push(result);
    if (!result.ok && result.overlaps.length) {
      overlapRegions.push({
        pair: result.pair,
        points: result.overlaps.map((o) => ({
          I: o.I,
          tUp: o.tUpstream,
          tDown: o.tDownstream,
        })),
      });
    }
  }

  const suggestions = buildSuggestions(results, breakers);
  const chartData = {
    bounds,
    breakers,
    curves,
    overlapRegions,
    theme: 'dark',
  };
  lastAnalysis = { breakers, bounds, curveData, chartData, results, overlapRegions, suggestions };

  renderResults();
  scheduleChartDraw();
}

function renderResults() {
  if (!lastAnalysis) return;
  const { results, suggestions } = lastAnalysis;

  const statusEl = document.getElementById('discrimination-status');
  const allOk = results.every((r) => r.ok);

  statusEl.className = `status-banner status-banner--${allOk ? 'pass' : 'fail'}`;
  statusEl.innerHTML = allOk
    ? '<strong>✓ Total discrimination</strong> — No overlapping trip regions detected between adjacent breakers.'
    : `<strong>✗ Discrimination issue</strong> — ${results.filter((r) => !r.ok).length} pair(s) show overlapping trip curves. Apply measures below.`;

  document.getElementById('pair-results').innerHTML = results.map((r) => `
    <div class="pair-result pair-result--${r.ok ? 'ok' : 'fail'}">
      <span class="pair-result__name">${r.pair}</span>
      <span class="pair-result__badge">${r.ok ? 'OK' : r.discrimination === 'partial' ? 'Partial' : 'Fail'}</span>
      ${!r.ok ? `<span class="pair-result__detail">${r.overlaps.length} overlap points</span>` : ''}
    </div>
  `).join('');

  document.getElementById('suggestions-list').innerHTML = suggestions.map((s) => {
    const icon = { pass: '✓', action: '⚙', warn: '⚠', alert: '✗', advisory: 'ℹ' }[s.type] || '•';
    return `<li class="suggestion suggestion--${s.type}"><span class="suggestion__icon">${icon}</span>${s.text}</li>`;
  }).join('');
}

function buildTypeOptions(selected) {
  const { BREAKER_TYPES } = window.BDCurves;
  return Object.entries(BREAKER_TYPES)
    .map(([k, v]) => `<option value="${k}" ${k === selected ? 'selected' : ''}>${v.label}</option>`)
    .join('');
}

function renderBreakerForms() {
  const { BREAKER_LEVELS, BREAKER_COLORS } = window.BDCurves;
  const container = document.getElementById('breaker-forms');
  container.innerHTML = BREAKER_LEVELS.map((level, idx) => {
    const d = DEFAULT_BREAKERS[idx];
    const isMain = idx === 0;
    return `
      <div class="breaker-card" data-level="${level.id}">
        <div class="breaker-card__header" style="border-left: 4px solid ${BREAKER_COLORS[idx]}">
          <span class="breaker-card__title">${level.label}</span>
          ${!isMain ? `<label class="breaker-enable"><input type="checkbox" id="${level.id}-enabled" ${d.enabled ? 'checked' : ''} /> Enable</label>` : ''}
        </div>
        <div class="breaker-card__body">
          <label class="bd-field">
            <span class="label">Current rating In (A)</span>
            <input type="number" id="${level.id}-in" class="bd-input" min="1" step="1" value="${d.In}" />
          </label>
          <label class="bd-field">
            <span class="label">Breaker type</span>
            <select id="${level.id}-type" class="bd-select">${buildTypeOptions(d.type)}</select>
          </label>
          ${idx < 4 ? `
            <div class="bd-options-group">
              <div class="bd-options-group__title">Upstream options</div>
              <label class="bd-option">
                <input type="checkbox" id="${level.id}-delay-en" ${d.timeDelayEnabled ? 'checked' : ''} />
                <span>Time-delay upstream trip</span>
              </label>
              <label class="bd-field">
                <span class="label">Delay (seconds)</span>
                <input type="number" id="${level.id}-delay" class="bd-input" min="0" step="0.01" value="${d.timeDelayS}" />
              </label>
            </div>
          ` : ''}
          ${idx > 0 ? `
            <div class="bd-options-group">
              <div class="bd-options-group__title">Downstream options</div>
              <label class="bd-option">
                <input type="checkbox" id="${level.id}-cl" ${d.currentLimiting ? 'checked' : ''} />
                <span>Current-limiting</span>
              </label>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('input, select').forEach((el) => {
    el.addEventListener('input', runAnalysis);
    el.addEventListener('change', runAnalysis);
  });
}

function getJsPDF() {
  if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
  if (window.jsPDF) return window.jsPDF;
  return null;
}

function exportPdf() {
  try {
    const JsPDF = getJsPDF();
    if (!JsPDF) {
      alert('PDF library failed to load. Please refresh the page.');
      return;
    }

    if (!lastAnalysis) runAnalysis();

    const doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const date = new Date().toLocaleString();
    let y = 14;

    doc.setFontSize(14);
    doc.text('Breaker Discrimination Report', 14, y);
    y += 8;
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generated ${date} · Digitized OEM TCC study`, 14, y);
    y += 8;
    doc.setTextColor(0);

    const chartData = lastAnalysis.chartData;
    if (chartData && window.BDChart.renderChartForPdf) {
      const rendered = window.BDChart.renderChartForPdf(chartData);
      const pageMargin = 14;
      const pageW = 210;
      const maxW = pageW - pageMargin * 2;
      const maxH = 118;
      const aspect = rendered.height / rendered.width;
      let imgW = maxW;
      let imgH = imgW * aspect;
      if (imgH > maxH) {
        imgH = maxH;
        imgW = imgH / aspect;
      }
      const imgX = pageMargin + (maxW - imgW) / 2;
      doc.addImage(rendered.dataUrl, 'PNG', imgX, y, imgW, imgH);
      y += imgH + 8;
    }

    doc.setFontSize(11);
    doc.text('Breaker configuration', 14, y);
    y += 6;
    doc.setFontSize(9);

    lastAnalysis.breakers.filter((b) => b.enabled).forEach((b) => {
      const opts = [
        b.timeDelayEnabled ? `delay ${b.timeDelayS}s` : null,
        b.currentLimiting ? 'current-limiting' : null,
      ].filter(Boolean).join(', ');
      doc.text(`• ${b.name}: ${b.In}A ${b.type}${opts ? ` (${opts})` : ''}`, 18, y);
      y += 5;
    });
    y += 4;

    doc.setFontSize(11);
    doc.text('Discrimination results', 14, y);
    y += 6;
    doc.setFontSize(9);
    lastAnalysis.results.forEach((r) => {
      doc.text(`${r.ok ? 'OK' : 'FAIL'} — ${r.pair}${r.ok ? '' : ` (${r.overlaps.length} overlap points)`}`, 18, y);
      y += 5;
    });
    y += 4;

    doc.setFontSize(11);
    doc.text('Suggestions', 14, y);
    y += 6;
    doc.setFontSize(8.5);
    lastAnalysis.suggestions.forEach((s) => {
      const lines = doc.splitTextToSize(s.text, 175);
      lines.forEach((line) => {
        if (y > 275) { doc.addPage(); y = 14; }
        doc.text(`• ${line}`, 18, y);
        y += 4.5;
      });
    });

    doc.save(`breaker-discrimination-${Date.now()}.pdf`);
  } catch (err) {
    console.error(err);
    alert(`PDF export failed: ${err.message}`);
  }
}

function updateChartSizeLabel(api) {
  const label = document.getElementById('chart-size-label');
  if (label && api?.getChartSizeScale) {
    label.textContent = `${Math.round(api.getChartSizeScale() * 100)}%`;
  }
}

function initChartSizeControls(api, redraw) {
  const wrap = document.querySelector('.chart-wrap');
  if (!wrap || !api?.adjustChartSizeScale) return;

  wrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-chart-size]');
    if (!btn || !wrap.contains(btn)) return;
    e.preventDefault();
    e.stopPropagation();

    const dir = btn.getAttribute('data-chart-size');
    const step = api.CHART_SIZE_STEP || 0.15;
    if (dir === 'up') api.adjustChartSizeScale(step);
    else if (dir === 'down') api.adjustChartSizeScale(-step);
    else return;

    updateChartSizeLabel(api);
    redraw();
  });

  updateChartSizeLabel(api);
}

function bindChartLayoutResize(redraw) {
  let timer;
  const onResize = () => {
    clearTimeout(timer);
    timer = setTimeout(redraw, 80);
  };
  window.addEventListener('resize', onResize);
  const panel = document.querySelector('.chart-panel');
  if (panel && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(onResize).observe(panel);
  }
}

function getMissingScripts() {
  var missing = [];
  if (!window.BDCurves) missing.push('curves.js');
  if (!window.BDChart) missing.push('chart.js');
  return missing;
}

function init() {
  try {
    var missing = getMissingScripts();
    if (missing.length) {
      throw new Error('Failed to load: ' + missing.join(', '));
    }

    if (window.BDOemCurves && window.BDOemCurves.OEM_MANUFACTURERS) {
      var oemSel = document.getElementById('oem-manufacturer');
      if (oemSel) {
        oemSel.innerHTML = window.BDOemCurves.OEM_MANUFACTURERS.map(
          function (m) {
            return '<option value="' + m.id + '"' + (m.id === 'schneider' ? ' selected' : '') + '>' + m.label + '</option>';
          },
        ).join('');
        oemSel.addEventListener('change', runAnalysis);
      }
    }

    renderBreakerForms();
    runAnalysis();

    document.getElementById('btn-export-pdf').addEventListener('click', exportPdf);
    initChartSizeControls(window.BDChart, drawChartNow);
    bindChartLayoutResize(scheduleChartDraw);
  } catch (err) {
    console.error(err);
    const el = document.getElementById('app-error');
    if (el) {
      el.style.display = 'block';
      el.textContent = `Error loading app: ${err.message}`;
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
