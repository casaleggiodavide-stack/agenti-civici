# «Raccontalo al Polpo»: lo sportello della home

Progetto del 6/12/2026, fatto lo stesso giorno per tutti i 35 strumenti: il codice è in `sportello/` (contratto in `sportello/LEGGIMI.md`) e in `<strumento>/src/sportello.js`. Il primo prototipo, non pubblicato, è `docs/sportello/prototipo.html`.

## L'idea in una riga

Scrivi il problema come lo diresti a un amico. Mentre scrivi, il Polpo ti mostra cosa ha capito. Quando premi Invio ti fa al massimo due o tre domande con i bottoni, ti dice subito la cosa che conta (una scadenza, un motivo di ricorso, un importo, con la fonte) e ti apre lo strumento giusto con le risposte già scritte.

## Perché

Oggi «Chiedi al Polpo» sceglie lo strumento dalle parole e si ferma lì. Chi arriva deve poi rifare da capo il questionario, e chi non sa nemmeno cosa cercare non ha una strada. Lo sportello tiene quello che hai già detto e ti porta fino al primo risultato utile prima ancora di aprire lo strumento.

## I cinque momenti

| Momento | Cosa vedi | Perché funziona |
|---|---|---|
| 1. Scrivi | Un campo grande. Il testo d'esempio si scrive da solo («mi è arrivata una multa dopo quattro mesi…»). Gli esempi, se li tocchi, si scrivono lettera per lettera. | Mostra che si può scrivere come si parla. Con gli esempi si vede il meccanismo. |
| 2. Il Polpo capisce mentre scrivi | Sotto il testo compaiono i gettoni: lo strumento (in rosso), poi Bari, 2 agosto, 175 €, autovelox. Gli occhi del Polpo si girano verso il testo. Ogni gettone si toglie con la ×. | È l'effetto. Senza premere niente vedi che sei stato capito, e se il Polpo sbaglia lo correggi subito. |
| 3. Due domande, non venti | Un riassunto in una riga («Una multa per eccesso di velocità a Bari, da 175 €») e «Ho già scritto 5 risposte». Poi una domanda alla volta, solo tra quelle che cambiano l'esito, con i bottoni: Oggi, Ieri, Altro giorno, Non lo so. Una barra sottile mostra quanto manca. | Il questionario completo resta nello strumento. Qui servono solo i dati da cui dipende la prima risposta. |
| 4. La scoperta | Uno, due o tre riquadri colorati: verde per un diritto («Ti è arrivata 125 giorni dopo: oltre i 90 la multa si può annullare»), giallo per l'attenzione («Se paghi entro il 10 dicembre hai lo sconto, ma rinunci al ricorso»), neutro per l'informazione. Ogni riquadro ha la sua norma sotto. | La persona riceve qualcosa di concreto prima di aprire lo strumento: è il motivo per tornare. |
| 5. La porta | Un solo bottone rosso: «Apri Faccio ricorso? · 5 risposte già scritte». Accanto, «Non è questo». | Lo strumento si apre con le risposte già scritte ed evidenziate, e un avviso le fa controllare. |

## Quando non sai da dove partire

Accanto agli esempi c'è «Non so da dove partire». Si apre la stessa conversazione, ma è il Polpo a chiedere: sei porte grandi, ognuna con una riga sotto.

- Mi è arrivato qualcosa da pagare
- Ho subito un torto
- Voglio sapere cosa mi spetta
- È successa una cosa e non so cosa fare
- Un ufficio non mi risponde
- Qualcosa non va dove abito

