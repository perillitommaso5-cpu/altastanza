// Materiali procedurali: ogni texture e' disegnata qui, nessuna immagine esterna.
import * as THREE from 'three';
import { dress, setSharp } from './veri.js';
import { get as ownDef, image as ownImage, module as ownModule } from './materie.js';

/* rumore ripetibile sul bordo */
function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PERM = (() => { const r = rng(7), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
function noise(x, y, px, py) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (a, b) => PERM[((((a % px) + px) % px) * 251 + (((b % py) + py) % py) * 7919) & 65535];
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
function fbm(x, y, px, py, o = 4) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, px, py); n += a; a *= 0.5; x *= 2; y *= 2; px *= 2; py *= 2; } return s / n; }
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function paint(w, h, f) {
  const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const p = f(x / w, y / h); if (p.length) { d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; } else d[i] = d[i + 1] = d[i + 2] = p; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
const gray = f => (x, y) => { const v = f(x, y) * 255; return [v, v, v]; };
let ANISO = 8; export const setAniso = n => { ANISO = Math.min(8, n); setSharp(ANISO); };
const cache = new Map(), used = new Map(); let gen = 0;
const memo = (k, f) => { used.set(k, gen); if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
/** a ogni cambio di stile libera colori e materiali che non servono da due cambi: con tante palette la memoria crescerebbe senza fine */
export function sweep() {
  gen++; for (const [k, g] of used) { if (gen - g < 3 || !/^(M|f|m|wood|T)/.test(k)) continue; const v = cache.get(k); cache.delete(k); used.delete(k); if (!v) continue; if (v.isMaterial) { if (v.map) v.map.dispose(); v.dispose(); } else if (v.isTexture) v.dispose(); }
}
function tex(c, metres, srgb) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metres[0], 1 / (metres[1] || metres[0]));
  t.anisotropy = ANISO; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- disegni di base ---------- */
const grain = () => memo('grain', () => { // venatura in scala di grigi, fibra lungo v
  const N = 512, a = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, warp = fbm(u * 3, v * 2, 3, 2, 3) * 1.4, ring = 0.5 + 0.5 * Math.sin((u * 7 + warp * 1.6) * Math.PI * 2);
    const fine = fbm(u * 90, v * 4, 90, 4, 3), pore = noise(u * 200, v * 14, 200, 14);
    a[y * N + x] = 0.5 * ring + 0.38 * fine + (pore > 0.8 ? -0.22 : 0.06);
  }
  return a;
});
function woodCanvas(color, contrast = 1) {
  return memo('wood' + color + contrast, () => {
    const g = grain(), b = hex(color), N = 512, c = canvas(N), x = c.getContext('2d'), im = x.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { const k = 1 + (g[i] - 0.45) * 0.42 * contrast; im.data[i * 4] = b[0] * k; im.data[i * 4 + 1] = b[1] * (k - (1 - k) * 0.12); im.data[i * 4 + 2] = b[2] * (k - (1 - k) * 0.3); im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); return c;
  });
}
const BUMPS = {
  linen: [256, 0.16, (u, v) => { const a = Math.sin(u * Math.PI * 2 * 48), b = Math.sin(v * Math.PI * 2 * 48); return 0.5 + 0.22 * a * b + 0.3 * (noise(u * 48, v * 8, 48, 8) - 0.5) + 0.3 * (noise(u * 8, v * 48, 8, 48) - 0.5); }],
  boucle: [512, 0.2, (u, v) => { const w = fbm(u * 10, v * 10, 10, 10, 2) * 0.05, n = noise((u + w) * 44, (v + w) * 44, 44, 44), m = noise(u * 88, v * 88, 88, 88); return Math.min(1, Math.abs(n - 0.5) * 1.5 + m * 0.42); }],
  velvet: [256, 0.5, (u, v) => 0.4 + 0.3 * fbm(u * 6, v * 6, 6, 6, 3) + 0.12 * noise(u * 120, v * 120, 120, 120)],
  leather: [512, 0.35, (u, v) => { const n = Math.abs(noise(u * 46, v * 46, 46, 46) - 0.5) + Math.abs(noise(u * 92, v * 92, 92, 92) - 0.5) * 0.6; return Math.min(1, 0.35 + n) - 0.25 * fbm(u * 5, v * 5, 5, 5, 3); }],
  plaster: [512, 1.6, (u, v) => 0.5 * fbm(u * 8, v * 8, 8, 8, 5) + 0.5 * fbm(u * 40, v * 40, 40, 40, 3)]
};
const bump = k => memo('b' + k, () => { const [n, m, f] = BUMPS[k]; return tex(paint(n, n, gray(f)), [m]); });

function fabricMap(kind, color) {
  return memo('f' + kind + color, () => {
    const b = hex(color), [n, m, f] = BUMPS[kind], amp = { linen: 0.5, boucle: 0.42, velvet: 0.3, leather: 0.45 }[kind];
    return tex(paint(n, n, (u, v) => { const k = 1 + (f(u, v) - 0.5) * amp; return [b[0] * k, b[1] * k, b[2] * k]; }), [m], true);
  });
}
function marbleMap(color, vein, m = 1.4, dens = 1) {
  return memo('m' + color + vein + m, () => {
    const b = hex(color), w = hex(vein), N = 512;
    return tex(paint(N, N, (u, v) => {
      const q = fbm(u * 3, v * 3, 3, 3, 4), r = fbm(u * 4 + q * 1.7, v * 4 + q * 2.3, 4, 4, 5);
      let k = Math.pow(1 - Math.min(1, Math.abs(r - 0.5) * 9), 3) * 0.75 * dens + Math.pow(1 - Math.min(1, Math.abs(fbm(u * 7 + q, v * 7, 7, 7, 4) - 0.52) * 16), 3) * 0.3;
      k = Math.min(1, k + (q - 0.5) * 0.18); return [0, 1, 2].map(i => b[i] + (w[i] - b[i]) * Math.max(0, k));
    }), [m], true);
  });
}

