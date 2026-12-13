// Regole di «Il 730 senza perdere soldi»: le spese detraibili e deducibili che si dimenticano
// più spesso nella dichiarazione dei redditi, con percentuale, tetto, chi può detrarre, pagamento
// richiesto e documento da conservare; la stima di quanto recuperi con i limiti per i redditi oltre
// 75.000 euro (art. 16-ter TUIR), la riduzione oltre 120.000 euro per le detrazioni al 19%
// (art. 15, c. 3-bis) e il taglio di 440 euro oltre 200.000 euro (art. 16-ter, c. 5-bis);
// le scadenze del 730 e del modello Redditi.
// Regole scritte come codice, con la norma accanto; niente DOM: le stesse funzioni servono al
// server MCP. Norme lette il 13/12/2026 sui testi vigenti su Normattiva (elenco in dichiarazione/dati/fonti.json).
// Il sito dell'Agenzia delle Entrate e quello del Dipartimento delle Finanze bloccano i programmi
// automatici: la loro prassi non è stata letta e dove conta lo strumento lo dice.

import { data, iso, aggiungiGiorni, giorniTra, festivo, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = '2026-12-13';
/** Anni delle spese che lo strumento sa trattare: il 2026 (dichiarazione 2027) e il 2025 (per chi deve correggere). */
export const ANNI = [2026, 2025];
export const FRANCHIGIA = 129.11; // TUIR art. 15, c. 1, lett. c) e c-bis)

const NA = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:';
const VIG = '!vig=2026-12-13';
const TUIR = `${NA}stato:decreto.presidente.repubblica:1986-12-22;917`;
const TU117 = `${NA}stato:decreto.legislativo:2026-06-19;117:1`;
const TU141 = `${NA}stato:decreto.legislativo:2026-08-05;141:1`;

/** Le fonti: id → { titolo, url }. Ogni cifra del calcolo ne cita una. */
export const FONTI = {
  tuir15: { titolo: 'TUIR (DPR 917/1986), art. 15, comma 1: detrazione del 19% per spese sanitarie oltre 129,11 euro (lett. c), veterinarie fino a 550 euro (c-bis), funebri fino a 1.550 euro (d), università (e), scuola fino a 1.000 euro per alunno (e-bis), musica (e-quater), assicurazioni (f, f-bis), sport dei ragazzi fino a 210 euro (i-quinquies), affitto degli studenti fuori sede fino a 2.633 euro (i-sexies), addetti all\'assistenza fino a 2.100 euro (i-septies), erogazioni alle scuole (i-octies), abbonamenti al trasporto pubblico fino a 250 euro (i-decies), interessi del mutuo per l\'abitazione principale fino a 4.000 euro (b), agenzia immobiliare fino a 1.000 euro (b-bis)', url: `${TUIR}~art15${VIG}` },
  tuir15_familiari: { titolo: 'TUIR, art. 15, comma 2: le spese sanitarie, di istruzione, di assicurazione, di sport, di affitto degli studenti e di trasporto pubblico si detraggono anche se sostenute per i familiari a carico; gli addetti all\'assistenza anche per i familiari non a carico', url: `${TUIR}~art15${VIG}` },
  tuir15_120: { titolo: 'TUIR, art. 15, commi 3-bis, 3-ter e 3-quater: oltre 120.000 euro di reddito (senza l\'abitazione principale) le detrazioni dell\'art. 15 scendono in proporzione e si azzerano a 240.000 euro; restano intere interessi del mutuo e spese sanitarie', url: `${TUIR}~art15${VIG}` },
  tuir16ter: { titolo: 'TUIR, art. 16-ter, commi 1-6 (legge 207/2024, art. 1, comma 10): oltre 75.000 euro di reddito le spese detraibili dell\'anno, insieme, stanno entro 14.000 euro (fino a 100.000) o 8.000 euro, per un coefficiente legato ai figli a carico (0,50, 0,70, 0,85, 1); escluse le spese sanitarie e, se il contratto è fino al 2024, interessi del mutuo e assicurazioni', url: `${TUIR}~art16ter${VIG}` },
  tuir16ter_440: { titolo: 'TUIR, art. 16-ter, comma 5-bis (legge 199/2025, art. 1, comma 4): oltre 200.000 euro di reddito le detrazioni al 19% (tranne le spese sanitarie) diminuiscono di 440 euro', url: `${TUIR}~art16ter${VIG}` },
  tuir16: { titolo: 'TUIR, art. 16: detrazioni per chi è in affitto nella casa dove abita (300 o 150 euro; 495,80 o 247,90 con il canone concordato; 991,60 o 495,80 per chi si trasferisce per lavoro; giovani dai 20 ai 30 anni: 991,60 euro o il 20% del canone fino a 2.000 euro), in proporzione ai mesi, e il credito se l\'imposta non basta (comma 1-sexies)', url: `${TUIR}~art16${VIG}` },
  tuir10: { titolo: 'TUIR, art. 10, comma 1, lett. e-bis) e comma 2: si deducono dal reddito i contributi alla previdenza complementare e i contributi previdenziali per colf e badanti fino a 1.549,37 euro', url: `${TUIR}~art10${VIG}` },
  tuir11: { titolo: 'TUIR, art. 11, comma 1: aliquote IRPEF 23% fino a 28.000 euro, 33% fino a 50.000 euro (35% fino al 2025, legge 199/2025, art. 1, comma 3), 43% oltre', url: `${TUIR}~art11${VIG}` },
  tuir12: { titolo: 'TUIR, art. 12, comma 2 e comma 4-ter: è a carico chi ha un reddito fino a 2.840,51 euro (4.000 euro per i figli fino a 24 anni); contano coniuge, figli di ogni età e, se conviventi o se ricevono gli alimenti fuori da un provvedimento del giudice, gli altri familiari dell\'art. 433 del codice civile', url: `${TUIR}~art12${VIG}` },
  dlgs252: { titolo: 'D.lgs. 252/2005, art. 8, commi 4 e 5: contributi alla previdenza complementare deducibili fino a 5.164,57 euro, 5.300 euro dal periodo d\'imposta 2026 (legge 199/2025); i contributi non dedotti si comunicano al fondo entro il 31 dicembre dell\'anno dopo', url: `${NA}stato:decreto.legislativo:2005-12-05;252~art8${VIG}` },
  asili: { titolo: 'Legge 266/2005, art. 1, comma 335, resa permanente dalla legge 203/2008, art. 2, comma 6: 19% delle rette dell\'asilo nido pagate dai genitori, fino a 632 euro per figlio (raccolta nel d.lgs. 117/2026, art. 14, comma 1, lett. aa)', url: `${NA}stato:legge:2005-12-23;266~art1-com335${VIG}` },
  tracciabile: { titolo: 'Legge 160/2019, art. 1, commi 679 e 680: le detrazioni al 19% spettano solo se paghi con bonifico, carta, bancomat o altri mezzi tracciabili; fanno eccezione medicinali, dispositivi medici e prestazioni di strutture pubbliche o accreditate al Servizio sanitario nazionale', url: `${NA}stato:legge:2019-12-27;160~art1-com679${VIG}` },
  ets: { titolo: 'D.lgs. 117/2017 (Codice del Terzo settore), art. 83, commi 1 e 2: erogazioni agli enti del Terzo settore detraibili al 30% (35% alle organizzazioni di volontariato) fino a 30.000 euro l\'anno, pagate in modo tracciabile, oppure deducibili fino al 10% del reddito', url: `${NA}stato:decreto.legislativo:2017-07-03;117~art83${VIG}` },
  scuola_1000: { titolo: 'Legge 207/2024 (bilancio 2025), art. 1, comma 13: il tetto delle spese per la scuola sale da 800 a 1.000 euro per alunno', url: `${NA}stato:legge:2024-12-30;207~art1-com13${VIG}` },
  dm164_13: { titolo: 'DM 31 maggio 1999, n. 164, art. 13, comma 1: il 730 si presenta entro il 30 settembre al sostituto d\'imposta o al CAF', url: `${NA}ministero.finanze:decreto:1999-05-31;164~art13${VIG}` },
  dm164_14: { titolo: 'DM 164/1999, art. 14: il 730 integrativo si presenta al CAF entro il 25 ottobre, per correggere errori a tuo favore o che non cambiano l\'imposta', url: `${NA}ministero.finanze:decreto:1999-05-31;164~art14${VIG}` },
  precompilata: { titolo: 'D.lgs. 141/2026 (testo unico adempimenti e accertamento, dal 1° gennaio 2027), art. 66, commi 1 e 2: la precompilata è disponibile entro il 30 aprile (il modello Redditi precompilato entro il 20 maggio); art. 68, comma 3: invio diretto entro il 30 settembre; art. 69: controlli sugli oneri modificati (fino al 2026: d.lgs. 175/2014, artt. 1, 4 e 5)', url: `${TU141}~art66${VIG}` },
  senza_sostituto: { titolo: 'D.lgs. 141/2026, art. 84 (fino al 2026: d.l. 69/2013, art. 51-bis): 730 «senza sostituto» per chi non ha un sostituto d\'imposta che fa il conguaglio e, dal 2024, anche per chi ce l\'ha; se risulta un debito si paga con la delega F24', url: `${TU141}~art84${VIG}` },
  dpr322: { titolo: 'DPR 322/1998, art. 2, commi 1 e 8: modello Redditi in via telematica entro il 31 ottobre (su carta, dove ammesso, entro il 30 giugno); dichiarazione integrativa entro i termini dell\'accertamento', url: `${NA}presidente.repubblica:decreto:1998-07-22;322~art2${VIG}` },
  accertamento: { titolo: 'D.lgs. 141/2026, art. 293 (fino al 2026: DPR 600/1973, art. 43): termine del 31 dicembre del quinto anno successivo a quello di presentazione della dichiarazione', url: `${TU141}~art293${VIG}` },
  proroga: { titolo: 'D.l. 70/2011, art. 7, comma 2, lett. l): gli adempimenti fiscali che scadono di sabato o in un giorno festivo slittano al primo giorno lavorativo successivo (abrogato dal 1° gennaio 2027 dal d.lgs. 141/2026, art. 367)', url: `${NA}stato:decreto.legge:2011-05-13;70~art7${VIG}` },
  testo_unico: { titolo: 'D.lgs. 19 giugno 2026, n. 117: nuovo testo unico delle imposte sui redditi, si applica dal 1° gennaio 2027 (art. 377) e abroga gli articoli 1-191 del TUIR (art. 376). Detrazioni per oneri all\'art. 14 (ex art. 15), affitto all\'art. 16, limite per reddito all\'art. 18 (ex art. 16-ter), oneri deducibili all\'art. 10', url: `${TU117}~art14${VIG}` },
  agenzia: { titolo: 'Agenzia delle Entrate, istruzioni del modello 730 e guide sulle agevolazioni (prassi su documenti e casi particolari; sito non leggibile da programmi)', url: 'https://www.agenziaentrate.gov.it/' },
};

/** I gruppi della lista, nell'ordine in cui la persona ci pensa. */
export const GRUPPI = {
  salute: 'Salute',
  figli: 'Figli, scuola e sport',
  casa: 'Casa',
  tutele: 'Assicurazioni, previdenza e cura',
  altro: 'Donazioni, trasporti e altre spese',
};

/**
 * Le voci. tipo: detrazione (dall'imposta), deduzione (dal reddito), affitto (detrazione fissa).
 * t19: detrazione al 19% (tracciabilità, riduzione oltre 120.000 e taglio oltre 200.000 secondo i flag).
 * conta: entra nel limite dell'art. 16-ter ('si', 'no', 'dal2025' = solo per contratti dal 2025).
 */
export const VOCI = {
  sanitarie: {
    gruppo: 'salute', etichetta: 'Spese mediche, farmaci e dispositivi medici', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'nessun tetto; si detrae la parte oltre 129,11 euro', chi: 'Tu e i familiari a carico (anche se la spesa è per loro).',
    pagamento: 'Farmaci, dispositivi medici e prestazioni del Servizio sanitario nazionale o di strutture accreditate anche in contanti; medici e strutture private non accreditate solo con mezzi tracciabili.',
    documenti: ['Fatture e ricevute di medici, dentisti, analisi, visite ed esami.', 'Scontrini «parlanti» della farmacia con il codice fiscale di chi usa il farmaco e natura, qualità e quantità del prodotto.', 'Per i dispositivi medici (occhiali, lenti, apparecchi, test): lo scontrino o la fattura con la marcatura CE (prassi dell\'Agenzia delle Entrate).', 'Per i pagamenti a privati non accreditati: la prova del pagamento con carta, bancomat o bonifico.'],
    nota: 'Valgono anche le spese per i familiari a carico. Se superano 15.493,71 euro puoi dividerle in quattro anni.',
    t19: true, riduzione120: false, taglio440: false, conta: 'no', tracciabile: 'parziale',
  },
  ausili: {
    gruppo: 'salute', etichetta: 'Ausili e sussidi per persone con disabilità (legge 104)', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'nessun tetto e nessuna franchigia', chi: 'Tu e i familiari a carico con disabilità riconosciuta.',
    pagamento: 'Con mezzi tracciabili, salvo i dispositivi medici.',
    documenti: ['Fatture di carrozzine, montascale, sussidi tecnici e informatici.', 'Il certificato di disabilità (legge 104) e, per i sussidi informatici, la prescrizione del medico (prassi dell\'Agenzia delle Entrate).'],
    nota: 'Mezzi per l\'accompagnamento, la deambulazione, la locomozione e il sollevamento e sussidi tecnici e informatici: si detraggono per intero, senza i 129,11 euro.',
    t19: true, riduzione120: false, taglio440: false, conta: 'no', tracciabile: 'parziale',
  },
  veterinario: {
    gruppo: 'salute', etichetta: 'Veterinario e farmaci per animali', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 550 euro di spesa, meno 129,11 euro: al massimo 420,89 euro detraibili', chi: 'Chi ha l\'animale e paga.',
    pagamento: 'Il veterinario con mezzi tracciabili; i farmaci anche in contanti.',
    documenti: ['Fatture del veterinario.', 'Scontrini dei farmaci veterinari con il tuo codice fiscale.'],
    nota: 'Vale per gli animali di compagnia o per la pratica sportiva tenuti legalmente (le tipologie le fissa un decreto del Ministero).',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'parziale',
  },
  scuola: {
    gruppo: 'figli', etichetta: 'Scuola: rette, mensa, gite, contributi', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 1.000 euro per alunno l\'anno', chi: 'Tu, per te o per i figli e gli altri familiari a carico.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['Ricevute o bollettini della scuola (dell\'infanzia, primaria, secondaria) con l\'alunno indicato.', 'La prova del pagamento tracciabile (pagoPA, bonifico, carta).'],
    nota: 'Rientrano la mensa, le gite e i contributi deliberati dalla scuola (prassi dell\'Agenzia delle Entrate). Le erogazioni volontarie alla scuola sono una voce a parte.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si', perUnita: 1000, unita: 'alunni',
  },
  universita: {
    gruppo: 'figli', etichetta: 'Università: tasse e contributi', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'statali per intero; non statali fino al tetto fissato ogni anno dal decreto del Ministero dell\'università per area e regione', chi: 'Tu, per te o per i figli a carico.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['Ricevute dei pagamenti delle tasse universitarie, dei corsi di specializzazione, dei master universitari.'],
    nota: 'Per le università non statali serve il tetto del decreto del Ministero dell\'università per quell\'anno.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si',
  },
  asilo_nido: {
    gruppo: 'figli', etichetta: 'Asilo nido', tipo: 'detrazione', aliquota: 19, fonte: 'asili',
    tetto: 'fino a 632 euro per figlio l\'anno', chi: 'I genitori che pagano la retta.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['Fatture o ricevute delle rette dell\'asilo nido, pubblico o privato.', 'La prova del pagamento tracciabile.'],
    nota: 'Si detrae solo la parte della retta rimasta a tuo carico: togli quello che ti rimborsa il Bonus asilo nido dell\'INPS.',
    t19: true, riduzione120: false, taglio440: true, conta: 'si', tracciabile: 'si', perUnita: 632, unita: 'figli',
  },
  sport: {
    gruppo: 'figli', etichetta: 'Sport dei figli dai 5 ai 18 anni', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 210 euro per ragazzo', chi: 'Tu, per i figli e i familiari a carico tra 5 e 18 anni.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['Ricevuta o fattura di associazione sportiva, palestra o piscina con i dati della struttura, del ragazzo, l\'attività e l\'importo.'],
    nota: 'Iscrizione e abbonamento a strutture per lo sport dilettantistico.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si', perUnita: 210, unita: 'ragazzi',
  },
  musica: {
    gruppo: 'figli', etichetta: 'Musica dei figli dai 5 ai 18 anni (conservatorio, scuole di musica, cori, bande)', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 1.000 euro, se il tuo reddito non supera 36.000 euro', chi: 'Tu, per i figli e i familiari a carico tra 5 e 18 anni.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['Ricevuta del conservatorio, della scuola di musica iscritta nei registri regionali, del coro o della banda riconosciuti.'],
    nota: 'Vale solo con un reddito complessivo fino a 36.000 euro.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si', tettoFisso: 1000,
  },
  affitto_studenti: {
    gruppo: 'figli', etichetta: 'Affitto dello studente universitario fuori sede', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 2.633 euro di canoni', chi: 'Lo studente o il genitore che lo ha a carico.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['Il contratto di affitto registrato (o di ospitalità con un ente per il diritto allo studio, un collegio, una cooperativa).', 'Le ricevute dei canoni pagati in modo tracciabile.', 'L\'iscrizione all\'università.'],
    nota: 'L\'università deve essere in un Comune ad almeno 100 km da quello di residenza e in un\'altra provincia; la casa nello stesso Comune dell\'università o in uno vicino.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si', tettoFisso: 2633,
  },
  affitto: {
    gruppo: 'casa', etichetta: 'Affitto della casa dove abiti (inquilini)', tipo: 'affitto', fonte: 'tuir16',
    tetto: 'importo fisso secondo contratto e reddito, in proporzione ai mesi', chi: 'Chi ha il contratto intestato; se siete in più, la detrazione si divide.',
    pagamento: 'Nessun obbligo di tracciabilità nel testo dell\'art. 16.',
    documenti: ['Il contratto di affitto registrato (con il canone concordato, se è il tuo caso).', 'Per i giovani: la prova che la casa è diversa da quella dei genitori.'],
    nota: 'Se l\'imposta non basta, la parte che manca ti viene riconosciuta lo stesso (art. 16, comma 1-sexies). Le detrazioni per l\'affitto non si sommano tra loro: scegli la più alta.',
    t19: false, riduzione120: false, taglio440: false, conta: 'no', tracciabile: 'no',
  },
  mutuo: {
    gruppo: 'casa', etichetta: 'Interessi del mutuo per la prima casa', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 4.000 euro di interessi l\'anno', chi: 'Chi è intestatario del mutuo e proprietario della casa, per la sua quota; se il coniuge è a carico, anche la sua quota.',
    pagamento: 'Pagati alla banca: già tracciati.',
    documenti: ['La certificazione della banca degli interessi pagati nell\'anno.', 'Il contratto di mutuo e l\'atto di acquisto (servono la prima volta).'],
    nota: 'Mutuo con ipoteca per comprare la casa dove abiti, entro un anno dall\'acquisto.',
    t19: true, riduzione120: false, taglio440: true, conta: 'dal2025', tracciabile: 'no',
  },
  agenzia: {
    gruppo: 'casa', etichetta: 'Agenzia immobiliare per comprare la prima casa', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 1.000 euro', chi: 'Chi compra la casa che diventa abitazione principale.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['La fattura dell\'agenzia immobiliare.', 'L\'atto di acquisto.'],
    nota: 'Si detrae nell\'anno in cui paghi l\'agenzia.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si', tettoFisso: 1000,
  },
  assicurazioni: {
    gruppo: 'tutele', etichetta: 'Assicurazioni vita, infortuni e non autosufficienza', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: '530 euro di premi per morte e invalidità permanente (750 se tutelano una persona con disabilità grave); 1.291,14 euro con la non autosufficienza', chi: 'Chi paga il premio, anche per polizze dei familiari a carico.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['L\'attestazione dell\'assicurazione con la parte di premio detraibile per ogni rischio.'],
    nota: 'Solo le polizze sul rischio di morte, di invalidità permanente non inferiore al 5% o di non autosufficienza, se l\'assicurazione non può recedere.',
    t19: true, riduzione120: true, taglio440: true, conta: 'dal2025', tracciabile: 'si',
  },
  calamita: {
    gruppo: 'tutele', etichetta: 'Assicurazione della casa contro le calamità', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'nessun tetto', chi: 'Chi paga il premio per una casa a uso abitativo.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['La polizza e la quietanza del premio contro terremoto, alluvione e altri eventi calamitosi.'],
    nota: 'Vale per le polizze stipulate dal 2018 su unità immobiliari a uso abitativo.',
    t19: true, riduzione120: true, taglio440: true, conta: 'dal2025', tracciabile: 'si',
  },
  funerali: {
    gruppo: 'tutele', etichetta: 'Funerali', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 1.550 euro per ogni persona morta', chi: 'Chi paga il funerale, anche se non è un familiare.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['La fattura dell\'impresa funebre intestata a chi paga.'],
    nota: 'Il tetto vale per ciascun decesso.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si', perUnita: 1550, unita: 'decessi',
  },
  badante: {
    gruppo: 'tutele', etichetta: 'Addetti all\'assistenza di una persona non autosufficiente', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 2.100 euro, se il tuo reddito non supera 40.000 euro', chi: 'Tu, anche per un familiare non a carico.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['Ricevute firmate dalla persona che assiste, con i suoi dati e quelli di chi paga, o le buste paga.', 'Il certificato medico della non autosufficienza (prassi dell\'Agenzia delle Entrate).'],
    nota: 'Vale solo se il reddito complessivo non supera 40.000 euro. I contributi INPS della badante si deducono a parte.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si', tettoFisso: 2100,
  },
  colf: {
    gruppo: 'tutele', etichetta: 'Contributi INPS per colf e badanti', tipo: 'deduzione', fonte: 'tuir10',
    tetto: 'deducibili dal reddito fino a 1.549,37 euro l\'anno', chi: 'Il datore di lavoro domestico, per la quota a suo carico.',
    pagamento: 'Con i bollettini o gli avvisi pagoPA dell\'INPS.',
    documenti: ['Le ricevute dei contributi INPS pagati nell\'anno.'],
    nota: 'Si deduce la parte dei contributi a carico tuo, non quella trattenuta al lavoratore.',
    deduzione: true, tettoFisso: 1549.37,
  },
  previdenza: {
    gruppo: 'tutele', etichetta: 'Fondo pensione e previdenza complementare', tipo: 'deduzione', fonte: 'dlgs252',
    tetto: 'deducibili fino a 5.300 euro dal 2026 (5.164,57 euro fino al 2025), compresi i contributi del datore di lavoro', chi: 'Tu; per i familiari a carico, la parte che non deducono loro.',
    pagamento: 'Versamenti al fondo o alla polizza pensionistica.',
    documenti: ['La certificazione dei contributi del fondo pensione e la Certificazione Unica del datore di lavoro.'],
    nota: 'Se versi più del tetto, comunica al fondo i contributi non dedotti entro il 31 dicembre dell\'anno dopo: non saranno tassati quando li riceverai.',
    deduzione: true,
  },
  ets: {
    gruppo: 'altro', etichetta: 'Donazioni a enti del Terzo settore e volontariato', tipo: 'detrazione', aliquota: 30, fonte: 'ets',
    tetto: '30% (35% alle organizzazioni di volontariato) fino a 30.000 euro donati l\'anno, oppure deduzione fino al 10% del reddito', chi: 'Chi dona.',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['La ricevuta dell\'ente iscritto al Registro unico nazionale del Terzo settore.', 'La prova del versamento tracciabile.'],
    nota: 'Detrazione e deduzione non si sommano: si sceglie una delle due.',
    t19: false, riduzione120: false, taglio440: false, conta: 'si', tracciabile: 'si',
  },
  erog_scuole: {
    gruppo: 'altro', etichetta: 'Donazioni alle scuole e alle università', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'nessun tetto', chi: 'Chi dona.',
    pagamento: 'Solo con bonifico o altri mezzi tracciabili.',
    documenti: ['La ricevuta del bonifico con la causale (innovazione tecnologica, edilizia scolastica, ampliamento dell\'offerta formativa).'],
    nota: 'Non si somma alla detrazione per le spese della scuola sulle stesse somme.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si',
  },
  trasporti: {
    gruppo: 'altro', etichetta: 'Abbonamenti a bus, metro e treni regionali', tipo: 'detrazione', aliquota: 19, fonte: 'tuir15',
    tetto: 'fino a 250 euro', chi: 'Tu, anche per i familiari a carico (250 euro in tutto).',
    pagamento: 'Solo con mezzi tracciabili.',
    documenti: ['L\'abbonamento nominativo e la ricevuta del pagamento.'],
    nota: 'Abbonamenti al trasporto pubblico locale, regionale e interregionale, non i biglietti singoli.',
    t19: true, riduzione120: true, taglio440: true, conta: 'si', tracciabile: 'si', tettoFisso: 250,
  },
};

