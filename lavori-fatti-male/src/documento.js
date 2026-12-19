// I documenti di «Ditte e artigiani: lavori fatti male»: denuncia dei difetti, diffida ad adempiere,
// scioglimento e restituzione, richiesta dei documenti, contestazione del prezzo in più, traccia di
// contratto. I campi mancanti restano evidenziati, da completare. Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { FONTI, LAVORI, contratto, daRestituire, prezzoInPiu, pianoPagamenti, num, euro } from './regole.js';

const R = FONTI.regole;
const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || String(x).trim() === '' ? vuoto(t) : esc(String(x)));
const soldi = (x, t) => (num(x) === null ? vuoto(t) : esc(euro(num(x))));
const giorno = (x, t) => { const d = data(x); return d ? esc(d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ')) : vuoto(t); };
const righe = (x, t) => (x && String(x).trim() ? String(x).trim().split(/\n+/).map((p) => esc(p)).join('<br>') : vuoto(t));
const nomeLavoro = (r) => { const n = LAVORI.find(([k]) => k === r.lavoro)?.[1]; return n && r.lavoro !== 'altro' ? n.toLowerCase() : null; };

export const TITOLI = {
  vizi: 'Denuncia dei difetti',
  diffida: 'Diffida ad adempiere',
  risoluzione: 'Scioglimento del contratto e restituzione',
  conformita: 'Richiesta dei documenti',
  extra: 'Contestazione del prezzo in più',
  recesso: 'Comunicazione di recesso',
  contratto: 'Traccia di contratto',
};

const OGGETTI = {
  vizi: 'Denuncia di difetti e difformità dei lavori e richiesta di rimedio',
  diffida: 'Diffida ad adempiere',
  risoluzione: 'Scioglimento del contratto e richiesta di restituzione',
  conformita: 'Richiesta di consegna di documenti',
  extra: 'Contestazione di importi non dovuti',
  recesso: 'Recesso dal contratto',
  contratto: 'Contratto per lavori',
};
export const oggetto = (tipo) => OGGETTI[tipo] || 'Comunicazione';

const testa = (r, tipo) => `<p class="destra">Spett.le ${v(r.ditta_nome, 'nome della ditta')}<br>${v(r.ditta_indirizzo, 'sede o PEC della ditta')}</p>
    <p>Raccomandata con ricevuta di ritorno o PEC</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(tipo))}</p>
    <p>Io sottoscritto/a ${v(r.nome, 'nome e cognome')}, ${v(r.indirizzo, 'indirizzo')},</p>`;
const lavori = (r) => `i lavori ${nomeLavoro(r) ? `(${esc(nomeLavoro(r))}) ` : ''}in ${v(r.luogo, 'indirizzo dei lavori')}`;
const firma = (r) => `<p>Per la risposta: ${v(r.recapito, 'email, PEC o telefono')}.</p>
    <p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const allegati = (l) => `<p>Allegati:</p><ul>${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

function vizi(r) {
  const t = contratto(r), consumo = t === 'vendita' && r.consumatore !== false;
  const basi = consumo ? 'degli artt. 131, 133 e 135-bis del codice del consumo'
    : { opera: 'degli artt. 2226 e 1668 del codice civile', appalto: 'degli artt. 1667 e 1668 del codice civile', vendita: 'degli artt. 1490 e 1495 del codice civile' }[t] || 'degli artt. 1667, 1668 e 2226 del codice civile';
  const gravi = r.gravita === 'edificio' ? ' e, trattandosi di gravi difetti dell\'immobile, dell\'art. 1669 del codice civile' : '';
  const chiedo = {
    sconto: `la riduzione del prezzo in proporzione ai difetti${num(r.costo_rimedio) !== null ? `, che quantifico in ${soldi(r.costo_rimedio)} sulla base di un preventivo` : ''}`,
    sciogliere: 'lo scioglimento del contratto, perché il lavoro è del tutto inadatto al suo uso, e la restituzione di quanto ho pagato',
  }[r.rimedio] || (consumo ? 'il ripristino della conformità con la riparazione o la sostituzione, senza spese' : 'l\'eliminazione dei difetti a vostre spese');
  return `${testa(r, 'vizi')}
    <p>premesso che avete eseguito ${lavori(r)}, consegnati il ${giorno(r.data_consegna, 'data di consegna')},</p>
    <p class="centro"><b>denuncio</b></p>
    <p>ai sensi e per gli effetti ${basi}${gravi}, i seguenti difetti e difformità, scoperti il ${giorno(r.data_scoperta, 'data della scoperta')}:</p>
    <p>${righe(r.descrizione, 'descrivi i difetti, uno per uno')}</p>
    ${r.riconosciuto === true ? '<p>Ricordo che avete già riconosciuto il problema, come risulta dalla nostra corrispondenza.</p>' : ''}
    <p class="centro"><b>e chiedo</b></p>
    <p>${chiedo}, salvo il risarcimento dei danni.</p>
    <p>Vi invito a fissare un sopralluogo e a comunicarmi per iscritto tempi e modi del rimedio entro ${vuoto('15')} giorni dal ricevimento di questa lettera, che vale anche come messa in mora e interruzione della prescrizione.</p>
    ${num(r.prezzo) !== null && num(r.pagato) !== null && num(r.prezzo) > num(r.pagato) ? `<p>Fino al rimedio sospendo, ai sensi dell'art. 1460 del codice civile, il pagamento della somma di ${soldi(r.costo_rimedio !== undefined ? Math.min(num(r.costo_rimedio) ?? 0, num(r.prezzo) - num(r.pagato)) || null : null, 'importo proporzionato al difetto')}.</p>` : ''}
    <p>In mancanza chiederò al giudice l'accertamento tecnico dei difetti e la tutela dei miei diritti, con addebito dei costi.</p>
    ${firma(r)}
    ${allegati(['fotografie con la data', 'contratto o preventivo', 'eventuale relazione di un tecnico o preventivo per il rimedio'])}`;
}

function diffida(r) {
  const g = num(r.giorni_diffida) > 0 ? Math.round(num(r.giorni_diffida)) : R.diffida.giorni;
  const corso = r.caso === 'in_corso';
  const opera = contratto(r) === 'opera';
  const base = corso ? (opera ? 'degli artt. 2224 e 1454 del codice civile' : 'degli artt. 1662 e 1454 del codice civile') : 'dell\'art. 1454 del codice civile';
  const fatto = { in_corso: 'i lavori non procedono secondo il contratto e a regola d\'arte', sparita: 'nonostante il pagamento, i lavori non sono stati eseguiti', detrazione: 'non avete consegnato o corretto quanto serve per la detrazione fiscale' }[r.caso]
    || (r.data_termine ? `i lavori dovevano essere finiti entro il ${giorno(r.data_termine)} e non lo sono` : 'i lavori sono in ritardo o fermi');
  const cosa = { in_corso: 'eliminare i difetti indicati e riprendere i lavori secondo il contratto e a regola d\'arte', sparita: 'eseguire i lavori concordati', detrazione: 'consegnare o correggere quanto indicato sopra' }[r.caso] || 'riprendere e completare i lavori';
  return `${testa(r, 'diffida')}
    <p>premesso che vi ho affidato ${lavori(r)}${num(r.prezzo) !== null ? ` per il prezzo di ${soldi(r.prezzo)}` : ''}${num(r.pagato) !== null ? `, di cui ho già pagato ${soldi(r.pagato)}` : ''};</p>
    <p>che ${fatto}, e in particolare:</p>
    <p>${righe(r.descrizione, 'descrivi i fatti, con le date')}</p>
    <p class="centro"><b>vi diffido</b></p>
    <p>ai sensi ${base}, a ${cosa} entro ${g} giorni dal ricevimento di questa lettera.</p>
    <p><b>Decorso inutilmente questo termine il contratto si intenderà senz'altro risoluto</b>, con obbligo di restituire le somme non dovute e di risarcire i danni.</p>
    ${firma(r)}
    ${allegati(['contratto, preventivo o messaggi con gli accordi', 'ricevute dei pagamenti', 'fotografie del cantiere'])}`;
}

function risoluzione(r) {
  const somma = daRestituire(r);
  const doppio = r.anticipo === 'caparra' && num(r.pagato) !== null;
  return `${testa(r, 'risoluzione')}
    <p>premesso che vi ho affidato ${lavori(r)} e ho pagato ${soldi(r.pagato, 'importo pagato')};</p>
    <p>${r.data_diffida ? `che il ${giorno(r.data_diffida)} avete ricevuto la mia diffida ad adempiere e il termine è scaduto senza che abbiate rispettato il contratto;` : `che non avete rispettato il contratto, come già contestato il ${vuoto('data della diffida')};`}</p>
    <p>${righe(r.descrizione, 'descrivi i fatti, con le date')}</p>
    <p class="centro"><b>comunico</b></p>
    <p>che il contratto è risolto per vostro inadempimento, ai sensi degli artt. 1453, 1454 e 1458 del codice civile,</p>
    <p class="centro"><b>e vi invito</b></p>
    <p>a restituirmi ${somma !== null && somma > 0 ? soldi(somma) : vuoto('importo da restituire')}${num(r.lavori_fatti) > 0 ? `, cioè quanto ho pagato meno il valore dei lavori utili già eseguiti (${soldi(r.lavori_fatti)})` : ''}, oltre agli interessi e salvo il risarcimento dei danni, entro ${vuoto('15')} giorni dal ricevimento, sul conto che vi indicherò.</p>
    ${doppio ? `<p>In alternativa, poiché la somma è stata versata come caparra confirmatoria, mi riservo di recedere dal contratto e di chiedere il doppio (${soldi(num(r.pagato) * 2)}), ai sensi dell'art. 1385 del codice civile.</p>` : ''}
    <p>Vi chiedo di ritirare materiali e attrezzi, previo accordo sul giorno, e di redigere insieme un verbale dello stato dei lavori. Questa lettera vale come messa in mora.</p>
    ${firma(r)}
    ${allegati(['diffida con la ricevuta', 'contratto o preventivo', 'ricevute dei pagamenti', 'fotografie dello stato dei lavori'])}`;
}

function conformita(r) {
  const d = r.caso === 'documenti' ? r.documento : r.causa_bonus === 'fattura' ? 'fattura' : 'entrambi';
  const conf = d !== 'fattura', fatt = d === 'fattura' || d === 'entrambi';
  return `${testa(r, 'conformita')}
    <p>premesso che avete eseguito ${lavori(r)}${r.data_consegna ? `, finiti il ${giorno(r.data_consegna)}` : ''},</p>
    <p class="centro"><b>vi chiedo</b></p>
    <p>di consegnarmi entro ${vuoto('15')} giorni dal ricevimento di questa lettera:</p>
    <ul>
      ${conf ? '<li>la dichiarazione di conformità dell\'impianto, completa della relazione sui materiali e del progetto o dello schema, come prevede l\'art. 7 del d.m. 22 gennaio 2008, n. 37;</li><li>la prova del deposito presso lo sportello unico per l\'edilizia del Comune, se dovuto (art. 11 dello stesso decreto);</li>' : ''}
      ${fatt ? '<li>la fattura delle somme che ho pagato, con la descrizione dei lavori;</li>' : ''}
      ${r.caso === 'detrazione' ? '<li>i documenti e le certificazioni necessari per la detrazione fiscale che avevate promesso;</li>' : ''}
      <li>i libretti, le garanzie e le schede dei prodotti installati.</li>
    </ul>
    ${r.descrizione ? `<p>${righe(r.descrizione)}</p>` : ''}
    <p>${conf ? 'In mancanza segnalerò la violazione alla Camera di commercio, competente per le sanzioni previste dall\'art. 15 del decreto, e mi' : 'In mancanza mi'} riservo di chiedere il risarcimento dei danni, compresa l'eventuale perdita di detrazioni fiscali.</p>
    ${firma(r)}
    ${allegati(['contratto o preventivo', 'ricevute dei pagamenti'])}`;
}

function extra(r) {
  const x = prezzoInPiu(r);
  const motivo = {
    ditta: r.extra_scritto === true ? 'le parti avevano stabilito un prezzo per l\'intera opera: le aggiunte, anche autorizzate, non danno diritto a un compenso ulteriore, salvo diverso accordo (art. 1659 del codice civile)' : 'non ho autorizzato i lavori indicati come aggiuntivi, e l\'autorizzazione va provata per iscritto (art. 1659 del codice civile)',
    mie: 'riconosco il compenso per le sole modifiche che ho chiesto, ma contesto le voci non ordinate da me e chiedo il conteggio dettagliato (art. 1661 del codice civile)',
    necessarie: 'sulle modifiche che indicate come necessarie non c\'è stato un accordo, e in mancanza il prezzo non può essere fissato da una sola parte (art. 1660 del codice civile)',
    costi: 'l\'aumento dei costi dà diritto a una revisione solo se imprevedibile e solo per la parte che supera un decimo del prezzo (art. 1664 del codice civile)',
    niente: 'non avete spiegato da che cosa dipende l\'aumento, e il prezzo concordato vincola entrambi',
  }[r.motivo_extra];
  const base = r.tipo_prezzo === 'nessuno' ? `il prezzo non era stato concordato: va quindi determinato secondo le tariffe e gli usi e, in mancanza, dal giudice (${contratto(r) === 'opera' ? 'art. 2225' : 'art. 1657'} del codice civile)` : motivo;
  return `${testa(r, 'extra')}
    <p>premesso che vi ho affidato ${lavori(r)}${r.tipo_prezzo === 'nessuno' ? '' : ` per il prezzo concordato di ${soldi(r.prezzo, 'prezzo concordato')}`} e che ora mi chiedete ${soldi(r.prezzo_chiesto, 'importo chiesto')},</p>
    <p class="centro"><b>contesto</b></p>
    <p>la richiesta${x.contestabile ? ` per ${soldi(x.contestabile)}` : ''}, perché ${base ? base : vuoto('motivo della contestazione')}.</p>
    ${r.descrizione ? `<p>${righe(r.descrizione)}</p>` : ''}
    <p class="centro"><b>e vi chiedo</b></p>
    <p>di inviarmi entro ${vuoto('10')} giorni il dettaglio di ogni voce, con quantità, prezzi e prova della mia autorizzazione. Resto disponibile a pagare la parte non contestata, pari a ${vuoto('importo')}.</p>
    <p>Questa lettera non vale come riconoscimento di alcun debito ulteriore.</p>
    ${firma(r)}
    ${allegati(['preventivo o contratto', 'messaggi ed email', 'conto ricevuto'])}`;
}

function recesso(r, esito) {
  const opera = contratto(r) === 'opera';
  return `${testa(r, 'recesso')}
    <p>premesso che il ${giorno(r.data_contratto, 'data del contratto')} vi ho affidato ${lavori(r)},</p>
    <p class="centro"><b>comunico</b></p>
    <p>${esito?.ripensamento
    ? 'il mio recesso dal contratto, ai sensi degli artt. 52 e 54 del codice del consumo. Vi invito a rimborsarmi le somme versate entro 14 giorni dal ricevimento di questa comunicazione, come prevede l\'art. 56 dello stesso codice.'
    : `il mio recesso dal contratto, ai sensi dell'art. ${opera ? '2227' : '1671'} del codice civile. Vi chiedo di sospendere subito i lavori e di inviarmi entro ${vuoto('15')} giorni il conto documentato delle spese sostenute, dei lavori eseguiti e del mancato guadagno.`}</p>
    ${r.descrizione ? `<p>${righe(r.descrizione)}</p>` : ''}
    <p>Vi propongo di fare insieme, il ${vuoto('data')}, un verbale dello stato dei lavori e dei materiali presenti.</p>
    ${firma(r)}
    ${allegati(['contratto o preventivo', 'ricevute dei pagamenti'])}`;
}

function contrattoDoc(r) {
  const p = pianoPagamenti(r);
  const perc = (n) => `${(Math.round(n * 10) / 10).toLocaleString('it-IT')}%`;
  return `<p class="centro"><b>Contratto per lavori</b><br><small>traccia semplice, da completare e far leggere a un tecnico o a un avvocato se l'importo è alto</small></p>
    <p><b>Tra</b> ${v(r.nome, 'nome e cognome')}, ${v(r.indirizzo, 'indirizzo')}, codice fiscale ${vuoto('codice fiscale')} (il committente)<br><b>e</b> ${v(r.ditta_nome, 'nome della ditta')}, ${v(r.ditta_indirizzo, 'sede e PEC')}, partita IVA ${vuoto('partita IVA')} (la ditta).</p>
    <ol>
      <li><b>Lavori.</b> La ditta esegue a regola d'arte, con materiali e mezzi propri, in ${v(r.luogo, 'indirizzo dei lavori')}: ${righe(r.descrizione, 'descrizione dei lavori, materiali, marche, quantità')}. Il preventivo del ${vuoto('data')} è allegato e fa parte del contratto.</li>
      <li><b>Prezzo.</b> Il prezzo è di ${soldi(r.prezzo, 'importo')} IVA ${vuoto('compresa o esclusa, e aliquota')}, a corpo, cioè unico per tutta l'opera. Comprende smaltimento dei rifiuti, pulizia finale e ${vuoto('altro')}.</li>
      <li><b>Modifiche.</b> Ogni modifica o lavoro in più vale solo se concordato per iscritto prima di eseguirlo, con prezzo e nuovi tempi. In mancanza non è dovuto alcun compenso.</li>
      <li><b>Tempi.</b> I lavori cominciano il ${giorno(r.data_inizio, 'data di inizio')} e finiscono entro il ${p.fine ? giorno(p.fine.toISOString().slice(0, 10)) : vuoto('data di fine')}, salvo cause non dipendenti dalla ditta, comunicate subito per iscritto.</li>
      <li><b>Penale.</b> Per ogni giorno di ritardo la ditta paga ${soldi(r.penale_giorno, 'importo')}, trattenuti dal saldo. Resta dovuto il risarcimento del danno ulteriore.</li>
      <li><b>Pagamenti.</b> Con bonifico, dietro fattura:
        ${p.righe.length ? `<table><tbody>${p.righe.map((x) => `<tr><td>${esc(x.quando)}</td><td>${perc(x.percento)}</td><td>${x.importo === null ? vuoto('importo') : esc(euro(x.importo))}</td></tr>`).join('')}</tbody></table>` : vuoto('piano dei pagamenti')}
        I pagamenti prima della verifica finale sono semplici acconti e non valgono come accettazione dei lavori.</li>
      <li><b>Verifiche.</b> Il committente può controllare i lavori in ogni momento. Alla fine le parti fanno la verifica e scrivono un verbale con le eventuali riserve. La somma trattenuta a garanzia si paga dopo l'eliminazione dei difetti segnati nel verbale.</li>
      <li><b>Documenti.</b> Prima di cominciare la ditta consegna visura, DURC, documenti sulla sicurezza, patente a crediti se dovuta e polizza di responsabilità civile. Alla fine consegna le dichiarazioni di conformità degli impianti (d.m. 37/2008), libretti, garanzie e i documenti per le detrazioni fiscali.</li>
      <li><b>Operai e subappalto.</b> La ditta applica ai dipendenti il contratto collettivo ${vuoto('nome del contratto collettivo')}, che riporta anche in fattura. Il subappalto è ammesso solo se autorizzato per iscritto.</li>
      <li><b>Scioglimento.</b> Il committente può sciogliere il contratto, con una comunicazione scritta ai sensi dell'art. 1456 del codice civile, se i lavori restano fermi per più di ${vuoto('10')} giorni consecutivi senza giustificazione, se la ditta subappalta senza autorizzazione o se non consegna i documenti previsti al punto 8.</li>
      <li><b>Garanzia.</b> Restano ferme le garanzie di legge per difetti e gravi difetti (artt. 1667, 1668, 1669 e 2226 del codice civile) e quelle del codice del consumo.</li>
    </ol>
    <p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p>
    <p>Il committente ${vuoto('firma')}</p><p>La ditta ${vuoto('firma')}</p>
    ${allegati(['preventivo dettagliato', 'eventuale progetto', 'visura, DURC e polizza della ditta'])}`;
}

const FN = { vizi, diffida, risoluzione, conformita, extra, recesso, contratto: contrattoDoc };

/** Il tipo di documento: quello scelto o quello consigliato dall'esito. */
export const tipoLettera = (r = {}, esito = null) => (FN[r.lettera] ? r.lettera : esito?.lettera || null);

/** Il documento in HTML, da stampare o copiare. '' se non serve. */
export function lettera(r = {}, esito = null) {
  const t = tipoLettera(r, esito);
  return r.caso && t ? FN[t](r, esito) : '';
}
