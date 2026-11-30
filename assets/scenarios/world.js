/* GasFree4you — 3D world of scenarios.
 * A hub island with the GasFree4you core and 11 floating islands, one per scenario,
 * joined by bridges. A small guide walks between islands; inside an island he walks
 * up to every actor while tokens (TRX, USDT, Energy, documents…) fly between them.
 * Content (actors, steps, results) comes from data.js — the same data as the 2D maps. */
import * as THREE from '../vendor/three.module.min.js';
import { REDUCED, MOBILE_MQ, PORTAL, getLang, setLang, T, fill, esc, svg, TOKEN_GLYPH, U, CATS, SC, EXTRAS } from './data.js?v=2';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------- renderer or fallback ---------------- */
const canvas = $('#cv');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) renderer = null;
} catch (e) { renderer = null; }
if (!renderer) {
  location.replace('/scenarios-2d.html' + location.search + location.hash);
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOBILE_MQ.matches ? 1.6 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.setClearColor(0x000000, 0);

/* ---------------- game strings ---------------- */
const G = {
  'map.eyebrow': ['Интерактивный мир · 11 сценариев', 'Interactive world · 11 scenarios'],
  'map.title': ['Мир GasFree4you — <em>прогуляйтесь по процессам</em>', 'The GasFree4you world — <em>walk through the processes</em>'],
  'map.lead': ['Нажмите на любой остров: гид дойдёт туда и покажет, как работает функция — кто участвует, что куда летит и что вы получаете в итоге.', 'Tap any island: the guide walks there and shows how the feature works — who takes part, what flies where and what you get in the end.'],
  'map.hint': ['Нажмите на остров или выберите мир внизу. Перетаскивайте — вращать, Ctrl + колесо или щипок — приблизить.', 'Tap an island or pick a world below. Drag to rotate, Ctrl + wheel or pinch to zoom.'],
  'cam.left': ['Повернуть влево', 'Rotate left'],
  'cam.right': ['Повернуть вправо', 'Rotate right'],
  'cam.in': ['Приблизить', 'Zoom in'],
  'cam.out': ['Отдалить', 'Zoom out'],
  'cam.top': ['Вид сверху', 'Top view'],
  'cam.auto': ['Авто-камера', 'Auto camera'],
  'cam.hint': ['Ctrl + колесо — приблизить', 'Ctrl + wheel to zoom'],
  'ex.btn': ['🎮 Свободная прогулка', '🎮 Free walk'],
  'ex.lv': ['Свободная прогулка', 'Free walk'],
  'ex.eyebrow': ['Свободная прогулка · игра', 'Free walk · game'],
  'ex.title': ['Найдите 12 кристаллов энергии <em>и 9 секретов</em>', 'Find 12 Energy crystals <em>and 9 secrets</em>'],
  'ex.lead': ['WASD или стрелки — идти, Shift — бежать, пробел — прыжок, клик по земле — дойти туда, перетаскивание — камера. Каждый кристалл открывает факт о сервисе.', 'WASD or arrows to walk, Shift to run, Space to jump, click the ground to go there, drag to turn the camera. Every crystal reveals a fact about the service.'],
  'ex.lead.touch': ['Джойстик — идти (до упора — бежать), кнопка справа — прыжок, касание земли — дойти туда, свайп — камера. Каждый кристалл открывает факт о сервисе.', 'Joystick to walk (push all the way to run), the button on the right to jump, tap the ground to go there, swipe to turn the camera. Every crystal reveals a fact about the service.'],
  'ex.crystals': ['Кристаллы', 'Crystals'],
  'ex.secrets': ['Секреты', 'Secrets'],
  'ex.where': ['где-то в мире «{t}»', 'somewhere in “{t}”'],
  'ex.hubwhere': ['где-то на центральном острове', 'somewhere on the central island'],
  'ex.reset': ['Начать игру заново', 'Restart the game'],
  'ex.here': ['Вы в мире «{t}»', 'You are in “{t}”'],
  'ex.watch': ['Смотреть сценарий ▶', 'Watch the scenario ▶'],
  'ex.walkhint': ['Идите к островам — кристаллы светятся издалека.', 'Walk to the islands — crystals glow from afar.'],
  'ex.bubble': ['Пойдём искать кристаллы!', 'Let’s find the crystals!'],
  'ex.found': ['Кристалл найден · {n} из {t}', 'Crystal found · {n} of {t}'],
  'ex.secret': ['Секрет открыт!', 'Secret unlocked!'],
  'ex.cert.t': ['Все кристаллы найдены!', 'All crystals found!'],
  'ex.cert.d': ['Вы прошли весь мир GasFree4you и теперь знаете, как сэкономить на каждом переводе USDT.', 'You explored the whole GasFree4you world and now know how to save on every USDT transfer.'],
  'ex.cert.badge': ['Исследователь GasFree4you', 'GasFree4you explorer'],
  'ex.close': ['Закрыть', 'Close'],
  'map.start': ['Начать путешествие →', 'Start the journey →'],
  'bubble.map': ['Куда пойдём?', 'Where to?'],
  'bubble.go': ['Иду: «{t}»', 'Heading to “{t}”'],
  'bubble.done': ['Готово! ✓', 'Done! ✓'],
  'travel': ['Гид идёт в мир…', 'The guide is on the way…'],
  'lv.map': ['Карта мира', 'World map'],
  'hud.back': ['← Карта мира', '← World map'],
  'to2d': ['Смотреть как 2D-схему', 'View as a 2D map'],
  'island.enter': ['Войти →', 'Enter →'],
};
const Ug = (k) => (G[k] ? T(G[k]) : U(k));

/* ---------------- constants ---------------- */
const HUB_R = 15, ISL_R = 13, RING = 60, HUB_WALK = 9.5;
const WALK_FAST = 30, WALK_SLOW = 11, FLY_MS = 1450, HOLD_MS = 1500;
const CAT_HEX = { save: 0x57e8a6, check: 0xff6b81, integ: 0x4fc3ff, books: 0xc3adff, earn: 0xffc35a };
const ACC = 0x8b7dff, MINT = 0x57e8a6, RED = 0xff5d73, GOLD = 0xffc35a;
const TOK_HEX = { trx: 0xff5d73, usdt: 0x26c59a, dirty: 0xff5d73, energy: 0xffc35a, doc: 0x4fc3ff, json: 0x8b7dff, query: 0x4fc3ff, user: 0xb7b6d6, link: 0xc3adff, order: 0xffc35a };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const isMob = () => MOBILE_MQ.matches;

/* ---------------- scene ---------------- */
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b0b1a, 140, 380);
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 1200);
scene.add(new THREE.HemisphereLight(0xc4bcff, 0x0b0b1a, 0.95));
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(40, 90, 50); scene.add(sun);
const rim = new THREE.DirectionalLight(0x6f8bff, 0.7); rim.position.set(-60, 30, -80); scene.add(rim);

