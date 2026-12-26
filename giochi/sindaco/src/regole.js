// Sindaco per un mandato: le regole del gioco, senza disegno, così si possono provare e la classifica può rifare i conti.
// Cinque anni, dieci semestri (o la partita breve: i primi due anni, quattro semestri). Ogni semestre due richieste (una può essere un imprevisto): per ognuna scegli la borsa con cui pagarla, o rinvii.
//   c  spesa corrente: il margine dell'anno dopo le spese fisse e il fondo crediti dubbi; a fine anno quel che resta va in avanzo
//   i  investimenti: entrate che pagano solo opere; quel che resta si porta avanti
//   m  mutuo: solo opere; la rata pesa sulla spesa corrente dall'anno dopo
//   a  avanzo: i risparmi; spese di una volta sola e opere
//   n  non ora         d  disavanzo: solo per gli obblighi, quando nessuna borsa basta
// Gli importi sono in euro per abitante: così la partita è la stessa in un Comune da 8.000 o da 33.000 abitanti.

import { RICHIESTE, IMPREVISTI, ENTRATE, REGOLE, MISSIONI, PER_ID, TEMI, NOMI, TIPI, VERIFICATO } from './richieste.js';
import { caso } from '../../comune/premi.js';

export { RICHIESTE, IMPREVISTI, ENTRATE, REGOLE, MISSIONI, PER_ID, TEMI, NOMI, TIPI, VERIFICATO };

export const TURNI = 10;
export const TURNI_BREVE = 4;         // la partita breve: i primi due anni. È quella della sfida del giorno
// Nella partita breve ogni semestre vale due volte e mezzo e si parte da un Comune un po' trascurato: tarato con partite simulate, così i punti
// restano sulla scala del mandato intero (chi gioca bene arriva un po' sotto, chi rinvia tutto resta in fondo) e il titolo più alto resta al mandato.
export const PESO_BREVE = 2.5;
/** Quanti semestri dura la partita: lo dice il seme. Breve la sfida del giorno (il seme è la data) e i semi che cominciano con «b-». */
export const turniDi = (seme) => (/^(\d{4}-\d{2}-\d{2}|b-.*)$/.test(String(seme)) ? TURNI_BREVE : TURNI);
export const semeBreve = (coda) => `b-${String(coda).replace(/[^a-z0-9]/g, '').slice(0, 10)}`;
const durata = (s) => s.turni || TURNI;
export const breve = (s) => durata(s) < TURNI;
export const PER_TURNO = 2;            // gli imprevisti e i lavori che tornano prendono il posto di una richiesta nuova
export const BORSE = { c: 'Spesa corrente', i: 'Investimenti', m: 'Mutuo', a: 'Avanzo' };

// i conti di partenza e di ogni anno (euro per abitante)
export const LORDO = 37;              // entrate correnti non ancora impegnate, prima del fondo crediti dubbi
export const FCDE = 14;               // accantonamento annuo al fondo crediti di dubbia esigibilità
export const RINCARI = 1.5;           // ogni anno le spese fisse crescono
export const OPERE_ANNO = 23.5;         // entrate per investimenti di ogni anno
export const AVANZO = 37;             // avanzo libero ereditato
export const ENTRATE_CORRENTI = 880;  // per il tetto agli interessi (titoli 1-3, ordine di grandezza delle mediane)
export const INTERESSI = 5;           // interessi dei vecchi mutui
export const TASSO = 0.04;
export const ANNI_MUTUO = 15;
export const RATA = TASSO / (1 - (1 + TASSO) ** -ANNI_MUTUO); // rata annua per ogni euro preso in prestito (circa 9%)
export const PESO_DEBITO = 0.15;    // ogni euro di nuovi mutui toglie 0,15 punti ai conti, oltre alla rata
export const SOGLIA_DISSESTO = 12;

// gli indicatori
export const USURA = 4.8;               // manutenzione persa ogni semestre
export const BISOGNI = 3.7;               // servizi persi ogni semestre: i bisogni crescono
export const PARTENZA = { s: 52, m: 50, f: 50 };
export const PARTENZA_BREVE = { s: 47, m: 46, f: 47 };
export const EQUILIBRIO = 45;         // semestre in equilibrio: tutti e quattro gli indicatori almeno qui
export const ROSSO = 30;
export const CRITICO = 40;            // sotto questa soglia un indicatore trascina giù gli altri
// quanto vale ogni indicatore a fine semestre: [da, nome, tono, punti]
export const FASCE = [[60, 'forte', 'forte', 25], [EQUILIBRIO, 'regge', 'si', 15], [ROSSO, 'debole', 'forse', 0], [0, 'in rosso', 'no', -20]];
export const fasciaDi = (v) => FASCE.find(([da]) => v >= da);
export const BONUS_EQUILIBRIO = 20;   // semestre in equilibrio
export const BONUS_SERIE = 10;        // in più, dal terzo semestre in equilibrio di fila
export const COSTO_ERRORE = 5;        // una borsa vietata toccata quando la regola era già stata spiegata

