// Allerta: cosa fai adesso? Le regole del gioco, senza disegno: si possono provare e la classifica può rifare i conti.
// Una casa vista in sezione. Prima venti secondi in tempo di pace per prepararla, poi quattro emergenze di fila.
// Le persone hanno idee proprie, buone e cattive: ferma quelle sbagliate, lascia fare quelle giuste, porta tutti
// dove si sta al sicuro. Il tempo va a passi fissi di un decimo di secondo: la partita non dipende dallo schermo.

import { SCENARI, REGOLE, FONTI, PERSONE, PREPARATIVI, RISCHI, LETTO } from './scenari.js';
import { caso } from '../../comune/premi.js';

export { SCENARI, REGOLE, FONTI, PERSONE, PREPARATIVI, RISCHI, LETTO };

export const PASSI = 10;              // passi al secondo
export const VITE = 5;                // i salvagenti del Polpo
export const TURNI = 4;
export const DURATA_PACE = 200;
export const LAVORO_PACE = 30;        // quanto dura un preparativo
export const VELOCITA = [1, 1.08, 1.16, 1.25];
export const CALMA = 1.5;             // «più tempo»: tutto ciò che minaccia va più piano
export const PUNTI = { preparativo: 5, cosa: 15, fermata: 15, buona: 10, fermataBuona: -5, sbaglio: -10, soccorso: -20, salvo: 15, tutti: 25, zaino: 10, serie: 5 };
const INTERVALLO = [46, 41, 36, 31];  // passi fra un'idea e l'altra, per turno
const QUANTE_IDEE = [4, 5, 6, 7];
const PENSA = 9;                      // passi fra il fumetto e il primo passo

// ---------------------------------------------------------------- la casa
// 0 cantina, 1 piano terra, 2 e 3 i piani alti; L sinistra, S scala, R destra; fuori: bosco, strada, area di attesa.
export const NODI = ['3L', '3S', '3R', '2L', '2S', '2R', '1L', '1S', '1R', '0L', '0S', '0R', 'bosco', 'strada', 'attesa'];
export const NOMI = {
  '3L': 'camera', '3S': 'scala, secondo piano', '3R': 'studio', '2L': 'cucina', '2S': 'scala, primo piano', '2R': 'soggiorno',
  '1L': 'garage', '1S': 'scala, piano terra', '1R': 'ingresso', '0L': 'cantina', '0S': 'scala della cantina', '0R': 'lavanderia',
  bosco: 'bosco', strada: 'strada', attesa: 'area di attesa',
};
export const piano = (n) => (/^\d/.test(n) ? +n[0] : null);
const ARCHI = [];
for (const p of [0, 1, 2, 3]) { ARCHI.push([`${p}L`, `${p}S`, 8], [`${p}S`, `${p}R`, 8]); if (p < 3) ARCHI.push([`${p}S`, `${p + 1}S`, 11]); }
ARCHI.push(['1R', 'strada', 10], ['1L', 'bosco', 10], ['strada', 'attesa', 36]);
const VICINI = Object.fromEntries(NODI.map((n) => [n, []]));
for (const [a, b, c] of ARCHI) { VICINI[a].push([b, c]); VICINI[b].push([a, c]); }

/** Distanze e primo passo da un nodo a tutti gli altri (la casa è un albero: una strada sola). */
const CAMMINI = Object.fromEntries(NODI.map((da) => {
  const d = { [da]: 0 }, primo = {}, coda = [da];
  while (coda.length) {
    const n = coda.shift();
    for (const [v, c] of VICINI[n]) if (!(v in d)) { d[v] = d[n] + c; primo[v] = n === da ? v : primo[n]; coda.push(v); }
  }
  return [da, { d, primo }];
}));
export const distanza = (a, b) => CAMMINI[a].d[b];
/** La stanza accanto in una direzione (per le frecce della tastiera), o null. */
export function accanto(n, dir) {
  const m = { '1R>': 'strada', 'strada<': '1R', '1L<': 'bosco', 'bosco>': '1L', 'strada^': 'attesa', 'attesav': 'strada', 'strada>': 'attesa', 'attesa<': 'strada' };
  if (m[n + dir]) return m[n + dir];
  const p = piano(n); if (p === null) return null;
  const col = n[1];
  if (dir === '<') return col === 'R' ? `${p}S` : col === 'S' ? `${p}L` : null;
  if (dir === '>') return col === 'L' ? `${p}S` : col === 'S' ? `${p}R` : null;
  const q = p + (dir === '^' ? 1 : -1);
  return q < 0 || q > 3 ? null : `${q}${col}`;
}

