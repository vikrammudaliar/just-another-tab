"""Renders the land across the valley into the channels paint.js colours: one strip of grey tiles."""
import numpy as np, numba as nb, time, sys
from scipy.ndimage import gaussian_filter
from PIL import Image
from land import C, NX, NZ, X0, G, vn, fbm, ridged
S = float(sys.argv[1]) if len(sys.argv) > 1 else 1.5       # pixels per unit of the picture (900 tall)
W, Y0, Y1 = 2400, 200, 780                                 # the picture's width, and the band of it that holds land
F, EY, EZ, HOR = 1000., 192., -350., 478.                  # the eye; where the horizon lies in the picture
d = np.load('land.npz'); h, ice, ax = d['h'], d['ice'], d['ax']

@nb.njit(fastmath=True)
def bil(A, x, z):
    i = (x-X0)/C; j = z/C
    if i < 0: i = 0.
    if j < 0: j = 0.
    if i > NX-1.01: i = NX-1.01
    if j > NZ-1.01: j = NZ-1.01
    a = int(i); b = int(j); u = i-a; v = j-b
    return (A[b,a]*(1-u)+A[b,a+1]*u)*(1-v)+(A[b+1,a]*(1-u)+A[b+1,a+1]*u)*v

@nb.njit(parallel=True, fastmath=True)
def shadow(s, L, soft):
    out = np.ones((NZ, NX), np.float32); n = np.sqrt(L[0]**2+L[2]**2); ux, uz, ty = L[0]/n, L[2]/n, L[1]/n
    for j in nb.prange(NZ):
        for i in range(NX):
            x = X0+i*C; z = j*C; y = s[j,i]+.5; t = 2.5; m = 1.
            while t < 900 and y+t*ty < 380:
                xx = x+ux*t; zz = z+uz*t
                if zz < 0 or zz > NZ*C-3 or abs(xx) > -X0-3: break
                m = min(m, .5+soft*(y+t*ty-bil(s, xx, zz))/t)
                if m <= 0: m = 0.; break
                t += max(1.6, t*.02)
            out[j,i] = m
    return out
@nb.njit(parallel=True, fastmath=True)
def openness(s):
    out = np.empty((NZ, NX), np.float32)
    for j in nb.prange(NZ):
        for i in range(NX):
            tot = 0.
            for k in range(12):
                a = k*np.pi/6+.2; cx = np.cos(a); cz = np.sin(a); t = 2.; hi = 0.
                while t < 170:
                    sl = (bil(s, X0+i*C+cx*t, j*C+cz*t)-s[j,i])/t
                    if sl > hi: hi = sl
                    t *= 1.35
                tot += 1-hi/np.sqrt(1+hi*hi)
            out[j,i] = tot/12
    return out

@nb.njit(parallel=True, fastmath=True)
def march(s, W2, H2, sc):
    Z = np.full((H2, W2), -1., np.float32)
    for c in nb.prange(W2):
        dx = ((c+.5)/sc-W/2)/F; t = 372.; r = H2-1
        while r >= 0:                                        # up each column: the ground only ever hides what is lower
            dy = (HOR-(Y0+(r+.5)/sc))/F; hit = False
            while t < 1900:
                if bil(s, dx*t, t+EZ) >= EY+dy*t: hit = True; break
                t += t*.0009
            if not hit: break
            Z[r,c] = t; r -= 1
    return Z

