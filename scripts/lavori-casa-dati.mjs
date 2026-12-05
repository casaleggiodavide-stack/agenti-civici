// Prepara lavori-casa/dati/fonti.json dalle fonti scritte in lavori-casa/src/regole.js,
// con quello che è stato controllato su ciascun testo e lo stato dei robots.txt.
//
// Uso: node scripts/lavori-casa-dati.mjs
//
// Le norme si rileggono a mano (o con ~/dati-civici/lavori-casa/leggi.py, che scarica da
// Normattiva un articolo vigente a una data: python3 -I -B leggi.py <urn> <file> [AAAA-MM-GG]).
// Copie di lavoro in ~/dati-civici/lavori-casa/norme, fuori dal repository.
// Quando una norma cambia: aggiornare regole.js (FONTI, VERIFICATO e le regole), le note
// qui sotto, poi rilanciare questo script e i test (node --test lavori-casa/test/*.test.js).

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FONTI, VERIFICATO } from '../lavori-casa/src/regole.js';

const QUI = dirname(fileURLToPath(import.meta.url));
const USCITA = join(QUI, '..', 'lavori-casa', 'dati', 'fonti.json');

/** Cosa è stato controllato su ogni fonte, il 5/12/2026. */
const CONTROLLATO = {
  dl63_16: 'Testo vigente al 5/12/2026, comma 1: 36% (2025-2026) e 30% (2027), elevati al 50% (2025-2026) e 36% (2027) per i titolari di proprietà o diritto reale sull\'abitazione principale; 96.000 euro per unità; escluse le caldaie uniche a combustibili fossili. Nella versione dal 1/1/2027 il comma 1 risulta abrogato dal d.lgs. 117/2026 (la disciplina passa nel nuovo testo unico).',
  dl63_16_sisma: 'Commi 1-bis (96.000 euro per unità per ciascun anno) e 1-septies.1 (aliquote fisse 2025-2027 come il comma 1).',
  dl63_16_mobili: 'Comma 2: spese 2022-2026, 50%, 5.000 euro per il 2024, 2025 e 2026; lavori iniziati dal 1° gennaio dell\'anno precedente; tetto al netto delle spese dell\'anno prima se i lavori proseguono; classi A forni, E lavatrici, lavasciugatrici e lavastoviglie, F frigoriferi e congelatori; dieci quote.',
  dl63_16_enea: 'Comma 2-bis: trasmissione telematica all\'ENEA delle informazioni sugli interventi alla loro conclusione (nessun termine in giorni nel testo).',
  dl63_14: 'Comma 3-quinquies: spese 2025-2027, escluse le caldaie uniche a combustibili fossili, 36% (2025-2026) e 30% (2027), elevati al 50% e 36% per l\'abitazione principale del titolare. Comma 2, lett. b: schermature solari fino a 60.000 euro di detrazione.',
  l296_344: 'Commi 344-347 (atto esportato da Normattiva): detrazione massima 100.000 euro (riqualificazione globale), 60.000 (strutture opache e finestre comprensive di infissi), 60.000 (pannelli solari), 30.000 (climatizzazione invernale).',
  tuir_16bis: 'Testo vigente: comma 1, lettere a)-l); comma 3-ter: 30% dal 1/1/2025 al 31/12/2033 (per il 2025-2027 vale il d.l. 63/2013, art. 16, c. 1); comma 4 prosecuzione dei lavori; comma 7 dieci quote.',
  tuir_16ter: 'Testo vigente, commi 1-6 e 5-bis (440 euro sopra 200.000 euro: solo oneri al 19%, partiti, polizze contro le calamità). Comma 5: contano le rate di spesa dell\'anno, escluse quelle di spese fino al 31/12/2024. Comma 6: reddito senza l\'abitazione principale.',
  l207: 'Comma 10 (introduce l\'art. 16-ter), comma 54 (art. 16-bis, c. 3-ter), comma 55 (d.l. 63/2013, artt. 14 e 16), comma 56 (superbonus, c. 8-bis.2). La pagina per comma di Normattiva è troncata per i programmi: i commi 54-56 sono stati riscontrati sul testo vigente degli articoli modificati.',
  l199: 'Art. 1, comma 22, testo letto: modifica il d.l. 63/2013, art. 14, c. 3-quinquies, art. 16, c. 1 e 1-septies.1 (il 2026 come il 2025) e c. 2 (mobili 2026). Comma 4: art. 16-ter, c. 5-bis.',
  dl34_119ter: 'Testo vigente: spese fino al 31/12/2025; solo scale, rampe, ascensori, servoscala e piattaforme elevatrici; 75%; 50.000 euro, 40.000 per unità (2-8 unità), 30.000 per unità (oltre 8); asseverazione sul DM 236/1989.',
  dl39_4bis: 'Comma 4: dieci quote per gli artt. 119 e 119-ter del d.l. 34/2020 e per l\'art. 16, commi da 1-bis a 1-septies, del d.l. 63/2013.',
  dl34_119: 'Commi 8-bis (65% nel 2025), 8-bis.2 (adempimenti al 15/10/2024), 8-ter.1 (110% nel 2026 nei crateri 2009 e 2016 di Abruzzo, Lazio, Marche e Umbria, con opzione dell\'art. 121).',
  dl11_2: 'Commi 1 e 1-bis: niente opzioni dal 17/2/2023; eccezioni per l\'art. 119-ter (condomini; persone fisiche sull\'abitazione principale con reddito di riferimento fino a 15.000 euro o con un familiare disabile).',
  l205_verde: 'Comma 12: anni 2021-2024, 36%, 5.000 euro per unità; nessuna proroga nel testo vigente.',
  dm41: 'Art. 1, comma 3: bonifico con causale, codice fiscale del beneficiario, partita IVA o codice fiscale di chi riceve.',
  dm_requisiti: 'Art. 6 letto sulla Gazzetta Ufficiale: lett. e) bonifico; f) fatture, consenso del proprietario, delibera e millesimi; g) invio all\'ENEA entro novanta giorni dalla fine dei lavori. Art. 3: limiti nell\'allegato B e massimali di costo.',
  dm37: 'Art. 7, comma 1: dichiarazione di conformità rilasciata dall\'impresa installatrice al termine dei lavori.',
  dichiarazione: 'Allegato, art. 68, comma 3: invio della precompilata entro il 30 settembre di ciascun anno.',
  testo_unico: 'Atto esportato da Normattiva (export parziale, fino all\'art. 238): art. 17 = ex art. 16-bis, art. 18 = ex art. 16-ter. Si applica dal 1/1/2027. Secondo la stampa specializzata ecobonus e aliquote temporanee stanno negli artt. 372 e 373: da controllare sul testo ufficiale.',
  enea: 'Pagina letta il 5/12/2026 (aggiornata il 30/6/2026): comunicazione per via telematica dei lavori terminati dal 2018; nessun termine in giorni nella pagina.',
  agenzia: 'Non letto: il sito risponde «Access Denied» ai programmi (anche su robots.txt) e il blocco è stato rispettato. Citato solo per la prassi su inquilini, familiari conviventi, pagamento dei mobili e dichiarazione sostitutiva di inizio lavori: da ricontrollare a mano.',
};

