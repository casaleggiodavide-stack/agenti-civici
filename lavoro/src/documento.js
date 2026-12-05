// Le lettere di «Lavoro: i tuoi diritti». I campi mancanti restano evidenziati,
// da completare. Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const euro = (n) => (n === undefined || n === null || n === '' ? vuoto('importo') : esc(Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })));
const paragrafi = (t) => esc(t).replace(/\n+/g, '<br>');

export const TITOLI = {
  impugnazione: 'Impugnazione del licenziamento ai sensi dell\'art. 6 della legge 604/1966',
  impugnazione_termine: 'Impugnazione del contratto a tempo determinato ai sensi dell\'art. 28 del d.lgs. 81/2015',
  giustificazioni: 'Giustificazioni in relazione alla contestazione disciplinare ai sensi dell\'art. 7 della legge 300/1970',
  diffida_stipendio: 'Diffida e messa in mora per il pagamento delle retribuzioni',
  diffida_tfr: 'Diffida e messa in mora per il pagamento del trattamento di fine rapporto',
  diffida_ferie: 'Richiesta di pagamento dell\'indennità per ferie non godute',
  anticipo_tfr: 'Richiesta di anticipazione del trattamento di fine rapporto (art. 2120 c.c.)',
  precedenza: 'Esercizio del diritto di precedenza ai sensi dell\'art. 24 del d.lgs. 81/2015',
};

const chiave = (d) => (d.tipo === 'diffida' ? `diffida_${d.oggetto}` : d.tipo);

export function oggetto(r, esito) {
  const d = esito.documento || {};
  return `${TITOLI[chiave(d)] || 'Comunicazione'}${r.nome ? ` - ${r.nome}` : ''}`;
}

export function destinatario(r) {
  return { nome: r.datore || null, pec: r.pec_datore || null };
}

const testa = (r, esito) => `<p class="destra">Spett.le ${v(r.datore, 'datore di lavoro')}<br>${v(r.sede_datore, 'sede del datore')}<br>PEC: ${v(r.pec_datore, 'PEC del datore')}</p>
  <p class="oggetto">Oggetto: ${esc(TITOLI[chiave(esito.documento)] || 'Comunicazione')}</p>`;
const chi = (r) => `Il/la sottoscritto/a ${v(r.nome, 'nome e cognome')}, dipendente con mansione di ${v(r.mansione, 'mansione e livello')}, recapito ${v(r.recapito, 'PEC o email')},`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;

const MOTIVI_LIC = {
  orale: 'il licenziamento è stato intimato solo oralmente, senza la forma scritta richiesta dall\'art. 2 della legge 604/1966, ed è pertanto inefficace',
  senza_motivi: 'la comunicazione non contiene la specificazione dei motivi richiesta dall\'art. 2, comma 2, della legge 604/1966',
  procedura: 'non è stata rispettata la procedura dell\'art. 7 della legge 300/1970 (contestazione preventiva dell\'addebito e termine di cinque giorni per le difese)',
  protetto: 'il licenziamento è stato intimato in un periodo in cui la legge lo vieta (d.lgs. 151/2001, art. 54, o d.lgs. 198/2006, art. 35) ed è pertanto nullo',
};

