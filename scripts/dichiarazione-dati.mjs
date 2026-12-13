// Prepara dichiarazione/dati/fonti.json dalle fonti scritte in dichiarazione/src/regole.js,
// con quello che è stato controllato su ciascun testo e lo stato dei robots.txt.
//
// Uso: node scripts/dichiarazione-dati.mjs
//
// Le norme si scaricano con ~/dati-civici/dichiarazione/leggi.py (un articolo vigente a una data da
// Normattiva: python3 -I -B leggi.py <urn> <nome> [AAAA-MM-GG]); le copie di lavoro stanno in
// ~/dati-civici/dichiarazione/norme, fuori dal repository. Se ci sono, questo script controlla che
// ogni cifra usata dalle regole compaia davvero nel testo letto (CONTROLLI qui sotto) e si ferma
// se una manca. Quando una norma cambia: aggiornare regole.js (FONTI, SOGLIE, VERIFICATO e le
// regole), le note qui sotto, rilanciare questo script e i test (node --test dichiarazione/test/*.test.js).

import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { FONTI, VERIFICATO } from '../dichiarazione/src/regole.js';

const QUI = dirname(fileURLToPath(import.meta.url));
const USCITA = join(QUI, '..', 'dichiarazione', 'dati', 'fonti.json');
const NORME = join(homedir(), 'dati-civici', 'dichiarazione', 'norme');

