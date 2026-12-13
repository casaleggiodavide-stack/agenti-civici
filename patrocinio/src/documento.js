// I documenti di «L'avvocato pagato dallo Stato»: l'istanza di ammissione con l'autocertificazione
// dei redditi (d.P.R. 115/2002, artt. 78, 79, 122), l'elenco degli allegati e la comunicazione
// annuale delle variazioni di reddito (art. 79, comma 1, lettera d).
// I campi che mancano restano tra [parentesi quadre], evidenziati, da completare a mano.
// I documenti sono della persona: non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { REATI, euro, penale } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">[${esc(t)}]</span>`;
const v = (x, t) => (x === undefined || x === null || String(x).trim() === '' ? vuoto(t) : esc(String(x)));
const righe = (x) => String(x || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
const giorno = (d) => {
  const [a, m, g] = String(d || '').split('-').map(Number);
  return a && m && g ? `${String(g).padStart(2, '0')}/${String(m).padStart(2, '0')}/${a}` : '';
};

export const TITOLI = {
  istanza: 'L\'istanza di ammissione',
  allegati: 'L\'elenco degli allegati',
  variazioni: 'La comunicazione annuale del reddito',
};

export function oggetto(tipo) {
  if (tipo === 'variazioni') return 'Comunicazione di variazione dei redditi (art. 79, comma 1, lett. d, d.P.R. 115/2002)';
  if (tipo === 'allegati') return 'Allegati all\'istanza di ammissione al patrocinio a spese dello Stato';
  return 'Istanza di ammissione al patrocinio a spese dello Stato (d.P.R. 30 maggio 2002, n. 115)';
}

/** A chi va: dal campo «dove» dell'esito. */
export function destinatario(esito, r = {}) {
  const d = esito?.dove;
  const trib = d?.tribunale?.nome;
  if (!d) return vuoto('a chi va l\'istanza');
  if (d.chi === 'coa') return d.ordine && r.fase !== 'impugnazione' ? `${esc(d.ordine.nome).toUpperCase()}<br>Ufficio patrocinio a spese dello Stato` : `AL CONSIGLIO DELL'ORDINE DEGLI AVVOCATI DI ${vuoto('città del giudice')}<br>Ufficio patrocinio a spese dello Stato`;
  if (d.chi === 'commissione_tar') return `ALLA COMMISSIONE PER IL PATROCINIO A SPESE DELLO STATO<br>presso il Tribunale amministrativo regionale ${vuoto('per la Regione / sezione staccata')}`;
  if (d.chi === 'commissione_cgt') return `ALLA COMMISSIONE DEL PATROCINIO A SPESE DELLO STATO<br>presso la Corte di giustizia tributaria di ${vuoto('primo o secondo grado, sede')}`;
  const giudice = r.fase_penale === 'indagini' ? 'AL GIUDICE PER LE INDAGINI PRELIMINARI' : r.fase_penale === 'esecuzione' ? 'AL GIUDICE DELL\'ESECUZIONE / AL TRIBUNALE DI SORVEGLIANZA' : 'AL GIUDICE';
  return `${giudice}<br>presso ${trib && r.fase_penale !== 'cassazione' ? `il ${esc(trib)}` : vuoto('ufficio giudiziario')}<br>Cancelleria`;
}

const tu = (r) => `${v(r.nome, 'nome e cognome')}, nato/a a ${v(r.nascita, 'luogo e data di nascita')}, codice fiscale ${v(r.codice_fiscale, 'codice fiscale')}, residente in ${v(r.residenza, 'indirizzo di residenza')}, recapiti ${v(r.recapito, 'telefono, email o PEC')}`;
const firma = (r) => `<p>${v(r.luogo_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>
  <p class="nota">Firma autenticata dal difensore, oppure apposta davanti all'impiegato che riceve l'istanza, oppure con copia di un documento d'identità allegata (art. 78, comma 2, d.P.R. 115/2002; art. 38, comma 3, d.P.R. 445/2000).</p>`;

function cosaChiede(r, e) {
  const proc = r.procedimento ? `n. ${esc(r.procedimento)}` : `n. ${vuoto('numero del procedimento, se c\'è')}`;
  const udienza = r.udienza ? `, con prossima udienza il ${esc(giorno(r.udienza))}` : '';
  if (r.tipo === 'penale_indagato') return `nel procedimento penale ${proc}${e.dove?.tribunale ? ` presso il ${esc(e.dove.tribunale.nome)}` : ''}${udienza}, nel quale è ${r.fase_penale === 'indagini' ? 'persona sottoposta alle indagini' : r.fase_penale === 'esecuzione' ? 'condannato/a' : 'imputato/a'}`;
  if (r.tipo === 'penale_offeso') return `nel procedimento penale ${proc}${e.dove?.tribunale ? ` presso il ${esc(e.dove.tribunale.nome)}` : ''}${udienza}, nel quale è persona offesa${r.reato && r.reato !== 'altro' && REATI[r.reato] ? ` dal reato di ${esc(REATI[r.reato][0].toLowerCase())} (${esc(REATI[r.reato][1])})` : ''}, anche per costituirsi parte civile`;
  const contro = r.controparte ? ` nei confronti di ${esc(r.controparte)}` : r.tipo === 'volontaria' ? '' : ` nei confronti di ${vuoto('l\'altra parte: nome o ente, e indirizzo')}`;
  const cosa = { civile: 'la causa civile', lavoro: 'la causa di lavoro o previdenza', separazione: 'il procedimento di separazione, divorzio o relativo ai figli', volontaria: 'il procedimento di volontaria giurisdizione', amministrativo: 'il ricorso al Tribunale amministrativo regionale', tributario: 'il ricorso alla Corte di giustizia tributaria' }[r.tipo] || 'la causa';
  if (r.fase === 'in_corso') return `per ${cosa}${contro}, già pendente con ${proc}${udienza}, nella quale è ${r.ruolo === 'convenuto' ? 'parte convenuta' : 'parte attrice o ricorrente'}`;
  if (r.fase === 'impugnazione') return `per impugnare la sentenza ${vuoto('giudice, numero e data della sentenza')} resa nella causa${contro}`;
  if (r.ruolo === 'convenuto') return `per difendersi ${cosa.replace(/^la /, 'nella ').replace(/^il /, 'nel ')} promossa${contro.replace(' nei confronti di', ' da')}`.replace('procedimento di separazione, divorzio o relativo ai figli promossa', 'procedimento di separazione, divorzio o relativo ai figli promosso');
  return `per promuovere ${cosa}${contro}`;
}

function famiglia(r, e) {
  const n = Math.max(0, Math.floor(Number(r.conviventi) || 0));
  if (r.conviventi === undefined || r.conviventi === null || r.conviventi === '') return `<li>che la propria famiglia anagrafica è composta, oltre che dal/dalla sottoscritto/a, da: ${vuoto('nome, cognome, luogo e data di nascita, codice fiscale e rapporto di ogni convivente, oppure «nessun altro componente»')};</li>`;
  if (n === 0) return '<li>che la propria famiglia anagrafica è composta dal/dalla solo/a sottoscritto/a;</li>';
  const tabella = Array.from({ length: n }, (_, i) => `<tr><td>${i + 1}</td><td>${vuoto('nome e cognome')}</td><td>${vuoto('luogo e data di nascita')}</td><td>${vuoto('codice fiscale')}</td><td>${vuoto('rapporto')}</td><td>${e.reddito.soloProprio ? '—' : vuoto('reddito')}</td></tr>`).join('');
  return `<li>che la propria famiglia anagrafica è composta, oltre che dal/dalla sottoscritto/a, dalle seguenti persone conviventi:
    <table class="tabella"><thead><tr><th></th><th>Nome e cognome</th><th>Nascita</th><th>Codice fiscale</th><th>Rapporto</th><th>Reddito ${esc(String(e.anno.anno))}</th></tr></thead><tbody>${tabella}</tbody></table></li>`;
}

function reddito(r, e) {
  const red = e.reddito;
  const val = (x, t) => (x === null || x === undefined ? vuoto(t) : esc(euro(x)));
  const anno = esc(String(e.anno.anno));
  const sp = red.soloProprio && Number(r.conviventi) > 0 ? ` Ai sensi dell'art. 76, comma 4, si tiene conto del solo reddito personale, perché ${esc(red.motivo)}.` : '';
  const sep = r.tipo === 'separazione' ? ' Non è compreso il reddito del coniuge, i cui interessi sono in conflitto con quelli del/della sottoscritto/a (art. 76, comma 4).' : '';
  const somma = !red.soloProprio && Number(r.conviventi) > 0;
  const soglia = e.deroga ? '' : ` e che tale reddito non supera il limite di ${esc(euro(e.soglia.totale))} previsto dall'art. 76, comma 1, del d.P.R. 115/2002, come aggiornato dal decreto del Ministero della Giustizia 22 aprile 2025${e.soglia.maggiorazione ? `, elevato di ${esc(euro(e.soglia.maggiorazione))} per ${e.soglia.familiari} familiari conviventi ai sensi dell'art. 92` : ''}`;
  return `<li>che il reddito complessivo valutabile ai sensi dell'art. 76 del d.P.R. 115/2002, riferito all'anno ${anno} e risultante dall'ultima dichiarazione, compresi i redditi esenti o soggetti a ritenuta alla fonte a titolo d'imposta o a imposta sostitutiva, è il seguente:
    <ul>
      <li>reddito imponibile del/della sottoscritto/a: ${val(r.reddito_tuo === undefined ? null : Number(r.reddito_tuo), 'importo')};</li>
      <li>altri redditi del/della sottoscritto/a esenti o tassati alla fonte: ${val(r.redditi_esenti_tuoi === undefined ? null : Number(r.redditi_esenti_tuoi), 'importo')};</li>
      ${somma ? `<li>redditi dei familiari conviventi: ${val(red.familiari, 'importo')};</li>` : ''}
      <li><b>totale: ${val(red.totale, 'totale')}</b>;</li>
    </ul>${sp}${sep}${soglia};</li>`;
}

function istanza(r, e) {
  const pen = penale(r.tipo);
  const fatti = righe(r.fatti), prove = righe(r.prove);
  const deroga = e.deroga ? `<p>L'istanza è proposta ai sensi dell'art. 76, comma ${r.reato === 'orfano' ? '4-quater' : '4-ter'}, del d.P.R. 115/2002, che consente l'ammissione anche in deroga ai limiti di reddito.</p>` : '';
  const ragioni = !pen ? `<p class="centro"><b>ESPONE</b></p>
    <p>ai sensi dell'art. 122 del d.P.R. 115/2002, le ragioni di fatto e di diritto della pretesa:</p>
    <ol>${fatti.length ? fatti.map((f) => `<li>${esc(f)}</li>`).join('') : `<li>${vuoto('i fatti, in poche righe e con le date: cosa è successo e cosa chiedi')}</li>`}</ol>
    <p>Prove di cui si chiederà l'ammissione: ${prove.length ? prove.map(esc).join('; ') : vuoto('documenti, testimoni, consulenze')}.</p>` : fatti.length ? `<p>In breve: ${fatti.map(esc).join(' ')}</p>` : '';
  const nonUE = ['permesso', 'senza'].includes(r.cittadinanza)
    ? `<li>di ${vuoto('non avere / avere')} redditi prodotti all'estero e di allegare la certificazione dell'autorità consolare competente che ne attesta la veridicità (art. 79, comma 2), ovvero, non potendola produrre, di dichiararli qui: ${vuoto('redditi esteri e motivo per cui il certificato non è disponibile')} (art. 94);</li>` : '';
  const difensore = r.avvocato ? `<p>${pen ? 'Nomina' : 'Indica'} quale difensore l'avv. ${esc(r.avvocato)}, iscritto/a nell'elenco degli avvocati per il patrocinio a spese dello Stato (art. 80 del d.P.R. 115/2002).</p>` : `<p>${pen ? 'Nomina' : 'Indica'} quale difensore l'avv. ${vuoto('nome, cognome e foro dell\'avvocato iscritto nell\'elenco per il patrocinio, se già scelto')} (art. 80 del d.P.R. 115/2002).</p>`;
  return `<p class="destra"><b>${destinatario(e, r)}</b></p>
    <p class="oggetto">Oggetto: istanza di ammissione al patrocinio a spese dello Stato (d.P.R. 30 maggio 2002, n. 115, artt. 74 e seguenti)</p>
    <p>Il/La sottoscritto/a ${tu(r)},</p>
    <p class="centro"><b>CHIEDE</b></p>
    <p>di essere ammesso/a al patrocinio a spese dello Stato ${cosaChiede(r, e)}.</p>
    ${deroga}
    ${ragioni}
    <p class="centro"><b>DICHIARA</b></p>
    <p>ai sensi degli artt. 46 e 47 del d.P.R. 28 dicembre 2000, n. 445, consapevole che le dichiarazioni false o omesse sono punite dall'art. 76 del d.P.R. 445/2000 e dall'art. ${pen ? '95' : '125'} del d.P.R. 115/2002 con la reclusione da uno a cinque anni e la multa, e comportano la revoca dell'ammissione:</p>
    <ol>
      ${famiglia(r, e)}
      ${reddito(r, e)}
      ${nonUE}
      ${pen ? '<li>di non essere assistito/a da più di un difensore di fiducia (art. 91, comma 1, lettera b);</li>' : ''}
    </ol>
    <p class="centro"><b>SI IMPEGNA</b></p>
    <p>a comunicare, fino a che il processo non sia definito, le variazioni rilevanti dei limiti di reddito verificatesi nell'anno precedente, entro trenta giorni dalla scadenza del termine di un anno dalla data di presentazione di questa istanza o dell'eventuale precedente comunicazione di variazione (art. 79, comma 1, lettera d), e a produrre, se richiesta, la documentazione necessaria ad accertare la veridicità di quanto dichiarato (art. 79, comma 3).</p>
    ${difensore}
    <p>Allegati:</p>
    <ol>${(e.allegati || []).map((a) => `<li>${esc(a)}</li>`).join('')}</ol>
    ${firma(r)}`;
}

function allegati(r, e) {
  return `<p class="oggetto">Da allegare all'istanza di ammissione al patrocinio a spese dello Stato</p>
    <ul class="spunte">${(e.allegati || []).map((a) => `<li><label><input type="checkbox"> ${esc(a)}</label></li>`).join('')}</ul>
    <p class="nota">L'istanza va in carta semplice, senza marca da bollo (art. 79, comma 1). La firma è tua, a pena di inammissibilità (art. 78).</p>`;
}

function variazioni(r, e) {
  return `<p class="destra"><b>${destinatario(e, r)}</b></p>
    <p class="oggetto">Oggetto: comunicazione di variazione dei redditi (art. 79, comma 1, lettera d, d.P.R. 115/2002)</p>
    <p>Il/La sottoscritto/a ${tu(r)}, ammesso/a al patrocinio a spese dello Stato con provvedimento del ${vuoto('data e autorità che ha deciso')}, ${r.procedimento ? `nel procedimento n. ${esc(r.procedimento)}` : `nel procedimento n. ${vuoto('numero')}`}, a seguito dell'istanza presentata il ${r.data_istanza ? esc(giorno(r.data_istanza)) : vuoto('data')},</p>
    <p class="centro"><b>COMUNICA</b></p>
    <p>ai sensi degli artt. 46 e 47 del d.P.R. 445/2000, consapevole delle sanzioni previste per le dichiarazioni false, che il reddito complessivo valutabile ai sensi dell'art. 76 del d.P.R. 115/2002, riferito all'anno ${vuoto('anno')}, proprio e dei familiari conviventi, è pari a ${vuoto('importo')}, ${vuoto('invariato / variato rispetto a quanto dichiarato')}, e che la composizione della famiglia anagrafica è ${vuoto('invariata / così variata: …')}.</p>
    ${firma(r)}`;
}

/** Il documento scelto, in HTML. */
export function documento(tipo, r = {}, esito = {}) {
  if (tipo === 'allegati') return allegati(r, esito);
  if (tipo === 'variazioni') return variazioni(r, esito);
  return istanza(r, esito);
}
