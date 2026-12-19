#!/usr/bin/env python3
"""Entro quando?: il mazzo dei termini di giochi/scadenze/src/termini.js.

Ogni termine ha la norma, il link e le parole con cui la legge lo scrive. I testi vigenti, letti da Normattiva e
dall'Ufficio delle pubblicazioni dell'Unione europea, stanno fuori dal repository (~/dati-civici/giochi-scadenze/):
se le parole attese non si trovano nel testo salvato, il termine NON entra nel mazzo e lo script lo dice.

Uso: python3 -I -B scripts/giochi-scadenze-dati.py
"""
import html
import json
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/giochi-scadenze')
USCITA = os.path.join(REPO, 'giochi', 'scadenze', 'src', 'termini.js')
MESE = 365.25 / 12
UNITA = {'giorni': 1, 'settimane': 7, 'mesi': MESE, 'anni': 365.25}

# id | icona | busta | da quando si conta | quanto | livello | strumento | file | parole della norma | citazione | perché
BASE = '''
multa_prefetto|🚗|Multa: ricorso al Prefetto|dalla notifica del verbale|60 giorni|1|faccio-ricorso|norme/cds203|giorni sessanta dalla contestazione o dalla notificazione|Codice della strada, art. 203, comma 1|Non si paga per farlo, ma se il Prefetto lo respinge la somma è almeno il doppio del minimo.
multa_gdp|⚖️|Multa: ricorso al Giudice di pace|dalla notifica del verbale|30 giorni|1|faccio-ricorso|norme/d150_7|entro trenta giorni dalla data di contestazione della violazione o di notificazione|D.lgs. 150/2011, art. 7, comma 3|La metà del tempo che hai per il Prefetto: è lo scambio più facile da fare.
multa_sconto|💶|Multa: pagarla con lo sconto del 30%|dalla notifica del verbale|5 giorni|1|faccio-ricorso|norme/cds202|30 per cento se il pagamento è effettuato entro cinque giorni|Codice della strada, art. 202, comma 1|Cinque giorni per lo sconto, sessanta per la somma intera.
multa_arriva|📮|Multa: il tempo per notificartela|dall'accertamento della violazione|90 giorni|2|faccio-ricorso|norme/cds201|entro novanta giorni dall'accertamento|Codice della strada, art. 201, comma 1|Vale per chi abita in Italia. Se il verbale parte più tardi, l'obbligo di pagare si estingue.
multa_punti|🪪|Multa con i punti: dire chi guidava|dalla notifica del verbale|60 giorni|2|faccio-ricorso|norme/cds126bis|entro sessanta giorni dalla data di notifica del verbale|Codice della strada, art. 126-bis, comma 2|È un obbligo separato dal pagamento: chi non risponde prende un'altra sanzione.
multa_prescrive|🕰️|Multa mai riscossa: si prescrive|dal giorno della violazione|5 anni|2|cartelle|norme/l689_28|prescrive nel termine di cinque anni dal giorno in cui è stata commessa|Legge 689/1981, art. 28|Ogni atto notificato in mezzo fa ripartire il conto.
ripensamento|📦|Acquisto online: ci ripensi|dalla consegna|14 giorni|1|garanzia|norme/cdc52|periodo di quattordici giorni per recedere da un contratto a distanza|Codice del consumo, art. 52, comma 1|Non devi dare un motivo. In negozio, invece, questo diritto non c'è.
ripensamento_casa|🚪|Venditore alla porta, non invitato: ci ripensi|dal contratto o dalla consegna|30 giorni|2|garanzia|norme/cdc52|prolungato a trenta giorni, per i contratti conclusi nel contesto di visite non richieste|Codice del consumo, art. 52, comma 1-bis|Più del doppio dell'acquisto online: qui la visita non l'avevi chiesta tu.
rimborso_recesso|💸|Hai reso l'acquisto: il negozio ti rimborsa|da quando sa che ci hai ripensato|14 giorni|1|garanzia|norme/cdc56|entro quattordici giorni dal giorno in cui è informato della decisione|Codice del consumo, art. 56, comma 1|Può aspettare di ricevere l'oggetto o la prova che l'hai spedito.
garanzia|🔌|Garanzia legale su un acquisto|dalla consegna|2 anni|1|garanzia|norme/cdc133|si manifesta entro due anni da tale momento|Codice del consumo, art. 133, comma 1|Risponde il venditore, non il produttore. Sull'usato si può ridurre a un anno.
garanzia_prova|🔎|Difetto: si presume che c'era già|dalla consegna|1 anni|2|garanzia|norme/cdc135|si manifesta entro un anno dal momento in cui il bene è stato consegnato|Codice del consumo, art. 135, comma 1|Il primo anno la prova non tocca a te. Dopo sì.
consegna_online|🚚|Consegna, se non c'è una data promessa|dal contratto|30 giorni|1|garanzia|norme/cdc61|al più tardi entro trenta giorni dalla data di conclusione del contratto|Codice del consumo, art. 61, comma 1|Vale se non avete deciso altro.
ripensamento_muto|🤐|Online, e nessuno ti dice che puoi ripensarci|dalla consegna|379 giorni = 12 mesi e 14 giorni|3|garanzia|norme/cdc53|termina dodici mesi dopo la fine del periodo di recesso iniziale|Codice del consumo, art. 53, comma 1|Ai 14 giorni normali si aggiungono 12 mesi.
abbonamento|🏋️|Abbonamento che si rinnova: ti devono avvisare|prima della scadenza|30 giorni|2|disdette|norme/cdc65bis|trenta giorni prima della scadenza del contratto|Codice del consumo, art. 65-bis, comma 1|Se non ti avvisano, puoi recedere in qualsiasi momento senza spese.
valigia_rotta|🧳|Valigia rotta in volo: il reclamo|da quando te la ridanno|7 giorni|2|mi-rimborsano|ue/montreal.html|entro sette giorni dalla data del ricevimento, in caso di bagaglio consegnato|Convenzione di Montreal, art. 31|Il reclamo va fatto per iscritto.
valigia_tardi|🛬|Valigia arrivata in ritardo: il reclamo|da quando te la ridanno|21 giorni|2|mi-rimborsano|ue/montreal.html|entro ventuno giorni|Convenzione di Montreal, art. 31|Tre volte il tempo che hai se è rotta.
volo_danni|✈️|Danni alla valigia: fare causa|dall'arrivo del volo|2 anni|3|mi-rimborsano|ue/montreal.html|si prescrive nel termine due anni decorrenti dal giorno di arrivo|Convenzione di Montreal, art. 35|Prima, però, serve il reclamo scritto nei tempi.
treno|🚆|Treno in ritardo: il reclamo|dal viaggio andato storto|3 mesi|2|mi-rimborsano|ue/32021R0782.html|reclamo è presentato entro tre mesi dall'inconveniente|Regolamento (UE) 2021/782, art. 28|Poi l'impresa ha un mese per risponderti.
luce|💡|Bolletta della luce vecchia: si prescrive|da quando dovevano fatturarla|2 anni|2|bollette|norme/l205_4|si prescrive in due anni|Legge 205/2017, art. 1, comma 4|Prima erano cinque. Se te la mandano lo stesso, puoi eccepirlo per iscritto.
operatore_cambia|📱|L'operatore cambia il contratto: te ne vai|da quando te lo comunica|60 giorni|3|disdette|norme/cce98sd|entro sessanta giorni|Codice delle comunicazioni elettroniche, art. 98-septies decies, comma 5|Senza penali né costi di disattivazione.
operatore_esci|📡|Disdetta di internet: il preavviso massimo|dalla tua richiesta|30 giorni|2|disdette|norme/dl7_1|preavviso superiore a trenta giorni|D.l. 7/2007, art. 1, comma 3|Non possono chiederti di più.
carta|💳|Addebito mai autorizzato: lo segnali alla banca|dall'addebito|13 mesi|2|mi-rimborsano|norme/d11_9|entro 13 mesi dalla data di addebito|D.lgs. 11/2010, art. 9, comma 1|È il limite estremo: va segnalato senza indugio, appena lo scopri.
carta_rimborso|🏦|La banca ti ridà l'addebito non autorizzato|da quando l'avvisi|1 giorni = 1 giorno lavorativo della banca|3|mi-rimborsano|norme/d11_11|entro la fine della giornata operativa successiva|D.lgs. 11/2010, art. 11, comma 1|Può sospendere il rimborso solo se ha un motivato sospetto di frode.
banca_cambia|📈|La banca cambia le condizioni: il preavviso|prima che si applichino|2 mesi|2|banca|norme/tub118|preavviso minimo di due mesi|Testo unico bancario, art. 118, comma 2|In quel tempo puoi chiudere il contratto senza spese.
estratti|🗂️|Copia dei vecchi documenti del conto|da quando la chiedi alla banca|90 giorni|3|banca|norme/tub119|non oltre novanta giorni|Testo unico bancario, art. 119, comma 4|Vale per le operazioni degli ultimi dieci anni.
prestito|🏷️|Prestito o acquisto a rate: ci ripensi|dalla firma del contratto|14 giorni|1|banca|norme/tub125ter|entro quattordici giorni|Testo unico bancario, art. 125-ter, comma 1|Come per l'acquisto online.
assegno|🧾|Assegno: portarlo in banca nello stesso Comune|dalla data di emissione|8 giorni|3|banca|norme/ass32|otto giorni se è pagabile nello stesso comune|R.d. 1736/1933, art. 32|Dopo, chi l'ha firmato può ordinare alla banca di non pagarlo.
assegno_fuori|🧾|Assegno: portarlo in banca in un altro Comune|dalla data di emissione|15 giorni|3|banca|norme/ass32|quindici giorni se pagabile in altro comune|R.d. 1736/1933, art. 32|Quasi il doppio di quando il Comune è lo stesso.
incidente|💥|Incidente: avvisi la tua assicurazione|dal giorno dell'incidente|3 giorni|1|incidente|norme/cc1913|entro tre giorni da quello in cui il sinistro si è verificato|Codice civile, art. 1913|O da quando ne hai avuto notizia.
incidente_danni|🚙|Incidente stradale: chiedere i danni|dal giorno dell'incidente|2 anni|2|incidente|norme/cc2947|circolazione dei veicoli di ogni specie il diritto si prescrive in due anni|Codice civile, art. 2947, comma 2|Ogni richiesta scritta fa ripartire il conto.
rc_auto|🛡️|RC auto scaduta: fin quando ti copre ancora|dalla scadenza della polizza|15 giorni|2|auto|norme/cap170bis|non oltre il quindicesimo giorno successivo alla scadenza|Codice delle assicurazioni, art. 170-bis|Dal sedicesimo giorno sei senza copertura.
polizza_vita|📃|Polizza vita: ci ripensi|da quando sai che è conclusa|30 giorni|3|disdette|norme/cap177|entro trenta giorni|Codice delle assicurazioni, art. 177, comma 1|Il contratto deve dirti che puoi farlo.
licenziamento|📄|Licenziamento: lo contesti per iscritto|da quando ricevi la lettera|60 giorni|1|lavoro|norme/l604_6|entro sessanta giorni dalla ricezione della sua comunicazione|Legge 604/1966, art. 6, comma 1|Basta una lettera firmata, anche tramite il sindacato.
licenziamento_causa|🏛️|Licenziamento: dopo la lettera, il ricorso al giudice|da quando l'hai contestato|180 giorni|3|lavoro|norme/l604_6|entro il successivo termine di centottanta giorni|Legge 604/1966, art. 6, comma 2|O la richiesta di conciliazione. Senza, la lettera non vale più.
dimissioni|↩️|Dimissioni online: ci ripensi|da quando le hai inviate|7 giorni|1|lavoro|norme/d151_26|entro sette giorni dalla data di trasmissione|D.lgs. 151/2015, art. 26, comma 2|Si revocano con lo stesso modulo online.
naspi|📉|Disoccupazione: la domanda di NASpI|da quando finisce il lavoro|68 giorni|2|naspi|norme/d22_6|entro il termine di decadenza di sessantotto giorni|D.lgs. 22/2015, art. 6, comma 1|Chi arriva tardi la perde.
stipendio|💰|Stipendio non pagato: il diritto si prescrive|quanto dura|5 anni|2|lavoro|norme/cc2948|periodicamente ad anno o in termini più brevi|Codice civile, art. 2948, n. 4|Per i dipendenti privati la Cassazione conta, di regola, dalla fine del rapporto.
disciplinare|✋|Lettera disciplinare: il tempo minimo per difenderti|dalla contestazione scritta|5 giorni|3|lavoro|norme/l300_7|prima che siano trascorsi cinque giorni dalla contestazione per iscritto|Legge 300/1970, art. 7, comma 5|Prima, una sanzione più grave del rimprovero verbale non si può applicare.
infortunio|🩹|Infortunio sul lavoro: il datore lo denuncia all'INAIL|da quando ne ha notizia|2 giorni|2|infortunio|norme/d1124_53|entro due giorni da quello in cui il datore di lavoro ne ha avuto notizia|D.P.R. 1124/1965, art. 53, comma 1|Quando la prognosi supera i tre giorni.
inail|🏥|Infortunio sul lavoro: i tuoi diritti si prescrivono|dal giorno dell'infortunio|3 anni|2|infortunio|norme/d1124_112|si prescrive nel termine di tre anni dal giorno dell'infortunio|D.P.R. 1124/1965, art. 112, comma 1|Per la malattia professionale si conta da quando si è manifestata.
inail_no|📋|L'INAIL dice di no: l'opposizione|da quando ricevi la risposta|60 giorni|3|infortunio|norme/d1124_104|entro sessanta giorni dal ricevimento della comunicazione|D.P.R. 1124/1965, art. 104|Si manda con raccomandata o PEC, con i motivi.
contratto_termine|✍️|Contratto a termine irregolare: lo contesti|dalla fine del contratto|180 giorni|3|lavoro|norme/d81_28|entro centottanta giorni dalla cessazione del singolo contratto|D.lgs. 81/2015, art. 28, comma 1|Il triplo rispetto al licenziamento.
rinuncia|🤝|Hai firmato una rinuncia sul lavoro: la contesti|dalla fine del rapporto|6 mesi|3|lavoro|norme/cc2113|entro sei mesi dalla data di cessazione del rapporto|Codice civile, art. 2113, comma 2|Non vale se hai firmato in una sede protetta, come quella sindacale.
inquilino|🔑|Inquilino che lascia casa per gravi motivi|quanto preavviso|6 mesi|1|affitto|norme/l431_3|recedere in qualsiasi momento dal contratto, dando comunicazione al locatore con preavviso di sei mesi|Legge 431/1998, art. 3, comma 6|Il contratto può prevedere un preavviso più corto.
affitto_registro|📝|Contratto d'affitto: il proprietario lo registra|dalla firma|30 giorni|2|affitto|norme/l431_13|registrazione nel termine perentorio di trenta giorni|Legge 431/1998, art. 13, comma 1|Poi ha altri 60 giorni per dartene prova.
affitto_spese|🧹|Spese di condominio chieste all'inquilino: pagarle|dalla richiesta|2 mesi|2|affitto|norme/l392_9|entro due mesi dalla richiesta|Legge 392/1978, art. 9, comma 3|Prima di pagare puoi vedere l'elenco e le ricevute.
affitto_extra|🏚️|Affitto pagato oltre il contratto: riaverlo|da quando riconsegni la casa|6 mesi|3|affitto|norme/l431_13|azione proponibile nel termine di sei mesi dalla riconsegna dell'immobile|Legge 431/1998, art. 13, comma 2|L'accordo per pagare di più del contratto registrato è nullo.
delibera|🏢|Delibera di condominio sbagliata: vai dal giudice|eri assente: da quando te la comunicano|30 giorni|1|condominio|norme/cc1137|termine perentorio di trenta giorni|Codice civile, art. 1137, comma 2|Se eri in assemblea e hai votato no, si conta dal giorno della delibera.
vizio_casa|🧱|Casa comprata, umidità nascosta nel muro: avvisi chi l'ha venduta|da quando la scopri|8 giorni|2|comprare-casa|norme/cc1495|entro otto giorni dalla scoperta|Codice civile, art. 1495, comma 1|Pochissimi. Il contratto può darne di più.
lavori_male|🔨|Lavori in casa fatti male: avvisi la ditta|da quando scopri il difetto|60 giorni|2|lavori-casa|norme/cc1667|entro sessanta giorni dalla scoperta|Codice civile, art. 1667, comma 2|Per una casa comprata i giorni sono solo otto.
palazzo|🏗️|Palazzo nuovo con gravi difetti: il costruttore risponde|dalla fine dei lavori|10 anni|2|comprare-casa|norme/cc1669|nel corso di dieci anni dal compimento|Codice civile, art. 1669|Il difetto va denunciato entro un anno da quando lo scopri.
passaggio|🚧|Il vicino ti chiude il passaggio: ti rivolgi al giudice|da quando lo chiude|1 anni|2|vicini|norme/cc1168|entro l'anno dal sofferto spoglio|Codice civile, art. 1168|Se l'ha fatto di nascosto, si conta da quando lo scopri.
residenza|🏠|Cambi casa: la dichiarazione di residenza|dal trasloco|20 giorni|1|residenza|norme/d223_13|nel termine di venti giorni dalla data in cui si sono verificati i fatti|D.P.R. 223/1989, art. 13, comma 2|Si può fare online.
cartella|📬|Cartella: pagarla|dalla notifica|60 giorni|1|cartelle|norme/d602_25|entro il termine di sessanta giorni dalla notificazione|D.P.R. 602/1973, art. 25, comma 2|Dopo si aggiungono gli interessi di mora.
accertamento|🧮|Avviso di accertamento: il ricorso al giudice|dalla notifica|60 giorni|2|cartelle|norme/d546_21|entro sessanta giorni dalla data di notificazione dell'atto impugnato|D.lgs. 546/1992, art. 21, comma 1|Dal 1° gennaio 2027 cambia il numero dell'articolo, non il termine.
fermo|🚫|Preavviso di fermo dell'auto: pagare o rispondere|da quando lo ricevi|30 giorni|2|cartelle|norme/d602_86|entro il termine di trenta giorni|D.P.R. 602/1973, art. 86, comma 2|Se l'auto ti serve per lavorare in proprio, puoi dimostrarlo e il fermo non si fa.
contributi|🏷️|Cartella per contributi INPS: l'opposizione|dalla notifica|40 giorni|3|cartelle|norme/d46_24|entro il termine di quaranta giorni dalla notifica|D.lgs. 46/1999, art. 24, comma 5|Si va dal giudice del lavoro, non da quello tributario.
irpef|💶|Tasse versate per sbaglio: chiedi il rimborso|da quando le hai versate|48 mesi|3|dichiarazione|norme/d602_38|termine di decadenza di quarantotto mesi dalla data del versamento|D.P.R. 602/1973, art. 38, comma 1|Vale per le imposte sui redditi. Quattro anni, non cinque.
tari_rimborso|🗑️|Tributo comunale pagato due volte: il rimborso|dal pagamento|5 anni|3|tari|norme/l296_164|entro il termine di cinque anni dal giorno del versamento|Legge 296/2006, art. 1, comma 164|Il Comune deve poi rimborsarti entro 180 giorni.
tari|🧹|Casa nuova: la dichiarazione TARI|da quando la occupi|90 giorni|2|tari|norme/l147_684|entro novanta giorni dalla data di inizio del possesso o della detenzione|Legge 147/2013, art. 1, comma 684|Termine nuovo, dal 2026: prima c'era tempo fino al 30 giugno dell'anno dopo.
ingiuntivo|🔨|Decreto ingiuntivo: ti opponi|dalla notifica|40 giorni|2|debiti|norme/cpc641|nel termine di quaranta giorni|Codice di procedura civile, art. 641, comma 1|Se non fai niente diventa definitivo, anche se il debito non c'era.
precetto|📯|Precetto: il tempo minimo per pagare|dalla notifica|10 giorni|2|pignoramento|norme/cpc480|termine non minore di dieci giorni|Codice di procedura civile, art. 480, comma 1|Dopo, il creditore può pignorare.
precetto_scade|⌛|Precetto: dopo quanto non vale più|dalla notifica|90 giorni|3|pignoramento|norme/cpc481|nel termine di novanta giorni dalla sua notificazione|Codice di procedura civile, art. 481|Se il pignoramento non comincia, ne serve uno nuovo.
atti_esecutivi|✒️|Precetto con un errore di forma: l'opposizione|dalla notifica|20 giorni|3|pignoramento|norme/cpc617|nel termine perentorio di venti giorni|Codice di procedura civile, art. 617, comma 1|Contesta la forma dell'atto, non il debito.
appello|📜|Sentenza civile notificata: l'appello|dalla notifica|30 giorni|2||norme/cpc325|di cui all'articolo 404, secondo comma, è di trenta giorni|Codice di procedura civile, art. 325|La notifica accorcia i tempi: senza, i mesi sono sei.
appello_lungo|🗞️|Sentenza civile che nessuno ti notifica: l'appello|dalla pubblicazione|6 mesi|2||norme/cpc327|decorsi sei mesi|Codice di procedura civile, art. 327|Se però te la notificano, hai solo 30 giorni.
querela|🖋️|Querela|da quando sai del fatto|3 mesi|1|denuncia|norme/cp124|decorsi tre mesi dal giorno della notizia del fatto|Codice penale, art. 124|Si conta da quando lo scopri, non da quando è successo. Per alcuni reati c'è più tempo.
danno|⚡|Danno fatto da altri: chiedere il risarcimento|dal giorno del fatto|5 anni|2|vicini|norme/cc2947|si prescrive in cinque anni dal giorno in cui il fatto si è verificato|Codice civile, art. 2947, comma 1|Per gli incidenti stradali gli anni sono due.
credito|🗄️|Un credito qualsiasi, senza regole speciali|quanto dura|10 anni|2||norme/cc2946|con il decorso di dieci anni|Codice civile, art. 2946|È la prescrizione ordinaria, la più lunga di questo gioco.
nascita|👶|Nascita: la dichiari in Comune|dal parto|10 giorni|2|nascita|norme/d396_30|entro dieci giorni dalla nascita, presso il comune|D.P.R. 396/2000, art. 30, comma 4|In ospedale, invece, i giorni sono tre.
nascita_ospedale|🏥|Nascita: la dichiari in ospedale|dal parto|3 giorni|2|nascita|norme/d396_30|entro tre giorni, presso la direzione sanitaria|D.P.R. 396/2000, art. 30, comma 4|In Comune, invece, i giorni sono dieci.
bonus_nati|🍼|Bonus nuovi nati: la domanda all'INPS|dalla nascita|120 giorni|3|nascita|norme/inps_nuovi_nati|entro 120 giorni|INPS, scheda Bonus nuovi nati (legge 207/2024, art. 1, comma 206)|Vale anche dall'ingresso in famiglia, per chi adotta.
successione|🏡|Dichiarazione di successione|dall'apertura della successione|12 mesi|1|eredita|norme/d346_31|entro dodici mesi dalla data di apertura della successione|D.lgs. 346/1990, art. 31, comma 1|Si presenta online all'Agenzia delle Entrate.
eredita|🏺|Accettare un'eredità|dall'apertura della successione|10 anni|2|eredita|norme/cc480|si prescrive in dieci anni|Codice civile, art. 480|Chi ha interesse può chiedere al giudice di fissarti un termine più corto.
inventario|📋|Vivi nella casa ereditata: l'inventario|dall'apertura della successione|3 mesi|3|eredita|norme/cc485|deve fare l'inventario entro tre mesi|Codice civile, art. 485|Senza inventario diventi erede a tutti gli effetti, debiti compresi.
divorzio_accordo|💍|Dalla separazione consensuale al divorzio|quanto si aspetta|6 mesi|2|separazione|norme/l898_3|sei mesi nel caso di separazione consensuale|Legge 898/1970, art. 3|La metà di quando decide il giudice.
divorzio_giudice|👩‍⚖️|Dalla separazione decisa dal giudice al divorzio|quanto si aspetta|12 mesi|2|separazione|norme/l898_3|almeno dodici mesi dalla data dell'udienza di comparizione dei coniugi|Legge 898/1970, art. 3|Con un accordo i mesi sono sei.
atti|🗃️|Accesso agli atti: l'ufficio ti risponde|dalla richiesta|30 giorni|1|chiedo-gli-atti|norme/l241_25|Decorsi inutilmente trenta giorni dalla richiesta|Legge 241/1990, art. 25, comma 4|Se tace, la richiesta si considera respinta e puoi fare ricorso.
pratica|🏤|Pratica in un ufficio, se nessuno ha fissato un termine|dalla domanda|30 giorni|1|reclami-pa|norme/l241_2|entro il termine di trenta giorni|Legge 241/1990, art. 2, comma 2|Leggi e regolamenti possono fissarne uno diverso.
rigetto|📩|Preavviso di rigetto: mandi le tue osservazioni|da quando lo ricevi|10 giorni|2|reclami-pa|norme/l241_10bis|entro il termine di dieci giorni dal ricevimento della comunicazione|Legge 241/1990, art. 10-bis|È l'ultima occasione per far cambiare idea all'ufficio.
tar|🏛️|Decisione di un ufficio: il ricorso al TAR|da quando la ricevi|60 giorni|1|reclami-pa|norme/cpa29|nel termine di decadenza di sessanta giorni|Codice del processo amministrativo, art. 29|In alternativa c'è il ricorso straordinario, con più tempo.
capo_stato|🎖️|Decisione di un ufficio: ricorso al Presidente della Repubblica|da quando la ricevi|120 giorni|2|reclami-pa|norme/d1199_9|nel termine di centoventi giorni|D.P.R. 1199/1971, art. 9|Il doppio del TAR, ma l'uno esclude l'altro.
silenzio|🔇|L'ufficio non risponde: il ricorso al TAR|da quando scade il suo termine|1 anni|3|reclami-pa|norme/cpa31|non oltre un anno dalla scadenza del termine|Codice del processo amministrativo, art. 31, comma 2|Poi puoi sempre ripresentare la domanda.
cartella_clinica|🩺|Documentazione sanitaria: l'ospedale te la dà|dalla richiesta|7 giorni|2|sanita|norme/l24_4|entro sette giorni dalla presentazione della richiesta|Legge 24/2017, art. 4, comma 2|Le eventuali integrazioni entro trenta giorni.
asl|📝|Reclamo all'ASL per un servizio negato|da quando lo sai|15 giorni|3|sanita|norme/d502_14|entro quindici giorni|D.lgs. 502/1992, art. 14, comma 5|Va scritto al direttore generale, in carta semplice.
avvocato|🧑‍⚖️|Avvocato pagato dallo Stato negato: il ricorso|da quando lo sai|20 giorni|3|patrocinio|norme/d115_99|entro venti giorni dalla notizia avutane|D.P.R. 115/2002, art. 99|Nei processi penali.
privacy|🔐|Chiedi i tuoi dati a un'azienda: ti risponde|da quando riceve la richiesta|1 mesi|1|privacy|ue/32016R0679.html|al più tardi entro un mese dal ricevimento della richiesta stessa|Regolamento (UE) 2016/679 (GDPR), art. 12, paragrafo 3|Può prorogare di due mesi, ma deve dirtelo entro il primo.
garante|🛡️|Reclamo al Garante privacy: la decisione|da quando lo presenti|9 mesi|3|privacy|norme/priv143|entro nove mesi dalla data di presentazione|Codice privacy, art. 143, comma 3|Dodici se servono accertamenti complessi.
cyberbullismo|🧑‍💻|Cyberbullismo: il sito conferma che se ne occupa|dalla richiesta di rimozione|1 giorni = 24 ore|3|privacy|norme/l71_2|entro le ventiquattro ore successive|Legge 71/2017, art. 2|Deve poi togliere i contenuti entro 48 ore, altrimenti ci si rivolge al Garante.
'''

