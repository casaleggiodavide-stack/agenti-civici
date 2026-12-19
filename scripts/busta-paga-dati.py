#!/usr/bin/env python3
"""Leggo la mia busta paga: fonti verificate.

Uso: python3 -I -B scripts/busta-paga-dati.py

Per ogni norma, circolare o pagina usata da busta-paga/src/regole.js controlla che le frasi con le
cifre usate dalle regole compaiano nel testo letto (copie di lavoro in ~/dati-civici/busta-paga/,
fuori dal repository; i codici e qualche articolo sono quelli già letti per lavoro/ e incidente/) e scrive
busta-paga/dati/fonti.json e busta-paga/src/dati/fonti.js. Se una frase manca si ferma con errore.

Le cifre dell'anno stanno in una sola costante (P in busta-paga/src/regole.js); scaglioni IRPEF,
detrazione da lavoro, somma esente, ulteriore detrazione e addizionali sono importati da
tasse/src/regole.js, così i due strumenti danno sempre lo stesso conto.

Lettura dei siti (robots.txt letti il 19/12/2026, prima delle pagine; copie in ~/dati-civici/busta-paga/robots/):
  - www.normattiva.it: consentito tutto tranne /ricerca/ e /mfr/ricerca/ (non usate);
  - www.inps.it: consentito tutto tranne /content/dam/inps-site/moduli/*.pdf (non usati);
  - servizi2.inps.it: vietata solo una pagina di accesso (non usata);
  - www.agenziaentrate.gov.it: risponde 403 anche al robots.txt: NON viene letto.
User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta, pausa di 1 secondo.
"""
import html
import json
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CASA = os.path.expanduser('~/dati-civici')
N = 'busta-paga/norme/'
I = 'busta-paga/inps/'
LETTO = '2026-12-19'
NA = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:'
V = f'!vig={LETTO}'
TUIR = NA + 'decreto.presidente.repubblica:1986-12-22;917'
CC = NA + 'regio.decreto:1942-03-16;262'
CPC = NA + 'regio.decreto:1940-10-28;1443'
L199 = NA + 'legge:2025-12-30;199~art1'
L207 = NA + 'legge:2024-12-30;207~art1'

