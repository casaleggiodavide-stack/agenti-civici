#!/usr/bin/env python3
"""Pensione di reversibilità. Dalle fonti verificate (reversibilita/dati/fonti.json) al modulo
reversibilita/src/dati/fonti.js che usano le regole nel browser, nei test, nello sportello e nel
server MCP.

Uso: python3 -I -B scripts/reversibilita-dati.py

Le norme sono state lette su Normattiva (r.d.l. 636/1939 art. 13, legge 903/1965 art. 22, legge
335/1995 art. 1 e Tabella F, legge 898/1970 art. 9, legge 76/2016 art. 1, d.lgs.lgt. 39/1945
art. 3, d.P.R. 639/1970 art. 47-bis, legge 533/1973 art. 7, legge 412/1991 art. 16, legge 241/1990
art. 2), la scheda INPS sulla pensione ai superstiti, le circolari INPS 153/2025 e 108/2023, la
tabella INPS dei termini dei procedimenti e il decreto MEF 13 novembre 2026 sulla perequazione
il giorno indicato in «verificato_il» (testi copiati in ~/dati-civici/reversibilita/, script di
lettura in ~/dati-civici/reversibilita/script/, fuori dal repository).

Quando arriva la circolare INPS di rinnovo con il trattamento minimo del 2027, o cambia una norma,
si aggiorna fonti.json (valori_2026 → valori dell'anno nuovo) e si rilancia questo script: nessuna
altra fonte viene letta. Lo script controlla che ogni regola abbia testo e indirizzo e che i
numeri del calcolo ci siano e siano coerenti (annuo = mensile × 13, fasce crescenti).
"""
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'reversibilita', 'dati', 'fonti.json'), encoding='utf-8'))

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
for k in ('trattamento_minimo_mensile', 'trattamento_minimo_annuo', 'mensilita'):
    if not isinstance(v.get(k), (int, float)) or v[k] <= 0:
        errori.append(f'valore mancante: {k}')
if not errori and abs(v['trattamento_minimo_mensile'] * v['mensilita'] - v['trattamento_minimo_annuo']) > 0.01:
    errori.append('trattamento minimo annuo diverso da 13 volte il mensile')
n = d['numeri']
fasce = n.get('fasce', [])
if [f['oltre_volte'] for f in fasce] != sorted(f['oltre_volte'] for f in fasce) or len(fasce) != 3:
    errori.append('fasce della Tabella F non in ordine')
for f in fasce:
    if abs(f['cumulabile'] + f['riduzione'] - 1) > 1e-9:
        errori.append(f'fascia {f["oltre_volte"]}: cumulabile + riduzione diverso da 1')
for k in ('aliquota_coniuge', 'aliquota_figlio_con_coniuge', 'aliquota_genitore_fratello', 'giorni_termine_reversibilita', 'giorni_termine_indiretta', 'anni_prescrizione_ratei'):
    if not n.get(k):
        errori.append(f'numero mancante: {k}')
for rid in ('superstiti', 'aliquote', 'soli_figli', 'genitori_fratelli', 'cumulo', 'salvaguardia', 'tetto_redditi', 'senza_riduzione',
            'divorziato_solo', 'divorziato_tribunale', 'nuove_nozze', 'indiretta', 'decorrenza', 'domanda', 'termini', 'prescrizione'):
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
}
out = ('// Fonti verificate per «Pensione di reversibilità». File generato da\n'
       '// scripts/reversibilita-dati.py da reversibilita/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'reversibilita', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'reversibilita', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print('reversibilita/src/dati/fonti.js:', len(regole), 'regole, trattamento minimo', v['trattamento_minimo_mensile'], '€ al mese')
