// Regole di «Infortunio sul lavoro e malattia professionale». Funzioni pure, senza DOM: le usano la
// pagina, i test, lo sportello e il server MCP. Ogni termine, percentuale e testo viene da
// infortunio/dati/fonti.json (norme lette il 13/12/2026 su Normattiva e sul sito INAIL, contratto
// collettivo del lavoro domestico su Brocardi; vedi scripts/infortunio-dati.py e l'elenco dei siti
// e dei robots.txt in fonti.json).
//
//   valutaInfortunio(s, { oggi })  copertura, obblighi e scadenze, stima dell'indennità giornaliera,
//                                  danno biologico, opposizione, revisione, lettere, fonti
//   copertura(s)                   se l'evento rientra nella tutela INAIL (lavoro, tragitto, malattia)
//   stimaIndennita(s)              giorni e importi stimati: datore (giorno dell'evento e carenza) e INAIL
//   dannoBiologico(s)              franchigia, capitale o rendita secondo la percentuale
//   testo(esito)                   l'esito in testo semplice (per il server MCP)
//
// Tool MCP proposto: infortunio_lavoro({ tipo_evento, chi, data_evento, mezzo, mezzo_necessario,
//   deviazione, scuola_lavoro, tabellata, prognosi_giorni, data_avviso, fine_inabilita, tipo_paga,
//   paga_mensile, paga_oraria, ore_settimanali, anzianita, decisione, data_decisione, grado,
//   data_rendita, data_opposizione, oggi }) → testo(valutaInfortunio(...))

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

export const EVENTI = [
  ['lavoro', 'Mi sono fatto male mentre lavoravo'],
  ['itinere', 'Mi sono fatto male nel tragitto tra casa e lavoro'],
  ['malattia', 'Ho una malattia che può dipendere dal lavoro'],
];
export const CHI = [
  ['dipendente', 'Lavoratore dipendente (anche apprendista, a termine, in somministrazione)'],
  ['collaboratore', 'Collaboratore coordinato e continuativo (co.co.co.)'],
  ['domestico', 'Colf, badante o baby sitter assunta da una famiglia'],
  ['studente', 'Studente, anche in formazione scuola-lavoro (l\'ex alternanza)'],
];
export const MEZZI = [
  ['piedi', 'A piedi o con i mezzi pubblici'],
  ['bici', 'In bicicletta'],
  ['privato', 'In auto, moto, scooter o monopattino'],
];
export const DECISIONI = [
  ['attesa', 'Non ha ancora deciso o non so'],
  ['riconosciuto', 'Ha riconosciuto l\'infortunio o la malattia e mi paga'],
  ['respinto', 'Ha detto che non è un infortunio sul lavoro o una malattia professionale'],
  ['fine_temporanea', 'Ha chiuso l\'indennità prima che io potessi tornare a lavorare'],
  ['postumi', 'Ha valutato il danno permanente (la percentuale)'],
];
export const ANZIANITA = [['fino6', 'Fino a 6 mesi'], ['6m2a', 'Da 6 mesi a 2 anni'], ['oltre2', 'Più di 2 anni']];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ');
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana: 2.500 €, 121,10 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';
const tondo = (n) => Math.round(n * 100) / 100;

/** Numero da stringa o numero; accetta la virgola decimale e i punti delle migliaia. null se manca. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€|%/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const pos = (x) => { const n = num(x); return n !== null && n > 0 ? n : null; };

/** Aggiunge mesi «secondo il calendario comune»: 31 agosto + 6 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

const malattia = (s) => s.tipo_evento === 'malattia';
/** Chi riceve l'avviso e fa la denuncia, con l'articolo: «il datore di lavoro», «la famiglia che ti ha assunto»… */
export function chiDenuncia(s) {
  return { dipendente: 'il datore di lavoro', collaboratore: 'il committente', domestico: 'la famiglia che ti ha assunto (il datore di lavoro domestico)', studente: 'la scuola o l\'istituto di formazione' }[s.chi] || 'il datore di lavoro';
}

// ---------- la copertura ----------

