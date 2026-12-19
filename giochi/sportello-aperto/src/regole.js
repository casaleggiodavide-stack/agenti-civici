// Sportello aperto: le regole del gioco, senza disegno, così si possono provare (e la classifica può rifare i conti).
// Il Polpo tiene aperto da solo un ufficio con sei sportelli. Le persone arrivano e dicono che cosa serve con parole
// loro: mandale allo sportello giusto, poi dai il documento che serve. Se la legge vieta di chiederne, la strada è
// «niente carte»: la pratica si chiude subito («una volta sola») e le braccia si liberano.
// Il tempo va a passi fissi di un decimo di secondo: la partita non dipende dalla velocità dello schermo.
// Lo stato non si modifica mai: passo() e azione() ne restituiscono uno nuovo, con gli eventi da raccontare.

import { SPORTELLI, DOCUMENTI, RICHIESTE } from './pratiche.js';
import { caso } from '../../comune/premi.js';

export { SPORTELLI, DOCUMENTI, RICHIESTE };

export const PASSI_AL_SECONDO = 10;
const s10 = (secondi) => secondi * PASSI_AL_SECONDO;

export const BRACCIA = 8;
export const BRACCIA_PRATICA = 3;    // una pratica con le carte ne occupa tre (scrive, controlla, tiene il posto) finché non la timbri
export const SEDIE = 6;              // quante persone stanno in sala: le altre aspettano fuori, senza perdere la pazienza
export const VITE = 4;               // quante persone possono andarsene prima che l'ufficio chiuda
export const CALMA = s10(12);        // il momento di calma fra un turno e l'altro (si può riaprire prima)
export const ACQUA = s10(3);         // quanto resta occupato il braccio che porta l'acqua
export const ATTESA_VUOTA = s10(1.5); // sala vuota: la persona dopo arriva comunque presto
// la pazienza si conta in mezzi passi: in sala scende di 2 a passo, allo sportello di 1, mentre il Polpo lavora di 0
export const IN_SALA = 2, ALLO_SPORTELLO = 1;
export const COSTO_ERRORE = 0.2;     // un errore costa un quinto della pazienza
export const RISTORO = 0.35;         // un bicchiere d'acqua ne ridà un terzo, una volta sola a persona

export const PUNTI = 10;
export const BONUS_SOLA = 10;        // «una volta sola»: niente carte, riconosciuto al primo colpo
export const BONUS_SVELTO = 10;      // fino a tanto, in proporzione alla pazienza che le è rimasta
export const SVELTA = 0.6;           // servita «al volo»: con più di 3/5 della pazienza
export const BONUS_SERIE = 5;        // dalla terza persona di fila senza errori
export const BONUS_RAFFICA = 5;      // due timbri a meno di un secondo e mezzo
export const RAFFICA = s10(1.5);
export const BONUS_TURNO = 25;       // turno senza errori e senza nessuno che se ne va
export const SERIE_VITA = 8;         // ogni otto di fila il Polpo ti ridà una vita (se ne hai perse)

// pazienza, lavoro e distanza fra gli arrivi sono in secondi
export const TURNI = [
  { nome: 'Si apre', sportelli: 4, persone: 6, pazienza: 40, lavoro: 7, ogni: 7, sole: 3 },
  { nome: 'Ora di punta', sportelli: 5, persone: 9, pazienza: 34, lavoro: 10, ogni: 5.4, sole: 4 },
  { nome: 'Giorno di scadenza', sportelli: 6, persone: 12, pazienza: 30, lavoro: 13, ogni: 4.4, sole: 5 },
];
export const LIVELLI = ['', 'Turno 1: si apre, quattro sportelli', 'Turno 2: ora di punta, apre l\'INPS', 'Turno 3: giorno di scadenza, aprono le Entrate'];
export const PERSONE = TURNI.reduce((n, t) => n + t.persone, 0);
export const DURATA_MASSIMA = s10(600); // nessuna partita arriva qui: serve a fermare i conti in ogni caso

