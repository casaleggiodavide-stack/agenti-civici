// Le lettere e il modulo DAT di «Sanità: i tuoi diritti». I campi mancanti restano
// evidenziati, da completare a mano. Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { difensore, TRATTAMENTI, FONTI } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const euro = (n) => (n === undefined || n === null ? vuoto('importo pagato') : esc(Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })));
const a_capo = (t) => esc(t).replace(/\n/g, '<br>');

const TITOLI = {
  cartella: 'Richiesta di copia della documentazione sanitaria (art. 4, comma 2, L. 24/2017; art. 15 Reg. UE 2016/679)',
  cartella_sollecito: 'Sollecito: richiesta di copia della documentazione sanitaria (art. 4, comma 2, L. 24/2017)',
  oscuramento: 'Richiesta di oscuramento di un documento nel Fascicolo sanitario elettronico (art. 9, DM 7 settembre 2023)',
  integrazione_fse: 'Richiesta di inserimento di un documento nel Fascicolo sanitario elettronico (art. 12, comma 1, d.l. 179/2012)',
  prolungamento: 'Richiesta di prolungamento dell\'assistenza pediatrica fino al sedicesimo anno di età',
  reclamo: 'Reclamo ai sensi dell\'art. 14, comma 5, d.lgs. 502/1992',
  difensore: 'Segnalazione al Difensore civico, garante del diritto alla salute (art. 2, L. 24/2017)',
  autorizzazione: 'Domanda di autorizzazione preventiva per assistenza sanitaria transfrontaliera (art. 10, d.lgs. 38/2014)',
  istanza_dg: 'Istanza al Direttore generale contro il diniego di autorizzazione preventiva (art. 10, comma 9, d.lgs. 38/2014)',
  rimborso_estero: 'Domanda di rimborso per assistenza sanitaria transfrontaliera (art. 10, comma 10, d.lgs. 38/2014)',
  dat: 'Disposizioni anticipate di trattamento (art. 4, L. 22 dicembre 2017, n. 219)',
  dat_revoca: 'Revoca o modifica delle disposizioni anticipate di trattamento (art. 4, comma 6, L. 219/2017)',
  rifiuto: 'Dichiarazione di rifiuto o revoca del consenso a un trattamento sanitario (art. 1, comma 5, L. 219/2017)',
};

const chiave = (d) => (d.tipo === 'cartella' && d.sollecito ? 'cartella_sollecito' : d.tipo === 'dat' && d.revoca ? 'dat_revoca' : d.tipo);

export function oggetto(r, esito) {
  return TITOLI[chiave(esito.documento || {})] || 'Comunicazione';
}

/** A chi va la lettera, con la PEC quando la conosciamo. */
export function destinatario(r, esito) {
  const tipo = esito.documento?.tipo;
  const struttura = r.ente?.nome || r.struttura_nome || null;
  const pec = r.ente?.pec || r.pec_struttura || null;
  if (tipo === 'difensore') {
    const d = difensore(r.regione);
    return { nome: d?.ufficio || 'Difensore civico regionale', pec: d?.pec || null };
  }
  if (tipo === 'dat') return { nome: r.modo_dat === 'notaio' ? 'Notaio' : r.modo_dat === 'consolato' ? 'Ufficio consolare' : 'Ufficiale dello stato civile del Comune di residenza', pec: null };
  if (tipo === 'rifiuto') return { nome: 'Medico curante e direzione del reparto', pec };
  if (tipo === 'reclamo') return { nome: `Direttore generale${struttura ? ` di ${struttura}` : ''}, tramite l'Ufficio relazioni con il pubblico (URP)`, pec, struttura };
  if (tipo === 'istanza_dg') return { nome: `Direttore generale${struttura ? ` di ${struttura}` : ''}`, pec, struttura };
  if (['autorizzazione', 'rimborso_estero', 'prolungamento'].includes(tipo)) return { nome: struttura || 'Azienda sanitaria', pec, struttura };
  return { nome: `Direzione sanitaria${struttura ? ` di ${struttura}` : ''}`, pec, struttura };
}

