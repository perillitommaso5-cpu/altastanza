// Pilastri: { x, z, w, d, round, rot } in metri, nelle coordinate della stanza o della casa. Vanno da terra al soffitto.
import { bbox, inside, frames, toLocal, toWorld, nearestWall, cuts } from './geom.js';

export const SIDE = [0.1, 2], START = 0.3;
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, HALF = Math.PI / 2;
/** punto nel riferimento del pilastro, e ritorno */
const into = (q, x, z) => { const c = Math.cos(q.rot || 0), s = Math.sin(q.rot || 0), a = x - q.x, b = z - q.z; return [a * c - b * s, a * s + b * c]; }, from = (q, u, v) => { const c = Math.cos(q.rot || 0), s = Math.sin(q.rot || 0); return [q.x + u * c + v * s, q.z - u * s + v * c]; };
/** distanza di un punto dal pilastro: zero se ci sta dentro */
export const gapTo = (q, x, z) => { const [u, v] = into(q, x, z); return q.round ? Math.max(0, Math.hypot(u, v) - q.w / 2) : Math.hypot(Math.max(0, Math.abs(u) - q.w / 2), Math.max(0, Math.abs(v) - q.d / 2)); };
export const near = (list, x, z, m) => !!list && list.some(q => gapTo(q, x, z) < m);
/** contorno visto dall'alto */
export const ring = q => q.round ? Array.from({ length: 28 }, (_, i) => from(q, Math.cos(i * Math.PI / 14) * q.w / 2, Math.sin(i * Math.PI / 14) * q.w / 2)) : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => from(q, a * q.w / 2, b * q.d / 2));
/** mezzo ingombro nella direzione che guarda la parete f */
const reach = (q, f) => { if (q.round) return q.w / 2; const t = (q.rot || 0) - f.rot; return (Math.abs(Math.cos(t)) * q.d + Math.abs(Math.sin(t)) * q.w) / 2; }, along = (q, f) => q.round ? q.w / 2 : reach(q, { rot: f.rot + HALF });
const same = (a, b) => { let t = (a - b) % HALF; if (t < 0) t += HALF; return Math.min(t, HALF - t); };

/** tiene il pilastro dentro la stanza e, entro `tol`, lo accosta alle pareti. Rende false se non c'e' posto */
export function seat(poly, q, tol = 0) {
  const F = frames({ poly }), n = nearestWall({ poly }, q.x, q.z); if (!q.round && n && n.d < Math.max(q.w, q.d) / 2 + 0.3 && same(q.rot || 0, n.f.rot) > 0.01) q.rot = n.f.rot;
  for (let k = 0; k < 3; k++) for (const f of F) { const [lx, lz] = toLocal(f, q.x, q.z), e = reach(q, f); if (Math.abs(lx) > f.L / 2 + along(q, f) - 0.02 || lz < -e - 0.3) continue; if (Math.abs(lx) > f.L / 2 && lz < e - 0.001 && !inside(poly, q.x, q.z)) continue; if (lz < e + tol) [q.x, q.z] = toWorld(f, lx, e); }
  q.x = r3(q.x); q.z = r3(q.z); return inside(poly, q.x, q.z);
}
/** dopo una modifica della stanza: chi e' rimasto fuori rientra, chi non trova posto si toglie */
export function hold(R) { if (!R.pil) return; R.pil = R.pil.filter(q => { if (inside(R.poly, q.x, q.z)) return seat(R.poly, q); const n = nearestWall({ poly: R.poly }, q.x, q.z), m = Math.max(0, n.f.L / 2 - along(q, n.f)); [q.x, q.z] = toWorld(n.f, Math.max(-m, Math.min(m, n.lx)), reach(q, n.f) + 0.001); return seat(R.poly, q); }); if (!R.pil.length) delete R.pil; }

