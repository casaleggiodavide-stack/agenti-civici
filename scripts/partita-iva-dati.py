#!/usr/bin/env python3
"""Aprire la partita IVA: quanto pago. Prepara i dati dello strumento.

Uso:
  python3 -I -B scripts/partita-iva-dati.py              rigenera partita-iva/dati/ateco.json, partita-iva/dati/fonti.json e partita-iva/src/dati/fonti.js
  python3 -I -B scripts/partita-iva-dati.py --scarica    prima riscarica i file ISTAT, le circolari INPS e le norme

Cosa fa:
1. Classificazione ATECO 2025 (ISTAT, licenza CC BY 4.0): struttura, tavola di raccordo bidirezionale
   ATECO 2025 - ATECO 2022 (aggiornamento 2026) ed elenco alfabetico In.ATECO. Per ogni sottocategoria
   ATECO 2025 (sei cifre) cerca i codici ATECO 2022 corrispondenti e, da questi, il gruppo dell'allegato 4
   della legge 190/2014 (coefficiente di redditività del forfettario). Serve perché il d.lgs. 81/2025,
   art. 1 (dal 2027 il d.lgs. 117/2026, art. 235, comma 6) dice che, finché non escono i coefficienti
   ATECO 2025, il coefficiente si prende dal codice ATECO 2007 corrispondente (ATECO 2022 è
   l'aggiornamento 2022 di ATECO 2007: divisioni e gruppi dell'allegato non cambiano).
   Quando i codici ATECO 2022 corrispondenti cadono in gruppi diversi, la voce porta le alternative
   con il contenuto in comune scritto dall'ISTAT: sceglie la persona.
   Scrive partita-iva/dati/ateco.json (caricato dalla pagina solo per la ricerca dell'attività).
2. Fonti: per ogni norma o circolare usata in partita-iva/src/regole.js controlla che le frasi con le
   cifre usate dalle regole compaiano nel testo letto (copie di lavoro in ~/dati-civici/partita-iva/,
   fuori dal repository) e scrive partita-iva/dati/fonti.json. Se una frase manca si ferma con errore.

Lettura dei siti (robots.txt letti il 13/12/2026, copie in ~/dati-civici/partita-iva/robots/):
  - www.normattiva.it: consentito tutto tranne /ricerca/ e /mfr/ricerca/ (non usate);
  - www.inps.it: consentito tutto tranne /content/dam/inps-site/moduli/*.pdf (le circolari stanno altrove);
  - www.istat.it: «User-agent: *» senza divieti;
  - www.agenziaentrate.gov.it: risponde «Access Denied» anche al robots.txt: NON viene letto.
User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta, pausa di 1,2 secondi.
Serve openpyxl (lettura dei file xlsx) e, per --scarica, pdftotext (poppler).
"""
import collections
import html
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUI = os.path.join(REPO, 'partita-iva', 'dati')
GREZZI = os.path.expanduser('~/dati-civici/partita-iva')
ISTAT = os.path.join(GREZZI, 'istat')
NORME = os.path.join(GREZZI, 'norme')
INPS = os.path.join(GREZZI, 'inps')
UA = 'PolpoCivico/1.0 (strumenti civici)'
LETTO_IL = '2026-12-13'

F_STRUTTURA = 'StrutturaATECO-2025-IT-EN-1.xlsx'
F_RACCORDO = 'Aggiornamento-2026-Tavola-raccordo-bidirezionale-ATECO-2025-ATECO-2022-italiano.xlsx'
F_INATECO = 'In.ATECO_2026_1.xlsx'
SCARICA_ISTAT = {
    F_STRUTTURA: 'https://www.istat.it/wp-content/uploads/2024/12/StrutturaATECO-2025-IT-EN-1.xlsx',
    F_RACCORDO: 'https://www.istat.it/wp-content/uploads/2026/07/Aggiornamento-2026-Tavola-raccordo-bidirezionale-ATECO-2025-ATECO-2022-italiano.xlsx',
    F_INATECO: 'https://www.istat.it/wp-content/uploads/2026/12/In.ATECO_2026_1.xlsx',
}
SCARICA_INPS = {
    'c8.pdf': 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/02/Circolare_15153/Allegati/16573_Circolare-numero-8-del-03-02-2026.pdf',
    'c14.pdf': 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/02/Circolare_15162/Allegati/16561_Circolare-numero-14-del-09-02-2026.pdf',
}
NA = 'https://www.normattiva.it/uri-res/N2Ls?'
# Norme da Normattiva, testo vigente al 13/12/2026: nome del file → urn.
SCARICA_NORME = {
    'l190_c54': 'urn:nir:stato:legge:2014-12-23;190~art1-com54',
    'dlgs81_art1': 'urn:nir:stato:decreto.legislativo:2025-06-12;81~art1',
    'tuir13': 'urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art13',
    'tuir11': 'urn:nir:stato:decreto.presidente.repubblica:1986-12-22;917~art11',
    'dpr435_art17': 'urn:nir:stato:decreto.del.presidente.della.repubblica:2001-12-07;435~art17',
    'l97_art1': 'urn:nir:stato:legge:1977-03-23;97~art1',
    'dl124_art58': 'urn:nir:stato:decreto.legge:2019-10-26;124~art58',
    'l662_art1': 'urn:nir:stato:legge:1996-12-23;662~art1',
    'dl43_art7bis': 'urn:nir:stato:decreto.legge:2013-04-26;43~art7bis',
    'dlgs127_art1': 'urn:nir:stato:decreto.legislativo:2015-08-05;127~art1',
    'dl36_art18': 'urn:nir:stato:decreto.legge:2022-04-30;36~art18',
    'dpr633_art35': 'urn:nir:stato:decreto.del.presidente.della.repubblica:1972-10-26;633~art35',
    'dl7_art9': 'urn:nir:stato:decreto.legge:2007-01-31;7~art9',
    'dl179_art5': 'urn:nir:stato:decreto.legge:2012-10-18;179~art5',
}
# Atti interi esportati da Normattiva (Akoma Ntoso), vigenti al 13/12/2026.
SCARICA_AKN = {
    'akn_l190': 'dataGU=20141229&codiceRedaz=14G00203',
    'akn_l207': 'dataGU=20241231&codiceRedaz=24G00229',
    'akn_tu33': 'dataGU=20250326&codiceRedaz=25G00044',
    'akn_dpr642': 'dataGU=19721111&codiceRedaz=072U0642',
}

