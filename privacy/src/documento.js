// Le lettere di «I miei dati personali»: le richieste a chi tiene i dati (artt. 15-21 del
// Regolamento UE 2016/679), la richiesta di deindicizzazione al motore di ricerca, la richiesta
// sulle telecamere, quella dopo una violazione dei dati, l'istanza per cyberbullismo (legge 71/2017)
// e la traccia del reclamo al Garante privacy (art. 77 GDPR, artt. 140-bis-143 del Codice privacy,
// sul modello pubblicato dal Garante). I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo: le lettere le firma e le manda la persona.

import { esc } from './comune/interfaccia.js';
import { lungo, DIRITTI } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(lungo(s)) : vuoto(t));
const righe = (t) => esc(String(t)).replace(/\n+/g, '<br>');
const testoLibero = (x, t) => (x ? righe(x) : vuoto(t));

const GDPR = 'Regolamento (UE) 2016/679';

export const TITOLI = {
  accesso: `Richiesta di accesso ai dati personali (art. 15 del ${GDPR})`,
  rettifica: `Richiesta di rettifica dei dati personali (art. 16 del ${GDPR})`,
  cancellazione: `Richiesta di cancellazione dei dati personali (art. 17 del ${GDPR})`,
  opposizione: `Opposizione al trattamento dei dati personali (art. 21 del ${GDPR})`,
  limitazione: `Richiesta di limitazione del trattamento (art. 18 del ${GDPR})`,
  portabilita: `Richiesta di portabilità dei dati personali (art. 20 del ${GDPR})`,
  deindicizzazione: `Richiesta di deindicizzazione di risultati di ricerca (artt. 17 e 21 del ${GDPR})`,
  telecamere: `Videosorveglianza: richiesta di accesso, informazioni e rispetto dei limiti delle riprese (artt. 13, 15, 17 e 21 del ${GDPR})`,
  violazione: `Violazione dei dati personali: richiesta di informazioni e di accesso (artt. 15 e 34 del ${GDPR})`,
  cyberbullismo: 'Istanza di oscuramento, rimozione o blocco di contenuti (art. 2 della legge 29 maggio 2017, n. 71)',
  reclamo: `Reclamo ex art. 77 del ${GDPR} e artt. da 140-bis a 143 del Codice in materia di protezione dei dati personali`,
};

export function oggetto(r, tipo) {
  if (tipo === 'reclamo') return `${TITOLI.reclamo}${r.titolare ? ` nei confronti di ${r.titolare}` : ''}`;
  return TITOLI[tipo] || '';
}

/** Destinatario: chi tiene i dati (richieste) o il Garante privacy (reclamo). */
export function destinatario(r, tipo) {
  if (tipo === 'reclamo') return { nome: 'Garante per la protezione dei dati personali', pec: 'protocollo@pec.gpdp.it', indirizzo: 'Piazza Venezia 11, 00187 Roma' };
  return { nome: r.titolare || null, pec: r.recapito_titolare || null };
}

const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;

function intestazione(r, tipo) {
  const vicino = r.caso === 'telecamere' && r.tele_chi === 'vicino';
  const dpo = !vicino && r.chi !== 'privato' && tipo !== 'deindicizzazione';
  const chi = r.caso === 'motore' ? 'nome del motore di ricerca (es. Google, Bing)' : r.caso === 'telecamere' && r.tele_chi === 'condominio' ? 'Condominio ..., c/o l\'amministratore' : vicino ? 'nome e cognome del vicino' : 'nome dell\'azienda, ente, sito o persona';
  return `<p class="destra">${vicino ? 'Gentile' : 'Spett.le'} ${v(r.titolare, chi)}${dpo ? '<br>alla cortese attenzione del Responsabile della protezione dei dati, se designato' : ''}<br>${v(r.recapito_titolare, vicino ? 'indirizzo' : 'PEC, email privacy o indirizzo')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, tipo))}</p>`;
}

