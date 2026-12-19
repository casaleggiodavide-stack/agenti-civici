"""Le novità del Polpo: cosa è cambiato, nelle regole e nel sito.

Legge novita/dati.json e scrive novita/index.html, feed.xml (per chi segue il sito con un lettore di
notizie) e novita/ultime.json (per la pagina d'ingresso). Le voci «regola» hanno una prova nel testo
dello strumento: se non si trova più, lo script si ferma.

Uso: python3 -I -B scripts/novita.py   (poi scripts/vetrina.py)
"""
import datetime
import email.utils
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pagina import REPO, cornice, data_it, esc, scrivi  # noqa: E402

from vetrina import BASE  # noqa: E402  l'indirizzo pubblico del sito sta in un posto solo
DATI = json.load(open(os.path.join(REPO, 'novita', 'dati.json'), encoding='utf-8'))
TIPI = {'regola': 'Una regola che cambia', 'strumento': 'Uno strumento nuovo', 'lettura': 'Da leggere', 'gioco': 'Da giocare'}
FILTRI = [('tutte', 'Tutte'), ('regola', 'Regole che cambiano'), ('strumento', 'Strumenti'), ('lettura', 'Letture'), ('gioco', 'Giochi')]


def voci():
    out = []
    for i, v in enumerate(DATI['voci']):
        if v['tipo'] not in TIPI:
            raise SystemExit(f"{v['titolo']}: tipo sconosciuto")
        if v['tipo'] == 'regola':
            file = glob.glob(os.path.join(REPO, v['strumento'], 'src', '*.js')) + glob.glob(os.path.join(REPO, v['strumento'], 'dati', '*.json'))
            if not any(v['prova'] in open(f, encoding='utf-8').read() for f in file if os.path.getsize(f) < 3_000_000):
                raise SystemExit(f"{v['titolo']}: la prova non è più in {v['strumento']}/: rileggi la voce")
        for _, h in v['collegamenti']:
            if h and not h.startswith('#') and not os.path.exists(os.path.join(REPO, h, 'index.html')):
                raise SystemExit(f"{v['titolo']}: il collegamento {h} non esiste")
        out.append({**v, 'id': f"{v['data']}-{i:02d}"})
    # la più recente in cima; nello stesso giorno, nell'ordine in cui sono scritte
    return [v for _, v in sorted(enumerate(out), key=lambda t: (-int(t[1]['data'].replace('-', '')), t[0]))]


def href(h, prof):
    return prof + ('' if h.startswith('#') or not h else '') + h if h else prof


CSS = '''
  .elenco-date .targhette { margin-bottom: 6px; }
  .elenco-date .collegamenti { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: var(--s0); }
  .elenco-date .collegamenti a { font-weight: 600; }
  .seguici { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 14px; }
'''

JS = '''<script>
(() => {
  const voci = [...document.querySelectorAll('#novita > li')];
  document.querySelectorAll('#filtro button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('#filtro button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    voci.forEach((li) => { li.hidden = b.dataset.tipo !== 'tutte' && li.dataset.tipo !== b.dataset.tipo; });
  }));
})();
</script>'''


