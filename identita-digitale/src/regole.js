// Regole di «SPID, CIE e PEC: quale mi serve»: quale identità digitale basta per quello che la persona
// deve fare, come averla o recuperarla, cosa fare se l'ha attivata o usata un altro, cosa chiedere a un
// ufficio che non la accetta. Ogni regola viene da identita-digitale/dati/fonti.json (letta il 19/12/2026 su
// Normattiva, Gazzetta Ufficiale e siti ufficiali). Niente DOM: le stesse funzioni servono ai test e al
// server MCP. Nessuna preferenza tra i gestori SPID: solo criteri e fatti.

import DATI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, aggiungiGiorni, giorniTra } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
const R = DATI.regole;
/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));

/** I gestori SPID in attività, con i prezzi letti sulle loro pagine il giorno indicato in «letto». */
export const GESTORI = DATI.gestori;
/** I gestori che hanno chiuso. */
export const CESSATI = DATI.cessati;

// ---------- le opzioni del questionario ----------

export const OBIETTIVI = [
  ['servizi', 'Entrare nei servizi online (INPS, Fisco, Comune, sanità)'],
  ['documenti', 'Avere patente e tessera sanitaria sul telefono'],
  ['comunicare', 'Mandare o ricevere messaggi con valore di raccomandata'],
  ['firmare', 'Firmare un documento al computer o al telefono'],
  ['aiutare', 'Usare i servizi online per un genitore o un\'altra persona'],
  ['figlio', 'Dare un\'identità digitale a un figlio minorenne'],
  ['codici', 'Ho perso PIN, PUK o password'],
  ['numero', 'Ho cambiato numero di telefono'],
  ['paga', 'Il mio gestore SPID chiede di pagare'],
  ['chiude', 'Il mio gestore SPID chiude'],
  ['clonato', 'Qualcuno ha attivato o usato uno SPID a mio nome'],
  ['rifiuto', 'Un ufficio non accetta il mio SPID o la mia CIE'],
];
export const DOVE = [
  ['italia', 'Sono italiano e vivo in Italia'],
  ['estero', 'Sono italiano e vivo all\'estero (AIRE)'],
  ['straniero', 'Sono cittadino straniero e vivo in Italia'],
];
export const TELEFONI = [
  ['nfc', 'Smartphone con NFC (quello che paga avvicinandolo)'],
  ['no_nfc', 'Smartphone senza NFC, o non lo so'],
  ['semplice', 'Cellulare semplice, solo chiamate e SMS'],
  ['nessuno', 'Nessun cellulare'],
];
export const SCOPI_PEC = [
  ['una', 'Per una pratica, o ogni tanto'],
  ['sempre', 'Voglio ricevere lì tutto quello che mi scrivono gli uffici'],
];
export const COSE_PERSE = [
  ['pin', 'Il PIN della carta d\'identità elettronica'],
  ['puk', 'Il PUK, o tutti e due i codici'],
  ['password_cie', 'La password delle credenziali CIE'],
  ['password_spid', 'La password o il nome utente di SPID'],
];
export const COSA_CLONATO = [
  ['attivato', 'Hanno aperto uno SPID nuovo a mio nome'],
  ['usato', 'Hanno usato lo SPID che ho già'],
  ['cie', 'Mi hanno rubato la CIE o le sue credenziali'],
];
export const ENTI = [
  ['pa', 'Una pubblica amministrazione (Comune, Regione, ASL, scuola, INPS, ministero)'],
  ['servizio', 'Un gestore di servizi pubblici (acqua, trasporti, energia, società del Comune)'],
  ['privato', 'Un\'azienda privata'],
];
export const ACCETTA = [
  ['solo_spid', 'Solo SPID'],
  ['solo_cie', 'Solo la CIE'],
  ['credenziali', 'Solo nome utente e password suoi'],
];
export const GESTORI_SCELTA = [...GESTORI.map((g) => [g.id, g.nome]), ['teamsystem', 'TeamSystem ID (chiuso)'], ['intesa', 'Intesa ID (chiuso)'], ['non_so', 'Non lo so']];
export const MOTIVI_RECLAMO = [
  ['numero', 'Non cambia il numero o l\'email anche se l\'ho chiesto'],
  ['accesso', 'Non riesco più a entrare e l\'assistenza non risponde'],
  ['revoca', 'Non sospende o non revoca lo SPID'],
  ['costo', 'Mi fa pagare senza avermi avvisato'],
  ['chiusura', 'Ha chiuso senza avvisarmi in tempo'],
];

const NOMI_OBIETTIVO = Object.fromEntries(OBIETTIVI);
const vuota = (v) => v === undefined || v === null || v === '';
const gestoreDi = (r) => GESTORI.find((g) => g.id === r.gestore) || null;
const cessatoDi = (r) => CESSATI.find((g) => g.id === r.gestore) || null;
export const dataBreve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ');

/** Aggiunge mesi di calendario; se il giorno non esiste vale l'ultimo del mese. */
export function piuMesi(s, n) {
  const d = data(s);
  const g = d.getUTCDate();
  const f = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  f.setUTCDate(Math.min(g, new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate()));
  return iso(f);
}

/** Quanto costa l'anno uno SPID dal secondo anno, per questa persona. null = non si sa. */
export function canone(g, r = {}) {
  if (!g || g.canone === null || g.canone === undefined) return null;
  if (g.eta_gratis && Number(r.eta) >= g.eta_gratis) return 0;
  if (g.estero_gratis && r.dove === 'estero') return 0;
  return g.canone;
}

/** Cosa si riesce a fare con la CIE con il telefono e il computer che la persona ha. 'tre' | 'due' | 'nessuno' | 'dato' */
export function livelloCie(r = {}) {
  if (vuota(r.telefono)) return 'dato';
  if (r.telefono === 'nfc' || r.lettore === true) return 'tre';
  return r.telefono === 'nessuno' ? 'nessuno' : 'due';
}

// ---------- la valutazione ----------

function base() {
  return { verdetto: { tono: 'dato', titolo: '', testo: '' }, subito: false, strumenti: [], passi: [], avvisi: [], scadenze: [], lettere: [], collegamenti: [], usa: new Set(), gestori: false };
}

