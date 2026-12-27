// Polpopoli: le regole del paese, senza disegno, così si possono provare.
// I conti sono quelli di «Sindaco per un mandato» (../../sindaco/src/regole.js), usati come sono: dieci semestri, due richieste
// per semestre, le borse e le regole vere dei bilanci. Qui si aggiunge il paese:
//   - una pianta con quattro quartieri; ogni richiesta pagata «cade» in un quartiere (dove sta la scuola, il ponte, la piazza)
//     oppure sei tu a scegliere dove comincia (il nido, i lampioni, il vigile);
//   - ogni quartiere ha la sua cura, da 0 a 100: sale con quello che ci fai, scende da sola a ogni semestre;
//   - il tempo: un semestre per ogni giorno vero (i primi due subito). Chi salta un giorno non perde niente: li ritrova;
//   - a fine mandato il paese resta come l'hai lasciato, e il mandato dopo riparte da lì.
// Il motore grafico (web/scena.js) disegna soltanto: tutto quello che conta sta qui e si rifà dalle mosse.

import { PER_ID, TURNI, EQUILIBRIO, preparaPartita, nuovoStato, chiudi, attesa, indicatori } from '../../sindaco/src/regole.js';

export { TURNI, EQUILIBRIO };

// ---------------------------------------------------------------- la pianta

// 14 colonne per 10 righe. # strada, = ponte, ~ torrente, c casa, . prato, T alberi, L lotto libero,
// M municipio, P piazza, B biblioteca, E scuola elementare, X cimitero, G parco giochi, S scuola media, N piscina
export const PIANTA = [
  'Tcc.#cBcL~.cT.',
  'cXc.#MPPc~.cc.',
  '#########=####',
  'cEc.#cc.c~Lc.T',
  'ccGL#c.cc~.cc.',
  '.cc.#ccT.~T...',
  '#########~....',
  'c.cT#cScL~.T..',
  'Tc..#Ncc.~....',
  '.Tc.#c.cT~~~~~',
];
export const COLONNE = 14, RIGHE = 10;

export const QUARTIERI = {
  centro: { nome: 'Centro', dove: 'intorno alla piazza e al municipio' },
  borgo: { nome: 'Borgo vecchio', dove: 'a ovest, con la scuola elementare' },
  nuove: { nome: 'Case nuove', dove: 'a sud, con la scuola media e la piscina' },
  frazione: { nome: 'La frazione', dove: 'oltre il torrente, al di là del ponte' },
};
export const ORDINE_QUARTIERI = Object.keys(QUARTIERI);

/** Il quartiere di una casella; null per le strade grandi e il torrente. */
export function quartiereDi(c, r) {
  if (c < 0 || r < 0 || c >= COLONNE || r >= RIGHE) return null;
  if (c >= 10) return r === 9 ? null : 'frazione';
  if (c === 9 || c === 4) return null;
  if (c <= 3) return r === 2 || r === 6 ? null : 'borgo';
  if (r === 2 || r === 6) return null;
  return r <= 5 ? 'centro' : 'nuove';
}

/** Le caselle con un certo segno: [[colonna, riga], …]. */
export const caselle = (segno, quartiere = null) => PIANTA.flatMap((riga, r) => [...riga].map((s, c) => [s, c, r]))
  .filter(([s, c, r]) => s === segno && (!quartiere || quartiereDi(c, r) === quartiere)).map(([, c, r]) => [c, r]);

// Dove cade ogni richiesta. q: un quartiere, 'scelta' (lo scegli tu), 'tutti' (un po' a ciascuno) o null (solo conti).
// in: il segno del posto sulla pianta, o una casella di strada [colonna, riga]; per chi sceglie, il lotto libero del quartiere.
export const LUOGHI = {
  frana: { q: 'frazione', in: [11, 2] }, buche: { q: 'centro', in: [6, 2] }, tetto: { q: 'borgo', in: 'E' }, ponte: { q: 'frazione', in: [9, 2] },
  fosso: { q: 'centro', in: 'P' }, lampioni: { q: 'scelta' }, palestra: { q: 'nuove', in: 'S' }, piscina: { q: 'nuove', in: 'N' },
  cimitero: { q: 'borgo', in: 'X' }, rampe: { q: 'scelta' }, giochi: { q: 'borgo', in: 'G' }, caldaia: { q: 'centro', in: 'M' },
  nidobando: { q: 'scelta', nuovo: 'nido' }, scuolabando: { q: 'borgo', in: 'E' }, piazzabando: { q: 'centro', in: 'P' }, digitalebando: { q: 'tutti', in: 'M' },
  nido: { q: 'scelta' }, mensa: { q: 'nuove', in: 'S' }, scuolabus: { q: 'frazione', in: [12, 2] }, anziani: { q: 'scelta' },
  geometra: { q: 'tutti', in: 'M' }, vigile: { q: 'scelta' }, biblioteca: { q: 'centro', in: 'B' }, anagrafe: { q: 'tutti', in: 'M' },
  programmata: { q: 'scelta' }, verde: { q: 'scelta' }, luminarie: { q: 'scelta' }, estate: { q: 'scelta' }, centri: { q: 'scelta' }, sport: { q: 'scelta' },
  riscossione: { q: 'tutti', in: 'M' }, vecchiomutuo: { q: null }, sentenza: { q: null }, bollette: { q: null }, nubifragio: { q: null },
  cornicione: { q: 'centro', in: 'M' }, sostegno: { q: 'borgo', in: 'E' }, contratto: { q: null },
};
export const serveDove = (id) => LUOGHI[id]?.q === 'scelta';