def pagina(elenco):
    righe = []
    for v in elenco:
        dal = f' <span class="targhetta">vale dal {data_it(v["vale_dal"])}</span>' if v.get('vale_dal') else ''
        coll = ''.join(f'<a href="{esc(href(h, "../"))}">{esc(n)} →</a>' for n, h in v['collegamenti'])
        fonte = f'<p class="fonte">Fonte: {esc(v["norma"])}</p>' if v.get('norma') else ''
        righe.append(f'''<li id="n-{v['id']}" data-tipo="{v['tipo']}">
      <div class="giorno-data"><b>{data_it(v['data'])}</b></div>
      <div>
        <div class="targhette"><span class="targhetta">{esc(TIPI[v['tipo']])}</span>{dal}</div>
        <h3>{esc(v['titolo'])}</h3>
        <p>{esc(v['testo'])}</p>
        {fonte}
        <p class="collegamenti">{coll}</p>
      </div>
    </li>''')
    filtro = ''.join(f'<button type="button" data-tipo="{k}" aria-pressed="{"true" if k == "tutte" else "false"}">{esc(n)}</button>' for k, n in FILTRI)
    corpo = f'''  <section class="capitolo" aria-labelledby="t-novita">
    <h2 id="t-novita" class="sr-only">Le novità</h2>
    <div class="pillole" id="filtro" role="group" aria-label="Mostra">{filtro}</div>
    <ol class="elenco-date" id="novita">
    {''.join(righe)}
    </ol>
  </section>
  <section class="capitolo" aria-labelledby="t-segui">
    <h2 id="t-segui">Per non perderle</h2>
    <p>Due modi, tutti e due senza lasciare un indirizzo o un numero.</p>
    <div class="seguici">
      <article class="riquadro"><h3>Le scadenze nel tuo calendario</h3><p>Ti abboni una volta e le date che contano compaiono da sole nel telefono, con la norma e lo strumento per fare i conti.</p><div class="mosse"><a class="btn btn-primario" href="../calendario/">Il calendario del Polpo</a></div></article>
      <article class="riquadro"><h3>Le novità in un lettore di notizie</h3><p>Questa pagina esiste anche come feed: lo aggiungi a un lettore di notizie e vedi ogni voce nuova appena esce.</p><div class="mosse"><a class="btn" href="../feed.xml">Il feed delle novità</a></div></article>
    </div>
  </section>'''
    testa = f'<link rel="alternate" type="application/rss+xml" title="Le novità del Polpo civico" href="{BASE}feed.xml">\n'
    return cornice('../', 'Le novità del Polpo: cosa è cambiato per te',
                   'Le regole che cambiano per i cittadini e gli strumenti nuovi del Polpo civico, in ordine di data: ogni voce con la sua fonte e lo strumento per fare i conti.',
                   'Il Polpo civico · novità', 'Cosa è cambiato',
                   'Le regole che cambiano per chi vive in Italia e quello che c’è di nuovo sul sito. Ogni regola ha la sua fonte e lo strumento per vedere cosa significa per te.',
                   corpo, css=CSS, script=JS, testa=testa)


def feed(elenco):
    def quando(iso):
        d = datetime.datetime.fromisoformat(iso + 'T07:00:00+00:00')
        return email.utils.format_datetime(d)
    voci = []
    for v in elenco[:40]:
        url = f"{BASE}novita/#n-{v['id']}"
        testo = v['testo'] + (f" Fonte: {v['norma']}." if v.get('norma') else '')
        voci.append(f"<item><title>{esc(v['titolo'])}</title><link>{esc(url)}</link><guid isPermaLink=\"false\">polpo-civico-{v['id']}</guid>"
                    f"<pubDate>{quando(v['data'])}</pubDate><category>{esc(TIPI[v['tipo']])}</category><description>{esc(testo)}</description></item>")
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>\n'
            '<title>Il Polpo civico · novità</title>\n'
            f'<link>{BASE}novita/</link>\n<atom:link href="{BASE}feed.xml" rel="self" type="application/rss+xml"/>\n'
            '<description>Le regole che cambiano per i cittadini e gli strumenti nuovi del Polpo civico, con le fonti.</description>\n<language>it</language>\n'
            f'<lastBuildDate>{quando(elenco[0]["data"])}</lastBuildDate>\n' + '\n'.join(voci) + '\n</channel></rss>\n')


def main():
    elenco = voci()
    scrivi('novita/index.html', pagina(elenco))
    scrivi('feed.xml', feed(elenco))
    leggere = [{'id': v['id'], 'data': v['data'], 'tipo': v['tipo'], 'etichetta': TIPI[v['tipo']], 'titolo': v['titolo'], 'href': 'novita/#n-' + v['id']} for v in elenco[:6]]
    scrivi('novita/ultime.json', json.dumps({'voci': leggere}, ensure_ascii=False, indent=1) + '\n')
    print(len(elenco), 'novità')


if __name__ == '__main__':
    main()
