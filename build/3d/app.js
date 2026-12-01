// The Isle - 3D viewer, rebuilt from scratch on the /lot and /shadow system.
// Scene, ground registration and sun follow the /shadow study; the layer
// stack, names, order and defaults follow the /lot viewer; the model is
// layered in as one rigid group placed by a least-squares fit of the pool
// enclosure corners against the survey registration (max error 0.05 m).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LAWN_PATCH } from './lawn-patch.js?v=25';

const FT = 0.3048;
// ---- shared master frame (Web Mercator image stack, 8455 x 8543 px) ------
const MPP_SHADOW = 0.0658;                    // /shadow ground scale, m per px
const GW = 1900 * MPP_SHADOW, GD = 1800 * MPP_SHADOW;
const SHADOW_ORIGIN = [3300, 3600];           // /shadow ground crop, master px
const MPP_LOT = 0.065822;                     // /lot frame scale at the lot
const LOT_FRAME = [423, 598, 7609, 7689];     // /lot frame rect, master px
const DETAIL_RECT = [3840, 3910, 720, 1000];  // survey + detail rect, master px
const PLAN_RECT = [3880, 3930, 590, 840];     // floor plan rect, master px
const GROUND_Y = -0.1306;                     // lawn top stands 0.03 m proud
// master frame px -> world metres (world is centred on the /shadow ground)
const worldFromMaster = (fx, fy) => [
  (fx - SHADOW_ORIGIN[0]) * MPP_SHADOW - GW / 2,
  (fy - SHADOW_ORIGIN[1]) * MPP_SHADOW - GD / 2
];
const CENTRE = new THREE.Vector3(-5.55, 0, -11.94); // house centre, world
// surveyed lot polygon in world XZ, taken from the surveyor's own vector
// linework in the site plan PDF (American Surveying & Mapping, 2026-09-25),
// carried into this frame by the recorded site plan fit: the boundary
// segments themselves (front 77.50 ft, west 143.32 ft, east 156.85 ft, rear
// 39.85 ft + 38.82 ft with its knick), not a fit to the raster lines.
// Order: front_east, front_west, rear_west, rear_knick, rear_east.
const LOT_WORLD = [[2.356, 14.650], [-20.442, 8.191], [-8.496, -33.980], [3.318, -32.781], [15.436, -31.496]];

// model-space helpers (the model's own plan coordinates, feet)
const P = (u, v, z = 0) => new THREE.Vector3((54 - v) * FT, z * FT, (u - 83) * FT);
const Z2F = 12.729;

const ROOMS = [
  { f: 1, t: 'Lounge', s: '17′-4″ × 24′-5″', u: 31, v: 21.5, p: 9 },
  { f: 1, t: 'Master Suite', s: '16′-5″ × 24′-11″', u: 13, v: 45.5, p: 9 },
  { f: 1, t: 'Garage', s: '27′-4″ × 22′-9″', u: 71.5, v: 40.2, p: 9 },
  { f: 1, t: 'Kitchen', u: 40.5, v: 6, p: 8 },
  { f: 1, t: 'Dining Room', s: '12′-5″ × 15′-10″', u: 20.5, v: 7, p: 8 },
  { f: 1, t: 'Lanai', s: '16′-4″ × 15′-3″', u: 11.5, v: 21.5, p: 8 },
  { f: 1, t: 'Guest Suite', s: '12′-5″ × 17′-11″', u: 66.5, v: 7, p: 8 },
  { f: 1, t: 'Day Room', s: '11′-9″ × 10′-0″', u: 46.4, v: 48.3, p: 7 },
  { f: 1, t: 'Map Room', s: '10′-9″ × 12′-8″', u: 51.5, v: 29.5, p: 7 },
  { f: 1, t: 'Foyer', s: '7′-5″ × 12′-5″', u: 55.5, v: 16.2, p: 7 },
  { f: 1, t: 'Porch', u: 63.2, v: 19.7, p: 6 },
  { f: 1, t: 'Master Bath', u: 30, v: 46.5, p: 6 },
  { f: 1, t: 'Master Closet', u: 29, v: 40, p: 5 },
  { f: 1, t: 'Laundry Room', u: 55.8, v: 46, p: 5 },
  { f: 1, t: 'Entry', u: 56.5, v: 33.5, p: 5 },
  { f: 1, t: 'Pantry', u: 47.5, v: 3.4, p: 4 },
  { f: 1, t: 'Guest Bath', u: 54.5, v: 4.5, p: 4 },
  { f: 1, t: 'Hall Bath', u: 39.9, v: 39, p: 4 },
  { f: 1, t: 'Pool Bath', u: 10.5, v: 33.2, p: 3 },
  { f: 1, t: 'Pool', s: '34′-0″ × 15′-0″', u: -19.5, v: 30, p: 9, pool: true, z: 1 },
  { f: 1, t: 'Spa', s: '9′-0″ × 5′-0″', u: -7, v: 22, p: 8, pool: true, z: 2.5 },
  { f: 1, t: 'Sun Shelf', s: '11′-0″ × 6′-0″', u: -14.5, v: 40, p: 7, pool: true, z: 1 },
  { f: 1, t: 'Steps', u: -14.5, v: 11.5, p: 6, pool: true, z: 1 },
  { f: 1, t: 'Pool Terrace', s: '54′-0″ × 30′-0″', u: -3.5, v: 8, p: 7, pool: true, z: 1 },
  { f: 1, t: 'Rock Bed', s: '5′-0″ × 3′-0″', u: -22.6, v: 40.5, p: 6, pool: true, z: 1 },
  { f: 1, t: 'Rock Bed', s: '5′-0″ × 3′-0″', u: -22.6, v: 11.4, p: 6, pool: true, z: 1 },
  { f: 2, t: 'Loft', s: '14′-11″ × 24′-10″', u: 34.2, v: 23, p: 9 },
  { f: 2, t: 'Theater', s: '15′-0″ × 16′-6″', u: 30, v: 7.8, p: 9 },
  { f: 2, t: 'Studio', s: '13′-2″ × 16′-0″', u: 34.5, v: 47.3, p: 9 },
  { f: 2, t: 'Equipment Room', u: 43.5, v: 7.5, p: 6 },
  { f: 2, t: 'Studio Bath', u: 36.5, v: 38.3, p: 6 },
  { f: 2, t: 'Studio Closet', u: 28.7, v: 39.2, p: 5 },
];

const canvas = document.getElementById('view');
const stage = document.getElementById('stage');
const labelLayer = document.getElementById('labels');
const coarse = matchMedia('(pointer: coarse)').matches;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(new URLSearchParams(location.search).has('lowq') ? 1 : Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const state = { mode: 'exterior', house: true, labels: true, dims: false, elev: false, spin: false, pool: true, lawn: true, sat: true, base: 'render', ov: {}, op: {} };
let lawnSlab = null, lawnPatch = null, wallPatchMesh = null, modelGroup = null;

// render on demand
let dirty = 3;
const invalidate = (n = 2, shadows = false) => { dirty = Math.max(dirty, n); if (shadows) renderer.shadowMap.needsUpdate = true; };

// ---------------------------------------------------------------- cameras
const persp = new THREE.PerspectiveCamera(32, 1, 0.5, 5000);
const ortho = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.5, 5000);
let camera = persp;
let controls = null;
const hint = document.getElementById('hint');
function makeControls(cam) {
  const c = new OrbitControls(cam, canvas);
  c.enableDamping = true; c.dampingFactor = 0.08;
  c.maxPolarAngle = 1.53; c.minDistance = 5; c.maxDistance = 2000;
  c.zoomSpeed = 0.9; c.rotateSpeed = 0.75;
  c.autoRotate = state.spin; c.autoRotateSpeed = 0.9;
  c.addEventListener('change', () => invalidate());
  c.addEventListener('start', () => { hint.classList.add('gone'); tween = null; });
  return c;
}
controls = makeControls(camera);
function swapCamera(toOrtho) {
  const next = toOrtho ? ortho : persp;
  if (next === camera) return;
  const old = controls;
  const target = old.target.clone();
  const pos = camera.position.clone();
  camera = next;
  camera.position.copy(pos);
  controls = makeControls(camera);
  controls.target.copy(target);
  old.dispose();
  resize();
  invalidate(3, true);
}

