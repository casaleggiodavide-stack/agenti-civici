// Le domande di «Quanto pago di TARI». Il Comune si sceglie con una ricerca a parte (web/app.js),
// che salva nelle risposte istat, comune, sigla e regione; qui ci sono le altre.
// Servono all'interfaccia, allo sportello della home e all'assistente AI per sapere quali dati chiedere.

export const SEZIONI = [
  { id: 'comune', titolo: 'Il tuo Comune', sempre: true, aiuto: 'Quello dove si trova la casa per cui paghi la TARI.' },
  { id: 'caso', titolo: 'Cosa ti serve' },
  { id: 'casa', titolo: 'La casa' },
  { id: 'tariffa', titolo: 'La tariffa del tuo Comune', aiuto: 'Le cifre sono nella delibera delle tariffe TARI dell\'anno: la trovi sul sito del Comune o del gestore (sezione TARI o «Amministrazione trasparente»). Senza queste cifre non facciamo stime.' },
  { id: 'riduzioni', titolo: 'Riduzioni e bonus' },
  { id: 'problema', titolo: 'Il problema' },
  { id: 'tuoi', titolo: 'I tuoi dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire la lettera.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
const conProblema = (r) => !!r.caso && r.caso !== 'capire';
const RIDUZIONI = ['rid_unico', 'rid_compostaggio', 'rid_disposizione'];
const quanteRiduzioni = (r) => RIDUZIONI.filter((k) => Number(r[k]) > 0).length;

export const CASI = [
  ['capire', 'Capire quanto pago e quanto costa il servizio'],
  ['errore', 'C\'è un errore nell\'avviso (metri quadri, occupanti, riduzioni)'],
  ['accertamento', 'Mi è arrivato un avviso di accertamento'],
  ['rimborso', 'Ho pagato troppo o due volte'],
  ['cessazione', 'Ho venduto o lasciato la casa'],
];

export const ERRORI = [
  ['mq', 'I metri quadri sono più di quelli veri'],
  ['occupanti', 'Il numero di occupanti è sbagliato'],
  ['riduzione', 'Non mi hanno applicato una riduzione'],
  ['bonus', 'Non mi hanno applicato il bonus sociale'],
  ['non_servita', 'La raccolta non passa nella mia zona'],
  ['venduto', 'In quel periodo la casa non era più mia'],
  ['gia_pagato', 'Avevo già pagato'],
  ['altro', 'Altro'],
];

export const DOMANDE = [
  { id: 'caso', sezione: 'caso', tipo: 'scelta', etichetta: 'Cosa vuoi fare?', opzioni: CASI },

  { id: 'mq', sezione: 'casa', tipo: 'numero', segnaposto: 'es. 85', etichetta: 'Metri quadri calpestabili della casa',
    aiuto: 'La superficie dei pavimenti delle stanze, senza i muri. Balconi e terrazzi scoperti di solito non si contano. Cantine e box sono spesso un\'utenza a parte, con la sola quota fissa.' },
  { id: 'componenti', sezione: 'casa', tipo: 'numero', segnaposto: 'es. 3', etichetta: 'Quante persone ci vivono',
    aiuto: 'Per chi ha la residenza conta di solito il nucleo dell\'anagrafe. Per le seconde case il regolamento del Comune fissa un numero di occupanti convenzionale.' },
  { id: 'uso', sezione: 'casa', tipo: 'scelta', etichetta: 'Come la usi?', opzioni: [
    ['residenza', 'Ci abito con la residenza'],
    ['disposizione', 'Seconda casa o tenuta a disposizione'],
    ['vuota', 'È vuota: senza mobili e senza luce, acqua e gas'],
  ] },

  { id: 'quota_fissa', sezione: 'tariffa', tipo: 'numero', passo: '0.0001', segnaposto: 'es. 1,152', etichetta: 'Quota fissa, in euro al metro quadro',
    aiuto: 'Nella tabella delle «utenze domestiche» della delibera, alla riga del tuo numero di componenti (colonna «quota fissa», «TF» o «€/mq»).' },
  { id: 'quota_variabile', sezione: 'tariffa', tipo: 'euro', segnaposto: 'es. 98,40', etichetta: 'Quota variabile, in euro all\'anno',
    aiuto: 'Nella stessa riga (colonna «quota variabile», «TV» o «€/utenza»). Se il Comune misura i rifiuti (tariffa puntuale) la quota variabile dipende anche dagli svuotamenti.' },
  { id: 'tefa', sezione: 'tariffa', tipo: 'numero', passo: '0.1', segnaposto: 'es. 5', etichetta: 'Tributo provinciale (TEFA), in percento',
    aiuto: 'Lo trovi nell\'avviso di pagamento. Se lo lasci vuoto usiamo il 5%, la misura fissata dalla legge dal 2020 salvo una delibera diversa della Provincia.' },

  { id: 'rid_unico', sezione: 'riduzioni', tipo: 'numero', segnaposto: 'es. 30', etichetta: 'Riduzione per chi vive da solo, in percento',
    aiuto: 'Solo se il regolamento TARI del tuo Comune la prevede: scrivi la percentuale.', visibile: (r) => Number(r.componenti) === 1 && r.uso !== 'disposizione' },
  { id: 'compostaggio', sezione: 'riduzioni', tipo: 'si_no', etichetta: 'Fai il compostaggio domestico (compostiera o cumulo in giardino)?' },
  { id: 'rid_compostaggio', sezione: 'riduzioni', tipo: 'numero', segnaposto: 'es. 20', etichetta: 'Riduzione per il compostaggio, in percento',
    aiuto: 'La riduzione è prevista dalla legge; la percentuale e come chiederla le fissa il regolamento del Comune.', visibile: (r) => r.compostaggio === true },
  { id: 'rid_disposizione', sezione: 'riduzioni', tipo: 'numero', segnaposto: 'es. 30', etichetta: 'Riduzione per la casa tenuta a disposizione, in percento',
    aiuto: 'Solo se il regolamento la prevede (uso stagionale o limitato).', visibile: (r) => r.uso === 'disposizione' },
  { id: 'rid_base', sezione: 'riduzioni', tipo: 'scelta', etichetta: 'Su quale parte si applicano le riduzioni, secondo il regolamento?',
    opzioni: [['tutta', 'Su tutta la tariffa'], ['variabile', 'Solo sulla quota variabile']], visibile: (r) => quanteRiduzioni(r) > 0 },
  { id: 'cumulabili', sezione: 'riduzioni', tipo: 'si_no', etichetta: 'Il regolamento permette di sommare le riduzioni?',
    aiuto: 'Se non lo permette, si applica solo la più alta.', visibile: (r) => quanteRiduzioni(r) > 1 },
  { id: 'zona_non_servita', sezione: 'riduzioni', tipo: 'si_no', etichetta: 'La casa è in una zona dove la raccolta non passa?',
    aiuto: 'Di solito il regolamento la definisce con la distanza dal punto di raccolta più vicino.' },
  { id: 'perc_zona', sezione: 'riduzioni', tipo: 'numero', segnaposto: 'es. 40', etichetta: 'Quanto si paga in quella zona, in percento della tariffa',
    aiuto: 'Lo dice il regolamento; per legge non più del 40%.', visibile: (r) => r.zona_non_servita === true },
  { id: 'isee', sezione: 'riduzioni', tipo: 'euro', segnaposto: 'es. 9.200', etichetta: 'ISEE del tuo nucleo, se l\'hai fatto',
    aiuto: 'Serve per il bonus sociale rifiuti, che è automatico con la DSU.' },
  { id: 'figli4', sezione: 'riduzioni', tipo: 'si_no', etichetta: 'Nel nucleo ci sono almeno quattro figli a carico?', visibile: (r) => Number(r.isee) > 9530 && Number(r.isee) <= 20000 },
  { id: 'anno_dsu', sezione: 'riduzioni', tipo: 'numero', segnaposto: 'es. 2026', etichetta: 'In che anno hai presentato la DSU?',
    aiuto: 'La soglia cambia: 9.530 euro per le DSU del 2025, 9.796 euro per quelle dal 2026.', visibile: (r) => r.isee !== undefined && r.isee !== null },

  { id: 'tipo_errore', sezione: 'problema', tipo: 'elenco', etichetta: 'Cosa non torna?', opzioni: ERRORI, visibile: caso('errore', 'accertamento') },
  { id: 'mq_avviso', sezione: 'problema', tipo: 'numero', segnaposto: 'es. 110', etichetta: 'Metri quadri scritti nell\'avviso', visibile: (r) => r.tipo_errore === 'mq' },
  { id: 'occupanti_avviso', sezione: 'problema', tipo: 'numero', segnaposto: 'es. 4', etichetta: 'Occupanti scritti nell\'avviso', visibile: (r) => r.tipo_errore === 'occupanti' },
  { id: 'anno_tari', sezione: 'problema', tipo: 'numero', segnaposto: 'es. 2025', etichetta: 'Di quale anno è la TARI?', visibile: conProblema },
  { id: 'importo', sezione: 'problema', tipo: 'euro', segnaposto: 'es. 240', etichetta: 'Importo che ti chiedono', visibile: caso('errore', 'accertamento') },
  { id: 'data_notifica', sezione: 'problema', tipo: 'data', etichetta: 'In che giorno ti è stato notificato l\'avviso di accertamento?',
    aiuto: 'Il giorno in cui hai ritirato la raccomandata o ricevuto la PEC. Da lì partono i 60 giorni.', visibile: caso('accertamento') },
  { id: 'omessa', sezione: 'problema', tipo: 'scelta', etichetta: 'Che cosa ti contesta l\'avviso?', visibile: caso('accertamento'), opzioni: [
    ['versamento', 'Un pagamento mancante o parziale'],
    ['infedele', 'Una dichiarazione sbagliata (metri, occupanti)'],
    ['omessa', 'Una dichiarazione mai presentata'],
  ] },
  { id: 'data_pagamento', sezione: 'problema', tipo: 'data', etichetta: 'In che giorno hai pagato?', aiuto: 'Dalla data del pagamento partono i cinque anni per chiedere il rimborso.',
    visibile: (r) => r.caso === 'rimborso' || r.tipo_errore === 'gia_pagato' },
  { id: 'importo_rimborso', sezione: 'problema', tipo: 'euro', segnaposto: 'es. 180', etichetta: 'Quanto hai pagato in più', visibile: caso('rimborso') },
  { id: 'data_cessazione', sezione: 'problema', tipo: 'data', etichetta: 'In che giorno hai venduto, restituito le chiavi o lasciato la casa?',
    visibile: (r) => r.caso === 'cessazione' || r.tipo_errore === 'venduto' },
  { id: 'data_comunicazione', sezione: 'problema', tipo: 'data', etichetta: 'Se l\'hai già comunicato al Comune o al gestore, in che giorno?',
    aiuto: 'Lascia vuoto se non l\'hai ancora fatto.', visibile: (r) => r.caso === 'cessazione' || r.tipo_errore === 'venduto' },
  { id: 'motivo_cessazione', sezione: 'problema', tipo: 'scelta', etichetta: 'Perché non la occupi più?', visibile: caso('cessazione'), opzioni: [
    ['vendita', 'L\'ho venduta'],
    ['fine_affitto', 'Ero in affitto e l\'ho lasciata'],
    ['trasloco', 'Mi sono trasferito e la casa è vuota'],
    ['decesso', 'È morto l\'intestatario'],
  ] },
  { id: 'chi_riscuote', sezione: 'problema', tipo: 'scelta', etichetta: 'Chi ti manda l\'avviso?', visibile: conProblema, opzioni: [
    ['comune', 'Il Comune o la società che riscuote per lui (TARI)'],
    ['gestore', 'Il gestore dei rifiuti, con una fattura (tariffa corrispettiva)'],
  ] },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: conProblema },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo della casa', segnaposto: 'es. via Roma 12, interno 4', visibile: conProblema },
  { id: 'riferimento', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice utente o numero dell\'avviso', aiuto: 'È scritto in alto nell\'avviso di pagamento.', visibile: conProblema },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email per la risposta', visibile: conProblema },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo della firma', segnaposto: 'es. Bologna', visibile: conProblema },
];

