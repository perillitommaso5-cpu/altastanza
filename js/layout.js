// Motore delle disposizioni: puro calcolo, nessuna dipendenza dal 3D.
// Coordinate in metri, stanza centrata in (0,0): un poligono qualsiasi, vedi geom.js.
// Ogni mobile guarda verso +z nel proprio riferimento; rot e' la rotazione attorno all'asse verticale.

import { sweep, swings, side } from './porte.js';
import { slope, topAt, under } from './tetto.js';
import { frames, toWorld, toLocal, inside, edgeDist, cuts, rects, bbox, area as polyArea, doorsOf, windowsOf, hasWindow } from './geom.js';
import { near as post } from './pilastri.js';
import { landing } from './scale.js';
import { ROOMS } from './rooms.js';

const PI = Math.PI, HALF = PI / 2;
const TYPE = {
  soggiorno: { lim: [2.6, 10], sill: 0.14, pass: 0.29 }, camera: { lim: [2.2, 9], sill: 0.14, pass: 0.27 },
  cucina: { lim: [1.8, 9], sill: 1.12, pass: 0.29 }, bagno: { lim: [1.3, 7], sill: 1.25, pass: 0.24 }
};
/** nelle case nate da una planimetria le stanze possono essere piccole o grandi quanto serve */
export const roomType = room => { const T = TYPE[room.type] || TYPE.soggiorno; return room.at ? { ...T, lim: [0.8, 16] } : T; };
export const LIMITS = { h: [2.3, 4.5] };

// Centro e larghezza effettivi di porta o finestra lungo la parete, visti dall'interno (sinistra -> destra).
export function opening(room, o) {
  const L = frames(room)[o.wall].L, w = Math.max(0.3, Math.min(o.width, L - 0.24)), lim = Math.max(0, L / 2 - w / 2 - 0.12);
  return { x: Math.max(-lim, Math.min(lim, (o.t - 0.5) * L)), w };
}

/** Da dove a dove va il vetro in altezza. Senza misure scelte dall'utente valgono quelle tipiche della stanza. */
export const GLASS = { min: 0.3, over: 0.14 };
export function glazing(room, o) {
  const q = slope(room) && frames(room)[o.wall], p = q && opening(room, o), H = q ? topAt(room, q, p.x, p.w) : room.h || 2.7, top = Math.max(GLASS.min, H - GLASS.over), s = roomType(room).sill, h = Math.max(GLASS.min, Math.min(top, o.height ?? Math.min(2.5, H - 0.26) - s));
  return { y0: Math.max(0, Math.min(top - h, o.sill ?? s)), h };
}
/** finestra che scende quasi a terra in una stanza asciutta: ha le tende lunghe */
export const draped = (room, o) => roomType(room).sill < 0.5 && glazing(room, o).y0 < 0.5;

/* ---------- geometria ---------- */
function corners(o, g = 0) {
  const c = Math.cos(o.rot), s = Math.sin(o.rot), a = o.w / 2 + g, b = o.d / 2 + g;
  return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, z]) => [o.x + x * c + z * s, o.z - x * s + z * c]);
}
function overlap(p, q, gap = 0) {
  if (Math.hypot(p.x - q.x, p.z - q.z) > (Math.hypot(p.w, p.d) + Math.hypot(q.w, q.d)) / 2 + gap) return false;
  const A = corners(p, gap / 2 - 1e-3), B = corners(q, gap / 2 - 1e-3);
  for (const r of [p.rot, p.rot + HALF, q.rot, q.rot + HALF]) {
    const ax = Math.cos(r), az = -Math.sin(r);
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const [x, z] of A) { const v = x * ax + z * az; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const [x, z] of B) { const v = x * ax + z * az; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
}
function distTo(o, x, z) {
  const c = Math.cos(o.rot), s = Math.sin(o.rot), dx = x - o.x, dz = z - o.z;
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - o.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - o.d / 2));
}
const TALL = new Set(['fridge', 'freezer', 'wine', 'bookcase', 'wardrobe', 'column', 'shower', 'kitchen', 'vanity']); // non possono coprire un vetro
const TV = 1.3;
export const FLAT = new Set(['rug', 'mat']);
const SEATS = new Set(['sofa', 'corner', 'armchair']);
const REACH = new Set([...SEATS, 'dining', 'bed', 'wardrobe', 'kitchen', 'column', 'vanity', 'wc', 'bidet', 'shower', 'tub', 'desk', 'dresser', 'washer', 'dryer', 'fridge', 'stove']);
// spazio da lasciare davanti per usare il mobile
const CLEAR = { wardrobe: 0.6, kitchen: 0.9, column: 0.75, vanity: 0.6, wc: 0.5, bidet: 0.45, shower: 0.5, dresser: 0.5, washer: 0.5, dryer: 0.5, dishwasher: 0.6, fridge: 0.6, freezer: 0.5, stove: 0.7, wine: 0.5 };
// mobili che stanno sempre contro una parete
export const WALLED = new Set(['kitchen', 'column', 'wardrobe', 'media', 'sideboard', 'bookcase', 'vanity', 'wc', 'bidet', 'shower', 'dresser', 'radiator', 'bed', 'standmirror', 'ladder', 'washer', 'dryer', 'dishwasher', 'fridge', 'freezer', 'stove', 'wine', 'split', 'boiler', 'planter', 'console', 'vent', 'outdoor']);

