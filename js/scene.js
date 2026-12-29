// Stanza, luci, camere e selezione dei mobili.
import { fresh } from './arredi.js';
import { headOf, side as doorSide } from './porte.js';
import * as THREE from 'three';
import { eyes } from './ritratti.js';
import { OrbitControls } from '../lib/OrbitControls.js';
import { RoomEnvironment } from '../lib/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from '../lib/RectAreaLightUniformsLib.js';
import { mat, sweep, setAniso, shadowTexture, edgeTexture, skyTexture } from './textures.js';
import { build, materials, soft, television, picture, mirror, Kit, tube, torus, cyl, describe } from './furniture.js';
import { opening, roomType, why, walkable, WALLED, glazing, draped } from './layout.js';
import { near as post, gapTo, ring as postRing } from './pilastri.js';
import { slope, roofAt, under, wallTop, topAt, planes, skylights, LUCE } from './tetto.js';
import { model as stairs } from './scale.js';
import { Life } from './life.js';
import { Fine } from './luce.js';
import { make } from './modelli.js';
import { toneOf, FLUSH, APPLIQUE, BEAMS, layout, sunAt, daytime, daylight, WINDS, applique, spotBody, wash, halo, panes, patches, pool } from './lights.js';
import { Measure } from './measure.js';
import { mass } from './home.js';
import { area, doorsOf, windowsOf, hasWindow, frames, toWorld, toLocal, bbox, inside, cuts, edgeDist, offset, nearestWall, wallOf } from './geom.js';

