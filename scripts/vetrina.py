"""La vetrina: come ogni pagina si presenta fuori dal sito.

Per ogni pagina pubblicata scrive, dentro `<head>`, il blocco `<!--vetrina-->`: indirizzo canonico,
anteprima per quando il link viene condiviso (titolo, descrizione, immagine) e la scheda per i motori
di ricerca. Agli strumenti dà un titolo fatto delle parole che le persone cercano. Poi scrive
`sitemap.xml` (l'elenco delle pagine) e `robots.txt`.

Va lanciato per ultimo, dopo gli script che riscrivono le pagine (casa-polpo, dossier, giochi, storie,
menu): un test controlla che nessuna pagina resti senza vetrina.

Uso: python3 -I -B scripts/vetrina.py            (scrive)
     python3 -I -B scripts/vetrina.py --immagini (rifà anche le immagini delle anteprime, con sips)
"""
import html
import json
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# L'indirizzo pubblico del sito: quando ci sarà un dominio proprio si cambia solo questa riga.
BASE = 'https://casaleggiodavide-stack.github.io/agenti-civici/'
SITO = 'Il Polpo civico'
EDITORE = {'@type': 'Organization', 'name': 'Associazione Gianroberto Casaleggio', 'url': 'https://www.gianrobertocasaleggio.com/'}
# «comuni» ha la sua vetrina e la sua mappa: le scrive scripts/comuni.mjs a ogni pubblicazione.
FUORI = {'dist', 'node_modules', 'docs', 'mcp', 'classifica', 'sentinella', 'scripts', 'comune', 'comuni'}

# Le parole che si cercano, dopo il nome dello strumento. Il nome resta com'è nel menu.
CODE = {
    'acqua': 'consumi anomali, perdite, bonus e reclamo al gestore',
    'affitto': 'disdetta, deposito, aumento ISTAT e lettere pronte',
    'alberi': 'dove e come piantare un albero nel tuo Comune',
    'amministratore-sostegno': 'quando serve, ricorso al giudice tutelare, costi',
    'appalti': 'affidamenti senza gara e segnali di rischio del tuo Comune',
    'assistente': 'racconta il problema, il Polpo fa le domande giuste',
    'associazione': 'APS, ODV o ASD, costi, atto costitutivo e statuto',
    'auto': 'calcolo del bollo, scadenze e promemoria',
    'banca': 'reclamo, Arbitro Bancario, conto di base, mutuo',
    'bilancio-comune': 'spese, debito e confronto con i Comuni simili',
    'bollette': 'confronta le offerte di luce e gas con i tuoi consumi',
    'busta-paga': 'dal lordo al netto, voce per voce',
    'cartelle': 'termini, prescrizione, rate e ricorso',
    'chiedo-gli-atti': 'accesso agli atti e FOIA, richiesta pronta con la PEC',
    'colf-badanti': 'costo, contributi, tredicesima, TFR e lettera di assunzione',
    'comprare-casa': 'imposte prima casa e cosa verificare prima del rogito',
    'concorsi': 'requisiti, accesso agli atti, graduatorie e ricorso',
    'condominio': 'delibere, quorum, spese e lettere all’amministratore',
    'crediti': 'prescrizione, interessi, diffida e decreto ingiuntivo',
    'debiti': 'sovraindebitamento, le strade della legge e i costi',
    'denuncia': 'serve la querela? Termini, dove presentarla e traccia',
    'dichiarazione': 'le spese detraibili che si dimenticano',
    'disabilita': 'legge 104, invalidità, importi e come chiederli',
    'disdette': 'preavviso, costi di uscita e lettera pronta',
    'documenti': 'scadenze, rinnovo, costi e cosa portare',
    'eletti': 'sindaco, Regione, Parlamento ed Europa per il tuo Comune',
    'eredita': 'successione, scadenze, quote, rinuncia e imposte',
    'faccio-ricorso': 'multa stradale, termini, motivi e ricorso pronto',
    'fondo-pensione': 'cosa scegliere, entro quando e cosa succede se taci',
    'garanzia': 'garanzia di due anni e recesso di 14 giorni, lettera pronta',
    'identita-digitale': 'come averli, recuperarli e usarli con delega',
    'imu': 'calcolo con le aliquote del tuo Comune, acconto, saldo e F24',
    'incidente': 'cosa fare subito, risarcimento, termini e reclamo',
    'infortunio': 'denuncia INAIL, indennità, danno biologico, opposizione',
    'iscrizioni': 'scadenze, scuola piena, nulla osta e bonus nido',
    'isee': 'calcolo passo per passo, ISEE corrente e scadenze',
    'lavori-casa': 'bonus ristrutturazione, aliquote, tetti e documenti',
    'lavori-fatti-male': 'difetti, ritardi, acconti e lettere di contestazione',
    'lavoro': 'licenziamento, dimissioni, TFR e stipendi non pagati',
    'liste-attesa': 'tempi massimi delle liste d’attesa e richiesta all’ASL',
    'malattia': 'orari di reperibilità, indennità e comporto',
    'mi-rimborsano': 'volo in ritardo, treno, bollette, telefono e banca',
    'mi-spetta': 'bonus e aiuti nazionali e della tua Regione, con importi e requisiti',
    'mutuo': 'rata, surroga, estinzione anticipata e sospensione',
    'nascita': 'maternità, paternità, congedo parentale e domande INPS',
    'naspi': 'requisiti, importo, durata e domanda di disoccupazione',
    'navigatore': 'cosa devo fare per… passi, documenti, costi e tempi',
    'partita-iva': 'regime forfettario, tasse, contributi e scadenze',
    'patrocinio': 'gratuito patrocinio, soglia di reddito e istanza',
    'pensione': 'calcola la prima data possibile, requisito per requisito',
    'per-te': 'la scheda del tuo Comune e degli aiuti per la tua famiglia',
    'permessi-edilizi': 'edilizia libera, CILA, SCIA o permesso di costruire',
    'pignoramento': 'stipendio, pensione, conto e casa, i limiti di legge',
    'privacy': 'accesso, cancellazione e reclamo al Garante, lettere GDPR',
    'progetti-comune': 'i progetti del PNRR dove abiti, valore e stato',
    'raccolta': 'gestore, calendario della raccolta e diritti TARI',
    'raccolte-firme': 'referendum e leggi popolari da firmare online',
    'reclami-pa': 'pratica ferma, sollecito, difensore civico e lettera',
    'residenza': 'entro quando, come si fa e chi avvisare dopo il trasloco',
    'reversibilita': 'chi ne ha diritto, percentuali, importo e tagli',
    'rischi': 'terremoti, frane, alluvioni e vulcani nel tuo Comune',
    'rsa': 'aiuti a casa, retta della RSA e chi la paga',
    'sanita': 'cartella clinica, Fascicolo sanitario, medico e reclami',
    'scuole': 'agibilità, antincendio e sicurezza degli edifici scolastici',
    'segnalazioni': 'buca, lampione, rifiuti, chi deve intervenire e come scrivergli',
    'separazione': 'le strade possibili, tempi, costi e criteri per figli e casa',
    'soggiorno': 'rinnovo, costi, tempi e sollecito alla Prefettura',
    'strade': 'incidenti stradali per Comune e uso dei soldi delle multe',
    'tari': 'calcolo, riduzioni, errori e rimborso della tassa rifiuti',
    'tasse': 'IRPEF, addizionali e come si spendono 100 euro di tasse',
    'telemarketing': 'Registro delle opposizioni e lettere per farle smettere',
    'testamento': 'olografo, legittima, quota disponibile e traccia',
    'truffe': 'controlla SMS, email e telefonate sospette, cosa fare subito',
    'universita': 'no tax area, ISEE, borsa di studio e ricorsi',
    'vicini': 'rumori, alberi, distanze, confini e lettere',
    'voto': 'tessera elettorale, fuori sede, estero e a domicilio',
}

