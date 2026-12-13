#!/usr/bin/env python3
"""Basta telefonate e pubblicità. Dalle fonti verificate (telemarketing/dati/fonti.json)
al modulo telemarketing/src/dati/fonti.js che usano le regole nel browser, nei test e nel
server MCP.

Uso: python3 -I -B scripts/telemarketing-dati.py

Le norme sono state lette a mano il giorno indicato in «verificato_il» (Normattiva, Garante
privacy, Registro pubblico delle opposizioni, AGCOM; copie dei testi in
~/dati-civici/telemarketing/norme/, robots.txt in ~/dati-civici/telemarketing/robots/,
fuori dal repository; lo strumento di lettura è ~/dati-civici/telemarketing/leggi.py).
Quando cambia una norma o una delibera si aggiorna fonti.json e si rilancia questo script:
nessun'altra fonte viene letta.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'telemarketing', 'dati', 'fonti.json'), encoding='utf-8'))
NUMERICI = ('giorni', 'giorni_posta', 'giorni_lavorativi', 'mesi', 'mesi_proroga', 'mesi_stato', 'mesi_decisione', 'mesi_max')
regole, errori = {}, []
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: id ripetuto")
    n = r.get('norma') or {}
    if not n.get('url') or not n.get('titolo'):
        errori.append(f"{r['id']}: norma senza titolo o url")
    if not r.get('testo'):
        errori.append(f"{r['id']}: manca il testo")
    regole[r['id']] = {k: r[k] for k in ('testo', 'norma', 'link', *NUMERICI) if k in r}
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'regole': regole}
out = ('// Fonti verificate per «Basta telefonate e pubblicità». File generato da\n'
       '// scripts/telemarketing-dati.py da telemarketing/dati/fonti.json: non modificarlo a mano.\n\n'
       'export default ' + json.dumps(dati, ensure_ascii=False, indent=1) + ';\n')
open(os.path.join(REPO, 'telemarketing', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(f"telemarketing: {len(regole)} regole, verificate il {d['verificato_il']}")
