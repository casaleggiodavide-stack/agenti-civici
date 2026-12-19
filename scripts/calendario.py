"""Il calendario del Polpo: le scadenze dell'anno in file .ics a cui ci si abbona una volta sola.

Legge calendario/dati/scadenze.json e scrive calendario/<profilo>.ics (uno per profilo, più «tutte»),
calendario/prossime.json (per la pagina d'ingresso) e la pagina calendario/index.html.
Ogni scadenza ha una «prova»: un pezzo del testo dello strumento da cui viene. Se la prova non si trova
più nello strumento, lo script si ferma: la scadenza va riletta prima di ripubblicarla.

Il telefono di chi si abbona riscarica il file da solo: nessuno si iscrive a niente e il sito non sa chi lo usa.

Uso: python3 -I -B scripts/calendario.py   (poi scripts/vetrina.py)
"""
import datetime
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pagina import REPO, cornice, data_it, esc, scrivi, GIORNI  # noqa: E402

from vetrina import BASE  # noqa: E402  l'indirizzo pubblico del sito sta in un posto solo
OSPITE = BASE.split('://', 1)[1]
DATI = json.load(open(os.path.join(REPO, 'calendario', 'dati', 'scadenze.json'), encoding='utf-8'))


def nome_strumento(cartella):
    import re
    import html
    s = open(os.path.join(REPO, cartella, 'index.html'), encoding='utf-8').read()
    return html.unescape(re.search(r'<h1>(.*?)</h1>', s, re.S).group(1)).strip()


def prova_presente(s):
    file = glob.glob(os.path.join(REPO, s['strumento'], 'src', '*.js')) + glob.glob(os.path.join(REPO, s['strumento'], 'dati', '*.json'))
    return any(s['prova'] in open(f, encoding='utf-8').read() for f in file if os.path.getsize(f) < 3_000_000)


def giorno(s):
    """La data vera: per i contributi domestici la domenica sposta al giorno dopo, il sabato no."""
    d = datetime.date.fromisoformat(s['data'])
    if s.get('festivi') == 'domenica' and d.weekday() == 6:
        d += datetime.timedelta(days=1)
    return d


def prepara():
    out = []
    for s in DATI['scadenze']:
        if not prova_presente(s):
            raise SystemExit(f"{s['id']}: la prova «{s['prova']}» non è più in {s['strumento']}/: rileggi la scadenza")
        d = giorno(s)
        nota = ''
        if s.get('avviso_festivo') and d.weekday() >= 5:
            nota = f' Nel {d.year} cade di {GIORNI[d.weekday()]}: muoviti prima.'
        out.append({**s, 'giorno': d.isoformat(), 'testo': s['testo'] + nota, 'nome_strumento': nome_strumento(s['strumento']),
                    'fine': s.get('fine'), 'spostata': d.isoformat() != s['data']})
    return sorted(out, key=lambda s: (s['giorno'], s['id']))


def piega(riga):
    """Le righe di un .ics non superano 75 ottetti: si spezzano con a capo e uno spazio."""
    b = riga.encode('utf-8')
    pezzi = []
    while len(b) > 73:
        k = 73
        while (b[k] & 0xC0) == 0x80:
            k -= 1
        pezzi.append(b[:k].decode('utf-8'))
        b = b[k:]
    pezzi.append(b.decode('utf-8'))
    return '\r\n '.join(pezzi)


def testo_ics(t):
    return t.replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\n', '\\n')


