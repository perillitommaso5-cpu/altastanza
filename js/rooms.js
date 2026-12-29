// Disposizioni di cucina, camera e bagno. Ogni archetipo prova tutte le pareti e sceglie per tentativi ordinati.
import { frames, toWorld, toLocal, area, hasWindow, windowsOf } from './geom.js';
const PI = Math.PI, HALF = PI / 2;

/** Ricerca in profondita': ogni passo propone gruppi di mobili gia' ordinati per qualita'. */
function search(room, T, steps, { leaves = 14, budget = 5000 } = {}) {
  let best = null, n = 0, L = 0;
  const go = (i, items, score) => {
    if (n > budget || L >= leaves) return;
    if (i === steps.length) { L++; const w = T.walkable(room, items); if (w.ok) { const s = score + Math.min(0.5, w.free) * 2; if (!best || s > best.score) best = { items, score: s }; } return; }
    let any = 0;
    for (const c of steps[i](items)) {
      if (n++ > budget || L >= leaves) return; const add = c.items || [c]; let cur = items, ok = true;
      for (const a of add) { if (T.why(room, cur, a, T.zs)) { ok = false; break; } cur = [...cur, a]; }
      if (ok) { any++; go(i + 1, cur, score + (c.score || 0)); if (any > 7) return; }
    }
    if (steps[i].optional) go(i + 1, items, score);
  };
  go(0, [], 0); return best;
}
const optional = f => { f.optional = true; return f; };
const each = (room, f, n = 3) => frames(room).map(q => { const r = f(q); return r && { ...r, k: q.i }; }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, n);
const spot = (T, kind, p, w, d, h, x) => T.it(kind, p.x, p.z, p.rot, w, d, h, x);
const sort = l => l.sort((a, b) => b.score - a.score);
const doorAt = room => { const f = frames(room)[room.door.wall]; return toWorld(f, (room.door.t - 0.5) * f.L, 0.4); };

