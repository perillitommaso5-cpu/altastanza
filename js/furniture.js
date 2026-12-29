// Arredi parametrici: ogni pezzo e' costruito sulle misure reali indicate dalla disposizione.
// Origine al centro a terra, fronte verso +z.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { EXTRA, EXTRA_NAMES, EXTRA_SLOT } from './furniture-rooms.js';
import { mat, rugTexture, artTexture } from './textures.js';
import { pile } from './veri.js';
import { cushion, piping, top as crest } from './cuscini.js';
import { pachira } from './arredi.js';
import { FORM, HIDE } from './custom.js';
import { EXTRAS, EXTRAS_NAMES, ON_TOP, plate, outline } from './extras.js';
import { APPLIANCES, WHITE, special } from './elettro.js';
import { AIR, heaterName, heaterOf } from './clima.js';
import * as MORE from './forms.js';
import { PLAFONI } from './lights.js';

const PI = Math.PI, H = PI / 2, sgn = Math.sign;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- forme base ---------- */
/** Parallelepipedo raccordato; puff gonfia le facce, tuft le impuntura. */
export function soft(w, h, d, r = 0.05, puff = 0, tuft) {
  const half = [w / 2, h / 2, d / 2]; r = Math.min(r, ...half.map(v => v * 0.999));
  const P = Array.isArray(puff) ? puff : [puff * 0.5, puff, puff * 0.5], k = r > 0.03 ? 4 : 2, m = tuft ? 30 : puff ? 6 : 1, n = 2 * k + m;
  const axis = half.map(H0 => { const a = [], L = H0 - r; for (let i = 0; i <= n; i++) { if (i <= k) a.push(-L - r * Math.tan((1 - i / k) * PI / 4)); else if (i >= n - k) a.push(L + r * Math.tan((1 - (n - i) / k) * PI / 4)); else a.push(-L + 2 * L * (i - k) / m); } return a; });
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv, any = puff || tuft;
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)].map((v, a) => axis[a][Math.round((v + 0.5) * n)]);
    const q = c.map((v, a) => Math.max(-half[a] + r, Math.min(half[a] - r, v))), e = c.map((v, a) => v - q[a]), l = Math.hypot(...e) || 1;
    const o = q.map((v, a) => v + e[a] / l * r), N = [Math.abs(nn.getX(i)), Math.abs(nn.getY(i)), Math.abs(nn.getZ(i))];
    if (N[0] > 0.5) uv.setXY(i, o[2], o[1]); else if (N[1] > 0.5) uv.setXY(i, o[0], o[2]); else uv.setXY(i, o[0], o[1]);
    if (any) {
      const s = o.map((v, a) => v / half[a]), b = [0, 1, 2].map(a => { const [x, y] = [0, 1, 2].filter(z => z !== a).map(z => 1 - s[z] * s[z]); return Math.max(0, x * y); });
      for (let a = 0; a < 3; a++) o[a] += s[a] * P[a] * Math.pow(b[a], 0.6);
      if (tuft && s[2] > 0) { const [tx, ty, t] = tuft, X = o[0] / tx, Y = o[1] / ty; o[2] += s[2] * t * (Math.sqrt(Math.abs(Math.sin((X + Y) * PI) * Math.sin((X - Y) * PI))) - 0.6) * Math.min(1, b[2] * 4); }
      nn.setXYZ(i, 0, 0, 0);
    } else nn.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
    p.setXYZ(i, ...o);
  }
  if (any) smooth(g);
  return g;
}
function smooth(g) {
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, M = new Map(), id = new Int32Array(p.count), acc = [];
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 5e3) + ',' + Math.round(p.getY(i) * 5e3) + ',' + Math.round(p.getZ(i) * 5e3); if (!M.has(k)) { M.set(k, acc.length); acc.push(V(0, 0, 0)); } id[i] = M.get(k); }
  const a = V(), b = V(), c = V();
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]).sub(a); c.fromBufferAttribute(p, ix[i + 2]).sub(a); b.cross(c); for (let j = 0; j < 3; j++) acc[id[ix[i + j]]].add(b); }
  acc.forEach(v => v.normalize()); for (let i = 0; i < p.count; i++) { const v = acc[id[i]]; n.setXYZ(i, v.x, v.y, v.z); }
}
const cylUV = (g, r, h) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2 * PI * r, u.getY(i) * h); return g; };
export const cyl = (rt, rb, h, s = 28) => cylUV(new THREE.CylinderGeometry(rt, rb, h, s), Math.max(rt, rb), h);
/** Disco con spigolo smussato, y=0 alla base */
export function disc(r, h, b = 0.008, s = 56) { b = Math.min(b, h / 2); const g = new THREE.LatheGeometry([[0, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b], [r, h - b], [r - b * 0.3, h - b * 0.3], [r - b, h], [0, h]].map(p => new THREE.Vector2(...p)), s); g.computeVertexNormals(); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) + p.getY(i), p.getZ(i)); return g.toNonIndexed ? flat(g) : g; }
// normali nette per i pezzi torniti con piani larghi
function flat(g) { const q = g.toNonIndexed(), p = q.attributes.position, n = q.attributes.normal, a = V(), b = V(), c = V(); for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c).normalize(); if (Math.abs(b.y) > 0.9) for (let j = 0; j < 3; j++) n.setXYZ(i + j, 0, sgn(b.y), 0); else for (let j = 0; j < 3; j++) { const x = p.getX(i + j), z = p.getZ(i + j), l = Math.hypot(x, z) || 1, h = Math.hypot(b.x, b.z); n.setXYZ(i + j, x / l * h, b.y, z / l * h); } } return q; }
export const lathe = (pts, s = 32) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), s); return cylUV(g, 0.15, 0.5); };
export const tube = (pts, r, closed = false, seg) => cylUV(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), closed, 'catmullrom', 0.5), seg || pts.length * 8, r, 10, closed), r, 1);
export const bar = (a, b, r, r2 = r) => { a = V(...a); b = V(...b); const d = b.clone().sub(a), l = d.length(), g = cyl(r2, r, l, 14); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); const c = a.add(b).multiplyScalar(0.5); g.translate(c.x, c.y, c.z); return g; };
export const ball = (r, s = 24) => cylUV(new THREE.SphereGeometry(r, s, s * 0.7 | 0), r, r * 3);
export const torus = (R, r, arc = 2 * PI) => new THREE.TorusGeometry(R, r, 12, 72, arc);

/** Raccoglie le geometrie e le fonde per materiale: pochi draw call per mobile. */
export class Kit {
  constructor() { this.m = new Map(); this.extra = []; this.layers = {}; }
  /** gruppo separato, che la scena puo' nascondere da solo */
  layer(n) { return this.layers[n] || (this.layers[n] = new Kit()); }
  add(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)));
    if (!this.m.has(m)) this.m.set(m, []); this.m.get(m).push(g); return this;
  }
  /** scatola con base a y */
  box(w, h, d, m, x = 0, y = 0, z = 0, r = 0.006, ry = 0) { return this.add(soft(w, h, d, r), m, x, y + h / 2, z, 0, ry); }
  done(scale = 1) {
    const G = new THREE.Group();
    for (const [m, gs] of this.m) { const o = new THREE.Mesh(mergeGeometries(gs), m); const see = m.transparent; o.castShadow = !see && m.name !== 'glow'; o.receiveShadow = !see; G.add(o); gs.forEach(g => g.dispose()); }
    this.extra.forEach(e => G.add(e)); for (const n in this.layers) { const g = this.layers[n].done(); g.name = n; G.add(g); } void scale; return G;
  }
}
export const legs4 = (k, w, d, f) => { for (const a of [-1, 1]) for (const b of [-1, 1]) f(a * w / 2, b * d / 2, a, b); };
export const TURN = h => [[0.016, 0], [0.02, 0.06], [0.014, 0.1], [0.026, 0.3], [0.034, 0.6], [0.02, 0.68], [0.032, 0.74], [0.03, 0.82], [0.03, 1]].map(([r, y]) => [r, y * h]);
export const pillow = (k, m, s, x, y, z, rx, ry = 0, rz = 0, a = 1.0) => k.plain ? k : k.add(cushion('piccolo', s * a, s, s * 0.42, ry < 0), m, x, y, z, rx, ry, rz);

