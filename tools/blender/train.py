# The Bombay suburban local (an 80s Western Railway EMU rake) for the poster, modelled properly (round 29, his ask Dec 30
# "Model the train too"). References and what each detail is based on: docs/references/train.md.
# Run: python3 tools/blender/train.py [--render]  ->  assets/models/train.glb  (+ a four-view sheet with --render)
# nodes: coach_0 (the motor coach: driving cab at -x and the pantograph), coach_1..coach_3 (trailers).
# Painted in solid colours per face like the city set (paint_kit.py): the game draws flat colour, ink lines and the light.
# Local axes per coach: x along the train (the cab end at -x, the end that leads as it crosses right to left),
# y across (the side facing the camera is -y), z up from the rail top.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils import Vector, Matrix
from common import reset, OUT
from paint_kit import *

RENDER = '--render' in sys.argv
reset()
L, Wd, Hc = 20.0, 3.66, 3.75          # coach length, width, roof height above the rail (kept: the game's bridge, wire and spark fit them)
W2 = Wd / 2
Z0, ZB, ZT, RISE = 0.9, 2.05, 3.4, 0.42   # body bottom, the waist (maroon below, yellow above), the cantrail, the roof's rise
YEL, MAR, ROOF, UNDER = H('#F2D36A'), H('#9A2B2E'), H('#B9B6B0'), H('#3A3230')
PIN = H('#C8281E'); FRAME = H('#5A2A22'); STEEL = H('#8E8A84'); DARK = H('#2A2422'); GLASS = H('#3A4A55'); GLASS_HI = H('#6F8A94')
LITW = H('#F2A548'); TUBE = H('#FFD98A'); DOORLIT = H('#E8963A')
SKIN = [H(c) for c in ('#8A5A3A', '#A06A44', '#6E4630', '#B07A50')]
SHIRT = [H(c) for c in ('#F7F0DC', '#3D8BD8', '#E8413C', '#F6C445', '#3FBF7F', '#8E5BD6', '#FF8A2A', '#2EC4C4', '#D4384E', '#E9E2CF')]
PANTS = [H(c) for c in ('#2A2A3A', '#5A4A3A', '#3A4A6A', '#E9E2CF', '#4A4A4A')]
F = lambda x, y, z: Matrix.Translation((x, y, z))
RZ = lambda a: Matrix.Rotation(a, 4, 'Z')

def roof_profile(n=10):
    """the body's cross-section above the cantrail: a tight curve at each edge into a low arch (y, z), near side first"""
    pts = []
    for k in range(n + 1):
        a = math.pi * k / n
        y = -math.cos(a) * W2
        # a flattened arch: the roof is nearly flat in the middle and turns down hard at the edges
        z = ZT + RISE * (math.sin(a) ** 0.55)
        pts.append((y, z))
    return pts

def colour_at(z):
    if z < ZB - 0.03: return MAR
    return YEL

def shell(P, xa, xb):
    """the body sides and roof as one extruded profile between xa and xb"""
    prof = [(-W2, Z0), (-W2, ZB), (-W2, ZT - 0.24), (-W2, ZT - 0.17), (-W2, ZT)] + roof_profile()[1:-1] + [(W2, ZT), (W2, ZT - 0.17), (W2, ZT - 0.24), (W2, ZB), (W2, Z0)]
    for (y0, z0), (y1, z1) in zip(prof[:-1], prof[1:]):
        zm = (z0 + z1) / 2
        if zm > ZT + 0.001: c = ROOF if abs(y0 + y1) / 2 < W2 - 0.25 else mul(ROOF, 0.9)
        elif ZT - 0.24 < zm < ZT - 0.17: c = PIN                     # the thin red line under the roof (his image)
        else: c = colour_at(zm)
        P.poly([Vector((xa, y0, z0)), Vector((xb, y0, z0)), Vector((xb, y1, z1)), Vector((xa, y1, z1))], c)   # outward
    # the floor underside
    P.poly([Vector((xa, W2, Z0)), Vector((xb, W2, Z0)), Vector((xb, -W2, Z0)), Vector((xa, -W2, Z0))], UNDER)

