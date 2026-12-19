// Le lettere di «La bolletta dell'acqua»: tutela per perdita occulta, eccezione di prescrizione, rimborso della depurazione,
// verifica del contatore, rateizzazione, reclamo e traccia per la conciliazione. I campi mancanti restano evidenziati.
// Nessun dato lascia il dispositivo: la lettera la firma e la manda la persona.

import { esc } from './comune/interfaccia.js';
import { fmtEur, fmtNum, lungo, perditaOcculta, prescrizione, indennizzo, consumo } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(lungo(s)) : vuoto(t));
const euro = (n, t = 'importo') => (n === undefined || n === null || n === '' ? vuoto(t) : esc(fmtEur(Number(n))));
const mc = (n, t = 'metri cubi') => (n === undefined || n === null || n === '' ? vuoto(t) : `${esc(fmtNum(Number(n)))} metri cubi`);

export const TITOLI = {
  perdita: 'Richiesta di tutela per perdita occulta',
  prescrizione: 'Eccezione di prescrizione',
  depurazione: 'Richiesta di rimborso della depurazione',
  contatore: 'Richiesta di verifica del contatore',
  rate: 'Richiesta di pagamento a rate',
  reclamo: 'Reclamo scritto',
  conciliazione: 'Traccia per la domanda di conciliazione',
};

export function oggetto(r, tipo) {
  const b = r.riferimento ? ` n. ${r.riferimento}` : '';
  const testi = {
    perdita: `Servizio idrico, bolletta${b}: richiesta delle tutele per perdita occulta (art. 19 del TIMSII)`,
    prescrizione: `Servizio idrico, bolletta${b}: eccezione di prescrizione biennale (art. 1, comma 4, legge 205/2017)`,
    depurazione: 'Servizio idrico: richiesta di rimborso della quota di depurazione non dovuta (Corte cost. 335/2008)',
    contatore: 'Servizio idrico: richiesta di verifica del misuratore (art. 28 della RQSII)',
    rate: `Servizio idrico, bolletta${b}: richiesta di rateizzazione`,
    reclamo: `Servizio idrico: reclamo scritto${b ? ` - bolletta${b}` : ''}`,
    conciliazione: 'Domanda al Servizio Conciliazione ARERA, settore idrico',
  };
  return `${testi[tipo]}${r.codice_fornitura ? ` - codice utente ${r.codice_fornitura}` : ''}`;
}

