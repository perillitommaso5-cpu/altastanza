// La casa vista da fuori: muri, finestre, balconi e tetto ricavati dalle piante di tutti i piani.
// Le coordinate sono quelle del piano terra; gli altri piani si allineano con la scala, oppure con il centro.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { Kit } from './furniture.js';
import { mat, paint, fbm, tex, memo } from './textures.js';
import { frames, toWorld, bbox, inside, offset, area } from './geom.js';
import { open, mass, spot, beyond, facing } from './home.js';
import { wallT, headOf } from './porte.js';
import { glazing } from './layout.js';
import * as PL from './piani.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, SLAB = 0.3;
export const BASE = 0.16; // quanto il pavimento del piano terra sta sopra il prato

/* ---------- piani ---------- */
/** i piani fuori terra, dal basso: { id, name, P (pianta), H (altezza con il solaio), y (quota del pavimento), out (contorni esterni) } */
export function floors(S) {
  const L = PL.each(S, l => ({ P: open(S), R: S.rooms, h: Math.max(2.2, ...Object.values(S.rooms).map(r => r.h || 2.7)), n: l ? l.n : 0 })).map(l => ({ id: l.id, name: l.name, ...l.v })).filter(l => l.n >= 0 && l.P.rooms.some(r => r.use !== 'balcone')); let y = BASE, prev = null;
  for (const l of L) {
    if (prev) { const s = (l.P.pil || []).find(q => q.of && (prev.P.pil || []).some(p => p.id === q.of)), d = s && prev.P.pil.find(p => p.id === s.of), A = box(prev.P), B = box(l.P), cx = A.x0 + A.w / 2 - B.x0 - B.w / 2, cz = A.z0 + A.d / 2 - B.z0 - B.d / 2, [dx, dz] = d ? [d.x - s.x, d.z - s.z] : Math.abs(cx) + Math.abs(cz) > Math.min(A.w, A.d) * 0.45 ? [cx, cz] : [0, 0]; if (dx || dz) { for (const r of l.P.rooms) r.poly = r.poly.map(([x, z]) => [x + dx, z + dz]); for (const q of l.P.pil) { q.x += dx; q.z += dz; } } }
    l.te = wallT(l.P); l.out = mass(l.P, l.te).map(m => m.out).sort((a, b) => area(b) - area(a)); l.y = y; l.H = l.h + SLAB; y += l.H; prev = l;
  }
  return L;
}
const box = P => bbox(P.rooms.filter(r => r.use !== 'balcone').flatMap(r => r.poly));

/** le aperture che danno fuori, nel piano della facciata: { x, z, nx, nz, w, y0, y1, kind, entry } */
export function holes(l) {
  const P = l.P, out = []; for (const o of P.ops) {
    const s = spot(P, o); if (!s || o.open) continue; const b = beyond(P, o), mine = s.r.use === 'balcone'; if (b && b.room.use !== 'balcone' && !mine) continue; if (mine && !b) continue; const g = mine ? 1 : -1, win = o.kind === 'window', R = l.R[o.room], q = win && glazing({ ...R, ops: R.ops }, o), y0 = win ? q.y0 : 0, y1 = win ? Math.min(l.h - 0.1, q.y0 + q.h) : Math.min(l.h - 0.1, headOf(o, l.h));
    out.push({ use: mine ? b.room.use : s.r.use, x: s.X, z: s.Z, nx: s.f.s * g, nz: s.f.c * g, w: s.w, y0, y1, kind: win ? 'win' : o.glass ? 'glass' : 'door', op: o });
  } return out;
}

