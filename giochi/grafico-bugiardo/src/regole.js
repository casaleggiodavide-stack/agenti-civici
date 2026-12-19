// Il grafico bugiardo: le regole del gioco, senza disegno, così si possono provare (e la classifica rifà i conti).
// Dodici grafici con dati veri: in alcuni il disegno mente, altri sono onesti. Tocca il punto del trucco, oppure
// di' che il grafico è onesto. Il gesto che raddrizza il grafico viene dopo e non dà punti: è il premio.
import { caso } from '../../comune/premi.js';
import { TRUCCHI, TIPI_ONESTI, costruisci, zone, verita } from './mazzo.js';

export { TRUCCHI, zone };

export const GRAFICI = 12;
export const VITE = 3;
export const TENTATIVI = 2;                   // tocchi sbagliati concessi su un grafico, prima di perdere una vita
export const SECONDI = [40, 34, 28];          // tempo per decidere, per livello
export const PUNTI_LIVELLO = [10, 15, 20];
export const BONUS_PRIMO = 5;                 // al primo tocco, senza sbagliare
export const LAMPO = 0.6, BONUS_LAMPO = 5;    // più del 60% del tempo ancora da usare
export const BONUS_SERIE = 5;                 // dal terzo giusto di fila
export const SERIE_VITA = 5;                  // ogni cinque di fila il Polpo ti ridà una vita persa

export const livello = (k) => (k < 4 ? 1 : k < 8 ? 2 : 3);

// i trucchi che possono uscire a ogni livello; all'ultimo tornano in versione più sottile
const PER_LIVELLO = [['asse', 'ordine', 'torta3d', 'pittogramma', 'anni', 'unita'], ['assoluti', 'spezzata', 'cento', 'media', 'anni', 'torta3d'], ['asse', 'assoluti', 'anni', 'media', 'spezzata', 'cento']];
// i grafici onesti: prima quelli semplici, poi quelli che assomigliano di più a un trucco
const ONESTI_LIVELLO = [['barre', 'colonne', 'torta'], ['linea', 'pitto', 'barre', 'torta'], ['coppia', 'mediana', 'linea', 'pitto']];

