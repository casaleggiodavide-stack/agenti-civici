// Sindaco per un mandato: le richieste che arrivano sul tavolo e le norme che decidono con quali soldi si pagano.
// I costi sono inventati (in euro per abitante, nell'ordine di grandezza dei Comuni veri); le regole sono vere,
// ognuna con il suo articolo, letto su Normattiva nella data qui sotto.

export const VERIFICATO = '2026-12-19';
const N = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:';
const TUEL = `${N}decreto.legislativo:2000-08-18;267~art`;

/** Le regole vere usate dal gioco: [nome breve, cosa dice, articolo, indirizzo]. */
export const REGOLE = {
  pareggio: ['Pareggio di bilancio', 'Il bilancio si approva in pareggio. Le spese correnti, insieme alla quota capitale delle rate dei mutui, stanno dentro le entrate correnti, salvo poche eccezioni.', 'TUEL, art. 162 comma 6', `${TUEL}162`],
  triennio: ['Si guarda a tre anni', 'Il bilancio di previsione copre almeno tre anni. Una spesa che torna ogni anno deve starci anche negli anni dopo.', 'TUEL, art. 151 comma 1', `${TUEL}151`],
  copertura: ['Senza copertura non si spende', 'Il Comune può spendere solo con un impegno registrato in bilancio e l\'attestazione che i soldi ci sono.', 'TUEL, art. 191 comma 1', `${TUEL}191`],
  mutuo: ['Mutui solo per gli investimenti', 'I Comuni possono indebitarsi solo per pagare investimenti, con un piano per restituire i soldi.', 'Costituzione, art. 119', `${N}costituzione:1947-12-27~art119`],
  limite: ['Il tetto agli interessi', 'Un nuovo mutuo è possibile solo se gli interessi di tutti i prestiti non superano il 10% delle entrate correnti del penultimo anno.', 'TUEL, art. 204 comma 1', `${TUEL}204`],
  gestione: ['L\'opera poi va gestita', 'Quando approva un investimento, il Comune deve coprire anche le spese in più che porterà negli anni dopo.', 'TUEL, art. 200 comma 1', `${TUEL}200`],
  investimenti: ['I soldi per le opere restano alle opere', 'Contributi per opere, vendite di immobili e mutui pagano solo investimenti: non la spesa di ogni giorno.', 'TUEL, art. 199 comma 1-bis', `${TUEL}199`],
  avanzo: ['L\'avanzo si usa una volta sola', 'La parte libera dell\'avanzo paga prima i debiti fuori bilancio e gli squilibri. Poi può pagare investimenti, spese correnti non permanenti o l\'estinzione di vecchi prestiti.', 'TUEL, art. 187 comma 2', `${TUEL}187`],
  fcde: ['Il fondo per i crediti dubbi', 'Se il Comune sa che una parte di tributi e multe non verrà incassata, deve accantonarla. Quei soldi non si possono spendere.', 'TUEL, art. 167', `${TUEL}167`],
  urgenza: ['Somma urgenza', 'Se un evento eccezionale o imprevedibile mette in pericolo le persone, i lavori partono subito. Poi il Consiglio riconosce la spesa e trova la copertura.', 'TUEL, art. 191 comma 3', `${TUEL}191`],
  debiti: ['Debiti fuori bilancio', 'Se un giudice condanna il Comune a pagare, il Consiglio riconosce il debito e deve trovare i soldi.', 'TUEL, art. 194', `${TUEL}194`],
  equilibri: ['Il controllo di luglio', 'Almeno una volta l\'anno, entro il 31 luglio, il Consiglio controlla che i conti tengano. Se non tengono, deve correggerli.', 'TUEL, art. 193', `${TUEL}193`],
  disavanzo: ['Il disavanzo si ripiana', 'Il buco si copre subito, o negli anni del bilancio di previsione con un piano di rientro, mai oltre la fine del mandato.', 'TUEL, art. 188 comma 1', `${TUEL}188`],
  riequilibrio: ['Piano di riequilibrio', 'Se gli squilibri sono strutturali e le misure normali non bastano, il Comune può chiedere un piano di rientro da 4 a 20 anni.', 'TUEL, art. 243-bis', `${TUEL}243bis`],
  dissesto: ['Dissesto', 'C\'è dissesto se il Comune non può garantire i servizi indispensabili, o se ha debiti che non riesce a pagare in nessuno dei modi previsti.', 'TUEL, art. 244', `${TUEL}244`],
  rendiconto: ['Il rendiconto', 'Entro il 30 aprile il Consiglio approva i conti dell\'anno prima: lì si vede se c\'è un avanzo.', 'TUEL, art. 227 comma 2', `${TUEL}227`],
  missioni: ['Missioni e programmi', 'La spesa di tutti i Comuni è divisa nelle stesse missioni: per questo si possono confrontare.', 'D.lgs. 118/2011, art. 14', `${N}decreto.legislativo:2011-06-23;118~art14`],
  multe: ['Le multe hanno un vincolo', 'Metà dei soldi delle multe stradali va a segnaletica, controlli e sicurezza delle strade.', 'Codice della strada, art. 208 comma 4', `${N}decreto.legislativo:1992-04-30;285~art208`],
  oneri: ['I soldi dei permessi di costruire', 'Quello che il Comune incassa dai permessi di costruire serve a finanziare investimenti.', 'TUEL, art. 199 comma 1 lettera c', `${TUEL}199`],
  vincolati: ['Contributi con destinazione', 'Se un contributo arriva per uno scopo preciso, si spende solo per quello. Se avanza, resta vincolato.', 'TUEL, art. 187 comma 3-ter', `${TUEL}187`],
  sostegno: ['L\'assistenza a scuola è un obbligo', 'Gli enti locali devono fornire l\'assistenza per l\'autonomia e la comunicazione agli alunni con disabilità fisiche o sensoriali.', 'Legge 104/1992, art. 13 comma 3', `${N}legge:1992-02-05;104~art13`],
  contratto: ['Gli aumenti del contratto nazionale', 'Per i dipendenti dei Comuni gli aumenti del contratto nazionale li paga il bilancio del Comune.', 'D.lgs. 165/2001, art. 48 comma 2', `${N}decreto.legislativo:2001-03-30;165~art48`],
  mandato: ['Cinque anni', 'Il sindaco e il Consiglio comunale restano in carica cinque anni.', 'TUEL, art. 51 comma 1', `${TUEL}51`],
  relazione: ['La relazione di fine mandato', 'Prima della scadenza il sindaco firma una relazione con i conti e le cose fatte, e la pubblica sul sito del Comune.', 'D.lgs. 149/2011, art. 4', `${N}decreto.legislativo:2011-09-06;149~art4`],
};

