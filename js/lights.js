// Illuminazione: dati, disposizione dei faretti, posizione del sole, applique, atmosfere.
import * as THREE from 'three';
import { Kit, materials, cyl, disc, lathe, bar, ball, torus, dbl } from './furniture.js';
import { mat } from './textures.js';
import { inside, edgeDist, bbox } from './geom.js';

const { PI, sin, cos } = Math, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = PI / 180;
/** tono: [paralume acceso, luce diretta] */
export const TONES = { calda: ['#ffd6a0', '#ffdcb4'], neutra: ['#fff0d8', '#fff0dc'], fredda: ['#e8f0ff', '#eaf1ff'] };
export const toneOf = t => TONES[t] || (t && t[0] === '#' ? [t, t] : TONES.calda);
/** colori per le strisce LED */
export const LEDS = [['#ff5a4d', 'rosso'], ['#ff9a3d', 'arancione'], ['#ffd84d', 'giallo'], ['#5fe08a', 'verde'], ['#4fd6e8', 'turchese'], ['#5b8cff', 'blu'], ['#a879ff', 'viola'], ['#ff7ac8', 'rosa']];
export const FLUSH = ['disco', 'anello', 'cubi', 'cupolina'];
export const APPLIQUE = [['cilindro', 'Su e giù', 0.09, 0.24], ['globo', 'Globo', 0.16, 0.24], ['paralume', 'Con paralume', 0.2, 0.3], ['conchiglia', 'In gesso', 0.28, 0.16], ['braccio', 'Con braccio', 0.18, 0.34], ['barra', 'A barra', 0.5, 0.07]];
export const SPOTS = [['incasso', 'A incasso'], ['quadro', 'Quadrati'], ['cilindro', 'A cilindro']];
export const BEAMS = { stretto: 0.24, medio: 0.4, largo: 0.66 };
export const LED = [['cove', 'Lungo il soffitto'], ['skirt', 'Sul battiscopa'], ['furn', 'Sotto i mobili'], ['back', 'Dietro TV e testiera']];

/** n faretti ben distribuiti: griglia dove la stanza e' regolare, altrimenti zone equivalenti */
export function layout(poly, n) {
  if (!n) return []; const b = bbox(poly), long = b.w >= b.d, near = (x, z) => inside(poly, x, z) && edgeDist(poly, x, z) > 0.3; let best = null, S = 1e9;
  for (let q = 1; q <= n; q++) if (n % q === 0) { const r = n / q, A = (long ? b.w : b.d) / q, B = (long ? b.d : b.w) / r, s = Math.abs(Math.log(A / B)); if (s < S) { S = s; best = [q, r]; } }
  const [q, r] = best, grid = []; for (let i = 0; i < q; i++) for (let j = 0; j < r; j++) { const u = (i + 0.5) / q, v = (j + 0.5) / r; grid.push(long ? [b.x0 + u * b.w, b.z0 + v * b.d] : [b.x0 + v * b.w, b.z0 + u * b.d]); } if (grid.every(p => near(...p))) return grid;
  const P = []; for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { const x = b.x0 + (i + 0.5) * b.w / 40, z = b.z0 + (j + 0.5) * b.d / 40; if (near(x, z)) P.push([x, z]); } if (!P.length) return [];
  let C = [P[0]]; const D = (a, c) => (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2; while (C.length < Math.min(n, P.length)) C.push(P.reduce((m, p) => { const d = Math.min(...C.map(c => D(p, c))); return d > m[1] ? [p, d] : m; }, [P[0], -1])[0]);
  for (let t = 0; t < 14; t++) { const g = C.map(() => [0, 0, 0]); for (const p of P) { let k = 0; C.forEach((c, i) => { if (D(p, c) < D(p, C[k])) k = i; }); g[k][0] += p[0]; g[k][1] += p[1]; g[k][2]++; } C = g.map((c, i) => c[2] ? [c[0] / c[2], c[1] / c[2]] : C[i]); } return C.map(c => near(...c) ? c : P.reduce((m, p) => D(p, c) < D(m, c) ? p : m));
}
/** il punto del soffitto piu' lontano dalle altre lampade */
export function gap(poly, taken) { const b = bbox(poly); let best = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2], S = -1; for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const x = b.x0 + b.w * i / 16, z = b.z0 + b.d * j / 16; if (!inside(poly, x, z)) continue; const s = Math.min(edgeDist(poly, x, z) * 1.7, ...taken.map(([u, v]) => Math.hypot(u - x, v - z))); if (s > S) { S = s; best = [Math.round(x * 100) / 100, Math.round(z * 100) / 100]; } } return best; }