/* textures */
function radialTex(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const GLOW_TEX = radialTex([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
const BLOB_TEX = radialTex([[0, 'rgba(0,0,0,.65)'], [1, 'rgba(0,0,0,0)']]);

/* caches */
const GEO = new Map(); const MAT = new Map();
const geo = (k, f) => { if (!GEO.has(k)) GEO.set(k, f()); return GEO.get(k); };
const std = (color, emissive = 0, ei = 0, flat = true) => {
  const k = `${color}|${emissive}|${ei}|${flat}`;
  if (!MAT.has(k)) MAT.set(k, new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: ei, roughness: 0.55, metalness: 0.12, flatShading: flat }));
  return MAT.get(k);
};
const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 16) => geo(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const sph = (r, s = 16) => geo(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.max(8, s * 0.75 | 0)));
const tor = (r, t, rs = 8, ts = 40) => geo(`t${r},${t},${rs},${ts}`, () => new THREE.TorusGeometry(r, t, rs, ts));
const cap = (r, l) => geo(`p${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10));
function glow(color, scale = 3, opacity = 0.6) {
  const m = new THREE.SpriteMaterial({ map: GLOW_TEX, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity });
  const s = new THREE.Sprite(m); s.scale.setScalar(scale); return s;
}
function groundGlow(color, scale, opacity) {
  const m = new THREE.MeshBasicMaterial({ map: GLOW_TEX, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity });
  const p = new THREE.Mesh(geo('plane1', () => new THREE.PlaneGeometry(1, 1)), m);
  p.rotation.x = -Math.PI / 2; p.scale.setScalar(scale); return p;
}

/* ---------------- background ---------------- */
{
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 420 + Math.random() * 260, th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 1.6 - 0.6);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.cos(ph) - 60; pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd8d4ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.7, fog: false })));
}
const ROCKS = [];
{
  const rg = new THREE.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 34; i++) {
    const a = Math.random() * Math.PI * 2, r = 22 + Math.random() * 85;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(r - RING) < ISL_R + 4 || r < HUB_R + 5) continue;
    const m = new THREE.Mesh(rg, std(0x2a2a52, 0x8b7dff, 0.05));
    const s = 0.6 + Math.random() * 1.8; m.scale.set(s, s * 0.8, s);
    m.position.set(x, -6 - Math.random() * 14, z);
    m.userData = { y0: m.position.y, ph: Math.random() * 6, sp: 0.3 + Math.random() * 0.5 };
    scene.add(m); ROCKS.push(m);
  }
}

/* ---------------- islands ---------------- */
function islandBase(color, R, seed) {
  const g = new THREE.Group();
  const topCol = new THREE.Color(color).lerp(new THREE.Color(0x161632), 0.9).getHex();
  const top = new THREE.Mesh(cyl(R, R * 0.97, 1.2, 11), std(topCol, color, 0.025));
  top.position.y = -0.6; g.add(top);
  const coneG = new THREE.ConeGeometry(R * 0.96, R * 0.75, 11, 3);
  const p = coneG.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < R * 0.37 - 0.01) { const k = 1 + (Math.sin(i * 12.9898 + seed) * 43758.5453 % 1) * 0.22; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
  coneG.computeVertexNormals();
  const under = new THREE.Mesh(coneG, std(0x17172f, 0x3b2f8f, 0.08)); under.rotation.x = Math.PI; under.position.y = -1.2 - R * 0.375; g.add(under);
  const rimMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2, roughness: 0.4 });
  const rimM = new THREE.Mesh(tor(R, 0.14, 6, 64), rimMat); rimM.rotation.x = Math.PI / 2; rimM.position.y = 0.02; g.add(rimM);
  const under2 = glow(color, R * 1.6, 0.16); under2.position.y = -R * 0.6; g.add(under2);
  return { g, top, rimMat };
}

const HUB = (() => {
  const b = islandBase(ACC, HUB_R, 3);
  scene.add(b.g);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.3, 0), new THREE.MeshStandardMaterial({ color: 0xb3a9ff, emissive: ACC, emissiveIntensity: 1.1, flatShading: true, roughness: 0.25, metalness: 0.3 }));
  core.scale.y = 1.6; core.position.y = 6.2; b.g.add(core);
  const r1 = new THREE.Mesh(tor(4.2, 0.09, 6, 60), std(0xffffff, ACC, 1.6)); r1.position.y = 6.2; b.g.add(r1);
  const r2 = new THREE.Mesh(tor(5.4, 0.07, 6, 60), std(0xffffff, 0x4fc3ff, 1.4)); r2.position.y = 6.2; b.g.add(r2);
  const gl = glow(ACC, 22, 0.55); gl.position.y = 6.2; b.g.add(gl);
  const ped = new THREE.Mesh(cyl(3, 3.6, 1, 8), std(0x2b2b58, ACC, 0.15)); ped.position.y = 0.5; b.g.add(ped);
  const beam = new THREE.Mesh(cyl(0.35, 0.9, 5, 8), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.position.y = 3.2; b.g.add(beam);
  const pad = new THREE.Mesh(tor(HUB_WALK, 0.06, 4, 80), std(0x6e64d8, ACC, 0.5)); pad.rotation.x = Math.PI / 2; pad.position.y = 0.03; b.g.add(pad);
  return { ...b, core, r1, r2, gl };
})();

const ISL = new Map();
const WALK = [HUB.top];
SC.forEach((sc, i) => {
  const a = -Math.PI / 2 + (i / SC.length) * Math.PI * 2;
  const u = V(Math.cos(a), 0, Math.sin(a));
  const r = V(u.z, 0, -u.x);
  const P = u.clone().multiplyScalar(RING);
  const color = CAT_HEX[sc.cat];
  const b = islandBase(color, ISL_R, i * 7.1);
  b.g.position.copy(P); scene.add(b.g);
  b.top.userData.island = sc.id;
  // crystals
  for (let k = 0; k < 4; k++) {
    const ca = Math.atan2(u.z, u.x) + Math.PI * (0.35 + k * 0.42) * (k % 2 ? 1 : -1);
    const cr = ISL_R - 1.3;
    const c = new THREE.Mesh(geo('crys', () => new THREE.ConeGeometry(0.45, 1.8, 4)), std(color, color, 0.7));
    c.position.set(Math.cos(ca) * cr, 0.9, Math.sin(ca) * cr); c.rotation.z = (k - 1.5) * 0.12;
    b.g.add(c);
  }
  // bridge
  const L = RING - ISL_R - HUB_R + 1.2;
  const mid = u.clone().multiplyScalar(HUB_R - 0.6 + L / 2);
  const br = new THREE.Group(); br.position.copy(mid); br.rotation.y = Math.atan2(u.x, u.z);
  const deck = new THREE.Mesh(box(2.6, 0.4, L), std(0x26264c, color, 0.04)); deck.position.y = -0.2; br.add(deck); WALK.push(deck); deck.userData.walk = true;
  [-1.3, 1.3].forEach((x) => { const rail = new THREE.Mesh(box(0.12, 0.12, L), std(color, color, 1.3)); rail.position.set(x, 0.06, 0); br.add(rail); });
  scene.add(br);
  const I = { sc, i, a, u, r, P, color, base: b, st: {}, edges: new Map(), content: null, sel: defaultSel(sc), az: a };
  ISL.set(sc.id, I);
});

function defaultSel(sc) {
  const sel = {}; (sc.opts || []).forEach((o) => { sel[o.key] = o.options[0].id; });
  if (sc.id === 'calculator') sel.n = '100';
  return sel;
}

/* ---------------- station models ---------------- */
function model(kind, cc) {
  const g = new THREE.Group();
  const add = (gm, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(gm, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  const dark = std(0x24244a), mid = std(0x3a3a78), light = std(0xe4e1ff, 0xb3a9ff, 0.08), accent = std(cc, cc, 0.9);
  g.userData.spin = null;
  switch (kind) {
    case 'svc':
    case 'wallet': {
      add(box(1.9, 1.25, 0.6), mid, 0, 1.0, 0);
      add(box(1.95, 0.38, 0.66), std(0x5252a8), 0, 1.5, 0.02);
      add(box(0.5, 0.34, 0.12), kind === 'svc' ? std(GOLD, GOLD, 1) : accent, 0.55, 0.95, 0.33);
      if (kind === 'svc') { const b = add(new THREE.OctahedronGeometry(0.42, 0), std(GOLD, GOLD, 1.4), 0, 2.45, 0); g.userData.spin = b; }
      break;
    }
    case 'app':
    case 'portal': {
      add(box(0.9, 0.08, 0.55), dark, 0, 0.4, 0);
      add(cyl(0.08, 0.08, 0.7, 6), dark, 0, 0.75, 0);
      add(box(2.2, 1.4, 0.14), mid, 0, 1.6, 0);
      add(box(2.0, 1.2, 0.02), std(kind === 'app' ? 0x4fc3ff : cc, kind === 'app' ? 0x4fc3ff : cc, 0.75), 0, 1.6, 0.08);
      add(box(1.1, 0.08, 0.02), std(0xffffff, 0xffffff, 0.6), -0.35, 1.85, 0.1);
      add(box(0.7, 0.08, 0.02), std(0xffffff, 0xffffff, 0.6), -0.55, 1.6, 0.1);
      break;
    }
    case 'core': {
      const c = add(new THREE.OctahedronGeometry(0.95, 0), new THREE.MeshStandardMaterial({ color: 0xb3a9ff, emissive: ACC, emissiveIntensity: 1.2, flatShading: true }), 0, 1.9, 0);
      c.scale.y = 1.35; g.userData.spin = c;
      const rr = add(tor(1.35, 0.06, 5, 40), std(0xffffff, ACC, 1.4), 0, 1.9, 0, Math.PI / 2.4);
      g.userData.spin2 = rr;
      const gl = glow(ACC, 6, 0.6); gl.position.y = 1.9; g.add(gl);
      break;
    }
    case 'users':
    case 'user': {
      const fig = (x, z, col) => { add(cyl(0.28, 0.42, 0.95, 10), std(col), x, 0.82, z); add(sph(0.32, 12), std(0xf1efff), x, 1.55, z); };
      fig(kind === 'users' ? -0.45 : 0, 0, 0x6d64d8);
      if (kind === 'users') fig(0.5, -0.25, 0x4f8fd8);
      break;
    }
    case 'doc': {
      const p = add(box(1.35, 1.75, 0.07), light, 0, 1.25, 0, -0.12);
      [0.45, 0.15, -0.15, -0.45].forEach((y, k) => add(box(k === 0 ? 0.9 : 0.75, 0.07, 0.02), std(0x6b66b8), -0.05, 1.25 + y, 0.05 - y * 0.12, -0.12));
      p.userData = {};
      break;
    }
    case 'search': {
      add(tor(0.55, 0.13, 8, 30), accent, 0, 1.75, 0);
      add(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.25 }), 0, 1.75, 0.01);
      add(cyl(0.11, 0.11, 0.9, 8), mid, 0.5, 1.05, 0, 0, 0, Math.PI / 4);
      break;
    }
    case 'calc': {
      add(box(1.3, 1.8, 0.45), mid, 0, 1.2, 0);
      add(box(1.0, 0.38, 0.05), std(MINT, MINT, 0.9), 0, 1.75, 0.24);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) add(box(0.22, 0.18, 0.06), light, -0.3 + c * 0.3, 1.25 - r * 0.28, 0.24);
      break;
    }
    case 'fire': {
      const f1 = add(new THREE.ConeGeometry(0.75, 1.7, 7), std(0xff6b3d, 0xff4d2a, 1.3), 0, 1.2, 0);
      add(new THREE.ConeGeometry(0.4, 1.0, 7), std(0xffd36b, 0xffb43a, 1.5), 0, 0.95, 0.15);
      const gl = glow(0xff5d3a, 5, 0.6); gl.position.y = 1.3; g.add(gl);
      g.userData.flicker = f1;
      break;
    }
    case 'net': {
      const n = add(cyl(1, 1, 1.6, 6), dark, 0, 1.2, 0);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(cyl(1, 1, 1.6, 6)), new THREE.LineBasicMaterial({ color: 0x4fc3ff }));
      e.position.copy(n.position); g.add(e);
      add(sph(0.25, 10), std(0x4fc3ff, 0x4fc3ff, 1.5), 0, 2.2, 0);
      break;
    }
    case 'bank': {
      add(box(2, 0.25, 1.4), mid, 0, 0.45, 0);
      [-0.7, -0.23, 0.23, 0.7].forEach((x) => add(cyl(0.12, 0.12, 1.1, 8), light, x, 1.1, 0.3));
      add(box(2, 0.2, 1.4), mid, 0, 1.75, 0);
      const roof = add(new THREE.ConeGeometry(1.4, 0.65, 4), accent, 0, 2.18, 0, 0, Math.PI / 4); roof.scale.z = 0.7;
      break;
    }
    case 'coins': {
      [0.42, 0.62, 0.82].forEach((y, k) => add(cyl(0.55, 0.55, 0.18, 20), std(GOLD, GOLD, 0.4), k * 0.05, y, 0));
      add(cyl(0.55, 0.55, 0.18, 20), std(0x26c59a, 0x26c59a, 0.5), 0.7, 0.75, 0.1, Math.PI / 2.4, 0, 0.3);
      break;
    }
    case 'mixer': {
      const k = add(new THREE.TorusKnotGeometry(0.55, 0.17, 64, 8), std(RED, RED, 0.9), 0, 1.6, 0);
      g.userData.spin = k;
      const gl = glow(RED, 4.5, 0.55); gl.position.y = 1.6; g.add(gl);
      break;
    }
    case 'flag': {
      add(cyl(0.06, 0.06, 2.6, 6), light, -0.55, 1.5, 0);
      const fl = add(box(1.2, 0.75, 0.04), accent, 0.07, 2.35, 0);
      g.userData.sway = fl;
      break;
    }
    case 'server': {
      [0.6, 1.15, 1.7].forEach((y, k) => {
        add(box(1.4, 0.48, 1), dark, 0, y, 0);
        add(sph(0.06, 6), std(k % 2 ? MINT : ACC, k % 2 ? MINT : ACC, 2), 0.5, y, 0.52);
        add(box(0.7, 0.06, 0.02), std(0x6b66b8), -0.15, y, 0.51);
      });
      break;
    }
    default: add(box(1.2, 1.2, 1.2), mid, 0, 1.1, 0);
  }
  return g;
}

/* ---------------- island content (stations + paths) ---------------- */
const labelsEl = $('#labels');
const LBL = new Set(); // { el, pos: () => Vector3, show: () => bool }
function addLabel(el, pos, show, scale = false) { const L = { el, pos, show, scale }; labelsEl.appendChild(el); LBL.add(L); return L; }
function removeLabel(L) { L.el.remove(); LBL.delete(L); }

function layoutPos(I, n) {
  const mob = isMob();
  const x = mob ? (n.mx ?? n.x) : n.x, y = mob ? (n.my ?? n.y) : n.y;
  const LX = mob ? 7.6 : 10.4, LZ = mob ? 11 : 8.6;
  const lx = ((x - 50) / 50) * LX, lz = ((y - 50) / 50) * LZ;
  return I.P.clone().addScaledVector(I.r, lx).addScaledVector(I.u, lz);
}

function evalF(x, sel) { return typeof x === 'function' ? x(sel) : x; }
function islandVars(I) { return I.sc.vars ? I.sc.vars(I.sel) : {}; }
function islandSteps(I) { return I.sc.steps.filter((s) => !s.when || s.when(I.sel)); }

function buildContent(I) {
  // dispose old
  if (I.content) { I.content.removeFromParent(); }
  Object.values(I.st).forEach((s) => removeLabel(s.L));
  I.st = {}; I.edges = new Map();
  const content = new THREE.Group(); scene.add(content); I.content = content;
  const vars = islandVars(I);
  const Sx = (x) => fill(T(x), vars);
  const cc = I.color;
  I.sc.nodes.forEach((n) => {
    const kind = evalF(n.kind, I.sel);
    const g = new THREE.Group();
    const p = layoutPos(I, n); g.position.copy(p); g.rotation.y = Math.atan2(I.u.x, I.u.z);
    const ped = new THREE.Mesh(cyl(1.45, 1.6, 0.35, 12), std(0x262650)); ped.position.y = 0.175; g.add(ped);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x3a3a6e, emissive: 0x3a3a6e, emissiveIntensity: 0.5 });
    const ring = new THREE.Mesh(tor(1.52, 0.07, 6, 40), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.36; g.add(ring);
    const gg = groundGlow(cc, 6, 0); gg.position.y = 0.04; g.add(gg);
    const m = model(kind, cc); m.position.y = 0.2; g.add(m);
    const beam = new THREE.Mesh(geo('beam', () => new THREE.CylinderGeometry(0.9, 1.55, 6.5, 24, 1, true)), new THREE.MeshBasicMaterial({ color: cc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 3.25; g.add(beam);
    if (kind === 'core') m.scale.setScalar(1.15);
    g.scale.setScalar(1.3);
    content.add(g);
    const el = document.createElement('div'); el.className = 'lb slb';
    const sub = n.sub ? Sx(evalF(n.sub, I.sel)) : '';
    el.innerHTML = `<div class="in"><b><span class="ico">${svg(kind)}</span>${esc(Sx(evalF(n.label, I.sel)))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${n.meter ? '<div class="meter"><i></i></div>' : ''}<div class="nbadge"></div></div>`;
    const anchor = p.clone().addScaledVector(I.u, 1.75);
    const L = addLabel(el, () => anchor, () => mode === 'island' && P.I === I, true);
    const spot = p.clone().addScaledVector(I.r, 2.55).addScaledVector(I.u, 0.8);
    I.st[n.id] = { g, m, ring, ringMat, gg, L, el, pos: p, spot, pulseT: -1, kind, beam };
  });
  // grass and glowing flowers, kept away from the stations
  const grassCol = new THREE.Color(cc).lerp(new THREE.Color(0x1a2a2a), 0.65).getHex();
  const grass = new THREE.InstancedMesh(geo('grass', () => new THREE.ConeGeometry(0.13, 0.6, 4)), std(grassCol, cc, 0.12), 90);
  const flowers = new THREE.InstancedMesh(sph(0.1, 6), std(cc, cc, 0.9), 14);
  const mtx = new THREE.Matrix4(); const q = new THREE.Quaternion(); const sv = V();
  const stPos = Object.values(I.st).map((x) => x.pos);
  let gi = 0, fi = 0, tries = 0;
  while ((gi < 90 || fi < 14) && tries++ < 900) {
    const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * (ISL_R - 1.2);
    const x = I.P.x + Math.cos(a) * rr, z = I.P.z + Math.sin(a) * rr;
    if (stPos.some((sp) => Math.hypot(sp.x - x, sp.z - z) < 2.9)) continue;
    const sc = 0.6 + Math.random() * 0.9;
    if (gi < 90) { q.setFromAxisAngle(V(0, 1, 0), Math.random() * 6); sv.set(sc, sc * (0.7 + Math.random() * 0.8), sc); mtx.compose(V(x, 0.25 * sv.y, z), q, sv); grass.setMatrixAt(gi++, mtx); }
    else { sv.setScalar(sc); mtx.compose(V(x, 0.12, z), q, sv); flowers.setMatrixAt(fi++, mtx); }
  }
  grass.count = gi; flowers.count = fi;
  content.add(grass); content.add(flowers);
  // paths between actors that exchange something
  const walk = (f, out) => { if (f[0] === 'move') out.push(f); else if (f[0] === 'par') f[1].forEach((x) => walk(x, out)); };
  const moves = []; islandSteps(I).forEach((s) => s.fx.forEach((f) => walk(f, moves)));
  moves.forEach((m) => {
    const k = [m[1], m[2]].sort().join('|'); if (I.edges.has(k)) return;
    const a = I.st[m[1]].pos.clone(), b = I.st[m[2]].pos.clone();
    a.y = b.y = 0.06;
    const d = b.clone().sub(a); const perp = V(-d.z, 0, d.x).multiplyScalar(0.12);
    const c = a.clone().add(b).multiplyScalar(0.5).add(perp);
    const curve = new THREE.QuadraticBezierCurve3(a, c, b);
    const mat = new THREE.MeshBasicMaterial({ color: cc, transparent: true, opacity: 0.22, depthWrite: false });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.075, 5, false), mat);
    content.add(tube);
    I.edges.set(k, { tube, mat, hot: 0, curve, from: m[1] });
  });
  I.vars = vars;
}

/* ---------------- guide (character) ---------------- */
const CH = (() => {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xeeeaff, roughness: 0.35, metalness: 0.15 });
  const bodyMat = white;
  const dark = new THREE.MeshStandardMaterial({ color: 0x15152e, roughness: 0.2, metalness: 0.5 });
  const eyeM = new THREE.MeshStandardMaterial({ color: MINT, emissive: MINT, emissiveIntensity: 2.2 });
  const body = new THREE.Mesh(cap(0.46, 0.55), white); body.position.y = 1.15; g.add(body);
  const belt = new THREE.Mesh(tor(0.47, 0.06, 6, 24), std(ACC, ACC, 1.2)); belt.rotation.x = Math.PI / 2; belt.position.y = 1.05; g.add(belt);
  const head = new THREE.Group(); head.position.y = 2.1; g.add(head);
  head.add(new THREE.Mesh(sph(0.5, 20), white));
  const visor = new THREE.Mesh(sph(0.42, 20), dark); visor.scale.set(1.05, 0.62, 0.55); visor.position.set(0, 0.02, 0.27); head.add(visor);
  const e1 = new THREE.Mesh(cap(0.06, 0.08), eyeM); e1.position.set(-0.15, 0.04, 0.5); head.add(e1);
  const e2 = e1.clone(); e2.position.x = 0.15; head.add(e2);
  const antG = new THREE.Group(); antG.position.y = 0.44; head.add(antG);
  const ant = new THREE.Mesh(cyl(0.025, 0.025, 0.45, 5), dark); ant.position.y = 0.22; antG.add(ant);
  const tip = new THREE.Mesh(sph(0.1, 10), new THREE.MeshStandardMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 2 })); tip.position.y = 0.48; antG.add(tip);
  const tipGlow = glow(GOLD, 1.3, 0.7); tipGlow.position.y = 0.48; antG.add(tipGlow);
  const pack = new THREE.Mesh(box(0.55, 0.6, 0.3), std(0x3a3a78)); pack.position.set(0, 1.25, -0.45); g.add(pack);
  const boltMat = new THREE.MeshStandardMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 1.6, flatShading: true });
  const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), boltMat); bolt.position.set(0, 1.3, -0.62); g.add(bolt);
  const limb = (x, y, r, l) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); const m = new THREE.Mesh(cap(r, l), white); m.position.y = -l / 2 - r * 0.6; piv.add(m); g.add(piv); return piv; };
  const armL = limb(-0.6, 1.5, 0.12, 0.42), armR = limb(0.6, 1.5, 0.12, 0.42);
  const legL = limb(-0.22, 0.62, 0.15, 0.3), legR = limb(0.22, 0.62, 0.15, 0.3);
  const blob = new THREE.Mesh(geo('plane1', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: BLOB_TEX, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.scale.setScalar(2.2); blob.position.y = 0.03;
  g.rotation.order = 'YXZ';
  const tronRing = new THREE.Mesh(tor(1.4, 0.07, 6, 48), new THREE.MeshBasicMaterial({ color: 0xff3b4e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  tronRing.rotation.x = Math.PI / 2; tronRing.position.y = 0.1;
  const root = new THREE.Group(); root.add(g); root.add(blob); root.add(tronRing); root.scale.setScalar(1.25);
  scene.add(root);
  return { root, g, head, armL, armR, legL, legR, tip, tipGlow, antG, bodyMat, boltMat, eyeM, tronRing, blob,
    path: [], speed: 10, walking: false, manual: false, party: -1, phase: 0, yawT: 0, resolve: null, waveT: -1,
    vel: V(), spdS: 0, lean: 0, bank: 0, air: false, vy: 0, jy: 0, landT: -1, lastFs: 0, antA: 0, antV: 0, antZ: 0, antVZ: 0,
    idle: 0, act: null, nextAct: 7, sleeping: false, tron: -1 };
})();

function charWalk(points, speed) {
  if (CH.resolve) { CH.resolve(false); CH.resolve = null; }
  CH.path = points.slice(1).map((p) => p.clone());
  CH.speed = speed;
  if (!CH.path.length || REDUCED) {
    if (CH.path.length) CH.root.position.copy(CH.path[CH.path.length - 1]);
    CH.path = []; CH.walking = false; return Promise.resolve(true);
  }
  CH.walking = true;
  return new Promise((res) => { CH.resolve = res; });
}
function charTeleport(p) { if (CH.resolve) { CH.resolve(false); CH.resolve = null; } CH.path = []; CH.walking = false; CH.root.position.copy(p); }
function charFace(dir) { CH.yawT = Math.atan2(dir.x, dir.z); }

function puff(p, n = 3, col = 0xcfcbf0, size = 0.5) {
  if (REDUCED) return;
  for (let i = 0; i < n; i++) {
    const sp = glow(col, size, 0.5); sp.position.copy(p); sp.position.y = 0.15;
    const a = Math.random() * Math.PI * 2;
    scene.add(sp); PARTS.push({ sp, v: V(Math.cos(a) * 0.9, 0.7 + Math.random() * 0.5, Math.sin(a) * 0.9), life: 0.55 + Math.random() * 0.25, grav: 0, grow: 1.6, op: 0.5 });
  }
}
function charJump(power = 7.5) {
  if (CH.air) return false;
  CH.air = true; CH.vy = power; CH.jy = 0.001;
  wakeUp();
  return true;
}
const IDLE_ACTS = ['look', 'stretch', 'tap', 'wave'];
function updateChar(dt, t) {
  const pos = CH.root.position;
  let moveSp = 0;
  if (CH.walking && CH.path.length) {
    let step = CH.speed * dt;
    while (step > 0 && CH.path.length) {
      const tgt = CH.path[0]; const d = tgt.clone().sub(pos); d.y = 0; const len = d.length();
      if (len > 0.001) CH.yawT = Math.atan2(d.x, d.z);
      if (len <= step) { pos.copy(tgt); CH.path.shift(); step -= len; } else { pos.addScaledVector(d.normalize(), step); step = 0; }
    }
    moveSp = CH.speed;
    if (!CH.path.length) { CH.walking = false; if (CH.resolve) { const r = CH.resolve; CH.resolve = null; r(true); } }
  }
  if (CH.manual) moveSp = Math.hypot(CH.vel.x, CH.vel.z);
  CH.spdS += (moveSp - CH.spdS) * Math.min(1, dt * 9);
  const spd = CH.spdS, w = Math.min(1, spd / 3.5), run = Math.max(0, Math.min(1, (spd - 10) / 6));

  // turning, banking into turns, leaning forward with speed
  let dy = CH.yawT - CH.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const turn = dy * Math.min(1, dt * (11 + run * 4)); CH.g.rotation.y += turn;
  const turnRate = dt > 0 ? turn / dt : 0;
  CH.bank += (Math.max(-0.32, Math.min(0.32, -turnRate * 0.045 * w)) - CH.bank) * Math.min(1, dt * 8);
  CH.lean += ((w * 0.07 + run * 0.24) - CH.lean) * Math.min(1, dt * 6);

  // jumping physics
  if (CH.air) {
    CH.vy -= 24 * dt; CH.jy += CH.vy * dt;
    if (CH.jy <= 0) { CH.jy = 0; CH.air = false; CH.landT = t; puff(pos, 7, 0xd8d4ff, 0.6); }
  }

  // party / tron colours
  if (CH.party > 0) {
    if (t < CH.party) { CH.bodyMat.color.setHSL((t * 0.6) % 1, 0.8, 0.7); CH.bodyMat.emissive.setHSL((t * 0.6) % 1, 0.9, 0.25); if (!CH.air && spd < 0.5) charJump(6); }
    else { CH.party = -1; CH.bodyMat.color.setHex(0xeeeaff); CH.bodyMat.emissive.setHex(0x000000); }
  }
  if (CH.tron > 0) {
    if (t < CH.tron) { CH.eyeM.color.setHex(0xff3b4e); CH.eyeM.emissive.setHex(0xff3b4e); const k = (t * 1.4) % 1; CH.tronRing.scale.setScalar(0.6 + k * 2.2); CH.tronRing.material.opacity = (1 - k) * 0.9; }
    else { CH.tron = -1; CH.eyeM.color.setHex(MINT); CH.eyeM.emissive.setHex(MINT); CH.tronRing.material.opacity = 0; }
  }

  // limbs: walk / run cycle
  CH.phase += dt * (spd > 0.3 ? spd * 0.8 + 4 : 2);
  const amp = (0.55 + run * 0.4) * w;
  const sw = Math.sin(CH.phase) * amp;
  CH.legL.rotation.x = sw; CH.legR.rotation.x = -sw;
  CH.armL.rotation.x = -sw * (0.9 + run * 0.5); CH.armR.rotation.x = sw * (0.9 + run * 0.5);
  CH.armL.rotation.z = 0.12 + run * 0.18; CH.armR.rotation.z = -0.12 - run * 0.18;
  if (CH.air) { CH.legL.rotation.x = -0.7; CH.legR.rotation.x = 0.35; CH.armL.rotation.z = 1.3; CH.armR.rotation.z = -1.3; }
  // footsteps kick up dust
  const fs = Math.sign(Math.sin(CH.phase));
  if (w > 0.6 && !CH.air && fs !== CH.lastFs) { CH.lastFs = fs; if (run > 0.15 || Math.random() < 0.45) puff(pos.clone().addScaledVector(V(Math.cos(CH.g.rotation.y), 0, -Math.sin(CH.g.rotation.y)), fs * 0.25), run > 0.15 ? 3 : 1); }

  // body bob, breathing
  let y = w ? Math.abs(Math.sin(CH.phase)) * (0.09 + run * 0.12) : Math.sin(t * 2.2) * 0.03;
  y += CH.jy;

  // idle life: look around, stretch, tap foot, wave, then fall asleep
  let headY = w ? Math.max(-0.5, Math.min(0.5, turnRate * 0.06)) : Math.sin(t * 0.7) * 0.2;
  let headX = -run * 0.12, slump = 0;
  const canIdle = (mode === 'explore' || mode === 'map') && spd < 0.2 && !CH.air && !CH.walking;
  if (canIdle) CH.idle += dt; else { CH.idle = 0; CH.act = null; CH.nextAct = 7; if (CH.sleeping) wakeUp(); }
  if (canIdle && !CH.sleeping) {
    if (CH.idle > 30) {
      CH.sleeping = true; CH.act = null; bubble('💤 Z z z…');
      if (mode === 'explore') secretFound('sleep');
    } else if (!CH.act && CH.idle > CH.nextAct) {
      CH.act = { k: IDLE_ACTS[Math.floor(CH.idle / 7) % IDLE_ACTS.length], t0: t }; CH.nextAct = CH.idle + 6 + Math.random() * 3;
      if (CH.act.k === 'wave') charWave();
    }
  }
  if (CH.act) {
    const k = (t - CH.act.t0) / 2.2;
    if (k > 1) CH.act = null;
    else if (CH.act.k === 'look') headY = Math.sin(k * Math.PI * 2) * 0.9;
    else if (CH.act.k === 'stretch') { const q = Math.sin(k * Math.PI); CH.armL.rotation.z = 0.12 + q * 2.6; CH.armR.rotation.z = -0.12 - q * 2.6; y += q * 0.06; headX = -q * 0.25; }
    else if (CH.act.k === 'tap') CH.legR.rotation.x = -Math.abs(Math.sin(k * Math.PI * 7)) * 0.35;
  }
  if (CH.sleeping) { slump = 0.3; headX = 0.55; headY = 0; y = Math.sin(t * 1.2) * 0.04 - 0.06; CH.eyeM.emissiveIntensity = 0.15; CH.armL.rotation.z = 0.05; CH.armR.rotation.z = -0.05; }

  // wave overrides the right arm
  if (CH.waveT >= 0) {
    const k = (t - CH.waveT) / 1.6;
    if (k > 1) CH.waveT = -1; else { CH.armR.rotation.z = -2.6; CH.armR.rotation.x = Math.sin(k * Math.PI * 6) * 0.35; }
  }

  // squash & stretch
  let sx = 1, sy = 1;
  if (CH.air) { sy = 1 + Math.min(0.16, Math.abs(CH.vy) * 0.018); sx = 1 / Math.sqrt(sy); }
  if (CH.landT >= 0) { const k = (t - CH.landT) / 0.24; if (k > 1) CH.landT = -1; else { const q = Math.sin(k * Math.PI) * 0.2; sy = 1 - q; sx = 1 + q * 0.6; } }
  CH.g.scale.set(sx, sy, sx);
  CH.g.position.y = y;
  CH.g.rotation.x = CH.lean + slump; CH.g.rotation.z = CH.bank;
  CH.head.rotation.y += (headY - CH.head.rotation.y) * Math.min(1, dt * 6);
  CH.head.rotation.x += (headX - CH.head.rotation.x) * Math.min(1, dt * 5);
  CH.blob.scale.setScalar(2.2 * (1 - Math.min(0.5, CH.jy * 0.18)));

  // antenna: springy secondary motion
  const tx = -CH.lean * 1.6 - (CH.air ? CH.vy * 0.035 : 0) + (CH.landT >= 0 ? 0.5 : 0), tz = -CH.bank * 1.8;
  CH.antV += ((tx - CH.antA) * 140 - CH.antV * 9) * dt; CH.antA += CH.antV * dt;
  CH.antVZ += ((tz - CH.antZ) * 140 - CH.antVZ * 9) * dt; CH.antZ += CH.antVZ * dt;
  CH.antG.rotation.x = CH.antA; CH.antG.rotation.z = CH.antZ;
  CH.tipGlow.material.opacity = 0.45 + Math.sin(t * 4) * 0.3 + run * 0.3;
  CH.boltMat.emissiveIntensity = 1.6 + run * 2.4 + Math.sin(t * 10) * run * 0.6;
  if (!CH.sleeping && CH.tron < 0) CH.eyeM.emissiveIntensity = 2.2;
}
function wakeUp() {
  CH.idle = 0; CH.act = null; CH.nextAct = 7;
  if (CH.sleeping) { CH.sleeping = false; CH.eyeM.emissiveIntensity = 2.2; bubble(T(['Ой, я задремал!', 'Oops, I dozed off!'])); setTimeout(() => { if (mode !== 'island' && bubbleText.includes('!')) bubble(''); }, 1800); }
}
let clockT = 0;
const charWave = () => { CH.waveT = clockT; };

/* ---------------- path planning between islands ---------------- */
function zoneOf(p) {
  const d = Math.hypot(p.x, p.z);
  if (d < HUB_R + 0.5) return { type: 'hub' };
  let best = null, bd = 1e9;
  ISL.forEach((I) => { const dd = Math.hypot(p.x - I.P.x, p.z - I.P.z); if (dd < bd) { bd = dd; best = I; } });
  if (bd < ISL_R + 0.5) return { type: 'island', I: best };
  let bA = null, ba = 1e9; const ang = Math.atan2(p.z, p.x);
  ISL.forEach((I) => { const da = Math.abs(Math.atan2(Math.sin(ang - I.a), Math.cos(ang - I.a))); if (da < ba) { ba = da; bA = I; } });
  return { type: 'bridge', I: bA };
}
const entryOf = (I) => I.P.clone().addScaledVector(I.u, -(ISL_R - 1.6));
const arriveOf = (I) => I.P.clone().addScaledVector(I.u, 2.2).addScaledVector(I.r, -1.2);
function planPath(to) {
  const from = CH.root.position.clone(); const pts = [from];
  const z = zoneOf(from);
  if (z.type === 'island' && z.I === to) { pts.push(arriveOf(to)); return pts; }
  let aFrom;
  if (z.type === 'island' || z.type === 'bridge') {
    if (z.type === 'island') pts.push(entryOf(z.I));
    pts.push(z.I.u.clone().multiplyScalar(HUB_WALK)); aFrom = z.I.a;
  } else {
    aFrom = Math.atan2(from.z, from.x);
    pts.push(V(Math.cos(aFrom) * HUB_WALK, 0, Math.sin(aFrom) * HUB_WALK));
  }
  let d = to.a - aFrom; d = Math.atan2(Math.sin(d), Math.cos(d));
  const n = Math.max(1, Math.ceil(Math.abs(d) / 0.22));
  for (let k = 1; k <= n; k++) { const a = aFrom + (d * k) / n; pts.push(V(Math.cos(a) * HUB_WALK, 0, Math.sin(a) * HUB_WALK)); }
  pts.push(entryOf(to)); pts.push(arriveOf(to));
  return pts;
}

/* ---------------- tokens ---------------- */
const TOK = new Set();
const TRAIL = [];
for (let i = 0; i < 90; i++) { const s = glow(0xffffff, 0.6, 0); s.visible = false; scene.add(s); TRAIL.push({ s, life: 0 }); }
let trailIdx = 0;
function spawnTrail(p, color) {
  const o = TRAIL[trailIdx = (trailIdx + 1) % TRAIL.length];
  o.s.visible = true; o.s.position.copy(p); o.s.material.color.setHex(color); o.life = 1; o.s.material.opacity = 0.6; o.s.scale.setScalar(0.7);
}
function tokenMesh(kind) {
  const c = TOK_HEX[kind] ?? ACC; const g = new THREE.Group();
  if (kind === 'trx' || kind === 'usdt' || kind === 'dirty') {
    const coin = new THREE.Mesh(cyl(0.55, 0.55, 0.16, 24), std(c, c, 0.7, false)); coin.rotation.x = Math.PI / 2; g.add(coin);
    const rimC = new THREE.Mesh(tor(0.55, 0.05, 6, 24), std(0xffffff, c, 0.8)); g.add(rimC);
  } else if (kind === 'energy' || kind === 'order') {
    const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), std(GOLD, GOLD, 1.6)); b.scale.y = 1.5; g.add(b);
  } else if (kind === 'doc') {
    g.add(new THREE.Mesh(box(0.75, 0.95, 0.05), std(0xf2f0ff, 0x4fc3ff, 0.5)));
  } else if (kind === 'json') {
    g.add(new THREE.Mesh(box(0.65, 0.65, 0.65), std(ACC, ACC, 1)));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(box(0.75, 0.75, 0.75)), new THREE.LineBasicMaterial({ color: 0xffffff })));
  } else if (kind === 'query') {
    g.add(new THREE.Mesh(sph(0.32, 14), std(0x4fc3ff, 0x4fc3ff, 1.3)));
    const r = new THREE.Mesh(tor(0.55, 0.04, 6, 30), std(0xffffff, 0x4fc3ff, 1)); r.rotation.x = 1.2; g.add(r);
  } else if (kind === 'link') {
    const t1 = new THREE.Mesh(tor(0.32, 0.09, 6, 20), std(c, c, 1.2)); t1.position.x = -0.18; g.add(t1);
    const t2 = t1.clone(); t2.position.x = 0.18; t2.rotation.y = Math.PI / 2; g.add(t2);
  } else {
    g.add(new THREE.Mesh(sph(0.3, 12), std(c, c, 0.8))); const b = new THREE.Mesh(cyl(0.2, 0.38, 0.5, 10), std(c, c, 0.6)); b.position.y = -0.45; g.add(b);
  }
  const gl = glow(c, 2.6, 0.7); g.add(gl);
  return g;
}
function fly(I, a, b, kind, label, id) {
  const A = I.st[a], B = I.st[b];
  if (!A || !B) return Promise.resolve();
  const p0 = A.pos.clone(); p0.y = 2.4; const p1 = B.pos.clone(); p1.y = 2.4;
  const dist = p0.distanceTo(p1);
  const c = p0.clone().add(p1).multiplyScalar(0.5); c.y += 2 + dist * 0.28;
  const curve = new THREE.QuadraticBezierCurve3(p0, c, p1);
  const mesh = tokenMesh(kind); mesh.position.copy(p0); scene.add(mesh);
  const el = document.createElement('div'); el.className = 'lb tlb t-' + kind;
  el.innerHTML = `<div class="in"><i>${TOKEN_GLYPH[kind] || ''}</i>${label ? `<span>${esc(label)}</span>` : ''}</div>`;
  const L = addLabel(el, () => mesh.position.clone().add(V(0, 0.85, 0)), () => true);
  const k = [a, b].sort().join('|'); const E = I.edges.get(k); if (E) E.hot = 1;
  return new Promise((res) => {
    const chev = [];
    if (E && !REDUCED) for (let c = 0; c < 3; c++) {
      const ch = new THREE.Mesh(geo('chev', () => { const gg = new THREE.ConeGeometry(0.34, 0.75, 3); gg.rotateX(Math.PI / 2); return gg; }), new THREE.MeshBasicMaterial({ color: TOK_HEX[kind] ?? ACC, transparent: true, opacity: 0, depthWrite: false }));
      ch.scale.y = 0.45; scene.add(ch); chev.push(ch);
    }
    TOK.add({ mesh, L, curve, t0: performance.now(), dur: FLY_MS, color: TOK_HEX[kind] ?? ACC, kind, res, E, spin: Math.random() * 6, chev, fwd: E ? E.from === a : true });
  }).then(() => { if (id !== P.run) throw CANCEL; pulse(b); });
}
function clearTokens() { TOK.forEach((tk) => { tk.mesh.removeFromParent(); tk.chev.forEach((c) => c.removeFromParent()); removeLabel(tk.L); if (tk.E) tk.E.hot = 0; tk.res(); }); TOK.clear(); }
function updateTokens(now, dt) {
  TOK.forEach((tk) => {
    const k = Math.min(1, (now - tk.t0) / tk.dur);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    tk.curve.getPoint(e, tk.mesh.position);
    tk.spin += dt * 6; tk.mesh.rotation.y = tk.spin;
    const s = k < 0.12 ? k / 0.12 : k > 0.9 ? (1 - k) / 0.1 : 1; tk.mesh.scale.setScalar(0.4 + 0.6 * s);
    if (Math.random() < 0.7) spawnTrail(tk.mesh.position, tk.color);
    tk.chev.forEach((ch, c) => {
      const u = (((now - tk.t0) / 950) + c / 3) % 1; const tt = tk.fwd ? u : 1 - u;
      tk.E.curve.getPoint(tt, ch.position); ch.position.y = 0.3;
      tk.E.curve.getPoint(Math.min(1, Math.max(0, tt + (tk.fwd ? 0.03 : -0.03))), tmpC); tmpC.y = 0.3; ch.lookAt(tmpC);
      ch.material.opacity = Math.sin(u * Math.PI) * 0.95;
    });
    if (k >= 1) { tk.mesh.removeFromParent(); tk.chev.forEach((c) => c.removeFromParent()); removeLabel(tk.L); TOK.delete(tk); if (tk.E) tk.E.hot = 0.6; tk.res(); }
  });
  TRAIL.forEach((o) => { if (o.life > 0) { o.life -= dt * 1.8; o.s.material.opacity = Math.max(0, o.life * 0.55); o.s.scale.setScalar(0.25 + o.life * 0.5); if (o.life <= 0) o.s.visible = false; } });
}

/* ---------------- fireflies over the current island ---------------- */
const FF = (() => {
  const n = 26, base = new Float32Array(n * 3), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * (ISL_R - 1); base[i * 3] = Math.cos(a) * r; base[i * 3 + 1] = 1 + Math.random() * 4.5; base[i * 3 + 2] = Math.sin(a) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW_TEX, color: 0xffd27a, size: 0.55, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  pts.visible = false; scene.add(pts);
  return { pts, base, pos, n };
})();
function updateFireflies(t) {
  FF.pts.visible = mode === 'island' && !!P.I && !REDUCED;
  if (!FF.pts.visible) return;
  FF.pts.position.copy(P.I.P);
  for (let i = 0; i < FF.n; i++) {
    FF.pos[i * 3] = FF.base[i * 3] + Math.sin(t * 0.6 + i) * 0.8;
    FF.pos[i * 3 + 1] = FF.base[i * 3 + 1] + Math.sin(t * 1.1 + i * 2.3) * 0.5;
    FF.pos[i * 3 + 2] = FF.base[i * 3 + 2] + Math.cos(t * 0.5 + i * 1.7) * 0.8;
  }
  FF.pts.geometry.attributes.position.needsUpdate = true;
}

const tmpC = V();
/* ---------------- bridge sparks ---------------- */
const SPARKS = [];
if (!REDUCED) {
  const list = [...ISL.values()];
  for (let i = 0; i < 26; i++) { const s = glow(0xffffff, 1.1, 0.9); scene.add(s); SPARKS.push({ s, I: list[i % list.length], t: Math.random(), sp: 0.18 + Math.random() * 0.2 }); }
}
function updateSparks(dt) {
  const list = [...ISL.values()];
  SPARKS.forEach((k) => {
    k.t += dt * k.sp;
    if (k.t > 1) { k.t = 0; const pool = list.filter((I) => goal === 'all' || I.sc.cat === goal); k.I = pool[(Math.random() * pool.length) | 0] || list[0]; }
    const r = 3 + k.t * (RING - 3);
    k.s.position.set(k.I.u.x * r, 0.6 + Math.sin(k.t * Math.PI) * 1.2, k.I.u.z * r);
    k.s.material.color.setHex(k.I.color);
    k.s.material.opacity = Math.sin(k.t * Math.PI) * 0.9;
  });
}

/* ---------------- camera ---------------- */
const cam = { target: V(), az: Math.PI / 2, el: 0.9, dist: 260, ox: 0, oy: 0 };
const camD = { target: V(), az: Math.PI / 2, el: 0.9, dist: 160, ox: 0, oy: 0 };
let mapAz = Math.PI / 2, mapSpin = true;
const camUser = { az: 0, el: 0, zoom: 1 };      // what the viewer asked for
const camUserS = { az: 0, el: 0, zoom: 1 };     // smoothed
const clampU = () => { camUser.el = Math.max(-1, Math.min(1.1, camUser.el)); camUser.zoom = Math.max(0.4, Math.min(2.4, camUser.zoom)); };
function userTouched() { clampU(); if (mode === 'map') mapSpin = false; camCtlState(); }
function camReset() { camUser.az = 0; camUser.el = 0; camUser.zoom = 1; mapSpin = true; camCtlState(); }
const vp = $('#vp');
let VW = 1, VH = 1;

function freeRect() {
  if (isMob() || innerWidth <= 900) return { x: 0, y: 0, w: VW, h: VH };
  const g = vp.getBoundingClientRect();
  const top = $('#hudTop').getBoundingClientRect();
  const bottomY = Math.min($('#hudCtrl').getBoundingClientRect().top, $('#levels').getBoundingClientRect().top) - g.top;
  if (mode === 'map') {
    const x = top.right - g.left + 10;
    return x > VW * 0.55 ? { x: 0, y: top.bottom - g.top, w: VW, h: Math.max(200, bottomY - (top.bottom - g.top)) } : { x, y: 10, w: VW - x - 10, h: bottomY - 10 };
  }
  const pnl = $('#hudPanel').getBoundingClientRect();
  const y = top.bottom - g.top + 6;
  return { x: 10, y, w: pnl.left - g.left - 26, h: Math.max(200, bottomY - y) };
}
function fitDist(hw, hd, hh, el, rect) {
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const ty = tv * rect.h / VH, tx = tv * rect.w / VH;
  const d1 = hw / tx + hd * Math.cos(el) * 0.9;
  const d2 = (hd * Math.sin(el) + hh * Math.cos(el)) / ty + hd * Math.cos(el) * 0.5;
  return Math.max(d1, d2);
}
let RECT = { x: 0, y: 0, w: 1, h: 1 };
const WIDE = { target: V(), az: 0, el: 0.8, dist: 40 };
function applyIslandShot() {
  const I = P.I; if (!I) return;
  const sh = P.shot; const mob = isMob();
  camD.oy = VH / 2 - (RECT.y + RECT.h / 2);
  if (!sh || sh.type !== 'focus' || !sh.pts.length || REDUCED) {
    camD.target.copy(WIDE.target); camD.az = WIDE.az; camD.el = WIDE.el; camD.dist = WIDE.dist;
    if (finaleOn) { camD.dist = WIDE.fdist; camD.oy = WIDE.foy; }
    return;
  }
  let r0 = 1e9, r1 = -1e9, u0 = 1e9, u1 = -1e9;
  const take = (p) => { const dx = p.x - I.P.x, dz = p.z - I.P.z; const a = dx * I.r.x + dz * I.r.z, b = dx * I.u.x + dz * I.u.z; r0 = Math.min(r0, a); r1 = Math.max(r1, a); u0 = Math.min(u0, b); u1 = Math.max(u1, b); };
  sh.pts.forEach(take); take(CH.root.position);
  const cr = (r0 + r1) / 2, cu = (u0 + u1) / 2;
  camD.target.copy(I.P).addScaledVector(I.r, cr).addScaledVector(I.u, cu + 1.1); camD.target.y = 1.6;
  camD.el = THREE.MathUtils.degToRad(mob ? 55 : 27);
  camD.az = I.a + Math.max(-1, Math.min(1, cr / 9)) * 0.34;
  camD.dist = Math.max(mob ? 19 : 14, fitDist((r1 - r0) / 2 + 4.4, (u1 - u0) / 2 + 4.4, 4.5, camD.el, RECT));
}
function setCamGoal(snap = false) {
  const rect = freeRect(); RECT = rect;
  camD.ox = VW / 2 - (rect.x + rect.w / 2); camD.oy = VH / 2 - (rect.y + rect.h / 2);
  if (mode === 'map') {
    camD.target.set(0, 0, 0); camD.el = THREE.MathUtils.degToRad(isMob() ? 58 : 50);
    camD.dist = fitDist(RING + ISL_R + 3, RING + ISL_R + 3, 8, camD.el, rect) * 0.98;
  } else if (mode === 'island' && P.I) {
    const I = P.I; const mob = isMob();
    WIDE.target.copy(I.P).addScaledVector(I.u, mob ? 0.6 : 0.9);
    WIDE.az = I.a; WIDE.el = THREE.MathUtils.degToRad(mob ? 56 : 42);
    WIDE.dist = fitDist(mob ? 10 : 14.2, mob ? 12.8 : 12, 3.5, WIDE.el, rect);
    const fh = (finaleEl.offsetHeight || (mob ? 170 : 150)) + 16;
    const r2 = { ...rect, h: Math.max(220, rect.h - fh * 0.55) };
    WIDE.fdist = Math.min(WIDE.dist * 1.18, fitDist(mob ? 10 : 14.2, mob ? 12.8 : 12, 3.5, WIDE.el, r2)); WIDE.foy = VH / 2 - (r2.y + r2.h / 2);
    placeFinale();
    applyIslandShot();
  }
  if (snap) Object.assign(cam, { az: camD.az, el: camD.el, dist: camD.dist, ox: camD.ox, oy: camD.oy }), cam.target.copy(camD.target);
}
function updateCamera(dt) {
  if (mode === 'map') { if (!REDUCED && !dragging && mapSpin) mapAz += dt * 0.035; camD.az = mapAz; }
  if (mode === 'explore') { camD.target.copy(CH.root.position); camD.target.y = 1.4; camD.el = THREE.MathUtils.degToRad(isMob() ? 52 : 46); camD.dist = isMob() ? 40 : 38; }
  if (mode === 'travel') {
    camD.target.copy(CH.root.position); camD.el = THREE.MathUtils.degToRad(48); camD.dist = isMob() ? 58 : 50;
    if (P.I) camD.az = P.I.a;
  }
  if (mode === 'island') applyIslandShot();
  const k = REDUCED ? 1 : 1 - Math.exp(-dt * (mode === 'travel' ? 2.4 : mode === 'island' ? 2.1 : mode === 'explore' ? 4 : 2.8));
  cam.target.lerp(camD.target, k);
  let da = camD.az - cam.az; da = Math.atan2(Math.sin(da), Math.cos(da)); cam.az += da * k;
  cam.el += (camD.el - cam.el) * k; cam.dist += (camD.dist - cam.dist) * k;
  cam.ox += (camD.ox - cam.ox) * k; cam.oy += (camD.oy - cam.oy) * k;
  const ku = REDUCED ? 1 : 1 - Math.exp(-dt * 10);
  camUserS.az += (camUser.az - camUserS.az) * ku; camUserS.el += (camUser.el - camUserS.el) * ku; camUserS.zoom += (camUser.zoom - camUserS.zoom) * ku;
  const az = cam.az + camUserS.az, el = Math.max(0.16, Math.min(1.48, cam.el + camUserS.el)), dist = cam.dist * camUserS.zoom;
  const ce = Math.cos(el);
  camera.position.set(cam.target.x + Math.cos(az) * ce * dist, cam.target.y + Math.sin(el) * dist, cam.target.z + Math.sin(az) * ce * dist);
  camera.lookAt(cam.target);
  camera.setViewOffset(VW, VH, cam.ox, cam.oy, VW, VH);
}

function resize() {
  VW = vp.clientWidth || 1; VH = vp.clientHeight || 1;
  renderer.setSize(VW, VH, false);
  camera.aspect = VW / VH; camera.updateProjectionMatrix();
  setCamGoal();
}

/* ---------------- labels projection ---------------- */
const tmpV = V();
function updateLabels() {
  LBL.forEach((L) => {
    if (!L.show()) { if (L.el.style.display !== 'none') L.el.style.display = 'none'; return; }
    const wp = L.pos();
    tmpV.copy(wp).project(camera);
    if (tmpV.z > 1 || tmpV.z < -1) { L.el.style.display = 'none'; return; }
    L.el.style.display = '';
    let sc = '';
    if (L.scale) { const d = camera.position.distanceTo(wp); const mob = isMob(); const bub = L.scale === 'bub'; sc = ` scale(${Math.min(mob ? (bub ? 0.95 : 1.2) : (bub ? 1.35 : 1.7), Math.max(0.8, (mob ? 27 : 33) / d)).toFixed(3)})`; }
    L.el.style.transform = `translate3d(${((tmpV.x + 1) / 2 * VW).toFixed(1)}px,${((1 - tmpV.y) / 2 * VH).toFixed(1)}px,0)${sc}`;
  });
}

/* island labels for the map */
const ILB = new Map();
function buildIslandLabels() {
  ILB.forEach((L) => removeLabel(L)); ILB.clear();
  ISL.forEach((I) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'lb ilb'; el.style.setProperty('--cc', CATS[I.sc.cat].color);
    el.dataset.id = I.sc.id;
    el.innerHTML = `<span class="in"><span class="n">${I.i + 1}</span><span class="t"><b>${esc(T(I.sc.short))}</b><small>${esc(T(I.sc.tag))}</small></span></span>`;
    const p = I.P.clone().add(V(0, 4.5, 0));
    ILB.set(I.sc.id, addLabel(el, () => p, () => mode !== 'island' || P.I !== I));
  });
  const hub = document.createElement('div'); hub.className = 'lb hlb'; hub.innerHTML = '<div class="in">GasFree4you</div>';
  if (ILB.hub) removeLabel(ILB.hub);
  ILB.hub = addLabel(hub, () => V(0, 11.5, 0), () => mode === 'map');
}
labelsEl.addEventListener('click', (e) => {
  const b = e.target.closest('.ilb'); if (b) { go(b.dataset.id); return; }
  const mk = e.target.closest('.mk'); if (mk && mode === 'island') { P.playing = false; goTo(Number(mk.dataset.step)); }
});
let MK = []; let mkKey = '';
function firstMove(step) { for (const f of step.fx) { if (f[0] === 'move') return f; if (f[0] === 'par') return f[1][0]; } return null; }
function ensureMarkers() {
  const I = P.I; if (!I) return;
  const key = I.content.uuid + '|' + P.steps.length + '|' + getLang() + '|' + P.sc.id;
  if (key === mkKey) return; mkKey = key;
  MK.forEach((L) => removeLabel(L)); MK = [];
  const used = new Map(); const TS = [0.5, 0.3, 0.7, 0.18, 0.82];
  P.steps.forEach((step, i) => {
    const m = firstMove(step); let p;
    if (m) {
      const k = [m[1], m[2]].sort().join('|'); const E = I.edges.get(k); const n = used.get(k) || 0; used.set(k, n + 1);
      p = E ? E.curve.getPoint(TS[n % TS.length]) : I.st[m[1]].pos.clone();
    } else { const a = actorOf(step); p = I.st[a].pos.clone().addScaledVector(I.r, -2.6); }
    p.y = 0.6;
    const el = document.createElement('button'); el.type = 'button'; el.className = 'lb mk'; el.dataset.step = i;
    el.setAttribute('aria-label', `${U('ctrl.step')} ${i + 1}`);
    el.innerHTML = `<span class="in">${i + 1}</span>`;
    const L = addLabel(el, () => p, () => mode === 'island' && P.I === I && (P.finished || i < P.i || (i === P.i && P.stepDone)), true);
    MK.push(L);
  });
}

/* bubble over the guide */
const bubbleEl = document.createElement('div'); bubbleEl.className = 'lb bub'; bubbleEl.innerHTML = '<div class="in"></div>';
let bubbleText = '';
addLabel(bubbleEl, () => CH.root.position.clone().add(V(0, 4.4, 0)), () => !!bubbleText, 'bub');
function bubble(t, d = '') { bubbleText = t || ''; bubbleEl.firstChild.innerHTML = `<b>${esc(bubbleText)}</b>${d ? `<span>${esc(d)}</span>` : ''}`; bubbleEl.classList.remove('pop'); void bubbleEl.offsetWidth; bubbleEl.classList.add('pop'); }

/* ---------------- station effects ---------------- */
const STATE_HEX = { on: null, ok: MINT, stop: RED };
function setState(I, id, st) {
  const s = I.st[id]; if (!s) return;
  const col = st ? (STATE_HEX[st] ?? I.color) : 0x3a3a6e;
  s.ringMat.color.setHex(col); s.ringMat.emissive.setHex(col); s.ringMat.emissiveIntensity = st ? 1.4 : 0.5;
  s.gg.material.color.setHex(col); s.gg.material.opacity = st ? (st === 'on' ? 0.35 : 0.5) : 0;
  s.el.classList.remove('on', 'ok', 'stop'); if (st) s.el.classList.add(st);
}
function popup(I, id, text, tone) {
  const s = I.st[id]; if (!s || !text) return;
  const el = document.createElement('div'); el.className = 'lb fxpop' + (tone ? ' ' + tone : ''); el.innerHTML = `<div class="in">${esc(text)}</div>`;
  const p = s.pos.clone().add(V(0, 4.2, 0));
  const L = addLabel(el, () => p, () => mode === 'island' && P.I === I, true);
  setTimeout(() => removeLabel(L), 1900);
}
function setBadge(I, id, text, tone, animate = false) {
  if (animate && !REDUCED) popup(I, id, text, tone);
  const b = I.st[id]?.el.querySelector('.nbadge'); if (!b) return;
  b.className = 'nbadge'; void b.offsetWidth; b.textContent = text; b.className = 'nbadge show' + (tone ? ' ' + tone : '');
}
function setMeter(I, id, v, instant) {
  const m = I.st[id]?.el.querySelector('.meter i'); if (!m) return;
  if (instant) { m.style.transition = 'none'; m.style.width = v + '%'; void m.offsetWidth; m.style.transition = ''; } else m.style.width = v + '%';
}
function pulse(id) { const s = P.I?.st[id]; if (s) s.pulseT = clockT; }
function resetIsland(I) {
  Object.keys(I.st).forEach((id) => { setState(I, id, ''); const b = I.st[id].el.querySelector('.nbadge'); b.className = 'nbadge'; b.textContent = ''; setMeter(I, id, 0, true); });
  I.edges.forEach((E) => { E.hot = 0; });
}
function updateStations(dt, t) {
  ISL.forEach((I) => {
    Object.values(I.st).forEach((s) => {
      const u = s.m.userData;
      if (u.spin) u.spin.rotation.y += dt * 1.4;
      if (u.spin2) u.spin2.rotation.z += dt * 0.8;
      if (u.flicker) u.flicker.scale.set(1 + Math.sin(t * 13) * 0.06, 1 + Math.sin(t * 9) * 0.1, 1);
      if (u.sway) u.sway.rotation.y = Math.sin(t * 2.4) * 0.25;
      let sc = 1;
      if (s.pulseT >= 0) { const k = (t - s.pulseT) / 0.6; if (k > 1) s.pulseT = -1; else sc = 1 + Math.sin(k * Math.PI) * 0.18; }
      s.m.scale.setScalar((s.kind === 'core' ? 1.15 : 1) * sc);
    });
    if (I === P.I) Object.entries(I.st).forEach(([id, s]) => {
      const on = mode === 'island' && P.focus && P.focus.has(id);
      s.beam.material.opacity += ((on ? 0.13 + Math.sin(t * 3) * 0.03 : 0) - s.beam.material.opacity) * Math.min(1, dt * 5);
      s.el.classList.toggle('dim', !!(P.focus && !on));
    });
    I.edges.forEach((E) => { const target = E.hot ? 0.95 : 0.22; E.mat.opacity += (target - E.mat.opacity) * Math.min(1, dt * 4); if (E.hot && E.hot < 1) E.hot = Math.max(0, E.hot - dt * 0.8); });
    const dim = goal !== 'all' && I.sc.cat !== goal;
    I.base.rimMat.emissiveIntensity = (hover === I.sc.id ? 2.6 : dim ? 0.25 : 1.2) + Math.sin(t * 2 + I.i) * 0.15;
  });
}

/* ================= scenario playback ================= */
const CANCEL = Symbol('cancel');
const P = { sc: null, I: null, sel: {}, vars: {}, steps: [], i: 0, playing: false, finished: false, stepDone: false, run: 0, shot: null, focus: null };
const holdFor = (step) => Math.min(4600, Math.max(2300, 1300 + 30 * S(step.d).length));
const S = (x) => fill(T(x), P.vars);
let mode = 'map';
let goal = 'all';
let hover = null;

function sleep(ms, id) { return new Promise((res, rej) => setTimeout(() => (id === P.run ? res() : rej(CANCEL)), ms)); }

function shotFor(step) {
  const ids = new Set();
  const walk = (f) => { if (f[0] === 'move') { ids.add(f[1]); ids.add(f[2]); } else if (f[0] === 'par') f[1].forEach(walk); else if (['badge', 'state', 'pulse', 'meter'].includes(f[0])) ids.add(f[1]); };
  step.fx.forEach(walk);
  const a = actorOf(step); if (a) ids.add(a);
  return { type: 'focus', ids, pts: [...ids].map((id) => P.I.st[id]?.pos).filter(Boolean) };
}
function actorOf(step) {
  for (const f of step.fx) {
    if (f[0] === 'move') return f[1];
    if (f[0] === 'par') return f[1][0][1];
    if (['badge', 'state', 'pulse', 'meter'].includes(f[0])) return f[1];
  }
  return null;
}
async function walkToActor(step, animate, id) {
  const a = actorOf(step); const s = a && P.I.st[a]; if (!s) return;
  if (!animate) { charTeleport(s.spot); charFace(P.I.u); return; }
  const far = CH.root.position.distanceTo(s.spot);
  if (far > 0.3) await charWalk([CH.root.position.clone(), s.spot], WALK_SLOW);
  if (id !== P.run) throw CANCEL;
  const look = s.pos.clone().sub(CH.root.position); look.y = 0;
  charFace(look.lengthSq() > 0.01 ? look.lerp(P.I.u, 0.4) : P.I.u);
}

async function runFx(f, animate, id) {
  const I = P.I; const op = f[0];
  if (op === 'par') { if (animate) await Promise.all(f[1].map((g) => runFx(g, true, id))); return; }
  if (op === 'move') { if (animate) await fly(I, f[1], f[2], S(f[3]), S(f[4] ?? ''), id); return; }
  if (op === 'wait') { if (animate) await sleep(f[1], id); return; }
  if (op === 'pulse') { if (animate) pulse(f[1]); return; }
  if (op === 'badge') { setBadge(I, f[1], S(f[2]), S(f[3] ?? ''), animate); return; }
  if (op === 'state') { setState(I, f[1], S(f[2])); return; }
  if (op === 'meter') { setMeter(I, f[1], f[2], !animate); }
}

async function goTo(i, animate = true) {
  if (!P.I || mode !== 'island') return;
  const id = ++P.run;
  P.i = Math.max(0, Math.min(i, P.steps.length - 1));
  P.finished = false; P.stepDone = false;
  clearTokens(); resetIsland(P.I);
  for (let j = 0; j < P.i; j++) P.steps[j].fx.forEach((f) => runFx(f, false, id));
  ensureMarkers(); showFinale(false);
  P.shot = shotFor(P.steps[P.i]); P.focus = P.shot.ids;
  updateCtrl();
  bubble('');
  try {
    const anim = animate && !REDUCED;
    await walkToActor(P.steps[P.i], anim, id);
    for (const f of P.steps[P.i].fx) await runFx(f, anim, id);
    if (id !== P.run) return;
    P.stepDone = true;
    if (P.i === P.steps.length - 1) { await sleep(anim ? 500 : 0, id); finish(); return; }
    updateCtrl();
    if (P.playing) { const h = holdFor(P.steps[P.i]); holdBar(h); await sleep(h, id); if (P.playing) goTo(P.i + 1); }
  } catch (e) { if (e !== CANCEL) throw e; }
}
function finish() {
  P.finished = true; P.playing = false; P.stepDone = true; P.shot = { type: 'wide' }; P.focus = null;
  ensureMarkers(); updateCtrl(); bubble(Ug('bubble.done')); showFinale(true);
  if (P.sc && !prog.w.includes(P.sc.id)) { prog.w.push(P.sc.id); saveProg(); renderLevels(); if (prog.w.length >= SC.length) secretFound('all'); }
  charFace(P.I.u); charJump();
}
function showFinal() {
  const id = ++P.run; clearTokens(); resetIsland(P.I);
  P.steps.forEach((s) => s.fx.forEach((f) => runFx(f, false, id)));
  P.i = P.steps.length - 1;
  const a = actorOf(P.steps[P.i]); if (a && P.I.st[a]) { charTeleport(P.I.st[a].spot); charFace(P.I.u); }
  finish();
}
function restart(autoplay) {
  P.playing = autoplay;
  if (REDUCED && !autoplay) { showFinal(); return; }
  goTo(0, true);
}
function holdBar(ms) {
  const b = $('#hold'); if (!b) return;
  b.style.transition = 'none'; b.style.width = '0%'; void b.offsetWidth;
  if (ms) { b.style.transition = `width ${ms}ms linear`; b.style.width = '100%'; }
}
const finaleEl = document.createElement('div'); finaleEl.className = 'finale'; finaleEl.hidden = true; vp.appendChild(finaleEl);
let finaleOn = false;
function placeFinale() {
  if (!finaleOn) return;
  finaleEl.style.left = (RECT.x + RECT.w / 2) + 'px'; finaleEl.style.top = (RECT.y + RECT.h - 10) + 'px';
}
function showFinale(on) {
  finaleOn = !!on && mode === 'island' && !!P.sc;
  finaleEl.hidden = !finaleOn;
  if (!finaleOn) return;
  const r = P.sc.result; const cells = typeof r.cells === 'function' ? r.cells(P.sel) : r.cells;
  const ext = /^https?:/.test(P.sc.cta.href) ? 'target="_blank" rel="noopener"' : '';
  finaleEl.innerHTML = `<button type="button" class="fx-x" aria-label="×">×</button><div class="fh"><span class="fok">✓</span>${U('res.title')} · ${esc(T(P.sc.short))}</div>
    <div class="fcells">${cells.map(([k, v, tone]) => `<div class="fcell ${fill(tone || '', P.vars).replace('ok', 'good')}"><small>${S(k)}</small><b>${S(v)}</b></div>`).join('')}</div>
    <div class="fbtns"><a class="button primary small" href="${P.sc.cta.href}" ${ext}>${T(P.sc.cta.label)} →</a><button type="button" class="button small fx-replay">${U('ctrl.replay')}</button></div>`;
  placeFinale();
}
finaleEl.addEventListener('click', (e) => {
  if (e.target.closest('.fx-x')) { showFinale(false); return; }
  if (e.target.closest('.fx-replay')) restart(true);
});
function stepNext() { if (P.i >= P.steps.length - 1) showFinal(); else goTo(P.i + 1); }
function togglePlay() {
  if (mode !== 'island') return;
  if (P.finished) { restart(true); return; }
  P.playing = !P.playing; updateCtrl();
  if (P.playing && P.stepDone) goTo(P.i + 1);
}

/* ================= HUD ================= */
const hudTop = $('#hudTop'), hudPanel = $('#hudPanel'), hudCtrl = $('#hudCtrl'), levelsEl = $('#levels'), below = $('#below');
const ICON_MAP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>';
const IC_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';
const IC_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
const IC_REPLAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
const IC_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>';
const IC_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const numOf = (sc) => String(SC.indexOf(sc) + 1).padStart(2, '0');
const isFree = (s) => /бесплатно|free/i.test(s);

function renderLevels() {
  levelsEl.innerHTML = `<button type="button" class="lv lv-map" data-go="" aria-label="${esc(Ug('lv.map'))}" title="${esc(Ug('lv.map'))}" ${mode === 'map' ? 'aria-current="true"' : ''}>${ICON_MAP}</button>`
    + `<button type="button" class="lv lv-ex" data-go="explore" aria-label="${esc(Ug('ex.lv'))}" title="${esc(Ug('ex.lv'))}" ${mode === 'explore' ? 'aria-current="true"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4M15.5 11.5h.01M18 13.5h.01"/></svg><span class="cnt">${prog.c.length}/${CRYS_TOTAL}</span></button>`
    + SC.map((sc, i) => `<button type="button" class="lv${prog.w.includes(sc.id) ? ' seen' : ''}" data-go="${sc.id}" style="--cc:${CATS[sc.cat].color}" title="${esc(T(sc.title))}" aria-label="${esc(T(sc.title))}" ${P.sc === sc && (mode === 'island' || mode === 'travel') ? 'aria-current="true"' : ''}>${svg(sc.icon)}<span>${i + 1}</span></button>`).join('');
}

function renderMapHUD() {
  document.title = U('meta.title');
  game.dataset.mode = 'map';
  game.style.removeProperty('--cc');
  hudTop.innerHTML = `<div class="eyebrow"><span class="dot"></span>${Ug('map.eyebrow')}</div>
    <h1>${Ug('map.title')}</h1><p class="lead">${Ug('map.lead')}</p>
    <div class="goals" role="group"><button type="button" class="chip" data-goal="all" aria-pressed="${goal === 'all'}">${U('goals.all')}</button>${Object.entries(CATS).map(([k, c]) => `<button type="button" class="chip" data-goal="${k}" style="--cc:${c.color}" aria-pressed="${goal === k}"><span class="pip"></span>${T(c.goal)}</button>`).join('')}</div>`;
  hudPanel.hidden = true;
  hudCtrl.innerHTML = `<div class="ctrl map-ctrl"><span class="hint">${Ug('map.hint')}</span><span class="map-btns"><button type="button" class="button small ex-btn" data-go="explore">${Ug('ex.btn')}</button><button type="button" class="button primary small" data-go="${SC[0].id}">${Ug('map.start')}</button></span></div>`;
  below.innerHTML = Object.entries(CATS).map(([k, c]) => {
    const items = SC.filter((s) => s.cat === k);
    return `<section class="cat" style="--cc:${c.color}"><div class="cat-h"><span class="pip"></span><h2>${T(c.name)}</h2><small>${items.length}</small></div>
      <div class="cards">${items.map((s) => `<a class="card${goal !== 'all' && goal !== s.cat ? ' dim' : ''}" href="#${s.id}" style="--cc:${c.color}">
        <div class="card-top"><span class="card-ic">${svg(s.icon)}</span><span class="card-n">${numOf(s)}</span></div>
        <h3>${T(s.title)}</h3><p>${T(s.tag)}</p>
        <div class="card-foot"><span class="price${isFree(T(s.meta.price)) ? ' free' : ''}">${T(s.meta.price)}</span><span class="go">${U('cards.go')}</span></div></a>`).join('')}</div></section>`;
  }).join('') + `<p class="to2d"><a href="/scenarios-2d.html">${Ug('to2d')} →</a></p>`;
  below.className = 'wrap below cats';
  renderLevels();
}

function renderScenarioHUD() {
  const sc = P.sc; const cat = CATS[sc.cat];
  document.title = `${T(sc.title)} — GasFree4you`;
  game.dataset.mode = 'island';
  game.style.setProperty('--cc', cat.color);
  const price = T(sc.meta.price);
  hudTop.innerHTML = `<a class="hud-back" href="#">${Ug('hud.back')}</a>
    <div class="s-kicker"><span>${T(cat.name)}</span><span class="pos">${numOf(sc)} / ${SC.length}</span></div>
    <h1>${T(sc.title)}</h1><p class="s-tag">${T(sc.tag)}</p>
    <div class="meta"><span class="${isFree(price) ? 'free' : ''}"><b>${U('meta.price')}</b>${price}</span><span><b>${U('meta.where')}</b>${T(sc.meta.where)}</span></div>
    ${sc.opts ? `<div class="opts">${sc.opts.map((o) => `<div class="opt"><span class="opt-l">${T(o.label)}</span><div class="seg" role="group" aria-label="${esc(T(o.label))}">${o.options.map((op) => `<button type="button" data-opt="${o.key}" data-val="${op.id}" aria-pressed="${P.sel[o.key] === op.id}">${T(op.label)}</button>`).join('')}</div></div>`).join('')}</div>` : ''}`;
  hudPanel.hidden = false;
  hudPanel.innerHTML = '<ol class="steps" id="steps"></ol><div class="result" id="result"></div>';
  hudCtrl.innerHTML = `<div class="hold"><i id="hold"></i></div><div class="ctrl"><div class="ctrl-cap"><span class="cnum" id="cnum"></span><div class="ctxt"><b class="ctit" id="ctit"></b><span class="cdet" id="cdet"></span></div></div>
    <div class="ctrl-btns"><button type="button" class="ib" id="bPrev" aria-label="${U('ctrl.prev')}">${IC_PREV}</button><button type="button" class="ib play" id="bPlay"></button><button type="button" class="ib" id="bNext" aria-label="${U('ctrl.next')}">${IC_NEXT}</button><button type="button" class="ib" id="bReplay" aria-label="${U('ctrl.replay')}">${IC_REPLAY}</button></div></div>
    <div class="progress"><i id="prog"></i></div>`;
  const idx = SC.indexOf(sc); const prev = SC[idx - 1], next = SC[idx + 1];
  below.className = 'wrap below';
  below.innerHTML = `${sc.extra ? `<div class="extra">${EXTRAS[sc.extra]()}</div>` : ''}
    <nav class="pager" aria-label="Scenarios">
      <a class="prev${prev ? '' : ' hide'}" href="#${prev ? prev.id : ''}"><small>${U('pager.prev')}</small><b>${prev ? T(prev.title) : ''}</b></a>
      <a class="next${next ? '' : ' hide'}" href="#${next ? next.id : ''}"><small>${U('pager.next')}</small><b>${next ? T(next.title) : ''}</b></a>
    </nav><p class="to2d"><a href="/scenarios-2d.html#${sc.id}">${Ug('to2d')} →</a></p>`;
  renderSteps(); renderResult(); renderLevels(); updateCtrl();
}
function renderSteps() {
  $('#steps').innerHTML = P.steps.map((s, i) => `<li data-i="${i}"><button type="button"><span class="sn">${i + 1}</span><span class="st">${S(s.t)}</span><span class="sd">${S(s.d)}</span></button></li>`).join('');
}
function renderResult() {
  const r = P.sc.result; const cells = typeof r.cells === 'function' ? r.cells(P.sel) : r.cells;
  const ext = /^https?:/.test(P.sc.cta.href) ? 'target="_blank" rel="noopener"' : '';
  const more = P.sc.more ? `<a class="button small" style="width:100%;margin-top:8px" href="${P.sc.more.href}">${T(P.sc.more.label)}</a>` : '';
  $('#result').innerHTML = `<h4>${U('res.title')}</h4><div class="cells">${cells.map(([k, v, tone]) => `<div class="cell ${fill(tone || '', P.vars).replace('ok', 'good')}"><small>${S(k)}</small><b>${S(v)}</b></div>`).join('')}</div>
    <p class="res-note">${S(r.note)}</p><a class="button primary" href="${P.sc.cta.href}" ${ext}>${T(P.sc.cta.label)} →</a>${more}`;
}
function updateCtrl() {
  if (!$('#bPlay')) return;
  const n = P.steps.length; const trav = mode === 'travel';
  $$('#steps li').forEach((li, j) => { li.classList.toggle('done', !trav && (j < P.i || P.finished)); li.classList.toggle('active', !trav && j === P.i && !P.finished); });
  const shown = Math.min(P.i, n - 1);
  $('#cnum').textContent = trav ? '…' : P.finished ? '✓' : `${U('ctrl.step')} ${shown + 1} ${U('ctrl.of')} ${n}`;
  $('#ctit').textContent = trav ? Ug('travel') : P.finished ? T(P.sc.title) : S(P.steps[shown].t);
  $('#cdet').textContent = trav ? '' : P.finished ? S(P.sc.result.note) : S(P.steps[shown].d);
  if (!P.playing || P.finished || !P.stepDone) holdBar(0);
  MK.forEach((L, j) => L.el.classList.toggle('cur', j === P.i && !P.finished));
  $('#prog').style.width = (trav ? 0 : P.finished ? 100 : ((shown + (P.stepDone ? 1 : 0.5)) / n) * 100) + '%';
  $('#result').classList.toggle('lit', P.finished);
  const play = $('#bPlay');
  if (P.finished) { play.innerHTML = IC_REPLAY; play.setAttribute('aria-label', U('ctrl.replay')); }
  else if (P.playing) { play.innerHTML = IC_PAUSE; play.setAttribute('aria-label', U('ctrl.pause')); }
  else { play.innerHTML = IC_PLAY; play.setAttribute('aria-label', U('ctrl.play')); }
  ['bPrev', 'bNext', 'bPlay', 'bReplay'].forEach((b) => { $('#' + b).disabled = trav; });
  if (!trav) { $('#bPrev').disabled = P.i === 0 && !P.finished; $('#bNext').disabled = P.finished; }
  $('#bReplay').hidden = P.finished;
}

/* ================= routing ================= */
const game = $('#game');
let routeSeq = 0;

function go(id) { const h = id ? '#' + id : ''; if (location.hash === h || (!id && !location.hash)) route(); else location.hash = h; }

async function route(initial = false) {
  const seq = ++routeSeq;
  const id = decodeURIComponent(location.hash.slice(1));
  const sc = SC.find((s) => s.id === id);
  P.run++; P.playing = false; clearTokens(); showFinale(false); P.focus = null;
  if (!initial) camReset();
  const to2d = $('#to2d'); if (to2d) to2d.href = '/scenarios-2d.html' + location.hash;
  if (id === 'explore') {
    if (P.I) resetIsland(P.I);
    mode = 'explore'; P.sc = null; P.I = null;
    if (initial) { charTeleport(V(0, 0, HUB_WALK)); }
    renderExploreHUD();
    bubble(Ug('ex.bubble')); setTimeout(() => { if (mode === 'explore' && bubbleText === Ug('ex.bubble')) bubble(''); }, 3500);
    requestAnimationFrame(() => setCamGoal(initial));
    if (!initial) scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (!sc) {
    if (P.I) resetIsland(P.I);
    mode = 'map'; P.sc = null; P.I = null;
    renderMapHUD();
    if (initial) { charTeleport(V(0, 0, HUB_WALK)); charFace(V(0, 0, 1)); }
    bubble(Ug('bubble.map'));
    requestAnimationFrame(() => setCamGoal(false));
    if (!initial) scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const I = ISL.get(sc.id);
  if (P.I && P.I !== I) resetIsland(P.I);
  P.sc = sc; P.I = I; P.sel = I.sel; P.vars = islandVars(I); P.steps = islandSteps(I);
  P.i = 0; P.finished = false; P.stepDone = false; P.shot = { type: 'wide' };
  resetIsland(I);
  const z = zoneOf(CH.root.position);
  const here = z.type === 'island' && z.I === I;
  if (initial || here || REDUCED) {
    mode = 'island';
    renderScenarioHUD();
    if (initial || REDUCED) { charTeleport(arriveOf(I)); charFace(I.u); }
    requestAnimationFrame(() => { setCamGoal(initial); });
  } else {
    mode = 'travel';
    renderScenarioHUD();
    bubble(fill(Ug('bubble.go'), { t: T(sc.short) }));
    const ok = await charWalk(planPath(I), WALK_FAST);
    if (!ok || seq !== routeSeq) return;
    mode = 'island';
    updateCtrl(); renderLevels();
    charFace(I.u); charWave();
    requestAnimationFrame(() => setCamGoal(false));
    await new Promise((r) => setTimeout(r, 450));
    if (seq !== routeSeq) return;
  }
  if (!initial) scrollTo({ top: 0, behavior: 'smooth' });
  restart(!REDUCED);
}

/* ================= free walk: crystals and secrets ================= */
const SAVE_KEY = 'gf4u-world-v1';
/* Bonus shown when every crystal is found. Leave null for no bonus, or e.g.
   { code: 'WORLD10', text: ['Скидка 10% на первый заказ', '10% off your first order'] } */
const REWARD = null;
const prog = (() => { try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); return { c: j.c || [], s: j.s || [], w: j.w || [], v: j.v || [] }; } catch (e) { return { c: [], s: [], w: [], v: [] }; } })();
function saveProg() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(prog)); } catch (e) {} }

