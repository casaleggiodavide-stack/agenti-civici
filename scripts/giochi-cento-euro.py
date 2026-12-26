#!/usr/bin/env python3
"""Cento euro di tasse: la pagina del gioco giochi/cento-euro/index.html.

Usa la cornice e lo stile di scripts/giochi.py (importato com'è, senza modificarlo) e i dati di
giochi/cento-euro/src/dati.js, preparati da scripts/giochi-cento-euro-dati.py dalle tabelle aperte Eurostat.
Sotto il gioco: le regole dei numeri e le tabelle ordinabili con tutte le mani possibili.

Uso: python3 -I -B scripts/giochi-cento-euro.py
"""
import html
import importlib.util
import json
import os
import re

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('giochi', os.path.join(REPO, 'scripts', 'giochi.py'))
_giochi = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_giochi)
cornice, tabella = _giochi.cornice, _giochi.tabella
esc = lambda t: html.escape(str(t), quote=True)

CARTELLA = os.path.join(REPO, 'giochi', 'cento-euro')
TITOLO = 'Cento euro di tasse'
SOMMARIO = 'Cento monete e otto vasi: versa 100 € di spesa pubblica dove pensi che vadano, poi il Polpo svela i numeri veri. Con i dati Eurostat.'
BRACCIO = 4


def it(n, cifre=0):
    return f'{n:,.{cifre}f}'.replace(',', '§').replace('.', ',').replace('§', '.')


def data(iso):
    return '/'.join(reversed(iso.split('-')))


def leggi_dati():
    t = open(os.path.join(CARTELLA, 'src', 'dati.js'), encoding='utf-8').read()
    uno = lambda nome: json.loads(re.search(rf'^export const {nome} = (.*);$', t, re.M).group(1))
    lista = lambda nome: [json.loads(r.strip().rstrip(',')) for r in re.search(rf'^export const {nome} = \[\n(.*?)\n\];', t, re.M | re.S).group(1).split('\n')]
    italia = {int(a): json.loads(r) for a, r in re.findall(r'^  (\d{4}): (\{.*\}),$', t, re.M)}
    return uno('META'), lista('VOCI'), italia, uno('UE'), lista('PAESI'), lista('DETTAGLI')


