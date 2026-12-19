// Le lettere di «SPID, CIE e PEC: quale mi serve»: disconoscimento di uno SPID, reclamo al gestore,
// segnalazione al difensore civico per il digitale. Da completare e firmare: i campi mancanti restano
// evidenziati. Nessun dato lascia il dispositivo; le lettere non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { GESTORI, CESSATI } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const righe = (x, t) => (x ? esc(x).replace(/\n/g, '<br>') : vuoto(t));
const societa = (r) => {
  const g = GESTORI.find((x) => x.id === r.gestore);
  if (g) return `${esc(g.societa)} (${esc(g.nome)})`;
  const c = CESSATI.find((x) => x.id === r.gestore);
  return c ? esc(c.nome) : vuoto('nome del gestore SPID');
};

export const TITOLI = {
  disconoscimento: 'Disconoscimento e revoca dello SPID',
  reclamo: 'Reclamo al gestore SPID',
  difensore: 'Segnalazione al difensore civico per il digitale',
};
/** A chi va, in parole semplici. */
export const DESTINATARI = {
  disconoscimento: 'Mandala per PEC o raccomandata al gestore che ha rilasciato lo SPID: l\'indirizzo è nella pagina «contatti» o nel manuale operativo del suo sito. Allega la copia del documento e, appena ce l\'hai, la denuncia.',
  reclamo: 'Mandalo alla PEC o al modulo reclami del gestore: l\'indirizzo è nella carta dei servizi sul suo sito. Conserva la ricevuta.',
  difensore: 'Mandala per PEC a protocollo@pec.agid.gov.it, una per ogni ente, con le schermate e la copia del documento se non firmi digitalmente.',
};
/** L'indirizzo per il programma di posta, quando è ufficiale e unico. */
export const INDIRIZZO = { difensore: 'protocollo@pec.agid.gov.it' };

export function oggetto(tipo, r = {}) {
  if (tipo === 'difensore') return 'Segnalazione ai sensi dell\'art. 17, comma 1-quater, del d.lgs. 82/2005';
  if (tipo === 'reclamo') return 'Reclamo sul servizio SPID';
  return r.clonato_cosa === 'usato' ? 'Uso abusivo della mia identità SPID: richiesta di sospensione immediata e revoca' : 'Disconoscimento di identità SPID: richiesta di sospensione immediata e revoca';
}

const mittente = (r, cf = true) => `<p>${v(r.nome, 'nome e cognome')}, nato/a a ${v(r.nascita, 'luogo e data di nascita')}${cf ? `, codice fiscale ${v(r.cf, 'codice fiscale')}` : ''}<br>Recapito per la risposta: ${v(r.recapito, 'PEC, email o indirizzo')}</p>`;
const firma = (r, allegati) => `
    <p>${v(r.luogo_firma, 'luogo')}, ${vuoto('data')}</p>
    <p class="destra">Firma<br>${vuoto('firma')}</p>
    <p class="nota-doc">Allegati: ${allegati}</p>`;

function disconoscimento(r) {
  const usato = r.clonato_cosa === 'usato';
  return `
    <p class="destra">A ${societa(r)}<br>e, per conoscenza, all'Agenzia per l'Italia digitale (protocollo@pec.agid.gov.it)</p>
    ${mittente(r)}
    <p><b>Oggetto: ${esc(oggetto('disconoscimento', r))}</b></p>
    <p>${usato
      ? 'La mia identità digitale SPID rilasciata da voi è stata usata da altri senza il mio consenso.'
      : 'Risulta attiva presso di voi un\'identità digitale SPID a mio nome che <b>non ho mai chiesto</b>. Disconosco la richiesta, il riconoscimento e ogni firma o documento presentato a mio nome per ottenerla.'}</p>
    <p><b>I fatti.</b> ${righe(r.fatti, 'cosa è successo e quando te ne sei accorto')}</p>
    <p><b>Chiedo:</b></p>
    <ol>
      <li>la <b>sospensione immediata</b> dell'identità digitale e la conferma scritta che avete ricevuto questa richiesta (art. 9, commi 1 e 2, D.P.C.M. 24 ottobre 2014);</li>
      <li>la <b>revoca definitiva</b> appena ricevuta la copia della denuncia, che allego o vi mando entro i 30 giorni della sospensione (art. 9, comma 3);</li>
      <li>la <b>conservazione</b> di tutti i documenti e le registrazioni relativi al rilascio e all'uso dell'identità, anche per l'autorità giudiziaria (art. 7, commi 5 e 8);</li>
      <li>entro un mese, <b>copia dei miei dati</b> (art. 15 del Regolamento UE 2016/679): data e modo del riconoscimento, documenti presentati, email e cellulare associati, servizi in cui l'identità è stata usata, con data e ora;</li>
      <li>che l'aggiornamento arrivi anche all'Anagrafe nazionale (art. 3-ter del d.lgs. 82/2005).</li>
    </ol>
    <p>Se non avrò risposta mi rivolgerò all'Agenzia per l'Italia digitale e al Garante per la protezione dei dati personali. Mi riservo ogni azione per i danni.</p>
    ${firma(r, 'copia del documento d\'identità; copia della denuncia; messaggi ricevuti.')}`;
}

