#!/usr/bin/env python3
"""I dati di «Le strade del mio Comune sono sicure?»: per ogni Comune gli incidenti stradali con lesioni, i morti e i
feriti di ogni anno dal 2016 al 2025, gli incassi da multe, e le mediane dei Comuni simili. Per provincia e Regione,
chi si fa male, su quali strade, in quali punti e in che ore.

Fonti (file grezzi in ~/dati-civici/strade, fuori dal repository; letti il 19/12/2026, salvo
popolazione, elenco e variazioni dei Comuni, gia' scaricati per bilancio-comune, rischi e amministratore-sostegno):
- ISTAT, Rilevazione degli incidenti stradali con lesioni a persone (ACI-ISTAT), banca dati IstatData, servizio SDMX
  https://esploradati.istat.it/SDMXWS/rest (nessun robots.txt; al massimo 5 richieste al minuto):
    41_983                             incidenti, morti e feriti per Comune (grezzi/comuni.csv)
    41_269_DF_DCIS_INCIDENTISTR1_1     incidenti per provincia: strada, punto, ora, tipo (prov_strada, prov_luogo, prov_ora, prov_tipo)
    41_270_DF_DCIS_MORTIFERITISTR1_1   morti e feriti per provincia: conducenti, passeggeri, pedoni (prov_persona)
  Nel 2024 e nel 2025 la fonte elenca solo i Comuni con almeno un incidente: gli altri valgono zero (la somma dei
  Comuni e' uguale al totale nazionale pubblicato: 177.207 incidenti, 2.868 morti, 237.822 feriti nel 2025).
- ISTAT, Incidenti stradali a livello regionale, anno 2025: appendici statistiche .xlsx (grezzi/regioni), tavola 4.2
  (morti per categoria di utente) e tavola 18 (strade urbane ed extraurbane nei Comuni capoluogo o piu' grandi)
  https://www.istat.it/comunicato-territoriale/incidenti-stradali-a-livello-regionale-anno-2025/
- ISTAT, Elenco dei Comuni, variazioni amministrative dal 1991, popolazione al 1 gennaio 2025 (POSAS).
  Licenza ISTAT: CC BY 4.0 (note legali). robots.txt di www.istat.it: nessun divieto.
- SIOPE (Ragioneria generale dello Stato e Banca d'Italia), incassi dei Comuni: codici gestionali 3.02.0x.01.004
  «Proventi da multe e sanzioni per violazioni delle norme del codice della strada». Scarico massivo da www.siope.it
  (nessun robots.txt: 404). Sono INCASSI dell'anno (anche di multe di anni prima), non i proventi accertati della
  relazione dell'art. 142, comma 12-quater. Le relazioni sul sito del Ministero dell'Interno si leggono un ente per
  volta da un modulo: non c'e' uno scarico in blocco, quindi qui non ci sono.

NON usati: i microdati ISTAT ad uso pubblico (incidente per incidente). Per scaricarli bisogna accettare dei termini
d'uso ed entrare con un account ISTAT: e' una scelta di una persona, non di uno script.

Comuni simili = stessa classe di abitanti nella stessa Regione; se sono meno di 10, stessa classe in tutta Italia.
Tasso = incidenti in media all'anno nel 2021-2025 ogni 1.000 residenti al 1 gennaio 2025.
Comuni nati da fusioni: si sommano i dati dei Comuni di prima.

Scrive strade/dati/comuni.json, strade/dati/confronto.json, strade/dati/p/<SIGLA>.json.
Uso (serve openpyxl):  python3 -I -B scripts/strade-dati.py
"""
import collections
import csv
import glob
import io
import json
import os
import re
import statistics
import subprocess
import sys
import unicodedata
import warnings

import openpyxl

warnings.filterwarnings('ignore')
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.expanduser('~/dati-civici/strade')
G = os.path.join(BASE, 'grezzi')
USCITA = os.path.join(REPO, 'strade', 'dati')
LETTO = '2026-12-19'
ANNI = list(range(2016, 2026))
ULTIMI5 = ANNI[-5:]
ANNI_MULTE = [2023, 2024, 2025]
MINIMO_SIMILI = 10
FASCE = [(1000, 'meno di 1.000'), (2000, 'da 1.000 a 2.000'), (5000, 'da 2.000 a 5.000'), (10000, 'da 5.000 a 10.000'),
         (20000, 'da 10.000 a 20.000'), (60000, 'da 20.000 a 60.000'), (100000, 'da 60.000 a 100.000'), (250000, 'da 100.000 a 250.000'), (10**9, 'oltre 250.000')]
