// Le lettere di «Infortunio sul lavoro e malattia professionale»: comunicazione dell'infortunio (o della
// malattia) al datore di lavoro, richiesta all'INAIL della copia del fascicolo, opposizione all'INAIL
// (art. 104 d.P.R. 1124/1965). I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo; le lettere non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ')) : vuoto(t));
const righe = (t) => esc(t).replace(/\n/g, '<br>');
const oggiIt = () => new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

export const TITOLI = {
  avviso: 'La comunicazione al datore di lavoro',
  atti: 'La richiesta del fascicolo all\'INAIL',
  opposizione: 'L\'opposizione all\'INAIL',
};

const all = (r) => (r.tipo_evento === 'malattia' ? 'alla malattia professionale' : r.tipo_evento === 'itinere' ? 'all\'infortunio in itinere' : 'all\'infortunio sul lavoro');
const evento = (r) => (r.tipo_evento === 'malattia' ? 'malattia professionale' : r.tipo_evento === 'itinere' ? 'infortunio in itinere' : 'infortunio sul lavoro');

export function oggetto(tipo, r) {
  const quando = r.data_evento && data(r.data_evento) ? data(r.data_evento).toLocaleDateString('it-IT', { timeZone: 'UTC' }) : '...';
  const caso = r.numero_caso ? ` - caso n. ${r.numero_caso}` : '';
  if (tipo === 'avviso') return `Comunicazione di ${evento(r)} del ${quando}`;
  if (tipo === 'atti') return `Richiesta di accesso ai documenti - ${evento(r)} del ${quando}${caso}`;
  return `Opposizione ai sensi dell'art. 104 del d.P.R. 1124/1965 - ${evento(r)} del ${quando}${caso}`;
}

/** A chi va la lettera: { nome, recapito } */
export function destinatario(tipo, r) {
  if (tipo === 'avviso') return { nome: r.destinatario || null, recapito: null };
  return { nome: r.sede_inail || null, recapito: (r.sede_inail || '').match(/[\w.+-]+@[\w.-]+/)?.[0] || null };
}

const firma = (r) => `<p>${v(r.luogo_firma, 'luogo')}, ${esc(oggiIt())}</p><p class="destra">Firma<br><br>${v(r.nome, 'nome e cognome')}</p>`;
const mittente = (r) => `<p>${v(r.nome, 'nome e cognome')}<br>codice fiscale ${vuoto('codice fiscale')}<br>${v(r.recapito, 'indirizzo, PEC o email')}</p>`;

function avviso(r) {
  const mp = r.tipo_evento === 'malattia';
  return `${mittente(r)}
<p class="destra">Spett.le ${v(r.destinatario, r.chi === 'studente' ? 'nome e indirizzo della scuola' : 'nome e indirizzo di chi ti ha assunto')}</p>
<p><b>Oggetto: ${esc(oggetto('avviso', r))}</b></p>
<p>Con questa lettera vi comunico, ai sensi dell'art. 52 del d.P.R. 30 giugno 1965, n. 1124, ${mp ? `di essere affetto da una malattia che ritengo di origine professionale, manifestatasi il ${giorno(r.data_evento, 'data')}` : `di aver subito un ${r.tipo_evento === 'itinere' ? 'infortunio nel normale percorso tra l\'abitazione e il luogo di lavoro' : 'infortunio sul lavoro'} il giorno ${giorno(r.data_evento, 'data')}`}.</p>
<p>${r.dinamica ? `Come è avvenuto: ${righe(r.dinamica)}` : vuoto('come, dove e a che ora è successo')}</p>
<p>Il certificato medico è stato trasmesso all'INAIL per via telematica. Riferimenti: numero ${v(r.numero_certificato, 'numero del certificato')}, rilasciato il ${vuoto('data del certificato')}${r.prognosi_giorni ? `, prognosi di ${esc(String(r.prognosi_giorni))} giorni` : `, prognosi di ${vuoto('giorni')} giorni`}.</p>
<p>Vi chiedo di inoltrare la denuncia all'INAIL nei termini dell'art. 53 del d.P.R. 1124/1965 (${mp ? 'cinque giorni' : 'due giorni'} dalla ricezione di questa comunicazione) e di trasmettermene copia${r.chi === 'domestico' ? ', con la retribuzione dei primi tre giorni di assenza prevista dall\'art. 29 del contratto collettivo del lavoro domestico' : ''}.</p>
<p>Distinti saluti.</p>
${firma(r)}`;
}

