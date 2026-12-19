// Notte di spoglio: le regole del gioco, senza disegno, così si possono provare (e la classifica può rifare i conti).
// Sei scrutatore: apri la scheda e la mandi nella pila giusta (chi è stato votato, nulla, bianca) o al presidente
// quando il dubbio è vero. Ogni tanto due schede escono attaccate: se non le stacchi, una si perde. A fine pacco
// c'è il verbale: le schede devono essere tante quanti i votanti, e il segretario qualche volta copia male un numero.
// Liste, candidati e Comuni sono inventati; i casi e le regole sono veri (src/casi.js).

import { CASI, FONTI } from './casi.js';
import { caso } from '../../comune/premi.js';

export { CASI, FONTI };
export const CASO = Object.fromEntries(CASI.map((c) => [c.id, c]));

export const VITE = 4;
export const PUNTI_LIVELLO = [0, 10, 15, 20];  // per quanto è difficile il caso
export const LAMPO = 0.6;                      // «occhio svelto»: rispondi con più del 60% del tempo ancora da usare
export const BONUS_LAMPO = 5;
export const BONUS_SERIE = 5;                  // dalla terza giusta di fila
export const BONUS_DUBBIO = 10;                // scheda dubbia mandata al presidente
export const PUNTI_DIFENDIBILE = 10;           // scheda dubbia decisa da solo, in modo difendibile
export const BONUS_STACCO = 10;                // due schede attaccate, separate
export const COSTO_STACCO = 3;                 // hai provato a staccare una scheda sola
export const PUNTI_VERBALE = 20;               // il conto torna e lo firmi
export const PUNTI_RICONTO = 30;               // il conto non torna e te ne accorgi
export const COSTO_VERBALE = 10;               // verbale sbagliato
export const BONUS_IMMACOLATO = 25;            // pacco senza un errore, verbale compreso
export const SECONDI_VERBALE = 15;

/** I simboli delle liste: solo cose di casa, tutte nello stesso colore. */
export const SIMBOLI = ['teiera', 'bicicletta', 'ombrello', 'sedia', 'sveglia', 'chiave', 'innaffiatoio', 'scarpa'];
export const NOME_SIMBOLO = { teiera: 'Teiera', bicicletta: 'Bicicletta', ombrello: 'Ombrello', sedia: 'Sedia', sveglia: 'Sveglia', chiave: 'Chiave', innaffiatoio: 'Innaffiatoio', scarpa: 'Scarpa' };
const DONNE = ['Ada', 'Eva', 'Ida', 'Lia', 'Pia', 'Zoe', 'Mia', 'Isa'];
const UOMINI = ['Ugo', 'Ivo', 'Leo', 'Pio', 'Tito', 'Ciro', 'Elio', 'Nino'];
const COGNOMI = ['Mestoloni', 'Bottonelli', 'Spugnoni', 'Sgabelli', 'Cuscinoni', 'Zerbinelli', 'Calzettoni', 'Imbutini', 'Rubinelli', 'Pantofoli',
  'Lampadari', 'Scolapia', 'Frullini', 'Cassettoni', 'Tegamini', 'Padelloni', 'Ventagli', 'Mollettoni', 'Stendini', 'Righelli', 'Gomitoli', 'Grattugi'];
const NON_CANDIDATI = ['Barattoli', 'Fustelli', 'Gessetti', 'Caraffini'];

