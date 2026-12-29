// Un passo indietro, sempre: lo stesso percorso per il pulsante Indietro della pagina, per Esc e per il tasto Indietro del browser o del telefono.
// `path()` dice che cosa e' aperto adesso, dal piu' vicino al piu' lontano: [[parole del pulsante, che cosa fare], ...]
export function backward(path, shown) {
  // ogni passo in avanti lascia una voce nella cronologia; `deep` = quante ne abbiamo ancora sotto i piedi
  let deep = history.state && history.state.passi || 0, off = false, t = 0;
  const go = () => { const p = path()[0]; if (!p) return false; p[1](); soon(); return true; };
  function look() {
    const p = path(); shown(p[0] ? p[0][0] : ''); if (off) return;
    try { while (deep < p.length) history.pushState({ passi: ++deep }, ''); } catch (e) { off = true; /* cronologia non disponibile: restano i pulsanti */ }
  }
  /** le schermate cambiano subito dopo il gesto, alcune dopo una dissolvenza */
  function soon() { clearTimeout(t); setTimeout(look, 0); t = setTimeout(look, 450); }
  for (const e of ['click', 'keyup', 'change']) addEventListener(e, soon, true);
  addEventListener('popstate', e => {
    const to = e.state && e.state.passi || 0, back = to < deep, was = deep; deep = to; if (!back || go()) return;
    if (to > 0 && was - to === 1) history.go(-to); // voci rimaste da schermate chiuse con la X: si saltano tutte insieme
  });
  return { go, look: soon };
}
/** la freccia da mettere in testa alle schermate */
export const ARROW = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