/* ---------- pavimenti ---------- */
function floorPlanks(color, herring, contrast) {
  const N = 1536, T = herring ? 2.4 : 3.0, c = canvas(N), g = c.getContext('2d'), wc = woodCanvas(color, contrast), r = rng(11), px = N / T;
  const plank = (x, y, w, h, vert) => {
    for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) {
      if (x + ox > N || y + oy > N || x + ox + w < 0 || y + oy + h < 0) continue;
      g.save(); g.beginPath(); g.rect(x + ox, y + oy, w, h); g.clip(); g.translate(x + ox, y + oy);
      if (!vert) { g.translate(w, 0); g.rotate(Math.PI / 2); }
      const L = Math.max(w, h), S = Math.min(w, h), sx = plank.s * 380, sy = plank.t * 200; g.drawImage(wc, sx, sy, 130, 300, 0, 0, S, L);
      g.fillStyle = plank.l > 0 ? `rgba(255,240,215,${plank.l})` : `rgba(30,14,4,${-plank.l})`; g.fillRect(0, 0, S, L);
      g.strokeStyle = 'rgba(25,14,6,.42)'; g.lineWidth = 1.6; g.strokeRect(0, 0, S, L); g.restore();
    }
  };
  const roll = () => { plank.s = r(); plank.t = r(); plank.l = (r() - 0.55) * 0.26; };
  if (herring) {
    const n = 6, cell = N / 24;
    for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) {
      const m = (((i - j) % 12) + 12) % 12;
      if (m === 0) { roll(); plank(i * cell, j * cell, n * cell, cell, false); }
      if (m === 11) { roll(); plank(i * cell, j * cell, cell, n * cell, true); }
    }
  } else {
    const cols = 16, w = N / cols;
    for (let i = 0; i < cols; i++) { let y = r() * N, end = y + N; const cut = y + N * (0.42 + r() * 0.2); roll(); plank(i * w, y, w, cut - y, true); roll(); plank(i * w, cut, w, end - cut, true); }
  }
  const t = tex(c, [T], true); if (herring) t.rotation = Math.PI / 4; void px; return t;
}
function floorTiles(color, vein, size) {
  const N = 1024, c = canvas(N), g = c.getContext('2d'), src = marbleMap(color, vein, 1.4).image, r = rng(5);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.save(); g.translate(i * 512 + 256, j * 512 + 256); g.rotate(Math.floor(r() * 4) * Math.PI / 2); g.drawImage(src, -256, -256); g.restore(); }
  g.strokeStyle = 'rgba(60,50,45,.35)'; g.lineWidth = 2; for (const p of [0, 512]) { g.strokeRect(p, -5, 512, N + 10); g.strokeRect(-5, p, N + 10, 512); }
  return tex(c, [size * 2], true);
}
function concreteMap(color) { const b = hex(color); return tex(paint(768, 768, (u, v) => { const k = 0.86 + 0.26 * fbm(u * 4, v * 4, 4, 4, 6) + 0.05 * (noise(u * 200, v * 200, 200, 200) - 0.5); return [b[0] * k, b[1] * k, b[2] * k]; }), [3.2], true); }
function brickMaps(color) {
  const W = 1024, H = 1024, rows = 16, cols = 5, b = hex(color), r = rng(3), tone = Array.from({ length: rows * cols }, () => 0.72 + r() * 0.5), hue = tone.map(() => r());
  const at = (u, v) => { const y = v * rows, j = Math.floor(y), x = u * cols + (j % 2) / 2, i = Math.floor(x) % cols, w = (fbm(u * 60, v * 60, 60, 60, 2) - 0.5) * 0.09; const e = Math.min((x % 1) + w * 0.35, 1 - (x % 1) + w * 0.35) * 3.4, f = Math.min((y % 1) + w, 1 - (y % 1) + w); return [Math.min(1, Math.max(0, Math.min(e, f) * 9 - 0.55)), j * cols + i]; };
  return [tex(paint(W, H, (u, v) => { const [k, i] = at(u, v), n = 0.82 + 0.36 * fbm(u * 40, v * 40, 40, 40, 4), t = tone[i] * n, h = hue[i] * 22; const m = 178 * n; return [m + (b[0] * t - m) * k, m * 0.95 + ((b[1] + h) * t - m * 0.95) * k, m * 0.89 + ((b[2] + h) * t - m * 0.89) * k]; }), [1.25, 1.12], true),
    tex(paint(512, 512, gray((u, v) => at(u, v)[0] * 0.8 + 0.2 * noise(u * 90, v * 90, 90, 90))), [1.25, 1.12])];
}

// piastrelle verticali smaltate a mano
function zelligeMaps(color) {
  const cols = 10, rows = 4, b = hex(color), r = rng(19), t = Array.from({ length: 40 }, () => [0.86 + r() * 0.26, r() * 6, r() * 6]);
  const at = (u, v) => { const x = u * cols, y = v * rows + (Math.floor(x) % 2) * 0.5, i = Math.floor(x) + cols * (Math.floor(y) % rows), fx = x % 1, fy = y % 1; return [Math.min(1, Math.min(fx, 1 - fx) * 14, Math.min(fy, 1 - fy) * 42), t[i], fx, fy]; };
  return [tex(paint(512, 512, (u, v) => { const [e, q, fx, fy] = at(u, v), k = q[0] * (0.94 + 0.12 * noise(fx * 2 + q[1], fy * 5 + q[2], 64, 64)); return b.map(c => (c * 0.55 + 70) * (1 - e) + Math.min(255, c * k) * e); }), [0.8, 0.96], true), tex(paint(512, 512, gray((u, v) => { const [e, q, fx, fy] = at(u, v); return e * (0.62 + 0.3 * noise(fx * 2 + q[1], fy * 4 + q[2], 64, 64)); })), [0.8, 0.96])];
}

