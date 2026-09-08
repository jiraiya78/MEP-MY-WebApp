/**
 * k-factors per BS 7671:2008 Tables 54.2 (insulated) and 54.6 (bare).
 * S (mm²) = I × √t / k
 */
(function () {
'use strict';

const SQRT3 = Math.sqrt(3);

/** BS 7671 reference tables for popup display */
const K_REFERENCE_TABLES = {
  insulated: {
    title: 'Table 54.2 — Insulated conductors not incorporated in cable trunking or conduit',
    note: '* Values for cables above 300 mm² cross-sectional area.',
    headers: ['Material', '70°C PVC', '90°C PVC', '90°C XLPE'],
    rows: [
      { material: 'Copper', cols: ['143 / 133*', '143 / 133*', '176'] },
      { material: 'Aluminium', cols: ['95 / 88*', '95 / 88*', '116'] },
      { material: 'Steel', cols: ['52', '52', '64'] },
    ],
  },
  bare: {
    title: 'Table 54.6 — Bare conductors',
    headers: ['Material', 'Visible & restricted area', 'Normal condition', 'Fire risk'],
    rows: [
      { material: 'Copper', cols: ['228', '159', '138'] },
      { material: 'Aluminium', cols: ['125', '105', '91'] },
      { material: 'Steel', cols: ['82', '58', '50'] },
    ],
  },
};

/**
 * @type {Array<{
 *   id: string,
 *   label: string,
 *   k: number,
 *   kAbove300?: number,
 *   kind: 'tape'|'busbar'|'cable',
 *   table: '54.2'|'54.6',
 * }>}
 */
const EARTHING_MATERIALS = [
  // Table 54.6 — bare (tape / busbar / bare earth)
  { id: 'cu-bare-restricted', label: 'Cu bare — visible & restricted area (T54.6)', k: 228, kind: 'busbar', table: '54.6' },
  { id: 'cu-bare-normal', label: 'Cu bare — normal condition (T54.6)', k: 159, kind: 'busbar', table: '54.6' },
  { id: 'cu-bare-fire', label: 'Cu bare — fire risk (T54.6)', k: 138, kind: 'busbar', table: '54.6' },
  { id: 'cu-tape-restricted', label: 'Cu tape — visible & restricted area (T54.6)', k: 228, kind: 'tape', table: '54.6' },
  { id: 'al-bare-restricted', label: 'Al bare — visible & restricted area (T54.6)', k: 125, kind: 'busbar', table: '54.6' },
  { id: 'al-bare-normal', label: 'Al bare — normal condition (T54.6)', k: 105, kind: 'busbar', table: '54.6' },
  { id: 'st-bare-restricted', label: 'Steel bare — visible & restricted area (T54.6)', k: 82, kind: 'busbar', table: '54.6' },
  { id: 'st-bare-normal', label: 'Steel bare — normal condition (T54.6)', k: 58, kind: 'busbar', table: '54.6' },
  // Table 54.2 — insulated cable
  { id: 'cu-pvc-70', label: 'Cu cable — 70°C PVC (T54.2)', k: 143, kAbove300: 133, kind: 'cable', table: '54.2' },
  { id: 'cu-pvc-90', label: 'Cu cable — 90°C PVC (T54.2)', k: 143, kAbove300: 133, kind: 'cable', table: '54.2' },
  { id: 'cu-xlpe-90', label: 'Cu cable — 90°C XLPE (T54.2)', k: 176, kind: 'cable', table: '54.2' },
  { id: 'al-pvc-70', label: 'Al cable — 70°C PVC (T54.2)', k: 95, kAbove300: 88, kind: 'cable', table: '54.2' },
  { id: 'al-pvc-90', label: 'Al cable — 90°C PVC (T54.2)', k: 95, kAbove300: 88, kind: 'cable', table: '54.2' },
  { id: 'al-xlpe-90', label: 'Al cable — 90°C XLPE (T54.2)', k: 116, kind: 'cable', table: '54.2' },
  { id: 'st-pvc-70', label: 'Steel cable — 70°C PVC (T54.2)', k: 52, kind: 'cable', table: '54.2' },
  { id: 'st-pvc-90', label: 'Steel cable — 90°C PVC (T54.2)', k: 52, kind: 'cable', table: '54.2' },
  { id: 'st-xlpe-90', label: 'Steel cable — 90°C XLPE (T54.2)', k: 64, kind: 'cable', table: '54.2' },
];

const BUSBAR_SIZES = [
  { label: '40 × 5 mm', w: 40, t: 5 },
  { label: '50 × 6 mm', w: 50, t: 6 },
  { label: '50 × 10 mm', w: 50, t: 10 },
  { label: '75 × 10 mm', w: 75, t: 10 },
  { label: '100 × 10 mm', w: 100, t: 10 },
  { label: '100 × 12 mm', w: 100, t: 12 },
  { label: '150 × 12 mm', w: 150, t: 12 },
  { label: '200 × 12 mm', w: 200, t: 12 },
  { label: '250 × 12 mm', w: 250, t: 12 },
];

/** Standard copper earth tape — 25 mm width, 3 or 6 mm thick. */
const CU_TAPE_SIZES = [
  { id: '25x3', label: '25 × 3 mm', w: 25, t: 3 },
  { id: '25x6', label: '25 × 6 mm', w: 25, t: 6 },
];

const TAPE_SET_COUNTS = [1, 2, 3];

const CABLE_SIZES_MM2 = [
  1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630,
];

const CABLE_K_THRESHOLD_MM2 = 300;

function getMaterial(id) {
  return EARTHING_MATERIALS.find((m) => m.id === id) ?? EARTHING_MATERIALS[0];
}

/** Effective k — applies T54.2 reduced value for cables above 300 mm². */
function getEffectiveK(material, crossSectionMm2) {
  if (!material) return 0;
  if (material.kAbove300 && crossSectionMm2 > CABLE_K_THRESHOLD_MM2) {
    return material.kAbove300;
  }
  return material.k;
}

function busbarArea(size) {
  return size.w * size.t;
}

function transformerFaultCurrentA(kva, voltageV, impedancePct) {
  if (!kva || !voltageV || !impedancePct) return 0;
  const inA = (kva * 1000) / (SQRT3 * voltageV);
  return inA * (100 / impedancePct);
}

function generatorFaultCurrentA(kva, voltageV, xdSubtransientPct) {
  if (!kva || !voltageV || !xdSubtransientPct) return 0;
  const inA = (kva * 1000) / (SQRT3 * voltageV);
  return inA * (100 / xdSubtransientPct);
}

function minCrossSectionMm2(faultCurrentA, timeS, k) {
  if (!faultCurrentA || !timeS || !k) return 0;
  return (faultCurrentA * Math.sqrt(timeS)) / k;
}

function withstandTimeS(faultCurrentA, crossSectionMm2, k) {
  if (!faultCurrentA || !crossSectionMm2 || !k) return 0;
  return ((crossSectionMm2 * k) / faultCurrentA) ** 2;
}

function tapeArea(tape, sets) {
  return tape.w * tape.t * sets;
}

function parseTapeSelection(value) {
  if (!value || !value.includes(':')) return null;
  const [tapeId, setsStr] = value.split(':');
  const tape = CU_TAPE_SIZES.find((t) => t.id === tapeId);
  const sets = parseInt(setsStr, 10);
  if (!tape || !sets) return null;
  return { tape, sets, totalArea: tapeArea(tape, sets) };
}

function formatTapeSelection(tape, sets) {
  const area = tapeArea(tape, sets);
  const setWord = sets === 1 ? 'set' : 'sets';
  return `${tape.label} × ${sets} ${setWord} (${area} mm²)`;
}

/** Smallest standard tape + set count meeting required area. */
function suggestTape(requiredMm2) {
  if (!requiredMm2 || requiredMm2 <= 0) return null;
  let best = null;
  CU_TAPE_SIZES.forEach((tape) => {
    TAPE_SET_COUNTS.forEach((sets) => {
      const total = tapeArea(tape, sets);
      if (total >= requiredMm2) {
        if (!best || total < best.totalArea || (total === best.totalArea && sets < best.sets)) {
          best = { tape, sets, totalArea: total, value: `${tape.id}:${sets}` };
        }
      }
    });
  });
  return best;
}

function suggestBusbar(requiredMm2) {
  const sorted = [...BUSBAR_SIZES].sort((a, b) => busbarArea(a) - busbarArea(b));
  return sorted.find((s) => busbarArea(s) >= requiredMm2) ?? null;
}

function suggestCable(requiredMm2) {
  return CABLE_SIZES_MM2.find((s) => s >= requiredMm2) ?? null;
}

function formatKa(amps) {
  if (!amps || !Number.isFinite(amps)) return '—';
  if (amps >= 1000) return `${(amps / 1000).toFixed(2)} kA`;
  return `${amps.toFixed(0)} A`;
}

function formatMm2(v) {
  if (!v || !Number.isFinite(v)) return '—';
  return `${v.toFixed(1)} mm²`;
}

window.LVEarthing = {
  SQRT3,
  K_REFERENCE_TABLES,
  EARTHING_MATERIALS,
  BUSBAR_SIZES,
  CU_TAPE_SIZES,
  TAPE_SET_COUNTS,
  CABLE_SIZES_MM2,
  CABLE_K_THRESHOLD_MM2,
  getMaterial,
  getEffectiveK,
  busbarArea,
  tapeArea,
  parseTapeSelection,
  formatTapeSelection,
  transformerFaultCurrentA,
  generatorFaultCurrentA,
  minCrossSectionMm2,
  withstandTimeS,
  suggestBusbar,
  suggestTape,
  suggestCable,
  formatKa,
  formatMm2,
};

})();
