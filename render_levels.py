"""Render decoded levels from levels_pwa.json as PNG images for visual validation."""
import json
from PIL import Image

print("Loading extracted/levels_pwa.json...")
with open("extracted/levels_pwa.json") as f:
    levels = json.load(f)

print(f"Loaded {len(levels)} levels")

# Render the 22 PWA-selected levels (from select_pwa_levels.py) for comparison
PWA_NAMES = [
    "Level_27", "Level_19_h", "Level_312", "Level_199", "Level_424",
    "Level_565", "Level_389", "Level_68", "Level_76", "Level_828",
    "Level_608", "Level_512", "Level_380", "Level_200", "Level_45",
    "Level_677", "Level_888", "Level_909", "Level_901", "Level_102",
    "Level_31", "Level_759"
]
by_name = {lvl["name"]: lvl for lvl in levels}
samples = [by_name[n] for n in PWA_NAMES if n in by_name]
if not samples:
    samples = sorted(levels, key=lambda l: l["width"] * l["height"])[:5]

for lvl in samples:
    name = lvl["name"]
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