# The Hindustan Ambassador (Mark II/III, the Bombay taxi and family car of the 1960s-90s), modelled in Blender from code.
# Run: python3 tools/blender/ambassador.py [--render]   ->  assets/models/ambassador.glb  (+ turntable PNGs with --render)
#
# Proportions from the real car: 4.33 m long, 1.66 m wide, 1.60 m tall, 2.47 m wheelbase, 5.90-15 tyres.
# What makes it an Ambassador, and so what this script is careful about:
#  - a tall, upright, rounded three-box body; the glasshouse sits well back with a long bonnet in front of it
#  - pontoon front wings that stand proud of a lower bonnet, with the round headlamps sitting in nacelles on top of them
#  - a wide chrome grille with horizontal bars set back between the wings, parking lamps at its ends
#  - a tall flat-sided body with tumblehome, a rounded boot that falls away, vertical tail lamps on the wing tips
#  - wrap-round chrome blade bumpers with bullet overriders; a chrome spear along the flank; domed "moon" hubcaps
#  - quarter-vent windows in the front doors, rain gutters over the doors, a single fender mirror on the driver's (right) side
# Every part is its own object and material slot (paint, chrome, glass, rubber, lens, tail, amber, interior, dash, plate,
# dark, tyre, steel), so the game can restyle it without re-modelling. Nothing is baked into the colours.
#
# Axes: Blender x = across (right is +x, the driver sits right), y = along (front is +y), z = up. Exported with glTF's y-up,
# the front ends up facing -z, which is where the game's cars face.
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from common import *

RENDER = '--render' in sys.argv
L = 4.33; HALF = L / 2
FRONT_AXLE_JS = -HALF + 0.74; REAR_AXLE_JS = FRONT_AXLE_JS + 2.47   # the game's numbers (z toward the rear is +)
WHEEL_R = 0.345; TRACK = 0.67
clamp = lambda x, a, b: max(a, min(b, x))
def smooth(a, b, x):
    t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
bump = lambda t, c, w: math.exp(-(((t - c) / w) ** 2))
spow = lambda x, p: math.copysign(abs(x) ** p, x)

# ---- the body's shape as functions, t in [-1, 1] from the rear bumper (-1) to the nose (+1) ----
zOf = lambda t: -t * HALF                       # the game's z (front is -z)
tRA, tFA = -REAR_AXLE_JS / HALF, -FRONT_AXLE_JS / HALF
def arch_lift(z):
    y = 0.36
    for az, R, k in ((FRONT_AXLE_JS, 0.47, 0.92), (REAR_AXLE_JS, 0.45, 0.78)):
        d = z - az
        if abs(d) < R: y = max(y, WHEEL_R - 0.05 + math.sqrt(R * R - d * d) * k)
    return y
def belt_top(t):
    nose, tail = smooth(0.72, 1.0, t), smooth(-0.72, -1.0, t)
    return (1.0 - 0.12 * smooth(0.28, 1.0, t) - 0.06 * nose * nose - 0.08 * tail * tail + 0.03 * bump(t, tRA, 0.22))
def half_width(t):
    e = 4.8 if t > 0 else 4.0
    base = 0.81 * (1 - abs(t) ** e) ** (1 / e)
    return base * (1 + 0.045 * bump(t, tRA - 0.04, 0.2) + 0.035 * bump(t, tFA, 0.24) - 0.015 * bump(t, 0.05, 0.25))
def rounded_profile(v, W, yb, yt, r, lean):
    r = max(0.001, min(r, yt - yb, W * 0.9))
    side = math.hypot(yt - r - yb, lean); arc = math.pi / 2 * r; top = max(0.0, W - lean - r); half = side + arc + top
    s = (v if v <= 0.5 else 1 - v) * 2 * half
    if s < side: k = s / side; x = W - lean * k; y = yb + (yt - r - yb) * k
    elif s < side + arc: a = (s - side) / r; x = W - lean - r + r * math.cos(a); y = yt - r + r * math.sin(a)
    else: x = max(0.0, top - (s - side - arc)); y = yt
    return (x if v <= 0.5 else -x), y