/** Chi scrive e per conto di chi. */
function chiScrive(r) {
  const base = `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, residente in ${v(r.indirizzo, 'indirizzo')}, recapito per la risposta ${v(r.recapito, 'PEC o email')}`;
  if (r.per_conto === 'figlio' || r.caso === 'minori') return `${base}, in qualità di esercente la responsabilità genitoriale sul/sulla minore ${vuoto('nome e cognome del minore')}, nato/a il ${vuoto('data di nascita')}`;
  if (r.per_conto === 'defunto') return `${base}, in relazione ai dati personali di ${vuoto('nome e cognome della persona defunta')}, deceduto/a il ${vuoto('data')}, di cui è ${vuoto('rapporto di parentela')}, per ragioni familiari meritevoli di protezione (art. 2-terdecies del d.lgs. 30 giugno 2003, n. 196)`;
  return base;
}
const interessato = (r) => (r.per_conto === 'figlio' || r.caso === 'minori' ? 'il/la minore' : r.per_conto === 'defunto' ? 'la persona defunta' : 'il/la sottoscritto/a');

function chiusura(r, { termine = true, allegati = '' } = {}) {
  const t = termine ? `<p>Chiede riscontro senza ingiustificato ritardo e comunque entro un mese dal ricevimento della presente, gratuitamente (art. 12, parr. 3 e 5, del ${GDPR}). In caso di proroga, chiede che gliene siano comunicati i motivi entro lo stesso termine. In mancanza di riscontro, o in caso di riscontro insoddisfacente, si riserva di proporre reclamo al Garante per la protezione dei dati personali (art. 77) o ricorso all'autorità giudiziaria (art. 79).</p>` : '';
  return `${t}<p>Allegati: copia di un documento d'identità (art. 12, par. 6, del ${GDPR})${r.per_conto === 'figlio' || r.caso === 'minori' ? ', documento che attesta la responsabilità genitoriale se richiesto' : ''}${allegati ? `; ${allegati}` : ''}.</p>${firma(r)}`;
}

// ---------- le richieste ----------

function accesso(r) {
  const salute = r.caso === 'sanitari' ? ', compresi i dati relativi alla salute,' : '';
  const ente = r.caso === 'portare' ? ` Poiché la richiesta riguarda un trattamento svolto nell'esercizio di pubblici poteri, per il quale non si applica l'art. 20 (par. 3), chiede che la copia sia fornita in un formato elettronico di uso comune (art. 15, par. 3).` : '';
  return `${intestazione(r, 'accesso')}
    <p>${chiScrive(r)}, ai sensi dell'art. 15 del ${GDPR}, CHIEDE di sapere se sono in corso trattamenti di dati personali che riguardano ${interessato(r)}${salute} e, in tal caso, di ottenerne copia (art. 15, par. 3) insieme alle seguenti informazioni:</p>
    <ol><li>le finalità del trattamento e le categorie di dati;</li>
    <li>i destinatari o le categorie di destinatari a cui i dati sono stati o saranno comunicati, in particolare se in paesi terzi;</li>
    <li>il periodo di conservazione previsto o i criteri per determinarlo;</li>
    <li>se i dati non sono stati raccolti presso l'interessato, tutte le informazioni disponibili sulla loro origine;</li>
    <li>l'esistenza di decisioni basate unicamente su un trattamento automatizzato, compresa la profilazione, e la logica utilizzata.</li></ol>
    ${r.dettagli ? `<p>In particolare: ${righe(r.dettagli)}.</p>` : `<p>In particolare: ${vuoto('quali dati o documenti cerchi, numero di cliente, pratica o periodo')}.</p>`}
    ${ente ? `<p>${ente.trim()}</p>` : ''}
    <p>Chiede che la copia sia fornita in formato elettronico all'indirizzo indicato.</p>
    ${chiusura(r)}`;
}

function rettifica(r) {
  return `${intestazione(r, 'rettifica')}
    <p>${chiScrive(r)}, ai sensi dell'art. 16 del ${GDPR}, CHIEDE la rettifica dei dati personali inesatti che riguardano ${interessato(r)} e l'integrazione di quelli incompleti, come segue:</p>
    <p>${testoLibero(r.dettagli, 'dato sbagliato → dato corretto; dove compare (numero di cliente, pratica, documento)')}</p>
    <p>Chiede inoltre che la rettifica sia comunicata a ciascuno dei destinatari a cui i dati sono stati trasmessi e di conoscere tali destinatari (art. 19), e che, per il tempo necessario a verificare l'esattezza dei dati, il loro trattamento sia limitato (art. 18, par. 1, lett. a).</p>
    ${chiusura(r, { allegati: vuoto('documenti che provano il dato corretto') })}`;
}

