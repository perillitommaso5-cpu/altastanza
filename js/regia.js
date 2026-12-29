// La macchina da presa: stanze e casa pronte da riprendere, inquadrature, movimenti e montaggio dei video.
import * as THREE from 'three';
import { studio, eyes } from './ritratti.js';
import { inside, edgeDist, area } from './geom.js';
import { develop, expose } from './luce.js';
import { resolve } from './styles.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = t => t * t * (3 - 2 * t), glide = t => 0.5 - Math.cos(PI * clamp(t, 0, 1)) / 2;
export const DARK = '#171c1d', PAPER = '#efece5';
/** [chiave, nome, larghezza, altezza, dove serve] */
export const SHAPES = [['post', 'Post 4:5', 1080, 1350, 'Post e caroselli di Instagram'], ['reel', 'Verticale 9:16', 1080, 1920, 'Storie, reel e TikTok'], ['quadro', 'Quadrato', 1080, 1080, 'Post quadrati e profili'], ['largo', 'Orizzontale', 1920, 1280, 'Annunci, sito e stampa']];
/** apertura verticale adatta alla forma del quadro: in piedi si vede meno ai lati, quindi si apre di piu' */
export const lens = (w, h, tight) => { const a = w / h; return (a < 0.7 ? 78 : a < 0.9 ? 66 : a < 1.2 ? 60 : 52) + (tight ? 6 : 0); };

