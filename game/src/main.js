// Gobble Dash — the entry point: canvas setup, the fixed-step game loop,
// screen state, buttons, sounds, and the ?shot= staging for screenshots.

import { GROUND_Y, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, STEP, VIEW } from './config.js';
import { createAudio, ensureAudio, musicTick, sfx, toggleMute } from './audio.js';
import { createInput, endFrame, isHeld, takeClick, wasPressed } from './input.js';
import { createWorld, resetWorld, startRun, stepWorld } from './world.js';
import { render } from './render.js';
import { autopilot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261128') >>> 0;

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let lastScreen = world.screen;
let shotStaged = false;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function playEvents() {
  for (const e of world.events) {
    if (e === 'jump') sfx.jump(audio);
    else if (e === 'land') sfx.land(audio);
    else if (e === 'slide') sfx.slide(audio);
    else if (e === 'dash') sfx.dash(audio);
    else if (e === 'corn') sfx.corn(audio);
    else if (e === 'golden') sfx.golden(audio);
    else if (e === 'feather') sfx.feather(audio);
    else if (e === 'gobble') sfx.gobble(audio);
    else if (e === 'stumble') sfx.stumble(audio);
    else if (e === 'alarm') sfx.alarm(audio);
    else if (e === 'hide') sfx.hide(audio);
    else if (e === 'stage') sfx.stage(audio);
    else if (e === 'caught') sfx.caught(audio);
    else if (e === 'escaped') sfx.escaped(audio);
  }
}

function clickButton(click) {
  if (!click) return null;
  for (const b of world.uiButtons) {
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) return b.id;
  }
  return null;
}

function handleInput() {
  const click = takeClick(input);
  const clicked = clickButton(click);
  const startPressed = wasPressed(input, 'start');
  const jumpPressed = wasPressed(input, 'jump');
  const restartPressed = wasPressed(input, 'restart');
  const pausePressed = wasPressed(input, 'pause');

  if (wasPressed(input, 'mute')) {
    ensureAudio(audio);
    const muted = toggleMute(audio);
    world.status = muted ? 'Sound off.' : 'Sound on.';
  }

  if (world.screen === SCREEN_TITLE) {
    if (clicked === 'start' || startPressed || jumpPressed) {
      ensureAudio(audio);
      sfx.click(audio);
      startRun(world);
    }
    return { jump: false, slide: false, dash: false, hide: false };
  }
  if (world.screen === SCREEN_CAUGHT || world.screen === SCREEN_ESCAPED) {
    if (clicked === 'restart' || restartPressed || startPressed || jumpPressed) {
      ensureAudio(audio);
      sfx.click(audio);
      resetWorld(world);
      startRun(world);
    }
    return { jump: false, slide: false, dash: false, hide: false };
  }
  if (world.screen === SCREEN_PAUSED) {
    if (clicked === 'resume' || pausePressed || startPressed || jumpPressed) {
      ensureAudio(audio);
      sfx.click(audio);
      world.screen = SCREEN_PLAY;
    }
    return { jump: false, slide: false, dash: false, hide: false };
  }

  // Playing.
  if (pausePressed) {
    world.screen = SCREEN_PAUSED;
    return { jump: false, slide: false, dash: false, hide: false };
  }
  if (click) {
    // A tap anywhere jumps — but not on the HUD's top bar.
    if (click.y > 100) {
      ensureAudio(audio);
      return { jump: true, slide: false, dash: false, hide: false };
    }
  }
  if (startPressed) ensureAudio(audio);
  return {
    jump: jumpPressed,
    slide: wasPressed(input, 'slide') || isHeld(input, 'slide'),
    dash: wasPressed(input, 'dash'),
    hide: wasPressed(input, 'hide'),
  };
}

function updateStatus() {
  if (world.screen !== lastScreen) {
    lastScreen = world.screen;
    if (world.screen === SCREEN_PLAY) statusEl.textContent = 'Running! Jump the fences, dodge the knives, reach the forest.';
    else if (world.screen === SCREEN_PAUSED) statusEl.textContent = 'Paused.';
    else if (world.screen === SCREEN_CAUGHT) statusEl.textContent = world.status;
    else if (world.screen === SCREEN_ESCAPED) statusEl.textContent = world.status;
    else statusEl.textContent = 'Gobble Dash — press Space or click Start to run.';
  }
}

// In ?shot= mode the game stages a scene and an autopilot plays it, so a
// screenshot is a real frame of a real run, not a posed picture.
function shotInput() {
  return autopilot(world);
}

let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    acc -= STEP;
    steps += 1;
    if (shotName) {
      if (!shotStaged) {
        stageShot(shotName, world);
        shotStaged = true;
        window.__shotReady = true;
      }
      // Frozen after staging: the screenshot shows exactly the staged
      // frame, not a moment 2.5 s later when the oven has scrolled away.
      if (shotStaged) {
        acc = 0;
        break;
      }
      const inp = world.screen === SCREEN_PLAY ? shotInput() : { jump: false, slide: false, dash: false, hide: false };
      stepWorld(world, inp, STEP);
      playEvents();
    } else {
      const inp = handleInput();
      stepWorld(world, inp, STEP);
      playEvents();
    }
    musicTick(audio, world.screen === SCREEN_PLAY && !audio.muted);
    endFrame(input);
  }
  if (steps === 5) acc = 0;
  render(ctx, world);
  updateStatus();
}

// Expose the world for headless playtests: state, score and distance.
window.__game = world;
window.__groundY = GROUND_Y;
requestAnimationFrame(frame);
