// The tide-skiff: a small triangular ship that steers with the arrow keys or WASD, follows
// the pointer when the mouse moves, and fires prism bolts while Space or the mouse is held.
import { FIELD, PLAYER, PRISMS } from './config.js';

export function updatePlayer(state, input, dt, scale) {
  const player = state.player;
  if (player.invuln > 0) player.invuln -= dt;
  player.fireTimer -= dt;

  const steer = input.steer();
  if (steer.x !== 0 || steer.y !== 0) {
    player.x += steer.x * PLAYER.speed * dt;
    player.y += steer.y * PLAYER.speed * 0.7 * dt;
  } else {
    const target = input.pointerPos(scale);
    if (target) {
      const dx = target.x - player.x;
      const dy = target.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const step = Math.min(dist, PLAYER.speed * 1.4 * dt);
        player.x += (dx / dist) * step;
        player.y += (dy / dist) * step;
      }
    }
  }
  player.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, player.x));
  player.y = Math.max(PLAYER.minY, Math.min(PLAYER.maxY, player.y));

  const pick = input.takePrismPick();
  if (pick >= 0 && pick !== player.prism) {
    player.prism = pick;
    state.events.push('prism');
  }

  if (input.firing() && player.fireTimer <= 0) {
    player.fireTimer = PLAYER.fireInterval;
    return true;
  }
  return false;
}

/** Cycle the prism to the next colour (Q, C or right-click). */
export function cyclePrism(state) {
  state.player.prism = (state.player.prism + 1) % PRISMS.length;
  state.events.push('prism');
}
