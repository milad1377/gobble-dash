// Gobble Dash — the world: Tom's run, the farmer's chase, the obstacles
// and pickups, the three stages, and every rule that decides caught or
// escaped. Rendering lives in render.js; this file only moves the world.

import {
  FARMER, GOAL_METERS, GROUND_Y, OBSTACLES, PICKUPS, PX_PER_METER,
  SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  SPEED, STAGES, STAGE_OBSTACLES, TURKEY,
} from './config.js';
import { makeRng, range, rangeInt } from './random.js';

export { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE };

/** A fresh world for one run. `seed` makes the obstacle layout repeatable. */
export function createWorld(seed) {
  const world = {
    seed,
    rng: makeRng(seed),
    time: 0,
    screen: SCREEN_TITLE,
    distancePx: 0,
    meters: 0,
    speed: SPEED.start,
    hearts: 3,
    score: 0,
    corn: 0,
    stageIndex: 0,
    stageBlend: 0, // 0..1 while the palette fades into the next stage
    banner: null, // { text, sub, t }
    turkey: {
      y: GROUND_Y,
      vy: 0,
      onGround: true,
      sliding: false,
      slideT: 0,
      dashing: false,
      dashT: 0,
      stamina: 100,
      hidden: false,
      hiddenT: 0,
      hideCooldown: 0,
      stumbleT: 0, // invulnerability window after a hit
      runPhase: 0,
      wasAirborne: false,
    },
    farmerGap: FARMER.startGap,
    farmerState: 'chase', // chase | search | grab
    farmerAnim: 0,
    obstacles: [],
    pickups: [],
    haystacks: [],
    particles: [],
    floats: [], // floating score texts
    nextSpawnPx: 700,
    nextCornPx: 500,
    nextHayPx: 900,
    shake: 0,
    flash: 0, // red flash on a stumble, 0..1
    danger: false, // farmer close enough to warn about
    alarmT: 0,
    slowT: 0, // running through mud or gravy
    stats: { jumps: 0, slides: 0, dashes: 0, hides: 0, stumbles: 0, bestCombo: 0 },
    combo: 0,
    best: { score: 0, meters: 0 },
    events: [], // consumed by main.js for sounds: 'jump' | 'corn' | ...
    uiButtons: [], // filled by render.js: { id, x, y, w, h }
    status: 'Gobble Dash — press Space or click Start to run.',
  };
  try {
    const saved = JSON.parse(window.localStorage.getItem('gobble-dash-best') || 'null');
    if (saved) world.best = saved;
  } catch { /* private mode: no best score, no problem */ }
  return world;
}

/** Back to the title screen, keeping the best score. */
export function resetWorld(world) {
  const best = world.best;
  const fresh = createWorld(world.seed);
  fresh.best = best;
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.screen = SCREEN_TITLE;
}

/** Start a run from the title or an end screen. */
export function startRun(world) {
  const best = world.best;
  const fresh = createWorld(world.seed + 1);
  fresh.best = best;
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.screen = SCREEN_PLAY;
  showBanner(world, 'RUN, TOM, RUN!', 'Thanksgiving morning — the farmer is coming!');
  world.events.push('gobble');
}

function showBanner(world, text, sub) {
  world.banner = { text, sub, t: 0 };
}

function stageOf(meters) {
  let idx = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (meters >= STAGES[i].from) idx = i;
  }
  return idx;
}

function saveBest(world) {
  world.best.score = Math.max(world.best.score, world.score);
  world.best.meters = Math.max(world.best.meters, Math.floor(world.meters));
  try {
    window.localStorage.setItem('gobble-dash-best', JSON.stringify(world.best));
  } catch { /* ignore */ }
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color || '#fff', t: 0, life: 1.1 });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.4, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
      t: 0, life: range(world.rng, 0.4, 0.9), size: range(world.rng, 3, 8), color,
    });
  }
}

function spawnObstacle(world, x) {
  const kinds = STAGE_OBSTACLES[world.stageIndex];
  const kind = kinds[rangeInt(world.rng, 0, kinds.length - 1)];
  const def = OBSTACLES[kind];
  const ob = { kind, x, w: def.w, h: def.h, hit: false, passed: false, roll: 0 };
  if (kind === 'lantern') ob.y = GROUND_Y - 118; // hangs at head height: slide under
  else if (kind === 'knife') ob.y = GROUND_Y - 100; // flies at head height: slide under
  else ob.y = GROUND_Y - def.h;
  world.obstacles.push(ob);
}

