// Le lettere di «TFR: in azienda o nel fondo pensione». I campi mancanti restano evidenziati.
// Nessun dato lascia il dispositivo: la lettera la firma e la manda la persona.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { FONTI } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t = 'data') => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const ESPOSTO = FONTI.regole.esposto;

const OGGETTI = {
  richiesta_datore: 'Richiesta del modulo e delle informazioni sulla destinazione del TFR (art. 8 d.lgs. 252/2005)',
  comunica_scelta: 'Scelta sulla destinazione del TFR (art. 8 d.lgs. 252/2005)',
  trasferimento: 'Richiesta di trasferimento della posizione individuale (art. 14 d.lgs. 252/2005)',
  sollecito_datore: 'Richiesta di versamento del TFR e dei contributi al fondo pensione',
};
const TITOLI = {
  richiesta_datore: 'Richiesta al datore di modulo e informazioni',
  comunica_scelta: 'Lettera che accompagna il modulo',
  trasferimento: 'Trasferimento a un altro fondo',
  reclamo: 'Reclamo al fondo pensione',
  sollecito_datore: 'Richiesta al datore di versare al fondo',
  esposto: 'Esposto alla COVIP',
};
const MOTIVI = {
  fondo_tace: 'mancata o inadeguata risposta alle richieste dell\'iscritto',
  fondo_ritardo: 'ritardo nell\'esecuzione di una richiesta dell\'iscritto',
  fondo_errore: 'errori nella posizione individuale',
  trasferimento: 'ritardo nel trasferimento della posizione individuale (art. 14, comma 8, d.lgs. 252/2005)',
};

export const titolo = (esito) => TITOLI[esito.documento?.tipo] || 'La lettera';

export function oggetto(r, esito) {
  const d = esito.documento || {};
  if (d.tipo === 'reclamo') return `Reclamo: ${MOTIVI[d.motivo] || MOTIVI.fondo_tace}`;
  if (d.tipo === 'esposto') return `Esposto nei confronti del fondo pensione ${r.fondo || '…'}, iscritto all'Albo COVIP con il n. ${r.albo || '…'}`;
  return OGGETTI[d.tipo] || 'Comunicazione';
}

export function destinatario(r, esito) {
  const t = esito.documento?.tipo;
  if (t === 'esposto') return { nome: 'COVIP - Commissione di vigilanza sui fondi pensione', recapito: ESPOSTO.pec, indirizzo: ESPOSTO.indirizzo };
  if (t === 'trasferimento' || t === 'reclamo') return { nome: r.fondo || null, recapito: r.pec_fondo || null, fondo: true };
  return { nome: r.datore || null, recapito: r.pec_datore || null };
}