/** Le missioni usate dal gioco, con i nomi del «Bilancio del mio Comune». */
export const MISSIONI = {
  '01': 'Uffici e amministrazione', '03': 'Polizia locale', '04': 'Scuola', '05': 'Cultura', '06': 'Sport e giovani', '08': 'Urbanistica e case',
  '09': 'Ambiente, rifiuti e acqua', 10: 'Strade e trasporti', 11: 'Protezione civile', 12: 'Servizi sociali e famiglie', 50: 'Rate dei mutui',
};

/** I tre tipi di spesa. */
export const TIPI = {
  inv: { nome: 'Opera', spiega: 'investimento: si paga una volta e resta' },
  ric: { nome: 'Ogni anno', spiega: 'spesa corrente che torna tutti gli anni' },
  una: { nome: 'Una volta', spiega: 'spesa corrente non permanente' },
};

// costo: euro per abitante (per le spese «ric»: all'anno). m, s, f: effetto su manutenzione, servizi, fiducia.
// gestione / risparmio: spesa corrente in più o in meno ogni anno, dall'anno dopo.
// rinvio: «peggiora» torna e costa di più, poi diventa un'urgenza; «torna» si ripresenta uguale; «perde» l'occasione sfuma; «passa» non torna.
// rf: fiducia persa se rinvii. tema: può usare un contributo vincolato.
export const RICHIESTE = [
  { id: 'frana', e: '⛰️', t: 'Frana sulla strada comunale', x: 'Si passa su una corsia sola.', tipo: 'inv', mis: '10', costo: 34, m: 11, s: 2, f: 3, rinvio: 'peggiora', rf: 5, tema: 'strade' },
  { id: 'buche', e: '🕳️', t: 'Rifare l\'asfalto in via Roma', x: 'Le buche hanno ormai un nome proprio.', tipo: 'inv', mis: '10', costo: 18, m: 8, s: 0, f: 4, rinvio: 'peggiora', rf: 4, tema: 'strade' },
  { id: 'tetto', e: '🏫', t: 'Il tetto della scuola elementare', x: 'Quando piove, lezione con i secchi.', tipo: 'inv', mis: '04', costo: 27, m: 10, s: 3, f: 3, rinvio: 'peggiora', rf: 5, tema: 'scuola' },
  { id: 'ponte', e: '🌉', t: 'Il ponte sul torrente', x: 'L\'ultima verifica chiede di rinforzarlo.', tipo: 'inv', mis: '10', costo: 32, m: 12, s: 0, f: 2, rinvio: 'peggiora', rf: 3, tema: 'strade' },
  { id: 'fosso', e: '🌊', t: 'Il fosso che allaga la piazza', x: 'A ogni temporale l\'acqua entra nei negozi.', tipo: 'inv', mis: '09', costo: 22, m: 9, s: 1, f: 3, rinvio: 'peggiora', rf: 4 },
  { id: 'lampioni', e: '💡', t: 'Lampioni nuovi a led', x: 'Quelli nuovi consumano meno.', tipo: 'inv', mis: '10', costo: 21, risparmio: 2, m: 6, s: 2, f: 3, rinvio: 'torna', rf: 2, tema: 'strade' },
  { id: 'palestra', e: '🏀', t: 'La palestra della scuola media', x: 'Il pavimento si solleva.', tipo: 'inv', mis: '04', costo: 17, m: 7, s: 3, f: 2, rinvio: 'peggiora', rf: 3, tema: 'scuola' },
  { id: 'piscina', e: '🏊', t: 'La piscina perde', x: 'Dalla vasca se ne va acqua ogni giorno.', tipo: 'inv', mis: '06', costo: 24, m: 6, s: 5, f: 4, rinvio: 'peggiora', rf: 5 },
  { id: 'cimitero', e: '🧱', t: 'Il muro del cimitero', x: 'Si è inclinato, il geometra lo sorveglia.', tipo: 'inv', mis: '12', costo: 13, m: 6, s: 1, f: 2, rinvio: 'peggiora', rf: 2 },
  { id: 'rampe', e: '♿', t: 'Marciapiedi e rampe', x: 'Con una carrozzina si scende in strada.', tipo: 'inv', mis: '10', costo: 15, m: 5, s: 5, f: 3, rinvio: 'torna', rf: 3, tema: 'strade' },
  { id: 'giochi', e: '🛝', t: 'Il parco giochi', x: 'Due altalene su tre sono chiuse.', tipo: 'inv', mis: '09', costo: 9, m: 4, s: 2, f: 4, rinvio: 'torna', rf: 3 },
  { id: 'caldaia', e: '🔥', t: 'La caldaia del municipio', x: 'Ha trent\'anni e beve come venti.', tipo: 'inv', mis: '01', costo: 12, risparmio: 1.5, m: 5, s: 1, f: 0, rinvio: 'peggiora', rf: 0 },
  { id: 'nidobando', e: '🧸', t: 'Bando: un nido nuovo', x: 'Metti la tua quota. Poi va gestito.', tipo: 'inv', mis: '12', costo: 11, gestione: 5, m: 3, s: 12, f: 5, dopo: 2, rinvio: 'perde', rf: 3, bando: true },
  { id: 'scuolabando', e: '☀️', t: 'Bando: scuola che consuma meno', x: 'Infissi e pannelli, paga quasi tutto il contributo.', tipo: 'inv', mis: '04', costo: 9, risparmio: 2, m: 7, s: 2, f: 2, dopo: 2, rinvio: 'perde', rf: 2, bando: true, tema: 'scuola' },
  { id: 'piazzabando', e: '⛲', t: 'Bando: la piazza del mercato', x: 'Serve solo la quota del Comune.', tipo: 'inv', mis: '08', costo: 12, m: 6, s: 2, f: 6, dopo: 2, rinvio: 'perde', rf: 3, bando: true },
  { id: 'digitalebando', e: '💻', t: 'Bando: certificati online', x: 'Meno file, più un canone ogni anno.', tipo: 'inv', mis: '01', costo: 4, gestione: 1, m: 0, s: 6, f: 3, rinvio: 'perde', rf: 1, bando: true },

  { id: 'nido', e: '👶', t: 'Lista d\'attesa al nido', x: 'Quaranta famiglie in fila, venti posti possibili.', tipo: 'ric', mis: '12', costo: 6, m: 0, s: 10, f: 4, rinvio: 'torna', rf: 4 },
  { id: 'mensa', e: '🍝', t: 'La mensa anche alle medie', x: 'Oggi si mangia un panino nel corridoio.', tipo: 'ric', mis: '04', costo: 4, m: 0, s: 7, f: 3, rinvio: 'torna', rf: 3 },
  { id: 'scuolabus', e: '🚌', t: 'Lo scuolabus per la frazione', x: 'Dodici bambini, otto chilometri, nessun autobus.', tipo: 'ric', mis: '04', costo: 3, m: 0, s: 5, f: 3, rinvio: 'torna', rf: 3 },
  { id: 'anziani', e: '🧓', t: 'Anziani: assistenza a casa', x: 'Le ore sono finite a ottobre. Le richieste no.', tipo: 'ric', mis: '12', costo: 5, m: 0, s: 8, f: 4, rinvio: 'torna', rf: 4 },
  { id: 'geometra', e: '📐', t: 'Un tecnico in più', x: 'Le opere finiscono un semestre prima.', tipo: 'ric', mis: '01', costo: 4, m: 3, s: 2, f: 0, rinvio: 'torna', rf: 0, veloce: true },
  { id: 'vigile', e: '🚸', t: 'Un vigile in più', x: 'All\'uscita di scuola non c\'è nessuno.', tipo: 'ric', mis: '03', costo: 4, m: 0, s: 6, f: 3, rinvio: 'torna', rf: 2 },
  { id: 'biblioteca', e: '📚', t: 'Biblioteca aperta la sera', x: 'Gli studenti cercano un posto dopo le sei.', tipo: 'ric', mis: '05', costo: 2.5, m: 0, s: 4, f: 3, rinvio: 'torna', rf: 2 },
  { id: 'anagrafe', e: '⏳', t: 'Due mesi per la carta d\'identità', x: 'Un solo impiegato e un solo timbro.', tipo: 'ric', mis: '01', costo: 3, m: 0, s: 6, f: 4, rinvio: 'torna', rf: 4 },
  { id: 'programmata', e: '🔧', t: 'Manutenzione programmata', x: 'Si controlla prima che si rompa.', tipo: 'ric', mis: '10', costo: 4, m: 3, s: 0, f: 0, rinvio: 'torna', rf: 0, usura: 1.5 },
  { id: 'verde', e: '🌳', t: 'Cura degli alberi', x: 'Potature regolari, non dopo ogni ramo caduto.', tipo: 'ric', mis: '09', costo: 2.5, m: 4, s: 1, f: 2, rinvio: 'torna', rf: 1 },

  { id: 'luminarie', e: '✨', t: 'Luminarie e festa patronale', x: 'La banda ha già cominciato le prove.', tipo: 'una', mis: '05', costo: 2, m: 0, s: 1, f: 6, rinvio: 'passa', rf: 3 },
  { id: 'estate', e: '🎶', t: 'Il programma dell\'estate', x: 'O in piazza, o nel paese accanto.', tipo: 'una', mis: '05', costo: 3, m: 0, s: 3, f: 5, rinvio: 'passa', rf: 2 },
  { id: 'centri', e: '⛺', t: 'I centri estivi', x: 'La scuola chiude a giugno, gli uffici no.', tipo: 'una', mis: '12', costo: 3, m: 0, s: 5, f: 4, rinvio: 'passa', rf: 4 },
  { id: 'sport', e: '🤝', t: 'Un aiuto alle società sportive', x: 'Trecento ragazzi, e l\'affitto è raddoppiato.', tipo: 'una', mis: '06', costo: 2, m: 0, s: 3, f: 4, rinvio: 'passa', rf: 2 },
  { id: 'riscossione', e: '🧾', t: 'Recuperare i tributi non pagati', x: 'Si paga una volta, poi si incassa di più.', tipo: 'una', mis: '01', costo: 4, m: 0, s: 1, f: 0, fcde: -4, dopo: 2, rinvio: 'torna', rf: 0 },
  { id: 'vecchiomutuo', e: '🏦', t: 'Chiudere un vecchio mutuo', x: 'Se lo chiudi, la rata sparisce.', tipo: 'una', mis: '50', costo: 18, risparmio: 2.5, m: 0, s: 0, f: 0, rinvio: 'passa', rf: 0 },
];