// ---------------------------------------------------------------- la partita
const mescola = (a, r) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Le quattro emergenze, chi c'è e dove, e le idee che verranno: tutto dal seme. */
export function preparaPartita(seme) {
  const r = caso(`${seme}-allerta`);
  const primo = mescola(['alluvione', 'caldo', 'temporale', 'blackout'], r)[0];
  const uscite = mescola(['terremoto', 'frana', 'incendio'], r);
  const altri = mescola(['alluvione', 'caldo', 'temporale', 'blackout'].filter((x) => x !== primo), r);
  // due emergenze in cui si esce e due in cui si resta: la prima è sempre di quelle in cui si resta
  const ordine = [primo, uscite[0], altri[0], uscite[1]];
  const turni = ordine.map((id, i) => {
    const S = SCENARI[id];
    const chi = i < 2 ? ['marta', 'leo', 'ada'] : ['marta', 'leo', 'ada', 'gino'];
    const posti = mescola(S.partenze, r);
    const dove = {};
    for (const p of chi) dove[p] = p === 'ada' ? S.ada[Math.floor(r() * S.ada.length)] : posti.pop();
    const cattive = mescola(S.idee.filter((x) => !x.buona && !x.prima && !x.ultima), r), buone = mescola(S.idee.filter((x) => x.buona), r);
    const n = QUANTE_IDEE[i], quanteBuone = Math.min(buone.length, i < 2 ? 1 : 2);
    let idee = mescola([...cattive.slice(0, n - quanteBuone), ...buone.slice(0, quanteBuone)], r);
    if (idee[0]?.daAttesa) idee.push(idee.shift());
    idee = [...S.idee.filter((x) => x.prima), ...idee, ...S.idee.filter((x) => x.ultima)];
    return { id, dove, chi, idee: idee.map((x) => x.id), salti: idee.map(() => Math.floor(r() * 9) - 4), tiri: Array.from({ length: 24 }, () => r()) };
  });
  return { seme, turni };
}

export function nuovoStato(partita, calma = false) {
  return { partita, calma: !!calma, fase: 'pace', t: 0, turno: -1, fatti: [], lavoro: null, coda: [], punti: 0, vite: VITE, serie: 0, migliore: 0,
    giuste: 0, sbagliate: 0, fermate: 0, soccorsi: 0, adaSalva: 0, scossaPulita: false, scenariPuliti: 0, riassunti: [], eventi: [], persone: [], idee: [], fatte: {} };
}

export const scenario = (s) => (s.turno >= 0 ? SCENARI[s.partita.turni[s.turno].id] : null);
export const idScenario = (s) => (s.turno >= 0 ? s.partita.turni[s.turno].id : 'pace');
export const finita = (s) => s.fase === 'fine';
const ha = (s, prep) => s.fatti.includes(prep);
/** Il tempo del pericolo: corre di più nei turni avanzati, di meno con «più tempo». */
export const tempo = (s) => (s.t * VELOCITA[Math.max(0, s.turno)]) / (s.calma ? CALMA : 1);
export const durata = (s) => Math.round((s.fase === 'pace' ? DURATA_PACE : (SCENARI[idScenario(s)]?.durata || 0)) * (s.calma ? CALMA : 1));
export const inScossa = (s) => idScenario(s) === 'terremoto' && s.fase === 'scenario' && tempo(s) < SCENARI.terremoto.scossa;

function copia(s) {
  return { ...s, eventi: [], fatti: [...s.fatti], coda: [...s.coda], lavoro: s.lavoro ? { ...s.lavoro } : null, fatte: { ...s.fatte }, idee: [...s.idee],
    persone: s.persone.map((p) => ({ ...p, compito: p.compito ? { ...p.compito } : null })), conto: s.conto ? { ...s.conto, errori: [...s.conto.errori], giuste: [...s.conto.giuste] } : null };
}

// ---------------------------------------------------------------- punti
function segnaGiusta(s, punti, ev) {
  s.serie += 1; s.migliore = Math.max(s.migliore, s.serie); s.giuste += 1;
  const tot = punti + (s.serie >= 3 ? PUNTI.serie : 0);
  s.punti += tot;
  if (s.conto) { s.conto.punti += tot; if (ev.regola && !s.conto.giuste.includes(ev.regola)) s.conto.giuste.push(ev.regola); }
  s.eventi.push({ ...ev, punti: tot, tono: 'si' });
}
function segnaErrore(s, punti, ev) {
  s.serie = 0; s.sbagliate += 1;
  const prima = s.punti; s.punti = Math.max(0, s.punti + punti);
  if (s.conto) { s.conto.punti += s.punti - prima; if (ev.regola && !s.conto.errori.includes(ev.regola)) s.conto.errori.push(ev.regola); }
  s.eventi.push({ ...ev, punti: s.punti - prima, tono: 'no' });
}

