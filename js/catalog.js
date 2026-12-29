// Catalogo per aggiungere mobili a mano: misure disponibili e ricerca di un posto libero.
import { frames, toLocal, toWorld, bbox, inside, wallOf } from './geom.js';
import { why, zones, walkable, wallSpots, cornersOf, WALLED } from './layout.js';
import { CLIMA_CATALOG } from './clima.js';

const PI = Math.PI, H = PI / 2;
const one = (kind, w, d, h, x = {}) => [{ kind, x: 0, z: 0, rot: 0, w, d, h, ...x }];
const cm = m => String(Math.round(m * 100)), row = (kind, ws, d, h, x) => ws.map(w => [cm(w), () => one(kind, w, d, h, x)]);
const chair = (x, z, rot, under) => ({ kind: 'chair', x, z, rot, w: 0.48, d: 0.52, h: 0.82, under });
function table(w, d, n) { const t = one('dining', w, d, 0.75), per = n > 2 ? Math.floor((n - (n === 8 ? 2 : 0)) / 2) : 0; for (let i = 0; i < per; i++) for (const s of [1, -1]) t.push(chair((i - (per - 1) / 2) * w / per, s * (d / 2 + 0.1), s > 0 ? PI : 0, 'dining')); if (n === 8 || n === 2) for (const s of [1, -1]) t.push(chair(s * (w / 2 + 0.1), 0, -s * H, 'dining')); return t; }
function island(w) { const i = one('island', w, 0.95, 0.92), n = Math.floor(w / 0.62); for (let j = 0; j < n; j++) i.push({ kind: 'stool', x: (j - (n - 1) / 2) * w / n, z: 0.635, rot: PI, w: 0.4, d: 0.4, h: 0.68, under: 'island' }); return i; }
const corner = w => { const s = 0.95, cd = 1.65; return [{ kind: 'corner', x: 0, z: 0, rot: 0, w: w - s, d: 0.95, h: 0.8, full: w, chaise: 1, cd }, { kind: 'chaise', x: -w / 2, z: (cd - 0.95) / 2, rot: 0, w: s - 0.04, d: cd, h: 0.8, under: 'corner' }]; };

