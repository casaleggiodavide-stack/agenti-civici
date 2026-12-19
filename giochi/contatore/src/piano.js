// Il piano del Polpo: una giornata giocata bene, per dire alla fine «quanto avresti speso con le scelte migliori».
// Prova tutti gli orari possibili di ogni richiesta, una alla volta e più volte, e tiene quelli che costano meno senza
// far scattare il contatore. È una buona soluzione, non la dimostrazione che non ne esista una migliore.
import { CONTATORE, FRIGO } from './dati.js';
import { GIORNO, potenza, prezzo, rigioca } from './regole.js';

/** Gli orari scelti: un minuto di accensione per ogni richiesta. */
export function orari(p, { margine = 0 } = {}) {
  const casa = new Float64Array(GIORNO).fill(FRIGO.kw);
  for (const e of p.eventi) for (let k = e.m; k < e.m + e.minuti; k++) casa[k] += e.kw;
  const n = p.richieste.length, inizio = new Array(n).fill(null);
  const metti = (i, segno) => { const r = p.richieste[i]; for (let k = 0; k < r.minuti; k++) casa[inizio[i] + k] += segno * potenza(r.app, k); };
  // prima le richieste con meno margine
  const ordine = p.richieste.map((r, i) => i).sort((a, b) => (p.richieste[a].entro - p.richieste[a].da - p.richieste[a].minuti) - (p.richieste[b].entro - p.richieste[b].da - p.richieste[b].minuti));
  const scegli = (i) => {
    const r = p.richieste[i];
    let meglio = null, minimo = Infinity;
    for (let t = r.da; t + r.minuti <= r.entro - margine; t += 5) {
      // lo stesso apparecchio serve una richiesta alla volta, in ordine di scadenza
      const urta = p.richieste.some((q, k) => k !== i && q.app === r.app && inizio[k] !== null
        && (q.entro < r.entro ? t < inizio[k] + q.minuti : t + r.minuti > inizio[k]));
      if (urta) continue;
      let costo = t * 1e-7;
      for (let k = 0; k < r.minuti; k++) {
        const x = t + k, w = potenza(r.app, k), prima = Math.max(0, casa[x] - (p.sole ? p.sole[x] : 0)), dopo = Math.max(0, casa[x] + w - (p.sole ? p.sole[x] : 0));
        costo += ((dopo - prima) / 60) * prezzo(x);
        if (dopo > CONTATORE.disponibile) costo += 0.002;        // meglio non stare sul filo a lungo
        if (dopo > CONTATORE.tolleranza - 0.15) costo += 10;     // qui il contatore scatta
      }
      if (costo < minimo) { minimo = costo; meglio = t; }
    }
    return meglio;
  };
  for (let giro = 0; giro < 5; giro++) {
    for (const i of ordine) {
      const prima = inizio[i];
      if (prima !== null) { metti(i, -1); inizio[i] = null; }
      inizio[i] = scegli(i) ?? prima;
      if (inizio[i] !== null) metti(i, 1);
    }
  }
  return inizio;
}

/** Le mosse del piano (accensioni e sprechi spenti subito, o dopo `ritardo` minuti) e la partita che ne esce. */
export function pianoMigliore(p, { ritardo = 0 } = {}) {
  const inizio = orari(p);
  const mosse = [];
  inizio.forEach((t, i) => { if (t !== null) mosse.push([t, p.richieste[i].app]); });
  p.sprechi.forEach((x, i) => { if (x.m + ritardo < GIORNO) mosse.push([x.m + ritardo, `s${i}`]); });
  mosse.sort((a, b) => a[0] - b[0]);
  return { inizio, mosse, stato: rigioca(p, mosse) };
}