const FACTS = {
  'portal-energy': ['Перевод на кошелёк без USDT требует около 131 000 энергии — примерно вдвое больше, чем на кошелёк, где USDT уже есть.', 'A transfer to a wallet without USDT needs about 131,000 Energy — roughly twice as much as to a wallet that already holds USDT.'],
  'service-wallet': ['Энергия от сервисного кошелька приходит на тот адрес, с которого пришли TRX. Поэтому отправлять нужно со своего кошелька, а не с биржи.', 'Energy from the service wallet goes to the address the TRX came from — so send from your own wallet, not from an exchange.'],
  'auto-energy': ['Auto Energy пополняет энергию сразу после перевода. TRX на кошельке нужен только на bandwidth.', 'Auto Energy refills right after each transfer. You only need TRX on the wallet for bandwidth.'],
  'calculator': ['Без энергии сеть TRON сжигает 6.4–13 TRX за один перевод USDT.', 'Without Energy, TRON burns 6.4–13 TRX on every USDT transfer.'],
  'sanctions': ['Базовая проверка на санкции бесплатна: адрес сверяется со списками США (OFAC), ЕС и Израиля.', 'The basic sanctions check is free: the address is matched against US (OFAC), EU and Israeli lists.'],
  'aml': ['AML-отчёт показывает, откуда пришли деньги и куда уходили — например, через миксер.', 'An AML report shows where money came from and where it went — for example, through a mixer.'],
  'transfer-api': ['Если получатель под санкциями, API отвечает STOP: ничего не делегируется и не списывается.', 'If the recipient is sanctioned, the API answers STOP: nothing is delegated or charged.'],
  'webhooks': ['Вебхук приходит только после подтверждения перевода в сети — без ложных срабатываний.', 'A webhook arrives only after the transfer is confirmed on-chain — no false alarms.'],
  'statements': ['В PDF-выписке видны контрагент и назначение платежа — как в банковской выписке.', 'A PDF statement shows the counterparty and payment purpose — just like a bank statement.'],
  'sub-rental': ['На своём сервисном кошельке цену задаёте вы, а разница с себестоимостью остаётся у вас.', 'On your own service wallet you set the price, and the margin over the cost stays with you.'],
  'referral': ['Пользователь, пришедший по вашей ссылке, закрепляется за вами — до 8% с его заказов энергии.', 'A user who signs up with your link stays linked to you — up to 8% of their Energy orders.'],
  hub: ['Энергия — ресурс сети TRON. Её можно арендовать, чтобы не сжигать TRX на комиссии.', 'Energy is a TRON network resource. Renting it means you do not burn TRX on fees.'],
};
const SECRETS = {
  core: { name: ['Сердце мира', 'Heart of the world'], hint: ['Главный кристалл любит внимание.', 'The big crystal loves attention.'], text: ['Вы раскрутили главный кристалл GasFree4you!', 'You spun up the GasFree4you core!'] },
  konami: { name: ['Код из 80-х', 'Code from the 80s'], hint: ['↑ ↑ ↓ ↓ … классика игр.', '↑ ↑ ↓ ↓ … a gaming classic.'], text: ['Режим вечеринки включён!', 'Party mode on!'] },
  all: { name: ['Знаток сервиса', 'Service expert'], hint: ['Досмотрите все 11 сценариев до конца.', 'Watch all 11 scenarios to the end.'], text: ['Вы посмотрели все сценарии GasFree4you.', 'You watched every GasFree4you scenario.'] },
  sleep: { name: ['Тихий час', 'Nap time'], hint: ['Иногда гиду нужно просто постоять без дела. Долго.', 'Sometimes the guide just needs to stand still. For a while.'], text: ['Гид задремал. Не будите… хотя ладно, будите.', 'The guide dozed off. Don’t wake him… well, okay, do.'] },
  jumper: { name: ['Кенгуру', 'Kangaroo'], hint: ['Прыжок — это весело. А если много раз подряд?', 'Jumping is fun. What about many in a row?'], text: ['10 прыжков подряд — вот это энергия!', '10 jumps in a row — now that’s Energy!'] },
  circle: { name: ['Кругосветка', 'Round trip'], hint: ['Обойдите главный кристалл по кругу.', 'Walk all the way around the core.'], text: ['Полный круг вокруг ядра GasFree4you!', 'A full lap around the GasFree4you core!'] },
  tourist: { name: ['Турист', 'Tourist'], hint: ['Побывайте пешком на каждом из 11 островов.', 'Visit all 11 islands on foot.'], text: ['Вы прошли пешком весь архипелаг!', 'You walked the whole archipelago!'] },
  tron: { name: ['Слово силы', 'Word of power'], hint: ['Наберите на клавиатуре название сети.', 'Type the network’s name on the keyboard.'], text: ['TRON! Гид зарядился красной энергией.', 'TRON! The guide is charged with red energy.'] },
  comet: { name: ['Комета', 'Comet'], hint: ['Иногда по небу пролетает комета — поймайте её кликом.', 'A comet sometimes crosses the sky — click to catch it.'], text: ['Вы поймали комету! Загадайте низкие комиссии.', 'You caught the comet! Wish for low fees.'] },
};
const JOKES = [['Я не сжигаю TRX — я арендую энергию!', 'I never burn TRX — I rent Energy!'], ['Проверил кошелёк на санкции? Это бесплатно 😉', 'Checked the wallet for sanctions? It’s free 😉'], ['Щекотно!', 'That tickles!'], ['131 000 энергии — и я готов к любому переводу.', '131,000 Energy and I’m ready for any transfer.'], ['Ищите кристаллы — они светятся!', 'Look for crystals — they glow!'], ['Bandwidth — это тоже ресурс. Мелочь, а приятно.', 'Bandwidth is a resource too. Small, but it counts.']];

