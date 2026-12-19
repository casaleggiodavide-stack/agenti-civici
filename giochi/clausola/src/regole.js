// Scritto in piccolo: le regole del gioco, senza disegno, così si possono provare (e la classifica può rifare i conti).
// Cinque contratti inventati. Il testo si legge solo sotto la lente: cerchia in rosso le clausole che non valgono
// prima che la penna arrivi alla firma. Cerchiare una clausola regolare costa punti e fa avanzare la penna.
// Il tempo è un quadrante da 0 (contratto appena arrivato) a 1000 (firmato), in numeri interi: i punti non
// dipendono dalla velocità dello schermo né dal tempo in più di chi ha il movimento ridotto.

import { CLAUSOLE, CONTRATTI } from './clausole.js';
import { caso } from '../../comune/premi.js';

export { CLAUSOLE, CONTRATTI };

export const QUADRANTE = 1000;
export const ERRORE = 120;                  // di quanto salta avanti la penna se cerchi una clausola regolare
export const MACCHIA = 150;                 // di quanto torna indietro ogni cinque giuste di fila
export const SERIE_MACCHIA = 5;
export const PUNTI_CLAUSOLA = [10, 15, 20]; // per difficoltà della clausola
export const BONUS_SERIE = 5;               // dalla terza giusta di fila
export const FALSO = 10;                    // punti persi per una clausola regolare cerchiata
export const PULITO = 20;                   // tutte le trappole e nessun falso allarme
export const BONUS_TEMPO = 20;              // in più, se è pulito: per il tempo rimasto (in proporzione)

// Un contratto per livello. trappole: quante (min, max); liv: difficoltà ammesse; mostra: il Polpo dice quante sono.
export const LIVELLI = [
  { nome: 'Contratto 1: si comincia piano', clausole: 5, trappole: [2, 2], liv: [1], oneste: [1, 2], secondi: 50, mostra: true, postilla: false },
  { nome: 'Contratto 2: più righe', clausole: 6, trappole: [2, 3], liv: [1, 2], oneste: [1, 2], secondi: 55, mostra: true, postilla: false },
  { nome: 'Contratto 3: quante sono? Non te lo dico', clausole: 7, trappole: [2, 4], liv: [1, 2, 3], oneste: [1, 2, 3], secondi: 60, mostra: false, postilla: true },
  { nome: 'Contratto 4: trappole sottili', clausole: 7, trappole: [2, 4], liv: [2, 3], oneste: [2, 3], secondi: 55, mostra: false, postilla: true },
  { nome: 'Contratto 5: firmi con la partita IVA', clausole: 7, trappole: [3, 4], liv: [1, 2, 3], oneste: [1, 2, 3], secondi: 55, mostra: false, postilla: true },
];
export const QUANTI = LIVELLI.length;

/** Che cosa dice la legge di ogni clausola da cerchiare. */
export const TIPI = {
  nulla: { timbro: 'NULLA', nome: 'Non vale', spiega: 'La legge la vieta o la toglie di mezzo: non ti vincola, nemmeno se hai firmato.' },
  vessatoria: { timbro: 'VESSATORIA', nome: 'Si presume vessatoria', spiega: 'È nell\'elenco dell\'art. 33 del Codice del consumo: si presume vessatoria, e quindi nulla, salvo che l\'azienda provi il contrario, per esempio che l\'avete trattata insieme.' },
  firma: { timbro: 'FIRMA A PARTE', nome: 'Vale solo se firmata a parte', spiega: 'È nell\'elenco dell\'art. 1341 del codice civile: in un modulo già pronto vale solo con una seconda firma proprio su quella clausola. Qui la seconda firma non c\'è.' },
};

