// Regole di «Troppi debiti: come uscirne». Funzioni pure, senza DOM: le usano la pagina, i test,
// lo sportello e il server MCP. Ogni soglia, termine e testo viene da debiti/dati/fonti.json
// (norme lette su Normattiva, Banca d'Italia, INPS ed EUR-Lex il 13/12/2026, testo vigente),
// i tassi soglia da src/dati/tassi.js e i tribunali da src/dati/tribunali.js
// (tutti preparati da scripts/debiti-dati.py).
//
//   valutaDebiti(risposte, { oggi })  conti del mese, strade del Codice della crisi, usura, lettere, fonti
//   conti(risposte)                   quanto resta per le rate, minimo per vivere, soglia dell'incapiente
//   strade(risposte, conti)           ristrutturazione, concordato minore, liquidazione controllata, incapiente
//   valutaTasso({ taeg, categoria, importo, data }, oggi)   confronto con il tasso soglia del trimestre
//   tabellaSoglie(oggi)               la tabella dei tassi soglia in vigore
//   tribunaleDi(istat)                il tribunale del circondario (art. 27, comma 2)
//   testo(esito)                      l'esito in testo semplice
//   riquadroPerTe(istat)              il riquadro per «Per te»
//
// Tool MCP proposto: valuta_debiti(chi, reddito_mensile, mensilita, spese, persone,
//   mutuo_residuo, mutuo_rata, prestiti_residuo, prestiti_rata, carte_residuo, carte_rata,
//   finanziarie_residuo, finanziarie_rata, fisco_residuo, fisco_rata, fornitori_residuo, fornitori_rata,
//   casa, mutuo_in_regola, beni, esdebitato_prima, sopra_soglie, attivita_prosegue, pignoramenti,
//   debiti_esclusi, taeg, categoria_taeg, importo_finanziato, data_contratto, istat, oggi)
//   → testo(valutaDebiti(...)).

import FONTI from './dati/fonti.js';
import TASSI from './dati/tassi.js';
import TRIB from './dati/tribunali.js';
import { data, iso, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI, TASSI };
const R = FONTI.regole;
const V = FONTI.valori;

export const CHI = [
  ['consumatore', 'Privato: i debiti non vengono da un\'attività'],
  ['professionista', 'Professionista o lavoratore autonomo con partita IVA'],
  ['impresa', 'Piccolo imprenditore: negozio, artigiano, ditta, piccola società'],
  ['agricolo', 'Imprenditore agricolo'],
];

export const TIPI = [
  ['mutuo', 'Mutuo'],
  ['prestiti', 'Prestiti personali e cessione del quinto'],
  ['carte', 'Carte revolving'],
  ['finanziarie', 'Finanziamenti per acquisti'],
  ['fisco', 'Tasse, contributi e cartelle'],
  ['fornitori', 'Fornitori, bollette, affitti e altri'],
];

export const CATEGORIE_TASSO = [
  ['revolving', 'Carta revolving'],
  ['carte', 'Rate con carta di credito'],
  ['personale', 'Prestito personale'],
  ['finalizzato', 'Finanziamento per un acquisto (auto, mobili, viaggi)'],
  ['quinto', 'Cessione del quinto di stipendio o pensione'],
  ['mutuo_fisso', 'Mutuo con ipoteca a tasso fisso'],
  ['mutuo_var', 'Mutuo con ipoteca a tasso variabile'],
  ['fido', 'Fido in conto corrente'],
  ['scoperto', 'Scoperto di conto senza fido'],
  ['leasing_auto', 'Leasing di auto, moto, barche'],
  ['leasing_strum', 'Leasing di macchinari e attrezzature'],
  ['leasing_imm_fisso', 'Leasing immobiliare a tasso fisso'],
  ['leasing_imm_var', 'Leasing immobiliare a tasso variabile'],
  ['anticipi', 'Anticipi su fatture e sconto di portafoglio'],
  ['factoring', 'Factoring'],
  ['altri', 'Altri finanziamenti (prestiti di finanziarie non elencati)'],
];
const NOME_CATEGORIA = Object.fromEntries(CATEGORIE_TASSO);

export const DOCUMENTI = [
  ['cr', 'La richiesta alla Centrale dei rischi'],
  ['sic', 'La richiesta a un archivio privato (CRIF e gli altri)'],
  ['rientro', 'La proposta di piano di rientro'],
  ['occ', 'La richiesta di primo colloquio all\'OCC'],
];

