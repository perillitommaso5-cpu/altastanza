// Materiali propri: la foto di una piastrella, di un tessuto o di una carta, con nome, codice, fornitore e misure vere.
// Stanno nel progetto (S.mat). In un mobile o su una parete si scrivono ['own', colore medio, id].
import { num } from './listini.js';

const DEF = new Map(), IMGS = new Map(); let woke = () => {};
export const GENERI = [['lastra', 'Piastrella o lastra'], ['tessuto', 'Tessuto o pelle'], ['carta', 'Carta da parati'], ['altro', 'Legno, pietra o altro']], SMALTI = [['opaco', 'Opaca'], ['satinato', 'Satinata'], ['lucido', 'Lucida']], POSE = [['', 'Dritta'], ['mezza', 'Sfalsata']];
export const get = id => DEF.get(id);
export const onImage = f => { woke = f; };
export const all = () => [...DEF.values()].filter(m => m.list);
/** nome per abachi e computi */
export function called(id, short) { const m = DEF.get(id); if (!m) return 'Materiale proprio'; return short ? m.n : [m.n, m.code && 'cod. ' + m.code, m.by].filter(Boolean).join(', '); }
/** porta nel registro i materiali di un progetto; quelli di altri progetti restano leggibili ma fuori dall'elenco */
export function load(list) { for (const m of DEF.values()) m.list = false; for (const m of list || []) { const was = DEF.get(m.id); if (was && was.pic === m.pic) Object.assign(was, m, { list: true }); else { DEF.set(m.id, { ...m, list: true }); photo(m); } } }
function photo(m) { const im = new Image(); im.onload = () => { IMGS.set(m.id, im); woke(m.id); }; im.src = m.pic; }
export const image = id => IMGS.get(id);

/** disegna il modulo che si ripete: { c: tela, w, h in metri } */
export function module(m, im, most = 1024) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), tile = m.k === 'lastra', soft = m.k === 'tessuto' || m.k === 'altro', gap = tile ? (m.gap || 0) / 1000 : 0, W = soft ? m.w * 2 : m.w + gap, H0 = soft ? m.h * 2 : m.h + gap, H = tile && m.lay === 'mezza' ? H0 * 2 : H0, k = Math.min(most / Math.max(W, H), Math.max(im ? im.width / m.w * 1.05 : 0, 60)); c.width = Math.max(4, Math.round(W * k)); c.height = Math.max(4, Math.round(H * k)); const x1 = c.width / W, y1 = c.height / H;
  g.fillStyle = tile && gap ? m.gc || '#c9c5bd' : m.c; g.fillRect(0, 0, c.width, c.height); const q = (m.cut || 0) / 100, put = (x, y, fx, fy) => { g.save(); g.translate((x + m.w / 2) * x1, (y + m.h / 2) * y1); g.scale(fx, fy); const w = m.w * x1 + (gap ? 0 : 1), h = m.h * y1 + (gap ? 0 : 1); if (im) g.drawImage(im, im.width * q, im.height * q, im.width * (1 - 2 * q), im.height * (1 - 2 * q), -w / 2, -h / 2, w, h); else { g.fillStyle = m.c; g.fillRect(-w / 2, -h / 2, w, h); } g.restore(); };
  if (soft) { put(0, 0, 1, 1); put(m.w, 0, -1, 1); put(0, m.h, 1, -1); put(m.w, m.h, -1, -1); } else { put(gap / 2, gap / 2, 1, 1); if (H > H0) for (const x of [gap / 2 - W / 2, gap / 2 + W / 2]) put(x, H0 + gap / 2, 1, 1); } return { c, w: W, h: H };
}
/** colore medio della foto, tolti i bordi */
const middle = im => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, im.width * 0.1, im.height * 0.1, im.width * 0.8, im.height * 0.8, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += d[i + j]; return '#' + s.map(v => Math.round(v / 256).toString(16).padStart(2, '0')).join(''); };

