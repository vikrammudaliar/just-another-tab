"""The land behind Misty peaks: ranges carved by water, then ice flowing down them (shallow-ice flow), seen across a valley.
python3 land.py        makes land.npz (the ground, the ice on it)
python3 view.py        renders it to the channels the scene colours by hour, weather and season"""
import numpy as np, numba as nb, time
from scipy.ndimage import gaussian_filter, zoom
C = 1.5; NX, NZ = 2800, 1050      # metres-ish per cell; x across the picture, z away from us
X0 = -NX * C / 2
rs = np.random.RandomState(11)
G = rs.rand(512, 512).astype(np.float32)

@nb.njit(fastmath=True)
def vn(x, y, G):
    xi = int(np.floor(x)); yi = int(np.floor(y)); u = x - xi; v = y - yi
    u = u*u*u*(u*(u*6-15)+10); v = v*v*v*(v*(v*6-15)+10)
    a = G[yi & 511, xi & 511]; b = G[yi & 511, (xi+1) & 511]; c = G[(yi+1) & 511, xi & 511]; d = G[(yi+1) & 511, (xi+1) & 511]
    return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v
@nb.njit(fastmath=True)
def fbm(x, y, o, G):
    s = 0.; a = .5
    for i in range(o):
        s += a*(vn(x, y, G)*2-1); a *= .5; x, y = x*1.62-y*1.18+17.3, x*1.18+y*1.62+9.1
    return s
@nb.njit(fastmath=True)
def ridged(x, y, o, G):
    s = 0.; a = .5; w = 1.
    for i in range(o):
        n = 1-abs(vn(x, y, G)*2-1); n = n*n*w; s += a*n; w = min(1., max(0., n*1.8)); a *= .5; x, y = x*1.62-y*1.18+17.3, x*1.18+y*1.62+9.1
    return s

def axis(z): return 30*np.sin(z/170+.3)+75*np.sin(z/420+2.1)*np.clip(z/500,0,1)   # the glacier's winding way
# summits: x, z, height, reach
PEAKS = np.array([(-505,455,352,230),(-640,520,235,170),(-395,640,215,160),(-820,420,250,210),(-1060,560,270,240),(-1350,520,230,240),
 (545,520,268,190),(668,610,220,170),(415,690,190,150),(860,470,235,210),(1120,560,255,240),(1420,520,235,240),
 (-330,1010,250,200),(-130,1230,275,200),(75,1290,305,230),(250,1120,235,170),(470,1060,285,210),(760,1050,262,220),(1050,1020,270,230),(1400,1030,280,240),(1800,1030,260,260),
 (-600,1050,270,220),(-900,1040,255,230),(-1200,1010,285,240),(-1600,1040,265,260),(-1950,1010,270,260),(1980,1060,270,240)], np.float64)

@nb.njit(parallel=True, fastmath=True)
def base(ax, P, G):
    H = np.empty((NZ, NX), np.float32)
    for j in nb.prange(NZ):
        z = j*C
        for i in range(NX):
            x = X0+i*C; wx = x+52*fbm(x/140, z/140, 5, G); wz = z+52*fbm(x/140+40, z/140+7, 5, G)
            h = 78+max(0., z-250)*.05
            for k in range(P.shape[0]):
                d = np.hypot(wx-P[k,0], (wz-P[k,1])*1.1)/P[k,3]
                a = np.arctan2(wz-P[k,1], wx-P[k,0])
                d *= 1+.24*np.cos(3*a+k*1.7)+.13*np.cos(5*a+k)          # aretes running down from each summit
                v = P[k,2]*(max(0., 1-d*.62)**1.55)
                h = max(h, v) if abs(h-v) > 30 else max(h, v)+(30-abs(h-v))**2/120
            h += (ridged(wx/150, wz/150, 6, G)-.42)*105*min(1., .3+h/170)
            fl = 14+max(0., z-250)*.105                               # the valley floor, climbing to the head
            d = abs(x-ax[j]); half = 92+20*np.sin(z/210)-.02*z-max(0., z-1040)*.9
            t = min(1., max(0., (d-half)/115)); t = t*t*(3-2*t)
            h = fl+(max(h, fl)-fl)*t + 6*fbm(x/40, z/40, 4, G)
            H[j,i] = h*(.4+.6*min(1., z/210)) if d > half else h
    return H