// ---------------------------------------------------------------- le cose da toccare

/** Le cose che adesso ci sono nella casa, con lo stato: fatta, tardi. */
export function cose(s) {
  if (s.fase !== 'scenario') return [];
  const h = tempo(s);
  return scenario(s).cose.filter((c) => (c.da === undefined || h >= c.da) && (c.a === undefined || h < c.a))
    .map((c) => ({ ...c, fatta: !!s.fatte[c.id] && !c.ripeti && !c.riparo, tardi: !!c.asciutto && acqua(s, 1) > 0 }));
}
const cosa = (s, id) => cose(s).find((c) => c.id === id);

/** Quanta acqua c'è a un piano, da 0 (asciutto) a 1 (pieno). */
export function acqua(s, p) {
  const id = idScenario(s), h = tempo(s) * (ha(s, 'tombino') ? 0.78 : 1);
  if (s.fase === 'pace' || p === null) return 0;
  let liv = 0;
  if (id === 'alluvione') liv = h < 120 ? h / 120 : 1 + Math.min(0.85, (h - 120) / 230);
  if (id === 'temporale') liv = Math.min(0.75, Math.max(0, h - 60) / 240);
  return Math.max(0, Math.min(1, liv - p));
}

/** Frana e incendio avanzano da sinistra: i nodi già raggiunti. */
const ARRIVO = {
  frana: { bosco: 35, L: 150, S: 195, R: 220, strada: 240 },
  incendio: { bosco: 25, L: 175, S: 225, R: 250, strada: 275 },
};
export function fronte(s) { // da 0 (lontano) a 1 (tutto)
  const a = ARRIVO[idScenario(s)];
  return a && s.fase === 'scenario' ? Math.min(1, tempo(s) / a.strada) : 0;
}
const raggiunto = (s, n) => { const a = ARRIVO[idScenario(s)]; if (!a || n === 'attesa') return false; return tempo(s) >= (a[n] ?? a[n[1]]); };

/** I fulmini del temporale: i passi (di tempo) in cui cadono fuori. */
export const FULMINI = [65, 125, 180, 235, 290];
/** I calcinacci della scossa, per nodo. */
export function crolli(s, n) {
  if (n === 'attesa') return [];
  if (ha(s, 'mobili') && (n === '2R' || n === '3R')) return [];
  const i = NODI.indexOf(n), r = s.partita.turni[s.turno].tiri[i];
  return [48 + Math.floor(r * 14), 76 + Math.floor(r * 18)];
}

export const sicuro = (s, n) => {
  const id = idScenario(s), p = piano(n);
  if (scenario(s)?.uscita) return n === 'attesa';
  if (id === 'alluvione') return p >= 2;
  if (id === 'temporale') return p >= 1 && n !== '1L';
  return p !== null && p >= 0;
};

// ---------------------------------------------------------------- le persone
const datiPersona = (id) => PERSONE.find((p) => p.id === id);
export const libera = (p) => !p.compito && !p.meta && !p.polpo;

function passoPersona(s, p) { // quanti passi costa andare da p.nodo a p.verso
  let c = VICINI[p.nodo].find(([v]) => v === p.verso)[1];
  if (p.verso === 'attesa' || p.nodo === 'attesa') c = ha(s, 'attesa') ? 20 : 36;
  let f = datiPersona(p.id).passo;
  if (p.id === 'ada' && (ha(s, 'assistenza') || s.persone.some((q) => q !== p && !q.polpo && q.nodo === p.nodo && q.verso === p.verso))) f = 1.05;
  return Math.max(3, Math.round(c * f));
}
function manda(s, p, meta) {
  p.riparo = null;
  if (p.verso) { // a metà strada: si torna indietro se conviene
    const avanti = distanza(p.verso, meta), indietro = distanza(p.nodo, meta);
    if (indietro < avanti || meta === p.nodo) { const n = p.nodo; p.nodo = p.verso; p.verso = n; p.fatto = Math.max(0, p.costo - p.fatto); }
  }
  p.meta = meta === p.nodo && !p.verso ? null : meta;
}

/** Chi è più vicino e libero per una cosa o una stanza. Per l'acqua: chi ha più caldo. */
export function piuVicino(s, nodo, { adulti = false, caldo = false } = {}) {
  const c = s.persone.filter((p) => !p.polpo && !(p.compito?.tipo === 'idea') && (!adulti || datiPersona(p.id).adulta));
  if (caldo) return c.filter(libera).sort((a, b) => b.caldo - a.caldo)[0] || null;
  const l = c.filter(libera);
  const v = (l.length ? l : []).filter((p) => p.nodo !== nodo || p.verso);
  const tutti = [...v, ...l.filter((p) => p.nodo === nodo)];
  return tutti.sort((a, b) => distanza(a.nodo, nodo) - distanza(b.nodo, nodo) || s.persone.indexOf(a) - s.persone.indexOf(b))[0] || null;
}

