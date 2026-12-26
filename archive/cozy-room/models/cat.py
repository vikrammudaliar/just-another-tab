# The cat: a body of smoothly joined rounded shapes, standing, turned into a mesh with bone weights and a combing direction
# for its fur. engine poses the bones. Writes cat.bin and cat.json. x forward, y left, z up, metres.
import numpy as np, json, os
from skimage import measure
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out')
B = []   # name, parent, head, tail, r0, r1
def bone(n, p, a, b, r0, r1): B.append((n, p, np.array(a, float), np.array(b, float), r0, r1))
bone('hips', None, (-.055, 0, .152), (-.128, 0, .150), .060, .056)
bone('sp1', 'hips', (-.055, 0, .152), (-.005, 0, .150), .060, .060)
bone('sp2', 'sp1', (-.005, 0, .150), (.045, 0, .150), .060, .059)
bone('chest', 'sp2', (.045, 0, .150), (.098, 0, .158), .059, .050)
bone('neck', 'chest', (.098, 0, .162), (.140, 0, .205), .046, .044)
bone('head', 'neck', (.140, 0, .212), (.172, 0, .222), .060, .056)
for s, n in ((1, 'L'), (-1, 'R')):
    bone('ear' + n, 'head', (.150, s * .040, .262), (.146, s * .056, .308), .020, .004)
    bone('arm' + n, 'chest', (.078, s * .036, .140), (.066, s * .040, .078), .034, .0225)
    bone('fore' + n, 'arm' + n, (.066, s * .040, .078), (.078, s * .040, .026), .0215, .0175)
    bone('paw' + n, 'fore' + n, (.078, s * .040, .026), (.094, s * .040, .018), .0185, .0195)
    bone('thigh' + n, 'hips', (-.100, s * .036, .140), (-.078, s * .050, .082), .046, .029)
    bone('shin' + n, 'thigh' + n, (-.078, s * .050, .082), (-.124, s * .046, .040), .025, .0165)
    bone('foot' + n, 'shin' + n, (-.124, s * .046, .040), (-.092, s * .046, .018), .0165, .0195)
T = [(-.172, .168), (-.200, .178), (-.232, .186), (-.264, .194), (-.296, .204), (-.326, .218), (-.352, .238), (-.372, .262)]; prev = 'hips'
for i, (a, b) in enumerate(zip(T, T[1:])): bone(f't{i}', prev, (a[0], 0, a[1]), (b[0], 0, b[1]), .0165 if i else .021, .0165 if i < 6 else .015); prev = f't{i}'
names = [b[0] for b in B]

def seg(P, a, b, r0, r1):
    d = b - a; u = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - u[:, None] * d, axis=1) - (r0 + (r1 - r0) * u)
def ell(P, c, r, rot=0):
    q = P - np.array(c); 
    if rot: s, k = np.sin(rot), np.cos(rot); q = np.stack([q[:, 0] * k + q[:, 2] * s, q[:, 1], -q[:, 0] * s + q[:, 2] * k], 1)
    r = np.array(r); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / r ** 2, axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def ear(P, s):
    # a soft triangle, hollow at the front
    c = np.array([.150, s * .040, .256]); q = P - c; q = np.stack([q[:, 0], q[:, 1] * s, q[:, 2]], 1); up = np.array([-.05, .30, .95]); up /= np.linalg.norm(up); h = q @ up; side = q[:, 1] * .95 - q[:, 2] * .30
    w = .0335 * np.clip(1 - h / .066, 0, 1) ** .8; d1 = np.abs(side) - w; d2 = np.abs(q[:, 0] + .10 * h + side * side * 9) - .0075; d = np.maximum(np.maximum(d1 * .8, d2), np.maximum(-h - .014, h - .064)); return d - .0025
