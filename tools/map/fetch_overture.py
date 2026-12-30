import pyarrow.fs as pfs, pyarrow.dataset as ds, pyarrow.compute as pc, os, sys, time
px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
fs = pfs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=px, tls_ca_file_path='/root/.ccr/ca-bundle.crt')
theme, typ = sys.argv[1], sys.argv[2]
W,S,E,N = map(float, sys.argv[3:7])
path = f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}/'
t=time.time()
d = ds.dataset(path, filesystem=fs, format='parquet')
print('files', len(d.files), time.time()-t, flush=True)
f = lambda k: pc.field(('bbox', k))
flt = (f('xmin') < E) & (f('xmax') > W) & (f('ymin') < N) & (f('ymax') > S)
cols = sys.argv[7].split(',')
tbl = d.to_table(filter=flt, columns=cols)
print('rows', tbl.num_rows, time.time()-t)
import pyarrow.parquet as pq
pq.write_table(tbl, f'{typ}.parquet')
