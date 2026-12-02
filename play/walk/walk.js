// The Isle - Walkthrough sample (separate page, /play/walk/).
// A first-person walk through the standing model, loaded by its root
// address from /build/3d/ (no copy on this page), starting in the Lounge
// and running out through the pocket sliders and the lanai's rear opening
// to the terrace and the pool edge. The sun rig, the sun pane forms and
// the model handling follow build/3d/app.js exactly; while the Sun pane
// is open the page takes the 3D page's Shadow Study treatment, and the
// standing look returns when it closes. The pool-in-sun figure is not
// part of this sample.
// Doors built on this page only (the shared model is untouched): the
// front pair at the foyer, hinged and swinging in, and the corner pocket
// sliders between the Lounge and the Lanai: three panels of 1.239 m on
// the long wall pocketing west, two on the corner return parking in
// the pocket recess on the Lanai side of the Dining Room wall mass,
// and no post at the corner, as the plans draw it.
// Openings patch round (round one of the walkthrough full build, the
// openings audit's patch list): where the model seals a drawn opening,
// the wall segment is hidden on this page and rebuilt with the opening,
// in the model's own materials and thickness; where the plan draws a
// wall the model lacks, it is built the same way. The patches: the Pool
// Bath south wall, the Master Closet door from the suite, the Guest
// Suite entry and Guest Bath doors, the Pantry door, the Day Room door,
// the Loft closet door and the Loft to Studio Bath hall passage on
// floor 2, the Dining Room slider (two operable panels where the fixed
// glass stood over a stucco knee wall) and the Pool Bath lanai door as
// a hinged operable door on its own button. One audit item is not
// built: the Master Closet's second door at the stair top (M5),
// which the sources do not settle and the user directed be left
// unbuilt. Figures, evidence and the unsettled reasoning are
// recorded in patch-round-notes.md.
// Property round (round two of the full build): the whole property
// walks. The stair flight's wood joins the floor set (the probe
// follows its treads) and the solid set (its mass stands solid from
// its sides, and the floor-2 arrival guard, also wood, holds the
// well's east and south edges); floor 2's siding shell joins the
// solid set, so the Loft's south wall stops the walker like every
// other wall; the lawn joins the floor set, so the lot walks end to
// end; and the walker's substep holds its position where the floor
// probe finds no surface within its step window, so a drop stops
// the walker at the edge, never a fall (this holds the well's
// unrailed west edge and the lot's boundary). Start points (the
// user's direction, Dec 1, 2026): a Start control in the control bar
// offers the Lounge, the Front Door, the Front Yard, the Backyard,
// the Master Suite and the Loft; Start Again returns to the chosen
// start. Figures and the sweep are recorded in
// property-round-notes.md.
// Decided-items round: the Day Room door widened westward to the
// model's standard 0.81 m (opening x 3.83 to 4.64, the drawn hinge
// post at its east end kept as it stands), and the two missing panes
// of the Loft south windows' drawn triple group built at the drawn
// centres and width beside the model's middle pane, both the user's
// picks of Dec 1, 2026. Figures in decided-items-notes.md.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const FT = 0.3048;
// model-space helpers (the model's own plan coordinates, feet), as app.js
const P = (u, v, z = 0) => new THREE.Vector3((54 - v) * FT, z * FT, (u - 83) * FT);
const CENTRE = new THREE.Vector3(-5.55, 0, -11.94); // house centre, world

const canvas = document.getElementById('view');
const coarse = matchMedia('(pointer: coarse)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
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

const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 600);

// ---------------------------------------------------------------- sun (NOAA, from the /shadow study, as app.js)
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
const sm = coarse ? 2048 : 4096;
sun.shadow.mapSize.set(sm, sm);
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 400 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035;
sun.target.position.copy(CENTRE);
scene.add(sun, sun.target);

const sunState = { date: '2026-11-23', mins: 690 };
let studyMode = false; // the Shadow Study treatment, while the Sun pane is open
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
  // As app.js: in study mode the fill weakens. This page has no shadow
  // slider, so app.js's shadowDim factor is 1 here.
  hemi.intensity = studyMode ? 0.25 + 0.40 * fill : 0.35 + 0.6 * fill;
  const t = sunTimes(y, mo, d);
  document.getElementById('sun-clock').textContent = fmtClock(sunState.mins);
  document.getElementById('sf-rise').textContent = fmtClock(t.rise);
  document.getElementById('sf-noon').textContent = fmtClock(t.noon);
  document.getElementById('sf-set').textContent = fmtClock(t.set);
  document.getElementById('sf-alt').textContent = alt.toFixed(1) + '°';
  document.getElementById('sf-az').textContent = az.toFixed(1) + '°';
  renderer.shadowMap.needsUpdate = true;
}
// The Shadow Study treatment, as app.js implements it: no tone mapping,
// no environment light, the weak fill in applySun, and every material's
// program refreshed, so sun patches and shadows read sharply. App.js
// also swaps its ground base for a plain one; this page's grounds are
// the model's own geometry, with no base variants to swap. Closing the
// treatment restores every value it changed.
function refreshPrograms() {
  scene.traverse((o) => {
    if (!o.material) return;
    if (Array.isArray(o.material)) o.material.forEach((mm) => { mm.needsUpdate = true; });
    else o.material.needsUpdate = true;
  });
}
function setStudyMode(on) {
  studyMode = on;
  renderer.toneMapping = on ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  scene.environmentIntensity = on ? 0 : 0.45;
  refreshPrograms();
  applySun();
}
const sunDateEl = document.getElementById('sun-date');
const sunTimeEl = document.getElementById('sun-time');
function syncSunInputs() { sunDateEl.value = sunState.date; sunTimeEl.value = sunState.mins; }
let playKind = null, lastStamp = 0;
const playDayBtn = document.getElementById('sun-playday');
function stopPlay() {
  if (!playKind) return;
  playKind = null;
  playDayBtn.textContent = 'Play day';
}
function startPlay() {
  if (playKind === 'day') { stopPlay(); return; }
  playKind = 'day';
  lastStamp = performance.now();
  playDayBtn.textContent = 'Stop';
}
function stepPlay(now) {
  const dt = Math.min(100, now - lastStamp);
  lastStamp = now;
  if (dt <= 0) return;
  sunState.mins += dt * (5 / 60);
  if (sunState.mins > 1260) sunState.mins = 300;
  syncSunInputs(); applySun();
}
sunDateEl.addEventListener('change', () => { sunState.date = sunDateEl.value || sunState.date; stopPlay(); applySun(); });
sunTimeEl.addEventListener('input', () => { sunState.mins = +sunTimeEl.value; stopPlay(); applySun(); });
function setSunMins(m) { sunState.mins = Math.round(m); syncSunInputs(); applySun(); }
document.getElementById('sun-rise').addEventListener('click', () => { const [y, mo, d] = sunState.date.split('-').map(Number); const t = sunTimes(y, mo, d); if (t.rise !== null) setSunMins(t.rise); });
document.getElementById('sun-noon').addEventListener('click', () => { const [y, mo, d] = sunState.date.split('-').map(Number); const t = sunTimes(y, mo, d); if (t.noon !== null) setSunMins(t.noon); });
document.getElementById('sun-set').addEventListener('click', () => { const [y, mo, d] = sunState.date.split('-').map(Number); const t = sunTimes(y, mo, d); if (t.set !== null) setSunMins(t.set); });
document.getElementById('sun-longest').addEventListener('click', () => { sunState.date = sunState.date.slice(0, 4) + '-06-21'; syncSunInputs(); stopPlay(); applySun(); });
document.getElementById('sun-shortest').addEventListener('click', () => { sunState.date = sunState.date.slice(0, 4) + '-12-21'; syncSunInputs(); stopPlay(); applySun(); });
playDayBtn.addEventListener('click', () => { playKind ? stopPlay() : startPlay(); });
const sunPane = document.getElementById('sunpane');
const sunToggle = document.getElementById('sun-toggle');
sunToggle.addEventListener('click', () => {
  const open = sunPane.hidden;
  sunPane.hidden = !open;
  sunToggle.setAttribute('aria-pressed', String(open));
  setStudyMode(open);
});