/* ---------- superfici degli stili storici, naturali e dal mondo ---------- */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = c => `rgb(${c.map(v => Math.max(0, Math.min(255, v | 0))).join()})`, lum = c => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
/** segno tono su tono: piu' chiaro sui fondi scuri, piu' scuro sui chiari */
const ink = (c, t = 0.24) => lum(c) < 0.5 ? mix(c, [255, 236, 200], t) : mix(c, [70, 50, 35], t);
function draw(px, m, f, srgb = true) { const c = canvas(px, Math.round(px * (m[1] || m[0]) / m[0])), g = c.getContext('2d'); f(g, c.width, c.height); return tex(c, m, srgb); }
function speckle(g, W, H, amt, seed = 4) { const im = g.getImageData(0, 0, W, H), d = im.data; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const k = 1 - amt / 2 + amt * fbm(x / W * 7 + seed, y / H * 7, 7, 7, 5); d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } g.putImageData(im, 0, 0); }
const wrap = (g, W, H, f) => { for (const x of [-W, 0, W]) for (const y of [-H, 0, H]) { g.save(); g.translate(x, y); f(); g.restore(); } };
const petal = (g, x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -w, l, 0); g.quadraticCurveTo(l * 0.5, w, 0, 0); g.fill(); g.restore(); };
const bloom = (g, x, y, R, c1, c2, n = 6) => { g.fillStyle = c1; for (let i = 0; i < n; i++) petal(g, x, y, i * 2 * Math.PI / n + x, R, R * 0.5); g.fillStyle = c2; g.beginPath(); g.arc(x, y, R * 0.24, 0, 7); g.fill(); };
const PAPER = {
  damasco: [0.5, 0.84, (g, W, H, b) => { const a = css(ink(b, 0.2)), c = css(ink(b, 0.32)), bg = css(b); g.lineCap = 'round'; // maglia a goccia con un fiore di loto al centro
    const drop = (X, Y, k) => { g.beginPath(); g.moveTo(X, Y - H * 0.25 * k); g.bezierCurveTo(X + W * 0.1 * k, Y - H * 0.14 * k, X + W * 0.27 * k, Y - H * 0.08 * k, X + W * 0.25 * k, Y + H * 0.03 * k); g.bezierCurveTo(X + W * 0.24 * k, Y + H * 0.14 * k, X + W * 0.08 * k, Y + H * 0.16 * k, X, Y + H * 0.25 * k); g.bezierCurveTo(X - W * 0.08 * k, Y + H * 0.16 * k, X - W * 0.24 * k, Y + H * 0.14 * k, X - W * 0.25 * k, Y + H * 0.03 * k); g.bezierCurveTo(X - W * 0.27 * k, Y - H * 0.08 * k, X - W * 0.1 * k, Y - H * 0.14 * k, X, Y - H * 0.25 * k); };
    for (const [X, Y] of [[W / 2, H / 2], [0, 0], [W, 0], [0, H], [W, H]]) { g.strokeStyle = a; g.lineWidth = W * 0.035; drop(X, Y, 0.95); g.stroke(); g.lineWidth = W * 0.008; drop(X, Y, 0.8); g.stroke(); g.fillStyle = a; drop(X, Y, 0.62); g.fill(); g.fillStyle = bg; drop(X, Y + H * 0.01, 0.44); g.fill(); g.fillStyle = c; drop(X, Y + H * 0.012, 0.3); g.fill(); for (const q of [-1, 1]) { g.beginPath(); g.ellipse(X + q * W * 0.075, Y + H * 0.055, W * 0.022, H * 0.035, -q * 0.7, 0, 7); g.fill(); } g.beginPath(); g.arc(X, Y - H * 0.262, W * 0.03, 0, 7); g.fill(); } }],
  floreale: [0.9, 0.9, (g, W, H, b) => { const r = rng(31), l = css(ink(b, 0.36)), p = [[...mix(b, [214, 120, 110], 0.62)], [...mix(b, [236, 200, 140], 0.6)], [...mix(b, [130, 120, 170], 0.5)]]; const F = Array.from({ length: 21 }, (_, i) => [(i * 0.618 % 1) * W, (i + 0.5) / 21 * H, W * (0.03 + r() * 0.025), i % 3, r() * 6]); wrap(g, W, H, () => { for (const [x, y, R, i, a] of F) { g.fillStyle = l; g.strokeStyle = l; g.lineWidth = W * 0.004; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R, y + R * 2, x + Math.cos(a) * R, y + R * 3.4); g.stroke(); for (const q of [0.5, 2.5]) petal(g, x + R * 0.45, y + R * 1.7, q, R * 1.5, R * 0.42); for (const [k, t] of [[1, 0], [0.66, 0.16], [0.36, 0.34]]) bloom(g, x, y, R * 1.25 * k, css(ink(p[i], t)), css(ink(p[i], 0.5)), 8); } }); }],
  morris: [0.8, 0.8, (g, W, H, b) => { g.lineCap = 'round'; const a = css(ink(b, 0.28)), c = css(ink(b, 0.45)); wrap(g, W, H, () => { for (const [ox, s] of [[W * 0.25, 1], [W * 0.75, -1]]) { g.strokeStyle = a; g.lineWidth = W * 0.012; g.beginPath(); for (let i = 0; i <= 60; i++) { const y = i / 60 * H, x = ox + s * Math.sin(i / 60 * 2 * Math.PI) * W * 0.11; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); for (let i = 0; i < 9; i++) { const y = (i + 0.5) / 9 * H, x = ox + s * Math.sin(y / H * 2 * Math.PI) * W * 0.11; g.fillStyle = i % 3 ? a : c; petal(g, x, y, (i % 2 ? 0.5 : Math.PI - 0.5), W * 0.17, W * 0.05); if (i % 3 === 1) bloom(g, x + (i % 2 ? -1 : 1) * W * 0.09, y, W * 0.055, c, css(b), 8); } } }); }],
  righe: [0.4, 0.4, (g, W, H, b) => { g.fillStyle = css(ink(b, 0.13)); g.fillRect(0, 0, W * 0.5, H); g.fillStyle = css(ink(b, 0.3)); g.fillRect(W * 0.03, 0, W * 0.012, H); g.fillRect(W * 0.46, 0, W * 0.012, H); }],
  palme: [1.3, 1.3, (g, W, H, b) => { const r = rng(8), F = Array.from({ length: 15 }, (_, i) => [(i * 0.618 % 1) * W, (i + 0.5) / 15 * H, r() * 6.3, 0.15 + r() * 0.13, i]); wrap(g, W, H, () => { for (const [x, y, a, l, i] of F) { const c = ink(b, 0.16 + (i % 3) * 0.13); g.fillStyle = g.strokeStyle = css(c); g.lineWidth = W * 0.004; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * W * 1.4, y + Math.sin(a) * l * W * 1.4); g.stroke(); for (let q = 1; q < 11; q++) for (const s of [-1, 1]) petal(g, x + Math.cos(a) * l * W * q * 0.128, y + Math.sin(a) * l * W * q * 0.128, a + s * (1.1 - q * 0.05), l * W * (0.62 - Math.abs(q - 5) * 0.055), W * 0.012); } }); }],
  onde: [0.7, 0.7, (g, W, H, b) => { for (const [k, t] of [[1, 0.34], [0.78, 0.1], [0.56, 0.26], [0.34, 0]]) { g.fillStyle = t ? css(ink(b, t)) : css(b); for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H], [W / 2, H / 2]]) { g.beginPath(); g.ellipse(x, y, W * 0.33 * k, H * 0.47 * k, 0, 0, 7); g.fill(); } } }],
  onda: [0.5, 0.25, (g, W, H, b) => { const R = W / 4; for (let j = -1; j < 5; j++) for (let x = -1; x < 4; x++) for (const [k, t] of [[1, 0.3], [0.84, 0], [0.66, 0.3], [0.5, 0], [0.32, 0.3]]) { g.fillStyle = t ? css(ink(b, t)) : css(b); g.beginPath(); g.arc((x + (j & 1) / 2) * R * 2, j * R / 2 + R, R * k, Math.PI, 0); g.fill(); } }],
  toile: [0.9, 0.9, (g, W, H, b) => { g.strokeStyle = g.fillStyle = css(ink(b, 0.42)); g.lineCap = 'round'; const r = rng(12); wrap(g, W, H, () => { for (const [X, Y] of [[W * 0.28, H * 0.75], [W * 0.78, H * 0.28]]) { g.lineWidth = W * 0.008; g.beginPath(); g.moveTo(X, Y); g.bezierCurveTo(X + W * 0.05, Y - H * 0.12, X - W * 0.06, Y - H * 0.2, X + W * 0.03, Y - H * 0.34); g.stroke(); for (let i = 0; i < 7; i++) { const x = X + (i % 2 ? 1 : -1) * W * (0.05 + 0.02 * (i % 3)), y = Y - H * (0.08 + i * 0.04); g.lineWidth = W * 0.004; g.beginPath(); g.moveTo(X, y + H * 0.03); g.quadraticCurveTo(x, y + H * 0.03, x + (i % 2 ? 1 : -1) * W * 0.05, y); g.stroke(); petal(g, x, y, i * 1.3, W * 0.05, W * 0.016); petal(g, x, y, i * 1.3 + 2, W * 0.05, W * 0.016); if (i % 3 === 0) bloom(g, x + (i % 2 ? 1 : -1) * W * 0.05, y, W * 0.036, css(ink(b, 0.42)), css(b), 6); } } }); void r; }]
};
const paperMap = (c, k) => { const [w, h, f] = PAPER[k] || PAPER.righe, b = hex(c); return draw(512, [w, h], (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); f(g, W, H, b); }); };
const stoneMaps = c => { const b = hex(c), r = rng(14), rows = [0.13, 0.2, 0.16, 0.22, 0.13, 0.16], R = []; let y = 0; for (const h of rows) { let x = r() * 0.2; const x0 = x; while (x < x0 + 0.999) { const w = Math.min(0.14 + r() * 0.2, x0 + 1 - x); R.push([x, y, x0 + 1 - x - w < 0.08 ? x0 + 1 - x : w, h, 0.78 + r() * 0.42, r()]); x += R[R.length - 1][2]; } y += h; }
  const at = kind => draw(kind ? 512 : 1024, [1.5, 1.5], (g, W, H) => { g.fillStyle = kind ? '#1a1a1a' : css(mix(b, [232, 222, 204], 0.6)); g.fillRect(0, 0, W, H); for (const [x, yy, w, h, t, q] of R) for (const o of [0, -1]) { g.fillStyle = kind ? `rgb(${[170, 170, 170].map(v => v * (0.8 + t * 0.2) | 0)})` : css(mix(b.map(v => v * (0.72 + t * 0.32)), q > 0.5 ? [205, 178, 140] : [150, 146, 140], 0.12 + 0.2 * Math.abs(q - 0.5))); g.beginPath(); g.roundRect((x + o) * W + 5 * W / 1024, yy * H + 5 * W / 1024, w * W - 10 * W / 1024, h * H - 10 * W / 1024, W * 0.016); g.fill(); } speckle(g, W, H, kind ? 0.9 : 0.42); }, !kind); return [at(0), at(1)]; };
