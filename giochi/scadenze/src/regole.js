// Entro quando?: le regole del gioco, senza disegno, così si possono provare e la classifica rifà i conti.
// Il filo è una linea del tempo da 1 giorno a 10 anni, in scala logaritmica: ogni passo moltiplica, non somma.
// Le buste scendono e tu le appendi nel punto del termine giusto. Cinque ondate, cinque mollette.
// La simulazione va a passi fissi (30 al secondo): la partita non dipende dalla velocità dello schermo.

import { AGGIORNATO, TERMINI } from './termini.js';
import { caso } from '../../comune/premi.js';

export { AGGIORNATO, TERMINI };

export const PASSI = 30;                    // passi di simulazione al secondo
export const GIORNI_MAX = 3652;             // 10 anni
export const FILO = 1000;                   // il filo va da 0 (1 giorno) a 1000 (10 anni)
export const MOLLETTE = 5;                  // gli errori che puoi fare
export const TIMBRO = 22;                   // distanza sul filo per il centro esatto (circa il 20% in più o in meno)
export const VICINO = 46;                   // ancora un buon colpo
export const STORTO = 72;                   // appesa storta: pochi punti e la serie si ferma. Oltre è un errore (30 invece di 60 giorni dista 85)
export const PUNTI_TIMBRO = 20;
export const PUNTI_STORTO = 3;
export const BONUS_PRESTO = 5;              // al massimo, se appendi appena arriva
export const BONUS_BUCATO = 30;             // un'ondata intera senza sbagliare
export const SERIE_MOLLETTA = 6;            // ogni sei buone di fila torna una molletta
export const ATTESA_MINIMA = 8;             // passi prima di poter appendere una busta appena arrivata
export const RITORNI_MAX = 2;               // buste sbagliate che tornano in ogni ondata

/** Le ondate. durata: secondi di discesa (per le coppie, la prima e la seconda busta). vento: quanto dondola il filo. */
export const ONDATE = [
  { nome: 'Primo bucato', testo: 'una busta per volta, con l\'unità di misura scritta sopra', gruppi: 6, coppie: false, durata: [13, 13], vento: 0, aiuto: true },
  { nome: 'A coppie', testo: 'due buste insieme: scegli da quale partire', gruppi: 4, coppie: true, durata: [12, 17], vento: 0 },
  { nome: 'Gemelli', testo: 'si somigliano, ma il termine è diverso. E si alza il vento', gruppi: 4, coppie: true, durata: [12, 17], vento: 26 },
  { nome: 'Fai il conto', testo: 'agosto, giorni già passati, date di partenza diverse', gruppi: 6, coppie: false, durata: [15, 15], vento: 0 },
  { nome: 'Vento forte', testo: 'di tutto, più in fretta', gruppi: 5, coppie: true, durata: [9, 13.5], vento: 44 },
];
export const LIVELLI = ONDATE.map((o, i) => `Ondata ${i + 1}: ${o.nome}`);

// ---------------------------------------------------------------- il filo

const LN = Math.log(GIORNI_MAX);
/** Giorni → posto sul filo (0-1000). */
export const posto = (giorni) => Math.round(Math.max(0, Math.min(FILO, (Math.log(Math.max(1, giorni)) / LN) * FILO)) * 10) / 10;
/** Posto sul filo → giorni (intero). */
export const giorniDa = (u) => Math.max(1, Math.round(Math.exp((Math.max(0, Math.min(FILO, u)) / FILO) * LN)));

/** Come si legge un punto del filo: «45 giorni», «3 mesi», «2 anni». */
export function leggiGiorni(g) {
  if (g < 1.5) return '1 giorno';
  if (g < 350) return `${Math.round(g)} giorni`;
  const anni = g / 365.25;
  if (anni < 1.25) return g >= 358 && g <= 373 ? '1 anno' : `${Math.round(g / 30.44)} mesi`;
  const mezzi = Math.round(anni * 2) / 2;
  return Number.isInteger(mezzi) ? `${mezzi} anni` : `${Math.floor(mezzi)} anni e mezzo`;
}
/** Il secondo modo di leggere lo stesso punto, in mesi: «circa 3 mesi». Vuoto quando non serve. */
export const inMesi = (g) => (g >= 45 && g < 350 ? `circa ${Math.round(g / 30.44 * 2) / 2} mesi`.replace('.', ',') : '');

/** Il vento: quanto è spostato il filo (in millesimi della sua lunghezza) a quel passo. */
export function vento(ondata, passo, calma = false) {
  const v = calma ? 0 : ONDATE[ondata]?.vento || 0;
  return v ? Math.round(v * Math.sin((passo / PASSI) * 1.45) * 10) / 10 : 0;
}

