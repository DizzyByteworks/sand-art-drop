import json
d = json.load(open('extracted/levels_pwa.json', encoding='utf-8'))
names = ['Level_27','Level_312','Level_759','Level_779','Level_475','Level_19_h','Level_199','Level_424','Level_565','Level_389','Level_68','Level_76','Level_828','Level_494','Level_451','Level_618','Level_601','Level_608','Level_31','Level_306','Level_281','Level_750']
by_name = {l['name']: l for l in d}
for name in names:
    if name not in by_name:
        print(name, 'MISSING')
        continue
    l = by_name[name]
    w, h = l['width'], l['height']
    pal = [[c['r'], c['g'], c['b']] for c in l['palette']]
    used = sorted({ci for row in l['pixels'] for ci in row})
    print(f"{name}: {w}x{h} theme={l['ColorTheme']} diff={l['Difficulty']} palette={len(pal)} used={used}")