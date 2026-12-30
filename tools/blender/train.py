# A Bombay suburban local (an EMU rake) for the poster: cream-yellow over a maroon band, grey roof, open doorways packed
# with commuters, lit windows with faces in them, a diamond pantograph on the motor coach.
# Run: python3 tools/blender/train.py  ->  assets/models/train.glb  (nodes: coach_0 (front, with cab and pantograph), coach_1..)
# Painted in solid colours per face like the city set (paint_kit.py). The game slides the whole rake along the bridge.
# Local axes per coach: x along the train (the cab end at -x, the end that leads as it crosses right to left),
# y across (the side facing the camera is -y), z up from the rail top.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy
from mathutils import Vector, Matrix
from common import reset, OUT
from paint_kit import *

reset()
L, Wd, Hc = 20.0, 3.66, 3.75          # coach length, width, roof height above the rail
YEL, MAR, ROOF, UNDER = H('#F2D36A'), H('#9A2B2E'), H('#B9B6B0'), H('#3A3230')
YEL_S, MAR_S = side_of(YEL, 0.82), side_of(MAR, 0.8)
LITW = H('#FFD27A'); SKIN = [H(c) for c in ('#8A5A3A', '#A06A44', '#6E4630', '#B07A50')]
SHIRT = [H(c) for c in ('#F7F0DC', '#3D8BD8', '#E8413C', '#F6C445', '#3FBF7F', '#8E5BD6', '#FF8A2A', '#2EC4C4', '#D4384E', '#E9E2CF')]

def person(P, M, r, h=1.65, lean=0.0):
    """a commuter, painted flat: trousers, shirt, head, hair; sometimes an arm up to the grab rail"""
    T = lambda x, y, z: M @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(lean, 4, 'Y')
    P.box(T(0, 0, 0), 0.34, 0.24, h * 0.47, {'front': r.choice([H('#2A2A3A'), H('#5A4A3A'), H('#3A4A6A'), H('#E9E2CF')])})
    sh = r.choice(SHIRT); P.box(T(0, 0, h * 0.47), 0.44, 0.27, h * 0.34, {'front': sh, 'side': mul(sh, 0.85)})
    sk = r.choice(SKIN); P.box(T(0, 0, h * 0.82), 0.2, 0.22, h * 0.15, {'front': sk, 'side': mul(sk, 0.85)})
    P.box(T(0, 0.02, h * 0.95), 0.22, 0.24, 0.06, {'front': H('#1A1412')})
    if r.random() < 0.5: P.box(T(0.25, 0, h * 0.7), 0.09, 0.1, h * 0.42, {'front': sk})

