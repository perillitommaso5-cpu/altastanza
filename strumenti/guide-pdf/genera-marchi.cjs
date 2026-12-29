// Guida per i marchi: come preparare un modello 3D. Uso: node genera-marchi.cjs <cartella del prototipo, per i caratteri>
// Schermate: gruppi marchi, marchi2 e marchi3 di cattura.cjs (vedi LEGGIMI.md).
const { B, esc, src, logo, shot, rows, steps, pages, idx, chapter, page, lesson, stampa } = require('./comune.cjs');
const SCENA = [0.002, 0.118, 0.674, 0.66];
/** solo il modello, senza i comandi intorno */
const solo = (n, cap, alt = cap, box = SCENA) => `<figure class="solo">${shot(n, [], alt.replace(/<[^>]+>/g, ''), box)}<figcaption>${cap}</figcaption></figure>`;
/** poltrona a blocchi in assonometria, con gli assi del formato glTF */
const iso = (x, y, z) => `${(210 + (x - z) * 190).toFixed(1)} ${(222 + (x + z) * 95 - y * 205).toFixed(1)}`;
const faccia = (l, c) => `<path d="M${l.map(v => iso(...v)).join(' ')}z" fill="${c}"/>`;
const blocco = (x0, x1, y0, y1, z0, z1) => faccia([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], '#fffdf8') + faccia([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], '#f1ebdf') + faccia([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], '#ddd4c3');
const poltrona = faccia([[-0.58, 0, -0.58], [0.58, 0, -0.58], [0.58, 0, 0.58], [-0.58, 0, 0.58]], '#e6e1d6') + `<g stroke="#1b2325" stroke-width="1.3" stroke-linejoin="round">${blocco(-0.45, 0.45, 0, 0.8, -0.4, -0.24) + blocco(-0.45, -0.3, 0, 0.52, -0.24, 0.4) + blocco(-0.3, 0.3, 0, 0.34, -0.24, 0.4) + blocco(0.3, 0.45, 0, 0.52, -0.24, 0.4)}</g>`;
const freccia = (a, b) => `<path d="M${iso(...a)}L${iso(...b)}" marker-end="url(#fr)"/>`;
const assi = `<g stroke="#b8522f" stroke-width="2.4" fill="none">${freccia([0, 0.8, -0.32], [0, 1.12, -0.32])}${freccia([0.45, 0, 0], [0.98, 0, 0])}${freccia([0, 0, 0.4], [0, 0, 0.98])}</g><g font-family="H" font-size="14" fill="#1b2325"><text x="284" y="-28"><tspan font-weight="600">Y</tspan> in alto</text><text x="400" y="334" text-anchor="middle"><tspan font-weight="600">X</tspan> di lato</text><text x="22" y="334" text-anchor="middle"><tspan font-weight="600">Z</tspan> fronte</text></g>`;
const lista = l => `<ul class="pt">${l.map(v => `<li>${v}</li>`).join('')}</ul>`;