/**
 * Se l'evento rientra nella tutela INAIL.
 * @returns {{ stato: 'si'|'forse'|'no'|'dato', motivi: string[], regole: string[], mancano: string[] }}
 */
export function copertura(s = {}) {
  const mancano = [];
  if (!s.tipo_evento) mancano.push('tipo_evento');
  if (!s.chi) mancano.push('chi');
  if (mancano.length) return { stato: 'dato', motivi: [], regole: [], mancano };
  const motivi = [], regole = [];
  let stato = 'si';
  if (s.chi === 'studente') regole.push('studenti');
  if (s.chi === 'collaboratore') { regole.push('collaboratori'); motivi.push(R.collaboratori.testo.split('. ')[0] + '.'); }
  if (s.chi === 'domestico') regole.push('colf_denuncia');
  if (s.tipo_evento === 'lavoro') {
    regole.push('indennizzabile');
  } else if (s.tipo_evento === 'itinere') {
    regole.push('itinere', 'itinere_mezzo', 'itinere_esclusi');
    if (s.chi === 'studente') {
      if (falso(s.scuola_lavoro)) { stato = 'no'; motivi.push('Per gli studenti il tragitto è coperto solo se andavi o tornavi dal luogo della formazione scuola-lavoro (l\'ex alternanza).'); }
      else if (s.scuola_lavoro === undefined) { stato = 'forse'; mancano.push('scuola_lavoro'); motivi.push('Per gli studenti il tragitto è coperto quando si va o si torna dal luogo della formazione scuola-lavoro.'); }
    }
    if (vero(s.deviazione)) { stato = 'forse'; motivi.push('Una sosta o una deviazione per motivi tuoi non è coperta, salvo forza maggiore, esigenze essenziali e improrogabili o obblighi penali.'); }
    if (s.mezzo === 'privato') {
      if (falso(s.mezzo_necessario)) { stato = 'forse'; motivi.push('Con un mezzo privato sei coperto solo se usarlo era necessario: per esempio niente mezzi pubblici adatti, orari incompatibili, distanze lunghe a piedi.'); }
      else if (s.mezzo_necessario === undefined) mancano.push('mezzo_necessario');
    }
    if (s.mezzo === 'bici') motivi.push('In bicicletta il mezzo è sempre considerato necessario.');
    if (!s.mezzo) mancano.push('mezzo');
  } else if (malattia(s)) {
    regole.push('malattie_tabellate', 'malattia_dopo');
    if (s.tabellata === 'si') motivi.push('Malattia nelle tabelle e lavorazione nelle tabelle: l\'origine professionale si presume.');
    else { stato = 'forse'; motivi.push('Se la malattia non è nelle tabelle (o non sai se c\'è) devi dimostrare tu che viene dal lavoro: un patronato e un medico del lavoro possono aiutarti.'); }
  }
  const pg = num(s.prognosi_giorni);
  if (!malattia(s) && pg !== null && pg <= R.indennizzabile.giorni && pg >= 0) {
    motivi.push(`Con una prognosi fino a ${R.indennizzabile.giorni} giorni (escluso quello dell'infortunio) l'INAIL non paga l'indennità e il datore non deve fare la denuncia, salvo che la prognosi si allunghi. Avvisa comunque il datore.`);
  }
  return { stato, motivi, regole, mancano };
}

// ---------- l'indennità per inabilità temporanea ----------

/** Retribuzione giornaliera stimata (artt. 116-117): un sesto della settimana; stipendio mensile / 26. */
export function retribuzioneGiornaliera(s = {}) {
  if (s.tipo_paga === 'oraria') {
    const h = pos(s.paga_oraria), ore = pos(s.ore_settimanali);
    if (h === null || ore === null) return null;
    return { euro: tondo((h * ore) / R.retribuzione.divisore_settimana), come: `${fmtEur(h)} l'ora per ${ore} ore a settimana, diviso ${R.retribuzione.divisore_settimana}` };
  }
  const m = pos(s.paga_mensile);
  if (m === null) return null;
  return { euro: tondo(m / R.retribuzione.divisore_mese), come: `${fmtEur(m)} al mese diviso ${R.retribuzione.divisore_mese}` };
}