def ics(profilo, scadenze):
    p = DATI['profili'][profilo]
    timbro = DATI['verificato'].replace('-', '') + 'T080000Z'
    righe = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Il Polpo civico//Calendario//IT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
             f"X-WR-CALNAME:{testo_ics('Il Polpo civico · ' + p['nome'])}",
             f"X-WR-CALDESC:{testo_ics('Le scadenze del cittadino, con la norma e lo strumento per fare i conti. Promemoria: verifica sempre la data sulla fonte.')}",
             'X-WR-TIMEZONE:Europe/Rome', 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D']
    for s in scadenze:
        if profilo != 'tutte' and profilo not in s['profili']:
            continue
        d = datetime.date.fromisoformat(s['giorno'])
        fine = (datetime.date.fromisoformat(s['fine']) if s.get('fine') else d) + datetime.timedelta(days=1)
        url = f"{BASE}{s['strumento']}/"
        descr = f"{s['testo']}\n\nFonte: {s['norma']}.\nPer fare i conti: {s['nome_strumento']}, {url}\n\nPromemoria del Polpo civico, letto il {data_it(DATI['verificato'])}: verifica sempre la data sulla fonte."
        righe += ['BEGIN:VEVENT', f"UID:{s['id']}@polpo-civico", f'DTSTAMP:{timbro}', f"DTSTART;VALUE=DATE:{d.strftime('%Y%m%d')}", f"DTEND;VALUE=DATE:{fine.strftime('%Y%m%d')}",
                  f"SUMMARY:{testo_ics(s['titolo'])}", f'DESCRIPTION:{testo_ics(descr)}', f'URL:{url}', 'TRANSP:TRANSPARENT', 'END:VEVENT']
    righe.append('END:VCALENDAR')
    return '\r\n'.join(piega(r) for r in righe) + '\r\n'


CSS = '''
  .abbonati { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 14px; }
  .abbonati .riquadro .mosse .btn { padding: 9px 14px; }
  .come-funziona { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 18px 32px; margin-top: 8px; }
  .come-funziona div { border-top: 1px solid var(--riga); padding-top: 12px; }
  .come-funziona b { display: block; font-family: var(--titoli); font-size: 18px; margin-bottom: 4px; }
  .come-funziona span { color: var(--inchiostro-2); font-size: var(--s0); }
  .elenco-date li.passata { opacity: .55; }
'''

JS = '''<script>
(() => {
  const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const voci = [...document.querySelectorAll('#scadenze > li')];
  voci.forEach((li) => { if ((li.dataset.fine || li.dataset.giorno) < oggi) li.classList.add('passata'); });
  const applica = (p) => {
    document.querySelectorAll('#filtro button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.profilo === p)));
    voci.forEach((li) => { li.hidden = p !== 'tutte' && !li.dataset.profili.split(' ').includes(p); });
  };
  document.querySelectorAll('#filtro button').forEach((b) => b.addEventListener('click', () => applica(b.dataset.profilo)));
  // Su iPhone e Mac il collegamento webcal apre il Calendario; altrove resta il file da scaricare.
})();
</script>'''


