// Scale e vani scala. Sono ingombri come i pilastri, con in piu' `st`: 'rampa', 'chio' (chiocciola) o 'vano' (l'apertura al piano di sopra).
// `w` e' la lunghezza della rampa, `d` la larghezza, `fl` inverte il verso di salita. Una scala a chiocciola e' tonda.
import * as THREE from 'three';
import { mat } from './textures.js';
import { Kit, cyl, bar } from './furniture.js';
import { ring } from './pilastri.js';

const PI = Math.PI, FLAT = { rampa: [[1.6, 7], [0.6, 2.4]], chio: [[1.2, 2.6], [1.2, 2.6]] };
export const START = { rampa: { w: 3.6, d: 0.9 }, chio: { w: 1.6, d: 1.6, round: 1 } };
export const limits = q => FLAT[q.round ? 'chio' : 'rampa'];
export const nameOf = q => q.st === 'vano' ? 'Vano scala' : q.round ? 'Scala a chiocciola' : 'Scala';
const from = (q, u, v) => { const c = Math.cos(q.rot || 0), s = Math.sin(q.rot || 0); return [q.x + u * c + v * s, q.z - u * s + v * c]; };
/** verso di salita lungo la rampa: +1 o -1 */
const dir = q => q.fl ? -1 : 1, TURNS = 300 / 180 * PI;
/** spazio da lasciare libero: davanti al primo gradino, o allo sbarco se e' il vano di sopra */
export const landing = q => { if (q.round) return null; const e = dir(q) * (q.st === 'vano' ? 1 : -1), [x, z] = from(q, e * (q.w / 2 + 0.4), 0); return { x, z, rot: q.rot || 0, w: 0.8, d: q.d }; };

/** segno di pianta: { ring, lines: [[a, b]], arrow: [punti] }, nelle coordinate della scala */
export function drawing(q) {
  const lines = [], r = q.w / 2; if (q.round) { const n = 13, c = 0.12 * r; for (let i = 0; i <= n; i++) { const a = i / n * TURNS * dir(q); lines.push([from(q, Math.cos(a) * c, Math.sin(a) * c), from(q, Math.cos(a) * r, Math.sin(a) * r)]); } const arc = Array.from({ length: 15 }, (_, i) => { const a = (0.04 + i / 14 * 0.88) * TURNS * dir(q); return from(q, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62); }); return { ring: ring(q), lines, arrow: tip(arc, r * 0.2) }; }
  const n = Math.max(5, Math.round(q.w / 0.26)); for (let i = 1; i < n; i++) { const u = -r + i * q.w / n; lines.push([from(q, u, -q.d / 2), from(q, u, q.d / 2)]); } const D = dir(q); return { ring: ring(q), lines, arrow: tip([from(q, -D * (r - 0.12), 0), from(q, D * (r - 0.12), 0)], Math.min(0.16, q.d * 0.2)) };
}
/** aggiunge la punta in fondo alla linea */
const tip = (p, s) => { const e = p[p.length - 1], b = p[p.length - 2], L = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, u = [(e[0] - b[0]) / L, (e[1] - b[1]) / L]; return [...p, [e[0] - u[0] * s - u[1] * s * 0.7, e[1] - u[1] * s + u[0] * s * 0.7], e, [e[0] - u[0] * s + u[1] * s * 0.7, e[1] - u[1] * s - u[0] * s * 0.7]]; };

