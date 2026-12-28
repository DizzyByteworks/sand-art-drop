"""
Verify the RLE packing hypothesis:
  RLE stream = [runLen, colorIndex] pairs, first run of color 0 (background),
  then consecutive non-empty runs.
Compare against UnityPy's misinterpreted flat-array reading of _packedPixels.
"""
import UnityPy
import json

BUNDLE = "extracted/level_assets_all.bundle"
SAMPLES = ["Level_27", "Level_475", "Level_759", "Level_312", "Level_779"]

def decode_rle_pairs(pairs, width, height):
    """[colorIndex, runLength] pairs, runs flow continuously in raster order."""
    grid = [[0]*width for _ in range(height)]
    pos = 0
    for ci, rl in zip(pairs[0::2], pairs[1::2]):
        for _ in range(rl):
            if pos >= width*height:
                break
            grid[pos // width][pos % width] = ci
            pos += 1
    return grid

def decode_interleaved(pairs, width, height):
    """[runLen, colorIndex] pairs hypothesis (run length first)."""
    grid = [[0]*width for _ in range(height)]
    pos = 0
    for rl, ci in zip(pairs[0::2], pairs[1::2]):
        for _ in range(rl):
            if pos >= width*height:
                break
            grid[pos // width][pos % width] = ci
            pos += 1
    return grid

def grid_to_js_flat(grid):
    return [row[:] for row in grid]  # 2D kept as-is

env = UnityPy.load(BUNDLE)
targets = {}
for obj in env.objects:
    if obj.type.name == "MonoBehaviour":
        data = obj.read()
        if data.m_Name in SAMPLES:
            targets[data.m_Name] = data

print(f"Found {len(targets)} sample levels")

with open("src/levelsData.js", "r") as f:
    js_text = f.read()

# Parse the current levelsData.js to get existing pixel arrays (for comparison)
# Extract: name -> {colors, pixels}
import re
existing = {}
pattern = re.compile(r"name:\s*'([^']+)'[\s\S]*?colors:\s*(\[\[[\d,\[\]]+\]\])[\s\S]*?pixels:\s*(\[[\d,]+\])")
for m in pattern.finditer(js_text):
    name = m.group(1)
    colors = json.loads(m.group(2))
    pixels = json.loads(m.group(3))
    existing[name] = {"colors": colors, "pixels": pixels}

print(f"Parsed {len(existing)} existing levels from levelsData.js")

def colors_match(bundle_colors, js_colors):
    if len(bundle_colors) != len(js_colors):
        return False
    for (bc, jc) in zip(bundle_colors, js_colors):
        if [bc["r"], bc["g"], bc["b"]] != jc:
            return False
    return True

for name in SAMPLES:
    if name not in targets:
        print(f"\n--- {name}: NOT FOUND in bundle ---")
        continue
    data = targets[name]
    tc = data.TextureConfig
    w = tc.Wigth  # Unity typo
    h = tc.Height
    packed = list(tc._packedPixels) if hasattr(tc, "_packedPixels") and tc._packedPixels else []

    # Palette from bundle (StaticColors)
    palette = [{"r": int(c.r*255), "g": int(c.g*255), "b": int(c.b*255)} for c in tc.StaticColors] if hasattr(tc, "StaticColors") and tc.StaticColors else []

    # Hypothesis A: [colorIndex, runLength]
    gridA = decode_rle_pairs(packed, w, h)
    # Hypothesis B: [runLength, colorIndex]
    gridB = decode_interleaved(packed, w, h)

    # Compare against PWA-decoded pixels from extract_levels.py
    with open("extracted/levels_pwa.json", encoding="utf-8") as f:
        pass
    print(f"\n=== {name} ({w}x{h}) ===")
    print(f"  packed len={len(packed)}, first 20 pairs: {packed[:20]}")
    print(f"  bundle palette ({len(palette)}): {palette}")

    if name in existing:
        ex = existing[name]
        print(f"  JS colors ({len(ex['colors'])}): {ex['colors']}")
        print(f"  palette match: {colors_match(palette, ex['colors'])}")

        # Compare decoded grids against existing JS pixels (scaled 160 -> 144)
        n = 144
        js_grid = [ex["pixels"][y*n:(y+1)*n] for y in range(n)]

        def match_frac(grid):
            same = 0
            total = n*n
            for y in range(n):
                for x in range(n):
                    # source 160 -> target 144 nearest neighbor
                    sx = x * w // n
                    sy = y * h // n
                    if grid[sy][sx] == js_grid[y][x]:
                        same += 1
            return same / total

        print(f"  Hypothesis A [color,runLen] match: {match_frac(gridA)*100:.1f}%")
        print(f"  Hypothesis B [runLen,color] match: {match_frac(gridB)*100:.1f}%")
    else:
        print(f"  (not in levelsData.js yet)")
        # Show decoded row samples for manual inspection
        print(f"  A row 0[:20]: {gridA[0][:20]}")
        print(f"  B row 0[:20]: {gridB[0][:20]}")