/**
 * Cable thermal withstand (adiabatic) — BS 7671 Table 54.2
 * Damage boundary: t = (k × S / I)²
 */
(function () {
'use strict';

const CABLE_MATERIALS = [
  { id: 'xlpe-90', label: 'Cu XLPE 90°C (k=176)', k: 176 },
  { id: 'pvc-70', label: 'Cu PVC 70°C (k=143)', k: 143 },
  { id: 'xlpe-90-160', label: 'Cu XLPE 90°C / 160°C limit (k=133)', k: 133 },
];

const CABLE_SIZES = [
  1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630,
];

function getCableMaterial(id) {
  return CABLE_MATERIALS.find((m) => m.id === id) ?? CABLE_MATERIALS[0];
}

/** Thermal withstand time (s) at current I (A). */
function cableWithstandTimeS(I, cableMm2, k) {
  if (!I || !cableMm2 || !k) return 0;
  return ((k * cableMm2) / I) ** 2;
}

/** Generate cable damage boundary curve { I, t } points. */
function generateCableWithstandCurve(cableMm2, k, iMin, iMax, points = 120) {
  const curve = [];
  const logMin = Math.log10(iMin);
  const logMax = Math.log10(iMax);
  for (let i = 0; i <= points; i++) {
    const I = 10 ** (logMin + (logMax - logMin) * (i / points));
    const t = cableWithstandTimeS(I, cableMm2, k);
    if (t >= 0.001 && t <= 10000) curve.push({ I, t });
  }
  return curve;
}

/**
 * Check breaker clears before cable thermal limit.
 * Pass: breaker max trip time < cable withstand time at fault current.
 */
function checkCoordination(breaker, faultCurrentA, cableMm2, k) {
  const band = window.BDCurves.getTripBand(faultCurrentA, breaker);
  const tCable = cableWithstandTimeS(faultCurrentA, cableMm2, k);
  if (!band || !tCable) {
    return { ok: false, reason: 'invalid', tBreakerMin: null, tBreakerMax: null, tCable };
  }
  const ok = band.max < tCable;
  return {
    ok,
    tBreakerMin: band.min,
    tBreakerMax: band.max,
    tCable,
    margin: tCable - band.max,
    faultCurrentA,
  };
}

/** Sample curve overlap — fail where breaker max trip >= cable withstand. */
function findOverlapPoints(breaker, cableMm2, k, iMin, iMax, samples = 100) {
  const overlaps = [];
  const logMin = Math.log10(iMin);
  const logMax = Math.log10(iMax);
  for (let s = 0; s <= samples; s++) {
    const I = 10 ** (logMin + (logMax - logMin) * (s / samples));
    const band = window.BDCurves.getTripBand(I, breaker);
    if (!band) continue;
    const tCable = cableWithstandTimeS(I, cableMm2, k);
    if (band.max >= tCable) {
      overlaps.push({ I, tBreakerMax: band.max, tCable });
    }
  }
  return overlaps;
}

window.BCCable = {
  CABLE_MATERIALS,
  CABLE_SIZES,
  getCableMaterial,
  cableWithstandTimeS,
  generateCableWithstandCurve,
  checkCoordination,
  findOverlapPoints,
};

})();