const MOTIVI_CANC = {
  non_servono: 'i dati non sono più necessari rispetto alle finalità per le quali sono stati raccolti (art. 17, par. 1, lett. a)',
  consenso: 'il/la sottoscritto/a revoca con la presente il consenso su cui si basa il trattamento (art. 7, par. 3) e non sussiste altro fondamento giuridico (art. 17, par. 1, lett. b)',
  illeciti: 'i dati sono stati trattati illecitamente (art. 17, par. 1, lett. d)',
  opposizione: 'l\'interessato si è opposto al trattamento e non sussistono motivi legittimi prevalenti (art. 17, par. 1, lett. c)',
  minore: 'i dati sono stati raccolti in relazione all\'offerta di servizi della società dell\'informazione a un minore (art. 17, par. 1, lett. f)',
};

function cancellazione(r) {
  let motivo = MOTIVI_CANC[r.motivo_canc];
  if (!motivo && r.caso === 'sanitari') motivo = 'si tratta di dati relativi alla salute, che non possono essere diffusi (art. 2-septies, comma 8, del d.lgs. 196/2003), e sono quindi trattati illecitamente (art. 17, par. 1, lett. d)';
  if (!motivo && (r.caso === 'diffusi' || r.caso === 'minori')) motivo = 'i dati sono stati diffusi senza consenso e senza altro fondamento giuridico, e sono quindi trattati illecitamente (art. 17, par. 1, lett. d)';
  const foto = r.caso === 'minori' ? '<p>Si ricorda che il ritratto di una persona non può essere esposto o riprodotto senza il suo consenso (artt. 96 e 97 della legge 22 aprile 1941, n. 633) e che per il/la minore di quattordici anni il consenso spetta a chi esercita la responsabilità genitoriale (art. 2-quinquies del d.lgs. 196/2003): tale consenso non è stato dato.</p>' : '';
  const dove = ['diffusi', 'minori'].includes(r.caso) || r.indirizzi_web ? `<p>I dati si trovano ${r.indirizzi_web ? `ai seguenti indirizzi: ${righe(r.indirizzi_web)}` : `${vuoto('dove: indirizzi delle pagine (URL), bacheca, documento, chat')}`}.</p>` : '';
  return `${intestazione(r, 'cancellazione')}
    <p>${chiScrive(r)}, ai sensi dell'art. 17 del ${GDPR}, CHIEDE la cancellazione senza ingiustificato ritardo dei dati personali che riguardano ${interessato(r)}${r.dettagli ? `, in particolare: ${righe(r.dettagli)}` : ''}, perché ${motivo || vuoto('il motivo: non servono più, revoca del consenso, trattamento illecito, opposizione')}.</p>
    ${dove}${foto}
    <p>Se i dati sono stati resi pubblici, chiede di informare gli altri titolari che li trattano della richiesta di cancellare qualsiasi link, copia o riproduzione (art. 17, par. 2), e di comunicare la cancellazione ai destinatari a cui i dati sono stati trasmessi (art. 19). Se ritiene di non dover procedere, chiede di conoscerne i motivi precisi (art. 12, par. 4).</p>
    ${chiusura(r, { allegati: ['diffusi', 'minori'].includes(r.caso) ? vuoto('schermate con data e indirizzo dei contenuti') : '' })}`;
}