const CRYS = [];
let CRYS_TOTAL = 12;
function makeCrystal(id, p, color, gold) {
  const g = new THREE.Group(); g.position.copy(p);
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: gold ? 0xffe08a : color, emissive: gold ? GOLD : color, emissiveIntensity: 1.6, flatShading: true, roughness: 0.2, metalness: 0.4 }));
  m.scale.y = 1.5; m.position.y = 1.3; g.add(m);
  const gl = glow(gold ? GOLD : color, 2.8, 0.75); gl.position.y = 1.3; g.add(gl);
  const ring = groundGlow(gold ? GOLD : color, 2.4, 0.4); ring.position.y = 0.05; g.add(ring);
  scene.add(g);
  const c = { id, g, m, p: p.clone(), color: gold ? GOLD : color, found: prog.c.includes(id) };
  g.visible = !c.found; CRYS.push(c); return c;
}
function initCrystals() {
  const rels = [2.3, -2.3, 1.7, -1.7, 2.7, -2.7, 1.2, -1.2, 0.6, -0.6, 0];
  ISL.forEach((I) => {
    const order = rels.map((_, k) => rels[(k + I.i * 3) % rels.length]);
    let spot = null;
    for (const rel of order) {
      const a = I.a + rel; const p = V(I.P.x + Math.cos(a) * (ISL_R - 2.4), 0, I.P.z + Math.sin(a) * (ISL_R - 2.4));
      if (Object.values(I.st).every((st) => Math.hypot(st.pos.x - p.x, st.pos.z - p.z) > 3.2)) { spot = p; break; }
    }
    makeCrystal(I.sc.id, spot || I.P.clone().addScaledVector(I.u, -(ISL_R - 3)), I.color, false);
  });
  makeCrystal('hub', V(0, 0, -7.4), GOLD, true);
  CRYS_TOTAL = CRYS.length;
}

