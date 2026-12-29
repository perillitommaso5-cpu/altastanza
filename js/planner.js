// Pianta: miniatura con porta e finestra da trascinare, ed editor a tutto schermo per muovere pareti e angoli.
import { svgLeaf, controls, tight, tune, headOf, swings } from './porte.js';
import { rect, bbox, frames, toWorld, nearestWall, valid, recenter } from './geom.js';
import { opening, roomType, glazing, GLASS } from './layout.js';
import { SIDE, START, ring, seat, hold, freeSpot, sights, label as postSize } from './pilastri.js';

const deg = r => -r * 180 / Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r5 = v => Math.round(v * 20) / 20;
const places = R => R.ops.map((o, k) => { const f = frames({ poly: R.poly })[o.wall]; return [k, ...toWorld(f, (o.t - 0.5) * f.L, 0)]; });
export const SIZE = { door: [0.6, 1.2], window: [0.4, 4] };
/** misure di porte e finestre: sigla, nome, valori ammessi, lettura e scrittura */
const DIMS = {
  len: { name: 'Larghezza', lim: (r, o) => [SIZE[o.kind][0], Math.min(SIZE[o.kind][1], Math.max(SIZE[o.kind][0], Math.floor((frames(r)[o.wall].L - 0.24) * 20) / 20))], get: (r, o) => o.width, put: (r, o, v) => { o.width = v; } },
  hei: { name: 'Altezza', lim: (r, o) => o.kind === 'door' ? [1.6, r5(r.h - 0.05)] : [GLASS.min, r5(r.h - GLASS.over)], get: (r, o) => o.kind === 'door' ? headOf(o, r.h) : glazing(r, o).h, put: (r, o, v) => { if (o.kind === 'door') { o.ht = v; return; } const g = glazing(r, o); o.height = v; o.sill = Math.min(g.y0, Math.max(0, r5(r.h - GLASS.over) - v)); } },
  sil: { name: 'Da terra', lim: r => [0, r5(r.h - GLASS.over - GLASS.min)], get: (r, o) => glazing(r, o).y0, put: (r, o, v) => { const g = glazing(r, o); o.sill = v; o.height = Math.min(g.h, r5(r.h - GLASS.over) - v); } }
};
/** Porte e finestre non si sovrappongono: chi non trova posto va nel punto libero piu' vicino. `m`: quella appena mossa. */
export function arrange(R, m = -1) {
  hold(R);
  const r = { poly: R.poly }, F = frames(r), set = [], order = R.ops.map((_, i) => i).filter(i => i !== m), lost = []; if (m >= 0) order.push(m);
  for (const i of order) {
    const o = R.ops[i]; if (!F[o.wall]) o.wall = 0; const now = opening(r, o), clash = (w, x, l) => set.some(s => s.wall === w && Math.abs(s.x - x) < (s.w + l) / 2 + 0.25 - 1e-6);
    if (F[o.wall].L >= 0.7 && !clash(o.wall, now.x, now.w)) { set.push({ wall: o.wall, ...now }); continue; }
    let best = null; const from = toWorld(F[o.wall], now.x, 0);
    for (const want of [o.width, 0.8, SIZE[o.kind][0]]) { if (best || want > o.width) continue; for (const f of F) { const w = Math.min(want, f.L - 0.24); if (w < 0.4) continue; const l = f.L / 2 - w / 2 - 0.12, xs = [-l, l, Math.max(-l, Math.min(l, f.i === o.wall ? now.x : 0))]; for (const s of set) if (s.wall === f.i) for (const e of [1, -1]) xs.push(s.x + e * ((s.w + w) / 2 + 0.25)); for (const x of xs) { if (Math.abs(x) > l + 1e-6 || clash(f.i, x, w)) continue; const p = toWorld(f, x, 0), D = Math.hypot(p[0] - from[0], p[1] - from[1]) + (f.i === o.wall ? 0 : 1); if (!best || D < best.D) best = { D, wall: f.i, x, w, want }; } } }
    if (best) { o.wall = best.wall; o.t = 0.5 + best.x / F[best.wall].L; if (best.want < o.width) o.width = best.want; set.push({ wall: best.wall, x: best.x, w: best.w }); } else lost.push(i);
  }
  if (lost.length) R.ops = R.ops.filter((_, i) => !lost.includes(i)); return lost.length;
}
/** rimette porta e finestra sulla parete piu' vicina alla posizione che avevano */
export function rehang(R, P) { const r = { poly: R.poly }; for (const [k, x, z] of P) { const n = nearestWall(r, x, z, 0.9) || nearestWall(r, x, z), o = R.ops[k]; o.wall = n.f.i; o.t = clamp(0.5 + n.lx / n.f.L, 0, 1); } }
/** toglie gli angoli piatti e i tratti nulli */
function tidy(p, flat) { let q = p.slice(); for (let n = 0; n < 40; n++) { const j = q.length > 3 ? q.findIndex((b, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(...u), m = Math.hypot(...v); return l < 0.05 || flat && Math.abs(u[0] * v[1] - u[1] * v[0]) < 0.02 * l * m && u[0] * v[0] + u[1] * v[1] > 0; }) : -1; if (j < 0) break; q.splice(j, 1); } return q; }
/** chiude la modifica: angoli superflui via, stanza ricentrata, mobili dell'utente al loro posto */
export function clean(R) {
  const P = places(R); R.poly = tidy(R.poly, true); const c = recenter(R.poly), dx = c[0][0] - R.poly[0][0], dz = c[0][1] - R.poly[0][1]; R.poly = c; rehang(R, P.map(([k, x, z]) => [k, x + dx, z + dz]));
  for (const i of [...(R.pil || []), ...(R.cli || []), ...(R.mine ? R.mine.items : [])]) { i.x += dx; i.z += dz; } if (R.at) R.at = [R.at[0] - dx, R.at[1] - dz];
}
/** sposta la parete i di `t` verso l'interno; se il muro accanto e' allineato nasce un gradino */
export function push(poly, i, t) {
  const n = poly.length, f = frames({ poly })[i], N = [f.s, f.c], a = poly[i], b = poly[(i + 1) % n], q = poly[(i + n - 1) % n], r = poly[(i + 2) % n];
  const slide = (p, o) => { const v = [o[0] - p[0], o[1] - p[1]], l = Math.hypot(...v), d = (v[0] * N[0] + v[1] * N[1]) / l; return Math.abs(d) < 0.17 ? null : [p[0] + v[0] / l * t / d, p[1] + v[1] / l * t / d]; }, sh = p => [p[0] + N[0] * t, p[1] + N[1] * t];
  const A = slide(a, q), B = slide(b, r), out = []; if ((!A || !B) && Math.abs(t) < 0.2) return null;
  poly.forEach((p, j) => { if (j === i) { if (!A) out.push(p); out.push(A || sh(a)); } else if (j === (i + 1) % n) { out.push(B || sh(b)); if (!B) out.push(p); } else out.push(p); });
  return tidy(out, false);
}
export const SHAPES = [
  ['Rettangolo', (w, d) => rect(w, d)],
  ['A L', (w, d) => [[-w / 2, -d / 2], [r5(w * 0.08), -d / 2], [r5(w * 0.08), r5(-d * 0.06)], [w / 2, r5(-d * 0.06)], [w / 2, d / 2], [-w / 2, d / 2]]],
  ['A T', (w, d) => [[r5(-w * 0.25), -d / 2], [r5(w * 0.25), -d / 2], [r5(w * 0.25), r5(-d * 0.12)], [w / 2, r5(-d * 0.12)], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, r5(-d * 0.12)], [r5(-w * 0.25), r5(-d * 0.12)]]],
  ['Con sporgenza', (w, d) => [[-w / 2, -d / 2], [r5(w * 0.12), -d / 2], [r5(w * 0.12), r5(-d * 0.34)], [r5(w * 0.3), r5(-d * 0.34)], [r5(w * 0.3), -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]],
  ['Angolo tagliato', (w, d) => { const c = r5(Math.min(w, d) * 0.32); return [[-w / 2, -d / 2], [w / 2 - c, -d / 2], [w / 2, -d / 2 + c], [w / 2, d / 2], [-w / 2, d / 2]]; }],
  ['Parete obliqua', (w, d) => [[-w / 2, -d / 2], [w / 2, r5(-d * 0.28)], [w / 2, d / 2], [-w / 2, d / 2]]]
];

