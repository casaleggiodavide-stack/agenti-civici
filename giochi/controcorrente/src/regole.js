// Controcorrente: le regole, senza disegno, così si possono provare (e la classifica può rifare i conti).
// Il Polpo risale il fiume a bracciate. Il tempo va a passi fissi di 1/60 di secondo: la partita non dipende
// dalla velocità dello schermo. Stesso seme e stesse bracciate, stessi punti.
// «avanza» aggiorna lo stato sul posto (gira 60 volte al secondo); «simula» e «punteggio» partono sempre da
// uno stato nuovo e non toccano niente di quello che ricevono.
import { TRATTI, LUNGHEZZA, SCALA, RIFIUTI, DIREZIONI, VERSI, preparaPartita, centro, meta, acqua, sporca, doveTronco } from './fiume.js';

export { TRATTI, LUNGHEZZA, RIFIUTI, DIREZIONI, preparaPartita };

export const PASSI = 60;                 // passi al secondo
export const DURATA = 210;               // secondi di luce: poi si fa buio
export const PASSI_MAX = DURATA * PASSI;
export const VITE = 3;
export const BRACCIA = 8;
export const PIENO = 28;                 // passi perché il fiato torni pieno
export const ATTESA = 12;                // due bracciate più vicine di così non valgono
export const A_TEMPO = [26, 35];         // la finestra della bracciata «a tempo»
export const RAGGIO = 14;
export const PRESA = 40;                 // quanto lontano arriva un braccio
const SPINTA = 236, FRENO = 1.9, DT = 1 / PASSI;
export const PUNTI = { braccio: 10, pesce: 25, banco: 25, tratto: 50, sorgente: 150, vita: 50, secondo: 2, goccia: 40, otto: 40 };

/** Il moltiplicatore della serie: rifiuti presi di fila senza incidenti. */
export const moltiplicatore = (serie) => (serie >= 30 ? 2 : serie >= 12 ? 1.5 : 1);
/** I punti di una consegna: più braccia piene porti insieme, più vale. */
export const puntiConsegna = (braccia, serie) => Math.round((PUNTI.braccio * braccia + braccia * (braccia - 1) + (braccia === BRACCIA ? PUNTI.otto : 0)) * moltiplicatore(serie));
/** La forza di una bracciata: conta quanto fiato hai ripreso e se vai a tempo. */
export function forza(attesa, ritmo, braccia) {
  const q = Math.min(1, attesa / PIENO);
  const aTempo = attesa >= A_TEMPO[0] && attesa <= A_TEMPO[1];
  return (0.2 + 0.8 * q * q) * (aTempo ? 1.06 + 0.03 * Math.min(5, ritmo) : 1) * (1 - 0.028 * braccia);
}

export function nuovoStato(m) {
  const s = 40;
  return {
    t: 0, x: centro(m, s), s, vx: 0, vs: 0, attesa: PIENO, ritmo: 0, vite: VITE, punti: 0,
    carico: [], braccia: 0, serie: 0, migliore: 0, tratto: 0, salvo: 0, impigliato: 0, rete: -1, fine: null,
    tolti: new Uint8Array(m.cose.length), persi: [],
    pesci: m.pesci.map((p) => ({ stato: 0, x: p.x, s: p.s, posto: 0 })), scia: new Float64Array(256), guida: 0,
    consegne: 0, consegnati: 0, pieni: 0, scarichi: 0, reti: 0, urti: 0, pesciSalvi: 0, bracciate: 0, aTempo: 0, ritmoMax: 0, viteRese: 0,
    eventi: [],
  };
}

const flusso = [0, 0];
const evento = (S, tipo, dati) => S.eventi.push({ tipo, ...dati });

function lasciaCarico(S, quante) {
  const via = S.carico.splice(0, quante);
  via.forEach((k, j) => {
    S.braccia -= RIFIUTI[k].braccia;
    S.persi.push({ k, x: S.x, s: S.s - 10, vx: (j % 2 ? -1 : 1) * (50 + 18 * j), vs: -40 - 14 * j, eta: 0 });
  });
  return via.length;
}

function scappano(S) {
  let n = 0;
  for (const p of S.pesci) if (p.stato === 1) { p.stato = 0; n += 1; }
  S.guida = 0;
  return n;
}

