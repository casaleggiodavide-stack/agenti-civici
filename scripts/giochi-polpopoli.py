#!/usr/bin/env python3
"""Polpopoli: la pagina del gioco giochi/polpopoli/index.html.

Il paese disegnato di «Sindaco per un mandato»: stessi conti e stesse regole (giochi/sindaco/src/regole.js), più una pianta
con quattro quartieri e un semestre per ogni giorno vero. Le regole del paese stanno in giochi/polpopoli/src/paese.js;
il disegno lo fa il motore Phaser, che sta nel repository (giochi/polpopoli/vendor/, licenza MIT) e non chiama nessuno.
Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo).

Uso: python3 -I -B scripts/giochi-polpopoli.py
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
cornice = _giochi.cornice
esc = lambda t: html.escape(str(t), quote=True)

CARTELLA = os.path.join(REPO, 'giochi', 'polpopoli')
TITOLO = 'Polpopoli'
BRACCIO = 4
SOMMARIO = 'Un paese disegnato che governi un semestre al giorno: quattro quartieri, due richieste per volta e le regole vere dei bilanci. Torni domani e lo trovi cambiato.'


def dati():
    codice = ("import * as P from './giochi/polpopoli/src/paese.js';"
              'console.log(JSON.stringify({ quartieri: P.QUARTIERI, turni: P.TURNI, subito: P.SUBITO, per: P.PER_QUARTIERE, finale: P.FINALE_QUARTIERI, soglia: P.EQUILIBRIO,'
              ' titoli: P.TITOLI, medaglie: P.MEDAGLIE }))')
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', codice], cwd=REPO, capture_output=True, text=True, check=True).stdout)


CSS = '''
  .palco.palco-paese { padding: 12px; touch-action: manipulation; overflow: visible; user-select: auto; -webkit-user-select: auto; }
  .palco-paese .velo { position: relative; inset: auto; background: none; padding: 6px 0; display: block; }
  .palco-paese .velo[hidden], .tavolo-paese[hidden] { display: none; }
  .palco-paese .velo-box { max-width: 640px; margin-inline: auto; }
  .pp-testa h3 { margin: 0; font-family: var(--titoli); font-size: clamp(24px, 3.6vw, 32px); line-height: 1.05; color: var(--inchiostro); }
  .pp-testa p { margin: 2px 0 8px; font-size: 14px; color: var(--inchiostro-2); }
  .pp-scena { border: 1px solid var(--riga); border-radius: 8px; background: #101724; overflow: hidden; min-height: 120px; }
  .pp-scena canvas { display: block; margin-inline: auto; }
  .pp-trascina { margin: 4px 0 0; font-size: 12.5px; color: var(--inchiostro-3); text-align: center; } .pp-trascina[hidden] { display: none; }
  .pp-barre { list-style: none; padding: 0 !important; margin: 10px 0 0; display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px !important; }
  .pp-barre li { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 0 6px; padding: 6px 8px 9px; border: 1px solid var(--riga); border-radius: 6px; background: var(--carta); font-size: 12.5px !important; overflow: hidden; }
  .pp-barre li span { color: var(--inchiostro-2); overflow-wrap: anywhere; }
  .pp-barre li b { font-family: var(--titoli); font-size: 20px; color: var(--inchiostro); font-variant-numeric: tabular-nums; }
  .pp-barre li small { grid-column: 1 / -1; font-size: 11.5px; color: var(--inchiostro-3); }
  .pp-barre li i { position: absolute; left: 0; bottom: 0; height: 3px; background: var(--si); }
  .pp-barre li[data-tono="forse"] i { background: var(--forse); } .pp-barre li[data-tono="no"] i { background: var(--accento); }
  .pp-barre li[data-tono="no"] b { color: var(--accento); }
  .pp-etichetta { margin: 12px 0 0; font-family: var(--cifre); font-size: 12px; letter-spacing: .05em; text-transform: uppercase; color: var(--inchiostro-3); }
  .pp-borse { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin-top: 10px; }
  .pp-borse div { padding: 6px 8px; border: 1px dashed var(--riga); border-radius: 6px; font-size: 12.5px; color: var(--inchiostro-2); display: grid; }
  .pp-borse b { font-family: var(--cifre); font-size: 13.5px; color: var(--inchiostro); overflow-wrap: anywhere; }
  #pp-prev { margin: 6px 0 0; font-size: 13px; color: var(--inchiostro-2); }
  .gazzetta { margin: 10px 0 0; padding: 0 !important; list-style: none; display: grid !important; gap: 4px !important; font-size: 14px; line-height: 1.4; color: var(--inchiostro-2); }
  .gazzetta li { display: grid; grid-template-columns: 16px minmax(0, 1fr); gap: 4px; font-size: 14px !important; }
  .gazzetta small { color: var(--inchiostro-3); font-size: 12px; }
  .n-segno { font-family: var(--cifre); font-weight: 700; text-align: center; color: var(--inchiostro-3); }
  li[data-tono="si"] > .n-segno { color: var(--si); } li[data-tono="no"] > .n-segno { color: var(--accento); }
  #pp-carte { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0; }
  #pp-carte[hidden] { display: none; }
  .richiesta { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 12px; background: var(--carta); border: 1.5px solid var(--riga); border-radius: 8px; }
  .richiesta:not([data-scelta=""]) { border-color: var(--inchiostro-3); }
  .richiesta p { margin: 0; }
  .r-testa { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 10px; align-items: start; }
  .r-emoji { font-size: 30px; line-height: 1.1; }
  .richiesta h3 { margin: 0; font-family: var(--titoli); font-size: 18px; line-height: 1.15; color: var(--inchiostro); overflow-wrap: anywhere; }
  .r-tipo { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px !important; }
  .r-chip { font-size: 12px; padding: 1px 8px; border: 1px solid var(--inchiostro-3); border-radius: 999px; color: var(--inchiostro-2); }
  .r-forte { border-color: var(--forse); color: var(--forse); font-weight: 700; }
  .r-luogo { border-color: var(--accento); color: var(--inchiostro); }
  .r-costo b { font-family: var(--titoli); font-size: 22px; color: var(--inchiostro); } .r-costo small { font-size: 12.5px; color: var(--inchiostro-2); }
  .r-testo { font-size: 14.5px; line-height: 1.4; color: var(--inchiostro-2); }
  .r-effetti { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 13px; color: var(--inchiostro-2); }
  .eff > span:first-child { color: var(--si); font-size: 10px; } .eff-no { color: var(--accento); } .eff-serve { color: var(--inchiostro); font-weight: 700; }
  .r-tasti { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin-top: auto; }
  .tasto { all: unset; box-sizing: border-box; cursor: pointer; display: grid; justify-items: center; align-content: center; gap: 1px; min-height: 52px; min-width: 0; padding: 4px 2px; border: 1.5px solid var(--inchiostro-3); border-radius: 6px; font-size: 12px; color: var(--inchiostro); background: var(--fondo); text-align: center; }
  .tasto[hidden] { display: none; }
  .tasto.chiuso { border-style: dashed; border-color: var(--riga); color: var(--inchiostro-3); }
  .tasto[aria-pressed="true"] { background: var(--inchiostro); color: var(--fondo); border-color: var(--inchiostro); font-weight: 700; }
  .tasto:focus-visible, .chip-q:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  .r-dove { padding: 8px 10px; border: 1.5px solid var(--accento); border-radius: 6px; }
  .r-dove[hidden] { display: none; }
  .r-dove p { font-size: 13.5px; font-weight: 700; color: var(--inchiostro); margin: 0 0 6px !important; } .r-dove small { font-weight: 400; color: var(--inchiostro-3); }
  .r-dove div { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
  .chip-q { all: unset; box-sizing: border-box; cursor: pointer; display: flex; justify-content: space-between; gap: 6px; align-items: baseline; min-height: 44px; padding: 6px 10px; border: 1.5px solid var(--inchiostro-3); border-radius: 6px; font-size: 13.5px; color: var(--inchiostro); background: var(--fondo); }
  .chip-q b { font-family: var(--cifre); font-size: 12px; color: var(--inchiostro-3); }
  .chip-q[aria-pressed="true"] { background: var(--accento); color: var(--sul-accento); border-color: var(--accento); font-weight: 700; } .chip-q[aria-pressed="true"] b { color: inherit; }
  .r-regola { font-size: 13.5px; line-height: 1.4; padding: 8px 10px; border: 1px solid var(--riga); border-radius: 6px; color: var(--inchiostro); }
  .r-regola[data-tono="no"] { border-color: var(--accento); } .r-regola[data-tono="forse"] { border-color: var(--forse); }
  .chiudi-riga { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; } .chiudi-riga[hidden] { display: none; }
  #pp-chiudi { min-height: 48px; } #pp-chiudi[aria-disabled="true"] { background: transparent !important; border: 1.5px dashed var(--inchiostro-3) !important; color: var(--inchiostro-2) !important; }
  .chiudi-riga small { font-size: 13px; color: var(--inchiostro-3); }
  #pp-domani { margin: 14px 0; padding: 14px; border: 1.5px solid var(--riga); border-radius: 8px; background: var(--carta); }
  #pp-domani[hidden] { display: none; }
  #pp-domani h3 { margin: 0 0 6px; font-family: var(--titoli); font-size: 22px; } #pp-domani p { margin: 0 0 8px; font-size: 14.5px; color: var(--inchiostro-2); }
  #pp-domani .btn { margin: 4px 6px 0 0; }
  #pp-stato { font-weight: 700; color: var(--inchiostro); }
  .pp-codice { margin-top: 14px; font-size: 13.5px; } .pp-codice summary { cursor: pointer; color: var(--inchiostro-2); }
  .pp-codice textarea { width: 100%; min-height: 84px; margin: 8px 0; font-family: var(--cifre); font-size: 12px; background: var(--fondo); color: var(--inchiostro); border: 1px solid var(--riga); border-radius: 6px; padding: 8px; box-sizing: border-box; }
  .regole-gioco h3 { font-family: var(--titoli); font-size: 22px; margin: 28px 0 6px; }
  @media (max-width: 780px) {
    #pp-carte { grid-template-columns: minmax(0, 1fr); }
    .pp-barre, .pp-borse { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .palco.palco-paese { padding: 8px 6px; }
  }
'''


def pagina():
    d = dati()
    q = d['quartieri']
    nomi = ', '.join(v['nome'] for v in q.values())
    borse = ''.join(f'<div><span><span aria-hidden="true">{e}</span> {n}</span><b id="pp-b-{k}"></b></div>' for k, e, n in (('c', '💶', 'Corrente'), ('i', '🏗️', 'Opere'), ('m', '🏦', 'Mutuo'), ('a', '🐖', 'Avanzo')))
    quartieri = ''.join(f'<li><b>{esc(v["nome"])}</b>: {esc(v["dove"])}.</li>' for v in q.values())
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Semestre <b id="numero">1 / {d["turni"]}</b></span><span id="fase"></span><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito sr-only" id="esito" aria-live="polite"></p>
    <div class="palco palco-paese">
      <div class="tavolo-paese" hidden>
        <div class="pp-testa"><h3 id="pp-nome"></h3><p id="pp-sotto"></p></div>
        <div class="pp-scena" id="pp-scena"></div>
        <p class="pp-trascina" id="pp-trascina" hidden>↔ Trascina di lato per vedere tutto il paese.</p>
        <p class="sr-only" id="pp-racconto"></p>
        <p class="pp-etichetta">I quartieri: quanto sono curati</p>
        <ul class="pp-barre" id="pp-quartieri"></ul>
        <p class="pp-etichetta">Il Comune</p>
        <ul class="pp-barre" id="pp-ind"></ul>
        <div class="pp-borse" role="group" aria-label="Le borse">{borse}</div>
        <p id="pp-prev"></p>
        <ul class="gazzetta" id="pp-notizie" aria-label="Cosa è successo"></ul>
        <div id="pp-carte"></div>
        <div class="chiudi-riga"><button type="button" class="btn btn-primario" id="pp-chiudi">Chiudi il semestre</button><small>Puoi cambiare idea finché non chiudi.</small></div>
        <div id="pp-domani" hidden></div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Polpopoli</h2>
        <p>Un paese che non esiste, con le regole dei Comuni che esistono. Lo governi <b>un semestre al giorno</b>: due minuti, due richieste, e il paese cambia sotto i tuoi occhi.</p>
        <ol>
          <li>Per ogni richiesta scegli <b>con quali soldi</b> pagarla, oppure «Non ora». Le borse vietate dalla legge ti dicono perché.</li>
          <li>Alcune richieste chiedono <b>dove</b>: scegli il quartiere, anche toccandolo sulla mappa. Un quartiere di cui non ti occupi si spegne.</li>
          <li>Il primo giorno giochi il primo anno. Poi <b>un semestre al giorno</b>: se ne salti uno, ti aspetta.</li>
          <li>Dopo {d["turni"]} semestri il mandato finisce. Il prossimo riparte dal paese che hai lasciato.</li>
        </ol>
        <p id="pp-stato"></p>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Fonda il paese</button><button type="button" class="btn" id="pp-ricomincia" hidden>Ricomincia da capo</button><small>Il paese resta su questo dispositivo: non parte niente. Preferisci le carte senza la mappa? C'è <a href="../sindaco/">Sindaco per un mandato</a>.</small></div>
        <details class="pp-codice"><summary>Portare il paese su un altro dispositivo</summary>
          <p id="pp-codice-nota">Il paese sta in un codice: lo copi qui e lo incolli là.</p>
          <button type="button" class="btn" id="pp-codice-mostra">Mostra il codice</button>
          <textarea id="pp-codice" aria-label="Il codice del paese" hidden spellcheck="false"></textarea>
          <button type="button" class="btn" id="pp-codice-usa" hidden>Usa questo codice</button>
        </details>
        <div id="premi"></div>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Fine del mandato</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <ul class="pp-barre" id="pp-fine-q"></ul>
        <p id="pp-fine-passati"></p>
        <button type="button" class="btn btn-primario" id="nuovo-mandato">Nuovo mandato nello stesso paese</button><button type="button" class="btn" id="condividi">Racconta com'è andata</button>
        <p><small>Le opere finite restano. I conti ripartono da un bilancio nuovo, e i quartieri da dove li hai lasciati, un po' più vicini alla media.</small></p>
        <p><small>E il tuo Comune vero? Guarda <a href="../../bilancio-comune/">il bilancio del tuo Comune</a> e <a href="../../progetti-comune/">i progetti pubblici del tuo Comune</a>.</small></p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">Come funziona</div>
    <h2 id="t-regole">Cosa è vero e cosa è inventato</h2>
    <h3>Vero</h3>
    <p>I conti sono quelli di <a href="../sindaco/">Sindaco per un mandato</a>: le borse, i mutui solo per le opere, l'avanzo che non paga le spese di ogni anno, il pareggio di bilancio, il dissesto. Le regole e le norme da cui vengono sono <a href="../sindaco/#t-regole">in quella pagina</a>, una per una.</p>
    <h3>Inventato</h3>
    <ol class="lista">
      <li>Il paese, i suoi abitanti e i quattro quartieri ({esc(nomi)}) non esistono.</li>
      {quartieri}
      <li>La «cura» di un quartiere è un numero del gioco, da 0 a 100: sale quando ci paghi qualcosa, scende da sola a ogni semestre. Non misura niente di vero.</li>
      <li>I punti: quelli dei conti, come in Sindaco, più {d["per"]} a semestre per ogni quartiere con la cura almeno a {d["soglia"]}. A fine mandato conta il quartiere messo peggio: {d["finale"]} punti per ogni punto della sua cura.</li>
      <li>Il tempo: {d["subito"]} semestri il primo giorno, poi uno per ogni giorno che passa. In classe o per provare, aggiungi <code>#subito</code> all'indirizzo: si gioca tutto di fila.</li>
    </ol>
    <h3>Dove sta il paese</h3>
    <p>Nel tuo browser, e basta: il gioco salva solo le mosse. Non c'è un server e non parte nessun dato. Il disegno lo fa <a href="https://phaser.io/" target="_blank" rel="noopener">Phaser</a>, un motore per giochi a codice aperto (licenza MIT), che sta dentro questo sito e non chiama nessuno.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco di strategia a puntate: un paese disegnato da governare un semestre al giorno, con quattro quartieri e le regole vere dei bilanci dei Comuni.',
                   'Gioca con il Polpo · braccio 5, Legge i conti del Comune', TITOLO, SOMMARIO, corpo, braccio=BRACCIO,
                   script='<script src="vendor/phaser.min.js" defer></script>\n<script type="module" src="web/gioco.js"></script>')


if __name__ == '__main__':
    testo = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/polpopoli/index.html scritto ({len(testo) // 1024} KB)')
