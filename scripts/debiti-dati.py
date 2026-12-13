#!/usr/bin/env python3
"""Troppi debiti: come uscirne. I dati dello strumento, rilanciabile.

Uso: python3 -I -B scripts/debiti-dati.py

Non scarica niente: legge i file già scaricati in ~/dati-civici/debiti/ (fuori dal repository) e
scrive quattro moduli dentro debiti/.

1. Le norme verificate (debiti/dati/fonti.json, lette a mano su Normattiva, Banca d'Italia, INPS
   ed EUR-Lex il 13/12/2026) diventano debiti/src/dati/fonti.js.

2. I tassi soglia dell'usura (legge 108/1996, art. 2) diventano debiti/src/dati/tassi.js:
   - dal 1° gennaio 2018 al 30 settembre 2025: Banca d'Italia, «TEGM_serie_storica.zip»
     (https://www.bancaditalia.it/compiti/vigilanza/compiti-vigilanza/tegm/TEGM_serie_storica.zip),
     scaricato il 13/12/2026 in ~/dati-civici/debiti/tegm/ (nel file il terzo trimestre 2020 finisce
     «01/09/2020»: si corregge con l'ultimo giorno del trimestre, 30/09/2020);
   - dal 1° ottobre al 31 dicembre 2026 (la tabella in vigore il 13/12/2026): comunicato stampa della
     Banca d'Italia del 30/9/2026, ~/dati-civici/debiti/norme/cs-usura-30.09.2026.pdf, letto con pdftotext;
   - i trimestri da ottobre 2025 a settembre 2026 non sono nella serie storica pubblicata: restano
     scoperti e lo strumento chiede di guardare il decreto del trimestre (affisso in ogni banca).
   Quando esce il comunicato per il primo trimestre 2027 (fine dicembre 2026): scaricalo in
   ~/dati-civici/debiti/norme/, aggiungilo a COMUNICATI qui sotto e rilancia.
   robots.txt di www.bancaditalia.it (letto il 13/12/2026): consentite le pagine e i file usati,
   Crawl-delay 5 (rispettato), nessun divieto per gli agenti di intelligenza artificiale.

3. Il tribunale competente per ogni Comune (art. 27, comma 2, del Codice della crisi: il circondario
   dove la persona ha il centro degli interessi, cioè di regola la residenza) diventa
   debiti/src/dati/tribunali.js. I dati vengono dalla «Giustizia Map» del Ministero della Giustizia,
   già letti per lo strumento «Amministratore di sostegno»: qui si rileggono dal suo modulo
   amministratore-sostegno/src/dati/tribunali.js (solo lettura) e si tengono solo i campi utili.

4. L'elenco dei Comuni per la ricerca (debiti/dati/comuni.json) viene da per-te/dati/comuni.json (ISTAT).

Registro degli OCC: il registro del Ministero della Giustizia (crisisovraindebitamento.giustizia.it)
il 13/12/2026 non risponde alle richieste automatiche (connessione senza risposta, anche per il
robots.txt): non è stato letto. Lo strumento indica il tribunale del circondario e rimanda al registro.
"""
import json
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/debiti')
OUT = os.path.join(REPO, 'debiti')
CSV = os.path.join(GREZZI, 'tegm', 'serie storica tegm.csv')
COMUNICATI = [
    # (file, dal, al, titolo, url)
    ('cs-ril-trim-antiusura-30.09.2025.pdf', '2025-10-01', '2025-12-31',
     "Banca d'Italia, comunicato del 30/9/2025: tassi soglia validi dal 1° ottobre al 31 dicembre 2025",
     'https://www.bancaditalia.it/media/comunicati/documenti/2025-02/cs-ril-trim-antiusura-30.09.2025.pdf'),
    ('cs-ril-trim-antiusura-30.12.2025.pdf', '2026-01-01', '2026-03-31',
     "Banca d'Italia, comunicato del 30/12/2025: tassi soglia validi dal 1° gennaio al 31 marzo 2026",
     'https://www.bancaditalia.it/media/comunicati/documenti/2025-02/cs-ril-trim-antiusura-30.12.2025.pdf'),
    ('cs-ril-trim-antiusura-31.03.2026.pdf', '2026-04-01', '2026-06-30',
     "Banca d'Italia, comunicato del 31/3/2026: tassi soglia validi dal 1° aprile al 30 giugno 2026",
     'https://www.bancaditalia.it/media/comunicati/documenti/2026-01/cs-ril-trim-antiusura-31.03.2026.pdf'),
    ('cs-ril-trim-antiusura-26.06.2026.pdf', '2026-07-01', '2026-09-30',
     "Banca d'Italia, comunicato del 26/6/2026: tassi soglia validi dal 1° luglio al 30 settembre 2026",
     'https://www.bancaditalia.it/media/comunicati/documenti/2026-01/cs-ril-trim-antiusura-26.06.2026.pdf'),
    ('cs-usura-30.09.2026.pdf', '2026-10-01', '2026-12-31',
     "Banca d'Italia, comunicato del 30/9/2026: tassi soglia validi dal 1° ottobre al 31 dicembre 2026",
     'https://www.bancaditalia.it/media/comunicati/documenti/2026-02/cs-rilevazione-trim-antiusura-30.09.2026.pdf'),
]
SERIE = {
    'titolo': "Banca d'Italia, serie storica dei TEGM e dei tassi soglia (dal 1997)",
    'url': 'https://www.bancaditalia.it/compiti/vigilanza/compiti-vigilanza/tegm/index.html',
}

