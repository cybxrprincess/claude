"""Poo Pile sim: 7x12 bin, irregular clusters, a full row clears only if it holds a green tile.

Bots:
  planner  - tries every rotation x column (hard drop), scores the board, knows the green rule
  stacker  - same search, but ignores the green rule (plays like a generic block stacker)
  random   - random rotation and column
Reports P(compost 6 rows before top-out) and pieces used, per green setting.
"""
import random, statistics

W, H = 7, 12
SHAPES = {                         # cells as (x, y); y grows down; no four-cell shapes at all
    'pebble': [(0, 0)],
    'pair':   [(0, 0), (1, 0)],
    'trio':   [(0, 0), (1, 0), (2, 0)],
    'bend':   [(0, 0), (0, 1), (1, 1)],
    'clod':   [(1, 0), (0, 1), (1, 1), (2, 1), (1, 2)],
}

def rotations(cells):
    seen, out, cur = set(), [], cells
    for _ in range(4):
        mx, my = min(x for x, _ in cur), min(y for _, y in cur)
        norm = tuple(sorted((x - mx, y - my) for x, y in cur))
        if norm not in seen:
            seen.add(norm); out.append(list(norm))
        cur = [(-y, x) for x, y in cur]
    return out

class Gen:
    """Bag of 6: every shape once plus one random; at least `min_green_pieces` pieces per bag
    carry a green tile; each tile in a greened piece is green with prob p_tile (>=1 forced)."""
    def __init__(self, rng, min_green_pieces=3, p_tile=0.34):
        self.rng, self.mg, self.p = rng, min_green_pieces, p_tile
        self.queue = []
    def _bag(self):
        names = list(SHAPES) + [self.rng.choice(list(SHAPES))]
        self.rng.shuffle(names)
        greened = set(self.rng.sample(range(len(names)), self.mg))
        bag = []
        for i, n in enumerate(names):
            cells = SHAPES[n]
            colors = ['b'] * len(cells)
            if i in greened:
                colors = ['g' if self.rng.random() < self.p else 'b' for _ in cells]
                if 'g' not in colors:
                    colors[self.rng.randrange(len(cells))] = 'g'
            bag.append((n, list(zip(cells, colors))))
        return bag
    def next(self):
        if not self.queue:
            self.queue = self._bag()
        return self.queue.pop(0)

def rot_colored(piece, r):
    cells = piece
    for _ in range(r):
        cells = [((-y, x), c) for (x, y), c in cells]
    mx = min(x for (x, _), _ in cells); my = min(y for (_, y), _ in cells)
    return [((x - mx, y - my), c) for (x, y), c in cells]

def drop(board, cells, col):
    w = max(x for (x, _), _ in cells) + 1
    if col + w > W: return None
    y = -max(yy for (_, yy), _ in cells) - 1   # start above the bin
    def fits(yy):
        for (x, cy), _ in cells:
            gx, gy = col + x, yy + cy
            if gy >= H or (gy >= 0 and board[gy][gx]): return False
        return True
    if not fits(y): return None
    while fits(y + 1): y += 1
    nb = [row[:] for row in board]
    for (x, cy), c in cells:
        gy = y + cy
        if gy < 0: return 'topout'
        nb[gy][col + x] = c
    return nb

def clear(board):
    keep, n = [], 0
    for row in board:
        if all(row) and 'g' in row: n += 1
        else: keep.append(row)
    return [[None] * W for _ in range(n)] + keep, n

def features(b):
    heights = []
    holes = 0
    for x in range(W):
        h = 0; seen = False
        for y in range(H):
            if b[y][x]:
                if not seen: h = H - y; seen = True
            elif seen: holes += 1
        heights.append(h)
    sealed = sum(1 for row in b if all(row) and 'g' not in row)
    bump = sum(abs(heights[i] - heights[i + 1]) for i in range(W - 1))
    # rows that are nearly full and still have no green are risky
    risky = sum(1 for row in b if sum(1 for c in row if c) >= W - 2 and 'g' not in row)
    return sum(heights), max(heights), holes, bump, sealed, risky

def choose(board, piece, policy, rng):
    best, bestv = None, None
    for r in range(4):
        cells = rot_colored(piece, r)
        for col in range(W):
            nb = drop(board, cells, col)
            if nb is None or nb == 'topout': continue
            nb2, n = clear(nb)
            agg, mh, holes, bump, sealed, risky = features(nb2)
            v = -0.5 * agg - 0.8 * mh - 3.5 * holes - 0.35 * bump + 6 * n
            if policy == 'planner':
                v += -8 * sealed - 1.5 * risky
            if bestv is None or v > bestv: best, bestv = (cells, col), v
    if policy == 'random':
        opts = []
        for r in range(4):
            cells = rot_colored(piece, r)
            for col in range(W):
                nb = drop(board, cells, col)
                if nb not in (None, 'topout'): opts.append((cells, col))
        return rng.choice(opts) if opts else None
    return best

def play(policy, seed, goal=6, **gen_kw):
    rng = random.Random(seed)
    gen = Gen(rng, **gen_kw)
    board = [[None] * W for _ in range(H)]
    cleared = pieces = 0
    while cleared < goal and pieces < 400:
        _, piece = gen.next(); pieces += 1
        mv = choose(board, piece, policy, rng)
        if mv is None: return False, pieces, cleared
        nb = drop(board, *mv)
        if nb in (None, 'topout'): return False, pieces, cleared
        board, n = clear(nb); cleared += n
    return cleared >= goal, pieces, cleared

if __name__ == '__main__':
    for mg, p in [(2, 0.25), (3, 0.34), (3, 0.5), (4, 0.34), (6, 0.25)]:
        line = f'green pieces/bag={mg} tile p={p}: '
        for pol in ('planner', 'stacker', 'random'):
            res = [play(pol, s, min_green_pieces=mg, p_tile=p) for s in range(300)]
            win = sum(r[0] for r in res) / len(res)
            pcs = statistics.median(r[1] for r in res if r[0]) if any(r[0] for r in res) else None
            line += f'{pol} win {win:.2f} (median pieces {pcs})  '
        print(line)
