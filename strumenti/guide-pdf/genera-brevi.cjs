// Guide brevi in PDF: una per funzione e una per mestiere. Uso: node genera-brevi.cjs <cartella del prototipo> [chiave...]
// I testi arrivano da js/aiuto.js del prototipo: qui ci sono solo immagini e impaginazione.
const { APP, HERE, B, esc, src, logo, foglio, app, pages, idx, page, stampa, fs, path, pathToFileURL } = require('./comune.cjs');
const { execFileSync } = require('child_process');
const { GUIDE, PERCORSI } = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `import * as a from ${JSON.stringify(pathToFileURL(path.join(APP, 'js/aiuto.js')).href)}; console.log(JSON.stringify({ GUIDE: a.GUIDE, PERCORSI: a.PERCORSI }))`]).toString());

let R = 1; // proporzione dei riquadri con le immagini
/** pezzo di schermata: angolo in alto a sinistra e larghezza, in frazioni */
const t = (n, x = 0, y = 0, w = 1) => ({ u: src(n), x, y, w, k: 1.6 }), g = (n, x, y, w) => ({ u: foglio(n), x, y, w, k: 1.414 });
const f = u => ({ u, intero: 1 }), foto = n => ({ u: src(n), pieno: 1 });
const h = html => ({ html });
const riq = (i, alt) => i.html ? `<div class="rq">${i.html}</div>` : `<div class="rq${i.intero || i.k === 1.414 ? ' ch' : ''}"><img src="${i.u}" alt="${esc(alt)}"${i.w ? ` style="position:absolute;width:${100 / i.w}%;left:${-i.x / i.w * 100}%;top:${-i.y / (i.w * i.k / R) * 100}%"` : ` style="width:100%;height:100%;object-fit:${i.pieno ? 'cover' : 'contain'}"`}></div>`;
const PIANTA = t('planimetria', 0.08, 0.12, 0.62), LISTINO = h(`<table class="lst"><tr><th>Codice</th><th>Nome</th><th>Prezzo</th><th>L</th><th>P</th><th>H</th></tr>${[['D-210', 'Divano due posti', '1.450', '210', '95', '82'], ['T-90', 'Tavolino tondo', '320', '90', '90', '36'], ['L-160', 'Libreria alta', '980', '160', '36', '220'], ['P-80', 'Poltrona', '690', '80', '78', '76']].map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table><small>Esempio di listino, con prezzi inventati</small>`);

