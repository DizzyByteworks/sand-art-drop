# Sand Art Drop — Design Spec (For Local AI Iteration)

## Core Game Loop
1. **Frozen Sand Artwork (`96x96` grid):** Each level renders a 4-color pixel-art picture where grains start frozen (`stateGrid[i] = 1`).
2. **Scratch / Tap to Dissolve:** Touching or dragging across the canvas dissolves grains in `BRUSH_RADIUS` into loose falling sand (`stateGrid[i] = 2`).
3. **Cellular-Automata Gravity:** Loose sand falls down and slides diagonally until it exits the bottom row onto the **Conveyor Belt**.
4. **Conveyor Belt (`BELT_CAPACITY = 260`):** Grains ride along a looping conveyor belt. If the belt hits 100% with no matching box available, the belt jams (Game Over).
5. **Color-Matched Boxes (3 active slots, `BOX_CAPACITY = 90`):** As sand passes over a matching-color box, it drains into that box. Full boxes ship out and are replaced by the next most-needed remaining color.
6. **Custom Image Importer:** The 📷 button quantizes any user photo or ComfyUI image into a playable 4-color sand level (`imageToLevel` in `src/levels.js`).

## Easy Ideas for Qwen 4 to Extend
- Add more procedural or SVG-to-canvas levels in `src/levels.js`.
- Add power-ups (e.g., Magnet to clear one color from the belt, Extra Box slot, Bigger Brush).
- Add haptic vibration (`navigator.vibrate(10)`) when scratching sand or shipping a box.
- Rebuild the single-file offline HTML anytime with `python build_offline.py`.
