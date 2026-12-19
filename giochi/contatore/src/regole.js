// Non far saltare il contatore: le regole del gioco, senza disegno, così si possono provare (e la classifica può
// rifare i conti). Una giornata dalle 6:00 alle 6:00 del giorno dopo, un minuto alla volta: 1.440 passi fissi, così
// la partita non dipende dalla velocità dello schermo. Le richieste delle persone di casa hanno un orario; tu accendi
// e metti in pausa gli elettrodomestici. Il contatore da 3 kW è quello vero: fino a 3,3 kW senza limiti, fino a 4 per
// tre ore, oltre scatta entro due minuti.
import { PREZZI, CONTATORE, FRIGO, APPARECCHI, DASOLI, SPRECHI, SOLE, BATTERIA } from './dati.js';
import { caso } from '../../comune/premi.js';

export const GIORNO = 1440;
export const INIZIO = 6 * 60;                 // la partita comincia alle 6:00
export const CUORI = 3;                       // la pazienza di casa
export const GRAZIA = 90;                     // minuti di ritardo prima che la richiesta salti
export const BUIO = 60;                       // se non lo riattivi tu, dopo un'ora ci pensa un vicino
export const PUNTI = { ok: 100, tardi: 40, serie: 10, serieMax: 5, sprecoMax: 40, sprecoMin: 10, sprecoTempo: 240, spesa: 300, zeroScatti: 100, cuore: 50 };
const EPS = 1e-9;

export const LIVELLI = [null,
  { nome: 'Un lunedì d\'inverno', testo: 'Poche richieste, un contatore da 3 kW.', molt: 1, sprechi: 4, obiettivo: 0.32 },
  { nome: 'La casa piena', testo: 'Pranzo, cena, due lavatrici e chi accende il phon senza avvisare.', molt: 1.25, sprechi: 6, obiettivo: 0.322 },
  { nome: 'Il sole sul tetto', testo: 'È giugno: fotovoltaico da 3 kW, nuvole di passaggio e condizionatore.', molt: 1.5, sprechi: 7, obiettivo: 0.14, sole: true },
  { nome: 'Tetto, batteria e auto', testo: 'Una batteria da 6 kWh da riempire e un\'auto elettrica da ricaricare.', molt: 1.75, sprechi: 8, obiettivo: 0.085, sole: true, batteria: true },
];

// ---------------------------------------------------------------- orologio, fasce, sole