/** Gli esempi della pagina (i Comuni sono veri, le cifre di fantasia ma plausibili). */
export const ESEMPI = {
  famiglia: { r: { caso: 'capire', mq: 90, componenti: 3, uso: 'residenza', quota_fissa: 1.152, quota_variabile: 98.4, tefa: 5 }, istat: '037006' },
  solo: { r: { caso: 'capire', mq: 55, componenti: 1, uso: 'residenza', quota_fissa: 1.31, quota_variabile: 52.1, rid_unico: 30, rid_base: 'tutta', isee: 8900, anno_dsu: 2026 }, istat: '072006' },
  metri: { r: { caso: 'errore', tipo_errore: 'mq', mq: 78, mq_avviso: 96, componenti: 2, uso: 'residenza', quota_fissa: 1.42, quota_variabile: 110, anno_tari: 2026, importo: 312, chi_riscuote: 'comune' }, istat: '058091' },
  accertamento: { r: { caso: 'accertamento', tipo_errore: 'venduto', omessa: 'omessa', anno_tari: 2021, importo: 486, data_notifica: '2026-11-20', data_cessazione: '2021-03-15', chi_riscuote: 'comune' }, istat: '063049' },
  rimborso: { r: { caso: 'rimborso', anno_tari: 2023, data_pagamento: '2023-12-16', importo_rimborso: 214, chi_riscuote: 'comune' }, istat: '001272' },
  venduta: { r: { caso: 'cessazione', motivo_cessazione: 'vendita', data_cessazione: '2026-11-03', anno_tari: 2026, chi_riscuote: 'comune' }, istat: '015146' },
};
