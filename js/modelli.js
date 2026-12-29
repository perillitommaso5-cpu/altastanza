// I modelli 3D dei marchi: archivio nel browser, lettura dei file GLB e copie pronte per la stanza.
// Un modello conservato e' gia' in posa: metri, fronte verso +Z, base a terra, centrato. Lo prepara officina.js; qui non si cambia mai forma ne' misura.
// Un arredo che usa un modello ha `pro`: { g: modello, v: variante del file, m: colori { materiale: hex }, n, b, c: nome, marca, codice, f: finitura }.
import * as THREE from 'three';
import { to64, from64 } from './cliente.js';

const inFile = () => !!window.__cliente, lib = () => import(inFile() ? '#lib/GLTFLoader.js' : '../lib/GLTFLoader.js');

/* ---------- archivio ---------- */
let db = null; const open = () => db ||= new Promise(r => { try { const q = indexedDB.open('arredo-modelli', 1); q.onupgradeneeded = () => q.result.createObjectStore('m', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch (e) { r(null); } });
const tx = async (how, f) => { const d = await open(); if (!d) return null; return new Promise(r => { try { const t = d.transaction('m', how), q = f(t.objectStore('m')); t.oncomplete = () => r(how === 'readonly' ? q.result : true); t.onerror = t.onabort = () => r(null); } catch (e) { r(null); } }); };
const memo = new Map(); // id -> scheda con il file, letta o ricevuta in questa visita
/** scheda: { id, glb: ArrayBuffer, pic, info: { w, d, h, tris, size, vars, mats, L } } */
export async function get(id) { if (memo.has(id)) return memo.get(id); const q = await tx('readonly', s => s.get(id)); if (q) memo.set(id, q); return q || null; }
/** false se il browser non ha potuto conservarlo: resta valido fino alla chiusura della pagina */
export async function put(rec) { memo.set(rec.id, rec); dead.delete(rec.id); return !!await tx('readwrite', s => s.put(rec)); }
export async function drop(id) { memo.delete(id); done.delete(id); for (const k of [...dressed.keys()]) if (k.startsWith(id)) dressed.delete(k); await tx('readwrite', s => s.delete(id)); }
export const stored = async () => new Set(await tx('readonly', s => s.getAllKeys()) || []);
export const idOf = async buf => 'm' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('');
/** modelli citati in un progetto o in un catalogo */
export const cited = x => [...new Set([...(typeof x === 'string' ? x : JSON.stringify(x) || '').matchAll(/"g":"(m[0-9a-f]{20})"/g)].map(m => m[1]))];

/** i modelli da far viaggiare dentro un file: { id: testo } */
export async function packed(x) { const out = {}; for (const id of cited(x)) { const q = await get(id); if (q) out[id] = { glb: to64(new Uint8Array(q.glb)), info: q.info, pic: q.pic }; } return out; }
/** riprende i modelli arrivati con un file; `keep`: li conserva anche nel browser */
export async function unpacked(o, keep) { for (const [id, q] of Object.entries(o || {})) { if (!/^m[0-9a-f]{20}$/.test(id) || typeof q.glb !== 'string') continue; try { const glb = from64(q.glb).buffer; if (await idOf(glb) !== id) continue; const rec = { id, glb, info: clean(q.info), pic: /^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/.test(q.pic || '') ? q.pic : '' }; if (keep) await put(rec); else memo.set(id, rec); } catch (e) { console.warn(e); } } }
const word = t => String(t || '').replace(/[<>"]/g, '').slice(0, 80), n0 = v => Number.isFinite(+v) ? +v : 0;
export const clean = (i = {}) => ({ w: n0(i.w), d: n0(i.d), h: n0(i.h), tris: n0(i.tris), size: n0(i.size), parts: n0(i.parts), tex: n0(i.tex), px: n0(i.px), vars: (Array.isArray(i.vars) ? i.vars : []).slice(0, 60).map(word), mats: (Array.isArray(i.mats) ? i.mats : []).slice(0, 60).map(m => ({ k: n0(m.k), n: word(m.n), c: /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#999999', a: n0(m.a) })), ...(i.L ? { L: { side: i.L.side < 0 ? -1 : 1, s: n0(i.L.s), d: n0(i.L.d) } } : {}) });

/* ---------- lettura ---------- */
/** le immagini si leggono dai byte del file, senza passare da un indirizzo: cosi' funziona anche nella presentazione consegnata */
const pictures = parser => ({ name: 'immagini', async loadTexture(n) {
  const J = parser.json, t = J.textures[n], im = J.images[t.source], s = (J.samplers || [])[t.sampler] || {}, W = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping }; if (!im || im.bufferView === undefined) return null;
  const bits = await createImageBitmap(new Blob([await parser.getDependency('bufferView', im.bufferView)], { type: im.mimeType }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), T = new THREE.Texture(bits); T.flipY = false; T.wrapS = W[s.wrapS] || THREE.RepeatWrapping; T.wrapT = W[s.wrapT] || THREE.RepeatWrapping; T.magFilter = s.magFilter === 9728 ? THREE.NearestFilter : THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.anisotropy = 4; T.name = t.name || im.name || ''; T.needsUpdate = true; parser.associations.set(T, { textures: n }); return T;
} });
/** pelle e ossa diventano una forma ferma, nella posa del file */
function freeze(o) { const g = o.geometry.clone(), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { o.getVertexPosition(i, v); p.setXYZ(i, v.x, v.y, v.z); } delete g.attributes.skinIndex; delete g.attributes.skinWeight; g.computeVertexNormals(); const m = new THREE.Mesh(g, o.material); m.applyMatrix4(o.matrix); m.userData = o.userData; o.parent.add(m); o.removeFromParent(); return m; }
/** da un GLB a { root, meshes: [{ o, by: [materiale per variante] }], vars } */
export async function parse(buf) {
  const { GLTFLoader } = await lib(), L = new GLTFLoader(); L.register(pictures); const q = await L.parseAsync(buf.slice(0), ''), root = q.scene, P = q.parser, V = ((q.userData.gltfExtensions || {}).KHR_materials_variants || {}).variants || [], meshes = [], gone = []; root.updateMatrixWorld(true);
  const list = []; root.traverse(o => { if (o.isCamera || o.isLight || o.isLine || o.isPoints) gone.push(o); else if (o.isMesh) list.push(o); }); for (const o of gone) o.removeFromParent();
  for (let o of list) { if (o.isSkinnedMesh) o = freeze(o); const x = (o.userData.gltfExtensions || {}).KHR_materials_variants, by = [], base = o.material; for (const m of x && x.mappings || []) { o.material = await P.getDependency('material', m.material); P.assignFinalMaterial(o); for (const k of m.variants) by[k] = o.material; } o.material = base; o.userData = { keep: true }; meshes.push({ o, by }); }
  const M = new Set(meshes.flatMap(m => [m.o.material, ...m.by.filter(Boolean)])); for (const m of M) { const a = P.associations.get(m); m.userData = { n: a && a.materials !== undefined ? a.materials : -1 }; if (m.transmission > 0) { m.opacity = Math.min(m.opacity, 1 - m.transmission * 0.78); m.transparent = true; m.depthWrite = false; m.transmission = 0; m.thickness = 0; } }
  for (const { o } of meshes) { const see = o.material.transparent; o.castShadow = !see; o.receiveShadow = !see; } return { root, meshes, vars: V.map(v => v.name || ''), json: P.json };
}

/* ---------- pronti per la stanza ---------- */
const done = new Map(), busy = new Map(), dead = new Set(), dressed = new Map();
const load = id => busy.get(id) || (busy.set(id, (async () => { try { const q = await get(id); if (!q) throw 0; done.set(id, await parse(q.glb)); return true; } catch (e) { if (e) console.warn('modello', id, e); dead.add(id); return false; } finally { busy.delete(id); } })()), busy.get(id));
/** carica i modelli citati; restituisce quelli che in questo browser non ci sono */
export async function ready(x, ms = 20000) { const ids = cited(x).filter(id => !done.has(id)); if (ids.length) await Promise.race([Promise.all(ids.map(load)), new Promise(r => setTimeout(r, ms))]); return cited(x).filter(id => dead.has(id)); }
/** riempie le miniature <img data-g> con il ritratto del loro modello */
export function portraits(root) { for (const e of root.querySelectorAll('img[data-g]:not([src])')) get(e.dataset.g).then(q => { if (q && q.pic) e.src = q.pic; else e.classList.add('vuota'); }); }
export const missing = id => dead.has(id), loaded = id => done.has(id);
/** il pezzo vero, con la sua variante; null se non e' ancora letto: quando arriva parte l'evento "modello" */
export function make(p) {
  const T = done.get(p.g); if (!T) { if (!dead.has(p.g) && !busy.has(p.g)) load(p.g).then(ok => dispatchEvent(new CustomEvent('modello', { detail: { id: p.g, ok } }))); return null; }
  const key = p.g + JSON.stringify([p.v ?? -1, p.m || 0]); if (dressed.has(key)) return dressed.get(key); if (dressed.size > 60) dressed.clear();
  const tint = new Map(), wear = m => { const hex = p.m && p.m[m.userData.n]; if (!hex) return m; if (!tint.has(m)) { const c = m.clone(); c.color.set(hex); c.map = null; c.userData = { ...m.userData }; tint.set(m, c); } return tint.get(m); }, at = new Map(T.meshes.map(({ o, by }) => [o, wear(by[p.v] || o.material)])), G = new THREE.Group();
  const copy = o => { const c = o.isMesh ? new THREE.Mesh(o.geometry, at.get(o) || o.material) : new THREE.Group(); c.name = ''; c.matrix.copy(o.matrix); c.matrix.decompose(c.position, c.quaternion, c.scale); if (o.isMesh) { const see = c.material.transparent; c.castShadow = !see; c.receiveShadow = !see; c.userData = { keep: true }; } for (const k of o.children) c.add(copy(k)); return c; }; G.add(copy(T.root)); dressed.set(key, G); return G;
}

/* ---------- dal prodotto all'arredo ---------- */
/** i pezzi da mettere in stanza per un prodotto con modello: uno solo, o due impronte se il divano e' ad angolo */
export function pieces(p, n = -1) {
  const v = p.vars && p.vars[n], pro = { g: p.g, n: p.name, ...(p.brand ? { b: p.brand } : {}), ...((v && v.code) || p.code ? { c: (v && v.code) || p.code } : {}), ...(v ? { f: v.n, ...(v.v !== undefined ? { v: v.v } : {}), ...(v.m ? { m: v.m } : {}) } : {}) }, base = { x: 0, z: 0, rot: 0, h: p.h, pro }, up = { split: 2.2, boiler: 1.4 }[p.kind];
  if (p.kind === 'corner' && p.L) { const s = p.L.s, k = p.L.side; return [{ ...base, kind: 'corner', w: p.w - s, d: p.L.d, full: p.w, chaise: k, cd: p.d }, { kind: 'chaise', x: -k * p.w / 2, z: (p.d - p.L.d) / 2, rot: 0, w: s - 0.04, d: p.d, h: p.h, under: 'corner' }]; }
  return [{ ...base, kind: p.kind === 'corner' ? 'sofa' : p.kind, w: p.w, d: p.d, ...(up ? { up } : {}), ...(p.kind === 'bed' ? { mat: p.w > 1.5 ? 1.6 : p.w > 1.25 ? 1.4 : 0.9 } : {}) }];
}