def tub_point(u, v):
    t = u * 2 - 1; z = zOf(t); W = half_width(t); y0 = arch_lift(z); y1 = belt_top(t)
    tuck = 0.07 * min(1, W / 0.6)
    x, y = rounded_profile(v, W - tuck, y0, y1, 0.17, -tuck)
    xn = abs(x) / max(W, 1e-3)
    hood = smooth(0.25, 0.7, t) * (1 - smooth(0.92, 1, t))
    rel = smooth(0, 0.6, (y - y0) / max(y1 - y0, 1e-3))
    # the bonnet sits lower than the wing crowns toward the front; a soft valley runs where they meet
    y += -0.045 * hood * (1 - xn * xn) * rel + 0.014 * (1 - xn * xn) * (1 - hood)
    y += 0.012 * hood * math.exp(-((xn - 0.72) / 0.1) ** 2) * rel     # the wing crown
    # the grille sits set back between the protruding wings
    z += 0.17 * smooth(0.86, 1.0, t) * math.exp(-((x / 0.44) ** 2)) * smooth(y0 + 0.05, y0 + 0.22, y)
    return x, y, z
CAB_R, CAB_F, BELT, ROOF = 1.42, -0.80, 0.975, 1.60
def cabin_point(u, v):
    z = CAB_R + (CAB_F - CAB_R) * u
    xr = clamp(u / 0.25, 0, 1); xf = clamp((1 - u) / 0.15, 0, 1)
    f = (1 - (1 - xr) ** 2.0) * (1 - (1 - xf) ** 2.1)
    H = (ROOF - BELT) * f; Wb = 0.79 * (1 - 0.05 * abs(2 * u - 1) ** 6)
    x, y = rounded_profile(v, Wb, BELT - 0.09, BELT + H, 0.23, 0.12 * f)
    return x, y, z
B = lambda p: Vector((p[0], -p[2], p[1]))         # the game's (x, y up, z back) -> Blender (x, y front, z up)

reset()
M = {
    'paint': mat('paint', (0.92, 0.89, 0.80), 0.32), 'chrome': mat('chrome', (0.95, 0.95, 0.95), 0.08, 1.0),
    'glass': mat('glass', (0.06, 0.08, 0.08), 0.03), 'rubber': mat('rubber', (0.04, 0.04, 0.04), 0.75),
    'tyre': mat('tyre', (0.05, 0.05, 0.05), 0.9), 'steel': mat('steel', (0.42, 0.42, 0.40), 0.4, 0.6),
    'lens': mat('lens', (0.95, 0.94, 0.88), 0.05), 'tail': mat('tail', (0.55, 0.03, 0.02), 0.15),
    'amber': mat('amber', (0.85, 0.48, 0.08), 0.2), 'interior': mat('interior', (0.36, 0.13, 0.11), 0.8),
    'dash': mat('dash', (0.22, 0.20, 0.19), 0.6), 'plate': mat('plate', (0.06, 0.06, 0.06), 0.5),
    'dark': mat('dark', (0.02, 0.02, 0.02), 0.85),
}

def grid(name, fn, us, vs, material):
    bm = bmesh.new(); V = [[bm.verts.new(B(fn(u, v))) for v in vs] for u in us]
    lay = bm.faces.layers.int.new('ij')
    for i in range(len(us) - 1):
        for j in range(len(vs) - 1):
            try: f = bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1])); f[lay] = i * 10000 + j
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm, material)

