#!/usr/bin/env python3
"""Liti con i vicini: prepara i dati dello strumento vicini/.

Uso:
  python3 -I -B scripts/vicini-dati.py --scarica-albo   # rilegge il registro degli organismi di mediazione
  python3 -I -B scripts/vicini-dati.py                  # dai file letti ai moduli dello strumento

Cosa fa:
1. --scarica-albo legge il Registro degli organismi di mediazione del Ministero della Giustizia
   (https://mediazione.giustizia.it/ROM/ALBOORGANISMIMEDIAZIONE.ASPX, robots.txt assente: 404
   il 13/12/2026; il portale giustizia.it ha «Disallow:» vuoto). Una pagina per volta, 1,2 secondi
   di pausa, User-Agent «PolpoCivico/1.0 (strumenti civici)». Le pagine grezze vanno in
   ~/dati-civici/vicini/albo/ (fuori dal repository). Le sedi di ogni organismo attivo si leggono
   dalla pagina di dettaglio AlboOdMDettaglioSedi.aspx?ROM=<numero>, a pagine di 10.
   Se una pagina c'è già non la rilegge,
   quindi il comando si può interrompere e riprendere. Per ricominciare da capo: cancella la cartella.
2. Senza opzioni:
   - vicini/dati/fonti.json (norme verificate a mano su Normattiva, vedi «verificato_il»)
     diventa vicini/src/dati/fonti.js, usato da regole e test;
   - le sedi degli organismi attivi (non cancellati né sospesi) diventano
     vicini/dati/organismi/<SIGLA>.json, una provincia per file, e vicini/dati/organismi/indice.json.
   Dati pubblici del Ministero della Giustizia (dati di contatto di enti iscritti a un registro
   pubblico), letti il giorno scritto in indice.json.

Nessun dato di persone: solo denominazione, numero di registro, sito, indirizzo, telefono,
email e PEC delle sedi degli organismi.
"""
import html
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
from datetime import date

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/vicini/albo')
URL = 'https://mediazione.giustizia.it/ROM/ALBOORGANISMIMEDIAZIONE.ASPX'
URL_SEDI = 'https://mediazione.giustizia.it/ROM/AlboOdMDettaglioSedi.aspx?ROM={num}'
UA = 'PolpoCivico/1.0 (strumenti civici)'
PAUSA = 1.2


# ---------- lettura del registro ----------

def _curl(dati=None, url=URL):
    cj = os.path.join(GREZZI, 'cookie.txt')
    a = ['curl', '-s', '-L', '-m', '120', '-A', UA, '-c', cj, '-b', cj]
    if dati:
        post = os.path.join(GREZZI, 'post.txt')
        open(post, 'w', encoding='utf-8').write(urllib.parse.urlencode(dati))
        a += ['-H', 'Content-Type: application/x-www-form-urlencoded', '--data-binary', '@' + post]
    for prova in range(3):
        t = subprocess.run(a + [url], capture_output=True).stdout.decode('utf-8', 'ignore')
        time.sleep(PAUSA)
        if '__VIEWSTATE' in t:
            return t
        time.sleep(5 * (prova + 1))
    raise SystemExit('Il registro non risponde: riprova più tardi (le pagine già lette restano).')


def _nascosti(t):
    return {m.group(1): html.unescape(m.group(2)) for m in re.finditer(r'<input type="hidden" name="([^"]+)" id="[^"]*" value="([^"]*)"', t)}