page('copertina', '', `<div class="ctx">${logo(true)}<div><h1>Preparare<br>un modello 3D</h1><p>Guida per i marchi di arredamento e per chi modella i loro prodotti.</p></div><small>${esc(B.edizione)}${B.indirizzo_sito ? `<br>${esc(B.indirizzo_sito.replace(/^https?:\/\//, ''))}` : ''}</small></div><div class="hero"><img src="${src('m-alba-2')}" alt="Una poltrona color ruggine, modello di esempio"></div>`, 'cover');

page('inbreve', '', '', 'apre');

chapter('Preparare il file');
page('orientamento', 'Misure e orientamento', `<h2>Misure e orientamento</h2><p class="lead">Il prodotto entra nella stanza com’è nel file: se è lungo due metri, ne occupa due. Per questo le misure contano più di ogni altra cosa.</p>
<div class="ori"><figure class="dis"><svg viewBox="-20 -46 480 390" role="img" aria-label="Una poltrona vista di tre quarti con gli assi: Y verso l’alto, X di lato, Z verso chi guarda"><defs><marker id="fr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#b8522f"/></marker></defs>
${poltrona}
${assi}</svg><figcaption>Gli assi del formato glTF. Il fronte del prodotto guarda verso Z positivo.</figcaption></figure>
<div class="tx">${lista(['<b>Misure vere, in metri.</b> Un divano da 210 cm è largo 2,10.', '<b>Base a terra.</b> I piedini toccano quota zero, e il prodotto sta al centro.', '<b>Fronte verso Z positivo.</b> È il lato da cui ci si siede, o da cui si aprono le ante.', '<b>Un prodotto per file.</b> Senza pavimento, sfondo, luci o altri oggetti intorno.', '<b>Le composizioni</b> si salvano una per una: due posti, tre posti e angolare sono tre file.'])}</div></div>
<div class="tri2">${solo('m-pronto', '<b>Giusto.</b> Il fronte guarda la freccia.')}${solo('m-girato', '<b>Girato di lato.</b> Si corregge con “Gira di 90°”.')}${solo('m-sdraiato', '<b>Sdraiato.</b> Si corregge con “Raddrizza”.')}</div>`, 'larga');

page('materiali', 'Un materiale per ogni parte', `<h2>Un materiale per ogni parte</h2><p class="lead">È il punto che fa la differenza più grande, e si decide mentre si modella. Ciò che cambia finitura deve avere un materiale tutto suo.</p>
<div class="due">${solo('m-separati', '<b>Due materiali, “Tessuto” e “Piedi”.</b> Si cambia il tessuto e il legno resta legno.')}${solo('m-unico', '<b>Un solo materiale, “Material_01”.</b> Il colore prende tutto, piedini compresi.')}</div>
<div class="cols"><section><h3>Come dividere</h3><p>Un materiale per il rivestimento, uno per la struttura, uno per i piedini. Aggiungine altri solo per parti che il cliente può scegliere davvero.</p></section><section><h3>Come chiamarli</h3><p>Con parole che capisce chi vende: “Tessuto”, “Piedi”, “Piano”, “Struttura”. È il nome che si legge nello strumento quando si sceglie la parte da colorare.</p></section><section><h3>Se il file è già fatto</h3><p>Da un materiale unico le parti non si possono ricavare. Chiedi a chi ha modellato di separarle, o di inserire le varianti di colore già pronte.</p></section></div>`, 'larga');

page('varianti', 'Le varianti di colore', `<h2>Le varianti di colore</h2><p class="lead">Ci sono due strade. La prima è la più fedele, la seconda la più rapida.</p>
<div class="tri2 alte">${solo('m-alba-0', 'Bouclé avorio', 'Poltrona, finitura Bouclé avorio', [0.14, 0.122, 0.53, 0.655])}${solo('m-alba-1', 'Lana salvia', 'Poltrona, finitura Lana salvia', [0.14, 0.122, 0.53, 0.655])}${solo('m-alba-2', 'Lana ruggine', 'Poltrona, finitura Lana ruggine', [0.14, 0.122, 0.53, 0.655])}</div>
<div class="cols c2"><section><h3>Varianti dentro il file</h3><p>Il formato glTF le prevede, con l’estensione KHR_materials_variants: una sola forma e più materiali tra cui scegliere. Trama, lucentezza e colore di ogni tessuto restano quelli veri. Lo strumento le trova da solo e le elenca con il loro nome.</p></section><section><h3>Colori aggiunti nello strumento</h3><p>Se il file ha materiali separati, scegli la parte e premi “Aggiungi un colore”. Ottieni una tinta unita: l’immagine del tessuto viene tolta. Va bene per laccati e tinte piatte, meno per lane, legni e marmi.</p></section></div>
<p class="tip">Dai alle varianti il nome commerciale della finitura, lo stesso del listino. Per ognuna potrai scrivere codice e prezzo.</p>`, 'larga');

page('peso', 'Immagini e peso', `<div class="faq"><div class="tx"><h2>Immagini e peso</h2><p class="lead">Un modello leggero si apre subito, anche sul telefono di un cliente.</p><h3>Che cosa succede al file</h3><p>Quando lo carichi, lo strumento riduce le immagini troppo grandi e toglie luci, telecamere e animazioni. La forma non viene toccata.</p><h3>Quanto si guadagna</h3><p>Un divano reale da 180 MB, con tre immagini da 4096 pixel, è sceso a 5,5 MB. I triangoli erano solo 24.000: il peso era quasi tutto nelle immagini.</p></div><div class="tb">${rows([
  ['Triangoli', 'Fino a 250.000. Oltre i 2 milioni il file viene rifiutato'],
  ['Peso del file', 'Al massimo 300 MB. Dopo il caricamento conviene stare sotto i 10'],
  ['Immagini', 'JPEG, PNG o WebP, dentro il file. Il formato KTX2 non si legge'],
  ['Dimensione', '2048 pixel bastano. Quelle più grandi vengono ridotte'],
  ['Mappe utili', 'Colore, metallo, ruvidità, rilievo (normali)'],
  ['Parti separate', 'Meglio meno di 60: unisci le parti con lo stesso materiale'],
  ['Compressione', 'Draco e meshopt vanno bene, ma non sono necessarie']
], 'req')}<h3>Tre consigli per immagini credibili</h3>${lista(['Non disegnare luci e ombre nel colore: le mette la stanza, e di sera sarebbero sbagliate.', 'Usa una trama che si ripete senza giunte, nella scala vera del tessuto.', 'Per vetro e metallo lucido regola trasparenza, metallo e ruvidità, non il colore.'])}</div></div>`);

chapter('Esportare in GLB');
lesson('blender', 'Da Blender', 'È gratuito e apre molti altri formati: è utile anche per convertire un file che hai già.', steps([
  ['Controlla le misure.', 'Nelle proprietà della scena usa i metri, con scala 1. Poi seleziona tutto e applica rotazione e scala, con Ctrl+A.'],
  ['Gira il prodotto.', 'Il fronte deve guardare verso Y negativo, cioè verso di te nella vista frontale. All’esportazione diventa Z positivo.'],
  ['Prepara i materiali.', 'Principled BSDF, uno per parte, con immagini collegate direttamente.'],
  ['Esporta.', 'File, Export, glTF 2.0. Scegli il formato glTF Binary (.glb).']
]), `<div class="opz"><h3>Che cosa scegliere nella finestra di esportazione</h3>${rows([
  ['Format', 'glTF Binary (.glb)'], ['Include, Selected Objects', 'Attivo, dopo aver selezionato solo il prodotto'], ['Transform, +Y Up', 'Attivo, com’è già'], ['Mesh, Apply Modifiers', 'Attivo, se usi modificatori'], ['Material, Images', 'Automatic, oppure JPEG per un file più leggero'], ['Animation', 'Spento'], ['Compression', 'Facoltativa']
], 'req')}<h3>Le varianti di colore</h3><p>Nelle preferenze del componente glTF attiva il pannello delle varianti. Nella vista 3D compare la scheda “glTF Variants”: aggiungi una variante, dalle un nome, cambia i materiali del prodotto e premi “Assign to Variant”. Ripeti per ogni finitura.</p></div>`,
  'Se la scena è in millimetri, Blender scrive i numeri così come sono e il file esce mille volte più grande. Lo strumento di solito se ne accorge da solo, ma controlla sempre le misure.');

lesson('max', 'Da 3ds Max', 'Dalle versioni recenti l’esportazione in glTF è già compresa nel programma.', steps([
  ['Pulisci la scena.', 'Tieni solo il prodotto, con la base a quota zero. Converti in forma semplice i gruppi più complicati.'],
  ['Usa materiali glTF.', 'Sono quelli che danno il risultato migliore. I materiali di V-Ray e Corona vanno convertiti prima.'],
  ['Dividi le parti.', 'I materiali Multi/Sub-Object annidati uno dentro l’altro non sono supportati: usane uno per parte.'],
  ['Esporta.', 'File, Export, Real-Time Export. Seleziona il prodotto, scegli Export Selection e il formato binario .glb.']
]), `<div class="opz"><h3>Che cosa controllare</h3>${rows([
  ['Immagini', 'Solo bitmap. Le mappe procedurali vanno prima trasformate in immagini, con Render To Texture o Bake To Texture'],
  ['Nomi', 'Il nome del materiale si conserva: scrivi “Tessuto”, non “Material #27”'],
  ['Unità e fronte', 'Dopo il caricamento guarda le misure e la freccia “Fronte”: si correggono con un clic'],
  ['Gerarchie', 'I gruppi vengono appiattiti: non cambia l’aspetto'],
  ['Animazioni', 'Non servono, spegnile']
], 'req')}<h3>Le varianti di colore</h3><p>Se il tuo esportatore non le scrive, consegna un file con materiali separati e aggiungi le tinte nello strumento. Per tessuti con una trama, completa le varianti in Blender partendo dal GLB.</p></div>`,
  'I nomi dei comandi possono cambiare da una versione all’altra.');

page('altri', 'Da altri programmi', `<div class="faq"><div class="tx"><h2>Da altri programmi</h2><p class="lead">Quasi tutti sanno scrivere un GLB. Quando non è possibile, si passa da Blender.</p><h3>Prima di esportare</h3><p>Valgono sempre le stesse regole: solo il prodotto, misure vere, un materiale per parte e nomi chiari.</p><h3>Dai programmi di progetto</h3><p>Un modello tecnico contiene viti, guide e incastri che nessuno vedrà. Togli l’interno, poi riduci i triangoli.</p></div><div class="tb">${rows([
  ['SketchUp', 'File, Export, 3D Model, e scegli il tipo GLTF Binary File (*.glb)'],
  ['Rhino 8', 'Esporta la selezione in .glb. Lascia attive l’opzione che porta la Z di Rhino sulla Y del glTF e quella dei materiali'],
  ['Cinema 4D', 'Esporta in glTF e scegli il formato GLB. Controlla il valore Scale'],
  ['FBX, OBJ, Collada, STL', 'Aprili in Blender, sistema misure e materiali, poi esporta in GLB'],
  ['STEP e altri formati CAD', 'Esporta prima una versione a triangoli dal programma CAD, poi passa da Blender'],
  ['DWG', 'Se contiene solidi 3D, esportalo dal programma CAD. Un disegno in 2D non basta']
], 'req lar')}<p class="tip">Il formato glTF diviso in più cartelle non va bene. Serve sempre il file unico, con estensione .glb.</p></div></div>`);

chapter('Caricare e controllare');
lesson('area', 'Entra nell’Area brand', 'La trovi in Progetti, con il pulsante “Cataloghi dei marchi”.', steps([
  ['Crea il catalogo.', 'Premi “Nuovo catalogo” e scrivi nome del marchio, sito e presentazione. Puoi aggiungere il logo.'],
  ['Importa il listino, se ce l’hai.', 'In Excel o CSV, con almeno nome e prezzo. Meglio anche codice e misure.'],
  ['Aggiungi i modelli 3D.', 'Anche tutti insieme. Se il file si chiama come il codice, per esempio PO-100.glb, trova da solo il suo prodotto.'],
  ['Guarda lo stato.', 'Sotto ogni prodotto leggi “Pronto” oppure che cosa manca.']
]), shot('m-catalogo', [], 'Un catalogo di esempio'), 'I prodotti in queste pagine sono esempi disegnati per provare lo strumento. Li trovi con “Prova con il catalogo di esempio”.');

lesson('controlla', 'Controlla ogni prodotto', 'Lo strumento segnala da solo quello che non torna. A te restano pochi controlli a occhio.', steps([
  ['Gira e raddrizza.', 'Il fronte del prodotto deve guardare la scritta “Fronte” sul pavimento.'],
  ['Scegli l’unità.', 'Serve solo se le misure sono sbagliate di dieci, cento o mille volte.'],
  ['Leggi il controllo.', 'Scrivi le misure a catalogo: se differiscono di più di 2 cm, o del 3% nei pezzi grandi, la riga diventa arancione.'],
  ['Prova nella stanza.', 'È la verifica migliore: vedi subito se proporzioni e colori sono credibili.']
]) + '<h3>Da compilare a mano</h3><p>Tipo di mobile, prezzo, pagina del prodotto, codice e prezzo di ogni finitura.</p>', shot('m-misure', [[0, 1], [2, 2], [3, 3, 0.62, 0.17], [6, 4]], 'La scheda di un prodotto, con una misura da controllare'));

lesson('consegna', 'Prova e consegna', 'Il prodotto entra nella stanza accanto agli altri arredi, con le sue misure vere.', '<h3>Che cosa può cambiare chi arreda</h3><p>La posizione e la finitura, scelta fra quelle che hai fornito. Forma e misure restano quelle del marchio.</p><h3>Come si consegna</h3><p>“Scarica il catalogo” crea un solo file, con prodotti, prezzi e modelli 3D. Negozi e progettisti lo aprono da “Apri un catalogo ricevuto”.</p><h3>Dove stanno i modelli</h3><p>Nel browser dove li hai caricati. Viaggiano nel file del catalogo, nella copia del progetto e nella presentazione 3D per il cliente. Conserva sempre il file del catalogo: è la tua copia di sicurezza.</p>',
  shot('m-stanza', [], 'La poltrona inserita in un soggiorno', [0.1, 0, 0.9, 1]), 'Quando correggi un prodotto, scarica di nuovo il catalogo e rimandalo: chi ha la versione vecchia non riceve le modifiche da solo.');

chapter('Da tenere a portata di mano');
page('errori', 'Se il file non si apre', `<div class="faq"><div class="tx"><h2>Se il file non si apre</h2><p class="lead">A sinistra il messaggio che leggi, a destra che cosa fare.</p><h3>Quando si apre, ma non convince</h3><p><b>È tutto grigio.</b> Le immagini non erano collegate al materiale, o il materiale non è di tipo PBR.</p><p><b>Mancano dei pezzi.</b> Le superfici sono rivolte verso l’interno, oppure sono solo linee.</p><p><b>Sembra di plastica.</b> La ruvidità è troppo bassa: alzala per tessuti e legni opachi.</p></div><dl class="err">${[
  ['“Questo formato va prima esportato in GLB”', 'Hai caricato un FBX, un OBJ, un file SketchUp o simile. Esportalo in GLB.'],
  ['“Il modello è diviso in più file” o “richiama immagini esterne”', 'Scegli l’esportazione binaria .glb, che contiene tutto.'],
  ['“Questo GLB è di una versione vecchia”', 'Esportalo di nuovo in glTF 2.0.'],
  ['“Le immagini di questo modello sono in KTX2”', 'Esporta con immagini JPEG, PNG o WebP.'],
  ['“La compressione di questo modello non si apre”', 'Esporta di nuovo, senza compressione.'],
  ['“Milioni di triangoli: troppi per una pagina web”', 'Chiedi la versione leggera, sotto i 250.000.'],
  ['“Nel file non ci sono forme 3D”', 'Hai esportato una selezione vuota, o solo linee e punti.'],
  ['“Il massimo è 300 MB”', 'Riduci le immagini a 2048 pixel: di solito il peso è lì.']
].map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl></div>`);

page('scheda', 'Scheda per chi modella', `<h2>Scheda per chi modella</h2><p class="lead">Una pagina da mandare al reparto tecnico o allo studio 3D. Spunta tutto prima di consegnare il file.</p><div class="cols chk">${[
  ['Forma e misure', ['GLB, cioè glTF 2.0 in un file solo', 'Un prodotto per file, senza sfondo né luci', 'Misure vere, in metri', 'Base a quota zero, prodotto al centro', 'Fronte verso Z positivo, Y in alto', 'Meno di 250.000 triangoli']],
  ['Materiali', ['Materiali PBR: colore, metallo, ruvidità, normali', 'Un materiale per ogni parte che cambia', 'Nomi chiari: Tessuto, Piedi, Piano', 'Varianti con KHR_materials_variants, con il nome commerciale', 'Nessuna luce o ombra disegnata nelle immagini', 'Immagini JPEG, PNG o WebP, fino a 2048 pixel']],
  ['Consegna', ['Nome del file uguale al codice del prodotto', 'File provato nell’Area brand: tutto verde', 'Misure uguali a quelle del catalogo', 'Ogni finitura vista almeno una volta', 'Prodotto provato in una stanza', 'Il marchio ha i diritti per usare e distribuire il modello']]
].map(([t, l]) => `<section><h3>${t}</h3><ul>${l.map(v => `<li>${v}</li>`).join('')}</ul></section>`).join('')}</div><div class="campi">${['Prodotto', 'Codice', 'Larghezza, profondità, altezza', 'Finiture richieste', 'Parti che cambiano colore', 'Consegna entro'].map(v => `<p>${v}</p>`).join('')}</div>`, 'list');

pages.find(p => p.id === 'inbreve').html = `<div class="brief"><div class="tx"><h2>In breve</h2><p class="lead">Con un buon modello 3D il tuo prodotto entra nelle case dei clienti com’è davvero: stessa forma, stesse misure, stessi materiali.</p><h3>Che cosa ti serve</h3><p>Un file GLB per ogni prodotto. È un formato aperto, che quasi tutti i programmi 3D sanno scrivere, e che puoi riusare anche sul tuo sito.</p><h3>Le quattro cose che contano</h3>${lista(['Le misure sono vere.', 'Ogni parte che cambia colore ha il suo materiale.', 'Le finiture hanno il nome che usi nel listino.', 'Il file è leggero.'])}<h3>Se hai già un modello</h3><p>Provalo subito nell’Area brand: in pochi secondi sai che cosa va e che cosa manca. Poi torna qui per sistemarlo.</p></div><nav><h3>In questa guida</h3>${idx.map(([id, t, n]) => `<a href="#${id}"><span>${t}</span><b>${n}</b></a>`).join('')}</nav></div><div class="tri2 basso">${solo('m-riva-0', 'Lino grigio', 'Divano in lino grigio', [0.13, 0.212, 0.55, 0.486])}${solo('m-riva-1', 'Velluto ottanio', 'Lo stesso divano in velluto ottanio', [0.13, 0.212, 0.55, 0.486])}${solo('m-riva-2', 'Lino sabbia', 'Lo stesso divano in lino sabbia', [0.13, 0.212, 0.55, 0.486])}</div>`;

stampa('Preparare un modello 3D. Guida per i marchi', 'guida-marchi-modelli-3d', `
.hero{position:relative;height:210.3mm;overflow:hidden;background:#e6e0d6}.hero img{position:absolute;height:400mm;left:-125mm;top:-52mm}.cover h1{font-size:37pt}
.solo .cut{border-radius:2mm}.solo figcaption b{font-weight:600}.tri2{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm;margin-top:6mm}.due{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin:6mm 0 0}.larga .cols{margin-top:1mm}.c2{grid-template-columns:1fr 1fr;gap:14mm}.larga .tip{max-width:none}
.pt li{position:relative;padding-left:5mm}.pt li+li{margin-top:2.2mm}.pt li::before{content:'';position:absolute;left:0;top:2mm;width:1.7mm;height:1.7mm;border-radius:50%;background:#b8522f}
.ori{display:grid;grid-template-columns:96mm 1fr;gap:16mm;align-items:center;margin-top:3mm}.dis svg{width:86mm;display:block}.dis figcaption{margin-top:0}#orientamento .tri2{margin-top:4mm}
.req th{width:44mm;padding-right:6mm;vertical-align:top}.req td{text-align:left}.lar th{width:52mm}.req td,.req th{padding:2.1mm 0;font-size:11pt}.tb h3{margin-top:8mm}.opz{padding-right:15mm}.opz h3:first-child{margin-top:0}.les .tip{padding-right:15mm;max-width:none}
.err div{display:grid;grid-template-columns:80mm 1fr;gap:8mm}.faq .err div{padding:3.6mm 0}
.apre .brief{gap:20mm}.basso{position:absolute;left:15mm;right:15mm;bottom:19mm;margin:0}.apre .brief h3{margin-top:4mm}
.campi{display:grid;grid-template-columns:repeat(3,1fr);gap:0 10mm;margin-top:9mm}.campi p{margin:0;height:15mm;border-bottom:.2mm solid #8f9593;font-size:10pt;color:#4a5254;padding-top:3mm}`);