export function camera(stage) {
  const r = stage.r, X = studio(stage), held = new Map(); let W = 0, H = 0, last = '';
  const size = (w, h) => { if (w === W && h === H) return; W = w; H = h; r.setPixelRatio(1); r.setSize(w, h, false); };
  const mood = (m, t) => { if (m.lit === t) return; m.lit = t; const n = t === 'notte', k = t === 'tramonto'; if (m.rooms) { m.dusk = k; m.night = n; for (const q of m.rooms) { q.dusk = k; q.setNight(n); q.stale = true; } } else { m.dusk = k; m.setNight(n); } };
  const aim = c => { c.clearViewOffset(); c.aspect = W / H; c.updateProjectionMatrix(); };
  /** cosa si puo' nascondere per mostrare la stanza vuota: arredi, lampadari, quadri e tende */
  const bits = m => m.bits ||= [...m.groups.map(g => ({ o: g, y: g.position.y, hung: m.hangs.includes(g), rug: ['rug', 'mat'].includes(g.userData.item.kind), k: g.userData.item.kind })), ...[...m.hung.filter(q => q.o).map(q => q.o), ...m.walls.flatMap(w => w.children.filter(o => o.userData.item))].map(o => ({ o, y: o.position.y, wall: true, k: 'hung' }))];
  return {
    /** una stanza (dati del progetto), con uno stile diverso se serve */
    room(q, key = q.id) { if (held.has(key)) return held.get(key); const m = X.room(q); m.data = q; m.tight = area(q.room.poly) < 7; held.set(key, m); return m; },
    house(list, key = 'casa') {
      if (held.has(key)) return held.get(key); const m = Object.create(stage); Object.assign(m, { scene: new THREE.Scene(), orbit: {}, on: {}, cam: new THREE.PerspectiveCamera(26, 1, 0.3, 160), rooms: null, hull: null, hullG: null, night: false, dusk: false, mode: 'house', free4: null }); m.scene.background = new THREE.Color(DARK); m.setHouse(list); held.set(key, m); return m;
    },
    has: k => held.has(k), drop(k) { const m = held.get(k); if (!m) return; held.delete(k); if (m.rooms) m.dropHouse(); else X.free(m); },
    /** punti di vista pronti per questa forma di quadro */
    spots(m, w, h) {
      if (m.rooms) return [['Dall’alto', 0], ['Lato opposto', PI], ['Da sinistra', PI / 2], ['Da destra', -PI / 2]].map(([n, turn]) => ({ n, out: 1, turn, el: 0, zoom: 1 }));
      const f = lens(w, h, m.tight), E = eyes(m, w / h, f, 3).map((e, i) => ({ n: ['Principale', 'Altro lato', 'Terzo punto'][i], x: e.x, z: e.z, a: e.a, p: -0.1, y: 1.35, fov: f })); return [...E, { n: 'Dall’alto', out: 1, turn: 0, el: 0, zoom: 1 }, { n: 'Dall’alto, opposto', out: 1, turn: PI, el: 0, zoom: 1 }];
    },
    /** 0 = stanza vuota, 1 = arredata; in mezzo i pezzi arrivano uno dopo l'altro */
    fill(m, t) {
      const L = bits(m), n = L.length || 1; L.forEach((b, i) => { const rank = b.rug ? 0 : b.wall ? 0.78 : b.hung ? 0.72 : 0.08 + 0.62 * i / n, e = t >= 1 ? 1 : clamp((t - rank) / 0.2, 0, 1), k = 1 - Math.pow(1 - e, 3); b.o.traverse(o => { if (o === b.o) o.scale.setScalar(k > 0 ? 0.86 + 0.14 * k : 0.0001); }); b.gone = e <= 0; b.o.position.y = b.y + (b.wall ? 0 : (1 - k) * (b.hung ? 0.5 : b.rug ? 0.05 : 0.45)); }); m.filled = t; m.shadows();
    },
    /** disegna: v e' un punto di vista, dall'interno {x,z,a,p,y,fov} o dall'esterno {out,turn,el,zoom} */
    shoot(m, v, w, h, time = 'giorno', back = PAPER) {
      size(w, h); mood(m, time); m.W = w; m.H = h; const hide = m.rooms ? [] : bits(m).filter(b => b.gone);
      if (m.rooms || v.out) {
        m.mode = m.rooms ? 'house' : 'orbit'; m.scene.background = new THREE.Color(back); m.field = null; const c = m.cam; c.fov = m.rooms ? 26 : 28; aim(c); const { dir, target } = m.home(), s = new THREE.Spherical().setFromVector3(dir); s.theta += v.turn; s.phi = clamp(s.phi - v.el, 0.12, 1.32); s.radius = 1; const d = V().setFromSpherical(s), D = m.distFor(d, target, c) * 1.03 / v.zoom; c.near = Math.max(0.05, D / 50); c.updateProjectionMatrix(); c.position.copy(target).addScaledVector(d, D); c.lookAt(target); c.updateMatrixWorld();
      } else { m.mode = 'walk'; m.scene.background = new THREE.Color('#d9d6cf'); m.field = '#d9d6cf'; const c = m.walkCam; c.fov = v.fov; aim(c); c.position.set(v.x, v.y, v.z); c.rotation.set(v.p, v.a + PI, 0); c.updateMatrixWorld(); }
      const veil = on => { for (const b of hide) b.o.traverse(o => on ? o.layers.disable(0) : o.layers.enable(0)); }; this.veil = veil;
      veil(1); try { m.rooms ? m.drawHouse() : m.draw(); if (this.rich && !m.rooms) { const key = [m.id3 ||= Math.random(), time, m.mode].join(); expose(m, this.rich, key !== last); last = key; } } finally { veil(0); } return r.domElement;
    },
    /** come shoot, ma con la luce vera: ci mette qualche secondo. Rende null se nel frattempo non serve piu' */
    async fine(m, v, w, h, time, back, o = {}) { const go = () => this.shoot(m, v, w, h, time, back), cv = go(), veil = this.veil, alive = o.alive || (() => true); last = ''; let ok; veil(1); try { ok = await develop(m, o); } finally { veil(0); } return ok ? cv : alive() ? go() : null; },
    /** un passo avanti o indietro, senza uscire dalla stanza ne' finire dentro un mobile */
    walk(m, v, d) { const x = v.x + Math.sin(v.a) * d, z = v.z + Math.cos(v.a) * d; if (!inside(m.room.poly, x, z) || edgeDist(m.room.poly, x, z) < 0.12 || m.filled !== 0 && m.blocked(x, z) && !m.blocked(v.x, v.z)) return false; v.x = x; v.z = z; return true; },
    /** la casa da fuori: chi la apre la chiude */
    outside(S, F) { W = H = 0; last = ''; return X.outside(S, F); },
    clear() { for (const k of [...held.keys()]) this.drop(k); }, close() { this.clear(); W = H = 0; X.close(); }
  };
}