def body(P):
    D = {n: seg(P, a, b, r0, r1) for n, _, a, b, r0, r1 in B}; d = D['hips']
    for n in ('sp1', 'sp2', 'chest', 'neck'): d = smin(d, D[n], .045)
    d = smin(d, ell(P, (.0, 0, .138), (.115, .058, .056)), .03)
    for s in 'LR':
        for g in (('arm', 'fore', 'paw'), ('thigh', 'shin', 'foot')):
            q = D[g[0] + s]; q = smin(q, D[g[1] + s], .018); q = smin(q, D[g[2] + s], .014); d = smin(d, q, .028)
    t = D['t0']
    for i in range(1, 7): t = np.minimum(t, D[f't{i}'])
    d = smin(d, t, .026)
    h = ell(P, (.156, 0, .222), (.056, .066, .055)); h = smin(h, ell(P, (.172, .032, .204), (.034, .032, .029)), .025); h = smin(h, ell(P, (.172, -.032, .204), (.034, .032, .029)), .025)   # skull, cheeks
    for s in (1, -1): h = smin(h, ell(P, (.2085, s * .0105, .2045), (.0155, .0145, .0115)), .010)   # muzzle
    h = smin(h, ell(P, (.2005, 0, .1935), (.0125, .0125, .009)), .010); h = smin(h, ell(P, (.203, 0, .2175), (.012, .010, .012)), .02)
    for s in (1, -1): h = smin(h, ear(P, s), .012)
    return smin(d, h, .030)

