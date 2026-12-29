// La casa da fuori sui fogli: le viste del dossier, la planimetria del terreno in scala e le superfici.
import * as THREE from 'three';
import { Outside, edges, corners } from './esterni.js';
import { COSE, SUOLI, RECINTI } from './giardino.js';
import { faces } from './verde.js';
import { area, bbox, segDist } from './geom.js';

const PI = Math.PI, DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]], it = (n, d = 2) => (n + 1e-7).toFixed(d).replace('.', ','), V = (x, y, z) => new THREE.Vector3(x, y, z);
const size = i => i.w * i.d * (i.ro || i.k === 'laghetto' ? PI / 4 : 1);
/** superfici del terreno, in m²; `ground`: contorni del pianterreno */
export function sums(F, ground) { const lot = Math.abs(area(F.lot)), b = ground.reduce((s, r) => s + Math.abs(area(r)), 0), of = l => F.items.filter(i => l.includes(i.k)).reduce((s, i) => s + size(i), 0), hard = of(['terrazza', 'vialetto', 'passi', 'auto']), pool = of(['piscina', 'laghetto']), cov = b + of(['garage', 'tettoia', 'portico', 'casetta']); return { lot, b, cov, hard, pool, green: Math.max(0, lot - cov - hard - pool) }; }
/** distanza dei muri da ogni lato del terreno: { d, p: punto della casa, q: punto sul confine } */
export const gaps = (F, ground) => edges(F.lot).map(e => { let b = { d: 1e9 }; for (const p of ground.flat()) { const d = segDist(e.a, e.b, ...p); if (d < b.d - 1e-4) { const t = Math.max(0, Math.min(e.L, (p[0] - e.a[0]) * e.ux + (p[1] - e.a[1]) * e.uz)); b = { d, p, q: [e.a[0] + e.ux * t, e.a[1] + e.uz * t] }; } } return b; });

/** ritratti dell'esterno con il motore dello schermo; `grab` e `size` li da' lo studio fotografico */
export function sitter(stage, S, F, tools) {
  const m = Object.create(stage); Object.assign(m, { cam: new THREE.PerspectiveCamera(32, 1, 0.1, 400), walkCam: new THREE.PerspectiveCamera(62, 1, 0.05, 400), orbit: { target: V(0, 0, 0) }, night: false, dusk: false }); m.walkCam.rotation.order = 'YXZ'; const X = new Outside(m, {}); X.build(S, F); const f = faces(X.hs), h = X.hs.box, cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2, aim = (c, w, k) => { tools.size(w, k); c.aspect = w / k; c.updateProjectionMatrix(); };
  const mood = t => { m.night = t === 'notte'; m.dusk = t === 'tramonto'; X.time(); }, shot = (w, k, q) => { X.stale = true; X.draw(); return tools.grab(w, k, q || 0.9); };
  return {
    ground: X.hs.L.length ? X.hs.L[0].out : [], X, front: f.front, back: f.back,
    /** dall'alto, girando intorno: `turn` da 0 (giardino) */
    around(w, k, { turn = 0, time = 'giorno', up = 0.36 } = {}) { mood(time); X.view = 'tre'; const n = DIRS[f.back], s = DIRS[(f.back + 1) % 4], d = V(n[0] * 0.85 + s[0] * 0.55, 0, n[1] * 0.85 + s[1] * 0.55).applyAxisAngle(V(0, 1, 0), turn).setY(up).normalize(), t = X.mid.clone(), c = m.cam; aim(c, w, k); c.position.copy(t).add(d); c.lookAt(t); c.updateMatrixWorld(); const r = V(1, 0, 0).applyQuaternion(c.quaternion), u = V(0, 1, 0).applyQuaternion(c.quaternion), tan = Math.tan(c.fov * PI / 360); let D = 0; for (const p of X.points3()) { const q = p.sub(t); D = Math.max(D, q.dot(d) + Math.abs(q.dot(r)) / (tan * c.aspect * 0.97), q.dot(d) + Math.abs(q.dot(u)) / (tan * 0.9)); } c.position.copy(t).addScaledVector(d, D * 0.93); m.orbit.target.copy(t); return shot(w, k); },
    /** ad altezza d'occhio, dal lato `n` del terreno verso la casa */
    eye(w, k, side, { time = 'giorno', off = 0.3 } = {}) { mood(time); X.view = 'piedi'; const n = DIRS[side], b = bbox(F.lot), lim = n[0] ? (n[0] > 0 ? b.x1 - h.x1 : h.x0 - b.x0) : (n[1] > 0 ? b.z1 - h.z1 : h.z0 - b.z0), far = Math.max(2.4, Math.min(lim - 0.8, 13)), L = X.look; L.x = cx + n[0] * (h.w / 2 + far) + (n[1] ? h.w * off : 0); L.z = cz + n[1] * (h.d / 2 + far) + (n[0] ? h.d * off : 0); L.yaw = Math.atan2(L.x - cx, L.z - cz); L.pitch = 0.07; aim(m.walkCam, w, k); const hide = [...X.shown].filter(([i]) => !COSE[i.k].ar && Math.hypot(i.x - L.x, i.z - L.z) < 2.6 + i.w / 2).map(q => q[1].g); for (const g of hide) g.visible = false; const out = shot(w, k); for (const g of hide) g.visible = true; return out; },
    close() { X.dispose(); }
  };
}