/** I quattro pacchi della notte. */
export const PACCHI = [
  { tipo: 'A', paese: 'Borgo Cucchiaio', abitanti: 3100, secondi: 12, ora: '23:10', preferenze: 1,
    regole: ['Tre liste, ognuna con il suo sindaco: la croce su uno dei due vale per tutti e due.', 'Si può scrivere una sola preferenza.'] },
  { tipo: 'M', paese: 'Montepentola', abitanti: 9400, secondi: 11, ora: '00:20', preferenze: 2,
    regole: ['Due preferenze, ma a una donna e a un uomo della stessa lista.', 'Il voto disgiunto (sindaco di uno, lista di un altro) qui non si può.'] },
  { tipo: 'G', paese: 'Castel Tovaglia', abitanti: 41000, secondi: 13, ora: '01:40', preferenze: 2,
    regole: ['Ora le pile sono dei sindaci: guarda a quale sindaco va il voto.', 'Sopra 15.000 abitanti il voto disgiunto vale.'] },
  { tipo: 'R', paese: 'Referendum', abitanti: 0, secondi: 8, ora: '02:50', preferenze: 0,
    regole: ['Solo due risposte, SÌ e NO, ma meno tempo: 8 secondi a scheda.', 'Occhio al retro: senza bollo o senza firma la scheda è nulla.'] },
];
export const QUESITO = 'Volete voi che sia abrogato l\'articolo 12 della legge inventata sulle sedie pieghevoli?';
export const LIVELLI = ['', 'Pacco 1: si comincia piano', 'Pacco 2: arrivano le preferenze', 'Pacco 3: il voto disgiunto', 'Pacco 4: referendum, di corsa'];

// ---------------------------------------------------------------- la partita dal seme

const mescola = (a, rnd) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const uno = (a, rnd) => a[Math.floor(rnd() * a.length)];

/** Un cognome con un errore che non lo fa confondere: una doppia persa, o una lettera raddoppiata. */
export function storpia(cognome) {
  const d = cognome.match(/([bcdfglmnprstvz])\1/);
  if (d) return cognome.slice(0, d.index) + cognome.slice(d.index + 1);
  const m = cognome.slice(2).match(/[lnrt]/);
  const k = m.index + 2;
  return cognome.slice(0, k) + cognome[k] + cognome.slice(k);
}

/** I casi di un pacco, dal più semplice; poi il caso li mescola. */
function ricetta(tipo, rnd, usati) {
  const nuovo = (lista) => { const liberi = lista.filter((x) => !usati.has(x)); const x = uno(liberi.length ? liberi : lista, rnd); usati.add(x); return x; };
  if (tipo === 'A') return [...['lista', 'sindaco'], ...mescola(['bianca', nuovo(['due-sindaci', 'due-liste']), nuovo(['tratto', 'doppia-croce']), 'pref', 'fuori'], rnd), nuovo(['entrambi', 'solo-pref', 'due-pref-piccolo'])];
  const autentica = ['retro', 'senza-bollo', 'senza-firma'], dubbi = ['cancellata', 'sconosciuto', 'sgorbio'];
  if (tipo === 'M') {
    const valide = ['ortografia', 'titolo', 'pref-altra', 'numero-croce', 'due-liste-pref', 'segnetto', 'obliqua', 'cerchio', 'prevalente', 'solo-pref'];
    return [uno(['lista', 'pref', 'entrambi'], rnd), ...mescola(['disgiunto-piccolo', nuovo(['due-pref-stesso', 'due-pref-diverso']), nuovo(['sei-forte', 'ok']), nuovo(autentica), 'bianca', nuovo(dubbi),
      nuovo(valide), nuovo(valide), nuovo(['cavallo', 'trasversale', 'pref-casa-sbagliata', 'due-croci-incrociate', 'numero-solo'])], rnd)];
  }
  if (tipo === 'G') {
    const valide = ['pref', 'solo-pref', 'due-liste-pref', 'pref-altra', 'numero-croce', 'due-pref-diverso', 'ortografia', 'segnetto', 'entrambi'];
    const strani = ['sindaco-due-liste', 'sindaco-lambisce', 'disgiunto-pref'];
    return [uno(['lista', 'sindaco-grande'], rnd), ...mescola(['disgiunto-grande', nuovo(strani), nuovo(strani), nuovo(dubbi.filter((x) => x !== 'sgorbio')), nuovo(['due-sindaci', 'due-liste']),
      nuovo(['pref-casa-sbagliata', 'numero-solo', 'ok', ...autentica]), nuovo(valide), nuovo(valide), rnd() < 0.6 ? 'bianca' : nuovo(['tratto', 'doppia-croce'])], rnd)];
  }
  return ['r-croce', 'r-croce', ...mescola(['r-croce', 'r-bianca', 'r-due', 'r-cambiata', uno(['r-ricalco', 'r-segnetto'], rnd), uno(['r-tratto', 'r-doppia', 'r-fuori'], rnd), uno(['r-firmata', 'r-retro'], rnd), uno(['r-senza-bollo', 'r-senza-firma'], rnd)], rnd)];
}