// ---------------------------------------------------------------- sun (NOAA, from the /shadow study)
const LAT = 28.1773, LON = -82.2341;
const RAD = Math.PI / 180;
function tzOffsetMinutes(y, m, d) {
  const dstStart = new Date(Date.UTC(y, 2, 1)); dstStart.setUTCDate(1 + ((7 - dstStart.getUTCDay()) % 7) + 7);
  const dstEnd = new Date(Date.UTC(y, 10, 1)); dstEnd.setUTCDate(1 + ((7 - dstEnd.getUTCDay()) % 7));
  const cur = Date.UTC(y, m - 1, d);
  return (cur >= dstStart.getTime() && cur < dstEnd.getTime()) ? 240 : 300;
}
function sunPosition(y, mo, d, mins) {
  const tzOff = tzOffsetMinutes(y, mo, d);
  const utc = Date.UTC(y, mo - 1, d, 0, mins + tzOff) / 86400000 + 2440587.5;
  const T = (utc - 2451545.0) / 36525;
  const L0 = ((280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360 + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const Mr = M * RAD;
  const C = (1.914602 - T * (0.004817 + 0.000014 * T)) * Math.sin(Mr)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr) + 0.000289 * Math.sin(3 * Mr);
  const omega = 125.04 - 1934.136 * T;
  const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * RAD);
  const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD)) / RAD;
  const epsR = eps * RAD;
  const yv = Math.tan(epsR / 2) ** 2;
  const eqtime = 4 / RAD * (yv * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(Mr)
    + 4 * e * yv * Math.sin(Mr) * Math.cos(2 * L0 * RAD) - 0.5 * yv * yv * Math.sin(4 * L0 * RAD)
    - 1.25 * e * e * Math.sin(2 * Mr));
  let tst = (mins + eqtime + 4 * LON + tzOff) % 1440; if (tst < 0) tst += 1440;
  let ha = tst / 4 - 180; if (ha < -180) ha += 360;
  const latR = LAT * RAD, declR = decl * RAD, haR = ha * RAD;
  const cosZen = Math.sin(latR) * Math.sin(declR) + Math.cos(latR) * Math.cos(declR) * Math.cos(haR);
  const zen = Math.acos(Math.max(-1, Math.min(1, cosZen))) / RAD;
  const alt = 90 - zen;
  let az = Math.atan2(Math.sin(haR), Math.cos(haR) * Math.sin(latR) - Math.tan(declR) * Math.cos(latR)) / RAD + 180;
  az = ((az % 360) + 360) % 360;
  return { alt, az };
}
function sunTimes(y, mo, d) {
  // Sunrise and sunset are read at the NOAA horizon, altitude -0.833 degrees
  // (refraction plus the solar disc), the convention the /shadow study's
  // verified times use.
  const HORIZON = -0.833;
  let prev = null, rise = null, set = null, noon = null, best = -90;
  for (let m = 0; m <= 1440; m += 4) {
    const a = sunPosition(y, mo, d, m).alt;
    if (a > best) { best = a; noon = m; }
    if (prev !== null && prev.a < HORIZON && a >= HORIZON) {
      let lo = prev.m, hi = m;
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; (sunPosition(y, mo, d, mid).alt < HORIZON) ? lo = mid : hi = mid; }
      rise = (lo + hi) / 2;
    }
    if (prev !== null && prev.a >= HORIZON && a < HORIZON) {
      let lo = prev.m, hi = m;
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; (sunPosition(y, mo, d, mid).alt >= HORIZON) ? lo = mid : hi = mid; }
      set = (lo + hi) / 2;
    }
    prev = { m, a };
  }
  return { rise, noon, set };
}
const hemi = new THREE.HemisphereLight(0xeaf1f8, 0xcfc9bd, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6e8, 3.0);
sun.castShadow = true;
const lowQ = new URLSearchParams(location.search).has('lowq');
const sm = lowQ ? 1024 : coarse ? 2048 : 4096;
sun.shadow.mapSize.set(sm, sm);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 400 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035;
sun.target.position.copy(CENTRE);
scene.add(sun, sun.target);

// Standing render quality, and the stepped-down values Play runs at.
// While Play runs, the render steps down (pixel ratio 1, a 2048 shadow
// map) so the frame rate can hold; the moment Play stops, stopPlay
// restores the standing values exactly and the page renders at full
// quality again. The shadow size steps only to 2048, not to the lowq
// 1024: at 1024 the pool enclosure's screen shadow lost its panel
// pattern in the gate captures (see the smoothing round record), while
// 2048 keeps it; on touch devices 2048 is the standing size, so there
// only the pixel ratio steps. A shadow map is resized the Three.js
// way: set the size, dispose the existing map so it reallocates, and
// force the shadow refresh the page already performs.
const FULL_PR = renderer.getPixelRatio();
const FULL_SM = sm;
const PLAY_PR = 1, PLAY_SM = 2048;
function setShadowMapSize(n) {
  if (sun.shadow.mapSize.x === n) return;
  sun.shadow.mapSize.set(n, n);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  renderer.shadowMap.needsUpdate = true;
}
let playQuality = false;
function setPlayQuality(on) {
  if (playQuality === on) return;
  playQuality = on;
  renderer.setPixelRatio(on ? PLAY_PR : FULL_PR);
  resize();
  setShadowMapSize(on ? PLAY_SM : FULL_SM);
  invalidate(3, true);
}

