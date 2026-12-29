// Luce vera a vista ferma. Quando chi guarda si ferma, la stanza si ridisegna molte volte: ogni volta il sole, il cielo delle finestre,
// le lampade e i loro rimbalzi partono da un punto un po' diverso, con ombre vere. La media di tutti i passaggi da' ombre morbide,
// contatti a terra, colore che passa da una superficie all'altra e bordi puliti. Appena ci si muove torna la vista veloce.
import * as THREE from 'three';
import { frames, toLocal } from './geom.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), N = 3, PASSES = 96, PI = Math.PI;
// nella vista ferma (riconoscibile dalle N luci con ombra) il riflesso dell'ambiente resta, la sua luce diffusa quasi no: ci pensano i rimbalzi, che conoscono gli ostacoli
{ const C = THREE.ShaderChunk, on = `#if NUM_SPOT_LIGHT_SHADOWS == ${N}`;
  C.lights_fragment_maps = C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', `${on}\niblIrradiance += 0.05 * getIBLIrradiance( geometryNormal );\n#else\niblIrradiance += getIBLIrradiance( geometryNormal );\n#endif`);
  C.lights_pars_begin = C.lights_pars_begin.replace(/max\( pow\( lightDistance, decayExponent \), 0\.01 \)/, `max( pow( lightDistance, decayExponent ), ATT_MIN )`).replace(/^/, `${on}\n#define ATT_MIN 0.7\n#else\n#define ATT_MIN 0.01\n#endif\n`);
  // un punto senza verso darebbe un valore impossibile, che nelle medie si allarga a tutta l'immagine
  C.beginnormal_vertex = C.beginnormal_vertex.replace('vec3 objectNormal = vec3( normal );', 'vec3 objectNormal = dot( normal, normal ) < 1e-6 ? vec3( 0.0, 1.0, 0.0 ) : vec3( normal );');
  C.opaque_fragment = 'if ( any( isnan( outgoingLight ) ) || any( isinf( outgoingLight ) ) ) outgoingLight = vec3( 0.0 );\n' + C.opaque_fragment; }

