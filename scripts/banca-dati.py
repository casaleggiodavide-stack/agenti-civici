#!/usr/bin/env python3
"""Problemi con la banca. Dalle fonti verificate (banca/dati/fonti.json) al modulo
banca/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/banca-dati.py

Le norme sono state lette a mano il giorno indicato in «verificato_il» (Normattiva,
Banca d'Italia, Arbitro Bancario Finanziario, Consap, Garante privacy; copie dei testi in
~/dati-civici/banca/norme/, fuori dal repository). Quando cambia una norma, o esce il
decreto trimestrale dei tassi soglia dell'usura, si aggiorna fonti.json e si rilancia
questo script: nessun'altra fonte viene letta.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'banca', 'dati', 'fonti.json'), encoding='utf-8'))
NUMERICI = ('giorni', 'giorni_lavorativi', 'giorni_lavorativi_max', 'mesi', 'anni', 'euro', 'euro_sofferenze',
            'euro_mutuo', 'euro_isee', 'mesi_max', 'giorni_ritardo', 'percento_mese', 'mesi_breve', 'mesi_lungo', 'mesi_non_pagato')
regole = {}
errori = []
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: id ripetuto")
    if not (r.get('norma') or {}).get('url') or not r['norma'].get('titolo'):
        errori.append(f"{r['id']}: norma senza titolo o url")
    regole[r['id']] = {k: r[k] for k in ('testo', 'norma', *NUMERICI) if k in r}
tassi = []
for t in d['tassi_soglia']:
    if not (t['dal'] <= t['al']) or not isinstance(t['massimo'], (int, float)):
        errori.append(f"tasso soglia {t}: date o valore non validi")
    tassi.append({k: t[k] for k in ('dal', 'al', 'massimo', 'categoria', 'norma')})
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'regole': regole, 'tassi_soglia': sorted(tassi, key=lambda t: t['dal'])}
out = ('// Fonti verificate per «Problemi con la banca». File generato da\n'
       '// scripts/banca-dati.py da banca/dati/fonti.json: non modificarlo a mano.\n\n'
       f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
os.makedirs(os.path.join(REPO, 'banca', 'src', 'dati'), exist_ok=True)
open(os.path.join(REPO, 'banca', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(len(regole), 'regole,', len(tassi), 'trimestri di tassi soglia')
