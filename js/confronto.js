// Le proposte a confronto: stessa stanza, stesso punto di vista, due versioni. Sotto, cosa cambia e quanto costa.
import { camera } from './regia.js';
import { STYLES } from './styles.js';
import * as AL from './varianti.js';

const TIMES = [['giorno', 'Giorno'], ['tramonto', 'Tramonto'], ['notte', 'Notte']], breath = () => new Promise(r => setTimeout(r, 0));
/** H = S, esc, stage, q, ic, say, save, slug, title, project(ids), ids(), within(id, f), add(style), open(id), drop(id), price(data) */
export function comparer(H) {
  const { S, esc, q } = H; let C = null, A = '', B = '', who = '', look = 'due', time = 'giorno', cut = 0.5, V = null, raf = 0, run = 0, data = new Map(), cost = new Map(), one = null, two = null, sure = '';
  const L = () => AL.list(S), name = id => (L().find(l => l.id === id) || {}).name || '', of = id => { if (!data.has(id)) data.set(id, H.within(id, () => H.project(H.ids()))); return data.get(id); };
  const common = () => { const b = new Set(of(B).rooms.map(r => r.id)); return of(A).rooms.filter(r => b.has(r.id)); }, room = id => of(id).rooms.find(r => r.id === who);
  const seg = (k, l, on, n) => `<div class="seg" role="group" aria-label="${n}">${l.map(([v, t]) => `<button data-p="${k}" data-v="${v}" aria-pressed="${v === on}">${esc(t)}</button>`).join('')}</div>`;
  const styleOf = id => id === S.alts?.at || !S.alts ? S.style : S.alts.off[id].style, SN = id => (STYLES.find(s => s.id === id) || {}).name || '';

  const side = () => `<h3>Proposte</h3>${L().length ? `<ul class="plist">${L().map(l => { const on = l.id === S.alts.at; return `<li${on ? ' class="on"' : ''}><input data-p="name" data-v="${esc(l.id)}" maxlength="40" aria-label="Nome della proposta" value="${esc(l.name)}"><small>${esc(SN(styleOf(l.id)))}${on ? ', aperta ora' : ''}</small><div>${on ? '' : `<button data-p="open" data-v="${esc(l.id)}">Apri</button>`}${on ? '' : `<button data-p="del" data-v="${esc(l.id)}">${sure === l.id ? 'Sì, elimina' : 'Elimina'}</button>`}</div></li>`; }).join('')}</ul>` : '<p class="note">Il progetto ha una sola versione. Creane un’altra: parte uguale a questa e poi la cambi come vuoi, senza toccare la prima.</p>'}
    ${L().length < AL.MAX ? `<h3>Nuova proposta</h3><label class="fline"><span>Stile</span><select id="pnew"><option value="">Uguale a quella aperta</option>${STYLES.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label><button class="main pmk" data-p="add">Crea la proposta</button><p class="note">Con uno stile diverso cambiano materiali e colori; i mobili restano dove sono.</p>` : `<p class="note">Si possono tenere ${AL.MAX} proposte per progetto.</p>`}`;
  const pick = (k, on, no) => `<select data-p="${k}" aria-label="Proposta ${k === 'a' ? 'a sinistra' : 'a destra'}">${L().map(l => `<option value="${esc(l.id)}"${l.id === on ? ' selected' : ''}${l.id === no ? ' disabled' : ''}>${esc(l.name)}</option>`).join('')}</select>`;
  const body = () => L().length < 2 ? `<div class="ovoid pvoid"><svg viewBox="0 0 240 130" aria-hidden="true"><path d="M20 24h92v82H20zM128 24h92v82h-92z"/><path class="p" d="M34 84h64v10H34zM142 84h30v10h-30zM182 74h24v20h-24z"/></svg><p>Qui vedi due versioni della stessa stanza, dallo stesso punto, e cosa cambia tra l’una e l’altra.</p></div>`
    : `<div class="ctop">${pick('a', A, B)}${seg('look', [['due', 'Affiancate'], ['taglio', 'Con il cursore']], look, 'Come confrontarle')}${pick('b', B, A)}</div>
      <div class="cset"><canvas id="ccv" tabindex="0" aria-label="Due proposte a confronto. Trascina, oppure usa le frecce."></canvas></div>
      <div class="cbar"><div class="ochips" role="group" aria-label="Ambiente">${common().map(r => `<button data-p="who" data-v="${esc(r.id)}" aria-pressed="${r.id === who}">${esc(r.name)}</button>`).join('')}</div>${seg('time', TIMES, time, 'Momento della giornata')}</div>
      <section class="cdiff" id="cdiff">${diff()}</section>`;
  const foot = () => `<p id="osay" role="status"></p>${L().length < 2 ? '' : `<button data-p="shot" class="main">${H.ic('down')}Scarica l’immagine</button>`}`;

  /** arredi uguali e diversi nella stanza scelta */
  function pieces(id) { const m = new Map(); for (const i of room(id).plan.items) { const n = i.kind === 'tv' ? 'Televisore' : one && two ? (id === A ? one : two).name(i) : i.kind, k = `${n}|${Math.round(i.w * 100)}`; m.set(k, { n, w: i.w, c: ((m.get(k) || {}).c || 0) + 1 }); } return m; }
  const line = o => `${o.c > 1 ? o.c + ' ' : ''}${o.n}, ${Math.round(o.w * 100)} cm`;
  function diff() {
    const a = room(A), b = room(B); if (!a || !b) return ''; const pa = pieces(A), pb = pieces(B), only = (x, y) => [...x].flatMap(([k, o]) => { const c = o.c - ((y.get(k) || {}).c || 0); return c > 0 ? [{ ...o, c }] : []; }), n = m => [...m.values()].reduce((s, o) => s + o.c, 0), oa = only(pa, pb), ob = only(pb, pa), ul = l => l.length ? `<ul>${l.map(o => `<li>${esc(line(o))}</li>`).join('')}</ul>` : '<p>Niente di diverso</p>', pal = r => `<span class="csw">${['feature', 'body', 'alt', 'accent', 'wood'].map(k => ((r.style.mats || {})[k] || [])[1]).filter(c => /^#[0-9a-f]{6}$/i.test(c || '')).map(c => `<i style="background:${c}"></i>`).join('')}</span>`;
    const rows = [['Stile', `${esc(a.style.name)}${pal(a)}`, `${esc(b.style.name)}${pal(b)}`], ['Palette', esc(a.style.palette || ''), esc(b.style.palette || '')], ['Disposizione', esc(a.plan.name || ''), esc(b.plan.name || '')], ['Arredi', String(n(pa)), String(n(pb))], ['Solo qui', ul(oa), ul(ob)], ...(cost.has(A) && cost.has(B) && (cost.get(A).gross || cost.get(B).gross) ? [['Preventivo, tutto il progetto', cost.get(A).t, cost.get(B).t]] : [])];
    return `<table><thead><tr><th></th><th scope="col">${esc(name(A))}</th><th scope="col">${esc(name(B))}</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>`;
  }
  const paint2 = () => { if (q('#cdiff')) q('#cdiff').innerHTML = diff(); };
  async function costs() { if (!(S.quote && (S.quote.items || []).length)) return; const me = run; for (const id of [A, B]) if (!cost.has(id)) { const t = await H.price(of(id)); if (me !== run) return; cost.set(id, t); } paint2(); }

  /* ---------- immagine ---------- */
  function scene() { one = C.room(room(A), A + who); two = C.room(room(B), B + who); if (!V) { const l = [...C.spots(one, 760, 900), ...C.spots(two, 760, 900)].filter(v => !v.out); const open = v => { let n = 0; for (const m of [one, two]) for (const t of [-0.35, 0, 0.35]) for (let d = 0; d < 1.9; d += 0.2) { if (m.blocked(v.x + Math.sin(v.a + t) * d, v.z + Math.cos(v.a + t) * d)) break; n++; } return n; }; V = { ...l.map(v => [open(v), v]).sort((a, b) => b[0] - a[0])[0][1] }; } }
  function render(cv, w, h, words, P) { const pic = (m, v, a, b) => P ? P.get(m) : C.shoot(m, v, a, b, time);
    scene(); cv.width = w; cv.height = h; const x = cv.getContext('2d'), g = look === 'due' ? Math.max(2, Math.round(w * 0.004)) : 0, c = Math.round(w * cut), a = look === 'due' ? (w - g) >> 1 : w; x.fillStyle = '#f8f4ec'; x.fillRect(0, 0, w, h); const v = look === 'due' ? V : { ...V, fov: Math.max(30, V.fov * 0.78) }; x.drawImage(pic(one, v, a, h), 0, 0, a, h);
    if (look === 'due') x.drawImage(pic(two, v, a, h), w - a, 0, a, h); else { x.save(); x.beginPath(); x.rect(c, 0, w - c, h); x.clip(); x.drawImage(pic(two, v, w, h), 0, 0, w, h); x.restore(); x.fillStyle = '#f8f4ec'; x.fillRect(c - 1.5, 0, 3, h); if (!words) { const r = Math.min(w, h) * 0.035; x.beginPath(); x.arc(c, h / 2, r, 0, 7); x.fill(); x.strokeStyle = '#12191b'; x.lineWidth = r * 0.12; x.beginPath(); for (const s of [-1, 1]) { x.moveTo(c + s * r * 0.3, h / 2 - r * 0.3); x.lineTo(c + s * r * 0.6, h / 2); x.lineTo(c + s * r * 0.3, h / 2 + r * 0.3); } x.stroke(); } }
    const s = Math.max(12, Math.min(w * 0.019, h * 0.04)), tag = (t, X, right) => { x.font = `600 ${s}px "Hanken Grotesk",Arial,sans-serif`; const W = x.measureText(t).width + s * 1.4, l = right ? X - W : X; x.fillStyle = 'rgba(18,25,27,.8)'; x.beginPath(); x.roundRect(l, s, W, s * 2.1, s * 0.4); x.fill(); x.fillStyle = '#f8f4ec'; x.textBaseline = 'middle'; x.fillText(t, l + s * 0.7, s * 2.08); }; tag(name(A), s, false); tag(name(B), w - s, true); return cv;
  }
  function redraw() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const cv = q('#ccv'); if (!cv || !C) return; const b = cv.parentElement, k = window.__small || Math.min(devicePixelRatio || 1, 2); render(cv, Math.round(b.clientWidth * k), Math.round(b.clientHeight * k)); }); }
  function hands(cv) {
    if (!cv) return; let p = null; cv.addEventListener('pointerdown', e => { p = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); if (look === 'taglio') drag(e); }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { p = null; });
    const drag = e => { const r = cv.getBoundingClientRect(); cut = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width)); redraw(); };
    cv.addEventListener('pointermove', e => { if (!p) return; if (look === 'taglio') return drag(e); const k = V.fov * Math.PI / 180 / cv.clientHeight; V.a += (e.clientX - p.x) * k; V.p = Math.max(-0.7, Math.min(0.45, V.p + (e.clientY - p.y) * k)); p = { x: e.clientX, y: e.clientY }; redraw(); });
    cv.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); if (look === 'taglio') cut = Math.max(0.02, Math.min(0.98, cut + d * 0.04)); else V.a -= d * 0.12; redraw(); });
  }
  function draw() { const o = q('.oform'), y = o.scrollTop; o.innerHTML = side(); o.scrollTop = y; view(); }
  function view() { const v = q('.oview'), y = v.scrollTop; if (L().length > 1) scene(); v.innerHTML = body(); v.scrollTop = y; q('.ofoot').innerHTML = foot(); hands(q('#ccv')); redraw(); }
  function settle() { const l = L().map(x => x.id); if (l.length < 2) return; if (!l.includes(A)) A = l.find(x => x !== B); if (!l.includes(B) || B === A) B = l.find(x => x !== A); const c = common(); if (!c.some(r => r.id === who)) { who = (c.find(r => r.id === S.cur) || c[0] || {}).id; V = null; } }
  async function shot() {
    H.say('Preparo l’immagine, qualche secondo'); await breath(); scene(); const me = run, P = new Map(), w = 2000, h = 1250, a = look === 'due' ? (w - 8) >> 1 : w, v = look === 'due' ? { ...V } : { ...V, fov: Math.max(30, V.fov * 0.78) }; for (const m of [one, two]) { const s = await C.fine(m, v, a, h, time, undefined, { alive: () => me === run && !!C }); if (!s) return; const c = document.createElement('canvas'); c.width = a; c.height = h; c.getContext('2d').drawImage(s, 0, 0, a, h); P.set(m, c); }
    const cv = render(document.createElement('canvas'), w, h, true, P); H.say(await H.save(`${H.slug(H.title())}-confronto.jpg`, await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.93)))); redraw();
  }
  const fresh = () => { if (C) C.clear(); data = new Map(); cost = new Map(); };

  return {
    page: () => `<div class="obody"><div class="oform"></div><div class="oview"></div></div><footer class="ofoot"></footer>`,
    open() { run++; C = camera(H.stage); data = new Map(); cost = new Map(); if (S.alts) { A ||= L()[0].id; } settle(); draw(); costs(); },
    click(b) {
      const { p, v } = b.dataset; if (p !== 'del') sure = '';
      if (p === 'add') { const st = q('#pnew').value, id = H.add(st); fresh(); A = S.alts.at; B = id; settle(); draw(); costs(); return H.say(`${name(id)} creata. Aprila per modificarla.`); }
      if (p === 'open') return H.open(v); if (p === 'del') { if (sure !== v) { sure = v; return draw(); } sure = ''; H.drop(v); fresh(); settle(); draw(); return H.say('Proposta eliminata.'); }
      if (p === 'who') { if (C) C.clear(); who = v; V = null; return view(); } if (p === 'look') { look = v; return view(); } if (p === 'time') { time = v; return view(); } if (p === 'shot') return shot();
    },
    input(e, done) { const { p, v } = e.dataset; if (p === 'name') { const l = L().find(x => x.id === v); if (e.value.trim()) l.name = e.value; H.keep(); if (done) { if (!e.value.trim()) e.value = l.name; view(); } } else if (p === 'a' || p === 'b') { if (!done) return; if (p === 'a') A = e.value; else B = e.value; if (C) C.clear(); V = null; settle(); view(); costs(); } },
    size: redraw, leave() { run++; sure = ''; if (raf) cancelAnimationFrame(raf); raf = 0; if (C) { C.close(); C = null; } one = two = null; data = new Map(); }
  };
}
