// Le proposte di uno stesso progetto. Quella aperta sta nello stato come sempre; le altre aspettano in S.alts.off.
// S.alts = { list: [{ id, name }], at: id della proposta aperta, off: { id: { rooms, home, levels, style, pal, finishes, cur, type } } }
import { newId } from './home.js';
import { sound as floors, rooms as inside } from './piani.js';

const KEYS = ['rooms', 'home', 'levels', 'style', 'pal', 'finishes', 'cur', 'type'], ABC = 'ABCDEFGH';
export const MAX = 5;
export const list = S => S.alts ? S.alts.list : [];
export const named = S => { const a = S.alts && S.alts.list.find(l => l.id === S.alts.at); return a ? a.name : ''; };
/** quello che distingue una proposta dall'altra; dati del cliente, preventivo, immagini e colori creati restano in comune */
export const take = S => Object.fromEntries(KEYS.filter(k => S[k] !== undefined).map(k => [k, S[k]]));
export function lay(S, q) { for (const k of KEYS) if (q[k] === undefined) delete S[k]; else S[k] = q[k]; }
/** i disegni caricati come sfondo pesano: ne resta una copia sola, nella proposta aperta */
const sheets = S => Object.fromEntries(Object.entries(S.levels ? S.levels.off : {}).map(([id, q]) => [id, q.pic]).filter(e => e[1])), bare = q => { for (const l of Object.values(q.levels ? q.levels.off : {})) delete l.pic; return q; };
const free = S => { for (const c of ABC) if (!list(S).some(l => l.name === 'Proposta ' + c)) return 'Proposta ' + c; return 'Altra proposta'; };

/** nasce una proposta uguale a quella aperta, che resta aperta; torna il suo id */
export function add(S, name) {
  S.alts ||= { list: [{ id: 'a' + newId(), name: 'Proposta A' }], at: '', off: {} }; const A = S.alts; A.at ||= A.list[0].id; const id = 'a' + newId(); A.off[id] = bare(JSON.parse(JSON.stringify(take(S)))); A.list.push({ id, name: name || free(S) }); return id;
}
/** si passa a un'altra proposta. `pic` e' il disegno del piano aperto; torna quello da mostrare ora */
export function move(S, id, pic) {
  const A = S.alts, q = A.off[id], P = sheets(S); if (S.levels) P[S.levels.at] = pic; A.off[A.at] = bare(take(S)); delete A.off[id]; A.at = id; lay(S, q); if (!S.levels) return pic; for (const [k, l] of Object.entries(S.levels.off)) if (P[k]) l.pic = P[k]; return P[S.levels.at] || '';
}
/** toglie una proposta che non e' quella aperta; se ne resta una il progetto torna semplice */
export function drop(S, id) { const A = S.alts; delete A.off[id]; A.list = A.list.filter(l => l.id !== id); if (A.list.length < 2) delete S.alts; }
/** le stanze delle proposte in attesa */
export const rooms = S => S.alts ? Object.values(S.alts.off).flatMap(q => inside(q).map(e => e[1])) : [];
/** controlla quello che arriva da un salvataggio o da un file */
export function sound(S) {
  const A = S.alts; if (!A) return; const ok = q => q && q.rooms && typeof q.rooms === 'object' && Object.values(q.rooms).length && Object.values(q.rooms).every(r => r && Array.isArray(r.poly) && r.poly.length > 2 && r.poly.every(p => p.length === 2 && p.every(Number.isFinite)) && Array.isArray(r.ops) && Number.isFinite(r.h));
  if (!Array.isArray(A.list) || !A.off || !A.list.some(l => l && l.id === A.at)) { delete S.alts; return; } A.list = A.list.filter(l => l && l.id && (l.id === A.at || ok(A.off[l.id]))); for (const id of Object.keys(A.off)) { if (id === A.at || !A.list.some(l => l.id === id)) { delete A.off[id]; continue; } const q = A.off[id]; floors(q); q.finishes ||= {}; if (!q.rooms[q.cur]) q.cur = Object.keys(q.rooms)[0]; } if (A.list.length < 2) delete S.alts;
}
