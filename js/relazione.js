// Dal progetto alle parole e ai numeri: descrizioni, abaco degli arredi, finiture, luci, infissi e superfici.
// Qui non si disegna niente: lo usano il dossier PDF e l'elenco per il foglio di calcolo.
import { called } from './materie.js';
import { headOf } from './porte.js';
import { measures, wallArea, slope } from './tetto.js';
import { area, bbox, frames, doorsOf, windowsOf } from './geom.js';
import { opening, glazing, summary } from './layout.js';
import { describe, partsOf, specOf } from './furniture.js';
import { partName, METALS, PAPERS } from './custom.js';
import { lch } from './colors.js';
import { USES, beyond, spot } from './home.js';
import { label } from './pilastri.js';

/** nome di un colore come lo direbbe un campionario */
export function hue(c) {
  const [L, C, h] = lch(c); if (C < 0.012) return L > 0.94 ? 'bianco' : L > 0.82 ? 'grigio perla' : L > 0.6 ? 'grigio' : L > 0.36 ? 'grigio scuro' : 'nero'; const warm = h > 25 && h < 115;
  if (warm) { if (L < 0.3) return 'nero caldo'; if (C < 0.05) return L > 0.95 ? 'bianco caldo' : L > 0.89 ? 'avorio' : L > 0.8 ? 'sabbia' : L > 0.62 ? 'tortora' : L > 0.42 ? 'fango' : 'testa di moro'; if (L > 0.88) return 'crema'; if (h > 78) return L > 0.72 ? (C > 0.1 ? 'giallo ocra' : 'paglia') : L > 0.5 ? (C > 0.09 ? 'ocra' : 'miele') : 'oliva'; if (h > 48) return L > 0.7 ? (C > 0.1 ? 'albicocca' : 'beige') : L > 0.52 ? (C > 0.13 ? 'arancio' : 'cammello') : L > 0.38 ? 'noce' : 'cioccolato'; return L > 0.75 ? 'rosa pesca' : L > 0.6 ? 'terracotta chiaro' : L > 0.46 ? (C > 0.16 ? 'rosso' : 'terracotta') : L > 0.36 ? 'mattone' : 'bordeaux'; }
  if (L < 0.27) return 'nero'; const fam = h < 25 || h >= 345 ? ['rosa', 'rosa antico', 'bordeaux'] : h < 145 ? ['verde chiaro', 'verde salvia', 'verde oliva'] : h < 178 ? ['verde acqua', 'verde bosco', 'verde scuro'] : h < 215 ? ['acquamarina', 'ottanio', 'petrolio'] : h < 285 ? ['azzurro polvere', 'carta da zucchero', 'blu notte'] : ['glicine', 'malva', 'prugna']; return fam[L > 0.72 ? 0 : L > 0.44 ? 1 : 2];
}
export const it = (n, d = 2) => (n + 1e-7).toFixed(d).replace('.', ','), cm = v => String(Math.round(v * 100)), cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const FLAT = ['rug', 'mat'], LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; export const wallName = k => LET[k] || 'P' + (k + 1);
const MAT = { linen: 'Lino', boucle: 'Bouclé', velvet: 'Velluto', leather: 'Cuoio', brocade: 'Broccato', wood: 'Legno', gloss: 'Legno lucido', lacquer: 'Laccato', matte: 'Pittura opaca', plaster: 'Finitura a calce', paper: 'Carta da parati', brick: 'Mattoni a vista', stone: 'Pietra', concrete: 'Cemento', marble: 'Marmo', zellige: 'Piastrelle smaltate', terrazzo: 'Graniglia', ceramic: 'Ceramica', brass: 'Metallo', metal: 'Metallo', steel: 'Acciaio', glass: 'Cristallo', planks: 'Parquet a doghe', herring: 'Parquet a spina di pesce', tiles: 'Lastre effetto marmo', cotto: 'Cotto', cementine: 'Cementine', checker: 'Piastrelle a scacchiera', carpet: 'Moquette', tatami: 'Tatami', flat: 'Tinta' };
/** nome leggibile di un materiale: tipo, disegno, colore */
export function finish(spec, short) {
  if (!spec) return ''; if (spec[0] === 'own') return called(spec[2], short); const [k, c, x] = spec, m = METALS.find(q => q[1] === c); if (k === 'steel') return 'Acciaio'; let n = MAT[k] || cap(k); if (short && k === 'matte') n = 'Opaco';
  if (k === 'paper') { const p = PAPERS.find(q => q[0] === x); if (p) n += ' ' + p[1].toLowerCase(); } const h = m ? m[2] : c && c[0] === '#' ? hue(c) : ''; return n + (h ? ', ' + h : '');
}
export const hexOf = spec => spec && spec[1] && spec[1][0] === '#' ? spec[1].toUpperCase() : '';