def _celle(r):
    return [re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', c))).strip() for c in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)]


def righe_elenco(t):
    i = t.find('id="acp_content_gvAlbo"')
    j = t.find('ddlPages', i)
    out = []
    for r in re.findall(r'<tr[^>]*>(.*?)</tr>', t[i:j], re.S):
        b = re.findall(r'name="([^"]*btnSedi)"', r)
        c = _celle(r)
        if b and len(c) >= 9 and c[1].isdigit():
            out.append({'bottone': b[0], 'num': int(c[1]), 'nome': c[2], 'sito': c[3], 'email': c[4], 'natura': c[5], 'cancellato': c[8]})
    return out


def righe_sedi(t):
    i = t.find('id="gvAlboODM_Sedi"')
    j = t.find('ddlPages2', i)
    out = []
    for r in re.findall(r'<tr[^>]*>(.*?)</tr>', t[i:j if j > 0 else None], re.S):
        c = _celle(r)
        if len(c) >= 10 and c[0] in ('Si', 'No'):
            out.append({'legale': c[0] == 'Si', 'indirizzo': c[1], 'comune': c[2], 'cap': c[3], 'sigla': c[4].upper(), 'regione': c[5], 'telefono': c[6], 'email': c[8], 'pec': c[9]})
    return out


def pagine(t, nome):
    m = re.search(r'<select name="[^"]*\$' + nome + r'"[^>]*>(.*?)</select>', t, re.S)
    return len(re.findall(r'<option', m.group(1))) if m else 1


def scarica_albo():
    os.makedirs(GREZZI, exist_ok=True)
    t = _curl()
    n_pag = pagine(t, 'ddlPages')
    print('pagine dell\'elenco:', n_pag)
    for p in range(1, n_pag + 1):
        f_el = os.path.join(GREZZI, f'elenco-{p:03d}.html')
        if os.path.exists(f_el):
            el = open(f_el, encoding='utf-8').read()
        else:
            if p > 1:
                d = _nascosti(t)
                d.update({'__EVENTTARGET': 'acp_content$gvAlbo$ctl13$ddlPages', '__EVENTARGUMENT': '', 'Filtro': '1', 'txtDenomOrg': '', 'acp_content$gvAlbo$ctl13$ddlPages': str(p)})
                el = _curl(d)
            else:
                el = t
            if not righe_elenco(el):
                raise SystemExit(f'pagina {p} vuota: il registro è cambiato?')
            open(f_el, 'w', encoding='utf-8').write(el)
        t = el
        for r in righe_elenco(el):
            if r['cancellato'].lower() != 'no':
                continue
            f_s = os.path.join(GREZZI, f'sedi-{r["num"]:05d}-1.html')
            u = URL_SEDI.format(num=r['num'])
            s = open(f_s, encoding='utf-8').read() if os.path.exists(f_s) else _curl(url=u)
            if not os.path.exists(f_s):
                open(f_s, 'w', encoding='utf-8').write(s)
            # le sedi sono a pagine di 10: si sfogliano sulla stessa pagina di dettaglio
            for q in range(2, pagine(s, 'ddlPages2') + 1):
                f_q = os.path.join(GREZZI, f'sedi-{r["num"]:05d}-{q}.html')
                if os.path.exists(f_q):
                    s = open(f_q, encoding='utf-8').read()
                    continue
                d2 = _nascosti(s)
                d2.update({'__EVENTTARGET': 'gvAlboODM_Sedi$ctl13$ddlPages2', '__EVENTARGUMENT': '', 'gvAlboODM_Sedi$ctl13$ddlPages2': str(q)})
                s = _curl(d2, url=u)
                if not re.search(rf'num\. reg\. {r["num"]}\b', s):
                    raise SystemExit(f'sedi di {r["num"]}, pagina {q}: risposta inattesa')
                open(f_q, 'w', encoding='utf-8').write(s)
        print('pagina', p, 'di', n_pag, flush=True)
    open(os.path.join(GREZZI, 'letto_il.txt'), 'w').write(date.today().isoformat())


# ---------- dai file grezzi allo strumento ----------

def organismi():
    letto = open(os.path.join(GREZZI, 'letto_il.txt')).read().strip() if os.path.exists(os.path.join(GREZZI, 'letto_il.txt')) else None
    elenco = {}
    for f in sorted(os.listdir(GREZZI)):
        if f.startswith('elenco-'):
            for r in righe_elenco(open(os.path.join(GREZZI, f), encoding='utf-8').read()):
                elenco[r['num']] = r
    # sigle valide: quelle della domanda «provincia»; le sigle soppresse (per esempio CI,
    # Carbonia-Iglesias) si riportano alla provincia di oggi con l'elenco dei Comuni del sito
    valide = set(re.findall(r"\['([A-Z]{2})'", open(os.path.join(REPO, 'vicini', 'src', 'dati', 'province.js'), encoding='utf-8').read()))
    norm = lambda t: re.sub(r'[^a-z]', '', t.lower().replace('à', 'a').replace('è', 'e').replace('é', 'e').replace('ì', 'i').replace('ò', 'o').replace('ù', 'u'))
    sigla_di = {norm(c[1]): c[2] for c in json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))['comuni']}
    per_prov = {}
    for f in sorted(os.listdir(GREZZI)):
        m = re.match(r'sedi-(\d+)-(\d+)\.html', f)
        if not m:
            continue
        num = int(m.group(1))
        o = elenco.get(num)
        if not o or o['cancellato'].lower() != 'no':
            continue
        t = open(os.path.join(GREZZI, f), encoding='utf-8').read()
        if not re.search(rf'num\. reg\. {num}\b', t):
            print('attenzione: pagina sedi non coerente', f)
            continue
        for s in righe_sedi(t):
            if s['sigla'] not in valide:
                s['sigla'] = sigla_di.get(norm(s['comune']), '')
            if s['sigla'] not in valide:
                print('sede senza provincia valida:', num, s['comune'])
                continue
            per_prov.setdefault(s['sigla'], []).append({
                'num': num, 'nome': o['nome'], 'sito': o['sito'].lower(), 'natura': o['natura'],
                # nel registro il numero civico è spesso attaccato alla via («Selice49»)
                'indirizzo': re.sub(r'(?<=[A-Za-zÀ-ÿ.])(?=\d)', ' ', s['indirizzo']).strip(), 'comune': s['comune'], 'cap': s['cap'],
                'telefono': s['telefono'], 'email': s['email'].lower(), 'pec': s['pec'].lower(), 'legale': s['legale'],
            })
    cartella = os.path.join(REPO, 'vicini', 'dati', 'organismi')
    os.makedirs(cartella, exist_ok=True)
    indice = {'letto_il': letto, 'fonte': URL, 'licenza': 'Dati pubblici del Registro degli organismi di mediazione (Ministero della Giustizia, d.m. 150/2023)', 'province': {}}
    for sigla, sedi in sorted(per_prov.items()):
        # una riga per sede, senza doppioni; in testa gli enti pubblici (camere di commercio, ordini)
        visti, righe = set(), []
        for s in sorted(sedi, key=lambda x: (x['comune'], x['nome'].lower(), x['indirizzo'])):
            k = (s['num'], s['indirizzo'].lower(), s['comune'].lower())
            if k not in visti:
                visti.add(k)
                righe.append(s)
        json.dump({'sigla': sigla, 'letto_il': letto, 'sedi': righe}, open(os.path.join(cartella, f'{sigla}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        indice['province'][sigla] = {'sedi': len(righe), 'organismi': len({r['num'] for r in righe})}
    indice['organismi_attivi'] = len({s['num'] for v in per_prov.values() for s in v})
    json.dump(indice, open(os.path.join(cartella, 'indice.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(per_prov), 'province,', indice['organismi_attivi'], 'organismi attivi con sedi')


def fonti():
    d = json.load(open(os.path.join(REPO, 'vicini', 'dati', 'fonti.json'), encoding='utf-8'))
    CAMPI = ('testo', 'metri', 'giorni', 'mesi', 'anni', 'euro', 'norma')
    regole = {r['id']: {k: r[k] for k in CAMPI if k in r} for r in d['regole']}
    errori = [f'{i}: norma senza url' for i, r in regole.items() if not (r.get('norma') or {}).get('url')]
    if errori:
        sys.exit('\n'.join(errori))
    dati = {'verificato': d['verificato_il'], 'regole': regole}
    out = ('// Fonti verificate per «Liti con i vicini». File generato da scripts/vicini-dati.py\n'
           '// da vicini/dati/fonti.json: non modificarlo a mano.\n\n'
           f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
    os.makedirs(os.path.join(REPO, 'vicini', 'src', 'dati'), exist_ok=True)
    open(os.path.join(REPO, 'vicini', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
    print(len(regole), 'regole')


if __name__ == '__main__':
    if '--scarica-albo' in sys.argv:
        scarica_albo()
    else:
        fonti()
        if os.path.isdir(GREZZI):
            organismi()
