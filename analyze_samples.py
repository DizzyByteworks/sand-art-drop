import json

with open('extracted/levels_decoded.json', 'r') as f:
    levels = json.load(f)

print(f"Loaded {len(levels)} levels\n")

# Look at a few samples across the range
samples = [0, 100, 300, 500, 700, 900]
for idx in samples:
    lvl = levels[idx]
    print(f"\n=== {lvl['name']} (#{lvl['levelNumber']}) ===")
    print(f"  Theme: {lvl['ColorTheme']}, Difficulty: {lvl['Difficulty']}")
    print(f"  IceBlocks: {lvl['IceBlocks']}, CupKeys: {lvl['CupKeys']}")
    
    if lvl['TextureConfig']:
        tc = lvl['TextureConfig']
        print(f"  Texture: {tc['width']}x{tc['height']}, {len(tc['colors'])} colors")
        print(f"  Color palette: {tc['colors'][:5]}")
        
        # Show first few rows of pixels
        print(f"  Pixel data (first 3 rows):")
        for y in range(min(3, len(tc['pixels']))):
            row = tc['pixels'][y][:20]  # First 20 pixels
            print(f"    Row {y}: {row}")