// Simboli in pianta degli arredi, in metri, visti dall'alto: x verso destra e z verso il fronte del mobile.
// Forme: ['r', x, z, w, d, raggio, pieno] rettangolo, ['c', x, z, raggio, pieno] cerchio, ['l', x1, z1, x2, z2, tratteggio] linea.
import { spots } from './furniture-rooms.js';

export function symbol(i, gaps) {
  const w = i.w, d = i.d, a = -w / 2, b = -d / 2, S = [], r = (x, z, W, D, q = 0.03, f = 0) => S.push(['r', x, z, W, D, Math.min(q, W / 2, D / 2), f]), c = (x, z, q, f = 0) => S.push(['c', x, z, q, f]), l = (x1, z1, x2, z2, h) => S.push(['l', x1, z1, x2, z2, h]), body = q => r(a, b, w, d, q, 1), cross = h => { l(a, b, -a, -b, h); l(a, -b, -a, b, h); };
  switch (i.kind) {
    case 'rug': case 'mat': if (i.round) { c(0, 0, w / 2, 2); c(0, 0, w / 2 - 0.08); } else { r(a, b, w, d, 0.01, 2); r(a + 0.08, b + 0.08, w - 0.16, d - 0.16, 0); } break;
    case 'sofa': case 'corner': { body(0.08); const t = Math.min(0.2, w * 0.1), k = Math.max(0.16, d * 0.24), n = w > 2.5 ? 3 : 2; r(a, b, w, k, 0.05); r(a, b + k * 0.4, t, d - k * 0.4, 0.05); r(-a - t, b + k * 0.4, t, d - k * 0.4, 0.05); for (let j = 1; j < n; j++) { const x = a + t + (w - 2 * t) * j / n; l(x, b + k, x, -b); } break; }
    case 'chaise': case 'pouf': i.round ? c(0, 0, w / 2, 1) : body(0.07); break;
    case 'armchair': body(0.16); r(a, b, w, d * 0.24, 0.1); r(a, b + d * 0.12, w * 0.18, d * 0.8, 0.06); r(-a - w * 0.18, b + d * 0.12, w * 0.18, d * 0.8, 0.06); break;
    case 'bed': { body(0.04); const n = w > 1.25 ? 2 : 1, q = (w - 0.12 * (n + 1)) / n; for (let j = 0; j < n; j++) r(a + 0.12 + j * (q + 0.12), b + 0.2, q, 0.4, 0.1); l(a, b + 0.78, -a, b + 0.78); l(a, b + 0.98, -a, b + 0.98); break; }
    case 'wardrobe': case 'column': body(0.01); cross(1); break; case 'bookcase': body(0.01); l(a, 0, -a, 0); break;
    case 'kitchen': { body(0.01); l(a, -b - 0.05, -a, -b - 0.05); if (!i.second) { const { js, jh, X, c: m } = spots({ ...i, gaps }); r(X(js) - Math.min(0.5, m - 0.08) / 2, -0.2, Math.min(0.5, m - 0.08), 0.36, 0.06); c(X(js), -0.02, 0.025); for (const [x, z, q] of [[-0.13, -0.12, 0.08], [0.13, -0.12, 0.1], [-0.13, 0.12, 0.1], [0.13, 0.12, 0.08]]) c(X(jh) + x, z, q); } break; }
    case 'island': body(0.03); r(a + 0.05, b + 0.05, w - 0.1, d - 0.1, 0.02); break;
    case 'dining': i.round ? c(0, 0, w / 2, 1) : body(0.05); break; case 'chair': body(0.08); r(a, b, w, 0.08, 0.04); break; case 'stool': c(0, 0, w / 2, 1); break;
    case 'coffee': case 'side': i.round || w === d ? c(0, 0, w / 2, 1) : body(0.05); break; case 'lamp': c(0, 0, w / 2, 1); l(-w / 4, 0, w / 4, 0); l(0, -w / 4, 0, w / 4); break;
    case 'plant': case 'planter': case 'floorvase': if (i.kind === 'planter' && w > d * 1.4) { body(0.02); const n = Math.max(2, Math.round(w / 0.3)); for (let j = 0; j < n; j++) c(a + (j + 0.5) * w / n, 0, Math.min(d, w / n) * 0.36); } else { const R = Math.min(w, d) / 2; c(0, 0, R, 1); for (let j = 0; j < 6; j++) l(0, 0, Math.cos(j * Math.PI / 3) * R * 0.85, Math.sin(j * Math.PI / 3) * R * 0.85); } break;
    case 'tub': body(0.06); r(a + 0.06, b + 0.06, w - 0.12, d - 0.12, 0.28); c(w > d ? a + 0.22 : 0, w > d ? 0 : b + 0.22, 0.03); break; case 'shower': body(0.01); cross(); c(0, 0, 0.05, 1); break;
    case 'wc': case 'bidet': r(a, b, w, i.kind === 'wc' ? 0.16 : 0.08, 0.02, 1); r(a + 0.02, b + (i.kind === 'wc' ? 0.16 : 0.08), w - 0.04, d - (i.kind === 'wc' ? 0.16 : 0.08), w / 2, 1); r(a + 0.08, b + (i.kind === 'wc' ? 0.24 : 0.18), w - 0.16, d - (i.kind === 'wc' ? 0.32 : 0.26), w / 2); break;
    case 'vanity': { body(0.02); const n = w > 1.35 ? 2 : 1; for (let j = 0; j < n; j++) { const x = n > 1 ? (j ? 1 : -1) * w / 4 : 0; r(x - 0.21, -0.12, 0.42, 0.28, 0.13); c(x, -0.18, 0.02, 1); } break; }
    case 'washer': case 'dryer': body(0.02); l(a, -b - 0.06, -a, -b - 0.06); c(0, -0.02, Math.min(w, d) * 0.32); if (i.kind === 'dryer' || i.duo) c(0, -0.02, Math.min(w, d) * 0.18); break;
    case 'dishwasher': body(0.02); l(a, -b - 0.06, -a, -b - 0.06); r(a + 0.07, b + 0.07, w - 0.14, d - 0.2, 0.04); cross(1); break; case 'fridge': case 'freezer': case 'wine': body(0.02); l(a, -b - 0.06, -a, -b - 0.06); if (i.kind === 'fridge' && w > 0.8) l(a + w * 0.42, -b - 0.06, a + w * 0.42, -b); l(a, b, -a, -b - 0.06); if (i.kind !== 'fridge') l(-a, b, a, -b - 0.06); break;
    case 'stove': { body(0.01); const X = w > 0.7 ? w * 0.33 : w * 0.23; for (const x of [-X, X]) { c(x, -d * 0.2, 0.07); c(x, d * 0.18, 0.09); } if (w > 0.7) c(0, 0, 0.12); break; }
    case 'split': body(0.03); l(a, -b - 0.05, -a, -b - 0.05, 1); break; case 'boiler': i.tank ? c(0, 0, w / 2, 1) : body(0.02); cross(1); break; case 'drying': body(0.01); for (let x = 1; x < 8; x++) l(a, b + d * x / 8, -a, b + d * x / 8); break; case 'radiator': body(0); for (let x = a + 0.08; x < -a; x += 0.08) l(x, b, x, -b); break;
    case 'console': body(0.03); l(a + 0.06, -b - 0.05, -a - 0.06, -b - 0.05); break; case 'cassette': body(0.03); r(a + w * 0.18, b + d * 0.18, w * 0.64, d * 0.64, 0.02); break; case 'vent': body(0); for (let x = a + 0.06; x < -a; x += 0.06) l(x, b, x, -b); l(a, -b + 0.06, -a, -b + 0.06, 1); break; case 'outdoor': body(0.02); c(-w * 0.14, 0, Math.min(w, d) * 0.4); break;
    case 'lounger': body(0.05); l(a, b + d * 0.3, -a, b + d * 0.3); break; case 'parasol': c(0, 0, w / 2, 0); for (let j = 0; j < 4; j++) { const q = j * Math.PI / 4; l(-Math.cos(q) * w / 2, -Math.sin(q) * w / 2, Math.cos(q) * w / 2, Math.sin(q) * w / 2, 1); } break;
    case 'nightstand': body(0.02); c(0, 0, Math.min(w, d) * 0.24); break; case 'media': body(0.01); if (i.tv) r(a + w * 0.16, b + 0.04, w * 0.68, 0.06, 0.01); break; case 'desk': body(0.02); r(-0.2, -0.04, 0.4, 0.26, 0.02); break;
    default: i.round ? c(0, 0, w / 2, 1) : body(0.03);
  } return S;
}
