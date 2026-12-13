#!/usr/bin/env python3
"""NASpI: quanto e per quanto. Dalle fonti verificate (naspi/dati/fonti.json) al modulo
naspi/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/naspi-dati.py

Le norme sono state lette su Normattiva (d.lgs. 22/2015 artt. 1-15, d.lgs. 150/2015 art. 19) e
la circolare INPS 4/2026, il messaggio INPS 1414/2024 e le schede NASpI sul sito INPS il giorno
indicato in «verificato_il» (testi copiati in ~/dati-civici/naspi/, script di lettura in
~/dati-civici/naspi/script/, fuori dal repository). Quando cambia una norma o arriva la circolare
INPS con i valori dell'anno nuovo si aggiorna fonti.json e si rilancia questo script: nessun'altra
fonte viene letta. Lo script controlla che ogni regola abbia testo e indirizzo e che i numeri
che servono al calcolo ci siano e siano plausibili.
"""
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'naspi', 'dati', 'fonti.json'), encoding='utf-8'))

errori = []
regole = {}
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f'{r["id"]}: regola ripetuta')
    if not r.get('testo'):
        errori.append(f'{r["id"]}: regola senza testo')
    if not r.get('norma', {}).get('url', '').startswith('https://'):
        errori.append(f'{r["id"]}: norma senza indirizzo')
    regole[r['id']] = {'testo': r['testo'], 'norma': r['norma']}

v = d['valori_2026']
for k in ('retribuzione_riferimento', 'massimale', 'coefficiente', 'soglia_reddito_dipendente', 'soglia_reddito_autonomo'):
    if not isinstance(v.get(k), (int, float)) or v[k] <= 0:
        errori.append(f'valore mancante: {k}')
if not errori and not v['retribuzione_riferimento'] < v['massimale'] < 2 * v['retribuzione_riferimento']:
    errori.append('massimale non plausibile rispetto alla retribuzione di riferimento')
for k in ('settimane_minime', 'giorni_domanda', 'giorni_decorrenza', 'mese_riduzione', 'mese_riduzione_55', 'discoll_mesi_massimi'):
    if not d['numeri'].get(k):
        errori.append(f'numero mancante: {k}')
for rid in ('requisiti', 'calcolo', 'riduzione', 'durata', 'domanda', 'decorrenza', 'anticipata', 'discoll'):
    if rid not in regole:
        errori.append(f'regola mancante: {rid}')
if errori:
    sys.exit('\n'.join(errori))

dati = {
    'verificato': d['verificato_il'],
    'valori': v,
    'numeri': d['numeri'],
    'regole': regole,
    'avvertenze': d['avvertenze'],
    'rimandi': d['rimandi'],
}
out = ('// Fonti verificate per «NASpI: quanto e per quanto». File generato da\n'
       '// scripts/naspi-dati.py da naspi/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'naspi', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'naspi', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole, valori', v['anno'], 'verificato il', d['verificato_il'])
