// Le lettere di «Una cartella o un avviso da pagare»: dichiarazione di sospensione legale,
// istanza di annullamento (autotutela o sgravio), richiesta degli atti e delle notifiche,
// richiesta di rateizzazione. I campi mancanti restano evidenziati, da completare.
// Le lettere sono documenti della persona: nessun riferimento al sito. Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { ATTI, MATERIE } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const euro = (n) => (n === undefined || n === null || n === '' ? vuoto('importo') : esc(Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })));
const nomeAtto = (r) => (ATTI.find(([k]) => k === r.tipo_atto)?.[1] || 'atto').replace(/ \(.*\)$/, '');
const nomeMateria = (r) => (MATERIE.find(([k]) => k === r.materia)?.[1] || '').split(':')[0].toLowerCase();
const AGENTE = ['cartella', 'intimazione', 'addebito_inps'];
const TRIBUTI = ['imposte', 'tributi_locali', 'bollo'];

export const TITOLI = {
  sospensione: 'Dichiarazione per la sospensione legale della riscossione (art. 1, commi 537-543, legge 228/2012)',
  autotutela: 'Istanza di annullamento in autotutela',
  sgravio: 'Richiesta di annullamento e sgravio',
  atti: 'Richiesta di copia degli atti e delle relative notifiche',
  rateizzazione: 'Richiesta di rateizzazione',
};

/** A chi va la lettera: all'agente della riscossione o all'ente creditore. */
export function destinatario(r, esito, tipo) {
  const agente = tipo === 'sospensione' || ((tipo === 'atti' || tipo === 'rateizzazione') && AGENTE.includes(r.tipo_atto));
  return {
    nome: agente ? (r.tipo_atto === 'addebito_inps' && tipo !== 'sospensione' ? 'Agente della riscossione indicato nell\'avviso di addebito' : 'Agenzia delle entrate-Riscossione (o agente della riscossione indicato nell\'atto)') : (esito.ente || 'Ente che ha emesso l\'atto'),
    pec: r.pec_ente || null,
  };
}

export function oggetto(r, esito, tipo) {
  const t = tipo === 'autotutela' && !TRIBUTI.includes(r.materia) ? TITOLI.sgravio : TITOLI[tipo];
  return `${t}${r.numero_atto ? ` - ${nomeAtto(r)} n. ${r.numero_atto}` : ''}`;
}