// ---------------------------------------------------------------- comandi
//   ['r', preparativo]           in tempo di pace
//   ['p', persona | '-', nodo]   manda una persona in una stanza ('-' = la più vicina)
//   ['o', cosa, persona | '-']   usa una cosa
//   ['f', persona]               ferma un'idea

/** Esegue un comando. Restituisce il nuovo stato, o null se il comando adesso è impossibile. */
export function comanda(s0, cmd) {
  if (!Array.isArray(cmd)) return null;
  const s = copia(s0), [tipo, a, b] = cmd;
  if (s.fase === 'pace') {
    if (tipo !== 'r' || !PREPARATIVI.some((p) => p.id === a) || s.fatti.includes(a) || s.lavoro?.id === a || s.coda.includes(a) || s.coda.length >= 2) return null;
    if (s.lavoro) s.coda.push(a); else s.lavoro = { id: a, fatto: 0 };
    return s;
  }
  if (s.fase !== 'scenario') return null;
  const per = (id) => s.persone.find((p) => p.id === id && !p.polpo);
  if (tipo === 'f') {
    const p = per(a); if (!p || p.compito?.tipo !== 'idea') return null;
    ferma(s, p); if (p.verso) manda(s, p, p.nodo);
    return s;
  }
  if (tipo === 'p') {
    if (!NODI.includes(b)) return null;
    let p = a === '-' ? piuVicino(s, b) : per(a);
    if (!p) return null;
    if (a === '-' && p.nodo === b && !p.verso) return null;
    if (!p.compito && p.nodo === b && !p.verso && (!inScossa(s) || p.riparo)) return null;
    if (p.compito?.tipo === 'idea') ferma(s, p);
    p.compito = null;
    manda(s, p, b);
    if (inScossa(s)) { // durante la scossa mandare qualcuno in una stanza vuol dire metterlo al riparo lì
      const r = scenario(s).cose.find((c) => c.riparo && c.nodo === b);
      if (r) p.compito = { tipo: 'ordine', cosa: r.id, nodo: b, lavoro: 0 };
    }
    return s;
  }
  if (tipo === 'o') {
    const c = cosa(s, a); if (!c || c.fatta) return null;
    if (c.tardi) { // l'acqua è arrivata al quadro elettrico
      segnaErrore(s, PUNTI.sbaglio, { tipo: 'tardi', nodo: c.nodo, regola: c.regola, testo: 'Troppo tardi: l\'acqua è già entrata, non toccare l\'impianto elettrico' });
      return s;
    }
    if (s.persone.some((p) => p.compito?.cosa === c.id && !c.ripeti && !c.riparo && p.compito.tipo === 'ordine')) return null;
    const p = b && b !== '-' ? per(b) : piuVicino(s, c.nodo, { adulti: c.adulti, caldo: c.ripeti });
    if (!p || (c.adulti && !datiPersona(p.id).adulta)) return null;
    if (c.riparo && p.riparo === c.id) return null;
    if (p.compito?.tipo === 'idea') ferma(s, p);
    p.compito = { tipo: 'ordine', cosa: c.id, nodo: c.nodo, lavoro: 0 };
    manda(s, p, c.nodo);
    return s;
  }
  return null;
}

function ferma(s, p) {
  const i = scenario(s).idee.find((x) => x.id === p.compito.id);
  p.compito = null; p.meta = null;
  if (i.buona) { // fermare un'idea buona costa poco, ma costa
    segnaErrore(s, PUNTI.fermataBuona, { tipo: 'ferma-buona', p: p.id, nodo: p.nodo, regola: i.regola, testo: `«${i.testo}» era una buona idea` });
  } else {
    s.fermate += 1;
    segnaGiusta(s, PUNTI.fermata, { tipo: 'ferma', p: p.id, nodo: p.nodo, regola: i.regola, testo: 'Fermato in tempo' });
  }
}

function soccorri(s, p, regola, testo) {
  p.compito = null; p.meta = null; p.verso = null; p.riparo = null; p.aiutata = true; p.polpo = 28;
  s.vite -= 1; s.soccorsi += 1; s.conto.soccorsi += 1;
  segnaErrore(s, PUNTI.soccorso, { tipo: 'soccorso', p: p.id, nodo: p.nodo, regola, testo });
}
/** Dove il Polpo accompagna chi soccorre: durante la scossa sotto il tavolo della cucina, non fuori. */
export const rifugio = (s) => (inScossa(s) ? '2L' : scenario(s).uscita ? 'attesa' : '2S');

