// Le lettere di «Iscrivere i figli a scuola e al nido»: domanda alla scuola dell'infanzia, iscrizione
// di un minore straniero con documenti mancanti, richiesta dei motivi del rifiuto e accesso alla graduatoria,
// nulla osta, contributo volontario (rifiuto o rimborso), istruzione parentale.
// I campi mancanti restano evidenziati. Nessun dato lascia il dispositivo: firma e manda la persona.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { ANNO, eur, ordineDaClasse, CLASSI } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));

const TITOLI = {
  infanzia: `Domanda di iscrizione alla scuola dell'infanzia, anno scolastico ${ANNO}`,
  riserva: 'Richiesta di iscrizione di un minore con cittadinanza non italiana (d.P.R. 394/1999, art. 45)',
  accesso: 'Domanda di iscrizione non accolta: richiesta dei motivi e accesso agli atti (legge 241/1990, artt. 3, 22 e 25)',
  nulla_osta: 'Richiesta di nulla osta per il trasferimento ad altra scuola',
  contributo_no: 'Contributo volontario: richiesta di chiarimenti',
  contributo_rimborso: 'Contributo volontario: richiesta di rimborso',
  parentale: `Comunicazione preventiva di istruzione parentale, anno scolastico ${ANNO} (d.lgs. 62/2017, art. 23)`,
};
export const TIPI = Object.keys(TITOLI);
export const oggetto = (r, tipo) => TITOLI[tipo] || 'Comunicazione';

const testata = (r, tipo, a = r.scuola) => `<p class="destra">Al dirigente scolastico<br>${v(a, 'nome e indirizzo della scuola')}</p>
  <p class="oggetto">Oggetto: ${esc(oggetto(r, tipo))}</p>`;
const firma = (r, due = false) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p>
  <p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>${due ? `<p class="destra">${v(r.nome2, 'nome e cognome dell\'altro genitore')}<br>${vuoto('firma')}</p>` : ''}
  <p>Allegato: copia ${due ? 'dei documenti' : 'del documento'} di identità.</p>`;
const chi = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, recapito ${v(r.recapito, 'email o PEC')}, genitore (o esercente la responsabilità genitoriale) di ${v(r.nome_figlio, 'nome e cognome del figlio')}, nato/a il ${giorno(r.nascita, 'data di nascita')},`;
const consenso = '<p>Dichiara di avere fatto questa scelta d\'accordo con l\'altro genitore, come chiedono gli articoli 316, 337-ter e 337-quater del codice civile.</p>';
const classeDi = (r) => (CLASSI.find(([id]) => id === r.classe)?.[1] || '').toLowerCase();