export const r1 = (x) => Math.round(x * 10) / 10;
const fra = (x, a, b) => Math.min(b, Math.max(a, x));
export const annoDi = (turno) => Math.floor(turno / 2) + 1;
export const LIVELLI = ['', 'Primo anno: impari dove sono le borse', 'Secondo anno: tornano i lavori rinviati', 'Terzo anno: metà mandato', 'Quarto anno: gli imprevisti si fanno sentire', 'Ultimo anno: cosa lasci a chi viene dopo'];

/** La partita dal seme: il Comune, l'ordine delle richieste, gli imprevisti, le entrate, quanto oscillano i costi. */
export function preparaPartita(seme) {
  const r = caso(`${seme}-sindaco`);
  const mescola = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const nome = NOMI[Math.floor(r() * NOMI.length)];
  const [da, a] = [[6500, 9500], [12000, 18000], [24000, 38000]][Math.floor(r() * 3)];
  const abitanti = Math.round((da + r() * (a - da)) / 100) * 100;
  // il mazzo alterna i tipi: in ogni gruppo di cinque due opere da curare, un bando o un'altra opera, un servizio, una spesa di una volta
  const opere = mescola(RICHIESTE.filter((x) => x.tipo === 'inv' && !x.bando).map((x) => x.id));
  const bandi = mescola(RICHIESTE.filter((x) => x.bando).map((x) => x.id));
  const servizi = mescola(RICHIESTE.filter((x) => x.tipo === 'ric').map((x) => x.id));
  const unaVolta = mescola(RICHIESTE.filter((x) => x.tipo === 'una').map((x) => x.id));
  const mazzo = [];
  while (opere.length + bandi.length + servizi.length + unaVolta.length) {
    const g = [opere.shift(), servizi.shift(), unaVolta.shift(), opere.shift(), servizi.shift(), bandi.shift()].filter(Boolean);
    mazzo.push(...mescola(g));
  }
  const imprevisti = {}, entrate = {};
  mescola(IMPREVISTI.map((x) => x.id)).slice(0, 4).forEach((id, k) => { imprevisti[[2, 4, 6, 8][k]] = id; });
  mescola(ENTRATE.map((x) => x.id)).forEach((id, k) => { entrate[[1, 3, 5, 7][k]] = id; });
  const costi = {};
  for (const x of [...RICHIESTE, ...IMPREVISTI]) costi[x.id] = Math.max(x.costo < 10 ? 1 : 2, Math.round(x.costo * (0.9 + r() * 0.2) * 2) / 2);
  return { seme: String(seme), turni: turniDi(seme), nome, abitanti, mazzo, imprevisti, entrate, costi };
}

/** Il margine di spesa corrente di un anno (1-5, e 6 per chi viene dopo), prima della quota di disavanzo. */
export function margine(s, anno) {
  const ricorrenti = s.ricorrenti.reduce((t, x) => t + x.costo, 0);
  return r1(LORDO - s.fcde - RINCARI * (anno - 1) - ricorrenti - s.rate);
}

/** La quota di disavanzo da recuperare in un anno: al massimo tre anni, mai oltre la fine del mandato. */
export function quota(s, anno) {
  if (!s.disavanzo) return 0;
  const ultimo = durata(s) / 2, anni = anno > ultimo ? 1 : Math.min(3, ultimo - anno + 1);
  return r1(s.disavanzo / anni);
}

/** Il margine previsto per l'anno prossimo: è il bilancio triennale che il gioco fa vedere sempre. */
export const previsione = (s) => r1(margine(s, annoDi(s.turno) + 1) - quota(s, annoDi(s.turno) + 1));

/** Quanto sono solidi i conti, da 0 a 100: l'avanzo messo da parte, il margine dell'anno prossimo, il disavanzo. */
export function conti(s) {
  return fra(Math.round(20 + 0.5 * Math.min(s.borse.a, 80) + fra(previsione(s), -20, 40) - 1.5 * s.disavanzo - PESO_DEBITO * s.debito - (s.riequilibrio ? 15 : 0)), 0, 100);
}
export const indicatori = (s) => ({ c: conti(s), s: Math.round(s.ind.s), m: Math.round(s.ind.m), f: Math.round(s.ind.f) });

