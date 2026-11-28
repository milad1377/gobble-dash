// Gobble Dash — everything the eye sees, drawn with plain Canvas 2D: the
// turkey and the farmer, the farmyard, the barn and the kitchen, the HUD,
// the banners and the title / caught / escaped screens. No images, no
// fonts from the network; the art is code.

import {
  FARMER, GOAL_METERS, GROUND_Y, OBSTACLES, PX_PER_METER, SCREEN_CAUGHT,
  SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, STAGES, TURKEY, VIEW,
} from './config.js';

const TAU = Math.PI * 2;

function lerp(a, b, t) { return a + (b - a) * t; }

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`;
}

function stageColors(world) {
  const i = world.stageIndex;
  const cur = STAGES[i];
  if (i === 0 || world.stageBlend >= 1) return cur;
  const prev = STAGES[i - 1];
  const t = world.stageBlend;
  const out = {};
  for (const k of ['skyTop', 'skyBottom', 'hillFar', 'hillNear', 'ground', 'groundTop', 'accent']) {
    out[k] = mixColor(prev[k], cur[k], t);
  }
  out.name = cur.name;
  return out;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-12, -4, -6, -12, 0, -5);
  ctx.bezierCurveTo(6, -12, 12, -4, 0, 6);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e63946' : 'rgba(255,255,255,0.25)';
  ctx.strokeStyle = '#7a1020';
  ctx.lineWidth = 1.6;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- turkey

function drawTurkey(ctx, world, x, y, opts) {
  const t = world.turkey;
  const run = t.runPhase;
  const air = opts.standing ? false : !t.onGround;
  const slide = opts.standing ? false : t.sliding;
  const hidden = opts.hidden;
  ctx.save();
  ctx.translate(x, y);
  if (opts.flip) ctx.scale(-1, 1);
  const legSwing = air ? 0.5 : Math.sin(run * 6) * 0.55;
  const bob = air ? 0 : Math.abs(Math.sin(run * 6)) * 3;

  // Tail fan.
  ctx.save();
  ctx.translate(-26, -46 - bob);
  ctx.rotate(-0.5);
  for (let i = 0; i < 5; i += 1) {
    const a = -0.9 + i * 0.45;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i % 2 ? '#7a4a21' : '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(-16, 0, 20, 7, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#c98d4b';
    ctx.beginPath();
    ctx.ellipse(-30, 0, 6, 4.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Legs.
  ctx.strokeStyle = '#e07840';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legY = slide ? -14 : -2;
  ctx.beginPath();
  ctx.moveTo(-6, -16 - bob);
  ctx.lineTo(-6 + Math.sin(legSwing) * 12, legY);
  ctx.moveTo(8, -16 - bob);
  ctx.lineTo(8 - Math.sin(legSwing) * 12, legY);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#8a5a2b';
  if (slide) {
    ctx.save();
    ctx.translate(0, -14);
    ctx.scale(1.25, 0.62);
    ellipse(ctx, 0, -18, 30, 26);
    ctx.restore();
  } else {
    ellipse(ctx, 0, -40 - bob, 30, 30);
    // Wing.
    ctx.fillStyle = '#6b4423';
    ctx.save();
    ctx.translate(-4, -42 - bob);
    ctx.rotate(air ? -0.9 + Math.sin(world.time * 14) * 0.35 : Math.sin(run * 6) * 0.12);
    ctx.beginPath();
    ctx.ellipse(-8, 0, 18, 11, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Head, beak, wattle, eye.
  const hx = slide ? 30 : 22;
  const hy = slide ? -34 : -72 - bob;
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, hx, hy, 13, 13);
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(hx + 8, hy - 2);
  ctx.lineTo(hx + 24, hy + 3);
  ctx.lineTo(hx + 8, hy + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d62828';
  ctx.beginPath();
  ctx.ellipse(hx + 8, hy + 12, 4, 8, 0.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(hx + 4, hy - 5, 4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(hx + 5, hy - 5, 2.2, 0, TAU);
  ctx.fill();
  // Panic sweat when the farmer is close.
  if (world.danger && !hidden) {
    ctx.fillStyle = '#9fd8ff';
    ctx.beginPath();
    ctx.arc(hx - 8, hy - 16, 3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- farmer

function drawFarmer(ctx, world, x, y) {
  const anim = world.farmerAnim;
  const swing = Math.sin(anim * 6) * 0.6;
  const bob = Math.abs(Math.sin(anim * 6)) * 3;
  ctx.save();
  ctx.translate(x, y);
  // Legs in blue overalls.
  ctx.strokeStyle = '#2f5d8a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -52 - bob);
  ctx.lineTo(-8 + Math.sin(swing) * 14, -2);
  ctx.moveTo(8, -52 - bob);
  ctx.lineTo(8 - Math.sin(swing) * 14, -2);
  ctx.stroke();
  // Body: red plaid shirt, overalls.
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, -22, -104 - bob, 44, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#2f5d8a';
  roundRect(ctx, -22, -78 - bob, 44, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-22, -80 - bob, 44, 5);
  // Arms: one pumping, one waving the pitchfork.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-20, -96 - bob);
  ctx.lineTo(-34, -70 - bob + Math.sin(swing) * 8);
  ctx.stroke();
  ctx.strokeStyle = '#8a6136';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(22, -96 - bob);
  ctx.lineTo(40, -128 - bob);
  ctx.stroke();
  ctx.strokeStyle = '#c0c8d0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, -128 - bob);
  ctx.lineTo(34, -146 - bob);
  ctx.moveTo(40, -128 - bob);
  ctx.lineTo(46, -146 - bob);
  ctx.moveTo(40, -128 - bob);
  ctx.lineTo(40, -148 - bob);
  ctx.stroke();
  // Head with straw hat and angry brows.
  ctx.fillStyle = '#f2c9a0';
  ellipse(ctx, 0, -120 - bob, 15, 15);
  ctx.fillStyle = '#e8c15a';
  ellipse(ctx, 0, -130 - bob, 24, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -138 - bob, 13, 8, 0, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#5a3d24';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-10, -126 - bob);
  ctx.lineTo(-2, -122 - bob);
  ctx.moveTo(10, -126 - bob);
  ctx.lineTo(2, -122 - bob);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-6, -120 - bob, 2.6, 0, TAU);
  ctx.arc(6, -120 - bob, 2.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1d1d1d';
  ctx.beginPath();
  ctx.arc(-6, -119 - bob, 1.3, 0, TAU);
  ctx.arc(6, -119 - bob, 1.3, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#5a3d24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -108 - bob, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // "!" when he is about to grab.
  if (world.danger) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 34, -158 - bob);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- scenery

function drawScenery(ctx, world, colors) {
  const stage = world.stageIndex;
  const d = world.distancePx;

  // The escape ends in the forest, not the kitchen: a green clearing with
  // the gate Tom just ran through.
  if (world.screen === SCREEN_ESCAPED) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#8fd0f0');
    sky.addColorStop(1, '#dff3c0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);
    ctx.fillStyle = '#fff8d0';
    ctx.beginPath();
    ctx.arc(1080, 110, 44, 0, TAU);
    ctx.fill();
    // Layers of pines, near and far.
    for (const [base, color, size] of [[0.35, '#5d8a4a', 150], [0.6, '#3f6b34', 190], [1, '#2f5d33', 240]]) {
      ctx.fillStyle = color;
      for (let x = -100; x < VIEW.width + 100; x += 170) {
        const tx = x + base * 60;
        const h = size * (0.8 + ((x * 7) % 40) / 100);
        ctx.beginPath();
        ctx.moveTo(tx, GROUND_Y - h);
        ctx.lineTo(tx + 55, GROUND_Y);
        ctx.lineTo(tx - 55, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(tx - 6, GROUND_Y - 14, 12, 14);
      }
    }
    ctx.fillStyle = '#57a047';
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = '#6fbf5a';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 12);
    const gateX = VIEW.width - 170;
    ctx.fillStyle = '#4e7a35';
    ctx.fillRect(gateX - 90, GROUND_Y - 220, 22, 220);
    ctx.fillRect(gateX + 68, GROUND_Y - 220, 22, 220);
    ctx.fillStyle = '#2f5d33';
    ctx.beginPath();
    ctx.moveTo(gateX - 100, GROUND_Y - 220);
    ctx.quadraticCurveTo(gateX, GROUND_Y - 300, gateX + 100, GROUND_Y - 220);
    ctx.lineTo(gateX + 68, GROUND_Y - 220);
    ctx.quadraticCurveTo(gateX, GROUND_Y - 268, gateX - 68, GROUND_Y - 220);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', gateX, GROUND_Y - 238);
    return;
  }

  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, colors.skyTop);
  sky.addColorStop(1, colors.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);

  if (stage === 0) {
    // Clouds and rolling hills, two parallax layers.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 340 - d * 0.12 + world.time * 6) % 1500 + 1500) % 1500 - 110;
      ellipse(ctx, cx, 90 + (i % 3) * 42, 62, 20);
      ellipse(ctx, cx + 44, 98 + (i % 3) * 42, 44, 16);
    }
    ctx.fillStyle = colors.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW.width; x += 40) {
      ctx.lineTo(x, GROUND_Y - 90 - Math.sin((x + d * 0.25) * 0.006) * 36);
    }
    ctx.lineTo(VIEW.width, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Barn silhouette and trees on the near hill.
    ctx.fillStyle = colors.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW.width; x += 40) {
      ctx.lineTo(x, GROUND_Y - 34 - Math.sin((x + d * 0.5) * 0.008) * 22);
    }
    ctx.lineTo(VIEW.width, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    const barnX = 980 - ((d * 0.5) % 1700);
    ctx.fillStyle = '#a03d2d';
    ctx.fillRect(barnX, GROUND_Y - 128, 130, 128);
    ctx.fillStyle = '#7e2f22';
    ctx.beginPath();
    ctx.moveTo(barnX - 10, GROUND_Y - 128);
    ctx.lineTo(barnX + 65, GROUND_Y - 178);
    ctx.lineTo(barnX + 140, GROUND_Y - 128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3f24';
    ctx.fillRect(barnX + 48, GROUND_Y - 74, 34, 74);
    for (let i = 0; i < 4; i += 1) {
      const tx = 160 + i * 330 - ((d * 0.5) % 1320);
      ctx.fillStyle = '#4e7a35';
      ellipse(ctx, tx, GROUND_Y - 96, 34, 52);
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(tx - 4, GROUND_Y - 60, 8, 60);
    }
    // Fence posts scrolling past.
    ctx.fillStyle = '#8a6b3f';
    for (let x = -((d * 1) % 120); x < VIEW.width; x += 120) {
      ctx.fillRect(x, GROUND_Y - 44, 8, 44);
      ctx.fillRect(x - 4, GROUND_Y - 40, 128, 6);
    }
  } else if (stage === 1) {
    // Barn interior: beams, hanging lanterns, hay piles.
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    ctx.fillStyle = '#4e3420';
    for (let x = -((d * 0.7) % 260); x < VIEW.width; x += 260) {
      ctx.fillRect(x, 0, 22, GROUND_Y);
    }
    ctx.fillRect(0, 150, VIEW.width, 16);
    ctx.fillStyle = '#f2b134';
    for (let x = 120 - ((d * 0.7) % 520); x < VIEW.width; x += 520) {
      ctx.beginPath();
      ctx.moveTo(x, 166);
      ctx.lineTo(x, 196);
      ctx.strokeStyle = '#3a2a18';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#f7c948';
      ellipse(ctx, x, 214, 16, 22);
      ctx.fillStyle = 'rgba(247,201,72,0.25)';
      ellipse(ctx, x, 214, 42, 52);
    }
    ctx.fillStyle = '#c98d4b';
    for (let i = 0; i < 3; i += 1) {
      const hx = 220 + i * 460 - ((d * 0.9) % 1380);
      ellipse(ctx, hx, GROUND_Y - 16, 70, 34);
    }
  } else {
    // Kitchen: tiled wall, a window with the farm outside, hanging pots.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let y = 0; y < GROUND_Y; y += 64) {
      ctx.fillRect(0, y, VIEW.width, 2);
    }
    for (let x = 0; x < VIEW.width; x += 64) {
      ctx.fillRect(x, 0, 2, GROUND_Y);
    }
    ctx.fillStyle = '#7ec8f2';
    roundRect(ctx, 120, 90, 260, 190, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(240, 90, 12, 190);
    ctx.fillRect(120, 175, 260, 12);
    ctx.fillStyle = '#9ccb6f';
    ctx.fillRect(120, 250, 260, 30);
    ctx.strokeStyle = '#5a3d24';
    ctx.lineWidth = 8;
    roundRect(ctx, 120, 90, 260, 190, 10);
    ctx.stroke();
    // A big oven against the back wall, its window glowing: the thing Tom
    // is running from, kept at a slow parallax so it feels far away.
    const ovenX = 700 - ((d * 0.25) % 1600);
    ctx.fillStyle = '#4a4a55';
    roundRect(ctx, ovenX, GROUND_Y - 300, 260, 300, 14);
    ctx.fill();
    ctx.fillStyle = '#2b2b33';
    roundRect(ctx, ovenX + 30, GROUND_Y - 250, 200, 130, 8);
    ctx.fill();
    ctx.fillStyle = '#ff8a3c';
    ctx.beginPath();
    ctx.moveTo(ovenX + 50, GROUND_Y - 140);
    ctx.quadraticCurveTo(ovenX + 70, GROUND_Y - 220, ovenX + 95, GROUND_Y - 140);
    ctx.quadraticCurveTo(ovenX + 130, GROUND_Y - 215, ovenX + 160, GROUND_Y - 140);
    ctx.quadraticCurveTo(ovenX + 185, GROUND_Y - 215, ovenX + 210, GROUND_Y - 140);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(ovenX + 30, GROUND_Y - 100, 200, 10);
    // Hanging copper pots on a rail, and a shelf of jars.
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(520, 56, 500, 8);
    for (let i = 0; i < 3; i += 1) {
      const px = 580 + i * 150;
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(px, 64, 4, 26);
      ctx.fillStyle = '#b87333';
      ctx.beginPath();
      ctx.ellipse(px + 2, 118, 40, 26, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#d99a5b';
      ctx.beginPath();
      ctx.ellipse(px - 6, 110, 16, 9, -0.3, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#8a6136';
    ctx.fillRect(1020, 130, 200, 12);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(1040, 96, 26, 34);
    ctx.fillStyle = '#e07840';
    ctx.fillRect(1080, 96, 26, 34);
    ctx.fillStyle = '#57a047';
    ctx.fillRect(1120, 96, 26, 34);
  }

  // Ground.
  ctx.fillStyle = colors.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = colors.groundTop;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
  if (stage === 2) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = -((d) % 90); x < VIEW.width; x += 90) ctx.fillRect(x, GROUND_Y, 3, VIEW.height - GROUND_Y);
  } else if (stage === 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = -((d) % 110); x < VIEW.width; x += 110) ctx.fillRect(x, GROUND_Y, 4, VIEW.height - GROUND_Y);
  }
  // Distance milestone signs every 250 m.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let m = 250; m < GOAL_METERS; m += 250) {
    const sx = m * PX_PER_METER - world.distancePx + 1280;
    if (sx < -40 || sx > VIEW.width + 40) continue;
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(sx - 3, GROUND_Y - 64, 6, 64);
    ctx.fillStyle = '#f7ead0';
    roundRect(ctx, sx - 34, GROUND_Y - 96, 68, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#5a3d24';
    ctx.fillText(`${m} m`, sx, GROUND_Y - 73);
  }
  // The forest gate at the finish.
  const gateX = GOAL_METERS * PX_PER_METER - world.distancePx + 1280;
  if (gateX > -120 && gateX < VIEW.width + 120) {
    ctx.fillStyle = '#4e7a35';
    ctx.fillRect(gateX - 90, GROUND_Y - 220, 22, 220);
    ctx.fillRect(gateX + 68, GROUND_Y - 220, 22, 220);
    ctx.fillStyle = '#2f5d33';
    ctx.beginPath();
    ctx.moveTo(gateX - 100, GROUND_Y - 220);
    ctx.quadraticCurveTo(gateX, GROUND_Y - 300, gateX + 100, GROUND_Y - 220);
    ctx.lineTo(gateX + 68, GROUND_Y - 220);
    ctx.quadraticCurveTo(gateX, GROUND_Y - 268, gateX - 68, GROUND_Y - 220);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('FOREST', gateX, GROUND_Y - 238);
  }
}

// ---------------------------------------------------------------- obstacles

function drawObstacle(ctx, world, ob) {
  const def = OBSTACLES[ob.kind];
  const x = ob.x;
  const y = ob.y;
  ctx.save();
  if (ob.kind === 'fence') {
    ctx.fillStyle = '#a9804e';
    ctx.fillRect(x, y, 8, def.h);
    ctx.fillRect(x + def.w - 8, y, 8, def.h);
    ctx.fillRect(x, y + 14, def.w, 9);
    ctx.fillRect(x, y + 40, def.w, 9);
    ctx.fillStyle = '#8a6b3f';
    ctx.fillRect(x, y, def.w, 6);
  } else if (ob.kind === 'haybale') {
    ctx.fillStyle = '#e8c15a';
    roundRect(ctx, x, y, def.w, def.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#b98d3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + def.w / 2, y + def.h / 2, 26, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + def.w / 2, y + def.h / 2, 12, 0, TAU);
    ctx.stroke();
  } else if (ob.kind === 'pumpkin') {
    ctx.save();
    ctx.translate(x + def.w / 2, y + def.h / 2);
    ctx.rotate(ob.roll || 0);
    ctx.fillStyle = '#e07840';
    ellipse(ctx, 0, 0, 32, 28);
    ctx.fillStyle = '#c85f2e';
    ctx.beginPath();
    ctx.ellipse(-10, 0, 4, 26, 0.2, 0, TAU);
    ctx.ellipse(10, 0, 4, 26, -0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#4e7a35';
    ctx.fillRect(-4, -36, 8, 12);
    ctx.restore();
  } else if (ob.kind === 'puddle') {
    ctx.fillStyle = '#6b4a2a';
    ellipse(ctx, x + def.w / 2, GROUND_Y - 4, def.w / 2, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ellipse(ctx, x + def.w / 2 - 18, GROUND_Y - 6, 26, 4);
  } else if (ob.kind === 'pitchfork') {
    ctx.strokeStyle = '#8a6136';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 17, GROUND_Y);
    ctx.lineTo(x + 17, y + 26);
    ctx.stroke();
    ctx.strokeStyle = '#c0c8d0';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 17 + i * 11, y + 26);
      ctx.lineTo(x + 17 + i * 11, y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 26);
    ctx.lineTo(x + 28, y + 26);
    ctx.stroke();
  } else if (ob.kind === 'lantern') {
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + def.w / 2, 0);
    ctx.lineTo(x + def.w / 2, y);
    ctx.stroke();
    ctx.fillStyle = '#f7c948';
    roundRect(ctx, x, y, def.w, def.h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(247,201,72,0.28)';
    ellipse(ctx, x + def.w / 2, y + def.h / 2, 46, 44);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(x + 6, y + 4, def.w - 12, 4);
  } else if (ob.kind === 'oven') {
    ctx.fillStyle = '#5a5a66';
    roundRect(ctx, x, y, def.w, def.h, 8);
    ctx.fill();
    ctx.fillStyle = '#2b2b33';
    roundRect(ctx, x + 12, y + 18, def.w - 24, 44, 6);
    ctx.fill();
    ctx.fillStyle = '#ff8a3c';
    ctx.beginPath();
    ctx.moveTo(x + 26, y + 58);
    ctx.quadraticCurveTo(x + 34, y + 30, x + 46, y + 58);
    ctx.quadraticCurveTo(x + 58, y + 34, x + 70, y + 58);
    ctx.quadraticCurveTo(x + 84, y + 32, x + 96, y + 58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(x + 12, y + 72, def.w - 24, 8);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(x + 30, y + 88, 6, 0, TAU);
    ctx.arc(x + 54, y + 88, 6, 0, TAU);
    ctx.fill();
  } else if (ob.kind === 'knife') {
    const wob = Math.sin(world.time * 6 + x * 0.02) * 6;
    ctx.save();
    ctx.translate(x + def.w / 2, y + def.h / 2 + wob);
    ctx.rotate(0.12);
    ctx.fillStyle = '#d7dde5';
    ctx.beginPath();
    ctx.moveTo(-44, -8);
    ctx.lineTo(18, -8);
    ctx.lineTo(44, 0);
    ctx.lineTo(18, 8);
    ctx.lineTo(-44, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(-44, -7, -18, 14);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(-62, -7, 18, 14);
    ctx.restore();
  } else if (ob.kind === 'gravy') {
    ctx.fillStyle = '#a5692e';
    ellipse(ctx, x + def.w / 2, GROUND_Y - 4, def.w / 2, 9);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ellipse(ctx, x + def.w / 2 - 20, GROUND_Y - 6, 30, 4);
  }
  ctx.restore();
}

function drawPickup(ctx, world, p) {
  const bobY = p.y + Math.sin(world.time * 3 + p.bob) * 5;
  ctx.save();
  ctx.translate(p.x, bobY);
  if (p.kind === 'corn') {
    ctx.fillStyle = '#ffd94a';
    ellipse(ctx, 0, 0, 11, 18);
    ctx.strokeStyle = '#d9a514';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 6, -14);
      ctx.lineTo(i * 6, 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#4e7a35';
    ctx.beginPath();
    ctx.moveTo(-8, 14);
    ctx.lineTo(8, 14);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'golden') {
    ctx.fillStyle = '#ffb703';
    ellipse(ctx, 0, 0, 14, 22);
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, world.time * 2, world.time * 2 + 4.5);
    ctx.stroke();
    ctx.fillStyle = '#4e7a35';
    ctx.beginPath();
    ctx.moveTo(-9, 18);
    ctx.lineTo(9, 18);
    ctx.lineTo(0, 32);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#fff';
    ctx.save();
    ctx.rotate(Math.sin(world.time * 2 + p.bob) * 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 18, 0.4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ff9db0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(-3, 12);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawHaystack(ctx, h, hidden, time) {
  ctx.save();
  ctx.translate(h.x + h.w / 2, GROUND_Y);
  if (hidden) ctx.translate(Math.sin(time * 30) * 2, 0);
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.moveTo(-h.w / 2, 0);
  ctx.quadraticCurveTo(-h.w / 2 + 10, -h.h, 0, -h.h);
  ctx.quadraticCurveTo(h.w / 2 - 10, -h.h, h.w / 2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b98d3f';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 18, -8);
    ctx.quadraticCurveTo(i * 22, -h.h / 2, i * 14, -h.h + 12);
    ctx.stroke();
  }
  if (hidden) {
    // Only the tip of the tail feathers pokes out.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(-8, -h.h + 4, 12, 5, -0.4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- HUD

function drawHud(ctx, world) {
  const t = world.turkey;
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(20,16,10,0.42)';
  roundRect(ctx, 14, 12, VIEW.width - 28, 64, 12);
  ctx.fill();

  // Hearts.
  for (let i = 0; i < 3; i += 1) heart(ctx, 44 + i * 34, 44, 26, i < world.hearts);
  // Score and corn.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${world.score}`, 150, 46);
  ctx.fillStyle = '#ffe27a';
  ctx.fillText(`CORN ${world.corn}`, 330, 46);

  // Distance bar: the whole escape, with stage ticks and the forest gate.
  const barX = 480;
  const barW = 470;
  const barY = 30;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, barY, barW, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, barX, barY, barW * Math.min(1, world.meters / GOAL_METERS), 14, 7);
  ctx.fill();
  for (const s of STAGES) {
    const sx = barX + (s.from / GOAL_METERS) * barW;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(sx, barY - 4, 2, 22);
  }
  // A little turkey marker for Tom, and a pine for the forest gate.
  const tx = barX + (world.meters / GOAL_METERS) * barW;
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(tx, barY + 32, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(tx + 6, barY + 30);
  ctx.lineTo(tx + 13, barY + 33);
  ctx.lineTo(tx + 6, barY + 35);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f7a33';
  ctx.beginPath();
  ctx.moveTo(barX + barW + 16, barY + 18);
  ctx.lineTo(barX + barW + 24, barY + 34);
  ctx.lineTo(barX + barW + 8, barY + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(world.meters)} / ${GOAL_METERS} m`, barX + barW / 2, barY + 40);

  // Dash stamina.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 1000, 30, 120, 12, 6);
  ctx.fill();
  ctx.fillStyle = t.stamina >= TURKEY.dashCost ? '#4fc3f7' : '#90a4ae';
  roundRect(ctx, 1000, 30, 120 * (t.stamina / 100), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DASH', 1000, 58);
  ctx.textAlign = 'right';
  ctx.fillText('M mute', VIEW.width - 30, 58);

  // Farmer proximity: a red edge and a warning when he is on screen.
  if (world.danger) {
    const pulse = 0.25 + Math.sin(world.time * 8) * 0.12;
    const grad = ctx.createLinearGradient(0, 0, 160, 0);
    grad.addColorStop(0, `rgba(214,40,40,${pulse + 0.25})`);
    grad.addColorStop(1, 'rgba(214,40,40,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 160, VIEW.height);
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText("HE'S RIGHT BEHIND YOU!", 24, 120);
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(214,40,40,${world.flash * 0.25})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const b = world.banner;
  const a = b.t < 0.3 ? b.t / 0.3 : b.t > 2.1 ? Math.max(0, (2.6 - b.t) / 0.5) : 1;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.fillText(b.text, VIEW.width / 2, 190);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(b.sub, VIEW.width / 2, 228);
  ctx.restore();
}

function drawFloats(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px system-ui, sans-serif';
  for (const f of world.floats) {
    ctx.globalAlpha = 1 - f.t / f.life;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.t * 46);
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- screens

function button(ctx, id, world, x, y, w, h, label, hot) {
  world.uiButtons.push({ id, x, y, w, h });
  ctx.save();
  ctx.fillStyle = hot ? '#ffd94a' : 'rgba(255,255,255,0.92)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.fillStyle = '#3a2a18';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 9);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,14,8,0.35)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawTurkey(ctx, world, 300, GROUND_Y, {});
  // The farmer lurks at the left, pitchfork ready.
  drawFarmer(ctx, world, 90, GROUND_Y);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 16;
  ctx.fillText('GOBBLE DASH', VIEW.width / 2, 150);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffe27a';
  ctx.fillText('The Great Turkey Escape', VIEW.width / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Thanksgiving morning. The farmer has the oven on and the knife out.', VIEW.width / 2, 250);
  ctx.fillText('Run 1,500 metres through the farmyard, the barn and the kitchen —', VIEW.width / 2, 280);
  ctx.fillText('and reach the forest before he catches you.', VIEW.width / 2, 310);

  panel(ctx, VIEW.width / 2 - 330, 350, 660, 132);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('SPACE / ↑ / CLICK — jump      ↓ — slide      SHIFT — dash', VIEW.width / 2, 386);
  ctx.fillText('H — hide in a haystack      P — pause      M — mute', VIEW.width / 2, 420);
  ctx.fillStyle = '#ffe27a';
  ctx.fillText('Corn lures the farmer back. Golden corn refills your dash.', VIEW.width / 2, 454);

  button(ctx, 'start', world, VIEW.width / 2 - 130, 510, 260, 64, 'START THE RUN', true);
  if (world.best.score > 0 || world.best.meters > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`Best escape: ${world.best.meters} m · ${world.best.score} points`, VIEW.width / 2, 620);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('An original game — no turkeys were harmed. The farmer is still looking.', VIEW.width / 2, 660);
  ctx.restore();
}

function drawEnd(ctx, world, escaped) {
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(30,90,40,0.45)' : 'rgba(60,10,10,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (escaped) {
    drawTurkey(ctx, world, 300, GROUND_Y, { standing: true });
  } else {
    drawFarmer(ctx, world, 300, GROUND_Y);
    drawTurkey(ctx, world, 420, GROUND_Y, { standing: true });
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 14;
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2 + 120, 190);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffe27a';
  ctx.fillText(
    escaped ? 'Tom lives to gobble another day!' : 'Thanksgiving dinner is served… it is Tom.',
    VIEW.width / 2 + 120, 240,
  );
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  const cx = VIEW.width / 2 + 120;
  ctx.fillText(`Distance: ${Math.floor(world.meters)} m of ${GOAL_METERS} m`, cx, 300);
  ctx.fillText(`Score: ${world.score} points   ·   Corn: ${world.corn}`, cx, 334);
  ctx.fillText(`Stumbles: ${world.stats.stumbles}   ·   Best combo: x${world.stats.bestCombo}`, cx, 368);
  ctx.fillText(`Jumps: ${world.stats.jumps} · Slides: ${world.stats.slides} · Hides: ${world.stats.hides}`, cx, 402);
  button(ctx, 'restart', world, cx - 140, 440, 280, 64, 'RUN AGAIN  (R)', true);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Best escape: ${world.best.meters} m · ${world.best.score} points`, cx, 548);
  ctx.restore();
}