/** La casella in cui disegnare una richiesta pagata nel quartiere q. */
export function casellaDi(id, q) {
  const l = LUOGHI[id];
  if (Array.isArray(l?.in)) return l.in;
  if (typeof l?.in === 'string') return caselle(l.in)[0];
  return caselle('L', q)[0] || null;
}

// ---------------------------------------------------------------- la cura dei quartieri

export const CURA_INIZIALE = 50;
export const CALO = 3.5;          // ogni semestre un quartiere di cui non ti occupi perde cura
export const RESA = 1.5;          // quanto rende una richiesta nel suo quartiere, per ogni punto di servizi e manutenzione
export const RESA_TUTTI = 0.5;    // le richieste che servono tutto il paese: un po' a ciascuno
export const RINVIO = 3;          // rinviare un lavoro che peggiora toglie cura al suo quartiere
export const PER_QUARTIERE = 5;   // punti a semestre per ogni quartiere con la cura almeno a 45
export const FINALE_QUARTIERI = 2; // a fine mandato conta il quartiere messo peggio, due punti per ogni punto di cura
export const DIMENTICATO = 30;    // sotto, il quartiere si fa sentire

const fra = (x, a, b) => Math.min(b, Math.max(a, x));
const r1 = (x) => Math.round(x * 10) / 10;
/** Quanto pesa una richiesta per il quartiere in cui cade. */
export const pesoDi = (id) => { const x = PER_ID[id]; return Math.max(0, x.s) + Math.max(0, x.m) + 0.5 * Math.max(0, x.f); };

/** Il seme di un mandato di Polpopoli: mai una data né «b-», che in Sindaco sono la partita breve. */
export const semePaese = (coda) => `p${String(coda).replace(/[^a-z0-9]/g, '').slice(0, 10) || '0'}`;

/** Un paese nuovo. eredita: il paese alla fine del mandato prima (restano le opere finite e, attenuata, la cura dei quartieri). */
export function nuovoPaese(seme, eredita = null) {
  const p = preparaPartita(String(seme));
  if (p.turni !== TURNI) throw new Error('seme non valido per un mandato intero');
  if (eredita) { p.nome = eredita.p.nome; p.abitanti = eredita.p.abitanti; } // è lo stesso paese: cambiano solo le richieste
  const cura = Object.fromEntries(ORDINE_QUARTIERI.map((q) => [q, eredita ? Math.round(0.6 * eredita.cura[q] + 0.4 * CURA_INIZIALE) : CURA_INIZIALE]));
  const opere = eredita ? eredita.opere.filter((o) => o.resta).map((o) => ({ ...o, da: -1, fine: 0 })) : [];
  return { seme: String(seme), p, s: nuovoStato(p), cura, opere, puntiQ: 0, storia: [], mosse: [], dove: [], mandato: (eredita?.mandato || 0) + 1 };
}

export const finito = (paese) => paese.s.finito;
export const totale = (paese) => paese.s.punti + paese.puntiQ;
export const curaMinima = (paese) => Math.min(...Object.values(paese.cura));

/**
 * Chiude un semestre. mossa: come in Sindaco, una lettera per richiesta («ia», «cn»). dove: per ogni richiesta il quartiere
 * scelto, se la richiesta lo chiede ed è pagata; altrimenti ''. Restituisce { paese, notizie, guadagno, guadagnoQ }.
 */