/** la stanza in un altro stile: stessi mobili e stesse misure, senza le scelte di colore fatte a mano */
export function restyled(q, id) { const strip = ({ model, mats, cols, finish, ...i }) => i; void strip; const L = q.look || {}; return { ...q, style: resolve(id, 0), look: { ...(L.light ? { light: L.light } : {}) }, photo: () => undefined, plan: { ...q.plan, finishes: {}, items: q.plan.items.map(i => i.pro ? i : strip(i)) } }; }

/* ---------- video ---------- */
export const FILMS = [['visita', 'Visita', 'una ripresa per ogni ambiente'], ['giro', 'Giro dall’alto', 'intorno alla casa o alla stanza'], ['dentro', 'Dentro la stanza', 'due inquadrature lente'], ['arredo', 'Prima e dopo', 'la stanza vuota si arreda'], ['luce', 'Dal giorno alla notte', 'stessa inquadratura, tre luci'], ['stili', 'Cambio di stile', 'stessa stanza, stili diversi']];
/** uno sguardo che scorre: si gira piano e avanza finche' c'e' posto */
function sweep(C, m, e, k = 1) { let ahead = 0; const p = { ...e }; while (ahead < 0.7 && C.walk(m, p, 0.1)) ahead += 0.1; const back = { ...e }, turn = 0.2 * k; return t => { const g = 0.35 * glide(t) + 0.65 * t; return { ...back, x: e.x + Math.sin(e.a) * ahead * g, z: e.z + Math.cos(e.a) * ahead * g, a: e.a + turn * (0.5 - g) }; }; }
/** monta il film: una lista di riprese {d, frame(ctx, t)} che si sfumano una nell'altra.
    `o` = {kind, rooms, house, secs, w, h, time, styles}; ogni stanza si costruisce quando serve e si libera dopo */
export function script(C, o) {
  const { w, h, rooms, house, secs, time } = o, L = [], put = (d, key, make, name) => L.push({ d, key, make, name }), q0 = rooms[0], at = (m, i) => C.spots(m, w, h).filter(v => !v.out)[i], orbit = (key, build, d, arc, name) => put(d, key, () => { const m = build(); return t => C.shoot(m, { out: 1, turn: arc * (t - 0.5), el: 0.06 * t, zoom: 1 + 0.07 * t }, w, h, time, DARK); }, name);
  if (o.kind === 'visita') { const n = rooms.length + (house ? 1.3 : 0), d = secs / n; if (house) orbit('casa', () => C.house(house), d * 1.3, 0.7, o.title || 'La casa'); for (const [i, q] of rooms.entries()) put(d, q.id, () => { const m = C.room(q), s = sweep(C, m, at(m, 0), i % 2 ? -1 : 1); return t => C.shoot(m, s(t), w, h, time); }, q.name); }
  if (o.kind === 'giro') house && !o.solo ? orbit('casa', () => C.house(house), secs, 1.9, o.title || 'La casa') : orbit(q0.id, () => C.room(q0), secs, 1.1, q0.name);
  if (o.kind === 'dentro') for (const i of [0, 1]) put(secs / 2, q0.id, () => { const m = C.room(q0), s = sweep(C, m, at(m, i) || at(m, 0), i ? -1 : 1); return t => C.shoot(m, s(t), w, h, time); }, i ? '' : q0.name);
  if (o.kind === 'arredo') put(secs, q0.id, () => { const m = C.room(q0), s = sweep(C, m, at(m, 0), 0.6); return t => { C.fill(m, clamp((t - 0.16) / 0.5, 0, 1)); return C.shoot(m, s(t), w, h, time); }; }, t => t < 0.16 ? 'Prima' : t > 0.68 ? 'Dopo' : '');
  if (o.kind === 'luce') for (const [i, t0] of ['giorno', 'tramonto', 'notte'].entries()) put(secs / 3, q0.id, () => { const m = C.room(q0), s = sweep(C, m, at(m, 0), 0.8); return t => C.shoot(m, s((i + t) / 3), w, h, t0); }, ['Giorno', 'Tramonto', 'Notte'][i]);
  if (o.kind === 'stili') { const all = [[q0.id, q0, q0.style.name], ...o.styles.map(s => { const q = restyled(q0, s); return [q0.id + s, q, q.style.name]; })]; all.forEach(([k, q, n], i) => put(secs / all.length, k, () => { const m = C.room(q, k), s = sweep(C, m, at(C.has(q0.id) ? C.room(q0) : m, 0), 0.8); return t => C.shoot(m, s((i + t) / all.length), w, h, time); }, n)); }
  let s = 0; for (const c of L) { c.a = s; s += c.d; c.b = s; } return L;
}
const FADE = 0.55;
/** disegna l'istante `now` (secondi) sul foglio; `free` lascia andare le stanze gia' passate */
export function paint(L, ctx, w, h, now, C) {
  const i = Math.max(0, L.findIndex(c => now < c.b)), c = L[now >= L[L.length - 1].b ? L.length - 1 : i], n = L[L.indexOf(c) + 1], pre = L[L.indexOf(c) - 1], run = (s, t) => { s.go ||= s.make(); const lead = L.indexOf(s) ? FADE / 2 : 0, tail = L.indexOf(s) < L.length - 1 ? FADE / 2 : 0; return s.go(clamp((t - s.a + lead) / (s.d + lead + tail), 0, 1)); };
  if (pre && now - c.a > FADE && !L.slice(L.indexOf(c)).some(z => z.key === pre.key)) { C.drop(pre.key); pre.go = null; }
  ctx.drawImage(run(c, now), 0, 0, w, h); const mixin = (s, a) => { ctx.globalAlpha = soft(clamp(a, 0, 1)); ctx.drawImage(run(s, now), 0, 0, w, h); ctx.globalAlpha = 1; };
  if (n && c.b - now < FADE / 2) mixin(n, 0.5 - (c.b - now) / FADE); else if (pre && now - c.a < FADE / 2) mixin(pre, 0.5 - (now - c.a) / FADE);
  const t = (now - c.a) / c.d, name = typeof c.name === 'function' ? c.name(t) : c.name; return { name, a: typeof c.name === 'function' ? 1 : soft(clamp(Math.min((now - c.a) / 0.5, (c.b - now) / 0.4), 0, 1)) };
}