export const NIENTE = 'niente';
const indiceSportello = Object.fromEntries(SPORTELLI.map((s, i) => [s.id, i]));

const mescola = (a, rnd) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/**
 * Le persone della partita dal seme: in ogni turno quante possono chiudere senza carte lo decide TURNI.sole, gli
 * sportelli si alternano, nessuna richiesta si ripete. Nel primo turno solo le richieste facili.
 */
export function preparaPartita(seme, richieste = RICHIESTE) {
  const rnd = caso(`${seme}-sportello-aperto`);
  const ordine = mescola(richieste.map((_, i) => i), rnd);
  const usate = new Set();
  const persone = [];
  TURNI.forEach((turno, t) => {
    const tipi = mescola(Array.from({ length: turno.persone }, (_, i) => i < turno.sole), rnd);
    if (t === 0 && tipi[0]) { const j = tipi.indexOf(false); [tipi[0], tipi[j]] = [tipi[j], tipi[0]]; } // la prima persona porta un documento: si impara il giro intero
    const volte = SPORTELLI.map(() => 0);
    let ultimo = -1, arrivo = s10(0.5);
    for (const sola of tipi) {
      const buone = ordine.filter((i) => {
        const r = richieste[i];
        return !usate.has(i) && (r.serve === NIENTE) === sola && indiceSportello[r.sportello] < turno.sportelli && (t > 0 || r.facile);
      });
      if (!buone.length) throw new Error('richieste insufficienti');
      // lo sportello meno usato nel turno, mai lo stesso di chi è appena entrato (se si può)
      const peso = (i) => { const s = indiceSportello[richieste[i].sportello]; return volte[s] * 2 + (s === ultimo ? 3 : 0); };
      const min = Math.min(...buone.map(peso));
      const i = buone.find((x) => peso(x) === min);
      const r = richieste[i], s = indiceSportello[r.sportello];
      usate.add(i); volte[s] += 1; ultimo = s;
      persone.push({
        id: persone.length, turno: t, arrivo, richiesta: i, frase: Math.floor(rnd() * r.frasi.length),
        vassoio: mescola(r.serve === NIENTE ? r.trappole : [r.serve, ...r.trappole], rnd),
        aspetto: Math.floor(rnd() * 100000),
      });
      arrivo += Math.round(s10(turno.ogni) * (0.75 + rnd() * 0.5));
    }
  });
  return { persone };
}

export function nuovoStato(partita) {
  return {
    partita, t: 0, turno: 0, nelTurno: 0, calma: 0, prossima: 0, vuota: 0,
    sala: [],                                              // [{ id, pazienza, acqua }]
    sportelli: SPORTELLI.map(() => null),                  // { id, pazienza, fase: 'documento' | 'lavora' | 'timbro', resta, provati, errori }
    acqua: [],                                             // le braccia che portano l'acqua: passi che mancano
    punti: 0, vite: VITE, serie: 0, migliore: 0, serviti: 0, andati: 0, errori: 0, sole: 0, svelti: 0, raffiche: 0, acque: 0, viteRese: 0,
    ultimoTimbro: -999, sbagliate: {}, turnoPulito: true, turniPerfetti: 0, finita: false, eventi: [],
  };
}

export const persona = (s, id) => s.partita.persone[id];
export const richiesta = (s, id, richieste = RICHIESTE) => richieste[persona(s, id).richiesta];
export const pazienzaMassima = (s, id) => TURNI[persona(s, id).turno].pazienza * PASSI_AL_SECONDO * IN_SALA;
export const aperti = (s) => TURNI[s.turno].sportelli;

/** Quante braccia sono occupate: una per chi è allo sportello, tre finché una pratica con le carte non è timbrata, una per ogni bicchiere d'acqua. */
export function bracciaOccupate(s) {
  return s.acqua.length + s.sportelli.reduce((n, x) => n + (!x ? 0 : x.fase === 'documento' ? 1 : BRACCIA_PRATICA), 0);
}
export const bracciaLibere = (s) => BRACCIA - bracciaOccupate(s);