# categoria del decreto → chiave usata dallo strumento (le prime parole bastano a riconoscerla)
CATEGORIE = [
    ('fido', r'aperture di credito'),
    ('scoperto', r'scoperti senza'),
    ('anticipi', r'anticipi'),
    ('personale', r'credito personale'),
    ('finalizzato', r'credito finalizzato'),
    ('factoring', r'factoring'),
    ('leasing_imm_fisso', r'leasing immobiliare a tasso fisso'),
    ('leasing_imm_var', r'leasing immobiliare a tasso variabile'),
    ('leasing_auto', r'leasing (autoveicoli|aeronavale)'),
    ('leasing_strum', r'leasing strumentale'),
    ('mutuo_fisso', r'mutui (con garanzia )?ipotecari[a ].*fisso|mutui ipotecari a tasso fisso'),
    ('mutuo_var', r'mutui (con garanzia )?ipotecari[a ].*variabile|mutui ipotecari a tasso variabile'),
    ('quinto', r'cessione del quinto'),
    ('revolving', r'revolving'),
    ('carte', r'carte di credito'),
    ('altri', r'altri finanziamenti'),
]


def chiave(nome):
    n = nome.lower()
    for k, rx in CATEGORIE:
        if re.search(rx, n):
            return k
    return None


def classe(testo):
    """«fino a 5.000» → [0, 5000]; «oltre 5.000» → [5000, null]; «da 50.000 a 200.000» → [50000, 200000]."""
    t = testo.lower().replace('euro', '').strip()
    num = lambda s: int(s.replace('.', ''))
    if 'intera' in t:
        return [0, None]
    m = re.match(r'fino a ([\d.]+)', t)
    if m:
        return [0, num(m.group(1))]
    m = re.match(r'oltre ([\d.]+)', t)
    if m:
        return [num(m.group(1)), None]
    m = re.match(r'da ([\d.]+) a ([\d.]+)', t)
    if m:
        return [num(m.group(1)), num(m.group(2))]
    raise ValueError(testo)


def gma(s):
    g, m, a = s.split('/')
    return f'{a}-{m}-{g}'


