"""La pagina d'ingresso: il banco dello scrivano. Il Polpo sta dietro al banco, davanti c'è un foglio
dove scrivere con parole proprie (lo sportello, sportello/web/sportello.js) e le braccia porgono sei
biglietti per chi non sa da dove partire. Sotto: l'indice delle otto braccia con i loro strumenti
(dove arrivano i collegamenti ../#braccio-N), «Dimmi dove abiti» e le letture.
Sostituisce tutto quello che sta tra <!--casa--> e <!--/casa-->, e scrive le regole CSS tra /*casa*/ e /*/casa*/.
Uso: python3 -I scripts/casa-polpo.py
"""
import html
import json
import math
import os
import re

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (lato, mestiere, spiegazione, icona, [(nome, link)])
BRACCIA = [
    ('burocrazia', 'Fa i conti dei tuoi diritti', 'Quali bonus e aiuti ti spettano, il tuo ISEE, la NASpI, la busta paga, la malattia, il 730 senza perdere soldi, quando vai in pensione, il TFR, la reversibilità, un genitore da assistere, i congedi per un figlio, la disabilità, la colf o la badante, la casa da comprare e il mutuo, l\'IMU e la TARI, la partita IVA, il bollo dell\'auto, l\'università, i lavori in casa e la bolletta.',
     'M17 7.5 A6.2 6.2 0 1 0 17 16.5 M5 10.5 H13 M5 13.5 H13', [('Mi spetta', 'mi-spetta/'), ('Il mio ISEE', 'isee/'), ('NASpI: quanto e per quanto', 'naspi/'), ('Leggo la mia busta paga', 'busta-paga/'), ('Malattia: visite fiscali e stipendio', 'malattia/'), ('Il 730 senza perdere soldi', 'dichiarazione/'), ('Quando vado in pensione?', 'pensione/'), ('Pensione di reversibilità', 'reversibilita/'), ('TFR: in azienda o nel fondo pensione', 'fondo-pensione/'), ('Aspetto un bambino: congedi e aiuti', 'nascita/'), ('Disabilità: permessi e agevolazioni', 'disabilita/'), ('Un genitore non autosufficiente: casa o RSA', 'rsa/'), ('Quanto pago di IMU?', 'imu/'), ('Quanto pago di TARI', 'tari/'), ('Lavori in casa: quanto detrai', 'lavori-casa/'), ('Quanto risparmi in bolletta?', 'bollette/'), ('Mi rimborsano?', 'mi-rimborsano/'), ('Colf, badanti e baby sitter', 'colf-badanti/'), ('Comprare casa: tasse e controlli', 'comprare-casa/'), ('Il mio mutuo', 'mutuo/'), ('Aprire la partita IVA: quanto pago', 'partita-iva/'), ('Bollo, RC e revisione dell\'auto', 'auto/'), ('Università: tasse e borse di studio', 'universita/')]),
    ('burocrazia', 'Scrive le lettere', 'Il ricorso contro la multa, la risposta a una cartella, la richiesta a chi ti deve dei soldi, la richiesta di documenti, il reclamo all\'ufficio che non risponde, la disdetta di un abbonamento, lo stop alle telefonate commerciali, la richiesta dei tuoi dati personali, il ricorso per l\'amministratore di sostegno, la domanda per l\'avvocato pagato dallo Stato, la traccia del testamento.',
     'M5 19 L9 18 L19 8 L16 5 L6 15 Z M14 7 L17 10', [('Faccio ricorso?', 'faccio-ricorso/'), ('Una cartella o un avviso da pagare', 'cartelle/'), ('Mi devono dei soldi', 'crediti/'), ('Chiedo gli atti', 'chiedo-gli-atti/'), ('Reclami alla PA', 'reclami-pa/'), ('Disdici un abbonamento', 'disdette/'), ('Basta telefonate e pubblicità', 'telemarketing/'), ('Amministratore di sostegno', 'amministratore-sostegno/'), ('I miei dati personali', 'privacy/'), ("L'avvocato pagato dallo Stato", 'patrocinio/'), ('Fare testamento', 'testamento/')]),
    ('burocrazia', 'Trova la strada', 'Cosa fare per una pratica, SPID e CIE, i documenti che scadono, la scuola e il nido dei figli, il trasloco, il permesso di soggiorno, la separazione, il permesso per i lavori, un\'associazione da fondare, i concorsi pubblici, la visita nei tempi, cosa fare dopo un lutto, come si vota.',
     'M12 3 V21 M12 5 H17.5 L20 7.5 L17.5 10 H12 M12 12 H6.5 L4 14.5 L6.5 17 H12', [('Navigatore dei servizi', 'navigatore/'), ('SPID, CIE e PEC: quale mi serve', 'identita-digitale/'), ("Carta d'identità, passaporto e patente", 'documenti/'), ('Cambio di residenza: chi avvisare', 'residenza/'), ('Iscrivere i figli a scuola e al nido', 'iscrizioni/'), ('Permesso di soggiorno e cittadinanza', 'soggiorno/'), ('Separazione e divorzio', 'separazione/'), ('Che permesso serve per i lavori', 'permessi-edilizi/'), ("Fondare un'associazione", 'associazione/'), ('Concorsi pubblici', 'concorsi/'), ('La visita nei tempi', 'liste-attesa/'), ('Sanità: i tuoi diritti', 'sanita/'), ('Un\'eredità: cosa fare e entro quando', 'eredita/'), ('Come si vota', 'voto/')]),
    ('burocrazia', 'Ti difende', 'Garanzia e recesso, i lavori fatti male, la bolletta dell\'acqua, il messaggio sospetto, la denuncia, l\'incidente stradale e l\'infortunio sul lavoro, i tuoi diritti sul lavoro, con la banca, quando i debiti sono troppi o arriva un pignoramento, in affitto, in condominio e con i vicini.',
     'M12 3 L19 6 V11 C19 16 15.5 19 12 21 C8.5 19 5 16 5 11 V6 Z M9 12 L11 14 L15 10', [('Si è rotto o ci ho ripensato', 'garanzia/'), ('Ditte e artigiani: lavori fatti male', 'lavori-fatti-male/'), ('È una truffa?', 'truffe/'), ('Denuncia e querela', 'denuncia/'), ('Incidente stradale e assicurazione', 'incidente/'), ('Infortunio sul lavoro e malattia professionale', 'infortunio/'), ('Lavoro: i tuoi diritti', 'lavoro/'), ('Problemi con la banca', 'banca/'), ("La bolletta dell'acqua", 'acqua/'), ('Troppi debiti: come uscirne', 'debiti/'), ('Cosa possono pignorarmi', 'pignoramento/'), ('Affitto: i tuoi diritti', 'affitto/'), ('Condominio: i tuoi diritti', 'condominio/'), ('Liti con i vicini', 'vicini/')]),
    ('vita', 'Legge i conti del Comune', 'Come spende il tuo Comune, voce per voce, i progetti del PNRR dove abiti, dove finiscono le tue tasse.',
     'M4 20 H20 M7 20 V13 M11 20 V8 M15 20 V11 M19 20 V5', [('Il bilancio del mio Comune', 'bilancio-comune/'), ('I fondi europei nel mio Comune', 'progetti-comune/'), ('Dove finiscono le mie tasse', 'tasse/')]),
    ('vita', 'Controlla gli appalti', 'I segnali d\'allarme negli appalti pubblici, con i dati ufficiali.',
     'M10.5 4 A6.5 6.5 0 1 0 10.5 17 A6.5 6.5 0 1 0 10.5 4 Z M15.5 15.5 L20 20', [('Red flag sugli appalti', 'appalti/')]),
    ('vita', 'Ti porta a firmare', 'Referendum e leggi di iniziativa popolare aperti, con il link per firmare; chi ti rappresenta, dal Comune all\'Europa.',
     'M5 4 H15 L19 8 V20 H5 Z M8 13 L11 16 L16 10', [('Raccolte firme in corso', 'raccolte-firme/'), ('Chi ti rappresenta', 'eletti/')]),
    ('vita', 'Si prende cura dei luoghi', 'La buca in strada, gli incidenti stradali, chi raccoglie i rifiuti, i rischi di frane, alluvioni e terremoti, la sicurezza delle scuole, gli alberi, i fiumi.',
     'M12 20 V11 M12 13 C12 8 8.5 6 5 6 C5 10 8 13 12 13 M12 11 C12 7 15 5 19 5 C19 9 16 11 12 11', [('Segnalazioni urbane', 'segnalazioni/'), ('Le strade del mio Comune sono sicure?', 'strade/'), ('Chi raccoglie i rifiuti?', 'raccolta/'), ('I rischi del mio territorio', 'rischi/'), ('Le scuole del mio Comune', 'scuole/'), ('Alberi per il futuro', 'alberi/'), ('Fiumi Puliti', 'https://www.fiumipuliti.it/')]),
]
LATI = {'burocrazia': 'Davanti alla burocrazia', 'vita': 'Dentro la vita pubblica'}

# Le letture del Polpo: i dossier di «Il Polpo legge per te» (cartella, titolo, sommario, braccio accanto a cui stanno).
# È la fonte unica: scripts/dossier.py la usa per la sua pagina d'ingresso.
LETTURE = [
    ('legge/manovra/', 'La manovra letta dal Polpo', '59 misure lette una per una: per chi sono, quanto valgono, cosa può ancora cambiare in Parlamento e chi è favorevole o contrario.', 4),
    ('legge/interrogazioni/', 'Le domande senza risposta', '25.821 interrogazioni di questa legislatura: tolto il question time, il Governo ha risposto a meno di una su quattro. Ministero per Ministero, tema per tema.', 5),
    ('legge/antitrust/', 'Le trappole sanzionate', '157 decisioni e 198 milioni di multe dal 2024, lette nei testi integrali: quindici trucchi che tornano sempre e come riconoscerli, prima del Black Friday.', 3),
    ('legge/accessi/', 'Cosa chiedono gli italiani alla PA', '9.821 richieste a 17 enti: il 39% delle richieste FOIA è respinto o accolto solo in parte. Cosa si chiede e perché si dice no.', 1),
]
STORIE = ('storie/', 'Le storie del Polpo', 'Quello che il Polpo trova nei dati pubblici: appalti senza gara, bilanci dei Comuni, diritti di chi compra e viaggia.')