/** Cosa è stato controllato su ogni fonte, il 13/12/2026. */
const CONTROLLATO = {
  tuir15: 'Testo vigente al 13/12/2026, comma 1: lett. b) 4.000 euro di interessi; b-bis) 1.000 euro; c) spese sanitarie (la franchigia nel testo è ancora in lire, 250 mila = 129,11 euro, come riportato in euro nel d.lgs. 117/2026, art. 14); c-bis) 550 euro oltre 129,11; d) 1.550 euro per decesso; e) università; e-bis) 1.000 euro per alunno; e-quater) 1.000 euro con reddito fino a 36.000; f) 530, 750 e 1.291,14 euro; f-bis) calamità; i-quinquies) 210 euro; i-sexies) 2.633 euro; i-septies) 2.100 euro con reddito fino a 40.000; i-octies) erogazioni alle scuole; i-decies) 250 euro. La misura del 19% nel testo di Normattiva resta «22 per cento» (modificata da norme non testuali): il 19% è quello riportato dal d.lgs. 117/2026, art. 14, comma 1, che cita il d.l. 669/1996, art. 1, comma 4.',
  tuir15_familiari: 'Comma 2: lettere c), e), e-bis), e-ter), e-quater), f), i-quinquies), i-sexies) e i-decies) anche per le persone dell\'art. 12 nelle condizioni del comma 2; i-septies) anche per i familiari non a carico.',
  tuir15_120: 'Commi 3-bis (intero fino a 120.000, poi (240.000 − reddito) / 120.000), 3-ter (reddito senza l\'abitazione principale), 3-quater (esclusi interessi del mutuo, lett. a, b e comma 1-ter, e spese sanitarie). L\'asilo nido è in una legge a parte e il d.lgs. 117/2026, art. 14, comma 10, lo lascia fuori dalla riduzione.',
  tuir16ter: 'Testo vigente, commi 1-6: base 14.000 euro (75.000-100.000) o 8.000 euro; coefficienti 0,50, 0,70, 0,85, 1 (più di due figli o un figlio con disabilità); esclusi spese sanitarie, start-up e PMI innovative; contano le rate di spesa; esclusi interessi di mutui e premi di polizze fino al 31/12/2024 e rate di spese edilizie fino al 31/12/2024.',
  tuir16ter_440: 'Comma 5-bis inserito dalla legge 199/2025, art. 1, comma 4 (letto): oltre 200.000 euro −440 euro sulle detrazioni al 19% (tranne le sanitarie), sulle erogazioni ai partiti e sui premi contro le calamità del d.l. 34/2020, dopo i commi 1-5 e l\'art. 15, c. 3-bis. La legge non indica da quale anno: lo strumento lo applica dalle spese del 2026.',
  tuir16: 'Commi 01, 1, 1-bis, 1-ter, 1-quater, 1-quinquies, 1-sexies. I commi 1 e 1-bis hanno ancora gli importi in lire (960.000 e 480.000; 1.920.000 e 960.000; soglie 30 e 60 milioni), riportati in euro (495,80 e 247,90; 991,60 e 495,80; 15.493,71 e 30.987,41) dal d.lgs. 117/2026, art. 16.',
  tuir10: 'Comma 1, lett. e-bis) previdenza complementare nei limiti del d.lgs. 252/2005; comma 2: contributi per gli addetti ai servizi domestici e all\'assistenza «fino all\'importo di lire 3.000.000», cioè 1.549,37 euro come riportato dal d.lgs. 117/2026, art. 10, comma 2.',
  tuir11: 'Comma 1: 23% fino a 28.000 euro, ((33 per cento)) oltre 28.000 e fino a 50.000 euro (legge 199/2025, art. 1, comma 3, che sostituisce «35 per cento»), 43% oltre 50.000.',
  tuir12: 'Comma 2: 2.840,51 euro, 4.000 per i figli fino a 24 anni. Comma 4-ter (d.lgs. 192/2025 e d.lgs. 148/2026, dal periodo d\'imposta in corso al 20/12/2025): per le norme che rinviano all\'art. 12 contano coniuge, figli e persone dell\'art. 433 c.c., queste ultime se conviventi o con assegni alimentari non da provvedimenti del giudice.',
  dlgs252: 'Art. 8, comma 4: 5.164,57 euro; «A decorrere dal periodo d\'imposta 2026, il limite di cui al primo periodo è innalzato a euro 5.300» (legge 199/2025); comunicazione dei contributi non dedotti entro il 31 dicembre dell\'anno successivo. Comma 5: familiari a carico.',
  asili: 'Legge 266/2005, art. 1, comma 335 (letto nell\'atto esportato da Normattiva): 632 euro per figlio, 19%, per le rette pagate dai genitori; la limitazione al 2005 è superata dalla legge 203/2008, art. 2, comma 6 (non letta da programma: riscontro nel d.lgs. 117/2026, art. 14, comma 1, lett. aa, che la riporta a regime).',
  tracciabile: 'Legge 160/2019, art. 1, commi 679 e 680 (letti nell\'atto esportato da Normattiva): 19% solo con versamento bancario o postale o altri sistemi tracciabili; esclusi medicinali, dispositivi medici e prestazioni di strutture pubbliche o accreditate.',
  ets: 'Art. 83, commi 1 e 2, testo vigente: 30% fino a 30.000 euro, 35% per le organizzazioni di volontariato, pagamento tracciabile; in alternativa deduzione nel limite del 10% del reddito complessivo; comma 4: niente cumulo.',
  scuola_1000: 'Legge 207/2024, art. 1, comma 13 (letto): «a 1.000 euro» al posto di 800 euro nell\'art. 15, c. 1, lett. e-bis.',
  dm164_13: 'Art. 13, comma 1, lett. a) e b): entro il 30 settembre al sostituto d\'imposta o al CAF.',
  dm164_14: 'Art. 14: integrativa al CAF «((entro il 25 ottobre))» per errori che non incidono sull\'imposta o che portano un rimborso o un minor debito.',
  precompilata: 'D.lgs. 141/2026, allegato, art. 66, commi 1 e 2 (30 aprile; 20 maggio dal 2026 per la precompilata non 730), art. 68, comma 3 (invio diretto entro il 30 settembre), art. 69 (controlli formali sugli oneri modificati), art. 368 (si applica dal 1° gennaio 2027).',
  senza_sostituto: 'D.lgs. 141/2026, art. 84, commi 1-3: 730 senza sostituto; dal 2024 anche in presenza di un sostituto; debito pagato con la delega di versamento.',
  dpr322: 'Art. 2, comma 1: telematica dal 15 aprile al 31 ottobre, su carta tramite le Poste dal 15 aprile al 30 giugno; comma 8: integrativa entro i termini dell\'art. 43 del DPR 600/1973. Il d.lgs. 141/2026, art. 75, lo lascia in vigore dal 2027.',
  accertamento: 'D.lgs. 141/2026, art. 293, comma 1 (fino al 2026: DPR 600/1973, art. 43, comma 1, letto): 31 dicembre del quinto anno successivo a quello di presentazione della dichiarazione.',
  proroga: 'D.l. 70/2011, art. 7, comma 2, lett. l), testo vigente: adempimenti verso le Agenzie fiscali che scadono di sabato o di giorno festivo prorogati al primo giorno lavorativo successivo. Abrogato dal d.lgs. 141/2026, art. 367, lett. zz): non è stato trovato l\'articolo che lo sostituisce, per questo dal 2027 lo strumento invita a inviare prima.',
  testo_unico: 'D.lgs. 117/2026: art. 377 «si applicano a decorrere dal 1° gennaio 2027»; art. 376, lett. e) abroga gli articoli da 1 a 191 del TUIR; art. 10 (oneri deducibili, 1.549,37 euro), art. 14 (detrazione per oneri, 19%, 129,11 euro, asili nido 632 euro, tracciabilità ai commi 2 e 3, riduzione oltre 120.000 ai commi 8-10), art. 16 (affitto), art. 18 (ex 16-ter).',
  agenzia: 'Non letto: il sito risponde «Access Denied» ai programmi, anche su robots.txt, e il blocco è stato rispettato. Citato solo per la prassi (marcatura CE dei dispositivi, prescrizione dei sussidi informatici, spese scolastiche comprese, certificato di non autosufficienza): da ricontrollare a mano.',
};

