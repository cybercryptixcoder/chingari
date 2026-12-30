# A Girgaum/Lalbaug chawl, modelled in Blender: one gallery bay of one floor (3.6 m wide, 3.2 m tall) and the
# Mangalore-tile eave that caps the top floor. The game repeats the bay along a building's front and up its floors.
# Axes in Blender: x along the wall, y out toward the street, z up (exported to glTF as x, y up, -z ... see export_yup).
# Output: assets/models/chawl.glb with two objects, chawl_bay and chawl_eave.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
from common import *

W, H, WALL_T, GAL = 3.6, 3.2, 0.3, 1.5
random.seed(3)
reset()
M = {
    'wall': mat('wall', (0.86, 0.84, 0.78), 0.92),        # limewash; the game tints it per building
    'wood': mat('wood', (0.30, 0.20, 0.12), 0.7),          # dark teak posts, rails, frames
    'door': mat('door', (0.22, 0.42, 0.38), 0.6),          # painted door and shutters; tinted per building
    'iron': mat('iron', (0.10, 0.10, 0.10), 0.5, 0.6),
    'glass': mat('glass', (0.05, 0.07, 0.08), 0.1),
    'slab': mat('slab', (0.62, 0.60, 0.56), 0.9),
    'tile': mat('tile', (0.58, 0.27, 0.18), 0.8),          # Mangalore tiles
}
# Blender is z-up: build in (x along wall, y out to street, z up) and let the exporter turn it to the game's y-up
def B(name, x0, x1, z0, z1, y0, y1, m, bevel=0.0):  # note the argument order: along, up, out
    return box(name, x0, x1, y0, y1, z0, z1, M[m], bevel)

parts = []
# the back wall, 30 cm thick, with a real doorway and a real window cut through its face
wall = B('wall', 0, W, 0, H, -WALL_T, 0, 'wall')
door = (0.45, 1.35, 0.14, 2.22); win = (2.05, 3.1, 0.9, 2.15)
for (x0, x1, z0, z1) in (door, win):
    boolean_cut(wall, B('cut', x0, x1, z0, z1, -0.24, 0.1, 'wall'))
parts.append(wall)
# the door: two painted leaves set back in the reveal, with raised panels, and a teak frame proud of the wall
x0, x1, z0, z1 = door
for i, (a, b) in enumerate(((x0, (x0 + x1) / 2), ((x0 + x1) / 2, x1))):
    ajar = 0.0 if i == 0 else 0.0
    parts.append(B('leaf', a + 0.01, b - 0.01, z0, z1, -0.24, -0.2, 'door'))
    for (pz0, pz1) in ((z0 + 0.15, z0 + 0.95), (z0 + 1.1, z1 - 0.15)):
        parts.append(B('panel', a + 0.08, b - 0.08, pz0, pz1, -0.2, -0.185, 'door', 0.006))
for (a, b, c, d) in ((x0 - 0.1, x0, z0, z1 + 0.1), (x1, x1 + 0.1, z0, z1 + 0.1), (x0 - 0.1, x1 + 0.1, z1, z1 + 0.12)):
    parts.append(B('frame', a, b, c, d, -0.02, 0.04, 'wood', 0.01))
parts.append(B('sill', x0 - 0.05, x1 + 0.05, 0.08, z0, -0.26, 0.05, 'slab', 0.01))
# the window: dark glass at the back, a teak frame, five iron bars, and two shutters folded open against the wall
x0, x1, z0, z1 = win
parts.append(B('glass', x0, x1, z0, z1, -0.24, -0.22, 'glass'))
parts.append(B('mullion', (x0 + x1) / 2 - 0.03, (x0 + x1) / 2 + 0.03, z0, z1, -0.22, -0.16, 'wood'))
for (a, b, c, d) in ((x0 - 0.08, x0, z0 - 0.08, z1 + 0.08), (x1, x1 + 0.08, z0 - 0.08, z1 + 0.08), (x0 - 0.08, x1 + 0.08, z1, z1 + 0.08), (x0 - 0.08, x1 + 0.08, z0 - 0.08, z0)):
    parts.append(B('wframe', a, b, c, d, -0.02, 0.03, 'wood', 0.008))
for k in range(5):
    x = x0 + (k + 1) * (x1 - x0) / 6
    parts.append(cyl('bar', x, -0.05, z0, z1, 0.012, M['iron'], 8))
sw = (x1 - x0) / 2
for (a, b) in ((x0 - 0.1 - sw, x0 - 0.1), (x1 + 0.1, x1 + 0.1 + sw)):
    parts.append(B('shutter', a, b, z0, z1, 0.0, 0.035, 'door', 0.006))
    for z in [z0 + 0.06 + i * 0.09 for i in range(int((z1 - z0 - 0.1) / 0.09))]:  # louvres
        parts.append(B('louvre', a + 0.04, b - 0.04, z, z + 0.05, 0.035, 0.05, 'door'))
