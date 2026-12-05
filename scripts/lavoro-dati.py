#!/usr/bin/env python3
"""Lavoro: i tuoi diritti. Prepara i dati dello strumento.

Uso:
  python3 -I -B scripts/lavoro-dati.py             rigenera lavoro/src/dati/fonti.js e lavoro/src/dati/itl.js
  python3 -I -B scripts/lavoro-dati.py --scarica   rilegge prima le pagine delle sedi dell'Ispettorato

1. Norme: lavoro/dati/fonti.json contiene ogni regola con il testo semplice, i numeri
   (giorni, mesi, mensilità) e la norma con l'indirizzo Normattiva. Le norme sono state lette
   sul testo vigente di Normattiva (robots.txt: «Allow: /») il giorno indicato in «verificato_il»;
   copia dei testi in ~/dati-civici/lavoro/norme/ (fuori dal repository). Quando cambia una norma
   si aggiorna fonti.json e si rilancia lo script.
2. Sedi dell'Ispettorato nazionale del lavoro (INL): elenco dalla mappa del sito
   https://www.ispettorato.gov.it/pt_sedi-sitemap.xml (robots.txt senza divieti, letto il 5/12/2026),
   una pagina per sede, una richiesta per volta con 1,2 secondi di pausa, User-Agent PolpoCivico/1.0.
   Da ogni pagina: nome, indirizzo, telefono, email, PEC. Le province servite si deducono dal nome
   della sede (es. «ITL Asti-Alessandria»): l'INL non opera in Sicilia e nelle Province autonome di
   Trento e Bolzano, dove la vigilanza è delle amministrazioni locali.
   Pagine scaricate in ~/dati-civici/lavoro/sedi/ (fuori dal repository).
"""
import html
import json
import os
import re
import subprocess
import sys
import time

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/lavoro/sedi')
UA = 'PolpoCivico/1.0 (strumenti civici)'
MAPPA = 'https://www.ispettorato.gov.it/pt_sedi-sitemap.xml'

