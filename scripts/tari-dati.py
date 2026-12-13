#!/usr/bin/env python3
"""Quanto pago di TARI: dai dati aperti del Catasto rifiuti di ISPRA ai file di tari/dati/.

Uso:
  python3 -I -B scripts/tari-dati.py             # usa i file già scaricati in ~/dati-civici/tari/grezzi/
  python3 -I -B scripts/tari-dati.py --scarica   # prima li riscarica da ISPRA (una richiesta per volta, pausa 1,5 s)

Fonti (lette il 13/12/2026):
  - Costi di gestione del servizio di igiene urbana per Comune, euro per abitante (CTOTab e voci),
    anni 2024 e 2023: https://www.catasto-rifiuti.isprambiente.it/index.php?pg=downloadcosticomune
  - Produzione e raccolta differenziata per Comune, anno 2024:
    https://www.catasto-rifiuti.isprambiente.it/index.php?pg=downloadComune
  Licenza: dati ISPRA, CC BY 4.0 (note legali di isprambiente.gov.it). Il sito del Catasto non ha un
  robots.txt (risponde 404, controllato il 13/12/2026): nessun divieto.
  - Elenco dei Comuni con codice ISTAT attuale, sigla e Regione: per-te/dati/comuni.json (già nel repository).
  - PEC e sito del Comune (IndicePA, CC BY 4.0): dai dati di «Chi raccoglie i rifiuti?» (raccolta/src/dati/raccolta.js).
  - Norme: tari/dati/fonti.json (verificate a mano) diventa il modulo tari/src/dati/fonti.js.

Cosa scrive (solo dentro tari/dati/):
  - comuni.json: l'elenco per la ricerca [istat, nome, sigla, regione]
  - confronto.json: per anno, Regione e fascia di abitanti la mediana del costo per abitante, della
    raccolta differenziata e dei chili per abitante, calcolata solo sui Comuni con un dato loro (non di unione)
  - p/<sigla>.json: per ogni Comune della provincia il costo per abitante con le voci, l'anno, la raccolta
    differenziata, i chili per abitante, la fascia, l'eventuale aggregazione (unione di Comuni), PEC e sito
  - ../src/dati/fonti.js: le regole di tari/dati/fonti.json come modulo ES

Regole di abbinamento: codice ISTAT a 6 cifre (le ultime 6 del codice ISPRA a 8 cifre); se non c'è
(Comuni della Sardegna con i codici cambiati nel 2025, fusioni), nome normalizzato nella stessa Regione.
I costi di un'unione di Comuni («Dato aggregazione») valgono per tutti i Comuni che ISPRA mette nella stessa
aggregazione della raccolta, se il numero coincide; altrimenti solo per il Comune capofila.
Per il costo vale il 2024; se il Comune non è nel campione 2024 si usa il 2023, con il suo confronto.
"""
import csv
import io
import json
import os
import re
import statistics
import sys
import time
import unicodedata
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/tari/grezzi')
OUT = os.path.join(REPO, 'tari', 'dati')
UA = 'PolpoCivico/1.0 (strumenti civici)'
BASE = 'https://www.catasto-rifiuti.isprambiente.it'
FILE = {
    'costi_2024.csv': '/costi/getCostiComunaleproc.csv.php?costicomuneproc&aa=2024&regid=1&regid2=Italia&reg1=Italia&p=1',
    'costi_2023.csv': '/costi/getCostiComunaleproc.csv.php?costicomuneproc&aa=2023&regid=1&regid2=Italia&reg1=Italia&p=1',
    'ru_2024.csv': '/get/getDettaglioComunale.csv.php?&aa=2024',
}
ANNI_COSTI = [2024, 2023]
ANNO_RD = 2024
VOCI = ['CRT', 'CTS', 'CRD', 'CTR', 'CSL', 'CC', 'CK', 'ALTRI']
FASCE = [(2000, 'fino a 2.000 abitanti'), (5000, 'da 2.001 a 5.000 abitanti'), (15000, 'da 5.001 a 15.000 abitanti'),
         (50000, 'da 15.001 a 50.000 abitanti'), (10**9, 'oltre 50.000 abitanti')]
MINIMO_GRUPPO = 8


