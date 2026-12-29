import { backward } from './indietro.js';
import { MAX } from './life.js';
import { opening, glazing, fits, why, zones, walkable, roomType, LIMITS } from './layout.js';
import { rect, bbox, area, frames, toWorld, doorsOf, windowsOf } from './geom.js';
import { STYLES, FAMILIES, NOT_STYLES, resolve as recipe, tones } from './styles.js';
import { advise, swatches as shades, matches, IDEAS, hue } from './colors.js';
import { sizes } from './measure.js';
import { Stage } from './scene.js';
import { planner, clean, arrange } from './planner.js';
import { ring as pring } from './pilastri.js';
import { drawing } from './scale.js';
import * as PL from './piani.js';
import * as AL from './varianti.js';
import { salva } from './aiuto.js';
import { brands } from './marchi.js';
import { ready as models, unpacked, portraits, cited } from './modelli.js';
import { CATALOG, appliances, listFor, findSpot, orient, moveTo } from './catalog.js';
import { fixer, ROOM_PARTS, partFits } from './fix.js';
import { proposeFor, noteFor } from './uses.js';
import { match, learn, place, heat, bulk, isFix, furnished, climate, CLIMA_CATALOG } from './clima.js';
import { USES, useOf, naming, open as unfold, close as fold, facade, starter, newId } from './home.js';
import { houser } from './house.js';
import { newPid, clean as neat } from './progetti.js';
import { office } from './ufficio.js';
import { cloud, fetchShared } from './nuvola.js';
import { outdoors as fuoriCasa } from './fuori.js';
import { blank } from './verde.js';
import { visiting, knock, snapshot } from './cliente.js';
import { belongings } from './miei.js';
import { load as loadMats, onImage } from './materie.js';
import { freshOwn } from './textures.js';
import { onReal } from './veri.js';
import { viewer } from './ar.js';
import { opinion } from './parere.js';
import { site } from './sito.js';

const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const it = (n, d = 2) => (n + 1e-7).toFixed(d).replace('.', ','), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FOUR = ['soggiorno', 'cucina', 'camera', 'bagno'], PIC = 'arredo-pianta';
const BASE = () => ({
  soggiorno: { poly: rect(5.8, 4.6), h: 2.9, ops: [{ kind: 'door', wall: 2, t: 0.12, width: 0.85 }, { kind: 'window', wall: 1, t: 0.5, width: 2.6 }], pick: null, arch: null, mine: null },
  cucina: { poly: rect(4.8, 4), h: 2.8, ops: [{ kind: 'door', wall: 2, t: 0.12, width: 0.85 }, { kind: 'window', wall: 1, t: 0.5, width: 1.6 }], pick: null, arch: null, mine: null },
  camera: { poly: rect(4.8, 4.2), h: 2.8, ops: [{ kind: 'door', wall: 2, t: 0.1, width: 0.85 }, { kind: 'window', wall: 1, t: 0.5, width: 2 }], pick: null, arch: null, mine: null },
  bagno: { poly: rect(3.4, 2.6), h: 2.7, ops: [{ kind: 'door', wall: 2, t: 0.12, width: 0.8 }, { kind: 'window', wall: 1, t: 0.5, width: 0.9 }], pick: null, arch: null, mine: null }
});
const KEY = 'arredo-2', OLD = 'arredo-soggiorno-1';
/** salvataggi della prima versione: solo soggiorno rettangolare, pareti numerate N, O, S, E */
function convert(o) {
  if (!o || !o.w) return o && o.rooms ? o : null; const m = { 0: 0, 1: 3, 2: 2, 3: 1 }, r = BASE(), q = r.soggiorno;
  q.poly = rect(o.w, o.d); q.h = o.h || q.h; if (o.door && o.window) q.ops = ['door', 'window'].map(kind => ({ width: kind === 'door' ? 0.85 : 1.6, ...o[kind], kind, wall: m[o[kind].wall] ?? 0 })); q.arch = o.arch || null;
  return { type: 'soggiorno', style: o.style, pal: o.pal, night: o.night, finishes: o.finishes || {}, rooms: r };
}

/** uno stato completo a partire da quello che c'e': nuovo, salvato, di una versione precedente o letto da file */
function ready(mem) {
  const S = Object.assign({ type: 'soggiorno', style: 'contemporaneo', pal: 0, night: false, finishes: {} }, mem); S.rooms = mem.home ? mem.rooms : Object.assign(BASE(), mem.rooms || {}); if (!STYLES.some(s => s.id === S.style)) S.style = 'contemporaneo'; S.cur = S.rooms[S.cur] ? S.cur : S.rooms[S.type] ? S.type : Object.keys(S.rooms)[0]; S.type = USES[useOf(S.cur, S.rooms[S.cur])].e; S.time ??= S.night ? 'notte' : 'giorno'; S.guided ??= mem.rooms ? 1 : 0; if (!Array.isArray(S.own)) S.own = []; if (typeof S.pal === 'string' ? !S.own.some(o => o.id === S.pal) : !STYLES.find(s => s.id === S.style).palettes[S.pal]) S.pal = 0; S.life = Object.assign({ p: 2, d: 1, c: 1, on: false }, S.life); PL.sound(S); AL.sound(S);
  // le stanze salvate prima avevano una sola porta e una sola finestra
  for (const r of Object.values(S.rooms)) { if (!r.ops) r.ops = ['door', 'window'].filter(k => r[k]).map(kind => ({ ...r[kind], kind })); delete r.door; delete r.window; }
  return S;
}