/** Le carte di un semestre: prima l'imprevisto, poi un lavoro rinviato che torna, poi le richieste nuove. */
function pesca(p, s) {
  const carte = [];
  const imp = p.imprevisti[s.turno];
  if (imp) {
    const x = PER_ID[imp], trascurato = !!x.cura && s.ind.m < EQUILIBRIO;
    carte.push({ id: imp, costo: trascurato ? r1(p.costi[imp] * 1.6) : p.costi[imp], obbligo: true, volta: 0, trascurato });
  }
  let ritorni = [...s.ritorni].sort((a, b) => a.turno - b.turno), mazzo = s.mazzo;
  const resto = [];
  let tornate = 0;
  for (const x of ritorni) {
    if (x.turno <= s.turno && carte.length < PER_TURNO && tornate < 1) { carte.push({ id: x.id, costo: x.costo, prima: x.prima, obbligo: !!x.obbligo, volta: x.volta, trascurato: false }); tornate += 1; } else resto.push(x);
  }
  ritorni = resto;
  while (carte.length < PER_TURNO && mazzo < p.mazzo.length) { const id = p.mazzo[mazzo]; mazzo += 1; carte.push({ id, costo: p.costi[id], obbligo: false, volta: 0, trascurato: false }); }
  return { ...s, carte, ritorni, mazzo };
}

export function nuovoStato(p) {
  return pesca(p, {
    turno: 0, turni: p.turni || TURNI, punti: 0, serie: 0, migliore: 0, equilibrati: 0, borse: { c: r1(LORDO - FCDE), i: OPERE_ANNO, a: AVANZO },
    fcde: FCDE, ricorrenti: [], rate: 0, debito: 0, disavanzo: 0, maiDisavanzo: true, riequilibrio: false, dissesto: false, finito: false,
    ind: { ...((p.turni || TURNI) < TURNI ? PARTENZA_BREVE : PARTENZA) }, usura: USURA, arrivi: [], ritorni: [], mazzo: 0, vincoli: {}, registro: [], spesa: {}, bandi: 0, errori: 0, storia: [], carte: [],
  });
}

// ---------------------------------------------------------------- pagare

/** Quanto costa adesso, tolto il contributo vincolato che si può usare. ric: quest'anno conta solo per i semestri che restano. */
function daPagare(s, carta, vincoli) {
  const x = PER_ID[carta.id];
  const base = x.tipo === 'ric' && s.turno % 2 === 1 ? r1(carta.costo / 2) : carta.costo;
  const sconto = x.tipo === 'inv' && x.tema ? Math.min(vincoli[x.tema] || 0, base) : 0;
  return { base, sconto, netto: r1(base - sconto) };
}

/** Fra quanti semestri arriva l'effetto di una richiesta pagata adesso. */
export function attesa(s, id) {
  const x = PER_ID[id];
  return x.tipo === 'inv' ? Math.max(1, (x.dopo || 1) + (x.costo >= 20 ? 1 : 0) - (s.ricorrenti.some((y) => y.id === 'geometra') ? 1 : 0)) : x.dopo || 1;
}
/** Quanto costerà una richiesta rinviata quando torna. */
export const costoRinviata = (c) => Math.round(c.costo * (c.volta >= 1 ? 1.5 : 1.3) * 2) / 2;

const no = (regola, testo) => ({ regola, testo });

/** Perché una borsa non può pagare quella spesa, o null. q: le borse come restano dopo le altre scelte. */
function ostacolo(q, carta, f) {
  const x = PER_ID[carta.id], { netto } = daPagare(q, carta, q.vincoli);
  if (f === 'n') return carta.obbligo ? no(x.regola || 'copertura', 'Questa non si può rinviare: scegli con quali soldi pagarla.') : null;
  if (!'cima'.includes(f)) return no('copertura', 'Scegli una borsa.');
  if (f === 'i' && x.tipo !== 'inv') return no('investimenti', 'I soldi per le opere non pagano la spesa di ogni giorno.');
  if (f === 'm' && x.tipo !== 'inv') return no('mutuo', x.tipo === 'ric' ? 'Niente mutui per servizi e stipendi: solo per investimenti.' : 'Niente mutui per questa spesa: non è un investimento.');
  if (f === 'a' && x.tipo === 'ric') return no('avanzo', 'L\'avanzo c\'è una volta sola, questa spesa torna ogni anno.');
  if (f !== 'm' && q.borse[f] < netto) return no('copertura', 'In questa borsa non c\'è abbastanza.');
  const dopo = previsione(q);
  if (carta.obbligo && x.tipo === 'ric') return null; // un obbligo si paga anche se stringe gli anni dopo
  const inPiu = (x.tipo === 'ric' ? carta.costo : 0) + (x.gestione || 0) - (x.risparmio || 0) + (f === 'm' ? netto * RATA : 0);
  if (f === 'm' && INTERESSI + (q.debito + netto) * TASSO > ENTRATE_CORRENTI * 0.1) return no('limite', 'Con questo mutuo gli interessi supererebbero il 10% delle entrate correnti.');
  if (inPiu > 0 && r1(dopo - inPiu) < 0) {
    if (f === 'm' && (x.gestione || 0) - (x.risparmio || 0) <= dopo) return no('triennio', 'La rata non ci sta: l\'anno prossimo il bilancio non andrebbe in pareggio.');
    return x.tipo === 'ric' ? no('triennio', 'Torna ogni anno, e l\'anno prossimo il bilancio non andrebbe in pareggio.') : no('gestione', 'L\'opera poi va gestita, e l\'anno prossimo i soldi per farlo non ci sono.');
  }
  return null;
}

