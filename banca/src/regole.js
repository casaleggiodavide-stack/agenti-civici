// Regole di «Problemi con la banca». Funzioni pure, senza DOM: le usano la pagina,
// i test e il server MCP. Ogni soglia, termine e testo viene da banca/dati/fonti.json
// (norme lette il 5/12/2026 su Normattiva, Banca d'Italia, ABF, Consap e Garante privacy;
// vedi scripts/banca-dati.py e l'elenco dei siti e dei robots.txt in fonti.json).
//
//   valutaBanca(situazione, { oggi })   una delle sette situazioni: verdetto, controlli,
//                                       scadenze, calcoli, passi, lettera, fonti
//   testo(esito)                        l'esito in testo semplice
//   giorniLavorativiDopo(data, n)       n giorni lavorativi dopo una data (sabato, domenica e festivi esclusi)
//   penaleTrasferimento(p)              la penale per il trasferimento del conto in ritardo

import FONTI from './dati/fonti.js';
import { data, iso, festivo, aggiungiGiorni, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const CASI = [
  ['reclamo', 'Voglio fare reclamo alla banca o ricorrere all\'Arbitro Bancario Finanziario'],
  ['conto_base', 'Voglio un conto di base, anche gratuito'],
  ['trasferimento', 'Voglio cambiare banca e portare il conto'],
  ['mutuo', 'Il mio mutuo: surroga, estinzione anticipata, sospensione delle rate'],
  ['modifiche', 'La banca ha cambiato le condizioni del contratto'],
  ['addebiti', 'Addebiti che non ho fatto o una possibile truffa'],
  ['segnalazione', 'Sono segnalato in Centrale dei rischi o in un archivio come CRIF'],
];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const fmtNum = (n, c = 2) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: c, useGrouping: 'always' }).format(n);
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana, come comune/interfaccia.js: 1.200 €, 121,10 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
const cent = (n) => Math.round(n * 100) / 100;

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n >= 0 ? n : null; };
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';

/** Aggiunge mesi «secondo il calendario comune»: 31 agosto + 6 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

/** Giorno lavorativo: non sabato, non domenica, non festivo nazionale (le feste patronali non sono contate). */
export const lavorativo = (d) => d.getUTCDay() !== 6 && !festivo(d);

/** La data che cade n giorni lavorativi dopo `inizio` (il giorno di inizio non si conta). */
export function giorniLavorativiDopo(inizio, n) {
  let d = data(inizio);
  if (!d) return null;
  let contati = 0;
  while (contati < n) {
    d = aggiungiGiorni(d, 1);
    if (lavorativo(d)) contati += 1;
  }
  return d;
}

/** Il tasso soglia più alto valido in una data, dalla tabella letta (null se il trimestre non c'è). */
export function tassoSoglia(giorno) {
  const g = iso(data(giorno));
  return FONTI.tassi_soglia.find((t) => t.dal <= g && g <= t.al) || null;
}

/**
 * Penale per il trasferimento del conto fuori tempo (TUB art. 126-septiesdecies, comma 2):
 * 40 euro più, per ogni giorno di ritardo, saldo × tasso soglia più alto / 365.
 * @param {{ termine: string, fine: string, saldo?: number }} p  termine = ultimo giorno utile; fine = giorno del completamento (o oggi)
 * @returns {{ giorni, fissa, giornaliera, totale, giorniSenzaTasso, righe }}
 */
export function penaleTrasferimento({ termine, fine, saldo }) {
  const t = data(termine), f = data(fine);
  const giorni = t && f ? Math.max(0, giorniTra(t, f)) : 0;
  const fissa = R.trasferimento_penale.euro;
  const S = pos(saldo);
  let giornaliera = 0, senza = 0;
  const perTasso = new Map();
  for (let i = 1; i <= giorni; i += 1) {
    const g = aggiungiGiorni(t, i);
    const ts = tassoSoglia(g);
    if (!ts) { senza += 1; continue; }
    perTasso.set(ts.massimo, (perTasso.get(ts.massimo) || 0) + 1);
    if (S !== null) giornaliera += S * ts.massimo / 100 / 365;
  }
  const righe = [`penale fissa: ${fmtEur(fissa)}`];
  if (giorni && S !== null) for (const [tasso, n] of perTasso) righe.push(`${n} giorni × ${fmtEur(S)} × ${fmtNum(tasso, 4)}% / 365 = ${fmtEur(cent(S * tasso / 100 / 365 * n))}`);
  if (senza) righe.push(`${senza} giorni fuori dai trimestri dei tassi soglia letti: la parte giornaliera per questi giorni va calcolata con il decreto del periodo`);
  giornaliera = cent(giornaliera);
  righe.push(`totale${senza || S === null ? ' parziale' : ''}: ${fmtEur(cent(fissa + giornaliera))}`);
  return { giorni, fissa, giornaliera, totale: cent(fissa + giornaliera), giorniSenzaTasso: senza, righe };
}

function nuovoEsito(caso) {
  return { caso, verdetto: null, voci: [], scadenze: [], passi: [], fonti: [], documento: null, calcolo: null, rimandi: [] };
}

function strumenti(e, oggi) {
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push(dato ? { esito, titolo, spiegazione, dato } : { esito, titolo, spiegazione });
  const scad = (d, titolo, testo) => d && e.scadenze.push({ data: iso(d), titolo, testo, scaduta: d < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, d)) });
  const usa = (...ids) => e.fonti.push(...ids.map(fonte));
  return { voce, scad, usa };
}

// ---------- 1. Reclamo e Arbitro Bancario Finanziario ----------