export const trappola = (i, mazzo = CLAUSOLE) => !!mazzo[i]?.esito;
const mescola = (v, rnd) => { const a = [...v]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** I cinque contratti della partita, dal seme. Le scelte del giocatore non li cambiano: la classifica può rifarli uguali. */
export function preparaPartita(seme, mazzo = CLAUSOLE, tipi = CONTRATTI) {
  const rnd = caso(`${seme}-clausola`);
  const ids = Object.keys(tipi);
  const primo = mescola(ids.filter((t) => tipi[t].facile), rnd)[0];
  const ultimo = mescola(ids.filter((t) => tipi[t].partitaIva), rnd)[0];
  const mezzo = mescola(ids.filter((t) => t !== primo && !tipi[t].partitaIva), rnd).slice(0, QUANTI - 2);
  const ordine = [primo, ...mezzo, ultimo];
  const usate = new Set(), temiPresi = new Set();
  const contratti = ordine.map((tipo, k) => {
    const L = LIVELLI[k];
    const nT = L.trappole[0] + Math.floor(rnd() * (L.trappole[1] - L.trappole[0] + 1));
    const adatte = mescola(mazzo.map((_, i) => i).filter((i) => mazzo[i].tipi.includes(tipo) && !usate.has(i)), rnd);
    const temi = new Set(), scelte = [];
    const prendi = (quante, va) => {
      // prima le difficoltà del livello su temi nuovi, poi si allarga: il contratto si riempie sempre
      for (const passo of [0, 1, 2]) {
        for (const i of adatte) {
          if (quante <= 0) return;
          if (scelte.includes(i) || temi.has(mazzo[i].tema) || !va(i, passo)) continue;
          scelte.push(i); temi.add(mazzo[i].tema); quante -= 1;
        }
      }
      if (quante > 0) throw new Error(`mazzo troppo piccolo per ${tipo}`);
    };
    prendi(nT, (i, p) => trappola(i, mazzo) && (p === 2 || L.liv.includes(mazzo[i].liv)) && (p >= 1 || !temiPresi.has(mazzo[i].tema)));
    for (const i of scelte) temiPresi.add(mazzo[i].tema);
    prendi(L.clausole - nT, (i, p) => !trappola(i, mazzo) && (p >= 1 || L.oneste.includes(mazzo[i].liv)));
    for (const i of scelte) usate.add(i);
    const clausole = mescola(scelte, rnd);
    // la postilla con l'asterisco, in fondo: spesso è lì la trappola, ma non sempre
    let postilla = -1;
    if (L.postilla && rnd() < 0.7) {
      const vuoiTrappola = rnd() < 0.7;
      const j = clausole.findIndex((i) => trappola(i, mazzo) === vuoiTrappola);
      if (j >= 0) { clausole.push(clausole.splice(j, 1)[0]); postilla = clausole.length - 1; }
    }
    return { tipo, livello: k, clausole, postilla, trappole: nT, secondi: L.secondi };
  });
  return { contratti };
}

export function nuovoStato() {
  return { punti: 0, contratto: 0, cerchiate: [], salto: 0, ultimo: 0, serie: 0, migliore: 0, prese: 0, sfuggite: 0, falsi: 0, puliti: 0, postille: 0, sottili: 0, firma: 0, macchie: 0 };
}

/** Dove è la penna al tempo t del quadrante, contando i salti avanti (errori) e indietro (macchie). */
export const penna = (s, t) => Math.max(0, t + s.salto);
export const finita = (s) => s.contratto >= QUANTI;
export const rimaste = (s, p, mazzo = CLAUSOLE) => p.contratti[s.contratto].clausole.filter((i, pos) => trappola(i, mazzo) && !s.cerchiate.includes(pos)).length;

/** I punti di una trappola cerchiata. La postilla vale doppio. */
export const puntiClausola = (liv, serie, postilla) => (PUNTI_CLAUSOLA[liv - 1] + (serie >= 3 ? BONUS_SERIE : 0)) * (postilla ? 2 : 1);

/** Cerchia la clausola in posizione pos al tempo t. Restituisce [nuovo stato, giusto?]. */
export function cerchia(s, p, pos, t, mazzo = CLAUSOLE) {
  if (finita(s)) throw new Error('partita già finita');
  const c = p.contratti[s.contratto];
  if (!Number.isInteger(pos) || pos < 0 || pos >= c.clausole.length) throw new Error('clausola non valida');
  if (s.cerchiate.includes(pos)) throw new Error('clausola già cerchiata');
  if (!Number.isInteger(t) || t < s.ultimo || t < 1) throw new Error('tempo non valido');
  if (penna(s, t) >= QUADRANTE) throw new Error('contratto già firmato');
  const x = mazzo[c.clausole[pos]];
  const n = { ...s, cerchiate: [...s.cerchiate, pos], ultimo: t };
  if (!x.esito) {
    n.falsi += 1; n.serie = 0; n.salto += ERRORE; n.punti = Math.max(0, n.punti - FALSO);
    return [n, false];
  }
  n.serie += 1; n.prese += 1; n.migliore = Math.max(n.migliore, n.serie);
  n.punti += puntiClausola(x.liv, n.serie, pos === c.postilla);
  if (pos === c.postilla) n.postille += 1;
  if (x.liv === 3) n.sottili += 1;
  if (x.esito === 'firma') n.firma += 1;
  if (n.serie % SERIE_MACCHIA === 0) { n.macchie += 1; n.salto -= Math.min(MACCHIA, penna(n, t)); } // la penna si macchia e torna indietro
  return [n, true];
}

/** Cosa hai preso, cosa ti è sfuggito, dove hai cerchiato per niente, nel contratto in corso. */
export function esiti(s, p, mazzo = CLAUSOLE) {
  return p.contratti[s.contratto].clausole.map((i, pos) => {
    const t = trappola(i, mazzo), c = s.cerchiate.includes(pos);
    return { i, pos, esito: t ? (c ? 'presa' : 'sfuggita') : c ? 'falso' : 'regolare' };
  });
}

/** Firma: il contratto si chiude al tempo t (o perché la penna è arrivata). Restituisce [nuovo stato, resoconto]. */
export function firma(s, p, t, mazzo = CLAUSOLE) {
  if (finita(s)) throw new Error('partita già finita');
  if (!Number.isInteger(t) || t < s.ultimo || t < 0) throw new Error('tempo non valido');
  const e = esiti(s, p, mazzo);
  const sfuggite = e.filter((x) => x.esito === 'sfuggita').length, falsi = e.filter((x) => x.esito === 'falso').length;
  const pulito = !sfuggite && !falsi;
  const rimasto = Math.max(0, QUADRANTE - penna(s, t)) / QUADRANTE;
  const bonus = pulito ? PULITO + Math.round(Math.min(1, rimasto) * BONUS_TEMPO) : 0;
  const n = { ...s, punti: s.punti + bonus, sfuggite: s.sfuggite + sfuggite, puliti: s.puliti + (pulito ? 1 : 0),
    serie: sfuggite ? 0 : s.serie, contratto: s.contratto + 1, cerchiate: [], salto: 0, ultimo: 0 };
  return [n, { esiti: e, pulito, bonus, sfuggite, falsi, prese: e.filter((x) => x.esito === 'presa').length, rimasto }];
}

/**
 * I punti veri di una partita, dalle sole mosse: partita = { mosse: [ per contratto: [[posizione, t], …, ['f', t]] ] }.
 * «f» chiude il contratto, firmato da te o dalla penna. Lancia un errore se le mosse sono impossibili o la partita non è finita.
 */
export function punteggio(partita, seme, mazzo = CLAUSOLE, tipi = CONTRATTI) {
  if (!partita || typeof partita !== 'object' || !Array.isArray(partita.mosse)) throw new Error('mosse mancanti');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  if (partita.mosse.length !== QUANTI) throw new Error('partita non finita');
  const p = preparaPartita(seme, mazzo, tipi);
  let s = nuovoStato();
  for (const contratto of partita.mosse) {
    if (!Array.isArray(contratto) || !contratto.length || contratto.length > 12) throw new Error('mosse non valide');
    contratto.forEach((m, k) => {
      if (!Array.isArray(m) || m.length !== 2) throw new Error('mossa non valida');
      const ultima = k === contratto.length - 1;
      if ((m[0] === 'f') !== ultima) throw new Error('la firma va alla fine del contratto');
      if (ultima) { if (m[1] > QUADRANTE * 3) throw new Error('tempo non valido'); [s] = firma(s, p, m[1], mazzo); } else [s] = cerchia(s, p, m[0], m[1], mazzo);
    });
  }
  return s.punti;
}

// ---------------------------------------------------------------- premi

export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Prima firma', come: 'Finisci una partita' },
  pulito: { icona: '📄', nome: 'Contratto pulito', come: 'Tutte le trappole di un contratto e nessun falso allarme' },
  postilla: { icona: '✱', nome: 'L\'asterisco', come: 'Trova una trappola nella postilla' },
  serie: { icona: '🔥', nome: 'Otto di fila', come: '8 clausole giuste di fila' },
  sottile: { icona: '🔍', nome: 'Occhio di lince', come: '4 trappole sottili nella stessa partita' },
  seconda: { icona: '🖋️', nome: 'La seconda firma', come: '3 clausole che valgono solo se firmate a parte' },
  onesta: { icona: '⚖️', nome: 'Giudice giusto', come: 'Nessuna clausola regolare cerchiata e almeno 10 trappole prese' },
  cinque: { icona: '🐙', nome: 'Cinque su cinque', come: 'Tutti e cinque i contratti puliti' },
};

export function medaglieGuadagnate(s) {
  const m = ['prima'];
  if (s.puliti >= 1) m.push('pulito');
  if (s.postille >= 1) m.push('postilla');
  if (s.migliore >= 8) m.push('serie');
  if (s.sottili >= 4) m.push('sottile');
  if (s.firma >= 3) m.push('seconda');
  if (s.falsi === 0 && s.prese >= 10) m.push('onesta');
  if (s.puliti >= QUANTI) m.push('cinque');
  return m;
}

export const TITOLI = [[0, 'Firma senza leggere'], [60, 'Lettore di corsa'], [140, 'Occhio alle postille'], [230, 'Terrore dei moduli'], [320, 'Polpo con la lente']];

export function testoCondivisione(s) {
  const tot = s.prese + s.sfuggite;
  return `Ho cerchiato ${s.prese} clausole scorrette su ${tot} a «Scritto in piccolo» del Polpo civico: ${s.punti} punti. Tu leggi prima di firmare?`;
}