/** I minuti dall'inizio della partita per un'ora dell'orologio: 25.5 = l'1:30 di notte. */
const m = (ora) => Math.round((ora - 6) * 60);
/** 90 → «7:30». */
export function orologio(min) {
  const t = (INIZIO + Math.round(min)) % GIORNO;
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
/** La fascia di un giorno feriale: F1 8-19, F2 7-8 e 19-23, F3 23-7 (ARERA). */
export function fascia(min) {
  const h = ((INIZIO + min) % GIORNO) / 60;
  return h >= 8 && h < 19 ? 'F1' : (h >= 7 && h < 8) || (h >= 19 && h < 23) ? 'F2' : 'F3';
}
export const prezzo = (min) => PREZZI.kwh[fascia(min)];

/** Il sole senza nuvole, in kW, su un tetto da 3 kWp a giugno. */
export function soleSereno(min) {
  const x = ((INIZIO + min) % GIORNO / 60 - 5.75) / 15;
  return x <= 0 || x >= 1 ? 0 : SOLE.picco * Math.sin(Math.PI * x) ** 2;
}

/** La potenza di un apparecchio al minuto k del suo ciclo. */
export function potenza(app, k) {
  const a = APPARECCHI[app];
  if (!a.fasi) return a.kw;
  let fine = 0;
  for (const [min, kw] of a.fasi) { fine += min; if (k < fine) return kw; }
  return 0;
}
export const durataCiclo = (app) => (APPARECCHI[app].fasi || []).reduce((t, [x]) => t + x, 0);

// ---------------------------------------------------------------- la partita dal seme

/** Il livello scritto nel seme («L3-abc»); la sfida del giorno (una data) ruota fra il secondo, il terzo e il quarto. */
export function livelloDelSeme(seme) {
  const l = /^L([1-4])-/.exec(seme);
  if (l) return +l[1];
  const d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(seme);
  if (d) return 2 + Math.floor(Date.UTC(+d[1], d[2] - 1, +d[3]) / 864e5) % 3;
  return 1;
}

/**
 * Le richieste, gli imprevisti, gli sprechi e il sole della giornata. Le richieste arrivano in ordine di orario:
 * { app, minuti, da, entro, chi, testo }, con da ed entro in minuti dalle 6:00.
 */
export function preparaPartita(seme) {
  const lv = livelloDelSeme(seme), L = LIVELLI[lv], rnd = caso(`${seme}-contatore`);
  const j = (a, b) => m(a) + Math.round((rnd() * (b - a) * 60) / 5) * 5; // un orario fra a e b, ogni 5 minuti
  const R = (app, minuti, da, entro, chi, testo) => ({ app, minuti: minuti || durataCiclo(app), da, entro, chi, testo });
  const E = (tipo, quando, chi) => ({ tipo, m: quando, chi, ...DASOLI[tipo] });
  const r = [], e = [];
  if (lv === 1) {
    r.push(R('b', 60, 0, j(7.75, 8.25), 'Marco', 'Doccia calda prima del lavoro'));
    r.push(R('l', 0, j(8.5, 9.5), j(18, 19.5), 'Ada', 'Bucato pronto da stendere'));
    r.push(R('a', 30, j(9.5, 10.5), j(13, 14), 'Marco', 'Briciole ovunque'));
    r.push(R('b', 120, j(12.5, 13.5), j(18.75, 19.25), 'Nina', 'Doccia dopo l\'allenamento'));
    r.push(R('f', 60, j(18, 18.25), j(20, 20.5), 'Teo', 'Pizza per cena'));
    r.push(R('p', 0, j(20.75, 21.25), j(25, 26), 'Ada', 'Piatti puliti per domani'));
    e.push(E('phon', j(19.25, 19.75), 'Nina'));
  } else if (lv === 2) {
    r.push(R('b', 75, 0, j(7.75, 8), 'Marco', 'Doccia calda prima del lavoro'));
    r.push(R('l', 0, j(7.5, 8.5), j(13, 14), 'Ada', 'Le lenzuola degli ospiti'));
    r.push(R('a', 40, j(9, 10), j(12, 13), 'Nina', 'Casa pulita: arrivano gli zii'));
    r.push(R('f', 75, j(10.75, 11.25), j(13, 13.5), 'Ada', 'Lasagne per sei'));
    r.push(R('p', 0, j(13.75, 14.25), j(18, 19), 'Marco', 'I piatti del pranzo'));
    r.push(R('l', 0, j(14.5, 15.5), j(20, 21), 'Teo', 'La maglia della partita'));
    r.push(R('b', 105, j(13.5, 14.5), j(18.75, 19.5), 'Nina', 'Doccia dopo l\'allenamento'));
    r.push(R('f', 60, j(18, 18.5), j(20.25, 20.75), 'Teo', 'Torta e polpettone'));
    r.push(R('p', 0, j(20.75, 21.25), j(24.5, 25.5), 'Ada', 'I piatti della cena'));
    e.push(E('phon', j(8, 8.25), 'Marco'), E('aspira', j(16, 17), 'Ada'), E('phon', j(19.5, 20), 'Nina'));
  } else {
    r.push(R('b', 75, 0, j(8.25, 8.75), 'Marco', 'Doccia calda prima del lavoro'));
    r.push(R('l', 0, j(7.5, 8.5), j(16, 18), 'Ada', 'Il bucato della settimana'));
    r.push(R('a', 30, j(9, 9.5), j(12.5, 14), 'Nina', 'Sabbia del mare sul pavimento'));
    r.push(R('p', 0, j(13.75, 14.25), j(19, 20), 'Marco', 'I piatti del pranzo'));
    r.push(R('c', 90, j(13, 13.75), j(16.5, 17), 'Ada', 'Camera fresca per il riposino'));
    r.push(R('b', 75, j(12, 14), j(19, 19.75), 'Nina', 'Doccia dopo il mare'));
    r.push(R('f', 60, j(18, 18.5), j(20.25, 20.75), 'Teo', 'Verdure al forno per tutti'));
    r.push(R('c', 60, j(19.25, 19.75), j(22, 22.5), 'Teo', 'Si dorme male con il caldo'));
    if (lv === 3) {
      r.push(R('l', 0, j(10.5, 12), j(20, 21), 'Teo', 'Asciugamani da spiaggia'));
      r.push(R('p', 0, j(20.75, 21.25), j(25, 26), 'Ada', 'I piatti della cena'));
      e.push(E('aspira', j(15, 16), 'Marco'));
    } else {
      r.push(R('e', 120, j(9, 9.5), j(16.5, 17.5), 'Marco', 'Auto carica: parte nel pomeriggio'));
      r.push(R('p', 0, j(20.75, 21.25), j(25, 26), 'Ada', 'I piatti della cena'));
      r.push(R('e', 90, j(20.75, 21.5), j(29, 29.5), 'Marco', 'Auto carica per domattina'));
      e.push(E('aspira', j(11, 12), 'Teo'));
    }
    e.push(E('phon', j(8.75, 9), 'Nina'), E('phon', j(19.75, 20.25), 'Nina'));
  }
  // gli sprechi: sparsi dalle 7 a mezzanotte, mai due volte di fila nello stesso posto
  const tipi = Object.keys(SPRECHI), s = [];
  const n = L.sprechi, passoS = m(23.5) / n;
  let mazzo = [];
  for (let i = 0; i < n; i++) {
    if (!mazzo.length) { mazzo = [...tipi]; for (let k = mazzo.length - 1; k > 0; k--) { const z = Math.floor(rnd() * (k + 1)); [mazzo[k], mazzo[z]] = [mazzo[z], mazzo[k]]; } }
    const prima = s.at(-1) && SPRECHI[s.at(-1).tipo].luogo;
    let q = mazzo.findIndex((t) => SPRECHI[t].luogo !== prima);
    if (q < 0) q = 0;
    const tipo = mazzo.splice(q, 1)[0];
    s.push({ tipo, m: Math.round(40 + i * passoS + rnd() * passoS * 0.7) });
  }
  // il sole, con le nuvole di passaggio
  let sole = null; const nuvole = [];
  if (L.sole) {
    const quante = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < quante; i++) {
      const da = j(8, 18), dura = 45 + Math.round(rnd() * 75);
      nuvole.push({ da, a: da + dura, passa: 0.25 + rnd() * 0.3 });
    }
    sole = Array.from({ length: GIORNO }, (_, k) => soleSereno(k) * nuvole.reduce((f, x) => (k >= x.da && k < x.a ? Math.min(f, x.passa) : f), 1));
  }
  r.sort((a, b) => a.da - b.da || a.entro - b.entro);
  e.sort((a, b) => a.m - b.m);
  return { seme, livello: lv, richieste: r, eventi: e, sprechi: s, sole, nuvole, batteria: !!L.batteria };
}

