// stages.js -- the three stages of the escape and how difficulty grows.
// stages.js -- the three stages of the escape and how difficulty grows.
// Stage 1 Farmyard, stage 2 Barn, stage 3 Kitchen. The run is 1000 metres:
// each stage covers part of it, and speed plus obstacle density rise both
// between stages and inside each one.
//
// How fast the farmer moves through the world, relative to the scrolling
// ground: farmerPatrol/farmerChase are his world speed above the scroll,
// so his screen speed is that minus the turkey's sprint bonus (see
// turkey.js). A turkey that keeps sprinting right pulls away from him;
// one that idles gets run down.

export const RUN_LENGTH_M = 1000;

export const STAGES = [
  {
    id: 1,
    name: 'FARMYARD',
    subtitle: 'Run from the farmyard!',
    startM: 0,
    endM: 350,
    baseSpeed: 250,
    farmerPatrol: 40,
    farmerChase: 185,
    farmerSight: 430,
    spawnEvery: [1.9, 2.7],
    obstacles: ['fence', 'haybale', 'haystack', 'crate'],
    pickups: ['corn', 'corn', 'chili', 'pie', 'gravy'],
    tint: 'day',
  },
  {
    id: 2,
    name: 'THE BARN',
    subtitle: 'Darker, faster, sharper.',
    startM: 350,
    endM: 700,
    baseSpeed: 300,
    farmerPatrol: 45,
    farmerChase: 215,
    farmerSight: 470,
    spawnEvery: [1.5, 2.2],
    obstacles: ['fence', 'haybale', 'haystack', 'crate', 'pitchfork', 'knife'],
    pickups: ['corn', 'corn', 'chili', 'pie', 'gravy'],
    tint: 'dark',
  },
  {
    id: 3,
    name: 'THE KITCHEN',
    subtitle: 'The oven is lit. Run!',
    startM: 700,
    endM: 1000,
    baseSpeed: 350,
    farmerPatrol: 50,
    farmerChase: 250,
    farmerSight: 520,
    spawnEvery: [1.15, 1.8],
    obstacles: ['crate', 'knife', 'knife', 'oven', 'rollingpin', 'grate', 'haystack'],
    pickups: ['corn', 'chili', 'chili', 'pie', 'gravy'],
    tint: 'hot',
  },
];

export function stageFor(distanceM) {
  for (const s of STAGES) {
    if (distanceM < s.endM) return s;
  }
  return STAGES[STAGES.length - 1];
}

// 0..1 progress inside the current stage.
export function stageProgress(distanceM) {
  const s = stageFor(distanceM);
  return Math.min(1, Math.max(0, (distanceM - s.startM) / (s.endM - s.startM)));
}

// Current scroll speed in px/s: base speed plus a rise inside the stage.
export function scrollSpeedFor(distanceM) {
  const s = stageFor(distanceM);
  return s.baseSpeed + stageProgress(distanceM) * 55;
}

// Metres per pixel of scrolling.
export const PX_PER_M = 30;
