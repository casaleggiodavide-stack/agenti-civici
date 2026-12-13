// Prepara comprare-casa/dati/fonti.json dalle fonti scritte in comprare-casa/src/regole.js, con quello
// che è stato controllato su ciascun testo e lo stato dei robots.txt.
//
// Uso: node scripts/comprare-casa-dati.mjs
//
// Le norme si rileggono con gli script in ~/dati-civici/comprare-casa/script (fuori dal repository):
//   python3 -I -B carica.py <sigla> '<urn>' <flagTipoArticolo> <idArticolo> [sottoarticolo] [versioni]
//       un articolo o un allegato (tariffa, tabella) con le sue ultime versioni e le date di vigenza
//   python3 -I -B esporta.py <sigla> '<urn>'      l'atto completo (per le leggi di bilancio, commi lunghi)
//   python3 -I -B leggi_norme.py <sigla> '<urn>' <articoli…>   articoli del codice civile
// Copie dei testi letti in ~/dati-civici/comprare-casa/norme, pagine Consap in ~/dati-civici/comprare-casa/consap.
// Quando una norma cambia: aggiornare regole.js (FONTI, REGOLE, VERIFICATO), le note qui sotto, poi
// rilanciare questo script e i test (node --test comprare-casa/test/*.test.js).

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FONTI, VERIFICATO } from '../comprare-casa/src/regole.js';

const QUI = dirname(fileURLToPath(import.meta.url));
const USCITA = join(QUI, '..', 'comprare-casa', 'dati', 'fonti.json');

