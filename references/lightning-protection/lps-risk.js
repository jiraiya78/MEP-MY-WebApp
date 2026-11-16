/**
 * MS IEC 62305-2:2010 — single-zone structure risk assessment (Clause 6.9.2).
 * Annex A: ND, NM, NL, NI; Annex B: PA, PB, PC, PM, PU, PV, PW, PZ; Annex C: loss factors.
 */

export const TOLERABLE_RISK = {
  r1: 1e-5,
  r2: 1e-3,
  r3: 1e-4,
};

/** Table B.2 — PB vs LPS class */
const PB_LPS = {
  none: 1,
  IV: 0.2,
  III: 0.1,
  II: 0.05,
  I: 0.02,
};

/** Table B.3 — PSPD (coordinated SPD) vs LPL */
const PSPD_LPL = {
  none: 1,
  IV: 0.05,
  III: 0.05,
  II: 0.02,
  I: 0.01,
};

const LL_DEFAULT_M = 1000;
const LINE_AL_PER_M = 40;
const LINE_AI_PER_M = 4000;
const NEAR_AM_D = 500;

/** Table B.1 / B.6 — no extra touch-voltage measures */
const PTA_DEFAULT = 1;
const PTU_DEFAULT = 1;

/** Table B.7 — PEB vs LPL (entrance SPD / equipotential bonding) */
const PEB_LPL = {
  none: 1,
  IV: 0.05,
  III: 0.05,
  II: 0.02,
  I: 0.01,
};

/** Table B.9 — PLI for power lines vs equipment impulse withstand voltage UW (kV) */
const PLI_POWER_KV = {
  1: 1,
  1.5: 0.6,
  2.5: 0.16,
  4: 0.1,
  6: 0.1,
};

/** Default UW (kV) for internal systems when not specified — Table B.8 / B.9 */
const DEFAULT_UW_KV = 2.5;

/** Table B.8 — unshielded aerial/buried, shield not bonded (PLD = 1 for all UW columns) */
const PLD_UNSHIELDED = 1;

export const FIELD_DEFAULTS = {
  length: 20,
  width: 15,
  height: 10,
  towerHeight: 0,
  ng: 8,
  danger: 'none',
  occupation: 'other',
  electricalLine: 'none',
  surrounding: 'isolated',
  fireRisk: 'low_concrete',
  service: 'none',
  spd: 'none',
  protectionLevel: 'none',
};

