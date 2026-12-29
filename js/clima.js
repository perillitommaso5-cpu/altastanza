// Clima: termosifoni e climatizzatori. Sono arredi come gli altri, ma appartengono alla stanza (R.cli): restano al loro posto
// quando si cambia proposta, e le proposte lasciano loro spazio.
import { mat } from './textures.js';
import { cyl, soft, tube, bar, torus } from './furniture.js';
import { frames, toLocal, toWorld, inside, windowsOf, doorsOf, area } from './geom.js';
import { why, zones, wallSpots, opening, glazing } from './layout.js';

const Q = Math.PI / 2, r3 = v => Math.round(v * 1000) / 1000, copy = o => JSON.parse(JSON.stringify(o));
export const AIR = ['split', 'console', 'cassette', 'vent', 'outdoor'];
/** fa parte dell'impianto, non dell'arredo */
export const isFix = i => !!i.fix || AIR.includes(i.kind);
const split = items => items.filter(isFix);
export const furnished = items => items.some(i => !isFix(i));

/* ---------- forme ---------- */
export const RADIATORS = [['piastra', 'A piastra'], ['ghisa', 'A colonne'], ['tubi', 'Tubi verticali'], ['lastra', 'Lastra liscia'], ['scalda', 'Scaldasalviette']];
/** chi non ha un modello scelto: alto e' uno scaldasalviette, basso una piastra */
export const heaterOf = i => i.model || (i.h < 1.1 ? 'piastra' : 'scalda');
const valves = (k, M, w, y) => { for (const e of [-1, 1]) { k.add(cyl(0.008, 0.008, y, 12), M.steel, e * (w / 2 - 0.05), y / 2, 0); k.add(cyl(0.017, 0.017, 0.035, 16), M.steel, e * (w / 2 - 0.05), y - 0.01, 0); } k.add(cyl(0.018, 0.016, 0.06, 20), M.white, w / 2 + 0.005, y + 0.03, 0.01, 0, 0, Q); };
const RAD = {
  piastra(k, { w, d, h }, M, C) { const b = 0.12, H = h - b, n = Math.max(6, Math.round(w / 0.036)); valves(k, M, w, b + 0.02); for (const z of [-d * 0.2, d * 0.34]) k.box(w, H - 0.02, 0.014, C, 0, b, z, 0.006); for (let j = 0; j < n; j++) k.box(0.016, H - 0.09, 0.006, C, -w / 2 + (j + 0.5) * w / n, b + 0.035, d * 0.42, 0.003); k.box(w + 0.006, 0.014, d * 0.78, C, 0, h - 0.022, d * 0.05, 0.005); for (let j = 0; j < Math.round(w / 0.05); j++) k.box(0.03, 0.002, d * 0.5, M.dark, -w / 2 + 0.035 + j * 0.05, h - 0.0085, d * 0.05, 0.0005); for (const e of [-1, 1]) k.box(0.012, H - 0.02, d * 0.74, C, e * (w / 2 - 0.004), b, d * 0.05, 0.004); },
  ghisa(k, { w, d, h }, M, C) { const n = Math.max(3, Math.round(w / 0.06)), p = w / n, b = 0.08; for (let j = 0; j < n; j++) { const x = -w / 2 + (j + 0.5) * p, foot = !j || j === n - 1; for (const z of d > 0.11 ? [-d * 0.32, 0, d * 0.32] : [-d * 0.26, d * 0.26]) k.add(cyl(p * 0.27, p * 0.27, h - b - 0.09, 14), C, x, b + (h - b) / 2, z); for (const y of [b + 0.035, h - 0.036]) k.add(soft(p * 0.96, 0.066, d * 0.94, 0.022), C, x, y, 0); if (foot) for (const z of [-d * 0.3, d * 0.3]) k.add(cyl(0.012, 0.018, b + 0.02, 14), C, x, (b + 0.02) / 2, z); } k.add(cyl(0.02, 0.02, 0.05, 20), M.steel, w / 2 + 0.012, b + 0.036, 0, 0, 0, Q); k.add(cyl(0.008, 0.008, b + 0.03, 12), M.steel, w / 2 + 0.028, (b + 0.03) / 2, 0); },
  tubi(k, { w, d, h }, M, C) { const n = Math.max(3, Math.round(w / 0.055)), b = 0.12; valves(k, M, w, b + 0.02); for (let j = 0; j < n; j++) k.add(cyl(0.0125, 0.0125, h - b - 0.03, 16), C, -w / 2 + (j + 0.5) * w / n, b + (h - b) / 2, d * 0.24); for (const y of [b + 0.03, h - 0.04]) k.box(w - 0.01, 0.034, 0.03, C, 0, y - 0.017, -d * 0.04, 0.008); for (const e of [-1, 1]) k.add(cyl(0.008, 0.008, d * 0.5, 12), C, e * w * 0.35, h - 0.1, -d * 0.24, Q); },
  lastra(k, { w, d, h }, M, C) { const b = 0.1; k.box(w, h - b, 0.022, C, 0, b, d / 2 - 0.02, 0.005); k.box(w - 0.12, h - b - 0.16, d * 0.5, M.dark, 0, b + 0.08, -d * 0.08, 0.004); for (const e of [-1, 1]) k.add(cyl(0.008, 0.008, b + 0.05, 12), M.steel, e * 0.05, (b + 0.05) / 2, 0); },
  scalda(k, { w, h }, M) { const m = M.metal; for (const a of [-1, 1]) k.add(cyl(0.014, 0.014, h - 0.25, 14), m, a * (w / 2 - 0.02), 0.25 + (h - 0.25) / 2, 0); const n = Math.max(6, Math.round(h * 7.4)); for (let j = 0; j < n; j++) if (j % 4 !== 3) { const y = 0.3 + j * (h - 0.35) / (n - 1); k.add(bar([-w / 2 + 0.02, y, 0], [w / 2 - 0.02, y, 0], 0.009), m); } if (h > 1.1) { k.add(soft(w * 0.62, 0.5, 0.04, 0.018), M.alt, 0, h - 0.24, 0.018); k.add(soft(w * 0.62, 0.3, 0.03, 0.013), M.linen, 0, 0.66, 0.02); } }
};
export const radiator = (k, i, s, M) => (RAD[heaterOf(i)] || RAD.piastra)(k, i, M, mat(['lacquer', M.shell]));
const coat = (s, M) => s.forms.elettro === 'acciaio' ? M.steel : mat(['lacquer', s.forms.elettro === 'nero' ? '#1b1c1e' : M.shell]), INK = () => mat(['lacquer', '#17191b']), GREY = () => mat(['matte', '#8d9091']);
export const AIRS = {
  console(k, { w, d, h }, s, M) { const C = coat(s, M), f = d / 2; k.box(w, h - 0.06, d - 0.012, C, 0, 0.06, -0.006, 0.02); k.box(w - 0.1, 0.05, d - 0.06, INK(), 0, 0.012, -0.02, 0.004); k.box(w - 0.09, h - 0.27, 0.012, C, 0, 0.13, f - 0.006, 0.006); for (const [y, H] of [[h - 0.085, 0.036], [0.08, 0.028]]) { k.box(w - 0.1, H, 0.004, INK(), 0, y, f - 0.008, 0.002); for (let j = 1; j < 3; j++) k.box(w - 0.1, 0.004, 0.01, C, 0, y + j * H / 3, f - 0.006, 0.001); } k.box(0.05, 0.012, 0.003, mat(['lacquer', '#9fc4cf']), w * 0.34, h - 0.032, f - 0.011, 0.001); },
  cassette(k, { w, d, h, up }, s, M) { const C = coat(s, M), D = INK(); k.box(w, h, d, C, 0, up, 0, 0.008); k.box(w * 0.52, 0.006, d * 0.52, GREY(), 0, up - 0.004, 0, 0.002); for (let j = -5; j <= 5; j++) k.box(w * 0.5, 0.004, 0.006, C, 0, up - 0.007, j * d * 0.045, 0.001); for (const e of [-1, 1]) { k.box(w * 0.66, 0.005, 0.045, D, 0, up - 0.002, e * d * 0.38, 0.001); k.box(0.045, 0.005, d * 0.66, D, e * w * 0.38, up - 0.002, 0, 0.001); } },
  vent(k, { w, d, h, up }, s, M) { const C = coat(s, M), f = d / 2, n = Math.max(3, Math.round(h / 0.026)); k.box(w - 0.02, h - 0.02, d * 0.5, INK(), 0, up + 0.01, -d * 0.2, 0.002); for (const y of [up, up + h - 0.014]) k.box(w, 0.014, d, C, 0, y, 0, 0.003); for (const e of [-1, 1]) k.box(0.014, h, d, C, e * (w / 2 - 0.007), up, 0, 0.003); for (let j = 1; j < n; j++) k.box(w - 0.02, 0.005, d * 0.6, C, 0, up + j * h / n, f - d * 0.32, 0.001); },
  outdoor(k, { w, d, h }, s, M) { const C = coat(s, M), f = d / 2, R = Math.min(h * 0.36, w * 0.3), x = -w * 0.14, y = 0.07 + (h - 0.07) / 2, D = INK(); for (const e of [-1, 1]) k.box(0.05, 0.07, d, M.dark, e * w * 0.34, 0, 0, 0.004); k.box(w, h - 0.07, d - 0.02, C, 0, 0.07, -0.01, 0.014); k.add(cyl(R, R, 0.006, 48), D, x, y, f - 0.018, Q); for (let j = 1; j < 6; j++) k.add(torus(R * j / 5.4, 0.0028), GREY(), x, y, f - 0.008); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; k.add(bar([x, y, f - 0.007], [x + Math.cos(a) * R, y + Math.sin(a) * R, f - 0.007], 0.0024), GREY()); } k.add(cyl(R * 0.2, R * 0.2, 0.01, 28), C, x, y, f - 0.005, Q); k.box(0.004, h - 0.12, 0.003, GREY(), w * 0.24, 0.095, f - 0.019, 0.001); k.add(tube([[w / 2 - 0.01, 0.2, -d * 0.15], [w / 2 + 0.03, 0.2, -d * 0.2], [w / 2 + 0.03, 0.24, -f + 0.02], [w / 2 + 0.03, h, -f + 0.02]], 0.014, false, 24), M.white); }
};
export const CLIMA_NAMES = { console: 'Climatizzatore a pavimento', cassette: 'Climatizzatore a soffitto', vent: 'Bocchetta dell’aria canalizzata', outdoor: 'Unità esterna del climatizzatore' };
const TITLE = { piastra: 'Termosifone a piastra', ghisa: 'Termosifone a colonne', tubi: 'Termosifone a tubi verticali', lastra: 'Termosifone a lastra', scalda: 'Scaldasalviette' };
export const heaterName = i => TITLE[heaterOf(i)] || 'Termosifone';

