"""Probe Level 76 pixel data: check for RLE pairs vs grid, and out-of-range values."""
import json

with open("extracted/levels_pwa.json", "r") as f:
    all_levels = json.load(f)

lv = next(l for l in all_levels if l["levelNumber"] == 76)
w, h = lv["width"], lv["height"]
px = lv["pixels"]

print(f"Level 76: {w}x{h}")
print(f"pixels is {type(px[0])}, len={len(px)}")
print(f"First 20 cells of row 0: {px[0][:20]}")

# Count occurrences of out-of-range values (>6)
from collections import Counter
all_vals = Counter()
for row in px:
    for v in row:
        all_vals[v] += 1

print(f"\nValue distribution:")
for v, cnt in sorted(all_vals.items()):
    print(f"  {v}: {cnt} occurrences")

# Check if row 0 has a pattern that looks like RLE pairs
# e.g. [1, 9, 2, 71, ...] would be (color=1, run=9), (color=2, run=71)
row0 = px[0]
print(f"\nRow 0 first 30 cells: {row0[:30]}")
print(f"Row 0 length: {len(row0)}")
print(f"Expected: {w}")

# Check if this looks like pairs: odd-indexed positions would be run lengths
# Let's check: are values at even positions (0,2,4...) small color indices
# and odd positions (1,3,5...) larger run lengths?
even_vals = row0[0::2][:15]
odd_vals = row0[1::2][:15]
print(f"Even-index values (potential colors): {even_vals}")
print(f"Odd-index values (potential runs): {odd_vals}")

# Check the palette
print(f"\nPalette: {lv.get('palette', 'N/A')}")