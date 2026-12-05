#!/usr/bin/env python3
"""Le scuole del mio Comune: dagli open data del Ministero dell'Istruzione e del Merito alle schede per Comune.

Fonte: Portale unico dei dati della scuola, catalogo open data (https://dati.istruzione.it/opendata/),
licenza IODL 2.0 (indicata su ogni scheda del catalogo, letta il 5/12/2026). Il sito non ha robots.txt
(risposta 404 il 5/12/2026: nessun divieto). User-Agent «PolpoCivico/1.0 (strumenti civici)», un file per
volta con una pausa di 1,5 secondi.

File letti (in ~/dati-civici/scuole/grezzi/):
  Anagrafe dell'edilizia scolastica, anno scolastico 2024/25, dati al 6/8/2025 (gli ultimi pubblicati):
    EDIANAGRAFESTA…      Comune e indirizzo di ogni edificio, per scuola (plesso) ed edificio
    EDICONSICUREZZASTA…  agibilità, CPI, SCIA antincendio, rinnovo periodico, libretto INAIL della
                         centrale termica, documento di valutazione dei rischi, piano di evacuazione
    EDIETAORIGINESTA…    anno e periodo di costruzione, costruito come scuola o adattato
    EDIVINCOLISTA…       classificazione sismica nazionale del Comune, edificio tutelato
    EDISUPBARARCSTA…     accorgimenti per il superamento delle barriere architettoniche
    EDIAMBFUNZSTA…       palestra, mensa;  EDICONSISTENZASTA…  numero di piani
    EDIRIDUZCONSENESTA…  impianto fotovoltaico
  Anagrafe dell'edilizia scolastica 2018/19 (EDICONSICUREZZASTA20181920190530.csv): l'ultimo anno in cui
    il Ministero ha pubblicato il certificato di collaudo statico; dal 2020/21 il campo non c'è più.
  Anagrafe delle scuole statali 2024/25, 2025/26, 2026/27 (SCUANAGRAFESTAT…) e della Valle d'Aosta
    (SCUANAAUTSTAT…): nome, ordine e grado, istituto di riferimento, indirizzo, PEC e sito della scuola.
    Non contiene nomi di persone.
  Studenti 2024/25: classi e alunni per anno di corso (ALUCORSOINDCLASTA…) e sezioni e bambini
    della scuola dell'infanzia (INFANZIACLASTA…).

Non sono negli open data: verifica di vulnerabilità sismica, adeguamento e miglioramento sismico
(la pagina della scuola su Scuola in Chiaro, unica.istruzione.gov.it, risponde 403 «Access Denied» ai
programmi: non la leggiamo). Lo strumento lo dice e prepara la richiesta all'ente.

Altri dati del repository: elenco dei Comuni con codice ISTAT e sigla (~/dati-civici/raccolta/arera-comuni.json),
PEC dei Comuni (raccolta/src/dati/raccolta.js, poi IndicePA) e di Province, Città metropolitane,
Liberi consorzi, Enti di decentramento regionale del Friuli Venezia Giulia e Regione Valle d'Aosta
(IndicePA in chiedo-gli-atti/src/dati/enti.js, CC BY 4.0).

Regole (le stesse di scuole/src/regole.js):
  - un edificio ha un valore per ogni campo; se le schede delle scuole che lo usano dicono cose diverse
    il valore è «discorde» (D) e non conta come «sì»;
  - quota di un Comune = edifici con «sì» / edifici del Comune; mediana della provincia e della Regione
    = mediana delle quote dei Comuni con almeno un edificio;
  - chi è responsabile (legge 23/1996, art. 3): Comune per infanzia, primaria, secondaria di primo grado
    (e istituti comprensivi); Provincia o Città metropolitana (in Friuli Venezia Giulia l'Ente di
    decentramento regionale, in Valle d'Aosta la Regione) per le superiori, i convitti e gli educandati.

Scrive in scuole/dati/:
  comuni.json      elenco dei Comuni per la ricerca, mediane per provincia e Regione, enti delle province
  scuole.json      indice delle scuole (codice, nome, Comune) per cercare per nome o codice
  p/<SIGLA>.json   edifici e scuole dei Comuni di una provincia

Uso:
  python3 -I -B scripts/scuole-dati.py --scarica   # scarica i CSV (uno per volta)
  python3 -I -B scripts/scuole-dati.py             # prepara i dati dai CSV già scaricati
"""
import csv
import json
import os
import re
import sys
import time
import unicodedata
import urllib.request
from collections import Counter, defaultdict
from statistics import median

QUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(QUI)
GREZZI = os.path.expanduser('~/dati-civici/scuole/grezzi')
ARERA = os.path.expanduser('~/dati-civici/raccolta/arera-comuni.json')
USCITA = os.path.join(REPO, 'scuole', 'dati')
BASE = 'https://dati.istruzione.it/opendata/opendata/catalogo/elements1/'
UA = 'PolpoCivico/1.0 (strumenti civici)'

ANNO_EDILIZIA = '202425'
F_EDI = {
    'anagrafe': 'EDIANAGRAFESTA202120242520250806.csv',
    'sicurezza': 'EDICONSICUREZZASTA202120242520250806.csv',
    'eta': 'EDIETAORIGINESTA202120242520250806.csv',
    'vincoli': 'EDIVINCOLISTA202120242520250806.csv',
    'barriere': 'EDISUPBARARCSTA202120242520250806.csv',
    'ambienti': 'EDIAMBFUNZSTA202120242520250806.csv',
    'consistenza': 'EDICONSISTENZASTA202120242520250806.csv',
    'energia': 'EDIRIDUZCONSENESTA202120242520250806.csv',
}
F_COLLAUDO = 'EDICONSICUREZZASTA20181920190530.csv'
F_SCUOLE = ['SCUANAGRAFESTAT20242520250831.csv', 'SCUANAGRAFESTAT20252620250901.csv', 'SCUANAGRAFESTAT20262720260901.csv']
F_SCUOLE_AO = 'SCUANAAUTSTAT20262720260901.csv'
F_ALUNNI = 'ALUCORSOINDCLASTA20242520250831.csv'
F_INFANZIA = 'INFANZIACLASTA20242520250831.csv'

REGIONI = {'01': 'Piemonte', '02': "Valle d'Aosta", '03': 'Lombardia', '04': 'Trentino-Alto Adige', '05': 'Veneto', '06': 'Friuli Venezia Giulia',
           '07': 'Liguria', '08': 'Emilia-Romagna', '09': 'Toscana', '10': 'Umbria', '11': 'Marche', '12': 'Lazio', '13': 'Abruzzo', '14': 'Molise',
           '15': 'Campania', '16': 'Puglia', '17': 'Basilicata', '18': 'Calabria', '19': 'Sicilia', '20': 'Sardegna'}

# I campi del singolo edificio: chiave nel JSON → (file, colonna)
CAMPI = {
    'agib': ('sicurezza', 'CERTIFICATOSEGNALAZIONEAGIBILITA'),
    'cpi': ('sicurezza', 'CERTIFICATOPREVENZIONEINCENDI'),
    'scia': ('sicurezza', 'SCIAANTINCENDIO'),
    'rinnovo': ('sicurezza', 'ATTESTAZIONERINNOVOPERIODICOCONFORMITAANTINCENDIO'),
    'inail': ('sicurezza', 'LIBRETTOOMOLOGAZIONEINAILCENTRALETERMICA'),
    'dvr': ('sicurezza', 'DOCUMENTOVALUTAZIONERISCHI'),
    'piano': ('sicurezza', 'PIANOEVACUAZIONE'),
    'barriere': ('barriere', 'ACCORGIMENTISUPERAMENTOBARRIEREARCHITETTONICHE'),
    'rampe': ('barriere', 'ACCESSODAESTERNOCONRAMPE'),
    'ascensore': ('barriere', 'ASCENSORETRASPORTODISABILI'),
    'servoscala': ('barriere', 'SERVOSCALAPIATTAFORMAELEVATRICE'),
    'bagni': ('barriere', 'SERVIZIIGIENICISPECIFICINORMADISABILI'),
    'porte': ('barriere', 'PORTELARGHEZZAMINIMA'),
    'tutelato': ('vincoli', 'EDIFICIOTUTELATO'),
    'nato': ('eta', 'USOSCOLASTICO'),
    'palestra': ('ambienti', 'PALESTRA'),
    'mensa': ('ambienti', 'MENSA'),
    'fotovoltaico': ('energia', 'IMPIANTOFOTOVOLTAICO'),
}
# L'ordine delle lettere nel campo «v» di ogni edificio (S sì, N no, P in parte, X non indicato, D discorde,
# R non richiesto, - non presente): lo stesso di VOCI in src/regole.js
VOCI = list(CAMPI) + ['collaudo']
# Indicatori del riepilogo per Comune, con le mediane (stessa definizione in src/regole.js)
INDICATORI = ['agib', 'antincendio', 'collaudo', 'barriere', 'dvr', 'piano']

