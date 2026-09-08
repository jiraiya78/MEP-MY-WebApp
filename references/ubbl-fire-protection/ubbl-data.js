/**
 * UBBL 1984 — Tenth Schedule as amended by UBBL (Amendment) 2021.
 * Table of Requirement for the Fire Alarm System and Fire Extinguishment System.
 */
(function () {
  'use strict';

  window.UBBL_REF = {
    source:
      'Uniform Building By-Laws 1984 (Amendment) 2021 — Tenth Schedule: Table of Requirement for the Fire Alarm System and Fire Extinguishment System [By-law 225(1), 226A, 227, 228, 237, 238, 239].',
    legends: {
      extinguish: [
        { code: 'A', label: 'Automatic sprinkler system (By-law 228; MS 1910)' },
        { code: 'B', label: 'Water spray system' },
        { code: 'C', label: 'Foam system' },
        { code: 'D', label: 'Gaseous system' },
        { code: 'F', label: 'Other automatic extinguishing systems' },
        { code: 'G', label: 'Hose reel system (By-law 226A; MS 1489)' },
        { code: 'H', label: 'Pressurised hydrant system (By-law 225(2); MS 1489)' },
      ],
      alarm: [
        { code: '1', label: 'Automatic fire detection system' },
        { code: '2', label: 'Manual electric fire alarm system (By-law 237; MS 1745)' },
        { code: '3', label: 'Signal indicator alarm system' },
        { code: '4', label: 'Public address system (By-law 239)' },
        { code: '5', label: 'Fireman intercom system or fire command centre (By-laws 238, 239)' },
        { code: '6', label: 'Automatic fire monitoring system (By-law 228A)' },
        { code: '7', label: 'Self-contained smoke detector' },
      ],
    },
    notes: [
      {
        id: '1',
        text:
          'The hazardous area or process area within any building referred to in Group VI or VIII are the following areas: (a) boiler room or associated fuel storage space; (b) repair shop; (c) room or space used for storage of material in quantity deemed hazardous; (d) transformer room or electrical switch room; (e) plant room; (f) flammable liquid processing or refining operation; (g) indoor storage of a flammable liquid; (h) chemical plant, solvent extraction plant, distillation plant or refinery; (i) process equipment, pump room, open tank, dip-tank or mixing tank.',
      },
      {
        id: '2',
        text:
          'The letter in the second column of this Schedule refer to the type of a fixed extinguishing system, as follows: A — automatic sprinkler system; B — water spray system; C — foam system; D — gaseous system; F — other automatic extinguishing systems; G — hose reel system; H — pressurised hydrant system.',
      },
      {
        id: '3',
        text:
          'The figure in the third column of this Schedule refer to the type of a fire alarm system as follow: 1 — automatic fire detection system; 2 — manual electric fire alarm system; 3 — signal indicator alarm system; 4 — public address system; 5 — fireman intercom system or fire command centre; 6 — automatic fire monitoring system; 7 — self-contained smoke detector.',
      },
      {
        id: '4',
        text:
          'Type of emergency illumination: (i) signal point unit; (ii) central battery; (iii) generator. In all cases, the duration of emergency illumination in the event of failure of a normal supply shall not be less than 3 hours.',
      },
      {
        id: '5',
        text:
          'For the purpose of this Schedule, the measurement of height shall be taken from the level of the highest point of fire appliance access to the highest occupied floor level.',
      },
    ],
    scheduleNotes: [
      {
        title: 'Hospital (Group II)',
        text: 'All fire alarm systems within the wards shall be of the signal indicator type.',
      },
      {
        title: 'Hotel (Group III)',
        text:
          'If the hotel is situated at a location that may not be reached within a reasonable time or is inaccessible to required types and number of fire appliances, a higher safety requirement shall be provided as required by the Director General.',
      },
      {
        title: 'Apartment / flat (Group III)',
        text:
          'For Group III(3)(b) or (c), an automatic fire detection system when required shall be confined to the common area only.',
      },
      {
        title: 'Mixed development',
        text:
          'Any purpose group in mixed development (such as combinations of residential and office or shop) shall be considered as part of an overall risk within a complex unless any part of the building is separated completely throughout its height both above and below ground from all other parts by one compartment wall or more in the same continuous vertical plane.',
      },
      {
        title: 'Factory (Group VI)',
        text:
          'Factory in operation after an hour of darkness shall provide emergency lighting as required by the Director General. A special risk, hazardous process or hazardous storage shall provide fire fighting equipment or fire safety installation as required by the Director General.',
      },
    ],
    riserBylaws: [
      {
        bylaw: 'By-law 230 — Dry riser systems',
        clauses: [
          '(1) A dry riser system shall be provided in every building in which the topmost occupied floor is more than 18 metres but less than 30 metres above the fire appliance access level.',
          '(2) The dry riser system shall be designed and installed in accordance with MS 1489.',
          '(3) Hose connection shall be provided in each fire fighting access lobby or adjacent to a fire fighting staircase on every floor.',
        ],
      },
      {
        bylaw: 'By-law 231 — Wet riser systems',
        clauses: [
          '(1) A wet riser system shall be provided in every building in which the topmost occupied floor is more than 30 metres above fire appliance access level.',
          '(2) The wet riser system shall be designed and installed in accordance with MS 1489.',
          '(3) Hose connection shall be provided in each fire fighting access lobby or adjacent to a fire fighting staircase on every floor.',
          '(4) Each stage of the wet riser shall not exceed 150 metres in height and the pressure for each stage shall not exceed 20 bar; in each stage, the height between the topmost and lowest landing valves shall not exceed 75 metres and be provided with its own pump set.',
        ],
      },
      {
        bylaw: 'By-law 197A(3) — Fire fighting access lobby (related)',
        clauses: [
          'A fire fighting access lobby shall be directly accessible from a fire fighting staircase and a fire lift, and contain a dry riser or wet riser provided at every floor level, within 45 metres coverage from a fire fighting access lobby door.',
        ],
      },
    ],
    openCriteria: [
      {
        title: 'Open structure',
        items: [
          'Total surface area of openings shall not be less than 40% of the total perimeter wall area enclosing a floor or compartment.',
          'Openings shaped and located so total length in plan is not less than 50% of the perimeter of the floor or compartment.',
        ],
      },
      {
        title: 'Open corridor',
        items: [
          'Total surface area of openings shall not be less than 25% of the total perimeter wall area enclosing a balcony.',
          'Openings shaped and located so total length in plan is not less than 50% of the perimeter of the balcony.',
        ],
      },
      {
        title: 'Open sided',
        items: ['All sides shall be opened.'],
      },
      {
        title: 'Definition of “opening”',
        items: [
          'Opened to the outside, unenclosed space or permitted air-well.',
          'Individual opening with surface area less than 600 mm² or width less than 25 mm shall not be regarded as an opening for this purpose.',
        ],
      },
    ],
    steps: [
      'Identify purpose group and occupancy type (Fifth Schedule purpose groups).',
      'Match storeys, height, floor area, rooms or compartment criteria to the Tenth Schedule row.',
      'Read fixed extinguishing codes (Note 2: A–H) and fire alarm codes (Note 3: 1–7).',
      'Apply schedule notes and any Director General / BOMBA special requirements.',
      'Check riser requirements separately: dry riser (By-law 230) for topmost occupied floor > 18 m and < 30 m; wet riser (By-law 231) for > 30 m — both per MS 1489.',
      'Cross-check related by-laws: hose reels (226A), sprinklers (228), hydrants (225(2)), fire alarm (237), fire command centre (238), voice communication (239).',
    ],
    rows: [
      { group: 'I. Small Residential', occupancy: 'Private dwelling ≤ 2 storeys — terrace / semi-detached / detached', criteria: 'All types', extinguish: '—', alarm: '—', notes: '' },
      { group: 'I. Small Residential', occupancy: 'Private dwelling > 2 storeys', criteria: 'All types', extinguish: '—', alarm: '7', notes: '' },

      { group: 'II. Institutional', occupancy: 'Education — instructional only, open corridor', criteria: '≤ 2 storeys', extinguish: '—', alarm: '—', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — instructional only, open corridor', criteria: '3–5 storeys', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — instructional only, open corridor', criteria: '≥ 6 storeys', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — instructional only, other design', criteria: '< 500 m²/floor', extinguish: '—', alarm: '—', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — instructional only, other design', criteria: '500–1,000 m²/floor', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — instructional only, other design', criteria: '1,001–2,000 m²/floor or 18–30 m height', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — instructional only, other design', criteria: '> 2,000 m²/floor or > 30 m height', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — canteen / kitchen detached', criteria: 'Detached', extinguish: '—', alarm: '—', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — laboratory / workshop', criteria: '< 1,000 m² total', extinguish: '—', alarm: '—', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — laboratory / workshop', criteria: '1,000–2,000 m² total', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — laboratory / workshop', criteria: '> 2,000 m² total', extinguish: 'A & G', alarm: '2, 5 & 6', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — library', criteria: '< 500 m² total', extinguish: '—', alarm: '—', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — library', criteria: '500–1,000 m² total', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — library', criteria: '1,001–2,000 m² total', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — library', criteria: '> 2,000 m² total', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — detached multi-purpose hall', criteria: 'Single storey < 2,000 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — detached multi-purpose hall', criteria: '≥ 2 storeys or > 2,000 m²', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — detached multi-purpose hall, central A/C', criteria: '> 2,000 m² total', extinguish: 'A & G', alarm: '2 & 6', notes: '' },
      { group: 'II. Institutional', occupancy: 'Education — institution in commercial complex', criteria: 'Within complex', extinguish: '—', alarm: '—', notes: 'Overall risk' },
      { group: 'II. Institutional', occupancy: 'Hospital / nursing — clinic (day care)', criteria: '< 750 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'II. Institutional', occupancy: 'Hospital / nursing — clinic (day care)', criteria: '51–1,000 m²', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Hospital / nursing — clinic (day care)', criteria: '1,001–2,000 m²', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'II. Institutional', occupancy: 'Hospital / nursing — clinic (day care)', criteria: '> 2,000 m²', extinguish: 'A & G', alarm: '2 & 6', notes: '' },
      { group: 'II. Institutional', occupancy: 'Hospital — patient accommodation in commercial complex', criteria: 'Within complex', extinguish: '—', alarm: '—', notes: 'Overall risk' },
      { group: 'II. Institutional', occupancy: 'Hospital — patient accommodation, single storey', criteria: '< 750 m²', extinguish: 'G', alarm: '2', notes: 'Ward: signal indicator' },
      { group: 'II. Institutional', occupancy: 'Hospital — patient accommodation, single storey', criteria: '751–1,000 m²', extinguish: 'G', alarm: '1 & 3', notes: 'Ward: signal indicator' },
      { group: 'II. Institutional', occupancy: 'Hospital — patient accommodation, single storey', criteria: '> 1,000 m²', extinguish: 'A & G', alarm: '2, 3, 4, 5 & 6', notes: 'Ward: signal indicator' },
      { group: 'II. Institutional', occupancy: 'Hospital — patient accommodation, ≥ 2 storeys', criteria: '< 750 m²', extinguish: 'G', alarm: '2', notes: 'Ward: signal indicator' },
      { group: 'II. Institutional', occupancy: 'Hospital — patient accommodation, ≥ 2 storeys', criteria: '751–1,000 m²', extinguish: 'G', alarm: '1 & 3', notes: 'Ward: signal indicator' },
      { group: 'II. Institutional', occupancy: 'Hospital — patient accommodation, ≥ 2 storeys', criteria: '> 1,000 m²', extinguish: 'A & G', alarm: '2, 3, 4, 5 & 6', notes: 'Ward: signal indicator' },

      { group: 'III. Other Residential', occupancy: 'Hotel — open corridor, 2–3 storeys', criteria: '≤ 50 rooms/block', extinguish: '—', alarm: '1 & 2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel — open corridor, 2–3 storeys', criteria: '> 50 rooms/block', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel — open corridor, ≥ 4 storeys', criteria: '≤ 100 rooms/block', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel — open corridor, ≥ 4 storeys', criteria: '> 100 rooms/block', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel — other design, 2–3 storeys', criteria: '< 20 rooms/block', extinguish: '—', alarm: '1 & 2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel — other design, 2–3 storeys', criteria: '20–100 rooms/block', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel — other design, 2–3 storeys', criteria: '> 100 rooms/block', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel — other design, ≥ 4 storeys', criteria: '< 50 rooms/block', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel — other design, ≥ 4 storeys', criteria: '≥ 50 rooms/block', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hotel above shop or office', criteria: 'Combined occupancy', extinguish: '—', alarm: '—', notes: 'Not less than overall risk; Note 3-1 & 2' },
      { group: 'III. Other Residential', occupancy: 'Hostel / dormitory', criteria: '≤ 2 storeys', extinguish: '—', alarm: '—', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hostel — open corridor', criteria: '3–5 storeys', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hostel — open corridor', criteria: '6–10 storeys; ≤ 5,000 m² total', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hostel — open corridor', criteria: '> 10 storeys or > 5,000 m² total', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hostel — other design', criteria: '3–5 storeys; ≤ 3,000 m² total', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Hostel — other design', criteria: '> 5 storeys or > 3,000 m² total', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Apartment / flat', criteria: '≤ 5 storeys', extinguish: '—', alarm: '7', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Apartment — open corridor', criteria: '6–40 storeys or < 120 m height', extinguish: 'G', alarm: '2, 5 & 7', notes: 'Detection: common area only' },
      { group: 'III. Other Residential', occupancy: 'Apartment — open corridor', criteria: '> 40 storeys or ≥ 120 m height', extinguish: 'A & G', alarm: '2, 5 & 6', notes: 'Detection: common area only' },
      { group: 'III. Other Residential', occupancy: 'Apartment — internal core', criteria: '6–10 storeys or < 30 m height', extinguish: 'G', alarm: '2 & 7', notes: 'Detection: common area only' },
      { group: 'III. Other Residential', occupancy: 'Apartment — internal core', criteria: '11–40 storeys or < 120 m height', extinguish: 'G', alarm: '2, 5 & 7', notes: 'Detection: common area only' },
      { group: 'III. Other Residential', occupancy: 'Apartment — internal core', criteria: '> 40 storeys or ≥ 120 m height', extinguish: 'A & G', alarm: '2, 5 & 6', notes: 'Detection: common area only' },
      { group: 'III. Other Residential', occupancy: 'Service apartment', criteria: '≤ 10 storeys or < 30 m height', extinguish: 'G', alarm: '2, 5 & 7', notes: '' },
      { group: 'III. Other Residential', occupancy: 'Service apartment', criteria: '> 10 storeys or ≥ 30 m height', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },

      { group: 'IV. Office', occupancy: 'Office', criteria: '≤ 4 storeys or < 1,000 m² total GFA', extinguish: '—', alarm: '—', notes: '' },
      { group: 'IV. Office', occupancy: 'Office', criteria: '≥ 5 storeys or > 1,000 m² total GFA', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'IV. Office', occupancy: 'Office', criteria: '> 18 m height and < 10,000 m² total GFA', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'IV. Office', occupancy: 'Office', criteria: '≥ 30 m height or > 10,000 m² total GFA', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },

      { group: 'V. Shop', occupancy: 'Shop — separate compartment', criteria: '≤ 250 m²/floor; < 4½ storeys or < 15 m height', extinguish: '—', alarm: '—', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop — separate compartment with residential/office above', criteria: '< 4½ storeys or < 15 m height', extinguish: '—', alarm: '—', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop — single storey', criteria: '< 1,000 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop — single storey', criteria: '1,000–2,000 m²', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop — single storey', criteria: '> 2,000 m²', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop — ≥ 2 storeys', criteria: '< 750 m² total', extinguish: '—', alarm: '—', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop — ≥ 2 storeys', criteria: '750–1,000 m² total', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop — ≥ 2 storeys', criteria: '1,001–3,000 m² total', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop — ≥ 2 storeys', criteria: '> 3,000 m² total', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'V. Shop', occupancy: 'Hawker centre / food court / wet or dry market', criteria: 'Detached open structure < 2,000 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'V. Shop', occupancy: 'Hawker centre / food court / wet or dry market', criteria: '> 2,000 m²', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'V. Shop', occupancy: 'Shop + hotel or shop + office', criteria: 'Combined occupancy', extinguish: '—', alarm: '—', notes: 'Highest risk requirement' },

      { group: 'VI. Factory', occupancy: 'Single storey detached / semi-D / terrace', criteria: '< 750 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VI. Factory', occupancy: 'Single storey detached / semi-D / terrace', criteria: '750–1,000 m²', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'VI. Factory', occupancy: 'Single storey detached / semi-D / terrace', criteria: '1,001–2,000 m²', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'VI. Factory', occupancy: 'Single storey detached / semi-D / terrace', criteria: '> 2,000 m²', extinguish: 'A & G', alarm: '2, 4 & 6', notes: '' },
      { group: 'VI. Factory', occupancy: 'Open structure — steel/metal fabrication (low risk)', criteria: 'As listed', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VI. Factory', occupancy: 'Open structure — sawmill', criteria: 'As listed', extinguish: 'G & H', alarm: '2', notes: '' },
      { group: 'VI. Factory', occupancy: 'Open structure — steel mill', criteria: 'As listed', extinguish: 'G & H', alarm: '2', notes: '' },
      { group: 'VI. Factory', occupancy: '≥ 2 storeys, separate compartment per floor', criteria: '< 500 m²/floor', extinguish: '—', alarm: '2', notes: '' },
      { group: 'VI. Factory', occupancy: '≥ 2 storeys, separate compartment per floor', criteria: '500–1,000 m²/floor', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'VI. Factory', occupancy: '≥ 2 storeys, separate compartment per floor', criteria: '> 1,000 m²/floor', extinguish: 'A & G', alarm: '2, 5 & 6', notes: '' },
      { group: 'VI. Factory', occupancy: 'Flatted factory block (≥ 2 storeys)', criteria: '< 500 m²/floor', extinguish: '—', alarm: '2', notes: '' },
      { group: 'VI. Factory', occupancy: 'Flatted factory block (≥ 2 storeys)', criteria: '500–1,000 m²/floor', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'VI. Factory', occupancy: 'Flatted factory block (≥ 2 storeys)', criteria: '> 1,000 m²/floor or > 7,000 m³/compartment', extinguish: 'A & G', alarm: '2, 5 & 6', notes: '' },
      { group: 'VI. Factory', occupancy: 'Vehicle assembly plant', criteria: '< 1,000 m² total', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VI. Factory', occupancy: 'Vehicle assembly plant', criteria: '1,000–2,000 m² total', extinguish: '—', alarm: '2', notes: '' },
      { group: 'VI. Factory', occupancy: 'Vehicle assembly plant', criteria: '2,001–5,000 m² total', extinguish: 'G & H', alarm: '1 & 2', notes: '' },
      { group: 'VI. Factory', occupancy: 'Vehicle assembly plant', criteria: '> 5,000 m² total', extinguish: 'A, G & H', alarm: '2, 5 & 6', notes: '' },
      { group: 'VI. Factory', occupancy: 'Special structure — palm oil mill, refinery, sugar mill, cement works', criteria: 'Complex', extinguish: 'G & H', alarm: '2', notes: '1' },
      { group: 'VI. Factory', occupancy: 'Special structure — wet process', criteria: 'As assessed', extinguish: 'G', alarm: '2', notes: '1' },
      { group: 'VI. Factory', occupancy: 'Special structure — hazardous process', criteria: 'As assessed', extinguish: 'A, B, C, D, F, G & H', alarm: '1, 2, 3, 4, 5 & 6', notes: '1, 2' },

      { group: 'VII. Assembly', occupancy: 'Below exit discharge level', criteria: '> 1,000 m² total', extinguish: 'A & G', alarm: '2 & 6', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Convention / community centre / club / exhibition / museum / gallery', criteria: '≤ 1,000 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Convention / community centre / club / exhibition / museum / gallery', criteria: '1,001–2,000 m²', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Convention / community centre / club / exhibition / museum / gallery', criteria: '> 2,000 m²', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Theatre / cinema / concert hall / auditorium', criteria: '≤ 1,000 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Theatre / cinema / concert hall / auditorium', criteria: '1,000–2,000 m²', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Theatre / cinema / concert hall / auditorium', criteria: '> 2,000 m²', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Amusement centre', criteria: '≤ 1,000 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Amusement centre', criteria: '1,000–2,000 m²', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Amusement centre', criteria: '> 2,000 m²', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Bus / ferry / train terminal / airport', criteria: '≤ 1,000 m²', extinguish: '—', alarm: '2', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Bus / ferry / train terminal / airport', criteria: '1,000–2,000 m²', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Bus / ferry / train terminal / airport', criteria: '> 2,000 m²', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'VII. Assembly', occupancy: 'Place of worship (religious purpose only)', criteria: 'All sizes', extinguish: '—', alarm: '—', notes: '' },

      { group: 'VIII. Storage & General', occupancy: 'Open car park above ground', criteria: 'Single storey or < 750 m²/floor', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Open car park above ground', criteria: '≥ 2 storeys or ≥ 750 m²/floor', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Enclosed / underground car park', criteria: '< 2,000 m² total', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Enclosed / underground car park', criteria: '> 2,000 m² total', extinguish: 'A & G', alarm: '2, 4, 5 & 6', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Automated multilevel car park', criteria: 'All', extinguish: 'A & G', alarm: '2, 5 & 6', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — non-combustible product, single storey', criteria: '< 2,000 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — non-combustible product, single storey', criteria: '> 2,000 m²', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — non-combustible product, ≥ 2 storeys', criteria: 'All', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — combustible, open sided', criteria: '> 1,000 m²', extinguish: 'G', alarm: '2', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — combustible, single storey', criteria: '< 250 m²', extinguish: '—', alarm: '—', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — combustible, single storey', criteria: '250–500 m²', extinguish: '—', alarm: '2', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — combustible, single storey', criteria: '501–1,000 m² and ≤ 7,000 m³', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — combustible, single storey', criteria: '1,001–10,000 m² and 7,001–70,000 m³', extinguish: 'A & G', alarm: '2 & 6', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — combustible, single storey', criteria: '> 10,000 m² or > 70,000 m³', extinguish: 'H, A & G', alarm: '2 & 6', notes: '1' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — combustible, ≥ 2 storeys', criteria: '< 1,000 m² or ≤ 7,000 m³', extinguish: 'G', alarm: '1 & 2', notes: '' },
      { group: 'VIII. Storage & General', occupancy: 'Warehouse — combustible, ≥ 2 storeys', criteria: '> 1,000 m² or > 7,000 m³', extinguish: 'A & G', alarm: '2 & 6', notes: '' },
    ],
  };
})();
