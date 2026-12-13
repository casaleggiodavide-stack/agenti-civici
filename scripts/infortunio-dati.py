#!/usr/bin/env python3
"""Infortunio sul lavoro e malattia professionale. Dalle fonti verificate
(infortunio/dati/fonti.json) al modulo infortunio/src/dati/fonti.js che usano le regole
nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/infortunio-dati.py

Le norme sono state lette il giorno indicato in «verificato_il» (Normattiva, sito INAIL,
contratto collettivo del lavoro domestico su Brocardi; copie dei testi in
~/dati-civici/infortunio/, fuori dal repository, con gli script di lettura in
~/dati-civici/infortunio/script/). Quando cambia una norma o una rivalutazione si aggiorna
fonti.json e si rilancia questo script: nessun'altra fonte viene letta. Lo script controlla
che ogni regola abbia testo, titolo e indirizzo https.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'infortunio', 'dati', 'fonti.json'), encoding='utf-8'))
VALORI = ('giorni', 'giorni_risposta', 'giorni_revisione', 'giorni_fino6', 'giorni_6m2a', 'giorni_oltre2',
          'percentuale', 'percentuale_dopo', 'dal_giorno', 'soglia_giorni', 'divisore_settimana', 'divisore_mese',
          'minimo', 'rendita_da', 'anni', 'anni_malattia', 'sospensione_giorni', 'dal',
          'rivalutazione_2026', 'rivalutazione_dal')
regole, errori = {}, []
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: id ripetuto")
    if not r.get('testo') or not (r.get('norma') or {}).get('url') or not r['norma'].get('titolo'):
        errori.append(f"{r['id']}: manca il testo, il titolo o l'indirizzo della norma")
    elif not r['norma']['url'].startswith('https://'):
        errori.append(f"{r['id']}: indirizzo non https")
    regole[r['id']] = {k: r[k] for k in ('testo', 'norma', *VALORI) if k in r}
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'regole': regole}
out = ('// Fonti verificate per «Infortunio sul lavoro e malattia professionale». File generato da\n'
       '// scripts/infortunio-dati.py da infortunio/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'infortunio', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'infortunio', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole verificate il', d['verificato_il'])
