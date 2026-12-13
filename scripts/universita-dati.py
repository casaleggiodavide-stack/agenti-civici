#!/usr/bin/env python3
"""Università: tasse e borse di studio. Prepara i dati dello strumento.

Uso: python3 -I -B scripts/universita-dati.py

1. Gli enti per il diritto allo studio (universita/dati/enti.json). Se esistono le letture
   in ~/dati-civici/universita/enti/{nord,centro,sud}.json (fatte il 13/12/2026 con
   User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta, rispettando
   il robots.txt di ogni sito, anche i divieti rivolti ai crawler di intelligenza
   artificiale), le riunisce in enti.json aggiungendo l'area (Regione o Provincia autonoma),
   le fasce della tassa regionale scritte nei bandi 2026/27 e le note pubbliche qui sotto.
   Senza quei file usa enti.json così com'è.
2. Le fonti verificate (universita/dati/fonti.json, norme lette a mano su Normattiva e sul
   sito del Ministero dell'università e della ricerca il 13/12/2026).
3. Scrive i moduli universita/src/dati/enti.js e universita/src/dati/fonti.js che usano le
   regole nel browser, nei test e nel server MCP.

Ogni anno, tra febbraio e luglio, escono i decreti del Ministero (soglie ISEE/ISPE e importi
minimi delle borse) e i bandi regionali dell'anno accademico successivo: si aggiornano
fonti.json e le letture degli enti, poi si rilancia questo script.
"""
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARTELLA = os.path.join(REPO, 'universita')
LETTURE = os.path.expanduser('~/dati-civici/universita/enti')

# Le aree: 19 Regioni e 2 Province autonome (la tassa e le borse sono provinciali in Trentino-Alto Adige).
AREE = [
    ('piemonte', 'Piemonte'), ('valle-aosta', "Valle d'Aosta"), ('lombardia', 'Lombardia'), ('liguria', 'Liguria'),
    ('trento', 'Provincia autonoma di Trento'), ('bolzano', 'Provincia autonoma di Bolzano'), ('veneto', 'Veneto'),
    ('friuli', 'Friuli Venezia Giulia'), ('emilia', 'Emilia-Romagna'), ('toscana', 'Toscana'), ('umbria', 'Umbria'),
    ('marche', 'Marche'), ('lazio', 'Lazio'), ('abruzzo', 'Abruzzo'), ('molise', 'Molise'), ('campania', 'Campania'),
    ('puglia', 'Puglia'), ('basilicata', 'Basilicata'), ('calabria', 'Calabria'), ('sicilia', 'Sicilia'), ('sardegna', 'Sardegna'),
]
PER_NOME = {n: i for i, n in AREE}

# Fasce della tassa regionale 2026/27 scritte in un atto ufficiale letto (bando, delibera, pagina dell'ente).
# [ISEE fino a (incluso), euro]; l'ultima fascia ha None. «unica» = un solo importo.
VENETO = {'unica': 192, 'fonte': "Bando borse 2026/27 dell'Università Ca' Foscari (tassa regionale del Veneto)"}
TASSE = {
    'Regione Lombardia': {'fasce': [[26887.93, 130], [53775.88, 160], [None, 190]], 'fonte': 'DGR Lombardia XII/6298 del 15/6/2026'},
    'ADISU Puglia': {'fasce': [[26000, 146], [52000, 170], [None, 195]], 'fonte': 'Bando ADISU Puglia 2026/27, art. 23 (DGR 848/2026)'},
    'ADISURC': {'fasce': [[25500, 130], [51000, 151], [None, 173]], 'fonte': 'ADISURC, pagina della tassa regionale (dal 2026/27)'},
    'Fondazione UMG': {'fasce': [[23508.78, 130], [47017.55, 140], [None, 160]], 'fonte': 'Bando Fondazione UMG 2026/27 (L.R. Calabria 34/2001)'},
    'DSU Toscana': {'unica': 140, 'fonte': 'Bando DSU Toscana 2026/27, art. 19'},
    'DiSCo Lazio': {'unica': 140, 'fonte': 'DiSCo Lazio, pagina della tassa regionale'},
    'ARDSU Basilicata': {'unica': 140, 'fonte': 'ARDSU Basilicata, pagina della tassa regionale (L.R. 35/2012)'},
    'ESU Padova': VENETO, 'UniPD': VENETO, 'ESU Venezia': VENETO, "Ca' Foscari": VENETO, 'IUAV': VENETO, 'ESU Verona': VENETO, 'UniVR': VENETO,
}

# Note pubbliche per area (italiano semplice, nessun giudizio).
NOTE = {
    'lombardia': "In Lombardia non c'è un ente regionale: la borsa la chiedi alla tua università, con il suo bando e la sua scadenza. Soglie e tassa le fissa la Regione.",
    'veneto': "In Veneto la borsa degli universitari la chiedi alla tua università; le ESU gestiscono alloggi, mense e le borse di conservatori e accademie.",
    'calabria': "In Calabria la borsa la gestisce l'ateneo: l'Università della Calabria, la Fondazione Università Magna Graecia per Catanzaro, la Mediterranea per Reggio Calabria.",
    'bolzano': "Il 13 dicembre 2026 il sito della Provincia non rispondeva: bando e scadenza sono da controllare sul sito.",
    'valle-aosta': "La Regione ha due bandi: VDA1 con le soglie nazionali e VDA2 con ISEE fino a 44.968 euro, non cumulabili.",
}
NOTE_ENTE = {
    'ADSU Chieti-Pescara': "Dati non letti: il sito chiede di non essere letto dagli assistenti automatici. Bando e scadenza sono sul sito dell'ente.",
    'ESU Venezia': "Il sito non si lascia leggere senza browser: per Ca' Foscari e Iuav la borsa si chiede all'ateneo.",
}


