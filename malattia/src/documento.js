// Le lettere di «Malattia: visite fiscali e stipendio»: giustificazione dell'assenza alla visita fiscale,
// richiesta del conto del comporto, aspettativa, congedo e permessi della legge 106/2025, malattia
// durante le ferie, ricorso all'INPS. I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo; le lettere non portano il nome del sito e non riportano diagnosi.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ')) : vuoto(t));
const righe = (t) => esc(t).replace(/\n/g, '<br>');
const oggiIt = () => new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

export const TITOLI = {
  giustificazione: 'La giustificazione per la visita fiscale',
  comporto: 'La richiesta del conto del comporto',
  aspettativa: 'La richiesta di aspettativa',
  congedo: 'La richiesta del congedo fino a 24 mesi',
  permessi: 'La richiesta delle 10 ore di permesso',
  ferie: 'La comunicazione di malattia durante le ferie',
  ricorso: 'Il ricorso all\'INPS',
};
export const COME = {
  giustificazione: 'Mandala all\'ufficio medico legale della sede INPS e, in copia, al datore di lavoro, con PEC o raccomandata, entro il termine scritto nella comunicazione. Allega la prova.',
  comporto: 'Mandala con PEC o raccomandata, o consegnala a mano facendoti firmare una copia.',
  aspettativa: 'Deve arrivare prima dell\'ultimo giorno di comporto: PEC, raccomandata o consegna a mano con copia firmata.',
  congedo: 'Mandala prima che finiscano le altre assenze, con il certificato del medico che ti cura e il verbale di invalidità. Non serve scrivere la diagnosi.',
  permessi: 'Consegnala nei modi indicati dal datore. Dopo ogni visita porta l\'attestazione della struttura.',
  ferie: 'Mandala lo stesso giorno, anche per email, e conserva la ricevuta.',
  ricorso: 'Il ricorso si presenta online sul sito INPS («Ricorsi amministrativi») o con un patronato, gratis. Usa questo testo e allega le prove.',
};

const it = (s) => (s && data(s) ? data(s).toLocaleDateString('it-IT', { timeZone: 'UTC' }) : '...');

export function oggetto(tipo, r) {
  return {
    giustificazione: `Giustificazione dell'assenza alla visita medica di controllo del ${it(r.data_visita)}`,
    comporto: 'Richiesta del conteggio dei giorni di malattia ai fini del comporto (art. 2110 del codice civile)',
    aspettativa: 'Richiesta di aspettativa al termine del periodo di comporto',
    congedo: 'Richiesta di congedo ai sensi dell\'art. 1 della legge 18 luglio 2025, n. 106',
    permessi: 'Richiesta di permessi ai sensi dell\'art. 2 della legge 18 luglio 2025, n. 106',
    ferie: 'Malattia insorta durante le ferie: sospensione delle ferie',
    ricorso: `Ricorso amministrativo in materia di indennità di malattia - provvedimento ricevuto il ${it(r.data_rifiuto)}`,
  }[tipo];
}

const INPS = ['giustificazione', 'ricorso'];
/** A chi va la lettera: { nome, recapito } */
export function destinatario(tipo, r) {
  const nome = INPS.includes(tipo) ? r.sede_inps : r.datore;
  return { nome: nome || null, recapito: (nome || '').match(/[\w.+-]+@[\w.-]+/)?.[0] || null };
}

const mittente = (r) => `<p>${v(r.nome, 'nome e cognome')}<br>codice fiscale ${vuoto('codice fiscale')}<br>${v(r.recapito, 'indirizzo, PEC o email')}</p>`;
const firma = (r) => `<p>Distinti saluti.</p><p>${v(r.luogo_firma, 'luogo')}, ${esc(oggiIt())}</p><p class="destra">Firma<br><br>${v(r.nome, 'nome e cognome')}</p>`;
const testa = (tipo, r) => `${mittente(r)}
<p class="destra">Spett.le ${INPS.includes(tipo) ? `${v(r.sede_inps, 'sede INPS e PEC')}${tipo === 'giustificazione' ? '<br>Ufficio medico legale' : ''}` : v(r.datore, r.chi === 'domestico' ? 'nome e indirizzo della famiglia' : 'nome e indirizzo del datore di lavoro')}</p>
${tipo === 'giustificazione' ? `<p class="destra">e per conoscenza: ${v(r.datore, 'datore di lavoro')}</p>` : ''}
<p><b>Oggetto: ${esc(oggetto(tipo, r))}</b></p>`;
const ccnl = (r) => (r.chi === 'domestico' && !r.contratto_nome ? 'contratto collettivo del lavoro domestico' : r.contratto_nome ? esc(r.contratto_nome) : vuoto('contratto collettivo applicato'));
const certificato = (r) => `certificato n. ${v(r.protocollo, 'numero di protocollo')}`;

