#!/usr/bin/env python3
"""L'avvocato pagato dallo Stato (patrocinio/): i dati dello strumento.

1. Il tribunale competente per ogni Comune: si COPIA (solo lettura) da
   amministratore-sostegno/src/dati/tribunali.js, che viene dalla «Giustizia Map» del
   Ministero della Giustizia (https://www.giustizia.it/giustizia/page/it/giustizia_map).
   Quella cartella non si tocca: se cambia, si rilancia questo script.

2. Il Consiglio dell'ordine degli avvocati di ogni tribunale.
   - L'elenco degli ordini viene dal Consiglio nazionale forense (CNF): la ricerca
     «Albi ed elenchi avvocati» (https://www.consiglionazionaleforense.it/web/cnf/ricerca-avvocati)
     carica l'elenco degli ordini dal file static/resources/js/ricerca-avvocati.js.
     robots.txt di www.consiglionazionaleforense.it letto il 13/12/2026: vieta solo tre
     cartelle di /documents/, nessun divieto per i lettori automatici o gli assistenti AI.
   - Sito istituzionale e PEC di ogni ordine vengono da IndicePA (Indice dei domicili digitali
     della PA, AgID), dataset «Enti», licenza CC BY 4.0: gli ordini degli avvocati sono enti
     pubblici non economici iscritti in IndicePA (categoria C14). indicepa.gov.it non ha un
     robots.txt (la pagina risponde con il portale): nessun divieto.
   - Ogni tribunale si abbina all'ordine con lo stesso nome della città sede (l'ordine degli
     avvocati è costituito presso ogni tribunale: legge 247/2012, art. 25). Le sezioni
     distaccate (Ischia, Lipari, Ortona, Atessa, Portoferraio) vanno all'ordine del tribunale
     di cui fanno parte.

3. Le fonti verificate (patrocinio/dati/fonti.json, scritte a mano dopo la lettura delle norme)
   diventano il modulo patrocinio/src/dati/fonti.js. Con --verifica lo script rilegge su
   Normattiva il testo vigente degli articoli citati e sulla Gazzetta Ufficiale il decreto
   della soglia, e si ferma se una frase o una cifra non c'è più.

Uso:
  python3 -I -B scripts/patrocinio-dati.py              # prepara i moduli (scarica CNF e IndicePA se mancano)
  python3 -I -B scripts/patrocinio-dati.py --scarica    # riscarica CNF e IndicePA
  python3 -I -B scripts/patrocinio-dati.py --verifica   # rilegge anche le norme (circa 2 minuti)

Grezzi in ~/dati-civici/patrocinio/ (fuori dal repository). User-Agent PolpoCivico/1.0,
una richiesta per volta, pausa di 1,2 secondi. Uscita: patrocinio/src/dati/tribunali.js,
patrocinio/dati/comuni.json (per la ricerca del Comune) e patrocinio/src/dati/fonti.js.
"""
import datetime
import html
import http.cookiejar
import json
import os
import re
import socket
import sys
import time
import unicodedata
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREZZI = os.path.expanduser('~/dati-civici/patrocinio')
UA = 'PolpoCivico/1.0 (strumenti civici)'
PAUSA = 1.2
ORIGINE_TRIB = os.path.join(REPO, 'amministratore-sostegno', 'src', 'dati', 'tribunali.js')
ORIGINE_COMUNI = os.path.join(REPO, 'amministratore-sostegno', 'dati', 'comuni.json')
USCITA_COMUNI = os.path.join(REPO, 'patrocinio', 'dati', 'comuni.json')
USCITA_TRIB = os.path.join(REPO, 'patrocinio', 'src', 'dati', 'tribunali.js')
FONTI_JSON = os.path.join(REPO, 'patrocinio', 'dati', 'fonti.json')
USCITA_FONTI = os.path.join(REPO, 'patrocinio', 'src', 'dati', 'fonti.js')
CNF_JS = 'https://www.consiglionazionaleforense.it/static/resources/js/ricerca-avvocati.js'
CNF_PAGINA = 'https://www.consiglionazionaleforense.it/web/cnf/ricerca-avvocati'
IPA_API = 'https://indicepa.gov.it/ipa-dati/api/3/action/package_show?id=enti'
DPR = 'urn:nir:stato:decreto.del.presidente.della.repubblica:2002-05-30;115'
GU_DM = ('https://www.gazzettaufficiale.it/atto/serie_generale/caricaArticoloDefault/originario?'
         'atto.dataPubblicazioneGazzetta=2025-07-11&atto.codiceRedazionale=25A03904&atto.tipoProvvedimento=DECRETO')

