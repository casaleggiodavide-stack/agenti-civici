#!/usr/bin/env python3
"""Entro quando?: la pagina del gioco giochi/scadenze/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo) e il mazzo di
giochi/scadenze/src/termini.js, preparato e verificato da scripts/giochi-scadenze-dati.py.

Uso: python3 -I -B scripts/giochi-scadenze.py
"""
import html
import importlib.util
import json
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('giochi', os.path.join(REPO, 'scripts', 'giochi.py'))
_giochi = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_giochi)
cornice, tabella = _giochi.cornice, _giochi.tabella
esc = lambda t: html.escape(str(t), quote=True)

CARTELLA = os.path.join(REPO, 'giochi', 'scadenze')
TITOLO = 'Entro quando?'
SOMMARIO = 'Multe, acquisti, licenziamenti, bollette: appendi ogni busta al filo del tempo, nel punto della sua scadenza, prima che cada.'
BRACCIO = 1


def leggi():
    testo = open(os.path.join(CARTELLA, 'src', 'termini.js'), encoding='utf-8').read()
    giorno = json.loads(testo.split('export const AGGIORNATO = ', 1)[1].split(';\n', 1)[0])
    corpo = testo.split('export const TERMINI = [\n', 1)[1].split('\n];', 1)[0]
    return giorno, [json.loads(r.rstrip(',')) for r in corpo.split('\n') if r.strip()]


