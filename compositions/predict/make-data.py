"""predict の動画に使う数値を作る。smart-trashbox-tribute の当てはめ（irpt.fit_np）をそのまま使い、測ったばらつきを入れた投げで、予測がどう絞られるかを計算する。

python make-data.py        throw-data.js を書く（隣に smart-trashbox-tribute が要る。numpy だけ）
python make-data.py stats  360 投の予測のずれの中央値を出す（記録と比べるため）
"""
import sys, math, json
from pathlib import Path
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / 'smart-trashbox-tribute' / 'pi'))
import numpy as np, detect, irpt
from multiprocessing import Pool
T = math.radians(22)
G = detect.Geom([0, -math.cos(T), -math.sin(T)], 1.9, dict(fx=425.6, fy=425.6, ppx=423.0, ppy=240.6))
RIM, FPS, T0 = .37, 90, .055          # 手を離して 0.055 秒後から点が取れる
REL, LAND = np.array([-.88, 2.2, .92]), np.array([.25, 2.1])
K = .42
def fly(v, t, b): return detect.state_at(np.r_[REL, v], 0, t, K, b)
def solve():
    v = np.array([1.8, -.1, 3.6])
    for _ in range(30):
        def f(v):
            t, L = detect.cross(np.r_[REL, v], 0, RIM, k=K)
            ts = np.linspace(.2, .6, 81); top = max(detect.state_at(np.r_[REL, v], 0, x, K)[2] for x in ts)
            return np.r_[L[:2] - LAND, top - 1.55]
        r = f(v); J = np.stack([(f(v + 1e-3 * e) - r) / 1e-3 for e in np.eye(3)], 1); v = v - np.linalg.solve(J, r)
        if abs(r).max() < 1e-5: break
    return v
def ou(rng, n, sd, tau, dt):
    a = math.exp(-dt / tau); x = np.empty(n); x[0] = rng.normal(0, sd)
    for i in range(1, n): x[i] = a * x[i-1] + rng.normal(0, sd * math.sqrt(1 - a * a))
    return x
def throw(seed, V, every=False):
    rng = np.random.default_rng(seed); b = rng.normal(0, .2, 3)
    s0 = np.r_[REL, V]; tc, L = detect.cross(s0, 0, RIM, k=K, b=b)
    t = np.arange(T0, tc, 1 / FPS); n = len(t); fB = G.fx * .05
    P = np.array([G.project(detect.state_at(s0, 0, x, K, b)[:3]) for x in t])
    u = P[:, 0] + rng.normal(0, .25, n) + ou(rng, n, .8, .08, 1/FPS)
    v = P[:, 1] + rng.normal(0, .25, n) + ou(rng, n, .8, .08, 1/FPS)
    d = fB / P[:, 2] + rng.normal(0, .03, n) + ou(rng, n, .06, .08, 1/FPS) + rng.normal(0, .05)
    z = fB / d
    out = []
    ms = range(6, n + 1) if every else [6] + [int(np.searchsorted(t, tc - q, 'right')) for q in (.6, .5, .4, .3)]
    s, k, bb = None, .40, np.zeros(3)
    for m in ms:
        idx = np.arange(m)
        if m > 40: idx = np.r_[idx[:-8][::math.ceil((m - 8) / 32)], idx[-8:]]
        tt = t[idx]
        if s is None: s = detect.init_ballistic(tt, G.to_floor_many(u[idx], v[idx], z[idx]))
        q = irpt.fit_np(G, s, k, bb, np.zeros(3), tt, u[idx], v[idx], z[idx], np.ones(len(idx), bool), 6 if len(out) < 1 or not every else 3)
        if q is None: return None
        s, k, bb = q[:3]
        tr, X = detect.cross(s, tt[0], RIM, k=k, b=bb)
        if X is None: return None
        out.append(dict(t=float(t[m-1]), left=float(tc - t[m-1]), err=float(np.hypot(*(X - L)[:2])), dx=float(X[0]-L[0]), df=float(X[1]-L[1]), s=[float(x) for x in s], t_s=float(tt[0]), k=float(k), b=[float(x) for x in bb], X=[float(x) for x in X]))
    return dict(seed=seed, tc=float(tc), L=[float(x) for x in L], b=b.tolist(), fits=out, meas=[[float(x) for x in G.to_floor(*q)] for q in zip(u, v, z)], tt=t.tolist())
V = solve()
def one(s): return throw(s, V)
def stats():
    print('V', V, 'tc', detect.cross(np.r_[REL, V], 0, RIM, k=K))
    with Pool(6) as p: R = [r for r in p.map(one, range(360), 10) if r]
    E = np.array([[f['err'] for f in r['fits']] for r in R]) * 100
    print('n', len(R), 'median cm at first, .6 .5 .4 .3 s:', np.median(E, 0).round(1), 'rms', np.sqrt((E**2).mean(0)).round(1))
    print('first fit, s left', np.median([r['fits'][0]['left'] for r in R]).round(2), ' |dx| med', np.median([[abs(f['dx']) for f in r['fits']] for r in R], 0).round(3), '|df|', np.median([[abs(f['df']) for f in r['fits']] for r in R], 0).round(3))


def film():
    r = throw(119, V, every=True)
    L = r['L']; out = []
    for f in r['fits']:
        ts = np.linspace(f['t'], detect.cross(np.array(f['s']), f['t_s'], RIM, k=f['k'], b=np.array(f['b']))[0], 25)
        c = [detect.state_at(np.array(f['s']), f['t_s'], x, f['k'], np.array(f['b']))[[0, 2]] for x in ts]
        out.append(dict(t=round(f['t'], 4), curve=[[round(float(a - REL[0]), 4), round(float(b), 4)] for a, b in c]))
    pts = [[round(t, 4), round(m[0] - REL[0], 4), round(m[2], 4)] for t, m in zip(r['tt'], r['meas'])]
    s0 = np.r_[REL, V]
    true = [[round(float(q), 4) for q in detect.state_at(s0, 0, t, K, np.array(r['b']))[[0, 2]] - np.array([REL[0], 0])] for t in np.arange(0, r['tc'] + .0101, .01)]
    data = json.dumps(dict(cross=round(r['tc'], 4), landing=round(L[0] - REL[0], 4), points=pts, fits=out, path=true), separators=(',', ':'))
    (HERE / 'throw-data.js').write_text('// Written by make-data.py. One simulated throw: measured points, the curve fitted after each picture, and the true path. Metres from the hand; seconds from letting go.\nwindow.PREDICT_DATA = ' + data + ';\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    stats() if 'stats' in sys.argv else film()