// ------------------------------------------------------------ geometry helpers
// Triangles of a mesh in model space (the model's own coordinates), taken
// through the mesh's world matrix relative to the loaded glTF scene.
const _inv = new THREE.Matrix4();
function meshModelMatrix(mesh, root) {
  root.updateWorldMatrix(true, true);
  _inv.copy(root.matrixWorld).invert();
  return new THREE.Matrix4().multiplyMatrices(_inv, mesh.matrixWorld);
}
function collectTris(mesh, root) {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  const idx = geo.getIndex();
  const m = meshModelMatrix(mesh, root);
  const v = new THREE.Vector3();
  const tris = [];
  const n = idx ? idx.count : pos.count;
  for (let i = 0; i + 2 < n; i += 3) {
    const tri = [];
    for (let k = 0; k < 3; k++) {
      const vi = idx ? idx.getX(i + k) : i + k;
      v.fromBufferAttribute(pos, vi).applyMatrix4(m);
      tri.push(v.x, v.y, v.z);
    }
    tris.push(tri);
  }
  return tris;
}
// Split a mesh's triangles by a predicate on each triangle's centroid.
// Kept triangles stay in the mesh (geometry rebuilt from the kept subset);
// taken triangles are returned as flat position arrays in model space.
function splitMesh(mesh, root, pred) {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const uv = geo.getAttribute('uv');
  const idx = geo.getIndex();
  const m = meshModelMatrix(mesh, root);
  const n = idx ? idx.count : pos.count;
  const keep = { p: [], n: [], u: [] };
  const taken = [];
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  const read = (arr, vi) => [arr.getX(vi), arr.getY(vi), arr.getZ(vi)];
  for (let i = 0; i + 2 < n; i += 3) {
    const vis = [idx ? idx.getX(i) : i, idx ? idx.getX(i + 1) : i + 1, idx ? idx.getX(i + 2) : i + 2];
    va.fromBufferAttribute(pos, vis[0]).applyMatrix4(m);
    vb.fromBufferAttribute(pos, vis[1]).applyMatrix4(m);
    vc.fromBufferAttribute(pos, vis[2]).applyMatrix4(m);
    const c = [(va.x + vb.x + vc.x) / 3, (va.y + vb.y + vc.y) / 3, (va.z + vb.z + vc.z) / 3];
    if (pred(c, va, vb, vc)) {
      taken.push([va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z]);
    } else {
      for (const vi of vis) {
        keep.p.push(...read(pos, vi));
        if (nor) keep.n.push(...read(nor, vi));
        if (uv) keep.u.push(uv.getX(vi), uv.getY(vi));
      }
    }
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute('position', new THREE.Float32BufferAttribute(keep.p, 3));
  if (nor) g2.setAttribute('normal', new THREE.Float32BufferAttribute(keep.n, 3));
  if (uv) g2.setAttribute('uv', new THREE.Float32BufferAttribute(keep.u, 2));
  mesh.geometry = g2;
  return taken;
}
function meshFromTris(tris, material, offset) {
  const p = [];
  for (const t of tris) for (let k = 0; k < 9; k += 3) p.push(t[k] - offset.x, t[k + 1] - offset.y, t[k + 2] - offset.z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}
// Cut axis-aligned holes (model space) out of a mesh's triangles,
// keeping the parts outside every box. Unlike splitMesh's whole-
// triangle split, each intersecting triangle is clipped against the
// boxes plane by plane (Sutherland-Hodgman against the six outside
// half-spaces in turn), so large triangles survive with exact holes;
// normals and uvs are interpolated along the clip edges, so a
// textured surface keeps its mapping on the remainder. Vertices
// landing exactly on a plane count as outside, so a triangle that
// only touches a box edge survives whole.
function clipMeshOut(mesh, root, boxes) {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const uv = geo.getAttribute('uv');
  const idx = geo.getIndex();
  const m = meshModelMatrix(mesh, root);
  const inv = m.clone().invert();
  const n = idx ? idx.count : pos.count;
  const P = [], N = [], U = [];
  const lerpV = (A, B, t) => ({
    p: [A.p[0] + (B.p[0] - A.p[0]) * t, A.p[1] + (B.p[1] - A.p[1]) * t, A.p[2] + (B.p[2] - A.p[2]) * t],
    n: [A.n[0] + (B.n[0] - A.n[0]) * t, A.n[1] + (B.n[1] - A.n[1]) * t, A.n[2] + (B.n[2] - A.n[2]) * t],
    u: [A.u[0] + (B.u[0] - A.u[0]) * t, A.u[1] + (B.u[1] - A.u[1]) * t],
  });
  const clipBox = (polys, b) => {
    const planes = [
      [0, b[0], -1], [0, b[1], 1],
      [1, b[2], -1], [1, b[3], 1],
      [2, b[4], -1], [2, b[5], 1],
    ];
    let cur = polys;
    const done = [];
    for (const [ax, v, keep] of planes) {
      const next = [];
      for (const poly of cur) {
        const side = (want) => {
          const res = [];
          for (let i = 0; i < poly.length; i++) {
            const A = poly[i], B = poly[(i + 1) % poly.length];
            const da = (A.p[ax] - v) * keep, db = (B.p[ax] - v) * keep;
            const inA = want > 0 ? da >= 0 : da < 0;
            const inB = want > 0 ? db >= 0 : db < 0;
            if (inA) res.push(A);
            if (inA !== inB) res.push(lerpV(A, B, da / (da - db)));
          }
          return res;
        };
        const out = side(1);
        if (out.length >= 3) done.push(out);
        const rest = side(-1);
        if (rest.length >= 3) next.push(rest);
      }
      cur = next;
    }
    return done;
  };
  const hits = (poly, b) => {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const v of poly) for (let a = 0; a < 3; a++) {
      if (v.p[a] < lo[a]) lo[a] = v.p[a];
      if (v.p[a] > hi[a]) hi[a] = v.p[a];
    }
    return lo[0] < b[1] && hi[0] > b[0] && lo[1] < b[3] && hi[1] > b[2] && lo[2] < b[5] && hi[2] > b[4];
  };
  const va = new THREE.Vector3(), lv = new THREE.Vector3();
  for (let i = 0; i + 2 < n; i += 3) {
    const poly = [];
    for (let k = 0; k < 3; k++) {
      const vi = idx ? idx.getX(i + k) : i + k;
      va.set(pos.getX(vi), pos.getY(vi), pos.getZ(vi)).applyMatrix4(m);
      poly.push({
        p: [va.x, va.y, va.z],
        n: nor ? [nor.getX(vi), nor.getY(vi), nor.getZ(vi)] : [0, 1, 0],
        u: uv ? [uv.getX(vi), uv.getY(vi)] : [0, 0],
      });
    }
    let polys = [poly];
    for (const b of boxes) {
      if (!polys.length) break;
      polys = polys.flatMap((pl) => (hits(pl, b) ? clipBox([pl], b) : [pl]));
    }
    for (const pl of polys) {
      for (let k = 1; k + 1 < pl.length; k++) {
        for (const v of [pl[0], pl[k], pl[k + 1]]) {
          lv.set(v.p[0], v.p[1], v.p[2]).applyMatrix4(inv);
          P.push(lv.x, lv.y, lv.z);
          N.push(v.n[0], v.n[1], v.n[2]);
          U.push(v.u[0], v.u[1]);
        }
      }
    }
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (nor) g2.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (uv) g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  mesh.geometry = g2;
}

// 12 triangles of an axis-aligned box centred at (cx, cy, cz), in model space
function boxTris(cx, cy, cz, hx, hy, hz) {
  const x0 = cx - hx, x1 = cx + hx, y0 = cy - hy, y1 = cy + hy, z0 = cz - hz, z1 = cz + hz;
  const F = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]
  ];
  const quads = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7]];
  const tris = [];
  for (const q of quads) { tris.push([...F[q[0]], ...F[q[1]], ...F[q[2]]], [...F[q[0]], ...F[q[2]], ...F[q[3]]]); }
  return tris;
}
// ------------------------------------------------------------ collision world
// 'siding' (the floor-2 shell, the Loft's south wall included) and
// 'wood' (the stair flight and its arrival guard) stand solid from
// the property round; 'wood' and 'lawn' stand as floors, the treads
// for the climb and the lot for the grounds. 'garage' and 'garage2'
// (the model's two overhead doors, which never open on this page)
// stand solid like every other barrier the model draws.
const SOLID_MATS = new Set(['wall', 'frame', 'stucco', 'glass', 'screen', 'cage', 'siding', 'wood', 'garage', 'garage2']);
const FLOOR_MATS = new Set(['floor', 'marble', 'coping', 'paver', 'concrete', 'drive', 'wood', 'lawn']);
const CELL = 1.0;
const solidGrid = new Map(), floorGrid = new Map();
const cellKey = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
function gridAdd(grid, tri) {
  const xs = [tri[0], tri[3], tri[6]], zs = [tri[2], tri[5], tri[8]];
  const x0 = Math.floor(Math.min(...xs) / CELL), x1 = Math.floor(Math.max(...xs) / CELL);
  const z0 = Math.floor(Math.min(...zs) / CELL), z1 = Math.floor(Math.max(...zs) / CELL);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const k = i + ',' + j;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(tri);
  }
}
function gridNear(grid, x, z) {
  const out = [];
  const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
    const a = grid.get(i + ',' + j);
    if (a) out.push(...a);
  }
  return out;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _ab = new THREE.Vector3(), _ac = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3();
