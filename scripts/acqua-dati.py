#!/usr/bin/env python3
"""La bolletta dell'acqua: dai dati aperti di ISTAT e ARERA ai file di acqua/dati/ e acqua/src/dati/.

Uso:
  python3 -B scripts/acqua-dati.py             # usa i file già scaricati in ~/dati-civici/acqua/istat/
  python3 -B scripts/acqua-dati.py --scarica   # prima li riscarica da ISTAT (una richiesta per volta, pausa 2 s)
(serve openpyxl; i gestori per provincia si rileggono a parte con scripts/acqua-gestori.py)

Fonti (lette il 19/12/2026):
  - ISTAT, Censimento delle acque per uso civile, «Public water supply use - municipalities» (flusso SDMX
    12_60_DF_DCCV_CONSACQUA_2): per ogni Comune l'acqua immessa in rete (ACQ_IMM) e quella erogata per usi
    autorizzati (ACQ_EROG), in migliaia di metri cubi. L'ultimo anno con tutti i Comuni è il 2018.
  - ISTAT, tavole de «Le statistiche sull'acqua - Anni 2020-2024», tavola 5: gli stessi volumi per Regione, 2022.
  - ISTAT, «A misura di Comune», tavola 1.1: popolazione residente al 31 dicembre (si usa il 2018).
  Licenza ISTAT: CC BY 4.0. robots.txt di www.istat.it: nessun divieto; esploradati.istat.it non ne ha uno.
  - ARERA, Ricerca operatori: gestori dell'acquedotto registrati in ogni provincia (CC BY-SA 4.0).
  - Elenco dei Comuni con i codici attuali: per-te/dati/comuni.json (già nel repository).

Le perdite totali sono (immessa - erogata) / immessa, la definizione di ISTAT: dentro ci sono anche gli errori di
misura e gli allacci abusivi. Il totale nazionale che ne esce (42,0%) è quello pubblicato da ISTAT per il 2018.

Cosa scrive:
  - acqua/dati/comuni.json: [istat, nome, sigla, regione, immessa, erogata, abitanti 2018] per ogni Comune
    (immessa, erogata e abitanti sono null dove ISTAT non ha il dato: Comuni nati dopo il 2018)
  - acqua/dati/confronto.json: mediane dei Comuni simili (stessa Regione e fascia di abitanti, almeno 8 Comuni,
    altrimenti stessa fascia in tutta Italia), perdite 2022 per Regione, gestori per provincia, codici ARERA
  - acqua/src/dati/fonti.js: acqua/dati/fonti.json come modulo ES
"""
import csv
import json
import os
import re
import statistics
import sys
import time
import unicodedata
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/acqua/istat')
GESTORI = os.path.expanduser('~/dati-civici/acqua/gestori-province.json')
OUT = os.path.join(REPO, 'acqua', 'dati')
FILE = {
    'comuni.csv': ('https://esploradati.istat.it/SDMXWS/rest/data/IT1,12_60_DF_DCCV_CONSACQUA_2,1.0/all/ALL/', 'application/vnd.sdmx.data+csv;version=1.0.0'),
    't25.xlsx': ('https://www.istat.it/wp-content/uploads/2025/03/Istat-GMA2025-Tavole.xlsx', '*/*'),
    'pop.xlsx': ('https://www.istat.it/storage/misura-comune/1a-Popolazione-valori-assoluti.xlsx', '*/*'),
}
ANNO = 2018
FASCE = [(2000, 'fino a 2.000 abitanti'), (5000, 'da 2.001 a 5.000 abitanti'), (15000, 'da 5.001 a 15.000 abitanti'),
         (50000, 'da 15.001 a 50.000 abitanti'), (10**9, 'oltre 50.000 abitanti')]
MINIMO_GRUPPO = 8
REGIONI = {"Valle d'Aosta/Vallée d'Aoste": "Valle d'Aosta", 'Trentino-Alto Adige/Südtirol': 'Trentino-Alto Adige', 'Friuli-Venezia Giulia': 'Friuli-Venezia Giulia'}


def scarica():
    for nome, (url, tipo) in FILE.items():
        req = urllib.request.Request(url, headers={'User-Agent': 'PolpoCivico/1.0 (strumenti civici)', 'Accept': tipo})
        with urllib.request.urlopen(req, timeout=180) as r:
            open(os.path.join(GREZZI, nome), 'wb').write(r.read())
        print('scaricato', nome)
        time.sleep(2)


def norm(s):
    s = unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def fascia(pop):
    return next(nome for tetto, nome in FASCE if pop <= tetto)


def scrivi(percorso, oggetto):
    with open(percorso, 'w', encoding='utf-8') as f:
        json.dump(oggetto, f, ensure_ascii=False, separators=(',', ':'))


