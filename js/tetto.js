// Soffitti inclinati: una falda o due, con i lucernari. room.h resta il punto piu' alto.
// room.tetto = { t: 'falda' | 'capanna', k: parete verso cui scende, lo: altezza del lato basso, n: lucernari }
import { frames, area, inside, toWorld } from './geom.js';

export const LUCE = { w: 0.78, d: 1.18 }, FORME = [['', 'Piano'], ['falda', 'Una falda'], ['capanna', 'Due falde']];
/** falda come direzione e quote; null se il soffitto e' piano */
export function slope(room) {
  const q = room.tetto; if (!q || !q.t || room.use === 'balcone') return null; if (room._t && room._tp === room.poly && room._tq === q) return room._t;
  const F = frames(room), f = F[(q.k || 0) % F.length], u = room.poly.map(([x, z]) => (x - f.x) * f.s + (z - f.z) * f.c), t0 = Math.min(...u), t1 = Math.max(...u), H = room.h, lo = Math.min(H - 0.1, Math.max(0.4, q.lo || 1.6)), two = q.t === 'capanna', run = (t1 - t0) / (two ? 2 : 1);
  const v = { f, t0, t1, H, lo, two, ridge: t0 + run, tilt: Math.atan2(H - lo, run), at: (x, z) => { const t = ((x - f.x) * f.s + (z - f.z) * f.c - t0) / (t1 - t0); return lo + (H - lo) * Math.max(0, Math.min(1, two ? 1 - Math.abs(2 * t - 1) : t)); } };
  for (const [k, x] of [['_t', v], ['_tp', room.poly], ['_tq', q]]) Object.defineProperty(room, k, { value: x, configurable: true, writable: true }); return v;
}
export const roofAt = (room, x, z) => { const s = slope(room); return s ? s.at(x, z) : room.h; };
/** punto piu' basso sopra un poligono: le falde sono concave, bastano i vertici */
export const under = (room, pts) => Math.min(...pts.map(([x, z]) => roofAt(room, x, z)));
/** quote del bordo alto di una parete: ai due estremi e, se c'e', al colmo { x, y } */
export function wallTop(room, f) { const s = slope(room); if (!s) return { a: room.h, b: room.h, flat: true }; const [p, q] = [-f.L / 2, f.L / 2].map(x => toWorld(f, x, 0)), a = s.at(...p), b = s.at(...q), u = ([x, z]) => (x - s.f.x) * s.f.s + (z - s.f.z) * s.f.c - s.ridge, m = u(p), n = u(q), peak = s.two && m * n < -1e-6 ? { x: -f.L / 2 + f.L * m / (m - n), y: s.H } : null; return { a, b, peak, flat: !peak && Math.abs(a - b) < 0.02 }; }
/** altezza del muro sopra un tratto di parete */
export const topAt = (room, f, x, w) => slope(room) ? under(room, [toWorld(f, Math.max(-f.L / 2, x - w / 2), 0), toWorld(f, Math.min(f.L / 2, x + w / 2), 0)]) : room.h;
const cut = (P, g) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = g(a), v = g(b); if (u >= 0) out.push(a); if (u * v < 0) { const k = u / (u - v); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } return out; };
/** la pianta divisa per falda: un poligono per ogni piano del soffitto */
export function planes(room) { const s = slope(room); if (!s) return [room.poly]; if (!s.two) return [room.poly]; const u = ([x, z]) => (x - s.f.x) * s.f.s + (z - s.f.z) * s.f.c - s.ridge; return [cut(room.poly, p => -u(p)), cut(room.poly, u)].filter(p => p.length > 2); }
/** lucernari { x, z, dir }: in fila al centro della falda, alternati se le falde sono due */
export function skylights(room) {
  const s = slope(room); if (!s || !room.tetto.n) return []; const F = room.poly.map(([x, z]) => (x - s.f.x) * s.f.c - (z - s.f.z) * s.f.s), a = Math.min(...F), b = Math.max(...F), n = Math.min(8, room.tetto.n), sides = s.two ? 2 : 1, per = Math.ceil(n / sides), out = [];
  for (let i = 0; i < n; i++) { const side = i % sides, row = Math.floor(i / sides), t = s.two ? s.ridge + (side ? 1 : -1) * (s.t1 - s.t0) * 0.25 : s.t0 + (s.t1 - s.t0) * 0.52, [x, z] = toWorld(s.f, a + (b - a) * (row + 0.5) / per, t); if (inside(room.poly, x, z)) out.push({ x, z, up: side ? -1 : 1 }); } return out;
}
/** volume, superficie delle falde, altezza media e vetro dei lucernari */
export function measures(room) {
  const s = slope(room), A = area(room.poly); if (!s) return { vol: A * room.h, ceil: A, mean: room.h, glass: 0 }; let vol = 0; for (const P of planes(room)) { const [o] = P; for (let i = 1; i + 1 < P.length; i++) vol += area([o, P[i], P[i + 1]]) * (s.at(...o) + s.at(...P[i]) + s.at(...P[i + 1])) / 3; } vol = Math.abs(vol); return { vol, ceil: A / Math.cos(s.tilt), mean: vol / A, glass: skylights(room).length * LUCE.w * LUCE.d };
}
export const wallArea = (room, f) => { const t = wallTop(room, f); return t.peak ? (t.a + t.peak.y) / 2 * (t.peak.x + f.L / 2) + (t.b + t.peak.y) / 2 * (f.L / 2 - t.peak.x) : f.L * (t.a + t.b) / 2; };