export function zones(room) {
  const z = [], F = frames(room);
  const put = (f, x, zc, w, d, type) => { const [wx, wz] = toWorld(f, x, zc); z.push({ x: wx, z: wz, rot: f.rot, w, d, type }); };
  for (const o of doorsOf(room)) { const D = opening(room, o); const deep = sweep(o, D.w); put(F[o.wall], D.x, deep / 2, D.w + 0.06, deep, 'door'); if (o.slide === 2 && !o.out && swings(o)) put(F[o.wall], D.x + side(o, D.x) * D.w, 0.05, D.w, 0.1, 'door'); }
  for (const o of windowsOf(room)) { const N = opening(room, o); if (draped(room, o)) { put(F[o.wall], N.x, 0.09, N.w + 0.3, 0.18, 'window'); z[z.length - 1].y = glazing(room, o).y0; } put(F[o.wall], N.x, 0.25, N.w + 0.1, 0.5, 'glass'); z[z.length - 1].y = glazing(room, o).y0; }
  for (const p of room.pil || []) z.push({ x: p.x, z: p.z, rot: p.rot || 0, w: p.w, d: p.d, type: 'post' });
  for (const p of room.pil || []) { const l = p.st && landing(p); if (l) z.push({ ...l, type: 'post' }); }
  for (const p of room.cli || []) z.push({ ...p, type: 'cli', ...(p.kind === 'radiator' ? { front: { x: p.x + Math.sin(p.rot) * 0.1, z: p.z + Math.cos(p.rot) * 0.1, rot: p.rot, w: p.w - 0.06, d: p.d + 0.2 } } : {}) });
  return z;
}
/** altezza a cui arriva davvero un mobile: la cucina ha anche i pensili */
const reachUp = i => (i.up || 0) + (i.kind === 'kitchen' ? Math.max(2.25, i.h) : i.h);
const clearZone = i => CLEAR[i.kind] ? { x: i.x + Math.sin(i.rot) * (i.d + CLEAR[i.kind]) / 2, z: i.z + Math.cos(i.rot) * (i.d + CLEAR[i.kind]) / 2, rot: i.rot, w: i.w - 0.08, d: CLEAR[i.kind] - 0.04 } : null;
function contained(room, i) {
  const p = room.poly, q = corners(i, -0.004);
  if (q.some(([x, z]) => !inside(p, x, z))) return false;
  if (p.length === 4 && !room.skew) return true;
  for (let a = 0; a < 4; a++) for (let b = 0; b < p.length; b++) if (cuts(q[a], q[(a + 1) % 4], p[b], p[(b + 1) % p.length])) return false;
  return true;
}
const mates = (a, b) => a.g === b.g && ((a.under && a.under === b.kind) || (b.under && b.under === a.kind));
/** Perche' un mobile non puo' stare li': null se va bene, altrimenti 'muro', 'pilastro', 'porta', 'finestra', 'mobile', 'spazio', 'soffitto' */
export function why(room, items, i, zs = zones(room)) {
  if (!contained(room, i)) return 'muro';
  if (FLAT.has(i.kind)) return null; if (room.tetto && under(room, corners(i)) < (i.up || 0) + (i.kind === 'kitchen' ? 2.1 : i.h) + 0.02) return 'soffitto';
  const c = clearZone(i); for (const z of zs) { if (z.type === 'post') { if (overlap(i, z) || (c && overlap(c, z))) return 'pilastro'; continue; }
    if (z.type === 'cli') { if (i.fix || (i.up || 0) >= reachUp(z) || reachUp(i) <= (z.up || 0)) continue; if (overlap(i, z.front && !i.soft ? z.front : z, 0.02)) return 'mobile'; continue; }
    if (i.fix && i.kind === 'radiator' && z.type !== 'door' && i.h <= z.y) continue; if (i.up && (z.type === 'door' ? i.up > 2.1 : z.type === 'window')) continue; if (!i.up && z.type === 'glass' && (!TALL.has(i.kind) && !i.tv || (i.tv ? Math.max(TV, i.h) : i.h) <= z.y)) continue; if (overlap(i, z)) return z.type === 'door' ? 'porta' : 'finestra'; }
  const lo = i.up || 0, hi = lo + i.h;
  for (const o of items) {
    if (o === i || FLAT.has(o.kind) || mates(i, o) || ((i.up || o.up) && (lo >= (o.up || 0) + o.h || hi <= (o.up || 0)))) continue;
    if (overlap(i, o, 0.02)) return 'mobile';
    if (c && !o.soft && overlap(c, o)) return 'spazio';
    if (CLEAR[o.kind] && !i.soft && overlap(clearZone(o), i)) return 'spazio';
  }
  return null;
}
export function fits(room, items, zs = zones(room)) {
  for (let n = 0; n < items.length; n++) if (why(room, items.slice(0, n), items[n], zs)) return false;
  return true;
}
// Percorribilita': dalla porta si deve poter raggiungere ogni mobile da usare, con un passaggio di circa 60 cm.
const STEP = 0.1;
function grid(room) {
  if (room._g && room._gp === room.poly) return room._g;
  const b = bbox(room.poly), R = roomType(room).pass, nx = Math.round(b.w / STEP), nz = Math.round(b.d / STEP), g = new Uint8Array(nx * nz); let n = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = b.x0 + (i + 0.5) * STEP, z = b.z0 + (j + 0.5) * STEP, ins = inside(room.poly, x, z); if (ins) n++; if (!ins || edgeDist(room.poly, x, z) < R - 0.05 || post(room.pil, x, z, R - 0.05)) g[j * nx + i] = 1; }
  const v = { g, nx, nz, b, n, R }; Object.defineProperty(room, '_g', { value: v, configurable: true, writable: true }); Object.defineProperty(room, '_gp', { value: room.poly, configurable: true, writable: true }); return v;
}
export function walkable(room, items) {
  const G = grid(room), { nx, nz, b, R } = G, g = G.g.slice(), X = i => b.x0 + (i + 0.5) * STEP, Z = j => b.z0 + (j + 0.5) * STEP;
  const solid = items.filter(i => !FLAT.has(i.kind) && !i.under && !i.up);
  for (const o of solid) {
    const r = Math.hypot(o.w, o.d) / 2 + R, c = Math.cos(o.rot), s = Math.sin(o.rot);
    const i0 = Math.max(0, Math.floor((o.x - r - b.x0) / STEP)), i1 = Math.min(nx - 1, Math.ceil((o.x + r - b.x0) / STEP)), j0 = Math.max(0, Math.floor((o.z - r - b.z0) / STEP)), j1 = Math.min(nz - 1, Math.ceil((o.z + r - b.z0) / STEP));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = X(i) - o.x, dz = Z(j) - o.z, u = Math.max(0, Math.abs(dx * c - dz * s) - o.w / 2), v = Math.max(0, Math.abs(dx * s + dz * c) - o.d / 2); if (u * u + v * v < R * R) g[j * nx + i] = 1; }
  }
  const o = opening(room, room.door), [sx, sz] = toWorld(frames(room)[room.door.wall], o.x, 0.5), q = [];
  const push = (i, j) => { if (i >= 0 && j >= 0 && i < nx && j < nz && !g[j * nx + i]) { g[j * nx + i] = 2; q.push(i, j); } };
  const ci = Math.floor((sx - b.x0) / STEP), cj = Math.floor((sz - b.z0) / STEP); for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) push(ci + a, cj + c);
  for (let h = 0; h < q.length; h += 2) { const i = q[h], j = q[h + 1]; push(i + 1, j); push(i - 1, j); push(i, j + 1); push(i, j - 1); }
  const lost = solid.filter(i => REACH.has(i.kind)).filter(s => { const c = clearZone(s) || s, m = CLEAR[s.kind] ? 0.12 : 0.42; for (let h = 0; h < q.length; h += 2) if (distTo(c, X(q[h]), Z(q[h + 1])) < m) return false; return true; });
  // anche le altre porte devono restare raggiungibili
  const shut = doorsOf(room).slice(1).some(d => { const p = opening(room, d), [x, z] = toWorld(frames(room)[d.wall], p.x, 0.5); for (let h = 0; h < q.length; h += 2) if (Math.hypot(x - X(q[h]), z - Z(q[h + 1])) < 0.4) return false; return true; });
  return { ok: !lost.length && !shut, lost, free: q.length / 2 / Math.max(1, G.n) };
}

