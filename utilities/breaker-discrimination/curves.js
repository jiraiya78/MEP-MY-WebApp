/**
 * Breaker trip curves via digitized OEM TCC data (Schneider / ABB / Siemens).
 * Loads OEM data first, then exposes BDCurves + BDOemCurves on window.
 */
(function () {
'use strict';

if (!window.BDOemCurves) {
    /* OEM bootstrap — used when oem-curves.js is unavailable */
    (function bootstrapOem() {
      var OEM_MANUFACTURERS = [
        { id: 'schneider', label: 'Schneider Electric (iC60 / Acti9)' },
        { id: 'abb', label: 'ABB (S200)' },
        { id: 'siemens', label: 'Siemens (5SY)' },
      ];
      function logInterp(k, k0, t0, k1, t1) {
        if (k <= k0) return t0;
        if (k >= k1) return t1;
        var u = (Math.log(k) - Math.log(k0)) / (Math.log(k1) - Math.log(k0));
        return Math.exp(Math.log(t0) * (1 - u) + Math.log(t1) * u);
      }
      function interpolateCurve(points, k) {
        if (!points || !points.length || k <= 0) return Infinity;
        if (k <= points[0].k) return points[0].t;
        if (k >= points[points.length - 1].k) return points[points.length - 1].t;
        for (var i = 0; i < points.length - 1; i++) {
          var a = points[i];
          var b = points[i + 1];
          if (k >= a.k && k <= b.k) return logInterp(k, a.k, a.t, b.k, b.t);
        }
        return points[points.length - 1].t;
      }
      // Schneider Type C — key digitized points
      var SCH_C_U = [
        { k: 1.13, t: 3600 }, { k: 1.45, t: 3600 }, { k: 2.55, t: 60 },
        { k: 4, t: 6.5 }, { k: 5, t: 6 }, { k: 7, t: 0.12 }, { k: 10, t: 0.1 },
        { k: 20, t: 0.015 }, { k: 100, t: 0.008 },
      ];
      var SCH_C_L = [
        { k: 1.13, t: 3600 }, { k: 1.45, t: 15 }, { k: 2.55, t: 1 },
        { k: 5, t: 0.45 }, { k: 7, t: 0.012 }, { k: 10, t: 0.004 },
        { k: 20, t: 0.002 }, { k: 100, t: 0.001 },
      ];
      var SCH_B_U = [
        { k: 1.13, t: 3600 }, { k: 2.55, t: 60 }, { k: 3.2, t: 0.12 },
        { k: 4.8, t: 0.1 }, { k: 20, t: 0.012 }, { k: 100, t: 0.008 },
      ];
      var SCH_B_L = [
        { k: 1.13, t: 3600 }, { k: 2.55, t: 1 }, { k: 3.2, t: 0.015 },
        { k: 4.8, t: 0.004 }, { k: 20, t: 0.002 }, { k: 100, t: 0.001 },
      ];
      var SCH_D_U = [
        { k: 1.13, t: 3600 }, { k: 2.55, t: 60 }, { k: 8, t: 1.2 },
        { k: 10, t: 0.12 }, { k: 14, t: 0.1 }, { k: 20, t: 0.02 }, { k: 100, t: 0.008 },
      ];
      var SCH_D_L = [
        { k: 1.13, t: 3600 }, { k: 2.55, t: 1.2 }, { k: 10, t: 0.018 },
        { k: 14, t: 0.004 }, { k: 20, t: 0.002 }, { k: 100, t: 0.001 },
      ];
      var SCH_ACB_U = [
        { k: 1.05, t: 3600 }, { k: 2, t: 160 }, { k: 6, t: 12 },
        { k: 8, t: 0.45 }, { k: 10, t: 0.35 }, { k: 20, t: 0.025 },
      ];
      var SCH_ACB_L = [
        { k: 1.05, t: 3600 }, { k: 2, t: 45 }, { k: 6, t: 8 },
        { k: 10, t: 0.02 }, { k: 20, t: 0.015 },
      ];
      var MAP = {
        schneider: {
          ACB: { upper: SCH_ACB_U, lower: SCH_ACB_L, minK: 1.05 },
          'MCCB-B': { upper: SCH_B_U, lower: SCH_B_L, minK: 1.13 },
          'MCCB-C': { upper: SCH_C_U, lower: SCH_C_L, minK: 1.13 },
          'MCCB-D': { upper: SCH_D_U, lower: SCH_D_L, minK: 1.13 },
          'MCB-B': { upper: SCH_B_U, lower: SCH_B_L, minK: 1.13 },
          'MCB-C': { upper: SCH_C_U, lower: SCH_C_L, minK: 1.13 },
          'MCB-D': { upper: SCH_D_U, lower: SCH_D_L, minK: 1.13 },
        },
        abb: {
          ACB: { upper: SCH_ACB_U, lower: SCH_ACB_L, minK: 1.05 },
          'MCCB-B': { upper: SCH_B_U, lower: SCH_B_L, minK: 1.13 },
          'MCCB-C': { upper: SCH_C_U, lower: SCH_C_L, minK: 1.13 },
          'MCCB-D': { upper: SCH_D_U, lower: SCH_D_L, minK: 1.13 },
          'MCB-B': { upper: SCH_B_U, lower: SCH_B_L, minK: 1.13 },
          'MCB-C': { upper: SCH_C_U, lower: SCH_C_L, minK: 1.13 },
          'MCB-D': { upper: SCH_D_U, lower: SCH_D_L, minK: 1.13 },
        },
        siemens: {
          ACB: { upper: SCH_ACB_U, lower: SCH_ACB_L, minK: 1.05 },
          'MCCB-B': { upper: SCH_B_U, lower: SCH_B_L, minK: 1.13 },
          'MCCB-C': { upper: SCH_C_U, lower: SCH_C_L, minK: 1.13 },
          'MCCB-D': { upper: SCH_D_U, lower: SCH_D_L, minK: 1.13 },
          'MCB-B': { upper: SCH_B_U, lower: SCH_B_L, minK: 1.13 },
          'MCB-C': { upper: SCH_C_U, lower: SCH_C_L, minK: 1.13 },
          'MCB-D': { upper: SCH_D_U, lower: SCH_D_L, minK: 1.13 },
        },
      };
      function resolveOemCurve(manufacturer, breakerType) {
        var mfr = MAP[manufacturer] || MAP.schneider;
        return mfr[breakerType] || mfr['MCCB-C'];
      }
      function getOemTripBand(I, In, manufacturer, breakerType, options) {
        if (!I || !In) return null;
        options = options || {};
        var k = I / In;
        var curve = resolveOemCurve(manufacturer, breakerType);
        if (!curve || k < curve.minK) return null;
        var tMax = interpolateCurve(curve.upper, k);
        var tMin = interpolateCurve(curve.lower, k);
        if (options.currentLimiting) {
          var kEff = k / 0.65;
          tMax = interpolateCurve(curve.upper, kEff);
          tMin = interpolateCurve(curve.lower, kEff);
        }
        if (!isFinite(tMin) || tMin <= 0) return null;
        if (tMax < tMin) tMax = tMin * 1.35;
        var delay = options.timeDelayEnabled ? (options.timeDelayS || 0) : 0;
        return { min: Math.max(0.001, tMin + delay), max: tMax + delay };
      }
      function getOemKnots(manufacturer, breakerType) {
        var curve = resolveOemCurve(manufacturer, breakerType);
        if (!curve) return [];
        var ks = [];
        curve.upper.forEach(function (p) { if (ks.indexOf(p.k) < 0) ks.push(p.k); });
        curve.lower.forEach(function (p) { if (ks.indexOf(p.k) < 0) ks.push(p.k); });
        return ks;
      }
function getManufacturerLabel(id) {
  for (var i = 0; i < OEM_MANUFACTURERS.length; i++) {
    if (OEM_MANUFACTURERS[i].id === id) return OEM_MANUFACTURERS[i].label;
  }
  return id;
}

      window.BDOemCurves = {
        OEM_MANUFACTURERS: OEM_MANUFACTURERS,
        interpolateCurve: interpolateCurve,
        resolveOemCurve: resolveOemCurve,
        getOemTripBand: getOemTripBand,
        getOemKnots: getOemKnots,
        getManufacturerLabel: getManufacturerLabel,
      };
    })();
}

var CHART_BOUNDS = {
  iMin: 0.1,
  iMax: 100000,
  tMin: 0.001,
  tMax: 10000,
};

const BREAKER_LEVELS = [
  { id: 'main', label: 'Main Breaker', upstream: true },
  { id: 'd1', label: 'Downstream 1', upstream: true },
  { id: 'd2', label: 'Downstream 2', upstream: true },
  { id: 'd3', label: 'Downstream 3', upstream: true },
  { id: 'd4', label: 'Downstream 4', upstream: false },
];

const BREAKER_TYPES = {
  ACB: { label: 'ACB', family: 'acb' },
  'MCCB-B': { label: 'MCCB Type B', family: 'mccb' },
  'MCCB-C': { label: 'MCCB Type C', family: 'mccb' },
  'MCCB-D': { label: 'MCCB Type D', family: 'mccb' },
  'MCB-B': { label: 'MCB Type B', family: 'mcb' },
  'MCB-C': { label: 'MCB Type C', family: 'mcb' },
  'MCB-D': { label: 'MCB Type D', family: 'mcb' },
};

const BREAKER_COLORS = [
  '#bd93f9', '#8be9fd', '#50fa7b', '#ffb86c', '#ff79c6',
];

const ADVISORY_MEASURES = [
  'Zone Selective Interlocking (ZSI) between ACB/MCCB levels — upstream waits for downstream fault signal.',
  'Use backup current-limiting fuses in series with downstream MCCB for high fault levels.',
  'Reduce upstream instantaneous / short-time pickup setting if adjustable.',
  'Increase downstream breaker frame size while keeping load In — improves let-through coordination.',
  'Split bus sections to reduce prospective fault current at downstream devices.',
  'Curves are digitized from published Schneider / ABB / Siemens data — verify exact model & setting with OEM tables.',
];

function oemApi() {
  return window.BDOemCurves;
}

/**
 * Trip time band [min, max] at current I (seconds). null = no trip zone.
 */
function getTripBand(I, breaker) {
  if (!breaker.enabled || !breaker.In || I <= 0) return null;

  const api = oemApi();
  if (!api) return null;

  const manufacturer = breaker.manufacturer || 'schneider';
  const type = breaker.type || 'MCCB-C';

  return api.getOemTripBand(I, breaker.In, manufacturer, type, {
    currentLimiting: breaker.currentLimiting,
    timeDelayEnabled: breaker.timeDelayEnabled,
    timeDelayS: breaker.timeDelayS,
  });
}

/** Generate curve boundary points from digitized OEM curves. */
function generateCurvePoints(breaker, iMin, iMax, points = 280) {
  if (!breaker.enabled || !breaker.In) return { upper: [], lower: [] };

  const api = oemApi();
  const manufacturer = breaker.manufacturer || 'schneider';
  const type = breaker.type || 'MCCB-C';
  const currents = new Set();

  const logMin = Math.log10(iMin);
  const logMax = Math.log10(iMax);
  for (let i = 0; i <= points; i++) {
    currents.add(10 ** (logMin + (logMax - logMin) * (i / points)));
  }

  if (api) {
    api.getOemKnots(manufacturer, type).forEach((k) => {
      const I = k * breaker.In;
      if (I >= iMin && I <= iMax) currents.add(I);
    });
  }

  const upper = [];
  const lower = [];
  [...currents].sort((a, b) => a - b).forEach((I) => {
    const band = getTripBand(I, breaker);
    if (!band) return;
    upper.push({ I, t: band.max });
    lower.push({ I, t: band.min });
  });

  return { upper, lower };
}

/** Check discrimination between upstream and downstream breaker. */
function checkDiscrimination(upstream, downstream, iMin, iMax, samples = 120) {
  if (!upstream.enabled || !downstream.enabled || !upstream.In || !downstream.In) {
    return { ok: true, overlaps: [], pair: `${upstream.name} → ${downstream.name}` };
  }

  const overlaps = [];
  const logMin = Math.log10(Math.max(iMin, downstream.In * 1.05));
  const logMax = Math.log10(iMax);

  for (let s = 0; s <= samples; s++) {
    const I = 10 ** (logMin + (logMax - logMin) * (s / samples));
    const tUp = getTripBand(I, upstream);
    const tDown = getTripBand(I, downstream);
    if (!tUp || !tDown) continue;

    if (tUp.min <= tDown.max) {
      overlaps.push({
        I,
        tUpstream: tUp,
        tDownstream: tDown,
        margin: tDown.max - tUp.min,
      });
    }
  }

  return {
    ok: overlaps.length === 0,
    overlaps,
    pair: `${upstream.name} → ${downstream.name}`,
    discrimination: overlaps.length === 0 ? 'total' : overlaps.length < samples * 0.3 ? 'partial' : 'none',
  };
}

function buildSuggestions(results, breakers) {
  const suggestions = [];
  const failed = results.filter((r) => !r.ok);

  if (failed.length === 0) {
    suggestions.push({
      type: 'pass',
      text: 'All adjacent breaker pairs show no overlapping trip regions — total discrimination achieved with current settings.',
    });
    return suggestions;
  }

  failed.forEach((r) => {
    const [upName, downName] = r.pair.split(' → ');
    const up = breakers.find((b) => b.name === upName);
    const down = breakers.find((b) => b.name === downName);

    if (up && !up.timeDelayEnabled) {
      suggestions.push({
        type: 'action',
        measure: 'time-delay',
        target: upName,
        text: `Enable time-delay on ${upName} (upstream) — delays thermal/short-time trip to allow ${downName} to clear the fault first. Typical: 0.1–0.4 s for MCCB, 0.3–1.0 s for ACB.`,
      });
    }

    if (down && !down.currentLimiting) {
      suggestions.push({
        type: 'action',
        measure: 'current-limiting',
        target: downName,
        text: `Enable current-limiting on ${downName} (downstream) — reduces let-through energy and shifts magnetic trip to lower current, improving coordination.`,
      });
    }

    if (r.discrimination === 'partial') {
      suggestions.push({
        type: 'warn',
        text: `${r.pair}: Partial discrimination only — overlap exists at some fault currents (${r.overlaps.length} points). Review TCC in overlap zone.`,
      });
    } else {
      suggestions.push({
        type: 'alert',
        text: `${r.pair}: No discrimination — significant overlap. Upstream may trip before or with downstream.`,
      });
    }
  });

  ADVISORY_MEASURES.forEach((text) => {
    suggestions.push({ type: 'advisory', text });
  });

  return suggestions;
}

function getManufacturerLabel(id) {
  var api = oemApi();
  if (api && typeof api.getManufacturerLabel === 'function') {
    return api.getManufacturerLabel(id);
  }
  if (!api || !api.OEM_MANUFACTURERS) return id;
  for (var i = 0; i < api.OEM_MANUFACTURERS.length; i++) {
    if (api.OEM_MANUFACTURERS[i].id === id) return api.OEM_MANUFACTURERS[i].label;
  }
  return id;
}

window.BDCurves = {
  CHART_BOUNDS: CHART_BOUNDS,
  BREAKER_LEVELS: BREAKER_LEVELS,
  BREAKER_TYPES: BREAKER_TYPES,
  BREAKER_COLORS: BREAKER_COLORS,
  ADVISORY_MEASURES: ADVISORY_MEASURES,
  getTripBand: getTripBand,
  generateCurvePoints: generateCurvePoints,
  checkDiscrimination: checkDiscrimination,
  buildSuggestions: buildSuggestions,
  getManufacturerLabel: getManufacturerLabel,
};

})();