/** formato video che questo browser sa scrivere: H.264 se c'e', altrimenti VP9 */
export async function codec(w, h, fps, rate) { if (typeof VideoEncoder === 'undefined') return null; for (const [c, box] of [['avc1.640028', 'avc'], ['avc1.4d0028', 'avc'], ['avc1.42e028', 'avc'], ['vp09.00.40.08', 'vp9']]) { const cfg = { codec: c, width: w, height: h, bitrate: rate, framerate: fps, ...(box === 'avc' ? { avc: { format: 'avc' } } : {}) }; try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return { cfg, box }; } catch (e) { /* prova il prossimo */ } } return null; }
/** scrive il video un quadro alla volta: la fluidita' non dipende dalla velocita' del computer. `draw(ctx, secondi)` */
export async function record({ w, h, secs, fps = 30, draw, tell, alive }) {
  const k = await codec(w, h, fps, Math.round(w * h * fps * 0.14)); if (!k) throw Object.assign(new Error('codec'), { code: 'codec' }); const { Muxer, ArrayBufferTarget } = await import('../lib/mp4-muxer.js'), mux = new Muxer({ target: new ArrayBufferTarget(), video: { codec: k.box, width: w, height: h, frameRate: fps }, fastStart: 'in-memory' }); let bad = null; const enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => { bad = e; } }); enc.configure(k.cfg);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d', { alpha: false }), N = Math.round(secs * fps);
  try { for (let i = 0; i < N; i++) { if (!alive()) throw new Error('fermato'); if (bad) throw bad; draw(ctx, i / fps); const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); tell((i + 1) / N); do await new Promise(r => setTimeout(r, 0)); while (enc.encodeQueueSize > 6 && !bad); } await enc.flush(); if (bad) throw bad; } finally { if (enc.state !== 'closed') enc.close(); }
  mux.finalize(); return { blob: new Blob([mux.target.buffer], { type: 'video/mp4' }), h264: k.box === 'avc', poster: cv };
}
