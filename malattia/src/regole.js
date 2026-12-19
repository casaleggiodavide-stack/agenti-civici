// Regole di «Malattia: visite fiscali e stipendio». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Ogni termine, percentuale e testo viene da
// malattia/dati/fonti.json (norme, circolari INPS e contratti letti il 19/12/2026; vedi
// scripts/malattia-dati.py). Le cifre che cambiano ogni anno stanno SOLO nella regola «importi_anno».
//
//   valutaMalattia(s, { oggi })   verdetto, cosa fare, visite fiscali, stima, comporto, scadenze, lettere, fonti
//   primoGiorno(s)                da quale giorno l'INPS riconosce la malattia (circolare 92/2026)
//   stima(s)                      quanto si prende: INPS, datore, famiglia, Gestione separata
//   comporto(s, { oggi })         giorni usati e rimasti, ultimo giorno con il posto conservato
//   reperibilita(s)               fasce orarie ed esenzioni
//   assenzaVisita(s)              conseguenze e giustificazione dell'assenza alla visita fiscale
//   testo(esito)                  l'esito in testo semplice (per il server MCP)
//
// Tool MCP proposto: malattia_lavoro({ tema, chi, categoria, contratto, data_inizio, data_certificato,
//   certificato_tipo, fine_prognosi, paga_mensile, mensilita, giorni_anno, giorni_lavorati, integrazione,
//   ricovero, ricovero_dal, ricovero_al, familiari_carico, mesi_contributi, anzianita, esenzione, assenze,
//   data_visita, motivo, prova, comporto_limite, comporto_finestra, comporto_mesi, comporto_fatti,
//   comporto_esclusi, malattia_tipo, invalidita, figlio_eta, estero_dove, data_rifiuto, data_ricorso, oggi })
//   → testo(valutaMalattia(...))

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra, festivo, scadenza } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;
/** Le cifre dell'anno (Gestione separata): si aggiornano in dati/fonti.json, regola «importi_anno». */
export const IMPORTI = R.importi_anno;

export const TEMI = [
  ['adesso', 'Sono malato: cosa faccio e quanto prendo'],
  ['visita', 'Visita fiscale: orari, uscite, non mi hanno trovato'],
  ['comporto', 'Sono a casa da molto: il posto è al sicuro?'],
  ['grave', 'Ho una malattia seria o faccio terapie'],
  ['ferie', 'Mi sono ammalato durante le ferie'],
  ['estero', 'Mi sono ammalato all\'estero'],
  ['figlio', 'È malato mio figlio'],
  ['rifiuto', 'L\'INPS non mi paga la malattia'],
];
export const CHI = [
  ['privato', 'Dipendente privato (anche apprendista o a termine)'],
  ['pubblico', 'Dipendente pubblico'],
  ['domestico', 'Colf, badante o baby sitter assunta da una famiglia'],
  ['separata', 'Collaboratore o professionista iscritto alla Gestione separata INPS'],
  ['autonomo', 'Artigiano, commerciante o coltivatore diretto'],
  ['cessato', 'Ho perso il lavoro da poco'],
];
export const CATEGORIE = [
  ['operaio', 'Operaio'],
  ['impiegato', 'Impiegato del commercio, del turismo o dei servizi'],
  ['esercizi', 'Dipendente di bar, ristorante o pasticceria'],
  ['industria', 'Impiegato dell\'industria, quadro o dirigente'],
];
export const ANZIANITA = [['fino6', 'Fino a 6 mesi'], ['6m2a', 'Da 6 mesi a 2 anni'], ['oltre2', 'Più di 2 anni']];
export const ESENZIONI = [
  ['nessuna', 'Nessuna di queste'],
  ['salvavita', 'Una patologia grave con terapie salvavita'],
  ['invalidita', 'Un\'invalidità riconosciuta almeno al 67% collegata alla malattia'],
  ['servizio', 'Una causa di servizio riconosciuta, tra le più gravi (solo dipendenti pubblici)'],
];
export const MOTIVI = [
  ['medica', 'Ero dal medico, al pronto soccorso o a fare un esame'],
  ['familiare', 'Avevo un grave motivo personale o familiare'],
  ['forza', 'Un\'emergenza che non dipendeva da me'],
  ['casa', 'Ero in casa, ma non ho sentito o il citofono non andava'],
  ['indirizzo', 'L\'indirizzo era sbagliato o incompleto'],
  ['altro', 'Ero uscito per un altro motivo'],
];
export const FINESTRE = [
  ['solare', 'Nell\'anno, dal 1° gennaio al 31 dicembre'],
  ['mobile', 'Negli ultimi mesi, all\'indietro (per esempio 12 o 36 mesi)'],
  ['evento', 'Per una sola malattia continua'],
];
export const DOVE = [
  ['ue', 'Unione europea, Islanda, Liechtenstein, Norvegia o Svizzera'],
  ['convenzione', 'Un Paese con un accordo con l\'Italia (Albania, Argentina, Brasile, Serbia, Tunisia, Turchia…)'],
  ['altro', 'Un altro Paese'],
];
export const TIPI = [
  ['oncologica', 'Una malattia oncologica'],
  ['cronica', 'Una malattia invalidante o cronica, anche rara'],
  ['altra', 'Un\'altra malattia'],
];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo, f])).values()];
export const lungo = (d) => data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ');
/** «il 3 gennaio», «l'8 gennaio». */
const il = (d) => { const t = lungo(d); return /^(8|11) /.test(t) ? `l'${t}` : `il ${t}`; };
const al = (d) => { const t = lungo(d); return /^(8|11) /.test(t) ? `all'${t}` : `al ${t}`; };
const dal = (d) => { const t = lungo(d); return /^(8|11) /.test(t) ? `dall'${t}` : `dal ${t}`; };
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana: 2.500 €, 121,10 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';
const tondo = (n) => Math.round(n * 100) / 100;
const gg = (n) => `${n.toLocaleString('it-IT')} ${n === 1 ? 'giorno' : 'giorni'}`;

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€|%/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n > 0 ? n : null; };
const zero = (x) => Math.max(0, num(x) ?? 0);
const tra = (n, min, max) => Math.min(max, Math.max(min, n));

/** Aggiunge mesi secondo il calendario: 31 agosto + 6 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n;
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(x.getUTCDate(), ultimo), 12));
}

/** L'INPS paga la malattia a questa persona? */
const assicurato = (s) => s.chi === 'separata' || s.chi === 'cessato' || (s.chi === 'privato' && s.categoria !== 'industria');

// ---------- da quando vale la malattia ----------

/**
 * Da quale giorno l'INPS riconosce la malattia (circolare 92/2026): dal rilascio del certificato, o dal giorno
 * prima se il medico lo scrive e quel giorno non è sabato, domenica o festivo.
 * @returns {null | { data: Date, persi: number, nota?: string }}
 */
export function primoGiorno(s = {}) {
  const di = data(s.data_inizio), dc = data(s.data_certificato);
  if (!di) return dc ? { data: dc, persi: 0 } : null;
  if (!dc || dc <= di) return { data: di, persi: 0 };
  const diff = giorniTra(di, dc);
  if (diff === R.decorrenza.giorni) {
    if (festivo(di) || di.getUTCDay() === 6) return { data: dc, persi: 1, nota: `${gg(1)} senza copertura: ${il(di)} era sabato, domenica o festivo, e in quei giorni serve la guardia medica (continuità assistenziale).` };
    if (dc < data(R.decorrenza.dal)) return { data: di, persi: 0, nota: 'Prima del 4 settembre 2026 il giorno precedente valeva solo se il medico era venuto a casa.' };
    return { data: di, persi: 0, nota: `Il giorno prima del certificato vale se il medico ha scritto che sei malato ${dal(di)}: controlla il certificato.` };
  }
  return { data: dc, persi: diff, nota: `L'INPS conta ${dal(dc)}, giorno del certificato: i ${diff} giorni prima restano scoperti e il datore può considerarli assenza ingiustificata. Parlane subito con lui.` };
}

// ---------- quanto si prende ----------

/** Retribuzione media giornaliera stimata: mensile con i ratei, diviso 26 (operai) o 30 (impiegati). */
export function mediaGiornaliera(s = {}) {
  const m = pos(s.paga_mensile);
  if (m === null) return null;
  const mens = num(s.mensilita) ?? 13;
  const div = s.categoria === 'impiegato' ? R.retribuzione.divisore_impiegati : R.retribuzione.divisore_operai;
  return { euro: tondo((m * mens) / 12 / div), come: `${fmtEur(m)} al mese per ${mens} mensilità, diviso 12 e poi diviso ${div}` };
}

/**
 * Giorno per giorno, l'indennità INPS del lavoratore dipendente o di chi ha perso il lavoro da poco.
 * Il contatore riparte con il nuovo anno solare; domeniche e festivi non si pagano agli operai.
 */