GEMELLI = [('multa_prefetto', 'multa_gdp'), ('valigia_rotta', 'valigia_tardi'), ('assegno', 'assegno_fuori'), ('appello', 'appello_lungo'), ('nascita', 'nascita_ospedale'),
           ('divorzio_accordo', 'divorzio_giudice'), ('tar', 'capo_stato'), ('vizio_casa', 'lavori_male'), ('incidente_danni', 'danno'), ('precetto', 'precetto_scade'),
           ('ripensamento', 'ripensamento_casa'), ('garanzia', 'garanzia_prova')]

# Agosto: la sospensione dal 1° al 31 (legge 742/1969, art. 1) vale per i termini del processo, non per gli altri.
# id | base | icona | busta | da quando | giorni | perché
AGOSTO = '''
ago_tar|tar|☀️|Ricorso al TAR|decisione ricevuta il 20 luglio|91 giorni|I 60 giorni si fermano dal 1° al 31 agosto: 60 più 31. Si arriva al 19 ottobre.
ago_tar_dentro|tar|🏖️|Ricorso al TAR|decisione ricevuta il 10 agosto|81 giorni|Se il termine comincia in agosto, si conta dal 1° settembre: si arriva al 30 ottobre.
ago_prefetto|multa_prefetto|☀️|Multa: ricorso al Prefetto|verbale ricevuto il 20 luglio|60 giorni|Qui agosto si conta: il Prefetto non è un giudice e il suo termine non si ferma.
ago_licenziamento|licenziamento|☀️|Licenziamento: la lettera per contestarlo|ricevuto il 20 luglio|60 giorni|Qui agosto si conta: la lettera si manda prima e fuori dal processo.
ago_accertamento|accertamento|☀️|Avviso di accertamento: il ricorso al giudice|notificato il 20 luglio|91 giorni|Il ricorso tributario si ferma in agosto: 60 giorni più 31.
ago_ingiuntivo|ingiuntivo|🏖️|Decreto ingiuntivo per una fattura: ti opponi|notificato il 20 luglio|71 giorni|È un termine del processo: 40 giorni più i 31 di agosto.
ago_querela|querela|🏖️|Querela|lo scopri il 20 luglio|3 mesi|Qui agosto si conta: tre mesi di calendario, fino al 20 ottobre.
ago_appello|appello|☀️|Sentenza civile notificata: l'appello|notificata il 20 luglio|61 giorni|È un termine del processo: 30 giorni più i 31 di agosto.
'''

