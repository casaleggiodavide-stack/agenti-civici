// Fonti verificate per «Un genitore non autosufficiente: casa o RSA». File generato da
// scripts/rsa-dati.py da rsa/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-19",
 "importi": {
  "anno": 2026,
  "fonte": [
   "accompagnamento",
   "prestazione_universale",
   "detrazione",
   "componente"
  ],
  "accompagnamento_mese": 551.53,
  "accompagnamento_mensilita": 12,
  "pu_eta": 80,
  "pu_isee": 6000,
  "pu_assegno": 850,
  "pu_fino": "2026-12-31",
  "pu_isee_2027_proposto": 12000,
  "detrazione_aliquota": 0.19,
  "detrazione_franchigia": 129.11,
  "quota_ssn": 0.5,
  "componente_franchigia": 9000,
  "componente_quota": 0.2,
  "scala_base": [
   1,
   1.57,
   2.04,
   2.46,
   2.85
  ],
  "scala_oltre": 0.35,
  "scala_disabilita": 0.5
 },
 "regole": {
  "valutazione": {
   "testo": "Il Servizio sanitario garantisce l'accesso unitario ai servizi sanitari e sociali, la presa in carico e la valutazione multidimensionale dei bisogni. L'unità di valutazione scrive il Progetto di assistenza individuale (PAI) insieme alla persona e alla famiglia. Come si chiede, i moduli e i punteggi li decide ogni Regione.",
   "norma": {
    "titolo": "d.P.C.M. 12 gennaio 2017 (LEA), art. 21, commi 2 e 3",
    "url": "https://www.gazzettaufficiale.it/eli/id/2017/03/18/17A02015/sg"
   }
  },
  "casa_prima": {
   "testo": "La legge preferisce gli aiuti che permettono di restare a casa; la struttura è garantita quando serve, in base alla valutazione.",
   "norma": {
    "titolo": "d.P.C.M. 12 gennaio 2017 (LEA), art. 21, comma 4",
    "url": "https://www.gazzettaufficiale.it/eli/id/2017/03/18/17A02015/sg"
   }
  },
  "pua": {
   "testo": "La porta è il Punto unico di accesso (PUA), che ha sede nelle Case della comunità: informa, raccoglie la domanda e attiva l'unità di valutazione (UVM), con personale della ASL e dei servizi sociali.",
   "norma": {
    "titolo": "d.lgs. 29/2024, art. 27, commi 1, 5 e 6; legge 234/2021, art. 1, comma 163",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2024-03-15;29~art27"
   }
  },
  "uvm_unica": {
   "testo": "La nuova valutazione unica nazionale parte in prova dal 1° gennaio 2027 in una provincia per Regione e vale ovunque dal 1° gennaio 2028. Fino ad allora si usano le regole della tua Regione.",
   "norma": {
    "titolo": "d.lgs. 29/2024, art. 27, commi 8-bis e 8-ter",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2024-03-15;29~art27"
   }
  },
  "termine": {
   "testo": "Se la legge, la Regione o l'ente non fissano un altro termine, la pubblica amministrazione deve chiudere il procedimento con una risposta scritta entro 30 giorni dalla domanda.",
   "norma": {
    "titolo": "legge 241/1990, art. 2, commi 1, 2 e 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1990-08-07;241~art2"
   },
   "giorni": 30
  },
  "opposizione_asl": {
   "testo": "Contro un atto o un comportamento che nega o limita l'assistenza sanitaria puoi presentare opposizione in carta semplice entro 15 giorni da quando lo sai. La può fare anche un parente. Decide il direttore generale dell'azienda sanitaria, entro 15 giorni. Restano possibili i ricorsi al giudice.",
   "norma": {
    "titolo": "d.lgs. 502/1992, art. 14, comma 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-12-30;502~art14"
   },
   "giorni": 15
  },
  "adi": {
   "testo": "Le cure domiciliari (ADI) portano a casa medico, infermiere e riabilitazione, con intensità diversa secondo il bisogno. Le può chiedere anche la famiglia. La responsabilità clinica è del medico di famiglia.",
   "norma": {
    "titolo": "d.P.C.M. 12 gennaio 2017 (LEA), art. 22, commi 1-3",
    "url": "https://www.gazzettaufficiale.it/eli/id/2017/03/18/17A02015/sg"
   }
  },
  "adi_tutelare": {
   "testo": "L'aiuto alla persona dentro le cure domiciliari è tutto a carico del Servizio sanitario per i primi 30 giorni dopo una dimissione ospedaliera protetta, poi per il 50%.",
   "norma": {
    "titolo": "d.P.C.M. 12 gennaio 2017 (LEA), art. 22, comma 4",
    "url": "https://www.gazzettaufficiale.it/eli/id/2017/03/18/17A02015/sg"
   },
   "giorni": 30,
   "percentuale": 50
  },
  "sad": {
   "testo": "Il Comune e l'ambito sociale offrono l'assistenza domiciliare sociale (SAD): igiene, pasti, spesa, compagnia, sollievo per chi assiste. Si chiede ai servizi sociali; orari, costi e priorità cambiano da Comune a Comune.",
   "norma": {
    "titolo": "legge 234/2021, art. 1, comma 162",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2021-12-30;234~art1-com162"
   }
  },
  "accompagnamento": {
   "testo": "L'indennità di accompagnamento vale 551,53 € al mese per 12 mesi nel 2026, a ogni età e senza limiti di reddito, per chi ha un'invalidità totale e non cammina senza aiuto o ha bisogno di assistenza continua.",
   "norma": {
    "titolo": "legge 18/1980, art. 1; INPS, scheda «Indennità di accompagnamento agli invalidi civili»",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit-di-accompagnamento-agli-invalidi-civili.html"
   }
  },
  "accompagnamento_ricovero": {
   "testo": "L'accompagnamento non spetta a chi è ricoverato gratuitamente: l'INPS lo sospende se il ricovero è a totale carico dello Stato per più di 29 giorni. Se paghi una parte della retta, il ricovero non è gratuito.",
   "norma": {
    "titolo": "legge 18/1980, art. 1, terzo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1980-02-11;18~art1"
   },
   "giorni": 29
  },
  "prestazione_universale": {
   "testo": "La prestazione universale è una misura INPS in prova fino al 31 dicembre 2026: alla quota pari all'accompagnamento aggiunge un assegno di assistenza di 850 € al mese, da usare per una badante in regola o per servizi di assistenza a casa. Servono almeno 80 anni, l'accompagnamento, un ISEE sociosanitario fino a 6.000 € e un bisogno gravissimo accertato dall'INPS. Vale nei limiti dei fondi.",
   "norma": {
    "titolo": "d.lgs. 29/2024, artt. 34, 35 e 36",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2024-03-15;29~art35"
   }
  },
  "prestazione_universale_inps": {
   "testo": "Non spetta a chi è ricoverato in RSA o in una struttura simile. Decorre dal mese della domanda. La badante va assunta per almeno 15 ore alla settimana e le spese si dimostrano all'INPS.",
   "norma": {
    "titolo": "INPS, scheda «Decreto Anziani - Prestazione Universale» e opuscolo 2026",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.decreto-anziani-prestazione-universale.html"
   },
   "ore": 15
  },
  "prestazione_universale_2027": {
   "testo": "Il disegno di legge di bilancio 2027 propone di prolungarla al 31 dicembre 2027 e di portare il limite ISEE a 12.000 € per quell'anno. Al 19 dicembre 2026 non è legge.",
   "norma": {
    "titolo": "A.C. 3174-bis, art. 53, comma 3 (testo presentato alla Camera)",
    "url": "https://www.camera.it/leg19/126?leg=19&idDocumento=3174-bis"
   }
  },
  "quota": {
   "testo": "Nei trattamenti di lungoassistenza per persone non autosufficienti il Servizio sanitario paga il 50% della tariffa giornaliera. Il resto è la quota sociale, a carico della persona e, se non basta, del Comune.",
   "norma": {
    "titolo": "d.P.C.M. 12 gennaio 2017 (LEA), art. 30, commi 1, lettera b), e 2",
    "url": "https://www.gazzettaufficiale.it/eli/id/2017/03/18/17A02015/sg"
   },
   "percentuale": 50
  },
  "quota_estensiva": {
   "testo": "I trattamenti estensivi, per chi ha bisogno di una tutela sanitaria elevata con l'infermiere 24 ore su 24, sono tutti a carico del Servizio sanitario: di norma non durano più di 60 giorni. Lo stesso vale per i trattamenti intensivi ad alto impegno sanitario.",
   "norma": {
    "titolo": "d.P.C.M. 12 gennaio 2017 (LEA), artt. 29, comma 3, e 30, commi 1, lettera a), e 2",
    "url": "https://www.gazzettaufficiale.it/eli/id/2017/03/18/17A02015/sg"
   },
   "giorni": 60
  },
  "sollievo": {
   "testo": "Tra i trattamenti garantiti ci sono i ricoveri di sollievo, brevi, per far riposare chi assiste, e il centro diurno: anche qui il Servizio sanitario paga il 50% della tariffa.",
   "norma": {
    "titolo": "d.P.C.M. 12 gennaio 2017 (LEA), art. 30, commi 1, lettera b), 3 e 4",
    "url": "https://www.gazzettaufficiale.it/eli/id/2017/03/18/17A02015/sg"
   }
  },
  "comune": {
   "testo": "Se serve un ricovero stabile, l'eventuale integrazione della retta spetta al Comune dove la persona aveva la residenza prima del ricovero, che va informato prima dell'ingresso.",
   "norma": {
    "titolo": "legge 328/2000, art. 6, comma 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2000-11-08;328~art6"
   }
  },
  "isee_unico": {
   "testo": "Per decidere chi ha diritto all'aiuto e quanto paga si usa l'ISEE: è un livello essenziale in tutta Italia.",
   "norma": {
    "titolo": "d.P.C.M. 159/2013, art. 2, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art2"
   }
  },
  "cds3757": {
   "testo": "Il Consiglio di Stato ha confermato l'annullamento delle fasce di ISEE con cui un Comune riduceva, fino a escluderlo, il suo contributo alla retta: il Comune non può aggiungere criteri che derogano all'ISEE.",
   "norma": {
    "titolo": "Consiglio di Stato, sezione III, sentenza 3757/2023 (testo pubblicato dall'Università degli Studi di Milano)",
    "url": "https://osservatoriodisabilitahumanhall.unimi.it/wp-content/uploads/sites/101/2024/09/Consiglio-di-Stato-sez.-III-sent-3757_2023.pdf"
   }
  },
  "isee_residenze": {
   "testo": "Per la RSA serve l'ISEE sociosanitario per le residenze. Il nucleo può essere ristretto: la persona, il coniuge, i figli minorenni e i figli maggiorenni a carico. Le donazioni di immobili fatte dopo la prima domanda, o nei tre anni prima se a parenti tenuti agli alimenti, contano ancora.",
   "norma": {
    "titolo": "d.P.C.M. 159/2013, art. 6, commi 2 e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art6"
   }
  },
  "componente": {
   "testo": "Per ogni figlio fuori dal nucleo l'ISEE può aumentare di una componente aggiuntiva: si prende l'ISE del solo figlio, si divide per la scala di equivalenza della sua famiglia, si tolgono 9.000 € e il 20% di quel che resta, diviso per la scala del genitore, si somma all'ISEE del genitore. Sotto 9.000 € non si aggiunge niente. Non si calcola se il figlio o un suo familiare ha una disabilità o non è autosufficiente, o se il giudice o i servizi sociali hanno accertato che è estraneo per affetti ed economia.",
   "norma": {
    "titolo": "d.P.C.M. 159/2013, art. 6, comma 3, lettera b), e allegato 2, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art6"
   }
  },
  "isee_indennita": {
   "testo": "L'accompagnamento e gli altri aiuti ricevuti per la disabilità, esenti da IRPEF, non entrano nell'ISEE.",
   "norma": {
    "titolo": "d.P.C.M. 159/2013, art. 4, comma 2, lettera f); d.l. 42/2016, art. 2-sexies, comma 1, lettera a)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2016-03-29;42~art2sexies"
   }
  },
  "tar": {
   "testo": "Il rifiuto del Comune si può impugnare davanti al TAR entro 60 giorni, con un avvocato. Dal 1° al 31 agosto il termine si ferma.",
   "norma": {
    "titolo": "codice del processo amministrativo (d.lgs. 104/2010), artt. 29 e 41, comma 2; legge 742/1969, art. 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2010-07-02;104:2~art29"
   },
   "giorni": 60
  },
  "contratto_parti": {
   "testo": "Un contratto obbliga chi lo firma, non i suoi parenti: essere figlio non basta per dover pagare la retta alla struttura.",
   "norma": {
    "titolo": "codice civile, art. 1372",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art1372"
   }
  },
  "garante": {
   "testo": "Chi firma come garante si obbliga con i propri soldi verso la struttura. Chi firma in nome e per conto dell'ospite, con i poteri per farlo, obbliga l'ospite e non se stesso.",
   "norma": {
    "titolo": "codice civile, artt. 1936 e 1388",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art1936"
   }
  },
  "alimenti": {
   "testo": "I figli possono dover dare gli alimenti a un genitore in stato di bisogno, secondo le loro possibilità. Ma li può chiedere solo chi è nel bisogno e non riesce a mantenersi, e la misura la fissa il giudice se manca un accordo.",
   "norma": {
    "titolo": "codice civile, artt. 433 e 438",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art438"
   }
  },
  "firme_giudici": {
   "testo": "Sulle firme dei parenti i giudici non decidono tutti allo stesso modo: in alcuni casi l'impegno è stato ritenuto valido per la quota sociale, in altri nullo. Contano le parole del modulo, la quota garantita e lo stato di salute dell'ospite.",
   "norma": {
    "titolo": "codice civile, art. 1418",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art1418"
   }
  },
  "cass16601": {
   "testo": "Nel maggio 2026 la Cassazione ha deciso il caso di una persona in stato vegetativo permanente ricoverata in struttura: quando le cure sanitarie si possono dare solo insieme all'assistenza, tutta la retta è del Servizio sanitario e l'impegno a pagare la quota sociale è nullo. La stessa ordinanza richiama decisioni analoghe sull'Alzheimer e ricorda che altre hanno invece lasciato metà della retta alla persona o al Comune.",
   "norma": {
    "titolo": "Cassazione civile, sezione I, ordinanza 27 maggio 2026, n. 16601 (testo su Misterlex)",
    "url": "https://www.misterlex.it/cassazione-civile/2026/16601/"
   }
  },
  "emendamento": {
   "testo": "In Parlamento c'è un emendamento del Governo alla legge di bilancio 2027: vuole stabilire per legge che le prestazioni per gli anziani non autosufficienti con demenza o altre malattie croniche sono lungoassistenza, pagata al 50% dal Servizio sanitario. Al 19 dicembre 2026 non è legge. Se passa, può cambiare anche le cause in corso.",
   "norma": {
    "titolo": "A.C. 3174-bis, emendamento all'art. 69, comma 3-bis (notizia del 17 dicembre 2026, UNEBA Lombardia, associazione di enti gestori)",
    "url": "https://www.unebalombardia.org/rette-rsa-alzheimer-emendamento-legge-bilancio-2027/"
   }
  },
  "deduzione": {
   "testo": "Le spese mediche e di assistenza specifica per una persona con disabilità (art. 3 della legge 104/1992), nei casi di grave e permanente invalidità, si tolgono dal reddito senza franchigia. Vale anche se le paga un familiare tenuto agli alimenti, per una persona non a suo carico.",
   "norma": {
    "titolo": "TUIR (d.P.R. 917/1986), art. 10, comma 1, lettera b), e comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art10"
   }
  },
  "detrazione": {
   "testo": "Senza il riconoscimento della disabilità, la parte sanitaria si detrae al 19% sopra 129,11 €, per sé e per i familiari a carico.",
   "norma": {
    "titolo": "TUIR (d.P.R. 917/1986), art. 15, comma 1, lettera c), e comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art15"
   }
  },
  "vitto": {
   "testo": "Vitto e alloggio non sono spese mediche né assistenza specifica: la struttura deve indicare a parte la quota agevolabile. In alcune Regioni una delibera fissa la percentuale della retta.",
   "norma": {
    "titolo": "TUIR (d.P.R. 917/1986), artt. 10, comma 1, lettera b), e 15, comma 1, lettera c)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art10"
   }
  },
  "tracciabile": {
   "testo": "La detrazione del 19% spetta solo se paghi con bonifico, carta o altro mezzo tracciabile; fanno eccezione medicinali, dispositivi medici e prestazioni di strutture pubbliche o accreditate con il Servizio sanitario.",
   "norma": {
    "titolo": "legge 160/2019, art. 1, commi 679 e 680",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2019-12-27;160~art1-com679"
   }
  },
  "tu2027": {
   "testo": "Dal 1° gennaio 2027 il TUIR è sostituito dal nuovo testo unico: deduzione all'art. 10, detrazione delle spese sanitarie all'art. 14, con le stesse regole.",
   "norma": {
    "titolo": "d.lgs. 19 giugno 2026, n. 117, artt. 10 e 14",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2026-06-19;117"
   }
  },
  "carta": {
   "testo": "Ogni ente che eroga servizi sociali deve avere e far conoscere la sua carta dei servizi: criteri di accesso, funzionamento, reclami. Senza carta non c'è accreditamento.",
   "norma": {
    "titolo": "legge 328/2000, art. 13",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2000-11-08;328~art13"
   }
  },
  "pai_struttura": {
   "testo": "In struttura il progetto individuale (PAI) si scrive dopo la valutazione, con la persona e la famiglia. Chiedi di vederlo e di partecipare agli aggiornamenti.",
   "norma": {
    "titolo": "d.lgs. 29/2024, art. 31, commi 1 e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2024-03-15;29~art31"
   }
  }
 }
};