CSS = '''
  .palco-scad { touch-action: auto; user-select: auto; -webkit-user-select: auto; }
  .palco-scad .velo { position: relative; inset: auto; background: none; display: block; padding: 16px; }
  .palco-scad .velo[hidden], #gioco-filo[hidden] { display: none; }
  #campo { position: relative; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; cursor: ew-resize; outline: none; }
  #campo:focus-visible { box-shadow: inset 0 0 0 3px var(--accento); border-radius: 0; }
  #campo.scossa { animation: scossa-filo .3s linear; }
  @keyframes scossa-filo { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
  #tela-filo { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .f-filo { fill: none; stroke: var(--accento); stroke-width: 4; stroke-linecap: round; }
  .f-tacca { stroke: var(--inchiostro-3); stroke-width: 1.5; }
  .f-testo { font-family: var(--cifre); font-size: 12px; fill: var(--inchiostro-2); }
  .f-mini { fill: var(--foglio); stroke: var(--inchiostro-3); stroke-width: 1.2; }
  .f-mini.oro { stroke: var(--forse); stroke-width: 2.5; }
  .f-mini-piega { fill: none; stroke: var(--foglio-riga); stroke-width: 1.2; }
  .f-pinza { stroke: var(--inchiostro); stroke-width: 4; stroke-linecap: round; }
  .f-giusto { fill: none; stroke: var(--si); stroke-width: 3; }
  .f-cartello { fill: var(--si); } .f-cartello-testo { font-family: var(--cifre); font-weight: 600; font-size: 13px; fill: var(--fondo); }
  .f-sbaglio { stroke: var(--accento); stroke-width: 4; stroke-linecap: round; }
  .f-braccio { fill: none; stroke: var(--inchiostro-3); stroke-width: 12; stroke-linecap: round; opacity: .75; }
  .f-braccio[data-attiva="1"] { stroke: var(--accento); opacity: 1; }
  .f-legame { fill: none; stroke: var(--inchiostro-3); stroke-width: 1.5; stroke-dasharray: 3 5; }
  .m-pinza { fill: var(--forse); stroke: var(--fondo); stroke-width: 1.5; }
  #fumetto rect { fill: var(--inchiostro); } #fumetto text { font-family: var(--cifre); font-weight: 600; font-size: 14px; fill: var(--fondo); }
  .p-testa { fill: var(--accento); } .p-segno { fill: none; stroke: var(--fondo); stroke-width: 7; stroke-linecap: round; } .p-occhio { fill: var(--fondo); }
  .p-arto { fill: none; stroke: var(--inchiostro-3); stroke-width: 17; stroke-linecap: round; opacity: .75; }
  #polpo-filo .p-triste { display: none; } #polpo-filo[data-triste="1"] .p-triste { display: inline; } #polpo-filo[data-triste="1"] .p-lieto { display: none; }
  .busta { position: absolute; left: 0; top: 0; box-sizing: border-box; display: grid; gap: 3px; padding: 10px 14px 14px; background: var(--foglio); color: var(--foglio-inchiostro); border: 2px solid var(--foglio-riga); border-radius: 8px; box-shadow: 0 12px 26px -16px rgba(0,0,0,.6); overflow: hidden; cursor: pointer; }
  .busta[hidden] { display: none; }
  .busta[data-attiva="1"] { border-color: var(--accento); box-shadow: 0 0 0 2px var(--accento), 0 12px 26px -16px rgba(0,0,0,.6); }
  .busta.oro { background: linear-gradient(160deg, #fff6d8, var(--foglio) 60%); }
  .b-testa { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 24px; }
  .b-icona { font-size: 21px; line-height: 1; }
  .b-segno { font-family: var(--cifre); font-size: 11.5px; font-weight: 600; padding: 2px 8px; border: 1.5px solid currentColor; border-radius: 999px; color: #7a4d00; }
  .b-titolo { font-size: 17px; line-height: 1.2; text-wrap: balance; }
  .b-da { font-size: 14.5px; line-height: 1.25; color: #4b505c; }
  .b-aiuto { justify-self: start; margin-top: 3px; font-family: var(--cifre); font-size: 12px; padding: 1px 8px; border: 1px dashed #8a8f9b; border-radius: 999px; color: #4b505c; }
  .b-tempo { position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: var(--foglio-riga); }
  .b-tempo i { display: block; height: 100%; background: #c2362b; }
  .busta[data-fretta="1"] .b-tempo { height: 9px; }
  .b-verdetto { font-family: var(--cifre); font-size: 13px; font-weight: 600; letter-spacing: .04em; }
  .b-quanto { font-family: var(--titoli); font-size: 26px; line-height: 1.05; letter-spacing: -.02em; }
  .b-perche { font-size: 14px; line-height: 1.3; margin-top: 3px; }
  .esito-si { border-color: #16734a; } .esito-si .b-verdetto { color: #16734a; }
  .esito-forse { border-color: #8f5b00; } .esito-forse .b-verdetto { color: #8f5b00; }
  .esito-no { border-color: #c2362b; } .esito-no .b-verdetto { color: #c2362b; }
  .busta[data-stretta="1"] { padding: 8px 9px 12px; } .busta[data-stretta="1"] .b-titolo { font-size: 15px; } .busta[data-stretta="1"] .b-da, .busta[data-stretta="1"] .b-perche { font-size: 13px; }
  .busta[data-stretta="1"] .b-quanto { font-size: 22px; }
  #aiuto-filo { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); width: max-content; max-width: 94%; margin: 0; padding: 4px 14px; text-align: center; font-size: 14px; line-height: 1.3; color: var(--inchiostro); background: var(--fondo); border: 1px solid var(--riga); border-radius: 999px; pointer-events: none; }
  #aiuto-filo[hidden] { display: none; }
  #velo-pausa { position: absolute; inset: 0; z-index: 4; display: grid; place-content: center; justify-items: center; gap: 12px; background: var(--fondo); }
  #velo-pausa[hidden] { display: none; } #velo-pausa p { margin: 0; font-family: var(--titoli); font-size: 28px; }
  #pausa, #suono { min-height: 24px; }
  .barra-gioco .suono { position: relative; } .barra-gioco .suono::after { content: ""; position: absolute; inset: -11px -4px; }
  #fine-errori li { overflow-wrap: anywhere; }
  .regole-gioco td.n { min-width: 9ch; font-family: var(--cifre); }
  .regole-gioco h3 { margin: 28px 0 6px; font-family: var(--titoli); font-size: 22px; }
  @media (max-width: 560px) { .palco-scad { margin-inline: -14px; border-inline: 0; border-radius: 0; } }
  @media (max-width: 560px) {
    .barra-gioco { display: grid; grid-template-columns: auto auto auto auto; justify-content: space-between; gap: 8px 6px; font-size: 12px; align-items: center; }
    .barra-gioco > span:nth-child(3) { grid-row: 2; grid-column: 1 / 3; } #serie { grid-row: 2; grid-column: 2 / 5; justify-self: end; min-height: 20px; white-space: nowrap; }
    .barra-gioco > span { white-space: nowrap; } .barra-gioco b { font-size: 20px; }
    #pausa, #suono { box-sizing: border-box; height: 44px; line-height: 42px; padding: 0 7px; white-space: nowrap; } #pausa { grid-column: 3; }
    #suono { grid-column: 4; width: 44px; padding: 0 0 0 12px; word-spacing: 14px; overflow: hidden; font-size: 15px; } .barra-gioco #pausa::after, .barra-gioco #suono::after { content: none; }
  }
  @media (prefers-reduced-motion: reduce) { #campo.scossa { animation: none; } }
'''


