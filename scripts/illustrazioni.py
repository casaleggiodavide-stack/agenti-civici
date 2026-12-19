#!/usr/bin/env python3
"""Illustrazioni del sito: disegni al tratto nello stile del marchio (inchiostro e filo rosso).
Sono SVG in linea, così seguono il tema chiaro e scuro con le classi di comune/stile.css
(.s-l tratto, .s-t filo, .s-c carta, .s-f fondo, .s-r rosso pieno, .s-p rosso tenue).

Inserisce o aggiorna le scene tra i marcatori <!--scena:nome--> ... <!--/scena--> nelle pagine.
Uso: python3 -I scripts/illustrazioni.py
"""
import os
import re

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def svg(corpo, etichetta, vb='0 0 320 140'):
    return f'<svg class="scena-svg" viewBox="{vb}" role="img" aria-label="{etichetta}" preserveAspectRatio="xMidYMid meet">{corpo}</svg>'



def persona(x, y, s=1.0, rossa=False, braccio=None):
    """Mezzo busto: testa e spalle. y è la base delle spalle."""
    r = 9 * s
    corpo = f'M{x - 16 * s:.1f} {y:.1f} C{x - 16 * s:.1f} {y - 24 * s:.1f} {x + 16 * s:.1f} {y - 24 * s:.1f} {x + 16 * s:.1f} {y:.1f} Z'
    riempi = 'var(--accento-tenue)' if rossa else 'var(--carta)'
    b = ''
    if braccio == 'su':
        b = f'<path class="s-l" d="M{x + 10 * s:.1f} {y - 16 * s:.1f} L{x + 18 * s:.1f} {y - 44 * s:.1f}"/><circle class="s-l" cx="{x + 18.5 * s:.1f}" cy="{y - 47 * s:.1f}" r="{3 * s:.1f}" style="fill:var(--carta)"/>'
    return (f'<path class="s-l" d="{corpo}" style="fill:{riempi}"/>'
            f'<circle class="s-l" cx="{x}" cy="{y - 30 * s:.1f}" r="{r:.1f}" style="fill:var(--carta)"/>{b}')

NODO = lambda x, y, r=5: f'<circle class="s-r" cx="{x}" cy="{y}" r="{r}"/>'