// ---------------------------------------------------------------- il tempo passa

/** Comincia la prossima emergenza (dopo la pace o dopo un riassunto). */
export function avanti(s0) {
  if (s0.fase !== 'attesa') return null;
  const s = copia(s0);
  s.turno += 1; s.t = 0; s.fase = 'scenario'; s.fatte = {}; s.lavoro = null; s.coda = [];
  const T = s.partita.turni[s.turno];
  s.persone = T.chi.map((id, i) => ({ id, nodo: T.dove[id], verso: null, fatto: 0, costo: 0, meta: null, compito: null, riparo: null, polpo: 0, aiutata: false, fuori: 0, caldo: 20 + Math.round(T.tiri[i] * 22) }));
  s.idee = T.idee.filter((id) => { const x = SCENARI[T.id].idee.find((y) => y.id === id); return !(x.senza && ha(s, x.senza)); });
  s.prossima = Math.round((SCENARI[T.id].idee.some((x) => x.prima) ? 12 : 22) * (s.calma ? CALMA : 1)); s.indiceIdea = 0; s.aspetta = 0;
  if (T.id === 'blackout' && ha(s, 'kit')) s.fatte.torcia = true; // la torcia è già in mano
  s.conto = { id: T.id, punti: 0, soccorsi: 0, salvi: 0, persone: T.chi.length, errori: [], giuste: [], mancate: [], bonus: 0 };
  return s;
}

/** Un decimo di secondo. */
export function passo(s0) {
  if (s0.fase !== 'pace' && s0.fase !== 'scenario') return s0;
  const s = copia(s0); s.t += 1;
  if (s.fase === 'pace') {
    if (s.lavoro && ++s.lavoro.fatto >= LAVORO_PACE) {
      const p = PREPARATIVI.find((x) => x.id === s.lavoro.id);
      s.fatti.push(p.id); s.punti += PUNTI.preparativo;
      s.eventi.push({ tipo: 'pronto', nodo: p.nodo, regola: p.regola, testo: p.effetto, punti: PUNTI.preparativo, tono: 'si' });
      s.lavoro = s.coda.length ? { id: s.coda.shift(), fatto: 0 } : null;
    }
    if (s.t >= durata(s) || s.fatti.length === PREPARATIVI.length) { s.fase = 'attesa'; s.lavoro = null; s.coda = []; }
    return s;
  }
  for (const p of s.persone) muovi(s, p);
  pericoli(s);
  idee(s);
  if (s.vite <= 0) return chiudi(s);
  if (s.t >= durata(s) || compiuto(s)) chiudi(s);
  return s;
}

function muovi(s, p) {
  if (p.polpo) { p.polpo -= 1; if (!p.polpo) { p.nodo = rifugio(s); p.caldo = Math.min(p.caldo, 10); if (inScossa(s)) p.riparo = 'tavolo'; } return; }
  const k = p.compito;
  if (k?.tipo === 'idea' && k.pensa > 0) { k.pensa -= 1; return; }
  if (!p.verso && p.meta) {
    if (p.meta === p.nodo) p.meta = null;
    else { p.verso = CAMMINI[p.nodo].primo[p.meta]; p.fatto = 0; p.costo = passoPersona(s, p); }
  }
  if (p.verso) {
    p.fatto += 1;
    if (p.fatto >= p.costo) { p.nodo = p.verso; p.verso = null; p.fatto = 0; if (p.meta === p.nodo) p.meta = null; }
    return;
  }
  if (k && k.nodo === p.nodo) { k.lavoro += 1; if (k.lavoro >= quantoLavoro(s, k)) concludi(s, p); }
}

function quantoLavoro(s, k) {
  if (k.tipo === 'idea') return k.qui ? 22 : 4;
  const c = scenario(s).cose.find((x) => x.id === k.cosa);
  if (c.riparo) return 3;
  if (c.rubinetto) return ha(s, 'rubinetti') ? 5 : 16;
  return 10;
}

function applica(s, p, c) { // una cosa giusta è fatta
  if (c.riparo) { p.riparo = c.id; return; }
  if (c.ripeti) { p.caldo = Math.max(0, p.caldo - 60); return; }
  s.fatte[c.id] = true;
}