def cab_nose(P, xs):
    """the driving end: the body narrows into rounded corners and the face leans back toward the top, as on the 80s EMUs;
    lofted from plan outlines at a stack of heights, so the corners and the roof dome are one smooth painted surface"""
    levels = [Z0, Z0 + 0.35, ZB - 0.03, ZB + 0.03, ZB + 0.25, ZT - 0.24, ZT - 0.17, ZT]
    prof = roof_profile(8)
    levels += [z for (_, z) in prof[1:5]]
    def half_w(z):
        if z <= ZT: return W2
        # on the roof: the half-width at this height on the arch
        best = W2
        for (y, zz) in prof[:5]:
            if zz <= z + 1e-6: best = -y
        return best
    def rake(z): return -L / 2 + 0.22 * max(0.0, (z - ZB) / (ZT + RISE - ZB)) ** 1.2 + (0.35 * ((z - ZT) / RISE) ** 2 if z > ZT else 0)
    rings = []
    for z in levels:
        w = half_w(z); xf = rake(z); r = min(0.55, w * 0.9)
        ring = [Vector((xs, -w, z))]
        for k in range(7):                                       # the near corner, a quarter circle in plan
            a = math.pi / 2 * k / 6
            ring.append(Vector((xf + r - r * math.sin(a), -(w - r) - r * math.cos(a), z)))
        for k in range(7):                                       # the far corner
            a = math.pi / 2 * k / 6
            ring.append(Vector((xf + r - r * math.cos(a), (w - r) + r * math.sin(a), z)))
        ring.append(Vector((xs, w, z)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        a, b = rings[i], rings[i + 1]; zm = (levels[i] + levels[i + 1]) / 2
        if zm > ZT + 0.001: c = ROOF
        elif ZT - 0.24 < zm < ZT - 0.17: c = PIN
        else: c = colour_at(zm)
        for j in range(len(a) - 1):
            P.poly([b[j], b[j + 1], a[j + 1], a[j]], c)
    top = rings[-1]; P.poly(top[::-1], ROOF)
    P.poly(rings[0], UNDER)
    return rake

def rounded_rect(cx, cz, w, h, r, y, seg=4):
    """a window or door outline with rounded corners, in the plane y = const (as seen from -y)"""
    pts = []
    for (ox, oz, a0) in ((w / 2 - r, h / 2 - r, 0), (-(w / 2 - r), h / 2 - r, 90), (-(w / 2 - r), -(h / 2 - r), 180), (w / 2 - r, -(h / 2 - r), 270)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg)
            pts.append(Vector((cx + ox + r * math.cos(a), y, cz + oz + r * math.sin(a))))
    return pts

def face(P, pts, col, sgn, glow=False):
    """a flat outline (counter-clockwise as seen from -y) facing out of the side sgn (-1 near side, +1 far side)"""
    if sgn < 0: P.poly(pts, col, glow)
    else: P.poly([Vector((p.x, -p.y, p.z)) for p in pts][::-1], col, glow)

def strip(P, x0, x1, z0, z1, y, col, sgn, glow=False):
    face(P, [Vector((x0, y, z0)), Vector((x1, y, z0)), Vector((x1, y, z1)), Vector((x0, y, z1))], col, sgn, glow)

def rivet(P, x, z, y, col, sgn, s=0.035):
    strip(P, x - s / 2, x + s / 2, z - s / 2, z + s / 2, y, col, sgn)

def person(P, M, r, h=1.65, lean=0.0, glow=False, arm_up=None):
    """a commuter, painted flat: trousers, shirt, head, hair; often an arm up to the grab rail or the door pole"""
    T = lambda x, y, z: M @ Matrix.Rotation(lean, 4, 'X') @ Matrix.Translation((x, y, z))
    P.box(T(0, 0, 0), 0.32, 0.22, h * 0.47, {'front': r.choice(PANTS)}, glow)
    sh = r.choice(SHIRT); P.box(T(0, 0, h * 0.47), 0.44, 0.26, h * 0.34, {'front': sh, 'side': mul(sh, 0.85)}, glow)
    sk = r.choice(SKIN); P.box(T(0, 0, h * 0.82), 0.2, 0.21, h * 0.14, {'front': sk, 'side': mul(sk, 0.85)}, glow)
    P.box(T(0, 0.02, h * 0.95), 0.22, 0.23, 0.06, {'front': H('#1A1412')}, glow)
    if arm_up if arm_up is not None else r.random() < 0.5: P.box(T(0.25, 0, h * 0.66), 0.09, 0.1, h * 0.42, {'front': sk}, glow)

def window(P, wx, ww, r, sgn, people=True):
    """an 80s EMU window: a dark rubber-framed opening with rounded corners, louvred shutters let down over the top part
    (his image), the lit carriage behind, faces at the sill, two steel bars across the open part (the anti-theft grill)"""
    fy = -W2 - 0.012; wz0, wh = ZB + 0.18, 1.02; cz = wz0 + wh / 2
    face(P, rounded_rect(wx, cz, ww + 0.16, wh + 0.16, 0.16, fy), FRAME, sgn)
    face(P, rounded_rect(wx, cz, ww, wh, 0.11, fy - 0.006), H('#E8B860'), sgn, True)   # a paler lit pane, so the heads stand out (design R19)
    nl = 3; top = wz0 + wh - 0.07; lh = 0.07                           # the louvres: slats of the shutter let halfway down, lit from behind
    for k in range(nl):
        z = top - k * (lh + 0.03)
        strip(P, wx - ww / 2 + 0.05, wx + ww / 2 - 0.05, z - lh, z, fy - 0.012, H('#E2A24E'), sgn, True)
    strip(P, wx - ww / 2 + 0.04, wx + ww / 2 - 0.04, top - nl * (lh + 0.03) - 0.02, top - nl * (lh + 0.03) + 0.02, fy - 0.014, mul(FRAME, 1.2), sgn)
    if people:
        n = 1 if ww < 0.9 else 2                                        # one or two big head-and-shoulder silhouettes a pane (design R19)
        for k in range(n):
            px = wx - ww / 2 + (k + 0.5) * ww / n + (r.random() - 0.5) * 0.08; sk = r.choice(SKIN); sh = r.choice(SHIRT)
            strip(P, px - 0.3, px + 0.3, wz0, wz0 + 0.26, fy - 0.016, sh, sgn, True)
            strip(P, px - 0.14, px + 0.14, wz0 + 0.26, wz0 + 0.56, fy - 0.017, mul(sk, 0.8), sgn, True)     # a darker face against the lit pane
            strip(P, px - 0.17, px + 0.17, wz0 + 0.5, wz0 + 0.62, fy - 0.018, H('#120C0A'), sgn, True)    # a dark cap of hair
            strip(P, px - 0.17, px - 0.12, wz0 + 0.38, wz0 + 0.56, fy - 0.018, H('#120C0A'), sgn, True)
    for bz in (wz0 + 0.18, wz0 + 0.4):                                  # the bars across the lower, open part
        strip(P, wx - ww / 2, wx + ww / 2, bz - 0.022, bz + 0.022, fy - 0.022, STEEL, sgn)
    strip(P, wx - ww / 2 - 0.12, wx + ww / 2 + 0.12, wz0 + wh + 0.1, wz0 + wh + 0.16, fy - 0.03, mul(YEL, 0.72), sgn)   # the rain gutter over it

def doorway(P, dx, dw, r, sgn, crowd=True):
    """a wide doorway, open as they always are: warm-lit inside, a steel pole in the middle, commuters packed in and
    one or two leaning out holding the pole"""
    fy = -W2 - 0.012; dz0, dh = Z0 + 0.06, ZT - 0.32 - Z0; cz = dz0 + dh / 2
    face(P, rounded_rect(dx, cz, dw + 0.18, dh + 0.12, 0.12, fy), FRAME, sgn)
    face(P, rounded_rect(dx, cz, dw, dh, 0.08, fy - 0.006), DOORLIT, sgn, True)
    strip(P, dx - dw / 2 + 0.05, dx + dw / 2 - 0.05, dz0 + dh - 0.2, dz0 + dh - 0.08, fy - 0.01, TUBE, sgn, True)   # the tube light over the door
    strip(P, dx - dw / 2 - 0.09, dx + dw / 2 + 0.09, dz0 - 0.06, dz0 + 0.02, fy - 0.03, STEEL, sgn)                # the steel threshold
    if crowd:
        # commuters standing packed inside the lit doorway, painted flat against the light like the faces at the windows
        # (his image): trousers or a sari, a shirt, a head with hair, and often an arm up to the pole or the roof rail
        n = r.randrange(3, 5)
        for k in range(n):
            px = dx - dw / 2 + 0.25 + (k + 0.5) * (dw - 0.5) / n + (r.random() - 0.5) * 0.12
            h = 1.5 + r.random() * 0.25; d = fy - 0.016 - k * 0.002
            sk = r.choice(SKIN); sh = r.choice(SHIRT)
            strip(P, px - 0.14, px + 0.14, dz0, dz0 + h * 0.47, d, r.choice(PANTS), sgn, True)
            strip(P, px - 0.2, px + 0.2, dz0 + h * 0.47, dz0 + h * 0.81, d, sh, sgn, True)
            strip(P, px - 0.09, px + 0.09, dz0 + h * 0.81, dz0 + h * 0.95, d, sk, sgn, True)
            strip(P, px - 0.1, px + 0.1, dz0 + h * 0.93, dz0 + h * 0.99, d, H('#1A1412'), sgn, True)
            if r.random() < 0.6: strip(P, px + 0.15, px + 0.22, dz0 + h * 0.7, dz0 + h * 1.12, d - 0.001, sk, sgn, True)
        if sgn < 0:   # one commuter leans out of the doorway, a hand on the pole, half outside the body (design R19)
            px = dx + 0.12; h = 1.7; d = fy - 0.22; sk = r.choice(SKIN); sh = r.choice(SHIRT)
            M = F(px, d, dz0) @ Matrix.Rotation(0.22, 4, 'Y')
            def lean(x0, x1, z0, z1, c):
                P.poly([M @ Vector((x0, 0, z0)), M @ Vector((x1, 0, z0)), M @ Vector((x1, 0, z1)), M @ Vector((x0, 0, z1))], c, True)
            lean(-0.14, 0.14, 0, h * 0.47, r.choice(PANTS)); lean(-0.2, 0.2, h * 0.47, h * 0.81, sh)
            lean(-0.09, 0.09, h * 0.81, h * 0.95, sk); lean(-0.1, 0.1, h * 0.93, h * 0.99, H('#1A1412'))
            lean(-0.24, -0.17, h * 0.62, h * 1.0, sk)
    py = fy - 0.1 if sgn < 0 else -fy + 0.1
    P.cyl(F(dx, py, dz0), 0.03, dh - 0.05, H('#D8D4CC'), 8)
    for sx in (-1, 1): P.cyl(F(dx + sx * (dw / 2 + 0.03), py, dz0 + 0.5), 0.022, 1.2, H('#D8D4CC'), 6)

def bogie(P, bx):
    """a bogie: two wheelsets, a side frame, coil springs, axleboxes, brake blocks"""
    for sy in (-1, 1):
        y = sy * (W2 - 0.62)
        P.box(F(bx, y, 0.42), 2.9, 0.16, 0.32, {'front': DARK, 'top': mul(DARK, 1.3)})                       # side frame
        for wx in (-1.05, 1.05):
            P.cyl(F(bx + wx, y + sy * 0.02, 0.48) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 0.46, 0.1, H('#1E1816'), 16, top=H('#5A524C'))
            P.box(F(bx + wx, y - sy * 0.1, 0.33), 0.34, 0.14, 0.32, {'front': mul(DARK, 1.15)})              # axlebox
            P.box(F(bx + wx * 0.62, y - sy * 0.1, 0.4), 0.12, 0.12, 0.3, {'front': H('#4A3A30')})            # brake block
        for k in (-0.42, 0.42):
            P.cyl(F(bx + k, y - sy * 0.12, 0.74), 0.11, 0.18, H('#4A4442'), 10)                             # coil springs
    P.box(F(bx, 0, 0.62), 0.5, Wd - 1.2, 0.18, {'front': DARK})                                                 # bolster

def underframe(P, r, motor):
    P.box(F(0, 0, 0.7), L - 1.0, Wd - 0.5, 0.2, {'front': UNDER, 'top': UNDER})
    for sy in (-1, 1): P.box(F(0, sy * (W2 - 0.1), 0.72), L - 0.4, 0.12, 0.18, {'front': mul(MAR, 0.65)})      # solebars
    for bx in (-L / 2 + 3.2, L / 2 - 3.2): bogie(P, bx)
    # equipment hung between the bogies: on the motor coach the big traction boxes, on trailers air tanks and battery boxes
    x = -L / 2 + 5.4
    while x < L / 2 - 5.4:
        kind = r.random()
        if motor and kind < 0.6:
            w = 1.2 + r.random() * 1.2; P.box(F(x + w / 2, -W2 + 0.75, 0.2), w, 0.9, 0.5, {'front': H('#4A4844'), 'top': H('#5A5854')})
            for k in range(int(w / 0.3)): P.box(F(x + 0.15 + k * 0.3, -W2 + 0.29, 0.28), 0.05, 0.02, 0.34, {'front': H('#3A3834')})   # grilles
            x += w + 0.25
        elif kind < 0.8:
            P.cyl(F(x + 0.9, -W2 + 0.75, 0.46) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 0.2, 1.8, H('#5A5450'), 12)   # an air reservoir
            x += 2.1
        else:
            P.box(F(x + 0.5, -W2 + 0.7, 0.25), 1.0, 0.8, 0.42, {'front': H('#3A3A3A')}); x += 1.25
    # the end gangway bellows and couplers
    for sx in ((1,) if motor else (-1, 1)): P.box(F(sx * (L / 2 + 0.06), 0, 1.0) @ RZ(math.pi / 2), 1.2, 0.14, 2.2, {'front': H('#2A2A2A')})   # not on the cab face

def pantograph(P, px, top):
    """a diamond pantograph on four post insulators: base frame, lower and upper arms on both sides, the pan head across
    the track with curled horns, and the bus pipe running back along the roof"""
    base = ZT + RISE + 0.05
    for sx in (-0.6, 0.6):
        for sy in (-0.55, 0.55):
            for k in range(3):                                                        # stacked porcelain sheds
                P.cyl(F(px + sx, sy, base + k * 0.07), 0.07 - k * 0.006, 0.05, H('#7A3A2A') if k % 2 else H('#8A4A3A'), 8)
    zf = base + 0.22
    for sy in (-0.55, 0.55): P.box(F(px, sy, zf), 1.5, 0.08, 0.08, {'front': H('#3A3634')})
    for sx in (-0.7, 0.7): P.box(F(px + sx, 0, zf), 0.08, 1.18, 0.08, {'front': H('#3A3634')})
    knee = (zf + top) / 2
    for sy in (-0.42, 0.42):
        for a, b in (((px - 0.7, zf), (px, knee)), ((px + 0.7, zf), (px, knee)), ((px, knee), (px - 0.6, top - 0.06)), ((px, knee), (px + 0.6, top - 0.06))):
            P.tube([Vector((a[0], sy, a[1])), Vector((b[0], sy, b[1]))], 0.03, H('#2A2422'), 6)
        P.cyl(F(px, sy, knee - 0.04), 0.06, 0.08, H('#3A3634'), 8)
    P.tube([Vector((px, -0.42, knee)), Vector((px, 0.42, knee))], 0.025, H('#2A2422'), 6)
    for sx in (-0.6, 0.6): P.tube([Vector((px + sx, -0.42, top - 0.06)), Vector((px + sx, 0.42, top - 0.06))], 0.022, H('#2A2422'), 6)
    # the pan head: two carbon contact strips across the track and curled horns at the ends
    for dx in (-0.12, 0.12): P.box(F(px + dx, 0, top - 0.05), 0.09, 1.55, 0.06, {'front': H('#C9C6C0'), 'top': H('#3A3A3A')})
    for sy in (-1, 1):
        P.tube([Vector((px, sy * 0.78, top - 0.03)), Vector((px, sy * 0.95, top - 0.12)), Vector((px, sy * 1.0, top - 0.25))], 0.025, H('#C9C6C0'), 6)
    P.tube([Vector((px + 0.8, 0.0, base + 0.05)), Vector((px + 3.5, 0.0, base + 0.05))], 0.05, H('#6A6660'), 8)   # bus pipe

def coach(name, idx, cab=False):
    P = Painter(name); r = random.Random(100 + idx)
    xs = -L / 2 + 1.7 if cab else -L / 2
    shell(P, xs, L / 2)
    if cab: rake = cab_nose(P, xs)
    else:
        for sx in (-1, 1):                                       # the plain ends
            ring = [Vector((sx * L / 2, -W2, Z0))] + [Vector((sx * L / 2, y, z)) for (y, z) in [(-W2, ZT)] + roof_profile()[1:-1] + [(W2, ZT)]] + [Vector((sx * L / 2, W2, Z0))]
            P.poly(ring if sx > 0 else ring[::-1], mul(YEL, 0.85))
    underframe(P, r, cab)
    # both sides carry the same openings (the near one with the crowd; the far one is seen only on the render sheet)
    doors = [-L / 2 + 5.0, 1.6, L / 2 - 2.6] if cab else [-L / 2 + 2.6, 0.0, L / 2 - 2.6]
    dw = 1.35
    for sgn in (-1, 1):
        rr = random.Random(200 + idx * 7 + (sgn > 0))
        for dx in doors: doorway(P, dx, dw, rr, sgn, crowd=True)
        g = sorted(doors)
        spans = [(-L / 2 + 0.55, g[0] - dw / 2 - 0.35), (g[0] + dw / 2 + 0.35, g[1] - dw / 2 - 0.35), (g[1] + dw / 2 + 0.35, g[2] - dw / 2 - 0.35), (g[2] + dw / 2 + 0.35, L / 2 - 0.55)]
        if cab: spans[0] = (-L / 2 + 2.75, g[0] - dw / 2 - 0.35)
        seams = []
        for a, b in spans:
            if b - a < 0.8: continue
            nwin = max(1, round((b - a) / 1.0))                      # narrower panes, wider piers: 8-9 windows across the view (design R19)
            for i in range(nwin):
                wx = a + (i + 0.5) * (b - a) / nwin; ww = (b - a) / nwin - 0.42
                window(P, wx, ww, rr, sgn, people=rr.random() < 0.92)
                if i: seams.append(a + i * (b - a) / nwin)
        fy = -W2 - 0.004
        # panel seams between windows, and rows of rivets along the waist, the cantrail, the solebar and every seam
        for sx in seams: strip(P, sx - 0.012, sx + 0.012, Z0 + 0.05, ZT - 0.26, fy, mul(YEL, 0.8), sgn)
        x = -L / 2 + (2.0 if cab else 0.25)
        while x < L / 2 - 0.2:
            if not any(abs(x - d) < dw / 2 + 0.14 for d in doors):
                rivet(P, x, ZB - 0.1, fy - 0.004, mul(MAR, 0.7), sgn)
                rivet(P, x, Z0 + 0.09, fy - 0.004, mul(MAR, 0.7), sgn)
                rivet(P, x, ZT - 0.3, fy - 0.004, mul(YEL, 0.72), sgn)
            x += 0.26
        for sx in seams:
            z = ZB + 0.05
            while z < ZT - 0.32: rivet(P, sx + 0.07, z, fy - 0.004, mul(YEL, 0.72), sgn); z += 0.22
        strip(P, -L / 2 + (1.9 if cab else 0.1), L / 2 - 0.1, ZB - 0.04, ZB + 0.02, fy - 0.006, mul(MAR, 0.78), sgn)   # the line between the colours
    # roof: torpedo ventilators in two staggered rows, a conduit along the near side, rain strips
    for k in range(-8, 9):
        vx = k * 1.12
        if cab and -3.2 < vx < 1.8: continue
        y = -0.55 if k % 2 else 0.55
        P.box(F(vx, y, ZT + RISE - 0.06), 0.75, 0.36, 0.2, {'front': mul(ROOF, 0.82), 'top': mul(ROOF, 1.06), 'side': mul(ROOF, 0.74)})
        P.cyl(F(vx - 0.375, y, ZT + RISE + 0.04) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 0.1, 0.75, mul(ROOF, 0.9), 8)
    P.tube([Vector((-L / 2 + (2.2 if cab else 0.3), -1.25, ZT + 0.33)), Vector((L / 2 - 0.3, -1.25, ZT + 0.33))], 0.035, H('#6A6660'), 6)
    for sgn in (-1, 1): P.box(F(0, sgn * (W2 - 0.03), ZT + 0.02), L - 0.2, 0.05, 0.04, {'front': mul(ROOF, 0.7)})   # rain strips
    if cab:
        # the cab face: two raked windscreens with a pillar between, wipers, the headlamp housing above them, the route
        # number box, two marker lamps low down, the coupler and a pilot plate; a cab door with a drop window on each side
        def fx(z, inset=0.0): return rake(z) - 0.012 - inset
        def front_quad(y0, y1, z0, z1, col, glow=False, inset=0.0):
            P.poly([Vector((fx(z0, inset), y0, z0)), Vector((fx(z0, inset), y1, z0)), Vector((fx(z1, inset), y1, z1)), Vector((fx(z1, inset), y0, z1))][::-1], col, glow)
        for sy in (-1, 1):
            y0, y1 = sorted((sy * 0.1, sy * 1.15))
            front_quad(y0 - 0.05, y1 + 0.05, ZB + 0.22, ZT - 0.33, FRAME)
            front_quad(y0, y1, ZB + 0.28, ZT - 0.39, GLASS, inset=0.006)
            front_quad(y0 + 0.08, y1 - 0.35, ZT - 0.62, ZT - 0.45, GLASS_HI, inset=0.01)              # a sky reflection
            P.tube([Vector((fx(ZB + 0.3) - 0.02, sy * 0.62, ZB + 0.3)), Vector((fx(ZB + 0.8) - 0.02, sy * 0.35, ZB + 0.8))], 0.015, DARK, 4)   # wiper
        front_quad(-0.1, 0.1, ZB + 0.22, ZT - 0.33, mul(YEL, 0.85), inset=0.004)                       # the centre pillar
        front_quad(-0.5, 0.5, ZT - 0.24, ZT - 0.02, H('#1A1412'))                                       # route board
        for k, cc in enumerate(('#F6C445', '#F6C445', '#F6C445')): front_quad(-0.4 + k * 0.28, -0.2 + k * 0.28, ZT - 0.2, ZT - 0.06, H(cc), True, 0.006)
        hz = ZT + 0.14
        P.cyl(F(fx(hz) + 0.02, 0, hz) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), 0.2, 0.14, mul(MAR, 0.8), 14)              # headlamp housing
        P.cyl(F(fx(hz) - 0.12, 0, hz) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), 0.15, 0.02, H('#FFF0C0'), 14, glow=True)
        for sy in (-1, 1):
            P.cyl(F(fx(Z0 + 0.4) - 0.02, sy * 1.25, Z0 + 0.4) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), 0.1, 0.08, H('#FFE7A0'), 12, glow=True)   # marker lamps
            P.cyl(F(fx(Z0 + 0.4) - 0.02, sy * 0.9, Z0 + 0.4) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), 0.08, 0.08, H('#C8281E'), 12)               # tail lamps
        P.box(F(-L / 2 - 0.28, 0, 0.55) @ RZ(math.pi / 2), 0.5, 0.56, 0.32, {'front': DARK})              # the centre coupler
        P.box(F(-L / 2 - 0.12, 0, 0.12) @ RZ(math.pi / 2), Wd - 0.6, 0.12, 0.5, {'front': mul(DARK, 1.2)})   # pilot plate
        for sy in (-0.7, 0.7): P.tube([Vector((-L / 2 - 0.05, sy, 0.75)), Vector((-L / 2 - 0.35, sy, 0.5))], 0.04, H('#1A1A1A'), 6)   # brake hoses
        P.cyl(F(-L / 2 + 0.9, 0.4, ZT + RISE - 0.02), 0.06, 0.2, H('#5A5450'), 8)                          # horns
        P.cyl(F(-L / 2 + 0.9, 0.4, ZT + RISE + 0.18) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), 0.08, 0.35, H('#5A5450'), 8)
        for sgn in (-1, 1):
            fy = -W2 - 0.012
            face(P, rounded_rect(-L / 2 + 2.15, Z0 + 1.25, 0.72, 2.2, 0.06, fy), FRAME, sgn)
            face(P, rounded_rect(-L / 2 + 2.15, Z0 + 1.25, 0.64, 2.12, 0.05, fy - 0.004), mul(YEL, 0.9) if True else YEL, sgn)
            face(P, rounded_rect(-L / 2 + 2.15, ZB + 0.6, 0.5, 0.62, 0.06, fy - 0.008), GLASS, sgn)
            strip(P, -L / 2 + 1.88, -L / 2 + 1.9, Z0 + 0.6, Z0 + 1.9, fy - 0.03, H('#D8D4CC'), sgn)
        # the pantograph, reaching up to the wire (the game scales the rake x1.3 and the wire hangs 6.35 m above the rail)
        pantograph(P, -1.5, 6.35 / 1.25)
        P.box(F(-1.5, 0, ZT + RISE - 0.02), 2.4, 1.8, 0.06, {'front': mul(ROOF, 0.8)})                       # the raised roof plate under it
    return P.build()

