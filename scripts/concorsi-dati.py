#!/usr/bin/env python3
"""Concorsi pubblici: i bandi aperti sul portale inPA, divisi per Regione.

Uso:
    python3 -I -B scripts/concorsi-dati.py            # aggiorna (legge solo le pagine nuove o cambiate)
    python3 -I -B scripts/concorsi-dati.py --prova 5  # legge solo 5 pagine, per provare
    python3 -I -B scripts/concorsi-dati.py --solo-scrivi  # rifà i JSON dalle pagine già lette
    python3 -I -B scripts/concorsi-dati.py --solo-fonti   # rifà solo src/dati/fonti.js

Le norme (concorsi/dati/fonti.json) sono lette a mano su Normattiva e Gazzetta Ufficiale nel
testo vigente al giorno di «verificato_il»: quando cambia una norma si aggiorna fonti.json e
si rilancia lo script con --solo-fonti.

Fonte: portale del reclutamento inPA del Dipartimento della Funzione pubblica,
https://www.inpa.gov.it (contenuti con licenza CC BY 3.0 IT, vedi /note-legali-app/).

Cosa legge, e perché così:
- robots.txt di www.inpa.gov.it (letto il 13/12/2026): consente tutto tranne /wp-admin/,
  /wp-login.php, /xmlrpc.php, /admin-area/ e /wp-json/. Lo script lo rilegge a ogni giro e si
  ferma se /bandi-e-avvisi/ o la sitemap diventano vietati.
- robots.txt di portale.inpa.gov.it: «Disallow: /». Per questo NON si usano le API del portale
  né si scaricano i PDF dei bandi: nella pagina si mette solo il link alla scheda pubblica.
- La sitemap https://www.inpa.gov.it/sitemap-bandi.xml elenca le schede dei bandi con la data
  di ultima modifica; ogni scheda (/bandi-e-avvisi/dettaglio-bando-avviso/?concorso_id=…) ha
  nel suo HTML: titolo, Area geografica, Valutazione, Stato, date di apertura e chiusura,
  Numero di posti, Ente di riferimento.
- Una richiesta per volta, 1,2 secondi di pausa, User-Agent «PolpoCivico/1.0 (strumenti civici)».
  Le pagine lette restano in ~/dati-civici/concorsi/pagine/ (fuori dal repository): al giro
  dopo si rileggono solo quelle con lastmod più recente.

Scrive (nel repository):
    concorsi/src/dati/fonti.js      le norme verificate di concorsi/dati/fonti.json (sempre)
    concorsi/dati/regioni.json      aggiornamento, fonte, licenza, conteggi per Regione
    concorsi/dati/r/<regione>.json  i bandi aperti di quella Regione (chiusura >= oggi)
Un bando con più Regioni compare in ognuna; quelli «nazionali» (Area geografica Italia o tutte
le Regioni) finiscono in r/nazionali.json.
"""
import html
import json
import os
import re
import sys
import time
import urllib.request
import urllib.robotparser
from datetime import date, datetime, timezone

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/concorsi')
PAGINE = os.path.join(GREZZI, 'pagine')
USCITA = os.path.join(REPO, 'concorsi', 'dati')
UA = 'PolpoCivico/1.0 (strumenti civici)'
SITO = 'https://www.inpa.gov.it'
SITEMAP = SITO + '/sitemap-bandi.xml'
PAUSA = 1.2

REGIONI = ['Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio',
           'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana',
           'Trentino-Alto Adige', 'Umbria', "Valle d'Aosta", 'Veneto']
MESI = {m: i + 1 for i, m in enumerate(['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto',
                                        'settembre', 'ottobre', 'novembre', 'dicembre'])}


def norm(s):
    s = s.lower().replace('’', "'").replace('-', ' ')
    for a, b in (('à', 'a'), ('è', 'e'), ('é', 'e'), ('ì', 'i'), ('ò', 'o'), ('ù', 'u')):
        s = s.replace(a, b)
    return re.sub(r'\s+', ' ', s).strip()


NOMI = {norm(r): r for r in REGIONI}
NOMI.update({norm('Friuli Venezia Giulia'): 'Friuli-Venezia Giulia', norm('Trentino Alto Adige'): 'Trentino-Alto Adige',
             norm('Valle d Aosta'): "Valle d'Aosta", norm('Provincia autonoma di Trento'): 'Trentino-Alto Adige',
             norm('Provincia autonoma di Bolzano'): 'Trentino-Alto Adige', 'trento': 'Trentino-Alto Adige', 'bolzano': 'Trentino-Alto Adige'})


