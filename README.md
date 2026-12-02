# Lumen Tide

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/DullVentura/make-fun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/DullVentura/make-fun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game built for the make.fun bounty
[best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000).

Pilot a tide-skiff through the void. Shoot void mines in **your prism colour**
for triple points (Q switches colour), touch lumen orbs to collect them, and
chain colour matches to raise the multiplier to x5. Three lives; each wave is
faster than the last. Every fifth wave a **Prism Leviathan** bosses the field —
break its 12 hit points for +500, two power-ups and a spare bomb. Kills drop
**SPREAD** (triple shot), **SHIELD** (eats one hit) and **SURGE** (slow field,
double points) power-ups, and **B** drops a bomb that clears the field.

- **Play:** open `game/index.html` in a desktop browser (or `node serve.ts`,
  then http://localhost:8080). No network requests, no build step.
- **Controls:** Arrows / WASD or mouse to steer, Space or click to fire,
  Q / C / right-click to switch prism, 1/2/3 to pick a colour, B to drop a
  bomb, P to pause, M to mute.
- **Files:** `main.ts` hands the game in (copies `game/` and `screenshots/`,
  writes `dossier.json`); `game/src/` holds one module per job; `vendor/`
  holds the kit's make.fun library unchanged.
- **Screenshots:** real renders of the game's own code (`?shot=` scenes).

License: MIT.