export const SIC = [
  ['crif', 'CRIF (Eurisc)'],
  ['experian', 'Experian'],
  ['ctc', 'CTC'],
  ['assilea', 'Assilea'],
];

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const fmt = (n, cifre) => new Intl.NumberFormat('it-IT', { minimumFractionDigits: cifre, maximumFractionDigits: cifre, useGrouping: 'always' }).format(n);
export const eur = (n) => (n === null || n === undefined ? '' : `${fmt(n, Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2)} €`);
const tondo = (n) => Math.round(n * 100) / 100;
const perc = (n) => `${Number(n).toLocaleString('it-IT', { maximumFractionDigits: 2 })}%`;
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/** «1° ottobre 2026», «13 dicembre 2026». */
export const lungo = (d) => { const x = data(d); const g = x.getUTCDate(); return `${g === 1 ? '1°' : g} ${MESI[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };

/** Numero da stringa o numero; accetta la virgola decimale e il punto delle migliaia. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€|%/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const siNo = (v) => (v === true || v === 'si' || v === 'sì' ? true : v === false || v === 'no' ? false : null);

/** Le risposte ripulite: tipi e valori ammessi. */
export function normalizza(r = {}) {
  const a = { ...r };
  if (!CHI.some(([k]) => k === a.chi)) a.chi = null;
  for (const k of ['reddito_mensile', 'spese', 'taeg', 'importo_finanziato', 'rata_proposta']) a[k] = num(a[k]);
  for (const [t] of TIPI) { a[`${t}_residuo`] = num(a[`${t}_residuo`]); a[`${t}_rata`] = num(a[`${t}_rata`]); }
  a.mensilita = [12, 13, 14].includes(num(a.mensilita)) ? num(a.mensilita) : null;
  a.persone = num(a.persone);
  if (a.persone !== null && (a.persone < 1 || a.persone > 20 || !Number.isInteger(a.persone))) a.persone = null;
  for (const k of ['mutuo_in_regola', 'beni', 'sopra_soglie', 'attivita_prosegue', 'pignoramenti', 'debiti_esclusi']) a[k] = siNo(a[k]);
  if (!['proprieta_mutuo', 'proprieta', 'affitto', 'altro'].includes(a.casa)) a.casa = null;
  if (!['no', 'meno5', 'oltre5', 'due_volte'].includes(a.esdebitato_prima)) a.esdebitato_prima = null;
  if (!NOME_CATEGORIA[a.categoria_taeg]) a.categoria_taeg = null;
  a.data_contratto = data(a.data_contratto) ? iso(data(a.data_contratto)) : null;
  a.istat = a.comune?.istat || (/^\d{6}$/.test(String(a.istat || '')) ? String(a.istat) : null);
  return a;
}

// ---------- 1. I conti del mese ----------

/** Parametro della scala di equivalenza dell'ISEE per il numero di persone (DPCM 159/2013, allegato 1). */
export function scala(persone) {
  const n = num(persone);
  if (!n || n < 1) return null;
  return n <= 5 ? V.scala[n - 1] : tondo(V.scala[4] + V.scala_oltre * (n - 5));
}

/**
 * Quanto resta per le rate.
 * @returns {{ redditoMese, redditoAnno, spese, rate, residui, perTipo, disponibile, resta, quota, mesi,
 *   minimoMese, sogliaIncapiente, incapiente: boolean|null, manca: string[] }}
 */
export function conti(r) {
  const a = normalizza(r);
  const manca = [];
  const mens = a.mensilita || 12;
  const redditoMese = a.reddito_mensile === null ? null : tondo(a.reddito_mensile * mens / 12);
  const redditoAnno = a.reddito_mensile === null ? null : tondo(a.reddito_mensile * mens);
  if (a.reddito_mensile === null) manca.push('reddito_mensile');
  if (a.spese === null) manca.push('spese');
  const perTipo = TIPI.map(([t, nome]) => ({ tipo: t, nome, residuo: a[`${t}_residuo`] || 0, rata: a[`${t}_rata`] || 0 })).filter((x) => x.residuo || x.rata);
  const rate = tondo(perTipo.reduce((s, x) => s + x.rata, 0));
  const residui = tondo(perTipo.reduce((s, x) => s + x.residuo, 0));
  const disponibile = redditoMese !== null && a.spese !== null ? tondo(redditoMese - a.spese) : null;
  const resta = disponibile !== null ? tondo(disponibile - rate) : null;
  const sc = scala(a.persone);
  if (sc === null) manca.push('persone');
  const minimoMese = sc === null ? null : tondo(V.assegno_sociale_anno * sc / 12);
  const sogliaIncapiente = sc === null ? null : tondo(V.assegno_sociale_anno * V.incapiente_moltiplicatore * sc);
  let incapiente = null;
  if (redditoAnno !== null && sogliaIncapiente !== null) incapiente = redditoAnno <= sogliaIncapiente;
  if (incapiente === false && disponibile !== null && disponibile <= 0) incapiente = true; // art. 283, comma 2, seconda parte: da valutare
  return {
    redditoMese, redditoAnno, mensilita: mens, spese: a.spese, rate, residui, perTipo, disponibile, resta,
    quota: redditoMese ? tondo((rate / redditoMese) * 100) : null,
    mesi: disponibile > 0 && residui > 0 ? Math.ceil(residui / disponibile) : null,
    scala: sc, minimoMese, sogliaIncapiente,
    incapiente, incapienteSoloSpese: incapiente === true && redditoAnno > sogliaIncapiente,
    manca,
  };
}

/** Il verdetto sul bilancio del mese. */
function verdetto(c) {
  if (c.redditoMese === null) return { tono: 'dato', titolo: 'Inizia dal reddito', testo: 'Scrivi quanto entra ogni mese, quanto spendi per vivere e i debiti che hai: facciamo i conti e ti diciamo quali strade ci sono.' };
  if (!c.rate && !c.residui) return { tono: 'dato', titolo: 'Scrivi i tuoi debiti', testo: 'Per ogni tipo di debito, quanto devi ancora e quanto paghi al mese.' };
  if (c.spese === null) return { tono: 'dato', titolo: 'Manca quanto spendi per vivere', testo: 'Affitto, bollette, spesa, trasporti, scuola: senza le rate dei debiti.' };
  if (c.disponibile <= 0) return { tono: 'no', titolo: 'Il reddito non basta nemmeno per vivere', testo: `Entrano ${eur(c.redditoMese)} al mese e ne spendi ${eur(c.spese)} solo per le spese essenziali: per le rate non resta niente. È il caso tipico in cui la legge offre una via d'uscita.` };
  if (c.resta < 0) return { tono: 'no', titolo: `Ti mancano ${eur(-c.resta)} al mese per pagare tutte le rate`, testo: `Dopo le spese essenziali restano ${eur(c.disponibile)}, ma le rate sono ${eur(c.rate)}. Se non è una difficoltà passeggera, è il segnale di sovraindebitamento: le strade sono qui sotto.` };
  if (c.resta < c.redditoMese * 0.1) return { tono: 'forse', titolo: `Le rate ci stanno, ma restano solo ${eur(c.resta)}`, testo: `Le rate prendono il ${perc(c.quota)} di quello che entra. Basta un imprevisto per non farcela: meglio parlare subito con i creditori di un piano di rientro.` };
  return { tono: 'si', titolo: `Le rate ci stanno: restano ${eur(c.resta)} al mese`, testo: `Le rate prendono il ${perc(c.quota)} di quello che entra. Se un debito ti preoccupa, puoi comunque proporre al creditore un piano di rientro.` };
}

