# Chingari's poster city, built as ONE complete set in Blender (docs/design/NORTH-STAR.md, docs/VISION.md).
# Run: python3 tools/blender/city_set.py [--render]  ->  assets/models/city_set.glb, assets/models/city_set.json
#      --render also renders the poster camera (flat paint + ink lines) to compare side by side with his image.
#
# Like a film set built before the shot: the street with its shops, the split around the end building, the deep
# street under the bridge, the riveted bridge, and the hill climbing in tiers above it, every house from its own seed.
# Every face is painted ONE chosen solid colour, stored per face corner (attribute 'Col'); the alpha channel marks
# self-lit faces (bulbs, lit windows, shop interiors) so the game can glow them. Shading is not baked: the game lays the
# light over the picture as a gradient, the way his prompts ask ("the lighting can be a gradient... the colours of
# individual elements should not be shaded").
#
# Axes: x right, y forward (away from the camera, into the picture), z up. Metres. glTF turns y-forward into -z.
import sys, os, math, json, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
from mathutils import Vector, Matrix
from common import reset, OUT

RENDER = '--render' in sys.argv
from paint_kit import *

# =====================================================================================================================
# A house: built in a local frame whose front faces -y. Everything about it comes from its own seed.
# =====================================================================================================================
P_laundry = Painter('laundry')
def house(P, seed, M, w=None, d=None, floors=None, fh=None, wall=None, roof=None, lit=0.35, shop=False, balconies=True,
          front_only=False, gable_front=None, eave=None, style=None):
    r = random.Random(seed * 7919 + 13)
    floors = floors or 2 + r.randrange(3); fh = fh or 2.9 + r.random() * 0.5
    w = w or 4.5 + r.random() * 4.5; d = d or 5 + r.random() * 3
    wall = wall or r.choice(WALLS); side = side_of(wall, 0.72 + r.random() * 0.1)
    trim = r.choice([H('#F7F0DC'), H('#F3E3B8'), mul(wall, 0.7), H('#2B6FB3'), H('#7A4A22'), H('#F2C14A')])
    wood = r.choice(WOOD); shutter = r.choice([H(c) for c in ('#2F8F6A', '#2B6FB3', '#7A3D1F', '#9B5224', '#3C9FA0', '#C0392B', '#5A7A2A')])
    Ht = floors * fh
    L = lambda x, y, z: M @ Matrix.Translation((x, y, z))
    def bx(bw, bd, bh, cols, x, y, z, glow=False, rz=0.0):
        P.box(L(x, y, z) @ Matrix.Rotation(rz, 4, 'Z'), bw, bd, bh, cols if isinstance(cols, dict) else {'front': cols, 'side': mul(cols, 0.84), 'top': mul(cols, 1.05)}, glow)
    bx(w, d, Ht, {'front': wall, 'side': side, 'top': mul(wall, 0.85), 'back': side}, 0, 0, 0)
    bx(w + 0.06, d + 0.06, 0.35, {'front': mul(wall, 0.62), 'side': mul(side, 0.62)}, 0, 0, 0)          # plinth
    for f in range(1, floors):
        if r.random() < 0.7: bx(w + 0.08, d + 0.08, 0.16, {'front': trim, 'side': mul(trim, 0.85)}, 0, 0, f * fh - 0.08)
    nwin = max(1, round(w / (1.5 + r.random() * 0.9))); style = r.randrange(4) if style is None else style
    bal = set()
    if balconies and floors >= 2 and r.random() < 0.75: bal.add(1 + r.randrange(floors - 1))
    if balconies and floors >= 3 and r.random() < 0.45: bal.add(floors - 1)
    fy = -d / 2
    for f in range(1 if shop else 0, floors):
        for i in range(nwin):
            wx = -w / 2 + (i + 0.5) * w / nwin + (r.random() - 0.5) * 0.15
            ww = 0.55 if style == 3 else 0.8 + r.random() * 0.25; wh = 1.6 if style == 2 else 1.15 + r.random() * 0.2
            wz = f * fh + 0.95 - (0.2 if style == 2 else 0)
            on = r.random() < lit
            bx(ww + 0.18, 0.08, wh + 0.18, {'front': trim, 'side': mul(trim, 0.8)}, wx, fy - 0.02, wz - 0.09)
            bx(ww, 0.06, wh, r.choice(LIT) if on else r.choice(DARKWIN), wx, fy - 0.05, wz, glow=on)
            bx(ww + 0.3, 0.22, 0.09, {'front': mul(trim, 0.9), 'side': mul(trim, 0.75)}, wx, fy - 0.1, wz - 0.21)
            if style == 0 or (style == 2 and r.random() < 0.5):
                op = r.random()
                for sg in (-1, 1):
                    if op < 0.3: bx(ww / 2, 0.05, wh, {'front': shutter, 'side': mul(shutter, 0.7)}, wx + sg * ww / 4, fy - 0.09, wz)
                    else:
                        ang = sg * (0.35 if op < 0.7 else 1.2)
                        hx = wx + sg * ww / 2
                        P.box(L(hx, fy - 0.08, wz) @ Matrix.Rotation(-ang, 4, 'Z') @ Matrix.Translation((sg * ww / 4, 0, 0)), ww / 2, 0.05, wh,
                              {'front': shutter, 'side': mul(shutter, 0.7)})
            if style == 1:
                for k in range(1, 5): bx(0.03, 0.03, wh, H('#3A3030'), wx - ww / 2 + k * ww / 5, fy - 0.1, wz)
            if r.random() < 0.45:
                bx(ww + 0.4, 0.5, 0.07, {'front': mul(wall, 0.65), 'side': mul(wall, 0.55), 'top': r.choice([H('#9AA3A8'), H('#C2522F'), H('#8A6A4A')])}, wx, fy - 0.26, wz + wh + 0.15)
        if f in bal:
            bz = f * fh + 0.18; bd = 0.95 + r.random() * 0.3
            bx(w + 0.2, bd, 0.14, {'front': wood, 'side': mul(wood, 0.8), 'top': mul(wood, 1.1)}, 0, fy - bd / 2, bz)
            bx(w + 0.2, 0.08, 0.08, wood, 0, fy - bd, bz + 0.95)
            nb = round((w + 0.2) / 0.22)
            for k in range(nb + 1): bx(0.05, 0.05, 0.85, mul(wood, 1.18), -w / 2 - 0.1 + k * (w + 0.2) / nb, fy - bd, bz + 0.12)
            for sg in (-1, 1): bx(0.1, 0.1, fh - 0.2, wood, sg * (w / 2 + 0.05), fy - bd, bz)
            bx(w + 0.6, bd + 0.4, 0.06, {'front': mul(wood, 0.9), 'side': mul(wood, 0.7), 'top': r.choice([H('#9AA3A8'), H('#A8806A'), H('#C2522F')])}, 0, fy - bd / 2 - 0.1, bz + fh - 0.3)
            lx = -w / 2 + 0.2
            while lx < w / 2 - 0.4:
                cw = 0.35 + r.random() * 0.5; ch = 0.4 + r.random() * 0.5
                if r.random() < 0.8:      # laundry goes in its own mesh, so the game can let it sway in the breeze
                    c_ = r.choice(CLOTH); P_laundry.box(L(lx + cw / 2, fy - bd - 0.06, bz + 0.95 - ch + 0.05), cw, 0.03, ch, {'front': c_, 'side': mul(c_, 0.84), 'top': mul(c_, 1.05)})
                lx += cw + 0.08 + r.random() * 0.3
    roof = roof or r.choice(['tile', 'tile', 'tin', 'tin', 'flat'])
    top = Ht
    if roof == 'flat':
        bx(w + 0.1, d + 0.1, 0.7, {'front': mul(wall, 0.92), 'side': mul(side, 0.92), 'top': mul(wall, 0.55)}, 0, 0, top)
        for k in range(r.randrange(3) if r.random() < 0.85 else 0):
            tx = (r.random() - 0.5) * (w - 1.5); ty = (r.random() - 0.5) * (d - 1.5)
            P.cyl(L(tx, ty, top + 0.65), 0.55, 1.1, r.choice([H('#2A2A2E'), H('#2A2A2E'), H('#8A8F94'), H('#2D4A7A')]))
            bx(1.1, 1.1, 0.3, H('#6A6A6A'), tx, ty, top + 0.35)
        if r.random() < 0.5:
            mw = 1.8 + r.random(); mx = (r.random() - 0.5) * (w - mw)
            bx(mw, 1.8, 2.2, {'front': mul(wall, 1.05), 'side': mul(side, 1.05)}, mx, d / 4, top + 0.7)
            bx(mw + 0.3, 2.1, 0.08, {'front': H('#8A6A4A'), 'side': H('#7A5A3A'), 'top': r.choice(TIN)}, mx, d / 4, top + 2.9)
        roof_top = top + 0.7
    else:
        tile = roof == 'tile'; col = r.choice(TILE if tile else TIN)
        gf = gable_front if gable_front is not None else (r.random() < 0.4)
        if gf:   # turn the roof so its triangular gable faces the street (ridge running back from the front)
            M = M @ Matrix.Rotation(math.pi / 2, 4, 'Z'); w, d = d, w
        over = eave if eave is not None else 0.35 + r.random() * 0.2; hw = w / 2 + over; hd = d / 2 + over; rise = hd * (0.5 if tile else 0.32)
        rows = 7 if tile else 6
        for sg in (1, -1):
            for i in range(rows):
                t0, t1 = i / rows, (i + 1) / rows
                y0, y1 = sg * hd * (1 - t0), sg * hd * (1 - t1); z0, z1 = rise * t0, rise * t1
                c = (mul(col, 0.9) if i % 2 else col) if tile else (mix(col, RUST, 0.55 + r.random() * 0.3) if r.random() < 0.25 else mul(col, 0.93) if i % 2 else col)
                lip = 0.06 if tile else 0.02
                pts = [(-hw, y0, z0 - lip + top), (hw, y0, z0 - lip + top), (hw, y1, z1 + top), (-hw, y1, z1 + top)]
                pts = [M @ Vector(p) for p in pts]
                P.poly(pts if sg < 0 else pts[::-1], c)
                P.poly((pts[::-1] if sg < 0 else pts), mul(c, 0.6))        # underside of the eave
        for sg in (-1, 1):
            pts = [M @ Vector(p) for p in ((sg * w / 2, -d / 2, top), (sg * w / 2, d / 2, top), (sg * w / 2, 0, top + rise * 0.92))]
            P.poly(pts if sg > 0 else pts[::-1], side)
        if r.random() < 0.3: P.cyl(L((r.random() - 0.5) * w * 0.5, 0, top + rise * 0.6), 0.45, 0.9, r.choice([H('#2A2A2E'), H('#8A8F94')]))
        roof_top = top + rise
    if r.random() < 0.45:
        ax = (r.random() - 0.5) * w * 0.6; ah = 2.5 + r.random() * 2
        bx(0.06, 0.06, ah, H('#3A3A3A'), ax, 0, roof_top)
        for k in range(3): bx(1.2 - k * 0.3, 0.04, 0.04, H('#3A3A3A'), ax, 0, roof_top + ah - 0.2 - k * 0.35)
    if r.random() < 0.6: bx(0.1, 0.1, Ht, mul(wall, 0.5), (1 if r.random() < 0.5 else -1) * (w / 2 - 0.1), fy - 0.06, 0)
    for k in range(r.randrange(1, 4)):     # rust and damp streaks running down from the eaves (painted solid, like the poster)
        sw_ = 0.08 + r.random() * 0.12; sh_ = 0.8 + r.random() * 1.6
        bx(sw_, 0.02, sh_, mix(wall, RUST, 0.45 + r.random() * 0.2), (r.random() - 0.5) * (w - 0.6), fy - 0.035, Ht - sh_)
    return dict(w=w, d=d, H=Ht, top=roof_top, wall=wall, side=side)