const testa = (r, esito, tipo) => {
  const d = destinatario(r, esito, tipo);
  return `<p class="destra">Spett.le ${esc(d.nome)}<br>PEC: ${d.pec ? esc(d.pec) : vuoto('PEC dell\'ufficio')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, esito, tipo))}</p>`;
};
const chi = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${v(r.codice_fiscale, 'codice fiscale')}, residente in ${v(r.indirizzo, 'indirizzo')}, recapito per le comunicazioni ${v(r.recapito, 'PEC o email')},`;
const rif = (r) => `in relazione all'atto «${esc(nomeAtto(r))}» n. ${v(r.numero_atto, 'numero dell\'atto')}, notificato il ${giorno(r.data_notifica, 'data di notifica')}${r.materia ? `, riguardante: ${esc(nomeMateria(r))}` : ''}${r.anno ? `, anno ${esc(String(r.anno))}` : ''}${r.importo ? `, importo complessivo ${euro(r.importo)}` : ''},`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;

function sospensione(r, esito) {
  const pr = esito.prescrizione;
  const casi = [];
  if (r.pagato === 'tutto_prima') casi.push(`<li>pagamento effettuato in data ${giorno(r.data_pagamento, 'data del pagamento')} in favore dell'ente creditore, riconducibile al ruolo in oggetto e anteriore alla sua formazione (lettera e);</li>`);
  if (r.annullato === 'sgravio') casi.push(`<li>provvedimento di sgravio emesso dall'ente creditore n. ${vuoto('numero')} del ${vuoto('data')} (lettera b);</li>`);
  if (r.annullato === 'sospensione') casi.push(`<li>sospensione ${vuoto('amministrativa o giudiziale')} concessa con provvedimento n. ${vuoto('numero')} del ${vuoto('data')} (lettere c e d);</li>`);
  if (r.annullato === 'sentenza') casi.push(`<li>sentenza n. ${vuoto('numero')} del ${vuoto('data')} di ${vuoto('giudice')}, che ha annullato in tutto o in parte la pretesa, emessa in un giudizio al quale l'agente della riscossione non ha preso parte (lettera d);</li>`);
  if (pr?.esito === 'possibile' || pr?.decadenza?.esito === 'possibile') casi.push(`<li>prescrizione o decadenza del diritto di credito intervenuta prima della data in cui il ruolo è stato reso esecutivo (lettera a): ${r.atti_prima === 'si' ? `l'ultimo atto precedente è stato notificato il ${giorno(r.data_atto_precedente, 'data')}` : `per il debito dell'anno ${v(r.anno, 'anno')} non risultano atti notificati prima di quello in oggetto`};</li>`);
  if (!casi.length) casi.push(`<li>${vuoto('indica il caso: pagamento prima del ruolo, sgravio, sospensione, sentenza, prescrizione o decadenza prima del ruolo')};</li>`);
  return `${testa(r, esito, 'sospensione')}
    <p>${chi(r)}</p>
    <p>${rif(r)}</p>
    <p class="centro"><b>DICHIARA</b></p>
    <p>ai sensi dell'articolo 1, commi 537 e 538, della legge 24 dicembre 2012, n. 228, che gli atti emessi dall'ente creditore prima della formazione del ruolo, ovvero l'atto per il quale si procede, sono stati interessati da:</p>
    <ul>${casi.join('')}</ul>
    <p class="centro"><b>CHIEDE</b></p>
    <p>la sospensione immediata di ogni ulteriore iniziativa finalizzata alla riscossione delle partite sopra indicate e la trasmissione della presente dichiarazione e dei documenti allegati all'ente creditore entro dieci giorni, come previsto dal comma 539.</p>
    <p>Dichiara di essere consapevole delle sanzioni previste dal comma 541 in caso di documentazione falsa.</p>
    <p>Allegati: copia dell'atto; copia di un documento di identità; ${vuoto('ricevute di pagamento, provvedimento di sgravio, sentenza o elenco degli atti con le date di notifica')}.</p>
    ${firma(r)}`;
}

function autotutela(r, esito) {
  const tributo = TRIBUTI.includes(r.materia);
  const motivi = [];
  if (r.pagato === 'tutto_prima') motivi.push(`le somme richieste sono già state pagate il ${giorno(r.data_pagamento, 'data del pagamento')}, come risulta dalla ricevuta allegata${tributo ? ' (art. 10-quater, comma 1, lettera f, della legge 212/2000)' : ''};`);
  if (r.pagato === 'parte') motivi.push(`una parte delle somme, pari a ${vuoto('importo pagato')}, è già stata pagata il ${vuoto('data')}, come risulta dalla ricevuta allegata;`);
  if (r.annullato === 'sgravio') motivi.push(`il debito è già stato annullato con provvedimento n. ${vuoto('numero')} del ${vuoto('data')};`);
  if (r.annullato === 'sentenza') motivi.push(`il debito è stato annullato con sentenza n. ${vuoto('numero')} del ${vuoto('data')};`);
  const pr = esito.prescrizione;
  if (pr?.esito === 'possibile') motivi.push(`il diritto di credito risulta prescritto: ${r.atti_prima === 'si' ? `dall'ultimo atto notificato, il ${giorno(r.data_atto_precedente, 'data')},` : `dalla scadenza del debito dell'anno ${v(r.anno, 'anno')}`} a quella dell'atto in oggetto è decorso il termine di prescrizione di ${esc(String(pr.anni))} anni senza altri atti interruttivi notificati;`);
  if (pr?.decadenza?.esito === 'possibile') motivi.push(`l'atto risulta notificato oltre il termine di decadenza (${esc(pr.decadenza.testo)});`);
  motivi.push(vuoto('descrivi l\'errore: persona sbagliata, calcolo, tributo, importo, altro'));
  return `${testa(r, esito, 'autotutela')}
    <p>${chi(r)}</p>
    <p>${rif(r)}</p>
    <p class="centro"><b>PREMESSO CHE</b></p>
    <ul>${motivi.map((m) => `<li>${m}</li>`).join('')}</ul>
    <p class="centro"><b>CHIEDE</b></p>
    <p>${tributo
    ? 'l\'annullamento totale o parziale dell\'atto in esercizio del potere di autotutela, ai sensi degli articoli 10-quater e 10-quinquies della legge 27 luglio 2000, n. 212, e il conseguente sgravio delle somme iscritte a ruolo o affidate per la riscossione, con comunicazione dell\'esito al recapito indicato.'
    : 'l\'annullamento totale o parziale dell\'atto e il conseguente sgravio delle somme affidate per la riscossione, con comunicazione dell\'esito al recapito indicato.'}</p>
    <p>La presente istanza non sostituisce l'eventuale ricorso o opposizione, i cui termini restano fermi.</p>
    <p>Allegati: copia dell'atto; copia di un documento di identità; ${vuoto('ricevute o altri documenti')}.</p>
    ${firma(r)}`;
}

