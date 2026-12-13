#!/usr/bin/env python3
"""Fondare un'associazione: prepara i dati dello strumento associazione/.

Uso: python3 -I -B scripts/associazione-dati.py [--runts FILE.csv]

Scrive SOLO nella cartella associazione/:
  associazione/src/dati/fonti.js   dalle fonti verificate in associazione/dati/fonti.json
  associazione/src/dati/comuni.js  i Comuni (codice ISTAT, nome, sigla) con la Regione, la Prefettura
                                   della provincia (per il riconoscimento, D.P.R. 361/2000) e, se ci
                                   sono, gli enti iscritti al RUNTS per Comune e sezione.

Da dove vengono i dati (letti, non scaricati: sono già nel repository):
  per-te/dati/comuni.json                 Comuni e Regioni (ISTAT, CC BY 4.0)
  faccio-ricorso/src/dati/prefetture.js   Prefetture con PEC e indirizzo (IndicePA, CC BY 4.0)

Gli enti iscritti al RUNTS. Il Ministero del Lavoro pubblica il Registro su servizi.lavoro.gov.it
(ricerca enti) e i dati aperti su dati.lavoro.gov.it, ma il robots.txt di quei siti (letto il
13/12/2026) vieta l'accesso agli assistenti AI: questo script lo rilegge
ogni volta e NON scarica niente se il divieto c'è. In quel caso i conteggi restano vuoti e lo strumento
dice «serve un dato». Se una persona scarica a mano l'elenco degli enti (file CSV con almeno le colonne
del Comune e della sezione) può passarlo con --runts: lo script conta gli enti per Comune e sezione e
annota la data del file. Nessun dato di persone entra nel repository: solo i conteggi.

Rilanciabile: non tocca altri file. Dal 1/1/2027 cambiano alcune norme fiscali (testi unici): vedi
la nota in associazione/dati/fonti.json e ricontrolla le fonti prima di cambiare «verificato_il».
"""
import csv
import datetime
import json
import os
import re
import sys
import unicodedata
import urllib.request
import urllib.robotparser

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUI = os.path.join(REPO, 'associazione')
UA = 'PolpoCivico/1.0 (strumenti civici)'
# Agenti di cui rispettiamo i divieti: il nostro e quelli dell'azienda che fa l'assistente AI usato per scrivere lo script.
AGENTI = ['PolpoCivico', 'ClaudeBot', 'anthropic-ai', 'Claude-User', 'Claude-Web']
SITI_RUNTS = [('https://servizi.lavoro.gov.it', '/runts/it-it/Lista-enti'), ('https://dati.lavoro.gov.it', '/')]
SEZIONI = {'a': 'odv', 'b': 'aps', 'c': 'filantropici', 'd': 'imprese_sociali', 'e': 'reti', 'f': 'mutuo_soccorso', 'g': 'altri'}


def norm(s):
    s = unicodedata.normalize('NFD', str(s or '').lower())
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()


def scrivi_js(percorso, intestazione, dati):
    os.makedirs(os.path.dirname(percorso), exist_ok=True)
    with open(percorso, 'w', encoding='utf-8') as f:
        f.write(intestazione + '\n\nexport default ' + json.dumps(dati, ensure_ascii=False, separators=(',', ':')) + ';\n')


# ---------- 1. le fonti ----------

d = json.load(open(os.path.join(QUI, 'dati', 'fonti.json'), encoding='utf-8'))
regole = {}
for r in d['regole']:
    assert r['id'] not in regole, r['id']
    assert r['norma']['url'].startswith('https://'), r['id']
    if r.get('dal_2027'):
        assert r['dal_2027']['url'].startswith('https://'), r['id']
    regole[r['id']] = {k: v for k, v in r.items() if k != 'id'}
fonti = {'verificato': d['verificato_il'], 'regole': regole}
with open(os.path.join(QUI, 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8') as f:
    f.write("// Fonti verificate per «Fondare un'associazione». File generato da scripts/associazione-dati.py\n"
            '// da associazione/dati/fonti.json: non modificarlo a mano.\n\n'
            f'export default {json.dumps(fonti, ensure_ascii=False, indent=1)};\n')
print(len(regole), 'regole, verificate il', fonti['verificato'])

# ---------- 2. Comuni, Regioni, Prefetture ----------

c = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))
comuni = sorted(([r[0], r[1], r[2]] for r in c['comuni']), key=lambda x: x[0])
regioni = c['regioni']
sorgente = open(os.path.join(REPO, 'faccio-ricorso', 'src', 'dati', 'prefetture.js'), encoding='utf-8').read()
pref = json.loads(re.search(r'export const PREFETTURE = (\[.*?\]);', sorgente, re.S).group(1))
prefetture = {p['sigla']: [p['nome'], p.get('pec') or '', p.get('indirizzo') or ''] for p in pref}
agg_pref = re.search(r'AGGIORNATO = "([\d-]+)"', sorgente).group(1)
senza = sorted({s for _, _, s in comuni} - set(prefetture))
if senza:
    print('sigle senza Prefettura nell\'elenco:', ', '.join(senza))