# Frasi che devono esserci nel testo vigente (articolo del d.P.R. 115/2002 → frase).
FRASI = {
    '74': 'non manifestamente infondate',
    '76': 'in deroga ai limiti di reddito',
    '77': 'adeguati ogni due anni',
    '79': 'entro trenta giorni dalla scadenza del termine di un anno',
    '80': 'scelto anche al di fuori del distretto',
    '81': 'è rinnovato entro il 31 gennaio di ogni anno, è pubblico',
    '85': 'non possono chiedere e percepire dal proprio assistito compensi',
    '91': 'se il richiedente è assistito da più di un difensore',
    '92': 'sono elevati di euro 1.032,91 per ognuno dei familiari conviventi',
    '93': "all'ufficio del magistrato innanzi al quale pende il processo",
    '95': 'reclusione da uno a cinque anni',
    '96': 'Nei dieci giorni successivi',
    '99': 'entro venti giorni dalla notizia',
    '109': 'entro i venti giorni successivi',
    '112': 'non oltre cinque anni dalla definizione del processo',
    '119': 'regolarmente soggiornante',
    '120': 'non può giovarsi dell\'ammissione per proporre impugnazione',
    '121': 'cessione di crediti e ragioni altrui',
    '124': 'al consiglio dell\'ordine degli avvocati',
    '125': 'reclusione da uno a cinque anni',
    '126': 'Nei dieci giorni successivi',
    '131': 'il contributo unificato nel processo civile, nel processo amministrativo e nel processo tributario',
    '134': 'almeno il sestuplo delle spese',
    '136': 'mala fede o colpa grave',
    '138': 'commissione del patrocinio a spese dello Stato',
    '139': 'non può essere proposta al magistrato',
}


def apri():
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    op.addheaders = [('User-Agent', UA)]
    return op


def leggi_url(url, timeout=120):
    with apri().open(url, timeout=timeout) as r:
        dati = r.read()
    time.sleep(PAUSA)
    return dati


def scarica(url, nome, forza=False):
    os.makedirs(GREZZI, exist_ok=True)
    percorso = os.path.join(GREZZI, nome)
    if forza or not os.path.exists(percorso):
        print('scarico', url, flush=True)
        with open(percorso, 'wb') as f:
            f.write(leggi_url(url))
    return percorso


def testo_html(corpo):
    s = re.sub(r'(?s)<script.*?</script>|<style.*?</style>', '', corpo)
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s)).replace('’', "'")
    return re.sub(r'\s+', ' ', s)


