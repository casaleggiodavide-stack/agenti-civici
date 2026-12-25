#!/usr/bin/env python3
"""Il Palio del Polpo: giochi/palio/index.html. Otto discipline, una per braccio, e la classifica generale.

Discipline, soglie e voti stanno in giochi/comune/ottiadi.js (li usano anche i giochi e il servizio della
classifica): qui si leggono da lì, così la pagina e i conti non possono dire cose diverse.

Uso: python3 -I -B scripts/giochi-ottiadi.py   (lo lancia anche scripts/giochi.py)
"""
import importlib.util
import json
import os
import subprocess

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('giochi', os.path.join(REPO, 'scripts', 'giochi.py'))
_giochi = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_giochi)
cornice, tabella, casa, esc, GIOCHI = _giochi.cornice, _giochi.tabella, _giochi.casa, _giochi.esc, _giochi.GIOCHI

CARTELLA = os.path.join(REPO, 'giochi', 'palio')
# Dopo il gioco, la vita vera: gli strumenti del braccio più vicini a quello che si è appena imparato.
VITA = [['bollette/', 'busta-paga/', 'mi-spetta/'], ['cartelle/', 'faccio-ricorso/', 'disdette/'], ['navigatore/', 'documenti/', 'residenza/'], ['truffe/', 'garanzia/', 'affitto/'],
        ['bilancio-comune/', 'tasse/', 'progetti-comune/'], ['appalti/'], ['voto/', 'raccolte-firme/', 'eletti/'], ['raccolta/', 'rischi/', 'segnalazioni/']]


def regole():
    codice = ("const o = await import('./giochi/comune/ottiadi.js');"
              "const t = {}; for (const g of o.GIOCHI) t[g.id] = (await import(`./giochi/${g.id}/src/regole.js`)).TITOLI;"
              "console.log(JSON.stringify({ discipline: o.DISCIPLINE, giochi: o.GIOCHI, massimo: o.MASSIMO, settimana: o.MASSIMO_SETTIMANA, titoli: o.TITOLI, nomi: t,"
              " per: Object.fromEntries(o.GIOCHI.map((g) => [g.id, [50, 75, 100].map((v) => o.puntiPer(g.id, v))])) }));")
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', codice], cwd=REPO, capture_output=True, text=True, check=True).stdout)


def medagliere():
    """Il Polpo con le otto braccia che si accendono: ogni braccio è una disciplina e porta alla sua scheda."""
    pezzi = []
    for j in range(8):
        ang = j * 45 - 90
        d = 'M70 0 C112 -42 140 40 182 0'
        pezzi.append(f'<a href="#disciplina-{j + 1}" class="ob" data-ob="{j}" aria-label="{esc(casa.BRACCIA[j][1])}"><g transform="rotate({ang})"><path class="ob-fondo" d="{d}"/><path class="ob-pieno" d="{d}" pathLength="100" stroke-dasharray="0 200"/>'
                     f'<g transform="translate(226 0)"><circle class="ob-st" r="56"/><path class="ob-ic" transform="rotate({-ang}) scale(2.5) translate(-12 -12)" d="{casa.BRACCIA[j][3]}"/></g></g></a>')
    testa = ('<g class="pm-testa" transform="scale(1.25)"><path class="pm-corpo" d="M-82 34 C-104 -96 104 -96 82 34 C64 64 -64 64 -82 34 Z"/>'
             '<circle class="pm-lente" cx="-26" cy="-6" r="22"/><circle class="pm-lente" cx="26" cy="-6" r="22"/><path class="pm-lente" d="M-4 -6 H4"/>'
             '<circle class="pm-occhio" cx="-26" cy="-4" r="8"/><circle class="pm-occhio" cx="26" cy="-4" r="8"/></g>')
    return f'<svg class="ot-polpo" viewBox="-296 -296 592 592" role="group" aria-label="Il Polpo: ogni braccio è una disciplina e si accende con i tuoi punti">{"".join(pezzi)}{testa}</svg>'


