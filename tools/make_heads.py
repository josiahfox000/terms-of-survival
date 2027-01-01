"""Cuts each head out of art/originals and redraws it tiny. Usage: make_heads.py  -> art/heads/<id>.png
Coordinates are in a 1500x2000 copy of the pictures. The eight share one background, so the middle value of all eight IS the background."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
IDS = 'josiah paige rachel jackson benji chloe juliet hutch'.split()
S = 27.5   # picture pixels per game pixel
# Everything that counts as head: face down to the chin line, plus hair in front of the shoulders.
CHIN = {
 'josiah': [(300,150),(1200,150),(1200,870),(1010,930),(960,1010),(900,1060),(860,1085),(800,1112),(700,1112),(640,1070),(560,1020),(490,960),(300,960)],
 'paige':  [(300,200),(1200,200),(1200,1260),(1040,1262),(1010,1120),(960,1250),(930,1256),(858,1180),(870,1110),(905,1045),(860,1065),(760,1092),(680,1078),(630,1060),(650,1130),(640,1180),(560,1246),(500,1256),(300,1262)],
 'rachel': [(250,180),(1250,180),(1250,1210),(1090,1210),(1050,1130),(990,1160),(960,1262),(890,1170),(900,1090),(870,1060),(800,1094),(700,1094),(620,1060),(575,1100),(612,1230),(510,1265),(470,1215),(250,1215)],
 'jackson':[(300,200),(1200,200),(1200,880),(1010,940),(960,1020),(900,1070),(830,1112),(740,1124),(660,1105),(600,1080),(585,1290),(580,1420),(505,1420),(505,1280),(525,1040),(480,960),(300,960)],
 'benji':  [(300,150),(1200,150),(1200,880),(1005,930),(960,990),(900,1050),(830,1090),(760,1102),(690,1092),(620,1050),(540,1020),(480,960),(300,960)],
 'chloe':  [(300,190),(1280,190),(1280,1225),(1080,1225),(1040,1110),(985,1135),(950,1125),(870,1050),(840,1040),(760,1080),(680,1085),(620,1060),(590,1075),(500,1160),(300,1180)],
 'juliet': [(250,200),(1250,200),(1250,1290),(1090,1285),(1040,1120),(985,1275),(935,1160),(970,1060),(960,1020),(850,1020),(790,1050),(700,1050),(640,1020),(570,1010),(545,1090),(440,1275),(380,1275),(250,1200)],
 'hutch':  [(300,170),(1200,170),(1200,890),(1008,940),(950,1010),(890,1060),(800,1095),(700,1095),(620,1050),(560,1010),(480,950),(300,950)],
}
load = lambda n: np.asarray(Image.open(f'art/originals/{n}.jpg').convert('RGB').resize((1500, 2000), Image.LANCZOS)).astype(float)
P = {n: load(n) for n in IDS}
BG = np.median(np.stack([P[n] for n in IDS]), axis=0)
row = np.median(np.concatenate([P['josiah'][:, 60:260], P['josiah'][:, 1230:1440]], axis=1), axis=1)
near = np.abs(BG - row[:, None]).max(2) > 26          # where most people overlap, use the plain backdrop colour
BG[near] = np.repeat(row[:, None], 1500, 1)[near]
def cut(n):
    a = P[n]
    m = np.abs(nd.gaussian_filter(a, (1.5, 1.5, 0)) - nd.gaussian_filter(BG, (1.5, 1.5, 0))).max(2) > 15
    poly = Image.new('L', (1500, 2000)); ImageDraw.Draw(poly).polygon(CHIN[n], fill=1)
    m = nd.binary_opening(nd.binary_closing(m, iterations=5), iterations=4) & (np.asarray(poly) > 0)
    lab, k = nd.label(m); m = lab == 1 + np.argmax(nd.sum(m, lab, range(1, k + 1)))
    return nd.binary_fill_holes(m)
def shrink(n):
    a, m = P[n].copy(), cut(n)
    if n == 'hutch':                                   # no cigarette logo on the little one
        logo = Image.new('L', (1500, 2000)); ImageDraw.Draw(logo).polygon([(530,280),(690,255),(845,275),(860,480),(545,500)], fill=1)
        a[np.asarray(logo) > 0] = (247, 190, 44)
    ys, xs = np.where(m); y1 = ys.max(); cx = 745
    W, H = 40, int(np.ceil((y1 - 150) / S)); x0 = cx - W * S / 2; y0 = y1 - H * S
    out = np.zeros((H, W, 4), np.uint8)
    for j in range(H):
        for i in range(W):
            s = np.s_[int(y0 + j * S):int(y0 + (j + 1) * S), max(0, int(x0 + i * S)):int(x0 + (i + 1) * S)]
            mm = m[s]
            if mm.size == 0 or mm.mean() < .5: continue
            px = a[s][mm]; lum = px @ (.3, .59, .11); mean = px.mean(0)
            # a cell that is partly dark keeps its dark line; a cell that is partly bright keeps its glint. Plain averaging turns faces to mush.
            lo, hi = np.percentile(lum, 22), np.percentile(lum, 88); ml = lum.mean()
            if ml - lo > 34: mean = .45 * mean + .55 * px[lum <= lo].mean(0)
            elif hi - ml > 40: mean = .5 * mean + .5 * px[lum >= hi].mean(0)
            c = np.clip((mean - 128) * 1.1 + 134, 0, 255); g = c.mean()
            out[j, i] = (*np.clip(g + (c - g) * 1.12, 0, 255), 255)
    im = Image.fromarray(out)
    q = im.convert('RGB').quantize(22, Image.Quantize.MEDIANCUT, dither=0).convert('RGB')
    o = np.dstack([np.asarray(q), out[..., 3]])
    A = np.pad(o, ((1, 1), (1, 1), (0, 0))); on = A[..., 3] > 0
    A[nd.binary_dilation(on) & ~on] = (32, 18, 20, 255)
    return Image.fromarray(A)
# Hair only. Josiah approved the faces as they come out of shrink(), so nothing inside FACE is ever changed.
FACE = {'josiah': (10,11,31,36), 'paige': (11,11,30,36), 'rachel': (11,9,30,36), 'jackson': (9,9,32,37), 'benji': (10,11,31,36), 'chloe': (10,10,28,36), 'juliet': (12,9,29,34), 'hutch': (8,20,33,36)}
HAIR = {'paige': (72,43,37), 'rachel': (160,112,62), 'chloe': (124,80,50), 'juliet': (122,78,50)}
def tidy(n, im):
    A = np.asarray(im).copy(); H, W = A.shape[:2]; yy, xx = np.mgrid[:H, :W]
    x0, y0, x1, y1 = FACE[n]; face = (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1)
    rgb = A[..., :3].astype(int); on = A[..., 3] > 0; ink = on & (rgb.max(2) < 40)
    if n in HAIR:
        stray = (rgb.max(2) - rgb.min(2) < 42) & (rgb.mean(2) > 58)              # backdrop showing through
        if n == 'paige': stray |= (yy > 30) & (rgb.mean(2) > 84)                 # hoodie between the hair tips
        else: stray |= (yy > 33) & (rgb[..., 0] - rgb[..., 1] > 78)              # sweater between the hair tips
        A[stray & on & ~face] = (*HAIR[n], 255)
    if n == 'jackson': A[37:] = 0; A[33:, :11] = 0                               # his braid is drawn with the body, so it can swing
    on = A[..., 3] > 0; fill = on & ~(ink & ~face)
    fill = fill & ((nd.uniform_filter(fill.astype(float), 3) > .5) | face)
    lab, k = nd.label(fill); fill = lab == 1 + np.argmax(nd.sum(fill, lab, range(1, k + 1)))
    O = np.zeros_like(A); O[fill] = A[fill]; O[nd.binary_dilation(fill) & ~fill] = (32, 18, 20, 255)
    return Image.fromarray(O)
if __name__ == '__main__':
    import json
    out = {}
    for n in IDS:
        im = tidy(n, shrink(n)); im.save(f'art/heads/{n}.png'); pal = []; rows = []
        for r in np.asarray(im): 
            row_ = []
            for q in r:
                h = '%02x%02x%02x' % tuple(q[:3]) if q[3] else ''
                if h and h not in pal: pal.append(h)
                row_.append(chr(65 + pal.index(h)) if h else '.')
            rows.append(''.join(row_))
        assert len(pal) < 27, (n, len(pal)); out[n] = {'pal': pal, 'rows': rows}
    open('src/tv/heads.js', 'w').write('// Made by tools/make_heads.py. Do not edit by hand.\nexport const HEADS = ' + json.dumps(out) + ';\n')