/** nome, misure [etichetta, crea], stanze in cui compare per primo */
export const CATALOG = {
  sofa: ['Divano', row('sofa', [1.6, 1.9, 2.2, 2.9], 0.95, 0.82), 's'],
  corner: ['Divano angolare', [2.4, 2.7, 3, 3.4].map(w => [cm(w), () => corner(w)]), 's'],
  armchair: ['Poltrona', [['82', () => one('armchair', 0.82, 0.84, 0.8)]], 'sm'],
  coffee: ['Tavolino da salotto', [['80 tondo', () => one('coffee', 0.8, 0.8, 0.38, { round: true })], ...row('coffee', [1, 1.3], 0.7, 0.38)], 's'],
  side: ['Tavolino d’appoggio', [['46', () => one('side', 0.46, 0.46, 0.52)]], 's'],
  media: ['Mobile TV', row('media', [1.5, 2, 2.6], 0.42, 0.5, { tv: true }), 's'],
  bookcase: ['Libreria', row('bookcase', [1.1, 1.6, 2.4], 0.36, 2.2), 's'],
  sideboard: ['Credenza', row('sideboard', [1.2, 1.6, 2], 0.42, 0.76), 'sk'],
  bed: ['Letto', [0.9, 1.2, 1.4, 1.6, 1.8].map(m => [cm(m), () => one('bed', m + 0.12, 2.12, m < 1 ? 1 : 1.12, { mat: m })]), 'm'],
  nightstand: ['Comodino', [['46', () => one('nightstand', 0.46, 0.4, 0.5)]], 'm'],
  wardrobe: ['Armadio', row('wardrobe', [0.9, 1.35, 1.8, 2.7, 3.6], 0.6, 2.4), 'm'],
  dresser: ['Cassettiera', row('dresser', [1, 1.4, 1.6], 0.46, 0.82), 'm'],
  desk: ['Scrivania con sedia', [1.1, 1.4].map(w => [cm(w), () => [...one('desk', w, 0.58, 0.75), chair(0, 0.42, PI, 'desk')]]), 'm'],
  bench: ['Panca', row('bench', [1, 1.3], 0.42, 0.45), 'm'],
  kitchen: ['Base cucina', row('kitchen', [1.2, 1.8, 2.4, 3, 3.6], 0.62, 0.9), 'k'],
  column: ['Colonna', [['60 frigo', () => one('column', 0.595, 0.62, 2.25, { side: 1 })], ['120 frigo e forno', () => one('column', 1.195, 0.62, 2.25, { side: 1 })]], 'k'],
  island: ['Isola con sgabelli', [1.4, 1.8, 2.2, 2.6].map(w => [cm(w), () => island(w)]), 'k'],
  dining: ['Tavolo con sedie', [[0.8, 0.75, 2], [1.25, 0.8, 4], [1.7, 0.9, 6], [2.1, 0.95, 8]].map(([w, d, n]) => [n + ' posti', () => table(w, d, n)]), 'sk'],
  chair: ['Sedia', [['48', () => one('chair', 0.48, 0.52, 0.82)]], 'k'],
  stool: ['Sgabello', [['40', () => one('stool', 0.4, 0.4, 0.68)]], 'k'],
  vanity: ['Mobile lavabo', row('vanity', [0.55, 0.7, 0.9, 1.1, 1.4], 0.5, 0.86), 'b'],
  shower: ['Doccia', [[0.8, 0.8], [0.9, 0.9], [1.2, 0.8], [1.6, 0.9]].map(([w, d]) => [cm(w) + '×' + cm(d), () => one('shower', w, d, 2.1, { end: 1 })]), 'b'],
  tub: ['Vasca libera', row('tub', [1.5, 1.6, 1.75], 0.78, 0.6, { free: true }), 'b'],
  tubin: ['Vasca rivestita', row('tub', [1.5, 1.6, 1.75], 0.78, 0.6, { free: false }), 'b'],
  wc: ['Wc', [['38', () => one('wc', 0.38, 0.54, 0.42)]], 'b'],
  bidet: ['Bidet', [['38', () => one('bidet', 0.38, 0.54, 0.42)]], 'b'],
  radiator: ['Scaldasalviette', [['50', () => one('radiator', 0.5, 0.09, 1.5, { model: 'scalda', fix: 1 })]], 'c'],
  basket: ['Cesta', [['38', () => one('basket', 0.38, 0.38, 0.5)]], 'b'],
  mat: ['Tappetino', [['80', () => one('mat', 0.8, 0.55, 0.02)]], 'b'],
  rug: ['Tappeto', [['160×230', () => one('rug', 2.3, 1.6, 0.02)], ['200×300', () => one('rug', 3, 2, 0.02)], ['200 tondo', () => one('rug', 2, 2, 0.02, { round: true })]], 'sm'],
  lamp: ['Lampada da terra', [['42', () => one('lamp', 0.42, 0.42, 1.6)]], 'sm'],
  plant: ['Pianta', [['bassa', () => one('plant', 0.45, 0.45, 1.2)], ['alta', () => one('plant', 0.6, 0.6, 1.8)]], 'smkb'],
  pouf: ['Pouf', [['50', () => one('pouf', 0.5, 0.5, 0.4)]], 'sm'],
  floorvase: ['Vaso da terra', [['basso', () => one('floorvase', 0.34, 0.34, 0.55)], ['alto', () => one('floorvase', 0.38, 0.38, 0.85)]], 'smkb'],
  standmirror: ['Specchio da terra', [['60', () => one('standmirror', 0.6, 0.3, 1.7)], ['80', () => one('standmirror', 0.8, 0.3, 1.9)]], 'mb'],
  screen: ['Paravento', [['150', () => one('screen', 1.5, 0.3, 1.75)]], 'sm'],
  lanterns: ['Lanterne', [['42', () => one('lanterns', 0.42, 0.3, 0.52)]], 'sb'],
  sculpture: ['Scultura', [['bassa', () => one('sculpture', 0.3, 0.3, 0.8)], ['alta', () => one('sculpture', 0.3, 0.3, 1.4)]], 's'],
  washer: ['Lavatrice', [['60', () => one('washer', 0.6, 0.6, 0.86)], ['60×45 slim', () => one('washer', 0.6, 0.45, 0.86)]], 'e'],
  dryer: ['Asciugatrice', [['60', () => one('dryer', 0.6, 0.62, 0.86)]], 'e'],
  laundry: ['Lavatrice e asciugatrice in colonna', [['60', () => one('washer', 0.6, 0.62, 1.74, { duo: true })]], 'e'],
  dishwasher: ['Lavastoviglie', [['45', () => one('dishwasher', 0.45, 0.6, 0.86)], ['60', () => one('dishwasher', 0.6, 0.6, 0.86)]], 'e'],
  fridge: ['Frigorifero', [['sottotavolo', () => one('fridge', 0.55, 0.58, 0.86)], ['60', () => one('fridge', 0.6, 0.66, 1.9)], ['americano 91', () => one('fridge', 0.91, 0.74, 1.79)]], 'e'],
  freezer: ['Congelatore', [['60 verticale', () => one('freezer', 0.6, 0.65, 1.7)], ['95 a pozzetto', () => one('freezer', 0.95, 0.62, 0.85)]], 'e'],
  stove: ['Cucina a gas con forno', [['60', () => one('stove', 0.6, 0.6, 0.9)], ['90', () => one('stove', 0.9, 0.6, 0.9)]], 'e'],
  wine: ['Cantinetta per il vino', [['60 bassa', () => one('wine', 0.6, 0.58, 0.86)], ['60 alta', () => one('wine', 0.6, 0.6, 1.8)]], 'e'],
  split: ['Climatizzatore a parete', [['85', () => one('split', 0.85, 0.2, 0.29, { up: 2.2, fix: 1 })], ['110', () => one('split', 1.1, 0.23, 0.33, { up: 2.18, fix: 1 })]], 'c'],
  boiler: ['Caldaia e scaldabagno', [['caldaia 40', () => one('boiler', 0.4, 0.3, 0.7, { up: 1.4 })], ['scaldabagno 80 litri', () => one('boiler', 0.45, 0.47, 0.8, { up: 1.4, tank: 1 })]], 'e'],
  drying: ['Stendibiancheria', [['110', () => one('drying', 1.1, 0.55, 0.95)]], 'o'],
  lounger: ['Lettino', [['70', () => one('lounger', 0.7, 1.95, 0.75)]], 'o'],
  parasol: ['Ombrellone', [['250', () => one('parasol', 0.5, 0.5, 2.4)]], 'o'],
  planter: ['Fioriera', [['80', () => one('planter', 0.8, 0.3, 0.95)], ['120', () => one('planter', 1.2, 0.34, 1.05)]], 'o'],
  ...CLIMA_CATALOG,
  ladder: ['Scaletta portacoperte', [['50', () => one('ladder', 0.5, 0.32, 1.75)]], 'mb']
};
const LETTER = { soggiorno: 's', camera: 'm', cucina: 'k', bagno: 'b' };
const HOME = ['washer', 'dryer', 'laundry', 'drying', 'boiler'], FOOD = ['fridge', 'stove', 'dishwasher', 'wine', 'freezer'], APP = { cucina: [...FOOD, ...HOME], soggiorno: [...FOOD, 'washer', 'dryer', 'laundry', 'drying', 'boiler'], camera: ['drying', 'fridge'], bagno: ['washer', 'dryer', 'laundry', 'boiler', 'drying'] };
/** elettrodomestici adatti alla stanza: su un balcone aperto solo quelli che ci stanno davvero */
export const appliances = (type, use, ver) => use === 'balcone' ? ver ? [...HOME, 'freezer', 'fridge', 'wine'] : ['washer', 'boiler', 'drying'] : ['ripostiglio', 'lavanderia'].includes(use) ? [...HOME, 'freezer', 'fridge', 'dishwasher', 'wine'] : ['studio', 'ingresso'].includes(use) ? ['fridge', 'wine'] : APP[type] || APP.soggiorno;
const OUT = new Set(['lounger', 'parasol', 'drying']), IN = ['desk', 'bookcase', 'sideboard', 'wardrobe', 'dresser', 'lamp', 'basket', 'standmirror', 'screen'], EXT = ['dining', 'chair', 'armchair', 'sofa', 'coffee', 'side', 'bench', 'lounger', 'parasol', 'planter', 'plant', 'lanterns', 'floorvase', 'sculpture', 'rug', 'pouf'], USE = { studio: ['desk', 'bookcase', 'armchair', 'sofa', 'sideboard', 'lamp', 'rug', 'plant', 'side'], ingresso: ['sideboard', 'bench', 'wardrobe', 'standmirror', 'rug', 'floorvase', 'plant', 'sculpture', 'screen'], ripostiglio: ['wardrobe', 'bookcase', 'dresser', 'standmirror', 'basket', 'ladder'], lavanderia: ['vanity', 'basket', 'radiator', 'mat', 'wardrobe', 'wc', 'bidet', 'shower'] };
const PARTS = new Set([...Object.keys(CLIMA_CATALOG), 'split', ...HOME, ...FOOD, 'kitchen', 'column', 'island', 'vanity', 'shower', 'tub', 'tubin', 'wc', 'bidet', 'radiator', 'mat', 'basket']);
/** voci per tipo di stanza: prima quelle tipiche, poi gli altri arredi che hanno senso */
export function listFor(type, use, ver) { if (use === 'balcone') return ver ? [EXT.filter(k => !OUT.has(k)), IN] : [EXT, []]; if (USE[use]) return [USE[use], Object.keys(CATALOG).filter(k => !USE[use].includes(k) && !PARTS.has(k) && !OUT.has(k))]; const l = LETTER[type], all = Object.keys(CATALOG); return [all.filter(k => CATALOG[k][2].includes(l)), all.filter(k => !CATALOG[k][2].includes(l) && !OUT.has(k) && (!PARTS.has(k) || type === 'soggiorno' && ['kitchen', 'column', 'island'].includes(k)))]; }