def main():
    import openpyxl
    if '--scarica' in sys.argv:
        scarica()
    elenco = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))
    regioni = elenco['regioni']

    volumi = {}
    for x in csv.DictReader(open(os.path.join(GREZZI, 'comuni.csv'), encoding='utf-8')):
        if x['TIME_PERIOD'] == str(ANNO) and len(x['REF_AREA']) == 6 and x['OBS_VALUE']:
            volumi.setdefault(x['REF_AREA'], {})[x['DATA_TYPE']] = float(x['OBS_VALUE'])

    # popolazione 2018 e nomi con i codici di allora: servono a ritrovare i Comuni sardi, che hanno cambiato codice
    foglio = openpyxl.load_workbook(os.path.join(GREZZI, 'pop.xlsx'), read_only=True)['Tav. 1.1 Comuni']
    righe = foglio.iter_rows(values_only=True)
    testata = next(r for r in righe if r and 'Codice comune Istat' in r)
    col_istat, col_nome, col_reg = (testata.index(k) for k in ('Codice comune Istat', 'Denominazione comune', 'Codice regione'))
    col_tot = next(i for i, v in enumerate(testata) if str(v) == str(ANNO)) + 2  # maschi, femmine, totale
    sotto = next(righe)
    assert sotto[col_tot] == 'TOTALE', sotto[col_tot]
    abitanti, sardi = {}, {}
    for r in righe:
        if not r or not re.fullmatch(r'\d{6}', str(r[col_istat] or '')):
            continue
        try:
            abitanti[r[col_istat]] = int(r[col_tot])
        except (TypeError, ValueError):
            pass
        if str(r[col_reg]) == '20':
            sardi.setdefault(norm(r[col_nome]), []).append(r[col_istat])

    comuni, gruppi, senza = [], {}, []
    for istat, nome, sigla in elenco['comuni']:
        reg = regioni[sigla]
        k = istat
        if reg == 'Sardegna':
            trovati = sardi.get(norm(nome), [])
            k = trovati[0] if len(trovati) == 1 else None
        v, p = volumi.get(k) if k else None, abitanti.get(k) if k else None
        if v and v.get('ACQ_IMM') and v.get('ACQ_EROG') is not None and v['ACQ_IMM'] >= v['ACQ_EROG']:
            imm, ero = round(v['ACQ_IMM']), round(v['ACQ_EROG'])
            comuni.append([istat, nome, sigla, reg, imm, ero, p])
            if p:
                d = (100 * (imm - ero) / imm, ero * 1e6 / 365 / p)
                gruppi.setdefault((reg, fascia(p)), []).append(d)
                gruppi.setdefault(('Italia', fascia(p)), []).append(d)
        else:
            comuni.append([istat, nome, sigla, reg, None, None, p])
            senza.append(f'{nome} ({sigla})')

    tavola = openpyxl.load_workbook(os.path.join(GREZZI, 't25.xlsx'), read_only=True)['Tavola 5']
    per_regione = {}
    noti = {norm(r): r for r in set(regioni.values())}
    for r in tavola.iter_rows(values_only=True):
        if not r or not isinstance(r[0], str):
            continue
        celle = [x for x in r if x is not None]
        nome = 'Italia' if celle[0] == 'ITALIA' else noti.get(norm(REGIONI.get(celle[0], celle[0]))) or next((v for k, v in noti.items() if norm(celle[0]).startswith(k)), None)
        if nome and len(celle) == 13 and nome not in per_regione:
            per_regione[nome] = round(100 * (celle[5] - celle[11]) / celle[5], 1)
    assert len(per_regione) == 21, sorted(per_regione)

    gestori, codici = {}, {}
    for prov, g in json.load(open(GESTORI, encoding='utf-8')).items():
        assert g['n'] == len(g['operatori']), prov
        gestori.setdefault(g['sigla'], []).extend(o['nome'] for o in g['operatori'])
        codici[g['sigla']] = [g['regione'], prov]
    confronto = {
        'anno': ANNO, 'anno_regioni': 2022, 'letto': '2026-12-19',
        'gruppi': {f'{r}|{f}': {'n': len(v), 'perdite': round(statistics.median(x[0] for x in v), 1), 'litri': round(statistics.median(x[1] for x in v))}
                   for (r, f), v in sorted(gruppi.items()) if len(v) >= MINIMO_GRUPPO},
        'regioni': per_regione, 'gestori': {k: sorted(set(v)) for k, v in sorted(gestori.items())}, 'arera': codici,
    }
    scrivi(os.path.join(OUT, 'comuni.json'), {'comuni': comuni})
    scrivi(os.path.join(OUT, 'confronto.json'), confronto)

    fonti = json.load(open(os.path.join(OUT, 'fonti.json'), encoding='utf-8'))
    modulo = {'verificato': fonti['verificato_il'], 'cifre': fonti['cifre'], 'regole': {r['id']: {k: v for k, v in r.items() if k != 'id'} for r in fonti['regole']}}
    with open(os.path.join(REPO, 'acqua', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8') as f:
        f.write("// Fonti verificate per «La bolletta dell'acqua». File generato da scripts/acqua-dati.py\n// da acqua/dati/fonti.json: non modificarlo a mano.\n\nexport default " + json.dumps(modulo, ensure_ascii=False, indent=1) + ';\n')
    tot = [c for c in comuni if c[4]]
    print(len(comuni), 'Comuni,', len(tot), 'con i volumi; senza:', len(senza), senza[:12])
    print('perdite Italia 2018', round(100 * (1 - sum(c[5] for c in tot) / sum(c[4] for c in tot)), 1), '· 2022', per_regione['Italia'])


if __name__ == '__main__':
    main()