Poi un secondo livello («Più precisamente?») e da lì le stesse domande con i bottoni del momento 3. Le porte compaiono anche quando il Polpo non capisce il testo, insieme a «Raccontalo in chat» (l'assistente AI, solo se lo scegli).

## Principi

- **Nessuna AI per capire.** Sono regole scritte: leggono date («ieri», «il 2 agosto», «tre settimane fa»), importi, ore di ritardo, velocità, Comuni, vie, numeri di volo, parentele («mio padre»). Per questo il Polpo capisce mentre scrivi, funziona senza rete e non manda il testo da nessuna parte. L'assistente AI resta un passo in più, solo se lo chiedi.
- **Le scoperte vengono dai motori degli strumenti.** Nel prototipo i calcoli sono scritti a mano. Nella versione vera ogni scoperta chiama la funzione dello strumento (`valuta` di Faccio ricorso?, `valutaLavoro`, `valutaEredita`…) e ne prende le prime voci: niente regole copiate.
- **Mai dati personali.** Il lettore non estrae nome, codice fiscale, indirizzo di casa, IBAN o telefono. Se la persona li scrive, li ignora. Passa solo i dati del caso (date, importi, Comune, tipo di multa).
- **Le risposte passano nella memoria del telefono, mai nell'indirizzo della pagina.** Si usa `sessionStorage`, con la chiave `polpo-passaggio-v1`: `{ strumento, risposte, scritto_il }`. Scade dopo 15 minuti.
- **Ogni deduzione si vede e si può togliere.** Niente che il Polpo abbia capito resta nascosto. I gettoni della risposta sono gli stessi che ritrovi evidenziati nello strumento.
- **Lo sportello non dà verdetti.** «Si può annullare», «di solito», «possibile compensazione»: il verdetto lo dà lo strumento, che fa tutti i controlli.

## Come si costruisce

1. **`comune/capisci.js`**: i lettori comuni, cioè funzioni pure con i loro test.
   - Date in italiano: assolute, relative e «fa».
   - Importi, ore, velocità e vie.
   - Comuni dall'elenco completo `per-te/dati/comuni.json`, caricato al primo tasto.
   - Voli con i codici IATA già presenti in Mi rimborsano?
   - Parentele.
2. **`<strumento>/src/sportello.js`**, un file per strumento, accanto alle sue regole. Contiene:
   - `parole`: sostituisce `PAROLE` di `casa-polpo.py`, con una sola fonte.
   - `leggi(testo)`: restituisce le risposte con gli `id` delle DOMANDE dello strumento.
   - `decisive`: gli `id` delle domande da fare con i bottoni, in ordine. Testi e opzioni vengono dalle DOMANDE.
   - `scoperte(risposte)`: chiama il motore dello strumento e restituisce al massimo 3 voci `{ tono, testo, fonte }`.
3. **Il passaggio in `comune/modulo.js`.** All'apertura, se c'è un passaggio fresco per la sua chiave, `creaModulo` compila le risposte vuote senza toccare quelle già scritte.
   - Segna i campi compilati con `data-dal-polpo`: un alone rosso che sparisce quando li tocchi.
   - Mostra l'avviso «Ho scritto 5 risposte da quello che mi hai raccontato: controllale».
   - Per «Per te» il passaggio scrive Comune e famiglia nel profilo.
4. **La home.** Lo sportello prende il posto del campo «Chiedi al Polpo», nello stesso punto, accanto al titolo.
   - Su computer la conversazione si apre sotto il campo e il Polpo a destra gira sul braccio dello strumento (`polpoMostra`, che già esiste).
   - Su telefono, dopo «Vai», la conversazione occupa lo schermo e il campo resta in basso, come in una chat.
5. **Test.** Un file con 200 frasi vere, ognuna con lo strumento e i gettoni attesi. Obiettivo: lo strumento giusto almeno 9 volte su 10. Le frasi sbagliate restano nel file come casi da correggere.

## In che ordine

| Fase | Cosa | Stima di lavoro dell'assistente AI |
|---|---|---|
| 1 | Lettori comuni, passaggio nei moduli, sportello in home con 8 strumenti: multe, voli e treni e bollette, aiuti e Per te, lavoro, eredità, segnalazioni, disdette, cartelle | 250-350 mila token, 2-3 ore |
| 2 | Gli altri 27 strumenti, con la sola apertura (parole e Comune) dove non c'è un questionario | 150-200 mila token, 1,5-2 ore |
| 3 | Le 200 frasi di prova e la verifica su telefono, tema chiaro e scuro, lettore dello schermo | 60-80 mila token, 40-60 minuti |

## Da decidere

- **Il nome sul campo.** Nel prototipo è «Raccontalo al Polpo»: invita a raccontare più di «Chiedi al Polpo», che fa pensare a una domanda sola.
- **L'assistente AI come uscita.** Il prototipo lo propone solo con «Non è questo» e quando il Polpo non capisce. Si potrebbe proporlo anche dopo la scoperta, per chi vuole parlarne.