CSS = '''<style>
  .storie-testa { grid-template-columns: minmax(0, 1fr); } .storie-testa .logo-polpo { display: none; }
  .ot-testa { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 24px 48px; align-items: center; margin: 22px 0 0; }
  .ot-polpo { width: 100%; max-width: 480px; margin-inline: auto; display: block; overflow: visible; }
  .ob { cursor: pointer; }
  .ob-fondo { fill: none; stroke: var(--riga); stroke-width: 34; stroke-linecap: round; }
  .ob-pieno { fill: none; stroke: var(--accento); stroke-width: 34; stroke-linecap: round; transition: stroke-dasharray .9s cubic-bezier(.2,.7,.2,1); }
  .ob[data-vuoto] .ob-pieno { opacity: 0; }
  .ob-st { fill: var(--carta); stroke: var(--riga); stroke-width: 8; transition: stroke .4s; }
  .ob-ic { fill: none; stroke: var(--inchiostro); stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; }
  .ob[data-iniziato] .ob-st { stroke: var(--accento); }
  .ob[data-finito] .ob-st { fill: var(--accento); }
  .ob[data-finito] .ob-ic { stroke: var(--sul-accento); }
  .ob:hover .ob-st { stroke: var(--inchiostro); }
  .ob:focus-visible { outline: none; } .ob:focus-visible .ob-st { stroke: var(--inchiostro); stroke-width: 14; }
  .ot-punti { font-family: var(--titoli); font-weight: 800; font-size: clamp(64px, 11vw, 116px); line-height: .95; letter-spacing: -0.04em; margin: 0; color: var(--inchiostro); }
  .ot-punti small { font-size: .3em; font-weight: 600; letter-spacing: -0.01em; color: var(--inchiostro-3); }
  .ot-titolo { font-family: var(--titoli); font-weight: 700; font-size: clamp(22px, 3vw, 30px); line-height: 1.15; margin: 8px 0 0; color: var(--accento); }
  .ot-stato { margin: 10px 0 0; color: var(--inchiostro-2); }
  .ot-azioni { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
  .ot-azioni .btn { min-height: 44px; }
  .ot-storia { max-width: 62ch; margin: 44px 0 0; font-size: var(--s2); line-height: 1.5; color: var(--inchiostro-2); }
  .ot-storia p { margin: 0 0 .7em; } .ot-storia b { color: var(--inchiostro); }
  .ot-sez { margin-top: 56px; padding-top: 22px; border-top: 2px solid var(--inchiostro); }
  .ot-sez > h2 { font-size: clamp(26px, 3.8vw, 38px); line-height: 1.05; margin: 0 0 8px; }
  .ot-sez > p { max-width: 66ch; color: var(--inchiostro-2); margin: 0 0 14px; }
  .ot-discipline { list-style: none; padding: 0; margin: 0; }
  .ot-discipline > li { display: grid; grid-template-columns: 44px minmax(0, 15rem) minmax(0, 1fr); gap: 6px 22px; padding: 20px 0; border-bottom: 1px solid var(--riga); scroll-margin-top: 16px; }
  .ot-discipline > li > div { grid-row: span 2; }
  .ot-discipline > li:target h3 { color: var(--accento); }
  .ot-icona { width: 40px; height: 40px; fill: none; stroke: var(--accento); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .ot-discipline h3 { font-size: 24px; line-height: 1.1; margin: 0; }
  .ot-discipline h3 + p { margin: 6px 0 0; font-size: var(--s0); color: var(--inchiostro-2); }
  .ot-somma { font-family: var(--cifre); font-size: 14px; color: var(--inchiostro-3); margin: 8px 0 0; }
  .ot-somma b { color: var(--inchiostro); font-size: 18px; }
  .ot-giochi { list-style: none; padding: 0; margin: 0; display: grid; gap: 2px; }
  .ot-giochi a { display: grid; grid-template-columns: minmax(0, 1fr) 26px 64px; gap: 10px; align-items: center; min-height: 44px; padding: 6px 10px; margin-inline: -10px; border-radius: 6px; text-decoration: none; color: var(--inchiostro); }
  .ot-giochi a:hover { background: var(--carta); } .ot-giochi a:hover span:first-child { text-decoration: underline; text-decoration-color: var(--accento); text-decoration-thickness: 2px; text-underline-offset: 4px; }
  .ot-giochi small { display: block; color: var(--inchiostro-3); font-size: 13px; }
  .ot-voto { font-family: var(--cifre); text-align: right; font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .ot-voto[data-mai] { font-size: 14px; font-weight: 400; color: var(--accento); }
  .ot-vita { margin: 8px 0 0; font-size: var(--s0); color: var(--inchiostro-3); grid-column: 3; } .ot-vita a { color: var(--inchiostro-2); margin-right: 12px; }
  .ot-med { display: inline-block; width: 22px; height: 22px; }
  .ot-settimana { list-style: none; padding: 0; margin: 14px 0 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 10px; }
  .ot-settimana li { background: var(--carta); border: 1px solid var(--riga); border-radius: 6px; padding: 12px; display: grid; gap: 2px; align-content: start; }
  .ot-settimana li[data-fatta] { border-color: var(--accento); }
  .ot-settimana b { font-family: var(--titoli); font-size: 17px; line-height: 1.1; }
  .ot-settimana span { font-family: var(--cifre); font-size: 22px; font-weight: 600; } .ot-settimana small { font-size: 13px; color: var(--inchiostro-3); } .ot-settimana a { font-size: 14px; display: inline-block; padding: 4px 0; }
  .ot-arrivo { margin: 18px 0 0; padding: 16px 18px; border: 1px solid var(--accento); border-radius: 8px; background: var(--accento-tenue); }
  .ot-arrivo p { margin: 0 0 8px; }
  .ot-compagnia { width: 100%; border-collapse: collapse; margin-top: 12px; }
  .ot-compagnia th { text-align: left; padding: 0; border-bottom: 1px solid var(--inchiostro-3); font-size: 13px; } .ot-compagnia th button { all: unset; cursor: pointer; padding: 10px 8px 10px 0; color: var(--inchiostro-3); font-family: var(--cifre); font-weight: 400; }
  .ot-compagnia th button:focus-visible { outline: 2px solid var(--accento); } .ot-compagnia th button { white-space: nowrap; } .ot-compagnia th[aria-sort] button { color: var(--inchiostro); } .ot-compagnia th[aria-sort="descending"] button::after { content: " ↓"; color: var(--accento); } .ot-compagnia th[aria-sort="ascending"] button::after { content: " ↑"; color: var(--accento); }
  .ot-compagnia td { padding: 9px 8px 9px 0; border-bottom: 1px solid var(--riga-tenue); vertical-align: middle; } .ot-compagnia .n { text-align: right; font-family: var(--cifre); font-variant-numeric: tabular-nums; } .ot-compagnia td.n b { font-size: 18px; }
  .ot-compagnia tr.mio td { background: color-mix(in srgb, var(--forse) 14%, transparent); } .ot-compagnia small { display: block; color: var(--inchiostro-3); font-size: 13px; }
  .ot-compagnia input { width: 100%; max-width: 190px; min-width: 0; font-size: 16px; padding: 6px 8px; }
  .ot-togli { all: unset; cursor: pointer; min-width: 44px; min-height: 44px; text-align: center; color: var(--inchiostro-3); } .ot-togli:hover { color: var(--accento); } .ot-togli:focus-visible { outline: 2px solid var(--accento); }
  .ot-scegli { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin: 14px 0 0; font-size: var(--s0); } .ot-scegli select { width: auto; font-size: 16px; min-height: 44px; }
  .link { background: none; border: 0; padding: 6px 0; color: var(--accento); text-decoration: underline; cursor: pointer; font: inherit; }
  @media (max-width: 760px) {
    .ot-testa { grid-template-columns: minmax(0, 1fr); } .ot-polpo { max-width: 330px; } .ot-storia { font-size: var(--s1); }
    .ot-discipline > li { grid-template-columns: 40px minmax(0, 1fr); gap: 6px 14px; } .ot-discipline > li > div { grid-row: auto; } .ot-giochi, .ot-vita { grid-column: 1 / -1; }
    .ot-compagnia .ori { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { .ob-pieno, .ob-st { transition: none; } }
</style>'''


