// Gli stili sono dati: per aggiungerne uno basta una nuova voce qui o in atlas.js, senza toccare il resto.
import { ATLAS } from './atlas.js';
import { lch, hex, mix, lighten } from './colors.js';
// Ogni materiale e' [tipo, colore, extra]; le palette sostituiscono solo le voci indicate.
export const STYLES = [
  {
    id: 'contemporaneo', fam: 'essenziali', aka: 'moderno, attuale, modern', opt: { mirror: 'tondo' }, name: 'Contemporaneo', text: 'Volumi bassi e morbidi, bouclé, travertino.',
    field: '#4a3a33', forms: { sofa: 'block', chair: 'tub', coffee: 'drum', media: 'float', book: 'niche', lamp: 'arc', ceiling: 'ring', dining: 'slab', seat: 'tubchair', rug: 'astratto', art: 'forme', wall: 'plain', plant: 'pachira' },
    mats: { floor: ['planks', '#b39470'], wall: ['plaster', '#e6dfd4'], feature: ['plaster', '#c9b8a4'], ceiling: ['matte', '#f4f0ea'], trim: ['matte', '#efeae2'], body: ['boucle', '#e9e1d3'], alt: ['boucle', '#a8583c'], accent: ['linen', '#7d4a37'], wood: ['wood', '#6e4b34'], metal: ['metal', '#2b2725'], stone: ['marble', '#dccbb4', '#b79f83'], curtain: ['linen', '#e8e0d2'], pot: ['matte', '#cdbba5'] },
    rug: ['#e4dac9', '#c79f82', '#b9ad98'], art: ['#efe6d8', '#a8583c', '#3b322d', '#d3a57c'],
    palettes: [{ name: 'Terracotta', dots: ['#e9e1d3', '#a8583c', '#6e4b34'] },
      { name: 'Salvia', dots: ['#d9d6c6', '#7e8a70', '#4b3a2e'], field: '#3e4638', mats: { alt: ['boucle', '#7e8a70'], accent: ['linen', '#56624b'], feature: ['plaster', '#b9bda8'], wood: ['wood', '#4b3a2e'] }, rug: ['#e2decf', '#a3ab93', '#c5bfa9'], art: ['#ecead9', '#7e8a70', '#33382c', '#c8b48c'] },
      { name: 'Grafite', dots: ['#5b5957', '#c9b79f', '#2b2725'], field: '#2d2b2a', mats: { body: ['boucle', '#64615e'], alt: ['boucle', '#c9b79f'], accent: ['linen', '#1f1d1c'], feature: ['plaster', '#85807a'], wood: ['wood', '#38291f'], floor: ['planks', '#8e7458'] }, rug: ['#cfc9c0', '#8d8780', '#a79f95'], art: ['#e5e0d8', '#2b2725', '#c9b79f', '#8d8780'] }],
    more: [['Blu fumo', '#dcd9d2', '#4f687a', '#8a5a3c', '#b4c0c6'], ['Prugna', '#ddd0c8', '#6b3f4d', '#b98a5a', '#c2a9a6', { wood: '#5a3a2e' }], ['Miele', '#ebe0cb', '#c4923f', '#5f4a34', '#dfc99c', { wood: '#a5784a' }]]
  },
  {
    id: 'scandinavo', fam: 'essenziali', aka: 'nordico, danese, svedese, hygge, nordic', opt: { front: 'feature' }, name: 'Scandinavo', text: 'Legno chiaro, lino e tanta luce.',
    field: '#36576a', forms: { sofa: 'slim', chair: 'frame', coffee: 'tripod', media: 'legs', book: 'open', lamp: 'tripod', ceiling: 'dome', dining: 'taper', seat: 'wishbone', rug: 'berbero', art: 'campi', wall: 'plain', plant: 'ficus' },
    mats: { floor: ['planks', '#d3b48c'], wall: ['plaster', '#f1f0ec'], feature: ['plaster', '#c4d2d6'], ceiling: ['matte', '#fafaf8'], trim: ['matte', '#ffffff'], body: ['linen', '#c3c7c6'], alt: ['linen', '#4d7488'], accent: ['linen', '#d9a441'], wood: ['wood', '#cfa577'], metal: ['metal', '#33383b'], stone: ['marble', '#f2f0ec', '#b9bcbd'], curtain: ['linen', '#f6f5f1'], pot: ['matte', '#f0eee9'] },
    rug: ['#f2ede2', '#4a4a48', '#4a4a48'], art: ['#f5f2ea', '#4d7488', '#d9a441', '#2f4450'],
    palettes: [{ name: 'Fiordo', dots: ['#c3c7c6', '#4d7488', '#d9a441'] },
      { name: 'Bosco', dots: ['#e3ddcf', '#4f6b52', '#b7793f'], field: '#34503b', mats: { body: ['linen', '#e3ddcf'], alt: ['linen', '#4f6b52'], accent: ['linen', '#b7793f'], feature: ['plaster', '#c5cfbd'] }, art: ['#f3efe4', '#4f6b52', '#b7793f', '#2c3b2e'] },
      { name: 'Aurora', dots: ['#d8c6c0', '#b8695f', '#5b5f6b'], field: '#7a4640', mats: { body: ['linen', '#d9cbc5'], alt: ['linen', '#b8695f'], accent: ['linen', '#5b5f6b'], feature: ['plaster', '#e3cfc7'] }, art: ['#f6eee9', '#b8695f', '#5b5f6b', '#e2ad8f'] }],
    more: [['Neve', '#e9e6df', '#a9a49a', '#3a3c3d', '#e3e1db'], ['Mirtillo', '#d6d5d6', '#4a4f78', '#c98a6a', '#cdd0dc'], ['Lichene', '#dfdfd2', '#93a37c', '#d0a45c', '#d3dac6']]
  },
  {
    id: 'classico', fam: 'epoca', aka: 'tradizionale, inglese club, classic', opt: { mirror: 'quadro', frame: 'metallo', bathfloor: '#e6dfd2' }, name: 'Classico', text: 'Boiserie, capitonné e noce lucido.',
    field: '#23402f', forms: { sofa: 'roll', chair: 'wing', coffee: 'turned', media: 'panel', book: 'cornice', lamp: 'column', ceiling: 'chandelier', dining: 'turned', seat: 'medallion', rug: 'persiano', art: 'paesaggio', wall: 'boiserie', plant: 'ficus' },
    mats: { floor: ['herring', '#9a6a40'], wall: ['matte', '#e9e3d3'], feature: ['matte', '#8fa08b'], ceiling: ['matte', '#f6f2e8'], trim: ['matte', '#f4efe2'], body: ['velvet', '#2f5a43'], alt: ['velvet', '#c8ab72'], accent: ['velvet', '#8c2f33'], wood: ['gloss', '#5c2f1a'], metal: ['brass', '#c9a255'], stone: ['marble', '#ece6da', '#8f8577'], curtain: ['velvet', '#3a6049'], pot: ['lacquer', '#f1ede4'] },
    rug: ['#8a2a2c', '#d9bf8a', '#1f3550'], art: ['#e6cfa1', '#8fa9b5', '#e9b56d', '#4b5a3c', '#2e3a28'],
    palettes: [{ name: 'Smeraldo', dots: ['#2f5a43', '#c8ab72', '#8c2f33'] },
      { name: 'Bordeaux', dots: ['#6d2230', '#d8c39a', '#2b3a55'], field: '#551a26', mats: { body: ['velvet', '#742635'], alt: ['velvet', '#d8c39a'], accent: ['velvet', '#2b3a55'], feature: ['matte', '#b99a92'], curtain: ['velvet', '#7a2c39'] }, rug: ['#22324e', '#d9bf8a', '#7a2430'] },
      { name: 'Porcellana', dots: ['#ddd5c2', '#6f8fa8', '#c9a255'], field: '#3d5a73', mats: { body: ['velvet', '#ddd3bd'], alt: ['velvet', '#6f8fa8'], accent: ['velvet', '#c39a4a'], feature: ['matte', '#a9bcc8'], curtain: ['velvet', '#8ba6b9'] }, rug: ['#d9cfb8', '#5f7f98', '#a9bcc8'] }],
    more: [['Blu Savoia', '#2f4668', '#d3bd8a', '#7a2a33', '#a3b0bf', { rug: ['#7a2a33', '#d9bf8a', '#22344f'], curtain: '#35507a' }], ['Tabacco', '#8a5f38', '#d8c8a5', '#2f4a3c', '#c4b08c', { curtain: '#8a6540' }], ['Rosa antico', '#c79a94', '#e0d2b4', '#5f7a6a', '#dcc3b8', { curtain: '#cfa59d' }]]
  },
  {
    id: 'industriale', fam: 'materia', aka: 'loft, rustrial, urban, urbano, new york', opt: { win: 'ferro', door: 'legno', frame: 'metallo', front: ['lacquer', '#2c2e2f'], tile: '#e8e4dc' }, name: 'Industriale', text: 'Cuoio, ferro nero e mattone a vista.',
    field: '#5e2f1f', forms: { sofa: 'steel', chair: 'sling', coffee: 'steel', media: 'steel', book: 'steel', lamp: 'studio', ceiling: 'factory', dining: 'steel', seat: 'metal', rug: 'consunto', art: 'segno', wall: 'brick', plant: 'ficus' },
    mats: { floor: ['concrete', '#a29d96'], wall: ['plaster', '#cfcac2'], feature: ['brick', '#a4553b'], ceiling: ['matte', '#d9d5cf'], trim: ['matte', '#36322f'], body: ['leather', '#97532b'], alt: ['leather', '#3a2a22'], accent: ['linen', '#4c5a5e'], wood: ['wood', '#7f5836'], metal: ['metal', '#1f1e1e'], stone: ['concrete', '#8f8a84'], curtain: ['linen', '#8b8780'], pot: ['concrete', '#7d7974'] },
    rug: ['#8b8178', '#4a5a66', '#7b3f2c'], art: ['#e2dbd0', '#1f1e1e', '#97532b', '#4c5a5e'],
    palettes: [{ name: 'Cognac', dots: ['#97532b', '#3a2a22', '#a4553b'] },
      { name: 'Officina', dots: ['#34383a', '#a86a3a', '#c9c3ba'], field: '#2c3438', mats: { body: ['leather', '#3a3e40'], alt: ['leather', '#a86a3a'], accent: ['linen', '#b98a3a'], feature: ['brick', '#b9aea2'], floor: ['planks', '#7d5d42', 1.2] } },
      { name: 'Petrolio', dots: ['#275058', '#97532b', '#8f8a84'], field: '#1c434a', mats: { body: ['velvet', '#275a63'], alt: ['leather', '#97532b'], accent: ['linen', '#c48a3d'], feature: ['brick', '#8f4a36'] }, art: ['#e2dbd0', '#275058', '#97532b', '#1f1e1e'] }],
    more: [['Verde bottiglia', '#2f4a3a', '#97532b', '#c49a4a', '#a4553b', { bodyT: 'velvet' }], ['Zinco', '#77797a', '#2b2b2b', '#c4692f', '#c4beb5'], ['Tabacco', '#6d4428', '#a58a63', '#7a2f28', '#94503a']]
  },
  {
    id: 'japandi', fam: 'essenziali', aka: 'giapponese scandinavo, nippo scandinavo', opt: { door: 'legno', win: 'legno', front: 'wood', tile: '#d8cfbd', bathfloor: '#cfc4b2', mirror: 'tondo' }, name: 'Japandi', text: 'Linee basse, listelli e carta di riso.',
    field: '#5d5a45', forms: { sofa: 'platform', chair: 'low', coffee: 'pebble', media: 'slat', book: 'open', lamp: 'paper', ceiling: 'paper', dining: 'slab', seat: 'round', rug: 'bordo', art: 'segno', wall: 'slats', plant: 'olivo' },
    mats: { floor: ['planks', '#c2a27a', 0.7], wall: ['plaster', '#e5ddcf'], feature: ['wood', '#a57c53'], ceiling: ['matte', '#f3eee4'], trim: ['wood', '#a57c53'], body: ['linen', '#dcd2bf'], alt: ['linen', '#6d6a52'], accent: ['linen', '#3c3a35'], wood: ['wood', '#a57c53'], metal: ['metal', '#2a2826'], stone: ['marble', '#8e877c', '#6d675e'], curtain: ['linen', '#eae3d5'], pot: ['matte', '#57524a'] },
    rug: ['#d8cdb8', '#8a7f69', '#8a7f69'], art: ['#efe8da', '#2a2826', '#2a2826', '#8b4a36'],
    palettes: [{ name: 'Muschio', dots: ['#dcd2bf', '#6d6a52', '#a57c53'] },
      { name: 'Indaco', dots: ['#d9d3c6', '#34465e', '#7c5638'], field: '#2c3c52', mats: { alt: ['linen', '#34465e'], accent: ['linen', '#8fa0b0'], wood: ['wood', '#7c5638'], feature: ['wood', '#7c5638'], trim: ['wood', '#7c5638'] }, art: ['#efe8da', '#34465e', '#1e2937', '#7c5638'] },
      { name: 'Argilla', dots: ['#c9a78c', '#7a4a36', '#4a3627'], field: '#6b4030', mats: { body: ['linen', '#d2b59c'], alt: ['linen', '#7a4a36'], accent: ['linen', '#efe5d6'], wood: ['wood', '#543c2a'], feature: ['wood', '#543c2a'], trim: ['wood', '#543c2a'], floor: ['planks', '#a88762', 0.7] } }],
    more: [['Sesamo', '#e6dcc6', '#a98f68', '#4a4036', '#8a6240', { wood: '#8a6240', trim: '#8a6240' }], ['Grafite', '#8a857b', '#3a3a38', '#c9a97f', '#5a4230', { wood: '#5a4230', trim: '#5a4230' }], ['Loto', '#e8dcd2', '#b58a84', '#5f6455', '#b58d63', { wood: '#b58d63', trim: '#b58d63' }]]
  },
  {
    id: 'deco', fam: 'novecento', aka: 'neo déco, neo deco, anni 20, art deco', opt: { mirror: 'raggi', frame: 'metallo' }, name: 'Art Déco', text: 'Velluti a cannelloni, ottone e marmo scuro.',
    field: '#123f4d', forms: { sofa: 'channel', chair: 'shell', coffee: 'brassdrum', media: 'fluted', book: 'brass', lamp: 'globe', ceiling: 'tiers', dining: 'pedestal', seat: 'shellchair', rug: 'ventagli', art: 'raggi', wall: 'panels', plant: 'palma' },
    mats: { floor: ['tiles', '#e9e4dc', '#9a948c'], wall: ['matte', '#d9d3ca'], feature: ['matte', '#1f5564'], ceiling: ['matte', '#efebe4'], trim: ['brass', '#c8a14f'], body: ['velvet', '#1b5a6b'], alt: ['velvet', '#c77f77'], accent: ['velvet', '#d2a144'], wood: ['gloss', '#2f1d17'], metal: ['brass', '#cda552'], stone: ['marble', '#1d2423', '#d8d2c4'], curtain: ['velvet', '#23606f'], pot: ['brass', '#c8a14f'] },
    rug: ['#e5ddd0', '#1b5a6b', '#c9a65c'], art: ['#0f2d36', '#cda552', '#1b5a6b', '#c77f77'],
    palettes: [{ name: 'Pavone', dots: ['#1b5a6b', '#c77f77', '#cda552'] },
      { name: 'Rubino', dots: ['#7c1f35', '#e0c9b0', '#cda552'], field: '#5a1526', mats: { body: ['velvet', '#862440'], alt: ['velvet', '#dfc5ab'], accent: ['velvet', '#1c1a1d'], feature: ['matte', '#4f1b2a'], curtain: ['velvet', '#862440'] }, rug: ['#eadfce', '#7c1f35', '#c9a65c'], art: ['#2a0c14', '#cda552', '#7c1f35', '#e0c9b0'] },
      { name: 'Cipria', dots: ['#d9a79b', '#3f4a46', '#cda552'], field: '#8a4f49', mats: { body: ['velvet', '#d8a398'], alt: ['velvet', '#3a5b52'], accent: ['velvet', '#cda552'], feature: ['matte', '#c79a8f'], curtain: ['velvet', '#e3beb4'], stone: ['marble', '#efe8e2', '#a08d86'] }, rug: ['#f0e6da', '#c78d82', '#c9a65c'], art: ['#f0ddd2', '#c78d82', '#cda552', '#3a5b52'] }],
    more: [['Smeraldo', '#1f5a47', '#d9b9a0', '#cda552', '#24594a'], ['Avorio e nero', '#eadfcb', '#262324', '#cda552', '#3a3634'], ['Ametista', '#4f3560', '#d3a9a0', '#cda552', '#4a3658']]
  }
];

