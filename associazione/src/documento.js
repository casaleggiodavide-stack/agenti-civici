// Le bozze di «Fondare un'associazione»: atto costitutivo e statuto di un'associazione non
// riconosciuta (anche sportiva dilettantistica) o di un ente del Terzo settore (APS, ODV, altri
// enti), il verbale della prima assemblea e la lista per chiedere il codice fiscale.
// I campi da completare restano tra parentesi quadre ed evidenziati. Le bozze sono del gruppo:
// non portano il nome del sito. Le clausole seguono le norme citate in src/dati/fonti.js.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { FORME, conSport } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">[${esc(t)}]</span>`;
const v = (x, t) => (x === undefined || x === null || String(x).trim() === '' ? vuoto(t) : esc(String(x).trim()));
const giorno = (s, t = 'data') => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const euro = (n, t) => (n === undefined || n === null || n === '' ? vuoto(t) : `${esc(Number(n).toLocaleString('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: 2 }))} euro`);

export const TITOLI = {
  atto_nr: 'Atto costitutivo',
  statuto_nr: 'Statuto',
  atto_ets: 'Atto costitutivo (Terzo settore)',
  statuto_ets: 'Statuto (Terzo settore)',
  verbale: 'Verbale della prima assemblea',
  codice_fiscale: 'Codice fiscale: cosa preparare',
};

/** Il nome con la sigla richiesta dalla forma (ODV, APS, ASD), se manca. */
export function denominazione(r, forma) {
  const n = (r.nome_associazione || '').trim();
  if (!n) return null;
  const F = FORME[forma];
  if (forma === 'asd' && !F.parole.test(n)) return `${n} associazione sportiva dilettantistica`;
  if (['aps', 'odv'].includes(forma) && !F.parole.test(n)) return `${n} ${F.sigla}`;
  return n;
}

const sede = (r) => (r.comune ? `${esc(r.comune)}${r.sigla ? ` (${esc(r.sigla)})` : ''}, ${vuoto('via e numero civico')}` : `${vuoto('Comune')}, ${vuoto('via e numero civico')}`);
const fondatori = (r) => {
  const n = Number(r.persone);
  const righe = Number.isInteger(n) && n > 0 && n <= 30 ? n : 3;
  return `<ol>${Array.from({ length: righe }, () => `<li>${vuoto('nome e cognome')}, nato/a a ${vuoto('luogo')} il ${vuoto('data')}, residente a ${vuoto('indirizzo')}, codice fiscale ${vuoto('codice fiscale')}</li>`).join('')}</ol>`;
};
const firme = (r) => {
  const n = Number(r.persone);
  const righe = Number.isInteger(n) && n > 0 && n <= 30 ? n : 3;
  return `<p>${Array.from({ length: righe }, () => vuoto('firma')).join('<br>')}</p>`;
};
const finalita = (r) => v(r.finalita, 'in una frase: cosa farà l\'associazione');

// ---------- associazione non riconosciuta (anche ASD) ----------

