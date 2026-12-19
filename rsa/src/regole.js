// Regole di «Un genitore non autosufficiente: casa o RSA». Funzioni pure, senza DOM: le usano la
// pagina, i test, lo sportello e il server MCP. Ogni percentuale, termine, importo e testo viene da
// rsa/dati/fonti.json (norme lette il 19/12/2026 su Normattiva, Gazzetta Ufficiale e INPS; vedi
// scripts/rsa-dati.py). Gli importi che cambiano ogni anno stanno tutti in FONTI.importi.
//
//   valutaAssistenza(s, { oggi })    esito completo: verdetto, conto, voci, date, passi, lettere, fonti
//   contoRetta(s)                    quota sociale annua, entrate e quanto resta da pagare
//   prestazioneUniversale(s, oggi)   i requisiti INPS uno per uno (80 anni, ISEE, accompagnamento, bisogno)
//   componenteFiglio({ ise, nucleo, coniuge })  quanto un figlio fuori dal nucleo alza l'ISEE del genitore
//   fiscoRetta(s)                    deduzione o detrazione della parte sanitaria
//   testo(esito)                     l'esito in testo semplice
//   riquadroPerTe(comune)            il riquadro per «Per te»
//
// Tool MCP proposto: genitore_non_autosufficiente({ momento, ruolo, eta, accompagnamento, demenza, isee,
//   uvm, data_uvm, data_uvm_no, gravissimo, data_dimissione, struttura, unita, quota_ospite, quota_asl,
//   pensione, tredicesima, altri_redditi, spese_personali, contributo_comune, altri_aiuti, comune_domanda,
//   data_comune, data_comune_no, figlio_ise, figlio_nucleo, coniuge, richiesta_figli, firma, chi_paga,
//   disabilita_104, a_carico, spesa_sanitaria, oggi }) → testo(valutaAssistenza(...))

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra, scadenza } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
export const IMPORTI = FONTI.importi;
const R = FONTI.regole;
const I = IMPORTI;

export const MOMENTI = [
  ['inizio', 'Comincio adesso: non so da dove si parte'],
  ['casa', 'Vogliamo che resti a casa, con degli aiuti'],
  ['cerca', 'Stiamo cercando una RSA o siamo in lista d\'attesa'],
  ['dentro', 'È già in una RSA'],
];
export const RUOLI = [
  ['figlio', 'Figlio o figlia'],
  ['coniuge', 'Coniuge o unito civilmente'],
  ['persona', 'Sono io la persona da assistere'],
  ['ads', 'Amministratore di sostegno o tutore'],
  ['altro', 'Un altro parente o una persona vicina'],
];
export const ACCOMPAGNAMENTO = [['si', 'Sì, la riceve'], ['attesa', 'Domanda fatta, aspettiamo'], ['no', 'No']];
export const UVM = [
  ['no', 'No, non ancora'],
  ['chiesta', 'L\'abbiamo chiesta e aspettiamo'],
  ['fatta', 'Sì, è stata fatta'],
  ['negata', 'La ASL ha detto di no o ha negato un aiuto'],
];
export const STRUTTURE = [
  ['convenzionata', 'Posto accreditato: una parte la paga la ASL'],
  ['privata', 'Posto privato: paghiamo tutto noi'],
  ['autosufficienti', 'Casa di riposo o comunità per persone autosufficienti'],
  ['non_so', 'Non lo so'],
];
export const DOMANDA_COMUNE = [
  ['no', 'No, non ancora'],
  ['attesa', 'Sì, aspettiamo la risposta'],
  ['concessa', 'Sì, il Comune paga una parte'],
  ['negata', 'Il Comune ha detto di no o ha dato troppo poco'],
];
export const RICHIESTE = [
  ['no', 'No'],
  ['struttura', 'Sì, la struttura'],
  ['comune', 'Sì, il Comune'],
];
export const FIRME = [
  ['nessuna', 'Nessun parente ha firmato'],
  ['rappresentante', 'Firma in nome e per conto dell\'ospite'],
  ['garante', 'Firma come garante, «in solido» o con impegno a pagare'],
  ['non_so', 'Qualcuno ha firmato, ma non so come'],
];
export const PAGANTI = [['persona', 'La persona ricoverata, con i suoi soldi'], ['familiare', 'Un figlio o un altro familiare']];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
export const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ');
/** «entro l'11 marzo 2027», «entro il 5 maggio 2027». */
const entro = (d) => { const t = lungo(d); return /^(8|11) /.test(t) ? `entro l'${t}` : `entro il ${t}`; };
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana: 2.500 €, 551,53 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
const tondo = (n) => Math.round(n * 100) / 100;
const vero = (x) => x === true || x === 'si';
const falso = (x) => x === false || x === 'no';

/** Numero da stringa o numero; accetta virgola decimale e punti delle migliaia. null se manca o è negativo. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  const n = typeof x === 'number' ? x : Number(String(x).replace(/\s|€|%/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}
const inStruttura = (s) => s.momento === 'cerca' || s.momento === 'dentro';

// ---------- il conto della retta ----------

/**
 * Il conto di un anno: quota chiesta alla famiglia meno le entrate della persona e gli aiuti.
 * null se la quota non c'è. `resta` è null finché manca la pensione: senza quel dato non si stima niente.
 */