/* ---------- sedute ---------- */
export function channels(k, m, pts, H0, y0, hf, t = 0.15) { // canne verticali lungo un percorso (x,z)
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), L = c.getLength(), n = Math.round(L / 0.12);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, p = c.getPointAt(u), q = c.getTangentAt(u), h = H0 * hf(u); k.add(soft(L / n + 0.012, h, t, 0.055, [0, 0, 0.012]), m, p.x, y0 + h / 2, p.z, 0, Math.atan2(-q.z, q.x)); }
}
function sofa(k, i, s, M, armL = 1, armR = 1, chaise = 0) {
  if (MORE.SOFA[s.forms.sofa]) return MORE.SOFA[s.forms.sofa](k, i, s, M, armL, armR, chaise);
  const { w, d } = i, F = s.forms.sofa, B = M.body, W = M.wood, fr = d / 2, bk = -d / 2, solo = !chaise && armL && armR;
  const spec = { block: [0.22, 0.6, 0.08, 0.24], slim: [0.09, 0.6, 0.17, 0.27], roll: [0.2, 0.62, 0.14, 0.3], steel: [0.15, 0.6, 0.15, 0.27], platform: [0.02, 0.3, 0.13, 0.19], channel: [0.17, 0.62, 0.07, 0.26] }[F];
  const [aw, ah, y0, y1] = spec, x0 = -w / 2 + (armL ? aw : 0), x1 = w / 2 - (armR ? aw : 0), sw = x1 - x0, cx = (x0 + x1) / 2, bt = F === 'channel' ? 0.16 : 0.15;
  // base
  if (F === 'platform') { k.box(w, 0.055, d, W, 0, 0.13, 0, 0.012); legs4(k, w - 0.3, d - 0.22, (x, z) => k.box(0.07, 0.13, 0.07, W, x, 0, z)); }
  else k.box(w - (F === 'channel' ? 0.06 : 0.02), y1 - y0, d - 0.04, B, 0, y0, F === 'channel' ? -0.01 : 0, 0.035);
  // piedi
  if (F === 'block') k.box(w - 0.16, 0.08, d - 0.16, M.metal, 0, 0, 0);
  if (F === 'channel') k.add(soft(w - 0.05, 0.075, d - 0.03, 0.03), M.metal, 0, 0.0375, -0.01);
  if (F === 'slim') legs4(k, w - 0.22, d - 0.18, (x, z, a, b) => k.add(bar([x + a * 0.03, 0, z + b * 0.03], [x, 0.18, z], 0.013, 0.024), W));
  if (F === 'roll') { legs4(k, w - 0.16, d - 0.14, (x, z) => k.add(lathe(TURN(0.15)), W, x, 0, z)); k.box(w - 0.02, 0.02, d - 0.03, W, 0, 0.135, 0); }
  if (F === 'steel') { legs4(k, w - 0.04, d - 0.05, (x, z) => k.box(0.028, 0.15, 0.028, M.metal, x, 0, z)); for (const z of [fr - 0.025, bk + 0.025]) k.box(w - 0.02, 0.028, 0.028, M.metal, 0, 0.135, z); for (const x of [-1, 1]) k.box(0.028, 0.028, d - 0.05, M.metal, x * (w / 2 - 0.02), 0.135, 0); }
  // braccioli
  for (const [on, a] of [[armL, -1], [armR, 1]]) if (on) {
    const x = a * (w / 2 - aw / 2);
    if (F === 'roll') { k.add(soft(aw * 0.72, ah - 0.32, d - 0.06, 0.04), B, x - a * 0.015, 0.3 + (ah - 0.34) / 2, 0); k.add(cyl(0.1, 0.1, d - 0.05, 36), B, x + a * 0.005, ah - 0.03, 0.0, H); k.add(disc(0.1, 0.012, 0.006, 36), B, x + a * 0.005, ah - 0.03, fr - 0.025, H); k.add(torus(0.082, 0.004), M.metal, x + a * 0.005, ah - 0.03, fr - 0.012); k.add(ball(0.012, 12), M.metal, x + a * 0.005, ah - 0.03, fr - 0.012); }
    else if (F === 'platform') { k.box(0.035, 0.34, 0.05, W, a * (w / 2 - 0.03), 0.18, bk + 0.16); k.box(0.035, 0.34, 0.05, W, a * (w / 2 - 0.03), 0.18, fr - 0.14); k.box(0.06, 0.03, d - 0.12, W, a * (w / 2 - 0.03), 0.51, 0.02, 0.012); }
    else if (F !== 'channel') k.add(soft(aw, ah - y0 - (F === 'block' ? 0 : 0.02), d - 0.01, F === 'block' ? 0.075 : 0.032, [0.008, 0.012, 0.006]), B, x, (ah + y0) / 2, 0);
  }
  // schienale
  if (F === 'channel') {
    const a = w / 2 - 0.09, z = bk + 0.09, q = 0.3;
    const p = []; if (armL) p.push([-a, fr - 0.16], [-a, fr - 0.34], [-a, z + q], [-a + q * 0.29, z + q * 0.29], [-a + q, z]); else p.push([-w / 2, z]);
    if (w > 1.4) p.push([0, z]); if (armR) p.push([a - q, z], [a - q * 0.29, z + q * 0.29], [a, z + q], [a, fr - 0.34], [a, fr - 0.16]); else p.push([w / 2, z]);
    channels(k, B, p, 0.62, 0.17, u => { const l = armL ? Math.min(1, u * 5) : 1, r = armR ? Math.min(1, (1 - u) * 5) : 1, t = Math.min(l, r); return 0.72 + 0.28 * t * t * (3 - 2 * t); });
  } else if (F === 'roll') { k.add(soft(sw + 0.08, 0.52, 0.2, 0.09, [0, 0, 0.03], [0.24, 0.24, 0.05]), B, cx, 0.58, bk + 0.14, -0.1); for (let r = 0; r < 3; r++) for (let j = -9; j <= 9; j++) { const x = (j + (r % 2) / 2) * 0.24 * 1, y = (r - 1) * 0.12; if (Math.abs(x) < sw / 2 - 0.07) k.add(ball(0.013, 10), B, cx + x, 0.58 + y, bk + 0.264 - y * 0.1); } }
  else if (F === 'platform') { k.box(w - 0.02, 0.045, 0.035, W, 0, 0.66, bk + 0.05, 0.01); for (let j = 0, n = Math.round(w / 0.09); j <= n; j++) k.box(0.02, 0.5, 0.02, W, -w / 2 + 0.03 + j * (w - 0.06) / n, 0.17, bk + 0.05); }
  else k.add(soft(sw + 0.06, 0.46, bt, 0.05, 0.008), B, cx, 0.44, bk + bt / 2 + 0.01);
  // cuscini
  const n = chaise ? 1 : Math.max(1, Math.round(sw / (F === 'block' ? 0.95 : 0.78))), cw = sw / n, zb = bk + (F === 'platform' ? 0.09 : F === 'roll' ? 0.25 : bt + 0.02), sd = fr - zb - (F === 'channel' ? 0.02 : 0.0), sh = F === 'platform' ? 0.2 : 0.18, yS = F === 'platform' ? 0.185 : y1 - 0.01, real = ['block', 'slim', 'platform'].includes(F); let over = null;
  // cuscino con pieghe e cordoncino
  const plump = (n, W, H, D, turn, ...at) => { const g = cushion(n, W, H, D, turn); if (n === 'seduta') over = crest(g); k.add(g, B, ...at); for (const c of piping(n, W, H, D, turn)) k.add(c, B, ...at); };
  for (let j = 0; j < n; j++) {
    const x = x0 + cw * (j + 0.5);
    if (real) plump('seduta', cw + 0.004, sh + 0.045, sd + 0.012, j % 2 > 0, x, yS + sh / 2 + 0.014, zb + sd / 2); else k.add(soft(cw - 0.008, sh, sd, 0.05, [0.004, 0.026, 0.012]), B, x, yS + sh / 2, zb + sd / 2);
    if (F === 'steel') for (const y of [yS + 0.02, yS + sh - 0.018]) k.add(tube([[x - cw / 2 + 0.02, y, zb + sd - 0.03], [x - cw / 2 + 0.05, y, zb + sd - 0.002], [x, y, zb + sd + 0.006], [x + cw / 2 - 0.05, y, zb + sd - 0.002], [x + cw / 2 - 0.02, y, zb + sd - 0.03]], 0.004, false, 24), B);
    if (F !== 'roll' && F !== 'channel') { const bh = F === 'block' ? 0.42 : 0.44; if (real) plump('schiena', cw, bh + 0.03, 0.27, j % 2 > 0, x, yS + sh + bh / 2 - 0.015, zb + 0.08, -0.2); else k.add(soft(cw - 0.012, bh, 0.2, 0.075, [0.004, 0.02, 0.045]), B, x, yS + sh + bh / 2 - 0.03, zb + 0.08, -0.2); }
  }
  const yp = yS + sh + 0.2, zp = zb + (F === 'roll' || F === 'channel' ? 0.13 : 0.27);
  if (solo || !chaise) { if (armL) { pillow(k, M.alt, 0.46, x0 + 0.24, yp, zp, -0.28, 0.25, 0.06); if (w > 1.8) pillow(k, M.accent, 0.38, x0 + 0.52, yp - 0.03, zp + 0.08, -0.3, 0.1, -0.08, 1.3); } if (armR && w > 1.5) pillow(k, M.alt, 0.44, x1 - 0.24, yp, zp, -0.28, -0.28, -0.07); }
  if (chaise) { // plaid
    const g = new THREE.PlaneGeometry(sw + (over ? 0.26 : 0.1), 0.5, 56, 24), p = g.attributes.position, X = sw / 2; for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getY(j); const ripple = 0.003 * Math.sin(z * 34 + x * 6), a = Math.abs(x), b = X - 0.05; if (over) { const t = Math.max(0, a - b), q = Math.min(1, t / 0.11) * H, y = over(sgn(x) * Math.min(a, b), fr - 0.45 - z - zb - sd / 2) - sh / 2 + 0.014 + 0.03; p.setXYZ(j, sgn(x) * (Math.min(a, b) + 0.07 * Math.sin(q)), y - 0.07 * (1 - Math.cos(q)) - Math.max(0, t - 0.11) + ripple, -z); continue; } const e = Math.max(0, a - X + 0.03); p.setXYZ(j, sgn(x) * Math.min(a, X + 0.008), 0.044 - e * 2.2 + ripple + 0.026 * Math.max(0, 1 - (x / X) ** 2), -z); } g.computeVertexNormals(); const u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * sw, u.getY(j) * 0.55); g.rotateY(0); const m = M.accent.clone(); m.side = 2; k.add(g, m, cx, yS + sh - 0.018, fr - 0.45); }
}
const CHAIR = {
  tub(k, i, s, M) { const A = M.alt, n = 26; k.add(disc(0.33, 0.05, 0.01), M.metal); k.add(lathe([[0, 0.05], [0.34, 0.05], [0.375, 0.08], [0.385, 0.2], [0.37, 0.3], [0.3, 0.33], [0, 0.33]], 48), A); // guscio avvolgente
    const g = soft(2.05, 0.46, 0.15, 0.072, [0, 0.01, 0.01], [9, 9, 0]); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), a = x / 0.335, R = 0.335 - z, t = Math.min(1, Math.abs(a) / 3.05), hh = 1 - 0.36 * t * t; p.setXYZ(j, Math.sin(a) * R, (y + 0.23) * hh, -Math.cos(a) * R); } g.index && smooth(g); k.add(g, A, 0, 0.26, 0); k.add(lathe([[0, 0], [0.24, 0], [0.275, 0.03], [0.28, 0.08], [0.24, 0.125], [0.12, 0.142], [0, 0.145]], 40), A, 0, 0.32, 0.03); pillow(k, M.body, 0.36, 0, 0.6, -0.12, -0.3, 0, 0, 1.25); void n; },
  frame(k, i, s, M) { const W = M.wood; for (const a of [-1, 1]) { const x = a * 0.34; k.add(bar([x, 0, 0.36], [x, 0.56, 0.3], 0.014, 0.019), W); k.add(bar([x, 0, -0.4], [x, 0.5, -0.24], 0.014, 0.019), W); k.add(tube([[x, 0.555, 0.38], [x, 0.565, 0.2], [x, 0.545, -0.05], [x, 0.51, -0.3]], 0.021), W); k.add(bar([x, 0.31, 0.33], [x, 0.23, -0.31], 0.015), W); k.add(bar([a * 0.3, 0.22, -0.2], [a * 0.27, 0.82, -0.41], 0.016, 0.013), W); } for (const [y, z] of [[0.3, 0.33], [0.23, -0.31]]) k.add(bar([-0.34, y, z], [0.34, y, z], 0.015), W); for (let j = 0; j < 5; j++) k.add(bar([-0.28, 0.42 + j * 0.095, -0.27 - j * 0.033], [0.28, 0.42 + j * 0.095, -0.27 - j * 0.033], 0.009), W);
    k.add(soft(0.6, 0.12, 0.62, 0.05, [0, 0.02, 0.01]), M.alt, 0, 0.345, 0.03, 0.11); k.add(soft(0.58, 0.52, 0.11, 0.05, [0, 0.01, 0.022]), M.alt, 0, 0.62, -0.26, -0.33); },
  wing(k, i, s, M) { const A = M.alt; legs4(k, 0.6, 0.6, (x, z) => k.add(lathe(TURN(0.17)), M.wood, x, 0, z)); k.add(soft(0.72, 0.17, 0.74, 0.03), A, 0, 0.25, 0); k.add(soft(0.52, 0.14, 0.62, 0.05, [0, 0.03, 0.01]), A, 0, 0.4, 0.06); k.add(soft(0.62, 0.72, 0.14, 0.06, [0, 0.03, 0.02], [0.2, 0.2, 0.035]), A, 0, 0.74, -0.27, -0.13);
    for (const a of [-1, 1]) { k.add(soft(0.11, 0.32, 0.64, 0.045), A, a * 0.32, 0.46, 0.05); k.add(cyl(0.068, 0.068, 0.62, 28), A, a * 0.335, 0.62, 0.06, H); k.add(disc(0.068, 0.01, 0.005, 28), A, a * 0.335, 0.62, 0.365, H); k.add(torus(0.054, 0.003), M.metal, a * 0.335, 0.62, 0.376); k.add(soft(0.08, 0.5, 0.26, 0.038, [0.01, 0, 0]), A, a * 0.31, 0.86, -0.19, -0.1, a * -0.16); } pillow(k, M.accent, 0.34, 0, 0.6, -0.1, -0.25, 0, 0, 1.3); },
  sling(k, i, s, M) { const m = M.metal; for (const a of [-1, 1]) { const x = a * 0.36; k.add(tube([[x, 0.56, -0.3], [x, 0.56, 0.24], [x, 0.53, 0.33], [x, 0.42, 0.355], [x, 0.08, 0.355], [x, 0.018, 0.32], [x, 0.014, 0.24], [x, 0.014, -0.24], [x, 0.018, -0.33], [x, 0.08, -0.37], [x, 0.5, -0.32], [x, 0.56, -0.29]], 0.014, false, 90), m); k.add(soft(0.055, 0.02, 0.42, 0.009), M.body, x, 0.578, 0.0); } for (const [y, z] of [[0.014, -0.2], [0.29, 0.34], [0.27, -0.33]]) k.add(bar([-0.36, y, z], [0.36, y, z], 0.013), m);
    k.add(soft(0.64, 0.15, 0.68, 0.045, [0, 0.022, 0.01]), M.body, 0, 0.36, 0.03, 0.1); k.add(soft(0.64, 0.5, 0.14, 0.05, [0, 0.01, 0.024], [0.2, 9, 0.0]), M.body, 0, 0.62, -0.28, -0.26); for (const y of [0.5, 0.74]) k.add(tube([[-0.33, y, -0.31], [-0.33, y + 0.02, -0.26 + (0.62 - y) * -0.27]], 0.006), m); },
  low(k, i, s, M) { const W = M.wood; for (const a of [-1, 1]) { const x = a * 0.36; k.box(0.045, 0.5, 0.07, W, x, 0, 0.29, 0.012); k.box(0.045, 0.5, 0.07, W, x, 0, -0.3, 0.012); k.box(0.1, 0.032, 0.78, W, x, 0.5, 0, 0.014); k.box(0.035, 0.06, 0.55, W, x, 0.2, 0, 0.008); } for (const z of [0.29, -0.3]) k.box(0.7, 0.06, 0.035, W, 0, 0.2, z); for (let j = 0; j < 9; j++) k.add(soft(0.022, 0.48, 0.018, 0.006), W, -0.28 + j * 0.07, 0.5, -0.33, -0.18); k.add(soft(0.66, 0.045, 0.03, 0.012), W, 0, 0.75, -0.375, -0.18);
    k.add(soft(0.64, 0.16, 0.66, 0.05, [0, 0.022, 0.01]), M.alt, 0, 0.33, 0.02); k.add(soft(0.6, 0.38, 0.13, 0.055, [0, 0.01, 0.03]), M.alt, 0, 0.57, -0.25, -0.2); },
  shell(k, i, s, M) { const A = M.alt; k.add(disc(0.31, 0.06, 0.008), M.metal); k.add(lathe([[0, 0.06], [0.33, 0.06], [0.37, 0.1], [0.375, 0.3], [0, 0.3]], 48), A); k.add(lathe([[0, 0], [0.26, 0], [0.3, 0.035], [0.3, 0.09], [0.26, 0.13], [0.12, 0.148], [0, 0.15]], 44), A, 0, 0.29, 0.04); const n = 17; for (let j = 0; j < n; j++) { const a = (j / (n - 1) - 0.5) * 4.0, t = Math.cos(a / 2.6), h = 0.3 + 0.34 * Math.max(0, t) ** 1.2; k.add(soft(0.098, h, 0.1, 0.045, [0, 0.01, 0.016]), A, Math.sin(a) * 0.335, 0.2 + h / 2, -Math.cos(a) * 0.335, -0.08, -a); } pillow(k, M.accent, 0.32, 0, 0.55, -0.12, -0.3, 0, 0, 1.3); }
};