const COLL = {
  documenti: { strumento: 'documenti', titolo: 'Carta d\'identità, passaporto e patente', testo: 'Come si chiede la CIE, quanto costa, quanto dura e cosa fare se la perdi.' },
  truffe: { strumento: 'truffe', titolo: 'È una truffa?', testo: 'Per controllare il messaggio o la telefonata che ti ha chiesto i codici.' },
  denuncia: { strumento: 'denuncia', titolo: 'Denuncia e querela', testo: 'Cosa scrivere, dove presentarla ed entro quando.' },
  privacy: { strumento: 'privacy', titolo: 'I miei dati personali', testo: 'La richiesta di accesso e il reclamo al Garante.' },
  reclami: { strumento: 'reclami-pa', titolo: 'Reclami alla pubblica amministrazione', testo: 'Se l\'ufficio non risponde o il sito non funziona.' },
  navigatore: { strumento: 'navigatore', titolo: 'Navigatore dei servizi', testo: 'Dove si fa la pratica che ti serve.' },
  soggiorno: { strumento: 'soggiorno', titolo: 'Permesso di soggiorno', testo: 'Rinnovo, tempi e documenti.' },
  residenza: { strumento: 'residenza', titolo: 'Cambio di residenza', testo: 'Per iscriverti all\'anagrafe e poi chiedere la CIE.' },
  sostegno: { strumento: 'amministratore-sostegno', titolo: 'Amministratore di sostegno', testo: 'Quando una persona non riesce più a decidere da sola.' },
  banca: { strumento: 'banca', titolo: 'Problemi con la banca', testo: 'Se sono spariti soldi dal conto.' },
};

function schedaCie(r, e, posizione) {
  const l = livelloCie(r);
  const passi = [];
  e.usa.add('cie_gratis').add('cie_livelli');
  if (r.cie === true) {
    if (l === 'tre') {
      e.usa.add('cie_tre').add('cie_pin');
      passi.push(r.telefono === 'nfc' ? 'Scarica l\'app CieID dallo store ufficiale e registra la carta: servono le 8 cifre del PIN.' : 'Installa il Software CIE sul computer, collega il lettore contactless e tieni pronte le 8 cifre del PIN.');
      passi.push('Sul sito del servizio scegli «Entra con CIE».');
    } else {
      e.usa.add('cie_attivare');
      passi.push('Attiva le credenziali sul sito del Ministero dell\'Interno con codice fiscale, numero di serie della carta e prima metà del PUK.');
      passi.push('Scegli di ricevere il codice via SMS: basta un cellulare qualunque. Il numero deve essere quello dato al Comune.');
      passi.push('Così arrivi al livello 2. Se un servizio chiede il livello 3, la carta va letta da un telefono NFC o da un lettore.');
    }
    passi.push('Se non trovi PIN o PUK, si recuperano: scegli «Ho perso PIN, PUK o password» nella prima domanda.');
  } else {
    passi.push(r.dove === 'estero' ? 'Chiedi la CIE al tuo consolato.' : 'Prenota la CIE in Comune. Lascia un cellulare e un\'email: servono per attivare le credenziali e per recuperare il PUK.');
    passi.push('Conserva la ricevuta: c\'è la prima metà di PIN e PUK. Con quella attivi i livelli 1 e 2 anche prima che arrivi la carta.');
    if (r.dove === 'estero') e.usa.add('cie_estero');
    e.usa.add('cie_attivare');
  }
  return {
    id: 'cie', nome: 'Carta d\'identità elettronica (CIE)', posizione,
    esito: r.cie === true ? (l === 'nessuno' ? 'forse' : 'si') : 'forse',
    testo: r.cie === true
      ? (l === 'nessuno' ? 'Ce l\'hai già, ma senza cellulare serve un computer con un lettore contactless, oppure una delega.' : `Ce l'hai già: puoi usarla fino al livello ${l === 'tre' ? '3, il più alto' : l === 'due' ? '2, con un codice via SMS' : '3 se hai un telefono NFC, 2 con un codice via SMS'}. È gratuita e non ha canone.`)
      : 'È gratuita, non ha canone e arriva al livello 3. Serve anche per l\'IT-Wallet. Va chiesta allo sportello, quindi ci vuole un appuntamento.',
    passi,
  };
}

function schedaSpid(r, e, posizione) {
  e.usa.add('spid_attivare').add('spid_gestori').add('spid_costi').add('livelli').add('rilascio_controllo');
  const passi = [];
  let esito = 'forse', testo;
  if (r.spid === true) {
    esito = 'si';
    testo = 'Ce l\'hai già e le pubbliche amministrazioni lo devono accettare. Controlla se il tuo gestore chiede un canone dal secondo anno.';
  } else if (r.documento === false && r.cie !== true) {
    esito = 'no';
    testo = r.dove === 'straniero' ? 'Con il solo permesso di soggiorno non si può avere: serve un documento italiano.' : 'Serve un documento italiano valido: prima rinnova o chiedi la carta d\'identità.';
    if (r.dove === 'straniero') e.usa.add('spid_stranieri');
  } else if (r.telefono === 'nessuno') {
    esito = 'no';
    testo = 'Serve un cellulare usato solo da te: senza, non si può attivare.';
    e.usa.add('spid_personale');
  } else {
    testo = 'Lo rilasciano aziende accreditate dall\'AgID. Si attiva anche in un giorno, online o di persona. Alcuni gestori sono gratuiti, altri chiedono un canone dal secondo anno.';
    passi.push('Confronta i gestori nella tabella qui sotto: canone, modo di riconoscimento, livello, codici via SMS.');
    passi.push('Tieni pronti documento italiano valido, tessera sanitaria o codice fiscale, email e cellulare usati solo da te.');
    if (r.telefono === 'semplice') passi.push('Con un cellulare semplice scegli un gestore che manda i codici via SMS e controlla se gli SMS hanno un limite o un costo.');
    if (r.dove === 'estero') { passi.push('Dall\'estero scegli un gestore con area «Unione europea» o «mondo», o chiedi al consolato se fa il riconoscimento.'); e.usa.add('spid_estero'); }
    passi.push('Passa solo dall\'elenco ufficiale su spid.gov.it: chi ti chiede soldi per «farti lo SPID» non è un gestore.');
  }
  return { id: 'spid', nome: 'SPID', posizione, esito, testo, passi };
}

