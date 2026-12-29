// La presentazione per il cliente: una fotografia del progetto, da guardare in 3D ma non da modificare.
// Viaggia in due modi: con un link e un codice (dati cifrati, li legge solo chi ha il codice) o in un unico file HTML.
import { MARK as LOGO } from './logo.js';
/** indirizzo della pagina: dentro il visualizzatore location non e' quello che vede chi guarda */
export const PAGE = 'https://claude.ai/artifact/GH9UpaynLJehFCepQ6SK5E';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PART = 180000, MARK = 'cliente-', enc = new TextEncoder(), dec = new TextDecoder();

/* ---------- byte, testo, compressione ---------- */
export const to64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8190) s += btoa(String.fromCharCode(...b.subarray(i, i + 8190))); return s; };
export const from64 = t => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; };
/** passa i byte in un compressore o decompressore. `max`: oltre questa misura si ferma, qualunque cosa dichiari il file */
export async function pass(b, S, max = 1.5e8) { const R = new Blob([b]).stream().pipeThrough(S).getReader(), l = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; if ((n += value.length) > max) { R.cancel().catch(() => {}); throw new Error('grande'); } l.push(value); } const out = new Uint8Array(n); n = 0; for (const v of l) { out.set(v, n); n += v.length; } return out; }
export const zip = t => pass(enc.encode(t), new CompressionStream('gzip')), unzip = async b => dec.decode(await pass(b, new DecompressionStream('gzip')));
export const pieces = (t, n = PART) => { const l = []; for (let i = 0; i < t.length; i += n) l.push(t.slice(i, i + n)); return l; };
export const random = n => { const out = []; while (out.length < n) for (const v of crypto.getRandomValues(new Uint8Array(n * 2))) if (v < 248 && out.length < n) out.push(ABC[v % 31]); return out.join(''); };

/* ---------- fotografia ---------- */
/** S: stato con le disposizioni gia' fissate stanza per stanza (`mine`). Restano fuori dati di lavoro e foto non usate */
export function snapshot(S) {
  const { rooms, home, levels, style, pal, own, finishes, cur, type, time, photos = {}, info = {}, fuori } = S, slim = q => Object.fromEntries(Object.entries(q).map(([id, r]) => { const c = { ...r }; delete c.kept; return [id, c]; })), bare = h => ({ noentry: h.noentry, te: h.te, pil: h.pil, img: null }), used = JSON.stringify([rooms, ...(levels ? Object.values(levels.off).map(q => q.rooms) : [])].flatMap(q => Object.values(q).map(r => r.look))), I = {}; for (const k of ['name', 'client', 'author', 'studio', 'logo']) if (info[k]) I[k] = info[k];
  return { v: 1, at: Date.now(), S: { rooms: slim(rooms), ...(home ? { home: bare(home) } : {}), ...(levels ? { levels: { list: levels.list, at: levels.at, off: Object.fromEntries(Object.entries(levels.off).map(([id, q]) => [id, { rooms: slim(q.rooms), home: bare(q.home), cur: q.cur }])) } } : {}), style, pal, own: (own || []).filter(o => o.id === pal), ...(S.mat ? { mat: S.mat.filter(m => JSON.stringify([rooms, levels]).includes('"' + m.id + '"')) } : {}), finishes, cur, type, time, guided: 1, ...(fuori ? { fuori } : {}), photos: Object.fromEntries(Object.entries(photos).filter(([k]) => used.includes(k))), info: I } };
}

/* ---------- link e codice ---------- */
const hexed = s => [...enc.encode(s)].map(b => /[a-zA-Z0-9]/.test(String.fromCharCode(b)) ? String.fromCharCode(b) : '-' + b.toString(16).padStart(2, '0')).join('');
const plain = s => dec.decode(Uint8Array.from([...s.matchAll(/-([0-9a-f]{2})|([a-zA-Z0-9])/g)].map(m => m[1] ? parseInt(m[1], 16) : m[2].charCodeAt(0))));
export const address = (uid, id) => `${PAGE}#${MARK}${id}-${hexed(uid)}`;
export function visiting(hash = location.hash) { const m = /^#cliente-([a-zA-Z0-9]{6,20})-([a-zA-Z0-9-]{1,200})$/.exec(hash); if (!m) return null; try { return { id: m[1], uid: plain(m[2]) }; } catch (e) { return null; } }
export const path = (uid, id) => `condivisi/${uid}/progetti/${id}`;
const neat = c => c.toUpperCase().replace(/[^A-Z0-9]/g, ''), keyOf = async (code, salt, use) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, await crypto.subtle.importKey('raw', enc.encode(neat(code)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [use]);
export async function seal(pack, code) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), b = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(code, salt, 'encrypt'), await zip(JSON.stringify(pack))); return { salt: to64(salt), iv: to64(iv), parts: pieces(to64(new Uint8Array(b))) }; }
export async function unseal(q, code) { let b; try { b = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: from64(q.iv) }, await keyOf(code, from64(q.salt), 'decrypt'), from64(q.parts.join(''))); } catch (e) { return null; } return JSON.parse(await unzip(new Uint8Array(b))); }

