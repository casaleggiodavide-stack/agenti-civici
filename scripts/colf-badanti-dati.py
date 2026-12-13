#!/usr/bin/env python3
"""Colf, badanti e baby sitter. Prepara i dati dello strumento.

Uso:
  python3 -I -B scripts/colf-badanti-dati.py              rigenera colf-badanti/src/dati/fonti.js da colf-badanti/dati/fonti.json
  python3 -I -B scripts/colf-badanti-dati.py --verifica   prima rilegge le fonti e controlla che i numeri ci siano ancora

1. colf-badanti/dati/fonti.json contiene ogni numero (minimi, vitto e alloggio, fasce e importi dei
   contributi INPS, Cassa Colf, regole del contratto collettivo, limiti fiscali, bonus per gli anziani)
   e ogni regola in testo semplice con la sua fonte. Lo si aggiorna a mano quando esce una tabella
   nuova (minimi a gennaio, circolare INPS a gennaio-febbraio) e si rilancia lo script.
2. Con --verifica lo script riscarica, una richiesta per volta con 1,2 secondi di pausa e User-Agent
   PolpoCivico/1.0, e copia in ~/dati-civici/colf-badanti/ (fuori dal repository):
   - la circolare INPS n. 9/2026 (PDF; robots.txt di inps.it vieta solo /content/dam/inps-site/moduli/*.pdf);
   - la tabella dei minimi 2026 del Ministero del Lavoro nella copia di informazionefiscale.it
     (robots.txt senza divieti per gli agenti AI; il sito lavoro.gov.it li vieta e NON viene letto);
   - il testo del CCNL 28/10/2025 pubblicato da lavorodomestico.assindatcolf.it (robots.txt senza divieti);
   - gli articoli di legge su Normattiva (robots.txt: vietate solo /ricerca/ e /mfr/ricerca/), testo
     vigente alla data di oggi.
   Poi controlla che ogni numero di fonti.json compaia nel testo letto. Serve pdftotext (poppler).
   Se un controllo fallisce stampa cosa rileggere a mano ed esce con errore, senza scrivere niente.
"""
import html
import http.cookiejar
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from datetime import date

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTI = os.path.join(REPO, 'colf-badanti', 'dati', 'fonti.json')
USCITA = os.path.join(REPO, 'colf-badanti', 'src', 'dati', 'fonti.js')
GREZZI = os.path.expanduser('~/dati-civici/colf-badanti')
UA = 'PolpoCivico/1.0 (strumenti civici)'

PDF = {
    'inps': 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/02/Circolare_15154/Allegati/16551_Circolare-numero-9-del-03-02-2026.pdf',
    'minimi': 'https://www.informazionefiscale.it/IMG/pdf/tabella-lavoro-domestico-2026.pdf',
    'ccnl': 'https://lavorodomestico.assindatcolf.it/wp-content/uploads/2026/04/CCNL.pdf',
}
# Articoli di legge: indirizzo Normattiva (vigente oggi) e frase che deve esserci.
NORME = [
    ('urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art10', "fino all'importo di lire 3.000.000, i medesimi oneri versati per gli addetti ai servizi domestici"),
    ('urn:nir:stato:decreto.del.presidente.della.repubblica:1986-12-22;917~art15', 'per un importo non superiore a 2.100 euro, sostenute per gli addetti all\'assistenza personale nei casi di non autosufficienza'),
    ('urn:nir:stato:decreto.legislativo:2024-03-15;29~art34', 'dal 1° gennaio 2025 al 31 dicembre 2026, una prestazione universale'),
    ('urn:nir:stato:decreto.legislativo:2024-03-15;29~art36', 'pari ad euro 850 mensili'),
    ('urn:nir:stato:decreto.legge:2024-03-02;19~art29', 'fino al 31 dicembre 2025, in caso di assunzioni o trasformazioni a tempo indeterminato di contratti di lavoro domestico'),
]


def apri():
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    op.addheaders = [('User-Agent', UA)]
    return op


def scarica(url, nome):
    os.makedirs(GREZZI, exist_ok=True)
    percorso = os.path.join(GREZZI, nome)
    with apri().open(url, timeout=90) as r, open(percorso, 'wb') as f:
        f.write(r.read())
    time.sleep(1.2)
    return percorso