ATTESI_2025 = (177207, 2868, 237822)  # ISTAT, Incidenti stradali in Italia - 2025


def chiave(t):
    t = unicodedata.normalize('NFD', str(t or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z]', '', t)


def apri_csv(p):
    return csv.DictReader(open(p, encoding='utf-8-sig', newline=''))


def fascia(ab):
    return next(i for i, (limite, _) in enumerate(FASCE) if ab < limite)


# ---------- i Comuni di oggi, i codici di ieri ----------
righe = list(openpyxl.load_workbook(os.path.expanduser('~/dati-civici/rischi/grezzi/Elenco-comuni-italiani.xlsx'), read_only=True).worksheets[0].iter_rows(values_only=True))[1:]
comuni, vecchi, regioni, prov_nome = {}, {}, {}, {}
for r in righe:
    if not r[4]:
        continue
    istat, nome, sigla, reg = r[4], r[6], r[14], r[0]
    comuni[istat] = {'nome': nome, 'sigla': sigla, 'reg': reg}
    regioni[reg] = re.sub(r'/.*', '', r[10]).strip()
    for c in (r[16], r[17]):  # codici 2017-2025 e 2010-2016
        if c:
            vecchi[str(c).zfill(6)] = istat
    comuni[istat]['p25'] = (str(r[16]).zfill(6) if r[16] else istat)[:3]  # la provincia usata da ISTAT nei dati fino al 2025
    prov_nome[r[2]] = r[11]
regioni['04'] = 'Trentino-Alto Adige'
var = next(p for p in glob.glob(os.path.join(G, 'var', '*', '*.csv')))
fusi = {}
for r in csv.reader(io.open(var, encoding='latin1'), delimiter=';'):
    if r[0].isdigit() and int(r[0]) >= 2016 and r[1].strip() in ('ES', 'AQES'):
        a, b = (r[4], r[8]) if r[1].strip() == 'ES' else (r[8], r[4])
        if a != b:
            fusi.setdefault(a.zfill(6), b.zfill(6))
fusi.update({'024027': '024129', '024071': '024129'})  # Castegnero Nanto, 2026 (Elenco ISTAT)


def oggi(codice):
    visti = set()
    while codice not in comuni:
        if codice in visti:
            return None
        visti.add(codice)
        codice = vecchi.get(codice) or fusi.get(codice)
        if not codice:
            return None
    return codice


# ---------- incidenti, morti e feriti per Comune ----------
serie = collections.defaultdict(lambda: [[0, 0, 0] for _ in ANNI])
persi = collections.Counter()
for r in apri_csv(os.path.join(G, 'comuni.csv')):
    anno = int(r['TIME_PERIOD'])
    if anno not in ANNI:
        continue
    k = 0 if r['DATA_TYPE'] == 'ROADACC' else 1 if r['RESULT'] == 'M' else 2
    n = int(float(r['OBS_VALUE'] or 0))
    c = oggi(r['REF_AREA'])
    if c is None:
        if n:
            persi[r['REF_AREA'], anno] += n
        continue
    serie[c][ANNI.index(anno)][k] += n
tot = [sum(serie[c][-1][k] for c in serie) for k in range(3)]
if tuple(tot) != ATTESI_2025:
    sys.exit(f'Totale 2025 diverso da quello pubblicato: {tot}')
if persi:
    sys.exit(f'Codici di Comune non riconosciuti con incidenti: {persi.most_common(20)}')

# ---------- popolazione ----------
ab = collections.Counter()
with open(os.path.expanduser('~/dati-civici/istat/POSAS_2025_it_Comuni.csv'), encoding='utf-8-sig') as f:
    next(f)
    for r in csv.DictReader(f, delimiter=';'):
        if r['Età'] == '999':
            c = oggi(r['Codice comune'])
            if c:
                ab[c] += int(r['Totale'])
senza = [c for c in comuni if not ab[c]]
if senza:
    sys.exit(f'Comuni senza popolazione: {senza[:10]}')

# ---------- strade urbane ed extraurbane nei Comuni piu' grandi (appendici regionali, tavola 18) ----------
REG_FILE = {'01': '01-piemonte', '02': '02-valle-aosta', '03': '03-lombardia', '05': '05-veneto', '06': '06-friuli-venezia-giulia', '07': '07-liguria', '08': '08-emilia-romagna',
            '09': '09-toscana', '10': '10-umbria', '11': '11-marche', '12': '12-lazio', '13': '13-abruzzo', '14': '14-molise', '15': '15-campania', '16': '16-puglia', '17': '17-basilicata',
            '18': '18-calabria', '19': '19-sicilia', '20': '20-sardegna', '021': '21-bolzano', '022': '22-trento'}
numero = lambda x: int(round(x)) if isinstance(x, (int, float)) else 0
strade, utenti, saltati = {}, {}, []
UTENTI = [('ciclomotori', 'ciclomotori'), ('motocicli', 'motocicli'), ('velocipedi', 'bici'), ('pedon', 'pedoni'), ('altri', 'altri'), ('totale', 'totale')]
for reg, nome in REG_FILE.items():
    wb = openpyxl.load_workbook(os.path.join(G, 'regioni', nome + '.xlsx'), data_only=True)
    indice = {}
    for c, x in comuni.items():
        if (x['reg'] == reg) if len(reg) == 2 else c.startswith(reg):
            for pezzo in {x['nome'], *x['nome'].split('/')}:
                indice[chiave(pezzo)] = c
    for r in wb['Tavola 18'].iter_rows(values_only=True):
        v = [c for c in r if c is not None]
        i = next((j for j, c in enumerate(v) if isinstance(c, str)), None)
        if i is None or len(v) < i + 7 or re.search(r'totale|altri comuni', v[i], re.I):
            continue
        c = indice.get(chiave(v[i])) or indice.get(chiave(v[i].split('/')[0]))
        n = [numero(x) for x in v[i + 1:i + 7]]
        if c is None:
            if chiave(v[i]) not in (chiave(regioni.get(reg, '')), chiave(wb['Tavola 18']['I2'].value or '')):
                saltati.append((nome, v[i]))
            continue
        # la tavola vale solo se coincide con la banca dati del Comune
        if n[0] + n[3] == serie[c][-1][0] and n[1] + n[4] == serie[c][-1][1]:
            strade[c] = n
        else:
            saltati.append((nome, v[i], n, serie[c][-1]))
    u = {}
    for r in wb['Tavola 4.2'].iter_rows(values_only=True):
        v = [c for c in r if c is not None]
        if v and isinstance(v[0], str) and len(v) >= 7:
            for inizio, k in UTENTI:
                if inizio in v[0].lower() and k not in u:  # Trento e Bolzano: «Conducenti e passeggeri di motocicli»
                    u[k] = numero(v[3])
                    utenti.setdefault('IT', {}).setdefault(k, numero(v[6]))
    utenti[reg] = u
    if sum(u.get(k, 0) for _, k in UTENTI if k != 'totale') != u.get('totale'):
        sys.exit(f'Tavola 4.2 non torna: {nome} {u}')

# ---------- la provincia: chi, dove, quando (2021-2025) ----------
nomi_aree = {}
for m in re.finditer(r'<structure:Code id="(IT[^"]+)"[^>]*>(.*?)</structure:Code>', open(os.path.join(G, 's269.xml'), encoding='utf-8').read(), re.S):
    t = re.findall(r'<common:Name xml:lang="it">([^<]+)', m.group(2))
    if t:
        nomi_aree[m.group(1)] = t[-1]
aree = {'IT': 'IT', 'ITG25': '090', 'ITG26': '091', 'ITG27': '092', 'ITG28': '095', 'IT111': '111', 'ITC20': '007', 'ITD10': '021', 'ITD20': '022', 'ITF65': '080'}
nomi25 = {'090': 'Sassari', '091': 'Nuoro', '092': 'Cagliari', '095': 'Oristano', '111': 'Sud Sardegna'}
per_chiave = {chiave(re.sub(r'/.*', '', n)): p for p, n in prov_nome.items() if p not in ('112', '113', '114', '115', '116', '117', '118', '119')}
for a, n in nomi_aree.items():
    if (re.fullmatch(r'IT[A-Z][0-9A-Z]{2}', a) or re.fullmatch(r'IT1\d\d', a)) and a not in aree:
        p = per_chiave.get(chiave(re.sub(r'/.*', '', n)))
        if p:
            aree[a] = p
province = {}
def blocco(p):
    return province.setdefault(p, {'nome': 'Italia' if p == 'IT' else nomi25.get(p) or re.sub(r'/.*', '', prov_nome[p]), 'persone': {}, 'strada': {}, 'luogo': {}, 'ore': [0] * 25, 'tipo': {}, 'tot': 0})
def leggi(file, dim, metti):
    for r in apri_csv(os.path.join(G, file + '.csv')):
        p = aree.get(r['REF_AREA'])
        if p and int(r['TIME_PERIOD']) in ULTIMI5:
            metti(blocco(p), r[dim], int(float(r['OBS_VALUE'] or 0)), r)
def somma(campo):
    def f(b, k, n, r):
        if k == '9':
            if campo == 'strada':
                b['tot'] += n
        else:
            b[campo][k] = b[campo].get(k, 0) + n
    return f
leggi('prov_strada', 'ACCIDENT_LOCALIZATON', somma('strada'))
leggi('prov_luogo', 'INTERSECTION', somma('luogo'))
leggi('prov_tipo', 'TY_ROAD_ACCIDENT', somma('tipo'))
def ora(b, k, n, r):
    if k != '99':
        b['ore'][int(k) - 1] += n
leggi('prov_ora', 'HO_ROAD_ACCIDENT', ora)
def persona(b, k, n, r):
    if r['RESULT'] in 'MF':
        b['persone'].setdefault(k, [0, 0])[0 if r['RESULT'] == 'M' else 1] += n
leggi('prov_persona', 'PERSON_CLASS', persona)
for p in {x['p25'] for x in comuni.values()} | {'IT'}:
    b = province.get(p)
    if not b:
        sys.exit(f'Provincia senza dati: {p} {prov_nome.get(p)}')
    somme = [serie[c][ANNI.index(a)][0] for c in serie for a in ULTIMI5 if p == 'IT' or comuni[c]['p25'] == p]
    for nome, n in (('Comuni', sum(somme)), ('ore', sum(b['ore'])), ('luogo', sum(b['luogo'].values())), ('tipo', sum(b['tipo'].values()))):
        if abs(n - b['tot']) > max(3, b['tot'] * 0.002):
            print(f'  nota: {p} {b["nome"]}: {nome} {n}, totale {b["tot"]}')

# ---------- le multe incassate (SIOPE) ----------
enti = {}
for r in csv.reader(open(glob.glob(os.path.join(BASE, 'siope', 'anag', 'ANAG_ENTI_SIOPE*.csv'))[0], encoding='latin1')):
    if r[8] == 'COMUNE':
        c = oggi(r[6] + r[5])
        if c:
            enti[r[0]] = c
multe = collections.defaultdict(lambda: [None] * len(ANNI_MULTE))
for j, anno in enumerate(ANNI_MULTE):
    z = os.path.join(BASE, 'siope', f'SIOPE_ENTRATE.{anno}.zip')
    proc = subprocess.Popen(['unzip', '-p', z], stdout=subprocess.PIPE)
    for r in csv.reader(io.TextIOWrapper(proc.stdout, encoding='latin1')):
        c = enti.get(r[0])
        if not c:
            continue
        if multe[c][j] is None:
            multe[c][j] = 0
        if re.fullmatch(r'3\.02\.0\d\.01\.004', r[3]):
            multe[c][j] += int(r[4])
    if proc.wait():
        sys.exit(f'Zip SIOPE non leggibile: {z}')
multe = {c: [None if v is None else round(v / 100) for v in x] for c, x in multe.items()}

# ---------- mediane dei Comuni simili ----------
def tasso(c):
    return sum(serie[c][ANNI.index(a)][0] for a in ULTIMI5) / len(ULTIMI5) / ab[c] * 1000
gruppi = collections.defaultdict(list)
for c, x in comuni.items():
    f = fascia(ab[c])
    gruppi[f'{x["reg"]}|{f}'].append(c)
    gruppi[f'IT|{f}'].append(c)
mediane = {}
for k, cc in gruppi.items():
    mu = [multe[c][-1] / ab[c] for c in cc if multe.get(c) and multe[c][-1] is not None]
    mediane[k] = {'n': len(cc), 't': round(statistics.median(tasso(c) for c in cc), 3), 'zero': sum(1 for c in cc if tasso(c) == 0), 'mu': round(statistics.median(mu), 2) if mu else None, 'nmu': len(mu)}

# ---------- scrive ----------
os.makedirs(os.path.join(USCITA, 'p'), exist_ok=True)
def scrivi(p, x):
    with open(os.path.join(USCITA, p), 'w', encoding='utf-8') as f:
        json.dump(x, f, ensure_ascii=False, separators=(',', ':'))
scrivi('comuni.json', {'aggiornato': LETTO, 'regioni': regioni, 'comuni': [[c, x['nome'], x['sigla'], x['reg']] for c, x in sorted(comuni.items())]})
FONTI = {
    'incidenti': {'titolo': 'ISTAT, incidenti, morti e feriti per Comune (rilevazione ACI-ISTAT), anni 2016-2025', 'url': 'https://esploradati.istat.it/databrowser/', 'licenza': 'CC BY 4.0', 'letto': LETTO},
    'regionali': {'titolo': 'ISTAT, incidenti stradali a livello regionale, anno 2025', 'url': 'https://www.istat.it/comunicato-territoriale/incidenti-stradali-a-livello-regionale-anno-2025/', 'licenza': 'CC BY 4.0', 'letto': LETTO},
    'popolazione': {'titolo': 'ISTAT, popolazione residente al 1° gennaio 2025', 'url': 'https://demo.istat.it/', 'licenza': 'CC BY 4.0', 'letto': '2026-10-25'},
    'siope': {'titolo': 'SIOPE, incassi dei Comuni da multe per violazioni del Codice della strada, anni 2023-2025', 'url': 'https://www.siope.it/', 'letto': LETTO},
}
scrivi('confronto.json', {'aggiornato': LETTO, 'anni': ANNI, 'anniMulte': ANNI_MULTE, 'minimoSimili': MINIMO_SIMILI, 'fasce': [n + ' abitanti' for _, n in FASCE], 'limiti': [x for x, _ in FASCE[:-1]],
                          'fonti': FONTI, 'mediane': dict(sorted(mediane.items())), 'province': dict(sorted(province.items())), 'utenti': utenti})
per_sigla = collections.defaultdict(dict)
for c, x in sorted(comuni.items()):
    d = {'ab': ab[c], 'p': x['p25'], 'y': serie[c]}
    if c in strade:
        d['s'] = strade[c]
    if c in multe:
        d['mu'] = multe[c]
    per_sigla[x['sigla']][c] = d
for f in glob.glob(os.path.join(USCITA, 'p', '*.json')):
    if os.path.basename(f)[:-5] not in per_sigla:
        os.remove(f)
for s, d in per_sigla.items():
    scrivi(f'p/{s}.json', d)
print(len(comuni), 'Comuni;', sum(1 for c in comuni if sum(serie[c][ANNI.index(a)][0] for a in ULTIMI5) == 0), 'senza incidenti nel 2021-2025;', len(strade), 'con strade urbane/extraurbane;', len(multe), 'in SIOPE;',
      'multe', [sum((multe[c][j] or 0) for c in multe) for j in range(3)], '; abitanti', sum(ab[c] for c in comuni))
print('tavola 18, righe non usate:', saltati)
print('mediane con almeno', MINIMO_SIMILI, 'Comuni:', sum(1 for k, m in mediane.items() if m['n'] >= MINIMO_SIMILI and not k.startswith('IT')), 'su', sum(1 for k in mediane if not k.startswith('IT')))
