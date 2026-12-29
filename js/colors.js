// Colori: conversioni percettive, abbinamenti e consigli per stanza.
// I consigli orientano e non vietano mai: ognuno spiega il perche' e, quando si puo', propone un ritocco pronto.
const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, gam = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
/** '#rrggbb' in chiarezza 0-1, intensita' 0-0.3 circa, tinta in gradi */
export function lch(h) {
  const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s; return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
export function hex(L, C, H) {
  const at = c => { const a = c * Math.cos(H * Math.PI / 180), b = c * Math.sin(H * Math.PI / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; };
  let c = at(C); while (C > 0.002 && c.some(v => v < -0.001 || v > 1.001)) { C *= 0.94; c = at(C); } return '#' + c.map(v => Math.round(gam(Math.max(0, Math.min(1, v))) * 255).toString(16).padStart(2, '0')).join('');
}
export const mix = (a, b, t) => '#' + [1, 3, 5].map(i => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * t).toString(16).padStart(2, '0'); }).join('');
const near = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vivid = ([L, C]) => C > 0.135 && L > 0.38, black = ([L, C]) => L < 0.32 && C < 0.045, dark = ([L]) => L < 0.47, warmH = h => h > 340 || h < 105;
const isRed = ([L, C, h]) => C > 0.13 && (h < 38 || h > 350) && L > 0.32, isOrange = ([, C, h]) => C > 0.13 && h >= 38 && h < 78, isYellow = ([, C, h]) => C > 0.125 && h >= 78 && h < 118, isPink = ([L, C, h]) => C > 0.15 && h > 318 && h <= 350 && L > 0.4;
export function hue(c) { const [L, C, h] = lch(c); if (C < 0.022) return L > 0.93 ? 'bianco' : L < 0.3 ? 'nero' : 'grigio'; if (L > 0.88 && C < 0.05) return 'crema'; if (C < 0.075 && h > 20 && h < 105) return L > 0.68 ? 'beige' : L > 0.42 ? 'tortora' : 'marrone'; return h < 14 || h > 340 ? (L > 0.68 ? 'rosa' : 'bordeaux') : h < 38 ? (L > 0.7 ? 'rosa' : 'rosso') : h < 62 ? (L < 0.55 ? 'mattone' : 'arancio') : h < 78 ? 'ocra' : h < 118 ? 'giallo' : h < 172 ? 'verde' : h < 215 ? 'ottanio' : h < 278 ? 'blu' : 'viola'; }
/** stessa tinta, meno accesa: il rosso diventa mattone, l'arancio terracotta */
export const mute = c => { const [L, C, h] = lch(c); return hex(clamp(L, 0.42, 0.72), Math.min(C * 0.5, 0.085), h); };
export const lighten = (c, L = 0.9) => { const [, C, h] = lch(c); return hex(L, Math.min(C, 0.035), h); };

/** accenti abbinati al colore protagonista, dal piu' tranquillo al piu' deciso */
export function matches(main) {
  const [L, C, h0] = lch(main), h = C < 0.03 ? 55 : h0, c = clamp(C, 0.06, 0.11), l = L > 0.62 ? 0.5 : 0.7;
  return [['Tono su tono', hex(L > 0.6 ? L - 0.24 : L + 0.24, clamp(C, 0.035, 0.09), h)], ['Vicino', hex(l, c, h + 38)], ['Vicino', hex(l, c, h - 38)], ['A contrasto', hex(l, c, h + 180)], ['Contrasto morbido', hex(l, c, h + 150)], ['Neutro caldo', L > 0.6 ? '#8a6a4e' : '#d8c5a8']];
}

