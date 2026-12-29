// La casa come insieme di stanze: tipi, pareti vicine, porte in comune, unione, divisione e passaggio da e verso lo stato salvato.
// Ogni stanza e' un poligono in metri nelle coordinate della casa; le porte e le finestre stanno in `ops`, appese a una parete.
import { mirrored, wallT } from './porte.js';
import { area, bbox, frames, toWorld, toLocal, inside, offset, cuts, valid, recenter, nearestWall, segDist } from './geom.js';
import { part } from './pilastri.js';

/** tipi di stanza: nome, come si cita, motore di arredo usato, misure di partenza, finestra tipica */
export const USES = {
  soggiorno: { n: 'Soggiorno', in: 'il soggiorno', e: 'soggiorno', w: 5, d: 4.2, win: 2, c: '#c9885f' },
  cucina: { n: 'Cucina', in: 'la cucina', e: 'cucina', w: 3.6, d: 3, win: 1.4, c: '#c9a85a' },
  camera: { n: 'Camera', in: 'la camera', e: 'camera', w: 4, d: 3.6, win: 1.4, c: '#7f98b8' },
  bagno: { n: 'Bagno', in: 'il bagno', e: 'bagno', w: 2.6, d: 2, win: 0.7, c: '#6fa8a5' },
  studio: { n: 'Studio', in: 'lo studio', e: 'soggiorno', w: 3, d: 2.8, win: 1.2, c: '#9a86ad' },
  ingresso: { n: 'Ingresso', in: 'l’ingresso', e: 'soggiorno', w: 3, d: 1.5, win: 0, c: '#a59c8c' },
  ripostiglio: { n: 'Ripostiglio', in: 'il ripostiglio', e: 'soggiorno', w: 1.6, d: 1.6, win: 0, c: '#8a8a86' },
  lavanderia: { n: 'Lavanderia', in: 'la lavanderia', e: 'bagno', w: 2.2, d: 1.8, win: 0.6, c: '#86a7c0' },
  balcone: { n: 'Balcone', in: 'il balcone', e: 'soggiorno', w: 3.6, d: 1.4, win: 0, c: '#8fae7e' }
};
export const GAP = 0.1; // muro tra due stanze disegnate a mano
export const LIM = { door: [0.6, 1.2], open: [0.7, 6], glass: [0.8, 3.6], window: [0.4, 4] };
export const span = o => o.kind === 'window' ? LIM.window : o.glass ? LIM.glass : o.open ? LIM.open : LIM.door;
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), r2 = v => Math.round(v * 100) / 100;
export const newId = () => uid('r');

/* ---------- pareti vicine ---------- */
/** tratti delle altre stanze che stanno di fronte, oltre il muro, alla parete k: [{room, wall, a, b, gap}] con a e b lungo la parete */
export function facing(P, room, k, far = 0.62) {
  const f = frames(room)[k], out = []; for (const q of P.rooms) { if (q === room) continue; for (const g of frames(q)) { if (Math.cos(g.rot - f.rot) > -0.985) continue; const [x0, z0] = toLocal(f, g.x, g.z); if (z0 > 0.12 || z0 < -far) continue; const a = Math.max(-f.L / 2, x0 - g.L / 2), b = Math.min(f.L / 2, x0 + g.L / 2); if (b - a > 0.15) out.push({ room: q, wall: g.i, a, b, gap: -z0 }); } } return out;
}
/** tratti della parete che danno all'esterno */
export function outer(P, room, k, open = false) { const L = frames(room)[k].L; let s = [[-L / 2, L / 2]]; for (const q of facing(P, room, k)) { if (open && q.room.use === 'balcone') continue; s = s.flatMap(([a, b]) => [[a, Math.min(b, q.a - 0.05)], [Math.max(a, q.b + 0.05), b]].filter(([c, d]) => d - c > 0.05)); } return s; }
/** centro di una porta o finestra in coordinate della casa */
export function spot(P, o) { const r = P.rooms.find(q => q.id === o.room); if (!r) return null; const f = frames(r)[o.wall]; if (!f) return null; const w = Math.min(o.width, f.L - 0.1), m = Math.max(0, f.L / 2 - w / 2 - 0.05), x = Math.max(-m, Math.min(m, (o.t - 0.5) * f.L)), [X, Z] = toWorld(f, x, 0); return { r, f, x, w, X, Z }; }
/** la stanza dall'altra parte di una porta */
export function beyond(P, o) { const s = spot(P, o); if (!s) return null; const q = facing(P, s.r, o.wall).filter(q => s.x > q.a - 0.05 && s.x < q.b + 0.05).sort((a, b) => a.gap - b.gap)[0]; return q ? { ...q, ...s, r: s.r } : null; }
const taken = (P, room, k) => P.ops.map(o => { if (o.room === room.id && o.wall === k) { const s = spot(P, o); return s && [s.x - s.w / 2, s.x + s.w / 2]; } const b = beyond(P, o); if (!b || b.room !== room || b.wall !== k) return null; const [x] = toLocal(frames(room)[k], b.X, b.Z); return [x - b.w / 2, x + b.w / 2]; }).filter(Boolean);
/** posto libero largo w nel tratto [a, b] della parete */
export function slot(P, room, k, a, b, w, where = 0.5) { const T = taken(P, room, k), m = 0.12, lo = a + m + w / 2, hi = b - m - w / 2; if (hi < lo) return null; const xs = [lo + (hi - lo) * where]; for (let i = 0; i <= 24; i++) xs.push(lo + (hi - lo) * i / 24); const ok = xs.filter(x => !T.some(([p, q]) => x + w / 2 > p - 0.15 && x - w / 2 < q + 0.15)); return ok.length ? ok.reduce((p, x) => Math.abs(x - xs[0]) < Math.abs(p - xs[0]) ? x : p) : null; }
export const hangOp = (P, room, k, x, o) => { const L = frames(room)[k].L, q = { id: uid('o'), room: room.id, wall: k, t: 0.5 + x / L, ...o }; P.ops.push(q); return q; };