const cottoMap = c => { const b = hex(c), r = rng(17); return draw(1024, [1.8, 1.8], (g, W, H) => { g.fillStyle = css(mix(b, [205, 190, 168], 0.6)); g.fillRect(0, 0, W, H); const n = 6, q = W / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const t = 0.84 + r() * 0.3; g.fillStyle = css(mix(b.map(v => v * t), [220, 170, 120], r() * 0.22)); g.beginPath(); g.roundRect(i * q + 3, j * q + 3, q - 6, q - 6, 5); g.fill(); } speckle(g, W, H, 0.34); }); };
const cementMap = (c, d) => { const b = hex(c), a = hex(d || '#4a5a66'), m = mix(b, a, 0.42); return draw(1024, [0.8, 0.8], (g, W, H) => { const n = 4, q = W / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.save(); g.translate((i + 0.5) * q, (j + 0.5) * q); g.fillStyle = css(b); g.fillRect(-q / 2, -q / 2, q, q); for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); for (const [R, col] of [[0.3, a], [0.25, b], [0.19, m], [0.09, b]]) { g.fillStyle = css(col); g.beginPath(); g.moveTo(-q / 2, -q / 2); g.arc(-q / 2, -q / 2, q * R, 0, Math.PI / 2); g.fill(); } g.restore(); } for (let k = 0; k < 8; k++) { g.fillStyle = css(k % 2 ? m : a); petal(g, 0, 0, k * Math.PI / 4, q * (k % 2 ? 0.27 : 0.46), q * (k % 2 ? 0.1 : 0.13)); } g.fillStyle = css(b); g.beginPath(); g.arc(0, 0, q * 0.07, 0, 7); g.fill(); g.strokeStyle = 'rgba(60,50,45,.3)'; g.lineWidth = 1.5; g.strokeRect(-q / 2, -q / 2, q, q); g.restore(); } speckle(g, W, H, 0.16); }); };
const checkMap = (c, d) => draw(1024, [1.6, 1.6], (g, W, H) => { const A = marbleMap(c, css2(ink(hex(c), 0.4)), 1.3).image, B = marbleMap(d || '#262524', css2(ink(hex(d || '#262524'), 0.4)), 1.3).image, q = W / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) g.drawImage((i + j) % 2 ? B : A, (i * 97 + j * 31) % 250, (j * 83 + i * 57) % 250, 256, 256, i * q, j * q, q, q); g.strokeStyle = 'rgba(50,45,40,.35)'; g.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { g.strokeRect(i * q, -2, 0, H + 4); g.strokeRect(-2, i * q, W + 4, 0); } });
const css2 = c => '#' + c.map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
const tatamiMap = (c, d) => draw(1024, [1.8, 1.8], (g, W, H) => { const b = hex(c); g.fillStyle = c; g.fillRect(0, 0, W, H); for (const [x, y, w, h, v] of [[0, 0, 1, 0.5, 0], [0, 0.5, 1, 0.5, 0]]) { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${lum(b) > 0.4 ? '60,50,20' : '240,230,190'},${0.05 + 0.09 * ((i * 37 % 10) / 10)})`; g.fillRect((x + i / 260 * w) * W, y * H, 1.4, h * H); } g.fillStyle = d || '#3c4a3c'; g.fillRect(x * W, y * H, w * W, H * 0.017); g.fillRect(x * W, (y + h) * H - H * 0.017, w * W, H * 0.017); g.fillStyle = 'rgba(20,15,8,.5)'; g.fillRect(x * W, y * H - 1, w * W, 2); g.fillRect(x * W, y * H, 2, h * H); void v; } });
const terrazzoMap = (c, d) => draw(1024, [1.5, 1.5], (g, W, H) => { const r = rng(23), C = (d || '#8d8478,#c9a27c,#4a4a48').split(','); g.fillStyle = c; g.fillRect(0, 0, W, H); const F = Array.from({ length: 700 }, () => [r() * W, r() * H, W * (0.003 + r() ** 3 * 0.016), C[r() * C.length | 0], r() * 6, r()]); wrap(g, W, H, () => { for (const [x, y, R, q, a, s] of F) { g.fillStyle = q; g.beginPath(); for (let i = 0; i < 5; i++) { const t = a + i * 1.257; g.lineTo(x + Math.cos(t) * R * (0.7 + ((i * 7 + s * 9) % 3) / 4), y + Math.sin(t) * R * (0.7 + ((i * 5 + s * 9) % 3) / 4)); } g.fill(); } }); });
const caneMaps = c => { const b = hex(c), at = bw => draw(256, [0.09, 0.09], (g, W, H) => { g.fillStyle = bw ? '#000' : css(b.map(v => v * 0.34)); g.fillRect(0, 0, W, H); g.strokeStyle = bw ? '#fff' : c; const q = W / 4; for (const [w, f] of [[q * 0.2, i => [[i * q, -2, i * q, H + 2], [-2, i * q, W + 2, i * q]]], [q * 0.26, i => [[i * q - W, 0, i * q, H], [i * q, 0, i * q - W, H]]]]) { g.lineWidth = w; for (let i = 0; i <= 8; i++) for (const [x, y, X, Y] of f(i)) { g.beginPath(); g.moveTo(x + q / 2, y); g.lineTo(X + q / 2, Y); g.stroke(); } } }, !bw); return [at(0), at(1)]; };
const brocadeMap = c => { const b = hex(c), a = css(ink(b, 0.22)); return draw(512, [0.34, 0.46], (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); PAPER.damasco[2](g, W, H, b); void a; speckle(g, W, H, 0.12); }); };

/* ---------- materiali ---------- */
const P = THREE.MeshPhysicalMaterial, S = THREE.MeshStandardMaterial;
const MAKE = {
  linen: c => dress(new P({ map: fabricMap('linen', c), bumpMap: bump('linen'), bumpScale: 0.8, roughness: 0.95, sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color(c) }), 'linen', c),
  boucle: c => dress(new P({ map: fabricMap('boucle', c, 2), bumpMap: bump('boucle'), bumpScale: 1, roughness: 1, sheen: 0.5, sheenRoughness: 0.8, sheenColor: new THREE.Color(c) }), 'boucle', c, 2),
  velvet: c => dress(new P({ map: fabricMap('velvet', c), bumpMap: bump('velvet'), bumpScale: 0.7, roughness: 0.78, sheen: 1, sheenRoughness: 0.32, sheenColor: new THREE.Color(c).lerp(new THREE.Color('#fff'), 0.35) }), 'velvet', c),
  leather: c => dress(new P({ map: fabricMap('leather', c), bumpMap: bump('leather'), bumpScale: 0.7, roughness: 0.46, clearcoat: 0.12, clearcoatRoughness: 0.5 }), 'leather', c),
  wood: c => dress(new S({ map: tex(woodCanvas(c), [0.7, 1.5], true), roughness: 0.5 }), 'wood', c),
  gloss: c => dress(new P({ map: tex(woodCanvas(c), [0.7, 1.5], true), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }), 'wood', c),
  lacquer: c => new P({ color: c, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.25 }),
  matte: c => new S({ color: c, roughness: 0.88 }),
  plaster: c => dress(new S({ color: c, roughness: 0.96, bumpMap: bump('plaster'), bumpScale: 0.35 }), 'plaster', '', 0.3),
  brass: c => new S({ color: c, metalness: 1, roughness: 0.26 }),
  metal: c => new S({ color: c, metalness: 0.75, roughness: 0.45 }),
  marble: (c, v) => new P({ map: marbleMap(c, v || '#777777'), roughness: 0.18, clearcoat: 0.5, clearcoatRoughness: 0.08 }),
  glass: c => new P({ color: c || '#ffffff', roughness: 0.04, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
  leaf: c => new S({ color: c, roughness: 0.55, side: THREE.DoubleSide }),
  glow: c => new S({ color: '#fff6e8', emissive: c || '#ffd9a0', emissiveIntensity: 0.5, roughness: 0.7, side: THREE.DoubleSide }),
  planks: (c, k) => { const m = floorPlanks(c, false, +(k || 1)); return dress(new S({ map: m, bumpMap: m, bumpScale: 0.9, roughness: 0.42 }), 'planks', c); },
  herring: (c, k) => { const m = floorPlanks(c, true, +(k || 1)); return new S({ map: m, bumpMap: m, bumpScale: 0.9, roughness: 0.38 }); },
  tiles: (c, v) => new P({ map: floorTiles(c, v, 1.0), roughness: 0.16, clearcoat: 0.4, clearcoatRoughness: 0.08 }),
  zellige: c => { const [m, b] = zelligeMaps(c); return new P({ map: m, bumpMap: b, bumpScale: 2.2, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12 }); },
  ceramic: c => new P({ color: c || '#f4f2ee', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 }),
  steel: c => new S({ color: c || '#b9bbbc', metalness: 0.9, roughness: 0.32 }),
  water: c => new P({ color: c || '#cfe3e6', roughness: 0.05, transparent: true, opacity: 0.55 }),
  paper: (c, k) => new S({ map: paperMap(c, k), roughness: 0.9 }),
  stone: c => { const [m, b] = stoneMaps(c); return new S({ map: m, bumpMap: b, bumpScale: 9, roughness: 0.95 }); },
  cotto: c => new S({ map: cottoMap(c), roughness: 0.62 }),
  cementine: (c, d) => new S({ map: cementMap(c, d), roughness: 0.5 }),
  checker: (c, d) => new P({ map: checkMap(c, d), roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.1 }),
  tatami: (c, d) => new S({ map: tatamiMap(c, d), roughness: 0.85 }),
  terrazzo: (c, d) => new P({ map: terrazzoMap(c, d), roughness: 0.28, clearcoat: 0.3, clearcoatRoughness: 0.15 }),
  carpet: c => dress(new P({ map: fabricMap('boucle', c, 2), bumpMap: bump('boucle'), bumpScale: 1.5, roughness: 1, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color(c) }), 'boucle', c, 2),
  cane: c => { const [m, b] = caneMaps(c); return new S({ map: m, bumpMap: b, bumpScale: 2, roughness: 0.75 }); },
  brocade: c => new P({ map: brocadeMap(c), bumpMap: bump('velvet'), bumpScale: 1, roughness: 0.6, sheen: 0.7, sheenRoughness: 0.4, sheenColor: new THREE.Color(c) }),
  concrete: c => new S({ map: concreteMap(c), roughness: 0.55 }),
  brick: c => { const [m, b] = brickMaps(c); return new S({ map: m, bumpMap: b, bumpScale: 7, roughness: 0.95 }); }
};
/** materiali propri: la foto arriva dopo, il colore medio subito */
const OWNED = new Map(), SHINE = { opaco: 0.88, satinato: 0.5, lucido: 0.16 };
function dressOwn(m, c, id) { const d = ownDef(id), im = d && ownImage(id); if (m.map) m.map.dispose(); m.roughness = SHINE[d && d.fin] || 0.7; m.clearcoat = d && d.fin === 'lucido' ? 0.45 : 0; m.clearcoatRoughness = 0.08; m.sheen = d && d.k === 'tessuto' ? 0.3 : 0; if (d && im) { const t = ownModule(d, im); m.map = tex(t.c, [t.w, t.h], true); m.color.set('#ffffff'); } else { m.map = null; m.color.set(c || '#b9b2a6'); } m.needsUpdate = true; }
MAKE.own = (c, id) => { const m = new P({}); dressOwn(m, c, id); m.userData.mine = id; (OWNED.has(id) ? OWNED.get(id) : OWNED.set(id, new Set()).get(id)).add([m, c]); return m; };
/** la foto e' arrivata o la scheda e' cambiata: i materiali gia' in scena si aggiornano da soli */
export function freshOwn(id, scenes = []) { for (const [m, c] of OWNED.get(id) || []) dressOwn(m, c, id); const seen = new Set(); for (const s of scenes) s.traverse(o => { for (const m of [].concat(o.material || [])) if (m.userData.mine === id && !seen.has(m)) { seen.add(m); if (![...(OWNED.get(id) || [])].some(q => q[0] === m)) { m.map = null; dressOwn(m, '#' + m.userData.hex, id); } } }); }
/** mat(['velvet','#334455']) */
export function mat(spec) {
  const [k, a, b] = spec, id = 'M' + k + (a || '') + (b || '');
  return memo(id, () => { const m = MAKE[k](a, b); m.name = k; m.userData.hex = (a || '').slice(1); return m; });
}

/* ---------- tappeti, quadri, ombre ---------- */
export function rugTexture(pattern, cols, w, d, round) {
  const px = 200, W = Math.min(1024, Math.round(w * px)), H = Math.round(W * d / w), c = canvas(W, H), g = c.getContext('2d'), s = W / w, [a, b, e] = cols;
  if (round) { g.beginPath(); g.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, 7); g.clip(); }
  g.fillStyle = a; g.fillRect(0, 0, W, H);
  const r = rng(21);
  if (pattern === 'berbero') { g.strokeStyle = b; g.lineWidth = s * 0.022; g.lineJoin = 'round'; const q = s * 0.62; for (let y = -q; y < H + q; y += q) for (let x = -q; x < W + q; x += q) { g.beginPath(); for (let i = 0; i <= 4; i++) { const t = i * Math.PI / 2; const X = x + Math.cos(t) * q / 2 + (r() - 0.5) * 5, Y = y + Math.sin(t) * q / 2 + (r() - 0.5) * 5; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); g.stroke(); } }
  if (pattern === 'persiano') {
    const box = (m, col) => { g.fillStyle = col; g.fillRect(m * s, m * s, W - 2 * m * s, H - 2 * m * s); };
    box(0.05, b); box(0.09, a); box(0.12, e); box(0.34, b); box(0.37, a);
    const flower = (x, y, R, c1, c2) => { for (let i = 0; i < 8; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 4); g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.ellipse(R * 0.55, 0, R * 0.45, R * 0.2, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = c1; g.beginPath(); g.arc(x, y, R * 0.22, 0, 7); g.fill(); };
    const nx = Math.round(w / 0.23), nz = Math.round(d / 0.23);
    for (let i = 0; i < nx; i++) for (const y of [0.23 * s, H - 0.23 * s]) flower((i + 0.5) * W / nx, y, s * 0.08, a, b);
    for (let i = 1; i < nz - 1; i++) for (const x of [0.23 * s, W - 0.23 * s]) flower(x, (i + 0.5) * H / nz, s * 0.08, a, b);
    g.save(); g.beginPath(); g.rect(0.37 * s, 0.37 * s, W - 0.74 * s, H - 0.74 * s); g.clip();
    for (let y = 0.5 * s; y < H; y += 0.27 * s) for (let x = 0.5 * s; x < W; x += 0.27 * s) flower(x, y, s * 0.06, e, b);
    for (const [k, col] of [[1, e], [0.88, a], [0.8, b], [0.55, e], [0.45, a]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 64; i++) { const t = i / 64 * Math.PI * 2, R = k * (1 + 0.1 * Math.cos(t * 8)); g.lineTo(W / 2 + Math.cos(t) * R * W * 0.2, H / 2 + Math.sin(t) * R * H * 0.28); } g.fill(); }
    flower(W / 2, H / 2, s * 0.16, b, e); g.restore();
  }
  if (pattern === 'astratto') { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? b : e; g.globalAlpha = 0.55; g.beginPath(); const x = r() * W, y = r() * H, R = (0.25 + r() * 0.3) * H; for (let k = 0; k <= 40; k++) { const t = k / 40 * Math.PI * 2, q = R * (1 + 0.28 * Math.sin(t * 2 + i) + 0.16 * Math.sin(t * 3 + i * 2)); g.lineTo(x + Math.cos(t) * q * 1.3, y + Math.sin(t) * q); } g.fill(); } g.globalAlpha = 1; }
  if (pattern === 'bordo') { g.strokeStyle = b; g.lineWidth = s * 0.05; if (round) { g.beginPath(); g.ellipse(W / 2, H / 2, W / 2 - s * 0.12, H / 2 - s * 0.12, 0, 0, 7); g.stroke(); } else g.strokeRect(s * 0.12, s * 0.12, W - s * 0.24, H - s * 0.24); }
  if (pattern === 'ventagli') { const R = s * 0.3; g.lineWidth = s * 0.014; for (let j = -1, y = 0; y < H + R * 2; j++, y += R * 0.5) for (let x = (j & 1) * R - R; x < W + R; x += R * 2) for (const [k, col] of [[1, b], [0.78, a], [0.74, e], [0.42, a], [0.38, b]]) { g.fillStyle = col; g.beginPath(); g.arc(x, y + R * 0.5, R * k, Math.PI, 0); g.fill(); } g.strokeStyle = b; g.lineWidth = s * 0.06; if (round) { g.beginPath(); g.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, 7); g.stroke(); } else g.strokeRect(0, 0, W, H); }
  if (pattern === 'consunto') { for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? b : e; g.globalAlpha = 0.05 + r() * 0.13; g.fillRect(r() * W, r() * H, s * (0.05 + r() * 0.5), s * 0.012); } g.globalAlpha = 1; }
  if (pattern === 'righe') { let x = 0, i = 0; const T = [0.3, 0.06, 0.12, 0.06, 0.3, 0.16]; while (x < W) { const t = T[i % 6] * s; g.fillStyle = [a, b, a, b, a, e][i % 6]; g.fillRect(x, 0, t + 1, H); x += t; i++; } }
  if (pattern === 'kilim') { const q = s * 0.2, n = Math.ceil(H / q); for (let j = 0; j < n; j++) { const y = j * q, k = j % 6; g.fillStyle = [b, a, e, a, b, e][k]; g.fillRect(0, y, W, q + 1); const nx = Math.round(W / (q * 1.3)), c1 = W / nx; g.fillStyle = [a, b, a, e, e, b][k]; for (let i = 0; i < nx; i++) { const x = (i + 0.5) * c1; g.beginPath(); if (k % 3 === 1) { g.moveTo(x - c1 / 2, y + q * 0.9); g.lineTo(x, y + q * 0.1); g.lineTo(x + c1 / 2, y + q * 0.9); } else { g.moveTo(x - c1 * 0.4, y + q / 2); g.lineTo(x, y + q * 0.12); g.lineTo(x + c1 * 0.4, y + q / 2); g.lineTo(x, y + q * 0.88); } g.fill(); } } }
  if (pattern === 'juta') { g.lineWidth = s * 0.012; for (let y = 0; y < H; y += s * 0.03) for (let x = 0; x < W; x += s * 0.05) { g.fillStyle = r() > 0.6 ? b : a; g.globalAlpha = 0.5; g.fillRect(x + (y / (s * 0.03) & 1) * s * 0.025, y, s * 0.045, s * 0.024); } g.globalAlpha = 1; if (round) { g.strokeStyle = e; g.lineWidth = s * 0.03; for (let R = W / 2 - s * 0.05; R > 0; R -= s * 0.3) { g.beginPath(); g.ellipse(W / 2, H / 2, R, R, 0, 0, 7); g.stroke(); } } else { g.strokeStyle = e; g.lineWidth = s * 0.09; g.strokeRect(s * 0.05, s * 0.05, W - s * 0.1, H - s * 0.1); } }
  if (pattern === 'geometrico') { const c4 = cols[3] || '#2a2826'; for (const [x, y, w1, h1, col] of [[0, 0, 0.34, 0.42, b], [0.34, 0, 0.12, 0.42, c4], [0.62, 0.12, 0.38, 0.3, e], [0, 0.62, 0.2, 0.38, e], [0.2, 0.74, 0.44, 0.1, c4], [0.72, 0.56, 0.28, 0.44, b], [0.46, 0.42, 0.16, 0.2, e]]) { g.fillStyle = col; g.fillRect(x * W, y * H, w1 * W, h1 * H); } g.fillStyle = a; g.beginPath(); g.arc(W * 0.83, H * 0.78, H * 0.13, 0, 7); g.fill(); g.strokeStyle = c4; g.lineWidth = s * 0.02; for (const [x, y, X, Y] of [[0.34, 0, 0.34, 1], [0, 0.42, 1, 0.42], [0.72, 0.42, 0.72, 1]]) { g.beginPath(); g.moveTo(x * W, y * H); g.lineTo(X * W, Y * H); g.stroke(); } }
  if (pattern === 'floreale') { g.fillStyle = b; g.fillRect(0, 0, W, H); g.fillStyle = a; g.fillRect(s * 0.2, s * 0.2, W - s * 0.4, H - s * 0.4); const dk = css(ink(hex(b), 0.35)), n = Math.round(w * d * 9); for (let i = 0; i < n; i++) { const x = s * 0.3 + (i * 0.618 % 1) * (W - s * 0.6), y = s * 0.3 + (i + 0.5) / n * (H - s * 0.6), R = s * (0.05 + r() * 0.05); g.fillStyle = b; g.globalAlpha = 0.6; for (const q of [0, 2, 4]) petal(g, x, y, q + i, R * 2.1, R * 0.5); g.globalAlpha = 1; bloom(g, x, y, R, i % 3 ? e : b, i % 3 ? a : dk, 7); } g.strokeStyle = e; g.lineWidth = s * 0.02; g.strokeRect(s * 0.15, s * 0.15, W - s * 0.3, H - s * 0.3); }
  if (pattern === 'moresco') { const q = s * 0.42; g.lineWidth = s * 0.018; g.strokeStyle = b; for (let y = 0, j = 0; y < H + q; y += q / 2, j++) for (let x = (j & 1) * q / 2; x < W + q; x += q) { g.save(); g.translate(x, y); g.fillStyle = j & 1 ? e : a; g.beginPath(); for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, R = (i % 2 ? 0.24 : 0.37) * q; g.lineTo(Math.cos(t) * R, Math.sin(t) * R); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = b; g.beginPath(); g.arc(0, 0, q * 0.07, 0, 7); g.fill(); g.restore(); } g.strokeStyle = b; g.lineWidth = s * 0.16; round ? (g.beginPath(), g.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, 7), g.stroke()) : g.strokeRect(0, 0, W, H); }
  if (pattern === 'tartan') { const q = s * 0.6; for (const [o, t, col, al] of [[0, 0.24, b, 0.55], [0.36, 0.09, e, 0.6], [0.52, 0.03, b, 0.8]]) { g.fillStyle = col; g.globalAlpha = al; for (let x = 0; x < W; x += q) g.fillRect(x + o * q, 0, t * q * 1.4, H); for (let y = 0; y < H; y += q) g.fillRect(0, y + o * q, W, t * q * 1.4); } g.globalAlpha = 1; }
  if (pattern === 'onde') { const q = s * 0.5; for (let y = -q, j = 0; y < H + q * 2; y += q / 4, j++) { g.fillStyle = [b, e, a, cols[3] || b][j % 4]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / s * 4.2) * q * 0.34); g.lineTo(W, H); g.fill(); } }
  if (pattern === 'memphis') { for (let i = 0; i < w * d * 11; i++) { const x = r() * W, y = r() * H, c1 = [b, e, cols[3] || '#222'][i % 3], t = r() * 6; g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = g.strokeStyle = c1; g.lineWidth = s * 0.026; g.lineJoin = 'round'; g.beginPath(); if (i % 4 === 0) { g.moveTo(0, 0); for (let k = 1; k < 6; k++) g.lineTo(k * s * 0.05, k % 2 ? s * 0.05 : 0); g.stroke(); } else if (i % 4 === 1) { g.arc(0, 0, s * 0.055, 0, 7); g.fill(); } else if (i % 4 === 2) { g.moveTo(0, -s * 0.08); g.lineTo(s * 0.08, s * 0.06); g.lineTo(-s * 0.08, s * 0.06); g.closePath(); g.stroke(); } else { g.arc(0, 0, s * 0.09, 0, Math.PI); g.fill(); } g.restore(); } }
  // filato
  const im = g.getImageData(0, 0, W, H), D = im.data; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const k = 0.9 + 0.2 * PERM[(y * 1543 + x * 389) & 65535] * (0.8 + 0.2 * Math.sin(y * 1.6)); D[i] *= k; D[i + 1] *= k; D[i + 2] *= k; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
}
export function artTexture(kind, cols, w, h, seed = 1) {
  const W = 512, H = Math.round(512 * h / w), c = canvas(W, H), g = c.getContext('2d'), r = rng(seed * 97 + 5), pick = () => cols[1 + Math.floor(r() * (cols.length - 1))];
  g.fillStyle = cols[0]; g.fillRect(0, 0, W, H);
  if (kind === 'campi') { let y = H * (0.1 + r() * 0.1); for (let i = 0; i < 3; i++) { const hh = H * (0.16 + r() * 0.16); g.fillStyle = cols[1 + ((i + seed) % (cols.length - 1))]; for (let k = 0; k < 26; k++) { g.globalAlpha = 0.09; g.fillRect(W * 0.09 + r() * 12, y + r() * 12, W * 0.82 - r() * 12, hh - r() * 12); } y += hh + H * 0.03; } }
  if (kind === 'forme') for (let i = 0; i < 4; i++) { g.fillStyle = cols[1 + ((i + seed) % (cols.length - 1))]; g.globalAlpha = 0.92; g.beginPath(); const x = W * (0.25 + r() * 0.5), y = H * (0.2 + r() * 0.6), R = W * (0.12 + r() * 0.2); if (i % 2) g.arc(x, y, R, Math.PI * r(), Math.PI * (1 + r())); else g.ellipse(x, y, R * 1.2, R * 0.7, r() * 3, 0, 7); g.fill(); }
  if (kind === 'segno') { g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.strokeStyle = pick(); for (let k = 0; k < 20; k++) { g.globalAlpha = 0.16; g.lineWidth = 2 + r() * 15; g.beginPath(); const o = k * 1.6; g.moveTo(W * 0.2 + o, H * (0.25 + i * 0.22) + o); g.bezierCurveTo(W * 0.45, H * (0.02 + i * 0.3) + o, W * 0.6 + o, H * (0.6 + i * 0.12), W * 0.84, H * (0.3 + i * 0.2) + o); g.stroke(); } } }
  if (kind === 'paesaggio') { const G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, cols[1]); G.addColorStop(0.55, cols[0]); g.fillStyle = G; g.fillRect(0, 0, W, H); g.fillStyle = cols[2]; g.beginPath(); g.arc(W * 0.68, H * 0.36, H * 0.09, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.fillStyle = cols[2 + (i % (cols.length - 2))]; g.globalAlpha = 0.45 + i * 0.16; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * (0.5 + i * 0.12) - H * 0.14 * fbm(x / W * 3 + seed + i * 5, i, 64, 64, 4)); g.lineTo(W, H); g.fill(); } }
  if (kind === 'raggi') { const x = W / 2, y = H; for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? cols[1] : cols[2]; g.beginPath(); g.moveTo(x, y); g.arc(x, y, H * 1.3, Math.PI + i * Math.PI / 18, Math.PI + (i + 1) * Math.PI / 18); g.fill(); } g.fillStyle = cols[0]; g.beginPath(); g.arc(x, y, H * 0.3, 0, 7); g.fill(); g.fillStyle = cols[3] || cols[1]; g.beginPath(); g.arc(x, y, H * 0.22, 0, 7); g.fill(); }
  if (kind === 'botanico') { const many = H < W * 0.95 ? 3 : 1, U = Math.min(W, H / 1.2); for (let e = 0; e < many; e++) { const X = many > 1 ? W * (0.2 + e * 0.3) : W * (0.44 + r() * 0.12); g.strokeStyle = g.fillStyle = cols[1]; g.lineWidth = 4; g.lineCap = 'round'; const B = H * 0.9, T = H * 0.14, at = t => [X + Math.sin(t * 2.4 + seed) * U * 0.07, B + (T - B) * t]; g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(...at(i / 20)); g.stroke(); const n = 6 + seed % 3; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [x, y] = at(0.2 + i / n * 0.74), l = U * (0.3 - 0.17 * i / n); g.fillStyle = i % 3 === seed % 3 ? cols[2] : cols[1]; g.globalAlpha = 0.9; petal(g, x, y, s > 0 ? -0.62 : Math.PI + 0.62, l, l * (seed % 2 ? 0.44 : 0.22)); } g.globalAlpha = 1; if (seed % 2) { const [x, y] = at(1); bloom(g, x, y, U * 0.12, cols[3], cols[2], 9); } } }
  if (kind === 'griglia') { const xs = [0, 0.18 + r() * 0.14, 0.62 + r() * 0.12, 1], ys = [0, 0.2 + r() * 0.14, 0.6 + r() * 0.16, 1]; for (const [i, j, q] of [[(seed) % 3, 0, 1], [(seed + 1) % 3, 2, 2], [(seed + 2) % 3, 1, 3]]) { g.fillStyle = cols[Math.min(q, cols.length - 1)]; g.fillRect(xs[i] * W, ys[j] * H, (xs[i + 1] - xs[i]) * W, (ys[j + 1] - ys[j]) * H); } g.fillStyle = '#201e1d'; for (const x of xs.slice(1, 3)) g.fillRect(x * W - 6, 0, 12, H); for (const y of ys.slice(1, 3)) g.fillRect(0, y * H - 6, W, 12); }
  if (kind === 'mare') { const y0 = H * 0.52, G = g.createLinearGradient(0, 0, 0, H); G.addColorStop(0, cols[1]); G.addColorStop(0.5, cols[0]); G.addColorStop(0.52, cols[1]); G.addColorStop(1, cols[2]); g.fillStyle = G; g.fillRect(0, 0, W, H); g.strokeStyle = cols[0]; for (let i = 0; i < 46; i++) { const t = r(), y = y0 + t * t * (H - y0); g.globalAlpha = 0.25 + 0.4 * r(); g.lineWidth = 1 + t * 4; const x = r() * W; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40 * t, y - 7 * t, x + 30 + 120 * t, y); g.stroke(); } g.globalAlpha = 1; const x = W * (0.3 + 0.4 * r()); g.fillStyle = '#fdfaf2'; g.beginPath(); g.moveTo(x, y0 - H * 0.25); g.lineTo(x, y0 + 4); g.lineTo(x + W * 0.13, y0 + 4); g.fill(); g.beginPath(); g.moveTo(x - 6, y0 - H * 0.2); g.lineTo(x - 6, y0 + 4); g.lineTo(x - W * 0.08, y0 + 4); g.fill(); g.fillStyle = cols[3] || cols[2]; g.fillRect(x - W * 0.09, y0 + 6, W * 0.23, 9); }
  if (kind === 'pop') { const n = seed % 2 ? 2 : 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * W / n, y = j * H / n, w1 = W / n, h1 = H / n, q = (i + j * 2 + seed) % 3; g.fillStyle = cols[1 + q]; g.fillRect(x, y, w1, h1); g.fillStyle = cols[(q + 1) % 3 + 1]; const D = 26; for (let a = D / 2; a < h1; a += D) for (let b1 = D / 2; b1 < w1; b1 += D) { g.beginPath(); g.arc(x + b1, y + a, 2 + 8 * (a / h1), 0, 7); g.fill(); } g.fillStyle = cols[0]; g.strokeStyle = '#201e1d'; g.lineWidth = 9 / n + 3; g.beginPath(); for (let k = 0; k < 20; k++) { const t = k * Math.PI / 10, R = Math.min(w1, h1) * (k % 2 ? 0.2 : 0.36 + 0.05 * (k % 3)); g.lineTo(x + w1 / 2 + Math.cos(t) * R, y + h1 / 2 + Math.sin(t) * R); } g.closePath(); g.fill(); g.stroke(); } }
  if (kind === 'moresco') { const q = W / 4; g.lineWidth = 5; for (let y = 0, j = 0; y < H + q; y += q / 2, j++) for (let x = (j & 1) * q / 2; x < W + q; x += q) { g.fillStyle = cols[1 + (j + seed) % (cols.length - 1)]; g.strokeStyle = cols[0]; g.beginPath(); for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, R = (i % 2 ? 0.26 : 0.4) * q; g.lineTo(x + Math.cos(t) * R, y + Math.sin(t) * R); } g.closePath(); g.fill(); g.stroke(); } }
  if (kind === 'cerchi') { for (let i = 0; i < 3; i++) { const x = W * (0.2 + 0.3 * i + 0.06 * r()), y = H * (0.3 + ((i * 2 + seed) % 3) * 0.2), R = W * (0.24 - 0.03 * i); [1, 0.76, 0.52, 0.28].forEach((k, j) => { g.fillStyle = cols[1 + (i + j) % (cols.length - 1)]; g.beginPath(); g.arc(x, y, R * k, 0, 7); g.fill(); }); } }
  if (kind === 'ramo') { g.strokeStyle = cols[2]; g.lineCap = 'round'; g.lineJoin = 'round'; const s = seed % 2 ? 1 : -1, X = x => W / 2 + s * (x - 0.5) * W; const L = [[0, 0.82], [0.22, 0.66], [0.4, 0.6], [0.6, 0.42], [0.86, 0.32]]; g.lineWidth = 11; g.beginPath(); L.forEach(([x, y]) => g.lineTo(X(x), y * H)); g.stroke(); g.lineWidth = 5; for (const [x, y, x1, y1] of [[0.4, 0.6, 0.5, 0.36], [0.5, 0.36, 0.44, 0.2], [0.22, 0.66, 0.26, 0.42], [0.6, 0.42, 0.78, 0.5]]) { g.beginPath(); g.moveTo(X(x), y * H); g.lineTo(X(x1), y1 * H); g.stroke(); } for (let i = 0; i < 19; i++) { const q = [[0.44, 0.2], [0.5, 0.36], [0.26, 0.42], [0.78, 0.5], [0.86, 0.32], [0.6, 0.42]][i % 6]; bloom(g, X(q[0] + (r() - 0.5) * 0.16), (q[1] + (r() - 0.5) * 0.12) * H, W * (0.026 + r() * 0.022), cols[1], cols[3] || cols[2], 5); } }
  g.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t;
}
export const shadowTexture = round => memo('sh' + !!round, () => {
  const N = 128, c = canvas(N), g = c.getContext('2d'), im = g.createImageData(N, N);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const u = Math.abs(x / 63.5 - 1), v = Math.abs(y / 63.5 - 1); const f = t => { const q = Math.min(1, Math.max(0, (1 - t) / 0.42)); return q * q * (3 - 2 * q); }; im.data[i + 3] = 255 * (round ? f(Math.hypot(u, v)) : f(u) * f(v)); }
  g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c);
});
export const edgeTexture = () => memo('edge', () => { const c = canvas(4, 128), g = c.getContext('2d'), q = g.createLinearGradient(0, 128, 0, 0); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(0.25, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(c); });
export function skyTexture(night) {
  return memo('sky' + night, () => {
    const W = 1024, H = 512, c = canvas(W, H), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, H * 0.72), dusk = night === 'dusk' || night === 'dusk0', k = dusk ? ['#5f6596', '#e08f80', '#ffd08a'] : night ? ['#10151f', '#222a3a', '#4a4350'] : ['#9cc4e6', '#cfe2ee', '#f7ecdc'];
    q.addColorStop(0, k[0]); q.addColorStop(0.65, k[1]); q.addColorStop(1, k[2]); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (night === 'dusk') { const x = W * 0.36, y = H * 0.44, s = g.createRadialGradient(x, y, 0, x, y, 210); s.addColorStop(0, 'rgba(255,244,214,1)'); s.addColorStop(0.1, 'rgba(255,240,200,1)'); s.addColorStop(0.13, 'rgba(255,214,140,.75)'); s.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H); }
    const L = dusk ? ['#a06f7c', '#74546a', '#483a50'] : night ? ['#262a38', '#1c202c', '#12151d'] : ['#b4c2c8', '#93a79c', '#6f8870'];
    for (let i = 0; i < 3; i++) { g.fillStyle = L[i]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x < W + 6; x += 6) g.lineTo(x, H * (0.6 + i * 0.09) - H * (0.16 - i * 0.03) * fbm(x / W * (4 + i * 5), i * 3.3, 4 + i * 5, 32, 5)); g.lineTo(W, H); g.fill(); }
    if (night) { const r = rng(9), n = dusk ? 28 : 90; g.fillStyle = '#ffd890'; for (let i = 0; i < n; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * W, H * (0.66 + r() * 0.2), 2, 2); } g.globalAlpha = 1; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
export { paint, fbm, rng, tex, memo };