function reclamo(s, e, oggi) {
  const { voce, scad, usa } = strumenti(e, oggi);
  usa('reclamo_60', 'abf_reclamo', 'abf_valore', 'abf_sei_anni', 'abf_contributo', 'abf_tempi', 'tub_128bis');
  if (s.servizio === 'investimenti') {
    usa('abf_investimenti');
    e.verdetto = { tono: 'forse', titolo: 'Per gli investimenti non c\'è l\'ABF: c\'è l\'Arbitro della CONSOB', testo: `${R.abf_investimenti.testo} Il primo passo resta il reclamo scritto alla banca.` };
    e.documento = { tipo: 'reclamo' };
    e.passi.push({ titolo: 'Reclamo alla banca', testo: 'Per PEC o raccomandata all\'ufficio reclami.' }, { titolo: 'Arbitro per le Controversie Finanziarie', testo: 'Il ricorso si fa sul sito dell\'ACF, istituito presso la CONSOB.', link: 'https://www.acf.consob.it/' });
    return;
  }
  const pagamenti = s.servizio === 'pagamenti';
  if (pagamenti) usa('reclamo_pagamenti');
  const dr = data(s.data_reclamo);
  const ostacoli = [];

  const importo = pos(s.importo_richiesto);
  if (importo !== null && importo > R.abf_valore.euro) ostacoli.push(['Chiedi più di 200.000 euro', R.abf_valore.testo]);
  else if (importo !== null) voce('si', `Chiedi ${fmtEur(importo)}: entro il limite`, `L'ABF decide le richieste di denaro fino a ${fmtEur(R.abf_valore.euro)}.`);

  if (vero(s.giudice)) ostacoli.push(['La questione è già davanti a un giudice o a un conciliatore', R.abf_giudice.testo]);

  const df = data(s.data_fatti);
  if (df) {
    const anno = (dr && dr > oggi ? dr : oggi).getUTCFullYear();
    const limite = anno - R.abf_sei_anni.anni;
    if (df.getUTCFullYear() < limite) ostacoli.push(['I fatti sono troppo vecchi per l\'ABF', `${R.abf_sei_anni.testo} Con un ricorso nel ${anno} restano fuori i fatti anteriori al ${limite}. Resta il giudice, se non è passata la prescrizione.`]);
    else if (df.getUTCFullYear() === limite) voce('forse', 'I fatti sono vicini al limite dei sei anni', `${R.abf_sei_anni.testo} Con un ricorso nel ${anno} il sesto anno precedente è il ${limite}: se puoi, presenta il ricorso subito.`);
    else voce('si', 'I fatti rientrano nei sei anni', R.abf_sei_anni.testo);
  } else voce('dato', 'Quando sono successi i fatti?', 'L\'ABF non esamina operazioni o comportamenti anteriori al sesto anno precedente al ricorso.', 'data_fatti');

  for (const [t, sp] of ostacoli) voce('no', t, sp);

  if (!dr) {
    e.verdetto = ostacoli.length
      ? { tono: 'forse', titolo: 'Fai comunque reclamo, ma l\'ABF non potrà decidere', testo: `${ostacoli.map((o) => o[0]).join('; ')}. Il reclamo è gratuito e la banca deve rispondere.` }
      : { tono: 'si', titolo: 'Il primo passo è il reclamo scritto alla banca', testo: `${pagamenti ? R.reclamo_pagamenti.testo : R.reclamo_60.testo} Senza reclamo non si può andare all'Arbitro Bancario Finanziario.` };
    e.documento = { tipo: 'reclamo' };
    e.passi.push(
      { titolo: 'Manda il reclamo all\'ufficio reclami', testo: 'Per PEC o raccomandata, oppure con il modulo sul sito della banca: conserva la ricevuta, da lì partono i termini.' },
      { titolo: 'Aspetta la risposta', testo: pagamenti ? 'Fino a 15 giornate lavorative (35 se la banca ti manda una risposta provvisoria motivata).' : 'Fino a 60 giorni.' },
      { titolo: 'Se non basta, ricorso all\'ABF', testo: `${R.abf_reclamo.testo} ${R.abf_contributo.testo}`, link: R.abf_portale.norma.url },
    );
    return;
  }

  const fineRisposta = pagamenti
    ? giorniLavorativiDopo(dr, s.risposta === 'interlocutoria' ? R.reclamo_pagamenti.giorni_lavorativi_max : R.reclamo_pagamenti.giorni_lavorativi)
    : aggiungiGiorni(dr, R.reclamo_60.giorni);
  const fineAbf = aggiungiMesi(dr, R.abf_reclamo.mesi);
  if (s.risposta !== 'soddisfacente') {
    scad(fineRisposta, 'La banca deve averti risposto', pagamenti ? (s.risposta === 'interlocutoria' ? 'Risposta definitiva entro 35 giornate lavorative dal reclamo (sabati, domeniche e festivi nazionali esclusi).' : 'Servizi di pagamento: 15 giornate lavorative dal reclamo (sabati, domeniche e festivi nazionali esclusi).') : '60 giorni dal reclamo.');
    scad(fineAbf, 'Ultimo giorno per il ricorso all\'ABF', 'Dopo 12 mesi dal reclamo il ricorso non si può più presentare: serve un nuovo reclamo.');
  }

  if (s.risposta === 'soddisfacente') {
    e.verdetto = { tono: 'no', titolo: 'La banca ti ha dato ragione: l\'ABF non serve', testo: 'Controlla che faccia quello che ha promesso, nei tempi indicati nella risposta. Se non lo fa, puoi mandare un nuovo reclamo.' };
    return;
  }
  if (oggi > fineAbf) {
    voce('no', 'Sono passati più di 12 mesi dal reclamo', R.abf_reclamo.testo);
    e.verdetto = { tono: 'forse', titolo: 'Per l\'ABF serve un nuovo reclamo', testo: `Il ricorso all'ABF va presentato entro 12 mesi dal reclamo e il tuo è del ${lungo(dr)}. Puoi mandare un nuovo reclamo sulla stessa questione e ripartire da lì.` };
    e.documento = { tipo: 'reclamo', nuovo: true };
    return;
  }
  const puoi = s.risposta === 'insoddisfacente' || oggi > fineRisposta;
  if (!puoi) {
    voce('forse', 'La banca ha ancora tempo per rispondere', `Fino al ${lungo(fineRisposta)}. Prima di quella data puoi ricorrere all'ABF solo se ti ha già risposto in modo che non ti soddisfa.`);
    e.verdetto = { tono: 'forse', titolo: `Aspetta la risposta fino al ${lungo(fineRisposta)}`, testo: 'Poi, se non arriva o non ti soddisfa, puoi ricorrere all\'Arbitro Bancario Finanziario.' };
  } else if (ostacoli.length) {
    e.verdetto = { tono: 'no', titolo: 'L\'ABF non può decidere questo ricorso', testo: `${ostacoli.map((o) => o[0]).join('; ')}. Restano l'esposto alla Banca d'Italia e il giudice.` };
  } else {
    voce('si', s.risposta === 'insoddisfacente' ? 'La risposta non ti soddisfa' : 'La banca non ha risposto in tempo', `Puoi ricorrere fino al ${lungo(fineAbf)}.`);
    e.verdetto = { tono: 'si', titolo: 'Puoi ricorrere all\'Arbitro Bancario Finanziario', testo: `${R.abf_contributo.testo} Il ricorso deve riguardare la stessa questione del reclamo. Hai tempo fino al ${lungo(fineAbf)}.` };
  }
  if (!s.risposta) voce('dato', 'La banca ha risposto?', 'Dalla risposta dipende quando puoi ricorrere all\'ABF.', 'risposta');
  usa('abf_portale', 'esposto');
  e.passi.push(
    { titolo: 'Prepara i documenti', testo: 'Il reclamo con la ricevuta, la risposta della banca se c\'è, il contratto, gli estratti conto e ogni prova.' },
    { titolo: 'Versa il contributo di 20 euro', testo: 'Causale «Ricorso ABF» e codice fiscale di chi ricorre: la ricevuta va allegata al ricorso.', link: R.abf_portale.norma.url },
    { titolo: 'Presenta il ricorso sul Portale ABF', testo: `Senza avvocato. ${R.abf_tempi.testo}`, link: R.abf_portale.norma.url },
    { titolo: 'In parallelo, l\'esposto', testo: R.esposto.testo, link: 'https://www.bancaditalia.it/servizi-cittadino/servizi/esposti/index.html' },
  );
}

// ---------- 2. Conto di base ----------

