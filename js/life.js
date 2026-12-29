// Vita nella stanza: chi c'e', dove puo' camminare, cosa fa e con chi.
import * as THREE from 'three';
import { bbox, inside, edgeDist, frames, toWorld, windowsOf } from './geom.js';
import { opening, glazing, FLAT } from './layout.js';
import { near as post } from './pilastri.js';
import { Person, Pet, FOLK, DOGS, CATS, blink } from './figures.js';

const PI = Math.PI, STEP = 0.1, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }, any = a => a[Math.random() * a.length | 0];
export const MAX = { p: 4, d: 2, c: 2 };
const S = Person.stand;

/** celle libere del pavimento, solo quelle raggiungibili dal tratto piu' grande */
class Floor {
  constructor(room, items, R) {
    const b = this.b = bbox(room.poly), nx = this.nx = Math.ceil(b.w / STEP), nz = this.nz = Math.ceil(b.d / STEP), g = new Uint8Array(nx * nz), solid = items.filter(i => !FLAT.has(i.kind) && !i.up);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const [x, z] = this.xz(j * nx + i); if (inside(room.poly, x, z) && edgeDist(room.poly, x, z) > R && !post(room.pil, x, z, R) && !solid.some(o => { const c = Math.cos(o.rot), s = Math.sin(o.rot), dx = x - o.x, dz = z - o.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - o.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - o.d / 2)) < R; })) g[j * nx + i] = 1; }
    let best = [], seen = new Uint8Array(g.length); for (let k = 0; k < g.length; k++) if (g[k] && !seen[k]) { const q = [k]; seen[k] = 1; for (let h = 0; h < q.length; h++) for (const n of this.near4(q[h])) if (g[n] && !seen[n]) { seen[n] = 1; q.push(n); } if (q.length > best.length) best = q; }
    this.g = new Uint8Array(g.length); for (const k of best) this.g[k] = 1; this.cells = best;
  }
  xz(k) { return [this.b.x0 + (k % this.nx + 0.5) * STEP, this.b.z0 + ((k / this.nx | 0) + 0.5) * STEP]; }
  near4(k) { const { nx, nz } = this, i = k % nx, j = k / nx | 0, o = []; if (i) o.push(k - 1); if (i < nx - 1) o.push(k + 1); if (j) o.push(k - nx); if (j < nz - 1) o.push(k + nx); return o; }
  /** cella libera piu' vicina a un punto, entro `far` metri */
  close(x, z, far = 1, ok) { let b = -1, D = far; for (const k of this.cells) { const [u, v] = this.xz(k), d = Math.hypot(u - x, v - z); if (d < D && (!ok || ok(u, v))) { D = d; b = k; } } return b; }
  clear(a, b) { const D = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(D / 0.05); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / (n || 1), z = a[1] + (b[1] - a[1]) * i / (n || 1), u = Math.floor((x - this.b.x0) / STEP), v = Math.floor((z - this.b.z0) / STEP); if (u < 0 || v < 0 || u >= this.nx || v >= this.nz || !this.g[v * this.nx + u]) return false; } return true; }
  /** percorso da una cella all'altra, gia' raddrizzato; `shun`: punti da evitare se possibile */
  path(from, to, shun = []) {
    const { nx, nz, g } = this, cost = new Float32Array(g.length).fill(1e9), prev = new Int32Array(g.length).fill(-1), [tx, tz] = this.xz(to), heap = [[0, from]]; cost[from] = 0;
    const push = e => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    const done = new Uint8Array(g.length);
    while (heap.length) { const k = pop()[1]; if (k === to) break; if (done[k]) continue; done[k] = 1; const i = k % nx, j = k / nx | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = i + a, v = j + b, n = v * nx + u; if ((!a && !b) || u < 0 || v < 0 || u >= nx || v >= nz || !g[n] || (a && b && (!g[j * nx + u] || !g[v * nx + i]))) continue; const [x, z] = this.xz(n), c = cost[k] + (a && b ? 1.414 : 1) * STEP * (shun.some(s => Math.hypot(s[0] - x, s[1] - z) < 0.42) ? 7 : 1); if (c < cost[n]) { cost[n] = c; prev[n] = k; push([c + Math.hypot(x - tx, z - tz), n]); } } }
    if (from !== to && prev[to] < 0) return null; const p = []; for (let k = to; k >= 0; k = prev[k]) p.unshift(this.xz(k));
    const out = [p[0]]; for (let i = 0; i < p.length - 1;) { let j = p.length - 1; while (j > i + 1 && (!this.clear(p[i], p[j]) || shun.some(s => { const dx = p[j][0] - p[i][0], dz = p[j][1] - p[i][1], t = clamp(((s[0] - p[i][0]) * dx + (s[1] - p[i][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p[i][0] + dx * t - s[0], p[i][1] + dz * t - s[1]) < 0.42; }))) j--; out.push(p[j]); i = j; } return out;
  }
}

export class Life {
  constructor(stage) { this.stage = stage; this.group = new THREE.Group(); stage.scene.add(this.group); this.want = { p: 0, d: 0, c: 0 }; this.all = []; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.time = 0; }
  get on() { return this.all.length > 0 && this.group.visible; }
  /** quante persone, cani e gatti */
  set(n) {
    this.want = { ...n }; const list = [...FOLK.slice(0, n.p).map(f => ['p', f]), ...DOGS.slice(0, n.d).map(f => ['d', f]), ...CATS.slice(0, n.c).map(f => ['c', f])];
    this.all = this.all.filter(a => { const keep = list.some(([, f]) => f === a.f); if (!keep) { this.leave(a); this.group.remove(a.body.root); a.body.root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); } return keep; });
    for (const [t, f] of list) if (!this.all.some(a => a.f === f)) { const body = t === 'p' ? new Person(f) : new Pet(f), a = { t, f, body, x: 0, z: 0, up: 0, rot: rnd(2 * PI), G: null, mode: 'idle', left: 0, last: '' }; a.fresh = true; this.group.add(body.root); this.all.push(a); this.casting = null; }
    this.all.sort((a, b) => list.findIndex(l => l[1] === a.f) - list.findIndex(l => l[1] === b.f)); if (this.floor) this.settle(false);
  }
  /** la stanza e' cambiata: si rifanno percorsi e posti, e ognuno riparte da un punto libero */
  reset() {
    const { room, plan } = this.stage; this.floors = [new Floor(room, plan.items, 0.17), new Floor(room, plan.items, 0.12)]; this.floor = this.floors[0]; this.spots = this.places(); for (const a of this.all) a.fresh = true; this.settle(true);
  }
  /** le figure fanno ombra vera solo mentre si aggiorna quella del sole */
  cast(on) { if (this.casting === on) return; this.casting = on; for (const a of this.all) a.body.body.traverse(o => { if (o.isMesh) o.castShadow = on; }); }
  /** chi e' addosso a chi guarda sparisce per un attimo */
  near(p) { for (const a of this.all) if (!a.off) a.body.root.visible = !p || Math.hypot(p.x - a.x, p.z - a.z) > 0.5; }
  floorOf(a) { return this.floors[a.t === 'p' ? 0 : 1]; }
  settle(all) {
    this.short = 0; for (const a of this.all) if (a.fresh || all) this.leave(a);
    // chi non trova abbastanza pavimento libero resta fuori: una persona chiede circa 0,3 m2, un animale la meta'
    let room = Math.max(1, this.floor.cells.length * STEP * STEP / 0.3); for (const a of this.all) { const need = a.t === 'p' ? 1 : 0.5, out = !this.floorOf(a).cells.length || room < need; if (!out) room -= need; if (out !== !!a.off) a.fresh = true; a.out = out; }
    for (const a of this.all) { if (!a.fresh && !all) { continue; } a.fresh = false; const F = this.floorOf(a); if (a.out) this.leave(a); a.body.root.visible = !a.out; if (a.out) { this.short++; a.off = true; continue; } a.off = false; const others = this.all.filter(o => o !== a && !o.off && !o.fresh); let k = any(F.cells); for (let i = 0; i < 40 && others.some(o => { const [x, z] = F.xz(k); return Math.hypot(o.x - x, o.z - z) < 0.6; }); i++) k = any(F.cells);
      [a.x, a.z] = F.xz(k); a.up = 0; a.mode = 'idle'; a.left = 0; this.choose(a); if (a.act) { this.arrive(a, true); a.left = rnd(10, 1.2); } this.draw(a, 0.016, 0, true); }
    this.stage.dirty = true;
  }
  /** altezza della seduta sotto un punto, letta dal mobile vero */
  seat(g, x, z) { g.updateWorldMatrix(true, true); const R = new THREE.Raycaster(new THREE.Vector3(x, 1.15, z), new THREE.Vector3(0, -1, 0)), h = R.intersectObject(g.children[0], true).find(q => q.object.type === 'Mesh'); return h ? h.point.y : 0; }
  places() {
    const { room, plan, groups } = this.stage, out = [], F = this.floors[0], P = this.floors[1], night = this.stage.night; void night;
    const at = (i, x, z) => { const c = Math.cos(i.rot), s = Math.sin(i.rot); return [i.x + x * c + z * s, i.z - x * s + z * c]; };
    const add = (o, floor = F, far = 0.95) => { const k = floor.close(o.ax ?? o.x, o.az ?? o.z, far); if (k < 0) return; const [cx, cz] = floor.xz(k); if (o.stand) { o.x = cx; o.z = cz; } out.push({ ...o, k, floor }); };
    const lift = new Map(); for (const g of groups) { lift.set(g, g.children[0].position.y); g.children[0].position.y = 0; g.children[0].userData.sc = g.children[0].scale.x; g.children[0].scale.setScalar(1); }
    for (const i of plan.items) {
      const g = groups.find(q => q.userData.item === i); if (!g) continue; const K = i.kind;
      const sit = (lx, lz, o = {}) => { const [x, z] = at(i, lx, lz), y = o.y || this.seat(g, x, z); if (y < 0.28 || y > 0.82) return; const [ax, az] = at(i, lx * (o.side ? 0 : 1) + (o.side || 0), o.side ? lz : i.d / 2 + 0.22); add({ use: 'sit', kind: K, item: i, x, z, y, rot: i.rot, ax, az, who: 'p', ...o }); };
      if (K === 'sofa' || K === 'corner') { const sw = Math.max(0.6, i.w - (K === 'sofa' ? 0.95 : 0.7)), n = Math.max(1, Math.floor(sw / 0.6)), low = Math.min(...Array.from({ length: n }, (_, j) => this.seat(g, ...at(i, (j - (n - 1) / 2) * sw / n, i.d / 2 - 0.3)))); for (let j = 0; j < n; j++) { const lx = (j - (n - 1) / 2) * sw / n, [x, z] = at(i, lx, i.d / 2 - 0.4), y = low; sit(lx, i.d / 2 - 0.42, { soft: true, y }); if (y > 0.25 && y < 0.7) { const [ax, az] = at(i, lx, i.d / 2 + 0.18); add({ use: 'nap', kind: K, item: i, x, z, y, rot: i.rot + rnd(0.7, -0.7), ax, az, who: 'c' }, P); } } }
      if (K === 'armchair') { sit(0, 0.06, { soft: true }); const [x, z] = at(i, 0, 0.05), [ax, az] = at(i, 0, i.d / 2 + 0.18), y = this.seat(g, x, z); if (y > 0.25 && y < 0.7) add({ use: 'nap', kind: K, item: i, x, z, y, rot: i.rot + rnd(0.6, -0.6), ax, az, who: 'c' }, P); }
      if (K === 'chair') sit(0, 0.02, { side: i.w / 2 + 0.25 }); if (K === 'stool') sit(0, 0, { side: i.w / 2 + 0.25, high: true }); if (K === 'bench') sit(0, 0); if (K === 'pouf') sit(0, 0);
      if (K === 'bed') { const w = i.w, n = w > 1.35 ? 2 : 1; for (let j = 0; j < n; j++) { const e = n > 1 ? (j ? 1 : -1) : 0, lx = e * w * 0.24, [x, z] = at(i, lx, -i.d / 2 + 1.12), y = this.seat(g, x, z); if (y > 0.3 && y < 0.95) for (const m of n > 1 ? [e] : [1, -1]) { const [ax, az] = at(i, m * (w / 2 + 0.28), 0.1); add({ use: 'lie', kind: K, item: i, x, z, y, rot: i.rot, ax, az, who: 'p' }); break; } const [cx, cz] = at(i, lx, i.d / 2 - 0.45), cy = this.seat(g, cx, cz), [ax, az] = at(i, lx, i.d / 2 + 0.2); if (cy > 0.3 && cy < 0.9) add({ use: 'nap', kind: K, item: i, x: cx, z: cz, y: cy, rot: i.rot + rnd(1.2, -1.2), ax, az, who: 'c' }, P, 1.2); } }
      if (K === 'kitchen') { const n = Math.max(1, Math.floor(i.w / 0.9)); for (let j = 0; j < n; j++) { const [x, z] = at(i, (j - (n - 1) / 2) * 0.9, i.d / 2 + 0.2); add({ use: 'cook', kind: K, item: i, x, z, stand: true, rot: i.rot + PI, who: 'p' }, F, 0.4); } }
      if (K === 'island') { const back = plan.items.some(o => o.kind === 'stool' && o.under === 'island' && (o.x - i.x) * Math.sin(i.rot) + (o.z - i.z) * Math.cos(i.rot) > 0) ? -1 : 1; for (const lx of [-i.w / 4, i.w / 4]) { const [x, z] = at(i, lx, back * (i.d / 2 + 0.2)); add({ use: 'cook', kind: K, item: i, x, z, stand: true, rot: i.rot + (back > 0 ? PI : 0), who: 'p' }, F, 0.4); } }
      if (K === 'vanity') for (const lx of i.w > 1 ? [-i.w / 4, i.w / 4] : [0]) { const [x, z] = at(i, lx, i.d / 2 + 0.2); add({ use: 'wash', kind: K, item: i, x, z, stand: true, rot: i.rot + PI, who: 'p' }, F, 0.45); }
      if (K === 'bookcase' || K === 'wardrobe') for (const lx of i.w > 1.3 ? [-i.w / 4, i.w / 4] : [0]) { const [x, z] = at(i, lx, i.d / 2 + 0.28); add({ use: K === 'bookcase' ? 'shelf' : 'dress', kind: K, item: i, x, z, stand: true, rot: i.rot + PI, who: 'p' }, F, 0.45); }
      if (K === 'plant') { const k = F.close(i.x, i.z, 1); if (k >= 0) { const [x, z] = F.xz(k); add({ use: 'plant', kind: K, item: i, x, z, stand: true, rot: Math.atan2(i.x - x, i.z - z), who: 'p' }); } }
      if (K === 'rug' || K === 'mat') for (let j = 0; j < (K === 'rug' ? 4 : 1); j++) { const [x, z] = at(i, rnd(i.w * 0.4, -i.w * 0.4), rnd(i.d * 0.4, -i.d * 0.4)); add({ use: 'rest', kind: K, item: i, x, z, stand: true, rot: rnd(PI, -PI), who: 'dc' }, P, 0.6); }
    }
    for (const g of groups) { g.children[0].position.y = lift.get(g); g.children[0].scale.setScalar(g.children[0].userData.sc); }
    for (const o of windowsOf(room)) { const f = frames(room)[o.wall], q = opening(room, o); if (glazing(room, o).y0 > 1.45) continue; const [x, z] = toWorld(f, q.x, 0.42); add({ use: 'view', kind: 'window', x, z, stand: true, rot: f.rot + PI, who: 'p' }, F, 0.7); if (glazing(room, o).y0 < 0.6) { const [u, v] = toWorld(f, q.x + rnd(0.4, -0.4), 0.5); add({ use: 'view', kind: 'window', x: u, z: v, stand: true, rot: f.rot + PI, who: 'dc' }, P, 0.7); } }
    return out;
  }
  leave(a) { if (a.act && a.act.spot) a.act.spot.by = null; if (a.act && a.act.pal) a.act.pal.held = null; a.act = null; }
  /** un punto libero lontano dagli altri */
  apart(a, F) { let best = F.cells[0], D = -1; for (let i = 0; i < 9; i++) { const k = any(F.cells), [x, z] = F.xz(k), d = Math.min(1.2, ...this.all.filter(o => o !== a && !o.off).map(o => { const [u, v] = o.act ? (o.act.spot ? [o.act.spot.x, o.act.spot.z] : this.floorOf(o).xz(o.act.k)) : [o.x, o.z]; return Math.hypot(u - x, v - z); })); if (d > D) { D = d; best = k; } } return best; }
  /** cosa fare adesso */
  choose(a) {
    this.leave(a); const F = this.floorOf(a), night = this.stage.night, bed = this.stage.type === 'camera', free = this.spots.filter(s => !s.by && s.who.includes(a.t) && !(s.item && this.spots.some(q => q !== s && q.by && q.item === s.item && Math.hypot(q.x - s.x, q.z - s.z) < (s.use === 'nap' || q.use === 'nap' ? 0.42 : 0.5)))), opts = [], opt = (w, act) => { const [x, z] = act.spot ? [act.spot.x, act.spot.z] : F.xz(act.k); if (this.all.some(o => { if (o === a || o.off || o === act.pal || o === act.face) return false; const [u, v] = o.act ? (o.act.spot ? [o.act.spot.x, o.act.spot.z] : this.floorOf(o).xz(o.act.k)) : [o.x, o.z]; return Math.hypot(u - x, v - z) < (a.t === 'p' && o.t === 'p' ? 0.5 : 0.38); })) return; if (act.key !== a.last || Math.random() < 0.15) opts.push([w, act]); };
    const calm = this.all.filter(o => o !== a && !o.off && o.act && o.mode === 'do' && !o.held);
    if (a.t === 'p') {
      for (const s of free) { const w = { sit: s.kind === 'chair' ? 0.7 : s.kind === 'pouf' || s.kind === 'bench' ? 0.4 : 1.6, lie: a.f.kid && !night ? 0.3 : night ? 3 : 0.9, cook: a.f.kid ? 0 : 4, wash: 2, shelf: 0.8, dress: 0.7, plant: 0.35, view: 0.8 }[s.use]; if (w) opt(w / Math.sqrt(free.filter(q => q.use === s.use).length), { key: s.use + (s.use === 'sit' ? s.kind : ''), use: s.use, spot: s, k: s.k, time: { sit: rnd(26, 14), lie: rnd(34, 20), cook: rnd(18, 10), wash: rnd(14, 8), shelf: rnd(8, 5), dress: rnd(8, 5), plant: rnd(7, 4), view: rnd(12, 7) }[s.use], how: s.use === 'sit' ? any(night || s.high ? ['cup', 'chat'] : s.kind === 'chair' ? ['book', 'cup', 'chat'] : ['book', 'book', 'cup', 'chat', 'rest']) : s.use === 'lie' ? (night ? 'sleep' : any(['book', 'rest'])) : Math.random() < 0.5 ? 'a' : 'b' }); }
      for (const o of calm) if (o.t !== 'p' && o.up < 0.05 && o.act.use !== 'wash') { const k = F.close(o.x, o.z, 1.1, (x, z) => Math.hypot(x - o.x, z - o.z) > 0.46); if (k >= 0) opt(1.5, { key: 'pet', use: 'pet', pal: o, k, time: rnd(9, 6) }); }
      for (const o of calm) if (o.t === 'p' && ['sit', 'cook', 'view'].includes(o.act.use)) { const k = F.close(o.x + Math.sin(o.rot) * (o.act.use === 'sit' ? 0.95 : 0), o.z + Math.cos(o.rot) * (o.act.use === 'sit' ? 0.95 : 0), 1.5, (x, z) => Math.hypot(x - o.x, z - o.z) > 0.8); if (k >= 0) opt(0.7, { key: 'talk', use: 'talk', face: o, k, time: rnd(12, 7) }); }
    } else {
      for (const s of free) opt({ nap: night ? 2 : 1.2, rest: a.t === 'd' ? 1.3 : 0.5, view: a.t === 'c' ? 0.9 : 0.35 }[s.use] / Math.sqrt(free.filter(q => q.use === s.use).length), { key: s.use, use: s.use, spot: s, k: s.k, time: rnd(26, 14), how: s.use === 'view' ? 'sit' : any(night || bed ? ['lie', 'sleep', 'sleep'] : ['lie', 'lie', 'sleep', 'sit']) });
      const m = this.all.filter(o => o.t === 'p' && !o.off); for (const o of m) { const k = F.close(o.x + Math.sin(o.rot) * 0.5, o.z + Math.cos(o.rot) * 0.5, 1.3, (x, z) => Math.hypot(x - o.x, z - o.z) > 0.42); if (k >= 0) opt(a.t === 'd' ? 1.3 : 0.4, { key: 'near', use: 'near', face: o, k, time: rnd(12, 7), how: 'sit' }); }
      const o = this.all.find(q => q !== a && q.t !== 'p' && !q.off); if (o) { const k = F.close(o.x, o.z, 1.2, (x, z) => Math.hypot(x - o.x, z - o.z) > 0.55); if (k >= 0) opt(0.35, { key: 'mate', use: 'near', face: o, k, time: rnd(8, 5), how: any(['sit', 'stand']) }); }
    }
    { const k = this.apart(a, F); opt(a.t === 'p' ? 0.25 : 0.5, { key: 'stroll', use: 'stroll', k, time: rnd(5, 2.5), how: 'stand' }); }
    let r = rnd(opts.reduce((n, o) => n + o[0], 0)), act = opts.length ? opts[0][1] : { key: 'stroll', use: 'stroll', k: this.apart(a, F), time: 4, how: 'stand' }; for (const [w, o] of opts) { r -= w; if (r <= 0) { act = o; break; } }
    a.act = act; a.last = act.key; if (act.spot) act.spot.by = a; if (act.pal) { act.pal.held = a; act.pal.left = Math.max(act.pal.left, 14); }
    const from = F.close(a.x, a.z, 9), still = this.all.filter(o => o !== a && !o.off && o.mode === 'do').map(o => [o.x, o.z]); a.path = F.path(from, act.k, still) || [[a.x, a.z]]; a.leg = 1; a.mode = a.up > 0.05 || a.seated ? 'rise' : 'go'; a.t0 = 0; a.from = [a.x, a.z, a.rot, a.up]; a.exit = F.xz(from); if (a.path.length < 2) a.leg = a.path.length;
  }
  /** arrivato alla meta: prende posto */
  arrive(a, now) {
    const c = a.act, s = c.spot, [x, z] = this.floorOf(a).xz(c.k); if (now) { a.x = x; a.z = z; } a.mode = 'take'; a.t0 = now ? 9 : 0; a.from = [a.x, a.z, a.rot, 0]; let to = [x, z, a.rot, 0];
    if (s) to = [s.x, s.z, s.rot, a.t === 'p' ? 0 : s.y || 0]; else if (c.pal || c.face) { const o = c.pal || c.face; to = [x, z, Math.atan2(o.x - x, o.z - z), 0]; }
    if (s && s.use === 'sit') { const b = 0.02; to[0] -= Math.sin(s.rot) * b; to[1] -= Math.cos(s.rot) * b; } a.to = to; a.left = c.time * (now ? rnd(1, 0.4) : 1); a.seated = !!(s && (s.use === 'sit' || s.use === 'lie'));
    if (now) { [a.x, a.z, a.rot, a.up] = to; a.mode = 'do'; }
  }
  update(dt) {
    this.time += dt; for (const a of this.all) { if (a.off) continue; let v = 0;
      if (a.mode === 'rise') { a.t0 += dt / (a.up > 0.05 ? 0.55 : 1.2); const t = Math.min(1, a.t0), e = t * t * (3 - 2 * t); a.x = a.from[0] + (a.exit[0] - a.from[0]) * e; a.z = a.from[1] + (a.exit[1] - a.from[1]) * e; a.up = a.from[3] * (1 - e) + (a.from[3] ? Math.sin(t * PI) * 0.12 : 0); if (t >= 1) { a.up = 0; a.seated = false; a.mode = 'go'; } }
      else if (a.mode === 'go') {
        const p = a.path[a.leg]; if (!p) { this.arrive(a); } else { const dx = p[0] - a.x, dz = p[1] - a.z, D = Math.hypot(dx, dz), h = Math.atan2(dx, dz), off = turn(h - a.rot); a.rot += clamp(off, -dt * 5.5, dt * 5.5); const top = a.t === 'p' ? (a.f.kid ? 0.85 : a.f.old ? 0.55 : 0.75) : a.t === 'd' ? 0.8 : 0.65, last = a.leg === a.path.length - 1;
          const ahead = this.all.some((o, i) => o !== a && !o.off && o.mode === 'go' && i < this.all.indexOf(a) && Math.hypot(o.x - a.x, o.z - a.z) < 0.55 && Math.cos(Math.atan2(o.x - a.x, o.z - a.z) - h) > 0.3); a.wait = ahead ? (a.wait || 0) + dt : 0;
          v = ahead && a.wait < 2 ? 0 : top * clamp(1.2 - Math.abs(off) * 1.1, 0, 1) * (last ? clamp(D / 0.3, 0.3, 1) : 1); a.v = (a.v || 0) + (v - (a.v || 0)) * Math.min(1, dt * 6); v = a.v; const m = Math.min(D, v * dt); if (D > 1e-4) { a.x += dx / D * m; a.z += dz / D * m; } if (D - m < 0.03) a.leg++; } }
      else if (a.mode === 'take') { a.t0 += dt / (a.act.spot && !a.act.spot.stand ? (a.t === 'p' ? 1.25 : 0.6) : 0.5); const t = Math.min(1, a.t0), e = t * t * (3 - 2 * t), [x, z, r, u] = a.from, T = a.to; a.x = x + (T[0] - x) * e; a.z = z + (T[1] - z) * e; a.rot = r + turn(T[2] - r) * e; a.up = u + (T[3] - u) * e + (T[3] > 0.05 ? Math.sin(t * PI) * 0.16 : 0); if (t >= 1) a.mode = 'do'; a.v = 0; }
      else { a.left -= dt; if (a.act && a.act.pal && a.act.pal.mode !== 'do') a.left = 0; if (a.left <= 0 && !a.held) this.choose(a); if (a.held && a.held.act && a.held.act.pal !== a) a.held = null; }
      this.draw(a, dt, a.mode === 'go' ? v : 0); }
  }
  /** direzione dello sguardo verso un altro, rispetto a dove punta il corpo */
  look(a, o) { return clamp(turn(Math.atan2(o.x - a.x, o.z - a.z) - a.rot), -1.1, 1.1); }
  draw(a, dt, v, snap) {
    const b = a.body, r = b.root, c = a.act || {}, T = this.time + (a.f.h || a.f.L) * 40, doing = a.mode === 'do' || (a.mode === 'take' && a.t0 > 0.15); r.position.set(a.x, a.t === 'p' ? 0 : a.up, a.z); r.rotation.y = a.rot; b.up = a.up; blink(b, doing && c.how === 'sleep' || Math.sin(T * 1.3) > 0.996);
    if (a.t !== 'p') { const Q = Pet.poses(a.f); let G = Q.stand; if (doing) G = { ...(Q[c.how] || Q.stand) }; else if (a.mode === 'rise') G = Q.stand; b.wag = a.held ? 1 : c.use === 'near' && doing ? 0.8 : a.mode === 'go' ? 0.35 : 0.1; if (doing && c.how !== 'sleep') { const o = a.held || c.face; G = { ...G, hy: o ? this.look(a, o) : Math.sin(T * 0.45) * 0.5, h: G.h - (o && o.t === 'p' ? 0.25 : 0) }; if (a.t === 'c' && c.how === 'sit' && Math.sin(T * 0.21) > 0.6) G = { ...G, n: 1.45, h: 0.2, hy: 0.7 + Math.sin(T * 6) * 0.05 }; } if (a.t === 'd' && a.mode === 'go') G = { ...G, n: 0.8 }; b.pose(G, dt, v, snap); return; }
    const s = a.f.h, sp = c.spot; let G = S(); b.book.visible = b.cup.visible = b.spoon.visible = false;
    if (doing) {
      const near = this.all.filter(o => o !== a && !o.off && Math.hypot(o.x - a.x, o.z - a.z) < 2.4), pal = c.face || near.find(o => o.t === 'p' && o.mode === 'do') || near.find(o => o.mode === 'go') || near[0], talk = Math.max(0, Math.sin(T * 0.55)) * (pal && pal.t === 'p' ? 1 : 0), wave = Math.sin(T * 3.1) * 0.045 * talk;
      if (c.use === 'sit') {
        const y = (sp.y + 0.075 * s) / s, dangle = Math.max(0, y - 0.6); G = S({ y, lean: sp.soft ? -0.12 : 0.03, flz: 0.43 - dangle * 0.2, frz: 0.46 - dangle * 0.2, fly: dangle, fry: dangle, open: 0.09, aly: -0.4, alz: 0.3, ary: -0.4, arz: 0.3, alr: 0.05, arr: 0.05 });
        if (c.how === 'book') { b.book.visible = true; Object.assign(G, { aly: -0.27, ary: -0.27, alz: 0.34, arz: 0.34, hx: 0.42, alr: -0.02, arr: -0.02 }); if (Math.sin(T * 0.4) > 0.94) G.arz = 0.4; }
        else if (c.how === 'cup') { b.cup.visible = true; const q = Math.max(0, Math.sin(T * 0.5) * 1.8 - 0.8); Object.assign(G, { ary: -0.27 + 0.27 * q, arz: 0.34 - 0.06 * q, arr: -0.12 * q, hx: 0.05 - 0.15 * q }); }
        else if (c.how === 'chat') Object.assign(G, { ary: -0.3 + wave * 2 + 0.08 * talk, arz: 0.32 + wave });
        if (c.how !== 'book' && pal) G.hy = this.look(a, pal) * 0.85; if (sp.kind === 'chair' && c.how !== 'book') { G.lean = 0.08; G.aly = -0.3; G.alz = 0.36; }
      } else if (c.use === 'lie') { G = S({ y: (sp.y + 0.1 * s) / s, tilt: -PI / 2, lean: 0.1, hx: 0.12, aly: -0.36, alz: 0.2, ary: -0.36, arz: 0.2, alr: -0.2, arr: -0.2, flz: -0.05, frz: -0.05, open: 0.05 }); if (c.how === 'book') { b.book.visible = true; Object.assign(G, { aly: -0.27, ary: -0.27, alz: 0.34, arz: 0.34, alr: 0, arr: 0, hx: 0.4, fry: 0.14, frz: 0.12 }); } }
      else if (c.use === 'cook') { const low = 0.93 / s, h = low - 1.33; b.spoon.visible = c.how === 'a'; G = S({ lean: 0.1, hx: 0.42, aly: h + 0.03, alz: 0.4, ary: h + 0.12 + (c.how === 'a' ? 0 : Math.abs(Math.sin(T * 5)) * 0.05), arz: 0.38, arr: 0.02, alr: 0 }); if (c.how === 'a') { G.arz += Math.sin(T * 4) * 0.045; G.arr += Math.cos(T * 4) * 0.1; } if (pal && talk > 0.7) { G.hy = this.look(a, pal) * 0.8; G.hx = 0.1; } }
      else if (c.use === 'wash') { const q = Math.sin(T * 0.6) > 0; G = q ? S({ lean: 0.34, hx: 0.3, aly: -0.36, alz: 0.42, ary: -0.36 + Math.sin(T * 6) * 0.015, arz: 0.42 + Math.cos(T * 6) * 0.015, alr: -0.18, arr: -0.18 }) : S({ lean: 0.1, hx: 0.05, aly: -0.4, alz: 0.34, ary: 0.03, arz: 0.24 + Math.sin(T * 9) * 0.012, arr: -0.32 }); }
      else if (c.use === 'shelf' || c.use === 'dress') { const q = Math.sin(T * 0.8) * 0.5 + 0.5; G = S({ hx: -0.1 - 0.15 * q, ary: 0.06 + 0.16 * q, arz: 0.42, arr: 0.06, aly: c.how === 'a' ? -0.4 : -0.545, alz: 0.1, hy: Math.sin(T * 0.5) * 0.3 }); }
      else if (c.use === 'plant') G = S({ lean: 0.22, hx: 0.3, ary: -0.16, arz: 0.44 + Math.sin(T * 1.4) * 0.03, aly: -0.3, alz: 0.36 });
      else if (c.use === 'view') { b.cup.visible = c.how === 'a'; const q = Math.max(0, Math.sin(T * 0.5) * 1.8 - 0.8); G = S({ hy: Math.sin(T * 0.3) * 0.35, ...(c.how === 'a' ? { ary: -0.24 + 0.26 * q, arz: 0.32 - 0.06 * q, arr: -0.1 * q } : { aly: -0.5, alz: -0.1, ary: -0.5, arz: -0.1, alr: -0.1, arr: -0.1 }) }); }
      else if (c.use === 'pet') { const o = c.pal, D = Math.hypot(o.x - a.x, o.z - a.z), low = o.f.L * 1.15 * (o.act && o.act.how === 'sit' ? 1.25 : 0.7); G = S({ y: a.f.kid ? 0.5 : 0.42, lean: 0.52, hx: 0.12, flz: 0.16, frz: -0.12, open: 0.14, aly: -0.36, alz: 0.24, ary: clamp(low / s - 0.75, -0.52, -0.1) + Math.sin(T * 3.4) * 0.015, arz: clamp(D / s - 0.2, 0.2, 0.48) + Math.sin(T * 3.4) * 0.05, arr: -0.1 }); }
      else if (c.use === 'talk') G = S({ ary: -0.28 + wave * 2, arz: 0.3 + wave, aly: talk > 0.5 ? -0.3 : -0.52, alz: talk > 0.5 ? 0.28 - wave : 0.06, hx: c.face.seated && !a.seated ? 0.25 : 0.03, hy: this.look(a, c.face) });
      else if (pal) G.hy = this.look(a, pal) * 0.7;
    } else if (a.mode === 'go' && a.act && a.act.pal) G.hx = 0.2;
    if (a.mode === 'rise' && a.t0 < 0.55 && a.seated) { G = { ...b.P, lean: 0.4 * (1 - Math.max(0, b.P.tilt / -1.6)), tilt: a.t0 > 0.15 ? 0 : b.P.tilt }; }
    if (a.mode === 'take' && sp && sp.use === 'lie' && a.t0 < 0.6) { G = S({ y: (sp.y + 0.12) / s, lean: 0.1, flz: 0.35, frz: 0.35 }); }
    b.up = 0; b.pose(G, dt, v, snap);
  }
}
