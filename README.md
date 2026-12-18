# Neon Survivor

An original Phaser 3 survival arena drawn with procedural geometry. No external assets or network services are required during play.

## Run

Use Node.js 20 or newer. Run `npm install` and `npm run dev`. For a production build, run `npm run build` and `npm run preview`. The relative Vite base supports deployment of `dist` beneath a GitHub Pages project path.

## Play

Move with WASD or the arrow keys. On touch screens or with a mouse, press anywhere in the arena and drag away from the starting point to steer. Release to stop. The first movement begins the run.

Gold energy gives 100 points. Survival gives 10 points per second. Pink drones pursue you and increase in number and speed. A collision costs one of three lives and grants 1.5 seconds of protection. The run ends when all lives are gone. Your best score is saved locally when browser storage is available.

Use P, Escape or the pause button to pause and resume. Press R while paused or after losing to restart. The overlay also provides buttons for these actions. Leaving the game tab pauses an active run.

## Installation and offline play

The production build registers its service worker on HTTPS or localhost. Open the game online once and allow installation to finish. Use the browser's install or Add to Home Screen option where supported. The worker caches the HTML shell, hashed JavaScript and CSS, manifest and icons. Increment the cache version in `public/sw.js` when changing static cache resources.

## Smoke test

1. Build and preview the app. Confirm the arena shows a cyan ship, eight gold pickups, pink drones and three hearts.
2. Move with WASD and arrows. Confirm the timer starts, diagonal movement works, and the ship stays inside the arena.
3. Collect a gold pickup and verify the score increases by 100 plus elapsed survival points. Check that a new pickup appears.
4. Take a hit and verify a heart disappears and the shield briefly appears. Lose all hearts, then play again. Confirm the run resets and the best score survives a reload.
5. Pause, resume, restart and switch tabs. Verify that the paused timer stays still.
6. Test touch dragging and release at narrow portrait and landscape sizes. Confirm resizing preserves the active run.
7. In the production preview, wait for the service worker to activate, reload once, enable browser offline mode and reload again. Confirm the game can start and restart offline. Inspect the manifest and installation option in a supporting browser.