# =====================================================================================================================
# The set
# =====================================================================================================================
# ---- the poster camera, and a helper that says how high something must be to land at a given height in the picture ----
CAM = dict(pos=[0, -6.7, 2.0], pitch_deg=15.5, vfov_deg=62, aspect=9 / 16)
def screen_y(y, z):
    th = math.radians(CAM['pitch_deg']); t2 = math.tan(math.radians(CAM['vfov_deg'] / 2))
    dy, dz = y - CAM['pos'][1], z - CAM['pos'][2]; fwd = dy * math.cos(th) + dz * math.sin(th); up = -dy * math.sin(th) + dz * math.cos(th)
    return (1 - up / fwd / t2) / 2
def z_at(y, target):          # height at depth y that appears at picture height target (0 top, 1 bottom)
    lo, hi = -50.0, 400.0
    for _ in range(60):
        m = (lo + hi) / 2
        lo, hi = (m, hi) if screen_y(y, m) > target else (lo, m)
    return (lo + hi) / 2

reset()
SIGNS = []        # every signboard: a quad with its own UVs; the game paints its lettering (Devanagari needs the browser)
def sign_quad(name, M, w, h, text_hi, text_en, bg, fg, font='rozha'):
    me = bpy.data.meshes.new(name)
    pts = [M @ Vector(p) for p in ((-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h))]
    me.from_pydata(pts, [], [(0, 1, 2, 3)]); me.update()
    uv = me.uv_layers.new(name='UVMap')
    for li, (u, v) in zip(me.polygons[0].loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[li].uv = (u, v)
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
    for li in me.polygons[0].loop_indices: at.data[li].color = (*bg, 1.0)
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); me.materials.append(bpy.data.materials.get('paint') or make_paint_material())
    SIGNS.append(dict(name=name, w=w, h=h, hi=text_hi, en=text_en, bg='#%02x%02x%02x' % tuple(int(c * 255) for c in bg), fg=fg, font=font))
    return ob