/**
 * Stima dell'indennità per inabilità temporanea: giorni contati dal giorno dopo l'evento fino all'ultimo
 * giorno in cui non puoi lavorare. Giorno dell'evento: retribuzione intera dal datore (art. 73).
 * Giorni 1-3: carenza, almeno il 60% dal datore (art. 73); per il lavoro domestico il 100% (CCNL art. 29).
 * Dal giorno 4: INAIL 60% fino al 90°, 75% dal 91° (art. 68).
 * @returns {null | { giorni, giornaliera, come, carenza:{giorni, percentuale, euro}, inail60:{giorni, euro}, inail75:{giorni, euro}, totaleInail, nota?, niente? }}
 */
export function stimaIndennita(s = {}) {
  const de = data(s.data_evento), df = data(s.fine_inabilita);
  if (!de || !df || df < de) return null;
  const giorni = giorniTra(de, df);
  if (s.chi === 'studente') return { giorni, niente: true, nota: R.studenti_prestazioni.testo.split('. ')[0] + '.' };
  const rg = retribuzioneGiornaliera(s);
  const T = R.temporanea;
  const carGiorni = Math.min(giorni, R.carenza.giorni);
  const carPerc = s.chi === 'domestico' ? R.colf_carenza.percentuale : R.carenza.percentuale;
  const g60 = Math.max(0, Math.min(giorni, T.soglia_giorni) - (T.dal_giorno - 1));
  const g75 = Math.max(0, giorni - T.soglia_giorni);
  const out = {
    giorni, giornaliera: rg?.euro ?? null, come: rg?.come ?? null,
    carenza: { giorni: carGiorni, percentuale: carPerc, euro: rg ? tondo(carGiorni * rg.euro * carPerc / 100) : null },
    inail60: { giorni: g60, euro: rg ? tondo(g60 * rg.euro * T.percentuale / 100) : null },
    inail75: { giorni: g75, euro: rg ? tondo(g75 * rg.euro * T.percentuale_dopo / 100) : null },
  };
  out.totaleInail = rg ? tondo(out.inail60.euro + out.inail75.euro) : null;
  if (giorni <= R.indennizzabile.giorni) out.nota = `Con ${giorni} ${giorni === 1 ? 'giorno' : 'giorni'} di inabilità l'INAIL non paga: restano il giorno dell'infortunio e la carenza a carico del datore.`;
  if (s.chi === 'collaboratore') out.nota = 'Per i collaboratori la base sono i compensi: l\'INAIL applica i limiti minimo e massimo che fissa ogni anno, quindi l\'importo può cambiare.';
  return out;
}

// ---------- il danno permanente ----------

/** @returns {null | { fascia: 'franchigia'|'capitale'|'rendita', grado, titolo, testo, regole }} */
export function dannoBiologico(s = {}) {
  const g = num(s.grado);
  if (g === null || g < 0 || g > 100) return null;
  const D = R.danno_biologico;
  if (data(s.data_evento) && data(s.data_evento) < data(R.prima_2000.dal)) return { fascia: 'vecchie', grado: g, titolo: 'Evento prima del 25 luglio 2000', testo: R.prima_2000.testo, regole: ['prima_2000'] };
  if (g < D.minimo) return { fascia: 'franchigia', grado: g, titolo: `${g}%: sotto il ${D.minimo}% non c'è indennizzo`, testo: `Sotto il ${D.minimo}% l'INAIL non paga il danno permanente. Se le conseguenze peggiorano, entro ${R.aggravamento.anni} anni dall'infortunio (${R.aggravamento.anni_malattia} per la malattia professionale) puoi chiedere una nuova valutazione con un certificato medico.`, regole: ['danno_biologico', 'aggravamento'] };
  if (g < D.rendita_da) return { fascia: 'capitale', grado: g, titolo: `${g}%: ti spetta un indennizzo in capitale`, testo: R.capitale.testo, regole: ['danno_biologico', 'capitale', 'aggravamento'] };
  return { fascia: 'rendita', grado: g, titolo: `${g}%: ti spetta una rendita`, testo: R.rendita.testo, regole: ['danno_biologico', 'rendita', 'revisione'] };
}