/** Un cerchio contro un rettangolo: sposta il Polpo fuori e gli gira la velocità. */
function contro(S, o) {
  const px = Math.max(o.x0, Math.min(o.x1, S.x)), ps = Math.max(o.sa, Math.min(o.sb, S.s));
  let dx = S.x - px, ds = S.s - ps, d2 = dx * dx + ds * ds;
  if (d2 >= RAGGIO * RAGGIO) return false;
  if (d2 === 0) { // finito dentro: esce dal lato più vicino
    const l = S.x - o.x0, r = o.x1 - S.x, g = S.s - o.sa, u = o.sb - S.s, q = Math.min(l, r, g, u);
    if (q === l) S.x = o.x0 - RAGGIO; else if (q === r) S.x = o.x1 + RAGGIO; else if (q === g) S.s = o.sa - RAGGIO; else S.s = o.sb + RAGGIO;
    S.vx *= 0.3; S.vs *= 0.3;
    return true;
  }
  rimbalza(S, dx, ds, Math.sqrt(d2), RAGGIO, 0.35);
  return true;
}
function rimbalza(S, dx, ds, d, r, molla) {
  dx /= d; ds /= d;
  S.x += dx * (r - d); S.s += ds * (r - d);
  const v = S.vx * dx + S.vs * ds;
  if (v < 0) { S.vx -= (1 + molla) * v * dx; S.vs -= (1 + molla) * v * ds; }
  return -v;
}

/** Si può dare una bracciata adesso? */
export const puo = (S) => !S.fine && S.attesa >= ATTESA;

/**
 * Un passo della simulazione. dir: la direzione della bracciata (0-63) o -1 se non c'è.
 * Gli eventi del passo (per suoni, scritte e testi) restano in S.eventi fino al passo dopo.
 */