export function planner(A) {
  const { svg, big, $, it } = A; let pick = -1, post = -1, sel = null, live = false, view = null, drag = null; const V = new Map();
  const ok = p => { if (!valid(p)) return false; const b = bbox(p), [, m] = roomType(A.room()).lim; return b.w <= m + 0.001 && b.d <= m + 0.001; };
  const frame = (W, H, m) => { const b = bbox(A.R.poly), k = Math.min((W - 2 * m) / b.w, (H - 2 * m) / b.d); return { k, cx: W / 2, cy: H / 2, bx: (b.x0 + b.x1) / 2, bz: (b.z0 + b.z1) / 2, W, H }; };
  const at = (v, x, z) => [v.cx + (x - v.bx) * v.k, v.cy + (z - v.bz) * v.k];
  function paint(s, v, full) {
    V.set(s, v); s.setAttribute('viewBox', `0 0 ${v.W} ${v.H}`); const R = A.R, r = A.room(), F = frames(r), id = full ? 'w' : 'g', foc = document.activeElement && s.contains(document.activeElement) ? document.activeElement.id : '';
    const op = (o, key) => { const name = title(key), q = opening(r, o), f = F[o.wall], [x, y] = at(v, ...toWorld(f, q.x, 0)), l = q.w * v.k, h = Math.max(l, 44), on = key === pick && (!full || sel && sel.t === 'o');
      const art = o.open ? `<rect x="${-l / 2}" y="-4" width="${l}" height="8" fill="var(--bg)"/><path d="M${-l / 2} -4H${l / 2}M${-l / 2} 4H${l / 2}" stroke="var(--ink)" stroke-width="1" stroke-dasharray="4 4"/>` : o.kind === 'door' ? `<rect x="${-l / 2}" y="-4" width="${l}" height="8" fill="var(--bg)"/>${(L => `${L.fill ? `<path d="${L.fill}" fill="var(--soft)"/>` : ''}<path d="${L.solid}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>${L.dash ? `<path d="${L.dash}" fill="none" stroke="var(--ink)" stroke-opacity=".5" stroke-dasharray="3 3"/>` : ''}`)(svgLeaf(o, q.x, q.w, 8 / v.k, v.k))}` : `<rect x="${-l / 2}" y="-5" width="${l}" height="10" fill="var(--ink)"/><path d="M${-l / 2 + 2} 0H${l / 2 - 2}" stroke="var(--bg)" stroke-width="1.5"/>`;
      return `<g class="grab${on ? ' on' : ''}" id="${id}-o${key}" data-o="${key}" tabindex="0" role="slider" aria-label="${name}: frecce per spostarla, Invio per cambiare parete" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(o.t * 100)}" aria-valuetext="parete ${o.wall + 1} di ${F.length}" transform="translate(${x} ${y}) rotate(${deg(f.rot)})"><rect class="halo" x="${-h / 2 - 3}" y="${full ? -12 : -22}" width="${h + 6}" height="${full ? 24 : 44}" rx="3" fill="transparent"/><rect class="ring" x="${-l / 2 - 5}" y="-10" width="${l + 10}" height="20" rx="3" fill="none"/>${art}</g>`; };
    // maniglie ai due capi di quella scelta: stanno sopra gli angoli, ma vicino a un angolo gli lasciano spazio
    const tugs = () => { const o = R.ops[pick]; if (!o || full && !(sel && sel.t === 'o')) return ''; const q = opening(r, o), f = F[o.wall], [x, y] = at(v, ...toWorld(f, q.x, 0)), l = q.w * v.k, inn = Math.min(5, l / 4), cur = Math.abs(f.s) > 0.8 ? 'ns' : Math.abs(f.c) > 0.8 ? 'ew' : 'move';
      return `<g class="grab" data-o="${pick}" aria-hidden="true" transform="translate(${x} ${y}) rotate(${deg(f.rot)})">${[-1, 1].map(e => { const out = full ? clamp((f.L / 2 - e * q.x - q.w / 2) * v.k * 0.6, 10, 25) : 25, w = out + inn; return `<g data-e="${e}" style="cursor:${cur}${cur === 'move' ? '' : '-resize'}"><rect x="${e > 0 ? l / 2 - inn : -l / 2 - out}" y="-22" width="${w}" height="44" fill="transparent"/><rect class="tug" x="${e * (l / 2 + 5) - 3}" y="-9" width="6" height="18" rx="3"/></g>`; }).join('')}</g>`; };
    const p = !full && A.plan(), pts = r.poly.map(q => at(v, ...q)), items = p ? `<g opacity=".45">${p.items.filter(i => i.kind !== 'rug' && i.kind !== 'mat').map(i => { const [x, y] = at(v, i.x, i.z); return `<rect x="${-i.w / 2 * v.k}" y="${-i.d / 2 * v.k}" width="${i.w * v.k}" height="${i.d * v.k}" rx="3" transform="translate(${x} ${y}) rotate(${deg(i.rot)})" fill="var(--ink)" fill-opacity=".5"/>`; }).join('')}</g>` : '';
    const posts = (R.pil || []).map((q, i) => { const me = full ? sel && sel.t === 'p' && sel.i === i : post === i, [x, y] = at(v, q.x, q.z), d = ring(q).map(c => at(v, ...c).map(n => n.toFixed(1)).join()).join(' '), grow = Math.max(22, Math.max(q.w, q.d) * v.k / 2 + 6); return `<g class="grab post${me ? ' on' : ''}"${full || !R.at ? ` id="${id}-p${i}" data-p="${i}" tabindex="0" role="button" aria-label="${ptitle(i)}, ${postSize(q)}: frecce per spostarlo"` : ' style="pointer-events:none"'}><circle cx="${x}" cy="${y}" r="${grow}" fill="transparent"/><polygon class="body" points="${d}"/><polygon class="ring" points="${ring({ ...q, w: q.w + 10 / v.k, d: q.d + 10 / v.k }).map(c => at(v, ...c).map(n => n.toFixed(1)).join()).join(' ')}" fill="none"/></g>`; }).join('');
    const far = (() => { const q = (R.pil || [])[full ? sel && sel.t === 'p' ? sel.i : -1 : post]; return q ? sights(R.poly, q).map(({ a, b, m }) => { const A1 = at(v, ...a), B1 = at(v, ...b), h = Math.abs(A1[1] - B1[1]) < Math.abs(A1[0] - B1[0]); return `<path class="far" d="M${A1}L${B1}"/>${Math.hypot(A1[0] - B1[0], A1[1] - B1[1]) > 26 ? `<text class="farn" x="${(A1[0] + B1[0]) / 2 + (h ? 0 : 6)}" y="${(A1[1] + B1[1]) / 2 + (h ? (A1[1] < at(v, 0, bbox(R.poly).z0)[1] + 24 ? 17 : -6) : 5)}" text-anchor="${h ? 'middle' : 'start'}">${it(m)}</text>` : ''}`; }).join('') : ''; })();
    const on = (t, i) => sel && sel.t === t && sel.i === i, label = f => { const [x, y] = at(v, ...toWorld(f, 0, 0)), o = full ? 24 : 20; return f.L * v.k < 30 ? '' : `<text x="${x - f.s * o * (Math.abs(f.s) > 0.6 ? full ? (v.W > 500 ? 1.8 : 1.4) : 1.55 : 1)}" y="${y - f.c * o + 5}" text-anchor="middle">${it(f.L)}${full && v.W > 500 ? ' m' : ''}</text>`; };
    const walls = full ? F.map((f, i) => { const a = pts[i], b = pts[(i + 1) % pts.length], [mx, my] = at(v, ...toWorld(f, 0, 0)); return `<g class="wall${on('w', i) ? ' on' : ''}" id="w-w${i}" data-w="${i}" tabindex="0" role="button" aria-label="Parete ${i + 1}, ${it(f.L)} metri: frecce per spostarla" style="cursor:${Math.abs(f.s) > 0.8 ? 'ew' : Math.abs(f.c) > 0.8 ? 'ns' : 'move'}${Math.abs(f.s) > 0.8 || Math.abs(f.c) > 0.8 ? '-resize' : ''}"><path d="M${a}L${b}" stroke="transparent" stroke-width="40"/><path class="ln" d="M${a}L${b}"/><g transform="translate(${mx + f.s * 19} ${my + f.c * 19}) rotate(${deg(f.rot)})"><path class="grip" d="M-5 -3L0 -8L5 -3M-5 3L0 8L5 3"/></g></g>`; }).join('') : '';
    const dots = full ? pts.map((q, i) => `<g class="dot${on('v', i) ? ' on' : ''}" id="w-v${i}" data-v="${i}" tabindex="0" role="button" aria-label="Angolo ${i + 1}: frecce per spostarlo"><circle cx="${q[0]}" cy="${q[1]}" r="22" fill="transparent"/><circle class="pt" cx="${q[0]}" cy="${q[1]}" r="8"/></g>`).join('') : '';
    s.innerHTML = `<polygon points="${pts.map(q => q.join()).join(' ')}" fill="var(--soft)" stroke="var(--ink)" stroke-width="5" stroke-linejoin="miter"/>${items}${walls}${far}${posts}${R.ops.map(op).join('')}${dots}${tugs()}${F.map(label).join('')}`;
    if (foc) { const e = $(foc); if (e && document.activeElement !== e) e.focus({ preventScroll: true }); }
  }
  const title = i => { const o = A.R.ops[i], same = A.R.ops.filter(q => q.kind === o.kind && !q.open === !o.open); return (o.open ? 'Varco' : o.kind === 'door' ? 'Porta' : 'Finestra') + (same.length > 1 ? ' ' + (same.indexOf(o) + 1) : ''); };
  const ptitle = i => 'Pilastro' + ((A.R.pil || []).length > 1 ? ' ' + (i + 1) : ''), ownPost = () => (A.R.pil || [])[live ? sel && sel.t === 'p' ? sel.i : -1 : post];
  /** comandi del pilastro scelto: stesse voci nella pianta piccola (p) e in quella grande (w) */
  function postFields() {
    const L = A.R.pil || []; if (!L[post]) post = -1; const q = ownPost(); $('popn').hidden = post < 0 || !!A.R.at; $('sopn').hidden = $('odims').hidden = !$('popn').hidden; if (!$('popn').hidden) $('odoor').hidden = true;
    if (q) for (const p of ['p', 'w']) { $(p + 'pname').textContent = ptitle(L.indexOf(q)); $(p + 'pd').closest('[data-pd]').hidden = !!q.round; $(p + 'pwl').textContent = q.round ? 'Diametro' : 'Larghezza'; for (const k of ['w', 'd']) { const n = $(p + 'p' + k); if (document.activeElement !== n) n.value = it(q[k]); } for (const b of $(p + 'pform').children) b.setAttribute('aria-pressed', !!q.round === (b.dataset.v === '1')); }
    for (const b of document.querySelectorAll('[data-post]')) b.disabled = L.length > 11;
  }
  const postDone = tag => { A.sync(); draw(); if (live) A.save(tag); else A.redo(true, 0, tag); };
  for (const b of document.querySelectorAll('[data-post]')) b.onclick = () => {
    const R = A.R, r = A.room(); if (R.at) return A.whole(); const q = freeSpot(R.poly, { x: 0, z: 0, w: START, d: START, rot: 0 }, k => R.ops.filter(o => o.wall === k).map(o => { const g = opening(r, o); return [g.x - g.w / 2, g.x + g.w / 2]; }), R.pil || []); if (!q) { A.hint('Non c’è posto per un pilastro.'); return A.say('Non c’è posto per un pilastro.'); }
    (R.pil || (R.pil = [])).push(q); post = R.pil.length - 1; if (live) sel = { t: 'p', i: post }; postDone(''); const t = `${ptitle(post)} aggiunto: trascinalo dove si trova davvero. Gli arredi gli lasciano spazio.`; A.hint(t); A.say(t);
  };
  for (const p of ['p', 'w']) {
    const edit = (f, tag) => { const q = ownPost(); if (!q) return; f(q); if (!seat(A.R.poly, q)) hold(A.R); postDone(tag); };
    for (const k of ['w', 'd']) { const n = $(p + 'p' + k); n.addEventListener('focus', () => n.select()); n.addEventListener('keydown', e => { if (e.key === 'Enter') n.blur(); }); n.addEventListener('change', () => { let v = parseFloat(n.value.replace(',', '.')); if (v > 3) v /= 100; n.blur(); if (isFinite(v)) edit(q => { const was = [q.w, q.d]; q[k] = Math.round(clamp(v, ...SIDE) * 100) / 100; if (q.round) q.d = q.w; keepFlush(q, was); }, 'pil' + k); else draw(); }); }
    $(p + 'pform').addEventListener('click', e => { const b = e.target.closest('button'); if (b) edit(q => { if (b.dataset.v) { q.round = 1; q.d = q.w; } else delete q.round; }, ''); });
    $(p + 'pdel').onclick = () => { const L = A.R.pil, q = ownPost(); if (!q) return; const name = ptitle(L.indexOf(q)); L.splice(L.indexOf(q), 1); if (!L.length) delete A.R.pil; post = -1; if (sel && sel.t === 'p') sel = null; postDone(''); A.hint(`${name} tolto. Con Annulla torna al suo posto.`); };
  }
  /** chi era accostato a una parete ci resta anche quando cambia misura */
  function keepFlush(q, [w, d]) { const n = nearestWall({ poly: A.R.poly }, q.x, q.z); if (n && n.lz < Math.max(w, d) / 2 + 0.02) seat(A.R.poly, q, Math.abs(w - q.w) / 2 + Math.abs(d - q.d) / 2 + 0.01); }
  /** comandi della porta o finestra scelta, uguali nella pianta piccola e in quella grande */
  function fields() {
    const ops = A.R.ops; if (!ops[pick]) pick = Math.max(0, ops.findIndex(o => o.kind === 'window')); const o = ops[pick], full = { door: 4, window: 6 };
    const r = A.room();
    for (const p of ['o', 'x']) { $(p + 'name').textContent = title(pick); { const h = $(p + 'door'), { x: X, w: Wd } = opening(r, o), t = controls(o, false, tight(o, X, Wd, frames(r)[o.wall].L)); h.hidden = !t; if (h.dataset.t !== t) { h.dataset.t = t; const on = h.contains(document.activeElement) && document.activeElement.dataset; h.innerHTML = t; if (on) h.querySelector(`[data-dk="${on.dk}"]${on.v !== undefined ? `[data-v="${on.v}"]` : ''}`)?.focus({ preventScroll: true }); } } $(p + 'dims').setAttribute('aria-label', title(pick)); for (const [k, D] of Object.entries(DIMS)) { const v = D.get(r, o), n = $(p + k), g = $(p + k + '-r'), [a, b] = D.lim(r, o); n.closest('[data-dim]').hidden = k === 'sil' && o.kind === 'door'; if (document.activeElement !== n) n.value = it(v); if (g) { g.min = a; g.max = b; g.value = v; g.style.setProperty('--p', (v - a) / (b - a || 1) * 100 + '%'); } } $(p + 'del').disabled = o.kind === 'door' && ops.filter(q => q.kind === 'door').length < 2; }
    for (const b of document.querySelectorAll('[data-add]')) b.disabled = ops.filter(q => q.kind === b.dataset.add).length >= full[b.dataset.add];
  }
  const changed = tag => { A.apart(pick); A.sync(); draw(); if (live) A.save(tag); else A.redo(true, 0, tag); };
  for (const b of document.querySelectorAll('[data-add]')) b.onclick = () => { const R = A.R, kind = b.dataset.add, F = frames({ poly: R.poly }), room = f => f.L - R.ops.reduce((s, o) => s + (o.wall === f.i ? o.width + 0.5 : 0), 0), f = F.slice().sort((p, q) => room(q) - room(p))[0]; R.ops.push({ kind, wall: f.i, t: 0.5, width: kind === 'door' ? 0.85 : A.room().type === 'bagno' ? 0.8 : 1.4 }); const n = R.ops.length; if (arrange(R, n - 1)) { A.hint('Non c’è una parete libera abbastanza lunga.'); A.say('Non c’è una parete libera abbastanza lunga.'); return; } pick = n - 1; if (live) sel = { t: 'o', i: pick }; changed(''); A.hint(`${title(pick)} aggiunta. Trascinala dove si trova davvero.`); };
  for (const p of ['o', 'x']) {
    $(p + 'door').addEventListener('click', e => { const b = e.target.closest('[data-dk]'); if (!b) return; const o = A.R.ops[pick]; tune(o, opening(A.room(), o).x, b.dataset.dk, b.dataset.v); changed(''); });
    $(p + 'del').onclick = () => { const name = title(pick); A.R.ops.splice(pick, 1); pick = -1; sel = null; changed(''); A.hint(`${name} tolta. Con Annulla torna al suo posto.`); };
    for (const [k, D] of Object.entries(DIMS)) {
    const n = $(p + k), g = $(p + k + '-r'), use = v => { const o = A.R.ops[pick], r = A.room(), [a, b] = D.lim(r, o); D.put(r, o, clamp(Math.round(v * 100) / 100, a, b)); for (const q of ['sill', 'height']) if (o[q] !== undefined) o[q] = Math.round(o[q] * 100) / 100; };
    if (g) { g.addEventListener('input', () => { use(+g.value); A.apart(pick); A.sync(); draw(); A.redo(false, 90, k); }); g.addEventListener('change', () => A.redo(true, 0, k)); }
    n.addEventListener('focus', () => n.select()); n.addEventListener('keydown', e => { if (e.key === 'Enter') n.blur(); });
    n.addEventListener('change', () => { let v = parseFloat(n.value.replace(',', '.')); if (v > 20 || k === 'hei' && v > 4.5) v /= 100; if (isFinite(v)) use(v); n.blur(); changed(k); });
    }
  }
  function draw() {
    fields(); postFields();
    const W = svg.parentElement.clientWidth || 320, b = bbox(A.R.poly), k = Math.min((W - 100) / b.w, 210 / b.d), H = b.d * k + 68; svg.style.height = H + 'px'; paint(svg, { ...frame(W, H, 34), k }, false);
    if (live) { const w = big.clientWidth || 600, h = big.clientHeight || 400; if (!drag || !view) view = frame(w, h, Math.min(72, w * 0.13, h * 0.17)); paint(big, view, true); context(); }
  }
  function context() {
    const F = frames(A.room()); if (sel && (sel.t === 'p' ? !(A.R.pil || [])[sel.i] : sel.t !== 'o' && sel.i >= F.length)) sel = null; $('wpil').hidden = !(sel && sel.t === 'p'); $('wopn').hidden = !(sel && sel.t === 'o'); $('wwall').hidden = !(sel && sel.t === 'w'); $('wdot').hidden = !(sel && sel.t === 'v'); $('wnone').hidden = !!sel;
    if (sel && sel.t === 'w') { if (document.activeElement !== $('wlen')) $('wlen').value = it(F[sel.i].L); $('wsplit').disabled = F[sel.i].L < 0.8 || F.length > 15; } if (sel && sel.t === 'v') { $('wang').textContent = `Angolo di ${Math.round(F[sel.i].a0 * 180 / Math.PI)}°`; $('wdel').disabled = F.length < 4; }
  }
  const set = (poly, P) => { if (!poly || !ok(poly)) return false; A.R.poly = poly; if (P) rehang(A.R, P); return true; };
  const done = tag => { A.apart(); A.sync(); draw(); A.save(tag); };
  const fail = () => A.hint('Così le pareti si toccherebbero o la stanza diventerebbe troppo grande.'), tip = () => A.hint('Trascina una parete o un angolo. Le misure si aggiornano da sole.');
  const wallTo = (base, P, i, t) => { const f = frames({ poly: base })[i], q = push(base, i, t); return q ? set(q, P.map(([k, x, z, w]) => w === i ? [k, x + f.s * t, z + f.c * t] : [k, x, z])) : false; };
  const spots = () => places(A.R).map(p => [...p, A.R.ops[p[0]].wall]);

  function grab(s) {
    s.addEventListener('pointerdown', e => {
      const g = e.target.closest('[data-o],[data-w],[data-v],[data-p]'); if (!g) { if (s === big) { sel = null; draw(); } else if (post >= 0) { post = -1; draw(); } return; } e.preventDefault(); const d = g.dataset; s.setPointerCapture(e.pointerId); tip2();
      drag = { s, id: e.pointerId, x: e.clientX, y: e.clientY, o: d.o === undefined ? -1 : +d.o, w: d.w === undefined ? -1 : +d.w, v: d.v === undefined ? -1 : +d.v, p: d.p === undefined ? -1 : +d.p, base: A.R.poly.map(p => [...p]), P: spots(), moved: false }; const tug = e.target.closest('[data-e]'); if (tug && drag.o >= 0) { const w = opening(A.room(), A.R.ops[drag.o]), dir = +tug.dataset.e; drag.e = { dir, fix: w.x - dir * w.w / 2 }; } if (drag.p >= 0) { drag.q = { ...A.R.pil[drag.p] }; post = drag.p; if (s === big) sel = { t: 'p', i: drag.p }; draw(); return; } post = -1; if (drag.w >= 0) sel = { t: 'w', i: drag.w }; else if (drag.v >= 0) sel = { t: 'v', i: drag.v }; else { pick = drag.o; if (s === big) sel = { t: 'o', i: pick }; } draw();
    });
    s.addEventListener('pointermove', e => {
      if (!drag || drag.s !== s || e.pointerId !== drag.id) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return; drag.moved = true; const v = V.get(s), b = s.getBoundingClientRect(), x = (e.clientX - b.left - v.cx) / v.k + v.bx, z = (e.clientY - b.top - v.cy) / v.k + v.bz, dx = (e.clientX - drag.x) / v.k, dz = (e.clientY - drag.y) / v.k;
      if (drag.p >= 0) { const q = A.R.pil[drag.p], t = { ...q, x: drag.q.x + dx, z: drag.q.z + dz }; if (!seat(A.R.poly, t, 0.12)) { const c = { ...A.R, pil: [t] }; hold(c); if (!c.pil) return; } Object.assign(q, t); draw(); A.hint(`${ptitle(drag.p)}: ${postSize(q)}.`); if (s === svg) A.redo(false, 160, 'p' + drag.p); }
      else if (drag.e) { const o = A.R.ops[drag.o], r = A.room(), f = frames(r)[o.wall], { dir, fix } = drag.e, lx = (x - f.x) * f.c - (z - f.z) * f.s; let most = f.L / 2 - 0.12 - dir * fix; A.R.ops.forEach((q, i) => { if (i === drag.o || q.wall !== o.wall) return; const p = opening(r, q), near = dir * p.x - p.w / 2 - 0.25 - dir * fix; if (dir * (p.x - fix) > 0) most = Math.min(most, near); }); const [a, b] = SIZE[o.kind], w = Math.max(a, Math.min(b, most, r5(dir * (lx - fix)))); if (w > most + 0.01) return; o.width = Math.round(w * 100) / 100; o.t = 0.5 + (fix + dir * o.width / 2) / f.L; A.sync(); draw(); A.hint(`${title(drag.o)}: larga ${it(o.width)} m.`); if (s === svg) A.redo(false, 160, 'o' + drag.o); }
      else if (drag.o >= 0) { const o = A.R.ops[drag.o]; if (!o) return; const r = A.room(), n = nearestWall(r, x, z, 0.9), c = frames(r)[o.wall]; if (!n) return; let f = n.f; const lz = Math.abs((x - c.x) * c.s + (z - c.z) * c.c), lx = (x - c.x) * c.c - (z - c.z) * c.s; if (f !== c && Math.hypot(Math.max(0, Math.abs(lx) - c.L / 2), lz) < n.d + 0.25) f = c; o.wall = f.i; o.t = clamp(0.5 + ((x - f.x) * f.c - (z - f.z) * f.s) / f.L, 0, 1); A.apart(drag.o); A.sync(); draw(); if (s === svg) A.redo(false, 160, 'o' + drag.o); }
      else if (drag.w >= 0) { const f = frames({ poly: drag.base })[drag.w], n = drag.base.length; let t = r5(dx * f.s + dz * f.c); for (const j of [(drag.w + n - 1) % n, (drag.w + 2) % n]) { const p = drag.base[j], q = (p[0] - f.x) * f.s + (p[1] - f.z) * f.c; if (Math.abs(q) > 0.05 && Math.abs(q - t) < 0.17) t = q; } if (Math.abs(t) < 0.02) set(drag.base, drag.P); else if (wallTo(drag.base, drag.P, drag.w, t)) tip(); else if (Math.abs(t) >= 0.2) fail(); draw(); }
      else { const i = drag.v, n = drag.base.length, p = drag.base[i], q = [r5(p[0] + dx), r5(p[1] + dz)]; for (const j of [(i + n - 1) % n, (i + 1) % n]) for (const a of [0, 1]) if (Math.abs(q[a] - drag.base[j][a]) < 0.13) q[a] = drag.base[j][a]; const P = drag.base.map((o, j) => j === i ? q : o); if (set(P)) tip(); else fail(); draw(); }
    });
    const end = e => { if (!drag || drag.s !== s) return; const D = drag; drag = null; if (!D.moved) { draw(); return; } if (D.p >= 0) { if (e.type === 'pointercancel') A.R.pil[D.p] = D.q; draw(); if (s === svg) A.redo(true, 0, 'p' + D.p); else A.save('p' + D.p); return; } if (e.type === 'pointercancel' && D.o < 0) { A.R.poly = D.base; rehang(A.R, D.P); } if (D.w >= 0) { const f = nearest(D); sel = f === null ? null : { t: 'w', i: f }; } if (s === svg) A.redo(true, 0, 'o' + D.o); else done(); };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
    s.addEventListener('keydown', e => {
      const g = e.target.closest('[data-o],[data-w],[data-v],[data-p]'); if (!g) return; const d = g.dataset, R = A.R, K = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], st = e.shiftKey ? 0.25 : 0.05;
      if (d.p !== undefined) { post = +d.p; if (s === big) sel = { t: 'p', i: post }; if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return $(s === big ? 'wpdel' : 'ppdel').onclick(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return draw(); } if (!K) return; e.preventDefault(); const q = R.pil[post], t = { ...q, x: q.x + K[0] * st, z: q.z + K[1] * st }; if (!seat(R.poly, t)) return; Object.assign(q, t); draw(); if (s === svg) A.redo(false, 200, 'kp' + post); else A.save('kp' + post); return; }
      if (d.o !== undefined) { pick = +d.o; if (s === big) sel = { t: 'o', i: pick }; if ((e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); if (!$('odel').disabled) $('odel').onclick(); return; } const o = R.ops[pick]; if (e.key === 'Enter' || e.key === ' ') { const n = R.poly.length, F = frames(A.room()); do o.wall = (o.wall + 1) % n; while (F[o.wall].L < 0.9); } else if (K) o.t = clamp(o.t + (K[0] - K[1]) * 0.05, 0, 1); else return; e.preventDefault(); A.apart(pick); A.sync(); draw(); if (s === svg) A.redo(false, 200, 'k' + d.o); else A.save('k' + d.o); return; }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = d.w !== undefined ? { t: 'w', i: +d.w } : { t: 'v', i: +d.v }; draw(); return; } if ((e.key === 'Delete' || e.key === 'Backspace') && d.v !== undefined) { e.preventDefault(); sel = { t: 'v', i: +d.v }; drop(); return; } if (!K) return; e.preventDefault();
      if (d.w !== undefined) { const i = +d.w, f = frames({ poly: R.poly })[i]; let t = (K[0] * f.s + K[1] * f.c); t = Math.abs(t) < 0.3 ? 0 : Math.sign(t) * st; sel = { t: 'w', i }; if (t && !wallTo(R.poly, spots(), i, t)) fail(); else tip(); done('kw' + i); } else { const i = +d.v; sel = { t: 'v', i }; if (!set(R.poly.map((p, j) => j === i ? [p[0] + K[0] * st, p[1] + K[1] * st] : p))) fail(); else tip(); done('kv' + i); }
    });
  }
  const tip2 = tip, nearest = D => { const f = frames({ poly: D.base })[D.w]; let best = null, m = 1e9; for (const q of frames({ poly: A.R.poly })) if (Math.cos(q.rot - f.rot) > 0.99) { const h = Math.abs((q.x - f.x) * f.c - (q.z - f.z) * f.s); if (h < m - 0.01) { m = h; best = q.i; } } return best; };
  function drop() { const R = A.R, P = spots(); if (R.poly.length < 4) return; if (!set(R.poly.filter((_, j) => j !== sel.i), P)) fail(); else tip(); sel = null; done(); }
  grab(svg); grab(big);
  $('wsplit').onclick = () => { const R = A.R, i = sel.i, n = R.poly.length, a = R.poly[i], b = R.poly[(i + 1) % n], P = spots(), q = R.poly.slice(); q.splice(i + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); R.poly = q; rehang(R, P); sel = { t: 'v', i: i + 1 }; done(); A.hint('Ora le due metà si muovono da sole: trascinane una per creare un gradino, o sposta il nuovo angolo.'); };
  $('wdel').onclick = drop;
  $('wlen').addEventListener('focus', () => $('wlen').select());
  $('wlen').addEventListener('change', () => { let v = parseFloat($('wlen').value.replace(',', '.')); if (v > 20) v /= 100; const R = A.R, i = sel && sel.i, n = R.poly.length; if (isFinite(v) && sel) { const F = frames({ poly: R.poly }), f = F[i], j = (i + 1) % n, g = F[j], D = v - f.L, dot = f.c * g.s - f.s * g.c; let good; if (Math.abs(dot) < 0.17) good = set(R.poly.map((p, q) => q === j ? [p[0] + f.c * D, p[1] - f.s * D] : p)); else { const t = D * dot; good = Math.abs(D) < 0.005 || wallTo(R.poly, spots(), j, t); } if (!good) fail(); else tip(); } $('wlen').blur(); done(); });
  $('wlen').addEventListener('keydown', e => { if (e.key === 'Enter') $('wlen').blur(); });
  $('wshapes').innerHTML = SHAPES.map(([n, f], i) => `<button data-i="${i}"><svg viewBox="-19 -15 38 30" aria-hidden="true"><polygon points="${f(30, 22).map(p => p.join()).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>${n}</button>`).join('');
  $('wshapes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const R = A.R, q = bbox(R.poly), P = spots(), cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; sel = null; set(SHAPES[+b.dataset.i][1](q.w, q.d).map(([x, z]) => [x + cx, z + cz]), P); tip(); done(); });
  $('wturn').onclick = () => { const R = A.R; R.poly = R.poly.map(([x, z]) => [-z, x]); for (const i of [...(R.pil || []), ...(R.cli || []), ...(R.mine ? R.mine.items : [])]) { const x = i.x; i.x = -i.z; i.z = x; i.rot -= Math.PI / 2; } done(); };
  $('wflip').onclick = () => { const R = A.R, P = spots().map(([k, x, z]) => [k, -x, z]); R.poly = R.poly.map(([x, z]) => [-x, z]).reverse(); rehang(R, P); for (const q of R.pil || []) { q.x = -q.x; q.rot = -q.rot; } for (const i of [...(R.cli || []), ...(R.mine ? R.mine.items : [])]) { i.x = -i.x; i.rot = -i.rot; for (const k of ['chaise', 'side', 'end', 'join']) if (i[k]) i[k] = -i[k]; } sel = null; done(); };
  let pw = 0; new ResizeObserver(() => { const w = svg.parentElement.clientWidth + ',' + big.clientWidth + ',' + big.clientHeight; if (w !== pw) { pw = w; draw(); } }).observe(svg.parentElement); new ResizeObserver(() => { if (live && !drag) draw(); }).observe(big);
  return { draw, open() { live = true; sel = null; view = null; tip(); }, close() { live = false; clean(A.R); }, sel: v => { sel = v; } };
}
