// Turntable view of the car on its own, for checking the model (carview.html?view=34|side|front|rear)
import * as THREE from 'three';
import { buildAmbassador } from './ambassador.js';
import { Sky } from './sky.js';
import { prototypes } from './vehicles.js';
const q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); const sky = new Sky(renderer, scene); sky.setHour(+(q.get('hour') || 16)); sky.auto = false;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x5a5048, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
let car; if (q.get('proto')) { const P = prototypes()[q.get('proto')]; car = (Array.isArray(P) ? P[0] : P).obj.clone(); } else car = buildAmbassador({ color: q.get('taxi') ? 0x111111 : undefined, roof: q.get('taxi') ? 0xf0c418 : undefined, taxi: !!q.get('taxi') }); scene.add(car);
const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 2000);
const v = q.get('view') || '34', P = { '34': [5.2, 1.9, -6.2], side: [8.5, 1.1, 0], front: [0.01, 1.0, -9], rear: [-4, 1.9, 6.4], top: [0.01, 9, 0.01] }[v];
cam.position.set(...P); cam.lookAt(0, 0.72, 0);
renderer.setAnimationLoop(() => { sky.update(0.016, new THREE.Vector3()); renderer.render(scene, cam); });
