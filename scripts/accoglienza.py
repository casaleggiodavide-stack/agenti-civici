"""Due pagine per chi porta il Polpo ad altre persone:
- in-classe/: il Palio del Polpo come lezione di educazione civica, con i temi della legge 92/2019 (letta su Normattiva
  il 19/12/2026: art. 2, comma 3, e art. 3 nel testo in vigore dal 23/5/2026);
- per-chi-aiuta/: come usarlo a uno sportello (patronato, CAF, URP, biblioteca, associazione) o per un familiare.

Uso: python3 -I -B scripts/accoglienza.py   (poi scripts/vetrina.py)
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pagina import REPO, casa, cornice, esc, scrivi  # noqa: E402
from vetrina import BASE  # noqa: E402

L92 = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2019-08-20;92'
NOMI = {h.strip('/'): n for b in casa.BRACCIA for n, h in b[4] if not h.startswith('http')}
NOMI.update({'per-te': 'Per te', 'storie': 'Le storie del Polpo'})

# I temi dell'art. 3, comma 1, della legge 92/2019, con la lettera. L'abbinamento ai giochi è una proposta nostra.
TEMI = {
    'a': 'Costituzione e istituzioni',
    'c': 'Cittadinanza digitale',
    'd': 'Elementi fondamentali di diritto',
    'e': 'Educazione ambientale',
    'f': 'Educazione alla legalità',
    'g': 'Beni pubblici comuni',
    'h': 'Protezione civile',
    'h-bis': 'Educazione finanziaria',
}

# gioco: (lettera del tema, strumento per la vita vera, domanda per la discussione)
LEZIONI = {
    'contatore': ('e', 'bollette', 'Quali apparecchi di casa consumano di più, e quando conviene accenderli?'),
    'scadenze': ('d', 'garanzia', 'Perché la legge dà un termine per far valere un diritto? Cosa succede il giorno dopo?'),
    'labirinto': ('d', 'navigatore', 'Qual è stata la strada sbagliata che è costata più giorni, e come si poteva evitarla?'),
    'sportello-aperto': ('a', 'navigatore', 'Per quale pratica non serviva nessun documento? Da dove lo si capisce?'),
    'truffa': ('c', 'truffe', 'Da quale dettaglio avete riconosciuto il messaggio falso? E quello vero che sembrava falso?'),
    'carrello': ('h-bis', 'garanzia', 'Quale trucco del negozio vi ha fatto spendere di più senza che ve ne accorgeste?'),
    'clausola': ('d', 'disdette', 'Perché una clausola firmata può non valere lo stesso?'),
    'indovina-comune': ('a', 'bilancio-comune', 'Quale dato vi ha fatto capire il Comune? Cosa racconta un bilancio di un posto?'),
    'cento-euro': ('a', 'tasse', 'Quale voce di spesa avevate sopravvalutato di più? Perché, secondo voi?'),
    'grafico-bugiardo': ('c', 'storie', 'Con gli stessi numeri, come cambia la storia se cambia il disegno?'),
    'sindaco': ('g', 'bilancio-comune', 'A cosa avete rinunciato per far quadrare i conti? Chi ci ha rimesso?'),
    'piu-o-meno': ('f', 'appalti', 'Perché è utile che tutti possano vedere quanto è costato un contratto pubblico?'),
    'spoglio': ('a', 'voto', 'Perché una scheda con un segno in più è nulla? A cosa serve che il verbale quadri?'),
    'differenzia': ('e', 'raccolta', 'Quale rifiuto avete sbagliato tutti? Dove si controlla la regola del vostro Comune?'),
    'controcorrente': ('e', 'segnalazioni', 'A chi si segnala uno scarico o dei rifiuti lungo un fiume?'),
    'allerta': ('h', 'rischi', 'Quale idea «di buon senso» era quella sbagliata? Quali rischi ha il vostro territorio?'),
}


def giochi_ottiadi():
    s = open(os.path.join(REPO, 'giochi', 'comune', 'ottiadi.js'), encoding='utf-8').read()
    disc = re.findall(r"\{ nome: '((?:[^'\\]|\\.)*)', mestiere:", s)
    giochi = re.findall(r"\{ id: '([^']+)', nome: '((?:[^'\\]|\\.)*)', braccio: (\d)", s)
    return [d.replace("\\'", "'") for d in disc], [(i, n.replace("\\'", "'"), int(b)) for i, n, b in giochi]


CSS_CLASSE = '''
  .tabella-giochi { width: 100%; border-collapse: collapse; font-size: var(--s0); }
  .tabella-giochi th, .tabella-giochi td { text-align: left; vertical-align: top; padding: 10px 12px 10px 0; border-bottom: 1px solid var(--riga); }
  .tabella-giochi th { font-family: var(--cifre); font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--inchiostro-3); font-weight: 500; white-space: nowrap; }
  .tabella-giochi th button { all: unset; cursor: pointer; }
  .tabella-giochi th button::after { content: " ↕"; opacity: .5; }
  .tabella-giochi th[aria-sort="ascending"] button::after { content: " ↑"; opacity: 1; }
  .tabella-giochi th[aria-sort="descending"] button::after { content: " ↓"; opacity: 1; }
  .tabella-giochi td:first-child a { font-weight: 700; }
  .scorri { overflow-x: auto; max-width: 100%; }
  .scorri table { min-width: 640px; }
  @media print { .scorri { overflow: visible; } .scorri table { min-width: 0; } }
  .scheda-classe { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
  .scheda-classe th, .scheda-classe td { border: 1px solid var(--inchiostro-3); padding: 9px 6px; text-align: center; }
  .scheda-classe th:first-child, .scheda-classe td:first-child { text-align: left; width: 26%; }
  .scheda-classe td { height: 34px; }
  @media print {
    body.stampa-scheda .max > *:not(#la-scheda) { display: none !important; }
    body.stampa-scheda #la-scheda { margin: 0; }
    .scheda-classe th, .scheda-classe td { border-color: #000 !important; color: #000 !important; }
    .tabella-giochi th button::after { content: "" !important; }
  }
'''

JS_CLASSE = '''<script>
(() => {
  const t = document.querySelector('.tabella-giochi'), corpo = t.tBodies[0];
  t.querySelectorAll('th button').forEach((b, k) => b.addEventListener('click', () => {
    const th = b.closest('th'), su = th.getAttribute('aria-sort') !== 'ascending';
    t.querySelectorAll('th').forEach((x) => x.removeAttribute('aria-sort'));
    th.setAttribute('aria-sort', su ? 'ascending' : 'descending');
    [...corpo.rows].sort((a, c) => a.cells[k].textContent.localeCompare(c.cells[k].textContent, 'it') * (su ? 1 : -1)).forEach((r) => corpo.append(r));
  }));
  document.getElementById('stampa-scheda').addEventListener('click', () => { document.body.classList.add('stampa-scheda'); print(); });
  addEventListener('afterprint', () => document.body.classList.remove('stampa-scheda'));
})();
</script>'''


def in_classe():
    discipline, giochi = giochi_ottiadi()
    mancanti = [i for i, _, _ in giochi if i not in LEZIONI]
    if mancanti:
        raise SystemExit('in-classe: manca la lezione per ' + ', '.join(mancanti))
    righe = []
    for i, nome, b in sorted(giochi, key=lambda g: (g[2], g[1])):
        lettera, strumento, domanda = LEZIONI[i]
        righe.append(f'<tr><td><a href="../giochi/{i}/">{esc(nome)}</a></td><td>{esc(discipline[b])}</td><td>{esc(TEMI[lettera])} <small>(lett. {lettera})</small></td>'
                     f'<td><a href="../{strumento}/">{esc(NOMI[strumento])}</a></td><td>{esc(domanda)}</td></tr>')
    intest = ''.join(f'<th scope="col"><button type="button">{t}</button></th>' for t in ['Gioco', 'Disciplina', 'Tema della legge', 'Lo strumento vero', 'Una domanda per discutere'])
    scheda = ''.join(f'<th>{esc(d)}</th>' for d in discipline)
    vuote = ''.join('<tr>' + '<td></td>' * (len(discipline) + 2) + '</tr>' for _ in range(8))
    corpo = f'''  <section class="capitolo" aria-labelledby="t-perche">
    <h2 id="t-perche">Perché in classe</h2>
    <p>La legge chiede a ogni scuola almeno 33 ore l'anno di educazione civica, e tra i temi elenca: Costituzione e istituzioni, cittadinanza digitale, elementi di diritto, ambiente, legalità, beni comuni, protezione civile, educazione finanziaria. I sedici giochi del Polpo ne toccano otto con regole e dati veri, ognuno con la sua fonte.</p>
    <div class="riquadri">
      <article class="riquadro"><h3>Niente iscrizioni</h3><p>Si gioca dal telefono o alla lavagna, senza account. Nessuno scrive il proprio nome: in gara si entra con un nome inventato.</p></article>
      <article class="riquadro"><h3>Regole vere</h3><p>Le scadenze, i contenitori dei rifiuti, le clausole che non valgono, i conti di un Comune vengono da norme e dati pubblici: le fonti sono nella pagina di ogni gioco.</p></article>
      <article class="riquadro"><h3>Dal gioco alla vita</h3><p>Dopo ogni prova c'è lo strumento che fa la stessa cosa sul serio: lo stesso controllo che il gioco allena, su un caso vero.</p></article>
    </div>
  </section>
  <section class="capitolo" aria-labelledby="t-lezione">
    <h2 id="t-lezione">Una lezione in cinque passi</h2>
    <p>Sta in un'ora. Per un percorso più lungo, una disciplina per volta: sono otto.</p>
    <ol class="passi-pagina">
      <li><span><b>Scegliete una disciplina.</b> Nella tabella qui sotto ogni gioco ha il suo tema. Per cominciare vanno bene «Truffa o no?» o «Il Polpo differenzia».</span></li>
      <li><span><b>Una partita di prova alla lavagna.</b> Si legge insieme come si gioca. Le regole si scoprono sbagliando: va bene così.</span></li>
      <li><span><b>La sfida del giorno, ognuno per sé o a squadre.</b> È la stessa partita per tutti, quindi i punti si possono confrontare.</span></li>
      <li><span><b>Si discute l'errore più comune.</b> La domanda nella tabella serve a questo. A fine partita molti giochi spiegano il perché delle risposte.</span></li>
      <li><span><b>Si apre lo strumento vero.</b> Un caso inventato insieme, per esempio un acquisto online da restituire, e si guarda cosa dice la regola.</span></li>
    </ol>
  </section>
  <section class="capitolo" aria-labelledby="t-giochi">
    <h2 id="t-giochi">I sedici giochi, tema per tema</h2>
    <p>Il tema è quello dell'articolo 3 della legge 92/2019 a cui il gioco si avvicina di più. L'abbinamento è una nostra proposta: ogni insegnante lo adatta al suo curricolo. Le colonne si ordinano con un tocco.</p>
    <div class="scorri"><table class="tabella-giochi"><thead><tr>{intest}</tr></thead><tbody>
    {''.join(righe)}
    </tbody></table></div>
  </section>
  <section class="capitolo" aria-labelledby="t-classifica">
    <h2 id="t-classifica">La classifica della classe</h2>
    <p>Due modi, tutti e due senza dati personali.</p>
    <div class="riquadri">
      <article class="riquadro"><h3>Con il cartellino</h3><p>Nella pagina del Palio ogni studente manda il suo cartellino: un link con un nome inventato e i voti, niente altro. Chi lo apre lo trova nella sua classifica. Vale sulla fiducia.</p><div class="mosse"><a class="btn btn-primario" href="../giochi/palio/">Il Palio del Polpo</a></div></article>
      <article class="riquadro"><h3>Con carta e penna</h3><p>Una tabella da stampare: una riga per squadra, una colonna per disciplina. In ogni disciplina il massimo è scritto nella pagina del Palio.</p><div class="mosse"><button type="button" class="btn" id="stampa-scheda">Stampa la scheda</button></div></article>
      <article class="riquadro"><h3>L'attestato</h3><p>Chi ha provato almeno un gioco scarica dalla pagina del Palio un attestato con il suo titolo e i suoi punti. Chi li finisce tutti diventa «Cittadino a otto braccia».</p></article>
    </div>
  </section>
  <section class="capitolo" id="la-scheda" aria-labelledby="t-scheda">
    <h2 id="t-scheda">Il Palio della classe</h2>
    <p>Classe ______ · data ____________ · Il Polpo civico</p>
    <div class="scorri"><table class="scheda-classe"><thead><tr><th>Squadra</th>{scheda}<th>Totale</th></tr></thead><tbody>{vuote}</tbody></table></div>
  </section>
  <section class="capitolo" aria-labelledby="t-fonti">
    <h2 id="t-fonti">Le fonti</h2>
    <p><a href="{L92}~art2" target="_blank" rel="noopener">Legge 20 agosto 2019, n. 92, art. 2, comma 3</a>: l'orario dell'educazione civica «non può essere inferiore a 33 ore annue». <a href="{L92}~art3" target="_blank" rel="noopener">Art. 3, comma 1</a>: i temi di riferimento, dalla lettera a) alla lettera h-ter). Lette su Normattiva il 19 dicembre 2026. Le fonti di ogni gioco sono nella sua pagina, sotto il gioco.</p>
    <p class="nota">Il Polpo civico non è un ente di formazione e questa pagina non è un materiale ministeriale: è una traccia che ogni insegnante può cambiare.</p>
  </section>'''
    return cornice('../', 'Il Palio del Polpo in classe: sedici giochi per l’educazione civica',
                   'Una traccia per insegnanti: sedici giochi con regole e dati veri, abbinati ai temi della legge 92/2019 sull’educazione civica, con la lezione in cinque passi, le domande per discutere e la scheda della classe da stampare. Senza iscrizioni.',
                   'Il Polpo civico · per le scuole', 'Il Palio del Polpo in classe',
                   'Sedici giochi per fare educazione civica con regole e dati veri: le scadenze, le truffe, i rifiuti, i conti di un Comune, il voto. Senza account e senza nomi.',
                   corpo, css=CSS_CLASSE, script=JS_CLASSE)


# Gli strumenti che servono più spesso, per tipo di sportello.
SPORTELLI = [
    ('Patronato e CAF', ['mi-spetta', 'isee', 'dichiarazione', 'naspi', 'pensione', 'reversibilita', 'disabilita', 'colf-badanti', 'nascita']),
    ('URP e uffici del Comune', ['navigatore', 'residenza', 'documenti', 'identita-digitale', 'tari', 'imu', 'segnalazioni', 'reclami-pa', 'chiedo-gli-atti']),
    ('Associazioni dei consumatori', ['mi-rimborsano', 'garanzia', 'disdette', 'bollette', 'acqua', 'truffe', 'banca', 'telemarketing', 'lavori-fatti-male']),
    ('Biblioteche, volontari, sportelli sociali', ['per-te', 'liste-attesa', 'sanita', 'rsa', 'amministratore-sostegno', 'soggiorno', 'affitto', 'debiti', 'patrocinio']),
]

CSS_AIUTA = '''
  .pulisci { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; margin-top: 6px; }
  .pulisci output { color: var(--inchiostro-2); font-size: var(--s0); }
  .per-sportello { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); gap: 14px; }
  .per-sportello ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .per-sportello a { color: var(--inchiostro); }
  .locandina { border: 2px solid var(--inchiostro); border-radius: 18px; padding: clamp(24px, 5vw, 56px); max-width: 720px; background: var(--carta); }
  .locandina img { width: 84px; height: 84px; border-radius: 18px; }
  .locandina h3 { font-family: var(--titoli); font-size: clamp(34px, 6vw, 60px); line-height: .95; letter-spacing: -0.045em; margin: 18px 0 12px; }
  .locandina p { font-size: 19px; margin: 0 0 12px; max-width: 34ch; }
  .locandina ul { margin: 0 0 18px; padding-left: 20px; font-size: 17px; display: grid; gap: 4px; }
  .locandina .indirizzo { font-family: var(--cifre); font-size: clamp(13px, 2.2vw, 17px); border-top: 2px solid var(--inchiostro); padding-top: 14px; margin: 0; max-width: none; overflow-wrap: anywhere; }
  .locandina small { display: block; margin-top: 10px; color: var(--inchiostro-3); font-size: 13px; }
  @media print {
    body.stampa-locandina .max > *:not(#da-appendere) { display: none !important; }
    body.stampa-locandina #da-appendere > *:not(.locandina) { display: none !important; }
    body.stampa-locandina .locandina { border-color: #000 !important; background: #fff !important; color: #000 !important; max-width: none; margin-top: 8mm; }
    body.stampa-locandina .locandina * { color: #000 !important; }
  }
'''


def per_chi_aiuta():
    strumenti = sorted({h.strip('/') for b in casa.BRACCIA for _, h in b[4] if not h.startswith('http')} | {'assistente', 'per-te'})
    js = '''<script>
(() => {
  const STRUMENTI = ''' + json.dumps(strumenti) + ''';
  const nostra = (k) => k.startsWith('polpo-') || STRUMENTI.some((s) => k === s || k.startsWith(s + '-') || k.startsWith(s + ':'));
  const esito = document.getElementById('pulito');
  document.getElementById('pulisci').addEventListener('click', () => {
    let n = 0;
    for (const deposito of [localStorage, sessionStorage]) {
      try { for (const k of Object.keys(deposito)) if (nostra(k)) { deposito.removeItem(k); n++; } } catch { /* niente */ }
    }
    esito.textContent = n ? 'Fatto: ' + n + (n === 1 ? ' voce cancellata' : ' voci cancellate') + ' da questo dispositivo.' : 'Non c’era niente da cancellare.';
  });
  document.getElementById('stampa-locandina').addEventListener('click', () => { document.body.classList.add('stampa-locandina'); print(); });
  addEventListener('afterprint', () => document.body.classList.remove('stampa-locandina'));
})();
</script>'''
    gruppi = ''.join(f'<article class="riquadro"><h3>{esc(t)}</h3><ul>' + ''.join(f'<li><a href="../{c}/">{esc(NOMI[c])}</a></li>' for c in voci) + '</ul></article>' for t, voci in SPORTELLI)
    corpo = f'''  <section class="capitolo" aria-labelledby="t-prima">
    <h2 id="t-prima">Prima di ogni persona nuova</h2>
    <p>Il Polpo tiene le risposte sul dispositivo, per ritrovarle alla visita dopo. Su un computer usato per più persone vanno tolte ogni volta: basta un tocco. Si cancellano le risposte di tutti gli strumenti, la scheda «Per te» e i punti dei giochi; non parte e non si salva niente altrove.</p>
    <div class="pulisci"><button type="button" class="btn btn-primario" id="pulisci">Cancella tutto da questo dispositivo</button><output id="pulito" aria-live="polite"></output></div>
  </section>
  <section class="capitolo" aria-labelledby="t-come">
    <h2 id="t-come">Come usarlo con chi hai davanti</h2>
    <ol class="passi-pagina">
      <li><span><b>Parti dalle sue parole.</b> Nella pagina d'ingresso scrivi il problema come lo racconta la persona: il Polpo fa due o tre domande e apre lo strumento giusto, già compilato.</span></li>
      <li><span><b>Guardate insieme il risultato.</b> Ogni esito dice la regola e la fonte. Quando manca un dato, lo strumento lo chiede invece di tirare a indovinare.</span></li>
      <li><span><b>Segnate la scadenza.</b> Ogni data calcolata si aggiunge al calendario del telefono della persona, o si scrive su un foglio: è la cosa che si perde più spesso.</span></li>
      <li><span><b>Stampate la lettera.</b> Ricorsi, reclami e richieste escono pronti da completare e firmare. Non portano il nome del sito: sono documenti della persona.</span></li>
      <li><span><b>Dite cosa resta da fare.</b> Il Polpo non invia pratiche e non decide: decide l'ente. La lettera la manda chi la firma.</span></li>
    </ol>
  </section>
  <section class="capitolo" aria-labelledby="t-limiti">
    <h2 id="t-limiti">Cosa fa e cosa non fa</h2>
    <div class="riquadri">
      <article class="riquadro"><h3>Fa i conti con regole scritte</h3><p>Importi, termini e requisiti vengono da regole scritte come codice e verificate sulle fonti ufficiali alla data indicata in ogni strumento. Nessuna AI che inventa: se manca un dato, lo strumento lo dice.</p></article>
      <article class="riquadro"><h3>Non dà pareri</h3><p>Non sostituisce un patronato, un CAF, un'associazione dei consumatori o un avvocato. Per i casi complessi lo dice e indica a chi rivolgersi.</p></article>
      <article class="riquadro"><h3>Non raccoglie niente</h3><p>Nessuna registrazione, nessun tracciamento, nessun dato inviato: i calcoli avvengono nel browser. Per questo funziona anche su un computer condiviso.</p></article>
      <article class="riquadro"><h3>Si può controllare</h3><p>Il codice è aperto. Se una regola è sbagliata o è cambiata, la segnalazione è benvenuta.</p><div class="mosse"><a class="btn" href="https://github.com/casaleggiodavide-stack/agenti-civici/issues" target="_blank" rel="noopener">Segnala un errore</a></div></article>
    </div>
  </section>
  <section class="capitolo" aria-labelledby="t-frequenti">
    <h2 id="t-frequenti">Da dove partire, sportello per sportello</h2>
    <p>Gli strumenti che servono più spesso. Gli altri sono nella pagina d'ingresso, divisi per le otto braccia.</p>
    <div class="per-sportello">{gruppi}</div>
  </section>
  <section class="capitolo" id="da-appendere" aria-labelledby="t-locandina">
    <h2 id="t-locandina">Da appendere</h2>
    <p>Una locandina per la bacheca o la sala d'attesa. Potete stamparla e usarla liberamente.</p>
    <p class="non-stampare"><button type="button" class="btn" id="stampa-locandina">Stampa la locandina</button></p>
    <div class="locandina">
      <img src="../comune/marchio.svg" alt="">
      <h3>Una multa, una bolletta, un bonus?</h3>
      <p>Il Polpo civico ti dice cosa prevedono le regole, entro quando, e ti prepara la lettera.</p>
      <ul><li>Gratis, senza pubblicità</li><li>Senza registrarti e senza dare i tuoi dati</li><li>Ogni regola con la sua fonte</li></ul>
      <p class="indirizzo">{esc(BASE.split("://", 1)[1].rstrip("/"))}</p>
      <small>Non è un sito della pubblica amministrazione e non dà pareri legali. Promosso dall'Associazione Gianroberto Casaleggio.</small>
    </div>
  </section>'''
    return cornice('../', 'Per chi aiuta gli altri: il Polpo allo sportello',
                   'Per patronati, CAF, URP, biblioteche, associazioni e per chi aiuta un familiare: come usare il Polpo civico con un’altra persona, cancellare le risposte tra una persona e l’altra, stampare le lettere e la locandina.',
                   'Il Polpo civico · per gli sportelli', 'Per chi aiuta gli altri',
                   'Patronati, CAF, uffici per il pubblico, biblioteche, associazioni, o un figlio che aiuta un genitore: il Polpo si può usare insieme a un\'altra persona. Qui c\'è come.',
                   corpo, css=CSS_AIUTA, script=js)


def main():
    scrivi('in-classe/index.html', in_classe())
    scrivi('per-chi-aiuta/index.html', per_chi_aiuta())
    print('in-classe/ e per-chi-aiuta/ scritte')


if __name__ == '__main__':
    main()