// ---------------------------------------------------------------- ground and layers
// Files are the /lot and /shadow originals, byte-identical. Each texture is
// uploaded at native size wherever the device GPU allows; only a GPU whose
// maximum texture size is smaller gets a halved copy, so the picture the
// device can show stays the file's own pixels.
const maxTex = renderer.capabilities.maxTextureSize;
// Phones and tablets kill pages that take too much memory, and this page's
// sheets run to 60-100 megapixels each at native size. On a memory-
// constrained device the textures are uploaded at a reduced size that
// still exceeds the screen's own pixel count; the files themselves are
// unchanged, and placement is geometry, so nothing moves. Desktops keep
// the native upload wherever the GPU allows it.
const constrained = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
const texCap = constrained ? 4096 : maxTex;
function loadTex(url, srgb = true, onReady) {
  const tex = new THREE.TextureLoader().load(url, () => {
    const img = tex.image;
    if (img && (img.width > texCap || img.height > texCap)) {
      const s = texCap / Math.max(img.width, img.height);
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.width * s)); cv.height = Math.max(1, Math.round(img.height * s));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      tex.image = cv; tex.needsUpdate = true;
    }
    invalidate();
    if (onReady) onReady(tex);
  });
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}
const texCache = {};
function getTex(url) {
  if (!texCache[url]) texCache[url] = loadTex(url);
  return texCache[url];
}
function rectPlane(rect, scale, y, mat) {
  const [fx, fy, w, h] = rect;
  const [cx, cz] = worldFromMaster(fx + w / 2, fy + h / 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * scale, h * scale), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(cx, y, cz);
  return m;
}
const layerGroup = new THREE.Group(); layerGroup.name = 'viewer__layers'; scene.add(layerGroup);
// ground bases: the /lot satellites on the /lot frame, the /shadow grounds on theirs
const BASE_DEFS = {
  master: { file: 'layers/02-satellite.jpg', rect: LOT_FRAME, scale: MPP_LOT },
  cleaned: { file: 'layers/02b-satellite-cleaned.jpg', rect: LOT_FRAME, scale: MPP_LOT },
  render: { file: 'layers/02c-satellite-render.jpg', rect: LOT_FRAME, scale: MPP_LOT },
  shadow: { file: 'layers/ground.jpg', rect: [3300, 3600, 1900, 1800], scale: MPP_SHADOW },
  shadownat: { file: 'layers/ground-natural.jpg', rect: [3300, 3600, 1900, 1800], scale: MPP_SHADOW }
};
const baseMeshes = {};
function poolHoleMaster() {
  // The pool opening in master-frame px: the same outline the lawn slab
  // keeps (the lawn patch's boundary), carried model -> world -> master.
  const pts = lawnPatchOutline();
  if (pts.length < 3) return null;
  const g = new THREE.Object3D();
  g.rotation.y = THREE.MathUtils.degToRad(-15.8323);
  g.position.set(-16.706, 0, 2.648);
  g.updateMatrixWorld(true);
  return pts.map(([mx, mz]) => {
    const w = new THREE.Vector3(mx, 0, mz).applyMatrix4(g.matrixWorld);
    return [(w.x + GW / 2) / MPP_SHADOW + SHADOW_ORIGIN[0], (w.z + GD / 2) / MPP_SHADOW + SHADOW_ORIGIN[1]];
  });
}
function baseGeometry(rect, scale) {
  // The ground photo plane with the pool opening cut out. The plane lies
  // above the pool's water surface, so without the opening it lids the
  // pool: from above, its depth hides the water and the basin, and the
  // pool shows the photograph instead. Placed exactly as rectPlane places
  // a base (same centre, same scale), only with the hole.
  const [fx, fy, w, h] = rect;
  const cxp = fx + w / 2, cyp = fy + h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, h / 2); shape.lineTo(w / 2, h / 2); shape.lineTo(w / 2, -h / 2); shape.lineTo(-w / 2, -h / 2); shape.closePath();
  const hole = poolHoleMaster();
  if (hole) {
    const p = new THREE.Path();
    hole.forEach(([hx, hy], i) => {
      const sx = hx - cxp, sy = -(hy - cyp);
      if (i === 0) p.moveTo(sx, sy); else p.lineTo(sx, sy);
    });
    p.closePath();
    shape.holes.push(p);
  }
  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.scale(scale, scale, 1);
  geo.rotateX(-Math.PI / 2);
  return geo;
}
function ensureBase(key) {
  if (baseMeshes[key]) return baseMeshes[key];
  const d = BASE_DEFS[key];
  const [cx, cz] = worldFromMaster(d.rect[0] + d.rect[2] / 2, d.rect[1] + d.rect[3] / 2);
  const m = new THREE.Mesh(baseGeometry(d.rect, d.scale), new THREE.MeshStandardMaterial({ map: loadTex('./' + d.file), roughness: 1, metalness: 0 }));
  m.position.set(cx, GROUND_Y, cz);
  m.receiveShadow = true;
  m.visible = false;
  layerGroup.add(m);
  baseMeshes[key] = m;
  return m;
}
// overlays: the /lot stack, its names, order and defaults
const OV_DEFS = [
  { key: 'floor1', file: '11-floor-plan-floor-1.png', rect: PLAN_RECT, ord: 4, on: true },
  { key: 'floor2', file: '12-floor-plan-floor-2.png', rect: PLAN_RECT, ord: 5, on: false },
  { key: 'property', file: '03-property-lines.png', detail: '03-property-lines-detail.png', rect: LOT_FRAME, ord: 6, on: true },
  { key: 'surveylines', file: '08-survey-lines.png', rect: DETAIL_RECT, ord: 7, on: false },
  { key: 'surveydata', file: '09-survey-data.png', rect: DETAIL_RECT, ord: 8, on: false },
  { key: 'flood', file: '04-flood-lines-2026.png', detail: '04-flood-lines-2026-detail.png', rect: LOT_FRAME, ord: 10, on: false },
  { key: 'floodmap', file: '06-fema-map-2026.png', rect: LOT_FRAME, ord: 11, on: false },
  { key: 'floodold', file: '05-flood-lines-previous.png', detail: '05-flood-lines-previous-detail.png', rect: LOT_FRAME, ord: 12, on: false },
  { key: 'floodmapold', file: '07-fema-map-previous.png', rect: LOT_FRAME, ord: 13, on: false },
  { key: 'street', file: '01-street-map.png', rect: LOT_FRAME, ord: 14, on: false },
  { key: 'highlight', file: '10-lot-highlight.png', detail: '10-lot-highlight-detail.png', rect: LOT_FRAME, ord: 15, on: false },
  { key: 'mhside', file: '14-measurements-house-side.png', detail: '14-measurements-house-side-detail.png', rect: LOT_FRAME, ord: 20, on: false },
  { key: 'mhback', file: '15-measurements-house-back.png', detail: '15-measurements-house-back-detail.png', rect: LOT_FRAME, ord: 21, on: false },
  { key: 'mhfront', file: '16-measurements-house-front.png', detail: '16-measurements-house-front-detail.png', rect: LOT_FRAME, ord: 22, on: false },
  { key: 'mhcorner', file: '17-measurements-house-corner.png', detail: '17-measurements-house-corner-detail.png', rect: LOT_FRAME, ord: 23, on: false },
  { key: 'meside', file: '18-measurements-enclosure-side.png', detail: '18-measurements-enclosure-side-detail.png', rect: LOT_FRAME, ord: 24, on: false },
  { key: 'meback', file: '19-measurements-enclosure-back.png', detail: '19-measurements-enclosure-back-detail.png', rect: LOT_FRAME, ord: 25, on: false },
  { key: 'mecorner', file: '20-measurements-enclosure-corner.png', detail: '20-measurements-enclosure-corner-detail.png', rect: LOT_FRAME, ord: 26, on: false }
];
for (const d of OV_DEFS) { state.ov[d.key] = d.on; state.op[d.key] = 100; }
// The two survey sheets are 8640x12000 each; decoding and uploading one on
// the first click stalls the view for seconds. Load and upload them in the
// background once the viewer is up, one at a time, so the first click on
// Survey lines or Survey data is instant like every other layer.
function preloadSurvey() {
  const keys = ['surveylines', 'surveydata'];
  const step = (i) => {
    if (i >= keys.length) return;
    const d = OV_DEFS.find(x => x.key === keys[i]); if (!d) return;
    const url = './layers/' + d.file;
    if (texCache[url]) { step(i + 1); return; }
    texCache[url] = loadTex(url, true, (tex) => {
      try { renderer.initTexture(tex); } catch (e) { /* first render uploads it instead */ }
      setTimeout(() => step(i + 1), 1200);
    });
  };
  step(0);
}
const ovMeshes = {};
function layerY(d) { return d.key === 'floor1' ? 0.02 : d.key === 'floor2' ? 0.02 + 0.0012 : 0.012 + d.ord * 0.0012; }
function ensureOverlay(d) {
  if (ovMeshes[d.key]) return ovMeshes[d.key];
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: getTex('./layers/' + d.file), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const m = rectPlane(d.rect, MPP_LOT, layerY(d), mat);
  m.renderOrder = 10 + d.ord;
  g.add(m);
  if (d.detail) {
    const dm = rectPlane(DETAIL_RECT, MPP_LOT, layerY(d) + 0.0006, new THREE.MeshBasicMaterial({ map: getTex('./layers/' + d.detail), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    dm.renderOrder = 10 + d.ord + 0.5;
    g.add(dm);
  }
  const opv = (state.op[d.key] ?? 100) / 100;
  g.traverse((o) => { if (o.material) o.material.opacity = opv; });
  g.visible = false;
  layerGroup.add(g);
  ovMeshes[d.key] = g;
  return g;
}
function applyOpacity(key) {
  const g = ovMeshes[key];
  if (g) { const v = state.op[key] / 100; g.traverse((o) => { if (o.material) o.material.opacity = v; }); }
  invalidate();
}
function applyLayers() {
  for (const k of Object.keys(baseMeshes)) baseMeshes[k].visible = false;
  if (state.sat) ensureBase(state.base).visible = true;
  for (const d of OV_DEFS) {
    if (state.ov[d.key]) ensureOverlay(d).visible = true;
    else if (ovMeshes[d.key]) ovMeshes[d.key].visible = false;
  }
  invalidate();
}
function layerFitPts() {
  if (!state.sat && !OV_DEFS.some((d) => state.ov[d.key])) return [];
  const [fx, fy, w, h] = LOT_FRAME;
  return [[fx, fy], [fx + w, fy], [fx + w, fy + h], [fx, fy + h]].map(([x, y]) => {
    const [wx, wz] = worldFromMaster(x, y);
    return new THREE.Vector3(wx, 0, wz);
  });
}

// ---------------------------------------------------------------- model
const groups = { site: [], f1: [], f2: [], roof_lower: [], roof_upper: [], pool: [], nopool: [] };
const boxPts = (u0, v0, z0, u1, v1, z1) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => P(i & 1 ? u1 : u0, i & 2 ? v1 : v0, i & 4 ? z1 : z0));
const HULL = {
  exterior: [...boxPts(-1, -1, 0, 84, 55, 12), ...boxPts(20, -1, 12, 50, 55, 22.5), ...boxPts(46, 12, 12, 84, 50, 15.5), ...boxPts(27, 6, 22.5, 42, 48, 27.8)],
  upper: [...boxPts(-1, -1, 0, 84, 55, 12), ...boxPts(20, -1, 12, 50, 55, 22), ...boxPts(46, 12, 12, 84, 50, 15.5)],
  main: boxPts(-1, -1, 0, 84, 55, 11.4)
};
const POOL_PTS = boxPts(-26, -1, 0, 5, 55, 11.4);
const POOL_VIEW_PTS = boxPts(-26, -1, 0, 14, 55, 11.5);
const DIM_PTS = [P(88, 58.5, 0), P(88, 58.5, 28.5)];
const MW = (p) => p.clone().applyMatrix4(modelGroup.matrixWorld);
function applyLawn() {
  if (lawnSlab) lawnSlab.visible = state.lawn;
  if (lawnPatch) lawnPatch.visible = state.lawn && !state.pool;
}
function lawnPatchOutline() {
  // Boundary loop of the lawn patch's top face, in model coords (x, z): the
  // outline of the cut-out the model's own lawn leaves over the pool water.
  const p = LAWN_PATCH.p, TOP = -0.1006, edges = new Map();
  const key = (x, z) => x.toFixed(4) + ',' + z.toFixed(4);
  for (let i = 0; i < p.length; i += 9) {
    const t = [p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5], p[i + 6], p[i + 7], p[i + 8]];
    if (Math.abs(t[1] - TOP) > 1e-4 || Math.abs(t[4] - TOP) > 1e-4 || Math.abs(t[7] - TOP) > 1e-4) continue;
    const pts = [[t[0], t[2]], [t[3], t[5]], [t[6], t[8]]];
    for (let e = 0; e < 3; e++) {
      const a = pts[e], b = pts[(e + 1) % 3];
      const k = [key(a[0], a[1]), key(b[0], b[1])].sort().join('|');
      edges.set(k, (edges.get(k) || 0) + 1);
    }
  }
  const adj = new Map();
  for (const [k, c] of edges) {
    if (c !== 1) continue;
    const [a, b] = k.split('|');
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b); adj.get(b).push(a);
  }
  if (!adj.size) return [];
  const start = adj.keys().next().value, loop = [start];
  let prev = null, cur = start;
  for (let guard = 0; guard < 1000; guard++) {
    const nxt = (adj.get(cur) || []).find(n => n !== prev);
    if (!nxt || nxt === start) break;
    loop.push(nxt); prev = cur; cur = nxt;
  }
  return loop.map(s => s.split(',').map(Number));
}
function buildLawnSlab(lawnMesh) {
  // The model's grass, re-laid to the surveyed lot lines exactly: a slab with
  // the lot polygon as its outline, the lawn's own top height and thickness,
  // and the lawn's own material, its texture placed by the same planar fit
  // the model's lawn uses, so the grass grain matches.
  const posA = lawnMesh.geometry.getAttribute('position');
  const uvA = lawnMesh.geometry.getAttribute('uv');
  // least squares fit: uv = a + b*x + c*z over the lawn's own vertices
  let n = 0, sx = 0, sz = 0, su = 0, sv = 0, sxx = 0, szz = 0, sxz = 0, sxu = 0, szu = 0, sxv = 0, szv = 0;
  const step = Math.max(1, Math.floor(posA.count / 4000));
  for (let i = 0; i < posA.count; i += step) {
    const x = posA.getX(i), z = posA.getZ(i), u = uvA.getX(i), v = uvA.getY(i);
    n++; sx += x; sz += z; su += u; sv += v; sxx += x * x; szz += z * z; sxz += x * z; sxu += x * u; szu += z * u; sxv += x * v; szv += z * v;
  }
  const A = [[n, sx, sz], [sx, sxx, sxz], [sz, sxz, szz]];
  const solve = (b) => {
    const M = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < 3; c++) {
      let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < 3; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
    }
    return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
  };
  const fu = solve([su, sxu, szu]), fv = solve([sv, sxv, szv]);
  const shape = new THREE.Shape();
  LOT_WORLD.forEach(([x, z], i) => { if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z); });
  shape.closePath();
  // The pool opening: the model's own lawn is cut away over the pool water
  // (the lawn patch fills that cut-out while the pool is off), and the slab
  // keeps the same opening. Without it the slab's top, which sits above the
  // water surface, covers the pool with grass.
  modelGroup.updateMatrixWorld(true);
  const holePts = lawnPatchOutline();
  if (holePts.length > 2) {
    const hole = new THREE.Path();
    holePts.forEach(([mx, mz], i) => {
      const w = new THREE.Vector3(mx, 0, mz).applyMatrix4(modelGroup.matrixWorld);
      if (i === 0) hole.moveTo(w.x, -w.z); else hole.lineTo(w.x, -w.z);
    });
    hole.closePath();
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.3048, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, lawnMesh.material);
  mesh.position.y = -0.4054; // slab spans y -0.4054..-0.1006, the lawn's own thickness and top
  mesh.receiveShadow = true;
  // UVs: world -> model space (inverse group transform), then the fitted map
  const inv = new THREE.Matrix4().copy(modelGroup.matrixWorld).invert();
  const p = geo.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  const v3t = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v3t.set(p.getX(i), p.getY(i) + mesh.position.y, p.getZ(i)).applyMatrix4(inv);
    uv[i * 2] = fu[0] + fu[1] * v3t.x + fu[2] * v3t.z;
    uv[i * 2 + 1] = fv[0] + fv[1] * v3t.x + fv[2] * v3t.z;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return mesh;
}
// A flat prism along a plan polyline: a ribbon of the given width with
// horizontal top and bottom faces, mitred joints, and end faces cut by
// the vertical planes x = cutX0 and x = cutX1 where those are given
// (otherwise square to the end segments). Points are [x, z] pairs in
// model space. UVs are planar in plan coordinates, for materials whose
// map is laid out over the plan. (The walk page's helper, carried over
// with the drain construction below.)
function ribbonPrism(pts, width, yTop, yBot, cutX0, cutX1) {
  const n = pts.length;
  const dirs = [], nors = [];
  for (let i = 0; i < n - 1; i++) {
    let dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
    const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    dirs.push([dx, dz]); nors.push([-dz, dx]);
  }
  const lineAt = (i, s) => ({ p: [pts[i][0] + nors[i][0] * s * width / 2, pts[i][1] + nors[i][1] * s * width / 2], d: dirs[i] });
  const intersect = (l1, l2) => {
    const den = l1.d[0] * l2.d[1] - l1.d[1] * l2.d[0];
    const t = ((l2.p[0] - l1.p[0]) * l2.d[1] - (l2.p[1] - l1.p[1]) * l2.d[0]) / den;
    return [l1.p[0] + l1.d[0] * t, l1.p[1] + l1.d[1] * t];
  };
  const cutAt = (line, cx) => {
    const t = (cx - line.p[0]) / line.d[0];
    return [cx, line.p[1] + line.d[1] * t];
  };
  const edge = (s) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      if (i === 0) {
        const l = lineAt(0, s);
        out.push(cutX0 !== null && Math.abs(l.d[0]) > 1e-9 ? cutAt(l, cutX0) : l.p);
      } else if (i === n - 1) {
        const l = lineAt(n - 2, s);
        out.push(cutX1 !== null && Math.abs(l.d[0]) > 1e-9 ? cutAt(l, cutX1)
          : [pts[i][0] + nors[n - 2][0] * s * width / 2, pts[i][1] + nors[n - 2][1] * s * width / 2]);
      } else {
        out.push(intersect(lineAt(i - 1, s), lineAt(i, s)));
      }
    }
    return out;
  };
  const L = edge(1), R = edge(-1);
  const tris = [];
  const quad = (a, b, c, d) => { tris.push(a, b, c, a, c, d); };
  const T = (e, i, y) => [e[i][0], y, e[i][1]];
  for (let i = 0; i < n - 1; i++) {
    quad(T(L, i, yTop), T(L, i + 1, yTop), T(R, i + 1, yTop), T(R, i, yTop));
    quad(T(R, i, yBot), T(R, i + 1, yBot), T(L, i + 1, yBot), T(L, i, yBot));
    quad(T(L, i, yBot), T(L, i + 1, yBot), T(L, i + 1, yTop), T(L, i, yTop));
    quad(T(R, i, yTop), T(R, i + 1, yTop), T(R, i + 1, yBot), T(R, i, yBot));
  }
  quad(T(L, 0, yTop), T(R, 0, yTop), T(R, 0, yBot), T(L, 0, yBot));
  quad(T(R, n - 1, yTop), T(L, n - 1, yTop), T(L, n - 1, yBot), T(R, n - 1, yBot));
  const p = [], u = [];
  for (const t of tris) { p.push(...t); u.push(t[0] * 0.95, t[2] * 0.95); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.computeVertexNormals();
  return g;
}
function loadModel() {
  new GLTFLoader().load('./model.glb?v=25', (gltf) => {
    modelGroup = new THREE.Group();
    modelGroup.rotation.y = THREE.MathUtils.degToRad(-15.8323);
    modelGroup.position.set(-16.706, 0, 2.648);
    modelGroup.add(gltf.scene);
    scene.add(modelGroup);
    modelGroup.updateMatrixWorld(true);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const POF = +(new URLSearchParams(location.search).get('pof') ?? 1);
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const name = (o.name || o.parent?.name || '');
      const [g, m] = name.split('__');
      if (groups[g]) groups[g].push(o);
      o.userData.group = g; o.userData.mat = m;
      const mat = o.material;
      if (mat.map) { mat.map.anisotropy = Math.min(8, maxAniso); mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; }
      if (m === 'glass') {
        mat.transparent = true; mat.depthWrite = false; mat.envMapIntensity = 2.2; mat.side = THREE.DoubleSide;
        o.castShadow = false; o.receiveShadow = false; o.renderOrder = 2;
      } else if (m === 'water' || m === 'screen') {
        mat.transparent = true; mat.depthWrite = false; mat.side = THREE.DoubleSide;
        if (m === 'water') mat.envMapIntensity = 2.4;
        o.castShadow = false; o.receiveShadow = false; o.renderOrder = m === 'water' ? 1 : 3;
      } else if (m === 'poolfin' || m === 'pooltile' || m === 'spatile') {
        mat.side = THREE.FrontSide; mat.shadowSide = THREE.DoubleSide;
        o.castShadow = m === 'spatile'; o.receiveShadow = true;
      } else {
        o.castShadow = m !== 'lawn' && m !== 'foam'; o.receiveShadow = true;
        mat.side = THREE.DoubleSide; mat.shadowSide = THREE.DoubleSide;
        if (g === 'f1' || g === 'f2') { mat.polygonOffset = true; mat.polygonOffsetFactor = POF; mat.polygonOffsetUnits = 0; }
      }
    });
    const lawn = gltf.scene.getObjectByName('site__lawn');
    if (lawn) {
      lawn.visible = false; // replaced by the lot-lines slab below
      lawn.userData.keepHidden = true; // the mode/group pass must never reshow it
      lawnSlab = buildLawnSlab(lawn);
      scene.add(lawnSlab);
      if (LAWN_PATCH) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(LAWN_PATCH.p, 3));
        geo.setAttribute('normal', new THREE.Float32BufferAttribute(LAWN_PATCH.n, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(LAWN_PATCH.uv, 2));
        const patch = new THREE.Mesh(geo, lawn.material);
        patch.receiveShadow = true; patch.visible = false;
        lawnPatch = patch;
        gltf.scene.add(patch); groups.nopool.push(patch);
      }
    }
    // --- viewer-side corrections (source model untouched) ----------------
    // 1) Solid wall where the source model leaves the Cafe's east wall open
    const stuccoObj = gltf.scene.getObjectByName('f1__stucco');
    let stuccoMat = null;
    if (stuccoObj) stuccoObj.traverse((o) => { if (!stuccoMat && o.isMesh) stuccoMat = o.material; });
    if (stuccoMat) {
      const wallPatch = new THREE.Mesh(new THREE.BoxGeometry(0.85 * FT, 11.333 * FT, 8.2 * FT), stuccoMat);
      wallPatch.position.set((54 - 0.375) * FT, (11.333 * FT) / 2, (9.5 - 83) * FT);
      wallPatch.castShadow = true; wallPatch.receiveShadow = true;
      wallPatch.name = 'viewer__east_wall_patch';
      wallPatchMesh = wallPatch;
      gltf.scene.add(wallPatch);
    }
    // 2) Pool enclosure raised to 11'-0" (source cage tops out at 10.48 ft)
    const CAGE_RAISE = 11.0 / 10.48;
    for (const n of ['pool__cage', 'pool__screen']) {
      const o = gltf.scene.getObjectByName(n);
      if (o) o.scale.y = CAGE_RAISE;
    }
    // 3) Deck drain moved to the wall faces: the construction proven on
    // the walk page (walk-round-notes.md), carried into this page at the
    // user's direction. The model's strip stands off the pool-side wall
    // faces by 0.183 and stops 0.305 short of the end walls. The
    // replacement strip runs on the probed centreline shifted by that
    // 0.183 so its house-side edge touches the wall faces, lengthened
    // to the end walls (west x 0, east x 16.459), in the drain's own
    // material; the model's strip is hidden and stays hidden through
    // the mode pass (keepHidden, as the lawn above). The deck sheet
    // covers the shifted path (its groove is cut only along the model's
    // own path), so the strip's top stands at y -0.0045, just above the
    // deck sheet's -0.006, where the model's own top (-0.009, in its
    // groove) would be buried; and the model's groove is filled flush
    // with the deck in the deck's own material, so no second line
    // remains. A 1 mm clearance is left at the wall faces and end walls
    // so no two faces stand in the same plane. Both new meshes stand in
    // the pool group, so they follow the Pool & cage toggle with the
    // terrace they belong to.
    const drainObj = gltf.scene.getObjectByName('pool__drain');
    const marbleObj = gltf.scene.getObjectByName('pool__marble');
    const drainMeshes = [];
    if (drainObj) drainObj.traverse((o) => { if (o.isMesh) drainMeshes.push(o); });
    let marbleMesh = null;
    if (marbleObj) marbleObj.traverse((o) => { if (!marbleMesh && o.isMesh) marbleMesh = o; });
    if (drainMeshes.length && marbleMesh) {
      const stripPts = [[0.001, -23.903], [1.432, -25.335], [4.054, -25.335], [5.578, -23.811], [16.458, -23.811]];
      const strip = new THREE.Mesh(ribbonPrism(stripPts, 0.076, -0.0045, -0.223, 0.001, 16.458), drainMeshes[0].material.clone());
      strip.name = 'viewer__drain';
      strip.castShadow = true; strip.receiveShadow = true;
      gltf.scene.add(strip); groups.pool.push(strip);
      const fillPts = [[0.305, -24.392], [1.432, -25.519], [4.054, -25.519], [5.578, -23.995], [16.154, -23.995]];
      const fill = new THREE.Mesh(ribbonPrism(fillPts, 0.075, -0.006, -0.02, 0.305, 16.154), marbleMesh.material);
      fill.name = 'viewer__groove_fill';
      fill.castShadow = true; fill.receiveShadow = true;
      gltf.scene.add(fill); groups.pool.push(fill);
      for (const dm of drainMeshes) { dm.visible = false; dm.userData.keepHidden = true; }
    }
    buildPoolSunSamples();
    applySun();
    dimGroupInit();
    setMode(state.mode, false);
    applyLayers();
    document.getElementById('loading').classList.add('done');
    setView('hero', true);
    invalidate(4, true);
    window.__viewer.ready = true;
    if (!constrained) setTimeout(preloadSurvey, 2500);
  }, undefined, (err) => {
    document.getElementById('loading-text').textContent = 'The model could not be loaded.';
    document.querySelector('.spinner').style.display = 'none';
    console.error(err);
  });
}