/** Cosa è stato controllato su ogni fonte, il 13/12/2026. */
const CONTROLLATO = {
  registro: 'Tariffa parte I, art. 1, versione in vigore dal 1/1/2025 al 31/12/2026: 9% in generale, 2% per le case di abitazione escluse A1, A8 e A9 con le condizioni della nota II-bis. Dal 1/1/2027 l\'articolo è abrogato dal d.lgs. 123/2025 (come modificato dal d.l. 200/2025) e lo stesso testo è nell\'Allegato 1, Tariffa parte I, art. 1 del testo unico.',
  nota2bis: 'Nota II-bis, comma 1, lettere a) (residenza o attività nel Comune, o trasferimento entro diciotto mesi da dichiarare nell\'atto; caso dell\'estero), b) (nessuna altra casa nel Comune, da soli o in comunione con il coniuge), c) (nessuna casa agevolata in Italia, neanche per quote); comma 3 (pertinenze: una per categoria C/2, C/6, C/7).',
  decadenza: 'Nota II-bis, comma 4: dichiarazione mendace o vendita/donazione entro cinque anni: imposte ordinarie, sovrattassa del 30% e interessi; per l\'IVA differenza e sanzione del 30%; niente decadenza se entro un anno si compra un altro immobile da adibire ad abitazione principale.',
  vendita2anni: 'Legge 207/2024, art. 1, comma 116 (atto completo esportato da Normattiva): nella nota II-bis, comma 4-bis, «entro un anno» diventa «entro due anni». Testo vigente della nota letto: «entro due anni dalla data dell\'atto».',
  minimo: 'Art. 10, versione vigente fino al 31/12/2026: comma 2 (imposta non inferiore a 1.000 euro), comma 3 (esenzione da bollo, tributi speciali catastali e tasse ipotecarie; ipotecaria e catastale fisse di 50 euro). Dal 1/1/2027 i commi 2 e 3 sono abrogati e ripresi nell\'Allegato 1, Tariffa parte I, art. 1, commi 2 e 3 del d.lgs. 123/2025.',
  fisse200: 'Art. 26, comma 2 (copia letta il 5/12/2026 per eredita/, ricontrollata): le imposte fisse di registro, ipotecaria e catastale di 168 euro sono elevate a 200 euro dal 1/1/2014. L\'Allegato 2 del d.lgs. 123/2025 conferma 200 euro per i trasferimenti soggetti a IVA.',
  registroIva: 'Art. 40, comma 1, versione in vigore fino al 31/12/2026: imposta in misura fissa per gli atti soggetti a IVA, esclusi gli esenti dell\'art. 10, nn. 8), 8-bis) e 27-quinquies). Abrogato dal 1/1/2027 (testo unico d.lgs. 123/2025).',
  ipocatIva: 'Art. 10, versione in vigore fino al 31/12/2026: voltura in misura fissa per gli atti soggetti a IVA (importo aggiornato a 200 euro dal d.l. 104/2013). Abrogato dal 1/1/2027 e ripreso nell\'Allegato 2 del d.lgs. 123/2025 («misura fissa di euro 200,00 per i trasferimenti soggetti all\'imposta sul valore aggiunto»).',
  prezzoValore: 'Comma 497 (atto completo esportato da Normattiva): cessioni a persone fisiche che non agiscono nell\'esercizio di attività commerciali, artistiche o professionali, di immobili abitativi e pertinenze; su richiesta dell\'acquirente al notaio la base imponibile è il valore dell\'art. 52, commi 4 e 5, del d.P.R. 131/1986; obbligo di indicare il corrispettivo; onorari notarili ridotti del 30%. Comma 498: occultamento del prezzo, sanzione dal 50 al 100%.',
  valoreCatastale: 'Moltiplicatori e rivalutazione del 5% presi dalla funzione valoreCatastale di eredita/ (eredita/dati/fonti.json, letti il 5/12/2026): 110 prima casa, 120 abitazioni e pertinenze dei gruppi A e C. Art. 52 del d.P.R. 131/1986: versione vigente fino al 31/12/2026; versione in vigore dal 3/10/2024 al 31/12/2026, commi 4 (moltiplicatore 100, poi aggiornato) e 5 (modifica dei moltiplicatori con decreto); nella versione dal 1/1/2027 risulta «abrogato dal d.lgs. 5 agosto 2026, n. 141»: dove passa la regola dal 2027 va controllato a mano.',
  ivaEsente: 'Art. 10, primo comma, n. 8-bis, versione in vigore dal 13/12/2025 al 31/12/2026: vendita di fabbricati abitativi esente, salvo impresa costruttrice o che ha ristrutturato entro cinque anni dalla fine dei lavori, o opzione per l\'imposizione nell\'atto. Dal 1/1/2027: d.lgs. 10/2026, art. 37, comma 1, lettera i).',
  iva4: 'Tabella A, parte II, n. 21 (versione in vigore dal 13/12/2025 al 31/12/2026): case di abitazione escluse A1, A8 e A9 con le condizioni della nota II-bis. Dal 1/1/2027: d.lgs. 10/2026, Tabella A, parte II, n. 19, stesso testo con rinvio alla nota I del d.lgs. 123/2025.',
  iva10: 'Tabella A, parte III, n. 127-undecies: case di abitazione non di lusso secondo il d.m. 2 agosto 1969, quando non c\'è la prima casa. Dal 1/1/2027: d.lgs. 10/2026, Tabella A, parte III, n. 114, che usa le categorie catastali (escluse A1, A8, A9) al posto dei criteri del d.m. 1969. Aliquota ordinaria del 22% per le altre.',
  credito: 'Art. 7, commi 1 e 2, versione in vigore fino al 31/12/2026 (letta la versione dal 1/1/2027, che li abroga): credito pari all\'imposta di registro o IVA pagata sul primo acquisto agevolato, non oltre quella dovuta sul nuovo, per chi ricompra entro un anno dalla vendita; uso in diminuzione del registro dell\'atto, delle imposte degli atti successivi, dell\'IRPEF o in compensazione; niente rimborsi. Dal 1/1/2027 nella nota I, commi 7 e 8, dell\'Allegato 1 del d.lgs. 123/2025 (testo letto, stesso contenuto).',
  under36: 'Art. 64, versione in vigore dal 1/1/2025: commi 6-8 (esenzione da registro, ipotecaria e catastale, credito pari all\'IVA, esenzione dall\'imposta sostitutiva sul mutuo, con ISEE fino a 40.000 euro), comma 9 (atti stipulati fino al 31 dicembre 2023). Note di aggiornamento lette: d.l. 215/2023, art. 3, comma 12-terdecies (preliminare registrato entro il 2023 e rogito entro il 31/12/2024). Nessuna proroga successiva tra gli atti che modificano l\'articolo.',
  sostitutiva: 'Art. 18, versione in vigore dal 1/1/2008 (nessuna versione nuova dal 2027): 0,25% per i finanziamenti a medio e lungo termine; 2% se il finanziamento non riguarda la prima casa e le pertinenze, o se manca la dichiarazione nell\'atto di mutuo.',
  fondo: 'Comma 48, lettera c) (atto completo esportato): garanzia fino al 50% della quota capitale per acquisto (e ristrutturazione con efficienza energetica) dell\'abitazione principale, «esclusivamente» per giovani coppie, nuclei monogenitoriali con figli minori, conduttori di alloggi IACP, giovani che non hanno compiuto 36 anni («esclusivamente» dalla legge 207/2024, art. 1, comma 115).',
  fondo80: 'D.l. 73/2021, art. 64, comma 3: categorie prioritarie con ISEE fino a 40.000 euro e finanziamento oltre l\'80% del prezzo comprensivo degli oneri accessori: garanzia all\'80%. Legge 207/2024, art. 1, comma 112: termine differito al 31 dicembre 2027 (primo e secondo periodo). Il sito Consap indica fino al 31/12/2027 anche la garanzia elevata con TEG oltre il TEGM.',
  fondoNumerose: 'Legge 213/2023, art. 1, comma 9 (nuclei con 3, 4, 5 o più figli sotto i 21 anni e ISEE fino a 40.000, 45.000, 50.000 euro) e comma 10 (garanzia all\'80%, 85%, 90% con finanziamento oltre l\'80%). Legge 207/2024, art. 1, comma 113: commi 9-13 applicati fino al 31 dicembre 2027.',
  fondoDisabili: 'Art. 4-bis inserito dalla legge di conversione 116/2026 (atto completo esportato): dal trentesimo giorno dopo l\'entrata in vigore della conversione (il sito Consap: dal 3 agosto 2026) persone con disabilità permanente (legge 104/1992, art. 3, comma 3) e componenti del nucleo con un figlio o fratello convivente da almeno due anni con quella disabilità; garanzia al 50%, all\'80% con ISEE fino a 40.000 euro.',
  consap: 'Pagine fondo-prima-casa (aggiornata il 23/10/2026), /faq (28/5/2026) e /normativa (28/7/2026), lette il 13/12/2026: mutuo fino a 250.000 euro; nessun altro immobile abitativo, anche all\'estero (salvo quelli ereditati in uso gratuito a genitori o fratelli); categorie ammesse comprese le famiglie numerose e, dal 3/8/2026, le persone con disabilità; esclusi A/1, A/8, A/9 e immobili di lusso; domanda alla banca aderente.',
  interessi: 'Art. 15, versione in vigore dal 1/1/2025 al 31/12/2026: comma 1, lettera b) (19% degli interessi dei mutui ipotecari per l\'abitazione principale entro un anno dall\'acquisto, fino a 4.000 euro; acquisto nell\'anno prima o dopo il mutuo); comma 3-quater (lettere a e b per intero a qualunque reddito). Dal 1/1/2027 abrogato dal d.lgs. 117/2026 e ripreso nell\'art. 14 del testo unico (testo letto: «non superiore a euro 4.000»).',
  mediazione: 'Art. 15, comma 1, lettera b-bis): compensi agli intermediari immobiliari per l\'acquisto dell\'abitazione principale fino a 1.000 euro per annualità; comma 3-bis: la detrazione si riduce sopra 120.000 euro di reddito e si azzera a 240.000.',
  limite75: 'Art. 16-ter, comma 5 (copia letta il 5/12/2026 per lavori-casa/): escluse dal tetto solo le detrazioni dell\'art. 15, comma 1, lettere a) e b), per prestiti o mutui contratti fino al 31/12/2024.',
  provvigione: 'Art. 1755: provvigione da ciascuna delle parti se l\'affare è concluso per effetto dell\'intervento del mediatore; misura secondo patto, tariffe o usi, altrimenti il giudice secondo equità.',
  caparra: 'Art. 1385: caparra confirmatoria imputata al prezzo; inadempimento di chi l\'ha data: l\'altro recede e la trattiene; di chi l\'ha ricevuta: l\'altro recede ed esige il doppio; resta la scelta di chiedere esecuzione o risoluzione e danni.',
  caparraPen: 'Art. 1386: se è previsto il recesso, la caparra è solo corrispettivo del recesso; chi recede perde la caparra o restituisce il doppio.',
  trascrizione: 'Art. 2645-bis: trascrizione dei preliminari da atto pubblico o scrittura privata autenticata; prevalenza sulle trascrizioni e iscrizioni successive contro il venditore; effetti cessati se il definitivo non è trascritto entro un anno dalla data convenuta e comunque entro tre anni.',
  preliminare: 'Art. 13, comma 1, versione in vigore dal 3/10/2024 al 31/12/2026: registrazione entro trenta giorni dalla data dell\'atto formato in Italia. Tariffa parte I, art. 10 e nota (testo dal d.lgs. 139/2024, per gli atti dal 1/1/2025): imposta fissa (200 euro) e 0,5% sulla caparra confirmatoria e sugli acconti non soggetti a IVA, imputato all\'imposta del definitivo.',
  condominio: 'Art. 63, quarto e quinto comma: chi subentra è obbligato in solido per i contributi dell\'anno in corso e di quello precedente; chi cede resta obbligato finché non è trasmessa all\'amministratore copia autentica del titolo.',
  catastale: 'Art. 29, comma 1-bis, versione in vigore dal 24/6/2017: riferimento alle planimetrie e dichiarazione di conformità allo stato di fatto (o attestazione di un tecnico), a pena di nullità; il notaio verifica gli intestatari.',
  urbanistica: 'Art. 46, comma 1, versione in vigore dal 11/12/2016: nulli gli atti di trasferimento di edifici la cui costruzione è iniziata dopo il 17 marzo 1985 senza gli estremi del permesso di costruire o in sanatoria (per gli edifici precedenti vale l\'art. 40 della legge 47/1985).',
  ape: 'Art. 6, comma 3, versione in vigore dal 11/6/2020: clausola sulle informazioni e l\'APE nei contratti di compravendita, attestato allegato; sanzione da 3.000 a 18.000 euro in solido tra le parti.',
  tu2027: 'Art. 205 (versione modificata dal d.l. 200/2025): il testo unico si applica dal 1° gennaio 2027. Allegato 1, Tariffa parte I, art. 1 e nota I (letta: stessi requisiti, minimo 1.000 euro, ipotecaria e catastale 50 euro, vendita della vecchia casa entro due anni, credito d\'imposta nei commi 7-8). Allegato 2: 200 euro fissi con l\'IVA.',
  sanzioni2027: 'Art. 44-bis, comma 1: in caso di dichiarazione mendace o decadenza dalla nota I del d.lgs. 123/2025, sanzione del 30% delle imposte ordinarie (o della differenza di IVA); comma 2: 30% della differenza di imposta sostitutiva sul mutuo.',
  iva2027: 'Atto completo esportato da Normattiva: art. 37, comma 1, lettera i) (ex art. 10, n. 8-bis); Tabella A, parte II, n. 19 (4% prima casa) e parte III, n. 114 (10%, case escluse A1, A8, A9). La Tabella A del d.P.R. 633/1972 risulta abrogata dal 1/1/2027.',
  irpef2027: 'Copia del testo unico letta il 5/12/2026 per lavori-casa/: art. 14 «Detrazione per oneri», comma 1, lettera b) interessi fino a euro 4.000 e lettera sui compensi di intermediazione immobiliare. Il TUIR, art. 15, risulta abrogato dal d.lgs. 117/2026 dal 1/1/2027.',
  agenzia: 'Non letto: il sito risponde «Access Denied» ai programmi (anche su robots.txt) e il blocco è stato rispettato. Citato per la prassi da controllare a mano.',
};