const testa = (r, esito) => {
  const d = destinatario(r, esito);
  const nomeStruttura = d.struttura === null ? vuoto('nome della struttura') : '';
  return `<p class="destra">Spett.le ${esc(d.nome)}${nomeStruttura ? ` ${nomeStruttura}` : ''}<br>PEC: ${d.pec ? esc(d.pec) : vuoto('PEC o email')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, esito))}</p>`;
};
const chi = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, nato/a ${v(r.nascita, 'data e luogo di nascita')}, codice fiscale ${v(r.codice_fiscale, 'codice fiscale')}, residente in ${v(r.residenza, 'indirizzo di residenza')}, recapito per la risposta ${v(r.recapito, 'PEC o email')},`;
const firma = (r, allegati) => `${allegati ? `<p>Allega: ${allegati}.</p>` : ''}<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;

const TITOLO_CHI = {
  io: 'in qualità di paziente',
  delegato: 'in qualità di delegato/a del paziente, come da delega allegata',
  genitore: 'in qualità di esercente la responsabilità genitoriale sul paziente minorenne (art. 320 c.c.)',
  tutore: 'in qualità di tutore/amministratore di sostegno del paziente, come da provvedimento del giudice allegato',
  erede: 'in qualità di familiare/erede del paziente deceduto, per le ragioni indicate di seguito (art. 2-terdecies d.lgs. 196/2003)',
  terzo: 'per la documentata necessità indicata di seguito (art. 92, comma 2, d.lgs. 196/2003)',
};
const ALLEGATI_CHI = {
  io: 'copia del documento d\'identità',
  delegato: 'delega firmata dal paziente; copia dei documenti d\'identità del delegante e del delegato',
  genitore: 'copia del documento d\'identità',
  tutore: 'copia del provvedimento di nomina; copia del documento d\'identità',
  erede: 'documentazione del legame con il paziente (per esempio dichiarazione sostitutiva); copia del documento d\'identità',
  terzo: 'documentazione della necessità; copia del documento d\'identità',
};