function schedaCns(r, e) {
  e.usa.add('cns');
  return { id: 'cns', nome: 'Tessera sanitaria con chip (CNS)', esito: 'forse', testo: 'Funziona come riserva, se ha il chip e l\'hai attivata. Gli uffici possono accettarla ma non sono obbligati.', passi: ['Servono un lettore di smart card e il PIN. Come attivarla lo dice la tua Regione.'] };
}

function servizi(r, e) {
  e.usa.add('accesso');
  const cie = schedaCie(r, e), spid = schedaSpid(r, e);
  const l = livelloCie(r);
  if (r.cie === true && l !== 'nessuno') {
    e.strumenti = r.spid === true ? [cie, spid] : [cie, spid];
    e.verdetto = { tono: 'si', titolo: 'Ti basta la carta d\'identità elettronica che hai già', testo: `Le pubbliche amministrazioni la devono accettare come SPID, è gratuita e ${l === 'tre' ? 'arriva al livello di sicurezza più alto' : l === 'due' ? 'funziona anche con un codice via SMS, senza smartphone' : 'funziona con l\'app CieID o con un codice via SMS'}. Uno SPID in più serve solo come riserva.` };
  } else if (r.spid === true && r.telefono !== 'nessuno') {
    e.strumenti = [spid, cie];
    e.verdetto = { tono: 'si', titolo: 'Per entrare nei servizi ti basta lo SPID che hai', testo: 'Se il tuo gestore chiede un canone puoi cambiare gestore o passare alla CIE, che è gratuita. La CIE serve comunque per l\'IT-Wallet.' };
  } else if (r.telefono === 'nessuno') {
    e.strumenti = [cie, spid];
    e.verdetto = { tono: 'forse', titolo: 'Senza cellulare: CIE con un lettore, oppure una delega', testo: r.cie === true ? 'Con la CIE, il suo PIN, un computer e un lettore contactless entri al livello 3 senza telefono. Se non usi il computer, puoi delegare una persona di fiducia.' : 'La strada è la CIE: con un computer e un lettore contactless entri senza telefono. Se non usi il computer, puoi delegare una persona di fiducia.' };
    deleghe(r, e);
  } else if (r.dove === 'straniero' && r.documento !== true) {
    e.strumenti = [cie, spid];
    e.usa.add('spid_stranieri').add('eidas');
    e.verdetto = { tono: 'forse', titolo: 'Prima la carta d\'identità elettronica', testo: 'Con il solo permesso di soggiorno non puoi avere SPID. Se sei residente in Italia chiedi la CIE al Comune: con quella entri nei servizi online, e se vuoi attivi anche SPID.' };
    e.avvisi.push('Se hai un\'identità digitale di un Paese dell\'Unione europea riconosciuta con eIDAS, le pubbliche amministrazioni italiane la devono accettare.');
  } else if (r.documento === false) {
    e.strumenti = [cie, spid];
    e.verdetto = { tono: 'forse', titolo: 'Prima la carta d\'identità elettronica', testo: 'Senza un documento italiano valido non puoi attivare SPID. Con la CIE risolvi tutte e due le cose: documento e accesso ai servizi, senza canoni.' };
  } else if (r.cie === undefined || r.telefono === undefined) {
    e.strumenti = [cie, spid];
    e.verdetto = { tono: 'dato', titolo: 'Per i servizi pubblici ne basta uno: CIE o SPID', testo: 'Rispondi alle domande sulla carta d\'identità e sul telefono per sapere quale ti conviene.' };
  } else {
    e.strumenti = [spid, cie];
    e.verdetto = { tono: 'forse', titolo: 'Se hai fretta SPID; se puoi aspettare la CIE', testo: 'SPID si attiva più in fretta, ma alcuni gestori chiedono un canone o un prezzo per il riconoscimento. La CIE si chiede allo sportello, è gratuita come identità digitale e vale anche come documento.' };
  }
  e.strumenti.push(schedaCns(r, e));
  e.gestori = r.cie !== true || r.spid === true;
  if (r.dove === 'estero') { e.usa.add('spid_estero').add('cie_estero'); e.avvisi.push('Se vivi all\'estero puoi usare un cellulare straniero con quasi tutti i gestori SPID; TIM id non li accetta.'); }
  e.avvisi.push(R.riforma.testo, R.convenzioni.testo);
  e.usa.add('riforma').add('convenzioni');
  e.collegamenti.push(COLL.documenti, COLL.navigatore);
  if (r.dove === 'straniero') e.collegamenti.push(COLL.soggiorno, COLL.residenza);
}

function documentiTelefono(r, e) {
  e.usa.add('wallet').add('wallet_documenti').add('wallet_vecchio');
  const ok = r.cie === true && r.telefono === 'nfc';
  e.verdetto = ok
    ? { tono: 'si', titolo: 'Puoi attivare l\'IT-Wallet nell\'app IO', testo: 'Hai quello che serve: la CIE e un telefono con NFC. È gratuito, facoltativo e si può disattivare quando vuoi.' }
    : r.cie === false || (r.telefono && r.telefono !== 'nfc')
      ? { tono: 'no', titolo: 'Per l\'IT-Wallet servono la CIE e un telefono con NFC', testo: `${r.cie === false ? 'Ti manca la carta d\'identità elettronica: SPID da solo non basta.' : 'Con il tuo telefono non si può attivare.'} Fino a luglio 2027 resta la vecchia funzione «Documenti su IO».` }
      : { tono: 'dato', titolo: 'L\'IT-Wallet è nell\'app IO, per tutti dal 23 novembre 2026', testo: 'Rispondi alle domande sulla carta d\'identità e sul telefono per sapere se puoi attivarlo.' };
  e.strumenti.push({ id: 'wallet', nome: 'IT-Wallet nell\'app IO', esito: ok ? 'si' : r.cie === false ? 'no' : 'forse', testo: R.wallet_documenti.testo, passi: ['Scarica o aggiorna l\'app IO dallo store ufficiale.', 'Entra con CIE o SPID, poi apri il portafoglio e attiva l\'IT-Wallet: avvicina la CIE e scrivi il PIN.', 'Aggiungi i documenti uno per uno. Chi li controlla usa un\'app ufficiale di verifica.'] });
  if (r.cie !== true) e.strumenti.push(schedaCie(r, e));
  e.avvisi.push('L\'IT-Wallet vale in Italia. All\'estero porta i documenti fisici. Non sostituisce la carta d\'identità: l\'IT-Wallet ID non è la copia digitale della CIE.');
  e.collegamenti.push(COLL.documenti);
}

