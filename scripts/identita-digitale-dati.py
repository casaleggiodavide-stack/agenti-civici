#!/usr/bin/env python3
"""SPID, CIE e PEC. Dalle fonti verificate (identita-digitale/dati/fonti.json) al modulo
identita-digitale/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/identita-digitale-dati.py

Norme, pagine ufficiali e prezzi dei gestori SPID sono stati letti il giorno indicato in «verificato_il»
(e in «letto» per ogni gestore). Quando cambia qualcosa si aggiorna fonti.json e si rilancia questo
script: nessun'altra fonte viene letta. I prezzi dei gestori stanno SOLO in «gestori»: vanno riletti
almeno ogni sei mesi, e sempre quando un gestore entra o esce dall'elenco dell'AgID («cessati»).
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(REPO, 'identita-digitale')
d = json.load(open(os.path.join(BASE, 'dati', 'fonti.json'), encoding='utf-8'))
regole, errori = {}, []
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: id ripetuto")
    if not r.get('testo') or not (r.get('norma') or {}).get('titolo') or not r['norma'].get('url', '').startswith('https://'):
        errori.append(f"{r['id']}: manca il testo, il titolo o l'indirizzo https della fonte")
    regole[r['id']] = {k: v for k, v in r.items() if k not in ('id', 'note')}
for g in d['gestori']:
    if not g['pagina'].startswith('https://') or not g.get('letto') or g['livelli'] not in (2, 3):
        errori.append(f"gestore {g['id']}: manca la pagina, la data di lettura o il livello")
    if g['canone'] is not None and g['canone'] < 0:
        errori.append(f"gestore {g['id']}: canone negativo")
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'regole': regole, 'gestori': d['gestori'], 'cessati': d['cessati']}
out = ('// Fonti verificate per «SPID, CIE e PEC: quale mi serve». File generato da\n'
       '// scripts/identita-digitale-dati.py da identita-digitale/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(BASE, 'src', 'dati'), exist_ok=True)
open(os.path.join(BASE, 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole e', len(d['gestori']), 'gestori verificati il', d['verificato_il'])
