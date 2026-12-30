// Builds hand-made building fronts off the main thread (see kit.js, kitgeo.js).
let KG = null;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
self.onmessage = async (e) => {
  const m = e.data;
  if (m.three) { const THREE = await import(m.three); const { makeKit } = await import(m.kitgeo); KG = makeKit(THREE); self.postMessage({ ready: true }); return; }
  const B = new KG.KitBuilder();
  for (const s of m.specs) KG.buildFront(B, s, rng(s.id * 7 + 1));
  const a = B.arrays();
  self.postMessage({ id: m.id, a }, [a.P.buffer, a.N.buffer, a.C.buffer, a.U.buffer, a.A.buffer]);
};