/* ---------- porte e finestre messe da sole ---------- */
const cost = (a, b) => { const [p, q] = [a.use, b.use], has = u => p === u || q === u, o = has('balcone') ? (p === 'balcone' ? q : p) : ''; if (o) return ({ soggiorno: 20, cucina: 21, camera: 22, studio: 22, ingresso: 30 }[o] || 40); if (has('ingresso')) return 0; if (has('soggiorno')) return has('bagno') ? 3 : 1; if (has('camera') && (has('bagno') || has('ripostiglio'))) return 4; if (has('cucina') && (has('ripostiglio') || has('lavanderia'))) return 2; return has('bagno') ? 9 : 7; };
/** completa la pianta: una porta dove due parti della casa non comunicano, un ingresso, una finestra dove manca. Cio' che e' messo a mano non si tocca */
export function complete(P) {
  P.ops = P.ops.filter(o => !o.auto && P.rooms.some(r => r.id === o.room)); const R = P.rooms, up = new Map(R.map(r => [r, r])), root = r => { while (up.get(r) !== r) r = up.get(r); return r; };
  for (const o of P.ops) if (o.kind === 'door') { const b = beyond(P, o); if (b) up.set(root(b.r), root(b.room)); }
  const pairs = []; for (const r of R) frames(r).forEach((f, k) => { for (const q of facing(P, r, k)) if (R.indexOf(r) < R.indexOf(q.room) && q.b - q.a > 0.95) pairs.push({ r, k, ...q, c: cost(r, q.room) - Math.min(3, q.b - q.a) * 0.1 }); });
  for (const p of pairs.sort((a, b) => a.c - b.c)) { if (root(p.r) === root(p.room)) continue; const glass = p.r.use === 'balcone' || p.room.use === 'balcone', w = glass ? Math.min(2, Math.max(0.9, (p.b - p.a) * 0.55)) : 0.8, x = slot(P, p.r, p.k, p.a, p.b, w, glass ? 0.5 : 0.08); if (x === null) continue; hangOp(P, p.r, p.k, x, { kind: 'door', width: r2(w), auto: 1, ...(glass ? { glass: 1 } : {}) }); up.set(root(p.r), root(p.room)); }
  // porta di casa
  if (R.length && !P.noentry && !P.ops.some(o => o.kind === 'door' && !o.glass && !beyond(P, o))) { const pick = R.filter(r => r.use !== 'balcone').sort((a, b) => rank(a) - rank(b)); for (const r of pick) { let best = null; frames(r).forEach((f, k) => { for (const [a, b] of outer(P, r, k)) if (b - a > 1.1 && (!best || b - a < best.b - best.a)) best = { k, a, b }; }); if (!best) continue; const x = slot(P, r, best.k, best.a, best.b, 0.9, 0.12); if (x !== null) { hangOp(P, r, best.k, x, { kind: 'door', width: 0.9, auto: 1, entry: 1 }); break; } } }
  for (const r of R) { const want = USES[r.use].win; if (!want || r.nowin || P.ops.some(o => (o.kind === 'window' || o.glass) && (o.room === r.id || beyond(P, o)?.room === r))) continue; let best = null; frames(r).forEach((f, k) => { for (const [a, b] of outer(P, r, k)) if (!best || b - a > best.b - best.a) best = { k, a, b }; }); if (!best || best.b - best.a < 0.75) continue; const w = Math.min(want, best.b - best.a - 0.4), x = slot(P, r, best.k, best.a, best.b, Math.max(0.5, w)); if (x !== null) hangOp(P, r, best.k, x, { kind: 'window', width: r2(Math.max(0.5, w)), auto: 1 }); }
  return P;
}
const rank = r => ({ ingresso: 0, soggiorno: 1, cucina: 2, studio: 3, camera: 4 }[r.use] ?? 9);

