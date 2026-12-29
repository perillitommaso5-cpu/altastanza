// I piani della casa. Quello aperto sta in S.rooms, S.home e S.cur, come una casa di un piano solo; gli altri aspettano in S.levels.off.
// S.levels = { list: [{ id, name, n }] dal basso, at: id del piano aperto, off: { id: { rooms, home, cur, pic } } }
import { naming, useOf, open, close, newId } from './home.js';
import { inside, bbox } from './geom.js';

export const titled = n => n < -1 ? `Interrato ${-n}` : ['Piano interrato', 'Piano terra', 'Primo piano', 'Secondo piano', 'Terzo piano', 'Quarto piano', 'Quinto piano'][n + 1] || `Piano ${n}`;
export const list = S => S.levels ? S.levels.list : [];
/** fa f come se il piano `id` fosse quello aperto, poi torna com'era; quello che f cambia resta */
export function on(S, id, f) {
  const L = S.levels; if (!L || id === L.at) return f(); const q = L.off[id], keep = { rooms: S.rooms, home: S.home, cur: S.cur }; Object.assign(S, { rooms: q.rooms, home: q.home, cur: q.cur });
  try { return f(); } finally { q.rooms = S.rooms; q.home = S.home; Object.assign(S, keep); }
}
/** una voce per ogni piano: { id, name, v: risultato di f } */
export const each = (S, f) => S.levels ? S.levels.list.map(l => ({ ...l, v: on(S, l.id, () => f(l)) })) : [{ id: '', name: '', v: f(null) }];
/** tutte le stanze di tutti i piani, [id, stanza] */
export const rooms = S => S.levels ? S.levels.list.flatMap(l => Object.entries(l.id === S.levels.at ? S.rooms : S.levels.off[l.id].rooms)) : Object.entries(S.rooms);
/** nomi unici in tutta la casa: due bagni su piani diversi si distinguono dal piano */
export function names(S) {
  const all = each(S, () => naming(Object.entries(S.rooms).map(([id, q]) => ({ id, use: useOf(id, q), name: q.name, ver: q.ver })))), seen = {}, out = new Map(); for (const l of all) for (const n of new Set(l.v.values())) seen[n] = (seen[n] || 0) + 1; for (const l of all) for (const [id, n] of l.v) out.set(id, seen[n] > 1 ? `${n} (${l.name.toLowerCase()})` : n); return out;
}
/** si passa a un altro piano; `pic` e' il foglio di quello che si lascia, torna il foglio di quello che si apre */
export function move(S, id, pic) { const L = S.levels, q = L.off[id]; L.off[L.at] = { rooms: S.rooms, home: S.home, cur: S.cur, ...(pic ? { pic } : {}) }; delete L.off[id]; L.at = id; Object.assign(S, { rooms: q.rooms, home: q.home, cur: q.cur }); return q.pic || ''; }
/** nasce un piano: quello aperto si mette da parte e il nuovo aspetta le sue stanze */
export function begin(S, d, pic) { S.levels ||= { list: [{ id: 'f' + newId(), name: titled(0), n: 0 }], at: '', off: {} }; const L = S.levels; L.at ||= L.list[0].id; L.off[L.at] = { rooms: S.rooms, home: S.home, cur: S.cur, ...(pic ? { pic } : {}) }; L.list.push({ id: d.id, name: d.name, n: d.n }); L.list.sort((a, b) => a.n - b.n); L.at = d.id; S.rooms = {}; delete S.home; }
/** toglie un piano che non e' quello aperto; se ne resta uno la casa torna semplice */
export function drop(S, id) { const L = S.levels, gone = ((L.off[id].home || {}).pil || []).map(q => q.id); for (const h of [S.home, ...Object.values(L.off).map(q => q.home)]) for (const q of (h && h.pil) || []) if (gone.includes(q.of)) delete q.of; delete L.off[id]; L.list = L.list.filter(l => l.id !== id); if (L.list.length < 2) delete S.levels; }
/** controlla quello che arriva da un salvataggio o da un file */
export function sound(S) { const L = S.levels; if (!L) return; const ok = q => q && q.home && q.rooms && typeof q.rooms === 'object' && Object.values(q.rooms).length && Object.values(q.rooms).every(r => r && Array.isArray(r.poly) && r.poly.length > 2 && r.poly.every(p => p.length === 2 && p.every(Number.isFinite)) && Array.isArray(r.ops) && Number.isFinite(r.h)); if (!Array.isArray(L.list) || !L.off || !L.list.some(l => l.id === L.at)) { delete S.levels; return; } L.list = L.list.filter(l => l && l.id && (l.id === L.at || ok(L.off[l.id]))); for (const id of Object.keys(L.off)) if (id === L.at || !L.list.some(l => l.id === id)) delete L.off[id]; for (const q of Object.values(L.off)) if (!q.rooms[q.cur]) q.cur = Object.keys(q.rooms)[0]; if (L.list.length < 2) delete S.levels; }

/** ogni scala apre il suo vano al piano di sopra, una volta sola: poi si puo' spostare o togliere */
export function tie(S) {
  const L = S.levels; if (!L) return; const pil = id => on(S, id, () => (S.home && S.home.pil) || []), write = (id, p) => on(S, id, () => { S.home.pil = p.length ? p : undefined; close(open(S), S); });
  for (let i = 0; i + 1 < L.list.length; i++) {
    const [low, up] = [L.list[i].id, L.list[i + 1].id], under = pil(low).filter(q => q.st && q.st !== 'vano'); const mark = id => on(S, low, () => { for (const q of S.home.pil) if (q.id === id) q.up = up; }); let P = pil(up).map(q => ({ ...q })), changed = false; const n = P.length; P = P.filter(q => !q.of || under.some(s => s.id === q.of)); changed = P.length !== n;
    for (const s of under) { const v = P.find(q => q.of === s.id); if (v) { for (const k of ['w', 'd', 'round', 'fl']) if (v[k] !== s[k]) { if (s[k] === undefined) delete v[k]; else v[k] = s[k]; changed = true; } if (s.up !== up) mark(s.id); continue; } if (s.up === up) continue; const all = on(S, up, () => open(S)).rooms, fits = (x, z) => all.some(r => inside(r.poly, x, z)); let { x, z } = s; if (!fits(x, z)) { const A = bbox(on(S, low, () => open(S)).rooms.flatMap(r => r.poly)), B = bbox(all.flatMap(r => r.poly)); x += B.x0 + B.w / 2 - A.x0 - A.w / 2; z += B.z0 + B.d / 2 - A.z0 - A.d / 2; } if (!fits(x, z)) continue; const { up: _, ...c } = s; void _; P.push({ ...c, id: newId(), st: 'vano', of: s.id, x, z }); changed = true; mark(s.id); }
    if (changed) write(up, P);
  }
}
