/**
 * Digitized OEM time-current curves (k = I/In, t in seconds).
 * Sources: Schneider iC60 Acti9 technical data (CA909006 / installation guide),
 * ABB S200 catalogue (IEC 60898-1), Siemens 5SY / Sentron (IEC 60898-1).
 * Points are read from published log-log charts and conformance tables — verify for final design.
 */
(function () {
'use strict';

const OEM_MANUFACTURERS = [
  { id: 'schneider', label: 'Schneider Electric (iC60 / Acti9)' },
  { id: 'abb', label: 'ABB (S200)' },
  { id: 'siemens', label: 'Siemens (5SY)' },
];

/** @typedef {{ k: number, t: number }} OemPoint */

function logInterp(k, k0, t0, k1, t1) {
  if (k <= k0) return t0;
  if (k >= k1) return t1;
  const u = (Math.log(k) - Math.log(k0)) / (Math.log(k1) - Math.log(k0));
  return Math.exp(Math.log(t0) * (1 - u) + Math.log(t1) * u);
}

function interpolateCurve(points, k) {
  if (!points || !points.length || k <= 0) return Infinity;
  if (k <= points[0].k) return points[0].t;
  if (k >= points[points.length - 1].k) return points[points.length - 1].t;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (k >= a.k && k <= b.k) return logInterp(k, a.k, a.t, b.k, b.t);
  }
  return points[points.length - 1].t;
}

/**
 * Schneider iC60 — Type C, 6–63 A (30 °C ref.).
 * Anchors: 3600 s @ 1.45In, 60 s @ 2.55In (upper), 1 s @ 2.55In (nominal),
 * 0.45–6 s @ 5In (20 A example), magnetic 7–10In, <10 ms above 10In.
 */
const SCHNEIDER_IC60_C_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.0, t: 180 },
  { k: 2.55, t: 60 },
  { k: 3.0, t: 22 },
  { k: 4.0, t: 6.5 },
  { k: 5.0, t: 6.0 },
  { k: 7.0, t: 0.12 },
  { k: 8.0, t: 0.08 },
  { k: 10.0, t: 0.10 },
  { k: 14.0, t: 0.02 },
  { k: 20.0, t: 0.015 },
  { k: 50.0, t: 0.01 },
  { k: 100.0, t: 0.008 },
];

const SCHNEIDER_IC60_C_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 15 },
  { k: 2.0, t: 2.8 },
  { k: 2.55, t: 1.0 },
  { k: 3.0, t: 0.55 },
  { k: 4.0, t: 0.18 },
  { k: 5.0, t: 0.45 },
  { k: 7.0, t: 0.012 },
  { k: 8.0, t: 0.009 },
  { k: 10.0, t: 0.004 },
  { k: 14.0, t: 0.003 },
  { k: 20.0, t: 0.002 },
  { k: 50.0, t: 0.0015 },
  { k: 100.0, t: 0.001 },
];

/** Schneider Type B — magnetic 3.2–4.8 × In */
const SCHNEIDER_IC60_B_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.55, t: 60 },
  { k: 3.0, t: 18 },
  { k: 3.2, t: 0.12 },
  { k: 4.0, t: 0.08 },
  { k: 4.8, t: 0.10 },
  { k: 10.0, t: 0.02 },
  { k: 20.0, t: 0.012 },
  { k: 100.0, t: 0.008 },
];

const SCHNEIDER_IC60_B_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 18 },
  { k: 2.55, t: 1.0 },
  { k: 3.0, t: 0.5 },
  { k: 3.2, t: 0.015 },
  { k: 4.0, t: 0.01 },
  { k: 4.8, t: 0.004 },
  { k: 10.0, t: 0.003 },
  { k: 20.0, t: 0.002 },
  { k: 100.0, t: 0.001 },
];

/** Schneider Type D — magnetic 10–14 × In */
const SCHNEIDER_IC60_D_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.55, t: 60 },
  { k: 5.0, t: 8 },
  { k: 8.0, t: 1.2 },
  { k: 10.0, t: 0.12 },
  { k: 12.0, t: 0.08 },
  { k: 14.0, t: 0.10 },
  { k: 20.0, t: 0.02 },
  { k: 100.0, t: 0.008 },
];

