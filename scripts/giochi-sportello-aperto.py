#!/usr/bin/env python3
"""Sportello aperto: la pagina del gioco giochi/sportello-aperto/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo) e i dati di
giochi/sportello-aperto/src/pratiche.js, letti con node. Sotto il gioco: le regole vere e la tabella ordinabile
di tutte le richieste, ognuna con lo sportello, il documento (o «niente carte») e la norma.

Uso: python3 -I -B scripts/giochi-sportello-aperto.py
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

CARTELLA = os.path.join(REPO, 'giochi', 'sportello-aperto')
TITOLO = 'Sportello aperto'
SOMMARIO = 'Il Polpo tiene aperto da solo un ufficio con sei sportelli: manda ognuno al posto giusto, dai il documento che serve e scopri quando non serve niente.'
BRACCIO = 2


def leggi_dati():
    js = "import * as P from './src/pratiche.js'; process.stdout.write(JSON.stringify({S: P.SPORTELLI, D: P.DOCUMENTI, R: P.RICHIESTE, N: P.NORME, A: P.AGGIORNATO}))"
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=CARTELLA, capture_output=True, text=True, check=True).stdout)


CSS = '''
  .palco-sportello { padding: 10px; touch-action: manipulation; }
  .ufficio[hidden] { display: none; }
  .sa-scena { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(72px, .8fr) minmax(0, 1fr); gap: 8px; }
  #sa-braccia { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; overflow: visible; }
  #sa-braccia path { fill: none; stroke-linecap: round; }
  .br { stroke: var(--accento); stroke-width: 11; }
  .br.libero { stroke-width: 10; }
  .ve { stroke: var(--fondo); stroke-width: 2.6; stroke-dasharray: .1 8; opacity: .55; }
  .pu { font-size: 14px; text-anchor: middle; }
  .sa-colonna { display: grid; grid-template-rows: repeat(3, minmax(88px, 1fr)); gap: 8px; min-width: 0; }
  .sa-centro { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-width: 0; }
  #sa-corpo { position: relative; z-index: 2; width: min(92px, 100%); overflow: visible; display: block; }
  #sa-corpo .testa { fill: var(--accento); }
  #sa-corpo .lente { fill: var(--foglio); stroke: var(--foglio-inchiostro); stroke-width: 5; }
  #sa-corpo .pupilla { fill: var(--foglio-inchiostro); }
  #sa-corpo .sorriso { fill: none; stroke: var(--foglio-inchiostro); stroke-width: 5; stroke-linecap: round; }
  #sa-corpo .goccia { fill: var(--foglio); opacity: 0; }
  #sa-corpo[data-umore="pieno"] .goccia { opacity: 1; }
  #sa-libere { position: relative; z-index: 2; margin-top: 46px; padding: 3px 8px; text-align: center; line-height: 1.15; font-size: 12.5px; color: var(--inchiostro-2); background: var(--fondo); border: 1px solid var(--riga); border-radius: 12px; }
  #sa-libere b { font-family: var(--titoli); font-size: 18px; color: var(--inchiostro); }
  #sa-libere[data-poche="1"] { border: 2px dashed var(--forse); }
  .sportello { all: unset; box-sizing: border-box; cursor: pointer; position: relative; z-index: 2; display: flex; flex-direction: column; min-width: 0; background: var(--carta); border: 2px solid var(--riga); border-radius: 12px; overflow: hidden; transition: border-color .15s, transform .12s; -webkit-tap-highlight-color: transparent; }
  .sportello:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  .sportello:active { transform: scale(.97); }
  .s-nome { display: flex; gap: 5px; align-items: center; padding: 5px 7px; background: var(--riga-tenue); color: var(--inchiostro); font-weight: 700; font-size: 13.5px; line-height: 1.1; white-space: nowrap; }
  .s-nome kbd { margin-left: auto; }
  .ufficio kbd { font-family: var(--cifre); font-size: 10.5px; color: var(--inchiostro-3); border: 1px solid var(--riga); border-radius: 4px; padding: 0 4px; background: transparent; }
  .s-dentro { flex: 1; display: flex; align-items: center; justify-content: space-around; gap: 4px; padding: 3px 5px; min-height: 56px; }
  .s-libero { font-size: 12.5px; color: var(--inchiostro-3); }
  .s-serranda { width: 100%; height: 44px; display: grid; place-items: center; text-align: center; font-size: 11.5px; line-height: 1.15; color: var(--inchiostro-2); border-radius: 4px; background: repeating-linear-gradient(0deg, var(--riga) 0 2px, var(--riga-tenue) 2px 8px); }
  .sportello[data-fase="chiuso"] { cursor: default; opacity: .75; }
  .sportello[data-mira="1"] { border-color: var(--inchiostro-3); border-style: dashed; }
  .sportello[data-sopra="1"], .sportello[data-fuoco="1"] { border-color: var(--forse); border-style: solid; box-shadow: 0 0 0 3px color-mix(in srgb, var(--forse) 30%, transparent); }
  .sportello[data-fase="timbro"] { border-color: var(--si); animation: pronta 1s ease infinite; }
  @keyframes pronta { 50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--si) 35%, transparent); } }
  .s-chi .volto { width: 42px; height: 46px; display: block; }
  .s-fase { display: grid; justify-items: center; gap: 1px; font-size: 20px; line-height: 1; color: var(--inchiostro); }
  .s-fase small { font-size: 11.5px; font-weight: 600; color: var(--inchiostro-2); white-space: nowrap; }
  .s-giro { width: 24px; height: 24px; border-radius: 50%; background: conic-gradient(var(--si) calc(var(--fatto, 0) * 360deg), var(--riga) 0); -webkit-mask: radial-gradient(circle, transparent 6px, #000 7px); mask: radial-gradient(circle, transparent 6px, #000 7px); }
  .s-timbro { width: 26px; height: 26px; border-radius: 6px 6px 3px 3px; background: linear-gradient(var(--no) 0 62%, var(--accento) 62%); position: relative; }
  .s-timbro::before { content: ""; position: absolute; left: 8px; top: -7px; width: 10px; height: 12px; border-radius: 5px; background: var(--no); }
  .timbrone { position: absolute; inset: 0; z-index: 4; display: grid; place-content: center; text-align: center; font-family: var(--titoli); font-weight: 800; font-size: 18px; line-height: 1; text-transform: uppercase; color: var(--si); background: color-mix(in srgb, var(--carta) 86%, transparent); animation: timbrata 1.2s ease both; pointer-events: none; }
  .timbrone.oro { color: var(--forse); font-size: 15px; }
  .timbrone b { font-family: var(--cifre); font-size: 15px; margin-top: 3px; }
  @keyframes timbrata { 0% { transform: scale(2.2) rotate(-14deg); opacity: 0; } 18% { transform: scale(1) rotate(-7deg); opacity: 1; } 75% { transform: rotate(-7deg); opacity: 1; } 100% { transform: rotate(-7deg) translateY(-10px); opacity: 0; } }
  .volto { overflow: visible; }
  .volto .pelle { fill: var(--pelle); stroke: var(--foglio-inchiostro); stroke-width: 1.4; }
  .volto .veste { fill: var(--veste); stroke: var(--foglio-inchiostro); stroke-width: 1.4; }
  .volto .capelli { fill: var(--foglio-inchiostro); } .volto .capelli.chiari { fill: var(--neutro); }
  .volto .tratti { stroke: var(--foglio-inchiostro); stroke-width: 1.4; } .volto .baffi { fill: var(--foglio-inchiostro); } .volto .orecchino { fill: var(--forse); stroke: none; }
  .volto .occhio { fill: var(--foglio-inchiostro); }
  .volto .bocca { fill: none; stroke: var(--foglio-inchiostro); stroke-width: 1.8; stroke-linecap: round; display: none; }
  [data-umore="si"] .b-si, [data-umore="cosi"] .b-cosi, [data-umore="no"] .b-no { display: block; }
  #sa-sala { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; margin: 10px auto 0; max-width: 520px; min-height: 62px; padding: 3px 4px 0; border-bottom: 5px solid var(--riga); border-radius: 4px; }
  .in-fila { all: unset; box-sizing: border-box; cursor: grab; position: relative; min-height: 58px; display: grid; justify-items: center; align-content: end; border-radius: 10px 10px 0 0; border: 2px solid transparent; border-bottom: 0; touch-action: none; -webkit-tap-highlight-color: transparent; }
  .in-fila .volto { width: min(46px, 100%); height: 48px; pointer-events: none; }
  .in-fila:focus-visible { outline: 3px solid var(--accento); }
  .in-fila[aria-pressed="true"] { border-color: var(--forse); background: color-mix(in srgb, var(--forse) 18%, transparent); }
  .in-fila.entra { animation: entra .3s ease; }
  .f-pazienza { display: block; width: 88%; height: 6px; margin-bottom: 2px; border-radius: 3px; background: linear-gradient(var(--si) 0 0) 0 / calc(var(--pazienza, 1) * 100%) 100% no-repeat var(--riga); }
  .in-fila[data-umore="cosi"] .f-pazienza { background-image: linear-gradient(var(--forse) 0 0); }
  .in-fila[data-umore="no"] .f-pazienza { background-image: linear-gradient(var(--accento) 0 0); }
  .f-avviso { display: none; position: absolute; top: -2px; right: 2px; width: 17px; height: 17px; border-radius: 50%; background: var(--accento); color: var(--sul-accento); font-size: 13px; font-weight: 800; line-height: 17px; text-align: center; }
  .in-fila[data-umore="no"] .f-avviso { display: block; }
  .in-fila[data-umore="no"] .volto { animation: tremola .5s ease infinite; }
  @keyframes tremola { 25% { transform: translateX(-1.5px); } 75% { transform: translateX(1.5px); } }
  .sollevato { opacity: .35; }
  .ombra { position: absolute !important; z-index: 20; transform: translate(-50%, -60%) rotate(-3deg); pointer-events: none; animation: none !important; }
  .foglio.ombra { box-shadow: 0 12px 24px -10px rgba(0,0,0,.6); }
  .scossa { animation: sa-scossa .35s ease; }
  @keyframes sa-scossa { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }
  #sa-banco { margin-top: 8px; min-height: 148px; }
  #sa-banco p { margin: 0; }
  .b-fumetto { position: relative; padding: 11px 14px; background: var(--foglio); border-radius: 14px; }
  .b-fumetto .b-frase { font-size: 18px; line-height: 1.3; font-weight: 600; color: var(--foglio-inchiostro); }
  .b-riga { display: flex; gap: 10px; align-items: center; justify-content: space-between; margin-top: 8px; }
  .b-aiuto, .b-vuoto { font-size: 14px; color: var(--inchiostro-2); }
  .b-vuoto { padding: 16px 4px; }
  .b-acqua { all: unset; box-sizing: border-box; cursor: pointer; flex: none; min-height: 44px; padding: 0 14px; display: grid; place-items: center; border: 1px solid var(--inchiostro-3); border-radius: 999px; font-size: 14.5px; font-weight: 600; color: var(--inchiostro); }
  .b-domanda { font-size: 15px; line-height: 1.3; color: var(--inchiostro-2); } .b-domanda b { color: var(--forse); }
  .vassoio { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
  .foglio { all: unset; box-sizing: border-box; cursor: grab; position: relative; min-height: 58px; padding: 8px 10px; display: flex; gap: 8px; align-items: center; background: var(--foglio); color: var(--foglio-inchiostro); border-radius: 4px 12px 4px 4px; font-size: 14.5px; line-height: 1.2; font-weight: 600; touch-action: none; transition: transform .12s; -webkit-tap-highlight-color: transparent; }
  .foglio:hover:not(:disabled) { transform: translateY(-2px); }
  .foglio:disabled { opacity: .4; text-decoration: line-through; cursor: default; }
  .foglio .f-ic { font-size: 22px; flex: none; }
  .foglio kbd { position: absolute; right: 6px; bottom: 4px; color: #5d6270; border-color: #c9c5bc; }
  .foglio.niente { background: transparent; color: var(--inchiostro); border: 2px solid var(--forse); border-radius: 12px; }
  .foglio.niente b { display: block; } .foglio.niente small { display: block; font-weight: 400; font-size: 12.5px; color: var(--inchiostro-2); }
  .foglio.niente kbd { color: var(--inchiostro-3); border-color: var(--riga); }
  .foglio:focus-visible, .b-acqua:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  .b-calma { padding: 12px 14px; border: 1px solid var(--forse); border-radius: 10px; }
  .b-calma .b-titolo { font-family: var(--titoli); font-size: 20px; color: var(--inchiostro); }
  .b-calma p { margin: 0 0 6px !important; font-size: 14.5px; line-height: 1.4; color: var(--inchiostro-2); } .b-calma .b-frase { color: var(--inchiostro); font-weight: 600; }
  #sa-pausa { position: absolute; inset: 0; z-index: 30; }
  #sa-pausa[hidden] { display: none; }
  .palco-sportello #sa-pausa { position: absolute; inset: 0; display: grid; place-items: center; background: color-mix(in srgb, var(--fondo) 92%, transparent); }
  .palco-sportello #sa-pausa[hidden] { display: none; }
  .piu-tempo { display: flex; gap: 10px; align-items: center; min-height: 44px; margin-top: 6px; font-size: 15px; color: var(--inchiostro-2); cursor: pointer; }
  .piu-tempo input { width: 22px; height: 22px; accent-color: var(--accento); }
  #fine-errori li b { color: var(--inchiostro); }
  .regole-gioco td small { display: block; color: var(--inchiostro-3); }
  .regole-gioco .t-niente { color: var(--forse); font-weight: 700; }
  @media (hover: none) { .ufficio kbd { display: none; } }
  @media (max-width: 620px) {
    .palco-sportello { padding: 5px; }
    .barra-gioco { display: grid; grid-template-columns: auto auto auto; gap: 0 8px; min-height: 54px; padding: 2px; font-size: 12px; align-items: center; } .barra-gioco > span { white-space: nowrap; } .barra-gioco b { font-size: 18px; }
    .barra-gioco > :nth-child(3n) { justify-self: end; } .barra-gioco .suono { box-sizing: border-box; width: 34px; height: 28px; padding: 6px 8px; font-size: 14px; line-height: 1; white-space: nowrap; overflow: hidden; }
    #pausa span { display: none; } .foglio .f-ic { font-size: 19px; } .foglio { gap: 6px; }
    #serie, #fase { font-size: 11.5px; white-space: nowrap; } #vite { letter-spacing: 0; }
    .esito { min-height: 51px; font-size: 13px; line-height: 1.3; margin: 0 0 3px; -webkit-line-clamp: 3; }
    .sa-scena { gap: 5px; } .sa-colonna { gap: 5px; grid-template-rows: repeat(3, minmax(66px, 1fr)); }
    .s-nome { font-size: 12.5px; padding: 4px 5px; }
    .ufficio kbd { display: none; }
    .s-chi .volto { width: 32px; height: 36px; } .s-dentro { min-height: 42px; padding: 1px 2px; gap: 0; } .s-serranda { height: 36px; font-size: 10.5px; }
    .s-fase { font-size: 16px; } .s-fase small { font-size: 10.5px; letter-spacing: -.02em; } .s-giro { width: 20px; height: 20px; -webkit-mask: radial-gradient(circle, transparent 4px, #000 5px); mask: radial-gradient(circle, transparent 4px, #000 5px); }
    .timbrone { font-size: 15px; } .timbrone.oro { font-size: 12.5px; }
    #sa-corpo { width: min(72px, 100%); } #sa-libere { margin-top: 36px; font-size: 11.5px; padding: 2px 5px; }
    #sa-sala { gap: 2px; padding: 2px 0 0; margin-top: 6px; } .in-fila { min-width: 44px; min-height: 54px; } .in-fila .volto { height: 44px; }
    .b-domanda { font-size: 14.5px; line-height: 1.25; } .b-fumetto { padding: 8px 12px; }
    .vassoio { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
    .foglio { font-size: 13.5px; padding: 5px 8px; min-height: 48px; } .foglio.niente small { font-size: 11.5px; line-height: 1.15; } .vassoio { margin-top: 5px; }
    .b-fumetto .b-frase { font-size: 16.5px; }
    #sa-banco { min-height: 168px; margin-top: 5px; }
  }
  @media (prefers-reduced-motion: reduce) { .sportello, .foglio, .in-fila, .scossa, .in-fila .volto { animation: none !important; transition: none !important; } .timbrone { animation-name: timbro-piano; } @keyframes timbro-piano { 0%, 100% { opacity: 0; } 15%, 80% { opacity: 1; } } }
'''

CORPO = '''<svg id="sa-corpo" viewBox="-100 -96 200 176" aria-hidden="true"><path class="testa" d="M-84 44 C-112 -108 112 -108 84 44 C66 80 -66 80 -84 44 Z"/><circle class="lente" cx="-30" cy="-2" r="25"/><circle class="lente" cx="30" cy="-2" r="25"/><path class="sorriso" d="M-5 -2 H5"/><circle class="pupilla" cx="-28" cy="2" r="9"/><circle class="pupilla" cx="28" cy="2" r="9"/><path class="sorriso" d="M-14 42 q14 12 28 0"/><path class="goccia" d="M74 -62 q12 18 0 24 q-12 -6 0 -24Z"/></svg>'''


def pagina():
    d = leggi_dati()
    sportelli, documenti, richieste, norme = d['S'], d['D'], d['R'], d['N']
    nomi = {s['id']: s for s in sportelli}
    n, sole = len(richieste), sum(1 for r in richieste if r['serve'] == 'niente')

    def casella(i):
        s = sportelli[i]
        return (f'<button type="button" class="sportello" data-i="{i}"><span class="s-nome"><span aria-hidden="true">{s["icona"]}</span>{esc(s["breve"])}<kbd>{i + 1}</kbd></span><span class="s-dentro"></span></button>')

    righe = []
    for r in richieste:
        s = nomi[r['sportello']]
        niente = r['serve'] == 'niente'
        doc = 'Niente carte' if niente else documenti[r['serve']]['nome']
        righe.append([('«' + esc(r['frasi'][0]) + '»', r['frasi'][0]),
                      (f'{s["icona"]} {esc(s["nome"])}', s['nome']),
                      (f'<span class="t-niente">{esc(doc)}</span>' if niente else esc(doc), doc),
                      (esc(r['perche']), r['perche']),
                      ('<br>'.join(f'<a href="{esc(norme[k]["url"])}" target="_blank" rel="noopener">{esc(norme[k]["titolo"])}</a>' for k in r['norme'])
                       + f'<small><a href="../../{esc(r["strumento"])}/">Approfondisci sul sito</a></small>', norme[r['norme'][0]]['titolo'])])
    tabella_richieste = tabella('t-richieste', [('Richiesta', 't'), ('Sportello', 't'), ('Che cosa serve', 't'), ('Perché', 't'), ('Norma o fonte', 't')], righe)
    L = lambda k, t=None: f'<a href="{esc(norme[k]["url"])}" target="_blank" rel="noopener">{esc(t or norme[k]["titolo"])}</a>'
    giorno = '/'.join(str(int(x)) for x in reversed(d['A'].split('-')))

    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Aiutate <b id="sa-serviti">0</b></span><span id="vite" role="img" aria-label="4 vite su 4">♥♥♥♥</span><span id="serie"></span><span id="fase"></span><span class="sa-tasti"><button type="button" class="suono" id="pausa" aria-label="Pausa">⏸<span> Pausa</span></button> <button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></span></div>
    <p class="esito" id="esito" aria-live="polite"></p>
    <p class="sr-only" id="sa-voce" aria-live="polite"></p>
    <div class="palco palco-truffa palco-sportello">
      <div class="ufficio" hidden>
        <div class="sa-scena" id="sa-scena">
          <svg id="sa-braccia" aria-hidden="true"></svg>
          <div class="sa-colonna">{casella(0)}{casella(2)}{casella(4)}</div>
          <div class="sa-centro">{CORPO}<div id="sa-libere"></div></div>
          <div class="sa-colonna">{casella(1)}{casella(3)}{casella(5)}</div>
        </div>
        <div id="sa-sala" role="group" aria-label="Le persone in fila"></div>
        <div id="sa-banco"></div>
        <div id="sa-pausa" hidden><div class="velo-box"><h2>In pausa</h2><p>L'orologio è fermo e nessuno perde la pazienza.</p><button type="button" class="btn btn-primario" id="sa-riprendi">Riprendi</button></div></div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Sportello aperto</h2>
        <p>Oggi l'ufficio lo tiene aperto il Polpo, da solo. Le persone dicono che cosa serve a parole loro: aiutale tutte e ventisette.</p>
        <ol>
          <li><b>Leggi e manda</b>: tocca lo sportello giusto, o trascina lì la persona. Se aspetta troppo se ne va; dopo quattro l'ufficio chiude.</li>
          <li><b>Dai il documento</b> che serve, poi <b>timbra</b> quando è pronto. Ogni pratica con le carte occupa tre braccia su otto.</li>
          <li><b>Una volta sola</b>: spesso la legge vieta di chiedere documenti. Riconoscilo, premi «Niente carte» e chiudi subito: punti doppi e braccia libere.</li>
          <li>Tre turni, sempre più affollati, con un momento di calma in mezzo.</li>
        </ol>
        <p><small>Con la tastiera: frecce per scegliere la persona, da 1 a 6 gli sportelli, A S D i documenti, F niente carte, B un bicchiere d'acqua a chi è stanco, P pausa.</small></p>
        <label class="piu-tempo"><input type="checkbox" id="sa-calma"> Voglio più tempo: rallenta l'orologio</label>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è la stessa partita per tutti, oggi: confrontati con chi vuoi.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Si chiude: giornata finita</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <div id="fine-classifica" class="classifica" hidden></div>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <p><b>Da rivedere</b></p>
        <ul id="fine-errori"></ul>
        <p><small>Hai una pratica vera? Cerca dove si fa nel <a href="../../navigatore/">Navigatore dei servizi</a>. Un ufficio ti chiede un certificato che ha già? <a href="../../reclami-pa/">Scrivi un reclamo alla PA</a>.</small></p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">Le regole vere</div>
    <h2 id="t-regole">Quando un ufficio non può chiederti niente</h2>
    <ol class="lista">
      <li><b>I certificati sono per i privati.</b> Agli uffici pubblici e a chi gestisce servizi pubblici basta la tua dichiarazione firmata ({L('dpr445_40')}).</li>
      <li><b>Che cosa autocertifichi</b>: nascita, residenza, cittadinanza, stato di famiglia, titolo di studio, reddito, disoccupazione e altro ({L('dpr445_46')}). Gli altri fatti che conosci di persona li dichiari con l'atto di notorietà ({L('dpr445_47')}).</li>
      <li><b>Quello che un ufficio pubblico ha già, se lo cerca l'ufficio</b>: tu dai solo le indicazioni per trovarlo ({L('l241_18')}; {L('dpr445_43')}). Vale anche per le tasse ({L('l212_6')}).</li>
      <li><b>Chi insiste sbaglia</b>: chiedere un certificato o rifiutare l'autocertificazione è una violazione dei doveri d'ufficio ({L('dpr445_74')}).</li>
      <li><b>Le eccezioni</b>: i certificati medici e sanitari non si autocertificano ({L('dpr445_49')}). E una domanda o una dichiarazione prevista dalla legge va presentata: non è un certificato.</li>
      <li><b>Firma solo cose vere</b>: l'ufficio può controllare, e le dichiarazioni false sono reato (<a href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:2000-12-28;445~art76" target="_blank" rel="noopener">D.P.R. 445/2000, art. 76</a>).</li>
    </ol>
    <h3>Le {n} richieste del gioco</h3>
    <p>In {sole} casi su {n} non serve nessuna carta. Nella realtà questi sportelli stanno in uffici diversi, e quasi tutto si può fare anche online: qui li trovi insieme per gioco. Il documento indicato è quello che fa partire la pratica; l'ufficio può chiederti anche chi sei e, secondo il Comune o la Regione, di compilare il suo modulo.</p>
    {tabella_richieste}
    <p class="nota">Tocca i titoli delle colonne per ordinare. Norme rilette su Normattiva il {giorno}; pagine di INPS e Ministero dell'Interno lette lo stesso giorno. Dal 1° gennaio 2027 alcune norme fiscali passano nei nuovi testi unici. Abbiamo lasciato fuori i casi in cui gli uffici si comportano in modo diverso fra loro, come la tessera elettorale smarrita.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sugli uffici pubblici: il Polpo tiene aperto da solo sei sportelli. Manda ogni persona al posto giusto, dai il documento che serve e scopri quando la legge vieta di chiederlo.',
                   'Gioca con il Polpo · braccio 3, Trova la strada', TITOLO,
                   'Sei sportelli, otto braccia e una fila che cresce. Manda ognuno al posto giusto, e riconosci quando non serve nessun documento.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>'), n


if __name__ == '__main__':
    testo, n = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/sportello-aperto/index.html scritto: {n} richieste')