const MOTIVI = {
  numero: ['Ho chiesto di cambiare il cellulare o l\'email associati al mio SPID e la modifica non è stata fatta.', 'di modificare subito i miei recapiti, gratis, come prevede l\'art. 8, comma 2, del D.P.C.M. 24 ottobre 2014, e di dirmi per scritto come devo farmi riconoscere se non ho più il vecchio numero'],
  accesso: ['Non riesco più a usare il mio SPID e l\'assistenza non ha risolto il problema.', 'di ripristinare l\'accesso, o di dirmi per scritto il motivo del blocco e cosa devo fare'],
  revoca: ['Ho chiesto la sospensione o la revoca del mio SPID e non è stata fatta.', 'di sospendere o revocare subito l\'identità, gratis, come prevedono gli artt. 8, comma 2, e 9 del D.P.C.M. 24 ottobre 2014, e di confermarlo per scritto con la data'],
  costo: ['Mi è stato chiesto un pagamento per il mio SPID di cui non ero stato avvisato.', 'di indicare la clausola del contratto e la data in cui mi avete avvisato del costo e, se l\'avviso non c\'è stato, di annullare la richiesta e restituire quanto ho pagato'],
  chiusura: ['Il servizio SPID è stato chiuso senza che io ricevessi l\'avviso nei tempi previsti.', 'copia dell\'avviso inviato almeno 60 giorni prima della chiusura e delle indicazioni sul gestore sostitutivo (art. 12, comma 1, del D.P.C.M. 24 ottobre 2014, come modificato dal D.P.C.M. 19 ottobre 2021)'],
};

function reclamo(r) {
  const m = MOTIVI[r.motivo_reclamo];
  return `
    <p class="destra">A ${societa(r)}<br>Ufficio reclami</p>
    ${mittente(r)}
    <p><b>Oggetto: ${esc(oggetto('reclamo'))}</b></p>
    <p>${m ? esc(m[0]) : vuoto('motivo del reclamo: sceglilo nelle domande')}</p>
    <p><b>I fatti.</b> ${righe(r.fatti, 'cosa è successo, con le date e i numeri delle richieste di assistenza')}</p>
    <p>Chiedo ${m ? esc(m[1]) : vuoto('cosa chiedi')}.</p>
    <p>Chiedo una risposta scritta nei tempi indicati nella vostra carta dei servizi. In mancanza segnalerò il caso all'Agenzia per l'Italia digitale, che vigila sui gestori dell'identità digitale.</p>
    ${firma(r, 'copia del documento d\'identità; copia delle richieste già inviate.')}`;
}

const ACCETTA_TESTO = {
  solo_spid: 'consente l\'accesso solo con SPID e non con la carta d\'identità elettronica',
  solo_cie: 'consente l\'accesso solo con la carta d\'identità elettronica e non con SPID',
  credenziali: 'consente l\'accesso solo con credenziali proprie e non con SPID né con la carta d\'identità elettronica',
};

function difensore(r) {
  return `
    <p class="destra">All'Agenzia per l'Italia digitale<br>Difensore civico per il digitale<br>protocollo@pec.agid.gov.it</p>
    ${mittente(r, false)}
    <p><b>Oggetto: ${esc(oggetto('difensore'))}</b></p>
    <p>Segnalo che ${v(r.ente, 'nome dell\'ente')}, per il servizio online ${v(r.servizio, 'nome del servizio e indirizzo della pagina')}, ${ACCETTA_TESTO[r.accetta] || vuoto('cosa accetta')}.</p>
    <p><b>I fatti.</b> ${righe(r.fatti, 'quando hai provato a entrare, cosa è comparso, se hai già scritto all\'ente e cosa ha risposto')}</p>
    ${r.ente_tipo === 'servizio'
      ? '<p>L\'ente è un gestore di servizi pubblici o una società a controllo pubblico (art. 2, comma 2, lettere b e c, del d.lgs. 82/2005). Chiedo di verificare se è già tenuto a usare SPID e la carta d\'identità elettronica ai sensi dell\'art. 64, comma 3-bis.</p>'
      : '<p>A mio avviso il comportamento è in contrasto con l\'art. 64, commi 2-quater e 3-bis, del d.lgs. 82/2005, per cui l\'accesso dei cittadini ai servizi in rete delle pubbliche amministrazioni avviene con SPID e con la carta d\'identità elettronica, e con l\'art. 3-bis, comma 01, che riconosce il diritto di accedere con la propria identità digitale.</p>'}
    <p>Chiedo di verificare la segnalazione e, se fondata, di trasmetterla per l'esercizio dei poteri previsti dall'art. 18-bis. Chiedo di essere informato/a dell'esito.</p>
    ${firma(r, 'schermate della pagina di accesso con la data; corrispondenza con l\'ente; copia del documento d\'identità.')}`;
}

const LETTERE = { disconoscimento, reclamo, difensore };
/** Il testo della lettera in HTML. */
export const lettera = (tipo, r = {}) => LETTERE[tipo](r);
