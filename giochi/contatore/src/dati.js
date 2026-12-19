// Non far saltare il contatore: gli elettrodomestici, gli sprechi e i limiti del contatore, ognuno con la sua fonte.
// Sono valori TIPICI: quelli veri stanno sulla targhetta dell'apparecchio e sul display del contatore.
// Fonti lette il 19/12/2026.
import { PREZZI } from './prezzi.js';

export { PREZZI };
export const VERIFICATO = '2026-12-19';

const RSE = 'https://www.ricercasistemaelettrico.enea.it/archivio-documenti/send/';
const UE = 'https://energy-efficient-products.ec.europa.eu/product-list/';
export const FONTI = {
  contatore: { titolo: 'E-Distribuzione, Guida tecnica del contatore Open Meter (GEMIS), «Cosa è previsto per quanto riguarda il prelievo di potenza?»', url: 'https://www.e-distribuzione.it/content/dam/e-distribuzione/documenti/open-meter/nuove-guide-open-meter/Guida_Tecnica_GEMIS.pdf' },
  potenza: { titolo: 'ARERA, Potenza del contatore: maggiore scelta e agevolazioni', url: 'https://www.arera.it/consumatori/potenza-del-contatore' },
  fasce: { titolo: 'ARERA, glossario della bolletta: fasce orarie', url: 'https://www.arera.it/bolletta/glossario-dei-termini/dettaglio/fasce-orarie' },
  tutela: { titolo: 'ARERA, condizioni economiche della maggior tutela, ottobre-dicembre 2026', url: 'https://www.arera.it/area-operatori/prezzi-e-tariffe' },
  offerte: { titolo: 'Portale Offerte (ARERA e Acquirente Unico), dati aperti', url: 'https://www.ilportaleofferte.it/portaleOfferte/it/open-data.page' },
  targa: { titolo: 'ENEA, report RdS/PAR2014/076: potenze di targa e consumi giornalieri di un appartamento standard (tabelle 1 e 2)', url: `${RSE}462-report-2014-progetto-c-2/5012-modello-di-valutazione-della-qualita-energetica-degli-edifici-integrati-con-sistemi-di-ba-e-fonti-rinnovabili-tramite-lutilizzo-di-specifici-indicatori.html` },
  bolletta: { titolo: 'ENEA, La scienza della bolletta (2026)', url: 'https://italiainclassea.enea.it/filesystemMedia/1/2026/02/e81c6d2096ae358ffc835c4fc3ce1405.pdf' },
  forno: { titolo: 'ENEA, Italia in classe A, glossario: il kilowattora', url: 'https://italiainclassea.enea.it/kdzenergy/glossario-edifici-pubblici' },
  clima: { titolo: 'ENEA, Raffrescamento: consigli d\'uso', url: 'https://www.efficienzaenergetica.enea.it/servizi-per/cittadini/interventi-di-efficienza-e-risparmio-energetico-nelle-abitazioni/impianti/raffrescamento/consigli-d-uso.html' },
  auto: { titolo: 'ENEA, rapporto RT/2023/14 sulla ricarica elettrica: presa Schuko', url: 'https://iris.enea.it/retrieve/b77f7e76-2711-4b1d-84fa-fe8c04e5fe36/RT-2023-14-ENEA.pdf' },
  aspirapolvere: { titolo: 'Commissione europea, aspirapolvere: massimo 900 W dal 2017', url: `${UE}vacuum-cleaners_en` },
  schermi: { titolo: 'Commissione europea, televisori e monitor: stand-by delle smart TV', url: `${UE}electronic-displays_en` },
  console: { titolo: 'Commissione europea, console per videogiochi', url: `${UE}games-consoles_en` },
  forni_ue: { titolo: 'Commissione europea, forni domestici: lo stand-by è sceso da 3,0 a 0,5 W', url: `${UE}domestic-ovens_en` },
  piani_ue: { titolo: 'Commissione europea, piani cottura: lo stand-by è sceso da 1,4 a 0,5 W', url: `${UE}hobs_en` },
  kwh: { titolo: 'ENEA, Ogni chilowattora conta (II edizione)', url: 'https://www.efficienzaenergetica.enea.it/component/jdownloads/send/40%20-pubblicazioni/389-ognichilowattoracontaopuscolo.html' },
  sole: { titolo: 'ENEA, report RdS/PAR2015/203: energia prodotta mese per mese da un impianto al centro Casaccia, vicino a Roma', url: `${RSE}119-report-2015-progetto-c-5/3663-progettazione-e-gestione-di-sistemi-di-accumulo-integrati-in-impianti-fotovoltaici-per-usi-residenziali-e-commerciali.html` },
  batteria: { titolo: 'ENEA, report RdS/PAR2018/100: caso di studio con fotovoltaico da 3 kWp e batteria da 3 kW e 6 kWh', url: `${RSE}122-report-2018-progetto-c-5/3756-incentivi-e-norme-di-connessione-degli-impianti-fotovoltaici-con-accumulo-alla-rete-elettrica.html` },
};

/** Il contatore da 3 kW: 3,3 senza limiti di tempo, fino a 4 per tre ore, oltre scatta entro due minuti. */
export const CONTATORE = { impegnata: 3, disponibile: 3.3, tolleranza: 4, minutiTolleranza: 180, minutiOltre: 2 };

/** Il frigorifero è sempre acceso: 0,77 kWh al giorno (ENEA), cioè 32 W in media. */
export const FRIGO = { kw: 0.77 / 24, fonte: 'targa' };

