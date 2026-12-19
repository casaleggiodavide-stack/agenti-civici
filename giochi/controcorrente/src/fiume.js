// Controcorrente: il fiume. Da un seme nasce sempre lo stesso fiume, dalla foce alla sorgente.
// La posizione lungo il fiume è «s» (cresce verso la sorgente), quella da riva a riva è «x».
// Tutti i conti usano solo somme, prodotti, divisioni e radici: danno lo stesso risultato in ogni
// browser e nel servizio della classifica (Math.sin e simili no: per questo qui c'è «seno»).
import { caso } from '../../comune/premi.js';

export const TRATTI = [
  { id: 'foce', nome: 'La foce', testo: 'acqua larga e lenta', lung: 1600, meta: 158, corrente: 44, moduli: ['vuoto', 'scogli', 'vortice'], poi: ['scogli', 'vortice', 'facili'] },
  { id: 'pianura', nome: 'La pianura', testo: 'canali che ti spingono di lato', lung: 1800, meta: 144, corrente: 56, moduli: ['laterale', 'rete', 'vortice'], poi: ['scarico', 'laterale', 'rete'] },
  { id: 'citta', nome: 'La città', testo: 'piloni e scarichi a intermittenza', lung: 2250, meta: 126, corrente: 68, moduli: ['piloni', 'scarico', 'vortice'], poi: ['scarico', 'piloni', 'rete'], briglia: 3 },
  { id: 'collina', nome: 'La collina', testo: 'sassi, mulinelli e tronchi', lung: 2250, meta: 118, corrente: 82, moduli: ['scogli', 'vortice', 'scarico'], poi: ['scogli', 'laterale', 'rete'], briglia: 4, tronchi: 2 },
  { id: 'montagna', nome: 'La montagna', testo: 'stretta, veloce, fredda', lung: 2250, meta: 106, corrente: 96, moduli: ['scogli', 'vortice', 'scogli'], poi: ['scarico', 'scogli', 'vortice'], briglia: 5, tronchi: 3 },
];
TRATTI.reduce((a, t, i) => { t.n = i; t.da = a; t.a = a + t.lung; return t.a; }, 0);
export const LUNGHEZZA = TRATTI[TRATTI.length - 1].a;
export const CODA = 320;                 // dalla briglia alla fine del tratto
export const SCALA = { largo: 74, lungo: 150 }; // la scala di risalita accanto alla riva

/** I rifiuti: quante braccia occupano. */
export const RIFIUTI = [
  { id: 'bottiglia', nome: 'una bottiglia', braccia: 1 },
  { id: 'lattina', nome: 'una lattina', braccia: 1 },
  { id: 'sacchetto', nome: 'un sacchetto', braccia: 1 },
  { id: 'bicchiere', nome: 'un bicchiere', braccia: 1 },
  { id: 'copertone', nome: 'un copertone', braccia: 2 },
];

const PI2 = 6.283185307179586;
/** Seno ripetibile ovunque (solo operazioni esatte dello standard dei numeri). */
export function seno(a) {
  let q = a / PI2; q -= Math.floor(q);           // 0..1
  const segno = q < 0.5 ? 1 : -1; if (q >= 0.5) q -= 0.5;
  if (q > 0.25) q = 0.5 - q;
  const y = q * PI2, y2 = y * y;
  return segno * y * (1 - y2 / 6 * (1 - y2 / 20 * (1 - y2 / 42 * (1 - y2 / 72))));
}
export const coseno = (a) => seno(a + PI2 / 4);

/** Le 64 direzioni di una bracciata: 0 a destra, 16 verso la sorgente, 32 a sinistra, 48 verso la foce. */
export const DIREZIONI = 64;
export const VERSI = Array.from({ length: DIREZIONI }, (_, k) => [coseno(k * PI2 / DIREZIONI), seno(k * PI2 / DIREZIONI)]);

const G = 20, MARGINE = 800;             // un punto del letto del fiume ogni 20 unità
export const tratto = (s) => { for (const t of TRATTI) if (s < t.a) return t; return TRATTI[TRATTI.length - 1]; };

const leggi = (v, s) => {
  const p = (s + MARGINE) / G, i = Math.max(0, Math.min(v.length - 2, Math.floor(p)));
  return v[i] + (v[i + 1] - v[i]) * (p - i);
};
export const centro = (m, s) => leggi(m.cx, s);
export const meta = (m, s) => leggi(m.hw, s);
export const pendenza = (m, s) => { const i = Math.max(0, Math.min(m.cx.length - 2, Math.floor((s + MARGINE) / G))); return (m.cx[i + 1] - m.cx[i]) / G; };