/* ---------- abaco ---------- */
/** impronta di un arredo per listini e preventivo: genere | nome | misure | finiture */
export const markOf = r => [r.kind === 'hung' ? 'hung-' + r.type : r.kind, r.name, [r.w, r.d, r.h].map(cm).join('x'), r.mats.map(p => p.spec.join(' ')).join(',')].join('|');
/** la riga di abaco di un pezzo solo */
const real = i => i.pro && i.pro.f ? [{ part: 'Finitura', spec: ['pro', i.pro.f], text: i.pro.f }] : null;
export const rowOf = (i, style, name) => { const d = describe(i, style); return { name, kind: i.kind, w: d.w, d: d.d, h: FLAT.includes(i.kind) ? 0 : d.h, mats: real(i) || partsOf(i, style).slice(0, 4).map(s => ({ spec: specOf(i, s, style) })) }; };
/** arredi della stanza `q`, uguali raggruppati, dal piu' ingombrante; m e' la sua copia in 3D */
export function schedule(q, m, no) {
  const all = [...m.plan.items.filter(i => i.kind !== 'chaise'), ...m.groups.map(g => g.userData.item).filter(i => i.kind === 'ceiling')], by = new Map(), ART = { art: 'Quadro', mirror: 'Specchio', lamp: 'Applique' };
  for (const i of all) { const d = describe(i, m.style), name = m.name(i), mats = real(i) || partsOf(i, m.style).slice(0, 4).map(s => { const f = specOf(i, s, m.style); return { part: partName(i.kind, s), spec: f, text: finish(f, true) }; }), key = name + (i.pro ? i.pro.c || i.pro.g : '') + [d.w, d.d, d.h].map(cm) + JSON.stringify(mats.map(p => p.spec)); if (by.has(key)) by.get(key).items.push(i); else by.set(key, { ...(i.own ? { own: 1 } : {}), name, w: d.w, d: d.d, h: FLAT.includes(i.kind) ? 0 : d.h, kind: i.kind, items: [i], mats, note: i.pro && (i.pro.b || i.pro.c) ? [i.pro.b, i.pro.c].filter(Boolean).join(', ') : i.kind === 'ceiling' ? 'A soffitto' : i.up ? `A parete, a ${cm(i.up)} cm da terra` : '' }); }
  const bulk = r => r.kind === 'ceiling' ? -1 : FLAT.includes(r.kind) ? 0 : r.w * r.d, rows = [...by.values()].sort((a, b) => bulk(b) - bulk(a)), hung = new Map();
  for (const h of m.hung || []) { if (!h.o) continue; const key = h.type + cm(h.w) + 'x' + cm(h.h) + h.form; if (hung.has(key)) hung.get(key).items.push(h); else hung.set(key, { name: ART[h.type] || 'Quadro', w: h.w, d: 0, h: h.h, kind: 'hung', type: h.type, items: [h], mats: h.frame && h.type !== 'lamp' ? [{ part: 'Cornice', spec: h.frame, text: finish(h.frame, true) }] : [], note: 'A parete, lato ' + wallName(h.k) }); }
  for (const h of hung.values()) h.note = 'A parete, ' + (new Set(h.items.map(i => i.k)).size > 1 ? 'lati ' : 'lato ') + [...new Set(h.items.map(i => wallName(i.k)))].join(', ');
  const tv = m.plan.items.filter(i => i.tv); if (tv.length) rows.push({ name: 'Televisore', w: 0, d: 0, h: 0, kind: 'tv', items: tv, mats: [], note: 'Ingombro indicativo' });
  const list = [...rows, ...hung.values()]; list.forEach((r, n) => { r.code = no + '.' + String(n + 1).padStart(2, '0'); r.qty = r.items.length; }); return list;
}
export const dims = r => r.kind === 'tv' ? 'a scelta' : r.kind === 'hung' ? `${cm(r.w)} × ${cm(r.h)}` : [r.w, r.d, ...(r.h ? [r.h] : [])].map(cm).join(' × ');