# Le fonti di partita-iva/src/regole.js (stesse chiavi), con le frasi da ritrovare nel testo letto.
FONTI = {
    'l190_54': {
        'titolo': 'Legge 190/2014, art. 1, commi 54-56: forfettario per chi nell\'anno prima ha ricavi o compensi, riportati ad anno, fino a 85.000 euro e spese per dipendenti e collaboratori fino a 20.000 euro; chi apre lo sceglie nella dichiarazione di inizio attività',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190~art1-com54!vig=2026-12-13',
        'file': 'norme/l190_54_89.txt',
        'frasi': ['ragguagliati ad anno, non superiori a euro 85.000', 'non superiore ad euro 20.000 lordi', 'di presumere la sussistenza dei requisiti di cui al comma 54'],
    },
    'l190_57': {
        'titolo': 'Legge 190/2014, art. 1, comma 57: non può usare il forfettario chi partecipa a società di persone, associazioni o imprese familiari o controlla una srl con attività simile (lett. d), chi lavora soprattutto per il datore di lavoro attuale o dei due anni prima (lett. d-bis), chi nell\'anno prima ha avuto più di 30.000 euro di redditi di lavoro dipendente o assimilati, salvo rapporto cessato (lett. d-ter); esclusi anche regimi speciali IVA, non residenti e chi vende soprattutto immobili o mezzi di trasporto nuovi',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190~art1-com57!vig=2026-12-13',
        'file': 'norme/l190_54_89.txt',
        'frasi': ['ovvero che controllano direttamente o indirettamente società a responsabilità limitata', 'nei due precedenti periodi d\'imposta', 'eccedenti l\'importo di 30.000 euro; la verifica di tale soglia è irrilevante se il rapporto di lavoro è cessato', 'periodo di pratica obbligatoria'],
    },
    'l207_12': {
        'titolo': 'Legge 207/2024, art. 1, comma 12, come modificato dalla legge 199/2025: per gli anni 2025 e 2026 il limite dei redditi di lavoro dipendente sale a 35.000 euro',
        'url': NA + 'urn:nir:stato:legge:2024-12-30;207~art1-com12!vig=2026-12-13',
        'file': 'norme/akn_l190.txt',
        'frasi': ['come modificata dalla L. 30 dicembre 2025, n. 199 , ha disposto (con l\'art. 1, comma 12) che "Per gli anni 2025 e 2026, il limite di cui all\' articolo 1, comma 57, lettera d-ter), della legge 23 dicembre 2014, n. 190 , e\' elevato a 35.000 euro"'],
    },
    'l190_64': {
        'titolo': 'Legge 190/2014, art. 1, comma 64: reddito = ricavi o compensi incassati per il coefficiente di redditività; imposta sostitutiva del 15% al posto di IRPEF, addizionali e IRAP; i contributi previdenziali versati si deducono dal reddito',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190~art1-com64!vig=2026-12-13',
        'file': 'norme/l190_54_89.txt',
        'frasi': ['il coefficiente di redditività nella misura indicata nell\'allegato n. 4', 'delle addizionali regionali e comunali e dell\'imposta regionale sulle attività produttive', 'pari al 15 per cento', 'si deducono dal reddito determinato ai sensi del presente comma'],
    },
    'l190_65': {
        'titolo': 'Legge 190/2014, art. 1, comma 65: 5% per l\'anno di inizio e i quattro successivi, se nei tre anni prima non hai avuto attività d\'impresa, arte o professione, se non è la prosecuzione del lavoro di prima (salvo la pratica obbligatoria) e, se rilevi un\'attività, se questa aveva ricavi fino a 85.000 euro',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190~art1-com65!vig=2026-12-13',
        'file': 'norme/l190_54_89.txt',
        'frasi': ['per il periodo d\'imposta in cui l\'attività è iniziata e per i quattro successivi, l\'aliquota di cui al comma 64 è stabilita nella misura del 5 per cento', 'nei tre anni precedenti l\'inizio dell\'attività', 'mera prosecuzione di altra attività'],
    },
    'l190_67': {
        'titolo': 'Legge 190/2014, art. 1, comma 67: sui compensi del forfettario non si applica la ritenuta d\'acconto; lo dichiari al cliente',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190~art1-com67!vig=2026-12-13',
        'file': 'norme/l190_54_89.txt',
        'frasi': ['non sono assoggettati a ritenuta d\'acconto da parte del sostituto d\'imposta'],
    },
    'l190_58': {
        'titolo': 'Legge 190/2014, art. 1, commi 58 e 59: nel forfettario non addebiti l\'IVA ai clienti e non la versi; resta l\'obbligo di numerare e conservare le fatture',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190~art1-com58!vig=2026-12-13',
        'file': 'norme/l190_54_89.txt',
        'frasi': ['non esercitano la rivalsa dell\'imposta', 'sono esonerati dal versamento dell\'imposta sul valore aggiunto'],
    },
    'l190_71': {
        'titolo': 'Legge 190/2014, art. 1, comma 71: il forfettario finisce dall\'anno dopo quello in cui manca un requisito; finisce nell\'anno stesso se i ricavi o compensi superano 100.000 euro, con l\'IVA dall\'operazione che fa superare il limite',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190~art1-com71!vig=2026-12-13',
        'file': 'norme/l190_54_89.txt',
        'frasi': ['cessa di avere applicazione a partire dall\'anno successivo', 'superiori a 100.000 euro', 'a partire dalle operazioni effettuate che comportano il superamento del predetto limite'],
    },
    'l190_all4': {
        'titolo': 'Legge 190/2014, allegato 4: coefficienti di redditività per gruppo di attività (codici ATECO 2007): 40%, 54%, 62%, 67%, 78%, 86%',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190!vig=2026-12-13',
        'file': 'norme/akn_l190.txt',
        'frasi': ['((Commercio ambulante di altri prodotti)) ((47.82 - 47.89)) ((54% ))', '((Costruzioni e attivita\' immobiliari)) (( (41-42-43) - (68) )) ((86%))', '((Intermediari del commercio)) ((46.1)) ((62%))', '(( (64-65-66) - (69-70-71-72-73-74-75) - (85) - (86-87-88) )) ((78%))', '((67%))'],
    },
    'dlgs81': {
        'titolo': 'D.lgs. 81/2025, art. 1: finché non escono i coefficienti per i codici ATECO 2025, il coefficiente si prende dal codice ATECO 2007 corrispondente all\'attività',
        'url': NA + 'urn:nir:stato:decreto.legislativo:2025-06-12;81~art1!vig=2026-12-13',
        'file': 'norme/dlgs81_art1.txt',
        'frasi': ['individuato sulla base del codice corrispondente all\'attività esercitata secondo la classificazione ATECO 2007'],
    },
    'l190_77': {
        'titolo': 'Legge 190/2014, art. 1, commi 76-84: artigiani e commercianti nel forfettario possono chiedere all\'INPS i contributi ridotti del 35%, calcolati sul reddito forfettario; chi apre lo chiede con la comunicazione telematica, chi è già attivo entro il 28 febbraio; chi ne esce non può più rientrare',
        'url': NA + 'urn:nir:stato:legge:2014-12-23;190~art1-com77!vig=2026-12-13',
        'file': 'norme/l190_54_89.txt',
        'frasi': ['ridotta del 35 per cento', 'entro il termine di decadenza del 28 febbraio di ciascun anno', 'determina l\'impossibilità di fruire nuovamente del regime contributivo agevolato', 'sono effettuati entro gli stessi termini previsti per il versamento delle somme dovute in base alla dichiarazione dei redditi'],
    },
    'tu117': {
        'titolo': 'D.lgs. 117/2026 (testo unico delle imposte sui redditi), dal 1° gennaio 2027: il forfettario passa agli articoli 232-241 e all\'allegato D, con le stesse soglie (85.000 e 100.000 euro), le stesse aliquote (15% e 5%), gli stessi coefficienti e la stessa regola per i codici ATECO 2025 (art. 235, comma 6); l\'art. 376 abroga i commi 54-89 della legge 190/2014',
        'url': NA + 'urn:nir:stato:decreto.legislativo:2026-06-19;117:1~art232!vig=2026-12-13',
        'file': 'norme/akn_tu117.txt',
        'frasi': ['ART. 232 Requisiti per l\'accesso al regime forfetario', 'non superiori a euro 85.000', 'superiori a euro 100.000', 'continuano a determinare il reddito imponibile applicando all\'ammontare dei ricavi o dei compensi percepiti il coefficiente di redditivita\' previsto nell\'allegato D', 'qqqq) articolo 1, commi da 54 a 89 e 622, della legge 23 dicembre 2014, n. 190', 'ridotta del 35 per cento'],
    },
    'tu117_377': {
        'titolo': 'D.lgs. 117/2026, art. 377: il nuovo testo unico si applica dal 1° gennaio 2027',
        'url': NA + 'urn:nir:stato:decreto.legislativo:2026-06-19;117:1~art377!vig=2026-12-13',
        'file': 'norme/tu117_art377.txt',
        'frasi': ['si applicano a decorrere dal 1° gennaio 2027'],
    },
    'inps_gs': {
        'titolo': 'INPS, circolare n. 8 del 3 febbraio 2026: Gestione separata 2026, professionisti 26,07% (25% IVS + 0,72% + 0,35% ISCRO), 24% per chi è già pensionato o assicurato altrove; minimale 18.808 euro (solo per l\'accredito dell\'anno intero), massimale 122.295 euro; contributi versati alle scadenze delle imposte sui redditi',
        'url': 'https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2026.02.circolare-numero-8-del-03-02-2026_15153.html',
        'file': 'inps/c8p.txt',
        'frasi': ['26,07%', 'l’aliquota è confermata al 24%', 'è pari a 122.295,00 euro', 'è pari a 18.808,00 euro', 'alle scadenze fiscali fissate per il pagamento delle imposte sui redditi'],
    },
    'inps_ac': {
        'titolo': 'INPS, circolare n. 14 del 9 febbraio 2026: artigiani 24% e commercianti 24,48% (25% e 25,48% oltre 56.224 euro), reddito minimale 18.808 euro con contributo fisso di 4.521,36 euro (artigiani) o 4.611,64 euro (commercianti) in quattro rate, massimale 122.295 euro per chi ha iniziato a versare dal 1996; il resto si versa alle scadenze delle imposte sui redditi',
        'url': 'https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2026.02.circolare-numero-14-del-09-02-2026_15162.html',
        'file': 'inps/c14p.txt',
        'frasi': ['24,48%', 'è pari a 18.808,00 euro', '€ 4.521,36', '€ 4611,64', '56.224,00 euro', '122.295,00 euro', '18 maggio 2026, 20 agosto 2026, 16 novembre 2026 e 16 febbraio 2027', '€ 376,78', '€ 384, 31', '0,40%'],
    },
    'l662_212': {
        'titolo': 'Legge 662/1996, art. 1, comma 212: i contributi della Gestione separata dei professionisti si versano con due acconti del 40% ciascuno su quelli dell\'anno prima e il saldo (date poi allineate a quelle delle imposte sui redditi)',
        'url': NA + 'urn:nir:stato:legge:1996-12-23;662~art1-com212!vig=2026-12-13',
        'file': 'norme/l662_art1.txt',
        'frasi': ['nella misura corrispondente al 40 per cento dell\'importo dovuto sui redditi di lavoro autonomo risultanti dalla dichiarazione dei redditi relativa all\'anno precedente', 'il saldo del contributo dovuto'],
    },
    'l207_186': {
        'titolo': 'Legge 207/2024, art. 1, comma 186: chi si è iscritto per la prima volta nel 2025 come artigiano o commerciante può chiedere i contributi al 50% per 36 mesi, in alternativa alle altre riduzioni',
        'url': NA + 'urn:nir:stato:legge:2024-12-30;207~art1-com186!vig=2026-12-13',
        'file': 'norme/akn_l207.txt',
        'frasi': ['che nell\'anno 2025 si iscrivono per la prima volta', 'riduzione contributiva al 50 per cento', 'per trentasei mesi', 'alternativa rispetto ad altre misure agevolative'],
    },
    'tuir11': {
        'titolo': 'TUIR, art. 11, comma 1: IRPEF 23% fino a 28.000 euro, 33% fino a 50.000 euro (dal 2026, legge 199/2025), 43% oltre',
        'url': NA + 'urn:nir:stato:decreto.presidente.repubblica:1986-12-22;917~art11!vig=2026-12-13',
        'file': 'norme/tuir11.txt',
        'frasi': ['a) fino a 28.000 euro, 23 per cento', '((33 per cento))', 'c) oltre 50.000 euro, 43 per cento'],
    },
    'tuir13': {
        'titolo': 'TUIR, art. 13, commi 5 e 5-ter: detrazione per redditi di lavoro autonomo e d\'impresa minore (1.265 euro fino a 5.500 euro di reddito, poi in calo fino a zero a 50.000 euro; 50 euro in più tra 11.000 e 17.000 euro), non cumulabile con quella per lavoro dipendente o pensione',
        'url': NA + 'urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art13!vig=2026-12-13',
        'file': 'norme/tuir13.txt',
        'frasi': ['a) 1.265 euro, se il reddito complessivo non supera 5.500 euro', 'b) 500 euro, aumentata del prodotto fra 765 euro', 'e 22.500 euro', 'b-bis) 500 euro, se il reddito complessivo è superiore a 28.000 euro ma non a 50.000 euro', '5-ter. La detrazione spettante ai sensi del comma 5 è aumentata di un importo pari a 50 euro'],
    },
    'dpr435': {
        'titolo': 'DPR 435/2001, art. 17: saldo entro il 30 giugno dell\'anno dopo (o entro 30 giorni dopo con lo 0,40% in più); acconto in due rate, in un\'unica rata a novembre se la prima non supera 103 euro',
        'url': NA + 'urn:nir:stato:decreto.del.presidente.della.repubblica:2001-12-07;435~art17!vig=2026-12-13',
        'file': 'norme/dpr435_art17.txt',
        'frasi': ['entro il 30 giugno dell\'anno di presentazione della dichiarazione stessa', 'dello 0,40 per cento a titolo di interesse corrispettivo', 'salvo che il versamento da effettuare alla scadenza della prima rata non superi euro 103', 'nel mese di novembre'],
    },
    'dl124_58': {
        'titolo': 'D.l. 124/2019, art. 58: per chi svolge un\'attività con gli indici sintetici di affidabilità (ISA) gli acconti si versano in due rate del 50%; secondo l\'Agenzia delle Entrate vale anche per i forfettari (prassi non letta)',
        'url': NA + 'urn:nir:stato:decreto.legge:2019-10-26;124~art58!vig=2026-12-13',
        'file': 'norme/dl124_art58.txt',
        'frasi': ['in due rate ciascuna nella misura del 50 per cento'],
    },
    'tu33_72': {
        'titolo': 'D.lgs. 33/2025 (testo unico versamenti e riscossione), art. 72, commi 1 e 4, dal 1° gennaio 2027: acconto pari al 100% dell\'imposta dell\'anno prima, in due rate del 50% per le attività con gli ISA',
        'url': NA + 'urn:nir:stato:decreto.legislativo:2025-03-24;33~art72!vig=2026-12-13',
        'file': 'norme/akn_tu33.txt',
        'frasi': ['un importo pari al 100 per cento dell\'imposta relativa al periodo precedente', 'in due rate ciascuna nella misura del 50 per cento', 'si applicano a decorrere dal ((1° gennaio 2027))'],
    },
    'tu33_8': {
        'titolo': 'D.lgs. 33/2025, art. 8: se il termine di versamento scade di sabato o di giorno festivo, il pagamento è in tempo il primo giorno lavorativo dopo; i contributi INPS sul minimale si versano a febbraio, maggio, agosto e novembre',
        'url': NA + 'urn:nir:stato:decreto.legislativo:2025-03-24;33~art8!vig=2026-12-13',
        'file': 'norme/akn_tu33.txt',
        'frasi': ['Se il termine scade di sabato o di giorno festivo il versamento e\' tempestivo se effettuato il primo giorno lavorativo successivo', 'sono effettuati nei mesi di febbraio, maggio, agosto e novembre'],
    },
    'l97_1': {
        'titolo': 'Legge 97/1977, art. 1: l\'acconto non è dovuto se l\'imposta dell\'anno prima non supera 100.000 lire (51,65 euro)',
        'url': NA + 'urn:nir:stato:legge:1977-03-23;97~art1!vig=2026-12-13',
        'file': 'norme/l97_art1.txt',
        'frasi': ['non superiore a lire centomila per i contribuenti soggetti all\'imposta sul reddito delle persone fisiche'],
    },
    'bollo': {
        'titolo': 'DPR 642/1972, tariffa, art. 13, comma 1, e nota 2, lett. a), e art. 6 della tabella B: bollo sulle fatture per somme oltre 150.000 lire (77,47 euro), escluse quelle con IVA; d.l. 43/2013, art. 7-bis, comma 3: bollo fisso di 2,00 euro',
        'url': NA + 'urn:nir:stato:decreto.del.presidente.della.repubblica:1972-10-26;642!vig=2026-12-13',
        'file': 'norme/akn_dpr642.txt',
        'frasi': ['quando la somma non supera L. 150.000', 'Fatture, note, conti e simili documenti, recanti addebitamenti o accreditamenti', 'riguardanti il pagamento di corrispettivi di operazioni assoggettate ad imposta sul valore aggiunto'],
        'extra': ['norme/dl43_art7bis.txt', ['sono rideterminate, rispettivamente, in euro 2,00 e in euro 16,00']],
    },
    'fattura_el': {
        'titolo': 'D.lgs. 127/2015, art. 1, comma 3, e d.l. 36/2022, art. 18, commi 2 e 3: fattura elettronica tramite il Sistema di Interscambio obbligatoria anche per i forfettari, per tutti dal 1° gennaio 2024',
        'url': NA + 'urn:nir:stato:decreto.legislativo:2015-08-05;127~art1!vig=2026-12-13',
        'file': 'norme/dlgs127_art1.txt',
        'frasi': ['sono emesse esclusivamente fatture elettroniche utilizzando il Sistema di Interscambio'],
        'extra': ['norme/dl36_art18.txt', ['a partire dal 1° gennaio 2024 per i restanti soggetti']],
    },
    'inizio': {
        'titolo': 'DPR 633/1972, art. 35, comma 1: chi inizia un\'attività d\'impresa, arte o professione lo dichiara all\'Agenzia delle Entrate entro trenta giorni (dal 2027: d.lgs. 10/2026, art. 68, richiamato dal d.lgs. 117/2026, art. 232, comma 3)',
        'url': NA + 'urn:nir:stato:decreto.del.presidente.della.repubblica:1972-10-26;633~art35!vig=2026-12-13',
        'file': 'norme/dpr633_art35.txt',
        'frasi': ['devono farne dichiarazione entro trenta giorni'],
    },
    'comunica': {
        'titolo': 'D.l. 7/2007, art. 9: per avviare un\'impresa si presenta al Registro delle imprese la comunicazione unica, che vale anche per partita IVA e iscrizioni previdenziali e assistenziali',
        'url': NA + 'urn:nir:stato:decreto.legge:2007-01-31;7~art9!vig=2026-12-13',
        'file': 'norme/dl7_art9.txt',
        'frasi': ['la comunicazione unica per gli adempimenti di cui al presente articolo', 'nonché per l\'ottenimento del codice fiscale e della partita IVA'],
    },
    'pec': {
        'titolo': 'D.l. 179/2012, art. 5, comma 2: anche l\'impresa individuale che si iscrive al Registro delle imprese o all\'albo delle imprese artigiane indica il proprio domicilio digitale (PEC)',
        'url': NA + 'urn:nir:stato:decreto.legge:2012-10-18;179~art5!vig=2026-12-13',
        'file': 'norme/dl179_art5.txt',
        'frasi': ['è esteso alle imprese individuali che presentano domanda di prima iscrizione al registro delle imprese o all\'albo delle imprese artigiane'],
    },
    'agenzia': {
        'titolo': 'Agenzia delle Entrate: modello AA9/12 per l\'inizio attività delle persone fisiche, istruzioni del modello Redditi (quadro LM) e circolari sul forfettario (prassi; sito non leggibile da programmi)',
        'url': 'https://www.agenziaentrate.gov.it/',
        'file': None,
        'frasi': [],
    },
    'istat': {
        'titolo': 'ISTAT, classificazione ATECO 2025: struttura, tavola di raccordo con ATECO 2022 (aggiornamento 2026) ed elenco alfabetico In.ATECO (licenza CC BY 4.0)',
        'url': 'https://www.istat.it/classificazione/documenti-ateco/',
        'file': None,
        'frasi': [],
    },
}
NOTE = {
    'l207_12': 'Modifica non testuale: letta nelle note di aggiornamento (95) all\'art. 1 della legge 190/2014 su Normattiva e nel testo della legge 207/2024, art. 1, comma 12. Lo strumento usa 35.000 euro per chi applica il forfettario nel 2025 o nel 2026 e 30.000 euro dal 2027 (testo vigente e d.lgs. 117/2026, art. 233, lett. f), salvo modifiche della legge di bilancio 2027 in approvazione.',
    'dl124_58': 'La lettura dell\'Agenzia delle Entrate (acconti al 50% anche per i forfettari, che sono nel perimetro degli ISA) non è stata letta perché il sito blocca i programmi: da controllare a mano.',
    'agenzia': 'Non letto: il sito risponde «Access Denied» ai programmi, anche sul robots.txt, e il blocco è stato rispettato. Citato solo per il nome del modello AA9/12 e per la prassi.',
    'istat': 'File letti il 13/12/2026: StrutturaATECO-2025-IT-EN-1.xlsx, Aggiornamento-2026-Tavola-raccordo-bidirezionale-ATECO-2025-ATECO-2022-italiano.xlsx, In.ATECO_2026_1.xlsx. robots.txt di istat.it senza divieti.',
    'inps_ac': 'Le date delle rate sul minimale del 2027 non sono ancora uscite: lo strumento le calcola con la stessa regola del 2026 (16 maggio, 20 agosto, 16 novembre, 16 febbraio, spostate al primo giorno lavorativo) e lo dice.',
}

