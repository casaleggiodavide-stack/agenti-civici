#!/usr/bin/env python3
"""Un genitore non autosufficiente: casa o RSA. Dalle fonti verificate (rsa/dati/fonti.json)
al modulo rsa/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/rsa-dati.py

Le norme sono state lette il giorno indicato in «verificato_il» (Normattiva, Gazzetta Ufficiale,
sito INPS, Camera; copie dei testi in ~/dati-civici/rsa/, fuori dal repository, con gli script di
lettura in ~/dati-civici/rsa/script/). Quando cambia una norma o un importo si aggiorna fonti.json
e si rilancia questo script: nessun'altra fonte viene letta. Gli importi che cambiano ogni anno
stanno tutti in «importi». Lo script controlla che ogni regola abbia testo, titolo e indirizzo https.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'rsa', 'dati', 'fonti.json'), encoding='utf-8'))
VALORI = ('giorni', 'percentuale', 'ore', 'altre')
regole, errori = {}, []
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: id ripetuto")
    n = r.get('norma') or {}
    if not r.get('testo') or not n.get('titolo') or not str(n.get('url', '')).startswith('https://'):
        errori.append(f"{r['id']}: manca il testo, il titolo o un indirizzo https")
    regole[r['id']] = {k: r[k] for k in ('testo', 'norma', *VALORI) if k in r}
for k, v in d['importi'].items():
    if v is None:
        errori.append(f'importo mancante: {k}')
if errori:
    sys.exit('\n'.join(errori))
out = ('// Fonti verificate per «Un genitore non autosufficiente: casa o RSA». File generato da\n'
       '// scripts/rsa-dati.py da rsa/dati/fonti.json: non modificarlo a mano.\n\n'
       f"export default {json.dumps({'verificato': d['verificato_il'], 'importi': d['importi'], 'regole': regole}, ensure_ascii=False, indent=1)};\n")
os.makedirs(os.path.join(REPO, 'rsa', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'rsa', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole verificate il', d['verificato_il'])
