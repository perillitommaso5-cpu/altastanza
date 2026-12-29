// "Come si fa": guide brevi per le funzioni che chiedono piu' attenzione e un percorso per ogni mestiere. Qui ci sono i testi e il
// pannello che li mostra. Per aprirlo basta un pulsante con data-aiuto: il nome di una guida, "chi:" piu' il nome di un percorso, o "tutto".

/** [titolo, sotto quale pulsante si trova, passi [titolo, testo, immagine, descrizione], cose da sapere] */
export const GUIDE = {
  planimetria: ['Dalla planimetria catastale al 3D', 'Pagina iniziale, “Inizia”', [
    ['Carica il foglio migliore che hai', 'Un PDF scaricato dal catasto va benissimo. Se hai solo la carta, scansiona o fotografa il foglio dritto, tutto intero e senza ombre.'],
    ['Controlla i metri quadri', 'Se “Superficie totale” non torna, scrivi il numero giusto: tutta la pianta si adatta in proporzione. La visura conta anche i muri: per confrontarla scegli “Con i muri” e accetta piccole differenze.', 'planimetria-1', 'Il riquadro della superficie totale, con la scelta tra calpestabili e con i muri'],
    ['Misura una parete vera', 'Prendi il metro, misura il lato lungo di una stanza e confrontalo con quello sul disegno. Se la prima misura torna, di solito tornano tutte.'],
    ['Correggi stanza per stanza', 'Tocca una stanza e scegli che ambiente è. Con “Dividi in due” e “Unisci a…” sistemi i muri in più o in meno.', 'planimetria-2', 'Il pannello di una stanza con i tipi di ambiente e i comandi per dividere e unire'],
    ['Sistema porte, finestre e spessori', 'Porte e finestre scorrono lungo il muro: tirane i bordi per allargarle. Toccando una porta scegli altezza, verso di apertura e tipo: a battente, scorrevole o a scomparsa. Ogni muro ha il suo spessore, e quello dei muri esterni si scrive una volta sola.'],
    ['Passa al 3D', 'Premi “Vedi la casa in 3D”. Una porta mancante o una finestra fuori posto lì si nota subito, e puoi sempre tornare alla pianta.'],
  ], ['Da un DXF le misure arrivano esatte, muri e porte compresi.', 'Pilastri, verande e muri aggiunti dopo il deposito in catasto non si leggono dal disegno: inseriscili a mano.', 'Un file DWG va salvato prima come DXF, oppure esportato in PDF.', 'La planimetria catastale non è un rilievo: prima di ordinare mobili su misura, misura.']],

  clima: ['Termosifoni e climatizzatori', 'Nella stanza: Stanza, poi “Clima”', [
    ['Metti i termosifoni', 'Con “Metti i termosifoni vicino alle finestre” ci pensa lo strumento: sotto la finestra quando il davanzale lo permette, altrimenti accanto. Per sceglierne uno in particolare tocca il tipo: a piastra, a colonne, a tubi verticali, a lastra o scaldasalviette.'],
    ['Aggiungi l’aria condizionata', 'A parete, a pavimento, a soffitto o canalizzata con la bocchetta. L’unità esterna si mette dal balcone.'],
    ['Spostali dove sono davvero', 'Trascinali lungo la parete come un mobile. Toccandoli cambi modello, colore e misure.'],
    ['Riguarda le proposte', 'Le disposizioni si rifanno da sole e lasciano libero lo spazio davanti: niente divani contro il termosifone, niente armadi sotto il climatizzatore.'],
    ['Controlla le tavole', 'Li ritrovi in pianta, nel dossier e nella tavola degli impianti, con il conto nel computo.'],
  ], ['I watt e i BTU indicati sono una regola pratica: la potenza vera la calcola un termotecnico.', 'Se una modifica dei muri toglie il posto a un apparecchio, resta da parte e rientra appena si libera la parete.', 'Il riscaldamento a pavimento non si vede in 3D, ma entra nel dossier e nel computo.']],

  tavole: ['Tavole tecniche', 'Dossier, scheda “Tavole tecniche”', [
    ['Fissa lo stato di fatto, per primo', 'Quando la pianta è identica alla casa di oggi, premi “Fissa la pianta di ora”. È il passo che si dimentica più spesso, e senza non c’è confronto.', 'tavole-1', 'Il pannello delle tavole con lo stato di fatto già fissato'],
    ['Modifica la planimetria', 'Sposta, togli e aggiungi muri e porte. Da qui in poi ogni differenza conta come progetto: in giallo ciò che si demolisce, in rosso ciò che si costruisce.', 'tavole-2', 'Una tavola delle demolizioni, con un muro da togliere in giallo'],
    ['Leggi le verifiche', 'Superfici minime, altezze, luce naturale, porte e passaggi, stanza per stanza. Scrivi quante persone abitano la casa per controllare anche quello. Se una voce non passa, torna alla pianta e prova un’altra soluzione.'],
    ['Sistema impianti e computo', 'In “Impianti” trascina prese, luci, acqua e attacchi del clima al loro posto, e correggi l’altezza da terra del punto scelto. In “Computo” le quantità ci sono già, i prezzi li scrivi tu: con “Aggiungi una voce” entra tutto quello che manca, dal trasporto alle ore di lavoro.'],
    ['Decidi foglio e scala', 'A3 o A2, con la scala automatica oppure fissa. Se la casa non ci sta, la tavola usa la scala più grande possibile e la scrive in basso.'],
    ['Scegli sezioni e prospetti', 'Con due cursori decidi dove passa il taglio della casa. Per i prospetti tocca le stanze che ti servono: esce ogni parete con i mobili, le quote e l’altezza dei punti.'],
    ['Crea le tavole', 'Accendi solo i fogli che ti servono, poi scarica il PDF.'],
  ], ['Verifiche, impianti e quantità sono indicativi. Muri portanti, permessi e regolamento del Comune spettano a un tecnico incaricato.', 'Per continuare in CAD o in BIM, dalla scheda “Dossier PDF” scarichi la pianta in DXF e il modello in IFC.']],

  esterno: ['Casa indipendente e giardino', 'Vista di tutta la casa, “Vista da fuori”', [
    ['Parti dalla casa', 'All’inizio di un progetto scegli “Villetta” o “Villa” e adattala. Se hai già caricato o disegnato la tua pianta, apri “Vista da fuori” e indica se la casa è indipendente, bifamiliare o a schiera.'],
    ['Dalle il suo aspetto', 'In “Casa” trovi sei stili pronti. Tetto, facciata, infissi, persiane, porta e ringhiere si cambiano uno per uno: basta anche toccare la facciata o il tetto.'],
    ['Misura il terreno', 'In “Terreno” scrivi quanto dista la casa da ogni confine. Se la forma è irregolare passa a “Dall’alto” e trascina gli angoli. Qui scegli anche recinzione, cancelli, nord e ora del sole.'],
    ['Scegli un giardino e cambialo', 'I cinque giardini pronti si adattano al terreno. Poi tocca un pezzo per spostarlo, girarlo o cambiargli misura e colore, e con “Aggiungi” metti piscina, pergola, alberi, arredi e luci.'],
    ['Passeggiaci dentro', 'Con “A piedi” guardi la casa ad altezza d’occhio. Prova anche tramonto e notte: le lampade del giardino si accendono.'],
    ['Consegna', 'Nel dossier la voce “Casa da fuori e giardino” aggiunge le viste e la planimetria del terreno in scala, con distanze e superfici.'],
  ], ['Muri, finestre e piani vengono dalla planimetria: cambiali lì e la casa da fuori si aggiorna.', 'Distanze dai confini, permessi e regole del Comune li verifica un tecnico.', 'Il terreno è in piano: pendenze e muri di sostegno non ci sono.']],

  materiali: ['Materiali tuoi', 'In “Arredi”, tocca una superficie: “I tuoi materiali”', [
    ['Fai una foto dritta', 'Un solo pezzo di piastrella, o un tratto di tessuto ben steso, con luce uniforme e senza riflessi.'],
    ['Caricala', 'Tocca un pavimento, una parete o un mobile, poi “Aggiungi un materiale”. Con “Taglia i bordi della foto” togli quello che avanza intorno.'],
    ['Scrivi le misure vere', 'Larghezza e altezza del pezzo, fuga e posa. L’anteprima mostra un tratto già posato: se il disegno sembra troppo grande, la misura è sbagliata.'],
    ['Aggiungi codice e fornitore', 'Li ritrovi nel dossier, accanto alla superficie su cui l’hai usato.'],
  ], ['Il colore dipende dalla foto: per una scelta definitiva guarda sempre il campione vero.', 'Il materiale resta nel progetto e si può usare in tutte le stanze.']],

  preventivo: ['Listini e preventivo', 'Dossier, scheda “Preventivo”', [
    ['Prepara il listino', 'Un file Excel o CSV con una riga per prodotto. Servono almeno nome e prezzo; codice, marca, finitura e misure aiutano a trovare il pezzo giusto. Se parti da zero usa “Modello vuoto”.', 'preventivo-1', 'I pulsanti per caricare un listino, scaricare il modello vuoto e aprire i cataloghi 3D'],
    ['Controlla le colonne', 'Le riconosce lo strumento, ma guarda bene tre cose: qual è la colonna del prezzo, se è con o senza IVA, e se le misure sono in millimetri o in centimetri.'],
    ['Abbina i prodotti', 'Su ogni arredo premi “Abbina un prodotto” e scegli dall’elenco. Se il pezzo non è a listino, scrivi il prezzo a mano.', 'preventivo-2', 'Le righe del preventivo con prezzo, sconto e quanto resta del budget'],
    ['Dividi cucine e armadi', 'Apri la riga e premi “Dividi in parti con il loro prezzo”: basi, pensili, piano, elettrodomestici, ante. Le quantità vengono dal disegno e si correggono; il prezzo della riga è la loro somma.'],
    ['Sistema sconti, IVA e voci in più', 'Trasporto, montaggio e altri servizi si aggiungono in “Altre voci”.'],
    ['Consegna', '“Scarica il preventivo” per il PDF con le tue condizioni, “Per Excel” per lavorarci ancora.'],
    ['Quando il cliente accetta, passa all’ordine', 'In “Ordine e acquisti” conferma l’ordine, scrivi acconto, saldo e consegna, e scarica la conferma da far firmare. Se poi il totale cambia, te lo dice.'],
    ['Segui gli acquisti', 'Per ogni pezzo scrivi fornitore e data di arrivo e segna “Ordinato” o “Consegnato”. I ritardi si vedono subito.', 'preventivo-3', 'La pagina dell’ordine con i pezzi da ordinare, ordinati e consegnati, il fornitore e la data di arrivo'],
    ['Manda le liste ai fornitori', 'Un PDF per ognuno, con articoli, misure, finiture e quantità. Prezzi e nome del cliente non ci sono.'],
  ], ['Costi e margine sono solo per te: li accendi in “Ordine e acquisti” e si nascondono quando esci. Il cliente non li vede mai.', 'In alto leggi quanti prezzi mancano: finché ce ne sono, il totale non è completo.', 'Se cambi la misura di un mobile già abbinato, compare un avviso: ricontrolla prodotto e prezzo.', 'Lo strumento non propone mai prezzi suoi.']],

  foto: ['Foto realistiche', 'Dossier, scheda “Foto e video”', [
    ['Prepara la stanza', 'Togli i pezzi che non servono, scegli la luce e accendi le lampade. Una stanza ordinata rende più di qualsiasi effetto.'],
    ['Scegli stanza e formato', 'Una stanza alla volta, non “Tutta la casa”: la foto realistica si fa solo da dentro.', 'foto-1', 'La scelta dell’ambiente e del formato della foto'],
    ['Cura l’inquadratura', 'Parti da uno dei punti di vista pronti, poi spostati con le frecce. Rende bene un angolo della stanza, con una finestra di lato e non di fronte.'],
    ['Premi “Foto realistica”', 'L’immagine nasce sgranata e migliora a vista d’occhio. Lascia aperta la pagina. Quando ti soddisfa premi “Va bene così”, senza aspettare la fine.', 'foto-2', 'I pulsanti Scarica tutte, Foto realistica e Scarica la foto'],
  ], ['Serve un computer con una buona scheda grafica e qualche minuto. Se non parte, usa “Scarica la foto”: è pronta subito e funziona ovunque.', 'Per un annuncio lascia accesa “Simulazione d’arredo”.']],

  presentazione: ['Presentazione al cliente', 'Dossier, scheda “Presentazione 3D”', [
    ['Scegli che cosa mostrare', 'Spegni gli ambienti non ancora pronti e scrivi nome del progetto e del cliente. Se hai più proposte, decidi quali far vedere.'],
    ['Decidi: link o file', 'Il link si apre anche dal telefono, ma il cliente deve avere un account Claude e poter aprire questa pagina. Se non è così scarica il file: si apre con un doppio clic su un computer.'],
    ['Manda anche il codice', 'Il link da solo non basta. Usa “Copia il codice” e mandalo con un altro mezzo, per esempio a voce.', 'presentazione-1', 'Il codice, la versione e i pulsanti per copiare, aggiornare e disattivare il link'],
    ['Dopo ogni modifica, aggiorna', 'Il cliente vede la versione che gli hai mandato, non quella a cui stai lavorando. Premi “Aggiorna con le ultime modifiche” quando vuoi che la veda.'],
    ['Leggi la risposta', 'Il cliente preme “Il tuo parere”, scrive le note e sceglie un esito. Dal link la trovi nella stessa scheda; dal file te la manda con “Copia il testo”.', 'presentazione-2', 'I tre esiti: Approvo, Approvo con modifiche, Vorrei altro'],
  ], ['L’approvazione serve per capirsi, non è una firma: per un ordine o un incarico ci vuole un documento.', 'I prezzi compaiono solo se li accendi tu nel Preventivo.']],

  archivio: ['Archivio del gruppo', 'Progetti, “Archivio del gruppo”', [
    ['Uno solo crea l’archivio', 'Scrivi il nome dello studio o del negozio e premi “Crea l’archivio”. Gli altri non ne creano uno nuovo: entrano con il codice.'],
    ['Passa il codice ai colleghi', 'Sono 16 caratteri. Mandalo in privato, e solo a chi lavora con te.', 'archivio-1', 'Il codice del gruppo e il pulsante per copiarlo'],
    ['Metti dentro i progetti', 'Con il progetto aperto premi “Metti nell’archivio”. Quando lo cambi, “Aggiorna nell’archivio”: le modifiche non partono da sole.'],
    ['Segna a che punto è', 'Per ogni cliente scegli lo stato e scrivi il prossimo passo. Così chiunque risponda al telefono sa che cosa dire.', 'archivio-2', 'Lo stato di un progetto e il campo per il prossimo passo'],
    ['Lavorate uno alla volta', 'Prima di riprendere un progetto aprilo dall’archivio, per avere l’ultima versione. Se un collega ha salvato dopo di te, vieni avvisato prima di sostituire il suo lavoro.'],
  ], ['Il codice apre tutti i progetti, prezzi e sconti compresi.', 'Se qualcuno lascia il gruppo, crea un archivio nuovo con un altro codice.', 'Ogni collega deve poter aprire questa pagina con il proprio account Claude e avere il permesso di collaborare.']],

  immobile: ['Scheda per gli annunci', 'Dossier, scheda “Scheda immobile”', [
    ['Parti dalla casa com’è', 'Carica la planimetria e controlla i metri: finiscono nella scheda. Poi arreda almeno soggiorno, cucina e camera.'],
    ['Compila i dati', 'Zona, prezzo, piano e spese. Classe e indici energetici sono nella prima pagina dell’attestato (APE): negli annunci vanno riportati.', 'immobile-1', 'I campi della prestazione energetica: classe, indici, codice e validità'],
    ['Calcola la superficie commerciale', 'In “Superficie” trovi ogni parte della casa con i suoi metri e la percentuale con cui conta. Correggi le percentuali secondo la tua zona, aggiungi cantina o box e premi “Usa questo valore nella scheda”.', 'immobile-3', 'Il conto della superficie commerciale con misure e percentuali'],
    ['Aggiungi le foto vere', 'In “Foto” ne carichi fino a 12. La prima va in copertina. Se indichi l’ambiente, la foto compare accanto alla stessa stanza arredata.'],
    ['Controlla il testo', 'È una prima versione scritta con i dati che hai dato. Correggila: aggiungi quello che solo chi ha visto la casa può dire.'],
    ['Crea la scheda', 'Il PDF mette vicine la stanza com’è e quella arredata. Per una casa indipendente aggiunge le viste da fuori.', 'immobile-2', 'Un foglio della scheda con le stanze vuote e arredate a confronto'],
    ['Prepara foto e video', 'Dalla scheda “Foto e video”: orizzontali per i portali, verticali per i social. Tra i video c’è “Prima e dopo”.'],
  ], ['Lascia sempre visibile “Simulazione d’arredo”: chi cerca casa deve capire che i mobili non sono compresi.', 'La superficie commerciale è indicativa: non esiste una tabella unica, quindi va verificata con un rilievo.', 'Le foto perdono i dati nascosti del telefono, compreso il luogo dello scatto, prima di essere conservate.']],

  modelli: ['Preparare i modelli 3D di un prodotto', '“Area brand”, dalla pagina iniziale o da Progetti', [
    ['Esporta in GLB', 'Dal programma 3D, in metri e a grandezza reale, con la base a terra. Meglio restare sotto i 250.000 triangoli.'],
    ['Tieni separati i materiali', 'Struttura, tessuto e piedi con un materiale ciascuno e un nome chiaro. Se è tutto un materiale solo, qui il colore cambia sull’intero pezzo.'],
    ['Chiama il file come il codice', 'Per esempio il codice del listino, seguito da .glb. Con il listino già caricato ogni modello trova da solo nome, prezzo e misure.'],
    ['Carica e controlla', 'Guarda se il fronte è dalla parte giusta, altrimenti “Gira di 90°”. Se il pezzo è sdraiato premi “Raddrizza”. Se le misure sono assurde cambia “Unità del file”.', 'modelli-1', 'Un tavolino nel controllo, con il segno del fronte e i pulsanti per girarlo'],
    ['Aggiungi le finiture', 'Quelle già nel file compaiono da sole. Le altre le crei scegliendo la parte e il colore, con codice e prezzo propri.', 'modelli-2', 'L’elenco delle finiture di un prodotto'],
    ['Provalo e consegna', '“Prova nella stanza” lo mette tra gli altri arredi. Quando il catalogo è pronto premi “Scarica il catalogo” e manda il file a negozi e progettisti.', 'modelli-3', 'Il pulsante Scarica il catalogo'],
  ], ['Il file può pesare fino a 300 MB. Le immagini molto grandi vengono ridotte qui, la forma non cambia.', 'Chi arreda può scegliere solo le finiture che hai previsto: forma e misure restano le tue.', 'I modelli restano in questo browser: scarica il catalogo anche come copia di sicurezza.']],
};