/* ---------- tavolini ---------- */
export function books(k, M, x, y, z, n = 3, ry = 0.2) { if (k.mute) return y; const C = [M.accent, M.trim, M.alt, M.body]; for (let j = 0; j < n; j++) { const w = 0.27 - j * 0.025, h = 0.022 + (j % 2) * 0.01; k.add(soft(w, h, w * 0.74, 0.003), C[j % 4], x, y + h / 2, z, 0, ry + j * 0.17); y += h + 0.001; } return y; }
const VASE = [[[0, 0], [0.05, 0], [0.085, 0.06], [0.08, 0.13], [0.035, 0.19], [0.03, 0.23], [0.042, 0.25]], [[0, 0], [0.04, 0], [0.052, 0.02], [0.056, 0.22], [0.04, 0.26], [0.03, 0.28], [0.036, 0.3]], [[0, 0], [0.06, 0], [0.11, 0.05], [0.115, 0.09], [0.08, 0.15], [0.05, 0.16]]];
export const vase = (k, m, x, y, z, t = 0, s = 1) => k.mute ? k : k.add(lathe(VASE[t].map(([r, h]) => [r * s, h * s]), 36), m, x, y, z);
export function sprig(k, M, x, y, z, h = 0.42, n = 7, seed = 1) { if (k.mute) return; const L = mat(['leaf', '#6f7d55']); for (let j = 0; j < n; j++) { const a = j * 2.4 + seed, r = 0.09 + 0.13 * ((j * 37 % 10) / 10), e = [x + Math.cos(a) * r, y + h * (0.7 + 0.3 * ((j * 53 % 10) / 10)), z + Math.sin(a) * r]; k.add(tube([[x, y, z], [x + (e[0] - x) * 0.3, y + h * 0.4, z + (e[2] - z) * 0.3], e], 0.002, false, 10), L); for (let q = 0; q < 6; q++) { const t = 0.4 + q * 0.11; k.add(leaf(0.055, 0.02), L, x + (e[0] - x) * t, y + (e[1] - y) * t, z + (e[2] - z) * t, -0.5, a + q * 2.2, 0.4); } } }
function top(k, m, w, h, d, y, round, r = 0.01) { round ? k.add(disc(w / 2, h, Math.min(r, h / 2)), m, 0, y, 0) : k.box(w, h, d, m, 0, y, 0, Math.min(r, h / 2.1)); }
function coffee(k, i, s, M) {
  if (MORE.COFFEE[s.forms.coffee]) return MORE.COFFEE[s.forms.coffee](k, i, s, M);
  const { w, d, h, round } = i, F = s.forms.coffee; let y = h, W = M.wood;
  if (F === 'drum') { if (round) { k.add(disc(w / 2, 0.05, 0.02), M.stone, 0, h - 0.05, 0); k.add(cyl(w * 0.3, w * 0.34, h - 0.05, 48), M.stone, 0, (h - 0.05) / 2, 0); } else { k.box(w, 0.055, d, M.stone, 0, h - 0.055, 0, 0.022); for (const a of [-1, 1]) k.add(cyl(0.13, 0.13, h - 0.055, 40), M.stone, a * (w / 2 - 0.24), (h - 0.055) / 2, 0); } }
  if (F === 'tripod') { if (round) { top(k, W, w, 0.026, d, h - 0.026, 1, 0.012); for (let j = 0; j < 3; j++) { const a = j * 2.094 + 0.5; k.add(bar([Math.cos(a) * w * 0.43, 0, Math.sin(a) * w * 0.43], [Math.cos(a) * w * 0.26, h - 0.02, Math.sin(a) * w * 0.26], 0.012, 0.021), W); } } else { k.box(w, 0.026, d, W, 0, h - 0.026, 0, 0.012); legs4(k, w - 0.2, d - 0.16, (x, z, a, b) => k.add(bar([x + a * 0.06, 0, z + b * 0.04], [x, h - 0.02, z], 0.012, 0.021), W)); k.box(w - 0.24, 0.014, d - 0.2, W, 0, h * 0.4, 0); } }
  if (F === 'turned') { top(k, W, w, 0.03, d, h - 0.03, round, 0.012); if (round) k.add(torus(w / 2 - 0.02, 0.008), M.metal, 0, h - 0.034, 0, H); else k.box(w - 0.1, 0.06, d - 0.1, W, 0, h - 0.09, 0); const q = round ? [w * 0.62, w * 0.62] : [w - 0.16, d - 0.16]; legs4(k, ...q, (x, z) => k.add(lathe(TURN(h - 0.03)), W, x, 0, z)); if (!round) k.box(w - 0.2, 0.018, d - 0.2, W, 0, 0.1, 0); }
  if (F === 'steel') { top(k, W, w, 0.045, d, h - 0.045, round, 0.006); const q = round ? [w * 0.64, w * 0.64] : [w - 0.06, d - 0.06]; legs4(k, ...q, (x, z) => k.box(0.026, h - 0.045, 0.026, M.metal, x, 0, z)); for (const b of [-1, 1]) { k.box(q[0], 0.024, 0.024, M.metal, 0, 0.06, b * q[1] / 2); k.box(0.024, 0.024, q[1], M.metal, b * q[0] / 2, 0.06, 0); } }
  if (F === 'pebble') { const sh = new THREE.Shape(); for (let j = 0; j <= 60; j++) { const a = j / 60 * 2 * PI, q = 1 - 0.07 * Math.sin(a * 2 + 0.6) - 0.05 * Math.sin(a * 3), X = Math.cos(a) * w / 2 * q * 0.97, Z = Math.sin(a) * d / 2 * q * 0.97; j ? sh.lineTo(X, Z) : sh.moveTo(X, Z); } const g = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 4, curveSegments: 60 }); k.add(g, W, 0, h - 0.012, 0, H); h; for (const [x, z] of [[-w * 0.26, 0.04], [w * 0.24, -d * 0.1], [w * 0.1, d * 0.2]]) k.add(cyl(0.045, 0.055, h - 0.04, 28), W, x, (h - 0.04) / 2, z); }
  if (F === 'brassdrum') { if (round) { k.add(disc(w / 2, 0.03, 0.008), M.stone, 0, h - 0.03, 0); k.add(torus(w / 2 - 0.004, 0.009), M.metal, 0, h - 0.038, 0, H); for (let j = 0; j < 28; j++) { const a = j / 28 * 2 * PI; k.add(cyl(0.014, 0.014, h - 0.05, 10), M.metal, Math.cos(a) * w * 0.36, (h - 0.05) / 2, Math.sin(a) * w * 0.36); } k.add(disc(w * 0.38, 0.02, 0.005), M.metal); } else { k.box(w, 0.03, d, M.stone, 0, h - 0.03, 0); k.box(w - 0.01, 0.014, d - 0.01, M.metal, 0, h - 0.045, 0); for (const a of [-1, 1]) { k.add(cyl(0.16, 0.16, 0.02, 40), M.metal, a * (w / 2 - 0.25), 0.01, 0); for (let j = 0; j < 16; j++) { const t = j / 16 * 2 * PI; k.add(cyl(0.013, 0.013, h - 0.05, 10), M.metal, a * (w / 2 - 0.25) + Math.cos(t) * 0.14, (h - 0.05) / 2, Math.sin(t) * 0.14); } } } }
  const x = round ? -w * 0.13 : -w * 0.2; books(k, M, x, y, round ? 0.05 : 0, w > 0.55 ? 3 : 2); vase(k, M.pot, w * 0.22, y, -d * 0.1, 0, Math.min(0.9, w)); if (w > 0.7 && !k.mute) k.add(lathe([[0, 0.012], [0.06, 0.012], [0.095, 0.04], [0.1, 0.045], [0.09, 0.045], [0.05, 0.004], [0, 0]], 36), M.metal, w * 0.12, y, d * 0.24);
}
function side(k, i, s, M) {
  if (MORE.COFFEE[s.forms.coffee]) return MORE.side(s.forms.coffee, k, i, s, M);
  const h = i.h, r = i.w / 2, F = s.forms.coffee, W = M.wood;
  if (F === 'drum') { k.add(disc(r * 0.9, 0.035, 0.014), M.stone, 0, h - 0.035, 0); k.add(cyl(0.05, 0.05, h - 0.05, 28), M.metal, 0, (h - 0.03) / 2, 0); k.add(disc(r * 0.62, 0.025, 0.008), M.stone); }
  else if (F === 'steel') { k.box(i.w * 0.9, 0.035, i.w * 0.9, W, 0, h - 0.035, 0); legs4(k, i.w * 0.84, i.w * 0.84, (x, z) => k.box(0.02, h - 0.035, 0.02, M.metal, x, 0, z)); k.box(i.w * 0.84, 0.02, i.w * 0.84, W, 0, 0.14, 0); }
  else if (F === 'brassdrum') { k.add(disc(r * 0.9, 0.025, 0.006), M.stone, 0, h - 0.025, 0); k.add(lathe([[0, 0], [r * 0.6, 0], [r * 0.6, 0.015], [0.03, 0.05], [0.022, 0.2], [0.03, h * 0.55], [r * 0.5, h - 0.03], [0, h - 0.025]], 40), M.metal); }
  else if (F === 'turned') { k.add(disc(r * 0.92, 0.028, 0.01), W, 0, h - 0.028, 0); k.add(lathe([[0.03, 0.08], [0.05, 0.12], [0.03, 0.2], [0.045, 0.3], [0.025, 0.36], [0.05, h - 0.03]], 28), W); for (let j = 0; j < 3; j++) { const a = j * 2.094; k.add(tube([[0, 0.12, 0], [Math.cos(a) * 0.1, 0.09, Math.sin(a) * 0.1], [Math.cos(a) * 0.19, 0.012, Math.sin(a) * 0.19]], 0.014), W); } }
  else { k.add(disc(r * 0.9, 0.024, 0.01), W, 0, h - 0.024, 0); for (let j = 0; j < 3; j++) { const a = j * 2.094 + 0.3; k.add(bar([Math.cos(a) * r * 0.78, 0, Math.sin(a) * r * 0.78], [Math.cos(a) * r * 0.45, h - 0.02, Math.sin(a) * r * 0.45], 0.011, 0.017), W); } }
  books(k, M, -0.03, h, 0.02, 2, 0.4); vase(k, M.pot, 0.08, h, -0.08, 1, 0.55);
}