// ---------------------------------------------------------------- labels
function makeLabel(text, sub, pos, cls, prio) {
  const el = document.createElement('div');
  el.className = 'room' + (cls ? ' ' + cls : '');
  el.textContent = text;
  if (sub) { const s = document.createElement('small'); s.textContent = sub; el.appendChild(s); }
  labelLayer.appendChild(el);
  return { el, pos, prio, w: 0, h: 0, shown: false };
}
const roomLabels = ROOMS.map((r) => Object.assign(makeLabel(r.t, r.s, P(r.u, r.v, (r.f === 2 ? Z2F : 0) + (r.z ?? 3.5)), '', r.p), { floor: r.f, pool: !!r.pool }));
const dimLabels = [];
let allLabels = [...roomLabels];
const v3 = new THREE.Vector3();
function updateLabels() {
  if (!modelGroup) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  const placed = [];
  const cand = [];
  for (const l of allLabels) {
    const isDim = l.el.classList.contains('dim');
    let want = isDim ? state.dims : (state.labels && (!l.pool || state.pool) && ((state.mode === 'main' && l.floor === 1) || (state.mode === 'upper' && l.floor === 2)));
    if (want) {
      v3.copy(l.pos).applyMatrix4(modelGroup.matrixWorld).project(camera);
      if (v3.z > 1 || v3.z < -1) want = false;
      l.x = (v3.x * 0.5 + 0.5) * w; l.y = (-v3.y * 0.5 + 0.5) * h;
      if (isDim && l.w) l.x = Math.min(Math.max(l.x, l.w / 2 + 6), w - l.w / 2 - 6);
      if (isDim && l.h) l.y = Math.min(Math.max(l.y, l.h / 2 + 6), h - l.h / 2 - 6);
    }
    if (want) cand.push(l); else if (l.shown) { l.el.classList.remove('on'); l.shown = false; l.px = undefined; }
  }
  cand.sort((a, b) => b.prio - a.prio);
  for (const l of cand) {
    if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
    const r = { x0: l.x - l.w / 2 - 3, x1: l.x + l.w / 2 + 3, y0: l.y - l.h / 2 - 3, y1: l.y + l.h / 2 + 3 };
    const hit = placed.some((q) => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0);
    if (hit) { if (l.shown) { l.el.classList.remove('on'); l.shown = false; } continue; }
    placed.push(r);
    if (Math.abs((l.px ?? -999) - l.x) > 0.5 || Math.abs((l.py ?? -999) - l.y) > 0.5) {
      l.px = l.x; l.py = l.y;
      l.el.style.transform = `translate(-50%, -50%) translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px)`;
    }
    if (!l.shown) { l.el.classList.add('on'); l.shown = true; }
  }
}

