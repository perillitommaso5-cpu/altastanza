// Il parere di chi riceve la presentazione: proposta preferita, note stanza per stanza, approvazione.
// Se il cliente e' entrato con il suo account la risposta arriva da sola a chi ha progettato, cifrata con lo stesso codice; altrimenti si copia in un messaggio.
import { seal, unseal } from './cliente.js';

export const ESITI = [['ok', 'Approvo', 'Il progetto va bene così'], ['note', 'Approvo con modifiche', 'Va bene, tenendo conto delle note'], ['no', 'Vorrei altro', 'Preferisco vedere altre soluzioni']];
const day = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const DOC = uid => 'risposte/' + uid, late = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('tempo')), ms))]);
/** la risposta scritta in chiaro, per email o messaggio */
export const spoken = (a, title) => [`Il mio parere su “${title}”`, a.esito && (ESITI.find(e => e[0] === a.esito) || [])[1], a.pref && `Preferisco: ${a.pref}`, ...a.note.map(n => `${n.r}${n.p ? ` (${n.p})` : ''}: ${n.t}`), a.nome].filter(Boolean).join('\n');

/** quello che i clienti hanno risposto a un link: [{ nome, at, v, esito, pref, note }] */
export async function answers(db, id, code) {
  const s = await late(db.collection('risposte').get(), 12000), out = []; for (const d of s.docs) { const q = (d.data().r || {})[id]; if (!q || !Array.isArray(q.parts)) continue; const a = await unseal(q, code).catch(() => null); if (a && Array.isArray(a.note)) out.push({ ...a, at: +q.at || 0 }); } return out.sort((a, b) => b.at - a.at);
}