// ---------- 2. Le strade del Codice della crisi ----------

const PRIVATO = 'consumatore';
const esdebitatoTroppo = (a) => a.esdebitato_prima === 'meno5' || a.esdebitato_prima === 'due_volte';

/**
 * Le quattro strade, ognuna con esito: 'si' (puoi provarci), 'forse' (dipende da qualcosa da verificare),
 * 'no' (non è per te), 'dato' (serve una risposta).
 */
export function strade(r, c = conti(r)) {
  const a = normalizza(r);
  const sovra = c.resta !== null && (c.resta < 0 || c.disponibile <= 0);
  const out = [];
  const impresa = a.chi && a.chi !== PRIVATO;
  const ostacoloEsdeb = esdebitatoTroppo(a)
    ? `Hai già avuto l'esdebitazione ${a.esdebitato_prima === 'meno5' ? 'negli ultimi cinque anni' : 'due volte'}: la legge non lo consente.` : null;

  // casa e stipendio, per ogni strada
  const casaPiano = a.casa === 'proprieta_mutuo'
    ? (a.mutuo_in_regola === false
      ? `${R.mutuo_casa.testo} Tu non sei in pari: chiedi all'OCC se proporre al giudice di pagare gli arretrati. Altrimenti la banca va pagata almeno quanto otterrebbe vendendo la casa.`
      : R.mutuo_casa.testo)
    : a.casa === 'proprieta' ? 'Il piano ha contenuto libero: la casa non va venduta per forza, ma ogni creditore che contesta deve ricevere almeno quanto avrebbe se la casa fosse venduta nella liquidazione controllata.'
      : a.casa ? 'Non hai una casa di proprietà: il piano riguarda le tue entrate e gli altri beni.' : 'Rispondi alla domanda sulla casa per sapere cosa succede.';

  // 1. Ristrutturazione dei debiti del consumatore (artt. 67-73)
  {
    const s = { id: 'ristrutturazione', titolo: 'Ristrutturazione dei debiti del consumatore', articoli: 'artt. 67-73', fonti: ['ristrutturazione', 'quinto', 'privilegiati', 'mutuo_casa', 'ostative', 'omologazione', 'protezione', 'creditore_colpevole'] };
    if (!a.chi) Object.assign(s, { esito: 'dato', perche: 'Dicci se i debiti li hai fatti come privato o per un\'attività.', dato: 'chi' });
    else if (impresa) Object.assign(s, { esito: 'no', perche: 'È solo per chi ha fatto i debiti come privato. Per i debiti dell\'attività c\'è il concordato minore. Se hai anche debiti da privato, chiedi all\'OCC come trattarli.' });
    else if (ostacoloEsdeb) Object.assign(s, { esito: 'no', perche: ostacoloEsdeb });
    else if (c.disponibile !== null && c.disponibile <= 0 && a.beni === false) Object.assign(s, { esito: 'forse', perche: 'Il piano deve offrire qualcosa ai creditori: oggi dopo le spese non resta niente e non hai beni. Guarda anche la liberazione dai debiti per chi non può pagare.' });
    else if (sovra) Object.assign(s, { esito: 'si', perche: `Proponi un piano con quello che puoi pagare davvero${c.disponibile > 0 ? ` (oggi circa ${eur(c.disponibile)} al mese)` : ''}. I creditori non votano: decide il giudice.` });
    else Object.assign(s, { esito: c.resta === null ? 'dato' : 'forse', perche: c.resta === null ? 'Servono reddito, spese e rate per capire se sei sovraindebitato.' : 'Oggi le rate ci stanno: la procedura serve quando non riesci più a pagare regolarmente.', dato: c.resta === null ? c.manca[0] : undefined });
    s.requisiti = ['Essere consumatore (debiti fatti da privato).', 'Non aver avuto l\'esdebitazione negli ultimi cinque anni né per due volte.', 'Non esserti indebitato con colpa grave, malafede o frode: lo valuta il giudice sulla relazione dell\'OCC.'];
    s.casa = casaPiano;
    s.stipendio = `Il piano dice quanta parte dello stipendio o della pensione va ai creditori e per quanto tempo; il resto resta a te. ${R.quinto.testo} ${R.protezione.testo}`;
    out.push(s);
  }

  // 2. Concordato minore (artt. 74-83)
  {
    const s = { id: 'concordato_minore', titolo: 'Concordato minore', articoli: 'artt. 74-83', fonti: ['concordato_minore', 'impresa_minore', 'concordato_casa', 'concordato_voto', 'concordato_no', 'concordato_fisco'] };
    if (!a.chi) Object.assign(s, { esito: 'dato', perche: 'Dicci se hai un\'attività (partita IVA, impresa, azienda agricola).', dato: 'chi' });
    else if (!impresa) Object.assign(s, { esito: 'no', perche: 'È per professionisti, piccoli imprenditori e imprenditori agricoli, non per chi ha fatto i debiti da privato.' });
    else if (a.chi === 'impresa' && a.sopra_soglie === true) Object.assign(s, { esito: 'no', perche: `Superi le soglie dell'impresa minore (${eur(V.impresa_attivo)} di attivo, ${eur(V.impresa_ricavi)} di ricavi, ${eur(V.impresa_debiti)} di debiti): per te ci sono gli strumenti per le imprese, con un professionista.` });
    else if (ostacoloEsdeb) Object.assign(s, { esito: 'no', perche: ostacoloEsdeb });
    else if (a.attivita_prosegue === false) Object.assign(s, { esito: 'forse', perche: 'Hai chiuso l\'attività: il concordato minore si può fare solo se qualcuno porta risorse esterne (un familiare, un terzo) che aumentano in modo apprezzabile quello che c\'è per i creditori.' });
    else if (a.chi === 'impresa' && a.sopra_soglie === null) Object.assign(s, { esito: 'dato', perche: 'Serve sapere se l\'impresa resta sotto le soglie dell\'impresa minore.', dato: 'sopra_soglie' });
    else Object.assign(s, { esito: 'si', perche: 'Proponi ai creditori come pagarli continuando a lavorare. Serve il sì dei creditori che hanno la maggioranza dei crediti; chi non risponde conta come sì.' });
    s.requisiti = ['Avere un\'attività: professione, piccola impresa o azienda agricola.', `Per le imprese: mai sopra ${eur(V.impresa_attivo)} di attivo e ${eur(V.impresa_ricavi)} di ricavi l'anno negli ultimi tre anni, debiti fino a ${eur(V.impresa_debiti)}.`, 'Proseguire l\'attività, oppure portare risorse esterne.', 'Non aver avuto l\'esdebitazione negli ultimi cinque anni né per due volte.'];
    s.casa = a.casa === 'proprieta_mutuo' ? R.concordato_casa.testo : a.casa === 'proprieta' ? 'La casa entra nel conto di quello che i creditori avrebbero con la liquidazione: il concordato deve dare loro almeno altrettanto, se qualcuno contesta.' : 'Il concordato riguarda i beni e le entrate dell\'attività e della persona.';
    s.stipendio = 'Paghi i creditori con quello che l\'attività guadagna, nei tempi scritti nella proposta. Il giudice può approvare anche senza il sì del Fisco o dell\'INPS, se per loro la proposta è conveniente.';
    out.push(s);
  }

  // 3. Liquidazione controllata (artt. 268-277) ed esdebitazione dopo tre anni (art. 282)
  {
    const s = { id: 'liquidazione', titolo: 'Liquidazione controllata', articoli: 'artt. 268-277 e 282', fonti: ['liquidazione', 'liquidazione_esclusi', 'liquidazione_sentenza', 'esdebitazione', 'esdebitazione_condizioni'] };
    if (c.resta === null) Object.assign(s, { esito: 'dato', perche: 'Servono reddito, spese e rate.', dato: c.manca[0] || 'reddito_mensile' });
    else if (!sovra) Object.assign(s, { esito: 'forse', perche: 'Oggi le rate ci stanno: la liquidazione serve quando non riesci più a pagare.' });
    else if (a.beni === false && c.incapiente === true) Object.assign(s, { esito: 'forse', perche: 'Se la chiedi tu, si apre solo se l\'OCC attesta che c\'è qualcosa da dare ai creditori. Senza beni e con un reddito sotto la soglia, guarda prima la liberazione per chi non può pagare.' });
    else Object.assign(s, { esito: 'si', perche: `Metti a disposizione i beni e la parte di reddito che supera il necessario per vivere. Dopo ${V.anni_esdebitazione} anni dall'apertura i debiti rimasti si cancellano, se il tribunale ti riconosce l'esdebitazione.` });
    s.requisiti = ['Essere sovraindebitato (vale per tutti: privati, professionisti, piccole imprese).', 'L\'OCC deve attestare che c\'è qualcosa da distribuire ai creditori.', 'Per l\'esdebitazione: niente colpa grave, malafede o frode; collaborare con il liquidatore.'];
    s.casa = a.casa === 'proprieta' || a.casa === 'proprieta_mutuo' ? 'La casa di proprietà la vende il liquidatore e il ricavato va ai creditori (prima alla banca con l\'ipoteca). Restano fuori solo i beni del fondo patrimoniale, salvo i debiti fatti per i bisogni della famiglia.' : 'Non hai una casa di proprietà: il liquidatore prende gli altri beni e la parte di reddito oltre il necessario.';
    s.stipendio = R.liquidazione_esclusi.testo;
    out.push(s);
  }

  // 4. Esdebitazione del debitore incapiente (art. 283)
  {
    const s = { id: 'incapiente', titolo: 'Liberazione dai debiti per chi non può pagare (incapiente)', articoli: 'art. 283', fonti: ['incapiente', 'incapiente_soglia', 'incapiente_domanda', 'incapiente_dopo', 'esclusi'] };
    const soglia = c.sogliaIncapiente !== null ? `${eur(c.sogliaIncapiente)} l'anno per ${a.persone === 1 ? 'una persona' : `${a.persone} persone`}` : '';
    if (a.esdebitato_prima === 'due_volte' || a.esdebitato_prima === 'meno5') Object.assign(s, { esito: 'forse', perche: 'Si può avere una sola volta nella vita. Se l\'esdebitazione che hai già avuto era questa, non puoi chiederla di nuovo: chiedi all\'OCC.' });
    else if (a.casa === 'proprieta' || a.casa === 'proprieta_mutuo' || a.beni === true) Object.assign(s, { esito: 'no', perche: 'Hai una casa o altri beni da cui i creditori possono avere qualcosa: questa strada è per chi non ha niente da dare. Guarda la liquidazione controllata.' });
    else if (c.incapiente === null) Object.assign(s, { esito: 'dato', perche: 'Servono il reddito, quante persone siete in famiglia e se hai beni.', dato: c.manca.find((m) => m === 'reddito_mensile' || m === 'persone') || 'beni' });
    else if (c.incapiente && c.incapienteSoloSpese) Object.assign(s, { esito: 'forse', perche: `Il tuo reddito (${eur(c.redditoAnno)} l'anno) supera la soglia di ${soglia}, ma non copre nemmeno le spese per vivere: anche questo vale, se il giudice riconosce quelle spese come necessarie.` });
    else if (c.incapiente) Object.assign(s, { esito: a.beni === null ? 'forse' : 'si', perche: `Il tuo reddito (${eur(c.redditoAnno)} l'anno) non supera la soglia di ${soglia}.${a.beni === null ? ' Resta da dire se hai beni (case, terreni, risparmi, auto di valore).' : ''}`, dato: a.beni === null ? 'beni' : undefined });
    else Object.assign(s, { esito: 'no', perche: `Il tuo reddito (${eur(c.redditoAnno)} l'anno) supera la soglia di ${soglia} e copre le spese per vivere: hai qualcosa da offrire, quindi le strade sono un piano o la liquidazione.` });
    s.requisiti = ['Essere una persona fisica, anche con partita IVA.', 'Non avere niente da dare ai creditori, né oggi né in prospettiva.', 'Essere meritevole: niente atti in frode, niente dolo o colpa grave nell\'indebitarti.', 'Solo una volta nella vita.'];
    s.casa = 'Chi ha una casa di proprietà di solito non è incapiente: la casa è un bene che i creditori possono prendere.';
    s.stipendio = `Lo stipendio o la pensione restano a te. Per ${V.anni_controllo_incapiente} anni presenti ogni anno all'OCC la dichiarazione delle entrate in più: se arrivano entrate importanti, i creditori possono chiedere di essere pagati con quelle.`;
    out.push(s);
  }
  return out;
}

