// Keyboard and pointer input. Held keys give a steering direction; one-shot presses (start,
// restart, pause, prism switch, mute) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice. The pointer steers the skiff
// when the mouse moves, and holding its button fires.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_PRISM = 4;
export const ACTION_MUTE = 8;
export const ACTION_BOMB = 16;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const PRISM_KEYS = new Set(['KeyQ', 'KeyC']);
const MUTE_KEYS = new Set(['KeyM']);
const BOMB_KEYS = new Set(['KeyB']);
const FIRE_KEYS = new Set(['Space']);
const PRISM_DIGITS = { Digit1: 0, Digit2: 1, Digit3: 2 };

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let fireKey = false;
  let firePointer = false;
  let actions = 0;
  let pointer = null;
  let pointerFresh = 0;
  let prismPick = -1;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (FIRE_KEYS.has(event.code)) fireKey = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (PRISM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PRISM;
    } else if (MUTE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (BOMB_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BOMB;
    } else if (event.code in PRISM_DIGITS) {
      if (!event.repeat) prismPick = PRISM_DIGITS[event.code];
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (FIRE_KEYS.has(event.code)) fireKey = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false; right = false; up = false; down = false; fireKey = false; firePointer = false;
  });
  target.addEventListener('pointerdown', (event) => {
    if (event.button === 2) {
      actions |= ACTION_PRISM;
      return;
    }
    firePointer = true;
    actions |= ACTION_CONFIRM;
    pointer = { x: event.clientX, y: event.clientY };
    pointerFresh = 0.6;
  });
  target.addEventListener('pointerup', () => { firePointer = false; });
  target.addEventListener('pointermove', (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    pointerFresh = 0.6;
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Steering direction: -1/0/1 on each axis, from the held keys. */
    steer() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    firing() {
      return fireKey || firePointer;
    },
    /** The pointer's logical position and how recently it moved, for mouse steering. */
    pointerPos(scale) {
      if (!pointer || pointerFresh <= 0) return null;
      return { x: pointer.x * scale.x + (scale.ox || 0), y: pointer.y * scale.y + (scale.oy || 0) };
    },
    tickPointer(dt) {
      if (pointerFresh > 0) pointerFresh -= dt;
    },
    /** A directly picked prism colour (keys 1/2/3), or -1 when none was picked. */
    takePrismPick() {
      const picked = prismPick;
      prismPick = -1;
      return picked;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
