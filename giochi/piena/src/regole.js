// Allerta: la piena (la versione viva di «Allerta: cosa fai adesso?»): le regole del gioco, senza disegno, così si possono provare e rifare dalle mosse.
// Un quartiere sulle due rive di un fiume. Prima venti secondi in tempo di pace per prepararsi; poi il fiume sale e
// l'acqua arriva dove il terreno è più basso. Otto persone hanno idee proprie, buone e cattive: ferma quelle sbagliate,
// lascia fare quelle giuste, manda ai piani alti chi è rimasto al piano terra. Le cose si ricomprano, le persone no.
// Le regole di comportamento sono quelle di «Allerta: cosa fai adesso?» (../../allerta/src/scenari.js), già lette sulle
// pagine della Protezione Civile; qui non se ne aggiungono. L'acqua del gioco NON è un modello idraulico: sale secondo
// l'altezza del terreno della pianta, uguale per tutti con lo stesso seme. Il tempo va a passi fissi di un decimo di secondo.

import { REGOLE, FONTI, LETTO } from '../../allerta/src/scenari.js';
import { caso } from '../../comune/premi.js';

export { REGOLE, FONTI, LETTO };

export const PASSI = 10;            // passi al secondo
export const VITE = 5;              // i salvagenti del Polpo
export const PACE = 200;            // venti secondi per prepararsi
export const DURATA = 900;          // novanta secondi di piena
export const SALITA = 0.78;         // a che punto della piena l'acqua arriva al massimo
export const PICCO = 5.3;           // fin dove sale l'acqua (le quote vanno da 0 a 9)
export const LAVORO = 45;           // quanto dura un preparativo: in venti secondi ce ne stanno quattro su cinque
export const PENSA = 38;            // quanto resta il fumetto prima che la persona parta
export const CALMA = 1.5;           // «più tempo»: tutto va più piano
export const PASSO_CASELLA = 7;     // passi di tempo per attraversare una casella
export const RESTA = 60;            // quanto resta una persona dove non dovrebbe
export const PUNTI = { preparativo: 5, fermata: 15, buona: 10, fermataBuona: -5, sbaglio: -10, soccorso: -20, salvo: 15, tutti: 25, zaino: 10, serie: 5 };

// ---------------------------------------------------------------- la pianta
// 12 colonne per 9 righe. ~ fiume, a argine, = ponte, # strada, u sottopasso, c casa, g casa con garage e cantina,
// P palazzo con ascensore, p parcheggio, . prato, T alberi, A area di attesa, M municipio
export const PIANTA = [
  'T.AA.c#c.T.T',
  '.cc.#c#cc.M.',
  '####P###u###',
  'cgp.#c.gc.pc',
  'aaaaaa#aaaaa',
  '~~~~~~=~~~~~',
  'aaaaaa#aaaaa',
  'c.gp#cPc.gcT',
  '.c..#.c.A..T',
];
// l'altezza del terreno, casella per casella: l'acqua arriva quando il suo livello raggiunge la quota
export const QUOTE = [
  '999999999999',
  '887788888888',
  '666666662666',
  '443444434434',
  '333333433333',
  '000000400000',
  '333333433333',
  '443344444344',
  '667777788888',
];
export const COLONNE = 12, RIGHE = 9;
export const segno = (c, r) => PIANTA[r]?.[c] || '';
export const caselle = (s) => PIANTA.flatMap((riga, r) => [...riga].map((x, c) => [x, c, r])).filter(([x]) => s.includes(x)).map(([, c, r]) => [c, r]);
const STRADA = '#up';

// ---------------------------------------------------------------- persone, idee, preparativi

// casa: la casella di casa; lento: quanto ci mette a muoversi (Ada cammina piano finché non la segnali al Comune)
export const PERSONE = [
  { id: 'marta', nome: 'Marta', casa: [1, 3], lento: 1 }, { id: 'leo', nome: 'Leo', casa: [5, 3], lento: 1 },
  { id: 'ada', nome: 'Ada', casa: [7, 3], lento: 1.7 }, { id: 'gino', nome: 'Gino', casa: [2, 7], lento: 1 },
  { id: 'irene', nome: 'Irene', casa: [6, 7], lento: 1 }, { id: 'sami', nome: 'Sami', casa: [9, 7], lento: 1 },
  { id: 'bruna', nome: 'Bruna', casa: [4, 2], lento: 1 }, { id: 'tito', nome: 'Tito', casa: [5, 0], lento: 1 },
];