/* ---------- materiali di fuori ---------- */
const S3 = o => new THREE.MeshStandardMaterial(o), hexOf = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
/** coperture: coppi, tegole piane, lamiera, ghiaia, verde; la mappa ripete ogni pochi decimetri */
export const COPPI = [['coppi', 'Coppi', '#b0654a'], ['tegole', 'Tegole piane', '#5b5552'], ['ardesia', 'Ardesia', '#4c5359'], ['lamiera', 'Lamiera aggraffata', '#6e7274'], ['scandole', 'Scandole di legno', '#8d6c4c']];
export const COLTETTO = { coppi: ['#b0654a', '#c07a58', '#9a4f3a', '#a87a5c'], tegole: ['#5b5552', '#8a4b38', '#3f3f42', '#7d7468'], ardesia: ['#4c5359', '#3a4046', '#686b6c'], lamiera: ['#6e7274', '#2f3336', '#8c4a36', '#7f9a8c'], scandole: ['#8d6c4c', '#a89884', '#5f4a38'] };
export function cover(k, c) {
  return memo('tetto' + k + c, () => {
    const [r, g, b] = hexOf(c), n = 256; let size = [0.8, 0.8], bump = 6; const put = (f, h) => [paint(n, n, (x, y) => { const v = f(x, y); return [r * v, g * v, b * v]; }), paint(n, n, (x, y) => h(x, y) * 255)]; let M;
    if (k === 'coppi') { size = [0.88, 0.8]; const R = (x, y) => { const u = x * 4 % 1, w = y * 2 % 1; return [Math.sin(u * PI), w, Math.floor(x * 4), Math.floor(y * 2)]; }; M = put((x, y) => { const [a, w, i, j] = R(x, y); return (0.42 + 0.62 * a) * (0.8 + 0.28 * fbm(i * 3.7 + 0.5, j * 5.1 + 0.5, 64, 64, 1)) * (w < 0.07 ? 0.5 : 1) * (0.88 + 0.24 * fbm(x * 12, y * 12, 12, 12)); }, (x, y) => { const [a, w] = R(x, y); return a * 0.75 + (1 - w) * 0.25; }); bump = 10; }
    else if (k === 'lamiera') { size = [1, 1]; const e = x => { const u = x * 2 % 1; return u < 0.035 ? 1 : u < 0.06 ? 0.4 : 0; }; M = put((x, y) => (e(x) > 0.5 ? 1.18 : e(x) ? 0.7 : 0.96) + 0.06 * fbm(x * 3, y * 8, 3, 8), x => e(x)); bump = 5; }
    else { const cols = k === 'tegole' ? 3 : 4, rows = k === 'tegole' ? 3 : 5; size = [0.9, 0.96]; const R = (x, y) => { const j = Math.floor(y * rows), u = (x * cols + (j % 2) * 0.5) % 1; return [u, y * rows % 1, Math.floor((x * cols + (j % 2) * 0.5) % cols), j]; }; M = put((x, y) => { const [u, w, i, j] = R(x, y); return (u < 0.03 || w < 0.05 ? 0.5 : 1) * (0.74 + 0.5 * fbm(i * 3.3 + 0.5, j * 7.7 + 0.5, 64, 64, 1)) * (0.86 + 0.28 * fbm(x * (k === 'scandole' ? 40 : 10), y * (k === 'scandole' ? 4 : 10), k === 'scandole' ? 40 : 10, k === 'scandole' ? 4 : 10)); }, (x, y) => { const [u, w] = R(x, y); return u < 0.03 ? 0 : 1 - w * 0.8; }); bump = 6; }
    const map = tex(M[0], size, true), bm = tex(M[1], size); return S3({ map, bumpMap: bm, bumpScale: bump, roughness: k === 'lamiera' ? 0.42 : 0.92, metalness: k === 'lamiera' ? 0.55 : 0 });
  });
}
const slats = c => memo('persiana' + c, () => { const [r, g, b] = hexOf(c), f = y => { const u = y * 8 % 1; return u < 0.12 ? 0.45 : 0.78 + u * 0.36; }; return S3({ map: tex(paint(8, 256, (x, y) => { const v = f(y); return [r * v, g * v, b * v]; }), [0.4, 0.44], true), roughness: 0.6 }); });
/** gres da esterno in lastre da 60, con la fuga */
export const gres = c => memo('gres' + c, () => { const [r, g, b] = hexOf(c), f = (x, y) => { const u = x * 2 % 1, w = y * 2 % 1; return u < 0.012 || w < 0.012; }; return S3({ map: tex(paint(512, 512, (x, y) => { const v = (f(x, y) ? 0.68 : 0.93 + 0.1 * fbm(Math.floor(x * 2) * 3.3 + 0.5, Math.floor(y * 2) * 5.7 + 0.5, 64, 64, 1)) * (0.95 + 0.1 * fbm(x * 40, y * 40, 40, 40)); return [r * v, g * v, b * v]; }), [1.2, 1.2], true), roughness: 0.72 }); });
/** facciate pronte: nome, materiale */
export const FACCIATE = [['Intonaco bianco', ['plaster', '#f1ece2']], ['Sabbia', ['plaster', '#e2d0b0']], ['Ocra', ['plaster', '#d9ab6a']], ['Terracotta chiara', ['plaster', '#cf9476']], ['Salvia', ['plaster', '#b9bfa6']], ['Grigio perla', ['plaster', '#c9c7c2']], ['Antracite', ['plaster', '#4b4d4f']], ['Pietra', ['stone', '#b9ab94']], ['Pietra grigia', ['stone', '#98989a']], ['Mattoni', ['brick', '#a8634a']], ['Cemento', ['concrete', '#b4b2ad']], ['Doghe di legno', ['wood', '#a77b52']]];

