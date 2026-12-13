#!/usr/bin/env python3
"""Aspetto un bambino: congedi e aiuti. Dalle fonti verificate (nascita/dati/fonti.json) al modulo
nascita/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/nascita-dati.py

Le norme sono state lette su Normattiva (d.lgs. 151/2001, legge 199/2025 art. 1 comma 219, legge
234/2021 art. 1 comma 239, legge 81/2017 art. 8, d.lgs. 230/2021 art. 6, d.P.R. 396/2000 art. 30),
i valori 2026 nella circolare INPS 47/2026 e le schede INPS su maternità, paternità, congedo parentale,
Assegno unico, Bonus nuovi nati e Bonus nido il giorno indicato in «verificato_il» (testi copiati in
~/dati-civici/nascita/, script di lettura in ~/dati-civici/nascita/script/, fuori dal repository).
Quando cambia una norma o arriva la circolare INPS con i valori dell'anno nuovo si aggiorna fonti.json
e si rilancia questo script: nessun'altra fonte viene letta. Lo script controlla che ogni regola abbia
testo e indirizzo e che i numeri che servono al calcolo ci siano e siano plausibili.
"""
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'nascita', 'dati', 'fonti.json'), encoding='utf-8'))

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
for k in ('retribuzione_artigiane_commercianti', 'retribuzione_agricole_autonome', 'soglia_tre_mesi_in_piu',
          'massimale_gestione_separata', 'reddito_parentale_oltre_9_mesi', 'bonus_nuovi_nati', 'isee_bonus_nuovi_nati'):
    if not isinstance(v.get(k), (int, float)) or v[k] <= 0:
        errori.append(f'valore mancante: {k}')
if not errori and not 30 < v['retribuzione_artigiane_commercianti'] < 100:
    errori.append('retribuzione giornaliera di artigiane e commercianti non plausibile')
n = d['numeri']
for k in ('maternita_mesi', 'maternita_percento', 'paternita_giorni', 'parentale_anni', 'parentale_mesi_indennizzati',
          'parentale_mesi_80', 'parentale_anni_80', 'preavviso_giorni', 'domande_bonus_giorni', 'convalida_anni'):
    if not n.get(k):
        errori.append(f'numero mancante: {k}')
if not errori and n['parentale_mesi_80'] > n['parentale_mesi_indennizzati']:
    errori.append('i mesi all\'80% non possono superare quelli indennizzati')
for rid in ('maternita_periodo', 'flessibilita', 'indennita_dipendenti', 'paternita', 'parentale', 'parentale_indennita',
            'riposi', 'licenziamento', 'dimissioni', 'colf', 'gestione_separata', 'autonome', 'nuovi_nati', 'auu'):
    if rid not in regole:
        errori.append(f'regola mancante: {rid}')
if errori:
    sys.exit('\n'.join(errori))

dati = {
    'verificato': d['verificato_il'],
    'valori': v,
    'numeri': n,
    'regole': regole,
    'avvertenze': d['avvertenze'],
    'rimandi': d['rimandi'],
    'bilancio_2027': d['bilancio_2027'],
}
out = ('// Fonti verificate per «Aspetto un bambino: congedi e aiuti». File generato da\n'
       '// scripts/nascita-dati.py da nascita/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'nascita', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'nascita', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole, valori', v['anno'], 'verificato il', d['verificato_il'])