/** [titolo, premessa, passi [titolo, testo, guida collegata], consiglio] */
export const PERCORSI = {
  interni: ['Interior designer', 'Dal primo incontro all’approvazione, con due idee da confrontare.', [
    ['Metti in pianta la casa', 'Carica la planimetria e controlla le misure prima di parlare di stile.', 'planimetria'],
    ['Costruisci la prima proposta', 'Scegli disposizione, stile e palette, poi sostituisci i pezzi che vuoi diversi.'],
    ['Porta i tuoi materiali', 'La foto di una piastrella o di un tessuto si posa in 3D con le misure vere.', 'materiali'],
    ['Creane una seconda', 'In Dossier, scheda “Proposte”: parte dalla prima e la cambi senza rifare niente. Due idee chiare funzionano meglio di cinque.'],
    ['Prepara il moodboard', 'Materiali, colori e atmosfera in un foglio, anche con immagini tue.'],
    ['Falla vedere al cliente', 'Entra nelle stanze, dice quale preferisce e lascia le note.', 'presentazione'],
    ['Chiudi con dossier e prezzi', 'Il dossier per il progetto, il preventivo per i prodotti.', 'preventivo'],
  ]],
  architetti: ['Architetti', 'Per capire in fretta se un taglio regge l’arredo, e continuare nel proprio CAD.', [
    ['Porta dentro la pianta', 'Il DXF è la strada più precisa. Funzionano anche PDF e scansioni.', 'planimetria'],
    ['Completa i volumi', 'Spessori dei muri, porte, pilastri, muri obliqui, altezze, soffitti inclinati, lucernari, più piani con le scale.'],
    ['Guardala da fuori', 'Se la casa è indipendente scegli facciate e tetto e disegna il terreno.', 'esterno'],
    ['Fissa lo stato di fatto', 'Prima di toccare i muri, altrimenti il confronto si perde.', 'tavole'],
    ['Prova il taglio con i mobili', 'Le disposizioni lasciano liberi passaggi, porte e finestre: se una stanza non si arreda, lo vedi qui.'],
    ['Crea le tavole', 'Piante quotate, sezioni e prospetti di ogni parete, in A3 o A2.', 'tavole'],
    ['Esporta', 'Dalla scheda “Dossier PDF”: pianta in DXF per il CAD, modello in IFC per il BIM.'],
  ]],
  geometri: ['Geometri', 'Dallo stato di fatto alle quantità, partendo dalla planimetria che c’è già.', [
    ['Leggi la planimetria catastale', 'Poi correggila con le misure del sopralluogo.', 'planimetria'],
    ['Fissa e modifica', 'Stato di fatto, demolizioni e costruzioni si ricavano dalla differenza.', 'tavole'],
    ['Controlla le verifiche', 'Superfici, altezze e luce naturale secondo il D.M. 5 luglio 1975. Il regolamento del Comune può chiedere altro.'],
    ['Completa impianti e computo', 'Sposta i punti sulla pianta, scrivi i tuoi prezzi e aggiungi le voci che mancano.'],
    ['Fai vedere il risultato', 'Una vista in 3D aiuta il cliente a capire una pianta che non sa leggere.', 'presentazione'],
  ]],
  negozio: ['Consulenti d’arredo in negozio', 'Per lavorare con il cliente seduto accanto e non perdere il filo dopo.', [
    ['Prima di aprire: i prodotti', 'Carica i listini del negozio e i cataloghi con i modelli 3D ricevuti dai marchi. Si fa una volta sola.', 'preventivo'],
    ['Con il cliente: la stanza', 'Senza planimetria scegli “Solo una stanza”: bastano due misure per cominciare.'],
    ['Inserisci i pezzi veri', 'In “Aggiungi”, sotto “Prodotti dei marchi”, trovi quelli del catalogo con le loro finiture.'],
    ['Chiudi con il preventivo', 'Cucine e armadi divisi in parti, sconti, trasporto e montaggio compresi, da consegnare subito in PDF.', 'preventivo'],
    ['Dalla firma alla consegna', 'Conferma d’ordine con acconto e saldo, liste per i fornitori, che cosa è arrivato e che cosa no. Costi e margine li vedi solo tu.', 'preventivo'],
    ['Passa la mano ai colleghi', 'Nell’archivio tutti vedono a che punto è ogni cliente.', 'archivio'],
  ]],
  agenti: ['Agenti immobiliari', 'Per raccontare una casa vuota o da ristrutturare, con chiarezza.', [
    ['Carica la planimetria', 'Quella che hai già nel fascicolo dell’immobile.', 'planimetria'],
    ['Arreda in pochi minuti', 'Una proposta per ogni stanza, in uno stile neutro che piaccia a molti.'],
    ['Crea la scheda', 'Dati, foto vere, superficie commerciale, testo dell’annuncio, stanze vuote e arredate.', 'immobile'],
    ['Scarica foto e video', 'Orizzontali per i portali, verticali per i social.', 'foto'],
    ['Manda la visita in 3D', 'Prima dell’appuntamento, a chi è davvero interessato.', 'presentazione'],
  ]],
  marchi: ['Marchi e produttori', 'Per far provare i propri prodotti in case vere, così come sono.', [
    ['Comincia da pochi pezzi', 'Cinque prodotti ben fatti dicono più di un catalogo intero caricato in fretta.'],
    ['Prepara i file 3D', 'Nell’area brand trovi le regole da copiare e mandare al reparto tecnico.', 'modelli'],
    ['Carica prima il listino', 'Così ogni modello trova da solo nome, codice e prezzo.'],
    ['Controlla nella stanza', 'Accanto ad altri arredi una misura sbagliata si nota subito. Prova ogni finitura.'],
    ['Consegna il catalogo', 'Un file solo per negozi e progettisti. Quando cambi qualcosa, mandane uno nuovo.'],
  ]],
  casa: ['Chi arreda casa', 'Per scegliere con calma e scoprire gli errori prima di comprare.', [
    ['Ricostruisci la tua casa', 'Dalla planimetria, oppure disegnando una stanza con due misure.', 'planimetria'],
    ['Inserisci i mobili che tieni', 'In “Aggiungi” trovi “I tuoi mobili”: scrivi le misure e, se vuoi, prendi i colori da una foto.'],
    ['Prova più disposizioni', 'Entra nella stanza, cammina, guardala anche di sera.'],
    ['Se hai un giardino, progettalo', 'Da “Vista da fuori” provi terrazza, piante, pergola o piscina.', 'esterno'],
    ['Tieni d’occhio la spesa', 'Scrivi il budget e i prezzi man mano che scegli: vedi quanto resta. In “Acquisti” segni che cosa hai ordinato e quando arriva.', 'preventivo'],
    ['Porta il dossier in negozio', 'Piante, misure e colori in un PDF: chi ti consiglia parte da lì.'],
  ]],
};