/* ---------- archetipi ----------
   Ognuno genera arredi nel riferimento della parete focale (parete a z = -Ld/2). */
const it = (kind, x, z, rot, w, d, h, extra) => ({ kind, x, z, rot, w, d, h, ...extra });
const SOFAS = [2.9, 2.5, 2.2, 1.9, 1.6];
const mediaW = (Lw, sw) => Math.min(Lw - 0.3, Math.max(1.2, Math.min(2.6, sw * 0.85)));
const SD = 0.95;

// z del centro divano, contro la parete di fondo o staccato se la stanza e' profonda
function sofaZ(Ld, front, view) {
  const back = Ld / 2 - 0.06 - SD / 2, free = -Ld / 2 + front + view + SD / 2, out = [];
  if (back - SD / 2 - (-Ld / 2 + front) <= 4.6) out.push(back);
  if (back - free > 0.85) out.push(free);
  if (!out.length) out.push(free);
  return out;
}
const rug = (x, z, w, d, Lw, Ld) => {
  w = Math.min(w, 2 * (Lw / 2 - Math.abs(x)) - 0.2); d = Math.min(d, 2 * (Ld / 2 - Math.abs(z)) - 0.2);
  return it('rug', x, z, 0, w, d, 0.02);
};

const ARCH = {
  cinema: {
    name: 'Fronte TV', text: 'Divano e poltrone rivolti alla parete attrezzata.',
    *gen(Lw, Ld) {
      for (const sw of SOFAS) for (const off of [0, -0.25, 0.25]) for (const chairs of [2, 1, 0]) for (const m of chairs === 1 ? [1, -1] : [1]) {
        if (sw > Lw - 0.7) continue;
        const x = off * (Lw - sw - 0.4), md = 0.42;
        for (const zs of sofaZ(Ld, md, 2.7)) {
          const gap = zs - SD / 2 - (-Ld / 2 + md); if (gap < 1.35) continue;
          const cd = Math.min(0.75, gap - 1.0), tz = zs - SD / 2 - 0.42 - cd / 2;
          const L = [it('media', x, -Ld / 2 + md / 2 + 0.01, 0, mediaW(Lw, sw), md, 0.5, { tv: true }), it('sofa', x, zs, PI, sw, SD, 0.82),
            it('coffee', x, tz, 0, Math.min(1.3, sw * 0.5), cd, 0.38), rug(x, tz + 0.1, sw + 0.7, cd + 1.5, Lw, Ld)];
          const cx = Math.max(sw * 0.25 + 0.95, sw / 2 + 0.35);
          if (chairs) L.push(it('armchair', x + m * cx, tz - 0.12, -m * HALF * 1.12, 0.82, 0.84, 0.8));
          if (chairs === 2) L.push(it('armchair', x - cx, tz - 0.12, HALF * 1.12, 0.82, 0.84, 0.8));
          const v = gap + 0.4;
          yield { items: L, score: 5 + sw * 1.2 + chairs * 0.9 - Math.abs(v - 2.9) * 0.8 - Math.abs(off) * 3 };
        }
      }
    }
  },
  angolo: {
    name: 'Angolo relax', text: 'Divano angolare con chaise longue davanti alla TV.',
    *gen(Lw, Ld) {
      for (const sw of [3.4, 3.0, 2.7, 2.4]) for (const m of [1, -1]) for (const off of [m, 0]) for (const ch of [1, 0]) {
        if (sw > Lw - 0.7) continue;
        const cd = 1.65, md = 0.42, x = off * (Lw / 2 - sw / 2 - 0.08);
        for (let zs of sofaZ(Ld, md, 2.9)) {
          const gap = zs - SD / 2 - (-Ld / 2 + md); if (gap < 1.75) continue;
          const zc = zs + SD / 2 - cd / 2, side = 0.95, ox = x - m * side / 2, open = sw - side, t = Math.min(0.85, open * 0.5);
          const tz = zs - SD / 2 - 0.4 - t / 2;
          const L = [it('media', ox, -Ld / 2 + md / 2 + 0.01, 0, mediaW(Lw, open + 0.4), md, 0.5, { tv: true }),
            // due ingombri: corpo e chaise; il corpo porta la forma completa
            it('corner', x - m * side / 2, zs, PI, sw - side, SD, 0.8, { full: sw, chaise: m, cd }), it('chaise', x + m * (sw / 2 - side / 2), zc, PI, side - 0.04, cd, 0.8, { under: 'corner' }),
            it('coffee', ox, tz, 0, t, t, 0.36, { round: true }), rug(x - m * 0.2, tz + 0.15, sw + 0.3, 2.3, Lw, Ld)];
          if (ch) L.push(it('armchair', ox - m * (open / 2 + 0.15), tz - 0.65, m * HALF * 0.72, 0.82, 0.84, 0.8));
          yield { items: L, score: 5.6 + sw * 1.1 + ch - Math.abs(gap + 0.4 - 3) * 0.8 - (off ? 0 : 0.4) };
        }
      }
    }
  },
  conversazione: {
    name: 'Conversazione', text: 'Due divani uno di fronte all’altro, pensati per ricevere.',
    *gen(Lw, Ld) {
      for (const sw of SOFAS) for (const off of [0, -0.5, 0.5]) for (const oz of [0, 0.5]) {
        const span = 2 * SD + 0.8 + 0.86, bd = 0.42;
        if (span > Lw - 0.7 || sw > Ld - bd - 0.8) continue;
        const x = off * (Lw - span - 0.2), z0 = -Ld / 2 + bd + 0.65 + sw / 2, z = z0 + oz * Math.max(0, Ld / 2 - 0.7 - sw / 2 - z0), dx = span / 2 - SD / 2;
        const L = [it('sideboard', x, -Ld / 2 + bd / 2 + 0.01, 0, Math.min(2, Lw - 0.4), bd, 0.76), it('sofa', x - dx, z, HALF, sw, SD, 0.82), it('sofa', x + dx, z, -HALF, sw, SD, 0.82),
          it('coffee', x, z, HALF, Math.min(1.4, sw * 0.58), 0.8, 0.38), rug(x, z, span - 0.7, sw + 0.7, Lw, Ld)];
        yield { items: L, score: 6.2 + sw * 1.5 - Math.abs(off) * 2 - oz };
        const ez = z + sw / 2 + 0.55;
        if (ez + 0.5 < Ld / 2) yield { items: [...L, it('armchair', x, ez, PI, 0.82, 0.84, 0.8)], score: 7 + sw * 1.5 - Math.abs(off) * 2 - oz };
      }
    }
  },
  lettura: {
    name: 'Biblioteca', text: 'Una parete di libri e una poltrona per leggere accanto alla luce.',
    *gen(Lw, Ld) {
      for (const sw of SOFAS.slice(1)) for (const off of [0, -0.4, 0.4]) for (const m of [1, -1]) {
        if (sw > Lw - 0.7) continue;
        const x = off * (Lw - sw - 0.3), bd = 0.36;
        for (const bw of [Math.min(4, Lw - 0.3), Math.min(2.4, Lw - 0.3), 1.2]) for (const zs of sofaZ(Ld, bd, 2.3)) {
          const gap = zs - SD / 2 - (-Ld / 2 + bd); if (gap < 1.4) continue;
          const t = Math.min(0.8, gap - 1.0), tz = zs - SD / 2 - 0.42 - t / 2;
          for (const bx of bw > Lw - 1 ? [0] : [x, -m * (Lw / 2 - bw / 2 - 0.1)]) {
            const L = [it('bookcase', Math.max(-(Lw - bw) / 2 + 0.02, Math.min((Lw - bw) / 2 - 0.02, bx)), -Ld / 2 + bd / 2 + 0.01, 0, bw, bd, 2.2), it('sofa', x, zs, PI, sw, SD, 0.82), it('coffee', x, tz, 0, t, t, 0.38, { round: true }),
              it('armchair', x + m * (sw / 2 + 0.42), tz - 0.25, -m * HALF * 1.25, 0.82, 0.84, 0.8), rug(x, tz + 0.15, sw + 0.8, t + 1.5, Lw, Ld)];
            yield { items: L, score: 5 + sw + bw * 0.55 - Math.abs(off) };
            yield { items: L.filter(i => i.kind !== 'armchair'), score: 3.6 + sw + bw * 0.55 - Math.abs(off) };
          }
        }
      }
    }
  },
  cerchio: {
    name: 'Salotto raccolto', text: 'Sedute in cerchio attorno a un tavolino tondo, senza TV.',
    *gen(Lw, Ld) {
      for (const sw of SOFAS.slice(1)) for (const off of [0, -0.4, 0.4]) for (const n of [3, 2]) {
        if (sw > Lw - 0.5) continue;
        const x = off * (Lw - sw - 0.4), zs = -Ld / 2 + 0.07 + SD / 2, t = 0.85, tz = zs + SD / 2 + 0.45 + t / 2, r = 1.32;
        const L = [it('sofa', x, zs, 0, sw, SD, 0.82), it('coffee', x, tz, 0, t, t, 0.38, { round: true })];
        const s = Math.min(3, sw + 0.7); L.push(it('rug', x, tz + 0.05, 0, s, s, 0.02, { round: true }));
        for (const a of n === 3 ? [-1.45, 0, 1.45] : [-0.72, 0.72]) L.push(it('armchair', x + Math.sin(a) * r, tz + Math.cos(a) * r, a + PI, 0.82, 0.84, 0.8));
        yield { items: L, score: 5.2 + sw + n * 0.7 - Math.abs(off) };
      }
    }
  },
  pranzo: {
    name: 'Living e pranzo', text: 'Zona relax e tavolo da pranzo nello stesso ambiente.',
    *gen(Lw, Ld) {
      for (const sw of SOFAS.slice(1)) for (const m of [1, -1]) for (const seats of [6, 4]) {
        const tl = seats === 6 ? 1.9 : 1.3, tw = 0.92, zone = tw + 1.9;
        if (Lw < sw + zone + 0.5) continue;
        const x = -m * (Lw / 2 - Math.max(sw / 2 + 0.4, (Lw - zone) / 2)), md = 0.42;
        for (const zs of sofaZ(Ld, md, 2.7)) {
          const gap = zs - SD / 2 - (-Ld / 2 + md); if (gap < 1.35) continue;
          const cd = Math.min(0.7, gap - 1), tz = zs - SD / 2 - 0.42 - cd / 2, dx = m * (Lw / 2 - zone / 2);
          for (const dz of [0, 0.7, -0.7]) {
            if (tl + 1.2 > Ld) continue;
            const L = [it('media', x, -Ld / 2 + md / 2 + 0.01, 0, mediaW(sw + 0.8, sw), md, 0.5, { tv: true }), it('sofa', x, zs, PI, sw, SD, 0.82), it('coffee', x, tz, 0, Math.min(1.2, sw * 0.5), cd, 0.38),
              rug(x, tz + 0.1, sw + 0.6, cd + 1.5, 2 * (Lw / 2), Ld), it('dining', dx, dz, HALF, tl, tw, 0.75)];
            const per = seats === 6 ? 3 : 2;
            for (let i = 0; i < per; i++) for (const s of [1, -1]) L.push(it('chair', dx + s * (tw / 2 + 0.1), dz + (i - (per - 1) / 2) * (tl / per), -s * HALF, 0.48, 0.52, 0.82, { under: 'dining' }));
            yield { items: L, score: 6.2 + sw + seats * 0.4 - Math.abs(dz) * 0.5 };
          }
        }
      }
    }
  },
  compatto: {
    name: 'Essenziale', text: 'Pochi pezzi scelti, spazio libero al centro.',
    *gen(Lw, Ld) {
      for (const sw of [2.2, 1.9, 1.6, 1.4]) for (const off of [0, -0.5, 0.5, -0.25, 0.25]) for (const tv of [true, false]) {
        if (sw > Lw - 0.1) continue;
        const x = off * (Lw - sw - 0.12), md = tv ? 0.36 : 0, zs = Ld / 2 - 0.06 - SD / 2, gap = zs - SD / 2 - (-Ld / 2 + md);
        if (gap < 0.8) continue;
        const t = Math.min(0.6, Math.max(0.4, gap - 1)), tz = zs - SD / 2 - 0.36 - t / 2;
        const L = [it('sofa', x, zs, PI, sw, SD, 0.82), rug(x, tz, sw + 0.3, Math.min(2, gap), Lw, Ld)];
        if (gap > 1.45) L.push(it('coffee', x, tz, 0, t, t, 0.38, { round: true }));
        if (tv) L.push(it('media', x, -Ld / 2 + md / 2 + 0.01, 0, Math.min(1.5, Lw - 0.3), md, 0.45, { tv: true }));
        yield { items: L, score: 2.5 + sw + (tv ? 0.8 : 0) - Math.abs(off) - Math.max(0, gap - 3) * 0.5 };
      }
    }
  }
};