/** Imprevisti: arrivano dal seme e non si possono rinviare. cura: con una manutenzione bassa costano di più. */
export const IMPREVISTI = [
  { id: 'sentenza', e: '📜', t: 'Una sentenza da pagare', x: 'Una caduta del 2019: paga il Comune.', tipo: 'una', mis: '01', costo: 10, m: 0, s: 0, f: -1, regola: 'debiti', cura: true },
  { id: 'bollette', e: '⚡', t: 'Bollette più alte del previsto', x: 'Scuole e lampioni costano di più.', tipo: 'una', mis: '01', costo: 9, m: 0, s: 0, f: 0, regola: 'equilibri' },
  { id: 'nubifragio', e: '⛈️', t: 'Nubifragio', x: 'Fango e rami ovunque.', tipo: 'una', mis: '11', costo: 13, m: -3, s: 0, f: 1, regola: 'urgenza', cura: true },
  { id: 'cornicione', e: '🚧', t: 'Cornicione pericolante', x: 'Sotto passa la gente.', tipo: 'inv', mis: '01', costo: 18, m: 3, s: 0, f: 1, regola: 'urgenza', cura: true },
  { id: 'sostegno', e: '🧩', t: 'Assistenza per due alunni con disabilità', x: 'Il servizio è un loro diritto.', tipo: 'ric', mis: '12', costo: 2.5, m: 0, s: 3, f: 2, regola: 'sostegno' },
  { id: 'contratto', e: '✍️', t: 'Rinnovo del contratto nazionale', x: 'Gli stipendi salgono, anche nel tuo Comune.', tipo: 'ric', mis: '01', costo: 2.5, m: 0, s: 1, f: 0, regola: 'contratto' },
];

