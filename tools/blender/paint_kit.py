# Shared paint kit for Chingari's poster assets: solid colours per face (stored per face corner in 'Col'),
# the poster palette, and a Painter that collects faces into one mesh. Used by city_set.py and train.py.
import math, random
import bpy
from mathutils import Vector, Matrix
def H(h):  # '#rrggbb' or 0xRRGGBB -> (r, g, b) in 0..1, kept as sRGB numbers (the game paints them as they are)
    if isinstance(h, str): h = int(h.lstrip('#'), 16)
    return ((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)
def mul(c, k): return tuple(min(1, max(0, v * k)) for v in c)
def mix(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def side_of(c, k=0.76):
    """the chosen shadow-side colour: same pigment, a little umber, slightly warmer (never a plain grey darken)"""
    u = H('#5a3020'); s = mul(c, k); s = mix(s, u, 0.12); return (min(1, s[0] * 1.03), s[1], s[2] * 0.96)

# ---- the palette (docs/design/NORTH-STAR.md section 4) ----
WALLS = [H(c) for c in ('#E8B735', '#3FA1C4', '#D8553A', '#E56631', '#5FB29B', '#7CC3AE', '#E07A3A', '#4FB3A0', '#E8C98A',
                        '#EBC24A', '#C9A0A8', '#2FB7C4', '#E6604A', '#F28C3A', '#B98AD0', '#9AD04F', '#E9A3B0', '#4A8FD6', '#F3D9A0')]
TILE = [H(c) for c in ('#C2522F', '#B4402C', '#D0603A', '#A8452A')]
TIN = [H(c) for c in ('#A8806A', '#9A938A', '#8D9AA3', '#B0A49A')]
RUST = H('#8A4A2A')
WOOD = [H(c) for c in ('#8F6123', '#5A3A1E', '#7A4A22', '#9B5224')]
CLOTH = [H(c) for c in ('#E8413C', '#F6C445', '#3D8BD8', '#3FBF7F', '#F07AB4', '#FF8A2A', '#8E5BD6', '#FFFFFF', '#2EC4C4', '#D4384E')]
INK = H('#2A1A14'); LIT = [H(c) for c in ('#FFD27A', '#FFC85A', '#FFE29A')]; DARKWIN = [H(c) for c in ('#2A2230', '#3A2A2A', '#263040', '#30303A')]

class Painter:
    """collects faces with one colour each; becomes one mesh object"""
    def __init__(self, name): self.name = name; self.V = []; self.F = []; self.C = []
    def poly(self, pts, col, glow=False):
        i0 = len(self.V); self.V += [tuple(p) for p in pts]; self.F.append(tuple(range(i0, i0 + len(pts)))); self.C.append((*col, 0.5 if glow else 1.0))
    def box(self, M, w, d, h, cols, glow=False):
        """a box in a local frame M (Matrix 4x4). Local: x across, y depth (front face at -y), z up from the base.
        cols: front, side, top, under, back"""
        x0, x1, y0, y1, z0, z1 = -w / 2, w / 2, -d / 2, d / 2, 0, h
        P = [M @ Vector(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
        f, s, t = cols['front'], cols.get('side', cols['front']), cols.get('top', cols['front'])
        u, b = cols.get('under', mul(s, 0.75)), cols.get('back', f)
        for idx, c in (((0, 1, 5, 4), f), ((2, 3, 7, 6), b), ((1, 2, 6, 5), s), ((3, 0, 4, 7), s), ((4, 5, 6, 7), t), ((3, 2, 1, 0), u)):
            self.poly([P[i] for i in idx], c, glow)
    def cyl(self, M, r, h, col, seg=12, top=None, glow=False):
        ring0 = [M @ Vector((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), 0)) for k in range(seg)]
        ring1 = [M @ Vector((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), h)) for k in range(seg)]
        for k in range(seg):
            self.poly([ring0[k], ring0[(k + 1) % seg], ring1[(k + 1) % seg], ring1[k]], mul(col, 0.92 if k % 2 else 1.0), glow)
        self.poly(ring1, top or col, glow); self.poly(ring0[::-1], mul(col, 0.7), glow)
    def tube(self, pts, r, col, seg=5):
        for a, b in zip(pts[:-1], pts[1:]):
            d = (b - a); L = d.length
            if L < 1e-5: continue
            z = d.normalized(); x = z.orthogonal().normalized(); y = z.cross(x)
            M = Matrix((( x.x, y.x, z.x, a.x), (x.y, y.y, z.y, a.y), (x.z, y.z, z.z, a.z), (0, 0, 0, 1)))
            self.cyl(M, r, L, col, seg)
    def build(self):
        me = bpy.data.meshes.new(self.name); me.from_pydata(self.V, [], self.F); me.update()
        at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        for poly, c in zip(me.polygons, self.C):
            for li in poly.loop_indices: at.data[li].color = c
        ob = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(ob)
        mt = bpy.data.materials.get('paint') or make_paint_material(); me.materials.append(mt)
        return ob

def make_paint_material():
    m = bpy.data.materials.new('paint'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'Col'
    g = nt.nodes.new('ShaderNodeGamma'); g.inputs['Gamma'].default_value = 2.2
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(a.outputs['Color'], g.inputs['Color']); nt.links.new(g.outputs['Color'], e.inputs['Color']); nt.links.new(e.outputs['Emission'], o.inputs['Surface'])
    return m

def frame(x, y, z, rz=0.0):
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z')

