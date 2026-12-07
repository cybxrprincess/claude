"""Round 1 sim v2: zones in ms of marker travel time from bullseye, players with late bias.
Marker ping-pongs; it crosses the bullseye once per traverse. Masher presses whenever the
kick cooldown allows."""
import random, statistics, itertools
from kick_meter import score_kicks
ROUND=20.0
PLAYERS={'expert':(0,35),'ordinary':(30,60),'first-timer':(60,100)}
def zone(err_ms,C,I,O):
    d=abs(err_ms); return 'c' if d<=C else 'i' if d<=I else 'o' if d<=O else 'm'
def aim(bias,sig,tr,cd,C,I,O,rng):
    t=0.6; zs=[]
    k=0
    while True:
        target=tr/2+k*tr
        if target>=ROUND: break
        if target-t<0.15: k+=1; continue
        press=target+(bias+rng.gauss(0,sig))/1000
        if press>=ROUND: break
        zs.append(zone((press-target)*1000,C,I,O)); t=max(press,t)+cd; k+=1
    return score_kicks(zs),len(zs)
def mash(tr,cd,C,I,O,rng):
    t=0.6+rng.random()*0.2; zs=[]
    while t<ROUND:
        # distance in time to nearest bullseye crossing
        ph=(t-tr/2)%tr; d=min(ph,tr-ph)*1000
        zs.append(zone(d,C,I,O)); t+=cd+rng.random()*0.05
    return score_kicks(zs),len(zs)
def evalcfg(tr,cd,C,I,O,n=1500,seed=3):
    rng=random.Random(seed); out={}
    for name,(b,s) in PLAYERS.items():
        sc=[aim(b,s,tr,cd,C,I,O,rng)[0] for _ in range(n)]
        out[name]=(statistics.median(sc),sum(x>=230 for x in sc)/n,sum(x>=345 for x in sc)/n,sum(x>=480 for x in sc)/n)
    sc=[mash(tr,cd,C,I,O,rng)[0] for _ in range(n)]
    out['masher']=(statistics.median(sc),sum(x>=230 for x in sc)/n,0,0)
    kicks=aim(0,0,tr,cd,C,I,O,rng)[1]
    return out,kicks
if __name__=='__main__':
    rows=[]
    for tr,cd,C,I,O in itertools.product([1.6,1.8,2.0,2.2,2.5],[0.7,0.9],[40,50,60,70],[90,110,130,150],[180,220,260]):
        if tr<cd+0.3: continue
        r,k=evalcfg(tr,cd,C,I,O,n=400)
        s=abs(r['ordinary'][1]-0.78)+abs(r['first-timer'][1]-0.45)+max(0,r['masher'][1]-0.03)*4+abs(r['expert'][3]-0.5)
        rows.append((round(s,3),(tr,cd,C,I,O),k,r))
    rows.sort(key=lambda x:x[0])
    for s,cfg,k,r in rows[:8]:
        print(s,cfg,'kicks',k,{n:tuple(round(x,2) for x in v) for n,v in r.items()})
