"""Pack Overture Maps buildings + road segments for South/Central Bombay into
1 km region files the game streams (data/map/r_<i>_<j>.json).

Input: building.parquet and segment.parquet fetched with fetch_overture.py.
Projection: local metres around ORIGIN (equirectangular): x east, z south
(three.js: -z is north). Coordinates stored as decimetres relative to the
region's corner, so they fit in small integers.

Data: Overture Maps Foundation (buildings and transportation themes, derived
in large part from OpenStreetMap). © OpenStreetMap contributors, ODbL.
"""
import json, math, os, struct, sys
import pyarrow.parquet as pq

ORIGIN = (18.9322, 72.8317)          # Flora Fountain
R = 1000                             # region size, metres
LAT0 = math.radians(ORIGIN[0])
MX = 111320 * math.cos(LAT0); MZ = 110574

def proj(lon, lat):
    return ((lon - ORIGIN[1]) * MX, -(lat - ORIGIN[0]) * MZ)

def wkb(b):
    """Minimal WKB reader: Point, LineString, Polygon, MultiPolygon, MultiLineString."""
    o = 0
    def rd(fmt):
        nonlocal o; v = struct.unpack_from(fmt, b, o); o += struct.calcsize(fmt); return v
    def geom():
        bo, = rd('B'); e = '<' if bo == 1 else '>'
        t, = rd(e + 'I'); t %= 1000
        def pts():
            n, = rd(e + 'I'); return [rd(e + 'dd') for _ in range(n)]
        if t == 1: return ('Point', rd(e + 'dd'))
        if t == 2: return ('LineString', pts())
        if t == 3:
            n, = rd(e + 'I'); return ('Polygon', [pts() for _ in range(n)])
        if t in (4, 5, 6):
            n, = rd(e + 'I'); return ('Multi', [geom() for _ in range(n)])
        raise ValueError(t)
    return geom()

def simplify(p, tol):
    if len(p) < 3: return p
    a, b = p[0], p[-1]; dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-9
    dmax, idx = 0, 0
    for i in range(1, len(p) - 1):
        d = abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / L
        if d > dmax: dmax, idx = d, i
    if dmax > tol: return simplify(p[:idx + 1], tol)[:-1] + simplify(p[idx:], tol)
    return [a, b]

ROADW = {'motorway': 16, 'trunk': 14, 'primary': 12, 'secondary': 10, 'tertiary': 8.5, 'residential': 6.5,
         'unclassified': 6, 'living_street': 5, 'service': 4.5, 'unknown': 5.5}

def main(src, out):
    regions = {}
    def reg(x, z):
        k = (math.floor(x / R), math.floor(z / R))
        if k not in regions: regions[k] = {'b': [], 'r': [], 'n': [], '_n': {}}
        return k, regions[k]
    def enc(pts, k):
        ox, oz = k[0] * R, k[1] * R; out = []
        for x, z in pts: out += [round((x - ox) * 10), round((z - oz) * 10)]
        return out
    b = pq.read_table(os.path.join(src, 'building.parquet')).to_pylist()
    nb = 0
    for row in b:
        g = wkb(row['geometry'])
        polys = [g[1]] if g[0] == 'Polygon' else [q[1] for q in g[1] if q[0] == 'Polygon'] if g[0] == 'Multi' else []
        for rings in polys:
            ring = [proj(*p) for p in rings[0]]
            if len(ring) > 1 and ring[0] == ring[-1]: ring = ring[:-1]
            far = max(range(len(ring)), key=lambda i: (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2)
            ring = simplify(ring[:far + 1], 0.25)[:-1] + simplify(ring[far:] + [ring[0]], 0.25)[:-1]
            if len(ring) < 3: continue
            area = 0.5 * sum(ring[i][0] * ring[(i + 1) % len(ring)][1] - ring[(i + 1) % len(ring)][0] * ring[i][1] for i in range(len(ring)))
            if abs(area) < 12: continue
            if area < 0: ring.reverse()            # store counter-clockwise in (x, z)
            cx = sum(p[0] for p in ring) / len(ring); cz = sum(p[1] for p in ring) / len(ring)
            k, rg = reg(cx, cz)
            h = row['height'] or 0; f = row['num_floors'] or 0
            rg['b'].append([round(h * 10), f, (row['class'] or '')[:12], enc(ring, k)]); nb += 1
    s = pq.read_table(os.path.join(src, 'segment.parquet')).to_pylist()
    nr = 0
    for row in s:
        if row['subtype'] != 'road': continue
        cls = row['class'] or 'unknown'
        if cls in ('footway', 'path', 'steps', 'cycleway', 'track', 'pedestrian'): continue
        g = wkb(row['geometry'])
        if g[0] != 'LineString': continue
        pts = simplify([proj(*p) for p in g[1]], 0.4)
        name = (row['names'] or {}).get('primary') or ''
        mx = sum(p[0] for p in pts) / len(pts); mz = sum(p[1] for p in pts) / len(pts)
        k, rg = reg(mx, mz)
        if name not in rg['_n']: rg['_n'][name] = len(rg['n']); rg['n'].append(name)
        rg['r'].append([cls, rg['_n'][name], ROADW.get(cls, 5.5), enc(pts, k)]); nr += 1
    os.makedirs(out, exist_ok=True)
    index = []
    for k, rg in regions.items():
        del rg['_n']
        with open(os.path.join(out, f'r_{k[0]}_{k[1]}.json'), 'w') as fh: json.dump(rg, fh, separators=(',', ':'))
        index.append([k[0], k[1], len(rg['b']), len(rg['r'])])
    json.dump({'origin': ORIGIN, 'region': R, 'regions': index,
               'credit': 'Overture Maps Foundation; © OpenStreetMap contributors (ODbL)'},
              open(os.path.join(out, 'index.json'), 'w'), separators=(',', ':'))
    print('buildings', nb, 'roads', nr, 'regions', len(regions))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
