// Misure disegnate sopra il 3D: quote del mobile, distanze da pareti e arredi, dimensioni della stanza.
import * as THREE from 'three';
import { describe } from './furniture.js';
import { opening, glazing } from './layout.js';
import { frames, toWorld, toLocal } from './geom.js';

const NS = 'http://www.w3.org/2000/svg', FLAT = ['rug', 'mat'], cm = v => Math.round(v * 100) + ' cm', mt = v => v.toFixed(2).replace('.', ',') + ' m';
/** larghezza × profondita' × altezza in centimetri; i tappeti non hanno altezza */
export const sizes = (i, style) => { const d = describe(i, style); return [d.w, d.d, ...(FLAT.includes(i.kind) ? [] : [d.h])].map(v => Math.round(v * 100)).join(' × ') + ' cm'; };

/** ingombro del pezzo nel suo sistema: centro, mezze misure e altezza */
function box(i, style) {
  const d = describe(i, style), ang = i.kind === 'corner';
  return { x: i.x, z: i.z, c: Math.cos(i.rot), s: Math.sin(i.rot), ox: ang ? -i.chaise * (i.full - i.w) / 2 : 0, oz: ang ? (i.cd - i.d) / 2 : 0, a: d.w / 2, b: d.d / 2, w: d.w, d: d.d, h: (i.up || 0) + d.h, tall: d.h, flat: FLAT.includes(i.kind) };
}
const out = (B, x, y, z) => { const u = x + B.ox, v = z + B.oz; return [B.x + u * B.c + v * B.s, y, B.z - u * B.s + v * B.c]; };
const into = (B, x, z) => { const dx = x - B.x, dz = z - B.z; return [dx * B.c - dz * B.s - B.ox, dx * B.s + dz * B.c - B.oz]; };
const ring = B => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = out(B, u * B.a, 0, v * B.b); return [p[0], p[2]]; });

/** distanza libera piu' corta da ognuno dei quattro lati, con il punto in cui si misura */
export function clearances(room, items, i, mates) {
  const rect = o => ({ x: o.x, z: o.z, c: Math.cos(o.rot), s: Math.sin(o.rot), ox: 0, oz: 0, a: o.w / 2, b: o.d / 2 });
  const parts = [i, ...(i.kind === 'corner' ? mates : [])].map(rect), near = items.filter(o => o !== i && !mates.includes(o) && !FLAT.includes(o.kind) && o.kind !== 'ceiling' && !o.up === !i.up).map(rect), loops = [room.poly, ...[...near, ...(room.pil || []).map(rect)].map(ring)];
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => {
    let best = null;
    for (const B of parts) {
      const half = (dx ? B.b : B.a) - 0.01, start = dx ? B.a : B.b, g = dx || dz;
      // t corre lungo il lato, n esce dal lato
      const segs = loops.flatMap(l => { const p = l.map(([x, z]) => { const [u, v] = into(B, x, z); return dx ? [v, u * g] : [u, v * g]; }); return p.map((q, k) => [q, p[(k + 1) % p.length]]); });
      const ts = [0, half, -half, ...segs.flatMap(([p]) => [p[0] - 0.002, p[0] + 0.002]).filter(t => Math.abs(t) < half)];
      for (const t of ts) {
        // il tratto infilato sotto un altro mobile (una sedia nel tavolo) non ha spazio da misurare
        const [px, , pz] = dx ? out(B, start * g, 0, t) : out(B, t, 0, start * g); if (near.some(o => { const [u, v] = into(o, px, pz); return Math.abs(u) < o.a - 0.001 && Math.abs(v) < o.b - 0.001; })) continue;
        let n = Infinity; for (const [p, q] of segs) { if ((p[0] - t) * (q[0] - t) > 0 || Math.abs(p[0] - q[0]) < 1e-6) continue; const v = p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0]); if (v > start - 0.03 && v < n) n = v; }
        const D = n - start; if (n < Infinity && (!best || D < best.D - 0.004)) best = { D, from: dx ? out(B, start * g, 0, t) : out(B, t, 0, start * g), to: dx ? out(B, n * g, 0, t) : out(B, t, 0, n * g) };
      }
    }
    return best && best.D > 0.03 ? best : null;
  }).filter(Boolean);
}