/** punti di partenza pensati per la stanza */
export const IDEAS = {
  soggiorno: [['Sabbia e terracotta', '#ebe3d6', '#e2d6c3', '#a8583c', '#8a5f3f'], ['Verde bosco', '#e9e6da', '#4f6550', '#c08a4a', '#7a5437'], ['Blu notte e ottone', '#e6e4df', '#2c4057', '#c79a4b', '#5a3d2a'], ['Grigio caldo', '#e8e4de', '#8d867d', '#3f5a66', '#a57c53'], ['Ruggine e petrolio', '#ece2d4', '#1f5560', '#b8623a', '#6e4b34'], ['Crema e oliva', '#f0eade', '#ddd2bd', '#6d6f4a', '#a57c53']],
  cucina: [['Salvia e rovere', '#f1eee5', '#94a48c', '#b87a4b', '#c49a6c'], ['Panna e rame', '#f4efe5', '#ebe2d0', '#a9603c', '#a57c53'], ['Blu polvere', '#f2f0ea', '#6f8ca0', '#d0a052', '#c9a277'], ['Verde inglese', '#efeade', '#3f5a48', '#c9a255', '#7f5836'], ['Tortora', '#f0ebe3', '#b7a68f', '#4d5b57', '#8a5f3f'], ['Burro e legno', '#faf3e0', '#e9d9a8', '#5f7566', '#b98a5a']],
  camera: [['Azzurro quieto', '#e6ebec', '#a9bcc6', '#6d5a4a', '#b58d63'], ['Salvia', '#e9ebe1', '#a3b098', '#8a6a4e', '#b58d63'], ['Blu profondo', '#e4e2dc', '#3b5068', '#c9ad86', '#7a5437'], ['Cipria e tortora', '#f0e7e1', '#d3b3a6', '#75665a', '#a57c53'], ['Lino e nocciola', '#efe8dc', '#dccfb9', '#8f6b4d', '#8a5f3f'], ['Lavanda grigia', '#ebe8ec', '#a9a2b5', '#5d6470', '#a98562']],
  bagno: [['Acqua', '#eef1ef', '#a9c3c3', '#8b6f55', '#b98a5a'], ['Pietra calda', '#efe9df', '#cbbba4', '#4f5c55', '#8a5f3f'], ['Verde eucalipto', '#eff0ea', '#8ea596', '#c2a06a', '#a57c53'], ['Blu mare', '#f1f1ed', '#44687e', '#d8c5a8', '#c49a6c'], ['Rosa argilla', '#f3ebe5', '#d0a796', '#6b7a6d', '#a57c53'], ['Bianco e grafite', '#f3f1ec', '#dcd8d0', '#3b3f41', '#a57c53']]
};
/** campioni: prima quelli piu' adatti alla stanza, poi gli altri */
const WALLS = ['#f6f2ea', '#efe8dc', '#e6dfd4', '#d8cbb8', '#e6ebec', '#c4d2d6', '#e9ebe1', '#c1cab6', '#f0e7e1', '#e3cfc7', '#ebe8ec', '#c9b8a4', '#e8d9a8', '#8fa3ad', '#7f9080', '#b7745a', '#3b5068', '#2f4a3c', '#6d2a33', '#2b2a2a'];
const MAINS = ['#f1ebe0', '#ddd2bd', '#b7a68f', '#8d867d', '#a3b098', '#5f7a62', '#2f5a43', '#a9bcc6', '#4d7488', '#2c4057', '#1f5560', '#d3b3a6', '#b8695f', '#a8583c', '#7a4a36', '#6d2230', '#c79a4b', '#a9a2b5', '#c8372d', '#26272a'];
const WOODS = ['#e0c6a0', '#cfa577', '#b98a5a', '#a57c53', '#8a5f3f', '#7a4a2e', '#5c2f1a', '#38291f', '#8f8478', '#ece6da'];
export function swatches(slot, type, main) {
  if (slot === 'wood') return [WOODS, []]; if (slot === 'accent') return [matches(main).map(m => m[1]), MAINS.filter((_, i) => i % 2 || i > 11)];
  const all = slot === 'wall' ? WALLS : MAINS, ok = all.filter(c => suits(slot, type, c)); return [ok.slice(0, 12), [...ok.slice(12), ...all.filter(c => !ok.includes(c))]];
}
function suits(slot, type, c) {
  const q = lch(c), [L, C, h] = q; if (vivid(q)) return false; if (slot === 'wall') return L > (type === 'bagno' || type === 'cucina' ? 0.84 : 0.76) && !(type === 'bagno' && C > 0.045 && h > 78 && h < 118);
  if (type === 'camera') return !black(q) && !(C > 0.1 && warmH(h)); if (type === 'cucina') return !(L < 0.36) && !(C > 0.1 && h < 38); if (type === 'bagno') return L > 0.42 && !(C > 0.09 && warmH(h)); return !black(q);
}

const ROOM = { soggiorno: 'in soggiorno', cucina: 'in cucina', camera: 'in camera', bagno: 'in bagno' };
/**
 * c: { wall, main, accent, wood, back } in esadecimale. info: { area, glass } in m².
 * Restituisce { level: 0-2, care: [{ text, fix, label }], good: [testo] }
 */
