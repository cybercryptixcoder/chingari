# The Hindustan Ambassador (Mark II/III, the Bombay taxi and family car of the 1960s-90s), modelled in Blender from code.
# Run: python3 tools/blender/ambassador.py [--render]  ->  assets/models/ambassador.glb  (+ turntable PNGs with --render)
# References and measurements: docs/references/ambassador.md (photos are studied, never used in the game).
#
# How the body is built:
#  - The lower body (the "tub") is one smooth surface. Seen from above, every height of the car is a rounded rectangle;
#    going up the side, that rectangle is shrunk inward so the flank rolls over its shoulder into the bonnet, the cowl and
#    the boot. Because the plan is a rounded rectangle, the nose and tail come out as broad flat faces, like the real car.
#    The heights (sill, shoulder, bonnet dome, wing crowns, the lower nose over the grille, the boot) are functions of
#    where you are on the car.
#  - The glasshouse is a second surface on top: tall flat sides leaning in, a crowned roof, a raked windscreen and a
#    curved rear window.
#  - Both are given real thickness, then wheel arches, door and bonnet shut lines and the window openings are cut with
#    exact booleans, so every edge is clean and every gap is a real dark gap.
#  - Chrome beads frame the windows; the glass sits set back inside the openings.
#  - Every part keeps its own material slot (paint, chrome, glass, rubber, tyre, steel, lens, tail, amber, interior,
#    dash, plate, dark), so the game can restyle the car without touching the shapes.
#
# Axes: Blender x = across (+x is the right side; the driver sits right), y = along (+y is the front), z = up. glTF export
# turns this so the front faces -z, as the game's cars do. Lengths in metres.
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from common import *
from mathutils.bvhtree import BVHTree

RENDER = '--render' in sys.argv
# mesh density: 'hi' for stills, 'game' (default) for the browser
Q = dict(flank=7, top=6, ns=360, ncy=240, ncv=90, tube=3) if '--hi' in sys.argv else dict(flank=3, top=2, ns=150, ncy=100, ncv=36, tube=2)
# ---------------- the real car's numbers ----------------
L_OVERALL = 4.33; HALF = L_OVERALL / 2
YF, YR = HALF - 0.74, HALF - 0.74 - 2.47        # axles: 0.74 m front overhang, 2.47 m wheelbase
WHEEL_R = 0.34; TRACK_HALF = 0.675; TYRE_W = 0.155
W = 0.83                                        # half width of the body
LF, LR = 2.045, 2.05                            # body nose and tail (bumpers stand proud of these)
RCF, RCR = 0.30, 0.36                           # plan corner radii, nose and tail
Z_BELT = 1.04
ARCH_F, ARCH_R = (YF, 0.345, 0.392), (YR, 0.34, 0.388)   # (y, z of centre, radius)

clamp = lambda x, a, b: max(a, min(b, x))
def smooth(a, b, x):
    if a == b: return 1.0 if x >= b else 0.0
    t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
lerp = lambda a, b, t: a + (b - a) * t
def smin(a, b, k):  # smooth minimum, softens the corner where two height functions meet
    h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h)

reset()
M = {
    'paint': mat('paint', (0.90, 0.88, 0.80), 0.28), 'chrome': mat('chrome', (0.95, 0.95, 0.96), 0.06, 1.0),
    'glass': mat('glass', (0.05, 0.07, 0.08), 0.02), 'rubber': mat('rubber', (0.03, 0.03, 0.03), 0.7),
    'tyre': mat('tyre', (0.045, 0.045, 0.045), 0.88), 'steel': mat('steel', (0.55, 0.55, 0.54), 0.35, 0.8),
    'lens': mat('lens', (0.96, 0.95, 0.90), 0.04), 'tail': mat('tail', (0.60, 0.04, 0.03), 0.12),
    'amber': mat('amber', (0.92, 0.52, 0.10), 0.15), 'interior': mat('interior', (0.38, 0.12, 0.10), 0.85),
    'dash': mat('dash', (0.20, 0.19, 0.18), 0.6), 'plate': mat('plate', (0.07, 0.07, 0.07), 0.5),
    'dark': mat('dark', (0.015, 0.015, 0.015), 0.9),
}

# =====================================================================================================================
# 1. The tub
# =====================================================================================================================
def plan_point(s, d):
    """a point on the plan outline (right half), shrunk inward by d. s runs 0..1 from the nose centre round the front
    corner, down the side, round the rear corner, to the tail centre. Segment boundaries are fixed fractions so the
    same s lines up across every shrink."""
    w, lf, lr = W - d, LF - d, LR - d
    rf, rr = max(RCF - d, 1e-4), max(RCR - d, 1e-4)
    segs = [W - RCF, RCF * math.pi / 2, (LF - RCF) + (LR - RCR), RCR * math.pi / 2, W - RCR]
    tot = sum(segs); acc = 0
    for k, sl in enumerate(segs):
        if s <= (acc + sl) / tot or k == 4:
            f = clamp((s * tot - acc) / sl, 0, 1); break
        acc += sl
    if k == 0: return Vector((f * (w - rf), lf))
    if k == 1:
        a = math.pi / 2 * (1 - f); c = Vector((w - rf, lf - rf)); return c + Vector((math.cos(a), math.sin(a))) * rf
    if k == 2: return Vector((w, lerp(lf - rf, -(lr - rr), f)))
    if k == 3:
        a = -math.pi / 2 * f; c = Vector((w - rr, -(lr - rr))); return c + Vector((math.cos(a), math.sin(a))) * rr
    return Vector(((1 - f) * (w - rr), -lr))