/* ---------- contenitori ---------- */
export function cabinet(k, i, s, M, low) {
  const { w, d, h } = i, F = s.forms.media, W = M.wood, n = w < 0.7 ? 1 : Math.max(2, Math.round(w / 0.62)); let y = 0.12;
  const doors = (y0, H0, f) => { const c = (w - 0.03) / n; for (let j = 0; j < n; j++) f(-w / 2 + 0.015 + c * (j + 0.5), c - 0.006, y0, H0, j); };
  if (F === 'float') { y = low ? 0.16 : 0.1; k.box(w, h - y - 0.012, d - 0.02, W, 0, y, -0.01, 0.008); doors(y + 0.012, h - y - 0.04, (x, c, a, b) => k.box(c, b, 0.02, W, x, a, d / 2 - 0.02, 0.004)); k.box(w + 0.004, 0.02, d, M.stone, 0, h - 0.02, 0, 0.006); k.box(w - 0.3, y, d - 0.14, M.metal, 0, 0, -0.03); }
  if (F === 'legs') { y = low ? 0.17 : 0.22; k.box(w, h - y, d - 0.02, W, 0, y, -0.01, 0.014); legs4(k, w - 0.24, d - 0.16, (x, z, a, b) => k.add(bar([x + a * 0.03, 0, z + b * 0.03], [x, y + 0.01, z], 0.012, 0.021), W)); doors(y + 0.03, h - y - 0.06, (x, c, a, b, j) => { if (j % 2) { k.box(c - 0.01, b, 0.012, M.trim, x, a, d / 2 - 0.018, 0.003); k.add(ball(0.012, 12), W, x - c * 0.38, a + b * 0.6, d / 2 - 0.004); } else { k.box(c - 0.01, b, 0.012, W, x, a, d / 2 - 0.018, 0.003); k.add(ball(0.012, 12), M.metal, x + c * 0.38, a + b * 0.6, d / 2 - 0.004); } }); }
  if (F === 'panel') { y = 0.08; k.box(w - 0.02, 0.08, d - 0.03, W, 0, 0, 0, 0.012); k.box(w - 0.04, h - 0.11, d - 0.05, W, 0, y, -0.005); k.box(w, 0.032, d, W, 0, h - 0.032, 0, 0.014); doors(y + 0.02, h - 0.16, (x, c, a, b) => { k.box(c - 0.01, b, 0.02, W, x, a, d / 2 - 0.034, 0.005); for (const [ww, hh, xx, yy] of [[c - 0.09, 0.012, 0, 0.05], [c - 0.09, 0.012, 0, b - 0.06], [0.012, b - 0.1, -(c - 0.1) / 2, 0.05], [0.012, b - 0.1, (c - 0.1) / 2, 0.05]]) k.box(ww, hh, 0.012, M.metal, x + xx, a + yy, d / 2 - 0.022, 0.004); k.add(ball(0.013, 12), M.metal, x + c * 0.4, a + b / 2, d / 2 - 0.012); }); }
  if (F === 'steel') { legs4(k, w - 0.03, d - 0.03, (x, z) => k.box(0.03, h - 0.03, 0.03, M.metal, x, 0, z)); k.box(w, 0.04, d, W, 0, h - 0.04, 0); k.box(w - 0.04, 0.03, d - 0.04, W, 0, 0.1, 0); const c = (w - 0.06) / n; for (let j = 0; j < n; j++) { const x = -w / 2 + 0.03 + c * (j + 0.5); if (j % 2) { for (let q = 0; q < 2; q++) books(k, M, x + (q - 0.5) * 0.24, 0.13, 0, 3 + q, 0.05); } else { k.box(c - 0.02, h - 0.19, d - 0.06, M.metal, x, 0.135, 0); for (let q = 0; q < 7; q++) k.box(c * 0.6, 0.007, 0.006, W, x, 0.135 + (h - 0.19) * (0.2 + q * 0.09), d / 2 - 0.029, 0.002); } } }
  if (F === 'slat') { y = 0.1; k.box(w - 0.16, 0.1, d - 0.12, M.metal); k.box(w, h - y, d - 0.03, W, 0, y, -0.015, 0.012); const N = Math.round((w - 0.06) / 0.032); for (let j = 0; j < N; j++) k.box(0.018, h - y - 0.06, 0.016, W, -w / 2 + 0.03 + (j + 0.5) * (w - 0.06) / N, y + 0.03, d / 2 - 0.022, 0.005); }
  if (F === 'fluted') { y = 0.1; k.box(w - 0.06, 0.1, d - 0.06, M.metal); k.box(w - 0.02, h - y - 0.02, d - 0.05, W, 0, y, -0.015); const N = Math.round((w - 0.03) / 0.045); for (let j = 0; j < N; j++) k.add(cyl(0.022, 0.022, h - y - 0.04, 14), W, -w / 2 + 0.015 + (j + 0.5) * (w - 0.03) / N, y + (h - y - 0.03) / 2, d / 2 - 0.036); k.box(w, 0.026, d, M.stone, 0, h - 0.026, 0); k.box(w - 0.006, 0.012, d - 0.006, M.metal, 0, h - 0.038, 0); k.box(w - 0.006, 0.012, d - 0.006, M.metal, 0, y, 0); }
  if (MORE.MEDIA[F]) MORE.MEDIA[F](k, i, s, M, low, n);
  if (i.kind === 'nightstand') { k.add(disc(0.055, 0.014, 0.004), M.metal, 0.04, h, -0.04); k.add(cyl(0.01, 0.01, 0.17, 12), M.metal, 0.04, h + 0.095, -0.04); k.add(lathe([[0.115, 0], [0.08, 0.16]], 36), GL(M), 0.04, h + 0.17, -0.04); books(k, M, -0.1, h, 0.09, 2, 0.1); return; }
  if (!low) { vase(k, M.pot, -w * 0.36, h, 0, 1, 1.15); sprig(k, M, -w * 0.36, h + 0.3, 0); books(k, M, w * 0.12, h, 0.02, 3); if (w > 1.3 && !k.mute) { k.add(disc(0.07, 0.015, 0.004), M.metal, w * 0.36, h, 0); k.add(cyl(0.012, 0.012, 0.2, 12), M.metal, w * 0.36, h + 0.11, 0); k.add(lathe([[0.11, 0], [0.075, 0.17]], 36), GL(M), w * 0.36, h + 0.2, 0); } }
  else { vase(k, M.pot, -w * 0.42, h, 0.04, 2, 0.85); if (w > 1.5) books(k, M, w * 0.4, h, 0.03, 2, 0.1); }
}
const GL = M => M.glow;
function bookcase(k, i, s, M) {
  const { w, d, h } = i, F = s.forms.book, W = M.wood, n = Math.max(1, Math.round(w / 0.8)), c = (w - 0.03) / n, rows = 5, base = F === 'cornice' || F === 'niche' ? 0.5 : 0.1; let r = 17; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const post = F === 'steel' || F === 'brass' ? M.metal : W, t = F === 'steel' || F === 'brass' ? 0.022 : 0.028, topY = F === 'cornice' ? h - 0.1 : h;
  for (let j = 0; j <= n; j++) { const x = -w / 2 + 0.015 + j * c; if (post === W) k.box(t, topY, d - 0.01, W, x, 0, 0, 0.004); else for (const z of [-1, 1]) k.box(t, topY, t, post, x, 0, z * (d / 2 - 0.02), 0.004); }
  if (F !== 'open' && F !== 'steel' && F !== 'brass') k.box(w - 0.02, topY, 0.012, F === 'niche' ? M.body && M.featureFlat : W, 0, 0, -d / 2 + 0.008, 0.002);
  if (base > 0.3) { for (let j = 0; j < n * 2; j++) { const x = -w / 2 + 0.015 + (j + 0.5) * c / 2; k.box(c / 2 - 0.006, base - 0.09, 0.02, W, x, 0.07, d / 2 - 0.016, 0.004); k.add(ball(0.011, 10), M.metal, x + (j % 2 ? -1 : 1) * (c / 4 - 0.04), base * 0.65, d / 2 + 0.002); } k.box(w, 0.07, d, W, 0, 0, 0); }
  if (F === 'cornice') { k.box(w + 0.02, 0.05, d + 0.01, W, 0, h - 0.1, 0, 0.012); k.box(w + 0.05, 0.05, d + 0.03, W, 0, h - 0.05, 0.005, 0.018); }
  const C = [M.body, M.alt, M.accent, M.trim, M.pot, M.trim2, M.body];
  for (let q = 0; q <= rows; q++) {
    const y = base + (topY - base - 0.03) * q / rows, sh = (topY - base - 0.03) / rows - 0.03; k.box(w - 0.02, 0.028, d - 0.012, W, 0, y, 0, 0.004); if (q === rows) break;
    for (let j = 0; j < n; j++) { let x = -w / 2 + 0.04 + j * c; const x1 = x + c - 0.06, kind = (q * 3 + j * 5) % 7;
      if (kind === 2) { vase(k, M.pot, (x + x1) / 2, y + 0.028, 0, 2, Math.min(1, sh * 3)); continue; }
      if (kind === 5) { vase(k, M.pot, x + 0.14, y + 0.028, 0, 1, Math.min(0.95, sh / 0.33)); books(k, M, x1 - 0.18, y + 0.028, 0, 4, 0); continue; }
      const stop = kind % 2 ? x1 : x + (x1 - x) * (0.55 + R() * 0.35);
      while (x < stop) { const bw = 0.018 + R() * 0.028, bh = sh * (0.62 + R() * 0.27), bd = Math.min(0.24, d - 0.1) * (0.82 + R() * 0.18); if (x + bw > x1) break; k.add(soft(bw, bh, bd, 0.003), C[(R() * 7) | 0] || W, x + bw / 2, y + 0.028 + bh / 2, d / 2 - 0.045 - bd / 2); x += bw + 0.0015; }
      if (stop < x1 && x1 - stop > 0.22) vase(k, M.pot, x1 - 0.12, y + 0.028, 0, (q + j) % 3, Math.min(0.8, sh / 0.34)); } }
}