function triNormalY(tri) {
  _a.set(tri[0], tri[1], tri[2]); _b.set(tri[3], tri[4], tri[5]); _c.set(tri[6], tri[7], tri[8]);
  _ab.subVectors(_b, _a); _ac.subVectors(_c, _a); _n.crossVectors(_ab, _ac);
  const l = _n.length();
  return l ? _n.y / l : 0;
}
function closestOnTri(px, py, pz, tri, out) {
  _a.set(tri[0], tri[1], tri[2]); _b.set(tri[3], tri[4], tri[5]); _c.set(tri[6], tri[7], tri[8]);
  _p.set(px, py, pz);
  _ab.subVectors(_b, _a); _ac.subVectors(_c, _a);
  const ap = new THREE.Vector3().subVectors(_p, _a);
  const d1 = _ab.dot(ap), d2 = _ac.dot(ap);
  if (d1 <= 0 && d2 <= 0) return out.copy(_a);
  const bp = new THREE.Vector3().subVectors(_p, _b);
  const d3 = _ab.dot(bp), d4 = _ac.dot(bp);
  if (d3 >= 0 && d4 <= d3) return out.copy(_b);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return out.copy(_a).addScaledVector(_ab, d1 / (d1 - d3));
  const cp = new THREE.Vector3().subVectors(_p, _c);
  const d5 = _ab.dot(cp), d6 = _ac.dot(cp);
  if (d6 >= 0 && d5 <= d6) return out.copy(_c);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return out.copy(_a).addScaledVector(_ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) return out.copy(_b).addScaledVector(_c.clone().sub(_b), (d4 - d3) / ((d4 - d3) + (d5 - d6)));
  const denom = 1 / (va + vb + vc);
  return out.copy(_a).addScaledVector(_ab, vb * denom).addScaledVector(_ac, vc * denom);
}
let waterBox = null; // model-space AABB of the pool water surface
const doorTrisDynamic = []; // rebuilt each frame from the door state

// Closest point on a triangle projected to the XZ plane. Returns [x, z];
// a point inside the projection returns itself (distance zero), which the
// caller resolves along the triangle's horizontal normal.
function closestOnTri2D(px, pz, tri) {
  const ax = tri[0], az = tri[2], bx = tri[3], bz = tri[5], cx = tri[6], cz = tri[8];
  const seg = (x1, z1, x2, z2) => {
    const ex = x2 - x1, ez = z2 - z1;
    const l2 = ex * ex + ez * ez;
    let t = l2 ? ((px - x1) * ex + (pz - z1) * ez) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return [x1 + ex * t, z1 + ez * t];
  };
  const d = (x1, z1, x2, z2) => (px - x1) * (z2 - z1) - (pz - z1) * (x2 - x1);
  const d1 = d(ax, az, bx, bz), d2 = d(bx, bz, cx, cz), d3 = d(cx, cz, ax, az);
  const inside = (d1 >= 0 && d2 >= 0 && d3 >= 0) || (d1 <= 0 && d2 <= 0 && d3 <= 0);
  if (inside) return [px, pz];
  let best = null, bd = Infinity;
  for (const q of [seg(ax, az, bx, bz), seg(bx, bz, cx, cz), seg(cx, cz, ax, az)]) {
    const dd = (px - q[0]) ** 2 + (pz - q[1]) ** 2;
    if (dd < bd) { bd = dd; best = q; }
  }
  return best;
}
// True when a triangle lies wholly inside the header box the model
// draws over the stair's passage through the crossing wall (see the
// note at the solid-set build in loadModel).
function inStairHeader(t) {
  for (let k = 0; k < 9; k += 3) {
    if (t[k] < 6.14 || t[k] > 6.86) return false;
    if (t[k + 1] < 2.43 || t[k + 1] > 3.46) return false;
    if (t[k + 2] < -14.75 || t[k + 2] > -14.64) return false;
  }
  return true;
}
// Sphere push-out against the solid set, in model space. The sphere rides
// at waist height (ground + 1.0 m) with radius 0.30 m; pushes are
// horizontal, so the walker slides along walls instead of stopping dead.
function collide(pos, dynTris) {
  const R = 0.30;
  const cy = pos.y + 1.0;
  const near = gridNear(solidGrid, pos.x, pos.z);
  const cand = dynTris && dynTris.length ? near.concat(dynTris) : near;
  for (let pass = 0; pass < 3; pass++) {
    let pushed = false;
    for (const tri of cand) {
      const minY = Math.min(tri[1], tri[4], tri[7]), maxY = Math.max(tri[1], tri[4], tri[7]);
      if (maxY < cy - R || minY > cy + R) continue;
      if (Math.abs(triNormalY(tri)) >= 0.9) continue;
      const q = closestOnTri2D(pos.x, pos.z, tri);
      let dx = pos.x - q[0], dz = pos.z - q[1];
      const d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      if (d2 < 1e-10) {
        triNormalY(tri);
        dx = _n.x; dz = _n.z;
        const l = Math.hypot(dx, dz) || 1;
        pos.x += (dx / l) * R; pos.z += (dz / l) * R;
      } else {
        const d = Math.sqrt(d2);
        pos.x += (dx / d) * (R - d); pos.z += (dz / d) * (R - d);
      }
      pushed = true;
    }
    if (!pushed) break;
  }
}
// Floor height at a model-space point: the highest walking surface whose
// height sits in the step window around the current ground level.
function floorHeight(x, z, refY) {
  let best = null;
  for (const tri of gridNear(floorGrid, x, z)) {
    const ax = tri[0], ay = tri[1], az = tri[2], bx = tri[3], by = tri[4], bz = tri[5], cx = tri[6], cy = tri[7], cz = tri[8];
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-9) continue;
    const w0 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
    const w1 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
    const w2 = 1 - w0 - w1;
    if (w0 < -0.01 || w1 < -0.01 || w2 < -0.01) continue;
    const h = w0 * ay + w1 * by + w2 * cy;
    if (h > refY + 0.55 || h < refY - 1.0) continue;
    if (best === null || h > best) best = h;
  }
  return best;
}
// The pool water is a hard stop: the walk ends at the pool edge.
function collideWater(pos) {
  if (!waterBox) return;
  const R = 0.30;
  const b = waterBox;
  if (pos.x > b.min.x - R && pos.x < b.max.x + R && pos.z > b.min.z - R && pos.z < b.max.z + R) {
    const pens = [
      { a: 'x', v: pos.x - (b.min.x - R), s: 1, to: b.min.x - R },
      { a: 'x', v: (b.max.x + R) - pos.x, s: -1, to: b.max.x + R },
      { a: 'z', v: pos.z - (b.min.z - R), s: 1, to: b.min.z - R },
      { a: 'z', v: (b.max.z + R) - pos.z, s: -1, to: b.max.z + R }
    ];
    pens.sort((p, q) => p.v - q.v);
    pos[pens[0].a] = pens[0].to;
  }
}