// ---------- 3. Usura: il tasso soglia del trimestre ----------

/** Il trimestre dei tassi soglia che comprende la data (o null se non è nei dati). */
export function trimestre(giorno) {
  const g = iso(data(giorno));
  return TASSI.trimestri.find((t) => t.dal <= g && g <= t.al) || null;
}

/** La tabella in vigore oggi, ordinata come i nomi delle categorie. Se manca, l'ultima letta con «scaduta: true». */
export function tabellaSoglie(oggi) {
  const g = iso(oggiDi(oggi));
  const t = trimestre(g);
  const usa = t || TASSI.trimestri.at(-1);
  const ordine = CATEGORIE_TASSO.map(([k]) => k);
  const righe = usa.righe.map(([k, da, fino, tegm, soglia]) => ({ categoria: k, nome: NOME_CATEGORIA[k], da, fino, classe: classeTesto(da, fino), tegm, soglia }))
    .sort((x, y) => ordine.indexOf(x.categoria) - ordine.indexOf(y.categoria) || x.da - y.da);
  return { dal: usa.dal, al: usa.al, fonte: usa.fonte, righe, scaduta: !t || undefined };
}

function classeTesto(da, fino) {
  if (!da && fino === null) return 'qualunque importo';
  if (!da) return `fino a ${eur(fino)}`;
  if (fino === null) return `oltre ${eur(da)}`;
  return `da ${eur(da)} a ${eur(fino)}`;
}