/* ---------- finiture, luci, aperture ---------- */
const wallSpec = (m, k) => { const s = m.skin(), own = m.side(k), wet = m.type === 'bagno', ext = m.room.use === 'balcone'; if (own.mat) return own.mat; if (ext) return ['plaster', '#e9e0d0']; const W = m.face[k], feat = m.type !== 'cucina' && W !== 'slats' && (k === m.plan.focal || (!wet && m.backWalls().includes(k))); return feat ? (wet ? s.mats.tile : s.mats.feature) : s.mats.wall; };
export function finishes(q, m) {
  const s = m.skin(), ext = q.use === 'balcone', ver = ext && !!q.room.ver, out = [], L = q.look || {}, F = frames(q.room); out.push({ what: 'Pavimento', spec: q.type === 'bagno' ? s.mats.bathfloor : s.mats.floor });
  const groups = new Map(); F.forEach((f, k) => { if (ext && !(q.room.fac || [0]).includes(k)) return; const w = wallSpec(m, k), key = JSON.stringify(w); if (!groups.has(key)) groups.set(key, { spec: w, k: [] }); groups.get(key).k.push(k); }); const G = [...groups.values()].sort((a, b) => b.k.length - a.k.length); for (const g of G) out.push({ what: G.length === 1 ? (ext ? 'Facciata' : 'Pareti') : (g.k.length > 1 ? 'Pareti ' : 'Parete ') + g.k.map(wallName).join(', '), spec: g.spec });
  const extra = { slats: 'listelli in legno', boiserie: 'boiserie', perlinato: 'perlinato', panels: 'riquadri', doghe: 'zoccolatura a doghe' }, on = Object.entries(m.face || {}).filter(([, v]) => extra[v]); for (const v of new Set(on.map(e => e[1]))) out.push({ what: 'Rivestimento', spec: v === 'slats' ? s.mats.wood : s.mats.trim, text: cap(extra[v]) + ', ' + (on.filter(e => e[1] === v).length === F.length ? 'tutte le pareti' : 'lato ' + on.filter(e => e[1] === v).map(e => wallName(+e[0])).join(', ')) });
  if (q.room.caldo) out.push({ what: 'Riscaldamento a pavimento', spec: ['matte', '#c9785c'], text: 'Sotto tutto il pavimento della stanza' }); if (q.look?.post && (q.room.pil || []).some(p => !p.st)) out.push({ what: 'Pilastri', spec: q.look.post }); if (ver) { out.push({ what: 'Struttura della veranda', spec: q.look?.frame || ['metal', '#26282a'], text: q.look?.rail === 'muretto' ? 'Vetrate su muretto' : 'Vetrate a tutta altezza' }); out.push(q.look?.roof === 'vetro' ? { what: 'Copertura', spec: ['glass'], text: 'Vetro su travetti' } : { what: 'Soffitto', spec: s.mats.ceiling }); }
  if (ext) return out; out.push({ what: 'Soffitto', spec: s.mats.ceiling }); out.push({ what: 'Battiscopa e infissi', spec: s.mats.trim }); if (q.type === 'cucina' || q.type === 'bagno') out.push({ what: q.type === 'cucina' ? 'Paraschizzi' : 'Piastrelle', spec: s.mats.tile }); if (m.curtained) out.push({ what: 'Tende', spec: s.mats.curtain }); void L; return out;
}
/** elenco dei punti luce della stanza */
export function lights(m) { const by = new Map(); for (const l of m.lux || []) { const n = l.name.replace(/ \d+$/, ''), c = /^(\d+) faretti/.exec(l.name); if (c) by.set('Faretti a soffitto', +c[1]); else by.set(n, (by.get(n) || 0) + 1); } return [...by].map(([n, c]) => ({ name: n.replace(/^Lume: /, 'Lume su ').replace('LED: ', 'Striscia LED, '), qty: c })); }