/* particles: bursts and confetti */
const PARTS = [];
function burst(p, colors, n = 26, power = 6) {
  if (REDUCED) return;
  for (let i = 0; i < n; i++) {
    const col = colors[i % colors.length];
    const sp = glow(col, 0.55 + Math.random() * 0.4, 1); sp.position.copy(p);
    const a = Math.random() * Math.PI * 2, up = 0.5 + Math.random();
    const v = V(Math.cos(a) * (0.4 + Math.random()) * power * 0.6, up * power, Math.sin(a) * (0.4 + Math.random()) * power * 0.6);
    scene.add(sp); PARTS.push({ sp, v, life: 1 + Math.random() * 0.6 });
  }
}
function updateParts(dt) {
  for (let i = PARTS.length - 1; i >= 0; i--) {
    const q = PARTS[i]; q.life -= dt; q.v.y -= (q.grav ?? 9) * dt; q.sp.position.addScaledVector(q.v, dt);
    if (q.grow) q.sp.scale.multiplyScalar(1 + q.grow * dt);
    q.sp.material.opacity = Math.max(0, Math.min(q.op ?? 1, q.life * (q.op ? 1.2 : 1)));
    if (q.life <= 0) { q.sp.removeFromParent(); q.sp.material.dispose(); PARTS.splice(i, 1); }
  }
}
const CONFETTI = [0xff5d73, 0xffc35a, 0x57e8a6, 0x4fc3ff, 0xc3adff, 0x8b7dff];