STREET_HW = 5.0            # half width of the street, wall to wall
P_ground = Painter('ground')
# the road: lavender-brown with darker patches, no pavements; the split around the end building far down
road = H('#9C8A80')    # warm dusty road (his image)
for i in range(45):
    y0, y1 = -8 + i * 2.2, -8 + (i + 1) * 2.2
    c = mul(road, 0.94) if i % 3 == 0 else road
    P_ground.poly([(-STREET_HW, y0, 0), (STREET_HW, y0, 0), (STREET_HW, y1, 0), (-STREET_HW, y1, 0)], c)
rr = random.Random(5)
for k in range(28):   # patches, oil stains, a manhole
    cx, cy = (rr.random() - 0.5) * 6.5, rr.random() * 60; s = 0.4 + rr.random() * 1.4
    P_ground.poly([(cx - s, cy - s * 0.6, 0.01), (cx + s, cy - s * 0.5, 0.01), (cx + s * 0.8, cy + s * 0.6, 0.01), (cx - s * 0.9, cy + s * 0.5, 0.01)], mul(road, 0.86 + rr.random() * 0.1))
P_ground.cyl(frame(1.2, 14, 0.0), 0.35, 0.02, H('#5E5458'), 16)
# beyond the split: the two arms of the road turn left and right around the end building
for sg in (-1, 1):     # the two arms turning away beside the end building
    P_ground.poly([(sg * STREET_HW, 89, 0), (sg * 20, 89, 0), (sg * 20, 97, 0), (sg * STREET_HW, 97, 0)][::(1 if sg > 0 else -1)], mul(road, 0.97))
ground = P_ground.build()

# ---- L1: the near buildings with shops (left and right), fronts facing the street ----
SHOP_NAMES = [   # every name invented
    ('ईराणी कॅफे', 'IRANI CAFE & BAKERY', H('#F2E2A8'), '#C0251A'), ('बॉम्बे स्टोअर्स', 'BOMBAY GENERAL STORES', H('#2D57A8'), '#FFFFFF'),
    ('शर्मा टेलर्स', 'SHARMA TAILORS', H('#F4D03F'), '#C0251A'), ('ताजा सोडा वॉटर', 'चहा आणि नाश्ता', H('#F4D03F'), '#C0251A'),
    ('लकी', 'LUCKY HAIR CUTTING SALOON', H('#F2E2A8'), '#2D57A8'), ('गणेश मेडिकल', 'GANESH MEDICAL', H('#3FA58C'), '#FFFFFF'),
    ('कमल रेडिओ', 'KAMAL RADIO HOUSE', H('#C0251A'), '#F4D03F'), ('नवीन फोटो स्टुडिओ', 'NAVIN PHOTO STUDIO', H('#F2E2A8'), '#1F6B3A'),
    ('महालक्ष्मी साडी', 'MAHALAXMI SAREE CENTRE', H('#F4D03F'), '#8E1F3A'), ('जय हिंद', 'JAI HIND CYCLE MART', H('#2D57A8'), '#F4D03F'),
    ('न्यू इंडिया स्टोअर्स', 'NEW INDIA STORES', H('#F2E2A8'), '#1F4FA0'), ('मास्टर टेलर्स', 'MASTER TAILORS', H('#3FA58C'), '#FFFFFF'),
    ('शिवाजी मेडिकल', 'SHIVAJI MEDICAL', H('#FFFFFF'), '#C0251A'), ('लकी', 'LUCKY HAIR CUTTING', H('#F4D03F'), '#2D57A8'),
]
P_near = Painter('near'); P_shop = Painter('shops')
AWN = [(H('#C0251A'), H('#F7F0DC')), (H('#2D57A8'), H('#F7F0DC')), (H('#F4D03F'), H('#F7F0DC')), (H('#2F8F6A'), H('#F7F0DC')), (H('#E56631'), H('#F4D03F'))]

def shopfront(P, M, w, h, seed, kind):
    """an open shop at ground level: a recess lit from inside, counter, shelves of goods, a striped awning, bulbs"""
    r = random.Random(seed)
    L = lambda x, y, z: M @ Matrix.Translation((x, y, z))
    inner = r.choice([H('#F3E3B8'), H('#F2D59A'), H('#E9CFA0')])
    P.box(L(0, 0.9, 0), w - 0.4, 1.8, h - 0.3, {'front': inner, 'side': mul(inner, 0.92), 'top': mul(inner, 0.9)}, glow=True)   # interior back
    for k in range(3):        # shelves with goods
        P.box(L(0, 1.6, 0.7 + k * 0.62), w - 0.7, 0.35, 0.05, {'front': H('#7A4A22')}, glow=True)
        x = -w / 2 + 0.5
        while x < w / 2 - 0.5:
            gw = 0.15 + r.random() * 0.25
            P.box(L(x + gw / 2, 1.55, 0.75 + k * 0.62), gw, 0.2, 0.15 + r.random() * 0.3, {'front': r.choice(CLOTH + WALLS)}, glow=True)
            x += gw + 0.04
    # counter, with glass jars for the café
    P.box(L(0, 0.05, 0), w - 0.6, 0.7, 0.95, {'front': r.choice([H('#7A4A22'), H('#2D57A8'), H('#C0251A'), H('#3FA58C')]), 'side': H('#5A3A1E'), 'top': H('#D9CFC0')})
    if kind == 'cafe':
        for k in range(6):
            P.cyl(L(-w / 2 + 0.6 + k * (w - 1.2) / 5, 0.0, 0.95), 0.13, 0.32, H('#E8D9B0'), 10, top=H('#C0251A'), glow=True)
    # bare bulbs hanging at the front
    for k in range(r.randrange(2, 4)):
        bxp = -w / 2 + (k + 0.6) * w / 3.2
        P.box(L(bxp, -0.05, h - 0.9), 0.015, 0.015, 0.6, {'front': INK})
        P.cyl(L(bxp, -0.05, h - 1.02), 0.07, 0.14, H('#FFE7A0'), 8, glow=True)
    # the awning: striped canvas with a scalloped edge, sloping out over the street
    a, b = r.choice(AWN); n = max(4, round(w / 0.42)); dep = 1.2 + r.random() * 0.4; drop = 0.8
    for k in range(n):
        x0 = -w / 2 - 0.1 + k * (w + 0.2) / n; x1 = x0 + (w + 0.2) / n; c = a if k % 2 == 0 else b
        pts = [M @ Vector(p) for p in ((x0, 0, h + 0.4), (x1, 0, h + 0.4), (x1, -dep, h + 0.4 - drop), (x0, -dep, h + 0.4 - drop))]
        P.poly(pts, c); P.poly(pts[::-1], mix(c, H('#FFE7A0'), 0.22))     # the underside glows with the shop's light
        xm = (x0 + x1) / 2      # scallop
        sc = [M @ Vector(p) for p in ((x0, -dep, h + 0.4 - drop), (x1, -dep, h + 0.4 - drop), (xm, -dep - 0.01, h + 0.4 - drop - 0.22))]
        P.poly(sc, c); P.poly(sc[::-1], mix(c, H('#FFE7A0'), 0.22))

