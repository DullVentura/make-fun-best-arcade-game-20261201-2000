// Prism bolts: the shots the skiff fires. A bolt carries the prism colour it was fired in,
// so the world can pay triple when it hits a mine of the same colour. With SPREAD live
// the skiff fires three bolts at once, fanned out.
import { FIELD, PLAYER } from './config.js';

export function spawnBolt(state) {
  const player = state.player;
  const spread = state.spreadTimer > 0;
  const angles = spread ? [-160, 0, 160] : [0];
  for (const vx of angles) {
    state.bullets.push({
      x: player.x,
      y: player.y - PLAYER.radius - 6,
      vx,
      radius: 6,
      prism: player.prism,
    });
  }
}

export function updateBullets(state, dt) {
  for (const bullet of state.bullets) {
    bullet.y -= PLAYER.bulletSpeed * dt;
    bullet.x += (bullet.vx ?? 0) * dt;
  }
  state.bullets = state.bullets.filter((bullet) => bullet.y > -20 && bullet.x > -20 && bullet.x < FIELD.width + 20);
}

export { FIELD };
