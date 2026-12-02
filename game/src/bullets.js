// Prism bolts: the shots the skiff fires. A bolt carries the prism colour it was fired in,
// so the world can pay triple when it hits a mine of the same colour.
import { FIELD, PLAYER } from './config.js';

export function spawnBolt(state) {
  const player = state.player;
  state.bullets.push({
    x: player.x,
    y: player.y - PLAYER.radius - 6,
    radius: 5,
    prism: player.prism,
  });
}

export function updateBullets(state, dt) {
  for (const bullet of state.bullets) bullet.y -= PLAYER.bulletSpeed * dt;
  state.bullets = state.bullets.filter((bullet) => bullet.y > -20);
}

export { FIELD };