function comunicare(r, e) {
  e.usa.add('pec').add('pec_istanze');
  const inad = { id: 'inad', nome: 'Domicilio digitale (INAD)', esito: 'forse', testo: R.inad_effetti.testo, passi: ['Entra in domiciliodigitale.gov.it con SPID, CIE o CNS e scrivi il tuo indirizzo PEC.', 'Attiva gli avvisi della PEC sul telefono o su un\'email che leggi ogni giorno.', R.inad_uscire.testo] };
  const pec = { id: 'pec', nome: 'Posta elettronica certificata (PEC)', esito: 'si', testo: R.pec.testo, passi: ['Attivala da un gestore PEC dell\'elenco AgID: di solito è a pagamento, con prezzi diversi da un gestore all\'altro.', 'Conserva la ricevuta di accettazione e quella di consegna: sono la prova.', 'Il valore di raccomandata c\'è solo se anche chi riceve ha una PEC.'] };
  if (vuota(r.scopo_pec)) e.verdetto = { tono: 'dato', titolo: 'PEC e domicilio digitale non sono la stessa cosa', testo: 'La PEC è la casella. Il domicilio digitale è la scelta di ricevere lì tutte le comunicazioni ufficiali. Dicci a cosa ti serve.' };
  else if (r.scopo_pec === 'una') {
    e.verdetto = { tono: 'si', titolo: 'Ti basta la PEC, senza iscriverla nell\'INAD', testo: 'Se scrivi a un ufficio dalla tua PEC, ti rispondono lì per quella pratica. Le altre comunicazioni continuano ad arrivare per posta.' };
    inad.esito = 'no';
  } else if (r.controllo_pec === false) {
    e.verdetto = { tono: 'no', titolo: 'Se non controlli la PEC spesso, non iscriverla nell\'INAD', testo: 'Multe, accertamenti e cartelle valgono come consegnati quando arrivano nella casella, anche se non li apri. Da quel giorno partono i termini per pagare o fare ricorso.' };
    inad.esito = 'no';
    e.usa.add('inad_effetti');
  } else {
    e.verdetto = { tono: r.controllo_pec === true ? 'si' : 'forse', titolo: 'Puoi iscrivere la PEC nell\'INAD: da quel momento gli uffici ti scrivono lì', testo: 'È una scelta facoltativa. Conviene solo se la casella è attiva, ha spazio libero e la guardi quasi ogni giorno: la consegna vale anche se non apri il messaggio.' };
  }
  e.strumenti.push(pec, inad);
  e.usa.add('inad').add('inad_effetti').add('inad_cura').add('inad_uscire');
  e.avvisi.push(R.inad_cura.testo, 'Per mandare una domanda a un ufficio spesso la PEC non serve: se entri nel suo sito con SPID o CIE la domanda è già valida.');
}

function firmare(r, e) {
  e.usa.add('firma').add('cie_firma').add('pec_istanze');
  const cie = r.cie === true && (r.telefono === 'nfc' || r.lettore === true);
  e.strumenti.push(
    { id: 'ciesign', nome: 'Firma con la CIE (app CieSign)', esito: cie ? 'si' : 'forse', testo: R.cie_firma.testo, passi: ['Scarica CieSign sul telefono con NFC, o usa il Software CIE con un lettore.', 'Scegli il file, avvicina la carta e scrivi il PIN.'] },
    { id: 'firma', nome: 'Firma digitale', esito: 'forse', testo: R.firma.testo, passi: ['Si compra da un prestatore di servizi fiduciari qualificato: l\'elenco è sul sito dell\'AgID.', 'Serve quando un bando, un albo o un contratto chiede proprio la «firma digitale» o «qualificata».'] },
  );
  e.verdetto = cie
    ? { tono: 'si', titolo: 'Puoi firmare gratis con la tua CIE', testo: 'È una firma elettronica avanzata: dà al documento il valore di una scrittura privata. Se chi lo riceve chiede una «firma digitale», leggi bene: quella è un\'altra cosa e si compra.' }
    : { tono: 'forse', titolo: 'Con la CIE firmi gratis; la firma digitale serve solo se la chiedono', testo: r.cie === true ? 'Per firmare con la CIE servono un telefono con NFC, o un computer con un lettore, e il PIN.' : 'Se non hai la CIE puoi chiederla al Comune, oppure comprare una firma digitale.' };
  e.avvisi.push('Per una domanda a un ufficio pubblico spesso non serve nessuna firma digitale: basta entrare nel suo sito con SPID o CIE, o mandare il modulo firmato a mano con la copia del documento.');
}