function opposizione(r) {
  const marketing = r.marketing === true;
  return `${intestazione(r, 'opposizione')}
    <p>${chiScrive(r)}, ai sensi dell'art. 21 del ${GDPR}, SI OPPONE ${marketing ? 'al trattamento dei dati personali che lo/la riguardano per finalità di marketing diretto, compresa la profilazione connessa (art. 21, parr. 2 e 3), e revoca ogni consenso eventualmente prestato a tali fini (art. 7, par. 3)' : `al trattamento dei dati personali che lo/la riguardano basato sull'art. 6, par. 1, lett. e) o f), per i seguenti motivi connessi alla sua situazione particolare (art. 21, par. 1): ${testoLibero(r.dettagli, 'perché nel tuo caso devono smettere')}`}.</p>
    <p>${marketing ? 'Chiede che i dati non siano più trattati per tali finalità e che ne sia data conferma.' : 'Chiede che il titolare si astenga dal trattare ulteriormente i dati o, se ritiene di avere motivi legittimi cogenti prevalenti, che li indichi in modo specifico; nel frattempo chiede la limitazione del trattamento (art. 18, par. 1, lett. d).'}</p>
    ${chiusura(r)}`;
}

const MOTIVI_LIM = {
  esattezza: 'l\'interessato contesta l\'esattezza dei dati, per il periodo necessario a verificarla (art. 18, par. 1, lett. a)',
  illecito: 'il trattamento è illecito e l\'interessato si oppone alla cancellazione, chiedendo invece la limitazione (art. 18, par. 1, lett. b)',
  difesa: 'i dati sono necessari all\'interessato per l\'accertamento, l\'esercizio o la difesa di un diritto in sede giudiziaria (art. 18, par. 1, lett. c)',
  opposizione: 'l\'interessato si è opposto al trattamento ed è in attesa della verifica dei motivi del titolare (art. 18, par. 1, lett. d)',
};

function limitazione(r) {
  return `${intestazione(r, 'limitazione')}
    <p>${chiScrive(r)}, ai sensi dell'art. 18 del ${GDPR}, CHIEDE la limitazione del trattamento dei dati personali che riguardano ${interessato(r)}${r.dettagli ? `, in particolare: ${righe(r.dettagli)}` : ''}, perché ${MOTIVI_LIM[r.motivo_lim] || vuoto('il motivo della limitazione')}.</p>
    <p>Chiede che i dati siano soltanto conservati e non trattati in altro modo salvo i casi dell'art. 18, par. 2, che la limitazione sia comunicata ai destinatari (art. 19) e di essere informato/a prima che sia revocata (art. 18, par. 3).</p>
    ${chiusura(r)}`;
}

function portabilita(r) {
  return `${intestazione(r, 'portabilita')}
    <p>${chiScrive(r)}, ai sensi dell'art. 20 del ${GDPR}, CHIEDE di ricevere in un formato strutturato, di uso comune e leggibile da dispositivo automatico i dati personali che lo/la riguardano forniti a codesto titolare e trattati con mezzi automatizzati sulla base del consenso o del contratto${r.dettagli ? `, in particolare: ${righe(r.dettagli)}` : ''}.</p>
    <p>Chiede inoltre, se tecnicamente fattibile, la trasmissione diretta dei dati a ${vuoto('nuovo servizio o azienda, con il suo recapito (facoltativo)')} (art. 20, par. 2).</p>
    ${chiusura(r)}`;
}

function deindicizzazione(r) {
  const penale = r.penale === true ? `<p>Le notizie riguardano un procedimento penale concluso con ${vuoto('sentenza di proscioglimento, di non luogo a procedere o provvedimento di archiviazione')} del ${vuoto('data e giudice')}: si allega il provvedimento con l'annotazione della cancelleria prevista dall'art. 64-ter delle norme di attuazione del codice di procedura penale, che costituisce titolo per la sottrazione all'indicizzazione.</p>` : '';
  const motivi = [];
  if (r.inesatta === true) motivi.push('le informazioni sono inesatte o superate, come risulta dai documenti allegati');
  if (r.ruolo_pubblico === false) motivi.push('il/la sottoscritto/a non ricopre ruoli pubblici né svolge una vita pubblica');
  motivi.push('le informazioni, per il tempo trascorso e il contenuto, non hanno più un interesse pubblico prevalente e ledono la riservatezza e la reputazione del/della sottoscritto/a');
  return `${intestazione(r, 'deindicizzazione')}
    <p>${chiScrive(r)}, ai sensi degli artt. 17 e 21 del ${GDPR}, come interpretati dalla Corte di giustizia dell'Unione europea (causa C-131/12, Google Spain), CHIEDE che siano rimossi dai risultati delle ricerche effettuate a partire dal proprio nome e cognome (${v(r.nome, 'nome e cognome')}) i collegamenti alle seguenti pagine:</p>
    <p>${testoLibero(r.indirizzi_web, 'indirizzi esatti (URL) delle pagine, uno per riga')}</p>
    <p>Motivi: ${esc(motivi.join('; '))}.${r.dettagli ? ` ${righe(r.dettagli)}` : ''}</p>
    ${penale}
    <p>Chiede che la deindicizzazione sia effettuata in tutte le versioni del motore di ricerca corrispondenti agli Stati membri dell'Unione europea.</p>
    ${chiusura(r, { allegati: r.penale === true ? 'provvedimento con l\'annotazione dell\'art. 64-ter disp. att. c.p.p.; schermate dei risultati' : 'schermate dei risultati della ricerca' })}`;
}