export function avanza(m, S, dir = -1) {
  if (S.eventi.length) S.eventi = [];
  if (S.fine) return S;
  S.t += 1; S.attesa += 1;
  if (S.salvo > 0) S.salvo -= 1;

  // la bracciata
  if (dir >= 0 && S.attesa >= ATTESA) {
    const aTempo = S.attesa >= A_TEMPO[0] && S.attesa <= A_TEMPO[1];
    S.ritmo = aTempo ? S.ritmo + 1 : 0;
    S.ritmoMax = Math.max(S.ritmoMax, S.ritmo);
    S.bracciate += 1; if (aTempo) S.aTempo += 1;
    const f = forza(S.attesa, S.ritmo, S.braccia), [cx, cs] = VERSI[dir];
    S.attesa = 0;
    if (S.impigliato > 0) {
      S.impigliato -= 1;
      if (S.impigliato === 0) { S.tolti[S.rete] = 1; S.rete = -1; S.salvo = 40; evento(S, 'libero'); } else evento(S, 'strappo', { restano: S.impigliato });
    }
    if (S.impigliato === 0) { S.vx += cx * SPINTA * f; S.vs += cs * SPINTA * f; }
    evento(S, 'bracciata', { dir, forza: f, aTempo, ritmo: S.ritmo });
  }

  // l'acqua
  acqua(m, S.x, S.s, flusso);
  const vicine = m.blocchi[Math.max(0, Math.min(m.blocchi.length - 1, Math.floor(S.s / 100)))];
  for (const o of vicine) {
    if (o.t === 'vortice') {
      const dx = S.x - o.x, ds = S.s - o.s, d = Math.sqrt(dx * dx + ds * ds);
      if (d < o.r && d > 0.01) {
        const q = d / o.r, giro = o.forza * 4 * q * (1 - q) * o.verso, dentro = o.forza * 0.42 * (1 - q);
        flusso[0] += (-ds * giro - dx * dentro) / d; flusso[1] += (dx * giro - ds * dentro) / d;
      }
    } else if (o.t === 'laterale') {
      const q = Math.abs(S.s - o.s) / (o.alto / 2);
      if (q < 1) flusso[0] -= o.lato * o.forza * (1 - q * q);
    }
  }
  if (S.impigliato > 0) { S.vx = 0; S.vs = 0; } else {
    S.vx += (flusso[0] - S.vx) * FRENO * DT; S.vs += (flusso[1] - S.vs) * FRENO * DT;
    S.x += S.vx * DT; S.s += S.vs * DT;
  }

  // gli ostacoli, i rifiuti e i punti di raccolta
  for (const o of vicine) {
    if (o.t === 'rifiuto') {
      if (S.tolti[o.i]) continue;
      const dx = S.x - o.x, ds = S.s - o.s;
      if (dx * dx + ds * ds < PRESA * PRESA) prendi(S, o.k, o.x, o.s, () => { S.tolti[o.i] = 1; });
    } else if (o.t === 'scoglio') {
      const dx = S.x - o.x, ds = S.s - o.s, r = o.r + RAGGIO, d2 = dx * dx + ds * ds;
      if (d2 < r * r && d2 > 0) { const v = rimbalza(S, dx, ds, Math.sqrt(d2), r, 0.5); if (v > 60) evento(S, 'urto', { v }); }
    } else if (o.t === 'muro') {
      const v = S.vx * S.vx + S.vs * S.vs;
      if (contro(S, o) && v > 8000) evento(S, 'urto', { v: Math.sqrt(v) });
    } else if (o.t === 'rete') {
      if (!S.tolti[o.i] && S.impigliato === 0 && S.salvo === 0 && Math.abs(S.s - o.s) < 11 && S.x > o.x0 - 8 && S.x < o.x1 + 8) {
        S.impigliato = 3; S.rete = o.i; S.reti += 1; S.serie = 0; S.ritmo = 0; S.s = o.s;
        evento(S, 'rete', { persi: lasciaCarico(S, Math.ceil(S.carico.length / 2)), pesci: scappano(S) });
      }
    } else if (o.t === 'scarico') {
      if (S.salvo === 0 && sporca(m, o, S.x, S.s, S.t)) {
        S.vite -= 1; S.salvo = 110; S.scarichi += 1; S.serie = 0; S.ritmo = 0; S.vs -= 130; S.vx -= o.lato * 60;
        evento(S, 'scarico', { vite: S.vite, pesci: scappano(S) });
        if (S.vite <= 0) S.fine = 'vite';
      }
    } else if (o.t === 'goccia') {
      const dx = S.x - o.x, ds = S.s - o.s;
      if (!S.tolti[o.i] && dx * dx + ds * ds < 1100) {
        S.tolti[o.i] = 1;
        const vita = S.vite < VITE;
        if (vita) { S.vite += 1; S.viteRese += 1; } else S.punti += PUNTI.goccia;
        evento(S, 'goccia', { vita, x: o.x, s: o.s });
      }
    } else if (o.t === 'punto' && S.braccia > 0) {
      const dx = S.x - o.x, ds = S.s - o.s;
      if (dx * dx + ds * ds < o.r * o.r) {
        const p = puntiConsegna(S.braccia, S.serie), otto = S.braccia === BRACCIA;
        S.punti += p; S.consegne += 1; S.consegnati += S.braccia; if (otto) S.pieni += 1;
        evento(S, 'consegna', { punti: p, braccia: S.braccia, otto, carico: S.carico, x: o.x, s: o.s, lato: o.lato, mult: moltiplicatore(S.serie) });
        S.carico = []; S.braccia = 0;
      }
    }
  }
  for (const o of m.tronchi) {
    if (o.tratto !== S.tratto) continue;
    const [x, s] = doveTronco(m, o, S.t);
    if (Math.abs(S.s - s) > 40) continue;
    const px = Math.max(x - o.mezza, Math.min(x + o.mezza, S.x)), dx = S.x - px, ds = S.s - s, r = RAGGIO + 8, d2 = dx * dx + ds * ds;
    if (d2 < r * r && d2 > 0) {
      rimbalza(S, dx, ds, Math.sqrt(d2), r, 0.6);
      if (S.salvo === 0) { S.vs -= 90; S.salvo = 50; S.urti += 1; S.ritmo = 0; evento(S, 'tronco', { persi: lasciaCarico(S, Math.min(1, S.carico.length)) }); }
    }
  }

  // i rifiuti scappati di mano: scendono con la corrente e si possono riprendere
  if (S.persi.length) {
    for (const p of S.persi) {
      p.eta += 1;
      acqua(m, p.x, p.s, flusso);
      p.vx += (flusso[0] - p.vx) * 2.4 * DT; p.vs += (flusso[1] * 0.45 - p.vs) * 2.4 * DT;
      p.x += p.vx * DT; p.s += p.vs * DT;
      const c = centro(m, p.s), w = meta(m, p.s) - 12;
      p.x = Math.max(c - w, Math.min(c + w, p.x));
      const dx = S.x - p.x, ds = S.s - p.s;
      if (p.eta > 35 && dx * dx + ds * ds < PRESA * PRESA) prendi(S, p.k, p.x, p.s, () => { p.eta = 9999; });
    }
    S.persi = S.persi.filter((p) => p.eta < 700);
  }

  // le rive, il confine del tratto, la sorgente
  const c = centro(m, S.s), w = meta(m, S.s) - RAGGIO;
  if (S.x < c - w) { S.x = c - w; if (S.vx < 0) S.vx *= -0.3; } else if (S.x > c + w) { S.x = c + w; if (S.vx > 0) S.vx *= -0.3; }
  const sotto = TRATTI[S.tratto].da + 14;
  if (S.s < sotto) { S.s = sotto; if (S.vs < 0) S.vs = 0; }

  guidaPesci(m, S);

  if (S.s >= TRATTI[S.tratto].a - (S.tratto === TRATTI.length - 1 ? 26 : 0)) {
    S.punti += PUNTI.tratto;
    if (S.tratto === TRATTI.length - 1) {
      S.fine = 'sorgente';
      const resta = Math.floor((PASSI_MAX - S.t) / PASSI);
      S.punti += PUNTI.sorgente + resta * PUNTI.secondo + S.vite * PUNTI.vita;
      evento(S, 'sorgente', { resta });
    } else { S.tratto += 1; evento(S, 'tratto', { tratto: S.tratto }); }
  }
  if (!S.fine && S.t >= PASSI_MAX) S.fine = 'buio';
  return S;
}