export function chiudiSemestre(paese, mossa, dove = []) {
  if (finito(paese)) throw new Error('mandato già finito');
  const { p, s } = paese, lettere = String(mossa).replace(/\d$/, '');
  s.carte.forEach((c, i) => {
    const pagata = lettere[i] && lettere[i] !== 'n', scelta = dove[i] || '';
    if (pagata && serveDove(c.id) && !QUARTIERI[scelta]) throw new Error(`manca il quartiere per ${c.id}`);
    if (scelta && !(pagata && serveDove(c.id))) throw new Error(`quartiere fuori posto per ${c.id}`);
  });
  const r = chiudi(p, s, mossa); // lancia un errore se la mossa è impossibile
  const cura = { ...paese.cura }, opere = paese.opere.map((o) => ({ ...o })), notizie = [...r.notizie];
  s.carte.forEach((c, i) => {
    const f = lettere[i], l = LUOGHI[c.id] || { q: null }, x = PER_ID[c.id];
    if (f === 'n') { if (x.rinvio === 'peggiora' && QUARTIERI[l.q]) cura[l.q] = r1(cura[l.q] - RINVIO); return; }
    const q = l.q === 'scelta' ? dove[i] : l.q, peso = pesoDi(c.id);
    if (q === 'tutti') for (const k of ORDINE_QUARTIERI) cura[k] = r1(cura[k] + peso * RESA_TUTTI);
    else if (QUARTIERI[q]) cura[q] = r1(cura[q] + peso * RESA);
    if (q && peso > 0) {
      const dopo = x.tipo === 'inv' ? attesa(s, c.id) : 1;
      opere.push({ id: c.id, q: q === 'tutti' ? 'centro' : q, da: s.turno, fine: s.turno + dopo, resta: x.tipo === 'inv' });
    }
  });
  for (const k of ORDINE_QUARTIERI) cura[k] = fra(Math.round(cura[k] - CALO), 0, 100); // numeri interi: quello che vedi è quello che conta
  const bene = ORDINE_QUARTIERI.filter((k) => cura[k] >= EQUILIBRIO).length;
  let guadagnoQ = r.stato.dissesto ? 0 : PER_QUARTIERE * bene;
  if (r.stato.finito && !r.stato.dissesto) guadagnoQ += FINALE_QUARTIERI * Math.round(Math.min(...Object.values(cura)));
  for (const k of ORDINE_QUARTIERI) {
    if (cura[k] < DIMENTICATO && paese.cura[k] >= DIMENTICATO) notizie.push({ tipo: 'quartiere', tono: 'no', e: '📣', testo: `${QUARTIERI[k].nome}: «Qui non si vede nessuno da un pezzo».` });
    else if (cura[k] >= 60 && paese.cura[k] < 60) notizie.push({ tipo: 'quartiere', tono: 'si', e: '🏡', testo: `${QUARTIERI[k].nome}: si vede che qualcuno se ne occupa.` });
  }
  const nuovo = { ...paese, s: r.stato, cura, opere, puntiQ: paese.puntiQ + guadagnoQ, mosse: [...paese.mosse, String(mossa)], dove: [...paese.dove, s.carte.map((_, i) => dove[i] || '')],
    storia: [...paese.storia, { cura: { ...cura }, ind: indicatori(r.stato) }] };
  return { paese: nuovo, notizie, guadagno: r.guadagno, guadagnoQ, premio: r.premio };
}

/** Le opere in corso (cantieri) e quelle finite, al semestre di adesso. */
export const cantieri = (paese) => paese.opere.filter((o) => o.fine > paese.s.turno && !paese.s.finito);
export const finite = (paese) => paese.opere.filter((o) => o.fine <= paese.s.turno || paese.s.finito);

/** I punti veri di un mandato, dalle sole mosse: partita = { mosse: ['ia', …], dove: [['', 'borgo'], …] }. */
export function punteggio(partita, seme, eredita = null) {
  if (!partita || !Array.isArray(partita.mosse) || !Array.isArray(partita.dove) || partita.mosse.length !== partita.dove.length) throw new Error('mosse mancanti');
  let paese = nuovoPaese(seme, eredita);
  partita.mosse.forEach((m, i) => { paese = chiudiSemestre(paese, m, partita.dove[i]).paese; });
  if (!finito(paese)) throw new Error('mandato non finito');
  return totale(paese);
}

// ---------------------------------------------------------------- il tempo e il salvataggio

export const SUBITO = 2; // semestri aperti il primo giorno: il primo anno
const giorno = (d) => Date.parse(`${d}T00:00:00Z`);
export const giorniFra = (a, b) => Math.round((giorno(b) - giorno(a)) / 864e5);

/** Quanti semestri puoi giocare adesso: i primi due subito, poi uno per ogni giorno passato dall'inizio del mandato. */
export function disponibili(inizio, oggi, giocati, senzaAttesa = false) {
  if (senzaAttesa) return TURNI - giocati;
  const aperti = Math.min(TURNI, SUBITO + Math.max(0, giorniFra(inizio, oggi) || 0));
  return Math.max(0, aperti - giocati);
}

/** Un salvataggio nuovo. Sta in poco spazio: i semi e le mosse; il paese si rifà rigiocandole. */
export const salvataggioNuovo = (seme, oggi) => ({ v: 1, mandati: [{ seme: String(seme), inizio: oggi, mosse: [], dove: [] }] });