export const FIELD_OPTIONS = {
  danger: [
    { value: 'none', label: 'No special hazard', hz: 1 },
    { value: 'low_panic', label: 'Low panic (< 3 floors, < 100 people)', hz: 2 },
    { value: 'evacuation', label: 'Difficult evacuation / immobilised people', hz: 5 },
    { value: 'average_panic', label: 'Average panic (100–1000 people)', hz: 5 },
    { value: 'high_panic', label: 'High panic (> 1000 people)', hz: 10 },
    { value: 'environment', label: 'Hazard to surroundings / environment', hz: 20 },
    { value: 'contamination', label: 'Contamination of surroundings', hz: 50 },
  ],
  occupation: [
    {
      value: 'hospital_hotel_public',
      label: 'Hospital, hotel, school, civic building',
      lf1: 0.1,
      lo1: 0.001,
      lf3: 0,
    },
    {
      value: 'industrial_commercial',
      label: 'Industrial, commercial',
      lf1: 0.05,
      lo1: 0,
      lf3: 0,
    },
    {
      value: 'entertainment_cultural',
      label: 'Public entertainment, church, museum',
      lf1: 0.02,
      lo1: 0,
      lf3: 0.1,
    },
    { value: 'other', label: 'Other', lf1: 0.01, lo1: 0, lf3: 0 },
    {
      value: 'explosion_risk',
      label: 'Risk of explosion',
      lf1: 0.1,
      lo1: 0.1,
      lf3: 0,
    },
  ],
  electricalLine: [
    { value: 'none', label: 'No external power / telecom line', ci: 0, ce: 0, cld: 0, cli: 0 },
    { value: 'aerial_lv', label: 'Overhead line (aerial)', ci: 1, ce: 1, cld: 1, cli: 1 },
    { value: 'aerial_mv', label: 'Overhead line with HV/LV transformer', ci: 1, ce: 1, cld: 1, cli: 1 },
    { value: 'buried', label: 'Buried line', ci: 0.5, ce: 1, cld: 1, cli: 1 },
  ],
  surrounding: [
    { value: 'same_height', label: 'Among same or taller buildings / trees (Cd = 0.25)', cd: 0.25, ce: 0 },
    { value: 'smaller', label: 'Surrounded by lower structures (Cd = 0.5)', cd: 0.5, ce: 0.5 },
    { value: 'isolated', label: 'Isolated — no objects in vicinity (Cd = 1.0)', cd: 1, ce: 1 },
    { value: 'hilltop', label: 'Hilltop / knoll (Cd = 2.0)', cd: 2, ce: 1 },
  ],
  fireRisk: [
    { value: 'high', label: 'High fire or mechanical risk', rf: 0.1 },
    { value: 'ordinary', label: 'Ordinary combustible construction', rf: 0.01 },
    { value: 'low_concrete', label: 'Low risk — reinforced concrete', rf: 0.001 },
    { value: 'none_metal', label: 'Negligible — all-metal structure', rf: 0 },
  ],
  service: [
    { value: 'none', label: 'No essential public service', lf2: 0, lo2: 0 },
    { value: 'gas_water', label: 'Gas or water supply', lf2: 0.1, lo2: 0.01 },
    { value: 'utility', label: 'Power, telecom, radio/TV, railway', lf2: 0.01, lo2: 0.001 },
  ],
  spd: [
    { value: 'none', label: 'No coordinated SPD system', coordinated: false },
    { value: 'bonding', label: 'SPDs at service entrances (equipotential bonding)', coordinated: true },
    { value: 'full', label: 'Coordinated SPD set (IEC 62305-4)', coordinated: true },
  ],
  protectionLevel: [
    { value: 'none', label: 'No LPS installed' },
    { value: 'IV', label: 'LPS Class IV / LPL IV' },
    { value: 'III', label: 'LPS Class III / LPL III' },
    { value: 'II', label: 'LPS Class II / LPL II' },
    { value: 'I', label: 'LPS Class I / LPL I' },
  ],
};

/** Table C.3 — typical concrete floor */
const RT = 0.01;
/** Table C.2 — LT */
const LT = 0.01;
/** Table C.4 — no automatic fire fighting */
const RP = 1;
/** Table B.5 — unshielded internal wiring (KS3 path); PMS = (KS1×KS2×KS3×KS4)² with defaults */
const PMS = 1;
const CT = 1;

/**
 * Annex A.2.1 — rectangular structure (Eq. A.2).
 * @param {number} L
 * @param {number} W
 * @param {number} H
 */
export function collectionAreaAD(L, W, H) {
  const l = Math.max(0, L);
  const w = Math.max(0, W);
  const h = Math.max(0, H);
  return l * w + 2 * (3 * h) * (l + w) + Math.PI * (3 * h) ** 2;
}

/**
 * Annex A.2.1.2 / A.3 — protrusion (Eq. A.3).
 * @param {number} Hp
 */
export function collectionAreaProtrusion(Hp) {
  const hp = Math.max(0, Hp);
  if (hp <= 0) return 0;
  return Math.PI * (3 * hp) ** 2;
}

/**
 * Annex A.3 — flashes near structure (Eq. A.7).
 * @param {number} L
 * @param {number} W
 */
export function collectionAreaAM(L, W) {
  const l = Math.max(0, L);
  const w = Math.max(0, W);
  return 2 * NEAR_AM_D * (l + w) + Math.PI * NEAR_AM_D ** 2;
}

export function pickOption(group, value) {
  const list = FIELD_OPTIONS[group];
  const found = list.find((o) => o.value === value);
  return found || list[0];
}

export function labelFor(group, value) {
  return pickOption(group, value).label;
}

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function resolveLplForSpd(spdOpt, protectionLevel) {
  if (!spdOpt.coordinated) return 'none';
  return protectionLevel === 'none' ? 'IV' : protectionLevel;
}

function resolvePSPD(spdOpt, protectionLevel) {
  const lpl = resolveLplForSpd(spdOpt, protectionLevel);
  if (lpl === 'none') return 1;
  return PSPD_LPL[lpl] ?? 1;
}

function resolvePEB(spdOpt, protectionLevel) {
  const lpl = resolveLplForSpd(spdOpt, protectionLevel);
  return PEB_LPL[lpl] ?? 1;
}

