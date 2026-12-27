# La classifica condivisa dei giochi

I giochi di [Gioca con il Polpo](../giochi/) hanno una classifica comune a tutti i giocatori: **oggi** (la sfida del giorno, la stessa partita per tutti), **di sempre** (il miglior punteggio di ogni giocatore) e **regioni** (media dei migliori punteggi della sfida del giorno negli ultimi 7 giorni, solo per le regioni con almeno tre giocatori).

## Il Palio del Polpo

[Il Palio del Polpo](../giochi/palio/) è la classifica generale: otto discipline, una per braccio del Polpo, e un punteggio solo per tutti i giochi. Le regole stanno in `giochi/comune/ottiadi.js`, uguali per i giochi, la pagina e il servizio.

- **Ogni gioco vale da 0 a 100.** Il metro comune sono i titoli del gioco (`TITOLI` in `src/regole.js`): l'ultimo vale 100, gli altri dividono la scala in parti uguali. Conta la partita migliore. Bronzo da 50, argento da 75, oro a 100.
- **Il totale** è la somma: con 16 giochi, 1.600. Il giro è completo quando li hai finiti tutti, anche a zero punti.
- **Da un gioco all'altro.** A fine partita, accanto a «Gioca ancora», c'è il gioco successivo: prima una prova per ogni braccio, girando intorno al Polpo, poi i giochi mai provati, poi quello con più punti da guadagnare. Si può saltare un gioco anche dalla sua apertura (`prossima` in `ottiadi.js`).
- **L'edizione della settimana** riparte ogni lunedì (la prima è del 14/12/2026): per ogni disciplina vale la migliore sfida del giorno, al massimo 800 punti.
- **La classifica della compagnia** funziona senza servizio: un link porta nome inventato e voti, e chi lo apre ti aggiunge alla sua classifica, nel suo browser. Vale sulla fiducia.
- **La classifica di tutti** compare quando il servizio è acceso: `GET /classifica/generale`. Il totale lo calcola il servizio dalle partite che ha rigiocato; non si può mandare un totale.

## Quello che fa tornare (dal 25/12/2026)

Tutto nel browser, senza server: stanno in `giochi/comune/ottiadi.js` (regole) e `giochi/comune/premi.js` (righe e pulsanti).

- **Le prove di oggi.** Ogni giorno tre giochi, uguali per tutti (`giroDelGiorno`): in ognuno vale la sfida del giorno. Con sedici giochi e tre prove al giorno ogni gioco torna ogni cinque o sei giorni. Le prove fatte e i giorni di fila (`statoGiro`, `filaDelGiro`) si ricavano dalle sfide del giorno che il browser ricorda per tre settimane: non c'è un dato in più da salvare. Si vedono nella pagina dei giochi, nel Palio, nella pagina d'ingresso (bentornato), in apertura del gioco (la sfida del giorno passa davanti) e a fine partita, dove «Prossimo gioco» porta alla prova che manca.
- **La raccolta.** Ogni gioco ricorda che cosa hai imparato in tutte le partite (`archivio().raccogli`, `rigaRaccolta`): messaggi riconosciuti, trappole smascherate, scadenze al posto giusto. Il gioco passa a `preparaApertura` e a `chiudiPartita` `raccolta: { totale, cosa, valide, ids }`; `valide` sono gli id che esistono oggi, così una cosa tolta dal gioco non resta nel conto.
- **I sette giorni.** In apertura, un pallino per ogni giorno della settimana in cui hai fatto la sfida del giorno (`setteGiorni`).
- **Il prossimo titolo.** A fine partita, quanti punti mancano al titolo dopo (`prossimoTitolo`).
- **I quadratini.** Il testo da condividere finisce con una riga di quadratini (`striscia`): verde giusto, giallo a metà, rosso sbagliato. Racconta la partita senza svelare le risposte.
- **Chi torna trova i pulsanti.** Dalla terza partita le regole in apertura si chiudono dietro «Come si gioca».
- **Il promemoria.** `giochi/promemoria.ics`: un appuntamento che si ripete ogni sera, da aggiungere al proprio calendario.

## Il formato sta nel seme (dal 26/12/2026)

Tre giochi hanno più di un tipo di partita, e il tipo è scritto nel seme: così la sfida a un amico e la classifica rifanno la stessa partita senza altri dati.