# ---- the tub: dense where the panel seams fall so they can be pressed in as real shut lines ----
SEAMS_Z = [-0.80, 0.24, 1.08]        # front door front edge, the B pillar, rear door rear edge (game z)
TOP_SEAMS_Z = [-0.47, 1.33]          # bonnet rear edge, boot lid front edge
u_of_z = lambda z: (-z / HALF + 1) / 2
us = sorted(set([i / 220 for i in range(221)] + [u_of_z(z) + d for z in SEAMS_Z + TOP_SEAMS_Z for d in (-0.0016, -0.0007, 0, 0.0007, 0.0016)]))
vs = [j / 96 for j in range(97)]
tub = grid('tub', tub_point, us, vs, M['paint'])
# press the shut lines in: 4 mm deep, 6 mm wide, along the normal, only where each panel actually ends
me = tub.data
for v in me.vertices:
    zg, yg, xg = -v.co.y, v.co.z, v.co.x
    t = -zg / HALF; y1 = belt_top(t); y0 = arch_lift(zg)
    for sz in SEAMS_Z:          # door edges: vertical, from the sill to the belt, on the flanks only
        d = abs(zg - sz)
        if d < 0.0018 and y0 + 0.04 < yg < y1 - 0.02 and abs(xg) > half_width(t) * 0.7: v.co -= v.normal * 0.004 * (1 - d / 0.0018)
    for sz in TOP_SEAMS_Z:      # bonnet and boot shut lines across the top, between the wing crowns
        d = abs(zg - sz)
        if d < 0.0018 and yg > y1 - 0.06 and abs(xg) < half_width(t) * 0.86: v.co -= v.normal * 0.004 * (1 - d / 0.0018)
sol = tub.modifiers.new('panel', 'SOLIDIFY'); sol.thickness = 0.012; sol.offset = -1   # the arch lips and sills show their thickness
parts = [tub]

# ---- the glasshouse, with the windows set into it: chrome surround, then glass set back 1 cm ----
cus = [i / 150 for i in range(151)]; cvs = [j / 80 for j in range(81)]
cab = grid('cabin', cabin_point, cus, cvs, M['paint'])
cab.data.materials.append(M['chrome']); cab.data.materials.append(M['glass'])
WINS = [(0.235, 0.51, 0.075, 0.262), (0.545, 0.80, 0.075, 0.262), (0.81, 0.835, 0.075, 0.262),       # right: rear door, front door, quarter vent
        (0.235, 0.51, 0.738, 0.925), (0.545, 0.80, 0.738, 0.925), (0.81, 0.835, 0.738, 0.925),       # left
        (0.865, 0.988, 0.25, 0.75), (0.02, 0.215, 0.27, 0.73)]                                       # windscreen, rear window
def in_win(u, v, w, rnd=5):
    u0, u1, v0, v1 = w; x = (u - u0) / (u1 - u0) * 2 - 1; y = (v - v0) / (v1 - v0) * 2 - 1
    return abs(x) ** rnd + abs(y) ** rnd < 1
bm = bmesh.new(); bm.from_mesh(cab.data); lay = bm.faces.layers.int.get('ij')
UV = {}
for f in bm.faces:
    k = f[lay]; i, j = k // 10000, k % 10000; UV[f] = ((cus[i] + cus[i + 1]) / 2, (cvs[j] + cvs[j + 1]) / 2)
for w in WINS:
    sel = [f for f, (uc, vc) in UV.items() if f.is_valid and in_win(uc, vc, w)]
    if not sel: continue
    r1 = bmesh.ops.inset_region(bm, faces=sel, thickness=0.018, depth=0.002)
    for f in r1['faces']: f.material_index = 1                         # the chrome surround
    for f in sel: f.material_index = 2
    r2 = bmesh.ops.inset_region(bm, faces=sel, thickness=0.004, depth=-0.012)  # the glass sits back in the opening
    for f in r2['faces']: f.material_index = 0 if False else 1
bm.to_mesh(cab.data); bm.free()
csol = cab.modifiers.new('panel', 'SOLIDIFY'); csol.thickness = 0.012; csol.offset = -1
parts.append(cab)

# ---- the front: grille, headlamp nacelles, parking lamps; the rear: tail lamps; found on the body by ray casting ----
from mathutils.bvhtree import BVHTree
def body_bvh():
    dg = bpy.context.evaluated_depsgraph_get(); return BVHTree.FromObject(tub, dg)