function prendi(S, k, x, s, togli) {
  const b = RIFIUTI[k].braccia;
  if (S.impigliato > 0) return;
  if (S.braccia + b > BRACCIA) { if (S.t % 90 === 0) evento(S, 'pieno', {}); return; }
  togli();
  S.carico.push(k); S.braccia += b; S.serie += 1; S.migliore = Math.max(S.migliore, S.serie);
  evento(S, 'preso', { k, x, s, braccia: S.braccia, posto: S.carico.length - 1 });
}

/** I pesci sotto la briglia seguono il Polpo, uno dietro l'altro, sulla sua scia. */
function guidaPesci(m, S) {
  const q = (S.t % 128) * 2;
  S.scia[q] = S.x; S.scia[q + 1] = S.s;
  if (S.tratto < 2) return;
  m.pesci.forEach((casa, i) => {
    const p = S.pesci[i], b = m.briglie[casa.briglia];
    if (p.stato === 2 || b.tratto !== S.tratto) return;
    if (p.stato === 0) {
      p.x += (casa.x - p.x) * 0.03; p.s += (casa.s - p.s) * 0.03;
      const dx = S.x - p.x, ds = S.s - p.s;
      if (S.salvo < 60 && S.impigliato === 0 && dx * dx + ds * ds < 3000 && S.s < b.s) { p.stato = 1; S.guida += 1; p.posto = S.guida; p.da = S.t; evento(S, 'pesce', { quanti: S.guida }); }
      return;
    }
    const r = ((S.t - Math.min(S.t - p.da, 13 * p.posto) + 128 * 4) % 128) * 2;
    p.x += (S.scia[r] - p.x) * 0.22; p.s += (S.scia[r + 1] - p.s) * 0.22;
    if (p.s > b.s + SCALA.lungo - 10) {
      p.stato = 2; S.pesciSalvi += 1; S.punti += PUNTI.pesce;
      const banco = m.pesci.every((x, j) => x.briglia !== casa.briglia || S.pesci[j].stato === 2);
      if (banco) S.punti += PUNTI.banco;
      evento(S, 'pesceSalvo', { x: p.x, s: p.s, banco });
    }
  });
}

// ---------------------------------------------------------------- la partita rifatta dalle mosse

