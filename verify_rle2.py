"""
Compare UnityPy's misinterpreted flat read of _packedPixels against the
PWA-decoded pixels already in levels_pwa.json.
"""
import json
import UnityPy

BUNDLE = "extracted/level_assets_all.bundle"
NAMES = ['Level_27','Level_19_h','Level_312','Level_199','Level_424','Level_565',
         'Level_389','Level_68','Level_76','Level_828','Level_494','Level_451',
         'Level_759','Level_618','Level_779','Level_601','Level_608','Level_31',
         'Level_306','Level_281','Level_475','Level_750']

pwa = {l["name"]: l for l in json.load(open("extracted/levels_pwa.json", encoding="utf-8"))}

env = UnityPy.load(BUNDLE)
targets = {}
for obj in env.objects:
    if obj.type.name == "MonoBehaviour":
        data = obj.read()
        if data.m_Name in NAMES:
            targets[data.m_Name] = data

print(f"Found {len(targets)} sample levels in bundle")

def decode(pairs, mode):
    """mode 'cr': pairs are [colorIdx, runLen]; mode 'rc': [runLen, colorIdx]"""
    w = None
    grid = []
    pos = 0
    # need width; get from TextureConfig
    return None

for name in NAMES:
    if name not in targets:
        print(f"{name}: NOT IN BUNDLE")
        continue
    data = targets[name]
    tc = data.TextureConfig
    w, h = tc.Wigth, tc.Height
    packed = list(tc._packedPixels) if tc._packedPixels else []
    ref = pwa[name]
    assert ref["width"] == w and ref["height"] == h, f"{name}: dim mismatch {ref['width']}x{ref['height']} vs {w}x{h}"
    refpix = ref["pixels"]

    # UnityPy flat read: reinterpret packed ints as [color, runLen]? Let's just
    # compare UnityPy's interpretation of _packedPixels against ref pixels.
    # UnityPy reads _packedPixels as flat int array. If it's really RLE pairs,
    # UnityPy's read is wrong and we need to decode ourselves.

    # Decode hypothesis A: [colorIdx, runLen]
    gridA = [[0]*w for _ in range(h)]
    pos = 0
    okA = True
    for i in range(0, len(packed) - 1, 2):
        ci, rl = packed[i], packed[i+1]
        for _ in range(rl):
            if pos >= w*h: okA = False; break
            gridA[pos // w][pos % w] = ci
            pos += 1
    if pos < w*h: okA = False
    # fill remainder with 0
    while pos < w*h:
        gridA[pos // w][pos % w] = 0
        pos += 1

    # Decode hypothesis B: [runLen, colorIdx]
    gridB = [[0]*w for _ in range(h)]
    pos = 0
    okB = True
    for i in range(0, len(packed) - 1, 2):
        rl, ci = packed[i], packed[i+1]
        for _ in range(rl):
            if pos >= w*h: okB = False; break
            gridB[pos // w][pos % w] = ci
            pos += 1
    if pos < w*h: okB = False
    while pos < w*h:
        gridB[pos // w][pos % w] = 0
        pos += 1

    def match(grid):
        same = 0
        for y in range(h):
            for x in range(w):
                if grid[y][x] == refpix[y][x]:
                    same += 1
        return same / (w*h) * 100

    print(f"{name}: {w}x{h} pairs={len(packed)//2} A[color,run]={match(gridA):.1f}% B[run,color]={match(gridB):.1f}%")