#!/usr/bin/env python3
"""Carta d'identità, passaporto e patente: prepara i dati dello strumento documenti/.

1. Dalle fonti verificate a mano (documenti/dati/fonti.json) al modulo documenti/src/dati/fonti.js
   che usano le regole nel browser, nei test e nel server MCP. Controlla che ogni regola abbia
   un URL https e che non ci siano doppioni.
2. Con --comuni: l'elenco dei Comuni con il sito, la PEC del Comune e, dove registrata, la PEC
   dei servizi demografici o dell'anagrafe (l'ufficio della carta d'identità) da IndicePA
   (CC BY 4.0), in documenti/dati/comuni.json (circa 1 MB, caricato solo quando cerchi il Comune).
3. Con --scarica: prima riscarica da IndicePA i file grezzi in ~/dati-civici/documenti/grezzi/ipa/
   (robots.txt di indicepa.gov.it: nessun divieto; una richiesta per volta, pausa di 1 s).
   Senza --scarica usa i file già scaricati il 5/12/2026 per voto/ (~/dati-civici/voto/grezzi/),
   se ci sono.

Uso:
  python3 -I -B scripts/documenti-dati.py                      # solo le fonti
  python3 -I -B scripts/documenti-dati.py --comuni             # fonti + Comuni dai file già scaricati
  python3 -I -B scripts/documenti-dati.py --comuni --scarica   # riscarica IndicePA e rifà tutto

Elenco dei Comuni (codice ISTAT, codice catastale, sigla, Regione): ~/dati-civici/raccolta/arera-comuni.json
(preparato da scripts/raccolta-arera.py). Nessun dato personale: dei file IndicePA si usano solo
PEC, siti e nomi degli uffici, mai i nomi dei responsabili.

Non esiste un dato aperto con l'elenco dei Comuni che emettono la carta d'identità elettronica:
la pagina «Statistiche» di cartaidentita.interno.gov.it dà solo il numero dei Comuni operativi
(e il 13/12/2026 non restituiva i CSV). Dal 2018 la CIE si rilascia in tutti i Comuni.
"""
import csv, json, os, re, sys, time, urllib.request, datetime

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARTELLA = os.path.join(REPO, 'documenti')
GREZZI_MIEI = os.path.expanduser('~/dati-civici/documenti/grezzi/ipa')
GREZZI_VOTO = os.path.expanduser('~/dati-civici/voto/grezzi')
UA = {'User-Agent': 'PolpoCivico/1.0 (strumenti civici)'}
API = 'https://indicepa.gov.it/ipa-dati/api/3/action/package_show?id='