/**
 * Confronta il TAEG del contratto con il tasso soglia del trimestre in cui è stato firmato
 * (d.l. 394/2000, art. 1) o, senza data, con quello in vigore oggi.
 * @returns {{ esito: 'sopra'|'vicino'|'sotto'|'dato', titolo, testo, soglia?, tegm?, trimestre?, fonti }}
 */
export function valutaTasso({ taeg, categoria, importo, data: firmato } = {}, oggi) {
  const fonti = ['usura_soglia', 'usura_momento', 'usura_reato', 'usura_nullita'];
  const t = num(taeg);
  if (t === null) return { esito: 'dato', titolo: 'Scrivi il TAEG del contratto', testo: 'È scritto nel contratto e nel documento «Informazioni europee di base sul credito ai consumatori».', dato: 'taeg', fonti };
  if (!NOME_CATEGORIA[categoria]) return { esito: 'dato', titolo: 'Che tipo di finanziamento è?', testo: 'Ogni tipo ha la sua soglia.', dato: 'categoria_taeg', fonti };
  const quando = firmato ? iso(data(firmato)) : iso(oggiDi(oggi));
  const tr = trimestre(quando);
  if (!tr) {
    const primo = TASSI.trimestri[0].dal;
    const testo = quando < primo
      ? `Per i contratti firmati prima del ${lungo(primo)} la tabella non è in questo strumento: la trovi nella serie storica della Banca d'Italia.`
      : `La tabella del trimestre in cui hai firmato (${lungo(quando)}) non è ancora in questo strumento: guarda il decreto del Ministero dell'Economia per quel trimestre, affisso in ogni banca e pubblicato in Gazzetta Ufficiale.`;
    return { esito: 'dato', titolo: 'Manca la tabella di quel trimestre', testo, fonti, link: 'https://www.bancaditalia.it/compiti/vigilanza/compiti-vigilanza/tegm/index.html' };
  }
  const righe = tr.righe.filter((x) => x[0] === categoria);
  const imp = num(importo);
  let scelte = righe;
  if (righe.length > 1) {
    if (imp !== null) scelte = righe.filter(([, da, fino]) => (da === 0 ? imp >= 0 : imp > da) && (fino === null || imp <= fino));
  }
  const soglie = scelte.map((x) => x[4]);
  const min = Math.min(...soglie), max = Math.max(...soglie);
  const quale = `${NOME_CATEGORIA[categoria].toLowerCase()}${scelte.length === 1 && righe.length > 1 ? `, ${classeTesto(scelte[0][1], scelte[0][2])}` : ''}`;
  const periodo = `dal ${lungo(tr.dal)} al ${lungo(tr.al)}`;
  const base = { trimestre: { dal: tr.dal, al: tr.al, fonte: tr.fonte }, fonti, categoria, taeg: t };
  if (scelte.length > 1) {
    if (t > max) return { ...base, esito: 'sopra', soglia: max, titolo: `TAEG del ${perc(t)}: sopra tutte le soglie (fino al ${perc(max)})`, testo: `Per ${quale} ${periodo} la soglia va dal ${perc(min)} al ${perc(max)} secondo l'importo. Il tuo tasso le supera tutte: è un segnale da far verificare subito.` };
    if (t <= min) return { ...base, esito: 'sotto', soglia: min, titolo: `TAEG del ${perc(t)}: sotto la soglia`, testo: `Per ${quale} ${periodo} la soglia è almeno del ${perc(min)}.` };
    return { ...base, esito: 'dato', titolo: 'Dipende dall\'importo finanziato', testo: `Per ${quale} ${periodo} la soglia va dal ${perc(min)} al ${perc(max)}: scrivi l'importo del finanziamento.`, dato: 'importo_finanziato' };
  }
  const [, , , tegm, soglia] = scelte[0];
  const r0 = { ...base, soglia, tegm };
  if (t > soglia) return { ...r0, esito: 'sopra', titolo: `TAEG del ${perc(t)}: sopra la soglia del ${perc(soglia)}`, testo: `Per ${quale} ${periodo} il tasso medio era del ${perc(tegm)} e la soglia dell'usura del ${perc(soglia)}. È un segnale da far verificare: nel calcolo dell'usura contano anche commissioni e spese, e il TAEG del contratto non coincide sempre con il tasso usato per la soglia. Se gli interessi sono usurari, la clausola è nulla e non sono dovuti interessi.` };
  if (soglia - t <= 1) return { ...r0, esito: 'vicino', titolo: `TAEG del ${perc(t)}: appena sotto la soglia del ${perc(soglia)}`, testo: `Per ${quale} ${periodo} la soglia era del ${perc(soglia)}. Con commissioni, spese o interessi di mora non compresi nel TAEG potrebbe superarla: fai controllare il conto completo.` };
  return { ...r0, esito: 'sotto', titolo: `TAEG del ${perc(t)}: sotto la soglia del ${perc(soglia)}`, testo: `Per ${quale} ${periodo} il tasso medio era del ${perc(tegm)} e la soglia del ${perc(soglia)}.` };
}

