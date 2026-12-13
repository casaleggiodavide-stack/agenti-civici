#!/usr/bin/env python3
"""Amministratore di sostegno: i dati dello strumento.

1. Il tribunale competente per ogni Comune (il giudice tutelare è presso il tribunale
   ordinario del circondario dove la persona ha la residenza o il domicilio, art. 404 c.c.).
   Fonte: «Giustizia Map» del Ministero della Giustizia
   (https://www.giustizia.it/giustizia/page/it/giustizia_map), la ricerca per Comune
   «uffici giudiziari competenti». Il Ministero non pubblica un elenco scaricabile dei
   circondari: si legge un Comune per volta, con il codice del Comune usato dal sito
   (codice della Regione + codice ISTAT). robots.txt di www.giustizia.it (letto il
   13/12/2026): «User-agent: * / Disallow:» (consentito tutto). Una richiesta per volta,
   pausa di 1,2 secondi, User-Agent PolpoCivico/1.0. Le risposte lette (solo il nome dei
   tribunali, non le pagine) restano in ~/dati-civici/amministratore-sostegno/competenze.jsonl,
   fuori dal repository: la lettura riparte da dove si era fermata. I Comuni che il sito non trova
   con il codice di oggi si cercano per nome e poi, se nati da una fusione, dai Comuni soppressi
   che li hanno formati (ISTAT, Elenco dei comuni soppressi, CC BY 4.0).
   Gli indirizzi e le PEC dei 140 tribunali vengono dalla stessa fonte (ricerca per tipo
   di ufficio «Tribunale»), salvati in ~/dati-civici/amministratore-sostegno/tribunali.html.

2. Le norme verificate (amministratore-sostegno/dati/fonti.json) diventano il modulo
   amministratore-sostegno/src/dati/fonti.js.

Uso:
  python3 -I -B scripts/amministratore-sostegno-dati.py --scarica   # legge i Comuni mancanti (circa 3 ore la prima volta)
  python3 -I -B scripts/amministratore-sostegno-dati.py --ripassa   # rilegge solo i Comuni rimasti senza tribunale
  python3 -I -B scripts/amministratore-sostegno-dati.py             # prepara solo i moduli dai dati già letti

Uscita: amministratore-sostegno/src/dati/tribunali.js (tribunali con indirizzo e PEC, e per ogni
codice ISTAT l'indice del tribunale) e amministratore-sostegno/src/dati/fonti.js.
Elenco dei Comuni: per-te/dati/comuni.json (ISTAT). Da rilanciare quando cambiano i Comuni
(fusioni) o la geografia giudiziaria (l'ultima per legge: d.lgs. 14/2014).
"""
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/amministratore-sostegno')
CACHE = os.path.join(GREZZI, 'competenze.jsonl')
TRIB_HTML = os.path.join(GREZZI, 'tribunali.html')
UA = 'PolpoCivico/1.0 (strumenti civici)'
URL = 'https://www.giustizia.it/giustizia/it/mg_form_submit.page'
PAUSA = 1.2

# codici ISTAT delle Regioni (il sito li mette davanti al codice del Comune)
REGIONI = {'Piemonte': '01', "Valle d'Aosta": '02', 'Lombardia': '03', 'Trentino-Alto Adige': '04', 'Veneto': '05',
           'Friuli Venezia Giulia': '06', 'Liguria': '07', 'Emilia-Romagna': '08', 'Toscana': '09', 'Umbria': '10',
           'Marche': '11', 'Lazio': '12', 'Abruzzo': '13', 'Molise': '14', 'Campania': '15', 'Puglia': '16',
           'Basilicata': '17', 'Calabria': '18', 'Sicilia': '19', 'Sardegna': '20'}


def posta(campi):
    """POST multipart come il modulo del sito."""
    confine = '----PolpoCivico' + str(int(time.time() * 1000))
    corpo = ''.join(f'--{confine}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n' for k, v in campi.items()) + f'--{confine}--\r\n'
    req = urllib.request.Request(URL, data=corpo.encode('utf-8'), headers={'User-Agent': UA, 'Content-Type': f'multipart/form-data; boundary={confine}'})
    time.sleep(PAUSA)
    with urllib.request.urlopen(req, timeout=90) as r:
        return html.unescape(r.read().decode('utf-8', 'replace'))