/* ---------- luci ---------- */
function lamp(k, i, s, M) {
  if (MORE.LAMP[s.forms.lamp]) { k.light = MORE.LAMP[s.forms.lamp](k, i, s, M); return; }
  const F = s.forms.lamp, m = M.metal, G = M.glow; let L = [0, 1.45, 0];
  if (F === 'arc') { k.add(disc(0.17, 0.05, 0.012), M.stone, 0, 0, 0); k.add(tube([[0, 0.04, 0], [0, 0.9, 0], [0, 1.45, 0.03], [0, 1.78, 0.2], [0, 1.86, 0.46], [0, 1.76, 0.7]], 0.011, false, 60), m); k.add(lathe([[0.02, 0.12], [0.09, 0.105], [0.15, 0.05], [0.17, 0]], 40), dbl(m), 0, 1.62, 0.7); k.add(ball(0.07), G, 0, 1.655, 0.7); L = [0, 1.6, 0.7]; }
  if (F === 'tripod') { for (let j = 0; j < 3; j++) { const a = j * 2.094 + 0.5; k.add(bar([Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23], [Math.cos(a) * 0.03, 1.2, Math.sin(a) * 0.03], 0.011, 0.014), M.wood); } k.add(cyl(0.05, 0.05, 0.03), m, 0, 1.2, 0); k.add(lathe([[0.215, 0], [0.17, 0.32]], 44), G, 0, 1.24, 0); L = [0, 1.4, 0]; }
  if (F === 'column') { k.add(lathe([[0, 0], [0.15, 0], [0.15, 0.02], [0.06, 0.05], [0.025, 0.1], [0.018, 0.4], [0.035, 0.5], [0.018, 0.6], [0.016, 1.1], [0.03, 1.16], [0.012, 1.22], [0.012, 1.3]], 32), m); k.add(lathe([[0.23, 0], [0.2, 0.08], [0.125, 0.29]], 44), G, 0, 1.26, 0); L = [0, 1.4, 0]; }
  if (F === 'studio') { for (let j = 0; j < 3; j++) { const a = j * 2.094 + 0.5; k.add(bar([Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25], [0, 1.15, 0], 0.01), m); } k.add(bar([0, 1.1, 0], [0, 1.42, 0], 0.012), m); k.add(lathe([[0.05, 0], [0.09, 0.02], [0.1, 0.1], [0.19, 0.27], [0.2, 0.28]], 40), dbl(m), 0, 1.45, -0.1, 1.9); k.add(ball(0.07), G, 0, 1.42, 0.06); L = [0, 1.4, 0.2]; }
  if (F === 'paper') { const pts = []; for (let j = 0; j <= 36; j++) { const t = j / 36; pts.push([0.03 + 0.14 * Math.pow(Math.sin(Math.max(0.03, Math.min(0.97, t)) * PI), 0.55) * (1 + 0.1 * Math.sin(t * 9)) + (j % 2) * 0.004, 0.14 + t * 1.2]); } k.add(lathe(pts, 40), G); for (let j = 0; j < 3; j++) { const a = j * 2.094; k.add(bar([Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14], [Math.cos(a) * 0.05, 0.2, Math.sin(a) * 0.05], 0.006), m); } L = [0, 0.9, 0.2]; }
  if (F === 'globe') { k.add(disc(0.15, 0.03, 0.006), M.stone); k.add(cyl(0.011, 0.011, 1.45, 16), m, 0, 0.75, 0); k.add(torus(0.17, 0.008), m, 0, 1.45, 0); k.add(ball(0.125, 36), G, 0, 1.45, 0); k.add(torus(0.06, 0.006), m, 0, 1.28, 0, H); L = [0, 1.45, 0.2]; }
  k.light = L;
}
export const dblC = new WeakMap(); export const dbl = m => { if (!dblC.has(m)) { const c = m.clone(); c.side = 2; c.name = m.name; dblC.set(m, c); } return dblC.get(m); };
/** Lampada a soffitto: y=0 e' il soffitto, scende di `drop` */
function ceiling(k, i, s, M) {
  if (PLAFONI[s.forms.ceiling]) { PLAFONI[s.forms.ceiling](k, s, M); k.light = [0, -0.2, 0]; return; }
  const F = s.forms.ceiling, m = M.metal, G = M.glow, D = i.drop; k.add(disc(0.07, 0.025, 0.006), m, 0, -0.025, 0);
  if (MORE.CEILING[F]) MORE.CEILING[F](k, D, s, M);
  if (F === 'ring') { for (const [R, y, a] of [[0.42, -D, 0.1], [0.27, -D + 0.16, -0.14]]) { k.add(torus(R, 0.016), m, 0, y, 0, H + a); k.add(torus(R - 0.004, 0.012), G, 0, y - 0.012, 0, H + a); for (let j = 0; j < 3; j++) { const t = j * 2.094; k.add(bar([0, 0, 0], [Math.cos(t) * R, y - Math.sin(t) * R * a, Math.sin(t) * R], 0.0015), m); } } }
  if (F === 'dome') { k.add(bar([0, 0, 0], [0, -D + 0.24, 0], 0.003), m); k.add(lathe([[0.24, 0], [0.225, 0.09], [0.15, 0.19], [0.05, 0.24], [0, 0.245]], 48), dbl(M.altFlat), 0, -D, 0); k.add(ball(0.08), G, 0, -D + 0.05, 0); }
  if (F === 'chandelier') { k.add(bar([0, 0, 0], [0, -D + 0.35, 0], 0.005), m); k.add(lathe([[0, 0], [0.03, 0.02], [0.05, 0.07], [0.02, 0.13], [0.03, 0.2], [0.06, 0.26], [0.015, 0.36]], 28), m, 0, -D, 0); for (let j = 0; j < 8; j++) { const a = j * PI / 4, c = Math.cos(a), z = Math.sin(a); k.add(tube([[c * 0.03, -D + 0.12, z * 0.03], [c * 0.16, -D + 0.02, z * 0.16], [c * 0.32, -D + 0.05, z * 0.32], [c * 0.38, -D + 0.16, z * 0.38]], 0.007), m); k.add(lathe([[0.004, 0], [0.032, 0.012], [0.034, 0.018]], 16), m, c * 0.38, -D + 0.155, z * 0.38); k.add(cyl(0.01, 0.01, 0.08, 10), M.trim, c * 0.38, -D + 0.21, z * 0.38); k.add(lathe([[0.055, 0], [0.032, 0.08]], 20), G, c * 0.38, -D + 0.24, z * 0.38); } }
  if (F === 'factory') for (const x of [-0.55, 0, 0.55]) { k.add(bar([x, 0, 0], [x, -D + 0.2, 0], 0.004), m); k.add(lathe([[0.17, 0], [0.165, 0.025], [0.12, 0.08], [0.045, 0.12], [0.03, 0.2], [0, 0.205]], 40), dbl(m), x, -D, 0); k.add(ball(0.05), G, x, -D + 0.035, 0); if (x === 0) k.box(1.2, 0.03, 0.03, m, 0, -0.03, 0); }
  if (F === 'paper') { k.add(bar([0, 0, 0], [0, -D + 0.5, 0], 0.003), m); const pts = []; for (let j = 0; j <= 40; j++) { const t = j / 40 * PI; pts.push([Math.max(0.02, Math.sin(t) * 0.33 + (j % 2) * 0.004), 0.25 - Math.cos(t) * 0.25]); } k.add(lathe(pts, 52), G, 0, -D, 0); }
  if (F === 'tiers') { k.add(bar([0, 0, 0], [0, -D + 0.32, 0], 0.006), m); for (const [R, y, h] of [[0.32, 0.2, 0.12], [0.22, 0.1, 0.1], [0.12, 0, 0.1]]) { k.add(torus(R, 0.007), m, 0, -D + y + h, 0, H); k.add(torus(R, 0.007), m, 0, -D + y, 0, H); const n = Math.round(R * 90); for (let j = 0; j < n; j++) { const a = j / n * 2 * PI; k.add(cyl(0.0105, 0.0105, h, 8), G, Math.cos(a) * R, -D + y + h / 2, Math.sin(a) * R); } } }
  k.light = [0, -D - 0.05, 0];
}