/**
 * Rifà una partita dalle bracciate: b = [attesa, direzione, attesa, direzione, ...], con l'attesa in passi
 * dalla bracciata prima. Lancia un errore se le mosse sono impossibili.
 */
export function simula(b, seme) {
  if (!Array.isArray(b) || b.length % 2 || b.length > 2 * Math.ceil(PASSI_MAX / ATTESA)) throw new Error('bracciate non valide');
  const m = preparaPartita(seme), S = nuovoStato(m);
  for (let i = 0; i < b.length; i += 2) {
    const [attesa, dir] = [b[i], b[i + 1]];
    if (!Number.isInteger(attesa) || !Number.isInteger(dir) || dir < 0 || dir >= DIREZIONI) throw new Error('bracciata non valida');
    if (attesa < (i ? ATTESA : 1) || attesa > PASSI_MAX) throw new Error('bracciata troppo presto');
    for (let k = 1; k < attesa && !S.fine; k++) avanza(m, S, -1);
    if (S.fine) throw new Error('partita già finita');
    avanza(m, S, dir);
  }
  while (!S.fine) avanza(m, S, -1);
  return S;
}

/** I punti veri di una partita { b: [...] }, dalle sole bracciate. */
export function punteggio(partita, seme) {
  if (!partita || typeof partita !== 'object' || !Array.isArray(partita.b)) throw new Error('bracciate mancanti');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  return simula(partita.b, seme).punti;
}

/** La direzione (0-63) più vicina a un vettore: x verso destra, s verso la sorgente. */
export function direzione(x, s) {
  if (!x && !s) return 16;
  return ((Math.round(Math.atan2(s, x) / (2 * Math.PI) * DIREZIONI) % DIREZIONI) + DIREZIONI) % DIREZIONI; // solo per i comandi: alla classifica va già il numero
}

// ---------------------------------------------------------------- premi

export const LIVELLI = ['', ...TRATTI.map((t, i) => `Tratto ${i + 1}: ${t.nome.replace(/^La /, 'la ')}, ${t.testo}`)];

export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Primo tuffo', come: 'Finisci una partita' },
  otto: { icona: '🐙', nome: 'Otto braccia piene', come: 'Consegna otto braccia piene in una volta' },
  ritmo: { icona: '🥁', nome: 'A tempo', come: '12 bracciate a tempo di fila' },
  banco: { icona: '🐟', nome: 'Capobanco', come: 'Porta 4 pesci oltre le briglie in una partita' },
  scala: { icona: '🪜', nome: 'Tutti a monte', come: 'Porta tutti i 12 pesci oltre le briglie' },
  sorgente: { icona: '⛰️', nome: 'Sorgente', come: 'Arriva alla sorgente prima che faccia buio' },
  pulita: { icona: '💧', nome: 'Acqua chiara', come: 'Arriva alla sorgente senza mai toccare l\'acqua di uno scarico' },
  fiume: { icona: '🧺', nome: 'Fiume pulito', come: 'Consegna 60 braccia di rifiuti in una partita' },
};

export function medaglieGuadagnate(S) {
  const m = ['prima'];
  if (S.pieni >= 1) m.push('otto');
  if (S.ritmoMax >= 12) m.push('ritmo');
  if (S.pesciSalvi >= 4) m.push('banco');
  if (S.pesciSalvi >= 12) m.push('scala');
  if (S.fine === 'sorgente') m.push('sorgente');
  if (S.fine === 'sorgente' && !S.scarichi) m.push('pulita');
  if (S.consegnati >= 60) m.push('fiume');
  return m;
}

export const TITOLI = [[0, 'Girino di foce'], [300, 'Nuotatore di pianura'], [800, 'Barcaiolo di città'], [1500, 'Guida dei pesci'], [2500, 'Polpo di sorgente']];

export function testoCondivisione(S) {
  const dove = S.fine === 'sorgente' ? 'Ho risalito il fiume fino alla sorgente' : `Ho risalito il fiume fino a: ${TRATTI[S.tratto].nome.toLowerCase()}`;
  return `${dove} con il Polpo civico: ${S.consegnati} braccia di rifiuti portate a riva, ${S.pesciSalvi} pesci oltre le briglie, ${S.punti} punti. E tu?`;
}