// ---------------------------------------------------------------- la partita dal seme

const INDICE = new Map(TERMINI.map((t) => [t.id, t]));
export const termine = (id) => INDICE.get(id);

function mescola(a, rnd) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/**
 * Le buste della partita: cinque ondate, ognuna con i suoi gruppi di una o due buste [{ id, oro }].
 * Dipende solo dal seme; le buste sbagliate tornano dopo, ma quello lo decide la partita giocata.
 */
export function preparaPartita(seme) {
  const rnd = caso(`${seme}-scadenze`);
  const usate = new Set();
  const famiglia = (t) => t.base || t.id;
  const libere = (filtro) => mescola(TERMINI.filter((t) => filtro(t) && !usate.has(famiglia(t))), rnd);
  const prendi = (lista, lontanoDa) => { // evita due termini uguali nella stessa coppia e due volte di fila
    const i = lista.findIndex((t) => !usate.has(famiglia(t)) && (!lontanoDa || Math.abs(posto(t.g) - posto(lontanoDa.g)) > STORTO));
    const [t] = lista.splice(i < 0 ? 0 : i, 1);
    usate.add(famiglia(t));
    return t;
  };
  const base = (l) => (t) => t.tipo === 'base' && t.livello <= l;
  const ondate = [];

  // 1. facili, una per volta, mai due termini uguali di fila
  const facili = libere((t) => t.tipo === 'base' && t.livello === 1);
  const prima = [];
  for (let k = 0; k < ONDATE[0].gruppi; k++) prima.push([prendi(facili, prima[k - 1]?.[0])]);
  ondate.push(prima);

  // 3. i gemelli si scelgono prima della 2, così restano disponibili
  const coppie = mescola(TERMINI.filter((t) => t.gemello && t.id < t.gemello), rnd)
    .filter((t) => !usate.has(t.id) && !usate.has(t.gemello)).slice(0, ONDATE[2].gruppi)
    .map((t) => mescola([t, termine(t.gemello)], rnd));
  coppie.flat().forEach((t) => usate.add(t.id));

  // 2. a coppie, termini facili e medi lontani fra loro
  const medie = libere(base(2));
  const seconda = [];
  for (let k = 0; k < ONDATE[1].gruppi; k++) { const a = prendi(medie); seconda.push([a, prendi(medie, a)]); }
  ondate.push(seconda, coppie);

  // 4. tre buste di agosto e tre con i giorni già passati o la partenza giusta, alternate
  const diverse = (tipo, n) => { // mai due varianti della stessa regola, salvo quando il confronto è il gioco
    const viste = new Set();
    return mescola(TERMINI.filter((t) => t.tipo === tipo), rnd).filter((t) => !viste.has(t.base) && viste.add(t.base)).slice(0, n);
  };
  const ag = diverse('agosto', 3), pa = diverse('conto', 3);
  ondate.push([0, 1, 2].flatMap((i) => [[ag[i]], [pa[i]]]));

  // 5. di tutto
  const tutte = libere(base(3));
  const quinta = [];
  for (let k = 0; k < ONDATE[4].gruppi; k++) { const a = prendi(tutte); quinta.push([a, prendi(tutte, a)]); }
  ondate.push(quinta);

  // una busta d'oro per ondata, mai la prima
  return ondate.map((o, i) => {
    const doro = 1 + Math.floor(rnd() * (o.length - 1)), lato = Math.floor(rnd() * o[doro].length);
    return o.map((g, k) => g.map((t, l) => ({ id: t.id, oro: k === doro && l === lato, ondata: i })));
  });
}

// ---------------------------------------------------------------- lo stato e i passi

export function nuovoStato({ calma = false } = {}) {
  return { passo: 0, calma, ondata: 0, gruppo: -1, buste: [null, null], attesa: PASSI * 2, ritorni: [], daRifare: [],
    punti: 0, serie: 0, migliore: 0, mollette: MOLLETTE, timbri: 0, buone: 0, storte: 0, errori: 0, cadute: 0, ori: 0, rimediate: 0, bucati: 0, gemelli: 0, conti: 0,
    sporca: false, viste: 0, finita: false, evento: null };
}

export const moltiplicatore = (serie) => (serie >= 10 ? 3 : serie >= 5 ? 2 : 1);

/** Giudica un punto del filo: 'timbro', 'buona', 'storta' o 'errore', con i punti di base. */
export function giudica(u, giorni) {
  const d = Math.abs(u - posto(giorni));
  if (d <= TIMBRO) return { esito: 'timbro', distanza: d, base: PUNTI_TIMBRO };
  if (d <= VICINO) return { esito: 'buona', distanza: d, base: Math.round(14 - ((d - TIMBRO) / (VICINO - TIMBRO)) * 7) };
  if (d <= STORTO) return { esito: 'storta', distanza: d, base: PUNTI_STORTO };
  return { esito: 'errore', distanza: d, base: 0 };
}