const CUT = 1.3; // altezza a cui si tagliano i muri nella vista di tutta la casa
const PI = Math.PI, T0 = 0.14, V = (x, y, z) => new THREE.Vector3(x, y, z);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = t => 1 - Math.pow(1 - t, 3), ease2 = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** taglia un materiale a mezza altezza: fatto nel suo programma, cosi' si prepara in anticipo come gli altri */
function slice(m, cut) { m.sliced = true; m.customProgramCacheKey = () => 'taglio'; m.onBeforeCompile = q => { q.uniforms.cut = cut; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCutY;').replace('#include <project_vertex>', '#include <project_vertex>\nvCutY = (modelMatrix * vec4(transformed, 1.0)).y;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float cut;\nvarying float vCutY;').replace('#include <clipping_planes_fragment>', 'if (vCutY > cut) discard;'); }; }
/** lascia respirare la pagina tra un pezzo di lavoro e l'altro */
const pause = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); setTimeout(r, 0); }; c.port2.postMessage(0); });
/** cio' che si intravede oltre un varco: la stanza accanto, fuori fuoco */
let beyondT; function beyondTexture() { if (beyondT) return beyondT; const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 256); for (const [k, q] of [[0, '#c9bdab'], [0.12, '#d8cdbc'], [0.7, '#cfc2af'], [0.79, '#bfae97'], [0.84, '#a98662'], [1, '#bb966d']]) v.addColorStop(k, q); g.fillStyle = v; g.fillRect(0, 0, 256, 256); const h = g.createLinearGradient(0, 0, 256, 0); h.addColorStop(0, 'rgba(60,44,30,.34)'); h.addColorStop(0.16, 'rgba(60,44,30,.06)'); h.addColorStop(0.6, 'rgba(255,240,215,.16)'); h.addColorStop(1, 'rgba(60,44,30,.24)'); g.fillStyle = h; g.fillRect(0, 0, 256, 256); beyondT = new THREE.CanvasTexture(c); beyondT.colorSpace = THREE.SRGBColorSpace; return beyondT; }
/** pezzi alti fino a coprire un quadro, o appesi */
const HIGH = ['fridge', 'freezer', 'split', 'boiler'];
export class Stage {
  constructor(canvas, on) {
    this.edit = false;
    this.canvas = canvas; this.on = on; this.T = T0;
    const r = this.r = new THREE.WebGLRenderer({ stencil: true, canvas, antialias: true, powerPreference: 'high-performance' });
    this.full = this.quick = Math.min(devicePixelRatio || 1, 2); this.floor = Math.min(this.full, this.full > 1 ? 1 : 0.75); r.setPixelRatio(this.full); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    setAniso(r.capabilities.getMaxAnisotropy()); RectAreaLightUniformsLib.init();
    const pm = new THREE.PMREMGenerator(r); this.env = pm.fromScene(new RoomEnvironment(), 0.03).texture;
    this.scene = new THREE.Scene(); this.scene.environment = this.env;
    this.studio = new THREE.Scene(); this.studio.environment = this.env; this.studio.environmentIntensity = 0.55;
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.05, 120);
    this.walkCam = new THREE.PerspectiveCamera(66, 1, 0.03, 60); this.walkCam.rotation.order = 'YXZ';
    this.orbit = new OrbitControls(this.cam, canvas); Object.assign(this.orbit, { enableDamping: true, dampingFactor: 0.07, maxPolarAngle: 1.5, enablePan: false, rotateSpeed: 0.75 });
    this.orbit.addEventListener('change', () => { this.dirty = true; });
    this.studioCam = new THREE.PerspectiveCamera(28, 1, 0.05, 60);
    this.turn = new OrbitControls(this.studioCam, canvas); Object.assign(this.turn, { enableDamping: true, dampingFactor: 0.07, maxPolarAngle: 1.62, minPolarAngle: 0.1, enablePan: false, autoRotate: !CALM, autoRotateSpeed: 1.4, enabled: false });
    this.turn.addEventListener('change', () => { this.dirty = true; }); this.turn.addEventListener('start', () => { this.turn.autoRotate = false; });
    this.root = new THREE.Group(); this.scene.add(this.root); this.cache = new Map(); this.anims = []; this.mode = 'orbit'; this.night = this.dusk = false; this.keys = new Set(); this.walls = []; this.groups = []; this.hangs = []; this.lux = []; this.look = {};
    this.lights(); this.makeStudio(); this.events(); this.life = new Life(this); this.fine = new Fine(this); this.meas = new Measure(this, on.measures); this.pace = 16; this.rich = matchMedia('(pointer: fine)').matches; this.seen = true; new IntersectionObserver(e => { this.seen = e[e.length - 1].isIntersecting; }).observe(canvas);
    this.last = performance.now(); const loop = t => { this.raf = requestAnimationFrame(loop); this.tick(t); }; if (!window.__still) this.raf = requestAnimationFrame(loop);
  }

  /* ---------- luci ---------- */
  lights() {
    const s = this.sun = new THREE.DirectionalLight('#ffe7c4', 5); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.025; s.shadow.radius = 5; this.scene.add(s, s.target);
    const f = this.fill = new THREE.DirectionalLight('#fff4e6', 0.8); f.castShadow = true; f.shadow.mapSize.set(1024, 1024); f.shadow.normalBias = 0.03; f.shadow.radius = 14; f.shadow.bias = -0.0005; this.scene.add(f, f.target);
    this.bounce = new THREE.HemisphereLight('#000000', '#ffefdc', 0); this.scene.add(this.bounce); /* luce che il pavimento rimanda al soffitto */ this.skies = [0, 1, 2].map(() => new THREE.RectAreaLight('#dfeaff', 3, 1, 1)); this.skyMeshes = [];
    this.bulb = new THREE.PointLight('#ffdfb8', 0, 14, 1.6); this.bulb.castShadow = true; this.bulb.shadow.mapSize.set(512, 512); this.bulb.shadow.normalBias = 0.04; this.bulb.shadow.radius = 6; this.bulb.shadow.camera.near = 0.15; this.scene.add(this.bulb);
    for (const l of [this.sun, this.fill, this.bulb]) l.shadow.autoUpdate = false; this.points = []; this.cones = []; this.glows = new Map();
  }
  /** stato di una lampada: le sue scelte sopra quelle comuni a tutte */
  state(key) { const A = this.look.light || {}, q = (this.look.lux || {})[key] || {}; return { on: !q.off, p: (A.p ?? 1) * (q.p ?? 1), own: q, tone: toneOf(q.tone || A.tone) }; }
  /** materiale luminoso di una lampada; `wash` e' l'alone di una striscia LED */
  glowOf(key, kind = 'glow') { const id = kind + key; if (!this.glows.has(id)) { const m = kind === 'glow' ? mat(['glow', '#ffd6a0']).clone() : new THREE.MeshBasicMaterial({ map: kind === 'halo' ? halo() : wash(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }); m.name = kind; m.userData = {}; this.glows.set(id, { m, key, kind }); } return this.glows.get(id).m; }
  /** registra una lampada: accende le sue parti luminose e ne ricava i punti di luce, in coordinate della stanza */
  plug(key, name, g, o) {
    g.updateMatrixWorld(true); const at = []; g.traverse(q => { if (!q.isMesh || q.material.name !== 'glow') return; q.material = this.glowOf(key); const b = q.geometry.boundingBox || (q.geometry.computeBoundingBox(), q.geometry.boundingBox), c = b.getCenter(V()), z = b.getSize(V()); for (const u of z.x > 1.3 ? [-0.25, 0.25] : [0]) { const p = V(c.x + u * z.x, c.y, c.z); if (o.shift) p.add(V(...o.shift)); at.push(q.localToWorld(p)); } });
    if (!at.length && !o.force) return; this.lux.push({ key, name, power: 2, dist: 7, group: 'piano', ...o, at: o.at ? [V(...o.at)] : at, g });
  }
  /** luci vere: poche e riusate, perche' ognuna pesa su ogni punto dell'immagine */
  pool(list, make, need, steps) { const n = steps.find(v => v >= need) ?? steps[steps.length - 1]; while (list.length < n) { const l = make(); list.push(l); this.scene.add(l); if (l.target) this.scene.add(l.target); } list.forEach((l, i) => { l.visible = i < n; l.intensity = 0; }); return n; }
  sunNow() {
    if (!this.room || !this.winInfo) return null; const A = this.look.light || {}; if (this.dusk) { // tramonto: senza orientamento scelto la finestra guarda verso il sole
      const f = frames(this.room)[this.winInfo.k], base = Math.atan2(-f.s, f.c); let t = base - 0.42, el = 0.2; if (A.face) { const s = A.season || 'mezza', q = sunAt(daylight(s)[1] - 0.75, s); t = q.az - WINDS.find(w => w[0] === A.face)[2] * PI / 180 + base; el = Math.max(0.1, q.el); }
      return { el, dir: V(Math.sin(t) * Math.cos(el), Math.sin(el), -Math.cos(t) * Math.cos(el)), power: 0.85, sky: 0.5, sun: '#ff9550', tint: '#ffb596' };
    } if (A.hour === undefined && !A.face) return null; const season = A.season || 'mezza', [a, b] = daylight(season), hour = Math.max(a, Math.min(b, A.hour ?? 11)), { el, az } = sunAt(hour, season), f = frames(this.room)[this.winInfo.k], face = (WINDS.find(w => w[0] === (A.face || 'S')) || WINDS[4])[2] * PI / 180, t = az - face + Math.atan2(-f.s, f.c), e = Math.max(0.035, el);
    return { el, dir: V(Math.sin(t) * Math.cos(e), Math.sin(e), -Math.cos(t) * Math.cos(e)), ...daytime(el) };
  }
  /** il sole entra da almeno una finestra? */
  sunIn() { const q = this.sunNow(); if (!q) return true; const F = frames(this.room); return windowsOf(this.room).some(w => -(F[w.wall].s * q.dir.x + F[w.wall].c * q.dir.z) > 0.12); }
  setNight(n) {
    const blind = !!(this.winInfo && this.winInfo.none), wide = this.type === 'cucina' || this.type === 'bagno', A = { p: 1, sun: 1, ...this.look.light }, S = this.sunNow(), day = (0.45 + 0.55 * A.sun) * (S ? S.sky : 1), K = this.dusk && !n, act = n ? 1 : K ? 0.6 : blind ? 0.64 : A.day ? 0.55 : 0; this.night = n;
    // quanta luce c'e' in tutto: da qui il rimbalzo diffuso
    const L = this.lux.map(q => ({ q, ...this.state(q.key) })).filter(q => q.on), sum = L.reduce((a, l) => a + l.p * l.q.power * (l.q.many || 1), 0), amb = Math.min(1.7, sum / 13);
    this.scene.environmentIntensity = (n ? 0.055 + 0.105 * amb : 0.5 * day + 0.05 * act * amb) * (wide ? 1.4 : 1) * (this.room && this.room.use === 'balcone' && !n ? (this.room.ver ? 1.4 : 1.7) : 1); this.sun.visible = !n && !blind; this.sun.intensity = n || blind ? 0 : 6.5 * A.sun * (S ? S.power : 1); this.sun.color.set(S ? S.sun : '#ffe7c4'); if (this.sunBase) { const d = S ? S.dir : this.sunBase.dir; this.sun.position.copy(this.sunBase.aim).addScaledVector(d, this.sunBase.R + 4); }
    this.bounce.intensity = n ? 0.12 * amb : blind ? 0.25 : 0.95 * day; this.fill.intensity = n ? 0.04 + 0.1 * amb : 0.75 * day; this.skies.forEach((l, i) => { l.intensity = (n ? 0.25 : 1.7 * day) * (wide ? 1.8 : 1) * [1, 0.7, 0.55][i]; l.color.set(n ? '#5468a8' : S ? S.tint : '#e6efff'); });
    // la prima lampada a soffitto accesa fa le ombre, le altre si dividono le luci restanti
    const top = act ? L.find(l => l.q.group === 'alto') : null, B = this.bulb; B.visible = act > 0; B.intensity = top ? top.p * top.q.power * act : 0; if (top) { B.position.copy(top.q.at[0]); B.color.set(top.tone[1]); }
    const P = act ? L.filter(l => l !== top && l.q.group !== 'punti').flatMap(l => l.q.at.map(at => ({ at, w: l.p * l.q.power * act, d: l.q.dist, c: l.tone[1] }))).sort((a, b) => b.w - a.w) : []; if (top && !P.length) P.push({ at: V(this.heart[0], this.room.h - 0.4, this.heart[1]), w: 4 * top.p * act, d: 8, c: top.tone[1] });
    const C = act ? L.filter(l => l.q.group === 'punti').flatMap(l => l.q.at.map(at => ({ at, w: l.p * l.q.power * act, c: l.tone[1], a: BEAMS[(this.look.spots || {}).beam] || BEAMS.medio }))) : [];
    const pn = act ? this.pool(this.points, () => new THREE.PointLight('#fff', 0, 8, 1.7), P.length, [1, 3, 6, 10]) : this.pool(this.points, null, 0, [0]), cn = act ? this.pool(this.cones, () => new THREE.SpotLight('#fff', 0, 9, 0.5, 0.65, 1.5), C.length, [0, 4, 8, 12]) : this.pool(this.cones, null, 0, [0]);
    P.slice(0, pn).forEach((p, i) => { const l = this.points[i]; l.position.copy(p.at); l.intensity = p.w; l.distance = p.d; l.color.set(p.c); }); C.slice(0, cn).forEach((p, i) => { const l = this.cones[i]; l.position.copy(p.at); l.target.position.set(p.at.x, 0, p.at.z); l.target.updateMatrixWorld(); l.angle = p.a; l.intensity = p.w * (p.a < 0.4 ? 1.7 : p.a > 0.7 ? 0.7 : 1); l.color.set(p.c); });
    this.r.toneMappingExposure = n ? 0.95 : 0.98;
    const lit = (m, on, p, c) => { m.emissive.set(c); m.emissiveIntensity = !on ? 0.02 : act ? (n ? 1 : 0.7) * (0.75 + 1.75 * Math.min(1.8, p)) : 0.38; m.color.set(on ? '#fff6e8' : '#d9d2c4'); }; lit(mat(['glow', '#ffd6a0']), true, A.p, toneOf(A.tone)[0]);
    for (const { m, key, kind } of this.glows.values()) { const q = this.state(key); if (kind === 'glow') lit(m, q.on, q.p, q.tone[0]); else { m.color.set(q.tone[0]).multiplyScalar(q.on && act ? Math.min(1, (kind === 'halo' ? 0.28 : 0.3) * (this.ledK || 1) ** 0.6 * q.p * (n ? 1 : 0.55)) : 0); m.visible = q.on && act > 0; } } if (this.rooms) for (const m of this.rooms) m.setNight(n);
    for (const m of this.beyonds || []) m.material.color.set(n ? '#57483a' : K ? '#e2bb9c' : '#ffffff');
    for (const m of this.skyMeshes) { if (this.wetSky) m.material.color.set(n ? '#27324a' : S ? S.tint : '#e4eef2'); else { m.material.map = skyTexture(K ? (this.sunIn() ? 'dusk' : 'dusk0') : n); m.material.color.set(!n && !K && S ? S.tint : '#ffffff'); } } this.shadows();
  }
  shadows() { for (const l of [this.sun, this.fill, this.bulb]) l.shadow.needsUpdate = true; this.life && this.life.cast(false); this.r.shadowMap.needsUpdate = true; this.dirty = true; if (this.fine) this.fine.stale = true; }
  /** chi vive nella stanza si muove: si ridisegna al ritmo che il dispositivo regge, con l'ombra del sole solo se e' veloce */
  live(dt, now) {
    const L = this.life; if (!L.on || L.calm || !this.seen || this.mode === 'inspect' || this.mode === 'house' || this.edit) { this.lived = 0; return; }
    if (this.lived) this.pace += (Math.min(120, now - this.lived) - this.pace) * 0.03; this.lived = now; L.update(dt); this.due = (this.due || 0) + dt * 1000; if (this.due < (this.pace > 26 ? 30 : 12)) return; this.due = 0; this.dirty = true;
    const sun = this.rich && this.sun.visible; if (sun && !this.anims.length) { L.cast(true); this.sun.shadow.needsUpdate = true; this.r.shadowMap.needsUpdate = true; this.slow = this.pace > 30 ? (this.slow || 0) + 1 : 0; if (this.slow > 60) { this.rich = false; this.shadows(); } }
  }

  /* ---------- stanza ---------- */
  free(g) { g.traverse(o => { if (o.isMesh && !o.userData.keep) { o.geometry.dispose(); if (o.material.userData && o.material.userData.own) { o.material.map && o.material.map.dispose(); o.material.dispose(); } } }); }
  setRoom(room, style, plan, { animate = true } = {}) {
    this.look = (this.on.look && this.on.look()) || {}; const key = style.key; if (this.styleKey !== key || this.cache.size > 90) { sweep(); for (const g of this.cache.values()) g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); this.cache.clear(); this.styleKey = key; }
    const old = this.root; this.scene.remove(old); old.traverse(o => { if (!o.isMesh || !o.userData.tmp) return; o.geometry.dispose(); const m = o.material; if (m.userData && m.userData.own) { m.map && m.map.dispose(); m.dispose(); } }); if (this.cloth) this.cloth.dispose();
    this.room = room; this.style = style; this.plan = plan; this.root = new THREE.Group(); this.scene.add(this.root); this.walls = []; this.groups = []; this.type = room.type || 'soggiorno'; this.box = bbox(room.poly); this.heart = this.center(room.poly);
    this.shell(); this.furnish(animate && !CALM); this.placeLights(); this.setNight(this.night); this.fit(); if (!this.edit) this.life.reset();
  }
  /** lo stile della stanza con le scelte fatte a mano su superfici, infissi e tende */
  skin() { const L = this.look, s = this.style, m = {}, f = {}; for (const k of ['trim', 'ceiling', 'curtain', 'tile']) if (L[k]) m[k] = L[k]; if (this.room.use === 'balcone') m.floor = ['planks', '#b08d6a']; if (L.floor) m.floor = m.bathfloor = L.floor; if (L.doorwood) m.wood = L.doorwood; for (const k of ['win', 'door', 'beams']) if (k in L) f[k] = L[k]; return { ...s, mats: { ...s.mats, ...m }, forms: { ...s.forms, ...f } }; }
  /** scelte per la parete k: quelle sue vincono su quelle date a tutte */
  side(k) { const w = this.look.walls || {}; return { ...w.all, ...w[k] }; }
  piece(i) { if (i.kind === 'kitchen' || i.kind === 'shower') i = { ...i, ceil: slope(this.room) ? this.above(i) : this.room.h, gaps: i.kind === 'kitchen' ? this.gaps(i) : undefined }; const { x, z, rot, id, g: set, own, ...k } = i, key = JSON.stringify(k) + (i.kind === 'plant' ? fresh() : ''); void x; void z; void rot; void id; void set; void own; if (i.pro) { const g = this.real(i); if (g) return g; } if (!this.cache.has(key)) { const g = build(i, this.style); g.traverse(o => { o.userData.keep = true; }); this.cache.set(key, g); } const src = this.cache.get(key), g = src.clone(); g.userData.light = src.userData.light; return g; }
  /** il pezzo di un marchio, com'e' nel suo file; null finche' il modello non e' letto: intanto ne tiene il posto un pezzo di esempio */
  real(i) {
    const src = make(i.pro); if (!src) return null; const g = src.clone(); if (i.kind === 'corner') g.position.set(-i.chaise * (i.full - i.w) / 2, 0, (i.cd - i.d) / 2); const G = new THREE.Group(); G.add(g);
    if (i.kind === 'lamp') { let at = null; g.traverse(o => { const m = o.material; if (o.isMesh && m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0) { const n = m.clone(); n.name = 'glow'; o.material = n; at = new THREE.Box3().setFromObject(o).getCenter(V()).toArray(); } }); G.userData.light = at || [0, i.h * 0.86, 0]; } return G;
  }
  /** punto interno piu' lontano dalle pareti */
  center(p) { const b = bbox(p); let best = [0, 0], D = -1; for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const x = b.x0 + b.w * i / 14, z = b.z0 + b.d * j / 14; if (!inside(p, x, z)) continue; const d = Math.min(edgeDist(p, x, z), ...(this.room.pil || []).map(q => gapTo(q, x, z))) - Math.hypot(x, z) * 0.05; if (d > D) { D = d; best = [x, z]; } } return best; }
  /** quota del soffitto sopra un arredo */
  above(i) { const c = Math.cos(i.rot), s = Math.sin(i.rot); return under(this.room, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const x = a * i.w / 2, z = b * i.d / 2; return [i.x + x * c + z * s, i.z - x * s + z * c]; })); }
  /** abbassa sotto la falda cio' che la supera; `shift` segue la pendenza invece di tagliare */
  tuck(o, shift) { if (!slope(this.room)) return o; o.updateWorldMatrix(true, true); const v = V(), I = new THREE.Matrix4(); o.traverse(q => { if (!q.isMesh) return; const p = q.geometry.attributes.position; I.copy(q.matrixWorld).invert(); let any = false; for (let n = 0; n < p.count; n++) { v.fromBufferAttribute(p, n).applyMatrix4(q.matrixWorld); const y = roofAt(this.room, v.x, v.z) - 0.004; if (shift) v.y += y - this.room.h; else if (v.y > y) v.y = y; else continue; any = true; v.applyMatrix4(I); p.setXYZ(n, v.x, v.y, v.z); } if (any) { p.needsUpdate = true; q.geometry.computeVertexNormals(); q.geometry.computeBoundingSphere(); } }); return o; }
  /** tratti della base cucina davanti alla finestra */
  gaps(i) { const f = wallOf(this.room, i, 0.1); if (!f) return []; const [lx] = toLocal(f, i.x, i.z); return windowsOf(this.room).filter(w => w.wall === f.i).flatMap(w => { const o = opening(this.room, w), a = o.x - o.w / 2 - 0.08 - lx, b = o.x + o.w / 2 + 0.08 - lx; return b > -i.w / 2 && a < i.w / 2 ? [[+a.toFixed(2), +b.toFixed(2)]] : []; }).sort((p, q) => q[1] - q[0] - p[1] + p[0]); }
  shell() {
    const { room } = this, T = this.T, ext = room.use === 'balcone', open = ext && !room.ver, clear = ext && !open && this.look.roof === 'vetro', fac = room.fac || [0], { plan, type } = this, s = this.skin(), M = materials(s), H = room.h, F = frames(room), wet = type === 'bagno', cook = type === 'cucina', tmp = o => { o.traverse(q => { if (q.isMesh) q.userData.tmp = true; }); return o; };
    const add = (g, m, p, ...a) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.position.set(...a); o.userData.tmp = true; p.add(o); return o; };
    const out = offset(room, T), plan2 = (p, sg) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, sg * z)));
    const fg = new THREE.ShapeGeometry(plan2(out, -1)); fg.rotateX(-PI / 2); this.floor = add(fg, mat(wet ? s.mats.bathfloor : s.mats.floor), this.root, 0, 0, 0);
    const sg = new THREE.ExtrudeGeometry(plan2(out, -1), { depth: 0.16, bevelEnabled: false }); sg.rotateX(-PI / 2); add(sg, mat(['matte', '#3a332d']), this.root, 0, -0.163, 0).receiveShadow = false;
    if (!open && !clear) { const cg = new THREE.ShapeGeometry(plan2(room.poly, 1)); cg.rotateX(PI / 2); if (!slope(room)) add(cg, M.ceiling, this.root, 0, H, 0); else {
      for (const P of planes(room)) { const g = new THREE.ShapeGeometry(plan2(P, 1)); g.rotateX(PI / 2); const p = g.attributes.position; for (let j = 0; j < p.count; j++) p.setY(j, roofAt(room, p.getX(j), p.getZ(j))); g.computeVertexNormals(); add(g, M.ceiling, this.root, 0, 0, 0); }
      const q = slope(room); this.velux =  skylights(room).map(l => { const g = new THREE.Group(); g.position.set(l.x, q.at(l.x, l.z), l.z); g.rotation.set(0, q.f.rot + (l.up < 0 ? PI : 0), 0); const e = new THREE.Group(); e.rotation.x = PI / 2 - q.tilt; g.add(e); const pane = (w, d, m, z) => { const o = add(new THREE.PlaneGeometry(w, d), m, e, 0, 0, z); o.receiveShadow = false; return o; }; pane(LUCE.w + 0.12, LUCE.d + 0.12, M.trim, 0.006); this.skyRoof = pane(LUCE.w, LUCE.d, new THREE.MeshBasicMaterial({ color: this.night ? '#1d2a44' : this.dusk ? '#e9b48f' : '#dcebf5' }), 0.012); this.root.add(g); return g; }); } }
    // travi a vista: si vedono solo da dentro
    this.beams = null; if (clear) { this.beams = tmp(this.skylight(M)); this.root.add(this.beams); } if (s.forms.beams && !wet && !ext) { const K = new Kit(), b = bbox(room.poly), al = b.w > b.d, n = Math.max(2, Math.round((al ? b.w : b.d) / 0.95)), P = room.poly, N = P.length; for (let j = 0; j < n; j++) { const c = (al ? b.x0 : b.z0) + (j + 0.5) * (al ? b.w : b.d) / n, u = al ? 0 : 1, X = []; for (let i = 0; i < N; i++) { const p = P[i], q = P[(i + 1) % N]; if ((p[u] - c) * (q[u] - c) < 0) X.push(p[1 - u] + (q[1 - u] - p[1 - u]) * (c - p[u]) / (q[u] - p[u])); } X.sort((x, y) => x - y); for (let i = 0; i + 1 < X.length; i += 2) { const L = X[i + 1] - X[i], m = (X[i] + X[i + 1]) / 2; al ? K.box(0.13, 0.15, L, M.wood, c, H - 0.15, m, 0.012) : K.box(L, 0.15, 0.13, M.wood, m, H - 0.15, c, 0.012); } } this.beams = tmp(K.done()); this.root.add(this.beams); this.tuck(this.beams, true); }
    const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.FrontSide }), cast = (g, p, ...a) => { const o = add(g, ghost, p, ...a); o.castShadow = true; o.receiveShadow = false; o.renderOrder = -5; o.raycast = () => {}; return o; };
    if (!open && !clear) { const rg = new THREE.ExtrudeGeometry(plan2(out, -1), { depth: 0.05, bevelEnabled: false }); rg.rotateX(-PI / 2); cast(rg, this.root, 0, H + 0.005, 0); }
    const cap = mat(['matte', '#d9d2c7']); this.skyMeshes = []; this.beyonds = []; this.wetSky = wet; this.face = {}; this.hung = []; this.busy = {}; this.curtained = false; { const c = M.curtain.clone(); c.name = M.curtain.name; c.side = 2; c.userData.part = 'tende'; this.cloth = c; } this.winInfo = { k: room.window.wall, x: 0, none: true }; if (ext) { const k = F.findIndex((f, j) => !fac.includes(j)); if (k >= 0) this.winInfo = { k, x: 0, w: 99, y0: 1, y1: 2.2, z0: 0 }; }
    for (let k = 0, H0 = H; k < F.length; k++) {
      const top = wallTop(room, F[k]), H = top.flat ? top.a : H0, over = (x, w) => top.flat ? H : topAt(room, F[k], x, w);
      const f = F[k], L = f.L, hold = new THREE.Group(); hold.rotation.y = f.rot; hold.position.set(f.x, 0, f.z); this.root.add(hold); const wall = new THREE.Group(); hold.add(wall); this.walls[k] = wall; if (ext && !fac.includes(k)) { if (!open) this.glaze(wall, L, H, M, tmp, this.look.rail); else this.railing(wall, L, M, tmp, this.look.rail); continue; }
      const z0 = 0, doors = doorsOf(room).filter(o => o.wall === k && !o.glass).map(o => { const g = opening(room, o); return { ...g, y0: 0, open: o.open, y1: headOf(o, over(g.x, g.w)), e: doorSide(o, g.x), out: o.out, slide: o.slide }; }), glass = windowsOf(room).filter(o => o.wall === k).map(o => { const g = glazing(room, o); return { ...opening(room, o), y0: g.y0, y1: g.y0 + g.h, soft: this.look.curtains === 'no' ? false : this.look.curtains === 'si' ? !wet : !this.plan.bare && draped(room, o) }; }).concat(doorsOf(room).filter(o => o.wall === k && o.glass).map(o => ({ ...opening(room, o), y0: 0.02, y1: headOf(o, over(opening(room, o).x, opening(room, o).w)), soft: !ext && !wet && (this.look.curtains === 'si' || !cook && !this.plan.bare && this.look.curtains !== 'no'), way: true }))), holes = [...doors, ...glass];
      const sh = new THREE.Shape((top.flat ? [[-L / 2, 0], [L / 2, 0], [L / 2, H], [-L / 2, H]] : [[-L / 2, 0], [L / 2, 0], [L / 2, top.b], ...(top.peak ? [[top.peak.x, top.peak.y]] : []), [-L / 2, top.a]]).map(p => new THREE.Vector2(...p)));
      for (const h of holes) sh.holes.push(new THREE.Path([[h.x - h.w / 2, h.y0 + 0.001], [h.x - h.w / 2, h.y1], [h.x + h.w / 2, h.y1], [h.x + h.w / 2, h.y0 + 0.001]].map(p => new THREE.Vector2(...p))));
      const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }), own = this.side(k), W = this.face[k] = own.form || (wet || cook || ext ? 'plain' : s.forms.wall), feat = !cook && !ext && W !== 'slats' && (k === plan.focal || (!wet && this.backWalls().includes(k)));
      { const p = g.attributes.position, e = a => Math.max(-T * 3, Math.min(T * 3, T / Math.tan(a / 2))); for (let j = 0; j < p.count; j++) if (p.getZ(j) < 0.001) { if (p.getX(j) < -L / 2 + 1e-4) p.setX(j, -L / 2 - e(f.a0)); else if (p.getX(j) > L / 2 - 1e-4) p.setX(j, L / 2 + e(f.a1)); } }
      const paint = own.mat ? mat(own.mat) : ext ? mat(['plaster', '#e9e0d0']) : feat ? mat(wet ? s.mats.tile : s.mats.feature) : M.wall, half = own.form ? W === 'mezza' : wet && !feat; add(g, [paint, cap], wall, 0, 0, z0 - T); cast(g.clone(), hold, 0, 0, z0 - T).scale.set(1 + 0.05 / L, 1 + 0.04 / H, 1); /* si accavalla al solaio: niente fili di luce negli spigoli */ if (slope(room)) { const lid = new THREE.Shape([[-L / 2 - T, top.a], ...(top.peak ? [[top.peak.x, top.peak.y]] : []), [L / 2 + T, top.b], [L / 2 + T, H0 + 0.02], [-L / 2 - T, H0 + 0.02]].map(p => new THREE.Vector2(...p))); cast(new THREE.ExtrudeGeometry(lid, { depth: T, bevelEnabled: false }), hold, 0, 0, z0 - T); }
      const K = new Kit();
      // tratti liberi della parete a una data altezza
      const spans = (y0, y1, m = 0.09) => { let a = [[-L / 2, L / 2]]; for (const h of holes) if (h.y1 > y0 && h.y0 < y1) a = a.flatMap(([p, q]) => [[p, Math.min(q, h.x - h.w / 2 - m)], [Math.max(p, h.x + h.w / 2 + m), q]].filter(([c, d]) => d - c > 0.02)); return a; };
      const sk = W === 'boiserie' || W === 'doghe' ? 0.16 : W === 'plain' ? 0.07 : 0.1, trim = W === 'panels' ? M.ceiling : M.trim;
      for (const [a, b] of spans(0, 0.1, 0.06)) K.box(b - a, sk, 0.018, trim, (a + b) / 2, 0, z0 + 0.009, 0.004);
      if (half) for (const [a, b] of spans(0, 1.18)) { K.box(b - a, 1.18, 0.012, mat(s.mats.tile), (a + b) / 2, 0, z0 + 0.005, 0.001); K.box(b - a, 0.02, 0.022, M.metal, (a + b) / 2, 1.18, z0 + 0.01, 0.004); }
      if (half) for (const h of glass) { const t = Math.min(1.18, h.y0 - 0.035); if (t > 0.05) K.box(h.w + 0.19, t, 0.012, mat(s.mats.tile), h.x, 0, z0 + 0.005, 0.001); }
      if (top.flat && (W === 'boiserie' || W === 'panels')) { K.box(L, 0.07, 0.05, M.ceiling, 0, H - 0.07, z0 + 0.025, 0.012); K.box(L, 0.03, 0.09, M.ceiling, 0, H - 0.03, z0 + 0.045, 0.01); }
      const frame = (a, b, y0, y1, m, t = 0.022, dep = 0.016) => { const w = b - a, x = (a + b) / 2; if (w < 0.16 || y1 - y0 < 0.16) return; K.box(w, t, dep, m, x, y0, z0 + dep / 2, 0.005); K.box(w, t, dep, m, x, y1 - t, z0 + dep / 2, 0.005); K.box(t, y1 - y0, dep, m, a + t / 2, y0, z0 + dep / 2, 0.005); K.box(t, y1 - y0, dep, m, b - t / 2, y0, z0 + dep / 2, 0.005); };
      if (W === 'boiserie') { const tm = paint; for (const [a, b] of spans(0, H, 0.14)) { K.box(b - a, 0.035, 0.028, tm, (a + b) / 2, 0.88, z0 + 0.014, 0.01); const n = Math.max(1, Math.round((b - a) / 1.05)), c = (b - a) / n; for (let j = 0; j < n; j++) { const p = a + j * c + 0.08, q = a + (j + 1) * c - 0.08; frame(p, q, 0.25, 0.8, tm); frame(p, q, 1.0, H - 0.2, tm); } } }
      if (W === 'panels' && (feat || own.form)) { for (const [a, b] of spans(0, H, 0.14)) { const n = Math.max(1, Math.round((b - a) / 0.8)), c = (b - a) / n; for (let j = 0; j < n; j++) { const p = a + j * c + 0.06, q = a + (j + 1) * c - 0.06; frame(p, q, 0.2, H - 0.18, M.metal, 0.01, 0.01); frame(p + 0.05, q - 0.05, 0.25, H - 0.23, M.metal, 0.005, 0.008); } } }
      if (W === 'doghe') { const top = 1.12; for (const [a, b] of spans(0, top + 0.05, 0.1)) { K.box(b - a, top, 0.012, M.trim, (a + b) / 2, 0, z0 + 0.006, 0.001); K.box(b - a, 0.05, 0.04, M.trim, (a + b) / 2, top, z0 + 0.02, 0.012); const n = Math.max(1, Math.round((b - a) / 0.11)); for (let j = 0; j < n; j++) K.box((b - a) / n - 0.008, top - 0.16, 0.014, M.trim, a + (j + 0.5) * (b - a) / n, 0.16, z0 + 0.018, 0.005); } }
      if (W === 'perlinato') { const n = Math.floor(H / 0.16), c = H / n; for (let j = 0; j < n; j++) for (const [a, b] of spans(j * c, (j + 1) * c, 0.1)) { const q = soft(b - a, c - 0.006, 0.02, 0.006), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) + j * 0.37, u.getX(i) + j * 0.53); K.add(q, own.mat || own.form ? paint : feat ? M.wood : M.trim, (a + b) / 2, j * c + c / 2, z0 + 0.012); } }
      if (W === 'slats' && (own.form || this.slats(k))) { const n = Math.floor(L / 0.062); for (let j = 0; j < n; j++) { const x = -L / 2 + (j + 0.5) * L / n; let y = 0; for (const h of holes) if (Math.abs(x - h.x) < h.w / 2 + 0.09) y = h.y1 + 0.09; if (H - y > 0.05) K.box(0.034, H - y, 0.03, M.wood, x, y, z0 + 0.024, 0.005); for (const h of glass) if (h.y0 > 0.2 && Math.abs(x - h.x) < h.w / 2 + 0.09) K.box(0.034, h.y0 - 0.06, 0.03, M.wood, x, 0, z0 + 0.024, 0.005); } const bg = mat(['matte', '#3b2c20']); for (const [a, b] of spans(0, H, 0.09)) K.box(b - a, H, 0.008, bg, (a + b) / 2, 0, z0 + 0.005, 0.001); for (const h of holes) K.box(h.w + 0.18, H - h.y1 - 0.09, 0.008, bg, h.x, h.y1 + 0.09, z0 + 0.005, 0.001); for (const h of glass) if (h.y0 > 0.2) K.box(h.w + 0.18, h.y0 - 0.06, 0.008, bg, h.x, 0, z0 + 0.005, 0.001); }
      for (const h of doors) { if (h.open) { K.box(h.w, 0.012, T, M.floor || M.stone, h.x, -0.008, z0 - T / 2, 0.002); const v = add(new THREE.PlaneGeometry(h.w, h.y1), new THREE.MeshBasicMaterial({ map: beyondTexture(), color: this.night ? '#57483a' : this.dusk ? '#e2bb9c' : '#ffffff' }), wall, h.x, h.y1 / 2, z0 - T + 0.01); v.receiveShadow = false; this.beyonds.push(v); continue; } const dm = 'door' in this.look ? (s.forms.door === 'legno' ? M.wood : M.trim) : W === 'slats' || W === 'panels' || s.forms.door === 'legno' ? M.wood : M.trim, tm = W === 'panels' && !('door' in this.look) ? M.metal : s.forms.win === 'ferro' ? M.trim : dm; const barn = h.slide === 2 && !h.out, zd = barn ? z0 + 0.045 : h.slide === 1 ? z0 - T / 2 : h.out ? z0 - T + 0.03 : z0 - 0.05, zf = zd + 0.024, yh = barn ? h.y1 + 0.04 : h.y1; if (!barn) { for (const a of [-1, 1]) K.box(0.07, h.y1 + 0.07, 0.03, tm, h.x + a * (h.w / 2 + 0.03), 0, z0 + 0.012, 0.006); K.box(h.w + 0.13, 0.07, 0.03, tm, h.x, h.y1, z0 + 0.012, 0.006); }
        const lw = barn ? h.w + 0.08 : h.w; K.box(lw - 0.006, yh - 0.006, 0.045, dm, h.x, 0.002, zd, 0.004); if (barn) { K.box(h.w * 2 + 0.1, 0.035, 0.016, M.metal, h.x + h.e * h.w / 2, yh + 0.05, z0 + 0.03, 0.004); for (const a of [-1, 1]) K.box(0.035, 0.12, 0.012, M.metal, h.x + a * h.w * 0.32, yh - 0.03, zf + 0.004, 0.004); } const fr = (a, b, c, d) => { for (const [ww, hh, x, y] of [[b - a, 0.02, (a + b) / 2, c], [b - a, 0.02, (a + b) / 2, d], [0.02, d - c, a, c], [0.02, d - c, b, c]]) K.box(ww, hh, 0.014, W === 'panels' ? M.metal : dm, x, y, zf, 0.005); }; if (W === 'boiserie' || W === 'panels') { fr(h.x - h.w / 2 + 0.13, h.x + h.w / 2 - 0.13, 0.2, 0.85); fr(h.x - h.w / 2 + 0.13, h.x + h.w / 2 - 0.13, 1.05, h.y1 - 0.16); }
        if (h.slide) K.box(0.035, barn ? 0.3 : 0.16, 0.012, M.metal, h.x - h.e * (h.w / 2 - 0.08), barn ? 0.9 : 0.96, zf + (barn ? 0.012 : 0), 0.005); else { K.add(cyl(0.01, 0.01, 0.05, 12), M.metal, h.x - h.e * (h.w / 2 - 0.08), 1.02, zd + 0.05, PI / 2); K.box(0.13, 0.02, 0.018, M.metal, h.x - h.e * (h.w / 2 - 0.135), 1.01, zd + 0.076, 0.007); } }
      for (const h of glass) { const iron = s.forms.win === 'ferro', fm = iron ? M.metal : 'win' in this.look ? (s.forms.win === 'legno' ? M.wood : M.trim) : W === 'slats' || s.forms.win === 'legno' ? M.wood : W === 'panels' ? M.metal : M.trim, f = 0.05, y = h.y0, hh = h.y1 - h.y0, n = Math.max(2, Math.round(h.w / (iron ? 0.55 : 0.85)));
        K.box(h.w, f, 0.06, fm, h.x, y, z0 - 0.07); K.box(h.w, f, 0.06, fm, h.x, h.y1 - f, z0 - 0.07); for (let j = 0; j <= n; j++) K.box(j % n ? 0.05 : f, hh, 0.055, fm, h.x - h.w / 2 + f / 2 + j * (h.w - f) / n, y, z0 - 0.07); if (iron || W === 'boiserie' || s.forms.win === 'inglese') for (let j = 1; j < 4; j++) K.box(h.w, 0.022, 0.03, fm, h.x, y + hh * j / 4, z0 - 0.07);
        if (h.way) { K.box(0.022, 0.22, 0.03, M.metal, h.x + (h.w / n) / 2 - 0.06, 0.95, z0 - 0.03, 0.008); K.box(h.w, 0.012, T, M.stone, h.x, 0.004, z0 - T / 2, 0.003); } else K.box(h.w + 0.06, 0.035, T + 0.05, W === 'panels' ? M.stone : M.trim, h.x, y - 0.035, z0 - T / 2 + 0.03, 0.008);
        const sm = add(new THREE.PlaneGeometry(h.w, hh), new THREE.MeshBasicMaterial(ext ? { color: '#2b3338' } : wet ? { color: this.night ? '#27324a' : '#e4eef2' } : { map: skyTexture(this.night) }), wall, h.x, y + hh / 2, z0 - T + 0.012); sm.receiveShadow = false; if (!ext) this.skyMeshes.push(sm); const su = sm.geometry.attributes.uv; for (let j = 0; j < 4; j++) su.setXY(j, 0.2 + su.getX(j) * h.w / 9, 0.12 + su.getY(j) * 0.62);
        if (h.soft) this.drapes(K, { ...h, wall: k }, z0, H, M, L); const sky = !ext && this.skies[this.skyMeshes.length - 1]; if (sky) { sky.width = h.w; sky.height = hh; sky.position.set(h.x, y + hh / 2, z0 + 0.02); sky.rotation.set(0, PI, 0); hold.add(sky); } if (this.winInfo.none || h.w > this.winInfo.w) this.winInfo = { k, x: h.x, w: h.w, y0: y, y1: h.y1, z0 }; }
      this.wallDecor(k, wall, z0, L, H, holes, s, over);
      { const g = tmp(K.done()); wall.add(g); if (!top.flat) this.tuck(g); } wall.userData.holes = holes;
      // ombre morbide negli spigoli
      const em = this.edgeMat || (this.edgeMat = new THREE.MeshBasicMaterial({ map: null, alphaMap: null, color: '#1a0f08', transparent: true, opacity: 0.26, depthWrite: false })); if (!em.map) { em.map = edgeTexture(); em.map.colorSpace = ''; }
      const e1 = add(new THREE.PlaneGeometry(L, 0.55), em, wall, 0, 0.004, z0 + 0.275); e1.rotation.x = -PI / 2; const e2 = add(new THREE.PlaneGeometry(L, 0.32), em, wall, 0, 0.16, z0 + 0.004); for (const e of [e1, e2]) { e.receiveShadow = false; e.renderOrder = 1; e.raycast = () => {}; }
      for (const a of [-1, 1]) { const he = Math.max(0.1, (a < 0 ? top.a : top.b) - 0.02), e = add(new THREE.PlaneGeometry(he, 0.45), em, wall, a * (L / 2 - 0.225), he / 2, z0 + 0.004); e.rotation.z = a * PI / 2; e.receiveShadow = false; e.renderOrder = 1; e.raycast = () => {}; }
      if (top.flat) { const e3 = add(new THREE.PlaneGeometry(L, 0.4), em, wall, 0, H - 0.2, z0 + 0.005); e3.rotation.z = PI; e3.receiveShadow = false; e3.raycast = () => {}; }
    }
    // pilastri: da terra al soffitto, del colore delle pareti se non se ne sceglie un altro
    this.posts = new THREE.Group(); this.root.add(this.posts); for (const q of room.pil || []) if (q.st) { const g = tmp(stairs(q, H, M)); g.position.set(q.x, 0, q.z); g.rotation.y = q.rot || 0; this.root.add(g); this.tuck(g); } else { const K = new Kit(), m = this.look.post ? mat(this.look.post) : ext ? mat(['plaster', '#e9e0d0']) : M.wall, sk = wet || open ? 0 : 0.08; if (q.round) { K.add(cyl(q.w / 2, q.w / 2, H - 0.002, 56), m, 0, H / 2, 0); if (sk) K.add(cyl(q.w / 2 + 0.012, q.w / 2 + 0.012, sk, 56), M.trim, 0, sk / 2, 0); } else { K.box(q.w, H - 0.002, q.d, m, 0, 0, 0, 0.003); if (sk) K.box(q.w + 0.024, sk, q.d + 0.024, M.trim, 0, 0, 0, 0.004); } const g = tmp(K.done()); g.position.set(q.x, 0, q.z); g.rotation.y = q.rot || 0; g.userData.post = q; this.posts.add(g); }
  }
  slats(k) { const b = this.backWalls(); return b.length ? b.includes(k) : k === this.plan.focal; }
  // le pareti dietro ai divani, quando i divani vi sono accostati