const X = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>', BACK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', FWD = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>', Q = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M9.8 9.7a2.3 2.3 0 1 1 3.4 2c-.8.5-1.2.9-1.2 1.8M12 16.3v.1"/></svg>';
/** il pulsante da mettere accanto al titolo di una pagina */
export const how = k => `<button class="ohow" data-aiuto="${k}" aria-label="Come si fa: ${GUIDE[k][0]}" title="Come si fa">${Q}<span>Come si fa</span></button>`;

/** guide che non hanno ancora il loro PDF */
const NOPDF = [];
const go = (k, t, s = '') => `<li><button data-aiuto="${k}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${FWD}</button></li>`;
const PAGES = {
  tutto: () => ['Guide e percorsi', '', `<h3>In base a quello che fai</h3><ul class="alist">${Object.entries(PERCORSI).map(([k, p]) => go('chi:' + k, p[0], p[1])).join('')}</ul><h3>Una funzione alla volta</h3><ul class="alist">${Object.entries(GUIDE).map(([k, g]) => go(k, g[0])).join('')}</ul>`],
  chi: k => { const [t, s, l] = PERCORSI[k]; return [t, s, `<ol class="asteps">${l.map(([a, b, g]) => `<li><h3>${a}</h3><p>${b}</p>${g ? `<button class="alink" data-aiuto="${g}">Come si fa: ${GUIDE[g][0].replace(/^./, c => c.toLowerCase())}${FWD}</button>` : ''}</li>`).join('')}</ol>`]; },
  una: k => { const [t, at, l, w] = GUIDE[k]; return [t, 'Si trova in: ' + at + '.', `<ol class="asteps">${l.map(([a, b, i, alt]) => `<li><h3>${a}</h3><p>${b}</p>${i ? `<img src="img/aiuto/${i}.webp" alt="${alt}" loading="lazy">` : ''}</li>`).join('')}</ol><section class="aknow"><h3>Da sapere</h3><ul>${w.map(x => `<li>${x}</li>`).join('')}</ul></section>`]; },
};