bvh = body_bvh()
def surf(x, z, dirn):  # first hit on the body along a horizontal ray at height z, coming from the front (+y) or rear (-y)
    o = Vector((x, 4.0 * dirn, z)); hit = bvh.ray_cast(o, Vector((0, -dirn, 0)), 8.0)
    return hit[0].y if hit[0] is not None else None
def wing_top(x, y):
    hit = bvh.ray_cast(Vector((x, y, 3.0)), Vector((0, 0, -1)), 4.0); return hit[0].z if hit[0] is not None else 0.95

gy = surf(0.0, 0.62, 1)
# the grille: a chrome surround with rounded ends, a black void behind, five horizontal bars and fine verticals
gw, gh = 0.88, 0.25
def rounded_rect_curve(name, w, h, r, depth, bev, material):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = bev; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); pts = []
    for k in range(48):
        a = k / 48 * 2 * math.pi; c, s = math.cos(a), math.sin(a)
        x = math.copysign(abs(c) ** 0.25, c) * w / 2; z = math.copysign(abs(s) ** 0.45, s) * h / 2
        pts.append((x, depth, z))
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob); cu.materials.append(material); return ob
gr = rounded_rect_curve('grille_surround', gw, gh, 0.08, 0, 0.018, M['chrome']); gr.location = (0, gy + 0.03, 0.62)
parts.append(gr)
void = box('grille_void', -gw / 2 + 0.01, gw / 2 - 0.01, gy - 0.08, gy + 0.01, 0.62 - gh / 2 + 0.01, 0.62 + gh / 2 - 0.01, M['dark']); parts.append(void)
for k in range(5):
    z = 0.62 - gh / 2 + 0.04 + k * (gh - 0.08) / 4
    b_ = cyl('gbar', 0, 0, 0, 1, 0.009, M['chrome'], 10); b_.rotation_euler = (0, math.pi / 2, 0); b_.scale = (1, 1, gw - 0.06)
    b_.location = (-(gw - 0.06) / 2, gy + 0.015, z); parts.append(b_)
for k in range(25):
    x = -gw / 2 + 0.04 + k * (gw - 0.08) / 24
    parts.append(box('gfin', x - 0.003, x + 0.003, gy - 0.01, gy + 0.012, 0.62 - gh / 2 + 0.02, 0.62 + gh / 2 - 0.02, M['chrome']))
# a chrome badge strip running up the bonnet's nose
bt = wing_top(0.0, gy - 0.05)
parts.append(box('nose_strip', -0.018, 0.018, gy - 0.32, gy - 0.02, bt - 0.006, bt + 0.012, M['chrome'], 0.006))

