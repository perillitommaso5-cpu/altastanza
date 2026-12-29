// Porte: altezza, lato dei cardini, verso e tipo di apertura. Le stesse regole valgono in pianta, in 3D, nelle tavole e nei file CAD.
// In un'apertura `o`: ht = altezza, hinge = 1 destra o -1 sinistra visti da dentro, out = si apre verso l'altro lato, slide = 1 a scomparsa, 2 esterna al muro.
export const THICK = 0.22; // muri esterni, se non si sceglie altro
export const wallT = P => P && P.te || THICK;
export const LIMT = { in: [0.06, 0.6], out: [0.1, 0.6] };
export const TOP = { door: 2.1, glass: 2.3 };
/** altezza netta di una porta, portafinestra o varco sotto un soffitto alto H in quel punto */
export const headOf = (o, H) => o.ht ? Math.max(1.6, Math.min(o.ht, H - (o.open ? 0 : 0.03))) : o.open ? H - 0.25 : o.glass ? Math.min(TOP.glass, H - 0.14) : Math.min(TOP.door, H - 0.12);
export const swings = o => o.kind === 'door' && !o.glass && !o.open;
/** lato dei cardini, o della corsa se e' scorrevole: x e' il centro lungo la parete */
export const side = (o, x) => o.hinge || (x > 0 ? 1 : -1);
/** la stessa porta vista dalla stanza accanto */
export function mirrored(o, x) { if (!swings(o)) return o; const q = { ...o, hinge: -side(o, x) }; if (o.out) delete q.out; else q.out = 1; return q; }
/** quanto spazio serve davanti alla porta, da questo lato */
export const sweep = (o, w) => !swings(o) || o.slide || o.out ? 0.62 : w + 0.12;
/** disegno in pianta, nel riferimento della parete (z verso l'interno), muro spesso t: segmenti [x0, z0, x1, z1, tipo] e arco {c, r, from, to}. tipo: a = anta, t = tratteggio */
export function leaf(o, x, w, t) {
  if (!swings(o)) return { lines: [], arc: null }; const s = side(o, x), h = x + s * w / 2, k = o.out ? -1 : 1, z = o.out ? -t : 0;
  if (o.slide === 1) { const m = -t / 2, e = 0.018; return { lines: [[h - s * w * 0.55, m - e, h + s * w * 0.45, m - e, 'a'], [h - s * w * 0.55, m + e, h + s * w * 0.45, m + e, 'a'], [h - s * w * 0.55, m - e, h - s * w * 0.55, m + e, 'a'], [h, m - e - 0.02, h + s * w, m - e - 0.02, 't'], [h, m + e + 0.02, h + s * w, m + e + 0.02, 't'], [h + s * w, m - e - 0.02, h + s * w, m + e + 0.02, 't']], arc: null }; }
  if (o.slide) { const a = z + k * 0.03, b = z + k * 0.07, p = h - s * w * 0.55, q = h + s * w * 0.45; return { lines: [[p, a, q, a, 'a'], [p, b, q, b, 'a'], [p, a, p, b, 'a'], [q, a, q, b, 'a'], [q, a, h + s * w, a, 't']], arc: null }; }
  return { lines: [[h, z, h, z + k * w, 'a']], arc: { c: [h, z], r: w, from: [h - s * w, z], to: [h, z + k * w], s, k } };
}
/** punti dell'arco, dal muro all'anta aperta */
export const bow = (A, n = 14) => Array.from({ length: n + 1 }, (_, j) => { const q = j / n * Math.PI / 2; return [A.c[0] - A.s * Math.cos(q) * A.r, A.c[1] + A.k * Math.sin(q) * A.r]; });
/** la porta come tracciato SVG, y verso l'interno della stanza, k punti per metro */
export function svgLeaf(o, x, w, t, k) { const L = leaf(o, x, w, t), n = v => (v * k).toFixed(1), l = L.lines.filter(q => q[4] === 'a').map(q => `M${n(q[0] - x)} ${n(q[1])}L${n(q[2] - x)} ${n(q[3])}`).join(''); return { solid: l + (L.arc ? 'M' + bow(L.arc).map(p => `${n(p[0] - x)} ${n(p[1])}`).join('L') : ''), fill: L.arc ? 'M' + [...bow(L.arc), L.arc.c].map(p => `${n(p[0] - x)} ${n(p[1])}`).join('L') + 'Z' : '', dash: L.lines.filter(q => q[4] === 't').map(q => `M${n(q[0] - x)} ${n(q[1])}L${n(q[2] - x)} ${n(q[3])}`).join('') }; }

export const KINDS = [['', 'Battente'], ['1', 'Scomparsa'], ['2', 'Scorrevole']];
/** comandi nel pannello di una porta; `both` se dall'altra parte c'e' un'altra stanza */
/** la corsa di una scorrevole non ci sta nel muro lungo L */
export const tight = (o, x, w, L) => !!o.slide && L / 2 - side(o, x) * x - w / 2 < w * 0.9;
export const controls = (o, both, short) => swings(o) ? `<div class="seg wide dkind" role="group" aria-label="Come si apre">${KINDS.map(([v, n]) => `<button data-dk="slide" data-v="${v}" aria-pressed="${String(o.slide || '') === v}">${n}</button>`).join('')}</div><div class="hacts"><button data-dk="hinge">${o.slide ? 'Scorre dall’altra parte' : 'Cardini dall’altro lato'}</button>${o.slide === 1 ? '' : `<button data-dk="out">${o.slide ? 'Sull’altro lato' : both ? 'Apri nell’altra stanza' : o.out ? 'Apri verso l’interno' : 'Apri verso l’esterno'}</button>`}</div>${short ? '<p class="note">Da questa parte il muro è più corto dell’anta: falla scorrere dall’altra, o sposta la porta.</p>' : ''}` : '';
/** un comando del pannello applicato alla porta */
export function tune(o, x, key, v) { if (key === 'slide') { if (v) { if (!o.slide) o.hinge = x > 0 ? -1 : 1; o.slide = +v; } else delete o.slide; } else if (key === 'hinge') o.hinge = -side(o, x); else if (key === 'out') { if (!o.hinge) o.hinge = side(o, x); if (o.out) delete o.out; else o.out = 1; } }
/** valori ammessi in un file salvato */
export function tidy(o) { const n = v => typeof v === 'number' && Number.isFinite(v); if ('ht' in o && !(n(o.ht) && o.ht >= 1.6 && o.ht <= 5)) delete o.ht; if ('hinge' in o && o.hinge !== 1 && o.hinge !== -1) delete o.hinge; if ('out' in o && o.out !== 1) delete o.out; if ('slide' in o && o.slide !== 1 && o.slide !== 2) delete o.slide; return o; }