@nb.njit(parallel=True, fastmath=True)
def shade(T, W2, H2, sc, s, h, ice, gx, gz, lo, hi, op, ax, L1, L2, G):
    O = np.zeros((8, H2, W2), np.float32)
    for r in nb.prange(H2):
        for c in range(W2):
            t = T[r,c]
            if t < 0: continue
            x = ((c+.5)/sc-W/2)/F*t; z = t+EZ
            nx = -bil(gx, x, z); nz = -bil(gz, x, z); I = bil(ice, x, z); y = bil(s, x, z); steep = np.sqrt(nx*nx+nz*nz)
            on = min(1., I/3.5); rough = 1-on; deb = 0.; crev = 0.
            # rock: ribs and ledges finer than the grid
            e = .45; b0 = ridged(x/11+y/17, z/11+y/9, 4, G); bx = ridged((x+e)/11+(y-nx*e)/17, z/11+(y-nx*e)/9, 4, G); bz = ridged(x/11+(y-nz*e)/17, (z+e)/11+(y-nz*e)/9, 4, G)
            k = 3.1*rough*min(1.2, steep); nx -= (bx-b0)/e*k; nz -= (bz-b0)/e*k
            if I > .4:
                j = min(NZ-1, max(0, int(z/C))); wd = 138+20*np.sin(z/210)-.02*z; q = (x-ax[j])/wd
                if abs(q) < 1.25 and z > 200 and z < 1150:   # the great glacier: bowed crevasses, thickest at the ice falls and the margins; moraines riding on it
                    w = fbm(x/45, z/45, 3, G); S2 = z+q*q*52+w*16
                    fall = np.exp(-((z-520)/70)**2)+.7*np.exp(-((z-265)/60)**2)+.6*np.exp(-((z-860)/60)**2)
                    dens = min(1., .22+fall+1.1*max(0., abs(q)-.55))*min(1., max(0., .75+1.6*fbm(x/60+9, z/60, 3, G)))
                    per = 9+z*.006; f = S2/per; f -= np.floor(f); g = abs(f-.5)*2; cut = max(0., g-(1-.42*dens))/(.42*dens+.02)
                    f2 = (x*.8+S2*.35+w*20)/(per*1.5); f2 -= np.floor(f2); g2 = abs(f2-.5)*2; cut2 = max(0., g2-.72)/.28*min(1., fall*1.2)
                    crev = min(1., max(cut, cut2)*dens*1.5)
                    og = np.sin((z+q*q*95)/15.)                 # ogives: the bands a year apart below an ice fall
                    nz -= .10*og*np.exp(-((z-400)/130)**2)
                    for m, wv in ((-.34, .06), (.16, .05), (.58, .045)):
                        u = (q-m-.035*fbm(z/70+m*9, m*7, 3, G))/(wv*(.75+.5*(1-z/1100))); deb = max(deb, np.exp(-u*u)*min(1., max(0., .9+.9*fbm(x/9, z/22, 3, G)))*min(1., max(0., (1000-z)/250)))
                    u = max(0., abs(q)-.84)/.16; deb = max(deb, min(1., u*1.3)*.85)
                    deb = max(deb, min(1., max(0., (300-z)/80))*.55)
                    nz -= deb*.25*fbm(x/3.2, z/3.2, 3, G)*2; nx -= deb*.25*fbm(x/3.2+50, z/3.2, 3, G)*2
                    nz += (1 if f > .5 else -1)*crev*.55
                else:                                       # hanging glaciers: crevasses along the contours where they steepen, a blue broken edge at the lip
                    w = fbm(x/22, z/22, 3, G); f = (y+w*9)/(4.2+3*steep); f -= np.floor(f); g = abs(f-.5)*2; dens = min(1., max(0., steep*1.5-.42))*min(1., max(0., .55+1.9*fbm(x/34+5, z/34, 3, G)))
                    crev = max(0., g-(1-.5*dens))/(.5*dens+.02)*dens; crev = max(crev, .55*max(0., 1-I/3.2)*(1 if I > .5 else 0)*min(1., steep))
                    nz += crev*.4
            n = np.sqrt(1+nx*nx+nz*nz); a = max(0., (nx*L1[0]+L1[1]+nz*L1[2])/n)*bil(lo, x, z); b = max(0., (nx*L2[0]+L2[1]+nz*L2[2])/n)*bil(hi, x, z)
            O[0,r,c] = min(1., a); O[1,r,c] = min(1., b)
            O[2,r,c] = min(1., (.25+.75*bil(op, x, z)**1.2)*(.55+.45/n)*(1-.45*crev))
            # how deep a winter it takes to whiten this spot: the higher and gentler, the less
            v = .86-y/330+max(0., steep-.95)*.7+(b0-.36)*1.1*min(1., max(0., steep-.85)*1.6)+.17*fbm(x/3.4+y/7, z/3.4, 4, G)+.05*fbm(x/60, z/60, 3, G)
            O[3,r,c] = min(1., max(0., v*.72)) if I < 1 else 0.
            O[4,r,c] = on; O[5,r,c] = min(1., crev); O[6,r,c] = deb
            O[7,r,c] = 1-.94*(t-350)/1450
    return O
if __name__ == '__main__':
    t0 = time.time(); s = (h+ice).astype(np.float32); gz, gx = np.gradient(s, C)
    n = lambda v: np.array(v)/np.linalg.norm(v)
    L1, L2 = n((.68, .34, -.65)), n((.50, .60, -.62))          # the sun low, and high; always from the right
    lo, hi, op = gaussian_filter(shadow(s, L1, 9.), .7), gaussian_filter(shadow(s, L2, 9.), .7), openness(s); print('light', time.time()-t0)
    w2, h2 = int(W*S), int((Y1-Y0)*S); T = march(s, w2*2, h2*2, S*2); print('seen', time.time()-t0)
    O = shade(T, w2*2, h2*2, S*2, s, h, ice, gx.astype(np.float32), gz.astype(np.float32), lo, hi, op, ax, L1, L2, G); print('lit', time.time()-t0)
    a = (T > 0).astype(np.float32); A = a.reshape(h2, 2, w2, 2).mean((1, 3)); O = (O*a).reshape(8, h2, 2, w2, 2).mean((2, 4))/np.maximum(A, 1e-3)
    np.savez('view.npz', O=O.astype(np.float16), A=A.astype(np.float16)); print(time.time()-t0)