def street_side(sg, seeds, start_y, end_y, P, names, heights, looks=()):
    """one side of the near street: a run of different buildings fronting the street, shops below"""
    y = start_y; i = 0
    while y < end_y:
        r = random.Random(seeds + i * 31)
        w = 4.5 + r.random() * 3.0; d = 7.0
        floors = heights[i % len(heights)]
        cy = y + w / 2
        # the poster turns the near shopfronts toward the viewer: each front is splayed a little toward the camera,
        # most near the camera and less further in, so the signs read nearly face-on (like his image)
        splay = 0.42 * max(0.0, 1 - (cy - 4) / 24) + (r.random() - 0.5) * 0.08
        rz = -sg * (math.pi / 2 - splay)
        Ms = frame(sg * (STREET_HW + 0.3 * math.sin(splay) * w), cy, 0, rz)
        M = Ms @ Matrix.Translation((0, d / 2, 0))     # local front (-y) faces the street, turned toward us
        lk = looks[i] if i < len(looks) else {}
        info = house(P, seeds + i * 101, M, w=w + 0.6, d=d, floors=floors, fh=3.0 + r.random() * 0.3, shop=True, lit=0.4,
                     balconies=lk.get('balconies', False), wall=lk.get('wall'), roof=lk.get('roof'), eave=lk.get('eave'), gable_front=lk.get('gable'), style=lk.get('style'))
        shopfront(P_shop, Ms @ Matrix.Translation((0, 0, 0)), w - 0.3, 2.9, seeds + i * 7, 'cafe' if (i == 0 and sg < 0) else 'shop')
        if i < len(names):
            hi, en, bg, fg = names[i]
            sw = min(w - 0.1, 3.6 + r.random() * 1.2); sh = 1.5 + r.random() * 0.4
            sign_quad(f'sign_{"L" if sg < 0 else "R"}{i}', Ms @ Matrix.Translation(((r.random() - 0.5) * (w - sw), -0.25 - r.random() * 0.3, 3.45 + r.random() * 0.3)) @ Matrix.Rotation(sg * 0.42, 4, 'Z'), sw, sh, hi, en, bg, fg)
        y += w + 0.05 + (r.random() * 0.6 if r.random() < 0.3 else 0)
        i += 1
# his image: on the left a big orange house with wooden shutters and laundry, then a turquoise one under a tiled roof;
# on the right a cream-ochre house under tiles. The rest stay each their own.
street_side(-1, 1000, 3.0, 19.0, P_near, [SHOP_NAMES[i] for i in (2, 4, 6, 8)], [3, 2, 2, 2, 2],
            [dict(wall=H('#E07A3A'), roof='tile', eave=0.45, balconies=True, gable=False, style=0), dict(wall=H('#4FB3A0'), roof='flat', eave=0.3, gable=False, balconies=True)])
street_side(1, 2000, 3.0, 19.0, P_near, [SHOP_NAMES[i] for i in (1, 5, 7, 9)], [1, 2, 2, 2, 2], [dict(wall=H('#E9C27A'), roof='tile', eave=0.7, balconies=True, gable=False)])   # the fourth house down was 3 storeys; dropped so the train runs to the frame edge (design R19)
near = P_near.build(); shops = P_shop.build()

# ---- what spills onto the road right beside the car (his image: no pavement; counters, stalls and crates at both
# frame edges, under canvas canopies on bamboo poles) ----
P_sp = Painter('spill')
def canopy(P, x0, x1, y0, y1, z_in, z_out, a, b, sg):
    """a striped canvas canopy sloping down toward the road, with a scalloped front edge and bamboo poles"""
    n = max(4, round((y1 - y0) / 0.45))
    for k in range(n):
        ya = y0 + k * (y1 - y0) / n; yb = ya + (y1 - y0) / n; c = a if k % 2 == 0 else b
        pts = [Vector(p) for p in ((x0, ya, z_in), (x0, yb, z_in), (x1, yb, z_out), (x1, ya, z_out))]
        if sg > 0: pts = pts[::-1]
        P.poly(pts, c); P.poly(pts[::-1], mix(c, H('#FFE7A0'), 0.25))
        sc = [Vector((x1, ya, z_out)), Vector((x1, yb, z_out)), Vector((x1, (ya + yb) / 2, z_out - 0.22))]
        P.poly(sc, c); P.poly(sc[::-1], c)
    for yy in (y0 + 0.1, y1 - 0.1): P.cyl(frame(x1, yy, 0), 0.05, z_out, H('#B08A4A'), 6)
def jar_counter(P, M, w, r):
    """the Irani cafe's glass-fronted counter: tiers of big jars with red lids, biscuits and rusk inside"""
    L = lambda x, y, z: M @ Matrix.Translation((x, y, z))
    P.box(L(0, 0, 0), w, 0.8, 0.85, {'front': H('#2F8F8A'), 'side': H('#25706C'), 'top': H('#E9E2CF')})
    P.box(L(0, -0.42, 0.12), w - 0.1, 0.04, 0.6, {'front': H('#F2D59A')}, glow=True)          # the lit glass front
    for tier, (yy, zz) in enumerate(((-0.15, 0.85), (0.15, 1.17))):
        if tier: P.box(L(0, yy, zz - 0.06), w - 0.2, 0.36, 0.06, {'front': H('#7A4A22')})
        n = 4
        for k in range(n):
            jx = -w / 2 + 0.35 + k * (w - 0.7) / (n - 1)
            fill = r.choice([H('#D9A05A'), H('#D9A05A'), H('#E5197A'), H('#F2B632')])   # biscuits, pink and yellow sweets
            P.cyl(L(jx, yy, zz), 0.15, 0.2, fill, 12, glow=True)                       # the glass jar: its fill...
            P.cyl(L(jx, yy, zz + 0.2), 0.15, 0.1, H('#CFE0E0'), 12, glow=True)          # ...the clear glass above it...
            P.cyl(L(jx, yy, zz + 0.3), 0.11, 0.05, H('#CFE0E0'), 12, glow=True)         # ...a round shoulder...
            P.cyl(L(jx, yy, zz + 0.35), 0.12, 0.06, r.choice([H('#C0251A'), H('#B8862E')]), 12, glow=True)   # ...and a red or brass lid
def crates(P, x, y, n, r):
    z = 0.0
    for k in range(n):
        c = r.choice([H('#9B6A32'), H('#8A5A28'), H('#B07A3A')])
        P.box(frame(x + (r.random() - 0.5) * 0.15, y, z, (r.random() - 0.5) * 0.3), 0.75, 0.55, 0.45, {'front': c, 'side': mul(c, 0.85), 'top': mul(c, 1.1)})
        for kk in range(3): P.box(frame(x, y - 0.29, z + 0.08 + kk * 0.14), 0.76, 0.02, 0.04, {'front': mul(c, 0.7)})
        z += 0.45
