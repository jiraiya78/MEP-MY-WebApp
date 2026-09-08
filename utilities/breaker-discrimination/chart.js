/**
 * Log-log time-current chart renderer — square decades, themed screen/PDF output.
 */

const CHART_THEMES = {
  dark: {
    bg: '#21222c',
    gridMajor: '#3d4051',
    gridMinor: 'rgba(68, 71, 90, 0.28)',
    axis: '#6272a4',
    label: '#a0a4b8',
    legendText: '#f8f8f2',
    bandAlpha: 0.28,
    overlap: 'rgba(255, 85, 85, 0.3)',
  },
  light: {
    bg: '#ffffff',
    gridMajor: '#bdbdbd',
    gridMinor: 'rgba(0, 0, 0, 0.1)',
    axis: '#000000',
    label: '#000000',
    legendText: '#000000',
    bandAlpha: 0.2,
    overlap: 'rgba(198, 40, 40, 0.22)',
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

/**
 * @param {object} data — { bounds, breakers, curves, overlapRegions, theme }
 */
function drawChart(canvas, data, layoutOptions = {}) {
  if (!canvas || !data) return null;

  const theme = getChartTheme(data.theme || 'dark');
  const { bounds, breakers, curves, overlapRegions = [] } = data;
  const ctx = canvas.getContext('2d');
  const dpr = layoutOptions.fixedWidth ? 2 : (window.devicePixelRatio || 1);
  const layout = measureSquareLogChart(canvas, bounds, layoutOptions);
  const {
    W, H, plotW, plotH, padLeft, decadesX, decadesY, iMin, iMax, tMin, tMax,
  } = layout;

  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const pad = {
    left: padLeft,
    top: layout.margin.top,
  };

  if (plotW <= 0 || plotH <= 0) return layout;

  const xScale = (I) => pad.left + ((Math.log10(I) - Math.log10(iMin)) / decadesX) * plotW;
  const yScale = (t) => {
    const clamped = Math.max(tMin, Math.min(tMax, t));
    return pad.top + plotH - ((Math.log10(clamped) - Math.log10(tMin)) / decadesY) * plotH;
  };

  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  drawGrid(ctx, pad, plotW, plotH, iMin, iMax, tMin, tMax, xScale, yScale, theme);

  overlapRegions.forEach((region) => {
    region.points.forEach((pt) => {
      if (!pt.tUp || !pt.tDown) return;
      const x = xScale(pt.I);
      const y1 = yScale(pt.tDown.max);
      const y2 = yScale(pt.tUp.min);
      if (!Number.isFinite(x) || !Number.isFinite(y1) || !Number.isFinite(y2)) return;
      ctx.fillStyle = theme.overlap;
      ctx.fillRect(x - 2, Math.min(y1, y2), 4, Math.abs(y2 - y1) || 4);
    });
  });

  breakers.forEach((b, idx) => {
    if (!b.enabled || !curves[idx]) return;
    const { upper, lower } = curves[idx];
    drawBand(ctx, upper, lower, xScale, yScale, b.color, theme.bandAlpha * 0.65);
    drawLine(ctx, upper, xScale, yScale, b.color, 2.5);
    drawLine(ctx, lower, xScale, yScale, b.color, 1.25, [5, 4]);
  });

  let ly = pad.top + 8;
  breakers.forEach((b) => {
    if (!b.enabled) return;
    ctx.fillStyle = b.color;
    ctx.fillRect(pad.left + 8, ly - 8, 14, 14);
    ctx.fillStyle = theme.legendText;
    ctx.font = '11px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${b.name} — ${b.In}A ${b.type}`, pad.left + 28, ly + 2);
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
  if (!upper || !lower || upper.length < 2 || lower.length < 2) return;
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
  const layout = drawChart(
    canvas,
    { ...data, theme: 'light' },
    { fixedWidth: 900 },
  );
  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: layout?.W || 900,
    height: layout?.H || 1050,
  };
}

window.BDChart = {
  drawChart,
  canvasToDataUrl,
  renderChartForPdf,
  setChartSizeScale,
  adjustChartSizeScale,
  getChartSizeScale,
  CHART_SIZE_STEP,
};