/** Dal salvataggio al paese: rigioca tutti i mandati, uno sull'eredità dell'altro. Restituisce { paese, passati: [{ punti, mandato }] }. */
export function daSalvataggio(x) {
  if (!x || x.v !== 1 || !Array.isArray(x.mandati) || !x.mandati.length || x.mandati.length > 50) throw new Error('salvataggio non valido');
  let paese = null;
  const passati = [];
  x.mandati.forEach((m, k) => {
    if (typeof m.seme !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(m.inizio) || !Array.isArray(m.mosse) || !Array.isArray(m.dove)) throw new Error('mandato non valido');
    if (paese && !finito(paese)) throw new Error('mandato precedente non finito');
    if (paese) passati.push({ mandato: paese.mandato, punti: totale(paese), cura: curaMinima(paese) });
    paese = nuovoPaese(m.seme, paese);
    m.mosse.forEach((mossa, i) => { paese = chiudiSemestre(paese, mossa, m.dove[i]).paese; });
    if (k < x.mandati.length - 1 && !finito(paese)) throw new Error('mandato precedente non finito');
  });
  return { paese, passati };
}

/** Aggiunge un semestre giocato all'ultimo mandato, o apre un mandato nuovo. */
export function conSemestre(x, mossa, dove) {
  const m = x.mandati[x.mandati.length - 1];
  return { ...x, mandati: [...x.mandati.slice(0, -1), { ...m, mosse: [...m.mosse, mossa], dove: [...m.dove, dove] }] };
}
export const conMandato = (x, seme, oggi) => ({ ...x, mandati: [...x.mandati, { seme: String(seme), inizio: oggi, mosse: [], dove: [] }] });

/** Il codice del paese, per portarlo su un altro dispositivo: solo lettere e cifre. */
export function codice(x) {
  const t = JSON.stringify(x), b = typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(t))) : Buffer.from(t, 'utf8').toString('base64');
  return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function daCodice(c) {
  const b = String(c).trim().replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]{20,20000}$/.test(b)) throw new Error('codice non valido');
  const t = typeof atob === 'function' ? decodeURIComponent(escape(atob(b))) : Buffer.from(b, 'base64').toString('utf8');
  const x = JSON.parse(t);
  daSalvataggio(x); // lancia un errore se le mosse non stanno in piedi
  return x;
}

// ---------------------------------------------------------------- premi

export const TITOLI = [[0, 'Paese in attesa'], [450, 'Paese che tira avanti'], [850, 'Paese curato'], [1150, 'Paese che funziona'], [1380, 'Paese dove nessuno resta indietro']];

export const MEDAGLIE = {
  prima: { icona: '🎗️', nome: 'Primo mandato', come: 'Arriva alla fine di un mandato' },
  nessuno: { icona: '🧭', nome: 'Nessuno resta indietro', come: 'Finisci un mandato con tutti e quattro i quartieri almeno a 45' },
  frazione: { icona: '🌉', nome: 'Oltre il ponte', come: 'Finisci un mandato con La frazione a 60 o più' },
  cantieri: { icona: '🏗️', nome: 'Cantieri chiusi', come: 'Otto opere finite in un mandato' },
  equilibrio: { icona: '⚖️', nome: 'Paese in equilibrio', come: 'Conti, servizi, manutenzione e fiducia almeno a 45 a fine mandato' },
  secondo: { icona: '🗳️', nome: 'Rieletto', come: 'Finisci un secondo mandato nello stesso paese' },
};

export function medaglieGuadagnate(paese) {
  if (!finito(paese) || paese.s.dissesto) return [];
  const m = ['prima'], v = indicatori(paese.s);
  if (curaMinima(paese) >= EQUILIBRIO) m.push('nessuno');
  if (paese.cura.frazione >= 60) m.push('frazione');
  if (paese.opere.filter((o) => o.resta && o.da >= 0).length >= 8) m.push('cantieri');
  if (Math.min(v.c, v.s, v.m, v.f) >= EQUILIBRIO) m.push('equilibrio');
  if (paese.mandato >= 2) m.push('secondo');
  return m;
}

export function testoCondivisione(paese) {
  const q = ORDINE_QUARTIERI.map((k) => `${QUARTIERI[k].nome} ${Math.round(paese.cura[k])}`).join(', ');
  if (paese.s.dissesto) return `${paese.p.nome} è finito in dissesto a Polpopoli, il paese del Polpo civico. Tu ci arrivi in fondo?`;
  return `Ho governato ${paese.p.nome} per un mandato a Polpopoli: ${totale(paese)} punti. I quartieri: ${q}. E il tuo paese come sta?`;
}