// ---------------------------------------------------------------- lo stato e le mosse

export function nuovoStato(p) {
  return {
    m: 0, punti: 0, cuori: CUORI, scatti: 0, buio: 0, giallo: 0, rosso: 0, gialloMax: 0,
    accesi: {}, fatto: p.richieste.map(() => 0), esiti: p.richieste.map(() => ''), sprechi: p.sprechi.map(() => null),
    batteria: 0, riserva: false, serie: 0, migliore: 0, conti: {}, kw: { casa: 0, sole: 0, batteria: 0, rete: 0 }, finita: false, fatti: [],
  };
}

/** La richiesta che un apparecchio serve adesso: fra quelle aperte, la più urgente. -1 se non ce n'è. */
export function richiestaDi(p, s, app) {
  let i = -1;
  p.richieste.forEach((r, k) => { if (r.app === app && !s.esiti[k] && r.da <= s.m && (i < 0 || r.entro < p.richieste[i].entro)) i = k; });
  return i;
}

const molt = (p) => LIVELLI[p.livello].molt;
const aggiungi = (p, s, x) => { const v = Math.round(x * molt(p)); s.punti += v; return v; };

/** Quanto vale uno spreco spento adesso: subito 40, poi sempre meno, mai sotto 10. */
export const puntiSpreco = (dopo) => Math.round(PUNTI.sprecoMax - (PUNTI.sprecoMax - PUNTI.sprecoMin) * Math.min(1, dopo / PUNTI.sprecoTempo));

