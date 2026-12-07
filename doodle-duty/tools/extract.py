# recover native pixels from the 7.5x reference sheets
import sys, json, numpy as np
from PIL import Image
from collections import deque
P = 7.5
def native(path, box):
    im = np.asarray(Image.open(path).convert('RGB')).astype(float)
    x0, y0, x1, y1 = box
    best = None
    for px in np.arange(0, P, 0.5):
        for py in np.arange(0, P, 0.5):
            xs = np.arange(x0 + px, x1 - P, P); ys = np.arange(y0 + py, y1 - P, P)
            var = 0
            for yy in ys[::3]:
                for xx in xs[::3]:
                    b = im[int(yy)+1:int(yy+P)-1, int(xx)+1:int(xx+P)-1]
                    var += b.var(axis=(0, 1)).sum()
            if best is None or var < best[0]: best = (var, px, py)
    _, px, py = best
    xs = np.arange(x0 + px, x1 - P, P); ys = np.arange(y0 + py, y1 - P, P)
    out = np.zeros((len(ys), len(xs), 3))
    for j, yy in enumerate(ys):
        for i, xx in enumerate(xs):
            cx, cy = int(xx + P / 2), int(yy + P / 2)
            out[j, i] = np.median(im[cy-1:cy+2, cx-1:cx+2].reshape(-1, 3), axis=0)
    return out
def lum(c): return 0.299*c[..., 0] + 0.587*c[..., 1] + 0.114*c[..., 2]
def cutout(nat, dark=95, gap=1):
    h, w, _ = nat.shape
    L = lum(nat)
    wall0 = L < dark
    wall = wall0.copy()
    for _ in range(gap):
        wp = np.pad(wall, 1)
        wall = wall | wp[:-2, 1:-1] | wp[2:, 1:-1] | wp[1:-1, :-2] | wp[1:-1, 2:]
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h-1): q.append((y, x))
    for y in range(h):
        for x in (0, w-1): q.append((y, x))
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or bg[y, x] or wall[y, x]: continue
        bg[y, x] = True
        q.extend(((y+1, x), (y-1, x), (y, x+1), (y, x-1)))
    # peel the halo the dilation left outside the outline: light pixels touching background
    for _ in range(gap + 1):
        bp = np.pad(bg, 1)
        touch = bp[:-2, 1:-1] | bp[2:, 1:-1] | bp[1:-1, :-2] | bp[1:-1, 2:]
        bg = bg | (touch & ~wall0)
    fg = ~bg
    # keep the largest 8-connected component
    lab = np.zeros((h, w), int); n = 0; sizes = {}
    for y in range(h):
        for x in range(w):
            if fg[y, x] and not lab[y, x]:
                n += 1; q = deque([(y, x)]); lab[y, x] = n; s = 0
                while q:
                    a, b = q.popleft(); s += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            yy, xx = a+dy, b+dx
                            if 0 <= yy < h and 0 <= xx < w and fg[yy, xx] and not lab[yy, xx]:
                                lab[yy, xx] = n; q.append((yy, xx))
                sizes[n] = s
    keep = max(sizes, key=sizes.get)
    return lab == keep
if __name__ == '__main__':
    path, name = sys.argv[1], sys.argv[2]
    box = list(map(int, sys.argv[3:7]))
    nat = native(path, box)
    m = cutout(nat, gap=int(sys.argv[7]) if len(sys.argv) > 7 else 1)
    ys, xs = np.where(m)
    nat = nat[ys.min():ys.max()+1, xs.min():xs.max()+1]; m = m[ys.min():ys.max()+1, xs.min():xs.max()+1]
    rgba = np.dstack([nat, m * 255]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(f'{name}.png')
    print(name, m.shape)
