// Fonti verificate per «Colf, badanti e baby sitter». File generato da
// scripts/colf-badanti-dati.py da colf-badanti/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato_il": "2026-12-13",
 "anno": 2026,
 "nota": "Valori in vigore dal 1° gennaio al 31 dicembre 2026. Minimi: tabella del Ministero del Lavoro (accordo della Commissione nazionale dell'11 febbraio 2026, ISTAT +1,00%), letta nella copia pubblicata da informazionefiscale.it e confrontata con le tabelle in fondo al CCNL del 28 ottobre 2025 (edizione Assindatcolf): coincidono tranne la tabella B del livello B (702,25 nella tabella ministeriale, 702,35 nel libretto del CCNL: vale la tabella ministeriale). Il sito lavoro.gov.it vieta nel robots.txt la lettura agli agenti AI: non è stato letto. Contributi: circolare INPS n. 9 del 3 febbraio 2026 (PDF letto sul sito INPS). Norme fiscali e bonus: Normattiva, testo vigente al 13 dicembre 2026.",
 "minimi": {
  "decorrenza": "2026-01-01",
  "istat": 1.0,
  "livelli": {
   "A": {
    "conviventi": 908.1,
    "orario": 6.51,
    "nome": "A",
    "profilo": "Pulizie, lavanderia, aiuto in cucina, cura di animali o giardino (senza assistenza a persone)"
   },
   "AS": {
    "conviventi": 958.55,
    "orario": 6.76,
    "nome": "A super",
    "profilo": "Solo compagnia a persone adulte autosufficienti"
   },
   "B": {
    "conviventi": 983.16,
    "orario": 7.01,
    "tabella_b": 702.25,
    "nome": "B",
    "profilo": "Colf generica (pulizie, cucina, bucato), stiro, giardiniere, autista, custode"
   },
   "BS": {
    "conviventi": 1053.39,
    "orario": 7.45,
    "tabella_b": 737.39,
    "nome": "B super",
    "profilo": "Assistenza a persone autosufficienti, baby sitter"
   },
   "C": {
    "conviventi": 1123.63,
    "orario": 7.86,
    "tabella_b": 814.6,
    "nome": "C",
    "profilo": "Cuoco"
   },
   "CS": {
    "conviventi": 1193.84,
    "orario": 8.3,
    "nome": "C super",
    "profilo": "Badante di persona non autosufficiente, senza diploma"
   },
   "D": {
    "conviventi": 1404.51,
    "orario": 9.57,
    "funzione": 207.69,
    "nome": "D",
    "profilo": "Governante, maggiordomo, amministratore dei beni, capo cuoco, istitutore"
   },
   "DS": {
    "conviventi": 1474.73,
    "orario": 9.97,
    "funzione": 207.69,
    "nome": "D super",
    "profilo": "Badante di persona non autosufficiente con diploma o corso di almeno 500 ore, direttore di casa"
   }
  },
  "baby_sitter": {
   "conviventi": 138.54,
   "tabella_b": 97.06,
   "orario": 0.84
  },
  "piu_non_autosufficienti": {
   "mensile": 119.66,
   "orario": 0.7
  },
  "uni": {
   "mensile": 30.27,
   "livelli": [
    "B",
    "BS",
    "CS"
   ]
  },
  "notturna": {
   "BS": 1211.38,
   "CS": 1372.91,
   "DS": 1695.99
  },
  "presenza_notturna": 811.09,
  "sostituti_riposi_orario": {
   "CS": 8.91,
   "DS": 10.75
  }
 },
 "vitto_alloggio": {
  "pranzo_colazione": 2.33,
  "cena": 2.33,
  "alloggio": 2.0,
  "totale": 6.66,
  "giorni_mese": 30
 },
 "inps": {
  "soglia_ore": 24,
  "fasce": [
   {
    "fino": 9.61,
    "convenzionale": 8.52,
    "con_cuaf": 1.7,
    "senza_cuaf": 1.71,
    "lavoratore": 0.43,
    "td_con_cuaf": 1.82,
    "td_senza_cuaf": 1.83
   },
   {
    "fino": 11.7,
    "convenzionale": 9.61,
    "con_cuaf": 1.92,
    "senza_cuaf": 1.93,
    "lavoratore": 0.48,
    "td_con_cuaf": 2.05,
    "td_senza_cuaf": 2.06
   },
   {
    "fino": null,
    "convenzionale": 11.7,
    "con_cuaf": 2.34,
    "senza_cuaf": 2.35,
    "lavoratore": 0.59,
    "td_con_cuaf": 2.5,
    "td_senza_cuaf": 2.51
   }
  ],
  "oltre24": {
   "convenzionale": 6.2,
   "con_cuaf": 1.24,
   "senza_cuaf": 1.25,
   "lavoratore": 0.31,
   "td_con_cuaf": 1.32,
   "td_senza_cuaf": 1.33
  },
  "giorni_vitto_settimana": 6
 },
 "cassacolf": {
  "orario": 0.06,
  "lavoratore": 0.02
 },
 "ccnl": {
  "ferie_giorni": 26,
  "tfr_divisore": 13.5,
  "scatto": 0.04,
  "scatti_max": 7,
  "ore_max_conviventi": 54,
  "ore_max_conviventi_ridotto": 30,
  "ore_max_non_conviventi": 40,
  "prova_lunga": 30,
  "prova_breve": 8,
  "preavviso": {
   "soglia_ore": 25,
   "lungo": {
    "fino_anni": 5,
    "breve": 15,
    "lungo": 30
   },
   "corto": {
    "fino_anni": 2,
    "breve": 8,
    "lungo": 15
   },
   "dimissioni": 0.5
  },
  "aumento_2027_bs": 30
 },
 "fisco": {
  "deduzione_max": 1549.37,
  "detrazione_aliquota": 0.19,
  "detrazione_spesa_max": 2100,
  "detrazione_reddito_max": 40000
 },
 "anziani": {
  "pu_eta": 80,
  "pu_isee": 6000,
  "pu_assegno": 850,
  "pu_fino": "2026-12-31",
  "esonero_fino": "2025-12-31",
  "esonero_tetto": 3000,
  "esonero_mesi": 24,
  "esonero_isee": 6000
 },
 "regole": {
  "minimi": {
   "testo": "I minimi della paga li fissa ogni anno la Commissione nazionale del contratto collettivo del lavoro domestico presso il Ministero del Lavoro: per il 2026 sono quelli dell'accordo dell'11 febbraio 2026, con l'aumento del rinnovo e l'1% di adeguamento ISTAT. Sotto il minimo non si può pagare.",
   "norma": {
    "titolo": "Ministero del Lavoro, Lavoro domestico: tabella dei minimi retributivi con decorrenza 1° gennaio 2026 (copia pubblicata da Informazione Fiscale)",
    "url": "https://www.informazionefiscale.it/IMG/pdf/tabella-lavoro-domestico-2026.pdf"
   }
  },
  "ccnl": {
   "testo": "Il contratto collettivo nazionale del lavoro domestico del 28 ottobre 2025 (codice CNEL H501) vale dal 1° novembre 2025 al 31 ottobre 2028: livelli, orari, ferie, tredicesima, preavviso e TFR vengono da lì.",
   "norma": {
    "titolo": "CCNL sulla disciplina del rapporto di lavoro domestico del 28 ottobre 2025 (testo pubblicato da Assindatcolf)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "lettera": {
   "testo": "La lettera di assunzione è obbligatoria, firmata da tutti e due e scambiata: contratto applicato, inizio, livello e mansione, prova, convivenza, orario, paga, luogo di lavoro, ferie, spazio per le cose personali, contributi di assistenza contrattuale, eventuali telecamere in casa.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 6 (contratto individuale di lavoro)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "livelli": {
   "testo": "Quattro livelli, ognuno con un «super»: conta la mansione che prevale. Chi assiste una persona non autosufficiente è almeno C super; con un diploma o un corso di almeno 500 ore è D super (va comunicato per iscritto).",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 9 (inquadramento)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "prova": {
   "testo": "Periodo di prova pagato: 30 giorni di lavoro effettivo per chi vive in casa e per i livelli D e D super, 8 giorni per gli altri. Va scritto.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 12 (periodo di prova)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "orario": {
   "testo": "Orario massimo: 10 ore al giorno e 54 a settimana per chi vive in casa, 8 al giorno e 40 a settimana per chi non vive in casa. Chi vive in casa ha diritto a 11 ore di riposo consecutivo e a 36 ore di riposo settimanale (24 la domenica).",
   "norma": {
    "titolo": "CCNL lavoro domestico, artt. 13 e 14 (riposo e orario)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "convivenza_ridotta": {
   "testo": "La convivenza fino a 30 ore a settimana è possibile solo per i livelli B, B super e C (e per studenti tra 16 e 40 anni), con orario tutto la mattina, tutto il pomeriggio o in non più di tre giorni, e paga della tabella B. Va scritta.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 14, commi 2 e 3",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "straordinario": {
   "testo": "Le ore oltre l'orario massimo sono straordinario: +25% di giorno, +50% di notte (22-6), +60% la domenica e nei festivi. Per chi non vive in casa le ore tra la 41ª e la 44ª, di giorno, valgono +10%.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 15 (lavoro straordinario)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "festivita": {
   "testo": "Nelle festività si riposa con la paga normale; per chi lavora a ore ogni festività vale 1/6 dell'orario settimanale, anche se cade in un giorno libero. Dal 2026 è di nuovo festivo il 4 ottobre.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 16 (festività)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "ferie": {
   "testo": "26 giorni lavorativi di ferie l'anno, qualunque sia l'orario (la settimana conta 6 giorni), pagati come i giorni normali: per chi lavora a ore ogni giorno di ferie vale 1/6 dell'orario settimanale. Almeno 2 settimane entro l'anno, altre 2 entro i 18 mesi dopo. Chi ha vitto e alloggio e non li usa in ferie riceve il loro valore convenzionale.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 17 (ferie)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "prospetto": {
   "testo": "A ogni paga il datore prepara il prospetto paga in due copie firmate (una per ciascuno) e ogni anno un'attestazione delle somme pagate, almeno 30 giorni prima della scadenza della dichiarazione dei redditi o alla fine del rapporto.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 34 (retribuzione e prospetto paga)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "indennita": {
   "testo": "In più del minimo: baby sitter con bambini sotto i 6 anni (138,54 € al mese, 0,84 € l'ora), badante di più persone non autosufficienti (119,66 € al mese, 0,70 € l'ora), certificazione UNI 11766 per i livelli B, B super e C super (30,27 € al mese). Per i livelli D e D super il minimo comprende già l'indennità di funzione di 207,69 €.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 34, commi 2, 3, 4 e 7, e tabelle H, I, L",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "vitto_alloggio": {
   "testo": "Chi vive in casa ha diritto a vitto e alloggio idonei. Il loro valore convenzionale 2026 è 6,66 € al giorno (2,33 colazione o pranzo, 2,33 cena, 2,00 alloggio), cioè 199,80 € al mese: non si paga in busta se li dai in natura, ma conta per tredicesima, TFR e contributi.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 36, e tabella F 2026",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "scatti": {
   "testo": "Ogni due anni con lo stesso datore spetta uno scatto del 4% del minimo, fino a 7 scatti; matura dal mese dopo il compimento del biennio.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 37 (scatti di anzianità)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "aggiornamento": {
   "testo": "Minimi e valori di vitto e alloggio cambiano ogni 1° gennaio con l'ISTAT di novembre: la Commissione è convocata entro il 20 dicembre e la tabella esce di solito a gennaio o febbraio. Dal 1° gennaio 2027 il rinnovo aggiunge 30 € al mese al livello B super convivente (in proporzione agli altri livelli), più l'ISTAT.",
   "norma": {
    "titolo": "CCNL lavoro domestico, artt. 38 e 55 (variazione dei minimi e aumenti)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "tredicesima": {
   "testo": "A dicembre spetta una mensilità in più, pari alla paga globale del mese compreso il valore di vitto e alloggio; per chi non ha un anno intero, tanti dodicesimi quanti i mesi di lavoro.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 39 (tredicesima mensilità)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "preavviso": {
   "testo": "Preavviso per chi lavora almeno 25 ore a settimana: 15 giorni di calendario fino a 5 anni di anzianità, 30 giorni oltre. Sotto le 25 ore: 8 giorni fino a 2 anni, 15 oltre. Se si dimette il lavoratore, la metà. Senza preavviso si paga l'indennità pari alla paga dei giorni mancanti.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 40 (risoluzione del rapporto e preavviso)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "tfr": {
   "testo": "Il TFR di ogni anno è la paga dell'anno, compresi tredicesima e valore di vitto e alloggio, divisa per 13,5, poi rivalutata (1,5% più il 75% dell'inflazione). Si paga alla fine del rapporto; il lavoratore può chiedere un anticipo fino al 70% una volta l'anno.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 41, e codice civile, art. 2120",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2120"
   }
  },
  "cassacolf": {
   "testo": "Con i contributi INPS si versano i contributi di assistenza contrattuale (Cassa Colf): 0,06 € per ogni ora, di cui 0,02 € a carico del lavoratore. Sono obbligatori.",
   "norma": {
    "titolo": "CCNL lavoro domestico, art. 54 (contributi di assistenza contrattuale)",
    "url": "https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf"
   }
  },
  "contributi": {
   "testo": "I contributi INPS sono a ore: per orari fino a 24 ore a settimana l'importo dipende dalla paga oraria effettiva (paga più quota di vitto e alloggio più quota di tredicesima), oltre le 24 ore è fisso. Una parte è a carico del lavoratore e il datore la trattiene dalla paga. Per i contratti a termine c'è un contributo in più dell'1,4%, salvo quando si sostituisce un lavoratore assente.",
   "norma": {
    "titolo": "INPS, circolare n. 9 del 3 febbraio 2026 (contributi 2026 per i lavoratori domestici)",
    "url": "https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/02/Circolare_15154/Allegati/16551_Circolare-numero-9-del-03-02-2026.pdf"
   }
  },
  "paga_oraria_effettiva": {
   "testo": "La paga oraria effettiva per scegliere la fascia è la paga oraria concordata più il valore di vitto e alloggio diviso per le ore (INPS conta 6 giorni a settimana) più la quota oraria di tredicesima (un dodicesimo).",
   "norma": {
    "titolo": "INPS, Contributi e agevolazioni fiscali per chi assume un lavoratore domestico",
    "url": "https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.49828.contributi-e-agevolazioni-fiscali-per-chi-assume-un-lavoratore-domestico.html"
   }
  },
  "cuaf": {
   "testo": "Il contributo CUAF non si paga solo tra coniugi (ammesso solo se il coniuge datore ha l'indennità di accompagnamento) e tra parenti o affini fino al terzo grado che vivono insieme, se riconosciuto: in quel caso l'INPS controlla il rapporto prima di accettarlo.",
   "norma": {
    "titolo": "INPS, circolare n. 9 del 3 febbraio 2026, nota (1) alle tabelle",
    "url": "https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/02/Circolare_15154/Allegati/16551_Circolare-numero-9-del-03-02-2026.pdf"
   }
  },
  "scadenze_contributi": {
   "testo": "I contributi si pagano ogni tre mesi: dal 1° al 10 aprile (gennaio-marzo), dal 1° al 10 luglio, dal 1° al 10 ottobre e dal 1° al 10 gennaio (ottobre-dicembre). Se il 10 cade di domenica o in un festivo si paga il giorno dopo non festivo (il sabato non sposta). Dal 2026 chi ha meno di 76 anni non riceve più gli avvisi per posta: si pagano con pagoPA dal Portale dei pagamenti INPS.",
   "norma": {
    "titolo": "INPS, Pagamento dei contributi al lavoratore domestico",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50061.pagamento-dei-contributi-al-lavoratore-domestico.html"
   }
  },
  "comunicazione": {
   "testo": "L'assunzione si comunica all'INPS entro le ore 24 del giorno prima dell'inizio del lavoro, anche se festivo, anche per il periodo di prova e per lavori saltuari. Proroghe, trasformazioni e cessazioni entro 5 giorni. Si fa online (Portale servizi lavoro domestico o app INPS Mobile), al Contact Center 803 164 o tramite un intermediario.",
   "norma": {
    "titolo": "INPS, Formalizzare l'assunzione di un lavoratore domestico",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.formalizzare-l-assunzione-di-un-lavoratore-domestico.html"
   }
  },
  "irpef": {
   "testo": "La famiglia non è sostituto d'imposta: non trattiene l'IRPEF. Il lavoratore la paga, se dovuta, con la sua dichiarazione dei redditi, usando l'attestazione annuale delle somme ricevute.",
   "norma": {
    "titolo": "D.P.R. 600/1973, art. 23, comma 1 (chi trattiene l'IRPEF sui redditi di lavoro dipendente)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1973-09-29;600~art23"
   }
  },
  "deduzione": {
   "testo": "I contributi previdenziali e assistenziali versati per colf, badanti e baby sitter si deducono dal reddito fino a 1.549,37 € l'anno. Conserva le ricevute dei pagamenti INPS.",
   "norma": {
    "titolo": "TUIR (d.P.R. 917/1986), art. 10, comma 2, terzo periodo",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art10"
   },
   "avvertenza": "Dal 1° gennaio 2027 il TUIR è sostituito dal nuovo Testo unico delle imposte sui redditi (d.lgs. 19 giugno 2026, n. 117): la deduzione resta, con lo stesso limite di 1.549,37 €, all'art. 10, comma 2."
  },
  "detrazione": {
   "testo": "Per chi assiste una persona non autosufficiente negli atti della vita quotidiana si detrae il 19% della spesa, fino a 2.100 € di spesa l'anno, se il reddito complessivo di chi paga non supera 40.000 €. Vale anche per un familiare non a carico. Servono il certificato medico di non autosufficienza e le ricevute firmate dal lavoratore.",
   "norma": {
    "titolo": "TUIR (d.P.R. 917/1986), art. 15, comma 1, lettera i-septies), e comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art15"
   },
   "avvertenza": "Dal 1° gennaio 2027 la detrazione del 19% per gli addetti all'assistenza è all'art. 14, comma 1, lettera bb), del nuovo Testo unico delle imposte sui redditi (d.lgs. 117/2026), con gli stessi limiti di 2.100 € e 40.000 €."
  },
  "tracciabile": {
   "testo": "La detrazione del 19% spetta solo se paghi con bonifico, carta o altro mezzo tracciabile: niente contanti.",
   "norma": {
    "titolo": "Legge 160/2019, art. 1, comma 679",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2019-12-27;160~art1-com679"
   }
  },
  "prestazione_universale": {
   "testo": "Prestazione universale INPS, sperimentale dal 1° gennaio 2025 al 31 dicembre 2026: per chi ha almeno 80 anni, ha l'indennità di accompagnamento (o i requisiti), un bisogno assistenziale gravissimo accertato dall'INPS e un ISEE sociosanitario fino a 6.000 €. Alla quota pari all'accompagnamento si aggiunge l'«assegno di assistenza» di 850 € al mese, da usare per pagare una badante assunta con il contratto collettivo o servizi di assistenza. Si chiede all'INPS, anche tramite patronato, nei limiti dei fondi.",
   "norma": {
    "titolo": "D.lgs. 29/2024, artt. 34, 35 e 36 (prestazione universale)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2024-03-15;29~art36"
   },
   "avvertenza": "La prestazione universale è sperimentale fino al 31 dicembre 2026 (d.lgs. 29/2024, art. 34, comma 1): la legge di bilancio 2027, in approvazione, può prorogarla o no. Controlla sul sito INPS da gennaio 2027."
  },
  "esonero_over80": {
   "testo": "Esonero totale dei contributi a carico del datore, fino a 3.000 € l'anno per 24 mesi, per chi assume a tempo indeterminato una badante per una persona di almeno 80 anni con indennità di accompagnamento, con ISEE sociosanitario del datore fino a 6.000 €. Vale solo per le assunzioni o trasformazioni fatte entro il 31 dicembre 2025, dalla data che doveva comunicare l'INPS dopo il finanziamento europeo.",
   "norma": {
    "titolo": "D.l. 19/2024, art. 29, commi 15-18",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2024-03-02;19~art29"
   }
  }
 },
 "rimandi": {
  "inps_domestici": {
   "titolo": "INPS, Portale servizi lavoro domestico (assunzione, variazioni, cessazione)",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.formalizzare-l-assunzione-di-un-lavoratore-domestico.html"
  },
  "inps_pagamenti": {
   "titolo": "INPS, Pagamento dei contributi al lavoratore domestico (pagoPA)",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.50061.pagamento-dei-contributi-al-lavoratore-domestico.html"
  },
  "mi_spetta": {
   "titolo": "Mi spetta: gli aiuti della tua Regione per chi assume una badante o una baby sitter",
   "url": "../mi-spetta/"
  }
 },
 "avvertenze": [
  "I minimi 2027 li fissa la Commissione nazionale del contratto: è convocata entro il 20 dicembre e la tabella di solito esce a gennaio. Dal 1° gennaio 2027 il rinnovo aggiunge 30 € al mese al B super convivente (in proporzione agli altri livelli), più l'adeguamento ISTAT: fino ad allora qui trovi i valori 2026.",
  "Gli importi dei contributi INPS 2027 arrivano con la circolare di inizio anno: qui sono quelli del 2026.",
  "La legge di bilancio 2027 è in approvazione: può cambiare bonus e agevolazioni dal 1° gennaio 2027. Dal 1° gennaio 2027 il TUIR è sostituito dal nuovo Testo unico delle imposte sui redditi (d.lgs. 117/2026): deduzione e detrazione restano con gli stessi importi, cambiano i numeri degli articoli."
 ]
};