/* ---------- camera ---------- */
const bedOn = (room, T, q, mats, { tables = 2, corner = 0 } = {}) => () => {
  const out = [], D = doorAt(room);
  for (const m of mats) { const w = m + 0.12, d = 2.12; for (const p of T.wallSpots(room, w, d, f => f === q, 0.15)) {
    if (corner ? !p.end : false) continue; const b = spot(T, 'bed', p, w, d, 1.12, { mat: m }), nw = 0.46;
    for (const n of corner ? [1] : tables === 2 ? [2, 1] : [tables]) { const sides = !n ? [] : corner ? [-p.end] : n === 2 ? [1, -1] : [1, -1].filter(s => (s > 0 ? p.m - p.lx : p.m + p.lx) > nw + 0.05).slice(0, 1), it = [b];
      for (const s of sides) { const [x, z] = toWorld(q, p.lx + s * (w / 2 + nw / 2 + 0.04), 0.21); it.push(T.it('nightstand', x, z, q.rot, nw, 0.4, 0.5)); }
      out.push({ items: it, score: m * 2.2 + sides.length * 0.7 - Math.abs(p.lx) * (corner ? 0 : 0.35) + Math.min(3, Math.hypot(b.x - D[0], b.z - D[1])) * 0.25 - (hasWindow(room, q.i) ? 1.2 : 0) }); } } }
  return sort(out);
};
const wardrobe = (room, T, sizes) => items => { const b = items[0]; return sort(sizes.flatMap(w => T.wallSpots(room, w, 0.6, undefined, 0.25).map(p => ({ ...spot(T, 'wardrobe', p, w, 0.6, Math.min(2.4, room.h - 0.12)), score: w * 0.9 + (p.end ? 0.6 : 0) + (Math.abs(p.rot - b.rot) < 0.1 ? -0.5 : 0) })))); };
const desk = (room, T) => () => sort([1.4, 1.1].flatMap(w => T.wallSpots(room, w, 0.58, undefined, 0.25).map(p => { const a = spot(T, 'desk', p, w, 0.58, 0.75), [x, z] = T.at(a, 0, 0.42); return { items: [a, T.it('chair', x, z, a.rot + PI, 0.48, 0.52, 0.82, { under: 'desk' })], score: w + (hasWindow(room, p.wall) ? 0.3 : 0) + (p.end ? 0.3 : 0) }; })));
const reading = (room, T) => () => sort(T.cornersOf(room, 0.64).map(([x, z]) => { const f = frames(room)[room.window.wall], [wx, wz] = toWorld(f, 0, 0); return { ...T.it('armchair', x, z, Math.atan2(-x, -z), 0.82, 0.84, 0.8), score: 3 - Math.hypot(x - wx, z - wz) * 0.4 }; }));
const bench = (room, T) => items => { const b = items[0], [x, z] = T.at(b, 0, b.d / 2 + 0.27); return [T.it('bench', x, z, b.rot, Math.min(1.3, b.w - 0.2), 0.42, 0.45)]; };
const dresser = (room, T) => items => sort([1.6, 1.2].flatMap(w => T.wallSpots(room, w, 0.46, undefined, 0.3).map(p => ({ ...spot(T, 'dresser', p, w, 0.46, 0.82), score: w - Math.cos(p.rot - items[0].rot) }))));
const W = [3.2, 2.7, 2.2, 1.8, 1.35, 0.9];
const camera = {
  suite: { name: 'Suite', text: 'Letto grande, panca, cassettiera e armadio, con spazio attorno.', make: (room, T) => each(room, q => { const r = search(room, T, [bedOn(room, T, q, [1.8, 1.6]), bench(room, T), wardrobe(room, T, W), dresser(room, T)]); return r && { ...r, score: r.score + 1.5 }; }) },
  guardaroba: { name: 'Grande armadio', text: 'L’armadio più ampio che ci sta, letto matrimoniale e comodini.', make: (room, T) => each(room, q => { const r = search(room, T, [bedOn(room, T, q, [1.6, 1.4]), wardrobe(room, T, [4.5, 4, 3.6, ...W])]); return r && { ...r, score: r.score + 0.6 }; }) },
  studio: { name: 'Camera e studio', text: 'Letto matrimoniale e una scrivania vera per lavorare.', make: (room, T) => each(room, q => { const r = search(room, T, [bedOn(room, T, q, [1.6, 1.4]), wardrobe(room, T, W.slice(1)), desk(room, T)]); return r && { ...r, score: r.score - 0.3 }; }) },
  lettura: { name: 'Angolo lettura', text: 'Una poltrona accanto alla luce, ai piedi del letto.', make: (room, T) => each(room, q => { const r = search(room, T, [bedOn(room, T, q, [1.8, 1.6]), reading(room, T), wardrobe(room, T, W.slice(1))]); return r && { ...r, score: r.score - 0.8 }; }) },
  doppia: { name: 'Due letti', text: 'Due singoli per ragazzi o ospiti.', make: (room, T) => each(room, q => { const two = () => sort(T.wallSpots(room, 2.7, 2.12, f => f === q, 0.2).map(p => { const m = (s) => { const [x, z] = toWorld(q, p.lx + s * 0.84, 1.07); return T.it('bed', x, z, q.rot, 1.02, 2.12, 1.0, { mat: 0.9 }); }, [x, z] = toWorld(q, p.lx, 0.21); return { items: [m(-1), m(1), T.it('nightstand', x, z, q.rot, 0.46, 0.4, 0.5)], score: 2 - Math.abs(p.lx) * 0.2 }; })); return search(room, T, [two, wardrobe(room, T, W), optional(desk(room, T))]); }, 2) },
  compatta: { name: 'Compatta', text: 'Letto in angolo per liberare il centro della stanza.', make: (room, T) => each(room, q => { const r = search(room, T, [bedOn(room, T, q, [1.4, 1.2, 0.9], { corner: 1 }), optional(wardrobe(room, T, W.slice(2)))]); return r && { ...r, score: r.score - 0.4 }; }) },
  minima: { name: 'Essenziale', text: 'Il letto al posto giusto e l’armadio dove si può, senza ingombri.', make: (room, T) => each(room, q => { const r = search(room, T, [bedOn(room, T, q, [1.6, 1.4, 1.2, 0.9], { tables: 0 }), optional(wardrobe(room, T, W.slice(2)))]); return r && { ...r, score: r.score - 3 }; }, 2) }
};

