// Le lettere di «Basta telefonate e pubblicità»: la richiesta all'azienda (artt. 7, 15, 17 e 21
// del GDPR) e il reclamo al Garante privacy (art. 77 GDPR, artt. 140-bis-143 del Codice privacy,
// sul modello pubblicato dal Garante). I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo: le lettere le firma e le manda la persona.

import { esc } from './comune/interfaccia.js';
import { lungo } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(lungo(s)) : vuoto(t));

const MEZZO = {
  chiamata: 'telefonate pubblicitarie', robot: 'chiamate pubblicitarie automatiche (con voce registrata)', sms: 'SMS e messaggi pubblicitari',
  email: 'email pubblicitarie', posta: 'lettere pubblicitarie',
};
const COSA = { chiamata: 'numero di telefono', robot: 'numero di telefono', sms: 'numero di telefono', email: 'indirizzo email', posta: 'indirizzo postale' };

export const TITOLI = {
  richiesta: 'Richiesta di accesso, revoca del consenso, opposizione e cancellazione (artt. 7, 15, 17 e 21 del Regolamento UE 2016/679)',
  reclamo: 'Reclamo ex art. 77 del Regolamento (UE) 2016/679 e artt. da 140-bis a 143 del Codice in materia di protezione dei dati personali',
};

export function oggetto(r, tipo) {
  return tipo === 'reclamo' ? `${TITOLI.reclamo}${r.azienda ? ` nei confronti di ${r.azienda}` : ''}` : `${TITOLI.richiesta} - ${MEZZO[r.canale] || 'comunicazioni pubblicitarie'}`;
}

/** Destinatario: l'azienda (richiesta) o il Garante privacy (reclamo). */
export function destinatario(r, tipo) {
  if (tipo === 'reclamo') return { nome: 'Garante per la protezione dei dati personali', pec: 'protocollo@pec.gpdp.it', indirizzo: 'Piazza Venezia 11, 00187 Roma' };
  return { nome: r.azienda || null, pec: r.recapito_azienda || null };
}

const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;

function fatti(r) {
  const mezzo = MEZZO[r.canale] || 'comunicazioni pubblicitarie';
  return `di aver ricevuto ${esc(mezzo)} sul proprio ${esc(COSA[r.canale] || 'recapito')} ${v(r.contatto, COSA[r.canale] || 'recapito')}${r.quando ? `, in particolare: ${esc(r.quando)}` : `, ${vuoto('quando: giorni, ore e numeri o mittenti')}`}${r.call_center ? `, da parte di ${esc(r.call_center)} per conto di codesta società` : ''}`;
}

function registro(r) {
  if (r.iscritto !== 'si' || !['chiamata', 'robot', 'posta'].includes(r.canale)) return '';
  return `<p>Il ${esc(COSA[r.canale] === 'indirizzo postale' ? 'numero di telefono e il corrispondente indirizzo' : 'numero')} risulta iscritto al Registro pubblico delle opposizioni dal ${giorno(r.data_iscrizione, 'data di iscrizione')}: ai sensi dell'art. 1, comma 5, della legge 11 gennaio 2018, n. 5 e dell'art. 7, comma 7, del D.P.R. 27 gennaio 2022, n. 26, l'iscrizione ha revocato i consensi precedentemente espressi.</p>`;
}

function richiesta(r) {
  const d = destinatario(r, 'richiesta');
  const cosa = COSA[r.canale] || 'recapito';
  return `<p class="destra">Spett.le ${d.nome ? esc(d.nome) : vuoto('nome dell\'azienda')}<br>alla cortese attenzione del Responsabile della protezione dei dati<br>${d.pec ? esc(d.pec) : vuoto('PEC o email privacy dell\'azienda')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, 'richiesta'))}</p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, residente in ${v(r.indirizzo, 'indirizzo')}, recapito per la risposta ${v(r.recapito, 'PEC o email')}, dichiara ${fatti(r)}.</p>
    ${registro(r)}
    <p>Con la presente:</p>
    <p>1. ai sensi dell'art. 15 del Regolamento (UE) 2016/679, CHIEDE di sapere se sono in corso trattamenti di dati personali che lo/la riguardano e, in tal caso, di riceverne copia con l'indicazione delle finalità, dei destinatari o delle categorie di destinatari (compresi call center e altri incaricati), del periodo di conservazione e, ${r.cliente === true ? 'se i dati non sono stati raccolti presso il/la sottoscritto/a' : `poiché il ${esc(cosa)} non risulta fornito dal/dalla sottoscritto/a a codesta società`}, di tutte le informazioni disponibili sulla loro origine (art. 15, par. 1, lett. g): da chi e quando sono stati ottenuti e, se esiste, quando e come sarebbe stato prestato il consenso;</p>
    <p>2. ai sensi dell'art. 7, par. 3, del Regolamento, REVOCA ogni consenso eventualmente prestato al trattamento dei propri dati per finalità di marketing, vendita diretta, ricerche di mercato e comunicazione commerciale, anche da parte di terzi;</p>
    <p>3. ai sensi dell'art. 21, parr. 2 e 3, del Regolamento e dell'art. 130 del d.lgs. 30 giugno 2003, n. 196, SI OPPONE a qualsiasi ulteriore trattamento dei propri dati per tali finalità, con qualunque mezzo (telefono con o senza operatore, SMS e altri messaggi, email, posta);</p>
    <p>4. ai sensi dell'art. 17, par. 1, lett. b) e c), del Regolamento, CHIEDE la cancellazione dei dati trattati per tali finalità e la comunicazione della cancellazione ai destinatari a cui i dati sono stati trasmessi (art. 19).</p>
    <p>Chiede riscontro senza ingiustificato ritardo e comunque entro un mese dal ricevimento della presente, gratuitamente (art. 12, parr. 3 e 5, del Regolamento). In mancanza di riscontro nei termini, o in caso di riscontro insoddisfacente, si riserva di proporre reclamo al Garante per la protezione dei dati personali (art. 77 del Regolamento).</p>
    <p>Allegati: ${vuoto('copia di un documento d\'identità, se l\'azienda deve verificare chi sei; eventuali schermate delle chiamate o dei messaggi')}.</p>
    ${firma(r)}`;
}