for sx in (-1, 1):
    hx, hz = sx * 0.575, 0.77
    hy = surf(hx, hz, 1)
    # the nacelle: a body-colour tube that grows out of the wing and ends in a chrome bezel; the lens is domed
    nac = cyl('nacelle', 0, 0, 0, 0.26, 0.128, M['paint'], 36); nac.rotation_euler = (-math.pi / 2, 0, 0); nac.location = (hx, hy - 0.22, hz)
    add_bevel(nac, 0.03, 4); parts.append(nac)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.108, minor_radius=0.017, major_segments=48, minor_segments=12, location=(hx, hy + 0.04, hz), rotation=(math.pi / 2, 0, 0))
    t_ = bpy.context.active_object; t_.name = 'headlamp_bezel'; t_.data.materials.append(M['chrome']); parts.append(t_)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.1, location=(hx, hy + 0.0, hz))
    lens = bpy.context.active_object; lens.name = 'headlamp_L' if sx < 0 else 'headlamp_R'; lens.scale = (1, 0.38, 1); lens.data.materials.append(M['lens'])
    # a reflector you can see through the glass
    refl = cyl('reflector', 0, 0, 0, 0.06, 0.09, M['chrome'], 32); refl.rotation_euler = (-math.pi / 2, 0, 0); refl.location = (hx, hy - 0.05, hz)
    parts.append(refl)
    heads = [lens] if sx < 0 else heads + [lens]
    # parking lamp at each end of the grille, indicator below the bumper line
    py = surf(sx * 0.52, 0.6, 1)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=0.036, location=(sx * 0.52, (py or gy) + 0.005, 0.6))
    pk = bpy.context.active_object; pk.scale = (1, 0.5, 1); pk.name = 'indicator_L' if sx < 0 else 'indicator_R'; pk.data.materials.append(M['amber'])
    (parts.append(pk))
    # the tail lamp: a tall rounded lens in a chrome rim on the wing tip, a reversing lamp below
    tz = 0.77; ty = surf(sx * 0.64, tz, -1)
    parts.append(box('tail_rim', sx * 0.64 - 0.068, sx * 0.64 + 0.068, ty - 0.03, ty + 0.012, tz - 0.13, tz + 0.13, M['chrome'], 0.03))
    tl = box('tail_L' if sx < 0 else 'tail_R', sx * 0.64 - 0.052, sx * 0.64 + 0.052, ty - 0.045, ty - 0.02, tz - 0.105, tz + 0.105, M['tail'], 0.025)
    tails = [tl] if sx < 0 else tails + [tl]
    parts.append(box('reverse', sx * 0.64 - 0.05, sx * 0.64 + 0.05, ty - 0.035, ty - 0.012, tz - 0.17, tz - 0.12, M['lens'], 0.012))

# ---- bumpers: a chrome blade swept round the corners, with bullet overriders ----
def bumper(yc, dirn, z):
    cu = bpy.data.curves.new('bumper', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('NURBS'); pts = []
    for i in range(25):
        a = -1 + 2 * i / 24; pts.append((a * 0.86, yc - dirn * 0.17 * abs(a) ** 5, z))
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_endpoint_u = True; sp.order_u = 4
    prof = bpy.data.curves.new('blade', 'CURVE'); prof.dimensions = '2D'; ps = prof.splines.new('POLY')
    shape = [(-0.02, -0.075), (0.012, -0.065), (0.03, -0.02), (0.034, 0.02), (0.02, 0.06), (-0.02, 0.07)]
    ps.points.add(len(shape) - 1)
    for p, q in zip(ps.points, shape): p.co = (q[0] * dirn, q[1], 0, 1)
    ps.use_cyclic_u = True
    po = bpy.data.objects.new('blade_prof', prof); bpy.context.collection.objects.link(po)
    cu.bevel_mode = 'OBJECT'; cu.bevel_object = po; cu.use_fill_caps = True
    ob = bpy.data.objects.new('bumper', cu); bpy.context.collection.objects.link(ob); cu.materials.append(M['chrome'])
    out = [ob]
    for sx in (-0.36, 0.36):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=0.04, location=(sx, yc + dirn * 0.03, z + 0.05))
        o = bpy.context.active_object; o.scale = (1, 1, 2.6); o.data.materials.append(M['chrome']); out.append(o)
    return out, po
fyb = surf(0, 0.43, 1); ryb = surf(0, 0.46, -1)
fb, fp = bumper(fyb + 0.08, 1, 0.43); rb, rp = bumper(ryb - 0.08, -1, 0.46)
parts += fb + rb
# number plates: the game paints them; here just the plate shapes in their slot
parts.append(box('plate_front', -0.21, 0.21, fyb + 0.1, fyb + 0.105, 0.28, 0.38, M['plate']))
parts.append(box('plate_rear', -0.21, 0.21, ryb - 0.105, ryb - 0.1, 0.57, 0.67, M['plate']))