export function contoRetta(s) {
  const quota = num(s.quota_ospite);
  if (!quota) return null;
  const perAnno = s.unita === 'mese' ? 12 : 365;
  const annua = tondo(quota * perAnno);
  const asl = num(s.quota_asl);
  const aslAnnua = asl === null ? null : tondo(asl * perAnno);
  const pensione = num(s.pensione);
  const mensilita = falso(s.tredicesima) ? 12 : 13;
  const entrate = [];
  if (pensione !== null) entrate.push({ id: 'pensione', nome: 'Pensione netta', euro: tondo(pensione * mensilita), come: `${fmtEur(pensione)} per ${mensilita} mensilità` });
  if (s.accompagnamento === 'si') entrate.push({ id: 'accompagnamento', nome: 'Indennità di accompagnamento', euro: tondo(I.accompagnamento_mese * I.accompagnamento_mensilita), come: `${fmtEur(I.accompagnamento_mese)} per ${I.accompagnamento_mensilita} mesi, importo ${I.anno}` });
  const altri = num(s.altri_redditi);
  if (altri) entrate.push({ id: 'altri', nome: 'Altre entrate della persona', euro: altri, come: 'affitti, rendite, interessi in un anno' });
  const comune = num(s.contributo_comune);
  if (comune) entrate.push({ id: 'comune', nome: 'Contributo del Comune', euro: tondo(comune * 12), come: `${fmtEur(comune)} al mese` });
  const aiuti = num(s.altri_aiuti);
  if (aiuti) entrate.push({ id: 'aiuti', nome: 'Altri aiuti', euro: tondo(aiuti * 12), come: `${fmtEur(aiuti)} al mese: assegni della Regione, polizze` });
  const personali = tondo((num(s.spese_personali) || 0) * 12);
  const totale = tondo(entrate.reduce((a, e) => a + e.euro, 0));
  const differenza = pensione === null ? null : tondo(annua + personali - totale);
  return {
    quota, unita: s.unita === 'mese' ? 'mese' : 'giorno', perAnno, annua, mensile: tondo(annua / 12),
    aslAnnua, parteAsl: asl === null ? null : asl / (asl + quota),
    entrate, totale, personali,
    resta: differenza === null ? null : Math.max(0, differenza),
    restaMese: differenza === null ? null : tondo(Math.max(0, differenza) / 12),
    avanza: differenza === null ? null : Math.max(0, tondo(-differenza)),
  };
}

// ---------- ISEE residenze: la componente aggiuntiva ----------

/** La scala di equivalenza di base per numero di componenti (d.P.C.M. 159/2013, allegato 1). */
export function scala(n) {
  const base = I.scala_base;
  const k = Math.max(1, Math.round(n));
  return k <= base.length ? base[k - 1] : tondo(base[base.length - 1] + I.scala_oltre * (k - base.length));
}

/**
 * Quanto un figlio fuori dal nucleo alza l'ISEE del genitore (allegato 2, comma 1).
 * ise: ISE del solo figlio; nucleo: persone della sua famiglia; coniuge: il genitore ha un coniuge nel nucleo.
 * Scale di base: senza le maggiorazioni per figli minori o altre disabilità, che abbassano il risultato.
 */
export function componenteFiglio({ ise, nucleo, coniuge } = {}) {
  const v = num(ise), n = num(nucleo);
  if (v === null || !n) return null;
  const scalaFiglio = scala(n);
  const scalaGenitore = tondo(scala(vero(coniuge) ? 2 : 1) + I.scala_disabilita);
  const eccedenza = v / scalaFiglio - I.componente_franchigia;
  return { scalaFiglio, scalaGenitore, aggiunta: eccedenza > 0 ? tondo(eccedenza * I.componente_quota / scalaGenitore) : 0 };
}

// ---------- la prestazione universale ----------