SCENE = {
    # Il labirinto della burocrazia, il filo che porta fuori, la porta aperta
    'eroe': svg(
        '<path class="s-l" d="M20 170 V40 H150 V170 M44 170 V64 H126 V140 M68 40 V110 H102 M88 170 V150 M150 100 H126" />'
        '<path class="s-l" d="M108 52 H138 V64 H108 Z M112 76 H140 V88 H112 Z" style="fill:var(--carta)"/>'
        f'{NODO(10, 170, 6)}'
        '<path class="s-t" d="M16 168 C28 164 32 150 32 130 V52 H138 V152 H114 V124 C114 116 82 116 80 124 V78 H114 V100 M114 100 C124 110 140 108 150 102 C164 94 176 104 186 112"/>'
        '<circle class="s-l" cx="214" cy="84" r="10" style="fill:var(--carta)"/><path class="s-l" d="M214 94 V130 M214 130 L204 160 M214 130 L224 160 M214 104 L196 116 M214 104 L234 116" />'
        '<path class="s-t" d="M186 112 C190 116 194 116 196 116 M234 116 C262 122 280 110 300 112"/>'
        + persona(320, 160, 1.0) + persona(360, 150, 1.05, rossa=True, braccio='su') + persona(402, 160, 1.0) + persona(440, 152, 0.95) +
        '<rect class="s-l" x="352" y="30" width="96" height="40" rx="12" style="fill:var(--carta)"/><path class="s-l" d="M376 70 L370 82 L390 70" style="fill:var(--carta)"/>'
        '<path class="s-t" d="M374 50 L384 60 L404 40"/><path class="s-l" d="M412 46 H434 M412 56 H428"/>'
        '<path class="s-t" d="M300 112 C310 114 314 120 316 124"/>',
        'Una persona esce dal labirinto delle carte tenendo un filo rosso e lo porta a un gruppo di cittadini che discutono e votano: tecnologia per superare la burocrazia e partecipare', '0 0 470 180'),

    'assistente': svg(
        '<rect class="s-l" x="70" y="26" width="130" height="44" rx="14" style="fill:var(--carta)"/><path class="s-l" d="M92 70 L86 84 L106 70" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M88 42 H180 M88 54 H150"/>'
        '<path class="s-l" d="M246 116 L258 130 L234 116" style="fill:var(--carta)"/><rect class="s-c" x="140" y="78" width="134" height="40" rx="14"/><rect class="s-p" x="140" y="78" width="134" height="40" rx="14"/><rect class="s-l" x="140" y="78" width="134" height="40" rx="14"/>'
        '<path class="s-l" d="M158 94 H250 M158 106 H214"/>'
        f'{NODO(24, 112)}<path class="s-t" d="M30 112 C48 112 46 78 70 66 M134 70 C136 80 136 88 140 94"/>'
        '<rect class="s-l" x="290" y="40" width="22" height="30" rx="2" style="fill:var(--carta)"/><path class="s-t" d="M284 98 C296 92 300 84 301 70"/>',
        'Due nuvolette di dialogo legate da un filo rosso a un documento pronto'),

    'mi-spetta': svg(
        '<ellipse class="s-l" cx="110" cy="112" rx="40" ry="10" style="fill:var(--carta)"/><path class="s-l" d="M70 112 V100 M150 112 V100"/><ellipse class="s-l" cx="110" cy="100" rx="40" ry="10" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M70 100 V88 M150 100 V88"/><ellipse class="s-l" cx="110" cy="88" rx="40" ry="10" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M70 88 V76 M150 88 V76"/><ellipse class="s-p" cx="110" cy="76" rx="40" ry="10"/><ellipse class="s-l" cx="110" cy="76" rx="40" ry="10"/>'
        '<text x="110" y="81" text-anchor="middle" class="s-testo">€</text>'
        '<rect class="s-l" x="190" y="22" width="80" height="100" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M204 44 L210 50 L222 38 M230 44 H258 M204 68 L210 74 L222 62 M230 68 H258 M230 92 H258"/><path class="s-t" d="M204 92 L210 98 L222 86"/>'
        f'{NODO(30, 60)}<path class="s-t" d="M36 60 C70 50 90 40 110 58 C120 66 150 60 190 54"/>',
        'Una pila di monete e una lista di requisiti spuntati, legate dal filo rosso'),

    'faccio-ricorso': svg(
        '<rect class="s-l" x="60" y="18" width="40" height="96" rx="10" style="fill:var(--carta)"/><circle class="s-r" cx="80" cy="40" r="11"/><circle class="s-l" cx="80" cy="66" r="11"/><circle class="s-l" cx="80" cy="92" r="11"/><path class="s-l" d="M80 114 V132"/>'
        '<path class="s-l" d="M150 28 H246 L258 40 V124 H150 Z" style="fill:var(--carta)"/><path class="s-l" d="M246 28 V40 H258 M166 52 H232 M166 66 H220 M166 80 H236"/>'
        '<path class="s-t" d="M170 104 L180 114 L200 94"/>'
        f'{NODO(112, 132)}<path class="s-t" d="M118 130 C132 124 136 110 150 104"/>'
        '<path class="s-t" d="M272 70 C292 70 294 96 272 100 M278 92 L270 100 L278 108"/>',
        'Un semaforo rosso e un verbale con una spunta: il ricorso che torna indietro'),

    'chiedo-gli-atti': svg(
        '<path class="s-l" d="M40 54 L110 22 L180 54 Z" style="fill:var(--carta)"/><path class="s-l" d="M48 58 H172 M56 62 V112 M80 62 V112 M104 62 V112 M128 62 V112 M152 62 V112 M40 116 H180 M34 124 H186"/>'
        '<circle class="s-r" cx="110" cy="42" r="4"/>'
        '<path class="s-l" d="M224 38 H274 L286 50 V118 H224 Z" style="fill:var(--carta)"/><path class="s-l" d="M274 38 V50 H286 M236 64 H274 M236 78 H274 M236 92 H262"/>'
        f'{NODO(110, 96)}<path class="s-t" d="M116 94 C150 90 170 70 200 74 C212 76 216 82 224 84"/>'
        '<path class="s-p" d="M236 104 H274 V110 H236 Z"/>',
        'Un municipio con le colonne e un documento che ne esce, tenuto dal filo rosso'),

    'mi-rimborsano': svg(
        '<path class="s-l" d="M30 66 L120 58 L140 40 L150 42 L140 60 L180 58 C188 58 188 70 180 70 L140 70 L150 88 L140 90 L120 72 L30 70 Z" style="fill:var(--carta)"/>'
        '<rect class="s-l" x="200" y="60" width="64" height="60" rx="12" style="fill:var(--carta)"/><rect class="s-p" x="210" y="70" width="44" height="20" rx="4"/><circle class="s-l" cx="216" cy="104" r="4"/><circle class="s-l" cx="248" cy="104" r="4"/><path class="s-l" d="M206 128 L214 120 M258 128 L250 120"/>'
        '<path class="s-l" d="M276 18 H306 V54 L300 50 L294 54 L288 50 L282 54 L276 50 Z" style="fill:var(--carta)"/><text x="291" y="40" text-anchor="middle" class="s-testo s-piccolo">€</text>'
        f'{NODO(24, 110)}<path class="s-t" d="M30 110 C80 120 150 112 190 96 M292 60 C292 86 280 96 266 100"/>'
        '<path class="s-t" d="M296 64 L292 56 L286 64"/>',
        'Un aereo, un treno e uno scontrino: il rimborso che torna verso chi ne ha diritto'),

    'bilancio-comune': svg(
        '<path class="s-l" d="M24 124 H296"/>'
        '<rect class="s-l" x="60" y="80" width="28" height="44" style="fill:var(--carta)"/><rect class="s-p" x="104" y="54" width="28" height="70"/><rect class="s-l" x="104" y="54" width="28" height="70"/>'
        '<rect class="s-l" x="148" y="70" width="28" height="54" style="fill:var(--carta)"/><rect class="s-l" x="192" y="40" width="28" height="84" style="fill:var(--carta)"/><rect class="s-l" x="236" y="62" width="28" height="62" style="fill:var(--carta)"/>'
        f'{NODO(36, 88)}<path class="s-t" d="M42 86 C60 70 70 72 74 70 S110 40 118 44 S150 62 162 58 S198 26 206 30 S240 56 250 50 L284 30"/>'
        '<path class="s-t" d="M276 28 L286 29 L282 38"/>',
        'Le colonne di un grafico della spesa e il filo rosso che le confronta'),

    'appalti': svg(
        '<path class="s-l" d="M40 124 H160 V96 H40 Z M48 96 V72 H152 V96 M56 72 V52 H144 V72" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M188 128 V18"/><path class="s-r" d="M190 22 H254 L240 40 L254 58 H190 Z"/>'
        '<circle class="s-l" cx="262" cy="98" r="18" style="fill:var(--carta)"/><path class="s-l" d="M275 111 L294 130"/>'
        f'{NODO(24, 110)}<path class="s-t" d="M30 110 C34 100 40 100 40 100 M160 108 C176 108 180 118 188 120"/>',
        'Una pila di fascicoli di gara, una bandiera rossa e una lente d\'ingrandimento'),

    'mondo': svg(
        '<circle class="s-l" cx="160" cy="70" r="56" style="fill:var(--carta)"/><ellipse class="s-l" cx="160" cy="70" rx="24" ry="56"/><path class="s-l" d="M104 70 H216 M112 44 H208 M112 96 H208"/>'
        '<circle class="s-r" cx="128" cy="48" r="4"/><circle class="s-r" cx="196" cy="56" r="4"/><circle class="s-r" cx="146" cy="100" r="4"/><circle class="s-r" cx="186" cy="92" r="4"/>'
        '<path class="s-t" d="M128 48 C150 30 180 40 196 56 C206 70 200 84 186 92 C172 100 160 104 146 100"/>'
        f'{NODO(40, 120)}<path class="s-t" d="M46 118 C80 110 100 110 128 48" style="opacity:.55"/>',
        'Un globo con quattro punti rossi legati da un filo: gli strumenti civici nel mondo'),

    'navigatore': svg(
        '<path class="s-l" d="M160 132 V16 M140 132 H180"/>'
        '<path class="s-l" d="M160 26 H232 L246 38 L232 50 H160 Z" style="fill:var(--carta)"/><path class="s-p" d="M160 62 H88 L74 74 L88 86 H160 Z"/><path class="s-l" d="M160 62 H88 L74 74 L88 86 H160 Z"/>'
        '<path class="s-l" d="M176 38 H222 M100 74 H146"/><circle class="s-r" cx="160" cy="16" r="5"/>'
        f'{NODO(30, 124)}<path class="s-t" d="M36 122 C70 118 90 112 104 100 C112 94 120 92 140 100 C150 104 154 110 160 112 M160 112 C196 116 230 96 262 104 C280 108 290 120 300 122"/>',
        'Un cartello stradale con le frecce e il filo rosso che indica la strada'),

    'segnalazioni': svg(
        '<path class="s-l" d="M20 118 H300"/><ellipse class="s-p" cx="120" cy="118" rx="44" ry="8"/><ellipse class="s-l" cx="120" cy="118" rx="44" ry="8"/>'
        '<path class="s-l" d="M186 118 L200 62 H212 L226 118 Z" style="fill:var(--carta)"/><path class="s-r" d="M193 92 H219 L222 104 H190 Z"/><path class="s-l" d="M180 118 H232"/>'
        '<rect class="s-l" x="244" y="30" width="44" height="76" rx="8" style="fill:var(--carta)"/><rect class="s-p" x="251" y="40" width="30" height="40" rx="3"/><circle class="s-l" cx="266" cy="94" r="4"/>'
        f'{NODO(30, 96)}<path class="s-t" d="M36 94 C60 80 78 98 96 110 M150 110 C170 96 182 80 196 74 M222 70 C232 62 240 58 251 58"/>',
        'Una buca nella strada, un cono stradale e un telefono che fotografa: la segnalazione'),

    'reclami-pa': svg(
        '<path class="s-l" d="M40 120 H200 V70 H40 Z" style="fill:var(--carta)"/><path class="s-l" d="M30 70 H210 M56 96 H112 M56 108 H96"/><rect class="s-p" x="132" y="84" width="52" height="28" rx="3"/><path class="s-l" d="M132 84 H184 V112 H132 Z M140 94 H176 M140 102 H166"/>'
        '<path class="s-l" d="M150 52 C150 40 166 40 166 52 Z" style="fill:var(--carta)"/><path class="s-l" d="M146 52 H170 M158 36 V32"/>'
        '<path class="s-l" d="M236 34 H290 V96 H236 Z" style="fill:var(--carta)"/><path class="s-l" d="M236 34 L263 62 L290 34"/>'
        f'{NODO(24, 112)}<path class="s-t" d="M30 110 C34 96 36 88 40 86 M210 96 C222 96 226 80 236 74"/><path class="s-t" d="M248 112 L258 122 L278 102"/>',
        'Lo sportello di un ufficio pubblico con il campanello, una pratica e una lettera che parte'),

    'burocrazia': svg(
        '<path class="s-l" d="M40 150 H150 V136 H40 Z M46 136 V122 H144 V136 M52 122 V108 H138 V122 M58 108 V94 H132 V108" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M64 94 V82 H126 V94" style="fill:var(--carta)"/><path class="s-l" d="M70 86 H120"/>'
        + persona(230, 150, 1.15) +
        '<rect class="s-l" x="252" y="96" width="30" height="46" rx="5" style="fill:var(--carta)"/><rect class="s-p" x="257" y="104" width="20" height="26" rx="2"/>'
        f'{NODO(24, 150, 5)}<path class="s-t" d="M30 148 C36 120 60 70 100 66 C140 62 160 96 190 110 C206 118 216 112 224 110 M250 112 C254 112 256 110 258 112"/>'
        '<path class="s-t" d="M262 118 L268 124 L280 110"/><path class="s-l" d="M300 70 H372 V130 H300 Z M300 82 H372" style="fill:var(--carta)"/><path class="s-t" d="M312 100 L322 110 L340 92"/><path class="s-l" d="M346 100 H362 M346 112 H358"/>'
        '<path class="s-t" d="M282 104 C290 100 294 98 300 98"/>',
        'Una persona con il telefono lascia alle spalle una pila di moduli: il filo rosso la porta a un documento già pronto e spuntato', '0 0 400 170'),
    'partecipazione': svg(
        '<ellipse class="s-l" cx="200" cy="150" rx="150" ry="14" style="fill:var(--carta)"/>'
        + persona(90, 140, 1.0) + persona(140, 132, 1.0, braccio='su') + persona(200, 128, 1.1, rossa=True) + persona(262, 132, 1.0, braccio='su') + persona(312, 140, 1.0) +
        '<rect class="s-l" x="160" y="22" width="80" height="44" rx="8" style="fill:var(--carta)"/><path class="s-l" d="M172 54 V42 M188 54 V34 M204 54 V46 M220 54 V30"/>'
        f'{NODO(24, 150, 5)}<path class="s-t" d="M30 148 C50 120 70 110 90 110 C110 110 120 100 140 100 S180 96 200 98 S240 100 262 100 S300 108 312 110 C330 112 350 120 370 130"/>'
        '<path class="s-t" d="M168 50 C180 44 194 46 206 40 S226 30 234 28"/>',
        'Cinque persone intorno a un tavolo, due con la mano alzata, unite dallo stesso filo rosso; sopra, un grafico: partecipare alle scelte con i dati', '0 0 400 170'),

    'raccolte-firme': svg(
        '<rect class="s-l" x="40" y="60" width="150" height="10" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M56 70 L48 130 M174 70 L182 130"/>'
        '<rect class="s-l" x="70" y="30" width="44" height="30" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M78 40 H106 M78 48 H98"/>'
        + persona(240, 130, 1.0) + persona(286, 124, 1.05, rossa=True) +
        '<rect class="s-l" x="254" y="76" width="18" height="30" rx="3" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M20 130 H300"/>'
        f'{NODO(24, 100, 5)}<path class="s-t" d="M30 100 C40 92 60 96 70 92 M114 46 C150 40 190 60 210 70 C224 78 240 84 254 88"/><path class="s-t" d="M150 52 C156 46 160 58 166 52"/>',
        'Un banchetto con un modulo e due persone che firmano dal telefono: le raccolte firme', '0 0 320 140'),

    'garanzia': svg(
        '<rect class="s-l" x="40" y="34" width="78" height="92" rx="6" style="fill:var(--carta)"/><circle class="s-l" cx="79" cy="86" r="24" style="fill:var(--carta)"/><circle class="s-p" cx="79" cy="86" r="15"/><path class="s-l" d="M48 50 H110 M54 42 H64"/>'
        '<path class="s-l" d="M150 70 L200 52 L250 70 L200 88 Z" style="fill:var(--carta)"/><path class="s-l" d="M150 70 V112 L200 130 L250 112 V70 M200 88 V130"/>'
        '<path class="s-l" d="M268 30 H300 V70 L295 66 L290 70 L285 66 L280 70 L275 66 L268 70 Z" style="fill:var(--carta)"/><path class="s-l" d="M274 40 H294 M274 48 H290"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 38 108 40 104 M118 70 C132 66 140 66 150 70 M250 70 C262 62 264 56 268 52"/><path class="s-t" d="M214 40 C228 28 248 30 258 40 M252 32 L258 40 L249 43"/>',
        'Una lavatrice, un pacco da restituire con la freccia del reso e lo scontrino: garanzia e recesso', '0 0 320 140'),
    'liste-attesa': svg(
        '<rect class="s-l" x="40" y="30" width="110" height="96" rx="6" style="fill:var(--carta)"/><path class="s-l" d="M40 52 H150 M66 22 V38 M124 22 V38 M58 70 H70 M86 70 H98 M114 70 H126 M58 90 H70 M86 90 H98 M58 108 H70"/>'
        '<circle class="s-p" cx="120" cy="92" r="10"/><circle class="s-l" cx="120" cy="92" r="10"/>'
        '<circle class="s-l" cx="232" cy="74" r="40" style="fill:var(--carta)"/><path class="s-l" d="M232 46 V74 L252 86"/>'
        + persona(296, 132, 0.9, rossa=True) +
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 36 108 40 104 M130 92 C160 92 176 96 192 82 M272 80 C280 84 284 90 288 96"/>',
        'Un calendario con una data cerchiata, un orologio e una persona in attesa: i tempi massimi delle visite', '0 0 320 140'),
    'progetti-comune': svg(
        '<path class="s-l" d="M36 70 L76 48 L116 70 Z" style="fill:var(--carta)"/><rect class="s-l" x="42" y="70" width="68" height="54" style="fill:var(--carta)"/><path class="s-l" d="M70 124 V100 H82 V124 M52 82 H62 M90 82 H100"/>'
        '<path class="s-l" d="M170 126 V22 M150 22 H286 M170 34 L190 22 M262 22 V58"/><rect class="s-l" x="252" y="58" width="20" height="14" style="fill:var(--carta)"/>'
        '<rect class="s-l" x="196" y="82" width="96" height="42" rx="3" style="fill:var(--carta)"/><circle class="s-p" cx="220" cy="103" r="12"/><path class="s-l" d="M240 96 H282 M240 106 H272 M240 116 H262"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 36 106 42 102 M110 104 C140 104 160 112 196 108"/>',
        'Un municipio, una gru e il cartello di un cantiere con il codice del progetto: i fondi europei nel tuo Comune', '0 0 320 140'),
    'bollette': svg(
        '<rect class="s-l" x="40" y="22" width="78" height="104" rx="5" style="fill:var(--carta)"/><path class="s-l" d="M52 40 H106 M52 52 H96 M52 64 H100 M52 98 H106"/><rect class="s-p" x="52" y="74" width="40" height="12" rx="2"/>'
        '<path class="s-l" d="M170 86 C152 74 154 40 178 36 C202 40 204 74 186 86 Z M172 92 H184 M173 100 H183" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M250 120 C228 112 230 86 246 70 C246 84 256 86 256 72 C272 88 274 112 250 120 Z" style="fill:var(--accento-tenue)"/>'
        '<path class="s-l" d="M290 40 V84 M280 74 L290 86 L300 74"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 36 104 40 98 M118 80 C134 80 146 70 156 64 M200 60 C226 48 270 40 286 42"/>',
        'Una bolletta, una lampadina, una fiamma del gas e una freccia che scende: quanto risparmi cambiando offerta', '0 0 320 140'),
    'imu': svg(
        '<path class="s-l" d="M40 72 L80 40 L120 72" style="fill:var(--carta)"/><rect class="s-l" x="48" y="72" width="64" height="52" style="fill:var(--carta)"/><path class="s-l" d="M74 124 V98 H90 V124"/><rect class="s-l" x="120" y="94" width="34" height="30" style="fill:var(--carta)"/>'
        '<rect class="s-l" x="176" y="26" width="64" height="98" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M186 42 H230 M186 54 H230 M186 66 H218 M186 90 H206 M210 90 H230 M186 104 H206 M210 104 H230"/><rect class="s-p" x="210" y="84" width="20" height="12"/>'
        '<rect class="s-l" x="254" y="44" width="50" height="50" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M254 58 H304 M266 38 V50 M292 38 V50"/><circle class="s-l" cx="279" cy="76" r="9"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 110 38 100 46 94 M154 108 C164 104 170 98 176 92 M240 70 C246 68 250 66 254 66"/>',
        'Una casa con il box, un modello F24 e un calendario con il 16 cerchiato: quanto paghi di IMU e quando', '0 0 320 140'),
    'eletti': svg(
        '<rect class="s-l" x="30" y="92" width="44" height="32" style="fill:var(--carta)"/><path class="s-l" d="M30 92 L52 78 L74 92 M48 124 V108 H56 V124"/>'
        '<rect class="s-l" x="88" y="78" width="50" height="46" style="fill:var(--carta)"/><path class="s-l" d="M98 90 V114 M113 90 V114 M128 90 V114"/>'
        '<rect class="s-l" x="152" y="62" width="58" height="62" style="fill:var(--carta)"/><path class="s-l" d="M162 76 V114 M181 76 V114 M200 76 V114"/>'
        '<path class="s-l" d="M226 124 V64 H290 V124 M234 64 C234 40 282 40 282 64" style="fill:var(--carta)"/><path class="s-l" d="M240 80 V114 M258 80 V114 M276 80 V114"/>'
        '<circle class="s-p" cx="294" cy="30" r="14"/><circle class="s-l" cx="294" cy="30" r="14"/>'
        f'{NODO(24, 132, 4)}<path class="s-t" d="M28 130 C60 132 100 130 140 130 C180 130 220 130 290 130"/>',
        'Cinque edifici dal municipio al Parlamento e la cerchia di stelle europea: chi ti rappresenta a ogni livello', '0 0 320 140'),
    'disdette': svg(
        '<rect class="s-l" x="40" y="54" width="92" height="56" rx="8" style="fill:var(--carta)"/><path class="s-l" d="M52 70 H96 M52 82 H84"/><rect class="s-p" x="100" y="88" width="22" height="14" rx="2"/>'
        '<path class="s-l" d="M150 30 L196 76 M196 30 L150 76"/><circle class="s-l" cx="146" cy="26" r="9" style="fill:var(--carta)"/><circle class="s-l" cx="200" cy="26" r="9" style="fill:var(--carta)"/>'
        '<rect class="s-l" x="214" y="70" width="86" height="54" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M214 70 L257 102 L300 70"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 38 108 44 106 M132 84 C150 84 160 60 173 53 M196 60 C214 66 224 74 230 82"/>',
        'Una tessera d\'abbonamento, una forbice aperta e una busta: disdire un contratto', '0 0 320 140'),
    'affitto': svg(
        '<rect class="s-l" x="48" y="24" width="64" height="102" rx="3" style="fill:var(--carta)"/><circle class="s-l" cx="100" cy="80" r="4"/><rect class="s-p" x="60" y="36" width="40" height="30" rx="2"/>'
        '<path class="s-l" d="M140 50 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M150 50 H186 M174 50 V60 M182 50 V58"/>'
        '<path class="s-l" d="M216 112 C200 112 196 90 214 82 C224 70 262 70 272 84 L286 84 L284 96 C280 104 276 108 270 112 Z" style="fill:var(--carta)"/><path class="s-l" d="M236 76 H252 M226 112 V122 M262 112 V122"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C36 110 40 104 48 100 M112 76 C124 70 128 62 130 56 M186 54 C204 60 214 70 224 78"/>',
        'Una porta di casa, le chiavi e un salvadanaio per il deposito: i diritti di chi è in affitto e di chi affitta', '0 0 320 140'),
    'condominio': svg(
        '<rect class="s-l" x="36" y="24" width="72" height="102" style="fill:var(--carta)"/><path class="s-l" d="M36 58 H108 M36 92 H108 M48 36 H60 M84 36 H96 M48 70 H60 M84 70 H96 M66 126 V104 H78 V126"/>'
        '<path class="s-l" d="M140 96 H232 M150 96 V122 M222 96 V122"/><rect class="s-p" x="168" y="84" width="34" height="10" rx="1"/>'
        '<path class="s-l" d="M266 40 V112 M246 112 H286 M240 52 H292 M240 52 L232 74 H248 Z M292 52 L284 74 H300 Z" style="fill:var(--carta)"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 112 34 108 36 104 M108 76 C130 80 150 82 168 86 M202 88 C220 80 230 70 240 62"/>',
        'Un piccolo condominio, il tavolo dell\'assemblea con il verbale e una bilancia: delibere, millesimi e conti', '0 0 320 140'),
    'pensione': svg(
        '<path class="s-l" d="M36 98 H140 M44 98 V124 M132 98 V124 M36 86 H140"/>'
        '<rect class="s-l" x="168" y="26" width="64" height="76" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M168 44 H232 M180 20 V32 M220 20 V32"/><circle class="s-p" cx="200" cy="72" r="13"/><circle class="s-l" cx="200" cy="72" r="13"/>'
        '<path class="s-l" d="M260 40 H300 M260 120 H300 M264 40 C264 70 296 70 296 80 C296 90 264 90 264 120 M296 40 C296 70 264 70 264 80" style="fill:none"/><path class="s-p" d="M270 112 L290 112 L280 100 Z"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C40 108 60 100 80 92 M140 90 C156 86 164 80 187 74 M213 72 C240 70 250 66 262 62"/>',
        'Una panchina, un calendario con un giorno cerchiato e una clessidra: quando vai in pensione', '0 0 320 140'),
    'tasse': svg(
        '<path class="s-l" d="M56 116 C36 116 30 88 52 80 C62 66 104 66 114 80 L128 80 L126 94 C122 104 116 110 108 116 Z" style="fill:var(--carta)"/><path class="s-l" d="M76 74 H94 M66 116 V126 M100 116 V126"/>'
        '<circle class="s-p" cx="150" cy="56" r="8"/><circle class="s-p" cx="174" cy="40" r="8"/>'
        '<path class="s-l" d="M206 28 H222 V40 H234 V56 H222 V68 H206 V56 H194 V40 H206 Z" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M250 84 H290 V118 H250 Z M270 84 V118" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M210 124 V92 M202 92 H226 L218 84 H210"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 106 36 98 40 92 M120 76 C136 66 140 60 144 58 M180 36 C190 34 194 40 196 44 M178 48 C210 70 236 84 250 96"/>',
        'Un salvadanaio da cui escono monete verso la croce della farmacia, un libro e un lampione: dove finiscono le tasse', '0 0 320 140'),
    'rischi': svg(
        '<path class="s-l" d="M30 120 L90 60 L118 82 L160 40 L210 120 Z" style="fill:var(--carta)"/><path class="s-l" d="M100 120 L112 104 L124 120 M140 120 L150 108 L160 120"/>'
        '<path class="s-l" d="M210 112 C230 104 250 120 270 112 C286 106 296 112 304 110 M210 124 C230 116 250 132 270 124 C286 118 296 124 304 122"/>'
        '<path class="s-l" d="M232 68 H272 V100 H232 Z M228 70 L252 50 L276 70" style="fill:var(--carta)"/><path class="s-l" d="M246 100 V86 H258 V100"/>'
        '<path class="s-p" d="M60 30 L66 42 L58 46 L66 58" style="fill:none;stroke:var(--accento);stroke-width:2.4"/>'
        f'{NODO(24, 128, 4)}<path class="s-t" d="M28 126 C60 126 80 112 100 104 M160 60 C190 56 214 60 232 72"/>',
        'Una collina con una frana, un fiume che scorre vicino a una casa e un segno di terremoto: i rischi del territorio', '0 0 320 140'),
    'scuole': svg(
        '<path class="s-l" d="M60 54 L150 24 L240 54" style="fill:var(--carta)"/><rect class="s-l" x="70" y="54" width="160" height="72" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M86 70 H106 V88 H86 Z M122 70 H142 V88 H122 Z M158 70 H178 V88 H158 Z M194 70 H214 V88 H194 Z M138 126 V102 H162 V126 M150 24 V8 M150 8 H170 V16 H150"/>'
        '<rect class="s-l" x="262" y="76" width="20" height="44" rx="6" style="fill:var(--accento-tenue)"/><path class="s-l" d="M268 76 V68 H280 M272 68 V62"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C46 116 56 112 70 108 M230 100 C244 100 252 96 262 96"/>',
        'Una scuola con la bandiera e un estintore accanto: la sicurezza degli edifici scolastici', '0 0 320 140'),
    'eredita': svg(
        '<rect class="s-l" x="40" y="44" width="80" height="74" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M40 60 H120 M54 76 H104 M54 88 H96 M54 100 H100"/>'
        '<circle class="s-l" cx="168" cy="72" r="10"/><path class="s-l" d="M176 78 L206 108 M196 98 L190 104 M202 104 L196 110"/>'
        '<rect class="s-l" x="230" y="34" width="62" height="70" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M230 52 H292 M244 28 V40 M278 28 V40"/><circle class="s-p" cx="252" cy="78" r="9"/><circle class="s-p" cx="274" cy="88" r="9"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 36 108 40 104 M120 82 C140 80 150 76 158 74 M206 108 C220 100 226 90 232 82"/>',
        'Una cartellina di documenti, un mazzo di chiavi e un calendario con due date cerchiate: le scadenze di un\'eredità', '0 0 320 140'),
    'lavoro': svg(
        '<rect class="s-l" x="36" y="50" width="96" height="70" style="fill:var(--carta)"/><path class="s-l" d="M36 50 L60 30 L84 50 L108 30 L132 50 M52 70 H72 V90 H52 Z M96 70 H116 V90 H96 Z"/>'
        '<rect class="s-l" x="160" y="40" width="56" height="74" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M170 56 H206 M170 68 H200 M170 80 H206 M170 92 H196"/>'
        '<circle class="s-l" cx="262" cy="70" r="30" style="fill:var(--carta)"/><path class="s-l" d="M262 48 V70 L278 80"/><circle class="s-p" cx="262" cy="70" r="4"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 36 108 36 104 M132 84 C144 82 150 80 160 78 M216 76 C226 74 228 72 232 70"/>',
        'Un capannone, una lettera e un orologio: i tempi e i diritti del lavoro', '0 0 320 140'),
    'disabilita': svg(
        '<circle class="s-l" cx="80" cy="96" r="24" style="fill:var(--carta)"/><circle class="s-l" cx="80" cy="40" r="9"/><path class="s-l" d="M80 50 V78 H104 L112 102 M80 62 H100"/>'
        '<path class="s-l" d="M140 120 L230 84 H300"/>'
        '<rect class="s-l" x="186" y="28" width="58" height="40" rx="5" style="fill:var(--carta)"/><path class="s-l" d="M196 42 H234 M196 54 H222"/><circle class="s-p" cx="270" cy="50" r="12"/><path class="s-l" d="M264 50 L268 54 L276 46"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C40 114 48 110 56 108 M112 102 C140 96 160 80 186 56"/>',
        'Una carrozzina, una rampa e un documento approvato: permessi e agevolazioni per la disabilità', '0 0 320 140'),
    'cartelle': svg(
        '<rect class="s-l" x="40" y="40" width="90" height="62" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M40 40 L85 76 L130 40"/><rect class="s-p" x="96" y="84" width="26" height="10" rx="2"/>'
        '<path class="s-l" d="M170 34 H206 M170 118 H206 M174 34 C174 64 202 64 202 76 C202 88 174 88 174 118 M202 34 C202 64 174 64 174 76" style="fill:none"/>'
        '<rect class="s-l" x="232" y="40" width="64" height="74" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M242 56 H286 M242 68 H280 M242 80 H286 M242 96 H262"/><path class="s-l" d="M266 104 L274 112 L292 92"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 38 106 44 102 M130 70 C150 70 160 70 172 72 M204 76 C216 76 224 76 232 78"/>',
        'Una busta, una clessidra e una lettera pronta: cosa fare con una cartella o un avviso', '0 0 320 140'),
    'lavori-casa': svg(
        '<path class="s-l" d="M36 70 L84 34 L132 70" style="fill:var(--carta)"/><rect class="s-l" x="46" y="70" width="76" height="54" style="fill:var(--carta)"/><path class="s-l" d="M60 84 H80 V104 H60 Z M92 124 V96 H110 V124"/>'
        '<path class="s-l" d="M156 120 L176 40 M196 120 L176 40 M162 96 H190 M166 76 H186 M170 58 H182"/>'
        '<rect class="s-l" x="222" y="44" width="70" height="70" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M222 62 H292 M236 38 V50 M278 38 V50 M232 74 H246 M252 74 H266 M272 74 H286 M232 90 H246 M252 90 H266 M272 90 H286 M232 104 H246"/><circle class="s-p" cx="259" cy="104" r="6"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C38 112 42 108 46 104 M122 90 C140 86 150 80 160 76 M192 80 C206 80 214 80 222 80"/>',
        'Una casa, una scala da lavori e un calendario a dieci caselle: le detrazioni per i lavori in casa', '0 0 320 140'),
    'banca': svg(
        '<path class="s-l" d="M40 54 L100 26 L160 54 Z" style="fill:var(--carta)"/><path class="s-l" d="M50 54 V108 M74 54 V108 M98 54 V108 M122 54 V108 M146 54 V108 M40 108 H160 M36 118 H164"/>'
        '<rect class="s-l" x="196" y="40" width="64" height="44" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M196 40 L228 64 L260 40"/>'
        '<path class="s-l" d="M210 104 C200 104 196 90 208 86 C214 78 238 78 244 86 L254 86 L252 96 C250 100 246 104 240 106 Z" style="fill:var(--carta)"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 116 36 116 36 116 M164 84 C180 76 186 66 196 62 M260 62 C276 70 280 84 270 96"/>',
        'Una banca con le colonne, una busta e un salvadanaio: i reclami e i diritti con la banca', '0 0 320 140'),
    'sanita': svg(
        '<rect class="s-l" x="40" y="44" width="104" height="80" style="fill:var(--carta)"/><path class="s-l" d="M80 64 H104 M92 52 V76"/><path class="s-l" d="M56 92 H72 V108 H56 Z M112 92 H128 V108 H112 Z M84 124 V100 H100 V124"/>'
        '<rect class="s-l" x="176" y="34" width="64" height="84" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M186 50 H230 M186 62 H222 M186 74 H230"/><path class="s-p" d="M198 92 H218 V100 H198 Z"/>'
        '<rect class="s-l" x="262" y="52" width="40" height="40" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M262 64 H302"/><circle class="s-l" cx="282" cy="80" r="7"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 38 106 40 104 M144 84 C156 82 166 80 176 78 M240 76 C250 74 256 72 262 72"/>',
        'Un ospedale, una cartella clinica e un calendario con il settimo giorno cerchiato: i diritti in sanità', '0 0 320 140'),
    'voto': svg(
        '<rect class="s-l" x="40" y="40" width="44" height="80" style="fill:var(--carta)"/><rect class="s-l" x="96" y="40" width="44" height="80" style="fill:var(--carta)"/><path class="s-l" d="M40 52 H84 M96 52 H140"/>'
        '<rect class="s-l" x="176" y="64" width="64" height="54" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M196 64 V56 H220 V64 M188 82 H228"/>'
        '<rect class="s-l" x="258" y="50" width="44" height="30" rx="3" style="fill:var(--accento-tenue)"/><path class="s-l" d="M266 60 H294 M266 70 H284"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 114 36 110 40 108 M140 88 C154 88 164 88 176 88 M240 84 C248 78 252 72 258 68"/>',
        'Due cabine elettorali, un\'urna e una tessera elettorale: come si vota', '0 0 320 140'),
    'per-te': svg(
        '<circle class="s-l" cx="66" cy="62" r="26" style="fill:var(--carta)"/><path class="s-l" d="M66 88 L66 120 M52 120 H80"/><circle class="s-p" cx="66" cy="62" r="10"/>'
        '<rect class="s-l" x="150" y="18" width="150" height="112" rx="8" style="fill:var(--carta)"/>'
        '<rect class="s-p" x="164" y="32" width="56" height="10" rx="3"/><path class="s-l" d="M164 54 H286 M164 64 H252"/>'
        '<rect class="s-l" x="164" y="78" width="56" height="38" rx="4"/><rect class="s-l" x="230" y="78" width="56" height="38" rx="4"/><path class="s-l" d="M172 90 H210 M172 100 H200 M238 90 H276 M238 100 H262"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C38 110 40 100 44 92 M92 62 C110 62 124 50 150 48 M258 116 C258 124 254 130 248 134"/>',
        'Un segnaposto sul Comune e una scheda che si riempie di riquadri: quello che vale per te', '0 0 320 140'),
    'raccolta': svg(
        '<path class="s-l" d="M36 50 H84 M40 50 L44 126 H76 L80 50 M52 42 H68 V50" style="fill:var(--carta)"/><path class="s-l" d="M52 64 V112 M68 64 V112"/>'
        '<path class="s-l" d="M98 58 H146 M102 58 L106 126 H138 L142 58 M114 50 H130 V58" style="fill:var(--carta)"/><circle class="s-p" cx="122" cy="92" r="12"/>'
        '<path class="s-l" d="M160 66 H208 M164 66 L168 126 H200 L204 66 M176 58 H192 V66" style="fill:var(--carta)"/><path class="s-l" d="M176 84 L192 108 M192 84 L176 108"/>'
        '<rect class="s-l" x="226" y="30" width="72" height="80" rx="6" style="fill:var(--carta)"/><path class="s-l" d="M226 50 H298 M244 22 V36 M280 22 V36 M238 64 H248 M256 64 H266 M274 64 H284 M238 80 H248 M256 80 H266 M238 96 H248"/>'
        '<circle class="s-l" cx="279" cy="80" r="9"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 36 106 40 100 M80 90 C88 90 94 92 102 92 M142 92 C150 92 156 94 166 94 M204 96 C216 96 230 90 240 84 C252 78 262 76 270 78"/>',
        'Tre bidoni della raccolta differenziata e un calendario con un giorno cerchiato: chi raccoglie i rifiuti e quando', '0 0 320 140'),
    'truffe': svg(
        '<rect class="s-l" x="56" y="16" width="70" height="116" rx="10" style="fill:var(--carta)"/><path class="s-l" d="M82 122 H100"/>'
        '<path class="s-l" d="M66 36 H116 V70 H80 L72 78 V70 H66 Z" style="fill:var(--carta)"/><path class="s-p" d="M72 46 H110 V52 H72 Z"/><path class="s-l" d="M72 60 H100"/>'
        '<path class="s-l" d="M170 10 V60 C170 78 196 78 196 60 V54"/><path class="s-l" d="M196 54 L190 62 M196 54 L202 62"/>'
        '<circle class="s-l" cx="256" cy="80" r="26" style="fill:var(--carta);fill-opacity:.85"/><path class="s-l" d="M274 98 L298 122"/><path class="s-t" d="M244 80 H268"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C40 110 48 104 56 100 M126 54 C150 60 156 70 170 66 M206 80 C218 80 222 80 230 80"/>',
        'Un telefono con un messaggio, un amo da pesca e una lente che esamina il link: riconoscere le truffe', '0 0 320 140'),

    'governa': svg(
        '<path class="s-l" d="M70 50 L160 18 L250 50 Z" style="fill:var(--carta)"/><path class="s-l" d="M80 54 H240 M92 58 V110 M124 58 V110 M156 58 V110 M188 58 V110 M220 58 V110 M70 114 H250 M62 122 H258"/>'
        '<path class="s-l" d="M160 18 V4"/><path class="s-r" d="M161 4 H180 L174 9 L180 14 H161 Z"/>',
        'Un palazzo pubblico con la bandiera', '0 0 320 130'),
    'controlla': svg(
        '<path class="s-l" d="M80 18 H186 L200 32 V118 H80 Z" style="fill:var(--carta)"/><path class="s-l" d="M96 44 H184 M96 60 H184 M96 76 H160 M96 92 H176"/>'
        '<circle class="s-l" cx="200" cy="84" r="30" style="fill:var(--carta);fill-opacity:.85"/><path class="s-t" d="M184 80 H216 M190 92 H208"/><path class="s-l" d="M222 106 L250 126"/>',
        'Una lente d\'ingrandimento su un documento pubblico', '0 0 320 130'),
    'organizza': svg(
        '<circle class="s-l" cx="100" cy="46" r="14" style="fill:var(--carta)"/><path class="s-l" d="M74 104 C74 78 126 78 126 104 Z" style="fill:var(--carta)"/>'
        '<circle class="s-l" cx="160" cy="40" r="15" style="fill:var(--carta)"/><path class="s-p" d="M132 104 C132 74 188 74 188 104 Z"/><path class="s-l" d="M132 104 C132 74 188 74 188 104 Z"/>'
        '<circle class="s-l" cx="220" cy="46" r="14" style="fill:var(--carta)"/><path class="s-l" d="M194 104 C194 78 246 78 246 104 Z" style="fill:var(--carta)"/>'
        '<path class="s-t" d="M100 60 C120 116 200 116 220 60"/><path class="s-l" d="M60 116 H260"/>',
        'Tre persone legate dallo stesso filo', '0 0 320 130'),
    'diritto': svg(
        '<path class="s-l" d="M120 22 H200 V104 H120 Z" style="fill:var(--carta)"/><path class="s-l" d="M134 42 H186 M134 56 H186 M134 70 H170"/><path class="s-t" d="M136 86 L146 96 L166 76"/>'
        '<path class="s-l" d="M70 112 C96 100 110 104 130 108 H190 C200 108 200 120 190 120 H150 M90 124 C120 132 200 132 250 112 C258 108 254 98 246 100 L206 110"/>',
        'Una mano aperta che riceve un documento con la spunta', '0 0 320 130'),

    'dichiarazione': svg(
        '<path class="s-l" d="M40 70 H130 V120 H40 Z M40 70 L56 56 H146 L130 70 M146 56 V106 L130 120" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M62 70 V40 L68 44 L74 40 L80 44 L86 40 V70 M66 52 H82 M66 60 H78"/><path class="s-l" d="M96 70 V46 H118 V70 M100 54 H114"/>'
        '<rect class="s-l" x="168" y="38" width="62" height="78" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M168 54 H230"/><text class="s-testo" x="181" y="86">730</text>'
        '<rect class="s-l" x="250" y="36" width="50" height="50" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M250 50 H300 M262 30 V42 M288 30 V42"/><circle class="s-p" cx="275" cy="68" r="10"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 36 106 40 100 M146 80 C156 80 160 78 168 76 M230 70 C240 68 244 66 250 64"/>',
        'Una scatola di ricevute e scontrini, una cartellina con scritto 730 e un calendario con un giorno cerchiato', '0 0 320 140'),
    'isee': svg(
        '<path class="s-l" d="M160 30 V112 M130 118 H190 M96 46 H224 M160 30 L156 24 H164 Z"/>'
        '<path class="s-l" d="M96 46 L76 86 H116 Z M224 46 L204 86 H244 Z"/>'
        '<path class="s-l" d="M84 86 V72 L96 62 L108 72 V86" style="fill:var(--carta)"/><rect class="s-l" x="210" y="70" width="28" height="16" rx="2" style="fill:var(--carta)"/><path class="s-l" d="M214 66 H234 V70"/>'
        '<rect class="s-l" x="258" y="40" width="44" height="40" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M266 54 H294 M280 46 V62 M266 70 H294"/><circle class="s-p" cx="280" cy="94" r="8"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C44 112 56 100 76 90 M244 86 C252 84 256 80 258 76"/>',
        'Una bilancia con una casetta su un piatto e un salvadanaio sull\'altro, accanto a un foglio con una divisione: la stima dell\'ISEE', '0 0 320 140'),
    'telemarketing': svg(
        '<rect class="s-l" x="56" y="30" width="44" height="80" rx="8" style="fill:var(--carta)"/><path class="s-l" d="M70 100 H86 M64 44 H92 V86 H64 Z"/>'
        '<path class="s-l" d="M108 44 C116 52 116 64 108 72 M118 36 C130 50 130 66 118 80 M38 44 C30 52 30 64 38 72"/>'
        '<rect class="s-l" x="150" y="44" width="74" height="52" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M150 44 L187 72 L224 44"/><circle class="s-p" cx="220" cy="92" r="12"/><path class="s-l" d="M214 92 H226"/>'
        '<path class="s-l" d="M244 40 H296 V108 H244 Z M270 40 V108 M252 54 H264 M252 66 H264 M276 54 H288 M276 66 H288"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C40 112 48 108 56 104 M100 96 C120 96 136 90 150 82 M224 70 C232 66 238 62 244 60"/>',
        'Un telefono che squilla, una lettera con il cartello di stop e un registro aperto: lo stop alle telefonate commerciali', '0 0 320 140'),
    'incidente': svg(
        '<path class="s-l" d="M34 96 V80 L46 66 H86 L98 80 H108 V96 Z" style="fill:var(--carta)"/><circle class="s-l" cx="54" cy="98" r="8"/><circle class="s-l" cx="94" cy="98" r="8"/>'
        '<path class="s-l" d="M176 96 V80 L164 66 H124 L112 80 H110 V96 Z" style="fill:var(--carta)"/><circle class="s-l" cx="128" cy="98" r="8"/><circle class="s-l" cx="164" cy="98" r="8"/><path class="s-l" d="M104 74 L110 70 L108 78 L114 76"/>'
        '<rect class="s-l" x="200" y="34" width="54" height="72" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M200 50 H254 M227 50 V106 M206 62 H220 M234 62 H248 M206 74 H220 M234 74 H248"/>'
        '<rect class="s-l" x="266" y="50" width="40" height="40" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M266 62 H306"/><circle class="s-p" cx="286" cy="78" r="8"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C30 112 32 108 36 104 M176 86 C186 84 192 80 200 76 M254 70 C258 70 262 70 266 70"/>',
        'Due auto che si sono toccate, il modulo della constatazione amichevole e un calendario con il giorno dell\'offerta cerchiato', '0 0 320 140'),
    'colf-badanti': svg(
        '<path class="s-l" d="M30 92 H170 M46 92 V122 M154 92 V122"/>'
        '<path class="s-l" d="M60 92 V76 H80 V92 M80 80 C88 80 88 88 80 88" style="fill:var(--carta)"/>'
        '<rect class="s-l" x="98" y="58" width="50" height="34" rx="2" style="fill:var(--carta)"/><path class="s-l" d="M106 68 H140 M106 76 H134"/>'
        '<rect class="s-l" x="190" y="34" width="54" height="54" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M190 48 H244 M202 28 V40 M232 28 V40 M200 60 H210 M216 60 H226 M232 60 H240 M200 74 H210"/><circle class="s-p" cx="205" cy="60" r="7"/><circle class="s-p" cx="236" cy="74" r="7"/>'
        '<path class="s-l" d="M262 96 C262 80 274 72 286 72 C298 72 306 80 306 96 Z M280 76 H292" style="fill:var(--carta)"/><path class="s-l" d="M270 96 V104 M298 96 V104"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 108 36 100 46 96 M148 74 C166 70 176 64 190 60 M244 70 C254 74 260 80 264 86"/>',
        'Un tavolo di cucina con una tazza e la lettera di assunzione, un calendario con le scadenze dei contributi e un salvadanaio', '0 0 320 140'),
    'naspi': svg(
        '<path class="s-l" d="M40 110 H290"/>'
        '<rect class="s-l" x="56" y="44" width="26" height="66" rx="3" style="fill:var(--carta)"/><rect class="s-l" x="92" y="54" width="26" height="56" rx="3" style="fill:var(--carta)"/>'
        '<rect class="s-l" x="128" y="64" width="26" height="46" rx="3" style="fill:var(--carta)"/><rect class="s-l" x="164" y="74" width="26" height="36" rx="3" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M56 56 H82 M56 68 H82 M92 66 H118 M92 78 H118 M128 76 H154 M164 86 H190"/>'
        '<rect class="s-l" x="220" y="30" width="62" height="62" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M220 46 H282 M234 24 V36 M268 24 V36"/><text class="s-testo" x="238" y="78">68</text><circle class="s-l" cx="251" cy="72" r="16" style="stroke:var(--accento)"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C38 116 46 112 56 108 M190 92 C200 86 210 74 220 66"/>',
        'Colonne di monete che scendono piano e un calendario con il giorno 68 cerchiato: la NASpI e la sua domanda', '0 0 320 140'),
    'comprare-casa': svg(
        '<path class="s-l" d="M44 112 V70 L92 34 L140 70 V112 Z" style="fill:var(--carta)"/><path class="s-l" d="M80 112 V84 H104 V112 M54 78 H70 V94 H54 Z M114 78 H130 V94 H114 Z"/>'
        '<circle class="s-l" cx="176" cy="60" r="12"/><path class="s-l" d="M186 66 L214 90 M206 84 L200 90 M212 90 L206 96"/>'
        '<rect class="s-l" x="234" y="32" width="58" height="78" rx="6" style="fill:var(--carta)"/><rect class="s-l" x="242" y="40" width="42" height="18" rx="2"/><text class="s-testo" x="250" y="54">2%</text>'
        '<path class="s-l" d="M244 70 H254 M262 70 H272 M244 82 H254 M262 82 H272 M244 94 H254 M262 94 H272"/><circle class="s-p" cx="282" cy="94" r="6"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 114 38 112 44 110 M140 82 C152 78 158 72 164 66 M214 92 C222 92 228 90 234 88"/>',
        'Una casa, un mazzo di chiavi e una calcolatrice con il 2 per cento: le imposte della prima casa', '0 0 320 140'),
    'auto': svg(
        '<path class="s-l" d="M36 104 V84 L54 64 H118 L138 84 H150 V104 Z" style="fill:var(--carta)"/><circle class="s-l" cx="62" cy="106" r="10"/><circle class="s-l" cx="124" cy="106" r="10"/><path class="s-l" d="M60 82 L68 70 H92 V82 Z M98 70 H114 L126 82 H98 Z"/>'
        '<circle class="s-p" cx="108" cy="76" r="5"/>'
        '<rect class="s-l" x="186" y="30" width="96" height="70" rx="4" style="fill:var(--carta)"/><path class="s-l" d="M186 46 H282 M206 24 V36 M262 24 V36 M200 60 H212 M224 60 H236 M248 60 H260 M200 76 H212 M224 76 H236 M248 76 H260 M200 90 H212"/>'
        '<circle class="s-l" cx="206" cy="60" r="8" style="stroke:var(--accento)"/><circle class="s-l" cx="254" cy="76" r="8" style="stroke:var(--accento)"/><circle class="s-l" cx="206" cy="90" r="8" style="stroke:var(--accento)"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 112 34 108 36 104 M150 92 C164 86 174 76 186 68"/>',
        'Un\'utilitaria con il tagliando sul parabrezza e un calendario con tre giorni cerchiati: bollo, assicurazione e revisione', '0 0 320 140'),
    'amministratore-sostegno': svg(
        '<circle class="s-l" cx="70" cy="44" r="12" style="fill:var(--carta)"/><path class="s-l" d="M70 56 V92 M70 66 L54 82 M70 66 L90 74 M70 92 L60 118 M70 92 L80 118 M54 82 V118"/>'
        '<circle class="s-l" cx="118" cy="40" r="12" style="fill:var(--carta)"/><path class="s-l" d="M118 52 V92 M118 64 L92 74 M118 64 L136 78 M118 92 L108 118 M118 92 L128 118"/>'
        '<rect class="s-l" x="170" y="30" width="64" height="84" rx="3" style="fill:var(--carta)"/><path class="s-l" d="M182 46 H222 M182 58 H222 M182 70 H210"/><circle class="s-p" cx="216" cy="96" r="11"/><path class="s-l" d="M210 96 L214 100 L222 92"/>'
        '<path class="s-l" d="M276 34 V104 M256 104 H296 M256 50 H296 M256 50 L248 72 H264 Z M296 50 L288 72 H304 Z"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C36 112 42 108 54 104 M136 78 C150 76 160 72 170 70 M234 70 C244 66 250 62 256 58"/>',
        'Una persona che ne sostiene un\'altra, un ricorso approvato e la bilancia della giustizia: l\'amministratore di sostegno', '0 0 320 140'),
    'universita': svg(
        '<path class="s-l" d="M40 60 L96 38 L152 60 L96 82 Z" style="fill:var(--carta)"/><path class="s-l" d="M64 70 V94 C80 104 112 104 128 94 V70 M152 60 V86"/><circle class="s-r" cx="152" cy="90" r="4"/>'
        '<path class="s-l" d="M176 104 V50 C190 44 206 44 220 50 C234 44 250 44 264 50 V104 C250 98 234 98 220 104 C206 98 190 98 176 104 Z M220 50 V104" style="fill:var(--carta)"/>'
        '<path class="s-l" d="M186 62 H210 M186 72 H206 M230 62 H254 M230 72 H250"/>'
        '<circle class="s-l" cx="286" cy="56" r="10"/><path class="s-l" d="M286 66 V104 M286 84 H296 M286 96 H294"/><circle class="s-p" cx="286" cy="56" r="4"/>'
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C40 110 52 100 64 94 M152 92 C162 96 170 98 176 98 M264 74 C270 70 274 66 276 62"/>',
        'Il tocco della laurea, un libro aperto e una chiave della residenza: tasse e borse di studio dell\'università', '0 0 320 140'),
}

