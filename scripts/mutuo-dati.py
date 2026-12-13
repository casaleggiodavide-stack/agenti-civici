#!/usr/bin/env python3
"""Il mio mutuo: prepara i dati dello strumento (cartella mutuo/).

Uso: python3 -I -B scripts/mutuo-dati.py

Scrive due moduli, e nient'altro:
  mutuo/src/dati/soglie.js   i tassi soglia dell'usura per i mutui ipotecari, trimestre per
                             trimestre dal 2 aprile 1997 a oggi (a tasso fisso e a tasso variabile;
                             fino al 30 giugno 2004 una sola categoria)
  mutuo/src/dati/fonti.js    le norme verificate, da mutuo/dati/fonti.json

Da dove vengono i tassi soglia
  1. La serie storica della Banca d'Italia (file TEGM_serie_storica.zip, pagina «Tassi Effettivi
     Globali Medi (TEGM) ex L. 108/96», pubblicata il 18/6/2025, fino al terzo trimestre 2025).
  2. Per i trimestri successivi, la tabella allegata al comunicato trimestrale della Banca
     d'Italia (la stessa del decreto del MEF in Gazzetta Ufficiale): elenco COMUNICATI qui sotto.
     Quando esce un nuovo comunicato (fine marzo, giugno, settembre, dicembre) si aggiunge una
     riga a COMUNICATI e si rilancia lo script. Il primo trimestre 2027 uscirà a fine dicembre 2026.

Il file e i comunicati si scaricano una volta sola in ~/dati-civici/mutuo/grezzi/ (fuori dal
repository), con User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta e
5 secondi di pausa (il Crawl-delay del robots.txt della Banca d'Italia, letto il 13/12/2026:
nessun divieto per queste pagine né per gli agenti di intelligenza artificiale). Serve pdftotext
(poppler) per leggere i PDF.

Controllo: ogni soglia viene ricalcolata dal tasso medio con la regola di legge (L. 108/1996,
art. 2, comma 4: dal 14/5/2011 tasso medio + un quarto + 4 punti, con al massimo 8 punti di
differenza; prima tasso medio + metà) e deve coincidere con quella pubblicata (la serie storica
arrotonda a due decimali). Nel modulo si scrive la soglia ricalcolata, con i quattro decimali dei
decreti.
"""
import csv
import io
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
import zipfile

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/mutuo/grezzi')
UA = 'PolpoCivico/1.0 (strumenti civici)'
BDI = 'https://www.bancaditalia.it'
SERIE = BDI + '/compiti/vigilanza/compiti-vigilanza/tegm/TEGM_serie_storica.zip'
PAGINA_SERIE = BDI + '/compiti/vigilanza/compiti-vigilanza/tegm/index.html'
LETTO = '2026-12-13'

# I comunicati trimestrali dopo la serie storica: (pdf, data del comunicato)
COMUNICATI = [
    ('/media/comunicati/documenti/2025-02/cs-ril-trim-antiusura-30.09.2025.pdf', '2025-09-30'),
    ('/media/comunicati/documenti/2025-02/cs-ril-trim-antiusura-30.12.2025.pdf', '2025-12-30'),
    ('/media/comunicati/documenti/2026-01/cs-ril-trim-antiusura-31.03.2026.pdf', '2026-03-31'),
    ('/media/comunicati/documenti/2026-01/cs-ril-trim-antiusura-26.06.2026.pdf', '2026-06-26'),
    ('/media/comunicati/documenti/2026-02/cs-rilevazione-trim-antiusura-30.09.2026.pdf', '2026-09-30'),
]
# Refusi della serie storica, corretti con la data del decreto: il terzo trimestre 2020 finisce il 30/9
CORREZIONI = {'2020-09-01': '2020-09-30'}
TRIMESTRI = {'PRIMO': ('01-01', '03-31'), 'SECONDO': ('04-01', '06-30'), 'TERZO': ('07-01', '09-30'), 'QUARTO': ('10-01', '12-31')}


def scarica(url, dove):
    if os.path.exists(dove):
        return dove
    os.makedirs(os.path.dirname(dove), exist_ok=True)
    time.sleep(5)
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r, open(dove, 'wb') as f:
        f.write(r.read())
    return dove


def soglia_di_legge(tegm, dal):
    if dal >= '2011-05-14':
        return round(min(tegm * 1.25 + 4, tegm + 8), 4)
    return round(tegm * 1.5, 4)


def numero(s):
    return float(s.strip().replace('.', '').replace(',', '.'))


def da_serie():
    z = scarica(SERIE, os.path.join(GREZZI, 'TEGM_serie_storica.zip'))
    with zipfile.ZipFile(z) as zf:
        nome = next(n for n in zf.namelist() if n.lower().endswith('.csv'))
        testo = zf.read(nome).decode('latin-1')
    righe = []
    for r in csv.reader(io.StringIO(testo), delimiter=';'):
        if len(r) < 6 or 'MUTUI' not in r[2].upper():
            continue
        cat = r[2].upper()
        categoria = 'unica' if 'FISSO E VARIABILE' in cat else 'fisso' if 'FISSO' in cat else 'variabile'
        g, m, a = r[0].split('/'); dal = f'{a}-{m}-{g}'
        g, m, a = r[1].split('/'); al = f'{a}-{m}-{g}'
        al = CORREZIONI.get(al, al)
        righe.append({'dal': dal, 'al': al, 'categoria': categoria, 'tegm': numero(r[4]), 'pubblicata': numero(r[5]), 'fonte': 'serie'})
    return righe