const mancanti = Object.keys(FONTI).filter((id) => !CONTROLLATO[id]);
if (mancanti.length) throw new Error(`Manca la nota di verifica per: ${mancanti.join(', ')}`);

const uscita = {
  verificato_il: VERIFICATO,
  nota: 'Norme lette sui testi di Normattiva il 13/12/2026, con le date di vigenza di ogni versione (anche quelle dal 1/1/2027), con User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta e almeno un secondo di pausa. Pagine del Fondo prima casa lette sul sito Consap lo stesso giorno. I testi normativi non sono coperti da diritto d\'autore (legge 633/1941, art. 5). Generato da scripts/comprare-casa-dati.mjs.',
  robots: {
    'www.normattiva.it': 'consentito tranne /ricerca/ e /mfr/ricerca/: lette solo pagine uri-res, caricaArticolo ed esporta/attoCompleto',
    'www.consap.it': 'consentito tranne /risultato-della-ricerca/, /gdt/ e i PDF: lette tre pagine HTML del Fondo prima casa e la sitemap',
    'www.agenziaentrate.gov.it': 'bloccato ai programmi («Access Denied» anche su robots.txt): non letto, blocco rispettato',
  },
  fonti: Object.entries(FONTI).map(([id, f]) => ({ id, titolo: f.titolo, url: f.url, letto_il: VERIFICATO, controllato: CONTROLLATO[id] })),
  dal_2027: {
    stato: 'Dal 1° gennaio 2027 si applicano i testi unici d.lgs. 123/2025 (registro e altri tributi indiretti), d.lgs. 10/2026 (IVA) e d.lgs. 117/2026 (imposte sui redditi). Nei testi letti aliquote, minimi, importi fissi e termini della prima casa non cambiano; cambia il rinvio (nota I invece di nota II-bis) e, per l\'IVA al 10%, il criterio diventa la categoria catastale.',
  },
  legge_bilancio_2027: {
    stato: 'Disegno di legge in discussione in Parlamento al 13/12/2026: nel calcolo nessuna regola nuova, solo l\'avvertenza.',
  },
  da_verificare_a_mano: [
    'Prassi dell\'Agenzia delle Entrate (sito bloccato ai programmi): credito d\'imposta quando si compra prima di vendere; uso del credito rispetto al minimo di 1.000 euro; prezzo-valore quando vende un\'impresa senza IVA; decadenza per mancato trasferimento della residenza e cause di forza maggiore.',
    'Dove passa dal 2027 la regola sul valore catastale (art. 52, commi 4 e 5, d.P.R. 131/1986, abrogato dal d.lgs. 141/2026) e il rinvio del comma 497 della legge 266/2005 (prezzo-valore), che nel testo letto rimanda ancora al d.P.R. 131/1986.',
    'Fondo prima casa: decreto interministeriale 31/7/2014 e protocollo MEF-ABI (PDF non letti per il robots.txt di Consap); tetto di 250.000 euro preso dalla pagina Consap.',
    'Legge di bilancio 2027, appena pubblicata in Gazzetta: proroghe o modifiche del Fondo (oggi fino al 31/12/2027) e delle agevolazioni.',
  ],
};

writeFileSync(USCITA, JSON.stringify(uscita, null, 1) + '\n');
console.log(`${uscita.fonti.length} fonti scritte in comprare-casa/dati/fonti.json`);
