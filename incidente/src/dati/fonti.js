// Fonti verificate per «Incidente stradale e assicurazione». File generato da
// scripts/incidente-dati.py da incidente/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-13",
 "regole": {
  "fermarsi": {
   "testo": "Se l'incidente è collegato al tuo comportamento devi fermarti e aiutare chi è ferito. Metti in sicurezza la strada senza cancellare le tracce utili e scambia con gli altri conducenti nomi e informazioni per il risarcimento.",
   "norma": {
    "titolo": "Codice della strada (d.lgs. 285/1992), art. 189, commi 1, 2 e 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art189"
   }
  },
  "cai": {
   "testo": "Se il modulo di constatazione amichevole (CAI, il vecchio CID) è firmato da entrambi i conducenti, si presume che l'incidente sia andato come scritto nel modulo, salvo prova contraria dell'assicurazione.",
   "norma": {
    "titolo": "Codice delle assicurazioni private (d.lgs. 209/2005), art. 143, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art143"
   }
  },
  "denuncia": {
   "testo": "Dopo un incidente tra veicoli i conducenti, o i proprietari, devono denunciarlo alla propria assicurazione con il modulo che fornisce l'assicurazione stessa.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 143, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art143"
   }
  },
  "avviso_3_giorni": {
   "testo": "L'avviso del sinistro va dato all'assicurazione, o all'agente, entro tre giorni da quando è successo o da quando lo hai saputo.",
   "norma": {
    "titolo": "Codice civile, art. 1913, primo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art1913"
   },
   "giorni": 3
  },
  "avviso_omesso": {
   "testo": "Se l'avviso manca per dimenticanza, l'assicurazione può ridurre quello che ti deve in proporzione al danno che ha subito per il ritardo; se manca apposta, perdi il diritto. Verso chi ha subito il danno, invece, l'assicurazione del responsabile non può far valere il mancato avviso.",
   "norma": {
    "titolo": "Codice civile, art. 1915, e Codice delle assicurazioni private, art. 148, comma 9",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art1915"
   }
  },
  "testimoni": {
   "testo": "Se ci sono solo danni a cose, i testimoni vanno indicati nella denuncia o nella prima richiesta all'assicurazione. Se non lo fai, l'assicurazione te li chiede con raccomandata entro 60 giorni dalla denuncia e tu hai 60 giorni per rispondere. Testimoni indicati più tardi non sono ammessi, salvo quelli nel verbale della polizia.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 135, commi 3-bis e 3-ter",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art135"
   },
   "giorni": 60
  },
  "offerta_cose": {
   "testo": "Per i soli danni a cose la richiesta deve dire dove, in quali giorni e a che ore il veicolo si può vedere per la perizia, per almeno cinque giorni non festivi. Entro 60 giorni dalla richiesta l'assicurazione deve fare un'offerta motivata o spiegare perché non la fa. I giorni scendono a 30 se il modulo di constatazione amichevole è firmato da entrambi i conducenti.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 148, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art148"
   },
   "giorni": 60,
   "giorni_cai": 30,
   "giorni_ispezione": 5
  },
  "riparazione": {
   "testo": "Puoi far riparare il veicolo solo dopo che sono finiti i giorni per l'offerta, o dopo la perizia se arriva prima. Se lo ripari prima della perizia, l'assicurazione valuterà il danno solo sulla fattura. Hai comunque diritto al risarcimento anche se decidi di non ripararlo, e puoi scegliere un carrozziere di tua fiducia.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 148, commi 1 e 11-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art148"
   }
  },
  "offerta_lesioni": {
   "testo": "Con ferite o un decesso l'assicurazione ha 90 giorni per fare un'offerta motivata o spiegare perché non la fa. I giorni partono quando riceve la richiesta completa: codice fiscale, come è andato l'incidente, età, lavoro e reddito, entità delle lesioni, certificato medico di guarigione (con o senza postumi) e la dichiarazione sulle prestazioni di INPS o INAIL.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 148, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art148"
   },
   "giorni": 90
  },
  "antifrode": {
   "testo": "Se dalle banche dati o dalla perizia emergono segnali di frode, entro gli stessi termini l'assicurazione può dirti che non fa l'offerta perché deve fare altri controlli, e deve avvisare anche l'IVASS. Poi ha altri 30 giorni per comunicarti la decisione finale.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 148, comma 2-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art148"
   },
   "giorni": 30
  },
  "accertamenti": {
   "testo": "Mentre corrono i termini non puoi rifiutare la perizia sul veicolo o la visita medica strettamente necessarie: se le rifiuti, i termini per l'offerta si fermano.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 148, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art148"
   }
  },
  "integrazioni": {
   "testo": "Se la richiesta è incompleta, l'assicurazione deve chiederti le integrazioni entro 30 giorni. In quel caso i termini per l'offerta ripartono da quando riceve i documenti mancanti.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 148, comma 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art148"
   },
   "giorni": 30
  },
  "pagamento": {
   "testo": "Se accetti l'offerta, l'assicurazione paga entro 15 giorni da quando riceve il tuo sì. Se non la accetti, ti paga comunque la somma offerta entro 15 giorni come acconto. Se non rispondi per 30 giorni, ti paga la somma offerta.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 148, commi 6, 7 e 8",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art148"
   },
   "giorni": 15,
   "giorni_silenzio": 30
  },
  "azione_145": {
   "testo": "La causa contro l'assicurazione si può iniziare solo dopo 60 giorni dalla richiesta di risarcimento (90 se ci sono danni alla persona), mandata con raccomandata con ricevuta di ritorno e con i contenuti previsti dalla legge.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 145",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art145"
   },
   "giorni": 60,
   "giorni_persona": 90
  },
  "diretto": {
   "testo": "Se l'incidente è tra due veicoli a motore identificati e assicurati, la richiesta per i danni al tuo veicolo e alle cose che trasportavi va alla tua assicurazione, che paga per conto di quella dell'altro. Vale anche per le ferite del conducente non responsabile, se lievi (postumi fino al 9%). Non vale con veicoli immatricolati all'estero né per i passeggeri.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 149, commi 1-3, e art. 139 (lesioni lievi)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art149"
   }
  },
  "diretto_causa": {
   "testo": "Con il risarcimento diretto, se l'offerta non arriva nei termini o non vi accordate, la causa si fa solo contro la tua assicurazione. La richiesta va mandata con raccomandata con ricevuta di ritorno anche, per conoscenza, all'assicurazione dell'altro veicolo.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 149, comma 6, e art. 145, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art149"
   }
  },
  "ordinaria": {
   "testo": "Fuori dal risarcimento diretto chi ha subito il danno chiede il risarcimento direttamente all'assicurazione del veicolo responsabile, entro il massimale della polizza.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 144, comma 1, e art. 148",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art144"
   }
  },
  "trasportato": {
   "testo": "Il passeggero è risarcito dall'assicurazione del veicolo su cui viaggiava, anche senza stabilire di chi è la colpa, salvo il caso fortuito. Per il danno che supera il massimale minimo può rivolgersi anche all'assicurazione del responsabile.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 141",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art141"
   }
  },
  "responsabilita": {
   "testo": "Il conducente risponde del danno causato a persone o cose se non prova di aver fatto tutto il possibile per evitarlo. In uno scontro tra veicoli, finché non si prova il contrario, si presume che i due conducenti abbiano la stessa colpa.",
   "norma": {
    "titolo": "Codice civile, art. 2054, primo e secondo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2054"
   }
  },
  "custodia": {
   "testo": "Per un danno causato da una buca, da un ostacolo o da una cosa sulla strada risponde chi ha in custodia la strada o la cosa, salvo il caso fortuito. Non è un sinistro di RC auto.",
   "norma": {
    "titolo": "Codice civile, art. 2051",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2051"
   }
  },
  "uci": {
   "testo": "Se l'incidente in Italia è causato da un veicolo con targa straniera, la richiesta va all'Ufficio centrale italiano (UCI), che gestisce il risarcimento per conto dell'assicurazione estera. L'UCI ha tre mesi per fare un'offerta motivata o spiegare perché non la fa.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 125, commi 4, 5 e 5-bis, e art. 126",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art125"
   },
   "mesi": 3
  },
  "uci_recapiti": {
   "testo": "La richiesta all'UCI si manda con raccomandata con ricevuta di ritorno a UCI, Corso Sempione 39, 20145 Milano, oppure con PEC a uci@pec.ucimi.it, allegando la constatazione amichevole, i dati del veicolo estero e della carta verde e il comando di polizia intervenuto.",
   "norma": {
    "titolo": "UCI, Incidenti in Italia con veicoli esteri (letta il 13/12/2026)",
    "url": "https://ucimi.it/sinistri/incidenti-in-italia-con-veicoli-esteri/"
   }
  },
  "estero": {
   "testo": "Per un incidente in un altro Stato dell'Unione causato da un veicolo assicurato e immatricolato in uno Stato membro, puoi chiedere il risarcimento in Italia al mandatario che l'assicurazione estera ha nominato qui. Il mandatario o l'assicurazione hanno tre mesi per fare un'offerta motivata o spiegare perché non la fanno.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, artt. 151 e 152",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art152"
   },
   "mesi": 3
  },
  "centro_informazione": {
   "testo": "Per sapere qual è l'assicurazione del veicolo estero e il suo mandatario in Italia ci si rivolge al Centro di informazione italiano, presso la Consap.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 154",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art154"
   }
  },
  "organismo_indennizzo": {
   "testo": "Se entro tre mesi l'assicurazione estera o il suo mandatario non ti danno una risposta motivata, o se non hanno nominato un mandatario in Italia, puoi chiedere il risarcimento all'Organismo di indennizzo italiano (Consap). Se il veicolo non è identificato o entro due mesi non si trova la sua assicurazione, puoi rivolgerti allo stesso Organismo.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, artt. 297 e 298",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art298"
   },
   "mesi": 3
  },
  "fondo": {
   "testo": "Il Fondo di garanzia per le vittime della strada, presso la Consap, risarcisce i danni causati da un veicolo non identificato, non assicurato, assicurato con una compagnia in liquidazione o usato contro la volontà del proprietario. Con un veicolo non identificato risarcisce solo i danni alla persona; i danni alle cose solo se le ferite sono gravi e per la parte oltre 500 euro.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 283, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art283"
   },
   "euro": 500
  },
  "fondo_rubato": {
   "testo": "Se il veicolo era usato contro la volontà del proprietario, per esempio rubato, il Fondo risarcisce solo i terzi non trasportati e chi era a bordo contro la sua volontà o senza sapere della circolazione illegale.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 283, comma 2, ultimo periodo",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art283"
   }
  },
  "fondo_azione": {
   "testo": "La richiesta si manda con raccomandata all'impresa designata per la Regione dell'incidente, con copia alla Consap. La causa si può iniziare solo dopo 60 giorni dalla richiesta; se l'assicurazione del responsabile è in liquidazione, dopo sei mesi.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 287, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art287"
   },
   "giorni": 60,
   "mesi_liquidazione": 6
  },
  "fondo_recapiti": {
   "testo": "Il modulo di richiesta si prepara sul sito della Consap scegliendo il caso, la data e la Regione dell'incidente, e si manda alla PEC dell'impresa designata e a richiestedirisarcimento@pec.consap.it.",
   "norma": {
    "titolo": "Consap, Fondo di garanzia per le vittime della strada (letta il 13/12/2026)",
    "url": "https://www.consap.it/fondo-di-garanzia-per-le-vittime-della-strada/"
   }
  },
  "prescrizione": {
   "testo": "Il diritto al risarcimento dei danni causati dalla circolazione dei veicoli si prescrive in due anni dal giorno dell'incidente.",
   "norma": {
    "titolo": "Codice civile, art. 2947, secondo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2947"
   },
   "anni": 2
  },
  "prescrizione_reato": {
   "testo": "Se il fatto è anche un reato, per esempio lesioni gravi, e il reato ha una prescrizione più lunga, vale quella anche per il risarcimento. Qui contiamo comunque i due anni, per prudenza.",
   "norma": {
    "titolo": "Codice civile, art. 2947, terzo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2947"
   }
  },
  "interruzione": {
   "testo": "La prescrizione si interrompe con ogni richiesta scritta di pagamento che arriva a chi deve pagare (la messa in mora): da quel giorno ripartono altri due anni.",
   "norma": {
    "titolo": "Codice civile, art. 2943, quarto comma, e art. 2945, primo comma",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2943"
   }
  },
  "mora": {
   "testo": "Chi deve pagare è messo in mora con una richiesta fatta per iscritto. Quando il debito nasce da un fatto illecito, come un incidente, la mora c'è anche senza richiesta: la lettera serve soprattutto a fermare la prescrizione e a fissare per iscritto cosa chiedi.",
   "norma": {
    "titolo": "Codice civile, art. 1219",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art1219"
   }
  },
  "accesso_atti": {
   "testo": "Quando la pratica è chiusa puoi chiedere per iscritto di vedere e copiare gli atti della perizia e della liquidazione. Se entro 60 giorni non te li fanno vedere, puoi fare reclamo all'IVASS.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 146",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art146"
   },
   "giorni": 60
  },
  "scatola_nera": {
   "testo": "Se uno dei veicoli ha la scatola nera prevista dalla legge, i suoi dati fanno piena prova dei fatti a cui si riferiscono, salvo che si dimostri che non funzionava o era manomessa.",
   "norma": {
    "titolo": "Codice delle assicurazioni private, art. 145-bis, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2005-09-07;209~art145bis"
   }
  },
  "reclamo_impresa": {
   "testo": "Prima di rivolgerti all'IVASS o all'Arbitro Assicurativo devi mandare un reclamo scritto all'ufficio reclami dell'assicurazione, che deve risponderti entro 45 giorni.",
   "norma": {
    "titolo": "IVASS, Reclami (pagina aggiornata il 23/11/2026) e Regolamento ISVAP 24/2008",
    "url": "https://www.ivass.it/consumatori/reclami/index.html"
   },
   "giorni": 45
  },
  "reclamo_ivass": {
   "testo": "Se l'assicurazione non risponde in 45 giorni o la risposta non ti soddisfa, puoi fare reclamo all'IVASS, l'autorità che vigila sulle assicurazioni. L'IVASS chiede spiegazioni all'assicurazione e può sanzionarla, ma non decide chi ha torto né quanto ti spetta. Comunica l'esito entro 90 giorni da quando ha gli elementi necessari.",
   "norma": {
    "titolo": "IVASS, Guida alla presentazione dei reclami",
    "url": "https://www.ivass.it/consumatori/reclami/guida_reclami.pdf"
   },
   "giorni": 90
  },
  "ivass_recapiti": {
   "testo": "Il reclamo all'IVASS si manda con PEC a tutela.consumatore@pec.ivass.it (solo da una casella PEC), con email a email@ivass.it, per posta a IVASS, Servizio Tutela del Consumatore, Via del Quirinale 21, 00187 Roma, o per fax al 06 42133206. Allega il reclamo già mandato all'assicurazione e la risposta, se c'è. Non allegare documenti medici, foto o altri dati sulla salute.",
   "norma": {
    "titolo": "IVASS, Guida alla presentazione dei reclami, «Come?»",
    "url": "https://www.ivass.it/consumatori/reclami/guida_reclami.pdf"
   }
  },
  "aas": {
   "testo": "L'Arbitro Assicurativo (AAS) funziona dal 15 gennaio 2026. Il ricorso si presenta solo online sul portale dell'AAS, senza avvocato, e costa 20 euro, restituiti se ti dà ragione. La decisione non è vincolante, ma se l'assicurazione non la rispetta l'inadempimento viene pubblicato.",
   "norma": {
    "titolo": "Arbitro Assicurativo, Cos'è l'AAS e notizia «Al via l'Arbitro Assicurativo» (15/1/2026); CAP art. 187.1 e d.m. 6 novembre 2024, n. 215",
    "url": "https://www.arbitroassicurativo.org/aas/index.html"
   },
   "euro": 20,
   "dal": "2026-01-15"
  },
  "aas_presupposti": {
   "testo": "Puoi ricorrere all'AAS solo dopo un reclamo scritto all'assicurazione: se non risponde in 45 giorni o la risposta non ti soddisfa, hai 12 mesi dal primo reclamo. Nel primo anno di attività, fino al 15 gennaio 2027, valgono i reclami presentati dal 15 gennaio 2025. I fatti devono essere successi, o conosciuti, nei tre anni prima del reclamo.",
   "norma": {
    "titolo": "Arbitro Assicurativo, Presupposti, punti 5 e premessa",
    "url": "https://www.arbitroassicurativo.org/presentare-ricorso/presupposti/index.html"
   },
   "mesi": 12,
   "anni": 3,
   "transitorio_dal": "2025-01-15",
   "transitorio_fino": "2027-01-15"
  },
  "aas_valore": {
   "testo": "Chi ha subito il danno in un incidente e chiede soldi all'assicurazione del responsabile può ricorrere all'AAS solo per somme fino a 2.500 euro: si conta la differenza che contesti, non tutto il danno. Su questi ricorsi l'AAS decide secondo equità.",
   "norma": {
    "titolo": "Arbitro Assicurativo, Presupposti, punto 4, e FAQ 3.7 e 4.3",
    "url": "https://www.arbitroassicurativo.org/presentare-ricorso/presupposti/index.html"
   },
   "euro": 2500
  },
  "aas_esclusi": {
   "testo": "L'AAS non decide sui sinistri gestiti dal Fondo di garanzia per le vittime della strada né sulle questioni di competenza della Consap, come gli incidenti all'estero gestiti dall'Organismo di indennizzo. Non puoi ricorrere se hai già iniziato una causa, una mediazione o una negoziazione assistita.",
   "norma": {
    "titolo": "Arbitro Assicurativo, Presupposti, punti 3 e 6",
    "url": "https://www.arbitroassicurativo.org/presentare-ricorso/presupposti/index.html"
   }
  },
  "negoziazione": {
   "testo": "Prima di fare causa per il risarcimento dei danni da circolazione dei veicoli, qualunque sia l'importo, devi invitare l'altra parte, tramite il tuo avvocato, a una negoziazione assistita. Il ricorso all'Arbitro Assicurativo vale al posto della negoziazione.",
   "norma": {
    "titolo": "D.l. 132/2014, art. 3, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2014-09-12;132~art3"
   }
  },
  "negoziazione_soglia": {
   "testo": "Fuori dai danni da circolazione, la negoziazione assistita è obbligatoria anche per chiedere in giudizio il pagamento di somme fino a 50.000 euro, salvo le materie con mediazione obbligatoria e i contratti tra professionisti e consumatori.",
   "norma": {
    "titolo": "D.l. 132/2014, art. 3, comma 1, secondo periodo",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2014-09-12;132~art3"
   },
   "euro": 50000
  },
  "negoziazione_piccole": {
   "testo": "La negoziazione non è obbligatoria quando puoi stare in giudizio da solo: davanti al giudice di pace, per cause fino a 1.100 euro.",
   "norma": {
    "titolo": "D.l. 132/2014, art. 3, comma 7, e codice di procedura civile, art. 82 (importo modificato dal d.l. 212/2011)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1940-10-28;1443:1~art82"
   },
   "euro": 1100
  },
  "negoziazione_tempi": {
   "testo": "Se l'altra parte non risponde all'invito entro 30 giorni o lo rifiuta, la condizione per fare causa è soddisfatta. Se accetta, la negoziazione dura da uno a tre mesi, prorogabili di 30 giorni. Dall'invito la prescrizione è interrotta come con una causa.",
   "norma": {
    "titolo": "D.l. 132/2014, art. 2, comma 2, art. 3, comma 2, e art. 8",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2014-09-12;132~art8"
   },
   "giorni": 30
  },
  "mediazione": {
   "testo": "La mediazione obbligatoria non riguarda il risarcimento dei danni da circolazione dei veicoli. Riguarda invece le liti sui contratti assicurativi, per esempio con la tua compagnia per una kasko o una polizza infortuni: lì serve la mediazione, oppure il ricorso all'Arbitro Assicurativo.",
   "norma": {
    "titolo": "D.lgs. 28/2010, art. 5, commi 1 e 3 (testo dopo la riforma del 2022, in vigore dal 25/1/2025)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2010-03-04;28~art5"
   }
  }
 }
};