/** Le cifre che le regole usano, cercate nel testo letto: [file in norme/, frasi che devono esserci]. */
const CONTROLLI = {
  tuir15: ['tuir15.txt', ['c-bis) le spese veterinarie, fino all\'importo di euro 550, limitatamente alla parte che eccede euro 129,11', 'per importo non superiore a euro 1.550', '((a 1.000 euro))', 'per un importo non superiore a 210 euro', 'per un importo non superiore a 2.633 euro', 'per un importo non superiore a 2.100 euro', 'se il reddito complessivo non supera 40.000 euro', 'per un importo non superiore a 250 euro', 'per un importo non superiore a 4.000 euro', 'per un importo non superiore ad euro 1.000 per ciascuna annualità', 'euro 530', 'a euro 750', 'a euro 1.291,14', 'con reddito complessivo non superiore a 36.000 euro', 'f-bis) i premi per assicurazioni aventi per oggetto il rischio di eventi calamitosi']],
  tuir15_familiari: ['tuir15.txt', ['2. Per gli oneri indicati alle lettere c ), e), e-bis), e-ter), e-quater), f), i-quinquies), i-sexies) e i-decies) del comma 1 la detrazione spetta anche se sono stati sostenuti nell\'interesse delle persone indicate nell\'articolo 12', 'Per le spese di cui alla lettera i-septies)']],
  tuir15_120: ['tuir15.txt', ['3-bis. La detrazione di cui al presente articolo spetta', 'tra l\'importo di 240.000 euro, diminuito del reddito complessivo, e 120.000 euro', '3-quater. La detrazione compete per l\'intero importo']],
  tuir16ter: ['tuir16ter.txt', ['a) 14.000 euro', 'b) 8.000 euro', 'a) 0,50', 'b) 0,70', 'c) 0,85', 'd) 1, se nel nucleo familiare sono presenti più di due figli', 'mutui contratti fino al 31 dicembre 2024', 'contratti stipulati fino al 31 dicembre 2024', 'a) le spese sanitarie detraibili']],
  tuir16ter_440: ['l199_art1.txt', ['diminuito di un importo pari a 440 euro', 'fatta eccezione per le spese sanitarie']],
  tuir16: ['tuir16.txt', ['a) euro 300, se il reddito complessivo non supera euro 15.493,71', 'b) euro 150, se il reddito complessivo supera euro 15.493,71 ma non euro 30.987,41', 'pari a euro 991,60, ovvero, se superiore, pari al 20 per cento', 'limite massimo di euro 2.000', 'rapportate al periodo dell\'anno', '1-sexies.']],
  tuir10: ['tuir10.txt', ['e-bis) i contributi versati alle forme pensionistiche complementari', 'fino all\'importo di lire 3.000.000, i medesimi oneri versati per gli addetti ai servizi domestici']],
  tuir11: ['tuir11.txt', ['a) fino a 28.000 euro, 23 per cento', '((33 per cento))', 'c) oltre 50.000 euro, 43 per cento']],
  tuir12: ['tuir12.txt', ['non superiore a 2.840,51 euro', 'elevato a 4.000 euro', '4-ter. Quando le disposizioni fiscali fanno riferimento alle persone indicate nel presente articolo']],
  dlgs252: ['dlgs252_art8.txt', ['innalzato a euro 5.300', 'non superiore ad euro 5.164,57', 'entro il 31 dicembre dell\'anno successivo']],
  asili: ['akn_l266.txt', ['632 euro annui per ogni figlio ospitato negli stessi']],
  tracciabile: ['akn_l160.txt', ['679. Ai fini dell\'imposta sul reddito delle persone fisiche, la detrazione dall\'imposta lorda nella misura del 19 per cento', 'acquisto di medicinali e di dispositivi medici']],
  ets: ['dlgs117_art83.txt', ['pari al 30 per cento', 'elevato al 35 per cento', 'non superiore a 30.000 euro', 'nel limite del 10 per cento del reddito complessivo']],
  scuola_1000: ['l207_art1.txt', ['sono sostituite dalle seguenti: «a 1.000 euro»']],
  dm164_13: ['dm164_art13.txt', ['a) entro il 30 settembre', 'b) entro il 30 settembre']],
  dm164_14: ['dm164_art14.txt', ['((entro il 25 ottobre))']],
  precompilata: ['dlgs141_art66.txt', ['entro il 30 aprile di ciascun anno', 'entro il 20 maggio di ciascun anno']],
  senza_sostituto: ['dlgs141_art84.txt', ['anche in presenza di un sostituto d\'imposta tenuto a effettuare il conguaglio']],
  dpr322: ['dpr322_art2.txt', ['in via telematica tra il 15 aprile e il 31 ottobre', 'tra il 15 aprile ed il 30 giugno', '8. Salva l\'applicazione delle sanzioni']],
  accertamento: ['dlgs141_art293.txt', ['entro il 31 dicembre del quinto anno successivo a quello in cui è stata presentata la dichiarazione']],
  proroga: ['dl70_art7.txt', ['i cui termini scadono di sabato o di giorno festivo, sono prorogati al primo giorno lavorativo successivo']],
  testo_unico: ['tu117_art377.txt', ['si applicano a decorrere dal 1° gennaio 2027']],
};
/** Controlli in più sul nuovo testo unico (atto intero esportato) e sul TU 141. */
const CONTROLLI_EXTRA = [
  ['tu117_art14.txt', ['pari al 19 per cento', 'per la parte che eccede euro 129,11', 'euro 632 annui per ogni figlio', 'qualora il reddito complessivo non ecceda euro 120.000']],
  ['tu117_art376.txt', ['e) articoli da 1 a 191 del decreto del Presidente della Repubblica 22 dicembre 1986, n. 917']],
  ['akn_tu117.txt', ['fino all\'importo di euro 1.549,37, i medesimi oneri versati per gli addetti ai servizi domestici', 'b) euro 247,90, se il reddito complessivo supera euro 15.493,71 ma non euro 30.987,41']],
  ['dlgs141_art68.txt', ['entro il 30 settembre di ciascun anno']],
  ['dlgs141_art368.txt', ['si applicano a decorrere dal 1° gennaio 2027']],
  ['dlgs141_art367.txt', ['zz) articolo 7, comma 2, lettera l), del decreto-legge 13 maggio 2011, n. 70']],
  ['dpr600_art43.txt', ['entro il 31 dicembre del quinto anno successivo a quello in cui è stata presentata la dichiarazione']],
];

