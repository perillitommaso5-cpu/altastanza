// Persone, cani e gatti: corpi generati via codice, articolati e messi in posa con una semplice cinematica inversa.
import * as THREE from 'three';
import { shadowTexture } from './textures.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const cloth = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...o });

/** solido morbido attraverso sezioni ellittiche [y, rx, rz, x0, z0], con capi chiusi */
function loft(secs, n = 20, sub = 4) {
  const S = [], at = (i, k) => secs[clamp(i, 0, secs.length - 1)][k] || 0;
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < sub; j++) { const t = j / sub; S.push([0, 1, 2, 3, 4].map(k => { const a = at(i - 1, k), b = at(i, k), c = at(i + 1, k), d = at(i + 2, k); return k === 0 ? mix(b, c, t) : 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); })); }
  S.push([0, 1, 2, 3, 4].map(k => at(secs.length - 1, k)));
  const p = [], ix = [], up = secs[secs.length - 1][0] > secs[0][0];
  for (const [y, rx, rz, x0, z0] of S) for (let j = 0; j < n; j++) { const a = j / n * 2 * PI; p.push(x0 + Math.sin(a) * Math.max(0.001, rx), y, z0 + Math.cos(a) * Math.max(0.001, rz)); }
  const quad = (a, b, c, d) => up ? ix.push(a, b, d, a, d, c) : ix.push(a, d, b, a, c, d);
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; quad(i * n + j, i * n + k, (i + 1) * n + j, (i + 1) * n + k); }
  for (const [i, flip] of [[0, up], [S.length - 1, !up]]) { const c = p.length / 3, s = S[i]; p.push(s[3], s[0], s[4]); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; flip ? ix.push(c, b, a) : ix.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const egg = (rx, ry, rz, n = 18) => { const g = new THREE.SphereGeometry(1, n, Math.round(n * 0.7)); g.scale(rx, ry, rz); return g; };
const put = (parent, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.receiveShadow = true; o.raycast = () => {}; parent.add(o); return o; };
const joint = (parent, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
const shade = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTexture(true), color: '#150b05', transparent: true, opacity: 0.5, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = 0.024; m.renderOrder = 3; m.raycast = () => {}; return m; };
/** due segmenti verso un punto (y in giu', z in avanti): `s` +1 piega come un ginocchio, -1 come un gomito */
function reach(a, b, l1, l2, y, z, s) {
  const D = clamp(Math.hypot(y, z), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002), t = Math.atan2(z, -y), i = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), k = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - D * D) / (2 * l1 * l2), -1, 1));
  a.rotation.x = -(t + s * i); b.rotation.x = s * k; return -(t + s * i) + s * k;
}

export const FOLK = [
  { id: 'donna', h: 0.97, fem: true, skin: '#d9a988', hair: '#4a2f22', cut: 'chignon', top: '#e9e0d0', legs: '#a88a68', shoe: '#3a2c25', wide: true },
  { id: 'uomo', h: 1.05, skin: '#c99574', hair: '#2b211c', cut: 'corto', top: '#3d5268', legs: '#5a5652', shoe: '#e8e2d8' },
  { id: 'bimba', h: 0.7, fem: true, kid: true, skin: '#deb193', hair: '#6b4226', cut: 'codini', top: '#d9a441', legs: '#5f7488', shoe: '#efe9df' },
  { id: 'nonno', h: 1.0, skin: '#d8ab8f', hair: '#c9c4bb', cut: 'corto', top: '#6c7355', legs: '#77695a', shoe: '#4a3527', old: true }
];