/** Paga una carta con una borsa: restituisce le borse aggiornate (solo i soldi, non gli effetti). */
function paga(q, carta, f) {
  if (f === 'n') return q;
  const x = PER_ID[carta.id], { base, sconto, netto } = daPagare(q, carta, q.vincoli);
  const t = { ...q, borse: { ...q.borse }, vincoli: { ...q.vincoli }, spesa: { ...q.spesa } };
  if (sconto) t.vincoli[x.tema] = r1(t.vincoli[x.tema] - sconto);
  if (f === 'd') { // prima si usa tutto quello che c'è, poi resta il disavanzo
    let resta = netto;
    for (const b of x.tipo === 'ric' ? ['c'] : x.tipo === 'inv' ? ['c', 'i', 'a'] : ['c', 'a']) { const k = Math.min(resta, t.borse[b]); t.borse[b] = r1(t.borse[b] - k); resta = r1(resta - k); }
    t.disavanzo = r1(t.disavanzo + resta); t.maiDisavanzo = false;
  } else if (f === 'm') { t.rate = r1(t.rate + netto * RATA); t.debito = r1(t.debito + netto); } else t.borse[f] = r1(t.borse[f] - netto);
  if (x.tipo === 'ric') t.ricorrenti = [...t.ricorrenti, { id: carta.id, costo: carta.costo, obbligo: carta.obbligo }];
  if (x.gestione) t.ricorrenti = [...t.ricorrenti, { id: `${carta.id}+`, costo: x.gestione, obbligo: true }];
  if (x.risparmio) t.ricorrenti = [...t.ricorrenti, { id: `${carta.id}-`, costo: -x.risparmio, obbligo: true }];
  t.spesa[x.mis] = r1((t.spesa[x.mis] || 0) + base);
  return t;
}

/**
 * Le borse dopo le scelte fatte finora («», n, c, i, m, a, d per ognuna delle tre carte) e, per ogni carta e ogni borsa,
 * cosa la impedisce (null = si può). «d» compare solo per gli obblighi che nessuna borsa copre.
 */
export function prova(s, scelte) {
  const tranne = (i) => s.carte.reduce((q, c, k) => (k !== i && 'cima'.includes(scelte[k] || '-') ? paga(q, c, scelte[k]) : q), s);
  const carte = s.carte.map((c, i) => {
    const q = tranne(i);
    const perche = Object.fromEntries(['c', 'i', 'm', 'a', 'n'].map((f) => [f, ostacolo(q, c, f)]));
    const scoperto = c.obbligo && ['c', 'i', 'm', 'a'].every((f) => perche[f]);
    perche.d = scoperto ? null : no('equilibri', 'C\'è ancora una borsa che può pagare.');
    return { ...daPagare(q, c, q.vincoli), perche, scoperto };
  });
  let q = tranne(-1);
  s.carte.forEach((c, i) => { if (scelte[i] === 'd') q = paga(q, c, 'd'); });
  return { stato: q, carte, pronto: s.carte.every((_, i) => scelte[i] && !carte[i].perche[scelte[i]]) };
}

// ---------------------------------------------------------------- il tempo che passa

// Più un indicatore è basso, più rende occuparsene: a 50 il guadagno è pieno, a 30 è più di una volta e mezza, a 75 circa un terzo.
// Le perdite contano sempre per intero.
export const resa = (v, d) => d * fra(((100 - v) / 50) ** 1.5, 0, 1.8);
const passo = (v, d = 0) => fra(r1(v + (d > 0 ? resa(v, d) : d)), 0, 100);
const tocca = (ind, d) => ({ s: passo(ind.s, d.s), m: passo(ind.m, d.m), f: passo(ind.f, d.f) });