/* toasts */
const toastEl = document.createElement('div'); toastEl.className = 'toasts'; vp.appendChild(toastEl);
function toast(head, text, color) {
  const t = document.createElement('div'); t.className = 'toast'; if (color) t.style.setProperty('--tc', color);
  t.innerHTML = `<b>${esc(head)}</b>${text ? `<span>${esc(text)}</span>` : ''}`;
  toastEl.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 500); }, 6500);
  while (toastEl.children.length > 3) toastEl.firstChild.remove();
}
const hexCss = (h) => '#' + h.toString(16).padStart(6, '0');

function collect(c) {
  if (c.found) return;
  c.found = true; c.g.visible = false;
  if (!prog.c.includes(c.id)) { prog.c.push(c.id); saveProg(); }
  burst(c.p.clone().add(V(0, 1.3, 0)), [c.color, 0xffffff], 30, 6);
  const I = ISL.get(c.id);
  toast(fill(Ug('ex.found'), { n: prog.c.length, t: CRYS_TOTAL }) + (I ? ' — ' + T(I.sc.short) : ''), T(FACTS[c.id]), hexCss(c.color));
  charJump();
  updateProgressUI();
  if (prog.c.length >= CRYS_TOTAL) setTimeout(showCert, 1400);
}
function secretFound(id) {
  const first = !prog.s.includes(id);
  if (first) { prog.s.push(id); saveProg(); }
  burst(CH.root.position.clone().add(V(0, 3, 0)), CONFETTI, 70, 8);
  if (first) toast(Ug('ex.secret') + ' · ' + T(SECRETS[id].name), T(SECRETS[id].text), '#ffc35a');
  updateProgressUI();
}