# ---- chrome spear along each flank, rain gutters over the doors, door handles, the fender mirror ----
def tube_along(name, pts, r, material):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob); cu.materials.append(material); return ob
for sx in (-1, 1):
    pts = []
    for i in range(41):
        t = 0.84 - i / 40 * 1.72; zg = zOf(t); y = 0.80
        hit = bvh.ray_cast(Vector((sx * 2.0, -zg, y)), Vector((-sx, 0, 0)), 3.0)
        if hit[0] is not None: pts.append((hit[0].x + sx * 0.004, hit[0].y, y))
    parts.append(tube_along('spear', pts, 0.007, M['chrome']))
    rail = []
    for i in range(31):
        u = 0.2 + i / 30 * 0.66; p = cabin_point(u, 0.25 if sx > 0 else 0.75); q = B(p); rail.append((q.x + sx * 0.006, q.y, q.z + 0.004))
    parts.append(tube_along('gutter', rail, 0.008, M['chrome']))
    for zg in (-0.62, 0.36):
        t = -zg / HALF; W = half_width(t) - 0.07
        hit = bvh.ray_cast(Vector((sx * 2.0, -zg, 0.88)), Vector((-sx, 0, 0)), 3.0)
        hx = hit[0].x if hit[0] is not None else sx * W
        parts.append(box('handle', hx - 0.01 if sx > 0 else hx - 0.03, hx + 0.03 if sx > 0 else hx + 0.01, -zg - 0.07, -zg + 0.07, 0.865, 0.89, M['chrome'], 0.008))
mx = 0.6; my = 1.25; mz = wing_top(mx, my)
parts.append(cyl('mirror_stalk', mx, my, mz - 0.01, mz + 0.14, 0.01, M['chrome'], 10))
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.06, location=(mx, my, mz + 0.18))
mm = bpy.context.active_object; mm.scale = (1, 0.45, 0.8); mm.data.materials.append(M['chrome']); parts.append(mm)

# ---- the interior: maroon bench seats with piping, a body-colour dash, the big thin steering wheel on the right ----
for (yc, h) in ((0.14, 0.62), (-0.78, 0.5)):
    parts.append(box('seat_back', -0.63, 0.63, yc - 0.21, yc - 0.03, 0.62, 0.62 + h, M['interior'], 0.05))
    parts.append(box('seat_cushion', -0.63, 0.63, yc - 0.06, yc + 0.46, 0.54, 0.7, M['interior'], 0.05))
parts.append(box('dash', -0.68, 0.68, 0.5, 0.82, 0.78, 0.96, M['dash'], 0.04))
bpy.ops.mesh.primitive_torus_add(major_radius=0.2, minor_radius=0.013, major_segments=48, minor_segments=10, location=(0.36, 0.5, 1.08), rotation=(-1.15 + math.pi / 2, 0, 0))
swh = bpy.context.active_object; swh.data.materials.append(M['rubber']); parts.append(swh)
parts.append(box('floor', -0.72, 0.72, -1.2, 1.0, 0.36, 0.4, M['dark']))