function attoNr(r, forma) {
  const sport = forma === 'asd';
  const nome = denominazione(r, forma);
  return `<p class="titolo-doc">Atto costitutivo ${sport ? 'dell\'associazione sportiva dilettantistica' : 'di associazione non riconosciuta'}<br>«${v(nome, 'nome dell\'associazione')}»</p>
    <p>Il giorno ${giorno(r.data_costituzione, 'data')}, a ${v(r.comune, 'Comune')}, in ${vuoto('indirizzo del luogo della riunione')}, si sono riunite le seguenti persone:</p>
    ${fondatori(r)}
    <p>che convengono quanto segue.</p>
    <p><b>1.</b> È costituita, ai sensi degli articoli 36 e seguenti del codice civile${sport ? ' e del decreto legislativo 28 febbraio 2021, n. 36' : ''}, l'associazione denominata «${v(nome, 'nome dell\'associazione')}», con sede legale in ${sede(r)}.</p>
    <p><b>2.</b> L'associazione non ha scopo di lucro. Ha lo scopo di ${finalita(r)}${sport ? `, attraverso l'organizzazione e la gestione in via stabile e principale di attività sportive dilettantistiche nella disciplina ${vuoto('sport praticato')}, compresa la formazione, la didattica e la preparazione` : ''}.</p>
    <p><b>3.</b> L'associazione è regolata dallo statuto allegato, che i presenti approvano e che fa parte di questo atto.</p>
    <p><b>4.</b> I presenti nominano il primo consiglio direttivo, che resta in carica ${vuoto('numero')} anni: ${vuoto('nomi dei consiglieri')}. Presidente e legale rappresentante: ${vuoto('nome e cognome')}. Vicepresidente: ${vuoto('nome e cognome')}. Segretario e tesoriere: ${vuoto('nome e cognome')}.</p>
    <p><b>5.</b> La quota associativa per il primo anno è di ${r.quote === false ? 'zero euro' : euro(r.quota_importo, 'importo')}.</p>
    <p><b>6.</b> Il fondo comune iniziale è formato dalle quote versate dai fondatori${r.patrimonio ? `, per ${euro(r.patrimonio)}` : ''}.</p>
    <p><b>7.</b> Il presidente è incaricato di chiedere il codice fiscale dell'associazione, di registrare questo atto presso l'Agenzia delle Entrate${sport ? ', di curare l\'affiliazione e la domanda di iscrizione al Registro nazionale delle attività sportive dilettantistiche' : ''} e di compiere gli adempimenti necessari.</p>
    <p>Letto, approvato e sottoscritto.</p>
    ${firme(r)}`;
}

function statutoNr(r, forma) {
  const sport = forma === 'asd';
  const nome = denominazione(r, forma);
  let n = 0;
  const art = (titolo, corpo) => `<p><b>Art. ${++n}. ${titolo}</b><br>${corpo}</p>`;
  return `<p class="titolo-doc">Statuto dell'associazione «${v(nome, 'nome dell\'associazione')}»</p>
    ${art('Nome e sede', `È costituita l'associazione «${v(nome, 'nome dell\'associazione')}»${sport ? ', associazione sportiva dilettantistica' : ', associazione non riconosciuta regolata dagli articoli 36 e seguenti del codice civile'}, con sede legale in ${sede(r)}. Il cambio di indirizzo nello stesso Comune non modifica lo statuto.`)}
    ${art('Scopo', `L'associazione non ha scopo di lucro e ha lo scopo di ${finalita(r)}.${sport ? ` Il suo oggetto è l'esercizio in via stabile e principale dell'organizzazione e gestione di attività sportive dilettantistiche nella disciplina ${vuoto('sport praticato')}, compresa la formazione, la didattica, la preparazione e l'assistenza all'attività sportiva dilettantistica.` : ''}`)}
    ${art('Soci', `Possono essere soci le persone che condividono lo scopo e ne fanno domanda. Sulla domanda decide il consiglio direttivo entro ${vuoto('numero')} giorni; contro il rifiuto si può ricorrere all'assemblea. Il rapporto associativo è uguale per tutti i soci e non può essere temporaneo. Ogni socio maggiorenne ha diritto di voto per approvare e modificare lo statuto e i regolamenti e per eleggere gli organi. La quota è personale, non si trasmette se non per causa di morte e non si rivaluta.`)}
    ${art('Diritti e doveri', 'I soci partecipano alla vita dell\'associazione, possono consultare i libri sociali, pagano la quota annuale fissata dal consiglio direttivo e rispettano lo statuto. Il socio può recedere in ogni momento con una comunicazione scritta; può essere escluso per gravi motivi con delibera motivata, contro cui può ricorrere all\'assemblea.')}
    ${art('Organi', `Sono organi dell'associazione l'assemblea dei soci, il consiglio direttivo e il presidente. Tutte le cariche sono elettive e durano ${vuoto('numero')} anni.${sport ? ' L\'ordinamento interno è ispirato a principi di democrazia e di uguaglianza dei diritti di tutti i soci.' : ''}`)}
    ${art('Assemblea', `L'assemblea è sovrana. È convocata dal presidente almeno una volta l'anno per approvare il rendiconto, con avviso ${vuoto('modo: email, affissione in sede…')} almeno ${vuoto('numero')} giorni prima. È valida in prima convocazione con la metà più uno dei soci e in seconda con qualunque numero; decide a maggioranza dei presenti. Ogni socio ha un voto. Per modificare lo statuto serve ${vuoto('maggioranza, es. la maggioranza dei soci presenti, con almeno un terzo dei soci')}. Le delibere e i rendiconti sono messi a disposizione dei soci ${vuoto('modo: in sede, sul sito…')}.`)}
    ${art('Consiglio direttivo e presidente', `Il consiglio direttivo è formato da ${vuoto('numero')} soci eletti dall'assemblea e amministra l'associazione. Il presidente è eletto ${vuoto('dall\'assemblea o dal consiglio')}, ha la legale rappresentanza dell'associazione e firma per essa. Le spese oltre ${vuoto('importo')} euro sono decise dal consiglio.`)}
    ${art('Patrimonio e rendiconto', `Il patrimonio è formato dalle quote, dai contributi, dalle donazioni e dai beni acquistati. È vietato distribuire, anche in modo indiretto, utili o avanzi di gestione, fondi, riserve o capitale durante la vita dell'associazione, salvo che lo imponga la legge. L'esercizio va dal 1° gennaio al 31 dicembre; ogni anno il consiglio redige un rendiconto economico e finanziario che l'assemblea approva entro ${vuoto('mese')}.`)}
    ${art('Scioglimento', `Lo scioglimento è deciso dall'assemblea con ${vuoto('maggioranza, es. tre quarti dei soci')}. Il patrimonio che resta è devoluto ${sport ? 'a fini sportivi, ad altra associazione o società sportiva dilettantistica' : 'ad altra associazione con finalità analoghe o a fini di pubblica utilità'}, sentito l'organismo di controllo previsto dalla legge, salvo diversa destinazione imposta dalla legge.`)}
    ${art('Rinvio', `Per quanto non previsto valgono il codice civile${sport ? ', il decreto legislativo 28 febbraio 2021, n. 36' : ''} e le altre leggi in materia.`)}
    <p>${v(r.comune, 'luogo')}, ${giorno(r.data_costituzione)}</p>
    ${firme(r)}`;
}

// ---------- ente del Terzo settore (APS, ODV, altri enti) ----------

function attoEts(r, forma) {
  const F = FORME[forma];
  const nome = denominazione(r, forma);
  const tipo = forma === 'odv' ? 'organizzazione di volontariato' : forma === 'aps' ? 'associazione di promozione sociale' : 'ente del Terzo settore';
  return `<p class="titolo-doc">Atto costitutivo dell'associazione «${v(nome, 'nome dell\'associazione')}»<br>${esc(tipo)}</p>
    <p>Il giorno ${giorno(r.data_costituzione)}, a ${v(r.comune, 'Comune')}, in ${vuoto('indirizzo del luogo della riunione')}, si sono riunite le seguenti persone${['aps', 'odv'].includes(forma) ? ' (almeno sette)' : ''}:</p>
    ${fondatori(r)}
    <p>che convengono quanto segue.</p>
    <p><b>1. Costituzione.</b> È costituita, ai sensi del decreto legislativo 3 luglio 2017, n. 117 (Codice del Terzo settore), l'associazione ${forma === 'altro_ets' ? '' : 'non riconosciuta '}denominata «${v(nome, 'nome dell\'associazione')}»${F.sigla !== 'ETS' ? `, ${esc(tipo)} (${F.sigla})` : ''}.</p>
    <p><b>2. Sede.</b> L'associazione ha sede legale in ${sede(r)}.</p>
    <p><b>3. Finalità.</b> L'associazione non ha scopo di lucro e persegue finalità civiche, solidaristiche e di utilità sociale: ${finalita(r)}.</p>
    <p><b>4. Attività di interesse generale.</b> Svolge in via esclusiva o principale le attività di interesse generale dell'art. 5, comma 1, del d.lgs. 117/2017, lettere ${vuoto('lettere, es. d) e i)')}: ${vuoto('copia il testo delle lettere scelte')}${forma === 'odv' ? ', prevalentemente in favore di terzi e avvalendosi in modo prevalente dell\'attività di volontariato dei propri associati' : forma === 'aps' ? ', in favore dei propri associati, dei loro familiari o di terzi, avvalendosi in modo prevalente dell\'attività di volontariato dei propri associati' : ''}.</p>
    <p><b>5. Statuto.</b> L'associazione è regolata dallo statuto allegato, che fa parte di questo atto. In caso di contrasto prevale lo statuto.</p>
    <p><b>6. Associati.</b> Diritti e obblighi degli associati, requisiti e procedura di ammissione, non discriminatori, sono stabiliti dallo statuto.</p>
    <p><b>7. Primi organi.</b> I presenti nominano l'organo di amministrazione, che resta in carica ${vuoto('numero')} anni: ${vuoto('nomi dei consiglieri')}. Presidente e legale rappresentante: ${vuoto('nome e cognome')}.${r.tutela ? ` Organo di controllo: ${vuoto('nome e cognome')}.` : ''}</p>
    <p><b>8. Patrimonio iniziale.</b> ${r.tutela ? `Il patrimonio iniziale, ai fini del riconoscimento della personalità giuridica, è di ${euro(r.patrimonio, 'importo, almeno 15.000')}.` : `Il fondo iniziale è formato dalle quote dei fondatori${r.quote === false ? '' : `, di ${euro(r.quota_importo, 'importo')} ciascuna`}.`}</p>
    <p><b>9. Devoluzione.</b> In caso di estinzione o scioglimento il patrimonio residuo è devoluto, previo parere dell'Ufficio del Registro unico nazionale del Terzo settore, ad altri enti del Terzo settore ${vuoto('indicare a chi, o come si sceglie')}.</p>
    <p><b>10. Durata.</b> ${vuoto('L\'associazione ha durata illimitata, oppure: fino al …')}.</p>
    <p><b>11. Incarichi.</b> Il presidente è incaricato di chiedere il codice fiscale, di registrare questo atto e di presentare la domanda di iscrizione al Registro unico nazionale del Terzo settore, nella sezione «${esc(forma === 'odv' ? 'Organizzazioni di volontariato' : forma === 'aps' ? 'Associazioni di promozione sociale' : 'Altri enti del Terzo settore')}»${r.cinque_mille ? ', dichiarando di voler accedere al cinque per mille' : ''}.</p>
    <p>Letto, approvato e sottoscritto.</p>
    ${firme(r)}`;
}

function statutoEts(r, forma) {
  const F = FORME[forma];
  const nome = denominazione(r, forma);
  let n = 0;
  const art = (titolo, corpo) => `<p><b>Art. ${++n}. ${titolo}</b><br>${corpo}</p>`;
  const lavoratori = forma === 'odv'
    ? 'L\'associazione può assumere lavoratori o avvalersi di prestazioni di lavoro autonomo solo nei limiti necessari al suo funzionamento o a qualificare l\'attività; il loro numero non può superare il cinquanta per cento dei volontari (art. 33 d.lgs. 117/2017). Per l\'attività di interesse generale può ricevere soltanto il rimborso delle spese effettivamente sostenute e documentate.'
    : forma === 'aps'
      ? 'L\'associazione può assumere lavoratori o avvalersi di prestazioni di lavoro autonomo, anche dei propri associati, solo quando è necessario all\'attività; il loro numero non può superare il cinquanta per cento dei volontari o il venti per cento degli associati, fermo restando il carattere prevalente del volontariato (art. 36 d.lgs. 117/2017).'
      : 'L\'associazione può avvalersi di lavoratori nel rispetto del d.lgs. 117/2017.';
  return `<p class="titolo-doc">Statuto dell'associazione «${v(nome, 'nome dell\'associazione')}»</p>
    ${art('Denominazione e sede', `È costituita l'associazione «${v(nome, 'nome dell\'associazione')}»${F.sigla !== 'ETS' ? `, che usa l'acronimo ${F.sigla} nella denominazione e in ogni comunicazione` : ''}, regolata dal decreto legislativo 3 luglio 2017, n. 117 (Codice del Terzo settore). Ha sede legale in ${sede(r)}. Dopo l'iscrizione indica gli estremi dell'iscrizione al Registro unico nazionale del Terzo settore negli atti e nella corrispondenza.`)}
    ${art('Finalità e attività', `L'associazione non ha scopo di lucro e persegue finalità civiche, solidaristiche e di utilità sociale: ${finalita(r)}. A questo fine svolge in via esclusiva o principale le seguenti attività di interesse generale (art. 5, comma 1, d.lgs. 117/2017): ${vuoto('lettere e testo delle attività scelte')}${forma === 'odv' ? ', prevalentemente in favore di terzi' : forma === 'aps' ? ', in favore dei propri associati, dei loro familiari o di terzi' : ''}. Può svolgere attività diverse, secondarie e strumentali, nei limiti dell'art. 6 del Codice, se lo decide ${vuoto('l\'organo di amministrazione o l\'assemblea')}. Può fare raccolte fondi nel rispetto della legge.`)}
    ${art('Associati', `Possono essere associati le persone fisiche${forma === 'altro_ets' ? ' e gli enti' : ` e gli enti del Terzo settore o senza scopo di lucro, questi ultimi in numero non superiore al cinquanta per cento delle ${forma === 'odv' ? 'organizzazioni di volontariato' : 'associazioni di promozione sociale'} associate`} che condividono le finalità. Sulla domanda di ammissione decide l'organo di amministrazione; la decisione è comunicata all'interessato e annotata nel libro degli associati. Il rigetto è motivato entro sessanta giorni e l'interessato, entro sessanta giorni dalla comunicazione, può chiedere che si pronunci l'assemblea. Non sono ammesse limitazioni legate alle condizioni economiche né discriminazioni; la quota non è trasferibile.`)}
    ${art('Diritti e doveri degli associati', 'Gli associati eleggono gli organi e sono eleggibili, votano in assemblea (un voto ciascuno), esaminano i libri sociali facendone richiesta all\'organo di amministrazione, pagano la quota annuale e rispettano lo statuto. Il recesso è libero, con comunicazione scritta; l\'esclusione per gravi motivi è deliberata con motivazione e si può ricorrere all\'assemblea.')}
    ${art('Volontari', `L'associazione si avvale ${['aps', 'odv'].includes(forma) ? 'in modo prevalente ' : ''}dell'attività di volontariato dei propri associati. I volontari che operano in modo non occasionale sono iscritti nel registro dei volontari e sono assicurati contro infortuni e malattie connessi all'attività e per la responsabilità civile verso terzi. L'attività del volontario non è retribuita in alcun modo; possono essere rimborsate solo le spese effettivamente sostenute e documentate, entro i limiti stabiliti dall'organo di amministrazione, con l'esclusione di rimborsi forfettari. La qualità di volontario è incompatibile con qualsiasi rapporto di lavoro retribuito con l'associazione.`)}
    ${art('Lavoratori', lavoratori)}
    ${art('Organi', `Sono organi dell'associazione l'assemblea, l'organo di amministrazione, il presidente e, quando obbligatorio per legge (art. 30 d.lgs. 117/2017) o se l'assemblea lo decide, l'organo di controllo.`)}
    ${art('Assemblea', `L'assemblea è formata da tutti gli associati iscritti nel libro degli associati da almeno ${vuoto('numero')} mesi. È convocata dal presidente almeno una volta l'anno, con avviso ${vuoto('modo')} almeno ${vuoto('numero')} giorni prima. Approva il bilancio, elegge e revoca gli organi, delibera sulla responsabilità dei componenti, sulle modifiche dello statuto, sull'esclusione degli associati e sullo scioglimento. È valida in prima convocazione con la metà più uno degli associati e in seconda con qualunque numero; decide a maggioranza dei presenti. Per modificare lo statuto serve ${vuoto('maggioranza')}; per lo scioglimento e la devoluzione il voto favorevole di almeno tre quarti degli associati. Ogni associato può farsi rappresentare da un altro associato con delega scritta, fino a ${vuoto('numero')} deleghe a testa.`)}
    ${art('Organo di amministrazione e presidente', `L'organo di amministrazione è formato da ${vuoto('numero, almeno tre')} componenti eletti dall'assemblea tra gli associati, dura in carica ${vuoto('numero')} anni e amministra l'associazione. Il presidente è eletto ${vuoto('dall\'assemblea o dall\'organo di amministrazione')} e ha la rappresentanza legale. I poteri di rappresentanza e i loro limiti sono iscritti nel Registro unico nazionale del Terzo settore.`)}
    ${art('Patrimonio e assenza di scopo di lucro', 'Il patrimonio, compresi ricavi, rendite, proventi ed entrate, è utilizzato per lo svolgimento dell\'attività statutaria ai fini dell\'esclusivo perseguimento delle finalità civiche, solidaristiche e di utilità sociale. È vietata la distribuzione, anche indiretta, di utili e avanzi di gestione, fondi e riserve a fondatori, associati, lavoratori, collaboratori, amministratori e altri componenti degli organi, anche in caso di recesso (art. 8 d.lgs. 117/2017).')}
    ${art('Bilancio e libri', 'L\'esercizio va dal 1° gennaio al 31 dicembre. L\'organo di amministrazione redige il bilancio, o il rendiconto per cassa quando la legge lo permette, secondo i modelli del Ministero del Lavoro; l\'assemblea lo approva e il bilancio è depositato nel Registro unico nazionale del Terzo settore entro centottanta giorni dalla chiusura dell\'esercizio. L\'associazione tiene il libro degli associati, il libro delle adunanze e delle deliberazioni dell\'assemblea e quello dell\'organo di amministrazione e degli altri organi, oltre al registro dei volontari.')}
    ${art('Scioglimento e devoluzione', 'In caso di estinzione o scioglimento, il patrimonio residuo è devoluto, previo parere positivo dell\'Ufficio del Registro unico nazionale del Terzo settore e salva diversa destinazione imposta dalla legge, ad altri enti del Terzo settore indicati dall\'assemblea o, in mancanza, alla Fondazione Italia Sociale (art. 9 d.lgs. 117/2017).')}
    ${art('Rinvio', 'Per quanto non previsto valgono il decreto legislativo 3 luglio 2017, n. 117, le sue norme di attuazione e, in quanto compatibili, il codice civile.')}
    <p>${v(r.comune, 'luogo')}, ${giorno(r.data_costituzione)}</p>
    ${firme(r)}`;
}

// ---------- verbale e codice fiscale ----------

function verbale(r, forma) {
  const ets = FORME[forma]?.ets;
  const nome = denominazione(r, forma);
  const comitato = forma === 'comitato';
  const cosa = comitato ? 'del comitato' : 'dell\'associazione';
  return `<p class="titolo-doc">Verbale della prima assemblea ${esc(cosa)} «${v(nome, comitato ? 'nome del comitato' : 'nome dell\'associazione')}»</p>
    <p>Il giorno ${giorno(r.data_costituzione)}, alle ore ${vuoto('ora')}, a ${v(r.comune, 'Comune')}, in ${vuoto('indirizzo')}, si riuniscono ${r.persone ? esc(String(r.persone)) : vuoto('numero')} persone, come da foglio delle presenze allegato.</p>
    <p>Presiede ${vuoto('nome e cognome')}; fa da segretario ${vuoto('nome e cognome')}.</p>
    <p><b>Ordine del giorno</b></p>
    <ol>
      <li>${comitato ? 'Costituzione del comitato e approvazione del suo scopo' : 'Costituzione dell\'associazione e approvazione di atto costitutivo e statuto'};</li>
      <li>elezione ${comitato ? 'di chi organizza e di chi gestisce i fondi' : 'dell\'organo di amministrazione e del presidente'};</li>
      ${comitato ? '' : '<li>quota associativa;</li>'}
      <li>incarichi per gli adempimenti.</li>
    </ol>
    <p><b>1.</b> ${comitato
      ? `L'assemblea costituisce il comitato «${v(nome, 'nome del comitato')}» con lo scopo di ${finalita(r)}. Stabilisce che i fondi raccolti siano usati solo per questo scopo e che quelli che avanzano, o che non si possono più usare, vadano a ${vuoto('ente o finalità')}.`
      : `L'assemblea, dopo la lettura, approva all'unanimità l'atto costitutivo e lo statuto, che i presenti firmano in due originali.`}</p>
    <p><b>2.</b> ${comitato
      ? `Organizzatori: ${vuoto('nomi')}. Gestisce i fondi e tiene la cassa: ${vuoto('nome e cognome')}. Presidente: ${vuoto('nome e cognome')}.`
      : `Sono eletti nell'organo di amministrazione: ${vuoto('nomi')}. È eletto presidente ${vuoto('nome e cognome')}, che accetta.`}</p>
    ${comitato ? '' : `<p><b>3.</b> La quota associativa per il primo anno è fissata in ${r.quote === false ? 'zero euro' : euro(r.quota_importo, 'importo')}.</p>`}
    <p><b>${comitato ? 3 : 4}.</b> L'assemblea incarica il presidente di: chiedere il codice fiscale all'Agenzia delle Entrate (modello AA5/6); ${comitato ? 'eventualmente registrare l\'atto;' : 'registrare l\'atto costitutivo e lo statuto entro trenta giorni;'} aprire un conto intestato ${esc(cosa)}${ets ? '; dotare l\'associazione di una PEC e presentare la domanda di iscrizione al Registro unico nazionale del Terzo settore; assicurare i volontari e istituire il registro dei volontari' : forma === 'asd' ? '; curare l\'affiliazione e l\'iscrizione al Registro nazionale delle attività sportive dilettantistiche; assicurare i volontari per la responsabilità civile; inviare il modello EAS se dovuto' : comitato ? '' : '; inviare il modello EAS entro sessanta giorni'}.</p>
    <p>Alle ore ${vuoto('ora')}, esaurito l'ordine del giorno, la riunione è chiusa.</p>
    <p class="destra">Il presidente dell'assemblea ${vuoto('firma')}<br>Il segretario ${vuoto('firma')}</p>`;
}

function codiceFiscale(r, forma) {
  const nome = denominazione(r, forma);
  return `<p class="titolo-doc">Codice fiscale ${forma === 'comitato' ? 'del comitato' : 'dell\'associazione'} «${v(nome, 'nome')}»: cosa preparare</p>
    <ul class="lista-controllo">
      <li>Il modello AA5/6 dell'Agenzia delle Entrate (domanda di attribuzione del codice fiscale per i soggetti diversi dalle persone fisiche), compilato con nome, sede (${sede(r)}), natura giuridica e dati del presidente.</li>
      <li>La firma del presidente (legale rappresentante). Se va un delegato: la delega firmata e la copia del documento d'identità del presidente.</li>
      <li>Una copia dell'atto costitutivo e dello statuto${forma === 'comitato' ? ' (o del verbale di costituzione del comitato)' : ''}.</li>
      <li>Come presentarlo: in un qualsiasi ufficio dell'Agenzia delle Entrate, per posta, per PEC o dall'area riservata del sito dell'Agenzia.</li>
      <li>Se ${forma === 'comitato' ? 'il comitato' : 'l\'associazione'} venderà beni o servizi in modo abituale: anche la partita IVA, con il modello AA7/10.</li>
      <li>Dopo: ogni cambio di dati (presidente, sede, nome) va comunicato con lo stesso modello entro 30 giorni.</li>
    </ul>`;
}

const FUNZIONI = { atto_nr: attoNr, statuto_nr: statutoNr, atto_ets: attoEts, statuto_ets: statutoEts, verbale, codice_fiscale: codiceFiscale };

/** L'HTML del documento `tipo` per la forma scelta. */
export function documento(tipo, r = {}, forma = 'non_riconosciuta') {
  const f = FUNZIONI[tipo];
  return f ? f(r, forma) : '';
}

/** Cosa cambia nei documenti se c'è sport ma la forma non è ASD (per dirlo all'utente). */
export const notaSport = (r, forma) => (conSport(r) && forma !== 'asd' ? 'Lo statuto non contiene le clausole del d.lgs. 36/2021 per le associazioni sportive.' : '');