/* ---------- famiglie ---------- */
export const FAMILIES = [['essenziali', 'Essenziali'], ['materia', 'Natura e materia'], ['epoca', 'Classici e d’epoca'], ['novecento', 'Novecento e colore'], ['mondo', 'Dal mondo']];
/** termini che si cercano spesso ma non indicano un aspetto: li spieghiamo invece di inventarli */
export const NOT_STYLES = [[/feng/, 'Il Feng Shui è una filosofia su come disporre la casa, non un aspetto: puoi seguirlo con qualsiasi stile. I più vicini sono Giapponese e Japandi.', ['giapponese', 'japandi']], [/made in|italian/, 'Made in Italy indica da dove arriva un arredo, non che aspetto ha. Se cerchi il gusto italiano di oggi, parti da questi.', ['contemporaneo', 'quiet', 'mediterraneo']], [/salva ?spazio|piccol/, 'Salvaspazio è un modo di organizzare la stanza. Scrivi le misure vere e le disposizioni si adattano; questi stili alleggeriscono di più.', ['minimal', 'scandinavo', 'japandi']]];

/* ---------- palette ---------- */
const BASE_MATS = { ceiling: ['matte', '#f6f2ea'], trim: ['matte', '#f3eee4'], curtain: ['linen', '#eee6d8'], pot: ['matte', '#cdbba5'], accent: ['linen'] };
const DEEP = c => { const [L, C, h] = lch(c); return hex(Math.min(L, 0.36), Math.min(C, 0.09), h); };
const put = (spec, c) => [spec[0], c, ...spec.slice(2)];
/** da pochi colori a tutti i materiali della stanza; vale per le palette pronte e per quelle create da chi usa il sito */
function dress(s, name, c, x = {}) {
  const B = s.mats, m = { body: [x.bodyT || B.body[0], c.body], alt: put(B.alt, c.alt), accent: put(B.accent, c.accent) }, F = B.feature, w = x.wood || c.wood || B.wood[1];
  m.wood = put(B.wood, w); m.feature = F[0] === 'paper' ? ['paper', c.feature, F[1]] : F[0] === 'paper' ? F : [F[0], c.feature, ...(F[0] === 'marble' ? [F[2]] : [])];
  for (const k of ['wall', 'floor', 'stone', 'metal', 'trim']) if (x[k]) m[k] = Array.isArray(x[k]) ? x[k] : put(B[k], x[k]);
  if (B.curtain[0] === 'velvet') m.curtain = ['velvet', x.curtain || c.body]; else if (x.curtain) m.curtain = put(B.curtain, x.curtain);
  const lightOf = lch(c.body)[0] > 0.8 ? c.body : lighten(c.body, 0.9), dark = [c.body, c.alt, c.accent].sort((a, b) => lch(a)[0] - lch(b)[0])[0], col = [c.body, c.alt, c.accent, c.feature].sort((a, b) => lch(b)[1] - lch(a)[1])[0];
  return { name, dots: [c.body, c.alt, c.accent], field: DEEP(col), mats: m, front: x.front, rug: x.rug || (s.rugs === 'scuro' ? [c.body, '#d9c496', c.accent] : [mix(lightOf, '#f2ead9', 0.4), c.alt, c.accent, dark]), art: x.art || (s.forms.art === 'paesaggio' ? ['#ecd9b2', mix('#8fabb8', col, 0.12), '#f0cf92', mix('#66754f', c.alt, 0.25), mix('#2c3529', dark, 0.4)] : s.forms.art === 'mare' ? ['#f4ecdc', '#a9c8d6', mix('#2f6a88', c.alt, 0.35), c.accent] : s.artInk ? ['#efe6d6', c.alt, '#2a2826', c.accent] : [mix(lightOf, '#f6f0e2', 0.5), c.alt, c.accent, dark]) };
}
const KEYS = ['sofa', 'chair', 'coffee', 'media', 'book', 'lamp', 'ceiling', 'dining', 'seat', 'rug', 'art', 'wall', 'plant'];
for (const a of ATLAS) {
  const f = {}; a.forms.split(' ').forEach((v, i) => { f[KEYS[i]] = v; }); if (a.rugPattern) f.rug = a.rugPattern; for (const k of ['win', 'door', 'mirror', 'frame', 'beams']) if (a[k]) f[k] = a[k];
  const m = { ...BASE_MATS, ...a.mats }; if (m.wall[0] === 'paper') m.wall = ['paper', m.wall[2], m.wall[1]]; if (a.pals[0]) m.body = put(m.body, a.pals[0][1]); const s = { ...a, forms: f, mats: m }; if (m.curtain.length < 2) m.curtain = ['velvet', a.pals[0][1]];
  if (a.gilt) { m.metal = a.mats.metal; } s.palettes = a.pals.map(([n, body, alt, accent, feature, x]) => dress(s, n, { body, alt, accent, feature }, x)); s.field = s.palettes[0].field; s.rug = s.palettes[0].rug; s.art = s.palettes[0].art; delete s.pals; STYLES.push(s);
}
for (const s of STYLES) if (s.more) { const o = s.opt || {}; for (const k of ['win', 'door', 'mirror', 'frame']) if (o[k]) s.forms[k] = o[k]; for (const k of ['front', 'tile', 'bathfloor']) if (o[k]) s[k] = o[k]; for (const [n, body, alt, accent, feature, x] of s.more) s.palettes.push(dress(s, n, { body, alt, accent, feature }, x)); delete s.more; }