function mescola(rnd, a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/** I dodici grafici della partita, tutti dal seme: tre o quattro onesti, mai il primo, mai la stessa serie due volte. */
export function preparaPartita(seme) {
  const rnd = caso(`${seme}-grafico-bugiardo`), usati = new Set(), gia = new Set(), grafici = [];
  const onestiInPiu = rnd() < 0.5 ? (rnd() < 0.5 ? 2 : 3) : 0; // a volte un quarto grafico onesto, al livello 2 o 3
  const tipiUsati = new Set();
  for (let lv = 1; lv <= 3; lv++) {
    const nOnesti = onestiInPiu === lv ? 2 : 1, nTrucchi = 4 - nOnesti;
    const nuovi = mescola(rnd, PER_LIVELLO[lv - 1]).sort((a, b) => usati.has(a) - usati.has(b));
    const trucchi = (lv === 3 ? ['doppio', 'causa', ...nuovi] : nuovi).slice(0, nTrucchi);
    const onesti = mescola(rnd, ONESTI_LIVELLO[lv - 1]).filter((t) => !tipiUsati.has(t)).slice(0, nOnesti);
    let carte = [...trucchi.map((trucco) => ({ trucco })), ...onesti.map((onesto) => ({ onesto }))];
    const prima = () => grafici.length && !grafici.at(-1).trucco;
    const male = () => (!carte[0].trucco && (lv === 1 || prima())) || carte.some((c, i) => i && !c.trucco && !carte[i - 1].trucco);
    do carte = mescola(rnd, carte); while (male());
    for (const c of carte) {
      const g = costruisci(rnd, { ...c, livello: lv, gia });
      if (c.trucco) usati.add(c.trucco); else tipiUsati.add(c.onesto);
      for (const s of [g.serie, ...(g.altre || [])]) gia.add(s);
      grafici.push(g);
    }
  }
  return { grafici };
}

/**
 * Che cosa succede toccando una zona. 'onesto' è il pulsante «È onesto», '-' il tempo scaduto.
 * Restituisce { esito: 'giusto' | 'quasi' | 'sbagliato' | 'perso', testo }.
 */
export function tocca(g, z, tocchi = []) {
  if (z === '-') return { esito: 'perso', testo: 'Tempo scaduto.' };
  if (z === 'onesto') return g.trucco ? { esito: 'perso', testo: 'Non era onesto: il trucco c\'era.' } : { esito: 'giusto', testo: 'Sì, è onesto.' };
  if (!zone(g).includes(z)) throw new Error(`zona sconosciuta: ${z}`);
  if (tocchi.includes(z)) throw new Error('zona già toccata');
  const t = TRUCCHI[g.trucco];
  if (t?.zone.includes(z)) return { esito: 'giusto', testo: `Trovato: ${t.nome.toLowerCase()}.` };
  if (z === 'titolo' || t?.quasi[z]) return { esito: 'quasi', testo: t?.quasi[z] || verita(g, z) };
  const sbagliati = tocchi.filter((x) => tocca(g, x).esito === 'sbagliato').length + 1;
  return sbagliati >= TENTATIVI ? { esito: 'perso', testo: g.trucco ? 'Secondo tocco a vuoto.' : 'Falso allarme: questo grafico era onesto.' } : { esito: 'sbagliato', testo: verita(g, z) };
}

export function nuovoStato() {
  return { punti: 0, giusti: 0, sbagliati: 0, vite: VITE, indice: 0, serie: 0, migliore: 0, lampi: 0, primi: 0, onesti: 0, onestiGiusti: 0, accuse: 0, trucchi: [], viteRese: 0, finali: 0 };
}

/** I punti di un grafico giusto. primo: indovinato senza nessun altro tocco. */
export const puntiGrafico = (lv, rimasto, serie, primo) => PUNTI_LIVELLO[lv - 1] + (primo ? BONUS_PRIMO : 0) + (rimasto >= LAMPO ? BONUS_LAMPO : 0) + (serie >= 3 ? BONUS_SERIE : 0);

/** Chiude un grafico. ok: indovinato; tocchi: quanti tocchi in tutto; rimasto: frazione di tempo non usata. */
export function segna(s, g, ok, tocchi, rimasto) {
  const t = { ...s, indice: s.indice + 1, trucchi: s.trucchi };
  if (!g.trucco) t.onesti += 1;
  if (ok) {
    t.giusti += 1; t.serie += 1;
    const primo = tocchi === 1;
    t.punti += puntiGrafico(g.livello, rimasto, t.serie, primo);
    if (primo) t.primi += 1;
    if (rimasto >= LAMPO) t.lampi += 1;
    if (g.livello === 3) t.finali += 1;
    if (g.trucco) t.trucchi = [...new Set([...s.trucchi, g.trucco])]; else t.onestiGiusti += 1;
    if (t.serie % SERIE_VITA === 0 && t.vite < VITE) { t.vite += 1; t.viteRese += 1; }
  } else { t.sbagliati += 1; t.serie = 0; t.vite -= 1; if (!g.trucco) t.accuse += 1; }
  t.migliore = Math.max(t.migliore, t.serie);
  return t;
}

export const finita = (s) => s.vite <= 0 || s.indice >= GRAFICI;

/**
 * I punti veri di una partita, dalle sole mosse: partita = { mosse: [[['x', 'y', …], rimasto 0-1], …] }, una voce per grafico.
 * Lancia un errore se le mosse sono impossibili (zone inesistenti, tocchi dopo la fine, partita non finita).
 */
export function punteggio(partita, seme) {
  if (!partita || typeof partita !== 'object' || !Array.isArray(partita.mosse)) throw new Error('mosse mancanti');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  if (!partita.mosse.length || partita.mosse.length > GRAFICI) throw new Error('numero di mosse non valido');
  const p = preparaPartita(seme);
  let s = nuovoStato();
  partita.mosse.forEach((m, k) => {
    if (finita(s)) throw new Error('partita già finita');
    if (!Array.isArray(m) || m.length !== 2 || !Array.isArray(m[0]) || !m[0].length || m[0].length > 9) throw new Error('mossa non valida');
    const [tocchi, rimasto] = m, g = p.grafici[k];
    if (typeof rimasto !== 'number' || !(rimasto >= 0 && rimasto <= 1)) throw new Error('tempo non valido');
    let esito = '';
    tocchi.forEach((z, i) => {
      if (typeof z !== 'string') throw new Error('tocco non valido');
      if (esito === 'giusto' || esito === 'perso') throw new Error('tocco dopo la risposta');
      esito = tocca(g, z, tocchi.slice(0, i)).esito;
    });
    if (esito !== 'giusto' && esito !== 'perso') throw new Error('grafico senza risposta');
    if (tocchi.at(-1) === '-' && rimasto !== 0) throw new Error('tempo scaduto con tempo rimasto');
    s = segna(s, g, esito === 'giusto', tocchi.length, rimasto);
  });
  if (!finita(s)) throw new Error('partita non finita');
  return s.punti;
}

// ---------------------------------------------------------------- premi

export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Prima partita', come: 'Finisci una partita' },
  primo: { icona: '🎯', nome: 'Dito infallibile', come: '6 grafici risolti al primo tocco' },
  lampo: { icona: '⚡', nome: 'Occhio svelto', come: '5 risposte in fretta nella stessa partita' },
  onesti: { icona: '🤝', nome: 'Giudice giusto', come: 'Riconosci tutti i grafici onesti, almeno tre, senza false accuse' },
  serie: { icona: '🔥', nome: 'Otto di fila', come: '8 grafici giusti di fila' },
  trucchi: { icona: '🃏', nome: 'Smontatrucchi', come: 'Scopri 8 trucchi diversi in una partita' },
  finale: { icona: '📐', nome: 'Squadra e righello', come: 'Tutti giusti i quattro grafici dell\'ultimo livello' },
  dodici: { icona: '🐙', nome: 'Dodici su dodici', come: 'Nessun errore in tutta la partita' },
};

export function medaglieGuadagnate(s) {
  const m = ['prima'];
  if (s.primi >= 6) m.push('primo');
  if (s.lampi >= 5) m.push('lampo');
  if (s.indice >= GRAFICI && s.onesti >= 3 && s.onestiGiusti === s.onesti) m.push('onesti');
  if (s.migliore >= 8) m.push('serie');
  if (s.trucchi.length >= 8) m.push('trucchi');
  if (s.finali >= 4) m.push('finale');
  if (s.giusti === GRAFICI) m.push('dodici');
  return m;
}

export const TITOLI = [[0, 'Lettore di titoli'], [60, 'Guardiano degli assi'], [130, 'Smaschera-torte'], [200, 'Statistico di quartiere'], [290, 'Polpo con il righello']];
export const LIVELLI = ['', 'Livello 1: trucchi da manuale', 'Livello 2: trucchi da esperti', 'Livello 3: trucchi sottili'];

export function testoCondivisione(s) {
  return `Ho smascherato ${s.giusti} grafici su ${s.indice} a «Il grafico bugiardo» del Polpo civico: ${s.punti} punti. Tu il trucco lo vedi?`;
}