@nb.njit
def spl(h, U, K, m, dt, n, tal):
    """Rivers cutting down (implicit stream power) and slopes too steep to stand sliding."""
    NZ, NX = h.shape; N = NZ*NX; dx = np.array([1,-1,0,0,1,1,-1,-1]); dy = np.array([0,0,1,-1,1,-1,1,-1]); dl = np.array([1,1,1,1,1.4142,1.4142,1.4142,1.4142])*C
    hf = h.ravel()
    for it in range(n):
        rec = np.arange(N); ln = np.ones(N)*C
        for j in range(1, NZ-1):
            for i in range(1, NX-1):
                p = j*NX+i; best = 0.
                for k in range(8):
                    q = (j+dy[k])*NX+i+dx[k]; s = (hf[p]-hf[q])/dl[k]
                    if s > best: best = s; rec[p] = q; ln[p] = dl[k]
        nd = np.zeros(N+1, np.int64)
        for p in range(N): nd[rec[p]+1] += 1
        ptr = np.cumsum(nd); fill = ptr[:-1].copy(); don = np.empty(N, np.int64)
        for p in range(N): don[fill[rec[p]]] = p; fill[rec[p]] += 1
        st = np.empty(N, np.int64); ns = 0; stack = np.empty(N, np.int64)
        for b in range(N):
            if rec[b] != b: continue
            sp = 0; stack[0] = b; sp = 1
            while sp:
                sp -= 1; p = stack[sp]; st[ns] = p; ns += 1
                for q in range(ptr[p], ptr[p+1]):
                    if don[q] != p: stack[sp] = don[q]; sp += 1
        A = np.ones(N)*C*C
        for q in range(N-1, -1, -1):
            p = st[q]
            if rec[p] != p: A[rec[p]] += A[p]
        for q in range(N):
            p = st[q]; r = rec[p]
            if r == p: continue
            f = K*dt*A[p]**m/ln[p]; hn = (hf[p]+f*hf[r])/(1+f); hf[p] = max(hn, hf[r])
            mx = hf[r]+tal*ln[p]
            if hf[p] > mx: hf[p] += (mx-hf[p])*.35
    return hf.reshape(NZ, NX)

@nb.njit(parallel=True, fastmath=True)
def sia(b, bal0, ela, steps, dx, snowk):
    """Ice under its own weight: flux ~ H^5 |grad s|^2 grad s, fed above the snow line and melted below it."""
    n, m = b.shape; H = np.zeros((n, m)); D = np.zeros((n, m)); T = 0.
    for it in range(steps):
        s = b+H
        for j in nb.prange(1, n-1):
            for i in range(1, m-1):
                gx = (s[j,i+1]-s[j,i-1])/(2*dx); gz = (s[j+1,i]-s[j-1,i])/(2*dx); g = gx*gx+gz*gz
                D[j,i] = min(2600., 3.2e-4*H[j,i]**5*g + .012*H[j,i]**3*g*60)
        dt = min(.6, .2*dx*dx/max(D.max(), 1e-3)); N = H.copy()
        for j in nb.prange(1, n-1):
            for i in range(1, m-1):
                q = .5*((D[j,i]+D[j,i+1])*(s[j,i+1]-s[j,i])-(D[j,i]+D[j,i-1])*(s[j,i]-s[j,i-1])+(D[j,i]+D[j+1,i])*(s[j+1,i]-s[j,i])-(D[j,i]+D[j-1,i])*(s[j,i]-s[j-1,i]))/(dx*dx)
                a = max(-1.2, min(.5, (s[j,i]-ela)*bal0))*(snowk[j,i] if s[j,i] > ela else 1.)
                N[j,i] = max(0., H[j,i]+dt*(q+a))
        H = N; T += dt
    return H, T

if __name__ == '__main__':
    t = time.time(); zs = np.arange(NZ)*C; ax = axis(zs)
    h = base(ax, PEAKS, G).astype(np.float64); print('base', time.time()-t, h.max())
    # keep the valley floor as the rivers' base level, so they do not trench it
    h = spl(h.copy(), 0, .012, .45, 1., 26, 1.15); print('cut', time.time()-t, h.max())
    h = .8*h+.2*gaussian_filter(h, 1.2)
    b = zoom(h, .25, order=1); gz, gx = np.gradient(gaussian_filter(b, 1), 4*C); sl = np.hypot(gx, gz)
    snowk = np.clip(1.45-sl*1.1, 0, 1)
    H, T = sia(b, .012, 128., 5000, 4*C, snowk); print('ice', T, H.max(), (H > 3).mean(), time.time()-t)
    I = np.maximum(0, zoom(gaussian_filter(b+H, .7), (NZ/b.shape[0], NX/b.shape[1]), order=3)-h); I *= zoom(gaussian_filter((H > 2).astype(float), .6), (NZ/b.shape[0], NX/b.shape[1]), order=1) > .4
    I = gaussian_filter(I, 1.5)*(I > .3)
    # the great glacier: it fills the winding valley from the head down to its snout, a little higher along the middle
    X, Z = np.meshgrid(X0+np.arange(NX)*C, zs); fl = 14+np.maximum(0, Z-250)*.105; q = np.abs(X-ax[:, None])/(138+20*np.sin(Z/210)-.02*Z)
    top = fl+27*np.clip((Z-205)/170, 0, 1)**.5*(1-.3*q**2)+10*np.exp(-((Z-560)/60)**2)-7*np.exp(-((Z-470)/45)**2)
    trunk = np.where((q < 1.5) & (Z > 205) & (Z < 1130), np.maximum(0, top-h), 0); s = np.maximum(h+I, h+trunk); I = s-h
    I = np.maximum(0, gaussian_filter(I, 1.2)); I[I < .4] = 0
    np.savez('land.npz', h=h.astype(np.float32), ice=I.astype(np.float32), ax=ax.astype(np.float32)); print(time.time()-t)
    from PIL import Image
    s = h+I; gz, gx = np.gradient(s, C); sh = np.clip((.5*gx+.3*gz+.75)/np.sqrt(1+gx**2+gz**2), 0, 1)
    im = np.stack([sh*(1-.5*(I > 1.5)), sh*(1-.2*(I > 1.5)), sh], -1)[::-1]; Image.fromarray((im*255).astype('u1')).resize((1600, 600)).save('top.jpg')