export class Measure {
  constructor(stage, host) {
    this.stage = stage; this.on = false; this.hover = null; this.host = host; this.pool = [];
    const svg = this.svg = document.createElementNS(NS, 'svg'); this.paths = ['size under', 'gap under', 'size', 'gap', 'dots'].map(c => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', c); svg.append(p); return p; }); host.append(svg);
  }
  /** segmento tra due punti della stanza, tagliato davanti alla camera */
  line(p, q) {
    const w = v => new THREE.Vector4(...v, 1).applyMatrix4(this.M), a = w(p), b = w(q), e = 0.08; if (a.w < e && b.w < e) return null;
    if (a.w < e) a.lerp(b, (e - a.w) / (b.w - a.w)); else if (b.w < e) b.lerp(a, (e - b.w) / (a.w - b.w)); const f = v => [(v.x / v.w + 1) / 2 * this.stage.W, (1 - v.y / v.w) / 2 * this.stage.H]; return [f(a), f(b)];
  }
  /** quota con un punto a ogni estremita' */
  quote(p, q, text, kind = 'size', must = true) {
    const l = this.line(p, q); if (!l) return; const [a, b] = l, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 3) return; const n = v => v.toFixed(1);
    this.d[kind] += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`; for (const v of [a, b]) this.dots += `M${n(v[0])} ${n(v[1])}h.01`; const at = t => [a[0] + dx * t, a[1] + dy * t], s = Math.abs(dx) > Math.abs(dy) ? [0, 25] : [38, 0];
    this.label(text, kind, [at(0.5), at(0.32), at(0.68), ...[1, -1, 2, -2].map(k => { const m = at(0.5); return [m[0] + s[0] * k, m[1] + s[1] * k]; })], must);
  }
  /** scritta nel primo posto libero; se non e' indispensabile e non c'e' posto, si omette */
  label(text, kind, spots, must) {
    if (must) { const [x, y] = spots[0]; spots = [...spots, ...[[0, 27], [0, -27], [50, 27], [-50, 27], [50, -27], [-50, -27], [70, 0], [-70, 0], [0, 54], [0, -54], [60, 54], [-60, 54], [60, -54], [-60, -54], [0, -81]].map(([u, v]) => [x + u, y + v])]; } const w = text.length * 7.2 + 20, h = 25, { W, H } = this.stage, r = spots.map(([x, y]) => [Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)), Math.max(h / 2 + 4, Math.min(H - h / 2 - 4, y)), Math.hypot(x - W / 2, y - H / 2)]);
    const hit = ([x, y], l) => l.some(b => x + w / 2 > b[0] && x - w / 2 < b[2] && y + h / 2 > b[1] && y - h / 2 < b[3]); if (!must && (spots[0][0] < 0 || spots[0][0] > W || spots[0][1] < 0 || spots[0][1] > H)) return;
    const c = r.find(p => !hit(p, this.taken) && !hit(p, this.ui)) || (must && (r.find(p => !hit(p, this.taken)) || r[0])); if (!c) return; this.taken.push([c[0] - w / 2 - 2, c[1] - h / 2 - 1, c[0] + w / 2 + 2, c[1] + h / 2 + 1]);
    const el = this.pool[this.n] || (this.pool[this.n] = this.host.appendChild(document.createElement('span'))); this.n++; el.hidden = false; if (el.textContent !== text) el.textContent = text; if (el.className !== kind) el.className = kind; el.style.transform = `translate(${c[0].toFixed(1)}px,${c[1].toFixed(1)}px) translate(-50%,-50%)`;
  }
  /** larghezza e profondita' a terra sui lati verso chi guarda, altezza sullo spigolo libero */
  piece(B, eye, top) {
    const [ex, ez] = into(B, eye.x, eye.z), sx = ex < 0 ? -1 : 1, sz = ez < 0 ? -1 : 1, g = 0.09, y = 0.02, X = sx * (B.a + g), Z = sz * (B.b + g);
    this.quote(out(B, -B.a, y, Z), out(B, B.a, y, Z), cm(B.w)); this.quote(out(B, X, y, -B.b), out(B, X, y, B.b), cm(B.d)); if (B.flat) return;
    if (top) { const p = this.line(out(B, 0, B.h, 0), out(B, 0, B.h + 0.01, 0)); if (p) this.label('h ' + cm(B.tall), 'size', [p[0], [p[0][0], p[0][1] + 25], [p[0][0], p[0][1] - 25]], true); } else this.quote(out(B, -sx * (B.a + g * 0.7), 0, sz * (B.b + g * 0.7)), out(B, -sx * (B.a + g * 0.7), B.h, sz * (B.b + g * 0.7)), cm(B.h));
  }
  shell(eye, mode) {
    const s = this.stage, r = s.room, F = frames(r), n = F.length, hid = F.map((f, k) => !s.walls[k].visible), sq = n === 4 && F.every(f => Math.abs(f.a0 - Math.PI / 2) < 0.01), P = (f, lx, y, lz) => { const [x, z] = toWorld(f, lx, lz); return [x, y, z]; };
    if (mode === 'top') { for (const f of sq ? [F[2], F[3]] : F) { if (f.L < 0.5) continue; const d = Math.abs(f.s) > 0.7 ? 0.57 : 0.38, p = this.line(P(f, 0, r.h, -d), P(f, 0.01, r.h, -d)); if (p) this.label(mt(f.L), 'size', [p[0], ...[60, -60, 110, -110].map(k => Math.abs(f.s) > 0.7 ? [p[0][0], p[0][1] + k] : [p[0][0] + k, p[0][1]])], true); } return; }
    if (mode === 'walk') { F.forEach(f => { if (f.L > 0.5) this.quote(P(f, -f.L / 2 + 0.03, r.h - 0.16, 0.04), P(f, f.L / 2 - 0.03, r.h - 0.16, 0.04), mt(f.L), 'size', false); }); return; }
    F.forEach((f, k) => { if (f.L < 0.5) return; if (hid[k]) this.quote(P(f, -f.L / 2, 0, -0.34), P(f, f.L / 2, 0, -0.34), mt(f.L)); else if (!sq) this.quote(P(f, -f.L / 2, r.h, -0.3), P(f, f.L / 2, r.h, -0.3), mt(f.L), 'size', false); });
    // altezza allo spigolo tra una parete visibile e una nascosta
    const k = F.findIndex((f, j) => !hid[j] && hid[(j + 1) % n]), j = F.findIndex((f, q) => hid[q] && !hid[(q + 1) % n]); const f = k >= 0 ? F[k] : j >= 0 ? F[(j + 1) % n] : null; if (!f) return;
    const e = [-1, 1].map(u => { const [x, z] = toWorld(f, u * f.L / 2, 0), o = F.find(q => q !== f && hid[q.i] && Math.abs(toLocal(q, x, z)[1]) < 0.01 && Math.abs(Math.abs(toLocal(q, x, z)[0]) - q.L / 2) < 0.01); return o ? u : 0; }).find(u => u); if (e) this.quote(P(f, e * (f.L / 2 + 0.3), 0, 0), P(f, e * (f.L / 2 + 0.3), r.h, 0), mt(r.h));
  }
  /** misure di porte e finestre sulle pareti in vista */
  holes(mode) {
    const s = this.stage, r = s.room, F = frames(r); if (mode === 'top') return;
    for (const o of r.ops) { if (!s.walls[o.wall] || !s.walls[o.wall].visible || o.kind !== 'window') continue; const q = opening(r, o), g = glazing(r, o), [x, z] = toWorld(F[o.wall], q.x, 0.05), p = this.line([x, g.y0 + g.h * 0.6, z], [x, g.y0 + g.h * 0.6 + 0.01, z]); if (p) this.label(`${Math.round(q.w * 100)} × ${Math.round(g.h * 100)} cm`, 'gap', [p[0], [p[0][0], p[0][1] - 25]], false); }
  }
  /** una scritta per ogni tipo di pezzo, dai piu' grandi */
  all(eye, mode) {
    const s = this.stage, seen = new Set(), l = s.groups.filter(g => g.visible).map(g => g.userData.item).filter(i => i.kind !== 'ceiling' && i.under !== 'corner').sort((a, b) => FLAT.includes(a.kind) - FLAT.includes(b.kind) || b.w * b.d - a.w * a.d);
    for (const i of l) {
      const k = i.kind + i.w + i.d; if (seen.has(k)) continue; const B = box(i, s.style), y = B.flat ? 0.02 : B.h * (mode === 'walk' ? 0.6 : 1), c = B.flat ? out(B, 0, y, B.b * 0.8) : out(B, 0, y, 0); if (mode === 'walk' && Math.hypot(c[0] - eye.x, c[2] - eye.z) < 0.5) continue;
      const p = this.line(c, [c[0], c[1] + 0.01, c[2]]); if (!p) continue; const n = this.n, q = p[0]; this.label(sizes(i, s.style), 'size', [q, [q[0], q[1] + 25], [q[0], q[1] - 25], [q[0] + 40, q[1] + 25], [q[0] - 40, q[1] + 25], [q[0], q[1] + 50], [q[0] + 60, q[1]]], false); if (this.n > n) seen.add(k);
    }
  }
  clear() { if (!this.live) return; this.live = false; for (const p of this.paths) p.setAttribute('d', ''); for (const e of this.pool) e.hidden = true; }
  draw(cam) {
    const s = this.stage, m = s.mode, sel = s.edit ? s.sel : null, hov = !sel && this.hover && s.groups.some(g => g.userData.item === this.hover) ? this.hover : null;
    const free = s.edit && !s.quiet; if (!(this.on || free || sel || hov || m === 'inspect' || m === 'top')) return this.clear();
    this.live = true; this.n = 0; this.taken = []; this.d = { size: '', gap: '' }; this.dots = ''; cam.updateMatrixWorld(); this.M = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const now = performance.now(); if (m !== this.was || now - (this.at || 0) > 250) { this.at = now; this.was = m; const b = this.host.getBoundingClientRect(); this.ui = [...this.host.parentElement.querySelectorAll('.pbar,.now,.tools,.turnp,.dock,.ctx,.card,.side,.hint')].filter(e => { const c = getComputedStyle(e); return !e.hidden && c.visibility !== 'hidden' && +c.opacity > 0.1; }).map(e => { const r = e.getBoundingClientRect(); return [r.left - b.left, r.top - b.top, r.right - b.left, r.bottom - b.top]; }); }
    if (m === 'inspect') { const g = s.slot.children[0], i = s.shown; if (g && i) this.piece({ ...box({ ...i, rot: 0, x: 0, z: 0 }, s.style), x: g.position.x, z: g.position.z, ...(i.kind === 'ceiling' ? { a: s.span.x / 2, b: s.span.z / 2, w: s.span.x, d: s.span.z, h: s.span.y } : {}) }, cam.position); }
    else {
      const one = sel || (hov && hov.kind !== 'ceiling' ? hov : null); if (one) this.piece(box(one, s.style), cam.position, m === 'top');
      if (sel) { const key = [s.sel.x, s.sel.z, s.sel.rot, s.plan.items.length].join(); if (key !== this.key || s.sel !== this.of) { this.key = key; this.of = s.sel; this.near = clearances(s.room, s.plan.items, sel, s.party(sel)); } for (const c of this.near) { c.from[1] = c.to[1] = 0.03; this.quote(c.from, c.to, cm(c.D), 'gap'); } }
      if (m === 'top' || (!sel && (this.on || free))) this.shell(cam.position, m); if (!one && (this.on || free)) { this.all(cam.position, m); if (this.on) this.holes(m); }
    }
    this.paths[0].setAttribute('d', this.d.size); this.paths[1].setAttribute('d', this.d.gap); this.paths[2].setAttribute('d', this.d.size); this.paths[3].setAttribute('d', this.d.gap); this.paths[4].setAttribute('d', this.dots); for (let k = this.n; k < this.pool.length; k++) this.pool[k].hidden = true;
  }
}