function concludi(s, p) {
  const k = p.compito, S = scenario(s); p.compito = null;
  if (k.tipo === 'ordine') {
    const c = S.cose.find((x) => x.id === k.cosa);
    if (c.riparo) { if (inScossa(s)) { const nuova = !p.gia; p.gia = true; applica(s, p, c); if (nuova) segnaGiusta(s, PUNTI.cosa, { tipo: 'riparo', p: p.id, nodo: c.nodo, regola: c.regola, testo: 'Al riparo' }); } return; }
    if (c.asciutto && acqua(s, 1) > 0) { s.eventi.push({ tipo: 'lascia', nodo: c.nodo, regola: c.regola, testo: 'L\'acqua è entrata: lascia stare e sali', punti: 0, tono: 'forse' }); return; }
    if (c.effetto === 'ok') {
      if (s.fatte[c.id]) return;
      const serviva = !c.ripeti || p.caldo > 35;
      applica(s, p, c);
      if (serviva) segnaGiusta(s, PUNTI.cosa, { tipo: 'cosa', p: p.id, nodo: c.nodo, cosa: c.id, regola: c.regola, testo: c.nome });
      else s.eventi.push({ tipo: 'cosa', nodo: c.nodo, regola: c.regola, testo: 'Un sorso fa sempre bene', punti: 0, tono: 'si' });
    } else if (c.effetto === 'pericolo') soccorri(s, p, c.regola, c.nome);
    else segnaErrore(s, PUNTI.sbaglio, { tipo: 'sbaglio', p: p.id, nodo: p.nodo, regola: c.regola, testo: c.nome });
    return;
  }
  const i = S.idee.find((x) => x.id === k.id);
  if (i.buona) {
    const c = i.cosa && S.cose.find((x) => x.id === i.cosa);
    if (c && !s.fatte[c.id]) applica(s, p, c);
    segnaGiusta(s, PUNTI.buona, { tipo: 'buona', p: p.id, nodo: p.nodo, cosa: i.cosa, regola: i.regola, testo: i.testo });
  } else if (i.effetto === 'pericolo') soccorri(s, p, i.regola, i.testo);
  else segnaErrore(s, PUNTI.sbaglio, { tipo: 'sbaglio', p: p.id, nodo: p.nodo, regola: i.regola, testo: i.testo });
}

function pericoli(s) {
  const id = idScenario(s), h = tempo(s), prima = h - VELOCITA[s.turno] / (s.calma ? CALMA : 1);
  const scatta = (x) => prima < x && h >= x;
  for (const p of s.persone) {
    if (p.polpo) continue;
    const n = p.nodo, f = piano(n);
    if (id === 'alluvione') {
      p.fuori = f === null && n !== 'attesa' ? p.fuori + 1 : n === 'attesa' ? p.fuori + 1 : 0;
      if (p.fuori > 14) soccorri(s, p, 'all-ponte', 'L\'acqua in strada è forte');
      else if (f === 0 && acqua(s, 0) > 0.52) soccorri(s, p, 'all-sali', 'La cantina si è allagata');
      else if (f === 1 && acqua(s, 1) > 0.36) soccorri(s, p, 'all-sali', 'Il piano terra si è allagato');
    } else if (id === 'terremoto' && h < SCENARI.terremoto.scossa) {
      if (!p.riparo && crolli(s, n).some(scatta)) soccorri(s, p, f === null ? 'ter-fuori' : n[1] === 'S' ? 'ter-fuori' : 'ter-centro', f === null ? 'Dai tetti cadono tegole' : 'Cadono calcinacci');
    } else if (id === 'frana' || id === 'incendio') {
      if (raggiunto(s, n)) soccorri(s, p, id === 'frana' ? (n === 'bosco' ? 'fra-ciglio' : 'fra-via') : (n === 'bosco' ? 'inc-vento' : 'inc-fuga'), id === 'frana' ? 'La frana è arrivata qui' : 'Il fuoco è arrivato qui');
    } else if (id === 'temporale') {
      if (f === null && n !== 'attesa' && FULMINI.some(scatta)) soccorri(s, p, n === 'bosco' ? 'tem-albero' : 'tem-dentro', 'Un fulmine qui vicino');
      else if (n === 'attesa' && FULMINI.some(scatta)) soccorri(s, p, 'tem-dentro', 'Un fulmine qui vicino');
      else if (f === 0 && acqua(s, 0) > 0.3) soccorri(s, p, 'tem-cantina', 'La cantina si allaga');
    } else if (id === 'caldo') {
      const al = s.fatte, v = VELOCITA[s.turno] / (s.calma ? CALMA : 1);
      let c = f === null ? 8 : n === '3L' ? (al.persiane3 ? 2 : 5) : n === '2R' ? (al.persiane2 ? 2 : 5) : f === 0 ? 1 : 2.5;
      if (al.clima && f >= 1 && n !== '1L') c *= 0.5;
      p.caldo = Math.min(100, p.caldo + (c * v) / PASSI);
      if (p.caldo >= 100) soccorri(s, p, f === null ? 'cal-uscire' : 'cal-bere', f === null ? 'Troppo sole' : 'Troppo caldo, e niente da bere');
    }
  }
  if (id === 'terremoto' && scatta(SCENARI.terremoto.scossa)) {
    for (const p of s.persone) { p.riparo = null; if (p.compito?.tipo === 'ordine' && scenario(s).cose.find((c) => c.id === p.compito.cosa)?.riparo) { p.compito = null; p.meta = null; } }
    s.scossaPulita = s.conto.soccorsi === 0;
    s.eventi.push({ tipo: 'fine-scossa', testo: 'La scossa è finita', regola: 'ter-attesa', punti: 0, tono: 'forse' });
  }
}

