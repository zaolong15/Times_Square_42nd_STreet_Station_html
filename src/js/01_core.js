// ============================================================================
//  LAST LOCAL — Times Square–42nd Street
//  A procedural, single-file Three.js first-person station study.
// ============================================================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

/* ============================================================================
   0. Core helpers, DOM, renderer, scene, camera
   ========================================================================== */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
const mod = (n, m) => ((n % m) + m) % m;
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y);
const DEG = Math.PI / 180;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const RND = mulberry32(4219);
const rr = (a, b) => a + (b - a) * RND();
const ri = (a, b) => Math.floor(rr(a, b + 1));
const pick = (arr) => arr[Math.floor(RND() * arr.length)];
const fmtMoney = (n) => '$' + n.toFixed(2);

function hexToRgb(hex) {
  if (typeof hex !== 'string') return { r: 0, g: 0, b: 0 };
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgba(hex, a = 1) { const c = hexToRgb(hex); return `rgba(${c.r},${c.g},${c.b},${a})`; }
function shade(hex, amt) { // amt -1..1
  const c = hexToRgb(hex);
  const f = (v) => clamp(Math.round(v + (amt > 0 ? (255 - v) * amt : v * amt)), 0, 255);
  return `rgb(${f(c.r)},${f(c.g)},${f(c.b)})`;
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const worldRef = {};   // shared mutable runtime refs (lights, gates, mementos…)

/* -------- Global world dimensions (metres, real-world scale) -------- */
const DIM = {
  hall: { x0: 50, x1: 72, z0: -9, z1: 9, h: 4.5 },
  paid: { x0: 42, x1: 50, z0: -7, z1: 7, h: 4.4 },
  stair: { top: 42, bot: 30, z0: -2.6, z1: 2.6, drop: 5.6, midTop: 36.8, midBot: 35.2 },
  plat: { x0: -38, x1: 30, z0: -4.2, z1: 4.2, y: -5.6, h: 4.35 },
  street: { x0: 72, x1: 82, z: 3.3, rise: 4.4 },
  train: { laneZ: -5.65, carLen: 15.4, gap: 0.45, cars: 4, floorY: -5.56, noseX: -35, railY: -6.52 },
  wallZ: 7.85, edgeZ: 4.2,
};
DIM.train.tailX = DIM.train.noseX + DIM.train.cars * DIM.train.carLen + (DIM.train.cars - 1) * DIM.train.gap;
DIM.train.doorU = [-4.7, 0, 4.7];
DIM.train.carCenters = Array.from({ length: DIM.train.cars }, (_, i) => DIM.train.noseX + DIM.train.carLen / 2 + i * (DIM.train.carLen + DIM.train.gap));
DIM.train.doors = [];
DIM.train.carCenters.forEach((cx) => DIM.train.doorU.forEach((u) => DIM.train.doors.push(cx + u)));

function streetY(x) { return clamp((x - 72) * 0.44, 0, 4.4); }
function stairY(x) {
  const s = DIM.stair;
  if (x >= s.top) return 0;
  if (x >= s.midTop) return -2.8 * (s.top - x) / (s.top - s.midTop);
  if (x >= s.midBot) return -2.8;
  if (x >= s.bot) return -2.8 - 2.8 * (s.midBot - x) / (s.midBot - s.bot);
  return -5.6;
}
function stairCeilY(x) { const t = clamp((42 - x) / 12, 0, 1); return lerp(3.5, -1.95, t); }
function baseFloorY(x, z) {
  if (x > 72) return streetY(x);
  if (x >= 50) return 0;
  if (x >= 42) return 0;
  if (x >= 30) return stairY(x);
  return -5.6;
}

/* -------- Renderer / scene / camera -------- */
const canvasEl = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x06090d);
scene.fog = new THREE.FogExp2(0x0d1419, 0.0125);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.08, 220);
camera.rotation.order = 'YXZ';
scene.add(camera);

