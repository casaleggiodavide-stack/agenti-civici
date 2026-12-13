// Le domande di «Il mio mutuo». Compaiono solo quelle che servono per quello che vuoi fare.
// I dati personali (sezione «tuoi») restano nel browser e servono solo a riempire la lettera.

import { OBIETTIVI, EVENTI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Cosa ti serve' },
  { id: 'mutuo', titolo: 'Il mutuo oggi', aiuto: 'Li trovi nel piano di ammortamento o nell\'ultimo avviso di scadenza della rata.' },
  { id: 'offerta', titolo: 'Il nuovo tasso', aiuto: 'Scrivi quello che ti hanno offerto per iscritto, nel prospetto europeo (PIES): lo strumento non inventa offerte.' },
  { id: 'contratto', titolo: 'Il contratto', aiuto: 'Data della firma, importo e TAEG sono nel contratto o nel documento di sintesi.' },
  { id: 'fatti', titolo: 'I fatti', aiuto: 'Le date le trovi nelle ricevute, nelle PEC o nelle lettere della banca.' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const ob = (...o) => (r) => o.includes(r.obiettivo);
const conti = (r) => Boolean(r.obiettivo) && r.obiettivo !== 'reclamo';
const lettera = (r) => Boolean(r.obiettivo) && r.obiettivo !== 'conti';

export const DOMANDE = [
  { id: 'obiettivo', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa vuoi fare?', opzioni: OBIETTIVI },

  // il mutuo oggi
  { id: 'capitale_residuo', sezione: 'mutuo', tipo: 'euro', segnaposto: 'es. 118.500,00', etichetta: 'Quanto ti resta da pagare (capitale residuo)?', aiuto: 'Il debito residuo dopo l\'ultima rata pagata, senza interessi.', visibile: conti },
  { id: 'anni_residui', sezione: 'mutuo', tipo: 'numero', passo: '0.5', segnaposto: 'es. 17,5', etichetta: 'Quanti anni mancano alla fine?', visibile: conti },
  { id: 'periodicita', sezione: 'mutuo', tipo: 'scelta', etichetta: 'Ogni quanto paghi la rata?', opzioni: [['mensile', 'Ogni mese'], ['trimestrale', 'Ogni tre mesi'], ['semestrale', 'Ogni sei mesi']], visibile: conti },
  { id: 'tipo_tasso', sezione: 'mutuo', tipo: 'scelta', etichetta: 'Il tasso è fisso o variabile?', opzioni: [['fisso', 'Fisso'], ['variabile', 'Variabile (indice più spread)']], visibile: (r) => conti(r) },
  { id: 'tasso_fisso', sezione: 'mutuo', tipo: 'numero', passo: '0.001', segnaposto: 'es. 3,10', etichetta: 'Tasso annuo nominale (TAN), in %', visibile: (r) => conti(r) && r.tipo_tasso === 'fisso' },
  { id: 'indice', sezione: 'mutuo', tipo: 'elenco', etichetta: 'A quale indice è legato?', opzioni: [['euribor_1m', 'Euribor 1 mese'], ['euribor_3m', 'Euribor 3 mesi'], ['euribor_6m', 'Euribor 6 mesi'], ['bce', 'Tasso BCE'], ['altro', 'Un altro indice']], visibile: (r) => conti(r) && r.tipo_tasso === 'variabile' },
  { id: 'valore_indice', sezione: 'mutuo', tipo: 'numero', passo: '0.001', segnaposto: 'es. 2,05', etichetta: 'Quanto vale oggi l\'indice, in %?', aiuto: 'Il valore usato per l\'ultima rata: è scritto nell\'avviso di scadenza.', visibile: (r) => conti(r) && r.tipo_tasso === 'variabile' },
  { id: 'spread', sezione: 'mutuo', tipo: 'numero', passo: '0.001', segnaposto: 'es. 1,20', etichetta: 'Lo spread del contratto, in %', visibile: (r) => conti(r) && r.tipo_tasso === 'variabile' },
  { id: 'rata_attuale', sezione: 'mutuo', tipo: 'euro', segnaposto: 'es. 735,40', etichetta: 'Quanto paghi di rata? (facoltativo, per controllo)', visibile: conti },

  // l'offerta
  { id: 'tasso_offerto', sezione: 'offerta', tipo: 'numero', passo: '0.001', segnaposto: 'es. 2,90', etichetta: 'Il nuovo tasso annuo (TAN) offerto, in %', visibile: ob('surroga', 'rinegoziazione', 'conti') },
  { id: 'tipo_offerto', sezione: 'offerta', tipo: 'scelta', etichetta: 'Il nuovo tasso è fisso o variabile?', opzioni: [['fisso', 'Fisso'], ['variabile', 'Variabile']], visibile: ob('surroga', 'rinegoziazione') },
  { id: 'anni_offerti', sezione: 'offerta', tipo: 'numero', passo: '0.5', segnaposto: 'es. 20', etichetta: 'Per quanti anni? (vuoto: gli stessi di oggi)', visibile: ob('surroga', 'rinegoziazione', 'conti') },
  { id: 'taeg_offerto', sezione: 'offerta', tipo: 'numero', passo: '0.001', segnaposto: 'es. 3,05', etichetta: 'Il TAEG dell\'offerta, in % (facoltativo)', aiuto: 'Serve a confrontarlo con la soglia dell\'usura di oggi.', visibile: ob('surroga', 'rinegoziazione') },
  { id: 'costi_offerta', sezione: 'offerta', tipo: 'euro', segnaposto: 'es. 0,00', etichetta: 'Costi che pagheresti tu (facoltativo)', aiuto: 'Per esempio una polizza nuova. Istruttoria, perizia e notaio della surroga non sono a tuo carico.', visibile: ob('surroga', 'rinegoziazione') },

  // il contratto
  { id: 'intestatario', sezione: 'contratto', tipo: 'scelta', etichetta: 'A chi è intestato il mutuo?', opzioni: [['persona', 'A me o alla mia famiglia (persone fisiche)'], ['microimpresa', 'A una microimpresa (meno di 10 persone e 2 milioni di euro)'], ['impresa', 'A un\'altra impresa o società']], visibile: ob('surroga', 'estinzione') },
  { id: 'scopo', sezione: 'contratto', tipo: 'scelta', etichetta: 'A cosa è servito il mutuo?', opzioni: [['prima_casa', 'Comprare la casa dove abito'], ['acquisto_casa', 'Comprare un\'altra casa'], ['ristrutturazione', 'Ristrutturare una casa'], ['locali', 'Comprare o ristrutturare i locali della mia attività'], ['misto', 'Comprare casa e anche altro (ristrutturazione, liquidità)'], ['altro', 'Liquidità, costruzione o altro']], visibile: ob('estinzione', 'sospensione') },
  { id: 'data_stipula', sezione: 'contratto', tipo: 'data', etichetta: 'Quando hai firmato il mutuo?', visibile: ob('usura', 'sospensione', 'estinzione') },
  { id: 'importo_originario', sezione: 'contratto', tipo: 'euro', segnaposto: 'es. 180.000,00', etichetta: 'Di quanto era il mutuo alla firma?', visibile: ob('sospensione') },
  { id: 'taeg_contratto', sezione: 'contratto', tipo: 'numero', passo: '0.001', segnaposto: 'es. 4,35', etichetta: 'Il TAEG (o ISC) scritto nel contratto, in %', visibile: ob('usura') },
  { id: 'tipo_tasso_firma', sezione: 'contratto', tipo: 'scelta', etichetta: 'Alla firma il tasso era fisso o variabile?', aiuto: 'Decide quale soglia usare: dal luglio 2004 ce n\'è una per i fissi e una per i variabili.', opzioni: [['fisso', 'Fisso'], ['variabile', 'Variabile']], visibile: ob('usura') },

  // surroga
  { id: 'data_richiesta_surroga', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai chiesto alla nuova banca di avviare la surroga?', aiuto: 'Il giorno in cui le hai chiesto di farsi dare dalla vecchia banca il debito residuo.', visibile: (r) => r.obiettivo === 'surroga' || (r.obiettivo === 'reclamo' && r.motivo_reclamo === 'ritardo_surroga') },
  { id: 'surroga_fatta', sezione: 'fatti', tipo: 'si_no', etichetta: 'La surroga è già stata firmata?', visibile: (r) => Boolean(r.data_richiesta_surroga) && ob('surroga', 'reclamo')(r) },
  { id: 'data_surroga', sezione: 'fatti', tipo: 'data', etichetta: 'In che giorno è stata firmata?', visibile: (r) => r.surroga_fatta === true && ob('surroga', 'reclamo', 'usura')(r) },
  { id: 'colpa', sezione: 'fatti', tipo: 'scelta', etichetta: 'Da chi dipende il ritardo, secondo la nuova banca?', opzioni: [['vecchia', 'Dalla vecchia banca (non manda il conteggio, non risponde)'], ['nuova', 'Dalla nuova banca'], ['non_so', 'Non lo so']], visibile: (r) => Boolean(r.data_richiesta_surroga) && ob('surroga', 'reclamo')(r) },
  { id: 'costi_surroga', sezione: 'fatti', tipo: 'si_no', etichetta: 'Ti chiedono penali o spese per la surroga?', visibile: ob('surroga') },

  // estinzione
  { id: 'importo_versamento', sezione: 'fatti', tipo: 'euro', segnaposto: 'es. 20.000,00', etichetta: 'Quanto vuoi versare? (vuoto: tutto)', visibile: ob('estinzione') },
  { id: 'modo_versamento', sezione: 'fatti', tipo: 'scelta', etichetta: 'Dopo un versamento parziale preferisci', opzioni: [['durata', 'Tenere la rata e finire prima'], ['rata', 'Tenere la durata e pagare una rata più bassa']], visibile: (r) => r.obiettivo === 'estinzione' && Boolean(r.importo_versamento) },
  { id: 'penale_chiesta', sezione: 'fatti', tipo: 'si_no', etichetta: 'La banca ti chiede una penale o un compenso?', visibile: ob('estinzione') },
  { id: 'polizza', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai una polizza legata al mutuo pagata tutta all\'inizio (premio unico)?', visibile: ob('estinzione', 'surroga') },
  { id: 'premio_polizza', sezione: 'fatti', tipo: 'euro', segnaposto: 'es. 2.400,00', etichetta: 'Quanto l\'hai pagata?', visibile: (r) => r.obiettivo === 'estinzione' && r.polizza === true },
  { id: 'anni_polizza', sezione: 'fatti', tipo: 'numero', passo: '0.5', segnaposto: 'es. 20', etichetta: 'Per quanti anni copre?', visibile: (r) => r.obiettivo === 'estinzione' && r.polizza === true },
  { id: 'data_estinzione', sezione: 'fatti', tipo: 'data', etichetta: 'In che giorno vuoi estinguere? (facoltativo)', visibile: ob('estinzione') },

  // sospensione
  { id: 'evento', sezione: 'fatti', tipo: 'scelta', etichetta: 'Cosa ti è successo?', opzioni: EVENTI, visibile: ob('sospensione') },
  { id: 'giorni_evento', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 120', etichetta: 'Per quanti giorni lavorativi consecutivi?', aiuto: 'La durata della sospensione o della riduzione dell\'orario, come la scrive il datore di lavoro.', visibile: (r) => r.obiettivo === 'sospensione' && ['sospensione_lavoro', 'riduzione_orario'].includes(r.evento) },
  { id: 'data_evento', sezione: 'fatti', tipo: 'data', etichetta: 'Quando è successo?', aiuto: 'La domanda va fatta entro tre anni.', visibile: ob('sospensione') },
  { id: 'isee', sezione: 'fatti', tipo: 'euro', segnaposto: 'es. 22.000,00', etichetta: 'Il tuo ISEE', visibile: ob('sospensione') },
  { id: 'ammortamento_anno', sezione: 'fatti', tipo: 'si_no', etichetta: 'Paghi le rate da almeno un anno?', visibile: (r) => r.obiettivo === 'sospensione' && !r.data_stipula },
  { id: 'ritardo_90', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai rate non pagate da più di 90 giorni?', visibile: ob('sospensione') },
  { id: 'mesi_gia_sospesi', sezione: 'fatti', tipo: 'numero', segnaposto: 'es. 6', etichetta: 'Hai già sospeso le rate? Per quanti mesi in tutto?', aiuto: 'Contano anche le sospensioni concesse dalla banca. Lascia vuoto se mai.', visibile: ob('sospensione') },
  { id: 'agevolazioni', sezione: 'fatti', tipo: 'si_no', etichetta: 'Il mutuo ha agevolazioni pubbliche (per esempio un contributo sugli interessi)?', visibile: ob('sospensione') },
  { id: 'assicurazione_eventi', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai un\'assicurazione che ti paga le rate per questo evento?', visibile: ob('sospensione') },
  { id: 'procedura_esecutiva', sezione: 'fatti', tipo: 'si_no', etichetta: 'C\'è un pignoramento sulla casa o la banca ti ha chiesto di restituire tutto?', visibile: ob('sospensione') },

  // usura
  { id: 'data_richiesta_documenti', sezione: 'fatti', tipo: 'data', etichetta: 'Hai già chiesto i documenti alla banca? Quando?', visibile: ob('usura') },

  // reclamo
  { id: 'motivo_reclamo', sezione: 'fatti', tipo: 'scelta', etichetta: 'Per cosa reclami?', opzioni: [['ritardo_surroga', 'La surroga è in ritardo'], ['costi_surroga', 'Mi hanno fatto pagare penali o spese per la surroga'], ['penale_estinzione', 'Mi chiedono una penale per estinguere'], ['polizza', 'Non mi rimborsano la polizza dopo l\'estinzione o la surroga'], ['conteggio', 'Non mi danno il conteggio estintivo'], ['documenti', 'Non mi danno copia di contratto e piano'], ['altro', 'Altro']], visibile: ob('reclamo') },
  { id: 'descrizione', sezione: 'fatti', tipo: 'area', etichetta: 'Racconta i fatti in breve (facoltativo)', segnaposto: 'Date, importi, cosa ti hanno risposto', visibile: ob('reclamo') },
  { id: 'data_reclamo', sezione: 'fatti', tipo: 'data', etichetta: 'Hai già mandato il reclamo? Quando è arrivato?', visibile: ob('reclamo') },
  { id: 'risposta', sezione: 'fatti', tipo: 'scelta', etichetta: 'La banca ha risposto?', opzioni: [['no', 'Non ancora'], ['insoddisfacente', 'Sì, ma la risposta non mi soddisfa'], ['soddisfacente', 'Sì, mi ha dato ragione']], visibile: (r) => r.obiettivo === 'reclamo' && Boolean(r.data_reclamo) },

  // i tuoi dati
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: lettera },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo', segnaposto: 'es. via Roma 10, 70121 Bari', visibile: lettera },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: lettera },
  { id: 'banca', sezione: 'tuoi', tipo: 'testo', etichetta: 'La banca del mutuo', visibile: lettera },
  { id: 'pec_banca', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o indirizzo della banca', aiuto: 'Per i reclami: l\'ufficio reclami, sul sito della banca alla voce «Reclami».', visibile: lettera },
  { id: 'banca_nuova', sezione: 'tuoi', tipo: 'testo', etichetta: 'La nuova banca', visibile: ob('surroga') },
  { id: 'numero_mutuo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero del mutuo (facoltativo)', visibile: lettera },
  { id: 'indirizzo_casa', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo della casa ipotecata (facoltativo)', visibile: ob('surroga', 'sospensione') },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: lettera },
];
