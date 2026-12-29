// Le immagini del dossier: ogni stanza ritratta da piu' punti di vista, la casa intera e i singoli arredi.
import * as THREE from 'three';
import { frames, inside, edgeDist, bbox, area, windowsOf, toWorld } from './geom.js';
import { opening } from './layout.js';
import { sitter } from './terreno.js';
import { develop, closeRoom } from './luce.js';

const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), LOW = ['rug', 'mat', 'chaise'];
/** punti di vista ad altezza d'occhio: dal posto da cui si vedono piu' arredi e piu' profondita', senza mobili addosso */
export function eyes(m, aspect, fov, n = 3) {
  const { room, plan } = m, P = room.poly, b = bbox(P), half = Math.atan(Math.tan(fov * PI / 360) * aspect), F = frames(room), wins = windowsOf(room).concat(room.ops.filter(o => o.glass)).map(o => { const [x, z] = toWorld(F[o.wall], opening(room, o).x, 0); return { x, z, w: opening(room, o).w }; }), items = plan.items.filter(i => !LOW.includes(i.kind)), S = [], step = Math.max(0.2, Math.min(b.w, b.d) / 14), tight = area(P) < 9;
  for (let x = b.x0 + 0.24; x < b.x1; x += step) for (let z = b.z0 + 0.24; z < b.z1; z += step) {
    if (!inside(P, x, z) || edgeDist(P, x, z) < 0.22 || m.blocked(x, z)) continue;
    for (let j = 0; j < 24; j++) {
      const a = j * PI / 12, dx = Math.sin(a), dz = Math.cos(a); let s = 0, far = 0; while (far < 9 && inside(P, x + dx * (far + 0.25), z + dz * (far + 0.25))) far += 0.25; s += Math.min(far, 6) * 0.42;
      for (const i of items) { const u = i.x - x, v = i.z - z, d = Math.hypot(u, v), g = Math.abs(wrap(Math.atan2(u, v) - a)), r = Math.max(i.w, i.d) / 2, side = Math.atan2(r, d); if (g > half + side * 0.4) continue; const size = Math.sqrt(i.w * Math.max(i.h, 0.4)), face = 0.75 + 0.25 * (Math.sin(i.rot) * -u / (d || 1) + Math.cos(i.rot) * -v / (d || 1)), near = d - r; if (near < (i.h > 1.15 ? 1.15 : 0.45)) { s -= i.h > 1.15 ? 2.2 : 0.7; continue; } s += size * face * (g < half * 0.75 ? 1 : 0.5) * Math.min(1, near / 1.2); }
      for (const w of wins) { const u = w.x - x, v = w.z - z; if (Math.abs(wrap(Math.atan2(u, v) - a)) < half * 0.85) s += Math.min(1.2, w.w * 0.5); } S.push({ x, z, a, s });
    }
  }
  S.sort((p, q) => q.s - p.s); const out = []; for (const c of S) { if (out.length >= n) break; if (out.every(o => Math.abs(wrap(o.a - c.a)) > (tight ? 0.9 : 1.2) && Math.hypot(o.x - c.x, o.z - c.z) > (tight ? 0.3 : 1))) out.push(c); }
  if (!out.length) out.push({ x: m.heart[0], z: m.heart[1], a: 0, s: 0 }); return out;
}

