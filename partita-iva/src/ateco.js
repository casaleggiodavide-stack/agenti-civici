// Ricerca dell'attività nella classificazione ATECO 2025 (dati ISTAT preparati in dati/ateco.json da
// scripts/partita-iva-dati.py). Funzioni pure: la pagina carica il file e passa le voci.
// Voce: [codice, titolo, gruppi, parole, alternative?]; gruppi = gruppi dell'allegato 4 della legge 190/2014
// ricavati dai codici ATECO 2022 (aggiornamento di ATECO 2007) corrispondenti.

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9. ]+/g, ' ');
const VUOTE = new Set(['di', 'del', 'della', 'delle', 'dei', 'degli', 'e', 'ed', 'il', 'la', 'lo', 'le', 'gli', 'i', 'un', 'una', 'per', 'con', 'in', 'a', 'da', 'su', 'mi', 'sono', 'faccio', 'fare', 'lavoro', 'come', 'attivita']);

/** Nomi di mestiere che non compaiono nei titoli ISTAT: solo un aiuto alla ricerca, le parole a destra sono quelle dei titoli. */
const SINONIMI = {
  avvocato: 'legali', avvocata: 'legali', avvocati: 'legali', estetista: 'bellezza', giardiniere: 'paesaggio', elettricista: 'impianti illuminazione',
  programmatore: 'programmazione informatica', programmatrice: 'programmazione informatica', sviluppatore: 'programmazione informatica', sviluppatrice: 'programmazione informatica',
  webdesigner: 'grafica web', copywriter: 'campagne pubblicitarie', influencer: 'influencer', trainer: 'fitness', istruttore: 'fitness', istruttrice: 'fitness',
  giornalista: 'giornalisti', blogger: 'blogger', notaio: 'notarili', grafica: 'grafica', grafico: 'grafica',
};

/** La radice di una parola cercata: basta che una parola della voce cominci così («idraulico» → «idraul»). */
const radice = (w) => (w.length > 5 ? w.slice(0, Math.max(5, w.length - 2)) : w);

/** Prepara l'indice una volta: per ogni voce le parole del titolo e quelle di ricerca. */
export function indice(voci) {
  return voci.map((v) => ({ v, titolo: norm(v[1]).split(' ').filter(Boolean), parole: String(v[3] || '').split(' ').filter(Boolean) }));
}

/** Cerca per codice («62.10», «6210») o per parole («idraulico», «parrucchiera», «sviluppo software»). */
export function cerca(idx, testo, max = 12) {
  const q = norm(testo).trim();
  if (!q) return [];
  const cifre = q.replace(/[^0-9]/g, '');
  if (/^[0-9. ]+$/.test(q) && cifre.length >= 2) {
    return idx.filter((x) => x.v[0].replace(/\./g, '').startsWith(cifre)).slice(0, max).map((x) => x.v);
  }
  const parole = q.replace('web designer', 'webdesigner').replace('personal trainer', 'trainer').split(' ').filter((w) => w.length >= 3 && !VUOTE.has(w)).flatMap((w) => (SINONIMI[w] || w).split(' '));
  if (!parole.length) return [];
  // prima con la radice lunga; se non trova niente, con le prime cinque lettere («traduttore» → «tradu»)
  const giro = (taglia) => {
    const punteggi = [];
    for (const x of idx) {
      let p = 0;
      let tutte = true;
      for (const w of parole) {
        const rad = taglia(w);
        if (x.titolo.some((t) => t.startsWith(w))) p += 4;
        else if (x.titolo.some((t) => t.startsWith(rad))) p += 3;
        else if (x.parole.some((t) => t.startsWith(w))) p += 2;
        else if (x.parole.some((t) => t.startsWith(rad))) p += 1;
        else { tutte = false; break; }
      }
      if (tutte) punteggi.push([p - x.v[1].length / 1000, x.v]);
    }
    return punteggi.sort((a, b) => b[0] - a[0]).slice(0, max).map((x) => x[1]);
  };
  const primo = giro(radice);
  return primo.length ? primo : giro((w) => w.slice(0, 5));
}

/** La voce di un codice ATECO 2025 (con o senza punti). */
export function voce(voci, codice) {
  const c = String(codice || '').replace(/[^0-9]/g, '');
  if (c.length !== 6) return null;
  return voci.find((v) => v[0].replace(/\./g, '') === c) || null;
}

/** Il gruppo della voce se è uno solo; null se ce ne sono più di uno o nessuno. */
export const gruppoUnico = (v) => (v && v[2].length === 1 ? v[2][0] : null);
