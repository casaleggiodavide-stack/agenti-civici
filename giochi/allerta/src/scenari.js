// Allerta: cosa fai adesso? Le regole vere, le fonti e gli scenari del gioco.
// Ogni cosa che nel gioco dà o toglie punti rimanda a una voce di REGOLE, e ogni voce a una pagina ufficiale
// letta il giorno scritto in LETTO. Qui non c'è codice di gioco: quello sta in regole.js.

export const LETTO = '2026-12-19';

const INR = 'https://iononrischio.protezionecivile.gov.it/it/preparati/';
const DPC = 'https://rischi.protezionecivile.gov.it/it/';
export const FONTI = {
  'inr-alluvione': { titolo: 'Io non rischio, Cosa fare: alluvione', url: `${INR}alluvione/cosa-fare/` },
  'inr-alluvione-sapere': { titolo: 'Io non rischio, Cosa sapere: alluvione', url: `${INR}alluvione/cosa-sapere/` },
  'inr-terremoto': { titolo: 'Io non rischio, Cosa fare: terremoto', url: `${INR}terremoto/cosa-fare/` },
  'inr-incendi': { titolo: 'Io non rischio, Cosa fare: incendi boschivi', url: `${INR}incendi-boschivi/cosa-fare/` },
  'inr-incendi-sapere': { titolo: 'Io non rischio, Cosa sapere: incendi boschivi', url: `${INR}incendi-boschivi/cosa-sapere/` },
  'dpc-meteo': { titolo: 'Protezione Civile, Rischio meteo-idro: sei preparato?', url: `${DPC}meteo-idro/sei-preparato/` },
  'dpc-sismico': { titolo: 'Protezione Civile, Rischio sismico: sei preparato?', url: `${DPC}sismico/sei-preparato/` },
  'dpc-incendi': { titolo: 'Protezione Civile, Rischio incendi boschivi: sei preparato?', url: `${DPC}incendi-boschivi/sei-preparato/` },
  'dpc-colori': { titolo: 'Protezione Civile, Tabella delle allerte meteo-idro', url: `${DPC}meteo-idro/allertamento/tabella-allerte-e-scenari-di-criticita/` },
  'dpc-calore': { titolo: 'Protezione Civile, In caso di ondate di calore', url: 'https://www.protezionecivile.gov.it/it/approfondimento/in-caso-di-ondate-di-calore/' },
  'ra-blackout': { titolo: 'Comune di Ravenna, Manuale di protezione civile: rischio black out', url: 'https://comune.ravenna.it/wp-content/uploads/2025/10/Manuale-prot.-civ.-Rischio-blackout-elettrico.pdf' },
  'it-alert': { titolo: 'IT-alert, Quando si usa', url: 'https://www.it-alert.it/it/quando-si-usa/' },
  nue: { titolo: 'Numero unico europeo 112, Ministero dell\'Interno', url: 'https://112.gov.it/' },
};

