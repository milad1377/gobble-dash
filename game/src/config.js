// Gobble Dash — The Great Turkey Escape: tuning, stages and shared constants.
// One file, one job: every number the game balances on lives here so the
// world, the renderer and the screenshots all agree about the rules.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const STEP = 1 / 60;

// How far Tom has to run, in metres, before the forest gate (1 m = 50 px).
export const GOAL_METERS = 1500;
export const PX_PER_METER = 50;

// Screens the game can be on.
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

// The turkey: a fixed screen x, the world scrolls under him.
export const TURKEY = {
  x: 320,
  width: 64,
  height: 82,
  slideHeight: 42,
  gravity: 2900,
  jumpSpeed: 1350,
  // How long a slide lasts, and how long the turkey is untouchable after a stumble.
  slideTime: 0.5,
  stumbleInvulnerable: 1.3,
  dashTime: 0.7,
  dashBoost: 230,
  dashCost: 34,
  staminaRegen: 13,
};

// The farmer chasing from behind. gap is in metres: how far behind Tom he is.
export const FARMER = {
  startGap: 110,
  // A stumble lets him close this much ground; corn lures him back a little.
  stumbleClose: 30,
  cornPushback: 4,
  goldenPushback: 12,
  hidePushback: 14,
  // Under this gap he is on screen, running at Tom's heels.
  visibleGap: 52,
  catchGap: 0,
};

// Speed in px/s: starts gentle, grows with every metre, caps in the kitchen.
export const SPEED = { start: 285, perMeter: 0.16, max: 565 };

// Three stages of the escape, each with its own palette, dangers and mood.
export const STAGES = [
  {
    name: 'THE FARMYARD',
    banner: 'RUN, TOM, RUN!',
    sub: 'Thanksgiving morning — the farmer is coming!',
    from: 0,
    skyTop: '#7ec8f2',
    skyBottom: '#ffe9b8',
    hillFar: '#9ccb6f',
    hillNear: '#6faf4e',
    ground: '#8a6b3f',
    groundTop: '#57a047',
    accent: '#e07840',
  },
  {
    name: 'THE BARN',
    banner: 'INTO THE BARN!',
    sub: 'Darker, tighter — watch the pitchforks.',
    from: 500,
    skyTop: '#5a3d24',
    skyBottom: '#c98d4b',
    hillFar: '#7a5230',
    hillNear: '#5d3f24',
    ground: '#6b4a2a',
    groundTop: '#8a6136',
    accent: '#f2b134',
  },
  {
    name: 'THE KITCHEN',
    banner: 'THE KITCHEN — ALMOST THERE!',
    sub: 'Dodge the oven and the carving knife!',
    from: 1000,
    skyTop: '#f7d9a8',
    skyBottom: '#e8a56b',
    hillFar: '#d99a5b',
    hillNear: '#c07f45',
    ground: '#b98d5f',
    groundTop: '#e8d9b0',
    accent: '#c0392b',
  },
];

// What each obstacle asks the player to do.
export const OBSTACLES = {
  fence: { w: 46, h: 74, move: 'jump', score: 0 },
  haybale: { w: 96, h: 78, move: 'jump', score: 0 },
  pumpkin: { w: 62, h: 58, move: 'jump', roll: true, score: 0 },
  puddle: { w: 120, h: 18, move: 'jump', slow: true, score: 0 },
  pitchfork: { w: 34, h: 96, move: 'jump', score: 0 },
  lantern: { w: 54, h: 46, move: 'slide', hang: true, score: 0 },
  oven: { w: 132, h: 104, move: 'jump', score: 0 },
  knife: { w: 88, h: 30, move: 'slide', fly: true, score: 0 },
  gravy: { w: 130, h: 16, move: 'slide', slow: true, score: 0 },
};

// Which dangers each stage throws, with weights.
export const STAGE_OBSTACLES = [
  ['fence', 'fence', 'haybale', 'pumpkin', 'puddle', 'puddle'],
  ['haybale', 'pumpkin', 'pitchfork', 'pitchfork', 'lantern', 'fence'],
  ['oven', 'oven', 'knife', 'knife', 'gravy', 'pitchfork', 'lantern'],
];

export const PICKUPS = {
  corn: { score: 100 },
  golden: { score: 300 },
  feather: { score: 150 },
};
