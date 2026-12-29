// La superficie commerciale: ogni parte della casa con i suoi metri quadrati e la percentuale con cui entra nel conto.
// Non esiste una tabella unica valida per tutti: le percentuali di partenza sono quelle piu' usate nel mercato e chi firma la scheda le cambia.
import { area } from './geom.js';
import { sums } from './home.js';
import { sums as land } from './terreno.js';
import { floors } from './involucro.js';

/** quello che la pianta non sa e si aggiunge a mano: [nome, percentuale] */
export const AGGIUNTE = [['Cantina', 25], ['Soffitta', 25], ['Mansarda', 80], ['Taverna', 60], ['Box o garage', 50], ['Posto auto', 25]];
const side = i => i.w * i.d;
/** le uscite della casa: { id, name, ver, m2 } */
export const terraces = D => D.rooms.filter(r => r.use === 'balcone').map(r => ({ id: r.id, name: r.name, ver: !!r.room.ver, m2: area(r.room.poly) }));
/** le aree attorno a una casa indipendente; null per un appartamento */
export function around(S) {
  const F = S.fuori; if (!F || F.nuovo) return null; const L = floors(S); if (!L.length) return null; const g = L[0].out, z = land(F, g), of = k => F.items.filter(i => k.includes(i.k)).reduce((s, i) => s + side(i), 0), por = of(['portico', 'tettoia']), ter = of(['terrazza']), gar = of(['garage']); return { k: F.k, lot: z.lot, por, ter, gar, rest: Math.max(0, z.lot - z.b - por - ter - gar) };
}
/** righe { k, n, q: m², p: percentuale, d: percentuale di partenza, t: m² nel conto } e totale; `com`: { p, cop, x } */
export function commercial(S, D, com = {}) {
  const P = D.floors ? D.floors.map(f => [f.name, f.P]) : D.P ? [['', D.P]] : [], M = P.map(p => sums(p[1])), rows = [], own = com.p || {}, add = (k, n, q, d) => { if (q > 0.05) rows.push({ k, n, q, d, p: own[k] ?? d }); };
  if (P.length) P.forEach(([n], i) => add('int' + i, P.length > 1 ? `Superficie interna, ${n.toLowerCase()}` : 'Superficie interna', M[i].net, 100)); else add('int0', 'Superficie interna', D.rooms.filter(r => r.use !== 'balcone').reduce((s, r) => s + area(r.room.poly), 0), 100);
  add('muri', 'Muri interni ed esterni', M.reduce((s, q) => s + q.gross - q.net, 0), 100); const T = terraces(D), cop = com.cop || {}, sum = f => T.filter(f).reduce((s, t) => s + t.m2, 0);
  add('bal', 'Balconi e terrazzi scoperti', sum(t => !t.ver && !cop[t.id]), 25); add('cop', 'Balconi e terrazzi coperti, logge', sum(t => !t.ver && cop[t.id]), 35); add('ver', 'Verande', sum(t => t.ver), 60);
  const A = around(S); if (A) { const live = M.reduce((s, q) => s + q.gross, 0), lim = Math.round(live * 5), g = A.rest; add('por', 'Portici e tettoie', A.por, 35); add('ter', 'Terrazze nel giardino', A.ter, 25); add('gar', 'Garage', A.gar, 50); add('gia', g > lim ? `Giardino, fino a ${lim} m²` : 'Giardino e aree scoperte', Math.min(g, lim), 10); add('gi2', `Giardino, oltre ${lim} m²`, g - lim, 2); }
  for (const x of com.x || []) rows.push({ k: 'x' + x.id, id: x.id, n: x.n, q: x.q || 0, p: x.p ?? 0, d: x.p ?? 0 }); for (const r of rows) r.t = r.q * r.p / 100; return { rows, total: Math.round(rows.reduce((s, r) => s + r.t, 0)) };
}