/** Il sindaco di una lista (indice): uno a uno nei Comuni piccoli, due liste a testa in quelli grandi. */
export const sindacoDi = (tipo, l) => (tipo === 'G' ? Math.floor(l / 2) : l);
const pilaDi = (tipo, l) => (tipo === 'G' ? `s${sindacoDi(tipo, l)}` : `l${l}`);

/** Una scheda: i segni sulla carta (dove e quali) e la pila giusta. */
function scheda(id, tipo, liste, rnd) {
  const c = CASO[id];
  if (!c || !c.tipi.includes(tipo)) throw new Error(`caso ${id} non adatto al pacco ${tipo}`);
  const s = { caso: id, segni: [], bollo: true, firma: true, j: Math.floor(rnd() * 1e6) };
  const metti = (t, su, txt) => s.segni.push(txt === undefined ? { t, su } : { t, su, txt });
  let voto;
  if (tipo === 'R') {
    const a = rnd() < 0.5 ? 'si' : 'no', b = a === 'si' ? 'no' : 'si';
    voto = a; s.L = a; s.O = b;
    const A = ['risposta', a], B = ['risposta', b];
    if (id === 'r-due') { metti('croce', A); metti('croce', B); }
    else if (id === 'r-tratto') metti('tratto', A);
    else if (id === 'r-doppia') metti('doppia', A);
    else if (id === 'r-fuori') metti('sborda', A);
    else if (id === 'r-cambiata') { metti('cancellata', B); metti('croce', A); }
    else if (id === 'r-ricalco') { metti('croce', A); metti('pallida', B); }
    else if (id === 'r-segnetto') { metti('croce', A); metti('segnetto', B); }
    else if (id === 'r-firmata') { metti('croce', A); metti('testo', ['margine'], `${uno([...DONNE, ...UOMINI], rnd)} ${uno(NON_CANDIDATI, rnd)}`); }
    else if (id === 'r-retro') { metti('croce', A); metti('croce', ['retro']); }
    else if (id !== 'r-bianca') metti('croce', A);
  } else {
    const L = Math.floor(rnd() * liste.length);
    const altre = liste.map((_, i) => i).filter((i) => sindacoDi(tipo, i) !== sindacoDi(tipo, L));
    let O = uno(altre, rnd);
    voto = pilaDi(tipo, L); s.L = L; s.O = O;
    const S = sindacoDi(tipo, L);
    const sim = (i) => ['simbolo', i], sin = (i) => ['sindaco', sindacoDi(tipo, i)], riga = (i, n = 0) => ['riga', i, n];
    const cand = (i, k) => liste[i].candidati[k], chi = (i) => uno(liste[i].candidati, rnd);
    const nome = (p) => `${p.nome} ${p.cognome}`;
    const vicina = () => { O = L === 0 ? 1 : L === liste.length - 1 ? L - 1 : uno([L - 1, L + 1], rnd); s.O = O; return Math.min(L, O); };
    switch (id) {
      case 'lista': metti('croce', sim(L)); break;
      case 'sindaco': case 'sindaco-grande': metti('croce', sin(L)); break;
      case 'entrambi': metti('croce', sim(L)); metti('croce', sin(L)); break;
      case 'bianca': break;
      case 'due-sindaci': metti('croce', sin(L)); metti('croce', sin(O)); break;
      case 'due-liste': metti('croce', sim(L)); metti('croce', sim(O)); break;
      case 'tratto': metti('tratto', sim(L)); break;
      case 'doppia-croce': metti('doppia', sim(L)); break;
      case 'fuori': metti('croce', ['spazio', L]); break;
      case 'pref': metti('croce', sim(L)); metti('testo', riga(L), chi(L).cognome); break;
      case 'solo-pref': metti('testo', riga(L), chi(L).cognome); break;
      case 'due-liste-pref': metti('croce', sim(L)); metti('croce', sim(O)); metti('testo', riga(L), chi(L).cognome); break;
      case 'ortografia': metti('croce', sim(L)); metti('testo', riga(L), storpia(chi(L).cognome)); break;
      case 'titolo': { const p = chi(L); metti('croce', sim(L)); metti('testo', riga(L), `${p.sesso === 'f' ? 'dott.ssa' : 'dott.'} ${p.cognome}`); break; }
      case 'pref-altra': metti('croce', sim(L)); if (tipo === 'G') metti('croce', sin(L)); metti('testo', riga(tipo === 'G' || rnd() < 0.5 ? O : L), chi(O).cognome); break;
      case 'numero-croce': metti('croce', sim(L)); metti('testo', riga(L), String(1 + Math.floor(rnd() * 9))); break;
      case 'numero-solo': metti('testo', riga(L), String(1 + Math.floor(rnd() * 9))); break;
      case 'disgiunto-piccolo': metti('croce', sin(L)); metti('croce', sim(O)); break;
      case 'disgiunto-grande': metti('croce', sin(L)); metti('croce', sim(O)); break;
      case 'disgiunto-pref': metti('croce', sin(L)); metti('testo', riga(O), chi(O).cognome); break;
      case 'sindaco-due-liste': metti('croce', sin(L)); metti('croce', sim(L)); metti('croce', sim(O)); break;
      case 'sindaco-lambisce': metti('lambisce', ['sindaco', S]); break;
      case 'pref-casa-sbagliata': metti('testo', riga(O), chi(L).cognome); break;
      case 'due-croci-incrociate': metti('croce', sim(L)); metti('croce', sim(O)); metti('testo', riga(O), chi(L).cognome); break;
      case 'sei-forte': metti('croce', sim(L)); metti('testo', riga(L), chi(L).cognome); metti('testo', riga(L, 1), 'sei forte!'); break;
      case 'ok': metti('croce', sim(L)); metti('testo', riga(L), uno(['OK', 'SI'], rnd)); break;
      case 'retro': metti('croce', sim(L)); metti('croce', ['retro']); break;
      case 'senza-bollo': case 'senza-firma': metti('croce', sim(L)); break;
      case 'cavallo': metti('croce', ['confine', vicina()]); break;
      case 'trasversale': metti('trasversale', ['confine', vicina()]); break;
      case 'prevalente': vicina(); metti('grande', ['simbolo', L, O > L ? 1 : -1]); break;
      case 'segnetto': metti('croce', sim(L)); metti('segnetto', sim(O)); break;
      case 'obliqua': metti('croce', sim(L)); metti('obliqua', riga(L)); break;
      case 'cerchio': metti('cerchio', ['spazio', L]); break;
      case 'due-pref-piccolo': metti('croce', sim(L)); metti('testo', riga(L), cand(L, 0).cognome); metti('testo', riga(L, 1), cand(L, 1).cognome); break;
      case 'due-pref-stesso': metti('croce', sim(L)); metti('testo', riga(L), nome(cand(L, 1))); metti('testo', riga(L, 1), nome(cand(L, 2))); break;
      case 'due-pref-diverso': metti('croce', sim(L)); metti('testo', riga(L), nome(cand(L, 0))); metti('testo', riga(L, 1), nome(cand(L, 1))); break;
      case 'cancellata': metti('cancellata', sim(O)); metti('croce', sim(L)); break;
      case 'sconosciuto': metti('croce', sim(L)); metti('testo', riga(L), uno(NON_CANDIDATI, rnd)); break;
      case 'sgorbio': metti('doppia', sin(L)); metti('sgorbio', riga(L)); break;
      default: throw new Error(`caso ${id} senza disegno`);
    }
  }
  if (id.endsWith('senza-bollo')) s.bollo = false;
  if (id.endsWith('senza-firma')) s.firma = false;
  s.pila = c.pila === 'voto' ? voto : c.pila;
  s.ammesse = (c.ammesse || []).map((x) => (x === 'voto' ? voto : x));
  return s;
}