export class Person {
  constructor(f) {
    this.f = f; const s = this.s = f.h, R = this.root = new THREE.Group(), skin = cloth(f.skin, { roughness: 0.62 }), top = cloth(f.top), leg = cloth(f.legs), hair = cloth(f.hair, { roughness: 0.7 }), shoe = cloth(f.shoe, { roughness: 0.55 }), dark = cloth('#2a1d18', { roughness: 0.35 }), F = f.fem, K = f.kid;
    this.blob = shade(0.62, 0.62); R.add(this.blob); const B = this.body = joint(R); B.scale.setScalar(s);
    const w = K ? 0.88 : 1, H = this.hips = joint(B);
    put(H, loft([[-0.12, 0.06, 0.06], [-0.085, 0.13 * w, 0.105], [0, (F ? 0.168 : 0.158) * w, 0.122, 0, -0.008], [0.035, (F ? 0.142 : 0.138) * w, 0.1], [0.07, 0.11 * w, 0.08], [0.1, 0.05, 0.04]]), leg);
    const T = this.spine = joint(H, 0, 0.08, 0), sw = this.sw = (F ? 0.14 : 0.166) * (K ? 0.86 : 1);
    put(T, loft(F ? [[-0.07, 0.1, 0.08], [-0.055, 0.158 * w, 0.122], [0.05, 0.138 * w, 0.108], [0.13, 0.128 * w, 0.1], [0.24, 0.146 * w, K ? 0.104 : 0.124, 0, K ? 0 : 0.012], [0.34, 0.155 * w, 0.108], [0.4, 0.142 * w, 0.088], [0.445, 0.085, 0.064], [0.468, 0.054, 0.052], [0.472, 0.02, 0.02]] : [[-0.07, 0.1, 0.08], [-0.055, 0.162, 0.12], [0.06, 0.158, 0.114], [0.2, 0.168, 0.12], [0.32, 0.182, 0.118], [0.4, 0.168, 0.094], [0.445, 0.098, 0.068], [0.47, 0.06, 0.056], [0.476, 0.02, 0.02]], 26), top);
    put(T, loft([[0.4, 0.05, 0.05], [0.47, 0.046, 0.047, 0, 0.004], [0.56, 0.044, 0.046, 0, 0.012]], 16), skin);
    this.eyes = []; const N = this.head = joint(T, 0, 0.512, 0.008), hs = K ? 1.24 : 1; N.scale.setScalar(hs);
    put(N, loft([[-0.018, 0.018, 0.02, 0, 0.05], [-0.01, 0.034, 0.04, 0, 0.042], [0.02, 0.054, 0.066, 0, 0.026], [0.07, 0.068, 0.083, 0, 0.014], [0.12, 0.074, 0.092, 0, 0.004], [0.17, 0.069, 0.087, 0, -0.002], [0.205, 0.048, 0.062, 0, -0.006], [0.222, 0.016, 0.02, 0, -0.008]], 26), skin);
    put(N, egg(0.0105, 0.017, 0.014, 12), skin, 0, 0.074, 0.098, -0.25); for (const a of [-1, 1]) { this.eyes.push(put(N, egg(0.0075, 0.0085, 0.005, 10), dark, a * 0.029, 0.098, 0.0885)); put(N, egg(0.014, 0.0026, 0.004, 10), hair, a * 0.029, 0.117, 0.09, 0, a * 0.3, a * -0.12); put(N, egg(0.009, 0.02, 0.014, 12), skin, a * 0.073, 0.088, 0.002); }
    { const m = new THREE.TorusGeometry(0.022, 0.0022, 8, 18, 1.5); m.rotateZ(-PI / 2 - 0.75); put(N, m, cloth('#a8604f'), 0, 0.066, 0.0855, 0.12); }
    // capelli: calotta che rientra nella testa sotto l'attaccatura
    { const long = f.cut !== 'corto', g = loft([[0.02, 0.05, 0.05, 0, -0.03], [0.05, 0.071, 0.082, 0, -0.012], [0.1, 0.082, 0.099, 0, -0.003], [0.15, 0.083, 0.1, 0, -0.004], [0.2, 0.066, 0.083, 0, -0.007], [0.232, 0.034, 0.045, 0, -0.01], [0.242, 0.01, 0.012, 0, -0.01]], 40, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), line = z > 0.035 ? 0.158 : z > -0.02 ? mix(long ? 0.075 : 0.1, 0.158, clamp((z + 0.02) / 0.055, 0, 1)) : long ? 0.03 : 0.045, k = clamp((line - y) / 0.018, 0, 1); p.setXYZ(i, x * (1 - 0.24 * k), y, z * (1 - 0.24 * k)); } g.computeVertexNormals(); put(N, g, hair); }
    if (f.cut === 'chignon') { put(N, egg(0.046, 0.042, 0.04), hair, 0, 0.155, -0.118); put(N, egg(0.05, 0.05, 0.03), hair, 0, 0.12, -0.085); }
    if (f.cut === 'codini') for (const a of [-1, 1]) { put(N, loft([[0.02, 0.012, 0.012], [0, 0.026, 0.024], [-0.05, 0.03, 0.026], [-0.1, 0.02, 0.018], [-0.12, 0.004, 0.004]], 14), hair, a * 0.088, 0.13, -0.035, 0, 0, a * 0.32); put(N, egg(0.014, 0.014, 0.014, 10), top, a * 0.082, 0.143, -0.034); }
    if (f.old) { put(N, egg(0.034, 0.011, 0.012), hair, 0, 0.055, 0.092); const m = cloth('#3c3029', { roughness: 0.3 }); for (const a of [-1, 1]) { put(N, new THREE.TorusGeometry(0.019, 0.0018, 8, 24), m, a * 0.03, 0.097, 0.098); put(N, egg(0.0014, 0.0014, 0.045, 8), m, a * 0.066, 0.1, 0.05, 0, a * -0.2); } }
    this.arms = [-1, 1].map(a => { const A = joint(T, a * sw, 0.366, 0); put(A, loft([[0.05, 0.012, 0.014], [0.036, 0.036, 0.042], [0, 0.048, 0.054], [-0.09, 0.046, 0.05], [-0.2, 0.041, 0.043], [-0.27, 0.041, 0.042], [-0.3, 0.03, 0.032], [-0.308, 0.01, 0.01]], 16), top); const E = joint(A, 0, -0.27, 0); put(E, loft([[0.038, 0.012, 0.012], [0.026, 0.034, 0.035], [0, 0.041, 0.042], [-0.1, 0.036, 0.037], [-0.215, 0.03, 0.031], [-0.222, 0.018, 0.018]], 16), top);
      put(E, loft([[-0.2, 0.018, 0.02], [-0.24, 0.017, 0.021], [-0.27, 0.017, 0.032], [-0.31, 0.015, 0.034], [-0.35, 0.011, 0.026], [-0.368, 0.004, 0.012]], 14), skin); put(E, egg(0.009, 0.03, 0.01, 10), skin, 0, -0.28, 0.034, 0.5); return { up: A, low: E, side: a }; });
    this.legs = [-1, 1].map(a => { const A = joint(H, a * 0.082 * w, -0.02, 0), W = f.wide; put(A, loft([[0.07, 0.02, 0.03], [0.045, 0.066, 0.08], [0, 0.086, 0.098], [-0.1, 0.083, 0.092], [-0.25, W ? 0.078 : 0.068, W ? 0.082 : 0.074], [-0.42, W ? 0.07 : 0.056, W ? 0.074 : 0.06], [-0.465, 0.034, 0.036], [-0.475, 0.01, 0.01]], 18), leg); const E = joint(A, 0, -0.42, 0); put(E, loft([[0.052, 0.012, 0.012], [0.036, 0.046, 0.048], [0, W ? 0.07 : 0.056, W ? 0.074 : 0.06], [-0.12, W ? 0.072 : 0.055, W ? 0.076 : 0.06, 0, -0.006], [-0.3, W ? 0.074 : 0.046, W ? 0.082 : 0.05], [-0.4, W ? 0.076 : 0.045, W ? 0.088 : 0.05], [-0.404, 0.03, 0.03]], 18), leg);
      const Q = joint(E, 0, -0.42, 0), g = egg(0.041, 0.05, 0.122, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); p.setY(i, Math.max(-0.034, y * (z > 0.02 ? 1 - z * 3.4 : 1))); } g.computeVertexNormals(); put(Q, g, shoe, 0, -0.034, 0.052); put(Q, loft([[-0.03, 0.033, 0.036], [0.05, 0.03, 0.032]], 14), shoe); return { up: A, low: E, foot: Q, side: a }; });
    // oggetti in mano
    const bk = this.book = joint(T, 0, 0.13, 0.36); { const c = cloth('#8d3b2c'), pg = cloth('#f3ecdd'); for (const a of [-1, 1]) { const g = joint(bk, 0, 0, 0); g.rotation.set(-0.95, a * 0.28, 0); const o = put(g, new THREE.BoxGeometry(0.13, 0.19, 0.006), c, a * 0.066, 0, 0); void o; put(g, new THREE.BoxGeometry(0.122, 0.178, 0.012), pg, a * 0.062, 0, 0.008); } } bk.visible = false;
    const cup = this.cup = joint(this.arms[1].low, 0, -0.31, 0.055); put(cup, new THREE.CylinderGeometry(0.036, 0.03, 0.08, 20), cloth('#efe8da', { roughness: 0.35 })); cup.rotation.x = PI / 2 - 0.3; cup.visible = false;
    const sp = this.spoon = joint(this.arms[1].low, 0, -0.3, 0.02); put(sp, new THREE.CylinderGeometry(0.006, 0.006, 0.26, 10), cloth('#a9794a'), 0, -0.05, 0.02); sp.rotation.x = 0.55; sp.visible = false;
    this.P = Person.stand(); this.phase = 0; this.t = Math.random() * 20;
  }
  /** posa: altezza del bacino, inclinazioni, mani rispetto alle spalle e piedi rispetto al bacino (in metri a figura intera) */
  static stand(o = {}) { return { y: 0.93, tilt: 0, lean: 0.02, roll: 0, hx: 0.04, hy: 0, aly: -0.545, alz: 0.05, alr: 0.13, ary: -0.545, arz: 0.05, arr: 0.13, fly: 0, flz: -0.01, fry: 0, frz: 0.02, open: 0.03, ...o }; }
  /** porta il corpo verso la posa `G`, con andatura `v` in m/s */
  pose(G, dt, v = 0, snap = false) {
    const P = this.P, k = snap ? 1 : 1 - Math.exp(-dt * 6.5), s = this.s; this.t += dt; const br = Math.sin(this.t * 1.7) * 0.004;
    for (const q in P) P[q] += ((G[q] ?? 0) - P[q]) * k;
    let { y, fly, flz, fry, frz, alz, arz, aly, ary, lean } = P; const go = this.go = mix(this.go || 0, v > 0.02 ? 1 : 0, snap ? 1 : 1 - Math.exp(-dt * 9));
    if (go > 0.01) {
      const st = 0.3 + 0.16 * Math.min(1, v), u = v / s; this.phase = (this.phase + dt * Math.max(0.35, u) / (2 * st)) % 1;
      const foot = f => { f %= 1; return f < 0.5 ? [0, mix(st, -st, f * 2) / 2 * 1.0] : [Math.sin((f - 0.5) * 2 * PI) * 0.085, mix(-st, st, (1 - Math.cos((f - 0.5) * 2 * PI)) / 2) / 2]; };
      const [ay, az] = foot(this.phase), [by, bz] = foot(this.phase + 0.5); fly = mix(fly, ay, go); flz = mix(flz, az, go); fry = mix(fry, by, go); frz = mix(frz, bz, go); y = mix(y, 0.905 + 0.016 * Math.cos(this.phase * 4 * PI), go); lean += 0.035 * go; const sw = Math.sin(this.phase * 2 * PI + 0.9) * 0.15 * go; alz += -sw; arz += sw; aly += 0.02 * go; ary += 0.02 * go;
    }
    this.hips.position.y = y + 0.02; this.hips.rotation.set(P.tilt, 0, P.roll); this.spine.rotation.set(lean + br, 0, 0); this.spine.scale.set(1, 1 + br * 0.6, 1); this.head.rotation.set(P.hx, P.hy, 0, 'YXZ');
    for (const [L, fy, fz] of [[this.legs[0], fly, flz], [this.legs[1], fry, frz]]) { const a = P.tilt < -1 ? reach(L.up, L.low, 0.42, 0.42, -0.83 + fy, fz, 1) : reach(L.up, L.low, 0.42, 0.42, fy + 0.078 - y, fz, 1); L.up.rotation.z = L.side * P.open; L.foot.rotation.x = P.tilt < -1 ? 0.5 : -a + clamp(fy * 1.6, 0, 0.5) * (go > 0.3 ? 1 : 0); }
    for (const [A, ay, az, r] of [[this.arms[0], aly, alz, P.alr], [this.arms[1], ary, arz, P.arr]]) { const a = reach(A.up, A.low, 0.27, 0.3, ay, az, -1); void a; A.up.rotation.z = A.side * r; }
    const h = (y * s) < 0.2 ? 1 : clamp(1.15 - y * 0.35, 0.5, 1); this.blob.material.opacity = 0.42 * h * (P.tilt < -0.8 || this.up > 0.1 ? 0 : 1); this.blob.scale.setScalar(s);
  }
}