// ---------- 4. Il tribunale del circondario ----------

/** Il tribunale competente per il Comune (art. 27, comma 2): lì si presenta la domanda, tramite un OCC del circondario. */
export function tribunaleDi(istat) {
  const k = String(istat || '').padStart(6, '0');
  const i = TRIB.comuni[k];
  if (i === undefined) return null;
  const t = TRIB.tribunali[Array.isArray(i) ? i[0] : i];
  return t ? { ...t, fonte: TRIB.fonte, url: TRIB.url, letto: TRIB.letto } : null;
}

export const REGISTRO_OCC = R.occ_registro.norma.url;

// ---------- 5. Lettere: il piano di rientro ----------

/** La rata da proporre a un creditore: quello che resta dopo le spese, diviso in proporzione ai debiti. */
export function rataProposta(r, tipo, c = conti(r)) {
  const a = normalizza(r);
  if (a.rata_proposta) return { rata: a.rata_proposta, come: 'scritta da te' };
  const x = c.perTipo.find((p) => p.tipo === tipo);
  if (!x || !x.residuo || !c.residui || !(c.disponibile > 0)) return null;
  const rata = Math.max(1, Math.floor((c.disponibile * x.residuo) / c.residui));
  return { rata, come: `quello che ti resta dopo le spese (${eur(c.disponibile)}) diviso tra i creditori in proporzione a quanto devi a ciascuno`, mesi: Math.ceil(x.residuo / rata) };
}

// ---------- Tutto insieme ----------