// verso: 'si' = da fare, 'no' = da non fare. testo: l'indicazione ufficiale detta in breve.
const R = (rischio, verso, testo, fonte) => ({ rischio, verso, testo, fonte });
export const REGOLE = {
  // in tempo di pace
  'pace-mobili': R('pace', 'si', 'Fissa alle pareti scaffali, librerie e mobili alti, e allontana quelli pesanti da letti e divani.', 'inr-terremoto'),
  'pace-kit': R('pace', 'si', 'Prepara un kit di emergenza: copia dei documenti, pronto soccorso, torcia elettrica, radio a pile.', 'inr-alluvione'),
  'pace-attesa': R('pace', 'si', 'Informati sul Piano di protezione civile del tuo Comune: lì trovi vie di fuga e aree di attesa.', 'inr-terremoto'),
  'pace-rubinetti': R('pace', 'si', 'Impara dove sono e come si chiudono i rubinetti di gas e acqua e l\'interruttore generale della luce.', 'inr-terremoto'),
  'pace-cantina': R('pace', 'si', 'Non tenere beni di valore in cantina o al piano seminterrato.', 'inr-alluvione'),
  'pace-assistenza': R('pace', 'si', 'Se in casa c\'è chi ha bisogno di assistenza particolare, segnalalo al Comune.', 'inr-alluvione'),
  'pace-tombino': R('pace', 'si', 'Segnala al Comune tombini intasati, rifiuti ingombranti e corsi d\'acqua ostruiti.', 'inr-alluvione'),
  'pace-vasi': R('pace', 'si', 'Fissa vasi e oggetti su balconi e davanzali: il vento forte può portarli via.', 'dpc-meteo'),
  // alluvione
  'all-sali': R('alluvione', 'si', 'Se sei in un seminterrato o al piano terra, sali ai piani superiori.', 'inr-alluvione'),
  'all-cantina': R('alluvione', 'no', 'Non scendere in cantina, seminterrati o garage per salvare le tue cose: rischi la vita.', 'inr-alluvione'),
  'all-auto': R('alluvione', 'no', 'Non uscire assolutamente per mettere al sicuro l\'automobile.', 'inr-alluvione'),
  'all-ascensore': R('alluvione', 'no', 'Evita l\'ascensore: si può bloccare.', 'inr-alluvione'),
  'all-gas': R('alluvione', 'si', 'Chiudi il gas.', 'inr-alluvione'),
  'all-luce': R('alluvione', 'si', 'Disattiva l\'impianto elettrico, ma non toccarlo mai con mani o piedi bagnati: se l\'acqua è già entrata, lascia stare e sali.', 'inr-alluvione'),
  'all-telefono': R('alluvione', 'no', 'Limita l\'uso del cellulare: le linee libere servono ai soccorsi.', 'inr-alluvione'),
  'all-ponte': R('alluvione', 'no', 'Stai lontano da argini, ponti e sottopassi. Anche pochi centimetri d\'acqua possono farti cadere.', 'inr-alluvione'),
  'all-informati': R('alluvione', 'si', 'Tieniti informato e segui le indicazioni delle autorità.', 'inr-alluvione'),
  // terremoto
  'ter-riparo': R('terremoto', 'si', 'Durante la scossa: sotto un tavolo o un letto resistente, sotto una trave, nel vano di una porta in un muro portante o vicino a una parete portante.', 'inr-terremoto'),
  'ter-centro': R('terremoto', 'no', 'Non restare al centro della stanza: possono cadere oggetti, intonaco, mobili.', 'inr-terremoto'),
  'ter-fuori': R('terremoto', 'no', 'Non precipitarti fuori: aspetta la fine della scossa.', 'inr-terremoto'),
  'ter-rubinetti': R('terremoto', 'si', 'Finita la scossa, prima di uscire chiudi gas e acqua.', 'inr-terremoto'),
  'ter-luce': R('terremoto', 'si', 'Finita la scossa, prima di uscire stacca la luce e mettiti le scarpe.', 'inr-terremoto'),
  'ter-ascensore': R('terremoto', 'no', 'Uscendo evita l\'ascensore e fai attenzione alle scale, che possono essere danneggiate.', 'inr-terremoto'),
  'ter-telefono': R('terremoto', 'no', 'Limita, per quanto possibile, l\'uso del telefono.', 'inr-terremoto'),
  'ter-auto': R('terremoto', 'no', 'Limita l\'uso dell\'auto: può intralciare i mezzi di soccorso.', 'inr-terremoto'),
  'ter-attesa': R('terremoto', 'si', 'Raggiungi l\'area di attesa prevista dal Piano di protezione civile del Comune.', 'inr-terremoto'),
  // frana
  'fra-via': R('frana', 'si', 'Allontanati prima possibile, di lato rispetto al percorso della frana, verso un posto più elevato o stabile.', 'dpc-meteo'),
  'fra-muri': R('frana', 'no', 'Non contare sui muri: non ci sono case che possano fermare una frana.', 'dpc-meteo'),
  'fra-ciglio': R('frana', 'no', 'Non avvicinarti al ciglio di una frana: è instabile.', 'dpc-meteo'),
  'fra-pali': R('frana', 'no', 'Non fermarti sotto alberi, pali o tralicci: possono cadere.', 'dpc-meteo'),
  'fra-gas': R('frana', 'no', 'Se un palazzo perde gas, non entrare a chiudere il rubinetto: segnalalo ai Vigili del Fuoco.', 'dpc-meteo'),
  // incendio boschivo
  'inc-chiama': R('incendio', 'si', 'Se vedi fiamme, o anche solo fumo, chiama subito il 115 o, dove è attivo, il 112, e spiega bene dove.', 'inr-incendi'),
  'inc-altri': R('incendio', 'no', 'Non pensare che altri abbiano già chiamato.', 'inr-incendi'),
  'inc-fuga': R('incendio', 'si', 'Cerca una via di fuga sicura: una strada o un corso d\'acqua.', 'inr-incendi'),
  'inc-vento': R('incendio', 'no', 'Non fermarti nei posti verso cui soffia il vento: puoi restare senza via di fuga.', 'inr-incendi'),
  'inc-strada': R('incendio', 'no', 'L\'incendio non è uno spettacolo: non sostare lungo le strade, intralci i soccorsi.', 'dpc-incendi'),
  // ondata di calore
  'cal-uscire': R('caldo', 'no', 'Non uscire nelle ore più calde, dalle 11 alle 18.', 'dpc-calore'),
  'cal-sport': R('caldo', 'no', 'Niente esercizio fisico nelle ore più calde.', 'dpc-calore'),
  'cal-cane': R('caldo', 'no', 'Non far uscire gli animali nelle ore più calde: l\'asfalto è rovente. Acqua fresca sempre.', 'dpc-calore'),
  'cal-auto': R('caldo', 'no', 'Evita i viaggi in auto nelle ore più calde, e non lasciarci mai dentro neonati o animali.', 'dpc-calore'),
  'cal-persiane': R('caldo', 'si', 'In casa proteggiti dal sole con tende o persiane.', 'dpc-calore'),
  'cal-clima': R('caldo', 'si', 'Climatizzatore non sotto i 25-27 gradi.', 'dpc-calore'),
  'cal-clima18': R('caldo', 'no', 'Non impostare il climatizzatore sotto i 25-27 gradi.', 'dpc-calore'),
  'cal-bere': R('caldo', 'si', 'Bevi molta acqua, almeno un litro e mezzo al giorno, e mangia frutta fresca.', 'dpc-calore'),
  'cal-alcol': R('caldo', 'no', 'Evita bevande alcoliche, zuccherate o con caffeina.', 'dpc-calore'),
  'cal-ventola': R('caldo', 'no', 'Non puntare il ventilatore direttamente sul corpo.', 'dpc-calore'),
  'cal-soli': R('caldo', 'si', 'Offri aiuto a chi rischia di più, come gli anziani che vivono da soli.', 'dpc-calore'),
  // temporale
  'tem-dentro': R('temporale', 'si', 'Se senti i tuoni raggiungi subito un luogo chiuso, e aspetta 30 minuti dopo l\'ultimo tuono per uscire.', 'dpc-meteo'),
  'tem-albero': R('temporale', 'no', 'Non ripararti sotto alberi o pali: sono i bersagli preferiti dei fulmini.', 'dpc-meteo'),
  'tem-tettoia': R('temporale', 'no', 'Tettoie, balconi e verande non sono luoghi sicuri: stai dentro, lontano da porte e finestre.', 'dpc-meteo'),
  'tem-finestra': R('temporale', 'si', 'Chiudi porte e finestre e stanne lontano.', 'dpc-meteo'),
  'tem-spina': R('temporale', 'si', 'Tieni spenti televisore, computer ed elettrodomestici, meglio se staccando la spina.', 'dpc-meteo'),
  'tem-acqua': R('temporale', 'no', 'Evita il contatto con l\'acqua: piatti e doccia possono aspettare.', 'dpc-meteo'),
  'tem-fisso': R('temporale', 'no', 'Non usare il telefono fisso. Cellulare e cordless invece vanno bene.', 'dpc-meteo'),
  'tem-cantina': R('temporale', 'no', 'Non andare in scantinati e garage: con gli scrosci forti si allagano in fretta.', 'dpc-meteo'),
  // black-out
  'blk-ascensore': R('blackout', 'no', 'Non usare l\'ascensore finché non è annunciato il ripristino: la corrente può tornare solo per un attimo.', 'ra-blackout'),
  'blk-spegni': R('blackout', 'si', 'Spegni gli apparecchi elettrici che erano in uso.', 'ra-blackout'),
  'blk-medico': R('blackout', 'si', 'Se serve corrente per un apparecchio medico vitale, rivolgiti al 118 o ai servizi sociali.', 'ra-blackout'),
  'blk-telefono': R('blackout', 'no', 'Non telefonare per chiedere informazioni: usa il telefono solo per le emergenze.', 'ra-blackout'),
  'blk-radio': R('blackout', 'si', 'Ascolta le notizie alla radio a pile.', 'ra-blackout'),
  'blk-torcia': R('blackout', 'si', 'Tieni pronte la torcia elettrica e le pile di riserva.', 'ra-blackout'),
  'blk-frigo': R('blackout', 'no', 'Non aprire di continuo frigorifero e congelatore.', 'ra-blackout'),
  'blk-generatore': R('blackout', 'no', 'Non accendere mai un generatore dentro casa o in garage.', 'ra-blackout'),
  'blk-insieme': R('blackout', 'no', 'Quando la corrente torna, non riaccendere tutti gli elettrodomestici insieme.', 'ra-blackout'),
};

