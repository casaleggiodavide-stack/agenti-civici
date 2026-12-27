// Il Palio del Polpo: otto discipline, una per braccio del Polpo, e un punteggio solo per tutti i giochi.
// Regole pure (niente DOM): le usano i giochi, la pagina giochi/palio/ e il servizio della classifica.
//
// Ogni gioco conta da 0 a 100: i punti di un gioco vanno da poche centinaia a qualche migliaio, quindi non si
// possono sommare così come sono. Il metro comune sono i titoli del gioco: l'ultimo titolo vale 100, quelli in
// mezzo dividono la scala in parti uguali, e fra un titolo e l'altro si sale in proporzione.
// Le soglie qui sotto sono quelle di TITOLI in giochi/<gioco>/src/regole.js: un test controlla che coincidano.

/** Le otto discipline, nell'ordine delle braccia di scripts/casa-polpo.py. */
export const DISCIPLINE = [
  { nome: 'I conti', mestiere: 'Fa i conti dei tuoi diritti', allena: 'Leggere un numero che ti riguarda prima che diventi una bolletta.' },
  { nome: 'Le lettere', mestiere: 'Scrive le lettere', allena: 'Rispondere in tempo: un diritto scaduto è un diritto perso.' },
  { nome: 'La strada', mestiere: 'Trova la strada', allena: 'Sapere a quale sportello bussare, e quando non serve nessuno.' },
  { nome: 'La difesa', mestiere: 'Ti difende', allena: 'Fermarsi un secondo prima di cliccare, pagare o firmare.' },
  { nome: 'I bilanci', mestiere: 'Legge i conti del Comune', allena: 'Capire dove vanno i soldi di tutti, e chi te lo racconta male.' },
  { nome: 'Gli appalti', mestiere: 'Controlla gli appalti', allena: 'Farsi un\'idea di quanto costano le cose pubbliche.' },
  { nome: 'La firma', mestiere: 'Ti porta a firmare', allena: 'Sapere come si conta un voto, e perché ogni segno pesa.' },
  { nome: 'I luoghi', mestiere: 'Si prende cura dei luoghi', allena: 'Tenere in ordine e al sicuro il posto dove vivi.' },
];

/** I giochi in gara. L'ordine è quello dei link della compagnia: i giochi nuovi si aggiungono solo in fondo. */
export const GIOCHI = [
  { id: 'differenzia', nome: 'Il Polpo differenzia', braccio: 7, soglie: [0, 120, 300, 550, 800] },
  { id: 'truffa', nome: 'Truffa o no?', braccio: 3, soglie: [0, 80, 150, 210, 260] },
  { id: 'carrello', nome: 'Il carrello del Black Friday', braccio: 3, soglie: [0, 60, 130, 190, 220] },
  { id: 'indovina-comune', nome: 'Indovina il Comune', braccio: 4, soglie: [0, 60, 120, 170, 200] },
  { id: 'piu-o-meno', nome: 'Più o meno', braccio: 5, soglie: [0, 100, 220, 350, 500] },
  { id: 'labirinto', nome: 'Il filo del labirinto', braccio: 2, soglie: [0, 300, 500, 700, 900] },
  { id: 'sindaco', nome: 'Sindaco per un mandato', braccio: 4, soglie: [0, 350, 700, 950, 1160] },
  { id: 'sportello-aperto', nome: 'Sportello aperto', braccio: 2, soglie: [0, 120, 280, 430, 580, 740] },
  { id: 'clausola', nome: 'Scritto in piccolo', braccio: 3, soglie: [0, 60, 140, 230, 320] },
  { id: 'scadenze', nome: 'Entro quando?', braccio: 1, soglie: [0, 100, 300, 700, 1300, 2300] },
  { id: 'cento-euro', nome: 'Cento euro di tasse', braccio: 4, soglie: [0, 100, 200, 300, 420] },
  { id: 'grafico-bugiardo', nome: 'Il grafico bugiardo', braccio: 4, soglie: [0, 60, 130, 200, 290] },
  { id: 'allerta', nome: 'Allerta: cosa fai adesso?', braccio: 7, soglie: [0, 150, 400, 650, 900] },
  { id: 'controcorrente', nome: 'Controcorrente', braccio: 7, soglie: [0, 300, 800, 1500, 2500] },
  { id: 'spoglio', nome: 'Notte di spoglio', braccio: 6, soglie: [0, 100, 300, 550, 750, 950] },
  { id: 'contatore', nome: 'Non far saltare il contatore', braccio: 0, soglie: [0, 600, 1400, 2400, 3800] },
];
const PER_ID = Object.fromEntries(GIOCHI.map((g) => [g.id, g]));