STOP = set('della delle degli dello dell nella nelle negli nello con per tra fra altri altre altro altra simili prodotti attivita servizi sono come anche escluso esclusi esclusa incluso inclusi parti articoli generi loro questi quale ecc eccetera'.split())


def norm(s):
    return unicodedata.normalize('NFD', str(s or '').lower()).encode('ascii', 'ignore').decode()


def gruppo_ateco2007(c):
    """Il gruppo dell'allegato 4 della legge 190/2014 per un codice ATECO 2007/2022 (stessa regola di regole.js)."""
    d, g, cl = c[:2], c[:4], c[:5]
    if d in ('10', '11'):
        return 1
    if d == '45':
        return 2
    if d == '46':
        return 6 if g == '46.1' else 2
    if d == '47':
        if cl == '47.81':
            return 3
        if g == '47.8':
            return 4
        return 2
    if d in ('41', '42', '43', '68'):
        return 5
    if d in ('55', '56'):
        return 7
    if d in ('64', '65', '66', '69', '70', '71', '72', '73', '74', '75', '85', '86', '87', '88'):
        return 8
    return 9


def scarica(url, dove):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=120) as r:
        open(dove, 'wb').write(r.read())
    time.sleep(1.2)


def testo_html(t):
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
    t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
    return re.sub(r'\s+', ' ', t)


