#!/usr/bin/env python3
"""Ditte e artigiani: lavori fatti male. Prepara le fonti dello strumento lavori-fatti-male/.

Uso: python3 -I -B scripts/lavori-fatti-male-dati.py

lavori-fatti-male/dati/fonti.json contiene le norme verificate a mano su Normattiva (data in
«verificato_il», metodo in «metodo»): termini in giorni, mesi e anni, soglie in euro, frazioni del prezzo.
Lo script controlla che ogni regola abbia testo, titolo e indirizzo ufficiale e scrive
lavori-fatti-male/src/dati/fonti.js, usato da regole, lettere e test. Nessuna richiesta in rete.

Per aggiornare una soglia: rileggi l'articolo su Normattiva, cambia il numero e il testo in
fonti.json, aggiorna «verificato_il», rilancia lo script e i test.
"""
import json
import os
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUI = os.path.join(REPO, 'lavori-fatti-male')
CAMPI = ('testo', 'giorni', 'giorni_visita', 'mesi', 'mesi_azione', 'mesi_in_piu', 'anni', 'anni_denuncia', 'anni_azione', 'frazione', 'euro', 'norma')


def main():
    d = json.load(open(os.path.join(QUI, 'dati', 'fonti.json'), encoding='utf-8'))
    errori, regole = [], {}
    for r in d['regole']:
        n = r.get('norma') or {}
        if r['id'] in regole:
            errori.append(f'{r["id"]}: doppione')
        if not r.get('testo') or not n.get('titolo') or not n.get('url', '').startswith('https://www.normattiva.it/'):
            errori.append(f'{r["id"]}: manca testo, titolo o indirizzo ufficiale')
        regole[r['id']] = {k: r[k] for k in CAMPI if k in r}
    if errori:
        sys.exit('\n'.join(errori))
    os.makedirs(os.path.join(QUI, 'src', 'dati'), exist_ok=True)
    with open(os.path.join(QUI, 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8') as f:
        f.write('// Fonti verificate per «Ditte e artigiani: lavori fatti male». File generato da\n'
                '// scripts/lavori-fatti-male-dati.py da lavori-fatti-male/dati/fonti.json: non modificarlo a mano.\n\n'
                f'export default {json.dumps({"verificato": d["verificato_il"], "regole": regole}, ensure_ascii=False, indent=1)};\n')
    print(len(regole), 'regole')


if __name__ == '__main__':
    main()