def z_sill(y):      # bottom edge of the body: tucked higher at the ends, behind the bumpers
    return 0.30 + 0.09 * smooth(1.55, 1.95, y) + 0.12 * smooth(-1.5, -1.95, y)
def z_shoulder(x, y):
    """the height where the flank turns over into the top. Along the sides it is the belt; it drops a little along the
    front wings and boot; across the nose it falls to the grille top, rising again at the headlamps; the tail is low."""
    ax = abs(x)
    side = Z_BELT - 0.045 * smooth(0.95, 1.85, y) - 0.06 * smooth(-1.3, -1.95, y)
    front = lerp(0.865, 0.985, smooth(0.40, 0.60, ax))
    rear = lerp(0.885, 0.955, smooth(0.42, 0.66, ax))
    wf = smooth(LF - 0.45, LF - 0.02, y) * (1 - smooth(0.70, 0.80, ax))
    wr = smooth(-(LR - 0.45), -(LR - 0.02), y) * (1 - smooth(0.70, 0.80, ax))
    return lerp(lerp(side, front, wf), rear, wr)
def z_deck(x, y):
    """the top surface: the cowl under the windscreen, a domed bonnet sitting below the crowns of the front wings
    with a soft ridge down its middle, and a long boot that falls gently to the tail"""
    ax = abs(x); z = Z_BELT + 0.005
    hood = smooth(0.95, 1.15, y)
    zc = Z_BELT + 0.008 - 0.055 * smooth(1.0, 2.0, y)
    bon = zc - 0.035 * (min(ax, 0.52) / 0.52) ** 2 + 0.006 * math.exp(-(x / 0.05) ** 2)
    wing = zc + 0.005 * math.exp(-((ax - 0.68) / 0.08) ** 2)
    hz = lerp(bon, wing, smooth(0.50, 0.62, ax))
    z = lerp(z, hz, hood)
    boot = smooth(-1.15, -1.35, y)
    bz = Z_BELT + 0.012 - 0.075 * smooth(-1.3, -2.0, y) - 0.025 * (min(ax, 0.6) / 0.6) ** 2
    return lerp(z, bz, boot)

# the section, from the underside lip up the flank, over the shoulder and in to the centre line:
# (inward offset d, height fraction between sill and shoulder) for the flank, then (d, blend toward the deck) for the top
FLANK = [(0.11, 0.0), (0.05, 0.025), (0.018, 0.08), (0.004, 0.2), (0.0, 0.42), (0.0, 0.62), (0.004, 0.80), (0.002, 0.86),
         (0.009, 0.90), (0.024, 0.955), (0.045, 0.985), (0.07, 1.0)]
TOP = [(0.10, 0.25), (0.14, 0.55), (0.20, 0.82), (0.28, 0.96), (0.38, 1.0), (0.52, 1.0), (0.68, 1.0), (W - 1e-3, 1.0)]
def catmull(pts, n):
    """resample a polyline of (d, t) knots smoothly (Catmull-Rom)"""
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(P[-2]); return out
FL = catmull(FLANK, Q['flank']); TP = catmull([FLANK[-1]] + TOP, Q['top'])[1:]

def tub_point(s, i):
    if i < len(FL):
        d, t = FL[i]; d = max(d, 0.0)
        p = plan_point(s, d); z0 = z_sill(p.y); z1 = z_shoulder(p.x, p.y)
        z = lerp(z0, z1, t)
    else:
        d, b = TP[i - len(FL)]
        p = plan_point(s, min(d, W - 1e-3)); z1 = z_shoulder(p.x, p.y)
        z = lerp(z1, z_deck(p.x, p.y), clamp(b, 0, 1))
    x, y = p.x, p.y
    # the nose narrows a touch, and the grille sits set back between the wings
    x *= 1 - 0.022 * smooth(1.3, 2.0, y) - 0.018 * smooth(-1.4, -2.0, y)
    g = smooth(LF - 0.25, LF - 0.03, y) * (1 - smooth(0.46, 0.56, abs(x))) * smooth(0.47, 0.52, z) * (1 - smooth(0.82, 0.86, z))
    y -= 0.035 * g
    return Vector((x, y, z))

NS = Q['ns']; S = [k / NS for k in range(NS + 1)]
NV = len(FL) + len(TP)
def grid_mesh(name, fn, nu, nv, material, flip=False):
    bm = bmesh.new(); V = [[bm.verts.new(fn(u, v)) for v in range(nv)] for u in range(nu)]
    for i in range(nu - 1):
        for j in range(nv - 1):
            q = (V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j])
            try: bm.faces.new(q[::-1] if flip else q)
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return obj_from_bm(name, bm, material)
tub = grid_mesh('tub', lambda u, v: tub_point(S[u], v), NS + 1, NV, M['paint'])
tub.data.materials.append(M['dark'])

def mirror_solidify(ob, thick, mat_offset=1):
    mm = ob.modifiers.new('mirror', 'MIRROR'); mm.use_axis = (True, False, False); mm.use_clip = True; mm.use_mirror_merge = True; mm.merge_threshold = 1e-4
    so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = thick; so.offset = -1; so.material_offset = mat_offset; so.use_even_offset = True
    apply_all(ob)
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
mirror_solidify(tub, 0.018)