function seNeVa(n, id) {
  n.vite -= 1; n.andati += 1; n.serie = 0; n.turnoPulito = false;
  n.eventi.push({ tipo: 'via', id });
}

function chiudi(n, id, posto, sola) {
  const x = n.sportelli[posto];
  const voci = { base: PUNTI, sola: sola && !x.errori ? BONUS_SOLA : 0, svelto: 0, serie: 0, raffica: 0 };
  const resta = Math.max(0, x.pazienza) / pazienzaMassima(n, id);
  voci.svelto = Math.round(BONUS_SVELTO * resta);
  if (resta > SVELTA) n.svelti += 1;
  n.serie += 1; n.migliore = Math.max(n.migliore, n.serie); n.serviti += 1;
  if (n.serie >= 3) voci.serie = BONUS_SERIE;
  if (voci.sola) n.sole += 1;
  if (!sola) {
    if (n.t - n.ultimoTimbro <= RAFFICA) { voci.raffica = BONUS_RAFFICA; n.raffiche += 1; }
    n.ultimoTimbro = n.t;
  }
  const guadagno = Object.values(voci).reduce((a, b) => a + b, 0);
  n.punti += guadagno;
  let vita = false;
  if (n.serie % SERIE_VITA === 0 && n.vite < VITE) { n.vite += 1; n.viteRese += 1; vita = true; }
  n.sportelli[posto] = null;
  n.eventi.push({ tipo: 'servita', id, sportello: posto, sola, guadagno, voci, vita });
}

const copia = (s) => ({ ...s, sala: s.sala.map((p) => ({ ...p })), sportelli: s.sportelli.map((x) => x && { ...x }), acqua: [...s.acqua], eventi: [] });

/** Fa passare un decimo di secondo. */
export function passo(s) {
  if (s.finita) return s;
  const n = copia(s);
  n.t += 1;
  if (n.calma > 0) {
    n.calma -= 1;
    if (n.calma === 0) apri(n);
    return n;
  }
  n.nelTurno += 1;
  n.acqua = n.acqua.map((x) => x - 1).filter((x) => x > 0);
  // chi arriva: all'ora prevista, o poco dopo che la sala si è svuotata
  const p = n.partita.persone[n.prossima];
  const nessuno = !n.sala.length;
  n.vuota = nessuno ? n.vuota + 1 : 0;
  if (p && p.turno === n.turno && n.sala.length < SEDIE && (n.nelTurno >= p.arrivo || n.vuota >= ATTESA_VUOTA)) {
    n.sala.push({ id: p.id, pazienza: pazienzaMassima(n, p.id), acqua: false });
    n.prossima += 1; n.vuota = 0;
    n.eventi.push({ tipo: 'arriva', id: p.id });
  }
  // la pazienza e il lavoro
  for (const x of n.sala) x.pazienza -= IN_SALA;
  for (const x of n.sala) if (x.pazienza <= 0) seNeVa(n, x.id);
  n.sala = n.sala.filter((x) => x.pazienza > 0);
  n.sportelli.forEach((x, i) => {
    if (!x) return;
    if (x.fase === 'lavora') {
      x.resta -= 1;
      if (x.resta <= 0) { x.fase = 'timbro'; n.eventi.push({ tipo: 'pronta', id: x.id, sportello: i }); }
      return;
    }
    x.pazienza -= ALLO_SPORTELLO;
    if (x.pazienza <= 0) { n.sportelli[i] = null; seNeVa(n, x.id); }
  });
  if (n.vite <= 0 || n.t >= DURATA_MASSIMA) { n.vite = Math.max(0, n.vite); return finisci(n); }
  // il turno è finito quando sono entrate tutte le persone e non c'è più nessuno
  const altre = n.partita.persone[n.prossima];
  if ((!altre || altre.turno !== n.turno) && !n.sala.length && n.sportelli.every((x) => !x)) {
    if (n.turnoPulito) { n.turniPerfetti += 1; n.punti += BONUS_TURNO; }
    n.eventi.push({ tipo: 'turno', turno: n.turno, perfetto: n.turnoPulito });
    if (n.turno === TURNI.length - 1) return finisci(n);
    n.calma = CALMA;
  }
  return n;
}

