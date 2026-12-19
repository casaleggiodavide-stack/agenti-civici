#!/usr/bin/env python3
"""Notte di spoglio: la pagina del gioco giochi/spoglio/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo) e i casi di
giochi/spoglio/src/casi.js, letti a mano dalle istruzioni del Ministero dell'Interno ai seggi (comunali 2026 e
referendum 2026) e dai testi unici elettorali su Normattiva. Sotto il gioco: la tabella ordinabile con tutti i casi.

Uso: python3 -I -B scripts/giochi-spoglio.py
"""
import html
import importlib.util
import json
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('giochi', os.path.join(REPO, 'scripts', 'giochi.py'))
_giochi = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_giochi)
cornice, tabella, casa = _giochi.cornice, _giochi.tabella, _giochi.casa
esc = lambda t: html.escape(str(t), quote=True)

CARTELLA = os.path.join(REPO, 'giochi', 'spoglio')
TITOLO = 'Notte di spoglio'
SOMMARIO = 'Sei scrutatore: apri le schede e lanciale nella pila giusta. Valida, nulla, bianca o da portare al presidente? Poi il verbale deve quadrare.'
BRACCIO = 6
VERIFICATO = '19/12/2026'

N = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:'
NORME = [
    ('D.P.R. 570/1960, artt. 57, 64 e 69', 'Testo unico per le elezioni comunali: preferenze, validità del voto e casi di nullità', N + 'decreto.del.presidente.della.repubblica:1960-05-16;570:1~art64'),
    ('D.lgs. 267/2000, artt. 71, 72 e 73', 'Come si vota nei Comuni fino a 15.000 abitanti e in quelli più grandi', N + 'decreto.legislativo:2000-08-18;267~art72'),
    ('D.P.R. 132/1993, artt. 5 e 6', 'Quando la preferenza o la croce sul sindaco valgono anche per la lista', N + 'decreto.del.presidente.della.repubblica:1993-04-28;132~art6'),
    ('D.P.R. 361/1957, artt. 68, 69 e 70', 'Le regole dello scrutinio che valgono anche per i referendum', N + 'decreto.del.presidente.della.repubblica:1957-03-30;361:1~art70'),
    ('Legge 352/1970, art. 35', 'La scheda del referendum abrogativo', N + 'legge:1970-05-25;352~art35'),
]


def leggi_casi():
    testo = open(os.path.join(CARTELLA, 'src', 'casi.js'), encoding='utf-8').read()
    fonti = json.loads(testo.split('export const FONTI = ', 1)[1].split(';\n', 1)[0])
    casi = json.loads('[' + testo.split('export const CASI = [', 1)[1].rsplit('];', 1)[0] + ']')
    return fonti, casi