def prism(name, outline, axis, a0, a1, material):
    """a closed prism: a 2D outline extruded along an axis ('x' outline in (y,z); 'y' outline in (x,z); 'z' in (x,y))"""
    bm = bmesh.new(); n = len(outline)
    def P(u, v, a):
        if axis == 'x': return (a, u, v)
        if axis == 'y': return (u, a, v)
        return (u, v, a)
    A = [bm.verts.new(P(u, v, a0)) for u, v in outline]; B_ = [bm.verts.new(P(u, v, a1)) for u, v in outline]
    for k in range(n):
        bm.faces.new((A[k], A[(k + 1) % n], B_[(k + 1) % n], B_[k]))
    bm.faces.new(A[::-1]); bm.faces.new(B_)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm, material)
def circle(cx, cy, r, n=72):
    return [(cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
def ribbon_path(pts, width):
    """a closed outline of a thin strip of given width along an open 2D polyline (for shut-line cutters)"""
    L_, R_ = [], []
    for k, p in enumerate(pts):
        a = Vector(pts[max(k - 1, 0)]); b = Vector(pts[min(k + 1, len(pts) - 1)]); t = (b - a).normalized(); nrm = Vector((-t.y, t.x))
        L_.append(tuple(Vector(p) + nrm * width / 2)); R_.append(tuple(Vector(p) - nrm * width / 2))
    return L_ + R_[::-1]
def bool_apply(target, cutters, op='DIFFERENCE'):
    for c in cutters:
        before = target.data.copy(); n0 = len(target.data.vertices)
        m = target.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.object = c; m.solver = 'MANIFOLD'
        apply_all(target)
        if len(target.data.vertices) < n0 * 0.3:      # the manifold solver refused (an open mesh): fall back to the exact one
            target.data = before; m = target.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.object = c; m.solver = 'EXACT'
            m.use_hole_tolerant = True; apply_all(target)
        if os.environ.get('DBG'): print('BOOL', c.name, op, len(target.data.vertices))
    for c in cutters: bpy.data.objects.remove(c)

# wheel arches, and the shut lines of the doors, bonnet and boot
cut = []
for (ay, az, ar) in (ARCH_F, ARCH_R):
    cut.append(prism('arch', circle(ay, az, ar), 'x', -1.2, 1.2, M['dark']))
GAP = 0.0045
door_front = [(0.925, 0.25), (0.925, 0.92), (0.95, 1.01), (0.98, 1.07)]                   # front door, front edge (curves into the A pillar)
b_seam = [(0.0, 0.25), (0.0, 1.07)]                                                         # B pillar
ry, rz, rr_ = ARCH_R; rr2 = rr_ + 0.045
rear_edge = [(-1.0, 1.07), (-1.0, 0.86)]
aA = math.atan2(0.86 - rz, -1.0 - ry); aB = math.atan2(0.27 - rz, math.sqrt(max(rr2 ** 2 - (0.27 - rz) ** 2, 0)))
for k in range(1, 25):       # the rear door's lower rear corner wraps over the rear wheel arch
    a = lerp(aA, aB, k / 24) if aA > aB else lerp(aA, aB - 2 * math.pi, k / 24)
    rear_edge.append((ry + rr2 * math.cos(a), rz + rr2 * math.sin(a)))
for path in (door_front, b_seam, rear_edge):
    cut.append(prism('seam', ribbon_path(path, GAP), 'x', 0.62, 1.2, M['dark']))
    cut.append(prism('seam', ribbon_path(path, GAP), 'x', -1.2, -0.62, M['dark']))
# bonnet: across the cowl, then along the valleys beside the wings to the nose; boot lid: across, down the sides, across
def u_path(x, y_open, y_close, n=8, r=0.03):
    """a U-shaped run: down one side from the open end, across with rounded corners, back up the other side"""
    sgn = 1 if y_open > y_close else -1; pts = [(-x, y_open)]
    for k in range(n + 1):
        a = math.pi + k / n * math.pi / 2; pts.append((-x + r + r * math.cos(a), y_close + sgn * (r + r * math.sin(a)) * 1))
    for k in range(n + 1):
        a = 1.5 * math.pi + k / n * math.pi / 2; pts.append((x - r + r * math.cos(a), y_close + sgn * (r + r * math.sin(a))))
    pts.append((x, y_open)); return pts
cut.append(prism('bonnet_lines', ribbon_path(u_path(0.53, 2.3, 1.0), GAP), 'z', 0.84, 1.3, M['dark']))
cut.append(prism('boot_lines', ribbon_path(u_path(0.56, -2.4, -1.33), GAP), 'z', 0.55, 1.3, M['dark']))
cut.append(prism('boot_bottom', ribbon_path([(-0.562, 0.565), (0.562, 0.565)], GAP), 'y', -2.4, -1.7, M['dark']))
bool_apply(tub, cut)

# =====================================================================================================================
# 2. The glasshouse
# =====================================================================================================================
CY0, CY1 = -1.27, 1.0; WS_SLOPE = 1.12            # rear window foot and windscreen foot
def z_roof(y): return 1.592 - 0.085 * ((y + 0.12) / 0.85) ** 2
def z_top(y):
    ws = Z_BELT + (CY1 - y) * WS_SLOPE                  # windscreen, raked about 45 degrees
    t = clamp((y - CY0) / 0.46, 0, 1); rw = Z_BELT + 0.52 * (1 - (1 - t) ** 2.1)   # rear window, curving into the roof
    return max(Z_BELT, smin(smin(z_roof(y), ws, 0.11), rw, 0.09))
def cabin_point(y, v):
    """v runs 0..1 from the right belt, up the side, over the roof to the centre line"""
    H = z_top(y) - Z_BELT; f = clamp(H / 0.5, 0, 1)
    wb = 0.765 - 0.03 * smooth(-0.5, -1.27, y) - 0.01 * smooth(0.6, 1.0, y)
    lean = 0.15 * f; r = max(0.02, 0.14 * f); wr = wb - lean
    side = math.hypot(H - r, lean) if H > r else 0.0; arc = math.pi / 2 * r; top = max(0.0, wr - r); tot = side + arc + top
    sv = v * tot
    if sv <= side and side > 0: k = sv / side; x = wb - lean * k; z = Z_BELT + (H - r) * k
    elif sv <= side + arc: a = (sv - side) / r; x = wr - r + r * math.cos(a); z = Z_BELT + H - r + r * math.sin(a)
    else: x = max(0.0, top - (sv - side - arc)); z = Z_BELT + H
    z += 0.022 * f * (1 - (x / max(wr, 1e-3)) ** 2) * smooth(0.6, 1.0, (z - Z_BELT) / max(H, 1e-3))   # roof crown
    return Vector((x, y, z - 0.004))
NCY = Q['ncy']; CYS = [lerp(CY0, CY1, k / NCY) for k in range(NCY + 1)]; NCV = Q['ncv']
cab = grid_mesh('cabin', lambda u, v: cabin_point(CYS[u], v / (NCV - 1)), NCY + 1, NCV, M['paint'], flip=True)
cab.data.materials.append(M['dark'])
cab_surface = cab.copy(); cab_surface.data = cab.data.copy(); bpy.context.collection.objects.link(cab_surface)  # kept for the glass
mirror_solidify(cab, 0.03)

# ---- window outlines, filleted polygons ----
def fillet(poly, radii, seg=10):
    out = []; n = len(poly)
    for k in range(n):
        V = Vector(poly[k]); A = Vector(poly[k - 1]); Bv = Vector(poly[(k + 1) % n]); r = radii[k]
        if r <= 0: out.append(tuple(V)); continue
        u = (A - V).normalized(); w = (Bv - V).normalized(); ang = math.acos(clamp(u.dot(w), -1, 1))
        if ang < 1e-3 or ang > math.pi - 1e-3: out.append(tuple(V)); continue
        dd = min(r / math.tan(ang / 2), (A - V).length * 0.49, (Bv - V).length * 0.49); r = dd * math.tan(ang / 2)
        T1, T2 = V + u * dd, V + w * dd; bis = (u + w).normalized(); C = V + bis * (r / math.sin(ang / 2))
        a1 = math.atan2(T1.y - C.y, T1.x - C.x); a2 = math.atan2(T2.y - C.y, T2.x - C.x)
        da = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
        for i in range(seg + 1):
            a = a1 + da * i / seg; out.append((C.x + r * math.cos(a), C.y + r * math.sin(a)))
    return out
ZWB = Z_BELT + 0.028
def side_top(y): return z_top(y) - 0.115           # the window head sits under the drip rail
def a_line(z): return CY1 - 0.10 - (z - Z_BELT) / WS_SLOPE   # the front door window's leading edge, parallel to the A pillar
def c_line(z): return CY0 + 0.16 + (z - Z_BELT) * 0.75     # the rear door window's trailing edge, parallel to the C pillar
def top_run(y0, y1, n=12): return [(lerp(y0, y1, k / n), side_top(lerp(y0, y1, k / n))) for k in range(n + 1)]
yA = a_line(side_top(0.6))
for _ in range(6): yA = a_line(side_top(yA))
fpoly = [(0.04, ZWB), (a_line(ZWB), ZWB)] + top_run(yA, 0.04)
front_win = fillet(fpoly, [0.025, 0.02, 0.06] + [0] * (len(fpoly) - 4) + [0.05])
yC = c_line(side_top(-0.9))
for _ in range(6): yC = c_line(side_top(yC))
rpoly = [(c_line(ZWB), ZWB), (-0.04, ZWB)] + top_run(-0.04, yC)
rear_win = fillet(rpoly, [0.03, 0.025, 0.05] + [0] * (len(rpoly) - 4) + [0.16])
ws_out = fillet([(-0.60, ZWB + 0.01), (0.60, ZWB + 0.01), (0.575, z_top(0.60) - 0.06), (-0.575, z_top(0.60) - 0.06)], [0.05, 0.05, 0.09, 0.09])
rw_out = fillet([(-0.53, ZWB + 0.022), (0.53, ZWB + 0.022), (0.46, 1.44), (-0.46, 1.44)], [0.06, 0.06, 0.13, 0.13])
WIN = []
for sx in (-1, 1):
    for nm, o in (('front_win', front_win), ('rear_win', rear_win)):
        WIN.append((nm, 'x', o, (0.45, 1.2) if sx > 0 else (-1.2, -0.45)))
WIN.append(('windscreen', 'y', ws_out, (0.45, 1.25))); WIN.append(('rear_window', 'y', rw_out, (-1.5, -0.78)))
bool_apply(cab, [prism(n, o, ax, a, b, M['paint']) for n, ax, o, (a, b) in WIN])

# glass: the glasshouse surface pulled 13 mm inward, given 5 mm thickness, and clipped to each opening
glass_objs = []
for n, ax, o, (a, b) in WIN:
    g = cab_surface.copy(); g.data = cab_surface.data.copy(); bpy.context.collection.objects.link(g)
    g.data.materials.clear(); g.data.materials.append(M['glass'])
    mm = g.modifiers.new('mirror', 'MIRROR'); mm.use_axis = (True, False, False); mm.use_mirror_merge = True
    so = g.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.005; so.offset = -1
    disp = g.modifiers.new('in', 'DISPLACE'); disp.strength = -0.013; disp.mid_level = 0
    apply_all(g)
    bool_apply(g, [prism('clip', o, ax, a, b, M['glass'])], 'INTERSECT'); glass_objs.append(g)
bpy.data.objects.remove(cab_surface)

# =====================================================================================================================
# 3. Details found on the surfaces by ray casting
# =====================================================================================================================
dg = bpy.context.evaluated_depsgraph_get()
bvh_t = BVHTree.FromObject(tub, dg); bvh_c = BVHTree.FromObject(cab, dg)
def hit(bvh, o, d, far=6.0):
    for jit in ((0, 0, 0), (0.0013, 0, 0.0007), (-0.0011, 0.0004, -0.0009)):
        r = bvh.ray_cast(Vector(o) + Vector(jit), Vector(d).normalized(), far)
        if r[0] is not None: return r[0], r[1]
    return None, None
def to_mesh(ob):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.convert(target='MESH'); return ob
def tube(name, pts, r, material, cyclic=False, res=None):
    res = Q['tube'] if res is None else res
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_cyclic_u = cyclic
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob); cu.materials.append(material)
    return to_mesh(ob)
parts = []
# chrome beads round every window, sitting on the outer skin
for n, ax, o, _ in WIN:
    sgns = (1, -1) if ax == 'x' else (1,)
    for sgn in sgns:
        if ax == 'x' and WIN.index((n, ax, o, _)) % 2 != 0 and False: pass
        pts = []
        for (u, v) in o[::2]:
            if ax == 'x': h, nn = hit(bvh_c, (sgn * 2.0, u, v), (-sgn, 0, 0))
            elif n == 'windscreen': h, nn = hit(bvh_c, (u, 3.0, v), (0, -1, 0))
            else: h, nn = hit(bvh_c, (u, -3.0, v), (0, 1, 0))
            if h is not None: pts.append(tuple(h + nn * 0.002))
        if len(pts) > 6: parts.append(tube('win_bead', pts, 0.0075, M['chrome'], cyclic=True))
    if ax == 'x': pass
# the side outlines are listed once per side in WIN; keep one bead per side (drop the duplicates made above)
seen = set(); keep = []
for p in parts:
    key = tuple(round(c, 3) for c in p.data.vertices[0].co)
    if key in seen: bpy.data.objects.remove(p)
    else: seen.add(key); keep.append(p)
parts = keep
# dividers: the quarter vent in each front door and the fixed quarter light in each rear door
for sx in (-1, 1):
    for yv, lean in ((a_line(ZWB) - 0.2, -0.0), (c_line(ZWB) + 0.24, 0.0)):
        z0, z1 = ZWB, side_top(yv) - 0.004
        ps = []
        for k in range(9):
            z = lerp(z0, z1, k / 8); h, nn = hit(bvh_c, (sx * 2.0, yv, z), (-sx, 0, 0))
            if h is not None: ps.append(tuple(h - nn * 0.008))
        if len(ps) > 2: parts.append(tube('divider', ps, 0.009, M['chrome']))
    # drip rail along the roof edge, from the A pillar over the doors to the C pillar
    rail = []
    for k in range(60):
        y = lerp(0.80, -1.06, k / 59); z = side_top(y) + 0.075
        h, nn = hit(bvh_c, (sx * 2.0, y, z), (-sx, 0, 0))
        if h is not None: rail.append(tuple(h + nn * 0.004))
    if len(rail) > 2: parts.append(tube('drip', rail, 0.007, M['chrome']))
    # door handles (chrome pulls on a small plate)
    for yh in (0.12, -0.84):
        h, nn = hit(bvh_t, (sx * 2.0, yh, 0.955), (-sx, 0, 0))
        if h is not None:
            hb = box('handle', -0.012, 0.012, -0.065, 0.065, -0.011, 0.011, M['chrome'], 0.008); hb.location = h + nn * 0.012; parts.append(hb)
            pl = box('handle_plate', -0.004, 0.004, -0.04, 0.04, -0.016, 0.016, M['chrome'], 0.003); pl.location = h + nn * 0.003; parts.append(pl)
    # a thin chrome strip along the sill
    sill = []
    for k in range(40):
        y = lerp(0.93, -0.6, k / 39); h, nn = hit(bvh_t, (sx * 2.0, y, 0.37), (-sx, 0, 0))
        if h is not None: sill.append(tuple(h + nn * 0.004))
    if len(sill) > 2: parts.append(tube('sill_strip', sill, 0.006, M['chrome']))

# ---- the front: grille, headlamps in their nacelles, amber lamps, bonnet badge ----
gy = hit(bvh_t, (0, 4, 0.66), (0, -1, 0))[0].y
GW, GZ0, GZ1 = 0.47, 0.50, 0.835
gout = fillet([(-GW, GZ0), (GW, GZ0), (GW, GZ1), (-GW, GZ1)], [0.05, 0.05, 0.06, 0.06])
parts.append(prism('grille_back', gout, 'y', gy - 0.06, gy + 0.004, M['dark']))
parts.append(tube('grille_surround', [(u, gy + 0.03 - 0.03 * (u / GW) ** 2, v) for (u, v) in gout], 0.016, M['chrome'], cyclic=True))
for k in range(12):                     # the egg-crate: fine horizontal bars over close verticals, bowed forward
    z = lerp(GZ0 + 0.03, GZ1 - 0.03, k / 11)
    parts.append(tube('gbar', [(u, gy + 0.022 - 0.03 * (u / GW) ** 2, z) for u in [lerp(-GW + 0.01, GW - 0.01, i / 24) for i in range(25)]], 0.0055, M['chrome']))
for k in range(31):
    u = lerp(-GW + 0.03, GW - 0.03, k / 30); yy = gy + 0.012 - 0.03 * (u / GW) ** 2
    parts.append(box('gfin', u - 0.0022, u + 0.0022, yy - 0.018, yy + 0.008, GZ0 + 0.015, GZ1 - 0.015, M['chrome']))
heads, inds = [], []
for sx in (-1, 1):
    hx, hz = sx * 0.655, 0.80
    hy = hit(bvh_t, (hx, 4, hz), (0, -1, 0))[0].y
    nac = cyl('nacelle', 0, 0, 0, 0.24, 0.112, M['paint'], 48); nac.rotation_euler = (-math.pi / 2, 0, 0); nac.location = (hx, hy - 0.2, hz)
    add_bevel(nac, 0.035, 5); parts.append(nac)
    ny = hy + 0.04
    bpy.ops.mesh.primitive_torus_add(major_radius=0.1, minor_radius=0.014, major_segments=64, minor_segments=12, location=(hx, ny, hz), rotation=(math.pi / 2, 0, 0))
    t_ = bpy.context.active_object; t_.data.materials.append(M['chrome']); parts.append(t_)
    pk = []                               # the peak over the lamp: a short chrome hood
    for k in range(17):
        a = math.radians(lerp(25, 155, k / 16)); pk.append((hx + 0.108 * math.cos(a), ny + 0.012, hz + 0.108 * math.sin(a)))
    parts.append(tube('peak', pk, 0.01, M['chrome']))
    refl = cyl('reflector', 0, 0, 0, 0.07, 0.092, M['chrome'], 48); refl.rotation_euler = (-math.pi / 2, 0, 0); refl.location = (hx, ny - 0.06, hz); parts.append(refl)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=20, radius=0.092, location=(hx, ny - 0.012, hz))
    lens = bpy.context.active_object; lens.scale = (1, 0.3, 1); lens.name = 'headlamp_' + ('L' if sx < 0 else 'R'); lens.data.materials.append(M['lens'])
    heads.append(lens)
    az, ax_ = 0.615, sx * 0.635                # amber lamp under the headlamp, in a chrome rim
    h, nn = hit(bvh_t, (ax_, 4, az), (0, -1, 0))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=14, radius=0.05, location=(ax_, h.y + 0.012, az))
    am = bpy.context.active_object; am.scale = (1.25, 0.45, 0.75); am.name = 'indicator_' + ('L' if sx < 0 else 'R'); am.data.materials.append(M['amber'])
    inds.append(am)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.052, minor_radius=0.007, major_segments=40, minor_segments=8, location=(ax_, h.y + 0.012, az), rotation=(math.pi / 2, 0, 0))
    ri = bpy.context.active_object; ri.scale = (1.22, 0.75, 1); ri.data.materials.append(M['chrome']); parts.append(ri)
