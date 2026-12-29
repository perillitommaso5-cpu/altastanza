// Archivio clienti del gruppo: i colleghi di uno studio o di un negozio vedono gli stessi progetti, a che punto sono e chi li segue.
// Ognuno scrive solo il proprio registro; l'archivio e' la somma dei registri. Tutto e' cifrato con il codice del gruppo.
import { print } from './nuvola.js';
import { seal, unseal, random } from './cliente.js';
import * as store from './progetti.js';
import * as SC from './scatti.js';

export const PASSI = [['nuovo', 'Da iniziare'], ['corso', 'In lavorazione'], ['visto', 'Presentato'], ['si', 'Approvato'], ['fatto', 'Consegnato'], ['fermo', 'In pausa']];
const HERE = 'arredo-squadra', use = async n => { try { return window.claude?.use ? await window.claude.use(n) : null; } catch (e) { return null; } }, late = (p, ms = 15000) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('tempo')), ms))]);
const gidOf = async c => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('altastanza-gruppo:' + c)))].slice(0, 15).map(b => b.toString(16).padStart(2, '0')).join('');
const clean = c => (c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const pretty = c => c.replace(/(.{4})(?=.)/g, '$1-');

/** T: { S, pic(), changed() } */
export function team(T) {
  let db = null, uid = '', me = null, M = null, gid = '', regs = new Map(), state = 'chiuso', stop = null, line = Promise.resolve(), base = {}; try { base = JSON.parse(localStorage.getItem(HERE)) || {}; } catch (e) { /* vuoto */ }
  const keep = () => { try { localStorage.setItem(HERE, JSON.stringify(base)); } catch (e) { /* niente */ } }, set = s => { state = s; T.changed(); }, mine = () => regs.get(uid) || { who: '', cards: [], st: {}, gone: {} }, root = () => `squadre/${uid}`, queue = f => { const p = line.then(f); line = p.catch(() => {}); return p; }, conto = () => db.doc(`data/users/${uid}/_squadra`);

  /** registri dei colleghi con lo stesso codice; quelli che non si aprono non sono del gruppo */
  async function read(docs) { const next = new Map(); for (const d of docs) { const v = d.data(); if (v.g !== gid || !Array.isArray(v.parts)) continue; const was = regs.get(d.id); if (was && was.gen === v.gen) { next.set(d.id, was); continue; } const r = await unseal(v, M.code).catch(() => null); if (r && Array.isArray(r.cards)) next.set(d.id, { who: String(r.who || 'Collega'), cards: r.cards.filter(c => c && typeof c.id === 'string'), st: r.st || {}, gone: r.gone || {}, name: String(r.name || ''), gen: v.gen }); } return next; }
  function listen() { if (stop) stop(); set('apro'); const slow = setTimeout(() => { if (state === 'apro') set('fermo'); }, 15000); stop = db.collection('squadre').where('g', '==', gid).onSnapshot(s => { if (s.metadata.fromCache && state === 'apro') return; clearTimeout(slow); queue(async () => { if (!M) return; regs = await read(s.docs); const n = [...regs.values()].find(r => r.name); if (n && !M.name) { M.name = n.name; conto().set(M).catch(() => {}); } set('pronto'); }); }, () => { clearTimeout(slow); set('fermo'); }); }
  async function write(r) { const q = await seal({ name: M.name, who: (me && me.name) || r.who || 'Collega', cards: r.cards, st: r.st, gone: r.gone }, M.code); if (q.parts.length > 1) throw { code: 'troppo' }; const gen = random(8); await late(db.doc(root()).set({ g: gid, gen, at: Date.now(), ...q })); regs.set(uid, { ...r, who: (me && me.name) || r.who || 'Collega', name: M.name, gen }); T.changed(); }
  async function wipe(id, card) { for (let k = 0; card && k < (card.n || 0); k++) await db.doc(`${root()}/progetti/${id}-${card.gen}-${k}`).delete().catch(() => {}); }
  /** la somma dei registri: per ogni progetto vale la versione piu' recente */
  function all() { const G = {}, B = new Map(), Z = {}; for (const [u, r] of regs) { for (const k in r.gone) G[k] = Math.max(G[k] || 0, +r.gone[k] || 0); for (const k in r.st) if (!Z[k] || r.st[k].at > Z[k].at) Z[k] = { ...r.st[k], who: r.who }; for (const c of r.cards) if (!B.has(c.id) || c.at > B.get(c.id).at) B.set(c.id, { ...c, uid: u, who: r.who }); } return [...B.values()].filter(c => !(G[c.id] >= c.at)).map(c => ({ ...c, step: (Z[c.id] || {}).s || 'nuovo', note: (Z[c.id] || {}).n || '', moved: Z[c.id] })).sort((a, b) => b.at - a.at); }

  return {
    get state() { return state; }, get name() { return M ? M.name : ''; }, get code() { return M ? M.code : ''; }, get in() { return !!M; }, get people() { return [...regs].map(([u, r]) => ({ who: r.who, me: u === uid })); }, all, get me() { return uid; },
    async start() { if (state !== 'chiuso') return; state = 'apro'; const user = await use('user'), d = await use('db'); uid = user ? await user.id() : ''; if (!d || !uid) return set('assente'); db = d; me = await user.me().catch(() => null); try { const c = await late(conto().get()); M = c.exists && c.data().code ? { ...c.data() } : null; } catch (e) { return set('fermo'); } if (!M) return set('fuori'); gid = await gidOf(M.code); listen(); },
    retry() { state = 'chiuso'; return this.start(); },
    async create(name) { M = { code: random(16), name: name.trim().slice(0, 60) || 'Il nostro archivio' }; gid = await gidOf(M.code); try { await late(conto().set(M)); regs = new Map(); await write({ who: '', cards: [], st: {}, gone: {} }); } catch (e) { M = null; throw e; } listen(); },
    /** entra con il codice di un collega; false se nessuno usa quel codice */
    async join(text) { const code = clean(text); if (code.length !== 16) return false; const g = await gidOf(code), s = await late(db.collection('squadre').where('g', '==', g).get()), was = M; M = { code, name: '' }; gid = g; regs = new Map(); const found = await read(s.docs), n = [...found.values()].find(r => r.name); if (!n) { M = was; return false; } M.name = n.name; await late(conto().set(M)); regs = found; if (!regs.has(uid)) await write({ who: '', cards: [], st: {}, gone: {} }); listen(); return true; },
    async leave() { if (stop) stop(); stop = null; const r = mine(); await late(db.doc(root()).delete()); for (const c of r.cards) await wipe(c.id, c); await conto().delete().catch(() => {}); M = null; regs = new Map(); base = {}; keep(); set('fuori'); },
    /** mette il progetto aperto nell'archivio. 'altro' se un collega ha salvato dopo l'ultima versione vista qui */
    put: force => queue(async () => {
      const S = JSON.parse(JSON.stringify(T.S)), id = S.pid, last = all().find(c => c.id === id); delete S.prev; if (last && last.uid !== uid && !force && last.at > ((base[id] || {}).at || 0)) return { altro: last.who, at: last.at };
      const pic = T.pic(), wrap = foto => seal({ t: store.file(S, null, foto), pic }, M.code); let q = await wrap(await SC.packed(S)); if (q.parts.length > 16) q = await wrap(); /* senza foto: restano nel browser di chi le ha caricate */ if (q.parts.length > 16) throw { code: 'troppo' }; const gen = random(6); for (const [k, d] of q.parts.entries()) await late(db.doc(`${root()}/progetti/${id}-${gen}-${k}`).set({ d }), 30000);
      const r = mine(), old = r.cards.find(c => c.id === id), at = Math.max(Date.now(), last ? last.at + 1 : 0), { [id]: back, ...gone } = r.gone; void back; const card = { ...store.cardOf(S), at, place: (S.info || {}).place || '', n: q.parts.length, gen, salt: q.salt, iv: q.iv }; await write({ ...r, cards: [card, ...r.cards.filter(c => c.id !== id)], gone }); await wipe(id, old); base[id] = { at, h: await print({ S: T.S, pic }) }; keep(); return { ok: 1 };
    }),
    /** la versione piu' recente di un progetto; se qui c'e' del lavoro diverso, resta come copia */
    async open(id) { const c = all().find(x => x.id === id); if (!c) return null; const P = await Promise.all(Array.from({ length: c.n }, (_, k) => late(db.doc(`squadre/${c.uid}/progetti/${id}-${c.gen}-${k}`).get(), 30000))); if (P.some(p => !p.exists)) return null; const v = await unseal({ salt: c.salt, iv: c.iv, parts: P.map(p => p.data().d) }, M.code), q = v && store.parse(v.t); if (!q) return null; await SC.unpacked(q.foto); delete q.foto; q.S.pid = id;
      let kept = false; const own = T.S.pid === id ? { S: T.S, pic: T.pic() } : store.fetchOne(id); if (own && own.S) { const h = await print(own); if (h !== await print(q) && h !== (base[id] || {}).h) { const S = JSON.parse(JSON.stringify(own.S)); S.pid = store.newPid(); S.info = { ...S.info, name: ((S.info || {}).name || 'Progetto senza nome') + ', copia mia' }; kept = store.shelve(S, own.pic || ''); if (!kept) return { full: 1 }; } }
      base[id] = { at: c.at, h: await print(q) }; keep(); return { ...q, kept, who: c.uid === uid ? '' : c.who }; },
    step: (id, s, n) => queue(() => { const r = mine(), c = all().find(x => x.id === id) || {}; return write({ ...r, st: { ...r.st, [id]: { s: s ?? c.step ?? 'nuovo', n: String(n ?? c.note ?? '').slice(0, 160), at: Math.max(Date.now(), c.moved ? c.moved.at + 1 : 0) } } }); }),
    remove: id => queue(async () => { const r = mine(), old = r.cards.find(c => c.id === id), l = all().find(c => c.id === id); await write({ ...r, cards: r.cards.filter(c => c.id !== id), gone: { ...r.gone, [id]: Math.max(Date.now(), l ? l.at : 0) } }); await wipe(id, old); }),
    has: id => all().find(c => c.id === id)
  };
}
