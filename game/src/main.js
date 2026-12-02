// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=start|play|climax|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HIT, EVENT_OVER } from './world.js';
import { ACTION_BOMB, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_PRISM, createInput } from './input.js';
import { cyclePrism } from './player.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  /** Drain the world's event names into sounds. */
  function playEvents() {
    for (const event of world.state.events) {
      if (event === 'match-kill') audio.matchKill();
      else if (event === 'plain-kill') audio.plainKill();
      else if (event === 'collect-match') audio.collect(true);
      else if (event === 'collect') audio.collect(false);
      else if (event === 'hit') audio.hit();
      else if (event === 'wave-clear') audio.waveClear();
      else if (event === 'over') audio.gameOver();
      else if (event === 'prism') audio.prismSwitch();
      else if (event === 'powerup') audio.powerup();
      else if (event === 'bomb') audio.bomb();
      else if (event === 'boss') audio.bossSpawn();
      else if (event === 'boss-kill') audio.bossKill();
      else if (event === 'shield-save') audio.shieldSave();
    }
    world.state.events.length = 0;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Three lives, one bomb. Match your prism colour for triple points.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Final score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_PRISM && screen === SCREEN_PLAY) cyclePrism(world.state);
    if (actions & ACTION_BOMB && screen === SCREEN_PLAY) {
      if (world.detonateBomb()) announce('Bomb! The field is clear.');
      else announce('No bombs left. Break the Leviathan for one.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // Attract mode: the demo plays itself behind the title.
      world.step(STEP, autopilotInput(), true);
      playEvents();
      return;
    }
    const events = world.step(STEP, input, false);
    playEvents();
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
  }

  /** The title screen's demo pilot: same steering as the screenshot pilot, imported lazily. */
  let pilot = null;
  function autopilotInput() {
    if (!pilot) pilot = makeAutopilot(world);
    return pilot;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    world.scale = renderer.pointerScale();
    renderer.draw(world.state, screen, best, now);
  }

  // Leaving the tab pauses a running game rather than letting mines fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lumen Tide. Press Space or click to start.');
  requestAnimationFrame(frame);
}

/** A tiny autopilot for the title screen's demo, built without importing shots.js's stage. */
function makeAutopilot(world) {
  return {
    steer() {
      const state = world.state;
      const player = state.player;
      let threat = null;
      for (const mine of state.mines) {
        const dy = mine.y - player.y;
        if (dy > -40 && dy < 260 && Math.abs(mine.x - player.x) < 110) { threat = mine; break; }
      }
      let targetX = player.x;
      if (threat) targetX = threat.x < player.x ? player.x + 160 : player.x - 160;
      else if (state.orbs.length > 0) targetX = state.orbs[0].x;
      const dx = targetX - player.x;
      return { x: dx > 14 ? 1 : dx < -14 ? -1 : 0, y: 0 };
    },
    firing() { return true; },
    pointerPos() { return null; },
    tickPointer() {},
    takePrismPick() { return -1; },
  };
}

if (shot) runShot(shot);
else runGame();
