"""Render PWA Levels 1-5 for comparison with YouTube video screenshots."""
import json
from PIL import Image

print("Loading extracted/levels_pwa.json...")
with open("extracted/levels_pwa.json") as f:
    levels = json.load(f)

by_name = {lvl["name"]: lvl for lvl in levels}

# Render Levels 1-5 to match the YouTube video frames
TARGETS = ["Level_1", "Level_2", "Level_3", "Level_4", "Level_5"]

for name in TARGETS:
    if name not in by_name:
        print(f"WARNING: {name} not found in levels_pwa.json")
        continue
    
    lvl = by_name[name]
    w = lvl["width"]
    h = lvl["height"]
    palette = lvl["palette"]
    pixels = lvl["pixels"]
    
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        row = pixels[y] if y < len(pixels) else []
        for x in range(w):
            ci = row[x] if x < len(row) else 0
            if ci == 0 or ci >= len(palette):
                px[x, y] = (20, 20, 20)  # empty = dark
            else:
                c = palette[ci]
                px[x, y] = (c["r"], c["g"], c["b"])
    
    out = f"sample_renders/{name}.png"
    img.save(out)
    print(f"Rendered {name} ({w}x{h}, palette={len(palette)}) -> {out}")

print("Done!")