function resolvePLI(uwKv = DEFAULT_UW_KV) {
  return PLI_POWER_KV[uwKv] ?? PLI_POWER_KV[DEFAULT_UW_KV];
}

/**
 * Eq. B.1 — PA = PTA × PB (PB from installed LPS).
 * @param {number} pb
 * @param {string} protectionLevel
 */
function resolvePA(pb, protectionLevel) {
  if (protectionLevel === 'none') return PTA_DEFAULT;
  return PTA_DEFAULT * pb;
}

/**
 * @param {object} raw
 */
function computeRiskValues(raw) {
  const length = num(raw.length, FIELD_DEFAULTS.length);
  const width = num(raw.width, FIELD_DEFAULTS.width);
  const height = num(raw.height, FIELD_DEFAULTS.height);
  const towerHeight = num(raw.towerHeight, FIELD_DEFAULTS.towerHeight);
  const ng = Math.max(0.1, num(raw.ng, FIELD_DEFAULTS.ng));

  const adBase = collectionAreaAD(length, width, height);
  const adProtrusion = collectionAreaProtrusion(towerHeight);
  const adEnvelope = collectionAreaAD(length, width, height + towerHeight);
  const ad = Math.max(adBase, adEnvelope, adProtrusion);
  const am = collectionAreaAM(length, width);

  const surrounding = pickOption('surrounding', raw.surrounding || FIELD_DEFAULTS.surrounding);
  const cd = surrounding.cd;
  const ceLine = surrounding.ce;

  const nd = ng * ad * cd * 1e-6;
  const nm = ng * am * 1e-6;

  const danger = pickOption('danger', raw.danger || FIELD_DEFAULTS.danger);
  const occupation = pickOption('occupation', raw.occupation || FIELD_DEFAULTS.occupation);
  const fire = pickOption('fireRisk', raw.fireRisk || FIELD_DEFAULTS.fireRisk);
  const line = pickOption('electricalLine', raw.electricalLine || FIELD_DEFAULTS.electricalLine);
  const service = pickOption('service', raw.service || FIELD_DEFAULTS.service);
  const spd = pickOption('spd', raw.spd || FIELD_DEFAULTS.spd);
  const protectionLevel = raw.protectionLevel || FIELD_DEFAULTS.protectionLevel;

  const pb = PB_LPS[protectionLevel] ?? 1;
  const pa = resolvePA(pb, protectionLevel);
  const pspd = resolvePSPD(spd, protectionLevel);
  const peb = resolvePEB(spd, protectionLevel);
  const pld = PLD_UNSHIELDED;
  const pli = resolvePLI(num(raw.withstandVoltageKv, DEFAULT_UW_KV));
  const cldLine = line.cld ?? 1;
  const cliLine = line.cli ?? 1;

  const pc = pspd * cldLine;
  const pm = pspd * PMS;
  const pu = PTU_DEFAULT * peb * pld * cldLine;
  const pv = peb * pld * cldLine;
  const pw = pspd * pld * cldLine;
  const pz = pspd * pli * cliLine;

  const hz = danger.hz;
  const rf = fire.rf;
  const lf1 = occupation.lf1;
  const lo1 = occupation.lo1;
  const lf2 = service.lf2;
  const lo2 = service.lo2;
  const lf3 = occupation.lf3;

  const zone = 1;
  const la = RT * LT * zone;
  const lu = la;
  const lb1 = RP * rf * hz * lf1 * zone;
  const lv1 = lb1;
  const lc1 = lo1 * zone;
  const lm1 = lc1;
  const lb2 = RP * rf * lf2 * zone;
  const lv2 = lb2;
  const lc2 = lo2 * zone;
  const lm2 = lc2;
  const lb3 = RP * rf * lf3 * zone;
  const lw1 = lc1;
  const lz1 = lc1;

  const ra1 = nd * pa * la;
  const rb1 = nd * pb * lb1;
  const rc1 = nd * pc * lc1;
  const rm1 = nm * pm * lm1;

  let nl = 0;
  let ni = 0;
  if (line.ci > 0) {
    const ce = line.ce > 0 ? line.ce : ceLine;
    const al = LINE_AL_PER_M * LL_DEFAULT_M;
    const ai = LINE_AI_PER_M * LL_DEFAULT_M;
    nl = ng * al * line.ci * ce * CT * 1e-6;
    ni = ng * ai * line.ci * ce * CT * 1e-6;
  }

  const ru1 = nl * pu * lu;
  const rv1 = nl * pv * lv1;
  const rw1 = nl * pw * lw1;
  const rz1 = ni * pz * lz1;

  const r1 = ra1 + rb1 + rc1 + rm1 + ru1 + rv1 + rw1 + rz1;

  const rb2 = nd * pb * lb2;
  const rc2 = nd * pc * lc2;
  const rm2 = nm * pm * lm2;
  const rv2 = nl * pv * lv2;
  const rw2 = nl * pw * lo2;
  const rz2 = ni * pz * lm2;
  const r2 = rb2 + rc2 + rm2 + rv2 + rw2 + rz2;

  const rb3 = nd * pb * lb3;
  const rv3 = nl * pv * lb3;
  const r3 = rb3 + rv3;

  return {
    r1,
    r2,
    r3,
    rt1: TOLERABLE_RISK.r1,
    rt2: TOLERABLE_RISK.r2,
    rt3: TOLERABLE_RISK.r3,
    ad,
    adBase,
    adProtrusion,
    am,
    nd,
    nm,
    nl,
    ni,
    effectiveHeight: height + towerHeight,
    pb,
    pa,
    pspd,
    peb,
    pu,
    pv,
    pw,
    pz,
    pld,
    pli,
    pc,
    pm,
    length,
    width,
    height,
    towerHeight,
    ng,
    cd,
    hz,
    rf,
    lf1,
    lo1,
    lf2,
    lo2,
    lf3,
    la,
    lb1,
    lc1,
    protectionLevel,
    components: {
      r1: { RA1: ra1, RB1: rb1, RC1: rc1, RM1: rm1, RU1: ru1, RV1: rv1, RW1: rw1, RZ1: rz1 },
      r2: { RB2: rb2, RC2: rc2, RM2: rm2, RV2: rv2, RW2: rw2, RZ2: rz2 },
      r3: { RB3: rb3, RV3: rv3 },
    },
    pass: {
      r1: r1 <= TOLERABLE_RISK.r1,
      r2: r2 <= TOLERABLE_RISK.r2,
      r3: r3 <= TOLERABLE_RISK.r3,
    },
  };
}

