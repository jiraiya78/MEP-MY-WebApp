/* eslint-disable no-undef */
let lastAnalysis = null;

function resolveManufacturerLabel(id) {
  if (window.BDCurves && typeof window.BDCurves.getManufacturerLabel === 'function') {
    return window.BDCurves.getManufacturerLabel(id);
  }
  if (window.BDOemCurves && typeof window.BDOemCurves.getManufacturerLabel === 'function') {
    return window.BDOemCurves.getManufacturerLabel(id);
  }
  var list = window.BDOemCurves && window.BDOemCurves.OEM_MANUFACTURERS;
  if (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i].label;
    }
  }
  return id;
}

function runAnalysis() {
  if (!window.BDCurves || !window.BCCable || !window.BCCChart) return;

  const In = Number(document.getElementById('breaker-in').value) || 0;
  const type = document.getElementById('breaker-type').value;
  const typeLabel = window.BDCurves.BREAKER_TYPES[type]?.label ?? type;
  const cableMm2 = Number(document.getElementById('cable-size').value) || 0;
  const cableMat = window.BCCable.getCableMaterial(document.getElementById('cable-material').value);
  const faultKa = parseFloat(document.getElementById('fault-ka').value) || 0;
  const faultA = faultKa * 1000;
  const currentLimiting = document.getElementById('current-limiting').checked;
  const manufacturer = document.getElementById('oem-manufacturer')?.value || 'schneider';
  const mfrLabel = resolveManufacturerLabel(manufacturer);

  const breaker = {
    enabled: true,
    In,
    type,
    manufacturer,
    timeDelayEnabled: false,
    timeDelayS: 0,
    currentLimiting,
  };

  const bounds = window.BDCurves.CHART_BOUNDS;
  const breakerCurve = window.BDCurves.generateCurvePoints(breaker, bounds.iMin, bounds.iMax);
  const cableCurve = window.BCCable.generateCableWithstandCurve(
    cableMm2, cableMat.k, bounds.iMin, bounds.iMax,
  );

  const result = faultA > 0
    ? window.BCCable.checkCoordination(breaker, faultA, cableMm2, cableMat.k)
    : null;

  const overlaps = window.BCCable.findOverlapPoints(
    breaker, cableMm2, cableMat.k, bounds.iMin, bounds.iMax,
  );

  const statusEl = document.getElementById('coordination-status');
  let statusText = '';
  if (!In || !cableMm2) {
    statusEl.className = 'status-banner';
    statusText = 'Enter breaker rating and cable size.';
    statusEl.textContent = statusText;
  } else if (!faultA) {
    statusEl.className = 'status-banner';
    statusText = 'Enter prospective fault current (If) to verify coordination at that point.';
    statusEl.textContent = statusText;
  } else if (result.ok) {
    statusEl.className = 'status-banner status-banner--pass';
    statusText = `PASS — Breaker clears in ${formatTime(result.tBreakerMax)} (max) before cable limit ${formatTime(result.tCable)} at ${formatKa(faultA)}. Margin ${formatTime(result.margin)}.`;
    statusEl.innerHTML = `<strong>PASS</strong> — Breaker clears in ${formatTime(result.tBreakerMax)} (max) before cable limit ${formatTime(result.tCable)} at ${formatKa(faultA)}. Margin ${formatTime(result.margin)}.`;
  } else {
    statusEl.className = 'status-banner status-banner--fail';
    statusText = `FAIL — Breaker max trip ${formatTime(result.tBreakerMax)} exceeds cable withstand ${formatTime(result.tCable)} at ${formatKa(faultA)}.`;
    statusEl.innerHTML = `<strong>FAIL</strong> — Breaker max trip ${formatTime(result.tBreakerMax)} exceeds cable withstand ${formatTime(result.tCable)} at ${formatKa(faultA)}. Increase cable size or use faster breaker.`;
  }

  document.getElementById('res-breaker-min').textContent = result ? formatTime(result.tBreakerMin) : '—';
  document.getElementById('res-breaker-max').textContent = result ? formatTime(result.tBreakerMax) : '—';
  document.getElementById('res-cable-t').textContent = result ? formatTime(result.tCable) : '—';
  document.getElementById('res-margin').textContent = result ? formatTime(result.margin) : '—';
  document.getElementById('res-overlaps').textContent = overlaps.length
    ? `${overlaps.length} current points`
    : 'None';

  const chartData = {
    bounds,
    breakerCurve,
    cableCurve,
    faultCurrentA: faultA,
    breakerLabel: `${In}A ${typeLabel} (${mfrLabel.split('(')[0].trim()})`,
    cableLabel: `${cableMm2} mm2 · k=${cableMat.k}`,
  };

  window.BCCChart.drawCoordinationChart(document.getElementById('bcc-chart'), chartData);

  lastAnalysis = {
    In,
    type,
    typeLabel,
    manufacturer,
    mfrLabel,
    cableMm2,
    cableMat,
    faultKa,
    faultA,
    currentLimiting,
    result,
    overlaps,
    statusText,
    chartData,
  };
}

function formatTime(t) {
  if (!t || !Number.isFinite(t)) return '—';
  if (t >= 1) return `${t.toFixed(3)} s`;
  if (t >= 0.001) return `${(t * 1000).toFixed(1)} ms`;
  return `${(t * 1e6).toFixed(0)} µs`;
}

function formatKa(amps) {
  if (amps >= 1000) return `${(amps / 1000).toFixed(2)} kA`;
  return `${amps.toFixed(0)} A`;
}

