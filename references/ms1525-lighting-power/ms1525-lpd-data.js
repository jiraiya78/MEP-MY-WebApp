/**
 * MS 1525:2019 — Lighting power density (W/m²), socket / plug-load note,
 * ACMV equipment efficiency, and BEI (no lux tables).
 *
 * Confirm against the current Malaysian Standard before design submission.
 */
(function () {
  'use strict';

  window.MS1525_LPD_REF = {
    source:
      'MS 1525:2019 — Energy efficiency and use of renewable energy for non-residential buildings — Code of practice (Third revision). Chapters 6 (lighting power), 7 (electric power), 8 (ACMV), 10 (BEI).',
    edition: 'MS 1525:2019 (Third revision)',
    principles: [
      'Lighting: check installed LPD (W) ÷ floor area (m²), including ballast / driver losses. LED drivers ≥ 80% efficiency.',
      'Socket / plug loads: MS 1525:2019 does not prescribe a socket-outlet or plug-load power density (W/m²) table. Size receptacles from actual equipment schedules / diversity — not from an MS 1525 W/m² allowance.',
      'Air-conditioning: MS 1525 does not set a design aircond electrical load in W/m². It sets minimum equipment COP / max kWe/RT (Ch. 8) and an annual Building Energy Intensity (BEI) benchmark (Ch. 10).',
      'Scope note: buildings (or portions) with peak design electrical usage for all purposes < 10 W/m² of gross floor area are excluded from this standard — that is a scope threshold, not a socket or AC design density.',
      'For areas / equipment not listed, confirm the current MS 1525:2019 text (and ASHRAE/IES 90.1 where MS 1525 points to it).',
    ],
    tables: [
      {
        id: 't15-infrequent',
        title: 'Table 15 — Interior LPD (infrequently used areas)',
        caption:
          'Maximum lighting power density (W/m²), including ballast / control-gear loss. MS 1525:2019.',
        columns: ['Type of usage', 'Maximum LPD (W/m²)'],
        rows: [
          ['Minimum service illuminance areas', '3'],
          ['Interior walkway and car-park', '5'],
          ['Lift interior', '5'],
          ['Corridor, passageways, stairs', '5'],
          ['Escalator, travellator', '6'],
          ['Entrance and exit', '5'],
          ['Staff changing room, locker, cleaner room, cloak room, lavatories, stores', '5'],
          ['Entrance hall, lobbies, waiting room', '5'],
          ['Inquiry desk', '11'],
          ['Gate house', '8'],
        ],
        footnote:
          'Installed LPD = total lighting circuit watts (lamps + gear) ÷ illuminated floor area (m²).',
      },
      {
        id: 't15-working',
        title: 'Table 15 — Interior LPD (working interiors & tasks)',
        caption:
          'Maximum lighting power density (W/m²), including ballast / control-gear loss. MS 1525:2019.',
        columns: ['Type of usage', 'Maximum LPD (W/m²)'],
        rows: [
          ['Infrequent reading and writing', '8'],
          ['General offices, shops and stores, reading and writing', '12'],
          ['Drawing office', '14'],
          ['Restroom', '6'],
          ['Restaurant, canteen, cafeteria', '8'],
          ['Kitchen', '11'],
          ['Lounge', '6'],
          ['Bathroom', '6'],
          ['Toilet', '5'],
          ['Bedroom', '5'],
          ['Classroom, library, reading area', '15'],
          ['Retail', '24'],
          ['Museum and gallery', '11'],
          ['Proof reading', '18'],
          ['Exacting drawing', '40'],
          ['Detailed and precise work', '60'],
        ],
        footnote:
          'General office LPD is 12 W/m² in MS 1525:2019 (was often 15 W/m² under MS 1525:2007). The separate “10 W/m²” figure in the standard is a whole-building scope exclusion (peak electrical for all purposes < 10 W/m² GFA), not an office lighting or socket baseline. For other areas not listed, refer to ANSI/ASHRAE/IES Standard 90.1 as directed by MS 1525:2019.',
      },
      {
        id: 't16-exterior',
        title: 'Table 16 — Exterior lighting power intensity',
        caption: 'Maximum lighting power intensity for exterior areas (W/m²). MS 1525:2019.',
        columns: ['Building exterior', 'Maximum intensity (W/m²)'],
        rows: [
          ['Uncovered parking areas', '2'],
          ['Uncovered drive-ways', '2'],
          ['Pedestrian malls', '5'],
          ['Landscape areas', '5'],
        ],
      },
      {
        id: 't14-gear',
        title: 'Table 14 — Control-gear loss limits (include in LPD)',
        caption:
          'Maximum allowable losses for discharge-lamp control gear. Count these watts in the LPD check. LED drivers ≥ 80% efficiency. MS 1525:2019.',
        columns: ['No.', 'Lamp type', 'Maximum allowable loss'],
        rows: [
          ['1', 'Fluorescent lamp', '4 W'],
          ['2', 'Sodium 70 W', '15 W'],
          ['3', 'Sodium 100 W', '20 W'],
          ['4', 'Sodium 150 W', '22 W'],
          ['5', 'Sodium 250 W', '30 W'],
          ['6', 'Sodium 400 W', '45 W'],
          ['7', 'Metal halide 70 W', '16 W'],
          ['8', 'Metal halide 100 W', '16 W'],
          ['9', 'Metal halide 150 W', '20 W'],
          ['10', 'Metal halide 250 W', '34 W'],
          ['11', 'Metal halide 400 W', '40 W'],
          ['12', 'Metal halide 1,000 W', '60 W'],
        ],
        footnote:
          'Confirm against MS 1525:2019 Table 14. Prefer efficient sources; include driver / ballast watts when computing W/m².',
      },
      {
        id: 'controls',
        title: 'Lighting controls — power design checks (Clause 6.5)',
        caption:
          'Quick checklist when zoning lighting circuits for energy efficiency. MS 1525:2019.',
        columns: ['Requirement', 'Notes'],
        rows: [
          [
            'Manual / automatic / programmable control',
            'Required for all lighting except emergency, security, or exit lighting',
          ],
          [
            'Automatic control',
            'Required where lighting load exceeds 100 kW',
          ],
          [
            'Switch density (typical EE practice)',
            'At least one on/off control per enclosed room; often ≥ 1 switch per 1 kW connected load',
          ],
          [
            'Task / zone switching',
            'One switch per task or group of tasks within about 30 m² (daylight / zoning schemes)',
          ],
          [
            'Exterior lighting',
            'Not for continuous 24 h use → time switch and/or photocell',
          ],
        ],
        footnote:
          'Exact switch and zoning wording: confirm Clause 6.5 in the current MS 1525:2019 text.',
      },
      {
        id: 'socket-note',
        title: 'Socket / plug-load power density — not in MS 1525',
        caption:
          'MS 1525 does not set socket-outlet (small-power / plug-load) W/m². The “~15 W/m² office” figure people recall is either lighting LPD (older editions) or industry typical small-power practice — not an MS 1525 socket table.',
        columns: ['Topic', 'Position'],
        rows: [
          [
            'MS 1525 socket / plug-load W/m² table',
            'Does not exist (2007 / 2014 / 2019 editions) — Ch. 7 has no receptacle power-density maxima',
          ],
          [
            'MS 1525 office lighting W/m² (often confused with sockets)',
            '15 W/m² (MS 1525:2007) → 12 W/m² (MS 1525:2019) — this is LPD, not sockets',
          ],
          [
            'Typical Malaysian office small-power (not MS 1525)',
            '~15–20 W/m² cited as “typical” installed plug load in LEO / case-study literature; EE targets sometimes ~8 W/m²',
          ],
          [
            'International rules of thumb (not MS 1525)',
            'e.g. BSRIA / CIBSE often use ~15 W/m² (diversified) for general-office small power',
          ],
          [
            'What MS 1525 Ch. 7 actually requires',
            'Efficient motors, transformers, inverters; PF caps ≤ 0.35 W/kVAR loss; sub-meter lighting / ACMV / other loads',
          ],
          [
            'How to size socket circuits for design',
            'Equipment schedule + diversity (or client IT load brief) — do not quote “MS 1525 socket W/m²”',
          ],
        ],
        footnote:
          'If a tender or GBI brief states 15 W/m² for sockets, treat it as project / consultant allowance, not an MS 1525 clause.',
      },
      {
        id: 'acmv-note',
        title: 'Aircond — no electrical power density (W/m²) in MS 1525',
        caption:
          'ACMV is controlled by equipment efficiency and annual BEI, not by a W/m² aircond design load table. MS 1525:2019 Ch. 8 & 10.',
        columns: ['What designers often want', 'What MS 1525 actually provides'],
        rows: [
          [
            'Maximum aircond electrical W/m² (like LPD)',
            'Not provided — no APD / HVAC electrical power-density table',
          ],
          [
            'Cooling capacity per area (e.g. W_thermal/m² or RT/m²)',
            'Not prescribed as a fixed density — size from heat-load calculation (envelope, occupancy, lighting, equipment)',
          ],
          [
            'Equipment efficiency',
            'Minimum COP / maximum kWe/RT for unitary plant and water chillers (see tables below)',
          ],
          [
            'Whole-building energy',
            'BEI benchmark ≈ 200 kWh/m²/year for office buildings (annual energy ÷ nett floor area)',
          ],
          [
            'UBBL link (By-law 38A)',
            'Typically pulls OTTV / RTTV + EMS for large AC buildings — not the chiller COP table by itself',
          ],
        ],
        footnote:
          'Convert: kWe/RT ≈ 3.517 ÷ COP. Higher COP / lower kWe/RT is better. Confirm rating conditions (Malaysia vs AHRI) when comparing tenders.',
      },
      {
        id: 'chiller-ms',
        title: 'Water chilling packages — min. COP / max kWe/RT (MS 1525:2019)',
        caption:
          'Electrically driven chillers at Malaysian rating conditions (full-load). Values as published in JKR ACMV technical specifications citing MS 1525:2019. Confirm table number in your copy of the standard (often cited as Table 25).',
        columns: [
          'Equipment',
          'Size',
          'Min. COP (MY conditions)',
          'Max. kWe/RT (MY conditions)',
        ],
        rows: [
          ['Air cooled, with condenser', '< 105 kWr (30 RT)', '2.93', '1.20'],
          ['Air cooled, with condenser', '105 – < 530 kWr (150 RT)', '2.93', '1.20'],
          ['Air cooled, with condenser', '530 – < 1,060 kWr (300 RT)', '2.93', '1.20'],
          ['Air cooled, with condenser', '≥ 1,060 kWr (300 RT)', '2.93', '1.20'],
          [
            'Water cooled, positive displacement (recip / scroll / screw)',
            '< 260 kWr (75 RT)',
            '4.56',
            '0.77',
          ],
          [
            'Water cooled, positive displacement (recip / scroll / screw)',
            '260 – < 530 kWr (150 RT)',
            '4.56',
            '0.77',
          ],
          [
            'Water cooled, positive displacement (recip / scroll / screw)',
            '530 – < 1,060 kWr (300 RT)',
            '5.20',
            '0.68',
          ],
          [
            'Water cooled, positive displacement (recip / scroll / screw)',
            '≥ 1,060 kWr (300 RT)',
            '5.60',
            '0.62',
          ],
          ['Water cooled, centrifugal', '< 1,060 kWr (300 RT)', '5.60', '0.63'],
          ['Water cooled, centrifugal', '1,060 – < 2,110 kWr (600 RT)', '6.15', '0.57'],
          ['Water cooled, centrifugal', '≥ 2,110 kWr (600 RT)', '6.26', '0.56'],
        ],
        footnote:
          'Full MS table also lists MPLV (Malaysia part-load) and AHRI full-load / IPLV columns. Chillers without condensers must be rated with matching condensers. Comfort cooling scope — process cooling is outside typical MS 1525 ACMV intent.',
      },
      {
        id: 'unitary-cop',
        title: 'Unitary air conditioners — minimum COP (cooling)',
        caption:
          'Electrically driven unitary / split / package plant. Figures below follow the MS 1525:2014 Table 21 structure widely used in Malaysian practice; confirm exact table number and values in MS 1525:2019 before tender.',
        columns: [
          'Equipment',
          'Size',
          'Sub-category',
          'Min. COP (non-inverter)',
          'Min. COP (inverter)',
        ],
        rows: [
          ['Air cooled with condenser', '< 19 kWr', 'Single split / package', '2.8', '3.0'],
          ['Air cooled with condenser', '< 19 kWr', 'Multi-split', '2.8', '3.2'],
          ['Air cooled with condenser', '≥ 19 and < 35 kWr', 'Split or package', '2.8', '3.5'],
          ['Air cooled with condenser', '≥ 35 kWr', 'Split or package', '2.7', '2.9'],
          [
            'Water / evaporatively cooled',
            '< 19 kWr',
            'Split or package',
            '3.6',
            '4.0',
          ],
          [
            'Water / evaporatively cooled',
            '≥ 19 and < 35 kWr',
            'Split or package',
            '3.7',
            '4.4',
          ],
          [
            'Water / evaporatively cooled',
            '≥ 35 kWr',
            'Split or package',
            '3.8',
            '4.4',
          ],
        ],
        footnote:
          'Inverter COP is weighted: COP_weighted = COP_100% × 0.40 + COP_50% × 0.60. Rating temperatures per the ACMV standard-rating table in MS 1525 (e.g. indoor 27 °C DB / 19 °C WB; outdoor air-cooled 35 °C DB).',
      },
      {
        id: 'bei',
        title: 'Building Energy Intensity (BEI) — Clause 10',
        caption:
          'Annual whole-building energy intensity. This is kWh/m²/year, not an instantaneous aircond or socket W/m² design load. MS 1525:2019.',
        columns: ['Item', 'Value / note'],
        rows: [
          ['BEI definition', 'Annual energy consumption (kWh/year) ÷ nett floor area (m²)'],
          ['Recommended BEI (office)', '≈ 200 kWh/m²/year'],
          [
            'Other building types (hotel, hospital, mall, etc.)',
            'Not separately tabulated in MS 1525:2019 — office benchmark is the published figure; category expansion is under revision work',
          ],
          [
            'GBI comparison (not MS 1525)',
            'Often ~150 kWh/m²/year for full GBI energy points — project rating tool rules apply',
          ],
          [
            'How it relates to aircond',
            'ACMV typically dominates BEI; meeting equipment COP helps, but BEI also includes lighting, plug loads, lifts, etc.',
          ],
        ],
        footnote:
          'BEI is a performance / benchmarking metric after (or by simulation of) annual operation. It does not replace heat-load calculation or LPD checks.',
      },
    ],
  };
})();