/** studio fotografico: usa lo stesso motore dello schermo, che intanto resta fermo */
export function studio(stage) {
  const r = stage.r, ratio = r.getPixelRatio(), field = stage.studio.background; let cam = null;
  const grab = (w, h, q, png) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.domElement, 0, 0, w, h); return png ? c : c.toDataURL('image/jpeg', q); };
  const size = (w, h) => { r.setPixelRatio(1); r.setSize(w, h, false); }, aim = (c, w, h) => { c.clearViewOffset(); c.aspect = w / h; c.updateProjectionMatrix(); c.updateMatrixWorld(); };
  const mood = (m, t) => { m.dusk = t === 'tramonto'; m.setNight(t === 'notte'); };
  stage.posing = true;
  return {
    room: q => stage.twin(q), free: m => stage.untwin(m),
    /** dall'alto, con le pareti davanti tolte; turn gira intorno alla stanza */
    async model(m, w, h, { turn = 0, time = 'giorno', back = '#f1efea', q = 0.88 } = {}) { m.mode = 'orbit'; mood(m, time); m.scene.background.set(back); m.field = null; const { dir, target } = m.home(); dir.applyAxisAngle(V(0, 1, 0), turn); const c = m.cam; c.fov = 28; size(w, h); aim(c, w, h); c.position.copy(target).addScaledVector(dir.normalize(), m.distFor(dir, target, c) * 1.02); c.lookAt(target); c.updateMatrixWorld(); m.W = w; m.H = h; r.shadowMap.needsUpdate = true; m.draw(); if (!await develop(m, { n: 48, budget: 7000 })) m.draw(); return grab(w, h, q); },
    /** dentro la stanza, ad altezza d'occhio */
    async inside(m, e, w, h, { time = 'giorno', fov = 52, q = 0.88 } = {}) { m.mode = 'walk'; mood(m, time); m.scene.background.set('#d9d6cf'); m.field = '#d9d6cf'; const c = m.walkCam; c.fov = fov; size(w, h); c.position.set(e.x, 1.42, e.z); c.rotation.set(-0.11, e.a + PI, 0); aim(c, w, h); m.W = w; m.H = h; r.shadowMap.needsUpdate = true; m.draw(); if (!await develop(m, { n: 48, budget: 7000 })) m.draw(); return grab(w, h, q); },
    /** la casa intera come un plastico */
    house(list, w, h, { back = '#f1efea', time = 'giorno', turn = 0, q = 0.9 } = {}) {
      const m = Object.create(stage); Object.assign(m, { scene: new THREE.Scene(), orbit: {}, on: {}, cam: new THREE.PerspectiveCamera(26, 1, 0.05, 160), rooms: null, hull: null, hullG: null, night: time === 'notte', dusk: time === 'tramonto', mode: 'house', free4: null, W: w, H: h }); m.scene.background = new THREE.Color(back); m.setHouse(list); for (const q2 of m.rooms) { q2.dusk = m.dusk; q2.setNight(m.night); q2.stale = true; }
      const { dir, target } = m.home(); dir.applyAxisAngle(V(0, 1, 0), turn); const c = m.cam; size(w, h); aim(c, w, h); c.position.copy(target).addScaledVector(dir.normalize(), m.distFor(dir, target, c) * 1.03); c.lookAt(target); c.updateMatrixWorld(); m.drawHouse(); const out = grab(w, h, q); m.dropHouse(); return out;
    },
    /** una parete vista di fronte, in proiezione ortogonale: solo quello che le sta addosso. `px` pixel per metro */
    front(m, k, px, keep) {
      const f = frames(m.room)[k], hold = m.walls[k].parent, was = [], show = (o, v) => { was.push([o, o.visible]); o.visible = v; }; mood(m, 'giorno'); m.mode = 'walk'; for (const o of m.root.children) show(o, o === hold || !!o.userData.item && keep.has(o.userData.item)); show(m.walls[k], true); for (const g of m.groups) if (keep.has(g.userData.item)) g.traverse(o => { if (o.name === 'up' || o.name === 'side') show(o, true); }); show(m.sun, false); show(m.bulb, false); if (m.dome) show(m.dome, false);
      const w = Math.min(2400, Math.round(f.L * px)), h = Math.round(w * m.room.h / f.L), c = new THREE.OrthographicCamera(-f.L / 2, f.L / 2, m.room.h, 0, 0.01, 12), [x, z] = toWorld(f, 0, 8); c.position.set(x, 0, z); c.rotation.set(0, f.rot, 0); c.updateMatrixWorld(); m.scene.background.set('#ffffff'); const env = m.scene.environmentIntensity; m.scene.environmentIntensity = 0.95; size(w, h); r.toneMappingExposure = 1; r.render(m.scene, c); const out = grab(w, h, 0.9); m.scene.environmentIntensity = env; for (const [o, v] of was.reverse()) o.visible = v; return out;
    },
    /** la casa indipendente con il suo terreno */
    outside: (S, F) => sitter(stage, S, F, { grab, size }),
    /** un arredo da solo su fondo chiaro */
    piece(m, i, w, h) { cam ||= new THREE.PerspectiveCamera(24, w / h, 0.1, 60); const G = new THREE.Group(); G.add(m.piece(i)); stage.slot.clear(); stage.slot.add(G); G.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(G), c = b.getCenter(V()), z = b.getSize(V()); G.position.set(-c.x, -b.min.y + 0.001, -c.z); const dir = V(0.5, 0.42, 1).normalize(), R = Math.max(Math.hypot(z.x, z.z) * 0.52 / (w / h) * 1.25, z.y * 0.62) / Math.tan(PI / 15) * 1.06; stage.studio.background = new THREE.Color('#f4f2ee'); size(w, h); aim(cam, w, h); cam.position.set(0, z.y * 0.46, 0).addScaledVector(dir, R); cam.lookAt(0, z.y * 0.46, 0); r.toneMappingExposure = 0.98; r.shadowMap.needsUpdate = true; r.render(stage.studio, cam); const out = grab(w, h, 0.85); stage.slot.clear(); stage.studio.background = field; return out; },
    close() { closeRoom(stage); stage.studio.background = field; r.setPixelRatio(ratio); r.setSize(stage.W, stage.H, false); stage.posing = false; stage.setNight(stage.night); if (stage.rooms) for (const m of stage.rooms) m.stale = true; stage.shadows(); stage.draw(); }
  };
}
