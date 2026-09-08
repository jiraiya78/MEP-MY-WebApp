/**
 * IEC 60364-5-52 reference data (Cu conductors, 30 °C ambient).
 * Base ampacity: Reference Method C — multicore / single-core cables on perforated cable tray
 * or clipped direct to a non-combustible surface (Tables B.52.2–B.52.5).
 */

export const CABLE_SIZES = [
  1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300,
];

/** Column definitions — insulation / armor / cores */
export const CABLE_COLUMNS = [
  { id: 'pvc_na_1', insulation: 'PVC/PVC', armor: false, cores: 1, label: 'PVC/PVC\nNon-armored\n1-core' },
  { id: 'pvc_na_2', insulation: 'PVC/PVC', armor: false, cores: 2, label: 'PVC/PVC\nNon-armored\n2-core' },
  { id: 'pvc_na_3', insulation: 'PVC/PVC', armor: false, cores: 3, label: 'PVC/PVC\nNon-armored\n3-core' },
  { id: 'pvc_na_4', insulation: 'PVC/PVC', armor: false, cores: 4, label: 'PVC/PVC\nNon-armored\n4-core' },
  { id: 'pvc_ar_1', insulation: 'PVC/PVC', armor: true, cores: 1, label: 'PVC/PVC\nArmored\n1-core' },
  { id: 'pvc_ar_2', insulation: 'PVC/PVC', armor: true, cores: 2, label: 'PVC/PVC\nArmored\n2-core' },
  { id: 'pvc_ar_3', insulation: 'PVC/PVC', armor: true, cores: 3, label: 'PVC/PVC\nArmored\n3-core' },
  { id: 'pvc_ar_4', insulation: 'PVC/PVC', armor: true, cores: 4, label: 'PVC/PVC\nArmored\n4-core' },
  { id: 'xlpe_na_1', insulation: 'XLPE/PVC', armor: false, cores: 1, label: 'XLPE/PVC\nNon-armored\n1-core' },
  { id: 'xlpe_na_2', insulation: 'XLPE/PVC', armor: false, cores: 2, label: 'XLPE/PVC\nNon-armored\n2-core' },
  { id: 'xlpe_na_3', insulation: 'XLPE/PVC', armor: false, cores: 3, label: 'XLPE/PVC\nNon-armored\n3-core' },
  { id: 'xlpe_na_4', insulation: 'XLPE/PVC', armor: false, cores: 4, label: 'XLPE/PVC\nNon-armored\n4-core' },
  { id: 'xlpe_ar_1', insulation: 'XLPE/PVC', armor: true, cores: 1, label: 'XLPE/PVC\nArmored\n1-core' },
  { id: 'xlpe_ar_2', insulation: 'XLPE/PVC', armor: true, cores: 2, label: 'XLPE/PVC\nArmored\n2-core' },
  { id: 'xlpe_ar_3', insulation: 'XLPE/PVC', armor: true, cores: 3, label: 'XLPE/PVC\nArmored\n3-core' },
  { id: 'xlpe_ar_4', insulation: 'XLPE/PVC', armor: true, cores: 4, label: 'XLPE/PVC\nArmored\n4-core' },
];

/**
 * Base current-carrying capacity (A) per size and column.
 * Armored ratings match equivalent non-armored (IEC 60364-5-52 — same conductor, same method).
 */
