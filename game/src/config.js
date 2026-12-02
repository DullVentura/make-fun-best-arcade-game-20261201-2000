// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LIVES = 3;

/** The three prism colours. Matching a target's colour pays triple points. */
export const PRISMS = [
  { name: 'CYAN', main: '#35e0ff', dark: '#0e7fa8', glow: 'rgba(53,224,255,0.55)' },
  { name: 'MAGENTA', main: '#ff4fd8', dark: '#a3138a', glow: 'rgba(255,79,216,0.55)' },
  { name: 'AMBER', main: '#ffb02e', dark: '#a86a00', glow: 'rgba(255,176,46,0.55)' },
];

export const PLAYER = {
  radius: 20,
  speed: 520,
  fireInterval: 0.09,
  bulletSpeed: 880,
  invulnerable: 2,
  minY: 470,
  maxY: 660,
};

export const MINE = {
  drifter: { radius: 20, speed: 82, points: 30 },
  dart: { radius: 13, speed: 250, points: 40 },
  splitter: { radius: 30, speed: 62, points: 50 },
  weaver: { radius: 15, speed: 185, points: 40 },
  leviathan: { radius: 64, speed: 34, points: 500 },
};

export const ORB = { radius: 13, speed: 70, matchPoints: 50, plainPoints: 10 };

/** A weaver is a fast zig-zag mine that crosses the field sideways. */
export const WEAVER = { sway: 55, zigzag: 2 };

/** The Prism Leviathan: a huge mine that bosses every fifth wave. Break it for a
 * big bonus, two power-ups and a spare bomb. */
export const BOSS = { radius: 64, speed: 34, hp: 12, points: 500, everyWave: 5, hoverY: 260, dartEvery: 2.2 };

/** Power-ups dropped by kills (and always two from a boss): spread shot, a shield
 * that eats one hit, and a surge that slows the field and doubles points. */
export const POWERUP = {
  radius: 14,
  speed: 62,
  dropChance: 0.08,
  spreadSeconds: 12,
  surgeSeconds: 8,
  kinds: {
    spread: { color: '#ffd94d', label: 'SPREAD' },
    shield: { color: '#4dff88', label: 'SHIELD' },
    surge: { color: '#b78cff', label: 'SURGE' },
  },
};

/** The bomb (B): clears every mine on the field for half points, and bites the
 * Leviathan for 6 of its hit points instead of killing it. */
export const BOMB = { start: 1, max: 3, bossDamage: 6 };

/** A wave is a quota of mines; clear the quota and the next wave starts, faster. */
export const WAVE = { baseQuota: 10, quotaPerWave: 4, spawnInterval: 0.85, spawnSpeedUp: 0.94, minInterval: 0.42 };

/** Chain: every 4 chained matches raise the multiplier by 1, up to x5. */
export const CHAIN = { perMultiplier: 4, maxMultiplier: 5, decaySeconds: 2.5 };

export const PALETTE = {
  backdrop: '#070a18',
  nebulaA: '#141b3d',
  nebulaB: '#241239',
  panel: 'rgba(10,14,32,0.82)',
  text: '#eef4ff',
  muted: '#93a1c4',
  danger: '#ff5a5a',
  gold: '#ffd94d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-tide.best';