# I giorni già passati e le date di partenza diverse. passati = None quando si conta da oggi.
# id | base | icona | busta | da quando | quanto | giorni o mesi già passati | perché
CONTO = '''
conto_ordine|ripensamento|📦|Acquisto online: ci ripensi|ordinato 20 giorni fa, arrivato oggi|14 giorni||Si conta dalla consegna, non dall'ordine: li hai ancora tutti.
conto_consegnato|ripensamento|📦|Acquisto online: quanto ti resta|arrivato 10 giorni fa|4 giorni|10 giorni|Erano 14 giorni, dieci sono andati.
conto_assente|delibera|🏢|Delibera di condominio: eri assente|assemblea 20 giorni fa, verbale arrivato oggi|30 giorni||Per chi era assente si conta da quando gli arriva la comunicazione.
conto_presente|delibera|🙋|Delibera di condominio: eri lì e hai votato no|assemblea 20 giorni fa|10 giorni|20 giorni|Per chi ha votato no si conta dal giorno dell'assemblea: dei 30 giorni ne restano 10.
conto_truffa|querela|🕵️|Querela per una truffa|successa 5 mesi fa, scoperta oggi|3 mesi||Si conta da quando lo scopri: li hai ancora tutti.
conto_truffa_nota|querela|🕵️|Querela per una truffa: quanto ti resta|scoperta 2 mesi fa|1 mesi|2 mesi|Erano tre mesi da quando l'hai saputo: ne resta uno.
conto_multa_oggi|multa_prefetto|🚗|Multa: ricorso al Prefetto|presa 80 giorni fa, arrivata oggi|60 giorni||Si conta dalla notifica, non dall'infrazione.
conto_multa|multa_prefetto|🚗|Multa: ricorso al Prefetto, quanto ti resta|arrivata 50 giorni fa|10 giorni|50 giorni|Dei 60 giorni ne restano 10.
conto_licenziato|licenziamento|📄|Licenziamento: quanto ti resta per contestarlo|lettera ricevuta 40 giorni fa|20 giorni|40 giorni|Dei 60 giorni ne restano 20.
conto_naspi|naspi|📉|Domanda di NASpI: quanto ti resta|lavoro finito 38 giorni fa|30 giorni|38 giorni|Erano 68 giorni: ne restano 30.
conto_garanzia|garanzia|🔌|Garanzia legale: quanto ti resta|comprato e consegnato 21 mesi fa|3 mesi|21 mesi|Due anni sono 24 mesi: ne restano 3.
conto_dimissioni|dimissioni|↩️|Dimissioni online: quanto ti resta per ripensarci|inviate 4 giorni fa|3 giorni|4 giorni|Erano 7 giorni: ne restano 3.
conto_successione|successione|🏡|Dichiarazione di successione: quanto ti resta|sono passati 9 mesi|3 mesi|9 mesi|Erano 12 mesi: ne restano 3.
conto_cartella|cartella|📬|Cartella da pagare: quanto ti resta|notificata 45 giorni fa|15 giorni|45 giorni|Dei 60 giorni ne restano 15.
conto_valigia|valigia_rotta|🧳|Valigia rotta in volo: quanto ti resta per il reclamo|riavuta 5 giorni fa|2 giorni|5 giorni|Erano 7 giorni: ne restano 2.
'''


