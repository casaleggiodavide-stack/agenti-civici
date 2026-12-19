# Farsi trovare e far tornare

Dal 19/12/2026 il sito ha sette pezzi che non sono strumenti: servono a farlo trovare, a far tornare le persone e a portarlo dove le persone vengono aiutate. Questa pagina dice cosa sono e come si tengono aggiornati.

| Pezzo | Dove | Si rigenera con |
|---|---|---|
| Vetrina: titolo per la ricerca, anteprima dei link, scheda per i motori, mappa del sito | `<!--vetrina-->` in ogni pagina, `sitemap.xml`, `sitemap-indice.xml`, `robots.txt`, `comune/vetrina/` | `python3 -I -B scripts/vetrina.py` (con `--immagini` rifà le anteprime) |
| Novità: cosa è cambiato, nelle regole e nel sito | `novita/`, `feed.xml` | `python3 -I -B scripts/novita.py` |
| Calendario del Polpo: le scadenze in abbonamento | `calendario/` (`*.ics`, uno per profilo) | `python3 -I -B scripts/calendario.py` |
| «E adesso?»: in fondo a ogni strumento, cosa serve dopo | `<!--adesso-->` in ogni strumento | `python3 -I -B scripts/adesso.py` |
| Pagina d'ingresso: «In questi giorni», bentornato, braccia richiudibili | `index.html` | `python3 -I -B scripts/casa-polpo.py` |
| Una pagina per Comune | `comuni/` (non è nel repository) | `node scripts/comuni.mjs`, lo fa il workflow «Pagine» |
| Il Palio del Polpo in classe, Per chi aiuta gli altri | `in-classe/`, `per-chi-aiuta/` | `python3 -I -B scripts/accoglienza.py` |

## L'ordine

Le novità e il calendario finiscono nella pagina d'ingresso, e la vetrina va scritta dopo tutto il resto:

```
python3 -I -B scripts/pagina.py        # lo stile comune delle pagine semplici
python3 -I -B scripts/calendario.py
python3 -I -B scripts/novita.py
python3 -I -B scripts/accoglienza.py
python3 -I -B scripts/casa-polpo.py
python3 -I -B scripts/menu.py
python3 -I -B scripts/adesso.py
python3 -I -B scripts/vetrina.py       # sempre per ultimo
npm test
```

Chi rigenera una pagina con un altro script (dossier, giochi, storie) deve rilanciare `vetrina.py`: `comune/test/vetrina.test.js` fallisce se una pagina resta senza vetrina.

## Aggiungere una novità

Una voce in cima a `novita/dati.json`: data, tipo (`regola`, `strumento`, `lettura`, `gioco`), titolo, testo, collegamenti. Una `regola` ha anche lo strumento, la norma e una `prova`: un pezzo del testo dello strumento da cui viene. Se lo strumento cambia e la prova non si trova più, lo script si ferma: così una novità non può dire una cosa diversa dallo strumento.

Quando la sentinella apre una segnalazione e una regola viene corretta, la correzione diventa una voce qui.

## Aggiungere una scadenza al calendario

Una voce in `calendario/dati/scadenze.json`, con la stessa regola della prova. Nel calendario entrano solo le date uguali per tutti. Quelle che dipendono dal Comune, dalla Regione o dalla pratica (TARI, bollo, bandi, ricorsi) restano negli strumenti, che le calcolano caso per caso.

Chi si abbona non lascia niente: il suo calendario scarica un file pubblico. Per questo una data sbagliata si corregge da sola in tutti i telefoni alla pubblicazione successiva, e per lo stesso motivo non si può sapere quanti sono gli abbonati.

A gennaio di ogni anno: aggiungere le scadenze dell'anno nuovo e togliere quelle passate da più di un anno.

## Le pagine dei Comuni

Usano `riquadri()` di `per-te/src/regole.js` con la domanda sulla famiglia saltata: gli stessi numeri e le stesse fonti di «Per te». Non stanno nel repository perché sono quasi ottomila e cambierebbero tutte a ogni aggiornamento dei dati: le scrive il workflow «Pagine», insieme a `sitemap-comuni.xml`. Per vederle in locale: `node scripts/comuni.mjs` (la cartella `comuni/` è ignorata da git).

## Quando ci sarà un dominio proprio

L'indirizzo del sito è scritto in due posti: `BASE` in `scripts/vetrina.py` (lo usano anche calendario, novità e locandina) e `BASE` in `scripts/comuni.mjs`. Cambiati quelli e rilanciati gli script, tutto il resto segue. Chi si è abbonato al calendario con il vecchio indirizzo continua a riceverlo finché il vecchio indirizzo resta in piedi.

Su `github.io` il file `robots.txt` non conta, perché i motori lo leggono solo alla radice del dominio: la mappa del sito va indicata a mano nella Search Console di Google (`sitemap-indice.xml`). Con un dominio proprio funziona da solo.

## Cosa non c'è, per scelta

Nessun conteggio delle visite e nessuna raccolta di indirizzi email: sono decisioni da prendere, non dimenticanze. Vedi i principi nel README.
