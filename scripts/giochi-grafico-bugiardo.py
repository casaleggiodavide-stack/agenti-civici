#!/usr/bin/env python3
"""Il grafico bugiardo: la pagina del gioco giochi/grafico-bugiardo/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo). I numeri stanno in
giochi/grafico-bugiardo/src/dati.js, preparati da scripts/giochi-grafico-bugiardo-dati.py; i trucchi e i titoli in
src/mazzo.js. Le righe delle tabelle sotto il gioco le scrive web/gioco.js dagli stessi dati.

Uso: python3 -I -B scripts/giochi-grafico-bugiardo.py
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

CARTELLA = os.path.join(REPO, 'giochi', 'grafico-bugiardo')
TITOLO = 'Il grafico bugiardo'
SOMMARIO = 'I dati sono veri, ma il disegno mente: tocca il trucco, raddrizza il grafico con un dito e guarda la storia cambiare.'
BRACCIO = 4

CSS = '''
  .palco-gb { padding: 14px; }
  .tavolo-gb[hidden] { display: none; }
  .domanda-gb { display: flex; gap: 10px; align-items: center; margin: 0 0 10px; min-height: 60px; }
  .domanda-gb .logo-polpo { width: 52px; height: 52px; flex: none; overflow: visible; }
  .domanda-gb .logo-polpo.contento { animation: salta .5s ease; }
  .domanda-gb .logo-polpo.triste { animation: scuoti .5s ease; }
  #gb-domanda { margin: 0; padding: 8px 14px; border: 1px solid var(--riga); border-radius: 12px; background: var(--carta); color: var(--inchiostro); font-size: 16px; line-height: 1.35; }
  #gb-domanda[data-tono="si"] { border-color: var(--si); }
  #gb-domanda[data-tono="no"] { border-color: var(--accento); }
  #gb-domanda[data-tono="forse"] { border-color: var(--forse); }
  .foglio-gb { position: relative; max-width: 620px; margin: 0 auto; padding: 10px 12px 6px; border: 1px solid var(--riga); border-radius: 10px; background: var(--carta); box-shadow: 0 14px 34px -24px rgba(0,0,0,.6); }
  .foglio-gb.entra { animation: entra .28s ease; }
  .foglio-gb[data-stato="dritto"], .foglio-gb[data-stato="onesto"] { border-color: var(--si); box-shadow: 0 0 0 2px color-mix(in srgb, var(--si) 35%, transparent); }
  .gb-parte, .gb-zona { all: unset; box-sizing: border-box; cursor: pointer; border-radius: 8px; -webkit-tap-highlight-color: transparent; }
  .gb-parte { display: block; width: 100%; padding: 6px 8px; min-height: 44px; overflow-wrap: anywhere; }
  .gb-parte:disabled { cursor: default; }
  #gb-titolo { font-family: var(--titoli); font-weight: 800; font-size: clamp(20px, 3.6vw, 27px); line-height: 1.12; letter-spacing: -0.015em; color: var(--inchiostro); }
  #gb-titolo s { display: block; font-size: .68em; font-weight: 600; letter-spacing: 0; color: var(--inchiostro-3); text-decoration-color: var(--accento); text-decoration-thickness: 2px; }
  .gb-vero { display: block; animation: gb-sale .45s ease both; }
  @keyframes gb-sale { from { opacity: 0; transform: translateY(8px); } }
  #gb-sotto { font-size: 14px; line-height: 1.3; color: var(--inchiostro-2); }
  #gb-piede { font-size: 12.5px; line-height: 1.3; color: var(--inchiostro-3); display: flex; align-items: center; }
  .tela-gb { position: relative; margin: 4px 0; }
  .tela-gb svg { display: block; overflow: visible; }
  #gb-svg { user-select: none; -webkit-user-select: none; }
  .gb-strato { position: absolute; inset: 0; }
  .gb-strato[hidden] { display: none; }
  .gb-zona { position: absolute; }
  .gb-zona:hover, .gb-parte:hover:not(:disabled) { background: color-mix(in srgb, var(--forse) 14%, transparent); box-shadow: inset 0 0 0 1.5px var(--forse); }
  .gb-zona:focus-visible, .gb-parte:focus-visible { outline: 3px solid var(--accento); outline-offset: -2px; }
  .gb-zona[data-visto="ok"], .gb-parte[data-visto="ok"], .gb-zona[data-visto="quasi"], .gb-parte[data-visto="quasi"] { cursor: default; background: none; box-shadow: inset 0 0 0 1.5px var(--neutro); }
  .gb-zona[data-visto="ok"]::after, .gb-parte[data-visto="ok"]::after, .gb-zona[data-visto="quasi"]::after, .gb-parte[data-visto="quasi"]::after { content: "in regola"; position: absolute; right: 4px; top: 4px; padding: 1px 7px; border-radius: 999px; background: var(--neutro); color: var(--carta); font-family: var(--cifre); font-size: 11px; line-height: 1.5; letter-spacing: 0; font-weight: 400; }
  .gb-zona[data-visto="quasi"]::after, .gb-parte[data-visto="quasi"]::after { content: "non qui"; }
  .gb-parte { position: relative; }
  .gb-cerchio { position: absolute; pointer-events: none; z-index: 3; }
  .gb-cerchio svg { width: 100%; height: 100%; overflow: visible; }
  .gb-cerchio path { fill: none; stroke: var(--accento); stroke-width: 3.5; vector-effect: non-scaling-stroke; stroke-linecap: round; stroke-dasharray: 100; animation: gb-cerchia .6s ease both; }
  @keyframes gb-cerchia { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
  .gb-timbro { position: absolute; right: 10px; bottom: 12px; z-index: 2; padding: 3px 9px; border: 2.5px solid var(--si); border-radius: 6px; color: var(--si); background: var(--carta); font-family: var(--cifre); font-size: 12px; font-weight: 700; letter-spacing: .12em; transform: rotate(-5deg); animation: gb-timbra .35s cubic-bezier(.2,1.6,.4,1) both; }
  @keyframes gb-timbra { from { transform: rotate(8deg) scale(2.2); opacity: 0; } }
  #gb-binario { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
  #gb-binario line { stroke: var(--forse); stroke-width: 3; stroke-dasharray: 2 8; stroke-linecap: round; }
  #gb-binario circle { fill: color-mix(in srgb, var(--forse) 20%, transparent); stroke: var(--forse); stroke-width: 2.5; }
  .gb-maniglia { all: unset; position: absolute; left: 0; top: 0; z-index: 4; width: 52px; height: 52px; display: grid; place-items: center; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
  .gb-maniglia[hidden] { display: none; }
  .gb-maniglia span { display: grid; place-items: center; width: 46px; height: 46px; border-radius: 50%; background: var(--forse); color: var(--carta); border: 3px solid var(--carta); box-shadow: 0 4px 14px -4px rgba(0,0,0,.6); font-size: 22px; font-weight: 800; animation: gb-batte 1.3s ease-in-out infinite; }
  .gb-maniglia.presa { cursor: grabbing; } .gb-maniglia.presa span { animation: none; transform: scale(1.12); }
  .gb-maniglia:focus-visible span { outline: 3px solid var(--accento); outline-offset: 2px; }
  @keyframes gb-batte { 50% { transform: scale(1.12); } }
  /* i segni dei grafici */
  .gb-t { fill: var(--inchiostro-3); font-family: var(--testo); font-variant-numeric: tabular-nums; } .gb-n { fill: var(--inchiostro); font-family: var(--testo); } .gb-v { fill: var(--inchiostro); font-family: var(--testo); font-weight: 700; }
  .gb-g { stroke: var(--riga); stroke-width: 1; } .gb-b { stroke: var(--inchiostro-3); stroke-width: 1.5; }
  .gb-1 { fill: var(--accento); } .gb-0 { fill: var(--neutro); }
  .gb-l1, .gb-l2, .gb-l3 { fill: none; stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
  .gb-l1 { stroke: var(--accento); } .gb-l2 { stroke: var(--inchiostro-2); stroke-dasharray: 8 5; } .gb-l3 { stroke: var(--forse); stroke-dasharray: 1 6; stroke-width: 4; }
  .gb-p1, .gb-p2, .gb-p3 { stroke: var(--carta); stroke-width: 2; } .gb-p1 { fill: var(--accento); } .gb-p2 { fill: var(--inchiostro-2); } .gb-p3 { fill: var(--forse); }
  .gb-fascia { fill: var(--forse); opacity: .16; }
  .gb-strappo { fill: none; stroke: var(--inchiostro-3); stroke-width: 1.8; } .gb-taglio { stroke: var(--carta); stroke-width: 6; fill: none; }
  .gb-asse2 { stroke: var(--inchiostro-2); stroke-width: 2; }
  .gb-media { stroke: var(--inchiostro); stroke-width: 2; stroke-dasharray: 6 4; } .gb-filo { stroke: var(--inchiostro-3); stroke-width: 1; fill: none; } .gb-cartellino { fill: var(--carta); stroke: var(--inchiostro-3); }
  .gb-f0 { fill: var(--accento); } .gb-f1 { fill: var(--inchiostro-2); } .gb-f2 { fill: var(--forse); } .gb-f3 { fill: var(--neutro); } .gb-f4 { fill: var(--riga); }
  .gb-fetta { stroke: var(--carta); stroke-width: 2; stroke-linejoin: round; } .gb-bordo { filter: brightness(.66); } .gb-vuota { fill: var(--riga-tenue); }
  .gb-s0, .gb-s1, .gb-s2, .gb-s3 { fill: var(--carta); font-weight: 700; } .gb-s4 { fill: var(--inchiostro); font-weight: 700; }
  .gb-s0, .gb-s1, .gb-s2, .gb-s3, .gb-s4 { font-family: var(--testo); }
  /* sotto il grafico */
  .gesto-gb, .azioni-gb { max-width: 620px; margin: 10px auto 0; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: center; }
  .gesto-gb[hidden] { display: none; }
  .gesto-gb b { font-family: var(--titoli); font-size: 20px; color: var(--forse); }
  .gesto-gb .btn, .azioni-gb .btn { min-height: 44px; }
  #gb-onesto { border-color: var(--si); color: var(--si); font-size: 16px; padding: 10px 26px; min-height: 48px; }
  .tempo-gb { max-width: 620px; height: 6px; margin: 10px auto 0; background: var(--riga); border-radius: 3px; overflow: hidden; }
  .tempo-gb i { display: block; height: 100%; background: var(--accento); transform-origin: left; }
  .tempo-gb[hidden] { display: none; }
  .aiuto-gb { max-width: 620px; margin: 8px auto 0; font-size: 13px; color: var(--inchiostro-3); text-align: center; }
  .spiega-gb { max-width: 620px; margin: 12px auto 0; padding: 14px 16px; background: var(--carta); border: 1px solid var(--riga); border-radius: 8px; }
  .spiega-gb[hidden] { display: none; }
  .spiega-gb p { margin: 0 0 8px; color: var(--inchiostro-2); font-size: 15.5px; line-height: 1.45; }
  #gb-verdetto { font-family: var(--titoli); font-size: 22px; line-height: 1.15; }
  #gb-verdetto[data-tono="si"] { color: var(--si); } #gb-verdetto[data-tono="no"] { color: var(--accento); }
  #gb-fonte { font-size: 13px; color: var(--inchiostro-3); overflow-wrap: anywhere; }
  .spiega-gb .btn { min-height: 44px; margin: 4px 8px 0 0; }
  #tentativi { color: var(--forse); letter-spacing: 2px; font-size: 14px; }
  .pausa-gb { position: absolute; inset: 0; z-index: 6; display: grid; place-content: center; justify-items: center; gap: 10px; background: var(--fondo); }
  .pausa-gb[hidden] { display: none; }
  .regole-gioco details { margin-top: 18px; } .regole-gioco details summary { cursor: pointer; font-weight: 600; color: var(--inchiostro); padding: 10px 0; }
  #t-trucchi td:nth-child(2), #t-serie td:nth-child(3), #t-serie td:nth-child(5) { min-width: 220px; }
  @media (max-width: 480px) {
    #esito { position: absolute; width: 1px; height: 1px; min-height: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); } /* lo dice già il Polpo nel fumetto: qui resta per chi ascolta */
    .barra-gioco { gap: 2px 12px; padding: 2px; font-size: 12px; } .barra-gioco b { font-size: 18px; } .barra-gioco .suono { min-height: 26px; }
    .domanda-gb { min-height: 44px; margin-bottom: 6px; } .gb-parte { padding: 4px 6px; } #gb-titolo { font-size: 19px; } #gb-sotto { font-size: 13px; } .azioni-gb { margin-top: 8px; } .tempo-gb { margin-top: 6px; }
    .palco-gb { padding: 8px; } .foglio-gb { padding: 8px 8px 4px; } .domanda-gb .logo-polpo { width: 40px; height: 40px; } #gb-domanda { font-size: 15px; line-height: 1.25; padding: 6px 11px; } }
  @media (prefers-reduced-motion: reduce) { .foglio-gb.entra, .domanda-gb .logo-polpo, .gb-vero, .gb-cerchio path, .gb-timbro, .gb-maniglia span { animation: none !important; } }
'''


def pagina():
    testo = open(os.path.join(CARTELLA, 'src', 'dati.js'), encoding='utf-8').read()
    meta = json.loads(testo.split('export const META = ', 1)[1].split(';\n', 1)[0])
    n = meta['serie']
    a, m, g = meta['letti'].split('-')
    letti = f'{g}/{m}/{a}'
    t_trucchi = tabella('t-trucchi', [('Trucco', 't'), ('Come funziona', 't'), ('Come si raddrizza', 't'), ('Chi lo scrive', 't')], [])
    t_serie = tabella('t-serie', [('Serie', 't'), ('Genere', 't'), ('Che cosa misura', 't'), ('Anni', 't'), ('Valori', 't'), ('Fonte', 't')], [])
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Grafico <b id="numero">1 / 12</b></span><span id="vite" role="img" aria-label="3 vite su 3">♥♥♥</span><span>Tocchi <span id="tentativi" role="img" aria-label="2 tocchi rimasti su 2">●●</span></span><span id="serie"></span><span id="fase"></span><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito" id="esito" aria-live="polite"></p>
    <div class="palco palco-truffa palco-gb">
      <div class="tavolo-gb" hidden>
        <div class="domanda-gb">{casa.polpo_mini(BRACCIO, classe='logo-polpo')}<p id="gb-domanda">Dov'è il trucco?</p></div>
        <div class="foglio-gb" id="gb-foglio" role="group" aria-label="Il grafico da controllare">
          <button type="button" class="gb-parte" id="gb-titolo"></button>
          <button type="button" class="gb-parte" id="gb-sotto"></button>
          <div class="tela-gb" id="gb-tela"><div id="gb-svg"></div><svg id="gb-binario" aria-hidden="true"></svg><div class="gb-strato" id="gb-strato"></div><button type="button" class="gb-maniglia" id="gb-maniglia" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden><span aria-hidden="true">→</span></button></div>
          <button type="button" class="gb-parte" id="gb-piede"></button>
        </div>
        <div class="tempo-gb" id="gb-tempo" aria-hidden="true"><i></i></div>
        <div class="gesto-gb" id="gb-gesto" hidden><b id="gb-gesto-testo"></b><button type="button" class="btn" id="gb-faitu">Fallo tu, Polpo</button></div>
        <div class="azioni-gb"><button type="button" class="btn" id="gb-onesto">È onesto</button></div>
        <p class="aiuto-gb" id="gb-aiuto">Puoi toccare titolo, unità, assi, disegno e fonte. Con la tastiera: Tab e Invio per le parti, O per «È onesto».</p>
        <div class="spiega-gb" id="gb-spiega" hidden>
          <p id="gb-verdetto"></p>
          <p id="gb-dati"></p>
          <p id="gb-regola"></p>
          <p id="gb-fonte"></p>
          <button type="button" class="btn btn-primario" id="gb-avanti">Prossimo grafico</button><button type="button" class="btn" id="gb-primadopo">Rivedi il trucco</button>
        </div>
        <div class="pausa-gb" id="gb-pausa" hidden><p>In pausa. Il tempo è fermo.</p><button type="button" class="btn btn-primario" id="gb-riprendi">Riprendi</button></div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>{TITOLO}</h2>
        <p>I numeri sono veri, presi dalle statistiche ufficiali. Il disegno, però, spesso mente: un asse tagliato, anni scelti ad arte, una torta che fa più di 100.</p>
        <ol>
          <li><b>Tocca il punto del trucco</b>: il titolo, l'unità, un asse, il disegno, la fonte. Due tocchi a vuoto e perdi una vita; ne hai tre.</li>
          <li><b>Raddrizza il grafico</b> trascinando la maniglia, e guarda la storia cambiare.</li>
          <li>Alcuni grafici sono <b>onesti</b>, anche con un titolo forte: lasciali stare e premi «È onesto».</li>
        </ol>
        <p><small>Dodici grafici, sempre più sottili. Più punti se indovini al primo tocco, in fretta o di fila. I titoli sono inventati da noi: non vengono da nessun giornale.</small></p>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è la stessa partita per tutti, oggi: confrontati con chi vuoi.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Fine della partita</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <div id="fine-classifica" class="classifica" hidden></div>
        <p><b>I grafici che ti hanno fregato</b></p>
        <ul id="fine-errori"></ul>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <p><small>Adesso prova con i numeri di casa tua: <a href="../../bilancio-comune/">Il bilancio del mio Comune</a> e <a href="../../appalti/">Red flag sugli appalti</a>, sempre con i valori per abitante e il confronto con i Comuni simili.</small></p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">I dati del gioco</div>
    <h2 id="t-regole">{n} serie vere, dodici trucchi</h2>
    <p>I numeri vengono da Eurostat, ISTAT e Banca d'Italia, letti il {letti}. Nessun valore è stato cambiato: il gioco cambia solo il disegno e il titolo. I titoli, veri e falsi, li abbiamo scritti noi.</p>
    <h3>I dodici trucchi</h3>
    {t_trucchi}
    <p>Una precisazione: le <b>linee</b> possono anche partire da un numero diverso da zero, se è scritto chiaro. Le <b>barre</b> no, perché lì conta l'altezza. Per non farti sbagliare su un caso discutibile, qui le linee partono tutte da zero, tranne quelle con il doppio asse.</p>
    <h3>Come sono fatti i conti</h3>
    <ol class="lista">
      <li><b>A testa</b>: il totale diviso per gli abitanti al 1° gennaio dello stesso anno (Eurostat).</li>
      <li><b>Dieci gruppi</b>: persone o famiglie in fila dalla più povera alla più ricca, divise in dieci gruppi uguali. Il valore di ogni gruppo è la sua quota del totale per la media generale. Il reddito di Eurostat tiene conto di quante persone vivono insieme e, nell'indagine 2025, si riferisce di solito all'anno prima. I dati della Banca d'Italia sono per famiglia e si fermano al 2022.</li>
      <li><b>Indice 100</b>: il primo anno in cui ci sono tutte le serie vale 100, gli altri sono in proporzione.</li>
      <li><b>Parti di un totale</b>: i rifiuti sono divisi sul totale trattato; le auto «ibride» comprendono quelle ricaricabili.</li>
      <li><b>Turismo</b>: la serie italiana si ferma al 2024, perché nel 2025 il valore sale del 15% in un anno solo senza una nota che lo spieghi: nel dubbio lo lasciamo fuori.</li>
    </ol>
    <details id="elenco-serie"><summary>Tutte le {n} serie, con la fonte</summary>
    {t_serie}
    </details>
    <p class="nota">Tocca i titoli delle colonne per ordinare. Le serie sono preparate da <code>scripts/giochi-grafico-bugiardo-dati.py</code>. Dati Eurostat e ISTAT riusabili citando la fonte.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sui grafici che ingannano: dati veri di Eurostat, ISTAT e Banca d\'Italia, disegni bugiardi. Trova il trucco, raddrizza il grafico e guarda la storia cambiare.',
                   'Gioca con il Polpo · braccio 5, Legge i conti del Comune', TITOLO,
                   'I numeri sono veri, il disegno mente. Tocca il trucco, raddrizza il grafico con un dito e guarda la storia cambiare.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>'), n


if __name__ == '__main__':
    testo, n = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/grafico-bugiardo/index.html scritto: {n} serie')