CSS = '''
  .viaggi { margin: 14px 0 0; }
  .viaggi p { margin: 0 0 8px; }
  .viaggi small { display: block; margin-top: 8px; color: var(--inchiostro-3); }
  .viaggi-chip { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip-viaggio { font: inherit; font-weight: 600; min-height: 44px; padding: 8px 14px; border-radius: 999px; border: 1.5px solid var(--riga); background: var(--carta); color: var(--inchiostro); cursor: pointer; }
  .chip-viaggio[aria-checked="true"] { border-color: var(--accento); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accento) 22%, transparent); }
  .chip-viaggio:focus-visible { outline: 3px solid var(--accento); outline-offset: 2px; }
  .palco-cento { overflow: clip; touch-action: pan-y; padding: 12px; -webkit-touch-callout: none; }
  .palco-cento > .velo { position: relative; inset: auto; background: none; padding: 8px 6px; display: block; }
  .palco-cento > .velo[hidden], .tavolo-cento[hidden] { display: none; }
  .mano-testa h3 { margin: 0; font-family: var(--titoli); font-size: clamp(22px, 3.4vw, 30px); line-height: 1.1; color: var(--inchiostro); }
  .mano-testa p { margin: 4px 0 0; font-size: 14.5px; line-height: 1.4; color: var(--inchiostro-2); }
  #ce-legenda { color: var(--inchiostro-3); font-size: 13.5px; }
  .campo-cento { position: relative; margin-top: 8px; padding-top: 112px; }
  .campo-cento canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .scorta { position: absolute; top: 8px; left: calc(50% + 58px); display: flex; align-items: baseline; gap: 6px; color: var(--inchiostro); pointer-events: none; }
  .scorta b { font-family: var(--titoli); font-size: 42px; line-height: 1; font-variant-numeric: tabular-nums; }
  .scorta span { font-size: 14px; color: var(--inchiostro-2); }
  .vasi { position: relative; display: grid; grid-template-columns: repeat(var(--n, 8), minmax(0, 1fr)); gap: 10px 6px; max-width: calc(var(--n, 8) * 128px); margin: 0 auto; }
  .cella { display: grid; grid-template-rows: auto 32px auto auto; justify-items: stretch; min-width: 0; }
  .vaso { all: unset; box-sizing: border-box; position: relative; display: block; height: 252px; cursor: pointer; touch-action: none; border-radius: 10px; -webkit-tap-highlight-color: transparent; }
  .vaso:focus-visible, .togli:focus-visible { outline: 3px solid var(--accento); outline-offset: 1px; }
  .vaso[aria-disabled="true"] { cursor: default; }
  .punta { position: absolute; top: 0; left: 50%; width: 36px; height: 36px; margin-left: -18px; display: grid; place-items: center; font-size: 18px; border-radius: 50%; background: var(--carta); border: 2px solid var(--inchiostro-3); }
  .cella[data-attivo="1"] .punta { border-color: var(--accento); box-shadow: 0 0 0 3px color-mix(in srgb, var(--accento) 30%, transparent); }
  .nome { align-self: center; text-align: center; font-size: 12.5px; line-height: 1.2; font-weight: 600; color: var(--inchiostro); overflow-wrap: anywhere; hyphens: auto; }
  .tacca { text-align: center; font-family: var(--cifre); font-size: 11.5px; color: var(--inchiostro-2); }
  .togli { all: unset; box-sizing: border-box; display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; margin-top: 2px; cursor: pointer; touch-action: none; border: 1px solid var(--riga); border-radius: 10px; background: var(--carta); color: var(--inchiostro); }
  .togli b { font-family: var(--titoli); font-size: 22px; font-variant-numeric: tabular-nums; }
  .togli span { font-size: 20px; line-height: 1; color: var(--inchiostro-3); }
  .togli:disabled { cursor: default; border-color: transparent; background: none; }
  .togli:disabled span { display: none; }
  .cella[data-regalo="1"] .punta::after { content: "\\1F419"; position: absolute; right: -12px; top: -4px; font-size: 14px; }
  .cella[data-sorpresa="1"] .punta { background: var(--forse-tenue); border-color: var(--forse); }
  .bollo { position: absolute; left: 50%; bottom: 12px; width: 46px; height: 46px; margin-left: -23px; transform: rotate(-10deg); }
  .bollo[hidden], .ce-verd[hidden] { display: none; }
  .bollo .cera { fill: var(--accento); stroke: var(--fondo); stroke-width: 1.5; }
  .bollo .stella { stroke: var(--sul-accento); stroke-width: 3; stroke-linecap: round; }
  .ce-verd { position: absolute; left: 50%; top: 52px; translate: -50% 0; display: grid; justify-items: center; padding: 3px 7px; border-radius: 8px; border: 2px solid currentColor; background: var(--carta); white-space: nowrap; line-height: 1.15; color: var(--inchiostro-2); animation: ce-timbra .35s ease both; }
  @keyframes ce-timbra { from { transform: scale(.4); opacity: 0; } 70% { transform: scale(1.12); } }
  .ce-verd b { font-size: 15px; } .ce-verd i { font-style: normal; font-family: var(--cifre); font-size: 12px; color: var(--inchiostro-2); }
  .cella[data-esito="spaccato"] .ce-verd, .cella[data-esito="centrato"] .ce-verd { color: var(--si); }
  .cella[data-esito="vicino"] .ce-verd { color: var(--forse); }
  .cella[data-esito="lontano"] .ce-verd { color: var(--accento); }
  .palco-cento[data-fase="sigillo"] .cella:not([data-regalo="1"]) .vaso { box-shadow: inset 0 0 0 2px var(--forse); }
  .comandi-cento { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 12px; }
  .comandi-cento[hidden] { display: none; }
  .comandi-cento .btn { background: var(--carta); min-height: 48px; min-width: 220px; justify-content: center; font-variant-numeric: tabular-nums; }
  .comandi-cento .btn:disabled { opacity: .75; cursor: default; }
  .pausa-cento { position: absolute; inset: 0; z-index: 4; display: grid; place-content: center; justify-items: center; gap: 10px; background: color-mix(in srgb, var(--fondo) 90%, transparent); }
  .pausa-cento[hidden] { display: none; }
  .pausa-cento p { margin: 0; font-family: var(--titoli); font-size: 26px; color: var(--inchiostro); }
  .spiega-cento { margin-top: 12px; padding: 14px 16px; background: var(--carta); border: 1px solid var(--riga); border-radius: 8px; }
  .spiega-cento[hidden] { display: none; }
  .spiega-cento h3 { margin: 0 0 4px; font-family: var(--titoli); font-size: 22px; line-height: 1.15; color: var(--inchiostro); }
  .spiega-cento p { margin: 6px 0; font-size: 14.5px; line-height: 1.45; color: var(--inchiostro-2); }
  .spiega-cento .nota-mano { font-size: 12.5px; color: var(--inchiostro-3); }
  .tab-mano { width: 100%; border-collapse: collapse; font-size: 14px; }
  .tab-mano th, .tab-mano td { padding: 6px 4px; border-bottom: 1px solid var(--riga-tenue); text-align: left; vertical-align: baseline; color: var(--inchiostro-2); }
  .tab-mano tbody th { font-weight: 600; color: var(--inchiostro); }
  .tab-mano thead th { font-family: var(--cifre); font-size: 11.5px; font-weight: 400; color: var(--inchiostro-3); vertical-align: bottom; }
  .tab-mano .n { text-align: right; padding-left: 8px; font-variant-numeric: tabular-nums; }
  .tab-mano td.n { white-space: nowrap; }
  .tab-mano .seg { display: inline-block; width: 1.1em; text-align: center; }
  .seg[data-tono="si"] { color: var(--si); } .seg[data-tono="forse"] { color: var(--forse); } .seg[data-tono="no"] { color: var(--accento); }
  .regole-gioco td.n { text-align: right; font-family: var(--cifre); white-space: nowrap; }
  .regole-gioco td small { display: block; font-weight: 400; font-size: 13px; line-height: 1.35; color: var(--inchiostro-3); }
  #t-oggi th button, #t-dettagli th button { white-space: normal; } #t-oggi td:first-child { min-width: 200px; } #t-dettagli td:nth-child(2) { min-width: 190px; }
  .regole-gioco h3 { margin: 28px 0 6px; font-size: 20px; }
  .regole-gioco details { margin-top: 14px; } .regole-gioco details summary { cursor: pointer; font-weight: 600; color: var(--inchiostro); padding: 8px 0; }
  @media (max-width: 700px) {
    .palco-cento { padding: 8px 6px; }
    .vasi { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px 6px; }
    .vasi[data-n="5"], .vasi[data-n="6"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .vaso { height: clamp(112px, calc((100svh - 446px) / 2), 176px); }
    .lungo { display: none; }
    .barra-gioco { gap: 4px 8px; font-size: 12px; } .barra-gioco b { font-size: 19px; } #serie { display: none; }
    .mano-testa h3 { font-size: 20px; } .mano-testa p { font-size: 13px; margin-top: 1px; } #ce-legenda { font-size: 12.5px; }
    .cella { grid-template-rows: auto 28px auto auto; }
    .comandi-cento { margin-top: 8px; }
    .palco-cento:not([data-fase="versa"]) .comandi-cento, .comandi-cento:has(.btn-primario) { position: sticky; bottom: 6px; z-index: 3; }
    .punta { width: 32px; height: 32px; margin-left: -16px; font-size: 16px; }
    .nome { font-size: 11.5px; hyphens: manual; }
    .campo-cento { padding-top: 74px; margin-top: 0; }
    .scorta { left: calc(50% + 42px); top: 4px; } .scorta b { font-size: 32px; }
    .togli b { font-size: 19px; }
    .ce-verd { top: 48px; padding: 2px 5px; } .ce-verd b { font-size: 13.5px; } .ce-verd i { font-size: 11px; }
    .spiega-cento { padding: 12px 10px; }
    .tab-mano { font-size: 13px; } .tab-mano th, .tab-mano td { padding: 5px 2px; }
  }
  @media (prefers-reduced-motion: reduce) { .ce-verd { animation: none; } }
'''