def coach(name, idx, cab=False):
    P = Painter(name); r = random.Random(100 + idx)
    O = Matrix.Identity(4)
    F = lambda x, y, z: Matrix.Translation((x, y, z))
    # underframe, bogies, wheels
    P.box(F(0, 0, 0.35), L - 1.0, Wd - 0.5, 0.55, {'front': UNDER, 'top': UNDER})
    for bx in (-L / 2 + 3.2, L / 2 - 3.2):
        P.box(F(bx, 0, 0.0), 2.8, Wd - 0.9, 0.45, {'front': H('#2A2422')})
        for wx in (-0.9, 0.9):
            for sy in (-1, 1):
                P.cyl(F(bx + wx, sy * (Wd / 2 - 0.55), 0.48) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 0.46, 0.12, H('#1E1816'), 14, top=H('#5A524C'))
    # the body: maroon band below, cream-yellow above; the side facing us carries the openings
    z0 = 0.9; zb = 1.95; zt = Hc - 0.35
    P.box(F(0, 0, z0), L, Wd, zb - z0, {'front': MAR, 'side': MAR_S, 'top': MAR})
    P.box(F(0, 0, zb), L, Wd, zt - zb, {'front': YEL, 'side': YEL_S})
    P.box(F(0, 0, zb - 0.06), L + 0.02, Wd + 0.04, 0.08, {'front': mul(MAR, 0.8)})        # the line between the colours
    # the roof: a low arch in strips (so the ink catches the ribs), with vents along the top
    n = 8
    for k in range(n):
        a0, a1 = math.pi * k / n, math.pi * (k + 1) / n
        y0, y1 = -math.cos(a0) * Wd / 2, -math.cos(a1) * Wd / 2; h0, h1 = math.sin(a0) * 0.42, math.sin(a1) * 0.42
        c = mul(ROOF, 0.95) if k % 2 else ROOF
        P.poly([Vector((-L / 2, y0, zt + h0)), Vector((L / 2, y0, zt + h0)), Vector((L / 2, y1, zt + h1)), Vector((-L / 2, y1, zt + h1))][::-1], c)
    for sx in (-1, 1): P.poly([Vector((sx * L / 2, -math.cos(math.pi * k / n) * Wd / 2, zt + math.sin(math.pi * k / n) * 0.42)) for k in range(n + 1)][::(1 if sx > 0 else -1)], YEL_S)
    for vx in range(-4, 5):
        P.box(F(vx * 2.0, 0, zt + 0.36), 0.9, 0.7, 0.16, {'front': mul(ROOF, 0.8), 'top': mul(ROOF, 1.05)})
    # the near side: three wide doorways, windows between them, people
    fy = -Wd / 2
    doors = [-L / 2 + 2.6, 0.0, L / 2 - 2.6] if not cab else [-L / 2 + 4.6, 1.6, L / 2 - 2.6]
    dw = 1.35
    for dx in doors:
        P.box(F(dx, fy - 0.01, z0 + 0.05), dw, 0.05, 2.35, {'front': H('#2A1E1A')})           # the dark doorway
        P.box(F(dx, fy - 0.03, z0 + 0.05 + 2.35), dw + 0.12, 0.05, 0.08, {'front': mul(YEL, 0.85)})
        for k in range(r.randrange(3, 6)):                                                      # people crowding the door
            px = dx + (r.random() - 0.5) * (dw - 0.3); depth = 0.15 + r.random() * 0.6
            person(P, F(px, fy + depth, z0 + 0.05), r, 1.55 + r.random() * 0.2)
        if r.random() < 0.7:                                                                    # one hanging out
            person(P, F(dx + 0.3, fy - 0.15, z0 + 0.05), r, 1.65, lean=-0.18)
        P.box(F(dx - dw / 2 - 0.05, fy - 0.08, z0 + 0.2), 0.05, 0.05, 2.0, {'front': H('#D8D4CC')})   # grab pole
    gaps = sorted(doors)
    spans = [(-L / 2 + 0.5, gaps[0] - dw / 2 - 0.3), (gaps[0] + dw / 2 + 0.3, gaps[1] - dw / 2 - 0.3), (gaps[1] + dw / 2 + 0.3, gaps[2] - dw / 2 - 0.3), (gaps[2] + dw / 2 + 0.3, L / 2 - 0.5)]
    if cab: spans[0] = (-L / 2 + 2.2, gaps[0] - dw / 2 - 0.3)
    for a, b in spans:
        nwin = max(1, round((b - a) / 1.15))
        for i in range(nwin):
            wx = a + (i + 0.5) * (b - a) / nwin; ww = (b - a) / nwin - 0.25
            wz0, wh = zb + 0.18, 1.2
            P.box(F(wx, fy - 0.015, wz0 - 0.07), ww + 0.16, 0.04, wh + 0.14, {'front': H('#5A2A22')})           # a dark frame round the opening
            P.box(F(wx, fy - 0.03, wz0), ww, 0.04, wh, {'front': H('#F2A548')}, glow=True)                     # the warm lit carriage inside
            P.box(F(wx, fy - 0.035, wz0 + wh - 0.28), ww, 0.04, 0.28, {'front': H('#FFD98A')}, glow=True)      # the tube light along the ceiling
            if r.random() < 0.9:                                                                # people at the window, in front of the light
                for k in range(r.randrange(1, 3)):
                    px = wx + (r.random() - 0.5) * (ww - 0.4); sk = r.choice(SKIN); sh = r.choice(SHIRT)
                    P.box(F(px, fy - 0.05, wz0), 0.46, 0.02, 0.5, {'front': sh}, glow=True)
                    P.box(F(px, fy - 0.055, wz0 + 0.5), 0.22, 0.02, 0.27, {'front': sk}, glow=True)
                    P.box(F(px, fy - 0.06, wz0 + 0.74), 0.24, 0.02, 0.07, {'front': H('#1A1412')}, glow=True)
            for k in range(2): P.box(F(wx - ww / 2 + (k + 1) * ww / 3, fy - 0.08, wz0), 0.03, 0.03, wh, {'front': H('#4A403C')})   # two bars
            P.box(F(wx, fy - 0.08, wz0 + 0.55), ww, 0.03, 0.03, {'front': H('#4A403C')})
            P.box(F(wx, fy - 0.06, wz0 + wh + 0.07), ww + 0.3, 0.12, 0.07, {'front': mul(YEL, 0.75)})          # the rain hood over it
    # the far side shows through nothing: a plain painted side is enough (the camera never sees it)
    if cab:
        # the cab face: a flat front with two big windscreens, a centre door, a headlamp, a destination board
        cx = -L / 2 - 0.02
        P.box(F(cx, 0, z0) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), Wd, 0.06, zb - z0, {'front': MAR})
        P.box(F(cx, 0, zb) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), Wd, 0.06, zt - zb, {'front': YEL})
        for sy in (-1, 1):
            P.box(F(cx - 0.03, sy * 1.0, zb + 0.35) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), 1.05, 0.04, 0.95, {'front': H('#3A4A55')})
            P.box(F(cx - 0.05, sy * 1.0, zb + 0.35 + 0.95) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), 1.12, 0.04, 0.07, {'front': mul(YEL, 0.8)})
        P.box(F(cx - 0.04, 0, z0 + 0.1) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), 0.7, 0.04, 2.6, {'front': mul(MAR, 0.75)})
        P.box(F(cx - 0.05, 0, zt - 0.05) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), 1.6, 0.05, 0.35, {'front': H('#1A1412')})
        P.cyl(F(cx - 0.05, 0, zt + 0.12) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), 0.16, 0.12, H('#FFF0C0'), 12, glow=True)
        for sy in (-1, 1): P.cyl(F(cx - 0.05, sy * 1.25, z0 + 0.35) @ Matrix.Rotation(-math.pi / 2, 4, 'Y'), 0.1, 0.1, H('#FFE7A0'), 10, glow=True)
        P.box(F(cx - 0.3, 0, 0.2) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), Wd - 0.4, 0.5, 0.6, {'front': H('#2A2422')})        # buffer beam
        # the diamond pantograph on the roof, reaching up to the wire (5.2 m above the bridge top, rails +0.13)
        px = -L / 2 + 4.0; base = zt + 0.45; top = 6.35 / 1.25   # the game scales the rake x1.25; the wire is 6.35 m above the rail
        P.box(F(px, 0, zt + 0.35), 1.6, 1.4, 0.12, {'front': H('#4A4442')})
        for a, b in (((px - 0.7, base), (px, (base + top) / 2)), ((px + 0.7, base), (px, (base + top) / 2)), ((px, (base + top) / 2), (px - 0.6, top - 0.05)), ((px, (base + top) / 2), (px + 0.6, top - 0.05))):
            P.tube([Vector((a[0], 0, a[1])), Vector((b[0], 0, b[1]))], 0.035, H('#2A2422'), 5)
        P.box(F(px, 0, top - 0.05), 1.5, 0.25, 0.06, {'front': H('#C9C6C0')})
    return P.build()

coaches = [coach('coach_0', 0, cab=True)] + [coach(f'coach_{i}', i) for i in range(1, 4)]
for i, c in enumerate(coaches): c.location = (i * (L + 0.9), 0, 0)
bpy.ops.object.select_all(action='DESELECT')
for c in coaches: c.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'train.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                          export_vertex_color='ACTIVE', export_normals=False, export_texcoords=False, export_materials='EXPORT')
print('wrote train.glb', os.path.getsize(os.path.join(OUT, 'train.glb')), 'bytes', sum(len(c.data.vertices) for c in coaches), 'verts')