// ------------------------------------------------------------ doors (this page only)
// Front pair: the model's own static leaf geometry at the foyer entry,
// lifted out of the shared meshes and rehung on pivots at the jambs.
// Sliders: a corner system on one button. Three framed glass panels of
// 1.239 m each on parallel tracks in the lounge / lanai wall plane,
// tiling the model's opening between its jambs (x 8.56 to 12.28) as the
// Floor 1 plan draws them, all pocketing west into the model's west
// pocket (the plan's north slot), where the parked stack at centre
// x 7.76 stands fully inside the pocket housing, west of the jamb
// face (x 8.534) and enclosed by the slab's faces on both sides (room
// face z -18.669, lanai face z -18.898, probed from the model), so no
// panel stands in the wall line at the end of the opening; two more
// on the corner return, parking
// in the recess on the Lanai side of the Dining Room wall mass: the
// panels travel past the end of the return opening into the slot west
// of the wall mass and stand there stacked with their bypass overlap.
// The parked position is the user's directed trial (pick b, Dec 1,
// 2026; see return-move-notes.md), a deliberate departure from the
// drawing's drawn parked centres (-20.048, -20.503; recess-redo): the
// pair now stands all the way at the cap end of the slot, the
// east-track panel's cap-side end flush with the cap's south face
// (z -21.948), the standing 0.455 bypass offset kept between the
// centres, so the corner itself stands clear. The plan's two thin
// lines west of the slot are reference lines only: nothing stands on
// them, and the slot is open to the lanai along its whole west side.
// The model draws no
// cap of wall over the slot's north end, so the cap is built on this
// page in the model's stucco, at the plan's measured lines: x 11.961
// to 12.192, z -22.170 to -21.948, full height, solid in collision.
const frontDoors = { open: false, t: 0, west: null, east: null };
const sliderDoors = { open: false, t: 0, panels: [], returnPanels: [], diningPanels: [] };
const bathDoor = { open: false, t: 0, pivot: null };
// The Dining Room pair (openings patch M3): two panels of 0.915 m
// tiling the model's fixed-glass span (x 13.41 to 15.24, meeting at
// the unit's own centre mullion line, x 14.325) on two tracks inside
// the wall band, running with the corner system on the one Sliders
// button. Open, the west panel stacks over the east panel inside the
// opening (a bypass stack, no pocket), leaving the west half clear.
const DINING_TRACKS = [-21.190, -21.142];
const DINING_CLOSED = [13.8675, 14.7825];
const DINING_OPEN = [14.7825, 14.7825];
const SLIDER_TRACKS = [-18.838, -18.790, -18.742];
const SLIDER_CLOSED = [9.1795, 10.4185, 11.6575];
const SLIDER_OPEN = [7.76, 7.76, 7.76];
const RETURN_TRACKS = [12.112, 12.145];
const RETURN_CLOSED = [-19.2775, -20.2225];
const RETURN_OPEN = [-21.0205, -21.4755];
const SLIDER_W = 0.945, LONG_W = 1.239, SLIDER_H = 3.01;
const FRONT_SWING = THREE.MathUtils.degToRad(100);
function ease(t) { return t * t * (3 - 2 * t); }
function applyFront(e) {
  if (frontDoors.west) frontDoors.west.rotation.y = e * FRONT_SWING;
  if (frontDoors.east) frontDoors.east.rotation.y = -e * FRONT_SWING;
}
function applySliders(e) {
  sliderDoors.panels.forEach((p, i) => { p.position.x = SLIDER_CLOSED[i] + (SLIDER_OPEN[i] - SLIDER_CLOSED[i]) * e; });
  sliderDoors.returnPanels.forEach((p, i) => { p.position.z = RETURN_CLOSED[i] + (RETURN_OPEN[i] - RETURN_CLOSED[i]) * e; });
  sliderDoors.diningPanels.forEach((p, i) => { p.position.x = DINING_CLOSED[i] + (DINING_OPEN[i] - DINING_CLOSED[i]) * e; });
}
function applyBath(e) {
  if (bathDoor.pivot) bathDoor.pivot.rotation.y = e * FRONT_SWING;
}
function updateDoors(dt) {
  let animating = false;
  for (const d of [frontDoors, sliderDoors, bathDoor]) {
    const target = d.open ? 1 : 0;
    if (d.t !== target) {
      d.t = Math.min(1, Math.max(0, d.t + (d.open ? dt : -dt)));
      animating = true;
    }
  }
  applyFront(ease(frontDoors.t));
  applySliders(ease(sliderDoors.t));
  applyBath(ease(bathDoor.t));
  if (animating) renderer.shadowMap.needsUpdate = true;
  rebuildDoorTris();
}
function boxTrisRotY(cx, cy, cz, hx, hy, hz, rotY, px, pz) {
  const cos = Math.cos(rotY), sin = Math.sin(rotY);
  const corners = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const ex = cx + sx * hx, ez = cz + sz * hz;
    corners.push([px + ex * cos + ez * sin, cy + sy * hy, pz - ex * sin + ez * cos]);
  }
  // corner index: (sx+1)/2*4 + (sy+1)/2*2 + (sz+1)/2
  const F = (i, j, k) => [...corners[i], ...corners[j], ...corners[k]];
  const c = (a, b, cc) => ((a + 1) / 2) * 4 + ((b + 1) / 2) * 2 + ((cc + 1) / 2);
  return [
    F(c(-1, -1, -1), c(1, -1, -1), c(1, 1, -1)), F(c(-1, -1, -1), c(1, 1, -1), c(-1, 1, -1)),
    F(c(1, -1, 1), c(-1, -1, 1), c(-1, 1, 1)), F(c(1, -1, 1), c(-1, 1, 1), c(1, 1, 1)),
    F(c(-1, -1, 1), c(-1, -1, -1), c(-1, 1, -1)), F(c(-1, -1, 1), c(-1, 1, -1), c(-1, 1, 1)),
    F(c(1, -1, -1), c(1, -1, 1), c(1, 1, 1)), F(c(1, -1, -1), c(1, 1, 1), c(1, 1, -1)),
    F(c(-1, -1, 1), c(1, -1, 1), c(1, -1, -1)), F(c(-1, -1, 1), c(1, -1, -1), c(-1, -1, -1)),
    F(c(-1, 1, -1), c(1, 1, -1), c(1, 1, 1)), F(c(-1, 1, -1), c(1, 1, 1), c(-1, 1, 1))
  ];
}
function rebuildDoorTris() {
  doorTrisDynamic.length = 0;
  if (frontDoors.west) {
    const e = ease(frontDoors.t);
    doorTrisDynamic.push(...boxTrisRotY(0.445, 1.21, 0, 0.445, 1.21, 0.035, e * FRONT_SWING, 10.21, -7.11));
    doorTrisDynamic.push(...boxTrisRotY(-0.445, 1.21, 0, 0.445, 1.21, 0.035, -e * FRONT_SWING, 11.98, -7.11));
  }
  sliderDoors.panels.forEach((p, i) => {
    doorTrisDynamic.push(...boxTris(p.position.x, 0.02 + SLIDER_H / 2, SLIDER_TRACKS[i], LONG_W / 2, SLIDER_H / 2, 0.02));
  });
  sliderDoors.returnPanels.forEach((p, i) => {
    doorTrisDynamic.push(...boxTris(RETURN_TRACKS[i], 0.02 + SLIDER_H / 2, p.position.z, 0.02, SLIDER_H / 2, SLIDER_W / 2));
  });
  sliderDoors.diningPanels.forEach((p, i) => {
    doorTrisDynamic.push(...boxTris(p.position.x, 0.02 + SLIDER_H / 2, DINING_TRACKS[i], 0.4575, SLIDER_H / 2, 0.02));
  });
  if (bathDoor.pivot) {
    const e = ease(bathDoor.t);
    doorTrisDynamic.push(...boxTrisRotY(0, 1.15, 0.425, 0.035, 1.13, 0.415, e * FRONT_SWING, 7.14, -21.51));
  }
}
function wireDoorButton(id, doors, label) {
  const btn = document.getElementById(id);
  btn.addEventListener('click', () => {
    doors.open = !doors.open;
    btn.textContent = label + (doors.open ? ' · Open' : ' · Closed');
    btn.setAttribute('aria-pressed', String(doors.open));
    btn.blur();
  });
}
wireDoorButton('doors-front', frontDoors, 'Front doors');
wireDoorButton('doors-sliders', sliderDoors, 'Sliders');
// The Pool Bath door's button is created here (only walk.js changes on
// this page, so index.html keeps its four standing buttons): same form
// as the other door controls, set into the top button row directly
// after the Sliders button.
const bathBtn = document.createElement('button');
bathBtn.type = 'button';
bathBtn.className = 'wbtn';
bathBtn.id = 'doors-bath';
bathBtn.textContent = 'Pool Bath door · Closed';
bathBtn.setAttribute('aria-pressed', 'false');
document.getElementById('doors-sliders').after(bathBtn);
wireDoorButton('doors-bath', bathDoor, 'Pool Bath door');