/** mette il gruppo nel punto dato */
export const moveTo = (g, x, z, rot) => { const c = Math.cos(rot), s = Math.sin(rot); return g.map(i => ({ ...i, x: x + i.x * c + i.z * s, z: z - i.x * s + i.z * c, rot: i.rot + rot })); };
/** Trova un posto valido per i nuovi pezzi, o null */
export function findSpot(room, items, make) {
  const group = make(), a = group[0], tuck = a.up && (a.up = Math.max(1, Math.min(a.up, room.h - a.h - 0.06))), zs = zones(room), b = bbox(room.poly), out = [], by = k => items.filter(i => i.kind === k), put = (x, z, r) => out.push([x, z, r]);
  if (a.h > room.h - 0.05) for (const i of group) i.h = Math.min(i.h, room.h - 0.1); if (a.kind === 'kitchen' && by('kitchen').length) a.second = true;
  const local = (o, x, z) => { const c = Math.cos(o.rot), s = Math.sin(o.rot); return [o.x + x * c + z * s, o.z - x * s + z * c]; }, walls = (w, d) => { for (const p of wallSpots(room, w, d, undefined, 0.15)) put(p.x, p.z, p.rot); };
  // prima i posti naturali
  if (a.kind === 'nightstand') for (const o of by('bed')) for (const s of [1, -1]) put(...local(o, s * (o.w / 2 + a.w / 2 + 0.04), -o.d / 2 + a.d / 2), o.rot);
  if (a.kind === 'bench') for (const o of by('bed')) put(...local(o, 0, o.d / 2 + 0.27), o.rot);
  if (a.kind === 'mat') for (const o of [...by('vanity'), ...by('shower'), ...by('tub')]) put(...local(o, 0, o.d / 2 + 0.36), o.rot);
  if (a.kind === 'coffee') for (const o of [...by('sofa'), ...by('corner')]) put(...local(o, 0, o.d / 2 + 0.42 + a.d / 2), o.rot);
  if (a.kind === 'rug') for (const [k, z] of [['coffee', 0], ['bed', 0.35], ['sofa', 1.4], ['dining', 0]]) for (const o of by(k)) put(...local(o, 0, z), o.rot);
  if (a.kind === 'side' || a.kind === 'lamp') for (const o of [...by('sofa'), ...by('armchair')]) for (const s of [1, -1]) put(...local(o, s * (o.w / 2 + a.w / 2 + 0.06), -0.1), o.rot);
  if (['plant', 'lamp', 'basket', 'floorvase', 'lanterns', 'sculpture'].includes(a.kind)) for (const [x, z] of cornersOf(room, a.w * 0.72)) put(x, z, 0);
  if (a.kind === 'armchair') for (const [x, z] of cornersOf(room, 0.64)) put(x, z, Math.atan2(-x, -z));
  if (a.kind === 'corner') { for (const p of wallSpots(room, a.full, a.cd, undefined, 0.15)) { const f = frames(room)[p.wall]; put(...toWorld(f, p.lx + 0.475, a.d / 2 + 0.05), f.rot); } }
  else if (WALLED.has(a.kind) || ['sofa', 'nightstand', 'desk', 'bench', 'tub', 'basket', 'plant', 'screen', 'planter'].includes(a.kind)) walls(a.w, a.d);
  if (!WALLED.has(a.kind)) { const g = []; for (let x = b.x0 + 0.3; x < b.x1; x += 0.25) for (let z = b.z0 + 0.3; z < b.z1; z += 0.25) if (inside(room.poly, x, z)) g.push([x, z]); g.sort((p, q) => Math.hypot(...p) - Math.hypot(...q)); const r0 = frames(room)[0].rot; for (const r of ['dining', 'island', 'rug', 'lounger'].includes(a.kind) ? [r0, r0 + H] : ['sofa', 'corner'].includes(a.kind) ? [r0, r0 + PI, r0 + H, r0 - H] : [r0]) for (const [x, z] of g) put(x, z, r); }
  void tuck; let spare = null, tries = 0; const was = walkable(room, items).ok;
  for (const [x, z, r] of out) {
    const set = moveTo(group, x, z, r); if (a.kind === 'shower') { const e = shut(room, set[0]); if (!e) continue; set[0].end = e; }
    if (set.some((q, n) => why(room, [...items, ...set.slice(0, n)], q, zs))) continue; if (!was || walkable(room, [...items, ...set]).ok) return set; spare = spare || set; if (++tries > 80) break;
  }
  return spare;
}
/** lato della doccia appoggiato a una parete: 1 destra, -1 sinistra, 0 nessuno */
const shut = (room, i) => { const s = [1, -1].map(e => { const f = wallOf(room, { x: i.x, z: i.z, w: i.d, d: i.w, rot: i.rot - e * H }, 0.12); return f ? e : 0; }); return s[0] || s[1]; };
/** dopo uno spostamento la doccia chiude verso la parete vicina */
export function orient(room, items) { for (const i of items) if (i.kind === 'shower') { const e = shut(room, i); if (e) i.end = e; else { const f = wallOf(room, i, 0.3); if (f) i.end = toLocal(f, i.x, i.z)[0] > 0 ? 1 : -1; } } }
