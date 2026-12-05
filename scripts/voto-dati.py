#!/usr/bin/env python3
"""Come si vota: prepara i dati dello strumento voto/.

1. Dalle fonti verificate a mano (voto/dati/fonti.json) al modulo voto/src/dati/fonti.js
   che usano le regole nel browser, nei test e nel server MCP.
2. Con --comuni: l'elenco dei Comuni con la PEC del Comune e, dove registrata, la PEC
   dell'ufficio elettorale (o dei servizi demografici) da IndicePA (CC BY 4.0), in
   voto/dati/comuni.json (circa 1 MB, caricato solo quando cerchi il Comune).
3. Con --scarica: prima scarica da IndicePA i due file grezzi in ~/dati-civici/voto/grezzi/
   (robots.txt di indicepa.gov.it: nessun divieto; una richiesta per volta, pausa di 1 s).

Uso:
  python3 -I -B scripts/voto-dati.py                      # solo le fonti
  python3 -I -B scripts/voto-dati.py --comuni             # fonti + Comuni dai file già scaricati
  python3 -I -B scripts/voto-dati.py --comuni --scarica   # riscarica IndicePA e rifà tutto

Elenco dei Comuni (codice ISTAT, codice catastale, sigla, Regione): ~/dati-civici/raccolta/arera-comuni.json
(preparato da scripts/raccolta-arera.py); nomi delle Regioni da eletti/dati/comuni.json.
Nessun dato personale: dei file IndicePA si usano solo PEC e nomi degli uffici, mai i nomi
dei responsabili.
"""
import csv, json, os, re, sys, time, urllib.request, datetime

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/voto/grezzi')
UA = {'User-Agent': 'PolpoCivico/1.0 (strumenti civici)'}
API = 'https://indicepa.gov.it/ipa-dati/api/3/action/package_show?id='