# a chrome strip down the bonnet's ridge ending in a small crest (an invented one, no real badge)
strip = []
for k in range(21):
    y = lerp(1.15, 1.93, k / 20); h, _n = hit(bvh_t, (0.001, y, 3), (0, 0, -1))
    if h is not None: strip.append((0, y, h.z + 0.004))
parts.append(tube('bonnet_strip', strip, 0.006, M['chrome']))
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.03, location=(0, strip[-1][1] + 0.02, strip[-1][2]))
em = bpy.context.active_object; em.scale = (1.4, 0.8, 0.9); em.data.materials.append(M['chrome']); parts.append(em)

# ---- the rear: tail lamps on the wing tips, boot handle with plate lamp, fuel cap ----
tails = []
for sx in (-1, 1):
    tx, tz = sx * 0.70, 0.735
    h, nn = hit(bvh_t, (tx, -4, tz), (0, 1, 0))
    rot = nn.to_track_quat('Z', 'Y').to_euler()
    rim = box('tail_rim', -0.06, 0.06, -0.125, 0.125, -0.012, 0.012, M['chrome'], 0.03, 4); rim.rotation_euler = rot; rim.location = h + nn * 0.006
    parts.append(rim)
    tl = box('tail_' + ('L' if sx < 0 else 'R'), -0.047, 0.047, -0.105, 0.105, -0.012, 0.012, M['tail'], 0.028, 4); tl.rotation_euler = rot; tl.location = h + nn * 0.016
    tails.append(tl)
    h2, nn2 = hit(bvh_t, (tx, -4, tz - 0.17), (0, 1, 0))
    rv = box('reverse', -0.04, 0.04, -0.03, 0.03, -0.01, 0.01, M['lens'], 0.012, 3); rv.rotation_euler = nn2.to_track_quat('Z', 'Y').to_euler(); rv.location = h2 + nn2 * 0.012; parts.append(rv)