/** Chiude il semestre. mossa: una lettera per richiesta, più gli errori da pagare se ce ne sono («ia», «cn2»). Restituisce { stato, notizie }. Errore se è impossibile. */
export function chiudi(p, s, mossa) {
  if (s.finito) throw new Error('mandato già finito');
  const [, scelte, sbagli] = /^([a-z]*)([1-9]?)$/.exec(typeof mossa === 'string' ? mossa : '-') || [];
  const TURNI = durata(s); // qui dentro conta la durata di questa partita
  const errori = +(sbagli || 0);
  if (!scelte || scelte.length !== s.carte.length) throw new Error('serve una scelta per ogni richiesta');
  const pr = prova(s, scelte);
  s.carte.forEach((c, i) => { const o = !'cimand'.includes(scelte[i]) ? no('', 'scelta sconosciuta') : pr.carte[i].perche[scelte[i]]; if (o) throw new Error(`scelta impossibile per ${c.id}: ${o.testo}`); });
  const notizie = [];
  const di = (tipo, tono, e, testo, regola) => notizie.push({ tipo, tono, e, testo, regola });
  let t = { ...pr.stato, arrivi: [...s.arrivi], ritorni: [...s.ritorni], registro: [...s.registro], ind: { ...s.ind }, errori: s.errori + errori };

  s.carte.forEach((c, i) => {
    const x = PER_ID[c.id], f = scelte[i];
    t.registro.push({ turno: s.turno, id: c.id, f, costo: pr.carte[i].netto, pieno: c.costo, prima: c.prima || null, volta: c.volta, obbligo: c.obbligo });
    if (f === 'n') {
      t.ind = tocca(t.ind, { f: -x.rf });
      if (x.rinvio === 'peggiora') {
        const urgente = c.volta >= 1;
        t.ritorni.push({ id: c.id, turno: s.turno + 2, costo: costoRinviata(c), prima: c.prima || c.costo, volta: c.volta + 1, obbligo: urgente });
        t.ind = tocca(t.ind, { m: -2 });
      } else if (x.rinvio === 'torna' && c.volta < 1) t.ritorni.push({ id: c.id, turno: s.turno + 3, costo: c.costo, prima: null, volta: c.volta + 1 });
      else if (x.rinvio === 'perde') di('perso', 'no', x.e, `${x.t.replace('Bando: ', 'Bando perso, ')}: il contributo va ad altri Comuni.`);
      return;
    }
    if (x.bando) t.bandi += 1;
    if (x.usura) t.usura = r1(t.usura - x.usura);
    t.ind = tocca(t.ind, { f: x.f > 0 ? Math.ceil(x.f / 2) : x.f }); // metà della fiducia subito, il resto quando il lavoro è finito
    t.arrivi.push({ turno: s.turno + attesa(s, c.id), id: c.id, s: x.s, m: x.m, f: x.f > 0 ? Math.floor(x.f / 2) : 0, fcde: x.fcde || 0 });
  });

  // passa il semestre
  t.turno = s.turno + 1;
  t.ind = tocca(t.ind, { m: -t.usura, s: -BISOGNI });
  const fatti = [];
  for (const a of t.arrivi.filter((y) => y.turno <= t.turno || t.turno >= TURNI)) {
    const x = PER_ID[a.id];
    t.ind = tocca(t.ind, a);
    if (a.fcde) { t.fcde = r1(t.fcde + a.fcde); di('arriva', 'si', x.e, 'Si incassa di più: il fondo crediti dubbi scende.', 'fcde'); } else if (x.tipo !== 'una' && (a.s || a.m)) fatti.push(x);
  }
  if (fatti.length) notizie.push({ tipo: 'arriva', tono: 'si', e: '✅', testo: `Fatto: ${fatti.map((x) => x.e).join(' ')}`, nomi: fatti.map((x) => x.t).join(', ') });
  t.arrivi = t.arrivi.filter((y) => y.turno > t.turno && t.turno < TURNI);
  t.ind = { ...t.ind, f: r1(t.ind.f + 0.15 * ((t.ind.s + t.ind.m) / 2 - t.ind.f)) };

  // un indicatore trascurato trascina giù gli altri; uno forte aiuta
  if (t.turno < TURNI) {
    if (t.ind.m < CRITICO) { t.ind = tocca(t.ind, { s: -4 }); di('catena', 'no', '🚧', 'Manutenzione bassa: peggiorano anche i servizi.'); }
    if (t.ind.s < CRITICO) { t.ind = tocca(t.ind, { f: -5 }); di('catena', 'no', '😕', 'Servizi bassi: cala la fiducia.'); }
    if (conti(t) < CRITICO && t.arrivi.length) { t.arrivi = t.arrivi.map((a) => ({ ...a, turno: a.turno + 1 })); di('catena', 'no', '🧱', 'Conti bassi: i cantieri slittano.'); }
    if (t.ind.f >= 60) { t.ind = tocca(t.ind, { m: 2 }); di('catena', 'si', '🧹', 'Fiducia alta: i cittadini danno una mano.'); }
  }

  if (t.disavanzo > SOGLIA_DISSESTO) t.dissesto = true;

  // fine d'anno: rendiconto, poi il bilancio nuovo
  if (!t.dissesto && t.turno % 2 === 0) {
    const anno = annoDi(t.turno), resto = t.borse.c;
    t.borse = { ...t.borse, a: r1(t.borse.a + resto), c: 0 };
    if (resto > 0 && t.turno === 2) di('rendiconto', 'neutro', '📘', `{€${resto}} non spesi diventano avanzo.`, 'rendiconto');
    if (t.turno < TURNI) {
      const q = quota(t, anno);
      let m = r1(margine(t, anno) - q);
      if (q) { t.disavanzo = r1(t.disavanzo - q); di('ripiano', 'no', '🩹', `Quest'anno {€${q}} servono a recuperare il disavanzo.`, 'disavanzo'); }
      if (m < 0) { // prima l'avanzo, poi si tagliano i servizi aggiunti per ultimi, poi il dissesto
        const k = Math.min(-m, t.borse.a);
        if (k > 0) { t.borse = { ...t.borse, a: r1(t.borse.a - k) }; m = r1(m + k); di('squilibrio', 'no', '⚖️', `Il bilancio non era in pareggio: {€${r1(k)}} di avanzo per coprire lo squilibrio.`, 'equilibri'); }
        while (m < 0) {
          let j = t.ricorrenti.length - 1;
          while (j >= 0 && (t.ricorrenti[j].obbligo || t.ricorrenti[j].costo <= 0)) j -= 1;
          if (j < 0) break;
          const via = t.ricorrenti[j], x = PER_ID[via.id];
          t.ricorrenti = t.ricorrenti.filter((_, n) => n !== j);
          if (x.usura) t.usura = r1(t.usura + x.usura);
          t.ind = tocca(t.ind, { s: -x.s, f: -4 });
          m = r1(m + via.costo);
          if (!t.riequilibrio) { t.riequilibrio = true; di('riequilibrio', 'no', '🏥', 'Il Comune entra in un piano di riequilibrio.', 'riequilibrio'); }
          di('taglio', 'no', '✂️', `${x.t}: servizio tagliato per far tornare i conti.`, 'riequilibrio');
        }
        if (m < 0) t.dissesto = true;
      }
      t.borse = { ...t.borse, c: Math.max(0, m), i: r1(t.borse.i + OPERE_ANNO) };
    }
  }

  // le entrate che arrivano da sole
  const en = !t.dissesto && t.turno < TURNI && ENTRATE.find((y) => y.id === p.entrate[t.turno]);
  if (en) {
    const b = { ...t.borse }, parti = [];
    if (en.c) { b.c = r1(b.c + en.c); parti.push(`{€${en.c}} di corrente`); }
    if (en.i) { b.i = r1(b.i + en.i); parti.push(`{€${en.i}} per opere`); }
    if (en.vincolo) { t.vincoli = { ...t.vincoli, [en.vincolo[0]]: r1((t.vincoli[en.vincolo[0]] || 0) + en.vincolo[1]) }; parti.push(`{€${en.vincolo[1]}} per opere ${en.vincolo[0] === 'scuola' ? 'nelle scuole' : 'sulle strade'}`); }
    if (en.fcde) { const k = Math.min(en.fcde, b.c); b.c = r1(b.c - k); t.fcde = r1(t.fcde + en.fcde); parti.push(`{€${en.fcde}} in meno l'anno`); }
    t.borse = b;
    di('entrata', en.fcde ? 'no' : 'si', en.e, `${en.t}: ${parti.join(', ')}.`, en.regola);
  }

  // punti: la fascia di ogni indicatore, più il premio se reggono tutti e quattro, meno gli errori ripetuti
  const v = indicatori(t), valori = Object.values(v);
  const inEquilibrio = !t.dissesto && Math.min(...valori) >= EQUILIBRIO;
  t.serie = inEquilibrio ? t.serie + 1 : 0;
  t.migliore = Math.max(t.migliore, t.serie);
  t.equilibrati += inEquilibrio ? 1 : 0;
  const premio = inEquilibrio ? BONUS_EQUILIBRIO + (t.serie >= 3 ? BONUS_SERIE : 0) : 0;
  const peso = breve(s) ? PESO_BREVE : 1;
  const guadagno = t.dissesto ? 0 : Math.max(-s.punti, Math.round(peso * (valori.reduce((n, x) => n + fasciaDi(x)[3], 0) + premio)) - COSTO_ERRORE * errori);
  t.punti += guadagno;
  t.storia = [...s.storia, v];
  if (t.dissesto) { t.finito = true; t.carte = []; di('dissesto', 'no', '🏛️', 'Il Comune dichiara il dissesto: il mandato si ferma qui.', 'dissesto'); } else if (t.turno >= TURNI) { t.finito = true; t.carte = []; t.punti += finale(t); } else t = pesca(p, t);
  return { stato: t, notizie, guadagno, premio: Math.round(peso * premio) };
}