function sanitizePdfText(text) {
  return String(text)
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/²/g, '2')
    .replace(/µ/g, 'u')
    .replace(/·/g, '-')
    .replace(/—/g, '-');
}

function getJsPDF() {
  return window.jspdf?.jsPDF ?? window.jsPDF ?? null;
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
    const a = lastAnalysis;
    let y = 14;

    doc.setFontSize(14);
    doc.text('Breaker-Cable Coordination Report', 14, y);
    y += 8;
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(`Generated ${date} · A4 portrait · BS 7671 adiabatic check`, 14, y);
    y += 8;
    doc.setTextColor(0);

    const chartData = lastAnalysis.chartData;
    if (chartData && window.BCCChart.renderChartForPdf) {
      const rendered = window.BCCChart.renderChartForPdf(chartData);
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
    doc.text('Inputs', 14, y);
    y += 6;
    doc.setFontSize(9);
    const limitOpts = a.currentLimiting ? ', current-limiting' : '';
    doc.text(sanitizePdfText(`Breaker: ${a.In} A ${a.typeLabel} — ${a.mfrLabel}${limitOpts}`), 18, y);
    y += 5;
    doc.text(sanitizePdfText(`Cable: ${a.cableMm2} mm2, ${a.cableMat.label}`), 18, y);
    y += 5;
    doc.text(sanitizePdfText(`Prospective fault current If: ${formatKa(a.faultA)}`), 18, y);
    y += 8;

    doc.setFontSize(11);
    doc.text('Coordination result', 14, y);
    y += 6;
    doc.setFontSize(9);
    if (a.result) {
      const verdict = a.result.ok ? 'PASS' : 'FAIL';
      doc.text(`${verdict} — ${sanitizePdfText(a.statusText)}`, 18, y);
      y += 5;
      doc.text(sanitizePdfText(`Breaker trip (min): ${formatTime(a.result.tBreakerMin)}`), 18, y);
      y += 5;
      doc.text(sanitizePdfText(`Breaker trip (max): ${formatTime(a.result.tBreakerMax)}`), 18, y);
      y += 5;
      doc.text(sanitizePdfText(`Cable withstand: ${formatTime(a.result.tCable)}`), 18, y);
      y += 5;
      doc.text(sanitizePdfText(`Margin: ${formatTime(a.result.margin)}`), 18, y);
      y += 5;
      doc.text(sanitizePdfText(`Curve overlaps: ${a.overlaps.length ? `${a.overlaps.length} current points` : 'None'}`), 18, y);
      y += 6;
    } else {
      doc.text(sanitizePdfText(a.statusText || 'Incomplete inputs.'), 18, y);
      y += 6;
    }

    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text('Cable: t = (k x S / I)^2. Pass if breaker max trip time < cable withstand at If.', 14, y);

    doc.save(`breaker-cable-coordination-${Date.now()}.pdf`);
  } catch (err) {
    console.error(err);
    alert(`PDF export failed: ${err.message}`);
  }
}

function buildTypeOptions() {
  const types = window.BDCurves.BREAKER_TYPES;
  return Object.entries(types).map(
    ([k, v]) => `<option value="${k}" ${k === 'MCB-C' ? 'selected' : ''}>${v.label}</option>`,
  ).join('');
}

function buildCableSizeOptions() {
  return window.BCCable.CABLE_SIZES.map(
    (s) => `<option value="${s}" ${s === 16 ? 'selected' : ''}>${s} mm²</option>`,
  ).join('');
}

function buildCableMaterialOptions() {
  return window.BCCable.CABLE_MATERIALS.map(
    (m) => `<option value="${m.id}" ${m.id === 'xlpe-90' ? 'selected' : ''}>${m.label}</option>`,
  ).join('');
}

function scheduleDraw() {
  requestAnimationFrame(() => requestAnimationFrame(runAnalysis));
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

function buildOemOptions() {
  if (!window.BDOemCurves || !window.BDOemCurves.OEM_MANUFACTURERS) {
    return '<option value="schneider" selected>Schneider Electric (iC60 / Acti9)</option>';
  }
  return window.BDOemCurves.OEM_MANUFACTURERS.map(
    function (m) {
      return '<option value="' + m.id + '"' + (m.id === 'schneider' ? ' selected' : '') + '>' + m.label + '</option>';
    },
  ).join('');
}

function getMissingScripts() {
  var missing = [];
  if (!window.BDCurves) missing.push('curves.js');
  if (!window.BCCable) missing.push('cable.js');
  if (!window.BCCChart) missing.push('chart.js');
  return missing;
}

function init() {
  try {
    var missing = getMissingScripts();
    if (missing.length) {
      throw new Error('Failed to load: ' + missing.join(', '));
    }

    document.getElementById('breaker-type').innerHTML = buildTypeOptions();
    document.getElementById('oem-manufacturer').innerHTML = buildOemOptions();
    document.getElementById('cable-size').innerHTML = buildCableSizeOptions();
    document.getElementById('cable-material').innerHTML = buildCableMaterialOptions();

    document.querySelectorAll('#bcc-form input, #bcc-form select').forEach((el) => {
      el.addEventListener('input', scheduleDraw);
      el.addEventListener('change', scheduleDraw);
    });

    document.getElementById('btn-export-pdf').addEventListener('click', exportPdf);
    initChartSizeControls(window.BCCChart, runAnalysis);
    bindChartLayoutResize(scheduleDraw);

    runAnalysis();
  } catch (err) {
    console.error(err);
    const el = document.getElementById('coordination-status');
    if (el) {
      el.className = 'status-banner status-banner--fail';
      el.textContent = `Error: ${err.message}`;
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
