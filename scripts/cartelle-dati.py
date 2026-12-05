#!/usr/bin/env python3
"""Una cartella o un avviso da pagare: dalle fonti verificate (cartelle/dati/fonti.json) al
modulo cartelle/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/cartelle-dati.py

Non scarica niente. Le norme sono state lette a mano su Normattiva nel testo vigente al giorno
indicato in «verificato_il» (copie in ~/dati-civici/cartelle/norme/, fuori dal repository,
scaricate con gli script di ~/dati-civici/cartelle/script/, una richiesta per volta).
I siti dell'Agenzia delle entrate-Riscossione, dell'Agenzia delle Entrate e della giustizia
tributaria rifiutano le richieste automatiche (anche il robots.txt): si citano solo le norme.
Per aggiornare: ricontrolla le norme, correggi fonti.json, cambia «verificato_il» e rilancia.
"""
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'cartelle', 'dati', 'fonti.json'), encoding='utf-8'))
CAMPI = ('testo', 'giorni', 'anni', 'euro', 'rate', 'data', 'dal', 'al', 'frazione', 'scaglioni', 'rate_massime',
         'giorni_intimazione', 'giorni_affidamento', 'giorni_sospensione', 'giorni_inoltro', 'giorni_annullamento',
         'anni_omessa', 'anni_titolo', 'anni_controllo_automatico', 'anni_controllo_formale', 'anni_dopo_accertamento', 'norma')
errori = []
regole = {}
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: doppione")
    if not r.get('norma', {}).get('url', '').startswith('https://www.normattiva.it/'):
        errori.append(f"{r['id']}: norma senza indirizzo Normattiva")
    regole[r['id']] = {k: r[k] for k in CAMPI if k in r}
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'regole': regole}
out = ('// Fonti verificate per «Una cartella o un avviso da pagare». File generato da\n'
       '// scripts/cartelle-dati.py da cartelle/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'cartelle', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'cartelle', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole, verificate il', dati['verificato'])