/* ---------- tetto ---------- */
/** i rettangoli piu' grandi contenuti in un contorno ad angoli retti: il tetto e' l'unione dei loro tetti */
export function covers(ring) {
  const u = a => [...new Set(a.map(v => Math.round(v * 100) / 100))].sort((p, q) => p - q).filter((v, i, l) => !i || v - l[i - 1] > 0.12), X = u(ring.map(p => p[0])), Z = u(ring.map(p => p[1])), nx = X.length - 1, nz = Z.length - 1, full = (i, j) => inside(ring, (X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2), G = Array.from({ length: nx }, (_, i) => Array.from({ length: nz }, (_, j) => full(i, j))), R = [];
  for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) for (let b = a; b < nx; b++) for (let d = c; d < nz; d++) { let ok = true; for (let i = a; i <= b && ok; i++) for (let j = c; j <= d && ok; j++) ok = G[i][j]; if (ok) R.push({ x0: X[a], x1: X[b + 1], z0: Z[c], z1: Z[d + 1], a, b, c, d }); }
  const S = q => (q.x1 - q.x0) * (q.z1 - q.z0), big = R.filter(q => !R.some(o => o !== q && o.a <= q.a && o.b >= q.b && o.c <= q.c && o.d >= q.d)).sort((p, q) => S(q) - S(p)), tot = Math.abs(area(ring)), B = bbox(ring); if (tot > B.w * B.d * 0.84) return [{ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1 }]; const out = [], done = new Set(); let cov = 0;
  for (const q of big) { let add = 0; for (let i = q.a; i <= q.b; i++) for (let j = q.c; j <= q.d; j++) if (!done.has(i + ',' + j)) add += (X[i + 1] - X[i]) * (Z[j + 1] - Z[j]); if (add < tot * 0.05) continue; for (let i = q.a; i <= q.b; i++) for (let j = q.c; j <= q.d; j++) done.add(i + ',' + j); cov += add; out.push(q); if (cov > tot * 0.985) break; }
  return cov > tot * 0.85 ? out : null;
}
/** triangoli con la texture stesa in metri lungo la falda */
function face(g, pts, up) { // pts in senso qualsiasi, up: direzione di salita in pianta
  const n = V().subVectors(pts[1], pts[0]).cross(V().subVectors(pts[2], pts[0])).normalize(); if (n.y < 0) { pts = [...pts].reverse(); n.negate(); } const s = V(...up), t = s.clone().addScaledVector(n, -s.dot(n)).normalize(), r = V().crossVectors(t, n); for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) { g.p.push(p.x, p.y, p.z); g.n.push(n.x, n.y, n.z); g.u.push(p.dot(r), p.dot(t)); }
}
const mesh = (g, m, cast = true) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); const o = new THREE.Mesh(b, m); o.castShadow = cast; o.receiveShadow = true; return o; };
const flatPoly = (ring, y, t, m, G, holesIn = []) => { const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))); for (const h of holesIn) sh.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z)))); const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.rotateX(-PI / 2); const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; G.add(o); return o; };
const grow = (ring, t) => t ? offset({ poly: ring }, t) : ring;
/** quota delle falde sopra un punto, senza lo spessore */
function roofs(ring, F, y, G, wall) {
  const t = F.t || 'padiglione', g = F.g ?? 0.6, s = Math.tan((F.p ?? 22) * PI / 180), C = ring.every((a, i) => { const b = ring[(i + 1) % ring.length]; return Math.min(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) < 0.03; }) && covers(ring), m = cover(F.k || 'coppi', F.c || COLTETTO[F.k || 'coppi'][0]), edge = mat(['matte', F.e || '#e9e2d4']);
  if (t === 'piana' || !C) { flatPoly(grow(ring, g * 0.6), y, 0.22, edge, G); const top = F.v ? mat(['matte', '#7e8f5a']) : mat(['matte', '#c4bfb4']); flatPoly(grow(ring, Math.max(0, g * 0.6 - 0.12)), y + 0.2, 0.05, top, G); if (!F.g || g < 0.15) { const o = grow(ring, 0.02), q = grow(ring, -0.24); flatPoly(o, y + 0.2, 0.34, mat(wall), G, [[...q].reverse()]); } return y + 0.3; }
  flatPoly(ring, y - 0.02, 0.02, edge, G);
  const T = { p: [], n: [], u: [] }, B = { p: [], n: [], u: [] }, W = { p: [], n: [], u: [] }, th = 0.13; let top = y;
  const slab = (pts, up) => { face(T, pts.map(p => p.clone().setY(p.y + th)), up); face(B, pts, up); }, rim = (a, b) => { const q = [a, b, b.clone().setY(b.y + th), a.clone().setY(a.y + th)], n = V().subVectors(b, a).cross(V(0, 1, 0)).normalize(); for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) for (const p of [q[i], q[j], q[k]]) { B.p.push(p.x, p.y, p.z); B.n.push(n.x, n.y, n.z); B.u.push(0, 0); } };
  const tri = pts => { const n = V().subVectors(pts[1], pts[0]).cross(V().subVectors(pts[2], pts[0])).normalize(), r = V(0, 1, 0).cross(n); for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) { W.p.push(p.x, p.y, p.z); W.n.push(n.x, n.y, n.z); W.u.push(p.dot(r), p.y); } };
  if (t === 'falda') { const b = bbox(ring), long = b.w >= b.d, at = F.r ? (x, z) => y + s * (long ? b.z1 - z : b.x1 - x) : (x, z) => y + s * (long ? z - b.z0 : x - b.x0), up = long ? [0, 0, F.r ? -1 : 1] : [F.r ? -1 : 1, 0, 0]; for (const q of C) { const P = [[q.x0 - g, q.z0 - g], [q.x1 + g, q.z0 - g], [q.x1 + g, q.z1 + g], [q.x0 - g, q.z1 + g]].map(([x, z]) => V(x, at(x, z), z)); slab(P, up); P.forEach((p, i) => rim(P[(i + 1) % 4], p)); top = Math.max(top, ...P.map(p => p.y)); } ring.forEach((a, i) => { const b2 = ring[(i + 1) % ring.length], y0 = at(...a), y1 = at(...b2); if (y0 - y < 0.02 && y1 - y < 0.02) return; const A = V(a[0], y, a[1]), Bq = V(b2[0], y, b2[1]); tri([Bq, A, V(a[0], y0, a[1]), V(b2[0], y1, b2[1])]); }); }
  else for (const q of C) {
    const w = q.x1 - q.x0, d = q.z1 - q.z0, X = w >= d, h = Math.min(w, d) / 2, ry = y + s * h, ey = y - s * g, hip = t === 'padiglione', xm = (q.x0 + q.x1) / 2, zm = (q.z0 + q.z1) / 2; top = Math.max(top, ry); const P = (a, c, yy) => X ? V(q.x0 + a, yy, zm + c) : V(xm + c, yy, q.z0 + a), L = X ? w : d, a0 = -g, a1 = L + g, r0 = hip ? h : -g, r1 = hip ? L - h : L + g, up = (a, c) => X ? [a, 0, c] : [c, 0, a];
    for (const e of [1, -1]) slab([P(a0, e * (h + g), ey), P(a1, e * (h + g), ey), P(r1, 0, ry), P(r0, 0, ry)], up(0, -e)); if (hip) { slab([P(a0, -h - g, ey), P(a0, h + g, ey), P(r0, 0, ry)], up(1, 0)); slab([P(a1, -h - g, ey), P(a1, h + g, ey), P(r1, 0, ry)], up(-1, 0)); }
    const E = [P(a0, -h - g, ey), P(a1, -h - g, ey), P(a1, h + g, ey), P(a0, h + g, ey)], f = X ? 1 : -1, R = (a, b) => f > 0 ? rim(b, a) : rim(a, b); R(E[0], E[1]); R(E[2], E[3]); if (hip) { R(E[1], E[2]); R(E[3], E[0]); } else { R(E[1], P(a1, 0, ry)); R(P(a1, 0, ry), E[2]); R(E[3], P(a0, 0, ry)); R(P(a0, 0, ry), E[0]); for (const [a, e] of [[0, 1], [L, -1]]) { const p = [P(a, -h, y), P(a, h, y), P(a, 0, ry)]; tri(e * f > 0 ? p : [p[1], p[0], p[2]]); } }
    // colmo e displuvi
    const c = new Kit(), cap = (a, b) => { const v = V().subVectors(b, a), l = v.length(); if (l < 0.2) return; const o = new THREE.CylinderGeometry(0.1, 0.1, l, 10, 1, false, 0, PI * 2); o.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize())); const p = a.clone().add(b).multiplyScalar(0.5); c.add(o, m, p.x, p.y + th + 0.01, p.z); }; cap(P(r0, 0, ry), P(r1, 0, ry)); if (hip) for (const [a, r] of [[a0, r0], [a1, r1]]) for (const e of [1, -1]) cap(P(a, e * (h + g), ey), P(r, 0, ry)); if (F.k !== 'lamiera') G.add(c.done());
  }
  G.add(mesh(T, m)); const under = mesh(B, edge); under.material = edge.clone(); under.material.side = 2; G.add(under); if (W.p.length) G.add(mesh(W, mat(wall)));
  return top;
}