function contoBase(s, e, oggi) {
  const { voce, scad, usa } = strumenti(e, oggi);
  usa('conto_base_diritto', 'conto_base_rifiuto', 'conto_base_caratteristiche', 'conto_base_recesso_banca');
  if (falso(s.soggiorno_ue)) {
    voce('no', 'Serve il diritto di soggiornare nell\'Unione europea', R.conto_base_diritto.testo);
    e.verdetto = { tono: 'no', titolo: 'Il conto di base è per chi soggiorna legalmente nell\'Unione', testo: 'Compresi i richiedenti asilo e i senza fissa dimora. Se il permesso è in rinnovo, porta la ricevuta della domanda.' };
    return;
  }
  if (s.soggiorno_ue === undefined) voce('dato', 'Soggiorni legalmente in Italia o nell\'Unione?', 'È l\'unico requisito per il diritto al conto di base.', 'soggiorno_ue');
  else voce('si', 'Hai diritto al conto di base', R.conto_base_diritto.testo);

  let tono = 'si';
  if (vero(s.altro_conto) && !vero(s.chiudo_vecchio)) {
    voce('forse', 'Hai già un conto in Italia', 'La banca può rifiutare il conto di base a chi ha già un conto con carta e bonifici, salvo che lo trasferisca o che la sua banca gli abbia comunicato che lo chiude. Puoi trasferire il vecchio conto sul conto di base.');
    tono = 'forse';
  }

  const isee = pos(s.isee), pens = pos(s.pensione_lorda);
  let gratuito = null;
  if (isee !== null && isee < R.conto_base_isee.euro) {
    gratuito = 'isee';
    usa('conto_base_isee', 'conto_base_isee_maggio', 'bollo_2027');
    voce('si', `ISEE di ${fmtEur(isee)}: conto gratuito e senza bollo`, R.conto_base_isee.testo);
    voce('forse', 'Dal 2027 cambia il testo sul bollo', R.bollo_2027.testo);
  } else {
    if (isee !== null) voce('no', `ISEE di ${fmtEur(isee)}: sopra la soglia`, `La gratuità per ISEE vale sotto ${fmtEur(R.conto_base_isee.euro)}.`);
    if (vero(s.pensionato)) {
      usa('conto_base_pensionati', 'conto_base_bollo_pensionati');
      if (pens === null) voce('dato', 'Quanto è la tua pensione lorda annua?', `Il conto è gratuito per pensioni fino a ${fmtEur(R.conto_base_pensionati.euro)} lordi l'anno.`, 'pensione_lorda');
      else if (pens <= R.conto_base_pensionati.euro) {
        gratuito = 'pensione';
        voce('si', `Pensione lorda di ${fmtEur(pens)}: conto gratuito`, `${R.conto_base_pensionati.testo} ${R.conto_base_bollo_pensionati.testo}`);
      } else voce('no', `Pensione lorda di ${fmtEur(pens)}: sopra la soglia`, `La gratuità per i pensionati vale fino a ${fmtEur(R.conto_base_pensionati.euro)} lordi l'anno.`);
    } else if (isee === null) voce('dato', 'Hai un ISEE?', `Con un ISEE inferiore a ${fmtEur(R.conto_base_isee.euro)} il conto è gratuito e senza bollo. Se sei pensionato, c'è anche la soglia della pensione.`, 'isee');
  }

  const dr = data(s.data_richiesta_conto);
  if (dr) {
    const fine = giorniLavorativiDopo(dr, R.conto_base_rifiuto.giorni_lavorativi);
    if (s.esito_richiesta !== 'aperto') scad(fine, 'Termine per un eventuale rifiuto', 'Entro 10 giorni lavorativi dalla richiesta la banca deve dirti per iscritto se rifiuta e perché.');
    if (s.esito_richiesta === 'rifiutato_senza_motivi' || (s.esito_richiesta === 'nessuna_risposta' && oggi > fine)) {
      voce('no', s.esito_richiesta === 'nessuna_risposta' ? 'Nessuna risposta nei 10 giorni lavorativi' : 'Rifiuto senza motivi scritti', R.conto_base_rifiuto.testo);
      usa('reclamo_60', 'abf_reclamo', 'esposto');
      e.verdetto = { tono: 'si', titolo: 'Contesta il rifiuto con un reclamo', testo: 'La banca può dire di no solo nei casi previsti, per iscritto e con i motivi. Manda il reclamo qui sotto; poi puoi fare esposto alla Banca d\'Italia e ricorso all\'Arbitro Bancario Finanziario.' };
      e.documento = { tipo: 'reclamo_conto_base', gratuito };
    } else if (s.esito_richiesta === 'rifiutato') {
      voce('forse', 'Rifiuto motivato', 'Controlla che il motivo sia uno di quelli ammessi: requisiti mancanti, un altro conto già aperto in Italia, controlli antiriciclaggio. Se non lo è, fai reclamo.');
      usa('reclamo_60', 'abf_reclamo');
      e.documento = { tipo: 'reclamo_conto_base', gratuito };
    }
  }
  if (gratuito) {
    const maggio = new Date(Date.UTC(oggi.getUTCFullYear(), 4, 31, 12));
    scad(oggi > maggio ? new Date(Date.UTC(oggi.getUTCFullYear() + 1, 4, 31, 12)) : maggio, gratuito === 'isee' ? 'Comunica l\'ISEE alla banca' : 'Comunica l\'importo della pensione alla banca', 'Ogni anno entro il 31 maggio, per non perdere la gratuità.');
  }
  if (!e.verdetto) {
    e.verdetto = gratuito
      ? { tono, titolo: gratuito === 'isee' ? 'Puoi chiedere il conto di base gratuito, senza bollo' : 'Puoi chiedere il conto di base gratuito per pensionati', testo: `${tono === 'forse' ? 'Prima sistema il vecchio conto (trasferiscilo o chiudilo). ' : ''}Chiedilo a qualsiasi banca o a Poste con la richiesta qui sotto: ${gratuito === 'isee' ? 'autocertifichi l\'ISEE e' : 'dichiari l\'importo della pensione e'} dichiari di non avere un altro conto di base.` }
      : e.voci.some((v) => v.esito === 'dato')
        ? { tono: 'dato', titolo: 'Il conto di base ti spetta: vediamo se è gratuito', testo: 'Rispondi alle domande su ISEE o pensione.' }
        : { tono: tono === 'forse' ? 'forse' : 'si', titolo: 'Puoi chiedere il conto di base, con un canone', testo: 'Non rientri nelle soglie di gratuità, ma la banca deve aprirlo a un canone annuo ragionevole, che comprende le operazioni essenziali.' };
  }
  if (!e.documento) e.documento = { tipo: 'conto_base', gratuito };
  e.passi.push(
    { titolo: 'Chiedi il conto di base', testo: 'In filiale, a Poste o online: usa la richiesta qui sotto e porta un documento d\'identità e il codice fiscale.' },
    { titolo: 'Se rifiutano', testo: R.conto_base_rifiuto.testo },
    { titolo: 'Ogni anno', testo: gratuito === 'pensione' ? 'Entro il 31 maggio comunica l\'importo della pensione.' : 'Entro il 31 maggio comunica l\'ISEE in corso di validità, se hai il conto gratuito.' },
  );
}

// ---------- 3. Trasferimento del conto ----------

