#!/usr/bin/env python3
"""Iscrivere i figli a scuola e al nido. Prepara i dati dello strumento.

Uso: python3 -I -B scripts/iscrizioni-dati.py

1. Le fonti verificate (iscrizioni/dati/fonti.json: norme lette su Normattiva, circolare del Ministero
   sulle iscrizioni, circolare INPS sul bonus nido) diventano il modulo iscrizioni/src/dati/fonti.js
   usato dalle regole nel browser, nei test e nel server MCP. Lo script controlla che ogni regola
   abbia una norma con titolo e indirizzo e che nessuna norma sia citata senza essere nell'elenco.
2. L'elenco dei Comuni per la ricerca (iscrizioni/dati/comuni.json) viene da scuole/dati/comuni.json:
   codice ISTAT, nome, provincia, Regione e numero di scuole statali (anagrafe del Ministero, IODL 2.0).

Ogni anno, quando esce la circolare sulle iscrizioni (di solito a dicembre), si compila il blocco
«circolare» di fonti.json (protocollo, data, apertura, chiusura) e si rilancia questo script:
date, scadenze in calendario e testi cambiano da soli. Anche gli importi del bonus nido e le soglie
ISEE stanno solo nel blocco «valori».
"""
import json
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARTELLA = os.path.join(REPO, 'iscrizioni')


def scrivi(percorso, testo):
    os.makedirs(os.path.dirname(percorso), exist_ok=True)
    with open(percorso, 'w', encoding='utf-8') as f:
        f.write(testo)
    print(os.path.relpath(percorso, REPO), f'{len(testo.encode()) / 1024:.0f} KB')


def main():
    fonti = json.load(open(os.path.join(CARTELLA, 'dati', 'fonti.json'), encoding='utf-8'))
    errori = []
    for r in fonti['regole']:
        if not r.get('testo') or not r['norma'].get('titolo') or not r['norma'].get('url', '').startswith('https://'):
            errori.append(f"regola incompleta: {r.get('id')}")
    ids = [r['id'] for r in fonti['regole']]
    errori += [f'regola doppia: {i}' for i in set(ids) if ids.count(i) > 1]
    for k, data in (('apertura', fonti['circolare']), ('chiusura', fonti['circolare']), ('apertura', fonti['precedente'])):
        if data.get(k) and not re.fullmatch(r'\d{4}-\d\d-\d\d', data[k]):
            errori.append(f'data non valida: {k}')
    if errori:
        sys.exit('\n'.join(errori))
    corpo = {
        'verificato': fonti['verificato_il'], 'circolare': fonti['circolare'], 'precedente': fonti['precedente'], 'valori': fonti['valori'],
        'regole': {r['id']: {'testo': r['testo'], 'norma': r['norma']} for r in fonti['regole']},
    }
    scrivi(os.path.join(CARTELLA, 'src', 'dati', 'fonti.js'),
           '// Fonti verificate per «Iscrivere i figli a scuola e al nido».\n'
           '// File generato da scripts/iscrizioni-dati.py: non modificarlo a mano.\n\n'
           'export default ' + json.dumps(corpo, ensure_ascii=False, indent=1) + ';\n')

    scuole = json.load(open(os.path.join(REPO, 'scuole', 'dati', 'comuni.json'), encoding='utf-8'))
    righe = [[c[0], c[1], c[2], c[3], c[5]] for c in scuole['comuni']]
    scrivi(os.path.join(CARTELLA, 'dati', 'comuni.json'), json.dumps({
        'aggiornato': scuole['aggiornato'], 'fonte': 'Ministero dell\'Istruzione e del Merito, open data «Scuole», anagrafe delle scuole statali (IODL 2.0); elenco dei Comuni da ISTAT',
        'campi': ['istat', 'nome', 'sigla', 'regione', 'scuole_statali'], 'comuni': righe}, ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main()