/** la parte del pilastro che sporge dentro una stanza, o null: un pilastro nel muro puo' sporgere da due lati */
export function part(poly, q) {
  if (q.st) { const { id, of, up, ...s } = q; void id; void of; void up; return inside(poly, q.x, q.z) ? { ...s, rot: q.rot || 0 } : null; }
  const b = bbox(poly), m = Math.max(q.w, q.d); if (q.x < b.x0 - m || q.x > b.x1 + m || q.z < b.z0 - m || q.z > b.z1 + m) return null; const n = Math.min(60, Math.ceil(q.w / 0.02)), k = Math.min(60, Math.ceil(q.d / 0.02)); let u0 = 9, u1 = -9, v0 = 9, v1 = -9, c = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const u = (i / n - 0.5) * (q.w - 0.004), v = (j / k - 0.5) * (q.d - 0.004); if (q.round && Math.hypot(u, v) > q.w / 2) continue; if (!inside(poly, ...from(q, u, v))) continue; c++; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  if (!c) return null; const whole = u1 - u0 > q.w - 0.02 && v1 - v0 > q.d - 0.02; if (whole) return { x: q.x, z: q.z, w: q.w, d: q.d, rot: q.rot || 0, ...(q.round ? { round: 1 } : {}) }; const e = 0.002; u0 -= e; u1 += e; v0 -= e; v1 += e; if (u1 - u0 < 0.03 || v1 - v0 < 0.03) return null;
  const [x, z] = from(q, (u0 + u1) / 2, (v0 + v1) / 2); return { x: r3(x), z: r3(z), w: r2(u1 - u0), d: r2(v1 - v0), rot: q.rot || 0 };
}
/** posto comodo per un pilastro nuovo: accostato a una parete, lontano da porte, finestre e altri pilastri. `gaps(k)`: tratti occupati [a, b] della parete k */
export function freeSpot(poly, q, gaps, others = []) {
  const F = frames({ poly }).filter(f => f.L > 0.8).sort((a, b) => b.L - a.L); for (const f of F) for (const t of [0.33, 0.67, 0.5, 0.2, 0.8, 0.1, 0.9]) { const lx = (t - 0.5) * f.L; if (Math.abs(lx) > f.L / 2 - q.w / 2 - 0.05 || gaps(f.i).some(([a, b]) => lx + q.w / 2 > a - 0.1 && lx - q.w / 2 < b + 0.1)) continue; const p = { ...q, rot: f.rot }; [p.x, p.z] = toWorld(f, lx, q.d / 2); if (others.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.6)) continue; if (seat(poly, p)) return p; }
  const b = bbox(poly), p = { ...q, x: b.x0 + b.w / 2, z: b.z0 + b.d / 2 }; return inside(poly, p.x, p.z) ? p : null;
}
/** distanza dalle pareti lungo i due assi, dal lato piu' vicino: [{ a, b, m }] */
export function sights(poly, q) {
  const out = []; for (const [u, v] of [[1, 0], [0, 1]]) { let best = null; for (const s of [1, -1]) { const a = from(q, s * u * q.w / 2, s * v * (q.round ? q.w : q.d) / 2), far = from(q, s * u * 40, s * v * 40); let m = 1e9; for (let i = 0; i < poly.length; i++) { const c = poly[i], d = poly[(i + 1) % poly.length]; if (!cuts(a, far, c, d)) continue; const ex = d[0] - c[0], ez = d[1] - c[1], dx = far[0] - a[0], dz = far[1] - a[1], t = ((c[0] - a[0]) * ez - (c[1] - a[1]) * ex) / (dx * ez - dz * ex); m = Math.min(m, t * Math.hypot(dx, dz)); } if (m > 0.03 && m < 30 && (!best || m < best.m)) { const l = m / Math.hypot(far[0] - a[0], far[1] - a[1]); best = { a, b: [a[0] + (far[0] - a[0]) * l, a[1] + (far[1] - a[1]) * l], m }; } } if (best) out.push(best); } return out;
}
export const label = (q, it) => q.round ? `Ø ${Math.round(q.w * 100)} cm` : `${Math.round(q.w * 100)} × ${Math.round(q.d * 100)} cm`;
