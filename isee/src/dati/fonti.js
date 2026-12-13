// Fonti verificate per «Il mio ISEE». File generato da scripts/isee-dati.py
// da isee/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-13",
 "regole": {
  "isee_formula": {
   "testo": "L'ISEE è l'ISE diviso per il parametro della scala di equivalenza. L'ISE è la somma dell'indicatore della situazione reddituale (ISR) e del 20 per cento dell'indicatore della situazione patrimoniale (ISP).",
   "numeri": {
    "quota_patrimonio": 0.2
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 2, commi 2 e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art2"
   }
  },
  "nucleo": {
   "testo": "Il nucleo è la famiglia anagrafica alla data della DSU. I coniugi fanno parte dello stesso nucleo anche se hanno residenze diverse, salvo separazione o casi simili. Il figlio maggiorenne non convivente, non sposato, senza figli e a carico IRPEF dei genitori fa parte del loro nucleo.",
   "norma": {
    "titolo": "DPCM 159/2013, art. 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art3"
   }
  },
  "anni_riferimento": {
   "testo": "Nella DSU redditi e patrimoni sono quelli del secondo anno prima: per una DSU presentata nel 2027 contano i redditi 2025 e il patrimonio al 31 dicembre 2025. Il canone d'affitto è quello dell'anno prima della DSU.",
   "norma": {
    "titolo": "D.lgs. 147/2017, art. 10, comma 4; DPCM 159/2013, art. 4, comma 1, e art. 5, commi 2 e 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2017-09-15;147~art10"
   }
  },
  "redditi": {
   "testo": "Il reddito di ogni componente somma: reddito complessivo IRPEF, redditi a imposta sostitutiva o a ritenuta d'imposta (forfettario, cedolare secca), redditi esenti, assegni per i figli ricevuti, trattamenti assistenziali, previdenziali e indennitari non già tassati (esclusi quelli per la disabilità), redditi fondiari degli immobili non affittati non già nel reddito IRPEF (rendita catastale rivalutata del 5%) e il reddito figurativo del patrimonio mobiliare diverso da conti e depositi.",
   "numeri": {
    "rivalutazione_rendita": 1.05
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 4, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art4"
   }
  },
  "reddito_figurativo": {
   "testo": "Il reddito figurativo si calcola applicando al patrimonio mobiliare, esclusi conti e depositi, il rendimento medio annuo dei titoli decennali del Tesoro oppure, se più basso, il tasso di interesse legale in vigore al 1° gennaio più un punto. Con il tasso legale all'1,6% dal 1° gennaio 2026 il secondo valore è 2,6%, più basso del rendimento dei titoli a circa 10 anni nel 2025 (Rendistato della Banca d'Italia, fascia da 8 anni e 7 mesi a 12 anni e 6 mesi: media 2025 del 3,53%).",
   "numeri": {
    "tasso_2026": 0.026,
    "tasso_legale_2026": 0.016,
    "rendistato_10_anni_2025": 0.0353
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 4, comma 2, lettera h); DM Economia 10 dicembre 2025 (tasso legale 1,6% dal 1/1/2026, GU n. 289 del 13/12/2025)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art4"
   },
   "altre": [
    {
     "titolo": "Gazzetta Ufficiale n. 289 del 13/12/2025: DM 10 dicembre 2025, saggio degli interessi legali",
     "url": "https://www.gazzettaufficiale.it/atto/vediMenuHTML?atto.dataPubblicazioneGazzetta=2025-12-13&atto.codiceRedazionale=25A06705&tipoSerie=serie_generale&tipoVigenza=originario"
    },
    {
     "titolo": "Banca d'Italia, Rendistato anno 2025",
     "url": "https://www.bancaditalia.it/compiti/operazioni-mef/rendistato-rendiob/documenti/rendistato-2025.pdf"
    }
   ]
  },
  "detrazioni_reddito": {
   "testo": "Dal reddito di ogni componente si tolgono: gli assegni periodici versati al coniuge e per i figli, fino a 5.000 euro di spese sanitarie e di assistenza per persone con disabilità, il 20% dei redditi da lavoro dipendente fino a 3.000 euro oppure, in alternativa, il 20% delle pensioni e dei trattamenti fino a 1.000 euro.",
   "numeri": {
    "quota_lavoro": 0.2,
    "tetto_lavoro": 3000,
    "quota_pensione": 0.2,
    "tetto_pensione": 1000,
    "tetto_spese_disabili": 5000
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 4, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art4"
   }
  },
  "affitto": {
   "testo": "Chi vive in affitto con contratto registrato toglie dalla somma dei redditi il canone annuo, fino a 7.000 euro, più 500 euro per ogni figlio convivente dopo il secondo. È alternativa alla franchigia per chi vive in una casa di proprietà.",
   "numeri": {
    "tetto": 7000,
    "per_figlio_oltre_secondo": 500
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 4, comma 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art4"
   }
  },
  "casa": {
   "testo": "Il patrimonio immobiliare è il valore IMU al 31 dicembre del secondo anno prima, anche se esente, meno il mutuo residuo per comprarlo o costruirlo. La casa in cui vive il nucleo, se di proprietà, non conta fino a 52.500 euro (più 2.500 euro per ogni figlio convivente dopo il secondo); sopra conta per due terzi della parte che supera la soglia.",
   "numeri": {
    "soglia": 52500,
    "per_figlio": 2500,
    "figli_esclusi": 2,
    "quota_eccedente": 0.6666666666666666
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 5, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art5"
   }
  },
  "imu_valore": {
   "testo": "Il valore IMU di un fabbricato è la rendita catastale rivalutata del 5% per il moltiplicatore: 160 per le abitazioni (gruppo A, escluso A/10) e per cantine, box e tettoie (C/2, C/6, C/7).",
   "numeri": {
    "rivalutazione": 1.05,
    "moltiplicatore_abitazioni": 160
   },
   "norma": {
    "titolo": "Legge 160/2019, art. 1, comma 745",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2019-12-27;160~art1-com745"
   }
  },
  "mobiliare": {
   "testo": "Il patrimonio mobiliare comprende conti e depositi (il saldo al 31 dicembre o, se più alta, la giacenza media annua), titoli, obbligazioni, buoni, fondi, azioni, quote di società, polizze vita a capitalizzazione e altri strumenti finanziari, anche all'estero.",
   "norma": {
    "titolo": "DPCM 159/2013, art. 5, comma 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art5"
   }
  },
  "titoli_stato": {
   "testo": "Dal patrimonio mobiliare sono esclusi titoli di Stato, buoni fruttiferi postali e libretti di risparmio postale fino a 50.000 euro in tutto.",
   "numeri": {
    "tetto": 50000
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 5, comma 4-bis (inserito dal DPCM 14 gennaio 2025, n. 13); legge 213/2023, art. 1, commi 183-184",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art5"
   },
   "altre": [
    {
     "titolo": "Legge 213/2023, art. 1, comma 183",
     "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2023-12-30;213~art1-com183"
    },
    {
     "titolo": "DPCM 14 gennaio 2025, n. 13",
     "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2025-01-14;13"
    }
   ]
  },
  "franchigia_mobiliare": {
   "testo": "Dal patrimonio mobiliare si tolgono 6.000 euro, più 2.000 euro per ogni componente dopo il primo, fino a 10.000 euro; poi 1.000 euro in più per ogni figlio dopo il secondo.",
   "numeri": {
    "base": 6000,
    "per_componente": 2000,
    "tetto": 10000,
    "per_figlio_oltre_secondo": 1000
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 5, comma 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art5"
   }
  },
  "scala": {
   "testo": "Il parametro della scala di equivalenza è 1 per una persona, 1,57 per due, 2,04 per tre, 2,46 per quattro, 2,85 per cinque, più 0,35 per ogni persona in più. Si aggiungono: 0,2 con tre figli, 0,35 con quattro, 0,5 con cinque o più; 0,2 se ci sono figli minorenni e tutti e due i genitori (o l'unico presente) hanno lavorato almeno sei mesi nell'anno dei redditi, 0,3 se c'è almeno un figlio sotto i tre anni; la stessa maggiorazione per il genitore solo non lavoratore con soli figli minorenni; 0,5 per ogni persona con disabilità media, grave o non autosufficiente.",
   "numeri": {
    "base": [
     1,
     1.57,
     2.04,
     2.46,
     2.85
    ],
    "oltre_cinque": 0.35,
    "figli": {
     "3": 0.2,
     "4": 0.35,
     "5": 0.5
    },
    "lavoro": 0.2,
    "lavoro_sotto3": 0.3,
    "disabile": 0.5
   },
   "norma": {
    "titolo": "DPCM 159/2013, allegato 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159"
   }
  },
  "familiari_2026": {
   "testo": "Dal 1° gennaio 2026, per Assegno di inclusione, Supporto per la formazione e il lavoro, Assegno unico, bonus asilo nido e bonus nuovi nati si usa un ISEE «per prestazioni familiari e per l'inclusione»: la casa di abitazione non conta fino a 91.500 euro (120.000 euro nei Comuni capoluogo delle città metropolitane), più 2.500 euro per ogni figlio convivente dopo il primo; le maggiorazioni per i figli diventano 0,1 con due figli, 0,25 con tre, 0,40 con quattro e 0,55 con cinque o più.",
   "numeri": {
    "soglia": 91500,
    "soglia_capoluogo": 120000,
    "per_figlio": 2500,
    "figli_esclusi": 1,
    "figli": {
     "2": 0.1,
     "3": 0.25,
     "4": 0.4,
     "5": 0.55
    }
   },
   "norma": {
    "titolo": "Legge 199/2025, art. 1, comma 208",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2025-12-30;199~art1-com208"
   },
   "altre": [
    {
     "titolo": "INPS, messaggio n. 102 del 12/1/2026",
     "url": "https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/01/Circolare_15133/Allegati/16520_Messaggio-numero-102-del-12-01-2026.pdf"
    },
    {
     "titolo": "INPS, messaggio n. 799 del 6/3/2026 (nuovo modello DSU, decreto n. 3 del 2/3/2026)",
     "url": "https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/03/Circolare_15192/Allegati/16613_Messaggio-numero-799-del-06-03-2026.pdf"
    }
   ]
  },
  "auu_escluso": {
   "testo": "Per il bonus asilo nido e per il bonus nuovi nati l'Assegno unico ricevuto non conta nell'ISEE. Per le altre prestazioni l'Assegno unico resta nel calcolo.",
   "norma": {
    "titolo": "Legge 207/2024, art. 1, commi 206 e 209",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2024-12-30;207~art1-com209"
   },
   "altre": [
    {
     "titolo": "Legge 207/2024, art. 1, comma 206",
     "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2024-12-30;207~art1-com206"
    }
   ]
  },
  "corrente": {
   "testo": "Con un ISEE valido si può chiedere l'ISEE corrente, con i redditi degli ultimi 12 mesi, se per almeno un componente: un dipendente a tempo indeterminato ha perso il lavoro, è stato sospeso o ha ridotto l'attività; un lavoratore a termine o flessibile oggi non lavora e aveva lavorato almeno 120 giorni nei 12 mesi prima della fine; un autonomo ha chiuso dopo almeno 12 mesi di attività continua; è finito un trattamento pubblico; oppure se l'indicatore dei redditi cambia di più del 25%. Gli eventi devono essere successivi al 1° gennaio dell'anno dei redditi dell'ISEE ordinario. Per chi ha perso un lavoro a tempo indeterminato o un trattamento si possono moltiplicare per sei i redditi degli ultimi due mesi.",
   "numeri": {
    "variazione": 0.25,
    "giorni_flessibili": 120,
    "mesi_autonomo": 12,
    "moltiplica_due_mesi": 6
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 9, commi 1-8; d.lgs. 147/2017, art. 10, comma 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art9"
   }
  },
  "corrente_validita": {
   "testo": "L'ISEE corrente per i soli redditi vale sei mesi dalla presentazione del modulo; se cambia di nuovo il lavoro o un trattamento va aggiornato entro due mesi. Dal 1° aprile si può chiedere anche per il patrimonio, se quello dell'anno prima differisce di più del 20%: in quel caso (o se si aggiornano tutti e due) vale fino al 31 dicembre.",
   "numeri": {
    "mesi": 6,
    "aggiorna_entro_mesi": 2,
    "variazione_patrimonio": 0.2
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 9, commi 9-12",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art9"
   }
  },
  "validita": {
   "testo": "La DSU vale dal giorno in cui la presenti fino al 31 dicembre dello stesso anno. Si può presentare una nuova DSU in qualunque momento se cambia la famiglia o la situazione economica.",
   "norma": {
    "titolo": "DPCM 159/2013, art. 10, commi 1 e 2; d.lgs. 147/2017, art. 10, comma 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art10"
   }
  },
  "precompilata": {
   "testo": "L'INPS mette a disposizione la DSU precompilata con i dati di Agenzia delle Entrate e INPS: la presentazione avviene prioritariamente in modalità precompilata, anche tramite i CAF dal 1° gennaio 2026, ferma la possibilità della DSU ordinaria. I dati già dichiarati al fisco e i trattamenti INPS non si possono modificare.",
   "norma": {
    "titolo": "D.lgs. 147/2017, art. 10, commi 1, 2, 2-bis e 2-ter; DPCM 159/2013, art. 10, comma 6-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2017-09-15;147~art10"
   }
  },
  "presentazione": {
   "testo": "La DSU si presenta al Comune, a un CAF, all'ente a cui chiedi la prestazione, alla sede INPS o online sul sito dell'INPS. L'assistenza dei CAF convenzionati con l'INPS è gratuita. L'attestazione arriva in genere entro dieci giorni lavorativi.",
   "norma": {
    "titolo": "DPCM 159/2013, art. 10, comma 6, e art. 11, commi 1-4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art10"
   },
   "altre": [
    {
     "titolo": "INPS, notizia del 19/2/2026: «assistenza gratuita dei CAF sulla base di una convenzione stipulata con INPS»",
     "url": "https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.02.osservatorio-su-dsu-e-isee-i-dati-2016-2025.html"
    },
    {
     "titolo": "INPS, Portale unico ISEE (pagina aggiornata il 20/1/2026)",
     "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.Portale-unico-ISEE.html"
    }
   ]
  },
  "difformita": {
   "testo": "L'attestazione riporta le omissioni e le difformità trovate confrontando la DSU con i dati di Agenzia delle Entrate e INPS. Puoi presentare una nuova DSU corretta, oppure usare l'attestazione così com'è: vale per chiedere la prestazione, ma l'ente può chiederti i documenti che dimostrano che i dati sono giusti.",
   "norma": {
    "titolo": "DPCM 159/2013, art. 11, commi 3 e 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art11"
   }
  },
  "osservazioni": {
   "testo": "Se sono sbagliati i dati presi dagli archivi (redditi, trattamenti, valori dei conti comunicati dalle banche), puoi mandare osservazioni scritte con i documenti (dichiarazione dei redditi, estratti conto) entro dieci giorni da quando ricevi la comunicazione dell'INPS, oppure compilare il modulo integrativo. Se dopo quindici giorni lavorativi l'attestazione non è arrivata, puoi autodichiarare tutto con il modulo integrativo e avere un'attestazione provvisoria.",
   "numeri": {
    "giorni_osservazioni": 10,
    "giorni_lavorativi_attesa": 15
   },
   "norma": {
    "titolo": "DPCM 159/2013, art. 11, commi 7 e 8",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art11"
   }
  },
  "scadenza_imminente": {
   "testo": "Se sta per scadere il termine di una prestazione, puoi fare domanda con la sola ricevuta della DSU: l'ente acquisisce l'attestazione dopo.",
   "norma": {
    "titolo": "DPCM 159/2013, art. 11, comma 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.consiglio.ministri:decreto:2013-12-05;159~art11"
   }
  },
  "auu_rinnovo": {
   "testo": "Per l'Assegno unico la domanda vale anche per gli anni dopo, ma l'ISEE va rinnovato: da marzo, senza ISEE valido, si riceve l'importo minimo. Se la DSU arriva entro il 30 giugno, gli importi da marzo vengono ricalcolati con gli arretrati.",
   "norma": {
    "titolo": "INPS, circolare n. 7 del 30/1/2026, paragrafo 1",
    "url": "https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/01/Circolare_15152/Allegati/16548_Circolare-numero-7-del-30-01-2026.pdf"
   }
  }
 },
 "rimandi": {
  "portale": {
   "titolo": "INPS, Portale unico ISEE: DSU precompilata o ordinaria, attestazione",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.Portale-unico-ISEE.html"
  },
  "precompilato": {
   "titolo": "INPS, servizio ISEE precompilato",
   "url": "https://servizi2.inps.it/servizi/ISEEPrecompilato/home.aspx"
  },
  "ministero": {
   "titolo": "Ministero del Lavoro, pagina sull'ISEE",
   "url": "https://www.lavoro.gov.it/strumenti-e-servizi/ISEE/Pagine/default.aspx"
  },
  "mi_spetta": {
   "titolo": "Mi spetta: gli aiuti con la tua famiglia",
   "url": "../mi-spetta/"
  }
 }
};
