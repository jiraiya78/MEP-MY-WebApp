/**
 * BOMBA / MS 1489 hose reel tank sizing rules (Malaysia).
 * @see MS 1489 — hose reel installations
 */

export const BOMBA_STANDARDS = {
  ms1489: {
    id: 'ms1489',
    label: 'MS 1489 (2,250 / 1,125 L)',
    firstReelL: 2250,
    additionalReelL: 1125,
    maxTankL: 9000,
    note: 'Malaysian Standard MS 1489 — 2,250 L first reel, 1,125 L per additional, max 9,000 L.',
  },
  project: {
    id: 'project',
    label: 'Common project spec (2,275 / 1,137.5 L)',
    firstReelL: 2275,
    additionalReelL: 1137.5,
    maxTankL: 9100,
    note: 'Widely used project specification — 2,275 L first reel, 1,137.5 L per additional, max 9,100 L.',
  },
};

/** Other BOMBA / MS 1489 design references (informational). */
export const BOMBA_NOTES = [
  'Tank shall be automatically supplied from town main via ball valve — minimum 50 mm diameter.',
  'Refill flow rate: minimum 150 L/min (typical design reference).',
  'With 4 hose reels operating simultaneously: pump shall deliver 120 L/min at ≥ 2 bar.',
  'Maximum hose reel spacing: 50 m (coverage per MS 1489-1 / BOMBA FAQ).',
  'Each outlet: minimum 30 L/min within 6 m of protected space.',
  'Dual pump arrangement often required — duty + standby (generator-backed).',
];

/**
 * Required tank capacity (litres) for n hose reels.
 * @param {number} reelCount
 * @param {keyof typeof BOMBA_STANDARDS} standardId
 */
export function calcRequiredCapacity(reelCount, standardId = 'ms1489') {
  const std = BOMBA_STANDARDS[standardId] ?? BOMBA_STANDARDS.ms1489;
  const n = Math.max(1, Math.floor(Number(reelCount) || 1));

  const raw = std.firstReelL + (n - 1) * std.additionalReelL;
  const required = Math.min(raw, std.maxTankL);
  const capped = raw > std.maxTankL;

  return {
    reelCount: n,
    requiredLitres: required,
    rawLitres: raw,
    capped,
    maxTankL: std.maxTankL,
    standard: std,
    formula: n === 1
      ? `${std.firstReelL} L (first reel)`
      : `${std.firstReelL} + (${n} − 1) × ${std.additionalReelL} = ${raw} L${capped ? ` → capped at ${std.maxTankL} L` : ''}`,
  };
}

/**
 * Tank volume from modular steel panel layout.
 * @param {object} p
 * @param {number} p.panelsW - panel count along width
 * @param {number} p.panelsL - panel count along length
 * @param {number} p.panelsH - panel count along height
 * @param {number} p.moduleW - module width (m)
 * @param {number} p.moduleL - module length (m)
 * @param {number} p.moduleH - module height (m)
 * @param {number} p.freeboardM - water freeboard deducted from height (m)
 */
export function calcTankVolume(p) {
  const panelsW = Math.max(1, Number(p.panelsW) || 1);
  const panelsL = Math.max(1, Number(p.panelsL) || 1);
  const panelsH = Math.max(1, Number(p.panelsH) || 1);
  const moduleW = Math.max(0.1, Number(p.moduleW) || 1.2);
  const moduleL = Math.max(0.1, Number(p.moduleL) || 1.2);
  const moduleH = Math.max(0.1, Number(p.moduleH) || 1.2);
  const freeboardM = Math.max(0, Number(p.freeboardM) || 0);

  const internalW = panelsW * moduleW;
  const internalL = panelsL * moduleL;
  const internalH = panelsH * moduleH;
  const effectiveH = Math.max(0, internalH - freeboardM);

  const grossM3 = internalW * internalL * internalH;
  const effectiveM3 = internalW * internalL * effectiveH;

  const floorRoofPanels = panelsW * panelsL;
  const widthWallPanels = panelsW * panelsH;
  const lengthWallPanels = panelsL * panelsH;
  const totalPanels = 2 * (floorRoofPanels + widthWallPanels + lengthWallPanels);

  const panelAreaFloorRoof = moduleW * moduleL;
  const panelAreaWidthWall = moduleW * moduleH;
  const panelAreaLengthWall = moduleL * moduleH;
  const totalPanelAreaM2 =
    2 * floorRoofPanels * panelAreaFloorRoof +
    2 * widthWallPanels * panelAreaWidthWall +
    2 * lengthWallPanels * panelAreaLengthWall;

  return {
    panelsW,
    panelsL,
    panelsH,
    moduleW,
    moduleL,
    moduleH,
    internalW,
    internalL,
    internalH,
    effectiveH,
    freeboardM,
    grossLitres: Math.round(grossM3 * 1000),
    effectiveLitres: Math.round(effectiveM3 * 1000),
    footprintM2: internalW * internalL,
    totalPanels,
    totalPanelAreaM2,
    panelBreakdown: {
      floorRoof: floorRoofPanels * 2,
      widthWalls: widthWallPanels * 2,
      lengthWalls: lengthWallPanels * 2,
    },
  };
}

/**
 * Minimum height panels needed for required volume at given footprint.
 */
export function suggestMinHeightPanels(requiredL, panelsW, panelsL, moduleW, moduleL, moduleH, freeboardM = 0) {
  const footprint = panelsW * moduleW * panelsL * moduleL;
  if (footprint <= 0) return null;
  const requiredM3 = requiredL / 1000;
  const minEffectiveH = requiredM3 / footprint;
  const minInternalH = minEffectiveH + freeboardM;
  const minPanelsH = Math.ceil(minInternalH / moduleH);
  return { minPanelsH, minInternalH, minEffectiveH };
}