// ------------------------------------------------------------ the walker
const EYE = 1.6, SPEED = 1.4;
const mPos = new THREE.Vector3(); // model space; y is the ground level
let yaw = 0, pitch = 0;
let modelGroup = null, gltfScene = null;
const _invModel = new THREE.Matrix4();
const keys = new Set();
const joyVec = { x: 0, y: 0 };
const startModel = P(31, 21.5); // the Lounge anchor, as app.js ROOMS carries it
const sliderCentre = new THREE.Vector3(10.415, 0, -18.81);
// Start points (the user's direction, Dec 1, 2026): the ROOMS
// anchors where they exist (the app.js ROOMS table), the front door
// position from the model's entry, and grounds positions from the
// model's own geometry. Each facing reads its place. Start Again
// returns the walker to the chosen start.
const STARTS = [
  { name: 'Lounge', pos: startModel.clone(), face: [sliderCentre.x, sliderCentre.z], refY: 0 },
  { name: 'Front Door', pos: new THREE.Vector3(11.10, 0, -5.85), face: [11.10, -7.11], refY: 0 },
  { name: 'Front Yard', pos: new THREE.Vector3(4.40, 0, 5.00), face: [4.40, -1.00], refY: 0 },
  { name: 'Backyard', pos: new THREE.Vector3(10.40, 0, -24.60), face: [10.40, -19.00], refY: 0 },
  { name: 'Master Suite', pos: P(13, 45.5), face: [2.74, -25.23], refY: 0 },
  { name: 'Loft', pos: P(34.2, 23), face: [9.45, -18.83], refY: 3.88 }
];
let currentStart = STARTS[0];
function resetWalk() {
  const s = currentStart;
  mPos.copy(s.pos);
  mPos.y = s.refY;
  const h = floorHeight(mPos.x, mPos.z, s.refY);
  if (h !== null) mPos.y = h;
  collide(mPos, doorTrisDynamic);
  faceModel(s.face[0], s.face[1]);
  pitch = 0;
}
// The Start control: a select in the control bar in the standing
// .wbtn form, created here (only walk.js changes on this page),
// set into the bar before Start Again.
const startSel = document.createElement('select');
startSel.className = 'wbtn';
startSel.id = 'start-point';
startSel.setAttribute('aria-label', 'Start point');
for (const s of STARTS) {
  const opt = document.createElement('option');
  opt.value = s.name;
  opt.textContent = s.name;
  startSel.appendChild(opt);
}
document.getElementById('reset').before(startSel);
startSel.addEventListener('change', () => {
  const s = STARTS.find((q) => q.name === startSel.value);
  if (s) currentStart = s;
  resetWalk();
  startSel.blur();
});
function faceModel(x, z) {
  if (!modelGroup) return;
  const w = modelGroup.localToWorld(new THREE.Vector3(x, mPos.y, z));
  const cw = modelGroup.localToWorld(mPos.clone());
  yaw = Math.atan2(-(w.x - cw.x), -(w.z - cw.z));
}
function updateWalker(dt) {
  let ix = 0, iz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
  ix += joyVec.x; iz += joyVec.y;
  const len = Math.hypot(ix, iz);
  if (len > 0.001) {
    const cl = Math.min(1, len);
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const dirW = new THREE.Vector3(cos * ix - sin * iz, 0, -sin * ix - cos * iz).normalize();
    const dirM = dirW.clone().transformDirection(_invModel);
    const dist = SPEED * cl * dt;
    const steps = Math.max(1, Math.ceil(dist / 0.06));
    const step = dist / steps;
    for (let s = 0; s < steps; s++) {
      const px = mPos.x, pz = mPos.z;
      mPos.x += dirM.x * step;
      mPos.z += dirM.z * step;
      collide(mPos, doorTrisDynamic);
      collideWater(mPos);
      const h = floorHeight(mPos.x, mPos.z, mPos.y);
      if (h !== null) {
        mPos.y = h;
      } else {
        // No floor within the step window: a true drop. The walker
        // stops at the edge rather than hovering forward over the
        // void (the stair well's unrailed side, the lot's boundary).
        mPos.x = px; mPos.z = pz;
        break;
      }
    }
  }
  const w = modelGroup.localToWorld(mPos.clone());
  camera.position.set(w.x, mPos.y + EYE, w.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
  camera.rotation.z = 0;
}

// ------------------------------------------------------------ input
addEventListener('keydown', (e) => {
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' && document.activeElement.type !== 'range') return;
  keys.add(e.code);
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
let dragLook = null;
canvas.addEventListener('pointerdown', (e) => {
  if (document.pointerLockElement === canvas) return;
  dragLook = { id: e.pointerId, x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragLook || e.pointerId !== dragLook.id) return;
  yaw -= (e.clientX - dragLook.x) * 0.0026;
  pitch = Math.max(-1.35, Math.min(1.35, pitch - (e.clientY - dragLook.y) * 0.0026));
  dragLook.x = e.clientX; dragLook.y = e.clientY;
});
const endDrag = (e) => { if (dragLook && e.pointerId === dragLook.id) dragLook = null; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-1.35, Math.min(1.35, pitch - e.movementY * 0.0022));
});
const plockBtn = document.getElementById('plock');
plockBtn.addEventListener('click', () => {
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  else canvas.requestPointerLock();
  plockBtn.blur();
});
document.addEventListener('pointerlockchange', () => {
  plockBtn.setAttribute('aria-pressed', String(document.pointerLockElement === canvas));
  plockBtn.textContent = document.pointerLockElement === canvas ? 'Mouse lock · On' : 'Mouse lock';
});
const joy = document.getElementById('joy'), knob = document.getElementById('joyknob');
let joyId = null;
function joyMove(e) {
  const r = joy.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const l = Math.hypot(dx, dy), max = 40;
  if (l > max) { dx *= max / l; dy *= max / l; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyVec.x = dx / max; joyVec.y = -dy / max;
}
joy.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joy.setPointerCapture(joyId); joyMove(e); e.preventDefault(); });
joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId === joyId) { joyId = null; joyVec.x = 0; joyVec.y = 0; knob.style.transform = ''; } };
joy.addEventListener('pointerup', joyEnd);
joy.addEventListener('pointercancel', joyEnd);
document.getElementById('reset').addEventListener('click', (e) => { resetWalk(); e.currentTarget.blur(); });
document.getElementById('sun-toggle').addEventListener('click', (e) => e.currentTarget.blur());
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ------------------------------------------------------------ model load
function findMeshes(root, name) {
  const o = root.getObjectByName(name);
  if (!o) return [];
  if (o.isMesh) return [o];
  const out = [];
  o.traverse((c) => { if (c.isMesh) out.push(c); });
  return out;
}
function buildPanel(frameMat, glassMat, w = SLIDER_W) {
  const g = new THREE.Group();
  const t = 0.028, h = SLIDER_H;
  const rail = (bw, bh, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, t), frameMat);
    m.position.set(x, y, 0); m.castShadow = true; m.receiveShadow = true; g.add(m);
  };
  rail(w, 0.10, 0, h - 0.05);
  rail(w, 0.14, 0, 0.07);
  rail(0.07, h, -w / 2 + 0.035, h / 2);
  rail(0.07, h, w / 2 - 0.035, h / 2);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.10, h - 0.20, 0.006), glassMat);
  pane.position.set(0, h / 2, 0); pane.castShadow = false; pane.receiveShadow = false; pane.renderOrder = 2;
  g.add(pane);
  return g;
}
// A framed glass door leaf in buildPanel's proportions at a given
// width and height (the Pool Bath lanai door, openings patch M2).
function buildDoorPanel(frameMat, glassMat, w, h) {
  const g = new THREE.Group();
  const t = 0.028;
  const rail = (bw, bh, x, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, t), frameMat);
    m.position.set(x, y, 0); m.castShadow = true; m.receiveShadow = true; g.add(m);
  };
  rail(w, 0.10, 0, h - 0.05);
  rail(w, 0.14, 0, 0.07);
  rail(0.07, h, -w / 2 + 0.035, h / 2);
  rail(0.07, h, w / 2 - 0.035, h / 2);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.10, h - 0.20, 0.006), glassMat);
  pane.position.set(0, h / 2, 0); pane.castShadow = false; pane.receiveShadow = false; pane.renderOrder = 2;
  g.add(pane);
  return g;
}
function loadModel() {
  new GLTFLoader().load('/build/3d/model.glb?v=25', (gltf) => {
    gltfScene = gltf.scene;
    modelGroup = new THREE.Group();
    modelGroup.rotation.y = THREE.MathUtils.degToRad(-15.8323);
    modelGroup.position.set(-16.706, 0, 2.648);
    modelGroup.add(gltfScene);
    scene.add(modelGroup);
    modelGroup.updateMatrixWorld(true);
    _invModel.copy(modelGroup.matrixWorld).invert();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    gltfScene.traverse((o) => {
      if (!o.isMesh) return;
      const name = (o.name || o.parent?.name || '');
      const [, m] = name.split('__');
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
        const g = name.split('__')[0];
        if (g === 'f1' || g === 'f2') { mat.polygonOffset = true; mat.polygonOffsetFactor = 1; mat.polygonOffsetUnits = 0; }
      }
    });
    // --- viewer-side corrections (source model untouched), as app.js ---
    const stuccoObj = gltfScene.getObjectByName('f1__stucco');
    let stuccoMat = null;
    if (stuccoObj) stuccoObj.traverse((o) => { if (!stuccoMat && o.isMesh) stuccoMat = o.material; });
    if (stuccoMat) {
      const wallPatch = new THREE.Mesh(new THREE.BoxGeometry(0.85 * FT, 11.333 * FT, 8.2 * FT), stuccoMat);
      wallPatch.position.set((54 - 0.375) * FT, (11.333 * FT) / 2, (9.5 - 83) * FT);
      wallPatch.castShadow = true; wallPatch.receiveShadow = true;
      wallPatch.name = 'viewer__east_wall_patch';
      gltfScene.add(wallPatch);
      // The cap of wall over the corner return's pocket recess (see the
      // sliders note above): drawn solid on the plan, at x 11.961 to
      // 12.192, z -22.170 to -21.948, full height as the wall mass it
      // joins. Nothing is built west of the slot: the plan's lines
      // there are reference lines only.
      const recessCap = new THREE.Mesh(new THREE.BoxGeometry(0.231, 3.454, 0.222), stuccoMat);
      recessCap.position.set(12.0765, 3.454 / 2, -22.059);
      recessCap.castShadow = true; recessCap.receiveShadow = true;
      recessCap.name = 'viewer__recess_cap';
      gltfScene.add(recessCap);
    }
    // --- the ceiling seams: where the exterior soffit sheet runs
    // through the dining room and the kitchen, a slot stands between
    // the soffit's edge and the floor-2 slab, with the floor-2 block's
    // siding and the lower roof's fascia showing in it. Each slot is
    // closed with a bulkhead in the soffit's own material, from just
    // under the soffit level (y 3.393) up to the slab's underside
    // (y 3.463). Spans probed from the model (walk-round-notes.md):
    // the dining slot runs x 12.42 to the slab's east edge at
    // z -18.90 to -18.76 (west of 12.42 the corner header fills it);
    // the kitchen seam runs along the slab's edge east from the
    // soffit strip, and along the strip's north edge back to the
    // floor-2 corner post.
    const soffitMesh = findMeshes(gltfScene, 'roof_lower__soffit')[0];
    if (soffitMesh) {
      const bulk = (x0, x1, z0, z1, name) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 3.463 - 3.392, z1 - z0), soffitMesh.material);
        b.position.set((x0 + x1) / 2, (3.392 + 3.463) / 2, (z0 + z1) / 2);
        b.castShadow = true; b.receiveShadow = true;
        b.name = name;
        gltfScene.add(b);
      };
      bulk(12.42, 16.325, -18.90, -18.76, 'viewer__dining_bulkhead');
      bulk(10.491, 16.325, -11.157, -11.127, 'viewer__kitchen_bulkhead_a');
      bulk(10.491, 12.344, -10.669, -10.46, 'viewer__kitchen_bulkhead_b');
    }
    const CAGE_RAISE = 11.0 / 10.48;
    for (const n of ['pool__cage', 'pool__screen']) {
      const o = gltfScene.getObjectByName(n);
      if (o) o.scale.y = CAGE_RAISE;
    }
    modelGroup.updateMatrixWorld(true);

    // --- the front pair: lift the model's static leaves out of the
    // shared meshes and rehang them on pivots at the jambs ---
    const FRONT = (c) => c[0] > 10.05 && c[0] < 12.10 && c[1] > -0.10 && c[1] < 2.50 && c[2] > -7.30 && c[2] < -6.90;
    const westByMat = new Map(), eastByMat = new Map();
    for (const name of ['f1__blue', 'f1__blue2', 'f1__metal']) {
      for (const mesh of findMeshes(gltfScene, name)) {
        const taken = splitMesh(mesh, gltfScene, FRONT);
        for (const tri of taken) {
          const cx = (tri[0] + tri[3] + tri[6]) / 3;
          // The handle plates are two separate boxes, one on each
          // leaf's meeting stile (x 11.01..11.03 and 11.17..11.19), so
          // the centroid split keeps each plate whole on its own leaf.
          const bag = cx < 11.095 ? westByMat : eastByMat;
          if (!bag.has(mesh.material)) bag.set(mesh.material, []);
          bag.get(mesh.material).push(tri);
        }
      }
    }
    const mkPivot = (x, bag) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0, -7.11);
      for (const [mat, tris] of bag) pivot.add(meshFromTris(tris, mat, pivot.position));
      modelGroup.add(pivot);
      return pivot;
    };
    frontDoors.west = mkPivot(10.21, westByMat);
    frontDoors.east = mkPivot(11.98, eastByMat);

    // --- the sliders: a corner system. Clear the model's fixed glazing
    // and frame out of the long opening and the corner return, take the
    // stucco corner pier out below the header band, then hang three
    // pocket panels on the long wall and two on the return ---
    for (const mesh of findMeshes(gltfScene, 'f1__glass')) {
      splitMesh(mesh, gltfScene, (c, va, vb, vc) => {
        const zExt = Math.max(va.z, vb.z, vc.z) - Math.min(va.z, vb.z, vc.z);
        return c[0] > 8.45 && c[0] < 12.38 && c[2] > -18.95 && c[2] < -18.65 && zExt < 0.1;
      });
      // the return's fixed glass sheet (x about 12.27, z -18.805 to -20.707)
      splitMesh(mesh, gltfScene, (c, va, vb, vc) => {
        const xExt = Math.max(va.x, vb.x, vc.x) - Math.min(va.x, vb.x, vc.x);
        return c[0] > 12.15 && c[0] < 12.40 && c[2] > -20.80 && c[2] < -18.70 && xExt < 0.1;
      });
    }
    for (const mesh of findMeshes(gltfScene, 'f1__frame')) {
      splitMesh(mesh, gltfScene, (c) => c[0] > 8.00 && c[0] < 12.38 && c[2] > -18.95 && c[2] < -18.60 && c[1] < 3.08);
      // the return's frame: jambs, mullions and rails along the return
      splitMesh(mesh, gltfScene, (c) => c[0] > 12.05 && c[0] < 12.45 && c[2] > -20.85 && c[2] < -18.60 && c[1] < 3.10);
    }
    // The stucco corner pier (x 12.305 to 12.421, z -18.785 to -18.669,
    // full height): the plans draw no post at the corner, so it comes out
    // below the header band. The band (y 3.048 to 3.454) spans the corner
    // as it spans the whole opening, and stands.
    for (const mesh of findMeshes(gltfScene, 'f1__stucco')) {
      splitMesh(mesh, gltfScene, (c) => c[0] > 12.29 && c[0] < 12.44 && c[2] > -18.80 && c[2] < -18.64 && c[1] < 3.02);
    }
    const frameMat = (findMeshes(gltfScene, 'f1__frame')[0] || {}).material;
    const glassSrc = (findMeshes(gltfScene, 'f1__glass')[0] || {}).material;
    const glassMat = glassSrc ? glassSrc.clone() : new THREE.MeshStandardMaterial({ color: 0x9db8c4 });
    sliderDoors.panels = SLIDER_CLOSED.map((cx, i) => {
      const p = buildPanel(frameMat, glassMat, LONG_W);
      p.position.set(cx, 0.02, SLIDER_TRACKS[i]);
      modelGroup.add(p);
      return p;
    });
    sliderDoors.returnPanels = RETURN_CLOSED.map((cz, i) => {
      const p = buildPanel(frameMat, glassMat);
      p.rotation.y = Math.PI / 2;
      p.position.set(RETURN_TRACKS[i], 0.02, cz);
      modelGroup.add(p);
      return p;
    });

    // --- the openings patch round: the audit's patch list, applied
    // to the model's geometry on this page only (figures and evidence
    // in patch-round-notes.md). Where a wall stands sealed, its
    // triangles inside the rebuild span come out by bounding-box
    // intersection (wall faces include large diagonal triangles, so a
    // centroid test would leave slivers) and the span is rebuilt as
    // patch boxes in the model's own wall material at the probed band
    // faces: flanks full height, a header over each opening from the
    // model's own header line (y 2.438 on floor 1, y 6.318 on
    // floor 2) to the cap. Patch meshes carry the material suffix of
    // what they rebuild, so the collision traverse below takes them
    // into the solid set like any model wall. ---
    const wallMat1 = (findMeshes(gltfScene, 'f1__wall')[0] || {}).material;
    const wallMat2 = (findMeshes(gltfScene, 'f2__wall')[0] || {}).material;
    const bboxHit = (va, vb, vc, b) => {
      const x0 = Math.min(va.x, vb.x, vc.x), x1 = Math.max(va.x, vb.x, vc.x);
      const y0 = Math.min(va.y, vb.y, vc.y), y1 = Math.max(va.y, vb.y, vc.y);
      const z0 = Math.min(va.z, vb.z, vc.z), z1 = Math.max(va.z, vb.z, vc.z);
      return x1 >= b[0] && x0 <= b[1] && y1 >= b[2] && y0 <= b[3] && z1 >= b[4] && z0 <= b[5];
    };
    const splitBox = (names, b) => {
      for (const n of names) for (const mesh of findMeshes(gltfScene, n)) {
        splitMesh(mesh, gltfScene, (c, va, vb, vc) => bboxHit(va, vb, vc, b));
      }
    };
    const patchMesh = (tris, mat, name) => {
      if (!tris.length || !mat) return;
      const m = meshFromTris(tris, mat, new THREE.Vector3());
      m.name = name;
      gltfScene.add(m);
    };
    // ew: the run goes along x in a band across z; otherwise along z
    // in a band across x. span and openings are in run coordinates.
    const rebuildRun = ({ names, mat, name, ew, band, span, openings, yBase, yTop, headerY, splitPad = 0 }) => {
      // splitPad widens the split box on the band axis only: a wall
      // face tri lying flat a fraction of a millimetre outside the
      // probed band edge (float32 rounding in the model) would
      // otherwise survive the split and seal the opening.
      const b = ew ? [span[0], span[1], yBase - 0.05, yTop + 0.02, band[0] - splitPad, band[1] + splitPad]
                   : [band[0] - splitPad, band[1] + splitPad, yBase - 0.05, yTop + 0.02, span[0], span[1]];
      splitBox(names, b);
      const tris = [];
      const bc = (band[0] + band[1]) / 2, bw = (band[1] - band[0]) / 2;
      const box = (r0, r1, yy0, yy1) => {
        if (r1 - r0 <= 0.001 || yy1 - yy0 <= 0.001) return;
        const rc = (r0 + r1) / 2, yc = (yy0 + yy1) / 2, hy = (yy1 - yy0) / 2;
        if (ew) tris.push(...boxTris(rc, yc, bc, (r1 - r0) / 2, hy, bw));
        else tris.push(...boxTris(bc, yc, rc, bw, hy, (r1 - r0) / 2));
      };
      let cur = span[0];
      for (const [o0, o1] of [...openings].sort((p, q) => p[0] - q[0])) {
        box(cur, o0, yBase, yTop);
        box(o0, o1, headerY, yTop);
        cur = Math.max(cur, o1);
      }
      box(cur, span[1], yBase, yTop);
      patchMesh(tris, mat, name);
    };

    // 1. Pool Bath south wall (M6): the plan draws the wall on the
    // z = -18.81 line and the model has nothing there. Built over the
    // drawn solid span, from the bath west wall's east face (x 5.346)
    // to the pocket slab's west face (x 6.986), in the slab's own
    // stucco and its band (z -18.898 to -18.669), full height. West
    // of 5.346 the audit records a drawn door leaf (about x 4.6 to
    // 5.4, the suite's own circulation), so that span is left open;
    // see the notes.
    if (stuccoMat) patchMesh(boxTris(6.166, 1.727, -18.7835, 0.82, 1.727, 0.1145), stuccoMat, 'patch__stucco');

    // 2a. Master Closet door from the suite (M4): the z = -17.40 wall
    // stands sealed in the model. The drawn leaf hinges on the
    // bath-to-closet wall (x 3.55) and extends east; the opening is
    // cut at x 3.60 to 4.42, the model's own door-gap width.
    rebuildRun({ names: ['f1__wall'], mat: wallMat1, name: 'patch__wall', ew: true, band: [-17.449, -17.360], span: [2.438, 7.036], openings: [[3.60, 4.42]], yBase: 0, yTop: 3.454, headerY: 2.438 });

    // 3 and 10. Guest Suite entry door (M10) and Guest Bath door
    // (M9): one rebuild of the shared west wall of the guest block
    // (band x 12.332 to 12.552), openings at z -9.30 to -8.60 (the
    // bath, through the vestibule's standing partition gap) and
    // z -8.32 to -7.48 (the suite's north-west, into its closet zone
    // and so to the suite), a pier between them.
    rebuildRun({ names: ['f1__wall'], mat: wallMat1, name: 'patch__wall', ew: false, band: [12.332, 12.552], span: [-9.85, -7.30], openings: [[-9.30, -8.60], [-8.32, -7.48]], yBase: 0, yTop: 3.454, headerY: 2.438 });

    // 9. Pantry door from the Kitchen (M8): the north wall
    // (z = -11.12 band) stands sealed over the Pantry's run. The
    // drawn leaf hinges on a post just east of the Pantry's west
    // wall; the opening is cut at x 12.64 to 13.48.
    rebuildRun({ names: ['f1__wall'], mat: wallMat1, name: 'patch__wall', ew: true, band: [-11.214, -11.036], span: [12.14, 14.40], openings: [[12.64, 13.48]], yBase: 0, yTop: 3.454, headerY: 2.438 });

    // 8. Day Room door (M7): the same wall line one bay west, where
    // its sealed segment (x 3.822 to 4.635) stands west of the
    // standing hall opening; the audit's crop draws the leaf here,
    // hinged on the east post beside that opening (the audit text's
    // z = -12.38 wall assignment is the Hall Bath wall one bay north;
    // see the notes). Cut at the drawn 0.62 (x 4.02 to 4.64) in round
    // one; the driven route could not pass it (the model's jog at the
    // segment's east end and the west pier's corner leave 0.527 m,
    // less than the walker). Widened westward to the model's standard
    // 0.81 in the decided-items round, the user's pick: opening
    // x 3.83 to 4.64, the drawn hinge post at the east end kept
    // exactly as it stands.
    rebuildRun({ names: ['f1__wall'], mat: wallMat1, name: 'patch__wall', ew: true, band: [-11.214, -11.036], span: [3.822, 4.635], openings: [[3.83, 4.64]], yBase: 0, yTop: 3.454, headerY: 2.438 });

    // 4. Loft closet door (M12, floor 2): the closet's north wall
    // (band z -11.620 to -11.532) stands sealed. The drawn leaf's
    // swing arc, fitted on the registered plan, hinges at the wall's
    // east end (x 6.93) with a 0.78 m leaf; opening x 6.15 to 6.93.
    rebuildRun({ names: ['f2__wall'], mat: wallMat2, name: 'patch__wall', ew: true, band: [-11.620, -11.532], span: [5.96, 7.12], openings: [[6.15, 6.93]], yBase: 3.88, yTop: 6.648, headerY: 6.318, splitPad: 0.01 });

    // 5. Loft to Studio Bath hall passage (M13, floor 2): the plan
    // draws the passage open; the wall segment at x 7.05 between the
    // hall and the Loft comes out, from the hall's north line
    // (z -12.42) to the Loft closet's north wall (z -11.62), leaving
    // the corner post at that junction standing.
    splitBox(['f2__wall', 'f2__trim'], [7.03, 7.13, 3.83, 6.66, -12.42, -11.625]);

    // 11. Loft south windows (M11, floor 2, decided-items round): the
    // plan draws three windows in a tight group in the Loft's south
    // wall (re-measured from the Floor 2 master through the
    // registered overlay, the fit taken on the Loft's north windows:
    // centres x 7.476, 8.185, 8.894, each 0.589 wide, piers 0.120);
    // the model builds only the middle one, and builds it wider than
    // drawn (frame x 7.736 to 8.650 against the drawn 7.896 to
    // 8.474), so its frame overlaps the drawn spans of both
    // neighbours. The two missing panes stand at the drawn centres
    // and width, in the middle pane's own form: frame outer at the
    // drawn span, sill y 5.200, head y 6.318, 0.039 rails and stiles,
    // the mid rail at y 5.741 to 5.777, glass inset 0.020 from the
    // frame at z -10.540 to -10.528, and the interior casing in trim
    // (outer 0.137 beyond the frame at the sides, y 5.114 to 6.446).
    // The patch frames sit 2 mm inside the model's frame depth and
    // the casings 2 mm inside its casing depth, so no patch face
    // stands coplanar with the model's where they merge. The holes
    // are clipped out of the siding (clipMeshOut, so the lap
    // texture's mapping survives on the big faces), and the band's
    // reveals are rebuilt in siding along the group's edges, at the
    // middle pane's jamb planes and across the shared sill and head,
    // their uvs taken from the model's own reveal projections.
    {
      const sidingMat = (findMeshes(gltfScene, 'f2__siding')[0] || {}).material;
      const frameMat2 = (findMeshes(gltfScene, 'f2__frame')[0] || {}).material;
      const glassMat2 = (findMeshes(gltfScene, 'f2__glass')[0] || {}).material;
      const trimMat = (findMeshes(gltfScene, 'f2__trim')[0] || {}).material;
      const SILL = 5.200, HEAD = 6.318, ZB = [-10.601, -10.461];
      const HOLES = [[7.182, 7.771], [8.600, 9.189]];
      for (const mesh of findMeshes(gltfScene, 'f2__siding')) {
        clipMeshOut(mesh, gltfScene, HOLES.map(([x0, x1]) => [x0, x1, SILL, HEAD, ZB[0] - 0.05, ZB[1] + 0.05]));
      }
      const rev = [];
      const revBox = (cx, cy, hx, hy) => rev.push(...boxTris(cx, cy, (ZB[0] + ZB[1]) / 2, hx, hy, (ZB[1] - ZB[0]) / 2));
      for (const jx of [7.182, 7.736, 8.650, 9.189]) revBox(jx, (SILL + HEAD) / 2, 0.001, (HEAD - SILL) / 2);
      revBox((7.182 + 9.189) / 2, SILL, (9.189 - 7.182) / 2, 0.001);
      revBox((7.182 + 9.189) / 2, HEAD, (9.189 - 7.182) / 2, 0.001);
      const rp = [], ru = [];
      for (const t of rev) {
        const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2];
        const vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        for (let k = 0; k < 9; k += 3) {
          rp.push(t[k], t[k + 1], t[k + 2]);
          if (ax >= ay && ax >= az) ru.push(24.34 - 1.643 * (t[k + 2] + 10.601), -24.587 - 4.923 * (t[k + 1] - 5.200));
          else if (ay >= az) ru.push(24.34 - 0.253 * (t[k] - 7.736), -37.428 - 32.14 * (t[k + 2] + 10.601));
          else ru.push(24.34 - 0.253 * (t[k] - 7.736), -24.587 - 4.923 * (t[k + 1] - 5.200));
        }
      }
      const revGeo = new THREE.BufferGeometry();
      revGeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
      revGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2));
      revGeo.computeVertexNormals();
      const revMesh = new THREE.Mesh(revGeo, sidingMat);
      revMesh.name = 'patch__siding';
      revMesh.castShadow = true; revMesh.receiveShadow = true;
      gltfScene.add(revMesh);
      const paneAt = (fx0, fx1) => {
        const fr = [];
        const rail = (x0, x1, y0, y1) => fr.push(...boxTris((x0 + x1) / 2, (y0 + y1) / 2, -10.529, (x1 - x0) / 2, (y1 - y0) / 2, 0.033));
        rail(fx0, fx1, 5.200, 5.239);
        rail(fx0, fx1, 6.279, 6.318);
        rail(fx0, fx1, 5.741, 5.777);
        rail(fx0, fx0 + 0.039, 5.239, 6.279);
        rail(fx1 - 0.039, fx1, 5.239, 6.279);
        patchMesh(fr, frameMat2, 'patch__frame');
        patchMesh(boxTris((fx0 + fx1) / 2, (5.219 + 6.298) / 2, -10.534, (fx1 - fx0) / 2 - 0.020, (6.298 - 5.219) / 2, 0.006), glassMat2, 'patch__glass');
        const cs = [];
        const cbox = (x0, x1, y0, y1) => cs.push(...boxTris((x0 + x1) / 2, (y0 + y1) / 2, -10.4425, (x1 - x0) / 2, (y1 - y0) / 2, 0.0225));
        cbox(fx0 - 0.137, fx0, 5.114, 6.446);
        cbox(fx1, fx1 + 0.137, 5.114, 6.446);
        cbox(fx0, fx1, 5.114, 5.200);
        cbox(fx0, fx1, 6.318, 6.446);
        patchMesh(cs, trimMat, 'patch__trim');
      };
      paneAt(7.182, 7.771);
      paneAt(8.600, 9.189);
    }

    // 6. Dining Room slider (M3): the stucco knee wall under the
    // fixed glass (top y 0.61) comes out across the glass span, with
    // the exterior trim ledge under the unit, the unit's sill rail,
    // mid rail and centre mullion, and the fixed glass itself; the
    // jamb posts and the head rail stand. Two operable panels (see
    // DINING_* above) take the glass's place at floor level.
    for (const mesh of findMeshes(gltfScene, 'f1__stucco')) {
      splitMesh(mesh, gltfScene, (c) => c[0] > 13.40 && c[0] < 15.25 && c[1] > -0.05 && c[1] < 0.615 && c[2] > -21.24 && c[2] < -20.99);
    }
    for (const mesh of findMeshes(gltfScene, 'f1__frame')) {
      splitMesh(mesh, gltfScene, (c) => c[0] > 13.43 && c[0] < 15.21 && c[1] > 0.58 && c[1] < 3.00 && c[2] > -21.24 && c[2] < -20.99);
    }
    for (const mesh of findMeshes(gltfScene, 'f1__glass')) {
      splitMesh(mesh, gltfScene, (c) => c[0] > 13.40 && c[0] < 15.25 && c[1] > 0.60 && c[1] < 3.05 && c[2] > -21.24 && c[2] < -20.99);
    }
    for (const mesh of findMeshes(gltfScene, 'f1__trim')) {
      splitMesh(mesh, gltfScene, (c) => c[0] > 13.40 && c[0] < 15.25 && c[1] > 0.50 && c[1] < 0.62 && c[2] > -21.30 && c[2] < -20.99);
    }
    sliderDoors.diningPanels = DINING_CLOSED.map((cx, i) => {
      const p = buildPanel(frameMat, glassMat, 0.915);
      p.position.set(cx, 0.02, DINING_TRACKS[i]);
      modelGroup.add(p);
      return p;
    });

    // 7. Pool Bath lanai door (M2): the fixed glass unit in the
    // bath's east wall (glass x 7.14, z -21.53 to -20.66) becomes a
    // hinged door. The model's jambs and head rail stand as the
    // surround (the wall above is closed by the model's own stucco
    // at the 2.438 soffit); the glass and the low mid rail come out.
    // The leaf is hinged at the south jamb, as the plan's arc draws
    // it, and swings east into the Lanai on its own button (see
    // bathDoor above).
    for (const mesh of findMeshes(gltfScene, 'f1__glass')) {
      splitMesh(mesh, gltfScene, (c) => c[0] > 7.03 && c[0] < 7.25 && c[1] > -0.05 && c[1] < 2.45 && c[2] > -21.56 && c[2] < -20.63);
    }
    for (const mesh of findMeshes(gltfScene, 'f1__frame')) {
      splitMesh(mesh, gltfScene, (c) => c[0] > 7.10 && c[0] < 7.18 && c[1] > 0.15 && c[1] < 0.35 && c[2] > -21.50 && c[2] < -20.69);
    }
    const bathPivot = new THREE.Group();
    bathPivot.position.set(7.14, 0, -21.51);
    const bathHolder = new THREE.Group();
    bathHolder.rotation.y = -Math.PI / 2;
    const bathLeaf = buildDoorPanel(frameMat, glassMat, 0.83, 2.26);
    bathLeaf.position.set(0.425, 0.02, 0);
    bathHolder.add(bathLeaf);
    bathPivot.add(bathHolder);
    modelGroup.add(bathPivot);
    bathDoor.pivot = bathPivot;

    // --- collision and floor sets, from the geometry as it now stands ---
    gltfScene.traverse((o) => {
      if (!o.isMesh) return;
      const name = (o.name || o.parent?.name || '');
      const [, m] = name.split('__');
      const tris = collectTris(o, gltfScene);
      if (SOLID_MATS.has(m) || name === 'viewer__east_wall_patch' || name === 'viewer__recess_cap') {
        for (const t of tris) {
          // The wall over the stair: the model draws the floor-1 wall
          // crossing the flight at z -14.74 to -14.65 with a standard
          // header over the flight's passage (soffit y 2.438, opening
          // x 6.15 to 6.85), the same headered-opening construction as
          // every door in the model. The header box stays drawn, but
          // it is held out of the solid set: a header over an opening
          // is passed under, and on the rising flight the walker's
          // waist band reaches it (the soffit stands 0.50 m over
          // tread 10, a model anomaly recorded in the round notes).
          // The jambs and the flanking walls stay solid.
          if (name === 'f1__wall' && inStairHeader(t)) continue;
          gridAdd(solidGrid, t);
        }
      }
      if (FLOOR_MATS.has(m)) tris.forEach((t) => gridAdd(floorGrid, t));
      if (name === 'pool__water' && tris.length) {
        const min = new THREE.Vector3(Infinity, Infinity, Infinity), max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
        for (const t of tris) for (let k = 0; k < 9; k += 3) {
          min.x = Math.min(min.x, t[k]); min.y = Math.min(min.y, t[k + 1]); min.z = Math.min(min.z, t[k + 2]);
          max.x = Math.max(max.x, t[k]); max.y = Math.max(max.y, t[k + 1]); max.z = Math.max(max.z, t[k + 2]);
        }
        waterBox = { min, max };
      }
    });

    applySun();
    resetWalk();
    updateDoors(0);
    document.getElementById('loading').classList.add('done');
    window.__walk.ready = true;
  }, undefined, () => {
    document.getElementById('loading-text').textContent = 'The model could not be loaded.';
  });
}