export function indennitaInps(s = {}) {
  const pg = primoGiorno(s), df = data(s.fine_prognosi);
  if (!pg || !df || df < pg.data) return null;
  const media = mediaGiornaliera(s);
  const T = R.indennita;
  const prec = vero(s.ricaduta) ? zero(s.giorni_precedenti) : 0;
  const tetto = s.contratto === 'termine' ? tra(num(s.giorni_lavorati) ?? T.massimo_giorni, R.termine.minimo_giorni, R.termine.massimo_giorni) : T.massimo_giorni;
  const fineC = s.contratto === 'termine' ? data(s.fine_contratto) : null;
  const rd = vero(s.ricovero) ? data(s.ricovero_dal) : null, ra = vero(s.ricovero) ? data(s.ricovero_al) : null;
  const solo = falso(s.familiari_carico);
  const tutti = s.categoria === 'impiegato';
  const quota = s.chi === 'cessato' ? 2 / 3 : 1;
  const ass = assenzaVisita(s);
  const perde = ass && !ass.giustificata ? ass.assenze : 0;
  const terza = perde >= 3 ? data(s.data_visita) : null;
  const o = { giorni: 0, carenza: 0, g50: 0, g66: 0, g80: 0, oltre: 0, dopoContratto: 0, nonPagati: 0, ricoverati: 0, teorico: 0, inps: 0, persa: 0, base: 0 };
  let anno = pg.data.getUTCFullYear(), contati = zero(s.giorni_anno);
  const euro = media?.euro ?? 0;
  for (let d = pg.data, i = 1; d <= df && i <= 1100; d = aggiungiGiorni(d, 1), i++) {
    if (d.getUTCFullYear() !== anno) { anno = d.getUTCFullYear(); contati = 0; }
    o.giorni++; contati++;
    const idx = prec + i;
    if (fineC && d > fineC) { o.dopoContratto++; continue; }
    if (contati > tetto) { o.oltre++; continue; }
    if (idx <= R.carenza.giorni) { o.carenza++; continue; }
    if (!tutti && festivo(d)) { o.nonPagati++; continue; }
    const perc = s.categoria === 'esercizi' ? R.pubblici_esercizi.percentuale : idx <= T.soglia_giorni ? T.percentuale : T.percentuale_dopo;
    o[perc === T.percentuale ? 'g50' : perc === R.pubblici_esercizi.percentuale ? 'g80' : 'g66']++;
    const ric = rd && d >= rd && (!ra || d < ra);
    if (ric) o.ricoverati++;
    const v = euro * (perc / 100) * quota * (ric && solo ? 2 / 5 : 1);
    o.base += euro;
    o.teorico += v;
    let tolto = 0;
    if (!ric && perde) {
      if (i <= R.sanzioni.giorni) tolto = v;
      else if (terza && d >= terza) tolto = v;
      else if (perde >= 2) tolto = v * R.sanzioni.percentuale / 100;
    }
    o.persa += tolto;
    o.inps += v - tolto;
  }
  for (const k of ['teorico', 'inps', 'persa', 'base']) o[k] = media ? tondo(o[k]) : null;
  return { ...o, dal: iso(pg.data), media, tetto, quota, ridottoRicovero: solo && o.ricoverati > 0 };
}

/** La Gestione separata: importo al giorno secondo i mesi di contributi, giorni pagabili. */
export function indennitaSeparata(s = {}) {
  const pg = primoGiorno(s), df = data(s.fine_prognosi);
  const mesi = num(s.mesi_contributi);
  const grave = vero(s.terapie_100);
  if (mesi === null) return { mancano: ['mesi_contributi'] };
  if (mesi < 1) return { niente: 'Serve almeno un mese di contributi pieni alla Gestione separata nei dodici mesi prima della malattia.' };
  if (vero(s.reddito_alto)) return { niente: `Con un reddito sopra ${fmtEur(IMPORTI.limite_reddito)} nell'anno prima l'indennità non spetta.` };
  const perc = mesi >= 9 ? 16 : mesi >= 5 ? 12 : 8;
  const semplice = tondo(IMPORTI.giornaliero * perc / 100), doppia = tondo(IMPORTI.giornaliero * perc * 2 / 100);
  if (!pg || !df || df < pg.data) return { perc, semplice, doppia, giorni: null };
  const giorni = giorniTra(pg.data, df) + 1;
  const rd = vero(s.ricovero) ? data(s.ricovero_dal) : null, ra = vero(s.ricovero) ? data(s.ricovero_al) : null;
  const ric = rd ? Math.max(0, giorniTra(rd < pg.data ? pg.data : rd, ra && ra < df ? ra : df) + 1) : 0;
  const lav = num(s.giorni_lavorati);
  const tetto = lav === null ? null : tra(Math.floor(lav / 6), R.separata.minimo_giorni, R.separata.massimo_giorni);
  const gia = zero(s.giorni_anno);
  if (grave) { const p = Math.min(giorni, Math.max(0, R.separata_grave.massimo_giorni - gia)); return { perc, semplice, doppia, giorni, ricovero: p, malattia: 0, tetto: R.separata_grave.massimo_giorni, totale: tondo(p * doppia) }; }
  const resto = giorni - ric;
  const corta = resto > 0 && giorni < R.separata.dal_giorno;
  const max = Math.max(0, (tetto ?? R.separata.minimo_giorni) - gia);
  const mal = corta ? 0 : Math.min(resto, max);
  return { perc, semplice, doppia, giorni, ricovero: ric, malattia: mal, tetto, corta, totale: tondo(ric * doppia + mal * semplice) };
}

/** Colf e badanti: la famiglia paga 8, 10 o 15 giorni nell'anno, metà paga per i primi tre. */
export function pagaColf(s = {}) {
  const C = R.colf_paga;
  const max = { fino6: C.giorni_fino6, '6m2a': C.giorni_6m2a, oltre2: C.giorni_oltre2 }[s.anzianita];
  if (!max) return { mancano: ['anzianita'] };
  const di = data(s.data_inizio) || data(s.data_certificato), df = data(s.fine_prognosi);
  const restano = Math.max(0, max - zero(s.giorni_anno));
  if (!di || !df || df < di) return { max, restano, giorni: null };
  const giorni = giorniTra(di, df) + 1;
  const pagati = Math.min(giorni, restano);
  const meta = Math.min(pagati, C.dal_giorno - 1), interi = pagati - meta;
  const m = pos(s.paga_mensile);
  const g = m === null ? null : tondo(m / 30);
  return { max, restano, giorni, pagati, meta, interi, giornaliera: g, totale: g === null ? null : tondo(meta * g * C.percentuale / 100 + interi * g) };
}

/**
 * La stima in forma di tabella, uguale per tutti.
 * @returns {null | { titolo, righe: [titolo, valore, nota][], totale: [titolo, valore] | null, note: string[], mancano: string[], importo: number|null }}
 */
