# Sand Art Drop (Ad-Free PWA)

A clean, modular falling-sand puzzle game built with HTML5 Canvas and zero external dependencies.

## How to Play
- **Drag** any of the 3 sand pieces from the bottom tray onto the board.
- **Tap** a piece in the tray to rotate it.
- Pieces crumble into falling sand grains. Connect a single color continuously from the **left wall to the right wall** to clear it and score combos.
- Don't let the sand pile past the red danger line!

## Run Locally & Install on Your S25 Ultra
1. Start a local static server in this folder:
   ```powershell
   python -m http.server 8080
   ```
   *(or `npx serve .`)*
2. Open `http://localhost:8080` on your PC, or `http://<YOUR-PC-IP>:8080` in Chrome on your S25 Ultra.
3. In Chrome on your phone, tap **⋮ → Add to Home screen** to install it as an offline app.

## Project Map (Easy for Local AI Iteration)
- `src/physics.js` — Cellular-automata sand simulation, flood-fill line clear, and particle bursts.
- `src/shapes.js` — Piece shapes, rotation, and 3-piece tray generation.
- `src/palettes.js` — Color themes and per-grain shading.
- `src/audio.js` — Procedural Web Audio sound effects.
- `src/game.js` — Main loop, drag/drop touch controls, scoring, and HUD wiring.
- `style.css` / `index.html` — Mobile-first UI layout.