# Scene dei venti strumenti del 13/12/2026 sera
CARTA = 'style="fill:var(--carta)"'
ROSSO = 'style="stroke:var(--accento)"'
def cal(x, y, testo=None, cerchio=True, w=62):
    s = f'<rect class="s-l" x="{x}" y="{y}" width="{w}" height="{w}" rx="4" {CARTA}/><path class="s-l" d="M{x} {y+16} H{x+w} M{x+14} {y-6} V{y+6} M{x+w-14} {y-6} V{y+6}"/>'
    if testo:
        s += f'<text class="s-testo" x="{x+w/2-8 if len(testo)>1 else x+w/2-4}" y="{y+46}">{testo}</text>'
        if cerchio:
            s += f'<circle class="s-l" cx="{x+w/2}" cy="{y+40}" r="14" {ROSSO}/>'
    return s

SCENE.update({
    'reversibilita': svg(
        f'<rect class="s-l" x="44" y="50" width="86" height="56" rx="3" {CARTA}/><path class="s-l" d="M44 50 L87 82 L130 50"/><text class="s-testo" x="70" y="100">INPS</text>'
        + cal(160, 34, '1') + persona(268, 112) + '<rect class="s-l" x="282" y="86" width="12" height="20" rx="3"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C36 112 40 108 44 104 M130 78 C142 74 150 70 160 66 M222 70 C234 74 242 80 252 88"/>',
        'Una busta dell\'INPS, un calendario con il primo del mese cerchiato e un ragazzo con lo zaino: la pensione di reversibilità', '0 0 320 140'),
    'testamento': svg(
        f'<rect class="s-l" x="44" y="28" width="70" height="88" rx="3" {CARTA}/><path class="s-l" d="M54 44 C64 40 74 48 84 44 C92 41 98 46 104 44 M54 58 C66 54 76 62 88 58 C94 56 100 60 104 58 M54 72 C64 68 74 76 84 72 M70 100 C78 94 86 104 98 98"/>'
        '<path class="s-l" d="M122 108 L152 66 L160 72 L130 114 Z"/>'
        f'<circle class="s-l" cx="232" cy="72" r="34" {CARTA}/><path class="s-p" d="M232 72 L262 88 A34 34 0 0 1 200 84 Z" style="opacity:.35"/><path class="s-l" d="M232 72 V38 M232 72 L262 88 M232 72 L200 84"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 114 38 112 44 110 M160 70 C176 70 188 72 198 74"/>',
        'Un foglio scritto a mano, una penna e una torta divisa in fette con la quota disponibile più chiara: fare testamento', '0 0 320 140'),
    'infortunio': svg(
        f'<rect class="s-l" x="44" y="94" width="58" height="22" rx="2" {CARTA}/>' + persona(73, 94) + '<path class="s-l" d="M60 80 L82 88 L92 76" style="stroke:var(--accento)"/>'
        f'<rect class="s-l" x="130" y="34" width="56" height="74" rx="3" {CARTA}/><path class="s-l" d="M140 50 H176 M140 62 H176 M140 74 H164"/><circle class="s-p" cx="170" cy="94" r="9"/>'
        + cal(220, 34, '2')
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 116 38 112 44 108 M102 100 C112 96 122 90 130 86 M186 70 C198 68 210 66 220 64"/>',
        'Una persona con il braccio al collo seduta su una cassa, il certificato con il timbro e un calendario con il secondo giorno cerchiato: l\'infortunio sul lavoro', '0 0 320 140'),
    'denuncia': svg(
        f'<rect class="s-l" x="40" y="32" width="108" height="82" rx="2" {CARTA}/><path class="s-l" d="M40 32 L94 18 L148 32 M56 46 H132 V98 H56 Z M94 46 V98"/>'
        f'<rect class="s-l" x="174" y="40" width="50" height="66" rx="3" {CARTA}/><path class="s-l" d="M184 54 H214 M184 66 H214 M184 78 H204"/><path class="s-l" d="M208 104 L230 80 L236 85 L214 109 Z"/>'
        f'<rect class="s-l" x="250" y="38" width="56" height="30" rx="4" {CARTA}/><text class="s-testo" x="258" y="59">1522</text><path class="s-l" d="M278 68 V112"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 116 36 114 40 112 M148 80 C158 78 166 76 174 74 M224 60 C234 58 242 56 250 54"/>',
        'La finestra di una caserma, il foglio della querela con la penna e il cartello del 1522: denuncia e querela', '0 0 320 140'),
    'pignoramento': svg(
        f'<rect class="s-l" x="36" y="56" width="72" height="48" rx="3" {CARTA}/><path class="s-l" d="M36 56 L72 82 L108 56"/>'
        '<path class="s-l" d="M176 32 V108 M152 108 H200 M144 44 H208 M144 44 L132 72 H156 Z M208 44 L198 70 H218 Z"/><circle class="s-p" cx="144" cy="62" r="10"/><circle class="s-l" cx="208" cy="64" r="4"/>'
        f'<rect class="s-l" x="240" y="34" width="54" height="74" rx="3" {CARTA}/><path class="s-l" d="M250 50 L254 54 L260 46 M266 50 H284 M250 68 L254 72 L260 64 M266 68 H284 M250 86 L254 90 L260 82 M266 86 H284"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 112 34 108 36 102 M108 78 C118 74 126 70 132 66 M218 64 C226 62 234 60 240 58"/>',
        'Una busta dell\'ufficiale giudiziario, una bilancia con una moneta grande e una piccola e la lista dei mobili che non si toccano: il pignoramento', '0 0 320 140'),
    'privacy': svg(
        f'<rect class="s-l" x="40" y="30" width="64" height="84" rx="3" {CARTA}/><path class="s-l" d="M40 86 H104 M64 100 H80"/><rect class="s-l" x="32" y="56" width="80" height="24" rx="2" {CARTA}/><path class="s-l" d="M64 68 H80"/>'
        f'<rect class="s-l" x="138" y="38" width="72" height="48" rx="3" {CARTA}/><circle class="s-l" cx="156" cy="56" r="7"/><path class="s-l" d="M170 52 H200 M170 62 H196 M148 74 H200"/>'
        '<rect class="s-p" x="166" y="92" width="34" height="14" rx="3" transform="rotate(-12 183 99)"/>'
        f'<path class="s-l" d="M304 30 V112"/><rect class="s-l" x="246" y="44" width="40" height="22" rx="3" {CARTA}/><circle class="s-l" cx="292" cy="55" r="6"/><path class="s-l" d="M258 66 L252 86 M242 86 H264"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 104 32 90 32 80 M112 68 C122 64 130 62 138 60 M210 62 C224 58 236 56 246 54"/>',
        'Uno schedario aperto, la scheda con i tuoi dati, una gomma che cancella e una telecamera girata verso il muro: i tuoi dati personali', '0 0 320 140'),
    'documenti': svg(
        f'<rect class="s-l" x="38" y="40" width="80" height="50" rx="5" {CARTA}/><circle class="s-l" cx="58" cy="62" r="9"/><path class="s-l" d="M74 56 H108 M74 66 H104 M48 80 H108"/><rect class="s-p" x="96" y="44" width="14" height="10" rx="2"/>'
        f'<rect class="s-l" x="136" y="30" width="52" height="72" rx="4" {CARTA}/><circle class="s-l" cx="162" cy="58" r="12"/><path class="s-l" d="M150 58 H174 M162 46 C156 52 156 64 162 70 C168 64 168 52 162 46 M148 86 H176"/>'
        f'<rect class="s-l" x="212" y="36" width="56" height="56" rx="4" {CARTA}/><path class="s-l" d="M212 50 H268 M224 30 V42 M256 30 V42 M228 84 V72 H252 V84 Z M240 72 V64"/><circle class="s-r" cx="240" cy="61" r="3"/>'
        f'<rect class="s-l" x="276" y="78" width="34" height="22" rx="3" {CARTA}/><path class="s-l" d="M282 86 H302 M282 94 H296"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 108 34 98 38 90 M118 66 C126 62 130 60 136 58 M188 62 C198 60 206 60 212 60 M268 82 C272 82 274 84 276 86"/>',
        'Una carta d\'identità elettronica, un passaporto, un calendario con la torta del compleanno e una patente: i documenti e le loro scadenze', '0 0 320 140'),
    'tari': svg(
        f'<rect class="s-l" x="38" y="32" width="84" height="64" {CARTA}/><path class="s-l" d="M80 32 V66 H122 M38 66 H62"/><path class="s-l" d="M38 108 H122 M38 104 V112 M122 104 V112" {ROSSO}/>'
        f'<rect class="s-l" x="146" y="30" width="58" height="80" rx="3" {CARTA}/><path class="s-l" d="M156 44 H194 M156 56 H194 M156 68 H184"/><text class="s-testo" x="170" y="96">€</text><circle class="s-l" cx="175" cy="90" r="12" {ROSSO}/>'
        f'<path class="s-l" d="M226 62 H254 L250 108 H230 Z M262 62 H290 L286 108 H266 Z" {CARTA}/><path class="s-l" d="M224 62 H256 M260 62 H292 M236 56 H244 M272 56 H280"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 112 34 104 38 96 M122 66 C132 64 140 62 146 62 M204 74 C212 74 218 72 226 72"/>',
        'La pianta di una casa con il metro, l\'avviso della TARI con la cifra cerchiata e i bidoni della differenziata: quanto paghi di TARI', '0 0 320 140'),
    'separazione': svg(
        persona(70, 110) + persona(130, 110)
        + f'<path class="s-l" d="M206 48 V30 L222 20 L238 30 V48 Z" {CARTA}/><path class="s-l" d="M216 48 V40 H228 V48"/>'
        '<path class="s-l" d="M204 80 H240 M210 80 V90 M234 80 V90 M214 76 L220 66 M224 76 L230 66"/>'
        f'<path class="s-l" d="M202 104 L222 96 L242 104 Z" {CARTA}/><path class="s-l" d="M206 106 V124 M222 106 V124 M238 106 V124 M200 126 H244"/>'
        + cal(262, 50, '6', False, 44)
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C70 120 120 92 164 80 M164 80 C180 64 190 50 200 42 M164 80 C178 82 190 84 200 86 M164 80 C178 96 188 106 198 112"/>',
        'Due persone e un filo che si divide in tre sentieri: il Comune, gli avvocati e il tribunale. Accanto, un calendario con sei mesi: separazione e divorzio', '0 0 320 140'),
    'residenza': svg(
        f'<rect class="s-l" x="40" y="44" width="36" height="68" rx="2" {CARTA}/><circle class="s-l" cx="68" cy="80" r="2"/>'
        f'<rect class="s-l" x="96" y="82" width="42" height="30" {CARTA}/><rect class="s-l" x="104" y="56" width="30" height="26" {CARTA}/><path class="s-l" d="M96 94 H138 M104 68 H134"/>'
        '<circle class="s-l" cx="172" cy="40" r="8"/><path class="s-l" d="M180 40 H200 M192 40 V48 M198 40 V46"/>'
        f'<path class="s-l" d="M220 112 V62 L258 34 L296 62 V112 Z" {CARTA}/><rect class="s-l" x="246" y="80" width="24" height="32" rx="2"/>'
        '<rect class="s-p" x="150" y="70" width="12" height="8" rx="1"/><rect class="s-p" x="198" y="80" width="12" height="8" rx="1"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 114 38 112 40 108 M76 64 C110 50 150 66 180 76 C204 84 228 92 246 96"/>',
        'Una porta vecchia, gli scatoloni, la chiave nuova e una casa nuova legate da un filo con le lettere da spedire: il cambio di residenza', '0 0 320 140'),
    'nascita': svg(
        f'<rect class="s-l" x="40" y="30" width="80" height="78" rx="4" {CARTA}/><path class="s-l" d="M40 46 H120 M56 24 V36 M104 24 V36 M52 60 H60 M70 60 H78 M88 60 H96 M106 60 H114 M52 76 H60 M70 76 H78 M88 76 H96 M106 76 H114 M52 92 H60 M70 92 H78"/>'
        f'<circle class="s-l" cx="56" cy="60" r="7" {ROSSO}/><circle class="s-l" cx="92" cy="76" r="7" {ROSSO}/><circle class="s-l" cx="74" cy="92" r="7" {ROSSO}/>'
        f'<path class="s-l" d="M146 70 H226 C226 96 210 108 186 108 C162 108 146 96 146 70 Z" {CARTA}/><path class="s-l" d="M160 106 L152 118 M212 106 L220 118 M146 70 C150 50 170 44 186 52"/><circle class="s-p" cx="198" cy="76" r="8"/>'
        f'<rect class="s-l" x="246" y="46" width="54" height="40" rx="3" {CARTA}/><path class="s-l" d="M246 46 L273 68 L300 46"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 112 38 108 40 104 M120 70 C130 70 138 70 146 72 M226 76 C234 72 240 68 246 66"/>',
        'Un calendario con tre giorni cerchiati, una culla di carta e la lettera per il datore di lavoro: congedi e aiuti per chi aspetta un bambino', '0 0 320 140'),
    'mutuo': svg(
        f'<rect class="s-l" x="38" y="36" width="88" height="70" rx="2" {CARTA}/><path class="s-l" d="M38 36 C30 36 30 48 38 48 M48 56 H116 M48 68 H116 M48 80 H116 M48 92 H116 M74 48 V104 M96 48 V104"/>'
        f'<path class="s-l" d="M150 108 V74 L176 54 L202 74 V108 Z" {CARTA}/><circle class="s-l" cx="176" cy="86" r="6"/><path class="s-l" d="M176 92 V102"/>'
        '<path class="s-l" d="M262 30 V108 M240 108 H284 M232 42 H292 M232 42 L222 66 H242 Z M292 42 L282 72 H302 Z"/><circle class="s-p" cx="232" cy="58" r="6"/><circle class="s-l" cx="292" cy="62" r="8"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 112 34 108 38 104 M126 76 C136 76 144 80 150 84 M202 84 C212 76 218 66 224 60"/>',
        'Un piano di ammortamento srotolato, una piccola casa con la serratura e una bilancia con due tassi: il tuo mutuo', '0 0 320 140'),
    'soggiorno': svg(
        f'<rect class="s-l" x="36" y="40" width="80" height="72" rx="2" {CARTA}/><path class="s-l" d="M36 58 H116 M52 72 H100 V100 H52 Z"/>'
        f'<rect class="s-l" x="136" y="58" width="56" height="38" rx="3" {CARTA}/><path class="s-l" d="M136 58 L164 78 L192 58"/><path d="M137 89 H191" style="stroke:var(--accento);stroke-width:4"/>'
        + persona(230, 114) + persona(266, 114) + persona(298, 116, 0.65)
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 116 34 114 36 110 M116 78 C124 76 130 76 136 76 M192 80 C202 84 208 88 214 94"/>',
        'Lo sportello delle Poste, la busta con la striscia colorata del permesso e una famiglia: permesso di soggiorno e cittadinanza', '0 0 320 140'),
    'partita-iva': svg(
        f'<rect class="s-l" x="40" y="30" width="62" height="82" rx="3" {CARTA}/><path class="s-l" d="M50 46 H92 M50 58 H92 M50 70 H82 M50 96 H70"/><rect class="s-p" x="78" y="88" width="16" height="16" rx="2"/>'
        f'<ellipse class="s-l" cx="170" cy="82" rx="38" ry="26" {CARTA}/><path class="s-l" d="M170 56 V108 M148 104 V116 M192 104 V116 M160 62 H180"/><circle class="s-l" cx="196" cy="76" r="2"/>'
        f'<rect class="s-l" x="232" y="36" width="72" height="30" rx="4" {CARTA}/><text class="s-testo" x="240" y="57">85.000</text><path class="s-l" d="M268 66 V112"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 114 36 112 40 108 M102 72 C114 70 124 72 132 76 M208 70 C218 62 226 56 232 52"/>',
        'Una fattura con la marca da bollo, un salvadanaio diviso in due tra imposta e contributi e il cartello degli 85.000 euro: la partita IVA', '0 0 320 140'),
    'patrocinio': svg(
        persona(66, 112) + '<path class="s-l" d="M54 100 V108 H62 V100 M70 100 V108 H78 V100"/>'
        f'<path class="s-l" d="M110 82 H170 L176 106 H104 Z" {CARTA}/><path class="s-l" d="M122 82 V106 M156 82 V106"/>'
        '<path class="s-l" d="M246 28 V108 M224 108 H268 M210 40 H282 M210 40 L198 64 H222 Z M282 40 L272 64 H292 Z"/><circle class="s-l" cx="204" cy="58" r="4"/><circle class="s-l" cx="214" cy="58" r="4"/>'
        f'<rect class="s-l" x="274" y="44" width="16" height="16" rx="1" {CARTA}/><circle class="s-p" cx="282" cy="52" r="4"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C36 114 42 112 48 110 M176 94 C186 86 192 76 198 66"/>',
        'Una persona con le tasche vuote, una toga piegata e una bilancia con le monete da una parte e il foglio dell\'ammissione dall\'altra: l\'avvocato pagato dallo Stato', '0 0 320 140'),
    'permessi-edilizi': svg(
        f'<rect class="s-l" x="38" y="34" width="86" height="64" rx="2" {CARTA}/><path class="s-l" d="M50 46 H112 V86 H50 Z M80 46 V70 H112"/><circle class="s-p" cx="104" cy="80" r="9"/>'
        f'<path class="s-l" d="M156 110 V70 L190 46 L224 70 V110 Z" {CARTA}/><path class="s-l" d="M148 110 V56 M232 110 V56 M148 70 H232 M148 90 H232"/>'
        '<path class="s-l" d="M252 110 V64 M296 110 V64 M246 64 H302 M252 72 H296 M258 64 V58 M270 64 V58 M282 64 V58 M294 64 V58"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 110 36 104 38 98 M124 70 C134 70 142 72 148 74 M232 86 C240 84 246 80 252 76"/>',
        'Una pianta con il timbro, una casa sotto il ponteggio e una pergola: che permesso serve per i lavori', '0 0 320 140'),
    'debiti': svg(
        f'<rect class="s-l" x="36" y="86" width="62" height="26" rx="2" {CARTA}/><rect class="s-l" x="42" y="64" width="62" height="24" rx="2" {CARTA}/><rect class="s-l" x="34" y="44" width="62" height="22" rx="2" {CARTA}/><path class="s-l" d="M34 44 L65 58 L96 44"/>'
        f'<rect class="s-l" x="126" y="36" width="64" height="76" rx="3" {CARTA}/><path class="s-l" d="M158 44 V104 M134 58 H152 M134 70 H150 M134 82 H152 M164 58 H182 M164 70 H178"/><text class="s-testo" x="136" y="52">+</text><text class="s-testo" x="168" y="52">−</text>'
        f'<rect class="s-l" x="230" y="30" width="58" height="82" {CARTA}/><path class="s-l" d="M230 30 L252 38 V120 L230 112 Z" style="fill:var(--accento-tenue)"/><text class="s-testo" x="256" y="54">OCC</text>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 116 36 114 36 112 M104 76 C112 72 120 70 126 70 M190 74 C206 74 218 76 236 80"/>',
        'Una pila di buste da pagare, un foglio con le entrate e le uscite e una porta socchiusa con scritto OCC: come uscire dai debiti', '0 0 320 140'),
    'associazione': svg(
        '<path class="s-l" d="M44 92 H212 M58 92 V120 M198 92 V120"/>'
        '<path class="s-l" d="M64 70 V92 M80 70 V92 M64 70 H80 M96 70 V92 M112 70 V92 M96 70 H112 M128 70 V92 M144 70 V92 M128 70 H144 M160 70 V92 M176 70 V92 M160 70 H176 M36 98 V122 M36 106 H46 M220 98 V122 M220 106 H210"/>'
        f'<rect class="s-l" x="236" y="28" width="56" height="74" rx="3" {CARTA}/><path class="s-l" d="M246 42 H282 M246 54 H282 M246 66 H274 M246 90 H264"/><circle class="s-p" cx="280" cy="88" r="7"/>'
        '<circle class="s-l" cx="300" cy="118" r="9"/><path class="s-l" d="M292 114 L308 122 M300 109 V127"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 110 38 100 44 94 M212 88 C222 82 230 76 236 70"/>',
        'Un tavolo con sette sedie, lo statuto con il timbro e un pallone: fondare un\'associazione', '0 0 320 140'),
    'vicini': svg(
        f'<path class="s-l" d="M36 112 V66 L70 42 L104 66 V112 Z" {CARTA}/><rect class="s-l" x="60" y="80" width="18" height="16"/>'
        '<path class="s-l" d="M122 112 V84"/><circle class="s-l" cx="122" cy="72" r="13"/>'
        f'<path class="s-l" d="M150 112 C144 100 148 88 156 84 C150 74 160 64 168 70 C174 60 186 66 184 76 C192 80 192 96 186 112 Z" {CARTA}/>'
        f'<path class="s-l" d="M122 120 H168 M122 116 V124 M168 116 V124" {ROSSO}/>'
        f'<path class="s-l" d="M226 112 V66 L260 42 L294 66 V112 Z" {CARTA}/><rect class="s-l" x="250" y="80" width="18" height="16"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C32 116 34 114 36 112 M104 92 C110 88 112 86 114 82 M186 96 C200 92 214 88 226 86"/>',
        'Due case divise da una siepe, un albero e il metro che misura la distanza dal confine: le liti con i vicini', '0 0 320 140'),
    'concorsi': svg(
        f'<rect class="s-l" x="40" y="32" width="62" height="80" rx="3" {CARTA}/><path class="s-l" d="M50 48 h8 v8 h-8 z M64 52 H92 M50 66 h8 v8 h-8 z M64 70 H92 M50 84 h8 v8 h-8 z M64 88 H92"/><path class="s-l" d="M51 52 L54 55 L59 48" {ROSSO}/>'
        f'<rect class="s-l" x="132" y="40" width="70" height="66" rx="3" {CARTA}/><text class="s-testo" x="140" y="60">1</text><text class="s-testo" x="140" y="78">2</text><text class="s-testo" x="140" y="96">3</text><path class="s-l" d="M156 56 H192 M156 74 H192 M156 92 H186"/><circle class="s-l" cx="144" cy="73" r="9" {ROSSO}/>'
        + cal(228, 36, '60', False)
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 114 38 112 40 110 M102 72 C114 70 124 70 132 70 M202 70 C212 68 220 66 228 66"/>',
        'Un foglio con le risposte crocettate, una graduatoria e un calendario con i 60 giorni per il ricorso: i concorsi pubblici', '0 0 320 140'),
})