# I giochi: cartella, titolo, sommario, braccio. Le pagine le scrive scripts/giochi.py.
OTTIADI = ('giochi/palio/', 'Il Palio del Polpo', 'Otto discipline, una per braccio del Polpo: la classifica generale di tutti i giochi.')
GIOCHI_CASA = [
    ('giochi/differenzia/', 'Il Polpo differenzia', 'Il gioco della raccolta differenziata: lancia ogni rifiuto nel bidone giusto. Sai dove va il cartone della pizza?', 7),
    ('giochi/truffa/', 'Truffa o no?', 'SMS, WhatsApp, email e telefonate da smistare in pochi secondi: truffa o affidabile? Poi il perché.', 3),
    ('giochi/carrello/', 'Il carrello del Black Friday', 'Tre negozi online con le trappole che l\'Antitrust ha multato: compra il regalo senza pagare un euro in più.', 3),
    ('giochi/indovina-comune/', 'Indovina il Comune', 'Ogni giorno un Comune misterioso: sei tentativi, e a ogni errore un indizio vero dai suoi conti.', 4),
    ('giochi/piu-o-meno/', 'Più o meno', 'Due contratti pubblici veri: quale è costato di più? Dalla mensa scolastica alle luminarie.', 5),
    ('giochi/labirinto/', 'Il filo del labirinto', 'Una pratica da chiudere in un labirinto di bivi: ogni strada sbagliata costa giorni.', 2),
    ('giochi/sindaco/', 'Sindaco per un mandato', 'Dieci semestri alla guida di un Comune inventato: asilo, buche, piscina, luminarie. Scegli cosa pagare e con quali soldi, con le regole vere dei bilanci.', 4),
    ('giochi/polpopoli/', 'Polpopoli', 'Un paese disegnato che governi un semestre al giorno: quattro quartieri, due richieste per volta e le regole vere dei bilanci. Torni domani e lo trovi cambiato.', 4),
    ('giochi/sportello-aperto/', 'Sportello aperto', 'Il Polpo tiene aperto da solo un ufficio con sei sportelli: manda ognuno al posto giusto, dai il documento che serve e scopri quando non serve niente.', 2),
    ('giochi/clausola/', 'Scritto in piccolo', 'Cinque contratti da leggere con la lente: cerchia in rosso le clausole che non valgono prima che la penna arrivi alla firma.', 3),
    ('giochi/scadenze/', 'Entro quando?', 'Multe, acquisti, licenziamenti, bollette: appendi ogni busta al filo del tempo, nel punto della sua scadenza, prima che cada.', 1),
    ('giochi/cento-euro/', 'Cento euro di tasse', 'Cento monete e otto vasi: versa 100 € di spesa pubblica dove pensi che vadano, poi il Polpo svela i numeri veri. Con i dati Eurostat.', 4),
    ('giochi/grafico-bugiardo/', 'Il grafico bugiardo', 'I dati sono veri, ma il disegno mente: tocca il trucco, raddrizza il grafico con un dito e guarda la storia cambiare.', 4),
    ('giochi/allerta/', 'Allerta: cosa fai adesso?', 'Una casa in sezione, quattro emergenze e gente piena di idee: ferma quelle sbagliate e porta tutti al sicuro, con le regole della Protezione Civile.', 7),
    ('giochi/piena/', 'Allerta: la piena', 'Il fiume sale e otto vicini hanno un\'idea a testa: ferma quelle sbagliate, lascia fare quelle giuste, porta tutti all\'asciutto. Con le regole della Protezione Civile.', 7),
    ('giochi/controcorrente/', 'Controcorrente', 'Risali un fiume a bracciate, dalla foce alla sorgente: raccogli rifiuti con otto braccia, schiva gli scarichi e porta i pesci oltre le briglie.', 7),
    ('giochi/spoglio/', 'Notte di spoglio', 'Sei scrutatore: apri le schede e lanciale nella pila giusta. Valida, nulla, bianca o da portare al presidente? Poi il verbale deve quadrare.', 6),
    ('giochi/contatore/', 'Non far saltare il contatore', 'Una casa, un contatore da 3 kW e una giornata che corre: accendi, sposta e spegni prima che salti la luce. Alla fine, la bolletta.', 0),
]


def letture_di(k):
    return [(t, h) for h, t, _, b in LETTURE if b == k]


def giochi_di(k):
    return [(t, h) for h, t, _, b in GIOCHI_CASA if b == k]