// va: dove porta l'idea (un segno della pianta, 'cantina', 'alto' o '' se resta dov'è); serve: il segno che deve avere la casa
export const IDEE = {
  auto: { icona: '🚗', testo: 'Sposto l\'auto!', regola: 'all-auto', buona: false, va: 'p', peso: 3 },
  cantina: { icona: '📦', testo: 'Salvo le cose in cantina!', regola: 'all-cantina', buona: false, va: 'cantina', serve: 'g', peso: 3 },
  ascensore: { icona: '🛗', testo: 'Prendo l\'ascensore', regola: 'all-ascensore', buona: false, va: 'fermo', serve: 'P', peso: 3 },
  ponte: { icona: '📸', testo: 'Guardo la piena dal ponte!', regola: 'all-ponte', buona: false, va: '=', peso: 3 },
  sottopasso: { icona: '🚶', testo: 'Taglio dal sottopasso', regola: 'all-ponte', buona: false, va: 'u', peso: 2 },
  telefono: { icona: '📱', testo: 'Chiamo tutti!', regola: 'all-telefono', buona: false, va: '', peso: 2 },
  sali: { icona: '⬆️', testo: 'Salgo di sopra', regola: 'all-sali', buona: true, va: 'alto', peso: 4 },
  gas: { icona: '🔥', testo: 'Chiudo il gas', regola: 'all-gas', buona: true, va: '', peso: 2 },
  luce: { icona: '⚡', testo: 'Stacco la luce', regola: 'all-luce', buona: 'asciutto', va: 'quadro', peso: 3 }, // giusta solo se in casa l'acqua non è entrata: con l'acqua dentro non si scende al quadro
  radio: { icona: '📻', testo: 'Sento cosa dice il Comune', regola: 'all-informati', buona: true, va: '', peso: 2 },
};

// in: la casella dove si tocca sulla pianta
export const PREPARATIVI = [
  { id: 'tombino', icona: '🕳️', nome: 'Segnala il tombino intasato', regola: 'pace-tombino', in: [4, 3], effetto: 'Sulle strade l\'acqua arriva più tardi.' },
  { id: 'cantina', icona: '📦', nome: 'Togli le cose di valore dalla cantina', regola: 'pace-cantina', in: [2, 7], effetto: 'Nessuno avrà voglia di scendere a salvare qualcosa.' },
  { id: 'assistenza', icona: '👵', nome: 'Segnala al Comune che Ada va aiutata', regola: 'pace-assistenza', in: [7, 3], effetto: 'Un volontario dà il braccio ad Ada: si muove come gli altri.' },
  { id: 'kit', icona: '🎒', nome: 'Prepara il kit di emergenza', regola: 'pace-kit', in: [5, 3], effetto: 'Documenti, torcia e radio a pile sono pronti.' },
  { id: 'piano', icona: '📍', nome: 'Leggi il Piano di protezione civile', regola: 'pace-attesa', in: [10, 1], effetto: 'Chi è fuori casa sa dove andare: torna in metà tempo.' },
];
export const TOMBINO = 0.7; // di quanto il tombino libero «alza» le strade

// ---------------------------------------------------------------- la partita

const fra = (x, a, b) => Math.min(b, Math.max(a, x));
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const uguali = (a, b) => a[0] === b[0] && a[1] === b[1];
export const quota = (c, r) => +QUOTE[r][c];