const liscio = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));

/** Tutto il fiume di una partita, dal seme: letto, ostacoli, rifiuti, punti di raccolta, briglie e pesci. */
export function preparaPartita(seme) {
  const rnd = caso(`${seme}-controcorrente`);
  const fra = (a, b) => a + rnd() * (b - a);
  const n = Math.ceil((LUNGHEZZA + 2 * MARGINE) / G) + 1;
  const cx = new Array(n), hw = new Array(n);
  const onde = [[fra(0, PI2), 1 / 210, 34], [fra(0, PI2), 1 / 133, 19], [fra(0, PI2), 1 / 71, 6]];
  const grezzo = (s) => onde.reduce((v, [f, k, a]) => v + a * seno(s * k + f), 0);
  const briglie = TRATTI.filter((t) => t.briglia).map((t) => ({ s: t.a - CODA, tratto: t.n }));
  for (let i = 0; i < n; i++) {
    const s = i * G - MARGINE;
    let x = grezzo(s);
    for (const b of briglie) { // vicino alle briglie il fiume corre dritto
      const d = Math.max(0, s < b.s ? b.s - 90 - s : s - b.s - 190);
      const q = 1 - liscio(d / 220);
      if (q > 0) x += (grezzo(b.s) - x) * q;
    }
    cx[i] = x;
    const t = tratto(s), dopo = TRATTI[t.n + 1];
    let w = t.meta;
    if (dopo) w += (dopo.meta - t.meta) * liscio((s - (t.a - 160)) / 160);
    if (s > LUNGHEZZA - 60) w = Math.max(64, w - (s - LUNGHEZZA + 60) * 0.35); // la sorgente si stringe
    hw[i] = w;
  }
  const m = { seme, cx, hw, cose: [], tronchi: [], briglie, pesci: [] };
  const metti = (o, s0, s1) => { o.i = m.cose.length; o.s0 = s0; o.s1 = s1; m.cose.push(o); return o; };
  const dove = (s, u) => centro(m, s) + u * meta(m, s);

  const solidi = [];
  const libero = (x, s, r) => solidi.every((o) => (o.r ? (o.x - x) ** 2 + (o.s - s) ** 2 > (o.r + r) ** 2 : x < o.x0 - r || x > o.x1 + r || s < o.sa - r || s > o.sb + r));
  const rifiuto = (s, u, k = null) => {
    for (let prova = 0; prova < 12; prova++) {
      const ss = s + prova * 9 * (prova % 2 ? 1 : -1), x = dove(ss, Math.max(-0.82, Math.min(0.82, u)));
      if (!libero(x, ss, 20)) continue;
      const q = k ?? (rnd() < 0.14 ? 4 : Math.floor(rnd() * 4));
      metti({ t: 'rifiuto', x, s: ss, k: q }, ss - 60, ss + 60);
      return;
    }
  };

  const MODULI = {
    vuoto(s) { rifiuto(s - 40, fra(-0.3, 0.3)); rifiuto(s + 20, fra(-0.6, 0.6)); rifiuto(s + 90, fra(-0.6, 0.6)); },
    // quattro rifiuti leggeri in fila, al centro del fiume: insegnano la bracciata (nella foce, dove non ci sono reti)
    facili(s) { const verso = rnd() < 0.5 ? -1 : 1; for (let j = 0; j < 4; j++) rifiuto(s - 75 + j * 50, verso * [0.1, 0.22, 0.1, -0.08][j], Math.floor(rnd() * 4)); },
    scogli(s, t) {
      const quanti = t.n === 0 ? 2 : t.n === 3 ? 3 : 4, lato = rnd() < 0.5 ? -1 : 1;
      for (let j = 0; j < quanti; j++) {
        const ss = s - 70 + j * (170 / quanti), u = (j % 2 ? -lato : lato) * fra(0.2, 0.62);
        const o = { t: 'scoglio', x: dove(ss, u), s: ss, r: fra(16, 25) };
        solidi.push(o); metti(o, ss - 50, ss + 50);
        if (j < 3) rifiuto(ss - o.r - 26, u + fra(-0.12, 0.12)); // i rifiuti si fermano a valle del sasso
      }
    },
    vortice(s, t) {
      const r = fra(62, 78) * (t.meta < 112 ? 0.85 : 1), u = fra(-0.35, 0.35);
      metti({ t: 'vortice', x: dove(s, u), s, r, forza: 120 + t.n * 14, verso: rnd() < 0.5 ? -1 : 1 }, s - r - 10, s + r + 10);
      rifiuto(s, u); rifiuto(s + fra(30, 46), u + fra(-0.2, 0.2)); if (rnd() < 0.6) rifiuto(s - 105, fra(-0.7, 0.7));
    },
    rete(s, t) {
      const lato = rnd() < 0.5 ? -1 : 1, w = meta(m, s), c = centro(m, s);
      const lung = 2 * w - Math.max(96, 130 - t.n * 8); // dall'altra parte si passa sempre
      const riva = c + lato * w, punta = riva - lato * lung;
      metti({ t: 'rete', s, x0: Math.min(riva, punta), x1: Math.max(riva, punta), lato }, s - 50, s + 50);
      rifiuto(s + 48, lato * fra(0.2, 0.6)); rifiuto(s + 70, lato * fra(-0.1, 0.3)); rifiuto(s - 75, lato * fra(-0.2, 0.5));
    },
    laterale(s, t) {
      const lato = rnd() < 0.5 ? -1 : 1;
      metti({ t: 'laterale', s, lato, alto: 120, forza: 92 + t.n * 12 }, s - 70, s + 70); // entra dalla riva «lato» e spinge verso l'altra
      rifiuto(s - 14, lato * fra(0.45, 0.75)); rifiuto(s + 34, lato * fra(0.3, 0.6)); if (rnd() < 0.5) rifiuto(s + 92, fra(-0.5, 0.5));
    },
    scarico(s, t) {
      const lato = rnd() < 0.5 ? -1 : 1;
      metti({ t: 'scarico', s: s + 70, lato, lungo: 175, esce: meta(m, s) * fra(0.72, 0.98), ciclo: 300 - t.n * 12, attivo: 140, fase: Math.floor(fra(0, 290)) }, s - 130, s + 100);
      rifiuto(s - 20, lato * fra(0.35, 0.7)); rifiuto(s + 18, lato * fra(0.3, 0.6)); if (rnd() < 0.6) rifiuto(s + 110, lato * fra(0, 0.6));
    },
    piloni(s) {
      for (const u of [-0.42, 0.42]) {
        const x = dove(s, u), o = { t: 'muro', tipo: 'pilone', x0: x - 15, x1: x + 15, sa: s - 34, sb: s + 34 };
        solidi.push(o); metti(o, s - 70, s + 70);
      }
      rifiuto(s - 62, 0.42); rifiuto(s - 60, -0.42); if (rnd() < 0.7) rifiuto(s + 62, fra(-0.2, 0.2));
    },
  };
  const mescola = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  let latoPunto = rnd() < 0.5 ? -1 : 1;
  const punto = (s) => { latoPunto = -latoPunto; metti({ t: 'punto', s, lato: latoPunto, x: dove(s, latoPunto * 0.9), r: 78 }, s - 90, s + 90); };
  for (const t of TRATTI) {
    const fine = t.a - (t.briglia ? CODA + 250 : 70), inizio = t.da + (t.n ? 110 : 190);
    const passi = 6 + 1, largo = (fine - inizio) / passi; // sei ostacoli e, in mezzo, un punto di raccolta
    // il primo ostacolo del primo tratto è sempre il più facile: si impara a nuotare
    const primi = t.n === 0 ? t.moduli : mescola(t.moduli), elenco = [...primi, 'punto', ...mescola(t.poi)];
    elenco.forEach((nome, j) => {
      const s = inizio + largo * (j + 0.5);
      if (nome === 'punto') { punto(s); rifiuto(s - 70, fra(-0.6, 0.6)); } else MODULI[nome](s, t);
    });
    punto(t.briglia ? t.a - CODA - 190 : t.a - 60);
    if (t.n === TRATTI.length - 1) punto(t.a - 85); // l'ultima cesta, accanto alla sorgente
    if (t.n > 0) { // una goccia d'acqua pulita: ridà una vita
      const s = inizio + largo * 4 + fra(-10, 10); metti({ t: 'goccia', x: dove(s, -latoPunto * 0.6), s }, s - 50, s + 50);
    }
    for (let j = 0; j < (t.tronchi || 0); j++) m.tronchi.push({ tratto: t.n, da: t.da + 60, a: t.a - CODA - 60, u: -0.55 + (j + fra(0.1, 0.9)) * (1.1 / t.tronchi), v: t.corrente * 0.62 + fra(0, 16), fase: fra(0, t.lung), mezza: 25 });
  }
  for (const b of briglie) {
    const t = TRATTI[b.tratto], c = centro(m, b.s), w = meta(m, b.s);
    b.lato = rnd() < 0.5 ? -1 : 1;
    b.muro = c + b.lato * (w - SCALA.largo);  // il muretto che separa la scala dal fiume
    b.riva = c + b.lato * w;
    const tra = (a, z) => ({ x0: Math.min(a, z), x1: Math.max(a, z) });
    metti({ t: 'muro', tipo: 'briglia', ...tra(c - b.lato * (w + 20), b.muro), sa: b.s - 12, sb: b.s + 14 }, b.s - 60, b.s + 60);
    metti({ t: 'muro', tipo: 'muretto', ...tra(b.muro - 4, b.muro + 4), sa: b.s - 14, sb: b.s + SCALA.lungo }, b.s - 60, b.s + SCALA.lungo + 50);
    metti({ t: 'muro', tipo: 'gradino', ...tra(b.riva + b.lato * 10, b.riva - b.lato * 26), sa: b.s + 34, sb: b.s + 42 }, b.s, b.s + 90);
    metti({ t: 'muro', tipo: 'gradino', ...tra(b.muro, b.muro + b.lato * 26), sa: b.s + 92, sb: b.s + 100 }, b.s + 50, b.s + 150);
    for (let j = 0; j < t.briglia; j++) m.pesci.push({ briglia: briglie.indexOf(b), x: c - b.lato * w * fra(-0.1, 0.65), s: b.s - fra(50, 120) });
    rifiuto(b.s + 210, fra(-0.6, 0.6)); rifiuto(b.s + 250, fra(-0.6, 0.6));
  }
  // per ogni pezzo di fiume, solo le cose che lo toccano: così ogni passo della simulazione costa poco
  m.blocchi = Array.from({ length: Math.ceil(LUNGHEZZA / 100) + 4 }, () => []);
  for (const o of m.cose) for (let b = Math.max(0, Math.floor(o.s0 / 100)); b <= Math.min(m.blocchi.length - 1, Math.floor(o.s1 / 100)); b++) m.blocchi[b].push(o);
  m.braccia = m.cose.reduce((a, o) => a + (o.t === 'rifiuto' ? RIFIUTI[o.k].braccia : 0), 0);
  return m;
}

