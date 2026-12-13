// Fonti verificate per «Cosa possono pignorarmi». File generato da
// scripts/pignoramento-dati.py da pignoramento/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-13",
 "assegno_sociale": {
  "anno": 2026,
  "mensile": 546.24,
  "testo": "L'importo dell'assegno sociale per il 2026 è 546,24 euro al mese per 13 mensilità.",
  "norma": {
   "titolo": "INPS, scheda «Assegno sociale» (546,24 euro al mese nel 2026)",
   "url": "https://www.inps.it/it/it/dettaglio-scheda.it.schede-servizio-strumento.schede-servizi.assegno-sociale-50184.assegno-sociale.html"
  }
 },
 "regole": {
  "alimentari_impignorabili": {
   "testo": "I crediti alimentari che ricevi (per esempio l'assegno di mantenimento) non si possono pignorare, tranne che per cause di alimenti e con l'autorizzazione del presidente del tribunale. Non si pignorano nemmeno i sussidi di sostentamento e quelli per maternità, malattia o funerali.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 545, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art545"
   }
  },
  "stipendio_quinto": {
   "testo": "Lo stipendio, il salario e le altre somme del rapporto di lavoro, comprese quelle per il licenziamento, si possono pignorare per un quinto per le tasse dovute allo Stato, alle Province e ai Comuni, e per un quinto per ogni altro credito.",
   "frazione": [
    1,
    5
   ],
   "norma": {
    "titolo": "Codice di procedura civile, art. 545, comma 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art545"
   }
  },
  "stipendio_alimenti": {
   "testo": "Per un debito di alimenti o di mantenimento lo stipendio si può pignorare nella misura autorizzata dal presidente del tribunale o da un giudice da lui delegato: non c'è una frazione fissa.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 545, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art545"
   }
  },
  "cumulo_meta": {
   "testo": "Se ci sono insieme pignoramenti per cause diverse (alimenti, tasse, altri crediti), il totale non può superare la metà dello stipendio o della pensione.",
   "frazione": [
    1,
    2
   ],
   "norma": {
    "titolo": "Codice di procedura civile, art. 545, comma 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art545"
   }
  },
  "pensione_minimo": {
   "testo": "La pensione non si può pignorare per una somma pari al doppio dell'assegno sociale, con un minimo di 1.000 euro. Solo la parte che supera questa soglia si può pignorare, con i limiti dello stipendio (un quinto, la metà se le cause sono diverse).",
   "multiplo_assegno": 2,
   "minimo_euro": 1000,
   "norma": {
    "titolo": "Codice di procedura civile, art. 545, comma 7",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art545"
   }
  },
  "conto_prima": {
   "testo": "Stipendio e pensione accreditati sul conto prima del pignoramento si possono pignorare solo per la parte che supera il triplo dell'assegno sociale. Quelli accreditati dal giorno del pignoramento in poi seguono i limiti dello stipendio e della pensione.",
   "multiplo_assegno": 3,
   "norma": {
    "titolo": "Codice di procedura civile, art. 545, comma 8, e art. 546, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art545"
   }
  },
  "inefficacia": {
   "testo": "Il pignoramento fatto oltre questi limiti è inefficace per la parte in più, e il giudice lo rileva anche da solo.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 545, comma 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art545"
   }
  },
  "blocco_terzo": {
   "testo": "La banca o il datore di lavoro bloccano al massimo il credito scritto nel precetto più 1.000 euro (crediti fino a 1.100 euro), più 1.600 euro (da 1.100,01 a 3.200 euro) o più la metà (oltre 3.200 euro).",
   "scaglioni": [
    [
     1100,
     1000,
     null
    ],
    [
     3200,
     1600,
     null
    ],
    [
     null,
     null,
     0.5
    ]
   ],
   "norma": {
    "titolo": "Codice di procedura civile, art. 546, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art546"
   }
  },
  "piu_terzi": {
   "testo": "Se il creditore pignora presso più banche o più terzi, puoi chiedere al giudice di ridurre i pignoramenti in proporzione o di dichiararne inefficace qualcuno: decide entro 20 giorni.",
   "giorni": 20,
   "norma": {
    "titolo": "Codice di procedura civile, art. 546, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art546"
   }
  },
  "cessione_quinto": {
   "testo": "Se hai già una cessione del quinto notificata, un pignoramento successivo può prendere solo la differenza tra la metà dello stipendio netto e la rata ceduta.",
   "frazione": [
    1,
    2
   ],
   "norma": {
    "titolo": "D.P.R. 180/1950, art. 68, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1950-01-05;180~art68"
   }
  },
  "ader_fasce": {
   "testo": "L'Agenzia delle entrate-Riscossione può pignorare lo stipendio per un decimo se è fino a 2.500 euro, per un settimo da 2.500 a 5.000 euro, per un quinto sopra 5.000 euro.",
   "scaglioni": [
    [
     2500,
     [
      1,
      10
     ]
    ],
    [
     5000,
     [
      1,
      7
     ]
    ],
    [
     null,
     [
      1,
      5
     ]
    ]
   ],
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 72-ter, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art72ter"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025 (testo unico versamenti e riscossione), allegato, art. 171",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art171"
   }
  },
  "ader_ultimo_stipendio": {
   "testo": "Se l'Agenzia delle entrate-Riscossione pignora il conto dove arriva lo stipendio, la banca non blocca l'ultimo stipendio accreditato.",
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 72-ter, comma 2-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art72ter"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025, allegato, art. 171, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art171"
   }
  },
  "ader_terzi": {
   "testo": "Con l'Agenzia delle entrate-Riscossione il datore di lavoro o la banca ricevono l'ordine di pagare direttamente: entro 60 giorni le somme già dovute, alle scadenze quelle future. Per le pensioni questo ordine diretto non vale: serve la citazione davanti al giudice.",
   "giorni": 60,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 72-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art72bis"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025, allegato, art. 170",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art170"
   }
  },
  "ader_pensione": {
   "testo": "Per la pensione l'art. 72-ter non richiama in modo espresso le fasce di un decimo e un settimo: resta sicuro il minimo vitale dell'art. 545, e sopra il minimo al massimo un quinto. L'INPS indica le fasce ridotte per le prestazioni che pignora l'agente della riscossione: controlla il conteggio che ti manda.",
   "norma": {
    "titolo": "INPS, «Pignoramenti su somme erogate dall'Istituto: chiarimenti» (circolare 130 del 30/9/2025)",
    "url": "https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2025.10.pignoramenti-su-somme-erogate-dall-istituto-chiarimenti.html"
   }
  },
  "ader_inizio": {
   "testo": "L'Agenzia delle entrate-Riscossione può pignorare dopo 60 giorni dalla notifica della cartella. Se è passato più di un anno, prima deve notificarti un'intimazione a pagare entro 5 giorni, che vale un anno.",
   "giorni": 60,
   "giorni_intimazione": 5,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 50",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art50"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025, allegato, art. 146",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art146"
   }
  },
  "ader_prima_casa": {
   "testo": "L'Agenzia delle entrate-Riscossione non può mettere all'asta la tua unica casa se ci abiti e hai lì la residenza, salvo che sia di lusso o di categoria catastale A/8 o A/9. Per gli altri immobili può procedere solo se il debito supera 120.000 euro e dopo almeno sei mesi dall'iscrizione dell'ipoteca.",
   "mesi": 6,
   "euro": 120000,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 76",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art76"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025, allegato, art. 177",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art177"
   }
  },
  "ader_ipoteca": {
   "testo": "L'Agenzia delle entrate-Riscossione può iscrivere ipoteca, per il doppio del debito, solo se il debito è almeno 20.000 euro, e prima deve mandarti una comunicazione: hai 30 giorni per pagare.",
   "giorni": 30,
   "euro": 20000,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 77, commi 1, 1-bis e 2-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art77"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025, allegato, art. 178",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art178"
   }
  },
  "ader_fermo": {
   "testo": "Per il fermo dell'auto l'Agenzia delle entrate-Riscossione ti manda prima un preavviso: se in 30 giorni non paghi, il fermo viene iscritto senza altri avvisi. Non si fa se nei 30 giorni dimostri che il veicolo serve alla tua impresa o professione. Chi circola con un veicolo sotto fermo prende la sanzione del Codice della strada.",
   "giorni": 30,
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 86",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art86"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025, allegato, art. 187",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art187"
   }
  },
  "ader_opposizioni": {
   "testo": "Contro l'Agenzia delle entrate-Riscossione davanti al giudice ordinario non si contesta il debito (quello va alla Corte di giustizia tributaria per le tasse) né la notifica della cartella, ma si può contestare la pignorabilità dei beni e gli atti successivi alla cartella o all'intimazione.",
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 57, e Corte costituzionale, sentenza 114/2018",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art57"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025, allegato, art. 154",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art154"
   }
  },
  "ader_terzo_casa": {
   "testo": "Con l'Agenzia delle entrate-Riscossione il coniuge e i parenti fino al terzo grado possono dimostrare che un mobile trovato in casa è loro solo con un atto pubblico o una scrittura privata con data certa anteriore al debito. L'opposizione va fatta prima del primo incanto.",
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 58",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art58"
   },
   "dal2027": {
    "titolo": "D.lgs. 33/2025, allegato, art. 155",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2025-03-24;33:1~art155"
   }
  },
  "ader_rate": {
   "testo": "Dalla domanda di rateizzazione all'Agenzia delle entrate-Riscossione, finché non è respinta o non decadi: la prescrizione è sospesa, non si iscrivono nuovi fermi o ipoteche (restano quelli già iscritti) e non partono nuovi pignoramenti. Il pagamento della prima rata estingue i pignoramenti già avviati, salvo che siano arrivati in fondo (asta riuscita, assegnazione chiesta, dichiarazione positiva del terzo).",
   "norma": {
    "titolo": "D.P.R. 602/1973, art. 19, commi 1-quater e 1-quater.2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1973-09-29;602~art19"
   }
  },
  "impignorabili_assoluti": {
   "testo": "Non si pignorano mai: l'anello nuziale, i vestiti, la biancheria, i letti, il tavolo da pranzo con le sedie, gli armadi, i cassettoni, il frigorifero, le stufe e i fornelli, la lavatrice, gli utensili di casa e di cucina con un mobile per contenerli; il cibo e il combustibile per un mese; le cose sacre; le lettere, i registri e gli scritti di famiglia; le decorazioni al valore; gli animali di compagnia e quelli di assistenza o terapia. Restano pignorabili i mobili (non i letti) di rilevante valore economico, artistico o di antiquariato.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 514",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art514"
   }
  },
  "impignorabili_relativi": {
   "testo": "Gli strumenti, gli oggetti e i libri indispensabili per il tuo lavoro si possono pignorare solo per un quinto, e solo se gli altri beni non bastano. Il limite non vale per le società e per chi lavora con più capitale che lavoro proprio. Gli attrezzi del fondo agricolo si pignorano solo se mancano altri mobili.",
   "frazione": [
    1,
    5
   ],
   "norma": {
    "titolo": "Codice di procedura civile, art. 515",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art515"
   }
  },
  "impignorabili_tempo": {
   "testo": "I frutti non ancora raccolti si pignorano separatamente dal terreno solo nelle ultime sei settimane prima della maturazione; i bachi da seta solo quando sono quasi tutti sui rami per il bozzolo.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 516",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art516"
   }
  },
  "auto_privato": {
   "testo": "Un creditore privato pignora l'auto o la moto con un atto notificato e trascritto al PRA: devi consegnarla entro 10 giorni, con i documenti, all'istituto vendite giudiziarie. Dopo, se circola, la polizia la ritira.",
   "giorni": 10,
   "norma": {
    "titolo": "Codice di procedura civile, art. 521-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art521bis"
   }
  },
  "casa_resti": {
   "testo": "Se la casa pignorata è quella dove vivi con la famiglia, non perdi il possesso fino al decreto di trasferimento a chi la compra all'asta, purché la tenga bene e lasci fare le visite. Il giudice ordina prima la liberazione se ostacoli le visite o non la conservi.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 560, commi 3, 8 e 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art560"
   }
  },
  "precetto": {
   "testo": "Il precetto è l'ultimo avviso: ti intima di pagare entro almeno 10 giorni, poi il creditore può pignorare. Deve dirti anche che puoi rivolgerti a un organismo per la crisi da sovraindebitamento.",
   "giorni": 10,
   "norma": {
    "titolo": "Codice di procedura civile, artt. 480 e 482",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art480"
   }
  },
  "precetto_90": {
   "testo": "Se il creditore non inizia il pignoramento entro 90 giorni dalla notifica, il precetto perde efficacia e ne serve uno nuovo.",
   "giorni": 90,
   "norma": {
    "titolo": "Codice di procedura civile, art. 481",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art481"
   }
  },
  "pignoramento_45": {
   "testo": "Il pignoramento perde efficacia se entro 45 giorni il creditore non chiede la vendita o l'assegnazione.",
   "giorni": 45,
   "norma": {
    "titolo": "Codice di procedura civile, art. 497",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art497"
   }
  },
  "presso_terzi": {
   "testo": "Il pignoramento dello stipendio, della pensione o del conto si fa con un atto notificato a te e al datore di lavoro, all'INPS o alla banca, che da quel giorno non possono pagarti le somme bloccate. L'atto ti cita davanti al giudice; il creditore deve iscrivere la causa a ruolo entro 30 giorni, altrimenti il pignoramento è inefficace.",
   "giorni": 30,
   "norma": {
    "titolo": "Codice di procedura civile, art. 543",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art543"
   }
  },
  "opposizione_esecuzione": {
   "testo": "Con l'opposizione all'esecuzione contesti il diritto del creditore di pignorare (debito pagato, prescritto, mai dovuto) o la pignorabilità dei beni. Prima del pignoramento si fa con citazione contro il precetto; dopo, con ricorso al giudice dell'esecuzione, al più tardi prima che sia disposta la vendita o l'assegnazione.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 615",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art615"
   }
  },
  "opposizione_atti": {
   "testo": "Con l'opposizione agli atti esecutivi contesti un errore di forma del titolo, del precetto, della notifica o di un singolo atto del pignoramento. Il termine è di 20 giorni: dalla notifica del titolo o del precetto, oppure dal giorno dell'atto che contesti.",
   "giorni": 20,
   "norma": {
    "titolo": "Codice di procedura civile, art. 617",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art617"
   }
  },
  "opposizione_terzo": {
   "testo": "Se pignorano un bene che è di un'altra persona (il coniuge, un figlio, un coinquilino), quella persona può fare opposizione di terzo con ricorso al giudice dell'esecuzione, prima che sia disposta la vendita o l'assegnazione.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 619",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art619"
   }
  },
  "prova_terzo": {
   "testo": "Per i mobili trovati in casa del debitore il terzo non può provare con testimoni che sono suoi, salvo che la sua professione o il suo commercio lo rendano verosimile: servono documenti, come fatture o contratti.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 621",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art621"
   }
  },
  "conversione": {
   "testo": "Prima che il giudice disponga la vendita o l'assegnazione puoi chiedere di sostituire i beni pignorati con una somma pari al debito, interessi e spese. Con la domanda depositi almeno un sesto; per case e mobili il giudice può concedere il resto in rate mensili fino a 48 mesi. Se ritardi una rata di oltre 30 giorni, perdi quanto versato. Si può chiedere una sola volta.",
   "giorni": 30,
   "mesi": 48,
   "frazione": [
    1,
    6
   ],
   "norma": {
    "titolo": "Codice di procedura civile, art. 495",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art495"
   }
  },
  "termini_computo": {
   "testo": "Nei termini a giorni non si conta il primo giorno; se l'ultimo cade di sabato, domenica o festivo, si va al primo giorno lavorativo.",
   "norma": {
    "titolo": "Codice di procedura civile, art. 155",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art155"
   }
  },
  "feriale": {
   "testo": "Dal 1° al 31 agosto i termini dei processi sono sospesi, ma non per le cause di opposizione all'esecuzione. Per prudenza i 20 giorni dell'opposizione agli atti sono contati senza la pausa di agosto.",
   "norma": {
    "titolo": "Legge 742/1969, artt. 1 e 3, e Ordinamento giudiziario (r.d. 12/1941), art. 92",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1969-10-07;742~art3"
   }
  },
  "inps_prestazioni": {
   "testo": "NASpI, cassa integrazione e le altre indennità che sostituiscono lo stipendio si pignorano come lo stipendio. Maternità, malattia e sussidi per i funerali non si pignorano (salvo i debiti verso l'INPS stesso).",
   "norma": {
    "titolo": "INPS, «Pignoramenti su somme erogate dall'Istituto: chiarimenti» (circolare 130 del 30/9/2025)",
    "url": "https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2025.10.pignoramenti-su-somme-erogate-dall-istituto-chiarimenti.html"
   }
  }
 },
 "rimandi": {
  "cartelle": "../cartelle/",
  "debiti": "../debiti/",
  "patrocinio": "../patrocinio/"
 },
 "avvertenze": [
  "Dal 1° gennaio 2027 le regole della riscossione passano dal d.P.R. 602/1973 al testo unico versamenti e riscossione (d.lgs. 33/2025): stesse regole, numeri di articolo nuovi (72-ter diventa 171, 76 diventa 177, 77 diventa 178, 86 diventa 187).",
  "Dal 1° gennaio 2027 l'assegno sociale viene rivalutato: cambiano il minimo vitale della pensione e la soglia del conto corrente. La legge di bilancio 2027 è in approvazione: controlla se cambia qualcosa."
 ]
};
