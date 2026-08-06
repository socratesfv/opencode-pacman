# AGENTS.md — Pac-Man Project

## Project type

Vanilla JS game. No build system, no bundler, no package manager, no tests, no linting.

## How to run

Open `src/index.html` in a browser, or serve `src/` with any static HTTP server (e.g. `npx serve src`). Do NOT use `file://` protocol — some browsers block script loading from local files.

## Architecture

4 JS files loaded in order via `<script>` tags (no modules, no imports):

1. **`maze.js`** — Laberinto 28×31, constants (`MAZE`, `TUNNEL_ROW`, `PACMAN_START`, `GHOST_STARTS`)
2. **`game.js`** — State factory (`createGame()`), update logic (`update()`), collision detection. Uses globals from maze.js.
3. **`render.js`** — Canvas drawing (`draw()`). Uses globals from game.js.
4. **`main.js`** — Game loop (`requestAnimationFrame`), keyboard input, overlay screens. Uses all globals above.

All cross-file communication is via `window.*` globals. No ES modules.

## Key patterns

- **Grid**: 0=empty, 1=wall, 2=dot, 3=door (ghost pen). See `maze.js:42-47` for `parseTile()`.
- **Sub-cell movement**: Positions are floats. `PACMAN_SPEED=0.125`, `GHOST_SPEED=0.1` (cells/frame). Alignment checked with `aligned()` tolerance of `1e-3`.
- **Game state object** returned by `createGame()`: `{ state, score, lives, dotsRemaining, grid, pacman, ghosts }`. States: `'start'`, `'playing'`, `'won'`, `'lost'`.
- **Ghost types**: `'hunter'` (chases Pac-Man via Manhattan distance), `'random'` (picks random valid direction). See `game.js:113-142`.
- **Tunnel**: Row 14 wraps around — actors exiting left appear right, and vice versa. Defined in `maze.js:14`.

## Gotchas

- The `grid` in game state is a **copy** of `MAZE`. Dots are eaten by mutating `grid[y][x] = 0`. `MAZE` stays pristine for game restarts.
- Pac-Man is blocked by walls (1) AND doors (3). Ghosts are only blocked by walls (1).
- No `index.js` entrypoint — `main.js` is the entry point that wires everything together.
