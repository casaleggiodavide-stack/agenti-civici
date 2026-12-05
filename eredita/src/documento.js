// Le lettere di «Un'eredità: cosa fare e entro quando»: comunicazione del decesso alla banca
// con la richiesta dei saldi e dei documenti, e la dichiarazione che non c'è obbligo di
// presentare la dichiarazione di successione. I campi mancanti restano evidenziati.
// Le lettere sono della persona: non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { LEGAMI } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t || 'data'));
const QUALITA = { coniuge: 'coniuge', figlio: 'figlio/a', nipote_retta: 'nipote', genitore: 'genitore', fratello: 'fratello/sorella', parente: 'parente', altro: 'chiamato/a all\'eredità' };

export const TITOLI = {
  banca: 'La lettera alla banca o alle Poste',
  esonero: 'La dichiarazione per la banca: niente obbligo di dichiarazione di successione',
};

export function oggetto(tipo, r) {
  const chi = r.defunto ? ` di ${r.defunto}` : '';
  if (tipo === 'esonero') return `Successione${chi}: dichiarazione di inesistenza dell'obbligo di presentare la dichiarazione di successione`;
  return `Decesso del cliente${chi}: comunicazione e richiesta di informazioni sui rapporti`;
}

function intestazione(tipo, r) {
  return `<p class="destra">Spett.le ${v(r.banca, 'nome della banca o di Poste Italiane')}<br>${v(r.banca_recapito, 'filiale, indirizzo o PEC')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(tipo, r))}</p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${v(r.codice_fiscale, 'codice fiscale')}, residente in ${v(r.indirizzo, 'indirizzo')}, in qualità di ${esc(QUALITA[r.legame] || 'chiamato/a all\'eredità')} e chiamato/a all'eredità di ${v(r.defunto, 'nome e cognome di chi è morto')}, codice fiscale ${v(r.defunto_cf, 'codice fiscale di chi è morto')}, deceduto/a il ${giorno(r.data_decesso, 'data del decesso')},</p>`;
}

const chiusura = (r, allegati) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p>
  <p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>
  <p><small>Allegati: ${allegati.join('; ')}.</small></p>`;

function banca(r) {
  return `${intestazione('banca', r)}
    <p>comunica il decesso e chiede, ai sensi dell'art. 119, comma 4, del d.lgs. 385/1993 (Testo unico bancario), di ricevere${r.recapito ? ` all'indirizzo ${esc(r.recapito)}` : ''}:</p>
    <ol>
      <li>l'elenco di tutti i rapporti intestati o cointestati a ${v(r.defunto, 'nome di chi è morto')} alla data del decesso: conti correnti, libretti, depositi titoli, carte, finanziamenti, cassette di sicurezza, polizze collocate dalla banca;</li>
      <li>il saldo di ciascun rapporto e il controvalore dei titoli alla data del decesso, con l'indicazione degli eventuali titoli di Stato, da usare per la dichiarazione di successione;</li>
      <li>l'indicazione di eventuali debiti, garanzie o fideiussioni prestate a favore di terzi;</li>
      <li>copia degli estratti conto degli ultimi ${vuoto('numero')} anni (al massimo dieci).</li>
    </ol>
    <p>Chiede inoltre di sospendere gli addebiti non dovuti dopo la data del decesso e di indicare quali documenti servono per lo svincolo delle somme agli eredi, nei limiti dell'art. 48 del d.lgs. 346/1990.</p>
    <p>La presente richiesta non costituisce accettazione dell'eredità: è un atto di sola informazione e conservazione dei beni (art. 460 del codice civile).</p>
    ${chiusura(r, ['certificato di morte', 'copia del documento d\'identità del/la sottoscritto/a'])}`;
}

function esonero(r) {
  return `${intestazione('esonero', r)}
    <p>dichiara che per la successione indicata non vi è obbligo di presentare la dichiarazione di successione, ai sensi dell'art. 28, comma 7, del d.lgs. 346/1990, perché:</p>
    <ul>
      <li>l'eredità è devoluta al coniuge e/o ai parenti in linea retta di chi è morto;</li>
      <li>l'attivo ereditario ha un valore non superiore a 100.000 euro;</li>
      <li>l'attivo ereditario non comprende beni immobili o diritti reali immobiliari.</li>
    </ul>
    <p>Gli eredi sono: ${vuoto('nome, cognome, codice fiscale e legame di ciascun erede')}.</p>
    <p>Rilascia la presente dichiarazione ai fini dell'art. 48, comma 3, del d.lgs. 346/1990, consapevole che se, per sopravvenienze ereditarie, le condizioni indicate vengono meno, la dichiarazione di successione andrà presentata.</p>
    <p>Chiede pertanto la liquidazione delle somme spettanti agli eredi secondo le rispettive quote, sul conto ${vuoto('IBAN del conto di accredito')}.</p>
    ${chiusura(r, ['certificato di morte', 'copia dei documenti d\'identità degli eredi'])}`;
}

/** La lettera in HTML, pronta da completare e firmare. tipo: 'banca' | 'esonero'. */
export function lettera(tipo, r = {}) {
  if (tipo === 'banca') return banca(r);
  if (tipo === 'esonero') return esonero(r);
  return '';
}

export { LEGAMI };