/** porte e finestre di tutto il progetto, contate una volta sola anche quando servono due stanze */
export function openings(rooms, P, floors) {
  const list = [], nameOf = id => (rooms.find(r => r.id === id) || {}).name; const put = (o, q, w, to) => { const g = o.kind === 'window' ? glazing(q.room, o) : null, H = q.room.h; list.push({ kind: o.kind === 'window' ? 'Finestra' : o.glass ? 'Portafinestra' : o.open ? 'Varco' : o.entry ? 'Porta d’ingresso' : 'Porta', room: q.name, to, wall: wallName(o.wall), w, h: g ? g.h : headOf(o, H), sill: g ? g.y0 : 0 }); };
  if (P) for (const [P1, o] of (floors ? floors.map(l => l.P) : [P]).flatMap(p => p.ops.map(o => [p, o]))) { const q = rooms.find(r => r.id === o.room), b = beyond(P1, o); if (q) put(o, q, opening(q.room, o).w, b ? nameOf(b.room.id) || '' : ''); else if (b) { const z = rooms.find(r => r.id === b.room.id); if (z) put({ ...o, wall: b.wall }, z, spot(P1, o).w, ''); } }
  else for (const q of rooms) for (const o of q.room.ops) put(o, q, opening(q.room, o).w, '');
  const rank = { 'Porta d’ingresso': 0, Porta: 1, Portafinestra: 2, Finestra: 3 }; list.sort((a, b) => rank[a.kind] - rank[b.kind]); let p = 0, f = 0; for (const o of list) o.code = o.kind === 'Finestra' || o.kind === 'Portafinestra' ? 'F' + ++f : 'P' + ++p; return list;
}
/** superfici da rivestire, al netto delle aperture */
export function surfaces(q) {
  const r = q.room, F = frames(r), per = F.reduce((a, f) => a + f.L, 0), A = area(r.poly), ext = q.use === 'balcone' && !r.ver, ver = !!r.ver, facs = r.fac || [0], holes = r.ops.reduce((a, o) => a + opening(r, o).w * (o.kind === 'window' ? glazing(r, o).h : headOf(o, r.h)), 0), doors = doorsOf(r).reduce((a, o) => a + opening(r, o).w, 0);
  const V = measures(r); return { area: A, h: ext ? 0 : V.mean, per, vol: ext ? 0 : V.vol, wall: ext ? 0 : F.reduce((a, f, k) => a + (!ver || facs.includes(k) ? wallArea(r, f) : 0), 0) - holes, ceil: ext ? 0 : V.ceil - V.glass, skirt: ext ? 0 : per - doors };
}