/** Il testo della lettera, in HTML, per l'esito di valutaLavoro e le risposte r. */
export function lettera(r, esito) {
  const d = esito.documento;
  if (!d) return '';
  const T = testa(r, esito);

  if (d.tipo === 'impugnazione') {
    const motivi = [];
    if (d.orale) motivi.push(MOTIVI_LIC.orale);
    else if (r.motivi_indicati === false) motivi.push(MOTIVI_LIC.senza_motivi);
    if (esito.voci.some((x) => x.esito === 'no' && /contestazione/i.test(x.titolo))) motivi.push(MOTIVI_LIC.procedura);
    if (esito.voci.some((x) => x.titolo === 'Sei in un periodo protetto')) motivi.push(MOTIVI_LIC.protetto);
    motivi.push('difettano la giusta causa e il giustificato motivo');
    return `${T}
      <p>${chi(r)} con riferimento al licenziamento ${d.orale ? 'comunicatogli/le oralmente' : `comunicatogli/le con lettera del ${giorno(r.data_lettera, 'data della lettera')}, ricevuta il ${giorno(r.data_ricezione, 'data di ricezione')}`},</p>
      <p>IMPUGNA</p>
      <p>il licenziamento ai sensi e per gli effetti dell'art. 6 della legge 15 luglio 1966, n. 604, in quanto illegittimo perché ${esc(motivi.join('; '))}${r.motivi_impugnazione ? `, e in particolare: ${paragrafi(r.motivi_impugnazione)}` : ''}.</p>
      <p>Offre la propria prestazione lavorativa e si dichiara disponibile a riprendere servizio.</p>
      <p>Si riserva ogni azione a tutela dei propri diritti, compresa la richiesta del tentativo di conciliazione o di arbitrato e il ricorso al giudice del lavoro, nonché la richiesta di ogni differenza retributiva, del trattamento di fine rapporto e delle altre somme dovute.</p>
      ${firma(r)}`;
  }
  if (d.tipo === 'impugnazione_termine') {
    return `${T}
      <p>${chi(r)} assunto/a con contratto a tempo determinato dal ${giorno(r.data_inizio, 'data di inizio')} al ${giorno(r.data_fine, 'data di fine')},</p>
      <p>IMPUGNA</p>
      <p>ai sensi dell'art. 28 del d.lgs. 15 giugno 2015, n. 81, e dell'art. 6 della legge 604/1966, il termine apposto al contratto e i contratti a termine intercorsi, in quanto illegittimi${d.problemi?.length ? ` per i seguenti motivi: ${esc(d.problemi.join('; ').toLowerCase())}` : ''}, e chiede che sia accertata la sussistenza di un rapporto di lavoro a tempo indeterminato.</p>
      <p>Offre la propria prestazione lavorativa e si dichiara disponibile a riprendere servizio.</p>
      <p>Si riserva ogni azione a tutela dei propri diritti, compresa la richiesta del tentativo di conciliazione e il ricorso al giudice del lavoro, e la richiesta dell'indennità prevista dall'art. 28, comma 2, del d.lgs. 81/2015.</p>
      ${firma(r)}`;
  }
  if (d.tipo === 'giustificazioni') {
    return `${T}
      <p>${chi(r)} con riferimento alla contestazione disciplinare del ${giorno(r.data_lettera, 'data della lettera')}, ricevuta il ${giorno(r.data_contestazione, 'data di ricezione')}, relativa a: ${r.fatti_contestati ? paragrafi(r.fatti_contestati) : vuoto('fatti contestati')},</p>
      <p>nel termine di cinque giorni previsto dall'art. 7, quinto comma, della legge 300/1970, rende le seguenti giustificazioni:</p>
      <p>${r.difese ? paragrafi(r.difese) : vuoto('le tue giustificazioni, con date, documenti e nomi di chi può confermare')}</p>
      ${r.chiedi_audizione === true ? '<p>Chiede inoltre di essere sentito/a a propria difesa, con l\'assistenza di un rappresentante dell\'associazione sindacale cui aderisce o conferisce mandato (art. 7, secondo e terzo comma, legge 300/1970), e di conoscere data e luogo dell\'incontro.</p>' : ''}
      <p>Chiede pertanto che il procedimento sia archiviato senza l'applicazione di alcuna sanzione.</p>
      ${firma(r)}`;
  }
  if (d.tipo === 'diffida') {
    const cosa = d.oggetto === 'tfr'
      ? `il trattamento di fine rapporto maturato, dovuto dalla cessazione del rapporto avvenuta il ${giorno(r.data_cessazione, 'data di fine rapporto')} (art. 2120 c.c.)`
      : d.oggetto === 'ferie'
        ? `l'indennità sostitutiva di ${r.giorni_non_goduti ? esc(String(r.giorni_non_goduti)) : vuoto('numero')} giorni di ferie maturate e non godute alla cessazione del rapporto (art. 10, comma 2, d.lgs. 66/2003)`
        : `le retribuzioni non corrisposte${r.mesi_non_pagati ? `, pari a ${esc(String(r.mesi_non_pagati))} mensilità` : ''} a partire da quella dovuta il ${giorno(r.data_prima_non_pagata, 'data del primo stipendio non pagato')}, per un importo di ${euro(r.importo_dovuto)}`;
    return `${T}
      <p>${chi(r)}</p>
      <p>DIFFIDA E METTE IN MORA</p>
      <p>il datore di lavoro, ai sensi dell'art. 1219 c.c., a corrispondere ${cosa}, entro ${vuoto('numero')} giorni dal ricevimento della presente, oltre agli interessi legali e alla rivalutazione monetaria (art. 429 c.p.c.), e a consegnare i relativi prospetti di paga (legge 4/1953).</p>
      <p>In mancanza, si riserva di rivolgersi all'Ispettorato territoriale del lavoro e all'autorità giudiziaria, anche con ricorso per decreto ingiuntivo, con aggravio di spese.</p>
      <p>La presente vale anche come atto interruttivo della prescrizione.</p>
      ${firma(r)}`;
  }
  if (d.tipo === 'anticipo_tfr') {
    const motivo = { sanitarie: 'spese sanitarie per terapie e interventi straordinari riconosciuti dalle competenti strutture pubbliche (art. 2120, ottavo comma, lett. a, c.c.)', casa: 'acquisto della prima casa di abitazione per sé o per i figli (art. 2120, ottavo comma, lett. b, c.c.)', congedi: 'spese da sostenere durante il congedo (art. 7 della legge 53/2000)' }[r.motivo_anticipo] || vuoto('motivo');
    return `${T}
      <p>${chi(r)} con almeno otto anni di servizio presso codesta azienda,</p>
      <p>CHIEDE</p>
      <p>un'anticipazione del trattamento di fine rapporto pari a ${vuoto('importo, fino al 70% del TFR maturato')}, ai sensi dell'art. 2120 c.c., per ${motivo}.</p>
      <p>Dichiara di non aver già ottenuto anticipazioni nel corso del rapporto e allega: ${vuoto(r.motivo_anticipo === 'casa' ? 'atto notarile o preliminare di acquisto' : 'documentazione della spesa')}.</p>
      ${firma(r)}`;
  }
  if (d.tipo === 'precedenza') {
    return `${T}
      <p>${chi(r)} già assunto/a con contratto a tempo determinato fino al ${giorno(r.data_fine, 'data di fine')}, con attività lavorativa complessiva superiore a sei mesi,</p>
      <p>DICHIARA</p>
      <p>di voler esercitare il diritto di precedenza nelle assunzioni a tempo indeterminato per le mansioni già svolte, ai sensi dell'art. 24 del d.lgs. 15 giugno 2015, n. 81.</p>
      ${firma(r)}`;
  }
  return '';
}