const TONE = { terrazza: '#e6ddcd', vialetto: '#ddd5c6', passi: '#ddd5c6', auto: '#d5d1c9', aiuola: '#e4c9cf', orto: '#cdbd9c', piscina: '#bfe0e6', laghetto: '#bfe0e6' };
/** planimetria del terreno: `T` sono gli attrezzi del foglio (vedi tavole.js), torna scala e legenda */
export function sitePlan(S, F, ground, box, T) {
  const { plotter, fitScale, INK, DIM } = T, b = bbox(F.lot), sc = fitScale(S, b.w, b.d, box.w - 22, box.h - 22), D = plotter(S, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, box.x + box.w / 2, box.y + box.h / 2, sc), P = p => D.at(p), E = edges(F.lot), codes = new Map(), tag = [];
  S.poly(F.lot.map(P), '#eaf0e0'); const flat = i => COSE[i.k].ar, ov = i => ['pergola', 'gazebo', 'ombrellone', 'filo', 'portico', 'tettoia'].includes(i.k);
  for (const i of [...F.items].sort((p, q) => (flat(p) ? 0 : ov(p) ? 2 : 1) - (flat(q) ? 0 : ov(q) ? 2 : 1))) {
    const q = COSE[i.k]; if (!codes.has(i.k)) codes.set(i.k, { n: codes.size + 1, name: q.n, qty: 0, m2: 0, ar: q.ar }); const c = codes.get(i.k); c.qty++; c.m2 += size(i); const at = P([i.x, i.z]);
    if (q.pl) { if (q.g === 'verde') { S.dot(...at, Math.max(0.7, i.w / 2 * D.u), '#cfdfbd', '#6f8a58', 0.15); S.dot(...at, 0.35, '#6f8a58'); } else S.dot(...at, Math.max(0.6, i.w / 2 * D.u), q.li ? '#f3dca0' : '#ffffff', DIM, 0.12); }
    else if (i.ro || i.k === 'laghetto') { const e = Array.from({ length: 36 }, (_, k) => { const a = k * PI / 18, u = Math.cos(a) * i.w / 2, v = Math.sin(a) * i.d / 2, cs = Math.cos(i.r || 0), sn = Math.sin(i.r || 0); return P([i.x + u * cs + v * sn, i.z - u * sn + v * cs]); }); S.poly(e, TONE[i.k] || '#ffffff', DIM, 0.12); }
    else S.poly(corners(i).map(P), ov(i) ? null : TONE[i.k] || (q.g === 'verde' ? '#cfdfbd' : '#ffffff'), DIM, 0.12, ov(i) ? [1, 0.7] : null); tag.push([at, c.n, i]);
  }
  for (const r of ground) S.poly(r.map(P), '#cfc8bb', INK, 0.4); if (ground[0]) { const g = bbox(ground[0]), [x, y] = P([(g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2]); S.text('Casa', x, y, { s: 9, b: 1, a: 'center' }); }
  // confine, cancelli, misure dei lati
  for (const e of E) { S.line(...P(e.a), ...P(e.b), INK, 0.35, F.rec.t && !(F.rec.no || []).includes(e.i) ? null : [2, 1.2]); const m = P([(e.a[0] + e.b[0]) / 2 + e.nx * 5 / D.u, (e.a[1] + e.b[1]) / 2 + e.nz * 5 / D.u]), o = Math.atan2(-e.uz, e.ux) * 180 / PI, a = o > 90.5 ? o - 180 : o < -89.5 ? o + 180 : o; S.text(it(e.L), m[0] + (Math.abs(a) > 45 ? 1.1 : 0), m[1] + (Math.abs(a) > 45 ? 0 : 1.1), { s: 7.6, b: 1, a: 'center', angle: a }); for (const g of (F.gates || []).filter(q => q.e === e.i)) { const at = s => P([e.a[0] + e.ux * (g.x + s * g.w / 2), e.a[1] + e.uz * (g.x + s * g.w / 2)]); S.line(...at(-1), ...at(1), '#ffffff', 1.1); S.line(...at(-1), ...at(1), '#b5583a', 0.45); } }
  // distanze della casa dai confini
  for (const g of gaps(F, ground)) if (g.p && g.d > 0.3) { const a = P(g.p), c = P(g.q); S.line(...a, ...c, '#b5583a', 0.2); for (const q of [a, c]) S.dot(...q, 0.5, '#b5583a'); const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], w = S.width(it(g.d), { s: 7.2 }) + 1.6; S.box(m[0] - w / 2, m[1] - 1.9, w, 3.4, '#ffffff'); S.text(it(g.d), m[0], m[1] + 0.7, { s: 7.2, c: '#b5583a', a: 'center' }); }
  const seen = []; for (const [at, n, i] of tag) { if (COSE[i.k].ar && F.items.some(q => q !== i && !COSE[q.k].ar && Math.hypot(q.x - i.x, q.z - i.z) < 0.6)) at[1] += 3.6; if (seen.some(p => Math.hypot(p[0] - at[0], p[1] - at[1]) < 2.4 && p[2] === n)) continue; let y = at[1], k = 0; while (seen.some(p => Math.hypot(p[0] - at[0], p[1] - y) < 2.5) && k++ < 4) y += 2.6; seen.push([at[0], y, n]); S.dot(at[0], y, 1.5, '#ffffff', INK, 0.12); S.text(String(n), at[0], y + 0.85, { s: 5.8, a: 'center' }); }
  { const x = box.x + 7, y = box.y + 9, t = (F.nord || 0) * PI / 180, r = (u, v) => [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; S.dot(x, y, 5, null, INK, 0.2); S.poly([r(0, -4.4), r(1.6, 2.6), r(0, 1.2), r(-1.6, 2.6)], INK); S.text('N', ...r(0, -6.6).map((v, k) => v + (k ? 1 : 0)), { s: 7.6, b: 1, a: 'center' }); }
  return { sc, list: [...codes.values()] };
}
export const pavings = F => [...new Set(F.items.filter(i => COSE[i.k].su && i.su).map(i => (SUOLI.find(s => s[0] === i.su) || [])[1]).filter(Boolean))], fenceName = F => { const r = RECINTI.find(q => q[0] === (F.rec.t || '')); return F.rec.t ? `${r[1]}, alta ${it(F.rec.h || 1.4)} m` : 'Nessuna'; };