function atti(r) {
  return `${mittente(r)}
<p class="destra">Spett.le INAIL<br>${v(r.sede_inail, 'sede INAIL del tuo domicilio e PEC')}</p>
<p><b>Oggetto: ${esc(oggetto('atti', r))}</b></p>
<p>Il/la sottoscritto/a, interessato in quanto assicurato titolare della pratica di ${esc(evento(r))} del ${giorno(r.data_evento, 'data')}${r.numero_caso ? `, caso n. ${esc(r.numero_caso)}` : ''}, chiede ai sensi degli artt. 22 e seguenti della legge 7 agosto 1990, n. 241 di prendere visione e di avere copia dei seguenti documenti:</p>
<ul><li>la denuncia ${r.tipo_evento === 'malattia' ? 'di malattia professionale' : 'di infortunio'} presentata dal datore di lavoro e la data in cui è arrivata;</li><li>i certificati medici ricevuti;</li><li>i verbali delle visite mediche e degli accertamenti dell'Istituto, con le relazioni medico-legali;</li><li>gli atti istruttori (dichiarazioni, inchieste, richieste di notizie) e i provvedimenti adottati, con la loro motivazione.</li></ul>
<p>Motivo della richiesta: verificare la correttezza della pratica e tutelare i miei diritti alle prestazioni, anche in vista di un'eventuale opposizione ai sensi dell'art. 104 del d.P.R. 1124/1965.</p>
<p>Chiedo di ricevere i documenti all'indirizzo ${v(r.recapito, 'PEC o email')}. Allego copia del documento d'identità.</p>
<p>Distinti saluti.</p>
${firma(r)}`;
}

function opposizione(r) {
  const testo = {
    respinto: 'con cui l\'Istituto ha ritenuto di non essere obbligato a liquidare le prestazioni, non riconoscendo l\'evento come ' + evento(r),
    fine_temporanea: 'con cui l\'Istituto ha fissato la data di cessazione dell\'indennità per inabilità temporanea assoluta',
    postumi: `con cui l'Istituto ha valutato il danno biologico permanente nella misura del ${r.grado !== undefined && r.grado !== '' ? esc(String(r.grado)) + '%' : vuoto('percentuale')}`,
  }[r.decisione] || vuoto('che cosa ha deciso l\'INAIL');
  return `${mittente(r)}
<p class="destra">Spett.le INAIL<br>${v(r.sede_inail, 'sede INAIL del tuo domicilio e PEC')}</p>
<p><b>Oggetto: ${esc(oggetto('opposizione', r))}</b></p>
<p>Il/la sottoscritto/a, in relazione ${esc(all(r))} del ${giorno(r.data_evento, 'data')}${r.numero_caso ? `, caso n. ${esc(r.numero_caso)}` : ''}, propone opposizione ai sensi dell'art. 104 del d.P.R. 30 giugno 1965, n. 1124 contro il provvedimento ricevuto il ${giorno(r.data_decisione, 'data di ricevimento')}, ${testo}.</p>
<p>Motivi: ${r.motivi ? righe(r.motivi) : vuoto('perché non sei d\'accordo, in modo concreto')}</p>
${r.decisione === 'postumi' ? `<p>Ritengo che il grado di menomazione dell'integrità psicofisica debba essere valutato almeno nella misura del ${r.grado_giusto ? esc(String(r.grado_giusto)) + '%' : vuoto('percentuale indicata dal tuo medico')}, come risulta dal certificato medico allegato.</p>` : ''}
${r.decisione === 'fine_temporanea' ? `<p>Ritengo che l'inabilità temporanea assoluta sia proseguita almeno fino al ${giorno(r.fine_inabilita, 'data')}, come risulta dal certificato medico allegato.</p>` : ''}
<p>Chiedo pertanto il riesame del provvedimento e, se necessario, la visita collegiale con la partecipazione di un medico di mia fiducia.</p>
<p>Allego: certificato medico con gli elementi che giustificano la domanda; copia del provvedimento; copia del documento d'identità.</p>
<p>Distinti saluti.</p>
${firma(r)}`;
}

export function lettera(tipo, r) {
  if (tipo === 'atti') return atti(r);
  if (tipo === 'opposizione') return opposizione(r);
  return avviso(r);
}