function deleghe(r, e) {
  e.usa.add('deleghe').add('deleghe_come').add('deleghe_avvio').add('delega_inps').add('spid_personale');
  const eta = Number(r.eta_aiutato ?? r.eta);
  const anziano = eta >= R.deleghe_come.eta;
  e.strumenti.push(
    { id: 'pgd', nome: 'Delega per tutti i servizi pubblici (piattaforma nazionale)', esito: 'forse', testo: R.deleghe.testo, passi: [
      R.deleghe_avvio.testo,
      r.ha_identita === true ? 'La persona da aiutare ha SPID o CIE: può fare la delega online. Chi la riceve l\'accetta entro 30 giorni.' : r.ha_identita === false ? `La persona da aiutare non ha SPID né CIE attiva: la strada è lo sportello del Comune${anziano ? ' o, avendo almeno 65 anni, la videochiamata' : ''}, quando il servizio è aperto.` : 'Se la persona da aiutare ha SPID o CIE la delega si fa online; se no in Comune o, dai 65 anni, in videochiamata.',
      ...(r.si_muove === false ? ['Se non può muoversi per motivi di salute, in Comune puoi andare tu con la delega firmata, la copia del suo documento e il certificato del medico del Servizio sanitario.'] : []),
    ] },
    { id: 'inps', nome: 'Delega INPS', esito: 'si', testo: R.delega_inps.testo, passi: [
      r.ha_identita === true ? 'Si registra online in MyINPS, alla voce «Deleghe identità digitali».' : 'In una sede INPS la persona da aiutare presenta il modulo AA08 e il suo documento.',
      ...(r.si_muove === false ? ['Se non può andarci per motivi di salute vai tu con il modulo AA09, il certificato del medico e il suo documento originale.'] : []),
      'Poi entri con il tuo SPID o la tua CIE e scegli se operare per te o per lei.',
    ] },
    { id: 'fisco', nome: 'Agenzia delle Entrate', esito: 'forse', testo: 'Ha una sua abilitazione per le persone di fiducia e per i rappresentanti (tutori, amministratori di sostegno, genitori). Modulo, durata e limiti sono sul sito dell\'Agenzia.', passi: ['Cerca «rappresentanti e persone di fiducia» su agenziaentrate.gov.it, oppure chiedi a un CAF, che può fare la dichiarazione con una delega di carta.'] },
  );
}

function aiutare(r, e) {
  deleghe(r, e);
  e.verdetto = { tono: 'si', titolo: 'Serve una delega, non la sua password', testo: 'Entri con la tua identità digitale e agisci per l\'altra persona. Usare lo SPID di un genitore, anche con il suo permesso, non è previsto: numero, email e password devono restare solo suoi.' };
  e.avvisi.push('Se la persona non è più in grado di capire e decidere, la delega non basta: serve un amministratore di sostegno nominato dal giudice.');
  e.collegamenti.push(COLL.sostegno, COLL.documenti);
}

function figlio(r, e) {
  e.usa.add('spid_minori').add('cie_minori');
  const n = r.eta_figlio;
  if (vuota(n)) e.verdetto = { tono: 'dato', titolo: 'Dipende dall\'età', testo: 'Sotto i 5 anni niente; dai 5 ai 13 solo per la scuola; dai 14 anni anche per altri servizi. Scrivi l\'età.' };
  else if (n < 5) e.verdetto = { tono: 'no', titolo: 'Sotto i 5 anni non si può avere', testo: 'Per le pratiche del bambino entri tu, con il tuo SPID o la tua CIE.' };
  else if (n < 14) e.verdetto = { tono: 'si', titolo: 'Può averla, ma solo per i servizi online della scuola', testo: 'Vale sia per SPID sia per la CIE. Per la salute, l\'INPS e il Comune entri tu come genitore.' };
  else if (n < 18) e.verdetto = { tono: 'si', titolo: 'Può avere SPID anche per servizi diversi dalla scuola', testo: 'Alcuni servizi chiedono ogni volta la tua autorizzazione, che dai con un avviso sul telefono. La CIE dei minorenni, per ora, funziona online solo per la scuola.' };
  else e.verdetto = { tono: 'si', titolo: 'A 18 anni fa tutto da solo', testo: 'Se aveva uno SPID da minorenne deve confermare al gestore che vuole tenerlo: finché non lo fa non può usarlo. Se no può usare la CIE o attivare uno SPID nuovo.' };
  if (n === undefined || (n >= 5 && n < 18)) {
    e.strumenti.push(
      { id: 'spid_minori', nome: 'SPID per minorenni', esito: 'si', testo: R.spid_minori.testo, passi: ['Entra nell\'area personale del tuo gestore SPID e cerca «minori».', 'Ricevi un codice di verifica e lo dai a tuo figlio, che completa la richiesta.', 'Al riconoscimento i minori di 14 anni devono essere accompagnati da te.'] },
      { id: 'cie_minori', nome: 'CIE del minorenne', esito: 'si', testo: R.cie_minori.testo, passi: ['Se ha già la CIE, attivi le credenziali con la prima metà del PUK: è gratis.'] },
    );
    if (r.spid === false) e.avvisi.push('Per chiedere lo SPID di tuo figlio devi avere SPID anche tu, con lo stesso gestore. Con la CIE del minore questo non serve.');
    e.gestori = true;
  }
  e.avvisi.push('Per fare pratiche al posto di un figlio minorenne la piattaforma nazionale delle deleghe prevede una delega dei genitori; all\'INPS si registra già in MyINPS.');
  e.usa.add('deleghe_avvio').add('delega_inps');
  e.collegamenti.push(COLL.documenti);
}