/** Il premio di fine mandato: conta l'indicatore più basso (niente parti dimenticate) e se lasci i conti in pari. */
export function finale(s) {
  if (s.dissesto) return 0;
  const v = indicatori(s);
  return 2 * Math.min(v.c, v.s, v.m, v.f) + (contiInOrdine(s) ? 50 : 0);
}
export const contiInOrdine = (s) => !s.dissesto && s.disavanzo === 0 && previsione({ ...s, turno: durata(s) - 1 }) >= 0;

/** I punti veri, dalle sole mosse: partita = { mosse: ['ia', 'cmn', …] }, una parola per semestre. */
export function punteggio(partita, seme) {
  if (!partita || typeof partita !== 'object' || !Array.isArray(partita.mosse)) throw new Error('mosse mancanti');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  if (!partita.mosse.length || partita.mosse.length > turniDi(seme)) throw new Error('numero di mosse non valido');
  const p = preparaPartita(seme);
  let s = nuovoStato(p);
  for (const m of partita.mosse) s = chiudi(p, s, m).stato;
  if (!s.finito) throw new Error('mandato non finito');
  return s.punti;
}

// ---------------------------------------------------------------- la relazione di fine mandato

export const migliaia = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** 12,5 euro per abitante in un Comune di 15.000 → «188.000 €»; dal milione in su in milioni. */
export function soldi(perAbitante, abitanti) {
  const v = Math.round((perAbitante * abitanti) / 1000) * 1000;
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(2).replace(/0$/, '').replace('.', ',')} mln €`;
  return `${migliaia(v)} €`;
}
/** Sostituisce {€12.5} nei testi con i soldi del Comune della partita. */
export const testo = (t, abitanti) => t.replace(/\{€(-?[\d.]+)\}/g, (_, n) => soldi(+n, abitanti));

const SEMESTRI = ['1°', '2°', '3°', '4°', '5°', '6°', '7°', '8°', '9°', '10°'];
const CON = { c: 'con la spesa corrente', i: 'con i soldi per investimenti', m: 'con un mutuo', a: 'con l\'avanzo', d: 'lasciando un disavanzo' };

/** Le scelte che hanno pesato di più: [{ e, testo, tono, peso }]. Contano gli effetti sugli indicatori e i costi cresciuti per i rinvii. */
export function scelteCheHannoPesato(s) {
  const voci = [];
  const per = {};
  for (const r of s.registro) (per[r.id] ||= []).push(r);
  for (const [id, rr] of Object.entries(per)) {
    const x = PER_ID[id], primo = rr[0], ultimo = rr[rr.length - 1], rinvii = rr.filter((r) => r.f === 'n').length;
    const effetti = [[x.m, 'manutenzione'], [x.s, 'servizi'], [x.f, 'fiducia']].filter(([n]) => n > 0).map(([n, k]) => `${k} +${n}`).join(', ');
    const parti = [];
    if (ultimo.f !== 'n' && rinvii && ultimo.prima) {
      voci.push({ e: x.e, tono: 'no', peso: 8 + (ultimo.pieno - ultimo.prima), testo: `${x.t}: rinviato nel ${SEMESTRI[primo.turno]} semestre, pagato nel ${SEMESTRI[ultimo.turno]}. Il costo è salito da {€${ultimo.prima}} a {€${ultimo.pieno}}.` });
      continue;
    }
    if (ultimo.f === 'n') {
      if (x.rinvio === 'perde') voci.push({ e: x.e, tono: 'no', peso: x.s + x.m, testo: `${x.t.replace('Bando: ', 'Bando perso, ')}: con la quota del Comune erano ${effetti}.` });
      else if (x.rinvio === 'peggiora') voci.push({ e: x.e, tono: 'no', peso: x.m + 4 * rinvii, testo: `${x.t}: ${rinvii > 1 ? `rinviato ${rinvii} volte` : 'rinviato'}. Lo lasci a chi viene dopo, e costa già di più.` });
      continue;
    }
    if (primo.obbligo && !ultimo.volta) { if (ultimo.f === 'd') voci.push({ e: x.e, tono: 'no', peso: 14, testo: `${x.t}: nessuna borsa bastava, ed è nato un disavanzo.` }); continue; }
    if (effetti) parti.push(effetti);
    if (x.usura) parti.push('da allora tutto si è consumato più piano');
    if (x.veloce) parti.push('opere finite un semestre prima');
    if (x.fcde) parti.push('meno soldi bloccati nel fondo crediti dubbi');
    if (x.risparmio) parti.push(`{€${x.risparmio}} risparmiati ogni anno`);
    if (x.gestione) parti.push(`{€${x.gestione}} di gestione ogni anno`);
    if (x.tipo === 'ric') parti.push(`{€${ultimo.pieno}} l'anno`);
    if (ultimo.f === 'm') parti.push(`una rata di {€${r1(ultimo.costo * RATA)}} per ${ANNI_MUTUO} anni`);
    voci.push({ e: x.e, tono: 'si', peso: x.m + x.s + 0.6 * x.f + (x.usura ? 14 : 0) + (x.veloce ? 4 : 0) + (x.fcde ? 8 : 0) + (ultimo.f === 'm' ? 2 : 0), testo: `${x.t}, ${CON[ultimo.f]}: ${parti.join('; ')}.` });
  }
  // al massimo tre per parte, così la relazione racconta sia quello che ha funzionato sia quello che è costato
  voci.sort((a, b) => b.peso - a.peso);
  const tre = (tono) => voci.filter((v) => v.tono === tono).slice(0, 3);
  return [...tre('si'), ...tre('no')];
}

