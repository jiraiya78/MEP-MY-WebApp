/**
 * MS 1525:2019 — Chapter 6 Lighting (indoor illuminance & power density).
 * Energy efficiency and use of renewable energy for non-residential buildings —
 * Code of practice (Third revision).
 *
 * Tables reproduced for quick design reference. Confirm values against the
 * current Malaysian Standard before design submission.
 */
(function () {
  'use strict';

  window.MS1525_LIGHTING_REF = {
    source:
      'MS 1525:2019 — Energy efficiency and use of renewable energy for non-residential buildings — Code of practice (Third revision), Chapter 6 Lighting.',
    edition: 'MS 1525:2019 (Third revision)',
    principles: [
      'Applies to energy-efficient lighting design for non-residential buildings (emergency, security, and certain special-purpose lighting may be excluded).',
      'Select luminaires for LPD, efficacy, recommended average illuminance, glare control, uniformity, maintenance factor, flicker, and control-gear losses.',
      'Design with a maintenance factor (MF) so the maintained illuminance is still met at the scheduled maintenance interval.',
      'Electronic control gear (e.g. LED drivers) shall have minimum allowable efficiency of 80%.',
      'For areas not listed, refer to ANSI/ASHRAE/IES Standard 90.1 (as noted in MS 1525).',
      'Lighting systems (except emergency/security/exit) should have manual, automatic, or programmable controls; automatic control required where lighting load exceeds 100 kW.',
    ],
    tables: [
      {
        id: 't13-infrequent',
        title: 'Table 13 — Recommended average illuminance (infrequently used areas)',
        caption:
          'Maintained average illuminance (lux) for circulation and infrequently occupied spaces. MS 1525:2019.',
        columns: ['Task / application', 'Illuminance (lux)'],
        rows: [
          ['Minimum service illuminance', '20'],
          ['Interior walkway and car-park', '100'],
          ['Hotel bedroom', '100'],
          ['Lift interior', '100'],
          ['Corridor, passageways, stairs', '100'],
          ['Escalator, travellator', '150'],
          ['Entrance and exit', '100'],
          ['Staff changing room, locker, cleaner room, cloak room, lavatories, stores', '100'],
          ['Entrance hall, lobbies, waiting room', '100'],
          ['Inquiry desk', '300'],
          ['Gate house', '200'],
        ],
        footnote:
          'Colour Rendering Index (CRI) is no longer mandated as a minimum in the 2019 edition; still consider CRI with the task. Confirm against the current MS 1525:2019 text.',
      },
      {
        id: 't13-working',
        title: 'Table 13 — Recommended average illuminance (working interiors)',
        caption:
          'Maintained average illuminance (lux) for occupied working interiors. MS 1525:2019.',
        columns: ['Task / application', 'Illuminance (lux)'],
        rows: [
          ['Infrequent reading and writing', '200'],
          ['General offices, shops and stores, reading and writing', '300 – 400'],
          ['Drawing office', '300 – 400'],
          ['Restroom', '150'],
          ['Restaurant, canteen, cafeteria', '200'],
          ['Kitchen', '150 – 300'],
          ['Lounge', '150'],
          ['Bathroom', '150'],
          ['Toilet', '100'],
          ['Bedroom', '100'],
          ['Classroom, library', '300 – 500'],
          ['Museum and gallery', '300'],
        ],
      },
      {
        id: 't13-exacting',
        title: 'Table 13 — Recommended average illuminance (localised / exacting tasks)',
        caption: 'Localised lighting levels for visually demanding tasks. MS 1525:2019.',
        columns: ['Task / application', 'Illuminance (lux)'],
        rows: [
          ['Proof reading', '500'],
          ['Exacting drawing', '1,000'],
          ['Detailed and precise work', '2,000'],
        ],
      },
      {
        id: 't15-infrequent',
        title: 'Table 15 — Interior lighting power density (infrequently used areas)',
        caption:
          'Maximum lighting power density (W/m²), including ballast / control-gear loss. MS 1525:2019.',
        columns: ['Type of usage', 'Maximum LPD (W/m²)'],
        rows: [
          ['Minimum service illuminance', '3'],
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
          'LPD allowance includes ballast / driver losses. Compare installed W/m² of the illuminated area against these maxima.',
      },
      {
        id: 't15-working',
        title: 'Table 15 — Interior lighting power density (working interiors & tasks)',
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
          'For other areas not listed, refer to ANSI/ASHRAE/IES Standard 90.1 as directed by MS 1525:2019.',
      },
      {
        id: 't16-exterior',
        title: 'Table 16 — Building exterior lighting power intensity',
        caption: 'Maximum lighting power intensity for exterior areas (W/m²). MS 1525:2019.',
        columns: ['Building exterior', 'Maximum intensity (W/m²)'],
        rows: [
          ['Uncovered parking areas', '2'],
          ['Uncovered drive-ways', '2'],
          ['Pedestrian malls', '5'],
          ['Landscape areas', '5'],
        ],
        footnote:
          'Exterior lighting not intended for continuous 24-hour use should be automatically switched by time and/or photocell.',
      },
      {
        id: 't14-gear',
        title: 'Table 14 — Recommended loss values for control gear',
        caption:
          'Maximum allowable losses for discharge-lamp control gear. Electronic control gear (LED drivers) ≥ 80% efficiency. MS 1525:2019.',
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
          'Mercury-vapour lamp losses from earlier editions are omitted here; prefer more efficient sources. Confirm against MS 1525:2019 Table 14.',
      },
    ],
  };
})();