/* ---------- sole (latitudine dell'Italia centrale) ---------- */
export const SEASONS = { inverno: -23.4, mezza: 0, estate: 23.4 }, WINDS = [['N', 'Nord', 0], ['NE', 'Nord-est', 45], ['E', 'Est', 90], ['SE', 'Sud-est', 135], ['S', 'Sud', 180], ['SO', 'Sud-ovest', 225], ['O', 'Ovest', 270], ['NO', 'Nord-ovest', 315]];
const LAT = 42 * RAD, tilt = s => (SEASONS[s] ?? 0) * RAD;
/** alba e tramonto in ora solare, arrotondati al quarto d'ora */
export function daylight(season) { const h = Math.acos(clamp(-Math.tan(LAT) * Math.tan(tilt(season)), -1, 1)) / RAD / 15; return [Math.ceil((12 - h) * 4) / 4, Math.floor((12 + h) * 4) / 4]; }
/** altezza e azimut (da nord, in senso orario) in radianti */
export function sunAt(hour, season) { const H = (hour - 12) * 15 * RAD, d = tilt(season), el = Math.asin(sin(LAT) * sin(d) + cos(LAT) * cos(d) * cos(H)); return { el, az: Math.atan2(-sin(H) * cos(d), sin(d) * cos(LAT) - cos(d) * sin(LAT) * cos(H)) }; }
/** colori e forza della luce naturale secondo l'altezza del sole */
export function daytime(el) { const e = el / RAD, t = clamp(e / 28, 0, 1), k = (a, b, u) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), u).getHexString(); return { power: 0.25 + 0.75 * clamp(e / 18, 0, 1), sky: 0.4 + 0.6 * clamp((e + 2) / 20, 0, 1), sun: t < 0.35 ? k('#ff9a52', '#ffd09a', t / 0.35) : k('#ffd09a', '#fff1dc', (t - 0.35) / 0.65), tint: k('#ffb88a', '#ffffff', clamp(e / 16, 0, 1)) }; }

/** rettangoli liberi da porte e finestre nella fascia y0-y1 di una parete */
export function panes(L, y0, y1, holes) { const X = [-L / 2, L / 2]; for (const h of holes) X.push(h.x - h.w / 2 - 0.06, h.x + h.w / 2 + 0.06); X.sort((a, b) => a - b); const R = []; for (let i = 0; i + 1 < X.length; i++) { const a = Math.max(-L / 2, X[i]), b = Math.min(L / 2, X[i + 1]), m = (a + b) / 2; if (b - a < 0.01) continue; let Y = [[y0, y1]]; for (const h of holes) if (Math.abs(m - h.x) < h.w / 2 + 0.06) Y = Y.flatMap(([p, q]) => [[p, Math.min(q, h.y0 - 0.06)], [Math.max(p, h.y1 + 0.06), q]].filter(([c, d]) => d - c > 0.01)); for (const [p, q] of Y) R.push([a, p, b, q]); } return R; }
/** geometria piana fatta di rettangoli [x0, y0, x1, y1]; uv(x, y) dice quale punto della sfumatura usare */
export function patches(list, uv) { const P = [], U = []; for (const [a, b, c, d] of list) for (const [x, y] of [[a, b], [c, b], [c, d], [a, b], [c, d], [a, d]]) { P.push(x, y, 0); U.push(...uv(x, y)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; }
/** alone sul pavimento attorno a un mobile, tagliato sul contorno della stanza */
export function pool(poly, x, z, rot, w, d) {
  const c = cos(rot), s = sin(rot), loc = ([px, pz]) => [(px - x) * c - (pz - z) * s, (px - x) * s + (pz - z) * c]; let Q = poly.map(loc);
  for (const [ax, sg, lim] of [[0, 1, w / 2], [0, -1, w / 2], [1, 1, d / 2], [1, -1, d / 2]]) { const O = []; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length], a = lim - sg * p[ax], b = lim - sg * q[ax]; if (a >= 0) O.push(p); if (a * b < 0) { const t = a / (a - b); O.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); Q = O; if (Q.length < 3) return null; }
  const g = new THREE.ShapeGeometry(new THREE.Shape(Q.map(([u, v]) => new THREE.Vector2(u, -v)))), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / d + 0.5); return g;
}

