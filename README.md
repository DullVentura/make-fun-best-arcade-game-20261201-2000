# Lumen Tide

An original arcade game built for the make.fun bounty
[best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000).

Pilot a tide-skiff through the void. Shoot void mines in **your prism colour**
for triple points (Q switches colour), touch lumen orbs to collect them, and
chain colour matches to raise the multiplier to x5. Three lives; each wave is
faster than the last.

- **Play:** open `game/index.html` in a desktop browser (or `node serve.ts`,
  then http://localhost:8080). No network requests, no build step.
- **Controls:** Arrows / WASD or mouse to steer, Space or click to fire,
  Q / C / right-click to switch prism, 1/2/3 to pick a colour, P to pause,
  M to mute.
- **Files:** `main.ts` hands the game in (copies `game/` and `screenshots/`,
  writes `dossier.json`); `game/src/` holds one module per job; `vendor/`
  holds the kit's make.fun library unchanged.
- **Screenshots:** real renders of the game's own code (`?shot=` scenes).

License: MIT.
