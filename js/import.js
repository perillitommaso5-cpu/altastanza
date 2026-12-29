// Dal file dell'utente (PDF, foto, scansione) alla pianta: tutto nel browser, niente viene inviato.
import { scan, tilt } from './scan.js';
import { catasto } from './catasto.js';
import { words } from './parole.js';
import { exact } from './preciso.js';

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
export class Oops extends Error {}
const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');

/** legge il file e prepara le pagine: [{w, h, thumb(), render()}] */
export async function read(file) {
  if (isPdf(file)) return pdf(file);
  if (/\.dxf$/i.test(file.name || '')) { const M = await import('./dxf.js'); if (file.size > 6e7) throw new Oops('Questo DXF supera 60 MB: esporta solo i livelli della pianta e ricaricalo.'); try { return M.pages(await file.arrayBuffer()).map(p => ({ ...p, cad: 1, render: async () => { const r = await p.render(); return { ...r, texts: pair(r.texts) }; } })); } catch (e) { if (e instanceof M.BadDxf) throw new Oops(e.message); console.warn(e); throw new Oops('Questo DXF non si legge. Prova a salvarlo come DXF 2000 o 2007, oppure esporta la pianta in PDF.'); } }
  if (/\.dwg$/i.test(file.name || '')) throw new Oops('Il DWG è un formato chiuso di Autodesk. Nel tuo programma scegli Salva con nome, tipo DXF, e carica quello: le misure restano esatte.');
  if (/\.(rvt|ifc|skp)$/i.test(file.name || '')) throw new Oops('Questo formato non si legge qui. Esporta la pianta in DXF o in PDF e ricaricala.');
  let im; try { im = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Oops(/hei[cf]/i.test(file.type + file.name) ? 'Le foto HEIC non si aprono in questo browser: salvala in JPG e riprova.' : 'Non riesco ad aprire questo file. Vanno bene PDF, JPG, PNG e WebP.'); }
  const k = Math.min(1, 2600 / Math.max(im.width, im.height)), page = { w: im.width, h: im.height, texts: [], render: async () => { const c = canvas(im.width * k, im.height * k), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return { c, texts: [], mpp: 0 }; } }; return [page];
}
let lib; async function pdf(file) {
  lib ||= import('../lib/pdf/pdf.min.js').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('../lib/pdf/pdf.worker.min.js', import.meta.url).href; return m; });
  const L = await lib.catch(e => { lib = null; throw e; }), base = new URL('../lib/pdf/', import.meta.url).href; let doc;
  try { doc = await L.getDocument({ data: new Uint8Array(await file.arrayBuffer()), wasmUrl: base, useWasm: false, isEvalSupported: false }).promise; }
  catch (e) { console.warn(e); throw new Oops(e.name === 'PasswordException' ? 'Questo PDF è protetto da una password: salvane una copia senza protezione e ricaricala.' : 'Non riesco ad aprire questo PDF. Prova a salvarlo di nuovo o a caricarne un’immagine.'); }
  const out = []; for (let n = 1; n <= Math.min(doc.numPages, 30); n++) { const p = await doc.getPage(n), v1 = p.getViewport({ scale: 1 }), draw = async px => { const v = p.getViewport({ scale: px / Math.max(v1.width, v1.height) }), c = canvas(v.width, v.height), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: g, viewport: v, canvas: c }).promise; return { c, v }; };
    out.push({ w: v1.width, h: v1.height, thumb: async () => (await draw(420)).c, render: async () => { const raw = (await p.getTextContent()).items, cat = CAT.test(raw.map(t => t.str).join(' ')), { c, v } = await draw(cat || Math.max(v1.width, v1.height) > 1300 ? 3400 : 2400), T = raw.filter(t => t.str && t.str.trim()).map(t => { const m = L.Util.transform(v.transform, t.transform); return { s: t.str.trim(), x: m[4] + t.width * v.scale / 2 * Math.cos(Math.atan2(m[1], m[0])), y: m[5] + t.width * v.scale / 2 * Math.sin(Math.atan2(m[1], m[0])) - Math.hypot(m[2], m[3]) * 0.35 }; }); const N = ratio(T.map(t => t.s).join(' ')); return { c, cat, mm: v.scale * 72 / 25.4 / (p.userUnit || 1), texts: pair(T).slice(0, 4000), ratio: N, mpp: N ? N * 0.0254 / 72 / v.scale * (p.userUnit || 1) : 0 }; } }); }
  return out;
}
/** "Scala 1:100" scritta sul foglio; se ce n'e' piu' d'una diversa non si indovina */
export function ratio(s) { const ok = l => { const u = [...new Set(l.map(Number))].filter(n => n >= 20 && n <= 1000); return u.length === 1 ? u[0] : 0; }; return ok([...s.matchAll(/(?:scala|scale|rapp(?:orto)?|sc)\.?\s*:?\s*1\s*[:/]\s*(\d{2,4})\b/gi)].map(m => m[1])) || ok([...s.matchAll(/\b1\s*:\s*(20|25|50|75|100|150|200|250|500)\b/g)].map(m => m[1])); }