/**
 * La partita dal seme: quattro pacchi. In ogni pacco una o due schede escono con un'altra attaccata dietro
 * (doppia: true; la scheda nascosta è la successiva) e qualche volta il segretario copia male un numero nel verbale.
 */
export function preparaPartita(seme) {
  const rnd = caso(`${seme}-spoglio`);
  const simboli = mescola(SIMBOLI, rnd), usati = new Set();
  const sviste = [false, rnd() < 0.5, rnd() < 0.5, rnd() < 0.5];
  if (!sviste.some(Boolean)) sviste[1 + Math.floor(rnd() * 3)] = true;
  let quale = 0;
  return PACCHI.map((P, n) => {
    const cognomi = mescola(COGNOMI, rnd), donne = mescola(DONNE, rnd), uomini = mescola(UOMINI, rnd);
    const persona = (sesso) => ({ nome: (sesso === 'f' ? donne : uomini).pop() || uno(sesso === 'f' ? DONNE : UOMINI, rnd), cognome: cognomi.pop(), sesso });
    const quante = P.tipo === 'R' ? 0 : P.tipo === 'G' ? 4 : 3;
    const liste = Array.from({ length: quante }, () => ({ simbolo: simboli[quale++ % simboli.length], candidati: [persona('f'), persona('m'), ...(P.tipo === 'M' ? [persona('m')] : [])] }));
    const sindaci = Array.from({ length: P.tipo === 'G' ? 2 : quante }, (_, i) => persona((i + n) % 2 ? 'm' : 'f'));
    const schede = ricetta(P.tipo, rnd, usati).map((id) => scheda(id, P.tipo, liste, rnd));
    const doppie = new Set([3 + Math.floor(rnd() * 3)]);
    if (n === 3) doppie.add(7);
    schede.forEach((s, i) => { s.doppia = doppie.has(i); });
    const pile = [...(P.tipo === 'R' ? ['si', 'no'] : P.tipo === 'G' ? ['s0', 's1'] : ['l0', 'l1', 'l2']), 'nulla', 'bianca', 'contestata'];
    return { ...P, numero: n + 1, liste, sindaci, schede, pile, votanti: schede.length, svista: sviste[n] ? { r: rnd(), su: rnd() < 0.5 } : null };
  });
}