export const RISCHI = {
  pace: 'In tempo di pace', alluvione: 'Alluvione', terremoto: 'Terremoto', frana: 'Frana', incendio: 'Incendio boschivo',
  caldo: 'Ondata di calore', temporale: 'Temporale forte', blackout: 'Black-out',
};

// ---------------------------------------------------------------- chi abita la casa (persone inventate)
export const PERSONE = [
  { id: 'marta', nome: 'Marta', adulta: true, passo: 1 },
  { id: 'leo', nome: 'Leo', adulta: false, passo: 1 },
  { id: 'ada', nome: 'Ada', adulta: true, passo: 1.6 },
  { id: 'gino', nome: 'Gino', adulta: true, passo: 1.1 },
];

// ---------------------------------------------------------------- in tempo di pace
export const PREPARATIVI = [
  { id: 'mobili', nodo: '2R', icona: '📚', nome: 'Fissa la libreria', regola: 'pace-mobili', serve: ['terremoto'], effetto: 'Nel terremoto in soggiorno e in studio non cade niente.' },
  { id: 'kit', nodo: '2S', icona: '🎒', nome: 'Kit di emergenza', regola: 'pace-kit', serve: ['terremoto', 'frana', 'incendio', 'blackout'], effetto: 'Chi esce ha lo zaino, e al buio la torcia è a portata di mano.' },
  { id: 'attesa', nodo: 'attesa', icona: '📍', nome: 'Trova l\'area di attesa', regola: 'pace-attesa', serve: ['terremoto', 'frana', 'incendio'], effetto: 'All\'area di attesa si arriva quasi nella metà del tempo.' },
  { id: 'rubinetti', nodo: '2L', icona: '🔧', nome: 'Prova gas e luce', regola: 'pace-rubinetti', serve: ['alluvione', 'terremoto'], effetto: 'Chiudere gas e luce diventa un attimo.' },
  { id: 'cantina', nodo: '0L', icona: '📦', nome: 'Sgombra la cantina', regola: 'pace-cantina', serve: ['alluvione', 'temporale'], effetto: 'Nessuno avrà voglia di scendere a salvare qualcosa.' },
  { id: 'assistenza', nodo: '3S', icona: '👵', nome: 'Segnala che Ada va aiutata', regola: 'pace-assistenza', serve: ['alluvione', 'terremoto', 'frana', 'incendio'], effetto: 'Un volontario dà il braccio ad Ada: cammina come gli altri.' },
  { id: 'tombino', nodo: 'strada', icona: '🕳️', nome: 'Segnala il tombino', regola: 'pace-tombino', serve: ['alluvione', 'temporale'], effetto: 'L\'acqua sale più piano.' },
  { id: 'vasi', nodo: '3R', icona: '🪴', nome: 'Fissa i vasi', regola: 'pace-vasi', serve: ['temporale'], effetto: 'Nessuno dovrà uscire sotto il temporale per i vasi.' },
];