def dalla_serie():
    trimestri = {}
    righe = open(CSV, encoding='latin-1').read().splitlines()[1:]
    for r in righe:
        c = r.split(';')
        if len(c) < 6 or int(c[0][6:10]) < 2018:
            continue
        k = chiave(c[2])
        if not k:
            sys.exit(f'categoria sconosciuta: {c[2]}')
        dal, al = gma(c[0]), gma(c[1])
        # Nella serie della Banca d'Italia il terzo trimestre 2020 finisce «01/09/2020»: i decreti valgono
        # per trimestri interi (legge 108/1996, art. 2), quindi la fine è l'ultimo giorno del trimestre.
        fine = {'03': '31', '06': '30', '09': '30', '12': '31'}
        m = f"{int(dal[5:7]) + 2:02d}"
        if al != f'{dal[:4]}-{m}-{fine[m]}':
            al = f'{dal[:4]}-{m}-{fine[m]}'
        t = trimestri.setdefault(dal, {'dal': dal, 'al': al, 'fonte': SERIE, 'righe': []})
        t['righe'].append([k, *classe(c[3]), float(c[4].replace(',', '.')), float(c[5].replace(',', '.'))])
    return list(trimestri.values())


def dal_comunicato(file, dal, al, titolo, url):
    testo = subprocess.run(['pdftotext', '-layout', os.path.join(GREZZI, 'norme', file), '-'], capture_output=True, text=True, check=True).stdout
    testo = testo[testo.index('CATEGORIA DI OPERAZIONI'):testo.index('Compenso di mediazione')]
    # Nel PDF il nome della categoria sta sulla riga dei numeri o tra le righe delle sue classi:
    # si leggono a parte i numeri (in ordine) e i nomi (in ordine), poi si accoppiano per gruppi.
    # Un gruppo comincia con «fino a» o «intera distribuzione».
    # Nei comunicati del 2025 alcuni nomi vanno a capo («Mutui ... a tasso» / «fisso»): se una riga da
    # sola non basta, si prova unita all'ultima riga di testo letta.
    gruppi, nomi, prima = [], [], ''
    for linea in testo.splitlines():
        m = re.match(r'^\s*(.*?)\s{2,}(fino a [\d.]+|oltre [\d.]+|da [\d.]+ a [\d.]+|intera distribuzione)\s+(\d+,\d+)\s+(\d+,\d+)\s*$', linea)
        resto = m.group(1) if m else linea
        k = chiave(resto) or (chiave(f'{prima} {resto.strip()}') if resto.strip() else None)
        if resto.strip():
            prima = resto.strip()
        if k and (not nomi or nomi[-1] != k):
            nomi.append(k)
        if m:
            cl = m.group(2)
            if cl.startswith(('fino', 'intera')):
                gruppi.append([])
            gruppi[-1].append((cl, m.group(3), m.group(4)))
    if len(nomi) != len(gruppi):
        sys.exit(f'comunicato {file}: {len(nomi)} categorie e {len(gruppi)} gruppi di numeri')
    out = []
    for k, g in zip(nomi, gruppi):
        for cl, tegm, soglia in g:
            out.append([k, *classe(cl), float(tegm.replace(',', '.')), float(soglia.replace(',', '.'))])
    return {'dal': dal, 'al': al, 'fonte': {'titolo': titolo, 'url': url}, 'righe': out}


def controlla_trimestre(t):
    chiavi = {r[0] for r in t['righe']}
    mancano = {k for k, _ in CATEGORIE} - chiavi
    if mancano:
        sys.exit(f"trimestre {t['dal']}: mancano {sorted(mancano)}")
    for k, lo, hi, tegm, soglia in t['righe']:
        attesa = min(tegm * 1.25 + 4, tegm + 8)  # legge 108/1996, art. 2, comma 4
        if abs(attesa - soglia) > 0.011:
            sys.exit(f"trimestre {t['dal']} {k}: soglia {soglia} diversa dal calcolo {attesa:.4f}")


