// Le piante quotate delle tavole tecniche: catene esterne, misure interne, larghezza e altezza di ogni apertura, altezze dei locali.
import { frames, toWorld, bbox, area, inside } from './geom.js';
import { spot, beyond } from './home.js';
import { glazing } from './layout.js';
import { headOf, swings } from './porte.js';
import { measures, slope } from './tetto.js';
import { it } from './relazione.js';

const INK = '#1c2122', DIM = '#666d6e', HAIR = '#c3c8c6', PI = Math.PI, STEP = 4.9;
/** posto che le catene chiedono intorno alla pianta, in millimetri del foglio */
export const ROOM = 34.4;
export const SCELTE = [50, 75, 100, 200, 500];

/** quota: `up` sopra la linea, `low` sotto. Se il tratto e' corto il testo si sposta dove non copre i vicini */
export function dim(S, a, b, up, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) return; let ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; S.line(...a, ...b, DIM, 0.12); for (const p of [a, b]) S.line(p[0] - (ux - uy) * 0.7, p[1] - (uy + ux) * 0.7, p[0] + (ux - uy) * 0.7, p[1] + (uy + ux) * 0.7, INK, 0.26);
  let r = Math.atan2(uy, ux); if (r > PI / 2 - 0.001) r -= PI; else if (r < -PI / 2 - 0.001) r += PI; [ux, uy] = [Math.cos(r), Math.sin(r)]; const nx = uy, ny = -ux, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = o.s || 5.8;
  const put = (t, off, z = s) => { const w = S.width(t, { s: z, b: o.b }); S.text(t, m[0] + nx * off - ux * w / 2, m[1] + ny * off - uy * w / 2, { s: z, b: o.b, c: INK, angle: -r * 180 / PI }); }, small = S.width(up, { s }) > L - 0.4;
  if (!small) put(up, 0.8); else put(up, o.low ? 0.8 : -2.4, Math.min(s, 5)); if (o.low) put(o.low, -2.3, Math.min(s, 5.2));
}
const dirs = { su: [0, -1], giu: [0, 1], sx: [-1, 0], dx: [1, 0] };
const fit = f => Object.entries(dirs).find(([, d]) => { const n = toWorld(f, 0, -1), v = [n[0] - f.x, n[1] - f.z]; return v[0] * d[0] + v[1] * d[1] > 0.9995; })?.[0];
/** altezza della stanza come si scrive in pianta */
export const tallOf = r => { if (!r || !r.h || r.type === 'balcone' && !r.ver) return ''; if (!slope(r)) return 'h ' + it(r.h); return 'h media ' + it(measures({ ...r, ops: r.ops || [] }).mean); };
/** misure di un'apertura: larghezza, altezza e davanzale */
export function sizes(o, w, r) { const h = r && r.h || 2.7, q = { h, use: r && (r.type || r.use), type: r && (r.type || r.use) }; if (o.kind === 'window') { const g = glazing(q, o); return { w, h: g.h, y: g.y0 }; } return { w, h: headOf(o, h), y: 0 }; }

