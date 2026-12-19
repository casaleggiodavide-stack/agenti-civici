#!/usr/bin/env python3
"""Controcorrente: la pagina del gioco giochi/controcorrente/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo) e le curiosità con le fonti
di giochi/controcorrente/src/fatti.js, che è l'unico posto dove stanno i testi: qui si leggono con node.

Uso: python3 -I -B scripts/giochi-controcorrente.py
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

CARTELLA = os.path.join(REPO, 'giochi', 'controcorrente')
TITOLO = 'Controcorrente'
SOMMARIO = 'Risali un fiume a bracciate, dalla foce alla sorgente: raccogli rifiuti con otto braccia, schiva gli scarichi e porta i pesci oltre le briglie.'
BRACCIO = 7

# Le classi dello stato ecologico dei corpi idrici fluviali: ISPRA, Rapporto 427/2026, tabella 4.5, riga RW (fiumi)
STATO_FIUMI = [('Elevato', 304), ('Buono', 2669), ('Sufficiente', 2015), ('Scarso', 1007), ('Cattivo', 215), ('Sconosciuto', 666)]
TOTALE_FIUMI = 6876

CSS = '''
  :root { --cc-acqua: #17283F; }
  .palco-cc { touch-action: auto; min-height: 380px; }
  .palco-cc canvas { touch-action: none; cursor: crosshair; }
  .palco-cc[data-velo="1"] canvas { position: absolute; inset: 0; pointer-events: none; }
  .palco-cc[data-velo="1"] .velo-lungo { position: relative; inset: auto; overflow: visible; min-height: 460px; }
  .velo-lungo, .velo-carta { z-index: 2; }
  .velo-carta { background: color-mix(in srgb, var(--fondo) 62%, transparent); padding: 12px; }
  .carta-fiume { max-width: 460px; padding: 18px 20px 20px; background: var(--carta); border: 1px solid var(--riga); border-radius: 10px; }
  .carta-fiume h2 { font-size: clamp(24px, 4vw, 32px); }
  .carta-fiume p { margin: 0 0 10px; }
  .carta-fiume .tema { font-family: var(--cifre); font-size: 12px; letter-spacing: .04em; color: var(--forse); }
  .carta-fiume .poi { color: var(--inchiostro); font-weight: 600; }
  .carta-fiume .fonti-carta { font-size: 13px; }
  .percorso { list-style: none; display: grid; grid-template-columns: 1600fr 1800fr 2250fr 2250fr 2250fr; gap: 4px; margin: 2px 0 6px; padding: 0; }
  .percorso li { --q: 0%; position: relative; padding-top: 9px; font-family: var(--cifre); font-size: 11px; color: var(--inchiostro-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .percorso li::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 5px; border-radius: 3px; background: linear-gradient(90deg, var(--accento) var(--q), var(--riga) var(--q)); }
  .percorso li[aria-current] { color: var(--inchiostro); font-weight: 600; }
  .barra-cc { align-items: center; }
  .gioco .barra-cc #serie { min-width: 12ch; }
  .gioco .barra-cc + .percorso + .esito { min-height: 0; height: 2.7em; }
  #t-stato th:nth-child(n+2) button { text-align: right; padding-right: 14px; }
  .barra-cc .suono { min-height: 44px; min-width: 44px; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; padding: 2px 12px; }
  .barra-cc .comandi { display: inline-flex; gap: 6px; }
  .velo-box .btn { min-height: 44px; }
  .legenda { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr)); gap: 8px 18px; padding: 0; margin: 12px 0; list-style: none; color: var(--inchiostro-2); }
  .legenda b { color: var(--inchiostro); }
  .regole-gioco td.n { text-align: right; font-family: var(--cifre); white-space: nowrap; padding-right: 14px; }
  .fatti { list-style: none; padding: 0; display: grid; gap: 14px; }
  .fatti li { padding: 14px 16px; border: 1px solid var(--riga); border-radius: 8px; }
  .fatti h3 { margin: 0 0 4px; font-size: 20px; }
  .fatti p { margin: 0 0 6px; }
  .fatti small { color: var(--inchiostro-3); }
  .fatti small a { color: var(--inchiostro-2); }
  @media (max-width: 560px) { .barra-cc { display: grid; grid-template-columns: 1.1fr 1fr 1fr 1fr; gap: 2px 8px; align-items: end; } .barra-cc > span { font-size: 12px; } .barra-cc b { display: block; font-size: 20px; line-height: 1.1; } .barra-cc #vite { font-size: 17px; letter-spacing: 1px; } .barra-cc #serie { grid-column: 1 / 3; align-self: center; white-space: nowrap; } .barra-cc .comandi { grid-column: 3 / 5; justify-self: end; } .barra-cc .suono { padding: 2px 10px; white-space: nowrap; } .carta-fiume { padding: 14px 14px 16px; } .percorso li { font-size: 10px; } }
'''


def fatti():
    js = "import('./src/fatti.js').then((f) => console.log(JSON.stringify({ FATTI: f.FATTI, FONTI: f.FONTI, CONTROLLATO: f.CONTROLLATO })))"
    return json.loads(subprocess.run(['node', '-e', js], cwd=CARTELLA, capture_output=True, text=True, check=True).stdout)


def it(n):
    return f'{n:,}'.replace(',', '.')


def pagina():
    d = fatti()
    fonti = d['FONTI']
    link = lambda k: f'<a href="{esc(fonti[k]["url"])}" target="_blank" rel="noopener">{esc(fonti[k]["titolo"])}</a>'
    elenco = ''.join(f'<li><h3>{esc(f["titolo"])}</h3><p>{esc(f["testo"])}</p><small>Fonti: {"; ".join(link(k) for k in f["fonti"])}.</small></li>' for f in d['FATTI'])
    assert sum(n for _, n in STATO_FIUMI) == TOTALE_FIUMI
    righe = [[(nome, i), (it(n), n), (f'{100 * n / TOTALE_FIUMI:.1f}%'.replace('.', ','), n)] for i, (nome, n) in enumerate(STATO_FIUMI)]
    t_stato = tabella('t-stato', [('Stato ecologico', 'n'), ('Tratti di fiume', 'n'), ('Quota', 'n')], righe).replace('<td class="n" data-v="0">Elevato', '<td data-v="0">Elevato')
    for i, (nome, _) in enumerate(STATO_FIUMI):
        t_stato = t_stato.replace(f'<td class="n" data-v="{i}">{nome}', f'<td data-v="{i}">{nome}')
    percorso = ''.join(f'<li>{t}</li>' for t in ('Foce', 'Pianura', 'Città', 'Collina', 'Montagna'))
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco barra-cc"><span>Punti <b id="punti">0</b></span><span>Luce <b id="tempo">210</b></span><span id="vite" role="img" aria-label="3 vite su 3">♥♥♥</span><span>Braccia <b id="carico">0/8</b></span><span id="serie"></span><span class="comandi"><button type="button" class="suono" id="pausa">Pausa</button><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></span></div>
    <ol class="percorso" id="percorso" aria-label="Il percorso">{percorso}</ol>
    <p class="esito" id="esito" aria-live="polite"></p>
    <div class="palco palco-cc" data-velo="1">
      <canvas id="tela" tabindex="0" role="application" aria-label="Il fiume visto dall'alto, con la sorgente in alto. Frecce o W A S D per una bracciata in quella direzione, spazio per una bracciata in avanti, P per la pausa. I messaggi sopra il gioco raccontano quello che succede."></canvas>
      <div class="velo velo-lungo" id="apertura"><div class="velo-box">
        <h2>Controcorrente</h2>
        <p>Il Polpo risale un fiume, dalla foce alla sorgente, prima che faccia buio.</p>
        <ol>
          <li><b>Ogni tocco è una bracciata</b> verso quel punto. Se tocchi quando l'anello intorno al Polpo diventa d'oro, vai più forte.</li>
          <li><b>Raccogli i rifiuti</b>: hai otto braccia. Lasciali nelle <b>ceste verdi</b> sulle rive: più ne porti insieme, più valgono.</li>
          <li><b>Evita</b> l'acqua degli scarichi, che toglie una vita, e le reti, che ti bloccano. Il triangolo avvisa prima che uno scarico riparta.</li>
          <li><b>Guida i pesci</b>: ti seguono fino alla scala accanto alla briglia.</li>
        </ol>
        <p><small>Con la tastiera: frecce o W A S D, anche due insieme; spazio in avanti; P mette in pausa. Se tieni premuto, il Polpo continua da solo.</small></p>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è lo stesso fiume per tutti, oggi: confrontati con chi vuoi.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo velo-carta" id="carta" hidden><div class="velo-box carta-fiume" role="dialog" aria-labelledby="carta-titolo">
        <p class="tema" id="carta-tema"></p>
        <h2 id="carta-titolo"></h2>
        <p id="carta-testo"></p>
        <p class="fonti-carta" id="carta-fonti"></p>
        <p class="poi" id="carta-poi"></p>
        <button type="button" class="btn btn-primario" id="riparti">Riparti</button>
      </div></div>
      <div class="velo velo-lungo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Fine della risalita</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <div id="fine-classifica" class="classifica" hidden></div>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <p><b>Cosa ti ha fermato</b></p>
        <ul id="fine-errori"></ul>
        <p id="fine-fatto"></p>
        <p><small>Nel tuo fiume c'è qualcosa che non va? <a href="../../segnalazioni/">Prepara la segnalazione con il Polpo</a> oppure guarda <a href="https://www.fiumipuliti.it/" target="_blank" rel="noopener">Fiumi Puliti</a>, dove i cittadini misurano la qualità dell'acqua.</small></p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">I dati del gioco</div>
    <h2 id="t-regole">Cosa c'è di vero in questo fiume</h2>
    <p>Il fiume è inventato e cambia a ogni partita. Le curiosità fra un tratto e l'altro sono vere: ognuna ha la sua fonte, letta il {esc(d["CONTROLLATO"])}.</p>
    <ul class="fatti">{elenco}</ul>
    <h3>Come stanno i fiumi italiani</h3>
    <p>Stato o potenziale ecologico dei {it(TOTALE_FIUMI)} corpi idrici fluviali italiani, cioè i tratti in cui sono divisi i fiumi per controllarli. Monitoraggio 2016-2021. Fonte: {link('ispra')}.</p>
    {t_stato}
    <p class="nota">Tocca i titoli delle colonne per ordinare.</p>
    <h3>Come si contano i punti</h3>
    <ul class="legenda">
      <li><b>Rifiuti</b>: 10 punti per ogni braccio, più un premio che cresce con il carico. Con otto braccia piene, altri 40. Un copertone occupa due braccia.</li>
      <li><b>Serie</b>: dopo 12 rifiuti di fila senza incidenti le consegne valgono una volta e mezza, dopo 30 il doppio.</li>
      <li><b>Pesci</b>: 25 punti ciascuno oltre la briglia, altri 25 se passa tutto il banco.</li>
      <li><b>Strada</b>: 50 punti a tratto. Alla sorgente 150, più 50 per ogni vita e 2 per ogni secondo di luce rimasto.</li>
    </ul>
    <p class="nota">La corrente è più debole vicino alle rive. Se trovi uno scarico, una rete o rifiuti in un fiume vero, non toccare niente: annota luogo e ora e <a href="../../segnalazioni/">segnala</a>. Se c'è un pericolo adesso, chiama il 112.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sui fiumi: risali la corrente con il Polpo civico, raccogli i rifiuti, evita gli scarichi e aiuta i pesci a superare le briglie. Con curiosità vere e fonti.',
                   'Gioca con il Polpo · braccio 8, Si prende cura dei luoghi', TITOLO,
                   'Dalla foce alla sorgente, a bracciate: otto braccia per i rifiuti, una scala per i pesci, e la corrente che ti riporta indietro.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>')


if __name__ == '__main__':
    testo = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print('giochi/controcorrente/index.html scritto')