/** La partita dal seme: quando arriva ogni idea, a chi, e quale. */
export function preparaPartita(seme) {
  const r = caso(`${seme}-piena`);
  const pesca = (voci) => { let n = r() * voci.reduce((t, [, p]) => t + p, 0); for (const [v, p] of voci) { n -= p; if (n < 0) return v; } return voci[voci.length - 1][0]; };
  const ordine = PERSONE.map((_, i) => i);
  for (let i = ordine.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ordine[i], ordine[j]] = [ordine[j], ordine[i]]; }
  const eventi = [], volte = {};
  let t = 34, k = 0;
  while (t < DURATA * 0.9) {
    const chi = ordine[k % ordine.length], p = PERSONE[chi], casa = segno(...p.casa), bassa = quota(...p.casa) <= PICCO;
    const adatte = Object.entries(IDEE).filter(([id, x]) => (!x.serve || x.serve === casa) && (id !== 'sali' || bassa) && !(volte[`${chi}-${id}`]) && !(id === 'luce' && !bassa)).map(([id, x]) => [id, id === 'luce' && t > DURATA * 0.55 ? 9 : x.peso]); // con l'acqua in casa la tentazione della luce è più forte
    const idea = pesca(adatte);
    volte[`${chi}-${idea}`] = 1;
    eventi.push({ t: Math.round(t), chi, idea });
    t += 52 + r() * 24; k += 1;
  }
  return { seme: String(seme), eventi };
}

export function nuovoStato(partita, calma = false) {
  return { partita, calma, t: 0, fase: 'pace', prep: {}, lavoro: null, prossimo: 0, punti: 0, vite: VITE, serie: 0, migliore: 0,
    conta: { fermate: 0, buone: 0, sbagli: 0, soccorsi: 0, fermateBuone: 0, salvi: 0 }, fatti: [], comandi: [], regole: [],
    persone: PERSONE.map((p) => ({ id: p.id, cella: [...p.casa], liv: 0, idea: null, viaggio: null, fermo: 0, soccorso: false })) };
}

const lento = (s) => (s.calma ? CALMA : 1);
export const durataPace = (s) => Math.round(PACE * lento(s));
export const durataPiena = (s) => Math.round(DURATA * lento(s));
export const finita = (s) => s.fase === 'fine';
/** Il tempo della piena, da 0 a 1 (0 in tempo di pace). */
export const avanzamento = (s) => (s.fase === 'pace' ? 0 : fra((s.t - durataPace(s)) / durataPiena(s), 0, 1));
/** Il livello dell'acqua adesso: 1 nel letto del fiume, poi sale fino al picco e ci resta. */
export function livello(s) {
  const x = fra(avanzamento(s) / SALITA, 0, 1), dolce = x * x * (3 - 2 * x);
  return 1 + (PICCO - 1) * dolce;
}
/** La quota che conta per una casella a un certo piano: la cantina sta un gradino sotto, il piano alto è fuori dall'acqua. */
export function quotaDi(s, c, r, liv = 0) {
  if (liv >= 1) return 99;
  return quota(c, r) + (s.prep.tombino && STRADA.includes(segno(c, r)) ? TOMBINO : 0) - (liv < 0 ? 1 : 0);
}
export const allagata = (s, c, r, liv = 0) => s.fase !== 'pace' && segno(c, r) !== '~' && livello(s) >= quotaDi(s, c, r, liv);
/** Fra quanti passi l'acqua arriva a una casella (0 se c'è già, Infinity se non ci arriva). */
export function arrivo(s, c, r, liv = 0) {
  const q = quotaDi(s, c, r, liv);
  if (q > PICCO) return Infinity;
  const inizio = durataPace(s), d = durataPiena(s);
  for (let k = 0; k <= 100; k++) { const x = k / 100, dolce = x * x * (3 - 2 * x); if (1 + (PICCO - 1) * dolce >= q) return Math.max(0, Math.round(inizio + x * SALITA * d) - s.t); }
  return Infinity;
}
const persona = (id) => PERSONE.find((p) => p.id === id);
const passoDi = (s, p) => PASSO_CASELLA * lento(s) * (p.id === 'ada' && !s.prep.assistenza ? persona('ada').lento : 1);
/** È al sicuro: non ha avuto bisogno del salvagente e sta dove l'acqua non arriva. */
export const alSicuro = (s, p) => !p.soccorso && !p.viaggio && arrivo(s, p.cella[0], p.cella[1], p.liv) === Infinity;
/** L'idea è giusta adesso? «Stacco la luce» lo è solo se in casa l'acqua non è entrata. */
export const ideaBuona = (s, p, id) => (IDEE[id].buona === 'asciutto' ? !allagata(s, p.cella[0], p.cella[1], 0) : IDEE[id].buona);