// ---------------------------------------------------------------- lo stato e le mosse

const pileVuote = (pacco) => Object.fromEntries(pacco.pile.map((p) => [p, 0]));

export function nuovoStato(partita) {
  return { p: 0, i: 0, fase: 'scheda', punti: 0, vite: VITE, serie: 0, migliore: 0, giuste: 0, sbagliate: 0, prudenti: 0, difendibili: 0, viste: 0, lampi: 0,
    dubbi: 0, stacchi: 0, perse: 0, verbali: 0, sviste: 0, immacolati: 0, disgiunti: 0, pile: pileVuote(partita[0]), macchie: 0, mancanti: 0 };
}

export const finita = (s) => s.fase === 'fine';
export const schedaOra = (partita, s) => (s.fase === 'scheda' ? partita[s.p].schede[s.i] : null);

/** Che risposta è: giusta, difendibile (scheda davvero dubbia), prudente (chiesto al presidente senza bisogno), sbagliata, tempo. */
export function giudica(sch, pila) {
  if (pila === '-') return 'tempo';
  if (pila === sch.pila) return 'giusta';
  if (sch.ammesse.includes(pila)) return 'difendibile';
  if (pila === 'contestata') return 'prudente';
  return 'sbagliata';
}

/**
 * Una scheda assegnata: [pila o '-', frazione di tempo rimasta 0-1, 1 se hai staccato]. La scheda finisce sempre nella
 * pila giusta (se sbagli la corregge il presidente); se due erano attaccate e non le hai staccate, la seconda si perde.
 */