function spawnCornArc(world, x) {
  // An arc of corn: low ones to run through, high ones to jump for.
  const high = world.rng() < 0.5;
  const n = rangeInt(world.rng, 3, 5);
  for (let i = 0; i < n; i += 1) {
    const cx = x + i * 56;
    const cy = high
      ? GROUND_Y - 150 - Math.sin((i / (n - 1)) * Math.PI) * 90
      : GROUND_Y - 46;
    const golden = world.rng() < 0.09;
    world.pickups.push({ kind: golden ? 'golden' : 'corn', x: cx, y: cy, taken: false, bob: world.rng() * 6 });
  }
  if (world.meters > 600 && world.rng() < 0.22) {
    world.pickups.push({ kind: 'feather', x: x + n * 56 + 40, y: GROUND_Y - 170, taken: false, bob: 0 });
  }
}

function spawnHaystack(world, x) {
  world.haystacks.push({ x, w: 120, h: 96 });
}

/** The farmer loses the trail while Tom hides; the chase resumes after. */
function hideInHay(world) {
  const t = world.turkey;
  if (t.hideCooldown > 0 || t.hidden || !t.onGround) return false;
  for (const hay of world.haystacks) {
    if (TURKEY.x + TURKEY.width > hay.x && TURKEY.x < hay.x + hay.w) {
      t.hidden = true;
      t.hiddenT = 1.25;
      t.hideCooldown = 6;
      world.farmerGap = Math.min(150, world.farmerGap + FARMER.hidePushback);
      world.farmerState = 'search';
      world.stats.hides += 1;
      world.events.push('hide');
      addFloat(world, TURKEY.x, GROUND_Y - 140, 'HIDDEN!', '#ffe27a');
      return true;
    }
  }
  return false;
}

function stumble(world, ob) {
  const t = world.turkey;
  if (t.stumbleT > 0 || t.hidden) return;
  t.stumbleT = TURKEY.stumbleInvulnerable;
  world.hearts -= 1;
  world.stats.stumbles += 1;
  world.combo = 0;
  world.farmerGap = Math.max(0, world.farmerGap - FARMER.stumbleClose);
  world.shake = 14;
  world.flash = 1;
  world.events.push('stumble');
  burst(world, TURKEY.x + 30, t.y - 40, '#fff', 14, 260);
  burst(world, TURKEY.x + 30, t.y - 40, '#8a5a2b', 10, 200);
  addFloat(world, TURKEY.x, t.y - 130, 'OUCH!', '#ff6b5e');
  if (ob) ob.hit = true;
  if (world.hearts <= 0 || world.farmerGap <= FARMER.catchGap) {
    caught(world);
  }
}

function caught(world) {
  world.screen = SCREEN_CAUGHT;
  world.farmerState = 'grab';
  world.events.push('caught');
  saveBest(world);
  world.status = `Caught after ${Math.floor(world.meters)} metres with ${world.score} points. Press R to run again.`;
}

function escaped(world) {
  world.screen = SCREEN_ESCAPED;
  world.events.push('escaped');
  world.score += 1000;
  saveBest(world);
  burst(world, TURKEY.x + 30, GROUND_Y - 120, '#ffd94a', 40, 420);
  burst(world, TURKEY.x + 30, GROUND_Y - 120, '#ff8a5c', 30, 360);
  burst(world, TURKEY.x + 30, GROUND_Y - 120, '#7ec850', 30, 300);
  world.status = `Escaped! ${world.score} points, ${Math.floor(world.meters)} metres. Press R to run again.`;
}

/**
 * One fixed step of the run. `input` is { jump, slide, dash, hide } booleans
 * (edges for jump/slide/dash/hide). Returns nothing; sounds and status go
 * out through world.events and world.status.
 */
