import os
import re

BASE = os.path.dirname(os.path.abspath(__file__))

def read(rel):
    with open(os.path.join(BASE, rel), "r", encoding="utf-8", errors="replace") as f:
        return f.read()

css = read("style.css")
js_parts = []
for rel in ["src/palettes.js", "src/audio.js", "src/shapes.js", "src/physics.js", "src/levels.js", "src/levelsData.js", "src/game.js"]:
    code = read(rel)
    code = re.sub(r"^\s*import\s+.*?;\s*$", "", code, flags=re.MULTILINE)
    code = re.sub(r"^\s*export\s+", "", code, flags=re.MULTILINE)
    js_parts.append(f"// === {rel} ===\n" + code)

bundle_js = "\n\n".join(js_parts)

html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#0f111a" />
  <title>Sand Art Drop</title>
  <style>
{css}
  </style>
</head>
<body>
  <div id="app">
    <header class="hud">
      <div class="scores">
        <div class="score-box">
          <span class="label">SCORE</span>
          <span id="score">0</span>
        </div>
        <div class="score-box">
          <span class="label">BEST</span>
          <span id="best">0</span>
        </div>
      </div>
      <div class="controls">
        <button id="btn-palette" class="icon-btn" title="Switch Palette" aria-label="Switch Palette">🎨</button>
        <button id="btn-sound" class="icon-btn" title="Toggle Sound" aria-label="Toggle Sound">🔊</button>
        <button id="btn-restart" class="icon-btn" title="Restart" aria-label="Restart">↻</button>
      </div>
    </header>

    <main class="board-wrap">
      <div id="combo-banner" class="combo-banner hidden"></div>
      <canvas id="game-canvas"></canvas>
      <div id="game-over" class="overlay hidden">
        <div class="modal">
          <h2>Sand Overflow!</h2>
          <p>Final Score: <strong id="final-score">0</strong></p>
          <p class="sub">Best: <span id="final-best">0</span></p>
          <button id="btn-play-again" class="primary-btn">Play Again</button>
        </div>
      </div>
    </main>

    <footer class="tray-wrap">
      <div class="tray-hint">Drag a piece onto the board • Tap piece to rotate</div>
      <div id="tray" class="tray"></div>
    </footer>
  </div>

  <script>
{bundle_js}
  </script>
</body>
</html>
"""

out = os.path.join(BASE, "SandArtDrop.html")
with open(out, "w", encoding="utf-8") as f:
    f.write(html)
print(f"Built {out} ({os.path.getsize(out)} bytes)")