# Scene dei dieci strumenti del 19/12/2026
SCENE.update({
    'busta-paga': svg(
        f'<rect class="s-l" x="46" y="26" width="92" height="90" rx="3" {CARTA}/><path class="s-l" d="M56 40 H100 M56 54 H92 M112 54 H128 M56 66 H88 M112 66 H128 M56 78 H94 M112 78 H128 M56 90 H128"/><text class="s-testo" x="100" y="108">€</text>'
        f'<circle class="s-l" cx="196" cy="62" r="24" {CARTA}/><path class="s-l" d="M213 79 L232 98" style="stroke-width:4"/><path class="s-l" d="M184 58 H208 M184 66 H202" {ROSSO}/>'
        + persona(278, 112) +
        f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C36 112 40 106 46 100 M138 68 C150 64 160 62 172 62 M228 96 C238 102 248 106 260 106"/>',
        'Una busta paga, una lente sulle trattenute e una persona: dal lordo al netto voce per voce', '0 0 320 140'),
    'fondo-pensione': svg(
        f'<path class="s-l" d="M44 112 V58 L60 70 V58 L76 70 V58 L92 70 V44 H108 V112 Z" {CARTA}/><path class="s-l" d="M56 88 H66 M78 88 H88 M56 100 H66 M78 100 H88"/>'
        f'<path class="s-l" d="M160 112 V70 M160 70 L136 46 M160 70 L184 46 M136 46 L138 58 M136 46 L148 48 M184 46 L182 58 M184 46 L172 48"/><circle class="s-p" cx="160" cy="86" r="10"/>'
        f'<path class="s-l" d="M222 62 H292 V112 H222 Z M214 62 L257 34 L300 62 Z" {CARTA}/><path class="s-l" d="M236 70 V104 M257 70 V104 M278 70 V104"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 116 38 114 44 112 M108 92 C124 92 136 88 150 86 M170 84 C188 82 204 84 222 88"/>',
        'L\'azienda da una parte, il fondo pensione dall\'altra e in mezzo un bivio con una moneta: dove va il TFR', '0 0 320 140'),
    'malattia': svg(
        f'<path class="s-l" d="M40 112 V66 M40 96 H126 V112 M126 96 V84 H62" /><rect class="s-l" x="44" y="76" width="22" height="14" rx="5" {CARTA}/><path class="s-l" d="M66 96 C72 80 92 78 126 84"/>'
        f'<circle class="s-l" cx="178" cy="66" r="28" {CARTA}/><path class="s-l" d="M178 66 V48 M178 66 L192 74"/><path class="s-l" d="M178 38 A28 28 0 0 1 206 66" {ROSSO}/>'
        f'<rect class="s-l" x="240" y="30" width="52" height="82" rx="2" {CARTA}/><circle class="s-p" cx="282" cy="74" r="4"/><path class="s-l" d="M256 48 H276"/><path class="s-l" d="M300 70 L308 64 M300 78 H310"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 114 36 112 40 108 M126 88 C136 82 142 76 150 72 M206 66 C218 66 228 68 240 72"/>',
        'Un letto, un orologio con le ore di reperibilità segnate e una porta a cui bussano: la malattia e la visita fiscale', '0 0 320 140'),
    'rsa': svg(
        persona(64, 112) + persona(98, 112) + '<path class="s-l" d="M44 112 V88 C44 82 50 82 50 88"/>'
        f'<path class="s-l" d="M140 112 V74 L166 52 L192 74 V112 Z" {CARTA}/><path class="s-l" d="M158 112 V90 H174 V112"/>'
        f'<rect class="s-l" x="226" y="42" width="72" height="70" rx="2" {CARTA}/><path class="s-l" d="M238 56 H248 M257 56 H267 M276 56 H286 M238 74 H248 M276 74 H286 M254 112 V92 H270 V112"/><path class="s-l" d="M262 66 V80 M255 73 H269" {ROSSO}/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 116 38 114 42 112 M116 104 C124 98 132 94 140 92 M192 92 C204 88 214 84 226 82"/>',
        'Una persona anziana con chi la aiuta, la casa e una residenza: le strade per un genitore non autosufficiente', '0 0 320 140'),
    'iscrizioni': svg(
        persona(66, 112, 0.85) + f'<rect class="s-l" x="78" y="86" width="16" height="22" rx="4" {CARTA}/><path class="s-l" d="M82 94 H90"/>'
        f'<rect class="s-l" x="126" y="34" width="60" height="78" rx="3" {CARTA}/><path class="s-l" d="M136 50 H176 M136 64 H176 M136 78 H160"/><path class="s-l" d="M138 94 L146 101 L160 88" {ROSSO}/>'
        f'<path class="s-l" d="M218 112 V66 H302 V112 Z M236 66 L260 44 L284 66" {CARTA}/><path class="s-l" d="M260 44 V28 L276 34 L260 40 M252 112 V90 H268 V112 M228 80 H240 M228 94 H240 M280 80 H292 M280 94 H292"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C36 116 42 114 50 112 M96 92 C106 86 116 82 126 80 M186 80 C198 82 208 84 218 88"/>',
        'Un bambino con lo zaino, la domanda compilata e la scuola con la bandiera: l\'iscrizione a scuola e al nido', '0 0 320 140'),
    'identita-digitale': svg(
        f'<rect class="s-l" x="46" y="24" width="50" height="92" rx="8" {CARTA}/><path class="s-l" d="M64 32 H78"/><circle class="s-l" cx="71" cy="60" r="9"/><path class="s-l" d="M55 86 C58 72 84 72 87 86 M58 100 H84"/>'
        f'<rect class="s-l" x="126" y="48" width="78" height="50" rx="5" {CARTA}/><rect class="s-l" x="134" y="58" width="20" height="26" rx="2"/><path class="s-l" d="M162 62 H194 M162 72 H188"/><rect class="s-p" x="180" y="80" width="14" height="10" rx="2"/>'
        f'<path class="s-l" d="M246 66 V54 C246 34 280 34 280 54 V66" /><rect class="s-l" x="238" y="66" width="50" height="42" rx="4" {CARTA}/><circle class="s-p" cx="263" cy="84" r="5"/><path class="s-l" d="M263 88 V98"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C36 114 40 108 46 102 M96 74 C106 72 116 72 126 72 M204 76 C216 78 226 82 238 86"/>',
        'Un telefono con il tuo profilo, la carta d\'identità con il chip e un lucchetto: SPID, CIE e PEC', '0 0 320 140'),
    'acqua': svg(
        '<path class="s-l" d="M44 46 H88 C100 46 104 54 104 66 V72 H88 V64 C88 62 86 62 84 62 H44 Z M62 46 V32 M50 32 H74"/><path class="s-p" d="M96 82 C92 90 88 94 88 99 A8 8 0 0 0 104 99 C104 94 100 90 96 82 Z"/>'
        f'<circle class="s-l" cx="176" cy="70" r="34" {CARTA}/><rect class="s-l" x="154" y="54" width="44" height="14" rx="2"/><path class="s-l" d="M163 54 V68 M172 54 V68 M181 54 V68 M190 54 V68 M176 92 L186 80" /><path class="s-l" d="M186 54 H198 V68 H186 Z" {ROSSO}/>'
        f'<rect class="s-l" x="240" y="32" width="56" height="78" rx="3" {CARTA}/><path class="s-l" d="M250 46 H286 M250 58 H286 M250 70 H272"/><text class="s-testo" x="262" y="100">€</text>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C52 124 72 118 88 106 M106 92 C118 84 130 78 142 74 M210 70 C220 68 230 68 240 70"/>',
        'Un rubinetto che gocciola, il contatore e la bolletta dell\'acqua', '0 0 320 140'),
    'crediti': svg(
        persona(64, 112) + persona(274, 112)
        + f'<rect class="s-l" x="112" y="44" width="62" height="50" rx="3" {CARTA}/><path class="s-l" d="M112 44 L143 70 L174 44"/><circle class="s-p" cx="166" cy="86" r="8"/>'
        f'<circle class="s-l" cx="212" cy="56" r="13" {CARTA}/><circle class="s-l" cx="228" cy="74" r="13" {CARTA}/><text class="s-testo" x="223" y="79">€</text>'
        '<path class="s-l" d="M244 40 C232 26 206 24 190 30 M190 30 L200 24 M190 30 L199 37"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C36 116 42 114 48 112 M80 96 C92 90 100 84 112 78 M240 82 C248 88 254 94 260 100"/>',
        'Due persone, una lettera di messa in mora e le monete che tornano indietro: farsi pagare un credito', '0 0 320 140'),
    'lavori-fatti-male': svg(
        f'<rect class="s-l" x="42" y="30" width="84" height="84" rx="2" {CARTA}/><path class="s-l" d="M42 58 H126 M42 86 H126 M70 30 V58 M98 30 V58 M56 58 V86 M84 58 V86 M112 58 V86 M70 86 V114 M98 86 V114"/><path class="s-l" d="M88 30 L80 48 L94 62 L82 80 L92 96 L84 114" {ROSSO}/>'
        '<path class="s-l" d="M160 112 L188 62 M178 56 L200 68 L206 56 L184 44 Z"/>'
        f'<rect class="s-l" x="238" y="32" width="58" height="78" rx="3" {CARTA}/><path class="s-l" d="M248 48 L252 52 L258 44 M264 48 H286 M248 66 L256 74 M256 66 L248 74 M264 70 H286 M248 90 H286"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C34 116 38 112 42 108 M126 80 C140 80 154 80 174 84 M204 66 C216 64 226 66 238 70"/>',
        'Un muro con una crepa, un martello e la lista dei lavori con una voce sbagliata: contestare la ditta', '0 0 320 140'),
    'strade': svg(
        '<path class="s-l" d="M36 114 L92 34 M172 114 L124 34"/><path class="s-l" d="M108 40 V50 M107 60 V72"/><path class="s-l" d="M62 92 H78 M86 92 H102 M110 92 H126 M134 92 H150" style="stroke-width:7"/>'
        + persona(206, 112, 0.9)
        + f'<path class="s-l" d="M256 112 V72"/><path class="s-l" d="M256 28 L282 72 H230 Z" {CARTA}/><path class="s-l" d="M256 28 L282 72 H230 Z" {ROSSO}/><path class="s-l" d="M256 44 V56 M256 62 V64"/>'
        + f'{NODO(24, 120, 5)}<path class="s-t" d="M30 118 C46 122 60 108 70 96 M150 96 C166 98 178 102 190 106 M222 100 C234 92 244 86 254 84"/>',
        'Una strada con le strisce, una persona che attraversa e un cartello di attenzione: la sicurezza delle strade del Comune', '0 0 320 140'),
})