/** Il resto è a posto? Allora non serve aspettare la prossima idea. */
function resto(s) {
  const S = scenario(s);
  return s.persone.every((p) => !p.polpo && !p.compito && !p.verso && !p.meta && sicuro(s, p.nodo)) && (S.uscita || cose(s).every((c) => !c.serve || c.fatta || c.tardi));
}

function idee(s) {
  const T = s.partita.turni[s.turno], S = scenario(s), h = tempo(s), passoIdea = s.calma ? CALMA : 1;
  if (S.uscita ? s.persone.every((p) => p.nodo === 'attesa') : resto(s)) s.prossima = Math.min(s.prossima, s.t + 10);
  if (!s.idee.length || s.t < s.prossima) return;
  const buona = (i) => {
    if (i.da !== undefined && h < i.da) return false;
    if (i.a !== undefined && h >= i.a) return null;
    if ((i.cosa && s.fatte[i.cosa] && !S.cose.find((c) => c.id === i.cosa).ripeti) || (i.finche && s.fatte[i.finche])) return null;
    if (i.cosa && s.persone.some((p) => p.compito?.cosa === i.cosa)) return false;
    return true;
  };
  const puo = (i) => s.persone.filter((p) => libera(p) && !p.riparo && (!i.chi || i.chi.includes(p.id)) && (i.daAttesa ? p.nodo === 'attesa' : p.nodo !== 'attesa')
    && !(inScossa(s) && i.da) && (i.qui || (p.nodo !== i.va && distanza(p.nodo, i.va) >= 8)));
  for (let k = 0; k < s.idee.length; k++) {
    const i = S.idee.find((x) => x.id === s.idee[k]), v = buona(i);
    if (v === null) { s.idee.splice(k, 1); k--; continue; }
    if (!v) continue;
    const c = puo(i);
    if (!c.length) continue;
    const p = c[Math.floor(T.tiri[(s.indiceIdea * 5 + 7) % T.tiri.length] * c.length)];
    p.compito = { tipo: 'idea', id: i.id, nodo: i.qui ? p.nodo : i.va, cosa: i.buona ? i.cosa : undefined, qui: !!i.qui, pensa: Math.round(PENSA * passoIdea), lavoro: 0 };
    if (!i.qui) p.meta = i.va;
    s.idee.splice(k, 1);
    s.prossima = s.t + Math.round((INTERVALLO[s.turno] + T.salti[s.indiceIdea % T.salti.length]) * passoIdea);
    s.indiceIdea += 1;
    s.eventi.push({ tipo: 'idea', p: p.id, nodo: p.nodo, icona: i.icona, testo: i.testo, punti: 0, tono: 'forse' });
    return;
  }
}

/** Tutto fatto prima del tempo? */
function compiuto(s) {
  const S = scenario(s);
  if (s.t < S.minimo) return false;
  if (S.uscita) return s.persone.every((p) => p.nodo === 'attesa' && !p.polpo && !p.compito && !p.verso) && !s.idee.some((id) => S.idee.find((i) => i.id === id).daAttesa);
  return !s.idee.length && resto(s);
}

/** La fine di un'emergenza: si contano le persone al sicuro. */
function chiudi(s) {
  const S = scenario(s), c = s.conto;
  const salve = s.persone.filter((p) => !p.polpo && !p.aiutata && sicuro(s, p.nodo));
  c.salvi = salve.length;
  c.mancate = S.cose.filter((x) => x.serve && !x.riparo && !s.fatte[x.id]).map((x) => x.regola).filter((x, i, a) => a.indexOf(x) === i && !c.errori.includes(x));
  if (s.vite > 0) {
    c.bonus = salve.length * PUNTI.salvo + (salve.length === s.persone.length ? PUNTI.tutti : 0) + (S.uscita && ha(s, 'kit') && salve.length ? PUNTI.zaino : 0);
    if (salve.length === s.persone.length && !c.mancate.length) c.bonus += Math.floor((durata(s) - s.t) / PASSI / (s.calma ? CALMA : 1)); // i secondi risparmiati
  }
  if (salve.some((p) => p.id === 'ada')) s.adaSalva += 1;
  if (!c.soccorsi && salve.length === s.persone.length) s.scenariPuliti += 1;
  s.punti += c.bonus; c.punti += c.bonus;
  s.riassunti = [...s.riassunti, c];
  s.fase = s.vite <= 0 || s.turno >= TURNI - 1 ? 'fine' : 'attesa';
  s.eventi.push({ tipo: 'fine-turno', testo: '', punti: c.bonus, tono: c.soccorsi ? 'forse' : 'si' });
  return s;
}