/** `guest`: la fotografia aperta da un cliente, che si guarda e non si salva */
function start(saved, guest) {
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, S = ready(guest ? JSON.parse(JSON.stringify(guest.S)) : convert(saved) || convert(read(KEY)) || convert(read(OLD)) || {}); if (guest) { document.body.classList.add('cli'); for (const id of Object.keys(S.rooms)) if (!guest.S.rooms[id]) delete S.rooms[id]; document.body.classList.toggle('uno', PL.rooms(S).length < 2); if (!S.rooms[S.cur]) S.cur = Object.keys(S.rooms)[0]; S.type = USES[useOf(S.cur, S.rooms[S.cur])].e; }
  loadMats(S.mat); onImage(id => { if (!stage) return; freshOwn(id, (stage.rooms || []).map(m => m.scene)); stage.shadows(); if (stage.rooms) for (const m of stage.rooms) m.stale = true; }); onReal(() => { if (!stage) return; stage.shadows(); if (stage.rooms) for (const m of stage.rooms) m.stale = true; });
  const resolve = (id, pal) => recipe(id, pal, S.own);
  let R = S.rooms[S.cur]; const use = () => useOf(S.cur, R), names = () => naming(Object.entries(S.rooms).map(([id, q]) => ({ id, use: useOf(id, q), name: q.name, ver: q.ver }))), nameOf = id => names().get(id), inn = () => USES[use()].in, isEmpty = () => { const p = current(); return !furnished(p.items) && p === R.mine; }; const past = {}; let last = '', lastTag = '', lastT = 0;
  let SIDE = null, step3 = 0, HOUSE = false, hdeb, OUT = null; const small = () => innerWidth <= 760 || innerWidth <= 940 && innerHeight >= innerWidth;
  let plans = [], style, piece = null, mode = 'orbit', hintT, work = null;
  let saved0 = true, badge0 = null;
  /** salva e tiene la storia per Annulla; `tag` unisce i ritocchi continui di uno stesso comando */
  const snap = () => JSON.stringify([R, S.style, S.pal]), next = {};
  /** scrive nel browser a cose ferme, non a ogni ritocco; `flush` scrive subito, per esempio se si chiude la pagina */
  let NUBE = null, owed = 0; const flush = () => { if (!owed) return; clearTimeout(owed); owed = 0; if (guest) return; let ok = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { ok = false; } if (ok !== saved0) { saved0 = ok; if (badge0) badge0(ok); } if (NUBE) NUBE.touch(); }, park = () => { clearTimeout(owed); owed = setTimeout(flush, 300); };
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  const save = (tag = '') => { const now = snap(); if (last && now !== last) { const t = Date.now(); if (!(tag && tag === lastTag && t - lastT < 1500)) { const h = past[S.cur] || (past[S.cur] = []); h.push(last); if (h.length > 60) h.shift(); } next[S.cur] = []; lastTag = tag; lastT = t; } last = now; undoable(); park(); };
  window.claude?.hot?.snapshot(() => guest ? {} : S);

  let stage = null, SITE = null;
  try { stage = new Stage($('view'), { pick: touch, slid: q => FX.slid(q), look: () => R.look, photo: id => (S.photos || {})[id], hover: tip, touch: () => { $('hint').style.opacity = 0; }, measures: $('measures'), frame: follow, house: l => SITE && SITE.on ? SITE.labels(l) : labels(l), hot: t => { for (const b of $('hlabs').children) b.classList.toggle('on', b.dataset.v === t); }, size: () => layout(true), moved, select: picked, rotate, remove }); stage.type = S.type; }
  catch (e) { console.error(e); $('loadt').textContent = 'Questo browser non riesce a mostrare il 3D. Prova ad aggiornarlo o ad attivare l’accelerazione grafica.'; $('bar').parentElement.remove(); SITE = site({ stage: null, esc, it, has: () => '', enter: () => SITE.close() }); SITE.open(); window.__ready = true; return; }
  Object.defineProperty(stage, 'te', { get: () => S.home && S.home.te }); window.__stage = stage; window.__state = S; window.__gather = () => project(S.levels ? PL.rooms(S).map(e => e[0]) : everywhere());

  /* ---------- calcolo ---------- */
  let rc = null, rk = ''; const room = () => { const u = use(), k = S.cur + u + JSON.stringify([R.poly, R.h, R.ops, R.at, R.pil, R.ver, R.tetto, R.caldo]); if (k !== rk) { rk = k; rc = { type: S.type, use: u, ...(R.caldo ? { caldo: 1 } : {}), ...(R.at ? { at: R.at } : {}), ...(u === 'balcone' ? { fac: facade(S, S.cur), ...(R.ver ? { ver: 1 } : {}) } : {}), ...(R.pil ? { pil: R.pil.map(q => ({ ...q })) } : {}), poly: R.poly.map(p => [...p]), h: R.h, ...(R.tetto && u !== 'balcone' ? { tetto: { ...R.tetto } } : {}), ops: R.ops.map(o => ({ ...o })) }; rc.door = doorsOf(rc)[0] || { kind: 'door', wall: 0, t: 0.5, width: 0.8 }; rc.window = windowsOf(rc)[0] || { wall: frames(rc).filter(f => f.i !== rc.door.wall).sort((a, b) => b.L - a.L)[0].i, t: 0.5, width: 0.3 }; // stanza cieca: un punto di riferimento, non un'apertura
      rc.skew = rc.poly.length === 4 && frames(rc).some(f => f.a0 > Math.PI); } return rc; };
  const mineOk = () => R.mine && fits(room(), R.mine.items);
  const VOID = { id: 'vuota', arch: '', name: 'Poco spazio', text: 'Gli arredi non entrano lasciando libero il passaggio. Allarga una parete, sposta o togli una porta o una finestra, oppure aggiungi tu i mobili che vuoi.', focal: 0, items: [], note: '' };
  function compute() { style = resolve(S.style, S.pal); const cli = match(room(), R), like = use() === 'soggiorno' ? style.prefer : {}; plans = proposeFor(cli.length ? { ...room(), cli: bulk(cli) } : room(), like); if (!plans.length && cli.length) plans = proposeFor(room(), like).filter(p => cli.every(q => !why(room(), p.items, q))); if (cli.length) for (const p of plans) p.items.push(...structuredClone(cli)); if (mineOk()) plans.unshift(Object.assign(R.mine, { id: 'mine', arch: 'mine', bare: R.mine.from === 'Stanza vuota', ...(furnished(R.mine.items) ? { name: 'La tua versione', text: R.mine.from === 'Stanza vuota' ? 'Arredata da te, pezzo per pezzo.' : `Nata da “${R.mine.from}” e sistemata da te.` } : { name: 'Stanza vuota', text: 'Da arredare con una proposta o un pezzo alla volta.' }), focal: Math.min(R.mine.focal, R.poly.length - 1), note: R.mine.items.length ? noteFor(room(), R.mine.items) : '' })); }
  const current = () => plans.find(p => p.id === R.pick) || plans.find(p => p.arch === R.arch && p.id !== 'mine') || plans.find(p => p.id !== 'mine') || plans[0] || VOID;
  const fk = kind => S.style + S.pal + kind;
  function dress(p) { for (const i of p.items) { const f = S.finishes[fk(i.kind)]; if (f) i.finish = f; else delete i.finish; } const f = S.finishes[fk('ceiling')]; p.finishes = f ? { ceiling: f } : {}; return p; }
  /** il colore dello stile tinge appena il fondo scuro */
  function tint(c) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = p(c), b = p('#0b1012'), bg = '#' + a.map((v, i) => Math.round(v * 0.2 + b[i] * 0.8).toString(16).padStart(2, '0')).join(''); stage.setField(bg); document.documentElement.style.setProperty('--field', c); document.documentElement.style.setProperty('--bg', bg); }
  function facts(p) { if (guest) { $('empt').hidden = true; $('pname').textContent = nameOf(S.cur); $('ptext').textContent = ''; $('pfacts').textContent = `${style.name}, palette ${style.palette}. ${it(area(R.poly), 1)}\u00a0m².`; return; } const eat = use() === 'soggiorno' ? p.items.filter(i => i.kind === 'chair').length : 0; $('empt').hidden = furnished(p.items) || p !== R.mine; $('pname').textContent = S.home ? (isEmpty() ? nameOf(S.cur) : p.name) : p.name; $('ptext').textContent = p.text; $('pfacts').textContent = `${S.home && !isEmpty() ? nameOf(S.cur) + ', ' : ''}${style.name}, palette ${style.palette}. ${p.note ? p.note[0].toUpperCase() + p.note.slice(1) + (eat ? ` per ${eat}` : '') + ', ' : ''}${it(area(R.poly), 1)}\u00a0m².`; }
  function show(animate = true, still = false, mine = false) {
    let p = dress(current()); if ((stage.edit || mine) && p !== R.mine) { const c = structuredClone({ ...p, finishes: {} }); work = Object.assign(c, { from: p.name }); p = dress(work); } else work = null;
    tint(style.field); if (!HOUSE) { const f = stage.fit; if (still) stage.fit = () => {}; stage.setRoom(room(), style, p, { animate }); stage.fit = f; ready4(); } facts(p); if (stage.edit || mine) stage.select(null); if (HOUSE) { clearTimeout(hdeb); facts2(); hdeb = setTimeout(rebuild, MIA ? 350 : 0); }
  }
  /** a riposo si preparano le altre luci del giorno e gli altri formati: poi il cambio e' immediato */
  let warmT = 0; function ready4() { clearTimeout(warmT); if (window.__still) return; const me = warmT = setTimeout(() => { if (stage.posing || stage.edit || stage.mode === 'inspect' || (SITE && SITE.on)) return; const now = S.time || 'giorno'; stage.warm(null, () => me === warmT && !stage.posing && !stage.edit && !(SITE && SITE.on), ['notte', 'tramonto', 'giorno'].filter(t => t !== now)); }, 1400); }
  let deb; const redo = (animate = true, wait = 0, tag = '') => { clearTimeout(deb); deb = setTimeout(() => { if (piece) close(); const had = R.pick === 'mine'; compute(); show(animate); cards(); planSvg(); save(tag); if (had && !mineOk()) hint('La tua versione non entra in questa stanza. La ritrovi se riporti le pareti com’erano.'); }, wait); };

  /* ---------- pianta in miniatura ---------- */
  const COL = { rug: 0.12, mat: 0.12, chair: 0.4, stool: 0.4, dining: 0.6, nightstand: 0.6, coffee: 0.5, side: 0.5, plant: 0.4, lamp: 0.4, pouf: 0.4, basket: 0.4, bench: 0.5, radiator: 0.6 }, ROUND = ['plant', 'lamp', 'pouf', 'stool', 'basket'], deg = r => -r * 180 / Math.PI;
  function mini(p) {
    const r = room(), b = bbox(r.poly), m = 0.25, F = frames(r); const box = i => `<rect x="${-i.w / 2}" y="${-i.d / 2}" width="${i.w}" height="${i.d}" rx="${i.round || ROUND.includes(i.kind) ? i.w / 2 : 0.07}" transform="translate(${i.x} ${i.z}) rotate(${deg(i.rot)})" fill="currentColor" fill-opacity="${COL[i.kind] || 0.9}"/>`;
    const gap = (o, op) => { const q = opening(r, o), f = F[o.wall], [x, z] = toWorld(f, q.x, 0); return `<rect x="${-q.w / 2}" y="-.09" width="${q.w}" height=".18" transform="translate(${x} ${z}) rotate(${deg(f.rot)})" fill="currentColor" fill-opacity="${op}"/>`; };
    return `<svg viewBox="${b.x0 - m} ${b.z0 - m} ${b.w + 2 * m} ${b.d + 2 * m}" aria-hidden="true"><polygon points="${r.poly.map(v => v.join()).join(' ')}" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width=".07"/>${p.items.map(box).join('')}${(r.pil || []).map(q => q.st ? (g => `<polygon points="${g.ring.map(c => c.map(n => n.toFixed(2)).join()).join(' ')}" fill="none" stroke="currentColor" stroke-width=".04"/><path d="${g.lines.map(l => 'M' + l.map(c => c.map(n => n.toFixed(2)).join(' ')).join('L')).join('')}" stroke="currentColor" stroke-opacity=".5" stroke-width=".03"/>`)(drawing(q)) : `<polygon points="${pring(q).map(c => c.map(n => n.toFixed(2)).join()).join(' ')}" fill="currentColor"/>`).join('')}${r.ops.map(o => gap(o, o.kind === 'door' ? 0.45 : 1)).join('')}</svg>`;
  }
  function cards() {
    const p = current(), n = plans.filter(q => q.id !== 'mine').length, P = style.palettes.length; $('count').textContent = n ? `${n} ${n === 1 ? 'disposizione' : 'disposizioni'} per ${P} palette: ${n * P} proposte su misura` : 'Nessuna disposizione possibile con queste misure';
    $('cards').innerHTML = plans.map(q => `<button id="p-${q.id}" data-id="${q.id}" aria-pressed="${q === p}">${mini(q)}<span><b>${esc(q.name)}</b><small>${esc(q.note)}</small></span></button>`).join('') || `<p class="empty">${VOID.text}</p>`; $('sprev').disabled = $('snext').disabled = plans.length < 2;
    where(); list();
  }
  function where() { const p = current(), n = plans.length; $('pos').textContent = n ? `Disposizione ${plans.indexOf(p) + 1} di ${n}` : ''; const b = $('p-' + p.id); if (b && b.offsetParent) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  $('cards').addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.id); });
  function choose(id) { const p = plans.find(q => q.id === id); if (!p) return; R.pick = p.id; if (p.id !== 'mine') R.arch = p.arch; if (piece) close(); show(); planSvg(); for (const b of $('cards').children) b.setAttribute('aria-pressed', b.dataset.id === id); where(); if (mode === 'walk') stage.go('walk'); save(); }
  const near = d => { if (plans.length < 2) return; const i = plans.indexOf(current()); choose(plans[(i + d + plans.length) % plans.length].id); }; $('sprev').onclick = () => near(-1); $('snext').onclick = () => near(1);

  /* ---------- misure ---------- */
  const FIELDS = [['w', 'Larghezza'], ['d', 'Profondità'], ['h', 'Altezza']], lim = k => k === 'h' ? LIMITS.h : roomType(room()).lim;
  const get = k => k === 'h' ? R.h : Math.round(bbox(R.poly)[k] * 100) / 100, put = (k, v) => { if (k === 'h') R.h = v; else { const a = k === 'w' ? 0 : 1, f = v / bbox(R.poly)[k]; R.poly = R.poly.map(p => p.map((c, j) => j === a ? c * f : c)); } };
  $('meas').innerHTML = FIELDS.map(([k, n]) => `<div><label for="n-${k}">${n}</label><input type="range" id="r-${k}" step="0.05" aria-label="${n} in metri"><span><input type="text" inputmode="decimal" id="n-${k}" autocomplete="off">m</span></div>`).join('');
  const sync = skip => { for (const [k] of FIELDS) { const [a, b] = lim(k), v = get(k); $('r-' + k).min = a; $('r-' + k).max = b; $('r-' + k).value = v; $('r-' + k).style.setProperty('--p', (v - a) / (b - a) * 100 + '%'); if (skip !== 'n-' + k) $('n-' + k).value = it(v); } };
  for (const [k] of FIELDS) {
    $('r-' + k).addEventListener('input', e => { put(k, +e.target.value); apart(); sync(); planSvg(); redo(false, 90, k); });
    const n = $('n-' + k), read = done => { const [a, b] = lim(k); let v = parseFloat(n.value.replace(',', '.')); if (v > 20) v /= 100; // chi scrive 480 intende centimetri
      if (isFinite(v) && (done || (v >= a && v <= b))) { v = Math.round(clamp(v, a, b) * 100) / 100; if (v !== get(k)) { put(k, v); apart(); planSvg(); redo(false, 250, k); } } sync(done ? null : 'n-' + k); };
    n.addEventListener('input', () => read(false)); n.addEventListener('change', () => read(true)); n.addEventListener('focus', () => n.select());
  }
  const apart = moved => arrange(R, moved);

  /* ---------- chi vive nella stanza ---------- */
  const WHO = [['p', 'Persone', 'persona'], ['d', 'Cani', 'cane'], ['c', 'Gatti', 'gatto']], crew = () => S.life.on ? S.life : { p: 0, d: 0, c: 0 };
  $('who').innerHTML = WHO.map(([k, n, u]) => `<div><span id="who-${k}">${n}</span><button data-k="${k}" data-d="-1" aria-label="Togli ${u}">−</button><output id="n-${k}s" aria-labelledby="who-${k}"></output><button data-k="${k}" data-d="1" aria-label="Aggiungi ${u}">+</button></div>`).join('');
  function people(say) {
    const n = crew(); for (const [k] of WHO) { $(`n-${k}s`).textContent = n[k]; for (const b of $('who').querySelectorAll(`[data-k=${k}]`)) b.disabled = b.dataset.d < 0 ? !n[k] : n[k] >= MAX[k]; }
    $('life-b').textContent = S.life.on ? 'Nascondi le persone' : 'Mostra le persone'; $('d-life').classList.toggle('live', S.life.on); stage.life.set(n); stage.shadows(); park();
    if (say) hint(!S.life.on ? 'Persone e animali nascosti.' : stage.life.short ? 'Non c’è abbastanza pavimento libero per tutti.' : stage.edit ? 'Li rivedi appena premi Fatto.' : stage.life.calm ? 'Persone e animali visibili. Restano fermi perché hai ridotto le animazioni.' : 'Persone e animali visibili: danno la misura degli spazi.');
  }
  $('who').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const n = { ...crew() }, k = b.dataset.k; n[k] = clamp(n[k] + +b.dataset.d, 0, MAX[k]); const on = n.p + n.d + n.c > 0; S.life = on ? { p: n.p, d: n.d, c: n.c, on } : { p: 2, d: 1, c: 1, on }; people(true); });
  function measures(say) { $('meas-b').setAttribute('aria-pressed', !!S.meas); stage.meas.on = !!S.meas; stage.dirty = true; if (say) { hint(S.meas ? 'Misure della stanza e dei mobili: larghezza × profondità × altezza.' : 'Misure nascoste. Tornano quando tocchi o sposti un mobile.'); park(); } }
  $('meas-b').onclick = () => { S.meas = !S.meas; measures(true); }; measures();
  $('life-b').onclick = () => { S.life.on = !S.life.on; people(true); };

  /* ---------- pianta interattiva e pareti ---------- */
  const ED = planner({ svg: $('plan'), big: $('wsvg'), $, it, esc, get R() { return R; }, room, plan: () => plans.length && $('walls').hidden ? current() : null, apart, sync, redo, save, undo, whole: () => plan(S.cur), say: t => hint(t), hint: t => { $('wmsg').textContent = t; } }), planSvg = ED.draw;
  $('walls-b').onclick = () => { if (S.home) return plan(S.cur); if (piece) close(); setEdit(false); if (mode !== 'orbit') setMode('orbit'); ED.open(); $('stage').classList.add('walls'); $('walls').hidden = false; ED.draw(); $('wdone').focus({ preventScroll: true }); };
  $('wdone').onclick = () => { ED.close(); $('walls').hidden = true; $('stage').classList.remove('walls'); sync(); redo(true); $('walls-b').focus({ preventScroll: true }); };

  /* ---------- spostare i mobili ---------- */
  const WHY = { muro: 'Lì esce dalla stanza', porta: 'Lì bloccherebbe la porta', finestra: 'Lì coprirebbe la finestra', mobile: 'Lì c’è già un altro mobile', pilastro: 'Lì c’è il pilastro', spazio: 'Lì non resterebbe lo spazio per usarlo' };
  function undoable() { const n = (past[S.cur] || []).length; for (const k of ['eundo', 'wundo', 'p-undo']) $(k).disabled = !n; $('p-redo').disabled = !(next[S.cur] || []).length; $('ereset').disabled = !R.mine && !(R.look && Object.keys(R.look).length); }
  function undo() { travel(past, next); } function redo2() { travel(next, past); }
  /** un passo indietro, o di nuovo avanti: misure, arredi, finiture, luci, stile e palette della stanza */
  function travel(from, to) { const h = from[S.cur] || []; if (!h.length || HOUSE || step3) return; if (piece) close(); (to[S.cur] ||= []).push(snap()); const inWalls = !$('walls').hidden; const at = FX.target, idx = at && at.t === 'item' ? stage.plan.items.indexOf(at.i) : -1; const [was, st, pal] = JSON.parse(h.pop()), dress2 = st !== S.style || pal !== S.pal; Object.assign(R, { mine: null, look: null, pick: null, arch: null, pil: undefined, cli: undefined, caldo: undefined, ver: undefined }, was); S.style = st; S.pal = typeof pal === 'string' && !S.own.some(o => o.id === pal) ? 0 : pal; last = snap(); sync(); undoable(); if (dress2) { FAM = STYLES.find(q => q.id === st).fam; styles(); } park(); rooms(); if (inWalls) { ED.sel(null); planSvg(); return; } compute(); show(false, true); cards(); planSvg(); if (at) { if (at.t !== 'item') FX.refresh(); else if (at.i.kind === 'ceiling') { const i = stage.lampOf(at.i.lid); if (i) FX.open({ t: 'item', i }, false); } else { const q = stage.plan.items[idx]; if (q && q.kind === at.i.kind) { stage.select(q); FX.open({ t: 'item', i: q }, false); } } } }
  function setEdit(on) { FX.close(); inv(false); shop(false); if (on) side(null); if (on && mode === 'walk') setMode('orbit'); const was = stage.edit; stage.setEdit(on); $('stage').classList.toggle('edit', on); $('ebar').hidden = !on; $('dock').hidden = on; picked(null); layout(); if (on) { if (current() !== R.mine) show(false, true); undoable(); hint('Tocca un arredo, una parete o il pavimento per cambiarli. Trascina gli arredi per spostarli.'); } else if (was) { if (work) show(false, true); hint(HINT.orbit); } }
  function picked(i) {
    if (i && small()) inv(false); marked(); const t = FX.target; if (t && t.t === 'item' && t.i !== i && t.i.kind !== 'ceiling') FX.close();
    $('ctx').hidden = !i || !!FX.target || !stage.edit; if (!i) return; $('ename').textContent = stage.name(i); $('ename').append(Object.assign(document.createElement('small'), { textContent: sizes(i, style) })); $('erot').disabled = stage.walled(i); follow(stage.cam);
  }
  /** i comandi seguono l'arredo scelto; sul telefono restano in basso, sotto il pollice */
  function follow(cam) {
    const c = $('ctx'), i = stage && stage.sel; if (!i || c.hidden) return; if (small()) { c.style.transform = ''; return; } const at = y => { const v = cam.position.clone().set(i.x, y, i.z).project(cam); return [(v.x + 1) / 2 * stage.W, (1 - v.y) / 2 * stage.H]; }, w = c.offsetWidth, h = c.offsetHeight, q = stage.free4, [x, y] = at(i.h || 0.4), up = Math.max(60, Math.hypot(i.w, i.d) * 28), [, y1] = at(0);
    let top = y - up - h; if (top < q.t) top = Math.min(stage.H - q.b - h, y1 + up); c.style.transform = `translate(${Math.round(clamp(x - w / 2, 16, stage.W - q.r - w + 24))}px,${Math.round(top)}px)`;
  }
  $('ecol').onclick = () => { if (stage.sel) FX.open({ t: 'item', i: stage.sel }); };
  /* ---------- personalizzare ---------- */
  const still = p => { const f = stage.fit; stage.fit = () => {}; stage.setRoom(room(), style, p, { animate: false }); stage.fit = f; };
  /** toccare qualunque cosa nella stanza apre il suo pannello */
  function touch(h) {
    if (h && h.home) return enter(h.home); if (guest) { if (h && h.item && !piece) open(h.item); return; } if (!h) { FX.close(); stage.select(null); return; } if (step3) { if (h.item) open(h.item); return; } if (h.floor && mode === 'walk') return; let i = h.item; const n = i ? stage.plan.items.indexOf(i) : -1;
    const fresh = !stage.edit; if (fresh && mode !== 'walk') { setEdit(true); $('hint').style.opacity = 0; } else if (mode === 'walk' && !work && stage.plan !== R.mine) show(false, true, true);
    if (i) { if (i.kind === 'ceiling') return FX.open({ t: 'item', i: stage.lampOf(i.lid) || i }); i = stage.plan.items[n] || i; if (stage.sel !== i) stage.select(i); if (!small() || fresh || mode === 'walk') FX.open({ t: 'item', i }); else FX.close(); }
    else { stage.select(null); FX.open(h.hung ? { t: 'quadro', key: h.hung.key } : { t: h.part, k: h.k }); }
  }
  /** sistema un gruppo di pezzi gia' ridimensionato: prova sul posto, poi appena accanto */
  function settle(set, rest) {
    const a = set[0], z = zones(room()), was = set.map(q => ({ ...q })), c = Math.cos(a.rot), s = Math.sin(a.rot), ok = () => !set.some((q, n) => why(room(), [...rest, ...set.slice(0, n)], q, z)), O = [[0, 0]]; for (let d = 0.1; d < 1.05; d += 0.1) O.push([d, 0], [-d, 0], [0, d], [0, -d]);
    for (const [u, v] of O) { set.forEach((q, n) => Object.assign(q, { x: was[n].x, z: was[n].z, rot: was[n].rot })); const to = stage.settle(a, a.x + u * c + v * s, a.z - u * s + v * c); stage.shift(a, to, set.slice(1)); if (ok()) return true; } set.forEach((q, n) => Object.assign(q, was[n])); return false;
  }
  function resize(i, dims, tag) { const old = { ...i }, mates = stage.party(i), pos = mates.map(q => ({ ...q })), P = stage.plan.items; Object.assign(i, dims); if (settle([i, ...mates], P.filter(q => q !== i && !mates.includes(q)))) { keep(tag); return true; } Object.assign(i, old); mates.forEach((q, n) => Object.assign(q, pos[n])); keep(tag); return false; }
  /** un'altra misura pronta: cambia anche sedie, sgabelli o penisola */
  function swap(i, j) {
    const P = stage.plan, mates = stage.party(i), rest = P.items.filter(q => q !== i && !mates.includes(q)), look = q => { const o = {}; for (const k of ['model', 'mats', 'cols', 'top', 'plain', 'finish']) if (q && q[k]) o[k] = q[k]; return o; }, tag = Date.now().toString(36);
    const set = moveTo(CATALOG[i.kind][1][j][1](), i.x, i.z, i.rot).map((q, n) => ({ ...q, id: 'x' + tag + n, ...look(n ? mates.find(m => m.kind === q.kind) : i) })); if (set.length > 1) for (const q of set) q.g = tag; if (i.side) set[0].side = i.side; for (const q of set) q.h = Math.min(q.h, room().h - 0.05); if (i.kind === 'bed') set[0].h = i.h;
    if (!settle(set, rest)) { hint('In questa misura qui non c’è spazio.'); return false; } const at = P.items.indexOf(i); P.items = P.items.filter(q => rest.includes(q)); P.items.splice(Math.min(at, P.items.length), 0, ...set); (work || R.mine).items = P.items; stage.sel = set[0]; FX.target.i = set[0]; keep(); return true;
  }
  /** mette un prodotto vero al posto di `i`, con lo schienale dov'era; restituisce il pezzo nuovo, 'alto' se supera il soffitto o null se non ci sta */
  function install(i, set, how) {
    if (set.some(q => q.h + (q.up || 0) > room().h)) return 'alto'; const P = stage.plan, same = set[0].kind === i.kind && i.kind !== 'corner', mates = stage.party(i), stay = same ? mates : [], rest = P.items.filter(q => q !== i && !mates.includes(q)), tag = Date.now().toString(36) + Math.random().toString(36).slice(2, 4), W = q => q.kind === 'corner' ? [-q.chaise * (q.full - q.w) / 2, q.d] : [0, q.d], [ox, od] = W(i), [nx, nd] = W(set[0]);
    const fresh = moveTo(set.map(q => ({ ...q, x: q.x + ox - nx, z: q.z + (nd - od) / 2 })), i.x, i.z, i.rot).map((q, n) => ({ ...q, id: 'x' + tag + n, ...(set.length > 1 ? { g: tag } : i.g ? { g: i.g } : {}), ...(n === 0 && i.up ? { up: i.up } : {}), ...(n === 0 && i.kind === 'media' && set[0].kind === 'media' && i.tv ? { tv: true } : {}), ...(n === 0 && i.side ? { side: i.side } : {}) }));
    if (!settle([...fresh, ...stay], rest)) { // i pezzi leggeri si fanno da parte, se trovano posto li' vicino
      const light = rest.filter(q => ['coffee', 'side', 'pouf', 'lamp', 'plant', 'armchair', 'basket'].includes(q.kind) && !stage.party(q).length).sort((a, b) => b.w * b.d - a.w * a.d), was = light.map(q => ({ ...q })), firm = rest.filter(q => !light.includes(q));
      const done = settle([...fresh, ...stay], firm) && light.every(q => { const ok = settle([q], [...firm, ...fresh, ...stay]); firm.push(q); return ok; }); if (!done) { light.forEach((q, n) => Object.assign(q, was[n])); return null; }
    }
    const at = P.items.indexOf(i), was = stage.sel === i; P.items = P.items.filter(q => rest.includes(q) || stay.includes(q)); P.items.splice(Math.min(at, P.items.length), 0, ...fresh); (work || R.mine).items = P.items; if (was) stage.sel = fresh[0]; if (FX.target && FX.target.i === i) FX.target.i = fresh[0]; if (how !== 'zitto') keep(how); return fresh[0];
  }
  /** aggiunge un prodotto vero alla stanza */
  async function bring(id, n) {
    const p = OFF.prices.product(id), v = n ?? (p && p.vars && p.vars.length ? 0 : -1); if (!p) return; hint('Carico il modello 3D'); if ((await models(`"g":"${p.g}"`)).length) return hint('Il modello 3D di questo prodotto non è in questo browser. Riapri il catalogo del marchio.'); if (p.h > room().h) return hint(`${p.name} è più alto della stanza.`);
    if (!stage.edit && mode !== 'walk') setEdit(true); const P = stage.plan, set = findSpot(room(), P.items, () => OFF.prices.pieces(p, v)); if (!set) return hint(`${p.name}: con le sue misure non c’è posto. Libera uno spazio e riprova.`); const tag = Date.now().toString(36); set.forEach((i, k) => { i.id = 'x' + tag + k; if (set.length > 1) i.g = tag; }); P.items.push(...set); stage.sel = set[0]; const w = walkable(room(), P.items).ok; keep(); OFF.prices.assign(set[0], ...id.split(':'), v); if (small()) shop(false); hint(w ? `${p.name}: ora è nella stanza. Trascina per spostare, tocca per le finiture.` : `${p.name}: ora è nella stanza, ma il passaggio è diventato stretto.`);
  }
  /** cambia i mobili di esempio con i prodotti dei cataloghi: stesso genere, misure piu' vicine, solo dove ci stanno */
  async function refit() {
    const all = OFF.prices.real(), todo = stage.plan.items.filter(i => !i.pro && i.kind !== 'chaise' && all.some(o => o.p.kind === i.kind)).sort((a, b) => b.w * b.d - a.w * a.d); if (!todo.length) return hint('Nei cataloghi non ci sono prodotti dello stesso genere dei mobili di questa stanza.'); hint('Carico i modelli 3D'); const size = i => i.kind === 'corner' ? { w: i.full, d: i.cd, h: i.h } : i, far = (p, q) => Math.abs(p.w - q.w) + Math.abs(p.d - q.d) + Math.abs(p.h - q.h) * 0.4, gone = new Set(await models(JSON.stringify(all.map(o => ({ g: o.p.g }))))), choice = new Map(); let yes = 0; if (!stage.edit) setEdit(true);
    for (const old of todo) { const i = stage.plan.items.find(q => q.id === old.id && q.kind === old.kind); if (!i) continue; const k = i.kind + i.w, L = choice.has(k) ? [choice.get(k)] : all.filter(o => o.p.kind === i.kind && !gone.has(o.p.g)).sort((a, b) => far(a.p, size(i)) - far(b.p, size(i))).slice(0, 4); for (const o of L) { const v = o.p.vars && o.p.vars.length ? 0 : -1, r = install(i, OFF.prices.pieces(o.p, v), 'zitto'); if (r && r !== 'alto') { choice.set(k, o); yes++; OFF.prices.assign(r, ...o.id.split(':'), v); break; } } }
    if (!yes) return hint('Con le misure di questi prodotti qui non c’è spazio.'); keep(); if (small()) shop(false); hint(`${yes} ${yes === 1 ? 'mobile sostituito' : 'mobili sostituiti'} con prodotti veri. Con Annulla torni indietro.`);
  }
  function duplicate(i) {
    const c = Math.cos(i.rot), s = Math.sin(i.rot), make = () => [i, ...stage.party(i)].map(q => { const dx = q.x - i.x, dz = q.z - i.z; return { ...structuredClone(q), x: dx * c - dz * s, z: dx * s + dz * c, rot: q.rot - i.rot }; }), set = findSpot(room(), stage.plan.items, make); if (!set) { hint('Non c’è posto per un altro pezzo uguale.'); return; }
    const tag = Date.now().toString(36); set.forEach((q, n) => { q.id = 'x' + tag + n; if (set.length > 1) q.g = tag; }); stage.plan.items.push(...set); keep(); stage.select(set[0]); FX.open({ t: 'item', i: set[0] }); hint('Copia aggiunta. Trascinala dove preferisci.');
  }
  /** foto personale, ridotta perche' resti salvata nel browser */
  async function upload(file) { const im = await createImageBitmap(file), k = Math.min(1, 640 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const id = 'f' + Date.now().toString(36), used = JSON.stringify([PL.rooms(S).map(q => q[1].look), past, S.prev]); S.photos = Object.fromEntries(Object.entries(S.photos || {}).filter(([n]) => used.includes(n))); S.photos[id] = c.toDataURL('image/jpeg', 0.8); return id; }
  addEventListener('foto', () => { stage.dirty = true; });
  /** da dove si e' aperto il pannello di un arredo, o il pezzo da solo: l'elenco o il pannello Stanza. Tornando indietro si riapre */
  let ORIGIN = null; const homes = [['inv', () => inv(true)], ['side', () => side('room')]];
  for (const [id, go] of homes) $(id).addEventListener('click', e => { if (e.target.closest('#ilist,#iroom,#rparts')) { ORIGIN = go; setTimeout(() => { if (!FX.target && !piece) ORIGIN = null; }, 0); } }, true);
  $('view').addEventListener('pointerdown', () => { ORIGIN = null; });
  const FX = fixer({ get S() { return S; }, saved: () => save('materiali'), origin: () => ORIGIN, back: () => WAY.go(), get prices() { return OFF.prices; }, quote: () => { FX.close(); setEdit(false); OFF.quote(); }, veranda: v => veranda(v), roofing: (q, live) => roofing(q, live), posts: () => { FX.close(); $('walls-b').onclick(); }, $, esc, get R() { return R; }, get type() { return S.type; }, get stage() { return stage; }, keep: t => keep(t), relook, say: t => hint(t), rotate: () => rotate(), remove: () => remove(), resize, install, fetch: async g => !(await models(`"g":"${g}"`)).length, swap, duplicate, upload, night: n => light(n), inside: () => { const t = FX.target; setMode('walk'); setTimeout(() => FX.open(t), 320); },
    solo: i => open(i), clima: k => clima(k), caldo: () => { if (R.caldo) delete R.caldo; else R.caldo = 1; compute(); show(false, true); save(); }, add: k => { FX.close(); if (!stage.edit) setEdit(true); const set = findSpot(room(), stage.plan.items, CATALOG[k][1][0][1]); if (!set) return hint('Non c’è posto: libera un angolo e riprova.'); set.forEach(q => { q.id = 'x' + Date.now().toString(36); }); stage.plan.items.push(...set); keep(); stage.select(set[0]); FX.open({ t: 'item', i: set[0] }); },
    forget: kind => { delete S.finishes[fk(kind)]; }, face: (i, cv) => face(i, cv), opened: () => { stage.quiet = FX.target.t !== 'item' || FX.target.i.kind === 'ceiling'; stage.dirty = true; inv(false); shop(false); $('ctx').hidden = true; $('stage').classList.add('shopping', 'fixing'); if (small()) $('hint').style.opacity = 0; layout(); }, closed: () => { stage.quiet = false; stage.dirty = true; $('stage').classList.remove('shopping', 'fixing'); if (stage.sel) { if (stage.edit && !small()) stage.select(null); else picked(stage.sel); } if (mode === 'walk') stage.select(null); layout(); } });
  function relook(tag, lightOnly) { if (lightOnly) { stage.look = R.look; stage.setNight(stage.night); } else { const sel = stage.sel; still(dress(stage.plan)); if (sel) stage.select(sel); } save(tag); }
  /** ritratto di un pezzo, tenuto da parte finche' non cambia */
  function face(i, cv) { const { x, z, rot, id, g, lid, ...k } = i, key = style.key + JSON.stringify(k); void x; void lid; void z; void rot; void id; void g; if (!faces.has(key)) { if (faces.size > 260) faces.clear(); const c = document.createElement('canvas'); stage.thumb([{ ...i, x: 0, z: 0, rot: 0 }], c); faces.set(key, c); } const c = faces.get(key); cv.width = c.width; cv.height = c.height; if (c.width) cv.getContext('2d').drawImage(c, 0, 0); }
  /** una modifica e' riuscita: diventa "La tua versione" */
  function keep(tag) {
    if (work) { R.mine = { from: work.from === 'La tua versione' ? R.mine?.from || work.from : work.from, focal: work.focal, items: work.items }; work = null; } orient(room(), R.mine.items); R.pick = 'mine'; learn(R); compute(); const p = dress(current()), sel = stage.sel; still(p); facts(p); stage.select(p.items.includes(sel) ? sel : null); cards(); planSvg(); save(tag);
  }
  function moved(i, bad) { if (bad) hint(WHY[bad] + ': l’ho lasciato nell’ultimo punto buono.'); keep(); if (!bad) { const w = walkable(room(), R.mine.items); if (!w.ok && !w.lost.length) hint('Attenzione: così una delle porte resta irraggiungibile.'); else if (!w.ok) hint(`Attenzione: così è difficile raggiungere ${w.lost.length > 1 ? 'alcuni mobili' : 'un mobile (' + stage.name(w.lost[0]).toLowerCase() + ')'}.`); } }
  /** termosifoni e climatizzatori. Se la stanza segue una proposta e' lei ad adeguarsi; se l'ha sistemata l'utente devono trovare posto tra i suoi mobili */
  function clima(k, j) {
    if (!stage.edit && mode !== 'walk') setEdit(true); const own = R.pick === 'mine' && R.mine && plans[0] === R.mine || !!work && work.from === 'La tua versione', rest = own ? stage.plan.items : (R.cli || []).filter(i => !i.out); let add = [], say = '';
    if (k === 'auto') { const { out, missed } = heat(room(), rest); add = out; say = out.length ? `${out.length > 1 ? out.length + ' termosifoni aggiunti' : 'Un termosifone aggiunto'} vicino alle finestre.${missed ? ' Per un’altra finestra manca il posto.' : ''}` : missed ? 'Vicino alle finestre non c’è posto: sposta un mobile e riprova.' : 'Vicino a ogni finestra c’è già un termosifone.'; }
    else { const [name, sizes] = CATALOG[k], q = place(room(), rest, sizes[Math.min(j ?? Math.floor((sizes.length - 1) / 2), sizes.length - 1)][1]()[0]); if (q) { add = [q]; say = `${name}: ora è nella stanza. Per spostare, trascina${q.kind === 'cassette' ? '' : ' lungo la parete'}.`; } else say = `${name}: non c’è posto. Sposta un mobile o prova una misura più piccola.`; }
    if (!add.length) { hint(say); return null; } const tag = Date.now().toString(36); add.forEach((i, n) => { i.id = 'k' + tag + n; });
    if (own) { stage.plan.items.push(...add); keep(); } else { R.cli = [...(R.cli || []), ...add]; if (R.mine) R.mine.items.push(...structuredClone(add)); const was = current().id; compute(); if (plans.some(p => p.id === was)) R.pick = was; show(false, true); cards(); planSvg(); save(); if (!furnished(stage.plan.items)) say += ' Con questi apparecchi nessuna disposizione pronta ci sta: arreda pezzo per pezzo.'; }
    hint(say); return stage.plan.items.find(i => i.id === add[0].id) || null;
  }
  function rotate() { const i = stage.sel; if (!i) return; if (stage.walled(i)) return hint('Questo pezzo segue la parete: trascinalo verso un altro muro per girarlo.'); const bad = stage.nudge(i, 0, 0, i.kind === 'corner' || i.kind === 'sofa' || i.kind === 'dining' || i.kind === 'island' ? Math.PI / 2 : Math.PI / 4); if (bad) hint('Qui non c’è spazio per girarlo. Spostalo un po’ e riprova.'); }
  function remove() { const i = stage.sel; if (!i) return; const P = stage.plan, gone = [i, ...stage.party(i)]; P.items = P.items.filter(q => !gone.includes(q)); stage.select(null); keep(); hint('Tolto. Con Annulla torna al suo posto.'); }
  /* ---------- elenco degli arredi presenti ---------- */
  const faces = new Map(); let invRun = 0, stock = [];
  function inv(on) { if (on) { shop(false); FX.close(); } $('inv').hidden = !on; $('einv').setAttribute('aria-expanded', on); $('stage').classList.toggle('shopping', on); if (!on) stage.over(null); else if (small()) $('hint').style.opacity = 0; list(); layout(); }
  /** pezzi uguali in una riga sola, dal piu' ingombrante; il lampadario in fondo */
  function list() {
    const run = ++invRun; if ($('inv').hidden) return; const all = [...stage.plan.items.filter(i => i.kind !== 'chaise'), ...stage.groups.map(g => g.userData.item).filter(i => i.kind === 'ceiling')], by = new Map(); for (const i of all) { const k = stage.name(i) + sizes(i, style); if (by.has(k)) by.get(k).push(i); else by.set(k, [i]); }
    const bulk = i => i.kind === 'ceiling' ? -1 : i.kind === 'rug' || i.kind === 'mat' ? 0 : i.w * i.d; stock = [...by.values()].sort((a, b) => bulk(b[0]) - bulk(a[0])); $('icount').textContent = all.length ? `${all.length} ${all.length === 1 ? 'pezzo' : 'pezzi'} in ${it(area(R.poly), 1)} m²` : 'La stanza è vuota. Con Aggiungi metti il primo arredo.';
    $('ilist').innerHTML = stock.map((l, n) => { const name = esc(stage.name(l[0])); return `<li data-n="${n}"><button class="pick" id="i-${n}"><canvas width="168" height="126" aria-hidden="true"></canvas><span><b>${name}${l.length > 1 ? ` × ${l.length}` : ''}</b><small>${l[0].kind === 'ceiling' ? 'Appeso al soffitto' : sizes(l[0], style)}</small></span></button><button class="solo" id="v-${n}" aria-label="Vedi in 3D: ${name}">Vedi in 3D</button></li>`; }).join(''); marked();
    // ritratti disegnati uno alla volta
    const queue = [...$('ilist').querySelectorAll('canvas')].map((cv, n) => [cv, stock[n][0]]), next = () => { if (run !== invRun || stage.mode === 'inspect') return; const q = queue.shift(); if (!q) return; face(q[1], q[0]); requestAnimationFrame(next); }; next();
  }
  function marked() { [...$('ilist').children].forEach((li, n) => { const on = !!stage.sel && !!stock[n] && stock[n].includes(stage.sel); li.classList.toggle('on', on); li.firstChild.setAttribute('aria-pressed', on); if (on && !$('inv').hidden) li.scrollIntoView({ block: 'nearest' }); }); }
  $('ilist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const l = stock[b.parentElement.dataset.n]; stage.over(null); if (b.className === 'solo') { open(l.includes(stage.sel) ? stage.sel : l[0]); return; } $('hint').style.opacity = 0; const i = l[0]; if (i.kind !== 'ceiling') stage.select(i); FX.open({ t: 'item', i }); });
  /** pavimento, pareti, luci...: raggiungibili dall'elenco e dal pannello Stanza */
  for (const box of ['iroom', 'rparts']) { $(box).innerHTML = ROOM_PARTS.map(([k, n]) => `<button id="${box}-${k}" data-p="${k}">${n}</button>`).join(''); $(box).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; side(null); if (mode !== 'walk' && !stage.edit) setEdit(true); stage.select(null); FX.open({ t: b.dataset.p, k: b.dataset.p === 'pareti' ? Math.max(0, stage.walls.findIndex((w, n) => w.visible && n === stage.plan.focal)) : undefined }); }); }
  $('ilist').addEventListener('pointerover', e => { const li = e.target.closest('li'); if (e.pointerType === 'mouse' && li) { const i = stock[li.dataset.n][0]; stage.over(i.kind === 'ceiling' ? null : i); } }); $('ilist').addEventListener('pointerleave', () => stage.over(null));
  $('einv').onclick = () => inv($('inv').hidden); $('iclose').onclick = () => { inv(false); $('einv').focus({ preventScroll: true }); };

  /* ---------- catalogo ---------- */
  let shopRun = 0;
  const MINE = belongings({ S, esc, say: t => hint(t), save: () => save('miei'), style: () => style, redraw: () => shop(true), place(set, name) {
    if (set.some(q => q.h + (q.up || 0) > room().h)) return hint(`${name}: è più alto della stanza.`); if (!stage.edit && mode !== 'walk') setEdit(true); const P = stage.plan; const at = findSpot(room(), P.items, () => set.map(q => ({ ...q }))); if (!at) return hint(`${name}: con le sue misure non c’è posto. Libera uno spazio e riprova.`);
    const tag = Date.now().toString(36); at.forEach((i, n) => { i.id = 'x' + tag + n; if (at.length > 1) i.g = tag; }); P.items.push(...at); stage.sel = at[0]; const w = walkable(room(), P.items).ok; keep(); shop(false); hint(w ? `${name}: ora è nella stanza. Trascina per spostare.` : `${name}: ora è nella stanza, ma il passaggio è diventato stretto.`);
  } });
  function shop(on) {
    if (on) { inv(false); FX.close(); } $('cat').hidden = !on; $('eadd').setAttribute('aria-expanded', on); $('stage').classList.toggle('shopping', on); layout(); const run = ++shopRun; if (!on) return; MINE.leave(); $('hint').style.opacity = 0;
    const [mine, rest] = listFor(S.type, use(), R.ver), apps = appliances(S.type, use(), R.ver), card = k => `<article><canvas data-k="${k}" width="168" height="126" aria-hidden="true"></canvas><b>${CATALOG[k][0]}</b><div>${CATALOG[k][1].map(([l], j) => `<button data-k="${k}" data-j="${j}" aria-label="Aggiungi ${CATALOG[k][0].toLowerCase()}, ${l}${/^[\d×]+$/.test(l) ? ' cm' : ''}">${l}</button>`).join('')}</div></article>`;
    const fit = new Set([...mine, ...rest, ...apps].map(k => ({ tubin: 'tub', laundry: 'washer' })[k] || k)), goods = OFF.prices.real(fit), good = ({ p, id }) => `<article class="real"><img data-g="${p.g}" alt=""><b>${esc(p.name)}</b><small>${esc([p.brand, [p.w, p.d, p.h].map(v => Math.round(v * 100)).join(' × ')].filter(Boolean).join(', '))}</small><button data-real="${esc(id)}" aria-label="Aggiungi ${esc(p.name)}">Aggiungi</button></article>`;
    const brands = goods.length ? `<h3>Prodotti dei marchi</h3>${goods.length > 8 ? '<input class="find" id="cfind" type="search" placeholder="Cerca nome o marca" aria-label="Cerca tra i prodotti dei marchi" autocomplete="off">' : ''}${goods.map(good).join('')}<button class="cwide" data-refit>Usa questi prodotti al posto dei mobili di esempio</button>` : '';
    $('clist').innerHTML = `${brands}<h3>Per questa stanza</h3>${mine.map(card).join('')}${MINE.list()}<h3 id="capp">Elettrodomestici</h3>${apps.map(card).join('')}<h3>Clima</h3>${climate(use(), R.ver).map(card).join('')}${rest.length ? `<h3>Altri arredi</h3>${rest.map(card).join('')}` : ''}`; $('clist').insertAdjacentHTML('beforeend', '<button class="cwide" data-brands>Cataloghi dei marchi</button>'); portraits($('clist')); $('clist').parentElement.scrollTop = 0;
    // ritratti disegnati uno alla volta, nello stile scelto
    const queue = [...$('clist').querySelectorAll('canvas')], next = () => { if (run !== shopRun) return; const cv = queue.shift(); if (!cv) return; const k = cv.dataset.k, id = style.key + k, l = CATALOG[k][1]; if (!faces.has(id)) { const c = document.createElement('canvas'); stage.thumb(l[Math.floor(l.length / 2)][1](), c); faces.set(id, c); } const c = faces.get(id); cv.width = c.width; cv.height = c.height; if (c.width) cv.getContext('2d').drawImage(c, 0, 0); requestAnimationFrame(next); }; next();
  }
  $('eadd').onclick = () => { const on = $('cat').hidden; shop(on); if (!on && !small()) inv(true); }; $('cclose').onclick = () => { shop(false); if (!small()) inv(true); $('eadd').focus({ preventScroll: true }); };
  $('clist').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (MINE.busy || 'nuovo' in b.dataset || b.dataset.mio || b.dataset.miov) { MINE.click(b); return; } if (b.dataset.real) return bring(b.dataset.real); if ('refit' in b.dataset) return refit(); if ('brands' in b.dataset) { shop(false); return BRAND.open(); } if (CATALOG[b.dataset.k][2] === 'c') { clima(b.dataset.k, +b.dataset.j); if (small()) shop(false); return; } const [name, sizes] = CATALOG[b.dataset.k], P = stage.plan, set = findSpot(room(), P.items, sizes[+b.dataset.j][1]); if (!set) { hint(`${name}: in questa misura non c’è posto. Prova più piccolo o libera uno spazio.`); if (small()) shop(false); return; }
    const tag = Date.now().toString(36); set.forEach((i, n) => { i.id = 'x' + tag + n; if (set.length > 1) i.g = tag; }); P.items.push(...set); stage.sel = set[0]; const w = walkable(room(), P.items).ok; keep(); if (small()) shop(false); hint(w ? `${name}: ora è nella stanza. Trascina per spostare.` : `${name}: ora è nella stanza, ma il passaggio è diventato stretto.`);
  });
  $('clist').addEventListener('submit', e => { e.preventDefault(); MINE.submit(); }); $('clist').addEventListener('change', e => { if (e.target.type === 'file') { MINE.file(e.target); e.target.value = ''; } });
  $('clist').addEventListener('input', e => { if (MINE.busy && e.target.type !== 'file') return MINE.input(e.target); if (e.target.id !== 'cfind') return; const t = e.target.value.toLowerCase().trim(); for (const a of $('clist').querySelectorAll('.real')) a.hidden = !!t && !a.textContent.toLowerCase().includes(t); });
  /** un modello arrivato dopo prende il posto del pezzo di esempio */
  let late = 0, lost = 0; addEventListener('modello', e => { if (!e.detail.ok) return; clearTimeout(late); late = setTimeout(async () => { if (SITE && SITE.on) return; if (HOUSE) await rebuild(); else { const sel = stage.sel; still(dress(stage.plan)); if (sel) stage.select(sel); } if (piece) stage.inspect(piece, true); }, 60); });
  $('cempty').onclick = () => { stage.plan.items = stage.plan.items.filter(isFix); stage.sel = null; if (!work) R.mine.items = stage.plan.items; else work.items = stage.plan.items; keep(); hint('Stanza vuota. Con Annulla tornano tutti i mobili.'); };
  $('move-b').onclick = () => { setEdit(true); inv(true); }; $('edone').onclick = () => { setEdit(false); $('move-b').focus({ preventScroll: true }); }; $('erot').onclick = rotate; $('edel').onclick = remove; for (const [id, k] of [['m-orbit', 1], ['m-walk', 2], ['m-top', 3], ['m-home', 0], ['d-style', 'S'], ['d-plan', 'D'], ['move-b', 'A'], ['meas-b', 'M'], ['d-dos', 'P']]) { $(id).title = `${$(id).title || $(id).getAttribute('aria-label') || $(id).textContent.trim()} (tasto ${k})`; $(id).setAttribute('aria-keyshortcuts', k); }
  $('eundo').onclick = $('wundo').onclick = $('p-undo').onclick = undo; $('p-redo').onclick = redo2;
  $('ereset').onclick = () => { const from = R.mine && R.mine.from; R.mine = null; R.pick = null; R.look = null; FX.close(); compute(); const p = plans.find(q => q.name === from); if (p) { R.pick = p.id; R.arch = p.arch; } show(false, true); cards(); planSvg(); save(); hint('Sei tornato alla proposta di partenza, come da stile.'); };

  /* ---------- tipo di stanza ---------- */
  function rooms() {
    levels();
    const N = names(); $('rooms').innerHTML = [...N].map(([id, n]) => `<button id="room-${esc(id)}" data-room="${esc(id)}" aria-pressed="${id === S.cur}">${esc(n)}</button>`).join(''); $('stage').classList.toggle('planned', !!S.home); $('usech').hidden = !S.home; $('uses').innerHTML = Object.entries(USES).map(([k, u]) => `<button id="u-${k}" data-use="${k}" aria-pressed="${k === use()}" style="--c:${u.c}"><i></i>${u.n}</button>`).join('');
    $('walls-b').textContent = S.home ? 'Muri, porte e finestre sulla planimetria' : 'Muri, porte e finestre sulla pianta'; for (const b of document.querySelectorAll('#rparts [data-p], #iroom [data-p]')) b.hidden = !partFits(b.dataset.p, use(), R); $('verh').hidden = use() !== 'balcone'; for (const b of $('verh').querySelectorAll('button')) b.setAttribute('aria-pressed', !!R.ver === (b.dataset.v === '1')); const n = N.get(S.cur); $('stage').setAttribute('aria-label', n + ' in 3D'); $('view').setAttribute('aria-label', `Vista 3D: ${n.toLowerCase()}. Usa le frecce per ruotare o camminare.`); }
  function change(id) { save(); S.cur = id; R = S.rooms[id]; S.type = USES[use()].e; last = snap(); rooms(); if (!S.home) apart(); sync(); pals(); if (MIA) editor(); }
  $('rooms').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.room === S.cur) return; if (!$('walls').hidden) { ED.close(); $('walls').hidden = true; $('stage').classList.remove('walls'); } setEdit(false); if (piece) close(); clearTimeout(deb); change(b.dataset.room); wait(() => { compute(); if (mode === 'walk') setMode('orbit'); stage.flown = false; show(); cards(); planSvg(); save(); }); $('room-' + S.cur).focus({ preventScroll: true }); });
  /** la stanza cambia tipo: arredi e proposte si adeguano; gli arredi fatti a mano per il tipo di prima restano da parte */
  function retype(u) {
    if (u === use()) return; const old = use(); R.kept = R.kept || {}; if (R.mine && R.mine.items.length) R.kept[old] = R.mine; R.mine = R.kept[u] || { from: 'Stanza vuota', focal: 0, items: [] }; delete R.kept[u]; const had = R.pick !== 'mine'; R.type = u; R.arch = null; R.pick = had ? null : 'mine'; if (R.name && Object.values(USES).some(q => R.name.toLowerCase().includes(q.n.toLowerCase()))) delete R.name;
    fold(unfold(S), S); S.type = USES[u].e; past[S.cur] = []; last = snap(); rooms(); sync(); pals(); wait(() => { compute(); show(false); cards(); planSvg(); save(); }); hint(`Ora è ${{ camera: 'una camera', cucina: 'una cucina', lavanderia: 'una lavanderia', studio: 'uno studio', ingresso: 'un ingresso' }[u] || 'un ' + USES[u].n.toLowerCase()}: proposte e catalogo si sono adeguati.`);
  }
  /** chiude o riapre il balcone con le vetrate */
  function veranda(on) { if (!!R.ver === on) return; if (on) R.ver = 1; else delete R.ver; rooms(); clearTimeout(deb); const back = FX.target; if (piece) close(); compute(); show(true); cards(); planSvg(); save(); if (back && back.t === 'balcone') FX.open({ t: 'balcone' }); hint(on ? 'Balcone chiuso con la veranda: vetrate, copertura e arredi da interno.' : 'Balcone di nuovo aperto, con la sua ringhiera.'); }
  /** forma del soffitto: piano, una falda o due */
  function roofing(q, live) { if (q && q.t) R.tetto = q; else delete R.tetto; rooms(); clearTimeout(deb); compute(); show(true); planSvg(); save('tetto'); if (!live) { cards(); const n = R.mine && R.pick === 'mine' ? R.mine.items.filter(i => why(room(), [], i) === 'soffitto').length : 0; if (n) hint(`${n > 1 ? n + ' arredi sono' : 'Un arredo è'} troppo alti per la falda: spostali verso il lato alto.`.replace('Un arredo è troppo alti', 'Un arredo è troppo alto').replace('spostali', n > 1 ? 'spostali' : 'spostalo')); } }
  $('verh').addEventListener('click', e => { const b = e.target.closest('button'); if (b) veranda(b.dataset.v === '1'); });
  $('uses').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { retype(b.dataset.use); $('u-' + b.dataset.use).focus({ preventScroll: true }); } });

  /* ---------- stile ---------- */
  let FAM = STYLES.find(s => s.id === S.style).fam, MIA = null, SLOT = 'wall';
  const flat = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-’']/g, ' ').trim(), WORDS = STYLES.map(s => flat(`${s.name}, ${s.aka || ''}, ${s.text}`));
  const info = () => ({ area: area(R.poly), glass: windowsOf(room()).reduce((a, o) => a + o.width * glazing(room(), o).h, 0) });
  /** nella stanza c'e' qualcosa scelto a mano, che un cambio di stile non tocca */
  const own = i => i.model || i.mats || i.cols || i.top || i.plain, handmade = () => !!(R.look && Object.keys(R.look).length) || !!(R.mine && current() === R.mine && R.mine.items.some(own));
  $('sclean').onclick = () => { R.look = null; S.finishes = {}; if (R.mine) for (const i of R.mine.items) if (!isFix(i)) for (const k of ['model', 'mats', 'cols', 'top', 'plain']) delete i[k]; compute(); show(false, true); styles(); save(); hint('Tutto è tornato come da stile. I mobili restano dove li hai messi.'); };
  function styles() {
    const q = flat($('sfind').value), odd = q.length > 3 && NOT_STYLES.find(([r]) => r.test(q)), found = odd ? STYLES.filter(s => odd[2].includes(s.id)) : q ? STYLES.filter((s, i) => WORDS[i].includes(q)) : STYLES.filter(s => s.fam === FAM), cur = STYLES.find(s => s.id === S.style);
    $('fams').innerHTML = FAMILIES.map(([id, n]) => `<button id="fam-${id}" data-id="${id}" aria-pressed="${!q && id === FAM}">${n}</button>`).join('');
    $('styles').innerHTML = found.map(s => `<button id="s-${s.id}" data-id="${s.id}" aria-pressed="${s.id === S.style}" title="${esc(s.text)}"><img src="img/stanza-${s.id}.webp" alt="" width="400" height="280" loading="lazy">${esc(s.name)}</button>`).join('');
    $('sfound').textContent = odd ? odd[1] : q && !found.length ? 'Nessuno stile con questo nome. Prova con un’epoca, un paese o una parola come “legno” o “anni 70”.' : ''; $('sfound').hidden = !$('sfound').textContent;
    $('sabout').innerHTML = `<b>${esc(cur.name)}.</b> ${esc(cur.text)}`; $('scustom').hidden = !handmade(); pals();
  }
  const dots = l => `<span>${l.map(c => `<i style="background:${c}"></i>`).join('')}</span>`;
  /** consigli su una palette; `go` applica il ritocco proposto */
  const verdict = a => `<b>${['Funziona bene', 'Quasi: basta un ritocco', 'Combinazione audace'][a.level]}</b>${a.care.map((c, i) => `<p>${esc(c.text)}</p><button data-fix="${i}">${esc(c.label)}</button>`).join('')}${a.good.length ? `<ul>${a.good.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}`;
  let tips = null;
  function pals() {
    const st = resolve(S.style, S.pal), fit = p => advise(S.type, tones(resolve(S.style, p), S.type), info()), row = (id, p, name, d) => { const ok = !fit(p).level; return `<button id="${id}" data-p="${p}" aria-pressed="${p === S.pal}"${ok ? ` class="ok" aria-label="${esc(name)}, adatta per ${inn()}"` : ''}>${dots(d)}${esc(name)}</button>`; };
    $('pals').innerHTML = STYLES.find(s => s.id === S.style).palettes.map((p, i) => row('c-' + i, i, p.name, p.dots)).join('') + S.own.map(o => row('c-' + o.id, o.id, o.name, [o.wall, o.main, o.accent])).join(''); $('paln').textContent = `Con la spunta, le più adatte per ${inn()}.`;
    $('mnew').textContent = st.own ? 'Modifica la tua palette' : 'Crea la tua palette'; $('madd').hidden = !st.own; tips = fit(S.pal); $('paladv').innerHTML = verdict(tips);
  }
  let veils = 0; const wait = f => { const me = ++veils, off = () => setTimeout(() => { if (me === veils) $('veil').classList.remove('on'); }, 40); $('veil').classList.add('on'); setTimeout(async () => { try { await f(); } finally { off(); } }, 170); };
  /** ridipinge la stanza senza cambiare disposizione ne' inquadratura */
  let brush; const repaint = (now) => { clearTimeout(brush); brush = setTimeout(() => { const p = current().id; compute(); R.pick = p; const again = piece && piece.kind; show(false, true); cards(); save(); if (again) { const i = pieces().find(q => q.kind === again); if (i) open(i); } }, now ? 0 : 70); };
  $('fams').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; FAM = b.dataset.id; $('sfind').value = ''; styles(); $('styles').scrollLeft = 0; $('fam-' + FAM).focus({ preventScroll: true }); $('fam-' + FAM).scrollIntoView({ block: 'nearest', inline: 'center' }); });
  $('sfind').addEventListener('input', styles);
  $('styles').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.id === S.style) return; S.style = b.dataset.id; FAM = STYLES.find(s => s.id === S.style).fam; if (typeof S.pal !== 'string') S.pal = 0; if (R.pick !== 'mine') R.pick = null; const y = $('styles').scrollLeft; styles(); $('styles').scrollLeft = y; $('s-' + S.style).focus({ preventScroll: true }); wait(() => { compute(); if (piece) close(); show(); cards(); planSvg(); if (mode === 'walk') stage.go('walk'); save(); }); });
  $('pals').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.p, p = S.own.some(o => o.id === v) ? v : +v; if (p === S.pal) return; S.pal = p; pals(); $('c-' + S.pal).focus({ preventScroll: true }); wait(() => repaint(true)); });

  /* ---------- la palette di chi usa il sito ---------- */
  const SLOTS = [['wall', 'Pareti', 'circa 60%'], ['main', 'Arredi', 'circa 30%'], ['accent', 'Accento', 'circa 10%'], ['wood', 'Legno', 'mobili']];
  const HELP = { wall: 'Il colore che occupa più spazio: di solito è chiaro e tranquillo.', main: { soggiorno: 'Divano e tende: il colore che dà il carattere.', cucina: 'Le ante della cucina: il colore che dà il carattere.', camera: 'Letto, armadio e tende: il colore che dà il carattere.', bagno: 'Mobile lavabo e rivestimenti: il colore che dà il carattere.' }, accent: 'Poltrone, cuscini, quadri e tappeto. I primi sono calcolati sul colore degli arredi, dal più quieto al più deciso.', wood: 'Tavoli, contenitori e cornici. Il pavimento resta quello dello stile.' };
  /** nuova palette, partendo da quella che si sta guardando */
  function create(fix) { const t = tones(style = resolve(S.style, S.pal), S.type), n = S.own.length + 1; const o = { id: 'u' + Date.now().toString(36), name: fix ? `${style.palette} addolcita` : n > 1 ? `La mia palette ${n}` : 'La mia palette', wall: t.wall, main: style.mats.body[1], accent: t.accent, wood: t.wood, tone: 1, ...fix }; if (!fix && (S.type === 'cucina' || S.type === 'bagno') && style.mats.front[0] === 'lacquer') o.main = t.main; if (S.own.length > 7) S.own.shift(); S.own.push(o); S.pal = o.id; return o; }
  const mineTips = () => advise(S.type, { ...MIA, back: S.type === 'cucina' || S.type === 'bagno' || !MIA.tone ? MIA.wall : tones(resolve(S.style, S.pal)).back }, info());
  function edit(o) { MIA = o; $('slist').hidden = !!o; $('mia').hidden = !o; $('stitle').textContent = o ? 'La tua palette' : TITLE.style; $('sbody').scrollTop = 0; if (o) { SLOT = 'wall'; editor(); } else styles(); layout(); }
  function editor() {
    const at = MIA[SLOT], [ok, rest] = shades(SLOT, S.type, MIA.main), M = SLOT === 'accent' ? matches(MIA.main) : [], sw = (c, i, n) => `<button id="w-${n}${i}" data-c="${c}" style="--c:${c}" aria-pressed="${c === at}" aria-label="${M[i] && n === 'a' ? M[i][0] + ', ' : ''}${hue(c)}" title="${M[i] && n === 'a' ? M[i][0] : hue(c)}"></button>`;
    if (document.activeElement !== $('mname')) $('mname').value = MIA.name;
    $('midea').innerHTML = IDEAS[S.type].map(([n, ...c], i) => `<button id="k-${i}" data-i="${i}" aria-pressed="${['wall', 'main', 'accent', 'wood'].every((k, j) => MIA[k] === c[j])}">${dots(c)}${n}</button>`).join(''); $('mideal').textContent = `Idee per ${inn()}`;
    $('mslots').innerHTML = SLOTS.map(([k, n, s]) => `<button id="t-${k}" data-k="${k}" aria-pressed="${k === SLOT}"><i style="background:${MIA[k]}"></i>${n}<small>${s}</small></button>`).join('');
    $('mhelp').textContent = HELP[SLOT][S.type] || HELP[SLOT]; $('mtone').hidden = SLOT !== 'wall' || S.type === 'cucina'; for (const b of $('mtone').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.t === MIA.tone);
    $('msw').innerHTML = (rest.length ? `<p class="lab">${SLOT === 'accent' ? 'Abbinati agli arredi' : `Consigliati per ${inn()}`}</p>` : '') + `<div class="sw">${ok.map((c, i) => sw(c, i, 'a')).join('')}</div>` + (rest.length ? `<p class="lab">Altri colori</p><div class="sw">${rest.map((c, i) => sw(c, i, 'b')).join('')}</div>` : ''); $('mfree').value = at; $('mfreeb').style.setProperty('--c', at); $('mfreen').textContent = [...ok, ...rest].includes(at) ? 'Scegli un altro colore' : `Colore scelto da te: ${hue(at)}`;
    tips = mineTips(); $('madv').innerHTML = verdict(tips); $('mstat').className = tips.level ? '' : 'ok'; $('mstat').textContent = tips.level ? 'Un consiglio su questi colori' : 'Funziona bene insieme';
  }
  const mia = (set, id) => { Object.assign(MIA, set); if ('main' in set && !('back' in set)) delete MIA.back; editor(); if (id) $(id)?.focus({ preventScroll: true }); repaint(); };
  $('mnew').onclick = () => { const o = S.own.find(q => q.id === S.pal) || create(); edit(o); repaint(); $('mback').focus({ preventScroll: true }); }; $('madd').onclick = () => { edit(create()); repaint(); $('mback').focus({ preventScroll: true }); };
  $('mback').onclick = $('mdone').onclick = () => { edit(null); $('mnew').focus({ preventScroll: true }); };
  const tab = t => { for (const b of $('stabs').children) b.setAttribute('aria-pressed', b.dataset.t === t); $('stab-s').hidden = t !== 's'; $('stab-c').hidden = t !== 'c'; $('sbody').scrollTop = 0; layout(); }; $('stabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) tab(b.dataset.t); });
  $('mstat').onclick = () => $('madv').scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  $('mdel').onclick = () => { S.own = S.own.filter(o => o !== MIA); S.pal = 0; edit(null); repaint(); $('mnew').focus({ preventScroll: true }); };
  $('mname').addEventListener('input', () => { MIA.name = $('mname').value.trim().slice(0, 28) || 'La mia palette'; style = resolve(S.style, S.pal); facts(current()); save(); });
  $('midea').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { const [n, wall, main, accent, wood] = IDEAS[S.type][b.dataset.i]; mia({ wall, main, accent, wood, tone: 1, ...(/^La mia palette/.test(MIA.name) || Object.values(IDEAS).flat().some(q => q[0] === MIA.name) ? { name: n } : {}) }, b.id); } });
  $('mslots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { SLOT = b.dataset.k; editor(); $(b.id).focus({ preventScroll: true }); } });
  $('mtone').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mia({ tone: +b.dataset.t }); });
  $('msw').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mia({ [SLOT]: b.dataset.c }, b.id); });
  $('mfree').addEventListener('change', () => mia({ [SLOT]: $('mfree').value.toLowerCase() })); $('mfree').addEventListener('input', () => $('mfreeb').style.setProperty('--c', $('mfree').value));
  $('madv').addEventListener('click', e => { const b = e.target.closest('[data-fix]'); if (b) { mia({ ...tips.care[b.dataset.fix].fix }); $('madv').querySelector('b').setAttribute('tabindex', -1); $('madv').querySelector('b').focus({ preventScroll: true }); } });
  $('paladv').addEventListener('click', e => { const b = e.target.closest('[data-fix]'); if (!b) return; const f = tips.care[b.dataset.fix].fix, o = S.own.find(q => q.id === S.pal); if (o) Object.assign(o, f); else create(f); pals(); repaint(); });

  /* ---------- viste ---------- */
  const HINT = { orbit: guest ? 'Trascina per girare intorno. Tocca un mobile per vederlo da vicino.' : 'Trascina per girare intorno. Tocca un mobile, una parete o il pavimento per cambiarli.', walk: 'Trascina per guardarti intorno, tocca il pavimento o usa le frecce per camminare.', top: guest ? 'Vista in pianta.' : 'Vista in pianta. Tocca un mobile per cambiarlo.' };
  function hint(t) { const h = $('hint'); h.textContent = t; h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { h.style.opacity = 0; }, 9000); }
  /** tutta la casa: le stanze insieme, in miniatura */
  const outdoors = l => { const v = l.filter(r => r.ver).length, b = l.length - v; return [b && (b > 1 ? 'balconi' : 'balcone'), v && (v > 1 ? 'verande' : 'veranda')].filter(Boolean).join(' e '); };
  function facts2() { out2(); const l = Object.entries(S.rooms), IN = l.filter(([id, r]) => useOf(id, r) !== 'balcone'), sum = q => it(q.reduce((a, [, r]) => a + area(r.poly), 0), 1), out = l.filter(q => !IN.includes(q)), bare = l.filter(([, r]) => r.pick === 'mine' && r.mine && !r.mine.items.length).length; $('hb-fill').hidden = !bare || !!guest; $('hb-fill').textContent = bare === l.length ? 'Arreda tutta la casa' : 'Arreda le stanze vuote'; $('pname').textContent = (S.info || {}).name || 'La casa'; const whole = S.levels && PL.rooms(S).filter(([id, r]) => useOf(id, r) !== 'balcone'); $('ptext').textContent = guest ? 'Tocca una stanza per entrarci.' : bare === l.length ? 'Le stanze sono pronte, vuote e in misura.' : 'Tutti gli ambienti, con gli arredi scelti.'; $('pfacts').textContent = `${whole ? PL.list(S).find(l => l.id === S.levels.at).name + ': ' : ''}${IN.length} ${IN.length === 1 ? 'stanza' : 'stanze'}, ${sum(IN)}\u00a0m²${out.length ? ` più ${sum(out)}\u00a0m² di ${outdoors(out.map(q => q[1]))}` : ''}${whole ? `. In tutto ${it(whole.reduce((a, [, r]) => a + area(r.poly), 0), 1)}\u00a0m² su ${PL.list(S).length} piani` : ''}.${small() || innerHeight < 520 ? '' : ` ${style.name}, palette ${style.palette}.`}`; }
  /** le stanze come le vuole il 3D, il dossier e l'elenco: misure, disposizione scelta, stile, aspetto. `ids`: quali */
  function gather(ids, away) {
    const T0 = S.cur, R0 = R, N = names(), list = ids.map(id => { S.cur = id; R = S.rooms[id]; S.type = USES[use()].e; const rm = room(); compute(); const p = dress(structuredClone(current())); return { id, name: N.get(id), type: S.type, use: use(), at: S.home && R.at, room: rm, plan: p, style, look: structuredClone(R.look || {}), photo: id => (S.photos || {})[id] }; });
    S.cur = T0; R = R0; S.type = USES[use()].e; if (!away) compute(); return list;
  }
  /** disegni CAD: la casa intera, oppure un file per ogni stanza singola. In metri, un livello per ogni cosa */
  function cad(ids, C) { const d = project(ids), N = names(), slug = t => t.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-').toLowerCase(); for (const q of d.rooms) q.gaps = new Map(q.plan.items.filter(i => i.kind === 'kitchen').map(i => [i, []])); if (S.levels) return PL.each(S, () => Object.assign(unfold(S), { names: names() })).map(l => { const own = d.rooms.filter(q => l.v.rooms.some(r => r.id === q.id)); return own.length && [`${slug(l.name)}-metri.dxf`, C.plan(l.v, own, l.v.names)]; }).filter(Boolean); return S.home ? [['pianta-metri.dxf', C.plan(d.P, d.rooms, N)]] : d.rooms.map(q => [`${slug(q.name)}-metri.dxf`, C.plan(C.alone(q), [{ ...q, at: null }], N)]); }
  const project = ids => { if (!S.levels) return { rooms: gather(ids), P: S.home ? Object.assign(unfold(S), { names: names() }) : null, ...S.fuori && { fuori: S.fuori, S }, style: resolve(S.style, S.pal) };
    const N = PL.names(S), floors = PL.each(S, () => { const l = Object.keys(S.rooms).filter(id => ids.includes(id)); return l.length && { ids: l, P: unfold(S), rooms: gather(l, true) }; }).filter(l => l.v).map(l => ({ name: l.name, ...l.v })); compute(); for (const l of floors) for (const q of l.rooms) { q.short = q.name; q.name = N.get(q.id); q.floor = l.name; q.P = l.P; } for (const l of floors) l.P.names = new Map(l.rooms.map(q => [q.id, q.short]));
    return { rooms: floors.flatMap(l => l.rooms), P: floors[0].P, floors: floors.length > 1 ? floors : null, ...S.fuori && { fuori: S.fuori, S }, style: resolve(S.style, S.pal) }; };
  /** la casa del sito: un trilocale (un bilocale sugli schermi piccoli) arredato dallo stesso motore, senza toccare il progetto aperto */
  async function sample(id, few, alive) {
    let T = null; const within = f => { const keep = { ...S }, R0 = R, wipe = () => { for (const k of Object.keys(S)) delete S[k]; }; wipe(); try { Object.assign(S, T || ready({ style: id })); if (!T) { S.rooms = {}; delete S.home; fold(starter(few ? 1 : 2), S); for (const r of Object.values(S.rooms)) { clean(r); if (r.pick === 'mine') { r.pick = null; r.arch = null; } } S.cur = Object.keys(S.rooms)[0]; } R = S.rooms[S.cur]; S.type = USES[use()].e; const v = f(); T = { ...S }; return v; }
      finally { wipe(); Object.assign(S, keep); R = R0; rk = ''; S.type = USES[use()].e; } }, out = []; for (const k of within(everywhere)) { await new Promise(r => setTimeout(r, 0)); if (!alive()) break; out.push(...within(() => gather([k], true)).map(q => ({ ...q, m2: area(q.room.poly) }))); } compute(); return out;
  }
  const everywhere = () => S.home ? Object.keys(S.rooms) : FOUR.filter(id => S.rooms[id]);
  /** la casa in 3D, una stanza alla volta; se nel frattempo si cambia idea il lavoro si ferma */
  let hjob = 0; const rebuild = async () => { if (!HOUSE) return false; const me = ++hjob; return stage.setHouseSoft(gather(everywhere()), () => HOUSE && me === hjob); };
  function labels(l) {
    if (S.home) return tags(l); const box = $('hlabs'), mid = l.flatMap(q => q.low).reduce((a, p, _, A) => a + p[1] / A.length, 0), q4 = stage.free4;
    if (box.children.length !== l.length) box.innerHTML = l.map(q => `<button id="h-${q.id}" data-v="${q.id}"><b>${nameOf(q.id)}</b><small>${it(area(S.rooms[q.id].poly), 1)}\u00a0m²</small></button>`).join('');
    l.forEach((q, n) => { const b = box.children[n], up = q.low.reduce((a, p) => a + p[1], 0) / q.low.length < mid - 20, p = up ? q.high.reduce((a, c) => c[1] < a[1] ? c : a) : q.low.reduce((a, c) => c[1] > a[1] ? c : a), w = b.offsetWidth, h = b.offsetHeight; b.style.transform = `translate(${Math.round(clamp(p[0] - w / 2, 8, stage.W - w - 8))}px,${Math.round(clamp(up ? p[1] - h - 4 : p[1] + 6, q4.t - 20, stage.H - h - (stage.H < 520 ? 8 : 100)))}px)`; });
  }
  /** etichette al centro delle stanze; se due si coprono, quella della stanza piccola si sposta o si nasconde */
  function tags(l) {
    l = l.filter(q => S.rooms[q.id]);     const box = $('hlabs'), N = names(); if (box.children.length !== l.length || box.dataset.k !== [...N].join()) { box.dataset.k = [...N].join(); box.innerHTML = l.map(q => { const a = area(S.rooms[q.id].poly); return `<button id="h-${q.id}" data-v="${q.id}"${a < 7 ? ' class="tiny"' : ''}><b>${esc(N.get(q.id))}</b><small>${it(a, 1)}\u00a0m²</small></button>`; }).join(''); }
    const done = [], b4 = stage.free4, big = l.map((q, n) => [q, box.children[n]]).sort((a, b) => area(S.rooms[b[0].id].poly) - area(S.rooms[a[0].id].poly)); for (const [q, b] of big) { b.classList.toggle('tiny', area(S.rooms[q.id].poly) < 7); let w = b.offsetWidth, h = b.offsetHeight; const hit = (x, y) => done.some(r => x < r[0] + r[2] + 3 && x + w + 3 > r[0] && y < r[1] + r[3] + 3 && y + h + 3 > r[1]); let at = null; if (hit(q.mid[0] - w / 2, q.mid[1] - h / 2)) { b.classList.add('tiny'); w = b.offsetWidth; h = b.offsetHeight; } for (const [ex, ey] of [[0, 0], [0, h * 0.4], [0, -h * 0.4], [w * 0.3, 0], [-w * 0.3, 0], [0, h * 0.8], [0, -h * 0.8], [w * 0.6, 0], [-w * 0.6, 0], [0, h * 1.5], [0, -h * 1.5]]) { const x = clamp(q.mid[0] - w / 2 + ex, 8, stage.W - w - 8), y = clamp(q.mid[1] - h / 2 + ey, b4.t - 30, stage.H - h - 8); if (!hit(x, y)) { at = [x, y]; break; } } b.style.visibility = at ? '' : 'hidden'; if (at) { done.push([...at, w, h]); b.style.transform = `translate(${Math.round(at[0])}px,${Math.round(at[1])}px)`; } }
  }
  function house(on) { HOUSE = on; $('stage').classList.toggle('house', on); $('m-home').setAttribute('aria-pressed', on); $('hlabs').hidden = !on; $('view').setAttribute('aria-label', on ? 'Vista 3D di tutta la casa. Usa le frecce per ruotare.' : `Vista 3D: ${nameOf(S.cur)}. Usa le frecce per ruotare o camminare.`); if (!on) { hjob++; clearTimeout(hdeb); $('hlabs').innerHTML = ''; stage.dropHouse(); } }
  function goHome(rise) {
    if (HOUSE) return; if (!$('walls').hidden) $('wdone').click(); setEdit(false); FX.close(); if (piece) close(); side(null); tip(null); save();
    wait(async () => { for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', false); mode = 'orbit'; $('stage').classList.remove('walk'); house(true); facts2(); if (!await rebuild()) return; if (DEBUT) { DEBUT = 0; OUT.open(); return; } layout(); stage.flown = false; stage.go('house', 1600); if (rise === true) stage.raise(); hint('Tocca una stanza per entrarci. Trascina per girare intorno alla casa.'); ready4(); });
  }
  /** la casa vista da fuori, con il suo terreno; `DEBUT`: una casa indipendente appena nata si apre da qui */
  let DEBUT = 0; OUT = fuoriCasa({ get S() { return S; }, stage, esc, it, guest: !!guest, small, layout: n => { layout(n); WAY.look(); }, save: () => save(), say: hint, plan: () => plan(), name: () => OFF.title().toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'casa', download: (n, b) => OFF.save(n, b), done: () => { $('hint').style.opacity = 0; stage.mode = 'house'; layout(); stage.flown = false; stage.go('house', 1200); out2(); } });
  const out2 = () => { const b = $('hb-out'); b.hidden = guest && !S.fuori; b.querySelector('span').textContent = S.fuori ? 'Fuori e giardino' : 'Vista da fuori'; }; $('hb-out').onclick = () => { if (!HOUSE) return; side(null); hint(''); $('hint').style.opacity = 0; OUT.open(); };
  /** dalla casa a una stanza */
  function enter(t, m = 'orbit') { if (!HOUSE) return; side(null); if (t !== S.cur) change(t); wait(() => { house(false); stage.mode = mode = 'orbit'; stage.flown = false; compute(); show(false); cards(); planSvg(); save(); setMode(m); }); }
  $('m-home').onclick = () => HOUSE ? enter(S.cur) : goHome(); $('hlabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) enter(b.dataset.v); });
  function setMode(m) { if (HOUSE) return enter(S.cur, m); FX.close(); if (m === 'walk') setEdit(false); mode = m; for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === m); $('stage').classList.toggle('walk', m === 'walk'); if (m === 'walk') { $('veil').classList.add('on'); setTimeout(() => { stage.go(m); setTimeout(() => $('veil').classList.remove('on'), 60); }, 230); } else { layout(); stage.go(m); } if (!stage.edit) hint(HINT[m]); }
  for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => setMode(b.dataset.mode);
  /** momento della giornata: 'giorno', 'tramonto' o 'notte' (true e false restano validi per notte e giorno) */
  function light(v) { const t = v === true ? 'notte' : v || 'giorno', w = S.time !== t; S.time = t; S.night = t === 'notte'; for (const b of $('daytime').children) b.setAttribute('aria-pressed', b.dataset.v === t); stage.dusk = t === 'tramonto'; stage.setNight(S.night); OUT?.light(); if (w) save(); }
  $('daytime').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { light(b.dataset.v); if (FX.target) FX.refresh(); } });
  function tip(i, e) { const t = $('tip'), name = i && i.key ? ({ mirror: 'Specchio', lamp: 'Applique' }[i.type] || 'Quadro') : i && stage.name(i) + (stage.sel ? ', ' + sizes(i, style) : ''); // senza un pezzo scelto le misure sono gia' disegnate sul mobile
     t.hidden = !name; if (name) { const b = $('stage').getBoundingClientRect(); t.textContent = name; t.style.left = Math.min(e.clientX - b.left, b.width - t.offsetWidth - 24) + 'px'; t.style.top = Math.min(e.clientY - b.top, b.height - 50) + 'px'; } }

  /* ---------- scheda del mobile ---------- */
  const pieces = () => { const seen = new Set(); return stage.groups.map(g => g.userData.item).filter(i => { const k = i.kind + i.w; if (seen.has(k)) return false; seen.add(k); return true; }); };
  function open(i) { piece = i; $('veil').classList.add('on'); tip(null); setTimeout(() => { card(stage.inspect(i)); $('stage').classList.add('inspect'); $('card').hidden = false; $('cback').focus({ preventScroll: true }); setTimeout(() => $('veil').classList.remove('on'), 50); }, 200); }
  function card(d) {
    $('cmove').hidden = !!step3 || !!guest; $('cname').textContent = d.name; $('cmat').textContent = d.mats; $('cw').textContent = Math.round(d.w * 100) + ' cm'; $('cd').textContent = Math.round(d.d * 100) + ' cm'; $('ch').textContent = Math.round(d.h * 100) + ' cm'; const pr = piece && OFF.prices.card(piece); $('cprod').innerHTML = pr || ''; $('cprod').hidden = !pr;
  }
  /** l'arredo nella propria casa, con la fotocamera del telefono */
  /** che cosa e' aperto adesso, dal piu' vicino al piu' lontano: serve al pulsante Indietro, a Esc e al tasto Indietro del browser */
  const inside = () => piece || !$('walls').hidden || FX.target || !$('cat').hidden || stage.edit || MIA || SIDE || OUT?.on && (OUT.tab || OUT.view !== 'tre' || OUT.asking);
  function path() {
    const P = [], add = (on, t, f, n = 1) => { if (on) for (let i = 0; i < n; i++) P.push([t, f]); }, D = [...document.querySelectorAll('dialog[open]')].pop(), box = document.querySelector('.arbox:not([hidden])'), say = document.querySelector('#par:not([hidden])');
    if (D) { const b = D.querySelector('[data-indietro]'); add(1, 'Indietro', () => b ? b.click() : D.close(), b ? 2 : 1); } add(box, 'Chiudi', () => box.querySelector('[data-x]').click()); add(say, 'Chiudi', () => SAID.close());
    add(BRAND.on, 'Indietro', BRAND.back, BRAND.depth); add(OFF.open, 'Indietro', OFF.back, OFF.depth);
    if (SITE && SITE.on) { const m = document.querySelector('#site.menu .smenu'); add(m, 'Chiudi il menu', () => m.click()); return P; }
    if (HED.open) { add(HED.depth, 'Indietro', HED.back, HED.depth); return P; }
    if (OUT?.on) { add(OUT.tab, 'Chiudi il pannello', OUT.back); add(OUT.view !== 'tre', 'Torna alla vista intorno', OUT.back); add(1, 'Torna a tutta la casa', OUT.back); }
    const home = ORIGIN; add(piece, 'Torna alla stanza', () => { $('cback').click(); if (home && !FX.target) { ORIGIN = null; setTimeout(home, 260); } }); add(!$('walls').hidden, 'Chiudi i muri', () => $('wdone').click());
    if (step3) { add(1, 'Indietro', () => $('gback').click(), step3); if (S.guided) return P; } else {
      add(FX.target, 'Indietro', () => { if (FX.back()) return; const go = ORIGIN; ORIGIN = null; FX.close(); if (go) go(); }, FX.target ? FX.depth : 1); add(!$('cat').hidden, 'Chiudi', () => $('cclose').click()); add(stage.edit, 'Finisci di arredare', () => $('edone').click()); add(MIA, 'Torna agli stili', () => $('mback').click()); add(SIDE, 'Chiudi il pannello', () => $('sclose').click());
      add(!HOUSE && mode !== 'orbit', 'Torna alla vista della stanza', () => setMode('orbit')); add(!HOUSE && (guest ? PL.rooms(S).length > 1 : S.home), 'Torna a tutta la casa', () => goHome());
    }
    add(!guest, 'Torna alla pagina iniziale', () => $('p-site').onclick()); return P;
  }
  const WAY = backward(path, t => { const b = $('p-back'); b.hidden = !t || !!(SITE && SITE.on); $('stage').classList.toggle('indietro', !b.hidden); b.title = t; b.setAttribute('aria-label', t || 'Indietro'); }); $('p-back').onclick = () => WAY.go();
  let SAID = null, AR = null; $('car').hidden = !!window.__cliente; $('car').onclick = () => { const i = piece; if (!i) return; const name = $('cname').textContent; (AR ||= viewer({ esc }))({ name, slug: name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'arredo', get: () => stage.piece(i), save: (n, b) => OFF.save(n, b) }); };
  function close() { piece = null; $('card').hidden = true; $('stage').classList.remove('inspect'); if (stage.mode === 'inspect') stage.leave(); }
  $('cback').onclick = () => { $('veil').classList.add('on'); setTimeout(() => { close(); list(); FX.refresh(); $('view').focus({ preventScroll: true }); setTimeout(() => $('veil').classList.remove('on'), 50); }, 200); };
  $('cmove').onclick = () => { const i = piece; $('cback').click(); setTimeout(() => { const n = stage.plan.items.indexOf(i); if (!stage.edit) setEdit(true); if (i.kind === 'ceiling') return FX.open({ t: 'item', i: stage.lampOf(i.lid) || i }); const j = stage.plan.items[n]; if (j) { stage.select(j); FX.open({ t: 'item', i: j }); } }, 230); };
  const turn = d => { const l = pieces(), i = Math.max(0, l.findIndex(q => q.kind === piece.kind && q.w === piece.w)); const foc = document.activeElement; open(l[(i + d + l.length) % l.length]); setTimeout(() => foc.focus({ preventScroll: true }), 215); }; $('cprev').onclick = () => turn(-1); $('cnext').onclick = () => turn(1);
  const typing = e => e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT' && e.target.type !== 'range', KEYS = { 1: () => setMode('orbit'), 2: () => setMode('walk'), 3: () => setMode('top'), 0: () => $('m-home').click(), s: () => $('d-style').click(), d: () => $('d-plan').click(), a: () => $('move-b').click(), m: () => $('meas-b').click(), l: () => light({ giorno: 'tramonto', tramonto: 'notte', notte: 'giorno' }[S.time || 'giorno']), p: () => $('d-dos').click() };
  addEventListener('keydown', e => { if ($('app').inert || (SITE && SITE.on) || !$('hed').hidden) return; const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (guest && (k === '0' && PL.rooms(S).length < 2 || mod || !'0123ml'.includes(k)) && e.key !== 'Escape') return; if (mod && (k === 'z' || k === 'y') && !typing(e)) { e.preventDefault(); if (k === 'y' || e.shiftKey) redo2(); else undo(); return; } if (!mod && !e.altKey && !typing(e) && !step3 && !piece && $('walls').hidden && KEYS[k] && !(stage.edit && 'sda'.includes(k))) { e.preventDefault(); KEYS[k](); return; } if (e.key !== 'Escape') return; if (inside()) WAY.go(); });

  /* ---------- pannelli e avvio guidato ---------- */
  const TITLE = { room: 'Stanza', style: 'Stile e palette', plan: 'Disposizione', life: 'Persone e animali' };
  /** quanto spazio lasciano liberi i comandi */
  function layout(now) {
    if (SITE && SITE.on) return SITE.size();
    const W = innerWidth, H = $('stage').clientHeight, plan = mode === 'top' && !stage?.edit, side = Math.min(480, W * 0.29), p = OUT?.on ? document.querySelector('.fuo .side:not([hidden])') : !$('side').hidden ? $('side') : !$('cat').hidden ? $('cat') : !$('inv').hidden ? $('inv') : !$('fix').hidden ? $('fix') : null, q = small() ? (p ? { l: 6, r: 6, t: 62, b: Math.min(p.offsetHeight + (p.id === 'fix' ? 82 : 0), H - 200) } : stage?.edit ? { l: 6, r: 6, t: 112, b: $('ctx').hidden ? 160 : 176 } : { l: 6, r: 6, t: 112, b: 146 }) : { l: plan ? side : 24, r: p ? p.offsetWidth + 40 : plan ? side : 24, t: H < 520 && p ? 10 : H < 620 ? 56 : 78, b: step3 ? 30 : H < 620 ? 84 : 116 };
    if (OUT?.on) { if (small() && !p) q.b = 100; } else if (HOUSE) { q.t += small() ? 36 : 34; q.b += H < 520 ? -36 : small() ? (p ? 20 : 50) : 24; }
    $('stage').style.setProperty('--sideh', p && small() ? p.offsetHeight + (p.id === 'fix' ? 82 : 0) + 'px' : '0px'); if (!stage) return; if (now === true) { stage.free4 = stage.goal4 = q; stage.padRun = null; } else stage.pad(q);
  }
  function side(k) {
    if (k) FX.close(); if (k && stage.edit) setEdit(false); if (k && piece) close(); SIDE = k; $('side').hidden = !k; $('stage').classList.toggle('open', !!k); for (const b of $('dock').querySelectorAll('[data-sec]')) b.setAttribute('aria-expanded', b.dataset.sec === k); for (const n of ['room', 'style', 'plan', 'life']) $('sec-' + n).hidden = n !== k;
    if (MIA) { MIA = null; $('slist').hidden = false; $('mia').hidden = true; } if (k === 'style') styles();
    if (k) { $('hint').style.opacity = 0; $('stitle').textContent = TITLE[k]; $('sbody').scrollTop = 0; if (k === 'plan') where(); if (k === 'room') planSvg(); $('side').focus({ preventScroll: true }); } layout();
  }
  for (const b of $('dock').querySelectorAll('[data-sec]')) b.onclick = () => side(SIDE === b.dataset.sec ? null : b.dataset.sec); $('sclose').onclick = () => { if (SIDE === 'life') return side('room'); const b = $('d-' + SIDE); side(null); b.focus({ preventScroll: true }); }; $('d-life').onclick = () => side('life');
  const STEPS = ['room', 'style', 'plan'];
  /** la guida prima della prima stanza: dal passo 1 si torna alla scelta iniziale */
  function unguide() { if (S.guided) return guide(0); step3 = 0; $('stage').classList.remove('guide'); side(null); HED.start(); }
  function guide(n) { step3 = n; $('stage').classList.toggle('guide', !!n); if (!n) { S.guided = 1; save(); side(null); return; } if (mode !== 'orbit') setMode('orbit'); $('sstep').innerHTML = `Passo ${n} di 3<i aria-hidden="true">${STEPS.map((_, i) => `<b class="${i < n ? 'on' : ''}"></b>`).join('')}</i>`; $('gnext').textContent = ['Scegli lo stile', 'Vedi le disposizioni', 'Entra nella stanza'][n - 1]; side(STEPS[n - 1]); }
  $('gnext').onclick = () => { if (step3 < 3) return guide(step3 + 1); guide(0); setMode('walk'); $('view').focus({ preventScroll: true }); }; $('gback').onclick = () => step3 > 1 ? guide(step3 - 1) : unguide(); $('gskip').onclick = () => { guide(0); hint(HINT.orbit); }; $('gagain').onclick = () => guide(1);

  /* ---------- planimetria ---------- */
  const strip = () => { const { rooms, cur, type, home, levels } = S; return { rooms, cur, type, home, levels }; };
  /** si passa a un'altra casa: storia e viste ripartono da capo */
  function load(q, cur) { OUT?.close(true); Object.assign(S, q); if (!q.home) delete S.home; S.cur = S.rooms[cur ?? q.cur] ? cur ?? q.cur : Object.keys(S.rooms)[0]; R = S.rooms[S.cur]; S.type = USES[use()].e; for (const k of Object.keys(past)) delete past[k]; last = snap(); rk = ''; }
  function settleIn(home) { OUT?.close(true); rooms(); sync(); styles(); if (step3) guide(0); if (HOUSE) { house(false); stage.mode = mode = 'orbit'; } clearTimeout(hdeb); compute(); stage.flown = false; show(false, !!home); cards(); planSvg(); undoable(); save(); if (home) goHome(true); else setMode('orbit'); }
  const HED = houser({ esc, it, high: id => (S.rooms[id] || {}).h || 2.7, sheet: { get: () => { if (DRAFT) return DRAFT.pic || ''; try { return localStorage.getItem(PIC) || HED.pic || ''; } catch (e) { return HED.pic || ''; } }, put: u => { if (DRAFT) { DRAFT.pic = u; return; } HED.pic = u; HED.isNew = 1; try { if (u) localStorage.setItem(PIC, u); else localStorage.removeItem(PIC); } catch (e) { /* foglio troppo grande: resta solo per questa visita */ } } },
    back: () => { const as = (t, f) => { f.t = t; return f; }; return DRAFT ? as('Torna alla planimetria', () => { DRAFT = null; plan(); }) : S.guided ? as('Torna al progetto', () => { if (HED.isNew) HED.isNew = 0; if (stale) { stale = false; settleIn(true); } }) : guest ? null : BEFORE && !BEFORE.site ? as('Torna al progetto di prima', before) : as('Torna alla pagina iniziale', () => { const b = BEFORE; if (b) before(); $('p-site').onclick(); }); }, prev: () => S.prev && !S.home && !DRAFT ? () => { load(S.prev); delete S.prev; settleIn(true); } : null,
    single: () => { if (S.home) { S.prev = strip(); delete S.levels; load({ rooms: BASE(), cur: 'soggiorno' }); settleIn(false); } const w = HOUSE; if (w) enter(S.cur); setTimeout(() => guide(1), w ? 700 : 0); },
    projects: () => OFF.projects(),
    floors: { list: () => [...(DRAFT && !S.levels ? [{ id: 'base', name: PL.titled(0), n: 0, on: false }] : PL.list(S)).map(l => ({ ...l, on: !DRAFT && l.id === S.levels.at })), ...(DRAFT ? [{ ...DRAFT, on: true }] : [])].sort((a, b) => a.n - b.n), draft: () => DRAFT,
      go(id, P) { if (P && P.rooms.length) intake(P); DRAFT = null; if (S.levels) { const l = S.levels.list.find(l => id === 'base' ? l.id !== S.levels.at : l.id === id); if (l) goFloor(l.id); } save(); plan(); },
      add(up, P) { if (P && P.rooms.length) intake(P); DRAFT = null; const L = PL.list(S), n = !L.length ? up ? 1 : -1 : up ? L[L.length - 1].n + 1 : L[0].n - 1, side = L.length ? L[up ? L.length - 1 : 0] : { id: '', name: PL.titled(0) }; save(); DRAFT = { id: 'f' + newId(), n, name: PL.titled(n) }; return { name: DRAFT.name, side: side.name, base: side.id ? PL.on(S, side.id, () => unfold(S)) : unfold(S) }; },
      rename(id, name) { const l = DRAFT && DRAFT.id === id ? DRAFT : PL.list(S).find(q => q.id === id); if (l && name) l.name = name; save(); },
      drop(id) { if (DRAFT && DRAFT.id === id) DRAFT = null; else { const L = S.levels.list, k = L.findIndex(l => l.id === id); if (id === S.levels.at) goFloor(L[k ? k - 1 : 1].id); PL.drop(S, id); stale = true; } save(); plan(); } },
    close: P => { intake(P); stale = false; settleIn(true); } });
  /** piano nuovo in lavorazione nell'editor, non ancora nel progetto; `stale`: il 3D e' rimasto indietro */
  let DRAFT = null, stale = false;
  /** la pianta dell'editor entra nel progetto */
  function intake(P) {
    const { casa, su } = P, nuova = casa && !DRAFT && !S.fuori; delete P.casa; delete P.su;
    if (DRAFT) { const d = DRAFT; DRAFT = null; PL.begin(S, d, picOf()); picPut(d.pic || ''); } else { const same = S.home && P.rooms.some(r => S.rooms[r.id]); if (!same) { if (!S.home && Object.values(S.rooms).some(r => r.mine || r.look || r.arch)) S.prev = strip(); S.rooms = {}; delete S.home; } }
    S.guided = 1; stale = true; fold(P, S); load({ rooms: S.rooms, home: S.home }, P.rooms.some(r => r.id === S.cur) ? S.cur : (P.rooms.find(r => r.use === 'soggiorno') || P.rooms[0]).id); PL.tie(S); R = S.rooms[S.cur];
    if (nuova) { S.fuori = { ...blank(), nuovo: 1 }; DEBUT = 1; if (su) { const d = { id: 'f' + newId(), n: 1, name: PL.titled(1) }; PL.begin(S, d, ''); fold(su, S); S.cur = Object.keys(S.rooms)[0]; const base = S.levels.list[0].id; PL.move(S, base, ''); load({ rooms: S.rooms, home: S.home }, S.cur); PL.tie(S); R = S.rooms[S.cur]; } }
  }
  function picOf() { if (guest) return ''; try { return localStorage.getItem(PIC) || HED.pic || ''; } catch (e) { return HED.pic || ''; } }
  function picPut(u) { if (guest) return; HED.pic = u; try { if (u) localStorage.setItem(PIC, u); else localStorage.removeItem(PIC); } catch (e) { /* resta in HED.pic */ } }
  function goFloor(id) { if (!S.levels || id === S.levels.at) return; picPut(PL.move(S, id, picOf())); load({ rooms: S.rooms, home: S.home }, S.cur); stale = true; }
  /** pulsanti dei piani, nella vista della casa e nel pannello Stanza */
  function levels() { const L = PL.list(S), more = !guest && !!S.home; for (const k of ['levs', 'rlevs']) { const b = $(k); b.hidden = k === 'levs' ? !L.length && !more : !L.length; b.innerHTML = (k === 'levs' ? [...L].reverse() : L).map(l => `<button data-lev="${esc(l.id)}" aria-pressed="${l.id === S.levels.at}">${esc(l.name)}</button>`).join('') + (k === 'levs' && more ? '<button class="more" data-lev="">+ Piano</button>' : ''); } }
  for (const k of ['levs', 'rlevs']) $(k).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.lev; if (!id) { plan(); HED.addFloor(); return; } if (id === S.levels.at) return; if (piece) close(); FX.close(); setEdit(false); save(); goFloor(id); stale = false; rooms(); sync(); pals(); const w = HOUSE; wait(async () => { compute(); cards(); planSvg(); stage.flown = false; if (w) { hjob++; stage.dropHouse(); $('hlabs').innerHTML = ''; facts2(); if (!await rebuild()) return; layout(); stage.go('house', 900); } else { if (mode === 'walk') setMode('orbit'); show(false); } save(); }); (k === 'levs' ? $('levs') : $('rlevs')).querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); });
  function plan(id) { DRAFT = null; side(null); setEdit(false); FX.close(); if (piece) close(); if (S.home) HED.edit(unfold(S), typeof id === 'string' ? id : ''); else HED.start(); }
  for (const k of ['m-plan', 'hb-plan', 'plan-b']) $(k).onclick = () => plan();
  $('hb-fill').onclick = () => { for (const r of Object.values(S.rooms)) if (r.pick === 'mine' && r.mine && !r.mine.items.length) { r.pick = null; r.arch = null; } wait(async () => { facts2(); save(); await rebuild(); }); hint('Ogni stanza ha una proposta su misura. Tocca quella che vuoi cambiare.'); };
  $('em-go').onclick = () => { const p = plans.find(q => q.id !== 'mine'); if (!p) return hint(VOID.text); choose(p.id); side('plan'); }; $('em-me').onclick = () => { setEdit(true); shop(true); };

  /* ---------- progetti e dossier ---------- */
  const brandNew = r => !r.mine && !r.arch && !(r.look && Object.keys(r.look).length);
  const CLOUDY = { salvato: 'salvato online', sincronizzo: 'salvo online', fermo: 'online in pausa', pieno: 'spazio online finito', lettura: 'solo in questo browser' };
  /** la fotografia da consegnare: ogni stanza con la disposizione che si vede ora, fissata. `ids`: quali stanze */
  function portrait(ids, skip = []) {
    const p = portrait1(ids), L = AL.list(S).filter(l => l.id === S.alts.at || !skip.includes(l.id)); if (L.length < 2) return p; const out = PL.rooms(S).map(e => e[0]).filter(i => !ids.includes(i)), off = {};
    for (const l of L) if (l.id !== S.alts.at) { const v = within(l.id, () => { const k = (S.home ? PL.rooms(S).map(e => e[0]) : ids.filter(i => S.rooms[i])).filter(i => !out.includes(i)); return k.length && portrait1(k).S; }); if (!v) continue; off[l.id] = AL.take(v); p.S.photos = { ...v.photos, ...p.S.photos }; for (const o of v.own) if (!p.S.own.some(x => x.id === o.id)) p.S.own.push(o); }
    const list = L.filter(l => l.id === S.alts.at || off[l.id]).map(({ id, name }) => ({ id, name })); if (list.length > 1) p.S.alts = { list, at: S.alts.at, off }; return p;
  }
  function portrait1(ids) {
    if (S.levels) { const all = PL.each(S, () => { const l = Object.keys(S.rooms).filter(i => ids.includes(i)); return l.length && { rooms: fixed(l), home: S.home, cur: l.includes(S.cur) ? S.cur : l[0] }; }).filter(l => l.v); compute(); const at = all.find(l => l.id === S.levels.at) || all[0], off = {}; for (const l of all) if (l !== at) off[l.id] = l.v; return snapshot({ ...S, ...at.v, levels: all.length > 1 ? { list: all.map(({ id, name, n }) => ({ id, name, n })), at: at.id, off } : undefined }); }
    const rooms = fixed(ids); compute(); return snapshot({ ...S, rooms, cur: rooms[S.cur] ? S.cur : ids[0] });
  }
  function fixed(ids) {
    const T0 = S.cur, R0 = R, rooms = {}; for (const id of ids) { S.cur = id; R = S.rooms[id]; S.type = USES[use()].e; compute(); const p = current(), r = structuredClone(R); if (p !== R.mine) r.mine = { from: p.name, focal: p.focal, items: structuredClone(p.items) }; r.pick = 'mine'; r.arch = null; if (S.home && !r.name) r.name = nameOf(id); rooms[id] = r; }
    S.cur = T0; R = R0; S.type = USES[use()].e; return rooms;
  }
  /** avviso sopra la stanza quando lo stesso progetto e' stato cambiato altrove */
  function askCloud(k) { const b = $('newer'); b.querySelector('p').textContent = k === 'due' ? 'Questo progetto è stato modificato anche su un altro dispositivo.' : 'C’è una versione più recente, salvata da un altro dispositivo.'; b.querySelector('small').textContent = k === 'due' ? 'Se apri l’altra, quella di qui resta tra i progetti come copia.' : ''; b.hidden = false; }
  $('nw-take').onclick = () => { $('newer').hidden = true; NUBE.take(); }; $('nw-keep').onclick = () => { $('newer').hidden = true; NUBE.mineWins(); };
  const badge = ok => { versions(); $('p-name').textContent = OFF.title(); $('p-save').textContent = ok === false ? 'Non salvato: spazio finito nel browser' : guest ? ((S.info || {}).studio || (S.info || {}).author ? 'Preparato da ' + (S.info.studio || S.info.author) : 'Presentazione') : [AL.named(S), (S.info || {}).client, CLOUDY[NUBE ? NUBE.state : '']].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) || 'Progetti e dati cliente'; };
  /** il progetto che era aperto quando se ne e' cominciato uno nuovo: finche' il nuovo e' vuoto si puo' tornare a quello */
  let BEFORE = null; function before() { const b = BEFORE; BEFORE = null; openProject(b.S, b.pic); }
  /** apre un altro progetto senza ricaricare la pagina; niente stato = progetto nuovo */
  function openProject(q, pic, how, site) {
    BEFORE = !q && S.guided ? { S: JSON.parse(JSON.stringify(S)), pic: picOf(), site } : null; HED.forget(); HED.hide(); if (stage.mode === 'walk') setMode('orbit'); side(null); setEdit(false); FX.close(); if (piece) close(); if (step3) guide(0); const T = ready(q ? JSON.parse(JSON.stringify(q)) : {}); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, T); S.pid ||= newPid(); for (const r of [...PL.rooms(S).map(e => e[1]), ...AL.rooms(S)]) clean(r); DRAFT = null; HED.pic = ''; try { if (pic) localStorage.setItem(PIC, pic); else localStorage.removeItem(PIC); } catch (e) { HED.pic = pic; }
    load({ rooms: S.rooms, ...(S.home ? { home: S.home } : {}) }, S.cur); if (!S.home) apart(); measures(); light(S.time); settleIn(!!S.home); people(); badge(); if (!q) HED.start(how);
  }
  /* ---------- proposte ---------- */
  function versions() { const b = $('alts'), L = AL.list(S); b.hidden = L.length < 2; b.innerHTML = L.map(l => `<button data-alt="${esc(l.id)}" aria-pressed="${l.id === S.alts.at}">${esc(l.name)}</button>`).join(''); }
  $('alts').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openAlt(b.dataset.alt); });
  /** fa f come se la proposta `id` fosse quella aperta, poi torna com'era */
  function within(id, f) { if (!S.alts || id === S.alts.at) return f(); const keep = AL.take(S), R0 = R, at = () => { rk = ''; S.type = USES[use()].e; }; AL.lay(S, S.alts.off[id]); R = S.rooms[S.cur]; at(); try { return f(); } finally { AL.lay(S, keep); R = R0; at(); compute(); } }
  /** togliere quello che e' stato scelto a mano, in tutte le stanze */
  const plainer = rooms => { for (const r of rooms) { if (r.look) r.look = r.look.light ? { light: r.look.light } : null; if (r.mine) for (const i of r.mine.items) for (const k of ['model', 'mats', 'cols', 'top', 'plain']) if (!i.pro) delete i[k]; } };
  function addAlt(st) { const id = AL.add(S); if (st) { within(id, () => { PL.each(S, () => { for (const k of Object.keys(S.rooms)) { S.cur = k; R = S.rooms[k]; S.type = USES[use()].e; compute(); const p = current(); if (p !== R.mine && p.arch) { R.arch = p.arch; if (R.pick === 'mine') R.pick = null; } } }); plainer(PL.rooms(S).map(e => e[1])); }); Object.assign(S.alts.off[id], { style: st, pal: 0, finishes: {} }); } badge(); save(); return id; }
  function openAlt(id) {
    if (!S.alts || id === S.alts.at) return; if (piece) close(); FX.close(); setEdit(false); side(null); save(); picPut(AL.move(S, id, picOf())); load({ rooms: S.rooms, ...(S.home ? { home: S.home } : {}) }, S.cur); badge(); const w = HOUSE; rooms(); sync(); styles(); wait(async () => { compute(); cards(); planSvg(); stage.flown = false; if (w) { hjob++; stage.dropHouse(); $('hlabs').innerHTML = ''; facts2(); if (!await rebuild()) return; layout(); stage.go('house', 900); } else { if (mode === 'walk') setMode('orbit'); show(false); } save(); hint(`${AL.named(S)}: ${resolve(S.style, S.pal).name}.`); });
  }
  const OFF = office({ within, addAlt, openAlt, dropAlt: id => { AL.drop(S, id); badge(); save(); }, S, esc, stage, hint, names: () => S.levels ? PL.names(S) : names(), ids: () => S.levels ? PL.rooms(S).map(e => e[0]) : everywhere(), project, sizes: ids => ids.map(id => { const r = PL.rooms(S).find(e => e[0] === id)[1], m2 = area(r.poly); return { m2, n: r.mine && r.pick === 'mine' ? new Set(r.mine.items.map(i => i.kind + i.w)).size + 2 : Math.min(14, Math.round(4 + m2 * 0.35)) }; }), touched: id => S.home || id === S.cur || !brandNew(S.rooms[id]), save: tag => save(tag), changed: () => { badge(); if (HOUSE) facts2(); }, print: () => JSON.stringify([PL.each(S, () => [S.rooms, S.home && S.home.pil]).map(l => [l.name, l.v]), S.style, S.pal, S.own, S.finishes, S.home && 1, S.fuori]), pic: () => { try { return localStorage.getItem(PIC) || ''; } catch (e) { return ''; } }, hold: on => { $('app').inert = on; }, open: openProject, portrait, cad, get cloud() { return NUBE; }, site: () => $('p-site').onclick(), brand: f => BRAND.open('', f) }); badge(); badge0 = badge;
  S.pid ||= newPid(); if (!guest) NUBE = cloud({ get S() { return S; }, pic: () => { try { return localStorage.getItem(PIC) || ''; } catch (e) { return ''; } }, open: (q, pic) => { $('newer').hidden = true; const site = SITE && SITE.on; if (site) { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, ready(q)); try { if (pic) localStorage.setItem(PIC, pic); else localStorage.removeItem(PIC); } catch (e) { /* niente */ } load({ rooms: S.rooms, ...(S.home ? { home: S.home } : {}) }, S.cur); compute(); save(); badge(); SITE.known(); } else openProject(q, pic); }, changed: () => { badge(); OFF.cloudy(); }, ask: askCloud, worth: () => !!S.guided, busy: () => !(SITE && SITE.on) });
  if (guest) { const who = visiting(), SAY = opinion({ esc, who, at: guest.at, title: () => OFF.title(), rooms: () => [...(S.levels ? PL.names(S) : names()).values()], here: () => HOUSE ? '' : (S.levels ? PL.names(S) : names()).get(S.cur), alts: () => AL.list(S).map(l => l.name), alt: () => AL.named(S), code: () => { try { return sessionStorage.getItem('arredo-codice-' + who.id) || ''; } catch (e) { return ''; } } }); SAID = SAY; $('d-voce').onclick = () => SAY.open(); }
  /* ---------- cataloghi dei marchi ---------- */
  const BRAND = brands({ esc, say: hint, save: (n, b) => OFF.save(n, b), hold: on => { $('app').inert = on; }, used: () => cited(S), get prices() { return OFF.prices; }, get inTool() { return !(SITE && SITE.on); }, enter: () => SITE.go(), async show(id, v) { if (HOUSE) house(false); setMode('orbit'); side(null); await bring(id, v); } });
  for (const k of ['p-prj', 'p-prj2', 'hb-prj']) $(k).onclick = () => OFF.projects(); $('d-dos').onclick = () => { side(null); setEdit(false); FX.close(); if (piece) close(); OFF.dossier(); };

  /* ---------- sito e strumento ---------- */
  const mark = v => { try { sessionStorage.setItem('arredo-dentro', v ? '1' : ''); } catch (e) { /* niente */ } try { history.replaceState(history.state, '', v ? '#progetto' : location.pathname + location.search); } catch (e) { /* niente */ } };
  /** dai social si arriva con un indirizzo che apre subito la prova: #prova-stanza, #prova-esempio, #prova-planimetria */
  const prova = { '#prova-stanza': 'single', '#prova-esempio': 'demo', '#prova-planimetria': '' }[location.hash];
  const inTool = !!guest || location.hash === '#progetto' || (() => { try { return !!sessionStorage.getItem('arredo-dentro'); } catch (e) { return false; } })();
  salva((n, b) => OFF.save(n, b)); SITE = site({ save: (n, b) => OFF.save(n, b), brand: () => BRAND.open(), stage, esc, it, sample, has: () => S.guided ? OFF.title() : '', enter(fresh, how) { SITE.close(); mark(1); light(S.time); if (fresh && S.guided) { OFF.stash(); return openProject(null, undefined, how, 1); } if (S.guided) { settleIn(!!S.home); people(); hint(HINT.orbit); } else { compute(); layout(true); stage.flown = true; show(false); people(); HED.start(how); } } });
  $('p-site').onclick = () => { side(null); setEdit(false); FX.close(); if (piece) close(); if (!$('walls').hidden) $('wdone').click(); if (step3) guide(0); if (mode === 'walk') setMode('orbit'); if (HOUSE) house(false); save(); OFF.stash(); stage.mode = mode = 'orbit'; mark(0); SITE.open(); };

  /* ---------- avvio ---------- */
  const step = (p, t) => new Promise(r => { $('bar').style.width = p + '%'; $('loadt').textContent = t; setTimeout(r, 30); });
  (async () => {
    tint(resolve(S.style, S.pal).field); for (const r of [...PL.rooms(S).map(e => e[1]), ...AL.rooms(S)]) clean(r); if (!S.home) apart(); const gone = ms => { $('load').classList.add('off'); setTimeout(() => $('load').remove(), ms); };
    if (!inTool) { stage.night = S.night; SITE.open(); gone(0); await new Promise(r => setTimeout(r, 30)); sync(); styles(); rooms(); compute(); cards(); planSvg(); save(); if (prova !== undefined) SITE.prova(prova); window.__ready = true; WAY.look(); return; }
    sync(); styles(); rooms(); if (cited(S).length) { await step(20, 'Apro i modelli 3D'); lost = (await models(S)).length; } await step(35, 'Calcolo le disposizioni'); compute(); cards(); planSvg(); save(); await step(65, 'Preparo materiali e arredi');
    layout(true); stage.frameIn(stage.free4); stage.night = S.night; light(S.time); show(); people(); await stage.warm(null); stage.draw(); await step(100, 'Pronto'); gone(900); if (guest && PL.rooms(S).length > 1) goHome(true); else if (S.guided) hint(lost ? 'Alcuni prodotti di marca sono mostrati con forme di esempio: in questo browser manca il loro modello 3D. Riapri il catalogo dall’Area brand.' : HINT.orbit); else HED.start(); window.__ready = true; WAY.look();
  })().catch(broken);
}
/** il progetto aperto non parte: si puo' cominciarne un altro, e questo resta da parte nel browser */
function broken(e) {
  console.error(e); if (!$('loadt')) return; $('loadt').textContent = 'Il progetto non si apre. Ricarica la pagina, oppure comincia un progetto nuovo: questo resta da parte, non si cancella.'; if (visiting() || window.__cliente || $('l-new')) return;
  const b = document.createElement('button'); b.id = 'l-new'; b.textContent = 'Apri un progetto nuovo'; b.onclick = () => { try { const t = localStorage.getItem(KEY); if (t) localStorage.setItem('arredo-da-parte', t); localStorage.removeItem(KEY); localStorage.removeItem(PIC); sessionStorage.removeItem('arredo-dentro'); } catch (x) { /* niente */ } location.hash = ''; location.reload(); }; $('load').append(b);
}
/** chi arriva con un link per il cliente passa prima dal codice; il file da consegnare porta gia' tutto con se' */
const boot = async saved => { const v = visiting(); const guest = window.__cliente || (v ? await knock(v, fetchShared) : null); if (guest && !(guest.S = neat(guest.S))) { $('loadt').textContent = 'Questo progetto è incompleto o danneggiato. Chiedi a chi te l’ha mandato una versione aggiornata.'; return; } if (guest && guest.models) await unpacked(guest.models); try { start(saved, guest); } catch (e) { broken(e); } };
addEventListener('hashchange', () => { if (visiting()) location.reload(); });
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