# «Chiedi al Polpo»: le parole che portano a uno strumento (minuscolo, senza accenti).
# Funziona tutto nel browser: niente viene mandato da nessuna parte.
PAROLE = [
    ('giochi/palio/', ['palio', 'palio del polpo', 'ottiadi', 'olimpiadi del cittadino', 'classifica generale', 'classifica dei giochi', 'tutti i giochi']),
    ('giochi/sindaco/', ['gioco sindaco', 'fare il sindaco', 'disavanzo', 'pareggio di bilancio', 'fine mandato']),
    ('giochi/polpopoli/', ['polpopoli', 'gioco del paese', 'governare un paese', 'costruire un paese']),
    ('giochi/sportello-aperto/', ['sportello aperto', 'gioco dello sportello', 'gioco della fila']),
    ('giochi/clausola/', ['clausola', 'clausole', 'vessatori', 'scritto in piccolo', 'postilla']),
    ('giochi/scadenze/', ['gioco delle scadenze', 'entro quando gioco']),
    ('giochi/cento-euro/', ['cento euro', '100 euro di tasse', 'gioco delle tasse']),
    ('giochi/grafico-bugiardo/', ['grafico', 'grafici', 'statistiche']),
    ('giochi/allerta/', ['gioco allerta', 'cosa fare se arriva il terremoto', 'cosa fare in un alluvione', 'kit di emergenza']),
    ('giochi/piena/', ['gioco piena', 'gioco alluvione', 'il fiume sale', 'piena del fiume']),
    ('giochi/controcorrente/', ['controcorrente', 'gioco del fiume', 'risalire il fiume']),
    ('giochi/spoglio/', ['scrutatore', 'spoglio', 'scheda nulla', 'scheda bianca']),
    ('giochi/contatore/', ['gioco del contatore', 'salta la luce', 'stand-by']),
    ('faccio-ricorso/', ['multa', 'multe', 'verbale', 'autovelox', 'contravvenzion', 'ztl', 'semaforo', 'divieto di sosta', 'strisce blu', 'ricorso', 'tutor', 'eccesso di velocita']),
    ('mi-spetta/', ['bonus', 'assegno', 'isee', 'aiuto', 'aiuti', 'sussidi', 'pensione', 'reddito', 'contribut', 'agevolazion', 'esenzion', 'ticket', 'figli', 'bambino', 'maternita', 'disoccupa', 'invalidita', 'mi spetta', 'diritto a']),
    ('mi-rimborsano/', ['volo', 'aereo', 'ritardo', 'cancellat', 'bagaglio', 'valigia', 'treno', 'bolletta', 'conguaglio', 'telefon', 'internet', 'fibra', 'banca', 'addebito', 'rimborso', 'rimborsare', 'compensazione']),
    ('chiedo-gli-atti/', ['documenti', 'documento', 'atti ', 'accesso agli atti', 'foia', 'quanto ha speso', 'delibera', 'determina', 'trasparenza', 'copia di', 'consulenze']),
    ('reclami-pa/', ['non risponde', 'non mi rispond', 'reclamo', 'reclamare', 'sportello', 'difensore civico', 'silenzio', 'ufficio pubblico']),
    ('navigatore/', ['residenza', "carta d'identita", 'carta di identita', 'passaporto', 'patente', 'spid', 'certificato', 'anagrafe', 'come si fa', 'pratica', 'permesso di soggiorno', 'cittadinanza', 'cambio di', 'iscriver', 'a quale ufficio']),
    ('liste-attesa/', ['visita', 'esame', 'esami', 'prenotazion', 'prenotare', 'cup', 'specialist', "lista d'attesa", "liste d'attesa", 'impegnativa', 'ricetta', 'risonanza', 'ecografia', 'tac']),
    ('garanzia/', ['garanzia', 'rotto', 'rotta', 'guasto', 'difettos', 'non funziona', 'reso', 'recesso', 'restituire', 'ripensato', 'comprato', 'acquisto']),
    ('truffe/', ['truffa', 'truffe', 'sms', 'messaggio strano', 'link', 'phishing', 'mail sospetta', 'pacco', 'ciao mamma', 'falso', 'clonat', 'bonifico', 'investimento', 'crypto', 'sospett', 'strano', 'strana', 'whatsapp', 'codice otp', 'mi chiedono il codice', 'vinto']),
    ('bilancio-comune/', ['bilancio', 'spende il comune', 'come spende', 'spesa del comune', 'conti del comune', 'debito del comune', 'tasse comunali']),
    ('appalti/', ['appalto', 'appalti', 'gara', 'affidamento', 'lavori pubblici', 'ditta']),
    ('raccolte-firme/', ['firma', 'firmare', 'referendum', 'legge popolare', 'legge di iniziativa', 'petizione', 'raccolta firme']),
    ('segnalazioni/', ['buca', 'buche', 'strada', 'marciapiede', 'lampion', 'illuminazione', 'rifiuti', 'spazzatura', 'degrado', 'graffiti', 'segnalare', 'segnalazione', 'semaforo rotto']),
    ('alberi/', ['albero', 'alberi', 'piantare', 'bosco']),
    ('https://www.fiumipuliti.it/', ['fiume', 'fiumi', 'torrente', 'acqua inquinata']),
    ('giochi/carrello/', ['carrello', 'negozio online', 'sconto vero', 'sconti veri', 'shopping', 'casella spuntata', 'caselle spuntate']),
    ('giochi/truffa/', ['gioco delle truffe', 'allenarmi', 'sfida', 'riconoscere le truffe', 'imparare a riconoscere']),
    ('raccolta/', ['quando passa', 'calendario della raccolta', 'calendario raccolta', 'giorni della raccolta', 'raccolta dei rifiuti', 'raccolta rifiuti', 'chi raccoglie', 'porta a porta', 'ingombranti', 'spazzatura', 'immondizia', 'netturbin', 'gestore dei rifiuti', 'gestore rifiuti', 'bidone rotto', 'non hanno ritirato', 'non passano']),
    ('giochi/differenzia/', ['differenziata', 'dove si butta', 'dove butto', 'dove va buttat', 'in quale bidone', 'quale bidone', 'riciclo', 'riciclare', 'cartone della pizza', 'secco', 'umido']),
    ('pensione/', ['pensione', 'quando vado in pensione', 'andare in pensione', 'pensione anticipata', 'pensione di vecchiaia', 'quota 41', 'quota 103', 'opzione donna', 'ape sociale', 'precoci', 'lavori usuranti', 'lavori gravosi', 'finestra mobile', 'speranza di vita', 'anni di contributi']),
    ('imu/', ['imu', 'seconda casa', 'rendita catastale', 'aliquota imu', 'acconto imu', 'saldo imu', 'f24 imu', 'casa in comodato', 'area edificabile', 'terreno agricolo', 'capannone']),
    ('bollette/', ['cambiare fornitore', 'offerte luce', 'offerte gas', 'offerta luce', 'offerta gas', 'mercato libero', 'risparmiare in bolletta', 'risparmio bolletta', 'bolletta cara', 'kwh', 'smc', 'prezzo fisso', 'prezzo variabile', 'portale offerte', 'bolletta della luce', 'bolletta del gas', 'fornitore di luce', 'fornitore del gas']),
    ('disdette/', ['disdire', 'disdetta', 'abbonamento', 'palestra', 'tacito rinnovo', 'rinnovo automatico', 'penale', 'costi di disattivazione', 'operatore telefonico', 'pay tv', 'streaming', 'rc auto', 'polizza', 'recedere dal contratto']),
    ('affitto/', ['affitto', 'inquilino', 'proprietario di casa', 'locatore', 'deposito cauzionale', 'cauzione', 'canone', 'aumento istat', 'cedolare secca', 'contratto non registrato', 'sfratto', 'morosita', 'disdetta affitto', 'lasciare la casa']),
    ('condominio/', ['condominio', 'assemblea condominiale', 'amministratore di condominio', 'delibera condominiale', 'impugnare la delibera', 'millesimi', 'spese condominiali', 'lastrico solare', 'ascensore', 'rendiconto condominiale', 'condomino']),
    ('progetti-comune/', ['pnrr', 'fondi europei', 'next generation', 'progetti del comune', 'cantiere', 'opere pubbliche', 'cup ', 'soggetto attuatore', 'italia domani', 'coesione', 'finanziamenti europei']),
    ('tasse/', ['dove finiscono le tasse', 'dove vanno le tasse', 'dove vanno le mie tasse', 'le mie tasse', 'spesa pubblica', 'addizionale regionale', 'addizionale comunale', 'debito pubblico', 'deficit', 'quanto pago di irpef', 'cuneo fiscale', 'aliquote irpef']),
    ('eletti/', ['chi mi rappresenta', 'chi ti rappresenta', 'sindaco', 'consiglio comunale', 'consigliere', 'giunta', 'assessore', 'deputato', 'senatore', 'europarlamentare', 'eurodeputato', 'presidente della regione', 'quando si vota', 'commissario prefettizio', 'collegio elettorale']),
    ('giochi/indovina-comune/', ['indovina il comune', 'indovina', 'quiz comuni', 'gioco comuni', 'gioco dei comuni', 'comune misterioso', 'geografia', 'capoluoghi']),
    ('giochi/piu-o-meno/', ['piu o meno', 'quanto costa', 'quanto e costato', 'gioco appalti', 'gioco dei contratti', 'contratti pubblici', 'luminarie', 'mensa scolastica']),
    ('giochi/labirinto/', ['labirinto', 'filo di arianna', 'bivio', 'vicolo cieco', 'gioco della burocrazia', 'gioco delle pratiche']),
    ('lavori-casa/', ['bonus ristrutturazione', 'ristrutturazione', 'detrazione 50', 'detrazione 36', 'ecobonus', 'bonus mobili', 'sismabonus', 'caldaia', 'infissi', 'cappotto', 'pompa di calore', 'fotovoltaico', 'bonifico parlante', 'enea', 'lavori in casa']),
    ('disabilita/', ['legge 104', 'permessi 104', 'invalidita civile', 'accompagnamento', 'congedo straordinario', 'caregiver', 'pensione di inabilita', 'assegno di invalidita', 'indennita di frequenza', 'iva 4', 'contrassegno disabili', 'cude', 'sostegno scolastico', 'disabile', 'disabilita']),
    ('sanita/', ['cartella clinica', 'documentazione sanitaria', 'fascicolo sanitario', 'fse', 'medico di famiglia', 'pediatra', 'cambiare medico', 'reclamo asl', 'urp', 'malasanita', 'danno da cure', 'testamento biologico', 'consenso informato', 'tessera europea']),
    ('cartelle/', ['cartella esattoriale', 'cartella', 'agenzia delle entrate riscossione', 'avviso di addebito', 'avviso di accertamento', 'ingiunzione', 'prescrizione', 'rateizzazione', 'rottamazione', 'sospensione legale', 'sgravio', 'bollo auto non pagato', 'fermo amministrativo', 'pignoramento', 'equitalia']),
    ('eredita/', ['eredita', 'successione', 'dichiarazione di successione', 'rinuncia all eredita', 'rinunciare all eredita', 'beneficio d inventario', 'testamento', 'legittima', 'erede', 'eredi', 'imposta di successione', 'voltura', 'morto mio padre', 'morta mia madre', 'lutto']),
    ('voto/', ['votare', 'come si vota', 'tessera elettorale', 'seggio', 'sezione elettorale', 'fuori sede', 'voto fuori sede', 'aire', 'voto per corrispondenza', 'voto a domicilio', 'liste aggiunte', 'ufficio elettorale', 'quorum']),
    ('lavoro/', ['licenziamento', 'licenziato', 'licenziata', 'impugnare il licenziamento', 'dimissioni', 'dimettermi', 'preavviso', 'contratto a termine', 'tfr', 'stipendio non pagato', 'non mi pagano', 'ferie', 'busta paga', 'contestazione disciplinare', 'ispettorato del lavoro']),
    ('banca/', ['problemi con la banca', 'la mia banca', 'banca', 'reclamo banca', 'arbitro bancario', 'abf', 'conto di base', 'conto corrente', 'cambiare banca', 'surroga', 'mutuo', 'estinzione anticipata', 'sospensione rate', 'fondo gasparrini', 'modifica unilaterale', 'centrale dei rischi', 'crif']),
    ('rischi/', ['terremoto', 'sismico', 'zona sismica', 'frana', 'frane', 'alluvione', 'alluvioni', 'rischio idrogeologico', 'protezione civile', 'piano di protezione civile', 'it alert', 'zona rossa', 'vesuvio', 'campi flegrei', 'io non rischio']),
    ('scuole/', ['scuola', 'scuole', 'edificio scolastico', 'agibilita', 'antincendio', 'prevenzione incendi', 'collaudo statico', 'sicurezza delle scuole', 'codice meccanografico', 'scuola sicura']),
    ('legge/manovra/', ['manovra', 'legge di bilancio', 'finanziaria', 'irpef', 'cedolare secca', 'forfettario', 'flat tax']),
    ('legge/interrogazioni/', ['interrogazion', 'interpellanz', 'parlamentar', 'il governo non risponde', 'il ministero non risponde']),
    ('legge/antitrust/', ['black friday', 'antitrust', 'pratica scorretta', 'pratiche scorrette', 'finto sconto', 'sconto falso', 'abbonamento', 'disdetta', 'disdire', 'costi nascosti', 'recensioni false', 'greenwashing']),
    ('legge/accessi/', ['registro degli accessi', 'foia negato', 'accesso negato', 'mi hanno negato', 'hanno rifiutato']),
]


def link(nome, href, classe=''):
    c = f' class="{classe}"' if classe else ''
    if href.startswith('http'):
        return f'<a{c} href="{href}" target="_blank" rel="noopener">{nome}</a>'
    return f'<a{c} href="{href}" data-strumento="{href.strip("/")}">{nome}</a>'


TESTA = ('<g class="testa"><path class="t-corpo" d="M-82 34 C-104 -96 104 -96 82 34 C64 64 -64 64 -82 34 Z"/>'
         '<circle class="t-lente" cx="-26" cy="-6" r="22"/><circle class="t-lente" cx="26" cy="-6" r="22"/><path class="t-lente" d="M-4 -6 H4"/>'
         '<circle class="t-occhio" cx="-26" cy="-4" r="7"/><circle class="t-occhio" cx="26" cy="-4" r="7"/>'
         '<path class="t-bocca" d="M-12 30 Q0 38 12 30"/></g>')