/** I requisiti della prestazione universale INPS: { esito, requisiti, titolo, testo }. */
export function prestazioneUniversale(s, oggi = oggiDi()) {
  const eta = num(s.eta), isee = num(s.isee);
  const req = [
    { testo: `Almeno ${I.pu_eta} anni`, esito: eta === null ? 'dato' : eta >= I.pu_eta ? 'si' : 'no', dato: 'eta' },
    { testo: 'Indennità di accompagnamento, o i requisiti per averla', esito: s.accompagnamento === 'si' ? 'si' : s.accompagnamento ? 'forse' : 'dato', dato: 'accompagnamento' },
    { testo: `ISEE sociosanitario fino a ${fmtEur(I.pu_isee)}`, esito: isee === null ? 'dato' : isee <= I.pu_isee ? 'si' : 'no', dato: 'isee' },
    { testo: 'Bisogno di assistenza gravissimo, accertato dall\'INPS', esito: vero(s.gravissimo) ? 'forse' : falso(s.gravissimo) ? 'no' : 'dato', dato: 'gravissimo' },
    { testo: 'Non ricoverata in una RSA o in una struttura simile', esito: s.momento === 'dentro' ? 'no' : s.momento ? 'si' : 'dato', dato: 'momento' },
  ];
  const fine = data(I.pu_fino);
  const base = { requisiti: req, mensile: I.pu_assegno };
  if (oggi > fine) return { ...base, esito: 'forse', titolo: 'Prestazione universale: controlla se è stata prolungata', testo: `La norma letta qui la prevede fino al ${lungo(fine)}. Chiedi all'INPS o a un patronato se c'è una proroga e con quale limite ISEE.` };
  const no = req.filter((q) => q.esito === 'no');
  const proposta = isee !== null && isee > I.pu_isee && isee <= I.pu_isee_2027_proposto;
  if (no.length === 1 && no[0].dato === 'isee' && proposta) return { ...base, esito: 'forse', titolo: 'Prestazione universale: non con l\'ISEE di oggi, forse nel 2027', testo: `Il limite in vigore è ${fmtEur(I.pu_isee)}. ${R.prestazione_universale_2027.testo}`, proposta: true };
  if (no.length) return { ...base, esito: 'no', titolo: 'La prestazione universale non risulta', testo: `Manca: ${no.map((q) => q.testo.charAt(0).toLowerCase() + q.testo.slice(1)).join('; ')}.` };
  if (req.some((q) => q.esito === 'dato')) return { ...base, esito: 'dato', titolo: `Prestazione universale: ${fmtEur(I.pu_assegno)} al mese in più, da verificare`, testo: 'Rispondi alle domande che mancano per sapere se vale la pena di fare domanda.' };
  return { ...base, esito: 'forse', titolo: `Può chiedere la prestazione universale: ${fmtEur(I.pu_assegno)} al mese in più`, testo: `I requisiti che si possono controllare qui ci sono. Il bisogno gravissimo lo accerta l'INPS. Fai domanda ${entro(fine)}, anche con un patronato.` };
}

// ---------- le tasse ----------

/** Deduzione o detrazione della parte sanitaria della retta. null se mancano le risposte di base. */
export function fiscoRetta(s) {
  if (!s.chi_paga || s.disabilita_104 === undefined || s.disabilita_104 === null) return null;
  const spesa = num(s.spesa_sanitaria);
  if (vero(s.disabilita_104)) {
    return { tipo: 'deduzione', spesa, euro: spesa, regole: ['deduzione', 'vitto'], esito: 'si', titolo: spesa ? `Si tolgono dal reddito ${fmtEur(spesa)}` : 'La parte sanitaria si toglie dal reddito', testo: `${R.deduzione.testo} ${R.vitto.testo}` };
  }
  if (falso(s.disabilita_104)) {
    if (s.chi_paga === 'familiare' && falso(s.a_carico)) return { tipo: 'nessuna', spesa, euro: 0, regole: ['detrazione', 'deduzione'], esito: 'forse', titolo: 'Senza il riconoscimento della disabilità, chi paga per un genitore non a carico di regola non detrae', testo: 'C\'è un\'eccezione per le malattie con esenzione dal ticket. Con la legge 104 riconosciuta, invece, la spesa si deduce anche se il genitore non è a tuo carico: valuta la domanda.' };
    const euro = spesa === null ? null : tondo(Math.max(0, spesa - I.detrazione_franchigia) * I.detrazione_aliquota);
    return { tipo: 'detrazione', spesa, euro, regole: ['detrazione', 'vitto', 'tracciabile'], esito: 'si', titolo: euro === null ? 'La parte sanitaria si detrae al 19%' : `Detrazione stimata: ${fmtEur(euro)}`, testo: `${R.detrazione.testo} ${R.vitto.testo}` };
  }
  return { tipo: 'dato', spesa, euro: null, regole: ['deduzione', 'detrazione', 'vitto'], esito: 'dato', titolo: 'La disabilità è riconosciuta?', testo: 'Con la legge 104 la parte sanitaria si toglie dal reddito per intero; senza, si detrae al 19%. Guarda il verbale.' };
}

// ---------- l'esito ----------

