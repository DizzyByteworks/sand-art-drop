import UnityPy
import json
from collections import Counter

env = UnityPy.load('extracted/level_assets_all.bundle')
objs = list(env.objects)

print(f"Total objects: {len(objs)}")
print("\nObject types:")
types = Counter(o.type.name for o in objs)
for t, count in types.most_common():
    print(f"  {t}: {count}")

# Extract all level data
mb_objs = [o for o in objs if o.type.name == 'MonoBehaviour']
print(f"\nMonoBehaviour levels: {len(mb_objs)}")

# Extract first few levels in detail
print("\n=== DETAILED LEVEL ANALYSIS ===")
for i, o in enumerate(mb_objs[:3]):
    data = o.read()
    print(f"\n[{i}] {data.m_Name}")
    print(f"    ColorTheme: {data.ColorTheme}")
    print(f"    Difficulty: {data.Difficulty}")
    
    # TextureConfig
    if hasattr(data, 'TextureConfig') and data.TextureConfig:
        tc = data.TextureConfig
        print(f"    Texture: Width={tc.Wigth}, Height={tc.Height}, ColumnCount={tc.ColumnCount}")
        print(f"    StaticColors ({len(tc.StaticColors)}):")
        for c in tc.StaticColors[:4]:
            print(f"      rgba=({c.r:.3f}, {c.g:.3f}, {c.b:.3f}, {c.a:.3f})")
    
    # IceBlocks
    if hasattr(data, 'IceBlocks') and data.IceBlocks:
        print(f"    IceBlocks: {len(data.IceBlocks)}")
        for ib in data.IceBlocks[:2]:
            print(f"      Shape={ib.Shape}, Center=({ib.Center.x}, {ib.Center.y}), Size=({ib.Size.x}, {ib.Size.y})")
    
    # CupKeys
    if hasattr(data, 'CupKeys') and data.CupKeys:
        print(f"    CupKeys: {len(data.CupKeys)}")
        for ck in data.CupKeys[:3]:
            print(f"      Center=({ck.Center.x}, {ck.Center.y})")
    
    # ConveyorLocks
    if hasattr(data, 'ConveyorLocks') and data.ConveyorLocks:
        print(f"    ConveyorLocks: {len(data.ConveyorLocks)}")
    
    # Scroller
    if hasattr(data, 'Scroller') and data.Scroller:
        sc = data.Scroller
        print(f"    Scroller: Enabled={sc.Enabled}, ColumnCount={sc.ColumnCount}, VisibleHeight={sc.VisibleHeight}")
    
    # SequencesConfig
    if hasattr(data, 'SequencesConfig') and data.SequencesConfig:
        sc = data.SequencesConfig
        print(f"    SequencesConfig: SequencesCount={sc.SequencesCount}")
        if sc.MainSequence:
            ms = sc.MainSequence
            print(f"      MainSequence Targets: {len(ms.Targets)}")
            for t in ms.Targets[:3]:
                print(f"        ColorIndex={t.ColorIndex}, PixelCount={t.PixelCount}")