// ---------------------------------------------------------------- dimensions (model space, child of the model group)
let dimGroup = null;
function dimGroupInit() {
  if (dimGroup) return;
  dimGroup = new THREE.Group(); dimGroup.visible = false;
  modelGroup.add(dimGroup);
  const dimLine = (a, b, text, tickDir) => {
    const pts = [a, b];
    const t = tickDir.clone().multiplyScalar(0.45);
    for (const p of [a, b]) pts.push(p.clone().sub(t), p.clone().add(t));
    const g = new THREE.BufferGeometry().setFromPoints([pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]]);
    dimGroup.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1d2a3b })));
    if (text) dimLabels.push(makeLabel(text, null, a.clone().lerp(b, 0.5), 'dim', 20));
  };
  const yG = 0.05;
  dimLine(P(87.5, 54, yG), P(87.5, 0, yG), '54′-0″', new THREE.Vector3(0, 0, 1));
  dimLine(P(83, 58, yG), P(0, 58, yG), '83′-0″', new THREE.Vector3(1, 0, 0));
  const hx = new THREE.Vector3(1, 0, 0);
  dimLine(P(87.5, 58, 0), P(87.5, 58, 27.73), null, hx);
  for (const [z, t] of [[27.73, '≈ 27′-9″ ridge'], [21.8125, '21′-9¾″ plate'], [11.333, '11′-4″ plate']]) {
    const p = P(87.5, 58, z);
    dimGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([p.clone().sub(hx.clone().multiplyScalar(0.45)), p.clone().add(hx.clone().multiplyScalar(0.45))]), new THREE.LineBasicMaterial({ color: 0x1d2a3b })));
    dimLabels.push(makeLabel(t, null, p, 'dim', 20));
  }
  allLabels = [...roomLabels, ...dimLabels];
}

