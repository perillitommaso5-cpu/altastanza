# Altastanza

**Arredare una casa in 3D, nel browser: dalla planimetria al dossier per il cliente.**

![La home con una casa di esempio in 3D](docs/home.jpg)

> **In short (EN):** a browser-based 3D home planner. Upload a floor plan, get editable rooms, furnish them in 44 styles and export a PDF dossier. Plain JavaScript and three.js, no build step. Personal project, written with Claude (Anthropic).

## Che cosa fa

- **Legge una planimetria** (PDF, foto o scansione): trova muri, porte, finestre e stanze, che poi si correggono a mano.
- **Propone disposizioni di arredo** che tengono conto di porte, finestre e passaggi, in 44 stili con le loro palette.
- **Mostra la casa in 3D**: si gira intorno alla stanza, ci si cammina dentro, si spostano e si personalizzano mobili, pareti e luci.
- **Prepara i documenti**: dossier PDF, tavole con le misure, elenco degli arredi, esportazione DXF e IFC.
- **Va oltre l'appartamento**: più piani, scale, case indipendenti e giardino.

![Un soggiorno arredato, visto in 3D](docs/stanza.jpg)

| Pianta con le misure | Elenco degli arredi |
|---|---|
| ![Pianta](img/dossier-pianta.webp) | ![Elenco degli arredi](img/dossier-abaco.webp) |

## Com'è nato

È un progetto personale, nato per hobby e per imparare. L'ho ideato e costruito io, Tommaso Perilli, con l'aiuto di **Claude**, l'assistente di Anthropic, che ha scritto il codice.

## Scelte tecniche

- **JavaScript senza framework né compilazione**: moduli ES nativi, circa 90 file in `js/`. Le librerie sono incluse in `lib/`.
- **Tutto nel browser**: anche la lettura della planimetria avviene sul dispositivo, in un Web Worker, senza inviare il file a un server.
- **Mobili generati dal codice**, quindi con misure e colori modificabili, e disposizioni calcolate da un motore separato dal 3D (`js/layout.js`).
- **Luce realistica a vista ferma**: quando ci si ferma, fino a 96 passaggi vengono mediati per ottenere ombre e rimbalzi più naturali (`js/luce.js`).
- **Dati in ingresso controllati**: progetti da file o da link passano da un'unica pulizia (`js/progetti.js`).

| Dove | Che cosa |
|---|---|
| `js/scan.js` | lettura della planimetria |
| `js/layout.js`, `js/rooms.js` | disposizione degli arredi |
| `js/scene.js`, `js/furniture.js` | scena 3D e mobili |
| `js/tavole.js`, `js/dxf.js`, `js/ifc.js` | PDF ed esportazioni tecniche |
| `guida/` | guide in PDF |
| `strumenti/` | script che generano guide e cuscini 3D |

## Provarlo sul proprio computer

Serve un piccolo server locale, perché i moduli non si aprono con un doppio clic:

```bash
python3 -m http.server 8000
```

Poi apri `http://localhost:8000`.

## Limiti

- È un prototipo: gli arredi sono di esempio e non sono in vendita.
- Salvataggio online, link per il cliente e archivio del gruppo funzionano solo nella versione ospitata su claude.ai. Altrove i progetti restano nel browser e si possono salvare su file.
- È stato provato con schermi simulati, non su telefoni reali.

## Diritti

Il codice è pubblico per essere letto, ma non ha una licenza d'uso. Librerie, font e materiali di terzi mantengono le proprie licenze: vedi [TERZE-PARTI.md](TERZE-PARTI.md).