export function lettera(r, tipo) {
  if (!TITOLI[tipo]) return '';
  const T = testata(r, tipo);

  if (tipo === 'infanzia') {
    return `${T}
      <p>${chi(r)} residente in ${vuoto('indirizzo e Comune')}, codice fiscale del/la bambino/a ${vuoto('codice fiscale, se c\'è')},</p>
      <p>CHIEDE</p>
      <p>l'iscrizione alla scuola dell'infanzia per l'anno scolastico ${esc(ANNO)}, con orario ${vuoto('40 ore settimanali / solo mattino, 25 ore / fino a 50 ore')}.</p>
      <p>Ai fini dei criteri di precedenza del Consiglio di istituto dichiara, ai sensi del d.P.R. 445/2000, art. 46, che: ${vuoto('abitiamo vicino alla scuola / entrambi i genitori lavorano / un fratello o una sorella frequenta la stessa scuola / altro')}.</p>
      <p>Insegnamento della religione cattolica: ${vuoto('sì / no')}.</p>
      ${consenso}
      <p>È consapevole che si può presentare una sola domanda di iscrizione e che la frequenza della scuola dell'infanzia richiede di essere in regola con le vaccinazioni (decreto-legge 73/2017, art. 3-bis). Chiede che l'eventuale impossibilità di accogliere la domanda sia comunicata per iscritto, con la motivazione, in tempo utile per scegliere un'altra scuola.</p>
      ${firma(r)}`;
  }

  if (tipo === 'riserva') {
    return `${T}
      <p>${chi(r)} di cittadinanza ${vuoto('cittadinanza')}, presente in Italia e domiciliato/a in ${vuoto('indirizzo e Comune')},</p>
      <p>CHIEDE</p>
      <p>l'iscrizione alla classe che sarà individuata dal collegio dei docenti, ai sensi dell'articolo 45 del d.P.R. 31 agosto 1999, n. 394 e dell'articolo 38 del d.lgs. 25 luglio 1998, n. 286.</p>
      <p>Ricorda che l'iscrizione può essere chiesta in qualunque periodo dell'anno, che il diritto all'istruzione non dipende dalla regolarità del soggiorno e che i minori senza documentazione anagrafica, o con documentazione irregolare o incompleta, sono iscritti con riserva. Il permesso di soggiorno non va esibito per le prestazioni scolastiche obbligatorie (d.lgs. 286/1998, art. 6, comma 2).</p>
      <p>Studi fatti finora: ${vuoto('Paese, anni di scuola, ultima classe frequentata')}. Lingue parlate: ${vuoto('lingue')}.</p>
      <p>Documenti che consegna adesso: ${vuoto('passaporto, certificato di nascita, pagelle, libretto vaccinale: quelli che hai')}. Documenti che consegnerà appena possibile: ${vuoto('elenco')}.</p>
      <p>Se i posti sono finiti chiede che la scuola e l'Ufficio di ambito territoriale indichino per iscritto una scuola vicina che possa accoglierlo/a.</p>
      ${firma(r)}`;
  }

  if (tipo === 'accesso') {
    const anticipo = r.motivo_rifiuto === 'anticipo';
    return `${T}
      <p>${chi(r)}</p>
      <p>premesso che ha presentato domanda di iscrizione per l'anno scolastico ${vuoto('anno scolastico della domanda')} e che ${r.data_rifiuto ? `il ${giorno(r.data_rifiuto)}` : `il ${vuoto('data')}`} ha saputo che la domanda non è stata accolta${r.motivo_rifiuto === 'posti' ? ' per mancanza di posti' : anticipo ? ' perché riguarda una frequenza anticipata' : ''};</p>
      <p>CHIEDE</p>
      <p>1. di conoscere per iscritto i motivi del mancato accoglimento, con il criterio applicato e il punteggio o la posizione attribuiti (legge 241/1990, art. 3);</p>
      <p>2. di vedere e avere copia, ai sensi degli articoli 22 e 25 della legge 241/1990, di questi atti: la delibera del Consiglio di istituto con i criteri di precedenza; il numero dei posti disponibili; la graduatoria o la lista d'attesa, con i dati degli altri bambini coperti dove serve; gli atti con cui è stata valutata la domanda di ${v(r.nome_figlio, 'nome e cognome del figlio')};</p>
      <p>3. di sapere a che punto è la lista d'attesa e, se i posti non ci sono, quale altra scuola vicina può accogliere la domanda, anche con l'aiuto dell'Ufficio di ambito territoriale.</p>
      <p>L'interesse alla richiesta nasce dalla domanda di iscrizione non accolta. Chiede il nome del responsabile del procedimento e una risposta entro trenta giorni (legge 241/1990, art. 25, comma 4). Copie: ${vuoto('per email / su carta')}.</p>
      ${firma(r)}`;
  }

  if (tipo === 'nulla_osta') {
    return `${T}
      <p>e, per conoscenza, al dirigente scolastico di ${v(r.scuola_nuova, 'nome e indirizzo della scuola di destinazione')}</p>
      <p>${chi(r)} che nell'anno scolastico in corso frequenta ${classeDi(r) ? `${esc(classeDi(r))}, ` : ''}classe e sezione ${vuoto('classe e sezione')},</p>
      <p>CHIEDE</p>
      <p>il trasferimento dell'iscrizione a ${v(r.scuola_nuova, 'nome della scuola di destinazione')} dal ${vuoto('data')} e il rilascio del nulla osta, da inviare anche alla scuola di destinazione${r.altro_indirizzo ? `, per passare alla classe corrispondente dell'indirizzo ${vuoto('indirizzo di studi')}` : ''}.</p>
      <p>Motivo: ${r.trasloco ? `trasferimento della famiglia a ${vuoto('Comune')} dal ${vuoto('data')}` : vuoto('spiega il motivo')}. La scuola di destinazione ${vuoto('ha confermato la disponibilità del posto / è stata contattata il …')}.</p>
      ${consenso}
      <p>Chiede una risposta scritta e, in caso di diniego, i motivi (legge 241/1990, art. 3).</p>
      ${firma(r, true)}`;
  }

  if (tipo === 'contributo_no' || tipo === 'contributo_rimborso') {
    const rimborso = tipo === 'contributo_rimborso';
    const somma = Number(r.importo) > 0 ? esc(eur(Number(r.importo))) : vuoto('importo');
    return `${T}
      <p>${chi({ ...r, nascita: r.nascita })}</p>
      <p>premesso che ${rimborso ? `il ${vuoto('data')} ha versato ${somma} alla scuola` : `la scuola ha chiesto ${somma}`} come ${vuoto('nome usato nella richiesta: contributo volontario, contributo di iscrizione, ampliamento dell\'offerta formativa…')};</p>
      <p>considerato che i contributi scolastici delle famiglie sono volontari e distinti dalle tasse scolastiche, e che le famiglie vanno informate prima sulle attività finanziate (nota del Ministero dell'istruzione e del merito n. 100847 del 17 dicembre 2025, paragrafo 2.2, che richiama le note n. 312 del 20 marzo 2012 e n. 593 del 7 marzo 2013);</p>
      <p>CHIEDE</p>
      ${rimborso
    ? `<p>1. la restituzione della somma, perché ${vuoto('il versamento è stato presentato come obbligatorio / l\'attività non si è svolta / è stato pagato due volte')}, al netto delle spese già sostenute per l'alunno/a (per esempio l'assicurazione), con l'indicazione di queste spese;</p>`
    : `<p>1. la conferma scritta che il versamento è volontario e che non pagarlo non incide sull'iscrizione, sulla frequenza e sulla partecipazione alle attività didattiche obbligatorie;</p>`}
      <p>2. il dettaglio delle voci, distinguendo il contributo volontario dalle spese sostenute per conto delle famiglie (assicurazione, libretto, uscite);</p>
      <p>3. dove sono pubblicati il programma annuale e la relazione con l'uso dei contributi delle famiglie (decreto interministeriale 129/2018, art. 5, comma 11).</p>
      ${rimborso ? `<p>La somma può essere accreditata sul conto: ${vuoto('IBAN')}.</p>` : ''}
      ${firma(r)}`;
  }

  // istruzione parentale
  const ordine = ordineDaClasse(r.classe);
  return `${T}
    <p>I sottoscritti ${v(r.nome, 'nome e cognome')} e ${v(r.nome2, 'nome e cognome dell\'altro genitore')}, recapito ${v(r.recapito, 'email o PEC')}, genitori di ${v(r.nome_figlio, 'nome e cognome del figlio')}, nato/a il ${giorno(r.nascita, 'data di nascita')}, residente in ${vuoto('indirizzo e Comune')},</p>
    <p>COMUNICANO</p>
    <p>che per l'anno scolastico ${esc(ANNO)} provvederanno con l'istruzione parentale all'obbligo di istruzione del/la figlio/a per la classe ${vuoto('classe')} della scuola ${ordine === 'superiore' ? 'secondaria di secondo grado' : vuoto('primaria / secondaria di primo grado')}.</p>
    <p>Dichiarano, ai sensi dell'articolo 111, comma 2, del d.lgs. 297/1994 e del d.P.R. 445/2000, di avere la capacità tecnica o economica per provvedere all'istruzione: ${vuoto('titoli di studio dei genitori / insegnanti incaricati / risorse')}.</p>
    <p>Si impegnano a presentare la domanda per l'esame di idoneità alla classe successiva in una scuola statale o paritaria nei termini previsti (30 aprile per il primo ciclo) e a comunicare alla vostra scuola la sede scelta per l'esame.</p>
    <p>Allegano: il progetto didattico-educativo di massima per l'anno, coerente con le Indicazioni nazionali o le Linee guida; la dichiarazione sulla capacità tecnica o economica.</p>
    <p>Chiedono una copia di questa comunicazione con il numero di protocollo.</p>
    ${firma(r, true)}`;
}