function telecamere(r) {
  if (r.tele_chi === 'vicino') {
    return `${intestazione(r, 'telecamere')}
      <p>${chiScrive(r)}, con riferimento alla telecamera installata presso ${vuoto('dove: balcone, ingresso, giardino')}, che risulta inquadrare ${esc({ mia: 'l\'abitazione e le pertinenze del/della sottoscritto/a', comuni: 'parti comuni dell\'edificio (scale, cortile, pianerottolo, garage)', strada: 'la strada e il marciapiede pubblici', non_so: 'anche aree esterne alla Sua proprietà' }[r.riprende] || 'aree esterne alla Sua proprietà')},</p>
      <p>fa presente che, secondo le indicazioni del Garante per la protezione dei dati personali (FAQ sulla videosorveglianza), chi installa una telecamera a tutela della propria abitazione deve limitarne l'angolo visuale ai soli spazi di propria esclusiva pertinenza, senza riprendere aree comuni, zone di pertinenza di terzi o aree pubbliche; in caso contrario il trattamento non è più a carattere esclusivamente personale (art. 2, par. 2, lett. c, del ${GDPR}) e si applicano tutte le regole del Regolamento.</p>
      <p>CHIEDE pertanto di riorientare o schermare la telecamera in modo che riprenda solo la Sua proprietà, di cancellare le immagini già registrate che lo/la riguardano (art. 17) e di comunicare per iscritto di averlo fatto; chiede inoltre di poter vedere l'inquadratura attuale.</p>
      ${r.dettagli ? `<p>${righe(r.dettagli)}</p>` : ''}
      <p>In mancanza di riscontro entro un mese si riserva di rivolgersi al Garante per la protezione dei dati personali e ogni altra tutela.</p>
      ${chiusura(r, { termine: false, allegati: vuoto('foto della telecamera e della zona inquadrata (facoltative)') })}`;
  }
  const condominio = r.tele_chi === 'condominio';
  return `${intestazione(r, 'telecamere')}
    <p>${chiScrive(r)}, con riferimento all'impianto di videosorveglianza installato presso ${vuoto('dove: ingresso, cortile, negozio, via')}, ai sensi degli artt. 13 e 15 del ${GDPR} CHIEDE:</p>
    <ol><li>copia delle immagini registrate che lo/la riguardano, riprese il ${vuoto('giorno e ora')}, o la conferma che non esistono più;</li>
    <li>l'informativa completa sul trattamento: titolare, finalità, base giuridica, tempi di conservazione delle immagini e destinatari;</li>
    ${condominio ? '<li>gli estremi della delibera dell\'assemblea che ha approvato l\'installazione sulle parti comuni, con la maggioranza dell\'art. 1136, comma 2, del codice civile (art. 1122-ter c.c.);</li>' : ''}
    <li>la collocazione dei cartelli che segnalano le zone riprese.</li></ol>
    ${condominio ? '<p>Si ricorda che, secondo il Garante per la protezione dei dati personali, in ambito condominiale è congruo un termine di conservazione delle immagini non superiore a 7 giorni.</p>' : ''}
    ${r.dettagli ? `<p>${righe(r.dettagli)}</p>` : ''}
    ${chiusura(r)}`;
}

const DATI_VIOLATI = { password: 'password e credenziali di accesso', pagamento: 'dati della carta o del conto', documenti: 'documenti d\'identità e codice fiscale', salute: 'dati relativi alla salute', contatti: 'nome e recapiti' };