/** immagine di copertina e una immagine per passo, nello stesso ordine dei testi */
const COD = () => h(`<div class="cod"><small>Codice per i colleghi</small><b>XXXX-XXXX-XXXX-XXXX</b><em>Copia il codice</em></div>`), STATO = h('<div class="cod"><small>Trilocale di esempio</small><span>Presentato</span><span>Richiamare venerdì per i tessuti</span></div>');
const FIG = {
  clima: ['clima-dentro', [t('clima', 0.52, 0.09, 0.48), t('clima-aria', 0.1, 0.1, 0.52), t('clima-aria', 0.58, 0.05, 0.42), foto('clima-soggiorno'), g('clima-tav-17', 0.12, 0.26, 0.46)]],
  planimetria: ['casa-pulita', [t('inizio', 0.08, 0.02, 0.52), t('planimetria', 0.6, 0.1, 0.4), t('editor-stanza', 0.4, 0.45, 0.33), t('editor-stanza', 0.72, 0.1, 0.27), t('porta', 0.72, 0.1, 0.27), t('casa-pulita', 0.24, 0.09, 0.5)]],
  tavole: ['casa-vuota', [t('tavole', 0, 0.17, 0.3), g('tavole-3', 0.1, 0.24, 0.42), g('tavole-4', 0.03, 0.03, 0.42), g('tavole-18', 0.17, 0.2, 0.36), t('tav-scala', 0, 0.15, 0.3), g('tavole-10', 0.07, 0.13, 0.42), t('tavole', 0.4, 0.17, 0.5)]],
  materiali: ['mat-dentro', [t('mat-bordi', 0.7, 0.09, 0.29), t('mat-anteprima', 0.7, 0.09, 0.29), t('mat-misure', 0.7, 0.45, 0.29), t('mat-stanza', 0.2, 0.05, 0.58)]],
  esterno: ['est-villa-piedi', [t('est-inizio', 0.1, 0.36, 0.42), t('est-tetto', 0.69, 0.1, 0.3), t('est-alto', 0.11, 0.08, 0.46), t('est-giardini', 0.06, 0.28, 0.52), foto('est-villa-tramonto'), g('esterno-3', 0.13, 0.17, 0.48)]],
  preventivo: ['amb-soggiorno-dentro', [t('budget', 0, 0.28, 0.32), LISTINO, t('budget', 0.3, 0.12, 0.5), t('prev-parti', 0.31, 0.16, 0.44), t('budget', 0, 0.5, 0.31), t('budget', 0.58, 0.33, 0.42), g('conferma-1', 0.02, 0.12, 0.5), t('ordine', 0.52, 0.34, 0.48), g('lista-fornitore-1', 0.03, 0.12, 0.55)]],
  foto: ['dentro-tramonto', [foto('dentro-giorno'), t('foto', 0, 0.17, 0.42), t('foto', 0.42, 0.15, 0.5), t('foto', 0.6, 0.36, 0.4)]],
  presentazione: ['amb-cucina-dentro', [t('presentazione', 0, 0.17, 0.36), t('presentazione', 0.29, 0.14, 0.44), h('<div class="cod"><small>Codice</small><b>XXXX-XXXX-XXXX</b><em>Copia il codice</em></div>'), t('casa', 0.24, 0.1, 0.5), t('parere', 0.64, 0.38, 0.36)]],
  archivio: ['amb-studio', [t('progetti', 0.3, 0.1, 0.5), COD(), t('progetti', 0, 0.1, 0.36), STATO, foto('casa-pulita')]],
  immobile: ['dentro-giorno', [t('planimetria', 0.08, 0.15, 0.4), t('imm-ape', 0, 0.42, 0.3), t('imm-superficie', 0.69, 0.16, 0.31), t('imm-foto', 0.3, 0.17, 0.32), g('immobile-2', 0.66, 0.4, 0.34), f(foglio('immobile-6')), t('video', 0, 0.17, 0.36)]]
};
const VIA = {
  interni: ['amb-soggiorno-dentro', [PIANTA, t('stile', 0.25, 0.02, 0.75), t('mat-stanza', 0.2, 0.1, 0.55), t('proposte', 0.29, 0.22, 0.69), f(foglio('moodboard-1')), t('parere', 0.36, 0.3, 0.64), t('dossier', 0.32, 0.14, 0.66)]],
  architetti: ['casa-vuota', [PIANTA, foto('tetto-pulito'), t('est-villa', 0.18, 0.18, 0.7), t('tavole', 0, 0.17, 0.5), t('disposizione', 0.25, 0.02, 0.75), f(foglio('tavole-10')), t('dossier', 0.45, 0.38, 0.55)]],
  geometri: ['casa-pulita', [PIANTA, g('tavole-3', 0.08, 0.2, 0.7), g('tavole-4', 0.04, 0.04, 0.9), g('tavole-18', 0.08, 0.26, 0.6), t('casa', 0.2, 0.15, 0.62)]],
  negozio: ['amb-cucina-dentro', [t('budget', 0, 0.3, 0.33), t('misure', 0.08, 0.06, 0.68), t('m-stanza', 0.2, 0.14, 0.62), t('prev-parti', 0.31, 0.16, 0.62), g('conferma-1', 0.02, 0.14, 0.7), STATO]],
  agenti: ['dentro-tramonto', [PIANTA, foto('amb-soggiorno-dentro'), f(foglio('immobile-1')), t('video', 0, 0.2, 0.75), t('casa', 0.2, 0.15, 0.62)]],
  marchi: ['m-alba-1', [t('m-catalogo', 0.3, 0.12, 0.7), t('m-area', 0, 0.42, 0.6), LISTINO, t('m-stanza', 0.2, 0.14, 0.62), t('m-catalogo', 0, 0.6, 0.42)]],
  casa: ['amb-camera-dentro', [PIANTA, t('miei', 0.35, 0.05, 0.65), t('persone', 0.18, 0.08, 0.62), foto('est-piedi'), t('budget', 0.29, 0.12, 0.6), t('dossier', 0.32, 0.14, 0.66)]]
};
const bassa = s => s.replace(/^./, c => c.toLowerCase());