const MOTIVO = {
  medica: 'mi trovavo presso una struttura sanitaria o uno studio medico per una visita, una cura o un accertamento che non potevo fare in un altro orario',
  familiare: 'ero assente per un grave motivo personale o familiare',
  forza: 'ero assente per una causa di forza maggiore',
  casa: 'ero presente all\'indirizzo indicato, ma non ho potuto rispondere al medico',
  indirizzo: 'l\'indirizzo riportato nel certificato era incompleto o errato',
};

function giustificazione(r) {
  return `<p>Sono assente dal lavoro per malattia dal ${giorno(r.data_inizio, 'primo giorno di malattia')} (${certificato(r)}). Il giorno ${giorno(r.data_visita, 'data della visita')} il medico incaricato del controllo non mi ha trovato all'indirizzo di reperibilità${r.indirizzo_rep ? ` di ${esc(r.indirizzo_rep)}` : ''}.</p>
<p>${MOTIVO[r.motivo] ? `In quel momento ${MOTIVO[r.motivo]}.` : `Motivo: ${vuoto('spiega il motivo')}.`} ${r.spiegazione ? righe(r.spiegazione) : vuoto('racconta i fatti con l\'ora: quando sei uscito, dove eri, perché non si poteva rimandare')}</p>
${r.esenzione && r.esenzione !== 'nessuna' ? `<p>Faccio inoltre presente che la mia malattia rientra nei casi di esclusione dall'obbligo di reperibilità (${r.esenzione === 'salvavita' ? 'patologia grave che richiede terapie salvavita' : r.esenzione === 'servizio' ? 'causa di servizio riconosciuta' : 'stato patologico collegato a un\'invalidità riconosciuta pari o superiore al 67%'}), come risulta dal certificato.</p>` : ''}
<p>Chiedo di considerare giustificata l'assenza e di non applicare le conseguenze previste dall'art. 5, comma 14, del decreto-legge 12 settembre 1983, n. 463, convertito dalla legge 11 novembre 1983, n. 638. ${r.data_ambulatorio ? `Mi presenterò alla visita ambulatoriale del ${giorno(r.data_ambulatorio, 'data')}.` : 'Resto a disposizione per la visita ambulatoriale.'}</p>
<p>Allego: ${r.prova === true ? 'documento che prova il motivo dell\'assenza, con data e ora' : vuoto('documento che prova il motivo, con data e ora')}; copia del documento d'identità.</p>`;
}

function comporto(r) {
  return `<p>Sono assente per malattia dal ${giorno(r.data_inizio, 'primo giorno di malattia')}. Per conoscere la mia situazione in base all'art. 2110 del codice civile e al ${ccnl(r)}, chiedo di comunicarmi per iscritto:</p>
<ul><li>la durata del periodo di conservazione del posto che mi applicate e la norma del contratto;</li><li>il periodo di riferimento in cui contate le assenze;</li><li>l'elenco delle assenze conteggiate, con le date di inizio e fine;</li><li>i giorni esclusi dal conto (ricoveri, terapie salvavita, infortuni e altri casi previsti);</li><li>quanti giorni restano e la data in cui il periodo finirebbe;</li><li>le possibilità previste dopo il comporto, come aspettativa o uso delle ferie maturate.</li></ul>
<p>Chiedo una risposta entro sette giorni, così da poter presentare in tempo le richieste necessarie.</p>`;
}

