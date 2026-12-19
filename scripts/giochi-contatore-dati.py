#!/usr/bin/env python3
"""«Non far saltare il contatore»: i prezzi del gioco, scritti in giochi/contatore/src/prezzi.js.

Da dove vengono:
- prezzo dell'energia nelle tre fasce: mediana delle offerte del mercato libero a prezzo fisso con tre prezzi diversi
  per F1, F2 e F3, dai dati aperti del Portale Offerte (ARERA e Acquirente Unico) già preparati per lo strumento
  bollette/ (bollette/dati/luce.json);
- dispacciamento, rete e oneri di sistema, e i prezzi F1 e F23 della maggior tutela: tabella ARERA «Condizioni
  economiche per i clienti del Servizio di maggior tutela», foglio del trimestre, scaricata in
  ~/dati-civici/giochi-contatore/E2026.xlsx da https://www.arera.it/fileadmin//area_operatori/prezzi_e_tariffe/E2026-smt.xlsx
  (www.arera.it, robots.txt: Allow /, letto il 19/12/2026 con User-Agent «PolpoCivico/1.0 (strumenti civici)»);
- accisa: bollette/src/dati/parametri.js (d.lgs. 504/1995), dovuta nelle case di residenza sui kWh oltre i primi 150 al mese;
- IVA 10% (DPR 633/1972, tabella A, parte III, n. 103).

Uso: python3 -I -B scripts/giochi-contatore-dati.py
"""
import json
import os
import statistics

import openpyxl

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = os.path.expanduser('~/dati-civici/giochi-contatore/E2026.xlsx')
FOGLIO, TRIMESTRE = 'ott-dic 2026', 'ottobre-dicembre 2026'
ACCISA, IVA = 0.0227, 0.10


def tre_fasce():
    """I prezzi (F1, F2, F3) delle offerte a prezzo fisso che li hanno davvero diversi, senza scaglioni né periodi."""
    dati = json.load(open(os.path.join(REPO, 'bollette', 'dati', 'luce.json'), encoding='utf-8'))
    prezzi = []
    for o in dati['offerte']:
        if o['t'] != 'F' or o['f'] != '03':
            continue
        per = {}
        for macro, _, intervalli in (c[:3] for c in o['comp']):
            if macro == '04':
                for iv in intervalli:
                    if iv[0] == '03' and all(x is None for x in iv[3:]):
                        per.setdefault(iv[1], []).append(iv[2])
        if all(len(per.get(k, [])) == 1 for k in ('01', '02', '03')):
            t = tuple(per[k][0] for k in ('01', '02', '03'))
            if len(set(t)) > 1 and all(0.05 < x < 0.6 for x in t):  # fuori i prezzi scritti con l'unità sbagliata
                prezzi.append(t)
    return dati['aggiornato'], prezzi


def arera():
    foglio = openpyxl.load_workbook(XLSX, data_only=True)[FOGLIO]
    for riga in foglio.iter_rows(values_only=True):
        v = [x for x in riga if x is not None]
        if v and str(v[0]).startswith('Quota energia'):
            # PE mono, F1, F23; PD; PPE; materia energia mono, F1, F23; σ3, UC3, UC6, rete; ASOS, ARIM, oneri; totale
            n = [x for x in v if isinstance(x, (int, float))]
            return {'pd': n[3], 'tutela_f1': n[6], 'tutela_f23': n[7], 'rete': n[11], 'oneri': n[14]}
    raise SystemExit('tabella ARERA: riga «Quota energia» non trovata')


def main():
    data, offerte = tre_fasce()
    a = arera()
    r = lambda x, c=4: round(x, c)
    energia = [r(statistics.median(t[i] for t in offerte)) for i in range(3)]
    altro = a['pd'] + a['rete'] + a['oneri'] + ACCISA
    tutto = [r((e + altro) * (1 + IVA)) for e in energia]
    esce = {
        'offerte': len(offerte), 'data_offerte': data, 'trimestre': TRIMESTRE,
        'energia': dict(zip(('F1', 'F2', 'F3'), energia)), 'dispacciamento': r(a['pd'], 5), 'rete': r(a['rete'], 5),
        'oneri': r(a['oneri'], 6), 'accisa': ACCISA, 'iva': IVA, 'kwh': dict(zip(('F1', 'F2', 'F3'), tutto)),
        'tutela': {'F1': r(a['tutela_f1'], 5), 'F23': r(a['tutela_f23'], 5)},
    }
    with open(os.path.join(REPO, 'giochi', 'contatore', 'src', 'prezzi.js'), 'w', encoding='utf-8') as f:
        f.write('// Generato da scripts/giochi-contatore-dati.py: non modificare a mano. Euro per kWh.\nexport const PREZZI = '
                + json.dumps(esce, ensure_ascii=False, indent=1) + ';\n')
    print(esce)


if __name__ == '__main__':
    main()