ORDINARIO = re.compile(r"^Tribunale (?:di |dell'|della |del )(?!Sorveglianza)", re.I)


def tribunale_ordinario(nomi):
    return [n for n in nomi if ORDINARIO.match(n) and 'Minorenni' not in n and 'Acque' not in n]


def leggi_comune(codice, nome):
    t = posta({'uid': 'G_MAP', 'pageCode': 'mg_form_submit', '_pagina_': '3', 'comune': f'{codice}#{nome}', '_xml_': 'xml'})
    if 'competenti per il comune' not in t:
        return None
    nomi = re.findall(r'nomeufficio="([^"]+)"', t)
    gdp = [n for n in nomi if n.startswith('Giudice di Pace')]
    return {'tribunale': tribunale_ordinario(nomi), 'giudice_pace': gdp, 'minorenni': [n for n in nomi if 'Minorenni' in n and n.startswith('Tribunale')]}


def scarica():
    os.makedirs(GREZZI, exist_ok=True)
    pt = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))
    fatti = set()
    if os.path.exists(CACHE):
        for riga in open(CACHE, encoding='utf-8'):
            fatti.add(json.loads(riga)['istat'])
    if not os.path.exists(TRIB_HTML):
        t = posta({'uid': 'G_MAP', '_pagina_': '2', 'cerca_comune': '', 'tipo_ufficio': 'Tribunale', 'ricerca_libera': '', 'lista_regioni': '', 'lista_prov': '', '_xml_': 'xml', 'Submit': 'cerca'})
        open(TRIB_HTML, 'w', encoding='utf-8').write(t)
    out = open(CACHE, 'a', encoding='utf-8')
    da_fare = [c for c in pt['comuni'] if c[0] not in fatti]
    print(len(da_fare), 'Comuni da leggere', flush=True)
    for i, (istat, nome, sigla) in enumerate(da_fare):
        codice = REGIONI[pt['regioni'][sigla]] + istat
        try:
            r = leggi_comune(codice, nome)
        except Exception as e:  # rete: si riprova al prossimo giro
            print('errore', istat, nome, e, flush=True)
            time.sleep(10)
            continue
        out.write(json.dumps({'istat': istat, 'nome': nome, 'sigla': sigla, 'letto': time.strftime('%Y-%m-%d'), **(r or {'trovato': False})}, ensure_ascii=False) + '\n')
        out.flush()
        if i % 200 == 0:
            print(i, istat, nome, (r or {}).get('tribunale'), flush=True)


def norm(s):
    import unicodedata
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()


