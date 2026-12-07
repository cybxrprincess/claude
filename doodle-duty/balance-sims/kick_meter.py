"""Round 1 balance sim: timing meter for Turf Duty.

Model: a marker ping-pongs linearly across a bar. The bullseye sits at the bar's middle.
Zones are symmetric half-widths in px. Each kick is followed by a cooldown (the dog's kick
animation). Scoring per the brief: 55 center, 30 inner, 12 outer, 0 miss, +20 per center
kick from the 3rd consecutive center onward.

Policies:
  aimer(sigma): waits for the next center crossing that is reachable after cooldown and
                presses with gaussian timing error sigma (ms). Error includes reaction noise.
  masher:       presses as soon as cooldown ends (ignores the marker).
"""
import random, statistics, itertools

ROUND = 20.0

def score_kicks(zones):
    total, streak = 0, 0
    for z in zones:
        if z == 'c':
            streak += 1
            total += 55 + (20 if streak >= 3 else 0)
        else:
            streak = 0
            total += {'i': 30, 'o': 12, 'm': 0}[z]
    return total

def zone_of(dist, c, i, o):
    d = abs(dist)
    return 'c' if d <= c else 'i' if d <= i else 'o' if d <= o else 'm'

def marker_pos(t, half, traverse):
    # position relative to center, ping-pong between -half and +half
    period = 2 * traverse
    ph = (t % period) / traverse          # 0..2
    x = ph if ph <= 1 else 2 - ph         # 0..1..0
    return -half + 2 * half * x

def run(policy, sigma, traverse, cooldown, c, i, o, half=60, rng=None):
    t = 0.4  # small start delay
    zones = []
    speed = 2 * half / traverse  # px per s
    while t < ROUND:
        if policy == 'masher':
            press = t
        else:
            # center crossings happen at traverse/2 + k*traverse
            k = max(0, int((t - traverse / 2) // traverse) + 1)
            target = traverse / 2 + k * traverse
            if target - t < 0.12:  # too soon to react, aim for the next one
                target += traverse
            press = target + rng.gauss(0, sigma / 1000)
            press = max(press, t)
        if press >= ROUND:
            break
        zones.append(zone_of(marker_pos(press, half, traverse), c, i, o))
        t = press + cooldown
    return score_kicks(zones), len(zones)

def table(traverse, cooldown, c, i, o, n=4000):
    rng = random.Random(7)
    out = {}
    for name, pol, sg in [('expert 35ms', 'aim', 35), ('ordinary 60ms', 'aim', 60),
                          ('shaky 95ms', 'aim', 95), ('masher', 'masher', 0)]:
        scores = [run(pol, sg, traverse, cooldown, c, i, o, rng=rng)[0] for _ in range(n)]
        out[name] = (statistics.median(scores),
                     sum(s >= 230 for s in scores) / n,
                     sum(s >= 480 for s in scores) / n)
    return out

if __name__ == '__main__':
    best = []
    for traverse, cooldown, c, i, o in itertools.product(
            [0.8, 0.9, 1.0, 1.1], [0.35, 0.45], [3, 4, 5], [9, 11, 13], [20, 24]):
        r = table(traverse, cooldown, c, i, o, n=800)
        ok = (r['ordinary 60ms'][1] >= 0.70 and r['shaky 95ms'][1] <= 0.55 and
              r['masher'][1] <= 0.10 and r['expert 35ms'][2] >= 0.25)
        if ok:
            best.append((traverse, cooldown, c, i, o, r))
    print(f'{len(best)} configs pass the targets')
    for b in best[:12]:
        print(b[:5], {k: (v[0], round(v[1], 2), round(v[2], 2)) for k, v in b[5].items()})
