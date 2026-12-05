// Fonti verificate per «Una cartella o un avviso da pagare». File generato da
// scripts/cartelle-dati.py da cartelle/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-05",
 "regole": {
  "pagamento_cartella": {
   "testo": "La cartella ti intima di pagare entro 60 giorni dalla notifica; se non paghi, si procede alla riscossione forzata. Per questa scadenza il sabato conta come festivo: se il sessantesimo giorno è sabato, domenica o festivo, si va al primo giorno lavorativo.",
   "giorni": 60,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 25, commi 2 e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art25!vig=2026-12-05"
   }
  },
  "decadenza_cartella": {
   "testo": "La cartella va notificata, a pena di decadenza, entro il 31 dicembre del terzo anno successivo alla presentazione della dichiarazione per le somme del controllo automatico, del quarto anno per quelle del controllo formale, e del secondo anno successivo a quello in cui l'accertamento è diventato definitivo per le somme accertate. Per le dichiarazioni presentate dal 2017 al 2020 alcune leggi dell'emergenza Covid hanno allungato questi termini.",
   "anni_controllo_automatico": 3,
   "anni_controllo_formale": 4,
   "anni_dopo_accertamento": 2,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 25, comma 1, lettere a), b) e c)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art25!vig=2026-12-05"
   }
  },
  "conservazione_notifica": {
   "testo": "L'agente della riscossione deve conservare per cinque anni la copia della cartella con la prova della notifica (relata o avviso di ricevimento) e deve mostrarla se la chiedi.",
   "anni": 5,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 26, quinto comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art26!vig=2026-12-05"
   }
  },
  "interessi_mora": {
   "testo": "Se non paghi entro 60 giorni, sulle somme della cartella (escluse sanzioni e interessi) si aggiungono gli interessi di mora dalla data della notifica fino al pagamento, al tasso fissato ogni anno con decreto.",
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 30, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art30!vig=2026-12-05"
   }
  },
  "sanzioni_contributi_crescono": {
   "testo": "Per i contributi previdenziali, passato il termine di pagamento le sanzioni civili e le somme aggiuntive continuano a crescere fino al giorno in cui paghi.",
   "norma": {
    "titolo": "D.lgs. 46/1999, art. 27, comma 1, e d.l. 78/2010, art. 30, comma 13",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2010-05-31;78~art30!vig=2026-12-05"
   }
  },
  "esecuzione": {
   "testo": "Passati 60 giorni dalla notifica della cartella senza pagamento, rateizzazione o sospensione, l'agente della riscossione può avviare il pignoramento. Se lo avvia dopo più di un anno dalla notifica, deve prima mandarti un avviso che ti intima di pagare entro 5 giorni.",
   "giorni": 60,
   "giorni_intimazione": 5,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 50, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art50!vig=2026-12-05"
   }
  },
  "fermo": {
   "testo": "Il fermo dell'auto o della moto arriva dopo un preavviso: hai 30 giorni per pagare, oppure per dimostrare che il veicolo serve alla tua impresa o professione.",
   "giorni": 30,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 86, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art86!vig=2026-12-05"
   }
  },
  "ipoteca": {
   "testo": "L'ipoteca sugli immobili si può iscrivere solo se il debito complessivo è di almeno 20.000 euro, e prima va notificato un preavviso con 30 giorni per pagare.",
   "giorni": 30,
   "euro": 20000,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 77, commi 1-bis e 2-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art77!vig=2026-12-05"
   }
  },
  "addebito_inps": {
   "testo": "L'avviso di addebito dell'INPS vale come titolo esecutivo: ti intima di pagare entro 60 giorni dalla notifica; se non paghi, l'agente della riscossione indicato nell'avviso procede come per una cartella. Le regole sulla cartella valgono anche per l'avviso di addebito.",
   "giorni": 60,
   "norma": {
    "titolo": "D.l. 78/2010, art. 30, commi 1, 2 e 14",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2010-05-31;78~art30!vig=2026-12-05"
   }
  },
  "accertamento_esecutivo": {
   "testo": "L'avviso di accertamento dell'Agenzia delle Entrate su imposte sui redditi, IRAP e IVA ti intima di pagare entro il termine per fare ricorso (60 giorni). Se fai ricorso in tempo, paghi subito solo una parte a titolo provvisorio, indicata nell'atto. Passati 30 giorni dall'ultimo giorno utile per pagare, la riscossione passa all'agente della riscossione; il pignoramento resta sospeso per 180 giorni dall'affidamento, ma non il fermo o l'ipoteca.",
   "giorni_affidamento": 30,
   "giorni_sospensione": 180,
   "norma": {
    "titolo": "D.l. 78/2010, art. 29, comma 1, lettere a) e b)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2010-05-31;78~art29!vig=2026-12-05"
   }
  },
  "acquiescenza": {
   "testo": "Se non fai ricorso, non chiedi l'accertamento con adesione e paghi tutto entro il termine per il ricorso, le sanzioni dell'avviso di accertamento si riducono a un terzo.",
   "frazione": [
    1,
    3
   ],
   "norma": {
    "titolo": "D.lgs. 218/1997, art. 15, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1997-06-19;218~art15!vig=2026-12-05"
   }
  },
  "adesione": {
   "testo": "Prima del ricorso puoi chiedere all'ufficio l'accertamento con adesione, cioè un accordo sull'importo. In genere la domanda sospende per 90 giorni il termine per il ricorso; se prima dell'avviso c'è stato il contraddittorio preventivo, la domanda va fatta entro 15 giorni dalla notifica e le regole cambiano: leggi le istruzioni nell'avviso.",
   "giorni": 90,
   "norma": {
    "titolo": "D.lgs. 218/1997, art. 6, commi 2-bis e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1997-06-19;218~art6!vig=2026-12-05"
   }
  },
  "accertamento_locale": {
   "testo": "L'avviso di accertamento del Comune o della Regione (o della società che riscuote per loro) è già titolo esecutivo: ti intima di pagare entro il termine per fare ricorso, cioè 60 giorni; per le entrate che non sono tributi, come le multe, entro 60 giorni dalla notifica. Passati 30 giorni dall'ultimo giorno utile, la riscossione forzata viene affidata a chi la cura, ma il pignoramento resta sospeso per 180 giorni (120 se riscuote lo stesso soggetto che ha mandato l'avviso).",
   "giorni": 60,
   "giorni_affidamento": 30,
   "norma": {
    "titolo": "Legge 160/2019, art. 1, comma 792, lettere a) e b)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2019-12-27;160~art1-com792!vig=2026-12-05"
   }
  },
  "ingiunzione": {
   "testo": "L'ingiunzione fiscale è l'ordine dell'ente di pagare entro 30 giorni, altrimenti si procede con gli atti esecutivi.",
   "giorni": 30,
   "norma": {
    "titolo": "R.d. 639/1910, testo unico, art. 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1910-04-14;639!vig=2026-12-05"
   }
  },
  "opposizione_ingiunzione": {
   "testo": "Contro l'ingiunzione per entrate che non sono tributi (per esempio multe o canoni) si fa opposizione davanti al giudice ordinario, con il rito ordinario, nel luogo dell'ufficio che l'ha emessa. La legge non fissa un termine unico: dipende dal motivo, quindi muoviti subito.",
   "norma": {
    "titolo": "R.d. 639/1910, art. 3, e d.lgs. 150/2011, art. 32",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2011-09-01;150~art32!vig=2026-12-05"
   }
  },
  "giurisdizione_tributaria": {
   "testo": "Le liti su tributi di ogni tipo, anche regionali e comunali (IMU, TARI, bollo auto), con sanzioni e interessi, le decide la Corte di giustizia tributaria. Restano fuori gli atti dell'esecuzione forzata successivi alla cartella e all'avviso di intimazione.",
   "norma": {
    "titolo": "D.lgs. 546/1992, art. 2, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-12-31;546~art2!vig=2026-12-05"
   }
  },
  "ricorso_tributario": {
   "testo": "Il ricorso alla Corte di giustizia tributaria di primo grado va notificato, a pena di inammissibilità, entro 60 giorni dalla notifica dell'atto. La notifica della cartella vale anche come notifica del ruolo. Agosto non si conta (sospensione feriale) e se l'ultimo giorno è sabato o festivo si va al primo giorno lavorativo.",
   "giorni": 60,
   "norma": {
    "titolo": "D.lgs. 546/1992, art. 21, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-12-31;546~art21!vig=2026-12-05"
   }
  },
  "vizi_propri": {
   "testo": "Ogni atto si può contestare solo per i suoi vizi. Se però un atto precedente non ti è mai stato notificato (per esempio l'avviso di accertamento prima della cartella), puoi contestarlo insieme a quello che hai ricevuto.",
   "norma": {
    "titolo": "D.lgs. 546/1992, art. 19, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-12-31;546~art19!vig=2026-12-05"
   }
  },
  "difesa_tremila": {
   "testo": "Per le liti tributarie fino a 3.000 euro puoi stare in giudizio senza difensore. Il valore è l'imposta contestata, senza interessi e sanzioni (o le sole sanzioni, se l'atto riguarda solo quelle). Sopra serve un difensore abilitato: avvocato, commercialista o altri professionisti iscritti.",
   "euro": 3000,
   "norma": {
    "titolo": "D.lgs. 546/1992, art. 12, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-12-31;546~art12!vig=2026-12-05"
   }
  },
  "reclamo_abolito": {
   "testo": "Il reclamo e la mediazione tributaria obbligatori prima del ricorso non esistono più: sono stati aboliti per i ricorsi notificati dal 4 gennaio 2024.",
   "data": "2024-01-04",
   "norma": {
    "titolo": "D.lgs. 546/1992, art. 17-bis, abrogato dal d.lgs. 220/2023",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-12-31;546~art17bis!vig=2026-12-05"
   }
  },
  "tu_giustizia_2027": {
   "testo": "Dal 1° gennaio 2027 il processo tributario segue il testo unico della giustizia tributaria: il termine per il ricorso resta di 60 giorni (art. 67) ma cambiano i numeri degli articoli da citare.",
   "data": "2027-01-01",
   "norma": {
    "titolo": "D.lgs. 175/2024, allegato, artt. 67 e 131",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2024-11-14;175!vig=2026-12-05"
   }
  },
  "tu_riscossione_2027": {
   "testo": "Dal 1° gennaio 2027 le regole sulla cartella, sulla rateizzazione e sulla riscossione passano nel testo unico versamenti e riscossione, che abroga il d.P.R. 602/1973.",
   "data": "2027-01-01",
   "norma": {
    "titolo": "D.lgs. 33/2025, allegato, artt. 241 e 243",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33!vig=2026-12-05"
   }
  },
  "sospensione_feriale": {
   "testo": "I termini processuali sono sospesi dal 1° al 31 agosto di ogni anno e riprendono a decorrere dopo. Non vale per le cause di lavoro e di previdenza, come l'opposizione all'INPS.",
   "norma": {
    "titolo": "Legge 742/1969, artt. 1 e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1969-10-07;742~art1!vig=2026-12-05"
   }
  },
  "opposizione_inps": {
   "testo": "Contro la cartella o l'avviso di addebito per contributi puoi fare opposizione al giudice del lavoro entro 40 giorni dalla notifica, notificando il ricorso alla sede INPS del territorio dove risiedi. Il giudice può sospendere la riscossione per gravi motivi.",
   "giorni": 40,
   "norma": {
    "titolo": "D.lgs. 46/1999, art. 24, commi 5 e 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1999-02-26;46~art24!vig=2026-12-05"
   }
  },
  "opposizione_atti": {
   "testo": "Se contesti solo la forma dell'atto o della sua notifica (non il debito), l'opposizione agli atti esecutivi va proposta entro il termine perentorio di 20 giorni.",
   "giorni": 20,
   "norma": {
    "titolo": "Codice di procedura civile, art. 617",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art617!vig=2026-12-05"
   }
  },
  "opposizione_esecuzione": {
   "testo": "Se contesti il diritto stesso a riscuotere, per esempio perché il debito si è prescritto dopo la notifica della cartella o è già stato pagato, puoi fare opposizione all'esecuzione: la legge non fissa un termine, ma va fatta prima che la riscossione arrivi in fondo.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 615",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art615!vig=2026-12-05"
   }
  },
  "opposizione_multa": {
   "testo": "L'opposizione al verbale di una multa stradale si fa al giudice di pace entro 30 giorni dalla notifica del verbale. Se il verbale non ti è mai stato notificato e scopri la multa dalla cartella, i giudici ammettono la stessa opposizione entro 30 giorni dalla cartella.",
   "giorni": 30,
   "norma": {
    "titolo": "D.lgs. 150/2011, art. 7, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2011-09-01;150~art7!vig=2026-12-05"
   }
  },
  "autotutela_obbligatoria": {
   "testo": "L'amministrazione finanziaria deve annullare l'atto, anche se è definitivo, in caso di errore di persona, di calcolo, sul tributo o sul presupposto, errore materiale facile da riconoscere, pagamenti regolari non considerati, documenti mancanti poi sanati. L'obbligo cade dopo una sentenza definitiva a suo favore o un anno dopo che l'atto è diventato definitivo perché non impugnato. Il rifiuto si può impugnare.",
   "anni": 1,
   "norma": {
    "titolo": "Legge 212/2000 (Statuto del contribuente), art. 10-quater",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2000-07-27;212~art10quater!vig=2026-12-05"
   }
  },
  "autotutela_facoltativa": {
   "testo": "Negli altri casi l'amministrazione può comunque annullare un atto illegittimo o infondato, anche durante una causa. La domanda di autotutela non sospende i termini per il ricorso.",
   "norma": {
    "titolo": "Legge 212/2000, art. 10-quinquies",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2000-07-27;212~art10quinquies!vig=2026-12-05"
   }
  },
  "garante": {
   "testo": "Il Garante nazionale del contribuente riceve segnalazioni scritte su disfunzioni, irregolarità o comportamenti scorretti dell'amministrazione finanziaria e può fare raccomandazioni alle Agenzie fiscali. Non decide sul tuo debito e non sospende i termini.",
   "norma": {
    "titolo": "Legge 212/2000, art. 13",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2000-07-27;212~art13!vig=2026-12-05"
   }
  },
  "sospensione_legale": {
   "testo": "Entro 60 giorni dalla notifica del primo atto dell'agente della riscossione (o di un atto cautelare o esecutivo) puoi presentargli una dichiarazione documentata: il debito era prescritto o decaduto prima che il ruolo diventasse esecutivo, è stato sgravato, sospeso o annullato con sentenza, oppure era già stato pagato prima del ruolo. L'agente deve sospendere subito la riscossione di quelle partite.",
   "giorni": 60,
   "norma": {
    "titolo": "Legge 228/2012, art. 1, commi 537 e 538",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2012-12-24;228~art1-com538!vig=2026-12-05"
   }
  },
  "sospensione_legale_esito": {
   "testo": "Entro 10 giorni l'agente gira la dichiarazione all'ente creditore, che deve risponderti. Se l'ente non risponde e non manda nulla all'agente entro 220 giorni dalla dichiarazione, quelle partite sono annullate per legge (non per motivi diversi da quelli previsti). La dichiarazione non si può ripetere; documenti falsi costano una sanzione dal 100 al 200% delle somme, minimo 258 euro.",
   "giorni_inoltro": 10,
   "giorni_annullamento": 220,
   "norma": {
    "titolo": "Legge 228/2012, art. 1, commi 539, 539-bis, 540 e 541",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2012-12-24;228~art1-com540!vig=2026-12-05"
   }
  },
  "rate_ader": {
   "testo": "Con una semplice richiesta, dichiarando una temporanea difficoltà economica, l'Agenzia delle entrate-Riscossione concede la rateizzazione delle somme fino a 120.000 euro per ciascuna richiesta in un massimo di 84 rate mensili se chiedi nel 2025 o nel 2026, 96 nel 2027 e 2028, 108 dal 2029. Puoi chiedere rate crescenti invece che costanti.",
   "euro": 120000,
   "rate": [
    [
     "2025-01-01",
     84
    ],
    [
     "2027-01-01",
     96
    ],
    [
     "2029-01-01",
     108
    ]
   ],
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 19, commi 1 e 1-ter",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art19!vig=2026-12-05"
   }
  },
  "rate_documentate": {
   "testo": "Se documenti la difficoltà (per le persone e le ditte individuali in regime semplificato conta l'ISEE, insieme al debito), puoi avere fino a 120 rate: da 85 a 120 per le richieste del 2025 e 2026 fino a 120.000 euro (da 97 nel 2027-2028, da 109 dal 2029), fino a 120 sopra i 120.000 euro.",
   "rate_massime": 120,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 19, commi 1.1 e 1.2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art19!vig=2026-12-05"
   }
  },
  "rate_effetti": {
   "testo": "Dalla richiesta di rateizzazione fino all'eventuale rifiuto o decadenza: i termini di prescrizione e decadenza sono sospesi, non si iscrivono nuovi fermi o ipoteche, non partono nuovi pignoramenti. Il pagamento della prima rata estingue i pignoramenti già avviati, salvo che siano arrivati in fondo.",
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 19, commi 1-quater e 1-quater.2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art19!vig=2026-12-05"
   }
  },
  "rate_decadenza": {
   "testo": "Se non paghi 8 rate, anche non consecutive, perdi la rateizzazione: tutto il resto diventa subito riscuotibile in un'unica soluzione e quel debito non si può più rateizzare. Puoi comunque rateizzare altri debiti.",
   "rate": 8,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 19, commi 3 e 3-ter",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art19!vig=2026-12-05"
   }
  },
  "rate_enti_locali": {
   "testo": "Se il Comune o la Regione non hanno un loro regolamento, su richiesta e in temporanea difficoltà ti concedono le rate secondo l'importo: fino a 100 euro niente rate; fino a 500 euro fino a 4 rate; fino a 3.000 euro da 5 a 12; fino a 6.000 euro da 13 a 24; fino a 20.000 euro da 25 a 36; oltre, da 37 a 72 rate mensili. Il regolamento dell'ente può dare di più.",
   "scaglioni": [
    [
     100,
     0,
     0
    ],
    [
     500,
     1,
     4
    ],
    [
     3000,
     5,
     12
    ],
    [
     6000,
     13,
     24
    ],
    [
     20000,
     25,
     36
    ],
    [
     null,
     37,
     72
    ]
   ],
   "norma": {
    "titolo": "Legge 160/2019, art. 1, commi 796 e 797",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2019-12-27;160~art1-com796!vig=2026-12-05"
   }
  },
  "rate_enti_locali_decadenza": {
   "testo": "Con il Comune o la Regione perdi le rate se, dopo un sollecito scritto, non ne paghi due, anche non consecutive, in sei mesi: il resto si paga tutto e subito e non si può più rateizzare.",
   "rate": 2,
   "norma": {
    "titolo": "Legge 160/2019, art. 1, comma 800",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2019-12-27;160~art1-com800!vig=2026-12-05"
   }
  },
  "prescrizione_ordinaria": {
   "testo": "Quando la legge non dice diversamente, i diritti si prescrivono in 10 anni. È il termine che si applica alle imposte statali come IRPEF, IVA e imposta di registro.",
   "anni": 10,
   "norma": {
    "titolo": "Codice civile, art. 2946",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2946!vig=2026-12-05"
   }
  },
  "prescrizione_periodica": {
   "testo": "Si prescrive in 5 anni tutto ciò che si paga periodicamente, ad anno o in termini più brevi, e gli interessi. La Cassazione applica questo termine ai tributi locali che si pagano ogni anno, come IMU e TARI.",
   "anni": 5,
   "norma": {
    "titolo": "Codice civile, art. 2948, numero 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2948!vig=2026-12-05"
   }
  },
  "prescrizione_sanzioni_tributarie": {
   "testo": "Il diritto a riscuotere le sanzioni tributarie si prescrive in 5 anni, anche quando l'imposta si prescrive in 10.",
   "anni": 5,
   "norma": {
    "titolo": "D.lgs. 472/1997, art. 20, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1997-12-18;472~art20!vig=2026-12-05"
   }
  },
  "prescrizione_contributi": {
   "testo": "I contributi previdenziali e assistenziali obbligatori si prescrivono in 5 anni (10 solo se il lavoratore o i suoi superstiti hanno fatto denuncia).",
   "anni": 5,
   "norma": {
    "titolo": "Legge 335/1995, art. 3, comma 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1995-08-08;335~art3!vig=2026-12-05"
   }
  },
  "prescrizione_multe": {
   "testo": "Il diritto a riscuotere le sanzioni amministrative, come le multe stradali, si prescrive in 5 anni dal giorno della violazione; l'interruzione segue le regole del codice civile.",
   "anni": 5,
   "norma": {
    "titolo": "Legge 689/1981, art. 28",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1981-11-24;689~art28!vig=2026-12-05"
   }
  },
  "prescrizione_bollo": {
   "testo": "Il recupero del bollo auto (tassa automobilistica) e delle sue penalità si prescrive alla fine del terzo anno successivo a quello in cui andava pagato: il bollo del 2022 si prescrive il 31 dicembre 2025, se nel frattempo non ti è stato notificato nulla.",
   "anni": 3,
   "norma": {
    "titolo": "D.l. 953/1982, convertito dalla legge 53/1983, art. 5, comma 51",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:1982-12-30;953~art5!vig=2026-12-05"
   }
  },
  "interruzione": {
   "testo": "La prescrizione si interrompe con ogni atto notificato che ti chiede di pagare (avviso, cartella, intimazione, sollecito, preavviso di fermo o di ipoteca, pignoramento) e con il riconoscimento del debito, per esempio una domanda di rateizzazione o un pagamento parziale. Da ogni interruzione il termine riparte da capo.",
   "norma": {
    "titolo": "Codice civile, artt. 2943, 2944 e 2945",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2943!vig=2026-12-05"
   }
  },
  "decadenza_accertamento": {
   "testo": "L'Agenzia delle Entrate deve notificare l'avviso di accertamento entro il 31 dicembre del quinto anno successivo a quello di presentazione della dichiarazione; se la dichiarazione non è stata presentata, entro il 31 dicembre del settimo anno successivo a quello in cui andava presentata.",
   "anni": 5,
   "anni_omessa": 7,
   "norma": {
    "titolo": "D.P.R. 600/1973, art. 43, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;600~art43!vig=2026-12-05"
   }
  },
  "decadenza_locali": {
   "testo": "Il Comune deve notificare l'avviso di accertamento di un tributo locale entro il 31 dicembre del quinto anno successivo a quello in cui la dichiarazione o il pagamento andavano fatti; il titolo per la riscossione forzata (cartella o ingiunzione) entro il 31 dicembre del terzo anno successivo a quello in cui l'accertamento è diventato definitivo.",
   "anni": 5,
   "anni_titolo": 3,
   "norma": {
    "titolo": "Legge 296/2006, art. 1, commi 161 e 163",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2006-12-27;296~art1-com161!vig=2026-12-05"
   }
  },
  "covid_sospensione": {
   "testo": "Dall'8 marzo 2020 al 31 agosto 2021 i pagamenti delle cartelle, degli avvisi di addebito, degli accertamenti esecutivi e delle ingiunzioni erano sospesi, e per lo stesso periodo erano sospesi i termini di prescrizione e decadenza a favore di enti e agente della riscossione; quelli che scadevano in quegli anni sono stati prorogati.",
   "dal": "2020-03-08",
   "al": "2021-08-31",
   "norma": {
    "titolo": "D.l. 18/2020, art. 68, commi 1 e 2, e d.lgs. 159/2015, art. 12",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2020-03-17;18~art68!vig=2026-12-05"
   }
  },
  "rottamazione_quinquies": {
   "testo": "L'ultima definizione agevolata («rottamazione-quinquies») riguardava i carichi affidati dal 2000 al 2023 per imposte dichiarate e non pagate e per contributi INPS non versati (non quelli da accertamento): la domanda si presentava entro il 30 aprile 2026. Al 5 dicembre 2026 non ci sono definizioni agevolate con domanda aperta.",
   "data": "2026-04-30",
   "norma": {
    "titolo": "Legge 199/2025, art. 1, commi 82, 83 e 86",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2025-12-30;199~art1-com86!vig=2026-12-05"
   }
  }
 }
};