/* ---------- cosa si puo' aggiungere ---------- */
const fix = (kind, w, d, h, x = {}) => [{ kind, x: 0, z: 0, rot: 0, w, d, h, fix: 1, ...x }], rad = (model, d, h, ws) => ws.map(w => [String(Math.round(w * 100)), () => fix('radiator', w, d, h, { model })]);
/** voci del catalogo: nome, misure, gruppo */
export const CLIMA_CATALOG = {
  piastra: ['Termosifone a piastra', rad('piastra', 0.1, 0.66, [0.6, 0.8, 1, 1.2, 1.6]), 'c'],
  ghisa: ['Termosifone a colonne', rad('ghisa', 0.14, 0.68, [0.48, 0.72, 0.96, 1.2]), 'c'],
  tubi: ['Termosifone a tubi verticali', rad('tubi', 0.08, 1.8, [0.33, 0.44, 0.55]), 'c'],
  lastra: ['Termosifone a lastra', rad('lastra', 0.08, 1.8, [0.4, 0.55]), 'c'],
  console: ['Climatizzatore a pavimento', [['75', () => fix('console', 0.75, 0.22, 0.6)]], 'c'],
  cassette: ['Climatizzatore a soffitto', [['60×60', () => fix('cassette', 0.62, 0.62, 0.05, { up: 9 })], ['90×90', () => fix('cassette', 0.95, 0.95, 0.05, { up: 9 })]], 'c'],
  vent: ['Bocchetta dell’aria canalizzata', [['60', () => fix('vent', 0.6, 0.04, 0.15, { up: 9 })], ['100', () => fix('vent', 1, 0.04, 0.15, { up: 9 })]], 'c'],
  outdoor: ['Unità esterna del climatizzatore', [['80', () => fix('outdoor', 0.8, 0.3, 0.6)]], 'c']
};
/** voci adatte all'ambiente; fuori ci sta solo l'unita' esterna */
export const climate = (use, ver) => use === 'balcone' && !ver ? ['outdoor'] : [...(use === 'bagno' ? ['radiator'] : []), 'piastra', 'ghisa', 'tubi', 'lastra', ...(use === 'bagno' ? [] : ['radiator']), 'split', 'console', 'cassette', 'vent', ...(use === 'balcone' ? ['outdoor'] : [])];

