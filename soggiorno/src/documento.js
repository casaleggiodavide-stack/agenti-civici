// Le lettere di «Permesso di soggiorno e cittadinanza»: il sollecito all'ufficio dopo il termine
// del procedimento e la richiesta di accesso agli atti della propria pratica.
// I campi mancanti restano evidenziati. Le lettere sono della persona: non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { PRATICHE, prefetturaDi } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t || 'data'));

export const TITOLI = {
  sollecito: 'Il sollecito all\'ufficio',
  accesso: 'La richiesta di accesso agli atti della pratica',
};

/** Le norme sul termine, per pratica. */
const NORMA = {
  rinnovo: 'l\'art. 5, comma 9, del d.lgs. 286/1998 fissa in novanta giorni il termine per il rilascio, il rinnovo o la conversione del permesso di soggiorno',
  lungo: 'l\'art. 9, comma 2, del d.lgs. 286/1998 fissa in novanta giorni il termine per il rilascio del permesso di soggiorno UE per soggiornanti di lungo periodo',
  ricongiungimento: 'l\'art. 29, comma 8, del d.lgs. 286/1998 fissa il termine per il rilascio del nulla osta al ricongiungimento familiare',
  cittadinanza_residenza: 'l\'art. 9-ter della legge 91/1992 fissa il termine di definizione del procedimento di concessione della cittadinanza',
  cittadinanza_matrimonio: 'l\'art. 9-ter della legge 91/1992 fissa il termine di definizione del procedimento di acquisto della cittadinanza per matrimonio',
};

/** Destinatario: Prefettura (con la PEC da IndicePA) o Questura. */
export function destinatario(r = {}) {
  const p = prefetturaDi(r.provincia);
  const questura = ['rinnovo', 'lungo'].includes(r.pratica);
  if (questura) return { nome: p ? `Questura di ${p.citta} – Ufficio immigrazione` : '', pec: '', indirizzo: '' };
  const ufficio = r.pratica === 'ricongiungimento' ? 'Sportello unico per l\'immigrazione' : 'Area cittadinanza';
  return { nome: p ? `${p.nome} – ${ufficio}` : '', pec: p?.pec || '', indirizzo: p?.indirizzo || '' };
}

export function oggetto(tipo, r = {}) {
  const pr = PRATICHE[r.pratica] ? PRATICHE[r.pratica].replace(/ \(.*\)$/, '').toLowerCase() : 'domanda';
  const rif = r.riferimento ? ` n. ${r.riferimento}` : '';
  if (tipo === 'accesso') return `Richiesta di accesso agli atti della pratica${rif} (${pr})`;
  return `Sollecito di conclusione del procedimento${rif} (${pr})`;
}

function intestazione(tipo, r) {
  const d = destinatario(r);
  return `<p class="destra">Spett.le ${d.nome ? esc(d.nome) : vuoto('ufficio destinatario')}<br>${d.indirizzo ? esc(d.indirizzo) + '<br>' : ''}${d.pec ? `PEC ${esc(d.pec)}` : vuoto('indirizzo o PEC dell\'ufficio')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(tipo, r))}</p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, nato/a ${v(r.nascita, 'data e luogo di nascita')}, residente in ${v(r.indirizzo, 'indirizzo')},</p>`;
}

const chiusura = (r, allegati) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p>
  <p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>
  <p><small>Allegati: ${allegati.join('; ')}.</small></p>`;

function sollecito(r, esito) {
  const p = esito?.pratica;
  const termine = p?.termine;
  return `${intestazione('sollecito', r)}
    <p>premesso che in data ${giorno(r.data_domanda || r.data_ricevuta, 'data della domanda')} ha presentato ${PRATICHE[r.pratica] ? `domanda di ${esc(PRATICHE[r.pratica].replace(/ \(.*\)$/, '').toLowerCase())}` : vuoto('tipo di domanda')}${r.riferimento ? `, pratica n. ${esc(r.riferimento)}` : ''};</p>
    <p>considerato che ${esc(NORMA[r.pratica] || 'la legge fissa un termine per la conclusione del procedimento')} e che tale termine è scaduto il ${giorno(termine, 'data di scadenza del termine')} senza che sia stato adottato un provvedimento;</p>
    <p>visto l'art. 2 della legge 241/1990, secondo cui la pubblica amministrazione ha il dovere di concludere il procedimento con un provvedimento espresso entro il termine previsto,</p>
    <p><b>sollecita</b> la conclusione del procedimento e chiede di conoscere lo stato della pratica, l'ufficio e il responsabile del procedimento, e l'eventuale documentazione mancante, così da poterla integrare subito.</p>
    <p>Si riserva, in mancanza di risposta, di rivolgersi al titolare del potere sostitutivo ai sensi dell'art. 2, comma 9-bis, della legge 241/1990 e di tutelare i propri diritti davanti al giudice amministrativo ai sensi dell'art. 31 del d.lgs. 104/2010.</p>
    <p>Chiede che ogni comunicazione sia inviata a ${v(r.recapito, 'email o PEC')}.</p>
    ${chiusura(r, ['copia della ricevuta della domanda', 'copia del documento d\'identità o del permesso di soggiorno'])}`;
}

function accesso(r) {
  return `${intestazione('accesso', r)}
    <p>titolare della ${PRATICHE[r.pratica] ? `domanda di ${esc(PRATICHE[r.pratica].replace(/ \(.*\)$/, '').toLowerCase())}` : vuoto('tipo di domanda')} presentata il ${giorno(r.data_domanda || r.data_ricevuta, 'data della domanda')}${r.riferimento ? `, pratica n. ${esc(r.riferimento)}` : ''},</p>
    <p>ai sensi degli artt. 22 e seguenti della legge 241/1990, in quanto diretto interessato,</p>
    <p><b>chiede</b> di prendere visione ed estrarre copia, anche in formato elettronico, degli atti e dei documenti del procedimento: la domanda con gli allegati come registrati dall'ufficio, i pareri e le comunicazioni di altri uffici, le richieste di integrazione, gli eventuali preavvisi di rigetto e ogni altro atto istruttorio, con l'indicazione dello stato della pratica e del responsabile del procedimento.</p>
    <p>Motivo della richiesta: conoscere lo stato della propria pratica e tutelare i propri interessi.</p>
    <p>Chiede che la risposta sia inviata a ${v(r.recapito, 'email o PEC')}. Ricorda che, decorsi trenta giorni senza risposta, la richiesta si intende respinta (art. 25, comma 4, legge 241/1990).</p>
    ${chiusura(r, ['copia del documento d\'identità o del permesso di soggiorno'])}`;
}

/** La lettera in HTML, pronta da completare e firmare. tipo: 'sollecito' | 'accesso'. */
export function lettera(tipo, r = {}, esito = null) {
  if (tipo === 'sollecito') return sollecito(r, esito);
  if (tipo === 'accesso') return accesso(r);
  return '';
}
