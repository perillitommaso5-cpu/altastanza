// Il moodboard: un foglio per ambiente con immagine, materiali, colori, arredi e le foto di ispirazione di chi progetta.
import { studio, eyes } from './ritratti.js';
import { schedule, finishes, finish, palette, cap } from './relazione.js';
import { lch } from './colors.js';
import { area } from './geom.js';

const breath = () => new Promise(r => setTimeout(r, 0)), bare = t => t.replace(/ \([^)]*\)$/, ''), MAX = 4;
/** H = S, esc, project(), info(), keep(), say */
export function moodboards(H) {
  const { S, esc } = H, B = () => { const b = S.mood ||= {}; b.pics ||= []; b.words ||= {}; return b; }, live = () => H.project().rooms.filter(r => r.use !== 'balcone' && r.plan.items.length), chosen = L => { const on = L.filter(r => (B().on || [S.cur]).includes(r.id)); return on.length ? on : L.slice(0, 1); };
  return {
    id: 'moo', title: 'Moodboard', sub: 'Atmosfera, materiali, colori e arredi di un ambiente, in un foglio solo.', file: 'moodboard', cta: 'Crea il moodboard', more: '<button data-p="img">Scarica le immagini</button>',
    side() {
      const b = B(), L = live(), on = chosen(L); return `<h3>Ambienti</h3><div class="ochips" role="group" aria-label="Ambienti">${L.map(r => `<button data-p="room" data-v="${esc(r.id)}" aria-pressed="${on.includes(r)}">${esc(r.name)}</button>`).join('')}</div><p class="note">Un foglio per ogni ambiente scelto.</p>
        <h3>L’idea in due righe</h3>${on.map(r => `<label class="ptxt mword"><span>${esc(r.name)}</span><textarea data-i="${esc(r.id)}" rows="2" maxlength="220" placeholder="Luce calda, tessuti morbidi, legno scuro">${esc(b.words[r.id] || '')}</textarea></label>`).join('')}
        <h3>Le tue immagini</h3><p class="note">Fino a ${MAX}: un dettaglio, un tessuto, un luogo. Usa immagini tue o di cui hai i diritti.</p><div class="mpics">${b.pics.map((p, i) => `<figure><img src="${esc(p)}" alt="Immagine ${i + 1}"><button data-p="nopic" data-v="${i}">Togli</button></figure>`).join('')}</div>${b.pics.length < MAX ? '<div class="oact"><label class="file"><input type="file" id="mpic" accept="image/png,image/jpeg,image/webp"><span>Aggiungi un’immagine</span></label></div>' : ''}`;
    },
    async click(b, save, slug, sheets) {
      const { p, v } = b.dataset; if (p === 'room') { const L = live(), on = new Set(chosen(L).map(r => r.id)); if (!on.delete(v)) on.add(v); if (!on.size) return false; B().on = [...on]; } else if (p === 'nopic') B().pics.splice(+v, 1); else if (p === 'img') { const l = await sheets(2400); if (!l) { H.say('Crea prima il moodboard.'); return false; } if (l.length === 1) H.say(await save(`${slug}-moodboard.jpg`, new Blob([l[0]], { type: 'image/jpeg' }))); else { const { zipped } = await import('./dxf.js'); H.say(await save(`${slug}-moodboard.zip`, new Blob([zipped(l.map((x, i) => [`moodboard-${i + 1}.jpg`, x]))].flat(), { type: 'application/zip' }))); } return null; } else return false; H.keep(); return true;
    },
    input(e) { const k = e.dataset.i; if (!k) return; if (e.value.trim()) B().words[k] = e.value; else delete B().words[k]; H.keep(); },
    /** un'immagine scelta dal computer */
    async take(f) { const im = await createImageBitmap(f), k = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); B().pics.push(c.toDataURL('image/jpeg', 0.82)); H.keep(); },
    key: () => JSON.stringify([B(), H.info(), S.cur]),
    async make(stage, tell, alive) {
      const T = await import('./tavole.js'), K = await T.load(), D = H.project(), L = D.rooms.filter(r => chosen(live()).some(q => q.id === r.id)), P = new T.Sheet(K, 1), { W, H: HH, INK, DIM } = T, info = H.info(), X = studio(stage), b = B(); let m = null;
      try {
        for (const [n, q] of L.entries()) {
          tell(n / L.length, `Compongo ${bare(q.name).toLowerCase()}`); await breath(); if (!alive()) throw new Error('fermato'); m = X.room(q); const fov = area(q.room.poly) < 7 ? 64 : 54, E = eyes(m, 1.3, fov), rows = schedule(q, m, n + 1).filter(r => !['hung', 'tv', 'mat'].includes(r.kind)), F = [], seen = new Set();
          for (const s of [...finishes(q, m).filter(z => !/Soffitto|infissi/.test(z.what)).map(z => ({ part: z.what.replace(/ lato.*/, ''), spec: z.spec, text: z.text || finish(z.spec, true) })), ...rows.flatMap(r => r.mats.map(z => ({ part: r.name, spec: z.spec, text: z.text })))]) { const k = JSON.stringify(s.spec); if (!s.spec || seen.has(k) || F.length > 7) continue; seen.add(k); F.push(s); }
          P.page('Moodboard, ' + bare(q.name)); P.box(0, 0, W, HH, '#f2f1ed'); const pic = await X.inside(m, E[0], 1240, 960, { fov: fov + 6 }); P.image(pic, 0, 0, 155, 120); await breath();
          // titolo e idea
          P.text(bare(q.name), 14, 140, { f: 'T', s: 32 }); P.text(`${q.style.name}, palette ${q.style.palette}`, 14, 148, { s: 9.5, c: DIM }); const words = b.words[q.id] || q.style.text; P.text(words, 14, 158, { s: 10.5, w: 82, lh: 1.5, max: 4 });
          // colori
          palette(q.style, [q.use]).slice(0, 5).forEach((c, i) => { const x = 23 + i * 17; P.dot(x, 188, 6.6, c.hex, lch(c.hex)[0] > 0.9 ? '#d8d3c8' : null, 0.15); });
          // campioni dei materiali: accostati come su un tavolo, il primo piu' grande
          const at = [[108, 126, 46, 58], [157, 126, 30, 27], [157, 156, 30, 28], [190, 126, 24, 27], [190, 156, 24, 28]]; at.forEach(([x, y, w, h], i) => { const f = F[i]; if (!f) return; P.image(T.sample(f.spec, 480, Math.round(480 * h / w)), x, y, w, h); }); F.slice(0, 5).forEach((f, i) => P.text(`${cap(f.part)}: ${f.text}`, i < 3 ? 108 : 163, 189.5 + (i % 3) * 4.6, { s: 7, c: DIM, w: 53, max: 1 }));
          // arredi su fondo uguale al foglio, o le immagini di chi progetta
          const mine = b.pics, big = rows.filter(r => r.kind !== 'rug').sort((a, c) => c.w * c.d * (c.h || 0.4) - a.w * a.d * (a.h || 0.4)); const R = [[160, 6, 66, 50], [228, 6, 62, 47], [160, 62, 62, 47], [224, 60, 66, 50], [220, 124, 68, 51]], slots = R.length - Math.min(mine.length, 4); let k = 0;
          for (const r of big) { if (k >= slots) break; const [x, y, w, h] = R[k++]; P.image(X.piece(m, r.items[0], 760, Math.round(760 * h / w)), x, y, w, h); P.text(r.name, x + w / 2, y + h + 3.4, { s: 7.4, c: DIM, a: 'center' }); await breath(); }
          mine.slice(0, 4).forEach((src, i) => { const [x, y, w, h] = R[R.length - 1 - i], g = P.d.getImageProperties(src), z = Math.min(w / g.width, h / g.height), a = g.width * z, c = g.height * z; P.image(src, x + (w - a) / 2, y + (h - c) / 2, a, c); });
          P.text([info.studio || info.author, info.name, info.client].filter(Boolean).join(', '), W - 14, 200, { s: 8, a: 'right', c: INK }); X.free(m); m = null;
        }
        P.d.setProperties({ title: 'Moodboard', author: info.studio || info.author || '', creator: 'Altastanza' }); tell(1, 'Pronto'); return { blob: P.d.output('blob'), pages: P.n, titles: P.titles };
      } finally { if (m) X.free(m); X.close(); }
    }
  };
}
