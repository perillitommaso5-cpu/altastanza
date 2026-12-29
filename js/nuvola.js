// Salvataggio online: i progetti di chi ha un account seguono l'account, su qualunque dispositivo.
// Ogni persona scrive solo sotto il proprio indirizzo privato; gli altri, compreso chi possiede la pagina, non lo leggono.
import * as store from './progetti.js';
import { shelf } from './listini.js';
import * as SC from './scatti.js';
import { zip, unzip, to64, from64, pieces, seal, random, address, path } from './cliente.js';

const MEM = 'arredo-nube', LOOSE = ['cur', 'type', 'time', 'night', 'meas', 'life', 'prev', 'guided', 'dossier'], MAX = 6e6;
const mem = () => { try { return JSON.parse(localStorage.getItem(MEM)) || {}; } catch (e) { return {}; } }, note = m => { try { localStorage.setItem(MEM, JSON.stringify(m)); } catch (e) { /* niente */ } };
const flat = v => Array.isArray(v) ? '[' + v.map(x => flat(x === undefined ? null : x)).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + flat(v[k])).join() + '}' : JSON.stringify(v);
const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
/** impronta di un progetto: cambia solo se cambia il lavoro, non se si guarda un'altra stanza */
export const print = q => { const S = { ...q.S }; for (const k of LOOSE) delete S[k]; return hash(flat({ S, pic: q.pic || '' })); };
const late = (p, ms, v) => Promise.race([p, new Promise(r => setTimeout(() => r(v), ms))]), wait = ms => new Promise(r => setTimeout(r, ms));
const use = async n => { try { return window.claude?.use ? await window.claude.use(n) : null; } catch (e) { return null; } };

/** il progetto cifrato di un link, oppure una frase che spiega perche' non si apre */
export async function fetchShared({ uid, id }) {
  const db = await late(use('db'), 25000, null); if (!db) return 'Per aprire il progetto entra con il tuo account Claude, poi ricarica questa pagina. In alternativa chiedi a chi te l’ha mandato la presentazione in un file.';
  try { const d = await late(db.doc(path(uid, id)).get(), 25000, null); if (!d) return 'La connessione non risponde. Ricarica la pagina tra poco.'; if (!d.exists) return 'Questo link non è più attivo. Chiedi a chi te l’ha mandato una versione aggiornata.'; const h = d.data(), parts = await Promise.all(Array.from({ length: h.n }, (_, k) => db.doc(`${path(uid, id)}/parti/${h.gen}-${k}`).get())); if (parts.some(p => !p.exists)) return 'Il progetto è in aggiornamento. Ricarica la pagina tra poco.'; return { salt: h.salt, iv: h.iv, parts: parts.map(p => p.data().d) }; }
  catch (e) { return 'Il progetto non si apre in questo momento. Ricarica la pagina tra poco.'; }
}

