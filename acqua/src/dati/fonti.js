// Fonti verificate per «La bolletta dell'acqua». File generato da scripts/acqua-dati.py
// da acqua/dati/fonti.json: non modificarlo a mano.

export default {
 "verificato": "2026-12-19",
 "cifre": {
  "bonus": {
   "anno": 2026,
   "soglia": 9796,
   "soglia_numerose": 20000,
   "figli_numerose": 4,
   "fonte": "Delibera ARERA 2/2026/R/com, dal 1° gennaio 2026"
  },
  "famiglia_tipo": {
   "anno": 2025,
   "persone": 3,
   "mc_anno": 150,
   "spesa": 388,
   "spesa_mc": 2.59,
   "fonte": "ARERA, Relazione annuale 2026 (dati 2025)"
  },
  "minimo_vitale": {
   "litri_giorno": 50,
   "mc_anno": 18.25
  },
  "indennizzo_base": 30,
  "indennizzo_mora": 10
 },
 "regole": {
  "minimo_vitale": {
   "testo": "Il quantitativo essenziale di acqua è di 50 litri al giorno per abitante, cioè 18,25 metri cubi l'anno: nella tariffa dei residenti rientra nella fascia agevolata.",
   "norma": {
    "titolo": "ARERA, TICSI (allegato A alla delibera 665/2017/R/idr), artt. 1 e 5",
    "url": "https://www.arera.it/fileadmin/allegati/docs/17/665-17all.pdf"
   }
  },
  "pro_capite": {
   "testo": "Per i residenti le fasce di consumo dipendono dal numero di persone. Se il gestore usa una famiglia standard di tre persone, deve accettare la tua autodichiarazione sul numero dei componenti.",
   "norma": {
    "titolo": "ARERA, TICSI, artt. 3.2-3.6",
    "url": "https://www.arera.it/fileadmin/allegati/docs/17/665-17all.pdf"
   }
  },
  "famiglia_tipo": {
   "testo": "La famiglia tipo di ARERA ha tre persone e consuma 150 metri cubi l'anno, circa 137 litri al giorno a testa. Nel 2025 ha speso in media 388 euro.",
   "norma": {
    "titolo": "ARERA, I numeri della Relazione annuale (dati 2025)",
    "url": "https://www.arera.it/fileadmin/allegati/com_stampa/26/Comunicato_stampa_ARERA__I_numeri_della_Relazione_Annuale_2025.pdf"
   }
  },
  "perdita": {
   "testo": "Se il consumo è almeno il doppio del consumo medio giornaliero di riferimento puoi chiedere la tutela per le perdite occulte. Sull'acqua in più non paghi fognatura e depurazione, se dimostri che la perdita è finita nell'ambiente; per l'acquedotto paghi al massimo metà della tariffa base, salvo una franchigia fino al 30% sui volumi. La tutela vale anche per le bollette dei tre mesi successivi e si può richiedere di nuovo dopo al massimo tre anni.",
   "norma": {
    "titolo": "ARERA, TIMSII (allegato A alla delibera 218/2016/R/idr, modificato dalla 609/2021/R/idr), art. 19",
    "url": "https://www.arera.it/fileadmin/allegati/docs/16/218-16timsi.pdf"
   }
  },
  "perdita_definizione": {
   "testo": "La perdita occulta è dopo il contatore, nel tuo impianto, non si vede in superficie e non si trova con la normale diligenza. Un rubinetto o uno sciacquone che perde a vista non rientra.",
   "norma": {
    "titolo": "ARERA, TIMSII, art. 1",
    "url": "https://www.arera.it/fileadmin/allegati/docs/16/218-16timsi.pdf"
   }
  },
  "letture": {
   "testo": "Il gestore deve tentare la lettura del contatore almeno due volte l'anno (tre sopra i 3.000 metri cubi) e avvisare 48 ore prima se il contatore non è accessibile. Se non lo fa spetta un indennizzo automatico. L'autolettura è possibile tutto l'anno e vale come una lettura.",
   "norma": {
    "titolo": "ARERA, TIMSII, artt. 7, 8 e 18",
    "url": "https://www.arera.it/fileadmin/allegati/docs/16/218-16timsi.pdf"
   }
  },
  "ricostruzione": {
   "testo": "Se il contatore era guasto, i consumi si ricostruiscono con il tuo consumo medio annuo, a partire dall'ultima lettura disponibile.",
   "norma": {
    "titolo": "ARERA, TIMSII, artt. 10 e 11.3",
    "url": "https://www.arera.it/fileadmin/allegati/docs/16/218-16timsi.pdf"
   }
  },
  "prescrizione_legge": {
   "testo": "Per famiglie, microimprese e professionisti il corrispettivo dell'acqua si prescrive in due anni. Vale per le fatture con scadenza successiva al 1° gennaio 2020. La regola che la escludeva quando la lettura mancava per colpa dell'utente è stata abrogata.",
   "norma": {
    "titolo": "Legge 205/2017, art. 1, commi 4, 5 (abrogato) e 10",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2017-12-27;205~art1-com4!vig=2026-12-19"
   }
  },
  "prescrizione_arera": {
   "testo": "I due anni partono dal termine entro cui il gestore doveva emettere la fattura. La bolletta con consumi più vecchi deve separarli, dirne l'importo, scrivere che possono non essere pagati e contenere il modulo per l'eccezione. Quegli importi non si possono addebitare sul conto con la domiciliazione.",
   "norma": {
    "titolo": "ARERA, allegato B alla delibera 547/2019/R/idr, modificato dalla 610/2021/R/idr, artt. 2, 3 e 4",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/547-19allb_TI.pdf"
   }
  },
  "prescrizione_pagata": {
   "testo": "Quello che hai pagato spontaneamente per un debito prescritto non si può chiedere indietro.",
   "norma": {
    "titolo": "Codice civile, art. 2940",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2940!vig=2026-12-19"
   }
  },
  "prescrizione_interrotta": {
   "testo": "Una richiesta di pagamento che vale come messa in mora interrompe la prescrizione: i due anni ripartono.",
   "norma": {
    "titolo": "Codice civile, art. 2943",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2943!vig=2026-12-19"
   }
  },
  "fatturazione": {
   "testo": "La fattura va emessa entro 45 giorni dalla fine del periodo a cui si riferisce. Le bollette sono almeno 2 l'anno fino a 100 metri cubi, 3 fino a 1.000, 4 fino a 3.000, 6 oltre. Per pagare ci sono almeno 20 giorni dall'emissione.",
   "norma": {
    "titolo": "ARERA, RQSII (allegato A alla delibera 655/2015/R/idr, aggiornato dalla 579/2025/R/idr), artt. 36, 38, 40 e 67",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "rate": {
   "testo": "Se la bolletta supera dell'80% la media degli ultimi 12 mesi puoi chiedere di pagarla a rate, entro il decimo giorno dopo la scadenza. Se la supera del 150%, i bollettini delle rate devono essere già allegati. Gli interessi di dilazione non possono superare il tasso BCE e non si applicano se il ritardo o il conguaglio dipendono dal gestore.",
   "norma": {
    "titolo": "ARERA, RQSII, art. 42",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "sollecito": {
   "testo": "Prima il gestore deve mandare un sollecito bonario, non prima di 10 giorni dalla scadenza, per raccomandata o PEC.",
   "norma": {
    "titolo": "ARERA, REMSI (allegato A alla delibera 311/2019/R/idr, versione integrata), art. 3",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/311-19remsi.pdf"
   }
  },
  "mora": {
   "testo": "Poi la costituzione in mora, non prima di 25 giorni dalla scadenza, per raccomandata o PEC. L'ultimo giorno per pagare non può cadere prima di 40 giorni da quando hai ricevuto il sollecito.",
   "norma": {
    "titolo": "ARERA, REMSI, artt. 4.1, 4.5 e 4.6",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/311-19remsi.pdf"
   }
  },
  "mora_reclamo": {
   "testo": "La costituzione in mora non può partire se il gestore non ha risposto a un reclamo scritto su importi anomali, sul contatore guasto o su consumi di più di due anni. Il reclamo va mandato entro 10 giorni dalla scadenza e l'importo anomalo deve superare 50 euro.",
   "norma": {
    "titolo": "ARERA, REMSI, artt. 4.3 e 4.4",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/311-19remsi.pdf"
   }
  },
  "mora_rate": {
   "testo": "Anche dopo la messa in mora puoi chiedere le rate, per almeno 12 mesi. Adesione e prima rata vanno mandate entro il quinto giorno prima dell'ultimo giorno per pagare.",
   "norma": {
    "titolo": "ARERA, REMSI, art. 5",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/311-19remsi.pdf"
   }
  },
  "sospensione": {
   "testo": "A una famiglia residente l'acqua si sospende solo se il debito supera il costo annuo della fascia agevolata, dopo aver ridotto il flusso garantendo 50 litri al giorno a testa (se è tecnicamente possibile), e solo dopo altri 25 giorni (20 se il debito supera tre volte quella soglia o nei casi di morosità ripetuta). Mai di sabato, nei festivi e nei giorni che li precedono.",
   "norma": {
    "titolo": "ARERA, REMSI, artt. 7.1-7.5 e 7.9",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/311-19remsi.pdf"
   }
  },
  "non_disalimentabili": {
   "testo": "A chi riceve il bonus sociale idrico con un contratto intestato in famiglia l'acqua non si può mai sospendere: il gestore può solo ridurre il flusso, garantendo 50 litri al giorno a testa. Lo stesso vale per ospedali, case di cura, carceri e scuole.",
   "norma": {
    "titolo": "ARERA, REMSI, artt. 2 e 8; TICSI, art. 8.2",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/311-19remsi.pdf"
   }
  },
  "mora_condominio": {
   "testo": "Al condominio l'acqua non si può ridurre o sospendere se entro il termine paga in una volta almeno metà del debito. Il resto va saldato entro sei mesi.",
   "norma": {
    "titolo": "ARERA, REMSI, art. 7.6",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/311-19remsi.pdf"
   }
  },
  "mora_indennizzi": {
   "testo": "Spettano 30 euro se l'acqua viene tolta a chi non è disalimentabile, senza la messa in mora o dopo che hai comunicato il pagamento; 10 euro se il gestore agisce prima del termine, nonostante la richiesta di rate o senza il sollecito. In questi casi non può chiederti i costi della chiusura e della riapertura.",
   "norma": {
    "titolo": "ARERA, REMSI, art. 10",
    "url": "https://www.arera.it/fileadmin/allegati/docs/19/311-19remsi.pdf"
   }
  },
  "riattivazione": {
   "testo": "Dopo il pagamento l'acqua torna entro 2 giorni feriali (il sabato conta).",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 12, 13 e 67",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "bonus": {
   "testo": "Il bonus sociale idrico spetta con un ISEE fino a 9.796 euro, o fino a 20.000 euro con almeno quattro figli a carico. È automatico: basta presentare la DSU ogni anno. Dura 12 mesi.",
   "norma": {
    "titolo": "ARERA, delibera 2/2026/R/com; allegato A alla delibera 63/2021/R/com, artt. 3, 4, 7 e 8",
    "url": "https://www.arera.it/fileadmin/allegati/docs/26/2-2026-R-com.pdf"
   }
  },
  "bonus_calcolo": {
   "testo": "Il bonus vale 18,25 metri cubi l'anno per ogni persona, moltiplicati per la somma di tariffa agevolata dell'acquedotto, tariffa di fognatura e tariffa di depurazione.",
   "norma": {
    "titolo": "ARERA, allegato A alla delibera 63/2021/R/com (versione aggiornata), artt. 15 e 17",
    "url": "https://www.arera.it/fileadmin/allegati/docs/21/Allegato_A_Aggiornato.pdf"
   }
  },
  "bonus_requisiti": {
   "testo": "Il contratto deve essere intestato a un componente maggiorenne della famiglia e per uso domestico residente. Se l'acqua è del condominio, serve un contratto della luce domestico intestato in famiglia: il bonus arriva in una volta sola, con un assegno o in altro modo.",
   "norma": {
    "titolo": "ARERA, bonus sociale: quali sono i requisiti",
    "url": "https://www.arera.it/consumatori/bonus-sociale/bonus-sociale-per-disagio-economico/quali-sono-i-requisiti"
   }
  },
  "bonus_tempi": {
   "testo": "In bolletta il bonus arriva circa 6-7 mesi dopo l'attestazione ISEE. Nel condominio il gestore paga entro 60 giorni dalle sue verifiche.",
   "norma": {
    "titolo": "ARERA, bonus sociale: come e quando si riceve",
    "url": "https://www.arera.it/consumatori/bonus-sociale/bonus-sociale-per-disagio-economico/come-e-quando-si-ricevono"
   }
  },
  "bonus_legge": {
   "testo": "Dal 2021 i bonus per luce, gas e acqua sono riconosciuti in automatico a chi ha un ISEE valido entro i limiti.",
   "norma": {
    "titolo": "D.l. 124/2019, art. 57-bis, commi 4 e 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2019-10-26;124~art57bis!vig=2026-12-19"
   }
  },
  "deposito": {
   "testo": "Il deposito cauzionale vale al massimo tre mesi di consumo. All'attivazione se ne paga metà, il resto in due bollette. Non si può chiedere a chi ha la domiciliazione e consuma fino a 500 metri cubi l'anno, né a chi ha il bonus. Va restituito con gli interessi legali entro 30 giorni dalla fine del contratto, senza chiederti ricevute.",
   "norma": {
    "titolo": "ARERA, delibera 86/2013/R/idr, artt. 3-5, modificata dalla 643/2013/R/idr (allegato A, art. 34)",
    "url": "https://www.arera.it/fileadmin/allegati/docs/13/086-13.pdf"
   }
  },
  "reclamo": {
   "testo": "Al reclamo scritto il gestore deve rispondere, con i motivi, entro 30 giorni lavorativi. Se la bolletta era sbagliata e l'hai già pagata, o potevi pagarla a rate, l'accredito arriva entro 60 giorni lavorativi.",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 43, 46, 49, 50 e 67",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "indennizzi": {
   "testo": "Se il gestore supera uno standard specifico ti spettano 30 euro, 60 se impiega più del doppio del tempo, 90 se impiega più del triplo. L'indennizzo è automatico, nella prima bolletta utile e comunque entro 180 giorni.",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 72 e 74",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "indennizzi_esclusi": {
   "testo": "L'indennizzo non spetta se il ritardo dipende da forza maggiore, da te o da altri. Fino al 31 dicembre 2026 ne spetta uno solo all'anno per lo stesso tipo di ritardo; dal 1° gennaio 2027 il limite resta solo per i reclami sullo stesso problema. Se non hai pagato le bollette, è sospeso finché non paghi.",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 71 e 73, modificato dalla delibera 579/2025/R/idr",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "continuita": {
   "testo": "Un'interruzione programmata non può durare più di 24 ore e va annunciata 48 ore prima. Se l'acqua potabile manca, per qualunque motivo compresa un'ordinanza di non potabilità, il servizio sostitutivo (autobotti o simili) deve partire entro 48 ore. L'indennizzo è di 30 euro, che diventano 60 o 90 con il ritardo, per ogni famiglia anche in condominio, al massimo due volte l'anno per lo stesso standard.",
   "norma": {
    "titolo": "ARERA, RQTI (allegato A alla delibera 917/2017/R/idr, aggiornato dalla 581/2025/R/idr), artt. 3 e 5",
    "url": "https://www.arera.it/fileadmin/allegati/docs/17/917-17rqti.pdf"
   }
  },
  "pronto_intervento": {
   "testo": "Per le perdite copiose in strada, un guasto alla fognatura o l'acqua che cambia aspetto il gestore deve arrivare entro 3 ore in almeno 9 casi su 10. È uno standard generale: non dà un indennizzo a te.",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 33 e 68",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "contatore": {
   "testo": "La verifica del contatore si fa entro 10 giorni lavorativi dalla richiesta; l'esito arriva entro 10 giorni lavorativi, 30 se serve il laboratorio. Se è guasto, va sostituito gratis entro 10 giorni lavorativi. Se funziona bene, il gestore può farti pagare la verifica, ma deve dirtelo prima.",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 28-30 e 67",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "voltura": {
   "testo": "La voltura si fa entro 5 giorni lavorativi dalla richiesta; il subentro entro 5, o 10 se cambia la portata del contatore. I consumi fino al giorno della voltura li paga chi c'era prima.",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 11, 15, 17 e 67",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "voltura_debiti": {
   "testo": "Se chi c'era prima aveva dei debiti, il gestore può chiederti un'autocertificazione che non c'entri con quei debiti. Può pretendere il pagamento solo se accerta che occupavi già la casa.",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 11.5 e 15.5",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "voltura_gratis": {
   "testo": "Se l'intestatario è morto, l'erede o chi vive nella casa fa la voltura gratis: paga solo l'ultima fattura a saldo e il deposito passa sul nuovo contratto.",
   "norma": {
    "titolo": "ARERA, RQSII, art. 16",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "disattivazione": {
   "testo": "La disattivazione si fa entro 7 giorni lavorativi. Con la bolletta di chiusura il gestore fa il conguaglio e restituisce il deposito con gli interessi.",
   "norma": {
    "titolo": "ARERA, RQSII, artt. 14, 39 e 67",
    "url": "https://www.arera.it/fileadmin/allegati/docs/15/655-15rqsii.pdf"
   }
  },
  "depurazione_corte": {
   "testo": "La quota di depurazione non è dovuta se il depuratore manca o è temporaneamente inattivo.",
   "norma": {
    "titolo": "Corte costituzionale, sentenza 335/2008; d.lgs. 152/2006, art. 155, comma 1",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2006-04-03;152~art155!vig=2026-12-19"
   }
  },
  "depurazione_lavori": {
   "testo": "Se il depuratore è in progetto o in costruzione, dall'avvio dell'affidamento dei lavori è dovuta la parte di tariffa che copre quei costi, purché i tempi programmati siano rispettati.",
   "norma": {
    "titolo": "D.l. 208/2008, art. 8-sexies, commi 1 e 2",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legge:2008-12-30;208~art8sexies!vig=2026-12-19"
   }
  },
  "depurazione_bolletta": {
   "testo": "Nel quadro di sintesi la bolletta deve dire se sei servito da un depuratore attivo, se i lavori sono in corso, se l'impianto è fermo o se non c'è nessun progetto.",
   "norma": {
    "titolo": "ARERA, direttiva trasparenza (allegato A alla delibera 586/2012/R/idr, versione integrata), art. 11.3",
    "url": "https://www.arera.it/fileadmin/allegati/docs/12/586-12alla_ti.pdf"
   }
  },
  "indebito": {
   "testo": "Chi ha pagato una somma non dovuta ha diritto di riaverla, con gli interessi.",
   "norma": {
    "titolo": "Codice civile, art. 2033",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2033!vig=2026-12-19"
   }
  },
  "dieci_anni": {
   "testo": "Se la legge non dice altro, un diritto si prescrive in dieci anni.",
   "norma": {
    "titolo": "Codice civile, art. 2946",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:regio.decreto:1942-03-16;262:2~art2946!vig=2026-12-19"
   }
  },
  "bolletta_contenuto": {
   "testo": "La bolletta deve riportare periodo, letture, consumi effettivi e stimati, consumo medio annuo, deposito versato, recapiti per i reclami e il link alla pagina del gestore sulle perdite occulte.",
   "norma": {
    "titolo": "ARERA, direttiva trasparenza, artt. 3, 4, 6, 7 e 11",
    "url": "https://www.arera.it/fileadmin/allegati/docs/12/586-12alla_ti.pdf"
   }
  },
  "conciliazione": {
   "testo": "Prima del giudice è obbligatorio tentare la conciliazione, anche per l'acqua, dal 30 giugno 2023. Il Servizio Conciliazione ARERA si attiva online con SPID o CIE, dopo una risposta che non ti soddisfa o dopo 50 giorni dal reclamo senza risposta. Il primo incontro è entro 40 giorni dalla domanda completa.",
   "norma": {
    "titolo": "ARERA, TICO (allegato A alla delibera 209/2016/E/com, in vigore dal 1° ottobre 2025), artt. 3, 4 e 7; delibera 233/2023/E/com",
    "url": "https://www.arera.it/fileadmin/allegati/docs/16/TICO_aggiornato_in_vigore_dal_1_ottobre_2025_01.pdf"
   }
  },
  "conciliazione_esclusa": {
   "testo": "La conciliazione ARERA non si occupa della qualità dell'acqua, del bonus sociale idrico (salvo i danni), delle questioni solo fiscali e delle controversie in cui è intervenuta la prescrizione.",
   "norma": {
    "titolo": "ARERA, TICO, art. 2.4",
    "url": "https://www.arera.it/fileadmin/allegati/docs/16/TICO_aggiornato_in_vigore_dal_1_ottobre_2025_01.pdf"
   }
  },
  "potabilita": {
   "testo": "Se l'acqua può essere un pericolo per la salute, l'azienda sanitaria propone e il sindaco adotta divieti e limiti d'uso. Azienda sanitaria, sindaco e gestore devono informare tutti su cosa fare e su quando il divieto finisce.",
   "norma": {
    "titolo": "D.lgs. 18/2023, art. 15",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2023-02-23;18~art15!vig=2026-12-19"
   }
  },
  "potabilita_casa": {
   "testo": "Il gestore risponde della qualità fino al punto di consegna. Nelle tubature interne dell'edificio risponde chi le gestisce, di solito il condominio o il proprietario.",
   "norma": {
    "titolo": "D.lgs. 18/2023, art. 5",
    "url": "https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2023-02-23;18~art5!vig=2026-12-19"
   }
  },
  "condominio": {
   "testo": "Con un contatore unico il cliente è il condominio. Il gestore deve comunque informare ogni anno le famiglie sui consumi e mettere a disposizione uno strumento per dividere la spesa secondo le fasce per persona.",
   "norma": {
    "titolo": "ARERA, TIMSII, artt. 20 e 21",
    "url": "https://www.arera.it/fileadmin/allegati/docs/16/218-16timsi.pdf"
   }
  }
 }
};