def scarica_tutto():
    for d in (ISTAT, NORME, INPS):
        os.makedirs(d, exist_ok=True)
    for nome, url in SCARICA_ISTAT.items():
        print('ISTAT', nome)
        scarica(url, os.path.join(ISTAT, nome))
    for nome, url in SCARICA_INPS.items():
        print('INPS', nome)
        dove = os.path.join(INPS, nome)
        scarica(url, dove)
        subprocess.run(['pdftotext', '-layout', dove, dove.replace('.pdf', 'p.txt')], check=True)
    for nome, urn in SCARICA_NORME.items():
        print('Normattiva', nome)
        dove = os.path.join(NORME, nome + '.html')
        scarica(f'{NA}{urn}!vig={LETTO_IL}', dove)
        t = testo_html(open(dove, encoding='utf-8', errors='ignore').read())
        i = t.find(' Art. ')
        j = t.find('articolo precedente')
        open(os.path.join(NORME, nome + '.txt'), 'w', encoding='utf-8').write(t[i:j if j > i else len(t)])
    for nome, q in SCARICA_AKN.items():
        print('Normattiva (atto intero)', nome)
        dove = os.path.join(NORME, nome + '.xml')
        scarica(f'https://www.normattiva.it/do/atto/caricaAKN?{q}&dataVigenza={LETTO_IL.replace("-", "")}', dove)
        t = testo_html(open(dove, encoding='utf-8').read())
        open(os.path.join(NORME, nome + '.txt'), 'w', encoding='utf-8').write(t)
    # commi 54-89 dell'art. 1 della legge 190/2014
    t = open(os.path.join(NORME, 'l190_c54.txt'), encoding='utf-8').read()
    i = t.find(' 54. ')
    open(os.path.join(NORME, 'l190_54_89.txt'), 'w', encoding='utf-8').write(t[i:t.find(' 90. ', i)])
    print('Il testo unico 117/2026 (akn_tu117.txt, tu117_art377.txt) si scarica come in ~/dati-civici/dichiarazione/leggi.py.')