// ---------------------------------------------------------------- camera views
const VIEWS = {
  hero: { dir: [-0.52, 0.2, 0.83], box: 'full' },
  front: { dir: [0, 0.07, 1], box: 'full' },
  left: { dir: [-1, 0.1, 0], box: 'full' },
  rear: { dir: [0.0, 0.1, -1], box: 'full' },
  right: { dir: [1, 0.1, 0], box: 'full' },
  top: { dir: [0, 1, 0.0015], box: 'full' },
  bird: { dir: [0, 1, 0.0015], box: 'bird' },
  plan: { dir: [-0.22, 0.86, 0.46], box: 'mode' },
  pool: { dir: [0.5, 0.62, -0.6], box: 'pool' }
};
const ELEV_VIEWS = ['front', 'left', 'rear', 'right'];
let tween = null;
function fit(dirArr, pts) {
  const dir = new THREE.Vector3(...dirArr).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up, dir).normalize();
  const cu = new THREE.Vector3().crossVectors(dir, right).normalize();
  const w = stage.clientWidth, h = stage.clientHeight;
  const padTop = 24 / h, padBot = 24 / h;
  const usableV = Math.max(0.3, 1 - padTop - padBot), usableH = 0.94;
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity, c0 = Infinity, c1 = -Infinity;
  for (const p of pts) {
    const a = p.dot(right), b = p.dot(cu), c = p.dot(dir);
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); c0 = Math.min(c0, c); c1 = Math.max(c1, c);
  }
  const target = new THREE.Vector3().addScaledVector(right, (a0 + a1) / 2).addScaledVector(cu, (b0 + b1) / 2).addScaledVector(dir, (c0 + c1) / 2);
  if (camera.isOrthographicCamera) {
    const H = Math.max((b1 - b0) / usableV, (a1 - a0) / (usableH * camera.aspect));
    const off = cu.clone().multiplyScalar(-(padBot - padTop) * H / 2);
    const t = target.clone().add(off);
    return { pos: t.clone().addScaledVector(dir, 160), target: t, H };
  }
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * camera.aspect;
  let D = 0;
  for (const p of pts) {
    const c = p.clone().sub(target), z = c.dot(dir);
    D = Math.max(D, z + Math.abs(c.dot(cu)) / (tv * usableV), z + Math.abs(c.dot(right)) / (th * usableH));
  }
  const off = cu.clone().multiplyScalar(-(padBot - padTop) * tv * D);
  return { pos: target.clone().addScaledVector(dir, D).add(off), target: target.add(off), H: null };
}
function setOrthoFrustum(H) {
  const a = camera.aspect;
  camera.top = H / 2; camera.bottom = -H / 2;
  camera.left = -H * a / 2; camera.right = H * a / 2;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
}
let lastView = 'hero';
function setView(name, instant) {
  const v = VIEWS[name]; if (!v || !modelGroup) return;
  lastView = name;
  swapCamera((state.elev && ELEV_VIEWS.includes(name)) || name === 'bird');
  if (v.box === 'pool' && !state.pool) { state.pool = true; document.getElementById('t-pool').checked = true; setMode(state.mode, false); }
  const hull = HULL[state.mode].map(MW);
  const lotPts = LOT_WORLD.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const pts = v.box === 'pool' ? POOL_VIEW_PTS.map(MW)
    : v.box === 'bird' ? [...layerFitPts(), ...hull]
    : v.box === 'mode' ? [...hull, ...(state.dims ? DIM_PTS.map(MW) : []), ...(state.pool ? POOL_PTS.map(MW) : []), ...lotPts]
    : [...hull, ...(state.dims ? DIM_PTS.map(MW) : []), ...(state.pool ? POOL_PTS.map(MW) : [])];
  const { pos, target, H } = fit(v.dir, pts);
  if (instant || reduceMotion) {
    camera.position.copy(pos); controls.target.copy(target);
    if (H) setOrthoFrustum(H);
    controls.update(); tween = null; invalidate(3); return;
  }
  const H0 = camera.isOrthographicCamera ? (camera.top - camera.bottom) / camera.zoom : null;
  tween = { t0: performance.now(), dur: 900, p0: camera.position.clone(), p1: pos, q0: controls.target.clone(), q1: target, H0, H1: H };
  invalidate(3);
}
function stepTween(now) {
  if (!tween) return;
  const k = Math.min(1, (now - tween.t0) / tween.dur);
  const e = 1 - Math.pow(1 - k, 4);
  const o0 = tween.p0.clone().sub(tween.q0), o1 = tween.p1.clone().sub(tween.q1);
  const l = THREE.MathUtils.lerp(o0.length(), o1.length(), e);
  const q = new THREE.Quaternion().setFromUnitVectors(o0.clone().normalize(), o1.clone().normalize());
  const o = o0.clone().normalize().applyQuaternion(new THREE.Quaternion().slerp(q, e)).multiplyScalar(l);
  controls.target.lerpVectors(tween.q0, tween.q1, e);
  camera.position.copy(controls.target).add(o);
  if (tween.H1 && tween.H0) setOrthoFrustum(THREE.MathUtils.lerp(tween.H0, tween.H1, e));
  if (k >= 1) tween = null;
}
function setMode(mode, moveCamera = true) {
  state.mode = mode;
  const show = { site: true, f1: state.house, f2: state.house && mode !== 'main', roof_lower: state.house && mode !== 'main', roof_upper: state.house && mode === 'exterior', pool: state.pool, nopool: !state.pool };
  for (const [g, arr] of Object.entries(groups)) for (const o of arr) o.visible = show[g] && !o.userData.keepHidden;
  if (wallPatchMesh) wallPatchMesh.visible = state.house;
  applyLawn();
  invalidate(3, true);
  document.querySelectorAll('.segmented button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === mode)));
  if (moveCamera) setView(mode === 'exterior' ? 'hero' : 'plan');
}

// ---------------------------------------------------------------- sun controls
const sunState = { date: '2026-11-23', mins: 690 };
let shadowDim = 1;   // Shadow slider on the Sun pane: 1 is the standard look
let studyMode = false;   // Shadow Study on the Sun pane: the retired /shadow page's lighting recipe
// Pool in sun readout: the share of the pool water surface with a clear line
// to the sun, sampled on a grid over the water and ray-tested against the
// same meshes that cast the shadows in the scene (screen and glass cast
// none, so they shade none here either).
let poolSunPts = null, poolOccluders = [], poolSunKey = '';
let poolSunStamp = 0;   // Wall time the last pool sweep finished: the sweep is the expensive part of a sun update, so it is throttled (see updatePoolSun)
let poolSunLightPts = [], poolSunLightKey = '';   // The light sample's points and key, used while the sun is in motion (see updatePoolSun)
let poolSunShown = null, poolSunTarget = null, poolSunWritten = null;   // The readout's eased display: the shown value glides to the target in the frame loop (see easePoolSun)
let poolEaseStamp = 0;
let poolSettleCall = false;   // The update in flight came from the settle sweep: its figure becomes the target, not an instant write
let sunDragging = false;   // The time slider is being dragged: the full sweep waits for the settle
let poolSettleTimer = 0;
function schedulePoolSettle() {
  // The full sweep runs once the sun has been still for 200 ms: Play
  // stopped, or the last slider input 200 ms behind. Every motion
  // source arms this; the callback re-checks that motion really ended.
  clearTimeout(poolSettleTimer);
  poolSettleTimer = setTimeout(() => {
    poolSettleTimer = 0;
    sunDragging = false;
    if (!playKind) sweepPoolSun();
  }, 200);
}
function sweepPoolSun() {
  const [y, mo, d] = sunState.date.split('-').map(Number);
  const { alt, az } = sunPosition(y, mo, d, sunState.mins);
  const altr = alt * RAD, azr = az * RAD;
  const dir = new THREE.Vector3(Math.cos(altr) * Math.sin(azr), Math.sin(altr), -Math.cos(altr) * Math.cos(azr));
  poolSettleCall = true;
  updatePoolSun(alt, az, dir);
  poolSettleCall = false;
}
const poolSunEl = document.getElementById('sf-pool');
const poolSunRc = new THREE.Raycaster();
function buildPoolSunSamples() {
  modelGroup.updateMatrixWorld(true);
  poolOccluders = [];
  const waters = [];
  modelGroup.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.mat === 'water') waters.push(o);
    else if (o.castShadow) poolOccluders.push(o);
  });
  const pts = [];
  const down = new THREE.Vector3(0, -1, 0);
  const rc = new THREE.Raycaster();
  const step = 1.25 * FT;
  for (const w of waters) {
    const bb = new THREE.Box3().setFromObject(w);
    for (let x = bb.min.x + step / 2; x < bb.max.x; x += step) {
      for (let z = bb.min.z + step / 2; z < bb.max.z; z += step) {
        rc.set(new THREE.Vector3(x, bb.max.y + 1, z), down);
        rc.far = 2;
        const hit = rc.intersectObject(w, false);
        if (hit.length) pts.push(hit[0].point.clone());
      }
    }
  }
  poolSunPts = pts;
  // The light sample's points: a fixed coarsening of the grid, every
  // stride-th point, so the subset spreads over every water surface in
  // proportion and its figure approximates the full sweep's. The retired
  // /shadow page sampled 18 points, but its occluders were light
  // geometry (its whole update cost 2 ms); against this scene's meshes
  // the subset is sized by measured cost in the test browser: candidate
  // counts of 12 to 24 measured medians of 13 to 22 ms per call in
  // isolation, over the single-digit ceiling, and 10 points measured a
  // 6 to 7 ms median, so the subset is 10 points. The figure is coarser
  // while the sun moves (steps of about a tenth), and the readout eases
  // toward it (see easePoolSun), so the steps read as a glide; the
  // exact figure lands at the settle.
  const stride = Math.max(1, Math.round(pts.length / 10));
  poolSunLightPts = pts.filter((_, i) => i % stride === 0);
  buildPoolGpuProbe(waters);
}
// ----------------------------------------------------------------
// The rendered-shadow figure (this sample's motion path).
//
// Construction: a small private scene holding clones of the page's own
// water meshes and shadow casters, lit by a twin of the sun (same
// position, target, shadow camera, bias and map size, so its shadow is
// the shadow the page renders), and a top-down orthographic camera
// fitted to the water's extent. The water clones carry ShadowMaterial:
// over a white ground each of their pixels comes out as the rendered
// shadow mask itself, 1 where the sun reaches the water and 0 where it
// does not, fractional across the soft edge. The figure is the
// mask-weighted mean of that value over the water's own pixels:
//
//   figure = round(100 * sum(mask * shadowed / reference) / sum(mask))
//
// where mask is the water's coverage, rendered once (the water does
// not move), shadowed is the render with the twin casting, and
// reference is the same render with the twin not casting, which reads
// the ground's own level at every pixel and so calibrates the ratio.
// Edge softness is counted fractionally by construction: a pixel the
// soft shadow half covers counts as half lit. The casters stand on the
// probe camera's own layer with materials that write neither colour
// nor depth, so they are never drawn yet still cast: this three build
// tests a caster's layers against the rendering camera, not the
// shadow camera, so a private caster layer would silently cast
// nothing (measured: the figure read a shadowless 100). For the one
// mask render, where an override material would draw them, the
// casters are hidden instead. The probe feeds the readout only; the
// page's own rendering is never touched, apart from the renderer's
// target and shadow-refresh flag, both restored.
let poolGpu = null;
let poolGpuBufA = null, poolGpuBufB = null;
let poolGpuLastCost = 0;   // ms the last probe computation took (the cost record reads it)

function buildPoolGpuProbe(waters) {
  poolGpu = null;
  if (!waters.length || !poolOccluders.length) return;
  const bb = new THREE.Box3();
  for (const w of waters) bb.union(new THREE.Box3().setFromObject(w));
  if (bb.isEmpty()) return;
  const size = new THREE.Vector3(); bb.getSize(size);
  const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  const hx = size.x / 2 + 1, hz = size.z / 2 + 1;
  const px = 512 / (2 * Math.max(hx, hz));
  const W = Math.max(32, Math.round(2 * hx * px)), H = Math.max(32, Math.round(2 * hz * px));
  const pscene = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.castShadow = true;
  light.shadow.mapSize.set(sun.shadow.mapSize.x, sun.shadow.mapSize.y);
  Object.assign(light.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 400 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.bias = sun.shadow.bias;
  light.shadow.normalBias = sun.shadow.normalBias;
  light.shadow.radius = sun.shadow.radius;
  light.shadow.intensity = sun.shadow.intensity;
  light.target.position.copy(CENTRE);
  pscene.add(light, light.target);
  const waterMat = new THREE.ShadowMaterial({ opacity: 1 });
  for (const w of waters) {
    const c = new THREE.Mesh(w.geometry, waterMat);
    c.matrixAutoUpdate = false; c.matrix.copy(w.matrixWorld);
    c.receiveShadow = true; c.frustumCulled = false;
    pscene.add(c);
  }
  const castClones = [];
  for (const o of poolOccluders) {
    const om = Array.isArray(o.material) ? o.material[0] : o.material;
    const m = new THREE.MeshBasicMaterial();
    m.colorWrite = false; m.depthWrite = false;
    if (om) {
      m.side = om.side; m.shadowSide = om.shadowSide;
      m.alphaTest = om.alphaTest || 0;
      if (om.map) m.map = om.map;
      if (om.alphaMap) m.alphaMap = om.alphaMap;
    }
    const c = new THREE.Mesh(o.geometry, m);
    c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld);
    c.castShadow = true; c.frustumCulled = false;
    castClones.push(c);
    pscene.add(c);
  }
  const cam = new THREE.OrthographicCamera(-hx, hx, hz, -hz, 1, 400);
  cam.position.set(cx, 200, cz);
  cam.up.set(0, 0, -1);
  cam.lookAt(cx, 0, cz);
  cam.updateMatrixWorld(true);
  const rt = new THREE.WebGLRenderTarget(W, H);
  poolGpu = { scene: pscene, light, cam, rt, W, H, mask: null, maskSum: 0 };
  poolGpuBufA = new Uint8Array(W * H * 4);
  poolGpuBufB = new Uint8Array(W * H * 4);
  // The mask: the water's coverage, white water on a black ground, no
  // light and no shadows. The water never moves, so this renders once.
  pscene.background = new THREE.Color(0x000000);
  light.castShadow = false;
  for (const c of castClones) c.visible = false;
  pscene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(pscene, cam);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, poolGpuBufA);
  renderer.setRenderTarget(prev);
  pscene.overrideMaterial = null;
  for (const c of castClones) c.visible = true;
  const mask = new Float32Array(W * H);
  let sum = 0;
  for (let i = 0; i < W * H; i++) { const v = poolGpuBufA[i * 4] / 255; mask[i] = v; sum += v; }
  poolGpu.mask = mask; poolGpu.maskSum = sum;
  pscene.background = new THREE.Color(0xffffff);
  if (!sum) poolGpu = null;
}

