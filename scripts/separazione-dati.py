#!/usr/bin/env python3
"""Separazione e divorzio. Dalle fonti verificate (separazione/dati/fonti.json) al modulo
separazione/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/separazione-dati.py

Non scarica niente: le norme sono state lette sul testo vigente di Normattiva, le circolari
sui siti del Ministero dell'Interno e del Ministero della Giustizia (copia dei testi e script
di lettura in ~/dati-civici/separazione/, fuori dal repository) e annotate in fonti.json con
la data di verifica. Per aggiornare: ricontrolla le fonti (dal 1/1/2027 l'esenzione della
legge 74/1987 passa nel d.lgs. 123/2025), correggi fonti.json, cambia «verificato_il» e
rilancia. Non ci sono cifre di mantenimento: la legge non ha tabelle.
"""
import json
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'separazione', 'dati', 'fonti.json'), encoding='utf-8'))
regole = {}
for r in d['regole']:
    assert r['id'] not in regole, r['id']
    assert r['norma']['url'].startswith('https://'), r['id']
    assert r['testo'] and r['norma']['titolo'], r['id']
    if r.get('dal_2027'):
        assert r['dal_2027']['url'].startswith('https://'), r['id']
    regole[r['id']] = {k: v for k, v in r.items() if k != 'id'}
dati = {'verificato': d['verificato_il'], 'regole': regole}
out = ('// Fonti verificate per «Separazione e divorzio». File generato da\n'
       '// scripts/separazione-dati.py da separazione/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'separazione', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'separazione', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole, verificate il', dati['verificato'])
