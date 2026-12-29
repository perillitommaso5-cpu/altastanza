// Le foto vere dell'immobile: stanno in un archivio a parte del browser, il progetto ne conserva solo il nome.
// Ogni foto si ridisegna prima di conservarla: si rimpicciolisce e perde i dati nascosti del telefono, compreso il luogo dello scatto.
const IMG = /^data:image\/jpeg;base64,[\w+/=]+$/, ID = /^f[0-9a-f]{20}$/, LATO = 1440;
export const MAX = 12;
let db = null; const open = () => db ||= new Promise(r => { try { const q = indexedDB.open('arredo-foto', 1); q.onupgradeneeded = () => q.result.createObjectStore('f', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch (e) { r(null); } });
const tx = async (how, f) => { const d = await open(); if (!d) return null; return new Promise(r => { try { const t = d.transaction('f', how), q = f(t.objectStore('f')); t.oncomplete = () => r(how === 'readonly' ? q.result : true); t.onerror = t.onabort = () => r(null); } catch (e) { r(null); } }); };
const memo = new Map(), idOf = async t => 'f' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('');
/** foto citate in un progetto */
export const cited = S => [...new Set((S && S.immo && Array.isArray(S.immo.ph) ? S.immo.ph : []).map(p => p.f).filter(f => ID.test(f)))];
async function put(id, pic) { memo.set(id, pic); return !!await tx('readwrite', s => s.put({ id, pic })); }
/** prepara e conserva un'immagine: { f, kept }; lancia se il file non si apre */
export async function add(file) {
  const im = await createImageBitmap(file), k = Math.min(1, LATO / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); im.close(); const pic = c.toDataURL('image/jpeg', 0.78), f = await idOf(pic); return { f, kept: await put(f, pic) };
}
/** legge le foto dall'archivio; da qui in poi `url` le ha pronte */
export async function load(ids) { await Promise.all(ids.filter(f => !memo.has(f)).map(async f => { const q = await tx('readonly', s => s.get(f)); if (q && IMG.test(q.pic)) memo.set(f, q.pic); })); }
export const url = f => memo.get(f) || '';
/** le foto da far viaggiare con un progetto: { nome: immagine } */
export async function packed(S) { const l = cited(S); await load(l); return Object.fromEntries(l.filter(f => memo.has(f)).map(f => [f, memo.get(f)])); }
/** riprende le foto arrivate con un progetto: passano solo immagini vere con il nome giusto */
export async function unpacked(o) { for (const [f, pic] of Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 60)) if (ID.test(f) && typeof pic === 'string' && pic.length < 3e6 && IMG.test(pic) && await idOf(pic) === f) await put(f, pic); }
/** toglie dal browser le foto che nessun progetto usa piu' */
export async function sweep(used) { const keep = new Set(used); for (const f of await tx('readonly', s => s.getAllKeys()) || []) if (!keep.has(f)) { memo.delete(f); await tx('readwrite', s => s.delete(f)); } }