function violazione(r) {
  return `${intestazione(r, 'violazione')}
    <p>${chiScrive(r)}, avendo ricevuto il ${vuoto('data')} la comunicazione di una violazione dei dati personali${DATI_VIOLATI[r.dati_violati] ? ` che riguarderebbe ${esc(DATI_VIOLATI[r.dati_violati])}` : ''}, ai sensi degli artt. 15 e 34 del ${GDPR} CHIEDE:</p>
    <ol><li>quali dati personali che lo/la riguardano sono stati coinvolti, e copia degli stessi;</li>
    <li>la natura della violazione, la data in cui è avvenuta e quella in cui il titolare ne è venuto a conoscenza;</li>
    <li>le conseguenze probabili e le misure adottate o proposte per porvi rimedio e attenuarne gli effetti;</li>
    <li>se la violazione è stata notificata al Garante per la protezione dei dati personali (art. 33);</li>
    <li>i dati di contatto del responsabile della protezione dei dati o di altro punto di contatto.</li></ol>
    ${r.dettagli ? `<p>${righe(r.dettagli)}</p>` : ''}
    <p>Si riserva ogni diritto, compreso il risarcimento dell'eventuale danno (art. 82).</p>
    ${chiusura(r, { allegati: 'copia della comunicazione ricevuta' })}`;
}

