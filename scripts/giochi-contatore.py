#!/usr/bin/env python3
"""Non far saltare il contatore: la pagina del gioco giochi/contatore/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo). I valori delle tabelle sotto il
gioco vengono dagli stessi moduli del gioco (giochi/contatore/src/dati.js e prezzi.js), letti con node, così la pagina
e il gioco non possono dire cose diverse. I prezzi li prepara scripts/giochi-contatore-dati.py.

Uso: python3 -I -B scripts/giochi-contatore.py
"""
import html
import importlib.util
import json
import os
import subprocess

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('giochi', os.path.join(REPO, 'scripts', 'giochi.py'))
_giochi = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_giochi)
cornice, tabella = _giochi.cornice, _giochi.tabella
esc = lambda t: html.escape(str(t), quote=True)

CARTELLA = os.path.join(REPO, 'giochi', 'contatore')
TITOLO = 'Non far saltare il contatore'
SOMMARIO = 'Una casa, un contatore da 3 kW e una giornata che corre: accendi, sposta e spegni prima che salti la luce. Alla fine, la bolletta.'
BRACCIO = 0


def leggi_dati():
    codice = ("import(process.argv[1]).then((d) => process.stdout.write(JSON.stringify("
              "{ PREZZI: d.PREZZI, FONTI: d.FONTI, APPARECCHI: d.APPARECCHI, DASOLI: d.DASOLI, SPRECHI: d.SPRECHI, SOLE: d.SOLE, FRIGO: d.FRIGO })))")
    r = subprocess.run(['node', '--no-warnings', '-e', codice, 'file://' + os.path.join(CARTELLA, 'src', 'dati.js')], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def it(n, cifre=1):
    return f'{n:.{cifre}f}'.replace('.', ',')


def watt(kw):
    return it(kw * 1000, 1 if kw < 0.01 else 0) + ' W' if kw < 0.8 else it(kw) + ' kW'


CSS = '''
  .palco-contatore { padding: 12px; touch-action: manipulation; }
  .palco-contatore .velo { position: relative; inset: auto; background: none; padding: 6px 0; display: block; overflow: visible; }
  .palco-contatore .velo[hidden], #tavolo[hidden], .palco-contatore [hidden] { display: none !important; }
  .barra-gioco { align-items: center; }
  .barra-gioco .suono { box-sizing: border-box; min-height: 44px; display: inline-flex; align-items: center; padding: 6px 14px; }
  #scelta-livello { border: 0; padding: 0; margin: 14px 0 0; }
  #scelta-livello legend { font-weight: 600; color: var(--inchiostro); padding: 0; }
  #livelli { display: grid; grid-template-columns: repeat(4, minmax(44px, 72px)); gap: 8px; margin: 8px 0 4px; }
  #livelli button { min-height: 46px; border: 2px solid var(--riga); border-radius: 10px; background: var(--carta); color: var(--inchiostro); font-family: var(--titoli); font-size: 20px; cursor: pointer; }
  #livelli button[aria-pressed="true"] { border-color: var(--accento); background: var(--accento); color: var(--sul-accento); }
  #livelli button:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  #livello-testo { margin: 0; min-height: 2.9em; }

  #tavolo { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr); }
  .quadro { display: grid; gap: 10px; align-content: start; min-width: 0; }
  @media (min-width: 760px) { #tavolo { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 16px; } #richieste { grid-template-columns: minmax(0, 1fr) !important; min-height: 0 !important; } .quadro-giorno { grid-column: 1 / -1; } }

  /* la casa in sezione */
  #casa { position: relative; width: 100%; aspect-ratio: 360 / 312; }
  #casa > svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  #casa .muro { fill: var(--carta); stroke: var(--inchiostro-2); stroke-width: 2.5; }
  #casa .tetto { fill: var(--carta); stroke: var(--inchiostro-2); stroke-width: 2.5; stroke-linejoin: round; }
  #casa .arredo { fill: none; stroke: var(--inchiostro-3); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  #casa .stanza { font-family: var(--cifre); font-size: 8.5px; fill: var(--inchiostro-3); }
  #casa .buio-velo { fill: #0B0B0A; opacity: 0; transition: opacity .6s; }
  #casa[data-notte="1"] .buio-velo { opacity: .3; }
  #casa[data-buio="1"] .buio-velo { opacity: .82; transition: none; }
  #casa[data-buio="1"] .app, #casa[data-buio="1"] #batteria { opacity: .3; }
  #pannelli { display: none; }
  #casa[data-sole="1"] #pannelli { display: inline; }
  #pannelli path { fill: var(--inchiostro); stroke: var(--carta); stroke-width: 1; }
  #polpo-testa { transform-box: fill-box; transform-origin: 50% 100%; }
  #polpo-testa.contento { animation: salta .5s ease; }
  #polpo-testa.triste { animation: scuoti .5s ease; }
  #braccio { fill: none; stroke: var(--accento); stroke-width: 6; stroke-linecap: round; opacity: 0; pointer-events: none; }
  #braccio.tocca { animation: braccio .6s ease; }
  @keyframes braccio { 0% { opacity: 0; } 20%, 60% { opacity: .95; } 100% { opacity: 0; } }
  #astro, #nuvola { position: absolute; font-size: clamp(18px, 5vw, 26px); line-height: 1; pointer-events: none; }
  #nuvola { top: 1%; }

  .app, .spreco, #batteria { all: unset; box-sizing: border-box; position: absolute; cursor: pointer; min-width: 44px; min-height: 44px; display: grid; place-content: center; justify-items: center; transform: translate(-50%, -50%); touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
  .app, #batteria { width: 14.2%; aspect-ratio: 1; border-radius: 12px; border: 2px solid var(--riga); background: linear-gradient(to top, color-mix(in srgb, var(--si) 30%, transparent) var(--fatto, 0%), transparent var(--fatto, 0%)), var(--fondo); color: var(--inchiostro); }
  .app span, #batteria span { font-size: clamp(19px, 5.2vw, 27px); line-height: 1.1; }
  .app small, #batteria small { font-family: var(--cifre); font-size: clamp(10px, 2.7vw, 12px); line-height: 1.1; color: var(--inchiostro-2); white-space: nowrap; letter-spacing: -0.04em; }
  .app[data-stato="fermo"] { opacity: .5; border-style: dashed; }
  .app[data-stato="serve"] { border-color: var(--forse); }
  .app[data-stato="serve"]::after { content: "!"; position: absolute; top: -8px; right: -7px; width: 18px; height: 18px; border-radius: 50%; background: var(--forse); color: var(--fondo); font-family: var(--cifre); font-size: 13px; font-weight: 700; display: grid; place-content: center; }
  .app[data-stato="acceso"], #batteria[data-stato="acceso"] { border-color: var(--si); box-shadow: 0 0 0 3px color-mix(in srgb, var(--si) 35%, transparent); }
  .app[data-stato="acceso"]::after { content: "ON"; position: absolute; top: -8px; right: -7px; padding: 2px 5px; border-radius: 9px; background: var(--si); color: var(--fondo); font-family: var(--cifre); font-size: 10px; font-weight: 700; line-height: 1.2; }
  .app[data-stato="acceso"] span { animation: lavora .5s ease-in-out infinite alternate; }
  @keyframes lavora { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
  .app:focus-visible, .spreco:focus-visible, #batteria:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  .spreco { width: 46px; height: 46px; z-index: 2; }
  .spreco span { font-size: clamp(18px, 5vw, 25px); line-height: 1; }
  .spreco[data-tipo="acceso"] span { filter: drop-shadow(0 0 5px var(--forse)); animation: pulsa .7s ease-in-out infinite alternate; }
  .spreco[data-tipo="acceso"]::after { content: "?"; position: absolute; top: 2px; right: 2px; font-family: var(--cifre); font-weight: 700; font-size: 14px; color: var(--accento); }
  .spreco[data-tipo="spia"]::before { content: ""; width: 9px; height: 9px; border-radius: 50%; background: var(--accento); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accento) 30%, transparent), 0 0 12px var(--accento); animation: pulsa .6s ease-in-out infinite alternate; }
  @keyframes pulsa { from { transform: scale(.82); } to { transform: scale(1.12); } }
  [data-evento] { position: absolute; transform: translate(-50%, -50%); font-size: clamp(16px, 4.4vw, 24px); white-space: nowrap; opacity: .55; pointer-events: none; }
  [data-evento][data-ora="1"] { opacity: 1; animation: pulsa .25s linear infinite alternate; }
  #riarma { position: absolute; left: 50%; top: 58%; transform: translate(-50%, -50%); z-index: 4; min-height: 56px; padding: 14px 22px; font-size: 15px; background: var(--accento); color: var(--sul-accento); border-color: var(--accento); white-space: nowrap; }
  .galleggia { position: absolute; z-index: 5; transform: translate(-50%, -50%); font-family: var(--titoli); font-weight: 800; font-size: 22px; pointer-events: none; animation: sali 1.1s ease-out both; text-shadow: 0 0 6px var(--fondo), 0 0 6px var(--fondo); }
  .galleggia.si { color: var(--si); } .galleggia.forse { color: var(--forse); }
  @keyframes sali { to { transform: translate(-50%, -170%); opacity: 0; } }
  #casa.scossa { animation: scossa .35s linear; }
  @keyframes scossa { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }
  .palco-contatore[data-pausa="1"] #casa { opacity: .6; }

  /* il contatore */
  #contatore { border: 2px solid var(--riga); border-radius: 10px; padding: 8px 10px 10px; background: var(--carta); }
  #contatore[data-stato="giallo"] { border-color: var(--forse); }
  #contatore[data-stato="rosso"], #contatore[data-stato="buio"] { border-color: var(--accento); background: var(--accento-tenue); }
  .c-righe { display: flex; justify-content: space-between; align-items: baseline; gap: 4px 12px; flex-wrap: wrap; font-family: var(--cifre); font-size: 12.5px; color: var(--inchiostro-2); }
  #kw { font-family: var(--titoli); font-weight: 800; font-size: 26px; line-height: 1; color: var(--inchiostro); min-width: 3.6em; }
  #kw-stato { font-weight: 600; font-size: 14px; color: var(--si); }
  #contatore[data-stato="giallo"] #kw-stato { color: var(--forse); }
  #contatore[data-stato="rosso"] #kw-stato, #contatore[data-stato="buio"] #kw-stato { color: var(--accento); }
  .scala { position: relative; height: 16px; margin: 7px 0 16px; border-radius: 4px; background: var(--riga); }
  #ago { display: block; height: 100%; width: 0; border-radius: 4px; background: var(--si); transition: width .18s ease-out; }
  #contatore[data-stato="giallo"] #ago { background: var(--forse); }
  #contatore[data-stato="rosso"] #ago { background: var(--accento); }
  .scala u { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--inchiostro); text-decoration: none; }
  .scala u::after { content: attr(data-t); position: absolute; top: 100%; left: 50%; transform: translateX(-50%); font-family: var(--cifre); font-size: 11px; line-height: 1.2; color: var(--inchiostro-2); white-space: nowrap; }
  #giornata { display: block; width: 100%; height: 104px; border-radius: 6px; }
  .legenda { margin: 0; font-size: 12px; line-height: 1.35; color: var(--inchiostro-3); }

  /* le richieste */
  #richieste { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; align-content: start; min-height: 136px; }
  #richieste li { min-width: 0; }
  #richieste button, #richieste .imprevisto { all: unset; box-sizing: border-box; position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 6px; width: 100%; min-height: 44px; padding: 5px 8px; border: 2px solid var(--riga); border-radius: 8px; background: var(--carta); line-height: 1.25; }
  #richieste button { cursor: pointer; }
  #richieste button:focus-visible { outline: 3px solid var(--accento); outline-offset: 1px; }
  #richieste b { position: relative; font-size: 13px; color: var(--inchiostro); white-space: nowrap; }
  #richieste em { font-style: normal; display: inline-block; min-width: 1.5em; }
  #richieste span { position: relative; grid-column: 1 / -1; font-size: 12.5px; color: var(--inchiostro-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #richieste small { position: relative; grid-row: 1; grid-column: 2; font-family: var(--cifre); font-size: 11px; color: var(--inchiostro-2); white-space: nowrap; align-self: center; }
  .ri-barra { position: absolute; inset: 0 auto 0 0; background: color-mix(in srgb, var(--si) 22%, transparent); }
  #richieste button[data-stato="acceso"] { border-color: var(--si); }
  #richieste button[data-stato="stretto"] { border-color: var(--forse); }
  #richieste button[data-stato="tardi"] { border-color: var(--accento); }
  #richieste .imprevisto { border-style: dashed; border-color: var(--forse); }
  #richieste .vuoto { grid-column: 1 / -1; padding: 10px 2px; font-size: 14px; color: var(--inchiostro-3); }
  @media (max-width: 420px) { #riarma { font-size: 12.5px; padding: 14px 16px; } .barra-gioco { gap: 2px 10px; } #fase { display: none; } #sole:not(:empty) { order: 3; flex-basis: 100%; } .c-righe { font-size: 12px; } #richieste small { grid-row: 3; grid-column: 1 / -1; justify-self: start; } #richieste { min-height: 186px; } .palco-contatore { padding: 8px; } }

  /* la bolletta */
  #bolletta { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 15px; }
  #bolletta caption { text-align: left; font-weight: 600; color: var(--inchiostro); padding-bottom: 4px; }
  #bolletta th { text-align: left; font-family: var(--cifre); font-size: 12px; color: var(--inchiostro-3); padding: 4px 8px 4px 0; border-bottom: 1px solid var(--inchiostro-3); }
  #bolletta td { padding: 5px 8px 5px 0; border-bottom: 1px solid var(--riga-tenue); color: var(--inchiostro-2); vertical-align: top; }
  #bolletta .n { text-align: right; font-family: var(--cifre); white-space: nowrap; padding-right: 0; padding-left: 10px; }
  #bolletta .n small { display: block; font-size: 11px; color: var(--si); }
  #bolletta tfoot th, #bolletta tfoot td { font-weight: 700; color: var(--inchiostro); font-size: 16px; border-bottom: 0; border-top: 2px solid var(--inchiostro); }
  .b-barra { display: block; height: 5px; margin-top: 3px; border-radius: 3px; background: var(--accento); }
  #t-fine:focus { outline: none; }
  .regole-gioco h3 { margin: 28px 0 6px; font-size: 22px; }
  .regole-gioco th[data-tipo="n"] button { text-align: right; }
  .regole-gioco td.n { text-align: right; font-family: var(--cifre); white-space: nowrap; }
  .regole-gioco .ordinabile td small { display: block; color: var(--inchiostro-3); }
  @media (prefers-reduced-motion: reduce) { #casa *, #casa.scossa { animation: none !important; transition: none !important; } .galleggia { animation: sali 1.1s steps(2) both !important; } }
'''

# La casa: soffitta con il Polpo, due piani di tre stanze, 360 × 312
CASA_SVG = '''<svg viewBox="0 0 360 312" aria-hidden="true">
          <path class="tetto" d="M6 72 L180 14 L354 72 Z"/>
          <g id="pannelli"><path d="M214 24 L242 33.400 L236 42 L208 32.600 Z"/><path d="M246 34.700 L274 44.100 L268 52.700 L240 43.300 Z"/><path d="M278 45.400 L306 54.800 L300 63.400 L272 54 Z"/></g>
          <rect class="muro" x="8" y="72" width="344" height="117"/>
          <rect class="muro" x="8" y="189" width="344" height="117"/>
          <path class="arredo" style="stroke:var(--inchiostro-2);stroke-width:2.5" d="M123 72 V306 M238 72 V306"/>
          <path class="arredo" d="M2 307.500 H358"/>
          <!-- bagno: finestra e specchio -->
          <path class="arredo" d="M20 92 h18 v18 h-18 z M29 92 v18 M20 101 h18 M64 92 q10 -6 20 0 v20 h-20 z"/>
          <!-- camera: TV, letto -->
          <path class="arredo" d="M134 88 h36 v24 h-36 z M148 116 h8 M152 112 v4 M188 178 v-26 M188 168 h42 v10 M188 160 h14 q4 0 4 8"/>
          <!-- studio: scrivania con computer, mensola con la console -->
          <path class="arredo" d="M290 126 h50 M290 98 h28 v22 h-28 z M300 126 l2 -6 M296 126 v50 M334 126 v50 M248 176 h34 v-18 h-34 z M248 148 h30"/>
          <!-- cucina: pensili e cappa -->
          <path class="arredo" d="M16 202 h30 v22 h-30 z M31 202 v22 M72 202 h28 l8 18 h-44 z"/>
          <!-- soggiorno: TV, divano, lampada -->
          <path class="arredo" d="M132 206 h42 v28 h-42 z M147 238 h12 M153 234 v4 M134 296 v-18 q0 -6 6 -6 h30 q6 0 6 6 v18 M140 284 h30 M210 214 v-12 M202 214 h16 l-4 -10 h-8 z"/>
          <!-- garage: serranda, quadro del contatore -->
          <path class="arredo" d="M246 212 h66 M246 220 h66 M246 228 h66 M324 204 h18 v24 h-18 z M328 210 h10 M331 218 h4"/>
          <g class="stanze"><text class="stanza" x="14" y="84">bagno</text><text class="stanza" x="200" y="84">camera</text><text class="stanza" x="244" y="84">studio</text><text class="stanza" x="84" y="199">cucina</text><text class="stanza" x="184" y="199">soggiorno</text><text class="stanza" x="244" y="199">garage</text></g>
          <rect class="buio-velo" x="8" y="72" width="344" height="234"/>
          <g transform="translate(180 54) scale(.2)"><g id="polpo-testa">
            <path d="M-60 30 C-110 44 -130 76 -176 66 M-34 44 C-60 70 -70 84 -112 88 M34 44 C60 70 70 84 112 88 M60 30 C110 44 130 76 176 66" fill="none" stroke="var(--accento)" stroke-width="20" stroke-linecap="round"/>
            <path d="M-82 34 C-104 -96 104 -96 82 34 C64 64 -64 64 -82 34 Z" fill="var(--accento)"/>
            <g fill="none" stroke="var(--fondo)" stroke-width="8"><circle cx="-27" cy="-6" r="22"/><circle cx="27" cy="-6" r="22"/><path d="M-5 -6 H5 M-14 26 Q0 36 14 26" stroke-linecap="round"/></g>
            <g fill="var(--fondo)"><circle cx="-27" cy="-4" r="8"/><circle cx="27" cy="-4" r="8"/></g>
          </g></g>
          <path id="braccio" d="M180 52"/>
        </svg>'''

# dove stanno i comandi nella casa, in punti del disegno (360 × 312)
POSTI_APP = {'b': (38, 155), 'l': (93, 155), 'c': (207, 128), 'f': (38, 272), 'p': (93, 272), 'a': (208, 270), 'e': (266, 272)}
POSTI_SPRECHI = {'cam': (152, 100), 'con': (265, 160), 'pc': (304, 108), 'orf': (31, 222), 'pia': (87, 222), 'sog': (153, 220)}
POSTI_EVENTI = {'phon': (74, 101), 'aspira': (207, 232)}
pos = lambda p: f'left:{p[0] / 3.6:.2f}%;top:{p[1] / 3.12:.2f}%'


def casa_html(d):
    app = ''.join(f'<button type="button" class="app" data-app="{k}" data-stato="fermo" style="{pos(POSTI_APP[k])}" aria-label="{esc(a["nome"])}"><span aria-hidden="true">{a["emoji"]}</span><small></small></button>'
                  for k, a in d['APPARECCHI'].items())
    spr = ''.join(f'<button type="button" class="spreco" data-luogo="{k}" style="{pos(p)}" hidden><span aria-hidden="true"></span></button>' for k, p in POSTI_SPRECHI.items())
    ev = ''.join(f'<span data-evento="{k}" style="{pos(p)}" aria-hidden="true" hidden></span>' for k, p in POSTI_EVENTI.items())
    return f'''<div id="casa" role="group" aria-label="La casa in sezione">
        <span id="astro" aria-hidden="true">☀️</span><span id="nuvola" aria-hidden="true" hidden>☁️</span>
        {CASA_SVG}
        {app}<button type="button" id="batteria" style="{pos((322, 272))}" hidden><span aria-hidden="true">🔋</span><small></small></button>{spr}{ev}
        <button type="button" class="btn" id="riarma" hidden>⚡ Riattiva il contatore</button>
      </div>'''


def pagina():
    d = leggi_dati()
    P, F = d['PREZZI'], d['FONTI']
    link = lambda k: f'<a href="{esc(F[k]["url"])}" target="_blank" rel="noopener">{esc(F[k]["titolo"])}</a>'
    cent = lambda x: it(x * 100)

    righe = []
    for a in d['APPARECCHI'].values():
        righe.append([(f'{a["emoji"]} {esc(a["nome"])}', a['nome']), (watt(a['kw']), a['kw']), ('Elettrodomestico', 'Elettrodomestico'), (esc(a['nota']), a['nota']), (link(a['fonte']), F[a['fonte']]['titolo'])])
    ph = d['DASOLI']['phon']
    righe.append([(f'{ph["emoji"]} Phon', 'Phon'), (watt(ph['kw']), ph['kw']), ('Elettrodomestico', 'Elettrodomestico'), (esc(ph['nota']), ph['nota']), (link(ph['fonte']), F[ph['fonte']]['titolo'])])
    righe.append([('🧊 Frigorifero', 'Frigorifero'), (watt(d['FRIGO']['kw']), d['FRIGO']['kw']), ('Sempre acceso', 'Sempre acceso'), ('0,77 kWh al giorno: 32 W è la media, il motore va e viene.', ''), (link('targa'), F['targa']['titolo'])])
    for s in d['SPRECHI'].values():
        tipo = 'Stand-by' if s['standby'] else 'Acceso per nessuno'
        righe.append([(f'{s["emoji"]} {esc(s["nome"])}', s['nome']), (watt(s['kw']), s['kw']), (tipo, tipo), (esc(s['nota']), s['nota']), (link(s['fonte']), F[s['fonte']]['titolo'])])
    righe.sort(key=lambda r: -r[1][1])
    t_app = tabella('t-apparecchi', [('Che cosa', 't'), ('Potenza tipica', 'n'), ('Tipo', 't'), ('Da sapere', 't'), ('Fonte', 't')], righe, 1)

    orari = {'F1': 'Dal lunedì al venerdì, 8-19', 'F2': 'Dal lunedì al venerdì, 7-8 e 19-23; sabato, 7-23', 'F3': 'Dal lunedì al sabato, 23-7; domenica e festivi, tutto il giorno'}
    t_fasce = tabella('t-fasce', [('Fascia', 't'), ('Quando (ARERA)', 't'), ('Solo energia', 'n'), ('Tutto compreso, nel gioco', 'n')],
                      [[(f, f), (orari[f], orari[f]), (cent(P['energia'][f]) + ' c/kWh', P['energia'][f]), (cent(P['kwh'][f]) + ' c/kWh', P['kwh'][f])] for f in ('F1', 'F2', 'F3')])

    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Ore <b id="ora">6:00</b></span><span id="vite" role="img" aria-label="pazienza di casa: 3 su 3">♥♥♥</span><span id="serie"></span><span id="fase"></span><button type="button" class="suono" id="pausa" hidden>⏸ Pausa</button><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito" id="esito" aria-live="polite"></p>
    <div class="palco palco-contatore">
      <div id="tavolo" hidden>
      {casa_html(d)}
      <div class="quadro">
        <div id="contatore" data-stato="verde" role="group" aria-label="Il contatore">
          <div class="c-righe"><span id="kw">0,0 kW</span><span id="kw-stato">✓ Tutto bene</span></div>
          <div class="scala" aria-hidden="true"><i id="ago"></i><u style="left:55%" data-t="3,3"></u><u style="left:66.670%" data-t="4"></u></div>
          <div class="c-righe"><span id="fascia"></span><span id="sole"></span><span>finora <b id="spesa">0,00 €</b></span></div>
        </div>
        <ul id="richieste" aria-label="Le richieste di casa"></ul>
      </div>
      <div class="quadro quadro-giorno">
        <canvas id="giornata" role="img" aria-label="La giornata: le fasce con il prezzo in centesimi, i consumi già fatti, quelli in arrivo e le scadenze delle richieste."></canvas>
        <p class="legenda">In alto le fasce con i centesimi a kWh e le scadenze. Barre piene: preso dalla rete. Barre chiare: in arrivo. Area tratteggiata: il sole.</p>
      </div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Non far saltare il contatore</h2>
        <p>Una casa, un contatore da 3 kW, una giornata in due minuti e mezzo. Marco vuole la doccia, Ada il bucato, Teo la pizza. Accendi tutto insieme e resti al buio.</p>
        <ol>
          <li><b>Tocca un elettrodomestico</b> per accenderlo, ritoccalo per metterlo in pausa. Ogni richiesta ha un'ora: se la manchi di troppo, qualcuno perde la pazienza.</li>
          <li><b>Guarda il contatore</b>: fino a 3,3 kW va sempre bene, fino a 4 resiste tre ore, oltre <b>scatta entro due minuti</b>. È la regola vera.</li>
          <li><b>Scova gli sprechi</b>: TV accese per nessuno e puntini rossi di stand-by. Prima li spegni, più valgono.</li>
          <li>Se puoi scegliere l'ora, guarda la <b>fascia</b>: la sera costa di più. Dal terzo livello arriva il sole sul tetto.</li>
        </ol>
        <fieldset id="scelta-livello"><legend>Da dove cominci?</legend>
          <div id="livelli"><button type="button" data-livello="1" aria-label="Livello 1">1</button><button type="button" data-livello="2" aria-label="Livello 2">2</button><button type="button" data-livello="3" aria-label="Livello 3">3</button><button type="button" data-livello="4" aria-label="Livello 4">4</button></div>
          <p id="livello-testo" aria-live="polite"></p>
        </fieldset>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è la stessa giornata per tutti. Oggi: <span id="livello-giorno"></span>.</small></div>
        <p><small>Con la tastiera: i tasti da 1 a 7 accendono scaldabagno, lavatrice, lavastoviglie, forno, aspirapolvere, condizionatore e auto; S spegne uno spreco, B cambia l'uso della batteria, R riattiva il contatore, P mette in pausa.</small></p>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine" tabindex="-1">Sono le sei: giornata finita</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <p class="vicino" id="fine-conti"></p>
        <div id="fine-premi"></div>
        <button type="button" class="btn btn-primario" id="avanti" hidden></button><button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="cambia">Cambia livello</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <div id="fine-classifica" class="classifica" hidden></div>
        <table id="bolletta"><caption>La bolletta della giornata</caption><thead><tr><th scope="col">Chi ha consumato</th><th scope="col" class="n">kWh</th><th scope="col" class="n">Spesa</th></tr></thead><tbody></tbody><tfoot></tfoot></table>
        <p id="fine-meglio"></p>
        <p><b>Da portare a casa</b></p>
        <ul id="fine-errori"></ul>
        <p>Vuoi sapere se la tua offerta della luce è cara? <a href="../../bollette/">Quanto risparmi in bolletta?</a> confronta quelle del Portale Offerte.</p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">I dati del gioco</div>
    <h2 id="t-regole">Il contatore vero, i consumi tipici, i prezzi</h2>
    <p>Potenze e consumi sono <b>valori tipici</b>: i tuoi sono scritti sulla targhetta di ogni apparecchio, e il contatore mostra sul display quanto stai chiedendo in quel momento.</p>
    <h3>Quando scatta il contatore</h3>
    <ol class="lista">
      <li>Con un contratto da 3 kW puoi prendere <b>fino a 3,3 kW senza limiti di tempo</b>: il 10% in più della potenza impegnata. {link('potenza')}.</li>
      <li>Sopra i 3,3 e <b>fino a 4 kW hai almeno tre ore</b>. Nel gioco stacca a tre ore esatte. {link('contatore')}.</li>
      <li><b>Sopra i 4 kW scatta entro due minuti</b> (stessa guida). Nel gioco il tempo rallenta, così hai modo di rimediare.</li>
      <li>I tempi sopra i 3,3 kW vengono dalla guida di E-Distribuzione. Se la tua zona ha un altro distributore le soglie possono essere un po' diverse: le trovi nel manuale del tuo contatore.</li>
      <li>Se scatta spesso puoi chiedere più potenza, anche solo mezzo kW in più. ARERA calcola circa 26 euro l'anno per ogni kW, IVA compresa, oltre ai costi della richiesta (stessa pagina del punto 1).</li>
    </ol>
    <h3>Le fasce e i prezzi</h3>
    {t_fasce}
    <p>«Solo energia» è la mediana di {P['offerte']} offerte a prezzo fisso con tre prezzi diversi, pubblicate sul {link('offerte')} al 15/11/2026: in queste offerte l'ora più cara è la sera, non il giorno. «Tutto compreso» aggiunge dispacciamento ({cent(P['dispacciamento'])} c), rete ({cent(P['rete'])} c) e oneri di sistema ({cent(P['oneri'])} c) della tabella ARERA di {esc(P['trimestre'])}, l'accisa ({cent(P['accisa'])} c, che nella casa di residenza si paga sui consumi oltre i primi 150 kWh al mese) e l'IVA al 10%. Restano fuori le quote fisse, che paghi comunque.</p>
    <p>Anche nella maggior tutela, riservata ai clienti vulnerabili, in questo trimestre la sera e la notte costano un po' più del giorno: {it(P['tutela']['F1'] * 100, 2)} centesimi in F1, {it(P['tutela']['F23'] * 100, 2)} in F23, tasse escluse. {link('tutela')}. Se hai un prezzo unico (monorario), l'ora non cambia la spesa: conta solo quanto consumi. Guarda la tua bolletta. Gli orari delle fasce: {link('fasce')}.</p>
    <p>Di notte la lavatrice può disturbare i vicini: controlla il regolamento del condominio.</p>
    <h3>Elettrodomestici e sprechi</h3>
    {t_app}
    <p class="nota">Tocca i titoli delle colonne per ordinare.</p>
    <h3>Il sole e la batteria</h3>
    <p>Nei livelli 3 e 4 il tetto ha pannelli da 3 kW, al massimo {it(d['SOLE']['picco'])} kW dopo le perdite. Un impianto così vicino a Roma produce in media {it(d['SOLE']['giugno'])} kWh al giorno a giugno e {it(d['SOLE']['dicembre'])} a dicembre. {link('sole')}. La batteria è da 6 kWh e 3 kW. {link('batteria')}.</p>
    <h3>Dove il gioco semplifica</h3>
    <ul>
      <li>La curva del sole e le nuvole sono inventate, e la batteria non ha perdite.</li>
      <li>Il giorno è sempre feriale, e i prezzi di fine 2026 valgono anche per il giorno di giugno.</li>
      <li>L'energia che avanza e va in rete non entra nella bolletta: viene pagata a parte, e qui non la contiamo.</li>
      <li>L'acqua calda non si raffredda, e il condizionatore tira sempre la stessa potenza.</li>
      <li>«Le scelte migliori» sono il piano più economico che il Polpo trova provando gli orari uno per uno. Forse ne esiste uno migliore di qualche centesimo.</li>
    </ul>
    <p class="nota">Fonti lette il 19/12/2026. Il gioco non sostituisce il parere di un elettricista: se il contatore scatta con pochi apparecchi accesi, può esserci un guasto.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sul contatore da 3 kW: accendi, sposta e spegni gli elettrodomestici di una casa prima che salti la luce, e leggi la bolletta della giornata. Con le regole vere del contatore, le fasce e i prezzi.',
                   'Gioca con il Polpo · braccio 1, Fa i conti dei tuoi diritti', TITOLO,
                   'Una giornata in due minuti e mezzo, un contatore da 3 kW e una famiglia impaziente. Alla fine, la bolletta.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>')


if __name__ == '__main__':
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(pagina())
    print('giochi/contatore/index.html scritto')
