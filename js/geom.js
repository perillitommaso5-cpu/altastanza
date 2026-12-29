// Geometria della stanza: un poligono semplice di vertici [x, z] in metri.
// La parete i va dal vertice i al successivo, da sinistra a destra per chi la guarda da dentro.
const PI = Math.PI;
export const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
export const bbox = p => { const x = p.map(v => v[0]), z = p.map(v => v[1]); return { x0: Math.min(...x), x1: Math.max(...x), z0: Math.min(...z), z1: Math.max(...z), w: Math.max(...x) - Math.min(...x), d: Math.max(...z) - Math.min(...z) }; };
export const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
/** porta il centro dell'ingombro nell'origine */
export const recenter = p => { const b = bbox(p), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; return p.map(([x, z]) => [x - cx, z - cz]); };
/** Riferimento di una parete: x lungo la parete, z verso l'interno, origine a meta' parete */
export function frames(room) {
  const p = room.poly; if (room._f && room._fp === p) return room._f;
  const f = p.map((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return { i, L, rot: Math.atan2(-dz, dx), c: dx / L, s: -dz / L, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }; });
  // angolo interno al vertice iniziale di ogni parete
  f.forEach((q, i) => { const r = f[(i + f.length - 1) % f.length]; let t = q.rot - r.rot; while (t > PI) t -= 2 * PI; while (t < -PI) t += 2 * PI; q.a0 = PI + t; r.a1 = PI + t; });
  Object.defineProperty(room, '_f', { value: f, configurable: true, writable: true }); Object.defineProperty(room, '_fp', { value: p, configurable: true, writable: true }); return f;
}
export const toWorld = (f, x, z) => [f.x + x * f.c + z * f.s, f.z - x * f.s + z * f.c];
export const toLocal = (f, x, z) => { const dx = x - f.x, dz = z - f.z; return [dx * f.c - dz * f.s, dx * f.s + dz * f.c]; };
export function inside(p, x, z) { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) r = !r; } return r; }
export function segDist(a, b, x, z) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); }
export const edgeDist = (p, x, z) => { let m = 1e9; for (let i = 0; i < p.length; i++) m = Math.min(m, segDist(p[i], p[(i + 1) % p.length], x, z)); return m; };
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const cuts = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < -1e-9 && cross(c, d, a) * cross(c, d, b) < -1e-9;
export function valid(p) {
  const n = p.length; if (n < 3 || area(p) < 1.2) return false;
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.2) return false; const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; if ((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v) > 0.9) return false; for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (cuts(a, b, p[j], p[(j + 1) % n])) return false; for (const q of [p[j], p[(j + 1) % n]]) if (q !== a && q !== b && segDist(a, b, ...q) < 0.15 && q !== p[(i + n - 1) % n] && q !== c) return false; } }
  return true;
}
/** poligono spostato verso l'esterno di t, con spigoli a quartabuono */
export function offset(room, t) { const f = frames(room); return room.poly.map((p, i) => { const q = f[i], r = f[(i + f.length - 1) % f.length], nx = -(q.s + r.s), nz = -(q.c + r.c), l = Math.hypot(nx, nz) || 1, k = Math.min(3, 1 / Math.max(0.2, Math.sin(q.a0 / 2))); return [p[0] + nx / l * t * k, p[1] + nz / l * t * k]; }); }
/** profondita' libera davanti a un punto della parete */
export function depth(room, f, x) { const [ox, oz] = toWorld(f, x, 0.02), p = room.poly; let m = 1e9; for (let i = 0; i < p.length; i++) { if (i === f.i) continue; const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], D = f.s * ez - f.c * ex; if (Math.abs(D) < 1e-9) continue; const u = ((a[0] - ox) * ez - (a[1] - oz) * ex) / D, v = ((a[0] - ox) * f.c - (a[1] - oz) * f.s) / D; if (u > 0 && v >= -1e-6 && v <= 1 + 1e-6) m = Math.min(m, u + 0.02); } return m; }
/** rettangoli liberi appoggiati a una parete: {x, w, d} nel riferimento della parete */
export function rects(room, f) {
  const n = Math.max(4, Math.min(40, Math.ceil(f.L / 0.2))), xs = [], ds = []; for (let i = 0; i <= n; i++) { const x = -f.L / 2 + 0.01 + (f.L - 0.02) * i / n; xs.push(x); ds.push(depth(room, f, x)); }
  const lev = [...new Set(ds.map(d => Math.floor(d * 5 + 0.02) / 5))].sort((a, b) => a - b), pick = lev.length > 6 ? [0, 1, 2, 3, 4, 5].map(i => lev[Math.round(i * (lev.length - 1) / 5)]) : lev, out = [];
  for (const L of pick) { let s = -1; for (let i = 0; i <= n + 1; i++) { const ok = i <= n && ds[i] >= L - 1e-6; if (ok && s < 0) s = i; if (!ok && s >= 0) { const a = s === 0 ? -f.L / 2 : xs[s], b = i - 1 === n ? f.L / 2 : xs[i - 1], d = Math.min(...ds.slice(s, i)); if (b - a > 1 && d > 1.2) out.push({ x: (a + b) / 2, w: b - a, d }); s = -1; } } }
  return out.sort((a, b) => b.w * b.d - a.w * a.d).filter((r, i, l) => !l.slice(0, i).some(q => Math.abs(q.x - r.x) < 0.15 && Math.abs(q.w - r.w) < 0.3 && Math.abs(q.d - r.d) < 0.3)).slice(0, 3);
}
/** parete piu' vicina a un punto, con la coordinata lungo la parete */
export function nearestWall(room, x, z, min = 0) { let best = null, D = 1e9; for (const f of frames(room)) { if (f.L < min) continue; const [lx, lz] = toLocal(f, x, z), d = Math.hypot(Math.max(0, Math.abs(lx) - f.L / 2), lz); if (d < D) { D = d; best = { f, lx, lz, d }; } } return best; }
/** parete a cui un mobile da' le spalle */
export function wallOf(room, i, max = 0.8) { let best = null, D = max; for (const f of frames(room)) { const c = Math.cos(i.rot - f.rot); if (c < 0.97) continue; const [lx, lz] = toLocal(f, i.x, i.z); if (Math.abs(lx) > f.L / 2 + 0.1 || lz < 0) continue; const g = lz - i.d / 2; if (g < D) { D = g; best = f; } } return best; }
/** aperture della stanza; senza elenco valgono la porta e la finestra principali */
export const doorsOf = room => room.ops ? room.ops.filter(o => o.kind === 'door') : [room.door];
export const windowsOf = room => room.ops ? room.ops.filter(o => o.kind === 'window') : [room.window];
export const hasWindow = (room, wall) => windowsOf(room).some(o => o.wall === wall);
