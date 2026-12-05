// Le lettere di «Problemi con la banca». I campi mancanti restano evidenziati,
// da completare. Nessun dato lascia il dispositivo: la lettera la firma e la manda la persona.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { fmtEur } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const euro = (n, t = 'importo') => (n === undefined || n === null || n === '' ? vuoto(t) : esc(fmtEur(n)));

const TITOLI = {
  reclamo: 'Reclamo',
  reclamo_nuovo: 'Reclamo (nuova presentazione)',
  conto_base: 'Richiesta di apertura di un conto di base',
  reclamo_conto_base: 'Reclamo per il rifiuto o la mancata apertura del conto di base',
  penale_trasferimento: 'Trasferimento del conto di pagamento fuori termine: richiesta della penale ex art. 126-septiesdecies TUB',
  spese_trasferimento: 'Richiesta di rimborso delle spese addebitate per il trasferimento del conto',
  surroga: 'Surrogazione del mutuo ex art. 120-quater TUB',
  estinzione: 'Estinzione anticipata del mutuo senza penale ex art. 120-ter TUB',
  sospensione: 'Domanda di sospensione delle rate del mutuo - Fondo di solidarietà mutui prima casa',
  contesta_modifica: 'Contestazione della proposta di modifica unilaterale del contratto (art. 118 TUB)',
  recesso_modifica: 'Recesso dal contratto a seguito di proposta di modifica unilaterale (art. 118 TUB)',
  rettifica: 'Richiesta di accesso e di rettifica dei dati segnalati',
  contesta_segnalazione: 'Contestazione della segnalazione in banca dati senza preavviso',
  accesso_dati: 'Richiesta di accesso ai dati segnalati in banche dati creditizie',
};

const titoloDi = (d) => (d.tipo === 'reclamo' && d.nuovo ? TITOLI.reclamo_nuovo : TITOLI[d.tipo] || 'Comunicazione');

export function oggetto(r, esito) {
  const d = esito.documento || {};
  return `${titoloDi(d)}${r.rapporto ? ` - rapporto n. ${r.rapporto}` : ''}`;
}

/** Destinatario: di solito l'ufficio reclami della banca (o della società finanziaria). */
export function destinatario(r) {
  return { nome: r.banca || null, pec: r.pec_banca || null };
}