function cyberbullismo(r) {
  const eta = Number(r.eta_minore);
  const lui = Number.isFinite(eta) && eta >= 14;
  return `${intestazione(r, 'cyberbullismo')}
    <p>${chiScrive(r)}${lui ? ` (il/la minore, che ha compiuto quattordici anni, può presentare l'istanza anche personalmente)` : ''}, ai sensi dell'art. 2 della legge 29 maggio 2017, n. 71, CHIEDE l'oscuramento, la rimozione o il blocco dei seguenti contenuti, che costituiscono atti di cyberbullismo ai sensi dell'art. 1 della stessa legge in danno del/della minore, previa conservazione dei dati originali:</p>
    <p>${testoLibero(r.indirizzi_web, 'indirizzi esatti (URL) dei contenuti, uno per riga')}</p>
    <p>${testoLibero(r.dettagli, 'breve descrizione: cosa mostrano i contenuti e perché offendono, deridono o isolano il minore')}</p>
    <p>Si ricorda che, se entro ventiquattro ore dal ricevimento della presente non sarà comunicato di aver assunto l'incarico ed entro quarantotto ore non si sarà provveduto, l'interessato può rivolgersi al Garante per la protezione dei dati personali, che provvede entro quarantotto ore (art. 2, comma 2).</p>
    ${chiusura(r, { termine: false, allegati: 'schermate dei contenuti con data e indirizzo' })}`;
}

// ---------- il reclamo ----------

function reclamo(r, principale) {
  const d = DIRITTI[principale] || null;
  const norme = [`art. 12 del ${GDPR}`];
  if (d) norme.push(d.articoli.startsWith('legge') ? `art. 2 della legge 71/2017` : `${d.articoli} del ${GDPR}`);
  if (r.caso === 'sanitari' && r.sanitari_cosa === 'diffusi') norme.push('art. 2-septies, comma 8, del d.lgs. 196/2003');
  if (r.caso === 'telecamere') norme.push(`artt. 5 e 13 del ${GDPR}`);
  if (r.caso === 'violazione') norme.push(`artt. 32, 33 e 34 del ${GDPR}`);
  const esito = r.risposta === 'rifiuto' ? 'ha rifiutato la richiesta (si allega la risposta)'
    : r.risposta === 'parziale' ? 'ha risposto in modo parziale o non soddisfacente (si allega la risposta)'
      : r.risposta === 'proroga' ? 'ha comunicato una proroga, ma non ha risposto neppure entro tre mesi'
        : principale === 'cyberbullismo' ? 'non ha provveduto entro quarantotto ore, termine previsto dall\'art. 2, comma 2, della legge 71/2017'
          : 'non ha fornito riscontro entro un mese, termine previsto dall\'art. 12, par. 3, del Regolamento';
  return `<p class="destra">Spett.le Garante per la protezione dei dati personali<br>Piazza Venezia 11, 00187 Roma<br>PEC: protocollo@pec.gpdp.it</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, 'reclamo'))}</p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, nato/a a ${vuoto('luogo di nascita')} il ${vuoto('data di nascita')}, residente in ${v(r.indirizzo, 'indirizzo')}, codice fiscale ${vuoto('codice fiscale')}, ${r.per_conto === 'figlio' || r.caso === 'minori' ? `in qualità di esercente la responsabilità genitoriale sul/sulla minore ${vuoto('nome e cognome del minore')}, ` : ''}il/la quale ai fini del presente procedimento dichiara di voler ricevere eventuali comunicazioni al seguente recapito: ${v(r.recapito, 'PEC, email o indirizzo')}, espone quanto segue.</p>
    <p>a) La Repubblica italiana è lo Stato membro in cui risiede abitualmente${r.caso === 'motore' || r.chi === 'web' ? ' (il titolare può avere sede in un altro Stato dell\'Unione)' : ''}.</p>
    <p>b) Titolare del trattamento: ${v(r.titolare, 'nome dell\'azienda, ente, sito o persona')}${r.recapito_titolare ? `, ${esc(r.recapito_titolare)}` : ''}.</p>
    <p>c) Responsabile del trattamento: ${vuoto('se lo conosci, altrimenti «non conosciuto»')}.</p>
    <p>d) Fatti: ${vuoto('cosa è successo, con date e luoghi')}. Con richiesta ricevuta dal titolare il ${giorno(r.data_richiesta, 'data della richiesta')} il/la sottoscritto/a ha esercitato ${d ? `il ${esc(d.nome.toLowerCase())} (${esc(d.articoli)})` : vuoto('quali diritti')}. Il titolare ${esito}.</p>
    <p>e) Disposizioni che si presumono violate: ${esc(norme.join('; '))}. I diritti degli artt. da 15 a 22 del Regolamento sono già stati esercitati con la richiesta allegata.</p>
    <p>Il/La sottoscritto/a dichiara di non aver proposto, per il medesimo oggetto e tra le stesse parti, ricorso all'autorità giudiziaria (art. 140-bis del Codice).</p>
    <p>Tanto premesso, CHIEDE al Garante per la protezione dei dati personali, esaminato il reclamo e ritenutane la fondatezza, di assumere nei confronti del titolare ogni opportuno provvedimento e, in particolare:</p>
    <p>a) rivolgere al titolare o al responsabile del trattamento avvertimenti o ammonimenti;<br>
    b) ingiungere al titolare di soddisfare le richieste di esercizio dei diritti di cui agli artt. da 15 a 22 del Regolamento e di conformare i trattamenti alle disposizioni vigenti;<br>
    c) imporre una limitazione provvisoria o definitiva al trattamento, incluso il divieto di trattamento.</p>
    <p>Elenco dei documenti allegati:<br>
    1) copia della richiesta al titolare e della ricevuta di consegna (PEC o raccomandata);<br>
    2) ${r.risposta === 'rifiuto' || r.risposta === 'parziale' || r.risposta === 'proroga' ? 'risposta del titolare' : 'eventuali risposte del titolare (se non ha risposto, scrivilo)'};<br>
    3) ${vuoto(r.caso === 'telecamere' ? 'foto della telecamera e della zona ripresa' : ['diffusi', 'minori', 'motore'].includes(r.caso) ? 'schermate con data e indirizzo (URL) dei contenuti' : 'altri documenti utili (contratti, comunicazioni, schermate)')};<br>
    4) copia di un documento d'identità in corso di validità (se il reclamo è firmato a mano);<br>
    5) procura, se il reclamo è firmato da un avvocato o da un'associazione per tuo conto.</p>
    ${firma(r)}`;
}

const LETTERE = { accesso, rettifica, cancellazione, opposizione, limitazione, portabilita, deindicizzazione, telecamere, violazione, cyberbullismo };

/**
 * La lettera del tipo indicato, in HTML.
 * @param {object} r le risposte
 * @param {string} tipo uno di TITOLI
 * @param {string} [principale] per il reclamo: il tipo della richiesta già mandata
 */
export function lettera(r, tipo, principale) {
  if (tipo === 'reclamo') return reclamo(r, principale);
  return LETTERE[tipo] ? LETTERE[tipo](r) : '';
}