/* environment reflections (PMREM of a tiny HDR light-box room) */
function buildEnvironment() {
  const es = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(30, 14, 30),
    new THREE.MeshBasicMaterial({ color: 0x14171c, side: THREE.BackSide })
  );
  es.add(room);
  const panels = [
    // colour, intensity, pos, scale
    ['#ffe4c0', 5.2, [0, 5.4, 0], [12, 0.2, 2.2]],
    ['#dfeaff', 3.4, [-7, 3.4, 4], [0.2, 2.2, 8]],
    ['#ffb760', 4.0, [6.5, 2.0, -5], [3.2, 2.6, 0.2]],
    ['#ff3a2e', 2.6, [8, 2.4, 6], [2.4, 2.0, 0.2]],
    ['#3d8bff', 2.2, [-8, 2.2, -6], [2.6, 2.0, 0.2]],
    ['#fff5e6', 3.2, [1, 4.8, 8], [4.2, 0.6, 0.2]],
    ['#d8ffe8', 1.6, [9, 4.2, -1], [0.2, 2.4, 3]],
  ];
  for (const [col, inten, p, s] of panels) {
    const c = new THREE.Color(col).multiplyScalar(inten);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: c }));
    m.position.set(...p); m.scale.set(...s); es.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  pm.compileEquirectangularShader();
  const tex = pm.fromScene(es, 0.035, 0.1, 80).texture;
  pm.dispose();
  room.geometry.dispose(); room.material.dispose(); es.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return tex;
}

/* -------- texture / material helpers -------- */
let TEX = {};        // textures registry
const MAT = {};      // materials registry
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

function canvasTex(canvas, { srgb = true, repeat = false, aniso = maxAniso, name = '' } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = aniso;
  t.name = name;
  t.needsUpdate = true;
  return t;
}
function stdMat(opts = {}) {
  const { env = 0.85, ...rest } = opts;
  const m = new THREE.MeshStandardMaterial({ envMapIntensity: env, ...rest });
  return m;
}
function physMat(opts = {}) {
  const { env = 1.0, ...rest } = opts;
  return new THREE.MeshPhysicalMaterial({ envMapIntensity: env, ...rest });
}
function emissiveMat(color, intensity = 2.4, base = 0x111111) {
  return new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: intensity, roughness: 0.5, metalness: 0.0 });
}

/* -------- merged geometry batches -------- */
class Batch {
  constructor(name = 'batch') { this.name = name; this.buckets = new Map(); }
  add(mat, geo) {
    let arr = this.buckets.get(mat);
    if (!arr) { arr = []; this.buckets.set(mat, arr); }
    arr.push(geo);
  }
  box(mat, w, h, d, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (o.uv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * o.uv[0], uv.getY(i) * o.uv[1]); }
    if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z);
    this.add(mat, g); return g;
  }
  plane(mat, w, h, x, y, z, o = {}) {
    const g = new THREE.PlaneGeometry(w, h);
    const uRep = o.uRep || 1, vRep = o.vRep || 1;
    if (uRep !== 1 || vRep !== 1) {
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uRep, uv.getY(i) * vRep);
    }
    if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z);
    this.add(mat, g); return g;
  }
  cyl(mat, rTop, rBot, h, seg, x, y, z, o = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, seg || 12, 1, !!o.open);
    if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z);
    this.add(mat, g); return g;
  }
  sphere(mat, r, x, y, z, o = {}) {
    const g = new THREE.SphereGeometry(r, o.ws || 12, o.hs || 8);
    if (o.sx || o.sy || o.sz) g.scale(o.sx || 1, o.sy || 1, o.sz || 1);
    g.translate(x, y, z); this.add(mat, g); return g;
  }
  torus(mat, R, tube, x, y, z, o = {}) {
    const g = new THREE.TorusGeometry(R, tube, o.rs || 6, o.ts || 16, o.arc || Math.PI * 2);
    if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz);
    g.translate(x, y, z); this.add(mat, g); return g;
  }
  build(parent, { cast = false, receive = true, name = this.name, renderOrder = 0 } = {}) {
    const group = new THREE.Group(); group.name = name;
    for (const [mat, list] of this.buckets) {
      if (!list.length) continue;
      let merged;
      try {
        merged = list.length === 1 ? list[0] : BufferGeometryUtils.mergeGeometries(list, false);
        if (!merged) throw new Error('merge failed');
      } catch (e) {
        console.warn('Batch merge fallback', name, e);
        for (const g of list) { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = receive; group.add(m); }
        continue;
      }
      if (list.length > 1) list.forEach(g => g.dispose());
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.renderOrder = renderOrder;
      group.add(mesh);
    }
    parent.add(group);
    this.buckets.clear();
    return group;
  }
}
