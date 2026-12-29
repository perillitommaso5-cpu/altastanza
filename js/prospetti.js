// I prospetti delle pareti: ogni parete vista di fronte in scala, con arredi, rivestimenti, aperture, punti degli impianti e quote.
import { frames, toLocal } from './geom.js';
import { opening } from './layout.js';
import { wallTop } from './tetto.js';
import { studio } from './ritratti.js';
import { dim, sizes } from './quotate.js';
import { it, wallName, schedule, finishes, finish } from './relazione.js';

/** testo su fondo chiaro, leggibile sopra i materiali; resta dentro x1 */
function tag(S, t, x, y, x1, s = 4.8) { const w = S.width(t, { s }) + 1.2; if (x1 !== undefined && x + w > x1) x -= x + w - x1; S.d.setFillColor('#ffffff'); S.d.roundedRect(x * S.k, (y - 1.75) * S.k, w * S.k, 2.4 * S.k, 0.5 * S.k, 0.5 * S.k, 'F'); S.text(t, x + 0.6, y, { s }); }
const INK = '#1c2122', DIM = '#666d6e', L0 = 17, R0 = 6, T0 = 9, B0 = 17;
/** gli arredi appoggiati a una parete, con il tratto che occupano */
export function against(room, items, k) { const f = frames(room)[k], out = []; for (const i of items) { if (i.kind === 'rug' || i.kind === 'mat' || i.kind === 'chaise') continue; const [x, z] = toLocal(f, i.x, i.z), a = i.rot - f.rot, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), hw = (i.w * c + i.d * s) / 2, hd = (i.w * s + i.d * c) / 2; if (z - hd > 0.38 || z < 0 || x + hw < -f.L / 2 + 0.02 || x - hw > f.L / 2 - 0.02 || x < -f.L / 2 || x > f.L / 2) continue; out.push({ i, a: Math.max(-f.L / 2, x - hw), b: Math.min(f.L / 2, x + hw), y0: i.up || 0, y1: (i.up || 0) + i.h }); } return out; }

