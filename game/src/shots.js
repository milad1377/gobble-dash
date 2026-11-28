// Gobble Dash — the screenshot scenes behind ?shot=title|play|kitchen|escaped.
// Each one plays the real rules forward from a fresh world, steered by a
// simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.

import { GROUND_Y, OBSTACLES, SCREEN_PLAY, SCREEN_TITLE, TURKEY } from './config.js';
import { resetWorld, startRun, stepWorld } from './world.js';

// How far ahead, in px, the autopilot looks for trouble.
const LOOKAHEAD = 330;

/** The next obstacle or pickup the turkey is about to meet. */
function aheadOf(world) {
  let obstacle = null;
  for (const ob of world.obstacles) {
    if (ob.x + ob.w < TURKEY.x) continue;
    if (!obstacle || ob.x < obstacle.x) obstacle = ob;
  }
  return obstacle;
}

/**
 * Steer the turkey: jump the things you jump, slide under the things you
 * slide under, dash on open ground, and never jump into a hanging lantern.
 * Returns the same input shape stepWorld takes.
 */
export function autopilot(world) {
  const t = world.turkey;
  const input = { jump: false, slide: false, dash: false, hide: false };
  if (world.screen !== SCREEN_PLAY || t.hidden) return input;
  const ob = aheadOf(world);
  if (!ob) {
    if (t.stamina > 70 && t.onGround) input.dash = true;
    return input;
  }
  const gap = ob.x - (TURKEY.x + TURKEY.width);
  const move = OBSTACLES[ob.kind].move;
  if (move === 'jump') {
    // Jump so the turkey is still above the obstacle's top when its back
    // clears it: t2 is when the feet fall back to the obstacle's height,
    // so the jump must start early enough that the whole turkey — gap,
    // obstacle width and body — passes before t2. Jumping any later, or
    // with too weak a jump, lands Tom on top of it.
    const v = TURKEY.jumpSpeed;
    const g = TURKEY.gravity;
    const disc = Math.sqrt(Math.max(0, v * v - 2 * g * ob.h));
    const t2 = (v + disc) / g;
    const jumpAt = Math.max(25, world.speed * t2 - ob.w - 64);
    if (t.onGround && gap <= jumpAt) input.jump = true;
  } else if (move === 'slide') {
    // Slide under it — and keep sliding until its whole width has passed
    // the turkey, or Tom stands up straight into it.
    const passed = ob.x + ob.w < TURKEY.x + 6;
    if (t.onGround && !passed && gap < 160) input.slide = true;
  }
  return input;
}

/**
 * Set `world` to the named scene and return. `startRun` resets the world
 * with a fresh seed, so the title scene is staged from the reset world.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'kitchen' && name !== 'escaped') {
    // Title: Tom pecks at the farmyard, the farmer watching from the left.
    world.screen = SCREEN_TITLE;
    return;
  }
  startRun(world);
  if (name === 'escaped') {
    // Jump the run to the last stretch, then let the autopilot finish it.
    world.distancePx = 1480 * 50;
    world.meters = 1480;
    world.farmerGap = 60;
    world.hearts = 3;
    let guard = 0;
    while (world.screen === SCREEN_PLAY && guard < 60 * 40) {
      const inp = autopilot(world);
      stepWorld(world, inp, 1 / 60);
      guard += 1;
    }
    return;
  }
  if (name === 'kitchen') {
    // Into the kitchen: fast, ovens and knives, the farmer on Tom's heels.
    world.distancePx = 1080 * 50;
    world.meters = 1080;
    world.farmerGap = 22;
    world.hearts = 2;
    world.score = 2450;
    world.corn = 31;
    let guard = 0;
    while (world.screen === SCREEN_PLAY && guard < 60 * 14) {
      const inp = autopilot(world);
      stepWorld(world, inp, 1 / 60);
      guard += 1;
    }
    // Wait for a good moment: an oven or a flying knife actually on
    // screen, so the frame shows what the kitchen stage is about.
    guard = 0;
    while (world.screen === SCREEN_PLAY && guard < 60 * 12) {
      const framed = world.obstacles.some(
        (o) => (o.kind === 'oven' || o.kind === 'knife') && o.x > 450 && o.x < 1150,
      );
      if (framed) break;
      const inp = autopilot(world);
      stepWorld(world, inp, 1 / 60);
      guard += 1;
    }
    // Frame the chase: the farmer right on Tom's tail feathers.
    world.farmerGap = 16;
    return;
  }
  // Play: a farmyard run, mid-chase, corn ahead and the farmer closing in.
  world.farmerGap = 30;
  world.score = 1250;
  world.corn = 14;
  let guard = 0;
  while (world.screen === SCREEN_PLAY && guard < 60 * 16) {
    const inp = autopilot(world);
    stepWorld(world, inp, 1 / 60);
    guard += 1;
  }
  world.farmerGap = 16;
}
