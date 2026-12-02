// Void mines: the threat. Drifters sway down, darts streak straight and fast, splitters are
// big and slow and break into two shards when shot, weavers zig-zag fast across the field,
// and the Leviathan (boss.js) hovers at the top. Every mine wears one prism colour.
import { BOSS, FIELD, MINE, WEAVER } from './config.js';

const KINDS = ['drifter', 'dart', 'splitter', 'weaver'];

export function spawnMine(state) {
  const random = state.random;
  const wave = state.wave;
  let kind = 'drifter';
  const roll = random();
  if (wave >= 3 && roll < 0.12) kind = 'splitter';
  else if (wave >= 2 && roll < 0.22) kind = 'weaver';
  else if (wave >= 2 && roll < 0.52) kind = 'dart';
  const spec = MINE[kind];
  const speedScale = 1 + (wave - 1) * 0.07;
  state.mines.push({
    kind,
    x: 40 + random() * (FIELD.width - 80),
    y: -40,
    radius: spec.radius,
    speed: spec.speed * speedScale * (0.9 + random() * 0.2),
    prism: Math.floor(random() * 3),
    phase: random() * Math.PI * 2,
    sway: kind === 'drifter' ? 40 + random() * 50 : kind === 'weaver' ? WEAVER.sway : 0,
    hp: kind === 'splitter' ? 2 : 1,
    spin: (random() - 0.5) * 1.6,
    angle: random() * Math.PI * 2,
  });
}

/** Lumen orbs drift down slowly: touch one to collect it, matched to your prism or not. */
export function spawnOrb(state) {
  const random = state.random;
  state.orbs.push({
    x: 40 + random() * (FIELD.width - 80),
    y: -24,
    radius: 13,
    prism: Math.floor(random() * 3),
    phase: random() * Math.PI * 2,
    speed: 70 * (0.85 + random() * 0.3),
  });
}

export function updateEnemies(state, dt) {
  for (const mine of state.mines) {
    mine.y += mine.speed * dt;
    mine.angle += mine.spin * dt;
    if (mine.kind === 'leviathan') {
      // The boss hovers: it never drifts off the bottom of the field.
      if (mine.y > BOSS.hoverY) mine.y = BOSS.hoverY;
      mine.phase += dt;
      mine.x += Math.sin(mine.phase) * mine.sway * dt;
    } else if (mine.kind === 'weaver') {
      mine.phase += dt * WEAVER.zigzag;
      mine.x += Math.sin(mine.phase) * WEAVER.sway * dt;
    } else if (mine.kind === 'drifter' || mine.kind === 'splitter') {
      mine.phase += dt * 2;
      mine.x += Math.sin(mine.phase) * mine.sway * dt;
    }
  }
  state.mines = state.mines.filter((mine) => mine.y < FIELD.height + 60);
  for (const orb of state.orbs) {
    orb.y += orb.speed * dt;
    orb.phase += dt * 2.4;
    orb.x += Math.sin(orb.phase) * 18 * dt;
  }
  state.orbs = state.orbs.filter((orb) => orb.y < FIELD.height + 40);
}

/** A splitter shot apart leaves two fast shards behind. */
export function splitMine(state, mine) {
  for (const side of [-1, 1]) {
    state.mines.push({
      kind: 'drifter',
      x: mine.x + side * 26,
      y: mine.y,
      radius: 12,
      speed: mine.speed * 1.5,
      prism: mine.prism,
      phase: mine.phase,
      sway: 70,
      hp: 1,
      spin: side * 2.4,
      angle: 0,
    });
  }
}

export { KINDS };