export function stima(s = {}) {
  const note = [], mancano = [], righe = [];
  if (s.chi === 'separata') {
    const g = indennitaSeparata(s);
    if (g.mancano) return { titolo: 'L\'indennità della Gestione separata', righe, totale: null, note, mancano: g.mancano, importo: null };
    if (g.niente) return { titolo: 'L\'indennità della Gestione separata', righe, totale: null, note: [g.niente], mancano, importo: 0 };
    righe.push(['Malattia, al giorno', fmtEur(g.semplice), `${g.perc}% di ${fmtEur(IMPORTI.giornaliero)}, valore ${IMPORTI.anno}`], ['Ricovero o malattia grave, al giorno', fmtEur(g.doppia), 'il doppio']);
    if (g.giorni === null) return { titolo: 'L\'indennità della Gestione separata', righe, totale: null, note, mancano: ['fine_prognosi'], importo: null };
    if (g.tetto === null) { mancano.push('giorni_lavorati'); note.push(`Non so quanti giorni hai lavorato nell'ultimo anno: ho contato il minimo garantito di ${R.separata.minimo_giorni} giorni.`); }
    if (g.ricovero) righe.push([`${gg(g.ricovero)} di ricovero o malattia grave`, fmtEur(tondo(g.ricovero * g.doppia)), '']);
    if (g.malattia) righe.push([`${gg(g.malattia)} di malattia pagati`, fmtEur(tondo(g.malattia * g.semplice)), g.tetto ? `il massimo per te è ${gg(g.tetto)} nell'anno` : '']);
    if (g.corta) note.push('Sotto i quattro giorni di malattia non spetta nulla.');
    if (data(s.data_inizio)?.getUTCFullYear() > IMPORTI.anno) note.push(`Importi ${IMPORTI.anno}: quelli del ${data(s.data_inizio).getUTCFullYear()} l'INPS li pubblica in primavera.`);
    return { titolo: 'L\'indennità della Gestione separata', righe, totale: ['Totale stimato, lordo', fmtEur(g.totale)], note, mancano, importo: g.totale };
  }
  if (s.chi === 'domestico') {
    const c = pagaColf(s);
    if (c.mancano) return { titolo: 'Quanto ti paga la famiglia', righe, totale: null, note, mancano: c.mancano, importo: null };
    righe.push(['Giorni pagati nell\'anno', gg(c.max), c.restano < c.max ? `te ne restano ${c.restano}` : 'secondo la tua anzianità']);
    if (c.giorni === null) return { titolo: 'Quanto ti paga la famiglia', righe, totale: null, note, mancano: ['fine_prognosi'], importo: null };
    if (c.pagati < c.giorni) note.push(`Giorni di malattia ${c.giorni}, pagati ${c.pagati}: gli altri sono senza paga, ma il posto resta tuo fino alla fine del comporto.`);
    if (c.giornaliera === null) { mancano.push('paga_mensile'); return { titolo: 'Quanto ti paga la famiglia', righe, totale: null, note, mancano, importo: null }; }
    righe.push([`${gg(c.meta)} a metà paga`, fmtEur(tondo(c.meta * c.giornaliera / 2)), `${fmtEur(c.giornaliera)} al giorno: la paga mensile diviso 30`]);
    if (c.interi) righe.push([`${gg(c.interi)} a paga intera`, fmtEur(tondo(c.interi * c.giornaliera)), 'dal quarto giorno']);
    note.push('Se di solito mangi e dormi in casa e sei malato altrove, si aggiunge la quota per vitto e alloggio.');
    return { titolo: 'Quanto ti paga la famiglia', righe, totale: ['Totale stimato, lordo', fmtEur(c.totale)], note, mancano, importo: c.totale };
  }
  if (s.chi === 'pubblico') {
    const di = data(s.data_inizio) || data(s.data_certificato), df = data(s.fine_prognosi);
    const P = R.pubblico_10;
    const esente = vero(s.ricovero) || s.esenzione === 'salvavita' || s.esenzione === 'servizio';
    righe.push(['Stipendio base', 'intero', 'nelle Funzioni centrali per i primi 9 mesi, poi 90% per 3 mesi e 50% per 6']);
    const acc = pos(s.accessorio_mese);
    if (esente) righe.push(['Indennità e salario accessorio', 'nessuna trattenuta', 'ricovero, causa di servizio o terapie salvavita']);
    else if (acc && di && df && df >= di) {
      const n = Math.min(P.giorni, giorniTra(di, df) + 1);
      const t = tondo(acc / 30 * n);
      righe.push([`Trattenuta su ${gg(n)}`, `− ${fmtEur(t)}`, `${fmtEur(acc)} al mese di indennità e accessorio, diviso 30`]);
      return { titolo: 'Lo stipendio nel pubblico impiego', righe, totale: ['Quanto perdi, stima lorda', fmtEur(t)], note: ['Le voci che contano come accessorie le decide il tuo contratto: controllale sul cedolino.'], mancano, importo: -t };
    } else { righe.push(['Indennità e salario accessorio', 'tolti per i primi 10 giorni', 'di ogni malattia']); mancano.push(!df ? 'fine_prognosi' : 'accessorio_mese'); }
    return { titolo: 'Lo stipendio nel pubblico impiego', righe, totale: null, note, mancano, importo: null };
  }
  if (s.chi === 'privato' && s.categoria === 'industria') {
    return { titolo: 'Ti paga il datore di lavoro', righe: [['Minimo di legge per gli impiegati, fino a 10 anni di servizio', '3 mesi', 'un mese intero, due a metà'], ['Oltre 10 anni di servizio', '6 mesi', 'due mesi interi, quattro a metà']], totale: null, note: ['L\'INPS non paga questa categoria. Il contratto collettivo di solito dà di più: cerca la voce «trattamento di malattia».'], mancano, importo: null };
  }
  if (s.chi === 'privato' || s.chi === 'cessato') {
    if (!s.categoria) return { titolo: 'L\'indennità di malattia', righe, totale: null, note, mancano: ['categoria'], importo: null };
    const i = indennitaInps(s);
    if (!i) return { titolo: 'L\'indennità di malattia', righe: [['Dal 4° al 20° giorno', s.categoria === 'esercizi' ? '80%' : '50%', 'della retribuzione media giornaliera'], ['Dal 21° al 180° giorno', s.categoria === 'esercizi' ? '80%' : '66,66%', '']], totale: null, note, mancano: [data(s.data_inizio) || data(s.data_certificato) ? 'fine_prognosi' : 'data_inizio'], importo: null };
    const val = (n, p) => (i.media ? fmtEur(tondo(n * i.media.euro * p / 100 * i.quota)) : `${gg(n)}`);
    if (i.media) righe.push(['Retribuzione media giornaliera', fmtEur(i.media.euro), i.media.come]);
    if (i.carenza) righe.push([`${gg(i.carenza)} di carenza`, 'dal datore', 'solo se lo prevede il contratto; l\'INPS non paga']);
    const due = i.quota < 1 ? ', ridotto a due terzi' : '';
    if (i.g50) righe.push([`${gg(i.g50)} al 50%`, val(i.g50, 50), `dal 4° al 20° giorno${due}`]);
    if (i.g66) righe.push([`${gg(i.g66)} al 66,66%`, val(i.g66, R.indennita.percentuale_dopo), `dal 21° giorno${due}`]);
    if (i.g80) righe.push([`${gg(i.g80)} all'80%`, val(i.g80, 80), `pubblici esercizi e pasticcerie${due}`]);
    if (i.ridottoRicovero && i.media) righe.push([`Riduzione per ${gg(i.ricoverati)} di ricovero`, `− ${fmtEur(tondo([i.g50 * 50, i.g66 * R.indennita.percentuale_dopo, i.g80 * 80].reduce((a, b) => a + b, 0) / 100 * i.media.euro * i.quota - i.teorico))}`, 'senza familiari a carico spettano due quinti']);
    if (i.persa) righe.push(['Persa per l\'assenza alla visita', `− ${fmtEur(i.persa)}`, 'se l\'INPS non accetta la giustificazione']);
    if (i.nonPagati) note.push(`${i.nonPagati} tra domeniche e festivi non si pagano agli operai: sono già tolti.`);
    if (i.oltre) note.push(`${gg(i.oltre)} superano il massimo pagabile dall'INPS (${gg(i.tetto)} nell'anno): controlla se il contratto prevede altro.`);
    if (i.dopoContratto) note.push(`${gg(i.dopoContratto)} cadono dopo la fine del contratto: l'INPS non li paga.`);
    if (s.contratto === 'termine' && num(s.giorni_lavorati) === null) mancano.push('giorni_lavorati');
    if (!i.media) { mancano.push('paga_mensile'); return { titolo: 'L\'indennità di malattia', righe, totale: null, note, mancano, importo: null }; }
    let datore = null;
    const integ = pos(s.integrazione);
    if (integ && s.chi === 'privato') {
      datore = tondo(Math.max(0, i.base * Math.min(100, integ) / 100 - i.teorico));
      righe.push([`Integrazione del datore fino al ${Math.min(100, integ).toLocaleString('it-IT')}%`, fmtEur(datore), 'la percentuale che hai indicato dal contratto']);
      if (i.persa) { note.push('Se l\'assenza alla visita non è giustificata puoi perdere anche l\'integrazione del datore: la legge parla di qualsiasi trattamento economico.'); }
    } else if (s.chi === 'privato') note.push('Molti contratti collettivi aggiungono un\'integrazione del datore, spesso fino alla paga intera: cerca la voce «malattia» e scrivi la percentuale nel questionario.');
    const tot = tondo(i.inps + (datore ?? 0));
    return { titolo: 'L\'indennità di malattia', righe, totale: [datore === null ? 'Totale stimato dall\'INPS, lordo' : 'Totale stimato, lordo', fmtEur(tot)], note, mancano, importo: tot, dettaglio: i };
  }
  return null;
}

// ---------- visite fiscali ----------

/** Le fasce di reperibilità e se la persona le deve rispettare. */
export function reperibilita(s = {}) {
  const orari = [R.fasce.mattina, R.fasce.pomeriggio];
  if (s.chi === 'autonomo') return { obbligo: 'no', orari, motivo: 'Senza indennità INPS non ci sono visite fiscali.', regole: ['autonomi'] };
  if (s.tema === 'figlio') return { obbligo: 'no', orari, motivo: 'Per la malattia del figlio la legge esclude i controlli sul lavoratore.', regole: ['figlio'] };
  const pub = s.chi === 'pubblico';
  const regole = [pub ? 'fasce_pubblico' : 'fasce', pub ? 'esenzioni_pubblico' : 'esenzioni_privato'];
  const es = s.esenzione;
  if (es && es !== 'nessuna') {
    if (s.chi === 'separata') return { obbligo: 'si', orari, motivo: 'Le esenzioni valgono per i dipendenti: la circolare INPS esclude gli iscritti alla Gestione separata.', regole };
    if (es === 'servizio' && !pub) return { obbligo: 'si', orari, motivo: 'L\'esenzione per causa di servizio vale solo nel pubblico impiego.', regole };
    return { obbligo: 'no', orari, motivo: 'Sei esente se il medico lo ha segnato sul certificato: controllalo. L\'INPS può comunque fissarti un controllo con appuntamento.', regole };
  }
  return { obbligo: 'si', orari, motivo: s.chi === 'domestico' ? 'Per colf e badanti l\'INPS non paga la malattia: la visita può chiederla solo la famiglia.' : pub ? 'Vale anche nei giorni non lavorativi.' : 'Metti il tuo nome sul citofono: il medico deve poterti trovare.', regole };
}

/** Assenza alla visita: se il motivo regge e che cosa si perde. null se non c'è stata un'assenza. */
export function assenzaVisita(s = {}) {
  const n = num(s.assenze);
  if (s.tema !== 'visita' || !n) return null;
  const buono = ['medica', 'familiare', 'forza'].includes(s.motivo);
  const giustificata = buono && vero(s.prova);
  const esente = reperibilita(s).obbligo === 'no';
  const perdita = n >= 3 ? 'dalla terza assenza tutta l\'indennità, oltre ai primi dieci giorni e a metà dei successivi' : n === 2 ? 'l\'indennità dei primi dieci giorni e metà di quella dei giorni dopo' : 'l\'indennità fino a dieci giorni dall\'inizio della malattia';
  let tono, titolo, testo;
  if (esente) { tono = 'si'; titolo = 'Eri esente: fallo presente'; testo = 'Scrivi all\'INPS e al datore che la tua malattia rientra nelle esenzioni e allega il certificato con la casella segnata dal medico.'; }
  else if (giustificata) { tono = 'si'; titolo = 'Il motivo è tra quelli ammessi: giustificati subito'; testo = `Manda la giustificazione con la prova${s.motivo === 'medica' ? ', con data, ora e il motivo per cui non si poteva fare in un altro orario' : ''}. Decide l'INPS.`; }
  else if (buono) { tono = 'forse'; titolo = 'Il motivo è ammesso, ma va provato'; testo = 'Procurati un documento con la data e l\'ora: attestazione del medico o del pronto soccorso, verbale, ricevuta.'; }
  else if (s.motivo === 'casa') { tono = 'forse'; titolo = 'Eri in casa: serve una prova'; testo = 'Racconta i fatti e allega quello che li dimostra, per esempio la riparazione del citofono. Vai alla visita in ambulatorio: serve a confermare che sei malato.'; }
  else if (s.motivo === 'indirizzo') { tono = 'no'; titolo = 'Dell\'indirizzo rispondi tu'; testo = 'L\'INPS considera l\'indirizzo del certificato sotto la tua responsabilità e può toglierti tutta l\'indennità. Correggilo subito e spiega l\'errore, soprattutto se lo ha fatto il medico.'; }
  else if (s.motivo === 'altro') { tono = 'no'; titolo = 'Questo motivo non è tra quelli ammessi'; testo = `Rischi di perdere ${perdita}. Vai comunque alla visita in ambulatorio: non andarci può valere come un'altra assenza.`; }
  else { tono = 'dato'; titolo = 'Perché non eri in casa?'; testo = 'Dal motivo dipende se puoi giustificarti.'; }
  return { assenze: n, giustificata: giustificata || esente, tono, titolo, testo, perdita };
}