/** Quanto manca alla caduta, da 1 (appena arrivata) a 0. */
export const resta = (b, passo) => Math.max(0, Math.min(1, 1 - (passo - b.nata) / b.durata));

/** I gruppi dell'ondata: quelli del seme più le buste di ritorno, una per volta, in coda. */
const gruppi = (s, ondate) => [...ondate[s.ondata], ...s.ritorni.map((id) => [{ id, oro: false, ritorno: true, ondata: s.ondata }])];

function chiudiSePieno(t) { // finite le buste in aria: si aspetta un po' (di più se c'è da leggere l'errore)
  if (!t.buste[0] && !t.buste[1]) t.attesa = t.passo + Math.round(PASSI * (t.evento?.esito === 'errore' || t.evento?.esito === 'caduta' ? 4.2 : t.evento?.esito === 'storta' ? 2.6 : 1.7));
  return t;
}

function sbagliata(t, b) {
  t.serie = 0; t.mollette -= 1; t.sporca = true;
  if (!b.ritorno && t.daRifare.length < RITORNI_MAX) t.daRifare = [...t.daRifare, b.id];
  if (t.mollette <= 0) t.finita = true;
}

/** Un passo di simulazione: le buste scendono, cadono, arrivano le nuove. Restituisce lo stato nuovo. */
export function avanza(s, ondate) {
  if (s.finita) return s;
  const t = { ...s, passo: s.passo + 1, evento: null };
  for (const lato of [0, 1]) {
    const b = t.buste[lato];
    if (b && t.passo - b.nata >= b.durata && !t.finita) {
      t.buste = t.buste.map((x, i) => (i === lato ? null : x));
      t.cadute += 1;
      t.evento = { tipo: 'esito', esito: 'caduta', lato, busta: b, punti: 0 };
      sbagliata(t, b);
      chiudiSePieno(t);
      return t; // una per passo: ogni evento si vede
    }
  }
  if (!t.buste[0] && !t.buste[1] && t.passo >= t.attesa) {
    const lista = gruppi(t, ondate);
    if (t.gruppo + 1 < lista.length) {
      t.gruppo += 1;
      const o = ONDATE[t.ondata], g = lista[t.gruppo];
      const giro = t.gruppo % 2 ? [1, 0] : [0, 1]; // la busta più veloce non è sempre dalla stessa parte
      t.buste = [0, 1].map((lato) => (g[lato] ? { ...g[lato], nata: t.passo, durata: Math.round(PASSI * (g.length > 1 ? o.durata[giro[lato]] : Math.max(...o.durata)) * (t.calma ? 1.5 : 1)) } : null));
      t.viste += g.length;
      t.evento = { tipo: 'arrivo' };
    } else {
      const pulito = !t.sporca;
      if (pulito) { t.bucati += 1; t.punti += BONUS_BUCATO; }
      if (t.ondata + 1 < ONDATE.length) {
        t.ondata += 1; t.gruppo = -1; t.sporca = false;
        t.ritorni = t.daRifare; t.daRifare = [];
        t.attesa = t.passo + Math.round(PASSI * 2.4);
        t.evento = { tipo: 'ondata', pulito };
      } else { t.finita = true; t.evento = { tipo: 'fine', pulito }; }
    }
  }
  return t;
}

/** Si può appendere adesso la busta di quel lato? */
export const appendibile = (s, lato) => !s.finita && !!s.buste[lato] && s.passo - s.buste[lato].nata >= ATTESA_MINIMA;

/** Appende la busta del lato 0 o 1 al punto u del filo (0-1000). */
export function appendi(s, lato, u) {
  if (!appendibile(s, lato)) throw new Error('nessuna busta da appendere');
  const b = s.buste[lato], term = termine(b.id), g = giudica(u, term.g), quota = resta(b, s.passo);
  const t = { ...s, buste: s.buste.map((x, i) => (i === lato ? null : x)) };
  let punti = 0;
  if (g.esito === 'errore') { t.errori += 1; sbagliata(t, b); }
  else if (g.esito === 'storta') { t.storte += 1; t.serie = 0; t.sporca = true; punti = g.base; }
  else {
    t.serie += 1; t.migliore = Math.max(t.migliore, t.serie);
    t[g.esito === 'timbro' ? 'timbri' : 'buone'] += 1;
    punti = (g.base + Math.round(BONUS_PRESTO * quota)) * moltiplicatore(t.serie) * (b.oro ? 3 : b.ritorno ? 2 : 1);
    if (b.oro) t.ori += 1;
    if (b.ritorno) t.rimediate += 1;
    if (b.ondata === 2 && !b.ritorno) t.gemelli += 1;
    if (b.ondata === 3 && !b.ritorno) t.conti += 1;
    if ((b.oro || t.serie % SERIE_MOLLETTA === 0) && t.mollette < MOLLETTE) { t.mollette += 1; }
  }
  t.punti += punti;
  t.evento = { tipo: 'esito', esito: g.esito, lato, busta: b, punti, u, resa: t.mollette > s.mollette, distanza: g.distanza };
  return chiudiSePieno(t);
}

