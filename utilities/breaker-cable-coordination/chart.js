/**
 * Breaker vs cable coordination chart — log-log TCC with fault-current line.
 */

const CHART_THEMES = {
  dark: {
    bg: '#21222c',
    gridMajor: '#3d4051',
    gridMinor: 'rgba(68, 71, 90, 0.28)',
    axis: '#6272a4',
    label: '#a0a4b8',
    legendText: '#f8f8f2',
    breaker: '#bd93f9',
    breakerBandAlpha: 0.28,
    cable: '#50fa7b',
    cableFill: 'rgba(80, 250, 123, 0.08)',
    fault: '#ff5555',
  },
  light: {
    bg: '#ffffff',
    gridMajor: '#bdbdbd',
    gridMinor: 'rgba(0, 0, 0, 0.1)',
    axis: '#000000',
    label: '#000000',
    legendText: '#000000',
    breaker: '#6a1b9a',
    breakerBandAlpha: 0.2,
    cable: '#2e7d32',
    cableFill: 'rgba(46, 125, 50, 0.12)',
    fault: '#c62828',
  },
};

function getChartTheme(name) {
  return CHART_THEMES[name] || CHART_THEMES.dark;
}

const CHART_SIZE = {
  scale: 1,
  min: 0.6,
  max: 2.2,
  step: 0.15,
  baseMax: 800,
  baseMin: 320,
};

const CHART_SIZE_STEP = 0.15;

function setChartSizeScale(scale) {
  CHART_SIZE.scale = Math.max(CHART_SIZE.min, Math.min(CHART_SIZE.max, scale));
}

function adjustChartSizeScale(delta) {
  const step = Number(delta) || CHART_SIZE_STEP;
  setChartSizeScale(CHART_SIZE.scale + step);
}

function getChartSizeScale() {
  return CHART_SIZE.scale;
}

function getMaxPlotHeight(canvas) {
  const scale = CHART_SIZE.scale;
  const maxH = CHART_SIZE.baseMax * scale;
  const minH = CHART_SIZE.baseMin * scale;
  const wrap = canvas.parentElement;
  const top = wrap ? wrap.getBoundingClientRect().top : 220;
  const vh = window.innerHeight || 768;
  const fromViewport = vh - top - 36;

  if (scale > 1) {
    return Math.max(minH, maxH);
  }
  if (fromViewport < maxH) {
    return Math.max(minH, fromViewport);
  }
  return Math.max(minH, maxH);
}

function measureSquareLogChart(canvas, bounds, layoutOptions = {}) {
  const parent = canvas.parentElement;
  const margin = { top: 28, right: 28, bottom: 52, left: 72 };
  const { iMin, iMax, tMin, tMax } = bounds;
  const decadesX = Math.log10(iMax) - Math.log10(iMin);
  const decadesY = Math.log10(tMax) - Math.log10(tMin);
  const decadeAspect = decadesY / decadesX;

  let W = layoutOptions.fixedWidth || parent?.clientWidth || canvas.offsetWidth || 900;
  if (W < 50) W = 900;

  const availW = W - margin.left - margin.right;
  let maxPlotH = layoutOptions.fixedWidth
    ? availW * decadeAspect
    : getMaxPlotHeight(canvas);

  if (layoutOptions.maxPlotHeight) {
    maxPlotH = Math.min(maxPlotH, layoutOptions.maxPlotHeight);
  }

  let plotW = availW;
  let plotH = plotW * decadeAspect;

  if (plotH > maxPlotH) {
    plotH = maxPlotH;
    plotW = plotH / decadeAspect;
  }

  const H = margin.top + margin.bottom + plotH;
  const padLeft = margin.left + Math.max(0, (availW - plotW) / 2);

  if (parent && !layoutOptions.fixedWidth) {
    parent.style.height = `${Math.ceil(H)}px`;
  }

  return {
    W, H, margin, plotW, plotH, padLeft, decadesX, decadesY, iMin, iMax, tMin, tMax,
  };
}

