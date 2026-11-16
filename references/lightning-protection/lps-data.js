/**
 * Lightning Protection System (LPS) — class & air-termination reference tables.
 * Primary source: MS IEC 62305-3 (idt IEC 62305-3) — external LPS, Table 2 & Figure 1.
 * LPL ↔ class: MS IEC 62305-1 Table 1.
 * SPD coordination: MS IEC 62305-4. Risk: MS IEC 62305-2.
 */
(function () {
  'use strict';

  window.LPS_REF = {
    source:
      'MS IEC 62305-3:2007 — Protection against lightning — Part 3: Physical damage to structures and life hazard (IEC 62305-3:2006, IDT). ' +
      'LPL mapping: MS IEC 62305-1. Applied with JKR L-S9 where specified.',
    edition: 'MS IEC 62305-3:2007 (Malaysia); values align with IEC 62305-3:2010 Table 2 & Figure 1',
    principles: [
      'Select the class of LPS (I–IV) from risk assessment per MS IEC 62305-2 / MS IEC 62305-1 lightning protection level (LPL).',
      'Position air-termination at corners, exposed points, and roof edges using one or more of: rolling sphere, protection angle, or mesh method (Clause 5.2.2).',
      'Rolling sphere method is suitable in all cases; protection angle is for simple shapes and only where air-termination height h ≤ rolling sphere radius r for the chosen class.',
      'Mesh method suits plane surfaces (e.g. roofs); mesh size w × w shall not exceed Table 2 values for the class of LPS.',
      'Typical spacing between down-conductors follows Table 4; minimum two down-conductors around the perimeter unless MS IEC 62305-3 allows otherwise.',
    ],
    methods: [
      {
        id: 'rolling-sphere',
        title: 'Rolling sphere method',
        summary:
          'A sphere of radius r (Table 2) is rolled over the structure and ground. Air-terminations are placed so no point to be protected touches the sphere. Suitable for all structure types, including complex geometry.',
        parameter: 'Rolling sphere radius r (m)',
      },
      {
        id: 'mesh',
        title: 'Mesh method',
        summary:
          'A grid of conductors on a plane surface with maximum mesh size w × w (Table 2). The whole surface is protected when the mesh meets the standard spacing and connection rules.',
        parameter: 'Maximum mesh size w × w (m)',
      },
      {
        id: 'protection-angle',
        title: 'Protection angle method',
        summary:
          'Air-termination rods define a cone of protection with angle α (Figure 1 / Table 2). Valid only where h ≤ r for the class of LPS; not applicable beyond the limits marked on Figure 1 — use rolling sphere or mesh instead.',
        parameter: 'Protection angle α (°) vs height h (m)',
      },
    ],
    tables: [
      {
        id: 'lpl-lps',
        title: 'Table 1 — Lightning protection level (LPL) and class of LPS',
        caption: 'MS IEC 62305-1 / IEC 62305-1 — relation between LPL and class of LPS.',
        columns: ['LPL', 'Class of LPS'],
        rows: [
          ['I', 'I'],
          ['II', 'II'],
          ['III', 'III'],
          ['IV', 'IV'],
        ],
      },
      {
        id: 'table2',
        title: 'Table 2 — Rolling sphere radius and mesh size by class of LPS',
        caption:
          'MS IEC 62305-3 Table 2 — maximum values of rolling sphere radius r and mesh size w for each class of LPS. Protection angle α is height-dependent (see next table / Figure 1).',
        columns: [
          'Class of LPS',
          'Rolling sphere radius r (m)',
          'Max. mesh size w × w (m)',
          'Protection angle α',
        ],
        rows: [
          ['I', '20', '5 × 5', 'See Figure 1 (h ≤ 20 m)'],
          ['II', '30', '10 × 10', 'See Figure 1 (h ≤ 30 m)'],
          ['III', '45', '15 × 15', 'See Figure 1 (h ≤ 45 m)'],
          ['IV', '60', '20 × 20', 'See Figure 1 (h ≤ 60 m)'],
        ],
        footnote:
          'h = height of air-termination above the reference plane. For h < 2 m, α is constant (80°, 78°, 74°, 70° for Classes I–IV). Where h exceeds r, use rolling sphere or mesh only.',
      },
      {
        id: 'methods-params',
        title: 'Air-termination methods — parameters from Table 2',
        caption:
          'Which parameter from Table 2 applies for each positioning method (Clause 5.2.2). Methods may be combined on the same structure.',
        columns: ['Method', 'Parameter used', 'Typical application'],
        rows: [
          [
            'Rolling sphere',
            'Radius r (m)',
            'All buildings; mandatory where protection angle is not valid',
          ],
          [
            'Mesh',
            'Mesh size w × w (m)',
            'Flat or gently sloping roofs and plane surfaces',
          ],
          [
            'Protection angle',
            'Angle α (°) vs height h',
            'Simple buildings, masts, small roof zones; h must not exceed r',
          ],
        ],
      },
      {
        id: 'protection-angle',
        title: 'Table 2 (Figure 1) — Protection angle α vs air-termination height h',
        caption:
          'Maximum protection angle α (degrees) for each class of LPS. Values from MS IEC 62305-3 Figure 1. “—” = angle method not applicable (h > rolling sphere radius r); use rolling sphere or mesh.',
        columns: [
          'h (m)',
          'Class I α (°)',
          'Class II α (°)',
          'Class III α (°)',
          'Class IV α (°)',
        ],
        rows: [
          ['≤ 2', '80', '78', '74', '70'],
          ['3', '75', '72', '68', '63'],
          ['4', '71', '67', '62', '57'],
          ['5', '68', '64', '58', '53'],
          ['6', '65', '60', '54', '49'],
          ['8', '59', '54', '48', '42'],
          ['10', '54', '49', '43', '37'],
          ['15', '45', '40', '34', '28'],
          ['20', '38', '33', '27', '21'],
          ['25', '33', '28', '22', '16'],
          ['30', '—', '23', '17', '12'],
          ['35', '—', '20', '14', '10'],
          ['40', '—', '17', '11', '7'],
          ['45', '—', '14', '8', '4'],
          ['50', '—', '12', '6', '—'],
          ['60', '—', '9', '—', '—'],
        ],
        footnote:
          'Confirm angles against the official MS IEC 62305-3 Figure 1 before detailed design. Class I: r = 20 m; II: 30 m; III: 45 m; IV: 60 m.',
      },
      {
        id: 'down-conductors',
        title: 'Table 4 — Typical distance between down-conductors',
        caption:
          'MS IEC 62305-3 Table 4 — typical values of distance between down-conductors and between ring conductors according to class of LPS.',
        columns: ['Class of LPS', 'Typical distance (m)'],
        rows: [
          ['I', '10'],
          ['II', '10'],
          ['III', '15'],
          ['IV', '20'],
        ],
        footnote:
          'At least two down-conductors are normally required, distributed around the perimeter (JKR L-S9 / MS IEC 62305-3 Clause 5.3).',
      },
    ],
  };
})();