def righe(testo, campi):
    for r in testo.strip().split('\n'):
        v = [x.strip() for x in r.split('|')]
        if len(v) != campi:
            sys.exit(f'riga con {len(v)} campi invece di {campi}: {r[:80]}')
        yield v


def durata(t):
    """«60 giorni» → (giorni, testo). «379 giorni = 12 mesi e 14 giorni» tiene il testo dopo l'uguale."""
    valore, _, scritto = t.partition(' = ')
    n, u = valore.split(' ')
    g = round(int(n) * UNITA[u])
    singolare = {'giorni': 'giorno', 'mesi': 'mese', 'anni': 'anno', 'settimane': 'settimana'}
    return g, scritto or (f'1 {singolare[u]}' if n == '1' else f'{n} {u}')


def pulito(f):
    t = open(f, encoding='utf-8', errors='ignore').read()
    if f.endswith('.html'):
        t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
    return re.sub(r'[\s()’\']+', ' ', t).lower()


# Articoli che dal 1° gennaio 2027 confluiscono nei testi unici: il link ferma il testo a quando è stato letto.
CAMBIANO_2027 = {'norme/d602_25', 'norme/d602_38', 'norme/d602_86', 'norme/d546_21', 'norme/d46_24'}


def leggi(nome):
    f = os.path.join(GREZZI, nome if nome.endswith('.html') else nome + '.txt')
    if not os.path.exists(f):
        return None, None, None
    testa = open(f, encoding='utf-8', errors='ignore').read(1500)
    url = re.search(r'^URL (\S+)', testa, re.M)
    letto = re.search(r'^LETTO (\S+)', testa, re.M)
    vig = f'!vig={letto.group(1)}' if nome in CAMBIANO_2027 else ''
    return pulito(f), url and url.group(1) + vig, letto and letto.group(1)


