// Fonti verificate per «Problemi con la banca». File generato da
// scripts/banca-dati.py da banca/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-05",
 "regole": {
  "reclamo_60": {
   "testo": "La banca deve avere un ufficio reclami e rispondere per iscritto entro 60 giorni da quando riceve il reclamo. Se lo respinge, deve spiegare perché e dirti come rivolgerti all'Arbitro Bancario Finanziario.",
   "norma": {
    "titolo": "Banca d'Italia, Disposizioni di trasparenza (provvedimento 11/2/2025), Sezione XI, paragrafo 3",
    "url": "https://www.bancaditalia.it/compiti/vigilanza/normativa/archivio-norme/disposizioni/trasparenza_operazioni/2025.02.13/SMDD-Disposizioni-di-trasparenza.pdf"
   },
   "giorni": 60
  },
  "reclamo_pagamenti": {
   "testo": "Per i servizi di pagamento (bonifici, carte, addebiti diretti) la risposta arriva entro 15 giornate lavorative. In casi eccezionali la banca manda una risposta provvisoria con i motivi del ritardo e la data della risposta definitiva, che non può andare oltre 35 giornate lavorative.",
   "norma": {
    "titolo": "Banca d'Italia, Disposizioni di trasparenza, Sezione XI, paragrafo 3, nota 1",
    "url": "https://www.bancaditalia.it/compiti/vigilanza/normativa/archivio-norme/disposizioni/trasparenza_operazioni/2025.02.13/SMDD-Disposizioni-di-trasparenza.pdf"
   },
   "giorni_lavorativi": 15,
   "giorni_lavorativi_max": 35
  },
  "abf_reclamo": {
   "testo": "Puoi ricorrere all'Arbitro Bancario Finanziario se la banca non ha risposto nei termini o se la risposta non ti soddisfa, anche senza avvocato. Il ricorso non si può fare se sono passati più di 12 mesi da quando hai presentato il reclamo; puoi però fare un nuovo reclamo. Il ricorso deve riguardare la stessa questione del reclamo.",
   "norma": {
    "titolo": "Banca d'Italia, Disposizioni sull'Arbitro Bancario Finanziario (testo consolidato 2025), Sezione VI, paragrafo 1",
    "url": "https://www.bancaditalia.it/compiti/vigilanza/normativa/archivio-norme/disposizioni/disposizioni/SMD_Disposizioni_ABF.pdf"
   },
   "mesi": 12
  },
  "abf_valore": {
   "testo": "Se chiedi una somma di denaro, l'ABF decide solo fino a 200.000 euro. Non ci sono limiti di importo se chiedi solo di accertare un diritto o un obbligo (per esempio la consegna di documenti o la cancellazione di un'ipoteca).",
   "norma": {
    "titolo": "Disposizioni sull'ABF, Sezione I, paragrafo 4",
    "url": "https://www.bancaditalia.it/compiti/vigilanza/normativa/archivio-norme/disposizioni/disposizioni/SMD_Disposizioni_ABF.pdf"
   },
   "euro": 200000
  },
  "abf_sei_anni": {
   "testo": "All'ABF non si possono portare operazioni o comportamenti anteriori al sesto anno precedente alla data del ricorso.",
   "norma": {
    "titolo": "Disposizioni sull'ABF, Sezione I, paragrafo 4",
    "url": "https://www.bancaditalia.it/compiti/vigilanza/normativa/archivio-norme/disposizioni/disposizioni/SMD_Disposizioni_ABF.pdf"
   },
   "anni": 6
  },
  "abf_giudice": {
   "testo": "Non puoi ricorrere all'ABF per una questione già portata davanti a un giudice, a un arbitro o a un organismo di conciliazione; puoi farlo se la conciliazione è fallita o se l'ha avviata la banca e tu non hai aderito.",
   "norma": {
    "titolo": "Arbitro Bancario Finanziario, Verifiche preliminari, punto 5",
    "url": "https://www.arbitrobancariofinanziario.it/presentare-ricorso/verifiche-preliminari/index.html"
   }
  },
  "abf_contributo": {
   "testo": "Il ricorso costa 20 euro di contributo alle spese. Se l'ABF ti dà ragione, anche solo in parte, la banca te li rimborsa.",
   "norma": {
    "titolo": "Disposizioni sull'ABF, Sezione V, paragrafo 2",
    "url": "https://www.bancaditalia.it/compiti/vigilanza/normativa/archivio-norme/disposizioni/disposizioni/SMD_Disposizioni_ABF.pdf"
   },
   "euro": 20
  },
  "abf_tempi": {
   "testo": "La banca ha 30 giorni (45 se aderisce a un'associazione) per le sue controdeduzioni, tu 25 giorni per una replica. L'esito arriva entro 90 giorni da quando il fascicolo è completo, prorogabili fino ad altri 90 per i casi complessi. Se vinci, la banca deve pagare entro 30 giorni; se non lo fa, il suo inadempimento viene reso pubblico.",
   "norma": {
    "titolo": "Arbitro Bancario Finanziario, Cosa accade dopo il ricorso",
    "url": "https://www.arbitrobancariofinanziario.it/presentare-ricorso/cosa-accade-dopo/index.html"
   }
  },
  "abf_portale": {
   "testo": "Il ricorso si presenta sul Portale ABF, con la ricevuta del versamento di 20 euro (causale «Ricorso ABF» e codice fiscale di chi ricorre).",
   "norma": {
    "titolo": "Arbitro Bancario Finanziario, Invio del ricorso",
    "url": "https://www.arbitrobancariofinanziario.it/presentare-ricorso/invio-ricorso/index.html"
   }
  },
  "abf_investimenti": {
   "testo": "Le controversie su investimenti (compravendita di titoli, consulenza, gestione del patrimonio) non vanno all'ABF ma all'Arbitro per le Controversie Finanziarie della CONSOB.",
   "norma": {
    "titolo": "Arbitro Bancario Finanziario, Verifiche preliminari, punto 2",
    "url": "https://www.arbitrobancariofinanziario.it/presentare-ricorso/verifiche-preliminari/index.html"
   }
  },
  "tub_128bis": {
   "testo": "Banche e intermediari devono aderire a un sistema di risoluzione stragiudiziale delle controversie con i clienti; resta sempre possibile rivolgersi al giudice. Quando riceve un esposto, la Banca d'Italia indica la possibilità di ricorrere a questi sistemi.",
   "norma": {
    "titolo": "Testo unico bancario (d.lgs. 385/1993), art. 128-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art128bis"
   }
  },
  "esposto": {
   "testo": "Per segnalare un comportamento scorretto di una banca puoi mandare un esposto alla Banca d'Italia, anche con il servizio online. L'esposto non decide la tua controversia: per ottenere un rimborso serve il ricorso all'ABF o al giudice.",
   "norma": {
    "titolo": "Banca d'Italia, FAQ sulla Centrale dei rischi: reclami ed esposti",
    "url": "https://www.bancaditalia.it/servizi-cittadino/servizi/accesso-cr/faq-cr/faq-cr.html"
   }
  },
  "conto_base_diritto": {
   "testo": "Banche, Poste e gli altri prestatori di servizi di pagamento devono offrire il conto di base. Ha diritto ad aprirlo chiunque soggiorni legalmente nell'Unione europea, a prescindere da dove risiede, compresi i senza fissa dimora e i richiedenti asilo.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-noviesdecies",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126noviesdecies"
   }
  },
  "conto_base_rifiuto": {
   "testo": "La banca può rifiutare il conto di base solo se mancano i requisiti o se hai già in Italia un conto che ti dà gli stessi servizi (salvo trasferimento o chiusura annunciata del vecchio conto), oltre ai controlli antiriciclaggio. Il rifiuto va comunicato per iscritto, senza spese, entro 10 giorni lavorativi dalla richiesta, con i motivi e le vie di reclamo, esposto e ABF.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-vicies, commi 1-3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126vicies"
   },
   "giorni_lavorativi": 10
  },
  "conto_base_caratteristiche": {
   "testo": "Il conto di base comprende, per un canone annuo unico, un numero di operazioni fissato dal Ministero dell'economia: versamenti, prelievi, bonifici, carta di debito. Non ammette fidi né scoperti. Oltre il canone si pagano solo le operazioni in più o aggiuntive, a costi ragionevoli.",
   "norma": {
    "titolo": "Testo unico bancario, artt. 126-vicies semel e 126-vicies bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126viciessemel"
   }
  },
  "conto_base_isee": {
   "testo": "Il conto di base è senza spese ed esente dall'imposta di bollo per chi ha un ISEE in corso di validità inferiore a 11.600 euro. Nella richiesta dichiari per iscritto di non avere un altro conto di base e autocertifichi l'ISEE. Il conto si può cointestare solo con i componenti del nucleo dell'ISEE.",
   "norma": {
    "titolo": "D.M. economia e finanze 3 maggio 2018, n. 70, art. 4, commi 1-3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:ministero.economia.e.finanze:decreto:2018-05-03;70~art4"
   },
   "euro": 11600
  },
  "conto_base_isee_maggio": {
   "testo": "Ogni anno, entro il 31 maggio, comunichi alla banca l'ISEE in corso di validità. Se non lo fai, o se l'ISEE supera la soglia, la banca te lo dice e può addebitare canone e bollo dal 1° gennaio; tu puoi recedere entro due mesi senza spese.",
   "norma": {
    "titolo": "D.M. 70/2018, art. 4, commi 4 e 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:ministero.economia.e.finanze:decreto:2018-05-03;70~art4"
   }
  },
  "conto_base_pensionati": {
   "testo": "Chi ha diritto a pensioni per un importo lordo annuo fino a 18.000 euro può chiedere un conto di base gratuito, con i servizi e il numero di operazioni dell'allegato B del decreto. Dichiari di non avere un altro conto di base e l'importo della pensione, e lo ricomunichi ogni anno entro il 31 maggio.",
   "norma": {
    "titolo": "D.M. 70/2018, art. 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:ministero.economia.e.finanze:decreto:2018-05-03;70~art5"
   },
   "euro": 18000
  },
  "conto_base_bollo_pensionati": {
   "testo": "Per il conto gratuito dei pensionati il decreto non prevede l'esenzione dal bollo: la Banca d'Italia indica che l'imposta di bollo (34,20 euro l'anno) resta da pagare.",
   "norma": {
    "titolo": "Banca d'Italia, Economia per tutti: Il conto di base",
    "url": "https://economiapertutti.bancaditalia.it/aree-tematiche/conto-corrente/il-conto-di-base/index.html"
   },
   "euro": 34.2
  },
  "conto_base_recesso_banca": {
   "testo": "La banca può chiudere il conto di base solo in casi precisi (uso illecito, conto vuoto e fermo da oltre 24 mesi, informazioni false, non soggiorni più legalmente nell'Unione, hai aperto un altro conto in Italia), con un preavviso scritto di almeno due mesi salvo i casi di illecito o informazioni false. Tu puoi chiuderlo quando vuoi, senza spese.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-vicies ter",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126viciester"
   }
  },
  "bollo_2027": {
   "testo": "Dal 1° gennaio 2027 il d.P.R. 642/1972 sull'imposta di bollo, a cui rimanda l'esenzione del conto di base con ISEE basso, è abrogato e sostituito dal testo unico dei tributi indiretti (d.lgs. 123/2025): l'esenzione va ricontrollata nel nuovo testo.",
   "norma": {
    "titolo": "D.P.R. 642/1972 su Normattiva: articoli abrogati dal d.lgs. 1 agosto 2025, n. 123, con effetto dal 1/1/2027",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1972-10-26;642~art1"
   }
  },
  "trasferimento_12": {
   "testo": "Il trasferimento del conto (servizi di pagamento e saldo) lo avvia la nuova banca su tua autorizzazione e deve concludersi entro 12 giorni lavorativi da quando la nuova banca riceve l'autorizzazione completa. Ordini permanenti e addebiti passano dalla data che indichi tu, almeno 6 giorni lavorativi dopo che la nuova banca riceve i documenti dalla vecchia.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-quinquiesdecies, commi 2-5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126quinquiesdecies"
   },
   "giorni_lavorativi": 12
  },
  "trasferimento_reindirizzo": {
   "testo": "La vecchia banca reindirizza gratis per 12 mesi i bonifici che arrivano sul vecchio conto, non blocca carte e strumenti prima della data che hai indicato e non può condizionare il trasferimento alla restituzione di carte o assegni. Se hai debiti in sospeso che impediscono la chiusura, deve dirtelo subito, ma il trasferimento va fatto comunque nei tempi.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-quinquiesdecies, commi 7-9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126quinquiesdecies"
   },
   "mesi": 12
  },
  "trasferimento_gratis": {
   "testo": "Né la vecchia né la nuova banca possono farti pagare il servizio di trasferimento, né le informazioni sugli ordini e sugli addebiti degli ultimi 13 mesi. Se chiedi anche la chiusura del vecchio conto, si applica il recesso senza spese.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-sexiesdecies",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126sexiesdecies"
   }
  },
  "trasferimento_penale": {
   "testo": "Se la banca non rispetta obblighi e termini del trasferimento, deve pagarti subito, senza che tu debba metterla in mora, 40 euro di penale, più per ogni giorno di ritardo una somma calcolata sul saldo del conto al momento della richiesta al tasso annuo più alto tra le soglie dell'usura del periodo. Resta il diritto al risarcimento del danno ulteriore.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-septiesdecies, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126septiesdecies"
   },
   "euro": 40
  },
  "chiusura_conto": {
   "testo": "Puoi sempre recedere dal contratto dei servizi di pagamento senza penalità e senza spese di chiusura; le spese periodiche si pagano solo per il periodo prima del recesso.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-septies",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126septies"
   }
  },
  "surroga": {
   "testo": "Puoi portare il mutuo o il finanziamento in un'altra banca (surroga) anche se il contratto dice il contrario: si trasferisce alle condizioni concordate con la nuova banca, senza penali, senza spese di istruttoria, perizia o notaio a tuo carico. Ogni patto che la impedisce o la rende costosa è nullo. Vale per persone fisiche e microimprese.",
   "norma": {
    "titolo": "Testo unico bancario, art. 120-quater, commi 1-6 e 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art120quater"
   }
  },
  "surroga_termine": {
   "testo": "La surroga deve concludersi entro 30 giorni lavorativi da quando chiedi alla nuova banca di farsi dare dalla vecchia il debito residuo. Se il ritardo dipende dalla vecchia banca, questa ti deve l'1% del valore del finanziamento per ogni mese o frazione di mese di ritardo.",
   "norma": {
    "titolo": "Testo unico bancario, art. 120-quater, comma 7",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art120quater"
   },
   "giorni_lavorativi": 30,
   "percento_mese": 1
  },
  "estinzione": {
   "testo": "È nullo ogni patto che ti obbliga a pagare una penale o un compenso per estinguere in anticipo, in tutto o in parte, un mutuo per comprare o ristrutturare una casa o i locali della tua attività, se sei una persona fisica. Il contratto resta valido: cade solo la penale.",
   "norma": {
    "titolo": "Testo unico bancario, art. 120-ter (già art. 7 del d.l. 7/2007)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art120ter"
   }
  },
  "recesso_indeterminato": {
   "testo": "Da un contratto a tempo indeterminato (conto corrente, carta, deposito) puoi recedere in ogni momento senza penalità e senza spese.",
   "norma": {
    "titolo": "Testo unico bancario, art. 120-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art120bis"
   }
  },
  "fondo_mutui": {
   "testo": "Il Fondo di solidarietà per i mutui prima casa (gestito da Consap) permette di sospendere le rate fino a 18 mesi in tutto, se: il mutuo è per l'acquisto della prima casa (abitazione principale), di importo fino a 250.000 euro, in ammortamento da almeno un anno; il tuo ISEE non supera 30.000 euro; non hai ritardi nei pagamenti oltre 90 giorni consecutivi. Il Fondo paga il 50% degli interessi maturati durante la sospensione.",
   "norma": {
    "titolo": "Legge 244/2007, art. 2, commi 475-480; Consap, Fondo di sospensione mutui prima casa (pagina aggiornata al 25/3/2026)",
    "url": "https://www.consap.it/fondo-di-sospensione-mutui-per-l-acquisto-della-prima-casa/"
   },
   "euro_mutuo": 250000,
   "euro_isee": 30000,
   "mesi_max": 18,
   "giorni_ritardo": 90
  },
  "fondo_eventi": {
   "testo": "Gli eventi che danno diritto alla sospensione: fine del lavoro dipendente (a tempo indeterminato o determinato) o di un rapporto parasubordinato, di agenzia o rappresentanza; morte, handicap grave o invalidità civile almeno all'80%; sospensione dal lavoro o riduzione dell'orario di almeno il 20% per almeno 30 giorni lavorativi consecutivi. In questi ultimi due casi la sospensione dura al massimo 6 mesi (fino a 150 giorni di evento), 12 mesi (da 151 a 302 giorni) o 18 mesi (oltre).",
   "norma": {
    "titolo": "Consap, Fondo di sospensione mutui prima casa: ipotesi di intervento (D.M. 132/2010 e successive modifiche)",
    "url": "https://www.consap.it/fondo-di-sospensione-mutui-per-l-acquisto-della-prima-casa/"
   }
  },
  "fondo_domanda": {
   "testo": "La domanda si presenta alla banca che gestisce il mutuo, con il modulo Consap e i documenti dell'evento; la banca la inoltra a Consap, che risponde alla banca entro 15 giorni.",
   "norma": {
    "titolo": "Consap, Fondo di sospensione mutui prima casa: come presentare la domanda",
    "url": "https://www.consap.it/fondo-di-sospensione-mutui-per-l-acquisto-della-prima-casa/procedura-e-modulistica/"
   }
  },
  "legge_244": {
   "testo": "La legge istitutiva del Fondo di solidarietà per i mutui per l'acquisto della prima casa.",
   "norma": {
    "titolo": "Legge 24 dicembre 2007, n. 244, art. 2, commi 475-480",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2007-12-24;244~art2"
   }
  },
  "modifica_118_quando": {
   "testo": "La banca può cambiare da sola le condizioni solo se il contratto lo prevede con una clausola che hai approvato espressamente e se c'è un giustificato motivo. Nei contratti a tempo indeterminato (conto, carta) può cambiare tassi, prezzi e altre condizioni; nei contratti a durata fissa (mutuo, prestito) non può toccare i tassi d'interesse.",
   "norma": {
    "titolo": "Testo unico bancario, art. 118, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art118"
   }
  },
  "modifica_118_preavviso": {
   "testo": "Ogni modifica va comunicata per iscritto (o su supporto durevole accettato) con la formula evidenziata «Proposta di modifica unilaterale del contratto» e almeno due mesi di preavviso. Se non vuoi, puoi recedere senza spese entro la data in cui la modifica si applica, e il conto si chiude alle condizioni di prima.",
   "norma": {
    "titolo": "Testo unico bancario, art. 118, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art118"
   },
   "mesi": 2
  },
  "modifica_118_inefficace": {
   "testo": "Le modifiche fatte senza rispettare queste regole, se ti sono sfavorevoli, sono inefficaci: non si applicano.",
   "norma": {
    "titolo": "Testo unico bancario, art. 118, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art118"
   }
  },
  "modifica_pagamenti": {
   "testo": "Per i servizi di pagamento (conto, carte) la proposta arriva almeno due mesi prima della data di applicazione e deve dirti che puoi recedere senza spese prima di quella data. Con un consumatore serve un giustificato motivo. Le variazioni dei tassi di interesse o di cambio possono essere immediate solo se legate a un indice previsto nel contratto.",
   "norma": {
    "titolo": "Testo unico bancario, art. 126-sexies",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art126sexies"
   }
  },
  "modifica_bdi": {
   "testo": "Le comunicazioni di modifica sono sempre gratuite. Non rientrano nell'art. 118 le variazioni automatiche di un parametro scelto nel contratto (per esempio l'Euribor di un mutuo variabile), e la modifica non può introdurre clausole nuove.",
   "norma": {
    "titolo": "Banca d'Italia, Disposizioni di trasparenza, Sezione IV, paragrafo 2",
    "url": "https://www.bancaditalia.it/compiti/vigilanza/normativa/archivio-norme/disposizioni/trasparenza_operazioni/2025.02.13/SMDD-Disposizioni-di-trasparenza.pdf"
   }
  },
  "cr_soglie": {
   "testo": "Nella Centrale dei rischi della Banca d'Italia finiscono i crediti da 30.000 euro in su e le sofferenze da 250 euro in su. Essere segnalati non vuol dire essere cattivi pagatori.",
   "norma": {
    "titolo": "Banca d'Italia, FAQ sulla Centrale dei rischi",
    "url": "https://www.bancaditalia.it/servizi-cittadino/servizi/accesso-cr/faq-cr/faq-cr.html"
   },
   "euro": 30000,
   "euro_sofferenze": 250
  },
  "cr_sofferenza": {
   "testo": "Un ritardo nei pagamenti non basta per la segnalazione «a sofferenza»: la banca deve valutare la tua situazione finanziaria complessiva. La prima volta che ti segnala a sofferenza deve informare per iscritto te e gli eventuali garanti; se sei un consumatore, deve avvisarti prima, anche per l'inadempimento persistente (oltre 90 giorni).",
   "norma": {
    "titolo": "Banca d'Italia, FAQ sulla Centrale dei rischi",
    "url": "https://www.bancaditalia.it/servizi-cittadino/servizi/accesso-cr/faq-cr/faq-cr.html"
   }
  },
  "cr_accesso": {
   "testo": "Puoi chiedere gratis alla Banca d'Italia i tuoi dati della Centrale dei rischi, dal Portale dei servizi online (con SPID, CIE o CNS, oppure con la copia di un documento). Gli errori li corregge la banca che li ha segnalati: chiedi a lei la rettifica. I dati non si cancellano, ma le banche vedono solo gli ultimi 36 mesi.",
   "norma": {
    "titolo": "Banca d'Italia, Accesso ai dati della Centrale dei rischi",
    "url": "https://www.bancaditalia.it/servizi-cittadino/servizi/accesso-cr/index.html"
   },
   "mesi": 36
  },
  "tub_125_preavviso": {
   "testo": "Chi ti ha fatto credito come consumatore deve avvisarti prima, la prima volta che segnala a una banca dati informazioni negative su di te. Deve anche assicurare che i dati siano esatti e aggiornati e correggerli subito se sbagliati. Se ti rifiuta un credito per quello che risulta in una banca dati, deve dirtelo subito e gratis, indicando quale banca dati e quali informazioni.",
   "norma": {
    "titolo": "Testo unico bancario, art. 125, commi 2, 3 e 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art125"
   }
  },
  "tub_125_trenta": {
   "testo": "Per i nuovi contratti di credito ai consumatori, il finanziatore deve anche informarti entro 30 giorni dalla registrazione di informazioni negative e dirti quali sono i tuoi diritti sui dati.",
   "norma": {
    "titolo": "Testo unico bancario, art. 125, comma 3, secondo periodo (d.lgs. 212/2025)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1993-09-01;385~art125"
   },
   "giorni": 30
  },
  "sic_preavviso": {
   "testo": "Nei sistemi di informazioni creditizie privati (come quelli gestiti da CRIF o Experian) il finanziatore deve mandarti un preavviso prima di registrare un ritardo; i dati del primo ritardo diventano visibili ad altri finanziatori solo dopo almeno 15 giorni dalla spedizione del preavviso.",
   "norma": {
    "titolo": "Codice di condotta per i sistemi di informazioni creditizie (Garante privacy, provv. 12/9/2019 n. 163), art. 5, comma 6",
    "url": "https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9141941"
   },
   "giorni": 15
  },
  "sic_conservazione": {
   "testo": "Quanto restano i dati negativi nei sistemi privati: fino a 12 mesi dalla regolarizzazione per ritardi fino a due rate o due mesi; fino a 24 mesi dalla regolarizzazione per ritardi più lunghi; fino a 36 mesi dalla scadenza del contratto per debiti mai saldati (al massimo 60 mesi). Le richieste di credito restano al massimo 180 giorni, 90 se rifiutate o ritirate.",
   "norma": {
    "titolo": "Codice di condotta per i sistemi di informazioni creditizie (2019), Allegato 2",
    "url": "https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9141941"
   },
   "mesi_breve": 12,
   "mesi_lungo": 24,
   "mesi_non_pagato": 36
  },
  "sic_diritti": {
   "testo": "Puoi chiedere l'accesso, la rettifica o la cancellazione dei tuoi dati sia al finanziatore che li ha comunicati sia al gestore del sistema: devono rispondere entro un mese, prorogabile di due mesi se la richiesta è complessa (e te lo dicono entro il primo mese). Se contesti un inadempimento del venditore del bene finanziato, puoi chiedere di annotare la contestazione accanto ai dati.",
   "norma": {
    "titolo": "Codice di condotta per i sistemi di informazioni creditizie (2019), art. 9",
    "url": "https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9141941"
   },
   "mesi": 1
  },
  "gdpr_accesso": {
   "testo": "Hai diritto di sapere quali dati personali ti riguardano, da dove vengono, a chi sono comunicati e per quanto tempo restano, e di ottenerne copia; e di far correggere quelli inesatti senza ingiustificato ritardo.",
   "norma": {
    "titolo": "Regolamento (UE) 2016/679 (GDPR), artt. 12, 15 e 16",
    "url": "https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX:32016R0679"
   }
  },
  "rimando_rimborsi": {
   "testo": "Per gli addebiti che non hai autorizzato (carta clonata, prelievi, bonifici fatti da altri) c'è Mi rimborsano?: termine di 13 mesi, rimborso entro la giornata operativa successiva, franchigia di 50 euro, lettera alla banca pronta.",
   "norma": {
    "titolo": "Mi rimborsano? (strumento del Polpo civico)",
    "url": "../mi-rimborsano/"
   }
  },
  "rimando_truffe": {
   "testo": "Se pensi di essere vittima di una truffa (SMS o telefonata della «banca», conto di sicurezza, codici dati a sconosciuti), apri È una truffa?: cosa fare subito, chi chiamare, scadenze per contestare e per la querela.",
   "norma": {
    "titolo": "È una truffa? (strumento del Polpo civico)",
    "url": "../truffe/"
   }
  }
 },
 "tassi_soglia": [
  {
   "dal": "2026-10-01",
   "al": "2026-12-31",
   "massimo": 24.5,
   "categoria": "Credito revolving",
   "norma": {
    "titolo": "Banca d'Italia, comunicato del 30/9/2026: tassi soglia validi per il quarto trimestre 2026",
    "url": "https://www.bancaditalia.it/media/comunicati/documenti/2026-02/cs-rilevazione-trim-antiusura-30.09.2026.pdf"
   }
  }
 ]
};