ryb = hit(bvh_t, (0, -4, 0.72), (0, 1, 0))[0].y
parts.append(box('boot_handle', -0.13, 0.13, ryb - 0.035, ryb + 0.005, 0.70, 0.745, M['chrome'], 0.012, 3))
parts.append(box('plate_rear', -0.19, 0.19, ryb - 0.012, ryb + 0.002, 0.575, 0.69, M['plate'], 0.005))
h, nn = hit(bvh_t, (2.0, -1.55, 0.92), (-1, 0, 0))
cap = cyl('fuel_cap', 0, 0, -0.006, 0.006, 0.042, M['chrome'], 32); cap.rotation_euler = nn.to_track_quat('Z', 'Y').to_euler(); cap.location = h + nn * 0.004; parts.append(cap)

# ---- bumpers: a chrome blade swept round the corners, with bullet overriders ----
def bumper(yc, dirn, zc):
    bm = bmesh.new(); N = 48
    prof = [(-0.022, -0.06), (0.006, -0.058), (0.026, -0.04), (0.036, -0.01), (0.036, 0.02), (0.026, 0.045), (0.006, 0.06), (-0.022, 0.062)]
    rings = []
    for i in range(N + 1):
        a = lerp(-1, 1, i / N); x = a * 0.875
        y = yc - dirn * 0.23 * abs(a) ** 4.5
        dydx = -dirn * 0.23 * 4.5 * abs(a) ** 3.5 * math.copysign(1, a) / 0.875
        t = Vector((1, dydx)).normalized(); nrm = Vector((-t.y, t.x))
        if nrm.y * dirn < 0: nrm = -nrm
        rings.append([bm.verts.new((x + nrm.x * p, y + nrm.y * p, zc + q)) for p, q in prof])
    for i in range(N):
        for j in range(len(prof) - 1):
            bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    out = [obj_from_bm('bumper', bm, M['chrome'])]
    for sx in (-0.33, 0.33):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.042, location=(sx, yc + dirn * 0.035, zc + 0.03))
        o = bpy.context.active_object; o.scale = (0.95, 1.05, 2.6); o.data.materials.append(M['chrome']); out.append(o)
        out.append(box('rub', sx - 0.02, sx + 0.02, yc + dirn * 0.05 - 0.01, yc + dirn * 0.05 + 0.01, zc + 0.05, zc + 0.11, M['rubber'], 0.008))
    out.append(box('valance', -0.8, 0.8, yc - dirn * 0.12 - 0.01, yc - dirn * 0.12 + 0.01, zc - 0.11, zc + 0.02, M['dark']))
    return out