def testo_pdf(percorso):
    return subprocess.run(['pdftotext', '-layout', percorso, '-'], capture_output=True, text=True, check=True).stdout


def testo_html(corpo):
    s = re.sub(r'(?s)<script.*?</script>|<style.*?</style>', '', corpo)
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s)).replace('’', "'")
    return re.sub(r'\s+', ' ', s)


def virgola(n):
    s = f'{n:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return s


def verifica(d):
    mancanti = []
    print('leggo la circolare INPS', flush=True)
    inps = testo_pdf(scarica(PDF['inps'], 'inps-circolare-9-2026.pdf'))
    for f in d['inps']['fasce'] + [d['inps']['oltre24']]:
        for k in ('convenzionale', 'con_cuaf', 'senza_cuaf', 'lavoratore', 'td_con_cuaf', 'td_senza_cuaf'):
            if virgola(f[k]) not in inps:
                mancanti.append(f'INPS: {k} {virgola(f[k])} non trovato nella circolare')
    for f in d['inps']['fasce'][:2]:
        if virgola(f['fino']) not in inps:
            mancanti.append(f"INPS: soglia {virgola(f['fino'])} non trovata")
    print('leggo la tabella dei minimi', flush=True)
    tab = testo_pdf(scarica(PDF['minimi'], 'tabella-minimi-2026-ministero.pdf')).replace('.', '')
    print('leggo il CCNL', flush=True)
    ccnl = testo_pdf(scarica(PDF['ccnl'], 'ccnl-2025.pdf'))
    m = d['minimi']
    numeri = []
    for liv, x in m['livelli'].items():
        numeri += [x['conviventi'], x['orario']] + ([x['tabella_b']] if 'tabella_b' in x else []) + ([x['funzione']] if 'funzione' in x else [])
    numeri += list(m['baby_sitter'].values()) + list(m['piu_non_autosufficienti'].values()) + [m['uni']['mensile'], m['presenza_notturna']]
    numeri += list(m['notturna'].values()) + list(m['sostituti_riposi_orario'].values())
    numeri += [d['vitto_alloggio'][k] for k in ('pranzo_colazione', 'alloggio', 'totale')]
    for n in numeri:
        if virgola(n).replace('.', '') not in tab:
            mancanti.append(f'minimi: {virgola(n)} non trovato nella tabella ministeriale')
    for frase in ['26 giorni', 'diviso per 13,5', 'to del 4% sulla retribuzione minima', 'fissato in 7', 'euro 0,06 dei quali 0,02', '54 ore settimanali', '40 ore', '30 giorni di lavoro effettivo']:
        if frase not in re.sub(r'\s+', ' ', ccnl):
            mancanti.append(f'CCNL: «{frase}» non trovato')
    oggi = date.today().isoformat()
    for urn, frase in NORME:
        url = f'https://www.normattiva.it/uri-res/N2Ls?{urn}!vig={oggi}'
        print('leggo', urn, flush=True)
        with apri().open(url, timeout=90) as r:
            t = testo_html(r.read().decode('utf-8', 'replace'))
        time.sleep(1.2)
        if frase not in t:
            mancanti.append(f'{urn}: «{frase[:60]}…» non trovato')
    if mancanti:
        print('\nDA RILEGGERE A MANO:\n' + '\n'.join(mancanti))
        sys.exit(1)
    d['verificato_il'] = oggi
    with open(FONTI, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('fonti verificate il', oggi)


def costruisci(d):
    os.makedirs(os.path.dirname(USCITA), exist_ok=True)
    with open(USCITA, 'w', encoding='utf-8') as f:
        f.write('// Fonti verificate per «Colf, badanti e baby sitter». File generato da\n')
        f.write('// scripts/colf-badanti-dati.py da colf-badanti/dati/fonti.json: non modificarlo a mano.\n\n')
        f.write('export default ' + json.dumps(d, ensure_ascii=False, indent=1) + ';\n')
    print('scritto', os.path.relpath(USCITA, REPO))


if __name__ == '__main__':
    with open(FONTI, encoding='utf-8') as f:
        dati = json.load(f)
    if '--verifica' in sys.argv:
        verifica(dati)
    costruisci(dati)
