#!/usr/bin/env python3
"""Cosa possono pignorarmi: dalle fonti verificate (pignoramento/dati/fonti.json) al modulo
pignoramento/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/pignoramento-dati.py

Non scarica niente. Le norme sono state lette su Normattiva nel testo vigente al giorno indicato
in «verificato_il» e l'assegno sociale sulla scheda INPS (copie e script di lettura in
~/dati-civici/pignoramento/, fuori dal repository: script/leggi.sh e script/articoli.py,
una richiesta per volta con pausa di 1,5 secondi, robots.txt controllati in robots/).
Il sito dell'Agenzia delle entrate-Riscossione rifiuta le richieste automatiche anche sul
robots.txt: non è stato letto, si citano le norme.
Per aggiornare (per esempio l'assegno sociale del 2027): ricontrolla le fonti, correggi
fonti.json, cambia «verificato_il» e rilancia. Lo script controlla che ogni regola abbia
un indirizzo ufficiale e che le soglie usate dalle regole ci siano.
"""
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'pignoramento', 'dati', 'fonti.json'), encoding='utf-8'))
CAMPI = ('testo', 'giorni', 'mesi', 'euro', 'frazione', 'scaglioni', 'multiplo_assegno', 'minimo_euro',
         'giorni_intimazione', 'norma', 'dal2027')
UFFICIALI = ('https://www.normattiva.it/', 'https://www.inps.it/')
NECESSARIE = {'stipendio_quinto': 'frazione', 'cumulo_meta': 'frazione', 'pensione_minimo': 'minimo_euro',
              'conto_prima': 'multiplo_assegno', 'blocco_terzo': 'scaglioni', 'cessione_quinto': 'frazione',
              'ader_fasce': 'scaglioni', 'ader_prima_casa': 'euro', 'ader_ipoteca': 'euro', 'ader_fermo': 'giorni',
              'precetto': 'giorni', 'precetto_90': 'giorni', 'pignoramento_45': 'giorni', 'opposizione_atti': 'giorni',
              'conversione': 'frazione', 'auto_privato': 'giorni'}
errori, regole = [], {}
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: doppione")
    for chiave in ('norma', 'dal2027'):
        if chiave in r and not r[chiave].get('url', '').startswith(UFFICIALI):
            errori.append(f"{r['id']}: {chiave} senza indirizzo ufficiale")
    regole[r['id']] = {k: r[k] for k in CAMPI if k in r}
for i, campo in NECESSARIE.items():
    if campo not in regole.get(i, {}):
        errori.append(f'{i}: manca {campo}')
a = d['assegno_sociale']
if not (a.get('mensile', 0) > 0 and a['norma']['url'].startswith('https://www.inps.it/')):
    errori.append('assegno sociale senza importo o senza fonte INPS')
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'assegno_sociale': {k: a[k] for k in ('anno', 'mensile', 'testo', 'norma')},
        'regole': regole, 'rimandi': d['rimandi'], 'avvertenze': d['avvertenze']}
out = ('// Fonti verificate per «Cosa possono pignorarmi». File generato da\n'
       '// scripts/pignoramento-dati.py da pignoramento/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'pignoramento', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'pignoramento', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole, assegno sociale', a['anno'], a['mensile'], 'euro, verificate il', dati['verificato'])
