// Il sito attorno allo strumento: una casa vera, costruita dallo stesso motore, che si muove con lo scorrimento.
import * as THREE from 'three';
import { MARK } from './logo.js';

const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const STILI = [['contemporaneo', 'Contemporaneo'], ['japandi', 'Japandi'], ['deco', 'Art Déco'], ['midcentury', 'Mid-century'], ['mediterraneo', 'Mediterraneo']], FIELD = '#12191b';
const ORE = [['giorno', 'Giorno', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'], ['tramonto', 'Tramonto', 'M7.5 16a4.5 4.5 0 0 1 9 0M2.5 16h19M6 20h12M12 5v3.5M4.7 8.7l1.7 1.7M19.3 8.7l-1.7 1.7'], ['notte', 'Notte', 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z']];
const FOGLI = [['copertina', 'Copertina'], ['prospettive', 'Ogni stanza, da più lati'], ['abaco', 'Elenco degli arredi']];
/** mestiere: nome sul pulsante, percorso in aiuto.js, promessa, tre cose utili, immagine vera dello strumento con la sua descrizione */
const CHI = [
  ['Interior designer', 'interni', 'Più proposte, una scelta chiara.', ['Confronti due o tre soluzioni per la stessa stanza', 'Prepari il moodboard', 'Il cliente approva o lascia una nota, stanza per stanza'], 'dossier-palette', 'Foglio con palette e materiali'],
  ['Architetto', 'architetti', 'Controlli subito se l’arredo ci sta.', ['Ingombri e passaggi si verificano mentre sposti', 'Soffitti inclinati e lucernari compresi', 'Porti la pianta nel CAD in DXF e il modello nel BIM in IFC'], 'dossier-pianta', 'Pianta quotata di una stanza'],
  ['Geometra', 'geometri', 'Dallo stato di fatto alle tavole.', ['Parti dalla planimetria catastale', 'Segni demolizioni e costruzioni', 'Ottieni verifiche, impianti e computo in PDF'], 'aiuto/tavole-2', 'Tavola di demolizioni e costruzioni'],
  ['Negozio d’arredo', 'negozio', 'Il preventivo nasce con il cliente davanti.', ['Ricostruisci la sua stanza insieme a lui', 'Abbini i prodotti del tuo listino', 'I colleghi ritrovano ogni cliente nell’archivio'], 'aiuto/preventivo-2', 'Preventivo con arredi e prezzi'],
  ['Agente immobiliare', 'agenti', 'La casa vuota si mostra arredata.', ['Prepari la scheda dell’immobile', 'Scarichi foto e video prima e dopo', 'Ogni immagine dice che è una simulazione'], 'aiuto/immobile-2', 'Le stanze di una casa, vuote e arredate'],
  ['Arredo casa mia', 'casa', 'Scopri se ci sta, prima di comprare.', ['Fissi un budget e vedi quanto resta', 'Inserisci i mobili che hai già', 'Dal telefono li guardi nella tua stanza vera'], 'sito-stanza', 'Un soggiorno arredato in 3D']];