function atti(r, esito) {
  return `${testa(r, esito, 'atti')}
    <p>${chi(r)}</p>
    <p>${rif(r)}</p>
    <p class="centro"><b>CHIEDE</b></p>
    <p>di ricevere, al recapito indicato, copia di tutti gli atti notificati in precedenza per lo stesso debito (avvisi, cartelle, intimazioni, solleciti, preavvisi di fermo o di ipoteca), ciascuno con la relata di notifica o l'avviso di ricevimento, e l'elenco delle date di notifica e degli eventuali atti interruttivi della prescrizione.</p>
    <p>La richiesta è fatta anche ai sensi dell'articolo 26, quinto comma, del d.P.R. 29 settembre 1973, n. 602, che obbliga a conservare per cinque anni la copia della cartella con la relazione di notificazione o l'avviso di ricevimento e a esibirla su richiesta del contribuente.</p>
    <p>Allegati: copia dell'atto; copia di un documento di identità.</p>
    ${firma(r)}`;
}

function rateizzazione(r, esito) {
  const rz = esito.rateizzazione || {};
  const locale = rz.ente === 'locale';
  const max = locale ? rz.scaglione?.max : rz.semplice;
  return `${testa(r, esito, 'rateizzazione')}
    <p>${chi(r)}</p>
    <p>${rif(r)}</p>
    <p class="centro"><b>DICHIARA</b></p>
    <p>di trovarsi in una temporanea situazione di obiettiva difficoltà economico-finanziaria che non gli consente di pagare in un'unica soluzione.</p>
    <p class="centro"><b>CHIEDE</b></p>
    <p>${locale
    ? `ai sensi dell'articolo 1, comma 796, della legge 27 dicembre 2019, n. 160, o del regolamento dell'ente se più favorevole, la ripartizione del pagamento in ${max ? esc(String(max)) : vuoto('numero di')} rate mensili.`
    : `ai sensi dell'articolo 19 del d.P.R. 29 settembre 1973, n. 602, la ripartizione del pagamento delle somme indicate in ${max ? esc(String(max)) : vuoto('numero di')} rate mensili ${vuoto('costanti oppure crescenti')}.`}</p>
    <p>Chiede che le comunicazioni siano inviate al recapito indicato e, se possibile, l'addebito delle rate sul conto corrente che comunicherà.</p>
    <p>Allegati: copia dell'atto; copia di un documento di identità${locale ? `; ${vuoto('documenti sulla situazione economica, se il regolamento li chiede')}` : ''}.</p>
    ${firma(r)}`;
}

const SCRITTORI = { sospensione, autotutela, atti, rateizzazione };

/** La lettera in HTML per il tipo scelto, o '' se il tipo non è tra i documenti dell'esito. */
export function lettera(r, esito, tipo) {
  if (!esito.documenti?.some((d) => d.tipo === tipo) || !SCRITTORI[tipo]) return '';
  return SCRITTORI[tipo](r, esito);
}