/** Giochi in cui chi rigioca la sfida del giorno conosce già le risposte: del giorno conta solo la prima partita. */
// Giochi del sito che non sono in gara: usano le stesse regole di un gioco che lo è (Polpopoli i conti di Sindaco, la piena le regole
// di Allerta) e conterebbero due volte. Un gioco nuovo sta in GIOCHI oppure qui: una prova lo controlla.
export const FUORI_GARA = ['polpopoli', 'piena'];
export const SOLO_PRIMO_INVIO = new Set(['indovina-comune', 'labirinto', 'piu-o-meno', 'sindaco', 'sportello-aperto', 'clausola', 'scadenze', 'cento-euro', 'grafico-bugiardo', 'allerta', 'spoglio', 'contatore']);

export const PER_GIOCO = 100;
export const MASSIMO = GIOCHI.length * PER_GIOCO;
export const MASSIMO_SETTIMANA = DISCIPLINE.length * PER_GIOCO;

/** Il voto da 0 a 100 di un punteggio: 100 solo con l'ultimo titolo del gioco. */
export function voto(gioco, punti) {
  const s = PER_ID[gioco]?.soglie;
  if (!s || !(punti > 0)) return 0;
  const ultimo = s.length - 1;
  if (punti >= s[ultimo]) return PER_GIOCO;
  const i = s.findIndex((x) => punti < x) - 1;
  return Math.max(1, Math.floor(((i + (punti - s[i]) / (s[i + 1] - s[i])) / ultimo) * PER_GIOCO));
}

/** I punti di gioco che servono per arrivare a un voto (per «ti mancano…»). */
export function puntiPer(gioco, v) {
  const s = PER_ID[gioco].soglie, ultimo = s.length - 1, p = (Math.min(v, PER_GIOCO) / PER_GIOCO) * ultimo, i = Math.min(Math.floor(p), ultimo - 1);
  return Math.ceil(s[i] + (p - i) * (s[i + 1] - s[i]));
}

export const MEDAGLIE = [
  { id: 'oro', nome: 'Oro', da: 100 },
  { id: 'argento', nome: 'Argento', da: 75 },
  { id: 'bronzo', nome: 'Bronzo', da: 50 },
];
/** La medaglia di un voto, o null. */
export const medaglia = (v) => MEDAGLIE.find((m) => v >= m.da) || null;

/** Il titolo della classifica generale, in parti del massimo: resta giusto quando i giochi aumentano. */
export const TITOLI = [[0, 'Spettatore in tribuna'], [0.1, 'Cittadino in riscaldamento'], [0.25, 'Cittadino in gara'], [0.45, 'Cittadino allenato'], [0.65, 'Osso duro degli sportelli'], [0.85, 'Braccio destro del Polpo'], [1, 'Cittadino a otto braccia']];
export function titoloGenerale(punti) {
  let t = TITOLI[0][1];
  for (const [parte, nome] of TITOLI) if (punti >= parte * MASSIMO) t = nome;
  return t;
}

/**
 * La classifica generale di una persona. record: { gioco: punti migliori }; i giochi mai provati non ci sono.
 * Un gioco finito a zero punti è giocato: conta per il giro completo, vale zero.
 */
export function totale(record) {
  const giochi = GIOCHI.map((g) => {
    const giocato = Number.isFinite(record?.[g.id]);
    const v = giocato ? voto(g.id, record[g.id]) : 0;
    return { id: g.id, nome: g.nome, braccio: g.braccio, giocato, punti: giocato ? record[g.id] : null, voto: v, medaglia: medaglia(v)?.id || null };
  });
  return somma(giochi);
}

function somma(giochi) {
  const punti = giochi.reduce((n, g) => n + g.voto, 0), giocati = giochi.filter((g) => g.giocato).length;
  const discipline = DISCIPLINE.map((d, k) => {
    const suoi = giochi.filter((g) => g.braccio === k);
    return { ...d, braccio: k, giochi: suoi, punti: suoi.reduce((n, g) => n + g.voto, 0), massimo: suoi.length * PER_GIOCO, giocati: suoi.filter((g) => g.giocato).length };
  });
  const medaglie = Object.fromEntries(MEDAGLIE.map((m) => [m.id, giochi.filter((g) => g.medaglia === m.id).length]));
  return { punti, massimo: MASSIMO, giocati, quanti: GIOCHI.length, completo: giocati === GIOCHI.length, titolo: titoloGenerale(punti), medaglie, discipline, giochi };
}

/**
 * La prossima prova. Si gira intorno al Polpo: il primo braccio mai toccato dopo quello di «dopo» (il gioco appena
 * fatto), poi i giochi mai provati, poi quello con più punti da guadagnare. Mai lo stesso gioco da cui si arriva.
 * null quando non c'è più niente da migliorare.
 */