# Dove vanno le scene: (file, ancora dopo cui inserire, nome della scena)
POSTI = [
]


def inserisci(testo, ancora, nome):
    blocco = f'<!--scena:{nome}--><div class="scena scena-{nome}">{SCENE[nome]}</div><!--/scena-->'
    gia = re.compile(rf'<!--scena:{re.escape(nome)}-->.*?<!--/scena-->', re.S)
    if gia.search(testo):
        return gia.sub(lambda m: blocco, testo, count=1)
    if ancora not in testo:
        raise SystemExit(f'ancora non trovata per {nome}: {ancora[:60]}')
    return testo.replace(ancora, ancora + blocco, 1)


STRUMENTI = ['assistente', 'mi-spetta', 'faccio-ricorso', 'chiedo-gli-atti', 'mi-rimborsano', 'bilancio-comune', 'appalti', 'navigatore', 'segnalazioni', 'reclami-pa', 'raccolte-firme', 'garanzia', 'liste-attesa', 'truffe', 'raccolta', 'per-te', 'progetti-comune', 'bollette', 'imu', 'eletti', 'disdette', 'affitto', 'condominio', 'pensione', 'tasse', 'rischi', 'scuole', 'eredita', 'lavoro', 'disabilita', 'cartelle', 'lavori-casa', 'banca', 'sanita', 'voto', 'dichiarazione', 'isee', 'telemarketing', 'incidente', 'colf-badanti', 'naspi', 'comprare-casa', 'auto', 'amministratore-sostegno', 'universita', 'reversibilita', 'testamento', 'infortunio', 'denuncia', 'pignoramento', 'privacy', 'documenti', 'tari', 'separazione', 'residenza', 'nascita', 'mutuo', 'soggiorno', 'partita-iva', 'patrocinio', 'permessi-edilizi', 'debiti', 'associazione', 'vicini', 'concorsi', 'busta-paga', 'fondo-pensione', 'malattia', 'rsa', 'iscrizioni', 'identita-digitale', 'acqua', 'crediti', 'lavori-fatti-male', 'strade']