function trasferimento(s, e, oggi) {
  const { voce, scad, usa } = strumenti(e, oggi);
  usa('trasferimento_12', 'trasferimento_gratis', 'trasferimento_reindirizzo', 'trasferimento_penale', 'chiusura_conto');
  voce('si', 'Il trasferimento è gratis', R.trasferimento_gratis.testo);
  if (vero(s.spese_trasferimento)) voce('no', 'Ti hanno addebitato spese per il trasferimento', 'Non sono dovute: chiedine il rimborso nella lettera.');
  const da = data(s.data_autorizzazione);
  if (!da) {
    e.verdetto = { tono: 'si', titolo: 'Cambiare banca è un tuo diritto, gratis e in 12 giorni lavorativi', testo: `${R.trasferimento_12.testo} Fa tutto la nuova banca: firmi da lei l'autorizzazione al trasferimento e, se vuoi, chiedi la chiusura del vecchio conto.` };
    voce('dato', 'Quando la nuova banca ha ricevuto l\'autorizzazione?', 'Da quella data partono i 12 giorni lavorativi.', 'data_autorizzazione');
    e.passi.push(
      { titolo: 'Apri il nuovo conto e firma l\'autorizzazione', testo: 'Indica quali ordini permanenti, addebiti e accrediti spostare, la data da cui farli partire e se vuoi chiudere il vecchio conto.' },
      { titolo: 'Non chiudere tu il vecchio conto prima', testo: 'Lascia che la procedura sposti saldo e servizi: la vecchia banca deve garantirti i pagamenti fino al giorno prima della data indicata.' },
      { titolo: 'Avvisa chi ti paga', testo: 'Datore di lavoro o INPS: per 12 mesi i bonifici sul vecchio conto vengono comunque girati sul nuovo.' },
    );
    return;
  }
  const termine = giorniLavorativiDopo(da, R.trasferimento_12.giorni_lavorativi);
  scad(termine, 'Il trasferimento deve essere concluso', '12 giorni lavorativi dall\'autorizzazione completa ricevuta dalla nuova banca (sabati, domeniche e festivi nazionali esclusi).');
  const fatto = vero(s.completato);
  const dc = fatto ? data(s.data_completamento) : null;
  const fine = fatto ? dc : oggi;
  if (fatto && !dc) voce('dato', 'Quando si è concluso il trasferimento?', 'Serve per contare i giorni di ritardo.', 'data_completamento');
  if (fine && fine > termine) {
    const p = penaleTrasferimento({ termine: iso(termine), fine: iso(fine), saldo: s.saldo });
    e.calcolo = { ...p, righe: [`ultimo giorno utile: ${lungo(termine)}; ${fatto ? 'concluso' : 'oggi'} ${lungo(fine)}: ${p.giorni} giorni di ritardo`, ...p.righe] };
    voce('si', `${p.giorni} giorni di ritardo`, R.trasferimento_penale.testo);
    if (pos(s.saldo) === null) voce('dato', 'Quanto c\'era sul vecchio conto quando hai chiesto il trasferimento?', 'Serve per la parte giornaliera della penale; intanto ti spettano i 40 euro fissi.', 'saldo');
    if (p.giorniSenzaTasso) voce('forse', 'Una parte del calcolo manca', `Per ${p.giorni} giorni di ritardo, ${p.giorniSenzaTasso} cadono fuori dai trimestri dei tassi soglia letti: la parte giornaliera di quei giorni va calcolata con il decreto del periodo.`);
    if (s.banca_ritardo === 'non_so' || !s.banca_ritardo) voce('forse', 'Quale banca è in ritardo?', 'La penale la paga la banca inadempiente. Scrivi a quella nuova, che gestisce la procedura, e mettila in copia alla vecchia.');
    usa('reclamo_60', 'abf_reclamo');
    e.verdetto = { tono: 'si', titolo: `Ti spetta una penale di almeno ${fmtEur(p.totale)}`, testo: 'Senza bisogno di metterla in mora: la banca inadempiente deve pagarla subito. Chiedila con la lettera qui sotto; se non paga, reclamo e poi Arbitro Bancario Finanziario.' };
    e.documento = { tipo: 'penale_trasferimento', termine: iso(termine), penale: p, spese: vero(s.spese_trasferimento) };
  } else if (fatto && dc) {
    voce('si', 'Trasferimento nei tempi', `Concluso il ${lungo(dc)}, entro il ${lungo(termine)}.`);
    e.verdetto = vero(s.spese_trasferimento)
      ? { tono: 'si', titolo: 'Nei tempi, ma le spese non erano dovute', testo: 'Chiedi il rimborso delle spese di trasferimento con la lettera qui sotto.' }
      : { tono: 'no', titolo: 'Il trasferimento è avvenuto nei tempi', testo: 'Nessuna penale. Ricorda che per 12 mesi i bonifici sul vecchio conto vengono girati sul nuovo.' };
    if (vero(s.spese_trasferimento)) e.documento = { tipo: 'spese_trasferimento' };
  } else {
    e.verdetto = { tono: 'forse', titolo: `Il trasferimento deve concludersi entro il ${lungo(termine)}`, testo: 'Se la data passa, ti spetta una penale di 40 euro più una parte per ogni giorno di ritardo.' };
  }
  e.passi.push(
    { titolo: 'Controlla gli addebiti e gli accrediti', testo: 'Nei primi giorni sul nuovo conto verifica che stipendio, utenze e rate siano passati.' },
    { titolo: 'Se c\'è un ritardo', testo: 'Chiedi la penale per iscritto; poi reclamo all\'ufficio reclami e, se serve, Arbitro Bancario Finanziario.' },
  );
}

// ---------- 4. Mutuo ----------

function mesiOFrazione(da, a) {
  let m = 0;
  while (aggiungiMesi(da, m) < a) m += 1;
  return m;
}

