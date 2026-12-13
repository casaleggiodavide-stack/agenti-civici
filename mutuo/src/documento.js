// Le lettere di «Il mio mutuo». I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo: la lettera la firma e la manda la persona.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { fmtEur, fmtPct, num } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t = 'data') => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const euro = (n, t = 'importo') => (num(n) === null ? vuoto(t) : esc(fmtEur(num(n))));

const TITOLI = {
  surroga: 'Richiesta di surrogazione del mutuo ex art. 120-quater TUB',
  conteggio: 'Richiesta del conteggio di estinzione anticipata del mutuo (art. 120-ter TUB)',
  conteggio_parziale: 'Richiesta del conteggio per un rimborso anticipato parziale del mutuo (art. 120-ter TUB)',
  sospensione: 'Domanda di sospensione delle rate del mutuo - Fondo di solidarietà per i mutui per l\'acquisto della prima casa (legge 244/2007, art. 2, commi 475-480)',
  rinegoziazione: 'Richiesta di modifica delle condizioni del mutuo (art. 120-quater, comma 5, TUB)',
  documenti: 'Richiesta di copia della documentazione del mutuo (art. 119, comma 4, TUB)',
  reclamo: 'Reclamo',
};
const MOTIVI = {
  ritardo_surroga: 'ritardo nel perfezionamento della surrogazione del mutuo (art. 120-quater, comma 7, TUB)',
  costi_surroga: 'penali, spese o commissioni addebitate per la surrogazione del mutuo (art. 120-quater, commi 3, 4 e 6, TUB)',
  penale_estinzione: 'penale o compenso richiesto per l\'estinzione anticipata del mutuo (art. 120-ter TUB)',
  polizza: 'mancato rimborso del premio non goduto della polizza connessa al mutuo (d.l. 179/2012, art. 22, comma 15-quater)',
  conteggio: 'mancato rilascio del conteggio di estinzione anticipata del mutuo',
  documenti: 'mancata consegna della documentazione del mutuo (art. 119, comma 4, TUB)',
  altro: 'mutuo',
};

export function titolo(esito) {
  const d = esito.documento || {};
  if (d.tipo === 'conteggio' && d.parziale) return TITOLI.conteggio_parziale;
  if (d.tipo === 'reclamo') return `Reclamo: ${MOTIVI[d.motivo] || MOTIVI.altro}`;
  return TITOLI[d.tipo] || 'Comunicazione';
}

export function oggetto(r, esito) {
  return `${titolo(esito)}${r.numero_mutuo ? ` - mutuo n. ${r.numero_mutuo}` : ''}`;
}

/** Il destinatario: la nuova banca per la surroga, altrimenti la banca del mutuo (ufficio reclami per i reclami). */
export function destinatario(r, esito) {
  const d = esito.documento || {};
  if (d.tipo === 'surroga') return { nome: r.banca_nuova || null, pec: null, ufficio: '' };
  return { nome: r.banca || null, pec: r.pec_banca || null, ufficio: d.tipo === 'reclamo' ? 'Ufficio reclami' : '' };
}