// ---------------------------------------------------------------- classifica

/**
 * I punti veri di una partita, dalle sole mosse: partita = { calma, fasi: [[[passo, ...comando], ...], ...] },
 * la prima fase è il tempo di pace, poi una per emergenza. Lancia un errore se qualcosa è impossibile.
 */
export function punteggio(partita, seme) {
  return rigioca(partita, seme).punti;
}
export function rigioca(partita, seme) {
  if (!partita || typeof partita !== 'object' || !Array.isArray(partita.fasi)) throw new Error('mosse mancanti');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  if (partita.fasi.length < 2 || partita.fasi.length > TURNI + 1) throw new Error('numero di fasi non valido');
  if (partita.calma !== undefined && typeof partita.calma !== 'boolean') throw new Error('ritmo non valido');
  let s = nuovoStato(preparaPartita(seme), partita.calma);
  partita.fasi.forEach((mosse, n) => {
    if (!Array.isArray(mosse) || mosse.length > 400) throw new Error('troppe mosse');
    if (n) { s = avanti(s); if (!s) throw new Error('partita già finita'); }
    const fase = s.fase; let i = 0;
    while (s.fase === fase) {
      while (i < mosse.length && Array.isArray(mosse[i]) && mosse[i][0] === s.t) {
        const x = comanda(s, mosse[i].slice(1));
        if (!x) throw new Error(`mossa impossibile: fase ${n}, passo ${s.t}`);
        s = x; i += 1;
      }
      s = passo(s);
    }
    if (i < mosse.length) throw new Error('mosse fuori tempo');
  });
  if (!finita(s)) throw new Error('partita non finita');
  return s;
}

// ---------------------------------------------------------------- premi
export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Prima partita', come: 'Finisci una partita' },
  pronti: { icona: '🎒', nome: 'Casa pronta', come: 'Sei preparativi in tempo di pace' },
  fermi: { icona: '✋', nome: 'Fermi tutti', come: 'Ferma 12 idee sbagliate in una partita' },
  scossa: { icona: '🍽️', nome: 'Sotto il tavolo', come: 'Nel terremoto tutti al riparo, senza aiuto' },
  ada: { icona: '👵', nome: 'Il braccio ad Ada', come: 'Ada al sicuro in tutte e quattro le emergenze' },
  serie: { icona: '🔥', nome: 'Sangue freddo', come: '15 decisioni giuste di fila' },
  tutti: { icona: '🛟', nome: 'Salvagente asciutto', come: 'Finisci senza che il Polpo debba soccorrere nessuno' },
  perfetta: { icona: '🐙', nome: 'Nemmeno un errore', come: 'Quattro emergenze senza una decisione sbagliata' },
};
export function medaglieGuadagnate(s) {
  const m = ['prima'], completa = s.riassunti.length === TURNI && s.vite > 0;
  if (s.fatti.length >= 6) m.push('pronti');
  if (s.fermate >= 12) m.push('fermi');
  if (s.scossaPulita) m.push('scossa');
  if (completa && s.adaSalva === TURNI) m.push('ada');
  if (s.migliore >= 15) m.push('serie');
  if (completa && !s.soccorsi) m.push('tutti');
  if (completa && !s.sbagliate) m.push('perfetta');
  return m;
}
export const TITOLI = [[0, 'Spettatore della piena'], [150, 'Vicino premuroso'], [400, 'Capofamiglia previdente'], [650, 'Volontario in pettorina'], [900, 'Polpo di guardia']];
export const LIVELLI = ['Prima emergenza', 'Seconda emergenza: più veloce', 'Terza emergenza: arriva anche Gino', 'Ultima emergenza: tutto di corsa'];

export function testoCondivisione(s) {
  const salvi = s.riassunti.reduce((n, c) => n + c.salvi, 0), tot = s.riassunti.reduce((n, c) => n + c.persone, 0);
  return `Ho messo al sicuro ${salvi} persone su ${tot} in «Allerta: cosa fai adesso?» del Polpo civico: ${s.punti} punti. Tu sai cosa non fare quando l'acqua sale?`;
}
