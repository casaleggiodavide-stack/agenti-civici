"""Cornice comune delle fotografie: rifà ogni blocco <!--foto-->…<!--/foto--> con lo stesso
taglio, la stessa luce, l'angolo rosso del marchio e la firma «Il Polpo civico · <sezione>».
Le regole CSS sono in comune/stile.css (.foto-ac). Si può rilanciare: è idempotente.
Uso: python3 -I scripts/cornice-foto.py
"""
import os
import re

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

MARCHIO = ('<svg class="segno-marchio" viewBox="0 0 64 64" aria-hidden="true"><path transform="rotate(0 32 32)" d="M32 25 C29.4 18 35.2 14 32 5.8" class="m-filo" fill="none" stroke-width="6.1" stroke-linecap="round"/><path transform="rotate(45 32 32)" d="M32 25 C29.4 18 35.2 14 32 5.8" class="m-filo" fill="none" stroke-width="6.1" stroke-linecap="round"/><path transform="rotate(90 32 32)" d="M32 25 C29.4 18 35.2 14 32 5.8" class="m-filo" fill="none" stroke-width="6.1" stroke-linecap="round"/><path transform="rotate(135 32 32)" d="M32 25 C29.4 18 35.2 14 32 5.8" class="m-filo" fill="none" stroke-width="6.1" stroke-linecap="round"/><path transform="rotate(180 32 32)" d="M32 25 C29.4 18 35.2 14 32 5.8" class="m-filo" fill="none" stroke-width="6.1" stroke-linecap="round"/><path transform="rotate(225 32 32)" d="M32 25 C29.4 18 35.2 14 32 5.8" class="m-filo" fill="none" stroke-width="6.1" stroke-linecap="round"/><path transform="rotate(270 32 32)" d="M32 25 C29.4 18 35.2 14 32 5.8" class="m-filo" fill="none" stroke-width="6.1" stroke-linecap="round"/><path transform="rotate(315 32 32)" d="M32 25 C29.4 18 35.2 14 32 5.8" class="m-filo" fill="none" stroke-width="6.1" stroke-linecap="round"/><circle class="m-nodo" cx="32" cy="32" r="13.5"/><circle cx="26.8" cy="31.4" r="4.4" fill="var(--carta, #FFFDF8)" stroke="currentColor" stroke-width="1.5"/><circle cx="37.2" cy="31.4" r="4.4" fill="var(--carta, #FFFDF8)" stroke="currentColor" stroke-width="1.5"/><circle cx="27.4" cy="31" r="1.6" fill="currentColor"/><circle cx="37.8" cy="31" r="1.6" fill="currentColor"/></svg>')

NOMI = {
    'assistente': 'In conversazione', 'navigatore': 'Navigatore dei servizi', 'mi-spetta': 'Mi spetta',
    'faccio-ricorso': 'Faccio ricorso?', 'chiedo-gli-atti': 'Chiedo gli atti', 'mi-rimborsano': 'Mi rimborsano?',
    'bilancio-comune': 'Il bilancio del Comune', 'appalti': 'Red flag appalti', 'segnalazioni': 'Segnalazioni urbane',
    'reclami-pa': 'Reclami alla PA', 'raccolte-firme': 'Raccolte firme', 'alberi': 'Alberi per il futuro',
    'garanzia': 'Garanzia e recesso', 'liste-attesa': 'La visita nei tempi', 'truffe': 'È una truffa?',
}
# home: la firma dice la sezione
HOME = {'piazza.jpg': None, 'cucina.jpg': 'Meno burocrazia', 'assemblea.jpg': 'Più partecipazione'}
# dove inquadrare ogni foto (verticale), se diverso dal centro-alto
FUOCO = {'alberi': 'center 58%'}


# Versioni WebP fatte da scripts/immagini-leggere.py: il browser sceglie la più piccola che basta.
LARGHEZZE = (480, 800, 1024, 1344)
MISURE = '(max-width: 1300px) calc(100vw - 48px), 1240px'