def ateco():
    import openpyxl
    wb = openpyxl.load_workbook(os.path.join(ISTAT, F_RACCORDO), read_only=True)
    corr = collections.defaultdict(list)
    tit25, tit22 = {}, {}
    for r in list(wb['ATECO 2025 vs ATECO 2022'].iter_rows(values_only=True))[1:]:
        c25, t25, c22, t22, comune = r[1], r[2], r[5], r[6], r[11]
        if not (c25 and len(c25) == 8):
            continue
        tit25[c25] = t25
        if c22 and len(c22) == 8:
            tit22[c22] = t22
            corr[c25].append((c22, (comune or '').replace('_x000D_', '').strip()))
    wb = openpyxl.load_workbook(os.path.join(ISTAT, F_STRUTTURA), read_only=True)
    struttura = {}
    for r in list(wb['ATECO 2025 Struttura'].iter_rows(values_only=True))[1:]:
        if r[1]:
            struttura[r[1]] = r[2]
    wb = openpyxl.load_workbook(os.path.join(ISTAT, F_INATECO), read_only=True)
    parole = collections.defaultdict(set)
    for r in list(wb['In.ATECO'].iter_rows(values_only=True))[1:]:
        if r[6] != 'Ateco 2025':
            continue
        for campo in (r[1], r[3]):
            for w in re.findall(r'[a-z]+', norm(campo)):
                if len(w) >= 4 and w not in STOP:
                    parole[r[5]].add(w)
    voci = []
    ambigue = 0
    for c in sorted(struttura, key=lambda k: [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', k)]):
        if len(c) != 8:
            continue
        titolo = struttura[c]
        cs = corr.get(c, [])
        per_gruppo = collections.OrderedDict()
        for c22, comune in cs:
            per_gruppo.setdefault(gruppo_ateco2007(c22), []).append(c22)
        gruppi = list(per_gruppo)
        # parole di ricerca: dall'elenco alfabetico e dai titoli ATECO 2022 corrispondenti
        ps = set(parole.get(c, set()))
        for c22, _ in cs:
            for w in re.findall(r'[a-z]+', norm(tit22.get(c22, ''))):
                if len(w) >= 4 and w not in STOP:
                    ps.add(w)
        for w in re.findall(r'[a-z]+', norm(titolo)):
            ps.discard(w)
        voce = [c, titolo, gruppi, ' '.join(sorted(ps))]
        if len(gruppi) > 1:
            ambigue += 1
            alt = []
            # prima il gruppo dei codici della stessa divisione (le prime due cifre), poi gli altri
            ordine = sorted(per_gruppo.items(), key=lambda kv: (0 if any(x[:2] == c[:2] for x in kv[1]) else 1, -len(kv[1])))
            voce[2] = [g for g, _ in ordine]
            for g, codici in ordine:
                righe = []
                for c22 in codici:
                    comune = next(x for k, x in cs if k == c22)
                    comune = re.sub(r'\s+', ' ', comune.replace('•', '').replace('- ', '· ')).strip(' ·')
                    righe.append([c22, tit22.get(c22, ''), comune[:160] + ('…' if len(comune) > 160 else '')])
                alt.append([g, righe])
            voce.append(alt)
        voci.append(voce)
    uscita = {
        'nota': 'Sottocategorie ATECO 2025 (sei cifre) con i gruppi dell\'allegato 4 della legge 190/2014 ricavati dai codici ATECO 2022 corrispondenti nella tavola di raccordo ISTAT. Voce: [codice, titolo, gruppi, parole di ricerca, alternative se i gruppi sono più di uno: [gruppo, [[codice ATECO 2022, titolo, contenuto in comune]]]]. Generato da scripts/partita-iva-dati.py.',
        'fonte': 'ISTAT, ATECO 2025: struttura, tavola di raccordo ATECO 2025-ATECO 2022 (aggiornamento 2026), elenco alfabetico In.ATECO 2026',
        'licenza': 'CC BY 4.0 (ISTAT)',
        'letto_il': LETTO_IL,
        'voci': voci,
    }
    dove = os.path.join(QUI, 'ateco.json')
    json.dump(uscita, open(dove, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'ateco.json: {len(voci)} sottocategorie, {ambigue} con più gruppi, {os.path.getsize(dove) // 1024} KB')


def fonti():
    errori = []
    uscita = {'verificato_il': LETTO_IL, 'nota': 'Ogni norma e circolare usata da partita-iva/src/regole.js, con le frasi ritrovate nel testo letto (Normattiva, testo vigente al 13/12/2026; INPS; ISTAT). Il sito dell\'Agenzia delle Entrate blocca i programmi e non è stato letto.', 'fonti': {}}
    for k, f in FONTI.items():
        controllate = []
        da = [(f['file'], f['frasi'])] if f['file'] else []
        if f.get('extra'):
            da.append(tuple(f['extra']))
        for file, frasi in da:
            p = os.path.join(GREZZI, file)
            if not os.path.exists(p):
                errori.append(f'{k}: manca {p} (lancia con --scarica)')
                continue
            t = re.sub(r'\s+', ' ', open(p, encoding='utf-8', errors='ignore').read())
            for fr in frasi:
                if re.sub(r'\s+', ' ', fr) not in t:
                    errori.append(f'{k}: frase non trovata in {file}: «{fr}»')
                else:
                    controllate.append(fr)
        uscita['fonti'][k] = {'titolo': f['titolo'], 'url': f['url'], 'letto_il': LETTO_IL if f['file'] else None, 'frasi_ritrovate': controllate, 'nota': NOTE.get(k, '')}
    if errori:
        print('\n'.join(errori))
        sys.exit(1)
    json.dump(uscita, open(os.path.join(QUI, 'fonti.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # la stessa cosa come modulo per le regole (src/dati/fonti.js), così pagina, test e server MCP la importano
    os.makedirs(os.path.join(REPO, 'partita-iva', 'src', 'dati'), exist_ok=True)
    corto = {k: {'titolo': v['titolo'], 'url': v['url']} for k, v in uscita['fonti'].items()}
    open(os.path.join(REPO, 'partita-iva', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(
        '// Scritto da scripts/partita-iva-dati.py da partita-iva/dati/fonti.json: non modificare a mano.\n'
        f"export const VERIFICATO = '{LETTO_IL}';\nexport default " + json.dumps(corto, ensure_ascii=False, indent=1) + ';\n')
    print(f'fonti.json: {len(FONTI)} fonti, tutte le frasi ritrovate')


if __name__ == '__main__':
    os.makedirs(QUI, exist_ok=True)
    if '--scarica' in sys.argv:
        scarica_tutto()
    ateco()
    fonti()