export function valutaDebiti(r = {}, { oggi } = {}) {
  const a = normalizza(r);
  const giorno = iso(oggiDi(oggi));
  const c = conti(a);
  const st = c.redditoMese === null && !a.chi ? [] : strade(a, c);
  const voci = [];
  const usate = new Set(['sovraindebitamento', 'consumatore', 'competenza', 'occ', 'occ_chi', 'occ_registro']);
  const voce = (esito, titolo, spiegazione, regola, dato) => { voci.push({ esito, titolo, spiegazione, regola, dato }); if (regola) usate.add(regola); };

  if (c.minimoMese !== null && c.redditoMese !== null) {
    voce('info', `Per la legge, a ${a.persone === 1 ? 'una persona' : `${a.persone} persone`} servono almeno ${eur(c.minimoMese)} al mese per vivere`, `È l'assegno sociale (${eur(V.assegno_sociale_anno)} l'anno nel ${V.anno_assegno}) moltiplicato per ${String(c.scala).replace('.', ',')}, il parametro dell'ISEE. Chi ti ha prestato soldi doveva tenerne conto: se dopo le rate ti restava meno di questo, l'OCC lo scrive nella relazione e quel creditore non può opporsi al piano dicendo che non gli conviene.`, 'dignitoso');
    usate.add('creditore_colpevole'); usate.add('merito'); usate.add('assegno_sociale'); usate.add('scala');
    if (c.spese !== null && c.spese < c.minimoMese) voce('forse', 'Le spese che hai scritto sono sotto quel minimo', 'Controlla di aver messo tutto: affitto, bollette, spesa, trasporti, salute, scuola. Le spese vere contano per decidere quanto puoi dare ai creditori.', 'dignitoso', 'spese');
  }
  if (c.mesi !== null && c.resta < 0) voce('info', `Con quello che resta dopo le spese ti servirebbero almeno ${c.mesi} mesi`, `Hai ${eur(c.residui)} di debiti e, dopo le spese, ${eur(c.disponibile)} al mese: senza contare gli interessi, circa ${(Math.round(c.mesi / 12 * 10) / 10).toLocaleString('it-IT')} anni.`);
  if (a.pignoramenti) voce('forse', 'Hai già un pignoramento', `${R.protezione.testo} ${R.pignoramento.testo}`, 'protezione');
  if (a.debiti_esclusi) voce('forse', 'Alcuni debiti non si cancellano mai', R.esclusi.testo, 'esclusi');
  if (a.fisco_residuo || a.fisco_rata) voce('info', 'Anche i debiti con il Fisco entrano nella procedura', `${R.occ_fisco.testo} Per le cartelle (rate, prescrizione, rottamazioni) c'è lo strumento dedicato.`, 'occ_fisco');
  if (c.residui) { voce('info', 'Gli interessi si fermano', R.interessi_sospesi.testo, 'interessi_sospesi'); }
  if (a.esdebitato_prima === 'oltre5') voce('info', 'Hai già avuto un\'esdebitazione più di cinque anni fa', 'Puoi chiederla di nuovo, ma al massimo due volte nella vita; quella per chi non può pagare (incapiente) una volta sola.', 'ostative');

  const usura = a.taeg !== null || a.categoria_taeg ? valutaTasso({ taeg: a.taeg, categoria: a.categoria_taeg, importo: a.importo_finanziato, data: a.data_contratto }, giorno) : null;
  if (usura) for (const f of usura.fonti) usate.add(f);
  if (usura?.esito === 'sopra') usate.add('fondo_usura');

  const trib = a.istat ? tribunaleDi(a.istat) : null;
  if (a.istat && !trib) voce('dato', 'Non troviamo il tribunale di questo Comune', 'Il tribunale è quello del circondario dove abiti: chiedilo all\'ufficio del Comune o cercalo nella Giustizia Map del Ministero della Giustizia.');

  const passi = [];
  if (c.redditoMese !== null && c.residui) {
    if (c.resta !== null && c.resta >= 0) passi.push({ titolo: 'Parla con i creditori prima di saltare una rata', testo: 'Proponi un piano di rientro per iscritto: la lettera è qui sotto. Tieni copia di tutto.' });
    passi.push({ titolo: 'Chiedi i tuoi dati alla Centrale dei rischi e agli archivi privati', testo: `${R.cr.testo} ${R.sic.testo}` });
    if (st.some((s) => s.esito === 'si' || s.esito === 'forse')) {
      passi.push({ titolo: 'Prepara i documenti', testo: 'Elenco di tutti i creditori con quanto devi, contratti, estratti conto, dichiarazioni dei redditi degli ultimi tre anni, buste paga o cedolini della pensione, elenco dei beni, atti importanti degli ultimi cinque anni (vendite, donazioni).' });
      passi.push({ titolo: 'Chiedi un primo colloquio a un OCC del tuo circondario', testo: `${R.occ.testo} ${R.occ_registro.testo}` });
      passi.push({ titolo: 'L\'OCC ti aiuta a scegliere la strada e scrive la relazione', testo: R.occ_relazione.testo });
    }
  }

  const aiuto = [
    { chi: 'Un OCC del circondario del tuo tribunale', quando: 'Per capire quale procedura fa per te e presentarla: senza avvocato, i compensi li paghi tu (dimezzati se sei incapiente).' },
    { chi: 'Le fondazioni e associazioni antiusura riconosciute', quando: 'Se hai paura di non farcela o qualcuno ti ha prestato soldi a tassi altissimi: ascolto gratuito e, a volte, garanzie per un prestito in banca.' },
    { chi: 'Le associazioni dei consumatori, un CAF o un patronato', quando: 'Per controllare contratti, tassi e segnalazioni, e per i reclami a banche e finanziarie.' },
    { chi: 'Un avvocato', quando: 'Se c\'è un pignoramento in corso, una causa, un sospetto di usura o debiti dell\'attività complicati. Con un reddito basso puoi chiedere il patrocinio a spese dello Stato.' },
  ];

  const rimandi = [];
  if (a.fisco_residuo || a.fisco_rata) rimandi.push({ strumento: 'cartelle', titolo: 'Una cartella o un avviso da pagare', testo: 'Rate con l\'Agenzia delle entrate-Riscossione, prescrizione, lettere.' });
  rimandi.push({ strumento: 'pignoramento', titolo: 'Pignoramento', testo: 'Quanto possono prendere dallo stipendio, dalla pensione e dal conto.' });
  rimandi.push({ strumento: 'banca', titolo: 'Problemi con la banca', testo: 'Reclamo, Arbitro Bancario Finanziario, segnalazioni sbagliate in Centrale dei rischi o in CRIF.' });
  if (usura?.esito === 'sopra') rimandi.push({ strumento: 'denuncia', titolo: 'Denuncia', testo: 'Se pensi di essere vittima di usura: come presentare una denuncia.' });
  if (a.data_contratto || usura) rimandi.push({ strumento: 'patrocinio', titolo: 'Patrocinio a spese dello Stato', testo: 'L\'avvocato pagato dallo Stato per chi ha un reddito basso.' });

  const avvertenze = [
    `Le soglie che dipendono dall'assegno sociale usano l'importo ${V.anno_assegno} (${eur(V.assegno_sociale_anno)} l'anno). Dal 1° gennaio 2027 l'assegno sociale cambia con la rivalutazione annuale e le soglie con lui.`,
    'Le procedure le valuta l\'OCC e le decide il giudice: qui trovi le regole e i conti, non un parere legale.',
  ];
  const tab = tabellaSoglie(giorno);
  if (tab.scaduta) avvertenze.push(`La tabella dei tassi soglia qui è quella fino al ${lungo(tab.al)}: per i contratti firmati dopo, guarda il decreto del nuovo trimestre.`);
  else if (tab.al === '2026-12-31') avvertenze.push('Dal 1° gennaio 2027 vale una nuova tabella dei tassi soglia (decreto di fine dicembre 2026).');

  for (const s of st) for (const f of s.fonti) usate.add(f);
  for (const d of ['cr', 'cr_36', 'sic', 'accesso_dati', 'accesso_tempi']) usate.add(d);

  return {
    verificato: VERIFICATO, oggi: giorno, risposte: a,
    conti: c, verdetto: verdetto(c), voci, strade: st, usura,
    tribunale: trib, registroOcc: REGISTRO_OCC, occChi: R.occ_chi.testo,
    documenti: DOCUMENTI.map(([tipo, titolo]) => ({ tipo, titolo })),
    passi, aiuto, rimandi, avvertenze,
    fonti: unici([...usate].map(fonte)),
  };
}