/* ---------- applique ---------- */
/** base a y=0, appoggiata alla parete z=0 */
export function applique(form, w, h, s, metal, shade) {
  const k = new Kit(), M = materials(s), m = metal ? mat(metal) : M.metal, G = M.glow, R = w / 2;
  if (form === 'globo') { k.add(cyl(0.045, 0.045, 0.02, 32), m, 0, h * 0.25, 0.01, PI / 2); k.add(bar([0, h * 0.25, 0.01], [0, h * 0.25, 0.1], 0.009), m); k.add(cyl(0.03, 0.03, 0.04, 24), m, 0, h * 0.3, 0.1); k.add(ball(R * 0.92, 32), G, 0, h - R, 0.1); }
  else if (form === 'paralume') { k.add(cyl(0.04, 0.04, 0.018, 32), m, 0, h * 0.3, 0.009, PI / 2); k.add(bar([0, h * 0.3, 0.01], [0, h * 0.3, 0.115], 0.007), m); k.add(bar([0, h * 0.12, 0.115], [0, h * 0.6, 0.115], 0.007), m); k.add(lathe([[R, 0], [R * 0.72, h * 0.55]], 44), dbl(mat(shade || ['linen', '#f1e6d2'])), 0, h * 0.45, 0.115); k.add(ball(0.035, 18), G, 0, h * 0.62, 0.115); }
  else if (form === 'conchiglia') { const g = new THREE.SphereGeometry(R, 36, 14, 0, PI, PI / 2, PI / 2); g.scale(1, h / R, 0.72); k.add(g, dbl(mat(shade || ['matte', '#f4f0e8'])), 0, h, 0.001); k.box(w * 0.86, 0.006, 0.075, G, 0, h - 0.022, 0.045, 0.002); }
  else if (form === 'braccio') { k.box(0.05, 0.14, 0.018, m, 0, h * 0.12, 0.009, 0.006); k.add(bar([0, h * 0.32, 0.018], [0, h * 0.72, 0.2], 0.008), m); k.add(bar([0, h * 0.72, 0.2], [0, h * 0.8, 0.36], 0.008), m); k.add(lathe([[R, 0], [R * 0.86, 0.05], [0.03, 0.12], [0, 0.125]], 40), dbl(shade ? mat(shade) : m), 0, h * 0.62, 0.36); k.add(ball(0.035, 18), G, 0, h * 0.67, 0.36); }
  else if (form === 'barra') { k.box(0.1, h, 0.02, m, 0, 0, 0.01, 0.005); k.add(bar([0, h / 2, 0.02], [0, h / 2, 0.08], 0.008), m); k.box(w, 0.03, 0.035, m, 0, h / 2 - 0.005, 0.085, 0.008); k.box(w * 0.96, 0.012, 0.026, G, 0, h / 2 - 0.018, 0.085, 0.004); }
  else { k.box(0.05, h * 0.4, 0.03, m, 0, h * 0.3, 0.015, 0.006); k.add(cyl(R, R, h, 36), m, 0, h / 2, 0.03 + R); for (const y of [-0.001, h + 0.001]) k.add(cyl(R * 0.8, R * 0.8, 0.004, 32), G, 0, y, 0.03 + R); }
  return k.done();
}
/** plafoniere: (k, stile, materiali) con il soffitto a y=0 */
export const PLAFONI = {
  disco(k, s, M) { k.add(cyl(0.23, 0.23, 0.05, 60), M.metal, 0, -0.025, 0); k.add(lathe([[0, -0.085], [0.15, -0.078], [0.205, -0.055], [0.212, -0.03]], 60), M.glow); },
  anello(k, s, M) { k.add(cyl(0.08, 0.08, 0.035, 40), M.metal, 0, -0.018, 0); for (const a of [0, PI / 2]) k.box(0.6, 0.012, 0.02, M.metal, 0, -0.04, 0, 0.003, a); k.add(torus(0.3, 0.026), M.metal, 0, -0.055, 0, PI / 2); k.add(torus(0.3, 0.02), M.glow, 0, -0.07, 0, PI / 2); },
  cubi(k, s, M) { k.box(0.62, 0.03, 0.12, M.metal, 0, -0.03, 0, 0.005); for (const x of [-0.22, 0, 0.22]) { k.box(0.1, 0.1, 0.1, M.metal, x, -0.13, 0, 0.006); k.box(0.08, 0.006, 0.08, M.glow, x, -0.135, 0, 0.002); } },
  cupolina(k, s, M) { k.add(cyl(0.06, 0.06, 0.03, 36), M.metal, 0, -0.015, 0); k.add(bar([0, -0.02, 0], [0, -0.09, 0], 0.012), M.metal); k.add(lathe([[0.2, -0.2], [0.19, -0.14], [0.11, -0.09], [0, -0.08]], 52), dbl(M.altFlat)); k.add(ball(0.055, 22), M.glow, 0, -0.155, 0); }
};
/** corpo di un faretto, soffitto a y=0 */
export function spotBody(k, form, x, y, z) { const m = mat(['matte', '#f2efe8']), d = mat(['metal', '#1f1e1e']), G = mat(['glow', '#ffd6a0']); if (form === 'quadro') { k.box(0.1, 0.006, 0.1, m, x, y - 0.007, z, 0.002); k.box(0.066, 0.004, 0.066, G, x, y - 0.011, z, 0.001); } else if (form === 'cilindro') { k.add(cyl(0.045, 0.045, 0.12, 28), d, x, y - 0.06, z); k.add(cyl(0.034, 0.034, 0.004, 24), G, x, y - 0.122, z); } else { k.add(torus(0.046, 0.008), m, x, y - 0.004, z, PI / 2); k.add(cyl(0.042, 0.042, 0.006, 24), G, x, y - 0.005, z); } }

