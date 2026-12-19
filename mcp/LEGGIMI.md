# Il Polpo civico dentro il tuo assistente AI

Il server MCP mette le regole del Polpo civico a disposizione di un assistente AI. Così l'assistente risponde con importi, termini e PEC verificati sulle fonti ufficiali, invece che a memoria.

Strumenti (tutti in sola lettura, nessun dato salvato):

| Strumento | Cosa fa |
|---|---|
| `valuta_prestazioni` | Mi spetta: bonus e prestazioni nazionali e regionali, con importo, dati mancanti, come chiederle e fonte |
| `valuta_multa` | Faccio ricorso?: controllo della multa, scadenze, costi, Prefettura con PEC, testo del ricorso |
| `cerca_ente`, `prepara_accesso_atti` | Chiedo gli atti: ente pubblico con PEC, tipo di accesso, scadenze, richiesta e ricorsi |
| `valuta_reclamo` | Mi rimborsano?: voli, bagagli, treni, bollette, telefono, banche; importo, termini, lettera di messa in mora |
| `trova_pratica` | Navigatore dei servizi: cosa devo fare per… passi, documenti, costi, tempi e fonti delle pratiche più comuni |
| `prepara_segnalazione` | Segnalazioni urbane: chi deve intervenire su una buca, un lampione, rifiuti, barriere, con la PEC e la segnalazione pronta |
| `reclamo_pa` | Reclami alla PA: pratica ferma o disservizio, potere sostitutivo, difensore civico, termini e lettera |
| `raccolte_firme` | Raccolte firme in corso: firme online, obiettivo, scadenza, probabilità e link per firmare |
| `bilancio_comune` | Il bilancio del mio Comune: spesa, entrate e conti dal rendiconto ufficiale, con il confronto con i Comuni simili |
| `appalti_ente` | Red flag sugli appalti: segnali di rischio negli appalti di un ente pubblico, dai dati aperti ANAC |
| `garanzia_recesso` | Si è rotto o ci ho ripensato: garanzia legale, recesso di 14 giorni, lettera al venditore |
| `visita_nei_tempi` | La visita nei tempi: tempi massimi per classe di priorità e richiesta all'ASL |
| `e_una_truffa` | È una truffa?: segnali in SMS, email e chat, cosa fare subito e scadenze |
| `raccolta_rifiuti` | Chi raccoglie i rifiuti?: gestore, calendario, PEC del Comune e diritti di chi paga la TARI |
| `quando_pensione` | Quando vado in pensione: date di vecchiaia, anticipata e uscite per categorie |
| `calcola_imu` | Quanto pago di IMU: aliquote del Comune, esenzioni, acconto, saldo e righe dell'F24 |
| `confronta_bollette` | Bollette: le offerte di luce e gas del Portale Offerte più convenienti per il tuo consumo |
| `disdetta_contratto` | Disdire un contratto: preavvisi, costi di uscita, rinnovi taciti e lettera |
| `affitto_casa` | Affitto di casa: durata, disdetta e recesso, deposito, aggiornamento ISTAT e lettere |
| `condominio` | Il condominio: maggioranze, impugnazione in 30 giorni, documenti, amministratore |
| `progetti_pnrr_comune` | I progetti del PNRR nel mio Comune: valore, temi, stato e confronto con i Comuni simili |
| `dove_vanno_le_tasse` | Dove vanno le mie tasse: IRPEF e addizionali 2026 divise per funzioni della spesa |
| `chi_mi_rappresenta` | Chi mi rappresenta: Comune, Regione, Parlamento e Parlamento europeo, con PEC; senza liste né partiti |
| `detrazioni_lavori_casa` | Lavori in casa: detrazioni 2025-2027, tetti, rate e documenti |
| `disabilita_diritti` | Disabilità: riforma per provincia, prestazioni INPS 2026, permessi 104, auto |
| `cartella_esattoriale` | Una cartella o un avviso da pagare: termini, prescrizione, rate, lettere |
| `diritti_sanita` | Sanità: cartella clinica, Fascicolo sanitario, medico, reclami, DAT, cure nell'UE |
| `eredita` | Un'eredità: scadenze, quote, rinuncia, imposte e lettere |
| `come_si_vota` | Come si vota: tessera, fuori sede, estero, a domicilio, con accompagnatore |
| `diritti_lavoro` | Lavoro: licenziamento, dimissioni, contratti a termine, TFR, stipendi, Ispettorato |
| `problemi_banca` | Problemi con la banca: Arbitro Bancario Finanziario, conto di base, mutuo, Centrale dei rischi |
| `rischi_territorio` | I rischi del mio territorio: zona sismica, frane, alluvioni e vulcani del Comune |
| `scuole_comune` | Le scuole del mio Comune: agibilità, antincendio e collaudo degli edifici scolastici |
| `detrazioni_730` | Il 730 senza perdere soldi: le spese da detrarre, i tetti e la stima |
| `stima_isee` | Il mio ISEE: stima passo per passo, ISEE corrente, difformità, aiuti con soglia |
| `basta_telefonate` | Telefonate commerciali: Registro delle opposizioni, richiesta GDPR, reclamo al Garante |
| `incidente_stradale` | Incidente stradale: procedura, termini dell'assicurazione, prescrizione, IVASS e Arbitro Assicurativo |
| `costo_colf_badante` | Colf, badanti e baby sitter: minimi 2026, contributi, scadenze, agevolazioni |
| `calcola_naspi` | NASpI: requisiti, importo, durata, domanda entro 68 giorni |
| `comprare_casa_tasse` | Comprare casa: imposte con e senza prima casa, Fondo Consap, controlli |
| `bollo_rc_revisione` | Bollo per Regione, classe di merito e revisione dell'auto |
| `amministratore_sostegno` | Amministratore di sostegno: quando serve, giudice tutelare, costi e tempi |
| `universita_tasse_borse` | Università: tasse, no tax area, borse di studio, ricorsi |
| `calcola_reversibilita` | Pensione di reversibilità: chi ha diritto, percentuali, taglio per redditi |
| `fare_testamento` | Testamento: legittima, quota disponibile, forme |
| `infortunio_lavoro` | Infortunio sul lavoro e malattia professionale: scadenze, indennità INAIL, opposizione |
| `denuncia_querela` | Denuncia e querela: termini, dove, archiviazione; violenza e stalking |
| `cosa_possono_pignorare` | Pignoramento di stipendio, pensione, conto, casa: quanto resta |
| `dati_personali` | Dati personali (GDPR): diritti, termini, Garante |
| `scadenze_documenti` | Carta d'identità, passaporto e patente: scadenze e costi |
| `quanto_pago_tari` | TARI: costo per abitante del Comune, riduzioni, contestazioni |
| `separazione_divorzio` | Separazione e divorzio: strade, date, costi |
| `cambio_residenza` | Cambio di residenza: scadenze e chi avvisare |
| `calendario_nascita` | Nascita: maternità, paternità, congedo parentale |
| `valuta_mutuo` | Mutuo: rata, surroga, estinzione, Fondo prima casa, usura |
| `permesso_soggiorno_cittadinanza` | Permesso di soggiorno, ricongiungimento, cittadinanza |
| `conti_partita_iva` | Partita IVA forfettaria: imposta, contributi, netto |
| `patrocinio_spese_stato` | Patrocinio a spese dello Stato: soglia e istanza |
| `titolo_edilizio` | Permessi edilizi: CILA, SCIA, permesso di costruire |
| `valuta_debiti` | Sovraindebitamento: procedure del Codice della crisi, usura |
| `fondare_associazione` | Fondare un'associazione: forma, costi, RUNTS |
| `liti_vicini` | Liti con i vicini: distanze, mediazione, giudice |
| `concorsi_pubblici` | Concorsi pubblici: requisiti, accesso agli atti, ricorsi |
| `leggi_busta_paga` | Busta paga: dal lordo al netto, aumento, controllo delle voci |
| `tfr_o_fondo_pensione` | TFR in azienda o nel fondo pensione: termini, silenzio, confronto in euro |
| `malattia_lavoro` | Malattia: visite fiscali, indennità, comporto, malattie gravi |
| `genitore_non_autosufficiente` | Genitore non autosufficiente: aiuti a casa, retta RSA, Comune, figli |
| `iscrivere_figlio_scuola` | Iscrizioni a scuola e al nido, nulla osta, bonus nido |
| `identita_digitale` | SPID, CIE, PEC: quale serve, recupero, deleghe |
| `bolletta_acqua` | Bolletta dell'acqua: perdite, prescrizione, bonus, indennizzi |
| `valuta_credito` | Crediti non pagati: prescrizione, interessi, strada e costi |
| `lavori_fatti_male` | Lavori fatti male: termini, acconto, mediazione |
| `incidenti_stradali_comune` | Incidenti stradali del Comune e proventi delle multe (ISTAT, SIOPE) |
| `scheda_comune` | Per te: la scheda di un Comune con il dato che conta da ogni strumento e, con le risposte a fasce, gli aiuti probabili |
| `search`, `fetch` | Cerca e leggi le schede (prestazioni e strumenti), anche per le funzioni di ricerca approfondita |