# Province (sigla -> frammenti del nome della sede che le servono). Dove la sede copre più
# province il nome le elenca; per le province sarde istituite dopo il 2001 e per Monza, BAT e
# Aosta il frammento è quello della sede che le comprende.
PROVINCE = {
    'AG': None, 'CL': None, 'CT': None, 'EN': None, 'ME': None, 'PA': None, 'RG': None, 'SR': None, 'TP': None,
    'TN': None, 'BZ': None,
    'AL': ['alessandria'], 'AN': ['ancona'], 'AO': ['aosta'], 'AP': ['ascoli-piceno'], 'AQ': ['laquila'], 'AR': ['arezzo'],
    'AT': ['asti'], 'AV': ['avellino'], 'BA': ['bari'], 'BG': ['bergamo'], 'BI': ['biella'], 'BL': ['belluno'],
    'BN': ['benevento'], 'BO': ['bologna'], 'BR': ['brindisi'], 'BS': ['brescia'], 'BT': ['bari-bat'], 'CA': ['cagliari'],
    'CB': ['campobasso'], 'CE': ['caserta'], 'CH': ['chieti'], 'CN': ['cuneo'], 'CO': ['como'], 'CR': ['cremona'],
    'CS': ['cosenza'], 'CZ': ['catanzaro'], 'FC': ['forli-cesena'], 'FE': ['ferrara'], 'FG': ['foggia'], 'FI': ['firenze'],
    'FM': ['fermo'], 'FR': ['frosinone'], 'GE': ['genova'], 'GO': ['gorizia'], 'GR': ['grosseto'], 'IM': ['imperia'],
    'IS': ['isernia'], 'KR': ['crotone'], 'LC': ['lecco'], 'LE': ['lecce'], 'LI': ['livorno'], 'LO': ['lodi'],
    'LT': ['latina'], 'LU': ['lucca'], 'MB': ['milano'], 'MC': ['macerata'], 'MI': ['milano'], 'MN': ['mantova'],
    'MO': ['modena'], 'MS': ['massa-carrara'], 'MT': ['matera'], 'NA': ['napoli'], 'NO': ['novara'], 'NU': ['nuoro'],
    'OG': ['nuoro'], 'OR': ['oristano'], 'OT': ['sassari'], 'PC': ['piacenza'], 'PD': ['padova'], 'PE': ['pescara'],
    'PG': ['perugia'], 'PI': ['pisa'], 'PN': ['pordenone'], 'PO': ['prato'], 'PR': ['parma'], 'PT': ['pistoia'],
    'PU': ['pesaro-urbino'], 'PV': ['pavia'], 'PZ': ['potenza'], 'RA': ['ravenna'], 'RC': ['reggio-calabria'],
    'RE': ['reggio-emilia'], 'RI': ['rieti'], 'RM': ['roma'], 'RN': ['rimini'], 'RO': ['rovigo'], 'SA': ['salerno'],
    'SI': ['siena'], 'SO': ['sondrio'], 'SP': ['la-spezia'], 'SS': ['sassari'], 'SU': ['cagliari'], 'SV': ['savona'],
    'TA': ['taranto'], 'TE': ['teramo'], 'TO': ['torino'], 'TR': ['terni'], 'TS': ['trieste'], 'TV': ['treviso'],
    'UD': ['udine'], 'VA': ['varese'], 'VB': ['verbania'], 'VC': ['vercelli'], 'VE': ['venezia'], 'VI': ['vicenza'],
    'VR': ['verona'], 'VS': ['cagliari'], 'VT': ['viterbo'], 'VV': ['vibo-valentia'],
}
NOMI = {'AG': 'Agrigento', 'AL': 'Alessandria', 'AN': 'Ancona', 'AO': 'Aosta', 'AP': 'Ascoli Piceno', 'AQ': "L'Aquila", 'AR': 'Arezzo', 'AT': 'Asti', 'AV': 'Avellino', 'BA': 'Bari', 'BG': 'Bergamo', 'BI': 'Biella', 'BL': 'Belluno', 'BN': 'Benevento', 'BO': 'Bologna', 'BR': 'Brindisi', 'BS': 'Brescia', 'BT': 'Barletta-Andria-Trani', 'BZ': 'Bolzano', 'CA': 'Cagliari', 'CB': 'Campobasso', 'CE': 'Caserta', 'CH': 'Chieti', 'CL': 'Caltanissetta', 'CN': 'Cuneo', 'CO': 'Como', 'CR': 'Cremona', 'CS': 'Cosenza', 'CT': 'Catania', 'CZ': 'Catanzaro', 'EN': 'Enna', 'FC': 'Forlì-Cesena', 'FE': 'Ferrara', 'FG': 'Foggia', 'FI': 'Firenze', 'FM': 'Fermo', 'FR': 'Frosinone', 'GE': 'Genova', 'GO': 'Gorizia', 'GR': 'Grosseto', 'IM': 'Imperia', 'IS': 'Isernia', 'KR': 'Crotone', 'LC': 'Lecco', 'LE': 'Lecce', 'LI': 'Livorno', 'LO': 'Lodi', 'LT': 'Latina', 'LU': 'Lucca', 'MB': 'Monza e Brianza', 'MC': 'Macerata', 'ME': 'Messina', 'MI': 'Milano', 'MN': 'Mantova', 'MO': 'Modena', 'MS': 'Massa-Carrara', 'MT': 'Matera', 'NA': 'Napoli', 'NO': 'Novara', 'NU': 'Nuoro', 'OG': 'Ogliastra', 'OR': 'Oristano', 'OT': 'Olbia-Tempio', 'PA': 'Palermo', 'PC': 'Piacenza', 'PD': 'Padova', 'PE': 'Pescara', 'PG': 'Perugia', 'PI': 'Pisa', 'PN': 'Pordenone', 'PO': 'Prato', 'PR': 'Parma', 'PT': 'Pistoia', 'PU': 'Pesaro e Urbino', 'PV': 'Pavia', 'PZ': 'Potenza', 'RA': 'Ravenna', 'RC': 'Reggio Calabria', 'RE': 'Reggio Emilia', 'RG': 'Ragusa', 'RI': 'Rieti', 'RM': 'Roma', 'RN': 'Rimini', 'RO': 'Rovigo', 'SA': 'Salerno', 'SI': 'Siena', 'SO': 'Sondrio', 'SP': 'La Spezia', 'SR': 'Siracusa', 'SS': 'Sassari', 'SU': 'Sud Sardegna', 'SV': 'Savona', 'TA': 'Taranto', 'TE': 'Teramo', 'TN': 'Trento', 'TO': 'Torino', 'TP': 'Trapani', 'TR': 'Terni', 'TS': 'Trieste', 'TV': 'Treviso', 'UD': 'Udine', 'VA': 'Varese', 'VB': 'Verbano-Cusio-Ossola', 'VC': 'Vercelli', 'VE': 'Venezia', 'VI': 'Vicenza', 'VR': 'Verona', 'VS': 'Medio Campidano', 'VT': 'Viterbo', 'VV': 'Vibo Valentia'}
FUORI = {
    'Sicilia': 'In Sicilia la vigilanza sul lavoro è della Regione Siciliana (Ispettorati territoriali del lavoro regionali): l\'Ispettorato nazionale non ha sedi sull\'isola.',
    'Trento': 'In Provincia di Trento la vigilanza sul lavoro è della Provincia autonoma (Servizio lavoro).',
    'Bolzano': 'In Provincia di Bolzano la vigilanza sul lavoro è della Provincia autonoma (Ispettorato del lavoro provinciale).',
}