# Pagine con un loro foglio di stile (Atlante, catalogo): stesse classi, colori presi dai loro token
STILE_ESTERNO = '''<style>
.scena-est{background:var(--riga-tenue);border-radius:8px;aspect-ratio:32/9;max-height:210px;display:grid;place-items:center;overflow:hidden;color:var(--inchiostro-2);margin:0 0 22px}
.scena-est .scena-svg{width:100%;height:100%;display:block}
.s-l{fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.s-t{fill:none;stroke:var(--accento);stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}
.s-r{fill:var(--accento)} .s-p{fill:var(--accento-tenue)} .s-c{fill:var(--carta)}
.s-testo{font-weight:800;font-size:15px;fill:var(--inchiostro)}
@media (prefers-reduced-motion:no-preference){.scena-est .s-t{stroke-dasharray:900;stroke-dashoffset:900;animation:filo 2.4s ease-out forwards}@keyframes filo{to{stroke-dashoffset:0}}}
</style>'''
ESTERNE = [  # (file, ancora, scena, variabili)
    ('mondo/atlante.html', '  <h1>Atlante degli strumenti civici</h1>', 'mondo', '--accento:var(--accent);--accento-tenue:var(--accent-soft);--carta:var(--paper);--riga-tenue:var(--panel);--inchiostro-2:var(--ink-2);--inchiostro:var(--ink)'),
    ('catalogo/sorgente.html', '  <h1>Il Polpo civico</h1>', 'eroe', '--accento:var(--filo);--accento-tenue:color-mix(in srgb,var(--filo) 16%,transparent);--carta:var(--paper);--riga-tenue:var(--paper-2);--inchiostro-2:var(--ink-2);--inchiostro:var(--ink)'),
]