if __name__ == '__main__':
    st = .0054; lo, hi = np.array([-.40, -.10, -.01]), np.array([.235, .10, .335]); ax = [np.arange(l, h, st) for l, h in zip(lo, hi)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); vol = np.concatenate([body(g) for g in np.array_split(G, 12)]).reshape([len(a) for a in ax])
    V, F, _, _ = measure.marching_cubes(vol, 0, spacing=(st,) * 3); V = V + lo
    # relax and pull back to the surface, for even triangles
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); n = len(V); cnt = np.bincount(E[:, 0], minlength=n)[:, None]
    def grad(P, e=1.2e-3): return np.stack([(body(P + np.eye(3)[i] * e) - body(P - np.eye(3)[i] * e)) / (2 * e) for i in range(3)], 1)
    for _ in range(6):
        M = np.stack([np.bincount(E[:, 0], V[E[:, 1], i], n) for i in range(3)], 1) / cnt; V = V + .5 * (M - V); g = grad(V); V = V - g * (body(V) / np.maximum((g * g).sum(1), .2))[:, None]
    N = grad(V); N /= np.linalg.norm(N, axis=1, keepdims=True)
    if np.mean(np.einsum('ij,ij->i', np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), N[F[:, 0]])) < 0: F = F[:, ::-1]
    # weights: near bones, falling off; the head and its ears move as one, the trunk does not follow the limbs
    D = np.stack([seg(V, a, b, r0, r1) for _, _, a, b, r0, r1 in B], 1); hd = names.index('head'); isH = (V[:, 0] > .118) & (V[:, 2] > .175)
    for i, nm in enumerate(names):
        soft = {'t': .006}.get(nm[0] if nm[0] == 't' and nm[1].isdigit() else '', .012)
        D[:, i] = np.maximum(D[:, i], -.03) / soft
        if nm[:3] == 'ear': D[:, i] = np.where(V[:, 2] > .262, 0, 30) - np.where((V[:, 0] > .1) & (V[:, 2] > .262) & (np.sign(V[:, 1]) == np.sign(B[i][2][1])), 6 + (V[:, 2] - .262) * 300, -30)
        if nm[:3] in ('arm', 'for', 'paw'): D[:, i] += np.where(V[:, 2] > .15, 6, 0) + np.where(np.sign(V[:, 1]) != np.sign(B[i][2][1]), 40, 0) + np.where(V[:, 0] < 0, 30, 0)
        if nm[:3] in ('thi', 'shi', 'foo'): D[:, i] += np.where(V[:, 2] > .19, 4, 0) + np.where(np.sign(V[:, 1]) != np.sign(B[i][2][1]), 40, 0) + np.where(V[:, 0] > 0, 30, 0)
    D[:, hd] -= np.where(isH & (V[:, 2] > .19), 5, 0)
    W = np.exp(-(D - D.min(1, keepdims=True))); idx = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, idx, 1); w /= w.sum(1, keepdims=True)
    # smooth the weights over the surface, so bends stay round
    full = np.zeros((n, len(B))); np.put_along_axis(full, idx, w, 1)
    for _ in range(5): full = .5 * full + .5 * np.stack([np.bincount(E[:, 0], full[E[:, 1], i], n) for i in range(len(B))], 1) / cnt
    idx = np.argsort(-full, 1)[:, :4]; w = np.take_along_axis(full, idx, 1); w /= w.sum(1, keepdims=True)
    # fur: which way it lies (toward the tail, down the limbs, back from the nose), how long it is
    dirs = np.stack([(b - a) / np.linalg.norm(b - a) for _, _, a, b, _, _ in B]); 
    for i, nm in enumerate(names):
        if nm in ('sp1', 'sp2', 'chest', 'neck'): dirs[i] = -dirs[i] * .8 + np.array([0, 0, -.35])
    C = np.einsum('ij,ijk->ik', w, dirs[idx]); hw = full[:, hd] + full[:, names.index('earL')] + full[:, names.index('earR')]
    fan = V - np.array([.225, 0, .212]); fan /= np.linalg.norm(fan, axis=1, keepdims=True); C = C * (1 - hw[:, None]) + fan * hw[:, None]; C -= N * np.einsum('ij,ij->i', C, N)[:, None]; C /= np.maximum(np.linalg.norm(C, axis=1, keepdims=True), .15)
    L = .0125 + 0 * V[:, 0]; L = np.where(hw > .5, .0075, L); face = np.exp(-(np.linalg.norm(V - np.array([.215, 0, .208]), axis=1) / .034) ** 2); L *= 1 - .82 * face; cheek = np.exp(-(((V[:, 0] - .15) / .02) ** 2 + ((np.abs(V[:, 1]) - .062) / .018) ** 2 + ((V[:, 2] - .20) / .022) ** 2)); L += .007 * cheek
    earr = np.maximum(full[:, names.index('earL')], full[:, names.index('earR')]); L *= 1 - .7 * np.clip(earr * 1.6, 0, 1); paws = sum(full[:, names.index(k)] for k in ('pawL', 'pawR', 'footL', 'footR')); L *= 1 - .6 * np.clip(paws, 0, 1); L = np.where((V[:, 0] > .07) & (V[:, 0] < .16) & (V[:, 2] < .18) & (V[:, 2] > .11) & (np.abs(V[:, 1]) < .045), L * 1.5, L)
    eye = np.exp(-(np.minimum(np.linalg.norm(V - np.array([.203, .0290, .2245]), axis=1), np.linalg.norm(V - np.array([.203, -.0290, .2245]), axis=1)) / .0205) ** 4); L *= 1 - .9 * eye
    tail = full[:, [names.index(f't{i}') for i in range(2, 7)]].sum(1); L *= 1 + .5 * tail
    print(len(V), 'verts', len(F), 'tris'); assert len(V) < 65536
    q = lambda a: np.clip(np.round(a * 127), -127, 127).astype(np.int8)
    p16 = np.round(V / .4 * 32767).astype(np.int16); wb = np.round(w * 255).astype(np.uint8); wb[:, 0] += (255 - wb.sum(1).astype(int)).astype(np.uint8)
    blob = p16.tobytes(); blob += b'\0' * (-len(blob) % 4)
    for a in (np.c_[q(N), np.zeros(n, np.int8)], np.c_[q(C), np.clip(L / .025 * 127, 0, 127).astype(np.int8)], idx.astype(np.uint8), wb): blob += a.tobytes()
    blob += F.astype(np.uint16).tobytes(); open(f'{OUT}/cat.bin', 'wb').write(blob)
    json.dump(dict(verts=n, index=int(F.size), bones=[[nm, names.index(p) if p else -1, np.round(a, 4).tolist(), np.round(b, 4).tolist(), r0, r1] for nm, p, a, b, r0, r1 in B]), open(f'{OUT}/cat.json', 'w')); print(len(blob))