function surroga(s, e, oggi) {
  const { voce, scad, usa } = strumenti(e, oggi);
  usa('surroga', 'surroga_termine');
  if (s.persona === 'altro') {
    voce('no', 'Le regole sulla surroga gratuita sono per persone fisiche e microimprese', R.surroga.testo);
    e.verdetto = { tono: 'no', titolo: 'Per le altre imprese queste regole non valgono', testo: 'La surroga resta possibile (art. 1202 del codice civile) ma alle condizioni del contratto.' };
    return;
  }
  voce('si', 'Niente penali né spese', R.surroga.testo);
  if (vero(s.costi_surroga)) voce('no', 'Ti chiedono penali o spese per la surroga', 'Non sono dovute: i patti che rendono costosa la surroga sono nulli. Contestali per iscritto.');
  const dr = data(s.data_richiesta_surroga);
  if (!dr) {
    e.verdetto = { tono: 'si', titolo: 'Puoi portare il mutuo in un\'altra banca, gratis', testo: `${R.surroga.testo} ${R.surroga_termine.testo}` };
    voce('dato', 'Quando hai chiesto alla nuova banca di avviare la surroga?', 'Da quella data partono i 30 giorni lavorativi.', 'data_richiesta_surroga');
    e.passi.push({ titolo: 'Chiedi le offerte', testo: 'Alla nuova banca chiedi il prospetto con tasso e durata: puoi anche proporlo alla tua banca, che può rinegoziare senza spese.' }, { titolo: 'Avvia la surroga dalla nuova banca', testo: 'È lei a chiedere alla vecchia il debito residuo: conserva la data della richiesta.' });
    if (vero(s.costi_surroga)) e.documento = { tipo: 'surroga', ritardo: null };
    return;
  }
  const termine = giorniLavorativiDopo(dr, R.surroga_termine.giorni_lavorativi);
  scad(termine, 'La surroga deve essere conclusa', '30 giorni lavorativi dalla richiesta (sabati, domeniche e festivi nazionali esclusi).');
  const fatta = vero(s.surroga_fatta);
  const ds = fatta ? data(s.data_surroga) : null;
  const fine = fatta ? ds : oggi;
  if (fatta && !ds) voce('dato', 'Quando è stata firmata la surroga?', 'Serve per contare i mesi di ritardo.', 'data_surroga');
  if (fine && fine > termine) {
    const mesi = mesiOFrazione(termine, fine);
    const valore = pos(s.valore_finanziamento);
    const importo = valore !== null ? cent(valore * R.surroga_termine.percento_mese / 100 * mesi) : null;
    e.calcolo = { mesi, importo, righe: [`ultimo giorno utile: ${lungo(termine)}; ${fatta ? 'surroga firmata' : 'oggi'} ${lungo(fine)}`, `${mesi} ${mesi === 1 ? 'mese' : 'mesi'} o frazione di ritardo`, valore !== null ? `${fmtEur(valore)} × 1% × ${mesi} = ${fmtEur(importo)}` : 'manca il valore del finanziamento'] };
    if (valore === null) voce('dato', 'Qual è il valore del finanziamento?', 'Il risarcimento è l\'1% del valore per ogni mese o frazione di ritardo.', 'valore_finanziamento');
    const colpaVecchia = s.colpa === 'vecchia';
    voce(colpaVecchia ? 'si' : 'forse', 'Di chi è il ritardo?', colpaVecchia ? 'Se il ritardo dipende dalla vecchia banca, è lei a doverti risarcire.' : 'Il risarcimento lo deve la vecchia banca se il ritardo è dovuto a lei. Chiedi alla nuova banca le date in cui ha chiesto e ricevuto il conteggio del debito residuo.');
    e.verdetto = { tono: colpaVecchia ? 'si' : 'forse', titolo: importo !== null ? `Risarcimento per il ritardo: ${fmtEur(importo)}` : 'Ti spetta un risarcimento per il ritardo', testo: R.surroga_termine.testo };
    e.documento = { tipo: 'surroga', ritardo: { mesi, importo, termine: iso(termine) } };
    usa('reclamo_60', 'abf_reclamo');
  } else if (fatta && ds) {
    e.verdetto = { tono: vero(s.costi_surroga) ? 'si' : 'no', titolo: vero(s.costi_surroga) ? 'Surroga nei tempi, ma i costi non erano dovuti' : 'La surroga è avvenuta nei tempi', testo: vero(s.costi_surroga) ? 'Chiedi la restituzione di penali e spese.' : 'Nessun risarcimento per ritardo.' };
    if (vero(s.costi_surroga)) e.documento = { tipo: 'surroga', ritardo: null };
  } else {
    e.verdetto = { tono: 'forse', titolo: `La surroga deve concludersi entro il ${lungo(termine)}`, testo: 'Se la vecchia banca ritarda, ti deve l\'1% del valore del finanziamento per ogni mese o frazione di ritardo.' };
    if (vero(s.costi_surroga)) e.documento = { tipo: 'surroga', ritardo: null };
  }
}

function estinzione(s, e, oggi) {
  const { voce, usa } = strumenti(e, oggi);
  usa('estinzione');
  const scopoOk = s.scopo_mutuo === 'casa' || s.scopo_mutuo === 'attivita';
  if (!s.scopo_mutuo) voce('dato', 'A cosa è servito il mutuo?', 'La regola vale per comprare o ristrutturare una casa o i locali della tua attività.', 'scopo_mutuo');
  else if (!scopoOk) voce('no', 'Il finanziamento non è per una casa o per i locali dell\'attività', 'L\'art. 120-ter non si applica: per i prestiti personali e gli altri crediti ai consumatori valgono altre regole sul rimborso anticipato, scritte nel contratto. Chiedi alla banca il conteggio scritto.');
  else voce('si', 'Mutuo per la casa o per i locali dell\'attività', R.estinzione.testo);
  if (falso(s.persona_fisica)) voce('no', 'Il mutuatario non è una persona fisica', 'Il divieto di penale vale per le persone fisiche.');
  else if (s.persona_fisica === undefined) voce('dato', 'Il mutuo è intestato a una persona?', 'Il divieto di penale vale per le persone fisiche, non per le società.', 'persona_fisica');
  if (vero(s.prima_2007)) voce('forse', 'Mutuo firmato prima del 2007', 'La regola è nata con il d.l. 7/2007: per i contratti più vecchi chiedi il conteggio scritto e, se c\'è una penale, contestala con un reclamo, citando la norma.');
  const ok = scopoOk && vero(s.persona_fisica);
  if (ok) {
    e.verdetto = { tono: vero(s.prima_2007) ? 'forse' : 'si', titolo: 'Puoi estinguere il mutuo in anticipo senza penale', testo: `${R.estinzione.testo} Paghi il capitale residuo e gli interessi maturati fino al giorno dell'estinzione.` };
    if (vero(s.penale_chiesta)) {
      voce('no', 'La banca ti chiede una penale', 'Il patto è nullo: contestalo per iscritto e chiedi un nuovo conteggio senza penale.');
      e.documento = { tipo: 'estinzione' };
      usa('reclamo_60', 'abf_reclamo');
    }
  } else if (s.scopo_mutuo && s.persona_fisica !== undefined) {
    e.verdetto = { tono: 'no', titolo: 'Il divieto di penale non si applica', testo: 'Puoi comunque estinguere in anticipo alle condizioni del contratto: chiedi il conteggio scritto.' };
  } else e.verdetto = { tono: 'dato', titolo: 'Mancano due risposte', testo: 'Scopo del mutuo e intestatario.' };
  e.passi.push({ titolo: 'Chiedi il conteggio di estinzione', testo: 'Per iscritto, con la data in cui vuoi estinguere: capitale residuo e interessi fino a quel giorno, senza penale.' }, { titolo: 'Dopo l\'estinzione', testo: 'L\'ipoteca si cancella in automatico: la banca rilascia la quietanza e comunica l\'estinzione alla conservatoria.' });
}

const EVENTI_LAVORO = ['sospensione_lavoro', 'riduzione_orario'];

