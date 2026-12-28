#!/usr/bin/env python3
"""Generate a JavaScript file with a curated subset of real Sand Art Drop levels."""

import json
from collections import defaultdict

# Load all levels
with open("extracted/levels_pwa.json") as f:
    all_levels = json.load(f)

print(f"Loaded {len(all_levels)} levels")

# Curate: pick ~30 representative levels
# Strategy: spread across themes, prefer standard 160x160 sizes, include some variety
by_theme = defaultdict(list)
for lvl in all_levels:
    theme = lvl["ColorTheme"]
    width, height = lvl["width"], lvl["height"]
    # Prefer square-ish 160x160 or similar sizes
    size_score = abs(width - 160) + abs(height - 160)
    by_theme[theme].append((size_score, lvl))

# Sort each theme by size score and pick top 6 per theme (5 themes × 6 = 30)
selected = []
for theme in sorted(by_theme.keys()):
    candidates = sorted(by_theme[theme], key=lambda x: x[0])[:6]
    selected.extend([c[1] for c in candidates])

print(f"Selected {len(selected)} levels across themes")

# Generate JS module
lines = []
lines.append("// levelsData.js - Generated subset of real Sand Art Drop levels for PWA integration")
lines.append("// Auto-generated from extracted/levels_pwa.json (909 levels total)")
lines.append("// This file contains ~30 representative levels spread across themes and sizes")
lines.append("")
lines.append("export const REAL_LEVELS = [")

for i, lvl in enumerate(selected):
    name = lvl["name"]
    level_num = lvl["levelNumber"]
    theme = lvl["ColorTheme"]
    diff = lvl["Difficulty"]
    w, h = lvl["width"], lvl["height"]
    palette = lvl["palette"]
    pixels = lvl["pixels"]
    
    # Convert palette to flat RGB array format expected by game.js
    # Palette format: [{r,g,b,a}, ...] -> [[r,g,b], ...]
    colors_str = "[" + ", ".join(f"[{c['r']},{c['g']},{c['b']}]" for c in palette) + "]"
    
    # Pixels: array of arrays -> flatten to 1D, convert color indices to 1-based
    # First row to last row, but we'll store as flat array for efficiency
    flat_pixels = []
    for row in pixels:
        flat_pixels.extend(row)
    
    # Compact encoding: just the flat array of color indices (1-based for game.js)
    pixels_str = "[" + ", ".join(map(str, flat_pixels)) + "]"
    
    lines.append(f"  // {name} (Theme {theme}, Diff {diff}, {w}x{h})")
    lines.append("  {")
    lines.append(f"    name: '{name}',")
    lines.append(f"    colors: {colors_str},")
    lines.append(f"    width: {w},")
    lines.append(f"    height: {h},")
    lines.append(f"    theme: {theme},")
    lines.append(f"    difficulty: {diff},")
    lines.append(f"    pixels: {pixels_str},")
    lines.append("    draw(grid, n) {")
    lines.append("      // Fill colorGrid with this level's pattern")
    lines.append("      // grid is Uint8Array(N*N), n=144")
    lines.append("      // We need to scale 160-wide to 144-wide")
    lines.append(f"      const srcW = {w}, srcH = {h};")
    lines.append(f"      const srcPixels = this.pixels;")
    lines.append("      // Simple nearest-neighbor scaling from 160→144")
    lines.append("      for (let y = 0; y < n; y++) {")
    lines.append("        for (let x = 0; x < n; x++) {")
    lines.append("          const sx = Math.floor(x * srcW / n);")
    lines.append("          const sy = Math.floor(y * srcH / n);")
    lines.append("          const idx = sy * srcW + sx;")
    lines.append("          const colorIdx = srcPixels[idx] || 0;")
    lines.append("          grid[y * n + x] = colorIdx > 0 ? colorIdx : 0;")
    lines.append("        }")
    lines.append("      }")
    lines.append("    }")
    lines.append("  }" + ("," if i < len(selected) - 1 else ""))

lines.append("];")
lines.append("")
lines.append("// Helper to get level by name or index")
lines.append("export function getRealLevel(index) {")
lines.append("  return REAL_LEVELS[index % REAL_LEVELS.length];")
lines.append("}")

js_code = "\n".join(lines)

with open("src/levelsData.js", "w", encoding="utf-8") as f:
    f.write(js_code)

print(f"Generated src/levelsData.js ({len(js_code)} bytes)")