/* ---------- pranzo ---------- */
export function dining(k, i, s, M, bare) {
  const { w, d, h } = i, F = s.forms.dining, W = M.wood;
  if (MORE.DINING[F]) MORE.DINING[F](k, i, s, M);
  if (F === 'slab') { k.box(w, 0.045, d, W, 0, h - 0.045, 0, 0.018); for (const a of [-1, 1]) k.box(0.09, h - 0.045, d * 0.62, W, a * w * 0.33, 0, 0, 0.03); k.box(w * 0.62, 0.07, 0.035, W, 0, h * 0.4, 0); }
  if (F === 'taper') { k.box(w, 0.03, d, W, 0, h - 0.03, 0, 0.013); k.box(w - 0.3, 0.05, d - 0.26, W, 0, h - 0.08, 0); legs4(k, w - 0.3, d - 0.26, (x, z, a, b) => k.add(bar([x + a * 0.07, 0, z + b * 0.05], [x, h - 0.03, z], 0.015, 0.03), W)); }
  if (F === 'turned') { k.box(w, 0.035, d, W, 0, h - 0.035, 0, 0.014); k.box(w - 0.16, 0.08, d - 0.16, W, 0, h - 0.115, 0); legs4(k, w - 0.2, d - 0.2, (x, z) => k.add(lathe(TURN(h - 0.035).map(([r, y]) => [r * 1.35, y])), W, x, 0, z)); }
  if (F === 'steel') { k.box(w, 0.055, d, W, 0, h - 0.055, 0, 0.007); for (const a of [-1, 1]) { const x = a * (w / 2 - 0.2); k.box(0.06, 0.03, d - 0.12, M.metal, x, 0, 0); k.box(0.06, 0.03, d - 0.12, M.metal, x, h - 0.085, 0); for (const b of [-1, 1]) k.box(0.06, h - 0.055, 0.03, M.metal, x, 0, b * (d / 2 - 0.075)); } }
  if (F === 'pedestal') { k.box(w, 0.035, d, M.stone, 0, h - 0.035, 0, 0.014); k.box(w - 0.012, 0.014, d - 0.012, M.metal, 0, h - 0.05, 0); for (const a of w > 1.5 ? [-1, 1] : [0]) { const x = a * w * 0.27; k.add(disc(0.25, 0.03, 0.006), M.metal, x); for (let j = 0; j < 20; j++) { const t = j / 20 * 2 * PI; k.add(cyl(0.024, 0.024, h - 0.07, 10), M.wood, x + Math.cos(t) * 0.17, h / 2 - 0.01, Math.sin(t) * 0.17); } } }
  if (bare) return;
  vase(k, M.pot, 0, h, 0, 0, 1.05); sprig(k, M, 0, h + 0.24, 0, 0.42, 9, 2); if (!k.mute) k.add(lathe([[0, 0.01], [0.1, 0.012], [0.15, 0.05], [0.155, 0.055], [0.09, 0.0], [0, 0]], 36), M.stone, w * 0.27, h, 0);
}
function chair(k, i, s, M) {
  if (MORE.SEAT[s.forms.seat]) return MORE.SEAT[s.forms.seat](k, s, M);
  const F = s.forms.seat, W = M.wood, m = M.metal, y = 0.45;
  if (F === 'wishbone' || F === 'round') { legs4(k, 0.38, 0.36, (x, z, a, b) => k.add(bar([x + a * 0.025, 0, z + b * 0.03], [x, b < 0 ? 0.72 : y, z], 0.012, 0.017), W)); k.add(soft(0.45, 0.04, 0.43, 0.018, [0, 0.012, 0]), F === 'round' ? M.body : M.trim2 || M.body, 0, y, 0.01); const p = []; for (let j = -8; j <= 8; j++) { const a = j / 8 * 1.75; p.push([Math.sin(a) * 0.235, 0.735 - 0.03 * (Math.abs(j) / 8) ** 2, -Math.cos(a) * 0.235 + 0.02]); } k.add(tube(p, 0.016, false, 60), W); for (const a of F === 'wishbone' ? [-1, 1] : [-2, -1, 0, 1, 2]) k.add(F === 'wishbone' ? tube([[a * 0.012, y, -0.2], [a * 0.02, 0.58, -0.205], [a * 0.085, 0.73, -0.2]], 0.009) : bar([a * 0.055, y, -0.2], [a * 0.06, 0.73, -0.21], 0.008), W); for (const a of [-1, 1]) k.add(bar([a * 0.2, 0.25, 0.18], [a * 0.2, 0.25, -0.18], 0.009), W); }
  if (F === 'tubchair' || F === 'shellchair') { const A = F === 'tubchair' ? M.body : M.alt; F === 'tubchair' ? legs4(k, 0.3, 0.3, (x, z, a, b) => k.add(bar([x + a * 0.05, 0, z + b * 0.05], [x, 0.38, z], 0.011, 0.017), W)) : (k.add(disc(0.2, 0.02, 0.005), m), k.add(cyl(0.02, 0.03, 0.36, 20), m, 0, 0.2, 0)); k.add(lathe([[0, 0], [0.19, 0], [0.235, 0.03], [0.235, 0.08], [0.19, 0.115], [0, 0.125]], 40), A, 0, 0.36, 0); const n = 15; if (F === 'shellchair') for (let j = 0; j < n; j++) { const a = (j / (n - 1) - 0.5) * 3.1, h = 0.2 + 0.24 * Math.cos(a / 2.2); k.add(soft(0.056, h, 0.055, 0.025, [0, 0, 0.006]), A, Math.sin(a) * 0.225, 0.4 + h / 2, -Math.cos(a) * 0.225, -0.06, -a); } else { const g = soft(0.92, 0.27, 0.07, 0.034, 0.004), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const a = p.getX(j) / 0.225, R = 0.225 - p.getZ(j); p.setXYZ(j, Math.sin(a) * R, p.getY(j) * (1 - 0.1 * a * a), -Math.cos(a) * R); } smooth(g); k.add(g, A, 0, 0.67, 0); } }
  if (F === 'medallion') { legs4(k, 0.38, 0.38, (x, z) => k.add(lathe(TURN(0.42)), W, x, 0, z)); k.box(0.46, 0.05, 0.45, W, 0, 0.39, 0, 0.012); k.add(soft(0.44, 0.08, 0.43, 0.035, [0, 0.02, 0]), M.body, 0, 0.465, 0); for (const a of [-1, 1]) k.add(bar([a * 0.15, 0.43, -0.2], [a * 0.12, 0.62, -0.235], 0.013), W); const g = torus(0.18, 0.017); g.scale(1, 1.12, 1); k.add(g, W, 0, 0.76, -0.25, -0.12); const q = ball(0.17, 32); q.scale(1, 1.12, 0.2); k.add(q, M.body, 0, 0.76, -0.248, -0.12); }
  if (F === 'metal') { legs4(k, 0.3, 0.3, (x, z, a, b) => k.add(bar([x + a * 0.06, 0, z + b * 0.06], [x, y - 0.01, z], 0.011, 0.014), m)); k.add(soft(0.38, 0.03, 0.38, 0.014), W, 0, y, 0); k.add(tube([[-0.18, y, -0.16], [-0.19, 0.7, -0.22], [-0.13, 0.82, -0.235], [0.13, 0.82, -0.235], [0.19, 0.7, -0.22], [0.18, y, -0.16]], 0.011, false, 50), m); k.add(soft(0.13, 0.36, 0.008, 0.003), m, 0, 0.64, -0.212, -0.17); }
}