const SCHNEIDER_IC60_D_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 20 },
  { k: 2.55, t: 1.2 },
  { k: 5.0, t: 0.6 },
  { k: 8.0, t: 0.15 },
  { k: 10.0, t: 0.018 },
  { k: 12.0, t: 0.01 },
  { k: 14.0, t: 0.004 },
  { k: 20.0, t: 0.002 },
  { k: 100.0, t: 0.001 },
];

/** Schneider NSX / ComPact NSX TM-D style ACB/MCCB (digitized nominal band). */
const SCHNEIDER_NSX_ACB_UPPER = [
  { k: 1.05, t: 3600 },
  { k: 1.3, t: 900 },
  { k: 2.0, t: 160 },
  { k: 4.0, t: 35 },
  { k: 6.0, t: 12 },
  { k: 8.0, t: 0.45 },
  { k: 10.0, t: 0.35 },
  { k: 12.0, t: 0.04 },
  { k: 20.0, t: 0.025 },
  { k: 50.0, t: 0.02 },
];

const SCHNEIDER_NSX_ACB_LOWER = [
  { k: 1.05, t: 3600 },
  { k: 1.3, t: 220 },
  { k: 2.0, t: 45 },
  { k: 6.0, t: 8 },
  { k: 8.0, t: 0.12 },
  { k: 10.0, t: 0.02 },
  { k: 12.0, t: 0.018 },
  { k: 20.0, t: 0.015 },
  { k: 50.0, t: 0.015 },
];

/** ABB S200 — Type C (IEC 60898-1, 30 °C). */
const ABB_S200_C_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.55, t: 55 },
  { k: 3.5, t: 15 },
  { k: 5.0, t: 5.5 },
  { k: 7.0, t: 0.11 },
  { k: 10.0, t: 0.10 },
  { k: 20.0, t: 0.015 },
  { k: 100.0, t: 0.008 },
];

const ABB_S200_C_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 14 },
  { k: 2.55, t: 0.95 },
  { k: 3.5, t: 0.4 },
  { k: 5.0, t: 0.42 },
  { k: 7.0, t: 0.011 },
  { k: 10.0, t: 0.0035 },
  { k: 20.0, t: 0.002 },
  { k: 100.0, t: 0.001 },
];

const ABB_S200_B_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.55, t: 55 },
  { k: 3.0, t: 0.11 },
  { k: 5.0, t: 0.10 },
  { k: 20.0, t: 0.012 },
  { k: 100.0, t: 0.008 },
];

const ABB_S200_B_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 16 },
  { k: 2.55, t: 1.0 },
  { k: 3.0, t: 0.014 },
  { k: 5.0, t: 0.004 },
  { k: 20.0, t: 0.002 },
  { k: 100.0, t: 0.001 },
];

const ABB_S200_D_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.55, t: 55 },
  { k: 8.0, t: 1.0 },
  { k: 10.0, t: 0.12 },
  { k: 20.0, t: 0.10 },
  { k: 50.0, t: 0.02 },
  { k: 100.0, t: 0.008 },
];

const ABB_S200_D_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 18 },
  { k: 2.55, t: 1.1 },
  { k: 8.0, t: 0.14 },
  { k: 10.0, t: 0.016 },
  { k: 20.0, t: 0.003 },
  { k: 50.0, t: 0.002 },
  { k: 100.0, t: 0.001 },
];

const ABB_TMAX_ACB_UPPER = [
  { k: 1.05, t: 3600 },
  { k: 1.3, t: 850 },
  { k: 2.0, t: 150 },
  { k: 6.0, t: 11 },
  { k: 8.0, t: 0.42 },
  { k: 10.0, t: 0.032 },
  { k: 20.0, t: 0.022 },
];

