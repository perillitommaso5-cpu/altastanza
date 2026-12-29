# Guida PDF per i clienti
- `guida-allo-strumento.pdf`: la guida pronta (66 pagine, A4 orizzontale).
- `marchio.json`: nome, file dei due loghi SVG (su chiaro e su scuro), indirizzo del sito (vuoto = non compare), edizione. Cambia qui, poi rigenera.
- `genera.cjs`: testi e impaginazione. `node genera.cjs ../prototipo-soggiorno` riscrive il PDF e segnala testi che escono dal foglio.
- `cattura.cjs`: rifà le schermate dallo strumento. `node cattura.cjs <copia del prototipo> [base stanza arredi piani luce stili ufficio carta cucina camera bagno soggiorno minori veranda editor persone sera proposte foto budget moodboard immobile tavole tetto miei parere clima porte materiali esterno villa]`. "base" va fatto prima degli altri almeno una volta. I fogli veri di moodboard, scheda immobile e tavole vanno in schermate/fogli. "carta" copia in JPEG stili e fogli del dossier. Pochi gruppi per volta, tre al massimo. Conviene lavorare su una copia del prototipo.
Il nome del marchio compare solo nella schermata del dossier ("Creato con"). Servono node e playwright (variabile PLAYWRIGHT per il percorso).

## Guida per i marchi (modelli 3D)

- `guida-marchi-modelli-3d.pdf`: come preparare, esportare e controllare un GLB. Si rigenera con `node genera-marchi.cjs <cartella del prototipo>`.
- `comune.cjs` contiene le parti condivise dalle due guide: stile, logo, schermate annotate e stampa.
- Schermate: `MODELLI=modelli-prova node cattura.cjs <cartella del prototipo> marchi` e, separatamente, `marchi2` e `marchi3`.
- `modelli-prova/`: varianti volutamente giuste e sbagliate della Poltrona Alba di esempio, più due file esportati da Blender 5.3.1 (in metri e in millimetri).
- I limiti citati (triangoli, peso, immagini, tolleranza delle misure) vengono da js/officina.js e js/marchi.js: se cambiano lì, vanno cambiati anche nella guida.

## Guide brevi (cartella brevi/)

- `funzione-*.pdf` (10) e `percorso-*.pdf` (7), tre pagine ciascuna (quattro per il preventivo, che ha nove passi). Si rigenerano con `node genera-brevi.cjs <cartella del prototipo>`; aggiungendo una o piu' chiavi (`planimetria`, `interni`...) si rifanno solo quelle.
- I testi sono letti da js/aiuto.js: non vanno riscritti qui. Se cambia il numero dei passi il programma si ferma e chiede un'immagine in piu' o in meno (FIG e VIA).
- Un'altra guida, sui modelli 3D, e' `guida-marchi-modelli-3d.pdf`.
- La guida generale legge da li' anche la pagina "Le guide brevi".
- Gruppo `clima` di cattura.cjs: termosifoni e climatizzatori. Le catture spengono "Luce realistica" (`arredo-luce-vera` = 0), per avere immagini uguali tra loro.
- Quando cambia qualcosa che si vede ovunque (per esempio la barra in alto) vanno rifatti tutti i gruppi, due o tre alla volta: circa 12 minuti.

- Gruppi `porte` (pannello di una porta e spessore dei muri) e `materiali` (usa modelli-prova/cementina.jpg, disegnata da noi). Il gruppo `tavole` salva anche scala, sezioni, impianti e computo.
- I fogli delle tavole sono numerati: se cambiano i prospetti cambiano i numeri. Controllare `tavole-N` e `clima-tav-N` in genera.cjs e genera-brevi.cjs guardando schermate/fogli.
- Le guide brevi reggono da 4 a 7 passi; con 4 guide collegate il promemoria riporta solo le prime due note di ognuna.
- Casa indipendente e giardino: gruppo `esterno` (villetta, pannelli, fogli del dossier) e gruppo `villa` (viste belle con piscina, domanda "Che casa è?").
- Gruppi `budget` e `immobile` di cattura.cjs: vanno lanciati con `LANGUAGE=it LANG=it_IT.UTF-8`, cosi' le date sono gg/mm. `budget` salva `fogli/conferma.pdf` e `fogli/lista-fornitore.pdf`: si convertono con `pdftoppm -r 120 -jpeg -jpegopt quality=88 conferma.pdf conferma` (lo stesso per `lista-fornitore`). `immobile` salva sette fogli: 3 = superficie commerciale, 6 = com'e' e come puo' diventare, 7 = altri stili. Fornitori, prezzi e "foto vere" delle schermate sono di prova.
