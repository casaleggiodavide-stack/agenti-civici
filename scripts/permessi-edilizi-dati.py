#!/usr/bin/env python3
"""Che permesso serve per i lavori. Dalle fonti verificate (permessi-edilizi/dati/fonti.json)
al modulo permessi-edilizi/src/dati/fonti.js che usano le regole nel browser e nei test.

Uso:
  python3 -I -B scripts/permessi-edilizi-dati.py             rigenera src/dati/fonti.js
  python3 -I -B scripts/permessi-edilizi-dati.py --verifica  rilegge ogni fonte e cerca la sua «frase»

Le norme sono state lette a mano su Normattiva e sulla Gazzetta Ufficiale il giorno indicato in
«verificato_il» (copie in ~/dati-civici/permessi-edilizi/norme/, fuori dal repository). Il glossario
dell'edilizia libera (d.m. 2 marzo 2018) è trascritto in fonti.json dal PDF della Gazzetta n. 81/2018,
perché nella pagina web l'allegato è un'immagine.

Con --verifica lo script scarica di nuovo ogni pagina (User-Agent «PolpoCivico/1.0 (strumenti
civici)», una richiesta per volta, un secondo di pausa; robots.txt di Normattiva, Gazzetta e Camera
controllati il 13/12/2026) e controlla che la «frase» ci sia ancora: se manca, la norma può essere
cambiata e va riletta a mano. Quando una norma cambia: aggiornare fonti.json e src/regole.js, poi
rilanciare lo script e i test (node --test permessi-edilizi/test/*.test.js).
"""
import html
import json
import os
import re
import sys
import time
import unicodedata
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARTELLA = os.path.join(REPO, 'permessi-edilizi')
d = json.load(open(os.path.join(CARTELLA, 'dati', 'fonti.json'), encoding='utf-8'))

errori = []
ids = set()
for f in d['fonti']:
    for k in ('id', 'titolo', 'url', 'letto_il', 'frase', 'controllato'):
        if not f.get(k):
            errori.append(f"{f.get('id')}: manca {k}")
    if f['id'] in ids:
        errori.append(f"{f['id']}: doppione")
    ids.add(f['id'])
numeri = [g['n'] for g in d['glossario']]
if numeri != list(range(1, 59)):
    errori.append('il glossario deve avere le voci da 1 a 58 in ordine')
if errori:
    sys.exit('\n'.join(errori))


def normale(t):
    t = unicodedata.normalize('NFKD', html.unescape(t)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', t)


if '--verifica' in sys.argv:
    mancanti = 0
    for f in d['fonti']:
        req = urllib.request.Request(f['url'], headers={'User-Agent': 'PolpoCivico/1.0 (strumenti civici)'})
        try:
            pagina = urllib.request.urlopen(req, timeout=60).read().decode('utf-8', 'ignore')
        except Exception as e:  # noqa: BLE001
            print(f"{f['id']}: non letta ({e})")
            mancanti += 1
            time.sleep(1)
            continue
        testo = normale(re.sub(r'<[^>]+>', ' ', pagina))
        ok = normale(f['frase']).strip() in testo
        print(f"{f['id']}: {'ok' if ok else 'FRASE NON TROVATA: rileggere a mano'}")
        mancanti += 0 if ok else 1
        time.sleep(1)
    sys.exit(1 if mancanti else 0)

dati = {
    'verificato': d['verificato_il'],
    'fonti': {f['id']: {'titolo': f['titolo'], 'url': f['url']} for f in d['fonti']},
    'glossario': d['glossario'],
}
out = ('// Fonti verificate per «Che permesso serve per i lavori». File generato da\n'
       '// scripts/permessi-edilizi-dati.py da permessi-edilizi/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(CARTELLA, 'src', 'dati'), exist_ok=True)
open(os.path.join(CARTELLA, 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(dati['fonti']), 'fonti,', len(dati['glossario']), 'voci del glossario')