def norm(s):
    s = unicodedata.normalize('NFD', str(s or '').lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def modulo_js(percorso):
    s = open(percorso, encoding='utf-8').read()
    return json.loads(s[s.index('{'):s.rstrip().rstrip(';').rindex('}') + 1])


# ---------- 1-2. tribunali e ordini ----------

def ordini_cnf(forza):
    js = open(scarica(CNF_JS, 'cnf-ricerca-avvocati.js', forza), encoding='utf-8').read()
    coppie = re.findall(r'option`,\{value:`(\d+)`,children:`([^`]+)`', js)
    ordini = {}
    for valore, nome in coppie:
        if valore != '0' and not nome.lower().startswith('tutti'):
            ordini[norm(nome)] = nome.strip()
    if len(ordini) < 130:
        sys.exit(f'Dal CNF solo {len(ordini)} ordini: la pagina è cambiata, controlla {CNF_PAGINA}')
    return ordini


def ordini_indicepa(forza):
    import openpyxl  # serve solo qui
    meta = json.loads(leggi_url(IPA_API))['result']
    url = next(r['url'] for r in meta['resources'] if r['format'].upper() == 'XLSX')
    percorso = scarica(url, 'indicepa-enti.xlsx', forza)
    ws = openpyxl.load_workbook(percorso, read_only=True).active
    righe = ws.iter_rows(values_only=True)
    intest = next(righe)
    trovati = {}
    for r in righe:
        d = dict(zip(intest, r))
        den = str(d.get('Denominazione_ente') or '')
        if d.get('Codice_Categoria') != 'C14' or not re.search(r'avvocat|forense', den, re.I):
            continue
        n = norm(den)
        if 'forense' not in n and 'avvocat' not in n:
            continue
        citta = n
        pec = next((str(d[f'Mail{i}']).strip() for i in range(1, 6)
                    if d.get(f'Mail{i}') and str(d.get(f'Tipo_Mail{i}') or '').lower() == 'pec'), '')
        sito = str(d.get('Sito_istituzionale') or '').strip()
        if sito and not re.match(r'https?://', sito):
            sito = 'https://' + sito
        trovati[citta] = {'denominazione': den.strip(), 'sito': sito, 'pec': pec,
                          'codice_ipa': d.get('Codice_IPA'), 'aggiornato': str(d.get('Data_aggiornamento') or '')[:10]}
    return trovati, meta.get('metadata_modified', '')[:10]


# Nomi del tribunale (Giustizia Map) che non coincidono con il nome dell'ordine (CNF).
ALIAS = {'napoli nord in aversa': 'napoli nord', 'aquila': 'l aquila', 'spezia': 'la spezia'}
# Come si chiama la città dell'ordine nella denominazione di IndicePA, se diversa dal CNF.
ALIAS_IPA = {'l aquila': ['l aquila', 'aquila'], 'la spezia': ['la spezia', 'spezia'], 'forli': ['forli cesena', 'forli']}


def cerca_ipa(ipa, citta):
    """La voce di IndicePA dell'ordine di quella città: «... avvocati [e procuratori] [della provincia|del tribunale] di <città>»."""
    for nome in ALIAS_IPA.get(citta, [citta]):
        regola = re.compile(r'(?:^| )(?:di|del|della|dell|d|avvocati) ' + re.escape(nome) + r'(?: (?!nord\b)|$)')
        voci = [v for n, v in ipa.items() if regola.search(n)]
        if len(voci) == 1:
            return voci[0]
        if len(voci) > 1:
            sys.exit(f'IndicePA: più ordini per {citta}: {[v["denominazione"] for v in voci]}')
    return None


SENZA_SITO = []


def sito_valido(sito, ordine):
    """Tiene il sito di IndicePA solo se il nome di dominio esiste (si controlla il DNS, senza aprire il sito)."""
    if not sito:
        return ''
    host = re.sub(r'^https?://', '', sito).split('/')[0]
    try:
        socket.gethostbyname(host)
        return sito
    except OSError:
        SENZA_SITO.append(f'{ordine}: {sito}')
        return ''


def citta_tribunale(nome):
    n = re.sub(r'\s+-\s+sezione distaccata.*$', '', nome, flags=re.I)
    n = re.sub(r"^tribunale (di |del |della |dell')", '', n, flags=re.I)
    n = norm(n)
    return ALIAS.get(n, n)


def prepara_tribunali(forza):
    TR = modulo_js(ORIGINE_TRIB)
    cnf = ordini_cnf(forza)
    ipa, ipa_data = ordini_indicepa(forza)
    coa, indice_coa, mancano_ipa, mancano_cnf = [], {}, [], []
    tribunali = []
    for t in TR['tribunali']:
        c = citta_tribunale(t['nome'])
        k = None
        if c in cnf:
            k = c
        else:
            mancano_cnf.append(t['nome'])
        voce = None
        if k is not None:
            if k not in indice_coa:
                info = cerca_ipa(ipa, k)
                if not info:
                    mancano_ipa.append(cnf[k])
                indice_coa[k] = len(coa)
                base = re.sub(r'\s+-\s+Sezione distaccata.*$', '', t['nome'])
                nome = 'Tribunale di Napoli Nord' if 'Napoli nord' in base else base
                sito = sito_valido((info or {}).get('sito', ''), cnf[k])
                coa.append({'nome': nome.replace('Tribunale', "Consiglio dell'ordine degli avvocati", 1), 'ordine': cnf[k],
                            'sito': sito, 'pec': (info or {}).get('pec', '').lower()})
            voce = indice_coa[k]
        tribunali.append({'nome': t['nome'], 'citta': t['citta'], 'indirizzo': t.get('indirizzo', ''), 'cap': t.get('cap', ''),
                          'pec': t.get('pec', ''), 'telefono': t.get('telefono', ''), 'sito': t.get('sito', ''), 'coa': voce})
    oggi = datetime.date.today().isoformat()
    out = {
        'fonte': TR['fonte'], 'url': TR['url'], 'letto': TR['letto'],
        'fonte_coa': "Consiglio nazionale forense (elenco degli ordini, ricerca «Albi ed elenchi avvocati»); sito e PEC degli ordini da IndicePA (AgID), dataset Enti, CC BY 4.0",
        'url_cnf': CNF_PAGINA, 'url_ipa': 'https://indicepa.gov.it/ipa-portale/consultazione/indirizzo-sede/ricerca-ente',
        'letto_coa': oggi, 'aggiornato_ipa': ipa_data,
        'tribunali': tribunali, 'coa': coa, 'comuni': TR['comuni'],
    }
    os.makedirs(os.path.dirname(USCITA_TRIB), exist_ok=True)
    with open(USCITA_TRIB, 'w', encoding='utf-8') as f:
        f.write("// Il tribunale ordinario per ogni Comune (codice ISTAT → indice in «tribunali») e il Consiglio\n")
        f.write("// dell'ordine degli avvocati di quel tribunale (indice in «coa»). File generato da\n")
        f.write("// scripts/patrocinio-dati.py: tribunali copiati da amministratore-sostegno (Giustizia Map del\n")
        f.write("// Ministero della Giustizia), ordini dal CNF, siti e PEC da IndicePA (CC BY 4.0). Non modificarlo a mano.\n\n")
        f.write('export default ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'scritto {os.path.relpath(USCITA_TRIB, REPO)}: {len(tribunali)} tribunali, {len(coa)} ordini, {len(TR["comuni"])} Comuni')
    if mancano_cnf:
        print('tribunali senza ordine nel CNF:', mancano_cnf)
    if SENZA_SITO:
        print('siti di IndicePA con un dominio che non esiste (tolti):', SENZA_SITO)
    if mancano_ipa:
        print('ordini senza sito in IndicePA:', mancano_ipa)
    usati = {norm(c['ordine']) for c in coa}
    fuori = [v for k, v in cnf.items() if k not in usati]
    if fuori:
        print('ordini del CNF senza tribunale nei dati:', fuori)


# ---------- 3. fonti ----------

def verifica(d):
    mancanti = []
    oggi = datetime.date.today().isoformat()
    for art, frase in FRASI.items():
        url = f'https://www.normattiva.it/uri-res/N2Ls?{DPR}~art{art}!vig={oggi}'
        print('leggo art.', art, flush=True)
        t = testo_html(leggi_url(url, 90).decode('utf-8', 'replace'))
        if frase not in t:
            mancanti.append(f'd.P.R. 115/2002, art. {art}: «{frase[:60]}» non trovato')
    soglia = f"{d['importi']['soglia']:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.')
    t = testo_html(leggi_url(GU_DM, 90).decode('utf-8', 'replace'))
    if f'aggiornato a euro {soglia}' not in t:
        mancanti.append(f'Gazzetta Ufficiale: decreto della soglia senza «{soglia}»')
    t76 = testo_html(leggi_url(f'https://www.normattiva.it/uri-res/N2Ls?{DPR}~art76!vig={oggi}', 90).decode('utf-8', 'replace'))
    ultimo = re.findall(r'è aggiornato (?:a|ad|in) (?:euro|€) ([\d.,]+)', t76)
    if ultimo and ultimo[-1].rstrip('.') != soglia:
        mancanti.append(f'Normattiva segnala un aggiornamento della soglia più recente: {ultimo[-1]}')
    if mancanti:
        print('\nDA RILEGGERE A MANO:\n' + '\n'.join(mancanti))
        sys.exit(1)
    d['verificato_il'] = oggi
    with open(FONTI_JSON, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('fonti verificate il', oggi)


def prepara_comuni():
    """L'elenco dei Comuni per la ricerca (codice ISTAT, nome, sigla), copiato da amministratore-sostegno senza le PEC."""
    c = json.load(open(ORIGINE_COMUNI, encoding='utf-8'))
    out = {'aggiornato': c['aggiornato'], 'fonte': 'Elenco dei Comuni ISTAT (CC BY 4.0), come preparato da amministratore-sostegno/dati/comuni.json',
           'campi': ['istat', 'nome', 'sigla'], 'regioni': c['regioni'], 'comuni': [r[:3] for r in c['comuni']]}
    with open(USCITA_COMUNI, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('scritto', os.path.relpath(USCITA_COMUNI, REPO), len(out['comuni']), 'Comuni')


def scrivi_fonti(d):
    with open(USCITA_FONTI, 'w', encoding='utf-8') as f:
        f.write("// Fonti verificate per «L'avvocato pagato dallo Stato». File generato da\n")
        f.write('// scripts/patrocinio-dati.py da patrocinio/dati/fonti.json: non modificarlo a mano.\n\n')
        f.write('export default ' + json.dumps(d, ensure_ascii=False, indent=1) + ';\n')
    print('scritto', os.path.relpath(USCITA_FONTI, REPO))


if __name__ == '__main__':
    with open(FONTI_JSON, encoding='utf-8') as f:
        fonti = json.load(f)
    if '--verifica' in sys.argv:
        verifica(fonti)
    prepara_tribunali('--scarica' in sys.argv)
    prepara_comuni()
    scrivi_fonti(fonti)