export function assegna(partita, s, [pila, rimasto, stacca]) {
  const pacco = partita[s.p], sch = pacco.schede[s.i], c = CASO[sch.caso];
  const t = { ...s, pile: { ...s.pile } };
  const esito = giudica(sch, pila);
  let punti = 0;
  if (stacca) {
    if (sch.doppia) { punti += BONUS_STACCO; t.stacchi += 1; } else punti -= COSTO_STACCO;
  }
  t.viste += 1;
  if (esito === 'giusta' || esito === 'difendibile') {
    t.serie += 1;
    if (esito === 'giusta') {
      t.giuste += 1;
      punti += PUNTI_LIVELLO[c.liv] + (sch.pila === 'contestata' ? BONUS_DUBBIO : 0);
      if (sch.pila === 'contestata') t.dubbi += 1;
      if (sch.caso.startsWith('disgiunto')) t.disgiunti += 1;
    } else { t.difendibili += 1; punti += PUNTI_DIFENDIBILE; }
    if (rimasto >= LAMPO) { t.lampi += 1; punti += BONUS_LAMPO; }
    if (t.serie >= 3) punti += BONUS_SERIE;
  } else if (esito === 'prudente') t.prudenti += 1;
  else { t.sbagliate += 1; t.serie = 0; t.vite -= 1; t.macchie += 1; }
  t.migliore = Math.max(t.migliore, t.serie);
  t.pile[esito === 'difendibile' ? pila : sch.pila] += 1;
  const persa = sch.doppia && !stacca;
  if (persa) { t.perse += 1; t.mancanti += 1; t.macchie += 1; }
  t.i += persa ? 2 : 1;
  punti = Math.max(punti, -t.punti);
  t.punti += punti;
  if (t.vite <= 0) t.fase = 'fine';
  else if (t.i >= pacco.schede.length) t.fase = 'verbale';
  return { stato: t, esito, punti };
}

/** Il verbale del pacco come l'ha copiato il segretario: una cifra per pila, i votanti, e se il conto torna davvero. */
export function verbale(partita, s) {
  const pacco = partita[s.p];
  const righe = pacco.pile.map((p) => ({ pila: p, n: s.pile[p], vera: s.pile[p] }));
  let svista = null;
  if (pacco.svista && !s.mancanti) { // se manca già una scheda il segretario copia bene: i due errori non si annullano mai
    const piene = righe.filter((r) => r.n > 0);
    svista = piene[Math.floor(pacco.svista.r * piene.length)];
    svista.n += pacco.svista.su ? 1 : -1;
  }
  const totale = righe.reduce((a, r) => a + r.n, 0);
  return { righe, votanti: pacco.votanti, totale, quadra: totale === pacco.votanti, svista, mancanti: s.mancanti };
}