function reclamo(r) {
  const mezzo = MEZZO[r.canale] || 'comunicazioni pubblicitarie';
  const norme = ['artt. 12, 15, 17 e 21 del Regolamento (UE) 2016/679', 'art. 130 del d.lgs. 196/2003'];
  if (r.iscritto === 'si') norme.push('art. 1, comma 5, della legge 5/2018 e artt. 7 e 8 del D.P.R. 26/2022 (Registro pubblico delle opposizioni)');
  if (r.energia === true) norme.push('art. 51, commi 8-bis e 8-ter, del d.lgs. 206/2005 (Codice del consumo)');
  const esitoRichiesta = r.risposta === 'insoddisfacente' ? 'ha risposto in modo non soddisfacente (si allega la risposta)'
    : r.risposta === 'ok' && r.continua === true ? 'ha comunicato di aver accolto la richiesta, ma i contatti pubblicitari sono proseguiti'
      : r.risposta === 'proroga' ? 'ha comunicato una proroga, ma non ha risposto neppure entro tre mesi'
        : 'non ha fornito riscontro entro un mese, termine previsto dall\'art. 12, par. 3, del Regolamento';
  return `<p class="destra">Spett.le Garante per la protezione dei dati personali<br>Piazza Venezia 11, 00187 Roma<br>PEC: protocollo@pec.gpdp.it</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, 'reclamo'))}</p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, nato/a a ${vuoto('luogo di nascita')} il ${vuoto('data di nascita')}, residente in ${v(r.indirizzo, 'indirizzo')}, codice fiscale ${vuoto('codice fiscale')}, il/la quale ai fini del presente procedimento dichiara di voler ricevere eventuali comunicazioni al seguente recapito: ${v(r.recapito, 'PEC, email o indirizzo')}, espone quanto segue.</p>
    <p>a) La Repubblica italiana è lo Stato membro in cui risiede abitualmente e in cui si è verificata la presunta violazione.</p>
    <p>b) Titolare del trattamento: ${v(r.azienda, 'nome dell\'azienda')}${r.recapito_azienda ? `, ${esc(r.recapito_azienda)}` : ''}.</p>
    <p>c) Responsabile del trattamento: ${r.call_center ? esc(r.call_center) : 'non conosciuto'}.</p>
    <p>d) Fatti: il/la sottoscritto/a dichiara ${fatti(r).replace(' per conto di codesta società', ' per conto del titolare')}.${r.iscritto === 'si' ? ` Il numero è iscritto al Registro pubblico delle opposizioni dal ${giorno(r.data_iscrizione, 'data di iscrizione')}.` : ''} Con richiesta ricevuta dal titolare il ${giorno(r.data_richiesta, 'data della richiesta')} ha chiesto l'accesso ai dati e alla loro origine, ha revocato il consenso, si è opposto/a al trattamento per finalità di marketing e ne ha chiesto la cancellazione (artt. 7, 15, 17 e 21 del Regolamento). Il titolare ${esitoRichiesta}.</p>
    <p>e) Disposizioni che si presumono violate: ${esc(norme.join('; '))}. I diritti degli artt. 15, 17 e 21 del Regolamento sono già stati esercitati con la richiesta allegata.</p>
    <p>Tanto premesso, CHIEDE al Garante per la protezione dei dati personali, esaminato il reclamo e ritenutane la fondatezza, di assumere nei confronti del titolare ogni opportuno provvedimento e, in particolare:</p>
    <p>a) rivolgere al titolare o al responsabile del trattamento avvertimenti o ammonimenti;<br>
    b) ingiungere al titolare di soddisfare le richieste di esercizio dei diritti di cui agli artt. da 15 a 22 del Regolamento e di conformare i trattamenti alle disposizioni vigenti;<br>
    c) imporre una limitazione provvisoria o definitiva al trattamento, incluso il divieto di trattamento dei dati del/della sottoscritto/a per finalità di ${esc(mezzo)}.</p>
    <p>Allegati: copia della richiesta al titolare e della ricevuta di consegna; ${r.risposta === 'insoddisfacente' || r.risposta === 'proroga' || r.risposta === 'ok' ? 'risposta del titolare; ' : ''}${vuoto('elenco o schermate di chiamate e messaggi ricevuti')}; copia di un documento d'identità in corso di validità (se il reclamo è firmato a mano).</p>
    ${firma(r)}`;
}

/** La lettera del tipo indicato ('richiesta' o 'reclamo'), in HTML. */
export function lettera(r, tipo) {
  if (tipo === 'reclamo') return reclamo(r);
  if (tipo === 'richiesta') return richiesta(r);
  return '';
}