- **Sindaco per un mandato.** Partita breve di quattro semestri (`turniDi`): la sfida del giorno (il seme è la data) e i semi che cominciano con `b-`. Parte da indicatori più bassi (`PARTENZA_BREVE`) e ogni semestre vale due volte e mezzo (`PESO_BREVE`), così i punti restano sulla scala del mandato intero e le soglie dei titoli sono le stesse. I due numeri vengono da partite simulate (un giocatore attento, uno a caso, uno che rinvia tutto): chi rinvia resta in fondo, chi gioca bene arriva un po' sotto il mandato intero, il titolo più alto resta al mandato. Le medaglie del mandato non si prendono nella partita breve, che ha la sua.
- **Cento euro di tasse.** Quattro partite (`VIAGGI`, `viaggioDi`): classica (nessun prefisso), Giro d'Europa (`e-`), Macchina del tempo (`t-`), Dentro le voci (`d-`). La sfida del giorno le fa girare, una al giorno. Nella Macchina del tempo le righe dell'Italia di oggi ci sono solo nella prima mano: una prova controlla che né dividere in parti uguali né copiare le righe arrivi al terzo titolo.
- **Il filo del labirinto.** Il seme comincia con l'id del percorso (c'era già). I percorsi nuovi si scrivono in `giochi/labirinto/dati/percorsi/<id>.json` e si aggiungono a `ORDINE` in `scripts/giochi-labirinto-dati.py` e ai nomi degli strumenti (`STRUMENTI` in `src/regole.js` e in `scripts/giochi-labirinto.py`). Ogni bivio deve stare già scritto nello strumento da cui viene: si rilegge la riga citata in `rif` prima di pubblicare.

## Polpopoli (dal 27/12/2026)

`giochi/polpopoli/`: il paese disegnato di «Sindaco per un mandato». È il primo gioco con un motore grafico.

- **Le regole** stanno in `src/paese.js` e usano i conti di Sindaco come sono (`chiudi`, `prova`): i punti dei conti di un mandato sono identici a quelli di Sindaco con lo stesso seme. In più: la pianta (14 × 10 caselle, quattro quartieri), dove cade ogni richiesta (`LUOGHI`: un quartiere fisso, «scelta», «tutti» o niente), la cura dei quartieri (sale con quello che paghi lì, scende di `CALO` a semestre), i punti dei quartieri (`PER_QUARTIERE` a semestre per ogni quartiere almeno a 45, e a fine mandato `FINALE_QUARTIERI` × la cura del quartiere messo peggio). Una richiesta nuova di Sindaco va aggiunta a `LUOGHI`: una prova lo controlla.
- **Il tempo.** `disponibili`: due semestri il primo giorno, poi uno per ogni giorno passato dall'inizio del mandato; i giorni saltati non si perdono. Con `#subito` nell'indirizzo si gioca tutto di fila (classe, prove).
- **Il salvataggio** (`polpo-polpopoli` nel browser) sono i semi e le mosse dei mandati: il paese si rifà rigiocandole (`daSalvataggio`), e sta in un codice da copiare su un altro dispositivo (`codice`, `daCodice`). `polpo-polpopoli-stato` è un riassunto per le altre pagine («il paese ti aspetta» in home e nella pagina dei giochi).
- **Il mandato dopo** eredita le opere finite e la cura dei quartieri, avvicinata alla media; i conti ripartono da un bilancio nuovo.
- **Il motore** è Phaser 3.90 (`vendor/phaser.min.js`, licenza MIT in `vendor/LICENSE-phaser.md`, preso dal pacchetto npm `phaser@3.90.0`, file `dist/phaser-arcade-physics.min.js`): sta nel repository, si carica solo in quella pagina e non chiama nessuno. `web/scena.js` disegna soltanto, da una «vista» che gli passa `web/gioco.js`; case, strade e persone sono figure disegnate nel codice, senza immagini. Le decisioni si prendono con pulsanti veri sotto la mappa: si gioca anche senza vedere il disegno.
- **Non è nel Palio** né fra le prove del giorno: i suoi conti sono quelli di Sindaco, e conterebbero due volte.
- **Taratura.** Con i giocatori finti (attento, a caso, uno che rinvia tutto; quartiere scelto in modo equo, sempre il centro, a caso): chi rinvia tutto resta sotto i 110 punti, chi cura solo il centro prende una sessantina di punti in meno di chi cura tutti e lascia due quartieri sotto 40.

## Allerta: la piena (dal 27/12/2026)

`giochi/piena/`: la versione viva di «Allerta: cosa fai adesso?», con lo stesso motore di Polpopoli (`giochi/polpopoli/vendor/`, un file solo per tutti e due).