def pagina(scadenze):
    riquadri = []
    for k, p in DATI['profili'].items():
        n = sum(1 for s in scadenze if k == 'tutte' or k in s['profili'])
        riquadri.append(f'''<article class="riquadro">
      <h3>{esc(p['nome'])}</h3>
      <p>{esc(p['per'])} {n} scadenze fino a gennaio 2028.</p>
      <div class="mosse">
        <a class="btn btn-primario" href="webcal://{OSPITE}calendario/{k}.ics">Aggiungi al calendario</a>
        <a class="btn" href="https://calendar.google.com/calendar/render?cid={esc('webcal://' + OSPITE + 'calendario/' + k + '.ics')}" target="_blank" rel="noopener">Google Calendar</a>
        <a class="btn" href="{k}.ics" download>Scarica il file</a>
      </div>
    </article>''')
    filtro = ''.join(f'<button type="button" data-profilo="{k}" aria-pressed="{"true" if k == "tutte" else "false"}">{esc(p["nome"])}</button>' for k, p in DATI['profili'].items())
    voci = []
    for s in scadenze:
        d = datetime.date.fromisoformat(s['giorno'])
        quando = f"<b>{data_it(s['giorno'])}</b>{GIORNI[d.weekday()]}" + (f" · fino al {data_it(s['fine'], anno=False)}" if s.get('fine') else '')
        spostata = f" Il 10 cade di domenica: si paga lunedì {data_it(s['giorno'], anno=False)}." if s['spostata'] else ''
        voci.append(f'''<li data-giorno="{s['giorno']}"{f' data-fine="{s["fine"]}"' if s.get('fine') else ''} data-profili="{' '.join(s['profili'])}">
      <div class="giorno-data">{quando}</div>
      <div>
        <h3>{esc(s['titolo'])}</h3>
        <p>{esc(s['testo'] + spostata)}</p>
        <p class="fonte">Fonte: {esc(s['norma'])} · <a class="vai" href="../{s['strumento']}/">{esc(s['nome_strumento'])} →</a></p>
      </div>
    </li>''')
    corpo = f'''  <section class="capitolo" aria-labelledby="t-abbonati">
    <h2 id="t-abbonati">Scegli il tuo calendario</h2>
    <p>Lo aggiungi una volta al calendario del telefono o del computer. Da quel momento le scadenze compaiono da sole, e quando una regola cambia il calendario si corregge senza che tu faccia niente.</p>
    <div class="abbonati">
    {''.join(riquadri)}
    </div>
    <div class="come-funziona">
      <div><b>Nessuna iscrizione</b><span>Non lasci email né numero di telefono. Il tuo calendario scarica un file pubblico, uguale per tutti: il sito non sa chi lo usa.</span></div>
      <div><b>Ogni data ha la sua norma</b><span>Dentro ogni promemoria trovi la fonte e lo strumento del Polpo per fare i conti sul tuo caso.</span></div>
      <div><b>Solo date certe</b><span>Qui ci sono le scadenze uguali per tutti. Quelle che dipendono dal tuo Comune, dalla tua Regione o dalla tua pratica (TARI, bollo, bandi, ricorsi) le calcola ogni strumento, e le salvi da lì.</span></div>
    </div>
  </section>
  <section class="capitolo" aria-labelledby="t-scadenze">
    <h2 id="t-scadenze">Le scadenze, una per una</h2>
    <p>Lette negli strumenti del sito il {data_it(DATI['verificato'])}. La legge di bilancio 2027 è ancora in Parlamento: se cambia una data, cambia anche qui e nel tuo calendario.</p>
    <div class="pillole" id="filtro" role="group" aria-label="Mostra le scadenze per">{filtro}</div>
    <ol class="elenco-date" id="scadenze">
    {''.join(voci)}
    </ol>
    <p class="nota">È un promemoria, non un parere: verifica sempre la data sulla fonte. Se una scadenza cade di sabato o in un giorno festivo, controlla sul sito dell'ente se slitta.</p>
  </section>'''
    return cornice('../', 'Il calendario del Polpo: le scadenze del cittadino nel tuo telefono',
                   'IMU, 730, ISEE, Assegno unico, contributi di colf e badanti, forfettari, voto fuori sede: le scadenze dell’anno in un calendario a cui ti abboni una volta, senza lasciare dati. Ogni data con la sua norma.',
                   'Il Polpo civico · scadenze', 'Il calendario del Polpo',
                   'Le scadenze del cittadino dentro il calendario che usi già. Ti abboni una volta, senza lasciare niente, e si aggiorna da solo.',
                   corpo, css=CSS, script=JS)


def main():
    scadenze = prepara()
    for k in DATI['profili']:
        with open(os.path.join(REPO, 'calendario', k + '.ics'), 'w', encoding='utf-8', newline='') as f:
            f.write(ics(k, scadenze))
    leggere = [{'id': s['id'], 'giorno': s['giorno'], 'fine': s.get('fine'), 'titolo': s['titolo'], 'strumento': s['strumento'], 'nome_strumento': s['nome_strumento'], 'profili': s['profili']} for s in scadenze]
    scrivi('calendario/prossime.json', json.dumps({'verificato': DATI['verificato'], 'scadenze': leggere}, ensure_ascii=False, indent=1) + '\n')
    scrivi('calendario/index.html', pagina(scadenze))
    print(len(scadenze), 'scadenze,', len(DATI['profili']), 'calendari')


if __name__ == '__main__':
    main()