/* ---------- posizioni che restano ferme mentre i muri si muovono ---------- */
export const pins = P => new Map(P.ops.map(o => { const s = spot(P, o); return [o, s && { x: s.X, z: s.Z, rot: s.f.rot }]; }));
export function repin(P, M, only) { P.ops = P.ops.filter(o => { const p = M.get(o); if (!p || (only && !only.has(o.room))) return true; const r = P.rooms.find(q => q.id === o.room); if (!r) return false; let best = null, D = 1e9; for (const f of frames(r)) { if (Math.cos(f.rot - p.rot) < 0.9 || f.L < 0.5) continue; const [lx, lz] = toLocal(f, p.x, p.z), d = Math.hypot(Math.max(0, Math.abs(lx) - f.L / 2), lz); if (d < D) { D = d; best = { f, lx }; } } if (!best) return false; o.wall = best.f.i; o.t = Math.max(0, Math.min(1, 0.5 + best.lx / best.f.L)); return true; }); }

/* ---------- forma delle stanze ---------- */
export const orth = p => p.every((a, i) => { const b = p[(i + 1) % p.length]; return Math.abs(a[0] - b[0]) < 0.002 || Math.abs(a[1] - b[1]) < 0.002; });
export function flat(p) { let q = p.slice(); for (let n = 0; n < 200 && q.length > 3; n++) { const j = q.findIndex((b, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(...u), m = Math.hypot(...v); return l < 0.01 || Math.abs(u[0] * v[1] - u[1] * v[0]) < 0.01 * l * m; }); if (j < 0) break; q.splice(j, 1); } return q; }
/** contorni di una griglia di celle piene: anelli esterni (area positiva) e fori (area negativa) */
export function loops(xs, zs, full) {
  const nx = xs.length - 1, nz = zs.length - 1, on = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && full(i, j), next = new Map(), key = (i, j) => i + j * (nx + 2), put = (a, b, c, d) => { const k = key(a, b); if (!next.has(k)) next.set(k, []); next.get(k).push([c, d]); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (on(i, j)) { if (!on(i, j - 1)) put(i, j, i + 1, j); if (!on(i + 1, j)) put(i + 1, j, i + 1, j + 1); if (!on(i, j + 1)) put(i + 1, j + 1, i, j + 1); if (!on(i - 1, j)) put(i, j + 1, i, j); }
  const out = []; for (const [k0, l0] of next) while (l0.length) { const start = [k0 % (nx + 2), Math.floor(k0 / (nx + 2))], P = [start]; let c = l0.pop(), prev = start; for (let n = 0; n < 1e6 && (c[0] !== start[0] || c[1] !== start[1]); n++) { P.push(c); const l = next.get(key(...c)), dx = c[0] - prev[0], dz = c[1] - prev[1]; let m = 0; if (l.length > 1) m = l.findIndex(q => Math.sign(q[0] - c[0]) === -Math.sign(dz) && Math.sign(q[1] - c[1]) === Math.sign(dx)); prev = c; c = l.splice(Math.max(0, m), 1)[0]; } out.push(flat(P.map(([i, j]) => [xs[i], zs[j]]))); } return out.filter(p => p.length > 3);
}
const lines = (vals, lo, hi, fine) => { if (fine) { const n = Math.min(500, Math.ceil((hi - lo) / 0.05)); return Array.from({ length: n + 1 }, (_, i) => lo + (hi - lo) * i / n); } const s = [...vals].sort((a, b) => a - b), o = []; for (const v of s) if (!o.length || v - o[o.length - 1] > 0.004) o.push(v); return o; };
/** una sola stanza da due vicine: si riempie anche il muro che le separava */
export function merge(P, a, b) {
  const quads = []; frames(a).forEach((f, k) => { for (const q of facing(P, a, k)) if (q.room === b) quads.push([[q.a, 0.01], [q.b, 0.01], [q.b, -q.gap - 0.01], [q.a, -q.gap - 0.01]].map(p => toWorld(f, ...p))); }); if (!quads.length) return null;
  const all = [a.poly, b.poly, ...quads], pts = all.flat(), fine = !all.every(orth), B = bbox(pts), xs = lines(pts.map(p => p[0]), B.x0, B.x1, fine), zs = lines(pts.map(p => p[1]), B.z0, B.z1, fine), hit = (i, j) => all.some(p => inside(p, (xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)), big = loops(xs, zs, hit).filter(p => area(p) > 0).sort((p, q) => area(q) - area(p))[0];
  let poly = big && (fine ? thin(big, 0.06) : big.map(p => p.map(r2))); return poly && valid(poly) ? poly : null;
}
/** semplifica un contorno a gradini (Douglas-Peucker su anello) */
export function thin(p, e) { let a = 0, b = 0, m = -1; for (let i = 0; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > m) { m = d; b = i; } } const go = (i, j) => { let k = -1, D = e; for (let n = i + 1; n < j; n++) { const d = segDist(p[i % p.length], p[j % p.length], ...p[n % p.length]); if (d > D) { D = d; k = n; } } return k < 0 ? [p[i % p.length]] : [...go(i, k), ...go(k, j)]; }; return flat([...go(a, b), ...go(b, p.length)]); }
/** taglia una stanza in due con un muro nuovo; `v`: muro verticale in x = c, altrimenti orizzontale in z = c */
export function split(room, v, c) {
  const cut = (sg, at) => { const u = v ? 0 : 1, O = []; room.poly.forEach((p, i) => { const q = room.poly[(i + 1) % room.poly.length], a = sg * (p[u] - at), b = sg * (q[u] - at); if (a >= 0) O.push(p); if (a * b < 0) { const t = a / (a - b); O.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return flat(O.map(p => p.map(r2))); }, A = cut(-1, c - GAP / 2), B = cut(1, c + GAP / 2); return valid(A) && valid(B) ? [A, B] : null;
}
/** due stanze si toccano o si coprono? */
export function clash(a, b) { const A = bbox(a), B = bbox(b), e = 0.03; if (A.x1 <= B.x0 + e || B.x1 <= A.x0 + e || A.z1 <= B.z0 + e || B.z1 <= A.z0 + e) return false; const t = (p, q) => { const o = offset({ poly: p }, -e); return o.some((v, i) => { const w = o[(i + 1) % o.length]; return inside(q, ...v) || inside(q, (v[0] + w[0]) / 2, (v[1] + w[1]) / 2) || q.some((c, j) => cuts(v, w, c, q[(j + 1) % q.length])); }); }; return t(a, b) || t(b, a); }
export const clashes = P => { const s = new Set(); P.rooms.forEach((a, i) => P.rooms.slice(i + 1).forEach(b => { if (clash(a.poly, b.poly)) { s.add(a.id); s.add(b.id); } })); return s; };
/** superficie calpestabile al coperto, balconi e superficie con i muri */
export function sums(P) { const live = P.rooms.filter(r => r.use !== 'balcone'), net = live.reduce((s, r) => s + area(r.poly), 0), out = P.rooms.filter(r => r.use === 'balcone').reduce((s, r) => s + area(r.poly), 0); let gross = 0; if (live.length) { for (const m of mass(P)) gross += Math.abs(area(m.out)) - m.holes.reduce((s, h) => s + Math.abs(area(h)), 0); gross += net; } return { net, out, gross }; }
/** corpo dei muri visto dall'alto: anelli con i fori delle stanze */
export function mass(P, t = wallT(P), gaps = []) {
  const live = P.rooms.filter(r => r.use !== 'balcone'); if (!live.length) return []; const fat = live.map(r => offset(r, t)), all = [...P.rooms.map(r => r.poly), ...gaps], pts = [...fat, ...all].flat(), fine = ![...all].every(orth), B = bbox(pts), xs = lines(pts.map(p => p[0]), B.x0, B.x1, fine), zs = lines(pts.map(p => p[1]), B.z0, B.z1, fine), nx = xs.length - 1, nz = zs.length - 1, G = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2; if (fat.some(p => inside(p, x, z)) && !all.some(p => inside(p, x, z))) G[i + j * nx] = 1; }
  const L = loops(xs, zs, (i, j) => G[i + j * nx]).map(p => fine ? thin(p, 0.045) : p).filter(p => p.length > 2), outs = L.filter(p => area(p) > 0).map(p => ({ out: p, holes: [] })); for (const h of L.filter(p => area(p) < 0)) { const q = outs.filter(o => inside(o.out, ...mid(h))).sort((a, b) => area(a.out) - area(b.out))[0]; if (q) q.holes.push(h); } return outs;
}
const mid = h => { const [a, b] = h, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[0] + b[0]) / 2 + (b[1] - a[1]) / l * 0.01, (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * 0.01]; };

/* ---------- muovere ---------- */
/** la parete e tutte quelle attaccate allo stesso muro: [{room, wall, s}] con s = +1 se guardano dallo stesso lato */
export function chain(P, room, k) { const C = [{ room, wall: k, s: 1 }]; for (let i = 0; i < C.length; i++) for (const q of facing(P, C[i].room, C[i].wall, 0.45)) if (!C.some(c => c.room === q.room && c.wall === q.wall)) C.push({ room: q.room, wall: q.wall, s: -C[i].s }); return C; }
/** aggancio di un poligono alle stanze vicine: restituisce lo spostamento corretto e le linee guida */
export function snap(P, poly, skip, tol = 0.22) {
  const A = frames({ poly }), best = { x: null, z: null }; const tryIt = (ax, d, g, w) => { if (Math.abs(d) > tol) return; const q = best[ax]; if (!q || Math.abs(d) + w < q.c) best[ax] = { d, g, c: Math.abs(d) + w }; };
  for (const q of P.rooms) { if (skip && skip.has(q.id)) continue; for (const g of frames(q)) for (const f of A) { const v = Math.abs(g.c) < 0.02 && Math.abs(f.c) < 0.02, h = Math.abs(g.s) < 0.02 && Math.abs(f.s) < 0.02; if (!v && !h) continue; const u = v ? 0 : 1, a = v ? f.x : f.z, b = v ? g.x : g.z, same = Math.cos(f.rot - g.rot) > 0, side = v ? g.s : g.c, along = v ? Math.abs(f.z - g.z) - (f.L + g.L) / 2 : Math.abs(f.x - g.x) - (f.L + g.L) / 2; void u; if (along > 0.7) continue; if (same) tryIt(v ? 'x' : 'z', b - a, b, 0.06); else if (along < 0) tryIt(v ? 'x' : 'z', b - side * GAP - a, b, 0); } }
  return { dx: best.x ? best.x.d : 0, dz: best.z ? best.z.d : 0, gx: best.x && best.x.g, gz: best.z && best.z.g };
}
/** posto libero accanto alla casa per una stanza nuova w x d */
export function free(P, w, d, use) {
  const box = (x, z, W, D) => [[x, z], [x + W, z], [x + W, z + D], [x, z + D]].map(p => p.map(r2)); if (!P.rooms.length) return box(-w / 2, -d / 2, w, d); let best = null; const B = bbox(P.rooms.flatMap(r => r.poly)), hub = [(B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2];
  for (const r of P.rooms) { if (r.use === 'balcone') continue; frames(r).forEach((f, k) => { if (Math.abs(f.s) > 0.02 && Math.abs(f.c) > 0.02) return; for (const [a, b] of outer(P, r, k)) { if (b - a < 0.9) continue; for (const [W, D] of use === 'balcone' ? [[w, d]] : [[w, d], [d, w]]) for (const e of [0, 1, 2]) { const hz = Math.abs(f.c) > 0.5, len = hz ? W : D, dep = hz ? D : W, L = use === 'balcone' ? Math.min(b - a, Math.max(W, D)) : len, dp = use === 'balcone' ? Math.min(W, D) : dep, x = e === 0 ? a + L / 2 : e === 1 ? b - L / 2 : (a + b) / 2, p = [[x - L / 2, -GAP - dp], [x + L / 2, -GAP - dp], [x + L / 2, -GAP], [x - L / 2, -GAP]].map(q => toWorld(f, ...q)), bb = bbox(p), poly = box(bb.x0, bb.z0, bb.w, bb.d); if (P.rooms.some(q => clash(poly, q.poly))) continue; const all = bbox([...P.rooms.flatMap(q => q.poly), ...poly]), touch = Math.min(b, x + L / 2) - Math.max(a, x - L / 2), s = all.w * all.d * 0.6 + Math.hypot(bb.x0 + bb.w / 2 - hub[0], bb.z0 + bb.d / 2 - hub[1]) * 1.5 - touch * 1.5 + (use === 'balcone' && !['soggiorno', 'cucina', 'camera'].includes(r.use) ? 12 : 0) - (use === 'balcone' && r.use === 'soggiorno' ? 4 : 0) + Math.abs(Math.log(all.w / all.d)) * 6; if (!best || s < best.s) best = { s, poly }; } } }); }
  return best ? best.poly : box(B.x1 + GAP, B.z0, w, d);
}

/* ---------- nomi, stato salvato ---------- */
/** nome di ogni stanza: quello scelto, o il tipo con un numero se ce n'e' piu' d'una */
export function naming(list) { const base = r => r.name || (r.ver ? 'Veranda' : USES[r.use].n), n = {}, c = {}; for (const r of list) n[base(r)] = (n[base(r)] || 0) + 1; return new Map(list.map(r => { const b = base(r); c[b] = (c[b] || 0) + 1; return [r.id, b + (n[b] > 1 ? ' ' + c[b] : '')]; })); }
export const useOf = (id, R) => USES[R.type] ? R.type : USES[id] ? id : 'soggiorno';
/** dallo stato salvato alla pianta della casa */
export function open(S) {
  const P = { rooms: [], ops: [], img: S.home && S.home.img ? { ...S.home.img } : null, noentry: S.home && S.home.noentry, ...(S.home && S.home.te ? { te: S.home.te } : {}), pil: ((S.home && S.home.pil) || []).map(q => ({ ...q })) }; for (const [id, R] of Object.entries(S.rooms)) if (R.at) P.rooms.push({ id, use: useOf(id, R), name: R.name || '', poly: R.poly.map(([x, z]) => [r2(x + R.at[0]), r2(z + R.at[1])]), ...(R.nowin ? { nowin: 1 } : {}), ...(R.ver ? { ver: 1 } : {}) });
  const seen = []; for (const r of P.rooms) for (const o of S.rooms[r.id].ops) { const q = { id: uid('o'), room: r.id, ...o }, s = spot(P, q); if (!s) continue; const twin = o.kind === 'door' && beyond(P, q); if (twin && seen.some(p => p.room === twin.room.id && p.other === r.id && Math.hypot(p.X - s.X, p.Z - s.Z) < 0.75)) continue; seen.push({ room: r.id, other: twin ? twin.room.id : '', X: s.X, Z: s.Z }); P.ops.push(q); } return P;
}
/** porte e finestre di una stanza, comprese quelle in comune con le vicine, nelle coordinate della parete */
function own(P, r) { const F = frames(r), out = []; for (const o of P.ops) { const { id, room, wall, t, ...x } = o; void id; if (room === r.id) { const s = spot(P, o); if (s) out.push({ ...x, wall, t: 0.5 + s.x / s.f.L, width: r2(s.w) }); } else if (o.kind === 'door') { const b = beyond(P, o); if (b && b.room === r) { const f = F[b.wall], [lx] = toLocal(f, b.X, b.Z), { entry, ...y } = mirrored(x, b.x); void entry; out.push({ ...y, wall: b.wall, t: Math.max(0, Math.min(1, 0.5 + lx / f.L)), width: r2(b.w) }); } } void t; } return out.sort((a, b) => (a.kind === 'door' ? 0 : 1) - (b.kind === 'door' ? 0 : 1) || (a.glass ? 1 : 0) - (b.glass ? 1 : 0)); }
/** arredi che seguono la stanza quando cambia forma */
const follow = (R, poly, at) => { if (!R.mine && !R.cli || !R.at || R.poly.length === poly.length && R.poly.every((p, i) => Math.hypot(p[0] - poly[i][0], p[1] - poly[i][1]) < 0.012)) return; const k = Math.sqrt(area(poly) / area(R.poly)); if (R.poly.length === poly.length && Math.abs(k - 1) > 0.004 && R.poly.every((p, i) => Math.hypot(p[0] * k - poly[i][0], p[1] * k - poly[i][1]) < 0.03)) return; for (const i of [...(R.cli || []), ...(R.mine ? R.mine.items : [])]) { i.x += R.at[0] - at[0]; i.z += R.at[1] - at[1]; } };
/** dalla pianta allo stato: le stanze nuove nascono vuote, le altre tengono arredi e scelte */
export function close(P, S) {
  complete(P); const rooms = {}; for (const r of P.rooms) { const c = recenter(r.poly), at = [r.poly[0][0] - c[0][0], r.poly[0][1] - c[0][1]], was = S.rooms[r.id], R = was || { h: 2.7, pick: 'mine', arch: null, mine: { from: 'Stanza vuota', focal: 0, items: [] }, look: null }; if (was) follow(R, c, at); if (was && was.type !== r.use) { R.pick = R.mine && R.mine.items.length ? 'mine' : R.pick; R.arch = null; } R.type = r.use; if (r.name) R.name = r.name; else delete R.name; if (r.nowin) R.nowin = 1; else delete R.nowin; if (r.ver && r.use === 'balcone') R.ver = 1; else delete R.ver; R.poly = c; R.at = at; R.ops = own(P, r); const pil = (P.pil || []).map(q => part(r.poly, q)).filter(Boolean); if (pil.length) R.pil = pil.map(q => ({ ...q, x: Math.round((q.x - at[0]) * 1000) / 1000, z: Math.round((q.z - at[1]) * 1000) / 1000 })); else delete R.pil;
    if (!R.ops.some(o => o.kind === 'door')) { const f = frames({ poly: c }).reduce((a, b) => b.L > a.L ? b : a); R.ops.unshift({ kind: 'door', wall: f.i, t: 0.12, width: Math.min(0.8, r2(f.L - 0.3)), auto: 1 }); } rooms[r.id] = R; }
  S.rooms = rooms; S.home = { ...(S.home || {}), img: P.img ? { ...P.img } : null, noentry: P.noentry, te: P.te || undefined, pil: P.pil && P.pil.length ? P.pil.map(q => ({ ...q })) : undefined }; return S;
}
/** pareti di un balcone della pianta P che toccano la casa per piu' di meta' */
export const backs = (P, r) => frames(r).flatMap((f, k) => facing(P, r, k).filter(q => q.room.use !== 'balcone').reduce((a, q) => a + q.b - q.a, 0) > f.L * 0.5 ? [k] : []);
/** pareti di un balcone che sono facciata di casa; le altre hanno la ringhiera */
export function facade(S, id) { const R = S.rooms[id], F = frames(R), s = new Set(R.ops.filter(o => o.kind === 'door').map(o => o.wall)); if (R.at) { const P = { rooms: Object.entries(S.rooms).filter(([, q]) => q.at).map(([i, q]) => ({ id: i, use: useOf(i, q), poly: q.poly.map(([x, z]) => [x + q.at[0], z + q.at[1]]) })), ops: [] }; for (const k of backs(P, P.rooms.find(q => q.id === id))) s.add(k); } if (!s.size) s.add(0); return [...s]; }

/* ---------- case di partenza ---------- */
const box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
export const STARTS = [
  ['Monolocale', '35 m²', [['soggiorno', 0, 0, 5.4, 4.6], ['bagno', 5.5, 0, 1.9, 2.5], ['ingresso', 5.5, 2.6, 1.9, 2], ['balcone', 0, 4.7, 3.6, 1.3]]],
  ['Bilocale', '55 m²', [['soggiorno', 0, 0, 5.2, 4.5], ['ingresso', 5.3, 0, 1.5, 4.5], ['camera', 6.9, 0, 4, 3.6], ['bagno', 6.9, 3.7, 2.4, 2.3], ['cucina', 0, 4.6, 3.6, 2.8], ['balcone', 0, -1.5, 4.2, 1.4]]],
  ['Trilocale', '80 m²', [['soggiorno', 0, 0, 5.6, 4.6], ['cucina', 0, 4.7, 3.8, 3.2], ['ingresso', 5.7, 3.1, 5.9, 1.5], ['camera', 5.7, 0, 3.2, 3], ['camera', 7.7, 4.7, 3.9, 3.8], ['bagno', 9, 0, 2.6, 3], ['bagno', 5.4, 4.7, 2.2, 2.6], ['balcone', 0, -1.6, 4.8, 1.5]]],
  ['Quadrilocale', '110 m²', [['soggiorno', 0, 0, 6.2, 4.8], ['cucina', 0, 4.9, 4, 3.4], ['ingresso', 6.3, 3.3, 7.2, 1.5], ['camera', 6.3, 0, 3.4, 3.2], ['bagno', 9.8, 0, 2, 3.2], ['studio', 11.9, 0, 2.8, 3.2], ['bagno', 4.1, 4.9, 2.1, 2.6], ['camera', 6.3, 4.9, 3.4, 3.6], ['camera', 9.8, 4.9, 4.1, 3.9], ['balcone', 0, -1.7, 5.2, 1.6]]]
];
/** case indipendenti: il pianterreno e, se c'e', il piano di sopra. Una stanza puo' avere un contorno suo (`p`) */
export const CASE = [
  ['Villetta', '115 m², un piano', [['cucina', 0, 0, 4.2, 4.7], ['ingresso', [4.3, 0], [6.4, 0], [6.4, 3.5], [12.5, 3.5], [12.5, 4.7], [4.3, 4.7]], ['bagno', 6.5, 0, 2.3, 3.4], ['camera', 8.9, 0, 3.6, 3.4], ['soggiorno', 0, 4.8, 6.6, 4.6], ['camera', [6.7, 4.8], [10.3, 4.8], [10.3, 7.5], [12.5, 7.5], [12.5, 9.4], [6.7, 9.4]], ['bagno', 10.4, 4.8, 2.1, 2.6]], [[1, 5.35, 0, 0.9, 1]]],
  ['Villa', '205 m², due piani', [['studio', 0, 0, 3.8, 4.2], ['ingresso', 3.9, 0, 4.2, 4.2], ['bagno', 8.2, 0, 3.7, 2.1], ['lavanderia', 8.2, 2.2, 3.7, 2], ['soggiorno', 0, 4.3, 7.4, 5], ['cucina', 7.5, 4.3, 4.4, 5]], [[1, 5.2, 0, 0.9, 1], [1, 3.9, 3.4], [1, 6.2, 4.2], [1, 8.1, 1.3], [1, 8.1, 3.2]],
    [['camera', 0, 0, 3.8, 4.2], ['camera', 3.9, 0, 4.2, 4.2], ['bagno', 8.2, 0, 1.8, 4.2], ['bagno', 10.1, 0, 1.8, 4.2], ['ingresso', 0, 4.3, 11.9, 1.7], ['camera', 0, 6.1, 5.8, 3.2], ['camera', 5.9, 6.1, 6, 3.2], ['balcone', 0.6, 9.4, 4.6, 1.4]], [[4, 0.5, 4.3], [4, 7.4, 4.3], [4, 9.1, 4.3], [4, 11, 4.3], [4, 5.1, 6], [4, 6.6, 6]], { x: 2.8, z: 4.77, rot: 0, st: 'rampa', w: 3.6, d: 0.9 }]
];
const made = l => l.map(([use, ...b]) => ({ id: newId(), use, name: use === 'ingresso' && l.some(q => q[0] === 'balcone') ? 'Disimpegno' : '', poly: (Array.isArray(b[0]) ? b : box(...b)).map(p => p.map(r2)) }));
/** porta finestra verso il giardino, al centro della parete piu' in fondo */
function garden(P, use, w) { const r = P.rooms.find(q => q.use === use), F = frames(r); let b = null; F.forEach((f, k) => { for (const [a, z] of outer(P, r, k)) { const m = toWorld(f, (a + z) / 2, 0)[1]; if (z - a > w && (!b || m > b.m)) b = { k, x: (a + z) / 2, m }; } }); if (b) hangOp(P, r, b.k, b.x, { kind: 'door', glass: 1, width: w }); }
/** porte al loro posto: [stanza, x, z, larghezza, porta di casa] */
function doors(P, l) { for (const [n, x, z, width = 0.8, entry] of l) { const r = P.rooms[n]; let b = null; frames(r).forEach((f, k) => { const [u, v] = toLocal(f, x, z), d = Math.hypot(v, Math.max(0, Math.abs(u) - f.L / 2)); if (!b || d < b.d) b = { k, u, d }; }); hangOp(P, r, b.k, b.u, { kind: 'door', width, ...(entry ? { entry } : {}) }); } return P; }
export function villa(i) { const [, , l, at, up, over, st] = CASE[i], P = doors({ rooms: made(l), ops: [], img: null, casa: 1 }, at); garden(P, 'soggiorno', 3); garden(P, 'cucina', 1.6); complete(P); if (st) P.pil = [{ ...st, id: newId() }]; if (up) P.su = complete(doors({ rooms: made(up), ops: [], img: null, noentry: 1, pil: [] }, over)); return P; }
export function starter(i) { const P = { rooms: STARTS[i][2].map(([use, ...b]) => ({ id: newId(), use, name: '', poly: box(...b).map(p => p.map(r2)) })), ops: [], img: null }; return complete(P); }
export { nearestWall, box };
