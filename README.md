<img src="comune/marchio.svg" width="72" alt="Il marchio del Polpo civico: un asterisco rosso con otto braccia e gli occhialini">

# Il Polpo civico

**Il filo per uscire dal labirinto.** La burocrazia è un labirinto; questi strumenti sono il filo di Arianna: un capo resta legato all'ingresso, alla fonte ufficiale, e il filo accompagna una regola dopo l'altra fino a quello che ti spetta. I passi e la firma restano tuoi.

Strumenti aperti al servizio del cittadino, che funzionano **senza chiedere niente a nessuno**: niente accordi con la pubblica amministrazione, niente server, niente chiavi API, niente registrazione. Solo norme pubbliche, dati aperti e calcoli che girano nel browser.

| Strumento | Cosa fa |
|---|---|
| [Per te](per-te/) | Una scheda che cresce con le risposte: dal Comune (e, se vuoi, chi vive in casa e la fascia ISEE) il dato che conta da ogni strumento, con il confronto e il passo da fare. Rifiuti, Prefettura per le multe, difensore civico, PEC del Comune, Ispettorato del lavoro, bilancio e appalti accanto alla mediana dei Comuni simili, addizionali IRPEF e IMU, progetti del PNRR, edifici scolastici, rischi naturali, sindaco ed elezioni comunali vicine, aiuti probabili e possibili dal motore di Mi spetta, pensione e disabilità secondo le risposte, scadenze vicine. Tutto nel browser. Dati: `scripts/per-te-dati.py`, poi `node scripts/per-te-riquadri.mjs` (i riquadri calcolati dagli strumenti stessi, da rilanciare quando cambiano i loro dati); progetto in `docs/per-te.md`. |
| [Raccontalo al Polpo](./) | Lo sportello della pagina d'ingresso: scrivi il problema con parole tue e, mentre scrivi, il Polpo mostra cosa ha capito (date, importi, Comune, tipo di problema). Poi fa al massimo qualche domanda con i bottoni, mostra fino a tre scoperte calcolate dalle regole dello strumento (una scadenza, un motivo, un importo, con la norma) e apre lo strumento giusto con le risposte già scritte ed evidenziate. «Non so da dove partire» porta allo strumento con sei porte. Regole scritte, niente intelligenza artificiale e niente server: il testo resta nel browser e le risposte passano allo strumento nella memoria della scheda, mai nell'indirizzo. Codice in `sportello/` (contratto in `sportello/LEGGIMI.md`), uno `src/sportello.js` per strumento; elenco con `python3 -I -B scripts/sportello-strumenti.py`; progetto in `docs/sportello/sportello.md`. |
| [Chiedi al Polpo](assistente/) | In conversazione: gli porti le tue carte e racconti il problema con parole tue, lo Scrivano fa le domande che servono e usa i motori di regole dei tre strumenti qui sotto. Funziona quando la pagina è aperta dentro un assistente AI, con l'account di chi la usa; altrove rimanda agli strumenti. |
| [Mi spetta](mi-spetta/) | A quali bonus e prestazioni pubbliche hai diritto: 24 prestazioni nazionali e 67 misure regionali (tutte le Regioni e le Province autonome) con le regole 2026, importi, requisiti, come chiederle, fonti. |
| [Faccio ricorso?](faccio-ricorso/) | Controlla una multa stradale: termini, motivi oggettivi, confronto dei costi, Prefettura competente con PEC, ricorso al Prefetto o al Giudice di Pace pronto da firmare. |
| [Mi rimborsano?](mi-rimborsano/) | Reclami e rimborsi: volo in ritardo o cancellato (Reg. 261/2004, con la riforma 2026/2202 che si applica dal 23/10/2027), bagaglio (Montreal), treno (Reg. 2021/782), bollette e prescrizione di due anni (ARERA), telefono e internet (indennizzi AGCOM), addebiti bancari non autorizzati (d.lgs. 11/2010). Importo, termini, passi e lettera di messa in mora. |
| [Navigatore dei servizi](navigatore/) | «Cosa devo fare per…»: 40 schede di pratiche (residenza, documenti, famiglia, stranieri, salute, scuola, lavoro, fisco, auto, casa) con passi, documenti, costi, tempi, scadenze e link al servizio ufficiale, verificate sulle fonti istituzionali. Ricerca con parole di tutti i giorni, senza modello linguistico. Le schede sono in `navigatore/dati/`, il modulo si rigenera con `python3 -I scripts/navigatore-schede.py`. Da riverificare a gennaio 2027 (testi unici fiscali). |
| [Segnalazioni urbane](segnalazioni/) | Buca, lampione, rifiuti, veicolo abbandonato, barriere, perdite, scarichi, amianto, rumore: chi deve intervenire (Comune, Provincia, ANAS con la PEC regionale, agenzia per l'ambiente, ASL, gestori), 112 e Pronto ANAS se c'è pericolo, segnalazione formale e sollecito a 30 giorni. Fonti in `segnalazioni/dati/fonti.json`, rigenera con `python3 -I scripts/segnalazioni-dati.py`. |
| [Reclami alla PA](reclami-pa/) | Pratica ferma, preavviso di rigetto, disservizio, sanità, servizi digitali, privacy: il passo giusto (sollecito, titolare del potere sostitutivo, difensore civico regionale, Garante, giudice), termini della legge 241/1990 calcolati, indennizzo da ritardo solo per le imprese, lettere pronte. Difensori civici dei 21 territori verificati sui siti dei Consigli regionali (`reclami-pa/dati/fonti.json`, rigenera con `python3 -I scripts/reclami-pa-dati.py`). |
| [Raccolte firme in corso](raccolte-firme/) | Le raccolte firme online per proposte di legge di iniziativa popolare e referendum sulla piattaforma pubblica del Ministero della Giustizia: firme online, obiettivo, scadenza, ritmo e stima della probabilità con metodo dichiarato, link per firmare. Dati copiati con `node scripts/raccolte-firme.mjs` (una richiesta, ogni giorno con il workflow «Raccolte firme», orario automatico spento). |
| [Il bilancio del mio Comune](bilancio-comune/) | Il rendiconto più recente di 7.808 Comuni (OpenBDAP, Ragioneria Generale dello Stato): spesa per finalità e per servizio, per abitante, accanto alla mediana dei Comuni della stessa fascia di abitanti; entrate; avanzo o disavanzo, debito, tempestività dei pagamenti, parametri di deficitarietà, con la norma per ogni controllo. Dati preparati da `scripts/bilancio-bdap.py`. |
| [Red flag sugli appalti](appalti/) | Segnali di rischio sulle 1,45 milioni di procedure pubblicate nel 2025 da 19.356 stazioni appaltanti (dati aperti ANAC, CC BY-SA 4.0): affidamenti senza gara, gare con una sola offerta, peso del primo fornitore, affidamenti appena sotto soglia, cumuli allo stesso fornitore, tempi brevi sopra soglia UE, esclusioni. Metodi OCP, Cardinal e ANAC, segnale oltre il 75° percentile degli enti simili, in house contati a parte, nomi delle persone fisiche nascosti, richiesta degli atti pronta per ogni gara. Dati preparati da `scripts/appalti-anac.py`. |
| [Chiedo gli atti](chiedo-gli-atti/) | Chiedi documenti e dati a qualsiasi ente: sceglie tra FOIA, accesso civico semplice e accesso documentale, prepara richiesta, riesame e ricorsi, calcola le scadenze. 23.705 enti con PEC da IndicePA. |
| [Si è rotto o ci ho ripensato](garanzia/) | Garanzia e recesso dal Codice del consumo vigente: due anni di garanzia del venditore (12 mesi in più con la riparazione per i contratti dal 31/7/2026), presunzione del primo anno, prescrizione di 26 mesi, riparazione dal fabbricante per gli elettrodomestici e i telefoni, recesso di 14 giorni (12 mesi in più senza informativa), funzione «recedere dal contratto qui», rimborso in 14 giorni; lettere al venditore. |
| [La visita nei tempi](liste-attesa/) | Liste d'attesa: tempo massimo per classe di priorità (U 72 ore, B 10 giorni, D 30/60, P 120) dal Piano nazionale 2026-2028, richiamo dalla prelista, disdetta, e la richiesta all'ASL di attivare il percorso di tutela al costo del ticket (DL 73/2024 art. 3), con la PEC dell'azienda sanitaria da IndicePA. |
| [È una truffa?](truffe/) | Segnali di truffa in SMS, email, chat e telefonate con regole scritte: domini che imitano banche, Poste, corrieri ed enti pubblici (confronto con IndicePA), siti oscurati dalla CONSOB (`node scripts/truffe-consob.mjs`), conto di sicurezza, codici, «ciao mamma»; cosa fare subito, scadenze per contestare alla banca e per la querela; secondo parere facoltativo dell'assistente AI sul testo senza dati personali. Non dice mai «è sicuro». |
| [Chi raccoglie i rifiuti?](raccolta/) | Per ogni Comune il gestore della raccolta dei rifiuti dalla «Ricerca operatori» di ARERA, con sito, telefono, pagina del calendario trovata sul sito del gestore e PEC del Comune; i diritti di chi paga la TARI (calendario pubblico, 30 giorni di preavviso, numero verde, ingombranti gratis) dalle delibere ARERA TITR e TQRIF. Dati: `scripts/raccolta-arera.py`, `scripts/raccolta-siti.py`, `scripts/raccolta-dati.py`. |
| [Quando vado in pensione?](pensione/) | Mese e anno di nascita, contributi e lavoro: per vecchiaia, anticipata, contributiva, precoci, APE sociale, Opzione donna, Quota 103 e usuranti la prima data possibile con la finestra, i requisiti uno per uno e le scadenze. Regole 2026-2028 (legge 199/2025, decreto del 19/12/2025, circolari INPS 19 e 28/2026) in `pensione/dati/fonti.json`, rigenera con `python3 -I scripts/pensione-dati.py`. L'importo non lo calcola. |
| [Quanto pago di IMU?](imu/) | Per ogni immobile base imponibile, aliquota dal prospetto del tuo Comune (Dipartimento delle Finanze, 2025-2026), esenzioni, riduzioni e detrazione, acconto del 16 giugno e saldo del 16 dicembre con le righe F24 pronte. Dati: `scripts/imu-dati.py`. |
| [Quanto risparmi in bolletta?](bollette/) | Luce e gas di casa: dal consumo in bolletta la spesa annua stimata con le offerte del mercato libero del Portale Offerte ARERA (trasporto, oneri, accise e IVA come il Portale), le più convenienti fisse e variabili, il risparmio rispetto a oggi e come cambiare fornitore. Dati: `python3 -I scripts/bollette-dati.py --scarica`, da rilanciare ogni settimana. |
| [Disdici un abbonamento](disdette/) | Telefono e internet, pay TV, palestra, streaming, RC auto, polizze, luce e gas: se puoi uscire, quando ha effetto, preavviso, cosa possono chiederti e cosa no, avviso di rinnovo dell'art. 65-bis del Codice del consumo, scadenze in calendario, lettera pronta. Fonti in `disdette/dati/fonti.json`. |
| [Affitto: i tuoi diritti](affitto/) | Per chi è in affitto e per chi affitta: andarsene prima, disdetta e scadenze, deposito con gli interessi legali anno per anno, aumento ISTAT (niente con la cedolare secca), spese condominiali, contratto non registrato, morosità e termine di grazia, riparazioni. Termini calcolati, calendario e lettera pronta. Fonti in `affitto/dati/fonti.json`, verifica con `python3 -I scripts/affitto-dati.py --verifica`. |
| [Condominio: i tuoi diritti](condominio/) | I 30 giorni per impugnare una delibera (agosto e festivi esclusi) con la mediazione obbligatoria, il calcolo dei quorum in prima e seconda convocazione per ogni tipo di decisione, accesso ai documenti, assemblea su richiesta di un sesto, chi paga cosa, morosità, revoca dell'amministratore, lavori urgenti; lettere pronte. Fonti in `condominio/dati/fonti.json`. |
| [I fondi europei nel mio Comune](progetti-comune/) | I progetti del PNRR localizzati in ogni Comune (open data ReGiS di Italia Domani, CC BY 4.0): quanti, quanto valgono per missione, chi li realizza, stato e date previste ed effettive, i 20 più grandi con il CUP, i fondi europei per abitante accanto alla mediana dei Comuni simili. Dati: `python3 -I scripts/progetti-comune-dati.py`. |
| [Dove finiscono le mie tasse](tasse/) | Stima IRPEF 2026 e addizionali della tua Regione e del tuo Comune, poi come si dividono 100 euro di spesa pubblica (COFOG Eurostat-ISTAT, con la media UE e la quota a debito) e 100 euro di spesa del tuo Comune. Dati: `scripts/tasse-dati.py`. |
| [Chi ti rappresenta](eletti/) | Dal Comune al Parlamento europeo: sindaco, giunta e consiglio (o commissario), Provincia o Città metropolitana, Regione, deputati e senatori dei tuoi collegi, eurodeputati della circoscrizione, con ruolo e date, PEC e link ufficiali e la scadenza naturale del voto. Per neutralità non mostra liste né gruppi di nessuno. Dati: `scripts/eletti-dati.py`. |
| [Lavori in casa: quanto detrai](lavori-casa/) | Ristrutturazione, caldaia, infissi, cappotto, fotovoltaico, barriere e mobili pagati nel 2025-2027: aliquota (50/36%, poi 36/30%), tetto di spesa, dieci rate e limite per i redditi sopra 75.000 euro, con requisiti, documenti e scadenze ENEA. Fonti in `lavori-casa/dati/fonti.json`. |
| [Disabilità: permessi e agevolazioni](disabilita/) | Riconoscimento con la riforma del d.lgs. 62/2024 provincia per provincia, pensione, assegno, accompagnamento e frequenza con gli importi 2026, permessi 104 e congedo straordinario, IVA al 4% e bollo per l'auto, contrassegno CUDE, detrazioni, sostegno a scuola; requisiti uno per uno e scadenze. Fonti in `disabilita/dati/fonti.json`. |
| [Una cartella o un avviso da pagare](cartelle/) | Cartella, avviso di addebito INPS, accertamento, ingiunzione o avviso del Comune: entro quando pagare, prescrizione per tipo di debito, ricorso tributario in 60 giorni (agosto escluso), opposizione INPS in 40, rate con l'agente della riscossione e con i Comuni, sospensione legale; lettere pronte. Fonti in `cartelle/dati/fonti.json`. |
| [Sanità: i tuoi diritti](sanita/) | Cartella clinica entro 7 giorni con la PEC dell'azienda sanitaria, Fascicolo sanitario elettronico (consenso, delega, oscuramento), medico di famiglia e pediatra, reclamo e difensore civico, danno da cure (solo informazione), DAT con modulo da stampare, cure nell'UE. Fonti in `sanita/dati/fonti.json`. |
| [Un'eredità: cosa fare e entro quando](eredita/) | Dopo la morte di un familiare: tre mesi per chi ha in mano beni, dodici per la dichiarazione di successione, dieci anni per accettare, in calendario; accettare, beneficio d'inventario o rinuncia; quote senza testamento e legittima; stima dell'imposta di successione e delle ipotecarie e catastali; lettere per la banca. Fonti in `eredita/dati/fonti.json`. |
| [Come si vota](voto/) | Tessera elettorale, seggio, voto fuori sede (legge 180/2026, domanda entro il 31 dicembre), dall'estero, a casa, in ospedale, con un accompagnatore, cittadini UE; scadenze calcolate dalla data del voto e PEC dell'ufficio elettorale. Solo procedure, nessuna indicazione di voto. Dati: `scripts/voto-dati.py`. |
| [Lavoro: i tuoi diritti](lavoro/) | Per i dipendenti privati: impugnazione del licenziamento in 60 e 180 giorni, tutele con le sentenze della Corte costituzionale fino alla n. 174/2026, contestazione disciplinare, dimissioni, contratto a termine, TFR e Fondo di garanzia, stipendi non pagati, ferie; sede dell'Ispettorato con la PEC, lettere pronte. Fonti in `lavoro/dati/fonti.json`. |
| [Problemi con la banca](banca/) | Reclamo e Arbitro Bancario Finanziario, conto di base gratuito, cambio di banca con l'indennizzo per il ritardo, surroga, estinzione anticipata e sospensione delle rate del mutuo, modifiche unilaterali, segnalazioni in Centrale dei rischi; lettere pronte. Fonti in `banca/dati/fonti.json`. |
| [I rischi del mio territorio](rischi/) | Per ogni Comune: zona sismica, abitanti ed edifici in aree a pericolosità da frana e alluvione (ISPRA), zone rosse dei vulcani, confronto con i Comuni simili; il piano di protezione civile da chiedere, le allerte e cosa fare. Dati: `scripts/rischi-dati.py`. |
| [Le scuole del mio Comune](scuole/) | Per ogni edificio delle scuole statali i dati dell'Anagrafe dell'edilizia scolastica (agibilità, prevenzione incendi, collaudo statico, barriere, anno di costruzione) accanto alla mediana della provincia; per ogni dato mancante la norma, l'ente responsabile con la PEC e la richiesta di accesso civico. Dati: `scripts/scuole-dati.py`. |
| [Il 730 senza perdere soldi](dichiarazione/) | Le 21 spese detraibili e deducibili che si dimenticano più spesso nella dichiarazione 2027 (redditi 2026): spese mediche oltre 129,11 euro, veterinario, scuola, università, nido, sport e musica dei figli, affitto, mutuo, assicurazioni, funerali, badante e colf, fondo pensione, donazioni, abbonamenti ai trasporti. Per ogni voce percentuale, tetto, chi può detrarre, pagamento tracciabile e documenti; stima con i limiti oltre 75.000, 120.000 e 200.000 euro di reddito; scadenze del 730 e del Redditi; promemoria delle ricevute da stampare. Fonti in `dichiarazione/dati/fonti.json` (`node scripts/dichiarazione-dati.mjs`). |
| [Il mio ISEE](isee/) | Stima l'ISEE ordinario e quello per le prestazioni familiari (legge 199/2025), passo per passo: redditi, patrimonio, casa, titoli di Stato esclusi fino a 50.000 euro, scala di equivalenza. Dice quando conviene l'ISEE corrente, cosa fare con le difformità, le scadenze, e quali aiuti di Mi spetta cambiano con la soglia. Non sostituisce la DSU. Norme in `isee/dati/fonti.json` (`python3 -I -B scripts/isee-dati.py`). |
| [Basta telefonate e pubblicità](telemarketing/) | Telefonate commerciali, chiamate registrate, SMS, email e posta: iscrizione al Registro delle opposizioni (anche cellulari, 15 giorni per gli operatori), lettera all'azienda per sapere da dove ha preso il tuo numero e opporti (artt. 7, 15, 17, 21 GDPR, risposta in un mese), reclamo gratuito al Garante, divieto per luce e gas da giugno 2026, numeri nascosti e spoofing con le delibere AGCOM. Fonti in `telemarketing/dati/fonti.json` (`python3 -I -B scripts/telemarketing-dati.py`). |
| [Incidente stradale e assicurazione](incidente/) | Dopo un incidente: cosa fare subito, a chi chiedere il risarcimento (diretto, ordinario, passeggero, veicolo estero, Fondo vittime della strada), i 30, 60 o 90 giorni per l'offerta, i due anni di prescrizione, reclamo all'IVASS, Arbitro Assicurativo e negoziazione assistita, con richiesta, sollecito e reclami pronti. Norme in `incidente/dati/fonti.json` (`python3 -I -B scripts/incidente-dati.py`). |
| [Colf, badanti e baby sitter](colf-badanti/) | Quanto costa davvero chi assumi in casa: minimi 2026 del contratto collettivo, contributi INPS e Cassa Colf, tredicesima, TFR, ferie, preavviso, scadenze dei contributi, deduzione, detrazione e prestazione universale per gli over 80. Lettera di assunzione e prospetto paga da stampare. Dati con `python3 -I -B scripts/colf-badanti-dati.py`. |
| [NASpI: quanto e per quanto](naspi/) | Hai perso il lavoro: requisiti uno per uno (13 settimane in 4 anni, il vincolo dopo le dimissioni dal 2025), importo con soglia e massimale INPS 2026, durata, taglio del 3% mese per mese dal sesto (ottavo dai 55 anni), ultimo giorno per la domanda in 68 giorni, NASpI anticipata in due rate, lavori brevi e redditi compatibili, DIS-COLL per i collaboratori; scadenze in calendario. Fonti in `naspi/dati/fonti.json` (`python3 -I -B scripts/naspi-dati.py`). |
| [Comprare casa: tasse e controlli](comprare-casa/) | Imposte con e senza prima casa (registro sul valore catastale con il prezzo-valore, o IVA), requisiti e scadenze dell'agevolazione, credito d'imposta per il riacquisto, Fondo di garanzia Consap, detrazione degli interessi del mutuo, controlli prima del rogito, richiesta dei documenti al venditore. Fonti in `comprare-casa/dati/fonti.json` (`node scripts/comprare-casa-dati.mjs`). |
| [Bollo, RC e revisione dell'auto](auto/) | Quanto costa il bollo nella tua Regione (tariffe 2026, superbollo, esenzione 2027 fino a 80 kW, elettriche, auto storiche, prescrizione), classe di merito e legge Bersani, 15 giorni di tolleranza, scadenza della revisione, con i promemoria in calendario. Dati con `node scripts/auto-dati.mjs`. |
| [Amministratore di sostegno](amministratore-sostegno/) | Quando serve per una persona che non riesce più a curare i propri interessi, chi può chiederlo, il giudice tutelare competente, costi e tempi, poteri, rendiconto e autorizzazioni; il ricorso già scritto da completare e la lettera ai servizi sociali. Dati con `python3 -I -B scripts/amministratore-sostegno-dati.py`. |
| [Università: tasse e borse di studio](universita/) | Quanto paghi al massimo in un'università statale (no tax area fino a 22.000 euro di ISEE e tetti di legge), tassa regionale, borsa di studio 2026/27 con soglie e importi, gli enti regionali con bandi e scadenze, richiesta di riesame dopo esclusione o revoca con i termini per ricorrere, detrazioni per tasse e affitto da fuori sede. Dati con `python3 -I -B scripts/universita-dati.py`. |
| [Pensione di reversibilità](reversibilita/) | Chi ha diritto dopo un lutto (coniuge, figli, genitori, fratelli), le percentuali, l'importo lordo stimato e il taglio per redditi del superstite (Tabella F con il trattamento minimo 2026), quota dell'ex coniuge, decorrenza, prescrizione, documenti e sollecito all'INPS. |
| [Aspetto un bambino: congedi e aiuti](nascita/) | Dalla data presunta del parto (o dall'ingresso in famiglia) e dal lavoro dei genitori: maternità con flessibilità 2+3, 1+4, 0+5, paternità obbligatoria, congedo parentale fino ai 14 anni con i mesi all'80%, allattamento, divieto di licenziamento e convalida delle dimissioni; indennità stimate, lettere al datore e domande INPS in calendario. |
| [Quanto pago di TARI](tari/) | Il costo del servizio rifiuti per abitante del tuo Comune (Catasto rifiuti ISPRA, CC BY 4.0) accanto alla mediana dei Comuni simili, la TARI stimata con le cifre della delibera, riduzioni, bonus sociale rifiuti, errori su metri quadri e occupanti, rimborso, ricorso e cessazione; tre lettere pronte. Dati con `python3 -I -B scripts/tari-dati.py`. |
| [Il mio mutuo](mutuo/) | Rata e piano di ammortamento, quanto risparmi con la surroga al tasso che ti offrono, estinzione anticipata senza penali, rimborso della polizza, sospensione delle rate con il Fondo prima casa, TAEG confrontato con la soglia dell'usura del trimestre della firma (Banca d'Italia); lettere pronte. |
| [Aprire la partita IVA: quanto pago](partita-iva/) | Il conto del forfettario per la tua attività ATECO 2025: imposta al 5% o al 15%, contributi INPS 2026, cause che escludono, confronto con l'IRPEF, calendario di saldo e acconti e lista per aprire. Dati con `python3 -I -B scripts/partita-iva-dati.py`. |
| [I miei dati personali](privacy/) | Cosa sa di te un'azienda, un ente, il datore di lavoro, una scuola o un sito: il diritto giusto (artt. 15-22 GDPR), a chi scrivere, un mese per rispondere con le date calcolate, poi reclamo al Garante o giudice; motori di ricerca, telecamere, dati sanitari, furto di dati, cyberbullismo; undici lettere e la traccia del reclamo. |
| [L'avvocato pagato dallo Stato](patrocinio/) | Il reddito della famiglia confrontato con la soglia vigente per il patrocinio a spese dello Stato, i casi ammessi senza limiti di reddito, il Consiglio dell'ordine o il giudice del tuo Comune e l'istanza con l'autocertificazione. Dati con `python3 -I -B scripts/patrocinio-dati.py`. |
| [Fare testamento](testamento/) | Dalla tua famiglia, legittima e quota disponibile confrontate con la successione senza testamento, con un esempio in euro; forme e nullità dell'olografo, dove conservarlo, la traccia da ricopiare a mano. |
| [Carta d'identità, passaporto e patente](documenti/) | Quando scadono (anche al compleanno), da quando si rinnovano, costi esatti, cosa portare, la carta di carta dopo il 3 agosto 2026, smarrimento e viaggi dei minori con la traccia dell'assenso. |
| [Cambio di residenza: chi avvisare](residenza/) | Per chi trasloca: dichiarazione di residenza entro 20 giorni con la PEC dell'anagrafe, silenzio-assenso a 45 giorni, chi lo sa da solo e chi avvisare a mano (TARI entro 90 giorni, medico, utenze, banca, datore di lavoro, scuola), IMU, mutuo e addizionali; scadenze in calendario e lettera per il nuovo indirizzo. |
| [Permesso di soggiorno e cittadinanza](soggiorno/) | Rinnovo almeno 90 giorni prima, costi esatti del kit postale, cosa puoi fare con la ricevuta, permesso UE di lungo periodo, reddito per il ricongiungimento, da quando chiedere la cittadinanza per residenza o matrimonio, tempi; sollecito alla Prefettura con la PEC e accesso agli atti. |
| [Separazione e divorzio](separazione/) | Sposati, uniti civilmente o conviventi: le strade possibili (Comune, avvocati, tribunale), da quando si può chiedere il divorzio, i costi certi con la fonte e i criteri per figli, casa e assegni, senza cifre inventate. |
| [Che permesso serve per i lavori](permessi-edilizi/) | Tramezzi, bagno, finestre, cappotto, fotovoltaico, pergola, veranda, tettoia, cambio d'uso, piscina: libero, CILA, SCIA o permesso di costruire (con il «Salva casa»), autorizzazione paesaggistica, tempi del Comune, sanzioni, tolleranze costruttive e richiesta degli atti per lo stato legittimo. |
| [Fondare un'associazione](associazione/) | Comitato, associazione, APS, ODV o ASD: quale forma vi serve, quanto costa partire, chi risponde dei debiti, le bozze di atto costitutivo, statuto e verbale. |
| [Concorsi pubblici](concorsi/) | Chi può partecipare, iscrizione a inPA, preferenze e riserve, accesso agli atti della tua prova, scorrimento della graduatoria, ricorso al TAR o al Presidente della Repubblica con le date calcolate; lettere pronte. |
| [Leggo la mia busta paga](busta-paga/) | Dal lordo al netto voce per voce, controllo della busta, quanto resta di un aumento, glossario e lettera al datore. |
| [TFR: in azienda o nel fondo pensione](fondo-pensione/) | Entro quando scegliere dove va il TFR e cosa succede con il silenzio (regole dal 1° luglio 2026), confronto trasparente con ipotesi tue, costi e rendimenti medi COVIP, anticipi, riscatti, RITA, trasferimento e lettere. Nessun fondo consigliato. |
| [Malattia: visite fiscali e stipendio](malattia/) | Cosa fare il primo giorno, orari ed esenzioni delle visite fiscali, stima dell'indennità (INPS, pubblico, colf, Gestione separata), conto del comporto, malattie gravi (legge 106/2025), ferie, figlio, estero; sette lettere e scadenze. |
| [Un genitore non autosufficiente: casa o RSA](rsa/) | Da dove si comincia, aiuti a casa, conto della retta, integrazione del Comune, richieste ai figli, quattro lettere. |
| [Iscrivere i figli a scuola e al nido](iscrizioni/) | Dalla data di nascita alla scuola giusta per il 2027/28, scuola piena, nulla osta, contributo volontario, bonus nido e sette lettere pronte. |
| [SPID, CIE e PEC: quale mi serve](identita-digitale/) | Quale identità digitale serve, come averla o recuperarla, gestori a confronto, deleghe, SPID clonato e lettere. |
| [La bolletta dell'acqua](acqua/) | Consumo anomalo, perdita nascosta, consumi vecchi, rate, bonus, depurazione, indennizzi automatici; gestori e perdite di rete del Comune; lettere pronte. |
| [Mi devono dei soldi](crediti/) | Se il credito è ancora vivo, quanto vale con gli interessi, la strada e i costi, quattro documenti pronti. |
| [Ditte e artigiani: lavori fatti male](lavori-fatti-male/) | Difetti, ritardi, acconti spariti, conti lievitati: termini calcolati, lettere pronte, lista di controllo e traccia di contratto. |
| [Le strade del mio Comune sono sicure?](strade/) | Incidenti, morti e feriti per Comune (ISTAT) accanto alla mediana dei Comuni simili, uso dei soldi delle multe, lettera al sindaco con i dati. |
| [Denuncia e querela](denuncia/) | Per chi ha subito un reato: se serve la querela o basta la denuncia, entro quando (3, 6 o 12 mesi, con la data), dove presentarla, la traccia da firmare, l'archiviazione e l'opposizione; per violenza e stalking 112, 1522 e protezioni in testa, senza salvare nulla. |
| [Infortunio sul lavoro e malattia professionale](infortunio/) | Avviso al datore e denuncia all'INAIL, indennità per i giorni a casa stimata, danno biologico (sotto il 6% niente, capitale fino al 15%, rendita dal 16%), opposizione in 60 giorni, revisione, prescrizione; per dipendenti, collaboratori, colf e badanti, studenti; lettere pronte. |
| [Troppi debiti: come uscirne](debiti/) | Per chi non riesce più a pagare: conti del mese, le quattro strade del Codice della crisi (ristrutturazione dei debiti, concordato minore, liquidazione controllata, incapiente) con casa e stipendio, il tribunale del circondario, il TAEG confrontato con i tassi soglia dell'usura; lettere a Centrale dei rischi, CRIF, creditori e OCC. |
| [Cosa possono pignorarmi](pignoramento/) | Stipendio, pensione, conto, casa, auto e mobili: quanto può prendere un creditore privato, l'Agenzia delle Entrate-Riscossione o chi aspetta il mantenimento, quanto resta, i termini per le opposizioni e tre lettere pronte. |
| [Liti con i vicini](vicini/) | Rumori, alberi, costruzioni, vedute, acqua, animali, confini: distanze in metri, passi fino alla mediazione, lettere e gli organismi di mediazione della provincia (registro del Ministero della Giustizia). Dati con `python3 -I -B scripts/vicini-dati.py`. |

Ogni scadenza calcolata (ricorso, riesame, ultimo giorno per chiedere un bonus) si aggiunge in un clic a Google Calendar o Outlook, oppure si scarica come file `.ics` quando la pagina non è incorporata in un'altra applicazione.

Principi comuni: nessun dato inviato, nessuna AI che inventa (regole scritte come codice, testate e citate), l'esito «serve un dato» invece di un'ipotesi, nessun parere legale.

## Chi lo fa

Il Polpo civico è promosso dall'[Associazione Gianroberto Casaleggio](https://www.gianrobertocasaleggio.com/), senza fini di lucro. Gli strumenti sono gratuiti, senza pubblicità e senza tracciamento. Per sostenere l'iniziativa: [donazioni all'Associazione](https://www.gianrobertocasaleggio.com/donazioni/).

## Usarli

```bash
cd agenti-civici && python3 -m http.server 8080
```

Poi apri `http://localhost:8080`. Per metterli online gratis: GitHub Pages con il workflow `.github/workflows/pagine.yml` (Settings > Pages > Source: GitHub Actions), che pubblica solo le pagine degli strumenti dopo che i test sono passati.

## Compila da una foto

Quando la pagina è aperta dentro un assistente AI, ogni strumento mostra il riquadro «Compila da una foto» (`comune/foto.js`): si fotografa il documento (verbale, carta d'imbarco, bolletta, estratto conto, risposta dell'ente, attestazione ISEE) e l'assistente, con l'account di chi usa la pagina, legge i dati e riempie le domande. Regole:

- L'assistente legge solo i campi del questionario che sono scritti nel documento, senza dedurre; i dubbi li elenca.
- Nome, codice fiscale, data di nascita, indirizzo, email, telefono e IBAN non vengono trascritti: il controllo in `comune/campi.js` li scarta anche se arrivano.
- La pagina chiede di ricontrollare ogni campo: fa fede il documento.
- Altrove (GitHub Pages, file locali) il riquadro non appare, perché non c'è un lettore di immagini nel browser.

Anche lo Scrivano accetta la foto di un documento insieme al messaggio.

## Il Polpo

Il volto del sito è il Polpo civico: un polpo che fa lo scrivano pubblico, con otto braccia per leggere le carte, fare i conti, scrivere la lettera giusta e ricordare le scadenze; la firma resta di chi la manda. È un assistente AI e lo dice alla prima risposta. Chi è, come appare, come parla e cosa non fa mai sono in [docs/polpo.md](docs/polpo.md).

`assistente/` non ha un server suo: usa la capacità `sample` della piattaforma che ospita la pagina, cioè un modello di intelligenza artificiale con l'account e i limiti di chi la apre. Il modello non calcola niente da solo: chiama nove strumenti della pagina (`assistente/src/strumenti.js`) che eseguono gli stessi motori di regole di Mi spetta, Faccio ricorso?, Chiedo gli atti e Mi rimborsano?. Le istruzioni permanenti sono in `assistente/src/istruzioni.js`.

- Cifre, soglie, termini e PEC arrivano solo dai risultati degli strumenti, con la fonte.
- Nome, codice fiscale e indirizzo non passano dalla chat: i documenti si completano nel pannello accanto, e quei dati restano nel browser (si cancellano con il pulsante in fondo alla pagina).
- Se la vista non permette alla pagina di usare i suoi strumenti, lo Scrivano non risponde e rimanda ai tre strumenti: senza i motori di regole dovrebbe inventare.

Si pubblica con `node scripts/prepara-assistente.mjs <cartella> '<link>'`, che conserva i percorsi del repository perché l'assistente importa i motori degli altri strumenti.

## Sentinella delle regole

Le regole valgono finché non cambia la fonte. `npm run sentinella` rilegge tutte le fonti citate dagli strumenti (187 pagine e PDF ufficiali, comprese le misure regionali) e i feed di INPS e Gazzetta Ufficiale, e scrive `sentinella/rapporto.md`:

- fonti cambiate, con gli importi in euro comparsi o spariti (sotto il 2% di parole diverse e senza importi toccati è un «ritocco» e non si segnala);
- link rotti, pagine vietate da robots.txt e pagine non leggibili in automatico (errori, controlli anti-bot: non si aggirano, si controllano a mano);
- nuove circolari e atti con parole chiave dei tre strumenti;
- revisioni a calendario: regole verificate da più di 120 giorni, rivalutazioni di gennaio, aggiornamento biennale delle sanzioni stradali.

Rispetta robots.txt, compresi i divieti rivolti solo ai crawler di intelligenza artificiale, e legge un sito per volta con due secondi tra una richiesta e l'altra. Lo stato dell'ultima lettura è in `sentinella/stato.json`. Il feed della Gazzetta contiene solo l'ultimo numero: va letto ogni giorno con `npm run sentinella -- --solo-feed` (rapporto in `sentinella/rapporto-feed.md`).

Su GitHub il workflow `.github/workflows/sentinella.yml` fa lo stesso e apre una issue quando c'è qualcosa da guardare; gli orari automatici sono commentati e vanno accesi a mano.

## Altri strumenti civici

La pagina d'ingresso segnala anche progetti di altri, già in funzione: [Fiumi Puliti](https://www.fiumipuliti.it/), la qualità dei fiumi misurata dai cittadini (Associazione Gianroberto Casaleggio), e [Alberi per il futuro](alberi/), l'iniziativa nata da un'idea di Gianroberto Casaleggio: una pagina con le edizioni dal 2015, la guida per chiedere l'area al Comune e gli alberi ai vivai pubblici di ogni Regione, e le lettere pronte. L'Assistente li suggerisce quando c'entrano.

## Dagli assistenti AI (MCP)

`mcp/` contiene un server MCP senza dipendenze con 77 strumenti in sola lettura, che usano le regole e i dati degli strumenti del sito (da `valuta_prestazioni` a `scuole_comune`), più `search` e `fetch` per consultare le schede; l'elenco completo è in [mcp/LEGGIMI.md](mcp/LEGGIMI.md). Il nucleo è `mcp/nucleo.js` (i diciannove strumenti aggiunti a dicembre 2026 sono in `mcp/strumenti.js`); `mcp/server.js` lo espone su stdio (app desktop, riga di comando, editor), `mcp/http.js` via internet (connettori remoti; `render.yaml` per pubblicarlo su Render). `npm run estensione` prepara l'estensione per le app desktop, `dist/agenti-civici.mcpb`. Istruzioni per ogni app in [mcp/LEGGIMI.md](mcp/LEGGIMI.md).

## Controlli

```bash
npm test                                # 120 casi: date e calendario, dieci strumenti, misure regionali, assistente, sentinella, server MCP
node mi-spetta/scripts/controlla-link.mjs   # le fonti di Mi spetta rispondono
python3 scripts/aggiorna-indicepa.py        # aggiorna PEC di Prefetture ed enti (richiede openpyxl)
```

## Identità visiva

Carta #F5F1E8, inchiostro #17202E, filo rosso #C2362B (su fondo scuro #F06A55); titoli in Bricolage Grotesque, testo in Atkinson Hyperlegible. Ogni fonte ha accanto il suo «nodo» rosso. Il marchio è in `comune/marchio.svg`, le icone degli strumenti in `scripts/applica-marca.py`.

## Struttura

- `comune/`: codice condiviso (logica a tre valori, scadenze con festività italiane e sospensione feriale, questionari, stile). Si copia dentro ogni strumento con `npm run sincronizza`, così ogni strumento resta pubblicabile da solo.
- `mi-spetta/`, `faccio-ricorso/`, `chiedo-gli-atti/`: uno strumento per cartella, con `src/` (regole e dati), `web/` (interfaccia), `test/`.
- `assistente/`: il Polpo civico (strumenti per il modello, istruzioni, interfaccia della chat).
- `sentinella/`: controllo delle fonti; `scripts/sentinella.mjs` lo esegue.
- `mcp/`: server per gli assistenti AI.

## Misure regionali di Mi spetta

Le misure regionali sono in `mi-spetta/src/prestazioni/regionali/`, un file per Regione, verificate il 25/10/2026 sui siti ufficiali (rispettando robots.txt: dove il sito regionale lo vieta si sono usati enti strumentali, bollettini o gestori). Si valutano solo per chi indica la propria Regione. Sono escluse le borse universitarie, che dipendono dall'ateneo frequentato e non dalla residenza, e le misure chiuse senza una nuova edizione in vista. Trento usa l'ICEF al posto dell'ISEE. Molte misure passano da Comuni o Ambiti sociali con date proprie: lo strumento lo dice e rimanda all'avviso locale.

## Punti da ricontrollare

Oltre a quelli elencati in `mi-spetta/README.md`:

- **Multe.** Che aprire un verbale sul portale della Polizia di Stato equivalga alla notifica: lo strumento lo tratta così per prudenza. Proroga del termine per il Prefetto se cade di domenica o festivo: lo strumento non la considera. Le periodicità di taratura del nuovo decreto MIT dell'8/6/2026 (allegato pubblicato solo come immagine). La competenza delle Prefetture sarde per i comuni delle nuove province.
- **Reclami.** Il termine per chiedere la compensazione di un volo in Italia è incerto (Cassazione 4427/2024 esclude i 2 anni di Montreal ma non indica il termine): lo strumento consiglia di reclamare entro 6 mesi. Non è certo che la conciliazione ART sia obbligatoria anche per la sola compensazione. Il valore in euro dei DSP per i bagagli cambia ogni giorno. Il regolamento indennizzi AGCOM letto è quello della delibera 347/18/CONS. Le regole dell'ACF (Consob) non sono state lette perché il sito è dietro un controllo anti-bot.
- **Accesso agli atti.** Il termine per chiedere il riesame (30 giorni è l'indicazione della Funzione pubblica, non della legge). L'elenco aggiornato dei difensori civici regionali. Il sito foia.gov.it non risponde all'11/10/2026: si usano i moduli ANAC e le circolari su docs.italia.it.

## Licenza

Codice AGPL-3.0-or-later. Dati IndicePA con licenza CC BY 4.0. Mi spetta adatta il modello del simulatore francese Mes Aides / 1jeune1solution.


## Aggiornare i dati di bilancio e appalti

I file grezzi (alcuni gigabyte) stanno fuori dal repo, in `~/dati-civici/`. Si scaricano dai portali ufficiali (OpenBDAP «Rendiconto - Schemi di bilancio» e «Piano degli indicatori»; ANAC cig-AAAA, aggiudicazioni, aggiudicatari, partecipanti, varianti, stazioni appaltanti; ISTAT POSAS), poi:

```
python3 -I scripts/bilancio-bdap.py   # prima: serve anche agli appalti per riconoscere i Comuni
python3 -I scripts/appalti-anac.py
```
