"""Round 2 geometry sim: which launch angles catch each gold handle.

Logical canvas 320x180, y down. Fixed launch speed, gravity, fixed 120 Hz step.
A shot "reaches" a handle when the roll centre passes within CATCH px of the handle centre
before hitting anything else. The near tower body blocks low arcs to the far handle.
"""
import math, itertools

LAUNCH = (34, 136)
NEAR_HANDLE = (127, 96)          # on the near tower's face toward the dog
NEAR_TOWER = (130, 60, 26, 120)  # x, y, w, h
FAR_HANDLE = (262, 80)           # far tower's top-left corner
FAR_TOWER = (260, 83, 30, 97)
DT = 1 / 120

def fly(angle_deg, v, g, catch):
    a = math.radians(angle_deg)
    x, y = LAUNCH
    vx, vy = v * math.cos(a), -v * math.sin(a)
    for _ in range(int(4 / DT)):
        x += vx * DT; vy += g * DT; y += vy * DT
        for name, (hx, hy) in (('near', NEAR_HANDLE), ('far', FAR_HANDLE)):
            if math.hypot(x - hx, y - hy) <= catch:
                return name
        for name, (tx, ty, tw, th) in (('near-body', NEAR_TOWER), ('far-body', FAR_TOWER)):
            if tx <= x <= tx + tw and ty <= y <= ty + th:
                return name
        if y > 180 or x > 330:
            return 'floor'
    return 'timeout'

def windows(v, g, catch, step=0.25):
    res = {}
    ang = 5.0
    while ang <= 85:
        r = fly(ang, v, g, catch)
        res.setdefault(r, []).append(ang)
        ang += step
    out = {}
    for k in ('near', 'far'):
        angs = res.get(k, [])
        # split into contiguous runs
        runs, cur = [], []
        for a in angs:
            if cur and a - cur[-1] > step + 1e-9:
                runs.append(cur); cur = []
            cur.append(a)
        if cur: runs.append(cur)
        out[k] = [(r[0], r[-1], round(r[-1] - r[0] + step, 2)) for r in runs]
    return out

if __name__ == '__main__':
    print('shipped layout, v=200 g=130 catch=6:', windows(200, 130, 6))
    for v, g, catch in itertools.product([150, 160, 170, 180], [140, 160, 180], [5, 7]):
        w = windows(v, g, catch)
        near_low = [r for r in w['near'] if r[0] < 45]
        far_high = [r for r in w['far'] if r[0] >= 45]
        far_low = [r for r in w['far'] if r[0] < 45]
        if near_low and far_high and not far_low:
            print(f'v={v} g={g} catch={catch}  near={w["near"]}  far={w["far"]}')