def scarica(url, dove):
    r = subprocess.run(['curl', '-s', '-L', '-m', '40', '-A', UA, url], capture_output=True, text=True, errors='ignore')
    open(dove, 'w', encoding='utf-8').write(r.stdout)
    time.sleep(1.2)
    return r.stdout


def testo(h):
    h = re.sub(r'<script.*?</script>|<style.*?</style>|<nav.*?</nav>|<header.*?</header>|<footer.*?</footer>', '', h, flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h)))


def sedi(rileggi):
    os.makedirs(GREZZI, exist_ok=True)
    mappa = os.path.join(GREZZI, 'sitemap.xml')
    if rileggi or not os.path.exists(mappa):
        scarica(MAPPA, mappa)
    url = re.findall(r'<loc>([^<]+/dettaglio-sede/[^<]+)</loc>', open(mappa, encoding='utf-8').read())
    out = []
    for u in url:
        slug = u.rstrip('/').split('/')[-1]
        f = os.path.join(GREZZI, slug + '.html')
        if rileggi or not os.path.exists(f):
            scarica(u, f)
        h = open(f, encoding='utf-8', errors='ignore').read()
        titolo = html.unescape((re.search(r'<title>([^<|]+)', h) or [None, ''])[1]).strip()
        t = testo(h)
        primo = lambda rx: (re.search(rx, t) or [None, None])[1]
        pec = primo(r'([\w.\-]+@pec\.ispettorato\.gov\.it)')
        if not titolo.startswith(('ITL', 'IAM')) or not pec:
            continue  # direzioni interregionali, avvisi, pagine senza recapiti
        agg = primo(r'Ultimo aggiornamento:\s*(\d{1,2} \w+ \d{4})')
        out.append({'id': slug, 'nome': titolo, 'url': u,
                    'indirizzo': (primo(r'(?:Indirizzo|Sede)\s*:\s*(.{5,120}?)\s*(?:Tel|Telefono)\s*:') or '').strip(),
                    'telefono': (primo(r'Tel\s*:\s*([\d][\d\s/.\-]{4,30}\d)') or '').strip(),
                    'email': primo(r'\b((?:ITL|IAM)\.[A-Za-z\-]+@ispettorato\.gov\.it)') or primo(r'((?:ITL|IAM)[\w.\-]*@ispettorato\.gov\.it)') or '', 'pec': pec, 'aggiornata': agg})
    return out


MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']