const mancanti = Object.keys(FONTI).filter((id) => !CONTROLLATO[id]);
if (mancanti.length) throw new Error(`Manca la nota di verifica per: ${mancanti.join(', ')}`);

const uscita = {
  verificato_il: VERIFICATO,
  nota: 'Norme lette sui testi vigenti al 5/12/2026 (parametro !vig=2026-12-05) su Normattiva e Gazzetta Ufficiale, con User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta e almeno un secondo di pausa. I testi normativi non sono coperti da diritto d\'autore (legge 633/1941, art. 5). Generato da scripts/lavori-casa-dati.mjs.',
  robots: {
    'www.normattiva.it': 'consentito tranne /ricerca/ e /mfr/ricerca/: lette solo pagine uri-res ed esporta',
    'www.gazzettaufficiale.it': 'nessun robots.txt (risponde 404): lette solo le pagine dell\'atto',
    'www.efficienzaenergetica.enea.it': 'consentito tranne indirizzi con «?» e cartelle di amministrazione: letta una pagina',
    'www.agenziaentrate.gov.it': 'bloccato ai programmi («Access Denied» anche su robots.txt): non letto, blocco rispettato',
  },
  fonti: Object.entries(FONTI).map(([id, f]) => ({ id, titolo: f.titolo, url: f.url, letto_il: VERIFICATO, controllato: CONTROLLATO[id] })),
  legge_bilancio_2027: {
    stato: 'Disegno di legge in discussione in Parlamento al 5/12/2026: nel calcolo nessuna regola nuova, solo l\'avvertenza.',
    cosa_propone: 'Secondo la stampa specializzata: 50% per l\'abitazione principale e 36% per gli altri immobili anche nel 2027; bonus mobili 2027 al 50% su 5.000 euro; nuovi tetti di spesa per l\'ecobonus e per le parti comuni.',
    notizie: [
      { titolo: 'Ingenio, «Bonus edilizi: la manovra conferma il 50% per la prima casa anche nel 2027»', url: 'https://www.ingenio-web.it/articoli/bonus-edilizi-la-manovra-conferma-il-50-per-la-prima-casa-anche-nel-2027/' },
      { titolo: 'Fiscal Focus, «Bonus casa 2027: detrazioni al 50% e al 36%, limiti di spesa e regole per mobili ed elettrodomestici»', url: 'https://www.fiscal-focus.it/informa/informa-piu/caf/bonus-casa-2027-detrazioni-al-50-e-al-36-limiti-di-spesa-e-regole-per-mobili-ed-elettrodomestici,3,189662' },
    ],
  },
  da_verificare_a_mano: [
    'Prassi dell\'Agenzia delle Entrate (sito bloccato ai programmi): familiare convivente (convivenza all\'inizio dei lavori), inquilini e comodatari, pagamento dei mobili con carta, dichiarazione sostitutiva di inizio lavori.',
    'Sismabonus: se il tetto di 96.000 euro per unità e per anno si somma a quello della ristrutturazione (lo strumento li tiene separati, come nel testo dei commi 1 e 1-bis).',
    'Ecobonus sulle parti comuni: i tetti di detrazione valgono per l\'edificio; lo strumento li applica alla quota indicata e lo dice.',
    'Numerazione degli articoli del d.lgs. 117/2026 per ecobonus e aliquote temporanee (artt. 372-373 secondo la stampa).',
    'Testo finale della legge di bilancio 2027, appena pubblicata in Gazzetta.',
  ],
};

writeFileSync(USCITA, JSON.stringify(uscita, null, 1) + '\n');
console.log(`${uscita.fonti.length} fonti scritte in lavori-casa/dati/fonti.json`);