def pagina():
    r = regole()
    sommari = {d: s for d, _, s, _ in GIOCHI}
    strumenti = {h: n for b in casa.BRACCIA for n, h in b[4]}
    righe = ''
    for k, d in enumerate(r['discipline']):
        suoi = [g for g in r['giochi'] if g['braccio'] == k]
        giochi = ''.join(f'<li><a href="../{g["id"]}/" data-gioco="{g["id"]}"><span>{esc(g["nome"])}<small data-dettaglio>{esc(sommari[g["id"]].split(":")[0].split(".")[0])}</small></span><i class="ot-med" data-med></i><span class="ot-voto" data-mai>Gioca</span></a></li>' for g in suoi)
        vita = ''.join(f'<a href="../../{h}">{esc(strumenti[h])}</a>' for h in VITA[k])
        righe += (f'<li id="disciplina-{k + 1}" data-disciplina="{k}"><svg class="ot-icona" viewBox="0 0 24 24" aria-hidden="true"><path d="{casa.BRACCIA[k][3]}"/></svg>'
                  f'<div><h3>{esc(d["nome"])}</h3><p>{esc(d["allena"])}</p><p class="ot-somma"><b data-somma>0</b> su {len(suoi) * 100}</p></div>'
                  f'<ul class="ot-giochi">{giochi}</ul><p class="ot-vita">Nella vita vera: {vita}</p></li>')
    nomi = {k: d['nome'] for k, d in enumerate(r['discipline'])}
    regole_t = tabella('t-punti', [('Gioco', 't'), ('Disciplina', 't'), ('Bronzo, 50', 'n'), ('Argento, 75', 'n'), ('Oro, 100', 'n'), ('Il titolo che vale 100', 't')],
                       [[(f'<a href="../{g["id"]}/">{esc(g["nome"])}</a>', g['nome']), (esc(nomi[g['braccio']]), g['braccio'])]
                        + [(f'{p:,}'.replace(',', '.'), p) for p in r['per'][g['id']]] + [(esc(r['nomi'][g['id']][-1][1]), r['nomi'][g['id']][-1][1])] for g in r['giochi']])
    massimo = f'{r["massimo"]:,}'.replace(',', '.')
    n = len(r['giochi'])
    titoli = ', '.join(f'<b>{esc(nome)}</b> {"dall’inizio" if not parte else "con " + f"{round(parte * r["massimo"]):,}".replace(",", ".")}' for parte, nome in r['titoli'])
    corpo = f'''{CSS}
  <main>
  <section class="ot-testa" aria-labelledby="ot-tuo">
    {medagliere()}
    <div>
      <h2 id="ot-tuo" class="occhiello" style="margin:0 0 8px">La tua classifica generale</h2>
      <p class="ot-punti"><span id="ot-punti">0</span> <small>su {massimo}</small></p>
      <p class="ot-titolo" id="ot-titolo">{esc(r['titoli'][0][1])}</p>
      <p class="ot-stato" id="ot-stato">Nessun gioco provato: i primi punti sono a pochi minuti da qui.</p>
      <div class="ot-azioni"><a class="btn btn-primario" id="ot-prossima" href="../contatore/">Comincia</a><button type="button" class="btn" id="ot-attestato" hidden>Scarica l'attestato</button></div>
      <div id="ot-giro" aria-live="polite"></div>
      <noscript><p class="ot-stato">Per contare i punti serve JavaScript: i giochi sono comunque tutti qui sotto.</p></noscript>
    </div>
  </section>

  <div class="ot-arrivo" id="ot-arrivo" hidden></div>

  <section class="ot-storia" aria-label="Perché otto braccia">
    <p>Davanti agli uffici, una volta, sedeva lo scrivano: leggeva le carte e scriveva le lettere per chi non sapeva farlo. Il Polpo fa lo stesso mestiere, con otto braccia.</p>
    <p><b>Tu di braccia ne hai due. Le altre sei si allenano.</b></p>
    <p>Il Palio del Polpo è questo: otto discipline, una per ogni braccio del Polpo, e {n} prove di pochi minuti. Contare, rispondere in tempo, trovare lo sportello, difendersi, leggere un bilancio, farsi un'idea di un prezzo, contare un voto, curare un posto. Chi finisce il giro sa cavarsela anche senza il Polpo. È lo scopo.</p>
  </section>

  <section class="ot-sez" aria-labelledby="t-discipline">
    <h2 id="t-discipline">Le otto discipline</h2>
    <p>Ogni gioco vale da 0 a 100 e conta la tua partita migliore. Puoi rifarli quanto vuoi: il totale può solo salire.</p>
    <ol class="ot-discipline">{righe}</ol>
  </section>

  <section class="ot-sez" aria-labelledby="t-settimana">
    <h2 id="t-settimana">L'edizione della settimana</h2>
    <p>Ogni lunedì si riparte da zero, tutti insieme. In ogni disciplina vale la tua migliore <b>sfida del giorno</b> della settimana, la stessa partita per tutti: al massimo {r['settimana']} punti. <span id="ot-edizione"></span></p>
    <ol class="ot-settimana" id="ot-settimana"></ol>
  </section>

  <section class="ot-sez" id="compagnia" aria-labelledby="t-compagnia">
    <h2 id="t-compagnia">La classifica della compagnia</h2>
    <p>Manda il tuo cartellino ad amici, famiglia o classe: chi apre il link ti trova nella sua classifica, e ti rimanda il suo. Nel link ci sono solo un nome inventato e i tuoi voti. Vale sulla fiducia: i voti degli altri non li controlla nessuno.</p>
    <p>In gara sei <b id="ot-nome"></b> <button type="button" class="link" id="ot-cambia">Cambia nome</button></p>
    <div class="ot-azioni"><button type="button" class="btn btn-primario" id="ot-manda">Manda il tuo cartellino</button></div>
    <div id="ot-compagnia"></div>
  </section>

  <section class="ot-sez" id="tutti" aria-labelledby="t-tutti" hidden>
    <h2 id="t-tutti">La classifica di tutti</h2>
    <p>Qui i punti li ricalcola il servizio, partita per partita. Si entra solo se lo scegli, con un nome inventato.</p>
    <div class="classifica" id="ot-tutti"></div>
  </section>

  <section class="ot-sez" aria-labelledby="t-punti-h">
    <h2 id="t-punti-h">Come si contano i punti</h2>
    <p>L'ultimo titolo si prende con {min(x[2] for x in r['per'].values())} punti in un gioco e con {f"{max(x[2] for x in r['per'].values()):,}".replace(',', '.')} in un altro: sommarli così non sarebbe una gara. Il metro comune sono i titoli di ogni gioco. L'ultimo titolo vale 100, gli altri dividono la scala in parti uguali, e fra un titolo e l'altro si sale in proporzione. Qui i punti di gioco che servono per le medaglie.</p>
    {regole_t}
    <p style="margin-top:16px">I titoli della classifica generale: {titoli}.</p>
    <p class="nota">Tocca i titoli delle colonne per ordinare. Nessuna registrazione: punti, nome e compagnia restano in questo browser, e se cancelli i dati del sito spariscono. Il Palio del Polpo è un gioco del Polpo civico, senza legami con competizioni sportive.</p>
  </section>
  </main>'''
    return cornice('../../', 'Il Palio del Polpo', f'Otto discipline, una per braccio del Polpo, {n} giochi e un punteggio solo: la classifica generale dei giochi del Polpo civico.',
                   'Gioca con il Polpo · la classifica generale', 'Il Palio del Polpo',
                   f'Il Polpo ha otto braccia, tu ne hai due: le altre sei si allenano. Otto discipline, {n} giochi, un punteggio solo.', corpo, script='<script type="module" src="web/ottiadi.js"></script>')


if __name__ == '__main__':
    testo = pagina()
    os.makedirs(CARTELLA, exist_ok=True)
    open(os.path.join(CARTELLA, 'index.html'), 'w', encoding='utf-8').write(testo)
    # Il vecchio indirizzo (il gioco si è chiamato «Le Ottiadi» per qualche ora): porta al nuovo, con il cartellino se c'è.
    vecchia = os.path.join(REPO, 'giochi', 'ottiadi')
    os.makedirs(vecchia, exist_ok=True)
    with open(os.path.join(vecchia, 'index.html'), 'w', encoding='utf-8') as f:
        f.write('<!doctype html>\n<html lang="it">\n<head>\n<meta charset="utf-8">\n<meta name="robots" content="noindex">\n'
                '<meta http-equiv="refresh" content="0; url=../palio/">\n<link rel="canonical" href="../palio/">\n<title>Il Palio del Polpo</title>\n'
                '<script>location.replace(\'../palio/\' + location.hash.replace(\'#ottiadi=\', \'#palio=\'));</script>\n</head>\n'
                '<body><p>Questa pagina si è spostata: <a href="../palio/">Il Palio del Polpo</a>.</p></body>\n</html>\n')
    print('giochi/palio/index.html scritto')