def polpo_mini(attivo=None, fisso=False, classe='logo-polpo', etichetta=''):
    """Il Polpo in piccolo, lo stesso disegno della giostra: il braccio `attivo` è rosso e indica
    a destra (verso il titolo). fisso=True: colori scritti nel disegno, per l'icona del browser."""
    if fisso:
        c = dict(arto='#8A93A3', st='#F5F1E8', st_bordo='#8A93A3', ic='#17202E', rosso='#F06A55', corpo='#F5F1E8', ink='#17202E')
    pezzi = []
    for j in range(8):
        ang = ((j - attivo) if attivo is not None else j) * 45
        on = j == attivo
        if fisso:
            ac = c['rosso'] if on else c['arto']
            sf, sb = (c['rosso'], c['rosso']) if on else (c['st'], c['st_bordo'])
            arto = f'<path d="M70 0 C112 -42 140 40 182 0" fill="none" stroke="{ac}" stroke-width="34" stroke-linecap="round"/>'
            st = f'<circle r="58" fill="{sf}" stroke="{sb}" stroke-width="8"/>'
            ic = f'<path transform="rotate({-ang}) scale(2.6) translate(-12 -12)" d="{BRACCIA[j][3]}" fill="none" stroke="{c["ic"]}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
        else:
            cl = ' pm-attivo' if on else ''
            arto = '<path class="pm-arto" d="M70 0 C112 -42 140 40 182 0"/>'
            st = '<circle class="pm-st" r="58"/>'
            ic = f'<path class="pm-ic" transform="rotate({-ang}) scale(2.6) translate(-12 -12)" d="{BRACCIA[j][3]}"/>'
            arto = arto.replace('class="pm-arto"', f'class="pm-arto{cl}"'); st = st.replace('class="pm-st"', f'class="pm-st{cl}"'); ic = ic.replace('class="pm-ic"', f'class="pm-ic{cl}"')
        pezzi.append(f'<g transform="rotate({ang})">{arto}<g transform="translate(226 0)">{st}{ic}</g></g>')
    if fisso:
        testa = (f'<g transform="scale(1.25)"><path d="M-82 34 C-104 -96 104 -96 82 34 C64 64 -64 64 -82 34 Z" fill="{c["corpo"]}" stroke="{c["ink"]}" stroke-width="6"/>'
                 f'<circle cx="-26" cy="-6" r="22" fill="none" stroke="{c["ink"]}" stroke-width="6"/><circle cx="26" cy="-6" r="22" fill="none" stroke="{c["ink"]}" stroke-width="6"/>'
                 f'<path d="M-4 -6 H4" stroke="{c["ink"]}" stroke-width="6"/><circle cx="-26" cy="-4" r="8" fill="{c["ink"]}"/><circle cx="26" cy="-4" r="8" fill="{c["ink"]}"/></g>')
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-300 -300 600 600"><rect x="-300" y="-300" width="600" height="600" rx="130" fill="#17202E"/>'
                f'<g transform="scale(0.9)">{"".join(pezzi)}{testa}</g></svg>\n')
    testa = ('<g class="pm-testa" transform="scale(1.25)"><path class="pm-corpo" d="M-82 34 C-104 -96 104 -96 82 34 C64 64 -64 64 -82 34 Z"/>'
             '<circle class="pm-lente" cx="-26" cy="-6" r="22"/><circle class="pm-lente" cx="26" cy="-6" r="22"/><path class="pm-lente" d="M-4 -6 H4"/>'
             '<circle class="pm-occhio" cx="-26" cy="-4" r="8"/><circle class="pm-occhio" cx="26" cy="-4" r="8"/></g>')
    aria = f'role="img" aria-label="{etichetta}"' if etichetta else 'aria-hidden="true"'
    return f'<svg class="{classe}" viewBox="-300 -300 600 600" {aria}>{"".join(pezzi)}{testa}</svg>'


# Le sei porte: i biglietti che le braccia porgono sotto il foglio. Stesso ordine di GUIDA in
# sportello/web/sportello.js, che apre la conversazione dalla porta toccata.
PORTE = [
    ('Mi è arrivato qualcosa da pagare', 'multa, cartella, bolletta'),
    ('Ho subito un torto', 'volo, lavoro, banca, acquisti'),
    ('Voglio sapere cosa mi spetta', 'bonus, pensione, disabilità'),
    ('È successa una cosa e non so cosa fare', 'un lutto, una pratica, la salute'),
    ('Un ufficio non mi risponde', 'pratiche ferme, documenti negati'),
    ('Voglio capire dove abito', 'il Comune, le strade, il voto'),
]


def griglia():
    out = []
    for k, (lato, mestiere, spiega, icona, strumenti) in enumerate(BRACCIA):
        n = len(strumenti)
        out.append(f'<li class="braccio-riga" id="braccio-{k + 1}"><svg class="br-icona" viewBox="0 0 24 24" aria-hidden="true"><path d="{icona}"/></svg>'
                   f'<details class="br-apri"><summary><h3>{mestiere}</h3><span class="br-conto">{n} {"strumento" if n == 1 else "strumenti"}</span></summary>'
                   f'<p>{"".join(link(nome, h) for nome, h in strumenti)}</p></details></li>')
    return ''.join(out)


# Sul computer le braccia sono tutte aperte; sul telefono si aprono con un tocco, e quella da cui si arriva è già aperta.
APRI_BRACCIA = '''<script>
    (() => {
      const tutte = [...document.querySelectorAll('.br-apri')], largo = matchMedia('(min-width: 761px)');
      const sistema = () => {
        const qui = document.getElementById(location.hash.slice(1));
        tutte.forEach((d) => { if (largo.matches || (qui && qui.contains(d))) d.open = true; });
      };
      sistema(); largo.addEventListener('change', sistema); addEventListener('hashchange', sistema);
      tutte.forEach((d) => d.querySelector('summary').addEventListener('click', (e) => { if (largo.matches) e.preventDefault(); }));
    })();
    </script>'''


def oggi():
    """«In questi giorni»: le prossime scadenze del calendario e le ultime novità. Il browser sceglie le tre scadenze
    più vicine a oggi; senza script restano le prime tre scritte qui."""
    import datetime
    cal = json.load(open(os.path.join(REPO, 'calendario', 'prossime.json'), encoding='utf-8'))
    nov = json.load(open(os.path.join(REPO, 'novita', 'ultime.json'), encoding='utf-8'))
    mesi = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
    righe = []
    for x in cal['scadenze']:
        a, m, g = x['giorno'].split('-')
        righe.append(f'<li data-giorno="{x.get("fine") or x["giorno"]}"><a href="{x["strumento"]}/"><span class="oggi-data"><b>{int(g)}</b>{mesi[int(m) - 1]} {a}</span>'
                     f'<span class="oggi-testo">{html.escape(x["titolo"])}</span></a></li>')
    novita = ''.join(f'<li><a href="{html.escape(v["href"])}"><span class="oggi-tipo">{html.escape(v["etichetta"])}</span><span class="oggi-testo">{html.escape(v["titolo"])}</span></a></li>'
                     for v in [v for v in nov['voci'] if v['tipo'] in ('regola', 'lettura')][:2] + [v for v in nov['voci'] if v['tipo'] == 'strumento'][:1])
    return f'''<section class="oggi" aria-labelledby="t-oggi">
    <p class="bentornato" hidden></p>
    <div class="oggi-colonne">
      <div>
        <h2 id="t-oggi">In questi giorni</h2>
        <ol class="oggi-scadenze">{''.join(righe)}</ol>
        <p class="oggi-coda"><a href="calendario/">Mettile nel calendario del telefono</a></p>
      </div>
      <div>
        <h2>Cosa è cambiato</h2>
        <ul class="oggi-novita">{novita}</ul>
        <p class="oggi-coda"><a href="novita/">Tutte le novità</a></p>
      </div>
    </div>
    <script>
    /* Le tre scadenze più vicine a oggi; a chi torna, la sua scheda e i suoi punti. Tutto resta nel browser. */
    (() => {{
      const s = document.currentScript.parentElement;
      const oggi = new Date().toLocaleDateString('sv-SE', {{ timeZone: 'Europe/Rome' }});
      let viste = 0;
      s.querySelectorAll('.oggi-scadenze li').forEach((li) => {{ const mostra = li.dataset.giorno >= oggi && viste < 3; if (mostra) viste++; li.hidden = !mostra; li.classList.add('scelta'); }});
      const riga = s.querySelector('.bentornato');
      const aggiungi = (testo, href) => {{ const a = document.createElement('a'); a.href = href; a.textContent = testo; riga.append(a); riga.hidden = false; }};
      try {{
        const p = JSON.parse(localStorage.getItem('polpo-profilo-v1') || '{{}}');
        if (p && p.nome) aggiungi('La tua scheda di ' + p.nome, 'per-te/');
      }} catch {{ /* niente */ }}
      try {{ // Polpopoli: il paese ti aspetta se oggi c'è un semestre da giocare (due il primo giorno, poi uno al giorno)
        const x = JSON.parse(localStorage.getItem('polpo-polpopoli-stato') || 'null');
        if (x && x.giocati < x.turni) {{
          const giorni = Math.max(0, Math.round((Date.parse(oggi) - Date.parse(x.inizio)) / 864e5) || 0), n = Math.min(x.turni, x.subito + giorni) - x.giocati;
          if (n > 0) aggiungi(x.nome + ' ti aspetta: ' + (n === 1 ? 'un semestre' : n + ' semestri'), 'giochi/polpopoli/');
        }}
      }} catch {{ /* niente */ }}
      import('./giochi/comune/ottiadi.js').then((o) => {{
        const t = o.totale(o.daBrowser(localStorage).record);
        if (!t.giocati) return;
        aggiungi('Palio: ' + t.punti.toLocaleString('it-IT') + ' punti', 'giochi/palio/');
        // le tre prove di oggi: se ne manca una si va lì, altrimenti alla prossima prova del Palio
        const cosa = o.daBrowser(localStorage), giro = o.statoGiro(cosa.giornate, oggi);
        const p = giro.prossima || o.prossima(t, localStorage.getItem('polpo-ottiadi-ultimo'));
        if (giro.prossima) aggiungi('Prove di oggi: ' + giro.fatte + ' su ' + giro.quante + ', manca ' + p.nome, 'giochi/' + p.id + '/');
        else if (p) aggiungi((giro.completo ? 'Prove di oggi fatte. ' : '') + 'Prossima prova: ' + p.nome, 'giochi/' + p.id + '/');
      }}).catch(() => {{ /* niente */ }});
    }})();
    </script>
  </section>'''


def letture():
    righe = ''.join(f'<li><a href="{h}"><b>{t}</b><span>{d}</span></a></li>' for h, t, d, b in LETTURE)
    h, t, d = STORIE
    righe += f'<li><a href="{h}"><b>{t}</b><span>{d}</span></a></li>'
    giochi = ''.join(link(t, h) for h, t, d, b in GIOCHI_CASA)
    return f'''<section class="letture" aria-labelledby="t-letture">
    <div class="sez-testa"><h2 id="t-letture">Il Polpo legge per te</h2><p>Migliaia di documenti pubblici che nessuno legge per intero, riassunti con le fonti: ogni frase rimanda al documento da cui viene.</p></div>
    <ul class="letture-righe">{righe}</ul>
    <p class="letture-coda"><a href="legge/">Tutti i dossier</a></p>
    <p class="giochi-riga"><b>E per imparare giocando</b><span class="ottiadi-riga">Tu di braccia ne hai due. Le altre sei si allenano: {link(OTTIADI[1], OTTIADI[0])}, otto discipline e un punteggio solo per tutti i giochi.</span>{giochi}</p>
  </section>'''