const ABB_TMAX_ACB_LOWER = [
  { k: 1.05, t: 3600 },
  { k: 1.3, t: 200 },
  { k: 2.0, t: 42 },
  { k: 6.0, t: 7.5 },
  { k: 8.0, t: 0.11 },
  { k: 10.0, t: 0.018 },
  { k: 20.0, t: 0.015 },
];

/** Siemens 5SY — Type C (IEC 60898-1). */
const SIEMENS_5SY_C_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.55, t: 58 },
  { k: 3.2, t: 20 },
  { k: 5.0, t: 5.8 },
  { k: 7.5, t: 0.11 },
  { k: 10.0, t: 0.10 },
  { k: 20.0, t: 0.014 },
  { k: 100.0, t: 0.008 },
];

const SIEMENS_5SY_C_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 13 },
  { k: 2.55, t: 0.98 },
  { k: 3.2, t: 0.45 },
  { k: 5.0, t: 0.44 },
  { k: 7.5, t: 0.01 },
  { k: 10.0, t: 0.0038 },
  { k: 20.0, t: 0.002 },
  { k: 100.0, t: 0.001 },
];

const SIEMENS_5SY_B_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.55, t: 58 },
  { k: 3.2, t: 0.11 },
  { k: 5.0, t: 0.10 },
  { k: 20.0, t: 0.012 },
  { k: 100.0, t: 0.008 },
];

const SIEMENS_5SY_B_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 15 },
  { k: 2.55, t: 1.0 },
  { k: 3.2, t: 0.013 },
  { k: 5.0, t: 0.004 },
  { k: 20.0, t: 0.002 },
  { k: 100.0, t: 0.001 },
];

const SIEMENS_5SY_D_UPPER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 3600 },
  { k: 2.55, t: 58 },
  { k: 8.0, t: 1.1 },
  { k: 10.0, t: 0.12 },
  { k: 14.0, t: 0.10 },
  { k: 20.0, t: 0.02 },
  { k: 100.0, t: 0.008 },
];

const SIEMENS_5SY_D_LOWER = [
  { k: 1.13, t: 3600 },
  { k: 1.45, t: 17 },
  { k: 2.55, t: 1.05 },
  { k: 8.0, t: 0.13 },
  { k: 10.0, t: 0.015 },
  { k: 14.0, t: 0.004 },
  { k: 20.0, t: 0.002 },
  { k: 100.0, t: 0.001 },
];

const SIEMENS_3WL_ACB_UPPER = [
  { k: 1.05, t: 3600 },
  { k: 1.3, t: 880 },
  { k: 2.0, t: 155 },
  { k: 6.0, t: 11.5 },
  { k: 8.0, t: 0.44 },
  { k: 10.0, t: 0.034 },
  { k: 20.0, t: 0.024 },
];

const SIEMENS_3WL_ACB_LOWER = [
  { k: 1.05, t: 3600 },
  { k: 1.3, t: 210 },
  { k: 2.0, t: 44 },
  { k: 6.0, t: 7.8 },
  { k: 8.0, t: 0.115 },
  { k: 10.0, t: 0.019 },
  { k: 20.0, t: 0.016 },
];

