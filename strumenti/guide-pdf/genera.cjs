// Impagina la guida. Uso: node genera.cjs <cartella del prototipo, per i caratteri>
// Nome, logo, indirizzo del sito ed edizione stanno in marchio.json; le immagini in schermate/ (vedi cattura.cjs).
const { APP, HERE, B, esc, src, logo, shot, app, foglio, pic, rows, steps, pages, idx, chapter, page, lesson, stampa, fs, path, pathToFileURL } = require('./comune.cjs');
const { STYLES, FAMILIES } = JSON.parse(require('child_process').execFileSync(process.execPath, ['--input-type=module', '-e', `import { STYLES, FAMILIES } from ${JSON.stringify(pathToFileURL(path.join(APP, 'js/styles.js')).href)}; console.log(JSON.stringify({ STYLES: STYLES.map(({ id, fam, name, text, palettes }) => ({ id, fam, name, text, palettes })), FAMILIES }))`], { maxBuffer: 1e8 }).toString());

page('copertina', '', `<div class="ctx">${logo(true)}<div><h1>Guida allo strumento</h1><p>Dalla planimetria alla casa arredata, una stanza alla volta.</p></div><small>${esc(B.edizione)}${B.indirizzo_sito ? `<br><a href="${esc(B.indirizzo_sito)}">${esc(B.indirizzo_sito.replace(/^https?:\/\//, ''))}</a>` : ''}</small></div><img src="${src('dentro-tramonto')}" alt="Un soggiorno al tramonto, ricostruito nello strumento">`, 'cover');

chapter('Per cominciare');
page('inbreve', 'In breve', '');

page('indice', '', '', 'toc');

page('percorso', 'Un progetto, dall’inizio alla fine', `<h2>Un progetto, dall’inizio alla fine</h2><p class="lead">Un trilocale di circa 85 m², arredato partendo dalla sua planimetria. Ogni passaggio è spiegato nelle pagine che seguono.</p><div class="six">${[
  ['planimetria', 'Leggi la pianta', 'Carichi il file e controlli stanze, porte e metri quadri.'],
  ['casa-vuota', 'Guarda la casa vuota', 'In 3D ti accorgi subito se manca una porta o una finestra.'],
  ['casa-pulita', 'Arreda tutta la casa', 'Ogni stanza riceve una proposta su misura.'],
  ['amb-soggiorno-2', 'Scegli stanza per stanza', 'Provi altre disposizioni, uno stile, i colori.'],
  ['dentro-notte', 'Entra e verifica', 'Cammini nella stanza e la guardi anche di sera.'],
  ['', 'Porta via il dossier', 'Un PDF con viste, piante in scala, arredi e misure.']
].map(([k, t, d], i) => `<figure class="${k || 'dos'}"><div><img src="${k ? src(k) : app('dossier-prospettive.jpg')}" alt="${t}"></div><figcaption><b>${i + 1}. ${t}</b>${d}</figcaption></figure>`).join('')}</div>`, 'way');

chapter('La tua casa');
lesson('inizio', 'Parti dalla tua casa', 'Premi “Inizia” e scegli il punto di partenza più comodo.', steps([
  ['Carica la planimetria.', 'Un PDF, una foto, una scansione o un file DXF. Funziona anche con le planimetrie catastali. Da un DXF le misure arrivano esatte.'],
  ['Disegnala tu.', 'Scegli il tipo di stanza, trascina sul foglio e scrivi le misure.'],
  ['Parti da una casa tipo.', 'Dal monolocale alla villa con giardino: scegli la più vicina alla tua e adattala.'],
  ['Prova prima di caricare.', 'In fondo alla pagina c’è una planimetria di esempio, oppure puoi arredare “Solo una stanza”.']
]), shot('inizio', [[0, 2], [0, 1, -1.948], [0, 3, -1.948, 1.4]], 'La schermata Nuovo progetto', [0.06, 0, 0.94, 0.9]),
  'La planimetria viene letta sul tuo dispositivo. Per un buon risultato usa un foglio nitido, dritto e in scala.');

lesson('planimetria', 'Controlla la planimetria', 'Lo strumento riconosce stanze, porte e finestre. Il riconoscimento va sempre controllato: bastano pochi minuti.', steps([
  ['Verifica la superficie.', 'Scrivi i metri quadri totali: tutta la pianta si adatta in proporzione.'],
  ['Tocca ciò che non torna.', 'Una stanza per cambiarne tipo, nome o misure; un muro, una porta o una finestra per spostarli. Se sbagli, Annulla.'],
  ['Vedi la casa in 3D.', 'Quando la pianta ti convince, premi il pulsante in alto a destra.']
]) + '<h3>Puoi anche aggiungere</h3><p>Pilastri squadrati o tondi, balconi, verande e muri obliqui. Pilastri e verande non vengono letti dal disegno: si inseriscono a mano.</p>',
  shot('planimetria', [[0, 1, -1.72, -0.3], [1, 3], [2, 2]], 'L’editor della planimetria'));

lesson('correggi', 'Stanze, muri e porte su misura', 'Più la pianta somiglia a casa tua, più le proposte saranno credibili. Tocca una stanza e apri il suo pannello.', steps([
  ['Di’ che ambiente è.', 'Nove tipi, dal soggiorno al balcone. Le proposte cambiano di conseguenza.'],
  ['Dividi o unisci.', '“Dividi in due” aggiunge un muro da trascinare. “Unisci a…” serve per il soggiorno con cucina a vista.'],
  ['Completa.', 'Un balcone, un pilastro o una scala si aggiungono da qui.']
]) + '<h3>Le misure</h3><p>Trascina un muro, oppure tocca la sua misura e scrivila. Tira un angolo per avere una parete obliqua.</p><h3>Porte e finestre</h3><p>Trascinale lungo il muro, tirane i bordi per allargarle. Il resto è alla pagina seguente.</p>',
  shot('editor-stanza', [[1, 1, -0.12, -6.1], [1, 2, -0.12, 0.5], [2, 3, -1.24, 2.95]], 'Il pannello di una stanza nella planimetria'), 'Annulla e Ripeti valgono per ogni modifica: prova pure senza timore.');

lesson('porte', 'Porte e spessore dei muri', 'Una porta che si apre dalla parte giusta libera una parete. Tocca una porta nella planimetria e decidi come funziona.', steps([
  ['Scrivi le misure.', 'Larghezza e altezza, in metri.'],
  ['Scegli come si apre.', '“Battente”, “Scomparsa”, che rientra nel muro, oppure “Scorrevole”, che corre davanti alla parete.'],
  ['Scegli il lato.', '“Cardini dall’altro lato” e “Apri nell’altra stanza” per una porta a battente, “Scorre dall’altra parte” per una scorrevole.']
]) + '<h3>I muri</h3><p>Tocca una parete della stanza scelta: scrivi la lunghezza e lo spessore del muro. Quello dei muri esterni si scrive una volta e vale per tutta la casa.</p>',
  shot('porta', [[0, 1, -2.95, 0.5], [1, 2, -0.12, 0.5], [2, 3, -0.18, 0.5]], 'Il pannello di una porta nella planimetria'), 'Se il muro è troppo corto per far scorrere l’anta, lo strumento te lo dice. La scelta vale anche in 3D, nelle proposte e nelle tavole.');

lesson('piani', 'Se la casa ha più piani', 'Mansarda, taverna, villa: ogni piano ha la sua pianta, e tutti stanno nello stesso progetto.', steps([
  ['Premi “+ Piano”.', 'Lo trovi nella vista Casa e nel pannello della planimetria. Scegli se sta sopra o sotto.'],
  ['Passa da un piano all’altro.', 'In 3D ne vedi uno alla volta, da arredare stanza per stanza.']
]) + '<h3>Quale pianta usare</h3><p>“Con la stessa pianta” ricopia muri, porte e finestre: le stanze nascono vuote e poi le cambi. “Con un’altra pianta” ti fa caricare o disegnare quella giusta.</p><h3>La scala</h3><p>Nella planimetria premi “+ Scala” e trascinala al suo posto: a rampa o a chiocciola. Al piano di sopra si apre da solo il vano con il parapetto.</p>',
  shot('piani', [[0, 1, -0.22, 0.5], [1, 2, -0.22, 0.5]], 'Il primo piano della casa di esempio'), 'Dossier, preventivo e presentazione 3D comprendono tutti i piani.');

lesson('tetto', 'Mansarde e lucernari', 'Se il soffitto non è piano, dillo allo strumento: cambia lo spazio che puoi usare davvero.', steps([
  ['Apri il soffitto.', 'Entra nella stanza, premi <b>Arredi</b>, poi “Elenco” e scegli Soffitto.'],
  ['Scegli la forma.', 'Piano, a una falda o a due falde. Indica l’altezza del lato basso e, se serve, gira la falda.'],
  ['Aggiungi i lucernari.', 'Fino a sei per stanza.']
]) + '<h3>Occhio alle altezze</h3><p>Se un mobile è troppo alto per la falda lo strumento ti avvisa: spostalo verso il lato alto.</p><h3>Per guardarlo</h3><p>Il soffitto si vede dalla vista “Dentro”.</p>',
  pic('tetto-pulito', '', 'big tall'), 'Una camera sotto tetto, con una falda e i lucernari.');

lesson('viste', 'Muoviti nella casa', 'Trascina per girare intorno, usa la rotella o due dita per avvicinarti. Il resto è nella barra in alto.', steps([
  ['Casa.', 'Tutti gli ambienti insieme. Tocca una stanza per entrarci.'],
  ['Stanza, Dentro, Dall’alto.', 'Dal modellino alla passeggiata: in “Dentro” tocca il pavimento, o usa le frecce, per camminare.'],
  ['Giorno, Tramonto, Notte.', 'La stessa stanza con tre luci diverse.'],
  ['Gli strumenti.', 'Nella barra in basso trovi tutto quello che puoi cambiare.']
]) + '<h3>Per tornare indietro</h3><p>In ogni pannello e in ogni pagina c’è la freccia “Indietro”, in alto a sinistra. Fanno lo stesso il tasto Esc e il tasto indietro del browser o del telefono. Per annullare una modifica usa invece le frecce curve accanto al nome del progetto.</p>',
  shot('stanza', [[0, 1], [1, 2], [4, 3], [6, 4]], 'La vista di una stanza'), `<b>Da tastiera</b></p><dl class="keys">${[['0', 'Casa'], ['1', 'Stanza'], ['2', 'Dentro'], ['3', 'Dall’alto'], ['S', 'Stile'], ['D', 'Disposizione'], ['A', 'Arredi'], ['M', 'Misure'], ['L', 'Luce'], ['P', 'Dossier']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p>`);

chapter('Casa indipendente e giardino');
lesson('fuori', 'La casa vista da fuori', 'Se la casa è una villetta o una villa puoi progettare anche facciate, tetto e giardino.', steps([
  ['Scegli “Villetta” o “Villa”.', 'Le trovi in Nuovo progetto. Le adatti nella planimetria, come ogni altra casa.'],
  ['Oppure parti dalla tua pianta.', 'Nella vista Casa premi “Vista da fuori” e indica se è indipendente, bifamiliare o a schiera.'],
  ['Lavora dalla barra in basso.', '<b>Casa</b>, <b>Terreno</b>, <b>Giardini</b>, <b>Aggiungi</b>. “Foto” salva l’immagine, “Fatto” ti riporta dentro.'],
  ['Cambia vista.', '“Intorno”, “Dall’alto” o “A piedi”, ad altezza d’occhio.']
]) + '<p style="margin-top:5mm">Muri, finestre e piani vengono dalla planimetria: cambiali lì e la casa da fuori si aggiorna.</p>',
  shot('est-giardini', [[0, 3, 0, 0], [4, 4, -0.08, 0.5]], 'La villetta di esempio con il giardino mediterraneo'));

lesson('facciata', 'Tetto, facciata, dettagli', 'Sei stili pronti per cominciare: Mediterranea, Contemporanea, Rustica in pietra, Alpina, Nordica, Casale.', `<dl class="defs">${[
  ['Tetto', 'A padiglione, a capanna, a una falda o piano, anche verde. Scegli copertura, colore, pendenza e sporto.'],
  ['Facciata', 'Intonaco in più colori, pietra, mattoni, cemento o doghe di legno, con o senza zoccolo in pietra.'],
  ['Dettagli', 'Infissi, persiane, porta di casa, pensilina e ringhiere dei balconi.']
].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><h3>Scorciatoia</h3><p>Tocca il tetto o la facciata: si apre subito la scheda giusta.</p>`,
  shot('est-tetto', [], 'La scheda del tetto'), 'Il tetto si adatta da solo alla pianta dell’ultimo piano. I soffitti inclinati delle stanze si scelgono stanza per stanza.');

lesson('terreno', 'Il terreno', 'Dà la misura di quello che ci sta davvero: una piscina, un posto auto, o solo un bel prato.', steps([
  ['Scrivi le distanze.', 'Quanto dista la casa dal confine, davanti, dietro, a destra e a sinistra.'],
  ['Sistema la forma.', 'Se il terreno è irregolare passa a “Dall’alto” e trascina gli angoli.'],
  ['Leggi le superfici.', 'Casa, pavimentato, acqua e verde si aggiornano mentre lavori.'],
  ['Chiudi il giro.', 'Scegli recinzione e cancelli, pedonali o carrabili.']
]) + '<h3>Il sole</h3><p>Indica il nord e l’ora: vedi dove cade l’ombra in una giornata di giugno.</p>',
  shot('est-alto', [[0, 2, -0.9, 0.5]], 'Il terreno visto dall’alto, con gli angoli da trascinare'), '<b>Sono misure indicative.</b> Distanze dai confini, permessi e regole del Comune li verifica un tecnico. Il terreno è in piano: pendenze e muri di sostegno non ci sono.');

lesson('giardino', 'Il giardino', 'Parti da un giardino pronto e cambialo: si adatta al terreno e al lato su cui si apre il soggiorno.', steps([
  ['Scegli un giardino.', 'Essenziale, Mediterraneo, Moderno, Fiorito o Per la famiglia.'],
  ['Tocca un pezzo.', 'Trascinalo, giralo, cambia misura e colore. La scheda dice quanto dista dalla casa e dal confine.'],
  ['Aggiungi il resto.', 'Superfici e acqua, piante, strutture, arredi per vivere fuori, luci.']
]) + '<h3>Se cambi idea</h3><p>Un nuovo giardino pronto sostituisce quello che c’è. “Annulla” lo riporta com’era.</p>',
  shot('est-aggiungi', [], 'Il pannello Aggiungi, con superfici e acqua'), 'Un pezzo non può finire sopra la casa o fuori dal terreno: se provi, torna al posto di prima.');

page('fuoriluce', 'Dal pomeriggio alla notte', `<div class="tri">${[['est-villa-piedi', 'Giorno'], ['est-villa-tramonto', 'Tramonto'], ['est-notte', 'Notte']].map(([k, t]) => `<figure><img src="${src(k)}" alt="${t}"><figcaption>${t}</figcaption></figure>`).join('')}</div><div class="low"><div><h2>Dal pomeriggio alla notte</h2><p class="lead">Il giardino si vive soprattutto la sera: guardalo a quell’ora.</p></div><div><h3>A piedi</h3><p>Trascina per guardarti intorno, tocca il prato per camminare. Le frecce della tastiera fanno lo stesso.</p></div><div><h3>Le luci</h3><p>Di notte le lampade che hai messo in giardino si accendono. Le aggiungi da “Aggiungi”, voce Luci.</p></div></div>`, 'lux');

page('fuoridossier', 'La casa da fuori nel dossier', `<h2>La casa da fuori nel dossier</h2><p class="lead">In <b>Dossier</b> accendi “Casa da fuori e giardino”: puoi tenere le viste, quelle di sera e la planimetria del terreno, tutte o solo alcune.</p><div class="pareti"><figure><img src="${foglio('esterno-2')}" alt="Quattro viste dell’esterno"></figure><figure><img src="${foglio('esterno-3')}" alt="Planimetria del terreno in scala"></figure></div><div class="cols"><section><h3>Viste dell’esterno</h3><p>L’ingresso, il giardino, il lato della strada e la sera a luci accese.</p></section><section><h3>Planimetria del terreno</h3><p>In scala, con il nord, le distanze della casa dai confini e le superfici.</p></section><section><h3>Legenda</h3><p>Ogni pezzo del giardino ha un numero e il suo nome a fianco.</p></section></div>`, 'pros');

chapter('Arredare');
lesson('disposizione', 'Scegli la disposizione', 'Per ogni stanza lo strumento calcola le disposizioni che ci stanno davvero, con le porte libere e lo spazio per passare.', steps([
  ['Tocca una proposta.', 'Apri Disposizione: ognuna ha la sua piccola pianta e la vedi subito nella stanza.'],
  ['Oppure parti dal vuoto.', '“Stanza vuota” ti lascia aggiungere un arredo alla volta.']
]) + '<h3>Sfoglia senza pannello</h3><p>Chiudi il pannello e usa le frecce in basso a destra per passare da una proposta all’altra.</p><h3>Tutta la casa in un colpo</h3><p>Dalla vista Casa premi “Arreda tutta la casa”: ogni stanza riceve una proposta su misura, che poi cambi quando vuoi.</p>',
  shot('disposizione', [[1, 1], [1, 2, 0, -1.1]], 'Le disposizioni proposte per il soggiorno', [0.09, 0.095, 1, 1]), 'Se una stanza è molto piccola può non esserci una proposta: lo strumento suggerisce che cosa cambiare.');

lesson('arredi', 'Rendi tuo ogni arredo', 'Tocca un mobile per aprirne la scheda. Le misure compaiono attorno, con le distanze da ciò che lo circonda.', steps([
  ['Cambia ciò che vuoi.', 'Modello, colori e materiali di ogni parte, misure, dettagli.'],
  ['Ruota, duplica, togli.', 'Con “Vedi in 3D” lo osservi da solo, da ogni lato.'],
  ['Aggiungi altri pezzi.', 'Arredi, elettrodomestici, piante, accessori, nelle misure disponibili.'],
  ['Premi Fatto quando hai finito.', 'La tua versione resta tra le proposte della stanza.']
]) + '<h3>Per spostarli</h3><p>Apri <b>Arredi</b> e trascina. Se in un punto un mobile non ci sta, lo strumento ti dice perché.</p>',
  shot('mobile', [[0, 1, 0, 0.1], [1, 2], [2, 3], [3, 4]], 'La scheda del divano', [0.09, 0.095, 1, 1]), 'Vuoi solo leggere le misure? Premi Misure: compaiono quelle della stanza e di tutti i mobili.');

lesson('aggiungi', 'Che cosa puoi aggiungere', 'Dal divano alla caldaia: ogni pezzo ha misure realistiche, da scegliere già al momento di inserirlo.', '<h3>Dove si trova</h3><p>Apri <b>Arredi</b> e premi “Aggiungi”. Lo strumento mette il pezzo dove c’è posto, poi lo trascini tu.</p><h3>Elettrodomestici</h3><p>Lavatrice e asciugatrice, anche in colonna, lavastoviglie, frigorifero, congelatore, cucina a gas, cantinetta, caldaia e scaldabagno.</p><h3>Clima</h3><p>Termosifoni e climatizzatori, spiegati nella pagina “Caldo e fresco”.</p><h3>Per l’esterno</h3><p>Lettini, ombrellone, fioriere e stendibiancheria.</p><h3>Per dare carattere</h3><p>Piante, vasi, tappeti, lanterne, sculture, paravento, specchi da terra.</p>',
  rows([
    ['Divano', '160, 190, 220, 290'], ['Divano angolare', '240, 270, 300, 340'], ['Tavolo con sedie', '2, 4, 6 o 8 posti, da 80 × 75 a 210 × 95'], ['Letto', '90, 120, 140, 160, 180'], ['Armadio', '90, 135, 180, 270, 360'], ['Libreria', '110, 160, 240'], ['Scrivania', '110, 140'], ['Base cucina', '120, 180, 240, 300, 360'], ['Isola con sgabelli', '140, 180, 220, 260'], ['Doccia', '80 × 80, 90 × 90, 120 × 80, 160 × 90'], ['Vasca', '150, 160, 175'], ['Mobile lavabo', '55, 70, 90, 110, 140']
  ], 'sizes') + shot('aggiungi', [], 'Il pannello Aggiungi un arredo', [0.3, 0.09, 1, 0.52]), '');

lesson('miei', 'I mobili che hai già', 'Il divano della nonna resta? Mettilo nella stanza con le sue misure, e costruisci il resto intorno.', steps([
  ['Premi “Aggiungi un mobile che hai già”.', 'Lo trovi in <b>Arredi</b>, sotto “Aggiungi”.'],
  ['Scrivi le misure.', 'Larghezza, profondità e altezza in centimetri, nel punto più largo.'],
  ['Aggiungi una foto.', 'Lo strumento ne ricava il colore e usa una forma simile.']
]) + '<h3>Se vuoi la forma esatta</h3><p>Molte app di scansione per telefono creano un modello 3D in formato GLB: caricalo con “Ho un modello 3D”.</p><h3>Nel budget non conta</h3><p>È già tuo: resta fuori dai conti del preventivo.</p>',
  shot('miei', [], 'Il pannello per aggiungere un mobile che hai già', [0.09, 0.095, 1, 1]), '<b>E un arredo nuovo, a casa tua?</b> Tocca il mobile, premi “Vedi in 3D” e poi “Guardalo a casa tua”: scarichi un file che la fotocamera del telefono appoggia sul pavimento a grandezza vera. Su Android serve un’app che apra i file GLB in realtà aumentata.');

lesson('finiture', 'Pareti, pavimenti, quadri', 'Anche ciò che sta intorno ai mobili si cambia con un tocco.', `<dl class="defs">${[
  ['Pareti', 'Una per una o tutte insieme: pittura, effetto calce, carta da parati, legno, mattoni, pietra, marmo, piastrelle.'],
  ['Pavimento', 'Doghe, spina di pesce, marmo, cotto, cementine, graniglia, moquette e altri.'],
  ['Porte, finestre e tende', 'Forma e colore si scelgono qui; posizione e misure sulla pianta.'],
  ['Quadri e specchi', 'Appendili dove vuoi. In un quadro puoi mettere una tua foto.']
].map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl><h3>Dove si trova</h3><p>Tocca direttamente la parete o il pavimento, oppure apri <b>Arredi</b>, poi <b>Elenco</b>, “Superfici e luci”.</p>`,
  shot('parete', [], 'Il pannello di una parete', [0.09, 0.095, 1, 1]), 'Le scelte fatte a mano restano anche se cambi stile. Per ripartire usa “Riporta tutto allo stile”.');

lesson('materiali', 'I tuoi materiali', 'Hai già scelto una piastrella, un tessuto o una carta da parati? Con una foto li vedi posati, a grandezza vera.', steps([
  ['Fai una foto dritta.', 'Un solo pezzo, di fronte, con luce uniforme e senza riflessi. Va bene anche l’immagine del produttore.'],
  ['Caricala.', 'In <b>Arredi</b> tocca un pavimento, una parete o un mobile, poi “Aggiungi un materiale”. Con “Taglia i bordi della foto” togli quello che avanza.'],
  ['Scrivi le misure vere.', 'Larghezza e altezza in centimetri. Per una piastrella anche fuga e posa, dritta o sfalsata.'],
  ['Aggiungi codice e fornitore.', 'Li ritrovi nel dossier, accanto alla superficie.']
]) + '<p style="margin-top:5mm">Il materiale resta nel progetto: lo usi in tutte le stanze.</p>',
  `<div class="posa">${shot('mat-anteprima', [], 'Il pannello di un materiale con l’anteprima della posa', [0.695, 0.1, 0.985, 0.76])}${pic('mat-dentro', '')}</div>`, 'L’anteprima mostra un tratto largo un metro e mezzo. Il colore dipende dalla foto: per la scelta definitiva guarda sempre il campione vero.');

lesson('clima', 'Caldo e fresco', 'Termosifoni e climatizzatori occupano pareti: mettili prima di scegliere i mobili, e le proposte ne terranno conto.', steps([
  ['Apri “Clima”.', 'In <b>Arredi</b>, tra le parti della stanza, oppure nel pannello <b>Stanza</b>.'],
  ['Metti i termosifoni.', 'Con un pulsante vanno vicino alle finestre. Oppure scegli il tipo: a piastra, a colonne, tubi verticali, lastra liscia o scaldasalviette.'],
  ['Aggiungi l’aria condizionata.', 'A parete, a pavimento, a soffitto o canalizzata. L’unità esterna si mette dal balcone.'],
  ['Sistemali.', 'Trascinali lungo la parete. Toccandoli cambi modello, colore e misure.']
]) + '<h3>Dove li ritrovi</h3><p>In pianta, nel dossier, nella tavola degli impianti e nel computo. Il riscaldamento a pavimento non si vede in 3D, ma nel dossier e nel computo c’è.</p>',
  shot('clima', [], 'Il pannello Clima in una camera, con un termosifone accanto alla finestra'), 'I watt e i BTU indicati sono una regola pratica. La potenza vera la calcola un termotecnico, in base a isolamento, esposizione e zona.');

lesson('spazi', 'Verifica che ci si viva bene', 'Una stanza può essere bella e scomoda. Due controlli bastano a evitarlo.', '<h3>Metti qualcuno in casa</h3><p>In <b>Stanza</b>, poi “Persone e animali”, aggiungi fino a quattro persone, due cani e due gatti. Si siedono e si muovono in base agli arredi che trovano, e danno subito la scala. Nel dossier non compaiono.</p><h3>Controlla i passaggi</h3><p>Tocca un mobile e leggi le distanze da ciò che ha intorno. A destra trovi gli spazi che lo strumento tiene liberi nelle sue proposte: usali come minimo anche quando sposti tu.</p>',
  pic('persone', '', 'big') + rows([['Per passare', 'circa 60 cm'], ['Davanti alla cucina', '90 cm'], ['Davanti a colonna frigo e forno', '75 cm'], ['Davanti all’armadio', '60 cm']], 'half') + rows([['Davanti al lavabo', '60 cm'], ['Davanti a wc e doccia', '50 cm'], ['Davanti alla lavastoviglie', '60 cm'], ['Davanti alla lavatrice', '50 cm']], 'half'), '');

chapter('Stanza per stanza');
/** una pagina per ambiente: vista da dentro a tutta altezza, disposizioni e consigli */
const room = (id, title, lead, inside, three, list, tips) => page(id, title, `<img class="in" src="${src(inside)}" alt="${esc(title)}, vista da dentro"><div class="rt"><h2>${title}</h2><p class="lead">${lead}</p><div class="trio">${three.map(([k, n]) => pic(k, n)).join('')}</div><div class="duo"><div class="tx"><h3>Le disposizioni</h3><dl class="mini">${list.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></div><div class="tx"><h3>Prima di decidere</h3><ul>${tips.map(t => `<li>${t}</li>`).join('')}</ul></div></div></div>`, 'room');
room('soggiorno', 'Il soggiorno', 'Parti da come lo vivi: guardare un film, leggere, ricevere amici.', 'amb-soggiorno-dentro', [['amb-soggiorno-1', 'Angolo relax'], ['amb-soggiorno-2', 'Biblioteca'], ['amb-soggiorno-3', 'Salotto raccolto']], [
  ['Fronte TV', 'divano e poltrone verso la parete attrezzata'], ['Angolo relax', 'divano con chaise longue davanti alla TV'], ['Conversazione', 'due divani uno di fronte all’altro'], ['Biblioteca', 'una parete di libri e una poltrona per leggere'], ['Salotto raccolto', 'sedute in cerchio, senza TV'], ['Living e pranzo', 'relax e tavolo nello stesso ambiente'], ['Essenziale', 'pochi pezzi, spazio libero al centro']
], ['Quante persone si siedono di solito, e quante nelle occasioni?', 'Misura il divano che hai già: inseriscilo con le sue dimensioni.', 'Un tappeto troppo piccolo fa sembrare piccola la stanza: prova la misura più grande.', 'Entra con “Dentro” e siediti idealmente sul divano. Che cosa vedi?']);
room('cucina', 'La cucina', 'Conta quanto piano di lavoro hai e quanto cammini per usarlo.', 'amb-cucina-dentro', [['amb-cucina-1', 'Cucina con isola'], ['amb-cucina-2', 'Doppia parete'], ['amb-cucina-3', 'Lineare']], [
  ['Lineare', 'tutto su una parete, tavolo al centro'], ['Ad angolo', 'piano a L e tavolo da pranzo'], ['Doppia parete', 'due piani paralleli, per chi cucina spesso'], ['A ferro di cavallo', 'tre lati attrezzati, il massimo del piano'], ['Cucina con isola', 'isola con sgabelli davanti alla parete'], ['Mini cucina', 'l’essenziale in poco spazio']
], ['Ogni proposta indica i metri di piano e i posti a tavola: confrontali.', 'Segna dove arrivano acqua, scarico, gas e prese. Lo strumento non li conosce.', 'Lascia almeno 90 cm davanti alle basi, per aprire ante e forno.', 'Una lampada sul tavolo sta bene a circa 70 cm dal piano.']);
room('camera', 'La camera', 'Prima il letto, poi l’armadio. Tutto il resto viene dopo.', 'amb-camera-dentro', [['amb-camera-1', 'Suite'], ['amb-camera-2', 'Grande armadio'], ['amb-camera-3', 'Camera e studio']], [
  ['Suite', 'letto grande, panca, cassettiera e armadio'], ['Grande armadio', 'l’armadio più ampio che ci sta'], ['Camera e studio', 'letto matrimoniale e una vera scrivania'], ['Angolo lettura', 'una poltrona accanto alla luce'], ['Due letti', 'due singoli per ragazzi o ospiti'], ['Compatta', 'letto in angolo, centro libero'], ['Essenziale', 'letto e armadio, senza ingombri']
], ['Ogni proposta indica la misura del letto e i metri di armadio.', 'Davanti alle ante servono almeno 60 cm per aprirle e scegliere.', 'Da fuori non vedi l’armadio? Gira la stanza: le pareti verso di te si nascondono, con ciò che vi è appoggiato.', 'Prova la luce del mattino indicando dove guarda la finestra.']);
room('bagno', 'Il bagno', 'È la stanza dove i centimetri contano di più.', 'amb-bagno-dentro', [['amb-bagno-1', 'Spa'], ['amb-bagno-2', 'Doccia walk-in'], ['amb-bagno-3', 'Vasca protagonista']], [
  ['Doccia walk-in', 'grande doccia in cristallo, lavabo largo'], ['Vasca protagonista', 'vasca libera vicino alla luce'], ['Vasca in nicchia', 'vasca rivestita contro la parete'], ['Spa', 'vasca e doccia insieme, doppio lavabo'], ['Bagno di servizio', 'lavabo e wc, l’essenziale ben fatto']
], ['Gli scarichi esistenti limitano dove puoi mettere wc e doccia: chiedi a un idraulico prima di spostarli.', 'Lascia almeno 50 cm liberi davanti a wc e doccia.', 'Le piastrelle si scelgono parete per parete: provale solo dove servono.', 'Se lavi qui i panni, aggiungi la lavatrice: c’è anche profonda 45 cm.']);

page('altri', 'Balcone, veranda e piccoli ambienti', `<h2>Balcone, veranda e piccoli ambienti</h2><div class="five">${pic('veranda-dentro', 'Il balcone chiuso con la veranda, visto da dentro', 'wide')}${pic('amb-balcone', 'Balcone aperto')}${pic('amb-veranda', 'Lo stesso, con veranda')}${pic('amb-studio', 'Studio')}${pic('amb-ingresso', 'Ingresso')}</div><div class="cols"><section><h3>All’aperto</h3><p>Il balcone può diventare un posto per la colazione, un angolo relax, un solarium o un giardino pensile.</p></section><section><h3>Con la veranda</h3><p>In <b>Stanza</b> scegli “Con veranda”: giardino d’inverno, colazione, lavanderia o studio. Nella realtà chiudere un balcone richiede di solito un permesso: chiedi al tuo Comune.</p></section><section><h3>Gli spazi di servizio</h3><p>Studio, ingresso, ripostiglio e lavanderia hanno le loro proposte: scrivania doppia, panca e armadio, scaffali, lavatrice e asciugatrice affiancate o in colonna.</p></section></div>`, 'others');

chapter('Stile, colori e luce');
const GAL = [['stile-japandi', 'Japandi'], ['stile-deco', 'Art Déco'], ['stile-midcentury', 'Mid-century'], ['stile-mediterraneo', 'Mediterraneo']];
page('stile', 'Trova il tuo stile', `<div class="tx"><h2>Trova il tuo stile</h2><p class="lead">Quattro dei 44 stili, nello stesso soggiorno. Cambiano insieme arredi, materiali e colori.</p><h3>Scorri le famiglie</h3><p>Apri <b>Stile</b>: trovi Essenziali, Natura e materia, Classici e d’epoca, Novecento e colore, Dal mondo.</p><h3>Oppure cerca</h3><p>Se non conosci il nome, descrivilo: la ricerca capisce anche parole come “chalet” o “anni 70”.</p></div><div class="four">${GAL.map(([k, n]) => `<figure><img src="${src(k)}" alt="Soggiorno in stile ${n}"><figcaption>${n}</figcaption></figure>`).join('')}</div>`, 'gal');

const FAMN = Object.fromEntries(FAMILIES), sty = f => STYLES.filter(q => q.fam === f);
const atlas = f => `<section class="fam"><h3>${FAMN[f]}</h3><div>${sty(f).map(q => `<figure><img src="${app(`stanza-${q.id}.jpg`)}" alt="${esc(q.name)}"><figcaption><b>${esc(q.name)}</b>${esc(q.text)}</figcaption></figure>`).join('')}${f === 'essenziali' ? '<div class="hint"><b>Non sai da dove partire?</b><p>Scegline tre che ti piacciono, anche lontani tra loro, e provali nella stessa stanza. Quello che non ti stanca dopo un giorno è quello giusto.</p></div>' : ''}</div></section>`;
page('atlante', `I ${STYLES.length} stili, uno per uno`, `<h2>I ${STYLES.length} stili, uno per uno</h2>${atlas('essenziali')}`, 'atl a4');
page('atlante2', '', atlas('materia'), 'atl a5');
page('atlante3', '', atlas('epoca'), 'atl a5');
page('atlante4', '', atlas('novecento'), 'atl a5');
page('atlante5', '', atlas('mondo'), 'atl a5');

lesson('colori', 'Componi i colori', 'Ogni stile ha le sue palette. La spunta segnala le più adatte alla stanza in cui sei.', steps([
  ['Scegli una palette pronta.', 'La stanza cambia mentre tocchi.'],
  ['Oppure crea la tua.', 'Decidi pareti, arredi, accento e legno. Puoi partire da un’idea già equilibrata.'],
  ['Leggi i consigli.', 'Ti dicono che cosa funziona e che cosa rischia di stancare o scurire l’ambiente.']
]) + '<h3>Una proporzione che aiuta</h3><p>Circa 60% alle pareti, 30% agli arredi, 10% all’accento: lo strumento la usa come riferimento.</p>',
  shot('colori', [[0, 1, -0.05, 0.3], [1, 2, -0.05, 0.5], [2, 3, -0.05, 0.45]], 'Il pannello Colori', [0.09, 0.095, 1, 1]));

const MOODS = [
  ['Calde e avvolgenti', 'Per soggiorni e camere da vivere la sera.', [['contemporaneo', 'Terracotta'], ['quiet', 'Cashmere'], ['boho', 'Tramonto'], ['rustico', 'Casale']]],
  ['Fresche e luminose', 'Aiutano le stanze piccole o con poca luce.', [['scandinavo', 'Fiordo'], ['minimal', 'Latte'], ['coastal', 'Marina'], ['provenzale', 'Lavanda']]],
  ['Verdi e naturali', 'Riposano gli occhi, anche in uno studio.', [['contemporaneo', 'Salvia'], ['japandi', 'Muschio'], ['biofilico', 'Eucalipto'], ['transitional', 'Oliva']]],
  ['Intense e decise', 'Belle con molta luce, o su una parete sola.', [['deco', 'Pavone'], ['classico', 'Bordeaux'], ['industriale', 'Petrolio'], ['barocco', 'Blu reale']]]
];
page('palette', 'Sedici palette da cui partire', `<div class="tx"><h2>Sedici palette da cui partire</h2><p class="lead">Sono tutte nello strumento. Scegli lo stile indicato, apri Colori e cerca il nome.</p></div><div class="moods">${MOODS.map(([t, d, l]) => `<section><h3>${t}</h3><p>${d}</p>${l.map(([id, n]) => { const q = STYLES.find(v => v.id === id), v = q.palettes.find(v => v.name === n); if (!v) throw Error(`palette ${id} ${n}`); return `<figure><div>${v.dots.map(c => `<i style="background:${c}"></i>`).join('')}</div><figcaption><b>${esc(n)}</b>${esc(q.name)}</figcaption></figure>`; }).join('')}</section>`).join('')}</div>`, 'pal');

page('luce', 'Prova la luce', `<div class="tri">${[['dentro-giorno', 'Giorno'], ['dentro-tramonto', 'Tramonto'], ['dentro-notte', 'Notte']].map(([k, n]) => `<figure><img src="${src(k)}" alt="Il soggiorno: ${n}"><figcaption>${n}</figcaption></figure>`).join('')}</div><div class="low"><div class="tx"><h2>Prova la luce</h2><p class="lead">Un colore scelto a mezzogiorno può deludere la sera. Guardalo in tutti e tre i momenti.</p></div><div class="tx"><h3>Il sole</h3><p>In <b>Stanza</b>, poi <b>Luci</b>, indica dove guarda la finestra principale, l’ora e la stagione: vedi quando e dove entra il sole.</p></div><div class="tx"><h3>Le lampade</h3><p>Aggiungi lampadari, applique, lampade da terra, faretti e strisce LED. Di ognuno regoli intensità e tono, oppure parti da una scena: relax, cena, film, lavoro.</p></div></div>`, 'lux');

lesson('atmosfera', 'La stanza la sera', 'Le lampade cambiano una stanza più di un mobile nuovo. Provale con la luce della notte.', steps([
  ['Scegli un’atmosfera.', 'Sei punti di partenza, dalla luce piena a quella soffusa.'],
  ['Sposta le lampade.', 'Trascina lampadari e faretti sulla piccola pianta.'],
  ['Regola ogni luce.', 'Accendi, spegni, cambia intensità e tono, da caldo a neutro.']
]) + '<h3>Tre altezze che funzionano</h3><p>Lampada sul tavolo: circa 70 cm sopra il piano. Applique: tra 160 e 180 cm da terra. Quadri: centro a circa 150 cm da terra.</p><h3>Una regola semplice</h3><p>Meglio più luci deboli, a quote diverse, che una sola forte al centro.</p>',
  shot('luci-notte', [], 'Il pannello Luci con l’atmosfera Cena', [0.09, 0.095, 1, 1]));

chapter('Presentare il progetto');
lesson('dossier', 'Porta con te il progetto', 'Il dossier raccoglie il progetto in un PDF da stampare o inviare. Utile per confrontarti con il tuo architetto o in negozio.', steps([
  ['Scegli una composizione.', 'Completo, Per il cliente, Tecnico o Per il negozio.'],
  ['Accendi o spegni i fogli.', 'Prospettive, piante in scala, palette, elenco degli arredi con le misure, superfici.'],
  ['Crea l’anteprima e scarica.', 'Controlla i fogli sullo schermo, poi “Scarica il PDF”. In A4 o A3.']
]) + '<h3>Altri formati</h3><p>“Elenco per Excel” salva gli arredi in una tabella, “Pianta DXF” il disegno per i programmi CAD.</p>',
  shot('dossier', [[0, 1, -0.09, 0.22], [1, 2, -0.09, 0.115], [2, 3]], 'Il dossier di progetto'));

page('fogli', 'Che cosa trovi nel dossier', `<h2>Che cosa trovi nel dossier</h2><div class="sheets">${[['copertina', 'Copertina', 'con il nome del progetto e le superfici'], ['generale', 'Pianta generale', 'tutta la casa, in scala'], ['prospettive', 'Prospettive', 'ogni stanza da più punti di vista'], ['pianta', 'Pianta arredata e quotata', 'con le misure di stanza e mobili'], ['abaco', 'Abaco degli arredi', 'ogni pezzo con codice, misure, materiali'], ['palette', 'Stile e materiali', 'i colori e le finiture scelti']].map(([k, t, d]) => `<figure><img src="${app(`dossier-${k}.jpg`)}" alt="${t}"><figcaption><b>${t}</b>${d}</figcaption></figure>`).join('')}</div><p class="tip">Fogli veri, creati dallo strumento per il trilocale di esempio. Al posto de “Il tuo studio” puoi mettere il tuo nome o quello di chi ti segue.</p>`, 'fogli');

page('moodboard', 'Moodboard', `<div class="mbt"><h2>Moodboard</h2><p class="lead">L’atmosfera di una stanza in un foglio solo: immagine, colori, materiali e arredi.</p></div><img class="fo" src="${foglio('moodboard-1')}" alt="Il moodboard del soggiorno di esempio"><div class="tx"><h3>Come si fa</h3><p>In <b>Dossier</b> apri “Moodboard”, scegli gli ambienti e premi “Crea il moodboard”.</p><h3>Fallo tuo</h3><p>Racconta l’idea in due righe e aggiungi fino a quattro immagini: un dettaglio, un tessuto, un luogo. Usa foto tue o di cui hai i diritti.</p><h3>Quando serve</h3><p>All’inizio, per capire se vi piace la stessa cosa prima di parlare di mobili. In PDF o come immagini.</p></div>`, 'mood');

lesson('foto', 'Foto e video', 'Immagini pronte per i social, il sito o un annuncio, senza impaginare niente.', steps([
  ['Scegli che cosa riprendere.', 'Tutta la casa o una stanza, di giorno, al tramonto o di notte.'],
  ['Scegli il formato.', 'Post 4:5, verticale 9:16, quadrato, orizzontale.'],
  ['Sistema l’inquadratura.', 'Parti da un punto di vista pronto, poi spostati o avvicinati.'],
  ['Scarica.', 'Una foto o tutte insieme, con titolo e firma se vuoi.']
]) + '<h3>I video</h3><p>Sei tipi: visita, giro dall’alto, dentro la stanza, prima e dopo, dal giorno alla notte, cambio di stile. Sono senza musica: la aggiungi nell’app dei social.</p>',
  shot('foto', []) , '<b>Foto realistica.</b> Calcola la luce come una vera macchina fotografica. Si fa da dentro la stanza, richiede un computer con una buona scheda grafica e qualche minuto. “Simulazione d’arredo” resta scritto sull’immagine finché non lo spegni: negli annunci tienilo acceso.');

lesson('proposte', 'Due proposte a confronto', 'Indeciso tra due idee? Tienile entrambe, senza rifare la casa da capo.', steps([
  ['Crea la proposta.', 'In <b>Dossier</b>, scheda “Proposte”. Parte uguale a quella aperta, oppure in un altro stile.'],
  ['Cambiala come vuoi.', 'Aprila e modificala: la prima non si tocca.'],
  ['Guardale insieme.', 'Stessa stanza, stesso punto di vista: affiancate, o con un cursore da trascinare.']
]) + '<h3>Che cosa cambia</h3><p>Sotto le immagini trovi le differenze tra le due e il totale del preventivo di ciascuna.</p><h3>Quante</h3><p>Fino a cinque per progetto, con il nome che preferisci.</p>',
  shot('proposte', []), 'La stessa stanza in stile Contemporaneo e Art Déco. “Scarica l’immagine” salva il confronto.');

lesson('budget', 'Budget e preventivo', 'Scrivi quanto vuoi spendere: mentre scegli, vedi quanto resta.', steps([
  ['Indica il budget.', 'In <b>Dossier</b>, scheda “Preventivo”. È facoltativo.'],
  ['Metti i prezzi.', 'A mano, oppure da un listino Excel o CSV del negozio o del marchio, abbinando i prodotti ai mobili.'],
  ['Scarica il preventivo.', 'In PDF o per Excel, con sconti e IVA. Per gli ordini vedi “Dal preventivo all’ordine”.']
]) + '<h3>Con un catalogo 3D</h3><p>Se un marchio ti ha dato il suo, caricalo da “Cataloghi con modelli 3D”: i pezzi compaiono in “Aggiungi”, sotto “Prodotti dei marchi”, con forma e finiture vere.</p>',
  shot('budget', []), 'Le cifre nell’immagine sono di prova: lo strumento non propone prezzi. Una riga ti dice quanti ne mancano, così il totale non inganna.');

page('condividi', 'Salva e mostra il progetto', `<h2>Salva e mostra il progetto</h2><div class="cols"><section><h3>Salva</h3><p>Il lavoro si salva da solo nel browser che stai usando. Se cancelli i dati di navigazione lo perdi: apri <b>Progetti</b> e premi “Salva una copia su file”.</p><p>Per ritrovarlo su altri dispositivi puoi attivare “Salva online” nella stessa pagina. Serve un account Claude.</p></section><section><h3>Mostralo con un file</h3><p>In <b>Dossier</b>, scheda “Presentazione 3D”, scarichi un file che si apre con un doppio clic su un computer, anche senza rete. Chi lo riceve entra nelle stanze e guarda ogni mobile, ma non modifica niente.</p></section><section><h3>Mostralo con un link</h3><p>È la scelta migliore per i telefoni. Premi “Copia il link”, poi “Copia il codice”, e mandali in due messaggi diversi. Chi lo apre deve avere un account Claude e accesso alla pagina.</p><p>Quando cambi qualcosa premi “Aggiorna con le ultime modifiche”.</p></section></div>${shot('progetti', [], 'La pagina Progetti')}`, 'share');

lesson('parere', 'Il parere di chi guarda', 'Chi riceve la presentazione può rispondere lì dentro, stanza per stanza, senza lunghi messaggi.', steps([
  ['Preme “Il tuo parere”.', 'Se ci sono più proposte, dice quale preferisce.'],
  ['Scrive le note.', 'Su tutto il progetto o su una stanza precisa.'],
  ['Sceglie l’esito.', '“Approvo”, “Approvo con modifiche” o “Vorrei altro”, con il suo nome.']
]) + '<h3>Come ti arriva</h3><p>Dal link, chi è entrato con il suo account può premere “Invia”: leggi la risposta nella scheda “Presentazione 3D”. Dal file, o se l’invio non è possibile, preme “Copia il testo” e te lo manda in un messaggio.</p>',
  shot('parere', []), 'È un modo veloce per capirsi, non una firma: per un incarico o un ordine serve un documento vero.');

chapter('Per chi ci lavora');
const fogli = l => `<div class="sheets">${l.map(([f, t, d]) => `<figure><img src="${foglio(f)}" alt="${t}"><figcaption><b>${t}</b>${d}</figcaption></figure>`).join('')}</div>`;
lesson('tavole', 'Tavole tecniche', 'Per ragionare su una ristrutturazione: che cosa c’è, che cosa cambia, quanto lavoro serve.', steps([
  ['Fissa lo stato di fatto.', 'In <b>Dossier</b>, scheda “Tavole tecniche”, premi “Fissa la pianta di ora” prima di spostare i muri.'],
  ['Modifica la planimetria.', 'Da lì in poi ogni differenza è progetto.'],
  ['Accendi quello che ti serve.', 'Ogni tavola ha il suo interruttore.'],
  ['Crea le tavole.', 'Guarda l’anteprima e scarica il PDF.']
]) + '<h3>Per continuare altrove</h3><p>Dalla scheda “Dossier PDF” scarichi la pianta in DXF e il modello in IFC, per i programmi CAD e BIM.</p>',
  shot('tavole', []), '<b>Sono indicative.</b> Verifiche, impianti e quantità aiutano a discutere. Il controllo finale, i permessi e i muri portanti spettano sempre a un tecnico incaricato.');

page('tavole2', 'Che cosa mostrano le tavole', `<h2>Che cosa mostrano le tavole</h2>${fogli([['tavole-1', 'Stato di fatto', 'la casa com’è oggi, con tutte le quote'], ['tavole-2', 'Progetto', 'la pianta nuova, quotata'], ['tavole-3', 'Demolizioni e costruzioni', 'in giallo ciò che si toglie, in rosso il nuovo'], ['tavole-4', 'Verifiche', 'superfici, altezze, luce, porte e passaggi'], ['tavole-5', 'Sezioni', 'due tagli della casa, con le altezze'], ['tavole-10', 'Prospetti delle pareti', 'ogni parete di fronte, con mobili e prese'], ['tavole-18', 'Impianti', 'prese, luci, acqua e clima, con l’altezza'], ['tavole-19', 'Computo metrico', 'le quantità; i prezzi li scrivi tu']])}<p class="tip">Esempio: soggiorno e cucina uniti in un solo ambiente. Le verifiche seguono il D.M. 5 luglio 1975 e, per porte e passaggi, il D.M. 236/1989; i regolamenti del tuo Comune possono chiedere altro.</p>`, 'fogli otto');

lesson('scala', 'Foglio, scala, sezioni', 'Le scelte stanno nella colonna di sinistra, sotto l’elenco delle tavole.', `<dl class="defs">${[
  ['Foglio e scala', 'A3 o A2, scala automatica, 1:50 o 1:100. Se la casa non ci sta, la tavola usa la scala più grande possibile e la scrive in basso.'],
  ['Sezioni', 'Due cursori spostano il taglio A e il taglio B. Se non li tocchi, passano dove si vedono più stanze. Lo spessore dei solai lo scrivi tu.'],
  ['Prospetti', 'Tocca le stanze da disegnare. Escono tutte le loro pareti, con mobili, rivestimenti, quote e altezza di prese e interruttori. La scala va da 1:20 a 1:50.'],
  ['Persone che abitano la casa', 'Scrivi quante sono: la tavola delle verifiche controlla anche la superficie minima.']
].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`,
  shot('tav-tagli', [], 'Sezioni, prospetti e verifiche nella colonna di sinistra', [0, 0.02, 0.8, 0.92]), 'Lo spessore dei solai non si legge da una planimetria: va verificato sul posto.');

page('prospetti', 'Le pareti, una per una', `<h2>Le pareti, una per una</h2><p class="lead">Il prospetto è la parete vista di fronte: serve a chi posa le piastrelle, a chi porta le prese, a chi monta i mobili.</p><div class="pareti"><figure><img src="${foglio('tavole-10')}" alt="Prospetti del bagno"></figure><figure><img src="${foglio('tavole-16')}" alt="Prospetti della camera"></figure></div><div class="cols"><section><h3>Quote</h3><p>Larghezze sotto, altezze di lato, in metri. La scala è scritta in basso a destra del foglio.</p></section><section><h3>Numeri scuri</h3><p>Sono i mobili, con lo stesso codice che trovi nell’elenco del dossier.</p></section><section><h3>Punti colorati</h3><p>Prese, interruttori, luci e acqua, con l’altezza da terra scritta accanto.</p></section></div>`, 'pros');

lesson('computo', 'Impianti e computo', 'Il modello conta da solo muri, pavimenti, punti luce e prese. Tu correggi e aggiungi quello che manca.', steps([
  ['Sistema i punti.', 'In “Impianti” scegli la stanza, trascina prese e luci, tocca la pianta per aggiungerne.'],
  ['Scrivi l’altezza da terra.', 'Tocca un punto e correggi la misura: compare nella tavola e nei prospetti.'],
  ['Metti i tuoi prezzi.', 'In “Computo” le quantità ci sono già. Togli la spunta alle lavorazioni che non servono.'],
  ['Aggiungi una voce.', 'Trasporto, ore di lavoro, noleggi: descrizione, quantità, unità e prezzo.']
]), shot('impianti', [], 'Un punto scelto nella pianta degli impianti', [0.3, 0.45, 1, 0.89]) + shot('computo', [], 'Una voce aggiunta al computo', [0.3, 0.57, 1, 0.92]), 'Il computo si scarica anche per Excel. Le quantità sono senza sfridi.');


lesson('ordine', 'Dal preventivo all’ordine', 'Per i negozi e per chi segue gli acquisti: dalla firma del cliente all’ultima consegna.', steps([
  ['Dividi cucine e armadi.', 'Apri la riga e premi “Dividi in parti con il loro prezzo”: basi, pensili, piano, ante. Le quantità vengono dal disegno, tu le correggi.'],
  ['Conferma l’ordine.', 'In “Ordine e acquisti” premi “Il cliente ha accettato”. Scrivi rate e consegna. Se poi il totale cambia, te lo dice.'],
  ['Segui ogni pezzo.', 'Fornitore, data di arrivo e stato: da ordinare, ordinato, consegnato. I ritardi si vedono subito.'],
  ['Manda le liste ai fornitori.', 'Un PDF per ognuno.']
]) + '<h3>Costi e margine</h3><p>Li vedi solo tu: si accendono in “Solo per te” e si nascondono quando esci. Il cliente non li trova mai.</p>',
  shot('ordine', [], 'La vista Ordine e acquisti'), 'Prezzi e fornitori nell’immagine sono di prova.');

page('ordinefogli', 'Due fogli dallo stesso ordine', `<h2>Due fogli dallo stesso ordine</h2><p class="lead">Uno per il cliente, con prezzi e firma. Uno per ogni fornitore, senza prezzi.</p><div class="pareti"><figure><img src="${foglio('conferma-1')}" alt="Conferma d’ordine"></figure><figure><img src="${foglio('lista-fornitore-1')}" alt="Lista per un fornitore"></figure></div><div class="cols c2" style="margin-top:3mm"><section><h3>Conferma d’ordine</h3><p>Prodotti, parti, prezzi, acconto, saldo e consegna, con lo spazio per la firma. Le condizioni di vendita le scrivi tu: falle controllare da chi ti segue.</p></section><section><h3>Lista per il fornitore</h3><p>Articoli, misure, finiture, quantità e data richiesta. Prezzi e nome del cliente non ci sono. Le misure vengono dal progetto: vanno confermate con il rilievo.</p></section></div>`, 'pros');

page('immobile', 'La scheda per vendere o affittare', `<h2>La scheda per vendere o affittare</h2><p class="lead">Una casa vuota si racconta male. La scheda mostra com’è e come può diventare, e scrive una prima versione dell’annuncio.</p>${fogli([['immobile-1', 'Copertina', 'titolo, dati e classe energetica'], ['immobile-2', 'Pianta e ambienti', 'superfici e testo dell’annuncio'], ['immobile-3', 'Superficie commerciale', 'il conto, voce per voce'], ['immobile-4', 'Gli ambienti', 'una vista per ogni stanza'], ['immobile-6', 'Com’è, come può diventare', 'vuota e arredata, stesso punto di vista'], ['immobile-7', 'Altri stili', 'la stessa casa per gusti diversi']])}<p class="tip" style="max-width:none">In <b>Dossier</b> apri “Scheda immobile”, compila i dati e premi “Crea la scheda”. Per una casa indipendente ci sono anche le viste da fuori. Lascia sempre visibile che gli arredi sono una simulazione.</p>`, 'fogli imm');

lesson('commerciale', 'Superficie, foto, energia', 'Tre cose che chi cerca casa guarda subito, e che nella scheda trovi già pronte da compilare.', steps([
  ['Superficie commerciale.', 'In “Superficie” ogni parte della casa ha i suoi metri e una percentuale. Correggi le percentuali secondo la tua zona, aggiungi cantina o box e premi “Usa questo valore nella scheda”.'],
  ['Foto vere.', 'In “Foto” ne carichi fino a 12. La prima può andare in copertina. Se indichi l’ambiente, compare accanto alla stessa stanza arredata.'],
  ['Prestazione energetica.', 'Classe e indici sono nella prima pagina dell’attestato (APE). Negli annunci vanno riportati.']
]), shot('imm-superficie', [], 'Il conto della superficie commerciale'), '<b>È un valore indicativo.</b> Non esiste una tabella unica: la superficie commerciale va verificata con un rilievo. Dalle foto vengono tolti i dati nascosti del telefono, compreso il luogo dello scatto.');

page('gruppo', 'L’archivio del gruppo', `<h2>L’archivio del gruppo</h2><p class="lead">Per uno studio o un negozio: i clienti di tutti i colleghi, in un posto solo.</p><div class="cols"><section><h3>Crearlo</h3><p>In <b>Progetti</b> premi “Archivio del gruppo”, scrivi il nome dello studio e ricevi un codice di 16 caratteri. Chi lo inserisce entra nel gruppo.</p></section><section><h3>Usarlo</h3><p>Metti nell’archivio il progetto aperto. Ognuno vede a che punto è, qual è il prossimo passo e chi lo segue. Se un collega ha salvato una versione più recente, vieni avvisato prima di sostituirla.</p></section><section><h3>Proteggerlo</h3><p>Il codice apre tutti i progetti, prezzi e sconti compresi: dallo solo a chi lavora con te. Se qualcuno lascia il gruppo, crea un archivio nuovo con un altro codice.</p></section></div><p class="tip">Funziona solo per chi può aprire la pagina con il proprio account Claude e ha il permesso di collaborare.</p>${shot('progetti', [], 'La pagina Progetti, con il pulsante Archivio del gruppo', [0.28, 0.1, 1, 0.5])}`, 'grp');

chapter('Strumenti utili');
page('perchi', 'Quattro modi di usarlo', `<h2>Quattro modi di usarlo</h2><p class="lead">Lo strumento è lo stesso. Cambia da dove parti e che cosa ti porti via.</p><div class="ways">${[
  ['amb-soggiorno-dentro', 'Stai arredando casa', ['Carica la planimetria e controlla i metri quadri.', 'Inserisci i mobili che vuoi tenere.', 'Scrivi il budget e confronta due proposte.', 'Stampa il dossier e portalo in negozio.'], 'Ti porti via: idee chiare e misure giuste.'],
  ['amb-camera-dentro', 'Sei un progettista', ['Importa il DXF, o la planimetria in PDF.', 'Prepara moodboard e due proposte da confrontare.', 'Raccogli il parere del cliente dalla presentazione 3D.', 'Crea le tavole in A3 o A2, con sezioni e prospetti, ed esporta in DXF o IFC.'], 'Ti porti via: una presentazione completa.'],
  ['amb-cucina-dentro', 'Lavori in un negozio di arredamento', ['Ricostruisci la stanza dalle misure del cliente.', 'Carica il listino in Excel o CSV e abbina i prodotti.', 'Prepara il preventivo, con le cucine divise in parti.', 'Dopo la firma segui ordini, fornitori e consegne.'], 'Ti porti via: un cliente che ha già visto il risultato.'],
  ['dentro-tramonto', 'Vendi o affitti case', ['Carica la planimetria dell’immobile.', 'Arreda tutta la casa con un clic.', 'Crea la scheda, con foto vere e il prima e dopo.', 'Scarica foto e video per l’annuncio.'], 'Ti porti via: un annuncio che si fa guardare.']
].map(([k, t, l, e]) => `<section>${pic(k, '')}<h3>${t}</h3><ol>${l.map(v => `<li>${v}</li>`).join('')}</ol><p><b>${e}</b></p></section>`).join('')}</div>`, 'uses');

const AIUTO = JSON.parse(require('child_process').execFileSync(process.execPath, ['--input-type=module', '-e', `import { GUIDE, PERCORSI } from ${JSON.stringify(pathToFileURL(path.join(APP, 'js/aiuto.js')).href)}; console.log(JSON.stringify({ GUIDE, PERCORSI }))`]).toString());

page('guidebrevi', 'Le guide brevi', `<div class="faq"><div class="tx"><h2>Le guide brevi</h2><p class="lead">Tre o quattro pagine ciascuna, da stampare o da mandare a un collega.</p><p>Nello strumento le trovi in Progetti, “Guide e percorsi”, oppure con il pulsante “Come si fa” in alto nelle pagine che chiedono più attenzione.</p></div><div class="cols c2"><section><h3>Per quello che fai</h3><ul class="plainl">${Object.values(AIUTO.PERCORSI).map(p => `<li><b>${p[0]}</b><br>${p[1]}</li>`).join('')}</ul></section><section><h3>Una funzione alla volta</h3><ul class="plainl">${Object.values(AIUTO.GUIDE).map(g => `<li><b>${g[0]}</b><br>${g[1]}</li>`).join('')}</ul></section></div></div>`);

const grid = (w, h) => { let g = ''; for (let x = 0; x <= w; x += 5) g += `<path d="M${x} 0V${h}" stroke-width="${x % 20 ? 0.1 : 0.25}"/>`; for (let y = 0; y <= h; y += 5) g += `<path d="M0 ${y}H${w}" stroke-width="${y % 20 ? 0.1 : 0.25}"/>`; return `<svg viewBox="-.2 -.2 ${w + 0.4} ${h + 0.4}" style="width:${w + 0.4}mm;height:${h + 0.4}mm" stroke="#8f9593" fill="none" role="img" aria-label="Foglio a quadretti">${g}</svg>`; };
page('misure', 'Scheda per prendere le misure', `<div class="tx"><h2>Prendi le misure</h2><p class="lead">Una pagina per stanza, da stampare e compilare.</p><ol class="plain"><li>Disegna la stanza sui quadretti.</li><li>Misura ogni parete a terra, da muro a muro.</li><li>Segna porte e finestre: distanza dall’angolo, larghezza, altezza.</li><li>Aggiungi termosifoni, pilastri, prese, scarichi.</li><li>Ripeti le due misure più lunghe: se non tornano, rimisura.</li></ol><div class="blank">${['Stanza', 'Altezza del soffitto', 'Finestre: altezza da terra', 'La finestra guarda verso', 'Mobili da tenere'].map(v => `<p>${v}</p>`).join('')}<p></p></div></div><div class="sheet">${grid(160, 140)}<p>Un quadretto vale 25 cm. Stampata in A4 al 100% la pagina è in scala 1:50.</p></div>`, 'measure');

page('lista', 'Prima di andare in negozio', `<h2>Prima di andare in negozio</h2><p class="lead">Spunta ciò che hai già fatto. Il resto è la tua lista per il fine settimana.</p><div class="cols chk">${[
  ['A casa', ['Ho rimisurato le pareti dove andranno i mobili grandi', 'Ho misurato porte, scale e ascensore: il divano deve passare', 'Ho segnato prese, scarichi e termosifoni', 'So quali mobili tengo, e le loro misure', 'Ho deciso quanto voglio spendere, stanza per stanza']],
  ['Nello strumento', ['Ho confrontato almeno due disposizioni per stanza', 'Ho camminato in ogni stanza con “Dentro”', 'Ho guardato i colori di giorno e di notte', 'Ho controllato i passaggi con Misure', 'Ho scaricato il dossier e salvato una copia su file']],
  ['In negozio', ['Porto il dossier, stampato o sul telefono', 'Confronto le misure vere con quelle del progetto', 'Chiedo un campione di tessuti, legni e piastrelle', 'Chiedo tempi di consegna, trasporto e montaggio', 'Prima di ordinare faccio verificare le misure sul posto']]
].map(([t, l]) => `<section><h3>${t}</h3><ul>${l.map(v => `<li>${v}</li>`).join('')}</ul></section>`).join('')}</div><div class="notes"><h3>Appunti</h3>${'<p></p>'.repeat(5)}</div>`, 'list');

page('dasapere', 'Domande frequenti', `<div class="faq"><h2>Domande frequenti</h2><dl>${[
  ['Devo installare qualcosa?', 'No. Si apre nel browser e puoi cominciare senza account. Per planimetria e dossier è più comodo un computer.'],
  ['Posso comprare gli arredi che vedo?', 'No. Quelli proposti sono modelli di esempio, senza marca e senza prezzo, con misure realistiche. Ti servono per capire ingombri, stile e colori prima di andare in negozio.'],
  ['Se abbino un prodotto vero, lo vedo in 3D?', 'Sì, se il marchio ha fornito il modello 3D nel suo catalogo: vedi forma e finiture vere. Con un semplice listino cambiano solo misure e prezzo, e la forma resta quella del modello di esempio.'],
  ['I colori sono fedeli?', 'Sono indicativi: dipendono dallo schermo e dalla luce. Prima di scegliere guarda un campione dal vero.'],
  ['Posso ordinare basandomi su queste misure?', 'Prima verificale sul posto. Il dossier è un documento di presentazione, non un progetto esecutivo.'],
  ['Le tavole tecniche bastano per iniziare i lavori?', 'No. Verifiche, impianti e computo sono indicativi: servono per ragionare e chiedere preventivi. Progetto, permessi e controlli spettano a un tecnico.'],
  ['Posso rifare una sola stanza?', 'Sì. All’inizio scegli “Solo una stanza”: indichi tipo e misure, e parti subito dalle proposte.']
].map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl></div>`);


page('problemi', 'Se qualcosa non torna', `<div class="faq"><h2>Se qualcosa non torna</h2><dl>${[
  ['La planimetria è stata letta male.', 'Controlla prima i metri quadri totali, poi correggi i muri. Se la foto è poco nitida, ricalca le stanze sopra il disegno originale.'],
  ['Il mio file DWG non si apre.', 'Salvalo come DXF, oppure esportalo in PDF, e caricalo di nuovo. Con il DXF le misure restano esatte.'],
  ['La foto fatta con il telefono non si apre.', 'Il formato HEIC non funziona in tutti i browser. Salvala come JPG e riprova.'],
  ['La foto realistica non parte.', 'Serve la scheda grafica: prova da un computer con Chrome, Edge o Safari aggiornati, e da dentro la stanza. La foto normale funziona comunque.'],
  ['Per una stanza non ci sono proposte.', 'Probabilmente è molto piccola o ha una forma particolare. Controlla le misure, prova un altro tipo di ambiente, oppure parti da “Stanza vuota”.'],
  ['Un mobile non va dove voglio.', 'In quel punto urta qualcosa o blocca una porta. Leggi il messaggio, poi prova una misura più piccola o ruotalo.'],
  ['Ho cambiato stile e una parete è rimasta uguale.', 'L’avevi scelta a mano, e resta. In fondo alla scheda Stile premi “Riporta tutto allo stile”.'],
  ['Non trovo più il mio progetto.', 'È nel browser e sul dispositivo dove l’hai creato, in Progetti. Altrove si apre con la copia su file o con il salvataggio online.']
].map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl></div>`);

page('fine', '', `<img src="${src('dentro-giorno')}" alt="Il soggiorno di giorno"><div>${logo(true)}<h2>Adesso tocca alla tua casa.</h2><p>Prendi la planimetria, o anche solo un metro e un foglio, e comincia dalla stanza che usi di più.</p></div>`, 'end');

const CH = [...new Set(idx.map(v => v[3]))];
pages.find(p => p.id === 'indice').html = `<img src="${src('veranda-dentro')}" alt="Una veranda ricostruita nello strumento"><div><h2>In questa guida</h2><nav class="chs">${CH.map(c => `<section><h3>${c}</h3>${idx.filter(v => v[3] === c).map(([id, t, n]) => `<a href="#${id}"><span>${t}</span><b>${n}</b></a>`).join('')}</section>`).join('')}</nav></div>`;
pages.find(p => p.id === 'inbreve').html = `<div class="brief"><div class="tx"><h2>In breve</h2><p class="lead">Ricostruisci casa tua in 3D e la arredi in misura, prima di comprare o spostare qualcosa.</p><h3>Che cosa ti serve</h3><p>Un browser aggiornato e, se ce l’hai, la planimetria di casa. Niente da installare, nessun account per cominciare.</p><h3>Se hai solo dieci minuti</h3><p>Apri la planimetria di esempio, premi “Vedi la casa in 3D”, poi “Arreda tutta la casa”. Entra in una stanza e tocca un mobile.</p></div><div class="tx"><h3>Come leggere questa guida</h3><p>Se è la prima volta, segui i capitoli nell’ordine. Se hai già cominciato, vai alla pagina che ti serve dall’indice nella pagina seguente: nel PDF le voci si toccano.</p><h3>Che cosa ottieni</h3><p>La tua casa in 3D, stanza per stanza, un dossier da stampare con piante in scala, arredi e misure, e foto da condividere.</p><h3>Che cosa non è</h3><p>Un negozio, né un progetto esecutivo. Gli arredi sono modelli di esempio, utili a capire ingombri e stile.</p></div></div><div class="three">${[['planimetria', 'La pianta'], ['casa-vuota', 'La casa vuota'], ['casa-pulita', 'La casa arredata']].map(([k, n]) => `<figure class="${k}"><div><img src="${src(k)}" alt="${n}"></div><figcaption>${n}</figcaption></figure>`).join('')}</div>`;


stampa('Guida allo strumento', 'guida-allo-strumento', `.gp{margin-top:3mm}.gp td{text-align:left;padding-left:5mm}.gp th{width:62mm}.gp td,.gp th{padding-top:1mm;padding-bottom:1mm;vertical-align:top;font-size:9.5pt;line-height:1.35}.g3 p{margin:0}.g3{margin-top:4mm;font-size:10pt}.cols.c2{grid-template-columns:1fr 1fr;margin-top:0}.c2 h3{margin-top:0}.plainl li{padding:1.7mm 0;border-bottom:.2mm solid #cbc8c0;font-size:10.5pt;line-height:1.35}`);