/** un pannello a lato: si chiude con Esc, con il pulsante o toccando fuori, e restituisce il fuoco a chi l'ha aperto */
export function panel(id, title) {
  const d = document.createElement('dialog'); let from = null; d.id = id; d.className = 'apan'; d.setAttribute('aria-labelledby', title); document.body.append(d);
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-chiudi]')) d.close(); }); d.addEventListener('keydown', e => e.stopPropagation()); d.addEventListener('close', () => { if (from && from.isConnected) from.focus({ preventScroll: true }); from = null; });
  d.apri = by => { from = by; d.showModal(); d.querySelector('h2')?.focus({ preventScroll: true }); }; return d;
}
export const frame = (id, t, body, back) => `<div class="abox"><header>${back ? `<button class="round" data-indietro aria-label="Indietro">${BACK}</button>` : ''}<h2 id="${id}" tabindex="-1">${t}</h2><button class="round" data-chiudi aria-label="Chiudi">${X}</button></header><div class="abody">${body}</div></div>`;

let D = null, trail = [], file = null;
/** chi sa salvare un file: lo dice app.js, perche' nel visualizzatore un collegamento non basta */
export const salva = f => { file = f; };
const pdf = k => k === 'modelli' ? 'guida-marchi-modelli-3d' : 'brevi/' + (k.startsWith('chi:') ? 'percorso-' + k.slice(4) : 'funzione-' + k);
async function scarica(b) {
  const say = t => { const e = D.querySelector('.psay'); if (e) e.textContent = t; }, n = pdf(b.dataset.pdf); b.disabled = true; say('Preparo il PDF.');
  try { const r = await fetch(new URL(`../guida/${n}.pdf`, import.meta.url)); if (!r.ok) throw new Error(r.status); say(await file(`altastanza-${n.split('/').pop()}.pdf`, new Blob([await r.arrayBuffer()], { type: 'application/pdf' }))); } catch (e) { console.error(e); say('Il PDF non si è caricato. Riprova tra poco.'); }
  b.disabled = false;
}
function box() {
  D = panel('aiuto', 'atitle'); D.addEventListener('click', e => { const p = e.target.closest('[data-pdf]'); if (p) return scarica(p); if (e.target.closest('[data-indietro]')) { trail.pop(); draw(trail[trail.length - 1]); } });
}
function draw(k) {
  const [t, s, h] = k === 'tutto' ? PAGES.tutto() : k.startsWith('chi:') ? PAGES.chi(k.slice(4)) : PAGES.una(k);
  D.innerHTML = frame('atitle', t, `${s ? `<p class="alead">${s}</p>` : ''}${h}${k === 'tutto' ? '' : `<div class="oact">${file && !NOPDF.includes(k) ? `<button data-pdf="${k}">Scarica in PDF</button>` : ''}<button data-aiuto="tutto">Tutte le guide</button></div><p class="psay" role="status"></p>`}`, trail.length > 1);
  D.querySelector('h2').focus({ preventScroll: true });
}
export function help(k, by = null) {
  if (!(k === 'tutto' || (k.startsWith('chi:') ? PERCORSI[k.slice(4)] : GUIDE[k]))) return; if (!D) box();
  if (!D.open) { trail = [k]; D.apri(by); } else if (k === 'tutto') trail = [k]; else trail.push(k); draw(k);
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-aiuto]'); if (b) { e.stopPropagation(); help(b.dataset.aiuto, b); } }, true);
  // le pagine sotto si chiudono con Esc: finche' c'e' una guida aperta il tasto riguarda solo lei
  addEventListener('keydown', e => { const d = e.key === 'Escape' && document.querySelector('dialog.apan[open]'); if (d) { e.stopImmediatePropagation(); e.preventDefault(); d.close(); } }, true);
}
