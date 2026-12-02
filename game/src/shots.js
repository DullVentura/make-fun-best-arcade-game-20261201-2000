// The screenshot scenes behind ?shot=start|play|climax|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (dodge the nearest mine, chase the nearest orb, fire always, match the prism to the nearest
// mine), so the frame is what a short game really looks like and the same seed always gives
// the same frame. The end scene's pilot never fires and never moves, so it is caught out.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { bossOf } from './boss.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const CLIMAX_SECONDS = 52;
const END_LIMIT_SECONDS = 600;
const BOSS_HUNT_LIMIT_SECONDS = 320;
const BOSS_FIGHT_SECONDS = 8;
const SAMPLE = 1 / 30;

/** A stand-in for the live input, driven by the autopilot's steering each step. */
function pilotInput(state, skill) {
  return {
    steer() {
      if (skill < 1) return { x: 0, y: 0 };
      const player = state.player;
      let threat = null;
      let threatDist = Infinity;
      for (const mine of state.mines) {
        const dy = mine.y - player.y;
        if (dy > -40 && dy < 260) {
          const dist = Math.abs(mine.x - player.x) + dy;
          if (dist < threatDist) {
            threatDist = dist;
            threat = mine;
          }
        }
      }
      let targetX = player.x;
      if (threat && Math.abs(threat.x - player.x) < 110) {
        targetX = threat.x < player.x ? player.x + 160 : player.x - 160;
      } else {
        let orb = null;
        for (const item of state.orbs) {
          if (orb === null || item.y > orb.y) orb = item;
        }
        if (orb) targetX = orb.x;
      }
      const dx = targetX - player.x;
      return { x: dx > 14 ? 1 : dx < -14 ? -1 : 0, y: 0 };
    },
    firing() { return skill >= 0.5; },
    pointerPos() { return null; },
    tickPointer() {},
    takePrismPick() { return -1; },
  };
}

/** Match the prism to the nearest mine above the skiff, so chains actually build. */
function matchPrism(state) {
  let nearest = null;
  for (const mine of state.mines) {
    if (mine.y < state.player.y && (nearest === null || mine.y > nearest.y)) nearest = mine;
  }
  if (nearest) state.player.prism = nearest.prism;
}

/**
 * Set `world` to the named scene (start, play, climax or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'climax' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, pilotInput(world.state, 1), true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? END_LIMIT_SECONDS : name === 'climax' ? CLIMAX_SECONDS : PLAY_SECONDS;
  // The end scene's pilot fires but never steers, so it scores a little and is caught out.
  const skill = name === 'end' ? 0.5 : 1;
  if (name === 'climax') {
    // Play forward until the wave-5 Leviathan opens, then fight it for a few seconds:
    // the climax frame shows the boss, its health bar, power-ups and a live chain.
    // A pilot caught out restarts the hunt (a fresh run of the same game, same seed
    // stream) and tries again; after three failed hunts it falls back to a plain
    // 52-second play, so the frame is always a real game in progress.
    let fought = false;
    for (let attempt = 0; attempt < 3 && !fought; attempt += 1) {
      let bossSeen = false;
      for (let index = 0; index < BOSS_HUNT_LIMIT_SECONDS / STEP; index += 1) {
        matchPrism(world.state);
        if (world.step(STEP, pilotInput(world.state, skill), false) & EVENT_OVER) {
          world.reset();
          break;
        }
        if (bossOf(world.state)) { bossSeen = true; break; }
      }
      if (!bossSeen) continue;
      fought = true;
      for (let index = 0; index < BOSS_FIGHT_SECONDS / STEP; index += 1) {
        matchPrism(world.state);
        if (world.state.bombs > 0 && world.state.mines.length > 14) world.detonateBomb();
        if (world.step(STEP, pilotInput(world.state, skill), false) & EVENT_OVER) {
          world.reset();
          fought = false;
          break;
        }
      }
    }
    if (!fought) {
      world.reset();
      for (let index = 0; index < CLIMAX_SECONDS / STEP; index += 1) {
        matchPrism(world.state);
        if (world.step(STEP, pilotInput(world.state, skill), false) & EVENT_OVER) break;
      }
    }
  } else {
    for (let index = 0; index < seconds / STEP; index += 1) {
      matchPrism(world.state);
      if (skill === 1 && world.state.bombs > 0 && world.state.mines.length > 14) world.detonateBomb();
      if (world.step(STEP, pilotInput(world.state, skill), false) & EVENT_OVER) break;
    }
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

export { SAMPLE, FIELD };
