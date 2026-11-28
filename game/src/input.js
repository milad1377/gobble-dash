// Gobble Dash — keyboard, mouse and touch input. The game reads edges
// (pressed this frame) for jumps and slides, and held keys for the rest,
// so a tap and a held key feel the same.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    click: null, // {x, y} in canvas pixels, consumed by the game each frame
    pointer: { x: 0, y: 0, down: false },
  };

  const KEYMAP = {
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump',
    ArrowDown: 'slide', KeyS: 'slide',
    ShiftLeft: 'dash', ShiftRight: 'dash', KeyD: 'dash',
    KeyH: 'hide',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute',
    KeyR: 'restart', Enter: 'start',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      event.preventDefault();
    }
    if (!event.repeat) {
      input.keys.add(action);
      input.pressed.add(action);
    }
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input.keys.delete(action);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.pressed.clear();
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event);
    input.pointer = { x: p.x, y: p.y, down: true };
    input.click = p;
  });
  canvas.addEventListener('pointerup', () => { input.pointer.down = false; });
  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(event);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
  });

  return input;
}

/** Was `action` pressed since the last frame? Consumes the edge. */
export function wasPressed(input, action) {
  if (input.pressed.has(action)) {
    input.pressed.delete(action);
    return true;
  }
  return false;
}

/** Is `action` held down right now? */
export function isHeld(input, action) {
  return input.keys.has(action);
}

/** Take and clear this frame's click, if any. */
export function takeClick(input) {
  const c = input.click;
  input.click = null;
  return c;
}

/** Clear the edges at the end of a frame so nothing fires twice. */
export function endFrame(input) {
  input.pressed.clear();
}