function drawCoordinationChart(canvas, data, layoutOptions = {}) {
  if (!canvas || !data) return null;

  const theme = getChartTheme(data.theme || 'dark');
  const ctx = canvas.getContext('2d');
  const dpr = layoutOptions.fixedWidth ? 2 : (window.devicePixelRatio || 1);
  const layout = measureSquareLogChart(canvas, data.bounds, layoutOptions);
  const {
    W, H, plotW, plotH, padLeft, decadesX, decadesY, iMin, iMax, tMin, tMax,
  } = layout;

  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const { breakerCurve, cableCurve, faultCurrentA } = data;

  const pad = {
    left: padLeft,
    top: layout.margin.top,
  };

  if (plotW <= 0 || plotH <= 0) return layout;

  const xScale = (I) => pad.left + ((Math.log10(I) - Math.log10(iMin)) / decadesX) * plotW;
  const yScale = (t) => {
    const c = Math.max(tMin, Math.min(tMax, t));
    return pad.top + plotH - ((Math.log10(c) - Math.log10(tMin)) / decadesY) * plotH;
  };

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  drawGrid(ctx, pad, plotW, plotH, iMin, iMax, tMin, tMax, xScale, yScale, theme);

  // Cable withstand region (below curve = safe for cable)
  if (cableCurve.length >= 2) {
    ctx.beginPath();
    cableCurve.forEach((p, i) => {
      const x = xScale(p.I);
      const y = yScale(p.t);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(xScale(cableCurve[cableCurve.length - 1].I), pad.top + plotH);
    ctx.lineTo(xScale(cableCurve[0].I), pad.top + plotH);
    ctx.closePath();
    ctx.fillStyle = theme.cableFill;
    ctx.fill();
  }

  drawLine(ctx, cableCurve, xScale, yScale, theme.cable, 2.5);
  drawBand(ctx, breakerCurve.upper, breakerCurve.lower, xScale, yScale, theme.breaker, theme.breakerBandAlpha * 0.65);
  drawLine(ctx, breakerCurve.upper, xScale, yScale, theme.breaker, 2.5);
  drawLine(ctx, breakerCurve.lower, xScale, yScale, theme.breaker, 1.25, [5, 4]);

  // Vertical fault-current line on current (x) axis
  if (faultCurrentA > 0 && faultCurrentA >= iMin && faultCurrentA <= iMax) {
    const fx = xScale(faultCurrentA);
    ctx.strokeStyle = theme.fault;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(fx, pad.top);
    ctx.lineTo(fx, pad.top + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = theme.fault;
    ctx.font = '10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    const label = faultCurrentA >= 1000
      ? `If = ${(faultCurrentA / 1000).toFixed(2)} kA`
      : `If = ${faultCurrentA.toFixed(0)} A`;
    ctx.fillText(label, fx, pad.top - 6);
  }

  // Legend
  let ly = pad.top + 8;
  const legend = [
    { color: theme.breaker, text: `Breaker max trip — ${data.breakerLabel}` },
    { color: theme.cable, text: `Cable thermal withstand — ${data.cableLabel}` },
    { color: theme.fault, text: 'Prospective fault current (If)' },
  ];
  legend.forEach((item) => {
    ctx.fillStyle = item.color;
    ctx.fillRect(pad.left + 8, ly - 8, 14, 14);
    ctx.fillStyle = theme.legendText;
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(item.text, pad.left + 28, ly + 2);
    ly += 18;
  });

  ctx.fillStyle = theme.label;
  ctx.font = '12px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Current (A) — log scale', pad.left + plotW / 2, H - 14);
  ctx.save();
  ctx.translate(16, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Time (s) — log scale', 0, 0);
  ctx.restore();

  return layout;
}

function drawGrid(ctx, pad, plotW, plotH, iMin, iMax, tMin, tMax, xScale, yScale, theme) {
  ctx.fillStyle = theme.label;
  ctx.font = '10px Consolas, monospace';

  logGridLines(iMin, iMax).forEach(({ value, major }) => {
    const x = xScale(value);
    ctx.strokeStyle = major ? theme.gridMajor : theme.gridMinor;
    ctx.lineWidth = major ? 1 : 0.5;
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();
    if (major) {
      ctx.textAlign = 'center';
      ctx.fillText(formatCurrent(value), x, pad.top + plotH + 16);
    }
  });

  logGridLines(tMin, tMax).forEach(({ value, major }) => {
    const y = yScale(value);
    ctx.strokeStyle = major ? theme.gridMajor : theme.gridMinor;
    ctx.lineWidth = major ? 1 : 0.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();
    if (major) {
      ctx.textAlign = 'right';
      ctx.fillText(formatTime(value), pad.left - 6, y + 3);
    }
  });

  ctx.strokeStyle = theme.axis;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad.left, pad.top, plotW, plotH);
}

function logGridLines(min, max) {
  const out = [];
  const start = Math.floor(Math.log10(min));
  const end = Math.ceil(Math.log10(max));
  for (let d = start; d <= end; d++) {
    [1, 2, 5].forEach((m) => {
      const v = m * 10 ** d;
      if (v >= min * 0.95 && v <= max * 1.05) out.push({ value: v, major: m === 1 });
    });
  }
  return out;
}

function formatCurrent(I) {
  if (I >= 1000) return `${(I / 1000).toFixed(0)}k`;
  if (I < 1) return `${Math.round(I * 1000)}m`;
  return String(Math.round(I));
}

function formatTime(t) {
  if (t >= 1000) return `${t / 1000}k`;
  if (t >= 1) return `${t}s`;
  if (t >= 0.001) return `${Math.round(t * 1000)}ms`;
  return `${Math.round(t * 1e6)}µs`;
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawBand(ctx, upper, lower, xScale, yScale, color, alpha) {
  if (upper.length < 2 || lower.length < 2) return;
  ctx.beginPath();
  let started = false;
  upper.forEach((p) => {
    const x = xScale(p.I);
    const y = yScale(p.t);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!started) { ctx.moveTo(x, y); started = true; }
    else ctx.lineTo(x, y);
  });
  for (let i = lower.length - 1; i >= 0; i--) {
    const x = xScale(lower[i].I);
    const y = yScale(lower[i].t);
    if (Number.isFinite(x) && Number.isFinite(y)) ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = hexToRgba(color, alpha);
  ctx.fill();
}

function drawLine(ctx, points, xScale, yScale, color, width, dash) {
  if (!points || points.length < 2) return;
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash || []);
  let started = false;
  points.forEach((p) => {
    const x = xScale(p.I);
    const y = yScale(p.t);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!started) { ctx.moveTo(x, y); started = true; }
    else ctx.lineTo(x, y);
  });
  if (started) ctx.stroke();
  ctx.setLineDash([]);
}

function canvasToDataUrl(canvas) {
  return canvas.toDataURL('image/png');
}

/** Render printer-friendly light chart for PDF export. */
function renderChartForPdf(data) {
  const canvas = document.createElement('canvas');
  const layout = drawCoordinationChart(
    canvas, { ...data, theme: 'light' }, { fixedWidth: 900 },
  );
  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: layout?.W || 900,
    height: layout?.H || 1050,
  };
}

window.BCCChart = {
  drawCoordinationChart,
  canvasToDataUrl,
  renderChartForPdf,
  setChartSizeScale,
  adjustChartSizeScale,
  getChartSizeScale,
  CHART_SIZE_STEP,
};
