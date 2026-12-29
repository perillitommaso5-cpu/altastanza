// Superfici vere: legni, tessuti e intonaci misurati dal vero da Poly Haven (licenza CC0, elenco in img/veri/FONTI.md).
// Il colore resta quello della palette: le immagini portano solo venature, trama, rilievo e ruvidita'.
// Finche' non sono arrivate, o se mancano, valgono i materiali disegnati di textures.js.
import * as THREE from 'three';

/** misure vere in metri del pezzo di superficie fotografato; `r` porta la ruvidita' del materiale vicino a quella della foto */
const SURF = { planks: [1.7, 1.7, 0.95], wood: [1.8, 1.8, 0.9], boucle: [0.336, 0.331, 1.3], linen: [0.271, 0.271, 1.25], velvet: [0.284, 0.273, 1.05], leather: [0.4, 0.4, 0.8], plaster: [2, 2, 1.05] };
/** quanto accentuare i chiaroscuri della trama: il bouclé da lontano si spegnerebbe */
const DEEP = { boucle: 2.4, linen: 1.3 };
/** sui telefoni le tinte pesano un quarto */
const LITE = matchMedia('(pointer:coarse)').matches;
const GOT = new Map(); let woke = () => {}, aniso = 8;
export const onReal = f => { woke = f; };
export const setSharp = n => { aniso = n; };
/** nella presentazione in un solo file le immagini viaggiano dentro: `__beni` le ha gia' */
const at = p => (window.__beni && window.__beni['img/veri/' + p]) || new URL(`../img/veri/${p}`, import.meta.url).href;
export const FILES = Object.keys(SURF).flatMap(k => ['c', 'n', 'r'].map(s => `img/veri/${k}-${s}.webp`));
const load = n => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = at(n + '.webp'); });
function hang(t, [w, h], srgb) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / w, 1 / h); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
function bring(k) {
  if (!GOT.has(k)) GOT.set(k, { wait: new Set(), p: Promise.all(['c', 'n', 'r'].map(s => load(k + '-' + s))).then(([c, n, r]) => { const g = GOT.get(k); g.c = c; g.nor = hang(new THREE.Texture(n), SURF[k]); g.rough = hang(new THREE.Texture(r), SURF[k]); g.ok = true; for (const f of g.wait) f(g); g.wait.clear(); woke(); }).catch(() => { GOT.get(k).wait.clear(); }) });
  return GOT.get(k);
}
const when = (k, f) => { const g = bring(k); if (g.ok) f(g); else g.wait.add(f); };
/** tutte le superfici chieste finora sono arrivate, o non arriveranno */
export const settled = () => Promise.all([...GOT.values()].map(g => g.p));

/** la foto neutra tinta col colore scelto: 128 vale esattamente la tinta */
const TINTS = new Map();
function tinted(k, g, color) {
  const id = k + color; if (TINTS.has(id)) { const t = TINTS.get(id); TINTS.delete(id); TINTS.set(id, t); return t; }
  const c = document.createElement('canvas'); const z = LITE ? 0.5 : 1; c.width = Math.round(g.c.naturalWidth * z); c.height = Math.round(g.c.naturalHeight * z); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g.c, 0, 0, c.width, c.height); const I = x.getImageData(0, 0, c.width, c.height), d = I.data, n = parseInt(color.slice(1), 16), L = [n >> 16, (n >> 8) & 255, n & 255].map(v => Uint8ClampedArray.from({ length: 256 }, (_, i) => v * Math.pow(i / 128, DEEP[k] || 1)));
  for (let i = 0; i < d.length; i += 4) { d[i] = L[0][d[i]]; d[i + 1] = L[1][d[i + 1]]; d[i + 2] = L[2][d[i + 2]]; } x.putImageData(I, 0, 0); const t = hang(new THREE.CanvasTexture(c), SURF[k], true); TINTS.set(id, t); t.addEventListener('dispose', () => TINTS.delete(id)); return t;
}
/** veste un materiale gia' in uso appena la superficie arriva; `color` assente = resta la tinta unita */
export function dress(m, k, color, much = 1) {
  when(k, g => { if (color) { m.map = tinted(k, g, color); m.color.set('#ffffff'); } m.bumpMap = null; m.normalMap = g.nor; m.normalScale = new THREE.Vector2(much, much); m.roughnessMap = g.rough; m.roughness = SURF[k][2]; m.needsUpdate = true; }); return m;
}
/** il pelo di un tappeto grande w per d: la trama ha la sua misura, il disegno la sua */
export function pile(m, w, d) {
  when('boucle', g => { const t = g.nor.clone(); t.repeat.set(w / SURF.boucle[0], d / SURF.boucle[1]); t.needsUpdate = true; m.normalMap = t; m.bumpMap = null; m.addEventListener('dispose', () => t.dispose()); m.needsUpdate = true; }); return m;
}