/**
 * Una mossa: la lettera di un apparecchio (accendi o metti in pausa), «s0»… (spegni uno spreco), «B» (la batteria
 * si tiene in serbo o si usa), «R» (riattiva il contatore). Restituisce lo stato nuovo, o null se è impossibile.
 */
export function applica(p, s, mossa) {
  if (s.finita || typeof mossa !== 'string') return null;
  if (mossa === 'R') return s.buio ? { ...s, buio: 0, fatti: [{ tipo: 'luce' }] } : null;
  if (s.buio) return null;
  if (mossa === 'B') return p.batteria ? { ...s, riserva: !s.riserva, fatti: [] } : null;
  if (/^s\d+$/.test(mossa)) {
    const i = +mossa.slice(1);
    if (!p.sprechi[i] || p.sprechi[i].m > s.m || s.sprechi[i] !== null) return null;
    const t = { ...s, sprechi: s.sprechi.map((x, k) => (k === i ? s.m : x)) };
    t.fatti = [{ tipo: 'spreco', i, punti: aggiungi(p, t, puntiSpreco(s.m - p.sprechi[i].m)) }];
    return t;
  }
  if (!Object.hasOwn(APPARECCHI, mossa)) return null;
  if (s.accesi[mossa]) { const accesi = { ...s.accesi }; delete accesi[mossa]; return { ...s, accesi, fatti: [] }; }
  if (richiestaDi(p, s, mossa) < 0) return null;
  return { ...s, accesi: { ...s.accesi, [mossa]: true }, fatti: [] };
}

/** Che cosa consuma la casa in questo minuto: [[voce, kW], ...]. */
export function carichi(p, s) {
  if (s.buio) return [];
  const c = [['frigo', FRIGO.kw]];
  for (const app of Object.keys(s.accesi)) { const i = richiestaDi(p, s, app); if (i >= 0) c.push([app, potenza(app, s.fatto[i])]); }
  for (const e of p.eventi) if (s.m >= e.m && s.m < e.m + e.minuti) c.push([e.tipo, e.kw]);
  p.sprechi.forEach((x, i) => { if (x.m <= s.m && s.sprechi[i] === null) c.push(['sprechi', SPRECHI[x.tipo].kw]); });
  return c;
}