export const AMPACITY_TABLE = {
  1.5:  { pvc_na_1: 23,  pvc_na_2: 19.5, pvc_na_3: 17.5, pvc_na_4: 17.5, pvc_ar_1: 23,  pvc_ar_2: 19.5, pvc_ar_3: 17.5, pvc_ar_4: 17.5, xlpe_na_1: 26,  xlpe_na_2: 22,   xlpe_na_3: 20,   xlpe_na_4: 20,   xlpe_ar_1: 26,  xlpe_ar_2: 22,   xlpe_ar_3: 20,   xlpe_ar_4: 20 },
  2.5:  { pvc_na_1: 31,  pvc_na_2: 26,   pvc_na_3: 23,   pvc_na_4: 23,   pvc_ar_1: 31,  pvc_ar_2: 26,   pvc_ar_3: 23,   pvc_ar_4: 23,   xlpe_na_1: 35,  xlpe_na_2: 29,   xlpe_na_3: 26,   xlpe_na_4: 26,   xlpe_ar_1: 35,  xlpe_ar_2: 29,   xlpe_ar_3: 26,   xlpe_ar_4: 26 },
  4:    { pvc_na_1: 41,  pvc_na_2: 35,   pvc_na_3: 31,   pvc_na_4: 31,   pvc_ar_1: 41,  pvc_ar_2: 35,   pvc_ar_3: 31,   pvc_ar_4: 31,   xlpe_na_1: 46,  xlpe_na_2: 38,   xlpe_na_3: 34,   xlpe_na_4: 34,   xlpe_ar_1: 46,  xlpe_ar_2: 38,   xlpe_ar_3: 34,   xlpe_ar_4: 34 },
  6:    { pvc_na_1: 51,  pvc_na_2: 44,   pvc_na_3: 39,   pvc_na_4: 39,   pvc_ar_1: 51,  pvc_ar_2: 44,   pvc_ar_3: 39,   pvc_ar_4: 39,   xlpe_na_1: 57,  xlpe_na_2: 49,   xlpe_na_3: 43,   xlpe_na_4: 43,   xlpe_ar_1: 57,  xlpe_ar_2: 49,   xlpe_ar_3: 43,   xlpe_ar_4: 43 },
  10:   { pvc_na_1: 68,  pvc_na_2: 59,   pvc_na_3: 52,   pvc_na_4: 52,   pvc_ar_1: 68,  pvc_ar_2: 59,   pvc_ar_3: 52,   pvc_ar_4: 52,   xlpe_na_1: 76,  xlpe_na_2: 66,   xlpe_na_3: 58,   xlpe_na_4: 58,   xlpe_ar_1: 76,  xlpe_ar_2: 66,   xlpe_ar_3: 58,   xlpe_ar_4: 58 },
  16:   { pvc_na_1: 88,  pvc_na_2: 73,   pvc_na_3: 67,   pvc_na_4: 67,   pvc_ar_1: 88,  pvc_ar_2: 73,   pvc_ar_3: 67,   pvc_ar_4: 67,   xlpe_na_1: 99,  xlpe_na_2: 82,   xlpe_na_3: 75,   xlpe_na_4: 75,   xlpe_ar_1: 99,  xlpe_ar_2: 82,   xlpe_ar_3: 75,   xlpe_ar_4: 75 },
  25:   { pvc_na_1: 117, pvc_na_2: 96,   pvc_na_3: 88,   pvc_na_4: 88,   pvc_ar_1: 117, pvc_ar_2: 96,   pvc_ar_3: 88,   pvc_ar_4: 88,   xlpe_na_1: 131, xlpe_na_2: 108,  xlpe_na_3: 99,   xlpe_na_4: 99,   xlpe_ar_1: 131, xlpe_ar_2: 108,  xlpe_ar_3: 99,   xlpe_ar_4: 99 },
  35:   { pvc_na_1: 144, pvc_na_2: 119,  pvc_na_3: 108,  pvc_na_4: 108,  pvc_ar_1: 144, pvc_ar_2: 119,  pvc_ar_3: 108,  pvc_ar_4: 108,  xlpe_na_1: 161, xlpe_na_2: 133,  xlpe_na_3: 121,  xlpe_na_4: 121,  xlpe_ar_1: 161, xlpe_ar_2: 133,  xlpe_ar_3: 121,  xlpe_ar_4: 121 },
  50:   { pvc_na_1: 175, pvc_na_2: 144,  pvc_na_3: 131,  pvc_na_4: 131,  pvc_ar_1: 175, pvc_ar_2: 144,  pvc_ar_3: 131,  pvc_ar_4: 131,  xlpe_na_1: 196, xlpe_na_2: 161,  xlpe_na_3: 147,  xlpe_na_4: 147,  xlpe_ar_1: 196, xlpe_ar_2: 161,  xlpe_ar_3: 147,  xlpe_ar_4: 147 },
  70:   { pvc_na_1: 222, pvc_na_2: 184,  pvc_na_3: 167,  pvc_na_4: 167,  pvc_ar_1: 222, pvc_ar_2: 184,  pvc_ar_3: 167,  pvc_ar_4: 167,  xlpe_na_1: 249, xlpe_na_2: 206,  xlpe_na_3: 187,  xlpe_na_4: 187,  xlpe_ar_1: 249, xlpe_ar_2: 206,  xlpe_ar_3: 187,  xlpe_ar_4: 187 },
  95:   { pvc_na_1: 269, pvc_na_2: 223,  pvc_na_3: 202,  pvc_na_4: 202,  pvc_ar_1: 269, pvc_ar_2: 223,  pvc_ar_3: 202,  pvc_ar_4: 202,  xlpe_na_1: 302, xlpe_na_2: 250,  xlpe_na_3: 227,  xlpe_na_4: 227,  xlpe_ar_1: 302, xlpe_ar_2: 250,  xlpe_ar_3: 227,  xlpe_ar_4: 227 },
  120:  { pvc_na_1: 312, pvc_na_2: 259,  pvc_na_3: 235,  pvc_na_4: 235,  pvc_ar_1: 312, pvc_ar_2: 259,  pvc_ar_3: 235,  pvc_ar_4: 235,  xlpe_na_1: 350, xlpe_na_2: 291,  xlpe_na_3: 264,  xlpe_na_4: 264,  xlpe_ar_1: 350, xlpe_ar_2: 291,  xlpe_ar_3: 264,  xlpe_ar_4: 264 },
  150:  { pvc_na_1: 356, pvc_na_2: 296,  pvc_na_3: 268,  pvc_na_4: 268,  pvc_ar_1: 356, pvc_ar_2: 296,  pvc_ar_3: 268,  pvc_ar_4: 268,  xlpe_na_1: 400, xlpe_na_2: 333,  xlpe_na_3: 302,  xlpe_na_4: 302,  xlpe_ar_1: 400, xlpe_ar_2: 333,  xlpe_ar_3: 302,  xlpe_ar_4: 302 },
  185:  { pvc_na_1: 410, pvc_na_2: 341,  pvc_na_3: 309,  pvc_na_4: 309,  pvc_ar_1: 410, pvc_ar_2: 341,  pvc_ar_3: 309,  pvc_ar_4: 309,  xlpe_na_1: 461, xlpe_na_2: 383,  xlpe_na_3: 347,  xlpe_na_4: 347,  xlpe_ar_1: 461, xlpe_ar_2: 383,  xlpe_ar_3: 347,  xlpe_ar_4: 347 },
  240:  { pvc_na_1: 476, pvc_na_2: 396,  pvc_na_3: 359,  pvc_na_4: 359,  pvc_ar_1: 476, pvc_ar_2: 396,  pvc_ar_3: 359,  pvc_ar_4: 359,  xlpe_na_1: 536, xlpe_na_2: 446,  xlpe_na_3: 404,  xlpe_na_4: 404,  xlpe_ar_1: 536, xlpe_ar_2: 446,  xlpe_ar_3: 404,  xlpe_ar_4: 404 },
  300:  { pvc_na_1: 548, pvc_na_2: 455,  pvc_na_3: 412,  pvc_na_4: 412,  pvc_ar_1: 548, pvc_ar_2: 455,  pvc_ar_3: 412,  pvc_ar_4: 412,  xlpe_na_1: 618, xlpe_na_2: 514,  xlpe_na_3: 465,  xlpe_na_4: 465,  xlpe_ar_1: 618, xlpe_ar_2: 514,  xlpe_ar_3: 465,  xlpe_ar_4: 465 },
};

