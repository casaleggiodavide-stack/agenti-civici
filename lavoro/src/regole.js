// Regole di «Lavoro: i tuoi diritti». Funzioni pure, senza DOM: le usano la pagina,
// i test e il server MCP. Ogni termine, soglia e testo viene da lavoro/dati/fonti.json
// (norme lette su Normattiva il 5/12/2026, vedi scripts/lavoro-dati.py).
//
//   valutaLavoro(situazione, { oggi })   una delle otto situazioni: termini, passi, lettera, fonti
//   testo(esito)                          l'esito in testo semplice
//   termineGiorni, terminiLicenziamento, finePreavviso, terminiContratto, scadenzeFerie   i calcoli

import FONTI from './dati/fonti.js';
import ITL from './dati/itl.js';
import { data, iso, scadenza, festivo, aggiungiGiorni, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI, ITL };
const R = FONTI.regole;
const RIM = FONTI.rimandi;

export const CASI = [
  ['licenziamento', 'Mi hanno licenziato'],
  ['contestazione', 'Mi hanno fatto una contestazione disciplinare'],
  ['dimissioni', 'Voglio dimettermi, o mi dicono che mi sono dimesso'],
  ['termine', 'Ho un contratto a termine'],
  ['tfr', 'Il TFR: quando arriva, l\'anticipo, l\'azienda che non paga'],
  ['stipendio', 'Non mi pagano lo stipendio'],
  ['ferie', 'Ferie e permessi'],
  ['busta_paga', 'Capire la busta paga'],
];