export function valutaAssistenza(s = {}, { oggi } = {}) {
  const oggiD = oggi ? data(oggi) : oggiDi();
  const e = { verdetto: null, conto: null, prestazione: null, fisco: null, componente: null, figli: null, voci: [], scadenze: [], passi: [], lettere: [], rimandi: [], avvertenze: [], fonti: [], verificato: VERIFICATO };
  const usa = (...ids) => ids.forEach((id) => { if (R[id]) e.fonti.push(fonte(id)); });
  const voce = (esito, titolo, spiegazione, dato, ...regole) => { e.voci.push({ esito, titolo, spiegazione, ...(dato ? { dato } : {}) }); usa(...regole); };
  const scad = (d, titolo, testoS, regola, tipo = 'tuo') => {
    if (!d) return;
    const mancano = giorniTra(oggiD, d);
    e.scadenze.push({ data: iso(d), titolo, testo: testoS, regola, tipo, giorniMancanti: mancano, scaduta: mancano < 0 });
    usa(regola);
  };

  if (!MOMENTI.some(([k]) => k === s.momento)) {
    e.verdetto = { tono: 'dato', titolo: 'Parti da dove siete adesso', testo: 'Dicci se state cominciando, se volete gli aiuti a casa o se c\'è di mezzo una RSA. Vedrai i passi, gli uffici, i conti e le lettere che servono.' };
    e.passi = [
      { titolo: 'Parla con il medico di famiglia', testo: 'È lui che può mandarvi alla valutazione della ASL e attivare le cure a casa.' },
      { titolo: 'Vai al Punto unico di accesso', testo: R.pua.testo },
    ];
    usa('pua', 'valutazione');
    return chiudi(e);
  }

  const dentro = s.momento === 'dentro';
  const rsa = inStruttura(s);

  // 1. la valutazione della ASL
  if (s.uvm === 'fatta') voce('si', 'La valutazione c\'è', 'Chiedi una copia del verbale e del progetto individuale (PAI). Se la situazione peggiora, puoi chiederne una nuova.', null, 'valutazione');
  else if (s.uvm === 'chiesta') {
    const d = data(s.data_uvm);
    if (d) {
      const t = aggiungiGiorni(d, R.termine.giorni);
      scad(t, 'La ASL dovrebbe aver risposto', 'È il termine generale di 30 giorni. La tua Regione può averne fissato un altro: chiedilo al Punto unico di accesso.', 'termine', 'ente');
      voce(t < oggiD ? 'forse' : 'info', t < oggiD ? 'Sono passati più di 30 giorni dalla domanda' : 'La domanda di valutazione è in corso', t < oggiD ? 'Scrivi alla ASL: chiedi a che punto è la pratica, quale termine ha fissato la Regione e chi è il responsabile.' : 'Tieni la ricevuta con la data.', null, 'termine');
    } else voce('dato', 'Quando avete chiesto la valutazione?', R.termine.testo, 'data_uvm', 'termine');
  } else if (s.uvm === 'negata') {
    const d = data(s.data_uvm_no);
    if (d) scad(aggiungiGiorni(d, R.opposizione_asl.giorni), 'Ultimo giorno per l\'opposizione alla ASL', 'In carta semplice, al direttore generale dell\'azienda sanitaria. La può fare anche un parente.', 'opposizione_asl');
    else voce('dato', 'Quando avete saputo del rifiuto?', 'Da quel giorno partono i 15 giorni per l\'opposizione.', 'data_uvm_no');
    voce('forse', 'Contro il rifiuto puoi fare opposizione', R.opposizione_asl.testo, null, 'opposizione_asl');
  } else if (dentro && s.uvm !== 'no') voce('dato', 'La ASL ha fatto la valutazione?', `${R.valutazione.testo} Serve per avere la quota pagata dalla ASL.`, 'uvm', 'valutazione');
  else voce(s.uvm === 'no' ? 'forse' : 'dato', 'Il primo passo è la valutazione della ASL', `${R.valutazione.testo} Il nome cambia da Regione a Regione: UVM, UVMD o altro.`, s.uvm ? null : 'uvm', 'valutazione', 'pua');
  usa('uvm_unica');

  // 2. l'accompagnamento
  if (s.accompagnamento === 'no') voce('forse', 'Manca la domanda di accompagnamento', `${R.accompagnamento.testo} Si parte dal certificato del medico.`, null, 'accompagnamento');
  else if (s.accompagnamento === 'attesa') voce('info', 'Accompagnamento: domanda in corso', 'Se viene riconosciuto, di regola si paga dal mese dopo la domanda. Nel conto qui sotto non lo mettiamo ancora.', null, 'accompagnamento');
  else if (s.accompagnamento === 'si' && rsa) voce('info', 'L\'accompagnamento in RSA', R.accompagnamento_ricovero.testo, null, 'accompagnamento_ricovero', 'accompagnamento');
  else if (!s.accompagnamento) voce('dato', 'Riceve l\'indennità di accompagnamento?', R.accompagnamento.testo, 'accompagnamento', 'accompagnamento');

  // 3. gli aiuti a casa
  if (!dentro) {
    voce('si', 'Cure a casa della ASL (ADI)', `${R.adi.testo}`, null, 'adi', 'casa_prima');
    const dim = data(s.data_dimissione);
    if (dim) {
      scad(aggiungiGiorni(dim, R.adi_tutelare.giorni), 'Finiscono i 30 giorni di aiuto alla persona pagati per intero', 'Dopo una dimissione protetta: da qui il Servizio sanitario paga la metà. Senti prima la ASL e il Comune.', 'adi_tutelare', 'info');
      voce('si', 'Dopo l\'ospedale: 30 giorni di aiuto alla persona', `${R.adi_tutelare.testo} Chiedi al reparto se la dimissione è «protetta».`, null, 'adi_tutelare');
    }
    voce('si', 'Aiuto a casa del Comune (SAD)', R.sad.testo, null, 'sad');
    voce('info', 'Un periodo di sollievo per chi assiste', R.sollievo.testo, null, 'sollievo');
    e.prestazione = prestazioneUniversale(s, oggiD);
    usa('prestazione_universale', 'prestazione_universale_inps', 'prestazione_universale_2027');
    if (e.prestazione.esito === 'forse' && !e.prestazione.proposta && oggiD <= data(I.pu_fino)) scad(data(I.pu_fino), 'Finisce il periodo di prova della prestazione universale', 'Fai domanda prima: decorre dal mese in cui la presenti.', 'prestazione_universale');
  }

  // 4. la retta
  const c = rsa ? contoRetta(s) : null;
  e.conto = c;
  if (rsa) {
    usa('quota', 'quota_estensiva');
    if (s.struttura === 'privata') voce('forse', 'Posto privato: la ASL non paga la sua metà', 'La quota sanitaria spetta nei posti accreditati, dopo la valutazione. Chiedi alla ASL di entrare in lista per un posto convenzionato e alla struttura se ne ha.', null, 'quota');
    else if (s.struttura === 'autosufficienti') voce('forse', 'In una casa per autosufficienti non c\'è quota sanitaria', 'Se la persona non è più autosufficiente, chiedi una nuova valutazione: può avere diritto a un posto in RSA con metà della tariffa pagata dalla ASL.', null, 'quota');
    else voce(s.struttura === 'convenzionata' ? 'info' : 'dato', 'Come si divide la retta', `${R.quota.testo} Le tariffe le fissa la Regione.`, s.struttura && s.struttura !== 'non_so' ? null : 'struttura', 'quota');
    if (c && s.struttura === 'convenzionata' && c.parteAsl !== null) {
      const pct = Math.round(c.parteAsl * 1000) / 10;
      if (c.parteAsl < I.quota_ssn - 0.005) voce('forse', `La ASL paga il ${String(pct).replace('.', ',')}% del totale: meno della metà`, 'La metà si calcola sulla tariffa della Regione. La differenza può venire da supplementi (camera singola, lavanderia, parrucchiere): chiedi alla struttura il dettaglio voce per voce e quali sono facoltativi.', null, 'quota');
      else voce('si', `La ASL paga il ${String(pct).replace('.', ',')}% del totale`, 'È almeno la metà: la divisione rispetta il minimo nazionale.', null, 'quota');
    }
    voce('info', 'I periodi pagati tutti dal Servizio sanitario', R.quota_estensiva.testo, null, 'quota_estensiva');

    // 5. il Comune
    const isee = num(s.isee);
    if (s.comune_domanda === 'negata') {
      const d = data(s.data_comune_no);
      if (d) scad(scadenza(d, R.tar.giorni, { feriale: true, slitta: true, sabato: true }), 'Ultimo giorno per il ricorso al TAR contro il Comune', 'Serve un avvocato: sentilo subito. Se l\'ISEE è basso, chiedi del patrocinio a spese dello Stato.', 'tar');
      else voce('dato', 'Quando è arrivata la risposta del Comune?', R.tar.testo, 'data_comune_no', 'tar');
      voce('forse', 'Il no del Comune va controllato', `${R.cds3757.testo} Chiedi il regolamento e il calcolo.`, null, 'cds3757', 'isee_unico', 'tar');
    } else if (s.comune_domanda === 'attesa') {
      const d = data(s.data_comune);
      if (d) scad(aggiungiGiorni(d, R.termine.giorni), 'Il Comune dovrebbe aver risposto', 'È il termine generale di 30 giorni: il regolamento del Comune può fissarne un altro.', 'termine', 'ente');
      else voce('dato', 'Quando avete fatto domanda al Comune?', R.termine.testo, 'data_comune', 'termine');
    } else if (s.comune_domanda !== 'concessa') {
      const serve = isee !== null && c && isee < c.annua;
      voce(serve ? 'si' : s.comune_domanda || isee !== null ? 'forse' : 'dato', serve ? 'Chiedi al Comune di integrare la retta' : 'Il Comune può pagare una parte', `${serve ? `L'ISEE (${fmtEur(isee)}) è più basso della quota di un anno (${fmtEur(c.annua)}). ` : ''}${R.comune.testo}${dentro ? ' Se il Comune non è stato avvisato, fallo subito.' : ''}`, isee === null ? 'isee' : null, 'comune', 'isee_unico');
    }
    voce('info', 'Quale ISEE serve', `${R.isee_residenze.testo} ${R.isee_indennita.testo}`, null, 'isee_residenze', 'isee_indennita');
    e.componente = componenteFiglio({ ise: s.figlio_ise, nucleo: s.figlio_nucleo, coniuge: s.coniuge });
    voce('info', e.componente ? (e.componente.aggiunta ? `Per questo figlio l'ISEE sale di circa ${fmtEur(Math.round(e.componente.aggiunta))}` : 'Questo figlio non fa salire l\'ISEE') : 'I figli contano nell\'ISEE, in piccola parte', `${R.componente.testo}${e.componente ? ' Stima con le scale di equivalenza di base.' : ''}`, null, 'componente');

    // 6. demenza e malattie gravi
    if (vero(s.demenza)) {
      voce('forse', 'Malattia grave: chi paga tutta la retta è una questione aperta', `${R.cass16601.testo} La diagnosi da sola non basta: contano le cure scritte nel progetto individuale e nella cartella. Prima di chiedere soldi indietro o di smettere di pagare senti un avvocato o un'associazione di malati.`, null, 'cass16601');
      voce('info', 'La regola può cambiare in questi giorni', R.emendamento.testo, null, 'emendamento');
      if (s.accompagnamento === 'si') voce('info', 'Attenzione all\'accompagnamento', 'Se la retta passasse tutta al Servizio sanitario, il ricovero diventerebbe gratuito e l\'accompagnamento si fermerebbe.', null, 'accompagnamento_ricovero');
    }

    // 7. le tasse
    e.fisco = fiscoRetta(s);
    if (e.fisco) usa(...e.fisco.regole, 'tu2027');

    voce('info', 'Prima di firmare il contratto', `Chiedi la carta dei servizi, il regolamento e il contratto da leggere a casa: retta, supplementi, aumenti, assenze e ricoveri in ospedale, preavviso, deposito. ${R.pai_struttura.testo}`, null, 'carta', 'pai_struttura');
  }

  // 8. chiedono soldi ai figli
  if (rsa) {
    const chi = s.richiesta_figli;
    const prima = e.voci.length;
    if (chi === 'struttura') {
      if (s.firma === 'nessuna') voce('si', 'Senza una firma la struttura non può chiederli ai figli', `${R.contratto_parti.testo} ${R.alimenti.testo}`, null, 'contratto_parti', 'alimenti');
      else if (s.firma === 'rappresentante') voce('si', 'Chi firma per conto dell\'ospite non paga di tasca sua', `${R.garante.testo} Chiedi copia di quello che è stato firmato.`, null, 'garante', 'contratto_parti');
      else if (s.firma === 'garante') voce('forse', 'La firma come garante può obbligare a pagare', `${R.garante.testo} ${R.firme_giudici.testo} Controlla se il contratto dice fino a quando vale e come si recede. Se arriva un decreto ingiuntivo, vai subito da un avvocato.`, null, 'garante', 'firme_giudici');
      else voce('dato', 'Che cosa è stato firmato all\'ingresso?', `Tutto dipende dal modulo. ${R.garante.testo}`, 'firma', 'garante', 'contratto_parti');
    } else if (chi === 'comune') voce('si', 'Il Comune conta i figli solo dentro l\'ISEE', `${R.componente.testo} ${R.alimenti.testo}`, null, 'componente', 'alimenti', 'isee_unico');
    else if (s.momento === 'cerca') voce('info', 'Attenzione a come firmi', `${R.garante.testo} Se aiuti solo con le carte, scrivi accanto alla firma «in nome e per conto di» con il nome dell'ospite.`, null, 'garante', 'contratto_parti');
    if (chi === 'struttura' || chi === 'comune') e.figli = e.voci[prima];
  }

  // 9. passi, lettere, rimandi
  passi(e, s, usa);
  if (s.uvm !== 'fatta') e.lettere.push('valutazione');
  if (rsa) {
    if (s.comune_domanda !== 'concessa') e.lettere.push('comune');
    e.lettere.push('fisco');
    if (s.richiesta_figli === 'struttura' || s.richiesta_figli === 'comune') e.lettere.unshift('figli');
    if (dentro && e.lettere.includes('valutazione')) e.lettere.push(e.lettere.splice(e.lettere.indexOf('valutazione'), 1)[0]);
  } else if (!e.lettere.length) e.lettere.push('valutazione');

  if (rsa) e.rimandi.push({ href: '../isee/', testo: 'ISEE: come si calcola e come correggerlo' });
  e.rimandi.push({ href: '../disabilita/', testo: 'Disabilità e legge 104: accompagnamento, permessi e congedo per chi assiste' });
  if (!dentro) e.rimandi.push({ href: '../colf-badanti/', testo: 'Colf, badanti e baby sitter: quanto costa assumere una badante in regola' });
  e.rimandi.push({ href: '../amministratore-sostegno/', testo: 'Amministratore di sostegno: se la persona non può più firmare o gestire i soldi' });
  if (s.uvm === 'negata') e.rimandi.push({ href: '../sanita/', testo: 'Sanità: i tuoi diritti: reclamo alla ASL, cartella clinica, difensore civico' });
  if (rsa) e.rimandi.push({ href: '../dichiarazione/', testo: 'Dichiarazione dei redditi: tutte le detrazioni, badante compresa' });
  if (s.comune_domanda === 'negata') e.rimandi.push({ href: '../chiedo-gli-atti/', testo: 'Chiedo gli atti: il regolamento e il calcolo del Comune' }, { href: '../patrocinio/', testo: 'Patrocinio a spese dello Stato: l\'avvocato pagato se il reddito è basso' });

  e.avvertenze.push('Valutazione, liste d\'attesa, tariffe e assegni regionali cambiano da Regione a Regione: l\'ufficio che lo sa è il Punto unico di accesso della tua ASL.');
  e.avvertenze.push('La legge di bilancio 2027 è in approvazione: può cambiare la prestazione universale e la divisione delle rette. Da gennaio ricontrolla. Gli importi sono quelli del 2026.');

  e.verdetto = verdetto(s, e, { oggiD, rsa, dentro, c });
  return chiudi(e);
}

function passi(e, s, usa) {
  const p = e.passi;
  if (s.uvm !== 'fatta' && (s.momento !== 'dentro' || s.uvm)) {
    p.push({ titolo: 'Parla con il medico di famiglia', testo: 'Racconta cosa la persona non riesce più a fare da sola. Può mandarvi alla valutazione della ASL, attivare le cure a casa e fare il certificato per l\'accompagnamento.' });
    p.push({ titolo: 'Chiedi la valutazione al Punto unico di accesso', testo: `${R.pua.testo} Consegna la domanda e fatti dare la ricevuta.` });
    usa('pua');
  }
  if (s.accompagnamento === 'no') p.push({ titolo: 'Fai domanda di accompagnamento', testo: 'Il medico manda il certificato all\'INPS. Un patronato ti aiuta, gratis.' });
  if (s.momento === 'inizio' || s.momento === 'casa') {
    p.push({ titolo: 'Vai dai servizi sociali del Comune', testo: 'Chiedi l\'assistenza domiciliare, i pasti, il centro diurno, gli assegni della Regione per chi assiste.' });
    p.push({ titolo: 'Fai l\'ISEE sociosanitario', testo: 'Al CAF o sul sito INPS. Chiedi il nucleo ristretto se conviene.' });
  }
  if (inStruttura(s)) {
    if (s.momento === 'cerca') {
      p.push({ titolo: 'Entra in lista per più strutture accreditate', testo: 'Chiedi alla ASL l\'elenco, come si forma la graduatoria, la posizione e che cosa la fa cambiare. Se la situazione peggiora, chiedi una nuova valutazione. Intanto chiedi cure a casa, centro diurno o un ricovero di sollievo.' });
      p.push({ titolo: 'Avvisa il Comune prima dell\'ingresso', testo: R.comune.testo });
    }
    p.push({ titolo: 'Fai l\'ISEE per le residenze', testo: 'Al CAF: porta i dati dei figli fuori dal nucleo, servono per la componente aggiuntiva.' });
    if (s.comune_domanda !== 'concessa') p.push({ titolo: 'Chiedi al Comune l\'integrazione della retta', testo: 'Per iscritto, ai servizi sociali del Comune di residenza prima del ricovero. La lettera è qui sotto.' });
    if (s.momento === 'cerca') p.push({ titolo: 'Leggi il contratto prima di firmare', testo: 'Porta a casa contratto, carta dei servizi e listino. Se non vuoi garantire con i tuoi soldi, non firmare come garante o «in solido».' });
    p.push({ titolo: 'Chiedi ogni anno la certificazione per il 730', testo: 'Deve separare la parte sanitaria e di assistenza da vitto e alloggio.' });
  }
}

function verdetto(s, e, { oggiD, rsa, dentro, c }) {
  const opp = e.scadenze.find((x) => x.regola === 'opposizione_asl');
  if (opp) return opp.scaduta
    ? { tono: 'forse', titolo: `I 15 giorni per l'opposizione sono finiti il ${lungo(data(opp.data))}`, testo: 'Puoi ancora mandare un reclamo alla ASL, chiedere una nuova valutazione o rivolgerti al difensore civico o a un avvocato.' }
    : { tono: 'si', titolo: `Puoi fare opposizione alla ASL ${entro(data(opp.data))}`, testo: 'In carta semplice, al direttore generale: spiega che cosa è stato negato e perché serve. La può firmare anche un parente.' };
  if (e.figli && s.richiesta_figli === 'struttura') {
    return { tono: e.figli.esito, titolo: e.figli.titolo, testo: s.firma === 'garante' ? 'Chiedi copia del modulo e fallo leggere a un avvocato prima di pagare o di riconoscere il debito.' : 'Chiedi alla struttura di indicare il documento su cui basa la richiesta. La lettera è qui sotto.' };
  }
  const tar = e.scadenze.find((x) => x.regola === 'tar');
  if (tar) return tar.scaduta
    ? { tono: 'forse', titolo: `I 60 giorni per il ricorso al TAR sono finiti il ${lungo(data(tar.data))}`, testo: 'Puoi ripresentare la domanda al Comune, per esempio con un ISEE nuovo. Contro una nuova risposta negativa i giorni ripartono, se il Comune riesamina davvero il caso.' }
    : { tono: 'forse', titolo: `Il no del Comune si può impugnare ${entro(data(tar.data))}`, testo: 'Chiedi subito il regolamento e il calcolo, e senti un avvocato. Intanto puoi chiedere al Comune di rivedere la decisione.' };
  if (c && c.resta !== null) {
    if (c.resta > 0) return { tono: 'forse', titolo: `Restano da coprire circa ${fmtEur(Math.round(c.restaMese))} al mese`, testo: `La quota chiesta alla famiglia è ${fmtEur(Math.round(c.annua))} l'anno; le entrate della persona e gli aiuti arrivano a ${fmtEur(Math.round(c.totale))}.${s.comune_domanda === 'concessa' ? ' Controlla se il Comune può rivedere il contributo con un ISEE aggiornato.' : ' Per questa differenza chiedi al Comune di integrare la retta: i figli non sono obbligati solo perché figli.'}` };
    return { tono: 'si', titolo: 'Le entrate della persona coprono la quota', testo: `In un anno la quota è ${fmtEur(Math.round(c.annua))} e le entrate ${fmtEur(Math.round(c.totale))}: avanzano circa ${fmtEur(Math.round(c.avanza))}.` };
  }
  if (c) return { tono: 'dato', titolo: `La quota è ${fmtEur(Math.round(c.annua))} l'anno: manca la pensione`, testo: 'Scrivi quanto prende la persona al mese e vedrai quanto resta da pagare.' };
  if (rsa) return { tono: 'dato', titolo: dentro ? 'Scrivi la retta per fare il conto' : 'In RSA la ASL paga metà della tariffa', testo: dentro ? 'Basta la quota che chiedono alla famiglia, al giorno o al mese. La trovi in fattura.' : 'Vale nei posti accreditati, dopo la valutazione. L\'altra metà la paga la persona con le sue entrate e, se non bastano, può intervenire il Comune. Con il listino di una struttura facciamo il conto.' };
  const fermo = e.scadenze.find((x) => x.regola === 'termine' && x.scaduta);
  if (fermo) return { tono: 'forse', titolo: 'La ASL è in ritardo sulla valutazione', testo: `Il termine generale di 30 giorni è passato il ${lungo(data(fermo.data))}. Scrivi e chiedi a che punto è la pratica. Se la situazione è peggiorata, dillo.` };
  if (e.prestazione?.esito === 'forse' && !e.prestazione.proposta && oggiD <= data(I.pu_fino)) return { tono: 'forse', titolo: e.prestazione.titolo, testo: e.prestazione.testo };
  if (s.uvm === 'fatta') return { tono: 'si', titolo: 'Con la valutazione puoi chiedere gli aiuti a casa', testo: 'Il progetto individuale deve dire quali servizi, quante ore e da quando. Chiedi una copia e una data di verifica.' };
  return { tono: 'si', titolo: 'Si comincia dalla valutazione della ASL', testo: 'Passa dal medico di famiglia o dal Punto unico di accesso, di solito nella Casa della comunità. Da lì arrivano le cure a casa, il centro diurno e il posto in RSA. La domanda è pronta qui sotto.' };
}

function chiudi(e) {
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaAssistenza in testo semplice, per il server MCP e l'assistente. */
export function testo(esito) {
  if (!esito) return '';
  const r = [];
  if (esito.verdetto) r.push(`${esito.verdetto.titolo}.`, esito.verdetto.testo);
  const c = esito.conto;
  if (c) {
    r.push(`Conto di un anno: quota a carico della famiglia ${fmtEur(c.annua)} (${fmtEur(c.quota)} al ${c.unita}).`);
    for (const x of c.entrate) r.push(`- ${x.nome}: ${fmtEur(x.euro)} (${x.come})`);
    if (c.personali) r.push(`- Spese personali da lasciare alla persona: ${fmtEur(c.personali)}`);
    if (c.resta !== null) r.push(c.resta ? `Resta da coprire: ${fmtEur(c.resta)} l'anno, ${fmtEur(c.restaMese)} al mese.` : `Avanzano ${fmtEur(c.avanza)} l'anno.`);
  }
  const p = esito.prestazione;
  if (p) { r.push(`${p.titolo}. ${p.testo}`); for (const q of p.requisiti) r.push(`- ${q.testo}: ${{ si: 'sì', no: 'no', forse: 'da accertare', dato: 'serve un dato' }[q.esito]}`); }
  if (esito.fisco) r.push(`Dichiarazione dei redditi: ${esito.fisco.titolo}. ${esito.fisco.testo}`);
  for (const x of esito.voci) r.push(`- ${x.titolo.replace(/\.$/, '')}${/\?$/.test(x.titolo) ? '' : ':'} ${x.spiegazione}`);
  if (esito.scadenze.length) { r.push('Date:'); for (const x of esito.scadenze) r.push(`- ${lungo(data(x.data))}: ${x.titolo}${x.scaduta ? ' (passata)' : ''}. ${x.testo}`); }
  if (esito.passi.length) { r.push('Passi:'); esito.passi.forEach((x, i) => r.push(`${i + 1}. ${x.titolo}. ${x.testo}`)); }
  if (esito.lettere.length) r.push(`Lettere pronte nello strumento: ${esito.lettere.join(', ')}.`);
  for (const a of esito.avvertenze) r.push(`Attenzione: ${a}`);
  if (esito.fonti.length) { r.push(`Fonti (verificate il ${lungo(data(VERIFICATO))}):`); for (const f of esito.fonti) r.push(`- ${f.titolo}: ${f.url}`); }
  r.push('Informazioni sulle regole, non un parere legale o medico. Decidono ASL, Comune e INPS; patronato e servizi sociali aiutano gratis.');
  return r.join('\n');
}

// ---------- «Per te» ----------

/** Il riquadro per «Per te» (gruppo «diritti»): chi integra la retta se serve una RSA. comune = { istat, nome }. */
export function riquadroPerTe(comune) {
  if (!comune?.istat || !comune.nome) return null;
  return {
    id: 'rsa', gruppo: 'diritti', etichetta: 'Anziani non autosufficienti',
    titolo: 'Un genitore non autosufficiente: casa o RSA',
    testo: `La valutazione si chiede al Punto unico di accesso della ASL. In RSA la ASL paga metà della tariffa; se la quota che resta è troppo alta, la domanda di integrazione va al Comune di residenza prima del ricovero: per chi vive qui, ${comune.nome}.`,
    tono: null,
    azioni: [{ strumento: 'rsa', ancora: '', testo: 'Fai il conto e prepara le lettere' }],
    fonte: 'd.P.C.M. 12 gennaio 2017, artt. 21 e 30; legge 328/2000, art. 6, comma 4',
  };
}