def scrivi(percorso, intestazione, dati):
    os.makedirs(os.path.dirname(percorso), exist_ok=True)
    open(percorso, 'w', encoding='utf-8').write(intestazione + f'export default {json.dumps(dati, ensure_ascii=False, separators=(",", ":"))};\n')


def main():
    # 1. norme
    d = json.load(open(os.path.join(OUT, 'dati', 'fonti.json'), encoding='utf-8'))
    regole, errori = {}, []
    for r in d['regole']:
        if r['id'] in regole:
            errori.append(f"{r['id']}: doppione")
        if not r.get('norma', {}).get('url', '').startswith('https://'):
            errori.append(f"{r['id']}: norma senza indirizzo")
        regole[r['id']] = {k: v for k, v in r.items() if k not in ('id', 'note')}
    if errori:
        sys.exit('\n'.join(errori))
    fonti = {'verificato': d['verificato_il'], 'regole': regole, 'valori': d['valori']}
    os.makedirs(os.path.join(OUT, 'src', 'dati'), exist_ok=True)
    open(os.path.join(OUT, 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(
        '// Fonti verificate per «Troppi debiti: come uscirne». File generato da\n'
        '// scripts/debiti-dati.py da debiti/dati/fonti.json: non modificarlo a mano.\n\n'
        f'export default {json.dumps(fonti, ensure_ascii=False, indent=1)};\n')

    # 2. tassi soglia
    trimestri = dalla_serie() + [dal_comunicato(*c) for c in COMUNICATI]
    for t in trimestri:
        controlla_trimestre(t)
    trimestri.sort(key=lambda t: t['dal'])
    scrivi(os.path.join(OUT, 'src', 'dati', 'tassi.js'),
           '// Tassi soglia dell\'usura per trimestre (legge 108/1996, art. 2). Righe: [categoria, da euro, fino a euro\n'
           '// (null = senza limite), TEGM, tasso soglia]. Generato da scripts/debiti-dati.py: non modificarlo a mano.\n\n',
           {'letto': '2026-12-13', 'trimestri': trimestri})

    # 3. tribunali per Comune (dalla Giustizia Map, già letta per amministratore-sostegno)
    t = open(os.path.join(REPO, 'amministratore-sostegno', 'src', 'dati', 'tribunali.js'), encoding='utf-8').read()
    trib = json.loads(t[t.index('export default ') + len('export default '):].rstrip().rstrip(';'))
    campi = ('nome', 'citta', 'indirizzo', 'cap', 'pec', 'email', 'telefono', 'sito')
    scrivi(os.path.join(OUT, 'src', 'dati', 'tribunali.js'),
           '// Il tribunale del circondario per ogni Comune (codice ISTAT → indice in «tribunali»), dalla Giustizia Map\n'
           '// del Ministero della Giustizia. Generato da scripts/debiti-dati.py: non modificarlo a mano.\n\n',
           {'fonte': trib['fonte'], 'url': trib['url'], 'letto': trib['letto'],
            'tribunali': [{k: x.get(k, '') for k in campi} for x in trib['tribunali']], 'comuni': trib['comuni']})

    # 4. Comuni per la ricerca
    pt = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))
    comuni = {'fonte': 'ISTAT, elenco dei Comuni (CC BY 4.0)', 'regioni': pt['regioni'], 'comuni': [c[:3] for c in pt['comuni']]}
    json.dump(comuni, open(os.path.join(OUT, 'dati', 'comuni.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    senza = [c[0] for c in comuni['comuni'] if c[0] not in trib['comuni']]
    print(f"{len(regole)} regole verificate il {fonti['verificato']}; {len(trimestri)} trimestri di tassi soglia "
          f"({trimestri[0]['dal']} → {trimestri[-1]['al']}); {len(trib['tribunali'])} tribunali, "
          f"{len(trib['comuni'])} Comuni con tribunale, {len(senza)} senza")


if __name__ == '__main__':
    main()