export function stepWorld(world, input, dt) {
  const t = world.turkey;
  world.events.length = 0;
  if (world.screen !== SCREEN_PLAY) return;

  world.time += dt;
  const prevStage = world.stageIndex;

  // --- speed, distance, stage ---
  const targetSpeed = Math.min(SPEED.max, SPEED.start + world.meters * SPEED.perMeter);
  world.speed = targetSpeed + (t.dashing ? TURKEY.dashBoost : 0);
  const slow = world.slowT > 0;
  // While Tom hides in the hay the world holds its breath: nothing scrolls.
  const scroll = t.hidden ? 0 : world.speed * (slow ? 0.55 : 1) * dt;
  if (!t.hidden) {
    world.distancePx += scroll;
    world.meters = world.distancePx / PX_PER_METER;
  }
  world.stageIndex = stageOf(world.meters);
  if (world.stageIndex !== prevStage) {
    const s = STAGES[world.stageIndex];
    showBanner(world, s.banner, s.sub);
    world.events.push('stage');
    world.stageBlend = 0;
  }
  if (world.stageBlend < 1) world.stageBlend = Math.min(1, world.stageBlend + dt / 1.5);
  if (world.banner) {
    world.banner.t += dt;
    if (world.banner.t > 2.6) world.banner = null;
  }

  // --- timers ---
  if (t.stumbleT > 0) t.stumbleT -= dt;
  if (t.slideT > 0) { t.slideT -= dt; if (t.slideT <= 0) t.sliding = false; }
  if (t.dashT > 0) {
    t.dashT -= dt;
    if (t.dashT <= 0) t.dashing = false;
  }
  if (t.hideCooldown > 0) t.hideCooldown -= dt;
  if (world.slowT > 0) world.slowT -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.8);
  t.stamina = Math.min(100, t.stamina + TURKEY.staminaRegen * dt);
  t.runPhase += (world.speed / 60) * dt;

  // --- hiding: the world holds its breath while Tom is in the hay ---
  if (t.hidden) {
    t.hiddenT -= dt;
    if (t.hiddenT <= 0) {
      t.hidden = false;
      world.farmerState = 'chase';
    }
  }

  // --- player actions ---
  if (input.hide && !t.hidden) hideInHay(world);
  if (input.jump && t.onGround && !t.hidden) {
    t.vy = -TURKEY.jumpSpeed;
    t.onGround = false;
    t.sliding = false;
    t.wasAirborne = true;
    world.stats.jumps += 1;
    world.events.push('jump');
  }
  if (input.slide && t.onGround && !t.hidden) {
    if (!t.sliding) world.stats.slides += 1;
    t.sliding = true;
    t.slideT = TURKEY.slideTime;
    world.events.push('slide');
  }
  if (input.dash && !t.dashing && t.stamina >= TURKEY.dashCost && !t.hidden) {
    t.dashing = true;
    t.dashT = TURKEY.dashTime;
    t.stamina -= TURKEY.dashCost;
    world.stats.dashes += 1;
    world.events.push('dash');
  }

  // --- turkey physics ---
  if (!t.onGround) {
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
      if (t.wasAirborne) { world.events.push('land'); t.wasAirborne = false; }
    }
  }

  // --- the farmer: he gains when Tom stumbles, loses when Tom eats corn ---
  const wasDanger = world.danger;
  world.danger = world.farmerGap < 26;
  if (world.danger && !wasDanger) world.events.push('alarm');
  if (world.danger) {
    world.alarmT -= dt;
    if (world.alarmT <= 0) { world.events.push('alarm'); world.alarmT = 1.4; }
  }
  world.farmerAnim += dt * (world.speed / 40);
  if (world.farmerGap <= FARMER.catchGap + 0.001 && world.screen === SCREEN_PLAY) caught(world);

  // --- spawning ahead of the camera ---
  const ahead = world.distancePx + 1500;
  while (world.nextSpawnPx < ahead) {
    spawnObstacle(world, world.nextSpawnPx - world.distancePx + 1280);
    // Room to land and react: the gap grows with speed so the kitchen
    // stays fair even though it is faster.
    const gap = range(world.rng, 430, 700) + world.speed * 0.4;
    world.nextSpawnPx += Math.max(340, gap * (1 - world.stageIndex * 0.05));
  }
  while (world.nextCornPx < ahead) {
    spawnCornArc(world, world.nextCornPx - world.distancePx + 1280);
    world.nextCornPx += range(world.rng, 620, 1050);
  }
  while (world.nextHayPx < ahead && world.stageIndex < 2) {
    spawnHaystack(world, world.nextHayPx - world.distancePx + 1280);
    world.nextHayPx += range(world.rng, 950, 1500);
  }

  // --- move everything left, cull what passed ---
  const move = (o) => { o.x -= scroll; if (o.roll) o.roll += scroll * 0.02; };
  for (const ob of world.obstacles) move(ob);
  for (const p of world.pickups) p.x -= scroll;
  for (const h of world.haystacks) h.x -= scroll;
  world.obstacles = world.obstacles.filter((o) => o.x + o.w > -80);
  world.pickups = world.pickups.filter((p) => p.x > -60 && !p.taken);
  world.haystacks = world.haystacks.filter((h) => h.x + h.w > -80);

  // --- collisions ---
  const tBox = {
    x: TURKEY.x + 6,
    y: t.y - (t.sliding ? TURKEY.slideHeight : TURKEY.height),
    w: TURKEY.width - 12,
    h: t.sliding ? TURKEY.slideHeight : TURKEY.height,
  };
  for (const ob of world.obstacles) {
    if (ob.hit || ob.passed) continue;
    const def = OBSTACLES[ob.kind];
    const oBox = { x: ob.x + 4, y: ob.y, w: ob.w - 8, h: ob.h };
    if (def.slow) oBox.h = 26;
    const overlap = tBox.x < oBox.x + oBox.w && tBox.x + tBox.w > oBox.x
      && tBox.y < oBox.y + oBox.h && tBox.y + tBox.h > oBox.y;
    if (overlap) {
      if (def.slow) {
        // Mud and gravy are low hazards: jump clean over them, or slide
        // through the gravy. Wading through on foot is slow and the farmer
        // gains a metre a second while Tom is stuck in it.
        const feetClear = tBox.y + tBox.h < oBox.y + 6;
        if (feetClear || (ob.kind === 'gravy' && t.sliding)) {
          ob.passed = true;
          continue;
        }
        if (t.onGround) {
          world.slowT = 0.3;
          world.farmerGap = Math.max(0, world.farmerGap - dt);
        }
        continue;
      }
      if (t.stumbleT <= 0) stumble(world, ob);
      if (world.screen !== SCREEN_PLAY) return;
    } else if (ob.x + ob.w < TURKEY.x && !ob.passed) {
      ob.passed = true;
      world.score += 25;
      world.combo += 1;
      world.stats.bestCombo = Math.max(world.stats.bestCombo, world.combo);
    }
  }

  for (const p of world.pickups) {
    if (p.taken) continue;
    const bobY = p.y + Math.sin(world.time * 3 + p.bob) * 5;
    const dx = (TURKEY.x + 32) - p.x;
    const dy = (t.y - 44) - bobY;
    if (Math.abs(dx) < 52 && Math.abs(dy) < 56) {
      p.taken = true;
      world.corn += 1;
      const pts = PICKUPS[p.kind].score;
      world.score += pts;
      if (p.kind === 'corn') {
        world.farmerGap = Math.min(150, world.farmerGap + FARMER.cornPushback);
        world.events.push('corn');
        burst(world, p.x, bobY, '#ffd94a', 6, 140);
        addFloat(world, p.x, bobY - 20, `+${pts}`, '#ffe27a');
      } else if (p.kind === 'golden') {
        world.farmerGap = Math.min(150, world.farmerGap + FARMER.goldenPushback);
        t.stamina = 100;
        world.events.push('golden');
        burst(world, p.x, bobY, '#ffd94a', 12, 220);
        addFloat(world, p.x, bobY - 20, `+${pts} GOLDEN!`, '#ffd94a');
      } else {
        world.hearts = Math.min(3, world.hearts + 1);
        world.events.push('feather');
        burst(world, p.x, bobY, '#fff', 10, 180);
        addFloat(world, p.x, bobY - 20, '+1 HEART', '#ff9db0');
      }
    }
  }

  // --- particles and floating texts ---
  for (const pt of world.particles) {
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 900 * dt;
  }
  world.particles = world.particles.filter((pt) => pt.t < pt.life);
  for (const f of world.floats) f.t += dt;
  world.floats = world.floats.filter((f) => f.t < f.life);
  // Dust puffs while running on the ground.
  if (t.onGround && !t.hidden && world.rng() < 0.35) {
    world.particles.push({
      x: TURKEY.x + 8, y: GROUND_Y - 4,
      vx: -range(world.rng, 20, 70), vy: -range(world.rng, 10, 50),
      t: 0, life: 0.5, size: range(world.rng, 3, 6), color: '#d9c9a3',
    });
  }

  // --- the forest gate: the finish line ---
  if (world.meters >= GOAL_METERS && world.screen === SCREEN_PLAY) escaped(world);
}