function sospensione(s, e, oggi) {
  const { voce, usa } = strumenti(e, oggi);
  const F = R.fondo_mutui;
  usa('fondo_mutui', 'fondo_eventi', 'fondo_domanda', 'legge_244');
  const req = (cond, siT, siS, noT, noS, datoT, datoS, id) => (cond === null ? voce('dato', datoT, datoS, id) : cond ? voce('si', siT, siS) : voce('no', noT, noS));
  const bool = (x) => (vero(x) ? true : falso(x) ? false : null);
  req(bool(s.prima_casa), 'Mutuo per comprare l\'abitazione principale', 'È il caso coperto dal Fondo.', 'Non è un mutuo per comprare la prima casa', 'Sono esclusi i mutui per sola ristrutturazione, liquidità o costruzione e quelli per case diverse dall\'abitazione principale.', 'Il mutuo è per comprare la casa dove vivi?', 'Il Fondo copre solo l\'acquisto dell\'abitazione principale.', 'prima_casa');
  const imp = pos(s.importo_mutuo);
  req(imp === null ? null : imp <= F.euro_mutuo, `Mutuo di ${imp !== null ? fmtEur(imp) : ''}: entro 250.000 euro`, 'Requisito rispettato.', `Mutuo di ${imp !== null ? fmtEur(imp) : ''}: oltre 250.000 euro`, 'Il Fondo copre mutui fino a 250.000 euro.', 'Di quanto era il mutuo?', 'L\'importo erogato, non il debito residuo: fino a 250.000 euro.', 'importo_mutuo');
  const isee = pos(s.isee_mutuo);
  req(isee === null ? null : isee <= F.euro_isee, `ISEE di ${isee !== null ? fmtEur(isee) : ''}: entro 30.000 euro`, 'Requisito rispettato.', `ISEE di ${isee !== null ? fmtEur(isee) : ''}: oltre 30.000 euro`, 'Dal 2024 serve un ISEE non superiore a 30.000 euro.', 'Qual è il tuo ISEE?', 'Serve un ISEE in corso di validità non superiore a 30.000 euro.', 'isee_mutuo');
  req(bool(s.ammortamento_anno), 'Mutuo in ammortamento da almeno un anno', 'Requisito rispettato.', 'Il mutuo è in ammortamento da meno di un anno', 'Il Fondo richiede almeno un anno di ammortamento.', 'Paghi le rate da almeno un anno?', 'Il mutuo deve essere in ammortamento da almeno un anno.', 'ammortamento_anno');
  const rit = bool(s.ritardo_90);
  req(rit === null ? null : !rit, 'Nessun ritardo oltre 90 giorni', 'Puoi chiedere la sospensione anche con rate scadute da meno di 90 giorni.', 'Hai rate non pagate da più di 90 giorni consecutivi', 'In questo caso la domanda non è ammessa.', 'Hai rate non pagate da più di 90 giorni?', 'Con ritardi oltre 90 giorni consecutivi la domanda è esclusa.', 'ritardo_90');

  let max = F.mesi_max;
  if (!s.evento) voce('dato', 'Cosa ti è successo?', 'Perdita del lavoro, sospensione o riduzione dell\'orario, morte, handicap grave o invalidità almeno all\'80%.', 'evento');
  else if (s.evento === 'altro') voce('no', 'L\'evento non è tra quelli previsti', R.fondo_eventi.testo);
  else if (EVENTI_LAVORO.includes(s.evento)) {
    const g = pos(s.giorni_evento);
    if (g === null) voce('dato', 'Per quanti giorni lavorativi?', 'Da 30 giorni lavorativi consecutivi in su; la durata decide quanti mesi puoi sospendere.', 'giorni_evento');
    else if (g < 30) voce('no', `${fmtNum(g, 0)} giorni lavorativi: meno di 30`, 'Servono almeno 30 giorni lavorativi consecutivi.');
    else {
      max = g <= 150 ? 6 : g <= 302 ? 12 : 18;
      voce(g === 303 ? 'forse' : 'si', `${fmtNum(g, 0)} giorni lavorativi: fino a ${max} mesi di sospensione`, g === 303 ? 'Consap indica 151-302 giorni per 12 mesi e «oltre 303» per 18: il caso di 303 giorni esatti chiedilo alla banca.' : R.fondo_eventi.testo);
      if (s.evento === 'riduzione_orario') voce('forse', 'La riduzione deve essere di almeno il 20%', 'Serve la dichiarazione del datore di lavoro o la domanda di cassa integrazione.');
    }
  } else voce('si', 'L\'evento è tra quelli previsti', R.fondo_eventi.testo);

  const gia = pos(s.mesi_gia_sospesi) || 0;
  const restano = Math.max(0, max - gia);
  if (gia) voce(restano > 0 ? 'si' : 'no', `Hai già sospeso ${fmtNum(gia, 0)} mesi`, restano > 0 ? `Restano al massimo ${restano} mesi (le sospensioni concesse dalla banca contano nel totale di 18).` : 'Hai raggiunto il massimo di 18 mesi.');
  e.calcolo = { mesi: restano, righe: [`sospensione massima per questo evento: ${max} mesi`, ...(gia ? [`già sospesi: ${fmtNum(gia, 0)} mesi`] : []), `puoi chiedere fino a ${restano} mesi`] };

  const no = e.voci.some((v) => v.esito === 'no'), manca = e.voci.some((v) => v.esito === 'dato');
  e.verdetto = no
    ? { tono: 'no', titolo: 'Il Fondo di solidarietà non copre il tuo caso', testo: 'Puoi comunque chiedere alla banca una sospensione o una rinegoziazione: non è un diritto, ma molte banche le concedono.' }
    : manca
      ? { tono: 'dato', titolo: 'Vediamo se puoi sospendere le rate', testo: F.testo }
      : { tono: 'si', titolo: `Puoi chiedere di sospendere le rate fino a ${restano} mesi`, testo: `${R.fondo_domanda.testo} Il Fondo paga il 50% degli interessi maturati durante la sospensione.` };
  if (!no) e.documento = { tipo: 'sospensione', mesi: restano };
  e.passi.push(
    { titolo: 'Scarica il modulo Consap', testo: 'Dalla pagina «Procedura e modulistica» del Fondo, e preparalo con i documenti dell\'evento (lettera di licenziamento, dichiarazione del datore di lavoro, certificato ASL).', link: R.fondo_domanda.norma.url },
    { titolo: 'Consegnalo alla banca del mutuo', testo: 'Con un documento d\'identità; la banca lo inoltra a Consap e ti comunica l\'esito.' },
    { titolo: 'Continua a pagare finché non arriva l\'esito', testo: 'La sospensione parte solo quando è concessa: non lasciare rate non pagate oltre 90 giorni.' },
  );
}

function mutuo(s, e, oggi) {
  if (s.tema_mutuo === 'surroga') return surroga(s, e, oggi);
  if (s.tema_mutuo === 'estinzione') return estinzione(s, e, oggi);
  if (s.tema_mutuo === 'sospensione') return sospensione(s, e, oggi);
  e.verdetto = { tono: 'dato', titolo: 'Cosa vuoi fare con il mutuo?', testo: 'Portarlo in un\'altra banca (surroga), chiuderlo in anticipo o sospendere le rate.' };
  e.voci.push({ esito: 'dato', titolo: 'Scegli il tema', spiegazione: 'Surroga, estinzione anticipata o sospensione delle rate.', dato: 'tema_mutuo' });
}

// ---------- 5. Modifiche unilaterali ----------