// ------------------------------------------------------------ test hook and loop
window.__walk = {
  ready: false,
  pos: () => camera.position.toArray(),
  modelPos: () => mPos.toArray(),
  start: () => startModel.toArray(),
  toWorld: (u, v) => { const p = P(u, v); const w = modelGroup.localToWorld(p.clone()); return w.toArray(); },
  faceModel: (x, z) => faceModel(x, z),
  setPitch: (p) => { pitch = p; },
  key: (code, down) => { down ? keys.add(code) : keys.delete(code); },
  keysClear: () => keys.clear(),
  place: (x, z, y) => {
    mPos.x = x; mPos.z = z;
    // Optional floor lift for the gate: a driven route on floor 2
    // can start by placing at the slab height rather than climbing.
    // With no y given the standing behaviour is unchanged.
    if (typeof y === 'number') mPos.y = y;
    let h = floorHeight(x, z, mPos.y);
    if (h === null) h = floorHeight(x, z, 0);
    if (h !== null) mPos.y = h;
    collide(mPos, doorTrisDynamic);
  },
  groundY: () => mPos.y,
  view: () => ({ yaw, pitch }),
  starts: () => STARTS.map((s) => ({ name: s.name, pos: [+s.pos.x.toFixed(3), +s.pos.z.toFixed(3)], face: s.face, refY: s.refY })),
  startName: () => currentStart.name,
  setStart: (name) => {
    // Always dispatch: choosing the already-shown start still places
    // the walker there, as Start Again does.
    startSel.value = name;
    startSel.dispatchEvent(new Event('change'));
  },
  groundAt: (x, z, refY) => floorHeight(x, z, refY),
  blockedAt: (x, z) => {
    const probe = new THREE.Vector3(x, mPos.y, z);
    const before = probe.x + ',' + probe.z;
    collide(probe, doorTrisDynamic);
    return (probe.x + ',' + probe.z) !== before;
  },
  // A grid of blockedAt probes at the walker's current height, for
  // the solidity sweep: returns [x, z, blocked] rows.
  blockedGrid: (x0, x1, z0, z1, step) => {
    const out = [];
    for (let gx = x0; gx <= x1 + 1e-9; gx += step) {
      for (let gz = z0; gz <= z1 + 1e-9; gz += step) {
        const probe = new THREE.Vector3(gx, mPos.y, gz);
        collide(probe, doorTrisDynamic);
        out.push([+gx.toFixed(3), +gz.toFixed(3), (probe.x !== gx || probe.z !== gz) ? 1 : 0]);
      }
    }
    return out;
  },
  sun: () => ({ ...sunState }),
  setSun: (date, mins) => {
    if (date) { sunDateEl.value = date; sunDateEl.dispatchEvent(new Event('change')); }
    if (mins !== undefined && mins !== null) { sunTimeEl.value = mins; sunTimeEl.dispatchEvent(new Event('input')); }
  },
  play: () => playKind,
  doors: () => ({
    front: frontDoors.open ? 'open' : 'closed',
    sliders: sliderDoors.open ? 'open' : 'closed',
    frontT: frontDoors.t,
    slidersT: sliderDoors.t,
    frontLabel: document.getElementById('doors-front').textContent,
    slidersLabel: document.getElementById('doors-sliders').textContent,
    panelCentres: sliderDoors.panels.map((p) => +p.position.x.toFixed(3)),
    returnCentres: sliderDoors.returnPanels.map((p) => +p.position.z.toFixed(3)),
    diningCentres: sliderDoors.diningPanels.map((p) => +p.position.x.toFixed(3)),
    bath: bathDoor.open ? 'open' : 'closed',
    bathT: bathDoor.t,
    bathLabel: document.getElementById('doors-bath').textContent
  }),
  openSun: () => { if (sunPane.hidden) sunToggle.click(); }
};
loadModel();
let lastT = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  if (playKind) stepPlay(now);
  if (modelGroup) { updateDoors(dt); updateWalker(dt); }
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