- **Le regole di comportamento** sono quelle di `giochi/allerta/src/scenari.js`, già lette sulle pagine della Protezione Civile: qui non se ne aggiungono. Una prova controlla che ogni idea sia dal verso giusto della sua regola. Un'idea nuova si aggiunge a `IDEE` solo se la sua regola c'è già.
- **L'acqua non è un modello idraulico**, e la pagina lo dice: sale con una curva fissa e copre una casella quando ne raggiunge la quota (`QUOTE`, `quotaDi`). La cantina sta un gradino sotto, il piano di sopra resta all'asciutto.
- **Il tempo** va a passi fissi di un decimo di secondo: la partita dipende solo dal seme e dai comandi, e si rifà (`rigioca`, `punteggio`). Si ferma da sola se la scheda va in secondo piano. «Più tempo per decidere» allunga tutto di metà, ed è già acceso per chi ha chiesto meno movimento.
- **«Stacco la luce»** è giusta con la casa asciutta e sbagliata con l'acqua dentro: è l'unica idea che cambia verso.
- **Fuori dal Palio**, come Polpopoli: le regole sono le stesse di Allerta, e conterebbero due volte.
- **Taratura.** Chi non fa niente e chi ferma tutti restano a zero; chi fa salire tutti senza ascoltare nessuno resta sotto il secondo titolo; chi decide bene salva sempre tutte e otto le persone.

**Le strategie pigre.** Prima di cambiare i punti di un gioco conviene provarlo con tre giocatori finti sugli stessi semi: uno che non fa niente, uno a caso, uno attento. Chi non fa niente non deve arrivare a un titolo, e chi gioca a caso deve restare ben sotto chi gioca bene.

**Un gioco nuovo** va aggiunto in fondo a `GIOCHI` in `giochi/comune/ottiadi.js`, con il suo braccio e le soglie dei titoli (l'ordine è quello dei link della compagnia): il massimo, la pagina e il servizio si adeguano. L'ultimo titolo dev'essere alla portata di chi gioca bene, altrimenti i 100 punti non li prende nessuno. Un test controlla soglie, nomi e braccia.

**Il nome.** Dal 19/12/2026 si chiama «Il Palio del Polpo»: una gara fra le otto braccia, con una parola che in Italia tutti conoscono. Per qualche ora si è chiamato «Le Ottiadi del cittadino»: nel codice restano i nomi vecchi (`ottiadi.js`, le chiavi `polpo-ottiadi-…` nel browser), così i punti già fatti non si perdono, e i cartellini con `#ottiadi=` si leggono ancora. Il vecchio indirizzo `giochi/ottiadi/` rimanda a `giochi/palio/`. Prima di stampare il nome fuori dal sito va fatta la stessa verifica dei marchi prevista per «il Polpo civico». Non usare «Olimpiadi», anelli, fiamme o motto: l'art. 5-bis del DL 16/2020 riserva le espressioni dei Giochi olimpici al CIO, al CONI e a chi è autorizzato per iscritto.

## Cosa si manda e cosa no

- Si entra **solo se lo scegli**, a fine partita. Si può uscire quando si vuole: «Esci dalla classifica» cancella il giocatore da tutte le classifiche.
- Il **nome è inventato** (una creatura del mare, un aggettivo e un numero, per esempio «Seppia Saggia 27»): non si può scrivere un nome libero, quindi niente nomi veri, offese o dati personali da moderare.
- La **regione** è facoltativa e si sceglie da un elenco.
- Il browser crea un **codice casuale del giocatore** (24 caratteri) che resta nel browser e serve a tenere un solo punteggio per persona. Non viene mai mostrato.
- Insieme ai punti vanno le **mosse della partita**: il servizio rigioca la partita con le stesse regole del browser (`classifica/src/verifica.js`) e calcola i punti da sé. Un punteggio inventato non entra.
- **Nessun indirizzo IP salvato**, niente cookie, niente email. I limiti contro gli abusi (richieste al minuto) stanno solo in memoria.
- Le classifiche del giorno si cancellano dopo 60 giorni.

## Come è fatta

- `classifica/src/api.js`: le regole del servizio, uguali ovunque.
- `classifica/worker.js`: il servizio su Cloudflare Workers con il database D1 (piano gratuito: 100.000 richieste al giorno).
- `classifica/server.js`: lo stesso servizio su Node senza dipendenze (SQLite), per le prove in locale: `PORT=8089 node classifica/server.js`, poi nel browser su localhost `localStorage.setItem('polpo-classifica-url', 'http://localhost:8089')`.
- `giochi/comune/classifica.js`: la parte nel browser. Finché `INDIRIZZO` è vuoto, la classifica non compare.

## Pubblicazione (una volta sola)

1. Creare un account gratuito su Cloudflare.
2. Creare un token API (My Profile > API Tokens > Create Token > «Edit Cloudflare Workers», aggiungendo il permesso D1: Edit) e copiare l'Account ID.
3. Nel repository GitHub, Settings > Secrets and variables > Actions: aggiungere `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
4. Avviare il workflow «Classifica» (Actions > Classifica > Run workflow). Crea il database, le tabelle e pubblica il servizio su `https://polpo-classifica.<sottodominio>.workers.dev`.
5. Scrivere quell'indirizzo in `INDIRIZZO` in `giochi/comune/classifica.js`.

Dopo, il workflow ripubblica il servizio da solo ogni volta che cambiano le regole dei giochi.
