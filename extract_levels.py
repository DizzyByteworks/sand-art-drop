import UnityPy
import json
from collections import Counter, defaultdict

def decode_packed_pixels(packed, width, height):
    """Decode Unity's packed pixels array into a 2D grid of color indices"""
    if not packed or len(packed) < 2:
        return [[0]*width for _ in range(height)]
    
    grid = [[0]*width for _ in range(height)]
    idx = 0
    for y in range(height):
        for x in range(width):
            if idx < len(packed):
                grid[y][x] = packed[idx]
                idx += 1
            else:
                grid[y][x] = 0
    return grid

env = UnityPy.load('extracted/level_assets_all.bundle')
objs = list(env.objects)

mb_objs = [o for o in objs if o.type.name == 'MonoBehaviour']

# Extract all levels to JSON
levels = []
theme_dist = Counter()
difficulty_dist = Counter()
height_dist = Counter()
level_names = set()

print(f"Processing {len(mb_objs)} levels...")
for i, o in enumerate(mb_objs):
    data = o.read()
    level_num = int(data.m_Name.split('_')[1]) if '_' in data.m_Name else -1
    
    level = {
        'name': data.m_Name,
        'levelNumber': level_num,
        'ColorTheme': data.ColorTheme,
        'Difficulty': data.Difficulty,
    }
    
    if hasattr(data, 'TextureConfig') and data.TextureConfig:
        tc = data.TextureConfig
        width = tc.Wigth  # Note: typo in original game
        height = tc.Height
        
        # Decode colors
        colors = []
        if tc.StaticColors:
            for c in tc.StaticColors:
                colors.append({
                    'r': int(c.r * 255),
                    'g': int(c.g * 255),
                    'b': int(c.b * 255),
                    'a': int(c.a * 255)
                })
        
        # Decode pixels
        pixels = decode_packed_pixels(tc._packedPixels, width, height)
        
        level['TextureConfig'] = {
            'width': width,
            'height': height,
            'colors': colors,
            'pixels': pixels
        }
        height_dist[height] += 1
    else:
        level['TextureConfig'] = None
    
    if hasattr(data, 'IceBlocks') and data.IceBlocks:
        level['IceBlocks'] = len(data.IceBlocks)
    else:
        level['IceBlocks'] = 0
        
    if hasattr(data, 'CupKeys') and data.CupKeys:
        level['CupKeys'] = len(data.CupKeys)
    else:
        level['CupKeys'] = 0
        
    if hasattr(data, 'SequencesConfig') and data.SequencesConfig:
        sc = data.SequencesConfig
        level['SequencesCount'] = sc.SequencesCount
        if sc.MainSequence and sc.MainSequence.Targets:
            level['MainTargets'] = len(sc.MainSequence.Targets)
        else:
            level['MainTargets'] = 0
    else:
        level['SequencesCount'] = 0
        level['MainTargets'] = 0
    
    levels.append(level)
    level_names.add(level_num)
    theme_dist[data.ColorTheme] += 1
    difficulty_dist[data.Difficulty] += 1
    
    if (i+1) % 100 == 0:
        print(f"  Processed {i+1}/{len(mb_objs)}")

print("\n=== STATISTICS ===")
print(f"Total levels: {len(levels)}")
print(f"\nColorTheme distribution:")
for theme, count in sorted(theme_dist.items()):
    print(f"  Theme {theme}: {count}")
print(f"\nDifficulty distribution:")
for diff, count in sorted(difficulty_dist.items()):
    print(f"  Diff {diff}: {count}")
print(f"\nTexture height distribution (top 10):")
for h, count in height_dist.most_common(10):
    print(f"  Height {h}: {count}")

# Save to JSON
with open('extracted/levels_decoded.json', 'w') as f:
    json.dump(levels, f, indent=2)
    
print(f"\n✓ Saved {len(levels)} levels to extracted/levels_decoded.json")