fyb = hit(bvh_t, (0, 4, 0.47), (0, -1, 0))[0].y; parts += bumper(fyb + 0.1, 1, 0.47)
ryb2 = hit(bvh_t, (0, -4, 0.50), (0, 1, 0))[0].y; parts += bumper(ryb2 - 0.1, -1, 0.50)
parts.append(box('plate_front', -0.24, 0.24, fyb + 0.06, fyb + 0.072, 0.30, 0.40, M['plate'], 0.006))
# under the car: floor pan and exhaust; dark liners inside the wheel arches
parts.append(box('floor', -0.62, 0.62, -1.8, 1.8, 0.24, 0.34, M['dark']))
ex = cyl('exhaust', 0, 0, 0, 0.5, 0.025, M['steel'], 16); ex.rotation_euler = (math.pi / 2, 0, 0); ex.location = (0.38, -1.62, 0.25); parts.append(ex)
for (ay, az, ar) in (ARCH_F, ARCH_R):
    for sx in (-1, 1):
        bm = bmesh.new(); N = 40; rows = []
        for k in range(N + 1):
            a = math.radians(lerp(-15, 195, k / N))
            rows.append([bm.verts.new((sx * xx, ay + (ar - 0.012) * math.cos(a), az + (ar - 0.012) * math.sin(a))) for xx in (0.42, 0.80)])
        for k in range(N):
            bm.faces.new((rows[k][0], rows[k + 1][0], rows[k + 1][1], rows[k][1]))
        parts.append(obj_from_bm('liner', bm, M['dark']))