const copertina = (occhiello, titolo, testo, img) => page('copertina', '', `<div class="ctx">${logo(true)}<div><p class="occ">${occhiello}</p><h1>${titolo}</h1><p>${testo}</p></div><small>${esc(B.edizione)}${B.indirizzo_sito ? `<br>${esc(B.indirizzo_sito.replace(/^https?:\/\//, ''))}` : ''}</small></div><img class="c-${img}" src="${src(img)}" alt="">`, 'cover');
const passo = (n, [a, b, g], img, alt, piccolo) => `<section class="ps">${riq(img, alt || a)}<h3><i>${n}</i>${a}</h3><p>${b}</p>${piccolo && g ? `<p class="lk">Vedi: ${bassa(GUIDE[g][0])}</p>` : ''}</section>`;
const sapere = (l, k) => `<section class="sap"><h3>Da sapere</h3><ul class="pt">${l.map(v => `<li>${v}</li>`).join('')}</ul></section>`;
const CSS = `
.cover .occ{font-size:11pt;margin:0 0 3mm;opacity:.85}.cover h1{font-size:35pt}.cover .c-casa-pulita,.cover .c-casa,.cover .c-casa-vuota{object-position:50% 50%;transform:none}.cover .c-m-alba-1{position:absolute;left:-7mm;top:-52mm;width:640mm;height:400mm;max-width:none}.cover{overflow:hidden}.cover .ctx{position:relative;z-index:1;background:#12191b}
.gr{display:grid;grid-template-columns:repeat(3,1fr);gap:9mm 8mm;margin-top:8mm}.gr.due{grid-template-columns:repeat(2,1fr);margin-top:7mm}.rq{position:relative;overflow:hidden;aspect-ratio:1;border-radius:2mm;background:#12191b}.rq.ch{background:#fff;box-shadow:0 0 0 .15mm #cbc8c0}.rq img{display:block}
.ps h3{display:flex;gap:3mm;align-items:baseline;font-size:13pt;margin:4mm 0 1.4mm}.ps h3 i{flex:none;width:6.6mm;height:6.6mm;border-radius:50%;background:#b8522f;color:#fff;font:600 10pt/6.6mm H;text-align:center}.ps .lk{font-size:10pt;color:#8f3f22;margin-top:1.4mm}
.via .gr{gap:6mm 8mm;margin-top:5mm}.via .rq{aspect-ratio:auto;height:43mm}.via .ps h3{font-size:12pt;margin:2.4mm 0 .8mm}.via .ps p{font-size:10.5pt;line-height:1.38}
.pt{list-style:none}.pt li{position:relative;padding-left:5mm}.pt li+li{margin-top:2.6mm}.pt li::before{content:'';position:absolute;left:0;top:2mm;width:1.7mm;height:1.7mm;border-radius:50%;background:#b8522f}
.sap{background:#e9e4d9;border-radius:2mm;padding:6mm 7mm 7mm}.sap h3{margin:0 0 3mm;font:400 19pt/1.1 T}.pro{margin-top:5mm!important;font-size:10.5pt}.pro b{display:inline-block;background:#12191b;color:#f8f4ec;border-radius:1mm;padding:.3mm 1.8mm;font-size:9pt;margin-right:1mm}
.lst{position:absolute;inset:0;margin:9mm 5mm;width:calc(100% - 10mm);font-size:9.5pt;color:#f8f4ec}.lst td,.lst th{border-color:#3b4648;padding:1.7mm 0;text-align:left}.via .lst{margin:4mm 5mm}.via .lst tr:nth-child(n+4){display:none}.lst td+td,.lst th+th{padding-left:2.4mm}.lst td:nth-child(n+3),.lst th:nth-child(n+3){text-align:right}.rq>small{position:absolute;left:5mm;bottom:4mm;color:#c9cfcd;font-size:9pt}
.cod{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 7mm;color:#f8f4ec;gap:2mm}.cod b{font-size:15pt;letter-spacing:.3mm}.cod em{font-style:normal;align-self:flex-start;background:#f8f4ec;color:#12191b;border-radius:1.4mm;padding:1.6mm 4mm;font-size:10.5pt;margin-top:2mm}.cod span{border:.2mm solid #566163;border-radius:1.2mm;padding:1.4mm 3mm;font-size:10.5pt}
.pro-mem .cl{display:grid;gap:10mm;margin-top:7mm}.pro-mem .cl>section{border-top:.4mm solid #b8522f;padding-top:3mm}.pro-mem h3{margin:0 0 2.5mm;font:400 16pt/1.15 T}.pro-mem .chk li{margin-top:2.6mm}.pro-mem h4{font:600 10.5pt/1.3 H;margin:5mm 0 1.6mm}.pro-mem .pt{font-size:10.5pt}.pro-mem .pt li+li{margin-top:1.6mm}.pro-mem .pt li::before{top:1.8mm}.fin{margin-top:7mm;font-size:10.5pt;color:#4a5254}`;

(async () => {
  const solo = process.argv.slice(3), vuole = k => !solo.length || solo.includes(k); fs.mkdirSync(path.join(HERE, 'brevi'), { recursive: true });
  for (const [k, [img, fig]] of Object.entries(FIG)) if (vuole(k)) {
    const [tit, dove, l, w] = GUIDE[k]; if (fig.length !== l.length) throw Error(`${k}: ${l.length} passi e ${fig.length} immagini`); pages.length = 0; idx.length = 0;
    R = 1; copertina('Come si fa', tit, `Si trova in: ${dove.replace(/^Nella stanza: /, "")}.`, img); const lunga = l.length > 7, n = lunga ? 3 : l.length > 6 ? 4 : l.length > 4 ? 3 : 2, c = (a, b) => l.slice(a, b).map((s, i) => passo(a + i + 1, s, fig[a + i], s[3])).join('');
    R = { 2: 1.36, 3: 1, 4: 0.82 }[n]; page('passi', 'I passi', `<h2>${k === 'foto' ? 'Prima dello scatto' : `I primi ${{ 2: 'due', 3: 'tre', 4: 'quattro' }[n]} passi`}</h2><div class="gr${{ 2: ' due', 4: ' qua' }[n] || ''}">${c(0, n)}</div>`, n === 2 ? 'larghe' : '');
    if (lunga) page('passi2', 'Poi', `<h2>Poi</h2><div class="gr">${c(3, 6)}</div>`); // da otto a nove passi: una pagina in piu'
    const banda = l.length > 5; R = banda ? 1.45 : 1; // con tre passi sull'ultima pagina, "Da sapere" va sotto a tutta larghezza
    page('fine', 'Per finire', `<h2>Per finire</h2><div class="gr">${c(lunga ? 6 : n)}${banda ? '' : sapere(w, k)}</div>${banda ? sapere(w, k) : ''}`, banda ? 'banda' : ''); await stampa(tit, 'brevi/funzione-' + k, CSS + '.larghe .rq{aspect-ratio:1.36}.gr.qua{grid-template-columns:repeat(4,1fr);gap:7mm}.qua .rq{aspect-ratio:.82}.banda .rq{aspect-ratio:1.45}.banda .gr{margin-top:6mm}.banda .sap{margin-top:5mm;padding:4mm 7mm 4mm}.banda .sap h3{font-size:16pt;margin-bottom:2mm}.banda .sap .pt{display:grid;grid-template-columns:repeat(2,1fr);gap:1.5mm 8mm;font-size:10.5pt}.banda .sap .pt li{margin:0}.banda .pro{margin-top:2.5mm!important}');
  }
  const alte = 83.4 / 43; // riquadri piu' bassi: ci stanno sei passi in una pagina
  for (const [k, [img, fig]] of Object.entries(VIA)) if (vuole(k)) {
    const [tit, pre, l] = PERCORSI[k]; if (fig.length !== l.length) throw Error(`${k}: ${l.length} passi e ${fig.length} immagini`); pages.length = 0; idx.length = 0; const sette = l.length > 6; R = sette ? 61.5 / 43 : alte;
    copertina('Da dove cominciare', tit, pre, img); page('percorso', 'Il percorso', `<h2>Il percorso, in ${{ 5: 'cinque', 6: 'sei', 7: 'sette' }[l.length] || l.length} passi</h2><div class="gr${sette ? ' qua' : ''}">${l.map((s, i) => passo(i + 1, s, fig[i], '', true)).join('')}</div>`, 'via');
    const g = [...new Set(l.map(s => s[2]).filter(Boolean))];
    page('promemoria', 'Promemoria', `<h2>Promemoria da tenere vicino</h2><div class="cl chk" style="grid-template-columns:repeat(${g.length},1fr)">${g.map(x => `<section><h3>${GUIDE[x][0]}</h3><ul>${GUIDE[x][2].map(s => `<li>${s[0]}</li>`).join('')}</ul><h4>Da sapere</h4><div class="pt" role="list">${GUIDE[x][3].slice(0, g.length > 3 && GUIDE[x][2].length > 7 ? 1 : g.length > 3 || GUIDE[x][2].length > 7 ? 2 : 9).map(s => `<li role="listitem">${s}</li>`).join('')}</div></section>`).join('')}</div>${k === 'marchi' ? '<p class="fin">Per i dettagli tecnici, da Blender a 3ds Max, c’è la guida “Preparare un modello 3D”, che si scarica dall’Area brand.</p>' : ''}`, 'pro-mem'); await stampa(tit + '. Da dove cominciare', 'brevi/percorso-' + k, CSS + '.via .gr.qua{grid-template-columns:repeat(4,1fr);gap:8mm 7mm}.pro-mem .pt li::before{border:0;width:1.7mm;height:1.7mm;background:#b8522f;border-radius:50%}.pro-mem .chk .pt li{padding-left:5mm;margin-top:0}.pro-mem .chk .pt li+li{margin-top:1.6mm}');
  }
})();