/* ---------- in 3D ---------- */
const spoke = (r0, r1, a0, a1, h) => { const s = new THREE.Shape(); s.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; s.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); } s.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(PI / 2); return g; };
/** gradini, struttura e corrimano; il piede e' a y */
function flight(K, q, H, wood, iron, y = 0, rail = true) {
  const D = dir(q), n = Math.round(H / 0.175), s = H / n; if (q.round) { const r = q.w / 2, up = D * TURNS / n, on = []; K.add(cyl(0.05, 0.05, H + (rail ? 0.9 : 0), 24), iron, 0, y + (H + (rail ? 0.9 : 0)) / 2, 0);
    for (let i = 0; i < n - 1; i++) { const a = i * up; K.add(spoke(0.04, r - 0.02, Math.min(a, a + up * 1.12), Math.max(a, a + up * 1.12), 0.045), wood, 0, y + (i + 1) * s, 0); const m = a + up / 2, p = [Math.cos(m) * (r - 0.05), y + (i + 1) * s, Math.sin(m) * (r - 0.05)]; on.push([p[0], p[1] + 0.92, p[2]]); if (rail) K.add(cyl(0.009, 0.009, 0.92, 8), iron, p[0], p[1] + 0.46, p[2]); }
    if (rail) for (let i = 1; i < on.length; i++) K.add(bar(on[i - 1], on[i], 0.02), iron); return; }
  const t = q.w / n, X = i => D * (-q.w / 2 + i * t); for (let i = 0; i < n - 1; i++) K.box(t + 0.03, 0.045, q.d - 0.06, wood, X(i + 0.5), y + (i + 1) * s - 0.045, 0, 0.006);
  const L = Math.hypot(q.w, H), a = Math.atan2(H, D * q.w); for (const e of [-1, 1]) { const g = new THREE.BoxGeometry(L - 0.12, 0.2, 0.035); K.add(g, iron, 0, y + H / 2 - 0.1, e * (q.d / 2 - 0.0175), 0, 0, a); }
  if (!rail) return; const z = q.d / 2 - 0.018, P = i => [X(i + 0.5), y + (i + 1) * s, z]; for (let i = 0; i < n - 1; i += 1) { const p = P(i); K.add(cyl(0.008, 0.008, 0.9, 8), iron, p[0], p[1] + 0.45, p[2]); } const b = P(0), c = P(n - 2); b[1] += 0.92; c[1] += 0.92; K.add(bar(b, c, 0.022), wood);
}
/** segna l'apertura e ne azzera la profondita': dentro, e solo li', si vede sotto il pavimento senza doverlo tagliare */
const MARKED = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }, below = m => { const c = m.clone(); Object.assign(c, MARKED, { transparent: true }); return c; };
const VERT = 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', hollow = () => [
  new THREE.ShaderMaterial({ colorWrite: false, depthWrite: false, transparent: true, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp, vertexShader: VERT, fragmentShader: 'void main(){gl_FragColor=vec4(0.);}' }),
  new THREE.ShaderMaterial({ colorWrite: false, transparent: true, depthFunc: THREE.AlwaysDepth, ...MARKED, vertexShader: VERT, fragmentShader: 'void main(){gl_FragDepth=1.;gl_FragColor=vec4(0.);}' })];
export function model(q, H, M) {
  const G = new THREE.Group(), iron = mat(['metal', '#26282a']), wood = M.wood; if (q.st !== 'vano') { const K = new Kit(); flight(K, q, H, wood, iron); G.add(K.done()); return G; }
  const w = q.w, d = q.d, r = w / 2, deep = 2.7, flat = q.round ? new THREE.CircleGeometry(r, 48) : new THREE.PlaneGeometry(w, d); flat.rotateX(-PI / 2); hollow().forEach((m, i) => { const lid = new THREE.Mesh(flat, m); lid.position.y = 0.012; lid.renderOrder = 4 + i; lid.raycast = () => {}; G.add(lid); });
  // il pozzo: pareti viste da dentro, fondo in ombra e la scala che scende
  const wall = new THREE.MeshLambertMaterial({ color: '#b9b0a3', side: 1 }), dark = new THREE.MeshLambertMaterial({ color: '#6d5f52' }), pit = new THREE.Mesh(q.round ? new THREE.CylinderGeometry(r, r, deep, 48, 1, true) : new THREE.BoxGeometry(w, deep, d), wall); pit.position.y = -deep / 2; const low = new THREE.Mesh(flat.clone(), dark); low.position.y = -deep + 0.01; const K = new Kit(); flight(K, { ...q, w: q.w - 0.02, d: q.d - 0.02 }, deep, wood, iron, -deep, false); const under = K.done(); for (const m of [pit, low, ...under.children]) { m.material = below(m.material); m.renderOrder = 6; m.castShadow = false; m.receiveShadow = false; m.raycast = () => {}; } G.add(pit, low, under);
  // parapetto su tutti i lati tranne lo sbarco
  const R = new Kit(), D = dir(q), post = (x, z) => R.add(cyl(0.013, 0.013, 1, 12), iron, x, 0.5, z), run = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.12)); R.add(bar([a[0], 1, a[1]], [b[0], 1, b[1]], 0.02), wood); R.add(bar([a[0], 0.06, a[1]], [b[0], 0.06, b[1]], 0.01), iron); for (let i = 0; i <= n; i++) post(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); };
  if (q.round) { const N = 20, at = i => { const a = (TURNS + (2 * PI - TURNS) * 1.02 + i / N * TURNS * 0.96) * D; return [Math.cos(a) * r, Math.sin(a) * r]; }; for (let i = 0; i < N; i++) run(at(i), at(i + 1)); } else { const e = -D * r; run([e, -d / 2], [e, d / 2]); run([-r, d / 2], [r, d / 2]); run([-r, -d / 2], [r, -d / 2]); }
  G.add(R.done()); return G;
}
