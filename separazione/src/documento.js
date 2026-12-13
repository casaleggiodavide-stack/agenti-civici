// La traccia di «Separazione e divorzio»: la richiesta di appuntamento all'ufficio di stato
// civile del Comune per l'accordo dell'art. 12 del d.l. 132/2014. I campi mancanti restano
// evidenziati. La lettera è delle persone che la firmano: non porta il nome del sito.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t || 'data'));

const COSA = {
  inizio: ['separazione personale', 'un accordo di separazione personale'],
  separati: ['divorzio', 'un accordo di scioglimento o di cessazione degli effetti civili del matrimonio'],
  modifica: ['modifica delle condizioni', 'un accordo di modifica delle condizioni di separazione o di divorzio'],
  unione: ['scioglimento dell\'unione civile', 'un accordo di scioglimento dell\'unione civile'],
};

const chiave = (r) => (r.legame === 'unione_civile' ? 'unione' : COSA[r.fase] ? r.fase : 'inizio');

export const TITOLO = 'La richiesta di appuntamento all\'ufficio di stato civile';

export function oggetto(r = {}) {
  return `Richiesta di appuntamento per ${COSA[chiave(r)][0]} davanti all'ufficiale dello stato civile (art. 12 d.l. 132/2014)`;
}

/** La richiesta in HTML, pronta da completare e firmare da tutti e due. */
export function lettera(r = {}) {
  const [, accordo] = COSA[chiave(r)];
  const unione = r.legame === 'unione_civile';
  const motivo = r.competenza === 'atto'
    ? `presso il quale è iscritto o trascritto l'atto di ${unione ? 'unione civile' : 'matrimonio'}`
    : r.competenza === 'residenza' ? 'nel quale risiede almeno uno dei richiedenti' : vuoto('nel quale risiede uno dei richiedenti / presso il quale è iscritto il matrimonio');
  return `<p class="destra">Al Comune di ${v(r.comune_ufficio, 'Comune')}<br>Ufficio di stato civile</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r))}</p>
    <p>I sottoscritti ${v(r.nome, 'nome e cognome')} e ${v(r.nome_altro, 'nome e cognome')}, ${unione ? 'uniti civilmente' : 'coniugati'} il ${giorno(r.data_unione, 'data')} a ${v(r.luogo_unione, 'Comune')},</p>
    <p>chiedono un appuntamento per concludere davanti all'ufficiale dello stato civile ${esc(accordo)}, ai sensi dell'art. 12 del decreto-legge 12 settembre 2014, n. 132${unione ? ' e dell\'art. 1, comma 25, della legge 20 maggio 2016, n. 76' : ''}, presso questo Comune, ${motivo}.</p>
    <p>A tal fine dichiarano che:</p>
    <ul>
      <li>non hanno figli in comune minorenni, maggiorenni incapaci o portatori di handicap grave ai sensi dell'art. 3, comma 3, della legge 104/1992, né maggiorenni economicamente non autosufficienti;</li>
      <li>l'accordo non conterrà patti di trasferimento patrimoniale;</li>
      <li>${r.avvocato === true ? 'si faranno assistere da un avvocato' : r.avvocato === false ? 'si presenteranno senza avvocato' : vuoto('si faranno assistere da un avvocato / si presenteranno senza avvocato')}.</li>
    </ul>
    <p>Chiedono di sapere quali documenti portare, l'importo del diritto fisso e le modalità di pagamento.</p>
    <p>Recapito per la risposta: ${v(r.recapito, 'email o telefono')}.</p>
    <p>${vuoto('luogo')}, ${vuoto('data')}</p>
    <p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>
    <p class="destra">${v(r.nome_altro, 'nome e cognome')}<br>${vuoto('firma')}</p>
    <p><small>Allegati: copia dei documenti d'identità di entrambi.</small></p>`;
}