/** Soglie e importi letti sulle norme (sopra le fonti). */
export const SOGLIE = {
  carico: 2840.51, caricoFigli24: 4000, // TUIR art. 12, c. 2
  vet: 550, funerali: 1550, scuola: 1000, nido: 632, sport: 210, musica: 1000, musicaReddito: 36000,
  studenti: 2633, badante: 2100, badanteReddito: 40000, mutuo: 4000, agenzia: 1000, trasporti: 250,
  assVita: 530, assDisabili: 750, assLct: 1291.14, colf: 1549.37, ets: 30000,
  previdenza: { 2025: 5164.57, 2026: 5300 },
  affitto: { soglia1: 15493.71, soglia2: 30987.41, libero: [300, 150], concordato: [495.80, 247.90], trasferito: [991.60, 495.80], giovani: 991.60, giovaniMax: 2000 },
  limite: { r1: 75000, r2: 100000, base1: 14000, base2: 8000, coeff: [0.5, 0.7, 0.85, 1] },
  r120: 120000, r240: 240000, r200: 200000, taglio: 440,
};

const cent = (n) => Math.round(n * 100) / 100;
const num = (x) => (x === undefined || x === null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const pos = (x) => Math.max(0, num(x) || 0);
const lungo = (s) => (s ? data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
/** 1234.5 → «1.234,50 euro», con i punti delle migliaia come nei moduli fiscali. */
export function euro(n) {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '-' : ''}${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${dec === '00' ? '' : ',' + dec} euro`;
}
const pc = (a) => `${String(a).replace('.', ',')}%`;

/** Aliquote IRPEF dell'anno (TUIR art. 11): [fino a, aliquota]. */
export function scaglioni(anno) {
  return [[28000, 23], [50000, anno >= 2026 ? 33 : 35], [Infinity, 43]];
}
/** IRPEF lorda su un reddito imponibile. */
export function irpef(imponibile, anno = 2026) {
  let resto = Math.max(0, num(imponibile) || 0), prima = 0, tot = 0;
  for (const [fino, al] of scaglioni(anno)) {
    const quota = Math.min(resto, fino - prima);
    tot += quota * al / 100;
    resto -= quota;
    prima = fino;
    if (resto <= 0) break;
  }
  return cent(tot);
}

/** Il limite dell'art. 16-ter: tetto delle spese detraibili dell'anno, o null fino a 75.000 euro. */
export function limiteReddito(reddito, figli = 0, disabile = false) {
  const r = num(reddito);
  if (r === null || r <= SOGLIE.limite.r1) return null;
  const base = r <= SOGLIE.limite.r2 ? SOGLIE.limite.base1 : SOGLIE.limite.base2; // c. 2
  const f = Math.max(0, Math.floor(num(figli) || 0));
  const coefficiente = disabile || f > 2 ? 1 : SOGLIE.limite.coeff[f]; // c. 3
  return { base, coefficiente, tetto: cent(base * coefficiente) };
}

/** Quota delle detrazioni dell'art. 15 che resta oltre 120.000 euro (c. 3-bis): 1 fino a 120.000, 0 da 240.000. */
export function quota120(reddito) {
  const r = num(reddito);
  if (r === null || r <= SOGLIE.r120) return 1;
  return Math.max(0, (SOGLIE.r240 - r) / SOGLIE.r120);
}

/** Detrazione per l'affitto della casa dove abiti (TUIR art. 16). */
export function detrazioneAffitto({ tipo, reddito, canone, mesi } = {}) {
  const A = SOGLIE.affitto;
  const r = num(reddito);
  const m = Math.min(12, Math.max(0, num(mesi) ?? 12));
  if (!tipo) return { stato: 'dato', importo: 0, motivo: 'Dimmi che contratto hai: libero, concordato, da giovane tra 20 e 30 anni o da lavoratore trasferito.' };
  if (r === null) return { stato: 'dato', importo: 0, motivo: `Serve il reddito: la detrazione c'è solo fino a ${euro(tipo === 'giovani' ? A.soglia1 : A.soglia2)}.` };
  let annuo = 0;
  if (tipo === 'giovani') {
    if (r > A.soglia1) return { stato: 'no', importo: 0, motivo: `Per i giovani il reddito non deve superare ${euro(A.soglia1)}. Guarda se ti spetta quella del contratto libero o concordato.` };
    const venti = num(canone) ? cent(num(canone) * 0.2) : null;
    annuo = Math.max(A.giovani, Math.min(venti ?? 0, A.giovaniMax));
    const testo = venti === null ? `${euro(A.giovani)} l'anno, oppure il 20% del canone fino a ${euro(A.giovaniMax)} se è di più: scrivi il canone annuo.` : `il più alto tra ${euro(A.giovani)} e il 20% del canone (${euro(venti)}), fino a ${euro(A.giovaniMax)}.`;
    return { stato: 'si', importo: cent(annuo * m / 12), motivo: `Giovani dai 20 ai 30 anni, nei primi quattro anni del contratto: ${testo}${m < 12 ? ` In proporzione a ${m} mesi.` : ''}` };
  }
  const coppia = A[tipo];
  if (!coppia) return { stato: 'dato', importo: 0, motivo: 'Tipo di contratto non riconosciuto.' };
  if (r > A.soglia2) return { stato: 'no', importo: 0, motivo: `Con un reddito oltre ${euro(A.soglia2)} la detrazione per l'affitto non spetta.` };
  annuo = r <= A.soglia1 ? coppia[0] : coppia[1];
  const nome = { libero: 'Contratto libero', concordato: 'Canone concordato', trasferito: 'Lavoratore dipendente trasferito per lavoro (primi tre anni, almeno 100 km e fuori regione)' }[tipo];
  return { stato: 'si', importo: cent(annuo * m / 12), motivo: `${nome}: ${euro(annuo)} l'anno con un reddito ${r <= A.soglia1 ? `fino a ${euro(A.soglia1)}` : `tra ${euro(A.soglia1)} e ${euro(A.soglia2)}`}${m < 12 ? `, in proporzione a ${m} mesi` : ''}.` };
}

/** Giorno utile: se cade di sabato o in un festivo, il primo giorno lavorativo dopo (d.l. 70/2011, art. 7, c. 2, lett. l). */
function utile(d) {
  let x = data(d);
  while (x.getUTCDay() === 6 || festivo(x)) x = aggiungiGiorni(x, 1);
  return iso(x);
}

/**
 * Le scadenze della dichiarazione per le spese di un anno (dichiarazione l'anno dopo).
 * Funzione pura: serve anche a «Per te».
 */
export function scadenzeDichiarazione(annoSpese, oggiRif) {
  const oggi = oggiDi(oggiRif);
  const a = Number(annoSpese) || 2026;
  const d = a + 1;
  const out = [];
  const metti = (giorno, titolo, testo, fonte, opz = {}) => {
    const legale = opz.slitta ? utile(giorno) : giorno;
    const x = data(legale);
    const nota = legale !== giorno ? (d >= 2027
      ? ` Il ${lungo(giorno)} cade di ${data(giorno).getUTCDay() === 0 ? 'domenica' : 'sabato'}: con la regola in vigore fino al 2026 si slitta al ${lungo(legale)}; dal 2027 la proroga va verificata, per prudenza invia prima.`
      : ` Cade di ${data(giorno).getUTCDay() === 0 ? 'domenica' : 'sabato o in un festivo'}: slitta al ${lungo(legale)}.`) : '';
    out.push({ data: legale, calendario: giorno, titolo, testo: testo + nota, fonte, scaduta: x < oggi, giorniMancanti: giorniTra(oggi, x) });
  };
  if (data(`${a}-12-31`) >= oggi) metti(`${a}-12-31`, `Ultimo giorno per pagare le spese del ${a}`, `Conta il giorno in cui paghi: quello che paghi entro il 31 dicembre entra nella dichiarazione del ${d}, dopo va in quella del ${d + 1}.`, 'tuir15');
  metti(`${d}-04-30`, 'Precompilata disponibile', `Entro il 30 aprile l'Agenzia delle Entrate mette online la dichiarazione precompilata con i dati che le hanno mandato medici, farmacie, banche, assicurazioni, scuole e altri. Controlla le spese: quelle che mancano le aggiungi tu.`, 'precompilata');
  metti(`${d}-05-20`, 'Modello Redditi precompilato disponibile', 'Per chi non può usare il 730 (per esempio con redditi da partita IVA), la precompilata del modello Redditi arriva entro il 20 maggio.', 'precompilata');
  metti(`${d}-09-30`, `Invio del 730/${d}`, 'Entro il 30 settembre, da solo con la precompilata, al CAF, al professionista o al sostituto d\'imposta. Se non hai un sostituto d\'imposta che fa il conguaglio (e dal 2024 anche se ce l\'hai) puoi presentare il 730 «senza sostituto»: un eventuale debito si paga con la delega F24.', 'dm164_13', { slitta: true });
  metti(`${d}-10-25`, '730 integrativo', 'Se ti accorgi di aver dimenticato una spesa dopo l\'invio, il 730 integrativo si presenta a un CAF o a un professionista entro il 25 ottobre (solo per correzioni a tuo favore o che non cambiano l\'imposta).', 'dm164_14', { slitta: true });
  metti(`${d}-10-31`, `Modello Redditi ${d}`, 'Entro il 31 ottobre in via telematica, per chi non usa il 730 o per correggere dopo il 25 ottobre.', 'dpr322', { slitta: true });
  metti(`${d + 5}-12-31`, 'Ultimo giorno per una dichiarazione integrativa a tuo favore', `Con il modello Redditi puoi recuperare una spesa dimenticata fino al 31 dicembre ${d + 5}, il quinto anno dopo quello della dichiarazione.`, 'accertamento');
  return out.sort((p, q) => p.data.localeCompare(q.data));
}

/**
 * Calcola detrazioni e deduzioni delle spese dimenticate.
 * @param {object} r  risposte (stessi id delle domande): anno, reddito, figli_carico, figlio_disabile,
 *   tracciabile, altri_oneri, mutuo_dal_2025, polizze_dal_2025 e gli importi delle voci
 *   (sanitarie, sanitarie_contanti, ausili, veterinario, scuola, scuola_n, universita, universita_tipo,
 *   universita_tetto, asilo_nido, nido_n, sport, sport_n, musica, affitto_studenti, affitto_tipo,
 *   affitto_canone, affitto_mesi, mutuo, agenzia, ass_vita, ass_disabili, ass_lct, calamita, funerali,
 *   funerali_n, badante, colf, previdenza, ets, ets_odv, erog_scuole, trasporti), oggi
 */
export function calcola(r = {}) {
  const anno = ANNI.includes(Number(r.anno)) ? Number(r.anno) : 2026;
  const reddito = num(r.reddito);
  const usate = new Set();
  const usa = (...id) => id.forEach((x) => FONTI[x] && usate.add(x));
  const voci = [];
  const requisiti = [];
  const avvertenze = [];
  const req = (esito, titolo, spiegazione, dato = null) => requisiti.push({ esito, titolo, spiegazione, dato });

  const voce = (id, spesa, extra = {}) => {
    const d = VOCI[id];
    const v = { id, gruppo: d.gruppo, etichetta: d.etichetta, tipo: d.tipo, spesa: cent(spesa), ammessa: 0, aliquota: d.aliquota ?? null, detrazione: 0, deduzione: 0, stato: 'si', motivo: '', tetto: d.tetto, chi: d.chi, pagamento: d.pagamento, norma: FONTI[d.fonte], ...extra };
    usa(d.fonte);
    voci.push(v);
    return v;
  };
  const tetto = (v, max, testo) => { v.ammessa = cent(Math.min(v.spesa, max)); if (v.ammessa < v.spesa && !v.motivo) v.motivo = testo || `Oltre il tetto: ${euro(cent(v.spesa - v.ammessa))} non contano.`; };

  // ---- Salute ----
  if (pos(r.sanitarie) > 0) {
    const contanti = Math.min(pos(r.sanitarie_contanti), pos(r.sanitarie));
    const v = voce('sanitarie', pos(r.sanitarie));
    const base = v.spesa - contanti;
    v.ammessa = cent(Math.max(0, base - FRANCHIGIA));
    if (contanti) v.motivo = `Tolti ${euro(contanti)} pagati in contanti a medici o strutture private non accreditate: per loro serve il pagamento tracciabile.`;
    if (v.ammessa === 0) { v.stato = 'no'; v.motivo = `Sotto i ${euro(FRANCHIGIA)} non si detrae niente.`; }
    if (contanti) usa('tracciabile');
  }
  if (pos(r.ausili) > 0) { const v = voce('ausili', pos(r.ausili)); v.ammessa = v.spesa; }
  if (pos(r.veterinario) > 0) {
    const v = voce('veterinario', pos(r.veterinario));
    v.ammessa = cent(Math.max(0, Math.min(v.spesa, SOGLIE.vet) - FRANCHIGIA));
    v.motivo = `Conta la spesa fino a ${euro(SOGLIE.vet)}, meno ${euro(FRANCHIGIA)}.`;
    if (v.ammessa === 0) { v.stato = 'no'; v.motivo = `Sotto i ${euro(FRANCHIGIA)} non si detrae niente.`; }
  }

  // ---- Figli, scuola e sport ----
  const perUnita = (id, spesa, n, max, chi) => {
    const v = voce(id, spesa);
    const quanti = Math.max(1, Math.floor(num(n) || 1));
    tetto(v, max * quanti, `Oltre ${euro(max)} per ${quanti === 1 ? chi[0] : `${quanti} ${chi[1]}`}: ${euro(cent(v.spesa - Math.min(v.spesa, max * quanti)))} non contano.`);
    if (!num(n) && v.spesa > max) { v.stato = 'dato'; v.motivo = `Il tetto è di ${euro(max)} per ${chi[0]}: dimmi quanti sono.`; }
    return v;
  };
  if (pos(r.scuola) > 0) { perUnita('scuola', pos(r.scuola), r.scuola_n, SOGLIE.scuola, ['alunno', 'alunni']); usa('scuola_1000'); }
  if (pos(r.universita) > 0) {
    const v = voce('universita', pos(r.universita));
    if (r.universita_tipo === 'non_statale') {
      if (num(r.universita_tetto)) tetto(v, num(r.universita_tetto), `Oltre il tetto del decreto per la tua università (${euro(num(r.universita_tetto))}).`);
      else { v.stato = 'dato'; v.ammessa = v.spesa; v.motivo = 'Per le università non statali la spesa conta fino al tetto fissato ogni anno da un decreto del Ministero dell\'università (per area di studio e regione): scrivilo, lo trovi nelle istruzioni del 730 o chiedilo al CAF. Intanto il conto usa tutta la spesa.'; }
    } else if (!r.universita_tipo) { v.ammessa = v.spesa; v.stato = 'dato'; v.motivo = 'Statale o non statale? Per le statali conta tutto, per le non statali c\'è un tetto.'; }
    else v.ammessa = v.spesa;
  }
  if (pos(r.asilo_nido) > 0) perUnita('asilo_nido', pos(r.asilo_nido), r.nido_n, SOGLIE.nido, ['figlio', 'figli']);
  if (pos(r.sport) > 0) perUnita('sport', pos(r.sport), r.sport_n, SOGLIE.sport, ['ragazzo', 'ragazzi']);
  if (pos(r.musica) > 0) {
    const v = voce('musica', pos(r.musica));
    if (reddito === null) { v.stato = 'dato'; v.motivo = `Spetta solo con un reddito fino a ${euro(SOGLIE.musicaReddito)}: scrivi il reddito.`; tetto(v, SOGLIE.musica); }
    else if (reddito > SOGLIE.musicaReddito) { v.stato = 'no'; v.motivo = `Con un reddito oltre ${euro(SOGLIE.musicaReddito)} non spetta.`; }
    else tetto(v, SOGLIE.musica);
  }
  if (pos(r.affitto_studenti) > 0) { const v = voce('affitto_studenti', pos(r.affitto_studenti)); tetto(v, SOGLIE.studenti); v.motivo = [v.motivo, 'Università ad almeno 100 km dal Comune di residenza e in un\'altra provincia.'].filter(Boolean).join(' '); }

  // ---- Casa ----
  const tipoAffitto = r.affitto_tipo === 'no' ? null : r.affitto_tipo;
  if (tipoAffitto || pos(r.affitto_canone) > 0) {
    const a = detrazioneAffitto({ tipo: tipoAffitto, reddito, canone: r.affitto_canone, mesi: r.affitto_mesi });
    const v = voce('affitto', pos(r.affitto_canone));
    Object.assign(v, { stato: a.stato, motivo: a.motivo, detrazione: a.importo, ammessa: 0, aliquota: null });
  }
  if (pos(r.mutuo) > 0) { const v = voce('mutuo', pos(r.mutuo)); tetto(v, SOGLIE.mutuo); }
  if (pos(r.agenzia) > 0) { const v = voce('agenzia', pos(r.agenzia)); tetto(v, SOGLIE.agenzia); }

  // ---- Assicurazioni, previdenza e cura ----
  const vita = pos(r.ass_vita), dis = pos(r.ass_disabili), lct = pos(r.ass_lct);
  if (vita + dis + lct > 0) {
    const v = voce('assicurazioni', vita + dis + lct);
    const a = Math.min(vita, SOGLIE.assVita);
    const b = Math.min(dis, Math.max(0, SOGLIE.assDisabili - a));
    const c = Math.min(lct, Math.max(0, SOGLIE.assLct - a - b));
    v.ammessa = cent(a + b + c);
    if (v.ammessa < v.spesa) v.motivo = `Contano ${euro(cent(a))} per morte e invalidità${dis ? `, ${euro(cent(b))} per la tutela della persona con disabilità grave` : ''}${lct ? `, ${euro(cent(c))} per la non autosufficienza` : ''}: oltre i tetti non si detrae.`;
  }
  if (pos(r.calamita) > 0) { const v = voce('calamita', pos(r.calamita)); v.ammessa = v.spesa; }
  if (pos(r.funerali) > 0) perUnita('funerali', pos(r.funerali), r.funerali_n, SOGLIE.funerali, ['funerale', 'funerali']);
  if (pos(r.badante) > 0) {
    const v = voce('badante', pos(r.badante));
    if (reddito === null) { v.stato = 'dato'; v.motivo = `Spetta solo con un reddito fino a ${euro(SOGLIE.badanteReddito)}: scrivi il reddito.`; tetto(v, SOGLIE.badante); }
    else if (reddito > SOGLIE.badanteReddito) { v.stato = 'no'; v.motivo = `Con un reddito oltre ${euro(SOGLIE.badanteReddito)} non spetta. I contributi INPS si deducono comunque.`; }
    else tetto(v, SOGLIE.badante);
  }
  if (pos(r.colf) > 0) { const v = voce('colf', pos(r.colf)); tetto(v, SOGLIE.colf); v.deduzione = v.ammessa; }
  if (pos(r.previdenza) > 0) {
    const v = voce('previdenza', pos(r.previdenza));
    const max = SOGLIE.previdenza[anno];
    tetto(v, max, `Oltre ${euro(max)}: ${euro(cent(v.spesa - Math.min(v.spesa, max)))} non si deducono. Comunicali al fondo entro il 31 dicembre ${anno + 1}.`);
    v.deduzione = v.ammessa;
  }

  // ---- Donazioni e altro ----
  if (pos(r.ets) > 0) {
    const v = voce('ets', pos(r.ets));
    v.aliquota = r.ets_odv === true ? 35 : 30;
    tetto(v, SOGLIE.ets);
    if (r.ets_odv === undefined) v.motivo = [v.motivo, 'Se l\'ente è un\'organizzazione di volontariato la detrazione sale al 35%.'].filter(Boolean).join(' ');
  }
  if (pos(r.erog_scuole) > 0) { const v = voce('erog_scuole', pos(r.erog_scuole)); v.ammessa = v.spesa; }
  if (pos(r.trasporti) > 0) { const v = voce('trasporti', pos(r.trasporti)); tetto(v, SOGLIE.trasporti); }

  // ---- Tracciabilità (legge 160/2019) ----
  if (voci.some((v) => VOCI[v.id].t19)) usa('tracciabile');
  if (r.tracciabile === false) {
    for (const v of voci) {
      if (VOCI[v.id].tracciabile === 'si' && v.stato === 'si') { v.stato = 'forse'; v.motivo = [v.motivo, 'Conta solo la parte pagata con carta, bancomat, bonifico o altri mezzi tracciabili: togli dall\'importo quella pagata in contanti.'].filter(Boolean).join(' '); }
    }
  }

  // ---- Detrazione lorda per voce ----
  for (const v of voci) {
    if (v.tipo === 'detrazione' && v.stato !== 'no') v.detrazione = cent(v.ammessa * v.aliquota / 100);
    if (v.stato === 'no') { v.ammessa = 0; v.detrazione = 0; v.deduzione = 0; }
  }

  // ---- Limite oltre 75.000 euro (art. 16-ter) ----
  let limite = null;
  const lim = limiteReddito(reddito, r.figli_carico, r.figlio_disabile === true);
  const contaNel = (v) => {
    const c = VOCI[v.id].conta;
    if (v.tipo !== 'detrazione' || v.detrazione <= 0) return false;
    if (c === 'si') return true;
    if (c === 'dal2025') return v.id === 'mutuo' ? r.mutuo_dal_2025 === true : r.polizze_dal_2025 === true;
    return false;
  };
  if (lim) {
    usa('tuir16ter', 'tuir12');
    const nel = voci.filter(contaNel);
    const somma = cent(nel.reduce((s, v) => s + v.ammessa, 0));
    const altri = pos(r.altri_oneri);
    const spazio = Math.max(0, lim.tetto - altri);
    const fattore = somma > 0 ? Math.min(1, spazio / somma) : 1;
    const persa = cent(nel.reduce((s, v) => s + v.detrazione * (1 - fattore), 0));
    for (const v of nel) if (fattore < 1) { v.ammessa = cent(v.ammessa * fattore); v.detrazione = cent(v.ammessa * v.aliquota / 100); v.ridotta = 'limite'; }
    limite = {
      ...lim, reddito, somma, altri, spazio: cent(spazio), applicato: fattore < 1, fattore, persa,
      testo: fattore < 1
        ? `Con ${euro(reddito)} di reddito le spese detraibili dell'anno, insieme, stanno entro ${euro(lim.base)} × ${String(lim.coefficiente).replace('.', ',')} = ${euro(lim.tetto)}. Le tue contano ${euro(somma)}${altri ? ` più ${euro(altri)} di altre spese` : ''}: la stima le riduce in proporzione e perdi circa ${euro(persa)}.`
        : `Con ${euro(reddito)} di reddito le spese detraibili dell'anno stanno entro ${euro(lim.tetto)}: le tue contano ${euro(somma)}${altri ? ` più ${euro(altri)} di altre spese` : ''}, quindi il limite non taglia niente.`,
    };
    if (num(r.figli_carico) === null && r.figlio_disabile !== true) req('dato', 'Quanti figli a carico?', 'Oltre 75.000 euro il tetto delle spese detraibili dipende dai figli a carico: il conto usa il coefficiente più basso (nessun figlio).', 'figli_carico');
    if (voci.some((v) => v.id === 'mutuo' && v.detrazione > 0) && r.mutuo_dal_2025 === undefined) req('dato', 'Il mutuo è del 2025 o dopo?', 'Gli interessi dei mutui stipulati fino al 2024 restano fuori dal limite: il conto li tiene fuori.', 'mutuo_dal_2025');
    if (voci.some((v) => ['assicurazioni', 'calamita'].includes(v.id) && v.detrazione > 0) && r.polizze_dal_2025 === undefined) req('dato', 'Le polizze sono del 2025 o dopo?', 'I premi delle polizze stipulate fino al 2024 restano fuori dal limite: il conto li tiene fuori.', 'polizze_dal_2025');
    req(fattore < 1 ? 'forse' : 'si', 'Limite per i redditi oltre 75.000 euro', limite.testo);
    if (fattore < 1) avvertenze.push({ titolo: 'Quali spese tagliare per prime', testo: 'La legge fissa il tetto delle spese, non l\'ordine in cui tagliarle quando hanno percentuali diverse. La stima le riduce tutte in proporzione: il calcolo vero lo fa il programma del 730, da controllare con il CAF.' });
  }

  // ---- Riduzione oltre 120.000 euro (art. 15, c. 3-bis) ----
  let riduzione = null;
  const q = quota120(reddito);
  if (q < 1) {
    usa('tuir15_120');
    let persa = 0;
    for (const v of voci) if (VOCI[v.id].riduzione120 && v.detrazione > 0) { const nuova = cent(v.detrazione * q); persa += v.detrazione - nuova; v.detrazione = nuova; v.ridotta = v.ridotta ? `${v.ridotta}, 120.000` : '120.000'; }
    riduzione = { quota: q, persa: cent(persa), testo: q > 0 ? `Oltre 120.000 euro le detrazioni al 19% (tranne spese sanitarie, interessi del mutuo e asilo nido) valgono il ${pc(Math.round(q * 10000) / 100)}: (240.000 − reddito) ÷ 120.000.` : 'Da 240.000 euro in su le detrazioni al 19% dell\'art. 15 si azzerano, tranne spese sanitarie e interessi del mutuo.' };
    req('forse', 'Riduzione oltre 120.000 euro', riduzione.testo);
  }

  // ---- Taglio di 440 euro oltre 200.000 euro (art. 16-ter, c. 5-bis), dal 2026 ----
  let taglio = null;
  if (reddito !== null && reddito > SOGLIE.r200 && anno >= 2026) {
    usa('tuir16ter_440');
    const soggette = voci.filter((v) => VOCI[v.id].taglio440 && v.detrazione > 0);
    const tot = soggette.reduce((s, v) => s + v.detrazione, 0);
    const via = Math.min(SOGLIE.taglio, tot);
    for (const v of soggette) { v.detrazione = cent(v.detrazione - via * (v.detrazione / tot)); v.ridotta = v.ridotta ? `${v.ridotta}, 440` : '440'; }
    taglio = { importo: cent(via), testo: `Oltre 200.000 euro le detrazioni al 19% (tranne le spese sanitarie) diminuiscono di 440 euro in tutto${via < SOGLIE.taglio ? `: qui di ${euro(cent(via))}, perché non ce n'è di più` : ''}.` };
    req('forse', 'Taglio oltre 200.000 euro', taglio.testo);
  }

  // ---- Totali ----
  const detrazioni = cent(voci.reduce((s, v) => s + (v.stato !== 'no' ? v.detrazione : 0), 0));
  const deduzioni = cent(voci.reduce((s, v) => s + (v.stato !== 'no' ? v.deduzione : 0), 0));
  let risparmioDeduzioni = null;
  if (deduzioni > 0 && reddito !== null) risparmioDeduzioni = cent(irpef(reddito, anno) - irpef(Math.max(0, reddito - deduzioni), anno));
  if (deduzioni > 0) usa('tuir11');
  const totale = { detrazioni, deduzioni, risparmioDeduzioni, recupero: cent(detrazioni + (risparmioDeduzioni || 0)) };
  if (reddito !== null && reddito > 0) totale.irpefLorda = irpef(Math.max(0, reddito - deduzioni), anno);

  // ETS: l'alternativa della deduzione
  const vEts = voci.find((v) => v.id === 'ets' && v.stato !== 'no');
  if (vEts && reddito !== null) {
    const ded = cent(Math.min(vEts.spesa, reddito * 0.1));
    const risp = cent(irpef(reddito - deduzioni, anno) - irpef(Math.max(0, reddito - deduzioni - ded), anno));
    vEts.alternativa = { deduzione: ded, risparmio: risp };
    if (risp > vEts.detrazione) vEts.motivo = [vEts.motivo, `Con il tuo reddito ti conviene la deduzione: ${euro(ded)} dal reddito, circa ${euro(risp)} di imposta in meno invece di ${euro(vEts.detrazione)}.`].join(' ').trim();
  }

  // ---- Requisiti comuni ----
  if (voci.some((v) => VOCI[v.id].t19)) {
    if (r.tracciabile === true) req('si', 'Pagamenti tracciabili', 'Hai pagato con carta, bancomat, bonifico o altri mezzi tracciabili: è la condizione per le detrazioni al 19%.');
    else if (r.tracciabile === false) req('forse', 'Una parte in contanti', 'Per le detrazioni al 19% i contanti valgono solo per farmaci, dispositivi medici e prestazioni del Servizio sanitario nazionale o di strutture accreditate.', 'tracciabile');
    else req('dato', 'Come hai pagato?', 'Le detrazioni al 19% chiedono il pagamento con carta, bancomat, bonifico o altri mezzi tracciabili (non per farmaci, dispositivi medici e strutture pubbliche o accreditate).', 'tracciabile');
  }
  if (voci.some((v) => ['sanitarie', 'ausili', 'scuola', 'universita', 'sport', 'musica', 'affitto_studenti', 'assicurazioni', 'trasporti'].includes(v.id))) {
    usa('tuir15_familiari', 'tuir12');
    req('forse', 'Familiari a carico', `Le spese per un familiare contano se è a carico: reddito fino a ${euro(SOGLIE.carico)} (${euro(SOGLIE.caricoFigli24)} per i figli fino a 24 anni). Valgono coniuge e figli di ogni età; genitori, fratelli e altri parenti solo se convivono con te o ricevono da te gli alimenti. La spesa va a chi la paga ed è intestata nei documenti.`);
  }
  if (detrazioni > 0) req('forse', 'Imposta sufficiente', `Le detrazioni tolgono solo l'IRPEF che devi: la parte che non trova imposta si perde${voci.some((v) => v.id === 'affitto' && v.detrazione > 0) ? ', tranne quella per l\'affitto' : ''}.${totale.irpefLorda !== undefined ? ` La tua IRPEF lorda stimata è ${euro(totale.irpefLorda)}, prima delle detrazioni per lavoro e famiglia che lo strumento non calcola.` : ''}`);

  // ---- Avvertenze ----
  avvertenze.push({ titolo: 'Controlla la precompilata', testo: 'Molte spese arrivano già nella precompilata, ma non tutte. Se aggiungi o correggi una spesa, l\'Agenzia può chiederti i documenti proprio di quella: conservali.' });
  if (anno === 2026) avvertenze.push({ titolo: 'Dal 2027 il nuovo testo unico dei redditi', testo: 'Dal 1° gennaio 2027 il TUIR è sostituito dal d.lgs. 117/2026: le detrazioni per oneri passano all\'art. 14 (oggi art. 15), il limite per reddito all\'art. 18 (oggi 16-ter), l\'affitto resta all\'art. 16 e le deduzioni all\'art. 10. Le spese del 2026 seguono le regole in vigore nel 2026, che il testo unico riporta senza cambiarle; le istruzioni del 730/2027 possono citare i nuovi articoli.' });
  if (anno === 2026) avvertenze.push({ titolo: 'Legge di bilancio 2027 in discussione', testo: 'Può cambiare le regole per le spese del 2027, non quelle già pagate nel 2026. Ricontrolla a gennaio.' });
  if (anno === 2025) avvertenze.push({ titolo: 'Spese del 2025', testo: 'La dichiarazione 2026 è già chiusa: se hai dimenticato una spesa puoi ancora presentare una dichiarazione integrativa con il modello Redditi. Per il 2025 il fondo pensione si deduce fino a 5.164,57 euro, l\'aliquota IRPEF del secondo scaglione è il 35% e il taglio di 440 euro non c\'è.' });
  usa('testo_unico', 'precompilata');

  // ---- Scadenze ----
  const scadenze = scadenzeDichiarazione(anno, r.oggi);
  for (const s of scadenze) usa(s.fonte);
  if (voci.some((v) => v.id === 'previdenza' && v.ammessa < v.spesa)) scadenze.push({ data: `${anno + 1}-12-31`, calendario: `${anno + 1}-12-31`, titolo: 'Comunica al fondo pensione i contributi non dedotti', testo: 'Così non verranno tassati quando li riceverai.', fonte: 'dlgs252', scaduta: data(`${anno + 1}-12-31`) < oggiDi(r.oggi), giorniMancanti: giorniTra(oggiDi(r.oggi), data(`${anno + 1}-12-31`)) });
  scadenze.sort((p, q2) => p.data.localeCompare(q2.data));
  if (scadenze.some((s) => s.data !== s.calendario)) usa('proroga');
  usa('dm164_14', 'dpr322', 'accertamento', 'senza_sostituto');

  // ---- Verdetto ----
  const conDati = voci.filter((v) => v.stato === 'dato');
  let verdetto;
  if (!voci.length) verdetto = { tono: 'neutro', titolo: `Scrivi le spese che hai pagato nel ${anno}`, testo: 'Scorri la lista: accanto a ogni voce metti l\'importo, anche per i familiari a carico. Lascia vuoto quello che non hai. Il conto si aggiorna subito.' };
  else if (totale.recupero <= 0) verdetto = { tono: conDati.length ? 'forse' : 'no', titolo: conDati.length ? 'Manca qualche risposta' : 'Con questi dati non recuperi niente', testo: (conDati[0] || voci.find((v) => v.motivo))?.motivo || '' };
  else {
    const parti = [];
    if (detrazioni) parti.push(`${euro(detrazioni)} di detrazioni`);
    if (deduzioni) parti.push(risparmioDeduzioni !== null ? `${euro(deduzioni)} di deduzioni, cioè circa ${euro(risparmioDeduzioni)} di imposta` : `${euro(deduzioni)} di deduzioni dal reddito`);
    verdetto = {
      tono: conDati.length || voci.some((v) => v.stato === 'forse') ? 'forse' : 'si',
      titolo: risparmioDeduzioni !== null || !deduzioni ? `Recuperi circa ${euro(totale.recupero)}` : `Recuperi almeno ${euro(detrazioni)}, più le deduzioni`,
      testo: `Nella dichiarazione del ${anno + 1}: ${parti.join(' e ')}${deduzioni && risparmioDeduzioni === null ? ' (scrivi il reddito per sapere quanto valgono)' : ''}.${conDati.length ? ` Completa le risposte segnate: ${conDati[0].motivo}` : ''}`,
    };
  }

  return {
    verificato: VERIFICATO, anno, dichiarazione: anno + 1, voci, totale, limite, riduzione, taglio,
    requisiti, avvertenze, scadenze, verdetto,
    fonti: [...usate].map((id) => ({ id, ...FONTI[id] })),
  };
}

/** Le voci della lista, con documenti e pagamento, per il promemoria stampabile. */
export function promemoria(esito = null) {
  const importi = new Map((esito?.voci || []).map((v) => [v.id, v]));
  return Object.entries(GRUPPI).map(([g, titolo]) => ({
    gruppo: g, titolo,
    voci: Object.entries(VOCI).filter(([, d]) => d.gruppo === g).map(([id, d]) => ({
      id, etichetta: d.etichetta, tetto: d.tetto, chi: d.chi, pagamento: d.pagamento, documenti: d.documenti, nota: d.nota,
      aliquota: d.tipo === 'deduzione' ? 'deduzione dal reddito' : d.tipo === 'affitto' ? 'detrazione fissa' : pc(d.aliquota) + (id === 'ets' ? ' o 35%' : ''),
      spesa: importi.get(id)?.spesa || 0, stato: importi.get(id)?.stato || null,
    })),
  }));
}

const SEGNI = { si: 'sì', no: 'no', dato: 'serve un dato', forse: 'da verificare' };

/** L'esito in testo semplice, per l'assistente e per il server MCP. */
export function testo(e) {
  if (!e?.verdetto) return '';
  const r = [e.verdetto.titolo, e.verdetto.testo].filter(Boolean);
  if (e.voci?.length) {
    r.push('', `Spese pagate nel ${e.anno} (dichiarazione ${e.dichiarazione}):`);
    for (const v of e.voci) {
      const quanto = v.tipo === 'deduzione' ? `deduzione ${euro(v.deduzione)}` : `detrazione ${euro(v.detrazione)}`;
      r.push(`- ${v.etichetta}: spesa ${euro(v.spesa)}${v.aliquota ? `, ${pc(v.aliquota)}` : ''}${v.ammessa ? ` su ${euro(v.ammessa)}` : ''}, ${quanto} [${SEGNI[v.stato] || v.stato}]. Tetto: ${v.tetto}.${v.motivo ? ` ${v.motivo}` : ''} Chi: ${v.chi} Pagamento: ${v.pagamento}`);
    }
  }
  if (e.totale?.recupero) r.push('', `Totale: ${euro(e.totale.detrazioni)} di detrazioni${e.totale.deduzioni ? `, ${euro(e.totale.deduzioni)} di deduzioni${e.totale.risparmioDeduzioni !== null ? ` (circa ${euro(e.totale.risparmioDeduzioni)} di imposta)` : ''}` : ''}.`);
  if (e.limite) r.push(`Limite per reddito: ${e.limite.testo}`);
  if (e.riduzione) r.push(`Riduzione: ${e.riduzione.testo}`);
  if (e.taglio) r.push(`Taglio: ${e.taglio.testo}`);
  if (e.requisiti?.length) r.push('', 'Requisiti:', ...e.requisiti.map((x) => `- [${SEGNI[x.esito] || x.esito}] ${x.titolo}. ${x.spiegazione}`));
  if (e.voci?.length) r.push('', 'Documenti da conservare:', ...e.voci.flatMap((v) => VOCI[v.id].documenti.map((d) => `- ${VOCI[v.id].etichetta}: ${d}`)));
  if (e.scadenze?.length) r.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${lungo(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  if (e.avvertenze?.length) r.push('', 'Da sapere:', ...e.avvertenze.map((a) => `- ${a.titolo}: ${a.testo}`));
  if (e.fonti?.length) r.push('', `Fonti verificate il ${lungo(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  r.push('', 'Informazioni sulle regole, non una consulenza fiscale: le spese le indichi tu nella dichiarazione, con il CAF o il commercialista se serve.');
  return r.join('\n');
}
