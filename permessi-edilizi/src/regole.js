// Regole di «Che permesso serve per i lavori». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Ogni titolo, termine e importo cita la sua fonte in
// permessi-edilizi/dati/fonti.json (norme lette su Normattiva il 13/12/2026, glossario dalla
// Gazzetta Ufficiale n. 81/2018; vedi scripts/permessi-edilizi-dati.py).
//
//   valutaPermesso(risposte)   il titolo che serve per un lavoro, con vincoli, tempi, sanzioni, documenti
//   tolleranza(dati)           la tolleranza costruttiva dell'art. 34-bis e il controllo di una misura
//   testo(esito)               l'esito in testo semplice
//   riquadroPerTe({ regione }) il riquadro per «Per te»
//
// Le regole nazionali sono quelle del d.P.R. 380/2001; le Regioni possono ampliare o ridurre
// alcuni regimi (artt. 6, 6-bis, 10, 22), e lo strumento lo dice sempre.

import DATI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, giorniTra, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
export const FONTI = DATI.fonti;
export const GLOSSARIO = DATI.glossario;

const fonte = (id) => (FONTI[id] ? { id, titolo: FONTI[id].titolo, url: FONTI[id].url } : null);
const lungo = (s) => (s ? data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const sn = (v) => (v === true ? true : v === false ? false : null); // si/no/«non so»
const num = (x) => (x === undefined || x === null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const pc = (n) => `${String(Math.round(n * 100) / 100).replace('.', ',')}%`;

// ---------- i titoli ----------

/** I titoli edilizi: chi li presenta, quando si parte, cosa fa il Comune, silenzio-assenso, sanzioni. */
export const TITOLI = {
  libera: {
    nome: 'Attività edilizia libera', sigla: 'Libera', ordine: 0,
    chi: 'Nessuna pratica al Comune. Il lavoro deve comunque rispettare piano regolatore, regolamento edilizio e norme di settore (antisismiche, igienico-sanitarie, sicurezza, energia, beni culturali e paesaggio).',
    inizio: 'Quando vuoi.',
    comune: 'Nessun controllo prima dei lavori; il Comune può controllare in ogni momento.',
    silenzio: null,
    validita: null,
    sanzione: 'Se il lavoro non era davvero libero si applicano le sanzioni del titolo che serviva.',
    fonti: ['dpr380_6', 'dm_glossario'],
  },
  libera_cal: {
    nome: 'Attività libera con comunicazione di avvio lavori', sigla: 'Libera + comunicazione', ordine: 1,
    chi: 'Mandi al Comune la comunicazione di avvio dei lavori: non serve l\'asseverazione di un tecnico.',
    inizio: 'Dopo la comunicazione. L\'opera va tolta quando finisce l\'esigenza e comunque entro 180 giorni, montaggio e smontaggio compresi.',
    comune: 'Nessun termine: è una comunicazione.',
    silenzio: null,
    validita: '180 giorni al massimo.',
    sanzione: 'Se l\'opera resta oltre i 180 giorni non è più temporanea: serve il titolo di una costruzione stabile.',
    fonti: ['dpr380_6', 'dm_glossario'],
  },
  cila: {
    nome: 'CILA, comunicazione di inizio lavori asseverata', sigla: 'CILA', ordine: 2,
    chi: 'La presenti al Comune (anche per via telematica) con il progetto e l\'asseverazione di un tecnico abilitato, che attesta la conformità a piano e regolamento e che le strutture non sono toccate, e i dati dell\'impresa.',
    inizio: 'Dal giorno in cui la presenti.',
    comune: 'Nessun termine per rispondere: la CILA non è un\'autorizzazione. Il Comune controlla come dice la legge regionale, anche a campione e con sopralluoghi.',
    silenzio: 'Non serve: i lavori partono con la comunicazione.',
    validita: null,
    sanzione: '1.000 euro. Se la presenti spontaneamente mentre i lavori sono in corso: 333,33 euro (ridotta di due terzi).',
    fonti: ['dpr380_6bis'],
  },
  scia: {
    nome: 'SCIA, segnalazione certificata di inizio attività', sigla: 'SCIA', ordine: 3,
    chi: 'La presenti allo sportello unico per l\'edilizia del Comune con l\'asseverazione e gli elaborati di un tecnico abilitato.',
    inizio: 'Dal giorno in cui la presenti (con i vincoli, prima servono le autorizzazioni dei vincoli).',
    comune: 'Entro 30 giorni può vietare di proseguire o chiederti di adeguare i lavori; dopo, solo nei casi di autotutela.',
    silenzio: 'Non è un silenzio-assenso: la SCIA vale subito, il Comune controlla dopo.',
    validita: null,
    sanzione: 'Senza SCIA: sanzione pari al triplo dell\'aumento di valore dell\'immobile, almeno 1.032 euro. Se la presenti spontaneamente a lavori in corso: 516 euro. A lavori finiti: SCIA in sanatoria con oblazione da 1.032 a 10.328 euro (da 516 a 5.164 se l\'opera era in regola allora e lo è oggi).',
    fonti: ['dpr380_22', 'l241_19', 'dpr380_37', 'dpr380_36bis'],
  },
  scia_alt: {
    nome: 'SCIA in alternativa al permesso di costruire', sigla: 'SCIA alternativa', ordine: 4,
    chi: 'Il proprietario o chi ha titolo, con una relazione dettagliata e gli elaborati di un progettista abilitato. Si paga il contributo di costruzione.',
    inizio: 'Non prima di 30 giorni dalla presentazione.',
    comune: 'Entro i 30 giorni può notificarti l\'ordine motivato di non fare l\'intervento.',
    silenzio: 'Se entro 30 giorni non arriva l\'ordine, puoi iniziare.',
    validita: 'Vale al massimo tre anni. A fine lavori servono il collaudo finale del tecnico e la variazione catastale.',
    sanzione: 'Senza titolo è un reato come per il permesso di costruire mancante: arresto fino a due anni e ammenda; sanatoria solo con la doppia conformità.',
    fonti: ['dpr380_23', 'dpr380_44', 'dpr380_31_36'],
  },
  pdc: {
    nome: 'Permesso di costruire', sigla: 'Permesso di costruire', ordine: 5,
    chi: 'Il proprietario o chi ha titolo presenta la domanda allo sportello unico, con il progetto e l\'asseverazione di un progettista abilitato. Il permesso è oneroso: si paga il contributo di costruzione, salvo i casi di esenzione.',
    inizio: 'Solo dopo il rilascio (o il silenzio-assenso). I lavori vanno iniziati entro un anno e finiti entro tre anni dall\'inizio, salvo proroga chiesta prima.',
    comune: 'Nomina il responsabile entro 10 giorni; istruttoria entro 60 giorni (può interromperla una volta, entro 30 giorni, per chiedere documenti); decisione entro 30 giorni dalla proposta (40 se ti comunica i motivi del diniego). Per i progetti particolarmente complessi i termini raddoppiano.',
    silenzio: 'Sì: senza un diniego motivato nei termini si forma il silenzio-assenso, e il Comune ti rilascia l\'attestazione entro 15 giorni. Con vincoli paesaggistici, culturali, ambientali o idrogeologici solo se hai già le autorizzazioni dei vincoli.',
    validita: 'Inizio entro un anno, fine entro tre anni dall\'inizio.',
    sanzione: 'Lavori senza permesso: reato (arresto fino a due anni e ammenda da 5.164 a 51.645 euro, aumentata del 100% dal d.l. 269/2003) e ingiunzione di demolire entro 90 giorni. Il permesso in sanatoria si ottiene solo se l\'opera era conforme sia quando è stata fatta sia oggi.',
    fonti: ['dpr380_10', 'dpr380_11', 'dpr380_20', 'dpr380_15', 'dpr380_44', 'dpr380_31_36'],
  },
  pas: {
    nome: 'PAS, procedura abilitativa semplificata (rinnovabili)', sigla: 'PAS', ordine: 3.5,
    chi: 'Presenti al Comune il progetto con le asseverazioni di un tecnico abilitato e, se servono, la CILA o la SCIA per le opere edilizie.',
    inizio: 'Quando il titolo si perfeziona: dopo 30 giorni senza diniego (45 se servono atti di assenso del Comune, per esempio l\'autorizzazione paesaggistica delegata).',
    comune: '30 giorni, sospendibili una volta per chiedere integrazioni; conferenza di servizi se servono atti di altri enti.',
    silenzio: 'Sì: senza un diniego espresso il titolo si intende perfezionato senza prescrizioni.',
    validita: null,
    sanzione: 'Le conseguenze di un impianto senza PAS sono nel d.lgs. 190/2024 e, per le opere edilizie, nel d.P.R. 380/2001: questo strumento non le calcola.',
    fonti: ['dlgs190_8', 'dlgs190_7'],
  },
};

/** I regimi dell'autorizzazione paesaggistica. */
export const PAESAGGIO = {
  esente: {
    nome: 'Nessuna autorizzazione paesaggistica',
    tempi: 'Nessun procedimento, se il lavoro rispetta davvero le condizioni della voce.',
    fonti: ['dpr31_allegati'],
  },
  semplificata: {
    nome: 'Autorizzazione paesaggistica semplificata',
    chi: 'Domanda allo sportello unico per l\'edilizia con la relazione paesaggistica semplificata firmata da un tecnico abilitato.',
    tempi: 'Entro 60 giorni dalla domanda (termine tassativo): 20 giorni al Comune per la proposta, 20 alla Soprintendenza per il parere, 10 per il provvedimento.',
    silenzio: 'Se la Soprintendenza non dà il parere in tempo si forma il silenzio-assenso e il Comune rilascia l\'autorizzazione.',
    giorni: 60,
    fonti: ['dpr31_allegati', 'dpr31_tempi'],
  },
  ordinaria: {
    nome: 'Autorizzazione paesaggistica ordinaria',
    chi: 'Domanda all\'ente competente (la Regione o l\'ente a cui ha delegato la funzione) con il progetto e la relazione paesaggistica. Niente lavori prima dell\'autorizzazione, che viene prima del titolo edilizio.',
    tempi: '40 giorni all\'ente per mandare gli atti alla Soprintendenza, 45 alla Soprintendenza per il parere, 20 per decidere. Se la Soprintendenza tace per 60 giorni l\'ente decide comunque; se l\'ente non decide puoi chiedere alla Regione di provvedere entro 60 giorni.',
    silenzio: 'Nessun silenzio-assenso sull\'autorizzazione.',
    validita: 'Vale cinque anni; i lavori iniziati possono finire entro l\'anno dopo.',
    giorni: 105,
    fonti: ['dlgs42_146'],
  },
  rinnovabili_30: {
    nome: 'Autorizzazione paesaggistica in 30 giorni (rinnovabili)',
    chi: 'Domanda all\'autorità che tutela il vincolo, che chiede il parere vincolante della Soprintendenza (20 giorni).',
    tempi: '30 giorni dalla domanda, sospendibili una volta per integrazioni (al massimo 15 giorni, prorogabili di altri 15).',
    silenzio: 'Sì: dopo 30 giorni l\'autorizzazione si intende rilasciata senza prescrizioni, salvo parere negativo della Soprintendenza.',
    giorni: 30,
    fonti: ['dlgs190_7'],
  },
};

const SANZIONE_PAESAGGIO = 'Lavori senza autorizzazione paesaggistica: rimessione in pristino a tue spese; solo per lavori senza nuove superfici o volumi si può chiedere l\'accertamento di compatibilità (180 giorni) e si paga il maggiore tra danno e profitto. È anche reato, che si estingue se rimetti in pristino prima della condanna.';

// ---------- i lavori ----------

/** Le categorie funzionali dell'art. 23-ter, c. 1. */
export const USI = [
  ['residenziale', 'Abitazione (residenziale)'],
  ['turistico', 'Turistico-ricettivo (affittacamere, B&B, albergo)'],
  ['produttivo', 'Ufficio, studio, laboratorio (produttivo e direzionale)'],
  ['commerciale', 'Negozio (commerciale)'],
  ['rurale', 'Rurale (agricolo)'],
];

/** I lavori che lo strumento conosce, con le loro domande di dettaglio (in domande.js). */
export const INTERVENTI = [
  { id: 'finiture', breve: 'Pavimenti e finiture', etichetta: 'Pavimenti, piastrelle, intonaci, tinteggiatura', gruppo: 'Dentro casa' },
  { id: 'bagno', breve: 'Bagno o cucina', etichetta: 'Bagno o cucina: rifarli o crearne uno nuovo', gruppo: 'Dentro casa' },
  { id: 'tramezzi', breve: 'Pareti interne', etichetta: 'Spostare, abbattere o costruire pareti interne', gruppo: 'Dentro casa' },
  { id: 'impianti', breve: 'Impianti', etichetta: 'Impianti: elettrico, idraulico, gas, caldaia, ricarica auto', gruppo: 'Dentro casa' },
  { id: 'frazionamento', breve: 'Frazionamento', etichetta: 'Dividere un appartamento in due o unirne due', gruppo: 'Dentro casa' },
  { id: 'cambio_uso', breve: 'Cambio d\'uso', etichetta: 'Cambiare la destinazione d\'uso (da negozio a casa, da casa a ufficio…)', gruppo: 'Dentro casa' },
  { id: 'finestre', breve: 'Finestre', etichetta: 'Finestre, porte-finestre e infissi esterni', gruppo: 'Facciata e tetto' },
  { id: 'cappotto', breve: 'Cappotto', etichetta: 'Cappotto termico o isolamento delle pareti', gruppo: 'Facciata e tetto' },
  { id: 'tetto', breve: 'Tetto', etichetta: 'Rifare il tetto', gruppo: 'Facciata e tetto' },
  { id: 'fotovoltaico', breve: 'Pannelli solari', etichetta: 'Pannelli fotovoltaici o solari', gruppo: 'Facciata e tetto' },
  { id: 'condizionatore', breve: 'Condizionatore', etichetta: 'Condizionatore, climatizzatore o pompa di calore', gruppo: 'Facciata e tetto' },
  { id: 'veranda', breve: 'Balcone chiuso', etichetta: 'Chiudere il balcone: veranda o vetrate (VEPA)', gruppo: 'Balcone, terrazzo, giardino' },
  { id: 'pergola', breve: 'Pergola e tende', etichetta: 'Pergola, pergotenda, tenda da sole', gruppo: 'Balcone, terrazzo, giardino' },
  { id: 'tettoia', breve: 'Tettoia', etichetta: 'Tettoia, posto auto coperto, casetta fissa', gruppo: 'Balcone, terrazzo, giardino' },
  { id: 'piscina', breve: 'Piscina', etichetta: 'Piscina', gruppo: 'Balcone, terrazzo, giardino' },
  { id: 'recinzione', breve: 'Recinzione', etichetta: 'Recinzione, muro di cinta, cancello', gruppo: 'Balcone, terrazzo, giardino' },
  { id: 'barriere', breve: 'Barriere architettoniche', etichetta: 'Ascensore, servoscala, rampe (barriere architettoniche)', gruppo: 'Accessibilità' },
  { id: 'ampliamento', breve: 'Ampliamento', etichetta: 'Ampliare la casa o sopraelevare (più volume)', gruppo: 'Volumi' },
  { id: 'altro', breve: 'Altro', etichetta: 'Non lo trovo nell\'elenco', gruppo: 'Altro' },
];
const NOME_INTERVENTO = Object.fromEntries(INTERVENTI.map((i) => [i.id, i.etichetta]));
const BREVE = Object.fromEntries(INTERVENTI.map((i) => [i.id, i.breve]));

/** Le Regioni e Province autonome con potestà propria in materia (statuto speciale). */
export const REGIONI = [
  'Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio', 'Liguria', 'Lombardia', 'Marche', 'Molise',
  'Piemonte', 'Provincia autonoma di Bolzano', 'Provincia autonoma di Trento', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana', 'Umbria', 'Valle d\'Aosta', 'Veneto',
];
const SPECIALI = new Set(['Friuli-Venezia Giulia', 'Provincia autonoma di Bolzano', 'Provincia autonoma di Trento', 'Sardegna', 'Sicilia', 'Valle d\'Aosta']);

// Esito di un lavoro prima dei vincoli: { titolo | null, motivo, fonti, glossario, condizioni, manca, strutture, catasto, agibilita, rinnovabili, paesaggio }
const esito = (titolo, motivo, fonti = [], altro = {}) => ({ titolo, motivo, fonti, glossario: [], condizioni: [], manca: null, ...altro });
const serve = (id, motivo, altro = {}) => esito(null, motivo, [], { manca: id, ...altro });

/** Paesaggio di un aumento di volume: B.1 fino al 10% e 100 mc, altrimenti ordinaria. */
function paesaggioVolume(r) {
  const v = num(r.volume_esistente), a = num(r.volume_nuovo);
  if (v === null || a === null) return { esito: 'dato', voce: 'B.1', manca: v === null ? 'volume_esistente' : 'volume_nuovo', motivo: 'Fino al 10% del volume originario e comunque fino a 100 metri cubi basta la procedura semplificata (B.1); oltre serve quella ordinaria. Servono i metri cubi.' };
  if (a <= v * 0.1 && a <= 100) return { esito: 'semplificata', voce: 'B.1', motivo: `L'aumento di ${a} mc sta entro il 10% di ${v} mc e entro 100 mc (B.1). Un altro aumento sullo stesso edificio nei cinque anni dopo la fine dei lavori va in procedura ordinaria.` };
  return { esito: 'ordinaria', voce: null, motivo: `L'aumento di ${a} mc supera il 10% del volume (${Math.round(v * 0.1 * 100) / 100} mc) o i 100 mc: non rientra nella B.1.` };
}

/** «decreto» = vincolo con dichiarazione di notevole interesse (art. 136); «legge» = aree tutelate per legge (art. 142). */
const vincoloDecreto = (r) => r.vincolo_paesaggio === 'decreto';

const LAVORI = {
  finiture(r) {
    const dove = r.finiture_dove;
    const base = esito('libera', 'Rifare pavimenti, piastrelle, intonaci e tinteggiature è manutenzione ordinaria: rientra nell\'edilizia libera.', ['dpr380_3', 'dpr380_6', 'dm_glossario'], { glossario: [1, 2, 5] });
    if (!dove) return { ...base, paesaggio: { esito: 'dato', manca: 'finiture_dove', motivo: 'Dentro casa niente autorizzazione paesaggistica; per la facciata dipende da colori e materiali.' } };
    if (dove === 'interno') return { ...base, paesaggio: { esito: 'esente', voce: 'A.1', motivo: 'Opere interne che non cambiano l\'aspetto esteriore.' } };
    if (dove === 'esterno_uguale') return { ...base, condominio: 'facciata', paesaggio: { esito: 'esente', voce: 'A.2', motivo: 'Rifacimento di intonaci e tinteggiature con le stesse caratteristiche e nel rispetto dell\'eventuale piano del colore del Comune.' } };
    return { ...base, condominio: 'facciata', paesaggio: { esito: 'semplificata', voce: 'B.3', motivo: 'Intonaci, tinteggiature o rivestimenti esterni diversi da quelli di prima cambiano l\'aspetto esteriore.' } };
  },

  bagno(r) {
    const tipo = r.bagno_tipo;
    if (!tipo) return serve('bagno_tipo', 'Rifare un bagno o una cucina dove già sono è libero; crearne uno nuovo o spostarlo chiede la CILA (o la SCIA se tocchi le strutture).', { paesaggio: { esito: 'esente', voce: 'A.1', motivo: 'Opere interne.' } });
    if (tipo === 'rifare') return esito('libera', 'Sostituire sanitari, piastrelle, pavimenti e impianti del bagno o della cucina dove sono già è manutenzione ordinaria.', ['dpr380_3', 'dpr380_6', 'dm_glossario'], { glossario: [1, 5, 19], paesaggio: { esito: 'esente', voce: 'A.1', motivo: 'Opere interne.' } });
    const s = sn(r.strutture);
    const p = { esito: 'esente', voce: 'A.1', motivo: 'Opere interne che non cambiano l\'aspetto esteriore.' };
    if (s === null) return serve('strutture', 'Realizzare un bagno nuovo è manutenzione straordinaria: CILA se non tocchi le strutture portanti, SCIA se le tocchi.', { paesaggio: p, catasto: true });
    return s
      ? esito('scia', 'Realizzare servizi igienici nuovi è manutenzione straordinaria; toccando le strutture serve la SCIA.', ['dpr380_3', 'dpr380_22'], { strutture: true, catasto: true, paesaggio: p })
      : esito('cila', 'Realizzare o integrare servizi igienici è manutenzione straordinaria: senza toccare le strutture basta la CILA.', ['dpr380_3', 'dpr380_6bis'], { catasto: true, paesaggio: p });
  },

  tramezzi(r) {
    const s = sn(r.strutture);
    const p = { esito: 'esente', voce: 'A.1', motivo: 'Opere interne che non cambiano l\'aspetto esteriore.' };
    if (s === null) return serve('strutture', 'Spostare pareti interne è manutenzione straordinaria: CILA se i muri non sono portanti, SCIA se tocchi muri portanti o solai.', { paesaggio: p, catasto: true });
    return s
      ? esito('scia', 'Toccare muri portanti o solai è manutenzione straordinaria sulle parti strutturali: serve la SCIA.', ['dpr380_3', 'dpr380_22'], { strutture: true, catasto: true, paesaggio: p })
      : esito('cila', 'Spostare o costruire tramezzi non portanti è manutenzione straordinaria senza strutture: basta la CILA.', ['dpr380_3', 'dpr380_6bis'], { catasto: true, paesaggio: p });
  },

  impianti() {
    return esito('libera', 'Riparare, integrare, rinnovare o mettere a norma gli impianti elettrico, gas, idrico-sanitario e di climatizzazione, e installare un punto di ricarica, è manutenzione ordinaria. Le caldaie e gli altri generatori di calore sono in attività libera anche per il d.lgs. 190/2024.', ['dpr380_3', 'dpr380_6', 'dm_glossario', 'dlgs190_7'], {
      glossario: [17, 18, 19, 22, 25],
      condizioni: ['Se servono nuove canne fumarie o comignoli sul tetto, nelle zone vincolate è un intervento sulle coperture (B.4).'],
      paesaggio: { esito: 'esente', voce: 'A.1', motivo: 'Impianti interni. Per caldaie o unità esterne visibili dalla strada vedi le voci A.5 e B.7.' },
    });
  },

  frazionamento(r) {
    const s = sn(r.strutture);
    const p = { esito: 'esente', voce: 'A.1', motivo: 'Opere interne. Se apri un nuovo ingresso o una finestra sulla facciata, è un intervento sui prospetti (A.2, B.2 o B.3).' };
    const cond = ['Vale se il volume dell\'edificio non cambia e l\'uso resta quello di prima; se cambi anche l\'uso, scegli «Cambiare la destinazione d\'uso».', 'Dopo i lavori va aggiornato il catasto (una scheda per ogni nuova unità).'];
    if (s === null) return serve('strutture', 'Frazionare o unire unità con opere è manutenzione straordinaria: CILA senza toccare le strutture, SCIA se le tocchi.', { condizioni: cond, paesaggio: p, catasto: true, agibilita: 'forse' });
    return esito(s ? 'scia' : 'cila', `Frazionamento e accorpamento con opere sono manutenzione straordinaria anche se cambiano le superfici delle unità e il carico urbanistico${s ? '; toccando le strutture serve la SCIA' : ': senza strutture basta la CILA'}.`, ['dpr380_3', s ? 'dpr380_22' : 'dpr380_6bis'], { strutture: s, condizioni: cond, paesaggio: p, catasto: true, agibilita: 'forse' });
  },

  cambio_uso(r) {
    const da = r.uso_da, a = r.uso_a, opere = r.opere_uso;
    const pOpere = opere === 'pesanti' ? { esito: 'dato', motivo: 'Dipende dalle opere sulla facciata o sulle strutture: guarda il lavoro corrispondente.' } : { esito: 'esente', voce: 'A.1', motivo: 'Le opere interne sono escluse dall\'autorizzazione paesaggistica anche se cambiano l\'uso.' };
    if (!da || !a) return serve(!da ? 'uso_da' : 'uso_a', 'Il titolo dipende dalle due categorie d\'uso (prima e dopo) e dalle opere.', { paesaggio: pOpere });
    if (!opere) return serve('opere_uso', 'Senza opere, o con opere da CILA, basta la SCIA; con opere più pesanti serve il titolo di quelle opere.', { paesaggio: pOpere });
    const cond = ['Il piano regolatore può fissare condizioni specifiche, anche che il nuovo uso sia quello prevalente nell\'edificio.', 'Dopo il cambio va aggiornato il catasto.'];
    const titoloOpere = () => {
      if (opere === 'nessuna' || opere === 'leggere') return { titolo: 'scia', motivo: opere === 'nessuna' ? 'Il cambio d\'uso senza opere (o con soli lavori liberi) si fa con la SCIA.' : 'Il cambio d\'uso con opere da CILA si fa con la SCIA.' };
      if (r.centro_storico === true) return { titolo: 'pdc', motivo: 'Con opere di ristrutturazione, nelle zone A il cambio d\'uso richiede il permesso di costruire (o la SCIA alternativa).', fonti: ['dpr380_10', 'dpr380_23'] };
      return { titolo: 'scia', motivo: 'Con opere su strutture o prospetti serve il titolo di quelle opere: di solito la SCIA; il permesso di costruire se aumenta il volume.', fonti: ['dpr380_22'] };
    };
    const base = ['dpr380_23ter', 'dl69_2024'];
    if (da === a) {
      const t = titoloOpere();
      return esito(t.titolo, `Nella stessa categoria (${USI.find(([k]) => k === da)?.[1]}) il cambio d'uso della singola unità è sempre consentito. ${t.motivo}`, [...base, ...(t.fonti || [])], { condizioni: cond, paesaggio: pOpere, catasto: true, agibilita: opere === 'nessuna' ? null : 'forse' });
    }
    if (da === 'rurale' || a === 'rurale') return esito(null, 'I cambi da o verso l\'uso rurale non sono tra quelli «sempre ammessi»: decidono la legge regionale e il piano regolatore, che stabiliscono se serve il permesso di costruire o la SCIA.', [...base, 'dpr380_10'], { regionale: true, condizioni: cond, paesaggio: pOpere, catasto: true });
    const z = sn(r.zona_abc);
    if (z === null) return serve('zona_abc', 'Tra abitazione, turistico, ufficio e negozio il cambio è sempre ammesso per una singola unità nelle zone A, B e C del piano regolatore; altrove decidono legge regionale e piano.', { paesaggio: pOpere, catasto: true });
    if (z === false) return esito(null, 'Fuori dalle zone A, B e C il cambio tra categorie diverse non è «sempre ammesso»: decidono la legge regionale e il piano regolatore (permesso di costruire o SCIA).', [...base, 'dpr380_10'], { regionale: true, condizioni: cond, paesaggio: pOpere, catasto: true });
    if (r.piano_terra === true) return esito(null, 'Per le unità al primo piano fuori terra o seminterrate il cambio d\'uso tra categorie lo regola la legge regionale, che dice in quali zone il Comune può ammetterlo.', base, { regionale: true, condizioni: cond, paesaggio: pOpere, catasto: true });
    if (r.piano_terra === undefined || r.piano_terra === 'non_so') return serve('piano_terra', 'Al piano terra e nei seminterrati la regola è della legge regionale; ai piani superiori il cambio è sempre ammesso nelle zone A, B e C.', { paesaggio: pOpere, catasto: true });
    const t = titoloOpere();
    return esito(t.titolo, `Il cambio tra ${USI.find(([k]) => k === da)?.[1].toLowerCase()} e ${USI.find(([k]) => k === a)?.[1].toLowerCase()} di una singola unità nelle zone A, B o C è sempre ammesso. ${t.motivo}`, [...base, ...(t.fonti || [])], {
      condizioni: [...cond, 'Non devi trovare nuove aree per servizi né nuovi parcheggi; la Regione può chiedere gli oneri di urbanizzazione secondaria.'],
      paesaggio: pOpere, catasto: true, agibilita: 'forse',
    });
  },

  finestre(r) {
    const tipo = r.finestre_tipo;
    if (!tipo) return serve('finestre_tipo', 'Sostituire gli infissi è libero; aprire, allargare o spostare finestre e porte esterne cambia il prospetto e chiede la SCIA.');
    if (tipo !== 'aperture') {
      const uguale = tipo === 'uguali';
      return esito('libera', 'Riparare o sostituire serramenti e infissi esterni è manutenzione ordinaria.', ['dpr380_3', 'dpr380_6', 'dm_glossario'], {
        glossario: [6], condominio: 'decoro',
        paesaggio: uguale ? { esito: 'esente', voce: 'A.2', motivo: 'Sostituzione di infissi con le stesse caratteristiche, materiali e finiture.' } : { esito: 'semplificata', voce: 'B.3', motivo: 'Infissi di forma, colore o materiale diversi cambiano l\'aspetto esteriore della facciata.' },
      });
    }
    const p = r.vincolo_paesaggio === 'legge' ? { esito: 'esente', voce: 'A.2', motivo: 'Nuove aperture con le stesse caratteristiche architettoniche: escluse dall\'autorizzazione se l\'edificio non è tra i beni con vincolo per decreto (art. 136, lettere a, b e c).' }
      : vincoloDecreto(r) ? { esito: 'semplificata', voce: 'B.2', motivo: 'Aperture esterne o finestre a tetto su beni vincolati con decreto (art. 136), nel rispetto delle caratteristiche esistenti.' }
      : { esito: 'dato', manca: 'vincolo_paesaggio', motivo: 'Esclusa (A.2) se il vincolo è per legge; semplificata (B.2) se è un vincolo con decreto.' };
    if (r.vincolo_culturale === true || r.vincolo_paesaggio === 'decreto' || r.vincolo_paesaggio === 'legge') {
      return esito('scia', 'Aprire o modificare finestre e porte esterne cambia i prospetti: è manutenzione straordinaria (o ristrutturazione) con SCIA.', ['dpr380_3', 'dpr380_22', 'dpr380_10'], {
        dubbio: 'Sugli immobili tutelati dal codice dei beni culturali e del paesaggio la modifica dei prospetti non è manutenzione straordinaria: è ristrutturazione, e cambiare i prospetti di un immobile tutelato richiede il permesso di costruire (o la SCIA alternativa). Il tecnico deve verificare se il tuo edificio è «sottoposto a tutela».',
        titoloDubbio: 'pdc', condominio: 'decoro', paesaggio: p,
      });
    }
    return esito('scia', 'Aprire, allargare o spostare finestre e porte esterne cambia i prospetti: è manutenzione straordinaria (o ristrutturazione) e serve la SCIA.', ['dpr380_3', 'dpr380_22'], { condominio: 'decoro', paesaggio: p, catasto: true });
  },

  cappotto(r) {
    const tipo = r.cappotto_tipo;
    if (!tipo) return serve('cappotto_tipo', 'Il cappotto è manutenzione straordinaria: di solito CILA; se cambia l\'aspetto della facciata il tecnico può dover usare la SCIA.');
    if (tipo === 'interno') return esito('cila', 'L\'isolamento dall\'interno è manutenzione straordinaria senza strutture: CILA.', ['dpr380_3', 'dpr380_6bis'], { paesaggio: { esito: 'esente', voce: 'A.1', motivo: 'Opere interne.' } });
    if (tipo === 'uguale') return esito('cila', 'Il cappotto esterno è manutenzione straordinaria che non tocca le strutture: di solito basta la CILA.', ['dpr380_3', 'dpr380_6bis'], {
      tono: 'forse', condominio: 'parti_comuni',
      condizioni: ['Se il cappotto cambia l\'aspetto della facciata (cornici, sporgenze, colori, materiali), il tecnico può ritenerlo una modifica dei prospetti: allora serve la SCIA.'],
      paesaggio: { esito: 'esente', voce: 'A.2', motivo: 'Coibentazione per l\'efficienza energetica che non crea elementi sporgenti dalla sagoma, con le stesse caratteristiche e finiture.' },
    });
    return esito('scia', 'Un cappotto che cambia l\'aspetto della facciata modifica i prospetti: manutenzione straordinaria con SCIA.', ['dpr380_3', 'dpr380_22'], {
      condominio: 'parti_comuni',
      paesaggio: { esito: 'semplificata', voce: 'B.5', motivo: 'Interventi per il risparmio energetico che cambiano materiali di finitura o caratteristiche dell\'edificio.' },
    });
  },

  tetto(r) {
    const tipo = r.tetto_tipo;
    if (!tipo) return serve('tetto_tipo', 'Rifare il manto con gli stessi materiali (anche con l\'isolamento) è libero; toccare travi e solaio chiede la SCIA; alzare il tetto e aumentare il volume chiede il permesso di costruire.');
    if (tipo === 'uguale') return esito('libera', 'Riparare o sostituire il manto di copertura con le stesse caratteristiche e materiali, anche aggiungendo strati isolanti, è manutenzione ordinaria.', ['dpr380_3', 'dpr380_6', 'dm_glossario'], { glossario: [11], condominio: 'parti_comuni', paesaggio: { esito: 'esente', voce: 'A.2', motivo: 'Rifacimento del manto di copertura con le stesse caratteristiche, anche con coibentazione senza elementi sporgenti.' } });
    if (tipo === 'materiali') return esito('cila', 'Cambiare i materiali del manto senza toccare le strutture non è più manutenzione ordinaria: è manutenzione straordinaria con CILA.', ['dpr380_3', 'dpr380_6bis'], { condominio: 'parti_comuni', paesaggio: { esito: 'semplificata', voce: 'B.4', motivo: 'Rifacimento del manto con materiali diversi.' } });
    if (tipo === 'struttura') return esito('scia', 'Rifare travi, orditura o solaio del tetto è manutenzione straordinaria sulle parti strutturali: SCIA, più la denuncia dei lavori strutturali nelle zone sismiche.', ['dpr380_3', 'dpr380_22'], { strutture: true, condominio: 'parti_comuni', paesaggio: { esito: 'esente', voce: 'A.3', motivo: 'Consolidamento statico senza cambiare forma, materiali di finitura, volume e altezza.' } });
    return esito('pdc', 'Alzare il tetto o creare nuovo volume è un ampliamento fuori dalla sagoma: nuova costruzione, con permesso di costruire. La legge regionale sul recupero dei sottotetti può prevedere regole proprie.', ['dpr380_3', 'dpr380_10', 'dl69_2024'], { strutture: true, catasto: true, agibilita: 'si', condominio: 'parti_comuni', paesaggio: paesaggioVolume(r) });
  },

  fotovoltaico(r) {
    const posa = r.pannelli_posa;
    if (!posa) return serve('pannelli_posa', 'Integrati nel tetto con la stessa inclinazione sono liberi ovunque; sopraelevati o a terra sono liberi fuori dai centri storici (zona A), altrimenti serve la PAS.');
    const zA = r.centro_storico === true;
    let titolo = 'libera', motivo, fonti = ['dlgs190_7'];
    if (posa === 'integrati') motivo = 'I pannelli integrati nel tetto, con la stessa inclinazione e orientamento della falda e senza superare la copertura, sono in attività libera anche nei centri storici.';
    else if (r.centro_storico === undefined || r.centro_storico === 'non_so') return serve('centro_storico', 'Pannelli sopraelevati o a terra sono liberi fuori dalla zona A del piano regolatore; nella zona A serve la PAS.', { rinnovabili: true });
    else if (zA) { titolo = 'pas'; motivo = 'Nella zona A i pannelli non integrati nel tetto non sono in attività libera: serve la procedura abilitativa semplificata (PAS).'; fonti = ['dlgs190_7', 'dlgs190_8']; }
    else motivo = posa === 'terra' ? 'Fuori dalla zona A i pannelli a terra vicino alla casa che servono (fino a 1 MW) sono in attività libera.' : 'Fuori dalla zona A i pannelli sugli edifici o sulle loro pertinenze sono in attività libera.';
    const visibile = sn(r.visibile);
    const p = posa === 'terra' ? { esito: 'semplificata', voce: 'B.18', motivo: 'Pannelli a terra in un\'area vincolata: sistemazioni delle aree di pertinenza; da confermare con l\'ufficio paesaggio.', tono: 'forse' }
      : vincoloDecreto(r) ? { esito: 'semplificata', voce: 'B.8', motivo: 'Pannelli su edifici vincolati con decreto o visibili dagli spazi pubblici.' }
      : posa === 'integrati' || visibile === false ? { esito: 'esente', voce: 'A.6', motivo: 'Pannelli integrati nella copertura, o su un tetto piano senza essere visibili dagli spazi pubblici.' }
      : visibile === true ? { esito: 'semplificata', voce: 'B.8', motivo: 'Pannelli su copertura piana visibili dagli spazi pubblici.' }
      : { esito: 'dato', manca: 'visibile', voce: 'A.6', motivo: 'Esclusi se non si vedono dagli spazi pubblici (A.6), altrimenti semplificata (B.8).' };
    return esito(titolo, motivo, fonti, { rinnovabili: true, condominio: 'rinnovabili', paesaggio: p, glossario: [42] });
  },

  condizionatore(r) {
    const visibile = sn(r.visibile);
    const p = vincoloDecreto(r) ? { esito: 'semplificata', voce: 'B.7', motivo: 'Impianti esterni su beni vincolati con decreto (art. 136, lettere a, b e c).' }
      : visibile === false ? { esito: 'esente', voce: 'A.5', motivo: 'Unità esterna su un prospetto secondario, in spazi interni o comunque non visibile dallo spazio pubblico.' }
      : visibile === true ? { esito: 'semplificata', voce: 'B.7', motivo: 'Unità esterna sulla facciata verso la strada o comunque visibile dallo spazio pubblico.' }
      : { esito: 'dato', manca: 'visibile', motivo: 'Esclusa se l\'unità esterna non si vede dallo spazio pubblico (A.5), altrimenti semplificata (B.7).' };
    return esito('libera', 'Le pompe di calore per la climatizzazione e l\'acqua calda, compresi i condizionatori, sono in attività libera per il d.lgs. 190/2024 (l\'art. 6 del testo unico non le elenca più).', ['dlgs190_7', 'dm_glossario'], { rinnovabili: true, glossario: [22, 26], condominio: 'decoro', paesaggio: p });
  },

  veranda(r) {
    const tipo = r.veranda_tipo;
    if (!tipo) return serve('veranda_tipo', 'Le vetrate panoramiche amovibili (VEPA) sono libere; una veranda fissa che chiude il balcone crea volume e chiede il permesso di costruire.');
    if (tipo === 'vepa') return esito('libera', 'Le vetrate panoramiche amovibili e totalmente trasparenti (VEPA) su balconi aggettanti, logge rientranti e porticati sono attività libera.', ['dpr380_6', 'dl69_2024'], {
      condominio: 'decoro',
      condizioni: [
        'Devono essere amovibili e totalmente trasparenti e servire a proteggere da pioggia e vento, migliorare acustica ed energia.',
        'Non devono creare uno spazio stabilmente chiuso che cambia volumi o superfici o l\'uso (da superficie accessoria a utile).',
        'Devono lasciare una microaerazione costante e ridurre al minimo l\'impatto visivo, senza cambiare le linee architettoniche.',
        'Non nei porticati di uso pubblico o sulle facciate verso aree pubbliche.',
      ],
      paesaggio: { esito: 'semplificata', voce: 'B.3', motivo: 'L\'Allegato A non nomina le VEPA; la chiusura di balconi e terrazze è nella B.3. Da confermare con l\'ufficio paesaggio.', tono: 'forse' },
    });
    return esito('pdc', 'Una veranda con infissi fissi chiude il balcone e crea volume o superficie: è un ampliamento, cioè nuova costruzione con permesso di costruire.', ['dpr380_3', 'dpr380_10'], {
      catasto: true, agibilita: 'si', condominio: 'decoro',
      paesaggio: { esito: 'semplificata', voce: 'B.3', motivo: 'Chiusura di balconi o terrazze. Se il volume aggiunto supera il 10% dell\'edificio o 100 mc serve la procedura ordinaria.' },
    });
  },

  pergola(r) {
    const tipo = r.pergola_tipo;
    if (!tipo) return serve('pergola_tipo', 'Tende, pergotende e pergole bioclimatiche sono libere se non chiudono uno spazio; una copertura fissa è una tettoia.');
    if (tipo === 'fissa') return LAVORI.tettoia(r, 'La copertura fissa, anche se aperta sui lati, non è una tenda: si tratta come una tettoia. ');
    if (tipo === 'tenda') return esito('libera', 'Tende da sole, tende a pergola, pergotende e pergole bioclimatiche con telo retrattile o lamelle mobili, addossate alla casa, sono attività libera (lettera b-ter, dal «Salva casa»).', ['dpr380_6', 'dl69_2024', 'dm_glossario'], {
      glossario: [50], condominio: 'decoro',
      condizioni: ['Non devono creare uno spazio stabilmente chiuso (niente pareti fisse tutt\'intorno).', 'Devono ridurre al minimo l\'impatto visivo e armonizzarsi con le linee architettoniche della casa.'],
      paesaggio: { esito: 'esente', voce: 'A.22', motivo: 'Tende parasole su terrazze, prospetti o spazi privati. Una pergola con struttura fissa può essere ricondotta dall\'ufficio alla B.17.', tono: 'forse' },
    });
    return esito('libera', 'Un pergolato di limitate dimensioni e non stabilmente infisso al suolo è un elemento di arredo delle aree pertinenziali: attività libera.', ['dpr380_6', 'dm_glossario'], {
      glossario: [46],
      paesaggio: { esito: 'semplificata', voce: 'B.17', motivo: 'L\'Allegato A non nomina i pergolati in giardino (solo quelli agricoli, A.19); un manufatto aperto e permanente fino a 30 mq è nella B.17. Da confermare con l\'ufficio paesaggio.', tono: 'forse' },
    });
  },

  tettoia(r, premessa = '') {
    const nc = r.pertinenza_nc;
    const mq = num(r.superficie_mq);
    const p = mq === null ? { esito: 'dato', manca: 'superficie_mq', voce: 'B.17', motivo: 'Tettoie e manufatti aperti fino a 30 mq: semplificata (B.17); più grandi: ordinaria.' }
      : mq <= 30 ? { esito: 'semplificata', voce: 'B.17', motivo: `Tettoia aperta di ${mq} mq: entro i 30 mq della B.17.` }
      : { esito: 'ordinaria', voce: null, motivo: `Con ${mq} mq supera i 30 mq della B.17.` };
    const fonti = ['dlgs222_tabA', 'dpr380_3'];
    if (nc === 'no') return esito('cila', `${premessa}Una tettoia o un altro manufatto pertinenziale che il piano regolatore non qualifica come nuova costruzione, sotto il 20% del volume della casa, è una «pertinenza minore»: CILA.`, [...fonti, 'dpr380_6bis'], { paesaggio: p, condominio: 'decoro' });
    if (nc === 'si') return esito('pdc', `${premessa}Se il piano regolatore la qualifica come nuova costruzione, o se supera il 20% del volume della casa, è nuova costruzione: permesso di costruire.`, [...fonti, 'dpr380_10'], { paesaggio: p, catasto: true, condominio: 'decoro' });
    return serve('pertinenza_nc', `${premessa}Il titolo dipende dal piano regolatore: CILA se la tratta come pertinenza minore (e sta sotto il 20% del volume della casa), permesso di costruire se la tratta come nuova costruzione. Lo dicono le norme tecniche del piano: chiedile al tecnico o all'ufficio tecnico.`, { paesaggio: p, regionale: true });
  },

  piscina(r) {
    const tipo = r.piscina_tipo;
    if (!tipo) return serve('piscina_tipo', 'Una piscina smontabile tolta entro 180 giorni è libera con comunicazione; una piscina fissa è una pertinenza.');
    if (tipo === 'smontabile') return esito('libera_cal', 'Una piscina smontabile montata per la stagione e tolta al massimo entro 180 giorni (montaggio e smontaggio compresi) è un\'opera temporanea: libera con comunicazione di avvio lavori al Comune.', ['dpr380_6'], {
      tono: 'forse',
      condizioni: ['Se resta montata tutto l\'anno non è più temporanea: allora si tratta come una piscina fissa.'],
      paesaggio: { esito: 'dato', motivo: 'Gli Allegati A e B del d.P.R. 31/2017 non la nominano: chiedi all\'ufficio paesaggio del Comune se serve l\'autorizzazione.' },
    });
    const nc = r.pertinenza_nc;
    const p = { esito: 'ordinaria', voce: null, motivo: 'Una piscina fissa non è nelle voci di esonero; l\'ufficio può ricondurla alle sistemazioni delle aree di pertinenza della procedura semplificata (B.18).', tono: 'forse' };
    const fonti = ['dlgs222_tabA', 'dpr380_3'];
    if (nc === 'no') return esito('cila', 'Una piscina pertinenziale che il piano regolatore non qualifica come nuova costruzione è una «pertinenza minore»: CILA.', [...fonti, 'dpr380_6bis'], { tono: 'forse', paesaggio: p, strutture: true });
    if (nc === 'si') return esito('pdc', 'Se il piano regolatore qualifica la piscina come nuova costruzione, serve il permesso di costruire.', [...fonti, 'dpr380_10'], { paesaggio: p, strutture: true });
    return serve('pertinenza_nc', 'Il titolo dipende dal piano regolatore: CILA se la piscina è una pertinenza minore, permesso di costruire se il piano la tratta come nuova costruzione. Lo dicono le norme tecniche del piano.', { paesaggio: p, regionale: true });
  },

  recinzione(r) {
    const tipo = r.recinzione_tipo;
    if (!tipo) return serve('recinzione_tipo', 'Una rete o una staccionata senza muro è un elemento di arredo libero; un muro di cinta, non essendo nell\'elenco delle opere libere, segue la CILA.');
    const decreto = vincoloDecreto(r);
    if (tipo === 'rifare') return esito('libera', 'Rifare uguale una recinzione o un cancello esistente è manutenzione: attività libera.', ['dpr380_3', 'dpr380_6'], {
      tono: 'forse', condizioni: ['Il glossario non nomina le recinzioni: se cambi altezza, materiali o posizione non è più manutenzione.'],
      paesaggio: decreto ? { esito: 'semplificata', voce: 'B.21', motivo: 'Manutenzione di recinzioni su beni vincolati con decreto.' } : { esito: 'esente', voce: 'A.13', motivo: 'Manutenzione o sostituzione di cancelli e recinzioni con le stesse caratteristiche, materiali e finiture.' },
    });
    if (tipo === 'leggera') return esito('libera', 'Una recinzione leggera senza muro (rete, staccionata, divisorio non in muratura) è un elemento di arredo delle aree pertinenziali: attività libera.', ['dpr380_6', 'dm_glossario'], {
      glossario: [51], paesaggio: { esito: 'semplificata', voce: 'B.21', motivo: 'Realizzazione di nuove recinzioni.' },
    });
    return esito('cila', 'Un muro di cinta o una cancellata su muretto non è tra le opere libere né tra quelle con SCIA o permesso: vale la regola generale della CILA.', ['dpr380_6bis', 'dpr380_3'], {
      tono: 'forse', strutture: null,
      condizioni: ['Un muro alto o di contenimento del terreno può essere considerato una costruzione: il tecnico lo valuta con il regolamento edilizio e il piano del Comune.', 'Per altezze e distanze dai vicini vedi anche lo strumento sui rapporti tra vicini.'],
      paesaggio: { esito: 'semplificata', voce: 'B.21', motivo: 'Realizzazione di muri di cinta, cancelli e recinzioni.' },
    });
  },

  barriere(r) {
    const tipo = r.barriere_tipo;
    if (!tipo) return serve('barriere_tipo', 'Servoscala, rampe e ascensori interni che non toccano le strutture sono liberi; ascensori esterni o che toccano le strutture no.', { condominio: 'barriere' });
    if (tipo === 'interne') return esito('libera', 'Eliminare le barriere architettoniche senza ascensori esterni né manufatti che cambiano la sagoma è attività libera: servoscala, rampe, ascensori e montacarichi che non toccano la struttura portante, bagni accessibili.', ['dpr380_6', 'dm_glossario'], {
      glossario: [28, 29, 30, 31, 32], condominio: 'barriere',
      paesaggio: { esito: 'esente', voce: 'A.4', motivo: 'Rampe esterne fino a 60 cm di dislivello, servoscala esterni, e tutto ciò che è dentro casa (A.1).' },
    });
    const s = tipo === 'esterno' ? sn(r.strutture) : true;
    const visibile = sn(r.visibile);
    const p = tipo !== 'esterno' ? { esito: 'esente', voce: 'A.1', motivo: 'Opere interne.' }
      : visibile === false ? { esito: 'esente', voce: 'A.4', motivo: 'Ascensore esterno in spazi pertinenziali interni non visibili dallo spazio pubblico.' }
      : visibile === true ? { esito: 'semplificata', voce: 'B.6', motivo: 'Ascensore esterno o manufatto che cambia la sagoma, visibile dallo spazio pubblico (o rampe oltre 60 cm).' }
      : { esito: 'dato', manca: 'visibile', motivo: 'Escluso se non si vede dallo spazio pubblico (A.4), altrimenti semplificata (B.6).' };
    if (s === null) return serve('strutture', 'Un ascensore esterno non è libero: CILA se non tocca le strutture dell\'edificio, SCIA se le tocca (fondazioni, aperture nei muri portanti).', { paesaggio: p, condominio: 'barriere' });
    return esito(s ? 'scia' : 'cila', tipo === 'esterno' ? `Un ascensore esterno o un manufatto che cambia la sagoma esce dall'edilizia libera: ${s ? 'toccando le strutture è manutenzione straordinaria con SCIA' : 'senza toccare le strutture basta la CILA'}.` : 'Un ascensore interno che taglia solai o muri portanti è manutenzione straordinaria sulle strutture: SCIA.', ['dpr380_6', s ? 'dpr380_22' : 'dpr380_6bis'], { strutture: s, condominio: 'barriere', paesaggio: p });
  },

  ampliamento(r) {
    return esito('pdc', 'Ampliare fuori dalla sagoma o sopraelevare è nuova costruzione: serve il permesso di costruire. Se l\'area è regolata da un piano attuativo con precise disposizioni plano-volumetriche, il tecnico può usare la SCIA alternativa.', ['dpr380_3', 'dpr380_10', 'dpr380_23'], {
      strutture: true, catasto: true, agibilita: 'si', alternativa: 'scia_alt', paesaggio: paesaggioVolume(r),
    });
  },

  altro() {
    return esito(null, 'Le regole generali: è libero quello che è nell\'art. 6 e nel glossario (manutenzione ordinaria, barriere senza ascensori esterni, VEPA, tende, arredi del giardino, opere temporanee); serve la SCIA per strutture e prospetti; il permesso di costruire per nuovi volumi e ristrutturazioni pesanti; tutto il resto si fa con la CILA.', ['dpr380_6', 'dpr380_6bis', 'dpr380_22', 'dpr380_10', 'dm_glossario'], { manca: 'intervento', glossarioTutto: true });
  },
};

// ---------- condominio ----------

const CONDOMINIO = {
  facciata: 'La facciata è una parte comune: il rifacimento lo decide l\'assemblea; se tocchi solo la tua parte, non devi cambiarne il decoro.',
  decoro: 'In condominio non puoi fare opere che danneggiano le parti comuni o il decoro architettonico dell\'edificio, e devi avvisare prima l\'amministratore. Controlla anche il regolamento di condominio, che può avere regole su infissi, tende e unità esterne.',
  parti_comuni: 'Su facciata e tetto comuni i lavori per il risparmio energetico li decide l\'assemblea con la maggioranza dell\'art. 1136, secondo comma, c.c.; l\'amministratore deve convocarla entro 30 giorni dalla richiesta anche di un solo condòmino.',
  rinnovabili: 'Puoi mettere pannelli per la tua unità sul lastrico o su altre superfici comuni idonee: se servono modifiche delle parti comuni, comunichi all\'amministratore contenuto e modalità, e l\'assemblea può prescrivere modalità alternative e cautele.',
  barriere: 'Le opere contro le barriere architettoniche le approva l\'assemblea con le maggioranze dell\'art. 1120, secondo comma, c.c.; se rifiuta o non decide entro tre mesi dalla richiesta scritta, puoi installare a tue spese servoscala e strutture mobili e facilmente rimovibili.',
  base: 'Anche per i lavori dentro casa devi avvisare prima l\'amministratore, e non puoi danneggiare le parti comuni né la stabilità e il decoro dell\'edificio.',
};
const FONTI_CONDOMINIO = { decoro: ['cc_1122'], facciata: ['cc_1122', 'cc_1120'], parti_comuni: ['cc_1120'], rinnovabili: ['cc_1122bis'], barriere: ['l13_2', 'cc_1120'], base: ['cc_1122'] };

// ---------- il calcolo ----------

const TONO = { libera: 'si', libera_cal: 'si', cila: 'si', scia: 'forse', pas: 'forse', scia_alt: 'forse', pdc: 'no' };

/**
 * Il titolo che serve per un lavoro.
 * @param {object} r risposte: intervento (id da INTERVENTI), domande di dettaglio (bagno_tipo, strutture, finestre_tipo…),
 *   centro_storico (true/false/'non_so'), vincolo_paesaggio ('no'|'decreto'|'legge'|'non_so'), vincolo_culturale (true/false/'non_so'),
 *   condominio (true/false), regione, stato_lavori ('da_fare'|'in_corso'|'finiti'), data_presentazione, data_domanda_paesaggio,
 *   data_fine_lavori, data_richiesta_atti, oggi.
 */
export function valutaPermesso(r = {}) {
  const oggi = r.oggi ? data(r.oggi) : oggiDi();
  const voci = [];
  const passi = [];
  const avvertenze = [];
  const scadenze = [];
  const idFonti = new Set();
  const usa = (...ids) => ids.flat().forEach((i) => i && idFonti.add(i));
  const vuoto = {
    intervento: null, titolo: null, paesaggio: null, culturale: null, voci, passi, avvertenze, scadenze, documenti: [], fonti: [], verificato: VERIFICATO,
  };

  if (!r.intervento || !LAVORI[r.intervento]) {
    return { ...vuoto, verdetto: { tono: 'neutro', titolo: 'Scegli il lavoro che vuoi fare', testo: 'Ti dico quale titolo serve (libero, CILA, SCIA, permesso di costruire), con i vincoli, i tempi del Comune e le sanzioni, e ti preparo la richiesta degli atti per lo stato legittimo della casa.' } };
  }

  const L = LAVORI[r.intervento](r);
  usa(L.fonti);
  const nome = NOME_INTERVENTO[r.intervento];
  let titolo = L.titolo;
  let tono = L.tono || (titolo ? TONO[titolo] : 'dato');

  // regola del lavoro
  if (L.manca && r.intervento !== 'altro') voci.push({ esito: 'dato', titolo: 'Serve un dato per scegliere il titolo', spiegazione: L.motivo, dato: L.manca });
  else voci.push({ esito: titolo ? 'si' : 'forse', titolo: titolo ? `Titolo per questo lavoro: ${TITOLI[titolo].nome}` : 'Il titolo lo decidono la legge regionale e il piano', spiegazione: L.motivo, norma: fonte(L.fonti[0]) });
  for (const c of L.condizioni || []) voci.push({ esito: 'forse', titolo: 'Condizione da rispettare', spiegazione: c });
  if (L.dubbio) { voci.push({ esito: 'forse', titolo: 'Da verificare con il tecnico', spiegazione: L.dubbio }); tono = 'forse'; }
  if (L.alternativa) voci.push({ esito: 'forse', titolo: `In alcuni casi: ${TITOLI[L.alternativa].nome}`, spiegazione: TITOLI[L.alternativa].chi });

  // centro storico (zona A)
  const cs = r.centro_storico;
  if (cs === true && (titolo === 'scia')) {
    voci.push({ esito: 'forse', titolo: 'Centro storico (zona A): attenzione ai 30 giorni', spiegazione: 'Nelle zone A i lavori con SCIA non possono iniziare prima di 30 giorni dalla presentazione, e il Comune può escludere la SCIA per demolizioni e ricostruzioni o varianti che cambiano la sagoma. La norma è scritta per questi interventi: chiedi al tecnico se vale anche per il tuo.', norma: fonte('dpr380_23bis') });
    usa('dpr380_23bis');
  } else if (cs === true) {
    voci.push({ esito: 'si', titolo: 'Centro storico (zona A)', spiegazione: 'Nella zona A demolizioni e ricostruzioni sono ristrutturazione solo se restano uguali sagoma, prospetti, sedime e volume; il piano regolatore può avere prescrizioni in più (colori, materiali).', norma: fonte('dpr380_3') });
  } else if (cs === 'non_so' || cs === undefined) {
    if (['finestre', 'cappotto', 'tetto', 'fotovoltaico', 'cambio_uso', 'ampliamento', 'veranda'].includes(r.intervento)) voci.push({ esito: 'dato', titolo: 'La casa è nel centro storico (zona A)?', spiegazione: 'Lo dice il piano regolatore del Comune (zona omogenea A): nella zona A alcune regole cambiano.', dato: 'centro_storico' });
  }

  // beni culturali
  let culturale = null;
  const vc = r.vincolo_culturale;
  if (vc === true) {
    culturale = { nome: 'Autorizzazione del soprintendente', tempi: 'Entro 120 giorni dalla richiesta, sospesi se chiede chiarimenti (fino a 30 giorni per accertamenti tecnici). Poi puoi diffidare e ricorrere al giudice amministrativo.', chi: 'Domanda alla Soprintendenza con il progetto o, se basta, una descrizione tecnica. Serve prima del titolo edilizio, per qualunque lavoro, anche interno o libero.', giorni: 120 };
    voci.push({ esito: 'forse', titolo: 'Bene culturale: serve l\'autorizzazione del soprintendente', spiegazione: culturale.chi + (r.intervento === 'cambio_uso' ? ' Il cambio d\'uso va anche comunicato al soprintendente.' : ''), norma: fonte('dlgs42_21') });
    usa('dlgs42_21');
    if (L.rinnovabili) {
      titolo = 'pas'; tono = 'forse';
      voci.push({ esito: 'forse', titolo: 'Rinnovabili su un bene culturale: PAS', spiegazione: 'Sui beni culturali l\'attività libera del d.lgs. 190/2024 non si applica: serve la PAS, oltre all\'autorizzazione del soprintendente.', norma: fonte('dlgs190_7') });
      usa('dlgs190_8');
    }
    if (titolo === 'libera' && tono === 'si') tono = 'forse';
  } else if (vc === 'non_so' || vc === undefined) {
    voci.push({ esito: 'dato', titolo: 'L\'edificio è un bene culturale tutelato?', spiegazione: 'Se c\'è un vincolo della Soprintendenza sull\'edificio (dichiarazione di interesse culturale), qualunque lavoro richiede la sua autorizzazione. Lo trovi nell\'atto di provenienza o chiedendo alla Soprintendenza.', dato: 'vincolo_culturale' });
  }

  // paesaggio
  let paesaggio = null;
  const vp = r.vincolo_paesaggio;
  if (vp === 'decreto' || vp === 'legge') {
    const P = L.paesaggio || { esito: 'dato', motivo: 'Chiedi all\'ufficio paesaggio del Comune.' };
    let regime = P.esito;
    // rinnovabili (pannelli, pompe di calore) nelle aree vincolate: art. 7, commi 2, 4, 5 e 6 del d.lgs. 190/2024
    if (L.rinnovabili && vc !== true) {
      if (vp === 'decreto') {
        voci.push({ esito: 'forse', titolo: 'Rinnovabili in un\'area vincolata con decreto', spiegazione: 'Se il vincolo riguarda ville, giardini e parchi o complessi di valore storico e centri storici (art. 136, c. 1, lettere b e c), basta l\'autorizzazione paesaggistica in 30 giorni con silenzio-assenso, e per la lettera c) nemmeno quella se l\'impianto non si vede dagli spazi esterni e dai punti panoramici, o se per i pannelli le coperture sono in materiali della tradizione locale. Per gli altri vincoli con decreto si applica la PAS.', norma: fonte('dlgs190_7') });
        regime = 'rinnovabili_30'; tono = 'forse';
      } else {
        voci.push({ esito: 'forse', titolo: 'Rinnovabili in un\'area tutelata per legge: PAS', spiegazione: 'Nelle aree tutelate dal codice del paesaggio l\'attività libera diventa procedura abilitativa semplificata (PAS) al Comune, che acquisisce l\'eventuale autorizzazione paesaggistica.', norma: fonte('dlgs190_7') });
        titolo = 'pas'; tono = 'forse'; usa('dlgs190_8');
      }
    }
    paesaggio = { regime, voce: P.voce || null, motivo: P.motivo, ...(PAESAGGIO[regime] || {}) };
    if (regime === 'dato') voci.push({ esito: 'dato', titolo: 'Autorizzazione paesaggistica: serve un dato', spiegazione: P.motivo, dato: P.manca || null });
    else voci.push({ esito: regime === 'esente' ? 'si' : 'forse', titolo: `Paesaggio: ${PAESAGGIO[regime].nome}${P.voce ? ` (voce ${P.voce})` : ''}`, spiegazione: P.motivo, norma: fonte(PAESAGGIO[regime].fonti[0]) });
    usa(PAESAGGIO[regime]?.fonti || ['dpr31_allegati'], 'dlgs42_167');
    if (regime !== 'esente') tono = tono === 'no' ? 'no' : 'forse';
  } else if (vp === 'non_so' || vp === undefined) {
    voci.push({ esito: 'dato', titolo: 'La casa è in un\'area con vincolo paesaggistico?', spiegazione: 'Ci sono i vincoli per decreto (ville, giardini, centri storici, panorami: art. 136) e quelli per legge (coste entro 300 metri, laghi, fiumi, montagne, boschi, parchi: art. 142). Lo dice il piano paesaggistico regionale o il certificato di destinazione urbanistica del Comune.', dato: 'vincolo_paesaggio' });
  }

  // strutture e zone sismiche, catasto, agibilità
  if (L.strutture === true) { voci.push({ esito: 'forse', titolo: 'Lavori sulle strutture', spiegazione: 'Nelle zone sismiche i lavori sulle strutture vanno denunciati allo sportello unico con il progetto strutturale di un tecnico iscritto all\'albo, che lo trasmette all\'ufficio tecnico della Regione.', norma: fonte('dpr380_93') }); usa('dpr380_93'); }
  if (L.catasto) voci.push({ esito: 'forse', titolo: 'Aggiornamento del catasto', spiegazione: 'Se cambia la planimetria o le unità, dopo i lavori va presentata la variazione catastale; con la CILA il Comune la inoltra all\'Agenzia delle Entrate se la alleghi alla fine lavori.', norma: fonte('dpr380_6bis') });
  if (L.agibilita) { voci.push({ esito: 'forse', titolo: L.agibilita === 'si' ? 'Agibilità: segnalazione entro 15 giorni' : 'Agibilità: può servire', spiegazione: `${L.agibilita === 'si' ? 'Per nuove costruzioni, ampliamenti e sopraelevazioni' : 'Per gli interventi che possono influire su sicurezza, igiene, salubrità e risparmio energetico'} va presentata la segnalazione certificata di agibilità entro 15 giorni dalla fine dei lavori; se manca, sanzione da 77 a 464 euro.`, norma: fonte('dpr380_24') }); usa('dpr380_24'); }

  // condominio
  if (r.condominio === true) {
    const k = L.condominio || 'base';
    voci.push({ esito: 'forse', titolo: 'In condominio', spiegazione: `${CONDOMINIO[k]} Per assemblee, maggioranze e spese vedi lo strumento sul condominio.`, norma: fonte(FONTI_CONDOMINIO[k][0]), link: '../condominio/' });
    usa(FONTI_CONDOMINIO[k]);
  }

  // Regione
  if (r.regione && SPECIALI.has(r.regione)) avvertenze.push({ titolo: `${r.regione}: regole proprie`, testo: 'È una Regione a statuto speciale o una Provincia autonoma, con una legge propria sull\'edilizia: titoli e procedure possono essere diversi da quelli nazionali. Controllali con il tecnico o con l\'ufficio tecnico del Comune.' });
  else avvertenze.push({ titolo: r.regione ? `La legge della Regione ${r.regione}` : 'La legge regionale', testo: 'Le Regioni possono ampliare l\'edilizia libera, la CILA e la SCIA, ridurre la SCIA, aggiungere interventi al permesso di costruire e decidere i cambi d\'uso. Qui trovi la regola nazionale: il tecnico la confronta con la legge regionale e il regolamento edilizio del Comune.' });
  if (L.regionale) tono = 'dato';
  avvertenze.push({ titolo: 'Riforma in discussione', testo: 'Alla Camera è in esame il disegno di legge delega per un nuovo codice dell\'edilizia e delle costruzioni (A.C. 2826, presentato il 27 febbraio 2026). Finché non diventa legge e non arrivano i decreti, valgono le regole qui sotto.' });
  usa('ac2826');

  // sanzioni se i lavori sono già iniziati o finiti
  const stato = r.stato_lavori;
  const sanzione = sanzioni(titolo, stato, paesaggio);
  if (sanzione) voci.push({ esito: 'no', titolo: sanzione.titolo, spiegazione: sanzione.testo, norma: fonte(sanzione.fonte) });
  if (sanzione) usa(sanzione.fonte);

  // passi
  const T = titolo ? TITOLI[titolo] : null;
  if (stato !== 'finiti') {
    passi.push({ titolo: 'Ricostruisci lo stato legittimo', testo: 'Prima di progettare serve sapere cosa è regolare oggi: il titolo con cui la casa è stata costruita o l\'ultimo intervento sull\'intero immobile, più i titoli successivi. Chiedi gli atti all\'ufficio tecnico con la lettera qui sotto.' });
    if (vc === true) passi.push({ titolo: 'Autorizzazione della Soprintendenza', testo: culturale.chi });
    if (paesaggio && paesaggio.regime !== 'esente' && paesaggio.regime !== 'dato') passi.push({ titolo: paesaggio.nome, testo: `${paesaggio.chi || ''} ${paesaggio.tempi}`.trim() });
    if (T) passi.push({ titolo: T.nome, testo: `${T.chi} ${titolo === 'libera' ? '' : `Inizio: ${T.inizio.charAt(0).toLowerCase()}${T.inizio.slice(1)}`}`.trim() });
    if (r.condominio === true) passi.push({ titolo: 'Avvisa l\'amministratore', testo: 'Prima di iniziare, e porta in assemblea i lavori sulle parti comuni.' });
    if (L.catasto) passi.push({ titolo: 'A fine lavori', testo: 'Comunicazione di fine lavori con la variazione catastale' + (L.agibilita ? ' e la segnalazione di agibilità entro 15 giorni.' : '.') });
  } else {
    passi.push({ titolo: 'Fai controllare i lavori da un tecnico', testo: 'Ti dice se rientrano nelle tolleranze (art. 34-bis) o se serve una pratica in sanatoria, e quanto costa: presentarla spontaneamente costa meno che dopo un controllo.' });
  }

  // scadenze dalle date
  const aggiungi = (inizio, giorni, titoloS, testoS) => {
    const d0 = data(inizio);
    if (!d0) return;
    const d = aggiungiGiorni(d0, giorni);
    const mancano = giorniTra(oggi, d);
    scadenze.push({ data: iso(d), titolo: titoloS, testo: testoS, giorniMancanti: mancano, scaduta: mancano < 0 });
  };
  if (r.data_presentazione && titolo) {
    if (titolo === 'scia') {
      aggiungi(r.data_presentazione, 30, 'Fine dei 30 giorni di controllo del Comune sulla SCIA', 'Dopo questa data il Comune può bloccare i lavori solo in autotutela.');
      if (cs === true) aggiungi(r.data_presentazione, 30, 'Centro storico: non iniziare i lavori prima di questa data', 'Nelle zone A i lavori con SCIA non partono prima di 30 giorni (art. 23-bis, c. 4), se il tuo intervento rientra nella norma.');
    }
    if (titolo === 'scia_alt') aggiungi(r.data_presentazione, 30, 'Dal giorno dopo puoi iniziare i lavori (SCIA alternativa)', 'Se entro 30 giorni non è arrivato l\'ordine di non effettuare l\'intervento.');
    if (titolo === 'pdc') {
      aggiungi(r.data_presentazione, 60, 'Fine dell\'istruttoria del permesso di costruire', 'Il responsabile deve fare la proposta entro 60 giorni, salvo interruzione per documenti o raddoppio per progetti complessi.');
      aggiungi(r.data_presentazione, 90, 'Decisione sul permesso o silenzio-assenso', 'Se il Comune non ha interrotto né sospeso i termini e non ci sono vincoli senza autorizzazione, senza diniego il permesso si intende rilasciato: chiedi l\'attestazione, che arriva entro 15 giorni.');
    }
    if (titolo === 'pas') aggiungi(r.data_presentazione, 30, 'PAS: 30 giorni senza diniego', 'Senza diniego il titolo è perfezionato (45 giorni se servono atti di assenso del Comune).');
  }
  if (r.data_domanda_paesaggio && paesaggio?.giorni) aggiungi(r.data_domanda_paesaggio, paesaggio.giorni, `${paesaggio.nome}: termine`, paesaggio.silenzio || paesaggio.tempi);
  if (r.data_domanda_paesaggio && culturale && vp !== 'decreto' && vp !== 'legge') aggiungi(r.data_domanda_paesaggio, 120, 'Soprintendenza: 120 giorni per l\'autorizzazione', 'Poi puoi diffidarla a provvedere entro 30 giorni.');
  if (r.data_fine_lavori && L.agibilita) aggiungi(r.data_fine_lavori, 15, 'Segnalazione di agibilità', 'Entro 15 giorni dalla fine delle finiture; se manca, da 77 a 464 euro.');
  if (r.data_richiesta_atti) aggiungi(r.data_richiesta_atti, 30, 'Accesso agli atti: 30 giorni per rispondere', 'Senza risposta la richiesta si intende respinta: puoi chiedere il riesame al difensore civico o ricorrere al TAR.');
  usa(r.data_richiesta_atti ? 'l241_22' : null);
  scadenze.sort((a, b) => a.data.localeCompare(b.data));

  // verdetto
  let titoloV, testoV;
  const dove = [cs === true ? 'nel centro storico' : '', vp === 'decreto' || vp === 'legge' ? 'in area con vincolo paesaggistico' : '', vc === true ? 'su un bene culturale' : ''].filter(Boolean).join(', ');
  if (r.intervento === 'altro') { titoloV = 'Cerca il tuo lavoro tra le regole generali'; testoV = L.motivo; tono = 'neutro'; }
  else if (!titolo && L.manca) { titoloV = 'Serve un dato'; testoV = L.motivo; tono = 'dato'; }
  else if (!titolo) { titoloV = 'Dipende dalla legge regionale e dal piano'; testoV = L.motivo; tono = 'dato'; }
  else {
    titoloV = `${BREVE[r.intervento]}: ${T.sigla === 'Libera' ? 'attività libera, nessun titolo' : T.nome}`;
    const extra = [vc === true ? 'più l\'autorizzazione del soprintendente' : '', paesaggio && !['esente', 'dato'].includes(paesaggio.regime) ? `più l'${paesaggio.nome.charAt(0).toLowerCase()}${paesaggio.nome.slice(1)}` : ''].filter(Boolean).join(' e ');
    testoV = `${L.motivo}${dove ? ` La casa è ${dove}` : ''}${extra ? `${dove ? ':' : ' Serve anche'} ${extra}.` : dove ? '.' : ''}`;
    if (paesaggio?.regime === 'esente') testoV += ` Autorizzazione paesaggistica: non serve${paesaggio.voce ? ` (voce ${paesaggio.voce})` : ''}.`;
    if (sanzione) { testoV += ` Lavori ${stato === 'in_corso' ? 'iniziati' : 'fatti'} senza titolo. ${sanzione.titolo}.`; if (tono === 'si') tono = 'forse'; }
  }
  if (tono === 'dato') tono = 'forse';

  const fonti = [...idFonti].map(fonte).filter(Boolean);
  return {
    ...vuoto,
    intervento: r.intervento, nome, titolo, scheda: T, paesaggio, culturale, sanzione,
    glossario: (L.glossarioTutto ? GLOSSARIO : GLOSSARIO.filter((g) => (L.glossario || []).includes(g.n))),
    documenti: documentiPerIlTecnico(r, titolo, paesaggio, culturale, L),
    verdetto: { tono, titolo: titoloV, testo: testoV },
    fonti,
  };
}

/** Le conseguenze se i lavori sono in corso o finiti senza il titolo. */
export function sanzioni(titolo, stato, paesaggio = null) {
  if (!titolo || !stato || stato === 'da_fare' || titolo === 'libera') return null;
  const corso = stato === 'in_corso';
  const p = paesaggio && !['esente', 'dato'].includes(paesaggio.regime) ? ` ${SANZIONE_PAESAGGIO}` : '';
  if (titolo === 'cila') return { titolo: corso ? 'CILA a lavori in corso: 333,33 euro' : 'CILA mancante: 1.000 euro', testo: (corso ? 'Se presenti la CILA spontaneamente mentre i lavori sono in corso, la sanzione di 1.000 euro è ridotta di due terzi: 333,33 euro.' : 'A lavori finiti senza CILA la sanzione è di 1.000 euro; la comunicazione tardiva va comunque presentata.') + p, fonte: 'dpr380_6bis', importo: corso ? 333.33 : 1000 };
  if (titolo === 'scia') return { titolo: corso ? 'SCIA a lavori in corso: 516 euro' : 'Lavori finiti senza SCIA', testo: (corso ? 'Se presenti la SCIA spontaneamente mentre i lavori sono in corso paghi 516 euro.' : 'Puoi presentare la SCIA in sanatoria se l\'opera è conforme alle regole urbanistiche di oggi e a quelle edilizie di quando è stata fatta: oblazione pari al doppio dell\'aumento di valore, tra 1.032 e 10.328 euro (tra 516 e 5.164 se era in regola allora e lo è oggi). Altrimenti la sanzione è il triplo dell\'aumento di valore, almeno 1.032 euro.') + p, fonte: corso ? 'dpr380_37' : 'dpr380_36bis', importo: corso ? 516 : null };
  if (titolo === 'pdc' || titolo === 'scia_alt') return { titolo: 'Lavori senza permesso di costruire', testo: `È un reato (arresto fino a due anni e ammenda) e il Comune ingiunge di demolire entro 90 giorni. Il permesso in sanatoria si ottiene solo se l'opera era conforme alle regole sia quando è stata fatta sia oggi, pagando il doppio del contributo di costruzione.${corso ? ' Fermati e parla subito con un tecnico.' : ''}${p}`, fonte: 'dpr380_31_36', importo: null };
  if (titolo === 'pas') return { titolo: 'Impianto senza PAS', testo: `Le conseguenze sono nel d.lgs. 190/2024: questo strumento non le calcola. Parla con il tecnico.${p}`, fonte: 'dlgs190_8', importo: null };
  if (titolo === 'libera_cal') return null;
  return null;
}

/** La lista dei documenti da preparare per il tecnico. */
export function documentiPerIlTecnico(r, titolo, paesaggio, culturale, L = {}) {
  const d = [
    'L\'atto di provenienza della casa (rogito, successione, donazione), con i dati catastali.',
    'Visura e planimetria catastale aggiornate.',
    'I titoli edilizi già rilasciati: licenza o concessione, permessi, DIA, SCIA, CILA, condoni, agibilità (se non li hai, chiedili all\'ufficio tecnico con la lettera qui sotto).',
    'Fotografie dello stato attuale, dentro e fuori.',
    'Una descrizione del lavoro che vuoi fare, con misure e materiali, e i preventivi delle imprese.',
  ];
  if (titolo && !['libera', 'libera_cal'].includes(titolo)) d.push('I dati dell\'impresa che farà i lavori (vanno indicati nella pratica).');
  if (r.condominio === true) d.push('Il regolamento di condominio e, per le parti comuni, la delibera dell\'assemblea.');
  if (r.vincolo_paesaggio === 'decreto' || r.vincolo_paesaggio === 'legge') d.push('Il provvedimento di vincolo o la scheda del piano paesaggistico, se ce l\'hai, per la relazione paesaggistica.');
  if (culturale) d.push('La dichiarazione di interesse culturale dell\'edificio (decreto della Soprintendenza).');
  if (L.strutture) d.push('Eventuali progetti strutturali e collaudi precedenti, utili nelle zone sismiche.');
  if (r.intervento === 'cambio_uso') d.push('Il certificato di destinazione urbanistica o le norme del piano regolatore per la zona.');
  if (r.stato_lavori === 'finiti' || r.stato_lavori === 'in_corso') d.push('Date, fatture e foto dei lavori già fatti, per dimostrare quando sono stati realizzati.');
  return d;
}

// ---------- tolleranze costruttive (art. 34-bis) ----------

/**
 * La tolleranza costruttiva e, se ci sono le due misure, il controllo.
 * @param {object} t superficie_utile (mq, quella del titolo), prima_2024 (true se i lavori sono stati fatti entro il 24/5/2024),
 *   misura_titolo, misura_reale (stessa unità), vincolato (true per gli immobili tutelati: niente tolleranze esecutive)
 */
export function tolleranza(t = {}) {
  const s = num(t.superficie_utile);
  const prima = t.prima_2024 === true;
  let perc = 2, motivo = 'Il 2% delle misure del titolo edilizio (art. 34-bis, c. 1).', bordo = false;
  if (prima) {
    if (s === null) return { percentuale: null, motivo: 'Per i lavori fatti entro il 24 maggio 2024 la tolleranza va dal 2% al 6% secondo la superficie utile: serve la superficie utile del titolo.', manca: 'superficie_utile', fonte: fonte('dpr380_34bis') };
    if (s < 60) { perc = 6; motivo = 'Sotto i 60 mq di superficie utile: 6%.'; }
    else if (s < 100) { perc = 5; motivo = 'Sotto i 100 mq: 5%.'; }
    else if (s < 300) { perc = 4; motivo = 'Tra 100 e 300 mq: 4%.'; }
    else if (s <= 500) { perc = 3; motivo = 'Tra 300 e 500 mq: 3%.'; bordo = s === 300 || s === 500; }
    else { perc = 2; motivo = 'Oltre 500 mq: 2%.'; }
    motivo = `Lavori fatti entro il 24 maggio 2024. ${motivo}${bordo ? ' A 300 o 500 mq esatti la norma mette la superficie in due fasce: qui si usa quella più prudente.' : ''}`;
  }
  const a = num(t.misura_titolo), b = num(t.misura_reale);
  let controllo = null;
  if (a !== null && b !== null && a > 0) {
    const scarto = (Math.abs(b - a) / a) * 100;
    const entro = scarto <= perc + 1e-9;
    controllo = { scarto: Math.round(scarto * 100) / 100, entro, testo: entro ? `Lo scarto è del ${pc(scarto)}: entro la tolleranza del ${perc}%, non è una violazione edilizia. Il tecnico la dichiara nella prossima pratica o nell'atto di vendita.` : `Lo scarto è del ${pc(scarto)}: oltre la tolleranza del ${perc}%. Serve una pratica in sanatoria, se possibile.` };
  }
  return {
    percentuale: perc, motivo, controllo, fonte: fonte('dpr380_34bis'),
    note: [
      'Le tolleranze valgono anche per le distanze minime e i requisiti igienico-sanitari minimi.',
      t.vincolato ? 'Sugli immobili tutelati dal codice dei beni culturali e del paesaggio non valgono le tolleranze esecutive (piccole irregolarità geometriche, finiture, impianti e opere interne spostate).' : 'Sono tolleranze esecutive anche le piccole irregolarità geometriche, le finiture e gli impianti o le opere interne collocati in modo diverso durante i lavori, se non violano le regole e non pregiudicano l\'agibilità.',
      'Nelle zone sismiche (salvo quelle a bassa sismicità) il tecnico attesta anche il rispetto delle norme strutturali.',
    ],
  };
}

// ---------- testo semplice ----------

const SEGNI = { si: 'ok', forse: 'da verificare', dato: 'serve un dato', no: 'attenzione' };

/** L'esito in testo semplice, per copiarlo o per l'assistente. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [e.verdetto.titolo, e.verdetto.testo];
  if (e.scheda) {
    const T = e.scheda;
    r.push('', `${T.nome}`, `- Chi la presenta: ${T.chi}`, `- Quando inizi: ${T.inizio}`, `- Il Comune: ${T.comune}`);
    if (T.silenzio) r.push(`- Silenzio-assenso: ${T.silenzio}`);
    if (T.validita) r.push(`- Durata: ${T.validita}`);
    r.push(`- Se manca: ${T.sanzione}`);
  }
  if (e.paesaggio && e.paesaggio.regime !== 'dato') r.push('', `Paesaggio: ${e.paesaggio.nome}${e.paesaggio.voce ? ` (voce ${e.paesaggio.voce} del d.P.R. 31/2017)` : ''}. ${e.paesaggio.motivo} ${e.paesaggio.tempi || ''}`.trim());
  if (e.culturale) r.push('', `Bene culturale: ${e.culturale.nome}. ${e.culturale.chi} ${e.culturale.tempi}`);
  if (e.voci?.length) r.push('', 'Controlli:', ...e.voci.map((v) => `- [${SEGNI[v.esito] || v.esito}] ${v.titolo}. ${v.spiegazione}`));
  if (e.scadenze?.length) r.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${lungo(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  if (e.documenti?.length) r.push('', 'Da preparare per il tecnico:', ...e.documenti.map((x) => `- ${x}`));
  if (e.avvertenze?.length) r.push('', 'Da sapere:', ...e.avvertenze.map((a) => `- ${a.titolo}: ${a.testo}`));
  if (e.fonti?.length) r.push('', `Fonti verificate il ${lungo(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  r.push('', 'Informazioni sulle regole nazionali, non un parere tecnico o legale: la pratica la firma un tecnico abilitato, e decide il Comune.');
  return r.filter((x) => x !== undefined).join('\n');
}

// ---------- per «Per te» ----------

/** Riquadro per «Per te»: le regole edilizie della Regione dell'utente (statuto speciale o ordinario). */
export function riquadroPerTe({ regione } = {}) {
  if (!regione) return null;
  const speciale = SPECIALI.has(regione);
  return {
    id: 'permessi-edilizi', gruppo: 'casa', etichetta: 'Lavori in casa',
    titolo: speciale ? `${regione}: titoli edilizi con legge propria` : 'Che permesso serve per i lavori',
    testo: speciale ? 'Statuto speciale o Provincia autonoma: CILA, SCIA e permesso di costruire possono seguire regole diverse da quelle nazionali.' : 'Regole nazionali del testo unico edilizia: la Regione può ampliare l\'edilizia libera e decidere i cambi d\'uso.',
    tono: null,
    azioni: [{ strumento: 'permessi-edilizi', ancora: '', testo: 'Che permesso serve' }],
    fonte: `D.P.R. 380/2001, artt. 6, 6-bis, 10 e 22, letti su Normattiva il ${lungo(VERIFICATO)}`,
  };
}