CODICE_VALORE = {'SI': 'S', 'NO': 'N', 'IN PARTE': 'P', 'NON DEFINITO': 'X', '': 'X', '-': 'X', '_': 'X', 'NON RICHIESTO': 'R'}


def norm(s):
    s = unicodedata.normalize('NFD', str(s or '').lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def modulo_js(percorso):
    s = open(percorso, encoding='utf-8').read()
    return json.loads(s[s.index('{'):s.rindex('}') + 1])


def leggi(nome):
    with open(os.path.join(GREZZI, nome), encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def scarica():
    os.makedirs(GREZZI, exist_ok=True)
    nomi = list(F_EDI.values()) + [F_COLLAUDO, F_SCUOLE_AO, F_ALUNNI, F_INFANZIA] + F_SCUOLE
    for nome in nomi:
        req = urllib.request.Request(BASE + nome, headers={'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=180) as r, open(os.path.join(GREZZI, nome), 'wb') as f:
            f.write(r.read())
        print('scaricato', nome)
        time.sleep(1.5)


def valore(v):
    return CODICE_VALORE.get(str(v or '').strip().upper(), 'X')


def unisci(valori):
    """I valori delle schede delle scuole nello stesso edificio: uno solo, o «D» se discordano (le schede vuote non contano)."""
    pieni = {v for v in valori if v != 'X'}
    if not pieni:
        return 'X'
    return pieni.pop() if len(pieni) == 1 else 'D'


def anno(v):
    v = str(v or '').strip()
    return int(v) if re.fullmatch(r'1[5-9]\d\d|20[0-2]\d', v) else None


def ordine_di(tipologia, codice):
    """Ordine di scuola dalla tipologia dell'anagrafe (o dalle lettere 3-4 del codice meccanografico)."""
    t = (tipologia or '').upper()
    if 'INFANZIA' in t:
        return 'infanzia'
    if 'PRIMARIA' in t:
        return 'primaria'
    if 'PRIMO GRADO' in t:
        return 'media'
    if 'COMPRENSIVO' in t:
        return 'comprensivo'
    if 'CENTRO TERRITORIALE' in t:
        return 'cpia'
    if t:
        return 'superiore'
    tipo = (codice or '')[2:4]
    return {'AA': 'infanzia', 'EE': 'primaria', 'MM': 'media', 'IC': 'comprensivo', 'CT': 'cpia'}.get(tipo, 'superiore' if tipo else 'altro')


ENTE_DI = {'infanzia': 'comune', 'primaria': 'comune', 'media': 'comune', 'comprensivo': 'comune', 'superiore': 'provincia', 'cpia': 'nd', 'altro': 'nd'}


SIGLE = {'IC', 'IIS', 'IISS', 'ITIS', 'ITC', 'ITCG', 'ITG', 'ITE', 'ITT', 'ITET', 'ITI', 'ITAS', 'IPSIA', 'IPSSAR', 'IPSEOA', 'IPSSEOA', 'IPC', 'IPS',
         'ISIS', 'ISISS', 'IS', 'IT', 'CPIA', 'CD', 'DD', 'SMS', 'LS', 'LC', 'IPIA', 'IPAA', 'ITA', 'ITN', 'ITTL', 'IPSCT', 'IM', 'ISS', 'II', 'III', 'IV', 'VI',
         'VII', 'VIII', 'IX', 'XI', 'XII', 'XX', 'XXV', 'SNC', 'S.N.C.'}
MINUSCOLE = {'di', 'del', 'della', 'dello', 'dei', 'degli', 'delle', 'e', 'ed', 'a', 'al', 'alla', 'ai', 'in', 'da', 'per', 'con', 'su', 'sul', 'la', 'le', 'lo', 'il', 'gli'}


def titolo(s):
    """«VIA DELLA REPUBBLICA» → «Via della Repubblica», «IC SUBIACO» → «IC Subiaco»; lascia com'è un testo già misto."""
    s = re.sub(r'\s+', ' ', str(s or '')).strip().replace('""', '"')
    if len(s) > 1 and s[0] == s[-1] == '"' and s.count('"') == 2:
        s = s[1:-1].strip()
    if not s or s.lower() in ('non disponibile', '-', '_'):
        return ''
    if s.upper() != s:
        return s

    def parola(m):
        w = m.group(0)
        if w in SIGLE or (len(w) == 1 and w not in ('E', 'A')) or re.fullmatch(r'X{0,3}(IX|IV|V?I{0,3})|X{1,3}V?I{0,3}', w):
            return w
        if m.start() and w.lower() in MINUSCOLE:
            return w.lower()
        return w.capitalize()
    t = re.sub(r"[A-ZÀ-Ü]+", parola, s)
    return re.sub(r"\b(D|L|Dell|Nell|All|Sull|Dall|Un)'([a-zà-ü])", lambda m: m.group(1) + "'" + m.group(2).upper(), t)


def sito(s):
    s = (s or '').strip()
    if not s or s.lower() == 'non disponibile':
        return ''
    s = re.sub(r'^(https?)/+', r'\1://', s)
    return s if re.match(r'https?://', s) else f'https://{s}'


def pec(s):
    s = (s or '').strip()
    return '' if not s or s.lower() == 'non disponibile' else s


def main():
    if '--scarica' in sys.argv:
        scarica()

    arera = json.load(open(ARERA, encoding='utf-8'))['elenco']
    per_istat = {c['istat']: c for c in arera}
    per_catastale = {c['catastale']: c for c in arera}
    per_nome_regione = defaultdict(list)
    for c in arera:
        per_nome_regione[(norm(c['comune'].replace('_', ' ')), c['regione'])].append(c)

    def comune_edificio(codice, nome, sigla):
        """Il Comune ARERA di un edificio: il codice ISTAT, tranne in Sardegna dove i codici sono cambiati (si usa il nome)."""
        c = per_istat.get(codice)
        if c and c['regione'] != '20':
            return c
        cand = per_nome_regione.get((norm(nome), '20'), [])
        if len(cand) == 1:
            return cand[0]
        return c

    # ---------- edifici ----------
    tab = {k: leggi(f) for k, f in F_EDI.items()}
    righe_per = {k: defaultdict(list) for k in tab}
    for k, righe in tab.items():
        for r in righe:
            righe_per[k][r['CODICEEDIFICIO']].append(r)
    collaudo = defaultdict(list)
    for r in leggi(F_COLLAUDO):
        collaudo[r['CODICEEDIFICIO']].append(valore(r['CERTIFICATOCOLLAUDOSTATICO']))

    edifici, scuole_edificio, senza_comune = {}, defaultdict(set), Counter()
    for codice, righe in righe_per['anagrafe'].items():
        r0 = righe[0]
        c = comune_edificio(r0['CODICECOMUNE'], r0['DESCRIZIONECOMUNE'], r0['SIGLAPROVINCIA'])
        if not c:
            senza_comune[(r0['CODICECOMUNE'], r0['DESCRIZIONECOMUNE'])] += 1
            continue
        indirizzo = ' '.join(x for x in [titolo(r0['TIPOLOGIAINDIRIZZO']), titolo(r0['DENOMINAZIONEINDIRIZZO']), (r0['NUMEROCIVICO'] or '').strip()] if x and x not in ('-', '_'))
        e = {'id': codice, 'istat': c['istat'], 'ind': indirizzo, 'cap': (r0['CAP'] or '').strip()}
        for chiave, (file, colonna) in CAMPI.items():
            e[chiave] = unisci([valore(r[colonna]) for r in righe_per[file].get(codice, [])])
        eta = righe_per['eta'].get(codice, [])
        anni = {anno(r['ANNOCOSTRUZIONE']) for r in eta} - {None}
        e['anno'] = anni.pop() if len(anni) == 1 else None
        periodi = {r['PERIODOCOSTRUZIONE'] for r in eta if re.search(r'\d{4}', r['PERIODOCOSTRUZIONE'])}
        e['periodo'] = periodi.pop() if len(periodi) == 1 else ''
        adatt = {anno(r['ANNOADATTAMENTO']) for r in eta} - {None}
        e['adatt'] = adatt.pop() if len(adatt) == 1 else None
        zone = {r['CLASSIFICAZIONESISMICANAZIONALE'] for r in righe_per['vincoli'].get(codice, []) if r['CLASSIFICAZIONESISMICANAZIONALE'] in '1234'}
        e['zona'] = int(zone.pop()) if len(zone) == 1 else None
        piani = {r['NUMEROCOMPLESSIVOPIANI'] for r in righe_per['consistenza'].get(codice, []) if r['NUMEROCOMPLESSIVOPIANI'].isdigit() and 0 < int(r['NUMEROCOMPLESSIVOPIANI']) < 40}
        e['piani'] = int(piani.pop()) if len(piani) == 1 else None
        e['collaudo'] = unisci(collaudo[codice]) if codice in collaudo else ''  # '' = edificio non presente nel 2018/19
        e['sc'] = sorted({r['CODICESCUOLA'] for r in righe})
        for s in e['sc']:
            scuole_edificio[s].add(codice)
        edifici[codice] = e

    # ---------- scuole ----------
    anagrafi = [(f[15:21], leggi(f)) for f in F_SCUOLE]  # ('202425', righe)…
    ao = leggi(F_SCUOLE_AO)
    scuole = {}

    def scheda_scuola(r, anno_sc):
        cat = per_catastale.get(r['CODICECOMUNESCUOLA'])
        return {
            'codice': r['CODICESCUOLA'], 'nome': titolo(r['DENOMINAZIONESCUOLA']), 'tipo': r['DESCRIZIONETIPOLOGIAGRADOISTRUZIONESCUOLA'].capitalize(),
            'ordine': ordine_di(r['DESCRIZIONETIPOLOGIAGRADOISTRUZIONESCUOLA'], r['CODICESCUOLA']),
            'istat': cat['istat'] if cat else '', 'ind': titolo(r['INDIRIZZOSCUOLA']), 'cap': r['CAPSCUOLA'],
            'istituto': r['CODICEISTITUTORIFERIMENTO'], 'nomeIstituto': titolo(r['DENOMINAZIONEISTITUTORIFERIMENTO']),
            'pec': pec(r['INDIRIZZOPECSCUOLA']), 'email': pec(r['INDIRIZZOEMAILSCUOLA']), 'sito': sito(r['SITOWEBSCUOLA']),
            'anno': anno_sc,
        }

    for anno_sc, righe in anagrafi:  # l'ultimo anno vince: nome, PEC e sito aggiornati
        for r in righe:
            scuole[r['CODICESCUOLA']] = scheda_scuola(r, anno_sc)
    for r in ao:
        if r['PROVINCIA'] == 'AOSTA':
            scuole.setdefault(r['CODICESCUOLA'], scheda_scuola(r, '202627'))

    # Le scuole nuove del 2026/27 (codice cambiato con il dimensionamento): stesso Comune, stesso ordine
    # e stesso indirizzo di una scuola che aveva gli edifici → prendono quegli edifici, dicendolo.
    prima = defaultdict(list)
    for cod, s in scuole.items():
        if cod in scuole_edificio:
            prima[(s['istat'], s['ordine'], norm(s['ind']))].append(cod)
    collegate = 0
    for cod, s in scuole.items():
        if cod in scuole_edificio or not s['istat']:
            continue
        cand = [c for c in prima.get((s['istat'], s['ordine'], norm(s['ind'])), []) if scuole[c]['anno'] != '202627']  # noqa
        if len(cand) == 1:
            s['codicePrima'] = cand[0]
            collegate += 1

    # alunni e classi 2024/25
    alunni = defaultdict(lambda: [0, 0])
    for r in leggi(F_ALUNNI):
        a = alunni[r['CODICESCUOLA']]
        a[0] += int(r['CLASSI'] or 0)
        a[1] += int(r['ALUNNIMASCHI'] or 0) + int(r['ALUNNIFEMMINE'] or 0)
    for r in leggi(F_INFANZIA):
        a = alunni[r['CODICESCUOLA']]
        a[0] += int(r['CLASSI'] or 0)
        a[1] += int(r['BAMBINIMASCHI'] or 0) + int(r['BAMBINIFEMMINE'] or 0)
    for cod, s in scuole.items():
        if cod in alunni:
            s['classi'], s['alunni'] = alunni[cod]
        s['edifici'] = sorted(scuole_edificio.get(cod, []))
        s['attiva'] = s['anno'] == '202627'
        del s['anno']

    # le scuole che compaiono solo nell'edilizia (codici spariti dall'anagrafe)
    for cod in scuole_edificio:
        if cod not in scuole:
            e = edifici[next(iter(scuole_edificio[cod]))]
            scuole[cod] = {'codice': cod, 'nome': '', 'tipo': '', 'ordine': ordine_di('', cod), 'istat': e['istat'], 'ind': '', 'cap': '',
                           'istituto': '', 'nomeIstituto': '', 'pec': '', 'email': '', 'sito': '', 'edifici': sorted(scuole_edificio[cod]), 'attiva': False}
            if cod in alunni:
                scuole[cod]['classi'], scuole[cod]['alunni'] = alunni[cod]

    # ordine ed ente responsabile dell'edificio
    for e in edifici.values():
        ordini = sorted({scuole[s]['ordine'] for s in e['sc'] if s in scuole})
        e['ordini'] = ordini
        e['enti'] = sorted({ENTE_DI[o] for o in ordini}) or ['nd']

    # ---------- enti responsabili (PEC) ----------
    racc = modulo_js(os.path.join(REPO, 'raccolta', 'src', 'dati', 'raccolta.js'))
    pec_racc = {c[0]: (c[5], c[6]) for c in racc['comuni']}
    ipa = modulo_js(os.path.join(REPO, 'chiedo-gli-atti', 'src', 'dati', 'enti.js'))
    pec_ipa_comune, pec_ipa_nome = {}, defaultdict(list)
    area_vasta = defaultdict(list)
    for nome, cat, comune, prov, p, s, _ in ipa['enti']:
        if cat == 'L6' and (norm(nome).startswith('comune') or norm(nome) == 'roma capitale'):
            pec_ipa_comune[(norm(comune), prov)] = (p, s)
            pec_ipa_nome[norm(comune)].append((p, s))
        if cat in ('L5', 'L45') and not norm(nome).startswith(('unione', 'upi')):
            area_vasta[prov].append((nome, p, s))
        if norm(nome).startswith('ente di decentramento regionale'):
            area_vasta['EDR-' + prov].append((nome, p, s))
        if nome == "Regione Autonoma Valle D'Aosta":
            area_vasta['AO'].append(("Regione autonoma Valle d'Aosta", p, s))
    sigla_ipa = {'SU': 'CI'}
    enti_prov = {}
    for sigla in sorted({c['sigla'] for c in arera}):
        if sigla in ('TN', 'BZ'):
            continue
        chiave = f'EDR-{sigla}' if sigla in ('GO', 'PN', 'TS', 'UD') else sigla_ipa.get(sigla, sigla)
        cand = area_vasta.get(chiave, [])
        if len(cand) >= 1:
            nome, p, s = cand[0]
            nome = nome.replace("Citta'", 'Città').replace('CITTA\'', 'Città')
            if nome.isupper():
                nome = titolo(nome).replace(' Di ', ' di ').replace(' Del ', ' del ').replace(" Dell'", " dell'")
            enti_prov[sigla] = {'nome': nome, 'pec': p.lower(), 'sito': sito(s)}

    # ---------- per Comune e per provincia ----------
    per_comune = defaultdict(list)
    for e in edifici.values():
        per_comune[e['istat']].append(e)

    def si(e, k):
        if k == 'antincendio':
            return e['cpi'] == 'S' or e['scia'] == 'S'
        return e[k] == 'S'

    quote = {}
    for istat, ed in per_comune.items():
        quote[istat] = {k: sum(1 for e in ed if si(e, k)) / len(ed) for k in INDICATORI}
    med_prov, med_reg = defaultdict(lambda: defaultdict(list)), defaultdict(lambda: defaultdict(list))
    for istat, q in quote.items():
        c = per_istat[istat]
        for k, v in q.items():
            med_prov[c['sigla']][k].append(v)
            med_reg[REGIONI[c['regione']]][k].append(v)
    tonda = lambda v: round(100 * median(v), 1)
    mediane = {
        'provincia': {s: {**{k: tonda(v) for k, v in d.items()}, 'comuni': len(next(iter(d.values())))} for s, d in med_prov.items()},
        'regione': {s: {**{k: tonda(v) for k, v in d.items()}, 'comuni': len(next(iter(d.values())))} for s, d in med_reg.items()},
    }

    comuni, per_prov = [], defaultdict(lambda: {'comuni': {}, 'edifici': {}, 'scuole': {}})
    scuole_per_comune = defaultdict(list)
    for cod, s in scuole.items():
        if s['istat']:
            scuole_per_comune[s['istat']].append(cod)
    conti = Counter()
    for c in sorted(arera, key=lambda c: norm(c['comune'])):
        istat, sigla = c['istat'], c['sigla']
        nome = c['comune'].replace('_', ' ')
        ed = per_comune.get(istat, [])
        sc_attive = [x for x in scuole_per_comune.get(istat, []) if scuole[x]['attiva']]
        comuni.append([istat, nome, sigla, REGIONI[c['regione']], len(ed), len(sc_attive)])
        p, s = pec_racc.get(istat) or ('', '')
        if not p:
            p, s = pec_ipa_comune.get((norm(nome), sigla_ipa.get(sigla, sigla)), ('', ''))
        if not p and len(pec_ipa_nome.get(norm(nome), [])) == 1:
            p, s = pec_ipa_nome[norm(nome)][0]
        prov = per_prov[sigla]
        prov['comuni'][istat] = {'pec': p.lower() if p else '', 'sito': sito(s), 'edifici': sorted(e['id'] for e in ed),
                                 'scuole': sorted(set(sc_attive) | {x for e in ed for x in e['sc']})}
        conti['pec'] += bool(p)
        for e in ed:
            prov['edifici'][e['id']] = {**{k: e[k] for k in ('istat', 'ind', 'cap', 'anno', 'periodo', 'adatt', 'zona', 'piani', 'sc', 'ordini', 'enti')},
                                        'v': ''.join(e[k] or '-' for k in VOCI)}
        for x in prov['comuni'][istat]['scuole']:
            prov['scuole'][x] = scuole[x]
            if scuole[x].get('codicePrima'):
                vecchia = scuole[x]['codicePrima']
                prov['scuole'][vecchia] = scuole[vecchia]

    # le schede delle scuole con «codicePrima» puntano a edifici dello stesso Comune: già nel file
    os.makedirs(os.path.join(USCITA, 'p'), exist_ok=True)
    for f in os.listdir(os.path.join(USCITA, 'p')):
        os.remove(os.path.join(USCITA, 'p', f))
    for sigla, dati in per_prov.items():
        dati['ente'] = enti_prov.get(sigla)
        with open(os.path.join(USCITA, 'p', f'{sigla}.json'), 'w', encoding='utf-8') as f:
            json.dump(dati, f, ensure_ascii=False, separators=(',', ':'))

    indice_scuole = sorted(([s['codice'], s['nome'] or s['codice'], s['istat'], 1 if s['attiva'] else 0]
                            for s in scuole.values() if s['istat'] in per_istat), key=lambda r: r[0])
    with open(os.path.join(USCITA, 'scuole.json'), 'w', encoding='utf-8') as f:
        json.dump({'anno': '2026/27', 'scuole': indice_scuole}, f, ensure_ascii=False, separators=(',', ':'))

    elenco = {
        'aggiornato': time.strftime('%Y-%m-%d'),
        'edilizia': {'anno': '2024/25', 'dati_al': '2025-08-06', 'collaudo_anno': '2018/19'},
        'studenti': {'anno': '2024/25', 'dati_al': '2025-08-31'},
        'anagrafe': {'anno': '2026/27', 'dati_al': '2026-09-01'},
        'licenza': 'IODL 2.0',
        'indicatori': INDICATORI,
        'voci': VOCI,
        'mediane': mediane,
        'enti': enti_prov,
        'comuni': comuni,
    }
    with open(os.path.join(USCITA, 'comuni.json'), 'w', encoding='utf-8') as f:
        json.dump(elenco, f, ensure_ascii=False, separators=(',', ':'))

    print(f'{len(edifici)} edifici, {len(scuole)} scuole ({collegate} con il codice nuovo collegato), '
          f'{sum(1 for c in comuni if c[4])} Comuni con edifici su {len(comuni)}, PEC dei Comuni {conti["pec"]}, '
          f'enti di area vasta {len(enti_prov)}; edifici senza Comune: {sum(senza_comune.values())} {list(senza_comune)[:5]}')


if __name__ == '__main__':
    main()
