#!/usr/bin/env python3
"""Un'eredità: cosa fare e entro quando. Dalle fonti verificate (eredita/dati/fonti.json)
al modulo eredita/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/eredita-dati.py

Non scarica niente: le norme sono state lette sul testo vigente di Normattiva (copia dei
testi e script di lettura in ~/dati-civici/eredita/, fuori dal repository) e annotate in
fonti.json con la data di verifica. Per aggiornare: ricontrolla le fonti (dal 1/1/2027
il d.lgs. 346/1990 passa nel d.lgs. 123/2025), correggi fonti.json, cambia
«verificato_il» e rilancia.
"""
import json
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'eredita', 'dati', 'fonti.json'), encoding='utf-8'))
ESCLUSI = ('id', 'note')
regole = {}
for r in d['regole']:
    assert r['id'] not in regole, r['id']
    assert r['norma']['url'].startswith('https://'), r['id']
    for extra in [r.get('dal_2027')] + r.get('fonti_extra', []):
        assert extra is None or extra['url'].startswith('https://'), r['id']
    regole[r['id']] = {k: v for k, v in r.items() if k not in ESCLUSI}
dati = {'verificato': d['verificato_il'], 'regole': regole}
out = ("// Fonti verificate per «Un'eredità: cosa fare e entro quando». File generato da\n"
       '// scripts/eredita-dati.py da eredita/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'eredita', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'eredita', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole, verificate il', dati['verificato'])