/** La spesa scelta da te per missione: euro per abitante in media all'anno, e quanto su 100. */
export function spesaPerMissione(s) {
  const anni = Math.max(1, Math.ceil(s.turno / 2)), tot = Object.values(s.spesa).reduce((a, b) => a + b, 0);
  return Object.entries(s.spesa).map(([mis, v]) => ({ mis, anno: r1(v / anni), su100: tot ? Math.round((100 * v) / tot) : 0 })).sort((a, b) => b.anno - a.anno);
}

// ---------------------------------------------------------------- premi

export const MEDAGLIE = {
  breve: { icona: '⏱️', nome: 'Due anni in ordine', come: 'Finisci la partita breve con tutti e quattro gli indicatori almeno a 45' },
  prima: { icona: '🎗️', nome: 'Fascia in spalla', come: 'Arriva alla fine del mandato intero' },
  equilibrio: { icona: '⚖️', nome: 'Equilibrista', come: 'Otto semestri di fila con tutti e quattro gli indicatori almeno a 45' },
  manutentore: { icona: '🔧', nome: 'Niente sorprese', come: 'Manutenzione a 64 o più a fine mandato' },
  servizi: { icona: '🧸', nome: 'Porte aperte', come: 'Servizi a 58 o più a fine mandato' },
  salvadanaio: { icona: '🐖', nome: 'Chi viene dopo ringrazia', come: 'Conti a 58 o più a fine mandato, con il resto almeno a 45' },
  senzamutui: { icona: '🪙', nome: 'Senza un mutuo', come: 'Finisci con tutto almeno a 45 senza fare mutui' },
  bandi: { icona: '📬', nome: 'In tempo per il bando', come: 'Prendi tre bandi nello stesso mandato' },
  ragioniere: { icona: '🤓', nome: 'Il ragioniere sorride', come: 'Finisci un mandato senza mai toccare una borsa vietata dalla legge' },
};