SEGNAPOSTO = ['mi è arrivata una multa dopo quattro mesi…', 'il volo era in ritardo di cinque ore…', 'non mi pagano lo stipendio da due mesi…', "davanti a casa c'è una buca…", 'mi è arrivato un SMS strano dalla banca…', "abito a Matera, cosa c'è per me?"]


def sportello_dati():
    """Per lo sportello: il braccio di ogni strumento e le letture da proporre se nessuno strumento c'entra."""
    braccia = {}
    for k, b in enumerate(BRACCIA):
        for _, h in b[4]:
            if not h.startswith('http'):
                braccia.setdefault(h.strip('/'), [k, b[1]])
    letture = [[t, h, ps] for h, ps in PAROLE for (hh, t, _, _b) in LETTURE + [(*OTTIADI, None)] + GIOCHI_CASA if hh == h]
    return json.dumps({'braccia': braccia, 'letture': letture, 'segnaposto': SEGNAPOSTO}, ensure_ascii=False).replace('</', '<\\/')


ARTO = 'fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"'


def arto(d, classe=''):
    """Un braccio: il tratto pieno e sopra la fila di ventose."""
    c = f' class="{classe}"' if classe else ''
    return f'<g{c}><path class="arto" d="{d}" {ARTO}/><path class="ventose" d="{d}" {ARTO}/></g>'


def polpo_banco():
    """Il Polpo dietro al banco: la testa spunta sopra il foglio, due braccia riposano sul bordo."""
    testa = ('<path class="pb-corpo" d="M-82 40 C-104 -96 104 -96 82 40 Z"/>'
             '<circle class="pb-lente" cx="-26" cy="-8" r="22"/><circle class="pb-lente" cx="26" cy="-8" r="22"/><path class="pb-lente" d="M-4 -8 H4"/>'
             '<g class="pb-pupille"><circle class="pb-occhio" cx="-26" cy="-6" r="8"/><circle class="pb-occhio" cx="26" cy="-6" r="8"/></g>'
             '<path class="pb-bocca" d="M-13 24 Q0 33 13 24"/>')
    lungo = arto('M-64 26 C-120 4 -150 44 -200 24 S-290 6 -340 26', 'arto-lungo arto-sx') + arto('M64 26 C120 4 150 44 200 24 S290 6 340 26', 'arto-lungo arto-dx')
    corto = arto('M-64 26 C-96 8 -118 40 -150 24', 'arto-corto arto-sx') + arto('M64 26 C96 8 118 40 150 24', 'arto-corto arto-dx')
    return (f'<svg class="polpo-banco" viewBox="-360 -70 720 110" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
            f'<g class="pb-su">{lungo}{corto}{gesti_dietro()}<g class="pb-testa">{testa}</g>{gesto_occhiali()}</g></svg>')


def gesto(nome, lato, braccio, oggetto='', fermo='', apri=0):
    """Un gesto a sorpresa: un braccio in più che esce da dietro la testa, con in punta l'attrezzo del mestiere.
    `apri` lo inclina verso l'esterno, perché l'attrezzo stia di fianco alla testa e non sopra il testo."""
    dentro = f'{arto(braccio)}{oggetto}'
    if apri:
        dentro = f'<g transform="rotate({apri if lato == "dx" else -apri} {56 if lato == "dx" else -56} 24)">{dentro}</g>'
    return f'<g class="pb-gesto g-{nome} g-{lato}"><g class="pb-mossa">{dentro}</g>{fermo}</g>'


def gesti_dietro():
    """Ogni tanto il Polpo fa una cosa inattesa: saluta, timbra, scrive, guarda con la lente, porge una lettera, alza lo scudo."""
    su_sx, su_dx = 'M-56 24 C-100 36 -150 12 -150 -22', 'M56 24 C100 36 150 12 150 -22'
    return ''.join([
        gesto('saluta', 'dx', 'M56 24 C100 36 156 10 146 -30 S172 -64 184 -44', apri=20),
        gesto('timbra', 'sx', 'M-56 24 C-90 -34 -150 -52 -160 -18',
              '<path class="pb-ogg" d="M-167 -16 h14 v15 h-14 Z"/><path class="pb-ogg pb-rosso" d="M-177 -1 h34 v10 h-34 Z"/>',
              '<g class="pb-segno"><circle class="pb-ogg pb-rosso" cx="-214" cy="-34" r="13"/><path class="pb-tratto pb-chiaro" d="M-221 -34 l5 5 l9 -11"/></g>'),
        gesto('scrive', 'dx', 'M56 24 C96 38 132 8 164 -18', '',
              '<g transform="rotate(7 198 -20)"><path class="pb-ogg" d="M172 -56 h52 v70 h-52 Z"/>'
              '<path class="pb-tratto pb-riga" pathLength="1" d="M181 -40 h34"/><path class="pb-tratto pb-riga r2" pathLength="1" d="M181 -26 h34"/>'
              '<path class="pb-tratto pb-riga r3" pathLength="1" d="M181 -12 h34"/><path class="pb-tratto pb-riga r4" pathLength="1" d="M181 2 h20"/></g>'),
        gesto('lente', 'sx', su_sx, '<circle class="pb-ogg pb-vetro" cx="-150" cy="-46" r="21"/><path class="pb-tratto" d="M-160 -52 q4 -8 12 -8"/>', apri=24),
        gesto('lettera', 'dx', su_dx, '<path class="pb-ogg" d="M122 -62 h56 v38 h-56 Z"/><path class="pb-tratto" d="M122 -62 l28 21 l28 -21"/><circle class="pb-rosso" cx="150" cy="-40" r="5"/>', apri=24),
        gesto('scudo', 'sx', su_sx, '<path class="pb-ogg pb-rosso" d="M-150 -72 l23 8 v15 c0 15 -10 24 -23 30 c-13 -6 -23 -15 -23 -30 v-15 Z"/><path class="pb-tratto pb-chiaro" d="M-160 -46 l7 7 l13 -15"/>', apri=24),
    ])


def gesto_occhiali():
    """Davanti alla testa: un braccio che si sistema gli occhiali."""
    return gesto('occhiali', 'davanti', 'M-72 30 C-122 26 -124 -32 -56 -18')


def braccia_sotto():
    """Le braccia che escono da sotto il foglio e porgono i biglietti: un disegno per 6, 3 e 2 colonne."""
    sei = ''.join(arto(f'M{600 + (i - 2.5) * 120:.0f} 0 C{600 + (i - 2.5) * 120 + (30 if i % 2 else -30):.0f} 55 {100 + 200 * i + (-36 if i % 2 else 36):.0f} 40 {100 + 200 * i} 100') for i in range(6))
    tre = ''.join(arto(f'M{600 + (i - 1) * 150} 0 C{600 + (i - 1) * 150} 9 {200 + 400 * i} 5 {200 + 400 * i} 14 S{200 + 400 * i + 14} 42 {200 + 400 * i} 58 S{200 + 400 * i - 14} 86 {200 + 400 * i} 100') for i in range(3))
    due = ''.join(arto(f'M{480 + 240 * i} 0 C{480 + 240 * i} 6 {300 + 600 * i} 4 {300 + 600 * i} 9 S{300 + 600 * i + 16} 30 {300 + 600 * i} 44 S{300 + 600 * i - 16} 62 {300 + 600 * i} 76 S{300 + 600 * i + 16} 92 {300 + 600 * i} 100') for i in range(2))
    svg = lambda cl, corpo: f'<svg class="braccia-sotto {cl}" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">{corpo}</svg>'
    return svg('bs-6', sei) + svg('bs-3', tre) + svg('bs-2', due)


def banco():
    biglietti = ''.join(f'<li style="--i:{i}"><button type="button" class="biglietto" data-sportello-porta="{i}"><b>{t}</b><span>{n}</span></button></li>' for i, (t, n) in enumerate(PORTE))
    return f'''<section class="banco" aria-labelledby="t-banco">
      <link rel="stylesheet" href="sportello/web/sportello.css">
      <h1 id="t-banco">Come posso aiutarti come cittadino?</h1>
      <p class="banco-promessa">Ti faccio due o tre domande, ti dico la cosa che conta e ti apro lo strumento giusto, già compilato.</p>
      {polpo_banco()}
      <form class="sp-form" id="sportello-form" action="navigatore/" novalidate>
        <label class="sp-solo-lettori" for="sportello-testo">Raccontalo al Polpo</label>
        <textarea id="sportello-testo" name="q" rows="2" placeholder="Scrivi con parole tue, come lo diresti a un amico" aria-describedby="sportello-spiega" enterkeyhint="send" autocomplete="off"></textarea>
        <div class="sp-capito" id="sportello-capito"></div>
        <div class="sp-barra-form">
          <span class="sp-privato" id="sportello-spiega">Lo leggo qui, sul tuo dispositivo: non parte niente.</span>
          <button class="sp-invia" id="sportello-invia" type="submit" data-vuoto>Vai</button>
        </div>
      </form>
      <div class="banco-sotto">
        {braccia_sotto()}
        <h2 class="sp-solo-lettori" id="t-porte">Oppure scegli da qui</h2>
        <ul class="biglietti" aria-labelledby="t-porte">{biglietti}</ul>
      </div>
      <section class="sportello-filo" id="sportello-filo" aria-live="polite" aria-label="Conversazione con il Polpo" hidden></section>
      <script>
      /* Il Polpo segue con gli occhi il puntatore (o il dito), finché non guarda il foglio. */
      (() => {{
        const p = document.querySelector('.polpo-banco');
        if (!p || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        let in_attesa = false;
        addEventListener('pointermove', (e) => {{
          if (in_attesa) return;
          in_attesa = true;
          requestAnimationFrame(() => {{
            in_attesa = false;
            const r = p.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .55), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220);
            p.style.setProperty('--gx', (dx / d * 7 * k).toFixed(1) + 'px');
            p.style.setProperty('--gy', (dy / d * 6 * k).toFixed(1) + 'px');
          }});
        }}, {{ passive: true }});
      }})();
      /* Ogni tanto il Polpo fa un gesto a sorpresa: saluta, timbra, scrive, controlla, porge, difende. Mai mentre scrivi o leggi la risposta. */
      (() => {{
        const p = document.querySelector('.polpo-banco');
        if (!p || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const gesti = ['saluta', 'timbra', 'scrive', 'lente', 'lettera', 'scudo', 'occhiali', 'onda'];
        let mazzo = [], occupato = false, prossimo;
        const libero = () => !document.hidden && !document.querySelector('.sp-form:focus-within, .sportello-filo:not([hidden])');
        const fai = () => {{
          if (occupato) return;
          if (!mazzo.length) mazzo = gesti.slice().sort(() => Math.random() - .5);
          const nome = mazzo.pop(), g = p.querySelector('.g-' + nome);
          occupato = true;
          p.dataset.gesto = nome;
          if (g) g.classList.add('attivo');
          setTimeout(() => {{ delete p.dataset.gesto; if (g) g.classList.remove('attivo'); occupato = false; }}, 3500);
        }};
        const giro = (ms) => {{ clearTimeout(prossimo); prossimo = setTimeout(() => {{ if (libero()) fai(); giro(9000 + Math.random() * 9000); }}, ms); }};
        giro(4500);
        p.addEventListener('click', () => {{ fai(); giro(12000); }});
      }})();
      </script>
      <script type="application/json" id="sportello-dati">{sportello_dati()}</script>
      <script type="module" src="sportello/web/sportello.js"></script>
    </section>'''