/* ---------- complementi ---------- */
const at = (o, lx, lz) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; };
/** punti di appoggio lungo le pareti per un mobile w x d; f: quali pareti */
export function wallSpots(room, w, d, f = () => true, step = 0.2) {
  const out = []; for (const q of frames(room)) { const m = q.L / 2 - w / 2 - 0.015; if (m < 0 || !f(q)) continue; const n = Math.max(1, Math.ceil(2 * m / step)); for (let i = 0; i <= n; i++) { const lx = -m + 2 * m * i / n, [x, z] = toWorld(q, lx, d / 2 + 0.01); out.push({ x, z, rot: q.rot, wall: q.i, lx, end: i === 0 ? -1 : i === n ? 1 : 0, m }); if (m < 0.02) break; } } return out;
}
export function cornersOf(room, inset) { const F = frames(room); return room.poly.map((p, i) => { const q = F[i], r = F[(i + F.length - 1) % F.length]; if (q.a0 > 2.4 || q.a0 < 0.8) return null; const nx = q.s + r.s, nz = q.c + r.c, l = Math.hypot(nx, nz), k = inset / Math.sin(q.a0 / 2); return [p[0] + nx / l * k, p[1] + nz / l * k]; }).filter(Boolean); }
function decorate(room, base, zs) {
  const items = base.items.slice(), free = walkable(room, items).free;
  const tryAdd = list => {
    for (const c of list) { if (why(room, items, c, zs)) continue; const w = walkable(room, [...items, c]); if (w.ok && w.free > Math.min(0.2, free * 0.8)) { items.push(c); return true; } }
    return false;
  };
  const has = k => items.some(i => i.kind === k), sq = polyArea(room.poly), type = room.type || 'soggiorno', wo = opening(room, room.window), [wx, wz] = toWorld(frames(room)[room.window.wall], wo.x, 0);
  const cs = cornersOf(room, 0.42).sort((a, b) => Math.hypot(a[0] - wx, a[1] - wz) - Math.hypot(b[0] - wx, b[1] - wz)), plant = (n, h, s = 0.6) => tryAdd(cs.slice(0, n).map(([x, z]) => it('plant', x, z, 0, s, s, h)));
  if (type === 'soggiorno') {
    const main = items.find(i => i.kind === 'sofa' || i.kind === 'corner');
    if (main) {
      const near = (w, dz) => (main.kind === 'corner' ? [main.chaise] : [1, -1]).map(m => at(main, m * (main.w / 2 + w / 2 + 0.06), dz));
      tryAdd(near(0.42, -0.12).map(([x, z]) => it('lamp', x, z, main.rot, 0.42, 0.42, 1.6))); tryAdd(near(0.48, 0).map(([x, z]) => it('side', x, z, main.rot, 0.46, 0.46, 0.52)));
    }
    const A = items.find(i => i.kind === 'armchair'); if (A) tryAdd([1, -1].map(m => { const [x, z] = at(A, m * 0.7, -0.1); return it('side', x, z, 0, 0.42, 0.42, 0.5); }));
    plant(9, Math.min(1.9, room.h - 0.7)); if (sq > 24) plant(9, 1.3);
    if (sq > 15) {
      const kind = has('bookcase') ? 'sideboard' : 'bookcase', d = kind === 'bookcase' ? 0.36 : 0.42, ahead = c => ({ x: c.x + Math.sin(c.rot) * (c.d / 2 + 0.3), z: c.z + Math.cos(c.rot) * (c.d / 2 + 0.3), rot: c.rot, w: c.w - 0.1, d: 0.6 });
      tryAdd([2.4, 1.6, 1.1].flatMap(w => wallSpots(room, w, d, undefined, 0.6).map(p => it(kind, p.x, p.z, p.rot, w, d, kind === 'bookcase' ? 2.2 : 0.76))).filter(c => !items.some(i => !FLAT.has(i.kind) && overlap(i, ahead(c)))));
    }
    if (sq > 20) { const c = items.find(i => i.kind === 'coffee'); if (c) tryAdd([[0, -1], [1, 0], [-1, 0]].map(([a, b]) => { const [x, z] = at(c, a * (c.w / 2 + 0.6), b * (c.d / 2 + 0.6)); return it('pouf', x, z, 0, 0.5, 0.5, 0.4); })); }
  }
  if (type === 'camera') {
    const b = items.find(i => i.kind === 'bed'); if (b) { const [x, z] = at(b, 0, 0.35), r = it('rug', x, z, b.rot, b.w + 1.3, 1.9, 0.02); for (const k of [1, 0.85, 0.72]) { const q = { ...r, w: r.w * k }; if (!why(room, items, q, zs)) { items.push(q); break; } } }
    if (!has('dresser') && sq > 11) tryAdd([1.4, 1.0].flatMap(w => wallSpots(room, w, 0.46, undefined, 0.3).map(p => it('dresser', p.x, p.z, p.rot, w, 0.46, 0.82))));
    if (!has('armchair') && sq > 16) tryAdd(cornersOf(room, 0.62).map(([x, z]) => it('armchair', x, z, Math.atan2(-x, -z), 0.82, 0.84, 0.8)));
    plant(9, Math.min(1.7, room.h - 0.8)); const A = items.find(i => i.kind === 'armchair'); if (A) tryAdd([1, -1].map(m => { const [x, z] = at(A, m * 0.66, -0.15); return it('lamp', x, z, A.rot, 0.42, 0.42, 1.6); }));
  }
  if (type === 'cucina') { if (sq > 17) tryAdd([1.8, 1.2].flatMap(w => wallSpots(room, w, 0.42, undefined, 0.4).map(p => it('sideboard', p.x, p.z, p.rot, w, 0.42, 0.76)))); plant(9, Math.min(1.7, room.h - 0.8)); }
  if (type === 'bagno') {
    const v = items.find(i => i.kind === 'vanity'); if (v) { const [x, z] = at(v, 0, v.d / 2 + 0.36), m = it('mat', x, z, v.rot, Math.min(1.1, v.w), 0.55, 0.02); if (!why(room, items, m, zs)) items.push(m); }
    if (!(room.cli || []).some(i => i.kind === 'radiator')) tryAdd([0.5].flatMap(w => wallSpots(room, w, 0.09, undefined, 0.2).map(p => it('radiator', p.x, p.z, p.rot, w, 0.09, 1.5))).filter(r => !windowsOf(room).some(o => { const w = opening(room, o), [lx, lz] = toLocal(frames(room)[o.wall], r.x, r.z); return lz < 0.2 && lz > 0 && Math.abs(lx - w.x) < w.w / 2 + 0.35; })));
    tryAdd(cornersOf(room, 0.24).map(([x, z]) => it('basket', x, z, 0, 0.38, 0.38, 0.5))); if (sq > 6) tryAdd(cornersOf(room, 0.32).map(([x, z]) => it('plant', x, z, 0, 0.45, 0.45, 1.2)));
  }
  return items;
}