/* certificate */
const certEl = document.createElement('div'); certEl.className = 'cert'; certEl.hidden = true; vp.appendChild(certEl);
function showCert() {
  const rw = REWARD ? `<div class="cert-rw"><span>${esc(T(REWARD.text))}</span>${REWARD.code ? `<code>${esc(REWARD.code)}</code><button type="button" class="button small" data-copy="${esc(REWARD.code)}">${U('copy')}</button>` : ''}</div>` : '';
  certEl.innerHTML = `<div class="cert-in"><div class="cert-ic">🏆</div><div class="cert-badge">${Ug('ex.cert.badge')}</div><h3>${Ug('ex.cert.t')}</h3><p>${Ug('ex.cert.d')}</p>
    <div class="cert-stats"><span>⚡ ${prog.c.length}/${CRYS_TOTAL}</span><span>🔒 ${prog.s.length}/${Object.keys(SECRETS).length}</span></div>${rw}
    <div class="cert-btns"><a class="button primary" href="${PORTAL}world_cert" target="_blank" rel="noopener">${U('nav.cta')} →</a><button type="button" class="button cert-x">${Ug('ex.close')}</button></div></div>`;
  certEl.hidden = false;
  burst(CH.root.position.clone().add(V(0, 3, 0)), CONFETTI, 120, 10);
  CH.party = clockT + 5;
}
certEl.addEventListener('click', (e) => {
  if (e.target.closest('.cert-x') || e.target === certEl) { certEl.hidden = true; return; }
  const cp = e.target.closest('[data-copy]'); if (cp && navigator.clipboard) navigator.clipboard.writeText(cp.dataset.copy).then(() => { cp.textContent = U('copied'); }, () => {});
});

/* walking rules */
function walkable(p) {
  const d = Math.hypot(p.x, p.z);
  if (d < HUB_R - 0.9) return d > 4;
  for (const I of ISL.values()) {
    const dd = Math.hypot(p.x - I.P.x, p.z - I.P.z);
    if (dd < ISL_R - 0.9) return Object.values(I.st).every((st) => Math.hypot(st.pos.x - p.x, st.pos.z - p.z) > 2);
  }
  for (const I of ISL.values()) {
    const along = p.x * I.u.x + p.z * I.u.z, lat = Math.abs(p.x * I.r.x + p.z * I.r.z);
    if (along > HUB_R - 1.5 && along < RING - ISL_R + 1.5 && lat < 1.2) return true;
  }
  return false;
}
function planPathPoint(pt) {
  const from = CH.root.position.clone(); const pts = [from];
  const zf = zoneOf(from), zt = zoneOf(pt);
  const same = (zf.type === 'hub' && zt.type === 'hub') || (zf.I && zt.I && zf.I === zt.I);
  if (same) { pts.push(pt); return pts; }
  let aFrom;
  if (zf.type === 'island') { pts.push(entryOf(zf.I)); pts.push(zf.I.u.clone().multiplyScalar(HUB_WALK)); aFrom = zf.I.a; }
  else if (zf.type === 'bridge') { pts.push(zf.I.u.clone().multiplyScalar(HUB_WALK)); aFrom = zf.I.a; }
  else { aFrom = Math.atan2(from.z, from.x); pts.push(V(Math.cos(aFrom) * HUB_WALK, 0, Math.sin(aFrom) * HUB_WALK)); }
  const aTo = zt.type === 'hub' ? Math.atan2(pt.z, pt.x) : zt.I.a;
  let dA = aTo - aFrom; dA = Math.atan2(Math.sin(dA), Math.cos(dA));
  const n = Math.max(1, Math.ceil(Math.abs(dA) / 0.22));
  for (let k = 1; k <= n; k++) { const a = aFrom + (dA * k) / n; pts.push(V(Math.cos(a) * HUB_WALK, 0, Math.sin(a) * HUB_WALK)); }
  if (zt.type === 'island') pts.push(entryOf(zt.I));
  pts.push(pt);
  return pts;
}
function walkToClick(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(WALK.concat(TOPS), false)[0]; if (!hit) return;
  const p = hit.point.clone(); p.y = 0;
  if (!walkable(p)) { // step back towards the guide until walkable
    const d = CH.root.position.clone().sub(p); for (let k = 0; k < 12 && !walkable(p); k++) p.addScaledVector(d, 0.08);
    if (!walkable(p)) return;
  }
  charWalk(planPathPoint(p), 11);
  burst(p.clone().add(V(0, 0.3, 0)), [0xffffff], 8, 2);
}

/* special clicks: the core (secret) and the guide (jokes) */
let coreClicks = [], jokeIdx = 0;
const CORE_HIT = [HUB.core];
function clickSpecial(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (hitComet(e)) return true;
  if (ray.intersectObject(CH.g, true).length) { bubble(T(JOKES[jokeIdx++ % JOKES.length])); charWave(); setTimeout(() => { if (mode !== 'island') bubble(''); }, 2600); return true; }
  if (mode !== 'island' && ray.intersectObjects(CORE_HIT, false).length) {
    const now = clockT; coreClicks = coreClicks.filter((x) => now - x < 3); coreClicks.push(now);
    HUB.boost = Math.min(6, (HUB.boost || 0) + 1.2);
    burst(HUB.core.position.clone(), [ACC, 0xffffff], 10, 4);
    if (coreClicks.length >= 5) { coreClicks = []; HUB.boost = 14; secretFound('core'); }
    return true;
  }
  return false;
}
/* comet crossing the sky now and then */
const COMET = (() => {
  const g = new THREE.Group(); const head = glow(0xe6f6ff, 7, 1); g.add(head);
  const tail = []; for (let i = 1; i <= 12; i++) { const sp = glow(0x9fd8ff, 6 - i * 0.38, 0.55 - i * 0.04); g.add(sp); tail.push(sp); }
  g.traverse((o) => { if (o.material) o.material.fog = false; });
  g.visible = false; scene.add(g);
  return { g, head, tail, t0: -1, dur: 7, next: 14, a: V(), b: V() };
})();
function updateComet(t) {
  if (REDUCED) return;
  if (COMET.t0 < 0) {
    if (t < COMET.next) return;
    // fly across the upper part of the current view
    const D = camera.position.distanceTo(cam.target) * 1.5;
    const rayPt = (x, y) => { const v = V(x, y, 0.5).unproject(camera).sub(camera.position).normalize(); return camera.position.clone().addScaledVector(v, D); };
    const sgn = Math.random() < 0.5 ? 1 : -1;
    COMET.a.copy(rayPt(-1.3 * sgn, 0.55 + Math.random() * 0.3)); COMET.b.copy(rayPt(1.3 * sgn, 0.25 + Math.random() * 0.3));
    COMET.t0 = t; COMET.g.visible = true;
  }
  const k = (t - COMET.t0) / COMET.dur;
  if (k >= 1) { COMET.t0 = -1; COMET.g.visible = false; COMET.next = t + 18 + Math.random() * 16; return; }
  const dir = COMET.b.clone().sub(COMET.a).normalize();
  COMET.head.position.lerpVectors(COMET.a, COMET.b, k);
  COMET.tail.forEach((sp, i) => sp.position.copy(COMET.head.position).addScaledVector(dir, -(i + 1) * 3));
  const f = Math.min(1, k * 6, (1 - k) * 6);
  COMET.head.material.opacity = f; COMET.tail.forEach((sp, i) => { sp.material.opacity = f * (0.55 - i * 0.04); });
}
function hitComet(e) {
  if (COMET.t0 < 0) return false;
  const r = canvas.getBoundingClientRect();
  const v = COMET.head.position.clone().project(camera);
  const sx = (v.x + 1) / 2 * r.width + r.left, sy = (1 - v.y) / 2 * r.height + r.top;
  if (Math.hypot(sx - e.clientX, sy - e.clientY) > 85) return false;
  burst(COMET.head.position.clone(), CONFETTI, 60, 14);
  COMET.t0 = -1; COMET.g.visible = false; COMET.next = clockT + 25;
  secretFound('comet'); return true;
}
let wordBuf = '';
document.addEventListener('keydown', (e) => {
  if (e.key.length !== 1) return;
  wordBuf = (wordBuf + e.key.toLowerCase()).slice(-4);
  if (wordBuf === 'tron' || wordBuf === 'трон' || wordBuf === 'nhjy') { wordBuf = ''; CH.tron = clockT + 7; burst(CH.root.position.clone().add(V(0, 2, 0)), [0xff3b4e, 0xffffff], 40, 7); secretFound('tron'); }
});
let jumpTimes = [];
function playerJump() {
  if (!charJump(8.5)) return;
  jumpTimes = jumpTimes.filter((x) => clockT - x < 15); jumpTimes.push(clockT);
  if (jumpTimes.length >= 10) { jumpTimes = []; secretFound('jumper'); }
}
const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
let konamiBuf = [];
document.addEventListener('keydown', (e) => {
  konamiBuf.push(e.key.toLowerCase()); konamiBuf = konamiBuf.slice(-KONAMI.length);
  if (konamiBuf.join() === KONAMI.join()) { konamiBuf = []; CH.party = clockT + 9; secretFound('konami'); }
  wakeUp();
});

/* input: keys and joystick */
const KEYS = new Set();
const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'ц', 'ф', 'ы', 'в', 'shift'];
document.addEventListener('keydown', (e) => {
  if (mode !== 'explore' || e.altKey || e.ctrlKey || e.metaKey) return;
  const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea') return;
  const k = e.key.toLowerCase(); if (MOVE_KEYS.includes(k)) { KEYS.add(k); e.preventDefault(); }
  if (k === ' ' && tag !== 'button' && tag !== 'a') { playerJump(); e.preventDefault(); }
});
document.addEventListener('keyup', (e) => KEYS.delete(e.key.toLowerCase()));
addEventListener('blur', () => KEYS.clear());
const joyEl = document.createElement('div'); joyEl.className = 'joy'; joyEl.innerHTML = '<i></i>'; vp.appendChild(joyEl);
const JOY = { x: 0, y: 0, id: null };
const jumpBtn = document.createElement('button'); jumpBtn.type = 'button'; jumpBtn.className = 'jbtn'; jumpBtn.setAttribute('aria-label', 'Jump');
jumpBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
jumpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); playerJump(); });
vp.appendChild(jumpBtn);
joyEl.addEventListener('pointerdown', (e) => { JOY.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === JOY.id) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId !== JOY.id) return; JOY.id = null; JOY.x = JOY.y = 0; joyEl.firstChild.style.transform = ''; };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
function joyMove(e) {
  const r = joyEl.getBoundingClientRect(); const R0 = r.width / 2;
  let dx = e.clientX - (r.left + R0), dy = e.clientY - (r.top + R0); const l = Math.hypot(dx, dy);
  if (l > R0) { dx *= R0 / l; dy *= R0 / l; }
  JOY.x = dx / R0; JOY.y = -dy / R0;
  joyEl.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
}

let lastZone = '';
let circPrev = null, circSum = 0;
/* near a bridge mouth, steer the guide onto the bridge instead of stopping at the edge */
function bridgeAssist(pos, dir, stepLen) {
  for (const I of ISL.values()) {
    const along = pos.x * I.u.x + pos.z * I.u.z, lat = pos.x * I.r.x + pos.z * I.r.z;
    const outward = dir.x * I.u.x + dir.z * I.u.z;
    const nearHub = along > HUB_R - 4 && along < HUB_R + 1.5 && outward > 0.3;
    const islandEnd = RING - ISL_R;
    const nearIsl = along > islandEnd - 2 && along < islandEnd + 3 && outward < -0.3;
    if ((nearHub || nearIsl) && Math.abs(lat) < 3.6) {
      const n = pos.clone().addScaledVector(I.r, -Math.sign(lat) * Math.min(Math.abs(lat), stepLen * 0.9)).addScaledVector(I.u, Math.sign(outward) * stepLen * 0.6);
      if (walkable(n)) { pos.copy(n); return true; }
    }
  }
  return false;
}
function updateExplore(dt) {
  CH.manual = false;
  if (mode !== 'explore') CH.vel.set(0, 0, 0);
  CRYS.forEach((c) => { if (!c.found) { c.m.rotation.y += dt * 1.6; c.m.position.y = 1.3 + Math.sin(clockT * 2 + c.p.x) * 0.25; } });
  if (mode !== 'explore') return;
  let ix = JOY.x, iy = JOY.y;
  if (KEYS.has('w') || KEYS.has('ц') || KEYS.has('arrowup')) iy += 1;
  if (KEYS.has('s') || KEYS.has('ы') || KEYS.has('arrowdown')) iy -= 1;
  if (KEYS.has('a') || KEYS.has('ф') || KEYS.has('arrowleft')) ix -= 1;
  if (KEYS.has('d') || KEYS.has('в') || KEYS.has('arrowright')) ix += 1;
  const len = Math.hypot(ix, iy);
  const want = V();
  if (len > 0.08) {
    if (CH.walking) charTeleport(CH.root.position.clone());
    wakeUp();
    const az = cam.az + camUserS.az; const f = V(-Math.cos(az), 0, -Math.sin(az)); const rr = V(-f.z, 0, f.x);
    const dir = f.multiplyScalar(iy).addScaledVector(rr, ix).normalize();
    const running = KEYS.has('shift') || Math.hypot(JOY.x, JOY.y) > 0.93;
    want.copy(dir).multiplyScalar((running ? 17 : 9) * Math.min(1, len));
  }
  CH.vel.lerp(want, 1 - Math.exp(-dt * (len > 0.08 ? 6 : 9)));
  const sp = Math.hypot(CH.vel.x, CH.vel.z);
  if (sp > 0.12) {
    const step = CH.vel.clone().multiplyScalar(dt); const dir = CH.vel.clone().normalize();
    const pos = CH.root.position; const n = pos.clone().add(step);
    if (walkable(n)) pos.copy(n);
    else if (!bridgeAssist(pos, dir, sp * dt)) {
      const nx = pos.clone(); nx.x += step.x;
      if (walkable(nx)) { pos.copy(nx); CH.vel.z *= 0.6; }
      else { const nz = pos.clone(); nz.z += step.z; if (walkable(nz)) { pos.copy(nz); CH.vel.x *= 0.6; } else CH.vel.multiplyScalar(0.3); }
    }
    CH.yawT = Math.atan2(CH.vel.x, CH.vel.z); CH.manual = true; CH.speed = sp;
  }
  // lap around the core
  const cpos = CH.root.position; const dHub = Math.hypot(cpos.x, cpos.z);
  if (dHub > 4.5 && dHub < HUB_R) {
    const ang = Math.atan2(cpos.z, cpos.x);
    if (circPrev !== null) { const da = Math.atan2(Math.sin(ang - circPrev), Math.cos(ang - circPrev)); circSum += da; if (Math.abs(circSum) >= Math.PI * 2) { circSum = 0; secretFound('circle'); } }
    circPrev = ang;
  } else { circPrev = null; circSum = 0; }
  const cp = CH.root.position;
  CRYS.forEach((c) => { if (!c.found && Math.hypot(c.p.x - cp.x, c.p.z - cp.z) < 2.4) collect(c); });
  const z = zoneOf(cp); const key = z.type === 'island' ? z.I.sc.id : '';
  if (key !== lastZone) {
    lastZone = key; renderExploreCtrl();
    if (key && !prog.v.includes(key)) { prog.v.push(key); saveProg(); if (prog.v.length >= SC.length) secretFound('tourist'); }
  }
}