/**
 * Physical properties per conductor size.
 * diameter_mm: overall cable OD (typical industry values, IEC 60228 / BS 5467 / BS 6724)
 * bend_factor: min bending radius as multiple of overall diameter
 * mv_per_am: voltage drop mV/A/m at 70 °C (Cu, PVC); scaled by core count
 */
export const PHYSICAL_TABLE = {
  1.5:  { dia_na: 9.5,  dia_ar: 15.5, bend_na: 6, bend_ar: 12, mv_1: 31, mv_2: 31, mv_3: 29, mv_4: 29 },
  2.5:  { dia_na: 11.0, dia_ar: 17.0, bend_na: 6, bend_ar: 12, mv_1: 19, mv_2: 19, mv_3: 18, mv_4: 18 },
  4:    { dia_na: 13.0, dia_ar: 19.0, bend_na: 6, bend_ar: 12, mv_1: 12, mv_2: 12, mv_3: 11, mv_4: 11 },
  6:    { dia_na: 14.5, dia_ar: 21.0, bend_na: 6, bend_ar: 12, mv_1: 7.6, mv_2: 7.6, mv_3: 7.3, mv_4: 7.3 },
  10:   { dia_na: 18.0, dia_ar: 25.0, bend_na: 6, bend_ar: 12, mv_1: 4.4, mv_2: 4.4, mv_3: 4.4, mv_4: 4.4 },
  16:   { dia_na: 21.0, dia_ar: 29.0, bend_na: 6, bend_ar: 12, mv_1: 2.8, mv_2: 2.8, mv_3: 2.8, mv_4: 2.8 },
  25:   { dia_na: 26.0, dia_ar: 35.0, bend_na: 6, bend_ar: 12, mv_1: 1.75, mv_2: 1.75, mv_3: 1.75, mv_4: 1.75 },
  35:   { dia_na: 28.0, dia_ar: 37.0, bend_na: 6, bend_ar: 12, mv_1: 1.25, mv_2: 1.25, mv_3: 1.25, mv_4: 1.25 },
  50:   { dia_na: 34.0, dia_ar: 44.0, bend_na: 6, bend_ar: 12, mv_1: 0.93, mv_2: 0.93, mv_3: 0.93, mv_4: 0.93 },
  70:   { dia_na: 40.0, dia_ar: 51.0, bend_na: 6, bend_ar: 12, mv_1: 0.63, mv_2: 0.63, mv_3: 0.63, mv_4: 0.63 },
  95:   { dia_na: 46.0, dia_ar: 58.0, bend_na: 6, bend_ar: 12, mv_1: 0.46, mv_2: 0.46, mv_3: 0.46, mv_4: 0.46 },
  120:  { dia_na: 52.0, dia_ar: 65.0, bend_na: 6, bend_ar: 12, mv_1: 0.36, mv_2: 0.36, mv_3: 0.36, mv_4: 0.36 },
  150:  { dia_na: 58.0, dia_ar: 72.0, bend_na: 6, bend_ar: 12, mv_1: 0.29, mv_2: 0.29, mv_3: 0.29, mv_4: 0.29 },
  185:  { dia_na: 65.0, dia_ar: 80.0, bend_na: 6, bend_ar: 12, mv_1: 0.24, mv_2: 0.24, mv_3: 0.24, mv_4: 0.24 },
  240:  { dia_na: 72.0, dia_ar: 89.0, bend_na: 6, bend_ar: 12, mv_1: 0.175, mv_2: 0.175, mv_3: 0.175, mv_4: 0.175 },
  300:  { dia_na: 82.0, dia_ar: 100.0, bend_na: 6, bend_ar: 12, mv_1: 0.14, mv_2: 0.14, mv_3: 0.14, mv_4: 0.14 },
};

