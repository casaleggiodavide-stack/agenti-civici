#!/usr/bin/env python3
"""Mi devono dei soldi: dalle fonti verificate (crediti/dati/fonti.json) al modulo
crediti/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/crediti-dati.py

Non scarica niente: le norme sono state lette nel giorno indicato in «verificato_il» (metodo e
robots.txt in fonti.json; copie e script di lettura in ~/dati-civici/crediti/, fuori dal repository).
Cosa aggiornare, e quando:
- a dicembre il tasso legale dell'anno dopo: una riga in «tassi_legali» e «tassi_legali_fino»
  (decreto del Ministero dell'Economia, in Gazzetta Ufficiale entro il 15 dicembre);
- a gennaio e a luglio il tasso BCE del semestre: una riga in «tassi_mora», «tassi_mora_fino»,
  e via «provvisorio» dal semestre confermato (comunicato del Ministero in Gazzetta Ufficiale);
- «costi»: contributo unificato e anticipazione (d.P.R. 115/2002, artt. 13 e 30), parametri forensi;
- il 31 ottobre 2027 la soglia del giudice di pace (d.lgs. 116/2017, artt. 27 e 32).
Poi cambia «verificato_il» e rilancia: lo script controlla indirizzi, numeri e continuità delle tabelle.
"""
import json
import os
import sys
from datetime import date

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'crediti', 'dati', 'fonti.json'), encoding='utf-8'))
UFFICIALI = ('https://www.normattiva.it/', 'https://www.gazzettaufficiale.it/', 'https://e-justice.europa.eu/')
NUMERI = ('mesi', 'giorni', 'euro')
NECESSARIE = {'presc_ordinaria': 'mesi', 'presc_periodica': 'mesi', 'presc_danno': 'mesi', 'presc_trasporto': 'mesi',
              'presc_mediatore': 'mesi', 'presc_giudicato': 'mesi', 'pres_professionisti': 'mesi', 'pres_lezioni': 'mesi',
              'pres_commercianti': 'mesi', 'mora_40': 'euro', 'termine_30': 'giorni', 'gdp_valore': 'euro',
              'gdp_da_soli': 'euro', 'gdp_1033': 'euro', 'negoziazione': 'euro', 'negoziazione_30': 'giorni',
              'decreto_40': 'giorni', 'decreto_60': 'giorni', 'precetto': 'giorni', 'precetto_90': 'giorni', 'modesta_entita': 'euro'}
errori, regole = [], {}
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: doppione")
    if not r['norma']['url'].startswith(UFFICIALI):
        errori.append(f"{r['id']}: senza indirizzo ufficiale")
    regole[r['id']] = {k: r[k] for k in ('testo', *NUMERI, 'norma') if k in r}
for i, campo in NECESSARIE.items():
    if campo not in regole.get(i, {}):
        errori.append(f'{i}: manca {campo}')
for nome, campo in (('tassi_legali', 'tasso'), ('tassi_mora', 'bce')):
    t = d[nome]
    giorni = [date.fromisoformat(x['dal']) for x in t]
    if giorni != sorted(set(giorni)):
        errori.append(f'{nome}: date non in ordine')
    if any(not 0 <= x[campo] < 20 for x in t):
        errori.append(f'{nome}: tasso fuori scala')
    if date.fromisoformat(d[nome + '_fino']) <= giorni[-1]:
        errori.append(f'{nome}: la fine è prima dell\'ultimo periodo')
mora = [date.fromisoformat(x['dal']) for x in d['tassi_mora']]
for a, b in zip(mora, mora[1:]):
    if (b.year * 2 + b.month // 7) - (a.year * 2 + a.month // 7) != 1:
        errori.append(f'tassi_mora: manca un semestre dopo {a}')
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'regole': regole,
        'tassi_legali': [{'dal': x['dal'], 'tasso': x['tasso']} for x in d['tassi_legali']],
        'tassi_mora': [{k: x[k] for k in ('dal', 'bce', 'provvisorio') if k in x} for x in d['tassi_mora']],
        **{k: d[k] for k in ('tassi_legali_fino', 'tassi_mora_fino', 'maggiorazione_mora', 'costi', 'avvertenze')}}
out = ('// Fonti verificate per «Mi devono dei soldi». File generato da\n'
       '// scripts/crediti-dati.py da crediti/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'crediti', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'crediti', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole,', len(d['tassi_legali']), 'tassi legali,', len(mora), 'semestri di mora, verificati il', dati['verificato'])