def data_it(s):
    m = re.match(r'(\d{1,2}) (\w+) (\d{4})', s or '')
    return f"{m[3]}-{MESI.index(m[2].lower()) + 1:02d}-{int(m[1]):02d}" if m and m[2].lower() in MESI else ''


def province(elenco):
    regioni = json.load(open(os.path.join(REPO, 'per-te', 'dati', 'comuni.json'), encoding='utf-8'))['regioni']
    mappa, dubbi = {}, []
    for sigla, regione in sorted(regioni.items()):
        fr = PROVINCE.get(sigla)
        if fr is None:
            mappa[sigla] = {'nome': NOMI[sigla], 'fuori': 'Sicilia' if regione == 'Sicilia' else ('Trento' if sigla == 'TN' else 'Bolzano')}
            continue
        cand = [s for s in elenco if any(x in s['id'] for x in fr)]
        if sigla in ('MI', 'MB'):
            cand = [s for s in cand if s['id'] == 'iam-milano']
        if not cand:
            dubbi.append(sigla)
            continue
        # due sedi per la stessa provincia (accorpamenti o divisioni recenti): vale la pagina
        # aggiornata più di recente
        cand.sort(key=lambda s: data_it(s.get('aggiornata')), reverse=True)
        mappa[sigla] = {'nome': NOMI[sigla], 'sede': cand[0]['id']}
        if len(cand) > 1:
            dubbi.append(f"{sigla}: {', '.join(c['id'] for c in cand)} (scelta {cand[0]['id']})")
    return mappa, dubbi


def main():
    rileggi = '--scarica' in sys.argv
    d = json.load(open(os.path.join(REPO, 'lavoro', 'dati', 'fonti.json'), encoding='utf-8'))
    # tutto tranne id e note (la data «in vigore dal» resta in fonti.json)
    regole = {r['id']: {k: v for k, v in r.items() if k not in ('id', 'note')} for r in d['regole']}
    errori = [f"{i}: norma senza url" for i, r in regole.items() if not (r.get('norma') or {}).get('url')]
    errori += [f"{i}: testo mancante" for i, r in regole.items() if not r.get('testo')]
    if len(regole) != len(d['regole']):
        errori.append('id duplicati in fonti.json')
    if errori:
        sys.exit('\n'.join(errori))
    dati = {'verificato': d['verificato_il'], 'regole': regole, 'rimandi': d.get('rimandi', {})}
    os.makedirs(os.path.join(REPO, 'lavoro', 'src', 'dati'), exist_ok=True)
    open(os.path.join(REPO, 'lavoro', 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8').write(
        '// Fonti verificate per «Lavoro: i tuoi diritti». File generato da\n'
        '// scripts/lavoro-dati.py da lavoro/dati/fonti.json: non modificarlo a mano.\n\n'
        f'export default {json.dumps(dati, ensure_ascii=False, indent=1)};\n')
    print(len(regole), 'regole')

    elenco = sedi(rileggi)
    if elenco:
        mappa, dubbi = province(elenco)
        prima = os.path.join(REPO, 'lavoro', 'dati', 'itl.json')
        letto = time.strftime('%Y-%m-%d') if rileggi or not os.path.exists(prima) else json.load(open(prima, encoding='utf-8')).get('letto_il') or '2026-12-05'
        itl = {'letto_il': letto, 'fonte': MAPPA, 'sedi': {s['id']: s for s in elenco}, 'province': mappa, 'fuori': FUORI}
        json.dump(itl, open(os.path.join(REPO, 'lavoro', 'dati', 'itl.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        open(os.path.join(REPO, 'lavoro', 'src', 'dati', 'itl.js'), 'w', encoding='utf-8').write(
            '// Sedi dell\'Ispettorato nazionale del lavoro per provincia. File generato da\n'
            '// scripts/lavoro-dati.py dalle pagine di www.ispettorato.gov.it: non modificarlo a mano.\n\n'
            f'export default {json.dumps(itl, ensure_ascii=False, indent=1)};\n')
        print(len(elenco), 'sedi,', len(mappa), 'province')
        for x in dubbi:
            print('  da controllare:', x)


if __name__ == '__main__':
    main()