function segna(s, tipo, extra = {}) { s.fatti.push({ t: s.t, tipo, ...extra }); }
function punti(s, n) { s.punti = Math.max(0, s.punti + n); }
function bene(s) { s.serie += 1; s.migliore = Math.max(s.migliore, s.serie); if (s.serie >= 3) punti(s, PUNTI.serie); }
function impara(s, regola) { if (!s.regole.includes(regola)) s.regole.push(regola); }
const copia = (s) => ({ ...s, prep: { ...s.prep }, conta: { ...s.conta }, fatti: [], comandi: s.comandi, regole: [...s.regole], persone: s.persone.map((p) => ({ ...p })) });

/**
 * Un comando del giocatore: { tipo: 'prep', id } in tempo di pace; { tipo: 'ferma', chi } per fermare un'idea;
 * { tipo: 'sicuro', chi } per mandare ai piani alti chi è in casa al piano terra. Lancia un errore se non si può.
 */
export function comanda(s0, cmd) {
  if (finita(s0)) throw new Error('partita finita');
  const s = copia(s0);
  s.comandi = [...s0.comandi, [s.t, cmd.tipo, cmd.tipo === 'prep' ? cmd.id : cmd.chi]];
  if (cmd.tipo === 'prep') {
    const x = PREPARATIVI.find((p) => p.id === cmd.id);
    if (s.fase !== 'pace' || !x) throw new Error('preparativo impossibile');
    if (s.prep[x.id] || s.lavoro) throw new Error(s.lavoro ? 'un preparativo alla volta' : 'già fatto');
    s.lavoro = { id: x.id, fine: s.t + Math.round(LAVORO * lento(s)) };
    return s;
  }
  const p = s.persone.find((q) => q.id === cmd.chi);
  if (!p || p.soccorso || s.fase !== 'piena') throw new Error('persona non disponibile');
  if (cmd.tipo === 'ferma') {
    if (!p.idea) throw new Error('nessuna idea da fermare');
    const x = IDEE[p.idea.id];
    if (p.idea.buona) { punti(s, PUNTI.fermataBuona); s.serie = 0; s.conta.fermateBuone += 1; segna(s, 'fermataBuona', { chi: p.id, idea: p.idea.id, regola: x.regola }); } else { punti(s, PUNTI.fermata); bene(s); s.conta.fermate += 1; segna(s, 'fermata', { chi: p.id, idea: p.idea.id, regola: x.regola }); }
    impara(s, x.regola);
    p.idea = null;
    return s;
  }
  if (cmd.tipo === 'sicuro') {
    if (p.idea || p.viaggio || p.fermo > s.t || p.liv !== 0 || !uguali(p.cella, persona(p.id).casa)) throw new Error('adesso non può salire');
    p.viaggio = { da: [...p.cella], a: [...p.cella], liv: 1, partenza: s.t, arrivo: s.t + Math.round(2 * passoDi(s, p)), poi: '' };
    impara(s, 'all-sali'); segna(s, 'sale', { chi: p.id });
    return s;
  }
  throw new Error('comando sconosciuto');
}

function soccorri(s, p, perche) {
  p.soccorso = true; p.idea = null; p.viaggio = null;
  s.vite -= 1; punti(s, PUNTI.soccorso); s.serie = 0; s.conta.soccorsi += 1;
  segna(s, 'soccorso', { chi: p.id, perche });
}