/* ---------- casa ---------- */
export const PERSIANE = [['', 'Nessuna'], ['persiane', 'Persiane'], ['scuri', 'Scuri'], ['tapparelle', 'Tapparelle']];
/** F: aspetto scelto { tetto, fac, zoc, inf, scu, scc, port, rin }. Torna { G, foot, top, doors, box, glow } */
export function shell(S, F, L = floors(S)) {
  const G = new THREE.Group(), fac = F.fac || FACCIATE[0][1], frame = mat(['matte', F.inf || '#f4f1ea']), stone = mat(['matte', '#d9d2c4']), dark = S3({ color: '#4d5c66', roughness: 0.05, metalness: 0.6, envMapIntensity: 1.5 }), wall = { p: [], n: [], u: [] }, base = { p: [], n: [], u: [] }, plinth = mat(F.zoc || ['stone', '#a99f8f']), k = new Kit(), panes = [], doors = []; let top = 0;
  const jamb = mat(fac[0] === 'plaster' ? ['matte', fac[1]] : ['matte', '#e6dfd2']), quad = (g, m4, pts, n) => { const N = V(...n).transformDirection(m4); for (const i of [0, 1, 2, 0, 2, 3]) { const p = V(...pts[i]), q = p.clone().applyMatrix4(m4); g.p.push(q.x, q.y, q.z); g.n.push(N.x, N.y, N.z); g.u.push(p.x, p.y); } }, rev = { p: [], n: [], u: [] };
  L.forEach((l, li) => {
    const hs = holes(l), y0 = li ? l.y : 0, lift = l.y - y0, H = l.H + lift; for (const ring of l.out) ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.02) return; const n = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len], u = [(a[0] - b[0]) / len, (a[1] - b[1]) / len], m4 = new THREE.Matrix4().makeBasis(V(u[0], 0, u[1]), V(0, 1, 0), V(n[0], 0, n[1])).setPosition(b[0], y0, b[1]);
      const O = []; for (const h of hs) { if (h.done || h.nx * n[0] + h.nz * n[1] < 0.98) continue; const dx = h.x - b[0], dz = h.z - b[1], far = -(dx * n[0] + dz * n[1]), c = dx * u[0] + dz * u[1]; if (far < -0.05 || far > 0.75 || c - h.w / 2 < 0.02 || c + h.w / 2 > len - 0.02) continue; h.done = 1; O.push({ ...h, c, a: c - h.w / 2, b: c + h.w / 2, lo: h.y0 + lift, hi: h.y1 + lift }); } O.sort((p, q) => p.a - q.a);
      const sh = new THREE.Shape([[0, 0], [len, 0], [len, H], [0, H]].map(p => new THREE.Vector2(...p))); for (const o of O) sh.holes.push(new THREE.Path([[o.a, o.lo], [o.a, o.hi], [o.b, o.hi], [o.b, o.lo]].map(p => new THREE.Vector2(...p)))); let g = new THREE.ShapeGeometry(sh).toNonIndexed(); const P = g.attributes.position; for (let j = 0; j < P.count; j++) { const p = V().fromBufferAttribute(P, j); wall.u.push(p.x, p.y + y0); p.applyMatrix4(m4); wall.p.push(p.x, p.y, p.z); wall.n.push(n[0], 0, n[1]); } g.dispose();
      const ry = Math.atan2(n[0], n[1]), put = (w, h, d, m, x, y, z, r = 0.004) => { const p = V(x, y, z).applyMatrix4(m4); k.box(w, h, d, m, p.x, p.y, p.z, r, ry); }, D = 0.17;
      if (!li && F.zoc !== 0) { let s = 0; for (const o of [...O.filter(o => o.lo < 0.5), { a: len, b: len }]) { if (o.a - s > 0.05) put(o.a - s, 0.5, 0.035, plinth, (s + o.a) / 2, 0, 0.012, 0.002); s = o.b; } }
      O.forEach((o, oi) => {
        const { lo, hi, c } = o, w = o.w, h = hi - lo; quad(rev, m4, [[o.a, lo, 0], [o.a, lo, -D], [o.a, hi, -D], [o.a, hi, 0]], [1, 0, 0]); quad(rev, m4, [[o.b, lo, -D], [o.b, lo, 0], [o.b, hi, 0], [o.b, hi, -D]], [-1, 0, 0]); quad(rev, m4, [[o.a, hi, -D], [o.b, hi, -D], [o.b, hi, 0], [o.a, hi, 0]], [0, -1, 0]); quad(rev, m4, [[o.a, lo, 0], [o.b, lo, 0], [o.b, lo, -D], [o.a, lo, -D]], [0, 1, 0]);
        if (o.kind === 'door') { const col = mat(F.port || ['wood', '#6f4a30']); put(w, h, 0.06, col, c, lo, -D + 0.02, 0.006); for (const y of [0.18, 0.5, 0.8]) put(w - 0.3, 0.02, 0.012, frame, c, lo + h * y, -D + 0.055); put(0.03, 0.3, 0.05, mat(['brass', '#c7a35c']), o.b - 0.12, lo + 0.95, -D + 0.08); const p = V(c, lo - 0, 0).applyMatrix4(m4); doors.push({ x: p.x, y: p.y, z: p.z, nx: n[0], nz: n[1], w, floor: li, ry, up: lift + hi }); }
        else {
          const q = new THREE.PlaneGeometry(w, h), p = V(c, lo + h / 2, -D + 0.02).applyMatrix4(m4); q.rotateY(ry); q.translate(p.x, p.y, p.z); panes.push(q.toNonIndexed()); const f = 0.055, nL = Math.max(1, Math.round(w / 0.75)); for (const y of [lo, hi - f]) put(w, f, 0.06, frame, c, y, -D + 0.04); for (let j = 0; j <= nL; j++) put(j % nL ? 0.075 : f, h, 0.06, frame, Math.min(o.b - f / 2, Math.max(o.a + f / 2, o.a + j * w / nL)), lo, -D + 0.04);
          if (o.kind === 'win') put(w + 0.16, 0.04, 0.24, stone, c, lo - 0.04, -0.07, 0.006); const sc = F.scu, half = w / 2, L0 = oi ? O[oi - 1].b : 0, R0 = oi + 1 < O.length ? O[oi + 1].a : len;
          if (sc === 'tapparelle') put(w - 0.02, Math.min(0.32, h * 0.2), 0.03, mat(['matte', F.scc || '#d8d2c6']), c, hi - Math.min(0.32, h * 0.2), -0.06); else if (sc && w < 2.1 && o.a - L0 > half * (oi ? 1.9 : 1) && R0 - o.b > half * (oi + 1 < O.length ? 1.9 : 1)) { const m = sc === 'persiane' ? slats(F.scc || '#5c6f5a') : mat(['wood', F.scc || '#6b4c35']); for (const e of [-1, 1]) { const x = e < 0 ? o.a - half / 2 - 0.01 : o.b + half / 2 + 0.01; put(half, h, 0.035, m, x, lo, 0.024, 0.003); if (sc === 'persiane') { const fm = mat(['matte', F.scc || '#5c6f5a']); for (const y of [lo, lo + h / 2, hi - 0.06]) put(half, 0.06, 0.045, fm, x, y, 0.026); for (const a2 of [-1, 1]) put(0.05, h, 0.045, fm, x + a2 * (half / 2 - 0.025), lo, 0.026); } else for (const y of [0.18, 0.78]) put(half, 0.09, 0.05, m, x, lo + h * y, 0.03); } }
        }
      });
    });
    // sotto uno sbalzo e sopra una parte bassa
    const up = L[li + 1]; if (up) for (const r of l.out) { flatPoly(grow(r, 0.05), l.y + l.H - 0.16, 0.16, stone, G); } if (li) for (const r of l.out) flatPoly(r, l.y - 0.02, 0.02, jamb, G);
    // porte di casa: gradino e pensilina
    // balconi e terrazze
    for (const r of l.P.rooms) { if (r.use !== 'balcone') continue; const ring = area(r.poly) > 0 ? r.poly : [...r.poly].reverse(), pave = F.ter ? mat(F.ter) : gres('#d8cbb8'); if (li) { flatPoly(grow(ring, 0.06), l.y - 0.22, 0.2, stone, G); flatPoly(ring, l.y - 0.02, 0.025, pave, G); } else flatPoly(grow(ring, 0.06), 0, l.y + 0.005, pave, G); const R = { ...r, poly: r.poly }; frames(R).forEach((f, i) => { const near = facing(l.P, R, i); let seg = [[-f.L / 2, f.L / 2]]; for (const q of near) seg = seg.flatMap(([a, b]) => [[a, Math.min(b, q.a)], [Math.max(a, q.b), b]].filter(([a, b]) => b - a > 0.12)); for (const [a, b] of seg) { const [x0, z0] = toWorld(f, a, 0.03), [x1, z1] = toWorld(f, b, 0.03); r.ver ? glazed(k, x0, z0, x1, z1, l.y, l.h, frame, panes) : li && rail(k, x0, z0, x1, z1, l.y, F.rin || 'ferro', frame, panes); } }); if (r.ver) flatPoly(grow(ring, 0.12), l.y + l.h, 0.12, frame, G); }
  });
  const last = L[L.length - 1]; if (last) for (const r of last.out) top = Math.max(top, roofs(r, F.tetto || {}, last.y + last.H, G, fac));
  // porta di casa: gradino e pensilina
  for (const d of doors.filter(d => !d.floor)) { const X = [d.nz, -d.nx]; k.box(d.w + 0.7, BASE, 0.9, stone, d.x + d.nx * 0.45, 0, d.z + d.nz * 0.45, 0.01, d.ry); if (F.pen !== 0) { const y = Math.min(L[0].y + L[0].h, d.up + 0.22); k.box(d.w + 0.9, 0.09, 0.95, mat(['matte', '#5a5550']), d.x + d.nx * 0.48, y, d.z + d.nz * 0.48, 0.01, d.ry); } for (const e of [-1, 1]) { const c = e * (d.w / 2 + 0.28); k.box(0.09, 0.2, 0.09, mat(['glow', '#ffd6a0']), d.x + X[0] * c + d.nx * 0.07, 1.95 + BASE, d.z + X[1] * c + d.nz * 0.07, 0.01, d.ry); } }
  // comignolo
  if (F.cam !== 0 && last && (F.tetto || {}).t !== 'piana') { const b = bbox(last.out[0]), x = b.x0 + b.w * 0.3, z = b.z0 + b.d * 0.36; k.box(0.55, top - last.y - last.H + 0.75, 0.55, mat(fac), x, last.y + last.H, z, 0.01); k.box(0.72, 0.08, 0.72, stone, x, top + 0.75, z, 0.01); }
  const body = mesh(wall, mat(fac)), reveals = mesh(rev, jamb); G.add(body, reveals, k.done()); if (panes.length) { const o = new THREE.Mesh(mergeGeometries(panes), dark); o.name = 'vetri'; G.add(o); }
  const all = L.flatMap(l => l.out.flat()); return { G, L, doors, top: top || 3, panes: dark, box: all.length ? bbox(all) : { x0: -5, x1: 5, z0: -4, z1: 4, w: 10, d: 8 }, rings: L.length ? [...L[0].out, ...L[0].P.rooms.filter(r => r.use === 'balcone').map(r => r.poly)] : [] };
}
export function rail(k, x0, z0, x1, z1, y, kind, frame, panes) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), m = mat(['metal', '#26282a']), at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], put = (w, h, d, q, t, yy) => { const [x, z] = at(t); k.box(w, h, d, q, x, y + yy, z, 0.003, ry); };
  if (kind === 'muretto') { put(L, 0.95, 0.14, mat(['plaster', '#e9e0d0']), 0.5, 0); put(L + 0.05, 0.05, 0.2, mat(['matte', '#d9d2c4']), 0.5, 0.95); return; } put(L, 0.04, 0.05, m, 0.5, 1.02); const n = Math.max(1, Math.round(L / 1.4)); for (let i = 0; i <= n; i++) put(0.04, 1.02, 0.04, m, i / n, 0); if (kind === 'vetro') { const g = mat(['glass', '#dfeaea']); for (let i = 0; i < n; i++) put(L / n - 0.08, 0.86, 0.012, g, (i + 0.5) / n, 0.08); } else { put(L, 0.025, 0.03, m, 0.5, 0.1); const c = Math.max(2, Math.round(L / 0.12)); for (let i = 1; i < c; i++) put(0.014, 0.92, 0.014, m, i / c, 0.1); } void frame; void panes;
}
function glazed(k, x0, z0, x1, z1, y, h, frame, panes) { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(L / 0.95)); for (let i = 0; i <= n; i++) k.box(0.06, h, 0.07, frame, x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n, 0.003, ry); for (const yy of [0, 2.1, h - 0.08]) k.box(L, 0.07, 0.07, frame, (x0 + x1) / 2, y + yy, (z0 + z1) / 2, 0.003, ry); const g = new THREE.PlaneGeometry(L, h); g.rotateY(ry); g.translate((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2); const b = g.clone().rotateY(0); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), 0, -N.getZ(i)); panes.push(b.toNonIndexed(), g.toNonIndexed()); }