// ---------- il comporto ----------

/**
 * Il conto dei giorni di comporto. Il limite lo scrive la persona (dal contratto); per colf e badanti è nel CCNL,
 * per le Funzioni centrali (18 mesi) si usano 546 giorni, la durata più corta che 18 mesi possono avere.
 */
export function comporto(s = {}, { oggi } = {}) {
  const o = data(oggi) || oggiDi();
  let limite = pos(s.comporto_limite), finestra = s.comporto_finestra || null, come = 'il limite che hai letto nel contratto';
  if (s.chi === 'domestico') {
    const C = R.colf_posto;
    const base = { fino6: C.giorni_fino6, '6m2a': C.giorni_6m2a, oltre2: C.giorni_oltre2 }[s.anzianita];
    if (!base) return { mancano: ['anzianita'] };
    limite = s.malattia_tipo === 'oncologica' ? base * (100 + C.aumento) / 100 : base;
    finestra = 'evento365'; come = 'il contratto del lavoro domestico';
  } else if (s.chi === 'pubblico' && vero(s.funzioni_centrali)) { limite = 546; finestra = 'mobile'; come = '18 mesi negli ultimi tre anni, contati nel modo più prudente'; }
  if (limite === null) return { mancano: ['comporto_limite'] };
  const di = data(s.data_inizio), df = data(s.fine_prognosi);
  const inCorso = di && di <= o && (!df || df >= o);
  const correnti = di && di <= o ? giorniTra(di, df && df < o ? df : o) + 1 : 0;
  const fatti = finestra === 'evento' ? 0 : zero(s.comporto_fatti);
  const esclusi = Math.min(zero(s.comporto_esclusi), fatti + correnti);
  const usati = fatti + correnti - esclusi;
  const residui = limite - usati;
  const ultimo = aggiungiGiorni(o, Math.max(0, residui));
  const anno = finestra === 'solare' && ultimo.getUTCFullYear() > o.getUTCFullYear();
  const aFine = df && df > o ? residui - giorniTra(o, df) : residui;
  const stato = residui < 0 ? 'superato' : anno && (aFine >= 0 || df?.getUTCFullYear() > o.getUTCFullYear()) ? 'ok' : residui <= 30 || aFine < 0 ? 'allarme' : 'ok';
  return { limite, finestra, come, fatti, correnti, esclusi, usati, residui, aFine, inCorso: Boolean(inCorso), ultimo: iso(ultimo), riparteAnno: anno, stato, mancano: num(s.comporto_fatti) === null && finestra !== 'evento' ? ['comporto_fatti'] : [] };
}

// ---------- la valutazione completa ----------

const DATORE = { domestico: 'la famiglia', separata: 'il committente' };
const datore = (s) => DATORE[s.chi] || 'il datore di lavoro';

/**
 * @param s risposte del questionario
 * @param {{ oggi?: string }} opz
 */
