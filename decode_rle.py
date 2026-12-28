"""
Decode RLE-packed pixel data from Unity levels and export compact JSON for PWA.
RLE format: pairs of [colorIndex, runLength]
"""
import json
from collections import Counter, defaultdict

def decode_rle(pairs, width, height):
    """Decode [colorIndex, runLength] pairs into full pixel grid.

    Runs flow continuously across the image in raster order; a row may
    end mid-run and the next row continues it. Any leftover pixels after
    all pairs are consumed are left as 0 (empty).
    """
    grid = [[0 for _ in range(width)] for _ in range(height)]
    pos = 0  # pixels written so far (raster order)

    idx = 0
    for color_idx, run_length in zip(pairs[0::2], pairs[1::2]):
        for _ in range(run_length):
            x = pos % width
            y = pos // width
            if y >= height:
                break
            grid[y][x] = color_idx
            pos += 1
        if pos >= width * height:
            break
        idx += 2

    return grid

# Load the decoded JSON (has misinterpreted flat array, need to re-parse from original bundle)
# Actually, let's load the original bundle again and decode properly
import UnityPy
import os

bundle_path = "extracted/level_assets_all.bundle"
print(f"Loading bundle: {bundle_path}")

env = UnityPy.load(bundle_path)
levels = {}

for obj in env.objects:
    if obj.type.name == "MonoBehaviour":
        data = obj.read()
        
        # Parse level name
        name = data.m_Name
        level_num = int(name.split("_")[1]) if "_" in name else 0
        
        # Extract texture config
        if not hasattr(data, 'TextureConfig') or not data.TextureConfig:
            continue
        
        tc = data.TextureConfig
        width = tc.Wigth  # sic - typo in Unity
        height = tc.Height
        
        # Extract color palette
        colors = []
        if hasattr(tc, 'StaticColors') and tc.StaticColors:
            for c in tc.StaticColors:
                colors.append({
                    "r": int(c.r * 255),
                    "g": int(c.g * 255),
                    "b": int(c.b * 255),
                    "a": int(c.a * 255)
                })
        
        # Extract packed pixels (RLE)
        packed = list(tc._packedPixels) if hasattr(tc, '_packedPixels') and tc._packedPixels else []
        
        # Decode RLE
        pixels = decode_rle(packed, width, height)
        
        # Build level record
        level = {
            "name": name,
            "levelNumber": level_num,
            "ColorTheme": data.ColorTheme if hasattr(data, 'ColorTheme') else 0,
            "Difficulty": data.Difficulty if hasattr(data, 'Difficulty') else 0,
            "width": width,
            "height": height,
            "palette": colors,
            "pixels": pixels,
            "IceBlocksCount": len(data.IceBlocks) if hasattr(data, "IceBlocks") and data.IceBlocks else 0,
            "CupKeysCount": len(data.CupKeys) if hasattr(data, "CupKeys") and data.CupKeys else 0,
            "SequencesCount": data.SequencesConfig.SequencesCount if hasattr(data, "SequencesConfig") and data.SequencesConfig else 0,
            "MainTargetsCount": len(data.SequencesConfig.MainSequence.Targets) if hasattr(data.SequencesConfig, "MainSequence") and data.SequencesConfig.MainSequence else 0
        }
        
        levels[name] = level

print(f"Decoded {len(levels)} levels")

# Compute statistics
themes = Counter(l["ColorTheme"] for l in levels.values())
difficulties = Counter(l["Difficulty"] for l in levels.values())
heights = Counter(l["height"] for l in levels.values())

print("\nColor Themes:", dict(themes))
print("Difficulties:", dict(difficulties))
print("Heights:", dict(heights))

# Export compact JSON with decoded pixels
output_path = "extracted/levels_pwa.json"
print(f"\nExporting to {output_path}...")

with open(output_path, "w") as f:
    json.dump(list(levels.values()), f)

file_size = os.path.getsize(output_path)
print(f"Exported {file_size:,} bytes ({file_size/1024/1024:.1f} MB)")

# Show sample level
sample_name = "Level_848"  # Small 160x160 level
if sample_name in levels:
    lvl = levels[sample_name]
    print(f"\nSample level: {lvl['name']}")
    print(f"  Theme: {lvl['ColorTheme']}, Difficulty: {lvl['Difficulty']}")
    print(f"  Dimensions: {lvl['width']}x{lvl['height']}")
    print(f"  Palette size: {len(lvl['palette'])}")
    print(f"  Row 0 (first 20): {lvl['pixels'][0][:20]}")
    print(f"  IceBlocks: {lvl['IceBlocksCount']}, CupKeys: {lvl['CupKeysCount']}")

print("\nDone!")