def blocco():
    return f'''<!--casa--><header class="marca-riga">
    <a class="marca" href="./" aria-current="page"><img src="comune/marchio.svg" alt="" width="36" height="36">Il Polpo civico</a>
    <nav aria-label="Principale"><a href="#cosa-puoi-fare">Tutti gli strumenti</a><a href="novita/">Novità</a><a href="storie/">Le storie del Polpo</a></nav>
  </header>

  <main id="contenuto">
  {banco()}

  {oggi()}

  <section class="per-te-casa" aria-labelledby="t-per-te">
    <div class="pt-testo">
      <h2 id="t-per-te">Dimmi dove abiti</h2>
      <p>Una scheda con quello che vale per te, presa da tutte le braccia: chi raccoglie i rifiuti, dove mandare il ricorso per una multa, come vanno i conti del tuo Comune e, se vuoi, gli aiuti per la tua famiglia.</p>
    </div>
    <form class="per-te-form" action="per-te/" novalidate>
      <label for="per-te-comune">Il tuo Comune</label>
      <input id="per-te-comune" type="text" autocomplete="off" placeholder="es. Treviso">
      <button type="submit" class="btn btn-primario">Fai la mia scheda</button>
    </form>
    <p class="per-te-pronta" hidden></p>
    <script>
    /* Il nome del Comune passa alla pagina «Per te» con la memoria della scheda del browser, mai nell'indirizzo. */
    (() => {{
      const s = document.currentScript.parentElement;
      const f = s.querySelector('.per-te-form'), t = s.querySelector('#per-te-comune'), pronta = s.querySelector('.per-te-pronta');
      f.addEventListener('submit', (e) => {{
        e.preventDefault();
        try {{ if (t.value.trim()) sessionStorage.setItem('polpo-per-te-cerca', t.value.trim().slice(0, 80)); }} catch {{ /* niente */ }}
        location.href = 'per-te/';
      }});
      try {{
        const p = JSON.parse(localStorage.getItem('polpo-profilo-v1') || '{{}}');
        if (p && p.nome) {{
          pronta.hidden = false;
          pronta.innerHTML = '';
          const a = document.createElement('a');
          a.href = 'per-te/'; a.className = 'btn';
          a.textContent = 'La tua scheda di ' + p.nome + ' è pronta';
          pronta.append(a);
        }}
      }} catch {{ /* niente */ }}
    }})();
    </script>
  </section>

  <section class="tutte" id="cosa-puoi-fare" aria-labelledby="t-tutte">
    <div class="sez-testa"><h2 id="t-tutte">Otto braccia, tutte dalla tua parte</h2><p>La burocrazia ha mille tentacoli. Il Polpo ne ha otto, e ognuna fa un mestiere: se sai già cosa cerchi, lo trovi qui.</p></div>
    <ol class="braccia-indice">{griglia()}</ol>
    {APRI_BRACCIA}
    <p class="arrivo"><b>In arrivo.</b> Le carte del potere: chi siede sulle poltrone nominate dalla politica, chi l'ha nominato, quando scade.</p>
  </section>

  {letture()}

  <nav class="altro" aria-label="Altro">
    <a href="novita/">Cosa è cambiato</a>
    <a href="calendario/">Il calendario del Polpo</a>
    <a href="comuni/">Tutti i Comuni</a>
    <a href="in-classe/">Il Palio del Polpo in classe</a>
    <a href="per-chi-aiuta/">Per chi aiuta gli altri</a>
    <a href="storie/">Le storie del Polpo</a>
    <a href="legge/">Il Polpo legge per te</a>
    <a href="giochi/">Gioca con il Polpo</a>
    <a href="https://github.com/casaleggiodavide-stack/agenti-civici/releases/latest/download/agenti-civici.mcpb">Il Polpo dentro il tuo assistente AI</a>
    <a href="mondo/">L'Atlante degli strumenti civici nel mondo</a>
    <a href="catalogo/">Il catalogo completo</a>
  </nav>
  </main><!--/casa-->
'''


