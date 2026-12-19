#!/usr/bin/env python3
"""Scritto in piccolo: la pagina del gioco giochi/clausola/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo) e il mazzo di clausole di
giochi/clausola/src/clausole.js, scritto a mano sui testi vigenti letti su Normattiva. Sotto il gioco: i tre
«timbri» (non vale, si presume vessatoria, vale solo se firmata a parte), cosa fare, e la tabella ordinabile
con tutte le clausole, ognuna con la sua norma.

Uso: python3 -I -B scripts/giochi-clausola.py   (serve node per leggere il mazzo)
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

CARTELLA = os.path.join(REPO, 'giochi', 'clausola')
TITOLO = 'Scritto in piccolo'
SOMMARIO = 'Cinque contratti da leggere con la lente: cerchia in rosso le clausole che non valgono prima che la penna arrivi alla firma.'
BRACCIO = 3


def leggi_dati():
    js = "import('./src/clausole.js').then(m=>process.stdout.write(JSON.stringify({n:m.NORME,c:m.CONTRATTI,k:m.CLAUSOLE,a:m.AGGIORNATO})))"
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=CARTELLA, capture_output=True, text=True, check=True).stdout)


CSS = '''
  .palco-cl { padding: 14px; touch-action: manipulation; overflow: hidden; }
  .palco-cl.scossa { animation: scossa .35s ease; }
  @keyframes scossa { 25% { transform: translateX(-5px); } 50% { transform: translateX(5px); } 75% { transform: translateX(-3px); } }
  #cl-tavolo[hidden], #cl-resoconto[hidden], #cl-pausa[hidden], #r-regolari[hidden] { display: none; }
  .testata-cl { display: flex; gap: 12px; align-items: center; margin: 0 0 10px; }
  .testata-cl .logo-polpo { width: 52px; height: 52px; flex: none; overflow: visible; }
  .testata-cl .logo-polpo.contento { animation: salta .5s ease; }
  .testata-cl .logo-polpo.triste { animation: scuoti .5s ease; }
  .testata-cl p { margin: 0; font-size: 14px; line-height: 1.35; color: var(--inchiostro-2); }
  .testata-cl p b { color: var(--inchiostro); }
  #cl-nome { font-family: var(--titoli); font-weight: 700; font-size: clamp(19px, 3vw, 24px); line-height: 1.1; color: var(--inchiostro); }
  #cl-conta { font-family: var(--cifre); font-size: 12px !important; color: var(--forse) !important; margin-top: 2px !important; }
  .scrivania { position: relative; }
  .zona-cl { position: relative; padding: 30px 0 46px; outline: none; cursor: none; touch-action: none; overflow: hidden; border-radius: 8px; background: var(--carta); border: 1px solid var(--riga); user-select: none; -webkit-user-select: none; }
  .zona-cl:focus-visible { box-shadow: 0 0 0 3px var(--accento); }
  .foglio-cl { color-scheme: light; box-sizing: border-box; background: var(--foglio, #fff); color: var(--foglio-inchiostro, #1d1f24); padding: 20px 20px 16px; font-family: var(--atto); font-size: 7.6px; line-height: 1.42; }
  #cl-foglio { position: relative; width: min(470px, calc(100% - 16px)); margin: 0 auto; box-shadow: 0 10px 26px -14px rgba(0,0,0,.6); }
  #cl-foglio .cl { filter: blur(.55px); opacity: .78; }
  .f-testa { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; border-bottom: 1px solid currentColor; padding-bottom: 6px; margin-bottom: 12px; }
  .f-testa b { font-size: 11px; }
  .f-testa span { font-size: 6.8px; opacity: .75; }
  .f-colonne { columns: 2; column-gap: 18px; }
  .cl { position: relative; break-inside: avoid; padding: 2px 3px 3px; margin: 0 0 11px; border-radius: 2px; overflow-wrap: break-word; }
  .cl.postilla { border-top: 1px dashed currentColor; border-radius: 0; margin: 4px 0 0; padding-top: 5px; }
  #cl-foglio .cl.postilla { opacity: .5; }
  .f-piede { display: flex; justify-content: space-between; gap: 14px; margin-top: 14px; padding-top: 12px; font-size: 6.8px; opacity: .75; }
  .f-piede span { flex: 1; border-top: 1px solid currentColor; padding-top: 2px; }
  .ovale { position: absolute; left: -3px; top: -3px; overflow: visible; pointer-events: none; }
  .ovale path { fill: none; stroke: #c2362b; stroke-width: 1.5; stroke-linecap: round; stroke-dasharray: 1; animation: traccia .45s ease-out both; }
  @keyframes traccia { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  .timbro { position: absolute; right: 1px; bottom: 0; font-family: var(--cifre); font-size: 6.6px; font-weight: 700; letter-spacing: .06em; line-height: 1; padding: 1.5px 3px; border: 1px solid #c2362b; border-radius: 2px; color: #c2362b; background: #fff; transform: rotate(-4deg); }
  .timbro.regolare { color: #16734a; border-color: #16734a; }
  #cl-foglio .presa, #cl-foglio .falsa { filter: none; opacity: 1; }
  .lente-cl { position: absolute; left: 0; top: 0; pointer-events: none; will-change: transform; }
  .lente-cl .vetro { position: absolute; inset: 0; overflow: hidden; border-radius: 30px; background: var(--foglio, #fff); border: 5px solid #17202E; box-shadow: 0 0 0 2px #F2EFE8, 0 14px 30px -10px rgba(0,0,0,.7); }
  .lente-cl .vetro::after { content: ""; position: absolute; inset: 0; border-radius: 24px; box-shadow: inset 0 0 18px rgba(23,32,46,.22); }
  .lente-cl .manico { position: absolute; right: -2px; bottom: -44px; width: 60px; height: 60px; z-index: -1; overflow: visible; }
  #cl-copia { position: absolute; left: -5px; top: -5px; transform-origin: 0 0; }
  #cl-copia .cl.mira { background: #F7EACB; }
  #cl-copia .cl.presa { background: #F6E3DF; }
  .strada { position: relative; margin: 22px 68px 0 14px; height: 26px; }
  .strada::before { content: ""; position: absolute; left: 0; right: 0; top: 20px; border-top: 2px dotted var(--inchiostro-3); }
  #cl-fatta { position: absolute; left: 0; top: 19px; height: 4px; border-radius: 2px; background: var(--inchiostro-2); width: 0; }
  #cl-penna { position: absolute; left: 0; top: -12px; width: 34px; height: 34px; margin-left: -3px; overflow: visible; }
  .strada[data-fretta="1"] #cl-fatta { background: var(--accento); }
  .strada[data-fretta="1"] #cl-penna { animation: trema .18s linear infinite alternate; }
  @keyframes trema { from { transform: rotate(-3deg); } to { transform: rotate(4deg); } }
  .strada .x-firma { position: absolute; left: calc(100% + 10px); top: 6px; font-family: var(--cifre); font-size: 13px; color: var(--inchiostro); white-space: nowrap; border-bottom: 2px solid var(--inchiostro-3); padding: 0 2px 1px; }
  .comandi-cl { display: grid; grid-template-columns: 3fr 2fr; gap: 10px; margin-top: 14px; }
  .comandi-cl .btn { justify-content: center; min-height: 48px; margin: 0; }
  .aiuto-cl { margin: 8px 0 0; font-size: 12.5px; color: var(--inchiostro-3); }
  .pausa-cl { position: absolute; inset: 0; z-index: 6; display: grid; place-content: center; justify-items: center; gap: 10px; text-align: center; color: var(--inchiostro); }
  .pausa-cl p { margin: 0; font-family: var(--titoli); font-size: 24px; }
  #r-titolo { font-size: clamp(24px, 3.6vw, 34px); margin: 0 0 6px; line-height: 1.1; }
  #r-titolo[data-tono="si"] { color: var(--si); } #r-titolo[data-tono="no"] { color: var(--accento); } #r-titolo[data-tono="forse"] { color: var(--forse); }
  #r-conto { margin: 0 0 12px; color: var(--inchiostro-2); }
  #r-lista { list-style: none; padding: 0; margin: 16px 0 0; display: grid; gap: 10px; }
  #r-lista li { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 8px; padding: 12px; background: var(--carta); border: 1px solid var(--riga); border-radius: 8px; }
  #r-lista p { margin: 0 0 5px; font-size: 14.5px; line-height: 1.42; color: var(--inchiostro-2); }
  #r-lista p b { color: var(--inchiostro); }
  #r-lista .r-testo { font-family: var(--atto); color: var(--inchiostro); }
  #r-lista .r-et { font-size: 13px; } #r-lista .fonte, #r-regolari small { font-size: 12.5px; color: var(--inchiostro-3); }
  #r-lista li[data-esito="presa"] .segno { color: var(--si); } #r-lista li[data-esito="sfuggita"] .segno { color: var(--accento); } #r-lista li[data-esito="falso"] .segno { color: var(--forse); }
  #r-regolari { margin-top: 12px; } #r-regolari summary { cursor: pointer; padding: 10px 0; color: var(--inchiostro-2); }
  #r-regolari ul { padding-left: 18px; display: grid; gap: 8px; color: var(--inchiostro-2); font-size: 14px; }
  #r-regolari small { display: block; }
  .timbri { list-style: none; padding: 0; margin: 16px 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr)); gap: 12px; }
  .timbri li { padding: 14px; background: var(--carta); border: 1px solid var(--riga); border-radius: 8px; font-size: 14.5px; color: var(--inchiostro-2); }
  .timbri b { display: block; font-family: var(--titoli); font-size: 18px; color: var(--inchiostro); margin-bottom: 4px; }
  .regole-gioco details summary { cursor: pointer; font-weight: 600; color: var(--inchiostro); padding: 10px 0; }
  #t-clausole { min-width: 720px; }
  @media (max-width: 560px) { .palco-cl { padding: 10px; } .foglio-cl { padding: 12px 9px 12px; } .f-colonne { column-gap: 9px; } .zona-cl { padding: 10px 0 32px; } .cl { margin-bottom: 6px; } .f-testa { margin-bottom: 8px; } .f-piede { display: none; } .testata-cl { margin-bottom: 8px; gap: 9px; } .testata-cl p { font-size: 13px; line-height: 1.25; } .strada { margin-top: 14px; height: 24px; } .testata-cl .logo-polpo { width: 44px; height: 44px; } .comandi-cl { margin-top: 8px; gap: 8px; } .comandi-cl .btn { padding: 6px 8px; font-size: 12px; line-height: 1.15; letter-spacing: 0; text-align: center; } .strada { margin-right: 62px; } }
  @media (prefers-reduced-motion: reduce) { .palco-cl.scossa, #cl-penna, .ovale path, .testata-cl .logo-polpo { animation: none !important; } }
'''

MANICO = '<svg class="manico" viewBox="0 0 60 60" aria-hidden="true"><path d="M4 4 L46 46" stroke="#F2EFE8" stroke-width="18" stroke-linecap="round"/><path d="M4 4 L46 46" stroke="#17202E" stroke-width="13" stroke-linecap="round"/><path d="M26 26 L46 46" stroke="#FF4A36" stroke-width="13" stroke-linecap="round"/></svg>'
PENNA = '<svg id="cl-penna" viewBox="0 0 34 34" aria-hidden="true"><path d="M3 32 L8 20 L14 26 Z" fill="var(--carta)" stroke="var(--inchiostro)" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 20 L25 3 Q29 1 31 4 Q33 7 31 9 L14 26 Z" fill="var(--accento)" stroke="var(--inchiostro)" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 32 L9 25.5" stroke="var(--inchiostro)" stroke-width="1.4"/></svg>'

TIMBRI = {'nulla': 'Non vale', 'vessatoria': 'Si presume vessatoria', 'firma': 'Vale solo se firmata a parte', None: 'Regolare'}


def pagina():
    d = leggi_dati()
    norme, tipi, mazzo = d['n'], d['c'], d['k']
    trappole = [c for c in mazzo if c['esito']]
    link = lambda n: f'<a href="{esc(norme[n]["url"])}" target="_blank" rel="noopener">{esc(norme[n]["nome"])}</a>'
    dove = lambda c: ', '.join(tipi[t]['breve'] for t in c['tipi'])
    righe = [[(esc(c['titolo']), c['titolo']), (esc(c['testo']), c['testo']), (esc(TIMBRI[c['esito']]), TIMBRI[c['esito']]),
              (esc(c['perche']) + (f' <small>Cosa fare: {esc(c["fare"])}</small>' if c.get('fare') else ''), c['perche']),
              (esc(dove(c)), dove(c)), (', '.join(link(n) for n in c['norme']), norme[c['norme'][0]]['nome'])]
             for c in sorted(mazzo, key=lambda c: (c['titolo'], c['esito'] is None))]
    t = tabella('t-clausole', [('Tema', 't'), ('Clausola del gioco', 't'), ('Che cosa dice la legge', 't'), ('Perché', 't'), ('Contratto', 't'), ('Fonte', 't')], righe)
    usate = sorted((k for k in norme if any(k in c['norme'] for c in mazzo)), key=lambda k: -sum(k in c['norme'] for c in mazzo))
    t_norme = tabella('t-norme', [('Norma', 't'), ('Che cosa dice, in breve', 't'), ('Clausole nel gioco', 'n')],
                      [[(link(k), norme[k]['nome']), (esc(norme[k]['dice']), norme[k]['dice']), (str(sum(k in c['norme'] for c in mazzo)), sum(k in c['norme'] for c in mazzo))] for k in usate], 2)
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Contratto <b id="numero">1 / 5</b></span><span>Tempo <b id="tempo">50</b></span><span id="serie"></span><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito" id="esito" aria-live="polite"></p>
    <div class="palco palco-truffa palco-cl">
      <div id="cl-tavolo" hidden>
        <div class="testata-cl">{casa.polpo_mini(BRACCIO, classe='logo-polpo')}<div><div id="cl-nome"></div><p id="cl-come"></p><p id="cl-conta"></p></div></div>
        <div class="scrivania"><div id="cl-scrivania">
          <div class="zona-cl" id="cl-zona" tabindex="0" role="application" aria-label="Il contratto sotto la lente. Freccia su e giù: passa da una clausola all'altra e la senti leggere. Destra e sinistra: sposta la lente. Invio: cerchia la clausola. F: firma. P: pausa.">
            <div class="foglio-cl" id="cl-foglio" aria-hidden="true"></div>
            <div class="lente-cl" id="cl-lente" aria-hidden="true">{MANICO}<div class="vetro"><div class="foglio-cl" id="cl-copia"></div></div></div>
          </div>
          <div class="strada" aria-hidden="true"><i id="cl-fatta"></i>{PENNA}<span class="x-firma">✕ Firma</span></div>
          <div class="comandi-cl"><button type="button" class="btn btn-primario" id="cl-cerchia">Cerchia in rosso</button><button type="button" class="btn" id="cl-firma">Ho finito: firmo</button></div>
          <p class="aiuto-cl">Sposta la lente e tocca la clausola scorretta, quella evidenziata. Da tastiera: frecce, Invio per cerchiare, F per firmare, P per la pausa.</p>
        </div>
        <div class="pausa-cl" id="cl-pausa" hidden><p>In pausa</p><button type="button" class="btn btn-primario" id="cl-riprendi">Riprendi</button></div></div>
        <p class="sr-only" id="cl-voce" aria-live="assertive"></p>
      </div>
      <div id="cl-resoconto" hidden>
        <h2 id="r-titolo"></h2>
        <p id="r-conto"></p>
        <button type="button" class="btn btn-primario" id="cl-avanti">Prossimo contratto</button>
        <ul id="r-lista"></ul>
        <details id="r-regolari"><summary></summary><ul></ul></details>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Scritto in piccolo</h2>
        <p>Cinque contratti da firmare: la palestra, il telefono, la casa. Il testo è minuscolo e la penna si sta già muovendo.</p>
        <ol>
          <li><b>Sposta la lente</b>: il contratto si legge solo lì sotto. Con il dito la trascini, con il mouse ti segue.</li>
          <li><b>Cerchia in rosso</b> le clausole che non valgono: tocca la lente, fai clic o premi il pulsante.</li>
          <li>Se cerchi una clausola regolare perdi 10 punti e <b>la penna salta avanti</b>. Con cinque giuste di fila il Polpo macchia il pennino e la penna torna indietro.</li>
          <li><b>Guarda dove firmi e chi sei</b>: online, al banco, con la partita IVA. Le regole cambiano. E attento alla postilla con l'asterisco ✱: lì una trappola vale doppio.</li>
        </ol>
        <p><small>Dopo ogni contratto: cosa hai preso, cosa ti è sfuggito, cosa dice la norma e cosa fare. Ditte e contratti sono inventati, le norme sono vere.</small></p>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è la stessa partita per tutti, oggi: confrontati con chi vuoi.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Fine della partita</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <div id="fine-classifica" class="classifica" hidden></div>
        <p><b>Che cosa ti è sfuggito</b></p>
        <ul id="fine-errori"></ul>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <p><small>Hai già firmato e vuoi uscirne? <a href="../../disdette/">Disdici un abbonamento</a>. Il contratto è quello di casa? <a href="../../affitto/">Affitto: i tuoi diritti</a>.</small></p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">Le regole vere</div>
    <h2 id="t-regole">Tre modi di non valere</h2>
    <p>Una clausola scritta nel contratto non vale per forza. Ma non tutte cadono allo stesso modo, e la differenza conta quando protesti.</p>
    <ul class="timbri">
      <li><b>Non vale</b>La legge la dichiara nulla o senza effetto: non ti vincola nemmeno se l'hai firmata o ne avevate parlato. Il resto del contratto resta in piedi.</li>
      <li><b>Si presume vessatoria</b>È nell'elenco dell'art. 33 del Codice del consumo. Parti in vantaggio: tocca all'azienda dimostrare che non è squilibrata o che l'avete trattata insieme. Se non ci riesce, è nulla. Vale per il <b>consumatore</b> che firma con un'azienda, non per chi firma con la partita IVA o con un privato.</li>
      <li><b>Vale solo se firmata a parte</b>È la regola dei moduli già pronti (art. 1341 del codice civile), e protegge anche chi ha la partita IVA. Le clausole più pesanti, come il rinnovo tacito o il foro lontano, valgono solo con una seconda firma. Attento: se la seconda firma la metti, per la partita IVA valgono. Al consumatore la seconda firma non toglie le tutele del Codice del consumo.</li>
    </ul>
    <h3>Prima di firmare, e dopo</h3>
    <ol class="lista">
      <li><b>Chiedi una copia e portala a casa.</b> Le clausole devono essere chiare e comprensibili; nel dubbio vale il senso più favorevole al consumatore ({link('cdc35')}).</li>
      <li><b>Fai togliere la clausola</b> o sbarrala con la firma di tutti e due. Una clausola nulla non ti vincola, ma è meglio non doverlo discutere.</li>
      <li><b>Se hai già firmato</b>, scrivi all'azienda che consideri nulla la clausola, citando la norma. Se non basta, puoi rivolgerti a un organismo di conciliazione o a un'associazione di consumatori; a decidere, alla fine, è il giudice.</li>
    </ol>
    <h3>Le norme lette</h3>
    {t_norme}
    <details><summary>Tutte le {len(mazzo)} clausole del gioco: {len(trappole)} trappole e {len(mazzo) - len(trappole)} regolari (contiene le soluzioni)</summary>
    {t}
    </details>
    <p class="nota">Tocca i titoli delle colonne per ordinare. Testi vigenti letti su Normattiva il {esc(d['a'])}. Ditte e clausole sono inventate. Il gioco insegna a riconoscere le clausole tipiche; sul tuo contratto vero contano tutte le circostanze: in caso di dubbio chiedi a un'associazione di consumatori o a un avvocato.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sulle clausole vessatorie: leggi i contratti con la lente e cerchia in rosso quello che non vale, prima di firmare. Con le norme del Codice del consumo e del codice civile.',
                   'Gioca con il Polpo · braccio 4, Ti difende', TITOLO,
                   'Cinque contratti, una lente e una penna che non aspetta. Trova le clausole che non valgono prima di firmare.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>'), len(mazzo)


if __name__ == '__main__':
    testo, n = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/clausola/index.html scritto: {n} clausole')