/** Un minuto di vita della casa. */
export function passo(p, s) {
  if (s.finita) return s;
  const t = { ...s, fatti: [] };
  const voci = carichi(p, s), casa = voci.reduce((x, [, kw]) => x + kw, 0);
  // il sole prima di tutto, poi la batteria, poi la rete
  const sole = p.sole && !s.buio ? p.sole[s.m] : 0;
  const dalSole = Math.min(casa, sole);
  let manca = casa - dalSole, dallaBatteria = 0;
  if (p.batteria && !s.buio) {
    if (manca > 0 && !s.riserva) { dallaBatteria = Math.min(manca, BATTERIA.kw, s.batteria * 60); manca -= dallaBatteria; }
    const avanza = Math.min(sole - dalSole, BATTERIA.kw, (BATTERIA.kwh - s.batteria) * 60);
    t.batteria = Math.max(0, Math.min(BATTERIA.kwh, s.batteria + (avanza - dallaBatteria) / 60));
  }
  t.kw = { casa, sole, batteria: dallaBatteria, rete: manca };
  // il conto, diviso fra chi consumava in questo minuto
  if (casa > 0) {
    const quotaRete = manca / casa, e = prezzo(s.m);
    t.conti = { ...s.conti };
    for (const [voce, kw] of voci) {
      const v = t.conti[voce] || { kwh: 0, gratis: 0, euro: 0 }, kwh = kw / 60;
      t.conti[voce] = { kwh: v.kwh + kwh, gratis: v.gratis + kwh * (1 - quotaRete), euro: v.euro + kwh * quotaRete * e };
    }
  }
  // il contatore guarda solo quello che prendi dalla rete
  t.rosso = manca > CONTATORE.tolleranza + EPS ? s.rosso + 1 : 0;
  t.giallo = manca > CONTATORE.disponibile + EPS ? s.giallo + 1 : 0;
  t.gialloMax = Math.max(s.gialloMax, t.giallo);
  t.m = s.m + 1;
  if (t.rosso >= CONTATORE.minutiOltre || t.giallo >= CONTATORE.minutiTolleranza) {
    t.fatti.push({ tipo: 'scatto', kw: manca, perche: t.rosso >= CONTATORE.minutiOltre ? 'oltre' : 'tempo' });
    Object.assign(t, { accesi: {}, buio: 1, rosso: 0, giallo: 0, scatti: s.scatti + 1, cuori: s.cuori - 1, serie: 0 });
  } else if (s.buio) {
    t.buio = s.buio + 1;
    if (t.buio > BUIO) { t.buio = 0; t.fatti.push({ tipo: 'luce' }); }
  } else {
    for (const app of Object.keys(s.accesi)) {
      const i = richiestaDi(p, s, app), r = p.richieste[i];
      if (t.fatto === s.fatto) t.fatto = [...s.fatto];
      t.fatto[i] += 1;
      if (t.fatto[i] < r.minuti) continue;
      if (t.esiti === s.esiti) t.esiti = [...s.esiti];
      if (t.accesi === s.accesi) t.accesi = { ...s.accesi };
      delete t.accesi[app];
      const ok = t.m <= r.entro;
      t.esiti[i] = ok ? 'ok' : 'tardi';
      t.serie = ok ? t.serie + 1 : 0;
      t.migliore = Math.max(t.migliore, t.serie);
      t.fatti.push({ tipo: ok ? 'ok' : 'tardi', i, punti: aggiungi(p, t, ok ? PUNTI.ok + PUNTI.serie * Math.min(PUNTI.serieMax, t.serie - 1) : PUNTI.tardi) });
    }
  }
  // chi ha aspettato troppo
  p.richieste.forEach((r, i) => {
    if (t.esiti[i] || t.m < Math.min(GIORNO, r.entro + GRAZIA)) return;
    if (t.esiti === s.esiti) t.esiti = [...s.esiti];
    t.esiti[i] = 'persa';
    t.accesi = { ...t.accesi }; if (richiestaDi(p, t, r.app) < 0) delete t.accesi[r.app];
    t.serie = 0; t.cuori -= 1;
    t.fatti.push({ tipo: 'persa', i });
  });
  if (t.cuori <= 0 || t.m >= GIORNO) chiudi(p, t);
  return t;
}

/** Quanto è costato in media un kWh delle richieste (il frigo e gli sprechi non contano). */
export function costoMedio(s) {
  let kwh = 0, euro = 0, gratis = 0;
  for (const [v, c] of Object.entries(s.conti)) if (APPARECCHI[v]) { kwh += c.kwh; euro += c.euro; gratis += c.gratis; }
  return { kwh, euro, medio: kwh ? euro / kwh : PREZZI.kwh.F2, gratis: kwh ? gratis / kwh : 0 };
}