/** Data di entrata in vigore del d.lgs. 23/2015 (tutele crescenti). */
export const TUTELE_CRESCENTI_DAL = '2015-03-07';
/** Dal giorno dopo la pubblicazione del d.l. 48/2023 si contano i 12 mesi «liberi». */
export const CONTRATTI_TERMINE_DAL = '2023-05-05';

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const lungo = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const conGiorno = (d) => (d ? data(d).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const fmtNum = (n) => Number(n).toLocaleString('it-IT', { maximumFractionDigits: 2 });
const fmtEur = (n) => Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
const mensilita = (a, b) => `tra ${fmtNum(a)} e ${fmtNum(b)} mensilità`;
const si = (x) => x === true || x === 'si';
const no = (x) => x === false || x === 'no';

/** Numero da stringa o numero; accetta la virgola decimale. null se manca o non è valido. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Aggiunge mesi «secondo il calendario comune»: 31 gennaio + 1 mese = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

/** Mesi interi e giorni tra due date, contando entrambi i giorni (1/1-31/12 = 12 mesi). */
export function durata(inizio, fine) {
  const a = data(inizio), b = data(fine);
  if (!a || !b || b < a) return null;
  const finePiu1 = aggiungiGiorni(b, 1);
  let mesi = (finePiu1.getUTCFullYear() - a.getUTCFullYear()) * 12 + finePiu1.getUTCMonth() - a.getUTCMonth();
  while (mesi > 0 && aggiungiMesi(a, mesi) > finePiu1) mesi -= 1;
  const giorni = giorniTra(aggiungiMesi(a, mesi), finePiu1);
  return { mesi, giorni, totaleGiorni: giorniTra(a, finePiu1), oltre: (m) => aggiungiMesi(a, m) < finePiu1 };
}

/**
 * Termine a giorni (art. 155 c.p.c.): non si conta il giorno di partenza, i festivi sì.
 * Restituisce l'ultimo giorno calcolato e, se cade di domenica o in un festivo (o di sabato
 * quando `sabato` è vero, per gli atti del processo), il primo giorno utile dopo.
 * La sospensione feriale di agosto non si applica alle controversie di lavoro (L. 742/1969, art. 3).
 */
export function termineGiorni(inizio, n, { sabato = false } = {}) {
  const d0 = data(inizio);
  if (!d0) return null;
  const grezza = scadenza(d0, n);
  const prorogata = scadenza(d0, n, { slitta: true, sabato });
  return {
    giorno: iso(grezza),
    festivo: festivo(grezza) || (sabato && grezza.getUTCDay() === 6),
    prorogata: iso(prorogata) !== iso(grezza) ? iso(prorogata) : null,
  };
}

/**
 * I termini per impugnare un licenziamento (L. 604/1966, art. 6).
 * @param {{data_ricezione?: string, data_impugnazione?: string, data_rifiuto?: string}} p
 *   data_ricezione: quando hai ricevuto la lettera (o i motivi, se arrivati dopo)
 *   data_impugnazione: quando hai spedito l'impugnazione scritta
 *   data_rifiuto: quando la conciliazione è stata rifiutata o non si è trovato l'accordo
 */
export function terminiLicenziamento(p = {}) {
  const t60 = p.data_ricezione ? termineGiorni(p.data_ricezione, R.impugnazione_60.giorni) : null;
  const inTempo = t60 && p.data_impugnazione ? data(p.data_impugnazione) <= data(t60.giorno) : null;
  const t180 = p.data_impugnazione ? termineGiorni(p.data_impugnazione, R.deposito_180.giorni, { sabato: true }) : null;
  const t60bis = p.data_rifiuto ? termineGiorni(p.data_rifiuto, R.deposito_180.giorni_dopo_conciliazione, { sabato: true }) : null;
  return { impugnazione: t60, impugnazioneInTempo: inTempo, deposito: t180, dopoConciliazione: t60bis };
}

/**
 * L'ultimo giorno di preavviso. Il preavviso parte dal giorno dopo la comunicazione oppure,
 * se il contratto collettivo lo dice, dal 1° o dal 16 del mese successivi.
 * @param {{data: string, quantita: number, unita: 'giorni'|'settimane'|'mesi', decorrenza?: 'subito'|'meta_mese'}} p
 */
export function finePreavviso(p = {}) {
  const d = data(p.data), n = num(p.quantita);
  if (!d || n === null || n < 0) return null;
  let inizio = aggiungiGiorni(d, 1);
  if (p.decorrenza === 'meta_mese') {
    const g = inizio.getUTCDate();
    if (g !== 1 && g !== 16) inizio = g < 16 ? new Date(Date.UTC(inizio.getUTCFullYear(), inizio.getUTCMonth(), 16, 12)) : new Date(Date.UTC(inizio.getUTCFullYear(), inizio.getUTCMonth() + 1, 1, 12));
  }
  let fine;
  if (n === 0) fine = d;
  else if (p.unita === 'mesi') fine = aggiungiGiorni(aggiungiMesi(inizio, n), -1);
  else fine = aggiungiGiorni(inizio, (p.unita === 'settimane' ? n * 7 : n) - 1);
  return { inizio: iso(inizio), ultimoGiorno: iso(fine) };
}

/**
 * Controlli sul contratto a termine (d.lgs. 81/2015, artt. 19-28).
 * @param {object} p  data_inizio, data_fine (compresa ogni proroga), proroghe, causale
 *   ('nessuna'|'ccnl'|'sostituzione'|'esigenze'), mesi_precedenti (altri contratti a termine con lo
 *   stesso datore e mansioni dello stesso livello), stagionale, scritto, giorni_oltre (lavorati dopo la scadenza)
 */
export function terminiContratto(p = {}) {
  const d = durata(p.data_inizio, p.data_fine);
  const prec = num(p.mesi_precedenti) || 0;
  const proroghe = num(p.proroghe);
  const problemi = [];
  const causale = p.causale && p.causale !== 'nessuna';
  const stagionale = si(p.stagionale);
  if (d) {
    const totaleMesi = d.mesi + prec + (d.giorni > 0 ? d.giorni / 31 : 0);
    if (d.oltre(R.termine_durata.mesi_max)) problemi.push({ id: 'oltre_24_unico', titolo: 'Un solo contratto oltre 24 mesi', spiegazione: R.termine_durata.testo, fonte: 'termine_durata' });
    else if (d.oltre(R.termine_durata.mesi) && !causale) problemi.push({ id: 'oltre_12', titolo: `Contratto di ${d.mesi} mesi${d.giorni ? ` e ${d.giorni} giorni` : ''} senza una delle condizioni di legge`, spiegazione: `${R.termine_durata.testo} Il contratto diventa a tempo indeterminato dal ${lungo(iso(aggiungiMesi(p.data_inizio, R.termine_durata.mesi)))}.`, fonte: 'termine_durata', dal: iso(aggiungiMesi(p.data_inizio, R.termine_durata.mesi)) });
    if (!stagionale && totaleMesi > R.termine_24.mesi + 1e-9 && !d.oltre(R.termine_durata.mesi_max)) problemi.push({ id: 'oltre_24', titolo: `Con gli altri contratti superi i ${R.termine_24.mesi} mesi`, spiegazione: R.termine_24.testo, fonte: 'termine_24' });
  }
  if (proroghe !== null && proroghe > R.proroghe.proroghe) problemi.push({ id: 'proroghe', titolo: `${proroghe} proroghe: il massimo è ${R.proroghe.proroghe}`, spiegazione: R.proroghe.testo, fonte: 'proroghe' });
  if (proroghe && d && !causale && !stagionale && d.oltre(R.termine_durata.mesi) && !problemi.some((x) => x.id === 'oltre_12')) problemi.push({ id: 'proroga_senza_causale', titolo: 'Proroga oltre i 12 mesi senza condizioni', spiegazione: R.proroghe.testo, fonte: 'proroghe' });
  if (no(p.scritto)) problemi.push({ id: 'forma', titolo: 'Il termine non è scritto', spiegazione: R.termine_forma.testo, fonte: 'termine_forma' });
  const oltre = num(p.giorni_oltre);
  if (oltre && d) {
    const lim = d.oltre(6) ? R.continuazione.giorni_lungo : R.continuazione.giorni_breve;
    if (oltre > lim) problemi.push({ id: 'continuazione', titolo: `Hai lavorato ${oltre} giorni dopo la scadenza`, spiegazione: R.continuazione.testo, fonte: 'continuazione' });
  }
  if (p.data_riassunzione && d && !stagionale) {
    const pausa = giorniTra(data(p.data_fine), data(p.data_riassunzione));
    const min = d.oltre(6) ? R.stop_and_go.giorni_lungo : R.stop_and_go.giorni_breve;
    if (pausa >= 0 && pausa <= min) problemi.push({ id: 'stop_and_go', titolo: `Riassunto dopo ${pausa} giorni`, spiegazione: R.stop_and_go.testo, fonte: 'stop_and_go' });
  }
  const impugnazione = p.data_fine ? termineGiorni(p.data_fine, R.impugnazione_termine.giorni) : null;
  const deposito = p.data_impugnazione ? termineGiorni(p.data_impugnazione, R.deposito_180.giorni, { sabato: true }) : null;
  const precedenza = p.data_fine ? iso(aggiungiMesi(p.data_fine, R.precedenza.mesi)) : null;
  return { durata: d ? { mesi: d.mesi, giorni: d.giorni } : null, problemi, impugnazione, deposito, precedenza };
}

/** Le due scadenze delle ferie minime di un anno (d.lgs. 66/2003, art. 10). */
export function scadenzeFerie(anno) {
  const a = Number(anno);
  if (!Number.isInteger(a) || a < 2000 || a > 2100) return null;
  return { dueSettimane: `${a}-12-31`, resto: iso(aggiungiGiorni(aggiungiMesi(`${a + 1}-01-01`, R.ferie.mesi), -1)) };
}

/** La sede dell'Ispettorato del lavoro per una provincia (sigla), con PEC e indirizzo. */
export function ispettorato(sigla) {
  const p = ITL.province[String(sigla || '').toUpperCase()];
  if (!p) return null;
  if (p.fuori) return { provincia: p.nome, fuori: ITL.fuori[p.fuori] };
  const s = ITL.sedi[p.sede];
  return { provincia: p.nome, ...s };
}

/** Il regime di tutela contro il licenziamento illegittimo. */
export function regime(s) {
  const assunto = data(s.data_assunzione);
  if (!assunto) return null;
  const tc = assunto >= data(TUTELE_CRESCENTI_DAL);
  const piccolo = s.dipendenti === 'fino15';
  const grande = s.dipendenti === 'oltre15' || s.dipendenti === 'oltre60';
  if (tc) return { id: piccolo ? 'tc_piccole' : grande ? 'tc' : 'tc_?', tutele: true, piccolo, grande };
  return { id: piccolo ? 'art8' : grande ? 'art18' : 'pre_?', tutele: false, piccolo, grande };
}

// ---------- le situazioni ----------

function nuovoEsito(caso) {
  return { caso, verdetto: null, voci: [], scadenze: [], passi: [], fonti: [], rimandi: [], documento: null, calcolo: null };
}
const serve = (e, dato, titolo, spiegazione) => e.voci.push({ esito: 'dato', titolo, spiegazione, dato });
function scadenziere(e, oggi) {
  return (giorno, titolo, testo) => {
    if (!giorno) return;
    const d = data(giorno);
    e.scadenze.push({ data: iso(d), titolo, testo, scaduta: d < oggi, giorniMancanti: Math.max(0, giorniTra(oggi, d)) });
  };
}
const notaFestivo = (t, atto) => (t?.festivo ? ` Il ${conGiorno(t.giorno)} è ${data(t.giorno).getUTCDay() === 6 ? 'sabato' : 'festivo'}: ${atto === 'processo' ? 'per gli atti del processo' : 'di regola'} la scadenza passa al ${lungo(t.prorogata)}, ma per prudenza agisci entro il giorno calcolato.` : '');

const PROTETTE = { gravidanza: 'maternita_divieto', figlio: 'maternita_divieto', matrimonio: 'matrimonio' };

function licenziamento(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  e.fonti.push(fonte('forma_scritta'), fonte('motivi'), fonte('onere_prova'), fonte('impugnazione_60'), fonte('deposito_180'), fonte('spedizione'), fonte('sospensione_feriale'), fonte('festivi'), fonte('conciliazione_410'));
  const orale = s.tipo_licenziamento === 'orale' || no(s.forma_scritta);
  const t = terminiLicenziamento(s);
  let tono = 'dato', titolo = 'Hai 60 giorni per impugnare il licenziamento', testoV = `${R.impugnazione_60.testo} ${R.deposito_180.testo}`;

  // 1. forma e motivi
  if (orale) {
    e.voci.push({ esito: 'no', titolo: 'Licenziamento non scritto', spiegazione: `${R.forma_scritta.testo} Il licenziamento solo a voce è trattato come nullo: reintegrazione e risarcimento. ${R.tc_nullo.testo}` });
    e.fonti.push(fonte('tc_nullo'), fonte('art18_nullo'));
  } else if (no(s.motivi_indicati)) {
    e.voci.push({ esito: 'no', titolo: 'La lettera non dice i motivi', spiegazione: R.forma_scritta.testo });
  } else if (si(s.motivi_indicati)) {
    e.voci.push({ esito: 'si', titolo: 'Lettera scritta con i motivi', spiegazione: `La forma è rispettata. Resta da vedere se i motivi sono veri e sufficienti: ${R.onere_prova.testo.toLowerCase()}` });
  } else if (s.tipo_licenziamento) serve(e, 'motivi_indicati', 'La lettera indica i motivi?', R.forma_scritta.testo);

  // 2. situazioni protette
  let prot = PROTETTE[s.situazione_protetta];
  if (s.situazione_protetta === 'figlio') {
    const nato = data(s.data_nascita_figlio), quando = data(s.data_ricezione) || oggi;
    if (!nato) { prot = null; serve(e, 'data_nascita_figlio', 'Quando è nato il bambino (o è entrato in famiglia)?', 'Il divieto di licenziamento dura fino al primo anno.'); }
    else if (quando >= aggiungiMesi(nato, 12)) prot = null;
    else if (s.genitore === 'padre' && !si(s.congedo_paternita)) { prot = null; e.voci.push({ esito: 'forse', titolo: 'Per il padre il divieto vale con il congedo di paternità', spiegazione: R.maternita_divieto.testo }); }
  }
  if (prot) {
    e.fonti.push(fonte(prot));
    e.voci.push({ esito: 'no', titolo: 'Sei in un periodo protetto', spiegazione: `${R[prot].testo} Un licenziamento nullo dà diritto alla reintegrazione con qualunque numero di dipendenti.` });
  }

  // 3. tipo di licenziamento
  const tipo = s.tipo_licenziamento;
  if (!tipo) serve(e, 'tipo_licenziamento', 'Per quale motivo ti hanno licenziato?', 'Giusta causa, motivo disciplinare, motivo economico, prova non superata o solo a voce: le regole cambiano.');
  if (tipo === 'prova') {
    e.fonti.push(fonte('prova'), fonte('prova_termine'));
    const sei = s.data_assunzione && s.data_ricezione ? data(s.data_ricezione) > aggiungiGiorni(aggiungiMesi(s.data_assunzione, R.prova.mesi), -1) : null;
    if (no(s.patto_prova_scritto)) e.voci.push({ esito: 'no', titolo: 'Il patto di prova non è scritto', spiegazione: `Senza atto scritto la prova non vale e il recesso segue le regole del licenziamento. ${R.prova.testo}` });
    else if (sei) e.voci.push({ esito: 'no', titolo: 'Oltre 6 mesi dall\'assunzione', spiegazione: R.prova.testo });
    else e.voci.push({ esito: 'forse', titolo: 'Durante la prova il recesso è libero', spiegazione: `${R.prova.testo} Si può contestare solo se il patto non è valido, se la prova non c'è stata davvero o se il motivo è discriminatorio o illecito. Anche qui valgono i 60 giorni.` });
    if (s.patto_prova_scritto === undefined) serve(e, 'patto_prova_scritto', 'Il patto di prova era scritto nel contratto?', 'Deve risultare da un atto scritto firmato prima dell\'inizio.');
  }
  if (tipo === 'giusta_causa' || tipo === 'disciplinare') {
    e.fonti.push(fonte('disciplinare'), fonte('giusta_causa'));
    if (no(s.contestazione_ricevuta)) e.voci.push({ esito: 'no', titolo: 'Nessuna contestazione scritta prima del licenziamento', spiegazione: `${R.disciplinare.testo} Senza contestazione il licenziamento disciplinare è viziato.` });
    else if (si(s.contestazione_ricevuta) && s.data_contestazione && s.data_ricezione) {
      const g = giorniTra(data(s.data_contestazione), data(s.data_ricezione));
      if (g <= R.disciplinare.giorni) e.voci.push({ esito: 'no', titolo: `Licenziato ${g < 0 ? 'prima della' : `${g} giorni dopo la`} contestazione`, spiegazione: `${R.disciplinare.testo} Se la decisione è arrivata prima che passassero 5 giorni la procedura non è stata rispettata.` });
      else e.voci.push({ esito: 'si', titolo: `Contestazione ${g} giorni prima`, spiegazione: 'I 5 giorni per difenderti sono stati rispettati. Restano da valutare i fatti e la proporzione della sanzione.' });
    } else if (s.contestazione_ricevuta === undefined) serve(e, 'contestazione_ricevuta', 'Prima ti hanno contestato i fatti per iscritto?', R.disciplinare.testo);
    if (tipo === 'giusta_causa') e.voci.push({ esito: 'forse', titolo: 'Giusta causa: niente preavviso', spiegazione: R.giusta_causa.testo });
  }
  if (tipo === 'economico') {
    e.voci.push({ esito: 'forse', titolo: 'Licenziamento per motivo economico', spiegazione: `${R.motivi.testo} Il datore deve provare le ragioni e, secondo la giurisprudenza, che non poteva spostarti su un altro posto.` });
  }

  // 4. regime e cifre
  const reg = regime(s);
  if (!s.data_assunzione) serve(e, 'data_assunzione', 'Quando sei stato assunto?', 'Prima o dopo il 7 marzo 2015 cambiano le tutele (art. 18 o tutele crescenti).');
  if (s.data_assunzione && !s.dipendenti) serve(e, 'dipendenti', 'Quanti dipendenti ha il datore?', R.art18_ambito.testo);
  let cifre = null;
  if (reg) {
    if (reg.tutele) {
      e.fonti.push(fonte('tc_ambito'), fonte('tc_indennita'), fonte('tc_reintegra'), fonte('tc_formali'), fonte('tc_offerta'), fonte('revoca_15'));
      const f = reg.piccolo ? 0.5 : 1;
      if (reg.piccolo) e.fonti.push(fonte('tc_piccole'));
      const [a, b] = R.tc_indennita.mensilita, [fa, fb] = R.tc_formali.mensilita, [oa, ob] = R.tc_offerta.mensilita;
      cifre = { regime: reg.piccolo ? 'Tutele crescenti, datore fino a 15 dipendenti' : reg.grande ? 'Tutele crescenti (d.lgs. 23/2015)' : 'Tutele crescenti: manca il numero di dipendenti', righe: [
        ['Senza giusta causa o giustificato motivo', mensilita(a * f, b * f)],
        ['Solo vizi di forma o di procedura', mensilita(fa * f, fb * f)],
        ['Offerta di conciliazione del datore (esentasse)', mensilita(oa * f, ob * f)],
        ['Licenziamento nullo, discriminatorio o orale', 'reintegrazione e almeno 5 mensilità'],
      ] };
      if (!reg.piccolo) cifre.righe.splice(1, 0, ['Fatto materiale insussistente', 'reintegrazione e fino a 12 mensilità']);
      e.voci.push({ esito: 'si', titolo: 'Le tutele crescenti', spiegazione: `${R.tc_ambito.testo}${reg.piccolo ? ` ${R.tc_piccole.testo}` : ''}` });
    } else {
      if (reg.grande) {
        e.fonti.push(fonte('art18_ambito'), fonte('art18_nullo'), fonte('art18_disciplinare'), fonte('art18_economico'), fonte('art18_formali'), fonte('revoca_15'));
        cifre = { regime: 'Art. 18 dello Statuto dei lavoratori', righe: [
          ['Fatto insussistente (disciplinare o economico)', 'reintegrazione e fino a 12 mensilità'],
          ['Altri casi senza giusta causa o giustificato motivo', mensilita(12, 24)],
          ['Solo vizi di forma o di procedura', mensilita(6, 12)],
          ['Licenziamento nullo, discriminatorio o orale', 'reintegrazione e almeno 5 mensilità'],
        ] };
        if (tipo === 'economico') {
          e.fonti.push(fonte('gmo_conciliazione'));
          e.voci.push({ esito: si(s.procedura_itl) ? 'si' : no(s.procedura_itl) ? 'no' : 'forse', titolo: 'La procedura all\'Ispettorato', spiegazione: R.gmo_conciliazione.testo });
        }
      } else if (reg.piccolo) {
        e.fonti.push(fonte('art8_piccole'));
        const anni = num(s.anni_servizio);
        const max = anni !== null && anni > 20 ? 14 : anni !== null && anni > 10 ? 10 : 6;
        cifre = { regime: 'Legge 604/1966, datore fino a 15 dipendenti', righe: [
          ['Senza giusta causa o giustificato motivo', `riassunzione entro 3 giorni oppure ${mensilita(2.5, max)}`],
          ['Licenziamento nullo, discriminatorio o orale', 'reintegrazione e almeno 5 mensilità'],
        ] };
      }
      e.voci.push({ esito: 'si', titolo: 'Assunto prima del 7 marzo 2015', spiegazione: reg.grande ? R.art18_ambito.testo : reg.piccolo ? R.art8_piccole.testo : R.art18_ambito.testo });
    }
    if (cifre) e.calcolo = { ...cifre, nota: 'Le cifre le decide il giudice dentro questi limiti, in mensilità dell\'ultima retribuzione utile per il TFR. Non sono un calcolo del tuo caso.' };
  }

  // 5. i termini
  if (orale) {
    tono = 'forse'; titolo = 'Contesta subito per iscritto';
    testoV = 'I 60 giorni partono dalla comunicazione scritta: con un licenziamento solo a voce non sono partiti. Per prudenza mandalo comunque per iscritto subito, e offri di tornare al lavoro.';
  }
  if (t.impugnazione) {
    const g = t.impugnazione.giorno;
    if (!orale) scad(g, 'Ultimo giorno per impugnare il licenziamento', `Spedisci entro oggi l'impugnazione scritta (PEC o raccomandata). Agosto si conta.${notaFestivo(t.impugnazione)}`);
    if (s.data_impugnazione) {
      if (t.impugnazioneInTempo) {
        e.voci.push({ esito: 'si', titolo: `Impugnato in tempo il ${lungo(s.data_impugnazione)}`, spiegazione: R.spedizione.testo });
        scad(t.deposito.giorno, 'Ultimo giorno per il ricorso o la richiesta di conciliazione', `180 giorni dalla spedizione dell'impugnazione: deposita il ricorso al giudice del lavoro o comunica al datore la richiesta di conciliazione o arbitrato.${notaFestivo(t.deposito, 'processo')}`);
        if (s.conciliazione === 'rifiutata' && t.dopoConciliazione) {
          scad(t.dopoConciliazione.giorno, 'Ultimo giorno per il ricorso dopo la conciliazione', `60 giorni dal rifiuto o dal mancato accordo.${notaFestivo(t.dopoConciliazione, 'processo')}`);
          tono = data(t.dopoConciliazione.giorno) < oggi ? 'no' : 'si';
          titolo = tono === 'no' ? `Il termine per il ricorso è finito il ${lungo(t.dopoConciliazione.giorno)}` : `Ricorso al giudice entro il ${lungo(t.dopoConciliazione.giorno)}`;
          testoV = R.deposito_180.testo;
        } else if (s.conciliazione === 'chiesta') {
          tono = 'si'; titolo = 'Hai impugnato e chiesto la conciliazione'; testoV = `${R.conciliazione_410.testo} ${R.deposito_180.testo}`;
        } else {
          tono = data(t.deposito.giorno) < oggi ? 'no' : 'si';
          titolo = tono === 'no' ? `I 180 giorni sono finiti il ${lungo(t.deposito.giorno)}` : `Ricorso o conciliazione entro il ${lungo(t.deposito.giorno)}`;
          testoV = tono === 'no' ? `${R.deposito_180.testo} Se nel frattempo hai chiesto la conciliazione, quei giorni sono sospesi: parlane subito con il sindacato o un avvocato.` : `${R.deposito_180.testo} La lettera da sola non basta: serve il ricorso, con un avvocato, o la richiesta di conciliazione.`;
        }
      } else {
        tono = 'no'; titolo = 'L\'impugnazione è partita dopo i 60 giorni';
        testoV = `Il termine era il ${lungo(t.impugnazione.giorno)}. ${R.impugnazione_60.avvertenza}`;
        e.voci.push({ esito: 'no', titolo: 'Impugnazione tardiva', spiegazione: R.impugnazione_60.testo });
      }
    } else if (!orale) {
      const fine = data(t.impugnazione.giorno);
      if (fine < oggi) { tono = 'no'; titolo = `I 60 giorni sono finiti il ${lungo(t.impugnazione.giorno)}`; testoV = `Passato il termine il licenziamento non si può più contestare per vizi diversi dalla mancanza della forma scritta. ${R.impugnazione_60.avvertenza}`; }
      else {
        tono = 'si'; titolo = `Hai tempo fino al ${lungo(t.impugnazione.giorno)} per impugnare`;
        testoV = `${R.impugnazione_60.testo} Mancano ${giorniTra(oggi, fine)} giorni. Poi avrai 180 giorni dalla spedizione per il ricorso o la conciliazione.`;
        e.documento = { tipo: 'impugnazione', orale, fine: t.impugnazione.giorno };
      }
      if (fine >= oggi) {
        const oggi180 = termineGiorni(iso(oggi), R.deposito_180.giorni, { sabato: true });
        e.voci.push({ esito: 'forse', titolo: 'Dopo la spedizione partono i 180 giorni', spiegazione: `Se spedisci l'impugnazione oggi, il ricorso o la richiesta di conciliazione andranno fatti entro il ${lungo(oggi180.giorno)}.` });
      }
    }
  } else if (!orale) serve(e, 'data_ricezione', 'Quando hai ricevuto la lettera di licenziamento?', 'La data di consegna o della PEC: da lì partono i 60 giorni.');
  if (orale && !s.data_impugnazione) e.documento = { tipo: 'impugnazione', orale: true };
  e.voci.push({ esito: 'si', titolo: 'Agosto si conta', spiegazione: R.sospensione_feriale.testo });
  if (prot && tono !== 'no') tono = 'si';
  e.verdetto = { tono, titolo, testo: testoV };

  e.passi.push(
    { titolo: 'Impugna per iscritto entro 60 giorni', testo: 'Con PEC o raccomandata con ricevuta di ritorno, anche tramite il sindacato. La lettera qui sotto è pronta da completare e firmare.' },
    { titolo: 'Non firmare rinunce fuori da una sede protetta', testo: R.rinunce.testo },
    { titolo: 'Entro 180 giorni: ricorso o conciliazione', testo: `${R.deposito_180.testo} ${R.conciliazione_410.testo}` },
    { titolo: 'Fatti aiutare', testo: 'Un sindacato, un patronato o un avvocato del lavoro possono valutare i motivi e le prove. Conserva lettera, buste paga, messaggi e i nomi di chi può testimoniare.' },
  );
  e.fonti.push(fonte('rinunce'), fonte('preavviso'));
  e.rimandi.push(RIM.itl_conciliazione);
}

function contestazione(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  e.fonti.push(fonte('disciplinare'), fonte('disciplinare_sanzioni'));
  if (!s.data_contestazione) {
    e.verdetto = { tono: 'dato', titolo: 'Hai almeno 5 giorni per difenderti', testo: R.disciplinare.testo };
    serve(e, 'data_contestazione', 'Quando hai ricevuto la contestazione?', 'Da quel giorno si contano i 5 giorni.');
  } else {
    const t = termineGiorni(s.data_contestazione, R.disciplinare.giorni);
    const fine = data(t.giorno);
    scad(t.giorno, 'Ultimo giorno per mandare le giustificazioni', `5 giorni dalla contestazione scritta: il datore non può decidere prima. Il tuo contratto collettivo può darti più tempo.${t.festivo ? ' Il giorno è festivo: per prudenza manda le giustificazioni prima.' : ''}`);
    e.verdetto = fine < oggi
      ? { tono: 'forse', titolo: `I 5 giorni sono finiti il ${lungo(t.giorno)}`, testo: 'Se non hai ancora risposto, manda comunque le tue giustificazioni: il datore deve valutarle se non ha ancora deciso. Se ti arriva una sanzione, guarda i passi qui sotto.' }
      : { tono: 'si', titolo: `Manda le giustificazioni entro il ${lungo(t.giorno)}`, testo: `${R.disciplinare.testo} Mancano ${giorniTra(oggi, fine)} giorni.` };
    e.documento = { tipo: 'giustificazioni', fine: t.giorno };
  }
  if (no(s.codice_affisso)) e.voci.push({ esito: 'no', titolo: 'Il codice disciplinare non è affisso', spiegazione: 'Le regole disciplinari devono essere affisse in un luogo accessibile a tutti (art. 7, comma 1). Per i fatti contrari a doveri di base (per esempio un furto) la giurisprudenza non lo richiede.' });
  if (si(s.chiedi_audizione)) e.voci.push({ esito: 'si', titolo: 'Puoi chiedere di essere sentito', spiegazione: 'Nella lettera chiedi un incontro di persona, con un rappresentante sindacale se vuoi.' });
  e.voci.push({ esito: 'forse', titolo: 'Dopo la sanzione', spiegazione: R.disciplinare_sanzioni.testo });
  if (s.data_sanzione) {
    const t20 = termineGiorni(s.data_sanzione, R.disciplinare_sanzioni.giorni);
    scad(t20.giorno, 'Ultimo giorno per chiedere il collegio di conciliazione e arbitrato', 'Tramite l\'Ispettorato territoriale del lavoro, anche tramite il sindacato: la sanzione resta sospesa. In alternativa puoi rivolgerti al giudice.');
  }
  e.passi.push(
    { titolo: 'Leggi bene la contestazione', testo: 'Deve indicare fatti precisi (data, luogo, comportamento). Una contestazione generica è un segnale da far valere nelle giustificazioni.' },
    { titolo: 'Rispondi per iscritto', testo: 'Con PEC, raccomandata o consegna a mano con firma di ricevuta. Racconta i fatti con le date, allega i documenti e indica chi può confermarli.' },
    { titolo: 'Se arriva il licenziamento', testo: 'Scegli «Mi hanno licenziato»: hai 60 giorni per impugnarlo.' },
  );
  e.rimandi.push(RIM.itl_sedi);
}

function dimissioni(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  e.fonti.push(fonte('dimissioni_telematiche'), fonte('dimissioni_revoca'), fonte('dimissioni_eccezioni'), fonte('preavviso'));
  e.rimandi.push(RIM.ministero);
  const motivo = s.motivo_dimissioni;
  const domestico = si(s.domestico);
  if (!motivo) serve(e, 'motivo_dimissioni', 'Che cosa succede?', 'Dimissioni normali, per giusta causa, o un\'assenza che il datore tratta come dimissioni.');

  if (motivo === 'assenza') {
    e.fonti.push(fonte('fatti_concludenti'), fonte('naspi_dimissioni'));
    const ccnl = num(s.giorni_ccnl);
    const giorni = ccnl ?? R.fatti_concludenti.giorni;
    let dal = null;
    if (s.data_inizio_assenza) {
      dal = iso(aggiungiGiorni(data(s.data_inizio_assenza), giorni));
      scad(dal, 'Da oggi il datore può comunicare l\'assenza all\'Ispettorato', `${ccnl !== null ? `Oltre i ${ccnl} giorni del contratto collettivo` : 'Oltre 15 giorni di assenza ingiustificata'}: il rapporto può essere considerato chiuso per tua volontà.`);
    } else serve(e, 'data_inizio_assenza', 'Da quando sei assente?', 'Il primo giorno di assenza.');
    e.verdetto = { tono: 'forse', titolo: dal ? `Dal ${lungo(dal)} l'assenza può valere come dimissioni` : 'Un\'assenza lunga può valere come dimissioni', testo: R.fatti_concludenti.testo };
    e.voci.push({ esito: 'forse', titolo: 'Se non potevi avvisare', spiegazione: 'Se l\'assenza ha un motivo (malattia, forza maggiore) o il datore ti ha impedito di lavorare o di comunicare, raccogli le prove e scrivi subito al datore e all\'Ispettorato: la legge ti lascia la prova contraria.' });
    e.passi.push({ titolo: 'Scrivi subito', testo: 'Spiega per iscritto al datore il motivo dell\'assenza, con PEC o raccomandata, e conserva certificati e messaggi.' }, { titolo: 'Rivolgiti all\'Ispettorato', testo: 'L\'Ispettorato territoriale del lavoro può verificare la comunicazione del datore.' });
    e.rimandi.push(RIM.itl_sedi);
    return;
  }

  // periodi protetti
  const nascita = s.data_nascita_figlio ? data(s.data_nascita_figlio) : null;
  const rif = data(s.data_trasmissione || s.data_dimissioni) || oggi;
  const protettaDivieto = s.situazione_protetta === 'gravidanza' || (s.situazione_protetta === 'figlio' && nascita && rif < aggiungiMesi(nascita, 12) && (s.genitore !== 'padre' || si(s.congedo_paternita)));
  const convalida = s.situazione_protetta === 'gravidanza' || (s.situazione_protetta === 'figlio' && nascita && rif < aggiungiMesi(nascita, 12 * R.maternita_dimissioni.anni));
  if (s.situazione_protetta === 'figlio' && !nascita) serve(e, 'data_nascita_figlio', 'Quando è nato il bambino (o è entrato in famiglia)?', 'Il periodo protetto dura fino al primo anno, la convalida serve fino a 3 anni.');
  if (convalida) {
    e.fonti.push(fonte('maternita_dimissioni'));
    e.rimandi.push(RIM.itl_convalida);
    e.voci.push({ esito: 'si', titolo: 'Serve la convalida dell\'Ispettorato', spiegazione: R.maternita_dimissioni.testo });
    if (nascita) scad(iso(aggiungiMesi(nascita, 12 * R.maternita_dimissioni.anni)), 'Fine dei 3 anni con convalida obbligatoria', 'Fino a questa data le dimissioni valgono solo se convalidate dall\'Ispettorato.');
  }
  if (protettaDivieto) {
    e.voci.push({ esito: 'si', titolo: 'Niente preavviso e indennità come per il licenziamento', spiegazione: R.maternita_dimissioni.testo });
    if (nascita) scad(iso(aggiungiMesi(nascita, 12)), 'Fine del periodo senza preavviso', 'Fino al primo anno del bambino le dimissioni non richiedono preavviso e danno le indennità del licenziamento.');
  }
  if (s.situazione_protetta === 'matrimonio') {
    e.fonti.push(fonte('matrimonio'));
    e.rimandi.push(RIM.itl_matrimonio);
    e.voci.push({ esito: 'si', titolo: 'Dimissioni nell\'anno del matrimonio', spiegazione: R.matrimonio.testo });
  }

  // la procedura
  if (domestico) e.voci.push({ esito: 'forse', titolo: 'Lavoro domestico: niente procedura online', spiegazione: R.dimissioni_eccezioni.testo });
  else if (!convalida) e.voci.push({ esito: 'si', titolo: 'Dimissioni solo online', spiegazione: R.dimissioni_telematiche.testo });

  if (s.data_trasmissione) {
    const t = termineGiorni(s.data_trasmissione, R.dimissioni_revoca.giorni);
    scad(t.giorno, 'Ultimo giorno per revocare le dimissioni', 'Con la stessa procedura online.');
  }

  // preavviso
  let fineP = null;
  if (motivo === 'volontarie' && !protettaDivieto) {
    const q = num(s.preavviso_quantita);
    if (q === null) serve(e, 'preavviso_quantita', 'Quanto preavviso prevede il tuo contratto collettivo?', 'Dipende dal contratto collettivo, dal livello e dall\'anzianità: lo trovi nel contratto collettivo o chiedendo al sindacato o al consulente del lavoro.');
    const dataDim = s.data_trasmissione || s.data_dimissioni;
    if (!dataDim) serve(e, 'data_dimissioni', 'Quando vuoi dare le dimissioni?', 'Il preavviso parte dal giorno dopo.');
    if (q !== null && dataDim) {
      fineP = finePreavviso({ data: dataDim, quantita: q, unita: s.preavviso_unita || 'giorni', decorrenza: s.preavviso_decorrenza });
      e.calcolo = { righe: [`preavviso dal ${lungo(fineP.inizio)} al ${lungo(fineP.ultimoGiorno)} (${fmtNum(q)} ${s.preavviso_unita || 'giorni'} di calendario${s.preavviso_decorrenza === 'meta_mese' ? ', a partire dal 1° o dal 16 del mese' : ''})`] };
      scad(fineP.ultimoGiorno, 'Ultimo giorno di preavviso', 'L\'ultimo giorno di lavoro. Le ferie non possono essere fatte cadere nel preavviso; malattia e altri eventi possono spostarlo secondo il contratto collettivo.');
    }
    e.voci.push({ esito: 'forse', titolo: 'Se non lavori il preavviso', spiegazione: R.preavviso.testo });
    e.fonti.push(fonte('naspi_dimissioni'));
    e.voci.push({ esito: 'forse', titolo: 'Niente NASpI con le dimissioni volontarie', spiegazione: R.naspi_dimissioni.testo });
  }
  if (motivo === 'giusta_causa') {
    e.fonti.push(fonte('dimissioni_giusta_causa'), fonte('naspi_dimissioni'));
    e.voci.push({ esito: 'si', titolo: 'Per giusta causa: niente preavviso', spiegazione: R.dimissioni_giusta_causa.testo });
    e.voci.push({ esito: 'si', titolo: 'La NASpI spetta', spiegazione: `${R.naspi_dimissioni.testo} Controlla i requisiti con lo strumento Mi spetta.` });
    e.rimandi.push({ titolo: 'Mi spetta: NASpI e altri aiuti', url: '../mi-spetta/' });
    e.passi.push({ titolo: 'Prima metti per iscritto il motivo', testo: 'Per esempio diffida a pagare gli stipendi arretrati (scegli «Non mi pagano lo stipendio» per la lettera). Conserva le prove: la giusta causa, se contestata, la decide il giudice.' });
  }

  let titolo, testoV, tono = 'si';
  if (convalida) { titolo = 'Le tue dimissioni vanno convalidate all\'Ispettorato'; testoV = R.maternita_dimissioni.testo; }
  else if (motivo === 'giusta_causa') { titolo = 'Puoi dimetterti subito, senza preavviso'; testoV = `${R.dimissioni_giusta_causa.testo} ${R.dimissioni_telematiche.testo}`; }
  else if (fineP) { titolo = `Ultimo giorno di lavoro: ${lungo(fineP.ultimoGiorno)}`; testoV = `${R.dimissioni_telematiche.testo} ${R.dimissioni_revoca.testo}`; }
  else { tono = 'dato'; titolo = 'Le dimissioni si danno online, con il preavviso del tuo contratto'; testoV = `${R.dimissioni_telematiche.testo} ${R.preavviso.testo}`; }
  if (s.situazione_protetta === 'matrimonio') { titolo = 'Le dimissioni vanno confermate all\'Ispettorato entro un mese'; testoV = R.matrimonio.testo; }
  e.verdetto = { tono, titolo, testo: testoV };
  e.passi.push(
    { titolo: 'Compila il modulo online', testo: 'Sul sito del Ministero del Lavoro con la tua identità digitale, oppure tramite patronato, sindacato, consulente del lavoro o Ispettorato. Servono i dati del datore e la data di inizio del rapporto (li trovi nel contratto o in busta paga).' },
    { titolo: 'Conserva la ricevuta', testo: R.dimissioni_revoca.testo },
  );
}

function termine(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  e.fonti.push(fonte('termine_durata'), fonte('termine_dal_2023'), fonte('termine_24'), fonte('termine_forma'), fonte('proroghe'), fonte('stop_and_go'), fonte('continuazione'), fonte('precedenza'), fonte('impugnazione_termine'), fonte('indennita_termine'), fonte('deposito_180'), fonte('spedizione'));
  const c = terminiContratto(s);
  e.calcolo = c.durata ? { righe: [`durata di questo contratto: ${c.durata.mesi} mesi${c.durata.giorni ? ` e ${c.durata.giorni} giorni` : ''}`, ...(num(s.mesi_precedenti) ? [`altri contratti a termine con lo stesso datore: ${fmtNum(num(s.mesi_precedenti))} mesi`] : [])] } : null;
  if (!s.data_inizio) serve(e, 'data_inizio', 'Quando è iniziato il contratto?', 'La data scritta nel contratto.');
  if (!s.data_fine) serve(e, 'data_fine', 'Quando finisce (o è finito)?', 'Con le proroghe, la data di fine attuale.');
  if (s.data_inizio && data(s.data_inizio) < data(CONTRATTI_TERMINE_DAL)) e.voci.push({ esito: 'forse', titolo: 'Contratto firmato prima del 5 maggio 2023', spiegazione: `${R.termine_dal_2023.testo} Per i contratti più vecchi valgono le regole del tempo: chiedi a un sindacato o a un avvocato.` });
  for (const p of c.problemi) e.voci.push({ esito: 'no', titolo: p.titolo, spiegazione: p.spiegazione });
  if (c.durata && !c.problemi.length) e.voci.push({ esito: 'si', titolo: 'Durata e proroghe nei limiti', spiegazione: `${R.termine_durata.testo} ${R.proroghe.testo}` });
  if (s.causale === 'esigenze') e.voci.push({ esito: 'forse', titolo: 'Attenzione alla data', spiegazione: R.termine_durata.avvertenza });
  if (s.causale === undefined && c.durata && durata(s.data_inizio, s.data_fine).oltre(12)) serve(e, 'causale', 'Il contratto indica un motivo?', R.termine_durata.testo);

  const finito = s.data_fine && data(s.data_fine) < oggi;
  if (c.impugnazione) {
    scad(c.impugnazione.giorno, 'Ultimo giorno per impugnare il contratto a termine', `180 giorni dalla fine del contratto, con un atto scritto (PEC o raccomandata).${notaFestivo(c.impugnazione)}`);
    if (c.deposito) scad(c.deposito.giorno, 'Ultimo giorno per il ricorso o la conciliazione', `180 giorni dalla spedizione dell'impugnazione.${notaFestivo(c.deposito, 'processo')}`);
  }
  const mesiLavorati = (c.durata?.mesi || 0) + (num(s.mesi_precedenti) || 0);
  if (c.precedenza && mesiLavorati >= R.precedenza.mesi && (c.durata?.giorni || mesiLavorati > R.precedenza.mesi)) {
    scad(c.precedenza, 'Ultimo giorno per chiedere la precedenza nelle assunzioni', R.precedenza.testo);
    e.voci.push({ esito: 'si', titolo: 'Hai diritto di precedenza', spiegazione: R.precedenza.testo });
  }
  if (c.problemi.length) {
    const scaduto = c.impugnazione && data(c.impugnazione.giorno) < oggi && !s.data_impugnazione;
    e.verdetto = scaduto
      ? { tono: 'no', titolo: `I 180 giorni per impugnare sono finiti il ${lungo(c.impugnazione.giorno)}`, testo: R.impugnazione_termine.testo }
      : { tono: 'si', titolo: 'Il contratto può essere trasformato a tempo indeterminato', testo: `${R.impugnazione_termine.testo} ${R.indennita_termine.testo}` };
    if (!scaduto && !s.data_impugnazione) e.documento = { tipo: 'impugnazione_termine', fine: c.impugnazione?.giorno, problemi: c.problemi.map((p) => p.titolo) };
  } else if (c.durata) {
    e.verdetto = { tono: 'si', titolo: finito ? `Contratto finito il ${lungo(s.data_fine)}` : `Il contratto scade il ${lungo(s.data_fine)}`, testo: `Non vediamo violazioni con i dati che hai dato. ${R.impugnazione_termine.testo}` };
  } else e.verdetto = { tono: 'dato', titolo: 'Inserisci le date del contratto', testo: R.termine_durata.testo };
  if (finito && mesiLavorati > R.precedenza.mesi && !e.documento) e.documento = { tipo: 'precedenza' };
  e.passi.push(
    { titolo: 'Raccogli i contratti', testo: 'Tutti i contratti e le proroghe con lo stesso datore, anche in somministrazione, con date e livello.' },
    { titolo: 'Impugna entro 180 giorni dalla fine', testo: R.impugnazione_termine.testo },
    { titolo: 'Fatti aiutare', testo: 'Un sindacato o un avvocato del lavoro possono verificare causali e calcoli.' },
  );
  e.rimandi.push(RIM.itl_conciliazione);
}

function tfr(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  e.fonti.push(fonte('tfr'), fonte('tfr_pagamento'));
  const q = s.domanda_tfr;
  if (!q) { serve(e, 'domanda_tfr', 'Che cosa ti serve sapere sul TFR?', 'Quando deve arrivare, l\'anticipo, o cosa fare se l\'azienda non paga.'); e.verdetto = { tono: 'dato', titolo: 'Il TFR', testo: R.tfr.testo }; return; }
  if (q === 'anticipo') {
    e.fonti.push(fonte('tfr_anticipo'), fonte('tfr_congedi'), fonte('tfr_fondo_pensione'));
    if (si(s.fondo_pensione)) {
      e.verdetto = { tono: 'forse', titolo: 'L\'anticipo lo chiedi al fondo pensione', testo: R.tfr_fondo_pensione.testo };
      e.voci.push({ esito: 'forse', titolo: 'Dal 2027', spiegazione: R.tfr_fondo_pensione.avvertenza });
      e.voci.push({ esito: 'forse', titolo: 'Il TFR rimasto in azienda', spiegazione: R.tfr_anticipo.testo });
      return;
    }
    const anni = num(s.anni_servizio);
    const motivo = s.motivo_anticipo;
    if (anni === null) serve(e, 'anni_servizio', 'Da quanti anni lavori in questa azienda?', 'Servono almeno 8 anni con lo stesso datore.');
    if (!motivo) serve(e, 'motivo_anticipo', 'Per che cosa ti serve?', 'Spese sanitarie, prima casa, congedi.');
    const okAnni = anni !== null ? anni >= R.tfr_anticipo.anni : null;
    const okMotivo = motivo ? motivo !== 'altro' : null;
    const gia = si(s.anticipo_gia);
    const maturato = num(s.tfr_maturato);
    if (maturato !== null) e.calcolo = { righe: [`al massimo il ${R.tfr_anticipo.percentuale}% di ${fmtEur(maturato)}: ${fmtEur(Math.round(maturato * R.tfr_anticipo.percentuale) / 100)}`] };
    if (gia) e.verdetto = { tono: 'no', titolo: 'L\'anticipo si ottiene una sola volta', testo: R.tfr_anticipo.testo };
    else if (okAnni === false) e.verdetto = { tono: 'no', titolo: `Servono 8 anni: ne hai ${fmtNum(anni)}`, testo: `${R.tfr_anticipo.testo} Il contratto collettivo o un accordo con il datore possono prevedere condizioni migliori.` };
    else if (okMotivo === false) e.verdetto = { tono: 'no', titolo: 'Il motivo non è tra quelli di legge', testo: `${R.tfr_anticipo.testo} ${R.tfr_congedi.testo} Il contratto collettivo o un accordo possono prevedere altri motivi.` };
    else if (okAnni && okMotivo) { e.verdetto = { tono: 'si', titolo: 'Puoi chiedere l\'anticipo del TFR', testo: R.tfr_anticipo.testo }; e.documento = { tipo: 'anticipo_tfr' }; }
    else e.verdetto = { tono: 'dato', titolo: 'L\'anticipo del TFR', testo: R.tfr_anticipo.testo };
    if (motivo === 'congedi') e.voci.push({ esito: 'si', titolo: 'Per i congedi', spiegazione: R.tfr_congedi.testo });
    e.voci.push({ esito: 'forse', titolo: 'Ci sono dei tetti per l\'azienda', spiegazione: 'Ogni anno il datore deve accogliere le richieste fino al 10% di chi ha 8 anni di anzianità e al 4% di tutti i dipendenti: se le richieste sono di più, decidono i criteri del contratto collettivo.' });
    return;
  }
  // pagamento o insolvenza
  e.fonti.push(fonte('fondo_garanzia'), fonte('fondo_tre_mesi'));
  e.rimandi.push(RIM.inps_fondo);
  if (!s.data_cessazione) serve(e, 'data_cessazione', 'Quando è finito il rapporto?', 'Il TFR è dovuto da quel giorno.');
  if (s.data_cessazione) {
    const presc = iso(aggiungiMesi(s.data_cessazione, 12 * R.tfr_pagamento.anni));
    scad(presc, 'Prescrizione del TFR', '5 anni dalla fine del rapporto. Una richiesta scritta interrompe la prescrizione.');
  }
  if (q === 'insolvente' || si(s.azienda_insolvente)) {
    e.verdetto = { tono: 'si', titolo: 'Il TFR lo paga il Fondo di garanzia dell\'INPS', testo: R.fondo_garanzia.testo };
    e.voci.push({ esito: 'si', titolo: 'Anche le ultime tre mensilità', spiegazione: R.fondo_tre_mesi.testo });
    e.passi.push(
      { titolo: 'Se c\'è una procedura', testo: 'Chiedi al curatore o al commissario di inserire il tuo credito (TFR e stipendi) nello stato passivo; poi fai la domanda all\'INPS, anche tramite patronato.' },
      { titolo: 'Se il datore non può fallire', testo: 'Serve prima un titolo (decreto ingiuntivo o diffida accertativa dell\'Ispettorato) e un pignoramento che non recuperi tutto.' },
    );
    e.fonti.push(fonte('decreto_ingiuntivo'), fonte('diffida_accertativa'));
  } else {
    const ritardo = s.data_cessazione ? giorniTra(data(s.data_cessazione), oggi) : null;
    e.verdetto = { tono: ritardo !== null && ritardo > 30 && !si(s.tfr_pagato) ? 'forse' : 'si', titolo: 'Il TFR è dovuto alla fine del rapporto', testo: `${R.tfr_pagamento.testo} Se non arriva, scrivi una diffida: la lettera qui sotto è pronta.` };
    if (!si(s.tfr_pagato) && s.data_cessazione) e.documento = { tipo: 'diffida', oggetto: 'tfr' };
    e.passi.push({ titolo: 'Controlla il contratto collettivo', testo: 'Molti contratti fissano entro quando va pagato il TFR.' }, { titolo: 'Diffida, poi Ispettorato o giudice', testo: `${R.messa_in_mora.testo} ${R.conciliazione_monocratica.testo}` });
    e.fonti.push(fonte('messa_in_mora'), fonte('conciliazione_monocratica'), fonte('interessi_lavoro'));
  }
  e.voci.push({ esito: 'forse', titolo: 'Come si calcola', spiegazione: R.tfr.testo });
}

function stipendio(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  e.fonti.push(fonte('messa_in_mora'), fonte('prescrizione'), fonte('decreto_ingiuntivo'), fonte('conciliazione_410'), fonte('conciliazione_monocratica'), fonte('diffida_accertativa'), fonte('interessi_lavoro'), fonte('busta_paga'));
  e.rimandi.push(RIM.itl_intervento, RIM.itl_conciliazione);
  if (!s.data_prima_non_pagata) serve(e, 'data_prima_non_pagata', 'Da quando non ti pagano?', 'Il giorno in cui doveva arrivare il primo stipendio non pagato.');
  else {
    const prud = iso(aggiungiMesi(s.data_prima_non_pagata, 12 * R.prescrizione.anni));
    scad(prud, 'Prescrizione prudente del primo stipendio non pagato', '5 anni dal giorno in cui era dovuto: è la lettura più prudente. Una diffida scritta interrompe la prescrizione.');
  }
  if (si(s.rapporto_finito) && s.data_cessazione) {
    const cass = iso(aggiungiMesi(s.data_cessazione, 12 * R.prescrizione.anni));
    scad(cass, 'Prescrizione dalla fine del rapporto (Corte di cassazione)', 'Per la Corte di cassazione (n. 26246/2022) nei rapporti privati a tempo indeterminato i 5 anni partono dalla fine del rapporto.');
  }
  const mesi = num(s.mesi_non_pagati), importo = num(s.importo_dovuto);
  if (importo !== null) e.calcolo = { righe: [`importo che chiedi: ${fmtEur(importo)}${mesi ? ` (${fmtNum(mesi)} mensilità)` : ''}, più interessi legali e rivalutazione (art. 429 c.p.c.)`] };
  e.verdetto = { tono: 'si', titolo: 'Prima la diffida scritta, poi Ispettorato o giudice', testo: `${R.messa_in_mora.testo} ${R.prescrizione.testo}` };
  if (si(s.azienda_insolvente)) {
    e.fonti.push(fonte('fondo_tre_mesi'), fonte('fondo_garanzia'));
    e.rimandi.push(RIM.inps_fondo);
    e.voci.push({ esito: 'si', titolo: 'Se l\'azienda è insolvente', spiegazione: R.fondo_tre_mesi.testo });
  }
  if (no(s.buste_paga)) e.voci.push({ esito: 'no', titolo: 'Non ricevi la busta paga', spiegazione: `${R.busta_paga.testo} Segnalalo nella richiesta di intervento all'Ispettorato.` });
  else if (si(s.buste_paga)) e.voci.push({ esito: 'si', titolo: 'Hai le buste paga', spiegazione: 'Sono una prova scritta utile per il decreto ingiuntivo e per l\'Ispettorato.' });
  if (!si(s.rapporto_finito)) e.voci.push({ esito: 'forse', titolo: 'Se gli stipendi non arrivano da mesi', spiegazione: `Il mancato pagamento può essere giusta causa di dimissioni, con l'indennità di mancato preavviso e la NASpI. ${R.dimissioni_giusta_causa.testo}` });
  e.fonti.push(fonte('dimissioni_giusta_causa'));
  e.documento = { tipo: 'diffida', oggetto: 'stipendio' };
  e.passi.push(
    { titolo: 'Manda la diffida', testo: 'Con PEC o raccomandata: indica mesi e importi e un termine per pagare (di solito 8-15 giorni). La lettera qui sotto è pronta.' },
    { titolo: 'Chiedi l\'intervento dell\'Ispettorato', testo: `${R.conciliazione_monocratica.testo} ${R.diffida_accertativa.testo}` },
    { titolo: 'Oppure il decreto ingiuntivo', testo: R.decreto_ingiuntivo.testo },
    { titolo: 'O la conciliazione', testo: R.conciliazione_410.testo },
  );
}

function ferie(s, e, oggi) {
  const scad = scadenziere(e, oggi);
  e.fonti.push(fonte('ferie'), fonte('ferie_monetizzazione'), fonte('ferie_periodo'), fonte('permessi_104'), fonte('permessi_lutto'));
  const anno = num(s.anno_ferie);
  const sf = anno !== null ? scadenzeFerie(anno) : null;
  const godute = num(s.settimane_godute);
  const finito = si(s.rapporto_finito);
  if (sf && !finito) {
    scad(sf.dueSettimane, `Entro oggi almeno 2 settimane delle ferie ${anno}`, 'Nell\'anno di maturazione, consecutive se le chiedi.');
    scad(sf.resto, `Entro oggi le altre 2 settimane delle ferie ${anno}`, '18 mesi dopo la fine dell\'anno di maturazione, salvo regole diverse del contratto collettivo.');
  }
  if (finito) {
    const gg = num(s.giorni_non_goduti);
    e.verdetto = { tono: 'si', titolo: 'Le ferie non godute vanno pagate', testo: `${R.ferie_monetizzazione.testo} Controlla l'ultima busta paga: deve esserci la voce delle ferie residue.` };
    if (gg) e.calcolo = { righe: [`ferie residue da pagare: ${fmtNum(gg)} giorni (il valore di un giorno lo stabilisce il contratto collettivo)`] };
    if (no(s.ferie_pagate)) e.documento = { tipo: 'diffida', oggetto: 'ferie' };
  } else if (sf && godute !== null) {
    const min = R.ferie.settimane / 2;
    if (data(sf.dueSettimane) < oggi && godute < min) e.verdetto = { tono: 'no', titolo: `Nel ${anno} hai fatto ${fmtNum(godute)} settimane: la legge ne vuole almeno 2`, testo: `${R.ferie.testo} Le ferie non godute non si perdono per questo: chiedi per iscritto di poterle fare. Il datore deve metterti in condizione di farle.` };
    else e.verdetto = { tono: 'si', titolo: `Le ferie ${anno}: 2 settimane entro il ${lungo(sf.dueSettimane)}, le altre entro il ${lungo(sf.resto)}`, testo: R.ferie.testo };
  } else {
    e.verdetto = { tono: 'si', titolo: 'Almeno 4 settimane di ferie pagate all\'anno', testo: `${R.ferie.testo} ${R.ferie_monetizzazione.testo}` };
    if (anno === null) serve(e, 'anno_ferie', 'Di quale anno sono le ferie?', 'Calcoliamo entro quando vanno fatte.');
  }
  e.voci.push({ esito: 'si', titolo: 'Chi sceglie il periodo', spiegazione: R.ferie_periodo.testo });
  e.voci.push({ esito: 'si', titolo: 'Permessi per assistere un familiare', spiegazione: R.permessi_104.testo });
  e.voci.push({ esito: 'si', titolo: 'Permessi per lutto o grave infermità', spiegazione: R.permessi_lutto.testo });
  e.voci.push({ esito: 'forse', titolo: 'Ferie oltre il minimo e altri permessi', spiegazione: 'Giorni di ferie in più, permessi retribuiti (ROL, ex festività), congedo matrimoniale e permessi per esami li stabilisce il contratto collettivo: controlla il tuo.' });
  e.passi.push({ titolo: 'Chiedi le ferie per iscritto', testo: 'Il datore stabilisce il periodo, ma deve permetterti di farle e comunicartelo prima.' });
}

/** Le voci della busta paga, spiegate senza calcoli. */
export const VOCI_BUSTA = [
  ['Dati del datore e tuoi', 'Nome, qualifica, livello, data di assunzione e contratto collettivo applicato con il suo codice: devono esserci per legge.', 'busta_paga'],
  ['Periodo di paga', 'Il mese (o le settimane) a cui si riferisce la retribuzione.', 'busta_paga'],
  ['Retribuzione lorda', 'Paga base (minimo tabellare del tuo livello), contingenza, scatti di anzianità, superminimo: la somma prima di contributi e tasse.', null],
  ['Ore e presenze', 'Ore ordinarie, straordinari, notturni, festivi con le maggiorazioni del contratto collettivo; assenze per ferie, permessi, malattia.', null],
  ['Contributi a tuo carico', 'La parte di contributi previdenziali trattenuta in busta: vanno all\'INPS per la tua pensione e le altre prestazioni.', null],
  ['IRPEF e addizionali', 'Le imposte trattenute dal datore come sostituto d\'imposta, con le detrazioni; le addizionali regionale e comunale. Dal 1° gennaio 2027 le regole sono nel nuovo Testo unico delle imposte sui redditi (d.lgs. 117/2026).', null],
  ['Ratei di tredicesima e quattordicesima', 'La quota mensile delle mensilità aggiuntive; la quattordicesima c\'è solo se la prevede il tuo contratto collettivo.', null],
  ['TFR', 'La quota dell\'anno è la retribuzione annua divisa per 13,5. In busta trovi il TFR maturato e, se l\'hai scelto, quello versato al fondo pensione.', 'tfr'],
  ['Ferie e permessi', 'Giorni maturati, goduti e residui: controlla che i residui tornino da un mese all\'altro.', 'ferie'],
  ['Netto in busta', 'Quello che ricevi: lordo meno contributi e tasse, più eventuali somme esenti o rimborsi.', null],
];

function bustaPaga(s, e) {
  e.fonti.push(fonte('busta_paga'), fonte('tfr'), fonte('ferie'));
  e.verdetto = { tono: 'si', titolo: 'La busta paga va consegnata con ogni stipendio', testo: R.busta_paga.testo };
  for (const [titolo, spiegazione] of VOCI_BUSTA) e.voci.push({ esito: 'si', titolo, spiegazione });
  e.voci.push({ esito: 'forse', titolo: 'Il conto della tua busta si fa in un altro strumento', spiegazione: '«Leggo la mia busta paga» calcola il netto dal lordo e ti dice cosa non torna. Le voci del contratto collettivo le controlla il sindacato o un consulente del lavoro.' });
  e.rimandi.push({ titolo: 'Leggo la mia busta paga: dal lordo al netto', url: '../busta-paga/' });
  e.passi.push({ titolo: 'Conserva tutte le buste paga', testo: 'Sono la prova di quanto ti spetta e di quanto hai ricevuto, anche per il TFR e la pensione.' });
  if (no(s.buste_paga)) { e.voci.unshift({ esito: 'no', titolo: 'Non ti danno la busta paga', spiegazione: R.busta_paga.testo }); e.rimandi.push(RIM.itl_intervento); }
}

/**
 * Valuta una situazione di lavoro dipendente nel settore privato.
 * @param {object} s  s.caso in CASI; le altre chiavi sono le risposte (vedi src/domande.js).
 *   s.provincia (sigla, facoltativa) aggiunge la sede dell'Ispettorato del lavoro con la PEC.
 * @param {object} opz { oggi: 'AAAA-MM-GG' }
 * @returns {{caso, verdetto:{tono,titolo,testo}, voci, scadenze, passi, fonti, rimandi, documento, calcolo, ispettorato}}
 */
export function valutaLavoro(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(s.caso || null);
  const casi = { licenziamento, contestazione, dimissioni, termine, tfr, stipendio, ferie, busta_paga: bustaPaga };
  if (!casi[s.caso]) {
    e.verdetto = { tono: 'dato', titolo: 'Scegli la situazione', testo: 'Licenziamento, contestazione disciplinare, dimissioni, contratto a termine, TFR, stipendio non pagato, ferie e permessi, busta paga.' };
    return e;
  }
  casi[s.caso](s, e, oggi);
  if (e.voci.some((v) => v.esito === 'dato') && e.verdetto?.tono === 'si' && !e.scadenze.length) e.verdetto = { ...e.verdetto, tono: 'dato' };
  e.ispettorato = s.provincia ? ispettorato(s.provincia) : null;
  e.rimandi = unici([...e.rimandi, RIM.itl_sedi]);
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  const avv = [...new Set(e.fonti.map((f) => R[f.id]?.avvertenza).filter(Boolean))];
  e.avvertenze = avv;
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaLavoro in testo semplice, per il server MCP. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  if (esito.calcolo?.regime) {
    righe.push(`Tutele: ${esito.calcolo.regime}.`);
    for (const [k, x] of esito.calcolo.righe) righe.push(`- ${k}: ${x}`);
    righe.push(esito.calcolo.nota);
  } else if (esito.calcolo?.righe) righe.push(...esito.calcolo.righe.map((r) => `Calcolo: ${r}`));
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.scadenze?.length) {
    righe.push('Scadenze:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.ispettorato) {
    const i = esito.ispettorato;
    righe.push(i.fuori ? `Ispettorato del lavoro (${i.provincia}): ${i.fuori}` : `Ispettorato del lavoro competente per ${i.provincia}: ${i.nome}${i.indirizzo ? `, ${i.indirizzo}` : ''}, PEC ${i.pec} (${i.url}).`);
  }
  for (const a of esito.avvertenze || []) righe.push(`Attenzione: ${a}`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  if (esito.rimandi?.length) {
    righe.push('Dove rivolgersi: sindacato o patronato (assistenza gratuita o a basso costo), Ispettorato territoriale del lavoro, avvocato del lavoro.');
    for (const r of esito.rimandi) righe.push(`- ${r.titolo}: ${r.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale: per una causa serve un avvocato.');
  return righe.join('\n');
}
