"""Select 22 levels and output levelsData.js with properly decoded pixel grids."""

import json

# Level selection: easy (1-8), medium (9-16), hard (17-22)
LEVEL_SELECTION = [
    # (levelNumber, name, target_difficulty)
    # --- Easy (8) ---
    (76,   "Level_76",   "Easy"),    # 160x213
    (72,   "Level_72",   "Easy"),    # 160x213
    (127,  "Level_127",  "Easy"),    # 160x213
    (164,  "Level_164",  "Easy"),    # 160x213
    (434,  "Level_434",  "Easy"),    # 160x213
    (625,  "Level_625",  "Easy"),    # 160x213
    (23,   "Level_23",   "Easy"),    # 160x195
    (336,  "Level_336",  "Easy"),    # 160x213
    # --- Medium (8) ---
    (653,  "Level_653",  "Medium"),  # 160x213
    (14,   "Level_14",   "Medium"),  # 160x213
    (45,   "Level_45",   "Medium"),  # 160x213
    (409,  "Level_409",  "Medium"),  # 160x213
    (246,  "Level_246",  "Medium"),  # 160x213
    (25,   "Level_25",   "Medium"),  # 160x213
    (539,  "Level_539",  "Medium"),  # 160x213
    (63,   "Level_63",   "Medium"),  # 160x213
    # --- Hard (6) ---
    (147,  "Level_147",  "Hard"),    # 160x213
    (700,  "Level_700",  "Hard"),    # 160x213
    (389,  "Level_389",  "Hard"),    # 160x213
    (88,   "Level_88",   "Hard"),    # 160x213
    (656,  "Level_656",  "Hard"),    # 160x213
    (456,  "Level_456",  "Hard"),    # 160x213
]

# PWA color themes (for reference)
PWA_THEMES = {
    "Theme_1": "Blue/Orange",
    "Theme_2": "Red/Yellow",
    "Theme_3": "Purple/Green",
    "Theme_4": "Teal/Pink",
    "Theme_5": "Brown/Cyan",
    "Theme_6": "Dark/Light",
    "Theme_7": "Rainbow",
    "Theme_8": "Monochrome",
}


def clamp_pixels(pixels_2d, palette_len):
    """Clamp out-of-range color indices to palette_len-1 (or 0)."""
    max_idx = palette_len - 1
    return [[v if v <= max_idx else 0 for v in row] for row in pixels_2d]


def main():
    with open("extracted/levels_pwa.json", "r") as f:
        all_levels = json.load(f)
    
    # Index by level number
    by_num = {}
    for lv in all_levels:
        by_num[lv["levelNumber"]] = lv
    
    selected = []
    for level_num, name, diff in LEVEL_SELECTION:
        lv = by_num.get(level_num)
        if not lv:
            print(f"WARNING: Level {level_num} ({name}) not found!")
            continue
        
        # Use already-decoded 2D pixel grid from levels_pwa.json
        # Clamp out-of-range color indices (>6) to 0
        w, h = lv["width"], lv["height"]
        pixels_2d = clamp_pixels(lv["pixels"], len(lv["palette"]))
        
        # Validate
        max_val = max(max(row) for row in pixels_2d) if pixels_2d else 0
        theme = lv.get('ColorTheme', '?')
        print(f"Level {level_num:4d} ({name:12s}): {w}x{h}, {diff:6s}, "
              f"theme={theme}, maxColorIdx={max_val}")
        
        selected.append({
            "levelNumber": level_num,
            "name": name,
            "difficulty": diff,
            "theme": lv.get("ColorTheme", ""),
            "mainTargets": lv.get("MainTargets", 32),
            "sequencesCount": lv.get("SequencesCount", 4),
            "width": w,
            "height": h,
            "pixels": pixels_2d,
        })
    
    print(f"\nSelected {len(selected)} levels")
    
    # Generate JavaScript
    lines = []
    lines.append("// Shared palette for all real levels (Theme 1: Blue/Orange)")
    lines.append("const PALETTE = [[74, 163, 240], [255, 99, 114], [20, 212, 168], [255, 206, 84], [155, 93, 229], [0, 235, 205], [240, 244, 255], [239, 71, 111]];")
    lines.append("")
    lines.append("function drawPixels(lvl, grid, n) {")
    lines.append("  // Map real level's 2D pixel grid into n×n grid with aspect ratio scaling")
    lines.append("  const srcW = lvl.width, srcH = lvl.height;")
    lines.append("  for (let y = 0; y < srcH; y++) {")
    lines.append("    for (let x = 0; x < srcW; x++) {")
    lines.append("      const dstX = Math.floor(x * n / srcW);")
    lines.append("      const dstY = Math.floor(y * n / srcH);")
    lines.append("      grid[dstY * n + dstX] = lvl.pixels[y][x];")
    lines.append("    }")
    lines.append("  }")
    lines.append("}")
    lines.append("")
    lines.append("export const REAL_LEVELS = [")
    
    for i, lv in enumerate(selected):
        w, h = lv["width"], lv["height"]
        lines.append(f"  {{")
        lines.append(f"    levelNumber: {lv['levelNumber']},")
        lines.append(f"    name: '{lv['name']}',")
        lines.append(f"    difficulty: '{lv['difficulty']}',")
        lines.append(f"    theme: '{lv['theme']}',")
        lines.append(f"    MainTargets: {lv['mainTargets']},")
        lines.append(f"    SequencesCount: {lv['sequencesCount']},")
        lines.append(f"    colors: PALETTE,")
        lines.append(f"    width: {w},")
        lines.append(f"    height: {h},")
        
        # Serialize pixels as array of arrays (one line per row for readability)
        lines.append(f"    pixels: [")
        for row in lv["pixels"]:
            lines.append(f"      [{','.join(map(str, row))}],")
        lines.append(f"    ],")
        lines.append(f"    draw: function(grid, n) {{ drawPixels(this, grid, n); }},")
        lines.append(f"  }}{',' if i < len(selected) - 1 else ''}")
    
    lines.append("];")
    lines.append("")
    lines.append("export function getRealLevel(idx) {")
    lines.append("  return REAL_LEVELS[Math.min(idx, REAL_LEVELS.length - 1)] || REAL_LEVELS[0];")
    lines.append("}")
    lines.append("")
    
    with open("src/levelsData.js", "w") as f:
        f.write("\n".join(lines))
    
    print(f"Generated src/levelsData.js ({len(lines)} lines)")
    
    # Print summary by difficulty
    easy = [lv for lv in selected if lv["difficulty"] == "Easy"]
    med = [lv for lv in selected if lv["difficulty"] == "Medium"]
    hard = [lv for lv in selected if lv["difficulty"] == "Hard"]
    print(f"\nEasy ({len(easy)}): {[lv['levelNumber'] for lv in easy]}")
    print(f"Medium ({len(med)}): {[lv['levelNumber'] for lv in med]}")
    print(f"Hard ({len(hard)}): {[lv['levelNumber'] for lv in hard]}")


if __name__ == "__main__":
    main()