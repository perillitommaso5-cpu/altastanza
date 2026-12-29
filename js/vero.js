// Immagini fotorealistiche: la luce rimbalza davvero sulle superfici (path tracing), tutto sulla scheda grafica di chi guarda. Piu' lento, molto piu' vero.
import * as THREE from 'three';

const wait = () => new Promise(r => setTimeout(r, 0));
/** cielo tutto intorno, con un orizzonte di colline: illumina la stanza e si vede dalle finestre */
function sky(time) {
  const W = 256, H = 128, d = new Float32Array(W * H * 4), C = { giorno: [[0.42, 0.62, 0.95], [1, 1, 1.02], [0.34, 0.4, 0.26], 1], tramonto: [[0.36, 0.42, 0.72], [1.5, 0.78, 0.42], [0.24, 0.2, 0.17], 0.8], notte: [[0.02, 0.03, 0.08], [0.06, 0.08, 0.16], [0.012, 0.016, 0.02], 0.5] }[time] || [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const el = ((j + 0.5) / H - 0.5) * Math.PI, u = i / W * Math.PI * 2, hill = 0.035 + 0.03 * Math.sin(u * 3 + 1) + 0.02 * Math.sin(u * 7) + 0.012 * Math.sin(u * 13 + 2), t = Math.min(1, Math.max(0, el / 1.1)), k = (i + j * W) * 4, far = 0.72 + 0.28 * Math.min(1, Math.max(0, (hill - el) / 0.16)); for (let c = 0; c < 3; c++) d[k + c] = (el > hill ? C[1][c] + (C[0][c] - C[1][c]) * Math.pow(t, 0.55) : C[2][c] * far + C[1][c] * (1 - far)) * C[3]; d[k + 3] = 1; }
  const T = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); T.mapping = THREE.EquirectangularReflectionMapping; T.minFilter = T.magFilter = THREE.LinearFilter; T.wrapS = THREE.RepeatWrapping; T.needsUpdate = true; return T;
}
/** aspetta che la scheda grafica abbia finito il passo: cosi' il computer resta reattivo e i tempi mostrati sono veri */
const done = gl => new Promise(ok => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const see = () => { if (gl.isContextLost()) return ok(); const q = gl.clientWaitSync(s, 0, 0); if (q === gl.TIMEOUT_EXPIRED) setTimeout(see, 2); else { gl.deleteSync(s); ok(); } }; setTimeout(see, 0); });
/** un pezzo ha una grandezza vera? I modelli dei marchi hanno spesso una scala minuscola perche' sono in centimetri o millimetri: conta la misura finale */
const real = o => { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() > 5e-4; };
/** i dati compressi o intrecciati di certi file si distendono in numeri normali */
const plain = a => { if (!a.isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array) return a; const n = a.itemSize, d = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) d[i * n + k] = a.getComponent(i, k); return new THREE.BufferAttribute(d, n); };
/** chi traccia i raggi legge solo le mappe delle normali: il rilievo in scala di grigi si trasforma in pendenze, con altezze vere in metri */
const slopes = new Map();
function relief(c) {
  const b = c.bumpMap, im = b.image; if (!im || !im.width) return; let t = slopes.get(b.uuid);
  if (!t) {
    const w = Math.min(1024, im.width), h = Math.min(1024, im.height), k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); const I = g.getImageData(0, 0, w, h), d = I.data, H = new Float32Array(w * h), high = 0.0012 * (c.bumpScale || 1), flat = b.repeat.x === 1 && b.repeat.y === 1, mx = flat ? 0.005 : 1 / b.repeat.x / w, my = flat ? 0.005 : 1 / b.repeat.y / h;
    for (let i = 0; i < H.length; i++) H[i] = (0.21 * d[i * 4] + 0.72 * d[i * 4 + 1] + 0.07 * d[i * 4 + 2]) / 255 * high;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const l = H[y * w + (x + w - 1) % w], r = H[y * w + (x + 1) % w], u = H[(y + h - 1) % h * w + x], n = H[(y + 1) % h * w + x], nx = (l - r) / (2 * mx), ny = (n - u) / (2 * my), q = 1 / Math.hypot(nx, ny, 1), i = (y * w + x) * 4; d[i] = 127.5 + 127.5 * nx * q; d[i + 1] = 127.5 + 127.5 * ny * q; d[i + 2] = 127.5 + 127.5 * q; d[i + 3] = 255; }
    g.putImageData(I, 0, 0); t = new THREE.CanvasTexture(k); t.wrapS = b.wrapS; t.wrapT = b.wrapT; t.repeat.copy(b.repeat); t.offset.copy(b.offset); t.center.copy(b.center); t.rotation = b.rotation; slopes.set(b.uuid, t);
  }
  c.normalMap = t; c.normalScale = new THREE.Vector2(1, 1);
}
/** direzione della trama su ogni punto: serve alle normali, e molti pezzi nascono senza */
function lay(g) {
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; if (!p || !n || !u) return g; const N = p.count, T = new Float32Array(N * 3), B = new Float32Array(N * 3), out = new Float32Array(N * 4), ix = g.index, M = ix ? ix.count : N;
  for (let i = 0; i + 2 < M; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2, x1 = p.getX(b) - p.getX(a), y1 = p.getY(b) - p.getY(a), z1 = p.getZ(b) - p.getZ(a), x2 = p.getX(c) - p.getX(a), y2 = p.getY(c) - p.getY(a), z2 = p.getZ(c) - p.getZ(a), s1 = u.getX(b) - u.getX(a), t1 = u.getY(b) - u.getY(a), s2 = u.getX(c) - u.getX(a), t2 = u.getY(c) - u.getY(a), D = s1 * t2 - s2 * t1; if (Math.abs(D) < 1e-14) continue; const r = 1 / D, tx = [(t2 * x1 - t1 * x2) * r, (t2 * y1 - t1 * y2) * r, (t2 * z1 - t1 * z2) * r], bx = [(s1 * x2 - s2 * x1) * r, (s1 * y2 - s2 * y1) * r, (s1 * z2 - s2 * z1) * r]; for (const v of [a, b, c]) for (let k = 0; k < 3; k++) { T[v * 3 + k] += tx[k]; B[v * 3 + k] += bx[k]; } }
  const v = new THREE.Vector3(), m = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < N; i++) { m.set(n.getX(i), n.getY(i), n.getZ(i)); v.fromArray(T, i * 3); v.addScaledVector(m, -m.dot(v)); if (!(v.lengthSq() > 1e-16) || !(m.lengthSq() > 0.01)) continue; v.normalize(); q.crossVectors(m, v); out[i * 4] = v.x; out[i * 4 + 1] = v.y; out[i * 4 + 2] = v.z; out[i * 4 + 3] = q.x * B[i * 3] + q.y * B[i * 3 + 1] + q.z * B[i * 3 + 2] < 0 ? -1 : 1; }
  g.setAttribute('tangent', new THREE.BufferAttribute(out, 4)); return g;
}
/** la geometria senza gruppi (chi traccia i raggi vuole un materiale per pezzo), condividendo i dati con l'originale */
function parts(g, mats) {
  const bare = index => { const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) if (g.attributes[k]) q.setAttribute(k, plain(g.attributes[k])); if (index) q.setIndex(index); return q; }; if (mats.length === 1 || !g.groups.length) return [[bare(g.index), mats[0]]];
  return g.groups.filter(k => mats[k.materialIndex] && k.count > 0).map(k => { const a = new Uint32Array(k.count); for (let i = 0; i < k.count; i++) a[i] = g.index ? g.index.getX(k.start + i) : k.start + i; return [bare(new THREE.BufferAttribute(a, 1)), mats[k.materialIndex]]; });
}
/** solo le superfici vere della stanza: via ombre dipinte, aloni, cieli dipinti e tutto cio' che serviva a simulare la luce */
function copy(src, beyonds = []) {
  const S = new THREE.Scene(), mats = new Map(), wear = m => { if (mats.has(m)) return mats.get(m); const c = m.clone(); if (c.bumpMap && !c.normalMap) relief(c); c.bumpMap = null; c.onBeforeCompile = () => {}; if (c.transparent && c.opacity < 0.4 && !c.map) c.roughness = 0.02; if (c.emissiveIntensity && c.emissive && c.emissive.getHex()) c.emissiveIntensity = Math.min(2.5, c.emissiveIntensity * 1.4); mats.set(m, c); return c; };
  src.updateMatrixWorld(true); const walk = o => { if (!o.visible) return; if (o.isMesh && real(o)) { const m = Array.isArray(o.material) ? o.material : [o.material]; const far = beyonds.includes(o); if (far) { const q = new THREE.Mesh(parts(o.geometry, [0])[0][0], new THREE.MeshStandardMaterial({ map: o.material.map, color: '#d8d0c6', emissive: '#ffffff', emissiveMap: o.material.map, emissiveIntensity: 0.35, roughness: 1 })); mats.set(q, q.material); q.matrixAutoUpdate = false; q.matrix.copy(o.matrixWorld); S.add(q); } else if (m.every(q => q.isMeshStandardMaterial && q.colorWrite && q.visible) && o.layers.test(new THREE.Layers())) { parts(o.geometry, m).forEach(([g, k]) => { const w = wear(k), q = new THREE.Mesh(w.normalMap ? lay(g) : g, w); q.matrixAutoUpdate = false; q.matrix.copy(o.matrixWorld); S.add(q); }); } } for (const c of o.children) walk(c); }; walk(src);
  for (const o of [...S.children]) if (!o.geometry.attributes.normal || !o.geometry.attributes.position.count) S.remove(o); return { S, free: () => { mats.forEach(m => m.dispose()); slopes.forEach(t => t.dispose()); slopes.clear(); } };
}
/** toglie i puntini accesi isolati: un pixel molto piu' chiaro di tutti i vicini tranne uno diventa come i vicini */
function clean(c) {
  const g = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, I = g.getImageData(0, 0, w, h), d = I.data, L = new Float32Array(w * h), s = new Uint8ClampedArray(d); for (let i = 0; i < L.length; i++) L[i] = 0.21 * s[i * 4] + 0.72 * s[i * 4 + 1] + 0.07 * s[i * 4 + 2];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, l = L[i]; let a = 0, b = 0, sum = [0, 0, 0], n = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v) continue; const q = L[i + v * w + u]; if (q > a) { b = a; a = q; } else if (q > b) b = q; } if (l < b * 1.12 + 5) continue; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const j = i + v * w + u; if (j === i || L[j] > b) continue; for (let k = 0; k < 3; k++) sum[k] += s[j * 4 + k]; n++; } if (n) for (let k = 0; k < 3; k++) d[i * 4 + k] = sum[k] / n; }
  g.putImageData(I, 0, 0);
}
/** bilanciamento del bianco: toglie circa meta' della dominante, come fa una buona macchina fotografica */
function balance(c, small, much) {
  const g = small.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, small.width, small.height); const d = g.getImageData(0, 0, small.width, small.height).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) if (d[i] < 250) for (let k = 0; k < 3; k++) s[k] += d[i + k];
  const lum = 0.21 * s[0] + 0.72 * s[1] + 0.07 * s[2]; if (!lum) return; const k = s.map(v => Math.pow(lum / Math.max(1, v), much)), top = Math.max(...k), x = c.getContext('2d'); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${k.map(v => Math.round(255 * v / top)).join()})`; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over';
}
export const able = () => { try { const c = document.createElement('canvas').getContext('webgl2'); if (!c) return false; const ok = !!c.getExtension('EXT_color_buffer_float'); c.getExtension('WEBGL_lose_context')?.loseContext(); return ok; } catch (e) { return false; } };

/** `m` e' gia' inquadrata dalla macchina da presa. `see(canvas, quanto)` a ogni passo; `alive()` false = annulla; `enough()` true = tieni cio' che c'e' */
export async function render(m, { w, h, time, passes = 500, see, alive, enough }) {
  const { WebGLPathTracer, DenoiseMaterial } = await import('../lib/pathtracer.js'), r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.setSize(w, h, false); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  const out = m.mode !== 'walk', cam = (out ? m.cam : m.walkCam).clone(), { S, free } = copy(m.scene, m.beyonds), env = sky(time); let P = null, lost = false; r.domElement.addEventListener('webglcontextlost', () => { lost = true; });
  try {
    S.environment = env; S.environmentIntensity = time === 'notte' ? 1 : out ? 1 : 3; S.background = out ? m.scene.background.clone() : env; S.backgroundIntensity = out ? 1 : 0.9;
    const L = [m.sun, m.bulb, ...(m.points || []), ...(m.cones || [])]; for (const l of L) { if (!l || !l.visible || !(l.intensity > 0)) continue; const q = l.clone(); q.castShadow = false; l.getWorldPosition(q.position); if (l === m.sun) q.intensity = l.intensity * (out ? 0.5 : 0.55); else { q.decay = 2; q.distance = 0; q.intensity *= 1.4; if (q.isPointLight) q.position.y -= 0.02; } if (l === m.bulb) { q.intensity /= 12; for (let i = 0; i < 12; i++) { const k = q.clone(), a = i * 2.4, s = 0.14 * Math.sqrt((i + 0.5) / 12); k.position.add(new THREE.Vector3(Math.cos(a) * s, (i % 3 - 1) * 0.03, Math.sin(a) * s)); S.add(k); } continue; } S.add(q); if (q.target) { l.target.getWorldPosition(q.target.position); S.add(q.target); q.target.updateMatrixWorld(); } }
    // il pannello morbido del fotografo, dietro la macchina: apre le ombre senza farsi vedere
    if (!out) { const soft = new THREE.RectAreaLight('#ffffff', 1, 1.1, 0.8), d = cam.getWorldDirection(new THREE.Vector3()); soft.intensity = time === 'notte' ? 1 : 5; soft.position.copy(cam.position).addScaledVector(d, -0.06); soft.position.y += 0.25; soft.lookAt(soft.position.clone().add(d)); S.add(soft); }
    S.updateMatrixWorld(true); const n = new Set(S.children.map(o => o.material && o.material.map).filter(Boolean)).size;
    P = new WebGLPathTracer(r); P.tiles.set(w * h > 9e5 ? 3 : 2, w * h > 9e5 ? 3 : 2); P.bounces = 7; P.filterGlossyFactor = 0.6; P.renderDelay = 0; P.fadeDuration = 0; P.minSamples = 0; P.rasterizeScene = false; P.dynamicLowRes = false; P.textureSize.setScalar(n > 40 ? 512 : 1024); see(null, 0); await wait(); P.setScene(S, cam);
    const small = document.createElement('canvas'), g = small.getContext('2d', { willReadFrequently: true }); small.width = 48; small.height = Math.round(48 * h / w); let tuned = 0;
    /** esposizione: come una macchina fotografica, porta la media della scena a meta' tono */
    const expose = () => { if (out) return; g.drawImage(r.domElement, 0, 0, small.width, small.height); const d = g.getImageData(0, 0, small.width, small.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += Math.log(4 + 0.21 * d[i] + 0.72 * d[i + 1] + 0.07 * d[i + 2]); const avg = Math.exp(s / (d.length / 4)), goal = time === 'notte' ? 98 : time === 'tramonto' ? 122 : 128; r.toneMappingExposure = Math.max(0.15, Math.min(12, r.toneMappingExposure * Math.pow(goal / avg, 1.15))); };
    const t0 = performance.now(); let at = 0; while (P.samples < passes) { if (!alive()) throw new Error('fermato'); if (lost) throw new Error('contesto'); P.renderSample(); await done(r.getContext()); if (lost) throw new Error('contesto'); const n2 = Math.floor(P.samples); if (n2 > at) { at = n2; if ([1, 2, 4, 8, 16, 40, 100].includes(n2) && n2 !== tuned) { tuned = n2; expose(); } see(r.domElement, P.samples / passes, (performance.now() - t0) / 1000); } if (enough() && P.samples >= 8) break; }
    // pulizia della grana rimasta, senza toccare i contorni
    const few = P.samples, D = new DenoiseMaterial({ map: P.target.texture, sigma: few < 150 ? 3 : 2, threshold: few < 60 ? 0.16 : few < 250 ? 0.09 : 0.05, kSigma: 1 }); D.toneMapped = true; const F = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), D), fs = new THREE.Scene(); fs.add(F); r.setRenderTarget(null); r.render(fs, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.domElement, 0, 0); clean(c); if (!out) balance(c, small, time === 'notte' ? 0.18 : time === 'tramonto' ? 0.25 : 0.5); D.dispose(); return { canvas: c, passes: Math.floor(few) };
  } finally { try { if (P) P.dispose(); } catch (e) { /* gia' libero */ } env.dispose(); free(); r.dispose(); r.forceContextLoss(); }
}
