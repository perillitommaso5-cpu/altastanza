// Cuscini con pieghe vere: la forma viene da una simulazione del tessuto (cuscini-dati.js) e si adatta alla misura chiesta.
// Come soft() di furniture.js: centro nell'origine, uv in metri. w, h, d sono l'ingombro esatto.
import * as THREE from 'three';
import { FORME } from './cuscini-dati.js';

const read = (t, A) => new A(Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer), open = new Map();
function shape(n) {
  if (!open.has(n)) { const f = FORME[n]; open.set(n, { p: read(f.p, Int16Array), n: read(f.n, Int8Array), u: read(f.u, Uint8Array), i: read(f.i, Uint16Array), s: f.s.map(t => read(t, Int16Array)), c: f.c }); }
  return open.get(n);
}
/** nella simulazione i cuscini sono sdraiati: la seduta resta cosi', gli altri si alzano in piedi. `turn` li gira di mezzo giro, perche' due vicini non siano uguali */
const pose = (n, turn) => { const s = turn ? -1 : 1; return n === 'seduta' ? (x, y, z) => [x * s, z, -y * s] : (x, y, z) => [x * s, y, z * s]; };
/** n: 'seduta', 'schiena' o 'piccolo' */
export function cushion(n, w, h, d, turn = false) {
  const f = shape(n), P = pose(n, turn), N = f.p.length / 3, p = new Float32Array(N * 3), q = new Float32Array(N * 3), u = new Float32Array(N * 2), K = 1 / 65000, flat = n === 'seduta', D = flat ? [w, d, h] : [w, h, d];
  for (let i = 0; i < N; i++) {
    const [x, y, z] = P(f.p[i * 3] * K, f.p[i * 3 + 1] * K, f.p[i * 3 + 2] * K); p.set([x * w, y * h, z * d], i * 3);
    const m = P(f.n[i * 3], f.n[i * 3 + 1], f.n[i * 3 + 2]), a = m[0] / w, b = m[1] / h, c = m[2] / d, l = Math.hypot(a, b, c) || 1; q.set([a / l, b / l, c / l], i * 3);
    const [A, B] = i < f.c[0] ? [1, 2] : i < f.c[1] ? [0, 2] : [0, 1]; u.set([f.u[i * 2] / 255 * D[A], f.u[i * 2 + 1] / 255 * D[B]], i * 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(new THREE.BufferAttribute(f.i, 1)); return g;
}
/** i due cordoncini lungo le cuciture dello stesso cuscino */
export function piping(n, w, h, d, turn = false, r = 0.0035) {
  const P = pose(n, turn); return shape(n).s.map(s => { const l = []; for (let i = 0; i < s.length; i += 3) { const [x, y, z] = P(s[i] / 65000, s[i + 1] / 65000, s[i + 2] / 65000); l.push(new THREE.Vector3(x * w, y * h, z * d)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l, true), l.length * 2, r, 5, true), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2 * (w + (n === 'seduta' ? d : h)), u.getY(i) * 6.28 * r); return g; });
}
/** quota del piano di un cuscino di seduta gia' costruito: serve a chi ci si appoggia sopra */
export function top(g) { const p = g.attributes.position, n = g.attributes.normal, l = []; for (let i = 0; i < p.count; i++) if (n.getY(i) > 0.2) l.push([p.getX(i), p.getY(i), p.getZ(i)]); return (x, z) => { let s = 0, t = 0; for (const q of l) { const e = Math.exp(-((q[0] - x) ** 2 + (q[2] - z) ** 2) / 0.0012) + 1e-9; s += e; t += e * q[1]; } return t / s; }; }
