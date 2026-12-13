#!/usr/bin/env python3
"""Incidente stradale e assicurazione. Dalle fonti verificate (incidente/dati/fonti.json)
al modulo incidente/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/incidente-dati.py

Le norme sono state lette il giorno indicato in «verificato_il» (Normattiva, IVASS,
Arbitro Assicurativo, Consap, UCI; copie dei testi in ~/dati-civici/incidente/norme/,
fuori dal repository, con gli script di lettura in ~/dati-civici/incidente/script/).
Quando cambia una norma si aggiorna fonti.json e si rilancia questo script: nessun'altra
fonte viene letta. Lo script controlla che ogni regola abbia testo, titolo e indirizzo.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'incidente', 'dati', 'fonti.json'), encoding='utf-8'))
VALORI = ('giorni', 'giorni_cai', 'giorni_ispezione', 'giorni_persona', 'giorni_silenzio', 'mesi', 'mesi_liquidazione',
          'anni', 'euro', 'dal', 'transitorio_dal', 'transitorio_fino')
regole, errori = {}, []
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: id ripetuto")
    if not r.get('testo') or not (r.get('norma') or {}).get('url') or not r['norma'].get('titolo'):
        errori.append(f"{r['id']}: manca il testo, il titolo o l'indirizzo della norma")
    if not r['norma'].get('url', '').startswith('https://'):
        errori.append(f"{r['id']}: indirizzo non https")
    regole[r['id']] = {k: r[k] for k in ('testo', 'norma', *VALORI) if k in r}
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'regole': regole}
out = ('// Fonti verificate per «Incidente stradale e assicurazione». File generato da\n'
       '// scripts/incidente-dati.py da incidente/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'incidente', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'incidente', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole verificate il', d['verificato_il'])