function codici(r, e) {
  const p = r.perso;
  if (vuota(p)) { e.verdetto = { tono: 'dato', titolo: 'Si recupera tutto: dicci che cosa hai perso', testo: 'PIN, PUK e password hanno strade diverse.' }; return; }
  if (p === 'pin') {
    e.usa.add('cie_pin').add('cie_puk');
    e.verdetto = { tono: 'si', titolo: 'Con il PUK imposti un PIN nuovo', testo: 'Lo fai dall\'app CieID con un telefono NFC, o dal Software CIE con un lettore. Non serve rifare la carta.' };
    e.passi = ['Cerca le due metà del PUK: la prima sulla ricevuta del Comune, la seconda nella lettera arrivata con la carta.', 'Apri l\'app CieID e scegli di sbloccare o cambiare il PIN.', 'Se non trovi neppure il PUK, scegli qui sopra «Il PUK, o tutti e due i codici».'];
  } else if (p === 'puk') {
    e.usa.add('cie_puk');
    if (r.contatti === false) {
      e.verdetto = { tono: 'si', titolo: 'Vai in un qualsiasi Comune: ti ristampa PIN e PUK', testo: 'Non deve essere il tuo. Non serve rifare la carta.' };
      e.passi = ['Porta la CIE e chiedi di aggiornare email e cellulare.', 'Chiedi la ristampa dei codici PIN e PUK.', 'Conserva i codici in un posto diverso dalla carta.'];
    } else {
      const ok = r.contatti === true;
      e.verdetto = { tono: ok ? 'si' : 'forse', titolo: ok ? 'Lo recuperi dall\'app CieID in 48 ore' : 'Se avevi dato email o cellulare al Comune lo recuperi dall\'app', testo: `Apri «Recupero PUK», avvicina la carta e scrivi il numero di serie e i contatti che avevi lasciato. ${ok ? 'Serve un telefono con NFC, anche di un\'altra persona di cui ti fidi.' : 'Se non li avevi dati, o non li ricordi, basta andare in un qualsiasi Comune.'}` };
      e.passi = ['Scarica l\'app CieID, apri il menu e scegli «Recupero PUK».', 'Dopo 48 ore arriva un SMS o un\'email per completare e vedere il PUK.', 'Con il PUK imposti un PIN nuovo.'];
      if (r.contatti === true && r.telefono && r.telefono !== 'nfc') e.passi.push('Se non hai un telefono con NFC, vai in un Comune e chiedi la ristampa.');
    }
  } else if (p === 'password_cie') {
    e.usa.add('cie_livelli').add('cie_attivare');
    e.verdetto = { tono: 'si', titolo: 'La password della CIE si cambia online', testo: 'Nella pagina di accesso «Entra con CIE» scegli «Recupera password». Con la carta e il PIN puoi comunque entrare al livello 3.' };
    e.passi = ['Vai su cartaidentita.interno.gov.it e scegli il recupero della password.', 'Se hai cambiato cellulare, prima aggiorna il numero in Comune e poi verifica di nuovo le credenziali.'];
  } else {
    const c = cessatoDi(r), g = gestoreDi(r);
    e.usa.add('spid_gestori').add('spid_gestione');
    if (c) return chiude(r, e);
    e.verdetto = { tono: 'si', titolo: g ? `La recuperi sul sito di ${g.nome}` : 'La recuperi sul sito del tuo gestore SPID', testo: 'Serve di solito il cellulare o l\'email con cui avevi attivato SPID. Se non li hai più, il gestore deve verificare di nuovo chi sei.' };
    e.passi = [g ? `Apri la pagina del gestore e scegli «password dimenticata». Assistenza: ${g.assistenza}.` : 'Non ricordi il gestore? Cerca nella posta «SPID» con il messaggio di attivazione, o guarda nel portale ANPR la sezione sugli strumenti digitali.', 'Non cercare il sito su un motore di ricerca e non seguire link arrivati per SMS: scrivi tu l\'indirizzo.'];
    e.lettere.push('reclamo');
  }
  e.collegamenti.push(COLL.documenti);
}

function numero(r, e) {
  e.usa.add('spid_gestione').add('cie_numero').add('spid_personale');
  const g = gestoreDi(r);
  e.verdetto = r.vecchio_numero === true
    ? { tono: 'si', titolo: 'Cambia il numero adesso, finché la vecchia SIM funziona', testo: 'Con il vecchio numero attivo ricevi ancora i codici e fai tutto online in pochi minuti, gratis.' }
    : { tono: r.vecchio_numero === false ? 'forse' : 'si', titolo: 'Devi dirlo al gestore SPID e, per la CIE, al Comune', testo: r.vecchio_numero === false ? 'Senza il vecchio numero non ricevi i codici: il gestore deve riconoscerti di nuovo. Il cambio è gratuito per legge.' : 'Il cambio del numero è gratuito e il gestore deve farlo subito.' };
  e.strumenti.push(
    { id: 'spid_numero', nome: `SPID${g ? `: ${g.nome}` : ''}`, esito: 'si', testo: R.spid_gestione.testo, passi: [g ? `Entra nell'area personale del gestore. Assistenza: ${g.assistenza}.` : 'Entra nell\'area personale del tuo gestore e cambia il cellulare.', ...(r.vecchio_numero === false ? ['Se non riesci a entrare, chiama l\'assistenza e chiedi come farti riconoscere di nuovo. Se non risponde, usa il reclamo qui sotto.'] : [])] },
    { id: 'cie_numero', nome: 'CIE', esito: 'si', testo: R.cie_numero.testo, passi: ['Con la carta, il PIN e un telefono NFC entri comunque al livello 3, anche con il numero vecchio.'] },
  );
  e.avvisi.push('Un vecchio numero può essere assegnato a un\'altra persona: non lasciarlo legato a SPID, banca ed email.');
  e.lettere.push('reclamo');
}

function paga(r, e) {
  e.usa.add('spid_costi').add('spid_gestione').add('cie_gratis');
  const g = gestoreDi(r), c = canone(g, r);
  e.gestori = true;
  if (cessatoDi(r)) return chiude(r, e);
  if (g && c === 0) e.verdetto = { tono: 'si', titolo: `Per te ${g.nome} risulta gratuito`, testo: `Sulla sua pagina, letta il ${dataBreve(g.letto)}: ${g.canone_testo.charAt(0).toLowerCase()}${g.canone_testo.slice(1)}. Se ti chiedono soldi, controlla che il messaggio venga davvero dal gestore.` };
  else if (g && c) e.verdetto = { tono: 'forse', titolo: `${g.nome} può chiedere un canone, ma non sei obbligato a pagarlo`, testo: `Prezzo letto il ${dataBreve(g.letto)}: ${g.canone_testo}. Puoi pagare, passare a un gestore gratuito o usare la CIE, che non ha canone.` };
  else e.verdetto = { tono: 'forse', titolo: 'Il gestore può chiedere un canone, ma non sei obbligato a pagarlo', testo: 'Puoi passare a un gestore gratuito o usare la CIE, che non ha canone. Le pubbliche amministrazioni accettano tutti i gestori allo stesso modo.' };
  if (g?.nota) e.avvisi.push(g.nota);
  e.passi = ['Non pagare da un link arrivato per SMS o email: entra nel sito del gestore scrivendo tu l\'indirizzo.', ...(r.cie === true ? ['Hai già la CIE: attiva le credenziali e usala al posto di SPID.'] : ['Se cambi gestore, prima attiva il nuovo SPID e prova a entrare, poi chiudi il vecchio.']), 'Se non vuoi più il vecchio SPID chiedi la revoca: è gratuita.'];
  e.avvisi.push('Passando a un altro gestore non perdi dati: le pratiche restano negli uffici, legate al tuo codice fiscale.', R.riforma.testo);
  e.usa.add('riforma').add('livelli');
  e.strumenti.push(schedaCie(r, e));
  e.lettere.push('reclamo');
  e.collegamenti.push(COLL.truffe);
}