// quanto ogni stile favorisce una disposizione
const PREFER = { contemporaneo: { angolo: 1.8 }, scandinavo: { cinema: 1.6, lettura: 0.9 }, classico: { conversazione: 2.6, lettura: 1 }, industriale: { cinema: 0.8, angolo: 1.4 }, japandi: { compatto: 2.2, cerchio: 1.2, angolo: 0.6 }, deco: { cerchio: 2.4, conversazione: 1.8 } };
const LIKE = { essenziali: 'contemporaneo', materia: 'scandinavo', epoca: 'classico', novecento: 'deco', mondo: 'japandi' };
const WET = ['tiles', 'concrete', 'cotto', 'cementine', 'checker', 'terrazzo'];

/** i colori principali di una palette, come li leggono i consigli */
export function tones(st, type) { const f = st.mats.feature, wet = type === 'cucina' || type === 'bagno'; return { wall: st.mats.wall[1], main: wet ? st.mats.front[1] : st.mats.body[1], accent: wet && st.mats.front[1] === st.mats.alt[1] ? st.mats.accent[1] : st.mats.alt[1], extra: st.own ? [] : [st.mats.accent[1], st.mats.floor[1]], wood: st.mats.wood[1], back: wet ? st.mats.wall[1] : f[0] === 'paper' || f[0] === 'matte' || f[0] === 'plaster' || f[0] === 'zellige' ? f[1] : st.mats.wall[1] }; }
/** palette creata da chi usa il sito: { id, name, wall, main, accent, wood, tone 0-2, back? } */
function custom(s, o) {
  const back = o.tone === 0 ? o.wall : o.tone === 2 ? o.back || o.main : mix(o.wall, o.back || o.main, 0.42), [L, C, h] = lch(o.accent), deep = L > 0.5 ? hex(L - 0.2, C * 0.9, h) : hex(L + 0.26, C * 0.8, h);
  const p = dress(s, o.name, { body: o.main, alt: o.accent, accent: deep, feature: back, wood: o.wood }, { front: ['lacquer', o.main] }), w = s.mats.wall; p.dots = [o.wall, o.main, o.accent];
  p.mats.wall = put(w, o.wall); if (['wood', 'brick', 'stone', 'concrete'].includes(s.mats.feature[0]) && o.tone) p.mats.feature = ['plaster', back]; if (s.forms.wall === 'slats') p.mats.feature = ['wood', o.wood]; if (s.mats.trim[0] === 'wood') p.mats.trim = ['wood', o.wood]; else if (s.mats.trim[0] === 'matte' && lch(o.wall)[0] < 0.7) p.mats.trim = ['matte', o.wall];
  if (s.mats.ceiling[0] === 'wood') p.mats.ceiling = ['wood', o.wood]; if (s.mats.curtain[0] !== 'velvet') p.mats.curtain = put(s.mats.curtain, lighten(o.wall, 0.93)); p.tile = o.tone ? back : lch(o.main)[0] > 0.55 ? o.main : o.wall; return p;
}
/** pal: numero di una palette pronta, oppure l'id di una palette in `own` */
export function resolve(styleId, pal = 0, own = []) {
  const s = STYLES.find(x => x.id === styleId) || STYLES[0], mine = typeof pal === 'string' && own.find(o => o.id === pal), p = mine ? custom(s, mine) : s.palettes[pal] || s.palettes[0], mats = { ...s.mats, ...p.mats }, f = mats.feature, plainF = ['matte', 'plaster', 'paper', 'zellige', 'concrete'].includes(f[0]);
  const F = p.front || s.front; mats.front = Array.isArray(F) ? F : F === 'wood' ? mats.wood : F === 'main' ? ['lacquer', mats.body[1]] : ['lacquer', s.cream && lch(f[1])[0] > 0.8 ? mats.alt[1] : plainF ? f[1] : mats.alt[1]];
  mats.tile = ['zellige', p.tile || (s.tileFrom ? mats[s.tileFrom][1] : s.tile || f[1])]; mats.bathfloor = WET.includes(mats.floor[0]) ? mats.floor : ['tiles', s.bathfloor || '#ddd6ca', '#b3a898'];
  return { ...s, field: p.field || s.field, mats, rug: p.rug || s.rug, art: p.art || s.art, palette: p.name, own: !!mine, key: s.id + (mine ? JSON.stringify(mine) : pal), prefer: PREFER[s.id] || PREFER[LIKE[s.fam]] };
}