/** "mq" e il numero scritti come due testi separati, uno accanto all'altro */
function pair(T) { const n = T.filter(t => /^\d{1,3}([.,]\d{1,2})?$/.test(t.s)); for (const t of T) if (/^(mq|m²|m2)\.?$/i.test(t.s)) { const q = n.map(o => [Math.hypot(o.x - t.x, (o.y - t.y) * 3), o]).sort((a, b) => a[0] - b[0])[0]; if (q && q[0] < 90) t.s = q[1].s + ' mq'; } return T; }

const gray = c => { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; return { gray: g, w: c.width, h: c.height }; };
/** il lavoro pesante in un worker; se il browser non lo permette, qui */
function off(job, img, hints, tell) {
  const here = async () => { await new Promise(r => setTimeout(r, 60)); return job === 'tilt' ? tilt(img.gray, img.w, img.h) : (job === 'catasto' ? catasto : scan)(img, hints, tell); };
  return new Promise((ok, no) => { let w; try { w = new Worker(new URL('./scan-worker.js', import.meta.url), { type: 'module' }); } catch (e) { return here().then(ok, no); } const end = f => { clearTimeout(guard); w.terminate(); f(); }, guard = setTimeout(() => end(() => no(new Error('tempo scaduto'))), 90000);
    w.onmessage = e => { const m = e.data; if (m.say !== undefined) return tell(m.say); end(() => m.err ? no(new Error(m.err)) : ok(m.out)); }; w.onerror = e => { e.preventDefault(); end(() => here().then(ok, no)); }; w.postMessage({ job, img, hints }); });
}
const CAT = /catasto|planimetria in atti|agenzia delle entrate|agenzia del territorio/i;
/** punti per millimetro, se l'immagine ha le proporzioni di un foglio A4 o A3 */
const paper = c => { const a = Math.max(c.width, c.height), b = Math.min(c.width, c.height); return Math.abs(a / b - Math.SQRT2) < 0.045 && a > 1500 ? a / 297 : 0; };
/** cornice azzurra dei fogli dell'Agenzia, con una tacca ogni 10 metri: -> metri per punto */
function ruler(c) {
  const { width: w, height: h } = c, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, blue = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return 0; const i = (x + y * w) * 4; return d[i + 2] - d[i] > 50 && d[i + 2] > 90 ? 1 : 0; }, found = [];
  for (const hz of [1, 0]) { const n = hz ? w : h, m = hz ? h : w, at = hz ? blue : (u, v) => blue(v, u), rows = []; for (let v = 0; v < m; v++) { let k = 0; for (let u = 0; u < n; u += 2) k += at(u, v); if (k > n * 0.3) rows.push(v); } const lines = rows.filter((v, i) => i === 0 || v - rows[i - 1] > 3); for (const v of lines) for (const s of [-1, 1]) { const T = []; let on = 0; for (let u = 0; u < n; u++) { const t = at(u, v + s * 7) && at(u, v + s * 9) || at(u - 1, v + s * 7) && at(u + 1, v + s * 9); if (t && !on) T.push(u); if (t) T[T.length - 1] = (T[T.length - 1] + u) / 2; on = t; } const D = T.slice(1).map((u, i) => u - T[i]).filter(x => x > n * 0.03); if (D.length < 2) continue; const q = [...D].sort((a, b) => a - b)[D.length >> 1], ok = D.filter(x => Math.abs(x / q - 1) < 0.02); if (ok.length >= 2 && ok.length >= D.length * 0.5) found.push({ n: ok.length, q: ok.reduce((a, b) => a + b, 0) / ok.length }); } }
  found.sort((a, b) => b.n - a.n); return found.length ? 10 / found[0].q : 0;
}
/** foglio catastale: scala dalle tacche o dalla scritta, nomi letti dal disegno, lettura dedicata. null se non lo e' o se non riesce */
async function cadastre(c, { texts, mpp, N, cat, mm }, tell) {
  const tick = ruler(c); if (!cat && tick) cat = true; tell('Leggo le scritte', 0.16, c); await new Promise(r => setTimeout(r, 30));
  const px = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height), d = px.data, g = new Uint8Array(c.width * c.height); for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 45 ? 255 : (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
  const img = { gray: g, w: c.width, h: c.height }, W = words(img, mm); if (!cat && ![...W, ...texts].some(t => /^(catasto|agenzia)$/i.test(t.s))) return null;
  if (!N) { const l = [...new Set([...W, ...texts].filter(t => /^1:/.test(t.s)).map(t => +t.s.slice(2)))]; if (l.length === 1) N = l[0]; } const k = tick || (N ? N / 1000 / mm : 0) || mpp; if (tick) { const r = tick * mm * 1000, n = [50, 100, 200, 250, 500, 1000].find(n => Math.abs(r / n - 1) < 0.04); N = n || Math.round(r / 5) * 5; }
  const all = [...texts, ...W.filter(t => !texts.some(o => Math.hypot(o.x - t.x, o.y - t.y) < 4 * mm))]; tell('Riconosco i muri e le stanze', 0.3, c); const go = v => off('catasto', img, { mpp: v, texts: all }, p => tell(p < 0.6 ? 'Riconosco i muri e le stanze' : 'Leggo porte, finestre e balconi', 0.3 + 0.68 * p)); let f = null; if (k) f = await go(k); else for (const n of [200, 100, 500]) { // scala illeggibile: una di quelle ammesse in catasto, quella che da' porte larghe il giusto
    const r = await go(n / 1000 / mm), w = r ? r.ops.filter(o => o.kind === 'door' && !o.glass && !o.open).map(o => o.width).sort((a, b) => a - b) : [], m = w[w.length >> 1]; if (m >= 0.65 && m <= 1.05) { f = r; f.scale = 'dedotta'; N = n; break; } }
  if (!f || f.told < 1 && f.rooms.length < 3) return null;
  const s = canvas(f.cut.w, f.cut.h); s.getContext('2d').drawImage(c, -f.cut.x, -f.cut.y); return { found: f, ratio: N, sheet: s, cat: 1 };
}
/** pagina scelta -> { found, sheet: immagine del foglio raddrizzata, ... }; `found` e' null se le stanze non si riconoscono */
export async function look(page, tell = () => {}) {
  tell('Apro il foglio', 0.05); let { c, texts, mpp, ratio: N, cat, mm, cad, segs } = await page.render(); tell('Raddrizzo il disegno', 0.12, c); const a = cad ? 0 : await off('tilt', gray(c), null, () => {}).catch(() => 0);
  if (Math.abs(a) > 0.002) { const z = mm || paper(c); if (z) try { texts = [...texts, ...words(gray(c), z)]; } catch (e) { console.warn(e); } const s = Math.abs(Math.sin(a)), k = Math.abs(Math.cos(a)), W = c.width * k + c.height * s, H = c.width * s + c.height * k, d = canvas(W, H), g = d.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fafafa'; g.fillRect(0, 0, d.width, d.height); g.translate(d.width / 2, d.height / 2); g.rotate(-a); g.drawImage(c, -c.width / 2, -c.height / 2); const ca = Math.cos(-a), sa = Math.sin(-a), w0 = c.width, h0 = c.height; texts = texts.map(t => { const x = t.x - w0 / 2, y = t.y - h0 / 2; return { s: t.s, x: x * ca - y * sa + d.width / 2, y: x * sa + y * ca + d.height / 2 }; }); c = d; }
  if (!mm && !cad) mm = paper(c); if (mm) { const r = await cadastre(c, { texts, mpp, N, cat, mm }, tell).catch(e => { console.warn(e); return null; }); if (r) return r; }
  tell('Cerco i muri', 0.2, c); const say = p => tell(p < 0.85 ? 'Riconosco i muri e le stanze' : 'Leggo porte, finestre e balconi', 0.2 + 0.78 * p); let found = await off('scan', gray(c), { mpp, texts }, say).catch(e => { console.warn(e); return null; });
  if (found && mpp) { const w = found.ops.filter(o => o.kind === 'door' && !o.glass).map(o => o.width).sort((p, q) => p - q), m = w[w.length >> 1]; if (m && (m < 0.5 || m > 1.45)) { const again = await off('scan', gray(c), { texts }, say).catch(() => null); if (again) { found = again; N = 0; } } } // foglio stampato in un'altra scala
  if (found && segs && found.scale === 'nota' && found.img) { const g = found.img, X = x => g.x + x / c.width * g.w, Z = y => g.z + y / c.height * g.h; try { exact(found, segs.map(s => [X(s[0]), Z(s[1]), X(s[2]), Z(s[3])])); } catch (e) { console.warn(e); } }
  return { found, ratio: N, sheet: c, cad };
}
/** copia leggera del foglio, da tenere sotto la pianta */
export function shrink(c, px = 1400) { const k = Math.min(1, px / Math.max(c.width, c.height)), d = canvas(c.width * k, c.height * k), g = d.getContext('2d'); g.drawImage(c, 0, 0, d.width, d.height); const w = d.toDataURL('image/webp', 0.7); return w.startsWith('data:image/webp') ? w : d.toDataURL('image/jpeg', 0.7); }
export const sample = async (url, texts, mpp) => { const im = await createImageBitmap(await (await fetch(url)).blob()); return { w: im.width, h: im.height, render: async () => { const c = canvas(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return { c, texts, mpp, ratio: 100 }; } }; };