/** occhi chiusi quando si dorme */
export const blink = (body, shut) => { for (const e of body.eyes) e.scale.y = shut ? 0.18 : 1; };

export const DOGS = [{ id: 'cane1', kind: 'dog', L: 0.4, B: 0.21, r: 0.112, fur: '#c99a5f', light: '#e6cda3', ear: '#a87945' }, { id: 'cane2', kind: 'dog', L: 0.25, B: 0.15, r: 0.085, fur: '#efe8dc', light: '#fbf7ef', ear: '#7a4a2c' }];
export const CATS = [{ id: 'gatto1', kind: 'cat', L: 0.205, B: 0.125, r: 0.06, fur: '#82817f', light: '#d9d6d0', ear: '#6f6e6c' }, { id: 'gatto2', kind: 'cat', L: 0.205, B: 0.125, r: 0.06, fur: '#c9803f', light: '#f0dcc0', ear: '#b56f33' }];

export class Pet {
  constructor(f) {
    this.f = f; const { L, B, r } = f, cat = f.kind === 'cat', fur = cloth(f.fur), light = cloth(f.light), ear = cloth(f.ear), dark = cloth('#1d1512', { roughness: 0.3 }), R = this.root = new THREE.Group(); this.s = L / 0.4;
    this.blob = shade(r * 5, B * 4.2); R.add(this.blob); const b = this.body = joint(R), q = B / 0.21, m = cat ? 0.95 : 1;
    const long = (secs, mt, p = b, ...a) => { const g = loft(secs, 22); g.rotateX(PI / 2); return put(p, g, mt, ...a); }; // sezioni lungo z: [z, larghezza, altezza, 0, -alto]
    long([[-0.31 * q, r * 0.2, r * 0.25], [-0.295 * q, r * 0.6, r * 0.66], [-0.21 * q, r * 0.9, r * 1.02], [-0.05 * q, r * 0.82 * m, r * 0.9, 0, -r * 0.02], [0.1 * q, r * 0.94, r * 1.1, 0, r * 0.1], [0.22 * q, r * 0.88, r * 1.12, 0, r * 0.06], [0.3 * q, r * 0.6, r * 0.8, 0, -r * 0.08], [0.33 * q, r * 0.2, r * 0.3, 0, -r * 0.1]], fur);
    put(b, egg(r * 0.62, r * 0.8, r * 0.5), light, 0, -r * 0.12, 0.285 * q, 0.2);
    const N = this.neck = joint(b, 0, r * 0.45, 0.24 * q), nl = this.nl = cat ? 0.075 : L * 0.4; put(N, loft([[-0.05 * q, r * 0.5, r * 0.55], [0, r * 0.68, r * 0.76], [nl * 0.6, r * 0.54, r * 0.6], [nl, r * 0.46, r * 0.5], [nl + 0.02, r * 0.2, r * 0.2]], 18), fur);
    const H = this.head = joint(N, 0, nl, 0), u = cat ? 0.05 : r * 0.62;
    if (cat) {
      put(H, egg(u, u * 0.88, u * 0.95, 22), fur, 0, u * 0.35, u * 0.25); put(H, egg(u * 0.42, u * 0.3, u * 0.3), light, 0, u * 0.08, u * 1.05); put(H, egg(u * 0.1, u * 0.07, u * 0.07, 10), cloth('#c98378'), 0, u * 0.24, u * 1.33);
      for (const a of [-1, 1]) { const g = new THREE.ConeGeometry(u * 0.4, u * 0.8, 14); g.scale(1, 1, 0.45); put(H, g, fur, a * u * 0.56, u * 1.25, u * 0.1, -0.05, a * 0.35, -a * 0.24); put(H, egg(u * 0.15, u * 0.19, u * 0.08, 12), cloth('#b9c26a', { roughness: 0.2 }), a * u * 0.4, u * 0.48, u * 1.1, 0, a * 0.35).userData.eye = 1; put(H, egg(u * 0.05, u * 0.15, u * 0.05, 10), dark, a * u * 0.415, u * 0.48, u * 1.17).userData.eye = 1; }
    } else {
      put(H, egg(u * 0.95, u * 0.88, u * 1.1, 22), fur, 0, u * 0.35, u * 0.35); long([[0, u * 0.62, u * 0.6], [u * 0.8, u * 0.5, u * 0.46], [u * 1.35, u * 0.42, u * 0.36], [u * 1.5, u * 0.2, u * 0.18]], light, H, 0, u * 0.12, u * 0.75); put(H, egg(u * 0.2, u * 0.15, u * 0.14, 12), dark, 0, u * 0.36, u * 2.2);
      for (const a of [-1, 1]) { put(H, egg(u * 0.2, u * 0.72, u * 0.42), ear, a * u * 0.98, u * 0.2, u * 0.1, 0.12, 0, a * 0.2); put(H, egg(u * 0.12, u * 0.13, u * 0.08, 12), dark, a * u * 0.42, u * 0.58, u * 1.3).userData.eye = 1; }
    }
    this.eyes = H.children.filter(o => o.userData.eye); const l1 = this.l1 = L * 0.52, l2 = this.l2 = L * 0.52, z0 = this.z0 = 0.2 * q, t = cat ? 0.017 : r * 0.36;
    this.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, e]) => { const A = joint(b, a * r * 0.56, -r * 0.3, e * z0), k = e < 0 ? 1.5 : 1.15; put(A, loft([[t * 1.5, t * 0.5, t * 0.6], [t * 0.8, t * 1.2, t * 1.5 * k], [0, t * 1.35, t * 1.75 * k], [-l1 * 0.6, t * 1.05, t * 1.2], [-l1, t * 0.82, t * 0.86], [-l1 - t * 0.6, t * 0.3, t * 0.3]], 14), fur); const E = joint(A, 0, -l1, 0); put(E, loft([[t * 0.6, t * 0.3, t * 0.3], [0, t * 0.82, t * 0.86], [-l2 * 0.5, t * 0.66, t * 0.7], [-l2 * 0.95, t * 0.7, t * 0.74]], 14), fur); const Q = joint(E, 0, -l2, 0); put(Q, egg(t * 0.92, t * 0.62, t * 1.35, 12), light, 0, t * 0.1, t * 0.5); return { up: A, low: E, foot: Q, e, a }; });
    this.tail = []; let par = b, n = cat ? 9 : 6, l = cat ? 0.036 : L * 0.12; for (let i = 0; i < n; i++) { const j = joint(par, 0, i ? l : r * 0.35, i ? 0 : -0.28 * q), w = (cat ? 0.0135 : r * 0.2) * (1 - i / n * (cat ? 0.25 : 0.62)); put(j, new THREE.CapsuleGeometry(w, l, 4, 12), fur, 0, l * 0.5, 0); this.tail.push(j); par = j; }
    this.P = Pet.poses(f).stand; this.phase = 0; this.t = Math.random() * 20; this.wag = 0;
  }
  static poses({ L, B, r, kind }) { const cat = kind === 'cat', Y = L * 1.0 + r * 0.3; return {
    stand: { y: Y, p: 0, roll: 0, n: cat ? 0.7 : 0.55, h: cat ? -0.7 : -0.5, hy: 0, ff: 0, fy: 0, bf: 0, tl: cat ? -0.35 : -1.5, tc: cat ? 0.09 : 0.14 },
    sit: { y: B * 0.56 + L * 0.42 + r * 0.25, p: -0.66, roll: 0, n: cat ? 0.95 : 0.75, h: cat ? -0.25 : -0.05, hy: 0, ff: -B * 0.1, fy: 0, bf: B * 0.62, tl: -1.35, tc: cat ? 0.02 : 0.02 },
    lie: { y: r * 1.02, p: 0, roll: 0, n: cat ? 0.75 : 0.6, h: cat ? -0.75 : -0.55, hy: 0, ff: L * 0.98, fy: 0, bf: L * 0.42, tl: -1.75, tc: 0.01 },
    sleep: { y: r * 0.98, p: 0, roll: 0.16, n: 1.5, h: -1.05, hy: 0.35, ff: L * 0.98, fy: 0, bf: L * 0.42, tl: -1.85, tc: 0.02 }
  }; }
  pose(G, dt, v = 0, snap = false) {
    const P = this.P, k = snap ? 1 : 1 - Math.exp(-dt * 6), { L, r, kind } = this.f, cat = kind === 'cat'; this.t += dt; for (const q in P) P[q] += (G[q] - P[q]) * k; const go = this.go = mix(this.go || 0, v > 0.02 ? 1 : 0, snap ? 1 : 1 - Math.exp(-dt * 9)), st = L * 0.62;
    if (go > 0.01) this.phase = (this.phase + dt * Math.max(0.25, v) / (2 * st)) % 1;
    const b = this.body, y = P.y + (go > 0.01 ? Math.cos(this.phase * 4 * PI) * L * 0.018 * go : 0) + Math.sin(this.t * 2) * 0.0015; b.position.y = y; b.rotation.set(P.p, 0, P.roll); const c = Math.cos(P.p), s = Math.sin(P.p), pad = (cat ? 0.017 : r * 0.36) * 0.5;
    for (const l of this.legs) {
      const jy = -r * 0.3, jz = l.e * this.z0; let wy = pad - y - (jy * c - jz * s), wz = l.e * this.z0 + (l.e > 0 ? P.ff : P.bf) - (jy * s + jz * c);
      if (go > 0.01) { const f = (this.phase + (l.a * l.e > 0 ? 0 : 0.5)) % 1; wz += (f < 0.5 ? mix(st, -st, f * 2) : mix(-st, st, (1 - Math.cos((f - 0.5) * 2 * PI)) / 2)) / 2 * go; wy += f < 0.5 ? 0 : Math.sin((f - 0.5) * 2 * PI) * L * 0.2 * go; }
      const a = reach(l.up, l.low, this.l1, this.l2, wy * c + wz * s, -wy * s + wz * c, l.e > 0 ? -1 : 1); l.foot.rotation.x = -a - P.p;
    }
    this.neck.rotation.set(P.n - P.p * 0.55, P.hy * 0.4, 0); this.head.rotation.set(P.h, P.hy * 0.6, 0, 'YXZ');
    this.tail.forEach((j, i) => { if (!i) j.rotation.set(P.tl - P.p, 0, Math.sin(this.t * (cat ? 1.4 : 11)) * (cat ? 0.12 : 0.45 * this.wag)); else j.rotation.set(P.tc * (cat ? Math.sin(i * 0.7 + this.t * 0.8) * 2.2 : 1), 0, Math.sin(this.t * (cat ? 1.4 : 11) - i * 0.5) * (cat ? 0.09 : 0.1 * this.wag)); });
    this.blob.material.opacity = this.up > 0.05 ? 0 : 0.42;
  }
}