CSS = '''/*casa*/
  /* La pagina d'ingresso (scripts/casa-polpo.py): il banco dello scrivano. Carta crema, il Polpo rosso
     dietro al banco, un foglio dove scrivere, le braccia che porgono sei biglietti. Sotto, l'indice.
     Solo qui la pagina è chiara: i colori di comune/stile.css sono riscritti per questa pagina. */
  :root:root:root:root {
    --fondo: #F2EFE8; --carta: #FFFDF8; --inchiostro: #17202E; --inchiostro-2: #2B3444; --inchiostro-3: #5D6270;
    --riga: #CFC7B4; --riga-tenue: #E4DDCC; --accento: #C2362B; --accento-tenue: #F6E3DF; --sul-accento: #FFFDF8; --rosso: #FF4A36; --crema-2: #D9D5CB;
    --si: #16734A; --si-tenue: #DCF0E5; --forse: #8F5B00; --forse-tenue: #F7EACB; --no: #7A4A2E; --no-tenue: #F1E4D8;
    --neutro: #6C7A86; --neutro-tenue: #EDE6D6;
    --titoli: "Bricolage Grotesque", system-ui, sans-serif; --cifre: var(--testo);
    --molla: cubic-bezier(.2, .9, .25, 1.15);
    color-scheme: light;
  }
  html { overflow-x: clip; scroll-behavior: smooth; }
  body { background: var(--fondo); overflow-x: clip; }
  ::selection { background: var(--inchiostro); color: var(--fondo); }
  h1, h2, h3 { font-family: var(--titoli); font-weight: 800; letter-spacing: -0.035em; text-wrap: balance; }
  :focus-visible { outline: 3px solid var(--inchiostro); outline-offset: 3px; box-shadow: 0 0 0 3px var(--carta); }
  .banda-sostieni, .notizie { font-size: 14px; }
  .banda-sostieni a.sostieni { color: var(--inchiostro); border-color: var(--inchiostro); padding: 4px 14px; }
  .banda-sostieni a.sostieni:hover { background: var(--inchiostro); color: var(--fondo); }
  .max .notizie-et, .max .notizie-ferma, .max .occhiello { font-size: 14px; letter-spacing: 0; text-transform: none; }
  .max .notizie-et { color: var(--inchiostro); font-weight: 600; }
  .notizie-et::before { background: var(--rosso); }
  .max .notizie-ferma { color: var(--inchiostro-2); text-decoration: underline; text-underline-offset: 3px; }
  .btn { font-family: var(--titoli); font-size: 16px; font-weight: 700; letter-spacing: -0.01em; text-transform: none; border: 2px solid var(--inchiostro); color: var(--inchiostro); padding: 10px 20px; text-decoration: none; }
  .btn:hover { background: var(--inchiostro); color: var(--fondo); }
  .btn-primario, .btn.btn-primario { background: var(--inchiostro) !important; border-color: var(--inchiostro) !important; color: var(--fondo) !important; }
  .btn-primario:hover { background: var(--rosso) !important; border-color: var(--inchiostro) !important; color: var(--inchiostro) !important; }
  input[type="text"], input[type="date"], textarea { background: var(--carta); border: 2px solid var(--inchiostro); border-radius: 10px; color: var(--inchiostro); }
  .sp-solo-lettori { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  .marca-riga { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 24px; padding-block: 14px 0; }
  .marca { display: inline-flex; align-items: center; gap: 10px; font-family: var(--titoli); font-weight: 800; font-size: 21px; letter-spacing: -0.03em; color: var(--inchiostro); text-decoration: none; }
  .marca img { width: 36px; height: 36px; }
  .marca-riga nav { display: flex; flex-wrap: wrap; gap: 4px 22px; }
  .marca-riga nav a { color: var(--inchiostro); font-size: 16px; padding-block: 6px; }

  .banco { display: grid; justify-items: center; padding-block: clamp(14px, 3.4vh, 34px) clamp(40px, 7vh, 72px); }
  .banco h1 { font-size: clamp(34px, min(5.6vw, 8vh), 76px); line-height: .98; max-width: 16ch; letter-spacing: -0.04em; margin: 0; text-align: center; }
  .banco-promessa { margin: clamp(8px, 1.6vh, 16px) 0 0; max-width: 52ch; text-align: center; font-size: clamp(16px, 1.3vw, 19px); color: var(--inchiostro-2); text-wrap: balance; }
  .polpo-banco { display: block; width: min(100%, 820px); height: clamp(76px, 12vh, 110px); margin-top: clamp(10px, 2vh, 22px); overflow: visible; }
  .arto { stroke: var(--inchiostro); stroke-width: 17; }
  .ventose { stroke: var(--fondo); stroke-width: 4; stroke-dasharray: 0.1 11; }
  .pb-corpo { fill: var(--rosso); stroke: var(--inchiostro); stroke-width: 5; stroke-linejoin: round; }
  .pb-lente { fill: var(--rosso); stroke: var(--inchiostro); stroke-width: 5; }
  .pb-pupille { fill: var(--inchiostro); transform: translate(var(--gx, 0px), var(--gy, 0px)); transition: transform .25s ease-out; }
  .pb-bocca { fill: none; stroke: var(--inchiostro); stroke-width: 4.5; stroke-linecap: round; }
  .banco:has(.sp-form:focus-within) .pb-pupille, .banco:has(.sportello-filo:not([hidden])) .pb-pupille { transform: translateY(6px); }
  .banco:has(.sp-contento) .pb-pupille { transform: translate(3px, 7px); }
  .arto-corto { display: none; }
  /* Il Polpo è vivo: spunta da dietro il banco, respira, sbatte gli occhi, tamburella con due braccia;
     le ventose scorrono lungo le braccia che porgono i biglietti, e i biglietti ondeggiano appena. */
  .polpo-banco { margin-bottom: -6px; }
  .pb-su { animation: pb-spunta .8s var(--molla) backwards; }
  .pb-testa { animation: pb-respira 3.8s ease-in-out infinite alternate; }
  .pb-occhio { transform-box: fill-box; transform-origin: center; animation: pb-batte 5.5s infinite; }
  .arto-sx, .arto-dx { transform-box: view-box; animation: pb-tamburella 4.6s ease-in-out infinite alternate; }
  .arto-sx { transform-origin: -64px 26px; }
  .arto-dx { transform-origin: 64px 26px; animation-duration: 5.8s; animation-direction: alternate-reverse; }
  .braccia-sotto .ventose { animation: pb-scorre 2.6s linear infinite; }
  .biglietti li { animation: pb-arriva .55s var(--molla) calc(.35s + var(--i) * 70ms) backwards, pb-ondeggia 3.4s ease-in-out calc(1.2s + var(--i) * -.55s) infinite alternate; }
  .biglietti li:has(.biglietto:hover), .biglietti li:has(.biglietto:focus-visible) { animation-play-state: running, paused; }
  /* I gesti a sorpresa: fermi e invisibili finché lo script non ne sceglie uno. */
  .pb-gesto { opacity: 0; transform-box: view-box; transform-origin: 56px 24px; }
  .pb-gesto.g-sx { transform-origin: -56px 24px; }
  .pb-gesto.g-davanti { transform-origin: -72px 30px; }
  .pb-mossa, .pb-segno { transform-box: view-box; transform-origin: inherit; }
  .pb-ogg { fill: var(--fondo); stroke: var(--inchiostro); stroke-width: 4.5; stroke-linejoin: round; }
  .pb-rosso { fill: var(--rosso); }
  .pb-vetro { fill-opacity: .55; stroke-width: 6; }
  .pb-tratto { fill: none; stroke: var(--inchiostro); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
  .pb-chiaro { stroke: var(--fondo); }
  .pb-riga { stroke-width: 3; stroke-dasharray: 1; stroke-dashoffset: 1; }
  .pb-segno { transform-box: fill-box; transform-origin: center; }
  .pb-gesto.attivo { animation: pb-esce 3.4s both; }
  .g-saluta.attivo .pb-mossa { animation: pb-g-saluta 3.4s ease-in-out both; }
  .g-timbra.attivo .pb-mossa { animation: pb-g-timbra 3.4s ease-in both; }
  .g-timbra.attivo .pb-segno { animation: pb-g-segno 3.4s var(--molla) both; }
  .g-scrive.attivo .pb-mossa { animation: pb-g-scrive .34s ease-in-out .5s 6 alternate; }
  .g-scrive.attivo .pb-riga { animation: pb-g-riga .45s ease-out .55s forwards; }
  .g-scrive.attivo .pb-riga.r2 { animation-delay: 1s; } .g-scrive.attivo .pb-riga.r3 { animation-delay: 1.45s; } .g-scrive.attivo .pb-riga.r4 { animation-delay: 1.9s; }
  .g-lente.attivo .pb-mossa { animation: pb-g-lente 3.4s ease-in-out both; }
  .g-lettera.attivo .pb-mossa { animation: pb-g-lettera 3.4s ease-in-out both; }
  .g-scudo.attivo .pb-mossa { animation: pb-g-scudo 3.4s ease-in-out both; }
  .g-occhiali.attivo .pb-mossa { animation: pb-g-occhiali .3s ease-in-out .6s 6 alternate; }
  .polpo-banco[data-gesto="occhiali"] .pb-lente { animation: pb-g-lenti .3s ease-in-out .6s 6 alternate; }
  .polpo-banco[data-gesto="onda"] .arto-sx { animation: pb-g-onda-sx 3s ease-in-out; }
  .polpo-banco[data-gesto="onda"] .arto-dx { animation: pb-g-onda-dx 3s ease-in-out; }
  .polpo-banco[data-gesto] .pb-bocca { d: path("M-13 22 Q0 37 13 22"); }
  @keyframes pb-esce { 0% { opacity: 0; transform: scale(.2); } 5% { opacity: 1; } 16% { transform: scale(1.05); } 22%, 84% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(.2); } }
  @keyframes pb-g-saluta { 0%, 18%, 86%, 100% { transform: rotate(0); } 30%, 54%, 76% { transform: rotate(9deg); } 42%, 66% { transform: rotate(-7deg); } }
  @keyframes pb-g-timbra { 0%, 22% { transform: none; } 34% { transform: translateY(-16px); } 40%, 46% { transform: translateY(13px); } 58% { transform: translateY(-14px); } 64%, 70% { transform: translateY(13px); } 82%, 100% { transform: none; } }
  @keyframes pb-g-segno { 0%, 42% { opacity: 0; transform: scale(.2) rotate(-30deg); } 52%, 100% { opacity: 1; transform: scale(1) rotate(-12deg); } }
  @keyframes pb-g-scrive { to { transform: rotate(-5deg); } }
  @keyframes pb-g-riga { to { stroke-dashoffset: 0; } }
  @keyframes pb-g-lente { 0%, 20%, 100% { transform: rotate(0); } 42% { transform: rotate(-13deg); } 68% { transform: rotate(9deg); } 84% { transform: rotate(0); } }
  @keyframes pb-g-lettera { 0%, 20%, 100% { transform: none; } 38% { transform: translateY(-9px) rotate(5deg); } 56% { transform: translateY(-3px) rotate(-4deg); } 72% { transform: translateY(-9px) rotate(4deg); } 84% { transform: none; } }
  @keyframes pb-g-scudo { 0%, 22%, 52%, 84%, 100% { transform: none; } 36%, 68% { transform: translateY(-10px) scale(1.06); } }
  @keyframes pb-g-occhiali { to { transform: rotate(4deg); } }
  @keyframes pb-g-lenti { to { transform: translateY(-3px); } }
  @keyframes pb-g-onda-sx { 0%, 100% { transform: rotate(0); } 25%, 65% { transform: rotate(11deg); } 45% { transform: rotate(4deg); } 82% { transform: rotate(-2deg); } }
  @keyframes pb-g-onda-dx { 0%, 100% { transform: rotate(0); } 30%, 70% { transform: rotate(-11deg); } 50% { transform: rotate(-4deg); } 86% { transform: rotate(2deg); } }
  @keyframes pb-spunta { from { transform: translateY(70px); } }
  @keyframes pb-respira { to { transform: translateY(-4px); } }
  @keyframes pb-batte { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.12); } }
  @keyframes pb-tamburella { from { transform: rotate(-1.6deg); } to { transform: rotate(2.4deg); } }
  @keyframes pb-scorre { to { stroke-dashoffset: -11.1; } }
  @keyframes pb-arriva { from { opacity: 0; transform: translateY(-26px) scale(.94); } }
  @keyframes pb-ondeggia { to { transform: translateY(-5px); } }
  .banco .sp-form { position: relative; z-index: 2; width: min(100%, 820px); }
  .banco-sotto { position: relative; width: 100%; padding-top: clamp(48px, 9vh, 92px); }
  .braccia-sotto { position: absolute; left: 0; top: -12px; width: 100%; height: calc(clamp(48px, 9vh, 92px) + 26px); overflow: visible; }
  .bs-3, .bs-2 { display: none; height: calc(100% - 28px); }
  .biglietti { position: relative; list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 14px; }
  .biglietti li { display: grid; }
  .biglietto { appearance: none; text-align: left; cursor: pointer; display: grid; gap: 6px; align-content: start; background: var(--carta); color: var(--inchiostro); border: 2.5px solid var(--inchiostro); border-radius: 6px; padding: 14px 14px 16px; min-height: 108px; transition: transform .18s var(--molla), background-color .15s; }
  .biglietto b { font: 800 clamp(16px, 1.35vw, 19.5px)/1.12 var(--titoli); letter-spacing: -0.02em; }
  .biglietto span { font-size: 14.5px; line-height: 1.3; color: var(--inchiostro-2); }
  .biglietti li:nth-child(odd) .biglietto { transform: rotate(-1.4deg); }
  .biglietti li:nth-child(even) .biglietto { transform: rotate(1.1deg) translateY(6px); }
  .biglietti .biglietto:hover, .biglietti .biglietto:focus-visible { transform: translateY(-6px); background: var(--rosso); }
  .biglietti .biglietto:hover span, .biglietti .biglietto:focus-visible span { color: var(--inchiostro); }
  .biglietti .biglietto:active { transform: translateY(-2px) scale(.98); }
  .banco:has(.sportello-filo:not([hidden])) .banco-sotto { display: none; }
  .banco .sportello-filo { width: min(100%, 820px); margin: 26px 0 0; }

  .sez-testa { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 10px 40px; align-items: end; margin-bottom: clamp(20px, 3vw, 34px); }
  .sez-testa h2 { font-size: clamp(32px, 4.4vw, 60px); line-height: .98; letter-spacing: -0.045em; margin: 0; }
  .sez-testa p { margin: 0; color: var(--inchiostro-2); max-width: 54ch; }
  .tutte, .letture { margin-top: clamp(64px, 9vw, 120px); }
  .braccia-indice { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: clamp(24px, 4vw, 64px); border-top: 2.5px solid var(--inchiostro); }
  .braccio-riga { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 16px; align-items: start; padding: 20px 0 22px; border-bottom: 1px solid var(--riga); scroll-margin-top: 20px; }
  .br-icona { width: 44px; height: 44px; padding: 9px; border-radius: 50%; background: var(--inchiostro); fill: none; stroke: var(--fondo); stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .braccio-riga:target .br-icona { background: var(--rosso); stroke: var(--inchiostro); }
  .braccio-riga:target h3 { text-decoration: underline; text-decoration-color: var(--rosso); text-decoration-thickness: 4px; text-underline-offset: 5px; }
  .braccio-riga h3 { font-size: clamp(21px, 2vw, 26px); line-height: 1.1; margin: 4px 0 8px; }
  .braccio-riga p { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 18px; }
  .braccio-riga p a, .giochi-riga a, .altro a, .letture-coda a { color: var(--inchiostro); font-size: 16px; padding-block: 3px; text-decoration-color: var(--inchiostro-3); }
  .braccio-riga p a:hover, .giochi-riga a:hover, .altro a:hover, .letture-coda a:hover, .marca-riga nav a:hover { text-decoration-color: var(--rosso); text-decoration-thickness: 3px; }
  .br-apri summary { list-style: none; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
  .br-apri summary::-webkit-details-marker { display: none; }
  .br-apri summary h3 { margin-bottom: 0; }
  .br-apri[open] summary h3 { margin-bottom: 8px; }
  .br-conto { font-family: var(--cifre); font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--inchiostro-3); }
  .br-apri[open] .br-conto { display: none; }
  @media (max-width: 760px) {
    .br-apri summary { cursor: pointer; padding-block: 4px; }
    .br-apri:not([open]) summary::after { content: "+"; margin-left: auto; font-family: var(--cifre); font-size: 22px; line-height: 1; color: var(--inchiostro-2); }
    .br-apri[open] .br-conto { display: none; }
  }
  .oggi { margin-top: clamp(40px, 6vw, 72px); }
  .oggi-colonne { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 28px clamp(24px, 5vw, 72px); border-top: 2.5px solid var(--inchiostro); padding-top: 18px; }
  .oggi h2 { font-size: clamp(24px, 2.6vw, 34px); line-height: 1; letter-spacing: -0.035em; margin: 0 0 10px; }
  .oggi ol, .oggi ul { list-style: none; margin: 0; padding: 0; }
  .oggi-scadenze:not(:has(.scelta)) li:nth-child(n+4) { display: none; }
  .oggi li[hidden] { display: none; }
  .oggi li a { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 14px; align-items: baseline; padding: 12px 0; border-bottom: 1px solid var(--riga); color: var(--inchiostro); text-decoration: none; }
  .oggi li a:hover .oggi-testo { text-decoration: underline; text-decoration-color: var(--rosso); text-decoration-thickness: 3px; text-underline-offset: 4px; }
  .oggi-data, .oggi-tipo { font-family: var(--cifre); font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--inchiostro-3); }
  .oggi-data b { display: block; font-family: var(--titoli); font-size: 30px; line-height: .9; letter-spacing: -0.04em; color: var(--inchiostro); font-weight: 700; }
  .oggi-novita li a { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .oggi-testo { font-size: 17px; line-height: 1.3; }
  .oggi-coda { margin: 12px 0 0; }
  .oggi-coda a { color: var(--inchiostro); font-size: 16px; text-decoration-color: var(--inchiostro-3); }
  .oggi-coda a:hover { text-decoration-color: var(--rosso); text-decoration-thickness: 3px; }
  .bentornato { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: center; margin: 0 0 22px; }
  .bentornato[hidden] { display: none; }
  .bentornato::before { content: "Bentornato"; font-family: var(--cifre); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--inchiostro-3); margin-right: 4px; }
  .bentornato a { border: 1.5px solid var(--inchiostro); border-radius: 999px; padding: 7px 16px; color: var(--inchiostro); text-decoration: none; font-size: 15px; font-weight: 600; }
  .bentornato a:hover { background: var(--inchiostro); color: var(--fondo); }
  @media (max-width: 760px) { .oggi-colonne { grid-template-columns: minmax(0, 1fr); } }
  .arrivo { margin: 22px 0 0; color: var(--inchiostro-2); font-size: 16px; max-width: 70ch; }
  .arrivo b { color: var(--inchiostro); }

  .per-te-casa { margin-top: clamp(64px, 9vw, 120px); display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); gap: 20px clamp(24px, 5vw, 72px); align-items: center; padding: clamp(24px, 4vw, 48px); background: var(--inchiostro); color: var(--fondo); border-radius: 10px; }
  .per-te-casa h2 { font-size: clamp(32px, 4.4vw, 60px); line-height: .98; letter-spacing: -0.045em; margin: 0 0 12px; }
  .per-te-casa .pt-testo p { margin: 0; color: var(--crema-2); max-width: 52ch; }
  .per-te-form { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  .per-te-form label { flex-basis: 100%; font-family: var(--titoli); font-weight: 700; font-size: 17px; }
  .per-te-form input { flex: 1 1 200px; min-width: 0; max-width: none; padding: 12px 16px; font-size: 18px; border-color: var(--fondo); }
  .per-te-casa .btn { border-color: var(--fondo); color: var(--fondo); }
  .per-te-casa .btn-primario, .per-te-casa .btn:hover { background: var(--rosso) !important; border-color: var(--rosso) !important; color: var(--inchiostro) !important; }
  .per-te-casa .btn-primario:hover { background: var(--fondo) !important; border-color: var(--fondo) !important; }
  .per-te-casa :focus-visible { outline-color: var(--fondo); box-shadow: 0 0 0 3px var(--inchiostro); }
  .per-te-pronta { grid-column: 1 / -1; margin: 0; }

  .letture-righe { list-style: none; margin: 0; padding: 0; border-top: 2.5px solid var(--inchiostro); }
  .letture-righe a { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 4px 40px; align-items: baseline; padding: 16px 0 18px; border-bottom: 1px solid var(--riga); color: inherit; text-decoration: none; }
  .letture-righe b { font: 800 clamp(20px, 2vw, 26px)/1.12 var(--titoli); letter-spacing: -0.03em; }
  .letture-righe span { color: var(--inchiostro-2); font-size: 16px; line-height: 1.45; }
  .letture-righe a:hover b, .letture-righe a:focus-visible b { text-decoration: underline; text-decoration-color: var(--rosso); text-decoration-thickness: 4px; text-underline-offset: 4px; }
  .letture-coda { margin: 16px 0 0; }
  .giochi-riga { margin: clamp(28px, 4vw, 44px) 0 0; display: flex; flex-wrap: wrap; gap: 4px 20px; align-items: baseline; }
  .ottiadi-riga { flex: 0 0 100%; font-size: 18px; margin-bottom: 6px; }
  .giochi-riga .ottiadi-riga a { font-size: inherit; font-weight: 700; text-decoration-color: var(--rosso); text-decoration-thickness: 3px; }
  .giochi-riga b { font: 800 20px/1.2 var(--titoli); letter-spacing: -0.02em; flex-basis: 100%; margin-bottom: 4px; }
  .altro { display: flex; flex-wrap: wrap; gap: 6px 26px; margin: clamp(64px, 9vw, 120px) 0 0; padding-top: 20px; border-top: 2.5px solid var(--inchiostro); }
  .principi { margin-top: 40px; border-top: 1px solid var(--riga); font-size: 16px; }
  .crediti-casa { margin-top: 48px; }
  .crediti-casa h2 { font-size: clamp(22px, 2.2vw, 28px); overflow-wrap: break-word; min-width: 0; }
  .piede { font-size: 15px; }

  @media (max-width: 1000px) {
    .biglietti { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .biglietti li:nth-child(n) .biglietto { transform: none; min-height: 96px; }
    .biglietti li:nth-child(n) .biglietto:hover, .biglietti li:nth-child(n) .biglietto:focus-visible { transform: translateY(-4px); }
    .bs-6 { display: none; } .bs-3 { display: block; }
  }
  @media (max-width: 760px) {
    .sez-testa, .letture-righe a, .per-te-casa, .braccia-indice { grid-template-columns: minmax(0, 1fr); }
    .arto-lungo { display: none; } .arto-corto { display: inline; }
  }
  @media (max-width: 600px) {
    .marca-riga nav a[href^="storie"] { display: none; }
    .banco-promessa { font-size: 16px; }
    .biglietti { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .biglietti li:nth-child(n) .biglietto { padding: 12px; min-height: 0; }
    .biglietto span { font-size: 14px; }
    .bs-3 { display: none; } .bs-2 { display: block; }
    .banco-sotto { padding-top: 44px; }
  }
  @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } .pb-pupille, .biglietto { transition: none; } .pb-su, .pb-testa, .pb-occhio, .arto-sx, .arto-dx, .braccia-sotto .ventose, .biglietti li { animation: none; } }
/*/casa*/'''