const OEM_CURVE_MAP = {
  schneider: {
    ACB: { upper: SCHNEIDER_NSX_ACB_UPPER, lower: SCHNEIDER_NSX_ACB_LOWER, minK: 1.05 },
    'MCCB-B': { upper: SCHNEIDER_IC60_B_UPPER, lower: SCHNEIDER_IC60_B_LOWER, minK: 1.13 },
    'MCCB-C': { upper: SCHNEIDER_IC60_C_UPPER, lower: SCHNEIDER_IC60_C_LOWER, minK: 1.13 },
    'MCCB-D': { upper: SCHNEIDER_IC60_D_UPPER, lower: SCHNEIDER_IC60_D_LOWER, minK: 1.13 },
    'MCB-B': { upper: SCHNEIDER_IC60_B_UPPER, lower: SCHNEIDER_IC60_B_LOWER, minK: 1.13 },
    'MCB-C': { upper: SCHNEIDER_IC60_C_UPPER, lower: SCHNEIDER_IC60_C_LOWER, minK: 1.13 },
    'MCB-D': { upper: SCHNEIDER_IC60_D_UPPER, lower: SCHNEIDER_IC60_D_LOWER, minK: 1.13 },
  },
  abb: {
    ACB: { upper: ABB_TMAX_ACB_UPPER, lower: ABB_TMAX_ACB_LOWER, minK: 1.05 },
    'MCCB-B': { upper: ABB_S200_B_UPPER, lower: ABB_S200_B_LOWER, minK: 1.13 },
    'MCCB-C': { upper: ABB_S200_C_UPPER, lower: ABB_S200_C_LOWER, minK: 1.13 },
    'MCCB-D': { upper: ABB_S200_D_UPPER, lower: ABB_S200_D_LOWER, minK: 1.13 },
    'MCB-B': { upper: ABB_S200_B_UPPER, lower: ABB_S200_B_LOWER, minK: 1.13 },
    'MCB-C': { upper: ABB_S200_C_UPPER, lower: ABB_S200_C_LOWER, minK: 1.13 },
    'MCB-D': { upper: ABB_S200_D_UPPER, lower: ABB_S200_D_LOWER, minK: 1.13 },
  },
  siemens: {
    ACB: { upper: SIEMENS_3WL_ACB_UPPER, lower: SIEMENS_3WL_ACB_LOWER, minK: 1.05 },
    'MCCB-B': { upper: SIEMENS_5SY_B_UPPER, lower: SIEMENS_5SY_B_LOWER, minK: 1.13 },
    'MCCB-C': { upper: SIEMENS_5SY_C_UPPER, lower: SIEMENS_5SY_C_LOWER, minK: 1.13 },
    'MCCB-D': { upper: SIEMENS_5SY_D_UPPER, lower: SIEMENS_5SY_D_LOWER, minK: 1.13 },
    'MCB-B': { upper: SIEMENS_5SY_B_UPPER, lower: SIEMENS_5SY_B_LOWER, minK: 1.13 },
    'MCB-C': { upper: SIEMENS_5SY_C_UPPER, lower: SIEMENS_5SY_C_LOWER, minK: 1.13 },
    'MCB-D': { upper: SIEMENS_5SY_D_UPPER, lower: SIEMENS_5SY_D_LOWER, minK: 1.13 },
  },
};

function resolveOemCurve(manufacturer, breakerType) {
  const mfr = OEM_CURVE_MAP[manufacturer] || OEM_CURVE_MAP.schneider;
  return mfr[breakerType] || mfr['MCCB-C'];
}

function getOemTripBand(I, In, manufacturer, breakerType, options = {}) {
  if (!I || !In) return null;
  const k = I / In;
  const curve = resolveOemCurve(manufacturer, breakerType);
  if (!curve || k < curve.minK) return null;

  let tMax = interpolateCurve(curve.upper, k);
  let tMin = interpolateCurve(curve.lower, k);

  if (options.currentLimiting) {
    const magShift = 0.65;
    const kEff = k / magShift;
    tMax = interpolateCurve(curve.upper, kEff);
    tMin = interpolateCurve(curve.lower, kEff);
  }

  if (!isFinite(tMin) || tMin <= 0) return null;
  if (tMax < tMin) tMax = tMin * 1.35;

  const delay = options.timeDelayEnabled ? (options.timeDelayS || 0) : 0;
  tMin += delay;
  tMax += delay;

  return { min: Math.max(0.001, tMin), max: tMax };
}

function getOemKnots(manufacturer, breakerType) {
  const curve = resolveOemCurve(manufacturer, breakerType);
  if (!curve) return [];
  const ks = new Set();
  curve.upper.forEach((p) => ks.add(p.k));
  curve.lower.forEach((p) => ks.add(p.k));
  return [...ks];
}

function getManufacturerLabel(id) {
  const m = OEM_MANUFACTURERS.find((x) => x.id === id);
  return m ? m.label : id;
}

window.BDOemCurves = {
  OEM_MANUFACTURERS,
  interpolateCurve,
  resolveOemCurve,
  getOemTripBand,
  getOemKnots,
  getManufacturerLabel,
};

})();