esc = lambda t: html.escape(str(t), quote=True)


def pagine():
    out = []
    for radice, cartelle, file in os.walk(REPO):
        rel = os.path.relpath(radice, REPO).replace(os.sep, '/')
        parti = [] if rel == '.' else rel.split('/')
        cartelle[:] = [c for c in cartelle if not c.startswith('.') and not c.startswith('_') and c not in ('test', 'src', 'web', 'dati') and not (not parti and c in FUORI)]
        # le pagine che rimandano soltanto a un'altra non hanno vetrina e non entrano nella mappa
        if 'index.html' in file and 'http-equiv="refresh"' not in open(os.path.join(radice, 'index.html'), encoding='utf-8').read(2000):
            out.append('' if rel == '.' else rel + '/')
    return sorted(out)


def immagine(pagina):
    """L'immagine dell'anteprima: quella dello strumento se c'è, altrimenti il Polpo."""
    nome = pagina.strip('/').replace('/', '-') or 'polpo'
    return f'comune/vetrina/{nome}.jpg' if os.path.exists(os.path.join(REPO, 'comune', 'vetrina', nome + '.jpg')) else 'comune/vetrina/polpo.jpg'


def fai_immagini():
    """Riduce le illustrazioni a 1200×630 e sotto i 200 KB: le chat scartano le anteprime pesanti."""
    dest = os.path.join(REPO, 'comune', 'vetrina')
    os.makedirs(dest, exist_ok=True)
    fonti = {'polpo': os.path.join(REPO, 'comune', 'foto', 'polpo.jpg')}
    for p in pagine():
        f = os.path.join(REPO, p, 'web', 'foto.jpg')
        if p and os.path.exists(f):
            fonti[p.strip('/').replace('/', '-')] = f
    for nome, f in sorted(fonti.items()):
        out = os.path.join(dest, nome + '.jpg')
        subprocess.run(['sips', '--resampleWidth', '1200', '-s', 'format', 'jpeg', '-s', 'formatOptions', '58', f, '--out', out], check=True, capture_output=True)
        subprocess.run(['sips', '--cropToHeightWidth', '630', '1200', out], check=True, capture_output=True)
    print(len(fonti), 'immagini per le anteprime')