/** disegna tutte le quote sulla pianta. D porta i metri sul foglio, hs[id] = stanza salvata (altezza, tetto) */
export function dims(S, D, P, te, hs) {
  const live = P.rooms.filter(r => r.use !== 'balcone'), all = bbox(P.rooms.flatMap(r => r.poly)), B = bbox(live.flatMap(r => r.poly)), sides = { su: [], giu: [], sx: [], dx: [] }, inner = new Map(), glass = [];
  const add = (room, wall, x, w, z, o) => { const k = room.id + '|' + wall; if (!inner.has(k)) inner.set(k, { room, wall, l: [] }); inner.get(k).l.push({ x, w, z, o }); };
  /** niente stanze tra l'apertura e il bordo del foglio */ const clear = s => { for (let q = 0.3; q < 40; q += 0.4) { const [x, z] = toWorld(s.f, s.x, -q); if (live.some(r => inside(r.poly, x, z))) return false; } return true; };
  for (const o of P.ops) { const s = spot(P, o); if (!s) continue; const b = beyond(P, o), z = sizes(o, s.w, hs[o.room]), out = !b || b.room.use === 'balcone', d = out && s.r.use !== 'balcone' && clear(s) && fit(s.f); if (o.kind === 'window') glass.push({ s, z }); if (d) sides[d].push({ s, z }); else if (b && b.room.use !== 'balcone' && swings(o) && !o.out && !o.slide) { const f = frames(b.room)[b.wall], c = (s.X - f.x) * f.c - (s.Z - f.z) * f.s; add(b.room, b.wall, c, s.w, z, o); } else add(s.r, o.wall, s.x, s.w, z, o); }
  // catene esterne: aperture, stanze con lo spessore dei muri, totale
  for (const [side, d] of Object.entries(dirs)) {
    const h = d[0] === 0, ax = h ? 0 : 1, sgn = h ? d[1] : d[0], edge = h ? (sgn < 0 ? Math.min(all.z0, B.z0 - te) : Math.max(all.z1, B.z1 + te)) : sgn < 0 ? Math.min(all.x0, B.x0 - te) : Math.max(all.x1, B.x1 + te), base = D.at(h ? [0, edge] : [edge, 0])[h ? 1 : 0], pt = (v, n) => { const p = D.at(h ? [v, 0] : [0, v])[ax], q = base + sgn * (3.2 + n * STEP); return h ? [p, q] : [q, p]; }, whisk = (v, from, n) => { const p = D.at(h ? [v, from] : [from, v]), q = pt(v, n); S.line(p[0] + d[0] * 0.8, p[1] + d[1] * 0.8, q[0] + d[0] * 0.9, q[1] + d[1] * 0.9, HAIR, 0.09); }, far = v => sgn * v;
    // le stanze che si affacciano da questa parte, prima le piu' esterne
    const walls = []; for (const r of live) for (const f of frames(r)) if (fit(f) === side && f.L > 0.3) { const p = toWorld(f, -f.L / 2, 0), q = toWorld(f, f.L / 2, 0), z = p[1 - ax]; walls.push({ a: Math.min(p[ax], q[ax]), b: Math.max(p[ax], q[ax]), z }); } walls.sort((p, q) => far(q.z) - far(p.z)); const seen = []; for (const w of walls) if (!seen.some(q => w.a < q.b - 0.02 && w.b > q.a + 0.02)) seen.push(w); seen.sort((p, q) => p.a - q.a);
    const ops = []; for (const { s, z } of sides[side].sort((p, q) => far(q.s.f[h ? 'z' : 'x']) - far(p.s.f[h ? 'z' : 'x']))) { const c = h ? s.X : s.Z, o = { a: c - s.w / 2, b: c + s.w / 2, z, from: h ? s.Z : s.X }; if (!ops.some(q => o.a < q.b + 0.02 && o.b > q.a - 0.02)) ops.push(o); } ops.sort((p, q) => p.a - q.a);
    const lo = (h ? B.x0 : B.z0) - te, hi = (h ? B.x1 : B.z1) + te; let n = 0;
    if (ops.length) { let v = lo; for (const o of ops) { if (o.a - v > 0.02) dim(S, pt(v, n), pt(o.a, n), it(o.a - v)); dim(S, pt(o.a, n), pt(o.b, n), it(o.b - o.a), { low: it(o.z.h) }); for (const e of [o.a, o.b]) whisk(e, o.from + sgn * te, n); v = o.b; } if (hi - v > 0.02) dim(S, pt(v, n), pt(hi, n), it(hi - v)); n += 1.18; }
    const cut = [lo, ...seen.flatMap(w => [w.a, w.b]), hi].filter((v, i, l) => !i || v - l[i - 1] > 0.015); if (cut.length > 2) { for (let i = 1; i < cut.length; i++) dim(S, pt(cut[i - 1], n), pt(cut[i], n), it(cut[i] - cut[i - 1])); n += 1.12; } dim(S, pt(lo, n), pt(hi, n), it(hi - lo), { s: 6.6, b: 1 }); const at = h ? (sgn < 0 ? B.z0 - te : B.z1 + te) : sgn < 0 ? B.x0 - te : B.x1 + te; for (const e of [lo, hi]) whisk(e, at, n);
  }
  // davanzali, scritti dentro la stanza
  for (const { s, z } of glass) if (z.y > 0.01) { const t = 'dav. ' + it(z.y), p = D.at(toWorld(s.f, s.x, (inner.has(s.r.id + '|' + s.f.i) ? 7.6 : 1.9) / D.u)), a = -s.f.rot, r = ((a % PI) + PI) % PI, q = r > PI / 2 + 0.01 ? r - PI : r, w = S.width(t, { s: 4.8 }); S.text(t, p[0] - Math.cos(q) * w / 2 + Math.sin(q) * -0.5, p[1] - Math.sin(q) * w / 2 + Math.cos(q) * 0.5, { s: 4.8, c: DIM, angle: -q * 180 / PI }); }
  // misure interne: le porte sulla parete dove non battono, poi i lati della stanza
  for (const { room, wall, l } of inner.values()) { const f = frames(room)[wall], at = x => D.at(toWorld(f, x, 3.3 / D.u)); l.sort((p, q) => p.x - q.x); let v = -f.L / 2; for (const o of l) { const a = Math.max(v, o.x - o.w / 2), b = Math.min(f.L / 2, o.x + o.w / 2); if (a - v > 0.05) dim(S, at(v), at(a), it(a - v), { s: 5.2 }); dim(S, at(a), at(b), it(o.w), { s: 5.2, low: it(o.z.h) }); v = b; } if (f.L / 2 - v > 0.05) dim(S, at(v), at(f.L / 2), it(f.L / 2 - v), { s: 5.2 }); }
  const busy = (r, k) => (inner.has(r.id + '|' + k) ? 3 : 0) + P.ops.reduce((n, o) => { if (o.room === r.id && o.wall === k) return n + (o.kind === 'window' ? 1 : 2); const b = beyond(P, o); return b && b.room === r && b.wall === k ? n + 2 : n; }, 0);
  for (const r of P.rooms) { const F = frames(r), rect = F.length === 4 && F.every(fit), on = rect ? [[0, 2], [1, 3]].map(p => busy(r, p[1]) < busy(r, p[0]) ? p[1] : p[0]) : F.map((f, k) => k).filter(k => F[k].L > 0.25); for (const k of on) { const f = F[k], chain = inner.has(r.id + '|' + k), z = (chain ? 8.4 : glass.some(g => g.s.r === r && g.s.f.i === k && g.z.y > 0.01) ? 5 : r.use === 'balcone' ? 4.4 : 2.4) / D.u; if (z > Math.min(...F.filter((q, i) => i !== k).map(q => q.L)) * 0.45 && chain) continue; dim(S, D.at(toWorld(f, -f.L / 2, z)), D.at(toWorld(f, f.L / 2, z)), it(f.L), { s: 6 }); } }
}
/** nome, superficie e altezza al centro della stanza */
export function label(S, p, name, r, h, big) { const t = it(area(r.poly), 1) + ' m²', s = big ? 7.6 : 6, w = Math.max(S.width(name, { s, b: 1 }), S.width(t, { s: 6 }), S.width(h, { s: 5.6 })) + 2; S.d.setFillColor('#ffffff'); S.d.setGState(new S.d.GState({ opacity: 0.88 })); S.d.rect((p[0] - w / 2) * S.k, (p[1] - 5) * S.k, w * S.k, 9.2 * S.k, 'F'); S.d.setGState(new S.d.GState({ opacity: 1 })); S.text(name, p[0], p[1] - 2.2, { s, b: 1, a: 'center' }); S.text(t, p[0], p[1] + 0.8, { s: 6, a: 'center' }); if (h) S.text(h, p[0], p[1] + 3.4, { s: 5.6, c: DIM, a: 'center' }); }