export function advise(type, c, info = {}) {
  const W = lch(c.wall), M = lch(c.main), A = lch(c.accent), O = lch(c.wood), K = lch(c.back || c.wall), care = [], good = [], add = (text, fix, label) => care.push({ text, fix, label });
  const reds = [['wall', W], ['back', K], ['main', M], ['accent', A]].filter(([, q]) => isRed(q)).map(q => q[0]), blacks = [['wall', W], ['back', K], ['main', M], ['accent', A]].filter(([, q]) => black(q)).map(q => q[0]), big = reds.find(k => k !== 'accent') || blacks.find(k => k !== 'accent');
  let redDone = false;
  if (reds.length && blacks.length && big) { redDone = true; const f = {}; for (const k of reds) f[k] = k === 'accent' ? mute(c[k]) : type === 'camera' ? '#d9c3b0' : mute(c[k]); for (const k of blacks) if (k !== 'accent') f[k] = k === 'wall' || k === 'back' ? '#e6dfd4' : '#6b5a4c'; if (f.back) f.tone = 1; if (reds.every(k => f[k] && k !== 'accent')) f.accent = '#8f4a3c'; add(type === 'camera' ? 'Rosso acceso e nero insieme si vedono di rado in una camera: è un contrasto da palcoscenico e rende difficile rilassarsi. Il rosso funziona meglio scuro, tipo mattone o bordeaux, e il nero solo nei dettagli.' : `Rosso acceso e nero insieme sono il contrasto più forte che ci sia: ${ROOM[type]} stanca presto. Tieni uno dei due per i dettagli.`, f, 'Rendila più riposante'); }
  const wallHot = isRed(W) || isOrange(W) || isPink(W) || isYellow(W), mainHot = isRed(M) || isOrange(M) || isPink(M) || isYellow(M);
  const loud = q => q[1] > 0.16; if (type === 'camera' && !redDone && (wallHot || mainHot || loud(W) || loud(M))) { const k = wallHot || loud(W) && !mainHot ? 'wall' : 'main', n = hue(c[k]); add(`Il ${n} acceso è stimolante: su ${k === 'wall' ? 'tutte le pareti' : 'letto e armadio'} non aiuta a rilassarsi. La stessa tinta più spenta resta riconoscibile e riposa di più.`, { [k]: k === 'wall' ? lighten(c.wall, 0.86) : mute(c.main) }, `Usa un ${n} più morbido`); }
  if (type === 'bagno' && vivid(W) && !redDone) add(`Pareti di un ${hue(c.wall)} così intenso si riflettono sul viso davanti allo specchio e falsano l’incarnato.`, { wall: lighten(c.wall, 0.9) }, 'Schiarisci le pareti');
  else if (vivid(W) && !wallHot && !redDone && !(type === 'camera' && loud(W)) || vivid(W) && type !== 'camera' && type !== 'bagno' && !redDone) add(`Su tutte le pareti un ${hue(c.wall)} acceso pesa molto. Di solito il colore forte occupa circa il 10% della stanza: meglio usarlo per i dettagli.`, { wall: lighten(c.wall, 0.9), accent: c.wall }, 'Spostalo sui dettagli');
  if (type === 'cucina' && vivid(M) && !redDone) add(`Le ante sono la superficie più grande della cucina: un ${hue(c.main)} acceso rischia di stancare. Più spento dura meglio negli anni.`, { main: mute(c.main) }, 'Smorza le ante');
  if (type === 'soggiorno' && vivid(M) && vivid(A) && !redDone) add('Arredi e accento sono entrambi accesi e si rubano la scena. Lascia che uno solo sia forte.', { main: mute(c.main) }, 'Calma gli arredi');
  if ((M[1] > 0.09 && A[1] > 0.09) && ((isRed(M) && A[2] > 118 && A[2] < 172) || (isRed(A) && M[2] > 118 && M[2] < 172)) && vivid(isRed(M) ? A : M)) add('Rosso e verde accesi insieme fanno subito Natale.', { [isRed(A) ? 'accent' : 'main']: mute(isRed(A) ? c.accent : c.main) }, 'Rendi il rosso mattone');
  const glass = info.area ? info.glass / info.area : 0.2; if (dark(W) && !redDone) { const poor = glass < 0.125, tiny = info.area && info.area < 11; if (poor || tiny) add(`Pareti scure in una stanza ${tiny ? 'piccola' : 'con poca finestra'} la fanno sembrare più chiusa. Puoi tenere il colore solo sulla parete di fondo.`, { wall: lighten(c.wall, 0.9), tone: 2, back: c.wall }, 'Scura solo la parete di fondo'); else if (type === 'camera' && black(W)) add('Il nero su tutte le pareti della camera può risultare cupo. Un blu notte o un verde bosco avvolgono senza spegnere.', { wall: '#34465a' }, 'Prova il blu notte'); }
  if (type === 'bagno' && dark(W) && dark(M) && care.length < 2) add('Con pareti e mobili scuri calcare e gocce si vedono subito, e il bagno sembra più piccolo.', { wall: lighten(c.wall, 0.92) }, 'Schiarisci le pareti');
  if (type === 'cucina' && M[0] < 0.36 && W[0] < 0.7) add('Ante scure e pareti scure insieme tolgono luce al piano di lavoro.', { wall: '#f1ece2' }, 'Pareti chiare');
  const Ls = [W[0], M[0], A[0], O[0], ...(c.extra || []).map(q => lch(q)[0])], span = Math.max(...Ls) - Math.min(...Ls); if (span < 0.24 && !care.length) add(W[0] > 0.6 ? 'Tutti i colori hanno quasi la stessa chiarezza e la stanza può sembrare piatta. Serve almeno un tono scuro.' : 'Tutti i toni sono scuri: serve un punto di luce.', W[0] > 0.6 ? { accent: hex(Math.min(0.4, Math.max(...Ls) - 0.3), clamp(A[1], 0.03, 0.09), A[2]) } : { wall: lighten(c.wall, 0.9) }, W[0] > 0.6 ? 'Scurisci l’accento' : 'Schiarisci le pareti');
  const gap = Math.abs(M[0] - A[0]) + Math.hypot(M[1] * Math.cos(M[2] * Math.PI / 180) - A[1] * Math.cos(A[2] * Math.PI / 180), M[1] * Math.sin(M[2] * Math.PI / 180) - A[1] * Math.sin(A[2] * Math.PI / 180)) * 1.6; if (gap < 0.12 && !care.length) add('Arredi e accento hanno quasi lo stesso colore: i dettagli non si notano.', { accent: matches(c.main)[3][1] }, 'Aggiungi contrasto');
  const cold = q => q[1] < 0.02 || !warmH(q[2]); if ([W, M, A].every(cold) && (O[0] < 0.45 || O[1] < 0.045) && type !== 'bagno' && care.length < 2) add('I colori sono tutti freddi. Un legno color miele riscalda senza cambiare idea.', { wood: '#b98a5a' }, 'Scalda il legno');
  // cosa funziona
  if (!care.length || care.length < 2) {
    if (W[0] > 0.8 && !vivid(W)) good.push({ camera: warmH(W[2]) || W[1] < 0.02 ? 'Pareti chiare e calme: la base giusta per dormire.' : `Il ${hue(c.wall)} tenue è fra i colori più amati per la camera.`, bagno: 'Le pareti chiare riflettono la luce e allargano il bagno.', cucina: 'Pareti chiare: il piano di lavoro resta luminoso.', soggiorno: 'Pareti chiare: lasciano parlare arredi e quadri.' }[type]);
    if (type === 'camera' && M[1] > 0.02 && !warmH(M[2]) && !black(M)) good.push(`Il ${hue(c.main)} è una tinta riposante, adatta alla zona notte.`); else if (type === 'cucina' && M[1] < 0.1 && M[0] > 0.4 && M[2] > 100 && M[2] < 180) good.push('Il verde smorzato in cucina sta bene con legno e pietra.'); else if (type === 'soggiorno' && warmH(M[2]) && M[1] > 0.015 && !vivid(M)) good.push('I toni caldi rendono il soggiorno accogliente.'); else if (type === 'bagno' && M[1] > 0.02 && !warmH(M[2])) good.push(`Il ${hue(c.main)} richiama l’acqua e rinfresca.`);
    if (span > 0.38) good.push('C’è un tono chiaro, uno medio e uno scuro: la stanza ha profondità.'); if (near(M[2], A[2]) > 130 && M[1] > 0.03 && A[1] > 0.03 && !vivid(A)) good.push('Arredi e accento hanno tinte opposte e si valorizzano a vicenda.');
  }
  return { level: Math.min(2, care.length), care: care.slice(0, 2), good: good.slice(0, care.length ? 1 : 2) };
}