def ripassa():
    """Seconda lettura per i Comuni senza risposta con il codice ISTAT di oggi (Comuni nati da
    fusioni recenti, nuove province della Sardegna): si cerca il nome come farebbe una persona
    e si sceglie la voce con lo stesso nome (e la stessa sigla, se ce ne sono più d'una)."""
    ultimi = {}
    for riga in open(CACHE, encoding='utf-8'):
        r = json.loads(riga)
        ultimi[r['istat']] = r
    vuoti = [r for r in ultimi.values() if not r.get('tribunale') and not r.get('ripassato')]
    if '--ancora' in sys.argv:  # rilegge anche quelli già ripassati senza esito
        vuoti = [r for r in ultimi.values() if not r.get('tribunale') and not r.get('piu_tribunali')]
    print(len(vuoti), 'Comuni da cercare per nome', flush=True)
    out = open(CACHE, 'a', encoding='utf-8')
    for r in vuoti:
        try:
            t = posta({'uid': 'G_MAP', '_pagina_': '2', 'cerca_comune': r['nome'], 'tipo_ufficio': '', 'ricerca_libera': '', 'lista_regioni': '', 'lista_prov': '', '_xml_': 'xml', 'Submit': 'cerca'})
        except Exception as e:
            print('errore', r['istat'], e, flush=True)
            continue
        esito = None
        if 'competenti per il comune' not in t and not re.search(r'<option value="\d{8}#', t):
            # nomi con l'accento sull'ultima lettera («Onanì», «Alà dei Sardi»): si cercano le prime lettere
            try:
                t = posta({'uid': 'G_MAP', '_pagina_': '2', 'cerca_comune': r['nome'][:4], 'tipo_ufficio': '', 'ricerca_libera': '', 'lista_regioni': '', 'lista_prov': '', '_xml_': 'xml', 'Submit': 'cerca'})
            except Exception as e:
                print('errore', r['istat'], e, flush=True)
                continue
        if 'competenti per il comune' in t and norm(re.search(r'competenti per il comune di ([^-]*)-', t).group(1) if re.search(r'competenti per il comune di ([^-]*)-', t) else '') == norm(r['nome']):
            nomi = re.findall(r'nomeufficio="([^"]+)"', t)
            esito = {'tribunale': tribunale_ordinario(nomi), 'giudice_pace': [n for n in nomi if n.startswith('Giudice di Pace')], 'via': 'nome'}
        else:
            opz = re.findall(r'<option value="(\d{8})#([^"]+)"\s*>\s*([^<]*)', t)
            uguali = [o for o in opz if norm(o[1]) == norm(r['nome'])]
            stessa = [o for o in uguali if f"({r['sigla']})" in o[2]]
            scelti = stessa or uguali
            if scelti:
                try:
                    x = leggi_comune(scelti[0][0], scelti[0][1])
                except Exception as e:
                    print('errore', r['istat'], e, flush=True)
                    continue
                if x:
                    esito = {**x, 'via': f'nome {scelti[0][0]} {scelti[0][2].strip()}'}
        rec = {'istat': r['istat'], 'nome': r['nome'], 'sigla': r['sigla'], 'letto': time.strftime('%Y-%m-%d'), 'ripassato': True, **(esito or {'tribunale': [], 'trovato': False})}
        out.write(json.dumps(rec, ensure_ascii=False) + '\n')
        out.flush()
        print(r['istat'], r['nome'], rec.get('tribunale'), rec.get('via', ''), flush=True)


def da_soppressi():
    """Terza lettura, per i Comuni nati da fusioni che la Giustizia Map non conosce ancora: la
    competenza non cambia con la fusione (d.lgs. 14/2014), quindi si leggono i Comuni soppressi
    che li hanno formati (ISTAT, «Elenco dei comuni soppressi», CC BY 4.0, scaricato in
    ~/dati-civici/amministratore-sostegno/grezzi/istat) e si assegna il tribunale solo se è lo
    stesso per tutti."""
    import csv
    f = os.path.join(GREZZI, 'grezzi', 'istat', 'Elenco comuni soppressi', 'Elenco comuni soppressi.csv')
    if not os.path.exists(f):
        print('manca', f)
        return
    pt = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))
    reg = {istat: REGIONI[pt['regioni'][sigla]] for istat, _, sigla in pt['comuni']}
    prima = {}
    for r in csv.reader(open(f, encoding='latin-1'), delimiter=';'):
        if len(r) > 8 and r[0].isdigit() and int(r[0]) >= 1995:
            prima.setdefault(r[7], []).append((r[3], r[4]))
    ultimi = {}
    for riga in open(CACHE, encoding='utf-8'):
        r = json.loads(riga)
        ultimi[r['istat']] = r
    vuoti = [r for r in ultimi.values() if not r.get('tribunale') and 'da_soppressi' not in r]
    print(len(vuoti), 'Comuni da ricostruire dai Comuni soppressi', flush=True)
    out = open(CACHE, 'a', encoding='utf-8')
    for r in vuoti:
        vecchi = prima.get(r['istat'], [])
        trib = set()
        for codice, nome in vecchi:
            try:
                x = leggi_comune(reg.get(r['istat'], '00') + codice, nome)
            except Exception as e:
                print('errore', codice, e, flush=True)
                continue
            for t in (x or {}).get('tribunale') or []:
                if ' - Sezione distaccata' not in t:
                    trib.add(t)
        rec = {'istat': r['istat'], 'nome': r['nome'], 'sigla': r['sigla'], 'letto': time.strftime('%Y-%m-%d'), 'ripassato': True, 'da_soppressi': [c for c, _ in vecchi],
               'tribunale': sorted(trib) if len(trib) == 1 else [], **({'piu_tribunali': sorted(trib)} if len(trib) > 1 else {})}
        out.write(json.dumps(rec, ensure_ascii=False) + '\n')
        out.flush()
        print(r['istat'], r['nome'], [n for _, n in vecchi], sorted(trib), flush=True)