# fender mirror on the right front wing (the driver's side), as on Bombay taxis
mx, my = 0.64, 1.55; mz = hit(bvh_t, (mx, my, 3), (0, 0, -1))[0].z
parts.append(cyl('mirror_stalk', mx, my, mz - 0.005, mz + 0.13, 0.008, M['chrome'], 12))
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.055, location=(mx, my, mz + 0.16))
mm_ = bpy.context.active_object; mm_.scale = (1, 0.42, 0.85); mm_.data.materials.append(M['chrome']); parts.append(mm_)

# ---- inside: bench seats in maroon vinyl, a painted metal dash, the big thin steering wheel on the right ----
for (yc, h_) in ((0.10, 0.55), (-0.80, 0.5)):
    parts.append(box('seat_back', -0.68, 0.68, yc - 0.2, yc - 0.05, 0.62, 0.62 + h_, M['interior'], 0.05, 3))
    parts.append(box('seat_cushion', -0.68, 0.68, yc - 0.08, yc + 0.42, 0.50, 0.66, M['interior'], 0.05, 3))
parts.append(box('dash', -0.72, 0.72, 0.62, 0.86, 0.86, 1.03, M['paint'], 0.03, 3))
parts.append(box('dash_panel', 0.14, 0.58, 0.615, 0.63, 0.90, 1.00, M['dash'], 0.01))
bpy.ops.mesh.primitive_torus_add(major_radius=0.205, minor_radius=0.011, major_segments=64, minor_segments=10, location=(0.36, 0.50, 1.07), rotation=(math.radians(62), 0, 0))
sw = bpy.context.active_object; sw.data.materials.append(M['rubber']); parts.append(sw)
parts.append(box('door_cards', -0.74, 0.74, -1.0, 0.88, 0.80, 1.0, M['interior']))

wipers = []      # parked at the foot of the windscreen
for i, px in enumerate((-0.47, 0.03)):
    z = Z_BELT + 0.03; y = CY1 - 0.04
    wipers.append(box('wiper_' + 'LR'[i], px, px + 0.45, y - 0.006, y + 0.006, z, z + 0.012, M['rubber']))