function chiude(r, e) {
  e.usa.add('gestore_cessa').add('spid_gestori').add('cie_gratis');
  e.gestori = true;
  const c = cessatoDi(r), g = gestoreDi(r);
  if (c) {
    e.verdetto = { tono: 'no', titolo: `${c.nome} non funziona più dal ${dataBreve(c.dal)}`, testo: `${c.testo} Per entrare nei servizi attiva uno SPID con un altro gestore o usa la CIE.` };
  } else {
    e.verdetto = { tono: 'forse', titolo: 'Il gestore deve avvisarti almeno 60 giorni prima', testo: 'Deve anche dirti quale gestore lo sostituisce. Il passaggio si fa solo se sei d\'accordo: puoi scegliere un altro gestore o la CIE.' };
    if (g) e.avvisi.push(`${g.nome} il ${dataBreve(VERIFICATO)} era ancora tra i gestori in attività: controlla che l'avviso sia vero sul suo sito e su spid.gov.it.`);
  }
  e.passi = ['Prima della chiusura attiva il nuovo accesso e prova a entrare nei servizi che usi.', 'Salva le ricevute e i contratti che hai nell\'area personale del vecchio gestore.', 'Le pratiche negli uffici non si perdono: sono legate al tuo codice fiscale, non al gestore.'];
  if (!c && r.data_chiusura && data(r.data_chiusura)) {
    e.scadenze.push({ titolo: 'Attiva il nuovo SPID o la CIE entro questo giorno', data: r.data_chiusura, testo: 'È la data di chiusura che ti hanno comunicato.' });
    e.avvisi.push(`L'avviso doveva arrivarti entro il ${dataBreve(iso(aggiungiGiorni(data(r.data_chiusura), -R.gestore_cessa.giorni)))}, 60 giorni prima della chiusura.`);
  }
  e.strumenti.push(schedaCie(r, e));
  e.lettere.push('reclamo');
  e.collegamenti.push(COLL.truffe);
}

function clonato(r, e, oggi) {
  e.subito = true;
  e.usa.add('abuso').add('anpr').add('anpr_limite').add('sostituzione').add('garante').add('agid_vigila');
  if (r.clonato_cosa === 'cie') {
    e.usa.add('cie_blocco');
    e.verdetto = { tono: 'no', titolo: 'Blocca subito la carta: 800 098558', testo: 'Il numero risponde dal lunedì al venerdì dalle 8 alle 18 e il sabato dalle 8 alle 14. Poi fai la denuncia e portala in Comune per avere una carta nuova.' };
    e.passi = ['Se ti hanno rubato solo nome utente e password della CIE, cambia la password e revoca le credenziali di livello 1 e 2 dall\'area personale sul sito del Ministero.', 'Fai la denuncia ai Carabinieri o alla Polizia.', 'Guarda nel portale ANPR se ci sono identità digitali che non riconosci.', 'Controlla conto, carte e l\'IBAN registrato all\'INPS, al Fisco e dal datore di lavoro.'];
  } else {
    const nuovo = r.clonato_cosa !== 'usato';
    if (!nuovo) e.usa.add('spid_avvisi');
    e.usa.add('documentazione').add('gdpr_accesso');
    e.verdetto = { tono: 'no', titolo: 'Fai sospendere subito lo SPID, poi porta la denuncia al gestore', testo: 'Il gestore lo sospende al massimo per 30 giorni. Se in quei giorni riceve la copia della denuncia lo revoca; se non la riceve, lo riattiva.' };
    e.passi = [
      nuovo ? 'Chiama il gestore che ha rilasciato lo SPID falso e chiedi la sospensione immediata. Se non sai quale sia, guarda nel portale ANPR la sezione sugli strumenti digitali; se non la trovi, chiedi a ogni gestore.' : 'Chiama il tuo gestore e chiedi la sospensione immediata. Se sai in quale servizio è stato usato, chiedila anche lì.',
      'Conferma per scritto con la lettera qui sotto, meglio da PEC.',
      'Fai la denuncia ai Carabinieri o alla Polizia e manda subito la copia al gestore.',
      'Controlla conto, carte e l\'IBAN registrato all\'INPS, al Fisco e dal datore di lavoro: qualcuno potrebbe averlo cambiato per farsi pagare al posto tuo.',
      'Cambia la password dell\'email e, se hai mandato foto dei documenti a qualcuno, scrivilo nella denuncia.',
      'Se il gestore non si muove, segnalalo all\'AgID e fai reclamo al Garante privacy.',
    ];
    if (r.data_sospensione && data(r.data_sospensione)) e.scadenze.push({ titolo: 'Ultimo giorno per far arrivare la denuncia al gestore', data: iso(aggiungiGiorni(data(r.data_sospensione), R.abuso.giorni)), testo: '30 giorni dalla sospensione: dopo, senza denuncia, lo SPID può tornare attivo.' });
    if (r.data_lettera && data(r.data_lettera)) e.scadenze.push({ titolo: 'Il gestore deve rispondere sui tuoi dati', data: piuMesi(r.data_lettera, R.gdpr_accesso.mesi), testo: 'Un mese dalla lettera, prorogabile di due se la richiesta è complessa. Se non risponde puoi fare reclamo al Garante.' });
    e.lettere.push('disconoscimento', 'reclamo');
  }
  e.avvisi.push(R.anpr.testo, R.anpr_limite.testo);
  e.collegamenti.push(COLL.denuncia, COLL.truffe, COLL.privacy, COLL.banca);
}

