#!/usr/bin/env python3
"""Fare testamento. Dalle fonti verificate (testamento/dati/fonti.json) al modulo
testamento/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/testamento-dati.py

Non scarica niente: le norme sono state lette sul testo vigente di Normattiva, EUR-Lex e
sulle pagine del Ministero della Giustizia e del Consiglio nazionale del notariato il
13/12/2026 (copia dei testi e script di lettura in ~/dati-civici/testamento/, fuori dal
repository) e annotate in fonti.json con la data di verifica. Per aggiornare: ricontrolla
le fonti, correggi fonti.json, cambia «verificato_il» e rilancia.
"""
import json
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'testamento', 'dati', 'fonti.json'), encoding='utf-8'))
UFFICIALI = ('https://www.normattiva.it/', 'https://eur-lex.europa.eu/', 'https://www.giustizia.it/', 'https://www.notariato.it/')
regole = {}
for r in d['regole']:
    assert r['id'] not in regole, r['id']
    for f in [r['norma']] + r.get('fonti_extra', []):
        assert f['url'].startswith(UFFICIALI), (r['id'], f['url'])
    regole[r['id']] = {k: v for k, v in r.items() if k != 'id'}
dati = {'verificato': d['verificato_il'], 'regole': regole}
out = ('// Fonti verificate per «Fare testamento». File generato da scripts/testamento-dati.py\n'
       '// da testamento/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'testamento', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'testamento', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole, verificate il', dati['verificato'])