function modifiche(s, e, oggi) {
  const { voce, scad, usa } = strumenti(e, oggi);
  usa('modifica_118_quando', 'modifica_118_preavviso', 'modifica_118_inefficace', 'modifica_bdi', 'recesso_indeterminato');
  if (s.contratto_tipo === 'indeterminato') usa('modifica_pagamenti', 'chiusura_conto');
  const vizi = [];
  if (s.cosa_cambia === 'indice') {
    voce('forse', 'Varia un indice previsto nel contratto', R.modifica_bdi.testo);
    e.verdetto = { tono: 'no', titolo: 'Non è una modifica unilaterale', testo: 'Se il tasso segue un indice scritto nel contratto (per esempio l\'Euribor), il cambiamento è automatico e non serve il preavviso. Controlla solo che il calcolo sia giusto.' };
    return;
  }
  if (s.contratto_tipo === 'durata' && s.cosa_cambia === 'tassi' && !falso(s.consumatore)) vizi.push(['Nei contratti a durata fissa il tasso non si può cambiare', 'In un mutuo o in un prestito la banca non può modificare da sola il tasso d\'interesse: la modifica non si applica.']);
  const dr = data(s.data_ricevuta), da = data(s.data_applicazione);
  if (dr && da) {
    const minimo = aggiungiMesi(dr, R.modifica_118_preavviso.mesi);
    if (da < minimo) vizi.push(['Preavviso più corto di due mesi', `Ricevuta il ${lungo(dr)}, si applicherebbe dal ${lungo(da)}: la prima data ammessa era il ${lungo(minimo)}.`]);
    else voce('si', 'Preavviso di almeno due mesi', `Ricevuta il ${lungo(dr)}, si applica dal ${lungo(da)}.`);
  } else voce('dato', 'Quando l\'hai ricevuta e da quando si applica?', 'Servono le due date per controllare il preavviso di due mesi e per il termine del recesso.', dr ? 'data_applicazione' : 'data_ricevuta');
  if (falso(s.formula)) vizi.push(['Manca la formula «Proposta di modifica unilaterale del contratto»', 'Deve comparire in evidenza nella comunicazione.']);
  else if (vero(s.formula)) voce('si', 'C\'è la formula richiesta', '«Proposta di modifica unilaterale del contratto», in evidenza.');
  else voce('dato', 'C\'è la scritta «Proposta di modifica unilaterale del contratto»?', 'Deve essere evidenziata.', 'formula');
  if (falso(s.clausola)) vizi.push(['Il contratto non prevede le modifiche unilaterali', 'Senza una clausola approvata espressamente da te la banca non può cambiare le condizioni da sola.']);
  if (falso(s.motivo)) voce('forse', 'La lettera non indica un motivo', 'La legge chiede un giustificato motivo: chiedi alla banca di indicarlo. Se manca, contesta la modifica.');
  for (const [t, sp] of vizi) voce('no', t, sp);

  if (da) scad(aggiungiGiorni(da, -1), 'Ultimo giorno per recedere senza spese', 'Recedi prima della data di applicazione: il rapporto si chiude alle condizioni di prima.');
  const recedere = vero(s.recedere);
  if (vizi.length) {
    e.verdetto = { tono: 'si', titolo: 'La modifica non vale: contestala', testo: `${R.modifica_118_inefficace.testo} ${vizi.map((v) => v[0]).join('; ')}.` };
    e.documento = { tipo: 'contesta_modifica', vizi: vizi.map((v) => v[0]), recedere };
    usa('reclamo_60', 'abf_reclamo');
  } else if (e.voci.some((v) => v.esito === 'dato')) {
    e.verdetto = { tono: 'dato', titolo: 'Controlliamo la comunicazione della banca', testo: R.modifica_118_preavviso.testo };
  } else {
    e.verdetto = { tono: 'forse', titolo: da ? `Se non ti va bene, puoi recedere entro il ${lungo(aggiungiGiorni(da, -1))}` : 'Se non ti va bene, puoi recedere senza spese', testo: `La comunicazione sembra in regola. ${R.modifica_118_preavviso.testo}` };
    if (recedere) e.documento = { tipo: 'recesso_modifica' };
  }
  e.passi.push(
    { titolo: 'Leggi bene la proposta', testo: 'Cosa cambia, da quando, e il motivo indicato.' },
    { titolo: 'Decidi prima della data di applicazione', testo: 'Se non fai nulla, la modifica si considera accettata. Se recedi, puoi trasferire il conto gratis in un\'altra banca.' },
  );
}

// ---------- 6. Addebiti e truffe: rimandi ----------

function addebiti(s, e) {
  e.fonti.push(fonte('rimando_rimborsi'), fonte('rimando_truffe'));
  e.rimandi.push({ titolo: 'Mi rimborsano?', url: R.rimando_rimborsi.norma.url, testo: R.rimando_rimborsi.testo }, { titolo: 'È una truffa?', url: R.rimando_truffe.norma.url, testo: R.rimando_truffe.testo });
  e.verdetto = { tono: 'forse', titolo: 'Blocca subito, poi usa lo strumento giusto', testo: 'Chiama la banca dal numero sul retro della carta o dall\'app ufficiale e fai bloccare carta e accessi. Per contestare l\'addebito e per capire se è una truffa ci sono due strumenti dedicati, qui sotto.' };
  e.passi.push({ titolo: 'Blocca carta e accessi', testo: 'Subito, dal numero ufficiale della banca: le operazioni dopo il blocco sono a carico della banca.' });
}

// ---------- 7. Centrale dei rischi e sistemi di informazioni creditizie ----------