function rifiuto(r, e) {
  e.usa.add('accesso').add('difensore').add('sanzione').add('livelli');
  const cosa = { solo_spid: 'accetta solo SPID', solo_cie: 'accetta solo la CIE', credenziali: 'chiede solo credenziali sue' }[r.accetta];
  if (vuota(r.ente_tipo) || vuota(r.accetta)) {
    e.verdetto = { tono: 'dato', titolo: 'Una pubblica amministrazione deve accettare sia SPID sia la CIE', testo: 'Dicci chi è e che cosa accetta: per le aziende private la regola è diversa.' };
    return;
  }
  if (r.ente_tipo === 'pa') {
    e.verdetto = { tono: 'si', titolo: 'L\'ufficio deve accettare sia SPID sia la CIE', testo: `Se ${cosa}, la regola dell'articolo 64 del Codice dell'amministrazione digitale non sembra rispettata. Scrivi prima all'ufficio; se non cambia, segnalalo al difensore civico per il digitale.` };
    e.lettere.push('difensore');
    e.passi = ['Salva la pagina di accesso con la data: è la prova.', 'Controlla che il problema non sia il livello: se il servizio chiede il livello 3, alcuni SPID non bastano e non è una violazione.', 'Scrivi all\'ufficio relazioni con il pubblico o al responsabile della transizione digitale dell\'ente.', 'Manda la segnalazione al difensore civico per il digitale: una per ogni amministrazione, con le prove.', 'Se hai una scadenza vicina non aspettare la risposta: presenta la domanda per PEC o allo sportello.'];
    e.usa.add('pec_istanze');
    if (r.accetta === 'credenziali') e.avvisi.push('Per le imprese e i professionisti gli uffici possono ancora usare altri sistemi di accesso: l\'obbligo di cui parliamo riguarda i cittadini.');
    e.avvisi.push('Il difensore civico controlla la regola, ma non risolve la tua pratica e non ripara il sito.');
  } else if (r.ente_tipo === 'servizio') {
    e.usa.add('accesso_altri');
    e.verdetto = { tono: 'forse', titolo: 'Per i gestori di servizi pubblici l\'obbligo dipende da un decreto', testo: 'La legge rinvia a un decreto la data da cui devono usare solo SPID, CIE e CNS. Puoi comunque chiedere al gestore di aggiungere la CIE e segnalare il caso al difensore civico per il digitale.' };
    e.lettere.push('difensore');
    e.passi = ['Scrivi al servizio clienti e chiedi un altro modo per farti riconoscere.', 'Se non risponde, manda la segnalazione all\'AgID.'];
  } else {
    e.usa.add('accesso_altri');
    e.verdetto = { tono: 'no', titolo: 'Un\'azienda privata può scegliere', testo: 'Per i privati usare SPID o la CIE è una facoltà. Puoi chiedere un altro modo per farti riconoscere, ma non c\'è un obbligo da segnalare.' };
  }
  e.collegamenti.push(COLL.reclami);
}

const CASI = { servizi, documenti: documentiTelefono, comunicare, firmare, aiutare, figlio, codici, numero, paga, chiude, clonato, rifiuto };

/**
 * Quale identità digitale serve e cosa fare.
 * @param {object} r risposte del questionario (vedi domande.js)
 * @param {{ oggi?: string }} opzioni
 */
export function valutaIdentita(r = {}, { oggi } = {}) {
  const e = base();
  const o = oggiDi(oggi);
  const caso = CASI[r.obiettivo];
  if (!caso) {
    e.verdetto = { tono: 'dato', titolo: 'Di solito ne basta una', testo: 'Per i servizi pubblici SPID e carta d\'identità elettronica valgono lo stesso. La PEC serve a mandare messaggi, non a entrare nei siti. Dicci cosa devi fare.' };
  } else caso(r, e, o);
  e.obiettivo = caso ? r.obiettivo : null;
  e.etichetta = NOMI_OBIETTIVO[r.obiettivo] || null;
  e.scadenze = e.scadenze.map((s) => { const g = giorniTra(o, data(s.data)); return { ...s, giorniMancanti: g, scaduta: g < 0 }; }).sort((a, b) => a.data.localeCompare(b.data));
  e.lettere = [...new Set(e.lettere)];
  const visti = new Set();
  e.collegamenti = e.collegamenti.filter((c) => !visti.has(c.strumento) && visti.add(c.strumento));
  e.avvisi = [...new Set(e.avvisi)];
  e.fonti = [...e.usa].map((id) => ({ id, ...FONTI[id] }));
  delete e.usa;
  return e;
}

/** La tabella dei gestori SPID per questa persona: solo fatti, in ordine alfabetico. */
export function tabellaGestori(r = {}) {
  return GESTORI.map((g) => ({ ...g, canone_mio: canone(g, r), mio: g.id === r.gestore })).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
}

/** Ordina la tabella per una colonna; i valori che non si sanno vanno sempre in fondo. */
export function ordinaGestori(righe, colonna, giu = false) {
  return [...righe].sort((a, b) => {
    const x = a[colonna], y = b[colonna];
    if (x === null || x === undefined) return y === null || y === undefined ? a.nome.localeCompare(b.nome, 'it') : 1;
    if (y === null || y === undefined) return -1;
    const c = typeof x === 'string' ? x.localeCompare(y, 'it') : Number(x) - Number(y);
    return (giu ? -c : c) || a.nome.localeCompare(b.nome, 'it');
  });
}

/** L'esito in testo semplice (server MCP, chat). */
export function testo(e) {
  const r = [e.verdetto.titolo, e.verdetto.testo];
  for (const s of e.strumenti) r.push('', `${s.nome}: ${s.testo}`, ...s.passi.map((p) => `- ${p}`));
  if (e.passi.length) r.push('', 'Cosa fare:', ...e.passi.map((p, i) => `${i + 1}. ${p}`));
  if (e.scadenze.length) r.push('', 'Date:', ...e.scadenze.map((s) => `- ${dataBreve(s.data)}: ${s.titolo}. ${s.testo}`));
  if (e.gestori) r.push('', `Gestori SPID (pagine lette il ${dataBreve(VERIFICATO)}):`, ...tabellaGestori().map((g) => `- ${g.nome}: ${g.canone_testo}. Riconoscimento: ${g.riconoscimento} Livello massimo ${g.livelli}.`));
  if (e.avvisi.length) r.push('', 'Da sapere:', ...e.avvisi.map((a) => `- ${a}`));
  r.push('', 'Fonti:', ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  return r.join('\n');
}