/* ---------- posto in stanza ---------- */
const top = (room, i) => { if (i.kind === 'cassette') i.up = r3(room.h - i.h - 0.002); else if (i.kind === 'vent') i.up = r3(Math.min(i.up, room.h - i.h - 0.12)); else if (i.up) i.up = r3(Math.max(1, Math.min(i.up, room.h - i.h - 0.06))); else i.h = Math.min(i.h, room.h - 0.1); return i; };
/** larghezza e altezza giuste per stare sotto una finestra, o null se il vetro arriva a terra */
function under(room, o) { const g = opening(room, o), y = glazing(room, o).y0; return y < 0.45 ? null : { f: frames(room)[o.wall], x: g.x, w: g.w, h: Math.min(0.72, y - 0.08) }; }
/** posti in ordine di preferenza: i termosifoni sotto le finestre, lo split in alto lontano dal vetro */
function spots(room, a, items) {
  const F = frames(room), at = (f, lx) => { const [x, z] = toWorld(f, lx, a.d / 2 + 0.01); return { x, z, rot: f.rot }; }, all = wallSpots(room, a.w, a.d, undefined, 0.15);
  const glass = windowsOf(room).map(o => ({ f: F[o.wall], x: opening(room, o).x, w: opening(room, o).w })), hole = [...glass, ...doorsOf(room).map(o => ({ f: F[o.wall], x: opening(room, o).x, w: opening(room, o).w }))], over = (p, l) => l.some(g => g.f.i === p.wall && Math.abs(g.x - p.lx) < g.w / 2 + a.w / 2);
  if (a.kind === 'radiator') { const low = a.h < 1.1 ? windowsOf(room).map(o => under(room, o)).filter(u => u && u.h >= a.h - 0.001 && u.f.L > a.w + 0.03).map(u => at(u.f, Math.max(-u.f.L / 2 + a.w / 2 + 0.02, Math.min(u.f.L / 2 - a.w / 2 - 0.02, u.x)))) : [], d = p => Math.min(9, ...hole.map(g => { const [x, z] = toWorld(g.f, g.x, 0); return Math.hypot(x - p.x, z - p.z) - g.w / 2; })); return [...low, ...all.sort((p, q) => d(p) - d(q))]; }
  if (a.kind === 'split' || a.kind === 'vent') { const seat = items.filter(i => ['bed', 'sofa', 'corner', 'desk'].includes(i.kind)), bad = p => (over(p, glass) ? 4 : 0) + (over(p, hole) ? 1 : 0) + (seat.some(i => Math.hypot(i.x - p.x, i.z - p.z) < 1.3) ? 2 : 0) + Math.abs(p.lx) / 10; return all.filter(p => !(a.kind === 'split' && over(p, glass))).sort((p, q) => bad(p) - bad(q)); }
  if (a.kind === 'cassette') { const xs = room.poly.map(p => p[0]), zs = room.poly.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, out = []; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const x = cx + i * 0.3 + 0.45, z = cz + j * 0.3; if (inside(room.poly, x, z)) out.push({ x, z, rot: F[0].rot }); } return out.sort((p, q) => Math.hypot(p.x - cx, p.z - cz) - Math.hypot(q.x - cx, q.z - cz)); }
  return all.sort((p, q) => (over(p, hole) ? 1 : 0) - (over(q, hole) ? 1 : 0));
}
/** mette un apparecchio nuovo nella stanza: il pezzo con la sua posizione, o null */
export function place(room, items, a) { a = top(room, { ...a }); const zs = zones(room); if (a.kind === 'radiator' && a.h < 1.1) { const hs = windowsOf(room).map(o => under(room, o)).filter(Boolean).map(u => u.h); if (hs.length && Math.max(...hs) >= 0.3) a.h = r3(Math.min(a.h, Math.max(...hs))); } for (const p of spots(room, a, items)) { const q = { ...a, x: r3(p.x), z: r3(p.z), rot: p.rot }; if (!why(room, items, q, zs)) return q; } return null; }
/** un termosifone sotto ogni finestra che lo permette; se non ce n'e' nessuna, uno vicino alla porta */
export function heat(room, items, model = 'piastra') {
  const zs = zones(room), out = [], d = model === 'ghisa' ? 0.14 : 0.1; let missed = 0; const beside = o => { if (out.length > 2) return; const f = frames(room)[o.wall], [gx, gz] = toWorld(f, opening(room, o).x, 0); if ([...items, ...out].some(i => i.kind === 'radiator' && Math.hypot(i.x - gx, i.z - gz) < 2.4)) return; const a = fix('radiator', 0.8, d, 0.66, { model })[0]; for (const p of spots(room, a, items).sort((p, q) => Math.hypot(p.x - gx, p.z - gz) - Math.hypot(q.x - gx, q.z - gz))) { const q = { ...a, x: r3(p.x), z: r3(p.z), rot: p.rot }; if (!why(room, [...items, ...out], q, zs)) { out.push(q); return; } } missed++; };
  for (const o of windowsOf(room)) { const u = under(room, o); if (!u || u.h < 0.3) { beside(o); continue; } const [ux, uz] = toWorld(u.f, u.x, 0); if (items.some(i => i.kind === 'radiator' && Math.hypot(i.x - ux, i.z - uz) < u.w / 2 + 0.3)) continue; let done = false; for (const w of [0.72, 0.55, 0.42].map(k => Math.max(0.4, Math.min(1.8, Math.round(u.w * k * 20) / 20)))) { const m = u.f.L / 2 - w / 2 - 0.02; if (m < 0) continue; const [x, z] = toWorld(u.f, Math.max(-m, Math.min(m, u.x)), d / 2 + 0.01), q = { kind: 'radiator', model, x: r3(x), z: r3(z), rot: u.f.rot, w, d, h: r3(u.h), fix: 1 }; if (!why(room, [...items, ...out], q, zs)) { out.push(q); done = true; break; } } if (!done) missed++; }
  if (!out.length && !missed && !items.some(i => i.kind === 'radiator')) { const q = place(room, items, fix('radiator', 0.8, d, 0.66, { model })[0]); if (q) out.push(q); else missed++; } return { out, missed };
}
/** rimette ogni apparecchio contro la sua parete dopo una modifica della stanza. Chi non trova posto resta da parte (`out`) e rientra appena puo' */
export function lay(room, list, rest = []) {
  const zs = zones(room), on = [], off = []; for (const was of list) {
    const q = top(room, { ...was }); delete q.out; if (q.kind === 'cassette') { if (!inside(room.poly, q.x, q.z) || why(room, on, q, zs)) { const p = spots(room, q, []).find(p => !why(room, on, { ...q, ...p }, zs)); if (!p) { off.push({ ...was, out: 1 }); continue; } q.x = r3(p.x); q.z = r3(p.z); } on.push(q); continue; }
    const D = frames(room).filter(f => f.L > q.w + 0.03).map(f => { const [lx, lz] = toLocal(f, q.x, q.z); return { f, lx, d: Math.hypot(Math.max(0, Math.abs(lx) - f.L / 2), lz) + (Math.cos(f.rot - q.rot) > 0.9 ? 0 : 1.5) }; }).sort((a, b) => a.d - b.d)[0]; let ok = false;
    if (D) for (let n = 0; n < 40 && !ok; n++) { const m = D.f.L / 2 - q.w / 2 - 0.012, lx = Math.max(-m, Math.min(m, D.lx + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.1)), [x, z] = toWorld(D.f, lx, q.d / 2 + 0.01), t = { ...q, x: r3(x), z: r3(z), rot: D.f.rot }; if (!why(room, [...rest, ...on], t, zs)) { on.push(Math.hypot(t.x - was.x, t.z - was.z) < 0.004 && Math.abs(t.rot - was.rot) < 1e-6 ? { ...q, x: was.x, z: was.z } : t); ok = true; } } if (!ok) off.push({ ...was, out: 1 });
  } return { on, off };
}
const SHAPE = ['kind', 'x', 'z', 'rot', 'w', 'd', 'h', 'up', 'fix'];
/** solo l'ingombro: basta a chi dispone gli arredi */
export const bulk = list => list.map(i => Object.fromEntries(SHAPE.filter(k => i[k] !== undefined).map(k => [k, i[k]])));
/** tiene uguali gli apparecchi della stanza e quelli della versione dell'utente. Restituisce quelli da mettere in ogni proposta */
export function match(room, R) {
  const own = R.mine ? split(R.mine.items) : []; if (!R.cli && own.length) R.cli = copy(own); if (!R.cli) return [];
  const { on, off } = lay(room, R.cli); if (R.mine) { const same = JSON.stringify(bulk(own)) === JSON.stringify(bulk(on)) && own.every((i, n) => i.model === on[n].model); if (!same) R.mine.items = [...R.mine.items.filter(i => !isFix(i)), ...copy(on)]; else on.forEach((q, n) => { on[n] = copy(own[n]); }); }
  const all = [...on, ...off]; if (all.length) R.cli = copy(all); else delete R.cli; return on;
}
/** dopo una modifica a mano: la versione dell'utente comanda */
export function learn(R) { const l = split(R.mine.items); for (const i of l) i.fix = 1; const all = [...copy(l), ...(R.cli || []).filter(i => i.out)]; if (all.length) R.cli = all; else delete R.cli; }
/** stima da regola pratica, per farsi un'idea: watt per scaldare, BTU/h per raffrescare */
export function needs(room) { const A = area(room.poly), w = A * room.h * 35, b = A * 340; return { w: Math.max(300, Math.round(w / 100) * 100), b: [7000, 9000, 12000, 15000, 18000, 24000].find(v => v >= b) || 24000 }; }
