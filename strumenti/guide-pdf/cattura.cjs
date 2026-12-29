// Fotografa le schermate dallo strumento vero. Uso: node cattura.cjs <cartella del prototipo> [gruppo ...]
// Ogni gruppo e' indipendente e gira in parallelo. "base" prepara la casa di esempio e va per primo.
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/node-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const [, , APP, ...want] = process.argv, OUT = path.join(__dirname, 'schermate'), STATE = path.join(__dirname, '.casa.json');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', json: 'application/json', ttf: 'font/ttf' };
const server = http.createServer((q, r) => {
  const f = path.join(APP, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); });
});
const BARE = '#stage>:not(#view){visibility:hidden!important}#stage>:not(#view) *{visibility:hidden!important}';

async function open(browser, port, state) {
  const c = await browser.newContext({ viewport: { width: 1360, height: 850 }, deviceScaleFactor: 1.4, locale: 'it-IT', timezoneId: 'Europe/Rome', acceptDownloads: true, storageState: state });
  await c.addInitScript(() => { window.__still = true; localStorage.setItem('arredo-luce-vera', '0'); });
  const p = await c.newPage(); p.setDefaultTimeout(40000); p.on('pageerror', e => console.log('ERRORE', e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html${state ? '#progetto' : ''}`); await p.waitForFunction('window.__ready', null, { timeout: 90000 });
  // scatta e annota dove stanno i comandi da numerare, in frazioni dell'immagine; `clean` nasconde i comandi
  const shot = async (name, marks = [], clean = false, wait = 900) => {
    await p.waitForTimeout(wait);
    await p.evaluate(css => { let t = document.getElementById('foto'); if (!t) { t = document.createElement('style'); t.id = 'foto'; document.head.append(t); } t.textContent = css; const s = window.__stage; if (s) { for (const t of [0, 4000, 8000]) { s.dirty = true; s.tick(performance.now() + t); } s.dirty = true; s.draw(); } }, clean ? BARE : '');
    if (name === 'dossier') await p.evaluate(() => { document.querySelector('.oform').scrollTop = 0; }); const at = await p.evaluate(l => l.map(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left / innerWidth, b.top / innerHeight, b.width / innerWidth, b.height / innerHeight]; }), marks);
    if (at.some(v => !v || !v[2])) console.log('MANCA un comando in', name, marks.filter((_, i) => !at[i] || !at[i][2]));
    await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 78, timeout: 60000 });
    await p.evaluate(() => { document.getElementById('foto').textContent = ''; });
    fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(at)); console.log(name);
  };
  return { p, c, shot };
}
const quiet = p => p.evaluate(() => { document.getElementById('hint').style.display = 'none'; });
const inRoom = async p => { if (await p.getAttribute('#m-home', 'aria-pressed') === 'true') { await p.locator('#hlabs button').first().click(); await p.waitForTimeout(2500); } await quiet(p); };
const list = async p => { await p.click('#fclose'); await p.waitForTimeout(400); if (!await p.isVisible('#inv')) await p.click('#einv'); };

const enter = async (p, name) => { if (await p.getAttribute('#m-home', 'aria-pressed') !== 'true') { await p.click('#m-home'); await p.waitForTimeout(2500); } await p.evaluate(() => { const s = window.__stage; s.dirty = true; s.tick(performance.now() + 9000); s.dirty = true; s.draw(); });
  await p.evaluate(n => { // le etichette compaiono solo quando la casa è disegnata: si passa dal nome alla stanza salvata
    const R = Object.entries(JSON.parse(localStorage.getItem('arredo-2')).rooms), [, w, k = 1] = n.match(/^(\D+?)\s*(\d)?$/), id = R.filter(([, r]) => r.name === w || (!r.name && r.type === w.toLowerCase()))[k - 1][0], t = document.createElement('button'); t.dataset.v = id; document.getElementById('hlabs').append(t); t.click(); t.remove(); }, name); await p.waitForTimeout(2500); await quiet(p); };
const wear = (p, s) => p.evaluate(id => { for (const f of [...document.querySelectorAll('#fams button')].map(x => x.id)) { document.getElementById(f).click(); const t = document.getElementById('s-' + id); if (t) { t.click(); return; } } throw Error('stile ' + id); }, s);
/** un ambiente: tre disposizioni viste da fuori e una da dentro, vestito in uno stile */
async function ambiente(b, port, name, style, file) {
  const { p, shot } = await open(b, port, STATE); await enter(p, name); await p.click('#d-style'); await wear(p, style); await p.waitForTimeout(1500); await p.click('#sclose');
  await p.click('#d-plan'); await p.waitForTimeout(1500); console.log('  ', file, (await p.locator('#cards button').allInnerTexts()).map(t => t.replace(/\n/g, ' ')).join(' | '));
  const n = await p.locator('#cards button').count(); for (const k of [1, 2, 3]) if (k < n) { if (!await p.isVisible('#cards')) await p.click('#d-plan'); await p.locator('#cards button').nth(k).click(); await p.waitForTimeout(800); await p.click('#sclose'); await quiet(p); await shot(`amb-${file}-${k}`, [], true, 2500); console.log('  ', k, await p.innerText('#pname')); }
  await p.click('#d-plan'); await p.locator('#cards button').nth(1).click(); await p.click('#sclose'); await p.click('#m-walk'); await quiet(p); await shot(`amb-${file}-dentro`, [], true, 2500);
}

/** le schede di "Dossier": apre quella chiesta, crea l'anteprima, salva i fogli come immagini */
const office = async (p, tab) => { await p.click('#d-dos'); await p.waitForTimeout(900); await p.click(`[data-o=${tab}]`); await p.waitForTimeout(1800); };
const made = async p => { await p.click('#omake'); await p.waitForTimeout(1500); await p.waitForFunction(() => { const b = document.getElementById('omake'), s = document.getElementById('osave'); return (s && !s.hidden) || (b && !b.disabled && document.querySelector('.oview img, .oview canvas, .opage')); }, null, { timeout: 75000 }).catch(() => console.log('   anteprima non pronta')); await p.waitForTimeout(1500); };
const sheets = async (p, name) => { fs.mkdirSync(path.join(OUT, 'fogli'), { recursive: true }); const n = await p.locator('#opages > *').count(); for (let k = 0; k < n; k++) { const f = p.locator('#opages > *').nth(k); await f.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500); const c = f.locator('canvas').first(); if (!await c.count()) { console.log('   foglio', k + 1, 'senza immagine', await f.evaluate(e => e.outerHTML.slice(0, 120))); continue; } const d = await c.evaluate(c => { const o = document.createElement('canvas'), z = Math.min(1, 1500 / c.width); o.width = c.width * z; o.height = c.height * z; const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.88); }); fs.writeFileSync(path.join(OUT, 'fogli', `${name}-${k + 1}.jpg`), Buffer.from(d.split(',')[1], 'base64')); } console.log('  ', name, n, 'fogli'); };

const JOBS = {
  async base(b, port) {
    const { p, c, shot } = await open(b, port);
    await p.click('.shero [data-s=go]'); await p.waitForSelector('[data-go=demo]'); await shot('inizio', ['[data-go=draw]', '.hlinks', '[data-go=prj]'], false, 1500);
    await p.click('[data-go=demo]'); await p.waitForSelector('#hsvg', { timeout: 60000 }); await shot('planimetria', ['#htotal', '[data-do=done]', '[data-do=undo]'], false, 1500);
    await p.click('[data-do=done]'); await p.waitForTimeout(6000); await p.click('#p-prj'); await p.locator('[data-f=name]').fill('Trilocale di esempio'); await p.click('#off [data-o=close]'); await quiet(p); await shot('casa-vuota', [], true);
    await p.click('#hb-fill'); await p.waitForTimeout(8000); await quiet(p); await shot('casa', ['#m-home', '#m-plan', '#m-orbit', '#daytime', '#p-prj']); await shot('casa-pulita', [], true);
    await c.storageState({ path: STATE });
  },
  async stanza(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await shot('stanza', ['#m-home', '#m-orbit', '#m-walk', '#m-top', '#daytime', '#snext', '#dock']);
    await p.click('#d-plan'); await shot('disposizione', ['#count', '#cards button:nth-child(2)'], false, 2500); await p.click('#sclose');
    await p.click('#d-style'); await shot('stile', ['#stabs', '#sfind', '#fams'], false, 1200); await p.click('#stabs [data-t=c]'); await shot('colori', ['#pals', '#mnew', '#paladv'], false, 800);
  },
  async arredi(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await p.click('#move-b'); await p.waitForTimeout(2500); await quiet(p); if (!await p.isVisible('#inv')) await p.click('#einv'); await p.waitForTimeout(600);
    await p.click('#i-0'); await shot('mobile', ['#fbody', '#ffoot', '#eadd', '#edone'], false, 2500);
    await list(p); await p.locator('#iroom button', { hasText: 'Pareti' }).first().click(); await shot('parete', [], false, 1500);
    await list(p); await p.locator('#iroom button', { hasText: 'Luci' }).first().click(); await shot('luci', [], false, 1200);
  },
  async piani(b, port) {
    const { p, shot } = await open(b, port, STATE); await p.waitForTimeout(800); await p.click('#m-plan'); await p.locator('#hpan button', { hasText: 'Soggiorno' }).first().click(); await p.click('[data-do=stair]');
    await p.keyboard.press('Escape'); await p.waitForTimeout(400); if (!await p.isVisible('[data-do=floor]')) await p.mouse.click(40, 420);
    await p.click('[data-do=floor]'); await p.locator('#hpan button', { hasText: 'Con la stessa pianta' }).click(); await p.waitForTimeout(600); await p.click('[data-do=done]'); await p.waitForTimeout(5000);
    await p.click('#hb-fill'); await p.waitForTimeout(8000); await quiet(p); await p.evaluate(() => { for (const b of document.querySelectorAll('#stage button')) if (b.offsetParent) { if (b.innerText === '+ Piano') b.id = 'foto-piu'; if (b.innerText === 'Primo piano') b.id = 'foto-primo'; } }); await shot('piani', ['#foto-piu', '#foto-primo']);
  },
  async luce(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await p.click('#m-walk'); await quiet(p); await shot('dentro-giorno', [], true, 1800);
    await p.click('#dn-tramonto'); await shot('dentro-tramonto', [], true, 1800); await p.click('#dn-notte'); await shot('dentro-notte', [], true, 1800);
  },
  async stili(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p);
    for (const s of ['japandi', 'deco', 'midcentury', 'mediterraneo']) {
      await p.click('#d-style');
      await p.evaluate(id => { for (const f of [...document.querySelectorAll('#fams button')].map(x => x.id || x.innerText)) { const g = [...document.querySelectorAll('#fams button')].find(x => (x.id || x.innerText) === f); g.click(); const t = document.getElementById('s-' + id); if (t) { t.click(); return; } } throw Error('stile ' + id); }, s);
      await p.click('#sclose'); await quiet(p); await shot('stile-' + s, [], true, 3000);
    }
  },
  async cucina(b, port) { await ambiente(b, port, 'Cucina', 'scandinavo', 'cucina'); },
  async camera(b, port) { await ambiente(b, port, 'Camera 2', 'quiet', 'camera'); },
  async bagno(b, port) { await ambiente(b, port, 'Bagno 1', 'biofilico', 'bagno'); },
  async soggiorno(b, port) { await ambiente(b, port, 'Soggiorno', 'transitional', 'soggiorno'); },
  async minori(b, port) {
    const { p, shot } = await open(b, port, STATE);
    for (const [room, use, name] of [['Camera 1', 'Studio', 'studio'], ['Bagno 2', 'Lavanderia', 'lavanderia'], ['Disimpegno', 'Ingresso', 'ingresso']]) {
      await enter(p, room); await p.click('#d-room'); await p.locator('#uses button', { hasText: use }).first().click(); await p.waitForTimeout(2500); await p.click('#sclose'); await shot('amb-' + name, [], true, 2500); console.log('  ', name, await p.innerText('#pname'));
    }
  },
  async veranda(b, port) {
    const { p, shot } = await open(b, port, STATE); await enter(p, 'Balcone'); await shot('amb-balcone', [], true, 2000); await p.click('#d-room'); await p.click('#ver-1'); await p.waitForTimeout(3000); await p.click('#sclose'); await shot('amb-veranda', [], true, 2500); console.log('  ', await p.innerText('#pname'));
    await p.click('#m-walk'); await p.waitForTimeout(500); await quiet(p); await shot('veranda-dentro', [], true, 2500);
  },
  async editor(b, port) {
    const { p, shot } = await open(b, port, STATE); await p.waitForTimeout(800); await p.click('#m-plan'); await p.locator('#hpan button', { hasText: 'Camera 2' }).first().click(); await shot('editor-stanza', ['#uses, #hpan .huses', '[data-do=split]', '[data-do=join]'], false, 800);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.locator('#hpan button', { hasText: 'Soggiorno' }).first().click(); await p.click('[data-do=stair]'); await shot('editor-scala', [], false, 800);
  },
  async porte(b, port) {
    const { p, shot } = await open(b, port, STATE); await p.waitForTimeout(800); await p.click('#m-plan'); await p.waitForTimeout(1200); await quiet(p).catch(() => {});
    await p.mouse.click(802, 548); await p.waitForTimeout(500); console.log('  ', (await p.innerText('#hpan')).replace(/\n/g, ' | ')); await p.locator('#hpan [data-dk=slide][data-v="1"]').click(); await shot('porta', ['#hht', '#hpan .dkind', '#hpan [data-dk=hinge]'], false, 800);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.locator('#hpan button', { hasText: 'Camera 2' }).first().click(); await p.waitForTimeout(300);
    for (const k of [0, 1, 2, 3]) { await p.evaluate(k => document.getElementById('hw-' + k).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })), k); await p.waitForTimeout(300); const n = await p.locator('#hte').count() && await p.locator('#hgap').count(); console.log('   parete', k, (await p.innerText('#hpan')).replace(/\n/g, ' | ').slice(0, 160)); if (n) break; await p.locator('#hpan [data-do=none]').click(); await p.locator('#hpan button', { hasText: 'Camera 2' }).first().click(); }
    await shot('muro', ['#hlen', '#hgap', '#hte'], false, 800);
  },
  /** casa indipendente: prima lo spezzone "villetta" con i pannelli, poi la villa per le viste belle */
  async esterno(b, port) {
    const { p, shot } = await open(b, port); const tab = async t => { if (await p.getAttribute(`.fdock [data-tab=${t}]`, 'aria-expanded') !== 'true') await p.click(`.fdock [data-tab=${t}]`); await p.waitForTimeout(2500); }, txt = async (n = 500) => console.log('  ', (await p.innerText('.fuo .side')).replace(/\n+/g, ' | ').slice(0, n));
    await p.click('.shero [data-s=go]'); await p.waitForSelector('[data-go=demo]'); await p.locator('button', { hasText: 'Villetta' }).first().scrollIntoViewIfNeeded(); await shot('est-inizio', [], false, 1200);
    await p.locator('button', { hasText: 'Villetta' }).first().click(); await p.waitForSelector('#hsvg'); await p.waitForTimeout(1500); await p.click('[data-do=done]'); await p.waitForTimeout(7000); await p.click('#p-prj'); await p.locator('[data-f=name]').fill('Villetta di esempio'); await p.click('#off [data-o=close]'); await p.waitForTimeout(500);
    await quiet(p);
    await tab('casa'); await txt(); await shot('est-stili', ['[data-facet=pronti]', '.fuo .side .fcards'], false, 1500); await p.locator('[data-asp]', { hasText: 'Casale' }).click(); await p.click('[data-facet=tetto]'); await p.waitForTimeout(1200); await shot('est-tetto');
    await tab('pronti'); await p.waitForTimeout(3000); await txt(); await p.click('[data-gard=mediterraneo]'); await p.waitForTimeout(3500); await shot('est-giardini', ['.fdock [data-tab=casa]', '.fdock [data-tab=terra]', '.fdock [data-tab=pronti]', '.fdock [data-tab=piu]', '.ftop', '.fgard'], false, 2500);
    await tab('terra'); await txt(900); await shot('est-terreno', ['.fuo .fnums', '.fsum'], false, 1500); await p.click('[data-view=alto]'); await shot('est-alto', ['.fcor i'], false, 2500);
    await p.click('[data-view=tre]'); await p.waitForTimeout(1500); await tab('piu'); console.log('  ', (await p.innerText('.fuo .ochips')).replace(/\n+/g, ' | ')); await p.waitForTimeout(4000); await shot('est-aggiungi', [], false, 1500); 
    await p.click('.fuo [data-a=chiudi]'); await shot('est-villetta', [], true, 2000); await p.click('[data-view=piedi]'); await shot('est-piedi', [], true, 3000); await p.click('#dn-notte'); await shot('est-notte', [], true, 3500); await p.click('#dn-giorno');
    await p.click('.fuo [data-a=fine]'); await p.waitForTimeout(2500); await quiet(p); await shot('est-casa', ['#hb-out'], false, 1500);
    await office(p, 'dos'); console.log('  ', (await p.innerText('#oparts')).replace(/\n+/g, ' | ').slice(0, 900));
    for (const k of await p.locator('#oparts [role=switch][aria-checked=true]').evaluateAll(l => l.map(e => e.id))) if (k !== 'ov-fuori') await p.click('#' + k).catch(() => {});
    if (await p.getAttribute('#ov-fuori', 'aria-checked') !== 'true') await p.click('#ov-fuori');
    await made(p); await p.evaluate(() => document.getElementById('ov-fuori').scrollIntoView({ block: 'center' })); await shot('est-dossier', ['#ov-fuori'], false, 1500); await sheets(p, 'esterno');
  },
  /** la villa a due piani con il giardino moderno, e la domanda che compare per una casa disegnata */
  async villa(b, port) {
    const q = await open(b, port, STATE); await q.p.waitForTimeout(3000); if (!await q.p.isVisible('#hb-out')) { await q.p.click('#m-home'); await q.p.waitForTimeout(3500); } await q.p.click('#hb-out'); await q.p.waitForTimeout(3500); await q.shot('est-tipo', [], false, 1000); await q.p.close();
    const { p, shot } = await open(b, port); await p.click('.shero [data-s=go]'); await p.waitForSelector('[data-go=demo]'); await p.locator('button', { hasText: '205 m²' }).first().click(); await p.waitForSelector('#hsvg'); await p.waitForTimeout(1500); await p.click('[data-do=done]'); await p.waitForTimeout(8000); await quiet(p);
    await p.waitForTimeout(2000); await p.click('[data-gard=moderno]'); await p.waitForTimeout(3500); await p.click('.fdock [data-tab=casa]'); await p.waitForTimeout(1000); console.log('  ', (await p.innerText('.fuo .side .fcards')).replace(/\n+/g, ' | '));
    await p.locator('[data-asp]', { hasText: 'Contemporanea' }).first().click({ timeout: 3000 }).catch(() => console.log('   niente stile moderno')); await p.waitForTimeout(2500); await p.click('.fuo [data-a=chiudi]'); await shot('est-villa', [], true, 2500);
    await p.click('[data-view=piedi]'); await shot('est-villa-piedi', [], true, 3500); await p.locator('#daytime [data-v=tramonto]').click(); await shot('est-villa-tramonto', [], true, 3500);
  },
  /** un materiale proprio: la cementina di prova posata nel bagno */
  async materiali(b, port) {
    const { p, shot } = await open(b, port, STATE); await enter(p, 'Cucina'); await p.click('#move-b'); await p.waitForTimeout(1500); if (!await p.isVisible('#inv')) await p.click('#einv'); console.log('  ', (await p.innerText('#iroom')).replace(/\n/g, ' | '));
    await p.locator('#iroom button', { hasText: 'Pavimento' }).first().click(); await p.waitForTimeout(900); console.log('  ', (await p.innerText('#fix')).replace(/\n/g, ' | ').slice(0, 700)); const add = p.locator('#fix button', { hasText: 'Aggiungi un materiale' }); await add.scrollIntoViewIfNeeded(); await shot('mat-elenco', [], false, 900);
    await add.click(); await p.waitForTimeout(500); await p.setInputFiles('[data-mfoto]', path.join(__dirname, 'modelli-prova/cementina.jpg')); await p.waitForTimeout(1500);
    for (const [k, v] of [['n', 'Cementina blu e ocra'], ['code', 'CE-20'], ['by', 'Campione di prova'], ['w', '20'], ['h', '20'], ['gap', '2']]) await p.fill(`[data-mf=${k}]`, v);
    await p.evaluate(() => { document.getElementById('mprova').scrollIntoView({ block: 'start' }); }); await shot('mat-bordi', [], false, 700);
    await p.evaluate(() => { const e = document.querySelector('[data-mf=cut]'); e.value = 7; e.dispatchEvent(new Event('input', { bubbles: true })); }); await p.evaluate(() => { document.getElementById('mprova').scrollIntoView({ block: 'start' }); }); await shot('mat-anteprima', [], false, 700);
    await p.evaluate(() => { document.querySelector('[data-mf=w]').scrollIntoView({ block: 'center' }); }); await shot('mat-misure', [], false, 700);
    await p.click('[data-mv=ok]'); await p.waitForTimeout(2500); await shot('mat-posato', [], false, 1500);
    await p.click('#fclose'); await p.click('#edone'); await quiet(p); await shot('mat-stanza', [], true, 2500); await p.click('#m-walk'); await quiet(p); await shot('mat-dentro', [], true, 2500);
  },
  async persone(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await p.click('#d-room'); await p.evaluate(() => document.getElementById('d-life').click()); await p.waitForTimeout(400); await p.click('#life-b'); await p.waitForTimeout(2500); await p.click('#sclose'); if (await p.isVisible('#sclose')) await p.click('#sclose'); await p.click('#m-orbit'); await quiet(p); await shot('persone', [], true, 2500);
    await p.click('#life-b', { timeout: 1500 }).catch(() => {}); await p.click('#meas-b'); await quiet(p); await shot('misure', [], false, 1500);
  },
  async sera(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await p.click('#dn-notte'); await p.click('#move-b'); await p.waitForTimeout(2500); await quiet(p); if (!await p.isVisible('#inv')) await p.click('#einv'); await p.locator('#iroom button', { hasText: 'Luci' }).first().click(); await shot('luci-notte', [], false, 2500);
    await p.click('#fclose'); await p.waitForTimeout(400); if (!await p.isVisible('#inv')) await p.click('#einv'); await p.click('#iclose'); await p.click('#eadd'); await p.click('#dn-giorno'); await shot('aggiungi', [], false, 6000);
  },
  /** stili e fogli del dossier: copie JPEG delle immagini dello strumento, perché nel PDF le WebP pesano molto di più */
  async carta(b, port) {
    fs.mkdirSync(path.join(OUT, 'img'), { recursive: true }); const p = await b.newPage(); await p.goto(`http://127.0.0.1:${port}/css/site.css`);
    for (const f of fs.readdirSync(path.join(APP, 'img')).filter(f => /^(stanza|dossier)-.*webp$/.test(f))) {
      const u = await p.evaluate(async f => { const b = await createImageBitmap(await (await fetch('/img/' + f)).blob()), c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, b.width, b.height); x.drawImage(b, 0, 0); return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.86 })).arrayBuffer())]; }, f);
      fs.writeFileSync(path.join(OUT, 'img', f.replace('.webp', '.jpg')), Buffer.from(u));
    }
    await p.close(); console.log('carta');
  },
  async proposte(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await office(p, 'pro'); await p.selectOption('#pnew', { label: 'Art Déco' }); await p.click('[data-p=add]'); await p.waitForTimeout(6000);
    if (!await p.isVisible('#off')) await office(p, 'pro'); await p.waitForTimeout(9000); await shot('proposte', [], false, 1500);
  },
  async foto(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await office(p, 'fot'); await p.locator('[data-p=who]', { hasText: 'Soggiorno' }).click(); await p.waitForTimeout(3000); await p.click('[data-p=time][data-v=tramonto]'); await p.waitForTimeout(3000);
    console.log('  ', (await p.locator('[data-p=view]').allInnerTexts()).join(' | ')); await p.locator('[data-p=view]').nth(2).click(); await shot('foto', [], false, 5000); await p.click('[data-p=tab][data-v=video]'); await shot('video', [], false, 5000);
  },
  async budget(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await office(p, 'que'); await p.fill('[data-bud]', '9000'); let k = 0; for (const v of ['2400', '890', '420', '760', '640', '90']) { await p.locator('[data-price]').nth(k++).fill(v); } await p.keyboard.press('Tab'); await p.evaluate(() => { for (const e of document.querySelectorAll('#off *')) e.scrollTop = 0; }); await shot('budget', [], false, 1500);
    // le parti di una cucina: servono le righe della Cucina
    console.log('  ', (await p.innerText('#off')).replace(/\n+/g, ' | ').slice(0, 1500));
    const row = () => p.locator('.qrow', { hasText: 'Base cucina' }).first(); if (!await row().count()) { console.log('   nessuna cucina nelle righe'); return; }
    await row().locator('[data-open]').click(); await p.waitForTimeout(600); await row().scrollIntoViewIfNeeded(); await shot('prev-dividi', [], false, 700); await p.locator('[data-split]').click(); await p.waitForTimeout(900);
    const parts = p.locator('.qparts li'); for (let k = 0; k < await parts.count(); k++) await parts.nth(k).locator('[data-pt=p]').fill(String([310, 390, 280, 260, 170, 90, 240, 85, 22, 260, 480, 520, 390][k % 13]));
    await p.evaluate(() => document.querySelector('.qparts').closest('.qrow').scrollIntoView({ block: 'start' })); await shot('prev-parti', [], false, 700);
    await p.locator('[data-view=ord]').click(); await p.waitForTimeout(1500); await p.locator('[data-ord-ok]').first().click(); await p.waitForTimeout(500);
    const V = p.locator('.ovoci .ovoce'), n = await V.count(); for (let k = 0; k < Math.min(n, 9); k++) { await V.nth(k).locator('[data-of=sup]').fill(['Falegnameria Esempio', 'Salotti Prova', 'Luci di Prova'][k % 3]); await V.nth(k).locator('[data-of=due]').fill(['2027-02-10', '2027-01-22', '2027-01-15'][k % 3]); if (k % 3) await V.nth(k).locator(`[data-st=${k % 3 === 1 ? 'k' : 'o'}]`).click(); }
    await p.fill('[data-ord=del]', '2027-02-20'); await p.keyboard.press('Tab'); await p.evaluate(() => { for (const e of document.querySelectorAll('#off *')) e.scrollTop = 0; }); await shot('ordine', [], false, 1200);
    await p.evaluate(() => document.querySelector('#ofirms').scrollIntoView({ block: 'start' })); await shot('ordine-liste', [], false, 700);
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.locator('[data-sup-pdf]').first().click()]); await d.saveAs(path.join(OUT, 'fogli', 'lista-fornitore.pdf')); const [e] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.locator('button:visible', { hasText: 'Conferma d’ordine' }).last().click()]); await e.saveAs(path.join(OUT, 'fogli', 'conferma.pdf'));
  },
  async moodboard(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await office(p, 'moo'); await p.fill('textarea[data-i]', 'Bouclé chiaro, terracotta e noce: una stanza calda, da vivere la sera.'); await made(p); await shot('moodboard', [], false, 1500); await sheets(p, 'moodboard');
  },
  async immobile(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await office(p, 'imm'); await p.fill('[data-i=title]', 'Trilocale con balcone'); await p.fill('[data-i=zone]', 'Zona centrale'); await p.fill('[data-i=floor]', '2 di 4, con ascensore'); await p.selectOption('[data-i=cls]', 'C'); await p.fill('[data-i=ape]', '86,4'); await p.fill('[data-i=aper]', '12,1');
    await p.evaluate(() => document.querySelector('[data-i=cls]').scrollIntoView({ block: 'center' })); await shot('imm-ape', [], false, 700);
    await p.locator('[data-p=view]', { hasText: 'Superficie' }).first().click(); await p.waitForTimeout(700); await p.locator('[data-p=xadd]', { hasText: 'Cantina' }).click(); await p.waitForTimeout(400); await p.locator('.isup tr.mia [data-i=xq]').fill('6'); await p.keyboard.press('Tab'); await p.locator('[data-p=usa]').click(); await p.waitForTimeout(500); await p.evaluate(() => { for (const e of document.querySelectorAll('#off *')) e.scrollTop = 0; }); await shot('imm-superficie', [], false, 900);
    await p.locator('[data-p=view]', { hasText: 'Foto' }).first().click(); await p.waitForTimeout(500); await p.setInputFiles('#ifoto', ['dentro-giorno', 'amb-cucina-dentro', 'amb-bagno-dentro'].map(n => path.join(OUT, n + '.jpg'))); await p.waitForTimeout(5000); await shot('imm-foto', [], false, 900);
    await p.locator('.ifl [data-p=phvia]').first().waitFor(); while (await p.locator('.ifl [data-p=phvia]').count()) { await p.locator('.ifl [data-p=phvia]').first().click(); await p.waitForTimeout(300); }
    await p.locator('[data-p=view]', { hasText: 'Scheda' }).first().click(); await p.waitForTimeout(500); await made(p); await p.evaluate(() => { document.querySelector('.oform').scrollTop = 0; }); await shot('immobile', [], false, 1500); await sheets(p, 'immobile');
  },
  async tavole(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await office(p, 'lav'); await p.click('[data-p=set]'); await p.waitForTimeout(800); await p.click('[data-o=close]'); await p.waitForTimeout(500);
    await p.click('#m-plan'); await p.waitForTimeout(800); await p.locator('#hpan button', { hasText: 'Soggiorno' }).first().click(); await p.click('[data-do=join]'); await p.waitForTimeout(500); console.log('  ', (await p.innerText('#hpan')).replace(/\n/g, ' | ')); await shot('unisci', []);
    await p.locator('#hpan button', { hasText: 'Cucina' }).last().click(); await p.waitForTimeout(800); await p.locator('button', { hasText: 'Vedi la casa in 3D' }).first().click(); await p.waitForTimeout(5000);
    await office(p, 'lav'); await p.fill('[data-i=occ]', '4'); await made(p); await p.evaluate(() => { for (let e = document.querySelector('[data-p=set]'); e; e = e.parentElement) e.scrollTop = 0; document.querySelector('#opages > *').scrollIntoView(); }); await shot('tavole', [], false, 1500); await sheets(p, 'tavole');
    const see = t => p.evaluate(t => { [...document.querySelectorAll('#off h3')].find(h => h.textContent === t).scrollIntoView({ block: 'start' }); }, t);
    await see('Foglio e scala'); await shot('tav-scala', [], false, 700); await see('Sezioni'); await shot('tav-tagli', [], false, 700);
    await p.click('[data-p=view][data-v=imp]'); await p.waitForTimeout(700); await p.locator('.itool [data-v=presa]').click(); await p.locator('#isvg .ip').nth(2).click(); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('.ibar').scrollIntoView({ block: 'center' })); await shot('impianti', [], false, 700);
    await p.click('[data-p=view][data-v=comp]'); await p.waitForTimeout(700); await p.locator('[data-p=voce]').first().click(); await p.waitForTimeout(400); const r = p.locator('.mia').last(); await r.locator('[data-i=d]').fill('Trasporto e consegna al piano'); await r.locator('[data-i=n]').fill('1'); await r.locator('[data-i=u]').selectOption('a corpo'); await r.locator('[data-i=c]').fill('350'); await shot('computo', [], false, 700);
  },
  async clima(b, port) {
    const { p, shot } = await open(b, port, STATE); const pan = async () => { await p.click('#move-b'); await p.waitForTimeout(1500); if (!await p.isVisible('#inv')) await p.click('#einv'); await p.locator('#iroom button', { hasText: 'Clima' }).first().click(); await p.waitForTimeout(900); }, tap = async t => { await p.locator('#fix button', { hasText: t }).first().click(); await p.waitForTimeout(1500); };
    await enter(p, 'Camera 2'); await pan(); console.log('  ', (await p.innerText('#fix')).replace(/\n/g, ' | ').slice(0, 900)); await tap('Metti i termosifoni'); await shot('clima', [], false, 1500);
    await p.click('#fclose'); await p.click('#edone'); await quiet(p); await p.click('#m-walk'); await quiet(p); await shot('clima-dentro', [], true, 2500);
    await p.click('#m-home'); await p.waitForTimeout(2500); await enter(p, 'Soggiorno'); await pan(); await tap('A colonne'); await p.click('#fclose'); await p.waitForTimeout(400); if (!await p.isVisible('#inv')) await p.click('#einv'); await p.locator('#iroom button', { hasText: 'Clima' }).first().click(); await tap('A parete'); await shot('clima-aria', [], false, 1500);
    await p.click('#fclose'); await p.click('#edone'); await quiet(p); await shot('clima-soggiorno', [], true, 1500);
    await office(p, 'lav'); await made(p); await sheets(p, 'clima-tav');
  },
  async tetto(b, port) {
    const { p, shot } = await open(b, port, STATE); await enter(p, 'Camera 2'); await p.click('#move-b'); await p.waitForTimeout(1500); if (!await p.isVisible('#inv')) await p.click('#einv'); await p.locator('#iroom button', { hasText: 'Soffitto' }).first().click(); await p.waitForTimeout(700);
    console.log('  ', (await p.innerText('#fix')).replace(/\n/g, ' | ').slice(0, 300)); await p.locator('#fix button', { hasText: 'Una falda' }).first().click(); await p.waitForTimeout(1000); await p.evaluate(() => { const r = document.querySelector('[data-r=tlu]'); r.value = 2; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }); await quiet(p); await p.click('#m-walk'); await quiet(p); await shot('tetto', [], false, 3500); await shot('tetto-pulito', [], true, 500);
  },
  async miei(b, port) {
    const { p, shot } = await open(b, port, STATE); await inRoom(p); await p.click('#move-b'); await p.waitForTimeout(1500); if (await p.isVisible('#iclose')) await p.click('#iclose'); await p.click('#eadd'); await p.waitForTimeout(1500); await p.locator('#cat button', { hasText: 'mobile che hai' }).first().click(); await shot('miei', [], false, 2500);
  },
  async parere(b, port) {
    const { p } = await open(b, port, STATE); await inRoom(p); await office(p, 'cli'); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.click('[data-o=bundle]')]); const f = path.join(OUT, '..', '.presentazione.html'); await d.saveAs(f); await p.close();
    const c = await b.newContext({ viewport: { width: 1360, height: 850 }, deviceScaleFactor: 1.4, locale: 'it-IT' }), q = await c.newPage(); q.setDefaultTimeout(40000); await q.goto('file://' + f); await q.waitForTimeout(3000); await q.waitForFunction(() => !document.body.innerText.includes('preparo la vista'), null, { timeout: 60000 }).catch(() => {}); await q.waitForTimeout(4000); console.log('  ', (await q.locator('button:visible').allInnerTexts()).join(' | ')); await q.locator('button:visible', { hasText: 'parere' }).first().click(); await q.waitForTimeout(1500); await q.screenshot({ path: path.join(OUT, 'parere.jpg'), type: 'jpeg', quality: 78, timeout: 60000 }); fs.writeFileSync(path.join(OUT, 'parere.json'), '[]'); console.log('parere');
  },
  /** guida per i marchi: servono i file di prova in MODELLI (vedi LEGGIMI) */
  async marchi(b, port) {
    const G = f => path.join(process.env.MODELLI, f); const { p, shot } = await open(b, port, STATE); await p.click('#p-prj'); await p.waitForTimeout(600); await p.click('[data-o=brand]'); await p.waitForTimeout(1200); await shot('m-area', []);
    await p.click('[data-m=demo]'); await p.waitForTimeout(9000); await p.locator('[data-cat]').first().click(); await p.waitForTimeout(1500); await shot('m-catalogo', []); await p.locator('[data-prod]').first().click(); await p.waitForTimeout(4000); await shot('m-prodotto', []); await p.click('[data-m=shop]'); await p.waitForTimeout(700); await p.click('[data-m=home]');
    const one = async (f, name, more) => { await p.setInputFiles('#mglb', G(f)); await p.waitForSelector('#mstage canvas', { timeout: 60000 }); await p.waitForTimeout(2500); if (more) await more(); await shot(name, ['[data-m=turn]', '#munit', '#mrep', '#mpart', '[data-m=addvar]'], false, 1200); console.log('  ', (await p.innerText('#mrep')).replace(/\n/g, ' | '), '//', await p.innerText('#msay')); await p.locator('[data-m=shop]').click(); await p.waitForTimeout(800); };
    await p.waitForTimeout(500); await p.click('[data-m=new]'); await p.waitForTimeout(900);
    const tint = async (part, hex) => { await p.selectOption('#mpart', { index: part }); await p.click('[data-m=addvar]'); await p.waitForTimeout(500); await p.locator('[data-vf=hex]').last().evaluate((e, c) => { e.value = c; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, hex); await p.waitForTimeout(1200); };
    await one('PO-100.glb', 'm-pronto'); await one('girato.glb', 'm-girato'); await one('sdraiato.glb', 'm-sdraiato'); await one('separati.glb', 'm-separati', () => tint(0, '#7d8b74')); await one('unico.glb', 'm-unico', () => tint(0, '#7d8b74'));
  },
  async marchi2(b, port) {
    const G = f => path.join(process.env.MODELLI, f); const { p, shot } = await open(b, port, STATE); await p.click('#p-prj'); await p.waitForTimeout(600); await p.click('[data-o=brand]'); await p.waitForTimeout(900); await p.click('[data-m=new]'); await p.waitForTimeout(700);
    const S = ['[data-m=turn]', '[data-m=tip]', '#munit', '#mrep', '#mpart', '[data-m=addvar]', '[data-m=try]', '[data-m=done]'];
    const say = async t => console.log('  ', t, (await p.innerText('#munit').catch(() => '')) && await p.locator('#munit').inputValue(), (await p.innerText('#mrep')).replace(/\n/g, ' | '), '//', (await p.innerText('#msay').catch(() => '')));
    const load = async f => { await p.setInputFiles('#mglb', G(f)); await p.waitForSelector('#mstage canvas', { timeout: 60000 }); await p.waitForTimeout(2500); };
    const back = async () => { await p.locator('[data-m=shop]').click(); await p.waitForTimeout(700); };
    await load('b-m.glb'); await say('blender m'); await back();
    await load('b-mm.glb'); await say('blender mm'); await shot('m-millimetri', S, false, 900); await back();
    await load('PO-100.glb'); await p.locator('#mar [data-f=kind]').selectOption(await p.locator('#mar [data-f=kind] option').evaluateAll(l => l.find(e => /poltron/i.test(e.textContent)).value)); await p.waitForTimeout(900);
    const dim = async v => { const ids = await p.locator('#mar label').evaluateAll(l => l.map(e => e.textContent.trim())); for (const [k, x] of Object.entries(v)) { const f = p.locator('#mar label', { hasText: k }).locator('input').first(); if (await f.count()) { await f.fill(x); await f.dispatchEvent('change'); } else console.log('manca', k, ids); } await p.waitForTimeout(900); };
    await dim({ 'Larghezza': '95', 'Profondità': '78', 'Altezza': '79' }); await say('misure'); await shot('m-misure', S, false, 700);
    await dim({ 'Larghezza': '88' }); await say('ok'); await shot('m-buono', S, false, 700);
    await p.click('[data-m=try]'); await p.waitForTimeout(9000); await shot('m-stanza', []);
  },
  async marchi3(b, port) {
    const { p, shot } = await open(b, port, STATE); await p.click('#p-prj'); await p.waitForTimeout(600); await p.click('[data-o=brand]'); await p.waitForTimeout(900); await p.click('[data-m=demo]'); await p.waitForTimeout(8000); await p.locator('[data-cat]').first().click(); await p.waitForTimeout(900);
    for (const [t, k] of [['Poltrona Alba', 'alba'], ['Divano Riva', 'riva']]) { await p.locator('[data-prod]', { hasText: t }).first().click(); await p.waitForTimeout(3500); for (let i = 0; i < 3; i++) { await p.locator(`[data-see="${i}"]`).click(); await p.waitForTimeout(1500); await shot(`m-${k}-${i}`, ['[data-see="0"]', '[data-see="1"]']); } await p.click('[data-m=shop]'); await p.waitForTimeout(700); }
  },
  async ufficio(b, port) {
    const { p, shot } = await open(b, port, STATE); await p.waitForTimeout(800); await p.click('#p-prj'); await shot('progetti', ['[data-o=export]', '#oacc']);
    await p.click('[data-o=cli]'); await shot('presentazione', ['[data-o=bundle]']); await p.click('[data-o=dos]'); await p.click('[data-pre=cliente]');
    for (const r of await p.$$('[data-room][aria-pressed=true]')) if (!/Soggiorno/.test(await r.innerText())) await r.click();
    await p.click('[data-o=make]'); await p.waitForSelector('#osave:not([hidden])', { timeout: 90000 }); await shot('dossier', ['#opre', '#oparts', '#osave'], false, 3000);
  }
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); await new Promise(r => server.listen(8137, '127.0.0.1', r));
  const { port } = server.address(), b = await chromium.launch({ args: ['--lang=it-IT', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0; const go = k => JOBS[k](b, port).catch(e => { bad = 1; console.log('NON RIUSCITO', k, e.message.split('\n').slice(0, 10).join(' | ')); }), l = want.length ? want : Object.keys(JOBS);
  if (l.includes('base')) await go('base');
  await Promise.all(l.filter(k => k !== 'base').map(go)); await b.close(); server.close(); process.exit(bad);
})();