/** A: { get S, pic(), open(S, pic), changed(), ask(tipo) }  Stati: attesa, assente, spento, sincronizzo, salvato, fermo, lettura, pieno */
export function cloud(A) {
  let db = null, uid = null, me = null, state = 'attesa', remote = new Map(), known = false, M = mem(), stop = null, line = Promise.resolve(), timer = 0, touched = 0, asked = '', born = Date.now(); const set = s => { if (s !== state) { state = s; A.changed(); } }, root = () => `data/users/${uid}`, on = () => !!db && !!uid && M.on === uid;
  const mine = pid => A.S.pid === pid ? { S: A.S, pic: A.pic() } : store.fetchOne(pid);
  const fail = e => { const c = e && e.code; console.warn('nuvola', c || e); set(c === 'quota_exceeded' ? 'pieno' : c === 'invalid_argument' ? 'lettura' : 'fermo'); };
  const retry = async f => { try { return await f(); } catch (e) { if (e && (e.code === 'unavailable' || e.code === 'resource_exhausted')) { await wait(900 + Math.random() * 1200); return f(); } throw e; } };
  const queue = f => (line = line.then(f).catch(fail)), keep = (pid, rev) => { M.base ||= {}; if (rev) M.base[pid] = rev; else delete M.base[pid]; note(M); };

  /** le immagini si salvano una volta sola, a pezzi, sotto il progetto; nel documento resta il loro nome */
  async function up(pid, q) {
    const imgs = new Map(), lift = async v => { if (typeof v === 'string' && v.length > 3000 && v.startsWith('data:image/')) { const h = await hash(v); imgs.set(h, v); return '@img:' + h; } if (Array.isArray(v)) return Promise.all(v.map(lift)); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) if (v[k] !== undefined) o[k] = await lift(v[k]); return o; } return v; };
    const rev = await print(q), { prev, ...own } = q.S; void prev; const foto = await SC.packed(own), body = await lift({ S: own, pic: q.pic || '', ...(Object.keys(foto).length ? { foto } : {}) }), dati = to64(await zip(JSON.stringify(body))); let tot = 0; for (const v of imgs.values()) tot += v.length; if (tot > MAX || dati.length > 230000) throw { code: 'quota_exceeded' };
    const doc = db.doc(`${root()}/${pid}`), was = remote.get(pid), have = new Set((was && was.imgs || []).map(x => x[0])), list = []; for (const [h, v] of imgs) { const p = pieces(v); list.push([h, p.length]); if (!have.has(h)) for (const [k, d] of p.entries()) await retry(() => doc.collection('img').doc(`${h}-${k}`).set({ d })); }
    const card = store.cardOf({ ...q.S, pid }); const line = was ? [...(was.line || []), was.rev].filter(x => x !== rev).slice(-40) : []; await retry(() => doc.set({ rev, card, dati, imgs: list, line, at: Date.now() })); remote.set(pid, { rev, card, dati, imgs: list, line }); keep(pid, rev);
    for (const [h, n] of was && was.imgs || []) if (!imgs.has(h)) for (let k = 0; k < n; k++) await doc.collection('img').doc(`${h}-${k}`).delete().catch(() => {}); return rev;
  }
  async function down(pid) {
    const r = remote.get(pid); if (!r) return null; const doc = db.doc(`${root()}/${pid}`), got = new Map(await Promise.all((r.imgs || []).map(async ([h, n]) => [h, (await Promise.all(Array.from({ length: n }, (_, k) => retry(() => doc.collection('img').doc(`${h}-${k}`).get())))).map(s => s.exists ? s.data().d : '').join('')])));
    const back = v => typeof v === 'string' ? (v.startsWith('@img:') ? got.get(v.slice(5)) || '' : v) : Array.isArray(v) ? v.map(back) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, back(x)])) : v; const q = store.parse(JSON.stringify({ tipo: 'arredamento-intelligente', ...back(JSON.parse(await unzip(from64(r.dati)))) })); if (!q) return null; await SC.unpacked(q.foto); delete q.foto; q.S.pid = pid; return q;
  }
  /** la versione online nasce da quella di qui? Se no, le due sono andate avanti per conto loro */
  const follows = (r, rev) => r.rev === rev || (r.line || []).includes(rev);
  /** confronta un progetto di qui con la sua copia online e porta avanti il piu' nuovo dei due */
  async function match(pid) {
    const q = mine(pid); if (!q || !q.S) return; const open = A.S.pid === pid, base = (M.base || {})[pid], r = remote.get(pid), here = await print(q);
    if (r && r.rev === here) return keep(pid, here); if (!r) { if (base && !open && base === here) { keep(pid, ''); store.forget(pid); return A.changed(); } if (open && !A.worth()) return; return void await up(pid, q); }
    if (r.rev === base) return void await up(pid, q); const dirty = here !== base || !!base && !follows(r, here);
    if (!open) { if (dirty) { const S = { ...q.S, pid: store.newPid(), info: { ...q.S.info, name: ((q.S.info || {}).name || 'Progetto senza nome') + ', copia di questo dispositivo' } }; if (!store.shelve(S, q.pic)) return; await up(S.pid, { S, pic: q.pic }); } keep(pid, ''); store.forget(pid); return A.changed(); }
    if (!dirty && (Date.now() - born < 20000 && !touched || !A.busy())) return take(pid); if (asked !== r.rev) { asked = r.rev; A.ask(dirty ? 'due' : 'nuovo'); }
  }
  async function take(pid = A.S.pid) { const rev = remote.get(pid)?.rev, q = await down(pid); if (!q) return; keep(pid, rev); asked = ''; A.open(q.S, q.pic, pid === A.S.pid); }
  /** si tiene questa versione: l'altra viene sostituita */
  const mineWins = () => queue(async () => { keep(A.S.pid, remote.get(A.S.pid)?.rev); asked = ''; await match(A.S.pid); set('salvato'); });
  /** si prende l'altra: quella di qui diventa una copia */
  const otherWins = () => queue(async () => { const S = JSON.parse(JSON.stringify(A.S)), pic = A.pic(), pid = S.pid; const here = await print({ S, pic }), r = remote.get(pid); if (here !== (M.base || {})[pid] || r && !follows(r, here)) { S.pid = store.newPid(); S.info = { ...S.info, name: ((S.info || {}).name || 'Progetto senza nome') + ', copia di questo dispositivo' }; if (store.shelve(S, pic)) await up(S.pid, { S, pic }); } await take(pid); set('salvato'); });
  const sweep = () => queue(async () => { if (!on() || !known) return; set('sincronizzo'); const ids = new Set([A.S.pid, ...store.list().map(p => p.id)].filter(Boolean)); for (const id of ids) await match(id); if (state === 'sincronizzo') set('salvato'); });
  /** i listini seguono l'account come i progetti: vince l'ultimo salvato, un'eliminazione vale ovunque */
  const LIS = '_listino-', racks = new Map(), rack = id => db.doc(`${root()}/${LIS}${id}`);
  async function hang(L) { const p = pieces(to64(await zip(JSON.stringify({ ...(L.marchio ? { marchio: 1, logo: L.logo, site: L.site, note: L.note } : {}), name: L.name, iva: L.iva, items: L.items })))), gen = random(6), was = racks.get(L.id); if (p.length > 24) throw { code: 'quota_exceeded' }; for (const [k, d] of p.entries()) await retry(() => rack(L.id).collection('parti').doc(`${gen}-${k}`).set({ d })); const v = { at: L.at, n: p.length, gen }; await retry(() => rack(L.id).set(v)); racks.set(L.id, v); for (let k = 0; was && k < (was.n || 0); k++) await rack(L.id).collection('parti').doc(`${was.gen}-${k}`).delete().catch(() => {}); }
  async function unhang(id) { const was = racks.get(id); if (!was || was.del) return; const v = { at: Date.now(), del: 1 }; await retry(() => rack(id).set(v)); racks.set(id, v); for (let k = 0; k < (was.n || 0); k++) await rack(id).collection('parti').doc(`${was.gen}-${k}`).delete().catch(() => {}); }
  const racksync = () => queue(async () => { await shelf.load(); for (const L of [...shelf.all]) { const r = racks.get(L.id); if (r && r.del) await shelf.drop(L.id, true); else if (!r || r.at < L.at) await hang(L); } for (const [id, r] of racks) { const L = shelf.all.find(x => x.id === id); if (r.del || L && L.at >= r.at) continue; const P = await Promise.all(Array.from({ length: r.n }, (_, k) => retry(() => rack(id).collection('parti').doc(`${r.gen}-${k}`).get()))); if (P.some(s => !s.exists)) continue; await shelf.put({ id, at: r.at, ...JSON.parse(await unzip(from64(P.map(s => s.data().d).join('')))) }, true); } });
  shelf.cloud = { put: L => { if (on() && known) queue(() => hang(L)); }, drop: id => { if (on() && known) queue(() => unhang(id)); } };
  function listen() {
    if (stop) stop(); known = false; set('sincronizzo'); const slow = setTimeout(() => { if (!known) set('fermo'); }, 12000);
    stop = db.collection(root()).onSnapshot(s => { if (s.metadata.fromCache && !known) return; const first = !known; known = true; clearTimeout(slow); remote = new Map(s.docs.filter(d => d.id[0] !== '_').map(d => [d.id, d.data()])); const pref = s.docs.find(d => d.id === '_conto'); links = pref && pref.data().links || {}; let news = first; for (const d of s.docs) if (d.id.startsWith(LIS)) { const id = d.id.slice(LIS.length), v = d.data(), o = racks.get(id); if (!o || o.at !== v.at) { racks.set(id, v); news = true; } } if (news) racksync(); if (first) return sweep(); const r = remote.get(A.S.pid); A.changed(); if (r && !s.metadata.hasPendingWrites && r.rev !== (M.base || {})[A.S.pid]) queue(() => match(A.S.pid)); }, e => { clearTimeout(slow); fail(e); });
  }
  let links = {}; const account = v => db.doc(`${root()}/_conto`).set(v);
  async function start() {
    const user = await use('user'), store2 = await use('db'); uid = user ? await user.id() : null; if (!store2 || !uid) return set('assente'); db = store2; me = await user.me(); if (M.on === undefined || M.on && M.on !== uid) { const p = await db.doc(`${root()}/_conto`).get().catch(() => null); links = p && p.exists && p.data().links || {}; if (p && p.exists && p.data().on && M.on === undefined) { M = { on: uid, base: {} }; note(M); } } if (on()) listen(); else set('spento');
  }
  start().catch(() => set('assente'));

  return {
    get state() { return state; }, get me() { return me; }, get on() { return on(); }, get can() { return !!db && !!uid; }, get links() { return links; },
    /** progetti che stanno online ma non in questo browser */
    away: () => on() ? [...remote].filter(([id]) => id !== A.S.pid && !store.list().some(p => p.id === id)).map(([id, r]) => ({ ...r.card, id, far: 1 })) : [], has: id => on() && remote.has(id),
    async enable() { try { await account({ on: true, links }); } catch (e) { return fail(e); } M = { on: uid, base: M.on === uid ? M.base : {} }; note(M); listen(); },
    async disable() { if (stop) stop(); stop = null; clearTimeout(timer); M = { on: false, base: M.base }; note(M); set('spento'); await account({ on: false, links }).catch(() => {}); },
    /** qualcosa e' cambiato qui: si salva a cose ferme */
    touch() { touched++; if (!on() || !known) return; clearTimeout(timer); timer = setTimeout(() => queue(async () => { if (!on()) return; const q = { S: A.S, pic: A.pic() }; if (await print(q) === (M.base || {})[A.S.pid]) { if (state === 'fermo') set('salvato'); return; } set('sincronizzo'); await match(A.S.pid); if (state === 'sincronizzo') set('salvato'); }), 2500); },
    stashed: id => { if (on() && known && id) queue(() => match(id)); }, fetch: id => down(id).then(q => { if (q) keep(id, remote.get(id).rev); return q; }), take: otherWins, mineWins,
    async forget(id) { if (!on()) return true; const r = remote.get(id); if (!r) return true; const doc = db.doc(`${root()}/${id}`); try { await this.unshare(id); await retry(() => doc.delete()); for (const [h, n] of r.imgs || []) for (let k = 0; k < n; k++) await doc.collection('img').doc(`${h}-${k}`).delete().catch(() => {}); remote.delete(id); keep(id, ''); return true; } catch (e) { fail(e); return false; } },
    /** prepara o aggiorna il link di un progetto: stesso indirizzo e stesso codice, contenuto nuovo */
    async share(pid, pack) {
      const L = links[pid] || { id: random(10), code: random(12) }, q = await seal(pack, L.code), p = path(uid, L.id); if (q.parts.length > 24) throw { code: 'troppo' }; const gen = random(6), doc = db.doc(p), was = await retry(() => doc.get()); for (const [k, d] of q.parts.entries()) await retry(() => db.doc(`${p}/parti/${gen}-${k}`).set({ d })); await retry(() => doc.set({ v: 1, n: q.parts.length, gen, salt: q.salt, iv: q.iv, at: Date.now() }));
      links = { ...links, [pid]: { ...L, n: q.parts.length, at: Date.now() } }; await account({ on: on(), links }); if (was.exists) { const h = was.data(); for (let k = 0; k < h.n; k++) await db.doc(`${p}/parti/${h.gen}-${k}`).delete().catch(() => {}); } return links[pid];
    },
    async unshare(pid) { const L = links[pid]; if (!L) return; const p = path(uid, L.id), d = await retry(() => db.doc(p).get()); await retry(() => db.doc(p).delete()); if (d.exists) { const h = d.data(); for (let k = 0; k < h.n; k++) await db.doc(`${p}/parti/${h.gen}-${k}`).delete().catch(() => {}); } const { [pid]: gone, ...rest } = links; void gone; links = rest; await account({ on: on(), links }); },
    /** risposte dei clienti al link di un progetto */
    async answers(pid) { const L = links[pid]; if (!L || !db) return []; const { answers } = await import('./parere.js'); return answers(db, L.id, L.code); },
    address: pid => links[pid] ? address(uid, links[pid].id) : ''
  };
}
