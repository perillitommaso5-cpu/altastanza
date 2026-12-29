// Cosa entra nel dossier: le voci che si possono accendere e spegnere, le composizioni gia' pronte e la stima dei fogli.
export const VOCI = [
  ['Apertura', [
    ['cover', 'Copertina', 'titolo, cliente, logo e dati'],
    ['intro', 'Il progetto', 'testo di presentazione', [['notes', 'Note per il cliente'], ['index', 'Indice con le superfici']]],
    ['style', 'Stile e materiali', 'palette e campioni', [['hex', 'Codici dei colori']]],
    ['general', 'Pianta generale', 'tutta la casa, quotata'],
    ['fuori', 'Casa da fuori e giardino', 'viste e planimetria del terreno', [['fviste', 'Viste dell’esterno'], ['fsera', 'Di sera'], ['fterra', 'Planimetria del terreno']]]
  ]],
  ['Per ogni ambiente', [
    ['room', 'Scheda dell’ambiente', 'immagine grande', [['words', 'Descrizione'], ['facts', 'Misure principali']]],
    ['views', 'Prospettive', 'scegli quali', [['top', 'Dall’alto'], ['opp', 'Dall’alto, lato opposto'], ['inn', 'Dall’interno'], ['third', 'Altro punto interno'], ['eve', 'Di sera'], ['sun', 'Al tramonto']]],
    ['plans', 'Pianta arredata', 'in scala', [['dim', 'Quote'], ['codes', 'Codici e legenda'], ['spots', 'Punti luce']]],
    ['table', 'Abaco degli arredi', 'ogni pezzo con le sue misure', [['pics', 'Immagini dei pezzi'], ['mats', 'Materiali e finiture']]],
    ['fin', 'Finiture e luce', 'pavimento, pareti, lampade']
  ]],
  ['Riepiloghi', [
    ['areas', 'Superfici', 'metri quadri, pareti nette, volumi'],
    ['doors', 'Porte e finestre', 'codici, misure e posizione'],
    ['total', 'Abaco generale', 'tutti gli arredi della casa']
  ]]
];
const SHEETS = VOCI.flatMap(g => g[1]), ALL = SHEETS.flatMap(([k, , , sub]) => [k, ...(sub || []).map(v => v[0])]);
const full = (...no) => Object.fromEntries(ALL.map(k => [k, no.includes(k) ? 0 : 1]));
export const PRONTI = [
  ['tutto', 'Completo', full()],
  ['cliente', 'Per il cliente', full('dim', 'codes', 'spots', 'hex', 'table', 'pics', 'mats', 'fin', 'areas', 'doors', 'total')],
  ['tecnico', 'Tecnico', full('style', 'room', 'words', 'facts', 'views', 'top', 'opp', 'inn', 'third', 'eve', 'sun', 'pics', 'total', 'fviste', 'fsera')],
  ['negozio', 'Per il negozio', full('index', 'general', 'fuori', 'fviste', 'fsera', 'fterra', 'room', 'words', 'facts', 'views', 'top', 'opp', 'inn', 'third', 'eve', 'sun', 'dim', 'spots', 'areas', 'doors')]
];
const kids = k => (SHEETS.find(v => v[0] === k)[3] || []).map(v => v[0]);
/** opzioni sempre complete, anche dai progetti salvati quando le voci erano solo quattro */
export function norm(o) {
  o.size = o.size === 'a3' ? 'a3' : 'a4'; if (!o.on) { o.on = full(); const drop = (f, ...k) => { if (f in o && !o[f]) for (const q of k) o.on[q] = 0; delete o[f]; }; drop('views', 'views'); drop('plans', 'plans', 'general'); drop('table', 'table', 'fin', 'total'); drop('areas', 'areas', 'doors'); }
  for (const k of ALL) if (!(k in o.on)) o.on[k] = 1; return o;
}
/** accende o spegne; una voce riaccesa senza nessun dettaglio li riprende tutti, tranne quelli che ne fanno a meno */
export function flip(on, k) { on[k] = on[k] ? 0 : 1; if (on[k] && kids(k).length && !kids(k).some(q => on[q])) for (const q of kids(k)) on[q] = 1; if (!kids('views').some(q => on[q])) on.views = 0; }
/** quale composizione pronta corrisponde; i dettagli di una voce spenta non contano */
export function which(on) { const key = o => SHEETS.map(([k]) => o[k] ? k + kids(k).filter(q => o[q]) : '').join() + (o.hex ? 1 : 0); const a = key(on), p = PRONTI.find(q => key(q[2]) === a); return p ? p[0] : ''; }
export const nothing = (on, home, fuori) => !SHEETS.some(([k]) => on[k] && (home || k !== 'general') && (fuori || k !== 'fuori'));
/** fogli previsti; `rooms`: per ognuno superficie e numero di arredi */
export function guess(on, rooms, home, fuori) {
  let n = (on.cover ? 1 : 0) + (on.intro ? 1 : 0) + (on.style ? 1 : 0) + (on.general && home ? 1 : 0) + (on.fuori && fuori ? (on.fviste ? 2 : on.fsera ? 1 : 0) + (on.fterra ? 1 : 0) : 0) + (on.areas || on.doors ? Math.max(1, Math.ceil((on.areas * rooms.length + on.doors * rooms.length * 2.2) / 24)) : 0) + (on.total && (rooms.length > 1 || !on.table) ? Math.ceil(rooms.reduce((a, r) => a + r.n, 0) / 34) : 0);
  for (const r of rooms) { const v = kids('views').filter(k => on[k] && (r.m2 > 12 || k !== 'third' && k !== 'sun')).length; n += (on.room ? 1 : 0) + (on.views ? Math.ceil(v / 4) : 0) + (on.plans ? 1 : 0) + (on.table ? Math.max(1, Math.ceil((r.n * (on.pics ? 14.5 : 10) + (on.fin ? 55 : 0)) / 165)) : on.fin ? 1 : 0); }
  return n;
}