def pagina():
    meta, voci, italia, ue, paesi, dettagli = leggi_dati()
    anno = meta['anno']
    oggi = italia[anno]
    su100 = lambda r, i: 100 * r['mln'][i] / sum(r['mln'])
    testa = lambda mln, pop: 1e6 * mln / pop

    righe = [[(f'{v["icona"]} {esc(v["nome"])} <small>{esc(v["dentro"])}. COFOG: {esc(" ".join(c.replace("-", "meno ") for c in v["cofog"]))}.</small>', v['nome']), (it(oggi['mln'][i]), oggi['mln'][i]),
              (it(su100(oggi, i), 1), round(su100(oggi, i), 3)), (it(su100(ue, i), 1), round(su100(ue, i), 3)),
              (it(testa(oggi['mln'][i], oggi['pop'])), round(testa(oggi['mln'][i], oggi['pop']))), (it(testa(ue['mln'][i], ue['pop'])), round(testa(ue['mln'][i], ue['pop'])))] for i, v in enumerate(voci)]
    t_oggi = tabella('t-oggi', [('Voce', 't'), (f'Italia {anno}, milioni di €', 'n'), ('Italia, su 100 €', 'n'), ('Media UE, su 100 €', 'n'), ('Italia, € a testa', 'n'), ('UE, € a testa', 'n')], righe, 1)

    col = [(esc(v['corto']), 'n') for v in voci]
    quote = lambda r: [(it(su100(r, i), 1), round(su100(r, i), 3)) for i in range(len(voci))]
    coda = lambda r: [(it(testa(r['totale'], r['pop'])), round(testa(r['totale'], r['pop'])))]
    t_anni = tabella('t-anni', [('Anno', 'n'), *col, ('Totale, € a testa', 'n')], [[(str(a), a), *quote(r), *coda(r)] for a, r in sorted(italia.items(), reverse=True)], 0)
    t_paesi = tabella('t-paesi', [('Paese', 't'), *col, ('Totale, € a testa', 'n')],
                      [[(esc(p['nome']) + (' <small>(provvisorio)</small>' if p.get('provvisorio') else ''), p['nome']), *quote(p), *coda(p)]
                       for p in sorted([*paesi, {'nome': 'Italia', **oggi}], key=lambda p: -su100(p, 0))], 1)
    r_det = []
    for d in dettagli:
        madre = next(v for v in voci if v['id'] == d['id'])
        for i, v in enumerate(d['voci']):
            a, b = 100 * d['mln'][i] / sum(d['mln']), 100 * d['ue'][i] / sum(d['ue'])
            r_det.append([(esc(madre['nome']), madre['nome']), (f'{v["icona"]} {esc(v["nome"])} <small>{esc(v["dentro"])}</small>', v['nome']), (it(d['mln'][i]), d['mln'][i]),
                          (it(a, 1), round(a, 3)), (it(b, 1), round(b, 3)), (it(testa(d['mln'][i], oggi['pop'])), round(testa(d['mln'][i], oggi['pop'])))])
    t_det = tabella('t-dettagli', [('Dentro', 't'), ('Voce', 't'), (f'Italia {anno}, milioni di €', 'n'), ('Italia, su 100 €', 'n'), ('Media UE, su 100 €', 'n'), ('Italia, € a testa', 'n')], r_det)

    f, fp, lic = meta['fonte'], meta['fonte_pop'], meta['licenza']
    link = lambda x: f'<a href="{esc(x["url"])}" target="_blank" rel="noopener">{esc(x["titolo"])}</a>'
    corpo = f'''  <style>{CSS}</style>
  <section class="gioco" aria-labelledby="t-gioco">
    <h2 id="t-gioco" class="sr-only">Il gioco</h2>
    <div class="barra-gioco"><span>Punti <b id="punti">0</b></span><span>Mano <b id="numero">1 / 3</b></span><span>Tempo <b id="tempo">–</b></span><span id="serie"></span><button type="button" class="suono" id="suono" aria-pressed="true">🔊 Suono</button></div>
    <p class="esito" id="esito" aria-live="polite"></p>
    <div class="palco palco-cento">
      <div class="tavolo-cento" hidden>
        <div class="mano-testa"><h3 id="ce-titolo"></h3><p id="ce-sotto"></p><p id="ce-legenda"></p></div>
        <div class="campo-cento" id="ce-campo">
          <canvas id="ce-tela" aria-hidden="true"></canvas>
          <div class="scorta"><b id="ce-resto">100</b><span id="ce-resto-et">monete</span></div>
          <div class="vasi" id="ce-vasi" role="group" aria-label="I vasi: tieni premuto per versare le monete"></div>
        </div>
        <div class="comandi-cento" id="ce-comandi"><button type="button" class="btn" id="ce-avanti" disabled>Ancora 100 monete</button><button type="button" class="btn" id="ce-salta" hidden>Niente sigillo, svela</button></div>
        <div class="spiega-cento" id="ce-spiega" hidden>
          <h3 id="ce-verdetto"></h3>
          <p id="ce-fatto"></p>
          <table class="tab-mano" id="ce-tabella"></table>
          <p class="nota-mano"><span id="ce-nota"></span>Fonte: {link(f)}; elaborazione del Polpo.</p>
          <button type="button" class="btn btn-primario" id="ce-prossima">Prossima mano</button>
        </div>
        <div class="pausa-cento" id="ce-pausa" hidden><p>In pausa</p><button type="button" class="btn btn-primario" id="ce-riprendi">Riprendi</button></div>
      </div>
      <div class="velo" id="apertura"><div class="velo-box">
        <h2>Cento euro di tasse</h2>
        <p>Cento monete sono 100 € di spesa pubblica. Davanti a te ci sono otto vasi, uno per braccio del Polpo. Quante monete vanno in ognuno?</p>
        <ol>
          <li><b>Tieni premuto un vaso</b>: le monete scendono, sempre più in fretta. Il numero con il meno sotto il vaso le toglie.</li>
          <li>Finite le monete, <b>metti il sigillo</b> sul vaso di cui sei più sicuro. Se è centrato, vale tanti punti quante sono le sue monete vere. Se no, ne perdi 10.</li>
          <li><b>Il Polpo svela la spesa vera</b>, vaso per vaso. Il vaso a sorpresa, quello che si stacca di più dal confronto, vale 25 punti in più.</li>
          <li><b>Tre mani</b>: l'Italia di oggi, l'Italia di un altro anno, poi un altro Paese europeo o una voce aperta nel dettaglio. Il tempo cala e parte dalla prima moneta. Dalla seconda partita puoi scegliere anche il Giro d'Europa (tre Paesi), la Macchina del tempo (tre anni) o Dentro le voci (tre voci nel dettaglio).</li>
        </ol>
        <p><small>Con la tastiera: tieni premuto un numero da 1 a 8 per versare, con Maiusc per togliere. Oppure frecce per spostarti, spazio per versare, Canc per togliere. P mette in pausa.</small></p>
        <div class="viaggi" id="ce-viaggi" hidden></div>
        <div class="scelta-partita"><button type="button" class="btn btn-primario" id="gioca">Gioca</button><button type="button" class="btn" id="gioca-giorno">Sfida del giorno</button><small>La sfida del giorno è la stessa partita per tutti, oggi: confrontati con chi vuoi.</small></div>
        <div id="premi"></div>
        <p class="vicino" id="in-testa" hidden></p>
      </div></div>
      <div class="velo" id="fine" hidden><div class="velo-box" role="dialog" aria-labelledby="t-fine">
        <h2 id="t-fine">Fine della partita</h2>
        <p><span id="fine-punti">0</span> <span id="fine-dettaglio"></span></p>
        <div id="fine-premi"></div>
        <div id="fine-classifica" class="classifica" hidden></div>
        <p><b>I vasi più lontani</b></p>
        <ul id="fine-errori"></ul>
        <button type="button" class="btn btn-primario" id="rigioca">Gioca ancora</button><button type="button" class="btn" id="altro-viaggio" hidden>Cambia partita</button><button type="button" class="btn" id="condividi">Sfida un amico</button>
        <p>E i tuoi 100 €? <a href="../../tasse/">Dove finiscono le mie tasse</a> fa il conto sul tuo reddito e sul tuo Comune. Per le spese del Comune, voce per voce: <a href="../../bilancio-comune/">Il bilancio del mio Comune</a>.</p>
      </div></div>
    </div>
  </section>

  <section class="regole-gioco" aria-labelledby="t-regole">
    <div class="occhiello">I dati del gioco</div>
    <h2 id="t-regole">Dove vanno 100 € di spesa pubblica</h2>
    <p>I numeri vengono da {link(f)}. Per l'Italia sono quelli che l'ISTAT trasmette a Eurostat, gli stessi dello strumento <a href="../../tasse/">Dove finiscono le mie tasse</a>. Nel {anno} la spesa delle Amministrazioni pubbliche italiane è stata di {it(oggi["totale"] / 1000)} miliardi di euro: Stato, Regioni, Comuni ed enti di previdenza insieme.</p>
    <ol class="lista">
      <li><b>Le tasse non hanno un'etichetta.</b> Entrano tutte nello stesso bilancio, insieme ai contributi sociali e ai prestiti. Cento euro di spesa si dividono così; non è il percorso dei tuoi cento euro.</li>
      <li><b>Le monete sono intere.</b> Le quote sono arrotondate in modo che la somma faccia sempre 100. Nelle tabelle trovi i decimali.</li>
      <li><b>A testa</b> vuol dire spesa divisa per la popolazione media dell'anno ({link(fp)}). È una media: non è quanto paghi né quanto ricevi.</li>
      <li><b>Gli euro di anni diversi</b> sono ai prezzi di allora: l'inflazione non è tolta. Le quote su 100 si confrontano senza questo problema.</li>
      <li><b>Gli interessi</b> sono la voce COFOG «operazioni sul debito pubblico», tolta dai servizi generali e messa in un vaso suo.</li>
      <li><b>Il vaso a sorpresa</b> lo sceglie una regola fissa: è la voce con la differenza più grande, in euro su 100, dal termine di confronto. Il confronto è la media UE nella prima mano e nei dettagli, l'Italia del {anno} nelle altre.</li>
      <li><b>Un numero più alto o più basso non è un voto.</b> Dipende dall'età della popolazione, dal debito, da come un Paese organizza i servizi. Qui si confrontano numeri e basta.</li>
    </ol>
    <h3>L'Italia del {anno} e la media dell'Unione europea</h3>
    {t_oggi}
    <details><summary>L'Italia anno per anno, dal {min(italia)} (euro su 100)</summary>{t_anni}</details>
    <details><summary>I 27 Paesi dell'Unione europea nel {anno} (euro su 100)</summary>{t_paesi}</details>
    <details><summary>Dentro le voci: i dettagli della terza mano</summary>{t_det}</details>
    <p class="nota">Tocca i titoli delle colonne per ordinare. Eurostat ha aggiornato la tabella il {data(meta["aggiornato_eurostat"])}; il Polpo l'ha letta il {data(meta["letto"])}. Licenza dei dati: {link(lic)}. Raggruppamenti, arrotondamenti e valori a testa sono elaborazioni del Polpo: Eurostat non ne risponde. I dati sono preparati da <code>scripts/giochi-cento-euro-dati.py</code>.</p>
  </section>'''
    return cornice('../../', TITOLO, 'Gioco sulla spesa pubblica: versa 100 monete in otto vasi, dalla sanità agli interessi sul debito, e scopri come si dividono davvero 100 euro. Con i dati Eurostat di Italia ed Europa.',
                   'Gioca con il Polpo · braccio 5, Legge i conti del Comune', TITOLO,
                   'Cento monete, otto vasi: dove va la spesa pubblica? Tu versi, il Polpo svela i numeri veri.',
                   corpo, braccio=BRACCIO, script='<script type="module" src="web/gioco.js"></script>')


if __name__ == '__main__':
    testo = pagina()
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    print(f'giochi/cento-euro/index.html scritto ({len(testo) // 1024} KB)')