/* ---------- cucina ---------- */
// base lungo una parete, con colonne (frigo e forno) a un'estremita'
function runs(room, T, q, { cols = 2, max = 4.8, min = 1.8, from = 0 } = {}) {
  const out = [], M = Math.min(max, q.L - 0.04 - from);
  for (const n of cols === 2 ? [2, 1, 0] : [cols, 0]) for (const w of [M, M - 0.6, M - 1.2, M * 0.6, min]) {
    const base = Math.floor((w - n * 0.6) / 0.05) * 0.05; if (base < (min > 1.5 ? 1.5 : 0.9) || w > M + 1e-6) continue;
    for (const s of n ? [1, -1] : [1]) for (const p of T.wallSpots(room, base + n * 0.6, 0.62, f => f === q, 0.3)) {
      const it = [], [x, z] = toWorld(q, p.lx - s * n * 0.3, 0.32); it.push(T.it('kitchen', x, z, q.rot, base, 0.62, 0.9));
      if (n) { const [cx, cz] = toWorld(q, p.lx + s * base / 2, 0.32); it.push(T.it('column', cx, cz, q.rot, n * 0.6 - 0.005, 0.62, Math.min(2.25, room.h - 0.1), { side: -s })); }
      out.push({ items: it, score: base * 0.8 + n * 0.9 + (p.end ? 0.4 : 0) - Math.abs(p.lx) * 0.1 });
    }
  }
  return sort(out);
}
const tables = [[2.1, 0.95, 8], [1.7, 0.9, 6], [1.25, 0.8, 4], [0.8, 0.75, 2]];
function table(room, T, x, z, rot, [w, d, n]) { const t = T.it('dining', x, z, rot, w, d, 0.75), it = [t], per = n > 2 ? Math.floor((n - (n === 8 ? 2 : 0)) / 2) : 0; const put = (lx, lz, r) => { const [a, b] = T.at(t, lx, lz); it.push(T.it('chair', a, b, rot + r, 0.48, 0.52, 0.82, { under: 'dining' })); }; for (let i = 0; i < per; i++) for (const s of [1, -1]) put((i - (per - 1) / 2) * w / per, s * (d / 2 + 0.1), s > 0 ? PI : 0); if (n === 8 || n === 2) for (const s of [1, -1]) put(s * (w / 2 + 0.1), 0, -s * HALF); return it; }
const dine = (room, T, sizes = tables) => items => {
  const p = room.poly, xs = p.map(v => v[0]), zs = p.map(v => v[1]), out = [], r0 = items[0].rot; const used = items.filter(i => i.kind !== 'mat');
  for (const s of sizes) for (const r of [r0, r0 + HALF]) for (let x = Math.min(...xs) + 0.7; x < Math.max(...xs) - 0.6; x += 0.3) for (let z = Math.min(...zs) + 0.7; z < Math.max(...zs) - 0.6; z += 0.3) { const m = Math.min(...used.map(i => Math.hypot(i.x - x, i.z - z))); out.push({ x, z, r, s, score: s[2] * 0.35 + Math.min(m, 2.4) * 0.5 - Math.hypot(x, z) * 0.12 }); }
  // prima i tavoli grandi e lontani dal piano di lavoro
  return (function* () { for (const c of sort(out)) yield { items: table(room, T, c.x, c.z, c.r, c.s), score: c.score }; })();
};
const other = (room, T, q, side, opt = {}) => items => { // base sulla parete accanto, dopo l'angolo
  const F = frames(room), r = F[(q.i + (side > 0 ? 1 : F.length - 1)) % F.length], ang = side > 0 ? q.a1 : q.a0; if (Math.abs(ang - HALF) > 0.12) return []; const out = [];
  for (const w of [3, 2.4, 1.8, 1.2]) { if (w + 0.66 > r.L) continue; const lx = side > 0 ? -r.L / 2 + 0.64 + w / 2 : r.L / 2 - 0.64 - w / 2, [x, z] = toWorld(r, lx, 0.32); out.push({ ...T.it('kitchen', x, z, r.rot, w, 0.62, 0.9, { second: true, join: side > 0 ? -1 : 1 }), score: w * 0.7 }); } void items; void opt; return sort(out);
};
const islands = (room, T) => items => { const b = items[0], out = []; for (const w of [2.6, 2.2, 1.8, 1.4]) for (const g of [1.1, 0.95]) for (const lx of [0, 0.4, -0.4]) { const d = 0.95, [x, z] = T.at(b, lx, b.d / 2 + g + d / 2), i = T.it('island', x, z, b.rot, w, d, 0.92), n = Math.floor(w / 0.62), st = []; for (let j = 0; j < n; j++) { const [a, c] = T.at(i, (j - (n - 1) / 2) * w / n, d / 2 + 0.16); st.push(T.it('stool', a, c, b.rot + PI, 0.4, 0.4, 0.68, { under: 'island' })); } out.push({ items: [i, ...st], score: w * 1.3 + g - Math.abs(lx) }); } return sort(out); };
const isRight = a => Math.abs(a - HALF) < 0.12;
const cucina = {
  isola: { name: 'Cucina con isola', text: 'Isola con sgabelli davanti alla parete attrezzata.', make: (room, T) => each(room, q => { const r = q.L > 2.2 && search(room, T, [() => runs(room, T, q), islands(room, T), optional(dine(room, T))]); return r && { ...r, score: r.score + 1.2 }; }) },
  angolo: { name: 'Ad angolo', text: 'Piano a L, tutto a portata di mano, e tavolo da pranzo.', make: (room, T) => each(room, q => { let best = null; for (const s of [1, -1]) { if (!isRight(s > 0 ? q.a1 : q.a0)) continue; const main = () => sort(runs(room, T, q).filter(c => { const k = c.items[0], [lx] = toLocal(q, k.x, k.z); return Math.abs(s * lx + k.w / 2 - q.L / 2) < 0.06; })); const r = search(room, T, [main, other(room, T, q, s), optional(dine(room, T))], { leaves: 8, budget: 2500 }); if (r && (!best || r.score > best.score)) best = r; } return best && { ...best, score: best.score + 0.6 }; }) },
  lineare: { name: 'Lineare', text: 'Tutto su una parete e il tavolo al centro della vita di casa.', make: (room, T) => each(room, q => q.L > 1.7 && search(room, T, [() => runs(room, T, q), dine(room, T)])) },
  parallela: { name: 'Doppia parete', text: 'Due piani paralleli, comoda per chi cucina spesso.', make: (room, T) => each(room, q => { const opp = items => sort(frames(room).filter(f => Math.cos(f.rot - q.rot) < -0.99).flatMap(f => runs(room, T, f, { cols: 0, max: 3 })).filter(c => Math.abs(T.at(items[0], 0, 0)[0] - c.items[0].x) + Math.abs(items[0].z - c.items[0].z) < 5)); return q.L > 1.9 && search(room, T, [() => runs(room, T, q), opp, optional(dine(room, T))], { leaves: 8 }); }) },
  ferro: { name: 'A ferro di cavallo', text: 'Tre lati attrezzati, il massimo di piano di lavoro.', make: (room, T) => each(room, q => { if (!isRight(q.a0) || !isRight(q.a1) || q.L > 4.2 || q.L < 2.3) return null; const main = () => { const [x, z] = toWorld(q, 0, 0.32); return [T.it('kitchen', x, z, q.rot, q.L - 0.03, 0.62, 0.9)]; }; return search(room, T, [main, other(room, T, q, 1), other(room, T, q, -1), optional(dine(room, T))], { leaves: 8 }); }, 2) },
  mini: { name: 'Mini cucina', text: 'L’essenziale in poco spazio.', make: (room, T) => area(room.poly) > 14 ? [] : each(room, q => { const r = search(room, T, [() => runs(room, T, q, { cols: 1, max: 2.7, min: 1.2 }), optional(dine(room, T, tables.slice(3)))]); return r && { ...r, score: r.score - 1.5 }; }, 2) }
};