# ---- wheels: tyre revolved from a profile with sidewall bulge and tread grooves, steel rim, domed moon hubcap ----
def wheel(name, x, y):
    bm = bmesh.new(); R, Wd, N = WHEEL_R, 0.2, 48
    prof = []
    for i in range(17):
        a = -math.pi / 2 + math.pi * i / 16
        prof.append((R - 0.09 + math.cos(a) * 0.09, math.sin(a) * Wd / 2))
    prof = [(0.215, -Wd / 2)] + prof + [(0.215, Wd / 2)]
    rings = []
    for k in range(N):
        a = 2 * math.pi * k / N; groove = 0.004 if k % 2 else 0.0
        rings.append([bm.verts.new((s, math.cos(a) * (r - (groove if r > R - 0.01 else 0)), math.sin(a) * (r - (groove if r > R - 0.01 else 0)))) for (r, s) in prof])
    for k in range(N):
        a_, b_ = rings[k], rings[(k + 1) % N]
        for i in range(len(prof) - 1): bm.faces.new((a_[i], b_[i], b_[i + 1], a_[i + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ty = obj_from_bm(name, bm, M['tyre'])
    side = 1 if x > 0 else -1
    rim = cyl(name + '_rim', 0, 0, -0.08, 0.06, 0.215, M['steel'], 40); rim.rotation_euler = (0, math.pi / 2, 0)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=16, radius=0.165, location=(side * 0.07, 0, 0))
    cap = bpy.context.active_object; cap.scale = (0.28, 1, 1); cap.data.materials.append(M['chrome'])
    bpy.ops.mesh.primitive_torus_add(major_radius=0.18, minor_radius=0.012, major_segments=48, minor_segments=8, location=(side * 0.06, 0, 0), rotation=(0, math.pi / 2, 0))
    ring = bpy.context.active_object; ring.data.materials.append(M['chrome'])
    w = join([ty, rim, cap, ring], name); w.location = (x, y, WHEEL_R)
    bpy.context.view_layer.objects.active = w; bpy.ops.object.shade_smooth()
    return w
fy, ry = -FRONT_AXLE_JS, -REAR_AXLE_JS
wheels = [wheel('wheel_FL', -TRACK, fy), wheel('wheel_FR', TRACK, fy), wheel('wheel_RL', -TRACK, ry), wheel('wheel_RR', TRACK, ry)]

# ---- wipers, parked at the foot of the windscreen ----
wipers = []
for i, px in enumerate((-0.42, 0.08)):
    a = B(cabin_point(0.982, 0.5)); w_ = box('wiper_' + 'LR'[i], px, px + 0.46, a.y + 0.01, a.y + 0.022, a.z + 0.01, a.z + 0.02, M['rubber']); wipers.append(w_)

# ---- tidy up: one body object for everything that doesn't move; lenses, wipers and wheels stay separate for the game ----
for p in (fp, rp): bpy.data.objects.remove(p)
for o in parts:
    if o.type == 'CURVE':
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o.select_set(False)
body = join([o for o in parts], 'body')
bpy.context.view_layer.objects.active = body; bpy.ops.object.shade_smooth()
wn = body.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.keep_sharp = True
apply_all(body)
for o in heads + tails: bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth()
export = [body] + heads + tails + wheels + wipers
export_glb(os.path.join(OUT, 'ambassador.glb'), export)
print('body', len(body.data.vertices), 'verts', len(body.data.polygons), 'faces')

if RENDER:  # a turntable in Cycles: four views on a soft studio floor, to check the shape from every side
    scn = bpy.context.scene; scn.render.engine = 'CYCLES'; scn.cycles.samples = 24; scn.cycles.device = 'CPU'
    scn.render.resolution_x, scn.render.resolution_y = 960, 540; scn.view_settings.view_transform = 'Filmic' if 'Filmic' in [i.identifier for i in scn.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    w = bpy.data.worlds.new('w'); scn.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.68, 0.78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
    bpy.ops.mesh.primitive_plane_add(size=30); fl = bpy.context.active_object; fl.data.materials.append(mat('floor', (0.55, 0.52, 0.5), 0.9))
    bpy.ops.object.light_add(type='SUN', location=(3, -3, 6)); sun = bpy.context.active_object; sun.data.energy = 3.5; sun.rotation_euler = (math.radians(50), 0, math.radians(35)); sun.data.angle = math.radians(8)
    bpy.ops.object.camera_add(); cam = bpy.context.active_object; scn.camera = cam; cam.data.lens = 50
    outdir = '/mnt/project-files/chingari-shots/ambassador'; os.makedirs(outdir, exist_ok=True)
    for name, az, el, dist in (('front34', 35, 12, 8.5), ('side', 90, 6, 9.0), ('rear34', 215, 14, 8.5), ('front', 0, 8, 8.0)):
        a, e = math.radians(az), math.radians(el)
        cam.location = (dist * math.sin(a) * math.cos(e), dist * math.cos(a) * math.cos(e), 0.75 + dist * math.sin(e))
        d = Vector((0, 0, 0.75)) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        scn.render.filepath = os.path.join(outdir, f'turntable-{name}.png'); bpy.ops.render.render(write_still=True)
        print('rendered', scn.render.filepath)