def esterna(testo, ancora, nome, variabili):
    blocco = f'<!--scena:{nome}-->{STILE_ESTERNO}<div class="scena-est" style="{variabili}">{SCENE[nome]}</div><!--/scena-->\n'
    gia = re.compile(rf'<!--scena:{re.escape(nome)}-->.*?<!--/scena-->\n?', re.S)
    if gia.search(testo):
        return gia.sub(lambda m: blocco, testo, count=1)
    return testo.replace(ancora, blocco + ancora, 1)


def main():
    pagine = {}
    for t in STRUMENTI:
        p = os.path.join(REPO, t, 'index.html')
        testo = open(p, encoding='utf-8').read()
        blocco = f'<!--scena:{t}--><div class="scena scena-testata">{SCENE[t]}</div><!--/scena-->'
        if f'<!--scena:{t}-->' in testo:
            testo = re.sub(rf'<!--scena:{t}-->.*?<!--/scena-->', lambda m: blocco, testo, count=1, flags=re.S)
        else:
            testo, n = re.subn(r'<svg class="icona"[^>]*>.*?</svg>', lambda m: blocco, testo, count=1, flags=re.S)
            if not n:
                raise SystemExit('icona non trovata in ' + t)
        open(p, 'w', encoding='utf-8').write(testo)
    for f, ancora, nome, variabili in ESTERNE:
        p = os.path.join(REPO, f)
        if os.path.exists(p):
            testo = open(p, encoding='utf-8').read()
            if ancora not in testo and f'<!--scena:{nome}-->' not in testo:
                raise SystemExit('ancora non trovata in ' + f)
            open(p, 'w', encoding='utf-8').write(esterna(testo, ancora, nome, variabili))
    for f, ancora, nome in POSTI:
        p = os.path.join(REPO, f)
        pagine.setdefault(p, open(p, encoding='utf-8').read())
        pagine[p] = inserisci(pagine[p], ancora, nome)
    # testata della home: il disegno del labirinto al posto del marchio grande
    p = os.path.join(REPO, 'index.html')
    s = pagine.setdefault(p, open(p, encoding='utf-8').read())
    eroe = f'<!--scena:eroe--><div class="scena-eroe">{SCENE["eroe"]}</div><!--/scena-->'
    if '<!--foto-->' in s:  # la testata ha una fotografia: niente disegno
        pass
    elif '<!--scena:eroe-->' in s:
        s = re.sub(r'<!--scena:eroe-->.*?<!--/scena-->', lambda m: eroe, s, count=1, flags=re.S)
    else:
        s = re.sub(r'(<header class="testata"[^>]*>\s*)<svg viewBox="0 0 64 70".*?</svg>', lambda m: m.group(1) + eroe, s, count=1, flags=re.S)
    pagine[p] = s
    for p, s in pagine.items():
        # le card con la scena non mostrano più la piccola icona
        s = re.sub(r'(<!--/scena-->)\s*<svg class="icona"[^>]*>.*?</svg>', r'\1', s, flags=re.S)
        open(p, 'w', encoding='utf-8').write(s)
    print(len(POSTI) + 1, 'scene inserite')



# ---------------------------------------------------------------------------
# Loghi degli strumenti: una piastrella con il pittogramma in inchiostro e il
# filo rosso che parte dal nodo. Stessa famiglia del marchio.
# ---------------------------------------------------------------------------

def _logo(corpo, filo, nodo):
    x, y = nodo
    return (f'<rect class="lg-f" x="3" y="3" width="58" height="58" rx="16"/>{corpo}'
            f'<path class="lg-t" d="{filo}"/><circle class="lg-n" cx="{x}" cy="{y}" r="3.4"/>')

LOGHI = {
    # il Polpo civico: occhialini, quattro braccia e il braccio rosso che disegna il labirinto
    'assistente': ('Polpo', _logo('<g transform="translate(6.5 4) scale(0.8)"><path class="lg-i" d="M15 35 C12 12 52 12 49 35 M15 35 C11 40 5 41 3 48 M21 38 C19 47 13 51 11 59 M29 39 C29 49 25 55 21 64 M37 39 C38 46 37 50 34 56" style="stroke-width:4.4"/><circle class="lg-i" cx="26" cy="28" r="4.2"/><circle class="lg-i" cx="38" cy="28" r="4.2"/><path class="lg-i" d="M30.2 28 H33.8"/></g>', 'M45.7 32 C50.5 35.2 52.9 38.4 52.9 43.2 V56.8 H39.3 V48 H48.1 V52.8', (43.3, 52.8))),
    'navigatore': ('Navigatore dei servizi', _logo('<path class="lg-i" d="M32 52 V12 M24 52 H40 M32 16 H45 L50 21 L45 26 H32 M32 31 H19 L14 36 L19 41 H32"/>', 'M14 52 C20 49 24 47 32 47', (11, 53))),
    'mi-spetta': ('Mi spetta', _logo('<ellipse class="lg-i" cx="28" cy="44" rx="13" ry="5"/><path class="lg-i" d="M15 44 V36 M41 44 V36"/><ellipse class="lg-i" cx="28" cy="36" rx="13" ry="5"/><path class="lg-i" d="M15 36 V28 M41 36 V28"/><ellipse class="lg-i" cx="28" cy="28" rx="13" ry="5"/>', 'M14 53 C30 54 40 44 42 34 M38 18 L43 23 L52 12', (11, 52))),
    'faccio-ricorso': ('Faccio ricorso?', _logo('<path class="lg-i" d="M18 13 H38 L46 21 V51 H18 Z M38 13 V21 H46"/><path class="lg-i" d="M24 30 H40 M24 37 H36"/>', 'M52 46 H31 C25 46 25 40 31 40 H35 M33 37 L36 40 L33 43', (52, 52))),
    'chiedo-gli-atti': ('Chiedo gli atti', _logo('<path class="lg-i" d="M14 27 L32 15 L50 27 Z M18 31 V47 M26 31 V47 M38 31 V47 M46 31 V47 M14 51 H50"/>', 'M12 41 C20 41 26 37 32 37 V47', (9, 41))),
    'mi-rimborsano': ('Mi rimborsano?', _logo('<path class="lg-i" d="M30 36 H50 V50 H30 Z M30 41 H50"/>', 'M14 44 C13 22 40 14 42 28 M38 24 L42 29 L46 24', (13, 49))),
    'reclami-pa': ('Reclami alla PA', _logo('<path class="lg-i" d="M14 44 H50 M17 44 C17 30 47 30 47 44 M32 30 V25 M28 25 H36"/><path class="lg-i" d="M12 50 H52"/>', 'M14 22 C22 14 34 14 42 20 M38 16 L42 20 L38 24', (11, 26))),
    'segnalazioni': ('Segnalazioni urbane', _logo('<path class="lg-i" d="M32 50 C22 38 18 32 18 25 A14 14 0 0 1 46 25 C46 32 42 38 32 50 Z"/><path class="lg-i" d="M32 18 V27"/><circle class="lg-n" cx="32" cy="32" r="2.2"/>', 'M12 52 C18 52 22 50 26 46', (9, 53))),
    'bilancio-comune': ('Il bilancio del mio Comune', _logo('<path class="lg-i" d="M13 50 H51 M19 50 V36 M28 50 V28 M37 50 V33 M46 50 V22"/>', 'M14 30 C20 24 24 18 28 20 S36 28 40 22 L49 14', (12, 33))),
    'appalti': ('Red flag sugli appalti', _logo('<path class="lg-i" d="M20 52 V12"/>', 'M21 14 H47 L41 21 L47 28 H21 M14 52 H20', (12, 52))),
    'raccolte-firme': ('Raccolte firme in corso', _logo('<path class="lg-i" d="M17 12 H41 L47 18 V52 H17 Z M41 12 V18 H47 M23 24 H39 M23 31 H35"/>', 'M12 50 C18 50 20 42 25 42 S30 48 34 44 S40 38 44 42 L52 34', (9, 50))),
    'garanzia': ('Si è rotto o ci ho ripensato', _logo('<path class="lg-i" d="M20 12 H44 V52 L40 48 L36 52 L32 48 L28 52 L24 48 L20 52 Z M26 22 H38 M26 30 H38"/>', 'M10 40 C10 28 18 22 26 38 M22 36 L26 39 L29 34', (9, 44))),
    'liste-attesa': ('La visita nei tempi', _logo('<path class="lg-i" d="M14 18 H50 V52 H14 Z M14 28 H50 M24 12 V22 M40 12 V22"/>', 'M10 53 C20 53 24 46 28 40 L34 34', (8, 53))),
    'raccolta': ('Chi raccoglie i rifiuti?', _logo('<path class="lg-i" d="M17 22 H47 M21 22 L24 52 H40 L43 22 M27 15 H37 V22 M29 30 V44 M35 30 V44"/>', 'M8 52 C14 52 16 46 20 42', (8, 52))),
    'truffe': ('È una truffa?', _logo('<path class="lg-i" d="M16 10 H38 V54 H16 Z M23 48 H31"/>', 'M48 8 V30 C48 40 36 40 36 31 V28', (48, 8))),
    'mcp': ('Server MCP', _logo('<path class="lg-i" d="M22 20 V12 M34 20 V12 M17 20 H39 V30 C39 38 34 42 28 42 C22 42 17 38 17 30 Z M28 42 V48"/>', 'M28 48 C28 54 38 54 44 48 S50 38 52 34', (52, 31))),
}
LOGHI['per-te'] = ('Per te', LOGHI['assistente'][1])
for _n, _t, _da in [('progetti-comune', 'I fondi europei nel mio Comune', 'bilancio-comune'), ('bollette', 'Quanto risparmi in bolletta?', 'mi-rimborsano'),
                    ('imu', 'Quanto pago di IMU?', 'bilancio-comune'), ('eletti', 'Chi ti rappresenta', 'raccolte-firme'), ('disdette', 'Disdici un abbonamento', 'garanzia'),
                    ('affitto', 'Affitto: i tuoi diritti', 'reclami-pa'), ('condominio', 'Condominio: i tuoi diritti', 'reclami-pa'), ('pensione', 'Quando vado in pensione?', 'mi-spetta'),
                    ('tasse', 'Dove finiscono le mie tasse', 'bilancio-comune')]:
    LOGHI[_n] = (_t, LOGHI[_da][1])  # il logo vero degli strumenti è il Polpo con il suo braccio (braccia-strumenti.py)