const mancanti = Object.keys(FONTI).filter((id) => !CONTROLLATO[id]);
if (mancanti.length) throw new Error(`Manca la nota di verifica per: ${mancanti.join(', ')}`);

// Controllo delle cifre sui testi letti, se le copie di lavoro ci sono.
const normalizza = (s) => s.replace(/\s+/g, ' ');
let controllati = 0;
const errori = [];
if (existsSync(NORME)) {
  for (const [file, frasi] of [...Object.values(CONTROLLI), ...CONTROLLI_EXTRA]) {
    const p = join(NORME, file);
    if (!existsSync(p)) { errori.push(`manca il file ${file}`); continue; }
    const t = normalizza(readFileSync(p, 'utf8'));
    for (const f of frasi) { controllati += 1; if (!t.includes(normalizza(f))) errori.push(`${file}: non trovo «${f}»`); }
  }
  if (errori.length) throw new Error(`Controllo delle norme fallito:\n${errori.join('\n')}`);
  console.log(`Controllate ${controllati} frasi sui testi in ${NORME}.`);
} else console.warn(`Copie delle norme non trovate in ${NORME}: scrivo fonti.json senza ricontrollare le cifre.`);

const uscita = {
  verificato_il: VERIFICATO,
  nota: 'Norme lette sui testi vigenti al 13/12/2026 (parametro !vig=2026-12-13) su Normattiva, con User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta e almeno un secondo di pausa; per le leggi di bilancio 2006 e 2020 l\'atto intero esportato in Akoma Ntoso. I testi normativi non sono coperti da diritto d\'autore (legge 633/1941, art. 5). Generato da scripts/dichiarazione-dati.mjs.',
  robots: {
    'www.normattiva.it': 'robots.txt letto il 13/12/2026: consentito tutto tranne /ricerca/ e /mfr/ricerca/; lette solo pagine uri-res ed esportazioni dell\'atto',
    'www.gazzettaufficiale.it': 'nessun robots.txt (risponde 404); una pagina provata, senza esito utile',
    'www.agenziaentrate.gov.it': 'bloccato ai programmi («Access Denied» anche su robots.txt): non letto, blocco rispettato',
    'www.finanze.gov.it': 'bloccato ai programmi («Access Denied» anche su robots.txt): non letto, blocco rispettato',
    'def.finanze.it': 'bloccato ai programmi («Access Denied» anche su robots.txt): non letto',
    'www.mef.gov.it': 'robots.txt consentito a tutti; nessuna pagina necessaria',
  },
  fonti: Object.entries(FONTI).map(([id, f]) => ({ id, titolo: f.titolo, url: f.url, letto_il: id === 'agenzia' ? null : VERIFICATO, controllato: CONTROLLATO[id], cifre: CONTROLLI[id]?.[1] || [] })),
  legge_bilancio_2027: {
    stato: 'Disegno di legge in discussione in Parlamento al 13/12/2026: nel calcolo nessuna regola nuova, solo l\'avvertenza. Le spese già pagate nel 2026 seguono le regole in vigore nel 2026.',
  },
  testi_unici_2027: 'D.lgs. 117/2026 (imposte sui redditi) e d.lgs. 141/2026 (adempimenti e accertamento) si applicano dal 1° gennaio 2027: le regole delle detrazioni restano, cambiano gli articoli (art. 15 → 14, 16-ter → 18; DPR 600/1973 art. 43 → d.lgs. 141/2026 art. 293; d.lgs. 175/2014 → d.lgs. 141/2026 artt. 66-72).',
  da_verificare_a_mano: [
    'Istruzioni del modello 730/2027 (non ancora pubblicate e comunque sul sito dell\'Agenzia, bloccato ai programmi): quali articoli citano, ordine dei tagli quando il limite dell\'art. 16-ter colpisce spese con percentuali diverse.',
    'Da quale anno si applica il taglio di 440 euro oltre 200.000 euro (art. 16-ter, c. 5-bis): la legge 199/2025 non lo dice; lo strumento lo applica dalle spese del 2026.',
    'Dove passa dal 2027 la proroga degli adempimenti che scadono di sabato o nei festivi (d.l. 70/2011, art. 7, c. 2, lett. l, abrogato dal d.lgs. 141/2026): per il 31 ottobre 2027 lo strumento invita a inviare prima.',
    'Tetto di 1.000 euro per la musica dei figli: lo strumento lo applica per contribuente (in tutto), la lettera e-quater non dice «per ragazzo».',
    'Tetto di 2.633 euro per gli studenti fuori sede: lo strumento lo applica per contribuente, come il testo della lettera i-sexies.',
    'Prassi dell\'Agenzia delle Entrate: marcatura CE dei dispositivi medici, prescrizione per i sussidi informatici, quali spese scolastiche rientrano (mensa, gite), certificato di non autosufficienza per gli addetti all\'assistenza, cumulo con il Bonus asilo nido INPS.',
    'Tetti delle università non statali: decreto annuale del Ministero dell\'università (lo strumento chiede il valore, non lo conosce).',
    'Tipologie di animali per le spese veterinarie (decreto del Ministero delle finanze richiamato dalla lett. c-bis, non letto).',
  ],
};

writeFileSync(USCITA, JSON.stringify(uscita, null, 1) + '\n');
console.log(`Scritto ${USCITA} (${uscita.fonti.length} fonti).`);