# chiave: (titolo, indirizzo, file letto, frasi da ritrovare, data di lettura)
F = {
    'tuir11': ('TUIR (DPR 917/1986), art. 11, comma 1: scaglioni e aliquote IRPEF', f'{TUIR}~art11{V}', N + 'tuir11.txt',
               ['fino a 28.000 euro, 23 per cento', '33 per cento', 'oltre 50.000 euro, 43 per cento'], LETTO),
    'tuir12': ('TUIR, art. 12: detrazioni per coniuge, figli da 21 a 30 anni (o con disabilità) e genitori conviventi a carico', f'{TUIR}~art12{V}', N + 'tuir12.txt',
               ['800 euro, diminuiti del prodotto tra 110 euro', '690 euro, se il reddito complessivo è superiore a 15.000 euro', '950 euro per ciascun figlio', 'di età pari o superiore a 21 anni ma inferiore a 30 anni', 'l\'importo di 95.000 euro è aumentato per tutti di 15.000 euro', '750 euro, da ripartire', 'non superiore a 2.840,51 euro', 'elevato a 4.000 euro'], LETTO),
    'tuir13': ('TUIR, art. 13, commi 1, 1.1 e 6: detrazione per lavoro dipendente', f'{TUIR}~art13{V}', N + 'tuir13.txt',
               ['1.955 euro', 'non può essere inferiore a 690 euro', 'non può essere inferiore a 1.380 euro', '1.910 euro, aumentata del prodotto tra 1.190 euro', 'importo pari a 65 euro', 'rapportata al periodo di lavoro nell\'anno'], LETTO),
    'tuir51': ('TUIR, art. 51, commi 2 e 3: contributi, buoni pasto, welfare e altre somme che non fanno reddito', f'{TUIR}~art51{V}', N + 'tuir51.txt',
               ['i contributi previdenziali e assistenziali versati dal datore di lavoro o dal lavoratore', 'euro 4, aumentato a euro 10', '3.615,20'], LETTO),
    'integrativo': ('D.L. 3/2020, art. 1: trattamento integrativo di 1.200 euro', f'{NA}decreto.legge:2020-02-05;3~art1{V}', N + 'dl3_1.txt',
                    ['1.200 euro a decorrere dall\'anno 2021', 'superiore a 15.000 euro ma non a 28.000 euro', 'diminuita dell\'importo di 75 euro', 'in otto rate di pari ammontare'], LETTO),
    'cuneo': ('Legge 207/2024, art. 1, commi 4-9: somma esente fino a 20.000 euro di reddito e ulteriore detrazione fino a 40.000', f'{L207}-com4{V}', N + 'l207.txt',
              ['7,1 per cento', '5,3 per cento', '4,8 per cento', 'a 1.000 euro, se l\'ammontare del reddito complessivo è superiore a 20.000 euro ma non a 32.000 euro', 'in dieci rate di pari ammontare'], LETTO),
    'fringe': ('Legge 207/2024, art. 1, commi 390-391: beni, bollette e affitto rimborsati dal datore esenti fino a 1.000 euro (2.000 con figli a carico) nel 2025-2027', f'{L207}-com390{V}', 'partita-iva/norme/akn_l207.txt',
               ['entro il limite complessivo di 1.000 euro', 'elevato a 2.000 euro per i lavoratori dipendenti con figli'], '2026-12-13'),
    'l199_3': ('Legge 199/2025 (bilancio 2026), art. 1, comma 3: seconda aliquota IRPEF dal 35% al 33%', f'{L199}-com3{V}', N + 'l199.txt', ['«35 per cento» sono sostituite dalle seguenti: «33 per cento»'], LETTO),
    'rinnovi': ('Legge 199/2025, art. 1, comma 7: imposta del 5% sugli aumenti dei rinnovi contrattuali pagati nel 2026, per i dipendenti privati fino a 33.000 euro di reddito da lavoro nel 2025', f'{L199}-com7{V}', N + 'l199.txt',
                ['gli incrementi retributivi corrisposti ai lavoratori dipendenti nell\'anno 2026', 'sottoscritti dal 1° gennaio 2024 al 31 dicembre 2026', 'pari al 5 per cento', 'non superiore a 33.000 euro', 'salva espressa rinuncia scritta'], LETTO),
    'premi': ('Legge 199/2025, art. 1, comma 9: premi di produttività tassati all\'1% fino a 5.000 euro nel 2026 e 2027', f'{L199}-com9{V}', N + 'l199.txt', ['entro il limite di importo complessivo di 5.000 euro, con l\'aliquota ridotta all\'1 per cento'], LETTO),
    'notturno': ('Legge 199/2025, art. 1, commi 10-11: maggiorazioni per notte, festivi e turni tassate al 15% fino a 1.500 euro nel 2026, per i dipendenti privati fino a 40.000 euro di reddito da lavoro nel 2025', f'{L199}-com10{V}', N + 'l199.txt',
                 ['pari al 15 per cento le somme corrisposte, entro il limite annuo di 1.500 euro', 'non superiore, nell\'anno 2025, a 40.000 euro'], LETTO),
    'accessorio': ('Legge 199/2025, art. 1, comma 237: compensi accessori dei dipendenti pubblici non dirigenti tassati al 15% fino a 800 euro nel 2026, con reddito da lavoro fino a 50.000 euro', f'{L199}-com237{V}', N + 'akn_l199.txt',
                   ['entro il limite di 800 euro, a una imposta sostitutiva', 'pari al 15 per cento. Le disposizioni di cui al primo periodo si applicano con riferimento ai titolari di reddito di lavoro dipendente di importo non superiore a euro 50.000'], LETTO),
    'mamme': ('Legge 213/2023, art. 1, comma 180: fino al 31 dicembre 2026 le madri di tre o più figli con contratto a tempo indeterminato non pagano i contributi pensionistici, fino a 3.000 euro l\'anno', f'{NA}legge:2023-12-30;213~art1-com180{V}', N + 'akn_l213.txt',
              ['per i periodi di paga dal 1° gennaio 2024 al 31 dicembre 2026 alle lavoratrici madri di tre o piu\' figli con rapporto di lavoro dipendente a tempo indeterminato', 'nel limite massimo annuo di 3.000 euro'], LETTO),
    'ritenute': ('DPR 600/1973, art. 23, commi 2 e 3: come si calcola la ritenuta ogni mese, sulla tredicesima e al conguaglio', f'{NA}decreto.presidente.repubblica:1973-09-29;600~art23{V}', N + 'dpr600_23.txt',
                 ['ragguagliando al periodo di paga i corrispondenti scaglioni annui di reddito', 'sulle mensilità aggiuntive e sui compensi della stessa natura', 'entro il 28 febbraio dell\'anno successivo'], LETTO),
    'regionale': ('D.lgs. 446/1997, art. 50, commi 2 e 4: addizionale regionale, trattenuta l\'anno dopo in massimo 11 rate', f'{NA}decreto.legislativo:1997-12-15;446~art50{V}', N + 'dlgs446_50.txt', ['in un numero massimo di undici rate', 'è dovuta se per lo stesso anno l\'imposta sul reddito delle persone fisiche'], LETTO),
    'comunale': ('D.lgs. 360/1998, art. 1, commi 4 e 5: addizionale comunale, acconto del 30% da marzo in massimo 9 rate e saldo l\'anno dopo in massimo 11', f'{NA}decreto.legislativo:1998-09-28;360~art1{V}', N + 'dlgs360_1.txt',
                 ['L\'acconto è stabilito nella misura del 30 per cento', 'in un numero massimo di nove rate mensili, effettuate a partire dal mese di marzo', 'in un numero massimo di undici rate'], LETTO),
    'ivs': ('INPS, circolare n. 23 del 24 gennaio 2007: contributo pensionistico del 33%, di cui 9,19% a carico del lavoratore', 'https://servizi2.inps.it/servizi/Bussola/visualizzadoc.aspx?sVirtuaLURL=%2Fcircolari%2FCircolare+numero+23+del+24-1-2007.htm', I + 'c23-2007.txt', ['nella misura del 33% , di cui 9,19% a carico del lavoratore'], LETTO),
    'ivs2023': ('INPS, circolare n. 88 del 31 ottobre 2023: 9,19% a carico del lavoratore; fondo di integrazione salariale 0,17% (fino a 5 dipendenti) o 0,27% (oltre 5) a carico del dipendente', 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2023/10/Circolare_14306/Allegati/14431_Circolare-numero-88-del-31-10-2023.pdf', I + 'c88-2023.txt', ['di cui 9,19% a carico lavoratore', 'di cui 0,17% a carico del dipendente', 'di cui 0,27% a carico del dipendente'], LETTO),
    'apprendisti': ('INPS, circolare n. 108 del 14 novembre 2018, par. 3.3: contributo dell\'apprendista 5,84%', 'https://www.inps.it/bussola/VisualizzaDoc.aspx?sVirtualURL=/Circolari/Circolare+numero+108+del+14-11-2018.htm', I + 'c108-2018.txt', ['è quindi pari al 5,84%'], LETTO),
    'pubblici': ('INPS, i contributi dei dipendenti pubblici: Stato 8,80%, enti locali e sanità 8,85%, gestione credito 0,35%, TFS 2,50% a carico del lavoratore', 'https://www.inps.it/it/it/dettaglio-approfondimento.schede-informative.49902.i-contributi-dei-dipendenti-pubblici.html', I + 'dip-pubblici.html', ['CTPS 33 24,2 8,8', 'CPDEL 32,65 23,8 8,85', 'ENPAS (TFS) 9,6 7,1 2,5', 'GESTIONE CREDITO 0,35 -- 0,35', 'sull\'80% delle voci utili'], LETTO),
    'valori2026': ('INPS, circolare n. 6 del 30 gennaio 2026: prima fascia di retribuzione 56.224 euro (4.685 al mese) e massimale contributivo 122.295 euro per il 2026', 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/01/Circolare_15151/Allegati/16546_Circolare-numero-6-del-30-01-2026.pdf', 'disabilita/norme/inps-circ6-2026.txt', ['56.224,00', '4.685,00', '122.295,00'], '2026-12-13'),
    'uno': ('D.L. 384/1992, art. 3-ter: contributo aggiuntivo dell\'1% oltre la prima fascia di retribuzione', f'{NA}decreto.legge:1992-09-19;384~art3ter{V}', N + 'dl384_3ter.txt', ['una aliquota aggiuntiva nella misura di un punto percentuale'], LETTO),
    'massimale': ('Legge 335/1995, art. 2, comma 18: massimale contributivo per chi ha iniziato a versare dal 1996', f'{NA}legge:1995-08-08;335~art2{V}', N + 'l335_2.txt', ['è stabilito un massimale annuo della base contributiva e pensionabile'], LETTO),
    'cigs': ('D.lgs. 148/2015, art. 23: contributo per la cassa integrazione straordinaria, 0,30% a carico del lavoratore', f'{NA}decreto.legislativo:2015-09-14;148~art23{V}', N + 'dlgs148_23.txt', ['0,30 per cento a carico del lavoratore', 'mediamente più di quindici dipendenti'], LETTO),
    'fis': ('D.lgs. 148/2015, artt. 29 (comma 8) e 33: fondo di integrazione salariale, 0,50% o 0,80%, per un terzo a carico del lavoratore', f'{NA}decreto.legislativo:2015-09-14;148~art29{V}', N + 'dlgs148_29.txt', ['fissata allo 0,50 per cento', 'allo 0,80 per cento'], LETTO),
    'tfr': ('Codice civile, art. 2120: TFR, retribuzione dell\'anno divisa per 13,5', f'{CC}~art2120', 'lavoro/norme/cc2120-art.txt', ['divisa per 13,5'], '2026-12-05'),
    'tfr_contributo': ('Legge 297/1982, art. 3: contributo dello 0,50% che il datore toglie dalla quota di TFR', f'{NA}legge:1982-05-29;297~art3{V}', N + 'l297_3.txt', ['nella misura dello 0,30 per cento della retribuzione imponibile', 'nella misura ulteriore dello 0,20 per cento', 'detraggono per ciascun lavoratore l\'importo della contribuzione aggiuntiva'], LETTO),
    'busta': ('Legge 4/1953, artt. 1 e 3: la busta paga va consegnata insieme allo stipendio, con le trattenute una per una', f'{NA}legge:1953-01-05;4~art1{V}', N + 'l4_1.txt', ['distintamente, le singole trattenute', 'con esclusione dei dirigenti'], LETTO),
    'busta2': ('Legge 4/1953, art. 2: le voci della busta paga devono corrispondere alle registrazioni del datore', f'{NA}legge:1953-01-05;4~art2{V}', N + 'l4_2.txt', ['debbono corrispondere esattamente alle registrazioni'], LETTO),
    'sanzioni': ('Legge 4/1953, art. 5: sanzione da 150 a 900 euro per la busta non consegnata, in ritardo o inesatta', f'{NA}legge:1953-01-05;4~art5{V}', N + 'l4_5.txt', ['omissione o inesattezza nelle registrazioni', 'da 150 a 900 euro'], LETTO),
    'prescrizione': ('Codice civile, art. 2948, n. 4: gli stipendi si prescrivono in cinque anni', f'{CC}~art2948', 'lavoro/norme/cc2948-art.txt', ['Si prescrivono in cinque anni'], '2026-12-05'),
    'interruzione': ('Codice civile, art. 2943: la richiesta scritta di pagamento interrompe la prescrizione', f'{CC}~art2943', 'incidente/norme/cc2943.txt', ['ogni altro atto che valga a costituire in mora il debitore'], '2026-12-13'),
    'mora': ('Codice civile, art. 1219: la richiesta scritta mette in mora il debitore', f'{CC}~art1219', 'lavoro/norme/cc1219-art.txt', ['mediante intimazione o richiesta fatta per iscritto'], '2026-12-05'),
    'interessi': ('Codice di procedura civile, art. 429, comma 3: interessi e rivalutazione sui crediti di lavoro', f'{CPC}~art429', 'lavoro/norme/cpc429-art.txt', ['con decorrenza dal giorno della maturazione del diritto'], '2026-12-05'),
    'contributi5': ('Legge 335/1995, art. 3, comma 9: i contributi non versati si prescrivono in cinque anni, salvo denuncia del lavoratore', f'{NA}legge:1995-08-08;335~art3{V}', N + 'l335_3.txt', ['tale termine è ridotto a cinque anni salvi i casi di denuncia del lavoratore'], LETTO),
    'fondo': ('D.lgs. 252/2005, art. 8, comma 4: contributi al fondo pensione deducibili fino a 5.300 euro dal 2026', f'{NA}decreto.legislativo:2005-12-05;252~art8{V}', N + 'dlgs252_8.txt', ['A decorrere dal periodo d\'imposta 2026, il limite di cui al primo periodo è innalzato a euro 5.300'], LETTO),
    'cessione': ('DPR 180/1950, art. 5: la cessione dello stipendio arriva al massimo a un quinto del netto', f'{NA}decreto.presidente.repubblica:1950-01-05;180~art5', N + 'dpr180_5.txt', ['fino al quinto dell\'ammontare di tali emolumenti valutato al netto di ritenute'], LETTO),
}

errori, fonti = [], {}
norma = lambda t: re.sub(r'\s+', ' ', t.replace('’', "'").replace('((', '').replace('))', '')).strip()
for k, (titolo, url, file, frasi, letto) in F.items():
    t = open(os.path.join(CASA, file), encoding='utf-8', errors='ignore').read()
    if file.endswith('.html'):
        t = re.sub(r'<script.*?</script>|<style.*?</style>', '', t, flags=re.S)
        t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
    t = norma(t)
    for f in frasi:
        if norma(f) not in t:
            errori.append(f'{k}: «{f}» non trovata in {file}')
    fonti[k] = {'titolo': titolo, 'url': url, 'letto_il': letto, 'frasi_ritrovate': frasi}
if errori:
    sys.exit('\n'.join(errori))

DATI = os.path.join(REPO, 'busta-paga', 'dati')
SRC = os.path.join(REPO, 'busta-paga', 'src', 'dati')
os.makedirs(DATI, exist_ok=True)
os.makedirs(SRC, exist_ok=True)
json.dump({'verificato_il': LETTO, 'nota': 'Fonti usate da busta-paga/src/regole.js con le frasi ritrovate nel testo letto. Scaglioni, detrazione da lavoro, taglio del cuneo e addizionali sono importati da tasse/. Il sito dell\'Agenzia delle Entrate rifiuta i programmi e non è stato letto.', 'fonti': fonti},
          open(os.path.join(DATI, 'fonti.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
leggere = {k: {'titolo': v['titolo'], 'url': v['url']} for k, v in fonti.items()}
open(os.path.join(SRC, 'fonti.js'), 'w', encoding='utf-8').write(
    '// Fonti verificate per «Leggo la mia busta paga». File generato da scripts/busta-paga-dati.py: non modificarlo a mano.\n\n'
    f'export const VERIFICATO = {json.dumps(LETTO)};\nexport default {json.dumps(leggere, ensure_ascii=False, indent=1)};\n')
print(len(fonti), 'fonti verificate')
