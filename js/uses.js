// Proposte per gli ambienti minori (studio, ingresso, ripostiglio, lavanderia, balcone): ricette di pezzi dal catalogo messi dove c'e' posto.
import { CATALOG, findSpot } from './catalog.js';
import { propose, summary } from './layout.js';
import { bbox } from './geom.js';

/** ogni pezzo: [voce del catalogo, misure da provare in ordine]; il primo della lista e' indispensabile */
const SETS = {
  studio: [
    ['Scrivania e libreria', 'Il piano di lavoro, i libri a portata di mano e una poltrona per leggere.', [['desk', 1, 0], ['bookcase', 2, 1, 0], ['armchair', 0], ['lamp', 0], ['rug', 0], ['plant', 0]]],
    ['Studio e ospiti', 'Si lavora di giorno, il divano accoglie chi si ferma.', [['sofa', 1, 0], ['desk', 1, 0], ['bookcase', 1, 0], ['side', 0], ['plant', 0]]],
    ['A quattro mani', 'Due scrivanie per chi lavora in coppia.', [['desk', 1, 0], ['desk', 1, 0], ['bookcase', 1, 0], ['plant', 0]]]
  ],
  ingresso: [
    ['Consolle e specchio', 'Dove posare le chiavi e darsi un’ultima occhiata.', [['sideboard', 1, 0], ['standmirror', 0], ['floorvase', 0], ['plant', 0]]],
    ['Panca e armadio', 'Ci si siede per le scarpe, i cappotti spariscono.', [['wardrobe', 2, 1, 0], ['bench', 1, 0], ['standmirror', 0]]],
    ['Galleria', 'Quasi vuoto, con un pezzo da guardare.', [['sculpture', 1, 0], ['bench', 0], ['floorvase', 1, 0]]]
  ],
  ripostiglio: [
    ['Guardaroba', 'Ante a tutta altezza e uno specchio.', [['wardrobe', 4, 3, 2, 1, 0], ['dresser', 0], ['standmirror', 0]]],
    ['Scaffali', 'Ripiani a vista per dispensa e scatole.', [['bookcase', 2, 1, 0], ['bookcase', 1, 0], ['basket', 0]]]
  ],
  lavanderia: [
    ['Lavanderia', 'Lavatrice, lavabo e spazio per i panni.', [['laundry', 0], ['vanity', 1, 0], ['basket', 0], ['radiator', 0]]],
    ['Affiancate', 'Lavatrice e asciugatrice una accanto all’altra, con lo stendino.', [['washer', 0, 1], ['dryer', 0], ['vanity', 0], ['drying', 0], ['basket', 0]]],
    ['Compatta', 'Solo l’essenziale.', [['washer', 1, 0], ['basket', 0]]]
  ],
  veranda: [
    ['Giardino d’inverno', 'Poltrone tra le piante, con la luce tutto intorno.', [['armchair', 0], ['armchair', 0], ['side', 0], ['plant', 1, 0], ['plant', 0], ['rug', 0], ['lamp', 0]]],
    ['Colazione in veranda', 'Un tavolo sempre apparecchiato, estate e inverno.', [['dining', 2, 1, 0], ['sideboard', 0], ['plant', 1, 0], ['planter', 0]]],
    ['Lavanderia in veranda', 'Lavatrice e asciugatrice fuori dal bagno, con lo spazio per stendere.', [['laundry', 0], ['wardrobe', 0], ['drying', 0], ['basket', 0]]],
    ['Studio in veranda', 'Si lavora con la vista davanti.', [['desk', 1, 0], ['bookcase', 0], ['plant', 0], ['lamp', 0]]]
  ],
  balcone: [
    ['Colazione fuori', 'Un tavolo all’aria aperta tra le fioriere.', [['dining', 1, 0], ['planter', 1, 0], ['planter', 0], ['lanterns', 0]]],
    ['Angolo relax', 'Due poltrone, un tavolino e la sera davanti.', [['armchair', 0], ['armchair', 0], ['side', 0], ['planter', 1, 0], ['plant', 0], ['lanterns', 0]]],
    ['Solarium', 'Lettini e ombrellone.', [['lounger', 0], ['lounger', 0], ['parasol', 0], ['planter', 0], ['side', 0]]],
    ['Giardino pensile', 'Verde ovunque e una panca per goderselo.', [['bench', 1, 0], ['planter', 1, 0], ['planter', 1, 0], ['plant', 1, 0], ['plant', 0], ['lanterns', 0]]]
  ]
};
/** le proposte dipendono solo dalla stanza e dalle preferenze dello stile: gia' calcolate, si ridanno in copia */
const seen = new Map(); export function proposeFor(room, prefer) { const k = JSON.stringify([room, prefer]); let l = seen.get(k); if (l) seen.delete(k); else l = search(room, prefer); seen.set(k, l); if (seen.size > 60) seen.delete(seen.keys().next().value); return structuredClone(l); }
function search(room, prefer) {
  const list = SETS[room.ver ? 'veranda' : room.use]; if (!list) return propose(room, prefer); const out = [], b = bbox(room.poly), keys = new Set();
  list.forEach(([name, text, want], n) => {
    const items = []; let first = true, tag = 0; for (const [k, ...sizes] of want) { if (k === 'radiator' && (room.cli || []).some(i => i.kind === k)) continue; let set = null; for (const j of sizes) { set = CATALOG[k][1][j] && findSpot(room, items, CATALOG[k][1][j][1]); if (set) break; } if (!set) { if (first) return; continue; } first = false; tag++; set.forEach((i, q) => { i.id = k + tag + '-' + q; if (set.length > 1) i.g = 'g' + tag; }); items.push(...set); }
    const key = items.map(i => i.kind).join(); if (!items.length || keys.has(key)) return; keys.add(key); out.push({ id: 'u-' + n, arch: 'u' + n, variant: 0, name, text, focal: room.fac ? room.fac[0] : b.w >= b.d ? 0 : 1, items, note: note(items), score: 1 - n });
  }); for (const p of out) p.focal %= room.poly.length; return out;
}
const ONE = { desk: 'scrivania', sofa: 'divano', wardrobe: 'armadio', bookcase: 'libreria', sideboard: 'consolle', dining: 'tavolo', armchair: 'poltrona', lounger: 'lettino', bench: 'panca', washer: 'lavatrice', dryer: 'asciugatrice', drying: 'stendino', parasol: 'ombrellone', planter: 'fioriera', sculpture: 'scultura' }, MANY = { desk: 'scrivanie', wardrobe: 'armadi', bookcase: 'librerie', armchair: 'poltrone', lounger: 'lettini', planter: 'fioriere' };
const note = items => Object.keys(ONE).map(k => [k, items.filter(i => i.kind === k).length]).filter(q => q[1]).slice(0, 3).map(([k, n]) => n > 1 ? `${n} ${MANY[k] || ONE[k]}` : ONE[k]).join(', ');
export const noteFor = (room, items) => SETS[room.ver ? 'veranda' : room.use] ? note(items) : summary(room.type, items);