def da_comunicato(percorso, data_comunicato):
    pdf = scarica(BDI + percorso, os.path.join(GREZZI, os.path.basename(percorso)))
    testo = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True, check=True).stdout
    m = re.search(r'VALIDI\s+PER\s+IL\s+(PRIMO|SECONDO|TERZO|QUARTO)\s+TRIMESTRE\s+(\d{4})', testo)
    if not m:
        sys.exit(f'{percorso}: trimestre di validità non trovato')
    dal, al = (f'{m.group(2)}-{x}' for x in TRIMESTRI[m.group(1)])
    righe = testo.splitlines()
    trovate = {}
    for i, riga in enumerate(righe):
        if 'Mutui con garanzia ipotecaria' not in riga:
            continue
        blocco = ' '.join(righe[i:i + 3])
        # la categoria può andare a capo dopo i numeri: vale la prima parola trovata nelle tre righe
        c = re.search(r'\b(fisso|variabile)\b', blocco)
        if not c:
            continue
        categoria = c.group(1)
        n = re.search(r'intera distribuzione\s+(\d+,\d+)\s+(\d+,\d+)', blocco)
        if n:
            trovate[categoria] = {'dal': dal, 'al': al, 'categoria': categoria, 'tegm': numero(n.group(1)), 'pubblicata': numero(n.group(2)),
                                  'fonte': 'comunicato', 'url': BDI + percorso, 'comunicato': data_comunicato}
    if set(trovate) != {'fisso', 'variabile'}:
        sys.exit(f'{percorso}: righe dei mutui non trovate ({sorted(trovate)})')
    return list(trovate.values())


def main():
    righe = da_serie()
    for percorso, quando in COMUNICATI:
        righe += da_comunicato(percorso, quando)
    errori, chiavi = [], set()
    for r in righe:
        k = (r['dal'], r['categoria'])
        if k in chiavi:
            errori.append(f'trimestre ripetuto: {k}')
        chiavi.add(k)
        r['soglia'] = soglia_di_legge(r['tegm'], r['dal'])
        if abs(r['soglia'] - r['pubblicata']) > 0.006:
            errori.append(f"{k}: soglia pubblicata {r['pubblicata']}, ricalcolata {r['soglia']}")
    righe.sort(key=lambda r: (r['dal'], r['categoria']))
    # niente buchi: ogni trimestre comincia il giorno dopo la fine del precedente
    date = sorted({(r['dal'], r['al']) for r in righe})
    for (_, al), (dal, _) in zip(date, date[1:]):
        dopo = time.strftime('%Y-%m-%d', time.gmtime(time.mktime(time.strptime(al, '%Y-%m-%d')) + 36 * 3600))
        if dopo != dal:
            errori.append(f'buco tra {al} e {dal}')
    if errori:
        sys.exit('\n'.join(errori))

    dati = {
        'letto': LETTO,
        'ultimo': max(r['al'] for r in righe),
        'fonte': {'titolo': "Banca d'Italia, Tassi effettivi globali medi (TEGM) ex L. 108/96: serie storica e comunicati trimestrali (tabelle dei decreti del MEF)", 'url': PAGINA_SERIE},
        'trimestri': [{k: r[k] for k in ('dal', 'al', 'categoria', 'tegm', 'soglia')} | ({'url': r['url']} if 'url' in r else {}) for r in righe],
    }
    out = ('// Tassi soglia dell\'usura per i mutui ipotecari, per trimestre. File generato da\n'
           '// scripts/mutuo-dati.py (serie storica e comunicati della Banca d\'Italia): non modificarlo a mano.\n\n'
           f'export default {json.dumps(dati, ensure_ascii=False, indent=0)};\n')
    os.makedirs(os.path.join(REPO, 'mutuo', 'src', 'dati'), exist_ok=True)
    open(os.path.join(REPO, 'mutuo', 'src', 'dati', 'soglie.js'), 'w', encoding='utf-8').write(out)

    f = json.load(open(os.path.join(REPO, 'mutuo', 'dati', 'fonti.json'), encoding='utf-8'))
    regole, err = {}, []
    for r in f['regole']:
        if r['id'] in regole:
            err.append(f"{r['id']}: id ripetuto")
        if not (r.get('norma') or {}).get('url') or not r['norma'].get('titolo'):
            err.append(f"{r['id']}: norma senza titolo o url")
        regole[r['id']] = {k: v for k, v in r.items() if k not in ('id', 'note')}
    if err:
        sys.exit('\n'.join(err))
    out = ('// Fonti verificate per «Il mio mutuo». File generato da scripts/mutuo-dati.py\n'
           '// da mutuo/dati/fonti.json: non modificarlo a mano.\n\n'
           f"export default {json.dumps({'verificato': f['verificato_il'], 'regole': regole}, ensure_ascii=False, indent=1)};\n")
    open(os.path.join(REPO, 'mutuo', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
    print(len(dati['trimestri']), 'righe di tassi soglia fino al', dati['ultimo'], '·', len(regole), 'regole')


if __name__ == '__main__':
    main()
