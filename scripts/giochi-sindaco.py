#!/usr/bin/env python3
"""Sindaco per un mandato: la pagina del gioco giochi/sindaco/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo). Le regole vere, le richieste e le
mediane dei Comuni veri stanno in giochi/sindaco/src/ e si leggono da lì con node, così pagina e gioco dicono la stessa cosa.
Prima, se cambiano i dati del «Bilancio del mio Comune»: python3 -I -B scripts/giochi-sindaco-dati.py

Uso: python3 -I -B scripts/giochi-sindaco.py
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
cornice, tabella, casa = _giochi.cornice, _giochi.tabella, _giochi.casa
esc = lambda t: html.escape(str(t), quote=True)

CARTELLA = os.path.join(REPO, 'giochi', 'sindaco')
TITOLO = 'Sindaco per un mandato'
SOMMARIO = 'Dieci semestri alla guida di un Comune inventato: asilo, buche, piscina, luminarie. Scegli cosa pagare e con quali soldi, con le regole vere dei bilanci.'
BRACCIO = 4


def leggi_dati():
    codice = ("import * as R from './giochi/sindaco/src/regole.js'; import { META, CLASSI } from './giochi/sindaco/src/mediane.js';"
              'console.log(JSON.stringify({ regole: R.REGOLE, richieste: R.RICHIESTE, imprevisti: R.IMPREVISTI, missioni: R.MISSIONI, tipi: R.TIPI, verificato: R.VERIFICATO,'
              ' meta: META, classi: CLASSI, lordo: R.LORDO, fcde: R.FCDE, opere: R.OPERE_ANNO, avanzo: R.AVANZO, rata: R.RATA, anni: R.ANNI_MUTUO, fasce: R.FASCE.map((x) => x[3]), equilibrio: R.BONUS_EQUILIBRIO, errore: R.COSTO_ERRORE, tasso: R.TASSO }))')
    r = subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', codice], cwd=REPO, capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def it(n, cifre=0):
    s = f'{n:,.{cifre}f}'
    return s.replace(',', '§').replace('.', ',').replace('§', '.')


def num(n):
    return it(n, 0 if n == int(n) else 1)


def data_it(d):
    a, m, g = d.split('-')
    return f'{g}/{m}/{a}'


def paese():
    """Il paese inventato: lo stesso disegno per tutti, che cambia con manutenzione (data-m), servizi (data-s) e fiducia (data-f)."""
    def casa_(x, l, h, tetto=14, finestre=2):
        y = 140 - h
        fin = ''.join(f'<rect class="sc-fin" x="{x + 8 + k * (l - 16) / max(1, finestre - .45):.0f}" y="{y + 12}" width="8" height="10"/>' for k in range(finestre))
        return f'<rect class="sc-muro" x="{x}" y="{y}" width="{l}" height="{h}"/><path class="sc-tetto" d="M{x - 4} {y}L{x + l / 2:.0f} {y - tetto}L{x + l + 4} {y}Z"/>{fin}'
    lampioni = ''.join(f'<g class="sc-lamp sc-lamp{k % 2}"><path class="sc-linea" d="M{x} 140V108h9"/><circle cx="{x + 10}" cy="110" r="4"/></g>' for k, x in enumerate((118, 226, 408, 512)))
    buche = ''.join(f'<ellipse class="sc-buca sc-b{g}" cx="{x}" cy="{y}" rx="{r}" ry="3.2"/>' for g, x, y, r in ((2, 190, 149, 9), (1, 96, 152, 11), (1, 470, 149, 10), (0, 296, 151, 13), (0, 566, 152, 12), (0, 394, 150, 8)))
    gente = ''.join(f'<g class="sc-p sc-p{g}" transform="translate({x} 140)"><circle cy="-15" r="3.4"/><path d="M0 -11V-4M0 -4L-3 0M0 -4L3 0M-4 -8L4 {b}"/></g>' for g, x, b in ((0, 300, -8), (1, 318, -12), (1, 352, -8), (2, 338, -12), (2, 282, -8), (3, 366, -12), (3, 268, -12), (3, 384, -8)))
    return f'''<svg id="si-scena" viewBox="0 0 640 190" data-m="2" data-s="2" data-f="2" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
      <path class="sc-colle" d="M0 118C90 60 170 70 250 100S430 50 520 72S620 100 640 92V190H0Z"/>
      {casa_(22, 40, 34)}{casa_(66, 34, 46, 12)}
      <g>{casa_(138, 76, 44, 16, 4)}<path class="sc-linea" d="M176 80V64"/><path class="sc-bandiera" d="M176 64h14l-4 4 4 4h-14Z"/><path class="sc-crepa" d="M150 96l5 9-4 8 6 10"/></g>
      <g><rect class="sc-muro" x="262" y="78" width="96" height="62"/><rect class="sc-muro" x="298" y="48" width="24" height="32"/><path class="sc-tetto" d="M294 48L310 34L326 48Z"/><circle class="sc-ora" cx="310" cy="61" r="7"/><path class="sc-linea" d="M310 57V61L313 63"/>
        <path class="sc-portico" d="M270 140V118a8 8 0 0 1 16 0V140M302 140V118a8 8 0 0 1 16 0V140M334 140V118a8 8 0 0 1 16 0V140"/><rect class="sc-fin" x="274" y="90" width="8" height="11"/><rect class="sc-fin" x="306" y="90" width="8" height="11"/><rect class="sc-fin" x="338" y="90" width="8" height="11"/></g>
      {casa_(424, 38, 40)}{casa_(466, 36, 52, 12)}
      <g><path class="sc-acqua" d="M536 140H612V132C598 126 586 136 574 131S550 127 536 133Z"/><path class="sc-ponte" d="M530 128H618V134H530ZM546 134V142M574 134V142M602 134V142"/><path class="sc-crepa" d="M566 128l4 6-3 5"/></g>
      <g class="sc-alberi"><path class="sc-linea" d="M240 140V122M396 140V120"/><circle cx="240" cy="114" r="12"/><circle cx="396" cy="111" r="13"/></g>
      <rect class="sc-strada" x="0" y="140" width="640" height="50"/><path class="sc-mezzeria" d="M0 150H640"/>
      {buche}{lampioni}{gente}
      <g id="si-cantieri"></g>
    </svg>'''


CSS = '''
  .palco.palco-sindaco { padding: 14px; touch-action: manipulation; overflow: visible; user-select: auto; -webkit-user-select: auto; }
  .palco-sindaco .velo { position: relative; inset: auto; background: none; padding: 6px 0; display: block; }
  .palco-sindaco .velo[hidden], .tavolo-sindaco[hidden] { display: none; }
  .palco-sindaco .velo-box { max-width: 640px; margin-inline: auto; }
  .palco-sindaco .annuncio-grande { top: 120px; z-index: 12; }
  .paese { position: relative; border-radius: 6px; overflow: hidden; border: 1px solid var(--riga); background: color-mix(in srgb, var(--forse) 14%, var(--carta)); }
  .paese svg { display: block; width: 100%; height: clamp(120px, 21vw, 190px); }
  .paese-nome { position: absolute; left: 10px; top: 8px; display: grid; line-height: 1.2; padding: 4px 10px; background: var(--fondo); border: 1px solid var(--riga); border-radius: 6px; }
  .paese-nome b { font-family: var(--titoli); font-size: 18px; color: var(--inchiostro); }
  .paese-nome small { font-size: 12px; color: var(--inchiostro-2); }
  .sc-colle { fill: color-mix(in srgb, var(--si) 26%, var(--carta)); }
  .sc-muro { fill: #F2EFE8; stroke: #17202E; stroke-width: 1.6; }
  .sc-tetto, .sc-bandiera { fill: #FF4A36; stroke: #17202E; stroke-width: 1.6; stroke-linejoin: round; }
  .sc-linea, .sc-portico, .sc-crepa { fill: none; stroke: #17202E; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .sc-ora { fill: #fff; stroke: #17202E; stroke-width: 1.6; }
  .sc-fin { fill: #5D6270; transition: fill .5s; }
  #si-scena[data-s="3"] .sc-fin, #si-scena[data-s="2"] .sc-fin:nth-of-type(odd) { fill: #F0C252; }
  #si-scena[data-s="1"] .sc-fin:nth-of-type(4n) { fill: #F0C252; }
  .sc-crepa { stroke: #17202E; opacity: 0; transition: opacity .5s; }
  #si-scena[data-m="0"] .sc-crepa, #si-scena[data-m="1"] .sc-crepa { opacity: 1; }
  .sc-acqua { fill: #6FA3C8; }
  .sc-ponte { fill: #F2EFE8; stroke: #17202E; stroke-width: 1.6; }
  .sc-strada { fill: #3B4557; } .sc-mezzeria { stroke: #F2EFE8; stroke-width: 1.6; stroke-dasharray: 12 10; opacity: .6; }
  .sc-buca { fill: #17202E; stroke: #9AA1AE; stroke-width: 1; opacity: 0; transition: opacity .5s; }
  #si-scena[data-m="0"] .sc-buca, #si-scena[data-m="1"] .sc-b1, #si-scena[data-m="1"] .sc-b2, #si-scena[data-m="2"] .sc-b2 { opacity: 1; }
  .sc-lamp circle { fill: #F0C252; stroke: #17202E; stroke-width: 1.2; transition: fill .5s; }
  #si-scena[data-m="0"] .sc-lamp circle, #si-scena[data-m="1"] .sc-lamp1 circle { fill: #5D6270; }
  .sc-alberi circle { fill: #2E8B63; stroke: #17202E; stroke-width: 1.6; }
  #si-scena[data-m="0"] .sc-alberi circle { fill: #8A7A4E; }
  .sc-p { opacity: 0; transition: opacity .6s; } .sc-p circle { fill: #C2362B; } .sc-p path { stroke: #C2362B; stroke-width: 2.4; fill: none; stroke-linecap: round; }
  .sc-p0, #si-scena[data-f="1"] .sc-p1, #si-scena[data-f="2"] .sc-p1, #si-scena[data-f="2"] .sc-p2, #si-scena[data-f="3"] .sc-p { opacity: 1; }
  .sc-cartello { fill: #F2EFE8; stroke: #FF4A36; stroke-width: 2; } .sc-palo { stroke: #F2EFE8; stroke-width: 2.4; }
  .indicatori { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin: 10px 0; padding: 0; list-style: none; }
  .indicatore { padding: 8px 10px; border: 1px solid var(--riga); border-radius: 6px; background: var(--carta); font-size: 13px; color: var(--inchiostro-2); min-width: 0; }
  .ind-riga { display: flex; align-items: baseline; gap: 6px; }
  .indicatore b { font-family: var(--titoli); font-size: 24px; line-height: 1.1; color: var(--inchiostro); }
  .ind-stato { font-size: 12px; } .ind-delta { margin-left: auto; font-family: var(--cifre); font-size: 12px; color: var(--inchiostro); }
  .ind-barra { display: block; height: 6px; margin-top: 4px; border-radius: 3px; background: var(--riga); overflow: hidden; }
  .ind-barra i { display: block; height: 100%; background: var(--si); transition: width .5s ease; }
  .indicatore[data-tono="forse"] .ind-barra i { background: var(--forse); } .indicatore[data-tono="no"] .ind-barra i { background: var(--accento); }
  .indicatore[data-tono="no"] { border-color: var(--accento); } .indicatore[data-tono="no"] .ind-stato { color: var(--accento); font-weight: 700; }
  .borse { position: sticky; top: 0; z-index: 8; margin: 0 -14px; padding: 8px 14px; background: var(--fondo); border-block: 1px solid var(--riga); }
  .borse-griglia { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .borsa { all: unset; box-sizing: border-box; cursor: pointer; display: grid; align-content: center; min-height: 48px; min-width: 0; padding: 5px 9px; border: 1.5px solid var(--inchiostro-3); border-radius: 6px; background: var(--carta); }
  .borsa:focus-visible, .tasto:focus-visible, .richiesta:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  .borsa[aria-expanded="true"] { border-color: var(--forse); }
  .borsa span { font-size: 12px; color: var(--inchiostro-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .borsa b { font-family: var(--cifre); font-size: 15px; color: var(--inchiostro); white-space: nowrap; }
  .borse p { margin: 6px 0 0; font-size: 13px; line-height: 1.4; color: var(--inchiostro-2); }
  #si-prev[data-tono="no"] b { color: var(--accento); } #si-prev[data-tono="forse"] b { color: var(--forse); }
  #si-note:empty { display: none; }
  .gazzetta { margin: 10px 0 0; padding: 0; list-style: none; display: grid; gap: 4px; font-size: 14px; line-height: 1.4; color: var(--inchiostro-2); }
  .gazzetta li, .pesate li { display: grid; grid-template-columns: 16px minmax(0, 1fr); gap: 4px; }
  .gazzetta small { color: var(--inchiostro-3); font-size: 12px; white-space: nowrap; }
  .gazzetta li > span > span, .pesate li > span > span, .borsa span span { margin-right: 4px; }
  .n-segno { font-family: var(--cifre); font-weight: 700; text-align: center; color: var(--inchiostro-3); }
  li[data-tono="si"] > .n-segno { color: var(--si); } li[data-tono="no"] > .n-segno { color: var(--accento); }
  .richieste { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; margin: 16px 0 14px; }
  .richiesta { position: relative; display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 12px; background: var(--carta); border: 1.5px solid var(--riga); border-radius: 8px; animation: posa .3s ease backwards; }
  @keyframes posa { from { transform: translateY(16px); } }
  .richiesta:nth-child(2) { animation-delay: .07s; } .richiesta:nth-child(3) { animation-delay: .14s; }
  .richiesta[data-obbligo="1"] { border-color: var(--forse); }
  .richiesta:not([data-scelta=""]) { border-color: var(--inchiostro-3); }
  .richiesta p { margin: 0; }
  .r-testa { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 10px; align-items: start; }
  .r-emoji { font-size: 30px; line-height: 1.1; }
  .richiesta h3 { margin: 0; font-family: var(--titoli); font-size: 18px; line-height: 1.15; color: var(--inchiostro); overflow-wrap: anywhere; }
  .r-tipo { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px !important; }
  .r-chip { font-size: 12px; padding: 1px 8px; border: 1px solid var(--inchiostro-3); border-radius: 999px; color: var(--inchiostro-2); }
  .r-forte { border-color: var(--forse); color: var(--forse); font-weight: 700; }
  .r-costo b { font-family: var(--titoli); font-size: 22px; color: var(--inchiostro); } .r-costo small { font-size: 12.5px; color: var(--inchiostro-2); }
  .r-testo { font-size: 14.5px; line-height: 1.4; color: var(--inchiostro-2); }
  .r-rinvio { color: var(--inchiostro); font-weight: 600; }
  .r-effetti { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 13px; color: var(--inchiostro-2); }
  .eff > span:first-child { color: var(--si); font-size: 10px; letter-spacing: 1px; } .eff-no { color: var(--accento); }
  .r-tasti { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: auto; }
  .tasto[data-f="n"], .tasto[data-f="d"] { grid-column: span 2; }
  .tasto { all: unset; box-sizing: border-box; cursor: pointer; display: grid; justify-items: center; align-content: center; gap: 1px; min-height: 52px; min-width: 0; padding: 4px 2px; border: 1.5px solid var(--inchiostro-3); border-radius: 6px; font-size: 12px; color: var(--inchiostro); background: var(--fondo); text-align: center; transition: transform .12s, background .12s; }
  .tasto[hidden] { display: none; }
  .t-icona { font-size: 18px; line-height: 1.1; }
  .tasto:hover:not([aria-disabled="true"]) { border-color: var(--inchiostro); transform: translateY(-2px); }
  .tasto[aria-disabled="true"] { border-style: dashed; border-color: var(--riga); color: var(--inchiostro-3); text-decoration: line-through; } .tasto[aria-disabled="true"] .t-icona { opacity: .35; }
  .tasto[aria-pressed="true"] { background: var(--inchiostro); color: var(--fondo); border-color: var(--inchiostro); font-weight: 700; }
  .eff-serve { color: var(--inchiostro); font-weight: 700; }
  .r-regola[data-tono="no"] { border-color: var(--accento); } .r-regola[data-tono="forse"] { border-color: var(--forse); }
  .r-regola { font-size: 13.5px; line-height: 1.4; padding: 8px 10px; border: 1px solid var(--riga); border-radius: 6px; color: var(--inchiostro); }
  .r-timbro { position: absolute; right: 10px; top: -15px; padding: 2px 8px; font-family: var(--cifre); font-size: 12px; font-weight: 700; letter-spacing: .06em; color: var(--si); border: 2px solid currentColor; border-radius: 4px; background: var(--carta); transform: rotate(5deg); pointer-events: none; }
  .r-timbro:empty { display: none; }
  .richiesta[data-scelta="n"] .r-timbro { color: var(--forse); } .richiesta[data-scelta="d"] .r-timbro { color: var(--accento); }
  .richiesta:not([data-scelta=""]) .r-timbro { animation: timbro .22s ease-out; }
  @keyframes timbro { from { transform: rotate(5deg) scale(1.8); opacity: 0; } }
  .richiesta.scossa { animation: scossa .3s ease; }
  @keyframes scossa { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
  .moneta-vola { position: fixed; z-index: 60; width: 18px; height: 18px; border-radius: 50%; background: #F0C252; border: 2px solid #17202E; pointer-events: none; }
  .chiudi-riga { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
  #si-chiudi { min-height: 48px; } #si-chiudi[aria-disabled="true"] { background: transparent !important; border: 1.5px dashed var(--inchiostro-3) !important; color: var(--inchiostro-2) !important; }
  .chiudi-riga small { font-size: 13px; color: var(--inchiostro-3); }
  .fine-ind { list-style: none; padding: 0 !important; margin: 14px 0; display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px !important; }
  .fine-ind li { display: grid; padding: 8px 10px; border: 1px solid var(--riga); border-radius: 6px; background: var(--carta); font-size: 13px !important; overflow-wrap: anywhere; }
  .fine-ind b { font-family: var(--titoli); font-size: 28px; line-height: 1.1; color: var(--inchiostro); } .fine-ind li[data-tono="no"] b { color: var(--accento); } .fine-ind small { font-size: 12px; color: var(--inchiostro-3); }
  #fine h3 { font-family: var(--titoli); font-size: 22px; margin: 22px 0 6px; color: var(--inchiostro); }
  .pesate { list-style: none; padding: 0 !important; max-height: none !important; }
  .conf { list-style: none; padding: 0 !important; display: grid; gap: 8px !important; margin: 8px 0; }
  .conf li { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 10px; align-items: center; font-size: 14px !important; }
  .conf-barre > span { display: flex; align-items: center; gap: 6px; } .conf em { font-style: normal; font-family: var(--cifre); font-size: 12px; color: var(--inchiostro); }
  .conf i { display: block; height: 10px; min-width: 1px; border-radius: 0 3px 3px 0; } i.io { background: var(--accento); } i.vero { background: var(--inchiostro-3); }
  .conf-legenda { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px !important; } .conf-legenda i { display: inline-block; width: 12px; height: 10px; margin-right: 6px; border-radius: 2px; }
  .regole-gioco h3 { font-family: var(--titoli); font-size: 22px; margin: 28px 0 6px; }
  .regole-gioco td.n { text-align: right; font-family: var(--cifre); white-space: nowrap; }
  .regole-gioco .ordinabile td:nth-child(2) { min-width: 180px; }
  @media (max-width: 780px) { .richieste { grid-template-columns: minmax(0, 1fr); } .r-tasti { grid-template-columns: repeat(5, minmax(0, 1fr)); } .tasto[data-f="n"], .tasto[data-f="d"] { grid-column: auto; } }
  @media (max-width: 560px) {
    .palco.palco-sindaco { padding: 10px; } .borse { margin: 0 -10px; padding: 6px 10px; }
    .indicatori, .fine-ind { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px !important; }
    .borse-griglia { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; } .borsa { min-height: 44px; padding: 2px 8px; align-content: center; } .borsa b { font-size: 14px; } .borsa > span { line-height: 1.2; }
    .paese { display: flex; flex-direction: column-reverse; } .paese-nome { position: static; display: flex; flex-wrap: wrap; gap: 0 8px; align-items: baseline; border-width: 0 0 1px; border-radius: 0; }
    .tasto[aria-pressed="true"] { font-weight: 400; } .tasto { letter-spacing: -.02em; }
    .conf li { grid-template-columns: minmax(0, 1fr); gap: 2px; } .r-tasti { gap: 4px; } .tasto { font-size: 11.5px; }
  }
  @media (max-width: 400px) { .r-tasti { grid-template-columns: repeat(3, minmax(0, 1fr)); } .tasto[data-f="n"], .tasto[data-f="d"] { grid-column: span 2; } .tasto { font-size: 13px; } }
  @media (prefers-reduced-motion: reduce) { .tavolo-sindaco, .tavolo-sindaco * { animation: none !important; transition: none !important; } .tasto:hover { transform: none !important; } }
'''

COSTI_RINVIO = {'peggiora': 'torna e costa di più', 'torna': 'può tornare una volta', 'perde': 'il contributo è perso', 'passa': 'non torna', None: 'non si può'}


def pagina():
    d = leggi_dati()
    regole = [[(esc(n), n), (esc(t), t), (f'<a href="{esc(u)}" target="_blank" rel="noopener">{esc(a)}</a>', a)] for n, t, a, u in d['regole'].values()]
    t_regole = tabella('t-norme', [('Regola', 't'), ('Cosa dice, in breve', 't'), ('Dove sta scritta', 't')], regole)

    paga = {'inv': 'tutte e quattro', 'ric': 'solo corrente', 'una': 'corrente o avanzo'}
    tutte = d['richieste'] + d['imprevisti']
    righe = [[(f'{x["e"]} {esc(x["t"])}', x['t']), (esc(d['tipi'][x['tipo']]['nome']), d['tipi'][x['tipo']]['nome']), (paga[x['tipo']], paga[x['tipo']]),
              (num(x['costo']) + (' l\'anno' if x['tipo'] == 'ric' else ''), x['costo']), (esc(d['missioni'][x['mis']]), d['missioni'][x['mis']]),
              (COSTI_RINVIO[x.get('rinvio')], COSTI_RINVIO[x.get('rinvio')])] for x in tutte]
    t_richieste = tabella('t-richieste', [('Richiesta', 't'), ('Tipo', 't'), ('Borse ammesse', 't'), ('€ per abitante', 'n'), ('Missione', 't'), ('Se rinvii', 't')], righe)

    cl = d['classi']
    voci = [('Tutta la spesa', 'spesa'), ('di cui investimenti', 'investimenti'), ('Entrate correnti', 'correnti'), ('Avanzo libero', 'libera'), ('Debito per mutui e prestiti', 'debito')]
    righe_m = [[(esc(n), n)] + [(it(c[k]), c[k]) for c in cl] for n, k in voci]
    righe_m += [[(esc(nome), nome)] + [(it(c['missioni'].get(m, 0)), c['missioni'].get(m, 0)) for c in cl] for m, nome in d['missioni'].items()]
    t_mediane = tabella('t-mediane', [('Euro per abitante, mediana', 't')] + [(esc(c['nome'].replace(' abitanti', '')), 'n') for c in cl], righe_m)
    comuni = sum(c['comuni'] for c in cl)
    margine = d['lordo'] - d['fcde']

    ind = ''.join(f'<li class="indicatore" data-k="{k}"><span>{n}</span><span class="ind-riga"><b>50</b><span class="ind-stato"></span><span class="ind-delta"></span></span><span class="ind-barra" aria-hidden="true"><i></i></span></li>'
                  for k, n in (('c', 'Conti'), ('s', 'Servizi'), ('m', 'Manutenzione'), ('f', 'Fiducia')))
    borse = ''.join(f'<button type="button" class="borsa" data-b="{k}" aria-expanded="false" aria-controls="si-spiega"><span><span aria-hidden="true">{e}</span> {n}</span><b id="si-b-{k}"></b></button>'
                    for k, e, n in (('c', '💶', 'Corrente'), ('i', '🏗️', 'Opere'), ('m', '🏦', 'Mutuo'), ('a', '🐖', 'Avanzo')))

    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Semestre <b id="numero">1 / 10</b></span><span id="fase"></span><span id="serie"></span><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito sr-only" id="esito" aria-live="polite"></p>
    <div class="palco palco-sindaco">
      <div class="tavolo-sindaco" hidden>
        <div class="paese" id="si-cima">{paese()}<p class="paese-nome" style="margin:0"><b id="si-comune"></b><small id="si-abitanti"></small></p></div>
        <ul class="indicatori" aria-label="Come sta il Comune, da 0 a 100">{ind}</ul>
        <div class="borse"><div class="borse-griglia" role="group" aria-label="Le borse: toccane una per sapere a cosa serve">{borse}</div>
          <p id="si-spiega" hidden></p><p id="si-prev"></p><p id="si-note"></p></div>
        <ul class="gazzetta" id="si-notizie" aria-label="Cosa è successo"></ul>
        <div class="richieste" id="si-carte"></div>
        <div class="chiudi-riga"><button type="button" class="btn btn-primario" id="si-chiudi">Chiudi il semestre</button><small>Puoi cambiare idea finché non chiudi.</small></div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Sindaco per un mandato</h2>
        <p>Cinque anni alla guida di un Comune che non esiste, con le regole di quelli che esistono.</p>
        <ol>
          <li>Ogni semestre arrivano <b>due richieste</b>. Tocca la <b>borsa</b> con cui pagarle, oppure «Non ora». Alcune borse sono vietate: la prima volta lo scopri gratis, poi ogni errore costa {d["errore"]} punti.</li>
          <li><b>Guarda gli indicatori</b>: ognuno vale da −{-min(d["fasce"])} a +{max(d["fasce"])} punti a semestre, e {d["equilibrio"]} in più se reggono tutti e quattro. Spendere dove sei debole rende di più; quello che trascuri trascina giù il resto.</li>
          <li>Tieni <b>qualcosa da parte</b>: gli imprevisti non chiedono permesso, i lavori rinviati tornano più cari e con troppi debiti arriva il dissesto.</li>
        </ol>
        <p><small>Con la tastiera: 1, 2 o le frecce scelgono la richiesta; C corrente, I opere, M mutuo, A avanzo, N non ora; Invio chiude il semestre. Non c'è un tempo: pensa quanto vuoi.</small></p>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca il mandato</button><button type="button" class="btn" id="gioca-breve">Partita breve</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>Il mandato intero sono dieci semestri. La partita breve ne dura quattro: erediti un Comune un po' trascurato e hai due anni per rimetterlo in equilibrio. La sfida del giorno è una partita breve, la stessa per tutti, oggi.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Relazione di fine mandato</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <ul class="fine-ind" id="si-fine-ind"></ul>
        <div id="fine-classifica" class="classifica" hidden></div>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="mandato-intero" hidden>Prova il mandato intero</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <h3>Le scelte che hanno pesato</h3>
        <ul id="fine-errori" class="pesate"></ul>
        <h3>Un Comune vero della stessa taglia spende così</h3>
        <div id="si-confronto"></div>
        <p><small>E il tuo? Guarda <a href="../../bilancio-comune/">il bilancio del tuo Comune</a> e <a href="../../progetti-comune/">i progetti pubblici del tuo Comune</a>.</small></p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">Le regole vere</div>
    <h2 id="t-regole">Cosa può fare davvero un Comune con i suoi soldi</h2>
    <p>Le regole del gioco sono quelle della Costituzione, del Testo unico degli enti locali (TUEL, d.lgs. 267/2000) e delle norme collegate, lette su Normattiva il {data_it(d["verificato"])}. Qui sono in breve: per decidere davvero vale il testo.</p>
    {t_regole}
    <h3>Cosa è semplificato</h3>
    <ol class="lista">
      <li>Il Comune, i costi e gli effetti sono <b>inventati</b>. Ogni anno parti con {num(margine)} € per abitante di spesa corrente libera ({num(d["lordo"])} meno {num(d["fcde"])} di fondo crediti dubbi), che poi cala perché i costi fissi crescono. Arrivano anche {num(d["opere"])} € per opere, e l'avanzo iniziale è di {num(d["avanzo"])} €.</li>
      <li>I mutui del gioco durano {d["anni"]} anni al {num(d["tasso"] * 100)}%: ogni 100 € presi in prestito costano {it(d["rata"] * 100, 1)} € l'anno. Nella realtà tasso e durata cambiano. Nel gioco i debiti nuovi abbassano anche l'indicatore Conti.</li>
      <li>Il dissesto nel gioco scatta quando il disavanzo supera una soglia, o quando il bilancio non torna nemmeno tagliando. Nella realtà non c'è una cifra: lo dichiara il Consiglio comunale se ci sono le condizioni di legge.</li>
      <li>La partita breve si ferma dopo due anni, parte con gli indicatori più bassi e ogni semestre vale due volte e mezzo: così i punti si confrontano con quelli del mandato intero. Rate dei mutui e lavori rinviati pesano soprattutto dopo: per vederli serve il mandato intero.</li>
      <li>Non si toccano le tasse. Un sindaco vero può proporre di cambiare aliquote e tariffe, nei limiti della legge.</li>
      <li>La fiducia è un numero del gioco, non un sondaggio. I punti premiano l'equilibrio fra i quattro indicatori, non il tipo di spesa: si arriva in alto sia puntando sui servizi sia puntando sui lavori, con o senza mutui.</li>
    </ol>
    <h3>Le {len(tutte)} richieste del gioco</h3>
    {t_richieste}
    <h3>I Comuni veri</h3>
    <p>Mediane dei rendiconti di {it(comuni)} Comuni nelle tre classi di abitanti del gioco: metà spende di più, metà di meno. Rendiconti {d["meta"]["anni"][1]} e {d["meta"]["anni"][0]}, il più recente disponibile per ogni Comune.</p>
    {t_mediane}
    <p class="nota">Tocca i titoli delle colonne per ordinare. Fonte: <a href="{esc(d["meta"]["url"])}" target="_blank" rel="noopener">OpenBDAP, Ragioneria Generale dello Stato</a>; popolazione ISTAT al 1° gennaio 2025 (CC BY 4.0). Dati preparati il {data_it(d["meta"]["aggiornato"])} per <a href="../../bilancio-comune/">Il bilancio del mio Comune</a>, dove trovi i numeri del tuo.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco di strategia sui conti del Comune: cinque anni da sindaco, le richieste dei cittadini e le regole vere su mutui, avanzo, pareggio di bilancio e dissesto.',
                   'Gioca con il Polpo · braccio 5, Legge i conti del Comune', TITOLO,
                   'Dieci semestri, il nido, le buche, la piscina che perde e mai abbastanza soldi. Cosa paghi, con quali soldi, e cosa lasci a chi viene dopo?',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>'), len(tutte)


if __name__ == '__main__':
    testo, n = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/sindaco/index.html scritto: {n} richieste')