rs = random.Random(4242)
# left: the cafe's jar counter out on the road, crates of soda bottles, a bench, under a red-and-cream canopy
# lit shopfronts at both lower corners (design R6): the cafe's interior with shelves of jars and bulbs behind its counter
# on the left, a provision store on the right, each under its own striped awning, under the hero signs
shopfront(P_sp, frame(-4.75, 4.6, 0, math.pi / 2 - 0.55), 6.4, 2.9, 7101, 'cafe')
shopfront(P_sp, frame(4.75, 4.9, 0, -(math.pi / 2 - 0.55)), 6.0, 2.9, 7102, 'shop')
jar_counter(P_sp, frame(-2.7, 3.0, 0, -0.55), 2.4, rs)
for k in range(2):   # two bare bulbs hanging over the cafe counter
    P_sp.box(frame(-3.0 + k * 0.9, 3.2 + k * 0.4, 2.0), 0.02, 0.02, 0.9, {'front': INK})
    P_sp.cyl(frame(-3.0 + k * 0.9, 3.2 + k * 0.4, 1.88), 0.1, 0.16, H('#FFE7A0'), 8, glow=True)
# (no crate stack at the lower left: the cafe's lit interior shows there, design R7)
for k in range(3): P_sp.cyl(frame(-2.9 + k * 0.3, 5.4, 2.2), 0.07, 0.14, H('#FFE7A0'), 8, glow=True)
P_sp.box(frame(-2.6, 7.0, 0, -0.2), 1.6, 0.4, 0.45, {'front': H('#7A4A22'), 'top': H('#9B6A32')})          # a bench
# right: the cook's stall, a steel table with a big kadhai on the flame, vessels, a kettle, sacks and a bucket, under blue

T = frame(2.9, 5.2, 0, 0.45)
P_sp.box(T, 2.2, 1.0, 0.85, {'front': H('#3A78B8'), 'side': H('#2E5F92'), 'top': H('#C2C8CC')})   # a blue-painted stall with a steel top
P_sp.cyl(T @ Matrix.Translation((-0.4, 0, 0.85)), 0.22, 0.18, H('#2A2A2E'))                             # the stove
P_sp.cyl(T @ Matrix.Translation((-0.4, 0, 1.03)), 0.42, 0.12, H('#3A3430'), 14, top=H('#E8A040'))      # the kadhai, oil hot
for k in range(3): P_sp.cyl(T @ Matrix.Translation((0.25 + k * 0.28, 0.15, 0.85)), 0.12, 0.22 + k * 0.05, H('#C9CED2'), 10, top=H('#E8D9B0'))
P_sp.cyl(T @ Matrix.Translation((0.7, -0.25, 0.85)), 0.12, 0.22, H('#B8862E'), 10, top=H('#D4A84A'))  # the brass tea kettle
for k, c in enumerate((H('#C0251A'), H('#2F8F6A'), H('#F2B632'))):   # tins of tea, sugar and biscuits
    P_sp.box(T @ Matrix.Translation((0.95, 0.25 - k * 0.22, 0.85)), 0.18, 0.18, 0.26 + k * 0.04, {'front': c, 'side': mul(c, 0.8), 'top': H('#C9CED2')})
P_sp.box(T @ Matrix.Translation((0, -0.52, 0.3)), 2.2, 0.03, 0.22, {'front': H('#F2B632')})           # a painted yellow stripe
P_sp.box(T @ Matrix.Translation((0, -0.53, 0.36)), 1.4, 0.03, 0.1, {'front': H('#C0251A')})            # and a red line through it
for k in range(3): P_sp.cyl(frame(3.3 + (rs.random() - 0.5) * 0.3, 2.6 + k * 0.6, 0), 0.28, 0.62, H('#C8B48A'), 10, top=rs.choice([H('#F2E2B0'), H('#E8C060'), H('#D9A040')]))   # gunny sacks of rice, dal, sugar
P_sp.cyl(frame(2.3, 3.3, 0), 0.2, 0.38, H('#2D57A8'), 10)                                               # a bucket
crates(P_sp, 3.2, 7.6, 2, rs)
for k in range(2): P_sp.cyl(frame(2.8 + k * 0.6, 6.2, 2.15), 0.07, 0.14, H('#FFE7A0'), 8, glow=True)
# the two hero signs of his image stand on the canopies' front edges, facing us: the Irani cafe on the left, the soda
# and tea stall on the right (big, cream and yellow, the first things the eye reads)
for nm, (hi, en, bg, fg), x, y, rz, w_ in (('sign_LC', SHOP_NAMES[0], -2.6, 7.6, 0.26, 2.6), ('sign_RC', SHOP_NAMES[3], 2.75, 6.6, -0.26, 2.5)):
    sign_quad(nm, frame(x, y, 3.05, rz), w_, 1.35, hi, en, bg, fg)
    for sx in (-1, 1): P_sp.box(frame(x + sx * w_ * 0.42, y + 0.08, 2.4, rz), 0.07, 0.07, 0.75, {'front': H('#3A3A3A')})   # its iron legs
spill = P_sp.build()


# ---- L2: the deep street under the bridge, smaller and warmer, ending at the split building ----
P_deep = Painter('deep')
for sg, base in ((-1, 3000), (1, 4000)):
    y = 22.5; i = 0
    while y < 88:      # the deep street runs on to the vanishing point (design R16), the split building far down at 93
        r = random.Random(base + i)
        w = 3.8 + r.random() * 2.5
        M = frame(sg * (STREET_HW + 3.0), y + w / 2, 0, -sg * math.pi / 2)
        fl = 3 + r.randrange(2) + (1 if y > 40 else 0)
        house(P_deep, base + i * 17, M, w=w, d=6.0, floors=fl, fh=2.9, shop=True, lit=0.55)
        Ms = frame(sg * STREET_HW, y + w / 2, 0, -sg * math.pi / 2)
        shopfront(P_deep, Ms, w - 0.3, 2.8, base + i * 3, 'shop')
        if r.random() < 0.6:   # a small blade sign hanging off the wall over the street, painted solid (design R6)
            bc = r.choice([H('#F4D03F'), H('#C0251A'), H('#2D57A8'), H('#F2E2A8'), H('#3FA58C')])
            bz = 4.2 + r.random() * 1.8; byy = y + w * (0.3 + r.random() * 0.4)
            P_deep.box(frame(sg * (STREET_HW - 0.7), byy, bz, 0), 1.3, 0.1, 0.9, {'front': bc, 'side': mul(bc, 0.8)})
            P_deep.box(frame(sg * (STREET_HW - 0.7), byy, bz + 0.25, 0), 1.1, 0.12, 0.12, {'front': r.choice([H('#FFFFFF'), H('#1A1412')])})
            P_deep.box(frame(sg * (STREET_HW - 0.05), byy, bz + 0.95, 0), 1.4, 0.05, 0.05, {'front': H('#3A3A3A')})
        y += w + 0.05; i += 1
