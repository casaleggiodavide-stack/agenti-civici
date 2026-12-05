#!/usr/bin/env python3
"""Disabilità: permessi e agevolazioni. Dalle fonti verificate (disabilita/dati/fonti.json)
al modulo disabilita/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/disabilita-dati.py

Le norme sono state lette su Normattiva e le circolari e le schede sull'INPS il giorno indicato
in «verificato_il» (testi copiati in ~/dati-civici/disabilita/norme/, script di lettura in
~/dati-civici/disabilita/script/, fuori dal repository). Quando cambia una norma o arriva la
circolare INPS dei nuovi importi si aggiorna fonti.json e si rilancia questo script: nessun'altra
fonte viene letta. Lo script controlla che ogni norma abbia un indirizzo e che i numeri ci siano.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'disabilita', 'dati', 'fonti.json'), encoding='utf-8'))

errori = []
for k, n in d['norme'].items():
    if not n.get('url', '').startswith('https://'):
        errori.append(f'{k}: norma senza indirizzo')
    if not n.get('titolo'):
        errori.append(f'{k}: norma senza titolo')
imp = d['importi_2026']
for voce in ('pensione_inabilita', 'assegno_mensile', 'indennita_frequenza', 'accompagnamento'):
    if not imp.get(voce, {}).get('mensile'):
        errori.append(f'importo mancante: {voce}')
sigle = [s for f in d['province_riforma']['fasi'] for s in f['sigle']]
if len(sigle) != 60 or len(set(sigle)) != 60:
    errori.append(f'province della riforma: attese 60 sigle diverse, trovate {len(set(sigle))}')
if errori:
    sys.exit('\n'.join(errori))

dati = {k: d[k] for k in ('verificato_il', 'avvertenze', 'norme', 'importi_2026', 'congedo_2026', 'lavoro',
                          'riconoscimento', 'province_riforma', 'auto', 'fisco', 'barriere', 'ticket', 'scuola')}
out = ('// Fonti verificate per «Disabilità: permessi e agevolazioni». File generato da\n'
       '// scripts/disabilita-dati.py da disabilita/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'disabilita', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'disabilita', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(d['norme']), 'norme,', len(sigle), 'province della riforma, verificato il', d['verificato_il'])