CSS = '''
  .palco-sp { padding: 10px; overflow: hidden; background: radial-gradient(120% 60% at 50% 46%, color-mix(in srgb, var(--forse) 13%, var(--fondo)), var(--fondo) 70%); }
  .palco-sp .velo { padding: 10px; }
  .tavolo-sp { position: relative; max-width: 620px; margin: 0 auto; }
  .tavolo-sp[hidden] { display: none; }
  .capo-sp > span:first-of-type { flex: 1; min-width: 0; }
  .capo-sp { display: flex; gap: 4px 12px; align-items: center; margin: 0 0 8px; font-size: 14px; color: var(--inchiostro-2); min-height: 44px; }
  .capo-sp .logo-polpo { width: 44px; height: 44px; flex: none; overflow: visible; }
  .capo-sp .logo-polpo.contento { animation: salta .5s ease; }
  .capo-sp .logo-polpo.triste { animation: scuoti .5s ease; }
  .capo-sp #sp-ora { font-family: var(--cifre); color: var(--forse); }
  .capo-sp .votanti { margin-left: auto; white-space: nowrap; }
  .capo-sp .votanti b { font-family: var(--titoli); font-size: 22px; color: var(--inchiostro); }
  .pile-sp { display: grid; gap: 8px; grid-template-columns: repeat(var(--n, 3), minmax(0, 1fr)); }
  .pila { all: unset; box-sizing: border-box; position: relative; cursor: pointer; min-width: 0; min-height: 62px; padding: 7px 6px 7px 9px; background: var(--carta); border: 1.5px solid var(--riga); border-radius: 8px; color: var(--inchiostro-2); box-shadow: 0 3px 0 -1px var(--riga), 0 6px 0 -2px var(--riga-tenue); transition: transform .12s, border-color .12s; -webkit-tap-highlight-color: transparent; }
  .pila:hover { border-color: var(--inchiostro-3); }
  .pila:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  .pila.mira { border-color: var(--forse); border-style: dashed; transform: scale(1.05); background: color-mix(in srgb, var(--forse) 18%, var(--carta)); }
  .pila.presa { animation: presa .35s ease; }
  @keyframes presa { 40% { transform: scale(1.09); } }
  .testa-pila { display: flex; gap: 6px; align-items: center; padding-right: 22px; min-height: 26px; }
  .testa-pila b { font-family: var(--titoli); font-size: 15.5px; line-height: 1.1; color: var(--inchiostro); overflow-wrap: anywhere; }
  .pila .sim { width: 26px; height: 26px; flex: none; color: var(--inchiostro); }
  .nomi { display: block; margin-top: 3px; font-size: 12.5px; line-height: 1.25; color: var(--inchiostro-2); }
  .nomi i { font-style: normal; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .riga-lista { display: flex; gap: 5px; align-items: center; }
  .riga-lista svg { width: 22px; height: 22px; flex: none; }
  .riga-lista i { display: inline; white-space: normal; }
  .riga-lista i + i::before { content: ", "; }
  .conta { position: absolute; top: 5px; right: 7px; font-family: var(--titoli); font-weight: 800; font-size: 20px; line-height: 1; color: var(--forse); }
  .pila kbd { display: none; position: absolute; bottom: 4px; right: 7px; font-family: var(--cifre); font-size: 11px; color: var(--inchiostro-3); }
  @media (hover: hover) and (min-width: 700px) { .pila kbd { display: block; } }
  .pila[data-pila="si"] b, .pila[data-pila="no"] b { font-size: 26px; }
  .centro-sp { display: grid; justify-items: center; margin: 12px 0 10px; }
  #sp-posto { position: relative; width: min(318px, 100%, max(258px, 100svh - 390px)); aspect-ratio: 300 / 296; }
  #sp-posto::before { content: ""; position: absolute; inset: 6% 8%; border: 1.5px dashed var(--riga); border-radius: 8px; }
  #sp-posto::after { content: ""; position: absolute; z-index: 0; inset: 3px -2px -3px 2px; background: var(--foglio); border: 1px solid #b9b4a6; border-radius: 3px; transform: rotate(3.5deg); opacity: 0; pointer-events: none; }
  #sp-posto.doppia::after { opacity: 1; }
  #sp-posto.staccata::after { opacity: 0; transform: translate(34px, 70px) rotate(24deg); transition: transform .4s ease, opacity .4s ease; }
  #sp-chiusa { all: unset; box-sizing: border-box; cursor: pointer; position: absolute; z-index: 1; left: 12%; right: 12%; top: 27%; height: 46%; display: grid; place-content: center; justify-items: center; gap: 6px; background: linear-gradient(var(--foglio) 0 48%, #d9d5ca 49%, var(--foglio) 52%); color: var(--foglio-inchiostro); border: 1px solid #b9b4a6; border-radius: 3px; box-shadow: 0 14px 26px -14px rgba(0,0,0,.7); touch-action: none; text-align: center; }
  #sp-chiusa[hidden], #sp-carta[hidden] { display: none; }
  #sp-chiusa:focus-visible, #sp-carta:focus-visible { outline: 3px solid var(--accento); outline-offset: 3px; }
  #sp-chiusa b { font-family: var(--titoli); font-size: 22px; }
  #sp-chiusa span { font-size: 13.5px; color: #4d525f; visibility: hidden; }
  #sp-posto.prima #sp-chiusa span { visibility: visible; }
  #sp-chiusa.esce-urna { animation: urna .22s ease; }
  @keyframes urna { from { transform: translateY(46px) rotate(-5deg) scale(.7); opacity: 0; } }
  #sp-posto.doppia:has(#sp-chiusa:not([hidden]))::after { inset: 29% 10% 25% 14%; }
  #sp-carta { position: absolute; z-index: 2; inset: 0; background: var(--foglio); color: var(--foglio-inchiostro); border-radius: 3px; box-shadow: 0 16px 34px -16px rgba(0,0,0,.75), 0 0 0 1px #b9b4a6; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
  #sp-carta:active { cursor: grabbing; }
  #sp-carta.apre { animation: spiega .2s ease; }
  @keyframes spiega { from { transform: scaleY(.45); } }
  #sp-carta.torna { transition: transform .18s ease; }
  #sp-carta.vola { transition: transform .28s cubic-bezier(.4,.1,.6,1), opacity .28s; pointer-events: none; }
  #sp-carta svg { display: block; width: 100%; height: 100%; }
  #sp-carta .filo { fill: none; stroke: var(--foglio-inchiostro); stroke-width: 1.2; }
  #sp-carta .grosso { stroke-width: 2; }
  #sp-carta .tinto { fill: #e6e2d7; }
  #sp-carta .puntini { fill: none; stroke: #7c7f88; stroke-width: 1; stroke-dasharray: 2 3; }
  #sp-carta text { fill: var(--foglio-inchiostro); font-family: var(--testo); }
  #sp-carta .forte { font-weight: 700; }
  #sp-carta .piccola { font-size: 11px; fill: #4d525f; }
  #sp-carta .dietro rect { fill: #e9e5da; }
  #sp-carta .bollo circle { fill: none; stroke: #3c4a6b; stroke-width: 1.8; }
  #sp-carta .bollo text { fill: #3c4a6b; font-weight: 700; }
  #sp-carta .firma { fill: none; stroke: #3c4a6b; stroke-width: 1.8; stroke-linecap: round; }
  #sp-carta .vuoto { fill: none; stroke: #a9a596; stroke-width: 1.2; stroke-dasharray: 2 4; }
  #sp-carta .matita { fill: none; stroke: #4b3f86; stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round; opacity: .92; }
  #sp-carta .pallida { stroke-width: 2; opacity: .42; stroke-dasharray: 1 4; }
  #sp-carta .scritta { fill: #4b3f86; font-family: "Bradley Hand", "Segoe Print", "Chalkboard SE", "Comic Sans MS", cursive; font-weight: 700; }
  .comandi-sp { display: flex; align-items: center; gap: 12px; width: min(318px, 100%); margin-top: 10px; }
  .tempo-sp { flex: 1; height: 7px; background: var(--riga); border-radius: 4px; overflow: hidden; }
  .tempo-sp i { display: block; height: 100%; width: 100%; background: var(--forse); }
  .tempo-sp.poco i { background: var(--accento); }
  .tempo-sp[hidden] { display: none; }
  #sp-stacca { margin: 0; min-height: 44px; padding: 8px 18px; }
  #sp-stacca:disabled { opacity: .45; }
  #sp-posto.doppia.guida ~ .comandi-sp #sp-stacca:not(:disabled) { border-color: var(--forse); color: var(--forse); }
  .foglio-sp { position: absolute; z-index: 6; left: 0; right: 0; background: var(--carta); border: 1px solid var(--riga); border-radius: 10px; padding: 14px 16px; box-shadow: 0 -18px 40px -18px rgba(0,0,0,.7); }
  .foglio-sp[hidden] { display: none; }
  .foglio-sp p { margin: 0 0 8px; color: var(--inchiostro-2); font-size: 15px; line-height: 1.42; }
  .foglio-sp .btn { min-height: 46px; }
  .titolo-sp { font-family: var(--titoli); font-size: 22px !important; line-height: 1.1 !important; color: var(--inchiostro) !important; }
  #sp-spiega { position: relative; margin-top: 12px; }
  .spiegando .comandi-sp, .spiegando #sp-sotto, .spiegando .aiuto-sp { display: none; }
  #sp-spiega-titolo[data-tono="no"] { color: var(--accento) !important; }
  #sp-spiega-titolo[data-tono="forse"] { color: var(--forse) !important; }
  #sp-spiega-fonte { font-size: 13px !important; }
  #sp-intro { top: 50%; transform: translateY(-50%); max-width: 460px; margin: 0 auto; }
  #sp-intro ul { margin: 0 0 12px; padding-left: 18px; display: grid; gap: 6px; color: var(--inchiostro-2); font-size: 15px; line-height: 1.4; }
  #sp-intro-ora { font-family: var(--cifre); font-size: 13px !important; color: var(--forse) !important; }
  #sp-pausa { top: 42%; max-width: 320px; margin: 0 auto; text-align: center; z-index: 9; }
  .nebbia #sp-carta, .nebbia #sp-verbale table { filter: blur(14px); }
  .verbalizza > :not(#sp-verbale):not(#sp-pausa) { display: none !important; }
  .palco-sp .annuncio-grande { top: 11%; font-size: clamp(20px, 4vw, 34px); width: 92%; }
  #sp-verbale { position: relative; background: var(--foglio); color: var(--foglio-inchiostro); outline: none; }
  #sp-verbale .titolo-sp { color: var(--foglio-inchiostro) !important; }
  #sp-verbale p { color: #3d4250; }
  #sp-verbale table { width: 100%; border-collapse: collapse; margin: 4px 0 10px; }
  #sp-verbale th { text-align: left; font-weight: 600; font-size: 16px; padding: 7px 0; border-bottom: 1px solid #cfcabb; color: var(--foglio-inchiostro); }
  #sp-verbale td { text-align: right; font-family: "Bradley Hand", "Segoe Print", "Chalkboard SE", "Comic Sans MS", cursive; font-weight: 700; font-size: 25px; line-height: 1; padding: 4px 8px; border-bottom: 1px solid #cfcabb; color: #4b3f86; }
  #sp-verbale tbody tr { animation: riga .25s ease both; animation-delay: calc(var(--k) * .17s + .1s); }
  @keyframes riga { from { opacity: 0; transform: translateX(-14px); } }
  #sp-verbale tfoot th, #sp-verbale tfoot td { border-bottom: 0; border-top: 2px solid var(--foglio-inchiostro); font-size: 20px; }
  #sp-verbale tfoot td { font-family: var(--titoli); font-size: 28px; color: var(--foglio-inchiostro); }
  #sp-verbale-domanda { font-weight: 700; font-size: 17px !important; color: var(--foglio-inchiostro) !important; }
  #sp-verbale-scelte { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  #sp-verbale-scelte[hidden] { display: none; }
  #sp-verbale-scelte .btn { justify-content: center; text-align: center; padding: 10px 8px; color: #1d1f24; background: #fff; border-color: #1d1f24; }
  #sp-verbale-scelte .btn:disabled { opacity: .4; }
  #sp-verbale .tempo-sp { width: 100%; background: #ddd8ca; margin: 0 0 12px; }
  #sp-verbale .tempo-sp i { background: #8f5b00; }
  #sp-verbale .tempo-sp.poco i { background: #c2362b; }
  #sp-verbale-esito[data-tono="si"] { color: #0f5a39; }
  #sp-verbale-esito[data-tono="no"] { color: #a32a20; }
  #sp-timbro { display: table; margin: 4px auto 14px; font-family: var(--cifre); font-weight: 700; font-size: clamp(22px, 6vw, 32px); letter-spacing: .1em; padding: 6px 14px; border: 4px solid currentColor; border-radius: 8px; transform: rotate(-9deg); background: color-mix(in srgb, var(--foglio) 72%, transparent); animation: timbro .28s cubic-bezier(.3,1.6,.6,1) both; }
  #sp-timbro[hidden] { display: none; }
  #sp-timbro[data-tono="si"] { color: #16734a; }
  #sp-timbro[data-tono="no"] { color: #c2362b; }
  @keyframes timbro { from { transform: rotate(-9deg) scale(2.4); opacity: 0; } }
  .aiuto-sp { margin: 12px 0 0; font-size: 12.5px; color: var(--inchiostro-3); text-align: center; }
  #fine-errori small { display: block; color: var(--inchiostro-3); }
  .norme-sp { display: grid; gap: 8px; padding-left: 18px; color: var(--inchiostro-2); }
  #t-casi td:nth-child(1) { min-width: 160px; }
  #t-casi td:nth-child(3) { min-width: 110px; }
  #t-casi td:nth-child(4) { min-width: 220px; }
  #t-casi td:nth-child(5) { min-width: 160px; }
  @media (max-width: 420px) { .palco-sp { padding: 8px; } .pila { padding: 6px 5px 6px 7px; } .testa-pila { flex-wrap: wrap; gap: 1px; padding-right: 0; } .testa-pila b { flex-basis: 100%; font-size: 12.5px; letter-spacing: -.01em; overflow-wrap: normal; } .pila[data-pila^="s"] .testa-pila { padding-right: 20px; } .pila[data-pila^="s"] b { font-size: 14px; } .pila .sim { width: 21px; height: 21px; } .nomi { font-size: 12px; } .capo-sp .logo-polpo { width: 36px; height: 36px; } .capo-sp { min-height: 36px; font-size: 13px; line-height: 1.3; } .centro-sp { margin: 10px 0 8px; } }
  @media (max-width: 420px) and (max-height: 720px) { .capo-sp .logo-polpo { display: none; } .capo-sp { min-height: 22px; margin-bottom: 5px; } .capo-sp br { display: none; } .capo-sp #sp-ora { margin-right: 6px; } .capo-sp .votanti b { font-size: 18px; } #sp-sotto .pila { min-height: 48px; padding-top: 5px; } #sp-sotto .nomi { display: none; } #sp-posto { width: min(290px, 100%, max(240px, 100svh - 390px)); } .centro-sp { margin: 8px 0 6px; } .comandi-sp { margin-top: 6px; } }
  @media (hover: none) { .aiuto-sp { display: none; } }
  @media (prefers-reduced-motion: reduce) { .palco-sp *, .palco-sp *::after { animation: none !important; transition: none !important; } }
'''