function richiestaCartella(r, esito) {
  const d = esito.documento;
  const ruolo = TITOLO_CHI[r.chi] || TITOLO_CHI.io;
  const perAltri = r.chi && r.chi !== 'io';
  return `${testa(r, esito)}
    <p>${chi(r)} ${esc(ruolo)}${perAltri ? `, relativamente al paziente ${v(r.paziente, 'nome, data di nascita e codice fiscale del paziente')}` : ''},</p>
    ${d.sollecito && r.data_richiesta ? `<p>facendo seguito alla richiesta ricevuta da codesta struttura il ${giorno(r.data_richiesta)}, rimasta ${r.ricevuto === 'parziale' ? 'in parte inevasa' : 'senza riscontro'} oltre il termine di sette giorni previsto dall'art. 4, comma 2, della legge 8 marzo 2017, n. 24,</p>` : ''}
    <p>CHIEDE</p>
    <p>copia della seguente documentazione sanitaria: ${r.documenti ? a_capo(r.documenti) : vuoto('quali documenti, reparto e periodo del ricovero o della prestazione')}, ${r.formato === 'carta' ? 'in formato cartaceo' : 'preferibilmente in formato elettronico, all\'indirizzo indicato'}.</p>
    <p>Ricorda che la direzione sanitaria fornisce la documentazione disponibile entro sette giorni dalla presentazione della richiesta e le eventuali integrazioni entro il termine massimo di trenta giorni (art. 4, comma 2, L. 24/2017).</p>
    <p>Chiede che la prima copia sia rilasciata a titolo gratuito, ai sensi dell'art. 15, paragrafo 3, del Regolamento (UE) 2016/679, come interpretato dalla Corte di giustizia dell'Unione europea nella sentenza del 26 ottobre 2023, causa C-307/22.</p>
    ${r.chi === 'erede' || r.chi === 'terzo' ? `<p>Motivo della richiesta: ${vuoto('legame con il paziente e perché ti servono i documenti')}.</p>` : ''}
    ${d.sollecito ? `<p>In mancanza di riscontro si riserva di presentare reclamo al Garante per la protezione dei dati personali${r.struttura === 'pubblica' ? ' e di tutelarsi ai sensi dell\'art. 25 della legge 241/1990' : ''}.</p>` : ''}
    ${firma(r, ALLEGATI_CHI[r.chi] || ALLEGATI_CHI.io)}`;
}

export function lettera(r, esito) {
  const d = esito.documento || {};
  const T = () => testa(r, esito);

  if (d.tipo === 'cartella') return richiestaCartella(r, esito);

  if (d.tipo === 'oscuramento') return `${T()}
    <p>${chi(r)} assistito/a del Servizio sanitario nazionale,</p>
    <p>CHIEDE</p>
    <p>ai sensi dell'art. 9, comma 3, del decreto del Ministro della salute 7 settembre 2023 (Fascicolo sanitario elettronico 2.0), l'oscuramento nel proprio Fascicolo sanitario elettronico del seguente documento prodotto da codesta struttura: ${v(r.documento_fse, 'tipo e data del documento')}.</p>
    <p>Chiede che l'oscuramento avvenga con modalità tali che gli altri soggetti abilitati non vengano a conoscenza della scelta (art. 9, comma 6), e di ricevere conferma all'indirizzo indicato.</p>
    ${firma(r, 'copia del documento d\'identità')}`;

  if (d.tipo === 'integrazione_fse') return `${T()}
    <p>${chi(r)}</p>
    <p>premesso che ogni prestazione sanitaria deve essere inserita nel Fascicolo sanitario elettronico entro cinque giorni (art. 12, comma 1, d.l. 18 ottobre 2012, n. 179),</p>
    <p>SEGNALA</p>
    <p>che il seguente documento, relativo a una prestazione erogata da codesta struttura${r.data_prestazione_fse ? ` il ${giorno(r.data_prestazione_fse)}` : ''}, non risulta nel proprio Fascicolo: ${v(r.documento_fse, 'tipo e data del documento')},</p>
    <p>e CHIEDE che sia inserito senza ritardo, dandone conferma all'indirizzo indicato.</p>
    ${firma(r, 'copia del documento d\'identità')}`;

  if (d.tipo === 'prolungamento') return `${T()}
    <p>${chi(r)} in qualità di genitore/tutore del minore ${v(r.paziente, 'nome, data di nascita e codice fiscale del figlio')},</p>
    <p>CHIEDE</p>
    <p>ai sensi dell'art. 39, comma 2, dell'Accordo collettivo nazionale della pediatria di libera scelta, il prolungamento dell'assistenza da parte del pediatra ${vuoto('nome del pediatra')} oltre il quattordicesimo anno di età e non oltre il sedicesimo, per la presenza di ${vuoto('patologia cronica, disabilità o situazione di disagio psico-sociale')}, come da documentazione allegata.</p>
    <p>Il pediatra ha espresso la propria accettazione: ${vuoto('firma o dichiarazione del pediatra')}.</p>
    ${firma(r, 'documentazione sanitaria o sociale; accettazione del pediatra; copia del documento d\'identità')}`;

  if (d.tipo === 'reclamo') return `${T()}
    <p>${chi(r)}</p>
    <p>PRESENTA RECLAMO</p>
    <p>ai sensi dell'art. 14, comma 5, del decreto legislativo 30 dicembre 1992, n. 502, per i seguenti fatti${r.data_fatto ? `, di cui ha avuto conoscenza il ${giorno(r.data_fatto)}` : ''}:</p>
    <p>${r.fatti_reclamo ? a_capo(r.fatti_reclamo) : vuoto('cosa è successo, dove, quando, chi era presente')}</p>
    <p>Chiede ${vuoto('cosa chiedi: per esempio la prestazione, una spiegazione, la rimozione del disservizio')}, e di ricevere risposta scritta entro il termine di quindici giorni previsto dalla norma citata o quello indicato nella Carta dei servizi.</p>
    <p>Chiede inoltre che il direttore sanitario adotti le misure necessarie per rimuovere il disservizio segnalato (art. 14, comma 5, d.lgs. 502/1992).</p>
    ${firma(r, 'eventuali documenti, ricevute o fotografie')}`;

  if (d.tipo === 'difensore') {
    const dif = difensore(r.regione);
    return `${T()}
    <p>${chi(r)}</p>
    <p>SEGNALA</p>
    <p>ai sensi dell'art. 2 della legge 8 marzo 2017, n. 24, una disfunzione dell'assistenza sanitaria da parte di ${r.ente?.nome || r.struttura_nome ? esc(r.ente?.nome || r.struttura_nome) : vuoto('azienda sanitaria o ospedale')}:</p>
    <p>${r.fatti_reclamo ? a_capo(r.fatti_reclamo) : vuoto('i fatti, con date e luoghi')}</p>
    <p>${r.data_reclamo ? `Il ${giorno(r.data_reclamo)} ha presentato reclamo all'azienda ai sensi dell'art. 14, comma 5, d.lgs. 502/1992, ${r.risposta === 'insoddisfacente' ? 'ricevendo una risposta che non risolve il problema' : 'senza ricevere risposta'}.` : vuoto('reclamo già presentato all\'azienda: data ed esito')}</p>
    <p>Chiede che il Difensore civico acquisisca gli atti e intervenga a tutela del diritto leso.</p>
    ${dif && !dif.esiste ? '<p><b>Attenzione:</b> per la tua Regione non risulta un difensore civico regionale in carica.</p>' : ''}
    ${firma(r, 'copia del reclamo e dell\'eventuale risposta; copia del documento d\'identità')}`;
  }

  if (d.tipo === 'autorizzazione') return `${T()}
    <p>${chi(r)} assistito/a del Servizio sanitario nazionale,</p>
    <p>CHIEDE</p>
    <p>l'autorizzazione preventiva al rimborso dei costi dell'assistenza sanitaria transfrontaliera, ai sensi degli artt. 9 e 10 del d.lgs. 4 marzo 2014, n. 38, per la seguente prestazione: ${v(r.cura_estero, 'indicazione diagnostica o terapeutica e prestazione')}, da ricevere in ${v(r.paese, 'Paese')} presso ${vuoto('prestatore di assistenza sanitaria')}.</p>
    <p>${r.urgente === true ? 'Chiede che la domanda sia trattata con urgenza, entro quindici giorni, per i seguenti motivi: ' + vuoto('motivi clinici dell\'urgenza') + '.' : 'Chiede di ricevere il provvedimento entro trenta giorni (art. 10, comma 7).'}</p>
    <p>Nota: se la ASL ha un modulo apposito, usalo e allega questa lettera.</p>
    ${firma(r, 'certificazione medica; copia del documento d\'identità')}`;

  if (d.tipo === 'istanza_dg') return `${T()}
    <p>${chi(r)}</p>
    <p>premesso di aver ricevuto il ${giorno(r.data_diniego, 'data del diniego')} il diniego dell'autorizzazione preventiva richiesta il ${giorno(r.data_domanda_aut, 'data della domanda')} per ${v(r.cura_estero, 'prestazione')} in ${v(r.paese, 'Paese')},</p>
    <p>CHIEDE</p>
    <p>al Direttore generale, ai sensi dell'art. 10, comma 9, del d.lgs. 38/2014, il riesame del diniego per i seguenti motivi: ${vuoto('perché la cura non può essere data in Italia in un tempo giustificabile dal punto di vista clinico, con il parere del tuo medico')}, e di ricevere risposta entro quindici giorni.</p>
    ${firma(r, 'copia del diniego; certificazione medica; copia del documento d\'identità')}`;

  if (d.tipo === 'rimborso_estero') return `${T()}
    <p>${chi(r)}</p>
    <p>CHIEDE</p>
    <p>ai sensi dell'art. 10, comma 10, del d.lgs. 4 marzo 2014, n. 38, il rimborso dei costi della seguente assistenza sanitaria ricevuta in ${v(r.paese, 'Paese')}${r.data_prestazione ? ` il ${giorno(r.data_prestazione)}` : ''}: ${v(r.cura_estero, 'prestazione e prestatore')}, per una spesa di ${euro(r.importo_estero)}${r.esito_aut === 'concessa' ? ', autorizzata da codesta ASL con provvedimento ' + vuoto('numero e data') : ''}.</p>
    <p>Chiede che il rimborso sia corrisposto entro sessanta giorni dal ricevimento della domanda (art. 10, comma 11) sul conto ${vuoto('IBAN')}.</p>
    ${firma(r, 'originale della certificazione medica; originale della fattura del prestatore; copia del documento d\'identità')}`;

  if (d.tipo === 'rifiuto') return `${T()}
    <p>${chi(r)}</p>
    <p>dopo aver ricevuto le informazioni sulle conseguenze della propria decisione e sulle possibili alternative,</p>
    <p>DICHIARA</p>
    <p>ai sensi dell'art. 1, comma 5, della legge 22 dicembre 2017, n. 219, di ${vuoto('rifiutare / revocare il consenso già dato a')} il seguente trattamento sanitario: ${v(r.trattamento_rifiutato, 'trattamento')}.</p>
    <p>Chiede che la presente dichiarazione sia inserita nella cartella clinica e nel Fascicolo sanitario elettronico, e che sia comunque garantita un'appropriata terapia del dolore (art. 2, comma 1, L. 219/2017).</p>
    ${firma(r)}`;

  if (d.tipo === 'dat') {
    if (d.revoca) return `<p class="oggetto">${esc(TITOLI.dat_revoca)}</p>
      <p>${chi(r)}</p>
      <p>DICHIARA</p>
      <p>di ${vuoto('revocare integralmente / modificare come segue')} le disposizioni anticipate di trattamento redatte il ${vuoto('data')} e depositate presso ${vuoto('Comune, notaio o struttura')}.</p>
      ${r.fiduciario_nome ? `<p>Nomina fiduciario/a ${esc(r.fiduciario_nome)} (${v(r.fiduciario_recapito, 'data e luogo di nascita, recapito')}).</p>` : ''}
      ${firma(r)}`;
    const scelte = { accetto: 'acconsento', rifiuto: 'non acconsento', fiduciario: 'decida il fiduciario insieme ai medici', non_indico: 'non esprimo una scelta' };
    const righe = TRATTAMENTI.map(([id, nome]) => `<li>${esc(nome)}: ${r['tr_' + id] ? esc(scelte[r['tr_' + id]]) : vuoto('scegli')}</li>`).join('');
    return `<p class="oggetto">${esc(TITOLI.dat)}</p>
      <p>${chi(r)}</p>
      <p>maggiorenne e capace di intendere e di volere, dopo aver acquisito adeguate informazioni mediche sulle conseguenze delle proprie scelte, in previsione di un'eventuale futura incapacità di autodeterminarsi,</p>
      <p>DICHIARA</p>
      <p>le seguenti volontà in materia di trattamenti sanitari, per il caso in cui si trovi in una condizione in cui non possa più esprimerle:</p>
      <ul>${righe}</ul>
      <p>Chiede in ogni caso un'appropriata terapia del dolore e le cure palliative (art. 2, L. 219/2017).</p>
      <p>Altre volontà: ${r.altre_volonta ? a_capo(r.altre_volonta) : vuoto('facoltative')}</p>
      <p>FIDUCIARIO: ${r.fiduciario_nome ? `${esc(r.fiduciario_nome)}, ${v(r.fiduciario_recapito, 'data e luogo di nascita, recapito')}` : vuoto('nome, data e luogo di nascita, recapito del fiduciario, oppure «nessuno»')}.</p>
      <p>${vuoto('Acconsento / non acconsento')} alla trasmissione di copia delle presenti DAT alla Banca dati nazionale istituita presso il Ministero della salute (art. 1, comma 418, L. 205/2017).</p>
      ${firma(r)}
      <p>Accettazione del fiduciario (art. 4, comma 2, L. 219/2017): accetto la nomina e ricevo copia delle DAT.</p>
      <p class="destra">${r.fiduciario_nome ? esc(r.fiduciario_nome) : vuoto('nome del fiduciario')}<br>${vuoto('firma del fiduciario')}</p>
      <p><small>Da consegnare di persona all'ufficio dello stato civile del Comune di residenza, oppure da far ricevere o autenticare a un notaio. Esente da bollo e da ogni tributo (art. 4, comma 6, L. 219/2017).</small></p>`;
  }
  return '';
}

export { FONTI };