/* ---------- verde e accessori ---------- */
function leaf(l, w, bend = 0.35) { const g = new THREE.PlaneGeometry(1, 1, 4, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + 0.5, x = p.getX(i) * 2, q = Math.pow(Math.sin(Math.min(1, t * 1.02) * PI), 0.75) * (1 - 0.25 * t); p.setXYZ(i, x * q * w / 2, t * l * (1 - bend * 0.2 * t), -bend * l * t * t + Math.abs(x) * q * w * 0.14); } g.computeVertexNormals(); return g; }
function plant(k, i, s, M) {
  const h = i.h, F = s.forms.plant, big = h > 1.5, ph = big ? 0.36 : 0.32, pr = big ? 0.19 : 0.17, soil = mat(['matte', '#2e241c']), bark = mat(['wood', '#6d5540']); let r = 5; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  k.add(lathe([[0, 0], [pr * 0.72, 0], [pr * 0.8, 0.02], [pr, ph * 0.8], [pr, ph], [pr * 0.9, ph], [pr * 0.88, ph - 0.03]], 44), M.pot); k.add(disc(pr * 0.88, 0.01, 0.002, 28), soil, 0, ph - 0.05, 0);
  if (F === 'pachira') { const q = pachira(h - ph + 0.05, Math.max(i.w, 0.45) / 2 + 0.03); if (q) { for (const [g, m] of q) k.add(g, m, 0, ph - 0.05, 0); return; } }
  if (F === 'banano') return MORE.banano(k, h, ph, leaf);
  if (F === 'palma') { const L = mat(['leaf', '#2f5d3d']); for (let j = 0; j < 13; j++) { const a = j * 2.4, o = 0.16 + 0.15 * R(), t = h * (0.62 + 0.38 * R()), e = V(Math.cos(a) * o * 1.6, t * 0.92, Math.sin(a) * o * 1.6), c = new THREE.CatmullRomCurve3([V(0, ph - 0.05, 0), V(Math.cos(a) * o * 0.35, ph + (t - ph) * 0.65, Math.sin(a) * o * 0.35), e]); k.add(new THREE.TubeGeometry(c, 12, 0.005, 6), L); for (let q = 0; q < 13; q++) { const u = 0.42 + q * 0.045, p = c.getPointAt(u); for (const m of [-1, 1]) k.add(leaf(0.24 * Math.sin((0.25 + q / 13 * 0.7) * PI), 0.026, 0.5), L, p.x, p.y, p.z, 0.9, -a + PI / 2 + m * 1.05, 0); } } return; }
  if (F === 'olivo') { const L = mat(['leaf', '#7d8a68']); k.add(tube([[0, ph - 0.05, 0], [0.03, h * 0.35, 0.02], [-0.02, h * 0.55, 0], [0.02, h * 0.72, 0.01]], 0.016, false, 30), bark); for (let j = 0; j < 20; j++) { const a = j * 2.4, y0 = h * (0.5 + 0.22 * R()), o = 0.2 + 0.14 * R(), e = V(Math.cos(a) * o, Math.min(h, y0 + h * (0.12 + 0.2 * R())), Math.sin(a) * o), b = V(0, y0, 0), c = new THREE.CatmullRomCurve3([b, b.clone().lerp(e, 0.5).add(V(0, 0.04, 0)), e]); k.add(new THREE.TubeGeometry(c, 8, 0.0035, 5), bark); for (let q = 0; q < 20; q++) { const p = c.getPointAt(0.25 + q * 0.039); k.add(leaf(0.06 + R() * 0.035, 0.015, 0.25), L, p.x, p.y, p.z, R() * 2 - 0.4, R() * 7, R() - 0.5); } } return; }
  const L = mat(['leaf', '#3d6b41']), n = big ? 34 : 24; k.add(tube([[0, ph - 0.05, 0], [0.025, h * 0.4, 0.01], [0.0, h * 0.7, -0.01], [0.02, h * 0.9, 0]], 0.013, false, 30), bark);
  for (let j = 0; j < n; j++) { const u = j / n, y = ph + 0.12 + (h - ph - 0.32) * u, a = j * 2.4 + R() * 0.4, l = (0.27 - 0.09 * u) * (0.85 + R() * 0.3); k.add(bar([0.01, y, 0], [Math.sin(a) * 0.07, y + 0.05, Math.cos(a) * 0.07], 0.003), L); k.add(leaf(l, l * 0.62, 0.55), L, Math.sin(a) * 0.07, y + 0.05, Math.cos(a) * 0.07, 1.15 - u * 0.75, a); }
}
function pouf(k, i, s, M) { const r = i.w / 2, F = s.forms.sofa; if (['platform', 'slim', 'mid', 'rattan', 'basso'].includes(F)) { k.add(lathe([[0, 0], [r * 0.7, 0], [r * 0.95, 0.07], [r, 0.18], [r * 0.93, 0.3], [r * 0.6, 0.365], [0, 0.38]], 44), M.accent); } else { k.add(disc(r * 0.86, 0.04, 0.006), M.metal); k.add(lathe([[0, 0.04], [r * 0.9, 0.04], [r * 0.97, 0.08], [r * 0.97, 0.3], [r * 0.9, 0.36], [r * 0.5, 0.39], [0, 0.4]], 48), M.accent); k.add(torus(r * 0.965, 0.006), M.accent, 0, 0.29, 0, H); } }
function rug(k, i, s) { const t = rugTexture(s.forms.rug, s.rug, i.w, i.d, i.round), m = new THREE.MeshStandardMaterial({ map: t, roughness: 1, bumpMap: t, bumpScale: 0.6 }); m.name = 'rug'; m.userData.own = true; pile(m, i.w, i.d); let g; if (i.round) { g = new THREE.CylinderGeometry(i.w / 2, i.w / 2, 0.014, 72); } else { g = soft(i.w, 0.014, i.d, 0.006); const p = g.attributes.position, u = g.attributes.uv; for (let j = 0; j < p.count; j++) u.setXY(j, p.getX(j) / i.w + 0.5, 0.5 - p.getZ(j) / i.d); } k.add(g, m, 0, 0.008, 0); }

/* ---------- catalogo ---------- */
const NAMES = {
  sofa: { block: 'Divano a blocchi', slim: 'Divano su piedini', roll: 'Divano capitonné', steel: 'Divano in cuoio e ferro', platform: 'Divano su pedana', channel: 'Divano a cannelloni', chester: 'Divano Chesterfield', camel: 'Divano con cornice intagliata', curvo: 'Divano curvo', rattan: 'Divano in rattan', basso: 'Divano basso con cuscini', mid: 'Divano in legno e tessuto' },
  armchair: { tub: 'Poltrona avvolgente', frame: 'Poltrona in legno', wing: 'Bergère', sling: 'Poltrona in tubolare', low: 'Poltrona bassa', shell: 'Poltrona conchiglia', rattan: 'Poltrona in rattan', louis: 'Poltrona a medaglione', uovo: 'Poltrona a uovo', cuscino: 'Seduta a pouf' },
  coffee: { drum: 'Tavolino in pietra', tripod: 'Tavolino in legno', turned: 'Tavolino tornito', steel: 'Tavolino legno e ferro', pebble: 'Tavolino a ciottolo', brassdrum: 'Tavolino marmo e ottone', monolite: 'Tavolino monolite', tulip: 'Tavolino a tulipano', vassoio: 'Tavolino a vassoio', dorato: 'Tavolino a gambe arcuate' },
  media: 'Mobile TV', sideboard: 'Madia', bookcase: 'Libreria', side: 'Tavolino d’appoggio', lamp: 'Lampada da terra', dining: 'Tavolo da pranzo', chair: 'Sedia', plant: 'Pianta', pouf: 'Pouf', rug: 'Tappeto', ceiling: 'Lampada a sospensione'
};
const MATN = { linen: 'lino', boucle: 'bouclé', velvet: 'velluto', leather: 'cuoio', wood: 'legno', gloss: 'legno lucido', lacquer: 'laccato', matte: 'opaco', brass: 'ottone', metal: 'metallo', marble: 'pietra', concrete: 'cemento', ceramic: 'ceramica', glass: 'cristallo', brocade: 'broccato', steel: 'acciaio', terrazzo: 'graniglia' };
const USES = { sofa: ['body'], corner: ['body'], armchair: ['alt'], coffee: ['stone'], media: ['wood'], sideboard: ['wood'], bookcase: ['wood'], side: ['wood'], lamp: ['metal'], dining: ['wood'], chair: ['body'], plant: ['pot'], pouf: ['accent'], ceiling: ['metal'] };
Object.assign(NAMES, EXTRA_NAMES, EXTRAS_NAMES);
const STONY = ['drum', 'brassdrum', 'monolite', 'tulip', 'dorato'];
/** voce di materiale che si puo' cambiare per questo mobile */
export function slotOf(kind, s) {
  const f = s.forms; if ((kind === 'wardrobe' && ['steel', 'fluted'].includes(f.media)) || (kind === 'vanity' && f.media === 'steel')) return 'wood'; if (kind === 'planter') return 'pot'; if (kind === 'lounger') return 'wood'; if (kind in EXTRA_SLOT) return EXTRA_SLOT[kind]; if (kind === 'armchair') return f.chair === 'sling' ? 'body' : 'alt';
  if (kind === 'coffee') return STONY.includes(f.coffee) ? 'stone' : f.coffee === 'vassoio' ? 'metal' : 'wood'; if (kind === 'side') return STONY.includes(f.coffee) ? 'stone' : f.coffee === 'vassoio' ? 'metal' : 'wood';
  if (kind === 'lamp') return ['tripod', 'vimini'].includes(f.lamp) ? 'wood' : f.lamp === 'fungo' ? null : 'metal'; if (kind === 'chair') return ['metal', 'wishbone', 'croce', 'tubolare'].includes(f.seat) ? 'wood' : ['shellchair', 'tulip'].includes(f.seat) ? 'alt' : 'body';
  if (kind === 'dining' && ['pedestal', 'tulip'].includes(f.dining)) return 'stone'; if (kind === 'ceiling' && f.ceiling === 'dome') return 'alt'; if (kind === 'ceiling' && f.ceiling === 'paper') return null;
  return (USES[kind] || [null])[0];
}
export function describe(i, s) {
  if (i.own && !i.pro) { const { own, ...k } = i; return { ...describe(k, s), name: own }; }
  if (i.pro) { const L = i.kind === 'corner'; const { pro, ...bare } = i; return { name: pro.n || describe(bare, s).name, w: L ? i.full : i.w, d: L ? i.cd : i.d, h: i.h, mats: [pro.b, pro.f].filter(Boolean).join(', ') }; }
  s = variant(i, s);
  const n = NAMES[i.kind === 'corner' || i.kind === 'chaise' ? 'sofa' : i.kind], f = { sofa: s.forms.sofa, armchair: s.forms.chair, coffee: s.forms.coffee }[i.kind];
  const slot = slotOf(i.kind === 'chaise' ? 'corner' : i.kind, s), m = i.finish && slot && !(i.mats && i.mats[slot]) ? i.finish : slot && s.mats[slot];
  const extra = { armchair: s.forms.chair === 'sling' || s.forms.chair === 'frame' || ['low', 'louis'].includes(s.forms.chair) ? (s.forms.chair === 'sling' ? 'metal' : 'wood') : null, coffee: { steel: 'metal', brassdrum: 'metal', vassoio: 'wood', dorato: 'wood' }[s.forms.coffee], sofa: { slim: 'wood', steel: 'metal', platform: 'wood', channel: 'metal', roll: 'wood', chester: 'wood', camel: 'wood', mid: 'wood', basso: 'wood' }[s.forms.sofa] }[i.kind === 'corner' ? 'sofa' : i.kind];
  const names = [m && MATN[m[0]], extra && MATN[s.mats[extra][0]]].filter(Boolean);
  return { name: special(i) || (i.kind === 'radiator' && heaterName(i)) || (i.kind === 'corner' ? 'Divano angolare' : typeof n === 'string' ? n : n[f]), w: i.kind === 'corner' ? i.full : i.w, d: i.kind === 'corner' ? i.cd : i.d, h: i.real || i.h, mats: [...new Set(names)].join(' e ') };
}
export function materials(s, i) {
  const src = { ...s.mats }; if (i && i.finish) { const sl = slotOf(i.kind, s); if (sl && !(i.mats && i.mats[sl])) src[sl] = i.finish; }
  const M = { cane: s.cane || '#c39a63', shell: s.shell || '#f3f0ea', hot: src.accent[1], shade: src.alt[1] }; for (const k in src) if (!['floor', 'feature', 'tile', 'bathfloor'].includes(k)) M[k] = mat(src[k]);
  M.white = mat(['ceramic', '#f4f2ee']); M.steel = mat(['steel']); M.linen = mat(['linen', '#f1ece2']); M.dark = mat(['metal', '#151515']); M.glassy = mat(['glass', '#dfeeee']);
  M.trim2 = mat(['linen', '#d8c39c']); M.altFlat = mat(['lacquer', src.alt[1]]); M.featureFlat = mat(['matte', s.mats.feature[1]]); M.glow = mat(['glow', '#ffd6a0']); M.accent2 = mat([src.accent[0], s.art[2]]);
  return M;
}
const TYPES = { armchair: (k, i, s, M) => (MORE.CHAIR[s.forms.chair] || CHAIR[s.forms.chair])(k, i, s, M), coffee, side, bookcase, lamp, dining, chair, plant, pouf, ...EXTRAS, rug, ceiling, ...EXTRA, media: (k, i, s, M) => cabinet(k, i, s, M, true), sideboard: (k, i, s, M) => cabinet(k, i, s, M, false), sofa: (k, i, s, M) => sofa(k, i, s, M),
  corner(k, i, s, M) { // chaise a destra o sinistra rispetto a chi guarda il divano
    const m = i.chaise; sofa(k, i, s, M, m < 0 ? 1 : 0, m > 0 ? 1 : 0); const c = new Kit(); c.plain = k.plain; const sd = i.full - i.w; sofa(c, { w: sd, d: i.cd }, s, M, m > 0 ? 1 : 0, m < 0 ? 1 : 0, 1);
    for (const [mm, gs] of c.m) for (const g of gs) k.add(g, mm, -m * (i.w / 2 + sd / 2), 0, i.cd / 2 - i.d / 2); }, chaise() {} };