/** Un passo di tempo (un decimo di secondo). */
export function passo(s0) {
  if (finita(s0)) return s0;
  const s = copia(s0);
  s.t += 1;
  if (s.fase === 'pace') {
    if (s.lavoro && s.t >= s.lavoro.fine) { const x = PREPARATIVI.find((p) => p.id === s.lavoro.id); s.prep[x.id] = true; s.lavoro = null; punti(s, PUNTI.preparativo); impara(s, x.regola); segna(s, 'preparato', { id: x.id }); }
    if (s.t >= durataPace(s)) { s.fase = 'piena'; s.lavoro = null; segna(s, 'piena'); }
    return s;
  }
  const quando = (e) => durataPace(s) + Math.round(e.t * lento(s));
  // le idee che arrivano adesso
  while (s.prossimo < s.partita.eventi.length && quando(s.partita.eventi[s.prossimo]) <= s.t) {
    const e = s.partita.eventi[s.prossimo], p = s.persone[e.chi], x = IDEE[e.idea];
    s.prossimo += 1;
    const libera = !p.soccorso && !p.idea && !p.viaggio && p.fermo <= s.t && uguali(p.cella, PERSONE[e.chi].casa);
    if (!libera || (e.idea === 'cantina' && s.prep.cantina) || (x.va === 'alto' && p.liv !== 0) || (e.idea === 'cantina' && p.liv !== 0)) continue;
    p.idea = { id: e.idea, buona: ideaBuona(s, p, e.idea), agisce: s.t + Math.round(PENSA * lento(s)) };
    segna(s, 'idea', { chi: p.id, idea: e.idea });
  }
  for (const p of s.persone) {
    if (p.soccorso || s.vite <= 0) continue;
    const io = persona(p.id);
    // il fumetto è finito: la persona fa quello che aveva in mente
    if (p.idea && s.t >= p.idea.agisce) {
      const id = p.idea.id, x = IDEE[id], buona = p.idea.buona;
      p.idea = null;
      impara(s, x.regola);
      if (buona) { punti(s, PUNTI.buona); bene(s); s.conta.buone += 1; segna(s, 'buona', { chi: p.id, idea: id, regola: x.regola }); } else { punti(s, PUNTI.sbaglio); s.serie = 0; s.conta.sbagli += 1; segna(s, 'sbaglio', { chi: p.id, idea: id, regola: x.regola }); }
      if (x.va === 'alto') p.viaggio = { da: [...p.cella], a: [...p.cella], liv: 1, partenza: s.t, arrivo: s.t + Math.round(2 * passoDi(s, p)), poi: '' };
      else if (x.va === 'cantina') p.viaggio = { da: [...p.cella], a: [...p.cella], liv: -1, partenza: s.t, arrivo: s.t + Math.round(2 * passoDi(s, p)), poi: 'torna' };
      else if (x.va === 'quadro') { if (buona) p.fermo = s.t + Math.round(14 * lento(s)); else p.viaggio = { da: [...p.cella], a: [...p.cella], liv: 0, partenza: s.t, arrivo: s.t + Math.round(2 * passoDi(s, p)), poi: '' }; } else if (x.va === 'fermo') p.fermo = s.t + Math.round(RESTA * lento(s)); // chiusa in ascensore, al piano terra
      else if (x.va) {
        const meta = caselle(x.va).sort((a, b) => dist(a, p.cella) - dist(b, p.cella))[0];
        p.viaggio = { da: [...p.cella], a: meta, liv: 0, partenza: s.t, arrivo: s.t + Math.round(Math.max(1, dist(meta, p.cella)) * passoDi(s, p)), poi: 'torna' };
        p.liv = 0;
      } else if (id !== 'telefono') p.fermo = s.t + Math.round(14 * lento(s));
    }
    if (p.viaggio && s.t >= p.viaggio.arrivo) {
      const v = p.viaggio;
      p.cella = [...v.a]; p.liv = v.liv; p.viaggio = null;
      if (v.poi === 'torna') { p.fermo = s.t + Math.round(RESTA * lento(s)); p.torna = true; } else if (v.poi === 'casa') p.torna = false;
    }
    // chi era andato dove non doveva, dopo un po' torna a casa (al piano terra)
    if (p.torna && !p.viaggio && p.fermo <= s.t) {
      p.torna = false;
      const piu = (s.prep.piano ? 0.5 : 1) * passoDi(s, p);
      if (uguali(p.cella, io.casa)) { p.viaggio = { da: [...p.cella], a: [...io.casa], liv: 0, partenza: s.t, arrivo: s.t + Math.round(2 * piu), poi: '' }; } else p.viaggio = { da: [...p.cella], a: [...io.casa], liv: 0, partenza: s.t, arrivo: s.t + Math.round(dist(p.cella, io.casa) * piu), poi: '' };
    }
    // l'acqua è arrivata dove sta la persona: serve il salvagente
    if (!p.viaggio && allagata(s, p.cella[0], p.cella[1], p.liv)) soccorri(s, p, p.liv < 0 ? 'cantina' : uguali(p.cella, io.casa) ? 'terra' : 'fuori');
  }
  if (s.vite <= 0 || s.t >= durataPace(s) + durataPiena(s)) {
    s.fase = 'fine';
    if (s.vite > 0) {
      const salvi = s.persone.filter((p) => alSicuro(s, p)).length;
      s.conta.salvi = salvi;
      punti(s, salvi * PUNTI.salvo + (salvi === PERSONE.length ? PUNTI.tutti : 0) + (s.prep.kit ? PUNTI.zaino : 0));
    }
    segna(s, 'fine');
  }
  return s;
}