/** H = esc, who {id}, at (data della versione), title(), rooms() [nomi], here() stanza guardata, alts() [nomi], alt() proposta guardata, hold(on) */
export function opinion(H) {
  const { esc } = H, KEEP = 'arredo-parere-' + (H.who ? H.who.id : 'file'), root = document.createElement('section'); root.id = 'par'; root.hidden = true; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Il tuo parere'); document.body.append(root); const q = s => root.querySelector(s);
  let a = { nome: '', esito: '', pref: '', note: [] }, sent = 0, busy = false, back = null; try { const o = JSON.parse(localStorage.getItem(KEEP)); if (o && Array.isArray(o.note)) a = { ...a, ...o }; } catch (e) { /* niente */ }
  const keep = () => { sent = 0; try { localStorage.setItem(KEEP, JSON.stringify(a)); } catch (e) { /* niente */ } }, say = t => { q('#psay').textContent = t; };
  let line = null; const link = () => line ||= (async () => { if (!H.who || !window.claude || !window.claude.use) return null; const [u, db] = await Promise.all([window.claude.use('user'), window.claude.use('db')]), uid = u && await u.id(); return db && uid ? { db, uid } : null; })().catch(() => null);
  function draw() {
    const P = H.alts(), R = H.rooms(), here = H.here(), y = q('.pin') ? q('.pin').scrollTop : 0;
    root.innerHTML = `<header><h2>Il tuo parere</h2><button class="round" data-c="x" aria-label="Chiudi"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="pin">
      ${P.length ? `<h3>Quale proposta preferisci?</h3><div class="ochips" role="group" aria-label="Proposta preferita">${P.map(n => `<button data-c="pref" data-v="${esc(n)}" aria-pressed="${a.pref === n}">${esc(n)}</button>`).join('')}</div>` : ''}
      <h3>Note</h3>${a.note.length ? `<ul class="pnote">${a.note.map((n, i) => `<li><span><b>${esc(n.r)}${n.p ? `, ${esc(n.p)}` : ''}</b>${esc(n.t)}</span><button data-c="del" data-v="${i}" aria-label="Togli la nota su ${esc(n.r)}">Togli</button></li>`).join('')}</ul>` : ''}
      <div class="pnew"><label><span>Su cosa</span><select id="pr"><option>Tutto il progetto</option>${R.map(n => `<option${n === here ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><label><span>Nota</span><textarea id="pt" rows="3" maxlength="600" placeholder="Che cosa cambieresti, che cosa ti piace"></textarea></label><button data-c="add">Aggiungi la nota</button></div>
      <h3>In breve</h3><div class="pesi" role="group" aria-label="Esito">${ESITI.map(([k, t, d]) => `<button data-c="esito" data-v="${k}" aria-pressed="${a.esito === k}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>
      <label class="pname"><span>Il tuo nome</span><input id="pn" maxlength="60" autocomplete="name" value="${esc(a.nome)}"></label></div>
      <footer><p id="psay" role="status"></p><button data-c="copy">Copia il testo</button><button class="main" data-c="send" hidden>Invia</button></footer>`; q('.pin').scrollTop = y; link().then(l => { const b = q('[data-c=send]'); if (b && l) b.hidden = false; });
  }
  const pend = () => { const t = q('#pt').value.trim(); if (!t) return false; const r = q('#pr').value, p = H.alts().length && r !== 'Tutto il progetto' ? H.alt() : ''; a.note.push({ r, t, ...(p ? { p } : {}) }); keep(); return true; }, empty = () => !a.esito && !a.pref && !a.note.length;
  async function send() {
    if (busy) return; if (pend()) draw(); if (empty()) return say('Scegli un esito o scrivi almeno una nota.'); if (!a.nome.trim()) { say('Scrivi il tuo nome, così si sa di chi è il parere.'); return q('#pn').focus(); } const l = await link(); if (!l) return say('Da qui non si può inviare: copia il testo e mandalo in un messaggio.'); busy = true; q('[data-c=send]').disabled = true; say('Invio');
    try { const s = await seal({ ...a, v: H.at }, H.code()), d = l.db.doc(DOC(l.uid)), was = await late(d.get(), 12000), r = was.exists ? { ...was.data().r } : {}; r[H.who.id] = { ...s, at: Date.now() }; await late(d.set({ r }), 12000); sent = 1; say('Inviato. Se cambi idea puoi inviarlo di nuovo.'); } catch (e) { console.warn(e); say(e && e.code === 'invalid_argument' ? 'Il tuo accesso permette solo di guardare: copia il testo e mandalo in un messaggio.' : 'L’invio non è riuscito. Riprova, oppure copia il testo e mandalo in un messaggio.'); }
    busy = false; if (q('[data-c=send]')) q('[data-c=send]').disabled = false;
  }
  function close() { if (root.hidden) return; if (q('#pt').value.trim()) pend(); root.hidden = true; document.body.classList.remove('dice'); if (back && back.isConnected) back.focus({ preventScroll: true }); }
  root.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const { c, v } = b.dataset; if (c === 'x') return close(); if (c === 'pref' || c === 'esito') { a[c] = a[c] === v ? '' : v; keep(); for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x.dataset.v === a[c]); return; } if (c === 'add') { if (!pend()) return q('#pt').focus(); draw(); return say('Nota aggiunta.'); } if (c === 'del') { a.note.splice(+v, 1); keep(); return draw(); } if (c === 'send') return send(); if (c === 'copy') { if (pend()) draw(); if (empty()) return say('Scegli un esito o scrivi almeno una nota.'); const t = spoken(a, H.title()); try { await navigator.clipboard.writeText(t); say('Copiato: incollalo in un messaggio o in un’email.'); } catch (x) { const n = document.createElement('textarea'); n.className = 'pcopy'; n.readOnly = true; n.value = t; q('.pin').append(n); n.focus(); n.select(); say('Copia il testo selezionato.'); } } });
  root.addEventListener('input', e => { if (e.target.id === 'pn') { a.nome = e.target.value; keep(); } }); root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  return { open() { if (!root.hidden) return close(); back = document.activeElement; draw(); root.hidden = false; document.body.classList.add('dice'); root.focus({ preventScroll: true }); }, close, get sent() { return sent; } };
}
export const when = day;