LOGHI['rischi'] = ('I rischi del mio territorio', LOGHI['reclami-pa'][1])
LOGHI['scuole'] = ('Le scuole del mio Comune', LOGHI['reclami-pa'][1])
LOGHI['eredita'] = ("Un'eredità: cosa fare e entro quando", LOGHI['reclami-pa'][1])
LOGHI['lavoro'] = ('Lavoro: i tuoi diritti', LOGHI['reclami-pa'][1])
LOGHI['disabilita'] = ('Disabilità: permessi e agevolazioni', LOGHI['reclami-pa'][1])
LOGHI['cartelle'] = ('Una cartella o un avviso da pagare', LOGHI['reclami-pa'][1])
LOGHI['lavori-casa'] = ('Lavori in casa: quanto detrai', LOGHI['reclami-pa'][1])
LOGHI['banca'] = ('Problemi con la banca', LOGHI['reclami-pa'][1])
LOGHI['sanita'] = ('Sanità: i tuoi diritti', LOGHI['reclami-pa'][1])
LOGHI['voto'] = ('Come si vota', LOGHI['reclami-pa'][1])
LOGHI['dichiarazione'] = ('Il 730 senza perdere soldi', LOGHI['reclami-pa'][1])
LOGHI['isee'] = ('Il mio ISEE: stima e cosa cambia', LOGHI['reclami-pa'][1])
LOGHI['telemarketing'] = ('Basta telefonate e pubblicità', LOGHI['reclami-pa'][1])
LOGHI['incidente'] = ('Incidente stradale e assicurazione', LOGHI['reclami-pa'][1])
LOGHI['colf-badanti'] = ('Colf, badanti e baby sitter', LOGHI['reclami-pa'][1])
LOGHI['naspi'] = ('NASpI: quanto e per quanto', LOGHI['reclami-pa'][1])
LOGHI['comprare-casa'] = ('Comprare casa: tasse e controlli', LOGHI['reclami-pa'][1])
LOGHI['auto'] = ("Bollo, RC e revisione dell'auto", LOGHI['reclami-pa'][1])
LOGHI['amministratore-sostegno'] = ('Amministratore di sostegno', LOGHI['reclami-pa'][1])
LOGHI['universita'] = ('Università: tasse e borse di studio', LOGHI['reclami-pa'][1])
LOGHI['reversibilita'] = ('Pensione di reversibilità', LOGHI['reclami-pa'][1])
LOGHI['testamento'] = ('Fare testamento', LOGHI['reclami-pa'][1])
LOGHI['infortunio'] = ('Infortunio sul lavoro e malattia professionale', LOGHI['reclami-pa'][1])
LOGHI['denuncia'] = ('Denuncia e querela', LOGHI['reclami-pa'][1])
LOGHI['pignoramento'] = ('Cosa possono pignorarmi', LOGHI['reclami-pa'][1])
LOGHI['privacy'] = ('I miei dati personali', LOGHI['reclami-pa'][1])
LOGHI['documenti'] = ("Carta d'identità, passaporto e patente", LOGHI['reclami-pa'][1])
LOGHI['tari'] = ('Quanto pago di TARI', LOGHI['reclami-pa'][1])
LOGHI['separazione'] = ('Separazione e divorzio', LOGHI['reclami-pa'][1])
LOGHI['residenza'] = ('Cambio di residenza: chi avvisare', LOGHI['reclami-pa'][1])
LOGHI['nascita'] = ('Aspetto un bambino: congedi e aiuti', LOGHI['reclami-pa'][1])
LOGHI['mutuo'] = ('Il mio mutuo', LOGHI['reclami-pa'][1])
LOGHI['soggiorno'] = ('Permesso di soggiorno e cittadinanza', LOGHI['reclami-pa'][1])
LOGHI['partita-iva'] = ('Aprire la partita IVA: quanto pago', LOGHI['reclami-pa'][1])
LOGHI['patrocinio'] = ("L'avvocato pagato dallo Stato", LOGHI['reclami-pa'][1])
LOGHI['permessi-edilizi'] = ('Che permesso serve per i lavori', LOGHI['reclami-pa'][1])
LOGHI['debiti'] = ('Troppi debiti: come uscirne', LOGHI['reclami-pa'][1])
LOGHI['associazione'] = ("Fondare un'associazione", LOGHI['reclami-pa'][1])
LOGHI['vicini'] = ('Liti con i vicini', LOGHI['reclami-pa'][1])
LOGHI['concorsi'] = ('Concorsi pubblici', LOGHI['reclami-pa'][1])
LOGHI['busta-paga'] = ('Leggo la mia busta paga', LOGHI['reclami-pa'][1])
LOGHI['fondo-pensione'] = ('TFR: in azienda o nel fondo pensione', LOGHI['reclami-pa'][1])
LOGHI['malattia'] = ('Malattia: visite fiscali e stipendio', LOGHI['reclami-pa'][1])
LOGHI['rsa'] = ('Un genitore non autosufficiente: casa o RSA', LOGHI['reclami-pa'][1])
LOGHI['iscrizioni'] = ('Iscrivere i figli a scuola e al nido', LOGHI['reclami-pa'][1])
LOGHI['identita-digitale'] = ('SPID, CIE e PEC: quale mi serve', LOGHI['reclami-pa'][1])
LOGHI['acqua'] = ("La bolletta dell'acqua", LOGHI['reclami-pa'][1])
LOGHI['crediti'] = ('Mi devono dei soldi', LOGHI['reclami-pa'][1])
LOGHI['lavori-fatti-male'] = ('Ditte e artigiani: lavori fatti male', LOGHI['reclami-pa'][1])
LOGHI['strade'] = ('Le strade del mio Comune sono sicure?', LOGHI['reclami-pa'][1])

STILE_LOGO = ('.lg-f{fill:var(--carta,#FFFDF8);stroke:var(--inchiostro,#17202E);stroke-width:2.4}'
              '.lg-i{fill:none;stroke:var(--inchiostro,#17202E);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}'
              '.lg-t{fill:none;stroke:var(--accento,#C2362B);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}'
              '.lg-n{fill:var(--accento,#C2362B)}')


def logo_svg(nome, classe='logo-strumento', titolo=True):
    etichetta, corpo = LOGHI[nome]
    return f'<svg class="{classe}" viewBox="0 0 64 64" role="img" aria-label="Logo {'del Polpo' if etichetta == 'Polpo' else 'dello ' + etichetta[3:] if etichetta.startswith('Lo ') else 'di ' + etichetta}">{corpo}</svg>'


def favicon(nome):
    """Versione autonoma per la scheda del browser: colori fissi, niente variabili."""
    _, corpo = LOGHI[nome]
    stile = STILE_LOGO.replace('var(--carta,#FFFDF8)', '#FFFDF8').replace('var(--inchiostro,#17202E)', '#17202E').replace('var(--accento,#C2362B)', '#C2362B')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>{stile}</style>{corpo}</svg>\n'


def applica_loghi():
    nomi_h1 = {'assistente': 'Chiedi al Polpo', 'navigatore': 'Navigatore dei servizi', 'mi-spetta': 'Mi spetta', 'faccio-ricorso': 'Faccio ricorso?',
               'chiedo-gli-atti': 'Chiedo gli atti', 'mi-rimborsano': 'Mi rimborsano?', 'reclami-pa': 'Reclami alla PA', 'segnalazioni': 'Segnalazioni urbane',
               'bilancio-comune': 'Il bilancio del mio Comune', 'appalti': 'Red flag sugli appalti', 'raccolte-firme': 'Raccolte firme in corso', 'garanzia': 'Si è rotto o ci ho ripensato', 'liste-attesa': 'La visita nei tempi', 'truffe': 'È una truffa?', 'raccolta': 'Chi raccoglie i rifiuti?', 'per-te': 'Per te', 'progetti-comune': 'I fondi europei nel mio Comune', 'bollette': 'Quanto risparmi in bolletta?', 'imu': 'Quanto pago di IMU?', 'eletti': 'Chi ti rappresenta', 'disdette': 'Disdici un abbonamento', 'affitto': 'Affitto: i tuoi diritti', 'condominio': 'Condominio: i tuoi diritti', 'pensione': 'Quando vado in pensione?', 'tasse': 'Dove finiscono le mie tasse', 'rischi': 'I rischi del mio territorio', 'scuole': 'Le scuole del mio Comune', 'eredita': "Un'eredità: cosa fare e entro quando", 'lavoro': 'Lavoro: i tuoi diritti', 'disabilita': 'Disabilità: permessi e agevolazioni', 'cartelle': 'Una cartella o un avviso da pagare', 'lavori-casa': 'Lavori in casa: quanto detrai', 'banca': 'Problemi con la banca', 'sanita': 'Sanità: i tuoi diritti', 'voto': 'Come si vota', 'dichiarazione': 'Il 730 senza perdere soldi', 'isee': 'Il mio ISEE: stima e cosa cambia', 'telemarketing': 'Basta telefonate e pubblicità', 'incidente': 'Incidente stradale e assicurazione', 'colf-badanti': 'Colf, badanti e baby sitter', 'naspi': 'NASpI: quanto e per quanto', 'comprare-casa': 'Comprare casa: tasse e controlli', 'auto': "Bollo, RC e revisione dell'auto", 'amministratore-sostegno': 'Amministratore di sostegno', 'universita': 'Università: tasse e borse di studio', 'reversibilita': 'Pensione di reversibilità', 'testamento': 'Fare testamento', 'infortunio': 'Infortunio sul lavoro e malattia professionale', 'denuncia': 'Denuncia e querela', 'pignoramento': 'Cosa possono pignorarmi', 'privacy': 'I miei dati personali', 'documenti': "Carta d'identità, passaporto e patente", 'tari': 'Quanto pago di TARI', 'separazione': 'Separazione e divorzio', 'residenza': 'Cambio di residenza: chi avvisare', 'nascita': 'Aspetto un bambino: congedi e aiuti', 'mutuo': 'Il mio mutuo', 'soggiorno': 'Permesso di soggiorno e cittadinanza', 'partita-iva': 'Aprire la partita IVA: quanto pago', 'patrocinio': "L'avvocato pagato dallo Stato", 'permessi-edilizi': 'Che permesso serve per i lavori', 'debiti': 'Troppi debiti: come uscirne', 'associazione': "Fondare un'associazione", 'vicini': 'Liti con i vicini', 'concorsi': 'Concorsi pubblici', 'busta-paga': 'Leggo la mia busta paga', 'fondo-pensione': 'TFR: in azienda o nel fondo pensione', 'malattia': 'Malattia: visite fiscali e stipendio', 'rsa': 'Un genitore non autosufficiente: casa o RSA', 'iscrizioni': 'Iscrivere i figli a scuola e al nido', 'identita-digitale': 'SPID, CIE e PEC: quale mi serve', 'acqua': "La bolletta dell'acqua", 'crediti': 'Mi devono dei soldi', 'lavori-fatti-male': 'Ditte e artigiani: lavori fatti male', 'strade': 'Le strade del mio Comune sono sicure?'}
    for t, h1 in nomi_h1.items():
        cartella = os.path.join(REPO, t)
        open(os.path.join(cartella, 'src', 'logo.svg'), 'w', encoding='utf-8').write(favicon(t))
        p = os.path.join(cartella, 'index.html')
        s = open(p, encoding='utf-8').read()
        blocco = f'<!--logo:{t}--><div class="titolo-logo">{logo_svg(t)}<h1>{h1}</h1></div><!--/logo-->'
        if f'<!--logo:{t}-->' in s:
            s = re.sub(rf'<!--logo:{re.escape(t)}-->.*?<!--/logo-->', lambda m: blocco, s, count=1, flags=re.S)
        else:
            s = s.replace(f'<h1>{h1}</h1>', blocco, 1)
        s = re.sub(r'<link rel="icon" href="src/comune/marchio\.svg" type="image/svg\+xml">', '<link rel="icon" href="src/logo.svg" type="image/svg+xml">', s)
        open(p, 'w', encoding='utf-8').write(s)
    # negli strumenti il logo è il Polpo con il braccio dello strumento (scripts/braccia-strumenti.py)
    import runpy
    runpy.run_path(os.path.join(REPO, 'scripts', 'braccia-strumenti.py'), run_name='__main__')
    # home: il logo dentro la scena di ogni scheda
    p = os.path.join(REPO, 'index.html')
    s = open(p, encoding='utf-8').read()
    for t in list(nomi_h1):
        s = re.sub(rf'(<!--scena:{re.escape(t)}--><div class="scena scena-{re.escape(t)}">)(?:<!--logo-->.*?<!--/logo-->)?', lambda m, t=t: m.group(1) + f'<!--logo-->{logo_svg(t, "logo-scheda")}<!--/logo-->', s, count=1, flags=re.S)
    open(p, 'w', encoding='utf-8').write(s)



if __name__ == '__main__':
    main()
    applica_loghi()