/**
 * Gli elettrodomestici che accendi tu. `fasi`: [minuti, kW] di un ciclo intero (per gli altri la potenza è costante).
 * La lavatrice e la lavastoviglie tirano tanto solo quando scaldano l'acqua: la potenza è quella di targa, la durata
 * del riscaldamento è scelta perché il ciclo consumi i kWh indicati da ENEA.
 */
export const APPARECCHI = {
  b: { id: 'boiler', nome: 'Scaldabagno', il: 'lo scaldabagno', emoji: '🛁', kw: 1.2, fonte: 'targa', nota: 'Boiler da 80 litri: 1.200 W, da 3,0 kWh al giorno d\'estate a 3,6 d\'inverno.' },
  l: { id: 'lavatrice', nome: 'Lavatrice', il: 'la lavatrice', emoji: '🧺', kw: 2.3, fasi: [[20, 2.3], [70, 0.122]], fonte: 'targa', nota: '2.300 W di targa, 0,91 kWh al giorno. Tira forte solo mentre scalda l\'acqua, all\'inizio.' },
  p: { id: 'lavastoviglie', nome: 'Lavastoviglie', il: 'la lavastoviglie', emoji: '🍽️', kw: 2.4, fasi: [[18, 2.4], [45, 0.1], [15, 2.4], [32, 0.181]], fonte: 'targa', nota: '2.400 W di targa, 1,49 kWh al giorno. Scalda due volte: per lavare e per l\'ultimo risciacquo.' },
  f: { id: 'forno', nome: 'Forno', il: 'il forno', emoji: '🥘', kw: 1.4, fonte: 'forno', nota: '1,4 kW in media: un\'ora di forno, 1,4 kWh.' },
  a: { id: 'aspirapolvere', nome: 'Aspirapolvere', il: 'l\'aspirapolvere', emoji: '🧹', kw: 0.9, fonte: 'aspirapolvere', nota: '900 W è il massimo permesso nell\'Unione europea dal 2017.' },
  c: { id: 'clima', nome: 'Condizionatore', il: 'il condizionatore', emoji: '❄️', kw: 0.9, fonte: 'clima', nota: 'Circa 0,9 kW per una camera. Con l\'inverter poi scende: il gioco tiene 0,9 per semplicità.' },
  e: { id: 'auto', nome: 'Auto elettrica', il: 'la ricarica dell\'auto', emoji: '🚗', kw: 2.3, fonte: 'auto', nota: 'Dalla presa di casa: 10 A, al massimo 2,3 kW.' },
};

/** Quello che gli altri accendono da soli: tu non puoi spegnerlo, puoi solo fargli posto. */
export const DASOLI = {
  phon: { nome: 'Phon', emoji: '💨', kw: 2.0, minuti: 10, fonte: 'bolletta', nota: '2.000 W per 10 minuti: circa 0,3 kWh.' },
  aspira: { nome: 'Aspirapolvere', emoji: '🧹', kw: 0.9, minuti: 25, fonte: 'aspirapolvere', nota: 'Al massimo 900 W.' },
};

/** Gli sprechi da scovare. `luogo` è dove si accende la spia nella casa; `standby` = si vede solo un puntino. */
export const SPRECHI = {
  tv: { luogo: 'sog', nome: 'TV accesa e nessuno la guarda', emoji: '📺', kw: 0.1, standby: false, fonte: 'bolletta', nota: 'Un televisore da 100 W acceso per 5 ore consuma 0,5 kWh.' },
  tvsb: { luogo: 'sog', nome: 'Smart TV in stand-by', emoji: '📺', kw: 0.0064, standby: true, fonte: 'schermi', nota: 'Media delle smart TV del 2015: 6,4 W. Le nuove scendono verso 4 W.' },
  camera: { luogo: 'cam', nome: 'TV della camera accesa per nessuno', emoji: '📺', kw: 0.1, standby: false, fonte: 'bolletta', nota: 'Un televisore da 100 W.' },
  console: { luogo: 'con', nome: 'Console accesa e nessuno gioca', emoji: '🎮', kw: 0.072, standby: false, fonte: 'console', nota: 'Potenza media delle console vendute nel 2020: 72 W.' },
  pc: { luogo: 'pc', nome: 'Computer in stand-by', emoji: '💻', kw: 0.0034, standby: true, fonte: 'kwh', nota: 'Oltre 30 kWh l\'anno: in media 3,4 W.' },
  forno: { luogo: 'orf', nome: 'Orologio del vecchio forno', emoji: '🕛', kw: 0.003, standby: true, fonte: 'forni_ue', nota: '3 W nei forni di una volta, 0,5 W in quelli nuovi.' },
  piano: { luogo: 'pia', nome: 'Piano cottura in stand-by', emoji: '♨️', kw: 0.0014, standby: true, fonte: 'piani_ue', nota: '1,4 W nei vecchi piani elettrici, 0,5 W nei nuovi.' },
};

/**
 * Il fotovoltaico da 3 kWp in un giorno di giugno. Picco: 3 kW tolte le perdite dei pannelli (15%) e dell'inverter
 * (rendimento 95%), come nel calcolo ENEA. In media a giugno quell'impianto dà 14,6 kWh al giorno (1.314 kWh al mese
 * per 9 kW), a dicembre 6,6. La forma della curva e le nuvole sono del gioco.
 */
export const SOLE = { kwp: 3, picco: 3 * 0.85 * 0.95, giugno: 1314 / 30 / 3, dicembre: 615 / 31 / 3, fonte: 'sole' };
export const BATTERIA = { kwh: 6, kw: 3, fonte: 'batteria' };
