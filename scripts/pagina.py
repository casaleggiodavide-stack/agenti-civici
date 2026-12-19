"""Il guscio delle pagine semplici del sito (novità, calendario, in classe, per chi aiuta, Comuni):
stessa testata, stessi caratteri e stesso piede delle pagine dei giochi e delle storie.
Si usa dagli altri script: `from pagina import cornice` dopo aver aggiunto scripts/ al percorso.
"""
import html
import importlib.util
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('casa', os.path.join(REPO, 'scripts', 'casa-polpo.py'))
casa = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(casa)

esc = lambda t: html.escape(str(t), quote=True)
MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']


def data_it(iso, anno=True):
    a, m, g = (int(x) for x in iso.split('-'))
    return f"{'1°' if g == 1 else g} {MESI[m - 1]}" + (f' {a}' if anno else '')


CSS = '''
  .storie-testa { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px; align-items: center; margin: 28px 0 8px; }
  .storie-testa .logo-polpo { width: 110px; height: 110px; }
  .storie-testa h1 { margin: 0; font-size: var(--s4); line-height: 1; }
  .storie-testa p { margin: 10px 0 0; color: var(--inchiostro-2); max-width: 62ch; }
  @media (max-width: 560px) { .storie-testa { grid-template-columns: minmax(0, 1fr); } .storie-testa .logo-polpo { width: 80px; height: 80px; } }
  .capitolo { margin-top: 44px; }
  .capitolo > h2 { font-family: var(--titoli); font-size: clamp(24px, 3.4vw, 36px); letter-spacing: -0.03em; line-height: 1.05; margin: 0 0 6px; }
  .capitolo > p { color: var(--inchiostro-2); max-width: 68ch; margin: 0 0 16px; }
  .riquadri { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 14px; }
  .riquadro { background: var(--carta); border: 1px solid var(--riga); border-radius: 14px; padding: 18px 20px; display: flex; flex-direction: column; gap: 8px; }
  .riquadro h3 { margin: 0; font-family: var(--titoli); font-size: 20px; letter-spacing: -0.02em; line-height: 1.15; }
  .riquadro p { margin: 0; color: var(--inchiostro-2); font-size: var(--s0); }
  .riquadro .mosse { margin-top: auto; padding-top: 8px; display: flex; flex-wrap: wrap; gap: 8px; }
  .elenco-date { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--riga); }
  .elenco-date > li { display: grid; grid-template-columns: 148px minmax(0, 1fr); gap: 4px 20px; padding: 16px 0; border-bottom: 1px solid var(--riga); }
  .elenco-date .giorno-data { font-family: var(--cifre); font-size: 13px; letter-spacing: .04em; text-transform: uppercase; color: var(--inchiostro-3); padding-top: 3px; }
  .elenco-date .giorno-data b { display: block; color: var(--inchiostro); font-size: 15px; letter-spacing: 0; text-transform: none; font-weight: 600; }
  .elenco-date h3 { margin: 0 0 4px; font-family: var(--titoli); font-size: 19px; letter-spacing: -0.02em; line-height: 1.2; }
  .elenco-date p { margin: 0 0 6px; color: var(--inchiostro-2); font-size: var(--s0); max-width: 70ch; }
  .elenco-date .fonte { font-size: var(--s-1); color: var(--inchiostro-3); }
  .elenco-date a.vai { font-weight: 600; }
  .elenco-date li[hidden] { display: none; }
  @media (max-width: 620px) { .elenco-date > li { grid-template-columns: minmax(0, 1fr); } }
  .pillole { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 18px; }
  .pillole button, .pillole a { font-family: var(--cifre); font-size: 12px; letter-spacing: .06em; text-transform: uppercase; background: transparent; color: var(--inchiostro-2); border: 1px solid var(--riga); border-radius: 999px; padding: 9px 16px; cursor: pointer; text-decoration: none; }
  .pillole button[aria-pressed="true"], .pillole a[aria-current="page"] { background: var(--inchiostro); border-color: var(--inchiostro); color: var(--fondo); }
  .targhette { display: flex; flex-wrap: wrap; gap: 6px; }
  .targhetta { font-family: var(--cifre); font-size: 11px; letter-spacing: .06em; text-transform: uppercase; color: var(--inchiostro-3); border: 1px solid var(--riga); border-radius: 999px; padding: 2px 9px; }
  .nota { font-size: var(--s-1); color: var(--inchiostro-3); max-width: 80ch; }
  .passi-pagina { counter-reset: passo; list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; max-width: 76ch; }
  .passi-pagina > li { counter-increment: passo; display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 4px 14px; align-items: start; }
  .passi-pagina > li::before { content: counter(passo, decimal-leading-zero); font-family: var(--cifre); font-size: 13px; color: var(--accento); padding-top: 4px; }
  .passi-pagina b { color: var(--inchiostro); }
  .passi-pagina span { color: var(--inchiostro-2); }
  @media print {
    .banda-sostieni, .pillole, .non-stampare, .piede .crediti { display: none !important; }
    body { background: #fff !important; color: #000 !important; }
    .riquadro, .elenco-date > li { break-inside: avoid; border-color: #999 !important; background: #fff !important; }
    a { color: #000 !important; }
  }
'''


