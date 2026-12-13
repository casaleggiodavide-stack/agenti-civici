#!/usr/bin/env python3
"""Permesso di soggiorno e cittadinanza. Dalle fonti verificate (soggiorno/dati/fonti.json)
ai moduli che usano le regole nel browser, nei test e nel server MCP:

  soggiorno/src/dati/fonti.js       norme, importi e date di verifica
  soggiorno/src/dati/prefetture.js  Prefetture con PEC (copiate da faccio-ricorso/src/dati/prefetture.js,
                                    dati IndicePA CC BY 4.0: si aggiornano con scripts/aggiorna-indicepa.py)

Uso: python3 -I -B scripts/soggiorno-dati.py

Non scarica niente: le norme sono state lette sul testo vigente di Normattiva il 13/12/2026, i costi
sul Portale Immigrazione e sulle pagine della Polizia di Stato, l'assegno sociale 2026 sulla scheda
INPS, le soglie di reddito per la cittadinanza sulle pagine delle Prefetture (copie dei testi e script
di lettura in ~/dati-civici/soggiorno/, fuori dal repository; robots.txt controllati lo stesso giorno).
Per aggiornare: ricontrolla le fonti (dal 1/1/2027 cambia l'assegno sociale con la rivalutazione;
la legge di bilancio 2027 e i nuovi testi unici fiscali possono toccare la marca da bollo), correggi
fonti.json, cambia «verificato_il» e rilancia.
"""
import json
import os
import re

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUI = os.path.join(REPO, 'soggiorno')
d = json.load(open(os.path.join(QUI, 'dati', 'fonti.json'), encoding='utf-8'))
assert re.fullmatch(r'\d{4}-\d{2}-\d{2}', d['verificato_il'])
regole = {}
for r in d['regole']:
    assert r['id'] not in regole, r['id']
    assert r['norma']['url'].startswith('https://'), r['id']
    assert r['testo'] and r['norma']['titolo'], r['id']
    for extra in r.get('fonti_extra', []):
        assert extra['url'].startswith('https://'), r['id']
    regole[r['id']] = {k: v for k, v in r.items() if k != 'id'}
importi = d['importi']
# controlli di coerenza sugli importi letti
assert abs(importi['assegno_sociale_mese_2026'] * 13 - importi['assegno_sociale_2026']) < 0.01
assert importi['marca_bollo'] == 16 and importi['permesso_elettronico'] == 30.46

dati = {'verificato': d['verificato_il'], 'importi': importi, 'regole': regole}
os.makedirs(os.path.join(QUI, 'src', 'dati'), exist_ok=True)
open(os.path.join(QUI, 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(
    '// Fonti verificate per «Permesso di soggiorno e cittadinanza». File generato da\n'
    '// scripts/soggiorno-dati.py da soggiorno/dati/fonti.json: non modificarlo a mano.\n\n'
    f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')

# Prefetture con PEC: le stesse di «Faccio ricorso?», per la lettera di sollecito.
sorgente = open(os.path.join(REPO, 'faccio-ricorso', 'src', 'dati', 'prefetture.js'), encoding='utf-8').read()
agg = re.search(r'AGGIORNATO = "([\d-]+)"', sorgente).group(1)
elenco = json.loads(re.search(r'PREFETTURE = (\[.*?\]);', sorgente, re.S).group(1))
pref = sorted(({k: p[k] for k in ('sigla', 'citta', 'nome', 'pec', 'indirizzo')} for p in elenco), key=lambda p: p['citta'])
assert len(pref) >= 100 and all(p['pec'].endswith('@pec.interno.it') or '@' in p['pec'] for p in pref)
open(os.path.join(QUI, 'src', 'dati', 'prefetture.js'), 'w', encoding='utf-8').write(
    '// Prefetture e Commissariati del Governo con PEC, da IndicePA (CC BY 4.0), aggiornato il ' + agg + '.\n'
    '// Copia generata da scripts/soggiorno-dati.py da faccio-ricorso/src/dati/prefetture.js: non modificarla a mano.\n\n'
    f'export default {json.dumps({"aggiornato": agg, "prefetture": pref}, ensure_ascii=False)};\n')
print(len(regole), 'regole, verificate il', dati['verificato'], '·', len(pref), 'Prefetture al', agg)
