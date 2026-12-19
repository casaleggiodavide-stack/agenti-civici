// Fonti verificate per «TFR: in azienda o nel fondo pensione». File generato da scripts/fondo-pensione-dati.py
// da fondo-pensione/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-19",
 "cifre": {
  "nota": "Le cifre che cambiano ogni anno: si aggiornano solo qui, poi si rilancia scripts/fondo-pensione-dati.py",
  "anno": 2026,
  "deducibile": 5300,
  "deducibile_prima": 5164.57,
  "irpef": [
   [
    28000,
    23
   ],
   [
    50000,
    33
   ],
   [
    null,
    43
   ]
  ],
  "assegno_sociale_mese": 546.24,
  "assegno_sociale_mensilita": 13,
  "contributo_inps_lavoratore": 9.19,
  "fonti": {
   "assegno_sociale": {
    "titolo": "INPS, scheda «Assegno sociale» (546,24 euro al mese per 13 mensilità nel 2026)",
    "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.assegno-sociale-50184.assegno-sociale.html"
   },
   "contributo_inps": {
    "titolo": "INPS, circolare n. 23 del 24 gennaio 2007: 9,19% a carico del lavoratore",
    "url": "https://servizi2.inps.it/servizi/Bussola/visualizzadoc.aspx?sVirtuaLURL=%2Fcircolari%2FCircolare+numero+23+del+24-1-2007.htm"
   }
  }
 },
 "regole": {
  "adesione_automatica": {
   "testo": "Se sei assunto per la prima volta nel settore privato dal 1° luglio 2026, aderisci in automatico al fondo pensione previsto dal contratto collettivo: ci vanno tutto il TFR, il contributo del datore e il tuo, nella misura scritta negli accordi. Se ci sono più fondi vale quello con più iscritti in azienda, salvo accordo aziendale. Se nessun contratto prevede un fondo, il TFR va al fondo residuale indicato dalla legge, senza contributi. Sono esclusi i lavoratori domestici.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, commi 7, 7-bis e 7-ter (testo della legge 199/2025, art. 1, commi 204 e 205)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2026-12-19"
   },
   "dal": "2026-07-01"
  },
  "rinuncia": {
   "testo": "Hai 60 giorni dalla data di prima assunzione per dire di no: puoi mandare tutto il TFR a un altro fondo scelto da te oppure lasciarlo in azienda, con le regole dell'articolo 2120 del codice civile. Se lo lasci in azienda puoi cambiare idea più avanti e versare a un fondo il TFR futuro. Il datore conserva la tua dichiarazione e te ne dà copia.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, comma 7-quater",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2026-12-19"
   },
   "giorni": 60
  },
  "decorrenza": {
   "testo": "Se non dici niente, il datore comincia a versare dal mese dopo la scadenza dei 60 giorni e versa anche quanto dovuto dal giorno dell'assunzione: l'adesione vale da quel giorno.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, comma 7-quinquies",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2026-12-19"
   }
  },
  "informativa": {
   "testo": "All'assunzione il datore deve informarti sugli accordi che prevedono la previdenza complementare, sull'adesione automatica, sul fondo di destinazione, sulle scelte possibili e sui tempi.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, commi 8 e 9-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2026-12-19"
   }
  },
  "linea_automatica": {
   "testo": "Con l'adesione automatica dal 1° luglio 2026 i soldi vanno in linee o percorsi di investimento scelti in base all'età e agli anni che mancano alla pensione, non più nella linea garantita.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, comma 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2026-12-19"
   }
  },
  "non_prima": {
   "testo": "Se hai già lavorato come dipendente e cambi lavoro dal 1° luglio 2026, l'adesione automatica scatta solo se hai un fondo pensione a cui versi il TFR, anche in parte: hai 60 giorni dall'assunzione per indicare a quale fondo mandare il nuovo TFR, altrimenti va al fondo del contratto della nuova azienda. Se al fondo versi solo contributi, se non ne hai uno o se hai riscattato tutto, l'automatismo non scatta e il TFR resta in azienda.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, comma 9-bis; COVIP, Direttive del 19 giugno 2026, paragrafo 3",
    "url": "https://www.mefop.it/cms/doc/30358/direttive-adesione-automatica-19-06-2026.pdf"
   },
   "giorni": 60
  },
  "direttive": {
   "testo": "La rinuncia deve arrivare al datore entro i 60 giorni. Le sospensioni del lavoro non fermano il conto. L'adesione automatica non vale per i contratti a termine più brevi di 60 giorni, né se il rapporto finisce prima dei 60 giorni. Non riguarda i dipendenti pubblici né chi resta nello stesso posto di lavoro.",
   "norma": {
    "titolo": "COVIP, Direttive in materia di adesione automatica, deliberazione del 19 giugno 2026 (copia su mefop.it)",
    "url": "https://www.mefop.it/cms/doc/30358/direttive-adesione-automatica-19-06-2026.pdf"
   }
  },
  "regime_prima": {
   "testo": "Per chi è stato assunto per la prima volta fino al 30 giugno 2026 valgono le regole di prima: sei mesi dall'assunzione per scegliere. Se non dici niente, dal mese dopo il TFR va al fondo del contratto, nella linea garantita. Con il solo TFR non ci sono obblighi di contributo, né per te né per il datore.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, commi 7, 8, 9 e 10, testo in vigore fino al 31 dicembre 2025, applicato agli assunti fino al 30 giugno 2026 (COVIP, Direttive del 19 giugno 2026, paragrafo 1)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2025-12-31"
   },
   "mesi": 6
  },
  "modulo": {
   "testo": "Per gli assunti dopo il 30 giugno 2026 il modulo è il TFR3, allegato al decreto interministeriale del 4 settembre 2026; per gli altri restano il TFR1 e il TFR2 del 2007. Il modulo te lo dà il datore di lavoro.",
   "norma": {
    "titolo": "INPS, notizia del 30 settembre 2026 sul messaggio n. 3021/2026 (modulo TFR3)",
    "url": "https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.09.lavoratori-del-settore-privato-destinazione-del-tfr.html"
   }
  },
  "contributo_datore": {
   "testo": "I contratti collettivi possono fissare un contributo minimo del datore e del lavoratore per chi aderisce. Se aderisci con il solo TFR, il contributo del datore non è obbligatorio; se versi anche il tuo e il contratto lo prevede, il datore deve aggiungere il suo, nei limiti e nei modi scritti nel contratto.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, commi 2 e 10",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2026-12-19"
   }
  },
  "contributo_basso": {
   "testo": "Con l'adesione automatica il tuo contributo non è obbligatorio se la retribuzione annua lorda è sotto l'assegno sociale annuo: lo dichiari entro i 60 giorni.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, comma 7-bis; COVIP, Direttive del 19 giugno 2026, paragrafo 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2026-12-19"
   }
  },
  "deducibilita": {
   "testo": "I contributi tuoi e del datore si tolgono dal reddito fino a 5.300 euro l'anno dal 2026 (5.164,57 fino al 2025). Il TFR versato al fondo non conta in questo limite. Quello che non deduci va comunicato al fondo entro il 31 dicembre dell'anno dopo, così non sarà tassato all'uscita.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 8, commi 4 e 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art8!vig=2026-12-19"
   }
  },
  "tfr": {
   "testo": "Ogni anno matura una quota pari alla retribuzione annua divisa per 13,5. Al 31 dicembre il TFR accumulato, esclusa la quota dell'anno, cresce dell'1,5% fisso più il 75% dell'aumento dei prezzi ISTAT. Con 8 anni nella stessa azienda puoi chiedere una volta sola un anticipo fino al 70%.",
   "norma": {
    "titolo": "Codice civile, art. 2120 (testo della legge 297/1982, art. 1)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1982-05-29;297~art1"
   },
   "divisore": 13.5,
   "fisso": 1.5,
   "quota_prezzi": 75
  },
  "tfr_trattenuta": {
   "testo": "Dalla quota di TFR si toglie lo 0,50% della retribuzione, che il datore versa all'INPS per le pensioni: restano circa 6,91 euro ogni 100 di retribuzione.",
   "norma": {
    "titolo": "Legge 297/1982, art. 3, ultimi due commi",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1982-05-29;297~art3"
   },
   "percento": 0.5
  },
  "tfr_tassa_rivalutazione": {
   "testo": "Sulla rivalutazione del TFR si paga ogni anno un'imposta del 17%.",
   "norma": {
    "titolo": "D.lgs. 47/2000, art. 11, comma 3 (dal 2027 nel testo unico dei versamenti, d.lgs. 33/2025)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2000-02-18;47~art11!vig=2026-12-19"
   },
   "percento": 17
  },
  "tfr_tassa": {
   "testo": "Il TFR in azienda ha la tassazione separata: si divide il totale, senza le rivalutazioni, per gli anni di lavoro, si moltiplica per 12 e si applica l'aliquota IRPEF media di quel reddito. Poi l'Agenzia delle Entrate rifà il conto con l'aliquota media dei cinque anni prima e chiede o restituisce la differenza.",
   "norma": {
    "titolo": "TUIR, art. 19, comma 1 (dal 2027 art. 21 del d.lgs. 117/2026)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art19!vig=2026-12-19"
   }
  },
  "irpef": {
   "testo": "Scaglioni IRPEF: 23% fino a 28.000 euro, 33% fino a 50.000 euro, 43% oltre.",
   "norma": {
    "titolo": "TUIR, art. 11, comma 1 (stesse aliquote nell'art. 11 del d.lgs. 117/2026, dal 2027)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art11!vig=2026-12-19"
   }
  },
  "tassa_rendimenti": {
   "testo": "Sui rendimenti del fondo pensione si paga ogni anno un'imposta del 20% (meno per la parte in titoli di Stato): la versa il fondo.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 17, comma 1 (dal 2027 art. 257 del d.lgs. 117/2026)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art17!vig=2026-12-19"
   },
   "percento": 20
  },
  "prestazioni": {
   "testo": "I soldi del fondo li prendi quando vai in pensione, con almeno cinque anni di partecipazione: in capitale al massimo il 50%, il resto come rendita o a rate. Puoi avere tutto in capitale solo se la rendita che verrebbe dal 70% della somma è sotto la metà dell'assegno sociale.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 11, commi 2, 3 e 3-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art11!vig=2026-12-19"
   },
   "anni": 5,
   "capitale": 50
  },
  "prestazioni_tassa": {
   "testo": "Alla fine paghi il 15% sulla parte formata da TFR e contributi dedotti, non sui rendimenti già tassati. Dal sedicesimo anno di partecipazione l'aliquota scende di 0,30 punti l'anno, fino al 9% dopo 35 anni.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 11, comma 6 (dal 2027 art. 258, comma 4, del d.lgs. 117/2026: stesse aliquote)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art11!vig=2026-12-19"
   },
   "massima": 15,
   "riduzione": 0.3,
   "dopo": 15,
   "minima": 9
  },
  "anticipazioni": {
   "testo": "Dal fondo puoi chiedere un anticipo: fino al 75% in ogni momento per spese sanitarie gravissime tue, del coniuge o dei figli (tassa dal 15% al 9%); dopo otto anni fino al 75% per comprare o ristrutturare la prima casa tua o dei figli e fino al 30% per qualsiasi altro motivo (tassa 23%). In tutto mai più del 75% dei versamenti più i guadagni. Puoi rimettere i soldi nel fondo quando vuoi.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 11, commi 7, 8 e 9 (dal 2027 art. 258, commi 7 e 8, del d.lgs. 117/2026: stesse percentuali)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art11!vig=2026-12-19"
   },
   "anni": 8,
   "casa": 75,
   "sanitarie": 75,
   "altro": 30,
   "tassa": 23
  },
  "riscatti": {
   "testo": "Puoi riscattare metà della posizione se resti senza lavoro da 12 a 48 mesi, o se l'azienda ricorre a mobilità o cassa integrazione. Puoi riscattare tutto se resti senza lavoro da più di 48 mesi o con un'invalidità permanente che riduce la capacità di lavoro a meno di un terzo. Se non scegli, la posizione resta nel fondo e continua a essere investita.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 14, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art14!vig=2026-12-19"
   },
   "mesi_parziale": 12,
   "mesi_totale": 48,
   "parziale": 50
  },
  "riscatti_tassa": {
   "testo": "Sul riscatto per disoccupazione, cassa integrazione, invalidità o morte la tassa va dal 15% al 9%. Se invece riscatti solo perché hai perso i requisiti per restare in quel fondo (per esempio hai cambiato settore), la tassa è del 23%.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 14, commi 4 e 5 (dal 2027 art. 259 del d.lgs. 117/2026)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art14!vig=2026-12-19"
   },
   "tassa": 23
  },
  "trasferimento": {
   "testo": "Dopo due anni nel fondo puoi trasferire tutta la posizione a un altro fondo, senza tasse. Dal 31 ottobre 2026, se trasferisci, hai diritto a far versare al nuovo fondo anche il contributo del datore, oltre al TFR. Se cambi lavoro e perdi i requisiti puoi trasferire anche prima. Il fondo deve chiudere la pratica entro sei mesi dalla richiesta.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 14, commi 2, lettera a), 6, 7 e 8",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art14!vig=2026-12-19"
   },
   "anni": 2,
   "mesi": 6
  },
  "rita": {
   "testo": "La RITA è una rendita a rate fino all'età della pensione di vecchiaia. La chiedi se hai smesso di lavorare, hai almeno 20 anni di contributi e ti mancano al massimo 5 anni alla pensione di vecchiaia; oppure se sei senza lavoro da più di 24 mesi e ti mancano al massimo 10 anni. Puoi usare tutta la posizione o una parte. La tassa va dal 15% al 9%.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 11, commi 4, 4-bis e 4-ter (dal 2027, per la tassa, art. 258, comma 1, del d.lgs. 117/2026)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art11!vig=2026-12-19"
   },
   "anni": 5,
   "contributi": 20,
   "mesi_inoccupato": 24,
   "anni_inoccupato": 10
  },
  "intangibile": {
   "testo": "Finché i soldi sono nel fondo i creditori non possono toccarli. Le rendite e gli anticipi per la salute hanno gli stessi limiti di pignoramento delle pensioni; riscatti e altri anticipi no.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 11, comma 10",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art11!vig=2026-12-19"
   }
  },
  "morte": {
   "testo": "Se muori prima della pensione, la posizione va agli eredi o alle persone che hai indicato al fondo.",
   "norma": {
    "titolo": "D.lgs. 252/2005, art. 14, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-12-05;252~art14!vig=2026-12-19"
   }
  },
  "omessi": {
   "testo": "Se il datore insolvente non ha versato i contributi al fondo, dopo la procedura concorsuale puoi chiedere al Fondo di garanzia dell'INPS di versarli al tuo fondo.",
   "norma": {
    "titolo": "D.lgs. 80/1992, art. 5, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-01-27;80~art5"
   }
  },
  "reclamo": {
   "testo": "Il reclamo al fondo si fa per iscritto. Il fondo deve rispondere entro 45 giorni da quando lo riceve.",
   "norma": {
    "titolo": "COVIP, Istruzioni per la trattazione dei reclami, deliberazione del 4 novembre 2010, art. 3, comma 2 (copia su mefop.it)",
    "url": "https://www.mefop.it/cms/doc/12663/istruzioni-sulla-trattazione-dei-reclami1.pdf"
   },
   "giorni": 45
  },
  "esposto": {
   "testo": "Puoi scrivere alla COVIP se il fondo non risponde entro 45 giorni o se la risposta non ti soddisfa. Servono il nome del fondo e il numero di iscrizione all'Albo, i tuoi dati, i fatti e le copie di reclamo e risposta; gli esposti anonimi non sono esaminati. La COVIP vigila sui fondi: non decide le liti tra te e il fondo o tra te e il datore.",
   "norma": {
    "titolo": "COVIP, La trasmissione degli esposti alla COVIP, guida pratica (copia su bnpparibascardif.it)",
    "url": "https://bnpparibascardif.it/guida_esposti_covip-2021"
   },
   "pec": "protocollo@pec.covip.it",
   "indirizzo": "Piazza Augusto Imperatore, 27 - 00186 Roma"
  }
 }
};