def campo(blocco, nome):
    m = re.search(rf'<{nome}>(.*?)</{nome}>', blocco, re.S)
    return re.sub(r'([)a-z0-9])(?=[A-Z][a-z])', r'\1 ', re.sub(r'\s+', ' ', m.group(1))).strip() if m else ''


def tribunali_dettaglio():
    t = open(TRIB_HTML, encoding='utf-8').read()
    t = re.sub(r'<br/>', '', t)
    det = {}
    for m in re.finditer(r'<ufficio nomeufficio="([^"]+)">(.*?)</ufficio>', t, re.S):
        nome, b = m.group(1), m.group(2)
        if not tribunale_ordinario([nome]):
            continue
        pct = re.search(r'<assistenza_pct>(.*?)</assistenza_pct>', b, re.S)
        tel_pct = campo(pct.group(1), 'telefono') if pct else ''
        vg = re.search(r'[Vv]olontaria [Gg]iurisdizione[^0-9]{0,40}([0-9][0-9 /.\-]{5,30})', tel_pct + ' ' + campo(b, 'telefono'))
        b0 = re.sub(r'<assistenza_pct>.*?</assistenza_pct>', '', b, flags=re.S)
        det[nome] = {
            'nome': nome,
            'citta': campo(b0, 'comune').title().replace("L'a", "L'A"),
            'indirizzo': campo(b0, 'indirizzo'),
            'cap': campo(b0, 'cap'),
            'pec': campo(b0, 'pec'),
            'email': campo(b0, 'email'),
            'telefono': campo(b0, 'telefono')[:160],
            'tel_volontaria': vg.group(1).strip(' -/') if vg else '',
            'sito': campo(b0, 'sitoweb'),
        }
    return det


def bello(nome):
    """«Tribunale di BUSTO ARSIZIO» → «Tribunale di Busto Arsizio»."""
    def t(m):
        s = m.group(0).title()
        return re.sub(r"(?<=')([a-z])", lambda x: x.group(1).upper(), s)
    nome = re.sub(r"[A-ZÀ-Ü'][A-ZÀ-Ü' ]+[A-ZÀ-Ü]", t, nome)
    return re.sub(r"(?<=\w )(Di|Della|Del|Dei|Delle|De|In|Sul|Sulla)(?= )", lambda m: m.group(1).lower(), nome)