coaches = [coach('coach_0', 0, cab=True)] + [coach(f'coach_{i}', i) for i in range(1, 4)]
for i, c in enumerate(coaches): c.location = (i * (L + 0.35), 0, 0)    # thin gaps between coaches
bpy.ops.object.select_all(action='DESELECT')
for c in coaches: c.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'train.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                          export_vertex_color='ACTIVE', export_normals=False, export_texcoords=False, export_materials='EXPORT')
print('wrote train.glb', os.path.getsize(os.path.join(OUT, 'train.glb')), 'bytes', sum(len(c.data.vertices) for c in coaches), 'verts')

if RENDER:
    # a four-view sheet like the Ambassador's: lit with real light, the painted colours as the surface colour, lamps glowing
    m = bpy.data.materials['paint']; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'Col'
    g = nt.nodes.new('ShaderNodeGamma'); g.inputs['Gamma'].default_value = 2.2
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = 0.6
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Strength'].default_value = 2.0
    mx = nt.nodes.new('ShaderNodeMixShader'); lt = nt.nodes.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = 0.75
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(a.outputs['Color'], g.inputs['Color']); nt.links.new(g.outputs['Color'], b.inputs['Base Color']); nt.links.new(g.outputs['Color'], e.inputs['Color'])
    nt.links.new(a.outputs['Alpha'], lt.inputs[0]); nt.links.new(lt.outputs['Value'], mx.inputs['Fac'])
    nt.links.new(b.outputs['BSDF'], mx.inputs[1]); nt.links.new(e.outputs['Emission'], mx.inputs[2]); nt.links.new(mx.outputs['Shader'], o.inputs['Surface'])
    from common import mat
    scn = bpy.context.scene; scn.render.engine = 'CYCLES'; scn.cycles.samples = 24; scn.cycles.device = 'CPU'
    scn.render.resolution_x, scn.render.resolution_y = 1100, 620
    try: scn.view_settings.view_transform = 'Standard'
    except Exception: pass
    w = bpy.data.worlds.new('w'); scn.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.70, 0.74, 0.82, 1); bg.inputs[1].default_value = 0.8
    for c in coaches[2:]: c.hide_render = True                          # the sheet shows the motor coach and one trailer
    bpy.ops.mesh.primitive_plane_add(size=200, location=(10, 0, 0)); fl = bpy.context.active_object; fl.data.materials.append(mat('floor', (0.5, 0.48, 0.46), 0.85))
    for k in (-1, 1): bpy.ops.mesh.primitive_cube_add(size=1, location=(10, k * 0.72, 0.08)); rl = bpy.context.active_object; rl.scale = (60, 0.07, 0.16); rl.data.materials.append(mat('rail', (0.45, 0.43, 0.42), 0.4, 0.8))
    bpy.ops.object.light_add(type='SUN'); sun = bpy.context.active_object; sun.data.energy = 3.2; sun.rotation_euler = (math.radians(48), 0, math.radians(200)); sun.data.angle = math.radians(6)
    bpy.ops.object.camera_add(); cam = bpy.context.active_object; scn.camera = cam; cam.data.lens = 50
    outdir = '/mnt/project-files/chingari-shots/train'; os.makedirs(outdir, exist_ok=True)
    tag = os.environ.get('TAG', 'v2')
    views = [('front34', (-16.0, -13.0, 4.5), (-4.0, 0, 2.2)), ('side', (0.5, -30.0, 2.6), (0.5, 0, 2.2)), ('cab', (-17.5, -2.5, 3.2), (-10, 0, 2.4)), ('roof', (-6.0, -9.0, 9.5), (-1.5, 0, 3.8))]
    only = os.environ.get('VIEWS')
    for name, loc, look in views:
        if only and name not in only.split(','): continue
        cam.location = loc; d = Vector(look) - Vector(loc); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        scn.render.filepath = os.path.join(outdir, f'{tag}-{name}.png'); bpy.ops.render.render(write_still=True)
        print('rendered', scn.render.filepath)