export function valutaMalattia(s = {}, { oggi } = {}) {
  const o = data(oggi) || oggiDi();
  const e = { verdetto: null, subito: [], reperibilita: null, stima: null, comporto: null, visita: null, voci: [], scadenze: [], passi: [], lettere: [], fonti: [], rimandi: [] };
  const usa = (...ids) => { for (const id of ids) e.fonti.push(fonte(id)); };
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push({ esito, titolo, spiegazione, ...(dato ? { dato } : {}) });
  const scad = (d, titolo, testo, regola, tipo = 'tuo') => {
    if (!d) return;
    const g = giorniTra(o, d);
    e.scadenze.push({ data: iso(d), titolo, testo, regola, tipo, scaduta: g < 0, giorniMancanti: Math.max(0, g) });
  };
  if (!s.tema || !s.chi) {
    e.verdetto = { tono: 'dato', titolo: 'Dimmi cosa ti serve e che lavoro fai', testo: 'Le regole cambiano molto tra privato, pubblico, colf, collaboratori e autonomi. Se oggi sei malato, comincia dal certificato e dall\'avviso al datore.' };
    e.subito = passiSubito(s);
    usa('certificato', 'avviso', 'fasce');
    return chiudi(e);
  }
  const di = data(s.data_inizio), dc = data(s.data_certificato), df = data(s.fine_prognosi);
  const inv = num(s.invalidita);
  const pg = primoGiorno(s);
  const personale = s.tema !== 'figlio';

  // 1. cosa fare e certificato
  if (personale && ['adesso', 'ferie', 'estero', 'grave'].includes(s.tema)) {
    // chi è malato da tempo ha già avvisato: i primi passi servono a chi comincia adesso
    if (s.tema !== 'grave' || s.certificato_tipo === 'nessuno' || (di && giorniTra(di, o) <= 3)) e.subito = passiSubito(s);
    if (s.tema !== 'estero') usa(s.chi === 'domestico' ? 'colf_certificato' : 'certificato', 'avviso', ...(assicurato(s) ? ['decorrenza'] : []));
    if (s.tema === 'adesso') usa('rientro');
    if (s.tema === 'adesso' && s.chi === 'pubblico') { usa('pubblico_certificato'); voce('info', 'Chi può fare il certificato', R.pubblico_certificato.testo); }
    if (assicurato(s) && pg?.nota && s.tema !== 'estero') voce(pg.persi ? 'no' : 'forse', pg.persi ? `L'INPS riconosce la malattia ${dal(pg.data)}` : 'Il giorno prima del certificato può valere', pg.nota);
    if (s.certificato_tipo === 'nessuno') { voce('no', 'Senza certificato l\'assenza non è coperta', s.chi === 'domestico' ? R.colf_certificato.testo : `${R.decorrenza.testo} Chiama il medico oggi.`); usa('televisita'); }
    if ((s.certificato_tipo === 'cartaceo' || (s.chi === 'domestico' && s.certificato_tipo)) && dc) {
      scad(scadenza(iso(dc), R.cartaceo.giorni, { slitta: true }), s.chi === 'domestico' ? 'Ultimo giorno per dare il certificato alla famiglia' : 'Ultimo giorno per mandare il certificato su carta', s.chi === 'domestico' ? R.colf_certificato.testo : R.cartaceo.testo, s.chi === 'domestico' ? 'colf_certificato' : 'cartaceo');
      usa(s.chi === 'domestico' ? 'colf_certificato' : 'cartaceo');
    }
    if (df) scad(df, 'Ultimo giorno coperto dal certificato', 'Se non sei guarito, fatti visitare in tempo per il certificato di continuazione. Se guarisci prima, fai correggere la data prima di tornare al lavoro.', 'rientro');
  }

  // 2. reperibilità
  if (personale && ['adesso', 'visita', 'grave', 'ferie'].includes(s.tema)) {
    e.reperibilita = reperibilita(s);
    usa(...e.reperibilita.regole);
  }

  // 3. la visita fiscale
  if (s.tema === 'visita') {
    const v = assenzaVisita(s);
    e.visita = v;
    usa('giustificati', 'sanzioni', 'ambulatorio', 'indirizzo', 'dissenso', 'controllo_datore');
    if (s.chi === 'pubblico') usa('pubblico_uscita');
    if (v) {
      if (v.tono === 'dato') voce('dato', v.titolo, v.testo, 'motivo');
      if (!v.giustificata) voce('no', 'Cosa rischi', `${R.sanzioni.testo} Il datore può anche aprire un procedimento disciplinare.`);
      if (data(s.data_ambulatorio)) scad(data(s.data_ambulatorio), 'Visita all\'ambulatorio dell\'INPS', 'Porta un documento, il certificato e la prova del motivo per cui non eri in casa. Non andarci può valere come seconda assenza.', 'ambulatorio');
      e.lettere.push('giustificazione');
      e.passi.push(
        { titolo: 'Vai alla visita in ambulatorio', testo: R.ambulatorio.testo },
        { titolo: 'Manda la giustificazione con la prova', testo: 'All\'ufficio medico legale della sede INPS e al datore, entro il termine scritto nella comunicazione che hai ricevuto. Ti preparo la lettera.' },
        { titolo: 'Se l\'INPS non la accetta', testo: R.ricorso.testo },
      );
      usa('ricorso');
    } else {
      voce('info', 'Quando puoi uscire', s.chi === 'pubblico' ? `${R.pubblico_uscita.testo} ${R.giustificati.testo}` : R.giustificati.testo);
      voce('info', 'Se cambi indirizzo', R.indirizzo.testo);
      voce('info', 'Se il medico dice che sei guarito', R.dissenso.testo);
      e.passi.push(
        { titolo: 'Controlla l\'indirizzo sul certificato', testo: 'Via, numero, scala, interno e nome sul citofono. Se manca qualcosa, correggilo con lo sportello online dell\'INPS e avvisa il datore.' },
        { titolo: 'Se devi uscire nelle fasce', testo: 'Prima avvisa il datore (nel pubblico è obbligatorio), poi fatti dare un\'attestazione con la data e l\'ora.' },
      );
    }
  }

  // 4. quanto si prende
  if (['adesso', 'visita', 'grave'].includes(s.tema)) {
    const st = s.tema === 'visita' && !assenzaVisita(s) ? null : stima(s);
    e.stima = st;
    if (st) {
      const M = { privato: s.categoria === 'industria' ? ['esclusi', 'impiegati_minimo'] : ['indennita', 'carenza', 'retribuzione', ...(s.categoria === 'esercizi' ? ['pubblici_esercizi'] : []), ...(s.contratto === 'termine' ? ['termine', 'diretto'] : []), ...(vero(s.ricovero) ? ['ricovero'] : []), ...(vero(s.ricaduta) ? ['ricaduta'] : [])], pubblico: ['pubblico_10', 'pubblico_durata'], domestico: ['colf_paga', 'esclusi'], separata: ['separata', 'importi_anno', ...(vero(s.terapie_100) || vero(s.ricovero) ? ['separata_grave', 'separata_domanda'] : [])], cessato: ['disoccupati', 'indennita', 'diretto'] }[s.chi] || [];
      usa(...M);
      for (const id of st.mancano) voce('dato', DATI[id]?.[0] || 'Manca un dato', DATI[id]?.[1] || 'Serve per la stima.', id);
    }
    if (s.chi === 'autonomo') { voce('no', 'Nessuna indennità INPS', `${R.autonomi.testo} Controlla se hai una polizza o se la tua associazione di categoria ha un fondo di assistenza.`); usa('autonomi'); }
    if (s.chi === 'separata' && s.tema !== 'visita') {
      voce('info', 'Il contratto con il committente', inv !== null && inv >= R.autonomi_300.soglia && ['oncologica', 'cronica'].includes(s.malattia_tipo) ? R.autonomi_300.testo : R.professionisti.testo);
      usa('professionisti', ...(s.tema === 'grave' ? ['autonomi_300'] : []));
    }
    const ra = data(s.ricovero_al);
    if (s.chi === 'separata' && vero(s.ricovero) && ra) scad(aggiungiGiorni(ra, R.separata_domanda.giorni), 'Ultimo giorno per la domanda di degenza all\'INPS', R.separata_domanda.testo, 'separata_domanda');
    if (s.chi === 'cessato') {
      const fl = data(s.fine_lavoro);
      if (s.contratto === 'termine') voce('no', 'Contratto a termine finito: la malattia non è più pagata', 'La tutela dopo la fine del lavoro vale solo per chi aveva un contratto a tempo indeterminato (e per i lavoratori dello spettacolo).');
      else if (!fl) voce('dato', 'Quando è finito il lavoro?', R.disoccupati.testo, 'fine_lavoro');
      else if (pg) { const lim = aggiungiGiorni(fl, R.disoccupati.giorni); if (pg.data <= lim) voce('si', 'Ti sei ammalato in tempo', R.disoccupati.testo); else voce('no', 'Sono passati più di 60 giorni', `${R.disoccupati.testo} Il termine è finito ${il(lim)}.`); }
      e.rimandi.push({ href: '../naspi/', testo: 'La disoccupazione (NASpI): quanto spetta e come cambia se sei malato' });
    }
    if (st?.dettaglio && !st.dettaglio.oltre && pg && df && s.chi === 'privato' && st.dettaglio.giorni + zero(s.giorni_anno) >= 120) voce('forse', 'I 180 giorni dell\'anno si avvicinano', 'Oltre 180 giorni nell\'anno solare l\'INPS non paga più. Chiedi al datore cosa prevede il contratto e controlla il comporto.');
  }
  if (s.chi === 'cessato' && e.stima && (s.contratto === 'termine' || (data(s.fine_lavoro) && pg && pg.data > aggiungiGiorni(data(s.fine_lavoro), R.disoccupati.giorni)))) e.stima = null;

  // 5. il comporto
  if (s.tema === 'comporto' || (s.tema === 'grave' && (pos(s.comporto_limite) || s.chi === 'domestico' || vero(s.funzioni_centrali)))) {
    if (['separata', 'autonomo', 'cessato'].includes(s.chi)) {
      voce('info', s.chi === 'separata' ? 'Il comporto è dei dipendenti' : 'Il comporto riguarda chi ha un posto da dipendente', s.chi === 'separata' ? R.professionisti.testo : R.comporto.testo);
      usa(s.chi === 'separata' ? 'professionisti' : 'comporto');
    } else {
      const c = comporto(s, { oggi: iso(o) });
      e.comporto = c;
      usa('comporto', ...(s.chi === 'domestico' ? ['colf_posto'] : []), ...(s.chi === 'pubblico' ? ['pubblico_durata', 'pubblico_salvavita'] : []), ...(s.categoria === 'industria' || s.categoria === 'impiegato' ? ['impiegati_minimo'] : []));
      for (const id of c.mancano || []) voce('dato', DATI[id][0], DATI[id][1], id);
      if (c.limite) {
        if (!c.riparteAnno && c.residui >= 0 && c.correnti > 0 && (c.inCorso || !df)) {
          const av = aggiungiGiorni(data(c.ultimo), -30);
          if (av > o) scad(av, 'Promemoria: un mese alla fine del comporto', 'Chiedi il conto scritto al datore e valuta ferie, aspettativa o congedo.', 'comporto', 'info');
          scad(data(c.ultimo), 'Ultimo giorno con il posto conservato', 'Se resti malato senza interruzioni, dal giorno dopo il datore può licenziarti. La richiesta di aspettativa deve arrivare prima.', 'comporto');
        }
        if (zero(s.comporto_esclusi) === 0 && s.chi !== 'domestico') voce('forse', 'Controlla i giorni da togliere', 'Molti contratti non contano i ricoveri, le terapie salvavita o le malattie oncologiche. L\'infortunio sul lavoro ha regole sue. Leggi l\'articolo sulla malattia del tuo contratto.');
      }
      if (vero(s.disabilita) || (inv !== null && inv > 0)) { voce('forse', 'Hai una disabilità: chiedi soluzioni ragionevoli', R.comporto_disabili.testo); usa('comporto_disabili'); }
      if (inv !== null && inv > R.congedo_cure.soglia) { voce('si', '30 giorni per cure fuori dal comporto', R.congedo_cure.testo); usa('congedo_cure'); }
      voce('info', 'Ferie al posto della malattia', 'Puoi chiedere al datore di usare le ferie che ti restano prima che il comporto finisca: chiedilo per iscritto e in anticipo.');
      e.lettere.push('comporto', 'aspettativa');
      e.passi.push(
        { titolo: 'Trova il contratto collettivo', testo: 'Il nome è in busta paga. Cerca «malattia» o «conservazione del posto»: segna il limite, il periodo in cui si contano i giorni e quelli esclusi.' },
        { titolo: 'Chiedi il conto al datore', testo: 'Per iscritto, con le date delle assenze contate. Confrontalo con i tuoi certificati sul sito dell\'INPS.' },
        { titolo: 'Chiedi l\'aspettativa prima della fine', testo: 'Molti contratti la danno, non pagata, ma solo se la chiedi prima dell\'ultimo giorno. Nei casi gravi c\'è anche il congedo di 24 mesi.' },
        { titolo: 'Se ti licenziano', testo: R.impugnazione.testo },
      );
      usa('impugnazione');
      e.rimandi.push({ href: '../lavoro/', testo: 'Lavoro: i tuoi diritti. Contestare il licenziamento: termini e lettera' });
      if (s.tema === 'comporto') { voce('info', 'Con una malattia seria hai altre tutele', 'Con un\'invalidità almeno al 74% ci sono un congedo fino a 24 mesi e 10 ore di permesso in più. Scegli «Ho una malattia seria o faccio terapie».'); }
    }
  }

  // 6. malattie gravi
  if (s.tema === 'grave') {
    const tipo = s.malattia_tipo;
    const dip = ['privato', 'pubblico', 'domestico'].includes(s.chi);
    if (!tipo) voce('dato', 'Che tipo di malattia è?', 'Alcune tutele valgono solo per le malattie oncologiche, invalidanti o croniche.', 'malattia_tipo');
    if (inv === null) voce('dato', 'Hai un\'invalidità civile riconosciuta?', 'Con almeno il 74% ci sono il congedo fino a 24 mesi e 10 ore di permesso l\'anno; con almeno il 67% niente fasce di reperibilità. Se non hai un verbale, parlane con il medico o con un patronato.', 'invalidita');
    const spetta = dip && ['oncologica', 'cronica'].includes(tipo) && inv !== null && inv >= R.congedo_24.soglia;
    if (dip && tipo !== 'altra') {
      const t = spetta ? 'si' : inv !== null ? 'no' : 'forse';
      voce(t, spetta ? 'Puoi chiedere il congedo fino a 24 mesi' : 'Congedo fino a 24 mesi: serve il 74%', `${R.congedo_24.testo} ${spetta ? R.congedo_contributi.testo : ''}`.trim());
      voce(t, spetta ? '10 ore di permesso in più ogni anno' : '10 ore di permesso in più: serve il 74%', R.ore_10.testo);
      usa('congedo_24', 'ore_10');
      if (spetta) { usa('congedo_contributi', 'agile'); voce('si', 'Precedenza per il lavoro agile', R.agile.testo); e.lettere.push('congedo', 'permessi'); }
    }
    if (dip && inv !== null && inv > R.congedo_cure.soglia && !e.voci.some((v) => /30 giorni per cure/.test(v.titolo))) { voce('si', '30 giorni l\'anno per cure', R.congedo_cure.testo); usa('congedo_cure'); }
    if (['privato', 'pubblico'].includes(s.chi) && tipo !== 'altra') { voce('info', 'Passare al tempo parziale', R.part_time.testo); usa('part_time'); }
    if (s.chi === 'pubblico') { voce('info', 'Terapie salvavita: giorni pagati e fuori dal comporto', R.pubblico_salvavita.testo); usa('pubblico_salvavita'); }
    if (s.chi !== 'autonomo') { voce('info', 'Terapie ripetute: un solo certificato', R.cicli.testo); usa('cicli'); }
    if (dip && !e.lettere.includes('comporto')) e.lettere.push('comporto');
    if (dip && !spetta && !e.lettere.includes('aspettativa')) e.lettere.push('aspettativa');
    e.passi.push(
      { titolo: 'Controlla il verbale di invalidità', testo: 'Le tutele partono dalla percentuale scritta nel verbale. Se la situazione è peggiorata puoi chiedere l\'aggravamento.' },
      { titolo: 'Leggi il contratto alla voce malattia', testo: 'Cerca le regole per terapie salvavita e malattie oncologiche: spesso allungano il comporto o escludono i giorni di terapia.' },
      { titolo: 'Fai segnare le agevolazioni sul certificato', testo: 'Terapia salvavita o invalidità: senza la casella il datore e l\'INPS non lo sanno.' },
    );
    e.rimandi.push({ href: '../disabilita/', testo: 'Disabilità, 104 e caregiver: invalidità, permessi di tre giorni al mese, congedi per chi assiste' });
  }

  // 7. ferie
  if (s.tema === 'ferie') {
    const ok = ['privato', 'pubblico', 'domestico'].includes(s.chi);
    if (ok) { voce('si', 'Le ferie si fermano', R.ferie.testo); e.lettere.push('ferie'); } else voce('info', 'Le ferie sospese valgono per i dipendenti', R.ferie.testo);
    usa('ferie');
    e.passi.push({ titolo: 'Avvisa il datore lo stesso giorno', testo: 'Prima lo fai, meno discussioni avrai sui giorni da recuperare. Scrivi l\'indirizzo dove sei.' }, { titolo: 'Concorda quando recuperare i giorni', testo: 'Non prolungare le ferie da solo: finita la malattia si torna al lavoro, salvo accordo con il datore.' });
    if (s.chi === 'pubblico' || s.chi === 'privato') voce('info', 'Le visite fiscali valgono anche in vacanza', 'Sei reperibile all\'indirizzo che hai indicato: scrivi sul certificato quello del posto in cui ti trovi.');
  }

  // 8. estero
  if (s.tema === 'estero') {
    const k = { ue: 'estero_ue', convenzione: 'estero_convenzione', altro: 'estero_altri' }[s.estero_dove];
    if (!k) voce('dato', 'In quale Paese sei?', 'Cambia se il certificato va tradotto e legalizzato.', 'estero_dove');
    else { voce(s.estero_dove === 'altro' ? 'forse' : 'si', s.estero_dove === 'altro' ? 'Il certificato va legalizzato e tradotto' : 'Il certificato non va legalizzato', R[k].testo); usa(k); if (dc) scad(scadenza(iso(dc), R[k].giorni, { slitta: true }), 'Ultimo giorno per mandare il certificato a INPS e datore', R[k].testo, k); if (s.estero_dove === 'altro' && dc) scad(aggiungiMesi(dc, 12), 'Ultimo giorno per regolarizzare il certificato', 'Traduzione e legalizzazione (o apostille) entro un anno.', 'estero_altri'); }
    voce('info', 'Se vuoi partire da malato', R.estero_partire.testo);
    usa('estero_partire');
    if (!assicurato(s)) voce('info', 'Per te decide il contratto', 'L\'INPS non paga la tua malattia: manda il certificato al datore e chiedi le sue regole per l\'estero.');
    e.passi.push({ titolo: 'Dal medico il primo giorno', testo: 'Chiedi un certificato con i tuoi dati, la diagnosi, l\'incapacità al lavoro, l\'inizio e la fine, l\'indirizzo dove stai, firma e timbro.' }, { titolo: 'Anticipa tutto per email o PEC', testo: 'Poi consegna o spedisci l\'originale alla sede INPS. Al datore solo l\'attestato, senza diagnosi.' }, { titolo: 'Le cure', testo: 'Nell\'Unione europea usa la tessera sanitaria europea (TEAM).' });
  }

  // 9. figlio malato
  if (s.tema === 'figlio') {
    const et = num(s.figlio_eta);
    usa('figlio');
    if (s.chi === 'domestico') { voce('no', 'Non c\'è un congedo di legge', R.figlio_domestico.testo); usa('figlio_domestico'); }
    else if (!['privato', 'pubblico'].includes(s.chi)) voce('no', 'Questo congedo è dei dipendenti', 'Collaboratori e autonomi non hanno il congedo per la malattia del figlio. Hanno però regole proprie per il congedo parentale.');
    else {
      if (et === null) voce('dato', 'Quanti anni ha tuo figlio?', R.figlio.testo, 'figlio_eta');
      else if (et < R.figlio.eta) voce('si', 'Puoi restare a casa per tutta la malattia', R.figlio.testo);
      else if (et < R.figlio.eta_max) voce('si', `${R.figlio.giorni} giorni lavorativi l'anno per ciascun genitore`, R.figlio.testo);
      else voce('no', 'Dopo i 14 anni il congedo non spetta', 'Puoi chiedere ferie o permessi del contratto. Per un figlio con disabilità ci sono i permessi della legge 104.');
      voce('info', 'È pagato?', s.chi === 'pubblico' ? `${R.figlio_pubblico.testo} Fuori da questi casi valgono i contributi per la pensione, non lo stipendio.` : R.figlio_paga.testo);
      usa(s.chi === 'pubblico' ? 'figlio_pubblico' : 'figlio_paga', 'ore_10');
      voce('info', 'Figlio con una malattia grave', 'Se è minorenne e ha un\'invalidità almeno al 74% per una malattia oncologica, invalidante o cronica, hai 10 ore di permesso l\'anno in più, per ogni figlio.');
      e.passi.push({ titolo: 'Chiedi il certificato al pediatra', testo: 'Digli i tuoi dati: servono per il congedo. Se non può mandarlo online, te lo dà su carta per il datore.' }, { titolo: 'Dividetevi i giorni', testo: 'L\'altro genitore può fare i suoi 10 giorni, ma non negli stessi giorni tuoi.' }, { titolo: 'Se tuo figlio è ricoverato durante le tue ferie', testo: 'Puoi chiedere di interromperle.' });
    }
    e.rimandi.push({ href: '../nascita/', testo: 'Nascita: congedo parentale, maternità e paternità' }, { href: '../disabilita/', testo: 'Disabilità, 104 e caregiver' });
  }

  // 10. l'INPS non paga
  if (s.tema === 'rifiuto') {
    if (!assicurato(s)) {
      voce('no', 'Per il tuo lavoro non paga l\'INPS', s.chi === 'autonomo' ? R.autonomi.testo : s.chi === 'pubblico' ? 'Ti paga l\'amministrazione: scrivi all\'ufficio del personale e chiedi il conto delle trattenute.' : s.chi === 'domestico' ? R.colf_paga.testo : R.esclusi.testo);
      usa(s.chi === 'autonomo' ? 'autonomi' : s.chi === 'pubblico' ? 'pubblico_10' : s.chi === 'domestico' ? 'colf_paga' : 'esclusi');
      e.rimandi.push({ href: '../lavoro/', testo: 'Lavoro: i tuoi diritti. Busta paga sbagliata o stipendio non pagato' });
    } else {
      usa('ricorso', 'decadenza', 'prescrizione');
      const dr = data(s.data_rifiuto), drc = data(s.data_ricorso);
      if (!dr) voce('dato', 'Quando hai ricevuto il no dell\'INPS?', R.ricorso.testo, 'data_rifiuto');
      else if (!drc) scad(scadenza(iso(dr), R.ricorso.giorni, { slitta: true, sabato: true }), 'Ultimo giorno per il ricorso all\'INPS', R.ricorso.testo, 'ricorso');
      if (drc) {
        const risp = aggiungiGiorni(drc, R.ricorso.giorni_risposta);
        scad(risp, 'Senza risposta da qui puoi andare dal giudice', R.ricorso.testo, 'ricorso', 'info');
        scad(aggiungiMesi(risp, 12), 'Ultimo giorno per il giudice del lavoro, senza risposta dell\'INPS', R.decadenza.testo, 'decadenza');
      }
      if (di) scad(aggiungiMesi(di, 12), 'Un anno dall\'inizio della malattia: attenzione alla prescrizione', `${R.prescrizione.testo} Muoviti prima di questa data.`, 'prescrizione');
      voce('info', 'Motivi da controllare', 'Certificato arrivato tardi o incompleto, indirizzo sbagliato, assenza alla visita, giorni oltre il massimo, categoria non assicurata. Chiedi all\'INPS quale di questi ha contato.');
      if (s.chi === 'separata') voce('info', 'I requisiti della Gestione separata', `${R.separata.testo} ${R.importi_anno.testo.split('. ')[1]}`);
      else voce('info', 'Se è il datore a non pagarti', 'Se il datore non anticipa l\'indennità, segnalalo all\'INPS: in alcuni casi la paga direttamente.');
      if (s.chi === 'separata') usa('separata', 'importi_anno'); else usa('diretto');
      e.lettere.push('ricorso');
      e.passi.push({ titolo: 'Leggi il motivo scritto', testo: 'Se non c\'è o non si capisce, chiedi copia della pratica.' }, { titolo: 'Raccogli le prove', testo: 'Certificati con il numero di protocollo, ricevute, attestazioni di visite con l\'ora, buste paga.' }, { titolo: 'Fai ricorso online o con un patronato', testo: 'Sul sito INPS, «Ricorsi amministrativi», con SPID, CIE o CNS. Il patronato è gratis.' });
      e.rimandi.push({ href: '../chiedo-gli-atti/', testo: 'Chiedo gli atti: la copia della pratica INPS' });
    }
  }

  // 11. rimandi comuni
  if (s.tema === 'adesso' && personale) {
    e.passi.push({ titolo: 'Controlla la busta paga', testo: 'Alla voce malattia devi trovare i giorni di carenza, l\'indennità INPS e l\'integrazione del datore. Se non tornano, chiedi spiegazioni per iscritto.' });
    if (['privato', 'pubblico', 'domestico'].includes(s.chi)) voce('info', 'Quanto dura il posto', `${s.chi === 'domestico' ? R.colf_posto.testo : s.chi === 'pubblico' ? R.pubblico_durata.testo : R.comporto.testo} Per il conto scegli «Sono a casa da molto».`);
    if (['privato', 'pubblico', 'domestico'].includes(s.chi)) usa(s.chi === 'domestico' ? 'colf_posto' : 'comporto');
    e.rimandi.push({ href: '../infortunio/', testo: 'Infortunio sul lavoro e malattia professionale: se ti sei fatto male lavorando paga l\'INAIL, con regole diverse' });
  }
  if (s.chi === 'domestico') e.rimandi.push({ href: '../colf-badanti/', testo: 'Colf, badanti e baby sitter: contratto, contributi e costi' });
  if (s.chi === 'separata' || s.chi === 'autonomo') e.rimandi.push({ href: '../partita-iva/', testo: 'Partita IVA: contributi e scadenze' });

  e.verdetto = verdetto(s, e, { o, pg, df, inv });
  return chiudi(e);
}

