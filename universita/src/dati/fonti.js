// Fonti verificate per «Università: tasse e borse di studio».
// File generato da scripts/universita-dati.py: non modificarlo a mano.

export default {
 "verificato": "2026-12-13",
 "valori": {
  "anno_accademico": "2026/2027",
  "isee_borsa": 28339.88,
  "ispe_borsa": 61608.48,
  "borsa_fuori_sede": 7171.11,
  "borsa_pendolare": 4190.71,
  "borsa_in_sede": 2890.16,
  "no_tax": 22000,
  "isee_tetto": 30000,
  "isee_base_257": 13000,
  "percento_257": 7,
  "riduzioni_dm1014": [
   [
    24000,
    80
   ],
   [
    26000,
    50
   ],
   [
    28000,
    25
   ],
   [
    30000,
    10
   ]
  ],
  "minimo_258": 200,
  "aumento_258": 50,
  "tassa_minima": 120,
  "tassa_fasce": [
   120,
   140,
   160
  ],
  "tassa_massima": 200,
  "tassa_senza_delibera": 140,
  "affitto_tetto": 2633,
  "detrazione_percento": 19,
  "contributo_locazioni_isee": 20000,
  "capacita_reddito": 9000
 },
 "regole": {
  "contributo": {
   "testo": "Nelle università statali paghi un solo contributo all'anno, il contributo onnicomprensivo, deciso da ogni ateneo con il suo regolamento. A parte restano l'imposta di bollo e la tassa regionale per il diritto allo studio. L'ateneo non può chiedere altre tasse fino alla laurea, salvo servizi che chiedi tu.",
   "norma": {
    "titolo": "Legge 232/2016, art. 1, commi 252, 253 e 260",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2016-12-11;232~art1-com252"
   }
  },
  "no_tax_legge": {
   "testo": "La legge esonera dal contributo chi ha l'ISEE entro la soglia, è iscritto da non più anni della durata normale del corso più uno e ha i crediti richiesti: almeno 10 entro il 10 agosto del primo anno per iscriversi al secondo, almeno 25 nei dodici mesi prima del 10 agosto per gli anni dopo. Al primo anno conta solo l'ISEE.",
   "norma": {
    "titolo": "Legge 232/2016, art. 1, commi 255 e 256",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2016-12-11;232~art1-com255"
   }
  },
  "no_tax": {
   "testo": "Dall'anno accademico 2021/2022 l'esonero totale (la «no tax area») vale fino a 22.000 euro di ISEE, con gli stessi requisiti di anni e crediti. Tra 22.000 e 30.000 euro il contributo massimo di legge è ridotto: dell'80% fino a 24.000, del 50% fino a 26.000, del 25% fino a 28.000, del 10% fino a 30.000. Il decreto vale anche per il 2026/2027: il Ministero ha ripartito i fondi della no tax area 2026/27 a dicembre 2026.",
   "norma": {
    "titolo": "D.M. 3 agosto 2021, n. 1014, art. 1, comma 1, lettere a) e b)",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n1014-del-03-08-2021"
   }
  },
  "tetto_257": {
   "testo": "Con ISEE tra 13.001 e 30.000 euro, se sei nei tempi e hai i crediti, il contributo non può superare il 7% della parte di ISEE sopra 13.000 euro.",
   "norma": {
    "titolo": "Legge 232/2016, art. 1, comma 257",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2016-12-11;232~art1-com257"
   }
  },
  "tetto_258": {
   "testo": "Con ISEE sotto i 30.000 euro, se hai i crediti ma sei iscritto da più anni della durata del corso più uno, il contributo non può superare quello dei commi 255 e 257 aumentato del 50%, con un minimo di 200 euro.",
   "norma": {
    "titolo": "Legge 232/2016, art. 1, comma 258",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2016-12-11;232~art1-com258"
   }
  },
  "ateneo": {
   "testo": "Ogni ateneo può fare di più: esoneri o riduzioni per altre categorie, una no tax area più ampia, esoneri parziali anche per chi non ha i crediti. Le regole del tuo ateneo sono nel regolamento sulla contribuzione studentesca.",
   "norma": {
    "titolo": "Legge 232/2016, art. 1, comma 259; D.M. 1014/2021, art. 1, comma 1, lettera c)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2016-12-11;232~art1-com259"
   }
  },
  "esclusi": {
   "testo": "Queste regole non valgono per le università non statali, le telematiche, le istituzioni a ordinamento speciale e l'Università di Trento, che decidono le tasse da sole. Per le istituzioni statali dell'alta formazione artistica e musicale (conservatori, accademie) valgono i commi da 255 a 258.",
   "norma": {
    "titolo": "Legge 232/2016, art. 1, commi 266 e 267",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2016-12-11;232~art1-com266"
   }
  },
  "esonero_idonei": {
   "testo": "Le università esonerano totalmente da tasse e contributi chi ha i requisiti per la borsa di studio (anche se la borsa non arriva per mancanza di fondi) e gli studenti con handicap riconosciuto (legge 104/1992, art. 3, comma 1) o invalidità almeno del 66%. Chi chiede la borsa per un anno successivo al primo non paga finché non escono le graduatorie; agli esonerati la prima rata pagata va rimborsata.",
   "norma": {
    "titolo": "D.lgs. 68/2012, art. 9, commi 2, 8 e 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2012-03-29;68~art9"
   }
  },
  "esonero_altri": {
   "testo": "Esonero totale anche per chi interrompe gli studi per una malattia grave e prolungata certificata, per quel periodo, e per chi ricongiunge la carriera dopo almeno due anni di interruzione (paga solo un diritto fisso per ogni anno).",
   "norma": {
    "titolo": "D.lgs. 68/2012, art. 9, commi 4 e 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2012-03-29;68~art9"
   }
  },
  "tassa_regionale": {
   "testo": "La tassa regionale per il diritto allo studio si paga alla Regione (o Provincia autonoma) dove l'università ha la sede legale. Le Regioni la dividono in tre fasce di ISEE: almeno 120, 140 e 160 euro, al massimo 200. Se la Regione non fissa gli importi, si pagano 140 euro. Sono esonerati i vincitori e gli idonei della borsa di studio.",
   "norma": {
    "titolo": "Legge 549/1995, art. 3, commi 20, 21 e 22 (comma 21 sostituito dal d.lgs. 68/2012, art. 18, comma 8)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1995-12-28;549~art3"
   }
  },
  "borsa_soglie": {
   "testo": "Per la borsa di studio 2026/2027 l'ISEE non può superare 28.339,88 euro e l'ISPE 61.608,48 euro: si guardano tutti e due. Ogni ente regionale può fissare soglie più basse, fino al 30% in meno.",
   "norma": {
    "titolo": "Decreto direttoriale MUR 10 febbraio 2026, n. 176; D.M. 17 dicembre 2021, n. 1320, art. 4, commi 2 e 3",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-direttoriale-n-176-del-10-02-2026"
   }
  },
  "borsa_importi": {
   "testo": "Gli importi minimi della borsa 2026/2027 sono 7.171,11 euro per chi è fuori sede, 4.190,71 euro per chi è pendolare e 2.890,16 euro per chi studia in sede. L'ente regionale può dare di più.",
   "norma": {
    "titolo": "Decreto direttoriale MUR 10 febbraio 2026, n. 175; D.M. 1320/2021, art. 3, commi 2 e 10",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-direttoriale-n-175-del-10-02-2026"
   }
  },
  "borsa_15": {
   "testo": "Con ISEE fino alla metà del limite nazionale la borsa aumenta del 15%.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 3, comma 3",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "borsa_stem": {
   "testo": "Per le studentesse iscritte a corsi di scienze, tecnologia, ingegneria e matematica (STEM) la borsa aumenta del 20%.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 3, comma 5",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "borsa_disabili": {
   "testo": "Per gli studenti con handicap riconosciuto o invalidità almeno del 66% la borsa può aumentare fino al 40%, dura più a lungo (9 semestri nella triennale, 7 nella magistrale, 13 o 15 nel ciclo unico) e il bando può chiedere fino al 40% di crediti in meno.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 2, comma 2, e art. 3, comma 4; d.P.C.M. 9 aprile 2001, art. 14, comma 2",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "borsa_riduzione": {
   "testo": "Con ISEE fino a due terzi del limite nazionale la borsa è sempre intera. Sopra, il bando può ridurla gradualmente fino alla metà dell'importo minimo, ma gli aumenti del 2021 (900 euro fuori sede, 700 pendolari, 500 in sede) restano.",
   "norma": {
    "titolo": "d.P.C.M. 9 aprile 2001, art. 9, comma 6; D.M. 1320/2021, art. 3, commi 2 e 8",
    "url": "https://www.regione.lazio.it/sites/default/files/documentazione/DPCM_09_04_2001.pdf"
   }
  },
  "borsa_servizi": {
   "testo": "Se l'ente ti dà gratis il posto alloggio, alla borsa da fuori sede toglie fino a 1.500 euro l'anno; per ogni pasto gratuito al giorno fino a 600 euro l'anno, in proporzione ai mesi. Con ISEE fino a due terzi del limite nazionale la borsa resta intera.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 3, commi 6, 7 e 8",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "borsa_durata": {
   "testo": "La borsa spetta per il primo titolo di quel livello: sette semestri nella triennale, cinque nella magistrale, la durata del corso più un semestre nel ciclo unico. Nell'ultimo semestre la borsa è la metà. Chi si laurea nei tempi del corso riceve in più metà della borsa dell'ultimo anno.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 2, commi 1, 3 e 5",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "merito_primo_anno": {
   "testo": "Al primo anno la borsa si ottiene con i soli requisiti economici: 20% entro il 10 novembre, 30% entro il 31 dicembre, il restante 50% quando raggiungi il merito minimo fissato dal bando (al massimo 20 crediti) entro il 10 agosto. Al primo anno della magistrale la prima metà arriva entro il 31 dicembre e la seconda con il merito minimo (al massimo 20 crediti) entro il 10 agosto.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 5, commi 1, 2 e 3",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "revoca": {
   "testo": "Al primo anno la borsa è revocata se entro il 30 novembre dell'anno dopo l'iscrizione non hai almeno 20 crediti; l'ente in casi eccezionali può spostare il termine di non oltre 90 giorni. Con la revoca le somme vanno restituite, anche a rate secondo gli accordi dell'ente.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 5, comma 4",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "merito_laurea": {
   "testo": "Negli anni dopo il primo della laurea triennale servono, entro il 10 agosto dell'anno della domanda: 25 crediti per il secondo anno, 80 per il terzo, 135 per l'ultimo semestre.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 5, comma 5",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "merito_ciclo": {
   "testo": "Nel ciclo unico servono, entro il 10 agosto: 25 crediti per il secondo anno, 80 per il terzo, 135 per il quarto, 190 per il quinto, 245 per il sesto; per l'ulteriore semestre 55 crediti più di quelli dell'ultimo anno.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 5, comma 6",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "merito_magistrale": {
   "testo": "Nella laurea magistrale servono, entro il 10 agosto: 30 crediti per il secondo anno, 80 per l'ultimo semestre. Se all'iscrizione ti hanno riconosciuto più di 180 crediti, i requisiti crescono di quelli in più. Puoi usare il bonus non usato nella triennale.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 5, comma 8",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "bonus": {
   "testo": "Ai crediti fatti puoi aggiungere un «bonus»: 5 crediti se lo usi per la prima volta per il secondo anno, 12 per il terzo, 15 per gli anni dopo. La parte non usata resta per gli anni successivi.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 5, comma 7",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "mobilita": {
   "testo": "Chi è idoneo alla borsa e parte per un programma di studio all'estero riconosciuto (per esempio Erasmus) ha diritto una volta per corso a 600 euro al mese in più, fino a dieci mesi, meno la borsa europea; più il rimborso del viaggio fino a 100 euro in Europa e 500 fuori.",
   "norma": {
    "titolo": "D.M. 1320/2021, art. 3, comma 9",
    "url": "https://www.mur.gov.it/it/atti-e-normativa/decreto-ministeriale-n-1320-del-17-12-2021"
   }
  },
  "fuori_sede": {
   "testo": "Sei «fuori sede» se abiti lontano dalla sede del corso e per questo prendi una casa in affitto vicino all'università, pagando, per almeno dieci mesi. Se l'alloggio è gratis sei «pendolare». Sei «in sede» se abiti nel Comune del corso o vicino. Distanze e tempi li fissa il bando della tua Regione.",
   "norma": {
    "titolo": "d.P.C.M. 9 aprile 2001, art. 4, comma 8",
    "url": "https://www.regione.lazio.it/sites/default/files/documentazione/DPCM_09_04_2001.pdf"
   }
  },
  "indipendente": {
   "testo": "Conti come nucleo a sé, senza i redditi dei genitori, solo se vivi fuori dalla casa della famiglia da almeno due anni, in un alloggio che non è di un familiare, e hai un reddito adeguato: 9.000 euro l'anno (l'ente può variare del 5%).",
   "norma": {
    "titolo": "d.P.C.M. 159/2013, art. 8, comma 2; D.M. 1320/2021, art. 3, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.del.consiglio.dei.ministri:2013-12-05;159~art8"
   }
  },
  "isee_validita": {
   "testo": "La dichiarazione per l'ISEE (DSU) vale dalla presentazione fino al 31 dicembre: per i bandi del 2027 serve una DSU presentata nel 2027, con l'ISEE per le prestazioni universitarie.",
   "norma": {
    "titolo": "d.P.C.M. 159/2013, art. 10, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.del.consiglio.dei.ministri:2013-12-05;159~art10"
   }
  },
  "bando_45": {
   "testo": "I bandi per le borse vanno pubblicati almeno 45 giorni prima della scadenza.",
   "norma": {
    "titolo": "d.P.C.M. 9 aprile 2001, art. 4, comma 9",
    "url": "https://www.regione.lazio.it/sites/default/files/documentazione/DPCM_09_04_2001.pdf"
   }
  },
  "sanita": {
   "testo": "Hai l'assistenza sanitaria di base nella Regione dell'università, anche se è diversa da quella dove sei residente.",
   "norma": {
    "titolo": "D.lgs. 68/2012, art. 7, comma 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2012-03-29;68~art7"
   }
  },
  "contributo_affitto": {
   "testo": "C'è un fondo statale per un contributo all'affitto degli studenti fuori sede delle università statali con ISEE fino a 20.000 euro, nei tempi e con i crediti della no tax area, che non hanno altri contributi pubblici per l'alloggio. Lo distribuiscono le università con un loro avviso.",
   "norma": {
    "titolo": "Legge 178/2020, art. 1, comma 526",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2020-12-30;178~art1-com526"
   }
  },
  "detrazione_tasse": {
   "testo": "Le tasse e i contributi pagati all'università si detraggono dall'IRPEF al 19%: per intero se l'università è statale, entro i limiti del decreto annuale del Ministero se non è statale. La detrazione la prende chi paga, anche il genitore che ha lo studente a carico.",
   "norma": {
    "titolo": "Testo unico delle imposte sui redditi (d.P.R. 917/1986), art. 15, comma 1, lettera e), e comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art15!vig=2026-12-13"
   }
  },
  "detrazione_affitto": {
   "testo": "Lo studente fuori sede iscritto a un corso di laurea in un'università di un altro Comune, distante almeno 100 chilometri e comunque in un'altra provincia, detrae il 19% dell'affitto fino a 2.633 euro l'anno (al massimo 500,27 euro di imposta). Valgono i contratti di locazione della legge 431/1998 e i contratti di ospitalità o assegnazione con enti per il diritto allo studio, università, collegi, enti senza fini di lucro e cooperative, per case nel Comune dell'università o in quelli vicini.",
   "norma": {
    "titolo": "Testo unico delle imposte sui redditi (d.P.R. 917/1986), art. 15, comma 1, lettera i-sexies)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art15!vig=2026-12-13"
   }
  },
  "detrazione_limiti": {
   "testo": "La detrazione del 19% spetta se paghi in modo tracciabile (bonifico, carta, bollettino; non in contanti). Oltre 120.000 euro di reddito si riduce fino ad annullarsi a 240.000; oltre 75.000 euro c'è un tetto complessivo alle spese detraibili, che cresce con il numero dei figli a carico.",
   "norma": {
    "titolo": "d.P.R. 917/1986, art. 15, comma 3-bis, e art. 16-ter; legge 160/2019, art. 1, comma 679",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art16ter!vig=2026-12-13"
   }
  },
  "nuovo_testo_unico": {
   "testo": "Dal 1° gennaio 2027 le stesse detrazioni passano nel nuovo Testo unico delle imposte sui redditi: art. 14, comma 1, lettera h) per le tasse universitarie e lettera z) per l'affitto da fuori sede (stesso tetto di 2.633 euro); il pagamento tracciabile è nel comma 2.",
   "norma": {
    "titolo": "D.lgs. 19 giugno 2026, n. 117, Testo unico delle imposte sui redditi, art. 14",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2026-06-19;117"
   }
  },
  "tar": {
   "testo": "Contro un provvedimento dell'ente (esclusione, revoca, richiesta di restituzione) puoi fare ricorso al TAR entro 60 giorni da quando ti è stato comunicato o ne hai avuto piena conoscenza; dal 1° al 31 agosto i termini sono sospesi. Serve un avvocato.",
   "norma": {
    "titolo": "D.lgs. 104/2010 (codice del processo amministrativo), art. 29 e art. 41, comma 2; legge 742/1969, art. 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2010-07-02;104:2~art29"
   },
   "giorni": 60
  },
  "straordinario": {
   "testo": "In alternativa al TAR c'è il ricorso straordinario al Presidente della Repubblica, entro 120 giorni dalla comunicazione o dalla piena conoscenza dell'atto.",
   "norma": {
    "titolo": "d.P.R. 1199/1971, art. 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1971-11-24;1199~art9"
   },
   "giorni": 120
  }
 }
};
