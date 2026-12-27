#!/usr/bin/env python3
"""Allerta: la piena. La pagina del gioco giochi/piena/index.html.

La versione viva di «Allerta: cosa fai adesso?»: un quartiere sulle due rive di un fiume che sale. Le regole di comportamento
sono quelle già lette sulle pagine della Protezione Civile (giochi/allerta/src/scenari.js); quelle del gioco stanno in
giochi/piena/src/regole.js. Il disegno lo fa Phaser, lo stesso file di Polpopoli (giochi/polpopoli/vendor/).

Uso: python3 -I -B scripts/giochi-piena.py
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

CARTELLA = os.path.join(REPO, 'giochi', 'piena')
TITOLO = 'Allerta: la piena'
BRACCIO = 7
SOMMARIO = 'Il fiume sale e otto vicini hanno un\'idea a testa: ferma quelle sbagliate, lascia fare quelle giuste, porta tutti all\'asciutto. Con le regole della Protezione Civile.'
MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']


def data_it(iso):
    a, m, g = iso.split('-')
    return f'{int(g)} {MESI[int(m) - 1]} {a}'


def dati():
    codice = ("import * as R from './giochi/piena/src/regole.js';"
              "const usate = [...new Set([...Object.values(R.IDEE), ...R.PREPARATIVI].map((x) => x.regola))];"
              'console.log(JSON.stringify({ regole: usate.map((k) => ({ ...R.REGOLE[k], fonte: R.FONTI[R.REGOLE[k].fonte] })), letto: R.LETTO, punti: R.PUNTI, vite: R.VITE, durata: R.DURATA / R.PASSI, pace: R.PACE / R.PASSI, persone: R.PERSONE.length }))')
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', codice], cwd=REPO, capture_output=True, text=True, check=True).stdout)


CSS = '''
  .palco.palco-piena { padding: 10px; touch-action: manipulation; overflow: visible; user-select: none; -webkit-user-select: none; }
  .palco-piena > .velo { position: relative; inset: auto; background: none; padding: 6px 0; display: block; }
  .palco-piena > .velo[hidden], .pi-tavolo[hidden] { display: none; }
  .palco-piena .velo-box { max-width: 640px; margin-inline: auto; }
  .pi-tavolo { position: relative; display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr); gap: 10px 14px; align-items: start; }
  .pi-vista { min-width: 0; }
  .pi-scena { border: 1px solid var(--riga); border-radius: 8px; background: #101724; overflow: hidden; min-height: 120px; }
  .pi-scena canvas { display: block; margin-inline: auto; }
  .pi-fiume { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 10px; align-items: center; margin: 0 0 8px; font-family: var(--cifre); font-size: 12px; color: var(--inchiostro-2); }
  #pi-acqua { display: block; height: 10px; border: 1px solid var(--riga); border-radius: 999px; overflow: hidden; background: var(--carta); }
  #pi-acqua i { display: block; height: 100%; width: 0; background: #3f86c6; }
  #pi-perche { min-height: 62px; margin: 8px 0 0; padding: 8px 10px; border: 1.5px solid var(--riga); border-radius: 6px; font-size: 14px; line-height: 1.4; color: var(--inchiostro-2); }
  #pi-perche[data-tono="si"] { border-color: var(--si); } #pi-perche[data-tono="no"] { border-color: var(--accento); }
  #pi-perche b { color: var(--inchiostro); }
  .pi-lista { display: grid; gap: 6px; } .pi-lista[hidden] { display: none; }
  .pi-cosa, .pi-persona { all: unset; box-sizing: border-box; cursor: pointer; position: relative; overflow: hidden; min-height: 52px; min-width: 0; padding: 7px 10px; border: 1.5px solid var(--inchiostro-3); border-radius: 6px; background: var(--carta); color: var(--inchiostro); touch-action: manipulation; }
  .pi-cosa { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 8px; align-items: center; font-size: 14px; line-height: 1.25; }
  .pi-cosa > span:first-child { font-size: 21px; } .pi-cosa small { display: block; font-size: 12px; color: var(--forse); }
  .pi-cosa[data-stato="fatto"] { border-color: var(--si); color: var(--inchiostro-2); } .pi-cosa[data-stato="fatto"] small { color: var(--si); }
  .pi-cosa[data-stato="ora"] { border-color: var(--forse); }
  .pi-persona { display: grid; align-content: center; gap: 1px; }
  .pi-persona b { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--inchiostro-2); }
  .pi-persona .pi-dice { font-size: 14px; line-height: 1.25; }
  .pi-pallino { width: 11px; height: 11px; border-radius: 50%; border: 1px solid var(--fondo); }
  .pi-pallino[data-n="0"] { background: #f2efe8; } .pi-pallino[data-n="1"] { background: #ff8f7f; } .pi-pallino[data-n="2"] { background: #f0c252; } .pi-pallino[data-n="3"] { background: #9fd3c7; }
  .pi-pallino[data-n="4"] { background: #c9b6e4; } .pi-pallino[data-n="5"] { background: #f7b7a3; } .pi-pallino[data-n="6"] { background: #a9c7ee; } .pi-pallino[data-n="7"] { background: #d8e08a; }
  .pi-persona[data-stato="idea"] { background: var(--inchiostro); color: var(--fondo); border-color: var(--inchiostro); font-weight: 700; } .pi-persona[data-stato="idea"] b { color: var(--fondo); }
  .pi-persona[data-stato="pericolo"] { border-color: var(--accento); }
  .pi-persona[data-stato="ok"] { border-color: var(--si); } .pi-persona[data-stato="ok"], .pi-persona[data-stato="via"], .pi-persona[data-stato="salvagente"] { cursor: default; color: var(--inchiostro-2); }
  .pi-persona[data-stato="salvagente"] { border-style: dashed; }
  .pi-tempo { position: absolute; left: 0; bottom: 0; height: 5px; width: 0; background: var(--accento); }
  .pi-cosa:focus-visible, .pi-persona:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  #pi-scheda { position: absolute; inset: 0; z-index: 20; display: grid; place-items: start center; padding: 14px; background: color-mix(in srgb, var(--fondo) 82%, transparent); border-radius: 8px; }
  #pi-scheda[hidden] { display: none; }
  #pi-scheda > div { max-width: 460px; padding: 18px 20px; border: 1.5px solid var(--inchiostro-3); border-radius: 8px; background: var(--fondo); }
  #pi-scheda h3 { margin: 0 0 8px; font-family: var(--titoli); font-size: 28px; line-height: 1.05; } #pi-scheda p, #pi-scheda li { font-size: 15px; line-height: 1.45; color: var(--inchiostro-2); } #pi-scheda ol { padding-left: 20px; margin: 8px 0 14px; }
  .pi-occhiello { margin: 0 0 6px; font-family: var(--cifre); font-size: 12px; letter-spacing: .06em; text-transform: uppercase; } .pi-rossa { color: var(--accento) !important; font-weight: 700; }
  .pi-sotto { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin-top: 8px; } .pi-sotto small { color: var(--inchiostro-3); font-size: 13px; }
  .pi-calma { display: flex; gap: 8px; align-items: center; min-height: 44px; font-size: 15px; } .pi-calma input { width: 20px; height: 20px; }
  .regole-gioco h3, #fine h3 { font-family: var(--titoli); font-size: 22px; margin: 24px 0 6px; }
  @media (max-width: 780px) {
    .pi-tavolo { grid-template-columns: minmax(0, 1fr); gap: 8px; }
    .palco.palco-piena { padding: 6px; }
    #pi-gente { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    #pi-perche { font-size: 13.5px; }
  }
'''


def pagina():
    d = dati()
    p = d['punti']
    righe = [[(esc('Da fare' if r['verso'] == 'si' else 'Da non fare'), r['verso']), (esc(r['testo']), r['testo']), (f'<a href="{esc(r["fonte"]["url"])}" target="_blank" rel="noopener">{esc(r["fonte"]["titolo"])}</a>', r['fonte']['titolo'])] for r in d['regole']]
    t_regole = tabella('t-regole-piena', [('', 't'), ('La regola', 't'), ('Dove sta scritta', 't')], righe)
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span id="pi-vite" role="img" aria-label="{d["vite"]} salvagenti"></span><span id="fase"></span><span id="serie"></span><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito sr-only" id="esito" aria-live="polite"></p>
    <div class="palco palco-piena">
      <div class="pi-tavolo" hidden>
        <div class="pi-vista">
          <p class="pi-fiume"><span>Il fiume</span><span id="pi-acqua" aria-hidden="true"><i></i></span></p>
          <div class="pi-scena" id="pi-scena"></div>
          <p id="pi-perche"></p>
        </div>
        <div>
          <div class="pi-lista" id="pi-prep" role="group" aria-label="Preparativi"></div>
          <div class="pi-lista" id="pi-gente" role="group" aria-label="Le persone" hidden></div>
          <p class="pi-sotto"><button type="button" class="btn" id="pi-pausa">Pausa</button><small>Tasti da 1 a 8, P per la pausa.</small></p>
        </div>
        <div id="pi-scheda" role="dialog" aria-label="Il gioco è fermo" hidden></div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Allerta: la piena</h2>
        <p>Un quartiere sulle due rive di un fiume. Prima il tempo di pace, poi l'acqua che sale. Le cose si ricomprano, le persone no.</p>
        <ol>
          <li><b>Preparati</b>: hai {d["pace"]:.0f} secondi, tocca le cose da fare finché il fiume è basso.</li>
          <li><b>Ascolta i vicini</b>: quando uno ha un'idea sbagliata, toccalo prima che parta. Se l'idea è giusta, lasciala fare.</li>
          <li><b>Fai salire</b> chi è al piano terra, prima che l'acqua entri in casa.</li>
          <li>Se qualcuno resta nell'acqua il Polpo lo ripesca, ma ha solo <b>{d["vite"]} salvagenti</b>.</li>
        </ol>
        <label class="pi-calma"><input type="checkbox" id="pi-calma"> Più tempo per decidere</label>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>Due minuti a partita. La sfida del giorno è la stessa per tutti, oggi. Ci sono anche terremoto, frana e incendio, in <a href="../allerta/">Allerta: cosa fai adesso?</a></small></div>
        <div id="premi"></div>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Fine della piena</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <div id="pi-da"></div>
        <div id="pi-bene"></div>
        <p>E dove abiti tu? Guarda <a href="../../rischi/">i rischi del tuo Comune</a>.</p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">Le regole vere</div>
    <h2 id="t-regole">Cosa fare quando sale l'acqua</h2>
    <p>Sono le indicazioni della Protezione Civile, lette il {data_it(d["letto"])}. In un'emergenza vera vale quello che dicono le autorità del posto.</p>
    {t_regole}
    <h3>Cosa è inventato</h3>
    <ol class="lista">
      <li>Il quartiere, il fiume e le persone non esistono.</li>
      <li><b>L'acqua del gioco non è una previsione.</b> Sale sempre allo stesso modo e arriva prima dove la pianta è più bassa. Una piena vera può essere più veloce, più alta e arrivare da dove non te l'aspetti: non usare il gioco per capire se casa tua è al sicuro.</li>
      <li>I punti: {p["fermata"]} per ogni idea sbagliata fermata, {p["buona"]} per ogni idea giusta lasciata fare, {p["salvo"]} per ogni persona all'asciutto alla fine e {p["tutti"]} in più se ci sono tutte e {d["persone"]}. Un salvagente ne costa {-p["soccorso"]}.</li>
      <li>I nomi sono presi a caso, le idee anche: nessuno è più sbadato di un altro.</li>
    </ol>
    <p class="nota">Il disegno lo fa <a href="https://phaser.io/" target="_blank" rel="noopener">Phaser</a>, un motore per giochi a codice aperto (licenza MIT), che sta dentro questo sito e non chiama nessuno. Il gioco resta nel tuo browser.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sull\'alluvione: il fiume sale, otto vicini hanno un\'idea a testa e tu decidi chi fermare. Con le regole della Protezione Civile.',
                   'Gioca con il Polpo · braccio 8, Si prende cura dei luoghi', TITOLO, SOMMARIO, corpo, braccio=BRACCIO,
                   script='<script src="../polpopoli/vendor/phaser.min.js" defer></script>\n<script type="module" src="web/gioco.js"></script>')


if __name__ == '__main__':
    testo = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/piena/index.html scritto ({len(testo) // 1024} KB)')
