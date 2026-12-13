// Fonti di «Carta d'identità, passaporto e patente», generate da scripts/documenti-dati.py
// a partire da documenti/dati/fonti.json. Verificate il 2026-12-13. Non modificare a mano.
export default {
 "verificato": "2026-12-13",
 "avvertenze": [
  "La legge di bilancio 2027 è in approvazione: gli importi dei diritti di motorizzazione e dei bolli possono cambiare dal 1° gennaio 2027. Ricontrolla le tariffe sul sito del Ministero delle infrastrutture e dei trasporti prima di pagare.",
  "Le regole transitorie per la carta d'identità di carta (uso in Italia fino al 31 gennaio 2027, documento provvisorio fino al 31 dicembre 2027) vengono da un decreto-legge del 2026: una nuova legge può cambiarle. Controlla le notizie del Ministero dell'Interno."
 ],
 "importi": {
  "cie_corrispettivo": 16.79,
  "passaporto_contributo": 73.5,
  "passaporto_libretto": 42.7,
  "passaporto_domicilio": 9.88,
  "patente_rinnovo_diritti": 10.2,
  "patente_rinnovo_bollo": 16.0,
  "patente_duplicato_diritti": 10.2,
  "patente_duplicato_rinnovo_bolli": 32.0,
  "patente_multa_min": 158,
  "patente_multa_max": 638
 },
 "link": {
  "agenda_cie": {
   "titolo": "Agenda CIE del Ministero dell'Interno: prenota la carta d'identità nel tuo Comune",
   "url": "https://www.prenotazionicie.interno.gov.it/cittadino/n/sc/wizardAppuntamentoCittadino/sceltaComune/"
  },
  "agenda_passaporto": {
   "titolo": "Agenda passaporto online della Polizia di Stato (accesso con SPID o CIE)",
   "url": "https://passaportonline.poliziadistato.it/"
  },
  "assenso_polizia": {
   "titolo": "Polizia di Stato: modello dell'atto di assenso per il passaporto del minore",
   "url": "https://www.poliziadistato.it/statics/21/atto-di-assenso-minore.pdf"
  },
  "accompagno_polizia": {
   "titolo": "Polizia di Stato: modulo della dichiarazione di accompagnamento",
   "url": "https://www.poliziadistato.it/statics/31/modulo_dichiarazione_accompagnamento.pdf"
  },
  "medici_patente": {
   "titolo": "Ministero delle infrastrutture e dei trasporti: medici abilitati per il rinnovo della patente",
   "url": "https://www.mit.gov.it/node/2795"
  },
  "pagopa_mit": {
   "titolo": "Ministero delle infrastrutture e dei trasporti: pagamenti delle pratiche di motorizzazione con PagoPA",
   "url": "https://www.mit.gov.it/guida-pagamenti-pratiche-motorizzazione-con-pagopa"
  },
  "tariffe_speciali": {
   "titolo": "Ministero delle infrastrutture e dei trasporti: tariffe per Sicilia, Valle d'Aosta, Trentino-Alto Adige e Friuli Venezia Giulia",
   "url": "https://www.mit.gov.it/node/2983"
  },
  "viaggiare_sicuri": {
   "titolo": "Viaggiare sicuri (Ministero degli Esteri): che documento chiede ogni Paese",
   "url": "https://www.viaggiaresicuri.it/"
  },
  "etd": {
   "titolo": "Ministero degli Esteri: documento di viaggio provvisorio (ETD) se perdi i documenti all'estero",
   "url": "https://www.esteri.it/it/servizi-consolari-e-visti/italiani-all-estero/documenti_di_viaggio/etd/"
  }
 },
 "regole": {
  "tulps_3": {
   "testo": "Il sindaco rilascia la carta d'identità a chi ha nel Comune la residenza o la dimora. Dura dieci anni; per i minori di tre anni dura tre anni, tra i tre e i diciotto anni cinque. È valida per l'espatrio nell'Unione europea e nei Paesi con accordi, salvo che ci sia un motivo per negare il passaporto.",
   "norma": {
    "titolo": "R.d. 773/1931 (Testo unico delle leggi di pubblica sicurezza), art. 3, commi 1-4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1931-06-18;773~art3"
   },
   "note": "Testo vigente letto il 13/12/2026 (versione 12)."
  },
  "tulps_3_minori": {
   "testo": "Il minore di quattordici anni può usare la carta d'identità per l'espatrio solo se viaggia con uno dei genitori o con chi ne fa le veci, oppure se una dichiarazione di chi dà l'assenso, convalidata dalla questura, indica la persona, l'ente o la compagnia di trasporto a cui è affidato. Sulla carta del minore di quattordici anni si possono scrivere, a richiesta, i nomi dei genitori.",
   "norma": {
    "titolo": "R.d. 773/1931, art. 3, comma 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1931-06-18;773~art3"
   }
  },
  "dl5_7": {
   "testo": "I documenti d'identità e di riconoscimento rilasciati o rinnovati dal 10 febbraio 2012 scadono nel giorno e mese del compleanno del titolare che viene subito dopo la scadenza altrimenti prevista.",
   "norma": {
    "titolo": "D.l. 5/2012, convertito dalla legge 35/2012, art. 7, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2012-02-09;5~art7"
   },
   "note": "Vale per i documenti dell'art. 1, comma 1, lettere c), d), e) del d.P.R. 445/2000."
  },
  "cie_validita": {
   "testo": "La carta d'identità elettronica scade al primo compleanno dopo 3 anni dall'emissione per chi ha meno di 3 anni, dopo 5 anni per chi ha tra 3 e 18 anni; per i maggiorenni, per il limite europeo di 10 anni, dopo 9 anni più i giorni che separano la richiesta dal compleanno. Senza impronte digitali (impossibilità temporanea) vale 12 mesi.",
   "norma": {
    "titolo": "Ministero dell'Interno, Carta d'identità elettronica: rilascio e rinnovo in Italia",
    "url": "https://www.cartaidentita.interno.gov.it/richiedi/rilascio-e-rinnovo-in-italia/"
   },
   "note": "Pagina letta il 13/12/2026."
  },
  "cie_rinnovo": {
   "testo": "La carta d'identità elettronica si chiede al Comune di residenza o di dimora a partire da 180 giorni prima della scadenza, oppure dopo smarrimento, furto o deterioramento. Le carte di carta e le carte elettroniche del vecchio modello si possono rinnovare anche prima. La carta arriva entro 6 giorni lavorativi dalla richiesta.",
   "giorni": 180,
   "norma": {
    "titolo": "Ministero dell'Interno, Carta d'identità elettronica: rilascio e rinnovo in Italia",
    "url": "https://www.cartaidentita.interno.gov.it/richiedi/rilascio-e-rinnovo-in-italia/"
   }
  },
  "cie_costo": {
   "testo": "Per la carta d'identità elettronica si pagano 16,79 euro allo Stato, più i diritti fissi e di segreteria del Comune, se il Comune li prevede.",
   "norma": {
    "titolo": "D.m. Economia 25 maggio 2016 (corrispettivo della CIE) e Ministero dell'Interno, Cos'è la carta: validità e costo",
    "url": "https://www.cartaidentita.interno.gov.it/la-carta/"
   },
   "note": "Decreto in Gazzetta Ufficiale n. 139 del 16/6/2016: https://www.gazzettaufficiale.it/eli/id/2016/06/16/16A04656/sg. L'importo dei diritti comunali non è in un elenco pubblico nazionale: lo decide ogni Comune."
  },
  "cie_documenti": {
   "testo": "Allo sportello porti la fototessera (se non l'hai caricata su Agenda CIE), il codice fiscale o la tessera sanitaria, la vecchia carta se la rinnovi o è rovinata, un altro documento valido se è la prima carta (o due testimoni), la ricevuta del pagamento se già fatto. Lasci le impronte digitali, puoi dire sì o no alla donazione degli organi e scegli se ricevere la carta a casa o ritirarla in Comune.",
   "norma": {
    "titolo": "Ministero dell'Interno, Carta d'identità elettronica: rilascio e rinnovo in Italia",
    "url": "https://www.cartaidentita.interno.gov.it/richiedi/rilascio-e-rinnovo-in-italia/"
   }
  },
  "cie_minori": {
   "testo": "Per avere la carta d'identità valida per l'espatrio, un minore va in Comune con entrambi i genitori. Dai 12 anni lascia due impronte e firma la carta. Sotto i 14 anni si possono far scrivere sul retro i nomi dei genitori.",
   "norma": {
    "titolo": "Ministero dell'Interno, Carta d'identità elettronica: rilascio e rinnovo minorenni",
    "url": "https://www.cartaidentita.interno.gov.it/richiedi/rilascio-e-rinnovo-minorenni/"
   }
  },
  "cie_furto": {
   "testo": "Se perdi la carta d'identità elettronica o te la rubano: fai denuncia alle forze di polizia, porta la denuncia al Comune con un altro documento di riconoscimento e chiedi una nuova carta. Senza altri documenti, rivolgiti al Comune. Se succede all'estero, vale la denuncia fatta al consolato o all'ambasciata; quella fatta alla polizia straniera va presentata anche in Italia.",
   "norma": {
    "titolo": "Ministero dell'Interno, Carta d'identità elettronica: furto e smarrimento",
    "url": "https://www.cartaidentita.interno.gov.it/info-utili/furto-e-smarrimento/"
   }
  },
  "cie_viaggiare": {
   "testo": "La carta d'identità elettronica valida per l'espatrio serve per viaggiare in Italia e nei Paesi dell'Unione europea. Se all'estero la perdi o te la rubano e non hai tempo per un documento nuovo, il consolato italiano può darti un documento di viaggio provvisorio (ETD).",
   "norma": {
    "titolo": "Ministero dell'Interno, Carta d'identità elettronica: viaggiare",
    "url": "https://www.cartaidentita.interno.gov.it/info-utili/viaggiare/"
   }
  },
  "ue_1208_5": {
   "testo": "Le carte d'identità che non rispettano le norme minime di sicurezza ICAO o non hanno una zona a lettura ottica (MRZ) funzionante cessano di essere valide alla loro scadenza o entro il 3 agosto 2026, se questa data viene prima. Le carte d'identità italiane di carta non hanno la zona a lettura ottica.",
   "data": "2026-08-03",
   "norma": {
    "titolo": "Regolamento (UE) 2025/1208 del Consiglio, art. 5, paragrafo 2, lettera a)",
    "url": "https://eur-lex.europa.eu/eli/reg/2025/1208/oj"
   },
   "note": "Sostituisce il Regolamento (UE) 2019/1157 (stessa data del 3/8/2026). Testo italiano letto sul documento del Consiglio ST 8375/25."
  },
  "dl108_11_c1": {
   "testo": "Nei contratti, pubblici o privati, firmati entro il 3 agosto 2026 in cui ti sei identificato con la carta di carta, quella carta resta valida per quel contratto fino alla scadenza stampata.",
   "norma": {
    "titolo": "D.l. 108/2026, convertito dalla legge 142/2026, art. 11, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2026-06-26;108~art11"
   },
   "note": "Testo vigente dopo la conversione (G.U. 7/8/2026, n. 182), letto il 13/12/2026."
  },
  "dl108_11_c2": {
   "testo": "In attesa della carta elettronica, la carta di carta non scaduta si può ancora usare in Italia fino al 31 gennaio 2027, solo per: esercitare diritti fondamentali, prestazioni sanitarie, previdenziali e assicurative, rapporti con la pubblica amministrazione e con chi gestisce servizi pubblici, ritiro di posta e atti giudiziari, prelievi e versamenti in banca o alla posta.",
   "data": "2027-01-31",
   "norma": {
    "titolo": "D.l. 108/2026, convertito dalla legge 142/2026, art. 11, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2026-06-26;108~art11"
   }
  },
  "dl108_11_c3": {
   "testo": "Fino al 31 dicembre 2027, nei casi urgenti, il sindaco può rilasciare un documento d'identità provvisorio, valido al massimo sei mesi e non rinnovabile, in attesa della carta elettronica. Vale per l'espatrio, ma alcuni Stati possono non accettarlo. Quando ritiri la carta elettronica lo restituisci al Comune.",
   "data": "2027-12-31",
   "norma": {
    "titolo": "D.l. 108/2026, convertito dalla legge 142/2026, art. 11, commi 3 e 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2026-06-26;108~art11"
   }
  },
  "l1185_3": {
   "testo": "Chi è sotto la responsabilità genitoriale o la tutela non può avere il passaporto senza l'assenso di chi la esercita (e anche della persona a cui è affidato, se diversa); in mancanza, serve l'autorizzazione del giudice tutelare. Non lo ottiene chi è colpito dall'inibitoria del giudice prevista dall'art. 3-bis.",
   "norma": {
    "titolo": "Legge 1185/1967 (norme sui passaporti), art. 3, lettere a) e b)",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1967-12-21;1185~art3"
   }
  },
  "l1185_14": {
   "testo": "Il minore di quattordici anni usa il passaporto solo se viaggia con uno dei genitori o con chi ne fa le veci, oppure se il nome della persona, dell'ente o della compagnia di trasporto a cui è affidato è scritto sul passaporto o in una dichiarazione di chi dà l'assenso, vistata dall'ufficio che rilascia i passaporti.",
   "norma": {
    "titolo": "Legge 1185/1967, art. 14, commi 2 e 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1967-12-21;1185~art14"
   }
  },
  "l1185_17": {
   "testo": "Il passaporto ordinario vale dieci anni. Per i minori di tre anni vale tre anni, tra i tre e i diciotto anni cinque. In caso di urgenza si può avere un passaporto temporaneo, valido al massimo dodici mesi.",
   "norma": {
    "titolo": "Legge 1185/1967, art. 17",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1967-12-21;1185~art17"
   }
  },
  "l1185_18": {
   "testo": "Per il passaporto ordinario si paga un contributo amministrativo di 73,50 euro, oltre al costo del libretto.",
   "norma": {
    "titolo": "Legge 1185/1967, art. 18, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1967-12-21;1185~art18"
   }
  },
  "pol_passaporto": {
   "testo": "Il passaporto si chiede alla Questura o al commissariato del luogo di residenza, con appuntamento sull'Agenda passaporto (SPID o CIE) o, per urgenze motivate, secondo le regole della Questura. Porti il modulo, un documento valido con fotocopia, una foto recente formato ICAO, la ricevuta del pagamento del libretto (42,70 euro, con PagoPA o alle Poste: niente più bollettino dal 1° dicembre 2025), il contrassegno da 73,50 euro e il vecchio passaporto, o la denuncia se l'hai perso. Puoi riceverlo a casa con Poste per 9,88 euro.",
   "norma": {
    "titolo": "Polizia di Stato, Il rilascio del passaporto",
    "url": "https://www.poliziadistato.it/articolo/10301"
   },
   "note": "Pagina modificata il 22/10/2026, letta il 13/12/2026. Dal 27/10/2026 l'avviso PagoPA si può generare anche dall'Agenda passaporto."
  },
  "pol_genitori": {
   "testo": "Per il passaporto di un genitore con figli minori non serve più il consenso dell'altro genitore, salvo un provvedimento del giudice che lo vieti. Per il passaporto del figlio minorenne serve invece l'assenso di entrambi i genitori.",
   "norma": {
    "titolo": "Polizia di Stato, Il rilascio del passaporto (d.l. 69/2023, art. 20)",
    "url": "https://www.poliziadistato.it/articolo/10301"
   }
  },
  "pol_minori": {
   "testo": "Per il passaporto del minore servono l'assenso di entrambi i genitori allo sportello; se uno non può venire, la sua dichiarazione di assenso firmata con la copia fronte e retro di un suo documento; senza assenso, l'autorizzazione del giudice tutelare. Il minore deve essere presente. Porti anche le copie dei documenti dei genitori e la ricevuta dei 42,70 euro a nome del minore.",
   "norma": {
    "titolo": "Polizia di Stato, Passaporto per i minori e espatrio",
    "url": "https://www.poliziadistato.it/articolo/191"
   },
   "note": "Pagina modificata il 18/2/2026, letta il 13/12/2026."
  },
  "pol_accompagno": {
   "testo": "Se un minore di 14 anni viaggia all'estero senza un genitore, i genitori firmano in Questura la dichiarazione di accompagnamento con il nome dell'accompagnatore o della compagnia di trasporto. Vale per un viaggio, entro al massimo 6 mesi, e non oltre la scadenza del documento. La polizia di frontiera non la rilascia: chiedila per tempo. Non serve per i viaggi in Italia.",
   "mesi": 6,
   "norma": {
    "titolo": "Polizia di Stato, Passaporto per i minori e espatrio: la dichiarazione di accompagnamento",
    "url": "https://www.poliziadistato.it/articolo/191"
   }
  },
  "cds_126_c2": {
   "testo": "Le patenti AM, A1, A2, A, B1, B e BE valgono dieci anni; cinque anni se rilasciate o rinnovate a chi ha superato i 50 anni, tre anni oltre i 70.",
   "norma": {
    "titolo": "D.lgs. 285/1992 (Codice della strada), art. 126, comma 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   },
   "note": "Testo vigente letto il 13/12/2026 (versione 30)."
  },
  "cds_126_c3": {
   "testo": "Le patenti C1, C1E, C e CE valgono cinque anni fino a 65 anni; oltre, due anni, con visita in Commissione medica locale. A 65 anni le patenti C e CE abilitano solo ad autotreni e autoarticolati fino a 20 tonnellate.",
   "norma": {
    "titolo": "D.lgs. 285/1992, art. 126, comma 3",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   }
  },
  "cds_126_c4": {
   "testo": "Le patenti D1, D1E, D e DE valgono cinque anni e tre anni dai 70 anni. A 60 anni abilitano solo ai veicoli della patente B (o BE), salvo l'attestato annuale.",
   "norma": {
    "titolo": "D.lgs. 285/1992, art. 126, comma 4",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   }
  },
  "cds_126_c5": {
   "testo": "Le patenti speciali AM, A1, A2, A, B1 e B valgono cinque anni, tre anni oltre i 70.",
   "norma": {
    "titolo": "D.lgs. 285/1992, art. 126, comma 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   }
  },
  "cds_126_c6": {
   "testo": "Dagli 80 anni compiuti la patente si rinnova ogni due anni.",
   "norma": {
    "titolo": "D.lgs. 285/1992, art. 126, comma 6",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   }
  },
  "cds_126_c8": {
   "testo": "Dopo la visita medica il Ministero ti manda per posta la patente con la nuova scadenza. Senza le ricevute dei versamenti dovuti il medico non può visitarti. Quando ricevi la patente nuova distruggi quella scaduta.",
   "norma": {
    "titolo": "D.lgs. 285/1992, art. 126, comma 8",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   }
  },
  "cds_126_c8bis": {
   "testo": "Chi deve rinnovare in Commissione medica locale può avere, una sola volta, un permesso provvisorio di guida valido fino alla fine del rinnovo.",
   "norma": {
    "titolo": "D.lgs. 285/1992, art. 126, comma 8-bis",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   }
  },
  "cds_126_c8ter": {
   "testo": "Se la patente è scaduta da più di cinque anni, per rinnovarla serve anche una prova pratica di guida. Se la prova va male la patente è revocata.",
   "anni": 5,
   "norma": {
    "titolo": "D.lgs. 285/1992, art. 126, comma 8-ter",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   }
  },
  "cds_126_c11": {
   "testo": "Chi guida con la patente scaduta paga da 158 a 638 euro e gli viene ritirata la patente.",
   "norma": {
    "titolo": "D.lgs. 285/1992, art. 126, comma 11",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:1992-04-30;285~art126"
   },
   "note": "Importi del testo vigente su Normattiva il 13/12/2026; vengono aggiornati per legge ogni due anni."
  },
  "mit_rinnovo": {
   "testo": "Per rinnovare la patente fai la visita da un medico abilitato. Porti una foto tessera recente, la ricevuta della visita (il costo lo decide la struttura medica) e la ricevuta PagoPA della tariffa N004: 10,20 euro di diritti e 16 euro di bollo. Se la visita va bene il medico ti dà una ricevuta che vale per guidare in Italia finché arriva la patente nuova, per posta assicurata con spese pagate al postino.",
   "norma": {
    "titolo": "Ministero delle infrastrutture e dei trasporti, Rinnovo patente",
    "url": "https://www.mit.gov.it/node/180"
   },
   "note": "Pagina modificata il 17/9/2026, letta il 13/12/2026."
  },
  "mit_compleanno": {
   "testo": "Le patenti AM, A1, A2, A, B1, B e BE scadono nel giorno del compleanno. Una volta allineata al compleanno, la nuova validità si conta dalla vecchia scadenza, non dal giorno della visita: se la visita è dopo la scadenza, i giorni persi non si recuperano. La regola del compleanno non vale per le patenti C e D, per la CQC e per le patenti A e B rinnovate in Commissione medica locale o dal diabetologo dell'ASL.",
   "norma": {
    "titolo": "Ministero delle infrastrutture e dei trasporti, Rinnovo patente: la patente scade al compleanno",
    "url": "https://www.mit.gov.it/node/180"
   }
  },
  "mit_quattro_mesi": {
   "testo": "La conferma di validità con la procedura normale si chiede nei quattro mesi prima della scadenza. Se la chiedi prima serve un duplicato, con bolli per 32 euro. Le patenti scadute da oltre tre anni, perse o rubate, o con dati illeggibili si rinnovano all'Ufficio della Motorizzazione civile.",
   "mesi": 4,
   "norma": {
    "titolo": "Ministero delle infrastrutture e dei trasporti, circolare 23 settembre 2014, prot. 20423, punto 2",
    "url": "https://www.mit.gov.it/sites/default/files/media/normativa/2016-02/Circolare-prot-20423-23-9-2014.pdf"
   }
  },
  "mit_cml": {
   "testo": "In Commissione medica locale si rinnovano le patenti speciali, le patenti C dopo i 65 anni e i casi con dubbi sulla salute. La Commissione può fissare una scadenza più corta del normale.",
   "norma": {
    "titolo": "Ministero delle infrastrutture e dei trasporti, Medici abilitati per la patente di guida",
    "url": "https://www.mit.gov.it/node/2795"
   }
  },
  "mit_smarrimento": {
   "testo": "Se perdi la patente, te la rubano o si distrugge, fai denuncia agli organi di polizia entro 48 ore. Ricevi un permesso provvisorio di guida, valido solo in Italia; da quel momento la vecchia patente non vale più. Se la patente è duplicabile porti 2 foto tessera uguali e paghi con PagoPA la tariffa N007 (10,20 euro): il duplicato arriva per posta. Altrimenti lo chiedi alla Motorizzazione con il modulo TT 2112. Se la patente è scaduta o scade entro 6 mesi, paghi la tariffa N003 (10,20 euro più 32 di bolli) e porti anche il certificato medico.",
   "norma": {
    "titolo": "Ministero delle infrastrutture e dei trasporti, Smarrimento, furto, distruzione patente",
    "url": "https://www.mit.gov.it/node/2796"
   },
   "note": "Pagina modificata il 2/11/2026, letta il 13/12/2026."
  }
 }
};