# =====================================================================================================================
# 4. Wheels: a 5.90-15 tyre revolved from its profile with tread blocks, a painted steel rim, a small domed hubcap
# =====================================================================================================================
def wheel(name, x, y):
    bm = bmesh.new(); N = 72; R = WHEEL_R; Wd = TYRE_W
    prof = [(0.192, -Wd * 0.40), (0.205, -Wd * 0.47)]
    for i in range(15):
        a = -math.pi / 2 + math.pi * i / 14; prof.append((R - 0.07 + math.cos(a) * 0.07, math.sin(a) * Wd / 2))
    prof += [(0.205, Wd * 0.47), (0.192, Wd * 0.40)]
    rings = []
    for k in range(N):
        a = 2 * math.pi * k / N; grv = 0.005 if (k % 3 == 0) else 0
        rings.append([bm.verts.new((s, math.cos(a) * (r - (grv if r > R - 0.012 else 0)), math.sin(a) * (r - (grv if r > R - 0.012 else 0)))) for (r, s) in prof])
    for k in range(N):
        a_, b_ = rings[k], rings[(k + 1) % N]
        for i in range(len(prof) - 1): bm.faces.new((a_[i], b_[i], b_[i + 1], a_[i + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ty = obj_from_bm(name, bm, M['tyre'])
    side = 1 if x > 0 else -1
    rim = cyl(name + '_rim', 0, 0, -0.07, 0.07, 0.195, M['paint'], 64); rim.rotation_euler = (0, math.pi / 2, 0)
    disc = cyl(name + '_disc', 0, 0, -0.01, 0.01, 0.17, M['paint'], 64); disc.rotation_euler = (0, math.pi / 2, 0); disc.location = (side * 0.035, 0, 0)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=16, radius=0.085, location=(side * 0.05, 0, 0))
    cap = bpy.context.active_object; cap.scale = (0.45, 1, 1); cap.data.materials.append(M['chrome'])
    bpy.ops.mesh.primitive_torus_add(major_radius=0.186, minor_radius=0.008, major_segments=64, minor_segments=8, location=(side * 0.05, 0, 0), rotation=(0, math.pi / 2, 0))
    trim = bpy.context.active_object; trim.data.materials.append(M['chrome'])
    nuts = []
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2; n_ = cyl('nut', 0, 0, -0.012, 0.012, 0.011, M['steel'], 6); n_.rotation_euler = (0, math.pi / 2, 0)
        n_.location = (side * 0.045, 0.12 * math.cos(a), 0.12 * math.sin(a)); nuts.append(n_)
    w = join([ty, rim, disc, cap, trim] + nuts, name); w.location = (x, y, WHEEL_R)
    bpy.context.view_layer.objects.active = w; bpy.ops.object.shade_smooth()
    return w
wheels = [wheel('wheel_FL', -TRACK_HALF, YF), wheel('wheel_FR', TRACK_HALF, YF), wheel('wheel_RL', -TRACK_HALF, YR), wheel('wheel_RR', TRACK_HALF, YR)]

# =====================================================================================================================
# 5. Assemble and export
# =====================================================================================================================
def smooth_shade(o, ang=35):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(ang))
    except Exception: bpy.ops.object.shade_smooth()
for o in [tub, cab] + glass_objs + parts + heads + tails + inds + wipers:
    if o.type == 'MESH': smooth_shade(o)
if os.environ.get('DBG'):
    from collections import Counter
    c = Counter()
    for o in [tub, cab] + glass_objs + parts: c[o.name.split('.')[0]] += len(o.data.vertices)
    print('VERTS', c.most_common(12))
body = join([tub, cab] + glass_objs + parts, 'body')
apply_all(body)
export = [body] + heads + tails + inds + wheels + wipers
export_glb(os.path.join(OUT, 'ambassador.glb'), export, texcoords=False)
print('body', len(body.data.vertices), 'verts', len(body.data.polygons), 'faces')

if RENDER:
    scn = bpy.context.scene; scn.render.engine = 'CYCLES'; scn.cycles.samples = 32; scn.cycles.device = 'CPU'
    scn.render.resolution_x, scn.render.resolution_y = 1100, 620
    try: scn.view_settings.view_transform = 'AgX'
    except Exception: pass
    w = bpy.data.worlds.new('w'); scn.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.70, 0.74, 0.82, 1); bg.inputs[1].default_value = 0.8
    bpy.ops.mesh.primitive_plane_add(size=40); fl = bpy.context.active_object; fl.data.materials.append(mat('floor', (0.5, 0.48, 0.46), 0.85))
    bpy.ops.object.light_add(type='SUN'); sun = bpy.context.active_object; sun.data.energy = 3.2; sun.rotation_euler = (math.radians(48), 0, math.radians(140)); sun.data.angle = math.radians(6)
    bpy.ops.object.light_add(type='AREA', location=(0, 0, 5)); ar = bpy.context.active_object; ar.data.energy = 600; ar.data.size = 6
    bpy.ops.object.camera_add(); cam = bpy.context.active_object; scn.camera = cam; cam.data.lens = 55
    outdir = '/mnt/project-files/chingari-shots/ambassador'; os.makedirs(outdir, exist_ok=True)
    tag = os.environ.get('TAG', 'v2')
    views = [('front34', 35, 10, 9.0), ('side', 90, 3, 10.5), ('rear34', 215, 12, 9.0), ('front', 0, 6, 9.0), ('top', 30, 55, 9.5)]
    only = os.environ.get('VIEWS')
    for name, az, el, dist in views:
        if only and name not in only.split(','): continue
        a, e = math.radians(az), math.radians(el)
        cam.location = (dist * math.sin(a) * math.cos(e), dist * math.cos(a) * math.cos(e), 0.8 + dist * math.sin(e))
        d = Vector((0, 0, 0.78)) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        scn.render.filepath = os.path.join(outdir, f'{tag}-{name}.png'); bpy.ops.render.render(write_still=True)
        print('rendered', scn.render.filepath)