function finisci(n) { n.finita = true; n.eventi.push({ tipo: 'fine' }); return n; }

function apri(n) {
  n.calma = 0; n.turno += 1; n.nelTurno = 0; n.vuota = 0; n.turnoPulito = true; n.acqua = [];
  n.eventi.push({ tipo: 'apre', turno: n.turno });
}

/**
 * Perché una mossa non si può fare adesso (stringa), oppure null se si può.
 * Le mosse: ['m', persona, sportello] manda; ['d', sportello, posto nel vassoio] dai il documento; ['n', sportello] niente carte;
 * ['t', sportello] timbra; ['a', persona] porta l'acqua; ['r'] riapri subito dopo la calma.
 */
export function impedimento(s, [tipo, a, b]) {
  if (s.finita) return 'finita';
  if (tipo === 'r') return s.calma > 0 ? null : 'aperto';
  if (s.calma > 0) return 'calma';
  if (tipo === 'm') {
    if (!s.sala.some((x) => x.id === a)) return 'assente';
    if (!(Number.isInteger(b) && b >= 0 && b < aperti(s))) return 'chiuso';
    if (s.sportelli[b]) return 'occupato';
    if (bracciaLibere(s) < 1) return 'braccia';
    return null;
  }
  if (tipo === 'a') {
    const x = s.sala.find((y) => y.id === a);
    if (!x) return 'assente';
    if (x.acqua) return 'bevuto';
    return bracciaLibere(s) < 1 ? 'braccia' : null;
  }
  if (!['d', 'n', 't'].includes(tipo)) return 'ignota';
  const x = s.sportelli[a];
  if (!x) return 'vuoto';
  if (tipo === 't') return x.fase === 'timbro' ? null : 'non-pronta';
  if (x.fase !== 'documento') return 'fatto';
  if (tipo === 'n') return x.provati.includes(NIENTE) ? 'provato' : null;
  const doc = persona(s, x.id).vassoio[b];
  if (!doc) return 'ignota';
  if (x.provati.includes(doc)) return 'provato';
  if (doc === richiesta(s, x.id).serve && bracciaLibere(s) < BRACCIA_PRATICA - 1) return 'braccia';
  return null;
}

/** Applica una mossa possibile (se è impossibile lancia un errore: prima si guarda impedimento()). */
export function azione(s, mossa) {
  const no = impedimento(s, mossa);
  if (no) throw new Error(`mossa impossibile: ${no}`);
  const n = copia(s);
  const [tipo, a, b] = mossa;
  if (tipo === 'r') { apri(n); return n; }
  const sbaglio = (x, id, evento) => {
    x.pazienza -= Math.round(pazienzaMassima(n, id) * COSTO_ERRORE);
    n.errori += 1; n.serie = 0; n.turnoPulito = false;
    n.sbagliate = { ...n.sbagliate, [id]: (n.sbagliate[id] || 0) + 1 };
    n.eventi.push(evento);
  };
  if (tipo === 'm') {
    const x = n.sala.find((y) => y.id === a);
    if (indiceSportello[richiesta(n, a).sportello] !== b) { sbaglio(x, a, { tipo: 'sportello-sbagliato', id: a, sportello: b }); return n; }
    n.sala = n.sala.filter((y) => y.id !== a);
    n.sportelli[b] = { id: a, pazienza: x.pazienza, fase: 'documento', resta: 0, provati: [], errori: 0 };
    n.eventi.push({ tipo: 'allo-sportello', id: a, sportello: b });
    return n;
  }
  if (tipo === 'a') {
    const x = n.sala.find((y) => y.id === a);
    const max = pazienzaMassima(n, a);
    x.pazienza = Math.min(max, x.pazienza + Math.round(max * RISTORO)); x.acqua = true;
    n.acqua.push(ACQUA); n.acque += 1;
    n.eventi.push({ tipo: 'acqua', id: a });
    return n;
  }
  const x = n.sportelli[a];
  if (tipo === 't') { chiudi(n, x.id, a, false); return n; }
  const doc = tipo === 'n' ? NIENTE : persona(n, x.id).vassoio[b];
  if (doc !== richiesta(n, x.id).serve) {
    x.provati = [...x.provati, doc]; x.errori += 1;
    sbaglio(x, x.id, { tipo: 'documento-sbagliato', id: x.id, sportello: a, documento: doc });
    return n;
  }
  if (tipo === 'n') { chiudi(n, x.id, a, true); return n; }
  x.fase = 'lavora'; x.resta = s10(TURNI[persona(n, x.id).turno].lavoro);
  n.eventi.push({ tipo: 'documento-giusto', id: x.id, sportello: a, documento: doc });
  return n;
}

