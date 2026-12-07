# turns the extracted native sprites into palette-indexed rows for the html
import json, sys, numpy as np
from PIL import Image
D = sys.argv[1]
CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
def load(n):
    a = np.asarray(Image.open(f'{D}/{n}.png').convert('RGBA')).astype(int)
    return a
def is_green(p): r, g, b = p[..., 0], p[..., 1], p[..., 2]; return (g > r + 12) & (g > b + 25)
def near(p, c, d): return (np.abs(p[..., :3] - np.array(c)).sum(-1) < d)
groups = {
  'dog': ['idle', 'squat', 'kick1', 'kick2', 'walk1', 'walk2', 'victory', 'tension', 'snap'],
  'props': ['trophy', 'ply'],
}
sprites = {n: load(n) for g in groups.values() for n in g}
# cleanup
for n in ('kick1', 'kick2', 'squat', 'idle', 'victory', 'walk1', 'walk2'):
    a = sprites[n]; a[is_green(a), 3] = 0
s = sprites['snap']; bgc = np.median(s[(s[..., 3] > 0) & (s[..., 2] > s[..., 1] + 30) & (s[..., 0] < 215)][:, :3], axis=0)
s[near(s, bgc, 70) & (s[..., 2] > s[..., 1] + 25), 3] = 0
out = {'pal': {}, 'spr': {}}
def kmeans(X, k, iters=40):
    rng = np.random.default_rng(1)
    # perceptual-ish space so dark outline and plum collar keep their own centres
    C = [X[rng.integers(len(X))]]
    for _ in range(k - 1):
        d = np.min([((X - c) ** 2).sum(1) for c in C], axis=0)
        C.append(X[rng.choice(len(X), p=d / d.sum())])
    C = np.array(C)
    for _ in range(iters):
        lab = np.argmin(((X[:, None, :] - C[None]) ** 2).sum(-1), 1)
        for j in range(k):
            if (lab == j).any(): C[j] = X[lab == j].mean(0)
    order = np.argsort(-(C @ [0.299, 0.587, 0.114]))
    return np.round(C[order]).astype(int)
for gname, names in groups.items():
    px = np.concatenate([sprites[n][sprites[n][..., 3] > 0][:, :3] for n in names]).astype(np.uint8)
    k = 13 if gname == 'dog' else 14
    pal = kmeans(px.astype(float), k)
    out['pal'][gname] = ['#%02x%02x%02x' % tuple(c) for c in pal]
    for n in names:
        a = sprites[n]; h, w, _ = a.shape
        rows = []
        for y in range(h):
            row = ''
            for x in range(w):
                if a[y, x, 3] == 0: row += '.'; continue
                d = ((pal - a[y, x, :3]) ** 2).sum(1)
                row += CH[int(d.argmin())]
            rows.append(row)
        if n == 'walk1': rows = [r[:39] + '.' * 9 + r[48:] if y <= 6 else r for y, r in enumerate(rows)]
        if n == 'squat': rows = [r[:71] + '.' * (len(r) - 71) if y <= 12 else r for y, r in enumerate(rows)]
        # trim empty margins
        while rows and set(rows[0]) == {'.'}: rows.pop(0)
        while rows and set(rows[-1]) == {'.'}: rows.pop()
        left = min(len(r) - len(r.lstrip('.')) for r in rows); right = max(len(r.rstrip('.')) for r in rows)
        rows = [r[left:right] for r in rows]
        out['spr'][n] = {'g': gname, 'rows': rows}
js = 'const REF_PAL = ' + json.dumps(out['pal']) + ';\nconst REF = {\n' + ',\n'.join(
    f"  {n}: {{ g: '{v['g']}', rows: [\n" + ',\n'.join("    '" + r + "'" for r in v['rows']) + '\n  ] }' for n, v in out['spr'].items()) + '\n};\n'
open(f'{D}/ref_assets.js', 'w').write(js)
for n, v in out['spr'].items(): print(n, len(v['rows'][0]), 'x', len(v['rows']))
print(out['pal'])