TIPI = {'A': 'sotto 5.000', 'M': '5.000-15.000', 'G': 'sopra 15.000'}


def dove_si_applica(t):
    if t == 'R':
        return 'Referendum'
    if t == 'AMG':
        return 'Tutti i Comuni'
    if t == 'AM':
        return 'Comuni fino a 15.000 abitanti'
    if t == 'MG':
        return 'Comuni da 5.000 abitanti in su'
    return f'Comuni {"da 5.000 a 15.000" if t == "M" else TIPI[t]} abitanti'


PILE = {'voto': 'Valida', 'nulla': 'Nulla', 'bianca': 'Bianca', 'contestata': 'Al presidente'}


def pagina():
    fonti, casi = leggi_casi()
    righe = []
    for c in casi:
        f = fonti[c['doc']]
        pagine = [c['pag']] + ([c['pagG']] if c.get('pagG') else [])
        link = ' e '.join(f'<a href="{esc(f["url"])}#page={p}" target="_blank" rel="noopener">p. {p}</a>' for p in pagine)
        righe.append([(esc(c['nome']), c['nome']), (f'<b>{PILE[c["pila"]]}</b>', PILE[c['pila']]), (esc(dove_si_applica(c['tipi'])), dove_si_applica(c['tipi'])),
                      (esc(c['perche']), c['perche']), (f'{esc(f["breve"])}, {link}<br><small>{esc(c["norma"])}</small>', f'{f["breve"]} {c["pag"]:03d}')])
    t_casi = tabella('t-casi', [('Cosa c\'è sulla scheda', 't'), ('Dove va', 't'), ('Quando vale', 't'), ('Perché', 't'), ('Fonte', 't')], righe)
    norme = ''.join(f'<li><a href="{esc(u)}" target="_blank" rel="noopener">{esc(t)}</a>: {esc(d)}.</li>' for t, d, u in NORME)
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Pacco <b id="numero">1 / 4</b></span><span id="vite" role="img" aria-label="4 vite su 4">♥♥♥♥</span><span id="serie"></span><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito" id="esito"></p>
    <p class="sr-only" id="sp-voce" aria-live="assertive"></p>
    <div class="palco palco-truffa palco-sp">
      <div class="tavolo-sp" hidden>
        <div class="capo-sp">{casa.polpo_mini(BRACCIO, classe='logo-polpo')}<span><span id="sp-ora"></span><br> <span id="sp-dove"></span></span><span class="votanti">Votanti <b id="sp-votanti"></b></span></div>
        <div class="pile-sp" id="sp-sopra" role="group" aria-label="Pile delle schede valide"></div>
        <div class="centro-sp">
          <div id="sp-posto">
            <button type="button" id="sp-chiusa" hidden><b>Scheda chiusa</b><span>tocca per aprirla</span></button>
            <div id="sp-carta" tabindex="0" role="group" aria-roledescription="scheda elettorale" hidden><div id="sp-foglio" style="height:100%"></div></div>
          </div>
          <div class="comandi-sp"><div class="tempo-sp" id="sp-tempo" aria-hidden="true"><i></i></div><button type="button" class="btn" id="sp-stacca" disabled>Stacca</button></div>
        </div>
        <div class="pile-sp" id="sp-sotto" role="group" aria-label="Le altre pile"></div>
        <p class="aiuto-sp">Trascina la scheda verso la pila, o tocca la pila. Con la tastiera: spazio apre, 1-6 scelgono la pila, S stacca, P pausa.</p>
        <div class="foglio-sp" id="sp-spiega" role="dialog" aria-labelledby="sp-spiega-titolo" hidden>
          <p class="titolo-sp" id="sp-spiega-titolo"></p>
          <p id="sp-spiega-perche"></p>
          <p id="sp-spiega-fonte"></p>
          <button type="button" class="btn btn-primario" id="sp-avanti">Avanti</button>
        </div>
        <div class="foglio-sp" id="sp-intro" role="dialog" aria-labelledby="sp-intro-titolo" hidden>
          <p id="sp-intro-ora"></p>
          <p class="titolo-sp" id="sp-intro-titolo"></p>
          <ul id="sp-intro-regole"></ul>
          <button type="button" class="btn btn-primario" id="sp-apri-urna">Apri l'urna</button>
        </div>
        <div class="foglio-sp" id="sp-verbale" role="dialog" tabindex="-1" aria-labelledby="sp-verbale-titolo" hidden>
          <p class="titolo-sp" id="sp-verbale-titolo"></p>
          <table><tbody id="sp-verbale-righe"></tbody><tfoot><tr><th scope="row">Votanti</th><td id="sp-verbale-votanti"></td></tr></tfoot></table>
          <div class="tempo-sp" id="sp-tempo-verbale" aria-hidden="true"><i></i></div>
          <p id="sp-verbale-domanda" aria-live="polite"></p>
          <div id="sp-verbale-scelte"><button type="button" class="btn" id="sp-firma">Torna: firmo</button><button type="button" class="btn" id="sp-riconta">Non torna: fermi tutti</button></div>
          <span id="sp-timbro" aria-hidden="true" hidden></span>
          <p id="sp-verbale-esito" aria-live="polite" hidden></p>
          <button type="button" class="btn btn-primario" id="sp-prossimo" hidden>Prossimo pacco</button>
        </div>
        <div class="foglio-sp" id="sp-pausa" role="dialog" aria-labelledby="sp-pausa-titolo" hidden><p class="titolo-sp" id="sp-pausa-titolo">In pausa</p><p>Il tempo è fermo e la scheda è coperta.</p><button type="button" class="btn btn-primario" id="sp-riprendi">Riprendi</button></div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Notte di spoglio</h2>
        <p>I seggi sono chiusi e le urne sono piene. Sei scrutatore: apri le schede e mandale nella pila giusta.</p>
        <ol>
          <li><b>Apri</b> la scheda con un tocco, poi <b>lanciala</b> verso una pila: la lista o il sindaco votato, nulla, bianca.</li>
          <li>Se il dubbio è vero, mandala al <b>presidente</b>. Ma se la regola c'è già, non prendi punti.</li>
          <li>Ogni tanto escono <b>due schede attaccate</b>: premi «Stacca», o una si perde.</li>
          <li>A fine pacco c'è il <b>verbale</b>: le schede devono essere tante quanti i votanti. E il segretario, di notte, sbaglia a copiare.</li>
        </ol>
        <p><small>Quattro pacchi: un paese, un Comune medio, una città e un referendum. Quattro vite. Tre giuste di fila danno 5 punti in più a scheda; un verbale giusto ti ridà una vita.</small></p>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è la stessa partita per tutti, oggi: confrontati con chi vuoi.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Seggio chiuso</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <div id="fine-classifica" class="classifica" hidden></div>
        <p><b>Dove hai sbagliato</b></p>
        <ul id="fine-errori"></ul>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <p><small>Dove, quando e con quali documenti: <a href="../../voto/">Come si vota</a>. E dopo lo spoglio: <a href="../../eletti/">Chi ti rappresenta</a>.</small></p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">Le regole vere</div>
    <h2 id="t-regole">{len(casi)} schede difficili, con la regola</h2>
    <p>Il principio è uno solo: <b>il voto si salva ogni volta che si capisce cosa voleva l'elettore</b>. Si annulla in tre casi: la volontà non è chiara, la scheda non è autenticata, oppure un segno serve a farsi riconoscere. Perché il voto è segreto, anche quando qualcuno vorrebbe firmarlo.</p>
    <p>Quando c'è una contestazione decide il presidente del seggio, sentiti gli scrutatori: il loro parere è obbligatorio ma non vincolante (<a href="{esc(fonti["com"]["url"])}#page=113" target="_blank" rel="noopener">istruzioni, p. 113</a>). Nel gioco vanno al presidente solo i casi in cui le istruzioni stesse riportano decisioni diverse: lì è accettata anche una risposta difendibile.</p>
    <p>Alla fine il numero delle schede scrutinate (valide, bianche, nulle, contestate e non assegnate) deve coincidere con quello dei votanti. Se non coincide, il presidente ne scrive il motivo nel verbale (<a href="{esc(fonti["com"]["url"])}#page=116" target="_blank" rel="noopener">istruzioni, p. 116</a>). E le schede si estraggono una alla volta: è vietato prenderne un'altra prima di aver riposto la precedente (<a href="{esc(fonti["com"]["url"])}#page=105" target="_blank" rel="noopener">p. 105</a>).</p>
    {t_casi}
    <h3>Le fonti</h3>
    <ul class="norme-sp"><li><a href="{esc(fonti["com"]["url"])}" target="_blank" rel="noopener">{esc(fonti["com"]["titolo"])}</a>.</li><li><a href="{esc(fonti["ref"]["url"])}" target="_blank" rel="noopener">{esc(fonti["ref"]["titolo"])}</a>.</li>{norme}</ul>
    <p class="nota">Tocca i titoli delle colonne per ordinare. Testi letti il {VERIFICATO}. Comuni, liste, simboli, candidati e quesito del referendum sono inventati. Il gioco semplifica: al seggio si contano anche i voti di lista e le preferenze, e se sbagli qui nessuno rifà le elezioni. Se fai lo scrutatore davvero, valgono le istruzioni che ti consegna il Comune per quel voto.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sullo spoglio elettorale: apri le schede e decidi se sono valide, nulle o bianche, dal voto disgiunto alla doppia preferenza di genere. Con le istruzioni ufficiali del Ministero dell\'Interno.',
                   'Gioca con il Polpo · braccio 7, Firmare e rappresentanza', TITOLO,
                   'Una notte da scrutatore: schede storte, croci fuori posto e un verbale che deve quadrare.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>'), len(casi)


if __name__ == '__main__':
    testo, n = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/spoglio/index.html scritto: {n} casi')
