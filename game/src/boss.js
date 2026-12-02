// The Prism Leviathan: the boss that opens every fifth wave. It is one mine with
// twelve hit points that hovers near the top of the field, spits darts while it
// lives, and pays a big bonus plus two power-ups and a spare bomb when it breaks.
import { BOSS, FIELD } from './config.js';

export function bossOf(state) {
  return state.mines.find((mine) => mine.kind === 'leviathan');
}

export function spawnBoss(state) {
  state.mines.push({
    kind: 'leviathan',
    x: FIELD.width / 2,
    y: -BOSS.radius - 10,
    radius: BOSS.radius,
    speed: BOSS.speed,
    prism: Math.floor(state.random() * 3),
    phase: 0,
    sway: 60,
    hp: BOSS.hp,
    maxHp: BOSS.hp,
    spin: 0.25,
    angle: 0,
  });
  state.bossSpawnTimer = BOSS.dartEvery;
  state.events.push('boss');
  state.floaters.push({
    x: FIELD.width / 2,
    y: 210,
    text: 'PRISM LEVIATHAN',
    color: '#ff5a5a',
    ttl: 2,
    max: 2,
  });
}

/** While the boss lives it spits a pair of darts at the skiff every few seconds. */
export function updateBoss(state, dt) {
  const boss = bossOf(state);
  if (!boss) return;
  state.bossSpawnTimer -= dt;
  if (state.bossSpawnTimer > 0) return;
  state.bossSpawnTimer = BOSS.dartEvery;
  for (const side of [-1, 1]) {
    state.mines.push({
      kind: 'dart',
      x: boss.x + side * 46,
      y: boss.y + 30,
      radius: 13,
      speed: 240,
      prism: Math.floor(state.random() * 3),
      phase: 0,
      sway: 0,
      hp: 1,
      spin: 0,
      angle: 0,
    });
  }
}

export { BOSS };