/** numeri che riempiono lo spazio in modo regolare: meno grana a parita' di passaggi */
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
/** aspetta che i materiali siano pronti. Quelli buttati via nel frattempo non contano: `compileAsync` di three qui si fermerebbe con un errore */
const ready = (r, set) => new Promise(done => { const left = new Set(set), look = () => { for (const m of left) { const p = r.properties.get(m).currentProgram; if (!p || p.isReady()) left.delete(m); } if (left.size) setTimeout(look, 10); else done(); }; setTimeout(look, 10); });
/** colore medio di un materiale, immagine compresa */
const means = new WeakMap(); let dot = null;
function tint(m) {
  if (Array.isArray(m)) m = m[0]; const c = m && m.color ? m.color.clone() : new THREE.Color('#999'), t = m && m.map; if (!t || !t.image) return c;
  if (!means.has(t)) { let k = new THREE.Color(0.5, 0.5, 0.5); try { dot ||= Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d', { willReadFrequently: true }); dot.drawImage(t.image, 0, 0, 4, 4); const d = dot.getImageData(0, 0, 4, 4).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } k = new THREE.Color().setRGB(r / 4080, g / 4080, b / 4080, THREE.SRGBColorSpace); } catch (e) { /* immagine non leggibile */ } means.set(t, k); }
  return c.multiply(means.get(t));
}
/** direzione che esce da una superficie, piu' spesso di fronte che di lato */
function spray(n, a, b) { const r = Math.sqrt(a), p = 2 * PI * b, t = Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), u = V(0, 0, 0).crossVectors(t, n).normalize(), v = V(0, 0, 0).crossVectors(n, u); return u.multiplyScalar(r * Math.cos(p)).addScaledVector(v, r * Math.sin(p)).addScaledVector(n, Math.sqrt(1 - a)).normalize(); }

const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class Fine {
  constructor(stage) { this.s = stage; this.n = 0; this.ok = true; this.want = localStorage.getItem('arredo-luce-vera') !== '0'; this.phase = 0; this.gaps = []; this.stale = true; }
  /** ha senso qui? Non mentre qualcuno si muove nella stanza, si modifica, o fuori sul balcone */
  can() { const s = this.s; return this.ok && this.want && s.room && !s.rooms && !s.cut && (s.mode === 'walk' || s.mode === 'orbit') && !s.drag && !s.anims.length && !s.camAnim && !s.posing && !(s.life.on && !s.life.calm) && s.room.use !== 'balcone' && !s.led; }
  rig() {
    if (this.spots) return; const r = this.s.r; this.spots = Array.from({ length: N }, (_, i) => { const l = new THREE.SpotLight('#fff', 1, 0, PI / 2, 1, 2); l.castShadow = true; l.shadow.focus = 0.87; l.shadow.mapSize.setScalar(i ? 512 : 1024); l.shadow.radius = 3; l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.03; l.shadow.camera.far = 30; l.shadow.autoUpdate = false; return l; });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.flat = new THREE.Scene(); this.flat.add(this.quad);
    const U = () => ({ a: { value: null }, b: { value: null }, k: { value: 0 }, e: { value: 1 }, g: { value: new THREE.Color() } }), M = (frag, tone) => new THREE.ShaderMaterial({ uniforms: U(), vertexShader: QUAD, fragmentShader: 'varying vec2 vUv; uniform sampler2D a, b; uniform float k, e; uniform vec3 g;\n' + frag, depthTest: false, depthWrite: false, toneMapped: tone });
    this.sum = M('void main(){ gl_FragColor = mix(texture2D(a, vUv), min(texture2D(b, vUv), vec4(24.0)), k); }', false);
    this.show = M('float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nvoid main(){ vec4 p = texture2D(a, vUv), q = texture2D(b, vUv); float o = clamp(mix(p.a, q.a, k), 0.0, 1.0); gl_FragColor = vec4(mix(p.rgb, q.rgb * e, k) / max(o, 0.001), 1.0);\n#include <tonemapping_fragment>\ngl_FragColor.rgb = mix(g, gl_FragColor.rgb, o);\n#include <colorspace_fragment>\ngl_FragColor.rgb += (h(gl_FragCoord.xy) - 0.5) / 255.0; }', true);
    this.pm = new THREE.PMREMGenerator(r);
  }
  size() {
    const r = this.s.r, z = r.getDrawingBufferSize(new THREE.Vector2()); if (this.w === z.x && this.h === z.y) return; this.drop(); this.w = z.x; this.h = z.y; const T = (depth, samples = 0) => new THREE.WebGLRenderTarget(z.x, z.y, { type: THREE.HalfFloatType, depthBuffer: depth, stencilBuffer: depth, samples });
    this.one = T(true); this.fast = T(true, z.x * z.y < 3.2e6 ? 4 : 0); this.acc = [T(false), T(false)]; this.tiny = new THREE.WebGLRenderTarget(32, 32, { type: THREE.FloatType, depthBuffer: false });
  }
  drop() { for (const t of [this.one, this.fast, this.tiny, ...(this.acc || [])]) if (t) t.dispose(); this.w = 0; }
  pass(m, to, a, b, k = 0, e = 1) { const u = m.uniforms; u.a.value = a; u.b.value = b; u.k.value = k; u.e.value = e; this.quad.material = m; this.s.r.setRenderTarget(to); this.s.r.render(this.flat, this.cam); }
  /** luminosita' media, come la sente l'occhio */
  level(t) { this.pass(this.sum, this.tiny, t, t, 1); const d = new Float32Array(4096); this.s.r.readRenderTargetPixels(this.tiny, 0, 0, 32, 32, d); let s = 0, n = 0; for (let i = 0; i < 4096; i += 4) { const l = 0.21 * d[i] + 0.72 * d[i + 1] + 0.07 * d[i + 2]; if (l < 0.012) continue; s += Math.log(Math.min(l, 1.6) + 0.02); n++; } return n ? Math.exp(s / n) : 1; }

  /** la stanza vista come scatole colorate: basta per sapere dove arriva la luce e di che colore torna indietro */
  survey() {
    const s = this.s, { room } = s, F = frames(room), white = new THREE.Color(0.78, 0.76, 0.72); s.scene.updateMatrixWorld(true);
    this.walls = F.map((f, k) => { const m = s.walls[k] && s.walls[k].children.find(o => o.isMesh && Array.isArray(o.material)); return { f, c: m ? tint(m.material) : white, holes: (s.walls[k] && s.walls[k].userData.holes || []).filter(h => h.y0 > 0 || h.way || h.open) }; });
    this.ground = tint(s.floor.material); this.top = white; this.H = room.h;
    this.boxes = s.groups.filter(g => g.userData.item && g.layers.isEnabled(0) && !['ceiling', 'rug', 'mat', 'lamp', 'plant'].includes(g.userData.item.kind)).map(g => { const i = g.userData.item, c = new THREE.Color(0, 0, 0); let W = 0; g.children[0].traverse(o => { if (!o.isMesh || !o.geometry) return; o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); const w = o.geometry.boundingSphere.radius ** 2; c.add(tint(o.material).multiplyScalar(w)); W += w; }); return { x: g.position.x, z: g.position.z, r: i.rot, w: i.w / 2, d: i.d / 2, y0: i.up || 0, y1: (i.up || 0) + i.h * 0.8, c: W ? c.multiplyScalar(1 / W) : white }; });
    this.rug = s.groups.filter(g => g.userData.item && g.layers.isEnabled(0) && g.userData.item.kind === 'rug').map(g => { const i = g.userData.item; let c = this.ground; g.children[0].traverse(o => { if (o.isMesh && o.material.map) c = tint(o.material); }); return { x: g.position.x, z: g.position.z, r: i.rot, w: i.w / 2, d: i.d / 2, c }; });
    this.panes = s.skyMeshes.filter(m => m.geometry.parameters).map(m => { const q = m.geometry.parameters, p = m.getWorldPosition(V(0, 0, 0)), n = m.getWorldDirection(V(0, 0, 0)); return { m, w: q.width, h: q.height, p, n, u: V(n.z, 0, -n.x), a: q.width * q.height }; }); this.area = this.panes.reduce((t, p) => t + p.a, 0);
  }
  /** dove finisce un raggio: punto, verso della superficie, colore. null se esce da una finestra */
  hit(o, d) {
    let T = 1e9, n = null, c = null; const take = (t, k, q) => { if (t > 0.02 && t < T) { T = t; n = k; c = q; } };
    if (d.y < 0) take(-o.y / d.y, V(0, 1, 0), this.ground); if (d.y > 0 && this.s.mode === 'walk') take((this.H - o.y) / d.y, V(0, -1, 0), this.top);
    for (const w of this.walls) { const k = V(w.f.s, 0, w.f.c), q = d.dot(k); if (q > -1e-4) continue; const t = -((o.x - w.f.x) * k.x + (o.z - w.f.z) * k.z) / q; if (t <= 0.02 || t >= T) continue; const x = toLocal(w.f, o.x + d.x * t, o.z + d.z * t)[0], y = o.y + d.y * t; if (Math.abs(x) > w.f.L / 2 + 0.01) continue; take(t, k, w.holes.some(h => Math.abs(x - h.x) < h.w / 2 && y > h.y0 && y < h.y1) ? null : w.c); }
    for (const b of this.boxes) { const C = Math.cos(b.r), S = Math.sin(b.r), dx = o.x - b.x, dz = o.z - b.z, O = [dx * C - dz * S, o.y, dx * S + dz * C], D = [d.x * C - d.z * S, d.y, d.x * S + d.z * C], lo = [-b.w, b.y0, -b.d], hi = [b.w, b.y1, b.d]; let a = -1e9, z = 1e9, ax = 0; for (let k = 0; k < 3; k++) { if (Math.abs(D[k]) < 1e-6) { if (O[k] < lo[k] || O[k] > hi[k]) a = 1e9; continue; } let p = (lo[k] - O[k]) / D[k], q = (hi[k] - O[k]) / D[k]; if (p > q) [p, q] = [q, p]; if (p > a) { a = p; ax = k; } z = Math.min(z, q); } if (a < z && a > 0.02 && a < T) { const l = [0, 0, 0]; l[ax] = -Math.sign(D[ax]); take(a, V(l[0] * C + l[2] * S, l[1], -l[0] * S + l[2] * C), b.c); } }
    if (!c) return null; const p = o.clone().addScaledVector(d, T); if (n.y > 0.9 && p.y < 0.01) for (const b of this.rug) { const C = Math.cos(b.r), S = Math.sin(b.r), dx = p.x - b.x, dz = p.z - b.z; if (Math.abs(dx * C - dz * S) < b.w && Math.abs(dx * S + dz * C) < b.d) c = b.c; } return { p, n, c };
  }
  /** segue una luce per tre rimbalzi: ogni punto toccato diventa a sua volta una piccola luce */
  chain(out, h, I, i, k) { for (let b = 0; h && b < 3; b++) { I = I.clone().multiply(h.c).multiplyScalar(0.92); out.push({ p: h.p.clone().addScaledVector(h.n, 0.12), n: h.n, I }); h = this.hit(h.p.clone().addScaledVector(h.n, 0.01), spray(h.n, halton(i, [11, 17, 23][b] + k), halton(i, [13, 19, 29][b]))); } }

  begin() {
    const s = this.s, { r } = s; this.rig(); this.size(); this.n = 0; this.seed = 1;
    if (this.stale) { this.stale = false; this.probe(); }
    this.shoot(this.fast, this.eye()); this.base = this.level(this.fast.texture); r.setRenderTarget(null);
  }
  /** la stanza stessa, come la riflettono i materiali lucidi */
  probe() { const s = this.s, { r } = s; this.survey(); if (this.env) this.env.dispose(); this.fresh = true; const seen = s.walls.map(w => w.visible), cc = this.cube || (this.cube = new THREE.CubeCamera(0.08, 40, new THREE.WebGLCubeRenderTarget(matchMedia('(pointer: fine)').matches ? 512 : 256, { type: THREE.HalfFloatType }))); s.walls.forEach(w => { w.visible = true; }); cc.position.set(s.heart[0], 1.35, s.heart[1]); cc.update(r, s.scene); this.env = this.pm.fromCubemap(cc.renderTarget.texture); s.walls.forEach((w, i) => { w.visible = seen[i]; }); r.setRenderTarget(null); }
  /** i materiali si preparano in due tempi e fuori dal disegno, cosi' la pagina non si blocca; true quando e' tutto pronto */
  ready() {
    if (this.stale) { this.stale = false; this.phase = 0; this.turn = (this.turn || 0) + 1; } if (this.phase === 4) return true; if (this.phase % 2) return false; // 1 e 3: si aspetta
    const { s } = this, { r } = s, t = this.turn; this.rig(); this.size(); if (this.phase === 2) this.probe(); const undo = this.phase ? this.dress() : () => {}, p = ++this.phase; let w; r.setRenderTarget(this.one); try { w = ready(r, r.compile(s.scene, this.eye())); } finally { r.setRenderTarget(null); undo(); } const on = () => { if (t === this.turn && this.phase === p) this.phase = p + 1; }; w.then(on, on); return false;
  }
  /** pochi passaggi di prova, per dare alle luci la forza che tiene la luminosita' della vista veloce */
  tune() { this.gain = 1; this.fresh = 0; for (let k = 0; k < 6; k++) this.once(); this.weigh(); }
  weigh() { this.gain = Math.max(0.2, Math.min(6, this.base / this.level(this.acc[0].texture))); this.n = 0; this.seed = 1; }
  eye() { return this.s.mode === 'walk' ? this.s.walkCam : this.s.cam; }
  /** lo sfondo resta fuori dal conto della luce: si rimette alla fine, del suo colore esatto */
  shoot(to, c) { const { r, scene } = this.s, bg = scene.background, k = r.getClearAlpha(); if (bg && bg.isColor) { this.show.uniforms.g.value.copy(bg); scene.background = null; r.setClearAlpha(0); } r.setRenderTarget(to); r.render(scene, c); scene.background = bg; r.setClearAlpha(k); }
  /** prepara la scena per un passaggio; rende la funzione che rimette tutto com'era */
  dress() {
    const s = this.s, back = [], set = (o, k, v) => { if (!o) return; const w = o[k]; back.push(() => { o[k] = w; }); o[k] = v; };
    for (const l of [...s.skies, s.fill, s.bounce, ...s.points]) set(l, 'visible', false); set(s.scene, 'environment', this.env.texture); set(s.scene, 'environmentIntensity', 1); set(s.sun.shadow, 'radius', 1.5); set(s.bulb.shadow, 'radius', 2);
    s.root.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m === s.edgeMat || m.map && m.isMeshBasicMaterial && o.renderOrder === 2) set(o, 'visible', false); else if (m.name === 'glow') set(o, 'castShadow', false); });
    if (s.mode === 'walk') for (const w of s.walls) for (const o of w.children) if (Array.isArray(o.material)) set(o.material[1], 'visible', false); // le teste dei muri, da dentro, sono solo un filo chiaro negli spigoli
    for (const l of this.spots) { s.scene.add(l, l.target); } back.push(() => { for (const l of this.spots) s.scene.remove(l, l.target); }); return () => { while (back.length) back.pop()(); };
  }
  aim(l, p, n, I) { l.position.copy(p); l.target.position.copy(p).add(n); l.target.updateMatrixWorld(); const m = Math.max(I.r, I.g, I.b, 1e-6); l.color.setRGB(I.r / m, I.g / m, I.b / m); l.intensity = m * this.gain; l.shadow.needsUpdate = true; }
  /** un passaggio */
  once() {
    const s = this.s, { r } = s, i = this.seed++, h = b => halton(i, b), day = s.sun.visible, ways = []; this.n++; const sunAt = s.sun.position.clone(), bulb = { p: s.bulb.position.clone(), I: s.bulb.intensity, c: s.bulb.color.clone() }; let first = null;
    // il cielo, da un punto a caso delle finestre
    if (this.panes.length) { let k = h(2) * this.area, w = this.panes[0]; for (const p of this.panes) { w = p; if ((k -= p.a) < 0) break; } const p = w.p.clone().addScaledVector(w.u, (h(3) - 0.5) * w.w * 0.94).addScaledVector(w.n, 0.2); p.y += (h(5) - 0.5) * w.h * 0.94; const K = s.skies[0], L = K.color.clone().lerp(WHITE, 0.6).multiplyScalar(K.intensity * 1.9 * this.area); first = { p, n: w.n, I: L }; this.chain(ways, this.hit(p, spray(w.n, h(7), h(11))), L, i, 0);
      if (day) { const D = s.sun.target.position.clone().sub(sunAt).normalize(), c = D.dot(w.n); if (c > 0.05) this.chain(ways, this.hit(p, D), s.sun.color.clone().lerp(WHITE, 0.2).multiplyScalar(s.sun.intensity * SUN * c * this.area * 0.8 / PI), i, 1); } }
    // nella stanza vista da fuori il soffitto non c'e': da li' entra un chiarore neutro, una volta si' e una no
    if (s.mode === 'orbit') { const f = s.walls.length ? this.walls : [], xs = f.map(w => w.f.x), zs = f.map(w => w.f.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), top = i % 2; if (first) first.I.multiplyScalar(top ? 0 : 2); if (top && f.length) { const K = (x1 - x0) * (z1 - z0), p = V(x0 + (x1 - x0) * h(19), this.H + 1.4, z0 + (z1 - z0) * h(23)); first = { p, n: V(0, -1, 0), I: new THREE.Color(1, 0.98, 0.95).multiplyScalar(2 * K * (day ? 2.6 : 0.2)) }; } }
    // le lampade, una per volta in proporzione a quanto illuminano
    const L = [...(bulb.I > 0 ? [{ p: bulb.p, I: bulb.I, c: bulb.c.clone().lerp(WHITE, 0.22) }] : []), ...s.points.filter(l => l.intensity > 0).map(l => ({ p: l.position, I: l.intensity, c: l.color.clone().lerp(WHITE, 0.22) }))], tot = L.reduce((a, l) => a + l.I, 0);
    if (tot && s.bulb.visible) { let k = h(31) * tot, q = L[0]; for (const l of L) { q = l; if ((k -= l.I) < 0) break; } const a = h(3) * 2 * PI, e = 0.16 * Math.sqrt(h(5)); s.bulb.position.set(q.p.x + Math.cos(a) * e, q.p.y - 0.05 * h(7), q.p.z + Math.sin(a) * e); s.bulb.intensity = tot * this.gain; s.bulb.color.copy(q.c); s.bulb.shadow.needsUpdate = true; const y = 1 - 2 * h(13), t = Math.sqrt(1 - y * y), f = 2 * PI * h(17); this.chain(ways, this.hit(q.p, V(Math.cos(f) * t, y, Math.sin(f) * t)), q.c.clone().multiplyScalar(4 * tot * 0.6), i, 0); }
    const cones = s.cones.filter(l => l.visible && l.intensity > 0); if (cones.length) { const l = cones[i % cones.length], d = V(0, -1, 0); this.chain(ways, this.hit(l.position, d), l.color.clone().multiplyScalar(l.intensity * 2 * (1 - Math.cos(l.angle)) * 0.6 * cones.length), i, 1); }
    const none = { p: V(0, 1, 0), n: V(0, 1, 0), I: new THREE.Color(0, 0, 0) }, W = ways.map(w => w.I.r + w.I.g + w.I.b), S = W.reduce((a, b) => a + b, 0); this.aim(this.spots[0], ...Object.values(first || none));
    for (let j = 1; j < N; j++) { let k = (h(37) + (j - 1) / (N - 1)) % 1 * S, q = 0; while (q < W.length - 1 && (k -= W[q]) > 0) q++; const w = ways[q]; w && W[q] > 0 ? this.aim(this.spots[j], w.p, w.n, w.I.clone().multiplyScalar(S / W[q] / (N - 1))) : this.aim(this.spots[j], ...Object.values(none)); }
    const pow = s.sun.intensity; if (day) { const R = sunAt.distanceTo(s.sun.target.position) * 0.011; s.sun.position.add(V((h(3) - 0.5) * 2 * R, (h(5) - 0.5) * 2 * R, (h(7) - 0.5) * 2 * R)); s.sun.intensity = pow * SUN * this.gain; s.sun.shadow.needsUpdate = true; }
    const c = this.eye(), e = c.projectionMatrix.elements, e8 = e[8], e9 = e[9]; e[8] += (h(2) - 0.5) * 2 / this.w; e[9] += (h(3) - 0.5) * 2 / this.h; r.shadowMap.needsUpdate = true; this.shoot(this.one, c); e[8] = e8; e[9] = e9;
    s.sun.position.copy(sunAt); s.sun.intensity = pow; s.bulb.position.copy(bulb.p); s.bulb.intensity = bulb.I; s.bulb.color.copy(bulb.c);
    this.pass(this.sum, this.acc[1], this.acc[0].texture, this.one.texture, 1 / this.n); this.acc.reverse();
  }
  /** un passo del lavoro; false quando non c'e' altro da fare */
  step(now) {
    const s = this.s; if (!this.can()) return false; if (!this.n) { this.since ||= now; if (now - this.since < 160 || !this.ready()) return true; this.begin(); this.t = 0; } if (this.n >= PASSES) return false;
    if (this.t) { const g = now - this.t; this.gaps.push(g); if (this.gaps.length > 12) this.gaps.shift(); if (!window.__fine && this.gaps.length > 5 && this.gaps.reduce((a, b) => a + b, 0) / this.gaps.length > 260) { this.ok = false; this.reset(); s.dirty = true; return false; } } this.t = now;
    const quick = this.gaps.length > 4 && Math.max(...this.gaps.slice(-4)) < 20 ? 2 : 1, undo = this.dress(); try { if (this.fresh) { if (this.fresh === true) { this.fresh = 6; this.gain = 1; } this.once(); if (!--this.fresh) this.weigh(); s.r.setRenderTarget(null); return true; } for (let k = 0; k < quick && this.n < PASSES; k++) this.once(); } finally { undo(); } this.paint(); return true;
  }
  paint() { const s = this.s; if ([4, 8, 16, 32, 64].includes(this.n) || this.n === PASSES || !this.lum) this.lum = this.level(this.acc[0].texture); const e = Math.max(0.2, Math.min(5, this.base / this.lum)), k = Math.min(1, Math.max(0, (this.n - 2) / 12)); this.pass(this.show, null, this.fast.texture, this.acc[0].texture, k * k * (3 - 2 * k), e); s.meas.draw(this.eye()); }
  /** acceso o spento da chi usa lo strumento; riaccenderlo riprova anche dove era sembrato troppo pesante */
  use(on) { this.want = on; this.ok = true; if (this.s.darkroom) this.s.darkroom.weary = false; localStorage.setItem('arredo-luce-vera', on ? '1' : '0'); this.reset(); this.s.dirty = true; }
  /** la vista e' cambiata: si riparte dalla prossima sosta */
  reset() { this.since = 0; if (this.w) this.s.r.setRenderTarget(null); if (this.fresh) this.fresh = true; if (this.n) { this.n = 0; this.lum = 0; this.t = 0; this.gaps.length = 0; const s = this.s; for (const l of [s.sun, s.fill, s.bulb]) l.shadow.needsUpdate = true; s.r.shadowMap.needsUpdate = true; } }
  run(n) { this.reset(); this.begin(); const undo = this.dress(); try { this.tune(); for (let k = 0; k < n; k++) this.once(); } finally { undo(); } this.paint(); }
}
const pause = () => new Promise(r => setTimeout(r, 0));
/** la camera oscura: una sola per tutte le riprese, cosi' foto e dossier non toccano la vista sullo schermo */
const room = m => { const f = m.fine.s.darkroom ||= new Fine(m); f.s = m; return f; }, fits = m => m.fine && m.fine.want && !m.rooms && m.room && m.room.use !== 'balcone';
/** sviluppa la ripresa gia' inquadrata in `m` con la luce vera, e la lascia sul foglio del motore. false se qui non si puo', se ci metterebbe troppo o se nel frattempo non serve piu' */
export async function develop(m, { n = 64, budget = 9000, alive = () => true } = {}) {
  if (!fits(m)) return false; const f = room(m); if (f.weary) return false; const job = f.job = (f.job || 0) + 1, on = () => f.job === job && f.s === m && alive(); f.reset(); f.stale = true;
  while (!f.ready()) { await new Promise(r => setTimeout(r, 12)); if (!on()) return false; }
  const work = k => { const undo = f.dress(); try { if (k) for (let i = 0; i < k; i++) f.once(); else f.tune(); } finally { undo(); } f.level(f.acc[0].texture); m.r.setRenderTarget(null); };
  f.begin(); work(0); await pause(); if (!on()) return false; let t = performance.now(); work(4); const each = (performance.now() - t) / 4; n = window.__fine ? Math.min(n, 24) : Math.min(n, Math.floor(budget / each)); if (n < 20) { f.weary = true; f.reset(); return false; }
  while (f.n < n) { await pause(); if (!on()) return false; work(Math.min(4, n - f.n)); } f.lum = 0; f.paint(); f.reset(); return true;
}
/** lo stesso, tutto in una volta: serve ai video, un quadro dopo l'altro. `fresh` quando la scena non e' piu' quella del quadro prima */
export function expose(m, n, fresh) { if (!fits(m)) return false; const f = room(m); f.job = (f.job || 0) + 1; f.reset(); if (fresh) f.stale = true; f.begin(); const undo = f.dress(); try { if (f.fresh) f.tune(); for (let k = 0; k < n; k++) f.once(); } finally { undo(); } f.lum = 0; f.paint(); f.reset(); return true; }
export function closeRoom(stage) { const f = stage.darkroom; if (f && f.w) { f.job++; f.drop(); } }
const SUN = 0.38, WHITE = new THREE.Color('#fff');