// ---------------------------------------------------------------- gli scenari
// cose: ciò che si può toccare. effetto: 'ok' giusta, 'sbaglio' toglie punti, 'pericolo' interviene il Polpo.
//   serve: va fatta per chiudere lo scenario; adulti: Leo non la fa; da/a: quando c'è (decimi di secondo).
// idee: quello che alle persone viene in mente da sole. va: dove vanno; qui: la pensano stando ferme.
const ok = (id, nodo, icona, nome, regola, altro = {}) => ({ id, nodo, icona, nome, regola, effetto: 'ok', serve: true, ...altro });
const no = (id, nodo, icona, nome, regola, effetto = 'sbaglio') => ({ id, nodo, icona, nome, regola, effetto, serve: false });
const si = (id, va, icona, testo, regola, altro = {}) => ({ id, va, icona, testo, regola, buona: true, effetto: 'ok', ...altro });
const mala = (id, va, icona, testo, regola, effetto = 'sbaglio', altro = {}) => ({ id, va, icona, testo, regola, buona: false, effetto, ...altro });
const GRANDI = ['marta', 'gino'];

export const SCENARI = {
  alluvione: {
    nome: 'Alluvione', icona: '🌊', durata: 340, minimo: 0, uscita: false,
    allerta: { colore: 'rossa', da: 'La dà la Regione, e il Comune avvisa i cittadini' },
    testo: 'Il fiume esce dagli argini e l\'acqua è già in strada. Sale in fretta: prima la cantina, poi il piano terra.',
    consiglio: 'Guarda il livello dell\'acqua: dove si sta all\'asciutto?',
    partenze: ['0L', '1R', '1L', '0R'], ada: ['1R'],
    cose: [
      ok('gas', '2L', '🔥', 'Chiudi il gas', 'all-gas', { adulti: true, rubinetto: true }),
      ok('luce', '1R', '⚡', 'Stacca la luce', 'all-luce', { adulti: true, rubinetto: true, asciutto: true }),
      ok('radio', '2R', '📻', 'Ascolta la radio', 'all-informati'),
      no('auto', '1L', '🚗', 'Sposta l\'auto', 'all-auto', 'pericolo'),
      no('scatole', '0L', '📦', 'Salva le scatole', 'all-cantina', 'pericolo'),
      no('ascensore', '1S', '🛗', 'Prendi l\'ascensore', 'all-ascensore', 'pericolo'),
      no('telefono', '3S', '📱', 'Chiama gli amici', 'all-telefono'),
    ],
    idee: [
      mala('auto', '1L', '🚗', 'Sposto l\'auto!', 'all-auto', 'pericolo', { chi: GRANDI }),
      mala('bottiglie', '0L', '🍾', 'Salvo le bottiglie!', 'all-cantina', 'pericolo', { senza: 'cantina' }),
      mala('ascensore', '1S', '🛗', 'Vado in ascensore', 'all-ascensore', 'pericolo'),
      mala('ponte', 'strada', '📸', 'Guardo la piena!', 'all-ponte', 'pericolo'),
      mala('amici', '3S', '📱', 'Chiamo tutti!', 'all-telefono'),
      si('gas', '2L', '🔥', 'Chiudo il gas', 'all-gas', { cosa: 'gas', chi: ['marta', 'gino', 'ada'] }),
      si('radio', '2R', '📻', 'Sento la radio', 'all-informati', { cosa: 'radio' }),
    ],
  },
  terremoto: {
    nome: 'Terremoto', icona: '🏚️', durata: 380, scossa: 105, minimo: 110, uscita: true,
    allerta: { colore: 'nessuna', da: 'Un terremoto non si può prevedere' },
    testo: 'È una sera qualunque. Poi il lampadario comincia a dondolare: hai pochi secondi per mettere tutti al riparo.',
    consiglio: 'Prima il riparo. Quando la scossa finisce, si esce: ma in che ordine?',
    partenze: ['3L', '2L', '3R', '2R'], ada: ['2R', '2L'],
    cose: [
      ok('letto', '3L', '🛏️', 'Sotto il letto', 'ter-riparo', { riparo: true, a: 105 }),
      ok('scrivania', '3R', '🪑', 'Sotto il tavolo robusto', 'ter-riparo', { riparo: true, a: 105 }),
      ok('tavolo', '2L', '🍽️', 'Sotto il tavolo', 'ter-riparo', { riparo: true, a: 105 }),
      ok('trave', '2R', '🪵', 'Sotto la trave', 'ter-riparo', { riparo: true, a: 105 }),
      ok('porta', '1R', '🚪', 'Porta nel muro portante', 'ter-riparo', { riparo: true, a: 105 }),
      ok('rubinetti', '2L', '🔥', 'Chiudi gas e acqua', 'ter-rubinetti', { adulti: true, rubinetto: true, da: 105 }),
      ok('luce', '1R', '⚡', 'Stacca la luce', 'ter-luce', { adulti: true, rubinetto: true, da: 105 }),
      no('ascensore', '1S', '🛗', 'Prendi l\'ascensore', 'ter-ascensore', 'pericolo'),
      no('telefono', '3S', '📱', 'Chiama i parenti', 'ter-telefono'),
      no('auto', '1L', '🚗', 'Prendi l\'auto', 'ter-auto'),
    ],
    idee: [
      mala('fuori', 'strada', '🏃', 'Corro fuori!', 'ter-fuori', 'pericolo', { prima: true, a: 60 }),
      mala('ascensore', '1S', '🛗', 'Scendo in ascensore', 'ter-ascensore', 'pericolo', { da: 108 }),
      mala('parenti', '3S', '📱', 'Chiamo i parenti!', 'ter-telefono', 'sbaglio', { da: 108 }),
      mala('auto', '1L', '🚗', 'Partiamo in auto!', 'ter-auto', 'sbaglio', { da: 108, chi: GRANDI }),
      si('gas', '2L', '🔥', 'Chiudo gas e acqua', 'ter-rubinetti', { da: 108, cosa: 'rubinetti', chi: ['marta', 'gino', 'ada'] }),
      si('attesa', 'attesa', '📍', 'All\'area di attesa', 'ter-attesa', { da: 150 }),
    ],
  },
  frana: {
    nome: 'Frana', icona: '⛰️', durata: 270, minimo: 60, uscita: true,
    allerta: { colore: 'arancione', da: 'Per rischio idrogeologico' },
    testo: 'Piove da giorni, sul pendio si è aperta una crepa e la terra si muove verso la casa. Il Comune chiede di uscire subito. L\'area di attesa è di lato, più in alto, fuori dal percorso della frana.',
    consiglio: 'Conta solo la velocità. E occhio a chi ha idee strane anche quando è già fuori.',
    partenze: ['3R', '2L', '1L', '3L'], ada: ['2R', '1R'],
    cose: [],
    idee: [
      mala('crepa', 'bosco', '👀', 'Vado a vedere!', 'fra-ciglio', 'pericolo'),
      mala('muri', null, '🧱', 'I muri tengono', 'fra-muri', 'sbaglio', { qui: true }),
      mala('palo', 'strada', '🌳', 'Aspetto lì sotto', 'fra-pali', 'sbaglio'),
      mala('rientro', '1R', '🔥', 'Rientro per il gas!', 'fra-gas', 'pericolo', { daAttesa: true }),
      si('via', 'attesa', '📍', 'Via, di lato!', 'fra-via'),
      si('via2', 'attesa', '📍', 'All\'area di attesa', 'fra-via'),
    ],
  },
  incendio: {
    nome: 'Incendio boschivo', icona: '🔥', durata: 300, minimo: 60, uscita: true,
    allerta: { colore: 'alta', da: 'Lo dice il bollettino sugli incendi boschivi' },
    testo: 'C\'è fumo nel bosco e il vento spinge le fiamme verso la casa. La strada è libera e il Comune indica l\'area di attesa: di lato, oltre il fiume, al riparo dal vento.',
    consiglio: 'Qualcuno ha già avvisato? E poi: via di fuga.',
    partenze: ['3L', '2R', '1L', '3R'], ada: ['2R', '1R'],
    cose: [
      ok('chiama', '3S', '📞', 'Chiama il 115 o il 112', 'inc-chiama'),
    ],
    idee: [
      mala('altri', null, '🤷', 'Avranno già chiamato', 'inc-altri', 'sbaglio', { qui: true, finche: 'chiama', prima: true }),
      mala('vedere', 'bosco', '👀', 'Vado a vedere!', 'inc-vento', 'pericolo'),
      mala('video', 'strada', '🤳', 'Faccio un video', 'inc-strada', 'sbaglio'),
      mala('video2', 'strada', '🤳', 'Lo guardo da qui', 'inc-strada', 'sbaglio'),
      si('chiama', '3S', '📞', 'Chiamo il 115', 'inc-chiama', { cosa: 'chiama' }),
      si('via', 'attesa', '📍', 'Via per la strada', 'inc-fuga'),
    ],
  },
  caldo: {
    nome: 'Ondata di calore', icona: '🥵', durata: 340, minimo: 200, uscita: false,
    allerta: { colore: 'caldo', da: 'Lo dice il bollettino sulle ondate di calore' },
    testo: 'Sono le due del pomeriggio e l\'aria è ferma. Il sole entra dalle finestre e ognuno si scalda: guarda il termometro accanto alle persone.',
    consiglio: 'Chi è rosso in viso deve bere. E il sole va lasciato fuori.',
    partenze: ['3L', '2R', 'strada', '3R'], ada: ['2R', '3L'],
    cose: [
      ok('persiane3', '3L', '🪟', 'Persiane della camera', 'cal-persiane'),
      ok('persiane2', '2R', '🪟', 'Persiane del soggiorno', 'cal-persiane'),
      ok('clima', '3R', '❄️', 'Climatizzatore a 26 gradi', 'cal-clima'),
      ok('acqua', '2L', '🥛', 'Bevi acqua', 'cal-bere', { ripeti: true, serve: false }),
      ok('vicina', '3S', '📱', 'Chiama la vicina sola', 'cal-soli'),
      no('auto', '1L', '🚗', 'Gita in auto', 'cal-auto'),
    ],
    idee: [
      mala('corsa', 'strada', '🏃', 'Vado a correre!', 'cal-sport', 'pericolo', { chi: ['marta', 'gino', 'leo'] }),
      mala('cane', 'strada', '🐕', 'Porto fuori il cane', 'cal-cane', 'sbaglio'),
      mala('lago', '1L', '🚗', 'Al lago in auto!', 'cal-auto', 'sbaglio', { chi: GRANDI }),
      mala('birra', '2L', '🍺', 'Una birra gelata!', 'cal-alcol', 'sbaglio', { chi: GRANDI }),
      mala('clima18', '3R', '🥶', 'Clima a 18 gradi!', 'cal-clima18', 'sbaglio'),
      mala('ventola', '3L', '🌀', 'Ventilatore addosso', 'cal-ventola', 'sbaglio'),
      si('bere', '2L', '🥛', 'Bevo dell\'acqua', 'cal-bere', { cosa: 'acqua' }),
      si('persiane', '2R', '🪟', 'Chiudo le persiane', 'cal-persiane', { cosa: 'persiane2' }),
    ],
  },
  temporale: {
    nome: 'Temporale forte', icona: '⛈️', durata: 330, minimo: 0, uscita: false,
    allerta: { colore: 'arancione', da: 'È il livello massimo previsto per i temporali' },
    testo: 'Il cielo si fa nero e si sente già il tuono: il temporale è a pochi chilometri, o più vicino. Qualcuno è ancora fuori.',
    consiglio: 'Prima porta tutti dentro. Poi: finestre e spine.',
    partenze: ['bosco', 'strada', '2L', '1R'], ada: ['2R', '2L'],
    cose: [
      ok('finestra', '3L', '🪟', 'Chiudi la finestra', 'tem-finestra'),
      ok('tv', '2R', '📺', 'Stacca la TV', 'tem-spina'),
      ok('computer', '3R', '💻', 'Stacca il computer', 'tem-spina'),
      no('piatti', '2L', '🚿', 'Lava i piatti', 'tem-acqua'),
      no('fisso', '3S', '☎️', 'Telefono fisso', 'tem-fisso'),
      no('cantina', '0L', '🔦', 'Controlla la cantina', 'tem-cantina', 'pericolo'),
    ],
    idee: [
      mala('albero', 'bosco', '🌳', 'Sotto l\'albero!', 'tem-albero', 'pericolo'),
      mala('tettoia', 'strada', '⛱️', 'Guardo da fuori', 'tem-tettoia', 'pericolo'),
      mala('vasi', 'strada', '🪴', 'Prendo i vasi!', 'tem-dentro', 'pericolo', { senza: 'vasi' }),
      mala('piatti', '2L', '🚿', 'Lavo i piatti', 'tem-acqua', 'sbaglio'),
      mala('cantina', '0L', '🔦', 'Vedo se entra acqua', 'tem-cantina', 'pericolo', { senza: 'cantina' }),
      mala('fisso', '3S', '☎️', 'Chiamo dal fisso', 'tem-fisso', 'sbaglio'),
      si('tv', '2R', '📺', 'Stacco la TV', 'tem-spina', { cosa: 'tv' }),
      si('finestra', '3L', '🪟', 'Chiudo la finestra', 'tem-finestra', { cosa: 'finestra' }),
    ],
  },
  blackout: {
    nome: 'Black-out', icona: '🔌', durata: 330, minimo: 0, uscita: false,
    allerta: { colore: 'nessuna', da: 'È saltata la corrente in tutto il quartiere' },
    testo: 'Buio in tutta la strada. In camera c\'è un apparecchio medico che ha bisogno di corrente. Ogni tanto la luce torna per un attimo, poi sparisce.',
    consiglio: 'Al buio si vede poco: la torcia aiuta. Il telefono serve a una cosa sola.',
    partenze: ['2R', '3R', '1R', '2L'], ada: ['3L'],
    cose: [
      ok('torcia', '2S', '🔦', 'Prendi la torcia', 'blk-torcia'),
      ok('medico', '3S', '📞', 'Chiama il 118 per l\'apparecchio medico', 'blk-medico'),
      ok('computer', '3R', '💻', 'Spegni il computer', 'blk-spegni'),
      ok('lavatrice', '0R', '🧺', 'Spegni la lavatrice', 'blk-spegni'),
      ok('radio', '2R', '📻', 'Ascolta la radio a pile', 'blk-radio'),
      no('generatore', '1L', '⚙️', 'Accendi il generatore', 'blk-generatore', 'pericolo'),
      no('ascensore', '1S', '🛗', 'Prendi l\'ascensore', 'blk-ascensore', 'pericolo'),
    ],
    idee: [
      mala('ascensore', '1S', '🛗', 'È tornata: ascensore!', 'blk-ascensore', 'pericolo'),
      mala('generatore', '1L', '⚙️', 'Generatore in garage', 'blk-generatore', 'pericolo', { chi: GRANDI }),
      mala('quando', '3S', '📱', 'Chiedo quando torna', 'blk-telefono', 'sbaglio'),
      mala('frigo', '2L', '🧊', 'Riapro il frigo', 'blk-frigo', 'sbaglio'),
      mala('tutto', '2L', '💡', 'Riaccendo tutto!', 'blk-insieme', 'sbaglio', { ultima: true }),
      si('spegni', '3R', '💻', 'Spengo il computer', 'blk-spegni', { cosa: 'computer' }),
      si('radio', '2R', '📻', 'Sento la radio', 'blk-radio', { cosa: 'radio' }),
    ],
  },
};
