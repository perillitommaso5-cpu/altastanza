// Riconoscimento della pianta fuori dal thread della pagina, cosi' l'animazione resta fluida.
import { scan, tilt } from './scan.js';
import { catasto } from './catasto.js';
onmessage = e => { const { job, img, hints } = e.data; try { postMessage(job === 'tilt' ? { out: tilt(img.gray, img.w, img.h) } : { out: (job === 'catasto' ? catasto : scan)(img, hints, p => postMessage({ say: p })) }); } catch (x) { postMessage({ err: String(x && x.message || x) }); } };