def fonti():
    d = json.load(open(os.path.join(CARTELLA, 'dati', 'fonti.json'), encoding='utf-8'))
    regole, errori = {}, []
    for r in d['regole']:
        if r['id'] in regole:
            errori.append(f"{r['id']}: doppione")
        if not (r.get('norma') or {}).get('url', '').startswith('https://'):
            errori.append(f"{r['id']}: norma senza url")
        regole[r['id']] = {k: v for k, v in r.items() if k != 'id'}
    for k, l in d['link'].items():
        if not l['url'].startswith('https://'):
            errori.append(f'link {k}: url non https')
    if errori:
        sys.exit('\n'.join(errori))
    dati = {'verificato': d['verificato_il'], 'avvertenze': d['avvertenze'], 'importi': d['importi'], 'link': d['link'], 'regole': regole}
    os.makedirs(os.path.join(CARTELLA, 'src', 'dati'), exist_ok=True)
    with open(os.path.join(CARTELLA, 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8') as f:
        f.write('// Fonti di «Carta d\'identità, passaporto e patente», generate da scripts/documenti-dati.py\n')
        f.write(f"// a partire da documenti/dati/fonti.json. Verificate il {d['verificato_il']}. Non modificare a mano.\n")
        f.write('export default ' + json.dumps(dati, ensure_ascii=False, indent=1) + ';\n')
    print(f'fonti.js: {len(regole)} regole, verificate il {d["verificato_il"]}')


def scarica():
    os.makedirs(GREZZI_MIEI, exist_ok=True)
    for pacchetto, nome in (('amministrazioni', 'amministrazioni.txt'), ('dom-dig-ou', 'dom-dig-ou.txt')):
        with urllib.request.urlopen(urllib.request.Request(API + pacchetto, headers=UA), timeout=60) as r:
            res = json.load(r)['result']['resources']
        url = next(x['url'] for x in res if x['format'].upper() == 'TXT')
        time.sleep(1)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r, open(os.path.join(GREZZI_MIEI, nome), 'wb') as f:
            f.write(r.read())
        print('scaricato', nome)
        time.sleep(1)
    open(os.path.join(GREZZI_MIEI, 'letto.txt'), 'w').write(datetime.date.today().isoformat())


ANAGRAFE = re.compile(r'anagraf|carta d.identit|carte d.identit', re.I)
DEMOGRAFICI = re.compile(r'demografic|stato civile', re.I)


def comuni():
    grezzi = GREZZI_MIEI if os.path.exists(os.path.join(GREZZI_MIEI, 'amministrazioni.txt')) else GREZZI_VOTO
    elenco = json.load(open(os.path.expanduser('~/dati-civici/raccolta/arera-comuni.json'), encoding='utf-8'))['elenco']
    leggi = lambda nome: csv.DictReader(open(os.path.join(grezzi, nome), encoding='utf-8-sig'), delimiter='\t')
    norm = lambda s: re.sub(r'[^a-z0-9]+', ' ', (s or '').lower().replace("'", ' ')).strip()

    # PEC e sito del Comune (dataset Amministrazioni). Il codice IPA dei Comuni è di solito
    # 'c_' + codice catastale; se no si abbina per nome e sigla della provincia.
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

    # PEC degli uffici (Domicili digitali delle unità organizzative): prima l'anagrafe,
    # poi i servizi demografici (di cui l'anagrafe fa di solito parte).
    candidati = {}
    for r in leggi('dom-dig-ou.txt'):
        cod = r['Cod_amm'].strip().lower()
        if cod not in amm or r['Tipo'].upper() != 'PEC':
            continue
        nome = ' '.join(r['Des_ou'].split())
        peso = 2 if ANAGRAFE.search(nome) else 1 if DEMOGRAFICI.search(nome) else 0
        if peso:
            candidati.setdefault(cod, []).append((peso, r['Domicilio_digitale'].strip().lower(), nome[:120]))
    uffici = {}
    for cod, lista in candidati.items():
        lista.sort(key=lambda x: (-x[0], 'anagraf' not in x[1] and 'demograf' not in x[1], x[1]))
        uffici[cod] = lista[0]

    righe, senza_pec, conta = [], 0, {'a': 0, 'd': 0}
    for c in sorted(elenco, key=lambda c: c['istat']):
        cod = per_codice.get(c['catastale'].upper()) or per_nome.get((norm(c['comune']), c['sigla']))
        pec, sito = amm.get(cod, ('', ''))
        peso, pec_u, ufficio = uffici.get(cod, (0, '', ''))
        if peso:
            conta['a' if peso == 2 else 'd'] += 1
        if not pec:
            senza_pec += 1
        riga = [c['istat'], c['comune'], c['sigla'], c['regione'], pec, sito]
        if pec_u:
            riga += [pec_u, ufficio]
        righe.append(riga)

    letto = os.path.join(grezzi, 'letto.txt')
    dati = {
        'aggiornato': open(letto).read().strip() if os.path.exists(letto) else datetime.date.today().isoformat(),
        'fonte': 'IndicePA, dataset Amministrazioni e Domicili digitali delle unità organizzative (CC BY 4.0); elenco dei Comuni da ARERA e ISTAT',
        'campi': ['istat', 'nome', 'sigla', 'regione', 'pec', 'sito', 'pec_ufficio', 'ufficio (anagrafe o servizi demografici)'],
        'comuni': righe,
    }
    with open(os.path.join(CARTELLA, 'dati', 'comuni.json'), 'w', encoding='utf-8') as f:
        json.dump(dati, f, ensure_ascii=False, separators=(',', ':'))
    print(f"comuni.json: {len(righe)} Comuni, {len(righe) - senza_pec} con PEC, {conta['a']} con PEC dell'anagrafe, {conta['d']} dei servizi demografici (IndicePA letto il {dati['aggiornato']})")


if __name__ == '__main__':
    fonti()
    if '--scarica' in sys.argv:
        scarica()
    if '--comuni' in sys.argv:
        comuni()