/* ---------- testi ---------- */
const NUM = ['zero', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei'], many = (n, a, b) => (NUM[n] || n) + ' ' + (n === 1 ? a : b), join = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
export function describeRoom(q, m, P) {
  const b = bbox(q.room.poly), A = area(q.room.poly), shape = q.room.poly.length === 4 && Math.abs(b.w * b.d - A) < 0.05, ext = q.use === 'balcone', ver = ext && !!q.room.ver, T = [], w = windowsOf(q.room), g = doorsOf(q.room).filter(o => o.glass);
  T.push(`${q.name === USES[q.use].n ? cap(USES[q.use].in) : ver && q.name === 'Veranda' ? 'La veranda' : q.name} misura ${it(b.w)} × ${it(b.d)} m${shape ? '' : ' di ingombro massimo'}, per ${it(A, 1)} m²${ext && !ver ? '' : slope(q.room) ? ` con soffitto a ${q.room.tetto.t === 'falda' ? 'una falda' : 'due falde'}, da ${it(slope(q.room).lo)} a ${it(q.room.h)} m` : ` con altezza interna di ${it(q.room.h)} m`}.` + (ext ? '' : ' ' + (w.length + g.length ? `La luce naturale entra da ${join([w.length && many(w.length, 'finestra', 'finestre'), g.length && many(g.length, 'portafinestra', 'portefinestre')].filter(Boolean))}, sul lato ${[...new Set([...w, ...g].map(o => wallName(o.wall)))].join(' e ')}.` : 'L’ambiente è cieco: l’illuminazione è affidata alle lampade.')));
  if (P) { const to = [...new Set(q.room.ops.filter(o => o.kind === 'door').map(o => { const r = P.rooms.find(x => x.id === q.id), y = r && beyond(P, { ...o, room: q.id }); return y && y.room.id; }).filter(Boolean))].map(id => P.names.get(id).toLowerCase()); if (to.length) T[0] += ` Comunica con ${join(to)}.`; }
  if (ver) T[0] += ` È un balcone chiuso con vetrate ${q.look?.rail === 'muretto' ? 'su muretto' : 'a tutta altezza'}${q.look?.roof === 'vetro' ? ' e copertura in vetro' : ''}.`; const st = (q.room.pil || []).filter(p => p.st); for (const p of st) T[0] += p.st === 'vano' ? ' Qui arriva la scala dal piano di sotto.' : ` Una scala ${p.round ? 'a chiocciola' : 'a rampa'} porta al piano di sopra.`; const pl = (q.room.pil || []).filter(p => !p.st); if (pl.length) T[0] += pl.length === 1 ? ` C’è un pilastro da ${label(pl[0])}.` : ` Ci sono ${pl.length} pilastri: ${join(pl.map(p => label(p)))}.`;
  if (!q.plan.items.length) { T.push('L’ambiente è lasciato vuoto, pronto per essere arredato.'); return T; }
  const text = q.plan.id === 'mine' ? `La disposizione è stata definita a mano${q.plan.from && q.plan.from !== 'Stanza vuota' ? `, a partire dallo schema “${q.plan.from}”` : ', pezzo per pezzo'}.` : `Lo schema scelto è “${q.plan.name}”. ${q.plan.text}`, n = ['soggiorno', 'cucina', 'camera', 'bagno'].includes(q.use) ? q.plan.note || summary(q.type, q.plan.items) : ''; T.push(text + (n ? ` ${cap(n)}.` : ''));
  const F = finishes(q, m), fl = F.find(f => f.what === 'Pavimento'), pa = F.filter(f => /^(Paret|Facciata)/.test(f.what)), low = s => s[0].toLowerCase() + s.slice(1); T.push(`A pavimento ${low(finish(fl.spec))}. ${ext ? 'In facciata' : 'Alle pareti'} ${join(pa.map((f, n) => low(finish(f.spec)) + (n ? ` (${low(f.what).replace('parete', 'lato').replace('pareti', 'lati')})` : '')))}.`);
  const l = lights(m); if (l.length && (!ext || ver)) T.push(`Punti luce: ${join(l.slice(0, 4).map(x => (x.qty > 1 ? x.qty + ' ' : '') + low(x.name)))}.`); return T;
}
/** colori del progetto, con il compito di ognuno */
export function palette(style, uses) {
  const m = style.mats, has = u => uses.some(x => x === u), L = [['Pareti', m.wall], ['Parete di fondo', m.feature], ['Tessuto principale', m.body], ['Secondo tessuto', m.alt], ['Accento', m.accent], ['Legno', m.wood], ['Pavimento', m.floor], ['Pietra', m.stone], ['Metallo', m.metal], ['Tende', m.curtain]]; if (has('cucina') || has('bagno')) L.push(['Ante', m.front], ['Piastrelle', m.tile]); return L.filter(l => hexOf(l[1])).map(([role, spec]) => ({ role, spec, hex: hexOf(spec), name: cap(hue(spec[1])), mat: finish(spec).split(',')[0] }));
}
export const useIn = u => USES[u].in;