/** disegna i prospetti delle stanze scelte; `all` serve a tenere gli stessi codici dell'abaco */
export async function draw(S, T, stage, all, rooms, o) {
  const { M, BASE, W } = T, X = studio(stage), usable = { w: W - 2 * M, h: BASE - 8 - 30 }; let m = null;
  try {
    for (const q of rooms) {
      await o.step(0.65, `Disegno le pareti: ${q.name.toLowerCase()}`); m = X.room(q); const F = frames(q.room), H = q.room.h, no = all.indexOf(q) + 1, rows = schedule(q, m, no), codeOf = i => (rows.find(r => r.kind !== 'tv' && r.items.includes(i)) || {}).code, fin = finishes(q, m), mm = s => 1000 / s / S.k, ks = F.map((f, k) => k).filter(k => F[k].L > 0.4);
      // impaginazione a righe: la scala piu' grande che tiene la stanza in due fogli
      const flow = s => { const u = mm(s), pages = [[]]; let x = 0, y = 0; const rh = H * u + T0 + B0; if (rh > usable.h) return null; for (const k of ks) { const w = Math.max(F[k].L * u, 40) + L0 + R0; if (w > usable.w + 0.5) return null; if (x + w > usable.w + 0.5) { x = 0; y += rh; if (y + rh > usable.h + 0.5) { pages.push([]); y = 0; } } pages[pages.length - 1].push({ k, x, y }); x += w; } return pages; };
      let sc = o.sc && flow(o.sc) ? o.sc : [20, 25, 50, 75, 100].find(s => { const p = flow(s); return p && p.length <= 2; }) || [50, 75, 100, 200].find(flow) || 200; const pages = flow(sc) || []; const u = mm(sc);
      for (const l of pages) {
        S.page('Prospetti, ' + q.name.toLowerCase()); S.text(o.title, M, 13.5, { s: 8, c: DIM }); S.text('Prospetti, ' + q.name.toLowerCase(), M, 24, { f: 'T', s: 21 }); o.scales[S.n] = sc; S.text('Quote in metri. I numeri scuri sono i codici dell’abaco, i punti colorati gli impianti con la loro altezza da terra.', W - M, 24, { s: 7.2, c: DIM, a: 'right' });
        for (const { k, x, y } of l) {
          const f = F[k], near = against(q.room, m.plan.items, k), src = X.front(m, k, Math.min(420, 2300 / f.L), new Set(near.map(e => e.i))), ox = M + x + L0, oy = 30 + y + T0 + H * u, A = (a, b) => [ox + (a + f.L / 2) * u, oy - b * u]; S.image(src, ox, oy - H * u, f.L * u, H * u);
          const t = wallTop(q.room, f); S.poly([A(-f.L / 2, 0), A(f.L / 2, 0), A(f.L / 2, t.b), ...(t.peak ? [A(t.peak.x, t.peak.y)] : []), A(-f.L / 2, t.a)], null, INK, 0.35); S.line(ox - 2, oy, ox + f.L * u + 2, oy, INK, 0.6);
          const wf = fin.find(z => /^Parete /.test(z.what) && z.what.replace(/^Parete /, '').split(', ').includes(wallName(k))) || fin.find(z => /^Pareti /.test(z.what) && z.what.replace(/^Pareti /, '').split(', ').includes(wallName(k))) || fin.find(z => z.what === 'Pareti'); S.text(`Parete ${wallName(k)}`, ox, oy - H * u - 3, { s: 9.4, b: 1 }); const wet = q.type === 'bagno' && m.face[k] === 'plain' && !/iastrell/.test(wf ? finish(wf.spec) : '') || m.face[k] === 'mezza'; if (wf) S.text((wf.text || finish(wf.spec)) + (wet ? ', piastrelle fino a 1,18 m' : ''), ox + 21, oy - H * u - 3, { s: 7, c: DIM, w: Math.max(18, f.L * u - 22), max: 1 });
          // aperture: catena sotto, altezze di lato
          const ops = q.room.ops.filter(e => e.wall === k).map(e => { const g = opening(q.room, e), z = sizes(e, g.w, q.room); return { a: g.x - g.w / 2, b: g.x + g.w / 2, ...z }; }).sort((a, b) => a.a - b.a), chain = (list, dy) => { let v = -f.L / 2; for (const e of list) { const a = Math.max(v, e.a); if (a - v > 0.03) dim(S, [A(v, 0)[0], oy + dy], [A(a, 0)[0], oy + dy], it(a - v), { s: 5.4 }); if (e.b - a > 0.03) dim(S, [A(a, 0)[0], oy + dy], [A(e.b, 0)[0], oy + dy], it(e.b - a), { s: 5.4 }); v = Math.max(v, e.b); } if (f.L / 2 - v > 0.03) dim(S, [A(v, 0)[0], oy + dy], [A(f.L / 2, 0)[0], oy + dy], it(f.L / 2 - v), { s: 5.4 }); };
          const floor = near.filter(e => e.y0 < 0.9 && e.b - e.a > 0.1).sort((p, r) => p.a - r.a).filter((e, n, z) => !z.slice(0, n).some(p => e.a < p.b - 0.04 && e.b <= p.b + 0.04)), merged = [...floor.map(e => ({ a: e.a, b: e.b })), ...ops.filter(e => e.y < 0.05)].sort((p, r) => p.a - r.a); let row = 3.6; if (merged.length) { chain(merged, row); row += 4.4; } if (ops.length && ops.some(e => e.y >= 0.05)) { chain(ops, row); row += 4.4; } dim(S, [ox, oy + row], [ox + f.L * u, oy + row], it(f.L), { s: 6.4, b: 1 });
          const main = ops.find(e => e.y > 0.02) || ops[0], cut = main ? [0, main.y, main.y + main.h, t.a].filter((v, n, z) => !n || v - z[n - 1] > 0.03) : [0, t.a]; if (cut.length > 2) for (let n = 1; n < cut.length; n++) dim(S, [ox - 4, A(0, cut[n - 1])[1]], [ox - 4, A(0, cut[n])[1]], it(cut[n] - cut[n - 1]), { s: 5.4 }); dim(S, [ox - (cut.length > 2 ? 9.4 : 4), oy], [ox - (cut.length > 2 ? 9.4 : 4), A(0, t.a)[1]], it(t.a), { s: 6.2, b: 1 });
          // codici degli arredi e altezza da terra di quelli appesi
          const pts = o.points(q).map(p => { const h = o.quota(p); if (h === null) return null; const [px, pz] = toLocal(f, p.x, p.z), da = Math.cos(p.r - f.rot); return pz > 0.3 || pz < -0.1 || Math.abs(px) > f.L / 2 || da < 0.9 ? null : { p, h, at: A(px, h) }; }).filter(Boolean);
          for (const e of near) { const c = codeOf(e.i); if (!c || (e.b - e.a) * u < 3) continue; const X0 = A((e.a + e.b) / 2, 0)[0]; let Y0 = A(0, (e.y0 + Math.min(e.y1, H)) / 2)[1]; for (const dy of [0, 4, -4, 7, -7]) if (!pts.some(p => Math.abs(p.at[0] - X0) < 4.4 && Math.abs(p.at[1] - Y0 - dy) < 3) && Y0 + dy < oy - 1.8) { Y0 += dy; break; } S.d.setFillColor(INK); S.d.roundedRect((X0 - 2.6) * S.k, (Y0 - 1.7) * S.k, 5.2 * S.k, 3.4 * S.k, 1.7 * S.k, 1.7 * S.k, 'F'); S.text(c.split('.')[1], X0, Y0 + 0.85, { s: 6.4, b: 1, c: '#ffffff', a: 'center' }); const h = Math.min(e.y1, H); if (h * u > 5 && (e.b - e.a) * u > 9) { const x0 = A(e.b, 0)[0] - 1.6; S.line(x0 - 1, A(0, h)[1], x0 + 1, A(0, h)[1], INK, 0.2); tag(S, it(h), x0 - 6.4, A(0, h)[1] + 2.4); } }
          for (const { p, h, at: [X0, Y0] } of pts) { S.dot(X0, Y0, 1.25, o.SIGN[p.t], '#ffffff', 0.2); S.text(o.LET[p.t], X0, Y0 + 0.62, { s: o.LET[p.t].length > 1 ? 3.2 : 4.4, b: 1, c: '#ffffff', a: 'center' }); const r = X0 + 7 > ox + f.L * u; tag(S, it(h), r ? X0 - 6 : X0 + 1.6, Y0 + 0.6, undefined, 4.5); }
        }
        T.scaleBar(S, W - M - 62, 187.4, sc);
      }
      X.free(m); m = null;
    }
  } finally { if (m) X.free(m); X.close(); }
}