/**
 * @param {object} raw
 */
export function assessRiskDetailed(raw) {
  const base = computeRiskValues(raw);
  const lplScan = ['none', 'IV', 'III', 'II', 'I'].map((level) => {
    const r = computeRiskValues({ ...raw, protectionLevel: level });
    return {
      level,
      pb: PB_LPS[level],
      r1: r.r1,
      r2: r.r2,
      r3: r.r3,
      pass: r.pass,
    };
  });
  return { ...base, lplScan };
}

/**
 * @param {object} raw
 */
export function assessRisk(raw) {
  const d = computeRiskValues(raw);
  return {
    r1: d.r1,
    r2: d.r2,
    r3: d.r3,
    rt1: d.rt1,
    rt2: d.rt2,
    rt3: d.rt3,
    ad: d.ad,
    nd: d.nd,
    nm: d.nm,
    effectiveHeight: d.effectiveHeight,
    pb: d.pb,
    pass: d.pass,
  };
}

/**
 * @param {object} inputs
 */
export function recommendMinimumLpl(inputs) {
  const order = ['none', 'IV', 'III', 'II', 'I'];
  for (const level of order) {
    const result = assessRisk({ ...inputs, protectionLevel: level });
    if (result.pass.r1 && result.pass.r2 && result.pass.r3) {
      if (level === 'none') return 'No LPS Required (R <= RT)';
      return `LPL ${level} / Class ${level}`;
    }
  }
  return 'LPL I (Additional Measures May Be Required)';
}

/**
 * @param {object} raw
 */
export function assessRiskWithRecommendation(raw) {
  const result = assessRisk(raw);
  return {
    ...result,
    recommendedLpl: recommendMinimumLpl(raw),
  };
}

/**
 * @param {number} value
 */
export function formatRisk(value) {
  if (!Number.isFinite(value) || value === 0) return '0';
  if (value >= 0.01) return value.toExponential(2);
  const exp = Math.floor(Math.log10(value));
  const mant = value / Math.pow(10, exp);
  const sign = exp < 0 ? '−' : '';
  return `${mant.toFixed(2)} × 10${sign}${Math.abs(exp)}`;
}
