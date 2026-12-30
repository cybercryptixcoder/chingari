// Assets modelled in Blender (tools/blender/*.py -> assets/models/*.glb), loaded once and handed to the city.
// Each glTF part becomes { geometry, material, tint }, where tint says which instances get the building's wash ('wall')
// or its painted woodwork colour ('door'); the baked ambient occlusion rides in the vertex colours.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sodiumPatch } from './sodium.js';

const V = '1';
function parts(root, name) {
  const node = root.getObjectByName(name); if (!node) return [];
  node.updateMatrixWorld(true); const out = [];
  node.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    const src = o.material, mname = (src.name || '').toLowerCase();
    const m = new THREE.MeshStandardMaterial({ color: src.color, roughness: src.roughness ?? 0.8, metalness: src.metalness ?? 0, vertexColors: !!g.attributes.color });
    m.onBeforeCompile = sodiumPatch; m.customProgramCacheKey = () => 'model-' + mname;
    out.push({ geometry: g, material: m, tint: mname.startsWith('wall') ? 'wall' : mname.startsWith('door') ? 'door' : '' });
  });
  return out;
}
export async function loadModels() {
  try {
    const gltf = await new GLTFLoader().loadAsync(new URL(`../assets/models/chawl.glb?v=${V}`, import.meta.url).href);
    const s = gltf.scene;
    return { chawl: { bay: parts(s, 'chawl_bay'), eave: parts(s, 'chawl_eave'), W: 3.6, H: 3.2 } };
  } catch (e) { console.warn('models unavailable', e); return {}; }
}
