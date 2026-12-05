#!/usr/bin/env python3
"""Sanità: i tuoi diritti. Dalle fonti verificate (sanita/dati/fonti.json) e dai difensori
civici regionali già verificati per Reclami alla PA (reclami-pa/dati/fonti.json, sola lettura)
al modulo sanita/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/sanita-dati.py

Le norme sono state lette a mano il giorno indicato in «verificato_il» di sanita/dati/fonti.json
(Normattiva, Gazzetta Ufficiale, Garante privacy, EUR-Lex, SISAC; testi copiati in
~/dati-civici/sanita/norme/, fuori dal repository, con ~/dati-civici/sanita/script/leggi.py).
Quando cambia una norma si aggiorna fonti.json e si rilancia questo script: nessun sito viene letto.
Scrive solo sanita/src/dati/fonti.js.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'sanita', 'dati', 'fonti.json'), encoding='utf-8'))
rp = json.load(open(os.path.join(REPO, 'reclami-pa', 'dati', 'fonti.json'), encoding='utf-8'))

ESCLUSI = ('id', 'note')
regole = {r['id']: {k: v for k, v in r.items() if k not in ESCLUSI} for r in d['regole']}

errori = [f"{i}: norma senza titolo o url" for i, r in regole.items() if not (r.get('norma') or {}).get('url') or not r['norma'].get('titolo')]
errori += [f"{i}: url non ufficiale" for i, r in regole.items()
           if not any(h in r['norma']['url'] for h in ('normattiva.it', 'gazzettaufficiale.it', 'eur-lex.europa.eu', 'garanteprivacy.it', 'sisac.info'))]
if len(regole) != len(d['regole']):
    errori.append('id duplicati in fonti.json')

difensori = [{
    'regione': x['regione'],
    'esiste': bool(x.get('esiste')),
    'ufficio': x.get('ufficio'),
    'pec': x.get('pec'),
    'email': x.get('email'),
    'url': x.get('url'),
    'sanita': x.get('sanita'),
    'verificato': x.get('verificato_il') or rp.get('verificato_il'),
} for x in rp['difensori']]
if len(difensori) != 21:
    errori.append(f'attesi 21 territori di difensori civici, trovati {len(difensori)}')

garante = next((g for g in rp.get('altri_garanti', []) if 'protezione dei dati' in g['nome']), None)
if not garante or not garante.get('pec'):
    errori.append('Garante privacy mancante in reclami-pa/dati/fonti.json')
if errori:
    sys.exit('\n'.join(errori))

dati = {
    'verificato': d['verificato_il'],
    'regole': regole,
    'difensori': difensori,
    'difensori_verificati': rp['verificato_il'],
    'garante_privacy': {'nome': garante['nome'], 'pec': garante['pec'], 'url': garante['url']},
    'avvertenze': d.get('avvertenze', []),
}
out = ('// Fonti verificate per «Sanità: i tuoi diritti». File generato da\n'
       '// scripts/sanita-dati.py da sanita/dati/fonti.json e reclami-pa/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'sanita', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'sanita', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole,', len(difensori), 'difensori civici,', 'Garante privacy:', garante['pec'])
