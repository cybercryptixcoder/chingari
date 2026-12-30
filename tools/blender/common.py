# Shared helpers for Chingari's Blender asset scripts. Run any script with plain Python once `pip install bpy` is done:
#   python3 tools/blender/chawl.py      -> assets/models/chawl.glb
# Everything is built from code (no hand-made files), so the assets can be rebuilt and varied.
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'models')

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rgb, rough=0.8, metal=0.0, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*rgb, 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    return m

def obj_from_bm(name, bm, material=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if material: me.materials.append(material)
    return ob

def box(name, x0, x1, y0, y1, z0, z1, material, bevel=0.0, segs=2):
    """an axis-aligned box in metres, x along the wall, y up, z out toward the street; optionally bevelled"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    ob = obj_from_bm(name, bm, material)
    if bevel > 0: add_bevel(ob, bevel, segs)
    return ob

def cyl(name, x, y, z0, z1, r, material, seg=12):
    """an upright cylinder (along Blender's z, which is up) at (x, y) from height z0 to z1"""
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=z1 - z0)
    for v in bm.verts: v.co = Vector((x + v.co.x, y + v.co.y, (z0 + z1) / 2 + v.co.z))
    return obj_from_bm(name, bm, material)

def add_bevel(ob, width, segs=2):
    m = ob.modifiers.new('bevel', 'BEVEL'); m.width = width; m.segments = segs; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(40)

def apply_all(ob):
    bpy.context.view_layer.objects.active = ob
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)

def boolean_cut(target, cutter):
    m = target.modifiers.new('cut', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = cutter; m.solver = 'EXACT'
    apply_all(target); bpy.data.objects.remove(cutter)

def join(objs, name):
    for o in objs: apply_all(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); objs[0].name = name
    return objs[0]

def bake_ao_to_vertex_colors(ob, samples=48, dist=1.2, strength=1.0):
    """ambient occlusion per vertex, cast with Blender's own ray tests (BVH), stored as the COLOR_0 attribute
    so the game gets baked contact shading in corners, under the gallery and inside the reveals for free"""
    from mathutils.bvhtree import BVHTree
    import random
    random.seed(7)
    dg = bpy.context.evaluated_depsgraph_get(); bvh = BVHTree.FromObject(ob, dg)
    me = ob.data
    col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT') if 'Col' not in me.color_attributes else me.color_attributes['Col']
    me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None
    # vertex normals
    dirs = []
    for i in range(samples): # cosine-ish hemisphere directions, reused for every vertex
        u, v = random.random(), random.random(); r = math.sqrt(u); a = 2 * math.pi * v
        dirs.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(max(0.0, 1 - u)))))
    for i, vtx in enumerate(me.vertices):
        n = vtx.normal.normalized(); t = n.orthogonal().normalized(); b = n.cross(t)
        o = vtx.co + n * 0.004; hit = 0
        for d in dirs:
            w = t * d.x + b * d.y + n * d.z
            loc, nn, idx, dd = bvh.ray_cast(o, w, dist)
            if loc is not None: hit += 1 - (dd / dist) ** 0.5 * 0.5
        ao = max(0.0, 1.0 - strength * hit / samples)
        col.data[i].color = (ao, ao, ao, 1.0)

def export_glb(path, objs, texcoords=True):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_vertex_color='ACTIVE', export_normals=True, export_texcoords=texcoords, export_materials='EXPORT')
    print('wrote', path, os.path.getsize(path), 'bytes')