def scarica():
    os.makedirs(GREZZI, exist_ok=True)
    for nome, percorso in FILE.items():
        req = urllib.request.Request(BASE + percorso, headers={'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=180) as r:
            open(os.path.join(GREZZI, nome), 'wb').write(r.read())
        print('scaricato', nome)
        time.sleep(1.5)
    open(os.path.join(GREZZI, 'letto.txt'), 'w').write(time.strftime('%Y-%m-%d'))


def norm(s):
    s = unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r"\[.*?\]", ' ', s)
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def num(s):
    s = (s or '').strip().rstrip('%').strip()
    if s in ('', '-'):
        return None
    return float(s.replace('.', '').replace(',', '.'))


def righe(nome):
    testo = open(os.path.join(GREZZI, nome), encoding='latin-1').read()
    for riga in csv.reader(io.StringIO(testo), delimiter=';'):
        riga = [c.strip() for c in riga]
        if riga and re.fullmatch(r'\d{7,8}', riga[0]):
            yield riga


def fascia(pop):
    for tetto, nome in FASCE:
        if pop <= tetto:
            return nome
    return FASCE[-1][1]


def mediana(v):
    v = [x for x in v if x is not None]
    return round(statistics.median(v), 2) if v else None


def main():
    if '--scarica' in sys.argv:
        scarica()
    letto = open(os.path.join(GREZZI, 'letto.txt')).read().strip() if os.path.exists(os.path.join(GREZZI, 'letto.txt')) else ''
    elenco = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))
    regioni = elenco['regioni']
    comuni = {c[0]: {'istat': c[0], 'nome': c[1], 'sigla': c[2], 'regione': regioni[c[2]]} for c in elenco['comuni']}
    per_nome = {}
    for c in comuni.values():
        per_nome.setdefault((norm(c['regione'])[:6], norm(c['nome'])), []).append(c['istat'])

    def trova(codice, nome, regione_hint=''):
        k = codice[-6:].zfill(6)
        if k in comuni and (not nome or norm(comuni[k]['nome']).split(' ')[0] == norm(nome).split(' ')[0]):
            return k
        n = norm(re.split(r' - Dato aggregazione', nome)[0])
        cand = [i for (r, nn), ii in per_nome.items() if nn == n and (not regione_hint or r == norm(regione_hint)[:6]) for i in ii]
        if len(cand) == 1:
            return cand[0]
        if '?' in nome:  # nel file ISPRA le lettere accentate di alcuni nomi sardi sono diventate «??»
            pezzi = re.split(r'\?+', re.split(r' - Dato aggregazione', nome)[0])
            schema = re.compile('^' + '.{0,2}'.join(re.escape(norm(p)).replace('\\ ', ' ') for p in pezzi) + '$')
            cand = [i for (r, nn), ii in per_nome.items() if schema.match(nn) and (not regione_hint or r == norm(regione_hint)[:6]) for i in ii]
            if len(cand) == 1:
                return cand[0]
        return k if k in comuni else None

    # --- raccolta differenziata 2024 ---
    ru, aggr, da_codice = {}, {}, {}
    non_trovati = []
    for r in righe('ru_2024.csv'):
        istat = trova(r[0], r[3], r[1])
        if not istat:
            non_trovati.append(('ru', r[0], r[3]))
            continue
        da_codice[r[0].zfill(8)] = istat
        pop = int(num(r[4]) or 0)
        rif = r[5]
        r = r + [''] * (25 - len(r))
        tot = num(r[23])
        rd = num(r[24])
        ru[istat] = {'pop': pop, 'rif': rif, 'tot_t': tot, 'rd': rd}
        m = re.match(r'(?:Vedi aggregazione|Aggregazione): (.*)', rif)
        if m:
            aggr.setdefault(m.group(1).strip(), []).append(istat)
    for nome, membri in aggr.items():
        capo = [i for i in membri if ru[i]['rif'].startswith('Aggregazione')]
        pop = sum(ru[i]['pop'] for i in membri)
        if capo:
            c = ru[capo[0]]
            for i in membri:
                ru[i]['agg'] = {'nome': nome, 'n': len(membri)}
                ru[i]['rd_agg'] = c['rd']
                ru[i]['kg_agg'] = round(c['tot_t'] * 1000 / pop, 1) if c['tot_t'] and pop else None

    # --- costi 2024 e 2023 ---
    costi = {a: {} for a in ANNI_COSTI}
    for anno in ANNI_COSTI:
        membri_di, dati_agg = {}, {}
        for r in righe(f'costi_{anno}.csv'):
            istat = da_codice.get(r[0].zfill(8)) or trova(r[0], r[1])
            if not istat:
                non_trovati.append((f'costi {anno}', r[0], r[1]))
                continue
            if r[3].startswith('Vedi aggregazione:'):  # Comune che fa parte di un'unione: il dato è sulla riga dell'unione
                membri_di.setdefault(r[3].split(':', 1)[1].strip(), []).append(istat)
                continue
            n = int(num(r[3]) or 1)
            voci = dict(zip(VOCI, [num(x) for x in r[5:13]]))
            tot = num(r[13])
            if tot is None:
                continue
            rec = {'costo': round(tot, 2), 'voci': {k: round(v, 2) for k, v in voci.items() if v}, 'pop_isp': int(num(r[4]) or 0)}
            if n > 1:
                nome_agg = r[1].split(' - Dato aggregazione', 1)[-1].strip()
                rec['agg'] = {'nome': nome_agg, 'n': n}
                dati_agg[nome_agg] = (istat, rec)
            else:
                costi[anno][istat] = rec
        for nome_agg, (capo, rec) in dati_agg.items():
            for i in {capo, *membri_di.get(nome_agg, [])}:
                costi[anno].setdefault(i, dict(rec, capofila=capo))

    # --- PEC e sito del Comune, dai dati di «Chi raccoglie i rifiuti?» ---
    pec = {}
    rac = os.path.join(REPO, 'raccolta', 'src', 'dati', 'raccolta.js')
    if os.path.exists(rac):
        t = open(rac, encoding='utf-8').read()
        d = json.loads(t[t.index('{'):t.rindex('}') + 1])
        for riga in d['comuni']:
            pec[riga[0]] = {'pec': riga[5], 'sito': riga[6]}

    # --- schede per Comune ---
    schede = {}
    for istat, c in comuni.items():
        r = ru.get(istat, {})
        pop = r.get('pop') or 0
        s = {'pop': pop or None, 'fascia': fascia(pop) if pop else None}
        for anno in ANNI_COSTI:
            k = costi[anno].get(istat)
            if k:
                s.update({'anno': anno, 'costo': k['costo'], 'voci': k['voci']})
                if not pop and k.get('pop_isp') and 'agg' not in k:
                    s['pop'] = k['pop_isp']; s['fascia'] = fascia(k['pop_isp'])
                if 'agg' in k:
                    s['agg_costo'] = {'nome': k['agg']['nome'], 'n': k['agg']['n'], 'capofila': comuni[k['capofila']]['nome']}
                break
        if r:
            if r.get('rif') == 'Comune':
                s['rd'] = r['rd']
                s['kg'] = round(r['tot_t'] * 1000 / pop, 1) if r.get('tot_t') and pop else None
            elif r.get('agg'):
                s['rd'] = r.get('rd_agg'); s['kg'] = r.get('kg_agg')
                s['agg_rd'] = r['agg']
            s['anno_rd'] = ANNO_RD
        if pec.get(istat, {}).get('pec'):
            s['pec'] = pec[istat]['pec']
        if pec.get(istat, {}).get('sito'):
            s['sito'] = pec[istat]['sito']
        schede[istat] = {k: v for k, v in s.items() if v is not None}

    # --- mediane dei simili (solo dati propri, non di unione) ---
    gruppi = {}
    for istat, s in schede.items():
        if 'fascia' not in s:
            continue
        reg = comuni[istat]['regione']
        for chiave in (f"{reg}|{s['fascia']}", f"Italia|{s['fascia']}"):
            g = gruppi.setdefault(chiave, {a: [] for a in ANNI_COSTI} | {'rd': [], 'kg': []})
            if 'costo' in s and 'agg_costo' not in s:
                g[s['anno']].append(s['costo'])
            if 'rd' in s and 'agg_rd' not in s:
                g['rd'].append(s['rd'])
            if 'kg' in s and 'agg_rd' not in s:
                g['kg'].append(s['kg'])
    confronto = {}
    for chiave, g in gruppi.items():
        confronto[chiave] = {
            **{str(a): {'mediana': mediana(g[a]), 'n': len(g[a])} for a in ANNI_COSTI if g[a]},
            'rd': {'mediana': mediana(g['rd']), 'n': len(g['rd'])} if g['rd'] else None,
            'kg': {'mediana': mediana(g['kg']), 'n': len(g['kg'])} if g['kg'] else None,
        }
    for istat, s in schede.items():
        if 'fascia' not in s:
            continue
        reg = comuni[istat]['regione']
        a = str(s.get('anno', 2024))
        g = confronto.get(f"{reg}|{s['fascia']}", {})
        s['gruppo'] = f"{reg}|{s['fascia']}" if g.get(a, {}).get('n', 0) >= MINIMO_GRUPPO else f"Italia|{s['fascia']}"

    fonti = {
        'costi': {'titolo': 'ISPRA, Catasto rifiuti: costi di gestione del servizio di igiene urbana per Comune', 'url': f'{BASE}/index.php?pg=downloadcosticomune'},
        'raccolta': {'titolo': 'ISPRA, Catasto rifiuti: produzione e raccolta differenziata per Comune', 'url': f'{BASE}/index.php?pg=downloadComune'},
        'licenza': 'CC BY 4.0 (ISPRA, note legali)',
        'letto': letto,
    }
    os.makedirs(os.path.join(OUT, 'p'), exist_ok=True)
    scrivi = lambda nome, dati: json.dump(dati, open(os.path.join(OUT, nome), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    scrivi('comuni.json', {'aggiornato': letto, 'fonti': fonti, 'anni_costi': ANNI_COSTI, 'anno_rd': ANNO_RD,
                           'comuni': [[c['istat'], c['nome'], c['sigla'], c['regione']] for c in sorted(comuni.values(), key=lambda c: norm(c['nome']))]})
    scrivi('confronto.json', {'aggiornato': letto, 'minimo_gruppo': MINIMO_GRUPPO, 'fasce': [f[1] for f in FASCE], 'gruppi': confronto})
    per_prov = {}
    for istat, s in schede.items():
        per_prov.setdefault(comuni[istat]['sigla'], {})[istat] = s
    for f in os.listdir(os.path.join(OUT, 'p')):
        os.remove(os.path.join(OUT, 'p', f))
    for sigla, d in per_prov.items():
        scrivi(f'p/{sigla}.json', d)
    # --- le norme ---
    f = json.load(open(os.path.join(REPO, 'tari', 'dati', 'fonti.json'), encoding='utf-8'))
    regole, errori = {}, []
    for r in f['regole']:
        if r['id'] in regole:
            errori.append(f"{r['id']}: doppione")
        if not r.get('norma', {}).get('url', '').startswith('https://'):
            errori.append(f"{r['id']}: norma senza indirizzo")
        regole[r['id']] = {k: v for k, v in r.items() if k not in ('id', 'note')}
    if errori:
        sys.exit('\n'.join(errori))
    os.makedirs(os.path.join(REPO, 'tari', 'src', 'dati'), exist_ok=True)
    open(os.path.join(REPO, 'tari', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(
        '// Fonti verificate per «Quanto pago di TARI». File generato da scripts/tari-dati.py\n'
        '// da tari/dati/fonti.json: non modificarlo a mano.\n\n'
        f"export default {json.dumps({'verificato': f['verificato_il'], 'regole': regole}, ensure_ascii=False, indent=1)};\n")

    con_costo = sum(1 for s in schede.values() if 'costo' in s)
    print(f'{len(schede)} Comuni, {con_costo} con il costo ({sum(1 for s in schede.values() if s.get("anno") == 2024)} del 2024), '
          f'{sum(1 for s in schede.values() if "rd" in s)} con la raccolta differenziata; {len(per_prov)} province')
    if non_trovati:
        print(len(non_trovati), 'righe ISPRA senza Comune abbinato:', non_trovati[:12])


if __name__ == '__main__':
    main()