export function prossima(t, dopo = null) {
  const qui = PER_ID[dopo]?.braccio ?? -1, passi = (g) => ((g.braccio - qui + 7) % 8);
  const altri = t.giochi.filter((g) => g.id !== dopo), primo = (x) => [...x].sort((a, b) => passi(a) - passi(b))[0];
  const mai = altri.filter((g) => !g.giocato);
  if (mai.length) return primo(mai.filter((g) => !t.discipline[g.braccio].giocati)) || primo(mai);
  const aperti = altri.filter((g) => g.voto < PER_GIOCO);
  return aperti.length ? aperti.reduce((a, b) => (b.voto < a.voto ? b : a)) : null;
}

// ---------------------------------------------------------------- l'edizione della settimana

/** La prima edizione comincia lunedì 14 dicembre 2026; poi una ogni lunedì. */
export const PRIMA_EDIZIONE = '2026-12-14';
const GIORNO = 86400000;
const inMs = (g) => Date.parse(`${g}T12:00:00Z`);
const inGiorno = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Il lunedì della settimana di AAAA-MM-GG. */
export function lunedi(giorno) {
  const ms = inMs(giorno);
  return inGiorno(ms - ((new Date(ms).getUTCDay() + 6) % 7) * GIORNO);
}
/** L'edizione di un giorno: numero, lunedì, domenica, giorni che restano (oggi compreso). */
export function edizione(giorno) {
  const da = lunedi(giorno), a = inGiorno(inMs(da) + 6 * GIORNO);
  return { numero: Math.round((inMs(da) - inMs(PRIMA_EDIZIONE)) / (7 * GIORNO)) + 1, da, a, restano: Math.round((inMs(a) - inMs(giorno)) / GIORNO) + 1 };
}

/**
 * La settimana di una persona: in ogni disciplina vale la migliore sfida del giorno, di qualunque gioco di quella disciplina.
 * giornate: [{ gioco, giorno, punti }].
 */
export function settimana(giornate, lun) {
  const fine = inGiorno(inMs(lun) + 6 * GIORNO);
  const prove = DISCIPLINE.map((d, k) => ({ ...d, braccio: k, voto: 0, gioco: null, giorno: null }));
  for (const x of giornate || []) {
    const g = PER_ID[x.gioco];
    if (!g || x.giorno < lun || x.giorno > fine) continue;
    const p = prove[g.braccio], v = voto(x.gioco, x.punti);
    if (!p.gioco || v > p.voto) Object.assign(p, { voto: v, gioco: g.id, giorno: x.giorno });
  }
  return { da: lun, a: fine, punti: prove.reduce((n, p) => n + p.voto, 0), massimo: MASSIMO_SETTIMANA, discipline: prove.filter((p) => p.gioco).length, prove };
}

// ---------------------------------------------------------------- il giro di oggi

/**
 * Ogni giorno tre prove, uguali per tutti: bastano le loro sfide del giorno per chiudere il giro.
 * L'ordine mescola le braccia; con sedici giochi e tre prove al giorno ogni gioco torna ogni cinque o sei giorni.
 * Un gioco nuovo si aggiunge in fondo anche qui.
 */
export const GIRO = ['contatore', 'truffa', 'differenzia', 'scadenze', 'indovina-comune', 'spoglio', 'labirinto', 'carrello', 'controcorrente',
  'piu-o-meno', 'cento-euro', 'sportello-aperto', 'clausola', 'sindaco', 'allerta', 'grafico-bugiardo'];
export const PROVE_DEL_GIRO = 3;

/** Le tre prove di AAAA-MM-GG. */
export function giroDelGiorno(giorno) {
  const n = Math.round((inMs(giorno) - inMs(PRIMA_EDIZIONE)) / GIORNO), q = GIRO.length;
  const da = (((n * PROVE_DEL_GIRO) % q) + q) % q;
  return Array.from({ length: PROVE_DEL_GIRO }, (_, k) => PER_ID[GIRO[(da + k) % q]]).map((g) => ({ id: g.id, nome: g.nome, braccio: g.braccio }));
}

/** A che punto è il giro di un giorno: giornate come in daBrowser, [{ gioco, giorno, punti }]. */
export function statoGiro(giornate, giorno) {
  const fatti = new Set((giornate || []).filter((x) => x.giorno === giorno).map((x) => x.gioco));
  const prove = giroDelGiorno(giorno).map((g) => ({ ...g, fatta: fatti.has(g.id) }));
  const fatte = prove.filter((g) => g.fatta).length;
  return { giorno, prove, fatte, quante: prove.length, completo: fatte === prove.length, prossima: prove.find((g) => !g.fatta) || null };
}