const testa = (r, esito) => {
  const dest = destinatario(r);
  const ufficio = ['conto_base', 'sospensione'].includes(esito.documento?.tipo) ? '' : '<br>Ufficio reclami';
  return `<p class="destra">Spett.le ${dest.nome ? esc(dest.nome) : vuoto('nome della banca')}${ufficio}<br>PEC: ${dest.pec ? esc(dest.pec) : vuoto('PEC o indirizzo della banca')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, esito))}</p>`;
};
const chi = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${vuoto('codice fiscale')}, residente in ${v(r.indirizzo, 'indirizzo')}${r.rapporto ? `, titolare del rapporto n. ${esc(r.rapporto)}` : ''}, recapito per le comunicazioni ${v(r.recapito, 'PEC o email')},`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const abf = '<p>In mancanza di riscontro nei termini previsti dalle Disposizioni della Banca d\'Italia, o in caso di risposta insoddisfacente, il/la sottoscritto/a si riserva di presentare ricorso all\'Arbitro Bancario Finanziario e di inviare un esposto alla Banca d\'Italia.</p>';

export function lettera(r, esito) {
  const d = esito.documento;
  if (!d) return '';
  const T = testa(r, esito);

  if (d.tipo === 'reclamo') {
    return `${T}
      <p>${chi(r)}</p>
      <p>PRESENTA RECLAMO</p>
      <p>per i seguenti fatti${r.data_fatti ? `, avvenuti il ${giorno(r.data_fatti)}` : ''}: ${r.descrizione ? esc(r.descrizione) : vuoto('descrivi i fatti, con date e importi, e cosa non va')}.</p>
      ${d.nuovo && r.data_reclamo ? `<p>Il presente reclamo ripropone la questione già sollevata con il reclamo ricevuto dalla banca il ${giorno(r.data_reclamo)}.</p>` : ''}
      <p>CHIEDE</p>
      <p>${r.importo_richiesto ? `la restituzione della somma di ${euro(r.importo_richiesto)}, oltre agli interessi, e ` : ''}${vuoto('cosa chiedi: rimborso, storno, correzione, documenti')}.</p>
      <p>Chiede inoltre una risposta scritta entro ${r.servizio === 'pagamenti' ? '15 giornate lavorative, come previsto per i servizi di pagamento' : '60 giorni dalla ricezione'} (Disposizioni della Banca d'Italia sulla trasparenza, Sezione XI, paragrafo 3).</p>
      ${abf}
      <p>Allegati: ${vuoto('copia del documento d\'identità, estratti conto, contratto, corrispondenza')}.</p>
      ${firma(r)}`;
  }

  if (d.tipo === 'conto_base') {
    const g = d.gratuito;
    return `${T}
      <p>${chi(r)}</p>
      <p>CHIEDE</p>
      <p>l'apertura di un conto di base ai sensi degli articoli 126-noviesdecies e seguenti del d.lgs. 385/1993 (Testo unico bancario)${g === 'isee' ? ', nella forma senza spese ed esente dall\'imposta di bollo prevista dall\'art. 4 del D.M. 3 maggio 2018, n. 70' : g === 'pensione' ? ', nella forma gratuita prevista dall\'art. 5 del D.M. 3 maggio 2018, n. 70 per i titolari di trattamenti pensionistici' : ''}.</p>
      <p>A tal fine DICHIARA</p>
      <p>- di soggiornare legalmente nell'Unione europea;<br>
      - di non essere titolare di un altro conto di base;<br>
      - ${r.altro_conto === true ? `di essere titolare in Italia di un altro conto di pagamento presso ${vuoto('banca')}, ${r.chiudo_vecchio === true ? 'che sarà trasferito o chiuso' : vuoto('che sarà trasferito / del quale ho ricevuto comunicazione di chiusura')}` : 'di non essere titolare in Italia di altri conti di pagamento che consentono di utilizzare i servizi dell\'allegato A del Testo unico bancario'};<br>
      ${g === 'isee' ? `- che il proprio ISEE in corso di validità è pari a ${euro(r.isee, 'valore ISEE')}, inferiore a 11.600 euro (dichiarazione resa ai sensi degli artt. 46 e 47 del d.P.R. 445/2000).` : g === 'pensione' ? `- di avere diritto a trattamenti pensionistici per un importo lordo annuo complessivo di ${euro(r.pensione_lorda, 'pensione lorda annua')}, non superiore a 18.000 euro.` : '- di accettare il canone annuo onnicomprensivo previsto per il conto di base.'}</p>
      <p>Chiede che l'eventuale rifiuto sia comunicato per iscritto, con le motivazioni, entro dieci giorni lavorativi dalla ricezione della richiesta (art. 126-vicies, comma 2, TUB).</p>
      <p>Allegati: copia del documento d'identità e del codice fiscale${g === 'isee' ? ', attestazione ISEE' : ''}.</p>
      ${firma(r)}`;
  }

  if (d.tipo === 'reclamo_conto_base') {
    return `${T}
      <p>${chi(r)} premesso di aver chiesto in data ${giorno(r.data_richiesta_conto, 'data della richiesta')} l'apertura di un conto di base${d.gratuito ? ' senza spese' : ''},</p>
      <p>PRESENTA RECLAMO</p>
      <p>perché ${r.esito_richiesta === 'nessuna_risposta' ? 'non ha ricevuto alcuna risposta entro dieci giorni lavorativi' : r.esito_richiesta === 'rifiutato' ? `la richiesta è stata respinta con la seguente motivazione: ${vuoto('motivo indicato dalla banca')}, che non rientra nei casi previsti dall'art. 126-vicies, comma 1, TUB` : 'la richiesta è stata respinta senza una comunicazione scritta delle specifiche motivazioni'}.</p>
      <p>Ricorda che il prestatore di servizi di pagamento può rifiutare il conto di base solo nei casi indicati dall'art. 126-vicies, comma 1, del d.lgs. 385/1993 e deve comunicare il rifiuto per iscritto, senza spese e con le motivazioni, entro dieci giorni lavorativi (comma 2).</p>
      <p>CHIEDE</p>
      <p>l'apertura del conto di base senza ulteriore ritardo, o in alternativa la comunicazione scritta delle specifiche motivazioni del rifiuto.</p>
      ${abf}
      ${firma(r)}`;
  }

  if (d.tipo === 'penale_trasferimento' || d.tipo === 'spese_trasferimento') {
    const p = d.penale;
    return `${T}
      <p>${chi(r)} premesso di aver autorizzato il trasferimento del proprio conto di pagamento${r.data_autorizzazione ? `, con autorizzazione ricevuta dalla banca ricevente il ${giorno(r.data_autorizzazione)}` : ''},</p>
      ${p ? `<p>RILEVA</p>
      <p>che il servizio di trasferimento doveva essere eseguito entro dodici giorni lavorativi, cioè entro il ${giorno(d.termine)} (art. 126-quinquiesdecies, comma 3, d.lgs. 385/1993), e che ${r.completato === true ? `si è concluso soltanto il ${giorno(r.data_completamento, 'data di conclusione')}` : 'alla data odierna non risulta concluso'}, con ${esc(String(p.giorni))} giorni di ritardo.</p>
      <p>CHIEDE</p>
      <p>ai sensi dell'art. 126-septiesdecies, comma 2, TUB, il pagamento senza indugio della penale di 40 euro, maggiorata per ciascun giorno di ritardo dell'importo calcolato sulla disponibilità del conto al momento della richiesta di trasferimento (${euro(r.saldo, 'saldo del conto')}) al tasso annuo pari al più elevato tasso soglia dell'usura del periodo: in totale ${p.giorniSenzaTasso || r.saldo === undefined || r.saldo === null ? 'almeno ' : ''}${euro(p.totale)}${r.completato === true ? '' : ', oltre agli ulteriori giorni fino all\'esecuzione'}, salvo il risarcimento del danno ulteriore.</p>
      ${r.completato === true ? '' : '<p>Chiede inoltre di completare immediatamente il trasferimento.</p>'}` : ''}
      ${d.spese || d.tipo === 'spese_trasferimento' ? `<p>${p ? 'Chiede inoltre' : 'CHIEDE'} il rimborso delle spese addebitate per il trasferimento, pari a ${vuoto('importo delle spese')}, non dovute ai sensi dell'art. 126-sexiesdecies TUB.</p>` : ''}
      <p>Accredito sul conto IBAN ${vuoto('IBAN del nuovo conto')}.</p>
      ${abf}
      ${firma(r)}`;
  }

  if (d.tipo === 'surroga') {
    const x = d.ritardo;
    return `${T}
      <p>${chi(r)} con riferimento al proprio contratto di mutuo/finanziamento n. ${v(r.rapporto, 'numero del contratto')},</p>
      ${x ? `<p>premesso di aver chiesto il ${giorno(r.data_richiesta_surroga)} alla banca subentrante di acquisire l'esatto importo del debito residuo ai fini della surrogazione ex art. 120-quater TUB, e che la surrogazione ${r.surroga_fatta === true ? `si è perfezionata soltanto il ${giorno(r.data_surroga, 'data della surroga')}` : 'non si è ancora perfezionata'}, oltre il termine di trenta giorni lavorativi scaduto il ${giorno(x.termine)},</p>
      <p>CHIEDE</p>
      <p>ai sensi dell'art. 120-quater, comma 7, TUB, il risarcimento pari all'1 per cento del valore del finanziamento per ciascun mese o frazione di mese di ritardo: ${esc(String(x.mesi))} ${x.mesi === 1 ? 'mese' : 'mesi'} su ${euro(r.valore_finanziamento, 'valore del finanziamento')}, pari a ${euro(x.importo)}.</p>` : ''}
      ${r.costi_surroga === true ? `<p>${x ? 'Contesta inoltre' : 'CONTESTA'} l'addebito o la richiesta di penali, commissioni o spese connesse alla surrogazione, pari a ${vuoto('importo')}, vietati dall'art. 120-quater, commi 3, 4 e 6, TUB, e ne chiede la restituzione o l'annullamento.</p>` : ''}
      ${abf}
      ${firma(r)}`;
  }

  if (d.tipo === 'estinzione') {
    return `${T}
      <p>${chi(r)} con riferimento al contratto di mutuo n. ${v(r.rapporto, 'numero del contratto')}, stipulato per ${r.scopo_mutuo === 'attivita' ? 'l\'acquisto o la ristrutturazione dei locali della propria attività' : 'l\'acquisto o la ristrutturazione dell\'abitazione'},</p>
      <p>premesso di voler estinguere il mutuo ${vuoto('in tutto / in parte, per l\'importo di …')} alla data del ${vuoto('data di estinzione')}, e che la banca ha richiesto una penale o un compenso di ${vuoto('importo')},</p>
      <p>CONTESTA</p>
      <p>tale richiesta: ai sensi dell'art. 120-ter del d.lgs. 385/1993 è nullo qualunque patto o clausola che preveda un compenso, una penale o altra prestazione per l'estinzione anticipata o parziale dei mutui stipulati da persone fisiche per l'acquisto o la ristrutturazione di immobili adibiti ad abitazione o allo svolgimento della propria attività.</p>
      <p>CHIEDE</p>
      <p>un nuovo conteggio scritto di estinzione, senza penale, comprensivo del solo capitale residuo e degli interessi maturati fino alla data indicata.</p>
      ${abf}
      ${firma(r)}`;
  }

  if (d.tipo === 'sospensione') {
    const ev = { fine_lavoro: 'cessazione del rapporto di lavoro subordinato', fine_parasubordinato: 'cessazione del rapporto di lavoro parasubordinato, di agenzia o di rappresentanza commerciale', sospensione_lavoro: 'sospensione dal lavoro', riduzione_orario: 'riduzione dell\'orario di lavoro', salute: 'morte, grave handicap o invalidità civile non inferiore all\'80%' }[r.evento];
    return `${T}
      <p>${chi(r)} intestatario/a del mutuo n. ${v(r.rapporto, 'numero del contratto')} per l'acquisto dell'abitazione principale,</p>
      <p>CHIEDE</p>
      <p>la sospensione del pagamento delle rate per ${d.mesi ? `${esc(String(d.mesi))} mesi` : vuoto('numero di mesi')}, con l'intervento del Fondo di solidarietà per i mutui per l'acquisto della prima casa (legge 244/2007, art. 2, commi 475-480), a causa di: ${ev ? esc(ev) : vuoto('evento')}${r.giorni_evento ? ` per ${esc(String(r.giorni_evento))} giorni lavorativi consecutivi` : ''}.</p>
      <p>Allega il modulo di domanda Consap compilato e sottoscritto, la documentazione dell'evento (${vuoto('per esempio lettera di licenziamento, dichiarazione del datore di lavoro, certificato ASL')}), l'attestazione ISEE e copia del documento d'identità, e chiede l'inoltro della domanda a Consap.</p>
      ${firma(r)}`;
  }

  if (d.tipo === 'contesta_modifica' || d.tipo === 'recesso_modifica') {
    const contesta = d.tipo === 'contesta_modifica';
    return `${T}
      <p>${chi(r)} con riferimento alla comunicazione ricevuta il ${giorno(r.data_ricevuta, 'data di ricezione')}, con cui la banca propone di modificare dal ${giorno(r.data_applicazione, 'data di applicazione')} le condizioni del contratto${r.descrizione ? ` (${esc(r.descrizione)})` : ''},</p>
      ${contesta ? `<p>CONTESTA</p>
      <p>la modifica, che ai sensi dell'art. 118, comma 3, del d.lgs. 385/1993 è inefficace perché: ${esc(d.vizi.join('; ').toLowerCase())}.</p>
      <p>CHIEDE</p>
      <p>che al rapporto continuino ad applicarsi le condizioni precedenti e che siano stornati gli eventuali addebiti già effettuati in base alle nuove condizioni.</p>
      ${d.recedere ? '<p>In ogni caso, DICHIARA di recedere dal contratto senza spese, con applicazione delle condizioni precedentemente praticate in sede di liquidazione del rapporto (art. 118, comma 2, TUB), e chiede di trasferire il saldo sul conto IBAN ' + vuoto('IBAN') + '.</p>' : ''}
      ${abf}` : `<p>DICHIARA</p>
      <p>di non accettare la modifica e di recedere dal contratto senza spese, ai sensi dell'art. 118, comma 2, del d.lgs. 385/1993${r.contratto_tipo === 'indeterminato' ? ' e dell\'art. 126-sexies TUB' : ''}, con applicazione delle condizioni precedentemente praticate in sede di liquidazione del rapporto.</p>
      <p>Chiede di trasferire il saldo sul conto IBAN ${vuoto('IBAN')} e di inviare il rendiconto di chiusura.</p>`}
      ${firma(r)}`;
  }

  if (d.tipo === 'rettifica' || d.tipo === 'contesta_segnalazione' || d.tipo === 'accesso_dati') {
    const archivio = { cr: 'nella Centrale dei rischi della Banca d\'Italia', sic: 'nei sistemi di informazioni creditizie', non_so: 'nella Centrale dei rischi della Banca d\'Italia e nei sistemi di informazioni creditizie' }[d.archivio] || 'nelle banche dati creditizie';
    return `${T}
      <p>${chi(r)} con riferimento ai dati che la riguardano comunicati ${archivio}${r.rapporto ? ` in relazione al rapporto n. ${esc(r.rapporto)}` : ''},</p>
      <p>CHIEDE</p>
      <p>ai sensi degli artt. 15 e 16 del Regolamento (UE) 2016/679: di conoscere quali dati sono stati comunicati, a quale banca dati, in quali date e con quale classificazione; di ricevere copia del preavviso eventualmente inviato prima della prima segnalazione e della prova della sua spedizione.</p>
      ${d.tipo === 'rettifica' ? `<p>CHIEDE INOLTRE</p><p>la rettifica dei dati, che risultano inesatti perché ${vuoto('spiega cosa è sbagliato: debito pagato il …, importo diverso, finanziamento non mio')}, ai sensi dell'art. 16 del Regolamento e dell'art. 125, comma 4, del d.lgs. 385/1993, e la comunicazione della rettifica a tutte le banche dati interessate.</p>` : ''}
      ${d.tipo === 'contesta_segnalazione' ? `<p>CONTESTA</p><p>la segnalazione di informazioni negative effettuata senza il preventivo avviso previsto dall'art. 125, comma 3, del d.lgs. 385/1993${d.archivio !== 'cr' ? ' e dall\'art. 5, comma 6, del codice di condotta per i sistemi di informazioni creditizie' : ''}, e chiede la cancellazione o la sospensione della segnalazione.</p>` : ''}
      <p>Chiede riscontro senza ingiustificato ritardo e comunque entro un mese dal ricevimento (art. 12, paragrafo 3, del Regolamento).</p>
      ${abf}
      <p>Allegati: copia del documento d'identità${d.tipo === 'rettifica' ? `, ${vuoto('prove: quietanze, estratti conto')}` : ''}.</p>
      ${firma(r)}`;
  }
  return '';
}