function poolGpuFigure(dir) {
  if (!poolGpu) return null;
  const t0 = performance.now();
  const g = poolGpu;
  g.light.position.copy(CENTRE).addScaledVector(dir, 170);
  g.light.target.position.copy(CENTRE);
  g.light.target.updateMatrixWorld();
  if (g.light.shadow.mapSize.x !== sun.shadow.mapSize.x || g.light.shadow.mapSize.y !== sun.shadow.mapSize.y) {
    g.light.shadow.mapSize.set(sun.shadow.mapSize.x, sun.shadow.mapSize.y);
    if (g.light.shadow.map) { g.light.shadow.map.dispose(); g.light.shadow.map = null; }
  }
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(g.rt);
  g.light.castShadow = true;
  renderer.shadowMap.needsUpdate = true;
  renderer.render(g.scene, g.cam);
  renderer.readRenderTargetPixels(g.rt, 0, 0, g.W, g.H, poolGpuBufA);
  g.light.castShadow = false;
  renderer.render(g.scene, g.cam);
  renderer.readRenderTargetPixels(g.rt, 0, 0, g.W, g.H, poolGpuBufB);
  renderer.setRenderTarget(prev);
  let num = 0;
  const mask = g.mask;
  for (let i = 0; i < mask.length; i++) {
    const m = mask[i];
    if (!m) continue;
    const ref = poolGpuBufB[i * 4];
    num += m * (ref > 0 ? Math.min(1, poolGpuBufA[i * 4] / ref) : 0);
  }
  poolGpuLastCost = performance.now() - t0;
  return Math.round(100 * num / g.maskSum);
}