const key = c => c.items.filter(i => !FLAT.has(i.kind)).map(i => [i.kind[0], Math.round(i.x * 2), Math.round(i.z * 2), Math.round(i.rot * 2)].join()).sort().join('|');
export const seatsOf = items => items.reduce((n, i) => n + (i.kind === 'sofa' ? (i.w >= 2.8 ? 4 : i.w >= 2.1 ? 3 : 2) : i.kind === 'corner' ? (i.full >= 3 ? 5 : 4) : i.kind === 'armchair' ? 1 : 0), 0);
export function summary(type, items) {
  const n = k => items.filter(i => i.kind === k).length, pl = (c, a, b) => c + ' ' + (c === 1 ? a : b);
  if (type === 'cucina') { const m = items.reduce((s, i) => s + (i.kind === 'kitchen' ? i.w : i.kind === 'island' ? i.w : 0), 0); return `${m.toFixed(1).replace('.', ',')} m di piano` + (n('chair') + n('stool') ? `, ${n('chair') + n('stool')} posti` : ''); }
  if (type === 'camera') { const b = items.filter(i => i.kind === 'bed'), w = items.filter(i => i.kind === 'wardrobe').reduce((s, i) => s + i.w, 0); return (b.length > 1 ? `${b.length} letti singoli` : b[0] ? `letto\u00a0${Math.round(b[0].mat * 100)}` : '') + (w ? `, armadio\u00a0${w.toFixed(1).replace('.', ',')}\u00a0m` : ''); }
  if (type === 'bagno') return [n('shower') && 'doccia', n('tub') && 'vasca', n('bidet') && 'bidet'].filter(Boolean).join(', ') || 'lavabo e wc';
  return pl(seatsOf(items), 'posto', 'posti') + (n('dining') ? ' e tavolo' : '');
}
function livingGroups(room, prefer, zs) {
  const groups = [], F = frames(room), sq = polyArea(room.poly), wins = windowsOf(room).map(o => F[o.wall]);
  const fr = F.map(f => rects(room, f));
  for (const [id, a] of Object.entries(ARCH)) {
    const list = [];
    F.forEach((f, k) => fr[k].forEach(r => {
      for (const c of a.gen(r.w, r.d)) {
        const items = c.items.map(i => { const [x, z] = toWorld(f, r.x + i.x, r.d / 2 + i.z); return { ...i, x, z, rot: i.rot + f.rot }; });
        let s = c.score + (prefer[id] || 0); if (wins.some(w => Math.cos(w.rot - f.rot) < -0.8) && items.some(i => i.tv)) s -= 0.9; // finestra di fronte alla TV: riflessi
        if (hasWindow(room, k) && id !== 'cerchio') s -= 0.8;
        const cov = items.reduce((n, i) => n + (FLAT.has(i.kind) || i.under ? 0 : i.w * i.d), 0) / sq;
        s -= Math.max(0, cov - 0.34) * 22 + Math.max(0, 0.16 - cov) * 14; list.push({ arch: id, k, items, score: s });
      }
    }));
    list.sort((p, q) => q.score - p.score); const good = []; let tries = 0;
    for (const c of list) { if (good.length >= 3 || tries > 90) break; if (good.some(g => g.k === c.k)) continue; if (!fits(room, c.items, zs)) continue; tries++; if (walkable(room, c.items).ok) good.push(c); }
    if (good.length) groups.push(good);
  }
  return groups;
}
/** Tutte le proposte valide per la stanza, dalla migliore. `prefer` pesa gli archetipi in base allo stile. */
export function propose(room, prefer = {}, max = 9) {
  const zs = zones(room), type = room.type || 'soggiorno', lib = type === 'soggiorno' ? ARCH : ROOMS[type];
  const tools = { zs, it, at, why, walkable, wallSpots, cornersOf, overlap }, groups = type === 'soggiorno' ? livingGroups(room, prefer, zs) : Object.entries(lib).map(([id, a]) => a.make(room, tools).map(c => ({ ...c, arch: id }))).filter(g => g.length);
  groups.sort((p, q) => q[0].score - p[0].score);
  const order = [], seen = new Set();
  for (let n = 0; n < 3; n++) for (const g of groups) if (g[n]) { const kk = key(g[n]); if (!seen.has(kk)) { seen.add(kk); order.push([g[n], n]); } }
  return order.slice(0, max).map(([c, n]) => {
    const items = decorate(room, c, zs); items.forEach((i, j) => { i.id = i.kind + j; });
    return { id: c.arch + '-' + c.k, arch: c.arch, variant: n, name: lib[c.arch].name + (n ? ' ' + (n + 1) : ''), text: lib[c.arch].text, focal: c.k, items, note: summary(type, items), score: c.score };
  });
}