const DATI = {
  categoria: ['Che tipo di lavoro fai?', 'L\'indennità cambia tra operai, impiegati e dipendenti di bar e ristoranti. Per gli impiegati dell\'industria paga il datore.'],
  data_inizio: ['Da quando sei malato?', 'Da questa data partono i giorni e la stima.'],
  fine_prognosi: ['Fino a quando dura il certificato?', 'Con l\'ultimo giorno di prognosi conto i giorni pagati.'],
  paga_mensile: ['Quanto guadagni al mese?', 'Con lo stipendio lordo stimo l\'importo.'],
  giorni_lavorati: ['Quanti giorni hai lavorato negli ultimi 12 mesi?', 'Da qui dipende per quanti giorni sei pagato.'],
  mesi_contributi: ['Quanti mesi di contributi hai alla Gestione separata?', 'Contano gli ultimi 12 mesi prima della malattia. Li trovi nell\'estratto conto sul sito INPS.'],
  anzianita: ['Da quanto lavori per quella famiglia?', 'L\'anzianità decide i giorni pagati e quelli di posto conservato.'],
  accessorio_mese: ['Quanto prendi al mese di indennità e accessorio?', 'È la parte che perdi nei primi dieci giorni.'],
  comporto_limite: ['Quanti giorni di comporto dà il tuo contratto?', 'Lo trovi nel contratto collettivo alla voce «malattia» o «conservazione del posto». Se non lo trovi, chiedilo al datore con la lettera qui sotto o a un sindacato.'],
  comporto_fatti: ['Quanti giorni di malattia avevi già fatto?', 'Solo quelli nel periodo indicato dal contratto, prima di questa malattia. Senza questo numero il conto parte da zero.'],
};