// ---------- la valutazione completa ----------

const PERCORSO = (s) => (s.chi === 'studente' ? 'la scuola' : chiDenuncia(s));
const A = { dipendente: 'al datore di lavoro', collaboratore: 'al committente', domestico: 'alla famiglia', studente: 'alla scuola' };
const DA = { dipendente: 'dal datore di lavoro', collaboratore: 'dal committente', domestico: 'dalla famiglia', studente: 'dalla scuola' };

/**
 * @param s risposte del questionario
 * @param {{ oggi?: string }} opz
 */
export function valutaInfortunio(s = {}, { oggi } = {}) {
  const oggiD = data(oggi) || oggiDi();
  const e = { verdetto: null, copertura: null, stima: null, danno: null, voci: [], scadenze: [], passi: [], lettere: [], fonti: [], rimandi: [], subito: [] };
  const usa = (...ids) => { for (const id of ids) e.fonti.push(fonte(id)); };
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push({ esito, titolo, spiegazione, ...(dato ? { dato } : {}) });
  const scad = (d, titolo, testo, regola, tipo = 'scadenza') => {
    if (!d) return;
    const g = giorniTra(oggiD, d);
    e.scadenze.push({ data: iso(d), titolo, testo, regola, tipo, scaduta: g < 0, giorniMancanti: Math.max(0, g) });
  };

  const cop = copertura(s);
  e.copertura = cop;
  if (cop.stato === 'dato') {
    e.verdetto = { tono: 'dato', titolo: 'Dimmi cosa è successo e che lavoro fai', testo: 'Bastano tre risposte per sapere chi deve fare cosa e entro quando: che cosa è successo, che rapporto di lavoro hai, in che giorno.' };
    for (const id of cop.mancano) voce('dato', id === 'chi' ? 'Che lavoro fai?' : 'Che cosa è successo?', 'Serve per sapere chi fa la denuncia e quali regole valgono.', id);
    usa('avviso_datore', 'certificato', 'denuncia');
    e.subito = passiSubito(s);
    return chiudi(e);
  }
  usa(...cop.regole);
  const de = data(s.data_evento);
  const mp = malattia(s);
  const chi = PERCORSO(s);

  // 1. cosa fare subito
  e.subito = passiSubito(s);
  usa('avviso_datore', 'certificato');
  if (mp) usa('avviso_malattia', 'denuncia_malattia');
  else usa('denuncia', 'denuncia_morte');
  usa('denuncia_tua', 'patronati');

  // 2. la copertura
  if (cop.stato === 'si') voce('si', mp ? 'Malattia tabellata: origine professionale presunta' : s.tipo_evento === 'itinere' ? 'Il tragitto è coperto' : 'È un infortunio coperto dall\'INAIL', cop.motivi.join(' ') || (s.tipo_evento === 'lavoro' ? R.indennizzabile.testo : ''));
  else if (cop.stato === 'forse') voce('forse', mp ? 'L\'origine professionale va dimostrata' : 'La copertura dipende da alcuni dettagli', cop.motivi.join(' '), cop.mancano[0]);
  else voce('no', 'Questo tragitto non sembra coperto', cop.motivi.join(' '));
  for (const id of cop.mancano.filter((x) => ['mezzo', 'mezzo_necessario'].includes(x) && cop.stato === 'si')) voce('dato', id === 'mezzo' ? 'Come ti spostavi?' : 'Il mezzo privato era necessario?', R.itinere_mezzo.testo, id);

  if (!de) {
    voce('dato', mp ? 'Quando si è manifestata la malattia?' : 'In che giorno è successo?', 'Da questa data partono la prescrizione di tre anni e i calcoli.', 'data_evento');
  }

  // 3. avviso e denuncia
  const pg = num(s.prognosi_giorni);
  const da = data(s.data_avviso);
  if (mp) {
    if (de) scad(aggiungiGiorni(de, R.avviso_malattia.giorni), 'Ultimo giorno per comunicare la malattia al datore', R.avviso_malattia.testo, 'avviso_malattia', 'tuo');
    if (da && s.denuncia_fatta !== 'si') scad(aggiungiGiorni(da, R.denuncia_malattia.giorni), `Entro questo giorno ${chi} deve fare la denuncia all'INAIL`, `${R.denuncia_malattia.giorni} giorni da quando gli hai dato il certificato.`, 'denuncia_malattia', 'loro');
  } else if (da && s.denuncia_fatta !== 'si' && (pg === null || pg > R.indennizzabile.giorni)) {
    const gg = s.chi === 'domestico' ? R.colf_denuncia.giorni : R.denuncia.giorni;
    scad(aggiungiGiorni(da, gg), `Entro questo giorno ${chi} deve fare la denuncia all'INAIL`, `${gg} giorni da quando ha ricevuto i riferimenti del certificato medico.${s.chi === 'domestico' ? ' Con la prognosi oltre 30 giorni la famiglia avvisa anche la pubblica sicurezza, se non usa i servizi telematici dell\'INAIL.' : ''}`, s.chi === 'domestico' ? 'colf_denuncia' : 'denuncia', 'loro');
  } else if (!da && s.chi !== 'studente' && (!s.decisione || s.decisione === 'attesa')) {
    voce('dato', `Quando hai dato ${A[s.chi] || 'al datore di lavoro'} i riferimenti del certificato?`, `Da quel giorno partono i ${mp ? R.denuncia_malattia.giorni : R.denuncia.giorni} giorni per la denuncia all'INAIL.`, 'data_avviso');
  }
  if (s.denuncia_fatta === 'no' && da) {
    const lim = aggiungiGiorni(da, mp ? R.denuncia_malattia.giorni : R.denuncia.giorni);
    if (lim < oggiD) voce('no', 'La denuncia è in ritardo', `${R.denuncia_tua.testo.split('. ')[0]}. Puoi anche farti assistere da un patronato, gratis.`);
  }

  // 4. lavoro domestico: il posto
  if (s.chi === 'domestico') {
    usa('colf_carenza', 'colf_posto');
    const P = R.colf_posto;
    const gp = { fino6: P.giorni_fino6, '6m2a': P.giorni_6m2a, oltre2: P.giorni_oltre2 }[s.anzianita];
    if (gp && de) scad(aggiungiGiorni(de, gp), 'Fino a questo giorno il posto è conservato', `${gp} giorni di calendario secondo il contratto collettivo del lavoro domestico.`, 'colf_posto', 'info');
    else if (!s.anzianita) voce('dato', 'Da quanto lavori per quella famiglia?', P.testo, 'anzianita');
  }

  // 5. la stima dell'indennità
  const st = stimaIndennita(s);
  e.stima = st;
  if (st) {
    usa('carenza', 'temporanea', 'retribuzione');
    if (s.chi === 'studente') usa('studenti_prestazioni');
    if (!st.niente && st.giornaliera === null) voce('dato', 'Quanto guadagni?', 'Con lo stipendio lordo (o la paga oraria e le ore) stimo quanto ti paga l\'INAIL.', s.tipo_paga === 'oraria' ? 'paga_oraria' : 'paga_mensile');
  } else if (!mp || de) {
    if (s.chi !== 'studente' && !s.fine_inabilita) voce('dato', 'Fino a quando non puoi lavorare?', 'Con l\'ultimo giorno di prognosi stimo l\'indennità giornaliera dell\'INAIL.', 'fine_inabilita');
  }

  // 6. prescrizione
  usa('prescrizione');
  let prescr = null;
  if (de) {
    prescr = aggiungiMesi(de, R.prescrizione.anni * 12);
    const dop = data(s.data_opposizione);
    if (dop) prescr = aggiungiGiorni(prescr, R.prescrizione.sospensione_giorni);
    scad(prescr, 'Prescrizione: ultimo giorno per le prestazioni INAIL', `${R.prescrizione.anni} anni dal giorno ${mp ? 'in cui la malattia si è manifestata' : 'dell\'infortunio'}${dop ? `, più ${R.prescrizione.sospensione_giorni} giorni di sospensione per l'opposizione` : ''}. Se la pratica è aperta all'INAIL, la prescrizione è sospesa mentre la esamina.`, 'prescrizione', 'tuo');
  }

  // 7. la decisione dell'INAIL: opposizione
  const dd = data(s.data_decisione);
  const contestabile = ['respinto', 'fine_temporanea', 'postumi'].includes(s.decisione);
  let finOpp = null;
  if (contestabile) {
    usa('opposizione', 'opposizione_inail');
    if (dd) {
      finOpp = aggiungiGiorni(dd, R.opposizione.giorni);
      if (!s.data_opposizione) scad(finOpp, 'Ultimo giorno per l\'opposizione all\'INAIL', `${R.opposizione.giorni} giorni da quando hai ricevuto la comunicazione. Mandala con raccomandata con ricevuta di ritorno o PEC, con un certificato medico.`, 'opposizione', 'tuo');
    } else voce('dato', 'Quando hai ricevuto la lettera dell\'INAIL?', `Da quel giorno hai ${R.opposizione.giorni} giorni per l'opposizione.`, 'data_decisione');
    const dop = data(s.data_opposizione);
    if (dop) {
      scad(aggiungiGiorni(dop, R.opposizione.giorni_risposta), 'Senza risposta da qui puoi andare dal giudice del lavoro', `L'INAIL ha ${R.opposizione.giorni_risposta} giorni dalla ricevuta dell'opposizione per rispondere.`, 'opposizione', 'info');
      scad(aggiungiGiorni(dop, R.opposizione_inail.giorni), 'Il procedimento di opposizione si considera concluso', `${R.opposizione_inail.giorni} giorni: da qui il ricorso al Tribunale del lavoro, con un avvocato, entro la prescrizione.`, 'opposizione_inail', 'info');
    }
    e.lettere.push('opposizione');
  }

  // 8. il danno permanente
  const db = dannoBiologico(s);
  e.danno = db;
  if (db) {
    usa(...db.regole);
    voce(db.fascia === 'franchigia' ? 'forse' : 'si', db.titolo, db.testo);
    if (de && ['franchigia', 'capitale'].includes(db.fascia)) {
      scad(aggiungiMesi(de, (mp ? R.aggravamento.anni_malattia : R.aggravamento.anni) * 12), 'Ultimo giorno per chiedere la revisione per aggravamento', `${mp ? R.aggravamento.anni_malattia : R.aggravamento.anni} anni dal${mp ? 'la malattia professionale' : 'l\'infortunio'}, con un certificato medico.`, 'aggravamento', 'info');
    }
    if (db.fascia === 'rendita') {
      const dr = data(s.data_rendita);
      if (dr && !mp) {
        const primaA = aggiungiMesi(de || dr, 12), primaB = aggiungiMesi(dr, 6);
        const prima = primaA > primaB ? primaA : primaB;
        scad(prima, 'Da questo giorno puoi chiedere la prima revisione della rendita', 'Almeno un anno dall\'infortunio e sei mesi dall\'inizio della rendita.', 'revisione', 'info');
        scad(aggiungiMesi(dr, R.revisione.anni * 12), 'Ultimo giorno per la revisione della rendita', `${R.revisione.anni} anni dall'inizio della rendita.`, 'revisione', 'info');
      } else if (dr && mp) {
        scad(aggiungiMesi(dr, R.revisione.anni_malattia * 12), 'Ultimo giorno per la revisione della rendita', `${R.revisione.anni_malattia} anni dall'inizio della rendita per malattia professionale.`, 'revisione', 'info');
      } else voce('dato', 'Da quando ricevi la rendita?', 'Serve per calcolare quando puoi chiedere la revisione.', 'data_rendita');
    }
  } else if (s.decisione === 'postumi') voce('dato', 'Che percentuale ha riconosciuto l\'INAIL?', R.danno_biologico.testo, 'grado');
  if (!db) usa('danno_biologico');

  // 9. verdetto
  e.verdetto = verdetto(s, { cop, st, db, finOpp, prescr, oggiD, de, mp });

  // 10. passi, lettere, rimandi
  e.passi.push(
    { titolo: mp ? 'Fai fare il certificato di malattia professionale' : 'Fai fare il certificato medico di infortunio', testo: R.certificato.testo },
    { titolo: `Avvisa per iscritto ${chi}`, testo: mp ? R.avviso_malattia.testo : R.avviso_datore.testo },
    { titolo: 'Controlla che la denuncia arrivi all\'INAIL', testo: `${mp ? R.denuncia_malattia.testo : s.chi === 'domestico' ? R.colf_denuncia.testo : R.denuncia.testo} ${R.denuncia_tua.testo}` },
    { titolo: 'Chiedi aiuto a un patronato, è gratis', testo: R.patronati.testo },
    { titolo: 'Chiedi la copia del fascicolo se qualcosa non torna', testo: R.accesso.testo },
  );
  usa('accesso');
  e.lettere.unshift('avviso');
  e.lettere.splice(1, 0, 'atti');
  e.rimandi.push({ href: '../chiedo-gli-atti/', testo: 'Chiedo gli atti: se l\'INAIL non risponde alla richiesta del fascicolo' });
  if (s.tipo_evento === 'itinere') e.rimandi.push({ href: '../incidente/', testo: 'Incidente stradale e assicurazione: se nel tragitto c\'era un altro veicolo, il risarcimento dall\'assicurazione si chiede a parte' });
  if (s.chi !== 'studente') e.rimandi.push({ href: '../lavoro/', testo: 'Lavoro: i tuoi diritti: stipendi, licenziamento, contestazioni durante e dopo l\'assenza' });
  if (s.chi === 'domestico') e.rimandi.push({ href: '../colf-badanti/', testo: 'Colf, badanti e baby sitter: contributi, ferie e costi per la famiglia' });
  return chiudi(e);
}

function passiSubito(s) {
  const mp = malattia(s);
  const chi = PERCORSO(s);
  const p = [];
  if (!mp) p.push({ titolo: 'Fatti curare', testo: 'Pronto soccorso, medico dell\'azienda o il tuo medico. Racconta come e dove è successo: serve per il certificato.' });
  p.push({ titolo: 'Fatti fare il certificato per l\'INAIL', testo: 'Il medico lo manda all\'INAIL per via telematica. Tieni il numero, la data e i giorni di prognosi.' });
  p.push({ titolo: mp ? `Avvisa ${chi} entro 15 giorni` : `Avvisa subito ${chi}`, testo: s.chi === 'studente' ? 'Avvisa la scuola e, nella formazione scuola-lavoro, anche il tutor dell\'azienda.' : 'Meglio per iscritto, con i riferimenti del certificato: ti preparo la lettera.' });
  p.push({ titolo: 'Segna nomi e recapiti dei testimoni', testo: 'Possono servire se l\'INAIL o il datore contestano come è andata.' });
  return p;
}

function verdetto(s, { cop, st, db, finOpp, prescr, oggiD, de, mp }) {
  if (prescr && prescr < oggiD && !s.data_opposizione) return { tono: 'forse', titolo: `La prescrizione di tre anni sembra finita il ${lungo(prescr)}`, testo: 'Se nel frattempo hai fatto domande all\'INAIL o c\'è stata una pratica aperta, il termine può essere stato sospeso o interrotto: fai controllare il fascicolo da un patronato.' };
  if (finOpp) {
    if (s.data_opposizione) return { tono: 'si', titolo: 'Opposizione presentata', testo: `L'INAIL ha ${R.opposizione.giorni_risposta} giorni per rispondere; il procedimento si considera chiuso in ${R.opposizione_inail.giorni} giorni. Poi resta il giudice del lavoro, entro la prescrizione.` };
    if (finOpp < oggiD) return { tono: 'forse', titolo: `I 60 giorni per l'opposizione sono finiti il ${lungo(finOpp)}`, testo: 'Senza opposizione puoi ancora rivolgerti al giudice del lavoro entro la prescrizione: fatti assistere da un patronato o da un avvocato.' };
    return { tono: 'si', titolo: `Puoi fare opposizione all'INAIL entro il ${lungo(finOpp)}`, testo: 'Con raccomandata con ricevuta di ritorno o PEC alla sede INAIL del tuo domicilio: i motivi, la percentuale che ritieni giusta se si tratta di danno permanente e un certificato medico. Un patronato ti assiste gratis. Se l\'INAIL non risponde entro 60 giorni o la risposta non ti soddisfa, puoi rivolgerti al giudice del lavoro.' };
  }
  if (cop.stato === 'no') return { tono: 'no', titolo: 'Questo tragitto non sembra coperto dall\'INAIL', testo: cop.motivi.join(' ') };
  if (st && st.niente) return { tono: 'forse', titolo: 'Niente indennità giornaliera per gli studenti', testo: R.studenti_prestazioni.testo };
  if (st && st.totaleInail !== null && st.totaleInail > 0) {
    const t = `${st.inail60.giorni} giorni al ${R.temporanea.percentuale}%${st.inail75.giorni ? ` e ${st.inail75.giorni} al ${R.temporanea.percentuale_dopo}%` : ''} su ${fmtEur(st.giornaliera)} al giorno. Prima, ${st.carenza.giorni} giorni di carenza al ${st.carenza.percentuale}% pagati ${DA[s.chi] || 'dal datore di lavoro'} (circa ${fmtEur(st.carenza.euro)}).`;
    return { tono: cop.stato === 'si' ? 'si' : 'forse', titolo: `Stima: l'INAIL ti deve circa ${fmtEur(st.totaleInail)} lordi`, testo: `${t} Stima sulle cifre che hai indicato: la liquidazione la fa l'INAIL.${cop.stato === 'forse' ? ' La copertura va ancora verificata.' : ''}` };
  }
  if (st && st.nota && st.totaleInail === 0) return { tono: 'forse', titolo: 'Per pochi giorni paga solo il datore', testo: st.nota };
  if (db) return { tono: db.fascia === 'franchigia' ? 'forse' : 'si', titolo: db.titolo, testo: db.testo };
  if (cop.stato === 'forse') return { tono: 'forse', titolo: mp ? 'Malattia da far riconoscere: la prova conta' : 'Coperto, se il tragitto era necessario', testo: cop.motivi.join(' ') };
  if (!de) return { tono: 'dato', titolo: 'Manca la data', testo: 'Indica il giorno dell\'infortunio o della manifestazione della malattia.' };
  if (s.chi === 'studente') return { tono: 'si', titolo: 'Avvisa subito la scuola', testo: R.studenti_prestazioni.testo };
  return { tono: 'si', titolo: mp ? 'Comunica la malattia e fai partire la denuncia' : 'Avvisa e fai partire la denuncia', testo: `${mp ? R.avviso_malattia.testo : R.avviso_datore.testo} Poi ${PERCORSO(s)} fa la denuncia all'INAIL.` };
}

function chiudi(e) {
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaInfortunio in testo semplice, per il server MCP e l'assistente. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  if (esito.subito?.length) {
    righe.push('Subito:');
    esito.subito.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  const st = esito.stima;
  if (st && !st.niente && st.giornaliera !== null) {
    righe.push(`Stima: retribuzione giornaliera ${fmtEur(st.giornaliera)} (${st.come}); ${st.giorni} giorni di inabilità; carenza ${st.carenza.giorni} giorni al ${st.carenza.percentuale}% = ${fmtEur(st.carenza.euro)}; INAIL ${st.inail60.giorni} giorni al 60% = ${fmtEur(st.inail60.euro)}${st.inail75.giorni ? `, ${st.inail75.giorni} giorni al 75% = ${fmtEur(st.inail75.euro)}` : ''}; totale INAIL ${fmtEur(st.totaleInail)} lordi.`);
  }
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.scadenze?.length) {
    righe.push('Date:');
    for (const s of esito.scadenze) righe.push(`- ${lungo(data(s.data))}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
  }
  if (esito.passi?.length) {
    righe.push('Passi:');
    esito.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.lettere?.length) righe.push(`Lettere pronte nello strumento: ${esito.lettere.join(', ')}.`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungo(data(VERIFICATO))}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale. Decide l\'INAIL; un patronato ti assiste gratis.');
  return righe.join('\n');
}