/**
 * I punti veri di una partita, dalle sole mosse: partita = { mosse: [[passo, tipo, a, b], ...] }, al massimo una mossa a passo.
 * Rifà tutta la simulazione; lancia un errore se una mossa è impossibile.
 */
export function punteggio(partita, seme) { return rigioca(partita, seme).punti; }

export const MOSSE_MASSIME = 400;

export function rigioca(partita, seme) {
  if (!partita || typeof partita !== 'object' || !Array.isArray(partita.mosse)) throw new Error('mosse mancanti');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  const { mosse } = partita;
  if (mosse.length > MOSSE_MASSIME) throw new Error('troppe mosse');
  let s = nuovoStato(preparaPartita(seme)), k = 0, prima = -1;
  while (!s.finita) {
    const m = mosse[k];
    if (m !== undefined) {
      if (!Array.isArray(m) || m.length < 2 || m.length > 4 || !Number.isInteger(m[0]) || m[0] <= prima) throw new Error('mossa non valida');
      if (m[0] === s.t) { prima = m[0]; k += 1; s = azione(s, m.slice(1)); }
    }
    s = passo(s);
  }
  if (k < mosse.length) throw new Error('mosse dopo la fine');
  return s;
}

// ---------------------------------------------------------------- premi

export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Si comincia', come: 'Finisci una partita' },
  sola: { icona: '✍️', nome: 'Una volta sola', come: 'Chiudi senza carte, al primo colpo, 8 pratiche in una partita' },
  raffica: { icona: '📮', nome: 'Timbri a raffica', come: 'Tre volte due timbri in meno di un secondo e mezzo' },
  serie: { icona: '🔥', nome: 'Dieci senza sbagli', come: '10 persone di fila servite senza errori' },
  turno: { icona: '⭐', nome: 'Turno perfetto', come: 'Un turno senza errori e senza nessuno che se ne va' },
  nessuno: { icona: '💺', nome: 'Nessuno a casa a mani vuote', come: 'Servi tutte le persone della giornata' },
  polpo: { icona: '🐙', nome: 'Otto braccia', come: 'Servi tutti senza nemmeno un errore' },
};

export function medaglieGuadagnate(s) {
  const m = ['prima'];
  if (s.sole >= 8) m.push('sola');
  if (s.raffiche >= 3) m.push('raffica');
  if (s.migliore >= 10) m.push('serie');
  if (s.turniPerfetti >= 1) m.push('turno');
  if (s.serviti >= PERSONE) m.push('nessuno');
  if (s.serviti >= PERSONE && s.errori === 0) m.push('polpo');
  return m;
}

export const TITOLI = [[0, 'Fuori orario'], [120, 'Primo giorno allo sportello'], [280, 'Impiegato paziente'], [430, 'Sportello che funziona'], [580, 'Ufficio senza coda'], [740, 'Polpo a otto braccia']];

export function testoCondivisione(s) {
  return `Ho tenuto aperto l'ufficio da solo e ho aiutato ${s.serviti} persone a «Sportello aperto» del Polpo civico: ${s.punti} punti. Tu sai quando non serve nessun documento?`;
}