function passiSubito(s) {
  if (s.tema === 'estero') return [];
  const d = datore(s);
  if (s.chi === 'domestico') return [
    { titolo: 'Avvisa la famiglia prima dell\'orario di lavoro', testo: 'Una telefonata e un messaggio scritto, così resta traccia.' },
    { titolo: 'Vai dal medico entro domani', testo: 'Il certificato va fatto entro il giorno dopo l\'inizio della malattia.' },
    { titolo: 'Consegna il certificato entro due giorni dal rilascio', testo: 'Se vivi in casa con la famiglia serve solo se te lo chiede.' },
  ];
  if (s.chi === 'autonomo') return [{ titolo: 'Avvisa i clienti con un impegno aperto', testo: 'Per iscritto, con una nuova data: eviti contestazioni per il ritardo.' }, { titolo: 'Tieni i certificati', testo: 'Servono per una polizza o un fondo di categoria, se ne hai uno.' }];
  return [
    { titolo: `Avvisa ${d} oggi`, testo: 'Prima dell\'inizio del turno o come dice il contratto. Dai anche l\'indirizzo dove sei, se è diverso dal solito.' },
    { titolo: 'Chiama il medico oggi stesso', testo: 'La malattia vale dal giorno del certificato, o dal giorno prima se il medico lo scrive. Sabato, domenica e festivi c\'è la guardia medica.' },
    { titolo: 'Segna il numero di protocollo (PUC)', testo: 'E controlla nome, date e indirizzo completo: via, numero, scala, interno.' },
    ...(s.esenzione && s.esenzione !== 'nessuna' ? [] : [{ titolo: 'Resta in casa dalle 10 alle 12 e dalle 17 alle 19', testo: 'Tutti i giorni, anche sabato, domenica e festivi, con il nome sul citofono.' }]),
  ];
}