/* ---------- bagno ---------- */
const vanity = (room, T, q, sizes) => () => { const D = doorAt(room); return sort(sizes.flatMap(w => T.wallSpots(room, w, 0.5, r => r === q, 0.15).map(p => { const under = windowsOf(room).some(o => o.wall === p.wall && Math.abs(p.lx - (o.t - 0.5) * frames(room)[o.wall].L) < (w + o.width) / 2); return { ...spot(T, 'vanity', p, w, 0.5, 0.86), score: w * 1.6 - (under ? 2.5 : 0) - Math.hypot(p.x - D[0], p.z - D[1]) * 0.12 }; }))); };
const shower = (room, T, sizes) => () => { const D = doorAt(room), F = frames(room); return sort(sizes.flatMap(([w, d]) => T.wallSpots(room, w, d, undefined, 9).filter(p => p.end && isRight(p.end > 0 ? F[p.wall].a1 : F[p.wall].a0)).map(p => ({ ...spot(T, 'shower', p, w, d, 2.1, { end: p.end }), score: w * d * 1.4 + Math.hypot(p.x - D[0], p.z - D[1]) * 0.35 })))); };
const tub = (room, T, free) => () => { const f = frames(room)[room.window.wall], [wx, wz] = toWorld(f, (room.window.t - 0.5) * f.L, 0); return sort([1.75, 1.6, 1.5].flatMap(w => T.wallSpots(room, w, 0.78, undefined, 0.2).map(p => { const g = free ? 0.12 : 0, i = spot(T, 'tub', p, w, 0.78, 0.6, { free }); i.x += Math.sin(p.rot) * g; i.z += Math.cos(p.rot) * g; return { ...i, score: w - Math.hypot(p.x - wx, p.z - wz) * 0.45 + (!free && p.end ? 0.5 : 0) }; }))); };
const wc = (room, T, bidet) => () => { const D = doorAt(room), out = [], w = bidet ? 0.96 : 0.4; for (const p of T.wallSpots(room, w, 0.54, undefined, 0.12)) { const f = frames(room)[p.wall], put = (k, lx) => { const [x, z] = toWorld(f, lx, 0.28); return T.it(k, x, z, f.rot, 0.38, 0.54, 0.42); }, away = Math.hypot(p.x - D[0], p.z - D[1]); for (const s of bidet ? [1, -1] : [1]) out.push({ items: bidet ? [put('wc', p.lx - s * 0.28), put('bidet', p.lx + s * 0.28)] : [put('wc', p.lx)], score: away * 0.4 + (bidet ? 1 : 0) + (hasWindow(room, p.wall) ? 0.15 : 0) + (p.end ? 0.2 : 0) }); } return sort(out); };
const V = [1.8, 1.4, 1.1, 0.9], SH = [[1.6, 0.9], [1.4, 0.8], [1.2, 0.8], [0.9, 0.9], [0.8, 0.8]], B = { leaves: 24, budget: 6000 };
const best = (room, T, f) => each(room, q => { let r = null; for (const s of f(q)) { r = search(room, T, s, B); if (r) break; } return r; });
const bagno = {
  doccia: { name: 'Doccia walk-in', text: 'Grande doccia in cristallo, lavabo largo e sanitari appartati.', make: (room, T) => best(room, T, q => [[vanity(room, T, q, V), shower(room, T, SH), wc(room, T, true)], [vanity(room, T, q, V), shower(room, T, SH), wc(room, T, false)]]).map(r => ({ ...r, score: r.score + 1 })) },
  vasca: { name: 'Vasca protagonista', text: 'Vasca a libera installazione vicino alla luce.', make: (room, T) => best(room, T, q => [[vanity(room, T, q, V), tub(room, T, true), wc(room, T, true)], [vanity(room, T, q, V), tub(room, T, true), wc(room, T, false)]]) },
  spa: { name: 'Spa', text: 'Vasca e doccia insieme, doppio lavabo.', make: (room, T) => best(room, T, q => [[vanity(room, T, q, V.slice(0, 3)), shower(room, T, SH.slice(0, 3)), tub(room, T, true), wc(room, T, true)]]).map(r => ({ ...r, score: r.score + 1.6 })) },
  incasso: { name: 'Vasca in nicchia', text: 'Vasca rivestita contro la parete, per tutta la famiglia.', make: (room, T) => best(room, T, q => [[vanity(room, T, q, V.slice(1)), tub(room, T, false), wc(room, T, true)], [vanity(room, T, q, V.slice(1)), tub(room, T, false), wc(room, T, false)]]).map(r => ({ ...r, score: r.score - 0.4 })) },
  servizio: { name: 'Bagno di servizio', text: 'Lavabo e wc, l’essenziale ben fatto.', make: (room, T) => area(room.poly) > 6 ? [] : best(room, T, q => [[vanity(room, T, q, [0.9, 0.7, 0.55]), wc(room, T, false)]]).map(r => ({ ...r, score: r.score - 2 })) }
};
export const ROOMS = { camera, cucina, bagno };