def da_letture():
    righe = []
    for nome in ('nord', 'centro', 'sud'):
        p = os.path.join(LETTURE, f'{nome}.json')
        if not os.path.exists(p):
            return None
        righe += json.load(open(p, encoding='utf-8'))
    enti = []
    for e in righe:
        area = PER_NOME.get(e['regione'])
        if not area:
            sys.exit(f"area sconosciuta: {e['regione']}")
        s = e.get('soglie_bando') or {}
        enti.append({
            'area': area, 'breve': e['breve'], 'ente': e['ente'], 'sedi': e.get('sedi') or [],
            'sito': e['sito'], 'bando': e.get('bando'), 'scadenza': e.get('scadenza'),
            'scadenze_note': e.get('scadenze_note') or '', 'tassa_testo': e.get('tassa_regionale'),
            'tassa': TASSE.get(e['breve']), 'soglie': {'isee': s.get('isee'), 'ispe': s.get('ispe')},
            'nota': NOTE_ENTE.get(e['breve'], ''), 'robots': e.get('robots'), 'letto': e.get('letto'),
            'fonte': e.get('fonte_dati'),
        })
    return {'letto_il': '2026-12-13', 'anno_accademico': '2026/2027',
            'metodo': "Siti ufficiali degli enti per il diritto allo studio, degli atenei e delle Regioni letti il 13/12/2026 con User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta con pausa, dopo il robots.txt di ogni dominio. Dove il robots.txt vieta la lettura ai crawler di intelligenza artificiale il sito non è stato letto e i dati restano vuoti.",
            'aree': [{'id': i, 'nome': n, 'nota': NOTE.get(i, '')} for i, n in AREE], 'enti': enti}


def controlla(d):
    errori = []
    aree = {a['id'] for a in d['aree']}
    for e in d['enti']:
        if e['area'] not in aree:
            errori.append(f"{e['breve']}: area {e['area']}")
        if not e['sito'].startswith('https://'):
            errori.append(f"{e['breve']}: sito non https")
        if e['scadenza'] and not (len(e['scadenza']) == 10 and e['scadenza'][4] == '-'):
            errori.append(f"{e['breve']}: scadenza {e['scadenza']}")
        t = e.get('tassa')
        if t and 'fasce' in t:
            limiti = [f[0] for f in t['fasce'][:-1]]
            if limiti != sorted(limiti) or t['fasce'][-1][0] is not None or any(not 120 <= f[1] <= 200 for f in t['fasce']):
                errori.append(f"{e['breve']}: fasce della tassa non valide")
    for a in aree:
        if not any(e['area'] == a for e in d['enti']):
            errori.append(f'area senza ente: {a}')
    return errori


def fonti():
    d = json.load(open(os.path.join(CARTELLA, 'dati', 'fonti.json'), encoding='utf-8'))
    regole, errori = {}, []
    for r in d['regole']:
        if r['id'] in regole:
            errori.append(f"{r['id']}: id ripetuto")
        if not (r.get('norma') or {}).get('url') or not r['norma'].get('titolo'):
            errori.append(f"{r['id']}: norma senza titolo o url")
        regole[r['id']] = {k: r[k] for k in ('testo', 'norma', 'giorni') if k in r}
    return {'verificato': d['verificato_il'], 'valori': d['valori'], 'regole': regole}, errori


def scrivi(nome, intestazione, dati):
    out = f'// {intestazione}\n// File generato da scripts/universita-dati.py: non modificarlo a mano.\n\nexport default {json.dumps(dati, ensure_ascii=False, indent=1)};\n'
    open(os.path.join(CARTELLA, 'src', 'dati', nome), 'w', encoding='utf-8').write(out)


def main():
    percorso = os.path.join(CARTELLA, 'dati', 'enti.json')
    d = da_letture()
    if d is None:
        d = json.load(open(percorso, encoding='utf-8'))
    else:
        json.dump(d, open(percorso, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    f, errori = fonti()
    errori += controlla(d)
    if errori:
        sys.exit('\n'.join(errori))
    os.makedirs(os.path.join(CARTELLA, 'src', 'dati'), exist_ok=True)
    pubblici = {k: d[k] for k in ('letto_il', 'anno_accademico', 'aree')}
    pubblici['enti'] = [{k: e[k] for k in ('area', 'breve', 'ente', 'sedi', 'sito', 'bando', 'scadenza', 'scadenze_note', 'tassa_testo', 'tassa', 'soglie', 'nota')} for e in d['enti']]
    scrivi('enti.js', "Enti per il diritto allo studio universitario, bandi 2026/27 (letti il 13/12/2026).", pubblici)
    scrivi('fonti.js', "Fonti verificate per «Università: tasse e borse di studio».", f)
    print(len(d['enti']), 'enti in', len(d['aree']), 'aree,', len(f['regole']), 'regole')


main()
