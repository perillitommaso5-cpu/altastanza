// Pianta letta da un CAD: il riconoscimento trova le stanze, qui pareti e aperture si appoggiano alle linee vere del disegno.
import { frames, toWorld, toLocal, valid } from './geom.js';

const NEAR = 0.07, r3 = v => Math.round(v * 1000) / 1000;
/** segmenti paralleli alla parete f, nelle sue coordinate: [{a, b, d, tilt}], d > 0 verso l'interno */
function along(f, segs, near) {
  const out = []; for (const s of segs) {
    const [a, d0] = toLocal(f, s[0], s[1]), [b, d1] = toLocal(f, s[2], s[3]), l = Math.abs(b - a); if (l < 0.04 || Math.abs(d1 - d0) > l * 0.03 + 0.001) continue; const d = (d0 + d1) / 2; if (d > near || d < -0.65) continue;
    const p = Math.max(-f.L / 2, Math.min(a, b)), q = Math.min(f.L / 2, Math.max(a, b)); if (q - p > 0.02) out.push({ p, q, d, s, l });
  } return out;
}
/** quanto della parete e' coperto da questi segmenti, senza contare due volte le linee doppie */
function cover(l) { let n = 0, e = -1e9; for (const s of [...l].sort((a, b) => a.p - b.p)) { n += Math.max(0, s.q - Math.max(e, s.p)); e = Math.max(e, s.q); } return n; }
/** gruppi di segmenti alla stessa distanza dalla parete */
function rows(l) { const G = []; for (const s of [...l].sort((a, b) => a.d - b.d)) { const g = G[G.length - 1]; if (g && s.d - g[0].d < 0.004) g.push(s); else G.push([s]); } return G.map(g => { const c = g.reduce((a, b) => b.l > a.l ? b : a); return { d: c.d, c: cover(g), s: c.s }; }); }
const meet = (p, u, q, v) => { const k = u[0] * v[1] - u[1] * v[0]; if (Math.abs(k) < 0.05) return null; const t = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / k; return [p[0] + u[0] * t, p[1] + u[1] * t]; };

/** corregge `F` (stanze e aperture in metri) sui segmenti [x0, z0, x1, z1] del disegno. Aggiunge F.exact = { ok, all } */
export function exact(F, segs) {
  let ok = 0, all = 0; const thick = [], was = F.ops.map(o => { const f = frames(F.rooms[o.room])[o.wall]; return { at: toWorld(f, (o.t - 0.5) * f.L, 0), rot: f.rot }; });
  for (const r of F.rooms) {
    const W = frames(r).map(f => {
      const R = rows(along(f, segs, NEAR)); let best = null, S = 0; for (const g of R) { if (g.d < -NEAR || g.c < Math.min(0.5, f.L * 0.22)) continue; const s = Math.min(1, g.c / f.L) - Math.abs(g.d + 0.015) * 6; if (s > S || !best) { S = s; best = g; } } all++; if (!best) return { p: toWorld(f, 0, 0), u: [f.c, -f.s], f };
      ok++; const s = best.s, L = Math.hypot(s[2] - s[0], s[3] - s[1]); let u = [(s[2] - s[0]) / L, (s[3] - s[1]) / L]; if (u[0] * f.c - u[1] * f.s < 0) u = [-u[0], -u[1]]; for (const k of [0, 1]) if (Math.abs(u[k]) < 0.004) { u = k ? [Math.sign(u[0]), 0] : [0, Math.sign(u[1])]; break; }
      if (r.use !== 'balcone') { const out = R.filter(g => g.d < best.d - 0.14 && g.c > f.L * 0.4); if (out.length) thick.push({ t: best.d - out[0].d, r, f }); } return { p: [s[0], s[1]], u, f };
    });
    const p = W.map((w, i) => { const v = W[(i + W.length - 1) % W.length], m = meet(v.p, v.u, w.p, w.u), o = r.poly[i]; return m && Math.hypot(m[0] - o[0], m[1] - o[1]) < 0.25 ? m : o; }); if (valid(p)) r.poly = p; else ok -= W.length;
  }
  // origine su una faccia: le misure al centimetro del disegno restano tali
  const lead = u => { const c = {}; for (const r of F.rooms) for (const f of frames(r)) if (Math.abs(u ? f.s : f.c) < 0.01) { const v = u ? f.z : f.x, k = Math.round((v - Math.floor(v * 100) / 100) * 1000) % 10; c[k] = (c[k] || 0) + f.L; } const k = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return k ? +k[0] / 1000 : 0; };
  const nearestFrac = u => { const k = lead(u); for (const r of F.rooms) for (const f of frames(r)) if (Math.abs(u ? f.s : f.c) < 0.01) { const v = u ? f.z : f.x, e = v - Math.floor(v * 100) / 100; if (Math.abs(e - k) < 0.0008) return e; } return 0; };
  const dx = nearestFrac(0), dz = nearestFrac(1); for (const r of F.rooms) r.poly = r.poly.map(([x, z]) => [r3(x - dx), r3(z - dz)]); if (F.img) { F.img.x -= dx; F.img.z -= dz; }
  const S = segs.map(s => [s[0] - dx, s[1] - dz, s[2] - dx, s[3] - dz]);
  // aperture: gli stipiti sono le fini dei muri o i tratti che li attraversano
  F.ops.forEach((o, n) => {
    const m = was[n], x = m.at[0] - dx, z = m.at[1] - dz; let f = null, D = 0.4; for (const g of frames(F.rooms[o.room])) { if (Math.cos(g.rot - m.rot) < 0.95) continue; const [lx, lz] = toLocal(g, x, z), d = Math.hypot(Math.max(0, Math.abs(lx) - g.L / 2), lz); if (d < D) { D = d; f = g; } } if (!f) return; o.wall = f.i; const [c] = toLocal(f, x, z), C = [];
    for (const s of S) { const [a, d0] = toLocal(f, s[0], s[1]), [b, d1] = toLocal(f, s[2], s[3]); if (Math.max(Math.abs(a - c), Math.abs(b - c)) > 12) continue; if (Math.abs(d0) < 0.006 && Math.abs(d1) < 0.006 && Math.abs(b - a) > 0.05) C.push(a, b); else if (Math.abs(b - a) < 0.004 && Math.min(d0, d1) < -0.05 && Math.max(d0, d1) > -0.03 && Math.min(d0, d1) > -0.65 && Math.max(d0, d1) < 0.03) C.push(a); }
    const edge = e => { const at = c + e * (o.width / 2 + 0.015); let b = null, D = 0.12; for (const v of C) if (Math.abs(v - at) < D) { D = Math.abs(v - at); b = v; } return b; }, a = edge(-1), b = edge(1), w = b - a; if (a !== null && b !== null && w > 0.35) { o.width = Math.round(w * 100) / 100; o.t = 0.5 + (a + b) / 2 / f.L; o.cad = 1; } else o.t = 0.5 + c / f.L;
  });
  const T = thick.filter(({ t, r, f }) => { const [x, z] = toWorld(f, 0, -t - 0.2); return t < 0.62 && !F.rooms.some(q => q !== r && q.poly && frames(q).some(g => Math.abs(toLocal(g, x, z)[0]) < g.L / 2 && Math.abs(toLocal(g, x, z)[1]) < 0.35 && Math.cos(g.rot - f.rot) < -0.9)); }).map(q => q.t).sort((a, b) => a - b); if (T.length) F.te = Math.round(T[T.length >> 1] * 100) / 100;
  for (const o of F.ops) delete o.cad; F.exact = { ok: Math.max(0, ok), all }; return F;
}
