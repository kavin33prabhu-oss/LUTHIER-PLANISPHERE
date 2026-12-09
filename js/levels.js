/**
 * Level Definitions — All 10 Progressive Acoustic Workshop Stages
 */

export const LEVELS = [
  // LEVEL 1 – First Resonance (Beginner)
  {
    number: 1,
    title: 'First Resonance',
    difficulty: 'Beginner',
    objectiveText: 'Align the Planisphere wheel to reveal Lyra and enter the Sky Portal.',
    worldWidth: 1280,
    worldHeight: 720,
    parTime: 60,
    starThresholds: { two: 1800, three: 2400 },
    playerStart: { x: 170, y: 360 },
    battery: {
      movement: 100,
      planisphere: 50,
      movementRegenRate: 18,
    },
    floorHints: [
      { x: 220, y: 270, text: 'Move: WASD or Arrow Keys' },
      { x: 560, y: 500, text: 'Approach Wheel: [Q / R] Rotate • [E] or Click Core to Activate' },
      { x: 1030, y: 470, text: 'Enter the Sky Portal once lit' },
    ],
    walls: [
      { x: 340, y: 120, w: 180, h: 48 },
      { x: 340, y: 552, w: 180, h: 48 },
      { x: 760, y: 120, w: 180, h: 48 },
      { x: 760, y: 552, w: 180, h: 48 },
    ],
    machines: [
      {
        id: 'm1_lyra',
        name: 'Lyra Soundwheel',
        x: 560,
        y: 360,
        energyCost: 0,
        constellationId: 'c1_lyra',
        rings: [
          {
            label: 'Outer Fret',
            slots: ['lyra', 'cygnus', 'orion', 'vela'],
            startIndex: 2,
            targetSymbol: 'lyra',
          },
        ],
      },
    ],
    constellations: [
      {
        id: 'c1_lyra',
        patternKey: 'lyra',
        machineIds: ['m1_lyra'],
        x: 760,
        y: 250,
      },
    ],
    portal: { x: 1060, y: 360 },
    collectibles: [
      { type: 'crystal', x: 430, y: 230 },
      { type: 'crystal', x: 850, y: 490 },
      { type: 'fragment', x: 430, y: 635 },
    ],
    tensionStrings: [],
    rotors: [],
    platforms: [],
    abyssZones: [],
  },

  // LEVEL 2 – Dual Frequencies (Easy)
  {
    number: 2,
    title: 'Dual Frequencies',
    difficulty: 'Easy',
    objectiveText: 'Collect Energy Crystals to power Battery B, align both rings, and reach the portal.',
    worldWidth: 1280,
    worldHeight: 720,
    parTime: 75,
    starThresholds: { two: 2000, three: 2650 },
    playerStart: { x: 150, y: 360 },
    battery: {
      movement: 100,
      planisphere: 10, // Teaches Battery B crystal collection!
      movementRegenRate: 16,
    },
    floorHints: [
      { x: 250, y: 180, text: 'SPACE: High-Speed Dash (Uses Battery A)' },
      { x: 640, y: 530, text: 'Collect Cyan Crystals to charge Battery B (needed: 25B)' },
      { x: 410, y: 470, text: 'Avoid Dissonant Red Strings!' },
    ],
    walls: [
      { x: 300, y: 260, w: 46, h: 200 },
      { x: 520, y: 80, w: 220, h: 42 },
      { x: 520, y: 598, w: 220, h: 42 },
      { x: 900, y: 220, w: 46, h: 120 },
      { x: 900, y: 390, w: 46, h: 120 },
    ],
    machines: [
      {
        id: 'm2_cygnus',
        name: 'Cygnus Dual-Wheel',
        x: 630,
        y: 360,
        energyCost: 25,
        constellationId: 'c2_cygnus',
        rings: [
          {
            label: 'Outer Fret',
            slots: ['lyra', 'cygnus', 'orion', 'vela', 'draco', 'aquila'],
            startIndex: 4,
            targetSymbol: 'cygnus',
          },
          {
            label: 'Inner Fret',
            slots: ['vela', 'orion', 'cygnus', 'lyra', 'aquila', 'draco'],
            startIndex: 0,
            targetSymbol: 'orion',
          },
        ],
      },
    ],
    constellations: [
      {
        id: 'c2_cygnus',
        patternKey: 'cygnus',
        machineIds: ['m2_cygnus'],
        x: 780,
        y: 230,
      },
    ],
    portal: { x: 1100, y: 360 },
    collectibles: [
      { type: 'crystal', x: 410, y: 155 },
      { type: 'crystal', x: 410, y: 565 },
      { type: 'crystal', x: 980, y: 165 },
      { type: 'fragment', x: 980, y: 555 },
    ],
    tensionStrings: [
      { x1: 346, y1: 360, x2: 500, y2: 360 },
      { x1: 923, y1: 70, x2: 923, y2: 220 },
    ],
    rotors: [],
    platforms: [],
    abyssZones: [],
  },

  // LEVEL 3 – Broken Harmonics (Easy–Medium)
  {
    number: 3,
    title: 'Broken Harmonics',
    difficulty: 'Easy–Medium',
    objectiveText: 'Align the 3-ring interconnected wheel and secondary wheel, then enter the portal.',
    worldWidth: 1280,
    worldHeight: 720,
    parTime: 90,
    starThresholds: { two: 2500, three: 3400 },
    playerStart: { x: 110, y: 360 },
    battery: {
      movement: 100,
      planisphere: 15,
      movementRegenRate: 13,
    },
    floorHints: [
      { x: 430, y: 505, text: 'Outer Ring shifts Middle Ring! Align Outer first, then Middle & Inner.' },
    ],
    walls: [
      { x: 240, y: 70, w: 42, h: 210 },
      { x: 240, y: 440, w: 42, h: 210 },
      { x: 640, y: 270, w: 42, h: 180 },
      { x: 980, y: 70, w: 42, h: 200 },
      { x: 980, y: 450, w: 42, h: 200 },
    ],
    machines: [
      {
        id: 'm3_orion',
        name: 'Harmonic Tri-Wheel',
        x: 430,
        y: 360,
        energyCost: 20,
        constellationId: 'c3_orion',
        rings: [
          {
            label: 'Outer (Coupled)',
            slots: ['lyra', 'cygnus', 'orion', 'vela', 'draco', 'aquila'],
            startIndex: 5,
            targetSymbol: 'orion',
            coupled: [{ ringIndex: 1, delta: 1 }],
          },
          {
            label: 'Middle Fret',
            slots: ['orion', 'vela', 'draco', 'aquila', 'lyra', 'cygnus'],
            startIndex: 1,
            targetSymbol: 'lyra',
          },
          {
            label: 'Inner Core',
            slots: ['cygnus', 'aquila', 'orion', 'draco', 'vela', 'lyra'],
            startIndex: 4,
            targetSymbol: 'aquila',
          },
        ],
      },
      {
        id: 'm3_vela',
        name: 'Vela Sub-Wheel',
        x: 820,
        y: 540,
        energyCost: 20,
        constellationId: 'c3_vela',
        rings: [
          {
            label: 'Outer Fret',
            slots: ['vela', 'draco', 'lyra', 'cygnus', 'orion', 'aquila'],
            startIndex: 3,
            targetSymbol: 'vela',
          },
          {
            label: 'Inner Fret',
            slots: ['draco', 'vela', 'aquila', 'orion', 'cygnus', 'lyra'],
            startIndex: 0,
            targetSymbol: 'orion',
          },
        ],
      },
    ],
    constellations: [
      { id: 'c3_orion', patternKey: 'orion', machineIds: ['m3_orion'], x: 430, y: 165 },
      { id: 'c3_vela', patternKey: 'vela', machineIds: ['m3_vela'], x: 820, y: 190 },
    ],
    portal: { x: 1150, y: 360 },
    collectibles: [
      { type: 'crystal', x: 160, y: 120 },
      { type: 'crystal', x: 160, y: 600 },
      { type: 'crystal', x: 820, y: 360 },
      { type: 'fragment', x: 1140, y: 120 },
    ],
    tensionStrings: [
      { x1: 560, y1: 110, x2: 560, y2: 260, moveX: 0, moveY: 90, speed: 1.5, phase: 0 },
      { x1: 710, y1: 420, x2: 940, y2: 420, moveX: 0, moveY: 45, speed: 1.8, phase: 1.4 },
    ],
    rotors: [
      { cx: 820, cy: 330, length: 76, angularSpeed: 1.15, blades: 2, phase: 0 },
    ],
    platforms: [],
    abyssZones: [],
  },

  // LEVEL 4 – The Tension Workshop (Medium)
  {
    number: 4,
    title: 'The Tension Workshop',
    difficulty: 'Medium',
    objectiveText: 'Time your dashes through narrow tension passages to activate both wing machines.',
    worldWidth: 1400,
    worldHeight: 800,
    parTime: 105,
    starThresholds: { two: 2700, three: 3700 },
    playerStart: { x: 700, y: 400 },
    battery: {
      movement: 100,
      planisphere: 20,
      movementRegenRate: 11,
      dashCost: 26,
    },
    floorHints: [
      { x: 700, y: 485, text: 'Dash between pulsing red string waves in the narrow corridors!' },
    ],
    walls: [
      // Narrow West Corridor
      { x: 340, y: 140, w: 220, h: 190 },
      { x: 340, y: 470, w: 220, h: 190 },
      // Narrow East Corridor
      { x: 840, y: 140, w: 220, h: 190 },
      { x: 840, y: 470, w: 220, h: 190 },
      // Center sanctuary dividers
      { x: 610, y: 140, w: 180, h: 42 },
      { x: 610, y: 618, w: 180, h: 42 },
    ],
    machines: [
      {
        id: 'm4_draco',
        name: 'West Draco Wheel',
        x: 180,
        y: 400,
        energyCost: 25,
        constellationId: 'c4_draco',
        rings: [
          {
            label: 'Outer Fret',
            slots: ['lyra', 'cygnus', 'orion', 'vela', 'draco', 'aquila'],
            startIndex: 1,
            targetSymbol: 'draco',
            coupled: [{ ringIndex: 1, delta: -1 }],
          },
          {
            label: 'Inner Fret',
            slots: ['draco', 'aquila', 'cygnus', 'lyra', 'vela', 'orion'],
            startIndex: 4,
            targetSymbol: 'cygnus',
          },
        ],
      },
      {
        id: 'm4_aquila',
        name: 'East Aquila Wheel',
        x: 1220,
        y: 400,
        energyCost: 25,
        constellationId: 'c4_aquila',
        rings: [
          {
            label: 'Outer Fret',
            slots: ['aquila', 'cassiopeia', 'lyra', 'orion', 'draco', 'vela'],
            startIndex: 3,
            targetSymbol: 'aquila',
          },
          {
            label: 'Middle Fret',
            slots: ['vela', 'draco', 'orion', 'aquila', 'cygnus', 'lyra'],
            startIndex: 0,
            targetSymbol: 'vela',
            coupled: [{ ringIndex: 2, delta: 1 }],
          },
          {
            label: 'Core Fret',
            slots: ['lyra', 'cygnus', 'orion', 'vela', 'draco', 'aquila'],
            startIndex: 2,
            targetSymbol: 'lyra',
          },
        ],
      },
    ],
    constellations: [
      { id: 'c4_draco', patternKey: 'draco', machineIds: ['m4_draco'], x: 180, y: 170 },
      { id: 'c4_aquila', patternKey: 'aquila', machineIds: ['m4_aquila'], x: 1220, y: 170 },
    ],
    portal: { x: 700, y: 245 },
    collectibles: [
      { type: 'crystal', x: 450, y: 400 },
      { type: 'crystal', x: 950, y: 400 },
      { type: 'crystal', x: 180, y: 630 },
      { type: 'crystal', x: 1220, y: 630 },
      { type: 'fragment', x: 700, y: 710 },
      { type: 'bonus_piece', x: 700, y: 80 },
    ],
    tensionStrings: [
      // Pulsing gates inside narrow west & east corridors
      { x1: 380, y1: 332, x2: 380, y2: 468, cycleOn: 1.4, cycleOff: 1.6, phase: 0 },
      { x1: 520, y1: 332, x2: 520, y2: 468, cycleOn: 1.4, cycleOff: 1.6, phase: 1.5 },
      { x1: 880, y1: 332, x2: 880, y2: 468, cycleOn: 1.4, cycleOff: 1.6, phase: 0.4 },
      { x1: 1020, y1: 332, x2: 1020, y2: 468, cycleOn: 1.4, cycleOff: 1.6, phase: 1.9 },
      // Sweeping tension barriers guarding wing alcoves
      { x1: 80, y1: 275, x2: 280, y2: 275, moveX: 0, moveY: 50, speed: 1.8, phase: 0 },
      { x1: 1120, y1: 525, x2: 1320, y2: 525, moveX: 0, moveY: 50, speed: 1.8, phase: 1.2 },
    ],
    rotors: [],
    platforms: [],
    abyssZones: [],
  },

  // LEVEL 5 – Celestial Rotation (Medium)
  {
    number: 5,
    title: 'Celestial Rotation',
    difficulty: 'Medium',
    objectiveText: 'Ride moving soundboard platforms, reveal 3 constellations (watch the timed anchor!), and enter the central portal.',
    worldWidth: 1500,
    worldHeight: 880,
    parTime: 120,
    starThresholds: { two: 3100, three: 4300 },
    playerStart: { x: 750, y: 740 },
    battery: {
      movement: 100,
      planisphere: 30,
      movementRegenRate: 13,
    },
    floorHints: [
      { x: 750, y: 660, text: 'Ride moving platforms across the Acoustic Abyss!' },
      { x: 750, y: 245, text: 'Timed Wheel (45s): Activate West & East before or right after!' },
    ],
    walls: [
      { x: 640, y: 370, w: 40, h: 140 },
      { x: 820, y: 370, w: 40, h: 140 },
    ],
    abyssZones: [
      // Left chasm separating center island from west island
      { x: 380, y: 120, w: 170, h: 640 },
      // Right chasm separating center island from east island
      { x: 950, y: 120, w: 170, h: 640 },
    ],
    platforms: [
      { x: 405, y: 210, w: 120, h: 96, moveX: 0, moveY: 110, speed: 1.15, phase: 0 },
      { x: 405, y: 540, w: 120, h: 96, moveX: 0, moveY: -100, speed: 1.25, phase: 1.2 },
      { x: 975, y: 210, w: 120, h: 96, moveX: 0, moveY: 110, speed: 1.2, phase: 0.7 },
      { x: 975, y: 540, w: 120, h: 96, moveX: 0, moveY: -100, speed: 1.1, phase: 2.1 },
    ],
    machines: [
      {
        id: 'm5_west',
        name: 'West Lyra Tri-Wheel',
        x: 190,
        y: 440,
        energyCost: 25,
        constellationId: 'c5_lyra',
        rings: [
          { label: 'Outer', slots: ['lyra', 'cygnus', 'orion', 'vela', 'draco', 'aquila'], startIndex: 3, targetSymbol: 'lyra' },
          { label: 'Middle', slots: ['orion', 'vela', 'draco', 'aquila', 'lyra', 'cygnus'], startIndex: 0, targetSymbol: 'aquila', coupled: [{ ringIndex: 2, delta: 1 }] },
          { label: 'Inner', slots: ['cygnus', 'orion', 'vela', 'lyra', 'aquila', 'draco'], startIndex: 2, targetSymbol: 'vela' },
        ],
      },
      {
        id: 'm5_east',
        name: 'East Cassiopeia Wheel',
        x: 1310,
        y: 440,
        energyCost: 25,
        constellationId: 'c5_cass',
        rings: [
          { label: 'Outer', slots: ['cassiopeia', 'lyra', 'cygnus', 'orion', 'vela', 'draco'], startIndex: 4, targetSymbol: 'cassiopeia', coupled: [{ ringIndex: 1, delta: 1 }] },
          { label: 'Middle', slots: ['draco', 'cassiopeia', 'aquila', 'lyra', 'orion', 'vela'], startIndex: 2, targetSymbol: 'lyra' },
          { label: 'Inner', slots: ['vela', 'orion', 'cygnus', 'cassiopeia', 'draco', 'aquila'], startIndex: 0, targetSymbol: 'cygnus' },
        ],
      },
      {
        id: 'm5_north',
        name: 'North Timed Resonator',
        x: 750,
        y: 165,
        energyCost: 20,
        timedDuration: 45,
        constellationId: 'c5_orion',
        rings: [
          { label: 'Outer', slots: ['orion', 'lyra', 'cygnus', 'vela', 'draco', 'aquila'], startIndex: 3, targetSymbol: 'orion' },
          { label: 'Inner', slots: ['aquila', 'draco', 'vela', 'orion', 'cygnus', 'lyra'], startIndex: 1, targetSymbol: 'draco' },
        ],
      },
    ],
    constellations: [
      { id: 'c5_lyra', patternKey: 'lyra', machineIds: ['m5_west'], x: 190, y: 200 },
      { id: 'c5_cass', patternKey: 'cassiopeia', machineIds: ['m5_east'], x: 1310, y: 200 },
      { id: 'c5_orion', patternKey: 'orion', machineIds: ['m5_north'], x: 750, y: 280 },
    ],
    portal: { x: 750, y: 440 },
    collectibles: [
      { type: 'crystal', x: 190, y: 660 },
      { type: 'crystal', x: 1310, y: 660 },
      { type: 'crystal', x: 750, y: 585 },
      { type: 'fragment', x: 190, y: 90 },
      { type: 'bonus_piece', x: 1310, y: 90 },
    ],
    tensionStrings: [
      { x1: 600, y1: 270, x2: 600, y2: 610, cycleOn: 1.5, cycleOff: 1.7, phase: 0 },
      { x1: 900, y1: 270, x2: 900, y2: 610, cycleOn: 1.5, cycleOff: 1.7, phase: 0.9 },
    ],
    rotors: [
      { cx: 190, cy: 560, length: 70, angularSpeed: 1.35, blades: 2, phase: 0 },
      { cx: 1310, cy: 560, length: 70, angularSpeed: -1.35, blades: 2, phase: 1.0 },
    ],
  },

  // LEVEL 6 – Echoes of the Fretboard (Medium–Hard)
  {
    number: 6,
    title: 'Echoes of the Fretboard',
    difficulty: 'Medium–Hard',
    objectiveText: 'Synchronize and activate the 3 machines in order (Alpha → Beta → Gamma) while conserving Battery B.',
    worldWidth: 1440,
    worldHeight: 840,
    parTime: 125,
    starThresholds: { two: 3300, three: 4500 },
    playerStart: { x: 140, y: 420 },
    battery: {
      movement: 100,
      planisphere: 15,
      movementRegenRate: 12,
    },
    floorHints: [
      { x: 360, y: 315, text: '1. Activate Alpha (Syncs Beta)' },
      { x: 720, y: 575, text: '2. Activate Beta (Syncs Gamma)' },
      { x: 1080, y: 315, text: '3. Activate Gamma → Open Portal' },
    ],
    walls: [
      { x: 520, y: 80, w: 40, h: 250 },
      { x: 520, y: 510, w: 40, h: 250 },
      { x: 880, y: 80, w: 40, h: 250 },
      { x: 880, y: 510, w: 40, h: 250 },
    ],
    machines: [
      {
        id: 'm6_alpha',
        name: 'Alpha Resonator (1st)',
        x: 340,
        y: 220,
        energyCost: 25,
        constellationId: 'c6_cygnus',
        rings: [
          {
            label: 'Sync Outer',
            slots: ['cygnus', 'lyra', 'orion', 'vela', 'draco', 'aquila'],
            startIndex: 4,
            targetSymbol: 'cygnus',
            syncToMachines: [{ machineId: 'm6_beta', ringIndex: 0, delta: 1 }],
          },
          {
            label: 'Inner Fret',
            slots: ['vela', 'orion', 'cygnus', 'lyra', 'aquila', 'draco'],
            startIndex: 2,
            targetSymbol: 'lyra',
          },
        ],
      },
      {
        id: 'm6_beta',
        name: 'Beta Resonator (2nd)',
        x: 720,
        y: 620,
        energyCost: 25,
        requiredMachineIds: ['m6_alpha'],
        constellationId: 'c6_draco',
        rings: [
          {
            label: 'Sync Outer',
            slots: ['draco', 'aquila', 'cassiopeia', 'lyra', 'orion', 'vela'],
            startIndex: 2,
            targetSymbol: 'draco',
            syncToMachines: [{ machineId: 'm6_gamma', ringIndex: 0, delta: -1 }],
          },
          {
            label: 'Middle Fret',
            slots: ['lyra', 'cygnus', 'orion', 'vela', 'draco', 'aquila'],
            startIndex: 5,
            targetSymbol: 'orion',
            coupled: [{ ringIndex: 2, delta: 1 }],
          },
          {
            label: 'Inner Fret',
            slots: ['aquila', 'draco', 'vela', 'orion', 'cygnus', 'lyra'],
            startIndex: 1,
            targetSymbol: 'aquila',
          },
        ],
      },
      {
        id: 'm6_gamma',
        name: 'Gamma Resonator (3rd)',
        x: 1080,
        y: 220,
        energyCost: 25,
        requiredMachineIds: ['m6_beta'],
        constellationId: 'c6_aquila',
        rings: [
          {
            label: 'Sync Outer',
            slots: ['aquila', 'cygnus', 'orion', 'vela', 'draco', 'lyra'],
            startIndex: 3,
            targetSymbol: 'aquila',
          },
          {
            label: 'Middle Fret',
            slots: ['cassiopeia', 'lyra', 'draco', 'aquila', 'vela', 'orion'],
            startIndex: 4,
            targetSymbol: 'cassiopeia',
            coupled: [{ ringIndex: 2, delta: 1 }],
          },
          {
            label: 'Core Fret',
            slots: ['orion', 'vela', 'lyra', 'cygnus', 'draco', 'aquila'],
            startIndex: 0,
            targetSymbol: 'vela',
          },
        ],
      },
    ],
    constellations: [
      { id: 'c6_cygnus', patternKey: 'cygnus', machineIds: ['m6_alpha'], x: 340, y: 630 },
      { id: 'c6_draco', patternKey: 'draco', machineIds: ['m6_beta'], x: 720, y: 200 },
      { id: 'c6_aquila', patternKey: 'aquila', machineIds: ['m6_gamma'], x: 1080, y: 630 },
    ],
    portal: { x: 1310, y: 420 },
    collectibles: [
      { type: 'crystal', x: 200, y: 150 },
      { type: 'crystal', x: 720, y: 420 },
      { type: 'crystal', x: 1240, y: 150 },
      { type: 'fragment', x: 200, y: 690 },
      { type: 'bonus_piece', x: 1240, y: 690 },
    ],
    tensionStrings: [
      { x1: 540, y1: 340, x2: 540, y2: 500, cycleOn: 1.2, cycleOff: 1.3, phase: 0 },
      { x1: 900, y1: 340, x2: 900, y2: 500, cycleOn: 1.2, cycleOff: 1.3, phase: 0.7 },
      { x1: 600, y1: 350, x2: 840, y2: 350, moveX: 0, moveY: 95, speed: 2.1, phase: 0 },
    ],
    rotors: [
      { cx: 340, cy: 420, length: 92, angularSpeed: 1.65, blades: 2, phase: 0 },
      { cx: 1080, cy: 420, length: 92, angularSpeed: -1.65, blades: 2, phase: 1.1 },
    ],
    platforms: [],
    abyssZones: [],
  },
];