function aspettativa(r) {
  return `<p>Sono assente per malattia dal ${giorno(r.data_inizio, 'primo giorno di malattia')} (${certificato(r)}). Poiché il periodo di conservazione del posto sta per finire, chiedo di essere collocato/a in aspettativa, ai sensi dell'art. ${vuoto('numero dell\'articolo')} del ${ccnl(r)}, a partire dal giorno successivo alla fine del comporto e per la durata massima prevista dal contratto.</p>
<p>Se il contratto non la prevede, chiedo comunque un periodo di aspettativa non retribuita di ${vuoto('giorni o mesi')} e, in alternativa, di utilizzare prima le ferie e i permessi maturati.</p>
${r.disabilita === true || Number(r.invalidita) > 0 ? '<p>Segnalo di avere una disabilità riconosciuta e chiedo di valutare ogni soluzione ragionevole che mi permetta di conservare il posto, ai sensi dell\'art. 3, comma 3-bis, del decreto legislativo 9 luglio 2003, n. 216.</p>' : ''}
<p>Chiedo una risposta scritta prima della fine del periodo di comporto. La documentazione medica segue nei modi previsti, senza indicazione della diagnosi.</p>`;
}

function congedo(r) {
  return `<p>Dichiaro di essere affetto/a da una delle malattie previste dall'art. 1 della legge 106/2025, con un'invalidità riconosciuta del ${r.invalidita ? `${esc(String(r.invalidita))}%` : vuoto('percentuale')}. Chiedo il congedo previsto dal comma 1 dello stesso articolo, per ${vuoto('mesi o giorni')}, a partire dall'esaurimento degli altri periodi di assenza giustificata che mi spettano, in modo ${vuoto('continuativo o frazionato')}.</p>
<p>Durante il congedo è prevista la conservazione del posto. Chiedo di confermarmi per iscritto la data di inizio e di rilasciarmi il provvedimento di concessione, necessario per il riscatto o per i contributi volontari all'INPS.</p>
<p>Allego: certificazione del medico che mi ha in cura; copia del verbale di invalidità senza le parti sanitarie.</p>`;
}

function permessi(r) {
  return `<p>Chiedo di fruire delle dieci ore annue di permesso previste dall'art. 2 della legge 106/2025, in aggiunta agli altri permessi, per visite, esami e cure. La prima richiesta riguarda il giorno ${vuoto('data')}, dalle ore ${vuoto('ora')} alle ore ${vuoto('ora')}.</p>
<p>Dichiaro di possedere i requisiti di legge: prescrizione del medico di medicina generale o dello specialista e riconoscimento dell'invalidità civile del ${r.invalidita ? `${esc(String(r.invalidita))}%` : vuoto('percentuale, almeno 74%')}. Dopo il permesso consegnerò l'attestazione della struttura sanitaria.</p>`;
}

function ferie(r) {
  return `<p>Comunico che durante le ferie previste dal ${giorno(r.ferie_dal, 'primo giorno di ferie')} al ${giorno(r.ferie_al, 'ultimo giorno di ferie')} mi sono ammalato/a il ${giorno(r.data_inizio, 'primo giorno di malattia')}. Il medico ha trasmesso il ${certificato(r)}, con prognosi fino al ${giorno(r.fine_prognosi, 'ultimo giorno di prognosi')}.</p>
<p>Durante la malattia sono reperibile a questo indirizzo: ${v(r.indirizzo_rep, 'indirizzo completo')}.</p>
<p>Chiedo che i giorni coperti dal certificato siano considerati malattia e non ferie (art. 2109 del codice civile e sentenza della Corte costituzionale n. 616 del 1987) e che i giorni di ferie non goduti restino a mia disposizione, da concordare.</p>`;
}

function ricorso(r) {
  return `<p>Il/la sottoscritto/a propone ricorso, ai sensi dell'art. 46 della legge 9 marzo 1989, n. 88, contro il provvedimento ricevuto il ${giorno(r.data_rifiuto, 'data')}${' '}(n. ${vuoto('numero o protocollo')}), con cui l'Istituto non ha riconosciuto o ha ridotto l'indennità di malattia per il periodo dal ${giorno(r.data_inizio, 'primo giorno')} al ${vuoto('ultimo giorno')} (${certificato(r)}).</p>
<p>Motivi: ${r.spiegazione ? righe(r.spiegazione) : vuoto('perché il motivo del rifiuto non è giusto: date, certificati, prove')}</p>
<p>Chiedo l'annullamento del provvedimento e il pagamento dell'indennità dovuta, con gli interessi di legge.</p>
<p>Allego: copia del provvedimento; certificati di malattia; ${vuoto('altre prove')}; copia del documento d'identità.</p>`;
}

const CORPI = { giustificazione, comporto, aspettativa, congedo, permessi, ferie, ricorso };
export function lettera(tipo, r) {
  return `${testa(tipo, r)}\n${CORPI[tipo](r)}\n${firma(r)}`;
}