def slug(regione):
    return 'nazionali' if regione == 'nazionali' else re.sub(r'[^a-z]+', '-', norm(regione)).strip('-')


def leggi_url(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'it'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode('utf-8', 'replace')


def robots():
    rp = urllib.robotparser.RobotFileParser()
    rp.parse(leggi_url(SITO + '/robots.txt').splitlines())
    for u in (SITEMAP, SITO + '/bandi-e-avvisi/dettaglio-bando-avviso/?concorso_id=x'):
        if not rp.can_fetch(UA, u):
            sys.exit(f'robots.txt di inpa.gov.it ora vieta {u}: mi fermo.')


def testo(frammento):
    s = re.sub(r'<br\s*/?>', ' ', frammento)
    s = re.sub(r'<[^>]+>', ' ', s)
    return re.sub(r'\s+', ' ', html.unescape(s)).replace('’', "'").replace('‘', "'").strip()


def campo(pagina, etichetta):
    m = re.search(r'concorso-label[^>]*>\s*' + re.escape(etichetta) + r':\s*</span>\s*<span[^>]*>(.*?)</span>', pagina, re.S)
    return testo(m.group(1)) if m else None


def data_it(s):
    """«12 Gennaio 2027  23:59» → '2027-01-12'."""
    if not s:
        return None
    m = re.match(r'(\d{1,2})\s+([A-Za-zàé]+)\s+(\d{4})', s.strip())
    if not m or m.group(2).lower() not in MESI:
        return None
    return date(int(m.group(3)), MESI[m.group(2).lower()], int(m.group(1))).isoformat()


def regioni_di(area):
    """Dall'«Area geografica» alle Regioni; [] se nazionale o non riconosciuta."""
    if not area:
        return None
    pezzi = [norm(p) for p in re.split(r'[,;/]| e (?=[A-Z])', area) if p.strip()]
    if len(pezzi) >= len(REGIONI):  # un elenco di tutte le Province (o quasi): bando nazionale
        return ['nazionali']
    trovate = []
    for p in pezzi:
        if p in NOMI:
            trovate.append(NOMI[p])
        else:
            for k, v in NOMI.items():
                if k in p:
                    trovate.append(v)
                    break
    trovate = sorted(set(trovate))
    if not trovate or len(trovate) >= len(REGIONI) or 'italia' in norm(area) or 'nazional' in norm(area) or 'estero' in norm(area):
        return ['nazionali'] if not trovate or len(trovate) >= len(REGIONI) else trovate
    return trovate


def scheda(pagina, cid):
    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', pagina, re.S)
    stato = re.search(r'concorso-status\s+([^\s"]+)', pagina)
    posti = campo(pagina, 'Numero di posti')
    area = campo(pagina, 'Area geografica')
    return {
        'id': cid,
        'titolo': testo(h1.group(1)) if h1 else None,
        'ente': campo(pagina, 'Ente di riferimento'),
        'area': area,
        'regioni': regioni_di(area),
        'valutazione': campo(pagina, 'Valutazione'),
        'stato': stato.group(1) if stato else None,
        'apertura': data_it(campo(pagina, 'Data apertura candidature')),
        'chiusura': data_it(campo(pagina, 'Data chiusura candidature')),
        'posti': int(posti) if posti and posti.isdigit() else None,
    }


def scarica(prova=None):
    robots()
    os.makedirs(PAGINE, exist_ok=True)
    time.sleep(PAUSA)
    xml = leggi_url(SITEMAP)
    open(os.path.join(GREZZI, 'sitemap-bandi.xml'), 'w', encoding='utf-8').write(xml)
    voci = re.findall(r'<loc>([^<]*concorso_id=([0-9a-f]+))</loc>\s*<lastmod>([^<]+)</lastmod>', xml)
    print(len(voci), 'schede nella sitemap')
    lette = 0
    for url, cid, lastmod in voci:
        if prova is not None and lette >= prova:
            break
        f = os.path.join(PAGINE, cid + '.html')
        quando = datetime.fromisoformat(lastmod.replace('Z', '+00:00'))
        if os.path.exists(f) and datetime.fromtimestamp(os.path.getmtime(f), timezone.utc) >= quando:
            continue
        time.sleep(PAUSA)
        try:
            pagina = leggi_url(SITO + '/bandi-e-avvisi/dettaglio-bando-avviso/?concorso_id=' + cid)
        except Exception as e:  # una scheda che non risponde non ferma il giro
            print('  non letta', cid, e)
            continue
        open(f, 'w', encoding='utf-8').write(pagina)
        lette += 1
        if lette % 50 == 0:
            print(' ', lette, 'lette')
    print(lette, 'schede lette in questo giro')
    return [cid for _, cid, _ in voci]


def scrivi(ids=None):
    oggi = date.today().isoformat()
    if ids is None:
        xml = open(os.path.join(GREZZI, 'sitemap-bandi.xml'), encoding='utf-8').read()
        ids = re.findall(r'concorso_id=([0-9a-f]+)', xml)
    per_regione = {r: [] for r in REGIONI + ['nazionali']}
    scartati = {'chiusi': 0, 'senza_data': 0, 'non_letti': 0}
    for cid in dict.fromkeys(ids):
        f = os.path.join(PAGINE, cid + '.html')
        if not os.path.exists(f):
            scartati['non_letti'] += 1
            continue
        s = scheda(open(f, encoding='utf-8').read(), cid)
        if not s['chiusura'] or not s['titolo']:
            scartati['senza_data'] += 1
            continue
        if s['chiusura'] < oggi or (s['stato'] or '').lower() in ('chiuso', 'scaduto', 'annullato', 'revocato', 'sospeso'):
            scartati['chiusi'] += 1
            continue
        riga = {k: s[k] for k in ('id', 'titolo', 'ente', 'valutazione', 'apertura', 'chiusura', 'posti', 'stato')}
        for r in s['regioni'] or ['nazionali']:
            per_regione[r].append(riga)
    os.makedirs(os.path.join(USCITA, 'r'), exist_ok=True)
    conteggi = {}
    for r, lista in per_regione.items():
        lista.sort(key=lambda x: (x['chiusura'], x['ente'] or ''))
        conteggi[r] = {'file': slug(r), 'bandi': len(lista), 'posti': sum(x['posti'] or 0 for x in lista)}
        json.dump({'regione': r, 'aggiornato': oggi, 'bandi': lista}, open(os.path.join(USCITA, 'r', slug(r) + '.json'), 'w', encoding='utf-8'),
                  ensure_ascii=False, separators=(',', ':'))
    json.dump({
        'aggiornato': oggi,
        'fonte': 'Portale del reclutamento inPA, Dipartimento della Funzione pubblica',
        'url': SITO + '/bandi-e-avvisi/',
        'licenza': 'CC BY 3.0 IT (note legali del portale inPA)',
        'scheda': SITO + '/bandi-e-avvisi/dettaglio-bando-avviso/?concorso_id=',
        'scartati': scartati,
        'regioni': conteggi,
    }, open(os.path.join(USCITA, 'regioni.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    tot = len({x['id'] for v in per_regione.values() for x in v})
    print(tot, 'bandi aperti;', scartati)


def scrivi_fonti():
    d = json.load(open(os.path.join(USCITA, 'fonti.json'), encoding='utf-8'))
    errori = [f"{n['id']}: manca l'indirizzo" for n in d['norme'] if not n.get('url', '').startswith('https://')]
    if len({n['id'] for n in d['norme']}) != len(d['norme']):
        errori.append('id doppi in fonti.json')
    if errori:
        sys.exit('\n'.join(errori))
    dati = {'verificato': d['verificato_il'], 'norme': {n['id']: {'titolo': n['titolo'], 'url': n['url'], 'vigore': n.get('vigore')} for n in d['norme']},
            'pagine': d['pagine_ufficiali']}
    out = ('// Fonti verificate per «Concorsi pubblici». File generato da scripts/concorsi-dati.py\n'
           '// da concorsi/dati/fonti.json: non modificarlo a mano.\n\n'
           f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
    os.makedirs(os.path.join(REPO, 'concorsi', 'src', 'dati'), exist_ok=True)
    open(os.path.join(REPO, 'concorsi', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
    print(len(dati['norme']), 'norme in src/dati/fonti.js')


if __name__ == '__main__':
    a = sys.argv[1:]
    scrivi_fonti()
    if '--solo-fonti' in a:
        pass
    elif '--solo-scrivi' in a:
        scrivi()
    else:
        prova = int(a[a.index('--prova') + 1]) if '--prova' in a else None
        scrivi(scarica(prova))
