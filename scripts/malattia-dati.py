#!/usr/bin/env python3
"""Malattia: visite fiscali e stipendio. Dalle fonti verificate
(malattia/dati/fonti.json) al modulo malattia/src/dati/fonti.js che usano le regole
nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/malattia-dati.py

Le norme sono state lette il giorno indicato in «verificato_il» (Normattiva, sito INPS, contratti
collettivi; copie dei testi in ~/dati-civici/malattia/, fuori dal repository, con gli script di
lettura in ~/dati-civici/malattia/script/). Quando cambia una norma o un importo annuale (regola
«importi_anno») si aggiorna fonti.json e si rilancia questo script: nessun'altra fonte viene letta.
Lo script controlla che ogni regola abbia testo, titolo e indirizzo https.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'malattia', 'dati', 'fonti.json'), encoding='utf-8'))
regole, errori = {}, []
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: id ripetuto")
    if not r.get('testo') or not (r.get('norma') or {}).get('url') or not r['norma'].get('titolo'):
        errori.append(f"{r['id']}: manca il testo, il titolo o l'indirizzo della norma")
    elif not r['norma']['url'].startswith('https://'):
        errori.append(f"{r['id']}: indirizzo non https")
    regole[r['id']] = {k: v for k, v in r.items() if k not in ('id', 'note')}
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'regole': regole}
out = ('// Fonti verificate per «Malattia: visite fiscali e stipendio». File generato da\n'
       '// scripts/malattia-dati.py da malattia/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'malattia', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'malattia', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole verificate il', d['verificato_il'])