function verdetto(s, e, { o, pg, df, inv }) {
  const st = e.stima, c = e.comporto;
  switch (s.tema) {
    case 'visita': {
      if (e.visita) return { tono: e.visita.tono, titolo: e.visita.titolo, testo: e.visita.testo };
      const r = e.reperibilita;
      return r.obbligo === 'no' ? { tono: 'si', titolo: s.chi === 'autonomo' ? 'Per te niente visite fiscali' : 'Non devi rispettare le fasce di reperibilità', testo: r.motivo } : { tono: 'info', titolo: 'In casa dalle 10 alle 12 e dalle 17 alle 19', testo: `Ogni giorno di malattia, anche sabato, domenica e festivi. ${r.motivo}` };
    }
    case 'comporto': {
      if (!c) return { tono: 'info', titolo: 'Non hai un comporto', testo: 'Il comporto protegge chi ha un posto da dipendente.' };
      if (!c.limite) return { tono: 'dato', titolo: 'Serve il limite del tuo contratto', testo: 'I giorni di posto conservato non li fissa la legge ma il contratto collettivo. Chiedi il conto al datore: la lettera è pronta.' };
      const conto = `${c.usati} giorni usati su ${c.limite.toLocaleString('it-IT')}${c.esclusi ? `, tolti i ${c.esclusi} che non contano` : ''}.`;
      if (c.stato === 'superato') return { tono: 'no', titolo: `Il comporto sembra superato di ${gg(-c.residui)}`, testo: `${conto} Il datore può licenziarti con il preavviso. Ricontrolla i giorni esclusi e chiedi subito il conto scritto, l'aspettativa o le ferie. Fatti aiutare da un sindacato.` };
      if (c.riparteAnno) return { tono: c.aFine < 0 && df?.getUTCFullYear() === o.getUTCFullYear() ? 'forse' : 'si', titolo: 'Entro fine anno non superi il limite', testo: `${conto} Con il conto per anno, dal 1° gennaio si riparte da zero: controlla nel contratto che valga anche per una malattia già in corso.` };
      if (c.correnti === 0 || (!c.inCorso && df)) return { tono: c.stato === 'ok' ? 'si' : 'forse', titolo: `Ti restano ${gg(c.residui)} di comporto`, testo: `${conto} Il conto è di oggi${c.finestra === 'mobile' ? ': con il passare dei mesi le assenze più vecchie escono dal periodo' : ''}.` };
      if (c.stato === 'allarme') return { tono: 'forse', titolo: `Posto conservato fino ${al(c.ultimo)}`, testo: `${conto} ${c.residui === 0 ? 'Oggi è l\'ultimo giorno' : `Restano ${gg(c.residui)}`}: chiedi adesso il conto scritto e l'aspettativa, prima che il comporto finisca.` };
      return { tono: 'si', titolo: `Posto conservato fino ${al(c.ultimo)}`, testo: `${conto} Restano ${gg(c.residui)} se resti malato senza interruzioni.${c.finestra === 'mobile' ? ' Le assenze più vecchie escono dal conto: il margine può crescere.' : ''}` };
    }
    case 'grave': {
      const dip = ['privato', 'pubblico', 'domestico'].includes(s.chi);
      if (dip && ['oncologica', 'cronica'].includes(s.malattia_tipo) && inv !== null && inv >= R.congedo_24.soglia) return { tono: 'si', titolo: 'Puoi chiedere un congedo fino a 24 mesi e 10 ore di permesso l\'anno', testo: 'Il congedo parte quando finiscono le altre assenze e non è pagato: prima usa malattia, comporto e aspettativa del contratto. Le 10 ore si chiedono al datore con la prescrizione del medico.' };
      if (dip && inv !== null) return { tono: 'forse', titolo: 'Con questa percentuale restano le tutele del contratto', testo: `Il congedo di 24 mesi e le 10 ore chiedono una malattia oncologica, invalidante o cronica e almeno il 74%. ${inv > R.congedo_cure.soglia ? 'Hai però 30 giorni l\'anno per cure, fuori dal comporto. ' : ''}Guarda cosa prevede il tuo contratto per terapie e malattie gravi.` };
      if (s.chi === 'separata') return { tono: 'info', titolo: 'Con le terapie l\'indennità raddoppia', testo: R.separata_grave.testo };
      if (s.chi === 'autonomo') return { tono: 'no', titolo: 'Per te l\'INPS non paga la malattia', testo: 'Puoi però chiedere l\'invalidità civile e, se la capacità di lavoro è molto ridotta, l\'assegno ordinario di invalidità: fatti aiutare da un patronato.' };
      if (s.chi === 'cessato') return { tono: 'info', titolo: 'Senza lavoro contano i 60 giorni', testo: R.disoccupati.testo };
      return { tono: 'dato', titolo: 'Conta la percentuale di invalidità', testo: 'Con almeno il 74% hai un congedo fino a 24 mesi e 10 ore di permesso l\'anno in più. Indica il tipo di malattia e la percentuale del verbale.' };
    }
    case 'ferie': return ['privato', 'pubblico', 'domestico'].includes(s.chi) ? { tono: 'si', titolo: 'I giorni di malattia non sono ferie', testo: 'Avvisa il datore e fatti fare il certificato: i giorni coperti ti restano da usare più avanti.' } : { tono: 'info', titolo: 'Le ferie pagate sono dei dipendenti', testo: 'Per la malattia valgono comunque certificato e avviso.' };
    case 'estero': return s.chi === 'autonomo' ? { tono: 'no', titolo: 'Per te l\'INPS non paga la malattia', testo: R.autonomi.testo } : { tono: s.estero_dove ? 'info' : 'dato', titolo: 'Certificato il primo giorno, due giorni per mandarlo', testo: s.estero_dove === 'altro' ? 'Serve il certificato originale, tradotto e legalizzato dal consolato o con l\'apostille. Anticipalo subito per email.' : 'Vai dal medico del posto, fatti certificare che non puoi lavorare e manda tutto all\'INPS e al datore.' };
    case 'figlio': {
      const et = num(s.figlio_eta);
      if (!['privato', 'pubblico'].includes(s.chi)) return { tono: 'no', titolo: 'Il congedo per il figlio malato non ti spetta', testo: s.chi === 'domestico' ? R.figlio_domestico.testo : 'La legge lo prevede solo per i lavoratori dipendenti.' };
      if (et === null) return { tono: 'dato', titolo: 'Quanti anni ha tuo figlio?', testo: R.figlio.testo };
      if (et < R.figlio.eta) return { tono: 'si', titolo: 'Puoi restare a casa finché è malato', testo: 'Fino ai 3 anni non c\'è un limite di giorni, un genitore alla volta.' };
      if (et < R.figlio.eta_max) return { tono: 'si', titolo: 'Hai 10 giorni lavorativi l\'anno per questo figlio', testo: 'Altri 10 li ha l\'altro genitore, non negli stessi giorni. Dal 2026 il congedo arriva a 14 anni.' };
      return { tono: 'no', titolo: 'Dopo i 14 anni il congedo non spetta', testo: 'Restano ferie, permessi del contratto e, con una disabilità, la legge 104.' };
    }
    case 'rifiuto': {
      if (!assicurato(s)) return { tono: 'no', titolo: 'Per il tuo lavoro non paga l\'INPS', testo: s.chi === 'autonomo' ? R.autonomi.testo : `La malattia te la deve pagare ${s.chi === 'pubblico' ? 'l\'amministrazione' : datore(s)}: scrivi lì.` };
      const r = e.scadenze.find((x) => x.regola === 'ricorso');
      if (!r) return { tono: 'dato', titolo: 'Hai 90 giorni per il ricorso', testo: 'Indica quando hai ricevuto il no: calcolo l\'ultimo giorno e preparo il ricorso.' };
      if (s.data_ricorso) return { tono: 'info', titolo: 'Ricorso presentato', testo: `L'INPS ha 90 giorni per decidere, fino ${al(r.data)}. Poi puoi andare dal giudice del lavoro, entro un anno.` };
      return r.scaduta ? { tono: 'forse', titolo: `I 90 giorni per il ricorso sono finiti ${il(r.data)}`, testo: 'Fatti seguire subito da un patronato o da un avvocato: per la malattia i termini per il giudice sono brevi.' } : { tono: 'si', titolo: `Puoi fare ricorso entro ${il(r.data)}`, testo: 'Online sul sito INPS o con un patronato, gratis. Spiega perché il motivo del rifiuto non regge e allega le prove.' };
    }
    default: {
      if (s.certificato_tipo === 'nessuno') return { tono: 'no', titolo: 'Fatti fare il certificato oggi', testo: 'Senza certificato i giorni di assenza non sono coperti. La malattia vale dal giorno del certificato, o al massimo dal giorno prima.' };
      if (s.chi === 'autonomo') return { tono: 'no', titolo: 'Per te l\'INPS non paga la malattia', testo: R.autonomi.testo };
      if (s.chi === 'cessato' && !st) return { tono: 'no', titolo: 'L\'INPS non paga questa malattia', testo: s.contratto === 'termine' ? 'Dopo la fine di un contratto a termine la malattia non è più coperta.' : 'La malattia è cominciata più di 60 giorni dopo la fine del lavoro.' };
      if (st?.importo > 0) return { tono: 'si', titolo: `Stima: circa ${fmtEur(st.importo)} lordi per questa malattia`, testo: `${s.chi === 'domestico' ? 'Li paga la famiglia.' : s.chi === 'separata' ? 'Li paga l\'INPS direttamente.' : pos(s.integrazione) ? 'INPS e integrazione del datore insieme, in busta paga.' : 'È la parte dell\'INPS, di solito in busta paga; il datore può aggiungere un\'integrazione.'} Stima sulle cifre che hai indicato, dal ${s.chi === 'separata' || s.chi === 'domestico' ? 'primo' : 'quarto'} giorno.` };
      if (st && st.importo === 0) return { tono: 'no', titolo: s.chi === 'separata' ? 'L\'indennità non spetta o è zero' : 'Per questi giorni l\'INPS non paga', testo: st.note[0] || 'I primi tre giorni li paga il datore, se lo prevede il contratto.' };
      if (s.chi === 'pubblico') return { tono: 'info', titolo: st?.importo < 0 ? `Perdi circa ${fmtEur(-st.importo)} nei primi dieci giorni` : 'Stipendio base intero, accessorio tolto per dieci giorni', testo: R.pubblico_10.testo };
      if (s.categoria === 'industria') return { tono: 'info', titolo: 'Ti paga il datore, non l\'INPS', testo: 'La misura è nel contratto collettivo, alla voce malattia. La legge fissa solo un minimo per gli impiegati.' };
      return { tono: 'info', titolo: 'Avvisa, certificato, reperibile', testo: pg ? 'Per la stima servono ancora le risposte segnate qui sotto.' : 'Indica da quando sei malato e fino a quando: calcolo quanto ti spetta.' };
    }
  }
}

function chiudi(e) {
  e.fonti = unici(e.fonti);
  e.lettere = [...new Set(e.lettere)];
  e.rimandi = [...new Map(e.rimandi.map((r) => [r.href, r])).values()];
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaMalattia in testo semplice, per il server MCP e l'assistente. */
export function testo(e) {
  if (!e) return '';
  const r = [`${e.verdetto.titolo}.`, e.verdetto.testo];
  if (e.subito.length) { r.push('Subito:'); e.subito.forEach((p, i) => r.push(`${i + 1}. ${p.titolo}. ${p.testo}`)); }
  if (e.reperibilita) r.push(e.reperibilita.obbligo === 'no' ? `Reperibilità: non dovuta. ${e.reperibilita.motivo}` : `Reperibilità: tutti i giorni dalle 10 alle 12 e dalle 17 alle 19. ${e.reperibilita.motivo}`);
  if (e.stima && (e.stima.righe.length || e.stima.note.length)) {
    r.push(`${e.stima.titolo}:`);
    for (const [a, b, c] of e.stima.righe) r.push(`- ${a}: ${b}${c ? ` (${c})` : ''}`);
    if (e.stima.totale) r.push(`- ${e.stima.totale[0]}: ${e.stima.totale[1]}`);
    for (const n of e.stima.note) r.push(`  ${n}`);
  }
  if (e.comporto?.limite) r.push(`Comporto: ${e.comporto.usati} giorni usati su ${e.comporto.limite} (${e.comporto.come}); ne restano ${Math.max(0, e.comporto.residui)}.`);
  for (const x of e.voci) r.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (e.scadenze.length) { r.push('Date:'); for (const s of e.scadenze) r.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`); }
  if (e.passi.length) { r.push('Passi:'); e.passi.forEach((p, i) => r.push(`${i + 1}. ${p.titolo}. ${p.testo}`)); }
  if (e.lettere.length) r.push(`Lettere pronte nello strumento: ${e.lettere.join(', ')}.`);
  if (e.fonti.length) { r.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`); for (const f of e.fonti) r.push(`- ${f.titolo}: ${f.url}`); }
  r.push('Informazioni sulle regole, non un parere legale o medico. Decidono l\'INPS e il datore di lavoro; un patronato ti assiste gratis.');
  return r.join('\n');
}