/** Notizie che cambiano i conti da sole. c: spesa corrente, i: investimenti, vincolo: [tema, euro per abitante], fcde: accantonamento in più ogni anno. */
export const ENTRATE = [
  { id: 'oneri', e: '🏘️', t: 'Permessi di costruire', i: 12, regola: 'oneri' },
  { id: 'multe', e: '🚗', t: 'Multe, metà vincolata alle strade', c: 4, vincolo: ['strade', 4], regola: 'multe' },
  { id: 'incassi', e: '📉', t: 'Incassi bassi, cresce il fondo crediti dubbi', fcde: 2.5, regola: 'fcde' },
  { id: 'contributo', e: '🎒', t: 'Contributo solo per le scuole', vincolo: ['scuola', 10], regola: 'vincolati' },
];

export const PER_ID = Object.fromEntries([...RICHIESTE, ...IMPREVISTI].map((r) => [r.id, r]));
export const TEMI = { strade: 'strade', scuola: 'scuole' };

/** Comuni che non esistono. */
export const NOMI = ['Borgo Protocollo', 'Monte Timbro', 'Rocca Delibera', 'Valfascicolo', 'San Modulo al Colle', 'Pieve Scartoffia', 'Poggio Quietanza', 'Castel Marcabollo', 'Villa Ciclostile', 'Torre Faldone'];