def leggera(img, cartella):
    """<img src="web/foto.jpg"> → <picture> con le versioni WebP, se ci sono. In cima alla pagina:
    si carica subito e con priorità (è l'immagine più grande della prima schermata)."""
    src = re.search(r'src="([^"]+)"', img).group(1)
    base = src[:-len('foto.jpg')] if src.endswith('foto.jpg') else None
    if not base or not os.path.exists(os.path.join(REPO, cartella, base + 'foto-480.webp')):
        return img
    img = re.sub(r'\s(loading|fetchpriority|decoding)="[^"]*"', '', img)
    img = img.replace('<img ', '<img loading="eager" fetchpriority="high" decoding="async" ', 1)
    srcset = ', '.join(f'{base}foto-{w}.webp {w}w' for w in LARGHEZZE)
    return f'<picture><source type="image/webp" srcset="{srcset}" sizes="{MISURE}">{img}</picture>'


def cornice(blocco, firma, classe_extra='', fuoco=None, cartella=None):
    img = re.search(r'<img [^>]*>', blocco).group(0)
    img = re.sub(r'\sstyle="[^"]*"', '', img)
    if fuoco:
        img = img.replace('<img ', f'<img style="object-position:{fuoco}" ', 1)
    if cartella:
        img = leggera(img, cartella)
    didascalia = re.search(r'<figcaption>.*?</figcaption>', blocco, re.S)
    didascalia = didascalia.group(0) if didascalia else '<figcaption>Illustrazione generata con intelligenza artificiale.</figcaption>'
    marca = f'<span class="foto-ac-marca">{MARCHIO}Il Polpo civico{f" <span>· {firma}</span>" if firma else ""}</span>'
    classi = ' '.join(c for c in ['foto-ac', classe_extra] if c)
    return f'<!--foto--><figure class="{classi}"><div class="foto-ac-quadro">{img}{marca}</div>{didascalia}</figure><!--/foto-->'


def classe_vecchia(blocco):
    m = re.search(r'<figure class="([^"]*)"', blocco)
    return m.group(1) if m else ''


def main():
    toccati = 0
    for t, nome in NOMI.items():
        p = os.path.join(REPO, t, 'index.html')
        s = open(p, encoding='utf-8').read()
        n = 0

        def rifai(m):
            nonlocal n
            n += 1
            return cornice(m.group(0), nome, 'foto-testata', FUOCO.get(t), t)
        s = re.sub(r'<!--foto-->.*?<!--/foto-->', rifai, s, flags=re.S)
        # le vecchie regole locali della foto: ora vale la cornice comune
        s = re.sub(r'\n  \.foto-testata \{[^\n]*\n', '\n', s)
        s = re.sub(r'\n  @media \(max-width: 560px\) \{ \.foto-testata img \{[^\n]*\n', '\n', s)
        s = re.sub(r'\n  figcaption \{ font-size: 11\.5px;[^\n]*\n', '\n', s)
        if n:
            toccati += n
            open(p, 'w', encoding='utf-8').write(s)
    p = os.path.join(REPO, 'index.html')
    s = open(p, encoding='utf-8').read()

    def rifai_home(m):
        nonlocal toccati
        blocco = m.group(0)
        file = re.search(r'comune/foto/([\w-]+\.jpg)', blocco).group(1)
        vecchia = classe_vecchia(blocco).replace('foto-ac', '').replace('ac-lato', '').split()
        toccati += 1
        return cornice(blocco, HOME.get(file), ' '.join([c for c in vecchia if c] + ([] if file == 'piazza.jpg' else ['ac-lato'])))
    s = re.sub(r'<!--foto-->.*?<!--/foto-->', rifai_home, s, flags=re.S)
    # niente più trattino rosso a parte: l'angolo rosso è nella cornice
    s = re.sub(r'\n  \.foto-eroe::after, \.foto-pilastro::after \{[^\n]*\n', '\n', s)
    s = s.replace('.foto-eroe img, .foto-pilastro img, .foto-testata img { display: block; width: 100%; height: auto; border-radius: 10px; box-shadow: 0 14px 34px -18px rgba(23, 32, 46, .45); }', '.foto-eroe, .foto-pilastro { margin: 0; }')
    s = s.replace('<div class="scena scena-alberi">', '<div class="scena scena-alberi foto-ac-mini">')
    open(p, 'w', encoding='utf-8').write(s)
    print(toccati, 'fotografie con la cornice')


if __name__ == '__main__':
    main()