backWalls() { return this.plan.items.filter(i => i.kind === 'sofa' || i.kind === 'corner').map(m => wallOf(this.room, m, 1.02)).filter(f => f && !hasWindow(this.room, f.i)).map(f => f.i); }
  drapes(K, h, z0, H, M, L) {
    this.curtained = true;
    const top = Math.min(H - 0.05, h.y1 + 0.16), z = z0 + 0.09, c = this.cloth, f = frames(this.room)[h.wall], warm = this.plan.items.filter(i => i.kind === 'radiator' && i.h < top - 0.6).map(i => [...toLocal(f, i.x, i.z), i]).filter(([, z, i]) => z > 0 && z < 0.3 && Math.cos(i.rot - f.rot) > 0.97);
    for (const a of [-1, 1]) {
      const w = Math.min(0.42, h.w * 0.17 + 0.12), n = Math.round(w / 0.012), g = new THREE.PlaneGeometry(w, top - 0.015, n, 10), p = g.attributes.position, u = g.attributes.uv; let xc = h.x + a * (h.w / 2 + 0.02); xc = Math.max(-L / 2 + w / 2 + 0.01, Math.min(L / 2 - w / 2 - 0.01, xc));
      const heat = Math.max(0, ...warm.filter(([x, , i]) => Math.abs(x - xc) < (i.w + w) / 2).map(([, , i]) => i.h)), low = heat ? heat + 0.06 : 0.015; if (heat) { for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) * (top - low) / (top - 0.015)); } // sopra un termosifone la tenda si ferma prima
      for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), q = 0.5 - y / (top - low); p.setXYZ(j, x * (1 + 0.1 * q), y, Math.sin(x * 78 + a) * (0.03 + 0.012 * q) + Math.sin(x * 31) * 0.01); u.setXY(j, x * 2.2, y); } g.computeVertexNormals(); K.add(g, c, xc, (top + low) / 2, z);
    }
    const r = Math.min(h.w / 2 + 0.28, L / 2 - 0.02); K.add(cyl(0.011, 0.011, r * 2, 14), M.metal, Math.max(-L / 2 + r, Math.min(L / 2 - r, h.x)), top + 0.005, z, 0, 0, PI / 2);
  }
  /** quadri, specchi e televisori: posti automatici che seguono i mobili, ritoccabili uno per uno, piu' quelli appesi a mano */
  wallDecor(k, wall, z0, L, H0, holes, s, over = () => H0) {
    const { plan, type, look } = this, f = frames(this.room)[k], W = this.face[k], occ = this.busy[k] = holes.map(h => [h.x - h.w / 2 - (h.y0 ? 0.35 : 0.12), h.x + h.w / 2 + (h.y0 ? 0.35 : 0.12)]), local = plan.items.filter(i => Math.cos(i.rot - f.rot) > 0.97).map(i => { const [x, z] = toLocal(f, i.x, i.z); return { i, x, z }; }), pics = look.art || {};
    for (const { i, x, z } of local) if (['bookcase', 'wardrobe', 'column', 'kitchen', 'shower', 'radiator', 'standmirror', 'ladder', 'screen', ...HIGH].includes(i.kind) && z < 0.6 && !(i.kind === 'radiator' && i.h < 1.05)) occ.push([x - i.w / 2 - 0.05, x + i.w / 2 + 0.05]);
    let extra = 0; for (const q of this.room.pil || []) { const [x, z] = toLocal(f, q.x, q.z), e = Math.max(q.w, q.d) / 2; if (z < e + 0.3 && Math.abs(x) < L / 2 + e) { extra++; occ.push([x - e - 0.06, x + e + 0.06]); } }
    const H = H0, clear = (x, w) => over(x, w) > 1.95 && x - w / 2 > -L / 2 + 0.05 && x + w / 2 < L / 2 - 0.05 && !occ.some(([a, b]) => x + w / 2 > a && x - w / 2 < b), depth = z0 + (W === 'slats' ? 0.045 : ['boiserie', 'perlinato', 'doghe', 'panels'].includes(W) ? 0.022 : 0.004);
    const hang = (o, x, y, w) => { o.position.set(x, y, depth); o.traverse(q => { q.userData.tmp = true; }); wall.add(o); if (w) occ.push([x - w / 2 - 0.1, x + w / 2 + 0.1]); return o; };
    const late = []; /** x e' il centro, y la base; pics[key] contiene solo cio' che e' stato cambiato */
    const put = (key, x, y, w, h, seed, type0 = 'art', form, lit) => { const H = over(x, w); if (H < 0.8) return;
      const c = pics[key] || {}, r = c.ratio, A = w * h, cy = y + h / 2; const q = { key, k, type: c.type || type0, x0: x, y0: cy, L, H, auto: true }; if (c.off) { this.hung.push({ ...q, off: true }); return; }
      if (r) { w = Math.sqrt(A * r); h = w / r; } const z = Math.min(c.s || 1, (H - 0.3) / h, (L - 0.1) / w); w *= z; h *= z; q.x = Math.max(-L / 2 + w / 2 + 0.03, Math.min(L / 2 - w / 2 - 0.03, x + (c.dx || 0))); q.y = Math.max(h / 2 + 0.1, Math.min(H - h / 2 - 0.05, cy + (c.dy || 0)));
      if (q.type === 'lamp') { const a = APPLIQUE.find(v => v[0] === c.form) || APPLIQUE[0]; w = a[2] * (c.s || 1); h = a[3] * (c.s || 1); q.x = Math.max(-L / 2 + w / 2 + 0.03, Math.min(L / 2 - w / 2 - 0.03, x + (c.dx || 0))); q.y = Math.max(h / 2 + 0.1, Math.min(H - h / 2 - 0.05, cy + (c.dy || 0))); }
      Object.assign(q, { w, h, seed: c.seed ?? seed, form: c.form || (q.type === 'lamp' ? 'cilindro' : null) || (q.type === type0 && form) || (q.type === 'mirror' ? 'tondo' : s.forms.art), cols: s.art.map((v, n) => (c.cols && c.cols[n]) || v), frame: c.frame || (q.type !== 'art' || s.forms.frame === 'metallo' ? s.mats.metal : s.mats.wood), photo: c.photo });
      const o = q.type === 'lamp' ? applique(q.form, w, h, s, c.frame, c.shade) : q.type === 'mirror' ? mirror(w, h, q.form, s, c.frame, lit) : picture(w, h, { ...s, art: q.cols, forms: { ...s.forms, art: q.form } }, q.seed, c.frame, c.photo && this.on.photo(c.photo)); hang(o, q.x, q.y - h / 2, 0); if (key[0] === '+' || c.dx || c.dy) o.position.z += 0.012 * (1 + late.length); if (key[0] === '+' || c.dx) late.push([q.x - w / 2, q.x + w / 2]); o.userData.hung = q; this.hung.push(q); q.o = o;
    };
    const rays = s.forms.mirror, near = (n, i) => n + (plan.items.filter(o => o.kind === i.kind).indexOf(i) || '');
    for (const { i, x, z } of local) {
      if (z < 0 || z > (i.kind === 'bed' ? 1.3 : i.kind === 'sofa' || i.kind === 'corner' ? 1.5 : 0.75)) continue;
      if (i.kind === 'sofa' && !this.backWalls().includes(k)) continue; const own = (x, w) => occ.push([x - w / 2 - 0.1, x + w / 2 + 0.1]);
      if (i.tv && i.kind === 'media') { for (const w of [Math.min(1.7, i.w * 0.72), 1.1, 0.9]) if (clear(x, w)) { hang(television(w, s), x, i.h + 0.24, w).userData.item = i; break; } }
      else if (i.kind === 'vanity') { const w = i.w > 1.35 && rays !== 'raggi' ? i.w * 0.86 : Math.min(0.9, i.w * 0.8), r = Math.min(0.42, i.w * 0.4) * 2; if (rays && rays !== 'quadro' && i.w <= 1.35) { if (clear(x, r)) { put(near('vanity', i), x, 1.55 - r / 2, r, r, 1, 'mirror', rays); own(x, 0); } } else if (clear(x, w)) { put(near('vanity', i), x, 1.14, w, 0.85, 1, 'mirror', 'quadro', true); own(x, 0); } }
      else if (i.kind === 'bed') { const w = Math.min(1.2, i.w * 0.66); if (this.room.h > 2.45 && clear(x, w)) { put(near('bed', i), x, i.h + 0.28, w, w * 0.5, k + 4); own(x, w); } }
      else if (i.kind === 'sideboard' || i.kind === 'dresser') { if (['raggi', 'quadro'].includes(rays) && clear(x, 0.9)) { const r = rays === 'raggi' ? 0.48 : 0.4; put(near(i.kind, i), x, 1.62 - r, r * 2, r * 2, 1, 'mirror', rays === 'raggi' ? 'raggi' : 'tondo'); own(x, 0.9); } else { const w = Math.min(1.1, i.w * 0.6); if (clear(x, w)) { put(near(i.kind, i), x, Math.max(1.18, i.h + 0.4), w, w * 0.72, k + 1); own(x, w); } } }
      else if (i.kind === 'sofa' || i.kind === 'corner') { const V0 = Math.min(1.9, i.w * 0.72); if (V0 > 1.3 && clear(x, V0)) { const w = (V0 - 0.14) / 2; for (const a of [-1, 1]) put(near('sofa' + (a < 0 ? 'A' : 'B'), i), x + a * (w + 0.14) / 2, 1.16, w, Math.min(w * 1.28, H - 1.5), k * 3 + a + 2); occ.push([x - V0 / 2, x + V0 / 2]); } else for (const w of [1.05, 0.7]) if (clear(x, w)) { put(near('sofaC', i), x, 1.2, w, w * 0.75, k + 3); own(x, w); break; } }
      else if (i.kind === 'pouf' || i.kind === 'dining') { if (clear(x, 1)) { put(near(i.kind, i), x, 1.05, 0.9, 1.1, k + 6); own(x, 0.9); } }
    }
    // nessuna parete grande resta spoglia; in facciata basta una luce
    if (this.room.use === 'balcone') { for (const x of [0, L / 3, -L / 3, L / 2 - 0.3, 0.3 - L / 2]) if (clear(x, 0.3)) { put('facciata' + k, x, 1.75, 0.12, 0.3, 1, 'lamp'); occ.push([x - 0.2, x + 0.2]); break; } } else if (type !== 'bagno' && !this.plan.bare && occ.length === holes.length + extra) for (const x of [0, L / 4, -L / 4]) if (clear(x, 1.5)) { put('muro' + k, x, 1.15, 1.3, 0.92, k + 9); occ.push([x - 0.75, x + 0.75]); break; }
    // quelli appesi a mano per ultimi: non spostano gli altri
    for (const key in pics) if (key[0] === '+' && pics[key].k === k) { const c = pics[key]; put(key, c.x, c.y, c.w, c.h, c.n || 1, c.t); this.hung[this.hung.length - 1].auto = false; }
    occ.push(...late);
  }
  /** centro di un tratto libero della parete k, per appendere qualcosa largo w */
  gapOn(k, w) { const L = frames(this.room)[k].L, occ = this.busy[k] || []; let best = null; for (let x = -L / 2 + w / 2 + 0.08; x <= L / 2 - w / 2 - 0.08; x += 0.1) if (!occ.some(([a, b]) => x + w / 2 > a - 0.06 && x - w / 2 < b + 0.06) && (best === null || Math.abs(x) < Math.abs(best))) best = x; return best; }
  furnish(animate) {
    const { plan } = this, blob = (w, d, round, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTexture(round), color: '#150b05', transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -PI / 2; m.renderOrder = 2; m.raycast = () => {}; m.userData.tmp = true; return m; };
    const list = plan.items.filter(i => i.kind !== 'chaise'), t0 = performance.now();
    list.forEach((i, n) => {
      const g = new THREE.Group(), p = this.piece(i); g.add(p); g.position.set(i.x, 0, i.z); g.rotation.y = i.rot; g.userData.item = i; g.userData.wall = ['bookcase', 'wardrobe', 'column', 'kitchen', 'shower'].includes(i.kind) || [...HIGH, 'radiator', 'vent'].includes(i.kind) && i.h + (i.up || 0) > 1.1 ? wallOf(this.room, i, 0.3) : null; if (i.kind === 'shower') g.userData.side = wallOf(this.room, { x: i.x, z: i.z, w: i.d, d: i.w, rot: i.rot - (i.end || 1) * PI / 2 }, 0.3); this.root.add(g); this.groups.push(g);
      const soft_ = i.kind === 'rug' || i.kind === 'mat' || i.up ? 0 : ['lamp', 'chair', 'dining', 'side', 'stool', 'desk', 'bench', 'radiator', 'wc', 'bidet', 'basket'].includes(i.kind) ? 0.24 : ['coffee', 'media', 'sideboard'].includes(i.kind) ? 0.34 : 0.46; let b;
      if (soft_) { b = blob(i.w * 1.2 + 0.08, i.d * 1.2 + 0.08, i.round || ['armchair', 'plant', 'pouf', 'lamp', 'side', 'stool', 'basket', 'wc', 'bidet'].includes(i.kind), soft_); b.position.y = 0.0195 + n * 1e-4; g.add(b); if (i.kind === 'corner') { const q = blob((i.full - i.w) * 1.3, i.cd * 1.2, false, 0.55); q.position.set(-i.chaise * i.full / 2, 0.0192, i.cd / 2 - i.d / 2); g.add(q); } }
      else { b = blob(i.w * 1.06, i.d * 1.06, i.round, 0.4); b.position.y = 0.0015; g.add(b); }
      if (animate) { const d = i.kind === 'rug' ? 0 : 60 + n * 45; p.visible = false; b.visible = false; this.anims.push({ t0: t0 + d, d: 620, f: t => { p.visible = b.visible = true; const e = ease(t); p.position.y = (1 - e) * 0.35; p.scale.setScalar(0.9 + 0.1 * e); b.material.opacity = (soft_ || 0.4) * e; this.shadows(); } }); }
    });
    this.ceilings(); this.wire();
  }
  /** lampade a soffitto: quella dello stile piu' le altre aggiunte a mano */
  ceilings() {
    const { plan } = this, H0 = this.room.h, key = plan.items.find(i => i.kind === 'island') || plan.items.find(i => i.kind === 'dining') || plan.items.find(i => i.kind === 'coffee') || { x: this.heart[0], z: this.heart[1] }, H = this.look.hang || {}; this.hangs = []; if (this.room.use === 'balcone' && !this.room.ver) { this.hang = null; return; }
    for (const q of [{ id: 'hang', x: key.x, z: key.z, ...H }, ...(this.look.lamps || [])]) {
      if (q.off) continue; let { x, z } = q; if (!inside(this.room.poly, x, z)) [x, z] = this.heart; const tall = roofAt(this.room, x, z), t = plan.items.find(i => (i.kind === 'dining' || i.kind === 'island') && Math.hypot(i.x - x, i.z - z) < Math.max(i.w, i.d) / 2), room = t ? tall - 1.55 : Math.min(tall - 2.02, 0.9);
      const style = q.model || (this.type === 'bagno' || room <= 0.36 ? 'disco' : null), flat = FLUSH.includes(style), drop = flat ? 0.14 : Math.max(0.37, Math.min(q.drop || Math.max(0.4, room), tall - 1.4)), i = { kind: 'ceiling', w: 0.8, d: 0.8, h: drop, real: drop, drop, id: 'ceiling', lid: q.id, ...(style ? { model: style } : {}), ...(q.mats ? { mats: q.mats } : {}), ...(plan.finishes && plan.finishes.ceiling ? { finish: plan.finishes.ceiling } : {}) }, g = new THREE.Group(), { lid, ...bare } = i; void lid;
      g.add(this.piece(bare)); g.position.set(x, tall, z); g.rotation.y = (q.turn || 0) + (t ? t.rot : frames(this.room)[plan.focal].rot); g.userData.item = i; this.root.add(g); this.groups.push(g); this.hangs.push(g);
    } this.hang = this.hangs[0] || null;
  }
  lampOf(lid) { const g = this.hangs.find(q => q.userData.item.lid === lid); return g ? g.userData.item : null; }
  /** elenco di tutto cio' che fa luce, con i faretti e le strisce LED */
  wire() {
    const { look, room } = this, tall = room.h, F = frames(room), K = {}, n0 = this.hangs.length; this.lux = []; this.strips = []; const used = new Set();
    this.hangs.forEach(g => { const i = g.userData.item, p = g.position; this.plug(i.lid, this.name(i), g, { group: 'alto', power: n0 > 1 ? 14 / (n0 + 0.6) : 11, dist: 14, at: [p.x, Math.max(1.3, p.y - Math.max(0.3, i.drop) - 0.12), p.z], item: i }); });
    for (const g of this.groups) { const i = g.userData.item; if (i.kind === 'ceiling') continue; K[i.kind] = (K[i.kind] || 0) + 1; const key = i.kind + (K[i.kind] - 1 || ''), l = g.children[0].userData.light, name = this.name(i), wax = i.top === 'candele' || i.kind === 'lanterns'; if (i.kind === 'lamp') this.plug(key, name, g, { force: !!i.pro, item: i, power: 4.5, dist: 8, at: l && g.localToWorld(V(...l)).toArray() }); else if (i.kind === 'kitchen') this.plug(key, 'Luce sotto i pensili', g, { item: i, group: 'lavoro', power: 1.5, dist: 3.5, many: 2, shift: [0, -0.12, 0.16] }); else this.plug(key, wax ? (i.kind === 'lanterns' ? name : 'Candele') : 'Lume: ' + name.toLowerCase(), g, { item: i, power: wax ? 0.5 : 1.7, dist: wax ? 2.5 : 4.5, shift: [0, wax ? 0.05 : 0.02, 0] }); used.add(key); }
    for (const q of this.hung) if (q.o) { if (q.type === 'lamp') this.plug('a' + q.key, 'Applique', q.o, { hung: q.key, power: 2.6, dist: 5, shift: [0, 0, 0.12] }); else this.plug('a' + q.key, 'Luce dello specchio', q.o, { hung: q.key, group: 'lavoro', power: 2.6, dist: 4.5, shift: [0, -0.05, 0.15] }); } for (const t of new Set(this.lux.map(q => q.name))) { const a = this.lux.filter(q => q.name === t); if (a.length > 1) a.forEach((q, n) => { q.name += ' ' + (n + 1); }); }
    // faretti
    const S = look.spots || (look.light && look.light.spots ? { n: 6 } : null); this.spotG = null; this.spotAt = [];
    if (S && S.n) { this.spotAt = (S.list && S.list.length === S.n && S.list.every(p => inside(room.poly, ...p)) ? S.list : layout(room.poly, S.n)); const k = new Kit(); for (const [x, z] of this.spotAt) spotBody(k, S.model, x, tall, z); const g = k.done(); g.traverse(o => { o.userData.tmp = true; o.castShadow = false; }); this.root.add(g); this.tuck(g, true); this.spotG = g; this.plug('punti', this.spotAt.length + ' faretti', g, { group: 'punti', power: 34 / Math.sqrt(this.spotAt.length + 3), many: 0.32 * this.spotAt.length }); this.lux[this.lux.length - 1].at = this.spotAt.map(([x, z]) => V(x, roofAt(room, x, z) - (S.model === 'cilindro' ? 0.13 : 0.02), z)); }
    // strisce LED: filo luminoso piu' alone; pesano poco e si vedono come luce radente
    const D = look.led || {}, line = (key, w, h, d, p, ...a) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.glowOf(key)); o.position.set(...a); o.userData.tmp = true; o.raycast = () => {}; p.add(o); this.strips.push(o); return o; }, veil = (key, kind, g, p, x, y, z, rx = 0) => { if (!g) return; const o = new THREE.Mesh(g, this.glowOf(key, kind)); o.position.set(x, y, z); o.rotation.x = rx; o.userData.tmp = true; o.renderOrder = 3; o.raycast = () => {}; p.add(o); }, holes = w => w.userData.holes || [], up = (y0, h) => (x, y) => [0.5, (y - y0) / h], down = (y1, h) => (x, y) => [0.5, (y1 - y) / h], ring = (key, name, power, y) => this.lux.push({ key, name: 'LED: ' + name, group: 'led', power: power * (this.ledK = Math.min(1, Math.abs(area(room.poly)) / 20) ** 0.8), dist: 7, at: [V(this.heart[0], y, this.heart[1])], led: true });
    if (D.cove && !slope(room)) { this.walls.forEach((w, k) => { const L = F[k].L, y = tall - 0.03; if (L < 0.2) return; line('cove', L - 0.02, 0.018, 0.022, w, 0, y, 0.05); veil('cove', 'wash', patches(panes(L, tall - 1.5, y, holes(w)), down(y, 1.5)), w, 0, 0, 0.036); veil('cove', 'wash', patches([[-L / 2, 0, L / 2, 0.8]], up(0, 0.8)), w, 0, tall - 0.006, 0, PI / 2); }); ring('cove', 'soffitto', 4, tall - 0.35); }
    if (D.skirt) { this.walls.forEach((w, k) => { const L = F[k].L, low = panes(L, 0.115, 0.62, holes(w)); for (const [a, b, c] of low) if (b < 0.12) line('skirt', c - a - 0.004, 0.01, 0.012, w, (a + c) / 2, 0.115, 0.026); veil('skirt', 'wash', patches(low, up(0.115, 0.5)), w, 0, 0, 0.035); veil('skirt', 'wash', patches(low.filter(q => q[1] < 0.12).map(([a, , c]) => [a, -0.7, c, 0]), (x, y) => [0.5, -y / 0.7]), w, 0, 0.0225, 0, -PI / 2); }); ring('skirt', 'battiscopa', 1.4, 0.4); }
    if (D.furn) { let n = 0; for (const g of this.groups) { const i = g.userData.item; if (!['bed', 'media', 'sideboard', 'sofa', 'corner', 'vanity', 'dresser', 'island', 'kitchen', 'nightstand', 'wardrobe', 'column'].includes(i.kind)) continue; n++; const L = i.kind === 'corner', w = L ? i.full : i.w, d = L ? i.cd : i.d, p = g.localToWorld(V(L ? -i.chaise * (i.full - i.w) / 2 : 0, 0, L ? (i.cd - i.d) / 2 : 0)), h = pool(room.poly, p.x, p.z, i.rot, w + 0.9, d + 0.9); if (!h) continue; veil('furn', 'halo', h, this.root, p.x, 0.0235 + n * 2e-4, p.z, -PI / 2); this.root.children[this.root.children.length - 1].rotation.set(-PI / 2, 0, i.rot); } if (n) ring('furn', 'sotto i mobili', 1.6, 0.3); }
    if (D.back) { let n = 0; const aura = (k, x, y, w, h) => { const L = F[k].L, c = [Math.max(-L / 2, x - w / 2), Math.max(0, y - h / 2), Math.min(L / 2, x + w / 2), Math.min(tall, y + h / 2)]; veil('back', 'halo', patches([c], (u, v) => [(u - x) / w + 0.5, (v - y) / h + 0.5]), this.walls[k], 0, 0, 0.034); n++; };
      this.walls.forEach((w, k) => { for (const o of [...w.children]) if (o.userData.item && o.userData.item.kind === 'media') { const b = new THREE.Box3(); o.traverse(q => { if (q.isMesh) { q.geometry.computeBoundingBox(); b.union(q.geometry.boundingBox); } }); const z = b.getSize(V()); aura(k, o.position.x, o.position.y + z.y / 2 + b.min.y, z.x + 1, z.y + 1); } });
      for (const g of this.groups) { const i = g.userData.item, f = i.kind === 'bed' && wallOf(room, i, 0.4); if (f) aura(f.i, toLocal(f, i.x, i.z)[0], i.h * 0.62, i.w + 0.95, i.h + 0.8); } if (n) ring('back', this.type === 'camera' ? 'testiera' : 'dietro la TV', 1.8, 1.2); }
  }
  placeLights() {
    const { room, box: b } = this, R = Math.hypot(b.w, b.d), y = new THREE.Euler(0, frames(room)[this.winInfo.k].rot, 0), f0 = frames(room)[this.winInfo.k];
    const dir = V(0.42, 0.66, -1).applyEuler(y).normalize(), [ax, az] = toWorld(f0, this.winInfo.x, 1.2), aim = V(ax, Math.max(0.4, (this.winInfo.y0 || 0) * 0.7), az); this.sunBase = { aim, dir, R }; this.sun.target.position.copy(aim);
    const c = this.sun.shadow.camera; Object.assign(c, { left: -R * 0.75, right: R * 0.75, top: R * 0.75, bottom: -R * 0.75, near: 0.5, far: R * 2.4 + 8 }); c.updateProjectionMatrix();
    // luce zenitale diffusa: deve ignorare soffitto e pareti, quindi parte da dentro la stanza
    this.fill.position.set(0.12, room.h - 0.06, 0.09); this.fill.target.position.set(0, 0, 0); const f = this.fill.shadow.camera; Object.assign(f, { left: -R / 2 - 0.4, right: R / 2 + 0.4, top: R / 2 + 0.4, bottom: -R / 2 - 0.4, near: 0.01, far: room.h + 1 }); f.updateProjectionMatrix();
  }

  /* ---------- tutta la casa ---------- */
  /** le stanze insieme: ognuna ha la sua scena, con le sue luci e le sue finestre, e si disegna nello stesso quadro.
      `list` = [{type, room, plan, style, look, photo}]; ogni stanza e' girata a quarti perche' mostri il suo lato migliore */
  setHouse(list) { const joint = list.every(q => q.at), knife = { value: CUT }; this.mount(list.map(q => this.roomIn(q, joint, knife)), list, joint, knife); }
  /** come setHouse, ma una stanza alla volta: la pagina resta viva e quella sullo schermo rimane finche' la nuova non e' pronta.
      Rende false se nel frattempo `alive()` e' diventato falso */
  async setHouseSoft(list, alive = () => true) {
    const joint = list.every(q => q.at), knife = { value: CUT }, rooms = []; for (const q of list) { rooms.push(this.roomIn(q, joint, knife)); await pause(); if (!alive()) { this.scrap(rooms); return false; } }
    await this.warm(rooms, alive); if (!alive()) { this.scrap(rooms); return false; } for (const m of rooms) m.setNight(this.night); this.mount(rooms, list, joint, knife); return true;
  }
  /** una stanza della casa, con scena e luci sue */
  roomIn(q, joint, knife) {
    const m = Object.create(this), S = this, A = PI / 4, G = 1.5, cell = { soggiorno: [-1, -1], cucina: [-1, 1], camera: [1, -1], bagno: [1, 1] }; Object.assign(m, { rooms: null, mode: 'orbit', scene: new THREE.Scene(), root: new THREE.Group(), cache: new Map(), anims: [], walls: [], groups: [], hangs: [], lux: [], edit: false, sel: null, cloth: null, styleKey: q.style.key, cam: new THREE.PerspectiveCamera(), on: { look: () => q.look, photo: q.photo }, life: { on: false, near() {}, cast() {}, reset() {} }, meas: { draw() {} }, fit() {}, night: this.night });
    m.shadows = () => { for (const l of [m.sun, m.fill, m.bulb]) l.shadow.needsUpdate = true; m.stale = true; S.dirty = true; }; m.scene.environment = this.env; if (joint) { m.T = 0.05; m.cut = true; } m.lights(); m.sun.shadow.mapSize.set(1024, 1024); m.setRoom(q.room, q.style, q.plan, { animate: false });
    // materiali propri: condivisi con altre luci costringerebbero a ricontrollarli a ogni passaggio
    if (joint) { const low = new Map(); [...m.walls, m.posts].forEach(w => { if (!w.userData.rail || w.userData.glaz) w.traverse(o => { if (!o.isMesh) return; const cutting = k => { if (!low.has(k)) { const c = k.clone(); c.name = k.name; slice(c, knife); low.set(k, c); } return low.get(k); }; o.material = Array.isArray(o.material) ? o.material.map(cutting) : cutting(o.material); }); }); m.low = low; }
    const own = new Map(), mine = o => { if (o.sliced || o.name === 'glow' || o.name === 'halo' || o.name === 'wash') return o; if (!own.has(o)) { const c = o.clone(); c.name = o.name; own.set(o, c); } return own.get(o); }; m.root.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(mine) : mine(o.material); }); m.owned = own; m.scene.matrixWorldAutoUpdate = false; m.stale = true;
    const h = m.home().dir, th = Math.round((A - Math.atan2(h.x, h.z)) / (PI / 2)) * PI / 2, P = offset(q.room, m.T).map(([x, z]) => [x * Math.cos(th) + z * Math.sin(th), z * Math.cos(th) - x * Math.sin(th)]), b = bbox(P), [sx, sz] = cell[q.type] || [0, 0]; m.th = th; if (joint) { m.th = 0; m.off = V(q.at[0], 0, q.at[1]); m.foot = offset(q.room, 0.05).map(([x, z]) => [x + q.at[0], z + q.at[1]]); m.kind = q.id; return m; }
    m.kind = q.id; m.off = V(sx * (G + b.w) / 2 - (b.x0 + b.w / 2), 0, sz * (G + b.d) / 2 - (b.z0 + b.d / 2)); m.foot = P.map(([x, z]) => [x + m.off.x, z + m.off.z]); return m;
  }
  mount(rooms, list, joint, knife) {
    this.dropHouse(); this.joint = joint; this.knife = knife; this.rooms = rooms;
    if (joint) this.walled3(list); const b = bbox(this.rooms.flatMap(m => m.foot)); this.hub = V(b.x0 + b.w / 2, 0.4, b.z0 + b.d / 2); this.mode = 'house'; Object.assign(this.orbit, { minDistance: 5, maxDistance: 90, maxPolarAngle: 1.2 }); this.dirty = true;
  }
  /** prepara i materiali per la scheda grafica senza fermare la pagina: poi il primo quadro esce subito.
      `rooms`: stanze di una casa; niente = la stanza aperta. `times`: momenti del giorno da preparare oltre a quello presente */
  async warm(rooms, alive = () => true, times = []) {
    const r = this.r, list = rooms || (this.rooms && this.mode === 'house' ? this.rooms : [this]), aside = r.extensions.has('KHR_parallel_shader_compile'); let t0 = performance.now(); const rest = async () => { if (performance.now() - t0 > 8) { await pause(); t0 = performance.now(); } };
    // la scheda grafica li compila per conto suo: si chiede ogni tanto se ha finito, poi si leggono pochi alla volta
    const read = async () => { const P = r.info.programs.filter(g => !g.known), end = performance.now() + 9000; while (performance.now() < end && alive() && P.some(g => g.usedTimes > 0 && !g.isReady())) await new Promise(f => setTimeout(f, 15)); for (const g of P) { if (!alive()) return; if (g.usedTimes < 1) continue; g.known = true; g.getUniforms(); g.getAttributes(); await rest(); } };
    for (const t of times.length ? times : [null]) for (const m of list) {
      if (!alive()) return; const was = [this.dusk, this.night]; if (t) { this.dusk = t === 'tramonto'; m.setNight(t === 'notte'); } try { r.compile(m.scene, m === this ? this.cam : m.cam); } finally { if (t) { this.dusk = was[0]; m.setNight(was[1]); } } if (aside) await rest(); else await read();
    }
    if (!times.length) { const T = new Set(); for (const m of list) m.scene.traverse(o => { for (const k of [].concat(o.material || [])) for (const n of ['map', 'normalMap', 'bumpMap', 'roughnessMap']) if (k[n] && k[n].image) T.add(k[n]); }); for (const t of T) { if (!alive()) return; r.initTexture(t); await rest(); } }
    await read();
  }
  /** una copia della stanza con scena, luci e camere proprie: serve a ritrarla senza toccare quella sullo schermo */
  twin(q) {
    const m = Object.create(this); Object.assign(m, { rooms: null, hullG: null, mode: 'orbit', scene: new THREE.Scene(), root: new THREE.Group(), cache: new Map(), anims: [], walls: [], groups: [], hangs: [], lux: [], edit: false, sel: null, ring: null, cloth: null, dome: null, domeKey: null, cut: false, styleKey: q.style.key, cam: new THREE.PerspectiveCamera(30, 1, 0.05, 120), walkCam: new THREE.PerspectiveCamera(52, 1, 0.03, 60), on: { look: () => q.look, photo: q.photo }, life: { on: false, near() {}, cast() {}, reset() {} }, meas: { draw() {} }, fit() {}, night: false, dusk: false });
    m.walkCam.rotation.order = 'YXZ'; m.shadows = () => { for (const l of [m.sun, m.fill, m.bulb]) l.shadow.needsUpdate = true; this.r.shadowMap.needsUpdate = true; }; m.scene.environment = this.env; m.scene.background = new THREE.Color('#fff'); m.lights(); m.setRoom(q.room, q.style, q.plan, { animate: false }); return m;
  }
  untwin(m) {
    const G = new Set(); m.root.traverse(o => { if (!o.isMesh) return; G.add(o.geometry); for (const k of [].concat(o.material)) if (k.userData && k.userData.own) { if (k.map) k.map.dispose(); k.dispose(); } }); for (const g of m.cache.values()) g.traverse(o => { if (o.isMesh) G.add(o.geometry); }); for (const g of G) g.dispose(); for (const g of m.glows.values()) g.m.dispose(); if (m.cloth) m.cloth.dispose(); if (m.dome) { m.dome.geometry.dispose(); m.dome.material.dispose(); } for (const l of [m.sun, m.fill, m.bulb]) l.dispose(); m.scene.clear();
  }
  scrap(rooms) {
    for (const m of rooms) { const G = new Set(); m.root.traverse(o => { if (!o.isMesh) return; G.add(o.geometry); const k = [].concat(o.material)[0]; if (k.userData.own && k.map) k.map.dispose(); }); for (const g of m.cache.values()) g.traverse(o => { if (o.isMesh) G.add(o.geometry); }); for (const g of G) g.dispose(); for (const [k, c] of m.owned) { if (k.userData.own) k.dispose(); c.dispose(); } for (const g of m.glows.values()) g.m.dispose(); if (m.low) for (const c of m.low.values()) c.dispose(); if (m.cloth) m.cloth.dispose(); for (const l of [m.sun, m.fill, m.bulb]) l.dispose(); m.scene.clear(); }
  }
  dropHouse() {
    if (!this.rooms) return; this.scrap(this.rooms);
    if (this.hull) { this.hull.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.hull = null; }
    this.rooms = null; this.orbit.maxPolarAngle = 1.5; this.dirty = true;
  }
  /** i muri di tutta la casa tagliati a mezza altezza, come in un plastico: sopra il taglio si leggono porte e finestre */
  walled3(list) {
    const S = this.hull = new THREE.Scene(), rooms = list.map(q => ({ id: q.id, use: q.use, poly: q.room.poly.map(([x, z]) => [x + q.at[0], z + q.at[1]]), ops: q.room.ops })), P = { rooms, ops: [] }, te = this.te || 0.22, G = new THREE.Group(); S.add(G); this.hullG = G;
    const amb = new THREE.HemisphereLight('#ffffff', '#8a7f72', 2), key = new THREE.DirectionalLight('#fff', 1.6); key.position.set(3, 6, 5); S.add(amb, key); const top = new THREE.MeshLambertMaterial({ color: '#f1ebe0' }), side = new THREE.MeshLambertMaterial({ color: '#d8cfc1', side: 2 }), glass = new THREE.MeshBasicMaterial({ color: '#7f99a6' }), leaf = new THREE.MeshLambertMaterial({ color: '#b08a62' }); S.userData = { amb, key, glass };
    const skirt = p => { const q = offset({ poly: p }, -0.012), v = [], n = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; for (const [c, y] of [[a, -0.16], [b, -0.16], [b, CUT], [a, -0.16], [b, CUT], [a, CUT]]) { v.push(c[0], y, c[1]); n.push(nx, 0, nz); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.add(new THREE.Mesh(g, side)); };
    const ways = []; for (const r of rooms) if (r.use !== 'balcone') { const F = frames(r); for (const o of r.ops) { const f = o.open && F[o.wall]; if (!f) continue; const w = Math.min(o.width, f.L - 0.1), lx = Math.max(w / 2 - f.L / 2, Math.min(f.L / 2 - w / 2, (o.t - 0.5) * f.L)); let far = 0; for (let d = 0.05; d < 0.6 && !far; d += 0.01) { const p = toWorld(f, lx, -d); if (rooms.some(q => q !== r && inside(q.poly, ...p))) far = d; } if (!far) continue; const R = v => Math.round(v * 1000) / 1000, q = [[lx - w / 2, 0.004], [lx + w / 2, 0.004], [lx + w / 2, -far], [lx - w / 2, -far]].map(p => toWorld(f, ...p).map(R)); ways.push(area(q) > 0 ? q : q.reverse()); const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, far + 0.02), top), [x, z] = toWorld(f, lx, -far / 2); m.position.set(x, -0.014, z); m.rotation.y = f.rot; G.add(m); } }
    for (const m of mass(P, te, ways)) { const sh = new THREE.Shape(m.out.map(([x, z]) => new THREE.Vector2(x, -z))); sh.holes = m.holes.map(h => new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); const t = new THREE.Mesh(g, top); t.position.y = CUT; G.add(t); skirt(m.out); for (const h of m.holes) { const [a, b] = h, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (a[0] + b[0]) / 2 + (b[1] - a[1]) / l * 0.03, z = (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * 0.03; if (!rooms.some(r => inside(r.poly, x, z))) skirt([...h].reverse()); } }
    for (const { room, at } of list) for (const q of (room.pil || []).filter(q => !q.st)) { const g = new THREE.ShapeGeometry(new THREE.Shape(postRing(q).map(([x, z]) => new THREE.Vector2(x + at[0], -z - at[1])))); g.rotateX(-PI / 2); const t = new THREE.Mesh(g, top); t.position.y = CUT; G.add(t); }
    for (const r of rooms) { if (r.use === 'balcone') continue; const F = frames(r); for (const o of r.ops) { const f = F[o.wall]; if (!f || o.open) continue; const w = Math.min(o.width, f.L - 0.1), lx = Math.max(w / 2 - f.L / 2, Math.min(f.L / 2 - w / 2, (o.t - 0.5) * f.L)); let far = te, seen = null; for (let d = 0.05; d < 0.6; d += 0.03) { const p = toWorld(f, lx, -d); seen = rooms.find(q => q !== r && inside(q.poly, ...p)); if (seen) { far = d - 0.02; break; } } const [x, z] = toWorld(f, lx, -far / 2), pane = o.kind === 'window' || o.glass, g = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, far), pane ? glass : leaf); g.position.set(x, CUT + 0.004, z); g.rotation.y = f.rot; G.add(g); if (!seen) { const y0 = pane ? Math.min(CUT - 0.1, o.glass ? 0 : o.sill ?? 0.3) : 0, [a, b] = toWorld(f, lx, -far - 0.004), q = new THREE.Mesh(new THREE.BoxGeometry(w, CUT - y0, 0.02), pane ? glass : leaf); q.position.set(a, y0 + (CUT - y0) / 2, b); q.rotation.y = f.rot; G.add(q); } } }
  }
  /** i muri salgono dal pavimento, la prima volta che si vede la casa */
  raise(ms = 1700) { if (!this.hullG || CALM || window.__still) return; const f = t => { if (!this.hullG) return; const e = Math.max(0.02, ease2(t)); this.hullG.scale.y = e; this.knife.value = CUT * e; this.dirty = true; }; f(0); this.anims.push({ t0: performance.now() + 350, d: ms, f }); }
  /** ringhiera del balcone lungo una parete lunga L */
  railing(wall, L, M, tmp, kind = 'ferro') {
    const k = new Kit(), m = mat(['metal', '#26282a']), H = 1.06, z = -this.T / 2, n = Math.max(1, Math.round(L / 1.4)); k.box(L + this.T * 1.4, 0.08, 0.12, mat(['matte', '#cfc6b8']), 0, 0, z, 0.004);
    if (kind === 'muretto') { k.box(L + this.T * 1.6, 0.92, 0.12, mat(['plaster', '#e9e0d0']), 0, 0, z, 0.004); k.box(L + this.T * 1.8, 0.04, 0.19, M.stone, 0, 0.92, z, 0.008); }
    else { k.box(L + this.T, 0.03, 0.05, m, 0, H - 0.03, z, 0.006); for (let j = 0; j <= n; j++) k.box(0.035, H - 0.08, 0.035, m, -L / 2 + j * L / n, 0.05, z, 0.004); if (kind === 'vetro') for (let j = 0; j < n; j++) k.box(L / n - 0.09, H - 0.22, 0.014, M.glassy, -L / 2 + (j + 0.5) * L / n, 0.13, z, 0.003); else { k.box(L, 0.02, 0.03, m, 0, 0.12, z, 0.004); const c = Math.max(2, Math.round(L / 0.11)); for (let j = 1; j < c; j++) k.box(0.012, H - 0.16, 0.012, m, -L / 2 + j * L / c, 0.13, z, 0.002); } }
    const g = tmp(k.done()); g.traverse(o => { o.raycast = () => {}; }); wall.add(g); wall.userData.rail = true; wall.userData.holes = [];
  }
  /** vetrata della veranda: montanti, traverso e lastre, da terra oppure sopra un muretto */
  glaze(wall, L, H, M, tmp, kind) {
    const k = new Kit(), m = mat(this.look.frame || ['metal', '#26282a']), z = -this.T / 2, low = kind === 'muretto', y0 = low ? 0.9 : 0.06, n = Math.max(1, Math.round(L / 0.95)), c = L / n, mid = H > 2.45 ? 2.15 : 0, t = 0.05;
    if (low) { k.box(L + this.T * 1.6, y0 - 0.03, 0.12, mat(['plaster', '#e9e0d0']), 0, 0, z, 0.004); k.box(L + this.T * 1.8, 0.03, 0.18, M.stone, 0, y0 - 0.03, z, 0.006); } else k.box(L + this.T, y0, 0.08, m, 0, 0, z, 0.004);
    k.box(L + this.T, 0.1, 0.09, m, 0, H - 0.1, z, 0.004); if (mid) k.box(L, 0.045, 0.06, m, 0, mid, z, 0.004); for (let j = 0; j <= n; j++) k.box(j % n ? t : 0.07, H - y0 - 0.1, 0.07, m, -L / 2 + j * c, y0, z, 0.004);
    for (let j = 0; j < n; j++) { const x = -L / 2 + (j + 0.5) * c; k.box(c - t, (mid || H - 0.1) - y0, 0.01, M.glassy, x, y0, z, 0.002); if (mid) k.box(c - t, H - 0.145 - mid, 0.01, M.glassy, x, mid + 0.045, z, 0.002); if (j % 2) k.box(0.018, 0.16, 0.03, m, x - c / 2 + 0.06, 1.02, z + 0.045, 0.006); }
    const g = tmp(k.done()); g.traverse(o => { o.raycast = () => {}; }); wall.add(g); wall.userData.rail = wall.userData.glaz = true; wall.userData.holes = [];
  }
  /** tetto in vetro della veranda: travetti ogni 90 cm circa. Dall'alto non si disegna, come i soffitti */
  skylight(M) {
    const k = new Kit(), P = this.room.poly, b = bbox(P), H = this.room.h, m = mat(this.look.frame || ['metal', '#26282a']), al = b.w > b.d, n = Math.max(1, Math.round((al ? b.w : b.d) / 0.9)), u = al ? 0 : 1;
    for (let j = 0; j <= n; j++) { const c = Math.max((al ? b.x0 : b.z0) + 0.03, Math.min((al ? b.x1 : b.z1) - 0.03, (al ? b.x0 : b.z0) + j * (al ? b.w : b.d) / n)), X = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p[u] - c) * (q[u] - c) < 0) X.push(p[1 - u] + (q[1 - u] - p[1 - u]) * (c - p[u]) / (q[u] - p[u])); } X.sort((x, y) => x - y); for (let i = 0; i + 1 < X.length; i += 2) { const L = X[i + 1] - X[i], o = (X[i] + X[i + 1]) / 2; al ? k.box(0.05, 0.09, L, m, c, H - 0.09, o, 0.004) : k.box(L, 0.09, 0.05, m, o, H - 0.09, c, 0.004); } }
    const s = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, z)))); s.rotateX(PI / 2); k.add(s, M.glassy, 0, H, 0); return k.done();
  }
  /** cielo e orizzonte attorno al balcone, visti stando dentro */
  outside() {
    if (!this.scene.background) return;
    const on = this.mode === 'walk' && this.room.use === 'balcone'; if (!on) { if (this.dome) this.dome.visible = false; if (this.field) this.scene.background.set(this.field); return; }
    const key = this.night ? true : this.dusk ? 'dusk0' : false; if (!this.dome) { const g = new THREE.CylinderGeometry(34, 34, 15, 64, 1, true); this.dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: 1, toneMapped: false, depthWrite: false })); this.dome.position.y = 5.6; this.dome.renderOrder = -9; this.dome.raycast = () => {}; this.scene.add(this.dome); }
    if (this.domeKey !== key) { this.domeKey = key; const t = skyTexture(key).clone(); t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(8, 1); t.needsUpdate = true; if (this.dome.material.map) this.dome.material.map.dispose(); this.dome.material.map = t; this.dome.material.needsUpdate = true; } this.dome.visible = true; this.scene.background.set(key === true ? '#10151f' : key ? '#5f6596' : '#9cc4e6');
  }
  /** la camera vista dalla stanza m: stesso sguardo, riportato nelle sue coordinate */
  seat(m) { const c = m.cam, q = this.spin || (this.spin = new THREE.Quaternion()), Y = V(0, 1, 0); c.copy(this.cam, false); c.position.sub(m.off).applyAxisAngle(Y, -m.th); c.quaternion.premultiply(q.setFromAxisAngle(Y, -m.th)); c.updateMatrixWorld(); return c; }
  drawHouse() {
    const r = this.r; this.cam.updateMatrixWorld(); r.autoClear = false; const H = this.hull; if (H) { H.background = this.scene.background; const n = this.night, K = this.dusk && !n; H.userData.amb.intensity = n ? 0.75 : K ? 1.5 : 2.3; H.userData.amb.color.set(n ? '#c6c4d2' : K ? '#ffd9c4' : '#ffffff'); H.userData.key.intensity = n ? 0.25 : K ? 1.3 : 1.7; H.userData.key.color.set(n ? '#b4b6cf' : K ? '#ffab78' : '#fff1de'); H.userData.glass.color.set(n ? '#ffcf8a' : K ? '#f3b28c' : '#7f99a6'); r.render(H, this.cam); } this.rooms.forEach((m, n) => { this.seat(m); m.scene.background = n || H ? null : this.scene.background; if (m.stale) { m.stale = false; m.scene.updateMatrixWorld(true); r.shadowMap.needsUpdate = true; } m.draw(); }); r.autoClear = true;
    this.on.house && this.on.house(this.rooms.map(m => { const at = (x, y, z) => { const v = V(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }; return { id: m.kind, mid: at(m.off.x + (this.joint ? m.heart[0] : 0), 0.05, m.off.z + (this.joint ? m.heart[1] : 0)), low: m.foot.map(([x, z]) => at(x, 0, z)), high: m.foot.map(([x, z]) => at(x, m.room.h, z)) }; }));
  }
  /** quale stanza c'e' sotto il puntatore */
  hitHouse(R) { if (this.joint) { const p = R.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), V()), m = p && this.rooms.find(m => inside(m.room.poly, p.x - m.off.x, p.z - m.off.z)); return m ? { home: m.kind } : null; } let best = null, D = Infinity; for (const m of this.rooms) { this.seat(m); const o = R.ray.origin.clone().sub(m.off).applyAxisAngle(V(0, 1, 0), -m.th), d = R.ray.direction.clone().applyAxisAngle(V(0, 1, 0), -m.th), ray = new THREE.Ray(o, d), b = m.box, p = ray.intersectBox(new THREE.Box3(V(b.x0, -0.1, b.z0), V(b.x0 + b.w, 0.9, b.z0 + b.d)), V()); if (p && p.distanceTo(o) < D) { D = p.distanceTo(o); best = m.kind; } } return best && { home: best }; }

  /* ---------- camere ---------- */
  /** nelle stanze non rettangolari una parete puo' stare davanti ai mobili, pur vista dal lato interno */
  veils(k, x, z, y) { const { poly, h } = this.room, n = poly.length; if (n < 5) return false; const a = poly[k], b = poly[(k + 1) % n], f = frames(this.room)[k], D = toLocal(f, x, z)[1]; return this.plan.items.some(i => { if (i.kind === 'rug' || i.kind === 'mat') return false; const c = Math.cos(i.rot), s = Math.sin(i.rot); return [[0, 0], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].some(([u, v]) => { const px = i.x + u * i.w * c + v * i.d * s, pz = i.z - u * i.w * s + v * i.d * c; if (!cuts([x, z], [px, pz], a, b)) return false; const d = toLocal(f, px, pz)[1], t = D / (D - d); return y + (i.h * 0.5 - y) * t < h; }); }); }
  home() {
    if (this.mode === 'fuori') return this.ext.home(); if (this.mode === 'house' && this.joint) { const b = bbox(this.rooms.flatMap(m => m.foot)), a = b.w >= b.d ? 0.36 : 1.2, e = 1.02, cc = Math.cos(a), ss = Math.sin(a), F = this.rooms.flatMap(m => m.foot), U = F.map(([x, z]) => x * cc - z * ss), W = F.map(([x, z]) => x * ss + z * cc), u = (Math.min(...U) + Math.max(...U)) / 2, w = (Math.min(...W) + Math.max(...W)) / 2; this.hub = V(u * cc + w * ss, 0, w * cc - u * ss); return { dir: V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), target: this.hub.clone() }; } if (this.mode === 'house') return { dir: V(Math.sin(PI / 4) * Math.cos(0.88), Math.sin(0.88), Math.cos(PI / 4) * Math.cos(0.88)), target: this.hub.clone() };
    // l'angolo da cui si vedono meglio il fronte delle sedute, la finestra e la parete focale
    const { room, plan } = this, F = frames(room), long = F.reduce((a, b) => b.L > a.L ? b : a); let az = 0, top = -1e9; const el = 0.6, tall = ['wardrobe', 'column', 'bookcase', 'kitchen', 'shower'];
    for (let q = 0; q < 24; q++) {
      const a = long.rot + (q + 0.5) * PI / 12, x = Math.sin(a), z = Math.cos(a), sees = f => f.s * x + f.c * z; let s = -Math.abs(Math.abs(Math.sin(2 * (a - long.rot))) - 0.95) * 2.4;
      s += (windowsOf(room).some(o => sees(F[o.wall]) > 0.2) ? 1.1 : 0) + (sees(F[plan.focal]) > 0.2 ? 1.7 : 0) - (sees(F[room.door.wall]) > 0.2 ? 0 : 0.1);
      for (const i of plan.items) { const f = Math.sin(i.rot) * x + Math.cos(i.rot) * z; if (i.kind === 'sofa' || i.kind === 'corner') s += f * (0.5 + i.w * 0.45); if (i.kind === 'armchair') s += f * 0.45; if (tall.includes(i.kind)) s += f > 0.2 ? 0.35 + i.w * 0.25 : 0; }
      if (F.length > 4) F.forEach((f, k) => { if (sees(f) > 0.05 && this.veils(k, this.heart[0] + x * 9, this.heart[1] + z * 9, 7)) s -= 1.2; });
      if (s > top) { top = s; az = a; }
    }
    const dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    return { dir, target: V(0, room.h * 0.3, 0) };
  }
  distFor(dir, target, cam) { // distanza minima perche' tutta la stanza entri nell'inquadratura
    const { room } = this, z = dir.clone().normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), t = Math.tan(cam.fov * PI / 360), pad = { x: 0.96, y: this.mode === 'top' ? 0.9 : 0.96 }; let D = 0;
    if (this.mode === 'fuori') { for (const q of this.ext.points3()) { const p = q.sub(target); D = Math.max(D, p.dot(z) + Math.abs(p.dot(x)) / (t * cam.aspect * 0.94), p.dot(z) + Math.abs(p.dot(y)) / (t * 0.92)); } return D; }
    if (this.mode === 'house') { for (const m of this.rooms) for (const [px, pz] of m.foot) for (const h of [-0.2, this.joint ? CUT : m.room.h * 0.8]) { const p = V(px, h, pz).sub(target); D = Math.max(D, p.dot(z) + Math.abs(p.dot(x)) / (t * cam.aspect * 0.96), p.dot(z) + Math.abs(p.dot(y)) / (t * 0.94)); } return D; }
    for (const [px, pz] of offset(room, this.T)) for (const b of [0, 1]) { const p = V(px, b * room.h, pz).sub(target); if (b && p.dot(V(z.x, 0, z.z)) > 0 && cam === this.cam && this.mode !== 'top') p.y = 0.2; D = Math.max(D, p.dot(z) + Math.abs(p.dot(x)) / (t * cam.aspect * pad.x), p.dot(z) + Math.abs(p.dot(y)) / (t * pad.y)); }
    return D;
  }
  fit() { if (!this.room) return; const o = this.orbit; o.minDistance = 1.5; o.maxDistance = Math.hypot(this.box.w, this.box.d) * 5 + 6; if (this.mode === 'walk' && this.inside) { const p = this.walkCam.position; if (!inside(this.room.poly, p.x, p.z) || edgeDist(this.room.poly, p.x, p.z) < 0.25) { p.x = this.heart[0]; p.z = this.heart[1]; } } if (this.mode === 'orbit' || this.mode === 'top') this.go(this.mode, this.flown ? 900 : 1900); this.dirty = true; }
  go(mode, ms = 1100) {
    this.mode = mode; this.orbit.enabled = mode !== 'walk'; this.turn.enabled = false; this.walkGoal = null;
    if (mode === 'walk') { this.enterWalk(); return; }
    this.inside = false; const h = mode === 'top' ? { dir: V(0, 1, 0.004), target: V(0, 0, 0) } : this.home(); this.orbit.enableRotate = mode !== 'top' && !(mode === 'fuori' && this.ext.view === 'alto');
    const now4 = this.free4; if (this.goal4) this.frameIn(this.goal4); const D = this.distFor(h.dir, h.target, this.cam); if (now4) this.frameIn(now4); const to = h.target.clone().addScaledVector(h.dir.normalize(), D), from = this.cam.position.clone(), t0 = this.orbit.target.clone();
    if (!this.flown) { this.flown = true; from.copy(h.target).addScaledVector(V(h.dir.x * 0.4 - h.dir.z * 1.1, 1.05, h.dir.z * 0.4 + h.dir.x * 1.1).normalize(), D * 1.55); t0.copy(h.target); }
    const s0 = new THREE.Spherical().setFromVector3(from.clone().sub(t0)), s1 = new THREE.Spherical().setFromVector3(to.clone().sub(h.target)); let dt = s1.theta - s0.theta; if (dt > PI) dt -= 2 * PI; if (dt < -PI) dt += 2 * PI; if (mode === 'top' || s0.phi < 0.02) { if (s0.phi < 0.02) { s0.theta = s1.theta; dt = 0; } }
    const f = t => { const e = ease2(t), s = new THREE.Spherical(s0.radius + (s1.radius - s0.radius) * e, s0.phi + (s1.phi - s0.phi) * e, s0.theta + dt * e); this.orbit.target.lerpVectors(t0, h.target, e); this.cam.position.setFromSpherical(s).add(this.orbit.target); this.cam.lookAt(this.orbit.target); this.dirty = true; };
    this.camAnim = CALM || window.__still ? (f(1), null) : { t0: performance.now(), d: ms, f };
  }
  enterWalk() {
    const { room, plan } = this, D = opening(room, room.door), [px, pz] = toWorld(frames(room)[room.door.wall], D.x, 0.5), p = V(px, 1.58, pz); this.inside = true; const c = this.walkCam; c.position.copy(p);
    const s = plan.items.find(i => ['coffee', 'bed', 'island', 'kitchen', 'vanity'].includes(i.kind)) || { x: this.heart[0], z: this.heart[1] }, tx = s.x * 0.7 + this.heart[0] * 0.3, tz = s.z * 0.7 + this.heart[1] * 0.3; this.yaw = Math.atan2(p.x - tx, p.z - tz);
    // balcone e veranda sono stretti: si entra guardando per il lungo, da dove si vede di piu'
    if (room.use === 'balcone') { const [e] = eyes(this, c.aspect, c.fov, 1); p.x = e.x; p.z = e.z; c.position.copy(p); this.yaw = e.a + PI; }
    this.pitch = -0.17; c.rotation.set(this.pitch, this.yaw, 0); this.dirty = true;
  }
  blocked(x, z) { const { room, plan } = this; if (!inside(room.poly, x, z) || edgeDist(room.poly, x, z) < 0.22 || post(room.pil, x, z, 0.2) || slope(room) && roofAt(room, x, z) < 1.6) return true; return plan.items.some(i => { if (['rug', 'mat', 'pouf', 'stool'].includes(i.kind) || i.up) return false; const c = Math.cos(i.rot), s = Math.sin(i.rot), dx = x - i.x, dz = z - i.z; return Math.abs(dx * c - dz * s) < i.w / 2 + 0.14 && Math.abs(dx * s + dz * c) < i.d / 2 + 0.14; }); }
  step(dx, dz) { const p = this.walkCam.position; let m = false; const stuck = this.blocked(p.x, p.z); if (stuck || !this.blocked(p.x + dx, p.z)) { p.x += dx; m = true; } if (stuck || !this.blocked(p.x, p.z + dz)) { p.z += dz; m = true; } if (!inside(this.room.poly, p.x, p.z)) { p.x = this.heart[0]; p.z = this.heart[1]; } return m; }

  /* ---------- scheda mobile ---------- */
  makeStudio() {
    const s = this.studio, k = new THREE.DirectionalLight('#fff1de', 2.1); k.position.set(2.5, 4.2, 3.2); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.normalBias = 0.02; k.shadow.bias = -0.0004; k.shadow.radius = 9; Object.assign(k.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.5, far: 12 }); const b = new THREE.DirectionalLight('#dfe8ff', 0.8); b.position.set(-3, 2.5, -3); s.add(k, b);
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(9, 72), new THREE.ShadowMaterial({ color: '#0d0603', opacity: 0.5 })); this.disc.rotation.x = -PI / 2; this.disc.receiveShadow = true; s.add(this.disc); this.slot = new THREE.Group(); s.add(this.slot);
  }
  inspect(i, keep) {
    this.slot.clear(); const g = this.piece(i); this.slot.add(g); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V()), z = b.getSize(V()); this.shown = i; this.span = z; this.meas.hover = null; g.position.set(-c.x, -b.min.y + 0.001, -c.z);
    if (i.kind === 'ceiling') g.position.y += 0.35;
    if (!keep) { const m = this.mode === 'inspect' ? this.back : this.mode; this.back = m; const wide = innerWidth > 940 || innerWidth > 760 && innerWidth > innerHeight, room = wide ? (this.W - 360) / this.H : this.W / (this.H - 275), hy = Math.hypot(z.x, z.z), up = wide ? 1 : this.H / (this.H - 275);
      // spazio per la scheda: a destra sugli schermi larghi, in basso sui piccoli
      if (wide) this.studioCam.setViewOffset(this.W, this.H, 170, 0, this.W, this.H); else this.studioCam.setViewOffset(this.W, this.H, 0, 137, this.W, this.H);
      const R = Math.max(hy * 0.56 / room, z.y * 0.6 + hy * 0.17) * up / Math.tan(this.studioCam.fov * PI / 360) * 1.12 + hy * 0.25; this.turn.target.set(0, z.y * 0.46 + (i.kind === 'ceiling' ? 0.35 : 0), 0); this.studioCam.position.set(Math.sin(0.55) * R, z.y * 0.5 + R * 0.3, Math.cos(0.55) * R); this.turn.minDistance = R * 0.35; this.turn.maxDistance = R * 1.8; this.turn.autoRotate = !CALM && !window.__still; }
    this.mode = 'inspect'; this.orbit.enabled = false; this.turn.enabled = true; this.turn.update(); this.shadows(); const d = describe(i, this.style); if (i.kind === 'ceiling') { d.w = z.x; d.d = z.z; d.h = z.y; } return d;
  }
  leave() { const m = this.back || 'orbit'; this.turn.enabled = false; this.mode = m; this.orbit.enabled = m !== 'walk'; this.slot.clear(); this.shadows(); }
  /** ritratto di un arredo per il catalogo, disegnato nell'angolo della tela e copiato */
  thumb(items, cv) {
    const w = 168, h = 126, r = this.r, k = r.getPixelRatio(); if (this.W < w || this.H < h) return; const G = new THREE.Group(); this.slot.clear(); this.slot.add(G); for (const i of items) { const p = this.piece(i); p.position.set(i.x, 0, i.z); p.rotation.y = i.rot; G.add(p); }
    G.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(G), c = b.getCenter(V()), z = b.getSize(V()); G.position.set(-c.x, -b.min.y + 0.001, -c.z); const cam = this.thumbCam || (this.thumbCam = new THREE.PerspectiveCamera(24, w / h, 0.1, 60)), dir = V(0.5, 0.42, 1).normalize(), R = Math.max(Math.hypot(z.x, z.z) * 0.5, z.y * 0.62) / Math.tan(PI / 15) * 1.06; cam.position.set(0, z.y * 0.46, 0).addScaledVector(dir, R); cam.lookAt(0, z.y * 0.46, 0);
    r.shadowMap.needsUpdate = true; r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true); r.render(this.studio, cam); cv.width = w * k; cv.height = h * k; const el = r.domElement; cv.getContext('2d').drawImage(el, 0, el.height - h * k, w * k, h * k, 0, 0, w * k, h * k);
    r.setScissorTest(false); r.setViewport(0, 0, this.W, this.H); this.slot.clear(); this.shadows(); this.draw();
  }
  /** margini coperti dai comandi {l, t, r, b}: la stanza si inquadra nella parte libera, senza cambiare punto di vista */
  frameIn(q) { this.free4 = q; const { W, H } = this, w = Math.max(120, W - q.l - q.r), h = Math.max(120, H - q.t - q.b); this.cam.setViewOffset(w, h, -q.l, -q.t, W, H); this.walkCam.setViewOffset(W, H, (q.r - q.l) / 2, (q.b - q.t) / 2, W, H); this.dirty = true; }
  pad(q, ms = 480) {
    const same = p => p && ['l', 't', 'r', 'b'].every(k => p[k] === q[k]), a = this.free4; if (same(this.goal4 || a)) return; const far = this.mode === 'fuori' || this.mode === 'orbit' || this.mode === 'top' || this.mode === 'house', run = this.padRun = {}; this.goal4 = q;
    if (!a || !this.room || CALM || window.__still || this.mode === 'inspect') { this.frameIn(q); if (a && this.room && far) this.go(this.mode, 700); return; }
    const o = this.orbit, d = V().subVectors(this.cam.position, o.target), dist = p => { this.frameIn(p); return this.distFor(d, o.target, this.cam); }, k = dist(q) / dist(a), t0 = performance.now(); this.frameIn(a); let e0 = 0; if (far && this.camAnim) this.go(this.mode, 700);
    this.anims.push({ t0, d: ms, f: t => { if (run !== this.padRun) return; const e = ease2(t), v = {}; for (const c of ['l', 't', 'r', 'b']) v[c] = a[c] + (q[c] - a[c]) * e; this.frameIn(v); if (far && !this.camAnim) this.cam.position.sub(o.target).multiplyScalar(Math.pow(k, e - e0)).add(o.target); e0 = e; } });
  }
  setField(c) { this.field = c; const a = new THREE.Color(c); this.scene.background = a; this.studio.background = a.clone().multiplyScalar(1.7); this.dirty = true; }

  /* ---------- spostare i mobili ---------- */
  setEdit(on) { const was = this.edit; this.edit = on; this.life.group.visible = !on; if (was !== on) { this.shadows(); if (!on && this.room) this.life.reset(); } if (!on) this.select(null); this.dirty = true; }
  name(i) { return i.kind === 'ceiling' && FLUSH.includes(i.model) ? 'Plafoniera' : describe(i, this.style).name; }
  walled(i) { return WALLED.has(i.kind); }
  groupOf(i) { return this.groups.find(g => g.userData.item === i); }
  /** pezzi che si muovono insieme: chaise, sedie del tavolo, sgabelli dell'isola */
  party(i) { const all = this.plan.items, w = all.filter(o => o.under === i.kind && o.g === i.g && Math.hypot(o.x - i.x, o.z - i.z) < 2.6); return i.kind === 'corner' || ['dining', 'island', 'desk'].includes(i.kind) ? w : []; }
  select(i) { this.sel = i; if (this.ring) { this.scene.remove(this.ring); this.ring.geometry.dispose(); this.ring = null; } if (i) { const w = (i.kind === 'corner' ? i.full : i.w) / 2 + 0.1, d = (i.kind === 'corner' ? i.cd : i.d) / 2 + 0.1, b = 0.03, sh = new THREE.Shape([[-w, -d], [w, -d], [w, d], [-w, d]].map(p => new THREE.Vector2(...p))); sh.holes.push(new THREE.Path([[-w + b, -d + b], [-w + b, d - b], [w - b, d - b], [w - b, -d + b]].map(p => new THREE.Vector2(...p)))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); if (i.kind === 'corner') g.translate(-i.chaise * (i.full - i.w) / 2, 0, (i.cd - i.d) / 2); this.ring = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })); this.ring.renderOrder = 20; this.scene.add(this.ring); this.ringAt(i, null); } this.on.select && this.on.select(i); this.dirty = true; }
  ringAt(i, bad) { if (!this.ring) return; this.ring.position.set(i.x, 0.03, i.z); this.ring.rotation.y = i.rot; this.ring.material.color.set(bad ? '#ff4b3a' : '#ffffff'); this.ring.material.opacity = bad ? 0.95 : 0.6; }
  /** posizione corretta per un mobile trascinato: aggancio alle pareti e limiti della stanza */
  settle(i, x, z) {
    const { room } = this; if (WALLED.has(i.kind)) { const list = frames(room).filter(f => f.L >= i.w + 0.02).map(f => { const [lx, lz] = toLocal(f, x, z), m = f.L / 2 - i.w / 2 - 0.012; return { f, lx: Math.max(-m, Math.min(m, lx)), D: Math.hypot(Math.max(0, Math.abs(lx) - f.L / 2), lz - i.d / 2) }; }).sort((a, b) => a.D - b.D), b = list[0]; if (!b) return { x: i.x, z: i.z, rot: i.rot }; const [wx, wz] = toWorld(b.f, b.lx, i.d / 2 + 0.01); return { x: wx, z: wz, rot: b.f.rot }; }
    const f = wallOf(room, { ...i, x, z }, 0.22); if (f && !['rug', 'mat', 'chair', 'stool'].includes(i.kind)) { const [lx] = toLocal(f, x, z); [x, z] = toWorld(f, lx, i.d / 2 + 0.05); } return { x, z, rot: i.rot };
  }
  shift(i, to, mates) { // muove il mobile con i suoi compagni
    const a = to.rot - i.rot, c = Math.cos(a), s = Math.sin(a); for (const m of mates) { const dx = m.x - i.x, dz = m.z - i.z; m.x = to.x + dx * c + dz * s; m.z = to.z - dx * s + dz * c; m.rot += a; } i.x = to.x; i.z = to.z; i.rot = to.rot; for (const q of [i, ...mates]) { const g = this.groupOf(q); if (g) { g.position.set(q.x, 0, q.z); g.rotation.y = q.rot; } }
  }
  problem(i, mates = this.party(i)) { const rest = this.plan.items.filter(o => o !== i && !mates.includes(o)); for (const q of [i, ...mates]) { const w = why(this.room, q.under ? rest.filter(o => o.kind !== q.under || q !== i) : rest, q); if (w) return w; } return null; }
  begin(h, e) {
    let i = h.item; if (i.kind === 'ceiling') return false; const p = this.rayAt(e, 0); this.select(i); const mates = this.party(i), snap = () => [i, ...mates].map(q => ({ q, x: q.x, z: q.z, rot: q.rot })); const y = this.mode === 'top' ? 0 : Math.min(i.h * 0.5, 0.6), g = this.rayAt(e, y) || p; if (!g) return false;
    this.drag = { i, mates, y, ox: i.x - g.x, oz: i.z - g.z, start: snap(), good: snap(), snap, moved: false, id: e.pointerId }; this.orbit.enabled = false; this.camAnim = null; this.hov = null; this.over(null); this.on.hover(null); return true;
  }
  rayAt(e, y) { const b = this.canvas.getBoundingClientRect(), R = this.ray || (this.ray = new THREE.Raycaster()); R.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); return R.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -y), V()); }
  dragTo(e) { const D = this.drag, p = this.rayAt(e, D.y); if (!p) return; this.shift(D.i, this.settle(D.i, p.x + D.ox, p.z + D.oz), D.mates); D.moved = true; D.bad = this.problem(D.i, D.mates); if (!D.bad) D.good = D.snap(); this.ringAt(D.i, D.bad); this.shadows(); this.dirty = true; }
  drop(cancel) { const D = this.drag; this.drag = null; this.orbit.enabled = this.mode !== 'walk'; if (!D.moved) return; const back = cancel ? D.start : D.bad ? D.good : null; if (back) for (const s of back) { Object.assign(s.q, { x: s.x, z: s.z, rot: s.rot }); const g = this.groupOf(s.q); if (g) { g.position.set(s.x, 0, s.z); g.rotation.y = s.rot; } } this.ringAt(D.i, null); this.shadows(); if (!cancel) this.on.moved(D.i, D.bad, D.start); this.dirty = true; }
  /** spostamento da tastiera o rotazione; restituisce il motivo se non si puo' */
  nudge(i, dx, dz, dr = 0) { const mates = this.party(i), st = [i, ...mates].map(q => ({ q, x: q.x, z: q.z, rot: q.rot })); const to = dr ? { x: i.x, z: i.z, rot: i.rot + dr } : this.settle(i, i.x + dx, i.z + dz); let bad = 'muro'; for (const [a, b] of dr ? [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]] : [[0, 0]]) { this.shift(i, { x: to.x + a, z: to.z + b, rot: to.rot }, mates); bad = this.problem(i, mates); if (!bad) break; for (const s of st) Object.assign(s.q, { x: s.x, z: s.z, rot: s.rot }); } this.shift(i, i, []); for (const q of mates) this.shift(q, q, []); this.ringAt(i, null); this.shadows(); this.dirty = true; if (!bad) this.on.moved(i, null, st); return bad; }

  /* ---------- interazione ---------- */
  hit(e) {
    if (!this.room || this.mode === 'inspect' || this.mode === 'fuori') return null; this.root.updateMatrixWorld(); const b = this.canvas.getBoundingClientRect(), p = new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), R = this.ray || (this.ray = new THREE.Raycaster()); R.setFromCamera(p, this.mode === 'walk' ? this.walkCam : this.cam); if (this.mode === 'house') return this.hitHouse(R);
    const seen = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; }, near = o => R.intersectObject(o, true).find(q => seen(q.object)) || null; let best = null, D = Infinity; for (const g of this.groups) { if (!g.visible) continue; const h = near(g); if (h && h.distance < D) { D = h.distance; best = g; } }
    { const h = this.posts && near(this.posts); if (h && h.distance < D) return { part: 'pilastri' }; }
    let wall = -1, on = null; this.walls.forEach((w, k) => { if (!w.visible) return; const h = near(w); if (h && h.distance < D) { D = h.distance; wall = k; on = h; } });
    if (on) { let o = on.object; while (o && !o.userData.hung && !o.userData.item && o !== this.walls[wall]) o = o.parent; if (o && o.userData.item) return { item: o.userData.item, floor: null }; if (o && o.userData.hung) return { hung: o.userData.hung, k: wall }; if (on.object.material.userData && on.object.material.userData.part) return { part: 'tende' }; const [x] = toLocal(frames(this.room)[wall], on.point.x, on.point.z), y = on.point.y; return { part: (this.walls[wall].userData.holes || []).some(h => Math.abs(x - h.x) < h.w / 2 + 0.08 && y > h.y0 - 0.05 && y < h.y1 + 0.08) ? 'infissi' : 'pareti', k: wall }; }
    const f = R.intersectObject(this.floor)[0]; return best ? { item: best.userData.item, group: best, dist: D, floor: null, rug: best.userData.item.kind === 'rug' && f ? f.point : null } : f ? { floor: f.point, part: 'pavimento' } : null;
  }
  /** trascina un quadro lungo la sua parete */
  slide(e) { const D = this.drag, q = D.hung, f = frames(this.room)[q.k], b = this.canvas.getBoundingClientRect(), R = this.ray; R.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); const n = V(f.s, 0, f.c), p = R.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, V(f.x, 0, f.z)), V()); if (!p) return; const [x] = toLocal(f, p.x, p.z); if (!D.from) { D.from = [q.x - x, q.y - p.y]; return; } D.moved = true; q.x = Math.max(-q.L / 2 + q.w / 2 + 0.03, Math.min(q.L / 2 - q.w / 2 - 0.03, x + D.from[0])); q.y = Math.max(q.h / 2 + 0.1, Math.min(q.H - q.h / 2 - 0.05, p.y + D.from[1])); q.o.position.x = q.x; q.o.position.y = q.y - q.h / 2; this.dirty = true; }
  events() {
    const c = this.canvas; let d = null;
    c.addEventListener('pointerdown', e => { c.focus({ preventScroll: true }); d = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, m: 0, id: e.pointerId }; this.camAnim = null; if (this.edit && this.mode !== 'walk' && this.mode !== 'inspect' && e.isPrimary !== false) { if (this.dirty) { this.dirty = false; this.draw(); } const h = this.hit(e); if (h && h.hung) { this.select(null); this.drag = { hung: h.hung, id: e.pointerId }; this.orbit.enabled = false; this.camAnim = null; this.hov = null; this.on.hover(null); this.slide(e); c.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); } else if (h && h.item && this.begin(h, e)) { c.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); } } if (this.mode === 'walk') c.setPointerCapture(e.pointerId); this.on.touch && this.on.touch(); });
    c.addEventListener('pointermove', e => { if (this.drag) { if (d) d.m = Math.max(d.m, Math.hypot(e.clientX - d.x, e.clientY - d.y)); if (e.pointerId === this.drag.id && d && d.m > 4) this.drag.hung ? this.slide(e) : this.dragTo(e); return; } if (d) { d.m = Math.max(d.m, Math.hypot(e.clientX - d.x, e.clientY - d.y)); if (this.mode === 'walk' && e.pointerId === d.id) { this.yaw += (e.clientX - d.lx) * 0.0042; this.pitch = Math.max(-1.1, Math.min(0.9, this.pitch + (e.clientY - d.ly) * 0.0036)); d.lx = e.clientX; d.ly = e.clientY; this.dirty = true; } return; } if (e.pointerType === 'mouse') { this.hov = e; } });
    c.addEventListener('pointerleave', () => { this.hov = null; this.over(null); this.on.hover(null); });
    const up = e => { if (this.drag) { const D = this.drag; if (D.hung) { this.drag = null; this.orbit.enabled = true; if (D.moved) this.on.slid(D.hung); else this.on.pick({ hung: D.hung, k: D.hung.k }); } else { this.drop(e.type === 'pointercancel'); if (!D.moved) this.on.pick({ item: D.i }); } d = null; return; } if (d && d.m < 6 && e.type === 'pointerup') { const h = this.hit(e); if (h) { if (this.mode === 'walk' && (h.floor || h.rug)) this.walkGoal = (h.floor || h.rug).clone(); else this.on.pick(h); } else if (this.edit) this.on.pick(null); } d = null; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    const K = { ArrowUp: 'f', w: 'f', W: 'f', ArrowDown: 'b', s: 'b', S: 'b', ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' };
    c.addEventListener('keydown', e => { const k = K[e.key]; if (this.edit && this.sel && this.mode !== 'walk') { const q = this.sel; if (k && e.key.startsWith('Arrow')) { e.preventDefault(); const a = this.mode === 'top' ? 0 : Math.round(this.orbit.getAzimuthalAngle() / (PI / 2)) * PI / 2, u = { f: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0] }[k], st = e.shiftKey ? 0.2 : 0.05; this.nudge(q, (u[0] * Math.cos(a) + u[1] * Math.sin(a)) * st, (-u[0] * Math.sin(a) + u[1] * Math.cos(a)) * st); return; } if (e.key === 'r' || e.key === 'R') { this.on.rotate(1); return; } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.on.remove(); return; } } if (!k || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (this.mode === 'walk') { this.keys.add(k); this.walkGoal = null; } else { const o = this.mode === 'inspect' ? this.turn : this.orbit, cam = this.mode === 'inspect' ? this.studioCam : this.cam, s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(o.target)); if (this.mode === 'top') return; if (k === 'l') s.theta -= 0.12; if (k === 'r') s.theta += 0.12; if (k === 'f') s.phi = Math.max(0.15, s.phi - 0.08); if (k === 'b') s.phi = Math.min(1.48, s.phi + 0.08); cam.position.setFromSpherical(s).add(o.target); o.autoRotate = false; this.camAnim = null; this.dirty = true; } });
    c.addEventListener('keyup', e => { this.keys.delete(K[e.key]); }); c.addEventListener('blur', () => this.keys.clear());
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(c.parentElement); this.resize();
  }
  resize() { const p = this.canvas.parentElement, w = p.clientWidth || 1, h = p.clientHeight || 1, dpr = Math.min(devicePixelRatio || 1, 2); if (dpr !== this.full) { this.full = this.quick = dpr; this.floor = Math.min(dpr, dpr > 1 ? 1 : 0.75); this.ratio(dpr); this.dirty = true; } if (w === this.W && h === this.H) return; const first = !this.W, dw = Math.abs(w - (this.W || 0)); this.W = w; this.H = h; this.r.setSize(w, h, false); for (const c of [this.cam, this.walkCam, this.studioCam]) { c.aspect = w / h; c.updateProjectionMatrix(); } this.studioCam.clearViewOffset(); this.on.size && this.on.size(); if (this.free4) this.frameIn(this.free4); this.walkCam.fov = w < h ? 78 : 64; this.walkCam.updateProjectionMatrix(); if (!first && this.room && !this.led && dw > 40 && this.mode !== 'inspect' && this.mode !== 'walk') this.go(this.mode, 500); this.dirty = true; }
  over(i) { if (this.meas.hover !== (i || null)) { this.meas.hover = i || null; this.dirty = true; } }
  tick(now) {
    if (this.posing) { this.last = now; return; }
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (this.anims.length) { this.anims = this.anims.filter(a => { const t = (now - a.t0) / a.d; if (t <= 0) return true; a.f(Math.min(1, t)); return t < 1; }); }
    if (this.camAnim) { const a = this.camAnim, t = Math.min(1, Math.max(0, (now - a.t0) / a.d)); a.f(t); if (t >= 1) { this.camAnim = null; this.orbit.update(); } }
    else if (this.mode === 'inspect') this.turn.update(); else if (this.mode !== 'walk') this.orbit.update();
    if (this.mode === 'walk' && this.room) {
      const f = (this.keys.has('f') ? 1 : 0) - (this.keys.has('b') ? 1 : 0), l = (this.keys.has('l') ? 1 : 0) - (this.keys.has('r') ? 1 : 0); if (l) { this.yaw += l * dt * 1.7; this.dirty = true; } if (f) { this.step(-Math.sin(this.yaw) * f * dt * 1.7, -Math.cos(this.yaw) * f * dt * 1.7); this.dirty = true; }
      if (this.walkGoal) { const p = this.walkCam.position, dx = this.walkGoal.x - p.x, dz = this.walkGoal.z - p.z, D = Math.hypot(dx, dz), v = Math.min(D, dt * 2.1), ox = p.x, oz = p.z; if (D < 0.06) this.walkGoal = null; else { this.step(dx / D * v, dz / D * v); if (Math.hypot(p.x - ox, p.z - oz) < v * 0.2) this.walkGoal = null; } this.dirty = true; }
      this.walkCam.rotation.set(this.pitch, this.yaw, 0);
    }
    if (this.hov) { const h = this.hit(this.hov), i = h && h.item && h.item; if (this.mode === 'house') this.on.hot && this.on.hot(h && h.home); this.canvas.style.cursor = i && !(this.mode === 'walk' && i.kind === 'rug') || h && (h.hung || h.home) ? 'pointer' : 'grab'; this.over(i); this.on.hover(i || (h && h.hung) || null, this.hov); if (this.edit && i) this.canvas.style.cursor = 'move'; this.hov = null; }
    this.live(dt, now); if (this.dirty) { this.dirty = false; this.adapt(now); this.fine.reset(); this.draw(); } else if (this.ran) this.rest(now); else this.fine.step(now);
  }
  /** in movimento conta la fluidita': se i quadri arrivano tardi si disegna con meno punti, e da fermi si torna alla nitidezza piena */
  adapt(now) {
    const gap = now - (this.drawn || 0); this.drawn = now; if (gap > 120) { this.ran = 1; this.beat = 0; return; } this.ran = (this.ran || 0) + 1; this.beat = this.beat ? this.beat + (gap - this.beat) * 0.12 : gap; if (this.ran === 3 && this.quick < this.full) this.ratio(this.quick);
    if (this.ran > 10 && this.beat > 24 && this.quick > this.floor) { this.quick = Math.max(this.floor, this.quick * 0.8); this.ratio(this.quick); this.ran = 3; this.beat = 0; }
  }
  rest(now) { if (now - this.drawn < 180) return; this.ran = 0; if (this.r.getPixelRatio() !== this.full) { this.ratio(this.full); this.draw(); } }
  ratio(v) { if (Math.abs(this.r.getPixelRatio() - v) > 0.01) this.r.setPixelRatio(v); }
  draw() {
    if (this.orbit && this.orbit.target) { const c = this.cam, n = Math.max(0.05, c.position.distanceTo(this.orbit.target) / 50); if (Math.abs(c.near - n) > n * 0.1) { c.near = n; c.updateProjectionMatrix(); } } // da lontano serve piu' precisione, altrimenti i pavimenti sfarfallano
    if (this.mode === 'fuori') return this.ext.draw(); if (this.rooms && this.mode === 'house') return this.drawHouse(); if (!this.room) return; if (!this.cut) this.outside(); if (this.mode === 'inspect') { this.r.render(this.studio, this.studioCam); this.meas.draw(this.studioCam); return; }
    const c = this.mode === 'walk' ? this.walkCam : this.cam, p = c.position;
    // si nascondono solo le pareti tra chi guarda e la stanza
    if (this.beams) this.beams.visible = p.y < this.room.h - 0.1; if (this.spotG) this.spotG.visible = p.y < this.room.h;
    const F = frames(this.room); this.walls.forEach((w, k) => { w.visible = this.cut || w.userData.rail || this.mode === 'top' || this.mode === 'walk' || toLocal(F[k], p.x, p.z)[1] > 0.001 && !this.veils(k, p.x, p.z, p.y); });
    // i mobili alti contro una parete nascosta coprirebbero la vista
    for (const g of this.groups) { const w = g.userData.wall; if (!w) continue; const v = this.walls[w.i].visible, up = g.children[0].getObjectByName('up'), side = g.children[0].getObjectByName('side'); if (side) { const q = g.userData.side; side.visible = !q || this.walls[q.i].visible; } if (up) up.visible = v; else g.visible = v || (this.edit && this.sel === g.userData.item && this.mode !== 'walk'); }
    for (const g of this.hangs) g.visible = this.mode !== 'top' && p.y < this.room.h; this.life.near(this.mode === 'walk' ? p : null); this.r.render(this.scene, c); this.on.frame && this.on.frame(c); this.meas.draw(c);
  }
}