const FAQ = [['Serve un account?', 'Non per lavorare: si apre e si comincia subito, senza installare nulla. L’account serve solo per salvare i progetti online e creare link per i clienti.'], ['Quali planimetrie legge?', 'PDF, foto e scansioni, meglio se nitide e in scala, e i disegni CAD in DXF, con le misure esatte. Un DWG va prima salvato come DXF. Il riconoscimento va sempre controllato: l’editor serve a correggere muri, porte e misure.'], ['Posso usare prodotti veri, con i prezzi?', 'Sì. Carichi il listino di un marchio o del negozio in Excel o CSV, abbini i prodotti ai mobili e ottieni un preventivo con sconti e IVA. Se il marchio fornisce anche i modelli 3D, nella stanza vedi il prodotto vero; altrimenti il mobile di esempio ne prende le misure. Senza listino scrivi prodotti e prezzi a mano.'], ['Dove finiscono planimetrie e progetti?', 'Di partenza restano nel tuo browser. Se entri con il tuo account puoi attivare il salvataggio online: li ritrovi sugli altri dispositivi e li vedi solo tu. Puoi sempre salvarne una copia su file.'], ['Come lo mostro al cliente?', 'Con il dossier PDF oppure con una presentazione in 3D, da aprire con un link e un codice o in un file da mandare per email. Il cliente guarda e può lasciarti osservazioni o approvare, senza modificare il progetto.'], ['Posso inserire i mobili che ho già?', 'Sì. Scegli il tipo, scrivi le misure e, se vuoi, prendi i colori da una foto. Se hai un modello 3D in formato GLB entra così com’è. I tuoi mobili non contano nel budget.'], ['Posso vedere un arredo a casa mia dal telefono?', 'Sì, con la realtà aumentata, a grandezza vera: su iPhone si apre da Safari, su Android scarichi il modello e lo apri con un visualizzatore 3D.'], ['I colleghi possono lavorare sugli stessi clienti?', 'Sì. Crei l’archivio del gruppo e dai il codice ai colleghi: ognuno vede i progetti, a che punto sono e chi li segue. Se due persone cambiano lo stesso progetto, lo strumento avvisa prima di sostituire una versione.'], ['Gli arredi sono prodotti veri?', 'Quelli di partenza no: sono modelli di esempio con misure realistiche, senza marca e senza prezzo. I prodotti veri entrano con i cataloghi dei marchi, dall’area brand.'], ['Il dossier sostituisce un progetto esecutivo?', 'No. Dossier e tavole tecniche servono a presentare e a coordinarsi: misure, verifiche, impianti e computo sono indicativi e vanno controllati sul posto da un tecnico prima di ordinare, costruire o presentare pratiche.']], PRIME = 5;

