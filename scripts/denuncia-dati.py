#!/usr/bin/env python3
"""Denuncia e querela. Dalle fonti verificate (denuncia/dati/fonti.json)
al modulo denuncia/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/denuncia-dati.py

Le norme sono state lette il giorno indicato in «verificato_il» (Normattiva, Polizia di Stato,
Carabinieri, Dipartimento per le pari opportunità, 1522; copie dei testi in ~/dati-civici/denuncia/norme/,
fuori dal repository, con gli script di lettura in ~/dati-civici/denuncia/script/).
Quando cambia una norma si aggiorna fonti.json e si rilancia questo script: nessun'altra
fonte viene letta. Lo script controlla che ogni regola abbia testo, titolo e indirizzo.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'denuncia', 'dati', 'fonti.json'), encoding='utf-8'))
VALORI = ('giorni', 'giorni_violenza', 'mesi', 'ore')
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
out = ('// Fonti verificate per «Denuncia e querela». File generato da\n'
       '// scripts/denuncia-dati.py da denuncia/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'denuncia', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'denuncia', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole verificate il', d['verificato_il'])