def righe(termini, esempio=False):
    out = []
    for t in sorted(termini, key=lambda t: (t['g'], t['busta'])):
        s = f'<a href="../../{esc(t["strumento"])}/">apri</a>' if t['strumento'] else ''
        out.append([(f'{esc(t["e"])} {esc(t["busta"])}', t['busta']), (esc(t['quanto']), t['g']), (esc(t['da']), t['da']), (esc(t['perche']), t['perche']),
                    (f'<a href="{esc(t["url"])}" target="_blank" rel="noopener">{esc(t["norma"])}</a>', t['norma']), (s, t['strumento'])])
    return out


def pagina():
    giorno, termini = leggi()
    base = [t for t in termini if t['tipo'] == 'base']
    altre = [t for t in termini if t['tipo'] != 'base']
    colonne = [('Busta', 't'), ('Quanto', 'n'), ('Si conta', 't'), ('Da sapere', 't'), ('Norma', 't'), ('Strumento', 't')]
    a, m, g = giorno.split('-')
    data = f'{int(g)}/{int(m)}/{a}'
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Ondata <b id="numero">1 / 5</b></span><span>Mollette <span id="vite" role="img" aria-label="5 mollette su 5">◆◆◆◆◆</span></span><span id="serie"></span><button type="button" class="suono" id="pausa">Pausa</button><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito" id="esito" aria-live="polite"></p>
    <p class="sr-only" id="dove" aria-live="polite"></p>
    <div class="palco palco-scad">
      <div id="gioco-filo" hidden>
        <div id="campo" tabindex="0" role="application" aria-label="Il filo del tempo, da 1 giorno a 10 anni. Frecce sinistra e destra spostano la molletta, con Maiusc saltano alla tacca dopo; su e giù scelgono la busta; spazio appende; P mette in pausa.">
          <svg id="tela-filo" aria-hidden="true">
            <path id="legame-0" class="f-legame"/><path id="legame-1" class="f-legame"/>
            <path id="braccio-0" class="f-braccio"/><path id="braccio-1" class="f-braccio"/>
            <g id="polpo-filo">
              <path class="p-arto" d="M-58 30C-100 40 -120 84 -168 70M-40 44C-60 70 -84 92 -112 92M58 30C100 40 120 84 168 70M40 44C60 70 84 92 112 92"/>
              <path class="p-testa" d="M-82 34C-104 -96 104 -96 82 34C64 64 -64 64 -82 34Z"/>
              <circle class="p-segno" cx="-26" cy="-6" r="22"/><circle class="p-segno" cx="26" cy="-6" r="22"/><path class="p-segno" d="M-4 -6H4"/>
              <g id="occhi"><circle class="p-occhio" cx="-26" cy="-6" r="8"/><circle class="p-occhio" cx="26" cy="-6" r="8"/></g>
              <path class="p-segno p-lieto" d="M-14 28Q0 38 14 28"/><path class="p-segno p-triste" d="M-14 36Q0 26 14 36"/>
            </g>
            <g id="mosso"><g id="corda"></g><g id="steso"></g><g id="segni"></g></g>
            <g id="molletta"><path class="m-pinza" d="M-6 -15H-1V15H-8ZM6 -15H1V15H8Z"/><g id="fumetto"><rect y="0" height="25" rx="12.5"/><text y="17.5" text-anchor="middle"></text></g></g>
          </svg>
          <div class="busta" id="busta-0" hidden></div>
          <div class="busta" id="busta-1" hidden></div>
          <p id="aiuto-filo">Scorri lungo il filo e lascia nel punto giusto</p>
          <div id="velo-pausa" hidden><p>In pausa</p><button type="button" class="btn btn-primario" id="riprendi">Riprendi</button></div>
        </div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Entro quando?</h2>
        <p>Il filo rosso è il tempo: a sinistra un giorno, a destra dieci anni. Il Polpo regge le buste finché può. Tu appendile nel punto della loro scadenza.</p>
        <ol>
          <li><b>Scorri lungo il filo</b> con il dito o il mouse, e <b>lascia</b> (o clicca) dove scade il termine. Il fumetto ti dice che punto stai indicando.</li>
          <li>Più sei vicino, più punti. Al <b>centro esatto</b> arriva il timbro. Cinque di fila raddoppiano i punti, dieci li triplicano.</li>
          <li>Hai <b>cinque mollette</b>: una busta fuori posto o caduta ne costa una. Le buste sbagliate <b>tornano</b> nell'ondata dopo e valgono doppio.</li>
          <li>Poi arrivano a coppie, i termini gemelli, il vento, e agosto, che a volte si conta e a volte no.</li>
        </ol>
        <p><small>Con la tastiera: frecce per spostarti (con Maiusc salti alla tacca dopo), su e giù per scegliere la busta, spazio per appendere, P per la pausa.</small></p>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è la stessa partita per tutti, oggi: confrontati con chi vuoi.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Fine della partita</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <div id="fine-classifica" class="classifica" hidden></div>
        <p><b>Da ripassare</b></p>
        <ul id="fine-errori"></ul>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <p><small>Hai una multa vera sul tavolo? <a href="../../faccio-ricorso/">Faccio ricorso?</a> calcola le date e scrive la lettera. Per una cartella c'è <a href="../../cartelle/">lo strumento delle cartelle</a>.</small></p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">Le regole vere</div>
    <h2 id="t-regole">{len(base)} termini, ognuno con la sua norma</h2>
    <p>Ogni termine è stato riletto sul testo in vigore il {data}, su Normattiva, sul sito dell'INPS o sui testi dell'Unione europea. È la regola generale: eccezioni, contratti e casi particolari possono cambiarla. Se hai una scadenza vera, conta sempre sulla lettera che hai in mano e, nel dubbio, muoviti prima.</p>
    {tabella('t-termini', colonne, righe(base))}
    <h3>Agosto, e i giorni già passati</h3>
    <p>Dal 1° al 31 agosto si fermano i termini dei processi civili, amministrativi e tributari (legge 742/1969, art. 1). Gli altri no: la querela, la lettera contro il licenziamento, il ricorso al Prefetto. Nei conti del gioco il giorno di partenza non si conta; se l'ultimo giorno è festivo, di solito si passa al successivo.</p>
    {tabella('t-conti', colonne, righe(altre))}
    <p class="nota">Tocca i titoli delle colonne per ordinare. Sul filo un mese vale 30,4 giorni. Il filo è in scala logaritmica: da 1 a 10 giorni c'è lo stesso spazio che da 1 a 10 mesi. Dal 1° gennaio 2027 alcune regole su cartelle e ricorsi tributari passano nei nuovi testi unici e cambiano numero di articolo: i link portano al testo in vigore quando l'abbiamo letto.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sulle scadenze della burocrazia: appendi multe, acquisti, licenziamenti e bollette al filo del tempo, nel punto giusto, prima che cadano. Con la norma di ogni termine.',
                   'Gioca con il Polpo · braccio 2, Scrive le lettere', TITOLO,
                   'Un filo che va da un giorno a dieci anni, e buste che cadono. Appendi ognuna dove scade il suo termine.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>'), len(base), len(altre)


if __name__ == '__main__':
    testo, n, k = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/scadenze/index.html scritto: {n} termini e {k} varianti')