const testa = (r, tipo) => `<p class="destra">Spett.le ${v(r.gestore, 'nome del gestore')}<br>Servizio clienti e reclami<br>${vuoto('PEC, email o indirizzo per i reclami scritto in bolletta')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, tipo))}</p>`;
const chi = (r) => (r.contatore_tipo === 'condominio'
  ? `Il/La sottoscritto/a ${vuoto('nome dell\'amministratore')}, amministratore del condominio di ${v(r.indirizzo, 'indirizzo')}, codice utente ${v(r.codice_fornitura, 'codice utente')}, recapito ${v(r.recapito, 'PEC, email o indirizzo')},`
  : `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, intestatario/a del contratto per l'immobile in ${v(r.indirizzo, 'indirizzo della casa')}, codice utente ${v(r.codice_fornitura, 'codice utente')}, recapito per la risposta ${v(r.recapito, 'PEC, email o indirizzo')},`);
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${r.contatore_tipo === 'condominio' ? vuoto('nome dell\'amministratore') : v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const bolletta = (r) => `bolletta n. ${v(r.riferimento, 'numero')}${r.data_emissione ? ` del ${giorno(r.data_emissione)}` : ''}${r.data_scadenza ? `, con scadenza ${giorno(r.data_scadenza)}` : ''}${r.importo ? `, di ${euro(r.importo)}` : ''}`;

const SOSPESA = {
  senza_mora: 'la fornitura è stata limitata o sospesa senza l\'invio della comunicazione di costituzione in mora (art. 10.1, lettera c, del REMSI): spetta l\'indennizzo automatico di 30 euro',
  pagato: 'la fornitura è stata limitata o sospesa anche se l\'avvenuto pagamento era stato comunicato nei tempi previsti (art. 10.1, lettera d, del REMSI): spetta l\'indennizzo automatico di 30 euro',
  anticipo: 'la fornitura è stata limitata o sospesa in anticipo sul termine indicato, nonostante la richiesta di rateizzazione o senza il sollecito bonario (art. 10.2 del REMSI): spetta l\'indennizzo automatico di 10 euro',
  bonus: 'la fornitura è stata sospesa benché l\'utenza benefici del bonus sociale idrico e quindi non sia disalimentabile (artt. 2, 8.2 e 10.1, lettera a, del REMSI): spetta l\'indennizzo automatico di 30 euro',
};

/** I fatti e le richieste del reclamo, secondo il caso. */
function contenutoReclamo(r, oggi) {
  const base = { fatti: [], chiede: [] };
  const { fatti, chiede } = base;
  if (r.caso === 'alta') {
    const c = consumo(r);
    fatti.push(`la ${bolletta(r)} riporta un consumo di ${mc(r.mc)}${r.periodo_dal && r.periodo_al ? ` dal ${giorno(r.periodo_dal)} al ${giorno(r.periodo_al)}` : ''}${c.stato === 'ok' && c.medioGiorno ? `, pari a ${esc(fmtNum(c.litriGiorno, 0))} litri al giorno contro i ${esc(fmtNum(c.medioGiorno, 0))} del consumo medio annuo indicato in bolletta` : ''}`);
    fatti.push(`la lettura del contatore rilevata dal/dalla sottoscritto/a il ${vuoto('data')} è di ${vuoto('cifra')} metri cubi (foto allegata)${r.tipo_consumi === 'stimati' ? ', mentre la bolletta è calcolata su consumi stimati' : ''}`);
    chiede.push('la verifica delle letture e dei consumi fatturati, con la copia delle evidenze di lettura (art. 7.4 del TIMSII)', 'la rettifica della bolletta, se i dati risultano errati, e l\'accredito delle somme non dovute (artt. 43 e 44 della RQSII)');
  } else if (r.caso === 'ritardo') {
    const i = indennizzo(r, oggi);
    if (i.stato === 'si') {
      fatti.push(`la prestazione «${esc(i.standard.nome)}» è soggetta a uno standard specifico (${esc(i.standard.articolo)})`);
      fatti.push(r.data_richiesta ? `il termine decorre dal ${giorno(r.data_richiesta)} e la prestazione ${r.data_fatto ? `è stata eseguita il ${giorno(r.data_fatto)}` : 'non risulta ancora eseguita'}` : `lo standard non è stato rispettato${r.ore !== undefined ? ` (${esc(fmtNum(r.ore))} ore)` : ''} il ${vuoto('data')}`);
      chiede.push(`il riconoscimento dell'indennizzo automatico di ${esc(fmtEur(i.euro))} nella prima bolletta utile`);
      if (!r.data_fatto && r.data_richiesta) chiede.push('l\'esecuzione immediata della prestazione');
    }
  } else if (r.caso === 'non_pagata') {
    fatti.push(SOSPESA[r.sospesa] || vuoto('descrivi il problema'));
    chiede.push('la riattivazione immediata della fornitura', 'il riconoscimento dell\'indennizzo automatico, senza addebito dei costi di limitazione, sospensione e riattivazione (art. 10.3 del REMSI)');
  } else if (r.caso === 'bonus') {
    fatti.push(`il nucleo familiare ha un'attestazione ISEE valida, rilasciata il ${vuoto('data')}, entro la soglia per il bonus sociale idrico, e non ha ricevuto il bonus`);
    chiede.push('di conoscere l\'esito delle verifiche e il motivo del mancato riconoscimento (artt. 7 e 14 dell\'allegato A alla delibera ARERA 63/2021/R/com)', 'il riconoscimento del bonus per tutto il periodo di agevolazione');
  } else if (r.caso === 'contratto') {
    fatti.push(r.domiciliazione === true ? 'è stato chiesto o trattenuto un deposito cauzionale, benché le bollette siano pagate con domiciliazione e il consumo annuo non superi 500 metri cubi (art. 3.6 della delibera ARERA 86/2013/R/idr)' : `è stato chiesto o trattenuto un deposito cauzionale di ${vuoto('importo')} (${vuoto('motivo: oltre tre mesi di consumo, non restituito, bonus sociale')})`);
    chiede.push('la restituzione del deposito non dovuto, con gli interessi legali (artt. 3-5 della delibera ARERA 86/2013/R/idr)');
  } else if (r.caso === 'qualita') {
    fatti.push({ torbida: `dal ${vuoto('data')} l'acqua fornita è torbida, colorata o ha un odore anomalo (foto allegate)`, ordinanza: `dal ${vuoto('data')} un'ordinanza del Sindaco di ${vuoto('Comune')} vieta o limita l'uso dell'acqua per bere e cucinare`, manca: `la fornitura è mancata o è stata insufficiente dal ${vuoto('data e ora')} al ${vuoto('data e ora')}` }[r.qualita] || vuoto('descrivi il problema'));
    chiede.push(...({
      torbida: ['un intervento di verifica e l\'esito delle analisi', 'di conoscere le cause e i tempi di ripristino'],
      ordinanza: ['di sapere quando è stato attivato il servizio sostitutivo e, se oltre 48 ore, l\'indennizzo automatico (artt. 3 e 5 della RQTI)', 'le riduzioni eventualmente previste dalla Carta dei servizi o dal regolamento di utenza per il periodo di divieto'],
      manca: ['di conoscere le cause, la durata e se l\'interruzione era programmata e con quale preavviso', 'gli indennizzi automatici dovuti se gli standard di 24 ore di durata, 48 ore di preavviso o 48 ore per il servizio sostitutivo non sono stati rispettati (artt. 3 e 5 della RQTI)'],
    }[r.qualita] || [vuoto('cosa chiedi')]));
  }
  if (!fatti.length) fatti.push(vuoto('descrivi i fatti, con le date'));
  if (!chiede.length) chiede.push(vuoto('cosa chiedi'));
  return base;
}

const lista = (x) => `<ol>${x.map((t) => `<li>${t};</li>`).join('')}</ol>`;

/** r: le risposte; tipo: una chiave di TITOLI; oggi: 'AAAA-MM-GG'. */
export function lettera(r, tipo, oggi) {
  const T = testa(r, tipo);
  if (tipo === 'perdita') {
    const p = perditaOcculta(r);
    const ok = p.stato === 'ok';
    return `${T}<p>${chi(r)}</p><p>premesso che:</p>
      ${lista([`la ${bolletta(r)} riporta un consumo di ${mc(r.mc)} dal ${giorno(r.periodo_dal, 'data')} al ${giorno(r.periodo_al, 'data')}`,
    `il consumo medio di riferimento per lo stesso periodo è di ${r.storico_mc ? mc(r.storico_mc) : ok ? `circa ${mc(Math.round((p.riferimento * consumo(r).giorni) / 1000))}, ricavato dal consumo medio annuo indicato in bolletta` : vuoto('metri cubi')}, quindi il consumo è pari ad almeno il doppio`,
    `l'aumento dipende da una perdita a valle del contatore, non visibile e non rintracciabile con la normale diligenza, in ${vuoto('punto della perdita, es. tubo interrato nel cortile')}`,
    r.perdita_riparata === false ? 'la riparazione è in corso' : `la perdita è stata riparata il ${giorno(r.data_riparazione, 'data')}, come risulta dai documenti allegati`])}
      <p>CHIEDE</p>
      ${lista([`l'attivazione delle tutele per le perdite occulte previste dall'art. 19 dell'allegato A alla delibera ARERA 218/2016/R/idr (TIMSII) e dal regolamento di utenza, per la bolletta indicata e per quelle dei mesi successivi${ok && p.supera ? `, sul volume eccedente di circa ${mc(p.eccedente)}` : ''}`,
    'l\'esonero dalle tariffe di fognatura e depurazione sul volume eccedente, disperso nell\'ambiente',
    'per l\'acquedotto, l\'applicazione al volume eccedente di una tariffa non superiore alla metà della tariffa base, o della condizione migliore prevista dal gestore',
    'il ricalcolo della bolletta e, intanto, la sospensione del termine di pagamento, o in alternativa la rateizzazione prevista dall\'art. 42 dell\'allegato A alla delibera 655/2015/R/idr (RQSII)'])}
      <p>Allega: copia della bolletta; fattura o dichiarazione di chi ha riparato; foto della perdita e del contatore con la lettura; copia del documento d'identità.</p>${firma(r)}`;
  }
  if (tipo === 'prescrizione') {
    const p = prescrizione(r);
    const data = p.sicuro && p.stato !== 'no' ? (p.stato === 'si' ? p.sicuro : p.limite) : null;
    return `${T}<p>${chi(r)}</p>
      <p>ricevuta la ${bolletta(r)}, che fattura consumi dal ${giorno(r.consumi_dal, 'data')}${r.consumi_al ? ` al ${giorno(r.consumi_al)}` : ''},</p>
      <p>ECCEPISCE LA PRESCRIZIONE</p>
      <p>ai sensi dell'art. 1, comma 4, della legge 27 dicembre 2017, n. 205, come modificato dalla legge 160/2019, e dell'allegato B alla delibera ARERA 547/2019/R/idr, di tutti gli importi relativi a consumi risalenti a più di due anni, calcolati dal termine entro cui il gestore era tenuto a emettere la fattura${data ? `: in particolare i consumi fino al ${giorno(data)}${p.stato === 'forse' ? ', secondo i periodi di fatturazione applicati,' : ' e quelli successivi i cui periodi di fatturazione risultino scaduti da più di due anni'}` : ''}.</p>
      <p>Dichiara di non voler pagare gli importi prescritti.</p>
      <p>CHIEDE</p>
      ${lista(['lo storno degli importi prescritti e l\'emissione di una bolletta corretta, limitata ai consumi non prescritti', 'l\'indicazione dei singoli periodi di fatturazione e dei relativi consumi', ...(r.avviso_prescrizione === false ? ['di chiarire perché la bolletta non contiene la pagina iniziale con l\'avviso e l\'ammontare degli importi oltre i due anni, prevista dall\'art. 3 dello stesso allegato B'] : []), 'che gli importi prescritti non siano addebitati con la domiciliazione e che non sia avviata la costituzione in mora'])}
      <p>La presente vale anche come reclamo scritto.</p>
      <p>Allega: copia della bolletta; copia del documento d'identità.</p>${firma(r)}`;
  }
  if (tipo === 'depurazione') {
    const perche = { assente: 'la fognatura che serve l\'immobile non è collegata a un impianto di depurazione', fermo: 'l\'impianto di depurazione che serve l\'immobile è o è stato inattivo', lavori: 'l\'impianto di depurazione che serve l\'immobile non è ancora attivo', pozzo: 'l\'immobile non è allacciato alla pubblica fognatura' }[r.depuratore];
    return `${T}<p>${chi(r)}</p><p>premesso che:</p>
      ${lista([perche || vuoto('il depuratore non c\'è o è fermo'), `dal ${giorno(r.depurazione_dal, 'data')} ha pagato nelle bollette la quota di depurazione${r.depurazione_pagata ? `, per un totale di ${euro(r.depurazione_pagata)}` : ''}`,
    'la Corte costituzionale, con la sentenza n. 335 del 2008, ha dichiarato illegittimo l\'art. 155, comma 1, del d.lgs. 152/2006 nella parte in cui prevedeva che la quota fosse dovuta anche quando gli impianti mancano o sono temporaneamente inattivi'])}
      <p>CHIEDE</p>
      ${lista([`la restituzione di ${euro(r.depurazione_pagata, 'importo')}, con gli interessi (art. 2033 del codice civile; art. 8-sexies del d.l. 208/2008)`, 'che la quota non sia più addebitata finché il servizio non è attivo',
    'se il gestore ritiene dovuta una parte per lavori programmati, l\'indicazione dell\'atto di avvio dell\'affidamento, dei tempi previsti e del conto degli oneri (art. 8-sexies, commi 1, 2 e 5, del d.l. 208/2008)'])}
      <p>La presente interrompe la prescrizione e vale come reclamo scritto.</p>
      <p>Allega: copia delle bollette pagate; copia del documento d'identità.</p>${firma(r)}`;
  }
  if (tipo === 'contatore') {
    return `${T}<p>${chi(r)}</p><p>poiché il contatore matricola ${vuoto('matricola')} ${vuoto('gira a rubinetti chiusi / è fermo / è illeggibile / segna consumi non spiegabili')},</p>
      <p>CHIEDE</p>
      ${lista(['la verifica del misuratore entro 10 giorni lavorativi e la comunicazione dell\'esito (artt. 28, 29 e 67 dell\'allegato A alla delibera ARERA 655/2015/R/idr, RQSII)', 'di conoscere prima dell\'intervento il costo eventualmente addebitato se il contatore risulta regolare',
    'se il contatore è guasto, la sostituzione gratuita e la ricostruzione dei consumi con il consumo medio annuo, dall\'ultima lettura disponibile (art. 30 della RQSII e art. 11.3 del TIMSII)', 'la sospensione dei solleciti sulle bollette contestate fino alla risposta'])}
      <p>Per l'appuntamento è disponibile ${vuoto('giorni e orari')}.</p>${firma(r)}`;
  }
  if (tipo === 'rate') {
    const mora = r.caso === 'non_pagata' && !!r.data_sollecito;
    return `${T}<p>${chi(r)}</p><p>in relazione alla ${bolletta(r)}${!mora && r.importo_medio ? `, che supera di oltre l'80% l'addebito medio degli ultimi 12 mesi (${euro(r.importo_medio)})` : ''},</p>
      <p>CHIEDE</p>
      <p>${mora ? 'ai sensi dell\'art. 5 dell\'allegato A alla delibera ARERA 311/2019/R/idr (REMSI), un piano di rateizzazione dell\'importo oggetto di costituzione in mora della durata di almeno 12 mesi, con rate non cumulabili. Si impegna a pagare la prima rata insieme all\'adesione, entro il quinto giorno prima del termine indicato nella costituzione in mora.' : 'ai sensi dell\'art. 42 dell\'allegato A alla delibera ARERA 655/2015/R/idr (RQSII), un piano di rateizzazione con rate non cumulabili e con la stessa periodicità della fatturazione, o con una diversa concordata.'}</p>
      <p>Chiede inoltre che non siano avviate la costituzione in mora, la limitazione o la sospensione della fornitura${mora ? ' (artt. 7.9 e 8.4 del REMSI)' : ''}${mora ? '' : ', e che gli interessi di dilazione non siano applicati se l\'importo dipende da un conguaglio o da un ritardo del gestore (art. 42.5)'}.</p>
      <p>Allega: copia della bolletta${mora ? ' e della costituzione in mora' : ''}.</p>${firma(r)}`;
  }
  if (tipo === 'reclamo') {
    const c = contenutoReclamo(r, oggi);
    return `${T}<p>${chi(r)}</p><p>espone che:</p>${lista(c.fatti)}<p>CHIEDE</p>${lista(c.chiede)}
      <p>Chiede una risposta scritta e motivata entro 30 giorni lavorativi (artt. 46, 50 e 67 dell'allegato A alla delibera ARERA 655/2015/R/idr, RQSII). In mancanza, o se la risposta non sarà soddisfacente, si rivolgerà al Servizio Conciliazione ARERA.</p>
      <p>Allega: ${vuoto('bolletta, foto, ricevute')}.</p>${firma(r)}`;
  }
  if (tipo === 'conciliazione') {
    return `<p class="oggetto">${esc(oggetto(r, tipo))}</p>
      <p>Questi sono i dati che la domanda online richiede (artt. 7.4 e 7.5 del TICO). Si compila sul sito del Servizio Conciliazione con SPID o CIE.</p>
      <ol>
        <li>Utente: ${v(r.nome, 'nome e cognome')}; telefono ${vuoto('telefono')}; email ${v(r.recapito, 'email')}.</li>
        <li>Gestore: ${v(r.gestore, 'nome del gestore')}.</li>
        <li>Fornitura: codice utente ${v(r.codice_fornitura, 'codice utente')}, immobile in ${v(r.indirizzo, 'indirizzo')}.</li>
        <li>Oggetto e valore: ${vuoto('cosa contesti')}, ${euro(r.importo || r.depurazione_pagata, 'valore in euro')}.</li>
        <li>Fatti: il ${giorno(r.data_reclamo, 'data del reclamo')} è stato inviato un reclamo scritto al gestore. ${r.risposta === 'insoddisfacente' ? `La risposta del ${vuoto('data')} non è soddisfacente perché ${vuoto('motivo')}.` : 'Sono trascorsi 50 giorni senza risposta.'}</li>
        <li>Richiesta: ${vuoto('cosa vuoi ottenere: ricalcolo, rimborso, indennizzo, rate')}.</li>
      </ol>
      <p>Da allegare: copia del reclamo, ricevuta di invio o di consegna, risposta del gestore se c'è, bollette e prove; se ti rappresenta un'associazione, la delega.</p>
      <p>Da dichiarare: che per la stessa controversia non è in corso e non è stato già fatto un altro tentativo di conciliazione; la data di invio del reclamo; che le informazioni sono vere.</p>`;
  }
  return '';
}