/**
 * Rigioca una partita dai comandi: partita = { comandi: [[passo, tipo, chi o id], …], calma: true|false }.
 * Restituisce lo stato finale; lancia un errore se un comando è impossibile o la partita non finisce.
 */
export function rigioca(partita, seme) {
  if (!partita || !Array.isArray(partita.comandi) || partita.comandi.length > 400) throw new Error('comandi mancanti');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  let s = nuovoStato(preparaPartita(seme), !!partita.calma), k = 0;
  const fine = durataPace(s) + durataPiena(s) + 1;
  while (!finita(s) && s.t <= fine) {
    while (k < partita.comandi.length && partita.comandi[k][0] <= s.t) {
      const [t, tipo, chi] = partita.comandi[k];
      if (!Number.isInteger(t) || t !== s.t) throw new Error('comando fuori tempo');
      s = comanda(s, tipo === 'prep' ? { tipo, id: chi } : { tipo, chi }); k += 1;
    }
    s = passo(s);
  }
  if (!finita(s) || k < partita.comandi.length) throw new Error('partita non finita');
  return s;
}
export const punteggio = (partita, seme) => rigioca(partita, seme).punti;

// ---------------------------------------------------------------- premi

export const MEDAGLIE = {
  prima: { icona: '🌧️', nome: 'Prima piena', come: 'Arriva alla fine di una piena' },
  tutti: { icona: '🛟', nome: 'Tutti all\'asciutto', come: 'Otto persone al sicuro e nessun salvagente usato' },
  pronti: { icona: '🎒', nome: 'In tempo di pace', come: 'Quattro preparativi fatti prima della piena' },
  occhio: { icona: '👀', nome: 'Occhio lungo', come: 'Ferma sei idee sbagliate senza fermarne una giusta' },
  fila: { icona: '🔥', nome: 'Otto di fila', come: 'Otto decisioni giuste di fila' },
  luce: { icona: '⚡', nome: 'Mani asciutte', come: 'Ferma chi vuole staccare la luce con l\'acqua già in casa' },
};

export function medaglieGuadagnate(s, { luceFermata = false } = {}) {
  if (!finita(s) || s.vite <= 0) return [];
  const m = ['prima'];
  if (s.conta.salvi === PERSONE.length && s.conta.soccorsi === 0) m.push('tutti');
  if (Object.keys(s.prep).length >= 4) m.push('pronti');
  if (s.conta.fermate >= 6 && s.conta.fermateBuone === 0) m.push('occhio');
  if (s.migliore >= 8) m.push('fila');
  if (luceFermata) m.push('luce');
  return m;
}

export const TITOLI = [[0, 'Spettatore della piena'], [90, 'Vicino premuroso'], [180, 'Sa cosa fare'], [270, 'Volontario in pettorina'], [350, 'Polpo di guardia']];

export function testoCondivisione(s) {
  if (s.vite <= 0) return `La piena è stata più svelta di me a «Allerta: la piena» del Polpo civico: ${s.punti} punti. Tu li porti tutti all'asciutto?`;
  return `${s.conta.salvi} persone su ${PERSONE.length} all'asciutto a «Allerta: la piena» del Polpo civico, con ${VITE - s.vite} salvagenti usati: ${s.punti} punti. Tu sai cosa fare quando l'acqua sale?`;
}