def main():
    p = os.path.join(REPO, 'index.html')
    s = open(p, encoding='utf-8').read()
    if '<!--casa-->' in s:
        s = re.sub(r'<!--casa-->.*?<!--/casa-->\n', lambda m: blocco(), s, count=1, flags=re.S)
    else:
        i = s.index('  <header class="eroe">')
        j = s.index('  <section class="principi"')
        s = s[:i] + '  ' + blocco() + '\n' + s[j:]
    if '/*casa*/' in s:
        s = re.sub(r'/\*casa\*/.*?/\*/casa\*/', lambda m: CSS, s, count=1, flags=re.S)
    else:
        s = re.sub(r'/\*mappa\*/.*?/\*/mappa\*/', lambda m: CSS, s, count=1, flags=re.S)
    s = s.replace('<meta name="description" content="Strumenti aperti al servizio del cittadino, che funzionano senza chiedere niente a nessuno: bonus che ti spettano, ricorso alle multe, accesso agli atti della pubblica amministrazione.">',
                  '<meta name="description" content="Il Polpo civico: il Polpo e le sue otto braccia ti aiutano con la burocrazia e con la vita pubblica. Bonus, multe, rimborsi, documenti, bilanci del Comune, raccolte firme. Gratis, con le fonti.">')
    open(p, 'w', encoding='utf-8').write(s)
    print('pagina d\'ingresso scritta')


if __name__ == '__main__':
    main()