function poolSunFigure(pts, dir) {
  poolSunRc.far = 400;
  let lit = 0;
  const org = new THREE.Vector3();
  for (const pt of pts) {
    org.copy(pt).addScaledVector(dir, 0.05);
    poolSunRc.set(org, dir);
    if (!poolSunRc.intersectObjects(poolOccluders, false).length) lit++;
  }
  return Math.round(100 * lit / pts.length);
}
function writePoolFigure() {
  const v = Math.round(poolSunShown);
  if (v !== poolSunWritten) { poolSunWritten = v; poolSunEl.textContent = v + '%'; }
}
function setPoolFigure(fig, ease) {
  // The single doorway to the readout's number. Non-motion updates set
  // the figure at once, exactly as the page has always done; on the
  // motion path, and when the settle sweep lands, the figure becomes
  // the target and the display glides to it in the frame loop.
  poolSunTarget = fig;
  if (!ease || poolSunShown === null) { poolSunShown = fig; writePoolFigure(); }
}
function easePoolSun(now) {
  // Exponential approach on real elapsed time, tau 90 ms: a full swing
  // is inside half a point in about half a second, and a step of a
  // tenth crosses in 1 to 2 points a frame at 60 frames a second, so
  // the number travels the way the shadow travels. Snaps the last
  // half point so the display lands exactly on the figure.
  if (poolSunShown === null || poolSunTarget === null || poolSunShown === poolSunTarget) { poolEaseStamp = now; return; }
  const dt = poolEaseStamp ? Math.min(100, now - poolEaseStamp) : 0;
  poolEaseStamp = now;
  if (dt <= 0) return;
  let next = poolSunShown + (poolSunTarget - poolSunShown) * (1 - Math.exp(-dt / 90));
  if (Math.abs(poolSunTarget - next) < 0.5) next = poolSunTarget;
  poolSunShown = next;
  writePoolFigure();
}
function updatePoolSun(alt, az, dir) {
  if (!poolSunEl) return;
  if (!poolSunPts || !poolSunPts.length) { poolSunEl.textContent = ''; poolSunShown = poolSunTarget = poolSunWritten = null; return; }
  if (alt <= 0) { poolSunKey = 'night'; poolSunLightKey = 'night'; setPoolFigure(0, false); return; }
  const key = Math.round(alt * 2) + '/' + Math.round(az * 2);
  // While the sun is in motion (Play running, or the time slider being
  // dragged) the full sweep never runs. In this sample the readout
  // instead tracks live from the rendered shadow itself (see
  // poolGpuFigure), recomputed on every call against the sun's current
  // position and set at once, so the figure moves the way the shadow
  // moves and the easing stays out of the motion path. The probe feeds
  // this readout only: it never touches the rendered shadows, which
  // come from the shadow map alone. If the probe is unavailable the
  // standing light sample below still runs, so the readout never
  // breaks. When the motion settles, the full sweep below replaces the
  // motion figure with the exact one (see schedulePoolSettle).
  if (playKind || sunDragging) {
    const fig = poolGpuFigure(dir);
    if (fig !== null) { poolSunLightKey = key; setPoolFigure(fig, false); return; }
    if (key === poolSunLightKey || !poolSunLightPts.length) return;
    poolSunLightKey = key;
    setPoolFigure(poolSunFigure(poolSunLightPts, dir), true);
    return;
  }
  if (key === poolSunKey) return;
  // At most one sweep per 150 ms of wall time, whatever calls: the shadow
  // moves on every sun update, only this readout waits. The stamp is taken
  // when a sweep finishes, so a sweep's own cost does not re-arm the next.
  if (performance.now() - poolSunStamp < 150) return;
  poolSunKey = key;
  setPoolFigure(poolSunFigure(poolSunPts, dir), poolSettleCall);
  poolSunStamp = performance.now();
}
const fmtClock = (mins) => {
  if (mins === null || mins === undefined || isNaN(mins)) return '--:--';
  const m = Math.round(mins);
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
function applySun() {
  const [y, mo, d] = sunState.date.split('-').map(Number);
  const { alt, az } = sunPosition(y, mo, d, sunState.mins);
  const altr = alt * RAD, azr = az * RAD;
  const dir = new THREE.Vector3(Math.cos(altr) * Math.sin(azr), Math.sin(altr), -Math.cos(altr) * Math.cos(azr));
  sun.position.copy(CENTRE).addScaledVector(dir, 170);
  const day = Math.max(0, Math.sin(altr));
  sun.intensity = 3.0 * Math.min(1, day * 3.2);
  const fill = Math.min(1, day * 1.6 + 0.15);
  hemi.intensity = (studyMode ? 0.25 + 0.40 * fill : 0.35 + 0.6 * fill) * shadowDim;
  const t = sunTimes(y, mo, d);
  document.getElementById('sun-clock').textContent = fmtClock(sunState.mins);
  document.getElementById('sf-rise').textContent = fmtClock(t.rise);
  document.getElementById('sf-noon').textContent = fmtClock(t.noon);
  document.getElementById('sf-set').textContent = fmtClock(t.set);
  document.getElementById('sf-alt').textContent = alt.toFixed(1) + '°';
  document.getElementById('sf-az').textContent = az.toFixed(1) + '°';
  updatePoolSun(alt, az, dir);
  invalidate(2, true);
}
const sunDateEl = document.getElementById('sun-date');
const sunTimeEl = document.getElementById('sun-time');
function syncSunInputs() { sunDateEl.value = sunState.date; sunTimeEl.value = sunState.mins; }
sunDateEl.addEventListener('change', () => { sunState.date = sunDateEl.value || sunState.date; stopPlay(); applySun(); });
sunTimeEl.addEventListener('input', () => { sunState.mins = +sunTimeEl.value; stopPlay(); sunDragging = true; applySun(); schedulePoolSettle(); });
const shadowRangeEl = document.getElementById('shadow-range');
const shadowValEl = document.getElementById('shadow-val');
function syncShadow() { const v = +shadowRangeEl.value; shadowValEl.textContent = v + '%'; shadowDim = v <= 50 ? 1 + (50 - v) * 0.012 : 1 - (v - 50) * 0.017; }
shadowRangeEl.addEventListener('input', () => { syncShadow(); applySun(); });
// Shadow Study: one tap puts the page into the retired /shadow page's
// study settings, the pale Shadow natural ground and its lighting recipe
// (no tone mapping, no environment fill, and the lower hemisphere
// constants applySun reads while studyMode stands). Pressing it again
// restores the ground the user had and the standing lighting. The ground
// moves through the Ground pane's own buttons, so that pane shows the
// change too. A viewing state only: nothing is stored, and a fresh load
// stands exactly as the page stands without it.
let studyPrevBase = null;
const studyBtn = document.getElementById('sun-study');
function refreshPrograms() {
  scene.traverse((o) => {
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.needsUpdate = true;
  });
}
function setStudyMode(on) {
  if (on === studyMode) return;
  studyMode = on;
  studyBtn.classList.toggle('on', on);
  studyBtn.setAttribute('aria-pressed', String(on));
  if (on) {
    studyPrevBase = state.base;
    renderer.toneMapping = THREE.NoToneMapping;
    scene.environmentIntensity = 0;
    shadowRangeEl.disabled = true;
    if (state.base !== 'shadownat') document.querySelector('#seg-variant button[data-v="shadownat"]').click();
  } else {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    scene.environmentIntensity = 0.45;
    shadowRangeEl.disabled = false;
    const prev = studyPrevBase;
    studyPrevBase = null;
    if (prev && state.base !== prev) document.querySelector('#seg-variant button[data-v="' + prev + '"]').click();
  }
  refreshPrograms();
  applySun();
}
studyBtn.addEventListener('click', () => setStudyMode(!studyMode));
function setSunMins(m) { sunState.mins = Math.round(m); syncSunInputs(); applySun(); }
document.getElementById('sun-rise').addEventListener('click', () => { const [y, mo, d] = sunState.date.split('-').map(Number); const t = sunTimes(y, mo, d); if (t.rise !== null) setSunMins(t.rise); });
document.getElementById('sun-noon').addEventListener('click', () => { const [y, mo, d] = sunState.date.split('-').map(Number); const t = sunTimes(y, mo, d); if (t.noon !== null) setSunMins(t.noon); });
document.getElementById('sun-set').addEventListener('click', () => { const [y, mo, d] = sunState.date.split('-').map(Number); const t = sunTimes(y, mo, d); if (t.set !== null) setSunMins(t.set); });
document.getElementById('sun-longest').addEventListener('click', () => { sunState.date = sunState.date.slice(0, 4) + '-06-21'; syncSunInputs(); applySun(); });
document.getElementById('sun-shortest').addEventListener('click', () => { sunState.date = sunState.date.slice(0, 4) + '-12-21'; syncSunInputs(); applySun(); });
// Play runs inside the frame loop, advancing by real elapsed time (the
// retired /shadow page's mechanism), so the shadow moves on every frame.
// The overall speeds are the standing ones: 5 minutes of sun per 60 ms
// for Play day, one day per 110 ms for Play year, the year accumulated
// fractionally so no motion is lost to rounding. Play day likewise
// carries fractional minutes; the clock and slider round for display.
// While Play runs the render steps down (setPlayQuality) and the pool
// readout tracks from the light sample; stopping restores the standing
// render quality at once and settles the readout with the full sweep.
let playKind = null, lastStamp = 0, playDays = 0;
function stopPlay() {
  const was = playKind;
  playKind = null; playDays = 0;
  document.getElementById('sun-playday').textContent = 'Play day';
  document.getElementById('sun-playyear').textContent = 'Play year';
  if (was) { setPlayQuality(false); schedulePoolSettle(); }
}
function startPlay(kind, btn, label) {
  if (playKind === kind) { stopPlay(); return; }
  if (playKind) {
    // Switching kinds: the motion continues, so the render stays
    // stepped down and no settle is armed; only the labels reset.
    playKind = null; playDays = 0;
    document.getElementById('sun-playday').textContent = 'Play day';
    document.getElementById('sun-playyear').textContent = 'Play year';
  } else {
    setPlayQuality(true);
  }
  playKind = kind;
  lastStamp = performance.now();
  btn.textContent = 'Stop';
}
function stepPlay(now) {
  const dt = Math.min(100, now - lastStamp);
  lastStamp = now;
  if (dt <= 0) return;
  if (playKind === 'day') {
    sunState.mins += dt * (5 / 60);
    if (sunState.mins > 1260) sunState.mins = 300;
  } else {
    playDays += dt * (1 / 110);
    const whole = Math.floor(playDays);
    if (whole > 0) {
      playDays -= whole;
      const d = new Date(sunState.date + 'T12:00:00');
      d.setDate(d.getDate() + whole);
      sunState.date = d.toISOString().slice(0, 10);
    }
  }
  syncSunInputs(); applySun();
}
document.getElementById('sun-playday').addEventListener('click', (e) => startPlay('day', e.currentTarget));
document.getElementById('sun-playyear').addEventListener('click', (e) => startPlay('year', e.currentTarget));

// ---------------------------------------------------------------- UI wiring
document.querySelectorAll('.segmented button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.querySelector('.segmented').addEventListener('keydown', (e) => {
  const btns = [...document.querySelectorAll('.segmented button')];
  const i = btns.findIndex((b) => b.getAttribute('aria-checked') === 'true');
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const n = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
    n.focus(); setMode(n.dataset.mode); e.preventDefault();
  }
});
document.querySelectorAll('.chips button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
document.getElementById('t-house').addEventListener('change', (e) => { state.house = e.target.checked; setMode(state.mode, false); });
document.getElementById('t-pool').addEventListener('change', (e) => { state.pool = e.target.checked; setMode(state.mode, false); });
document.getElementById('t-lawn').addEventListener('change', (e) => { state.lawn = e.target.checked; applyLawn(); invalidate(); });
document.getElementById('t-labels').addEventListener('change', (e) => { state.labels = e.target.checked; invalidate(); });
document.getElementById('t-dims').addEventListener('change', (e) => { state.dims = e.target.checked; if (dimGroup) dimGroup.visible = state.dims; invalidate(); });
document.getElementById('t-elev').addEventListener('change', (e) => { state.elev = e.target.checked; setView(lastView); });
document.getElementById('t-spin').addEventListener('change', (e) => { state.spin = e.target.checked; controls.autoRotate = state.spin; invalidate(); });
document.getElementById('t-sat').addEventListener('change', (e) => { state.sat = e.target.checked; applyLayers(); });
document.querySelectorAll('#seg-variant button').forEach((b) => b.addEventListener('click', () => {
  state.base = b.dataset.v;
  document.querySelectorAll('#seg-variant button').forEach((x) => x.classList.toggle('on', x === b));
  applyLayers();
}));
for (const d of OV_DEFS) {
  const el = document.getElementById('t-ov-' + d.key);
  if (el) el.addEventListener('change', (e) => { state.ov[d.key] = e.target.checked; applyLayers(); });
}
// Layers pane additions: per layer opacity sliders and per group
// Show / Hide pairs, in the Lot Viewer's forms. Every overlay layer is a
// textured plane whose material is already transparent, so the slider
// drives the material opacity of the layer's own meshes, main sheet and
// detail sheet alike. A slider moved above zero on a layer that is off
// turns that layer on, as the Lot Viewer's sliders do.
const LAYER_GROUPS = [
  ['floor1', 'floor2'],
  ['property', 'surveylines', 'surveydata'],
  ['flood', 'floodmap', 'floodold', 'floodmapold'],
  ['mhside', 'mhback', 'mhfront', 'mhcorner', 'meside', 'meback', 'mecorner'],
  ['street', 'highlight']
];
function syncCellOff(key) {
  const cell = document.querySelector('.laycell[data-cell="' + key + '"]');
  const el = document.getElementById('t-ov-' + key);
  if (cell && el) cell.classList.toggle('off', !el.checked);
}
for (const d of OV_DEFS) {
  const el = document.getElementById('t-ov-' + d.key);
  if (el) el.addEventListener('change', () => syncCellOff(d.key));
  syncCellOff(d.key);
  const rng = document.querySelector('.oprange[data-key="' + d.key + '"]');
  const pct = document.querySelector('.pct[data-pct="' + d.key + '"]');
  if (rng) rng.addEventListener('input', () => {
    state.op[d.key] = +rng.value;
    if (pct) pct.textContent = rng.value + '%';
    if (+rng.value > 0 && el && !el.checked) { el.checked = true; state.ov[d.key] = true; syncCellOff(d.key); applyLayers(); }
    applyOpacity(d.key);
  });
}
document.querySelectorAll('#pane-layers .sec-all').forEach((b) => b.addEventListener('click', () => {
  const on = b.dataset.act === 'show';
  for (const key of LAYER_GROUPS[+b.dataset.grp]) {
    const el = document.getElementById('t-ov-' + key);
    if (el) { el.checked = on; syncCellOff(key); }
    state.ov[key] = on;
  }
  applyLayers();
}));
function setAllLayers(on) {
  state.sat = on; document.getElementById('t-sat').checked = on;
  for (const d of OV_DEFS) { state.ov[d.key] = on; const el = document.getElementById('t-ov-' + d.key); if (el) el.checked = on; syncCellOff(d.key); }
  applyLayers();
}
document.getElementById('layers-all').addEventListener('click', () => setAllLayers(true));
document.getElementById('layers-none').addEventListener('click', () => setAllLayers(false));
document.getElementById('layers-reset').addEventListener('click', () => {
  stopPlay();
  state.house = state.pool = state.lawn = state.labels = true;
  state.dims = state.elev = state.spin = false;
  for (const [id, v] of [['t-house', 1], ['t-pool', 1], ['t-lawn', 1], ['t-labels', 1], ['t-dims', 0], ['t-elev', 0], ['t-spin', 0]]) document.getElementById(id).checked = !!v;
  controls.autoRotate = false;
  if (dimGroup) dimGroup.visible = false;
  state.sat = true; document.getElementById('t-sat').checked = true;
  state.base = 'render';
  document.querySelectorAll('#seg-variant button').forEach((x) => x.classList.toggle('on', x.dataset.v === 'render'));
  for (const d of OV_DEFS) { state.ov[d.key] = d.on; const el = document.getElementById('t-ov-' + d.key); if (el) el.checked = d.on; }
  for (const d of OV_DEFS) {
    state.op[d.key] = 100;
    const rng = document.querySelector('.oprange[data-key="' + d.key + '"]');
    const pct = document.querySelector('.pct[data-pct="' + d.key + '"]');
    if (rng) rng.value = 100;
    if (pct) pct.textContent = '100%';
    syncCellOff(d.key);
    applyOpacity(d.key);
  }
  sunState.date = '2026-11-23'; sunState.mins = 690; syncSunInputs(); shadowRangeEl.value = 50; syncShadow(); applySun();
  applyLayers();
  setMode('exterior', false);
  setView('hero');
});
document.getElementById('photo').addEventListener('click', () => {
  dirty = Math.max(dirty, 2); renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  canvas.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'the-isle-3d-view.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
});
document.getElementById('full').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else stage.requestFullscreen?.();
});
document.getElementById('download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = './model.glb'; a.download = 'the-isle-3d-model.glb'; a.click();
});
document.getElementById('menu-hide').addEventListener('click', () => {
  if (matchMedia('(max-width: 760px)').matches) { document.getElementById('panel').classList.remove('open'); return; }
  document.body.classList.add('panelhidden'); resize();
});
document.getElementById('menu-show').addEventListener('click', () => {
  if (matchMedia('(max-width: 760px)').matches) { document.getElementById('panel').classList.add('open'); return; }
  document.body.classList.remove('panelhidden'); resize();
});

// ---------------------------------------------------------------- frame loop
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  persp.aspect = w / h; persp.updateProjectionMatrix();
  ortho.aspect = w / h; ortho.updateProjectionMatrix();
  invalidate();
}
new ResizeObserver(resize).observe(stage);
window.addEventListener('resize', resize);
function frame(now) {
  requestAnimationFrame(frame);
  if (playKind) stepPlay(now);
  easePoolSun(now);
  if (tween) { stepTween(now); dirty = Math.max(dirty, 2); }
  if (controls.autoRotate) dirty = Math.max(dirty, 2);
  if (dirty > 0) {
    controls.update();
    renderer.render(scene, camera);
    updateLabels();
    dirty--;
  }
}
window.__viewer = { ready: false, state, setMode, setView, invalidate, get camera() { return camera; }, get controls() { return controls; } };
resize();
syncSunInputs();
applySun();
loadModel();
requestAnimationFrame(frame);
