#!/usr/bin/env python3
"""Allerta: cosa fai adesso? La pagina del gioco giochi/allerta/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo). Le regole vere e le fonti
stanno in giochi/allerta/src/scenari.js: questo script le legge con node e ne fa la tabella sotto il gioco.

Uso: python3 -I -B scripts/giochi-allerta.py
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

CARTELLA = os.path.join(REPO, 'giochi', 'allerta')
TITOLO = 'Allerta: cosa fai adesso?'
BRACCIO = 7


def leggi_dati():
    js = "import('./src/scenari.js').then(m=>process.stdout.write(JSON.stringify({R:m.REGOLE,F:m.FONTI,N:m.RISCHI,L:m.LETTO})))"
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=CARTELLA, capture_output=True, text=True, check=True).stdout)


CSS = '''
  .palco-allerta { padding: 12px; touch-action: auto; }
  .palco-allerta .velo { position: relative; inset: auto; background: none; padding: 6px 4px; display: block; }
  .palco-allerta .velo[hidden] { display: none; }
  .al-tavolo { display: grid; grid-template-columns: clamp(340px, calc((100vh - 150px) * .738), 500px) minmax(0, 1fr); grid-template-rows: auto auto auto 1fr; gap: 10px 16px; align-items: start; }
  .al-tavolo[hidden] { display: none; }
  .al-scena { position: relative; grid-row: 1 / span 4; width: 100%; }
  #al-svg { display: block; width: 100%; height: auto; border: 1px solid var(--riga); border-radius: 8px; touch-action: none; cursor: pointer; background: var(--fondo); }
  #al-svg:focus-visible { outline: 3px solid var(--accento); outline-offset: 1px; }
  #al-svg text { font-family: var(--testo); user-select: none; -webkit-user-select: none; }
  #al-svg .cielo { fill: var(--fondo); }
  #al-svg[data-scenario="caldo"] .cielo { fill: var(--forse-tenue); }
  #al-svg[data-scenario="incendio"] .cielo { fill: var(--accento-tenue); }
  #al-svg[data-scenario="alluvione"] .cielo, #al-svg[data-scenario="temporale"] .cielo, #al-svg[data-scenario="frana"] .cielo { fill: var(--neutro-tenue); }
  .l, .p, .muro { stroke: var(--inchiostro-2); stroke-width: 2; fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .p { fill: var(--fondo); } .sottile { stroke-width: 1.2; stroke: var(--inchiostro-3); } .muro { stroke-width: 4; stroke: var(--inchiostro); stroke-linecap: square; } .nulla { display: none; }
  .vuoto { stroke: var(--carta); stroke-width: 5; }
  .stanza { fill: var(--carta); } .stanza.scala { fill: color-mix(in srgb, var(--carta) 78%, var(--riga)); } .stanza.sotto { fill: color-mix(in srgb, var(--carta) 62%, var(--riga)); }
  .terra { fill: var(--no-tenue); } .colle { fill: var(--si-tenue); stroke: var(--si); stroke-width: 1.5; } .foglia { fill: var(--si-tenue); stroke: var(--si); stroke-width: 2; }
  .sentiero { fill: none; stroke: var(--riga); stroke-width: 9; stroke-linecap: round; } .fiume { fill: color-mix(in srgb, var(--neutro) 60%, transparent); stroke: var(--neutro); }
  .pieno { fill: var(--inchiostro); } .cartello .p { fill: var(--si-tenue); stroke: var(--si); } .cartello .l { stroke: var(--si); } .cartello .pieno { fill: var(--si); }
  .cosa circle { fill: var(--carta); stroke: var(--inchiostro-2); stroke-width: 2; } .cosa text { font-size: 25px; text-anchor: middle; }
  .cosa.fatta circle { fill: var(--si-tenue); stroke: var(--si); } .cosa.fatta text { opacity: .55; } .cosa.tardi { opacity: .6; } .cosa.ora circle { stroke: var(--accento); stroke-dasharray: 4 4; }
  .spunta { fill: none; stroke: var(--si); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; } .croce { stroke: var(--accento); stroke-width: 4; }
  #al-svg:not([data-scenario="pace"]) .cosa:not(.fatta):hover circle, #al-svg[data-scenario="pace"] .cosa:not(.fatta):hover circle { stroke: var(--accento); stroke-width: 3; }
  .gambe { stroke: var(--inchiostro); stroke-width: 3; fill: none; stroke-linecap: round; } .veste { stroke: var(--inchiostro); stroke-width: 1.8; stroke-linejoin: round; } .viso { fill: #F2D9C2; stroke: #17202E; stroke-width: 1.6; } .persona .pieno { fill: #17202E; }
  .capelli { fill: #17202E; stroke: #17202E; stroke-width: 1.6; } .baffi { fill: none; stroke: #17202E; stroke-width: 2; stroke-linecap: round; }
  #al-svg .iniziale { font-size: 14px; font-weight: 800; text-anchor: middle; fill: var(--sul-accento); }
  .anello { fill: none; stroke: var(--accento); stroke-width: 3; } .freccia { fill: var(--accento); } .riparo { fill: none; stroke: var(--si); stroke-width: 4; stroke-linecap: round; }
  .fumetto { cursor: pointer; } .fumetto rect { fill: var(--foglio, #fff); stroke: #17202E; stroke-width: 2; } .fumetto .codino { fill: var(--foglio, #fff); stroke: #17202E; stroke-width: 2; } #al-svg .fumetto text { font-size: 15.5px; font-weight: 600; fill: #17202E; }
  .acqua { fill: color-mix(in srgb, var(--neutro) 62%, transparent); stroke: var(--inchiostro-2); stroke-width: 2; } .pioggia { stroke: var(--neutro); stroke-width: 1.6; opacity: .7; } .nube { fill: var(--neutro); }
  .frana { fill: color-mix(in srgb, var(--no) 45%, #4A3020); stroke: var(--inchiostro); stroke-width: 2; opacity: .93; } .sasso { fill: var(--neutro); stroke: var(--inchiostro); stroke-width: 1.5; } .crepa { fill: none; stroke: var(--accento); stroke-width: 3; }
  .fiamma { fill: var(--accento); stroke: var(--forse); stroke-width: 2.5; } .brace { fill: color-mix(in srgb, var(--forse) 28%, transparent); } .fumo { fill: none; stroke: var(--neutro); stroke-width: 6; stroke-linecap: round; opacity: .55; } .vento { fill: none; stroke: var(--inchiostro-2); stroke-width: 3; stroke-linecap: round; } #al-svg .dida { font-size: 13px; fill: var(--inchiostro-2); }
  .sole circle { fill: var(--forse); } .sole path { stroke: var(--forse); stroke-width: 3; stroke-linecap: round; } .raggio { fill: color-mix(in srgb, var(--forse) 34%, transparent); } .vetro { stroke: var(--forse); stroke-width: 6; } .persiana { stroke: var(--si); stroke-width: 8; stroke-dasharray: 5 2; }
  .termo { fill: var(--carta); stroke: var(--inchiostro); stroke-width: 1.4; } .mercurio { fill: var(--accento); } #al-svg .allarme { font-size: 20px; font-weight: 800; fill: var(--accento); text-anchor: middle; }
  .fulmine { fill: none; stroke: var(--forse); stroke-width: 6; stroke-linejoin: round; } #al-svg .tuono { font-size: 14px; font-style: italic; text-anchor: middle; fill: var(--inchiostro-2); }
  .notte { fill: #0B1019; opacity: .8; } .notte.torcia { opacity: .58; }
  .polpetto .braccia { fill: none; stroke: #FF4A36; stroke-width: 4; stroke-linecap: round; } .polpetto .corpo { fill: #FF4A36; stroke: #17202E; stroke-width: 1.8; } .polpetto .lente { fill: #F2EFE8; stroke: #17202E; stroke-width: 1.8; } .polpetto .occhio { fill: #17202E; }
  .tentacolo, .filo { fill: none; stroke: #FF4A36; stroke-linecap: round; } .tentacolo { stroke-width: 7; } .filo { stroke-width: 3; } .giro { fill: none; stroke: #FF4A36; stroke-width: 5; } .salvagente { fill: none; stroke: #FF4A36; stroke-width: 7; } .strisce { stroke: #F2EFE8; stroke-width: 7; }
  .traccia { stroke: var(--accento); stroke-width: 4; stroke-dasharray: 2 9; stroke-linecap: round; } .meta { fill: none; stroke: var(--accento); stroke-width: 4; }
  #al-svg .volo { font-family: var(--titoli); font-size: 24px; font-weight: 800; text-anchor: middle; paint-order: stroke; stroke: var(--carta); stroke-width: 5px; fill: var(--forse); animation: volo 1.1s ease forwards; pointer-events: none; } #al-svg .volo.si { fill: var(--si); } #al-svg .volo.no { fill: var(--accento); }
  @keyframes volo { to { transform: translateY(-34px); opacity: 0; } }
  .al-scheda { position: absolute; inset: 0; overflow-y: auto; padding: 16px; background: color-mix(in srgb, var(--carta) 96%, transparent); border: 1px solid var(--riga); border-radius: 8px; user-select: text; -webkit-user-select: text; }
  .al-scheda h3 { margin: 2px 0 8px; font-family: var(--titoli); font-size: clamp(22px, 3.4vw, 30px); line-height: 1.1; color: var(--inchiostro); }
  .al-scheda p, .al-scheda li { font-size: 15px; line-height: 1.4; color: var(--inchiostro-2); margin: 0 0 8px; } .al-scheda .btn { margin-top: 6px; min-height: 44px; }
  .al-occhiello, .al-et2 { font-family: var(--cifre); font-size: 12px !important; letter-spacing: .05em; color: var(--inchiostro-3) !important; }
  .al-rischi span, .al-cosa span, .al-scheda h3 span { margin-right: 5px; }
  .al-rischi { list-style: none; padding: 0; margin: 0 0 8px; display: flex; flex-wrap: wrap; gap: 6px; } .al-rischi li { margin: 0; padding: 4px 10px; border: 1px solid var(--riga); border-radius: 999px; color: var(--inchiostro); }
  .al-come { padding-left: 18px; margin: 0 0 8px; } .al-regole { padding-left: 18px; margin: 0 0 8px; } .al-regole li.no::marker { color: var(--accento); content: "!  "; } .al-regole li.si::marker { color: var(--si); content: "✓  "; } .al-regole b { display: block; font-size: 12.5px; } .al-regole .no b { color: var(--accento); } .al-regole .si b { color: var(--si); }
  .al-colore { color: var(--inchiostro-2); } p.al-colore b, span.al-colore { display: inline-block; padding: 2px 9px; border-radius: 6px; border: 1px solid currentColor; color: var(--inchiostro); font-size: 13px; }
  p.al-colore[data-colore="rossa"] b, span.al-colore[data-colore="rossa"] { background: #C2362B; color: #fff; } p.al-colore[data-colore="arancione"] b, span.al-colore[data-colore="arancione"] { background: #E8892B; color: #17202E; }
  .al-capo { font-size: 14px; color: var(--inchiostro-2); } .al-capo > b { display: block; font-family: var(--titoli); font-size: 20px; color: var(--inchiostro); } .al-rischio { white-space: nowrap; margin-right: 6px; }
  .al-gruppo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  .al-chip, .al-cosa { all: unset; box-sizing: border-box; cursor: pointer; min-height: 44px; min-width: 0; padding: 5px 8px; border: 1.5px solid var(--riga); border-radius: 8px; background: var(--carta); color: var(--inchiostro); font-size: 13.5px; line-height: 1.2; position: relative; }
  .al-chip b { display: block; } .al-chip small { display: block; font-size: 12px; color: var(--inchiostro-3); overflow-wrap: anywhere; }
  .al-chip[aria-pressed="true"] { border-color: var(--accento); box-shadow: inset 0 0 0 1px var(--accento); } .al-chip.idea { border-color: var(--forse); background: var(--forse-tenue); } .al-chip.idea small { color: var(--inchiostro); }
  .al-cosa { display: flex; gap: 6px; align-items: center; padding-right: 22px; } .al-cosa.fatta { border-color: var(--si); color: var(--inchiostro-3); } .al-cosa.tardi { opacity: .65; }
  .al-chip:focus-visible, .al-cosa:focus-visible { outline: 3px solid var(--accento); outline-offset: 1px; }
  .al-chip kbd, .al-cosa kbd { position: absolute; top: 3px; right: 6px; font-family: var(--cifre); font-size: 10.5px; color: var(--inchiostro-3); }
  .al-aiuto { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--inchiostro-3); }
  .ritmo { display: flex; gap: 10px; align-items: center; min-height: 44px; font-size: 15px; color: var(--inchiostro-2); } .ritmo input { width: 22px; height: 22px; accent-color: var(--accento); flex: none; }
  .barra-gioco .suono { min-height: 30px; } .vero { padding: 10px 14px; border: 1.5px solid var(--accento); border-radius: 8px; color: var(--inchiostro) !important; }
  .due-colonne td:nth-child(2) { white-space: nowrap; }
  @media (max-width: 760px) {
    .palco-allerta { padding: 0; border: 0; background: none; }
    .al-tavolo { grid-template-columns: minmax(0, 1fr); gap: 8px; } .al-scena { grid-row: auto; order: 0; width: min(100%, 440px); margin-inline: auto; } .al-capo { display: none; }
    #al-persone { grid-template-columns: repeat(4, minmax(0, 1fr)); } #al-persone:empty { display: none; } #al-persone .al-chip { padding: 4px 6px; font-size: 13px; } #al-persone .al-chip small { font-size: 11px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .al-chip kbd, .al-cosa kbd { display: none; } .al-cosa { padding-right: 8px; } .gioco .esito { font-size: 13px; height: 53px; min-height: 0; -webkit-line-clamp: 3; }
    .al-scheda { padding: 12px 14px; } .al-scheda p, .al-scheda li { font-size: 14px; }
  }
  @media (max-width: 400px) { .barra-gioco { gap: 2px 10px; font-size: 12px; } .barra-gioco b { font-size: 18px; } #vite { font-size: 15px; letter-spacing: 0; } }
  @media (prefers-reduced-motion: reduce) { #al-svg .volo { animation-name: volo-piano; } @keyframes volo-piano { 80% { opacity: 1; } to { opacity: 0; } } }
'''

COLORI = [
    ('Verde', 0, 'Nessuna allerta', 'Non sono previsti fenomeni significativi.'),
    ('Gialla', 1, 'Criticità ordinaria', 'Può esserci pericolo anche con il giallo: allagamenti di sottopassi e seminterrati, smottamenti, fulmini, rami che cadono.'),
    ('Arancione', 2, 'Criticità moderata', 'Frane, danni ad argini e ponti, inondazioni vicino ai fiumi. È il livello massimo previsto per i temporali.'),
    ('Rossa', 3, 'Criticità elevata', 'Allagamenti anche lontano dai corsi d\'acqua, frane grandi e profonde, rottura di argini.'),
]


def pagina():
    d = leggi_dati()
    R, F, N = d['R'], d['F'], d['N']
    giorno = '/'.join(reversed(d['L'].split('-')))
    link = lambda k: f'<a href="{esc(F[k]["url"])}" target="_blank" rel="noopener">{esc(F[k]["titolo"])}</a>'
    righe = [[(esc(N[r['rischio']]), f'{list(N).index(r["rischio"])}'), ('<b>✓ Da fare</b>' if r['verso'] == 'si' else '<b>! Attenzione</b>', r['verso']), (esc(r['testo']), r['testo']), (link(r['fonte']), F[r['fonte']]['titolo'])] for r in R.values()]
    t_regole = tabella('t-regole-vere', [('Rischio', 't'), ('Cosa fare', 't'), ('Indicazione', 't'), ('Fonte', 't')], righe)
    t_colori = tabella('t-colori', [('Allerta', 'n'), ('Vuol dire', 't'), ('Cosa può succedere', 't')], [[(f'<b>{c}</b>', i), (esc(v), v), (esc(t), t)] for c, i, v, t in COLORI])
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Tempo <b id="tempo">0</b></span><span id="vite" aria-label="5 salvagenti su 5" title="I salvagenti del Polpo">♥♥♥♥♥</span><span id="serie"></span><span id="fase"></span><span><button type="button" class="suono" id="al-pausa">⏸ Pausa</button> <button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></span></div>
    <p class="esito" id="esito" aria-live="polite"></p>
    <div class="palco palco-allerta">
      <div class="al-tavolo" hidden>
        <div class="al-scena"><svg id="al-svg" tabindex="0" role="application" aria-label="La casa in sezione: cantina, piano terra e due piani, con il bosco a sinistra, la strada, il fiume e l'area di attesa a destra. I pulsanti accanto al disegno fanno le stesse cose del tocco."></svg><div class="al-scheda" id="al-scheda" hidden></div></div>
        <div class="al-capo" id="al-capo"></div>
        <div class="al-gruppo" id="al-persone" role="group" aria-label="Le persone in casa"></div>
        <div class="al-gruppo" id="al-cose" role="group" aria-label="Le cose che si possono fare"></div>
        <p class="al-aiuto">Tocca chi ha un fumetto per fermarlo. Trascina una persona in una stanza, o tocca lei e poi la stanza. Con la tastiera: 1-4 scelgono una persona (o la fermano), le frecce la spostano, lo spazio ferma il primo fumetto, le lettere usano gli oggetti, P mette in pausa.</p>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Allerta: cosa fai adesso?</h2>
        <p>Una casa, quattro emergenze e gente piena di idee. Alcune buone, altre da fermare al volo.</p>
        <ol>
          <li><b>Prepara la casa</b> finché è tutto tranquillo: hai venti secondi e non bastano per tutto.</li>
          <li><b>Ferma le idee sbagliate</b>: Gino vuole salvare l'auto, Leo prende l'ascensore. Tocca chi ha il fumetto. Le idee buone lasciale andare.</li>
          <li><b>Porta tutti al sicuro</b>: trascina le persone dove non arriva il pericolo e tocca le cose giuste, come il gas o la luce.</li>
          <li>Se qualcuno finisce nei guai ci pensa il Polpo, ma <b>i salvagenti sono cinque</b>.</li>
        </ol>
        <p class="vero"><b>È un gioco.</b> In un'emergenza vera valgono le indicazioni delle autorità: Comune, Regione, Protezione Civile. Per chiedere soccorso chiama il 112.</p>
        <label class="ritmo"><input type="checkbox" id="piano"> Più tempo: il pericolo avanza più piano</label>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è la stessa partita per tutti, oggi: confrontati con chi vuoi. Vuoi vedere l'acqua salire? C'è <a href="../piena/">Allerta: la piena</a>.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Fine della partita</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <div id="fine-classifica" class="classifica" hidden></div>
        <p><b>Da ricordare per davvero</b></p>
        <ul id="fine-errori"></ul>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <p>E casa tua, che rischi corre? Guardalo Comune per Comune: <a href="../../rischi/">I rischi del mio territorio</a>.</p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">Le regole vere</div>
    <h2 id="t-regole">{len(R)} indicazioni, con la fonte</h2>
    <p class="vero"><b>Nelle emergenze vere valgono le indicazioni delle autorità</b>: il Comune, la Regione, la Protezione Civile, i Vigili del Fuoco. Questo è un gioco, non un piano di emergenza, e semplifica tempi e distanze. Per chiedere soccorso chiama il <b>112</b>; dove il Numero unico non è ancora attivo rispondono i numeri di sempre: 113 Polizia, 115 Vigili del Fuoco, 118 soccorso sanitario.</p>
    <p>Ogni punto vinto o perso nel gioco viene da una di queste indicazioni, scritte in breve. Vengono dal Dipartimento della Protezione Civile e dalla campagna «Io non rischio»; per il black-out, dal manuale di protezione civile del Comune di Ravenna. Pagine lette il {giorno}.</p>
    <div class="due-colonne">{t_regole}</div>
    <p class="nota">Tocca i titoli delle colonne per ordinare.</p>
    <h3>I colori delle allerte</h3>
    <p>Per piogge, frane e temporali le allerte le danno la Regione o la Provincia autonoma, con quattro colori; il Sindaco attiva il piano del Comune e avvisa i cittadini. Per il terremoto non esiste allerta: non si può prevedere.</p>
    {t_colori}
    <p class="nota">Fonte: {link('dpc-colori')} e {link('inr-alluvione-sapere')}.</p>
    <h3>IT-alert e 112</h3>
    <ul class="lista">
      <li><b>IT-alert</b> è il messaggio di allarme che arriva su tutti i telefoni accesi e con campo in una zona. Secondo il sito ufficiale è operativo solo per quattro rischi: incidenti nucleari, incidenti in stabilimenti industriali, collasso di una grande diga, attività vulcanica a Campi Flegrei, Vesuvio e Vulcano. Per alluvioni e temporali non aspettarlo: guarda le allerte della tua Regione. {link('it-alert')}</li>
      <li><b>112</b>: è gratuito. Ti chiedono dove sei, cosa succede e come ti chiami; non riagganciare. Sul sito trovi la mappa di dove è già attivo. {link('nue')}</li>
    </ul>
    <h3>Cosa il gioco semplifica</h3>
    <p>La casa, le persone e le emergenze sono inventate. Nella realtà l'acqua può salire di uno o due metri in pochi minuti, il gas e la luce si chiudono solo se non ti esponi a un pericolo, e il posto sicuro dipende dalla casa e dal territorio: lo trovi nel Piano di protezione civile del tuo Comune. Guarda <a href="../../rischi/">i rischi del tuo Comune</a>.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco di protezione civile: una casa in sezione, quattro emergenze e persone con idee buone e pessime. Alluvione, terremoto, frana, incendio, caldo, temporale, black-out: con le indicazioni ufficiali.',
                   'Gioca con il Polpo · braccio 8, Si prende cura dei luoghi', TITOLO,
                   'L\'acqua sale, la casa trema, va via la luce. Ferma chi sta per fare una sciocchezza e porta tutti al sicuro.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>'), len(R)


if __name__ == '__main__':
    testo, n = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/allerta/index.html scritto: {n} indicazioni')