## App desktop con estensioni MCP

**Con l'estensione (consigliato).** Scarica [agenti-civici.mcpb](https://github.com/casaleggiodavide-stack/agenti-civici/releases/latest/download/agenti-civici.mcpb) dall'ultima versione e aprilo con un doppio clic: l'app chiede conferma e la installa. Il formato MCPB contiene già tutto, non serve installare Node.

**A mano.** Nel file di configurazione MCP dell'app aggiungi:

```json
{
  "mcpServers": {
    "agenti-civici": {
      "command": "npx",
      "args": ["-y", "--package=github:casaleggiodavide-stack/agenti-civici", "agenti-civici-mcp"]
    }
  }
}
```

La stessa configurazione vale per gli assistenti da riga di comando e per gli editor (Cursor, VS Code, Windsurf): comando `npx` con gli stessi argomenti.

## Assistenti via internet

Gli assistenti che si collegano a un connettore remoto usano un server raggiungibile da internet. Il server è `mcp/http.js` (Streamable HTTP senza stato); `render.yaml` lo pubblica gratis su Render. Nelle impostazioni dei connettori dell'assistente si aggiunge un connettore personalizzato con l'indirizzo del server seguito da `/mcp` e autenticazione «Nessuna».

Indirizzo pubblico: da indicare qui dopo la pubblicazione su Render.

## Provarlo in locale

```bash
npm run mcp
```

```bash
npm run mcp-http
```

Il secondo risponde su `http://localhost:8080/mcp`. Per rifare l'estensione: `npm run estensione`, che scrive `dist/agenti-civici.mcpb`.

## Regole del server

- Importi, soglie e termini solo dai motori di regole; le fonti sono nelle risposte.
- Nome, codice fiscale, indirizzo e IBAN non si chiedono: i documenti hanno campi tra [ ] da completare a mano.
- Niente log delle domande, niente cookie, niente sessioni. Limite di 120 richieste al minuto per indirizzo.
- Non è un parere legale: decide sempre l'ente o il giudice.
