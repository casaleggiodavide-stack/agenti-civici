// Fonti verificate per «Pensione di reversibilità». File generato da
// scripts/reversibilita-dati.py da reversibilita/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-13",
 "valori": {
  "fonte": "Circolare INPS 19 dicembre 2025, n. 153, paragrafo 3 (valori del trattamento minimo 2026); perequazione 2026 confermata a +1,4% dal decreto MEF 13 novembre 2026, art. 1",
  "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2025.12.circolare-numero-153-del-19-12-2025_15109.html",
  "anno": 2026,
  "trattamento_minimo_mensile": 611.85,
  "trattamento_minimo_annuo": 7954.05,
  "mensilita": 13,
  "maggiorazione_studenti_lavoro": 0.3
 },
 "numeri": {
  "fasce": [
   {
    "oltre_volte": 3,
    "cumulabile": 0.75,
    "riduzione": 0.25
   },
   {
    "oltre_volte": 4,
    "cumulabile": 0.6,
    "riduzione": 0.4
   },
   {
    "oltre_volte": 5,
    "cumulabile": 0.5,
    "riduzione": 0.5
   }
  ],
  "aliquota_coniuge": 0.6,
  "aliquota_figlio_con_coniuge": 0.2,
  "aliquote_soli_figli": [
   0.7,
   0.8,
   1
  ],
  "aliquota_genitore_fratello": 0.15,
  "aliquota_massima": 1,
  "eta_figli": 18,
  "eta_studenti_scuola": 21,
  "eta_studenti_universita": 26,
  "eta_genitori": 65,
  "indiretta_anni_contributi": 15,
  "indiretta_anni_minimi": 5,
  "indiretta_anni_ultimi_cinque": 3,
  "annualita_nuove_nozze": 2,
  "anni_prescrizione_ratei": 5,
  "giorni_termine_reversibilita": 50,
  "giorni_termine_indiretta": 55,
  "giorni_termine_cumulo": 90,
  "giorni_silenzio_rifiuto": 120,
  "esenzione_orfani": 1000
 },
 "regole": {
  "superstiti": {
   "testo": "Alla morte del pensionato o del lavoratore assicurato la pensione spetta al coniuge e ai figli che alla data della morte erano minorenni, ai figli inabili al lavoro e a carico di qualunque età e ai figli studenti a carico che non lavorano: fino a 21 anni se vanno a scuola, fino a 26 anni e per la durata legale del corso se vanno all'università.",
   "norma": {
    "titolo": "R.d.l. 636/1939, art. 13, commi 1 e 3 (testo sostituito dalla legge 903/1965, art. 22)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto.legge:1939-04-14;636~art13"
   }
  },
  "aliquote": {
   "testo": "La pensione ai superstiti è una percentuale della pensione del defunto (o di quella che gli sarebbe spettata): 60% al coniuge e 20% in più per ogni figlio, senza superare il 100%. In tutto non può essere sotto il 60% né sopra il 100%.",
   "norma": {
    "titolo": "R.d.l. 636/1939, art. 13, commi 2 e 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto.legge:1939-04-14;636~art13"
   }
  },
  "soli_figli": {
   "testo": "Se restano solo figli minorenni, studenti o inabili la percentuale sale al 70% (dal 1995). Per l'INPS: un figlio 70%, due figli 80%, tre o più figli 100%.",
   "norma": {
    "titolo": "Legge 335/1995, art. 1, comma 41, secondo periodo",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1995-08-08;335~art1-com41"
   }
  },
  "genitori_fratelli": {
   "testo": "Se non ci sono coniuge né figli con diritto, la pensione spetta ai genitori con più di 65 anni, senza pensione propria e a carico del defunto; in mancanza anche dei genitori, ai fratelli e alle sorelle non sposati, senza pensione, inabili al lavoro e a carico. Spetta il 15% a ciascuno, al massimo il 100% in tutto.",
   "norma": {
    "titolo": "R.d.l. 636/1939, art. 13, commi 6, 7 e 9-10",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto.legge:1939-04-14;636~art13"
   }
  },
  "a_carico": {
   "testo": "Figli maggiorenni inabili, figli studenti, genitori, fratelli e sorelle sono «a carico» se il defunto, prima della morte, provvedeva al loro mantenimento in modo continuativo. Per l'INPS i figli studenti possono lavorare con un reddito fino al trattamento minimo aumentato del 30%, riproporzionato ai mesi di lavoro.",
   "norma": {
    "titolo": "R.d.l. 636/1939, art. 13, comma 8; scheda INPS «Pensione ai superstiti»",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto.legge:1939-04-14;636~art13"
   }
  },
  "unione_civile": {
   "testo": "Le norme che parlano di «coniuge» valgono anche per la parte dell'unione civile: la reversibilità spetta come al coniuge. La legge non la prevede per il convivente di fatto. Dal 2026 la Corte costituzionale l'ha riconosciuta anche al partner di una coppia dello stesso sesso sposata all'estero, se la morte è avvenuta prima della legge 76/2016.",
   "norma": {
    "titolo": "Legge 76/2016, art. 1, comma 20; Corte costituzionale, sentenza 91/2026 (nota all'art. 13 del r.d.l. 636/1939)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2016-05-20;76~art1-com20"
   }
  },
  "separato": {
   "testo": "Il coniuge separato ha diritto alla pensione ai superstiti come il coniuge (scheda INPS).",
   "norma": {
    "titolo": "Scheda INPS «Pensione ai superstiti indiretta e di reversibilità», sezione «A chi è rivolto»",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.pensione-ai-superstiti-indiretta-e-di-reversibilit--50605.pensione-ai-superstiti-indiretta-e-di-reversibilit-.html"
   }
  },
  "divorziato_solo": {
   "testo": "Se non c'è un coniuge superstite con i requisiti, l'ex coniuge divorziato ha diritto alla reversibilità se non si è risposato, se ha l'assegno di divorzio riconosciuto dal tribunale e se il rapporto di lavoro da cui nasce la pensione è cominciato prima della sentenza di divorzio.",
   "norma": {
    "titolo": "Legge 898/1970, art. 9, comma 2 (e legge 263/2005, art. 5)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1970-12-01;898~art9"
   }
  },
  "divorziato_tribunale": {
   "testo": "Se c'è anche un coniuge superstite con i requisiti, la quota spettante all'ex coniuge divorziato con assegno la decide il tribunale, tenendo conto della durata del matrimonio. Alla domanda al tribunale va allegato un atto notorio con tutti gli aventi diritto. I diritti dei figli restano fermi.",
   "norma": {
    "titolo": "Legge 898/1970, art. 9, commi 3, 4 e 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1970-12-01;898~art9"
   }
  },
  "nuove_nozze": {
   "testo": "Il coniuge che si risposa perde la pensione ai superstiti e riceve una volta sola un assegno pari a due annualità della sua quota (per l'INPS compresa la tredicesima).",
   "norma": {
    "titolo": "D.lgs.lgt. 39/1945, art. 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo.luogotenenziale:1945-01-18;39~art3"
   }
  },
  "cumulo": {
   "testo": "La pensione ai superstiti si cumula con i redditi di chi la riceve entro i limiti della Tabella F: con un reddito oltre 3 volte il trattamento minimo annuo (13 volte l'importo mensile al 1° gennaio) se ne prende il 75%, oltre 4 volte il 60%, oltre 5 volte il 50%.",
   "norma": {
    "titolo": "Legge 335/1995, art. 1, comma 41, terzo periodo, e Tabella F",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1995-08-08;335~art1-com41"
   }
  },
  "salvaguardia": {
   "testo": "Reddito più pensione ridotta non possono essere meno di quanto si avrebbe con un reddito pari al limite massimo della fascia precedente.",
   "norma": {
    "titolo": "Legge 335/1995, art. 1, comma 41, quarto periodo",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1995-08-08;335~art1-com41"
   }
  },
  "tetto_redditi": {
   "testo": "Il taglio della pensione non può superare i redditi aggiuntivi di chi la riceve.",
   "norma": {
    "titolo": "Corte costituzionale, sentenza 162/2022; circolare INPS 22 dicembre 2023, n. 108",
    "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2023.12.circolare-numero-108-del-22-12-2023_14390.html"
   }
  },
  "senza_riduzione": {
   "testo": "I limiti di reddito non si applicano se chi riceve la pensione fa parte di un nucleo familiare con figli minorenni, studenti o inabili.",
   "norma": {
    "titolo": "Legge 335/1995, art. 1, comma 41, quinto periodo",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1995-08-08;335~art1-com41"
   }
  },
  "integrata_minimo": {
   "testo": "La reversibilità si calcola sulla pensione del defunto compresa l'eventuale integrazione al trattamento minimo.",
   "norma": {
    "titolo": "Legge 903/1965, art. 22 (Corte costituzionale, sentenza 495/1993)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1965-07-21;903~art22"
   }
  },
  "estensione": {
   "testo": "Le stesse regole valgono per i dipendenti pubblici e per tutte le forme esclusive o sostitutive dell'assicurazione generale INPS.",
   "norma": {
    "titolo": "Legge 335/1995, art. 1, comma 41, primo periodo",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1995-08-08;335~art1-com41"
   }
  },
  "indiretta": {
   "testo": "Se è morto un lavoratore non ancora in pensione, la pensione indiretta spetta se aveva 15 anni di contributi, oppure 5 anni di cui almeno 3 nei cinque anni prima della morte. Si calcola sulla pensione che gli sarebbe spettata: la conta l'INPS sui contributi.",
   "norma": {
    "titolo": "Scheda INPS «Pensione ai superstiti indiretta e di reversibilità», sezione «Cos'è»; r.d.l. 636/1939, art. 13, comma 1",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.pensione-ai-superstiti-indiretta-e-di-reversibilit--50605.pensione-ai-superstiti-indiretta-e-di-reversibilit-.html"
   }
  },
  "una_tantum": {
   "testo": "Se mancano i contributi per la pensione indiretta, ai superstiti con redditi bassi (quelli dell'assegno sociale) di un lavoratore nel sistema contributivo spetta un'indennità una tantum: l'assegno sociale annuo moltiplicato per gli anni di contributi, divisa con le stesse regole della pensione ai superstiti.",
   "norma": {
    "titolo": "Legge 335/1995, art. 1, comma 20, quarto periodo",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1995-08-08;335~art1-com20"
   }
  },
  "decorrenza": {
   "testo": "La pensione ai superstiti decorre dal primo giorno del mese successivo a quello della morte.",
   "norma": {
    "titolo": "Scheda INPS «Pensione ai superstiti», sezione «Decorrenza»",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.pensione-ai-superstiti-indiretta-e-di-reversibilit--50605.pensione-ai-superstiti-indiretta-e-di-reversibilit-.html"
   }
  },
  "domanda": {
   "testo": "La domanda si fa online sul sito INPS (con SPID, CIE o CNS), al Contact center 803 164 (gratis da rete fissa) o 06 164 164 da cellulare, oppure tramite un patronato, che la presenta gratis.",
   "norma": {
    "titolo": "Scheda INPS «Pensione ai superstiti», sezione «Come fare domanda»",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.pensione-ai-superstiti-indiretta-e-di-reversibilit--50605.pensione-ai-superstiti-indiretta-e-di-reversibilit-.html"
   }
  },
  "termini": {
   "testo": "L'INPS deve decidere entro 50 giorni dalla domanda completa per la reversibilità, 55 per la pensione indiretta, 90 se ci sono contributi in più gestioni (cumulo o totalizzazione).",
   "norma": {
    "titolo": "Regolamento INPS sui termini dei procedimenti, tabella A (legge 241/1990, art. 2)",
    "url": "https://www.inps.it/content/dam/inps-site/pdf/allegati/514KEY-tabella_regolamento_per_definizione_termini_di_conclusione.pdf"
   }
  },
  "sostitutivo": {
   "testo": "Se il termine passa senza risposta, puoi chiedere l'intervento del titolare del potere sostitutivo, che deve concludere entro la metà del termine originario.",
   "norma": {
    "titolo": "Legge 241/1990, art. 2, commi 9-bis e 9-ter",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1990-08-07;241~art2"
   }
  },
  "interessi": {
   "testo": "Sulle somme pagate in ritardo l'INPS deve gli interessi legali dalla scadenza del termine per decidere, se la domanda era completa.",
   "norma": {
    "titolo": "Legge 412/1991, art. 16, comma 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1991-12-30;412~art16"
   }
  },
  "silenzio": {
   "testo": "Se l'INPS non risponde entro 120 giorni dalla domanda, la domanda si considera respinta: da lì si può fare ricorso.",
   "norma": {
    "titolo": "Legge 533/1973, art. 7",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1973-08-11;533~art7"
   }
  },
  "prescrizione": {
   "testo": "I ratei arretrati delle pensioni si prescrivono in cinque anni: i mesi più vecchi di cinque anni dalla domanda non si recuperano.",
   "norma": {
    "titolo": "D.P.R. 639/1970, art. 47-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1970-04-30;639~art47bis"
   }
  },
  "orfani": {
   "testo": "Le pensioni agli orfani contano nel reddito IRPEF solo per la parte sopra i 1.000 euro l'anno.",
   "norma": {
    "titolo": "Legge 232/2016, art. 1, comma 249 (circolare INPS 153/2025, par. 7.3)",
    "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2025.12.circolare-numero-153-del-19-12-2025_15109.html"
   }
  }
 },
 "avvertenze": [
  "Le soglie di reddito usano il trattamento minimo del 2026 (611,85 € al mese, 7.954,05 € l'anno: circolare INPS 153/2025). Dal 1° gennaio 2027 le pensioni salgono del 3,2% in via provvisoria (decreto MEF 13 novembre 2026, Gazzetta Ufficiale n. 274 del 24/11/2026): il trattamento minimo e quindi le soglie del 2027 li pubblica l'INPS con la circolare di rinnovo, che a dicembre 2026 non c'è ancora.",
  "La legge di bilancio 2027 è in esame in Parlamento e può cambiare le regole di rivalutazione delle pensioni più alte: l'INPS ha detto che applica l'aumento da gennaio e farà poi un conguaglio (notizia INPS dell'11/11/2026). Qui ci sono solo le regole in vigore a dicembre 2026.",
  "Dal 1° gennaio 2027 l'IRPEF è regolata dal nuovo Testo unico delle imposte sui redditi (d.lgs. 19 giugno 2026, n. 117): l'importo che calcoliamo è lordo e il reddito che conta per i limiti è quello IRPEF. Fai controllare il tuo caso dal patronato.",
  "Se il defunto era iscritto a una cassa dei professionisti (avvocati, medici, ingegneri e altre) valgono le regole della cassa: questo strumento segue quelle dell'INPS."
 ],
 "rimandi": [
  {
   "titolo": "INPS: pensione ai superstiti indiretta e di reversibilità (scheda e domanda online)",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.pensione-ai-superstiti-indiretta-e-di-reversibilit--50605.pensione-ai-superstiti-indiretta-e-di-reversibilit-.html"
  },
  {
   "titolo": "INPS: circolare 19 dicembre 2025, n. 153 (rinnovo delle pensioni 2026)",
   "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2025.12.circolare-numero-153-del-19-12-2025_15109.html"
  },
  {
   "titolo": "INPS: circolare 22 dicembre 2023, n. 108 (tetto alla riduzione per redditi)",
   "url": "https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2023.12.circolare-numero-108-del-22-12-2023_14390.html"
  },
  {
   "titolo": "INPS: perequazione da gennaio 2027 (notizia dell'11/11/2026)",
   "url": "https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.11.pensioni-perequazione-da-gennaio-aumento-subito-nel-cedolino.html"
  }
 ]
};