# the end building that splits the street: three storeys straddling the far end, facing straight down the street
house(P_deep, 5150, frame(0, 93.5, 0, 0), w=12.0, d=7, floors=5, fh=3.0, wall=H('#E8C98A'), roof='tile', shop=True, lit=0.6)
shopfront(P_deep, frame(0, 90.0, 0, 0), 11.2, 2.9, 5151, 'shop')
for sg, ly in ((-1, 30.0), (1, 41.0)):     # cast-iron lamp posts with sodium lanterns down the deep street
    P_deep.cyl(frame(sg * (STREET_HW - 0.5), ly, 0), 0.09, 5.4, H('#2A3A34'), 8)
    P_deep.box(frame(sg * (STREET_HW - 0.9), ly, 5.3), 0.9, 0.08, 0.08, {'front': H('#2A3A34')})
    P_deep.cyl(frame(sg * (STREET_HW - 1.3), ly, 4.85), 0.2, 0.45, H('#FFC85A'), 8, top=H('#2A3A34'), glow=True)
# painted boards on the deep street's walls, turned a little toward us so they read (design R17: a general store, a
# tailor, a medical shop and a Lucky sign mid-street, as in his image)
for k, (sg, yy) in enumerate(((-1, 30.0), (1, 35.0), (-1, 42.0), (1, 50.0))):   # hung out over the street on iron brackets, facing us
    hi, en, bg, fg = SHOP_NAMES[10 + k]
    bx_ = sg * (STREET_HW - 1.9)
    sign_quad(f'sign_D{k}', frame(bx_, yy, 4.3, 0), 2.6, 1.15, hi, en, bg, fg)
    P_deep.box(frame(sg * (STREET_HW - 0.6), yy + 0.05, 5.5, 0), 2.6, 0.06, 0.06, {'front': H('#3A3A3A')})
    for sx in (-1, 1): P_deep.box(frame(bx_ + sx * 1.0, yy + 0.05, 5.45), 0.03, 0.03, 0.05 + 0.05, {'front': H('#3A3A3A')})
deep = P_deep.build()

# ---- L3: the bridge, a riveted plate girder across the frame on brick abutments, with the overhead wire masts ----
P_br = Painter('bridge')
BY = 21.0; BZ0, BZ1 = round(z_at(BY - 1.6, 0.60), 2), round(z_at(BY - 1.6, 0.55), 2)   # the deck spans y 0.55-0.60 in the poster
steel, steel_d, under = H('#8C8A88'), H('#76736F'), H('#5D5650')
TRAIN_SCALE = 1.3       # the rake is drawn big, the hero of the picture (design R5: about a tenth of the picture's height)
GH = 3.66 / 2 * TRAIN_SCALE + 0.35     # the girders stand just outside the (scaled) coaches
for gy in (BY - GH, BY + GH):        # two main girders
    P_br.box(frame(0, gy, BZ0), 60, 0.5, BZ1 - BZ0, {'front': steel, 'side': steel_d, 'top': mul(steel, 1.05), 'under': under})
    for k in range(-30, 31):           # stiffener ribs, with rivet rows read as small bumps
        x = k * 1.0
        P_br.box(frame(x, gy - 0.29, BZ0 + 0.05), 0.09, 0.08, BZ1 - BZ0 - 0.1, {'front': mul(steel, 0.92), 'side': steel_d})
        for z in (BZ0 + 0.18, BZ1 - 0.18):
            P_br.box(frame(x + 0.5, gy - 0.27, z - 0.03), 0.05, 0.04, 0.05, {'front': mul(steel, 1.12)})
    P_br.box(frame(0, gy - 0.3, BZ1 - 0.18), 60, 0.12, 0.18, {'front': mul(steel, 1.08), 'side': steel_d})   # top flange
    P_br.box(frame(0, gy - 0.3, BZ0), 60, 0.12, 0.16, {'front': mul(steel, 0.95), 'side': steel_d})        # bottom flange
# a through girder: the track runs low between the two plate girders, so the girders hide the wheels and the train
# sits down in the bridge the way his image shows it
RAIL = BZ0 + 0.6
P_br.box(frame(0, BY, BZ0 + 0.1), 60, 2 * GH, 0.25, {'front': under, 'top': H('#6E6A64'), 'under': under})   # deck
for x in range(-30, 31):               # sleepers and rails
    P_br.box(frame(x, BY, RAIL - 0.2), 0.25, 2 * GH - 0.8, 0.12, {'front': H('#5A3A1E')})
for rx in (-0.72 * TRAIN_SCALE / 1.25, 0.72 * TRAIN_SCALE / 1.25):
    P_br.box(frame(0, BY + rx, RAIL - 0.12), 60, 0.07, 0.12, {'front': H('#4A4A4A'), 'top': H('#C9C6C0')})
for sg in (-1, 1):                     # brick abutments where the bridge lands either side of the street
    P_br.box(frame(sg * (STREET_HW + 1.6), BY, 0), 2.8, 2 * GH + 1.4, BZ0, {'front': H('#B4553A'), 'side': H('#93402C'), 'top': H('#7A3A28')})
    for k in range(int(BZ0 / 0.3)):    # brick courses as lines
        if k % 2 == 0: P_br.box(frame(sg * (STREET_HW + 1.6), BY - GH - 0.71, k * 0.3), 2.82, 0.02, 0.03, {'front': H('#93402C')})
WIRE_Z = RAIL + (6.35 / 1.25) * TRAIN_SCALE            # the contact wire: where the (poster-sized, x1.25) train's pantograph touches
for x in (-17, 24):            # overhead wire masts, kept off the coaches' side (design R5) (portal frames) carrying the catenary
    for yy in (BY - GH - 0.7, BY + GH + 0.7): P_br.box(frame(x, yy, BZ1), 0.25, 0.25, WIRE_Z - BZ1 + 1.2, {'front': H('#6F6A64'), 'side': H('#5A5550')})
    P_br.box(frame(x, BY, WIRE_Z + 1.0), 0.25, 2 * GH + 1.7, 0.3, {'front': H('#6F6A64'), 'side': H('#5A5550')})
for wz in (WIRE_Z, WIRE_Z + 0.45):      # contact wire and catenary
    P_br.tube([Vector((-30, BY, wz)), Vector((30, BY, wz))], 0.025, INK, 4)
bridge = P_br.build()
# his image sees the bridge and the train at a slight angle: the left end comes toward us, so the cab's front face shows
# as it arrives, and the side of the rake runs away to the right. Turn the whole bridge about the street's centre line.
BRIDGE_YAW = 7.0          # nearly side-on, like his image: the cab shows as a narrow strip, the side runs across (design R19; was 16)
bridge.matrix_world = Matrix.Translation((0, BY, 0)) @ Matrix.Rotation(math.radians(BRIDGE_YAW), 4, 'Z') @ Matrix.Translation((0, -BY, 0))