/** vietate: quante volte il giocatore ha toccato una borsa che la legge non permette, anche la prima volta (lo sa solo l'interfaccia). */
export function medaglieGuadagnate(s, { vietate = 1 } = {}) {
  if (!s.finito || s.dissesto) return [];
  if (breve(s)) return Math.min(...Object.values(indicatori(s))) >= EQUILIBRIO ? ['breve'] : []; // le altre sono del mandato intero
  const v = indicatori(s), m = ['prima'];
  if (s.migliore >= 8) m.push('equilibrio');
  if (v.m >= 64) m.push('manutentore');
  if (v.s >= 58) m.push('servizi');
  if (v.c >= 58 && Math.min(v.s, v.m, v.f) >= EQUILIBRIO) m.push('salvadanaio');
  if (s.debito === 0 && Math.min(v.c, v.s, v.m, v.f) >= EQUILIBRIO) m.push('senzamutui');
  if (s.bandi >= 3) m.push('bandi');
  if (vietate === 0) m.push('ragioniere');
  return m;
}

export const TITOLI = [[0, 'Fascia un po\' storta'], [350, 'Sindaco di passaggio'], [700, 'Buon amministratore'], [950, 'Sindaco che ci pensa prima'], [1160, 'Sindaco da ricordare']];

export function testoCondivisione(s, p) {
  const v = indicatori(s);
  if (s.dissesto) return `Ho portato ${p.nome} al dissesto al ${s.turno}° semestre in «Sindaco per un mandato» del Polpo civico. Tu ci arrivi in fondo?`;
  return `${breve(s) ? 'Due anni' : 'Cinque anni'} da sindaco di ${p.nome}: conti ${v.c}, servizi ${v.s}, manutenzione ${v.m}, fiducia ${v.f}. ${s.punti} punti con il Polpo civico. Tu come te la cavi?`;
}