/** La macchia di uno scarico al passo t: [coda, testa] lungo il fiume, a valle del tubo. Null se l'acqua è pulita. */
export function macchia(o, t) {
  const c = (t + o.fase) % o.ciclo, testa = Math.min(o.lungo, c * 2.4), coda = c > o.attivo ? (c - o.attivo) * 2.4 : -12;
  return coda >= o.lungo ? null : [coda, testa];
}
/** Quanto manca (in passi) perché lo scarico riparta: serve al segnale che lampeggia. */
export const riparte = (o, t) => o.ciclo - ((t + o.fase) % o.ciclo);
/** Il centro e la mezza larghezza della macchia a distanza d a valle del tubo. */
export function sezioneMacchia(m, o, d) {
  const q = d < 0 ? 0 : d > 80 ? 1 : d / 80, s = o.s - d;
  return [centro(m, s) + o.lato * (meta(m, s) - 6 - o.esce * q * (2 - q)), 15 + (d > 0 ? d * 0.09 : 0)];
}
export function sporca(m, o, x, s, t) {
  const mac = macchia(o, t);
  if (!mac) return false;
  const d = o.s - s;
  if (d < mac[0] - 6 || d > mac[1] + 6) return false;
  const [c, w] = sezioneMacchia(m, o, d);
  return Math.abs(x - c) < w + 6;
}

/** Dove sta un tronco al passo t: scende con la corrente e ricomincia dall'alto. */
export function doveTronco(m, o, t) {
  const giro = o.a - o.da, p = (t * o.v / 60 + o.fase) % giro, s = o.a - p;
  return [centro(m, s) + o.u * meta(m, s), s];
}

/** La velocità dell'acqua in un punto: più forte al centro, più lenta lungo le rive, come nei fiumi veri. */
export function acqua(m, x, s, fuori) {
  const t = tratto(s), w = meta(m, s), u = (x - centro(m, s)) / w;
  let v = t.corrente * Math.max(0.3, 1 - 0.62 * u * u);
  const b = m.briglie[t.n - 2];
  if (b) {
    const d = s - b.s, scala = (x - b.muro) * b.lato > 0;
    if (d > -16 && d < SCALA.lungo && scala) v *= 0.55;       // nella scala l'acqua scende piano
    else if (d > -90 && d < 0 && !scala) v *= 1.35;           // sotto la briglia ribolle
    else if (d >= 0 && d < 260) v *= 0.6;                     // a monte si allarga e rallenta
  }
  fuori[0] = -v * pendenza(m, s); fuori[1] = -v;
  return fuori;
}
