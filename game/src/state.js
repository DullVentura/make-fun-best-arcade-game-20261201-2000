// The whole game state in one object, plus the score chain that pays for risk: matching
// your prism colour chains up, and every 4 chained matches raise the multiplier, to x5.
import { BOMB, CHAIN, FIELD, LIVES, PLAYER, WAVE } from './config.js';

export function createState(random) {
  return {
    random,
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    chain: 0,
    chainTimer: 0,
    multiplier: 1,
    elapsed: 0,
    spawnTimer: 0.8,
    orbTimer: 1.6,
    quotaLeft: WAVE.baseQuota,
    quotaTotal: WAVE.baseQuota,
    mines: [],
    orbs: [],
    bullets: [],
    particles: [],
    floaters: [],
    powerups: [],
    bombs: BOMB.start,
    bombsUsed: 0,
    spreadTimer: 0,
    shield: false,
    surgeTimer: 0,
    bossSpawnTimer: 0,
    player: {
      x: FIELD.width / 2,
      y: 600,
      prism: 0,
      fireTimer: 0,
      invuln: 0,
    },
    shake: 0,
    flash: 0,
    waveBanner: 0,
    deathReason: '',
    over: false,
    kills: 0,
    collected: 0,
    bossKills: 0,
    powerupsCollected: 0,
    /** One-shot event names the loop drains each step, for sounds and announcements. */
    events: [],
  };
}

/** A scoring event: add points, grow the chain when it was a colour match. A surge
 * doubles every award while it lasts, so risk pays twice. */
export function award(state, basePoints, match, x, y) {
  const points = basePoints * state.multiplier * (state.surgeTimer > 0 ? 2 : 1);
  state.score += points;
  if (match) {
    state.chain += 1;
    state.chainTimer = CHAIN.decaySeconds;
    state.multiplier = Math.min(1 + Math.floor(state.chain / CHAIN.perMultiplier), CHAIN.maxMultiplier);
  }
  state.floaters.push({ x, y, text: `+${points}`, color: match ? '#ffd94d' : '#eef4ff', ttl: 0.9, max: 0.9 });
  return points;
}

export function resetState(state) {
  const fresh = createState(state.random);
  fresh.best = state.best;
  Object.assign(state, fresh);
  state.player.x = FIELD.width / 2;
  state.player.y = 600;
}