def fonti():
    d = json.load(open(os.path.join(REPO, 'voto', 'dati', 'fonti.json'), encoding='utf-8'))
    regole = {}
    errori = []
    for r in d['regole']:
        if r['id'] in regole:
            errori.append(f"{r['id']}: doppione")
        if not (r.get('norma') or {}).get('url', '').startswith('https://'):
            errori.append(f"{r['id']}: norma senza url")
        regole[r['id']] = {k: v for k, v in r.items() if k != 'id'}
    if errori:
        sys.exit('\n'.join(errori))
    dati = {'verificato': d['verificato_il'], 'avvertenze': d['avvertenze'], 'voti_fissati': d['voti_fissati'], 'regole': regole}
    os.makedirs(os.path.join(REPO, 'voto', 'src', 'dati'), exist_ok=True)
    with open(os.path.join(REPO, 'voto', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8') as f:
        f.write('// Fonti di «Come si vota», generate da scripts/voto-dati.py a partire da voto/dati/fonti.json.\n')
        f.write(f"// Verificate il {d['verificato_il']}. Non modificare a mano.\n")
        f.write('export default ' + json.dumps(dati, ensure_ascii=False, indent=1) + ';\n')
    print(f'fonti.js: {len(regole)} regole, verificate il {d["verificato_il"]}')


def scarica():
    os.makedirs(GREZZI, exist_ok=True)
    for pacchetto, nome in (('amministrazioni', 'amministrazioni.txt'), ('dom-dig-ou', 'dom-dig-ou.txt')):
        with urllib.request.urlopen(urllib.request.Request(API + pacchetto, headers=UA), timeout=60) as r:
            res = json.load(r)['result']['resources']
        url = next(x['url'] for x in res if x['format'].upper() == 'TXT')
        time.sleep(1)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r, open(os.path.join(GREZZI, nome), 'wb') as f:
            f.write(r.read())
        print('scaricato', nome)
        time.sleep(1)
    open(os.path.join(GREZZI, 'letto.txt'), 'w').write(datetime.date.today().isoformat())


ELETTORALE = re.compile(r'elettoral', re.I)
DEMOGRAFICI = re.compile(r'demografic', re.I)


def comuni():
    elenco = json.load(open(os.path.expanduser('~/dati-civici/raccolta/arera-comuni.json'), encoding='utf-8'))['elenco']
    regioni = json.load(open(os.path.join(REPO, 'eletti', 'dati', 'comuni.json'), encoding='utf-8'))['regioni']
    leggi = lambda nome: csv.DictReader(open(os.path.join(GREZZI, nome), encoding='utf-8-sig'), delimiter='\t')

    # PEC del Comune e sito (dataset Amministrazioni). Il codice IPA dei Comuni è di solito
    # 'c_' + codice catastale, ma non sempre (maiuscole, codici diversi): in quel caso si
    # abbina per nome e sigla della provincia.
    norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', (s or '').lower().replace("'", ' ')).strip()
    amm, per_codice, per_nome = {}, {}, {}
    for r in leggi('amministrazioni.txt'):
        cod = r['cod_amm'].strip()
        des = r['des_amm'] or ''
        if not (cod.lower().startswith('c_') or des.lower().startswith('comune d')):
            continue
        pec = next((r[f'mail{i}'] for i in range(1, 6) if (r.get(f'tipo_mail{i}') or '').lower() == 'pec' and r.get(f'mail{i}') not in (None, '', 'null')), '')
        sito = (r.get('sito_istituzionale') or '').strip()
        if sito and sito != 'null' and not sito.startswith('http'):
            sito = 'https://' + sito
        amm[cod.lower()] = (pec.strip().lower(), '' if sito == 'null' else sito)
        if cod.lower().startswith('c_') and len(cod) == 6:
            per_codice[cod[2:].upper()] = cod.lower()
        nome = re.sub(r'^comune di\s+', '', des, flags=re.I)
        per_nome.setdefault((norm(nome), (r.get('Provincia') or '').upper()), cod.lower())

    # PEC degli uffici (dataset Domicili digitali delle unità organizzative): prima l'ufficio
    # elettorale, poi i servizi demografici (di cui di solito l'elettorale fa parte).
    candidati = {}
    for r in leggi('dom-dig-ou.txt'):
        cod = r['Cod_amm'].strip().lower()
        if cod not in amm or r['Tipo'].upper() != 'PEC':
            continue
        nome = ' '.join(r['Des_ou'].split())
        peso = 2 if ELETTORALE.search(nome) else 1 if DEMOGRAFICI.search(nome) else 0
        if peso:
            candidati.setdefault(cod, []).append((peso, r['Domicilio_digitale'].strip().lower(), nome[:120]))
    uffici = {}
    for cod, lista in candidati.items():
        # A parità di tipo: prima una PEC che nomina l'elettorale, poi la PEC generale del Comune.
        lista.sort(key=lambda x: (-x[0], 'elettoral' not in x[1], x[1] != amm[cod][0]))
        uffici[cod] = lista[0]

    righe, senza_pec = [], 0
    conta = {'elettorale': 0, 'demografici': 0}
    for c in sorted(elenco, key=lambda c: c['istat']):
        cod = per_codice.get(c['catastale'].upper()) or per_nome.get((norm(c['comune']), c['sigla']))
        pec, sito = amm.get(cod, ('', ''))
        peso, pec_u, ufficio = uffici.get(cod, (0, '', ''))
        if peso == 2:
            conta['elettorale'] += 1
        elif peso == 1:
            conta['demografici'] += 1
        if not pec:
            senza_pec += 1
        riga = [c['istat'], c['comune'], c['sigla'], c['regione'], pec, sito]
        if pec_u:
            riga += [pec_u, ufficio, 'e' if peso == 2 else 'd']
        righe.append(riga)

    dati = {
        'aggiornato': open(os.path.join(GREZZI, 'letto.txt')).read().strip() if os.path.exists(os.path.join(GREZZI, 'letto.txt')) else datetime.date.today().isoformat(),
        'fonte': "IndicePA, dataset Amministrazioni e Domicili digitali delle unità organizzative (CC BY 4.0); elenco dei Comuni da ARERA e ISTAT",
        'campi': ['istat', 'nome', 'sigla', 'regione', 'pec', 'sito', 'pec_ufficio', 'ufficio', 'tipo_ufficio (e = elettorale, d = servizi demografici)'],
        'regioni': regioni,
        'comuni': righe,
    }
    with open(os.path.join(REPO, 'voto', 'dati', 'comuni.json'), 'w', encoding='utf-8') as f:
        json.dump(dati, f, ensure_ascii=False, separators=(',', ':'))
    print(f"comuni.json: {len(righe)} Comuni, {len(righe) - senza_pec} con PEC, {conta['elettorale']} con PEC dell'ufficio elettorale, {conta['demografici']} con PEC dei servizi demografici")


if __name__ == '__main__':
    fonti()
    if '--scarica' in sys.argv:
        scarica()
    if '--comuni' in sys.argv:
        comuni()