/** La quota (0-1) del premio per la spesa: 0 se hai pagato tutto al prezzo più caro, 1 se arrivi all'obiettivo del livello. */
export function quotaSpesa(p, s) {
  const F2 = PREZZI.kwh.F2, fatte = s.esiti.filter((x) => x === 'ok' || x === 'tardi').length / p.richieste.length;
  return fatte * Math.max(0, Math.min(1, (F2 - costoMedio(s).medio) / (F2 - LIVELLI[p.livello].obiettivo)));
}

function chiudi(p, t) {
  t.finita = true;
  const intera = t.cuori > 0;
  t.premi = {
    spesa: intera ? aggiungi(p, t, PUNTI.spesa * quotaSpesa(p, t)) : 0,
    scatti: intera && t.scatti === 0 && t.esiti.some((x) => x === 'ok') ? aggiungi(p, t, PUNTI.zeroScatti) : 0,
    cuori: intera && t.esiti.some((x) => x === 'ok') ? aggiungi(p, t, PUNTI.cuore * t.cuori) : 0,
  };
}

/** Rigioca le mosse [[minuto, mossa], ...] fino alla fine. Lancia un errore se una mossa è impossibile. */
export function rigioca(p, mosse) {
  let s = nuovoStato(p), k = 0;
  while (!s.finita) {
    while (k < mosse.length && mosse[k][0] === s.m) {
      const t = applica(p, s, mosse[k][1]);
      if (!t) throw new Error(`mossa impossibile al minuto ${s.m}`);
      s = t; k += 1;
    }
    if (k < mosse.length && mosse[k][0] < s.m) throw new Error('mosse fuori ordine');
    s = passo(p, s);
  }
  if (k < mosse.length) throw new Error('mosse dopo la fine');
  return s;
}

/** I punti veri di una partita { mosse: [[minuto, mossa], ...] }: la classifica la rigioca e non si fida del browser. */
export function punteggio(partita, seme) {
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  const x = partita?.mosse;
  if (!Array.isArray(x) || x.length > 600) throw new Error('mosse non valide');
  for (const y of x) if (!Array.isArray(y) || y.length !== 2 || !Number.isInteger(y[0]) || y[0] < 0 || y[0] >= GIORNO || typeof y[1] !== 'string') throw new Error('mossa non valida');
  return rigioca(preparaPartita(seme), x).punti;
}

// ---------------------------------------------------------------- la bolletta della giornata

const NOMI = { frigo: ['🧊', 'Frigorifero'], sprechi: ['👀', 'Sprechi e stand-by'], phon: ['💨', 'Phon'], aspira: ['🧹', 'Aspirapolvere di chi non avvisa'] };

/** Le righe della bolletta, dalla più cara: { emoji, nome, kwh, gratis, euro }, più il totale. */
export function bolletta(s) {
  const righe = Object.entries(s.conti).map(([v, c]) => {
    const [emoji, nome] = NOMI[v] || [APPARECCHI[v].emoji, APPARECCHI[v].nome];
    return { voce: v, emoji, nome, ...c };
  }).sort((a, b) => b.euro - a.euro || b.kwh - a.kwh);
  const tot = righe.reduce((t, r) => ({ kwh: t.kwh + r.kwh, gratis: t.gratis + r.gratis, euro: t.euro + r.euro }), { kwh: 0, gratis: 0, euro: 0 });
  return { righe, ...tot };
}

// ---------------------------------------------------------------- numeri da leggere

export const virgola = (x, c = 1) => x.toFixed(c).replace('.', ',');
export const euro = (x) => `${virgola(x, 2)} €`;
/** 0,0034 kW → «3,4 W»; 2,3 kW → «2,3 kW». */
export const kw = (x) => (x < 0.01 ? `${virgola(x * 1000)} W` : x < 0.8 ? `${Math.round(x * 1000)} W` : `${virgola(x)} kW`);
/** Minuti in parole corte: 130 → «2 h 10 min». */
export const durata = (x) => (x >= 60 ? `${Math.floor(x / 60)} h${x % 60 ? ` ${x % 60} min` : ''}` : `${x} min`);