# ---------- 3. gli enti iscritti al RUNTS (solo se permesso) ----------


def permesso(base, percorso):
    """True se il robots.txt del sito non vieta il percorso a nessuno degli AGENTI."""
    rp = urllib.robotparser.RobotFileParser()
    try:
        req = urllib.request.Request(base + '/robots.txt', headers={'User-Agent': UA})
        testo = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'replace')
    except Exception as e:  # senza robots.txt leggibile non si scarica
        print('robots.txt non leggibile:', base, e)
        return False
    rp.parse(testo.splitlines())
    return all(rp.can_fetch(a, base + percorso) for a in AGENTI)


def conta_csv(percorso):
    """Conta gli enti per Comune e sezione da un CSV scaricato a mano. Colonne cercate per nome."""
    per_nome = {}
    for istat, nome, sigla in comuni:
        per_nome.setdefault(norm(nome), []).append((istat, sigla))
    with open(percorso, encoding='utf-8-sig', newline='') as f:
        campione = f.read(4096)
        f.seek(0)
        lettore = csv.DictReader(f, dialect=csv.Sniffer().sniff(campione, delimiters=';,\t|'))
        col = {norm(k): k for k in lettore.fieldnames}
        trova = lambda *parole: next((v for k, v in col.items() if any(p in k for p in parole)), None)
        c_istat, c_comune = trova('istat'), trova('comune')
        c_prov, c_sez = trova('provincia', 'sigla'), trova('sezione')
        if not c_sez or not (c_istat or c_comune):
            sys.exit('Nel CSV mancano le colonne del Comune e della sezione: ' + ', '.join(lettore.fieldnames))
        conti, scartate = {}, 0
        for riga in lettore:
            istat = (riga.get(c_istat) or '').strip().zfill(6) if c_istat else ''
            if not istat:
                cand = per_nome.get(norm(riga.get(c_comune)), [])
                if c_prov and len(cand) > 1:
                    cand = [x for x in cand if x[1] == (riga.get(c_prov) or '').strip().upper()]
                istat = cand[0][0] if len(cand) == 1 else ''
            m = re.search(r'\b([a-g])\)?\b', norm(riga.get(c_sez)))
            sez = SEZIONI.get(m.group(1)) if m else None
            if not sez:
                t = norm(riga.get(c_sez))
                sez = 'odv' if 'volontariato' in t else 'aps' if 'promozione' in t else 'altri' if t else None
            if not istat or not sez:
                scartate += 1
                continue
            conti.setdefault(istat, {}).setdefault(sez, 0)
            conti[istat][sez] += 1
    print(len(conti), 'Comuni con enti;', scartate, 'righe non attribuite')
    data = datetime.date.fromtimestamp(os.path.getmtime(percorso)).isoformat()
    ordine = list(SEZIONI.values())
    return {'letto': data, 'sezioni': ordine, 'perComune': {k: [v.get(s, 0) for s in ordine] for k, v in sorted(conti.items())},
            'fonte': 'Ministero del Lavoro, Registro unico nazionale del Terzo settore (elenco degli enti scaricato a mano)'}


runts = None
motivo = ''
if '--runts' in sys.argv:
    runts = conta_csv(sys.argv[sys.argv.index('--runts') + 1])
else:
    vietati = [b for b, p in SITI_RUNTS if not permesso(b, p)]
    if vietati:
        motivo = ('Il Ministero del Lavoro pubblica gli enti iscritti al RUNTS, ma il robots.txt di ' + ' e '.join(x.replace('https://', '') for x in vietati)
                  + ' non permette la lettura automatica a questo strumento: i conteggi per Comune non ci sono.')
        print('RUNTS: lettura non permessa dal robots.txt di', ', '.join(vietati))
    else:
        motivo = 'Il robots.txt ora permette la lettura: manca ancora l\'indirizzo del file di dati aperti. Scaricalo e rilancia con --runts FILE.csv.'
        print('RUNTS: robots.txt permette la lettura; nessun file indicato')

dati = {
    'aggiornato': datetime.date.today().isoformat(),
    'fonti': {
        'comuni': 'ISTAT, elenco dei Comuni (CC BY 4.0), dall\'elenco del sito (per-te/dati/comuni.json)',
        'prefetture': f'IndicePA, Prefetture e Commissariati del Governo (CC BY 4.0), aggiornato il {agg_pref}',
        'runts': runts['fonte'] if runts else '',
    },
    'regioni': regioni,
    'prefetture': prefetture,
    'comuni': comuni,
    'runts': runts,
    'runts_motivo': motivo,
}
scrivi_js(os.path.join(QUI, 'src', 'dati', 'comuni.js'),
          "// Comuni, Regioni e Prefetture per «Fondare un'associazione». Generato da scripts/associazione-dati.py:\n// non modificare a mano.",
          dati)
print(len(comuni), 'Comuni;', len(prefetture), 'Prefetture;', 'RUNTS:', 'sì' if runts else 'no')
