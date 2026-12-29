// I listini di marchi e negozi: lettura da Excel o CSV, riconoscimento delle colonne, archivio nel browser, ricerca del prodotto giusto.
import { pass } from './cliente.js';
export const FIELDS = [['', 'Ignora'], ['code', 'Codice'], ['name', 'Nome o descrizione'], ['brand', 'Marca'], ['cat', 'Categoria'], ['dims', 'Misure in una colonna'], ['w', 'Larghezza'], ['d', 'Profondità'], ['h', 'Altezza'], ['finish', 'Finitura'], ['price', 'Prezzo'], ['link', 'Link']];
export const TEMPLATE = '\ufeff' + ['Codice', 'Nome', 'Marca', 'Categoria', 'Larghezza cm', 'Profondità cm', 'Altezza cm', 'Finitura', 'Prezzo', 'Link'].join(';') + '\r\n';
const plain = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/* ---------- lettura dei file ---------- */
/** righe di un CSV; il separatore si riconosce da solo, le virgolette possono contenere a capo */
function rowsOf(t) {
  t = t.replace(/^\ufeff/, ''); const head = t.split(/\r?\n/).slice(0, 5).join('\n').replace(/"[^"]*"/g, ''), sep = [';', '\t', ',', '|'].map(c => [head.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1], out = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"' && !cell.trim()) { q = true; cell = ''; } else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); out.push(row); row = []; cell = ''; } else cell += c; }
  if (cell || row.length) { row.push(cell); out.push(row); } return out;
}
/** i file dentro uno zip, letti dall'indice in coda */
async function unpack(buf, want) {
  const v = new DataView(buf), n = buf.byteLength; let e = n - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip'); let p = v.getUint32(e + 16, true); const out = {}, dec = new TextDecoder();
  for (let i = v.getUint16(e + 10, true); i > 0; i--) { const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true), name = dec.decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + xl + cl; if (!want(name)) continue; if (full > 8e7) throw new Error('grande'); const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = new Uint8Array(buf, from, size); out[name] = dec.decode(how ? await pass(raw, new DecompressionStream('deflate-raw'), 8e7) : raw); }
  return out;
}
const tags = (x, n) => x.getElementsByTagNameNS('*', n), colOf = r => { let n = 0; for (const c of r) { const k = c.charCodeAt(0) - 64; if (k < 1 || k > 26) break; n = n * 26 + k; } return n - 1; };
/** il foglio con piu' righe di una cartella Excel */
async function sheet(buf) {
  const F = await unpack(buf, n => /^xl\/(sharedStrings\.xml|worksheets\/sheet\d+\.xml|worksheets\/_rels\/sheet\d+\.xml\.rels)$/.test(n)), xml = t => new DOMParser().parseFromString(t, 'application/xml'), txt = el => [...tags(el, 't')].filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join(''), S = F['xl/sharedStrings.xml'] ? [...tags(xml(F['xl/sharedStrings.xml']), 'si')].map(txt) : []; let best = [];
  for (const [name, t] of Object.entries(F)) { if (!/sheet\d+\.xml$/.test(name)) continue; const doc = xml(t), rows = [], rel = F[name.replace('worksheets/', 'worksheets/_rels/') + '.rels'], to = rel ? new Map([...tags(xml(rel), 'Relationship')].map(r => [r.getAttribute('Id'), r.getAttribute('Target')])) : null, links = new Map(to ? [...tags(doc, 'hyperlink')].map(h => [h.getAttribute('ref'), to.get(h.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'))]) : []);
    for (const r of tags(doc, 'row')) { const row = []; let k = 0; for (const c of tags(r, 'c')) { const ref = c.getAttribute('r'), i = ref ? colOf(ref) : k, v = tags(c, 'v')[0], y = c.getAttribute('t'); k = i + 1; if (i > 200) continue; row[i] = links.get(ref) || (y === 's' ? S[+v?.textContent] ?? '' : y === 'inlineStr' ? txt(c) : y === 'e' ? '' : v ? (y || !Number.isFinite(+v.textContent) ? v.textContent : String(Math.round(+v.textContent * 1e6) / 1e6).replace('.', ',')) : ''); } rows.push(Array.from(row, c => c ?? '')); } if (rows.length > best.length) best = rows; }
  return best;
}
/** righe di celle da un file; lancia una frase da mostrare se il formato non va */
export async function read(file) {
  if (file.size > 3e7) throw 'Il file supera 30 MB: dividilo in più listini.'; const buf = await file.arrayBuffer(), b = new Uint8Array(buf); let rows;
  if (b[0] === 0x50 && b[1] === 0x4b) { try { rows = await sheet(buf); } catch (e) { throw 'Questa cartella Excel non si legge. Aprila in Excel e salvala come CSV, poi riprova.'; } if (!rows.length) throw 'In questo file non ci sono fogli di Excel. Serve un file .xlsx o .csv.'; } else if (b[0] === 0xd0 && b[1] === 0xcf) throw 'È un vecchio formato di Excel (.xls). Aprilo in Excel e salvalo come .xlsx o .csv.'; else if (b[0] === 0x25 && b[1] === 0x50) throw 'I listini in PDF non si leggono in modo affidabile. Chiedi al fornitore il file Excel o CSV.';
  else { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('windows-1252').decode(buf); } rows = rowsOf(t); }
  rows = rows.filter(r => r.some(c => String(c).trim())).slice(0, 20001); if (rows.length < 2 || Math.max(...rows.slice(0, 50).map(r => r.length)) < 2) throw 'Non trovo una tabella in questo file. Serve una riga per prodotto, con almeno nome e prezzo.'; return rows;
}
const SIGN = [['dims', /dimension|misur|ingombro|^l ?x ?p/], ['link', /link|url|sito|web|scheda/], ['price', /prezzo|listino|price|importo|euro|€|costo/], ['code', /^cod|codice|^sku|^ref|^ean|^art\.?$|articolo n|^id$|^code/], ['brand', /marc|brand|produttore|fornitore|azienda/], ['w', /largh|lungh|^l\b|^w\b|width/], ['d', /prof|^p\b|depth/], ['h', /altez|^h\b|height/], ['finish', /finitur|color|material|tessut|rivest|essenza/], ['cat', /categ|tipo|famiglia|gruppo|settore|collezion/], ['name', /nome|descri|prodott|articol|denomin|name|modello/]];
/** riga dei titoli e significato di ogni colonna */
export function guess(rows) {
  const n = Math.max(...rows.slice(0, 60).map(r => r.length)); let at = -1, map = [], top = 1; for (const [k, r] of rows.slice(0, 25).entries()) { const m = [], used = new Set(); for (let i = 0; i < n; i++) { const t = plain(r[i]), f = t && t.length < 40 && !/^\d/.test(t) ? SIGN.find(([q, x]) => !used.has(q) && x.test(t)) : null; if (f) used.add(f[0]); m[i] = f ? f[0] : ''; } if (used.size > top) { top = used.size; at = k; map = m; } }
  if (at < 0) map = Array(n).fill(''); const t = at < 0 ? '' : rows[at].map(plain).join(' '), v = rows.slice(at + 1, at + 200).map(r => num(r[map.indexOf('w')])).filter(x => x > 0).sort((a, b) => a - b), mid = v[v.length >> 1], unit = /\bmm\b/.test(t) ? 'mm' : /\bcm\b/.test(t) ? 'cm' : mid > 420 ? 'mm' : mid && mid < 8 ? 'm' : 'cm'; return { at, map, unit, n, iva: /iva incl|ivato/.test(t) ? 1 : 0 };
}
/** numero scritto all'italiana o all'inglese, con o senza euro */
export function num(t) { let s = String(t ?? '').replace(/[^\d.,-]/g, ''); if (!/\d/.test(s)) return NaN; const c = s.lastIndexOf(','), d = s.lastIndexOf('.'); if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); else if (c >= 0) s = /^-?\d{1,3}(,\d{3}){2,}$/.test(s) ? s.replace(/,/g, '') : s.replace(/,(?=.*,)/g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return parseFloat(s); }
const MUL = { mm: 0.001, cm: 0.01, m: 1 };
/** dalle righe ai prodotti: misure in metri, prezzo in centesimi */
export function products(rows, { at, map, unit }) {
  const I = Object.fromEntries(map.map((f, i) => [f, i])), u = MUL[unit] || 0.01, cell = (r, f) => I[f] === undefined ? '' : String(r[I[f]] ?? '').replace(/\s+/g, ' ').trim(), len = t => { const v = num(t) * u; return v > 0.005 && v < 20 ? Math.round(v * 1000) / 1000 : 0; }, out = []; let skip = 0;
  for (const r of rows.slice(at + 1)) { const p = { code: cell(r, 'code').slice(0, 60), name: cell(r, 'name').slice(0, 160), brand: cell(r, 'brand').slice(0, 60), cat: cell(r, 'cat').slice(0, 80), finish: cell(r, 'finish').slice(0, 80), w: len(cell(r, 'w')), d: len(cell(r, 'd')), h: len(cell(r, 'h')), price: Math.round(num(cell(r, 'price')) * 100), link: /^https?:\/\//.test(cell(r, 'link')) ? cell(r, 'link').slice(0, 400) : '' };
    const D = cell(r, 'dims').match(/\d+(?:[.,]\d+)?/g); if (D && D.length > 1) { p.w ||= len(D[0]); p.d ||= len(D[1]); if (D[2]) p.h ||= len(D[2]); } if (!p.name) p.name = [p.cat, p.code].filter(Boolean).join(' '); if (!p.name || !(p.price > 0)) { skip++; continue; } for (const k in p) if (!p[k]) delete p[k]; out.push(p); }
  return { list: out, skip };
}

/* ---------- quale prodotto per quale mobile ---------- */
const WORDS = { corner: /angolar|penisola|chaise|componibil|divano/, sofa: /divan|sofa/, armchair: /poltron/, coffee: /tavolin|salotto/, side: /tavolin|appoggio|servo/, media: /\btv\b|televis|porta ?tv|soggiorno/, bookcase: /libreri|scaffal/, sideboard: /credenz|madia/, bed: /\blett[oi]\b|matrimonial|sommier/, nightstand: /comodin/, wardrobe: /armadi|guardarob/, dresser: /cassettier|como\b|comò|settiman/, desk: /scrivani|scrittoio/, bench: /panc[ah]/, kitchen: /cucin|base|pensil/, column: /colonn/, island: /isola|penisola/, dining: /tavol[oi]\b/, chair: /sedi[ae]/, stool: /sgabell/, vanity: /lavabo|mobile bagno|consolle/, shower: /docci|box/, tub: /vasc/, wc: /\bwc\b|water|vaso|sanitar/, bidet: /bidet/, radiator: /scaldasal|termoarr|radiator/, basket: /cest/, mat: /tappet/, rug: /tappet/, lamp: /lampad|piantan/, ceiling: /lampad|sospension|plafonier/, plant: /piant[ae]\b/, pouf: /pouf|puff/, washer: /lavatric|lavasciug/, dryer: /asciugatric/, dishwasher: /lavastovigl/, fridge: /frigo/, freezer: /congelat/, stove: /cucin.*gas|piano cottura|forno/, wine: /cantinett/, split: /climatizz|condizionat/, boiler: /caldai|scaldabagn|boiler/, drying: /stendi/, lounger: /lettin|sdrai/, parasol: /ombrellon/, planter: /fiorier/, floorvase: /vas[oi]\b/, standmirror: /specchi/, screen: /paravent|separ/, lanterns: /lantern/, sculpture: /scultur/, ladder: /scalett|scala/, tv: /\btv\b|televisor/, hung: /quadr|stamp|specchi|applique/ };
const tall = new Set(['rug', 'mat']);
/** genere di mobile che si legge da un nome; '' se non si capisce */
export function kindOf(text) { const t = plain(text); for (const [k, x] of [['corner', /angolar|penisola|chaise|sectional|corner/], ['sofa', /divan|sofa/], ['armchair', /poltron|armchair|lounge/], ['nightstand', /comodin|nightstand/], ['side', /appoggio|servo ?muto|side ?table/], ['coffee', /tavolin|coffee/], ['dining', /tavol[oi]\b|dining|table/], ['stool', /sgabell|stool/], ['chair', /sedi[ae]|chair/], ['media', /porta ?tv|mobile tv/], ['bookcase', /libreri|scaffal|bookcase|shelf/], ['sideboard', /credenz|madia|sideboard/], ['wardrobe', /armadi|guardarob|wardrobe/], ['dresser', /cassettier|como\b|settiman|dresser/], ['desk', /scrivani|scrittoio|desk/], ['bench', /panc[ah]|bench/], ['bed', /\blett[oi]\b|\bbed\b/], ['lamp', /lampad|piantan|lamp/], ['pouf', /pouf|puff/], ['rug', /tappet|rug/], ['vanity', /lavabo/], ['tub', /vasca/], ['bidet', /bidet/], ['wc', /\bwc\b|water/], ['fridge', /frigo/], ['washer', /lavatric/], ['dishwasher', /lavastovigl/], ['standmirror', /specchi/], ['floorvase', /vas[oi]\b/], ['plant', /piant[ae]\b/]]) if (x.test(t)) return k; return ''; }
/** quanto un prodotto si allontana dalle misure del mobile, in metri; null se il listino non le dice */
export const away = (p, r) => { let s = 0, n = 0; for (const k of ['w', 'd', 'h']) if (p[k] && r[k] && !(k === 'h' && tall.has(r.kind))) { s += Math.abs(p[k] - r[k]); n++; } return n ? s : null; };
/** prodotti adatti alla riga r { kind, name, w, d, h }, i piu' vicini per primi */
export function find(lists, r, text = '', max = 24) {
  const T = plain(text).split(/\s+/).filter(Boolean), W = WORDS[r.kind], out = []; for (const L of lists) for (const p of L.items) { const t = p._t ||= plain([p.name, p.cat, p.brand, p.code, p.finish].filter(Boolean).join(' ')); if (T.length) { if (!T.every(w => t.includes(w))) continue; } else if (p.kind ? !(p.kind === r.kind || p.kind === 'corner' && r.kind === 'sofa' || p.kind === 'sofa' && r.kind === 'corner') : !W || !W.test(t)) continue; const a = away(p, r), same = k => k === r.kind || (k === 'sofa' || k === 'corner') && (r.kind === 'sofa' || r.kind === 'corner'), fit = p.kind ? same(p.kind) : !W || W.test(t); out.push([(fit ? 0 : 4) - (p.g ? 0.6 : 0) + (a === null ? 1.2 : a), p, L]); }
  return out.sort((a, b) => a[0] - b[0]).slice(0, max).map(([, p, L]) => ({ p, L }));
}

/* ---------- archivio ---------- */
let db = null; const open = () => db ||= new Promise(r => { try { const q = indexedDB.open('arredo-listini', 1); q.onupgradeneeded = () => q.result.createObjectStore('l', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch (e) { r(null); } });
const tx = async (how, f) => { const d = await open(); if (!d) return null; return new Promise(r => { try { const t = d.transaction('l', how), q = f(t.objectStore('l')); t.oncomplete = () => r(how === 'readonly' ? q.result : true); t.onerror = t.onabort = () => r(null); } catch (e) { r(null); } }); };
const bare = L => ({ ...L, items: L.items.map(({ _t, ...p }) => p) });
/** i listini di questo browser; `changed` avvisa chi li mostra, `cloud` chi li porta sugli altri dispositivi */
export const shelf = { all: [], ready: null, cloud: null, changed: () => {},
  load() { return this.ready ||= tx('readonly', s => s.getAll()).then(l => { this.all = (l || []).sort((a, b) => a.name.localeCompare(b.name, 'it')); this.changed(); }); },
  async put(L, quiet) { L.at ||= Date.now(); this.all = [...this.all.filter(x => x.id !== L.id), L].sort((a, b) => a.name.localeCompare(b.name, 'it')); const ok = await tx('readwrite', s => s.put(bare(L))); this.changed(); if (!quiet && this.cloud) this.cloud.put(bare(L)); return !!ok; },
  async drop(id, quiet) { this.all = this.all.filter(x => x.id !== id); await tx('readwrite', s => s.delete(id)); this.changed(); if (!quiet && this.cloud) this.cloud.drop(id); }
};