/** Salta l'attesa fra un gruppo e l'altro (chi ha già letto non aspetta). */
export const saltabile = (s) => !s.finita && !s.buste[0] && !s.buste[1] && s.attesa - s.passo > 1;
export function salta(s) {
  if (!saltabile(s)) throw new Error('niente da saltare');
  return { ...s, attesa: s.passo + 1, evento: null };
}

export const PASSI_MASSIMI = PASSI * 60 * 15;

/**
 * I punti veri di una partita, dalle sole mosse: partita = { calma: 0|1, mosse: [[passo, lato 0|1, u 0-1000] | [passo, 2], ...] }
 * (il lato 2 salta l'attesa). Lancia un errore se una mossa è impossibile.
 */
export function punteggio(partita, seme) {
  if (!partita || typeof partita !== 'object' || !Array.isArray(partita.mosse)) throw new Error('mosse mancanti');
  if (partita.mosse.length > 160) throw new Error('troppe mosse');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  const ondate = preparaPartita(seme);
  let s = nuovoStato({ calma: partita.calma === 1 });
  for (const m of partita.mosse) {
    if (!Array.isArray(m) || m.length < 2 || m.length > 3) throw new Error('mossa non valida');
    const [passo, lato, u] = m;
    if (!Number.isInteger(passo) || passo < s.passo || passo > PASSI_MASSIMI) throw new Error('tempo non valido');
    while (s.passo < passo && !s.finita) s = avanza(s, ondate);
    if (s.finita) throw new Error('partita già finita');
    if (lato === 2) s = salta(s);
    else if (lato === 0 || lato === 1) {
      if (!Number.isInteger(u) || u < 0 || u > FILO) throw new Error('punto del filo non valido');
      s = appendi(s, lato, u);
    } else throw new Error('busta non valida');
  }
  while (!s.finita && s.passo < PASSI_MASSIMI) s = avanza(s, ondate); // le buste rimaste cadono da sole
  return s.punti;
}

// ---------------------------------------------------------------- premi

export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Prima partita', come: 'Finisci una partita' },
  timbri: { icona: '📮', nome: 'Timbro facile', come: '12 centri esatti nella stessa partita' },
  serie: { icona: '🔥', nome: 'Dieci di fila', come: '10 buste appese bene di fila' },
  gemelli: { icona: '👯', nome: 'Non li confondi più', come: 'Appendi bene tutte le buste gemelle' },
  conti: { icona: '☀️', nome: 'Agosto non ti frega', come: 'Appendi bene tutte le buste dove c\'è da fare il conto' },
  rimedio: { icona: '↩️', nome: 'Ritorno al mittente', come: 'Appendi bene 2 buste che avevi sbagliato' },
  bucato: { icona: '🧺', nome: 'Bucato perfetto', come: 'Un\'ondata intera senza una busta storta' },
  fine: { icona: '🐙', nome: 'Tutto steso', come: 'Arriva in fondo alle cinque ondate' },
};

export function medaglieGuadagnate(s) {
  const m = ['prima'];
  if (s.timbri >= 12) m.push('timbri');
  if (s.migliore >= 10) m.push('serie');
  if (s.gemelli >= ONDATE[2].gruppi * 2) m.push('gemelli');
  if (s.conti >= ONDATE[3].gruppi) m.push('conti');
  if (s.rimediate >= 2) m.push('rimedio');
  if (s.bucati >= 1) m.push('bucato');
  if (s.finita && s.mollette > 0) m.push('fine');
  return m;
}

export const TITOLI = [[0, 'Busta mai aperta'], [100, 'Calendario sul frigo'], [300, 'Sveglia puntata'], [700, 'Custode delle raccomandate'], [1300, 'Cancelliere delle scadenze'], [2300, 'Polpo puntualissimo']];

export function testoCondivisione(s) {
  const bene = s.timbri + s.buone;
  return `Ho appeso bene ${bene} scadenze su ${s.viste} a «Entro quando?» del Polpo civico, con ${s.timbri} centri esatti: ${s.punti} punti. Tu lo sai quanti giorni hai per fare ricorso?`;
}