/**
 * I giri chiusi di fila fino a oggi. Se quello di oggi non è ancora chiuso la serie è quella fino a ieri:
 * si spezza solo quando passa un giorno intero senza giro. Si conta sui giorni che il browser ricorda (tre settimane).
 */
export function filaDelGiro(giornate, giorno) {
  let d = statoGiro(giornate, giorno).completo ? giorno : inGiorno(inMs(giorno) - GIORNO), n = 0;
  while (n < 21 && statoGiro(giornate, d).completo) { n++; d = inGiorno(inMs(d) - GIORNO); }
  return n;
}

// ---------------------------------------------------------------- quello che c'è nel browser

/** Legge i record e le sfide del giorno salvati dai giochi (archivio di premi.js). */
export function daBrowser(deposito) {
  const record = {}, giornate = [];
  for (const { id } of GIOCHI) {
    let x = {};
    try { x = JSON.parse(deposito?.getItem(`polpo-gioco-${id}`) || '{}') || {}; } catch { x = {}; }
    if (x.partite > 0 || x.record > 0) record[id] = Number(x.record) || 0;
    else { try { const v = +(deposito?.getItem(`polpo-${id}-record`) || 0); if (v > 0) record[id] = v; } catch { /* niente */ } }
    const giorni = { ...(x.giorno?.data ? { [x.giorno.data]: x.giorno.record } : {}), ...(x.giorni || {}) };
    for (const [giorno, punti] of Object.entries(giorni)) if (/^\d{4}-\d{2}-\d{2}$/.test(giorno) && Number.isFinite(punti)) giornate.push({ gioco: id, giorno, punti });
  }
  return { record, giornate };
}

// ---------------------------------------------------------------- la compagnia: confrontarsi con un link, senza server

/**
 * Il cartellino da mandare a un amico: nome inventato (tre numeri) e voti, niente altro.
 * 1_<creatura>.<aggettivo>.<numero>_<voti dei giochi, «x» se mai giocato>
 */
export function cartellino(nome, t) {
  return `1_${nome.join('.')}_${t.giochi.map((g) => (g.giocato ? g.voto : 'x')).join('.')}`;
}
export const linkCompagnia = (base, nome, t) => `${String(base).split('#')[0]}#palio=${cartellino(nome, t)}`;

/** Rilegge un cartellino dall'indirizzo; null se non c'è o non torna. Vale sulla fiducia: i voti non sono controllati. */
export function leggiCartellino(hash) {
  const m = /(?:^#?|[&#])(?:palio|ottiadi)=1_(\d{1,2})\.(\d{1,2})\.(\d{1,2})_([\dx.]{1,200})(?:&|$)/.exec(String(hash || ''));
  if (!m) return null;
  const voti = m[4].split('.');
  if (voti.length > 60 || !voti.every((v) => v === 'x' || (/^\d{1,3}$/.test(v) && +v <= PER_GIOCO))) return null;
  return { nome: [+m[1], +m[2], +m[3]], voti: GIOCHI.map((_, i) => (voti[i] === undefined || voti[i] === 'x' ? null : +voti[i])) };
}

/** La classifica generale di chi ha mandato un cartellino. */
export function totaleDaVoti(voti) {
  return somma(GIOCHI.map((g, i) => {
    const giocato = Number.isFinite(voti?.[i]), v = giocato ? voti[i] : 0;
    return { id: g.id, nome: g.nome, braccio: g.braccio, giocato, punti: null, voto: v, medaglia: medaglia(v)?.id || null };
  }));
}

/** Ordina e dà le posizioni: a pari punti, stessa posizione. */
export function classifica(righe) {
  const o = [...righe].sort((a, b) => b.punti - a.punti || b.giocati - a.giocati);
  return o.map((r) => ({ ...r, posizione: 1 + o.filter((x) => x.punti > r.punti).length }));
}

const migliaia = (n) => n.toLocaleString('it-IT', { useGrouping: 'always' });
export function testoCondivisione(t) {
  const m = [t.medaglie.oro && `${t.medaglie.oro} 🥇`, t.medaglie.argento && `${t.medaglie.argento} 🥈`, t.medaglie.bronzo && `${t.medaglie.bronzo} 🥉`].filter(Boolean).join(' ');
  return `Palio del Polpo: ${migliaia(t.punti)} punti su ${migliaia(t.massimo)}, ${t.giocati} ${t.giocati === 1 ? 'gioco' : 'giochi'} su ${t.quanti}${m ? `, ${m}` : ''}. E tu, quante braccia hai?`;
}