parts.append(B('wsill', x0 - 0.12, x1 + 0.12, z0 - 0.14, z0 - 0.08, -0.05, 0.12, 'slab', 0.01))
# the gallery: a concrete slab with a moulded edge, twin teak posts with knee braces, a beam, and a turned-baluster railing
parts.append(B('slab', 0, W, -0.06, 0.12, -WALL_T, GAL, 'slab'))
parts.append(B('nosing', -0.02, W + 0.02, -0.12, 0.0, GAL - 0.04, GAL + 0.04, 'slab', 0.02))
for px in (0.07, W - 0.07):
    parts.append(B('post', px - 0.06, px + 0.06, 0.12, H - 0.05, GAL - 0.18, GAL - 0.06, 'wood', 0.012))
    for s in (-1, 1):  # knee braces under the beam
        br = B('brace', px - 0.025, px + 0.025, H - 0.62, H - 0.2, GAL - 0.16, GAL - 0.1, 'wood')
        br.rotation_euler = (0, s * math.radians(38), 0); br.location = (s * 0.0, 0, 0)
        parts.append(br)
parts.append(B('beam', 0, W, H - 0.25, H - 0.05, GAL - 0.2, GAL - 0.02, 'wood', 0.01))
rail_top, rail_bot = 1.02, 0.2
parts.append(B('handrail', 0.13, W - 0.13, rail_top, rail_top + 0.07, GAL - 0.15, GAL - 0.07, 'wood', 0.015))
parts.append(B('bottomrail', 0.13, W - 0.13, rail_bot, rail_bot + 0.05, GAL - 0.14, GAL - 0.08, 'wood'))
x = 0.2
while x < W - 0.18:  # turned balusters: thick in the middle, waisted at top and bottom
    for (z0, z1, r) in ((rail_bot + 0.05, rail_bot + 0.2, 0.018), (rail_bot + 0.2, rail_top - 0.25, 0.028), (rail_top - 0.25, rail_top, 0.016)):
        parts.append(cyl('baluster', x, GAL - 0.11, z0, z1, r, M['wood'], 8))
    x += 0.13
bay = join(parts, 'chawl_bay')
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35)) if hasattr(bpy.ops.object, 'shade_smooth_by_angle') else None
bake_ao_to_vertex_colors(bay, samples=40, dist=1.0)

# the eave over the top floor: rafters, a fascia board and corrugated Mangalore tiles in courses, falling toward the street
parts = []
D0, D1, Z0, Z1 = -WALL_T, GAL + 0.55, 1.15, 0.25  # from the wall top out past the gallery
slope = lambda y: Z0 + (Z1 - Z0) * (y - D0) / (D1 - D0)
for x in [0.15 + i * 0.6 for i in range(int(W / 0.6))]:
    r_ = B('rafter', x - 0.04, x + 0.04, 0, 0.1, D0, D1, 'wood'); parts.append(r_)
    me = r_.data
    for v in me.vertices: v.co.z += slope(v.co.y) - 0.1
parts.append(B('fascia', -0.02, W + 0.02, Z1 - 0.18, Z1 + 0.02, D1 - 0.04, D1, 'wood', 0.01))
parts.append(B('backwall', 0, W, 0, Z0 + 0.2, D0, D0 + 0.05, 'wall'))
# the tile surface: a grid waved across the width (each Mangalore tile is a double channel) and stepped at each course
bm = bmesh.new(); nx, ny = 72, 12
grid = [[None] * (ny + 1) for _ in range(nx + 1)]
for i in range(nx + 1):
    for j in range(ny + 1):
        x = W * i / nx; y = D0 + (D1 - D0) * j / ny
        wave = 0.035 * (0.5 + 0.5 * math.cos(x / 0.21 * 2 * math.pi))
        course = 0.03 * ((j * 3) % ny / ny)
        grid[i][j] = bm.verts.new((x, y, slope(y) + wave + 0.02 + course))
for i in range(nx):
    for j in range(ny):
        bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
tiles = obj_from_bm('tiles', bm, M['tile'])
sol = tiles.modifiers.new('thick', 'SOLIDIFY'); sol.thickness = 0.025
parts.append(tiles)
for k in range(1, 4):  # a few tiles out of line, as they always are
    x = random.uniform(0.3, W - 0.3); y = random.uniform(D0 + 0.4, D1 - 0.3)
    t = B('loose', x - 0.13, x + 0.13, slope(y) + 0.06, slope(y) + 0.1, y - 0.2, y + 0.2, 'tile'); t.rotation_euler = (0.05, 0, random.uniform(-0.15, 0.15)); parts.append(t)
eave = join(parts, 'chawl_eave')
bake_ao_to_vertex_colors(eave, samples=32, dist=0.8)
export_glb(os.path.join(OUT, 'chawl.glb'), [bay, eave])
for o in (bay, eave): print(o.name, len(o.data.vertices), 'verts', len(o.data.polygons), 'faces')
