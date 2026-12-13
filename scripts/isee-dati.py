#!/usr/bin/env python3
"""Il mio ISEE: stima e cosa cambia. Prepara i dati dello strumento.

Uso:
  python3 -I -B scripts/isee-dati.py             rigenera isee/src/dati/fonti.js e isee/src/dati/capoluoghi.js
  python3 -I -B scripts/isee-dati.py --scarica   rilegge prima su Normattiva gli articoli citati e stampa,
                                                 per ognuno, la data «Testo in vigore dal»

1. Norme: isee/dati/fonti.json contiene ogni regola con il testo semplice, i numeri (soglie,
   franchigie, parametri della scala) e la norma con l'indirizzo Normattiva o INPS. Le norme sono
   state lette sul testo vigente di Normattiva (robots.txt: «Allow: /», vietate solo /ricerca/ e
   /mfr/ricerca/) il giorno indicato in «verificato_il»; copia dei testi in ~/dati-civici/isee/norme/
   (fuori dal repository). Quando cambia una norma si aggiorna fonti.json e si rilancia lo script.
   Con --scarica gli articoli vengono riletti (una richiesta per volta, 1,5 secondi di pausa,
   User-Agent PolpoCivico/1.0) e lo script stampa la data di vigore: se è più recente di
   «verificato_il» la regola va ricontrollata a mano.
2. Capoluoghi delle città metropolitane (franchigia della casa a 120.000 euro nell'ISEE per
   prestazioni familiari, legge 199/2025, art. 1, comma 208): i nomi sono quelli elencati
   dall'INPS nel messaggio n. 102 del 12/1/2026; i codici ISTAT si prendono dall'elenco dei Comuni
   di per-te/dati/comuni.json, così restano allineati al resto del sito.
"""
import html
import json
import os
import re
import subprocess
import sys
import time

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/isee/norme')
UA = 'PolpoCivico/1.0 (strumenti civici)'

# Nomi come nel messaggio INPS 102/2026 -> nome nell'elenco ISTAT
CAPOLUOGHI = {
    'Bari': 'Bari', 'Bologna': 'Bologna', 'Cagliari': 'Cagliari', 'Catania': 'Catania', 'Firenze': 'Firenze',
    'Genova': 'Genova', 'Messina': 'Messina', 'Milano': 'Milano', 'Napoli': 'Napoli', 'Palermo': 'Palermo',
    'Reggio Calabria': 'Reggio di Calabria', 'Roma': 'Roma', 'Sassari': 'Sassari', 'Torino': 'Torino', 'Venezia': 'Venezia',
}


def testo(h):
    h = re.sub(r'<script.*?</script>|<style.*?</style>', '', h, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h)))


def scarica(fonti):
    """Rilegge le pagine Normattiva citate e stampa la data di vigore di ciascuna."""
    os.makedirs(GREZZI, exist_ok=True)
    visti = set()
    for r in fonti['regole']:
        for f in [r['norma']] + r.get('altre', []):
            url = f['url']
            if 'normattiva.it' not in url or url in visti:
                continue
            visti.add(url)
            nome = re.sub(r'[^0-9a-z]+', '_', url.split('?')[-1].lower())[:90] + '.html'
            out = subprocess.run(['curl', '-s', '-L', '-m', '60', '-A', UA, url], capture_output=True, text=True, errors='ignore').stdout
            open(os.path.join(GREZZI, nome), 'w', encoding='utf-8').write(out)
            vigore = re.findall(r'Testo in vigore dal:\s*([0-9-]+)', testo(out))
            print(f'{r["id"]:22} {f["titolo"][:60]:60} in vigore dal {vigore[0] if vigore else "?"}')
            time.sleep(1.5)


def main():
    fonti = json.load(open(os.path.join(REPO, 'isee', 'dati', 'fonti.json'), encoding='utf-8'))
    if '--scarica' in sys.argv:
        scarica(fonti)

    uscita = {
        'verificato': fonti['verificato_il'],
        'regole': {r['id']: {k: r[k] for k in ('testo', 'numeri', 'norma', 'altre') if k in r} for r in fonti['regole']},
        'rimandi': {r['id']: {'titolo': r['titolo'], 'url': r['url']} for r in fonti['rimandi']},
    }
    os.makedirs(os.path.join(REPO, 'isee', 'src', 'dati'), exist_ok=True)
    with open(os.path.join(REPO, 'isee', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8') as f:
        f.write('// Fonti verificate per «Il mio ISEE». File generato da scripts/isee-dati.py\n')
        f.write('// da isee/dati/fonti.json: non modificarlo a mano.\n\n')
        f.write('export default ' + json.dumps(uscita, ensure_ascii=False, indent=1) + ';\n')

    comuni = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))['comuni']
    per_nome = {}
    for c in comuni:
        per_nome.setdefault(c[1], []).append(c)
    elenco = []
    for inps, istat_nome in CAPOLUOGHI.items():
        trovati = per_nome.get(istat_nome, [])
        if len(trovati) != 1:
            sys.exit(f'capoluogo {inps}: {len(trovati)} Comuni con il nome «{istat_nome}» in per-te/dati/comuni.json')
        istat, _, sigla = trovati[0][:3]
        elenco.append([istat, inps, sigla])
    with open(os.path.join(REPO, 'isee', 'src', 'dati', 'capoluoghi.js'), 'w', encoding='utf-8') as f:
        f.write('// Comuni capoluogo delle città metropolitane (legge 199/2025, art. 1, comma 208; elenco del\n')
        f.write('// messaggio INPS n. 102 del 12/1/2026). Codici ISTAT da per-te/dati/comuni.json.\n')
        f.write('// File generato da scripts/isee-dati.py: non modificarlo a mano.\n\n')
        f.write('export default ' + json.dumps(elenco, ensure_ascii=False) + ';\n')
    print('isee: fonti', len(uscita['regole']), 'regole; capoluoghi', len(elenco))


if __name__ == '__main__':
    main()