/** lo stile visto da un singolo pezzo, con il modello e i materiali scelti a mano */
export function variant(i, s) {
  if (i && (APPLIANCES.includes(i.kind) || i.kind === 'radiator' || AIR.includes(i.kind))) s = { ...s, shell: WHITE };
  if (!i || !(i.model || i.mats || i.cols)) return s; const { shell, cane, ...mats } = i.mats || {}, F = FORM[i.kind];
  return { ...s, forms: i.model && F ? { ...s.forms, [F]: i.model } : s.forms, mats: { ...s.mats, ...mats }, shell: shell ? shell[1] : s.shell, cane: cane ? cane[1] : s.cane, rug: s.rug.map((c, n) => (i.cols && i.cols[n]) || c) };
}
const kit = i => { const k = new Kit(); k.mute = !!i.top; k.plain = !!i.plain; return k; };
export function build(i, s0) {
  const s = variant(i, s0), k = kit(i), M = materials(s, i); TYPES[i.kind](k, i, s, M); k.mute = false; if (ON_TOP[i.top]) ON_TOP[i.top](k, M, i.w > 1.2 ? -i.w * 0.3 : 0, i.h);
  const g = k.done(); g.userData.light = k.light; return g;
}
// per sapere quali parti si possono colorare si costruisce il pezzo con materiali segnaposto e si guarda quali compaiono
const MARK = {}, marker = slot => { const k = Object.keys(MARK).find(h => MARK[h] === slot); if (k) return k; const h = '0' + (0xb0a01 + Object.keys(MARK).length * 7).toString(16); MARK[h] = slot; return h; }, stand = new Map(), parts = new Map();
const placeholder = (slot, type) => { const id = slot + type; if (!stand.has(id)) { const m = new THREE.MeshBasicMaterial(); m.name = type; m.userData = { slot, hex: marker(slot) }; stand.set(id, m); } return stand.get(id); };
/** parti colorabili di un arredo, dalla piu' estesa */
export function partsOf(i, s0) {
  if (i.pro) return []; // un prodotto vero cambia solo nelle finiture previste dal marchio
  if (i.kind === 'rug') return ['c0', 'c1', 'c2', 'c3'].slice(0, s0.rug.length); const s = variant(i, s0), id = [s.id, i.kind, i.w, i.h, i.duo, i.tank, i.free, i.plain, i.kind === 'radiator' && heaterOf(i), s.forms[FORM[i.kind]]].join(); if (parts.has(id)) return parts.get(id);
  const M = materials(s, null), k = kit({ ...i, top: 'x' }), hex = n => '#' + marker(n); for (const n in s.mats) M[n] = placeholder(n, s.mats[n][0]); Object.assign(M, { altFlat: placeholder('alt', 'lacquer'), accent2: placeholder('accent', 'linen'), shade: hex('alt'), hot: hex('accent'), cane: hex('cane'), shell: hex('shell') });
  TYPES[i.kind](k, i, { ...s, mats: { ...s.mats, tile: ['lacquer', hex('tile')] } }, M); const sum = {}, a = V(), b = V(), c = V(); const read = q => { for (const [m, gs] of q.m) { const slot = m.userData.slot || MARK[m.userData.hex]; for (const g of gs) { const p = g.attributes.position; if (slot) { let A = 0; for (let n = 0; n < p.count; n += 3) { a.fromBufferAttribute(p, n); b.fromBufferAttribute(p, n + 1); c.fromBufferAttribute(p, n + 2); A += b.sub(a).cross(c.sub(a)).length() / 2; } sum[slot] = (sum[slot] || 0) + A; } g.dispose(); } } for (const n in q.layers) read(q.layers[n]); }; read(k);
  const list = Object.keys(sum).filter(n => sum[n] > 0.001 && n !== 'feature' && !(HIDE[i.kind] || []).includes(n)).sort((x, y) => sum[y] - sum[x]).slice(0, 6); parts.set(id, list); return list;
}
/** materiale attuale di una parte */
export function specOf(i, slot, s0) { if (/^c\d$/.test(slot)) return ['flat', variant(i, s0).rug[+slot[1]]]; const s = variant(i, s0); if (slot === 'shell') return ['lacquer', s.shell || '#f3f0ea']; if (slot === 'cane') return ['wood', s.cane || '#c39a63']; return i.finish && slotOf(i.kind, s) === slot && !(i.mats && i.mats[slot]) ? i.finish : s.mats[slot]; }

/* ---------- pareti attrezzate ---------- */
export function television(w, s) {
  const k = new Kit(), h = w * 0.565, m = mat(['metal', '#151515']); k.box(w, h, 0.035, m, 0, 0, 0.02, 0.006);
  const t = artTexture('paesaggio', ['#d9b48f', '#54708a', '#f3d9a8', '#6d5a63', '#2b2f3d'], w, h, 4), g = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.25 })); g.position.set(0, h / 2, 0.0385); k.extra.push(g); void s; return k.done();
}
const photos = new Map();
/** foto di chi usa il sito: arriva quando il browser l'ha decodificata */
function photo(url, w, h) { const id = url.length + url.slice(-40) + (w / h).toFixed(2); if (!photos.has(id)) { const c = document.createElement('canvas'), W = c.width = 512, H = c.height = Math.round(512 * h / w), t = new THREE.CanvasTexture(c), im = new Image(); t.colorSpace = THREE.SRGBColorSpace; im.onload = () => { const q = Math.max(W / im.width, H / im.height); c.getContext('2d').drawImage(im, (W - im.width * q) / 2, (H - im.height * q) / 2, im.width * q, im.height * q); t.needsUpdate = true; dispatchEvent(new Event('foto')); }; im.src = url; photos.set(id, t); } return photos.get(id); }
/** edge: materiale della cornice; image: foto propria */
export function picture(w, h, s, seed, edge, image) {
  const k = new Kit(), M = materials(s), F = s.forms.art, fm = edge ? mat(edge) : s.forms.frame === 'metallo' ? M.metal : M.wood, t = F === 'paesaggio' ? 0.05 : 0.018;
  for (const [ww, hh, x, y] of [[w, t, 0, 0], [w, t, 0, h - t], [t, h, -w / 2 + t / 2, 0], [t, h, w / 2 - t / 2, 0]]) k.box(ww, hh, 0.03, fm, x, y, 0.016, 0.005);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(w - t, h - t), new THREE.MeshStandardMaterial({ map: image ? photo(image, w, h) : artTexture(F, s.art, w, h, seed), roughness: 0.8 })); g.material.userData.own = 1; g.position.set(0, h / 2, 0.014); g.receiveShadow = true; k.extra.push(g); return k.done();
}
/** specchio con base a y=0; F: tondo, quadro, arco, raggi */
export function mirror(w, h, F, s, edge, lit) {
  const k = new Kit(), M = materials(s), m = edge ? mat(edge) : M.metal;
  if (F === 'tondo' || F === 'raggi') { const R = Math.min(w, h) / 2, r = F === 'raggi' ? R / 1.45 : R; k.add(torus(r, 0.014), m, 0, R, 0.02); k.add(new THREE.CircleGeometry(r, 64), mat(['brass', '#e8ecec']), 0, R, 0.018); if (F === 'raggi') for (let j = 0; j < 36; j++) { const a = j * PI / 18, l = j % 2 ? R : R * 0.88; k.add(bar([Math.cos(a) * r, R + Math.sin(a) * r, 0.018], [Math.cos(a) * l, R + Math.sin(a) * l, 0.018], 0.005), m); } }
  else { plate(outline(F, w, h), 0.02, m, k, null, 0.002); plate(outline(F, w, h, 0.0125), 0.004, mat(['brass', '#e3e8e8']), k, null, 0.022); }
  if (lit) k.box(w * 0.6, 0.03, 0.05, M.glow, 0, h + 0.05, 0.04, 0.01); return k.done();
}