# ---- L4-L6: the hill climbing in tiers above the bridge, every house its own ----
P_hill = [Painter('hill1'), Painter('hill2'), Painter('hill3')]
TIERS = [  # (painter, y of the house fronts, ground height, x range, (top in the poster), seed base)
    (P_hill[0], 38.0, z_at(38, 0.52), (-20, 22), 0.38, 6000),
    (P_hill[0], 45.0, z_at(45, 0.43), (-22, 24), 0.335, 6500),
    (P_hill[1], 52.0, z_at(52, 0.37), (-25, 27), 0.30, 7000),
    (P_hill[1], 60.0, z_at(60, 0.32), (-28, 30), 0.29, 7500),
    (P_hill[2], 70.0, z_at(70, 0.30), (-32, 34), 0.275, 8000),   # his skyline is jagged and sits lower: a third of the picture is sky
]
print('tiers', [(t[1], round(t[2], 1), round(z_at(t[1], t[4]), 1)) for t in TIERS], 'bridge', BZ0, BZ1)
terrace = H('#9C8C7A')
POLES = []          # tops of the top tier's leaning poles; sagging wires run between them
for ti, (P, ty, tz, (xa, xb), ytop, base) in enumerate(TIERS):
    # the terrace: a retaining wall and the ground behind it (the first tier leaves the deep street's corridor open)
    tcol = {'front': mul(terrace, 0.95 - ti * 0.03), 'side': mul(terrace, 0.8), 'top': H('#7E8A55')}
    # (no bare terrace walls: each house stands on its own tall stone plinth, and the houses overlap)
    hmax = z_at(ty, ytop) - tz           # how tall a house here may be to reach the poster's roofline
    x = xa; i = 0
    while x < xb:
        r = random.Random(base + i * 13)
        w = (6.0 + r.random() * 2.8) if ti < 2 else (5.2 + r.random() * 2.4) if ti == 2 else (4.6 + r.random() * 2.2)   # taller than wide, like his (design R12)   # 2-3x bigger houses (design R3)
        tower = ti in (2, 3) and r.random() < 0.16    # now and then a tall narrow tower among them
        if tower: w = 3.6 + r.random() * 1.2
        if r.random() < 0.12: x += 0.6 + r.random() * 1.5     # a gap now and then: a tree or a lane
        dy = (r.random() - 0.5) * 4.0; dz = (r.random() - 0.5) * 2.4
        if ti == 0:   # the first tier starts low, right behind the bridge, so nothing bare shows when the train has gone;
            dz = 0.0  # its houses simply have more storeys (none reaches down into the deep street's view)
            base_z = 9.6; tz_house = base_z
        else:
            tz_house = tz + dz
            P.box(frame(x + w / 2, ty + dy + 1, tz - 9 + dz), w, 7, 9.0, {'front': mul(terrace, 0.9 + r.random() * 0.1), 'side': mul(terrace, 0.75)})   # its plinth on the slope
        M = frame(x + w / 2, ty + dy, tz_house, (r.random() - 0.5) * 0.7)     # turned so two faces of each house show
        fh = 2.9 + r.random() * 0.4
        jag = (r.random() - 0.5) * 0.08 - (0.06 if tower else 0) - (0.05 if (ti == 1 and i in (1, 3)) else 0)   # roofs step like a slope; two clearly taller houses in the second tier           # each house finds its own height, so the roofline is jagged, never a band
        room = z_at(ty, ytop + jag) - tz_house
        fl = max(1 if ti >= 3 else 2, min(6 if (ti == 0 or tower) else 4, int((room - 1.5) / fh) - (1 if (r.random() < 0.45 and not tower) else 0)))
        info = house(P, base + i * 37, M, w=w, d=5.5 + r.random() * 2, floors=fl, fh=fh, lit=0.33, balconies=r.random() < 0.7,
                     roof='flat' if tower else r.choice(['tile', 'tile', 'tin']),
                     eave=0.7 + r.random() * 0.45)       # deep eaves, as in his image
        if r.random() < 0.3:     # a tree beside it
            tx = x + w + 0.8
            P.cyl(frame(tx, ty + dy + 1, tz), 0.18, 3.0, H('#5A3A1E'), 6)
            for k in range(3): P.cyl(frame(tx + (r.random() - 0.5), ty + dy + 1 + (r.random() - 0.5), tz + 2.6 + k * 0.7), 1.3 - k * 0.3, 1.0, H('#4E8A4A') if k % 2 else H('#3F7A3C'), 8)
            x += 1.6
        x += w + (0.15 if r.random() < 0.7 else 0.8)
        if ti == len(TIERS) - 1:   # the top tier breaks up against the sky: gaps with a tank on stilts, a tree or a leaning pole
            gap = 3.5 + r.random() * 4.0; gx = x + gap / 2; gz = tz + dz
            kind = r.choice(['tank', 'tree', 'pole'])
            if kind == 'tank':
                for sx_, sy_ in ((-0.8, -0.8), (0.8, -0.8), (-0.8, 0.8), (0.8, 0.8)): P.box(frame(gx + sx_, ty + sy_, gz), 0.15, 0.15, 6.5, {'front': H('#4A4442')})
                P.cyl(frame(gx, ty, gz + 6.5), 1.3, 2.2, H('#2A2A2E'), 12, top=H('#3A3A40'))
            elif kind == 'tree':
                P.cyl(frame(gx, ty, gz), 0.3, 4.5, H('#5A3A1E'), 6)
                for k in range(3): P.cyl(frame(gx + (r.random() - 0.5) * 1.5, ty + (r.random() - 0.5), gz + 4 + k * 1.2), 2.4 - k * 0.6, 1.4, H('#4E8A4A') if k % 2 else H('#3F7A3C'), 9)
            else:
                lean = (r.random() - 0.5) * 0.25
                P.box(frame(gx, ty, gz) @ Matrix.Rotation(lean, 4, 'Y'), 0.25, 0.25, 9.0, {'front': H('#5A4A3A')})
                P.box(frame(gx + math.sin(lean) * 8.6, ty, gz + 8.6), 2.2, 0.12, 0.12, {'front': H('#5A4A3A')})
                POLES.append(Vector((gx + math.sin(lean) * 8.6, ty, gz + 8.6)))
            x += gap
        i += 1
hills = [p.build() for p in P_hill]

# ---- wires, bunting and bulb strings across the street and between the hill houses ----
P_w = Painter('wires')
def sag(a, b, droop, n=14):
    return [a.lerp(b, t) - Vector((0, 0, droop * 4 * t * (1 - t))) for t in (i / n for i in range(n + 1))]