/** Il verbale deciso: ['firma' | 'riconta' | '-']. */
export function decidi(partita, s, scelta) {
  const v = verbale(partita, s), t = { ...s };
  const ok = (scelta === 'firma' && v.quadra) || (scelta === 'riconta' && !v.quadra);
  let punti = 0, immacolato = false, vita = false;
  if (ok) {
    t.verbali += 1;
    punti += v.quadra ? PUNTI_VERBALE : PUNTI_RICONTO;
    if (v.svista) t.sviste += 1;
    if (!t.macchie) { immacolato = true; t.immacolati += 1; punti += BONUS_IMMACOLATO; }
    if (t.vite < VITE) { t.vite += 1; vita = true; }
  } else if (scelta !== '-') punti -= COSTO_VERBALE;
  punti = Math.max(punti, -t.punti);
  t.punti += punti;
  if (t.p + 1 >= partita.length) t.fase = 'fine';
  else { t.p += 1; t.i = 0; t.fase = 'scheda'; t.pile = pileVuote(partita[t.p]); t.macchie = 0; t.mancanti = 0; }
  t.completa = t.fase === 'fine';
  return { stato: t, ok, punti, immacolato, vita, verbale: v };
}

/**
 * I punti veri di una partita, dalle sole mosse: partita = { mosse: [[pila, rimasto, 0|1] | ['firma'|'riconta'|'-v'], ...] }.
 * Lancia un errore se le mosse sono impossibili o se la partita non è finita.
 */
export function punteggio(dati, seme) {
  if (!dati || typeof dati !== 'object' || !Array.isArray(dati.mosse)) throw new Error('mosse mancanti');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  if (!dati.mosse.length || dati.mosse.length > 60) throw new Error('numero di mosse non valido');
  const partita = preparaPartita(seme);
  let s = nuovoStato(partita);
  for (const m of dati.mosse) {
    if (!Array.isArray(m)) throw new Error('mossa non valida');
    if (finita(s)) throw new Error('partita già finita');
    if (s.fase === 'verbale') {
      if (m.length !== 1 || !['firma', 'riconta', '-v'].includes(m[0])) throw new Error('qui serviva il verbale');
      s = decidi(partita, s, m[0] === '-v' ? '-' : m[0]).stato;
    } else {
      const [pila, rimasto, stacca] = m;
      if (m.length !== 3 || (pila !== '-' && !partita[s.p].pile.includes(pila))) throw new Error('pila non valida');
      if (typeof rimasto !== 'number' || !(rimasto >= 0 && rimasto <= 1) || (pila === '-' && rimasto !== 0)) throw new Error('tempo non valido');
      if (stacca !== 0 && stacca !== 1) throw new Error('stacco non valido');
      s = assegna(partita, s, m).stato;
    }
  }
  if (!finita(s)) throw new Error('partita non finita');
  return s.punti;
}

// ---------------------------------------------------------------- parole

export const abitanti = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Il nome di una pila del pacco. */
export function nomePila(pacco, pila) {
  if (pila === 'si') return 'SÌ';
  if (pila === 'no') return 'NO';
  if (pila === 'nulla') return 'Nulla';
  if (pila === 'bianca') return 'Bianca';
  if (pila === 'contestata') return 'Presidente';
  if (pila[0] === 'l') return NOME_SIMBOLO[pacco.liste[+pila[1]].simbolo];
  const s = pacco.sindaci[+pila[1]];
  return `${s.nome} ${s.cognome}`;
}