function drawPaused(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,8,6,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 300);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Tom is catching his breath. The farmer is not.', VIEW.width / 2, 350);
  button(ctx, 'resume', world, VIEW.width / 2 - 130, 400, 260, 60, 'RESUME  (P)', true);
  ctx.restore();
}

// ---------------------------------------------------------------- frame

/** Draw one frame. `world.uiButtons` is rebuilt here every frame. */
export function render(ctx, world) {
  const colors = stageColors(world);
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  world.uiButtons.length = 0;
  drawScenery(ctx, world, colors);

  if (world.screen === SCREEN_PLAY || world.screen === SCREEN_PAUSED) {
    for (const h of world.haystacks) {
      const hidden = world.turkey.hidden
        && TURKEY.x + TURKEY.width > h.x && TURKEY.x < h.x + h.w;
      drawHaystack(ctx, h, hidden, world.time);
    }
    for (const p of world.pickups) {
      if (!p.taken) drawPickup(ctx, world, p);
    }
    for (const ob of world.obstacles) drawObstacle(ctx, world, ob);

    // The farmer, when he is close enough to see.
    if (world.farmerState === 'search') {
      drawFarmer(ctx, world, Math.max(60, TURKEY.x - 190), GROUND_Y);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', Math.max(60, TURKEY.x - 190), GROUND_Y - 170);
    } else if (world.farmerGap < FARMER.visibleGap) {
      const fx = TURKEY.x - world.farmerGap * 5.4;
      drawFarmer(ctx, world, Math.max(-40, fx), GROUND_Y);
    }

    // The turkey — blinking while invulnerable, absent while hidden.
    const t = world.turkey;
    if (!t.hidden && !(t.stumbleT > 0 && Math.floor(world.time * 12) % 2 === 0)) {
      drawTurkey(ctx, world, TURKEY.x + 32, t.y, {});
    }
  }

  drawParticles(ctx, world);
  drawFloats(ctx, world);

  if (world.screen === SCREEN_PLAY || world.screen === SCREEN_PAUSED) {
    drawHud(ctx, world);
    drawBanner(ctx, world);
    // Early hints for the first seconds of a run.
    if (world.meters < 60 && world.screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPACE to jump · ↓ to slide · SHIFT to dash · H to hide in hay', VIEW.width / 2, 660);
    }
  }
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_CAUGHT) drawEnd(ctx, world, false);
  if (world.screen === SCREEN_ESCAPED) drawEnd(ctx, world, true);
  if (world.screen === SCREEN_PAUSED) drawPaused(ctx, world);
  ctx.restore();
}