/* explore HUD */
function progressHTML() {
  const crys = CRYS.map((c) => {
    const I = ISL.get(c.id); const name = I ? T(I.sc.short) : 'GasFree4you';
    return c.found
      ? `<li class="got" style="--tc:${hexCss(c.color)}"><span class="g">⚡</span><div><b>${esc(name)}</b><small>${esc(T(FACTS[c.id]))}</small></div></li>`
      : `<li><span class="g">?</span><div><b>???</b><small>${esc(I ? fill(Ug('ex.where'), { t: name }) : Ug('ex.hubwhere'))}</small></div></li>`;
  }).join('');
  const sec = Object.entries(SECRETS).map(([k, v]) => prog.s.includes(k)
    ? `<li class="got" style="--tc:#ffc35a"><span class="g">★</span><div><b>${esc(T(v.name))}</b><small>${esc(T(v.text))}</small></div></li>`
    : `<li><span class="g">🔒</span><div><b>???</b><small>${esc(T(v.hint))}</small></div></li>`).join('');
  return `<div class="ex-prog"><h4>${Ug('ex.crystals')} <span>${prog.c.length} / ${CRYS_TOTAL}</span></h4><div class="bar"><i style="width:${(prog.c.length / CRYS_TOTAL) * 100}%"></i></div><ul>${crys}</ul>
    <h4>${Ug('ex.secrets')} <span>${prog.s.length} / ${Object.keys(SECRETS).length}</span></h4><ul>${sec}</ul>
    <button type="button" class="button small ex-reset">${Ug('ex.reset')}</button></div>`;
}
function renderExploreCtrl() {
  if (mode !== 'explore') return;
  const z = zoneOf(CH.root.position);
  const here = z.type === 'island' ? z.I : null;
  hudCtrl.innerHTML = `<div class="ctrl map-ctrl ex-ctrl"><span class="ex-cnt">⚡ <b>${prog.c.length}/${CRYS_TOTAL}</b> · 🔒 <b>${prog.s.length}/${Object.keys(SECRETS).length}</b></span>
    <span class="hint">${here ? fill(Ug('ex.here'), { t: T(here.sc.short) }) : Ug('ex.walkhint')}</span>
    ${here ? `<button type="button" class="button primary small" data-go="${here.sc.id}">${Ug('ex.watch')}</button>` : ''}</div>`;
}
function renderExploreHUD() {
  document.title = `${T(G['ex.lv'])} — GasFree4you`;
  game.dataset.mode = 'explore'; game.style.removeProperty('--cc');
  const touch = matchMedia('(pointer: coarse)').matches;
  hudTop.innerHTML = `<a class="hud-back" href="#">${Ug('hud.back')}</a><div class="eyebrow" style="margin-top:14px"><span class="dot"></span>${Ug('ex.eyebrow')}</div>
    <h1>${Ug('ex.title')}</h1><p class="lead">${Ug(touch ? 'ex.lead.touch' : 'ex.lead')}</p>`;
  hudPanel.hidden = false; hudPanel.innerHTML = progressHTML();
  lastZone = '__'; renderExploreCtrl();
  below.className = 'wrap below'; below.innerHTML = `<p class="to2d"><a href="#">${Ug('hud.back')}</a></p>`;
  renderLevels();
}
function updateProgressUI() {
  if (mode === 'explore') { hudPanel.innerHTML = progressHTML(); renderExploreCtrl(); }
  renderLevels();
}
hudPanel.addEventListener('click', (e) => {
  if (!e.target.closest('.ex-reset')) return;
  prog.c = []; prog.s = []; prog.v = []; saveProg();
  CRYS.forEach((c) => { c.found = false; c.g.visible = true; });
  updateProgressUI();
});

/* ================= events ================= */
game.addEventListener('click', (e) => {
  const t = e.target;
  const gb = t.closest('[data-go]'); if (gb) { go(gb.dataset.go); return; }
  const gl = t.closest('[data-goal]');
  if (gl) { goal = gl.dataset.goal; $$('[data-goal]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.goal === goal))); applyGoal(); return; }
  if (t.closest('.hud-back')) { e.preventDefault(); go(''); return; }
  if (mode === 'travel') return;
  if (t.closest('#bPlay')) return togglePlay();
  if (t.closest('#bReplay')) return restart(true);
  if (t.closest('#bNext')) { P.playing = false; return stepNext(); }
  if (t.closest('#bPrev')) { P.playing = false; return goTo(P.finished ? P.steps.length - 1 : P.i - 1); }
  const li = t.closest('#steps li'); if (li) { P.playing = false; return goTo(Number(li.dataset.i)); }
  const ob = t.closest('[data-opt]');
  if (ob && P.I) {
    P.I.sel[ob.dataset.opt] = ob.dataset.val;
    $$(`[data-opt="${ob.dataset.opt}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b === ob)));
    P.run++; clearTokens();
    buildContent(P.I); P.vars = islandVars(P.I); P.steps = islandSteps(P.I);
    renderSteps(); renderResult();
    restart(!REDUCED);
  }
});
below.addEventListener('click', (e) => {
  const cp = e.target.closest('[data-copy]'); if (!cp) return;
  const done = () => { cp.textContent = U('copied'); setTimeout(() => { cp.textContent = U('copy'); }, 1600); };
  if (navigator.clipboard) navigator.clipboard.writeText(cp.dataset.copy).then(done, () => {});
});
function applyGoal() {
  ILB.forEach((L, id) => { if (id !== 'hub' && L.el) L.el.classList.toggle('dim', goal !== 'all' && ISL.get(id).sc.cat !== goal); });
  $$('#below .card').forEach((c) => { const id = c.getAttribute('href').slice(1); c.classList.toggle('dim', goal !== 'all' && ISL.get(id).sc.cat !== goal); });
}

/* pointer: drag to rotate on the map, click islands */
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
const TOPS = [...ISL.values()].map((I) => I.base.top);
let dragging = false, downX = 0, downY = 0, moved = 0, lastX = 0, lastY = 0;
const PTR = new Map(); let pinch = null;
function pinchState() { const [a, b] = [...PTR.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), my: (a.y + b.y) / 2 }; }
function pick(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(TOPS, false)[0];
  return hit ? hit.object.userData.island : null;
}
canvas.addEventListener('pointerdown', (e) => {
  wakeUp();
  PTR.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (PTR.size === 1) { dragging = true; downX = lastX = e.clientX; downY = lastY = e.clientY; moved = 0; }
  else if (PTR.size === 2) { pinch = pinchState(); moved = 99; }
});
const endPtr = (e) => { PTR.delete(e.pointerId); if (PTR.size < 2) pinch = null; };
addEventListener('pointercancel', (e) => { endPtr(e); if (!PTR.size) dragging = false; });
addEventListener('pointerup', (e) => {
  endPtr(e);
  if (!dragging || PTR.size) return; dragging = false;
  if (moved < 8 && e.target === canvas) {
    if (clickSpecial(e)) return;
    if (mode === 'explore') { walkToClick(e); return; }
    const id = pick(e); if (id && !(mode === 'island' && P.I && P.I.sc.id === id)) go(id);
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (PTR.has(e.pointerId)) PTR.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (PTR.size === 2 && pinch) {
    const n = pinchState();
    camUser.zoom *= pinch.d / Math.max(1, n.d); camUser.el += (n.my - pinch.my) * 0.005;
    pinch = n; userTouched(); return;
  }
  if (dragging) {
    moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
    if (moved > 8) {
      camUser.az += (e.clientX - lastX) * 0.006;
      if (e.pointerType === 'mouse') camUser.el += (e.clientY - lastY) * 0.004;
      userTouched();
    }
    lastX = e.clientX; lastY = e.clientY; return;
  }
  if (e.pointerType !== 'mouse') return;
  const id = pick(e); hover = id;
  canvas.style.cursor = id && !(mode === 'island' && P.I?.sc.id === id) ? 'pointer' : 'grab';
  ILB.forEach((L, k) => { if (k !== 'hub') L.el.classList.toggle('hot', k === id); });
});
let wheelHinted = false;
canvas.addEventListener('wheel', (e) => {
  if (!(e.ctrlKey || e.metaKey)) {
    if (!wheelHinted && !isMob()) { wheelHinted = true; const h = document.createElement('div'); h.className = 'cam-hint'; h.textContent = Ug('cam.hint'); vp.appendChild(h); setTimeout(() => h.remove(), 2600); }
    return;
  }
  e.preventDefault(); camUser.zoom *= Math.exp(e.deltaY * 0.0025); userTouched();
}, { passive: false });

/* camera buttons */
const camCtl = document.createElement('div'); camCtl.className = 'camctl'; camCtl.setAttribute('role', 'group'); vp.appendChild(camCtl);
const CI = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
function renderCamCtl() {
  camCtl.setAttribute('aria-label', Ug('cam.auto'));
  camCtl.innerHTML = [
    ['left', CI('<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v4h4"/>')],
    ['right', CI('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4h-4"/>')],
    ['in', CI('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/>')],
    ['out', CI('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/>')],
    ['top', CI('<path d="M12 3 3 8l9 5 9-5z"/><path d="m3 13 9 5 9-5"/>')],
    ['auto', CI('<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>')],
  ].map(([k, ic]) => `<button type="button" class="cb cb-${k}" data-cam="${k}" title="${esc(Ug('cam.' + k))}" aria-label="${esc(Ug('cam.' + k))}">${ic}</button>`).join('');
  camCtlState();
}
function camCtlState() {
  const custom = Math.abs(camUser.az) > 0.02 || Math.abs(camUser.el) > 0.02 || Math.abs(camUser.zoom - 1) > 0.02 || (mode === 'map' && !mapSpin);
  camCtl.classList.toggle('custom', custom);
  const t = camCtl.querySelector('.cb-top'); if (t) t.classList.toggle('on', camUser.el > 0.4);
}
camCtl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cam]'); if (!b) return;
  const k = b.dataset.cam;
  if (k === 'left') camUser.az += 0.4; else if (k === 'right') camUser.az -= 0.4;
  else if (k === 'in') camUser.zoom /= 1.3; else if (k === 'out') camUser.zoom *= 1.3;
  else if (k === 'top') camUser.el = camUser.el > 0.4 ? 0 : 0.8;
  else if (k === 'auto') { camReset(); return; }
  userTouched();
});
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea') return;
  const k = e.key.toLowerCase();
  if (k === '+' || k === '=') { camUser.zoom /= 1.2; userTouched(); }
  else if (k === '-' || k === '_') { camUser.zoom *= 1.2; userTouched(); }
  else if (k === 'q') { camUser.az += 0.3; userTouched(); }
  else if (k === 'e') { camUser.az -= 0.3; userTouched(); }
  else if (k === 'c') camReset();
});

canvas.addEventListener('pointerleave', () => { hover = null; ILB.forEach((L, k) => { if (k !== 'hub') L.el.classList.remove('hot'); }); });

document.addEventListener('keydown', (e) => {
  if (mode !== 'island' || e.altKey || e.ctrlKey || e.metaKey) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (e.key === 'ArrowRight') { P.playing = false; if (!P.finished) stepNext(); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { P.playing = false; goTo(P.finished ? P.steps.length - 1 : P.i - 1); e.preventDefault(); }
  else if (e.key === ' ' && tag !== 'button' && tag !== 'a') { togglePlay(); e.preventDefault(); }
});

let visible = true;
document.addEventListener('visibilitychange', () => { if (document.hidden && P.playing) { P.playing = false; updateCtrl(); } });
new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(vp);

let lastMob = isMob();
addEventListener('resize', () => {
  resize();
  if (isMob() !== lastMob) {
    lastMob = isMob();
    ISL.forEach((I) => buildContent(I));
    if (mode === 'island' && P.I) { P.vars = islandVars(P.I); if (P.finished) showFinal(); else goTo(P.i, false); }
  }
});

/* language */
function applyStatic() {
  document.documentElement.lang = getLang();
  $$('[data-i18n]').forEach((el) => { el.innerHTML = U(el.dataset.i18n); });
  $$('.lang button').forEach((b) => b.classList.toggle('active', b.dataset.lang === getLang()));
  const pc = $('#portalCta'); if (pc) pc.href = PORTAL + 'world';
}
$$('.lang button').forEach((b) => b.addEventListener('click', () => {
  setLang(b.dataset.lang); applyStatic();
  ISL.forEach((I) => buildContent(I)); buildIslandLabels(); applyGoal(); renderCamCtl();
  if (mode === 'map') { renderMapHUD(); bubble(Ug('bubble.map')); setCamGoal(); return; }
  P.vars = islandVars(P.I); P.steps = islandSteps(P.I);
  const at = P.i, fin = P.finished;
  if (mode === 'island') {
    renderScenarioHUD(); P.run++; clearTokens();
    if (fin) showFinal(); else goTo(at, false);
  } else renderScenarioHUD();
}));

/* ================= loop ================= */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!visible || document.hidden) return;
  clockT += dt;
  if (HUB.boost > 0) HUB.boost = Math.max(0, HUB.boost - dt * 2.5);
  HUB.core.rotation.y += dt * (0.6 + (HUB.boost || 0) * 1.6); HUB.r1.rotation.x = Math.PI / 2 + Math.sin(clockT * 0.5) * 0.4; HUB.r1.rotation.y += dt * 0.5;
  HUB.r2.rotation.x = Math.PI / 2.3 + Math.cos(clockT * 0.4) * 0.3; HUB.r2.rotation.z += dt * 0.35;
  HUB.core.position.y = 6.2 + Math.sin(clockT * 1.3) * 0.35;
  HUB.gl.material.opacity = 0.45 + Math.sin(clockT * 1.6) * 0.12;
  ROCKS.forEach((r) => { const u = r.userData; r.position.y = u.y0 + Math.sin(clockT * u.sp + u.ph) * 0.8; r.rotation.y += dt * 0.1; });
  updateChar(dt, clockT);
  updateTokens(now, dt);
  updateSparks(dt);
  updateFireflies(clockT);
  updateStations(dt, clockT);
  updateExplore(dt);
  updateParts(dt);
  updateComet(clockT);
  updateCamera(dt);
  renderer.render(scene, camera);
  updateLabels();
}

if (new URLSearchParams(location.search).has('debug')) window.__w = { CH, walkable, zoneOf, ISL, cam, camUserS, CRYS, COMET, camera, get clock() { return clockT; } };
/* ================= boot ================= */
applyStatic();
renderCamCtl();
ISL.forEach((I) => buildContent(I));
initCrystals();
buildIslandLabels();
resize();
window.addEventListener('hashchange', () => route(false));
route(true).then(() => {
  setCamGoal(true);
  if (mode === 'map') { cam.dist = camD.dist * 1.7; cam.el = 1.25; }
  requestAnimationFrame(frame);
});