UE = {'ue/montreal.html': 'https://publications.europa.eu/resource/celex/22001A0718%2801%29',
      'ue/32021R0782.html': 'https://publications.europa.eu/resource/celex/32021R0782',
      'ue/32016R0679.html': 'https://publications.europa.eu/resource/celex/32016R0679'}


def main():
    termini, scarti = {}, []
    for id_, e, busta, da, quanto, livello, strumento, f, parole, norma, perche in righe(BASE, 11):
        testo, url, _ = leggi(f)
        if testo is None:
            scarti.append(f'{id_}: manca il testo {f}'); continue
        if re.sub(r'[\s()’\']+', ' ', parole).lower() not in testo:
            scarti.append(f'{id_}: in {f} non trovo «{parole}»'); continue
        if strumento and not os.path.isdir(os.path.join(REPO, strumento)):
            sys.exit(f'{id_}: lo strumento {strumento} non esiste')
        g, scritto = durata(quanto)
        termini[id_] = dict(id=id_, tipo='base', livello=int(livello), e=e, busta=busta, da=da, g=g, quanto=scritto, perche=perche,
                            norma=norma, url=UE.get(f) or url, strumento=strumento)
    for a, b in GEMELLI:
        if a in termini and b in termini:
            termini[a]['gemello'], termini[b]['gemello'] = b, a
    sosp, url_s, _ = leggi('norme/l742_1')
    ok_agosto = bool(sosp) and 'dal 1º al 31 agosto' in sosp.replace('1°', '1º')
    for id_, base, e, busta, da, quanto, perche in righe(AGOSTO, 7):
        if base not in termini or not ok_agosto:
            scarti.append(f'{id_}: manca la base o la legge 742/1969'); continue
        g, scritto = durata(quanto)
        b = termini[base]
        sospeso = g not in (b['g'],)
        termini[id_] = dict(id=id_, tipo='agosto', base=base, livello=3, e=e, busta=busta, da=da, g=g, quanto=scritto, perche=perche,
                            norma=b['norma'] + ('; legge 742/1969, art. 1' if sospeso else ''), url=url_s if sospeso else b['url'], strumento=b['strumento'])
    for id_, base, e, busta, da, quanto, passati, perche in righe(CONTO, 8):
        if base not in termini:
            scarti.append(f'{id_}: manca la base {base}'); continue
        g, scritto = durata(quanto)
        b = termini[base]
        p = durata(passati)[0] if passati else 0
        if abs(b['g'] - p - g) > 2:
            sys.exit(f'{id_}: {b["g"]} - {p} non fa {g}')
        termini[id_] = dict(id=id_, tipo='conto', base=base, livello=3, e=e, busta=busta, da=da, g=g, quanto=scritto, passati=p, perche=perche,
                            norma=b['norma'], url=b['url'], strumento=b['strumento'])
    date = sorted({leggi(r[7])[2] for r in righe(BASE, 11)} - {None})
    with open(USCITA, 'w', encoding='utf-8') as f:
        f.write('// Generato da scripts/giochi-scadenze-dati.py: non modificare a mano.\n'
                '// g = giorni (un mese vale 30,44 giorni, un anno 365,25); quanto = come lo scrive la legge.\n'
                f'export const AGGIORNATO = {json.dumps(date[-1] if date else "")};\nexport const TERMINI = [\n')
        f.write(',\n'.join(json.dumps(t, ensure_ascii=False) for t in termini.values()) + ',\n];\n')
    n = {t: sum(1 for x in termini.values() if x['tipo'] == t) for t in ('base', 'agosto', 'conto')}
    print(f'{len(termini)} buste: {n}; gemelli {sum(1 for x in termini.values() if x.get("gemello")) // 2}; livelli',
          {l: sum(1 for x in termini.values() if x['tipo'] == 'base' and x['livello'] == l) for l in (1, 2, 3)})
    for s in scarti:
        print('  SCARTATA', s)


if __name__ == '__main__':
    main()