/* ---------- atmosfere ---------- */
/** per ogni gruppo di lampade: intensita' (0 = spenta); gruppi: alto, punti, piano (terra, tavolo, parete), lavoro (cucina, specchio), led */
export const SCENES = [
  ['tutto', 'Tutto acceso', { tone: null, alto: 1, punti: 1, piano: 1, lavoro: 1, led: 1 }], ['relax', 'Relax', { tone: 'calda', alto: 0, punti: 0, piano: 0.9, lavoro: 0.4, led: 0.8 }], ['cena', 'Cena', { tone: 'calda', alto: 0.75, punti: 0.25, piano: 0.5, lavoro: 0.3, led: 0.6 }],
  ['film', 'Film', { tone: 'calda', alto: 0, punti: 0, piano: 0.3, lavoro: 0, led: 0.7 }], ['lavoro', 'Lavoro', { tone: 'neutra', alto: 1.25, punti: 1.2, piano: 1, lavoro: 1.2, led: 0.5 }], ['notte', 'Soffusa', { tone: 'calda', alto: 0, punti: 0, piano: 0.2, lavoro: 0, led: 0.25 }]
];
/** sfumatura per la luce radente delle strisce: piena in basso, nulla in alto */
let grad = null; export function wash() { if (grad) return grad; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'); for (let y = 0; y < 128; y++) { const t = y / 127, v = Math.round(255 * t * t * t); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 4, 1); } grad = new THREE.CanvasTexture(c); return grad; }
let glow = null; export function halo() { if (glow) return glow; const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N), E = 0.24 * N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = Math.max(0, E - Math.min(x, N - 1 - x)), v = Math.max(0, E - Math.min(y, N - 1 - y)), t = Math.max(0, 1 - Math.hypot(u, v) / E), o = (y * N + x) * 4; I.data[o] = I.data[o + 1] = I.data[o + 2] = 255 * t * t; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); glow = new THREE.CanvasTexture(c); return glow; }