def cornice(prof, titolo, descrizione, occhiello, h1, intro, corpo, braccio=None, css='', script='', briciola='', testa=''):
    """prof: percorso verso la radice del sito ('../' per una pagina di primo livello)."""
    return f'''<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!--icone--><link rel="icon" href="{prof}comune/icona-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="{prof}comune/marchio.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{prof}comune/icona-180.png"><!--/icone-->
<title>{esc(titolo)} · Il Polpo civico</title>
<meta name="description" content="{esc(descrizione)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Atkinson+Hyperlegible+Next:wght@400;600;800&family=Atkinson+Hyperlegible+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="{prof}comune/stile.css">
<link rel="stylesheet" href="{prof}comune/pagine/pagine.css">
<style>{css}</style>
{testa}</head>
<body>
<div class="max">
  <div class="banda-sostieni"><span><a href="{prof}">← Il Polpo civico</a>{briciola}</span><span>Promosso dall'<a href="https://www.gianrobertocasaleggio.com/" target="_blank" rel="noopener">Associazione Gianroberto Casaleggio</a></span></div>
  <header class="storie-testa">
    {casa.polpo_mini(braccio, classe='logo-polpo')}
    <div>
      <div class="occhiello">{esc(occhiello)}</div>
      <h1>{esc(h1)}</h1>
      <p>{intro}</p>
    </div>
  </header>
{corpo}
  <footer class="piede">
    <p class="crediti">Il Polpo civico è promosso dall'<a href="https://www.gianrobertocasaleggio.com/" target="_blank" rel="noopener">Associazione Gianroberto Casaleggio</a>, senza fini di lucro. Gli strumenti sono gratuiti, senza pubblicità e senza tracciamento: vivono grazie a chi li sostiene. <a class="sostieni" href="https://www.gianrobertocasaleggio.com/donazioni/" target="_blank" rel="noopener">Sostieni l'iniziativa</a></p>
    <p>Non è un sito della pubblica amministrazione e non dà pareri legali. Le regole sono verificate sulle fonti ufficiali alla data indicata in ogni strumento.</p>
  </footer>
</div>
{script}
</body>
</html>
'''


def scrivi(percorso, testo):
    p = os.path.join(REPO, percorso)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(testo)


if __name__ == '__main__':
    # Lo stile comune delle pagine semplici, in un file solo: lo usano anche le pagine dei Comuni (scripts/comuni.mjs).
    scrivi('comune/pagine/pagine.css', '/* Scritto da scripts/pagina.py: non modificare qui. */' + CSS)
    print('comune/pagine/pagine.css scritto')