function testa(r, esito) {
  const d = destinatario(r, esito);
  const dove = d.indirizzo
    ? `${esc(d.indirizzo)}<br>PEC: ${esc(d.recapito)}`
    : `PEC o indirizzo: ${d.recapito ? esc(d.recapito) : vuoto(d.fondo ? 'PEC o indirizzo del fondo' : 'PEC o indirizzo del datore')}`;
  return `<p class="destra">Spett.le ${d.nome ? esc(d.nome) : vuoto(d.fondo ? 'nome del fondo pensione' : 'nome del datore di lavoro')}<br>${dove}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, esito)).split('…').join(vuoto('da completare'))}</p>`;
}
const chi = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${vuoto('codice fiscale')}, residente in ${v(r.indirizzo, 'indirizzo')}, recapito per le comunicazioni ${v(r.recapito, 'PEC o email')}`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const iscritto = (r) => `iscritto/a al fondo pensione ${v(r.fondo, 'nome del fondo')}${r.albo ? ` (Albo COVIP n. ${esc(r.albo)})` : ''}, numero di posizione ${vuoto('numero di iscrizione al fondo')}`;

/** La dichiarazione sulla destinazione del TFR, secondo la scelta e le regole che valgono per la data di assunzione. */
function dichiarazione(r, decisione, nuovo) {
  if (decisione === 'azienda') return `di mantenere il TFR maturando secondo il regime dell'art. 2120 del codice civile${nuovo ? ', rinunciando all\'adesione automatica alla previdenza complementare' : ''}`;
  if (decisione === 'altro_fondo') return `di conferire il TFR maturando alla forma pensionistica complementare ${v(r.fondo_nuovo, 'nome del fondo scelto')}, adesione del ${vuoto('data di adesione')}${nuovo ? ', al posto di quella prevista dall\'adesione automatica' : ''}`;
  return 'di aderire alla forma pensionistica complementare prevista dal contratto collettivo applicato, conferendo il TFR maturando e i contributi nella misura prevista dagli accordi';
}

export function lettera(r, esito) {
  const d = esito.documento;
  if (!d) return '';
  const T = testa(r, esito), s = esito.scelta, nuovo = s?.regime === 'nuovo';
  const assunto = `, assunto/a alle vostre dipendenze dal ${giorno(r.data_assunzione, 'data di assunzione')},`;

  if (d.tipo === 'richiesta_datore') {
    return `${T}
      <p>${chi(r)}${assunto}</p>
      <p>CHIEDE</p>
      <ol>
        <li>il modulo per la scelta sulla destinazione del TFR${s?.modulo ? ` (modulo ${esc(s.modulo)})` : ''} e copia di ogni dichiarazione già resa su questo punto;</li>
        <li>quale forma pensionistica complementare prevedono i contratti e gli accordi collettivi, anche aziendali, applicati al rapporto di lavoro;</li>
        <li>la misura del contributo a carico del datore di lavoro e di quello a carico del lavoratore, e se è possibile aderire versando i soli contributi o una parte del TFR;</li>
        <li>dove viene destinato oggi il TFR maturando e, se sono già stati fatti versamenti a un fondo pensione, date e importi.</li>
      </ol>
      <p>${nuovo ? 'La richiesta è fatta ai sensi dell\'art. 8, commi 8 e 9-bis, del d.lgs. 252/2005, che prevedono l\'informativa del datore di lavoro al momento dell\'assunzione.' : 'La richiesta è fatta ai sensi dell\'art. 8 del d.lgs. 252/2005, sulle informazioni che il datore di lavoro deve dare per la scelta sul TFR.'}${s?.esito === 'termine' && !s.scaduto ? ` Il termine per la scelta scade il ${giorno(s.termine)}: chiede una risposta in tempo utile.` : ''}</p>
      ${firma(r)}`;
  }

  if (d.tipo === 'comunica_scelta') {
    return `${T}
      <p>${chi(r)}${assunto}</p>
      <p>DICHIARA</p>
      <p>${dichiarazione(r, d.decisione, nuovo)}, e consegna il modulo ${esc(d.modulo)} compilato e firmato.</p>
      <p>La scelta è comunicata entro il termine del ${giorno(s?.termine)}, ai sensi ${nuovo ? `dell'art. 8, ${s.prima ? 'comma 7-quater' : 'comma 9-bis'}, del d.lgs. 252/2005` : 'dell\'art. 8, comma 7, del d.lgs. 252/2005, nel testo applicabile alle assunzioni fino al 30 giugno 2026'}.</p>
      <p>Chiede di conservare la dichiarazione e di restituirne copia con data e firma per ricevuta.</p>
      <p>Allegato: modulo ${esc(d.modulo)}.</p>
      ${firma(r)}
      <p>Per ricevuta, il datore di lavoro: ${vuoto('data, timbro e firma')}</p>`;
  }

  if (d.tipo === 'trasferimento') {
    return `${T}
      <p>${chi(r)}, ${iscritto(r)}${d.cambio ? '' : `, al quale ha aderito il ${giorno(r.data_adesione, 'data di adesione')}`},</p>
      <p>CHIEDE</p>
      <p>il trasferimento dell'intera posizione individuale maturata alla forma pensionistica complementare ${v(r.fondo_nuovo, 'nome del nuovo fondo')}, ai sensi dell'art. 14, ${d.cambio ? 'comma 2, lettera a), del d.lgs. 252/2005, avendo cambiato attività lavorativa e perso i requisiti di partecipazione' : 'comma 6, del d.lgs. 252/2005, essendo trascorsi due anni dalla partecipazione'}.</p>
      <p>Ricorda che il trasferimento non è soggetto a oneri fiscali (comma 7) e che gli adempimenti vanno conclusi entro sei mesi (comma 8). Chiede la conferma della data di ricevimento, il conteggio della posizione trasferita con gli eventuali costi e la comunicazione al nuovo fondo degli anni di partecipazione maturati.</p>
      <p>Datore di lavoro attuale: ${v(r.datore, 'nome del datore di lavoro')}.</p>
      <p>Allegati: ${vuoto('documento d\'identità, modulo di trasferimento del nuovo fondo, copia dell\'adesione')}.</p>
      ${firma(r)}`;
  }

  if (d.tipo === 'sollecito_datore') {
    return `${T}
      <p>${chi(r)}, vostro/a dipendente e ${iscritto(r)},</p>
      <p>PREMESSO</p>
      <p>che dal confronto tra le buste paga e i versamenti registrati dal fondo risultano non versati TFR e contributi per il periodo ${vuoto('mesi e anni')}, per un importo di ${vuoto('importo')}. ${r.descrizione ? esc(r.descrizione) : ''}</p>
      <p>CHIEDE</p>
      <p>di versare al fondo entro ${vuoto('numero di giorni, es. 15')} giorni dal ricevimento le somme dovute, compresi i contributi trattenuti in busta paga e quelli a carico del datore di lavoro, e di ricevere la prova dei versamenti, con riserva di chiedere il danno per i rendimenti persi.</p>
      <p>La presente vale come costituzione in mora. In mancanza, il/la sottoscritto/a tutelerà i propri diritti nelle sedi competenti.</p>
      <p>Copia per conoscenza: fondo pensione ${v(r.fondo, 'nome del fondo')}.</p>
      <p>Allegati: ${vuoto('buste paga, estratto dei versamenti del fondo')}.</p>
      ${firma(r)}`;
  }

  if (d.tipo === 'esposto') {
    const risposto = r.risposta === 'insoddisfacente';
    return `${T}
      <p>${chi(r)}, telefono ${vuoto('telefono')}, ${iscritto(r)},</p>
      <p>PRESENTA UN ESPOSTO</p>
      <p>nei confronti del fondo indicato in oggetto per ${esc(MOTIVI[d.motivo] || MOTIVI.fondo_tace)}. ${r.descrizione ? esc(r.descrizione) : vuoto('descrivi i fatti in modo chiaro e breve, con date e importi')}</p>
      <p>Dichiara di essersi già rivolto/a al fondo con il reclamo allegato, ricevuto il ${giorno(r.data_reclamo, 'data del reclamo')}, e ${risposto ? `di aver avuto la risposta allegata, non soddisfacente perché ${vuoto('spiega perché')}` : 'di non aver ricevuto risposta entro 45 giorni'}.</p>
      <p>Allegati: copia del reclamo inviato al fondo con la prova del ricevimento${risposto ? ', copia della risposta' : ''}, ${vuoto('altri documenti utili, documento d\'identità')}.</p>
      ${firma(r)}`;
  }

  // reclamo
  const tra = d.motivo === 'trasferimento';
  const fatti = tra
    ? `La richiesta di trasferimento verso ${v(r.fondo_nuovo, 'nome del nuovo fondo')} è stata ricevuta il ${giorno(r.data_richiesta)}: il termine massimo di sei mesi è scaduto il ${giorno(d.termine)} e la pratica non è conclusa.`
    : r.descrizione ? esc(r.descrizione) : vuoto('descrivi i fatti, con date e importi');
  return `${T}
    <p>${chi(r)}, ${iscritto(r)},</p>
    <p>PRESENTA RECLAMO</p>
    <p>per ${esc(MOTIVI[d.motivo] || MOTIVI.fondo_tace)}. ${fatti}</p>
    <p>CHIEDE</p>
    <p>${tra ? 'di concludere subito il trasferimento, con il conteggio della posizione trasferita, e di conoscere i motivi del ritardo' : vuoto('cosa chiedi al fondo')}.</p>
    <p>Chiede una risposta scritta entro 45 giorni dal ricevimento, come previsto dall'art. 3, comma 2, delle Istruzioni COVIP per la trattazione dei reclami. In mancanza, o se la risposta non sarà soddisfacente, presenterà un esposto alla COVIP.</p>
    <p>Allegati: ${vuoto('copia delle richieste già fatte, ricevute, documento d\'identità')}.</p>
    ${firma(r)}`;
}