const testa = (r, esito) => {
  const dest = destinatario(r, esito);
  const nomeBanca = dest.nome ? esc(dest.nome) : vuoto(esito.documento.tipo === 'surroga' ? 'nome della nuova banca' : 'nome della banca');
  return `<p class="destra">Spett.le ${nomeBanca}${dest.ufficio ? `<br>${dest.ufficio}` : ''}<br>${esito.documento.tipo === 'surroga' ? 'Filiale: ' + vuoto('filiale o indirizzo') : `PEC: ${dest.pec ? esc(dest.pec) : vuoto('PEC o indirizzo della banca')}`}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, esito))}</p>`;
};
const chi = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${vuoto('codice fiscale')}, residente in ${v(r.indirizzo, 'indirizzo')}, recapito per le comunicazioni ${v(r.recapito, 'PEC o email')},`;
const mutuoDi = (r) => `titolare del mutuo${r.numero_mutuo ? ` n. ${esc(r.numero_mutuo)}` : ` n. ${vuoto('numero del mutuo')}`} acceso presso ${v(r.banca, 'banca del mutuo')}${r.data_stipula ? ` con contratto del ${giorno(r.data_stipula)}` : ''}`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const abf = '<p>In mancanza di risposta entro 60 giorni dalla ricezione, o in caso di risposta insoddisfacente, il/la sottoscritto/a si riserva di presentare ricorso all\'Arbitro Bancario Finanziario e un esposto alla Banca d\'Italia.</p>';

/** I documenti da allegare alla domanda di sospensione, secondo l'evento (Consap, «Come presentare la domanda»). */
export function documentiSospensione(evento) {
  const base = ['Modulo di domanda Consap compilato e firmato da tutti gli intestatari del mutuo', 'Documento d\'identità; per chi non è cittadino dell\'Unione europea passaporto e permesso di soggiorno', 'Attestazione ISEE in corso di validità'];
  const per = {
    fine_lavoro: ['Lettera di licenziamento; per un contratto a termine, copia del contratto o della proroga e delle comunicazioni che ne attestano la fine', 'Se ti sei dimesso per giusta causa: sentenza o accordo che la riconosce, oppure lettera di dimissioni con il riconoscimento del datore di lavoro, oppure lettera di dimissioni e atto con cui hai avviato la causa', 'Autocertificazione dello stato di disoccupazione (nel modulo)'],
    fine_parasubordinato: ['Copia del contratto e delle comunicazioni di interruzione del rapporto', 'Se hai receduto per giusta causa: sentenza o accordo, oppure lettera con il riconoscimento del committente', 'Autocertificazione dello stato di disoccupazione (nel modulo)'],
    sospensione_lavoro: ['Uno di questi: provvedimento che autorizza la cassa integrazione o un altro sostegno al reddito; domanda del datore di lavoro per ottenerlo; dichiarazione del datore di lavoro (d.P.R. 445/2000) con i giorni di sospensione, per cause non tue'],
    riduzione_orario: ['Uno di questi: provvedimento che autorizza il sostegno al reddito; domanda del datore di lavoro; dichiarazione del datore di lavoro (d.P.R. 445/2000) con i giorni di riduzione dell\'orario (almeno il 20%), per cause non tue'],
    invalidita: ['Certificato della commissione dell\'ASL che riconosce l\'handicap grave (legge 104/1992, art. 3, comma 3) o l\'invalidità civile dall\'80% al 100%'],
    morte: ['In caso di morte del mutuatario basta il modulo di domanda'],
  };
  return evento === 'morte' ? [base[0], ...per.morte] : [...base, ...(per[evento] || ['I documenti che provano l\'evento'])];
}

export function lettera(r, esito) {
  const d = esito.documento;
  if (!d) return '';
  const T = testa(r, esito);
  const c = esito.confronto;

  if (d.tipo === 'surroga') {
    return `${T}
      <p>${chi(r)} ${mutuoDi(r)}, con debito residuo di circa ${euro(r.capitale_residuo, 'debito residuo')}, garantito da ipoteca sull'immobile in ${v(r.indirizzo_casa, 'indirizzo della casa')},</p>
      <p>CHIEDE</p>
      <p>di avviare la surrogazione del mutuo ai sensi dell'art. 120-quater del d.lgs. 385/1993 (Testo unico bancario) alle condizioni della vostra offerta${num(r.tasso_offerto) !== null ? `: tasso annuo nominale ${esc(fmtPct(num(r.tasso_offerto)))}${r.tipo_offerto ? ` ${r.tipo_offerto === 'fisso' ? 'fisso' : 'variabile'}` : ''}${r.anni_offerti ? `, durata ${esc(String(r.anni_offerti))} anni` : ''}` : ` del ${vuoto('data dell\'offerta')}`}, e a tal fine di acquisire da ${v(r.banca, 'banca del mutuo')} l'esatto importo del debito residuo.</p>
      <p>Ricorda che la surrogazione deve perfezionarsi entro 30 giorni lavorativi dalla presente richiesta (art. 120-quater, comma 7) e che non possono essere posti a suo carico penali, spese o commissioni per l'istruttoria, gli accertamenti catastali e le formalità (commi 3 e 4). Chiede di ricevere conferma scritta della data di questa richiesta e della data in cui chiederete il conteggio del debito residuo.</p>
      <p>Allegati: ${vuoto('documento d\'identità, contratto di mutuo, ultimo avviso di scadenza, offerta (PIES)')}.</p>
      ${firma(r)}`;
  }

  if (d.tipo === 'conteggio') {
    const quando = r.data_estinzione ? giorno(r.data_estinzione) : vuoto('data in cui vuoi pagare');
    return `${T}
      <p>${chi(r)} ${mutuoDi(r)},</p>
      <p>CHIEDE</p>
      <p>${d.parziale ? `il conteggio per un rimborso anticipato parziale di ${euro(r.importo_versamento)}, con indicazione ${r.modo_versamento === 'rata' ? 'della nuova rata a durata invariata' : 'della nuova durata a rata invariata'}` : 'il conteggio per l\'estinzione anticipata totale del mutuo'}, alla data del ${quando}: capitale residuo e interessi maturati fino a quel giorno.</p>
      <p>Ricorda che, ai sensi dell'art. 120-ter del d.lgs. 385/1993, è nullo ogni patto che preveda una penale, un compenso o altra prestazione per l'estinzione anticipata o parziale dei mutui per l'acquisto o la ristrutturazione di immobili adibiti ad abitazione o all'attività della persona fisica: il conteggio non deve contenerne.</p>
      ${r.polizza === true ? '<p>Chiede inoltre, per la polizza connessa al mutuo pagata con premio unico, il rimborso della parte di premio relativa al periodo residuo, calcolata come previsto dall\'art. 22, commi 15-quater e 15-quinquies, del d.l. 179/2012, con il dettaglio del calcolo e delle eventuali spese amministrative trattenute.</p>' : ''}
      <p>Chiede infine di indicare le coordinate per il pagamento${d.parziale ? '' : ' e di rilasciare, a pagamento avvenuto, la quietanza e la comunicazione di estinzione per la cancellazione dell\'ipoteca'}.</p>
      ${firma(r)}`;
  }

  if (d.tipo === 'sospensione') {
    const docs = documentiSospensione(r.evento);
    return `${T}
      <p>${chi(r)} ${mutuoDi(r)}, per l'acquisto dell'abitazione principale in ${v(r.indirizzo_casa, 'indirizzo della casa')},</p>
      <p>CONSEGNA</p>
      <p>la domanda di sospensione del pagamento delle rate del mutuo per ${d.mesi ? `${esc(String(d.mesi))} mesi` : vuoto('numero di mesi')}, sul modulo Consap del Fondo di solidarietà per i mutui per l'acquisto della prima casa (legge 244/2007, art. 2, commi 475-480), e chiede di trasmetterla a Consap e di comunicare l'esito al/alla sottoscritto/a.</p>
      <p>Ricorda che la sospensione non comporta commissioni, spese di istruttoria o garanzie aggiuntive (comma 476).</p>
      <p>Allegati:</p>
      <ul>${docs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${firma(r)}`;
  }

  if (d.tipo === 'rinegoziazione') {
    return `${T}
      <p>${chi(r)} ${mutuoDi(r)}, con debito residuo di circa ${euro(r.capitale_residuo, 'debito residuo')}${r.tipo_tasso === 'variabile' ? ' a tasso variabile' : r.tipo_tasso === 'fisso' ? ' a tasso fisso' : ''},</p>
      <p>CHIEDE</p>
      <p>di modificare senza spese le condizioni del mutuo, ai sensi dell'art. 120-quater, comma 5, del d.lgs. 385/1993, applicando ${num(r.tasso_offerto) !== null ? `un tasso annuo nominale ${r.tipo_offerto === 'variabile' ? 'variabile' : 'fisso'} del ${esc(fmtPct(num(r.tasso_offerto)))}` : `un tasso ${vuoto('fisso o variabile, e quale')}`}${r.anni_offerti ? ` per una durata di ${esc(String(r.anni_offerti))} anni` : ''}.</p>
      <p>Informa che ha ricevuto da un'altra banca un'offerta a queste condizioni e che, in mancanza di accordo entro ${vuoto('numero di giorni, es. 30')} giorni, intende esercitare la facoltà di surrogazione prevista dallo stesso articolo, senza penali né oneri.</p>
      ${c ? `<p>Con le condizioni richieste la rata passerebbe da ${esc(fmtEur(c.attuale.rata))} a ${esc(fmtEur(c.nuovo.rata))}.</p>` : ''}
      ${firma(r)}`;
  }

  if (d.tipo === 'documenti') {
    return `${T}
      <p>${chi(r)} ${mutuoDi(r)},</p>
      <p>CHIEDE</p>
      <p>ai sensi dell'art. 119, comma 4, del d.lgs. 385/1993, copia di: contratto di mutuo con il documento di sintesi e il piano di ammortamento; eventuali atti di surrogazione, rinegoziazione o modifica; prospetto con il calcolo del tasso effettivo globale (TEG) alla data di stipula secondo le Istruzioni della Banca d'Italia per la rilevazione dei tassi effettivi globali medi, con tutte le voci di costo considerate (commissioni, spese, polizze collegate).</p>
      <p>La documentazione va consegnata entro 90 giorni dalla ricezione, con addebito dei soli costi di produzione.</p>
      ${firma(r)}`;
  }

  // reclamo
  const motivo = d.motivo || 'altro';
  const rit = d.ritardo;
  const chiede = {
    ritardo_surroga: rit ? `il pagamento del risarcimento previsto dall'art. 120-quater, comma 7, del d.lgs. 385/1993, pari all'1% del valore del finanziamento per ciascun mese o frazione di mese di ritardo: ${esc(String(rit.mesi))} ${rit.mesi === 1 ? 'mese' : 'mesi'} dopo il termine del ${giorno(rit.termine)}, cioè ${rit.importo !== null ? esc(fmtEur(rit.importo)) : vuoto('importo')}` : 'il pagamento del risarcimento previsto dall\'art. 120-quater, comma 7, del d.lgs. 385/1993',
    costi_surroga: `la restituzione di ${vuoto('importo')} addebitati per la surrogazione, non dovuti ai sensi dell'art. 120-quater, commi 3, 4 e 6, del d.lgs. 385/1993`,
    penale_estinzione: 'un nuovo conteggio di estinzione senza penale né compenso, perché il patto è nullo ai sensi dell\'art. 120-ter del d.lgs. 385/1993, e la restituzione di quanto eventualmente già pagato a quel titolo',
    polizza: 'il rimborso della parte di premio non goduta della polizza connessa al mutuo, calcolata ai sensi dell\'art. 22, commi 15-quater e 15-quinquies, del d.l. 179/2012, con il dettaglio del calcolo',
    conteggio: 'il conteggio scritto di estinzione anticipata del mutuo, senza penali (art. 120-ter del d.lgs. 385/1993)',
    documenti: 'la copia della documentazione richiesta, entro i 90 giorni previsti dall\'art. 119, comma 4, del d.lgs. 385/1993',
    altro: vuoto('cosa chiedi alla banca'),
  }[motivo];
  return `${T}
    <p>${chi(r)} ${mutuoDi(r)},</p>
    <p>PRESENTA RECLAMO</p>
    <p>per ${esc(MOTIVI[motivo] || MOTIVI.altro)}${motivo === 'ritardo_surroga' && r.data_richiesta_surroga ? `: la richiesta di surrogazione è stata presentata a ${v(r.banca_nuova, 'nuova banca')} il ${giorno(r.data_richiesta_surroga)}${r.surroga_fatta === true && r.data_surroga ? ` e la surrogazione si è perfezionata solo il ${giorno(r.data_surroga)}` : ' e non si è ancora perfezionata'}` : ''}. ${r.descrizione ? esc(r.descrizione) : vuoto('descrivi i fatti, con date e importi')}.</p>
    <p>CHIEDE</p>
    <p>${chiede}.</p>
    <p>Chiede una risposta scritta entro 60 giorni dalla ricezione (Disposizioni della Banca d'Italia sulla trasparenza, Sezione XI, paragrafo 3).</p>
    ${abf}
    <p>Allegati: ${vuoto('documento d\'identità, contratto, corrispondenza con la banca, ricevute')}.</p>
    ${firma(r)}`;
}
