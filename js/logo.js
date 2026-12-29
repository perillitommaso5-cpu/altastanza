/* Marchio "La A in pianta": la lettera con dentro la porta come si disegna nelle planimetrie.
   Disegnato su una griglia 64 x 64. Colori: inchiostro #12191b, avorio #f8f4ec, laterizio #b8432a su chiaro, #e8734f su scuro. */
const LEGS = 'M27 4H37.5L60 60H48.5ZM27 4 30.3 8 7.5 60H3.5Z', ARC = 'M17.9 31.6A31 31 0 0 1 36.5 60';

/** Segno per la pagina: la lettera prende il colore del testo, l'arco quello d'accento. */
export const MARK = `<svg class="mark" viewBox="0 0 64 64" aria-hidden="true"><path class="arc" d="${ARC}"/><path d="${LEGS}"/></svg>`;

/** Icona del browser: fondo scuro e arco piu' spesso, per restare leggibile a 16 px. */
export const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#12191b"/><g transform="translate(6.5 6) scale(.8)"><path d="${ARC}" fill="none" stroke="#e8734f" stroke-width="6"/><path d="${LEGS}" fill="#f8f4ec"/></g></svg>`;

/** Lo stesso segno in un PDF jsPDF: x, y = angolo in alto a sinistra, h = altezza, nell'unita' del documento. */
export function pdfMark(d, x, y, h, ink = '#12191b', accent = '#b8432a') {
  const k = h / 56, X = v => x + (v - 3.5) * k, Y = v => y + (v - 4) * k, poly = p => d.lines(p.slice(1).map((q, i) => [(q[0] - p[i][0]) * k, (q[1] - p[i][1]) * k]), X(p[0][0]), Y(p[0][1]), [1, 1], 'F', true);
  d.saveGraphicsState(); d.setDrawColor(accent); d.setLineWidth(3.6 * k); d.setLineCap('butt');
  // arco di centro (5.5, 60) e raggio 31, da 66.4 a 0 gradi, come curva di Bezier
  const a = Math.acos(12.4 / 31), t = 4 / 3 * Math.tan(a / 4) * 31, c = Math.cos(a), s = Math.sin(a), P = [5.5 + 31 * c, 60 - 31 * s], Q = [36.5, 60], A = [P[0] + t * s, P[1] + t * c], B = [Q[0], Q[1] - t];
  d.lines([[(A[0] - P[0]) * k, (A[1] - P[1]) * k, (B[0] - P[0]) * k, (B[1] - P[1]) * k, (Q[0] - P[0]) * k, (Q[1] - P[1]) * k]], X(P[0]), Y(P[1]), [1, 1], 'S', false);
  d.setFillColor(ink); poly([[27, 4], [37.5, 4], [60, 60], [48.5, 60]]); poly([[27, 4], [30.3, 8], [7.5, 60], [3.5, 60]]); d.restoreGraphicsState();
  return 56.5 * k;
}