/* ---------- porta d'ingresso di chi riceve il link ---------- */
/** chiede il codice e restituisce la fotografia; non si chiude finche' il codice non e' giusto */
export function knock(who, check) {
  const E = document.createElement('section'); E.id = 'knock'; E.innerHTML = `<form>${LOGO}<h1>Il tuo progetto, in 3D</h1><p id="knt">Apro il progetto.</p><div id="knf" hidden><label for="knc">Codice ricevuto insieme al link</label><input id="knc" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="ABCD-EFGH-JKMN"><button class="main" id="knb">Entra</button></div></form>`; document.body.append(E);
  const $ = i => E.querySelector('#' + i), say = t => { $('knt').textContent = t; }, KEEP = 'arredo-codice-' + who.id; let q = null, busy = false, done;
  const attempt = async (code, quiet) => { if (busy || !q) return; busy = true; $('knb').disabled = true; if (!quiet) say('Controllo il codice.'); const p = await unseal(q, code).catch(() => null); busy = false; $('knb').disabled = false; if (!p) { $('knf').hidden = false; say(quiet ? 'Scrivi il codice per entrare.' : 'Questo codice non apre il progetto. Controlla di averlo copiato tutto.'); $('knc').focus(); $('knc').select(); return; } try { sessionStorage.setItem(KEEP, code); } catch (e) { /* niente */ } E.remove(); done(p); };
  E.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (neat($('knc').value).length < 8) { say('Il codice è incompleto: copialo tutto.'); return; } attempt($('knc').value); });
  check(who).then(r => { if (typeof r === 'string') return say(r); q = r; let c = ''; try { c = sessionStorage.getItem(KEEP) || ''; } catch (e) { /* niente */ } if (c) return attempt(c, true); $('knf').hidden = false; say('Scrivi il codice per entrare.'); $('knc').focus(); });
  return new Promise(r => { done = r; });
}

/* ---------- un solo file ---------- */
const read = async p => { const r = await fetch(new URL('../' + p, import.meta.url)); if (!r.ok) throw new Error(p); return r; }, text = async p => (await read(p)).text(), bytes = async p => new Uint8Array(await (await read(p)).arrayBuffer());
/** tutto il necessario in una pagina che si apre senza rete e senza account */
export async function bundle(pack, title) {
  const mods = {}, dirOf = p => p.slice(0, p.lastIndexOf('/') + 1), join = (from, to) => new URL(to, 'http://x/' + from).pathname.slice(1), visit = async p => { if (mods[p] !== undefined) return; mods[p] = ''; let t = await text(p); const need = new Set(); t = t.replace(/(\bfrom\s*|\bimport\s*)(["'])(\.{1,2}\/[^"']+)\2/g, (m, a, q, to) => { const f = join(p, to); need.add(f); return `${a}${q}#${f}${q}`; }); if (/\bfrom\s*["']three["']/.test(t)) need.add('lib/three.module.min.js'); mods[p] = t; void dirOf; await Promise.all([...need].map(visit)); };
  const [page, css, serif, sans, bold] = await Promise.all([text('index.html'), Promise.all(['site', 'home', 'fuori', 'ufficio', 'sito'].map(n => text(`css/${n}.css`))), bytes('lib/fonts/bodoni.ttf'), bytes('lib/fonts/hanken.ttf'), bytes('lib/fonts/hanken-b.ttf'), visit('js/app.js'), pack.models && Object.keys(pack.models).length ? visit('lib/GLTFLoader.js') : null]);
  const [veri, arredi] = await Promise.all([import('./veri.js'), import('./arredi.js')]), img = Object.fromEntries((await Promise.all([...veri.FILES, ...arredi.FILES].map(async p => { try { return [p, `data:${/json$/.test(p) ? 'application/json' : 'image/webp'};base64,${to64(await bytes(p))}`]; } catch (e) { console.warn(p, e); return null; } }))).filter(Boolean)); // se una immagine manca, quella superficie resta disegnata
  const face = (n, w, b) => `@font-face{font-family:"${n}";font-weight:${w};src:url(data:font/ttf;base64,${to64(b)})}`, body = new DOMParser().parseFromString(page, 'text/html').querySelector('#app').outerHTML, safe = t => t.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), data = to64(await zip(JSON.stringify({ mods, pack, img })));
  return `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><title>${safe(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${face('Bodoni Moda', '400 500', serif)}${face('Hanken Grotesk', '400 500', sans)}${face('Hanken Grotesk', '600 700', bold)}${css.join('\n').replace(/<\/style/gi, '')}</style></head><body>${body}
<script type="text/plain" id="dati">${data}</script>
<script>(async()=>{try{const s=atob(document.getElementById('dati').textContent),b=Uint8Array.from(s,c=>c.charCodeAt(0)),t=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(),d=JSON.parse(t),u=p=>'data:text/javascript;charset=utf-8,'+encodeURIComponent(d.mods[p]),m={three:'#lib/three.module.min.js'},I={};for(const p in d.mods)I['#'+p]=u(p);I.three=I[m.three];const e=document.createElement('script');e.type='importmap';e.textContent=JSON.stringify({imports:I});document.head.append(e);window.__cliente=d.pack;window.__beni=d.img;await import('#js/app.js')}catch(e){console.error(e);document.getElementById('loadt').textContent='Questo browser non riesce ad aprire la presentazione. Prova con una versione recente di Chrome, Edge, Safari o Firefox.'}})()</script></body></html>`;
}
