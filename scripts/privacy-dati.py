#!/usr/bin/env python3
"""I miei dati personali. Dalle fonti verificate (privacy/dati/fonti.json) al modulo
privacy/src/dati/fonti.js che usano le regole nel browser, nei test e nel server MCP.

Uso: python3 -I -B scripts/privacy-dati.py

Le norme sono state lette a mano il giorno indicato in «verificato_il» (EUR-Lex per il
Regolamento UE 2016/679, Normattiva per il Codice privacy e le altre leggi italiane, pagine
del Garante privacy; copie dei testi in ~/dati-civici/privacy/norme/, robots.txt in
~/dati-civici/privacy/robots/, fuori dal repository; lo strumento di lettura è
~/dati-civici/privacy/leggi.py, una richiesta per volta con User-Agent dichiarato).
Quando cambia una norma si aggiorna fonti.json e si rilancia questo script: nessun'altra
fonte viene letta. Lo script controlla che ogni regola abbia testo, titolo e indirizzo
della norma e che gli indirizzi siano di siti ufficiali.
"""
import json, os, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(os.path.join(REPO, 'privacy', 'dati', 'fonti.json'), encoding='utf-8'))
NUMERICI = ('giorni', 'giorni_estero', 'mesi', 'mesi_proroga', 'mesi_stato', 'mesi_decisione', 'mesi_max', 'ore', 'ore_presa', 'ore_rimozione', 'ore_garante', 'anni')
UFFICIALI = ('https://eur-lex.europa.eu/', 'https://www.normattiva.it/', 'https://www.garanteprivacy.it/', 'https://servizi.gpdp.it/', 'https://reportcontent.google.com/', 'https://www.bing.com/')
regole, errori = {}, []
for r in d['regole']:
    if r['id'] in regole:
        errori.append(f"{r['id']}: id ripetuto")
    n = r.get('norma') or {}
    if not n.get('url') or not n.get('titolo'):
        errori.append(f"{r['id']}: norma senza titolo o url")
    for u in [n.get('url', ''), r.get('link', ''), r.get('link_bing', '')]:
        if u and not u.startswith(UFFICIALI):
            errori.append(f"{r['id']}: indirizzo non ufficiale {u}")
    if not r.get('testo'):
        errori.append(f"{r['id']}: manca il testo")
    regole[r['id']] = {k: r[k] for k in ('testo', 'norma', 'link', 'link_bing', *NUMERICI) if k in r}
if errori:
    sys.exit('\n'.join(errori))
dati = {'verificato': d['verificato_il'], 'stato_regolamento': d['stato_regolamento'], 'regole': regole}
out = ('// Fonti verificate per «I miei dati personali». File generato da\n'
       '// scripts/privacy-dati.py da privacy/dati/fonti.json: non modificarlo a mano.\n\n'
       'export default ' + json.dumps(dati, ensure_ascii=False, indent=1) + ';\n')
open(os.path.join(REPO, 'privacy', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(out)
print(f"privacy: {len(regole)} regole, verificate il {d['verificato_il']}")