// ---------- testo semplice ----------

const SEGNO = { si: 'puoi provarci', forse: 'da verificare', no: 'non è per te', dato: 'serve un dato' };

/** L'esito in testo semplice, per l'assistente e il server MCP. */
export function testo(e) {
  const c = e.conti;
  const righe = [`${e.verdetto.titolo}. ${e.verdetto.testo}`];
  if (c.redditoMese !== null) {
    righe.push('', 'I conti del mese:');
    righe.push(`- Entrate: ${eur(c.redditoMese)} al mese${c.mensilita !== 12 ? ` (${c.mensilita} mensilità divise su 12 mesi)` : ''}`);
    if (c.spese !== null) righe.push(`- Spese essenziali: ${eur(c.spese)}`);
    if (c.rate) righe.push(`- Rate: ${eur(c.rate)} (${c.quota !== null ? `${perc(c.quota)} delle entrate` : ''})`);
    if (c.resta !== null) righe.push(`- Resta: ${eur(c.resta)}`);
    if (c.residui) righe.push(`- Debiti da pagare: ${eur(c.residui)}`);
    if (c.minimoMese !== null) righe.push(`- Minimo per vivere secondo la legge (art. 68, comma 3): ${eur(c.minimoMese)} al mese`);
    if (c.sogliaIncapiente !== null) righe.push(`- Soglia di reddito dell'incapiente (art. 283, comma 2): ${eur(c.sogliaIncapiente)} l'anno`);
  }
  if (e.strade.length) {
    righe.push('', 'Le strade del Codice della crisi (d.lgs. 14/2019):');
    for (const s of e.strade) righe.push(`- ${s.titolo} (${s.articoli}): ${SEGNO[s.esito]}. ${s.perche}`, `  Casa: ${s.casa}`, `  Stipendio: ${s.stipendio}`);
  }
  if (e.voci.length) righe.push('', 'Da sapere:', ...e.voci.map((v) => `- ${v.titolo}. ${v.spiegazione}`));
  if (e.usura) righe.push('', `Usura: ${e.usura.titolo}. ${e.usura.testo}`);
  if (e.tribunale) righe.push('', `Tribunale competente: ${e.tribunale.nome}, ${e.tribunale.indirizzo}${e.tribunale.citta ? `, ${e.tribunale.cap ? `${e.tribunale.cap} ` : ''}${e.tribunale.citta}` : ''}${e.tribunale.pec ? `, PEC ${e.tribunale.pec}` : ''}. La domanda passa da un OCC di questo circondario (registro: ${e.registroOcc}).`);
  if (e.passi.length) righe.push('', 'I passi:', ...e.passi.map((p, i) => `${i + 1}. ${p.titolo}. ${p.testo}`));
  if (e.avvertenze.length) righe.push('', ...e.avvertenze);
  if (e.fonti.length) righe.push('', `Fonti verificate il ${lungo(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  righe.push('', 'Informazioni sulle regole, non un parere legale: valuta l\'OCC, decide il giudice, le firme sono tue.');
  return righe.join('\n');
}

// ---------- «Per te» ----------

/** Il riquadro per «Per te» (gruppo «diritti»): il tribunale dove si presentano le procedure per i debiti. */
export function riquadroPerTe(istat) {
  const t = tribunaleDi(istat);
  if (!t) return null;
  return {
    id: 'debiti', gruppo: 'diritti', etichetta: 'Troppi debiti',
    titolo: t.nome,
    testo: `Se non riesci più a pagare i debiti, le procedure per uscirne si presentano qui, tramite un Organismo di composizione della crisi (OCC) di questo circondario, senza avvocato. ${t.indirizzo}${t.citta ? `, ${t.citta}` : ''}.`,
    tono: null,
    azioni: [{ strumento: 'debiti', ancora: `istat=${String(istat).padStart(6, '0')}`, testo: 'Fai i conti e trova la strada' }],
    fonte: `${TRIB.fonte}; d.lgs. 14/2019, artt. 27 e 68`,
  };
}
