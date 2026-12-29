// Piante vere: modelli di Poly Haven (licenza CC0, elenco in img/arredi/FONTI.md), alleggeriti per il web.
// Si caricano solo quando servono; finche' non ci sono, chi chiede riceve null e disegna la pianta di sempre.
import * as THREE from 'three';

export const FILES = ['pachira.json', ...['leaves', 'bark'].flatMap(k => ['c', 'n', 'r'].map(s => `pachira-${k}-${s}.webp`))].map(n => 'img/arredi/' + n);
/** nella presentazione in un solo file i modelli viaggiano dentro: `__beni` li ha gia' */
const at = p => (window.__beni && window.__beni['img/arredi/' + p]) || new URL(`../img/arredi/${p}`, import.meta.url).href, read = (t, A) => new A(Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer);
let got = null, wait = null;
/** vale 1 da quando i modelli ci sono: chi conserva i pezzi gia' costruiti lo mette nella chiave */
export const fresh = () => got ? 1 : 0;
export const settled = () => wait || Promise.resolve();
const picture = (n, srgb) => new THREE.TextureLoader().loadAsync(at(n + '.webp')).then(t => { t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
async function skin(n) { const [c, m, r] = await Promise.all([picture(n + '-c', true), picture(n + '-n'), picture(n + '-r')]); return new THREE.MeshStandardMaterial({ map: c, normalMap: m, roughnessMap: r, side: THREE.DoubleSide }); }
async function load() {
  const [J, leaves, bark] = await Promise.all([fetch(at('pachira.json')).then(r => { if (!r.ok) throw new Error('pachira'); return r.json(); }), skin('pachira-leaves'), skin('pachira-bark')]);
  const part = q => ({ p: Float32Array.from(read(q.p, Int16Array), v => v / 10000), n: Float32Array.from(read(q.n, Int8Array), v => v / 127), u: Float32Array.from(read(q.u, Int16Array), v => v / 8192), i: read(q.i, Uint16Array) }), size = q => { const c = [1e9, -1e9, 1e9, -1e9, 0]; for (let i = 0; i < q.p.length; i += 3) { c[0] = Math.min(c[0], q.p[i]); c[1] = Math.max(c[1], q.p[i]); c[2] = Math.min(c[2], q.p[i + 2]); c[3] = Math.max(c[3], q.p[i + 2]); c[4] = Math.max(c[4], q.p[i + 1]); } return { x: (c[0] + c[1]) / 2, z: (c[2] + c[3]) / 2, h: c[4] }; };
  leaves.name = 'foglie'; bark.name = 'corteccia'; const forms = {}; for (const n in J) { const l = part(J[n].leaves); forms[n] = { leaves: l, bark: part(J[n].bark), ...size(l) }; } got = { forms, leaves, bark };
}
/** pachira alta h dal terriccio, con la chioma entro il raggio R; null finche' non e' arrivata */
export function pachira(h, R) {
  if (!got) { if (!wait) wait = load().then(() => dispatchEvent(new CustomEvent('modello', { detail: { id: 'pachira', ok: true } })), e => console.warn('pianta', e)); return null; }
  const F = got.forms[h > 1.15 ? 'alta' : 'media'], k = h / F.h, a = R * 0.6;
  // la chioma si riporta sopra il vaso e le punte piu' lunghe si raccolgono, senza entrare nei muri
  const make = q => { const p = new Float32Array(q.p.length); for (let i = 0; i < p.length; i += 3) { const t = Math.max(0, q.p[i + 1] / F.h), x = (q.p[i] - F.x * t) * k, z = (q.p[i + 2] - F.z * t) * k, r = Math.hypot(x, z), s = r > a ? (a + (R - a) * (1 - Math.exp(-(r - a) / (R - a)))) / r : 1; p[i] = x * s; p[i + 1] = q.p[i + 1] * k; p[i + 2] = z * s; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.n.slice(), 3)); g.setAttribute('uv', new THREE.BufferAttribute(q.u.slice(), 2)); g.setIndex(new THREE.BufferAttribute(q.i, 1)); return g; };
  return [[make(F.leaves), got.leaves], [make(F.bark), got.bark]];
}