def prepara():
    pt = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))
    letti = {}
    if os.path.exists(CACHE):
        for riga in open(CACHE, encoding='utf-8'):
            r = json.loads(riga)
            letti[r['istat']] = r
    det = tribunali_dettaglio() if os.path.exists(TRIB_HTML) else {}
    nomi = sorted(det)
    indice = {n: i for i, n in enumerate(nomi)}
    comuni, mancanti, doppi = {}, [], []
    for istat, nome, sigla in pt['comuni']:
        r = letti.get(istat)
        tr = (r or {}).get('tribunale') or []
        # «Tribunale di Napoli» e «Tribunale di Napoli - Sezione distaccata di Ischia»: tribunale e sede
        sez = [x for x in tr if ' - Sezione distaccata' in x]
        princ = [x for x in tr if x not in sez]
        if len(princ) == 1 and len(sez) == 1 and princ[0] in indice and sez[0] in indice:
            comuni[istat] = [indice[princ[0]], indice[sez[0]]]
            continue
        if len(tr) != 1 or tr[0] not in indice:
            (doppi if len(tr) > 1 else mancanti).append(f'{istat} {nome} ({sigla}) {tr}')
            continue
        comuni[istat] = indice[tr[0]]
    elenco = [{**{k: v for k, v in det[n].items()}, 'nome': bello(n), 'citta': bello(det[n]['citta'].upper()) if det[n]['citta'] else ''} for n in nomi]
    dati = {
        'fonte': 'Ministero della Giustizia, Giustizia Map: uffici giudiziari competenti per Comune',
        'url': 'https://www.giustizia.it/giustizia/page/it/giustizia_map',
        'letto': max((r.get('letto', '') for r in letti.values()), default=''),
        'tribunali': elenco,
        'comuni': comuni,
    }
    js = ('// Il tribunale ordinario competente per ogni Comune (codice ISTAT → indice in «tribunali»).\n'
          '// File generato da scripts/amministratore-sostegno-dati.py dalla Giustizia Map del\n'
          '// Ministero della Giustizia: non modificarlo a mano.\n\n'
          f'export default {json.dumps(dati, ensure_ascii=False, separators=(",", ":"))};\n')
    cartella = os.path.join(REPO, 'amministratore-sostegno', 'src', 'dati')
    os.makedirs(cartella, exist_ok=True)
    if elenco:
        open(os.path.join(cartella, 'tribunali.js'), 'w', encoding='utf-8').write(js)
    print(len(elenco), 'tribunali,', len(comuni), 'Comuni con il tribunale,', len(mancanti), 'senza,', len(doppi), 'con più tribunali')
    for x in (mancanti + doppi)[:40]:
        print('  da controllare:', x)

    # i Comuni per la ricerca nella pagina, con la PEC del Comune (per la lettera ai servizi sociali)
    # dall'elenco già preparato da «Come si vota» (IndicePA, CC BY 4.0)
    pec = {}
    vp = os.path.join(REPO, 'voto', 'dati', 'comuni.json')
    if os.path.exists(vp):
        v = json.load(open(vp, encoding='utf-8'))
        pec = {c[0]: (c[4] if len(c) > 4 else '') for c in v['comuni']}
    righe = [[istat, nome, sigla, pec.get(istat, '')] for istat, nome, sigla in pt['comuni']]
    out_c = {'aggiornato': time.strftime('%Y-%m-%d'), 'fonte': 'Elenco dei Comuni ISTAT; PEC del Comune da IndicePA (CC BY 4.0), come preparata da voto/dati/comuni.json',
             'campi': ['istat', 'nome', 'sigla', 'pec del Comune'], 'regioni': pt['regioni'], 'comuni': righe}
    json.dump(out_c, open(os.path.join(REPO, 'amministratore-sostegno', 'dati', 'comuni.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(righe), 'Comuni nell\'elenco della pagina,', sum(1 for r in righe if r[3]), 'con la PEC')

    # fonti verificate
    f = json.load(open(os.path.join(REPO, 'amministratore-sostegno', 'dati', 'fonti.json'), encoding='utf-8'))
    regole = {}
    for r in f['regole']:
        assert r['id'] not in regole, r['id']
        assert r['norma']['url'].startswith('https://'), r['id']
        regole[r['id']] = {k: v for k, v in r.items() if k not in ('id', 'note')}
    out = {'verificato': f['verificato_il'], 'regole': regole, 'importi': f.get('importi', {})}
    open(os.path.join(cartella, 'fonti.js'), 'w', encoding='utf-8').write(
        '// Fonti verificate per «Amministratore di sostegno». File generato da\n'
        '// scripts/amministratore-sostegno-dati.py da amministratore-sostegno/dati/fonti.json: non modificarlo a mano.\n\n'
        f'export default {json.dumps(out, ensure_ascii=False, indent=1)};\n')
    print(len(regole), 'regole, verificate il', f['verificato_il'])


if __name__ == '__main__':
    if '--scarica' in sys.argv:
        scarica()
        ripassa()
        da_soppressi()
    elif '--ripassa' in sys.argv:
        ripassa()
        da_soppressi()
    if '--solo-scarica' not in sys.argv:
        if os.path.exists(os.path.join(REPO, 'amministratore-sostegno', 'dati', 'fonti.json')):
            prepara()
        else:
            print('manca amministratore-sostegno/dati/fonti.json')