/** A: { stage | null, sample(stile) -> stanze, has() -> nome del progetto aperto o '', enter(nuovo), it } */
const job1 = i => { const [t, k, h, l, img, alt] = CHI[i]; return `<div class="smes"><div><h3>${h}</h3><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul><button data-aiuto="chi:${k}" aria-label="Da dove cominciare: ${t}">Da dove cominciare</button></div><img src="img/${img}.webp" loading="lazy" alt="${alt}"></div>`; };
export function site(A) {
  const { stage, it } = A, root = document.createElement('div'); root.id = 'site'; root.tabIndex = -1; root.hidden = true; document.body.append(root); const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  let on = false, live = false, P = 0, goal = 0, raf = 0, keys = [], secs = [], when = 'giorno', hour = 'giorno', style = 'contemporaneo', drawn = '', fade = 0;
  /** la guida passa dalla stessa strada del dossier: nel visualizzatore un collegamento non basta */
  async function guide(b) { const say = t => { const e = q('.ssay'); if (e) e.textContent = t; }; b.disabled = true; say('Preparo la guida.'); try { const r = await fetch(new URL('../guida/guida-allo-strumento.pdf', import.meta.url)); if (!r.ok) throw new Error(r.status); say(await A.save('guida-altastanza.pdf', new Blob([await r.arrayBuffer()], { type: 'application/pdf' }))); } catch (e) { console.error(e); say('La guida non si è caricata. Riprova tra poco.'); } b.disabled = false; }
  const cta = () => { const n = A.has(); return n ? `<button class="main" data-s="go">Riprendi “${A.esc(n)}”</button><button data-s="new">Nuovo progetto</button>` : '<button class="main" data-s="go">Inizia</button><button data-prova="single">Prova una stanza</button>'; };
  function html() {
    root.innerHTML = `<div class="sback" aria-hidden="true">${['casa', 'pianta', 'stile'].map((k, i) => `<img data-i="${i}" ${i ? 'data-src' : 'src'}="img/sito-${k}.webp" alt="">`).join('')}</div><div class="slabs" id="slabs" aria-hidden="true"></div>
    <header class="snav"><button class="slogo" data-to="top">${MARK}<span>Altastanza</span></button><nav aria-label="Sezioni" id="snav">${[['come', 'Come funziona'], ['chi', 'Per chi'], ['domande', 'Domande']].map(([k, t]) => `<button data-to="${k}">${t}</button>`).join('')}</nav><button class="smenu" data-s="menu" aria-expanded="false" aria-controls="snav">Menu</button><button class="main" data-s="go">${A.has() ? 'Riprendi' : 'Inizia'}</button></header>
    <section class="sc shero" id="s-top"><div class="sin"><div class="stx"><h1>Mostra al cliente la casa già arredata</h1><p>Carichi la planimetria, arredi in 3D e consegni un dossier con il tuo logo.</p><div class="sbtn">${cta()}</div><p class="sgra">Non serve registrarsi.</p></div></div></section>
    <section class="sc" id="s-come"><div class="sin"><div class="stx"><h2><small>Primo passo</small>Carica la planimetria</h2><p>Va bene un PDF, una foto o una scansione. Le stanze compaiono con le loro misure e le correggi quando vuoi.</p></div></div></section>
    <section class="sc"><div class="sin"><div class="stx"><h2><small>Secondo passo</small>Arreda in 3D</h2><p>Scegli lo stile: ogni proposta tiene conto di porte, finestre e passaggi. Prova su questa casa.</p><div class="schips" id="sstili" role="group" aria-label="Stile della casa di esempio">${STILI.map(([k, n]) => `<button data-stile="${k}" aria-pressed="${k === style}">${n}</button>`).join('')}</div><div class="schips" id="sore" role="group" aria-label="Momento della giornata">${ORE.map(([k, n, d]) => `<button data-ora="${k}" aria-pressed="${k === hour}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${n}</button>`).join('')}</div></div></div></section>
    <div class="ssolid">
      <section class="sdos" id="s-dossier"><div class="swrap"><div class="sduo"><h2><small>Terzo passo</small>Consegna il progetto</h2><p>Un PDF con il tuo logo: viste, piante con le misure ed elenco degli arredi. Oppure una presentazione in 3D, che il cliente gira da solo.</p></div>
        <div class="sfogli">${FOGLI.map(([k, n], i) => `<button data-foglio="${i}"><img src="img/dossier-${k}.webp" width="1200" height="848" loading="lazy" alt="Foglio del dossier: ${n}"><span>${n}</span></button>`).join('')}</div></div></section>
      <section class="schi" id="s-chi"><div class="swrap"><h2>Che lavoro fai?</h2><div class="schips" id="smest" role="group" aria-label="Il tuo lavoro">${CHI.map(([t], i) => `<button data-chi="${i}" aria-pressed="${!i}">${t}</button>`).join('')}</div><div id="schi" aria-live="polite">${job1(0)}</div></div></section>
      <section class="sfaq" id="s-domande"><div class="swrap sduo"><div class="sguida"><h2>Domande</h2><p>Per i dettagli ci sono le guide, una per funzione e una per mestiere.</p><button data-aiuto="tutto">Apri le guide</button><button class="alink" data-s="guide">Scarica la guida completa (PDF, 11 MB)</button><p class="ssay" role="status"></p></div><div>${FAQ.map(([t, d], i) => `<details${i < PRIME ? '' : ' hidden'}><summary>${t}</summary><p>${d}</p></details>`).join('')}<button class="alink" data-s="more">Altre ${FAQ.length - PRIME} domande</button></div></div></section>
      <section class="sfine"><div class="swrap"><h2>Prova ora, da dove preferisci</h2><div class="spart">${[['', 'Ho la planimetria', 'PDF, foto o scansione'], ['single', 'Provo una stanza', 'Già arredata, la cambi come vuoi'], ['demo', 'Guardo un esempio', 'Una casa già disegnata']].map(([k, t, d]) => `<button data-prova="${k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div></div></section>
      <section class="sbrand" id="s-brand"><div class="swrap"><p><b>Produci arredi?</b> Carica i tuoi modelli 3D: entrano nelle stanze così come sono.</p><button data-s="brand">Apri l’area brand</button></div></section>
      <footer class="sfoot"><div class="swrap"><span class="slogo">${MARK}<span>Altastanza</span></span><p>Versione di prova. Arredi di esempio, non in vendita. I tuoi file restano sul tuo dispositivo.</p></div></footer>
    </div>
    <dialog class="szoom" id="szoom"><button class="round" data-s="shut" aria-label="Chiudi"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><img alt=""></dialog>`;
    secs = qa('.sc'); if (!stage) { root.classList.add('flat'); q('#sstili').remove(); q('#sore').remove(); for (const i of qa('[data-src]')) i.src = i.dataset.src; }
  }

  /* ---------- la camera segue lo scorrimento ---------- */
  const narrow = () => innerWidth < 761 || innerWidth < 941 && innerHeight > innerWidth;
  function frame(i) { const W = innerWidth, H = root.clientHeight; if (narrow()) return { l: 0, r: 0, t: 62, b: Math.round(H * 0.44) }; return { l: Math.round(i ? Math.min(W * 0.43, W * 0.044 + 590) : Math.min(W * 0.44, W * 0.02 + 690)), r: W * 0.012, t: 74, b: 24 }; }
  function shot(pts, az, el, k, f) {
    const dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), z = dir.clone(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), R = pts.map(p => [p.dot(x), p.dot(y), p.dot(z)]), mid = n => { const v = R.map(r => r[n]); return (Math.min(...v) + Math.max(...v)) / 2; };
    const tg = V(0, 0, 0).addScaledVector(x, mid(0)).addScaledVector(y, mid(1)).addScaledVector(z, mid(2)), w = Math.max(120, innerWidth - f.l - f.r), h = Math.max(120, root.clientHeight - f.t - f.b), t = Math.tan(stage.cam.fov * Math.PI / 360); let D = 0; for (const p of pts) { const v = p.clone().sub(tg); D = Math.max(D, v.dot(z) + Math.abs(v.dot(x)) / (t * w / h * 0.97), v.dot(z) + Math.abs(v.dot(y)) / (t * 0.95)); } return { tg, az, el, D: D * k, f };
  }
  function cams() {
    if (!live) return; const box = (ms, h) => ms.flatMap(m => m.foot.flatMap(([x, z]) => [V(x, 0, z), V(x, h, z)])), all = box(stage.rooms, 1.3), n = narrow();
    keys = [shot(all, 0.5, n ? 0.95 : 0.8, n ? 1 : 0.99, frame(0)), shot(all, 0, 1.54, 1.02, frame(1)), shot(all, -0.42, 0.78, n ? 1 : 0.95, frame(2))]; // il giro tra due inquadrature prende la via piu' breve
    for (let i = 1; i < keys.length; i++) { while (keys[i].az - keys[i - 1].az > Math.PI) keys[i].az -= 2 * Math.PI; while (keys[i].az - keys[i - 1].az < -Math.PI) keys[i].az += 2 * Math.PI; } place();
  }
  /** a che punto e' la pagina: un numero intero e' una scena ferma, in mezzo si viaggia */
  let marks = [], spots = [], vh = 1; const down = e => e.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
  function survey() { vh = root.clientHeight; marks = secs.map(s => [s.offsetTop, s.offsetHeight]); spots = ['come', 'chi', 'domande'].map(k => [k, down(q('#s-' + k))]); }
  function where() { const y = root.scrollTop; for (let i = 0; i < marks.length; i++) { const a = marks[i][0], b = a + marks[i][1] - vh; if (y <= b || i === marks.length - 1) return { p: i, in: clamp((y - a) / Math.max(1, b - a), 0, 1), y }; const n = marks[i + 1][0]; if (y < n) return { p: i + (y - b) / (n - b), in: 0, y }; } return { p: 0, in: 0, y }; }
  function place() {
    if (!live) return; const i = Math.min(keys.length - 1, Math.floor(P)), t = CALM ? Math.round(P - i) : soft(P - i), a = keys[i], b = keys[Math.min(keys.length - 1, i + 1)], f = {}; for (const k of ['l', 't', 'r', 'b']) f[k] = lerp(a.f[k], b.f[k], t);
    const el = lerp(a.el, b.el, t), az = lerp(a.az, b.az, t) + (CALM ? 0 : turn * (1 - soft(clamp(Math.abs(P - 1) < 1 ? 1 - Math.abs(P - 1) : 0, 0, 1)))), D = lerp(a.D, b.D, t) + (i !== i + t ? Math.sin(Math.PI * t) * 0.6 : 0), tg = a.tg.clone().lerp(b.tg, t); stage.camAnim = null; stage.frameIn(f); stage.orbit.target.copy(tg); stage.cam.position.set(tg.x + Math.sin(az) * Math.cos(el) * D, tg.y + Math.sin(el) * D, tg.z + Math.cos(az) * Math.cos(el) * D); stage.cam.lookAt(tg); stage.dirty = true;
    const o = clamp(1 - Math.abs(P - 1) * 5, 0, 1); if (o !== veil) q('#slabs').style.opacity = veil = o;
  }
  let veil = -1, turn = 0, tgoal = 0;
  let at = 0, held = 0, here = ''; function step(now) { raf = 0; if (!on || !live) return; const d = goal - P, e = tgoal - turn, dt = Math.min(64, now - (at || now - 16)), k = CALM || window.__still ? 1 : 1 - Math.exp(-dt / 105); at = now; P = Math.abs(d) < 0.001 ? goal : P + d * k; turn = Math.abs(e) < 0.0008 ? tgoal : turn + e * k; place(); daylight(); if (P !== goal || turn !== tgoal) raf = requestAnimationFrame(step); else at = 0; }
  function scroll() {
    const w = where(); goal = w.p; tgoal = w.in * 0.16; root.classList.toggle('far', w.y > 40); const n = Math.round(w.p), k = (spots.filter(v => w.y + vh * 0.4 >= v[1]).pop() || [''])[0]; if (k !== here) { here = k; for (const b of qa('#snav [data-to]')) if (b.dataset.to === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); } if (!live) for (const im of qa('.sback img')) im.classList.toggle('on', +im.dataset.i === (stage ? 0 : n));
    if (live && !raf && !held && (goal !== P || tgoal !== turn)) raf = requestAnimationFrame(step);
  }
  function daylight() { const w = P > 1.6 ? hour : 'giorno'; if (w === when) return; when = w; stage.dusk = w === 'tramonto'; stage.setNight(w === 'notte'); stage.dirty = true; }
  function labels(l) { const b = q('#slabs'); if (!live || +b.style.opacity <= 0 && b.children.length) return; if (b.children.length !== l.length || drawn !== style) { drawn = style; b.innerHTML = l.map(r => { const m = stage.rooms.find(v => v.kind === r.id); return `<span><b>${A.esc(m.title)}</b>${it(m.size, 1)} m²</span>`; }).join(''); } l.forEach((r, i) => { b.children[i].style.transform = `translate(${Math.round(r.mid[0])}px,${Math.round(r.mid[1])}px) translate(-50%,-50%)`; }); }

  /* ---------- la casa di esempio ---------- */
  let job = 0;
  /** la casa si costruisce una stanza alla volta, mentre la pagina resta fluida: fino ad allora si vede l'immagine, o la casa di prima */
  async function build(first) {
    const me = ++job, ok = () => on && me === job, list = await A.sample(style, narrow(), ok); if (!ok() || !await stage.setHouseSoft(list, ok)) return;
    stage.rooms.forEach((m, i) => { m.title = list[i].name; m.size = list[i].m2; }); stage.setField(FIELD); live = true; if (first) { survey(); const w = where(); P = goal = w.p; turn = tgoal = w.in * 0.16; } cams(); daylight(); if (first && P < 0.5) stage.raise(1500);
    stage.draw(); root.classList.add('live'); root.classList.remove('busy'); window.__site = true; await stage.warm(null, ok, ['tramonto']); if (ok()) await stage.warm(null, ok, ['notte']);
  }
  const fail = e => { console.error(e); live = false; root.classList.remove('busy', 'live'); };
  /** da mostrare man mano che si scende: solo cio' che sta ancora sotto lo schermo */
  let eye = null, tall = null; function reveal() {
    if (CALM || window.__still) return; eye = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.remove('wait'); eye.unobserve(e.target); } }, { root, rootMargin: '0px 0px -8% 0px' }); for (const e of qa('.ssolid h2,.sduo>p,.sfogli button,.sfaq details')) { e.classList.add('wait'); eye.observe(e); }
  }
  function open() {
    if (on) return; on = true; html(); root.hidden = false; document.body.classList.add('onsite'); document.getElementById('app').inert = true; root.scrollTop = 0; here = ''; veil = -1; held = at = 0; P = goal = turn = tgoal = 0; survey(); tall = new ResizeObserver(survey); tall.observe(q('.ssolid')); reveal(); scroll(); if (!stage) return; stage.led = true; root.classList.remove('live'); when = 'giorno'; stage.dusk = false; stage.night = false; stage.setNight(false);
    setTimeout(() => { if (on) build(true).catch(fail); }, window.__still ? 0 : 120);
  }
  function close() { if (!on) return; on = false; job++; if (eye) eye.disconnect(); if (tall) tall.disconnect(); clearTimeout(held); live = false; cancelAnimationFrame(raf); raf = 0; root.hidden = true; root.innerHTML = ''; document.body.classList.remove('onsite'); document.getElementById('app').inert = false; if (stage) { stage.led = false; stage.dropHouse(); stage.mode = 'orbit'; } }
  const menu = v => { root.classList.toggle('menu', v); q('.smenu').setAttribute('aria-expanded', v); };
  /** porta a una sezione. Verso le pagine chiare la casa, che non si vedrebbe, resta ferma: tutta la macchina serve allo scorrimento */
  let trip = 0; function travel(k) {
    const s = q('#s-' + k), solid = !s.classList.contains('sc'), top = Math.round(down(s)) - (solid ? q('.snav').offsetHeight - 1 : 0); for (const e of s.querySelectorAll('.wait')) e.classList.remove('wait'); clearTimeout(held); held = 0;
    if (CALM) root.scrollTop = top; else {
      // se la pagina e' ancora occupata a preparare la casa lo scorrimento dolce puo' non partire: allora si va dritti
      let mine = true; const off = () => { mine = false; }, end = () => { clearTimeout(held || late); held = 0; root.removeEventListener('scrollend', end); for (const v of ['wheel', 'touchstart', 'keydown']) root.removeEventListener(v, off); if (!on) return; if (mine && Math.abs(root.scrollTop - top) > 3 && me === trip) root.scrollTop = top; scroll(); }, me = ++trip, late = setTimeout(end, 1500); if (solid) held = late;
      for (const v of ['wheel', 'touchstart', 'keydown']) root.addEventListener(v, off, { passive: true, once: true }); root.addEventListener('scrollend', end); root.scrollTo({ top, behavior: 'smooth' });
    } s.tabIndex = -1; s.focus({ preventScroll: true });
  }
  root.addEventListener('scroll', scroll, { passive: true }); root.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); q('.smenu').focus(); } });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) { menu(false); if (e.target.id === 'szoom') e.target.close(); return; } const d = b.dataset;
    if (d.prova !== undefined) return A.enter(true, d.prova); if (d.s === 'go') return A.enter(false); if (d.s === 'new') return A.enter(true); if (d.s === 'shut') return q('#szoom').close(); if (d.s === 'guide') return guide(b); if (d.s === 'brand') return A.brand();
    if (d.s === 'more') { const l = qa('.sfaq details[hidden]'); for (const x of l) { x.hidden = false; x.classList.remove('wait'); } b.remove(); return l[0].querySelector('summary').focus(); }
    if (d.chi) { for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b); q('#schi').innerHTML = job1(+d.chi); return; }
    if (d.s === 'menu') return menu(b.getAttribute('aria-expanded') !== 'true'); menu(false); if (d.to) return travel(d.to);
    if (d.foglio) { const z = q('#szoom'), [k, n] = FOGLI[d.foglio]; z.querySelector('img').src = `img/dossier-${k}.webp`; z.querySelector('img').alt = 'Foglio del dossier: ' + n; return z.showModal(); }
    if (d.ora) { hour = d.ora; for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b); return daylight(); }
    if (d.stile && d.stile !== style && live) { style = d.stile; for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b); root.classList.add('busy'); clearTimeout(fade); fade = setTimeout(() => { if (on) build().catch(fail); }, 40); }
  });
  return { go: () => A.enter(false), prova: k => A.enter(true, k), open, close, labels, size: () => { if (!on) return; survey(); if (live) requestAnimationFrame(cams); scroll(); }, known: () => { if (on) for (const b of root.querySelectorAll('.sbtn')) b.innerHTML = cta(); }, get on() { return on; } };
}
