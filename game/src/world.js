// The world: one fixed step advances spawning, movement, collisions and waves, and reports
// what happened as event names the loop turns into sounds and announcements.
import { FIELD, MINE, ORB, PLAYER, WAVE } from './config.js';
import { createState, award, resetState } from './state.js';
import { updatePlayer } from './player.js';
import { spawnMine, spawnOrb, splitMine, updateEnemies } from './enemies.js';
import { spawnBolt, updateBullets } from './bullets.js';
import { spawnExplosion, spawnTrail, updateParticles } from './particles.js';
import { PRISMS } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;

export function createWorld(random) {
  const state = createState(random);
  const world = {
    state,
    reset() {
      resetState(state);
    },
    /** Advance one fixed step. `input` is the live input, or an autopilot stand-in. */
    step(dt, input, attract) {
      state.elapsed += dt;
      if (state.waveBanner > 0) state.waveBanner -= dt;
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
      if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.8);
      if (state.chainTimer > 0) {
        state.chainTimer -= dt;
        if (state.chainTimer <= 0) {
          state.chain = 0;
          state.multiplier = 1;
        }
      }
      input.tickPointer(dt);

      // Spawning: mines against this wave's quota, orbs on their own slow timer.
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.quotaLeft > 0 && !state.over) {
        spawnMine(state);
        state.quotaLeft -= 1;
        const interval = Math.max(WAVE.spawnInterval * Math.pow(WAVE.spawnSpeedUp, state.wave - 1), WAVE.minInterval);
        state.spawnTimer = interval * (0.75 + state.random() * 0.5);
      }
      state.orbTimer -= dt;
      if (state.orbTimer <= 0 && !state.over) {
        spawnOrb(state);
        state.orbTimer = 2.1 + state.random() * 1.2;
      }

      if (updatePlayer(state, input, dt, world.scale)) spawnBolt(state);
      updateBullets(state, dt);
      updateEnemies(state, dt);
      updateParticles(state, dt);
      if (state.player.invuln <= 0 && state.random() < 0.5) {
        spawnTrail(state, state.player.x, state.player.y + 22, PRISMS[state.player.prism].main);
      }

      collideBullets(state);
      collidePlayer(state, attract);
      if (state.over) return EVENT_OVER;

      // Wave clear: quota spent and the field empty of mines.
      if (state.quotaLeft === 0 && state.mines.length === 0) {
        const bonus = 50 * state.wave;
        state.score += bonus;
        state.floaters.push({ x: FIELD.width / 2, y: 300, text: `WAVE ${state.wave} CLEAR  +${bonus}`, color: '#ffd94d', ttl: 1.6, max: 1.6 });
        state.wave += 1;
        state.quotaLeft = WAVE.baseQuota + WAVE.quotaPerWave * (state.wave - 1);
        state.spawnTimer = 1.4;
        state.waveBanner = 2;
        state.events.push('wave-clear');
      }
      return state.over ? EVENT_OVER : 0;
    },
    /** The renderer's client-to-logical pointer mapping, set by main.js each frame. */
    scale: { x: 1, y: 1, ox: 0, oy: 0 },
  };
  return world;
}

function collideBullets(state) {
  for (let b = state.bullets.length - 1; b >= 0; b -= 1) {
    const bullet = state.bullets[b];
    for (let m = state.mines.length - 1; m >= 0; m -= 1) {
      const mine = state.mines[m];
      const dx = bullet.x - mine.x;
      const dy = bullet.y - mine.y;
      const reach = bullet.radius + mine.radius;
      if (dx * dx + dy * dy > reach * reach) continue;
      state.bullets.splice(b, 1);
      mine.hp -= 1;
      if (mine.hp > 0) {
        spawnExplosion(state, mine.x, mine.y, PRISMS[mine.prism].main, 4);
        break;
      }
      const match = bullet.prism === mine.prism;
      const base = MINE[mine.kind].points * (match ? 3 : 1);
      award(state, base, match, mine.x, mine.y);
      state.kills += 1;
      spawnExplosion(state, mine.x, mine.y, PRISMS[mine.prism].main, match ? 22 : 12);
      state.events.push(match ? 'match-kill' : 'plain-kill');
      if (mine.kind === 'splitter') splitMine(state, mine);
      state.mines.splice(m, 1);
      break;
    }
  }
}

function collidePlayer(state, attract) {
  const player = state.player;
  // Orbs: touch to collect; a prism match pays five times a plain touch.
  for (let i = state.orbs.length - 1; i >= 0; i -= 1) {
    const orb = state.orbs[i];
    const dx = player.x - orb.x;
    const dy = player.y - orb.y;
    const reach = PLAYER.radius + orb.radius;
    if (dx * dx + dy * dy > reach * reach) continue;
    const match = orb.prism === player.prism;
    award(state, match ? ORB.matchPoints : ORB.plainPoints, match, orb.x, orb.y);
    state.collected += 1;
    spawnExplosion(state, orb.x, orb.y, PRISMS[orb.prism].main, match ? 10 : 5);
    state.events.push(match ? 'collect-match' : 'collect');
    state.orbs.splice(i, 1);
  }
  if (player.invuln > 0 || state.over) return;
  for (let i = state.mines.length - 1; i >= 0; i -= 1) {
    const mine = state.mines[i];
    const dx = player.x - mine.x;
    const dy = player.y - mine.y;
    const reach = PLAYER.radius + mine.radius - 4;
    if (dx * dx + dy * dy > reach * reach) continue;
    // A hit costs a life and blasts the mines around the skiff clear.
    state.lives -= 1;
    state.chain = 0;
    state.multiplier = 1;
    state.chainTimer = 0;
    state.flash = 1;
    state.shake = 1;
    state.deathReason = 'HIT BY A VOID MINE';
    player.invuln = 2;
    spawnExplosion(state, player.x, player.y, '#ff5a5a', 26);
    state.events.push('hit');
    for (let j = state.mines.length - 1; j >= 0; j -= 1) {
      const other = state.mines[j];
      if (Math.hypot(other.x - player.x, other.y - player.y) < 260) {
        spawnExplosion(state, other.x, other.y, PRISMS[other.prism].main, 8);
        state.mines.splice(j, 1);
      }
    }
    if (state.lives <= 0) {
      state.over = true;
      state.events.push('over');
    } else if (attract) {
      // The title screen's demo never ends: put the life back and keep playing.
      state.lives = 3;
      state.over = false;
    }
    return;
  }
}
