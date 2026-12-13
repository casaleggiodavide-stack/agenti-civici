// Fonti verificate per «Aspetto un bambino: congedi e aiuti». File generato da
// scripts/nascita-dati.py da nascita/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-13",
 "valori": {
  "fonte": "Circolare INPS 21 aprile 2026, n. 47 (paragrafi A.4, A.5, B.1, B.2, B.3 e B.4)",
  "url": "https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/04/Circolare_15242/Allegati/16731_Circolare-numero-47-del-21-04-2026.pdf",
  "anno": 2026,
  "retribuzione_artigiane_commercianti": 58.13,
  "retribuzione_agricole_autonome": 51.7,
  "colf_convenzionali": [
   [
    9.61,
    8.52
   ],
   [
    11.7,
    9.61
   ],
   [
    null,
    11.7
   ]
  ],
  "colf_convenzionale_oltre_24_ore": 6.2,
  "soglia_tre_mesi_in_piu": 9532.18,
  "massimale_gestione_separata": 122295,
  "reddito_parentale_oltre_9_mesi": 19885.13,
  "assegno_maternita_comuni": 2065.5,
  "isee_assegno_maternita_comuni": 20668.26,
  "assegno_maternita_stato": 2543.15,
  "bonus_nuovi_nati": 1000,
  "isee_bonus_nuovi_nati": 40000,
  "nido_massimo": 3600,
  "nido_minimo": 1500,
  "isee_nido": 40000
 },
 "numeri": {
  "maternita_mesi": 5,
  "maternita_percento": 0.8,
  "paternita_giorni": 10,
  "paternita_giorni_plurimo": 20,
  "paternita_mesi_prima": 2,
  "paternita_mesi_dopo": 5,
  "paternita_percento": 1,
  "preavviso_giorni": 5,
  "preavviso_giorni_orario": 2,
  "parentale_anni": 14,
  "parentale_anni_gestione_separata": 12,
  "parentale_mesi_genitore": 6,
  "parentale_mesi_padre_con_3": 7,
  "parentale_mesi_coppia": 10,
  "parentale_mesi_coppia_padre_3": 11,
  "parentale_mesi_solo": 11,
  "parentale_mesi_indennizzati": 9,
  "parentale_mesi_non_trasferibili": 3,
  "parentale_percento": 0.3,
  "parentale_mesi_80": 3,
  "parentale_anni_80": 6,
  "parentale_percento_80": 0.8,
  "parentale_mesi_autonome": 3,
  "parentale_mesi_gs_genitore": 3,
  "parentale_mesi_gs_coppia": 9,
  "riposi_ore": 2,
  "riposi_ore_sotto_6": 1,
  "riposi_soglia_orario": 6,
  "riposi_anni": 1,
  "licenziamento_anni": 1,
  "convalida_anni": 3,
  "disoccupata_giorni": 60,
  "comunicazione_nascita_giorni": 30,
  "dichiarazione_nascita_giorni": 10,
  "dichiarazione_ospedale_giorni": 3,
  "domande_bonus_giorni": 120,
  "affidamento_mesi_finestra": 5,
  "affidamento_mesi": 3,
  "tre_mesi_in_piu": 3,
  "professioniste_giorni_domanda": 180,
  "prescrizione_anni": 1,
  "nido_anni": 3
 },
 "regole": {
  "maternita_periodo": {
   "testo": "Il congedo di maternità dura cinque mesi: di regola i due mesi prima della data presunta del parto e i tre mesi dopo. Se il parto arriva dopo la data presunta, i giorni in più si aggiungono; se arriva prima, i giorni non goduti prima si aggiungono dopo il parto. In alternativa puoi lavorare fino al parto e prendere tutti e cinque i mesi dopo, se il medico specialista del Servizio sanitario e il medico competente del lavoro attestano che non ci sono rischi.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 16, commi 1 e 1.1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art16"
   }
  },
  "flessibilita": {
   "testo": "Puoi anche lavorare fino a un mese prima della data presunta e prendere i quattro mesi dopo il parto (flessibilità), con l'attestazione del medico specialista del Servizio sanitario e del medico competente del lavoro.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 20, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art20"
   }
  },
  "ricovero": {
   "testo": "Se il neonato è ricoverato, puoi sospendere il congedo dopo il parto e riprenderlo dalle dimissioni del bambino, una volta per figlio, con un certificato medico che dice che puoi tornare al lavoro.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 16-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art16bis"
   }
  },
  "interdizione": {
   "testo": "Con una gravidanza a rischio l'azienda sanitaria (ASL) può farti stare a casa prima dei due mesi; con un lavoro pericoloso per la gravidanza lo decide l'Ispettorato del lavoro. Il provvedimento dell'ASL arriva entro sette giorni dalla domanda.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 17, commi 2-4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art17"
   }
  },
  "documentazione": {
   "testo": "Il certificato di gravidanza con la data presunta del parto lo invia all'INPS il medico del Servizio sanitario, online. Entro trenta giorni dal parto comunichi la data di nascita (certificato di nascita o autocertificazione).",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 21, commi 1, 1-bis e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art21"
   }
  },
  "indennita_dipendenti": {
   "testo": "Durante il congedo di maternità hai un'indennità pari all'80% della retribuzione media globale giornaliera: lo stipendio del mese prima dell'inizio del congedo diviso per 30, più la quota giornaliera di tredicesima e delle altre mensilità. Di solito la anticipa il datore in busta paga; i contratti collettivi possono aggiungere il resto.",
   "norma": {
    "titolo": "D.lgs. 151/2001, artt. 22, comma 1, e 23, commi 1, 2 e 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art23"
   }
  },
  "disoccupate": {
   "testo": "Se sei disoccupata o sospesa, l'indennità di maternità ti spetta se il congedo inizia entro 60 giorni dalla fine del lavoro. Se inizia dopo i 60 giorni ma stai prendendo la NASpI, ricevi l'indennità di maternità al posto della NASpI.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 24, commi 2 e 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art24"
   }
  },
  "adozione_maternita": {
   "testo": "Per l'adozione il congedo di maternità dura cinque mesi dall'ingresso del bambino in famiglia (per l'adozione internazionale si può usare anche durante il soggiorno all'estero). Per l'affidamento sono tre mesi, da usare entro cinque mesi dall'affidamento.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 26, commi 1, 2, 3 e 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art26"
   }
  },
  "paternita": {
   "testo": "Il padre lavoratore dipendente ha dieci giorni lavorativi di congedo di paternità obbligatorio (venti per i gemelli), anche non di seguito ma non a ore, da due mesi prima della data presunta del parto a cinque mesi dopo la nascita, pagati al 100%. Li comunica per iscritto al datore almeno cinque giorni prima. Vale anche per il padre adottivo o affidatario e, dalla sentenza della Corte costituzionale 115/2025, per la madre intenzionale in una coppia di donne.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 27-bis, commi 1, 2, 4 e 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art27bis"
   }
  },
  "paternita_alternativo": {
   "testo": "Se la madre muore, è gravemente malata, abbandona il figlio o il figlio è affidato solo al padre, il padre può prendere tutto il congedo di maternità o la parte che resta.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 28",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art28"
   }
  },
  "parentale": {
   "testo": "Ogni genitore dipendente può stare a casa con il congedo parentale fino a sei mesi, entro i 14 anni del figlio; la coppia insieme al massimo dieci mesi, undici se il padre ne prende almeno tre (allora lui arriva a sette). Il genitore solo ha undici mesi. Preavviso al datore: almeno cinque giorni, due se lo prendi a ore.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 32, commi 1, 2 e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art32"
   }
  },
  "parentale_indennita": {
   "testo": "Del congedo parentale nove mesi in tutto sono pagati: tre per ciascun genitore (non si passano all'altro) e tre in alternativa tra i due. L'indennità è il 30% della retribuzione, entro i 14 anni del figlio. Tre mesi in tutto, tra i due genitori, sono pagati all'80% se li prendi entro i 6 anni del figlio. Oltre i nove mesi, il 30% solo con un reddito sotto 2,5 volte il trattamento minimo di pensione.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 34, commi 1 e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art34"
   }
  },
  "parentale_adozione": {
   "testo": "Per adozione e affidamento il congedo parentale si usa entro 14 anni dall'ingresso del bambino in famiglia, e comunque prima dei suoi 18 anni.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 36",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art36"
   }
  },
  "riposi": {
   "testo": "Nel primo anno del bambino la madre dipendente ha due ore di riposo al giorno (una se lavora meno di sei ore), pagate come ore di lavoro; con i gemelli sono il doppio. Il padre dipendente può averle se la madre non è dipendente, se non le usa lei, o se il figlio è affidato solo a lui. Per adozione e affidamento valgono nel primo anno dall'ingresso in famiglia.",
   "norma": {
    "titolo": "D.lgs. 151/2001, artt. 39, 40, 41 e 45",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art39"
   }
  },
  "licenziamento": {
   "testo": "La lavoratrice non può essere licenziata dall'inizio della gravidanza fino al primo anno del bambino: il licenziamento è nullo, salvo colpa grave, chiusura dell'azienda, fine del contratto a termine o prova non superata. Il divieto vale anche per il padre che prende il congedo di paternità, fino al primo anno del bambino. Per adozione e affidamento, fino a un anno dall'ingresso.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 54, commi 1, 3, 5, 7 e 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art54"
   }
  },
  "dimissioni": {
   "testo": "Se ti dimetti nel periodo in cui è vietato licenziarti non devi il preavviso e hai le indennità del licenziamento. Le dimissioni e le risoluzioni consensuali in gravidanza e nei primi tre anni del bambino (o dall'ingresso in famiglia) valgono solo dopo la convalida dell'Ispettorato territoriale del lavoro.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 55, commi 1, 2 e 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art55"
   }
  },
  "rientro": {
   "testo": "Dopo il congedo hai diritto a tornare nella stessa sede (o in un'altra dello stesso Comune) e alle stesse mansioni o a mansioni equivalenti, fino al primo anno del bambino.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 56, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art56"
   }
  },
  "colf": {
   "testo": "Colf, badanti e baby sitter hanno il congedo di maternità e l'indennità dell'80%, pagata direttamente dall'INPS sulle retribuzioni convenzionali, se hanno 26 contributi settimanali nell'anno prima del congedo o 52 nei due anni prima. Per il lavoro domestico la legge non prevede il congedo parentale pagato né i riposi giornalieri.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 62 e scheda INPS «Indennità per congedo di maternità e di paternità alternativo per lavoratrici e lavoratori dipendenti»",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art62"
   }
  },
  "gestione_separata": {
   "testo": "Se sei iscritta solo alla Gestione separata INPS (collaboratrice o professionista senza cassa) l'indennità di maternità è l'80% di 1/365 del reddito degli ultimi 12 mesi per ogni giorno dei cinque mesi, anche se continui a lavorare. Serve almeno un mese di contributi pieni nei 12 mesi prima.",
   "norma": {
    "titolo": "D.lgs. 151/2001, artt. 64 e 64-ter, e scheda INPS sulla Gestione separata",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.indennit-di-maternit-paternit-per-lavoratrici-e-lavoratori-iscritti-alla-gestione-separata-58666.indennit-di-maternit-paternit-per-lavoratrici-e-lavoratori-iscritti-alla-gestione-separata.html"
   }
  },
  "gs_parentale": {
   "testo": "Nella Gestione separata ogni genitore ha tre mesi di congedo parentale pagati al 30% del reddito, più tre mesi in alternativa tra i due (nove in tutto), entro i 12 anni del figlio. Servono tre mesi di contributi nei 12 mesi prima; nel primo anno del bambino basta avere diritto all'indennità di maternità o paternità.",
   "norma": {
    "titolo": "Legge 81/2017, art. 8, commi 4, 5 e 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2017-05-22;81~art8"
   }
  },
  "autonome": {
   "testo": "Artigiane, commercianti, coltivatrici dirette e imprenditrici agricole hanno un'indennità giornaliera per i due mesi prima del parto e i tre dopo: l'80% di una retribuzione fissata ogni anno (2026: 58,13 euro al giorno per artigiane e commercianti, 51,70 per le agricole). Serve essere iscritte e in regola con i contributi. La domanda si fa dopo il parto.",
   "norma": {
    "titolo": "D.lgs. 151/2001, artt. 66 e 68, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art68"
   }
  },
  "autonome_parentale": {
   "testo": "Le lavoratrici e i lavoratori autonomi (artigiani, commercianti, agricoli) hanno tre mesi di congedo parentale pagato entro il primo anno del bambino, al 30% della stessa retribuzione giornaliera fissata per l'anno.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 69",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art69"
   }
  },
  "professioniste": {
   "testo": "Le libere professioniste iscritte a una cassa hanno dalla cassa un'indennità per i due mesi prima e i tre dopo il parto: l'80% di cinque dodicesimi del reddito professionale di due anni prima, con un minimo e un massimo. La domanda va alla cassa dal sesto mese di gravidanza ed entro 180 giorni dal parto.",
   "norma": {
    "titolo": "D.lgs. 151/2001, artt. 70 e 71",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art70"
   }
  },
  "tre_mesi_in_piu": {
   "testo": "Le iscritte alla Gestione separata, le autonome e le libere professioniste che l'anno prima della maternità hanno dichiarato un reddito sotto la soglia (9.532,18 euro per il 2026) hanno l'indennità di maternità per altri tre mesi dopo la fine dei cinque.",
   "norma": {
    "titolo": "Legge 234/2021, art. 1, comma 239",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2021-12-30;234~art1"
   }
  },
  "auu": {
   "testo": "L'Assegno unico spetta per ogni figlio dal settimo mese di gravidanza. Se prendi già l'assegno per altri figli, comunica la nascita all'INPS entro 120 giorni per averlo dal settimo mese di gravidanza; se è il primo figlio fai la domanda all'INPS appena nasce.",
   "norma": {
    "titolo": "D.lgs. 230/2021, art. 6, commi 2 e 3, e scheda INPS sull'Assegno unico",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2021-12-21;230~art6"
   }
  },
  "nuovi_nati": {
   "testo": "Bonus nuovi nati: 1.000 euro una volta per ogni figlio nato, adottato o in affido preadottivo dal 2025, con ISEE per le prestazioni familiari fino a 40.000 euro (senza contare l'Assegno unico). La domanda va fatta all'INPS entro 120 giorni dalla nascita o dall'ingresso in famiglia, altrimenti si perde.",
   "norma": {
    "titolo": "Legge 207/2024, art. 1, comma 206, e scheda INPS «Bonus nuovi nati» (circolare 45/2026)",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.bonus-nuovi-nati.html"
   }
  },
  "nido": {
   "testo": "Bonus asilo nido: per i bambini sotto i tre anni, fino a 3.600 euro l'anno per i nati dal 2024 con ISEE minorenni fino a 40.000 euro, 1.500 euro senza ISEE o sopra. Dal 2026 la domanda vale fino ad agosto dell'anno dei tre anni del bambino; ogni anno indichi i mesi.",
   "norma": {
    "titolo": "Legge 232/2016, art. 1, comma 355, e scheda INPS «Bonus asilo nido» (circolare 29/2026)",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.bonus-asilo-nido-e-forme-di-supporto-presso-la-propria-abitazione-51105.bonus-asilo-nido-e-forme-di-supporto-presso-la-propria-abitazione.html"
   }
  },
  "assegni_maternita": {
   "testo": "Se non hai l'indennità di maternità dal lavoro, o ne hai una bassa, puoi chiedere al Comune l'assegno di maternità (2.065,50 euro per le nascite del 2026, ISEE fino a 20.668,26 euro); con almeno tre mesi di contributi di maternità c'è l'assegno dello Stato (2.543,15 euro).",
   "norma": {
    "titolo": "Circolare INPS 47/2026, paragrafi B.2 e B.3 (d.lgs. 151/2001, artt. 74 e 75)",
    "url": "https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/04/Circolare_15242/Allegati/16731_Circolare-numero-47-del-21-04-2026.pdf"
   }
  },
  "dichiarazione_nascita": {
   "testo": "La nascita si dichiara entro tre giorni alla direzione dell'ospedale, oppure entro dieci giorni all'ufficio di stato civile del Comune in cui è nato il bambino o del Comune di residenza.",
   "norma": {
    "titolo": "D.P.R. 396/2000, art. 30, commi 4 e 7",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:2000-11-03;396~art30"
   }
  },
  "domanda_maternita": {
   "testo": "Le dipendenti del settore privato, le colf e le disoccupate fanno la domanda di maternità all'INPS online (o con un patronato) prima dei due mesi che precedono la data presunta del parto, e comunque non oltre un anno dalla fine del congedo: dopo il diritto si prescrive. Le dipendenti pubbliche si rivolgono alla loro amministrazione.",
   "norma": {
    "titolo": "Scheda INPS «Indennità per congedo di maternità e di paternità alternativo per lavoratrici e lavoratori dipendenti»",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50586.indennit-per-congedo-di-maternit-e-di-paternit-alternativo-per-lavoratrici-e-lavoratori-dipendenti.html"
   }
  },
  "domanda_parentale": {
   "testo": "La domanda di congedo parentale va all'INPS prima dell'inizio: se arriva dopo, sono pagati solo i giorni successivi alla domanda. L'indennità la anticipa il datore in busta paga. Le dipendenti e i dipendenti pubblici fanno domanda alla loro amministrazione.",
   "norma": {
    "titolo": "Scheda INPS «Indennità di congedo parentale per lavoratrici e lavoratori dipendenti»",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50583.indennit-di-congedo-parentale-per-lavoratrici-e-lavoratori-dipendenti.html"
   }
  },
  "domanda_paternita": {
   "testo": "Per il congedo di paternità il dipendente privato non fa domanda all'INPS: basta la comunicazione scritta al datore. La domanda all'INPS serve solo quando paga direttamente l'INPS (lavoro domestico, agricolo, stagionale, spettacolo, disoccupati). I dipendenti pubblici si rivolgono alla loro amministrazione.",
   "norma": {
    "titolo": "Scheda INPS «Congedo di paternità obbligatorio»",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.congedo-di-paternit-obbligatorio-58988.congedo-di-paternit-obbligatorio.html"
   }
  }
 },
 "avvertenze": [
  "La legge di bilancio 2027 è in approvazione. Il disegno di legge approvato dal Consiglio dei ministri il 28/10/2026 prevede che i mesi di congedo parentale pagati all'80% entro i 6 anni passino da tre a quattro (cinque per il secondo figlio, sei dal terzo), un buono fino a 500 euro al mese per tre mesi per i genitori autonomi e un fondo di risparmio per i nati dal 2027. Non è ancora legge: qui ci sono solo le regole in vigore a dicembre 2026. Ricontrolla dopo il 1° gennaio 2027.",
  "Gli importi fissi (58,13 euro al giorno per artigiane e commercianti, soglia di 9.532,18 euro, assegni di maternità) sono quelli del 2026: per gli eventi del 2027 l'INPS pubblica i nuovi valori in primavera.",
  "Le indennità sono stime lorde fatte con i numeri che inserisci tu. L'importo vero lo calcola l'INPS (o il datore in busta paga) sui dati del tuo lavoro; alcuni contratti collettivi aggiungono una parte, fino al 100%: controlla il tuo.",
  "Dal 1° gennaio 2027 entrano in vigore i nuovi testi unici fiscali: le regole sui congedi non cambiano, ma i riferimenti al reddito dichiarato potrebbero cambiare nome."
 ],
 "rimandi": [
  {
   "titolo": "INPS: domande di maternità e paternità (servizio online)",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50586.indennit-per-congedo-di-maternit-e-di-paternit-alternativo-per-lavoratrici-e-lavoratori-dipendenti.html"
  },
  {
   "titolo": "INPS: congedo parentale dei dipendenti",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50583.indennit-di-congedo-parentale-per-lavoratrici-e-lavoratori-dipendenti.html"
  },
  {
   "titolo": "INPS: congedo di paternità obbligatorio",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.congedo-di-paternit-obbligatorio-58988.congedo-di-paternit-obbligatorio.html"
  },
  {
   "titolo": "INPS: maternità e paternità per la Gestione separata",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.indennit-di-maternit-paternit-per-lavoratrici-e-lavoratori-iscritti-alla-gestione-separata-58666.indennit-di-maternit-paternit-per-lavoratrici-e-lavoratori-iscritti-alla-gestione-separata.html"
  },
  {
   "titolo": "INPS: congedo parentale per la Gestione separata",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50290.indennit-per-congedo-parentale-per-lavoratrici-e-lavoratori-iscritti-alla-gestione-separata.html"
  },
  {
   "titolo": "INPS: maternità e paternità per le lavoratrici e i lavoratori autonomi",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.indennit-di-maternit-paternit-per-lavoratrici-e-lavoratori-autonomi-50585.indennit-di-maternit-paternit-per-lavoratrici-e-lavoratori-autonomi.html"
  },
  {
   "titolo": "INPS: Assegno unico e universale",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.assegno-unico-e-universale-per-i-figli-a-carico-55984.assegno-unico-e-universale-per-i-figli-a-carico.html"
  }
 ],
 "bilancio_2027": {
  "titolo": "Consiglio dei ministri, comunicato n. 195 del 28/10/2026 (disegno di legge di bilancio 2027)",
  "url": "https://www.governo.it/it/articolo/comunicato-stampa-del-consiglio-dei-ministri-n-195/32973"
 }
};