def titolo_di(pagina, attuale):
    nome = pagina.strip('/')
    if nome in CODE:
        base = re.split(r' · ', attuale)[0].strip()
        lungo = f'{base} · {CODE[nome]}'
        # i motori mostrano una sessantina di caratteri: il nome del sito si aggiunge solo se ci sta
        return lungo if len(lungo) > 62 else f'{lungo} · {SITO}'
    if pagina == '':
        return 'Il Polpo civico · bonus, multe, rimborsi e il tuo Comune, con le fonti'
    return attuale if SITO in attuale else f'{attuale} · {SITO}'


def scheda(pagina, titolo, descrizione, url, img):
    if pagina == '':
        d = {'@context': 'https://schema.org', '@type': 'WebSite', 'name': SITO, 'url': url, 'inLanguage': 'it', 'description': descrizione, 'publisher': EDITORE}
    elif pagina.strip('/') in CODE:
        d = {'@context': 'https://schema.org', '@type': 'WebApplication', 'name': titolo.split(' · ')[0], 'url': url, 'inLanguage': 'it', 'description': descrizione,
             'applicationCategory': 'UtilitiesApplication', 'operatingSystem': 'Qualsiasi, nel browser', 'isAccessibleForFree': True,
             'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'EUR'}, 'image': img, 'isPartOf': {'@type': 'WebSite', 'name': SITO, 'url': BASE}, 'publisher': EDITORE}
    else:
        d = {'@context': 'https://schema.org', '@type': 'WebPage', 'name': titolo.split(' · ')[0], 'url': url, 'inLanguage': 'it', 'description': descrizione,
             'isPartOf': {'@type': 'WebSite', 'name': SITO, 'url': BASE}, 'publisher': EDITORE}
    return json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def blocco(pagina, titolo, descrizione):
    url = BASE + pagina
    img = BASE + immagine(pagina)
    righe = [
        f'<link rel="canonical" href="{esc(url)}">',
        '<meta property="og:type" content="website">',
        f'<meta property="og:site_name" content="{esc(SITO)}">',
        '<meta property="og:locale" content="it_IT">',
        f'<meta property="og:url" content="{esc(url)}">',
        f'<meta property="og:title" content="{esc(titolo.replace(" · " + SITO, ""))}">',
        f'<meta property="og:description" content="{esc(descrizione)}">',
        f'<meta property="og:image" content="{esc(img)}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<script type="application/ld+json">{scheda(pagina, titolo, descrizione, url, img)}</script>',
    ]
    return '<!--vetrina-->' + '\n'.join(righe) + '<!--/vetrina-->'


def scrivi_pagina(pagina):
    p = os.path.join(REPO, pagina, 'index.html')
    s = open(p, encoding='utf-8').read()
    m = re.search(r'<title>(.*?)</title>', s, re.S)
    d = re.search(r'<meta name="description" content="([^"]*)">', s)
    if not m or not d:
        raise SystemExit(f'{pagina or "home"}: manca il titolo o la descrizione')
    titolo = titolo_di(pagina, html.unescape(m.group(1).strip()))
    descrizione = html.unescape(d.group(1))
    nuovo = s[:m.start()] + f'<title>{esc(titolo).replace("&#x27;", "’")}</title>' + s[m.end():]
    nuovo = re.sub(r'\n?<!--vetrina-->.*?<!--/vetrina-->', '', nuovo, flags=re.S)
    d = re.search(r'<meta name="description" content="[^"]*">', nuovo)
    nuovo = nuovo[:d.end()] + '\n' + blocco(pagina, titolo, descrizione) + nuovo[d.end():]
    if nuovo != s:
        open(p, 'w', encoding='utf-8').write(nuovo)
    return nuovo != s


def data_di(pagina):
    r = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', os.path.join(pagina, 'index.html') if pagina else 'index.html'], cwd=REPO, capture_output=True, text=True)
    return r.stdout.strip()


def mappa(elenco):
    righe = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for p in elenco:
        d = data_di(p)
        righe.append(f'  <url><loc>{esc(BASE + p)}</loc>' + (f'<lastmod>{d}</lastmod>' if d else '') + '</url>')
    righe.append('</urlset>')
    open(os.path.join(REPO, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(righe) + '\n')
    # robots.txt conta solo alla radice del dominio: su github.io resta inerte, servirà con un dominio proprio.
    indice = ('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
              f'  <sitemap><loc>{BASE}sitemap.xml</loc></sitemap>\n  <sitemap><loc>{BASE}sitemap-comuni.xml</loc></sitemap>\n</sitemapindex>\n')
    open(os.path.join(REPO, 'sitemap-indice.xml'), 'w', encoding='utf-8').write(indice)
    open(os.path.join(REPO, 'robots.txt'), 'w', encoding='utf-8').write(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap-indice.xml\n')


def main():
    if '--immagini' in sys.argv:
        fai_immagini()
    elenco = pagine()
    n = sum(scrivi_pagina(p) for p in elenco)
    mappa(elenco)
    print(f'{len(elenco)} pagine, {n} riscritte; sitemap.xml e robots.txt scritti')


if __name__ == '__main__':
    main()