rw = random.Random(77)
for k in range(3):                       # power and phone lines across the street
    y = 3 + k * 5.5 + rw.random() * 2
    a = Vector((-STREET_HW - 0.2, y, 6.2 + rw.random() * 1.5)); b = Vector((STREET_HW + 0.2, y + rw.random() * 2 - 1, 6.0 + rw.random() * 1.5))
    P_w.tube(sag(a, b, 0.5 + rw.random() * 0.6), 0.015, INK, 4)
for k in range(0):                       # bunting across the street (none: his image keeps the street open to the sky)
    y = 6 + k * 7 + rw.random() * 2
    pts = sag(Vector((-STREET_HW, y, 5.6)), Vector((STREET_HW, y + 1, 5.4)), 0.8, 24)
    P_w.tube(pts, 0.012, INK, 3)
    for j in range(len(pts) - 1):
        a, b = pts[j], pts[j + 1]; m = (a + b) / 2 - Vector((0, 0, 0.32))
        P_w.poly([a, b, m], rw.choice(CLOTH)); P_w.poly([b, a, m], rw.choice(CLOTH))
# bunting and bulb strings: only four across the whole hill, each drooping deep from a house on one tier to a house on the
# next, at an angle (design R8: many level strings read as stripes)
def tier_point(ti, x):
    _, ty, tz, _, ytop, _ = TIERS[ti]
    yy = 33.0 + ti * 0.5     # strung in front of the whole hill so no house hides it; its height puts it at that tier's roofline in the picture
    return Vector((x * 0.7, yy, z_at(yy, ytop + 0.03 + rw.random() * 0.02)))   # just under that tier's roofline, so nothing in front hides it
for k, (ta, tb, xa_, xb_) in enumerate(((1, 2, -16, -2), (1, 3, 3, 16), (2, 3, 8, 20), (2, 4, -20, -6))):   # all above the train (design R9)
    a = tier_point(ta, xa_); b = tier_point(tb, xb_)
    sc = 1.1 + tb * 0.15
    pts = sag(a, b, 1.6 + rw.random() * 0.8, 22)
    P_w.tube(pts, 0.035 * sc, INK, 3)
    for j, p in enumerate(pts[1:-1]):
        if k % 2: P_w.cyl(frame(p.x, p.y, p.z - 0.12 * sc), 0.12 * sc, 0.2 * sc, rw.choice([H('#FFE070'), H('#FF6A5A'), H('#7AE0FF'), H('#9AFF7A'), H('#FF9AE0')]), 6, glow=True)
        else:
            m = p - Vector((0, 0, 0.5 * sc)); c = rw.choice(CLOTH)
            P_w.poly([p - Vector((0.28 * sc, 0, 0)), p + Vector((0.28 * sc, 0, 0)), m], c); P_w.poly([p + Vector((0.28 * sc, 0, 0)), p - Vector((0.28 * sc, 0, 0)), m], c)
for pa, pb in zip(POLES[:-1], POLES[1:]):     # sagging wires from pole to pole along the skyline
    if (pb - pa).length < 25: P_w.tube(sag(pa, pb, 1.5, 14), 0.06, INK, 3)
wires = P_w.build()

# =====================================================================================================================
# Export, and the notes the game needs (signs, the camera, where the bridge and the street are)
# =====================================================================================================================
laundry = P_laundry.build()
setobjs = [ground, near, shops, spill, deep, bridge, wires, laundry] + hills + [bpy.data.objects[s['name']] for s in SIGNS]
bpy.ops.object.select_all(action='DESELECT')
for o in setobjs: o.select_set(True)
os.makedirs(OUT, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'city_set.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=False, export_texcoords=True, export_materials='EXPORT')
meta = dict(signs=SIGNS, camera=CAM, bridge=dict(y=BY, yaw_deg=BRIDGE_YAW, z_under=BZ0, z_top=BZ1, rail=RAIL, wire=WIRE_Z), train_scale=TRAIN_SCALE, street_half_width=STREET_HW,
            note='Blender axes: x right, y forward, z up. In the game (glTF) a point (x, y, z) is at (x, z, -y).')
json.dump(meta, open(os.path.join(OUT, 'city_set.json'), 'w'), ensure_ascii=False, indent=1)
nverts = sum(len(o.data.vertices) for o in setobjs)
print('wrote city_set.glb', os.path.getsize(os.path.join(OUT, 'city_set.glb')), 'bytes,', nverts, 'verts,', len(SIGNS), 'signs')

if RENDER:   # the poster camera, flat paint and ink lines, to hold against his image
    scn = bpy.context.scene; scn.render.engine = 'CYCLES'; scn.cycles.samples = 4; scn.cycles.device = 'CPU'
    scn.render.resolution_x, scn.render.resolution_y = 540, 960
    scn.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); scn.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    stops = [(0.0, '#F7A93A'), (0.12, '#F39032'), (0.26, '#E1705F'), (0.40, '#AC729B'), (0.55, '#7C74A8'), (0.75, '#5878AB')]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*[c ** 2.2 for c in H(stops[0][1])], 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*[c ** 2.2 for c in H(stops[-1][1])], 1)
    for pos, c in stops[1:-1]: e = cr.elements.new(pos); e.color = (*[v ** 2.2 for v in H(c)], 1)
    nt.links.new(tc.outputs['Window'], sep.inputs[0]); mp = nt.nodes.new('ShaderNodeMapRange'); mp.inputs['From Min'].default_value = 0.25; mp.inputs['From Max'].default_value = 1.0
    nt.links.new(sep.outputs['Y'], mp.inputs['Value']); nt.links.new(mp.outputs['Result'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); bpy.context.collection.objects.link(cam); scn.camera = cam
    cam_d.sensor_fit = 'VERTICAL'; cam_d.angle = math.radians(CAM['vfov_deg']); cam.location = CAM['pos']
    cam.rotation_euler = (math.radians(90 + CAM['pitch_deg']), 0, 0)
    scn.render.use_freestyle = True; scn.render.line_thickness_mode = 'ABSOLUTE'; scn.render.line_thickness = 0.9
    fsx = scn.view_layers[0].freestyle_settings; fsx.crease_angle = math.radians(140)
    ls = fsx.linesets[0] if fsx.linesets else fsx.linesets.new('ink')
    ls.select_by_visibility = True; ls.select_by_edge_types = True
    for k in ('select_silhouette', 'select_border', 'select_crease'): setattr(ls, k, True)
    for k in ('select_contour', 'select_external_contour', 'select_material_boundary', 'select_edge_mark', 'select_suggestive_contour', 'select_ridge_valley'):
        if hasattr(ls, k): setattr(ls, k, False)
    if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('ink')
    ls.linestyle.color = INK
    scn.render.filepath = '/mnt/project-files/chingari-shots/poster/blender-preview.png'; os.makedirs(os.path.dirname(scn.render.filepath), exist_ok=True)
    bpy.ops.render.render(write_still=True); print('rendered', scn.render.filepath)
