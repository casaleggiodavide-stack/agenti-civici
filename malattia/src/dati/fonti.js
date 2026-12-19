// Fonti verificate per «Malattia: visite fiscali e stipendio». File generato da
// scripts/malattia-dati.py da malattia/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-19",
 "regole": {
  "certificato": {
   "testo": "Il medico che ti visita manda il certificato all'INPS per via telematica. Annota il numero di protocollo (PUC) e controlla i tuoi dati e l'indirizzo dove sei reperibile: ne rispondi tu.",
   "norma": {
    "titolo": "D.l. 663/1979, convertito dalla legge 33/1980, art. 2; INPS, «Certificazione di malattia e visite mediche di controllo», settembre 2026",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:1979-12-30;663~art2"
   }
  },
  "avviso": {
   "testo": "Avvisa subito il datore di lavoro, nei modi e negli orari del tuo contratto, e digli l'indirizzo dove sei reperibile. Il certificato telematico ti evita di mandare l'attestato, non di avvisare. Se te lo chiede, dagli il numero di protocollo.",
   "norma": {
    "titolo": "INPS, «FAQ Certificati di malattia telematici»",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/allegati/FAQ_Certificati_di_malattia_telematici.pdf"
   }
  },
  "cartaceo": {
   "testo": "Solo se l'invio telematico non è possibile, il medico ti dà il certificato su carta: entro due giorni dal rilascio mandi l'originale all'INPS e l'attestato senza diagnosi al datore di lavoro. Per ogni giorno di ritardo non giustificato perdi l'indennità.",
   "giorni": 2,
   "norma": {
    "titolo": "D.l. 663/1979, art. 2, secondo comma; INPS, «Indennità di malattia e visite mediche di controllo»",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit--di-malattia-e-visite-mediche-di-controllo.html"
   }
  },
  "decorrenza": {
   "testo": "L'INPS riconosce la malattia dal giorno in cui il medico rilascia il certificato. Dal 4 settembre 2026 riconosce anche il giorno prima, con visita a domicilio o in ambulatorio, se il medico scrive che sei malato da quel giorno e se quel giorno non è sabato, domenica o festivo.",
   "giorni": 1,
   "dal": "2026-09-04",
   "norma": {
    "titolo": "INPS, circolare n. 92 del 4 settembre 2026",
    "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2026.09.circolare-numero-92-del-04-09-2026_15361.html"
   }
  },
  "televisita": {
   "testo": "La legge ammette che il medico certifichi dati constatati con sistemi di telemedicina, ma i casi e i modi li fissa un accordo tra Stato e Regioni. Finché il medico non ti conferma che può farlo, vai in ambulatorio o chiedi la visita a domicilio.",
   "norma": {
    "titolo": "D.lgs. 165/2001, art. 55-quinquies, comma 3, modificato dalla legge 182/2025, art. 58",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-30;165~art55quinquies"
   }
  },
  "rientro": {
   "testo": "Se guarisci prima, devi farti correggere la data di fine dal medico prima di tornare al lavoro. Se a fine prognosi non sei guarito, serve un certificato di continuazione.",
   "norma": {
    "titolo": "INPS, «Certificazione di malattia e visite mediche di controllo», settembre 2026, passo 11",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/inpscomunica/2026/Certificazione_malattia_visite_mediche_controllo.pdf"
   }
  },
  "pubblico_certificato": {
   "testo": "Nel pubblico impiego, se l'assenza supera dieci giorni e in ogni caso dopo la seconda malattia nell'anno, vale solo il certificato di una struttura pubblica o di un medico convenzionato con il Servizio sanitario.",
   "giorni": 10,
   "norma": {
    "titolo": "D.lgs. 165/2001, art. 55-septies, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-30;165~art55septies"
   }
  },
  "fasce": {
   "testo": "Le fasce di reperibilità sono dalle 10 alle 12 e dalle 17 alle 19, tutti i giorni coperti dal certificato, compresi sabati, domeniche e festivi.",
   "mattina": "10-12",
   "pomeriggio": "17-19",
   "norma": {
    "titolo": "INPS, «Indennità di malattia e visite mediche di controllo» (aggiornata il 21 settembre 2026)",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit--di-malattia-e-visite-mediche-di-controllo.html"
   }
  },
  "fasce_pubblico": {
   "testo": "Anche per i dipendenti pubblici le fasce sono 10-12 e 17-19. Il TAR del Lazio ha annullato quelle più lunghe (9-13 e 15-18) e l'INPS applica gli orari del privato fino a nuove disposizioni.",
   "norma": {
    "titolo": "INPS, messaggio n. 4640 del 22 dicembre 2023 (TAR Lazio, sentenza 16305/2023)",
    "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2023.12.messaggio-numero-4640-del-22-12-2023_14389.html"
   }
  },
  "esenzioni_privato": {
   "testo": "Nel settore privato non devi rispettare le fasce se l'assenza dipende da una patologia grave che richiede terapie salvavita o da un'invalidità riconosciuta almeno al 67%. Il medico deve segnarlo sul certificato. L'INPS può comunque controllare, con un appuntamento.",
   "soglia": 67,
   "norma": {
    "titolo": "INPS, circolare n. 95 del 7 giugno 2016 (decreto del Ministero del lavoro 11 gennaio 2016)",
    "url": "https://servizi2.inps.it/CircolariZIP/Circolare%20numero%2095%20del%2007-06-2016.pdf"
   }
  },
  "esenzioni_pubblico": {
   "testo": "Nel pubblico non devi rispettare le fasce per patologie gravi con terapie salvavita, per una causa di servizio riconosciuta con le menomazioni più gravi (prime tre categorie della tabella A o tabella E) o per stati legati a un'invalidità riconosciuta almeno al 67%.",
   "soglia": 67,
   "norma": {
    "titolo": "Decreto 17 ottobre 2017, n. 206, art. 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidenza.consiglio.ministri.dipartimento.funzione.pubblica:decreto:2017-10-17;206~art4"
   }
  },
  "giustificati": {
   "testo": "Puoi uscire nelle fasce solo per visite urgenti o accertamenti che non si possono fare in altri orari, per gravi motivi personali o familiari che puoi provare, o per forza maggiore. Conserva il documento con la data e l'ora.",
   "norma": {
    "titolo": "INPS, «Certificazione di malattia e visite mediche di controllo», settembre 2026, passo 7",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/inpscomunica/2026/Certificazione_malattia_visite_mediche_controllo.pdf"
   }
  },
  "pubblico_uscita": {
   "testo": "Nel pubblico, se devi uscire nelle fasce per una visita, un esame o un altro giustificato motivo, avvisa prima l'amministrazione: lo comunica lei all'INPS.",
   "norma": {
    "titolo": "D.lgs. 165/2001, art. 55-septies, comma 5-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-30;165~art55septies"
   }
  },
  "sanzioni": {
   "testo": "Assente alla visita senza giustificato motivo: la prima volta perdi l'indennità fino a dieci giorni dall'inizio della malattia; la seconda volta perdi anche metà dell'indennità per i giorni che restano; dalla terza non prendi più nulla. Non si perdono i giorni di ricovero e quelli già confermati da una visita.",
   "giorni": 10,
   "percentuale": 50,
   "norma": {
    "titolo": "D.l. 463/1983, convertito dalla legge 638/1983, art. 5, comma 14 (Corte costituzionale 78/1988); INPS, «Indennità di malattia e visite mediche di controllo»",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:1983-09-12;463~art5"
   }
  },
  "ambulatorio": {
   "testo": "Se il medico non ti trova, ti lascia un invito a presentarti all'ambulatorio dell'INPS. Vacci nel giorno scritto, salvo che tu sia già tornato al lavoro: in questo caso avvisa l'INPS. In ogni caso devi giustificare l'assenza.",
   "norma": {
    "titolo": "INPS, «Certificazione di malattia e visite mediche di controllo», settembre 2026, passo 9",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/inpscomunica/2026/Certificazione_malattia_visite_mediche_controllo.pdf"
   }
  },
  "indirizzo": {
   "testo": "Se cambi indirizzo durante la malattia, dillo prima all'INPS con lo «Sportello al cittadino per le visite mediche di controllo» e al datore di lavoro. Il servizio non serve per le uscite brevi, come una visita o una terapia.",
   "norma": {
    "titolo": "INPS, circolare n. 106 del 23 settembre 2020",
    "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2020.09.circolare-numero-106-del-23-09-2020_11437.html"
   }
  },
  "dissenso": {
   "testo": "Se il medico fiscale ti dichiara guarito e non sei d'accordo, devi dirlo subito, durante la visita, e farlo scrivere nel verbale: il giudizio definitivo spetta all'ufficio medico legale dell'INPS.",
   "norma": {
    "titolo": "Decreto 17 ottobre 2017, n. 206, art. 8 (dipendenti pubblici)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidenza.consiglio.ministri.dipartimento.funzione.pubblica:decreto:2017-10-17;206~art8"
   }
  },
  "controllo_datore": {
   "testo": "Il datore di lavoro non può mandarti un medico suo: il controllo passa dai servizi pubblici, oggi l'INPS.",
   "norma": {
    "titolo": "Legge 300/1970 (Statuto dei lavoratori), art. 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1970-05-20;300~art5"
   }
  },
  "indennita": {
   "testo": "L'INPS paga dal quarto giorno: il 50% della retribuzione media giornaliera fino al ventesimo, il 66,66% dal ventunesimo al centottantesimo. Di solito la anticipa il datore in busta paga.",
   "dal_giorno": 4,
   "percentuale": 50,
   "soglia_giorni": 20,
   "percentuale_dopo": 66.66,
   "massimo_giorni": 180,
   "norma": {
    "titolo": "INPS, «Indennità di malattia e visite mediche di controllo»; legge 138/1943, art. 6",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit--di-malattia-e-visite-mediche-di-controllo.html"
   }
  },
  "carenza": {
   "testo": "I primi tre giorni (la «carenza») l'INPS non li paga: li paga il datore di lavoro se lo prevede il contratto.",
   "giorni": 3,
   "norma": {
    "titolo": "INPS, «Indennità di malattia e visite mediche di controllo»",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit--di-malattia-e-visite-mediche-di-controllo.html"
   }
  },
  "pubblici_esercizi": {
   "testo": "Per i dipendenti di bar, ristoranti, altri pubblici esercizi e laboratori di pasticceria l'indennità è dell'80% per tutta la malattia.",
   "percentuale": 80,
   "norma": {
    "titolo": "INPS, «Indennità di malattia e visite mediche di controllo»",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit--di-malattia-e-visite-mediche-di-controllo.html"
   }
  },
  "esclusi": {
   "testo": "L'INPS non paga la malattia agli impiegati dell'industria, ai quadri dell'industria e dell'artigianato, ai dirigenti, ai portieri, a colf e badanti e ai lavoratori autonomi. A impiegati, quadri e dirigenti la paga il datore di lavoro, secondo il contratto.",
   "norma": {
    "titolo": "INPS, «Indennità di malattia e visite mediche di controllo»; codice civile, art. 2110",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit--di-malattia-e-visite-mediche-di-controllo.html"
   }
  },
  "ricovero": {
   "testo": "Durante il ricovero, se non hai familiari a carico, l'indennità scende ai due quinti; il giorno delle dimissioni torna intera.",
   "quota": "2/5",
   "norma": {
    "titolo": "INPS, «Indennità di malattia e visite mediche di controllo»",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit--di-malattia-e-visite-mediche-di-controllo.html"
   }
  },
  "retribuzione": {
   "testo": "La retribuzione media giornaliera si ricava dalla retribuzione mensile, con la quota di tredicesima e quattordicesima, divisa per 26 per gli operai e per 30 per gli impiegati. Agli operai non si pagano domeniche e festivi.",
   "divisore_operai": 26,
   "divisore_impiegati": 30,
   "norma": {
    "titolo": "INPS, circolare n. 30 del 3 marzo 2010, punto 3.1; INPS, «Sportello malattia a pagamento diretto»",
    "url": "https://servizi2.inps.it/CircolariZIP/Circolare%20numero%2030%20del%2003-03-2010.pdf"
   }
  },
  "ricaduta": {
   "testo": "Se ti riammali della stessa malattia entro 30 giorni, il medico può segnare «ricaduta»: l'INPS la tratta come un unico evento.",
   "giorni": 30,
   "norma": {
    "titolo": "INPS, circolare n. 136 del 25 luglio 2003, punti 5 e 6",
    "url": "https://servizi2.inps.it/circolariZip/Circolare%20numero%20136%20del%2025-7-2003.pdf"
   }
  },
  "termine": {
   "testo": "Con il contratto a termine l'indennità spetta per un numero di giorni pari a quelli lavorati nei dodici mesi prima della malattia: almeno 30, al massimo 180. Finisce con il contratto.",
   "minimo_giorni": 30,
   "massimo_giorni": 180,
   "norma": {
    "titolo": "D.l. 463/1983, convertito dalla legge 638/1983, art. 5, commi 1-3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:1983-09-12;463~art5"
   }
  },
  "disoccupati": {
   "testo": "Se avevi un contratto a tempo indeterminato e ti ammali entro 60 giorni dalla fine o dalla sospensione del lavoro, l'INPS ti paga i due terzi della misura normale, fino a 180 giorni nell'anno.",
   "giorni": 60,
   "quota": "2/3",
   "norma": {
    "titolo": "INPS, «Indennità di malattia e visite mediche di controllo»",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.indennit--di-malattia-e-visite-mediche-di-controllo.html"
   }
  },
  "diretto": {
   "testo": "Se il datore non anticipa l'indennità (contratti a termine per i giorni in più, stagionali, agricoli a termine, disoccupati, aziende in crisi) la paga l'INPS: comunica i dati con lo «Sportello malattia a pagamento diretto».",
   "norma": {
    "titolo": "INPS, «Sportello malattia a pagamento diretto» (1° luglio 2026)",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.sportello-malattia-a-pagamento-diretto.html"
   }
  },
  "impiegati_minimo": {
   "testo": "Per gli impiegati la legge fissa un minimo: il posto è conservato per 3 mesi fino a dieci anni di servizio e per 6 mesi oltre i dieci; paga intera per il primo mese (i primi due oltre i dieci anni), metà per i mesi che restano. I contratti di solito danno di più.",
   "mesi_fino10": 3,
   "mesi_oltre10": 6,
   "norma": {
    "titolo": "R.d.l. 1825/1924 (impiego privato), art. 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto.legge:1924-11-13;1825~art6"
   }
  },
  "pubblico_10": {
   "testo": "Nel pubblico, nei primi dieci giorni di ogni malattia prendi lo stipendio base ma non le indennità e il salario accessorio. La trattenuta non si applica al ricovero in strutture del Servizio sanitario, all'infortunio sul lavoro, alla causa di servizio e alle gravi patologie con terapie salvavita.",
   "giorni": 10,
   "norma": {
    "titolo": "D.l. 112/2008, convertito dalla legge 133/2008, art. 71, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2008-06-25;112~art71"
   }
  },
  "pubblico_durata": {
   "testo": "Nei ministeri, nelle agenzie e negli enti come l'INPS il posto è conservato per 18 mesi, sommando le malattie degli ultimi tre anni: stipendio intero per 9 mesi, 90% per i 3 successivi, 50% per gli ultimi 6. Nei casi gravi puoi chiedere altri 18 mesi, non pagati. Sanità, Comuni e scuola hanno il loro contratto: controllalo.",
   "mesi": 18,
   "mesi_anni": 3,
   "mesi_interi": 9,
   "mesi_90": 3,
   "mesi_50": 6,
   "norma": {
    "titolo": "CCNL comparto Funzioni centrali 2022-2024 del 27 gennaio 2025, art. 24",
    "url": "https://www.tribunale.roma.it/AmministrazioneTrasparente%5CMod_962_928/CCNL%20Funzioni%20centrali%20tirennio%202022-2024.pdf"
   }
  },
  "pubblico_salvavita": {
   "testo": "Nelle Funzioni centrali i giorni di ricovero, day hospital, terapia salvavita, visite ed esami collegati e quelli per gli effetti collaterali delle terapie non contano nel comporto e sono pagati per intero. Il riconoscimento va chiesto: vale dalla data in cui la patologia è riconosciuta.",
   "norma": {
    "titolo": "CCNL comparto Funzioni centrali 2025-2027, art. 27",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/file-at/amministrazione-trasparente/documenti/personale/CCNL_CFC_2025-2027.pdf"
   }
  },
  "importi_anno": {
   "testo": "Nel 2026 l'indennità di malattia della Gestione separata è di 26,80, 40,21 o 53,61 euro al giorno secondo i mesi di contributi; per ricovero e malattie gravi il doppio. Spetta solo se il reddito dell'anno prima, soggetto alla Gestione separata, non supera 84.424,90 euro.",
   "anno": 2026,
   "massimale": 122295,
   "giornaliero": 335.05,
   "limite_reddito": 84424.9,
   "norma": {
    "titolo": "INPS, circolare n. 47 del 21 aprile 2026",
    "url": "https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/04/Circolare_15242/Allegati/16731_Circolare-numero-47-del-21-04-2026.pdf"
   }
  },
  "separata": {
   "testo": "Chi è iscritto solo alla Gestione separata, non è pensionato e ha almeno un mese di contributi pieni negli ultimi dodici prende l'indennità per un sesto dei giorni lavorati nell'ultimo anno: almeno 20, al massimo 61 giorni nell'anno. Sotto i quattro giorni di malattia non spetta nulla.",
   "minimo_giorni": 20,
   "massimo_giorni": 61,
   "dal_giorno": 4,
   "norma": {
    "titolo": "INPS, «Malattia e degenza ospedaliera per lavoratori iscritti alla Gestione Separata»; legge 296/2006, art. 1, comma 788; d.l. 201/2011, art. 24, comma 26",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.malattia-e-degenza-ospedaliera-per-iscritti-alla-gestione-separata-50086.malattia-e-degenza-ospedaliera-per-lavoratori-iscritti-alla-gestione-separata.html"
   }
  },
  "separata_grave": {
   "testo": "Nella Gestione separata il ricovero, e la malattia dovuta a terapie oncologiche o a gravi patologie croniche che impediscono del tutto di lavorare, sono pagati il doppio e fino a 180 giorni l'anno. Per la malattia grave serve il modello SR06 con i documenti medici.",
   "massimo_giorni": 180,
   "norma": {
    "titolo": "Legge 81/2017, art. 8, comma 10; INPS, «Malattia e degenza ospedaliera per lavoratori iscritti alla Gestione Separata»",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2017-05-22;81~art8"
   }
  },
  "separata_domanda": {
   "testo": "Per il ricovero la domanda all'INPS è obbligatoria, entro 180 giorni dalle dimissioni.",
   "giorni": 180,
   "norma": {
    "titolo": "INPS, «Malattia e degenza ospedaliera per lavoratori iscritti alla Gestione Separata»",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.malattia-e-degenza-ospedaliera-per-iscritti-alla-gestione-separata-50086.malattia-e-degenza-ospedaliera-per-lavoratori-iscritti-alla-gestione-separata.html"
   }
  },
  "professionisti": {
   "testo": "Se lavori in modo continuativo per un committente, puoi chiedere di sospendere il lavoro fino a 150 giorni nell'anno senza perdere il contratto, senza compenso, salvo che il committente non abbia più interesse. Se la malattia dura più di 60 giorni puoi sospendere i contributi, fino a due anni.",
   "giorni": 150,
   "norma": {
    "titolo": "Legge 81/2017, art. 14",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2017-05-22;81~art14"
   }
  },
  "autonomi": {
   "testo": "Artigiani, commercianti e coltivatori diretti non hanno un'indennità INPS di malattia. Anche le tutele della legge sul lavoro autonomo li escludono, perché sono piccoli imprenditori.",
   "norma": {
    "titolo": "INPS, «Indennità di malattia e visite mediche di controllo»; legge 81/2017, art. 1, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2017-05-22;81~art1"
   }
  },
  "colf_paga": {
   "testo": "Per colf e badanti la malattia la paga la famiglia, non l'INPS: al massimo 8, 10 o 15 giorni nell'anno secondo l'anzianità (fino a 6 mesi, fino a 2 anni, oltre). Metà paga per i primi tre giorni di fila, paga intera dal quarto.",
   "giorni_fino6": 8,
   "giorni_6m2a": 10,
   "giorni_oltre2": 15,
   "percentuale": 50,
   "percentuale_dopo": 100,
   "dal_giorno": 4,
   "norma": {
    "titolo": "CCNL lavoro domestico del 28 ottobre 2025, art. 27, comma 7",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "colf_posto": {
   "testo": "Il posto di colf e badanti è conservato per 10 giorni fino a 6 mesi di anzianità (finita la prova), 45 fino a 2 anni, 180 oltre, contati nei 365 giorni dall'evento. Con una malattia oncologica documentata dall'ASL i giorni aumentano della metà.",
   "giorni_fino6": 10,
   "giorni_6m2a": 45,
   "giorni_oltre2": 180,
   "aumento": 50,
   "norma": {
    "titolo": "CCNL lavoro domestico del 28 ottobre 2025, art. 27, commi 4-6",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "colf_certificato": {
   "testo": "Colf e badanti devono avvisare la famiglia prima dell'inizio del lavoro e consegnare il certificato, fatto entro il giorno dopo l'inizio della malattia, entro due giorni dal rilascio. Chi vive in casa non deve mandarlo, salvo richiesta o malattia lontano da casa.",
   "giorni": 2,
   "norma": {
    "titolo": "CCNL lavoro domestico del 28 ottobre 2025, art. 27, commi 1-3",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "comporto": {
   "testo": "Finché dura il «comporto», cioè il periodo in cui il posto è conservato, il datore non può licenziarti per le assenze di malattia. Quanto dura lo dice il contratto collettivo. Finito il comporto può licenziarti, con il preavviso.",
   "norma": {
    "titolo": "Codice civile, art. 2110, secondo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2110"
   }
  },
  "comporto_disabili": {
   "testo": "Se hai una disabilità, il datore deve valutare soluzioni ragionevoli prima di licenziarti per le assenze. La Corte di giustizia UE ha detto che lo stesso comporto per tutti è ammesso solo se non impedisce queste soluzioni, e che un'aspettativa non pagata uguale per tutti non basta.",
   "norma": {
    "titolo": "D.lgs. 216/2003, art. 3, comma 3-bis; Corte di giustizia UE, 11 settembre 2025, C-5/24",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2003-07-09;216~art3"
   }
  },
  "impugnazione": {
   "testo": "Se ti licenziano per aver superato il comporto e il conto non torna, hai 60 giorni da quando ricevi la lettera per contestare il licenziamento per iscritto.",
   "giorni": 60,
   "norma": {
    "titolo": "Legge 604/1966, art. 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1966-07-15;604~art6"
   }
  },
  "congedo_cure": {
   "testo": "Con un'invalidità civile riconosciuta sopra il 50% puoi chiedere ogni anno fino a 30 giorni di congedo per cure, pagati come la malattia: non contano nel comporto.",
   "giorni": 30,
   "soglia": 50,
   "norma": {
    "titolo": "D.lgs. 119/2011, art. 7",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2011-07-18;119~art7"
   }
  },
  "congedo_24": {
   "testo": "Con una malattia oncologica, invalidante o cronica e un'invalidità almeno al 74%, i dipendenti pubblici e privati possono chiedere un congedo fino a 24 mesi, anche a pezzi. Il posto è conservato, ma senza stipendio e senza poter fare altri lavori. Parte quando hai finito le altre assenze giustificate.",
   "mesi": 24,
   "soglia": 74,
   "dal": "2025-08-09",
   "norma": {
    "titolo": "Legge 106/2025, art. 1, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2025-07-18;106~art1"
   }
  },
  "congedo_contributi": {
   "testo": "Il congedo non conta per la pensione, ma puoi coprirlo: con il riscatto, anche dopo, o con i contributi volontari, da chiedere all'INPS.",
   "norma": {
    "titolo": "INPS, circolari n. 108 del 22 ottobre 2026 e n. 121 dell'11 dicembre 2026",
    "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2026.10.circolare-numero-108-del-22-10-2026_16399.html"
   }
  },
  "agile": {
   "testo": "Finito il congedo di 24 mesi hai la precedenza per il lavoro agile, se le tue mansioni lo permettono.",
   "norma": {
    "titolo": "Legge 106/2025, art. 1, comma 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2025-07-18;106~art1"
   }
  },
  "ore_10": {
   "testo": "Dal 1° gennaio 2026 hai 10 ore l'anno in più di permesso per visite, esami e cure, con un'invalidità almeno al 74% per una malattia oncologica, invalidante o cronica. Altre 10 ore spettano per ogni figlio minorenne nella stessa situazione. Nel privato sono pagate al 66,66%.",
   "ore": 10,
   "soglia": 74,
   "percentuale": 66.66,
   "dal": "2026-01-01",
   "norma": {
    "titolo": "Legge 106/2025, art. 2; INPS, circolare n. 152 del 19 dicembre 2025",
    "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2025.12.circolare-numero-152-del-19-12-2025_15110.html"
   }
  },
  "autonomi_300": {
   "testo": "Se lavori in modo continuativo per un committente e hai una malattia oncologica, invalidante o cronica con invalidità almeno al 74%, la sospensione del lavoro può arrivare a 300 giorni nell'anno.",
   "giorni": 300,
   "soglia": 74,
   "norma": {
    "titolo": "Legge 106/2025, art. 1, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2025-07-18;106~art1"
   }
  },
  "part_time": {
   "testo": "Con una malattia oncologica o una grave patologia cronica che peggiora, se la commissione medica dell'ASL accerta che la tua capacità di lavoro è ridotta, hai diritto a passare al tempo parziale e a tornare al tempo pieno quando lo chiedi.",
   "norma": {
    "titolo": "D.lgs. 81/2015, art. 8, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2015-06-15;81~art8"
   }
  },
  "cicli": {
   "testo": "Per chemioterapia, dialisi e altre cure ripetute basta un solo certificato che indichi i giorni previsti, mandato all'INPS prima di cominciare. Poi servono le dichiarazioni periodiche dell'ospedale con le date delle terapie.",
   "norma": {
    "titolo": "INPS, «Certificazione di malattia e visite mediche di controllo», settembre 2026, passo 6",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/inpscomunica/2026/Certificazione_malattia_visite_mediche_controllo.pdf"
   }
  },
  "ferie": {
   "testo": "Se ti ammali durante le ferie, la malattia le sospende: i giorni di ferie non goduti restano tuoi. Serve il certificato, come per ogni malattia, con l'indirizzo dove ti trovi.",
   "norma": {
    "titolo": "Codice civile, art. 2109 (Corte costituzionale 616/1987)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2109"
   }
  },
  "figlio": {
   "testo": "Per la malattia di un figlio i genitori dipendenti possono restare a casa, uno alla volta: senza limiti fino a 3 anni, 10 giorni lavorativi l'anno per ciascun genitore e per ogni figlio da 3 a 14 anni. Non ci sono visite fiscali.",
   "eta": 3,
   "eta_max": 14,
   "giorni": 10,
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 47",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art47"
   }
  },
  "figlio_paga": {
   "testo": "Nel privato il congedo per la malattia del figlio di solito non è pagato: la legge riconosce i contributi per la pensione e l'anzianità di servizio. Il tuo contratto può prevedere di meglio.",
   "norma": {
    "titolo": "D.lgs. 151/2001, artt. 48 e 49",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art49"
   }
  },
  "figlio_pubblico": {
   "testo": "Nelle Funzioni centrali sono pagati 30 giorni l'anno, in tutto per i due genitori, fino ai 3 anni del figlio. Gli altri contratti pubblici hanno regole proprie.",
   "giorni": 30,
   "norma": {
    "titolo": "CCNL comparto Funzioni centrali 2025-2027, art. 26 (congedi dei genitori)",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/file-at/amministrazione-trasparente/documenti/personale/CCNL_CFC_2025-2027.pdf"
   }
  },
  "figlio_domestico": {
   "testo": "Per colf e badanti la legge non prevede il congedo per la malattia del figlio: l'elenco dei diritti richiamati si ferma a maternità e paternità. Chiedi i permessi previsti dal contratto.",
   "norma": {
    "titolo": "D.lgs. 151/2001, art. 62",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2001-03-26;151~art62"
   }
  },
  "estero_ue": {
   "testo": "In un Paese dell'Unione europea, in Islanda, Liechtenstein, Norvegia o Svizzera vai dal medico il primo giorno e fatti fare il certificato di incapacità al lavoro. Entro due giorni mandalo all'INPS e manda l'attestato senza diagnosi al datore. Non serve la traduzione. Se il medico non può certificare, rivolgiti all'ente di previdenza del posto.",
   "giorni": 2,
   "norma": {
    "titolo": "INPS, «Certificazione di malattia per chi soggiorna all'estero» (regolamenti CE 883/2004 e 987/2009)",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/inpscomunica/documents/Opuscolo_malattia_estero.pdf"
   }
  },
  "estero_convenzione": {
   "testo": "Nei Paesi con un accordo di sicurezza sociale con l'Italia il certificato va mandato con le stesse regole, entro due giorni, e non va legalizzato.",
   "giorni": 2,
   "norma": {
    "titolo": "INPS, «Certificazione di malattia per chi soggiorna all'estero»",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/inpscomunica/documents/Opuscolo_malattia_estero.pdf"
   }
  },
  "estero_altri": {
   "testo": "Negli altri Paesi l'INPS paga solo con il certificato originale tradotto in italiano e legalizzato dal consolato italiano, o con l'apostille se il Paese aderisce alla convenzione dell'Aja. Anticipalo comunque entro due giorni; puoi regolarizzarlo entro un anno.",
   "giorni": 2,
   "norma": {
    "titolo": "INPS, «Certificazione di malattia per chi soggiorna all'estero»",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/inpscomunica/documents/Opuscolo_malattia_estero.pdf"
   }
  },
  "estero_partire": {
   "testo": "Se sei già malato e vuoi andare all'estero, avvisa prima l'INPS: valuta se lo spostamento è compatibile con la malattia. Fuori dall'Unione europea serve la sua autorizzazione.",
   "norma": {
    "titolo": "INPS, «Certificazione di malattia per chi soggiorna all'estero»",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/inpscomunica/documents/Opuscolo_malattia_estero.pdf"
   }
  },
  "ricorso": {
   "testo": "Contro un no dell'INPS puoi fare ricorso entro 90 giorni da quando lo ricevi, sul sito dell'INPS o con un patronato, gratis. Se dopo 90 giorni non c'è risposta puoi andare dal giudice del lavoro.",
   "giorni": 90,
   "giorni_risposta": 90,
   "norma": {
    "titolo": "Legge 88/1989, art. 46, commi 1, 5 e 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1989-03-09;88~art46"
   }
  },
  "decadenza": {
   "testo": "Per la malattia il ricorso al giudice va fatto entro un anno dalla decisione sul ricorso, o dalla fine dei 90 giorni che l'INPS aveva per decidere. Dopo il diritto si perde.",
   "anni": 1,
   "norma": {
    "titolo": "D.P.R. 639/1970, art. 47, terzo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1970-04-30;639~art47"
   }
  },
  "prescrizione": {
   "testo": "Il diritto all'indennità si prescrive in un anno dal giorno in cui è dovuta.",
   "anni": 1,
   "norma": {
    "titolo": "Legge 138/1943, art. 6, ultimo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1943-01-11;138~art6"
   }
  }
 }
};
