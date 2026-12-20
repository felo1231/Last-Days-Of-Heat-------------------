# Readme.md

## Project

Last Days of Heat is a Vite + React PWA using Phaser 3 for the 2D game. The UI and game are Arabic-first, with RTL set in [index.html](index.html).

## Commands

- Install: `npm install`
- Develop: `npm run dev` (Vite, host on `0.0.0.0`, port `5173`)
- Build: `npm run build`
- Preview: `npm run preview`
- There is currently no lint or test script. Validate changes with `npm run build` and, for gameplay changes, run the app and exercise the affected scene.

See [HOW-TO-DEPLOY.txt](HOW-TO-DEPLOY.txt) and [vercel.json](vercel.json) for deployment configuration.

## Architecture

- `src/main.jsx` bootstraps React, platform bridges, error reporting, auth/OAuth return handling, and service-worker registration.
- `src/App.jsx` owns top-level session, menu/play/dead mode, HUD, panels, online state, and paused gameplay state.
- `src/components/GameCanvas.jsx` owns the React-to-Phaser bridge and the `window.__whackaPlayCheck` delivery contract.
- `src/game/scenes/` contains Phaser scenes: `MenuScene`, `PlayScene`, `RaceScene`, and `TowerScene`.
- `src/game/systems/` contains survival, world, and audio logic; `src/game/data/` contains configuration and content.
- Shared app/game communication uses `EventBus` from `src/lib/game`; the nearest scene implementation is the authority for run state.

## React and Phaser Rules

- Keep React responsible for authentication, panels, menus, HUD presentation, and platform integration. Keep movement, simulation, and scene state in Phaser unless React is intentionally bridging it.
- Bridge state changes through `EventBus` or small scene APIs exposed by `onSceneReady`; do not introduce a second parallel event bus.
- Preserve scene methods used by React and delivery checks: `startRun()`, `restartRun()` where applicable, `setPaused(boolean)`, `restartRun()`, `returnToMenu()`, plus `scene-ready`, `mode`, `hud`, `notice`, `score-update`, and `game-over` events.
- When changing scene lifecycle, test menu -> play -> death/revive/restart -> menu transitions. Phaser scene shutdown and React StrictMode remounting can expose stale listeners.
- Do not remove the EventBus listener cleanup in `GameCanvas.jsx` or add listeners without matching teardown.

## Assets and PWA

- Declare generated sprites in `src/game/assets.manifest.js`. Asset loading and sprite-sheet normalization are handled by `src/lib/game/BootScene.js`.
- Keep the public asset URL stable and in sync with `public/sw.js` when adding offline-critical media.
- Update the cache name in `public/sw.js` whenever precached files or offline behavior materially change.
- Service-worker registration is intentionally skipped in embedded previews and native shells in `src/main.jsx`; do not move it into every development path.
- Preserve `/manifest.webmanifest` and the SPA fallback in `vercel.json`.

## State and Browser Constraints

- Use existing local/session storage helpers in `src/lib/` rather than ad hoc persistence where one exists.
- Gameplay can run offline after the PWA has cached assets. Avoid adding network-dependent behavior to core scene startup without a fallback.
- `index.html` disables native translation because DOM replacement can break React reconciliation. Do not remove this protection without an equivalent safe translation strategy.
- Mobile layout must respect `--sat`, `--sab`, `--sal`, `--sar` safe-area variables and the visual viewport handling in `src/main.jsx`.
- This app is primarily touch and keyboard controlled; changes should preserve both input paths and the play-check contract in `GameCanvas.jsx`.

## Conventions

- Keep edits minimal and local to the owning scene/component/system.
- Preserve Arabic and RTL presentation unless a feature explicitly adds another locale.
- Match the existing no-Linter style: React uses hooks and named exports; scenes use ES modules and small class methods.
- Do not reformat unrelated files or introduce a new state/event abstraction when an existing EventBus or scene API is sufficient.
