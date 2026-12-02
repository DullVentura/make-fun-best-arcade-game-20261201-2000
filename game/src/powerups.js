// Power-ups: what a kill sometimes drops and a boss always drops twice. Touch one
// to take it: SPREAD fires three bolts at once, SHIELD eats the next hit, SURGE
// slows the whole field and doubles every point while it lasts.
import { FIELD, POWERUP } from './config.js';

export const POWERUP_KINDS = ['spread', 'shield', 'surge'];

export function spawnPowerup(state, x, y, kind) {
  const picked = kind ?? POWERUP_KINDS[Math.floor(state.random() * POWERUP_KINDS.length)];
  state.powerups.push({
    kind: picked,
    x: Math.max(30, Math.min(FIELD.width - 30, x)),
    y,
    radius: POWERUP.radius,
    speed: POWERUP.speed * (0.85 + state.random() * 0.3),
    phase: state.random() * Math.PI * 2,
  });
}

export function updatePowerups(state, dt) {
  for (const powerup of state.powerups) {
    powerup.y += powerup.speed * dt;
    powerup.phase += dt * 2.4;
    powerup.x += Math.sin(powerup.phase) * 18 * dt;
  }
  state.powerups = state.powerups.filter((powerup) => powerup.y < FIELD.height + 40);
}

/** Switch a power-up on. The caller announces it with the 'powerup' event. */
export function applyPowerup(state, kind) {
  if (kind === 'spread') state.spreadTimer = POWERUP.spreadSeconds;
  else if (kind === 'shield') state.shield = true;
  else if (kind === 'surge') state.surgeTimer = POWERUP.surgeSeconds;
  state.powerupsCollected += 1;
  state.events.push('powerup');
}

export { POWERUP };
