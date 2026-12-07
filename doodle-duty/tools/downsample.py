# downsample a soft pixel-art crop to a target size, snapping to a fixed palette with outline priority
import sys, json, numpy as np
from PIL import Image
from collections import deque
TP = ['#ffffff', '#e5e9ee', '#bdc4ce', '#9aa2af', '#7b6d53', '#463925', '#8e9ba6', '#55606f', '#21252e']
def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
PAL = np.array([hexrgb(h) for h in TP])
def lum(a): return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
def run(path, box, tw, th, dark=80, frac=0.3, bgtol=40):
    im = np.asarray(Image.open(path).convert('RGB')).astype(float)
    x0, y0, x1, y1 = box; c = im[y0:y1, x0:x1]
    H, W, _ = c.shape
    bg = np.median(np.concatenate([c[0], c[-1], c[:, 0], c[:, -1]]), axis=0)
    out = []
    for j in range(th):
        row = ''
        for i in range(tw):
            b = c[int(j * H / th):int((j + 1) * H / th), int(i * W / tw):int((i + 1) * W / tw)].reshape(-1, 3)
            L = lum(b)
            isbg = (np.abs(b - bg).sum(1) < bgtol) | ((b[:, 0] > b[:, 2] + 30) & (b[:, 0] > 200))  # paper and warm grid lines
            if (L < dark).mean() > frac: row += '8'; continue
            keep = b[~isbg & (L >= dark)]
            if len(keep) < len(b) * 0.4: row += '.'; continue
            m = keep.mean(0)
            d = ((PAL[:8] - m) ** 2).sum(1)
            row += str(int(d.argmin()))
        out.append(row)
    return out
if __name__ == '__main__':
    path = sys.argv[1]; box = list(map(int, sys.argv[2:6])); tw, th = int(sys.argv[6]), int(sys.argv[7])
    rows = run(path, box, tw, th, *(float(a) for a in sys.argv[8:10]))
    print('\n'.join(r.replace('.', ' ') for r in rows))