function segnalazione(s, e, oggi) {
  const { voce, scad, usa } = strumenti(e, oggi);
  const cr = s.archivio === 'cr', sic = s.archivio === 'sic';
  usa('tub_125_preavviso', 'tub_125_trenta', 'gdpr_accesso');
  if (cr || !sic) usa('cr_soglie', 'cr_sofferenza', 'cr_accesso');
  if (sic || !cr) usa('sic_preavviso', 'sic_conservazione', 'sic_diritti');
  if (!s.archivio || s.archivio === 'non_so') voce('dato', 'In quale archivio sei segnalato?', 'La Centrale dei rischi è della Banca d\'Italia; CRIF, Experian e CTC gestiscono sistemi privati. Se non lo sai, chiedi i dati a tutti: è gratis.', 'archivio');

  // accesso
  voce('si', 'Puoi vedere gratis i tuoi dati', cr ? R.cr_accesso.testo : sic ? R.sic_diritti.testo : `${R.cr_accesso.testo} ${R.sic_diritti.testo}`);

  // preavviso
  if (s.preavviso === 'no') {
    if (falso(s.consumatore)) voce('forse', 'Nessun preavviso', 'L\'obbligo di preavviso dell\'art. 125 del TUB riguarda i consumatori; per le imprese la Centrale dei rischi richiede comunque di informare per iscritto alla prima segnalazione a sofferenza.');
    else voce('no', 'Non hai ricevuto il preavviso', `${R.tub_125_preavviso.testo}${sic || !cr ? ` ${R.sic_preavviso.testo}` : ''} Contestalo con un reclamo: l'ABF valuta questi casi.`);
  } else if (s.preavviso === 'si' && data(s.data_preavviso) && (sic || !cr)) {
    const visibile = aggiungiGiorni(data(s.data_preavviso), R.sic_preavviso.giorni);
    voce('si', 'Hai ricevuto il preavviso', `Nei sistemi privati il primo ritardo è visibile agli altri finanziatori solo dal ${lungo(visibile)} (15 giorni dalla spedizione). Se paghi prima, chiedi di non procedere.`);
    scad(visibile, 'Il ritardo può diventare visibile', 'Nei sistemi di informazioni creditizie privati, 15 giorni dopo la spedizione del preavviso.');
  }
  if (cr) voce('forse', 'Sofferenza solo dopo una valutazione complessiva', R.cr_sofferenza.testo);

  // conservazione nei sistemi privati
  const dReg = data(s.data_regolarizzazione), dScad = data(s.data_scadenza_contratto);
  if (sic) {
    const C = R.sic_conservazione;
    let fine = null, regola = '';
    if (s.pagato === 'si_breve' && dReg) { fine = aggiungiMesi(dReg, C.mesi_breve); regola = '12 mesi dalla regolarizzazione (ritardi fino a due rate o due mesi)'; }
    else if (s.pagato === 'si_lungo' && dReg) { fine = aggiungiMesi(dReg, C.mesi_lungo); regola = '24 mesi dalla regolarizzazione (ritardi più lunghi)'; }
    else if (s.pagato === 'no' && dScad) { fine = aggiungiMesi(dScad, C.mesi_non_pagato); regola = '36 mesi dalla scadenza del contratto (debito non saldato)'; }
    if (fine) {
      voce(fine <= oggi ? 'no' : 'si', fine <= oggi ? 'Il dato dovrebbe essere già cancellato' : `Il dato resta fino al ${lungo(fine)}`, `${regola}, se nel frattempo non ci sono altri ritardi. ${fine <= oggi ? 'Se c\'è ancora, chiedine la cancellazione.' : ''}`.trim());
      if (fine > oggi) scad(fine, 'Il dato negativo dovrebbe sparire', regola);
    } else if (s.pagato && s.pagato !== 'no') voce('dato', 'Quando hai regolarizzato?', 'Da quella data si contano i 12 o 24 mesi.', 'data_regolarizzazione');
    else if (s.pagato === 'no') voce('dato', 'Quando scade il contratto?', 'Per i debiti non saldati il dato resta fino a 36 mesi dalla scadenza.', 'data_scadenza_contratto');
  } else if (cr && s.pagato && s.pagato !== 'no') {
    voce('forse', 'In Centrale dei rischi la storia resta', 'Dopo il pagamento la banca smette di segnalarti, ma i dati precedenti restano negli archivi: le banche ne vedono gli ultimi 36 mesi.');
  }

  // richiesta già fatta
  const dRic = data(s.data_richiesta_dati);
  if (dRic) {
    scad(aggiungiMesi(dRic, R.sic_diritti.mesi), 'Risposta alla tua richiesta sui dati', 'Entro un mese; se la richiesta è complessa possono prorogare di due mesi, ma devono dirtelo entro il primo mese.');
    usa('reclamo_60', 'abf_reclamo', 'esposto');
  }

  const errore = vero(s.errore);
  const sbagliato = errore || s.preavviso === 'no';
  if (errore) voce('no', 'I dati sono sbagliati', `${cr ? 'Chiedi la correzione alla banca che li ha segnalati.' : 'Chiedi la rettifica al finanziatore e al gestore del sistema.'} Chi ti ha segnalato deve correggere subito i dati sbagliati (TUB, art. 125, comma 4).`);
  e.verdetto = sbagliato
    ? { tono: 'si', titolo: errore ? 'Chiedi la correzione per iscritto' : 'Contesta la segnalazione senza preavviso', testo: 'Usa la lettera qui sotto. Se la banca non risponde entro i termini o non corregge, reclamo e poi Arbitro Bancario Finanziario, che decide anche sulle segnalazioni.' }
    : { tono: 'forse', titolo: 'Prima di tutto, guarda cosa risulta', testo: cr ? 'Chiedi gratis i tuoi dati alla Banca d\'Italia. Se trovi errori, la correzione la fa la banca che ti ha segnalato.' : 'Chiedi i tuoi dati al gestore del sistema e al finanziatore: è gratis e devono risponderti entro un mese.' };
  e.documento = { tipo: errore ? 'rettifica' : s.preavviso === 'no' ? 'contesta_segnalazione' : 'accesso_dati', archivio: s.archivio || 'non_so' };
  e.passi.push(
    cr || !sic ? { titolo: 'Centrale dei rischi', testo: 'Chiedi i dati gratis dal Portale dei servizi online della Banca d\'Italia.', link: R.cr_accesso.norma.url } : null,
    sic || !cr ? { titolo: 'Sistemi privati', testo: 'Chiedi i dati al gestore (CRIF, Experian, CTC) dal suo sito, e al finanziatore con la lettera qui sotto.' } : null,
    { titolo: 'Se i dati sono sbagliati', testo: 'Rettifica per iscritto; poi reclamo all\'ufficio reclami e ricorso all\'ABF. Per i soli dati personali puoi anche fare reclamo al Garante privacy.' },
  );
  e.passi = e.passi.filter(Boolean);
}

// ---------- valutazione ----------

/**
 * Valuta una situazione con la banca.
 * @param {object} situazione  situazione.caso in CASI; le altre chiavi sono le risposte (vedi src/domande.js).
 *   reclamo:       servizio ('pagamenti'|'altro'|'investimenti'), data_reclamo, risposta ('no'|'interlocutoria'|'insoddisfacente'|'soddisfacente'), importo_richiesto, data_fatti, giudice
 *   conto_base:    soggiorno_ue, altro_conto, chiudo_vecchio, isee, pensionato, pensione_lorda, data_richiesta_conto, esito_richiesta
 *   trasferimento: data_autorizzazione, completato, data_completamento, saldo, spese_trasferimento, banca_ritardo
 *   mutuo:         tema_mutuo ('surroga'|'estinzione'|'sospensione') e le risposte del tema
 *   modifiche:     contratto_tipo ('indeterminato'|'durata'), cosa_cambia ('tassi'|'spese'|'altro'|'indice'), data_ricevuta, data_applicazione, formula, clausola, motivo, consumatore, recedere
 *   addebiti:      nessuna risposta: rimanda a Mi rimborsano? e a È una truffa?
 *   segnalazione:  archivio ('cr'|'sic'|'non_so'), consumatore, preavviso ('si'|'no'|'non_so'), data_preavviso, pagato ('si_breve'|'si_lungo'|'no'), data_regolarizzazione, data_scadenza_contratto, errore, data_richiesta_dati
 * @param {{ oggi?: string }} opz  data di riferimento 'AAAA-MM-GG' (di default oggi)
 * @returns {{ caso, verdetto:{tono,titolo,testo}, voci, scadenze, passi, fonti, documento, calcolo, rimandi }}
 */
export function valutaBanca(situazione = {}, opz = {}) {
  const s = situazione || {};
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(s.caso || null);
  const casi = { reclamo, conto_base: contoBase, trasferimento, mutuo, modifiche, addebiti, segnalazione };
  if (!casi[s.caso]) {
    e.verdetto = { tono: 'dato', titolo: 'Scegli la situazione', testo: 'Reclamo e Arbitro Bancario Finanziario, conto di base, cambio di banca, mutuo, modifiche del contratto, addebiti e truffe, segnalazioni in Centrale dei rischi o CRIF.' };
    return e;
  }
  casi[s.caso](s, e, oggi);
  if (e.voci.some((v) => v.esito === 'dato') && e.verdetto?.tono === 'si' && !e.voci.some((v) => v.esito === 'si')) e.verdetto = { ...e.verdetto, tono: 'dato' };
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaBanca in testo semplice, per il server MCP e per chi copia. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  if (esito.calcolo?.righe?.length) righe.push(...esito.calcolo.righe.map((r) => `Calcolo: ${r}`));
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  for (const r of esito.rimandi || []) righe.push(`Vedi «${r.titolo}» (${r.url}): ${r.testo}`);
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(data(s.data))}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(data(VERIFICATO))}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale: decide la banca, l\'Arbitro Bancario Finanziario o il giudice.');
  return righe.join('\n');
}