/** la scheda per aggiungere o cambiare un materiale. H: { S, esc, save(), say(t), draw() } */
export function form(H) {
  const { esc } = H, L = () => H.S.mat ||= []; let F = null, im = null, note = '';
  const f = (k, t, x = '') => `<label><span>${t}</span><input data-mf="${k}" value="${esc(F[k] ?? '')}" ${x} autocomplete="off"></label>`, seg = (k, list, t) => `<div class="seg wide" role="group" aria-label="${t}">${list.map(([v, n]) => `<button type="button" data-mv="${k}" data-v="${v}" aria-pressed="${(F[k] || '') === v}">${n}</button>`).join('')}</div>`;
  const live = () => ({ id: F.id, k: F.k, w: num(F.w) / 100, h: num(F.h) / 100, gap: num(F.gap) || 0, gc: F.gc, lay: F.lay, cut: +F.cut || 0, c: F.c || '#b9b2a6', fin: F.fin });
  return {
    get on() { return !!F; }, leave() { F = null; im = null; note = ''; },
    start(kind, id) { const m = id && L().find(q => q.id === id); note = ''; F = m ? { ...m, w: String(+(m.w * 100).toFixed(1)).replace('.', ','), h: String(+(m.h * 100).toFixed(1)).replace('.', ','), gap: String(m.gap ?? '').replace('.', ','), old: 1 } : { id: 'q' + Date.now().toString(36), k: kind, n: '', code: '', by: '', w: kind === 'lastra' ? '60' : '30', h: kind === 'lastra' ? '60' : '30', gap: '2', gc: '#c9c5bd', lay: '', cut: 0, fin: kind === 'tessuto' ? 'opaco' : 'satinato' }; im = m ? image(id) || null : null; },
    html: () => `<div class="mform matf"><div class="mfoto">${F.pic ? '<canvas id="mprova" width="560" height="360" aria-label="Prova su un tratto di un metro e mezzo"></canvas><p class="note">Un tratto largo 1,5 m, come verrà posato.</p>' : ''}<label class="file"><input type="file" data-mfoto accept="image/*"><span>${F.pic ? 'Cambia foto' : 'Scegli la foto'}</span></label>${F.pic ? '' : '<p class="note">Fotografa il campione di fronte, dritto e con luce uniforme. Va bene anche l’immagine del produttore.</p>'}</div>
      <label><span>Che cos’è</span><select data-mf="k">${GENERI.map(([v, n]) => `<option value="${v}"${v === F.k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>${f('n', 'Nome', 'maxlength="60" placeholder="Gres grigio perla"')}<div class="m2">${f('code', 'Codice', 'maxlength="40"')}${f('by', 'Fornitore', 'maxlength="60"')}</div>
      <div class="m2">${f('w', F.k === 'lastra' ? 'Larghezza del pezzo, cm' : 'Larghezza nella foto, cm', 'inputmode="decimal"')}${f('h', F.k === 'lastra' ? 'Altezza del pezzo, cm' : 'Altezza nella foto, cm', 'inputmode="decimal"')}</div>
      ${F.k === 'lastra' ? `<div class="m2">${f('gap', 'Fuga, mm', 'inputmode="decimal"')}<label class="mcol"><span>Colore fuga</span><input type="color" data-mf="gc" value="${F.gc || '#c9c5bd'}"></label></div>${seg('lay', POSE, 'Posa')}` : ''}${seg('fin', SMALTI, 'Superficie')}
      <label><span>Taglia i bordi della foto</span><input type="range" data-mf="cut" min="0" max="35" value="${F.cut || 0}"></label><p class="note" role="status" id="mnota">${esc(note)}</p><div class="mfine"><button type="button" data-mv="via">Annulla</button><button type="button" data-mv="ok" class="main">${F.old ? 'Salva' : 'Aggiungi e usa'}</button></div></div>`,
    /** la prova di posa: 1,5 m di larghezza */
    paint(c) { if (!c || !im) return; const m = live(); if (!(m.w > 0.005 && m.h > 0.005)) return; const t = module(m, im), g = c.getContext('2d'), k = c.width / 1.5, w = t.w * k, h = t.h * k; g.imageSmoothingQuality = 'high'; for (let y = 0; y < c.height; y += h) for (let x = 0; x < c.width; x += w) g.drawImage(t.c, x, y, w + 0.6, h + 0.6); },
    input(e) { const k = e.dataset.mf; if (!F || !k) return false; F[k] = e.value; if (k === 'k') H.draw(); else this.paint(document.getElementById('mprova')); return true; },
    async file(e) { const q = e.files && e.files[0]; if (!q || !F) return; const me = F; try { const b = await createImageBitmap(q), k = Math.min(1, 720 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); let t = c.toDataURL('image/webp', 0.84); if (!t.startsWith('data:image/webp')) t = c.toDataURL('image/jpeg', 0.84); if (F !== me) return; F.pic = t; F.c = middle(c); im = c; note = ''; if (!F.old && F.k !== 'lastra') F.h = String(+(num(F.w) * c.height / c.width).toFixed(1)).replace('.', ','); } catch (x) { note = 'Questa foto non si legge. Prova con un’immagine JPEG o PNG.'; } H.draw(); },
    /** torna l'id salvato, '' se si annulla, null se si resta qui */
    click(v, k) { if (k === 'via') { this.leave(); return ''; } if (k !== 'ok') { F[k] = v; H.draw(); return null; } const m = live(), bad = !F.pic ? 'Manca la foto.' : !(m.w >= 0.01 && m.w <= 5 && m.h >= 0.01 && m.h <= 5) ? 'Controlla le misure: servono larghezza e altezza in centimetri.' : L().length >= 40 && !F.old ? 'In un progetto stanno 40 materiali: togline uno.' : ''; if (bad) { note = bad; H.draw(); return null; }
      const o = Object.fromEntries(Object.entries({ ...m, n: F.n.trim() || GENERI.find(g => g[0] === F.k)[1], code: (F.code || '').trim(), by: (F.by || '').trim(), pic: F.pic }).filter(([, x]) => x !== '' && x !== undefined)), i = L().findIndex(q => q.id === o.id); if (i < 0) L().push(o); else L()[i] = o; if (im) IMGS.set(o.id, im); const was = DEF.get(o.id); DEF.set(o.id, { ...o, list: true }); this.leave(); H.save(); if (was) woke(o.id); return o.id; },
    drop(id) { H.S.mat = L().filter(q => q.id !== id); if (!H.S.mat.length) delete H.S.mat; const m = DEF.get(id); if (m) m.list = false; H.save(); }
  };
}
