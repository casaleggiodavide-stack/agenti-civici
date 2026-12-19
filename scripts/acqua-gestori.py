#!/usr/bin/env python3
"""I gestori dell'acquedotto registrati in ogni provincia: «Ricerca operatori» di ARERA
(https://www.arera.it/area-operatori/ricerca-operatori, robots.txt: Allow /, letto il 19/12/2026).

Una richiesta per provincia, più le pagine successive dove gli operatori sono più di dieci (circa 250 in tutto),
una alla volta, con una pausa di 1,5 secondi.
NON chiede Comune per Comune (servirebbero 7.900 richieste): per quello la pagina rimanda alla ricerca di ARERA
già compilata. Riprende da dove si era fermato; le risposte stanno in ~/dati-civici/acqua/gestori-province.json.
Dati ARERA riusabili con licenza CC BY-SA 4.0 (https://www.arera.it/termini-e-condizioni-uso-del-sito).

Uso: python3 -I -B scripts/acqua-gestori.py
"""
import html
import json
import os
import re
import time
import urllib.parse
import urllib.request

CASA = os.path.expanduser('~/dati-civici')
USCITA = os.path.join(CASA, 'acqua', 'gestori-province.json')
PAGINA = 'https://www.arera.it/area-operatori/ricerca-operatori'
UA = {'User-Agent': 'PolpoCivico/1.0 (strumenti civici)'}


def operatori(regione, provincia, pagina=1):
    q = urllib.parse.urlencode({'territorio_ck': 'acqua_acquedotto_distribuzione', 'tiporicerca': 'PER_TERRITORIO', 'RA_comuni': '',
                                'cercaPerComuneComboRegione': regione, 'Ricercaoperatori_Province': provincia, **({'pagina': pagina} if pagina > 1 else {})})
    with urllib.request.urlopen(urllib.request.Request(f'{PAGINA}?{q}', headers=UA), timeout=90) as r:
        h = r.read().decode('utf-8', 'ignore')
    i = h.find('RicercaOperatori_RisultatiRicerca')
    if i < 0:
        raise RuntimeError(f'pagina inattesa per la provincia {provincia}')
    s = h[i:]
    n = int(re.search(r'(\d+) risultati', s).group(1))
    trovati = [{'piva': p, 'nome': html.unescape(re.sub(r'\s+', ' ', x)).strip()}
               for p, x in re.findall(r'OperatorePartitaIva=([0-9A-Za-z]+)">.*?<h3[^>]*>(.*?)</h3>', s, re.S)]
    return {'n': n, 'operatori': trovati}


def main():
    elenco = json.load(open(os.path.join(CASA, 'raccolta', 'arera-comuni.json'), encoding='utf-8'))['elenco']
    province = sorted({(c['regione'], c['provincia'], c['sigla']) for c in elenco})
    fatto = json.load(open(USCITA, encoding='utf-8')) if os.path.exists(USCITA) else {}
    for reg, prov, sigla in province:
        if prov not in fatto:
            fatto[prov] = {'regione': reg, 'sigla': sigla, **operatori(reg, prov)}
            time.sleep(1.5)
        g = fatto[prov]
        while len(g['operatori']) < g['n']:
            altri = operatori(reg, prov, pagina=len(g['operatori']) // 10 + 1)['operatori']
            nuovi = [o for o in altri if o not in g['operatori']]
            if not nuovi:
                raise RuntimeError(f'pagine incomplete per {sigla}')
            g['operatori'] += nuovi
            time.sleep(1.5)
        with open(USCITA, 'w', encoding='utf-8') as f:
            json.dump(fatto, f, ensure_ascii=False, indent=1)
        print(sigla, g['n'], len(g['operatori']), flush=True)


if __name__ == '__main__':
    main()