/** IEC 60364-5-52 installation correction factors — multiply when combined */
export const INSTALLATION_FACTORS = [
  { id: 'ca_35', label: 'Ambient 35 °C (Ca = 0.94)', value: 0.94, group: 'Ambient temperature' },
  { id: 'ca_40', label: 'Ambient 40 °C (Ca = 0.87)', value: 0.87, group: 'Ambient temperature' },
  { id: 'ca_45', label: 'Ambient 45 °C (Ca = 0.79)', value: 0.79, group: 'Ambient temperature' },
  { id: 'ca_50', label: 'Ambient 50 °C (Ca = 0.71)', value: 0.71, group: 'Ambient temperature' },
  { id: 'cg_2', label: 'Grouped — 2 circuits (Cg = 0.80)', value: 0.80, group: 'Grouping' },
  { id: 'cg_3', label: 'Grouped — 3 circuits (Cg = 0.70)', value: 0.70, group: 'Grouping' },
  { id: 'cg_4', label: 'Grouped — 4–6 circuits (Cg = 0.65)', value: 0.65, group: 'Grouping' },
  { id: 'cg_7', label: 'Grouped — 7–9 circuits (Cg = 0.60)', value: 0.60, group: 'Grouping' },
  { id: 'cg_10', label: 'Grouped — 10+ circuits (Cg = 0.55)', value: 0.55, group: 'Grouping' },
  { id: 'ci_partial', label: 'In thermal insulation — one side (Ci = 0.77)', value: 0.77, group: 'Thermal insulation' },
  { id: 'ci_full', label: 'Surrounded by thermal insulation (Ci = 0.63)', value: 0.63, group: 'Thermal insulation' },
  { id: 'cd_buried', label: 'Buried direct in ground — Method D (Cd = 0.80)', value: 0.80, group: 'Installation method' },
  { id: 'cs_harmonic', label: 'Harmonic / cyclic loading (Cs = 0.86)', value: 0.86, group: 'Other' },
];

/** XLPE cables have ~5 % lower mV/A/m at operating temperature */
export const XLPE_MV_FACTOR = 0.95;