// ---------------------------------------------------------------- premi

export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Prima giornata', come: 'Arriva alle 6 del mattino dopo' },
  puntuale: { icona: '⏰', nome: 'Orologio svizzero', come: 'Tutte le richieste in orario' },
  spie: { icona: '🕵️', nome: 'Cacciatore di spie', come: 'Spegni tutti gli sprechi della giornata' },
  filo: { icona: '🎪', nome: 'Sul filo dei 4 kW', come: 'Stai mezz\'ora di fila fra 3,3 e 4 kW senza mai far scattare il contatore' },
  notte: { icona: '🌙', nome: 'Niente ore care', come: 'Livello 1 o 2: meno del 10% dei consumi scelti da te in fascia F2' },
  sole: { icona: '☀️', nome: 'Mangiasole', come: 'Livello 3 o 4: almeno metà dell\'energia delle richieste dal tetto' },
  casa: { icona: '💛', nome: 'Casa serena', come: 'Nessuno scatto e tutta la pazienza, dal livello 2 in su' },
  maestro: { icona: '🐙', nome: 'Contatore d\'oro', come: 'Livello 4: tutto in orario, tutti gli sprechi spenti, nessuno scatto' },
};

/** La parte dei consumi delle richieste caduta in fascia F2, contata minuto per minuto rigiocando le mosse. */
export function quotaF2(p, mosse) {
  let s = nuovoStato(p), k = 0, f2 = 0, tot = 0;
  while (!s.finita) {
    while (k < mosse.length && mosse[k][0] === s.m) { s = applica(p, s, mosse[k][1]) || s; k += 1; }
    for (const [v, x] of carichi(p, s)) if (APPARECCHI[v]) { tot += x; if (fascia(s.m) === 'F2') f2 += x; }
    s = passo(p, s);
  }
  return tot ? f2 / tot : 1;
}

export function medaglieGuadagnate(p, s, mosse = []) {
  if (!s.finita || s.cuori <= 0) return [];
  const g = [], tutte = s.esiti.every((x) => x === 'ok'), spie = s.sprechi.every((x) => x !== null);
  if (s.esiti.some((x) => x === 'ok')) g.push('prima');
  if (tutte) g.push('puntuale');
  if (spie) g.push('spie');
  if (s.gialloMax >= 30 && s.scatti === 0) g.push('filo');
  if (!p.sole && s.esiti.every((x) => x === 'ok' || x === 'tardi') && quotaF2(p, mosse) < 0.1) g.push('notte');
  if (p.sole && s.esiti.every((x) => x === 'ok' || x === 'tardi') && costoMedio(s).gratis >= 0.5) g.push('sole');
  if (p.livello >= 2 && s.scatti === 0 && s.cuori === CUORI) g.push('casa');
  if (p.livello === 4 && tutte && spie && s.scatti === 0) g.push('maestro');
  return g;
}

export const TITOLI = [[0, 'Chi ha spento la luce?'], [600, 'Apprendista del salvavita'], [1400, 'Equilibrista del contatore'], [2400, 'Direttore dei chilowatt'], [3800, 'Polpo a tre chilowatt']];

export function testoCondivisione(p, s) {
  const ok = s.esiti.filter((x) => x === 'ok').length;
  const scatti = s.scatti === 0 ? 'senza far scattare il contatore' : `con ${s.scatti === 1 ? 'uno scatto' : `${s.scatti} scatti`} del contatore`;
  return `Ho accontentato ${ok} richieste su ${p.richieste.length} ${scatti}, per ${euro(bolletta(s).euro)} di corrente: ${s.punti} punti a «Non far saltare il contatore» del Polpo civico. E a casa tua?`;
}
