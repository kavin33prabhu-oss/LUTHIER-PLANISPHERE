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
];