/** Cosa c'è sulla scheda, in parole: per chi usa un lettore di schermo. */
export function descrivi(pacco, sch) {
  const lista = (i) => `lista ${NOME_SIMBOLO[pacco.liste[i].simbolo]}`;
  const sind = (i) => `${pacco.sindaci[i].nome} ${pacco.sindaci[i].cognome}`;
  const dove = ([k, i]) => ({ simbolo: () => `sul simbolo della ${lista(i)}`, sindaco: () => `sul nome del sindaco ${sind(i)}`, spazio: () => `nel riquadro della ${lista(i)}, fuori dal simbolo`,
    riga: () => `sulle righe delle preferenze della ${lista(i)}`, risposta: () => `sul ${i === 'si' ? 'SÌ' : 'NO'}`, retro: () => 'sul retro della scheda', margine: () => 'sul margine',
    confine: () => `sulla linea fra ${lista(i)} e ${lista(i + 1)}` }[k]());
  const frasi = sch.segni.map((g) => {
    if (g.t === 'testo') return `scritto «${g.txt}» ${dove(g.su)}`;
    if (g.t === 'trasversale') return `una sola riga che attraversa i riquadri della ${lista(g.su[1])} e della ${lista(g.su[1] + 1)}`;
    if (g.t === 'grande') return `una croce grande quasi tutta ${dove(g.su)}, che sfiora il riquadro vicino`;
    const come = { croce: 'croce', tratto: 'un solo tratto', doppia: 'due croci una sull\'altra', sborda: 'croce un po\' fuori', cancellata: 'croce cancellata con uno scarabocchio', pallida: 'impronta molto pallida di una croce',
      segnetto: 'un segnetto appena accennato', obliqua: 'una riga obliqua', cerchio: 'un cerchio', sgorbio: 'uno scarabocchio che sembra una lettera', lambisce: 'croce che sfiora il simbolo sotto,' }[g.t];
    return `${come} ${dove(g.su)}`;
  });
  const retro = `Retro: ${sch.bollo ? 'bollo presente' : 'manca il bollo'}, ${sch.firma ? 'firma presente' : 'manca la firma'}.`;
  return `${frasi.length ? `${frasi.join('; ')}.` : 'Nessun segno.'} ${retro}`.replace(/^./, (x) => x.toUpperCase());
}

/** La fonte di un caso: titolo breve, pagina e collegamento alla pagina del documento ufficiale. */
export function fonte(c, tipo = '') {
  const f = FONTI[c.doc], pag = tipo === 'G' && c.pagG ? c.pagG : c.pag;
  return { titolo: f.breve, pagina: pag, url: `${f.url}#page=${pag}`, norma: c.norma };
}

// ---------------------------------------------------------------- premi

export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Primo seggio', come: 'Finisci una partita' },
  alba: { icona: '🌅', nome: 'Fino all\'alba', come: 'Arriva in fondo a tutti e quattro i pacchi' },
  attaccate: { icona: '🧻', nome: 'Dita asciutte', come: 'Stacca tutte le schede attaccate e arriva in fondo' },
  segretario: { icona: '🧮', nome: 'Il conto non torna', come: 'Scopri una svista del segretario nel verbale' },
  presidente: { icona: '⚖️', nome: 'Il dubbio giusto', come: 'Manda al presidente le due schede davvero dubbie' },
  disgiunto: { icona: '🔀', nome: 'Due Comuni, due regole', come: 'Riconosci il voto disgiunto sotto e sopra 15.000 abitanti' },
  serie: { icona: '🔥', nome: 'Quindici di fila', come: '15 schede giuste di fila' },
  immacolato: { icona: '🐙', nome: 'Verbale immacolato', come: 'Tre pacchi senza un errore nella stessa partita' },
};

export function medaglieGuadagnate(s) {
  const m = ['prima'];
  if (s.completa) m.push('alba');
  if (s.completa && !s.perse) m.push('attaccate');
  if (s.sviste >= 1) m.push('segretario');
  if (s.dubbi >= 2) m.push('presidente');
  if (s.disgiunti >= 2) m.push('disgiunto');
  if (s.migliore >= 15) m.push('serie');
  if (s.immacolati >= 3) m.push('immacolato');
  return m;
}

export const TITOLI = [[0, 'Elettore curioso'], [100, 'Scrutatore di riserva'], [300, 'Scrutatore'], [550, 'Segretario di seggio'], [750, 'Presidente di seggio'], [950, 'Polpo delle urne']];

export function testoCondivisione(s) {
  return `Ho spogliato ${s.viste} schede a «Notte di spoglio» del Polpo civico: ${s.giuste} assegnate bene, ${s.punti} punti. Sai dire quando un voto è nullo?`;
}
