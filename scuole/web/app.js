// Interfaccia di «Le scuole del mio Comune». Tutto gira nel browser: l'elenco dei Comuni, l'indice delle scuole
// e i file di una provincia si caricano solo quando servono; il Comune o la scuola scelti restano sul tuo dispositivo.
import { $, $$, esc, archivio, copia, mailto } from '../src/comune/interfaccia.js';
import { caricaJSON, numeroIt } from '../src/comune/schede.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import {
  indicizza, cerca, cercaScuole, conArticolo, mappaComuni, scuoleComune, scuola, richiesta, periodoDi, dataIt, eCodiceScuola,
  FONTI, VERIFICATO, PERIODI, AVVERTENZA_DATI, AVVERTENZA_NORME,
} from '../src/regole.js';

const DATI = new URL('../dati/', import.meta.url);
const memoria = archivio('scuole-v1');
let elenco = null, indiceScuole = null, comuniMappa = null;
const caricaElenco = async () => (elenco ||= indicizza(await caricaJSON(new URL('comuni.json', DATI))));
const caricaScuole = async () => (indiceScuole ||= await caricaJSON(new URL('scuole.json', DATI)));
const provincia = (sigla) => caricaJSON(new URL(`p/${sigla}.json`, DATI));
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const fonte = (f, testo) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(testo || f.titolo)}</a>`;
const lisci = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
const plurale = (n, uno, molti) => `${numeroIt(n)} ${n === 1 ? uno : molti}`;
const pct = (x) => (x === null || x === undefined ? '—' : `${Math.round(x)}%`);
const NORME_BREVI = {
  competenze: 'legge 23/1996, art. 3', edr: 'l.r. FVG 21/2019', agibilita: 'd.P.R. 380/2001, art. 24', collaudo: 'd.P.R. 380/2001, art. 67',
  attivita67: 'd.P.R. 151/2011, all. I, attività 67', scia: 'd.P.R. 151/2011, art. 4', rinnovo: 'd.P.R. 151/2011, art. 5',
  termineAntincendio: 'd.l. 244/2016, art. 4, c. 2', dm2026: 'DM Interno 31/3/2026', sismica: 'OPCM 3274/2003, art. 2, c. 3',
  sismicaScuole: 'd.l. 8/2017, art. 20-bis', barriere: 'd.P.R. 503/1996, art. 23', dvr: 'd.lgs. 81/2008, art. 17',
  emergenza: 'd.lgs. 81/2008, art. 43', interventi: 'd.lgs. 81/2008, art. 18, c. 3', accesso: 'd.lgs. 33/2013, art. 5',
};
const norma = (k) => fonte(FONTI[k], NORME_BREVI[k]);

// ---------- la ricerca ----------

$('#questionario').innerHTML = `
  <section class="sezione" id="s-cerca">
    <h2>Il tuo Comune o la tua scuola</h2>
    <div class="domanda cerca-ente">
      <label for="cerca">Scrivi il nome del Comune, oppure il nome o il codice meccanografico di una scuola statale</label>
      <input type="text" id="cerca" placeholder="es. Treviso, liceo Canova, RMIC8DZ00R" autocomplete="off" aria-controls="risultati" enterkeyhint="search">
      <ul class="risultati-enti" id="risultati" hidden></ul>
    </div>
    <p class="aiuto">Il codice meccanografico ha 10 caratteri e si trova sul sito della scuola o nelle sue comunicazioni. Se ci sono più Comuni con lo stesso nome, aggiungi la sigla della provincia: «Castro LE».</p>
  </section>`;
const campo = $('#cerca'), lista = $('#risultati');

let attesa, trovati = [];
campo.addEventListener('focus', () => { caricaElenco().catch(() => {}); });
campo.addEventListener('input', () => { clearTimeout(attesa); attesa = setTimeout(suggerisci, 140); });
campo.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); if (trovati[0]) scegli(trovati[0]); }
  if (e.key === 'ArrowDown') { e.preventDefault(); $('button:not([disabled])', lista)?.focus(); }
});

async function suggerisci() {
  const q = campo.value.trim();
  if (q.length < 2) { lista.hidden = true; return; }
  lista.hidden = false;
  if (!elenco) lista.innerHTML = '<li><button type="button" disabled>Carico l\'elenco dei Comuni…</button></li>';
  try {
    const idx = await caricaElenco();
    const comuni = eCodiceScuola(q) ? [] : cerca(idx, q, 6).map((r) => ({ tipo: 'comune', ...r }));
    let scuoleTrovate = [];
    if (q.length >= 3) {
      if (!indiceScuole) lista.innerHTML = righe(comuni) + '<li><button type="button" disabled>Cerco anche tra le scuole…</button></li>';
      const ind = await caricaScuole();
      comuniMappa ||= mappaComuni(idx);
      scuoleTrovate = cercaScuole(ind, q, comuni.length ? 5 : 8, comuniMappa).map((r) => ({ tipo: 'scuola', ...r }));
      if (campo.value.trim() !== q) return;
    }
    trovati = [...comuni, ...scuoleTrovate];
    lista.innerHTML = trovati.length ? righe(trovati) : '<li><button type="button" disabled>Nessun Comune o scuola con questo nome: controlla come è scritto.</button></li>';
    $$('[data-i]', lista).forEach((b) => b.addEventListener('click', () => scegli(trovati[Number(b.dataset.i)])));
  } catch {
    lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco.</button></li>';
  }
}

function righe(elementi) {
  return elementi.map((r, i) => r.tipo === 'comune'
    ? `<li><button type="button" data-i="${i}">${esc(r.nome)}<small>${esc(`Comune · ${r.sigla} · ${r.regione}${r.edifici ? ` · ${plurale(r.edifici, 'edificio scolastico', 'edifici scolastici')}` : ''}`)}</small></button></li>`
    : `<li><button type="button" data-i="${i}">${esc(r.nome)}<small>${esc(`Scuola ${r.codice} · ${r.comune} (${r.sigla})${r.attiva ? '' : ' · codice non più attivo'}`)}</small></button></li>`).join('');
}

const scegli = (r) => (r.tipo === 'comune' ? apriComune(r.istat) : apriScuola(r.codice));

// ---------- apertura ----------

let corrente = null; // l'esito mostrato, per aprire le schede degli edifici

async function apriComune(istat, scorri = true) {
  lista.hidden = true;
  const box = $('#esito');
  box.innerHTML = '<section class="pannello"><p>Carico gli edifici…</p></section>';
  try {
    const idx = await caricaElenco();
    const voce = idx.righe.find((r) => r.istat === istat);
    if (!voce) { box.innerHTML = '<section class="pannello"><p>Non trovo questo Comune nell\'elenco.</p></section>'; return; }
    campo.value = `${voce.nome} (${voce.sigla})`;
    const prov = ['TN', 'BZ'].includes(voce.sigla) ? null : await provincia(voce.sigla);
    const s = scuoleComune({ elenco: idx, province: prov ? { [voce.sigla]: prov } : {} }, istat, new Date());
    corrente = s;
    memoria.scrivi({ istat });
    try { history.replaceState(null, '', `#istat=${istat}`); } catch { /* pagina incorporata */ }
    box.innerHTML = disegnaComune(s);
    attiva(box);
    if (scorri) box.scrollIntoView({ block: 'start', behavior: lisci() });
  } catch (e) {
    box.innerHTML = `<section class="pannello"><p>Non riesco a caricare i dati di questo Comune. Riprova tra poco.</p><p><small>${esc(e.message)}</small></p></section>`;
  }
}

async function apriScuola(codice, scorri = true) {
  lista.hidden = true;
  const box = $('#esito');
  box.innerHTML = '<section class="pannello"><p>Carico la scuola…</p></section>';
  try {
    const [idx, ind] = await Promise.all([caricaElenco(), caricaScuole()]);
    const riga = ind.scuole.find((r) => r[0] === codice);
    const sigla = riga ? idx.righe.find((r) => r.istat === riga[2])?.sigla : null;
    const prov = sigla && !['TN', 'BZ'].includes(sigla) ? await provincia(sigla) : null;
    const s = scuola({ elenco: idx, scuole: ind, province: prov ? { [sigla]: prov } : {} }, codice, new Date());
    corrente = s;
    if (s.trovato) {
      campo.value = `${s.scuola?.nome || codice} (${codice})`;
      memoria.scrivi({ scuola: codice });
      try { history.replaceState(null, '', `#scuola=${codice}`); } catch { /* pagina incorporata */ }
    }
    box.innerHTML = disegnaScuola(s);
    attiva(box);
    if (scorri) box.scrollIntoView({ block: 'start', behavior: lisci() });
  } catch (e) {
    box.innerHTML = `<section class="pannello"><p>Non riesco a caricare i dati di questa scuola. Riprova tra poco.</p><p><small>${esc(e.message)}</small></p></section>`;
  }
}

const a = (nome) => (/^[Aa]/.test(nome) ? 'Ad' : 'A');
const occhiello = (s) => `Anagrafe dell'edilizia scolastica ${s.dati.edilizia?.anno || ''} · dati al ${dataIt(s.dati.edilizia?.dati_al)} · ${s.comune.sigla} · ${s.comune.regione}`;

// ---------- il Comune ----------

function disegnaComune(s) {
  if (!s.trovato) return '<section class="pannello"><p>Non trovo questo Comune.</p></section>';
  const c = s.comune;
  if (s.esito === 'fuori' || s.esito === 'serve_dato') {
    return `<section class="pannello verdetto" data-tono="neutro"><p class="occhiello">${esc(`${c.sigla} · ${c.regione}`)}</p><p class="titolo">${esc(s.esito === 'fuori' ? `${c.nome}: scuole delle Province autonome` : 'Serve un dato')}</p><p>${esc(s.motivo)}</p></section>`;
  }
  if (s.esito === 'nessuno') {
    return `<section class="pannello verdetto" data-tono="neutro"><p class="occhiello">${esc(occhiello(s))}</p><p class="titolo">${esc(`${a(c.nome)} ${c.nome} l'Anagrafe non indica edifici di scuole statali`)}</p>
      <p>${esc(s.motivo)} ${s.scuole.length ? esc(`L'anagrafe delle scuole indica però ${plurale(s.scuole.length, 'scuola', 'scuole')}: i loro edifici possono non essere ancora registrati.`) : 'Molti piccoli Comuni non hanno scuole: i ragazzi vanno in quelle dei Comuni vicini.'}</p>
      ${s.scuole.length ? `<ul class="scuole-ed">${s.scuole.map((x) => `<li><button type="button" class="link" data-scuola="${esc(x.codice)}">${esc(x.nome)}</button><small>${esc(`${x.codice} · ${x.ordineNome}`)}</small></li>`).join('')}</ul>` : ''}
      <p>Per sapere dove vanno i bambini e i ragazzi del Comune, e chi è il proprietario degli edifici, puoi chiedere al Comune: <a href="${esc(altroStrumento('chiedo-gli-atti'))}">prepara la richiesta con Chiedo gli atti</a>.</p></section>${spiegazioni()}`;
  }
  const perEnte = [
    s.perEnte.comune && `${plurale(s.perEnte.comune, 'edificio', 'edifici')} di competenza del Comune`,
    s.perEnte.provincia && `${plurale(s.perEnte.provincia, 'edificio', 'edifici')} di competenza ${conArticolo(s.enti.find((e) => e.tipo === 'provincia')?.nome || 'Provincia o Città metropolitana')}`,
    s.perEnte.entrambi && `${plurale(s.perEnte.entrambi, 'edificio', 'edifici')} con scuole di entrambi`,
    s.perEnte.nd && `${plurale(s.perEnte.nd, 'edificio', 'edifici')} senza ente indicato dalla legge`,
  ].filter(Boolean).join(', ');
  return `
  <section class="pannello verdetto" data-tono="neutro" aria-labelledby="t-comune">
    <p class="occhiello">${esc(occhiello(s))}</p>
    <h2 class="titolo" id="t-comune" tabindex="-1">${esc(`${a(c.nome)} ${c.nome} ${s.n === 1 ? 'un edificio' : `${numeroIt(s.n)} edifici`} di scuole statali`)}</h2>
    <p>${esc(`${perEnte}.`)} Per ogni edificio trovi i documenti che l'ente proprietario ha indicato al Ministero e, dove un dato manca, la norma, chi ne risponde e la richiesta pronta.</p>
    <div class="cifre">
      <div><b>${numeroIt(s.n)}</b><span>edifici</span></div>
      <div><b>${numeroIt(s.scuoleAttive)}</b><span>scuole attive nel 2026/27</span></div>
      <div><b>${numeroIt(s.alunni)}</b><span>alunni nel 2024/25</span></div>
      <div><b>${numeroIt(s.classi)}</b><span>classi e sezioni nel 2024/25</span></div>
    </div>
    <p><small>${esc(AVVERTENZA_DATI)}</small></p>
  </section>

  <section class="pannello" aria-labelledby="t-confronto">
    <p class="occhiello">Su 100 edifici del Comune</p>
    <h2 id="t-confronto">Quanti edifici hanno i documenti</h2>
    <p>La barra è la quota di edifici del Comune con «sì» nella banca dati. Le tacche sono la mediana dei ${s.medianeComuni.provincia ? numeroIt(s.medianeComuni.provincia) : ''} Comuni della provincia e dei ${s.medianeComuni.regione ? numeroIt(s.medianeComuni.regione) : ''} Comuni della Regione: metà dei Comuni sta sopra, metà sotto.</p>
    <ul class="confronti">${s.indicatori.map(barraIndicatore).join('')}</ul>
    <p class="legenda"><span><i style="background:var(--inchiostro-2)"></i>${esc(c.nome)}</span><span><i style="background:var(--accento)"></i>mediana della provincia</span><span><i style="background:var(--inchiostro-3)"></i>mediana della Regione</span></p>
    <p><small>La verifica di vulnerabilità sismica e gli interventi di adeguamento o miglioramento sismico non sono negli open data del Ministero: li trovi nella scheda di ogni edificio, con la richiesta pronta. Il collaudo statico è fermo al 2018/19, l'ultimo anno pubblicato.</small></p>
  </section>

  <div class="due">
    <section class="pannello" aria-labelledby="t-chi">
      <p class="occhiello">Legge 23/1996, art. 3</p>
      <h2 id="t-chi">Chi risponde degli edifici</h2>
      <ul class="enti-resp">${s.enti.map((e) => `<li><b>${esc(e.nome)}</b>${esc(`per ${e.per}`)}<br>${e.pec ? `PEC <a href="mailto:${esc(e.pec)}">${esc(e.pec)}</a>` : `PEC non trovata: cercala su ${fonte(FONTI.indicepa, 'IndicePA')}`}${e.sito ? ` · <a href="${esc(e.sito)}" target="_blank" rel="noopener">sito</a>` : ''}</li>`).join('')}</ul>
      <p><small>${norma('competenze')}${['GO', 'PN', 'TS', 'UD'].includes(c.sigla) ? ` · in Friuli Venezia Giulia ${norma('edr')}` : ''}${c.sigla === 'AO' ? ' · in Valle d\'Aosta le funzioni delle Province le esercita la Regione' : ''}. Il documento di valutazione dei rischi e il piano di evacuazione li tiene invece la scuola.</small></p>
    </section>
    <section class="pannello" aria-labelledby="t-scad">
      <p class="occhiello">Prevenzione incendi negli edifici scolastici</p>
      <h2 id="t-scad">Le scadenze per gli edifici non adeguati</h2>
      ${scadenze(s.scadenze)}
      <p><small>${norma('dm2026')} · ${norma('termineAntincendio')}. ${esc(AVVERTENZA_NORME)}</small></p>
    </section>
  </div>

  <section class="pannello" aria-labelledby="t-edifici">
    <p class="occhiello">${esc(plurale(s.n, 'edificio', 'edifici'))} · tocca i titoli delle colonne per ordinare</p>
    <h2 id="t-edifici">Gli edifici, uno per uno</h2>
    <p>Apri un edificio per vedere tutti i dati, cosa dice la norma su quelli che mancano e la richiesta di accesso civico pronta.</p>
    <div class="scorri"><table class="tabella" id="tab-edifici">
      <thead><tr>
        <th scope="col" data-k="indirizzo" aria-sort="ascending"><button type="button">Edificio</button></th>
        <th scope="col" data-k="alunni"><button type="button">Alunni</button></th>
        <th scope="col" data-k="anno"><button type="button">Costruito</button></th>
        <th scope="col" data-k="agib"><button type="button">Agibilità</button></th>
        <th scope="col" data-k="antincendio"><button type="button">Antincendio</button></th>
        <th scope="col" data-k="barriere"><button type="button">Barriere</button></th>
        <th scope="col" data-k="chiedere"><button type="button">Da chiedere</button></th>
      </tr></thead>
      <tbody>${righeEdifici(s.edifici, 'indirizzo', 1)}</tbody>
    </table></div>
  </section>
  <div id="scheda-edificio"></div>
  ${periodi(s)}
  ${spiegazioni()}
  ${fonti(s)}`;
}

function barraIndicatore(i) {
  const tacca = (v, cls, nome) => (v === null || v === undefined ? '' : `<span class="tacca ${cls}" style="left:calc(${Math.min(100, v)}% - 1.5px)" title="${esc(`${nome}: ${pct(v)}`)}"></span>`);
  return `<li><div class="testa"><b>${esc(i.nome)}</b><span class="val">${esc(`${numeroIt(i.si)} su ${numeroIt(i.n)} · ${pct(i.quota)}`)}</span></div>
    <div class="pista" role="img" aria-label="${esc(`${i.nome}: ${pct(i.quota)} degli edifici; mediana della provincia ${pct(i.medianaProvincia)}, della Regione ${pct(i.medianaRegione)}`)}"><span class="pieno" style="width:${Math.max(0.5, i.quota || 0)}%"></span>${tacca(i.medianaProvincia, 'prov', 'Mediana della provincia')}${tacca(i.medianaRegione, 'reg', 'Mediana della Regione')}</div>
    <small>${esc(`Mediana della provincia ${pct(i.medianaProvincia)}${i.confrontoProvincia ? ` (${i.confrontoProvincia.parola})` : ''} · della Regione ${pct(i.medianaRegione)}`)}</small></li>`;
}

function scadenze(lista) {
  return `<ul class="scadenze">${lista.map((x) => `<li class="${x.passata ? 'scaduta' : ''}"><span class="quando">${esc(dataIt(x.data))}<small>${x.passata ? 'passata' : 'da rispettare'}</small></span><span class="cosa"><b>${esc(x.titolo)}</b><span>${esc(x.testo)}</span>${x.passata ? '' : pulsantiCalendario({ titolo: x.titolo, data: x.data, descrizione: `${x.testo} Promemoria creato con Le scuole del mio Comune: verifica sempre il testo vigente.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul>`;
}

function periodi(s) {
  const tot = s.n || 1;
  const ordine = [...PERIODI.map(([, p]) => p), 'non indicato'].filter((p) => s.periodi[p]);
  return `<section class="pannello" aria-labelledby="t-periodi">
    <p class="occhiello">Quando sono stati costruiti</p>
    <h2 id="t-periodi">L'età degli edifici</h2>
    <ul class="barre">${ordine.map((p) => `<li><div class="testa"><b>${esc(p)}</b><span class="val">${esc(plurale(s.periodi[p], 'edificio', 'edifici'))}</span></div><div class="pista"><span class="pieno" style="width:${(100 * s.periodi[p]) / tot}%"></span></div></li>`).join('')}</ul>
    <p><small>Anno o periodo indicati dall'ente proprietario. L'età da sola non dice se un edificio è sicuro: contano le verifiche e i lavori fatti dopo.</small></p>
  </section>`;
}

// ---------- la scuola ----------

function disegnaScuola(s) {
  if (!s.trovato) return `<section class="pannello verdetto" data-tono="neutro"><p class="titolo">Scuola non trovata</p><p>${esc(s.motivo || '')}</p></section>`;
  if (s.esito === 'serve_dato') return `<section class="pannello verdetto" data-tono="forse"><p class="titolo">Serve un dato</p><p>${esc(s.motivo)}</p></section>`;
  const x = s.scuola, c = s.comune;
  return `
  <section class="pannello verdetto" data-tono="neutro" aria-labelledby="t-scuola">
    <p class="occhiello">${esc(occhiello(s))}</p>
    <h2 class="titolo" id="t-scuola" tabindex="-1">${esc(x.nome)}</h2>
    <p>${esc(`${x.tipo || x.ordineNome}, codice ${x.codice}, ${x.indirizzo ? `${x.indirizzo}, ` : ''}${c.nome} (${c.sigla}).`)} ${x.nomeIstituto && x.istituto !== x.codice ? esc(`Fa parte dell'istituto ${x.nomeIstituto} (${x.istituto}).`) : ''} ${x.attiva ? '' : '<b>Il codice non risulta più attivo nel 2026/27</b>: la scuola può essere stata accorpata a un altro istituto.'}</p>
    <div class="cifre">
      <div><b>${x.alunni !== null && x.alunni !== undefined ? numeroIt(x.alunni) : '—'}</b><span>alunni nel 2024/25</span></div>
      <div><b>${x.classi !== null && x.classi !== undefined ? numeroIt(x.classi) : '—'}</b><span>classi o sezioni nel 2024/25</span></div>
      <div><b>${numeroIt(s.edifici.length)}</b><span>${s.edifici.length === 1 ? 'edificio' : 'edifici'} nell'Anagrafe</span></div>
    </div>
    <p class="azioni-doc">${x.sito ? `<a class="btn" href="${esc(x.sito)}" target="_blank" rel="noopener">Sito della scuola</a>` : ''}<a class="btn" href="${esc(x.scuolaInChiaro)}" target="_blank" rel="noopener">Scheda su Scuola in Chiaro</a><button type="button" class="btn" data-comune="${esc(c.istat)}">Tutte le scuole di ${esc(c.nome)}</button></p>
    ${s.codicePrima ? `<p><small>${esc(`Questo codice è nuovo: gli edifici sono quelli registrati con il codice precedente ${s.codicePrima}, nello stesso Comune, stesso indirizzo e stesso ordine di scuola.`)}</small></p>` : ''}
    ${s.esito === 'senza_edifici' ? `<p>${esc(s.motivo)}</p>` : ''}
    <p><small>${esc(AVVERTENZA_DATI)}</small></p>
  </section>
  ${s.edifici.map((e) => schedaEdificio(e)).join('')}
  ${spiegazioni()}
  ${fonti(s)}`;
}

// ---------- la scheda di un edificio ----------

const STATO = { si: 'sì', no: 'no', parte: 'in parte', manca: 'non indicato', discorde: 'non concorda', non_pubblicato: 'non pubblicato', non_richiesto: 'non richiesto', assente: 'non presente' };

function schedaEdificio(e) {
  const titolo = `Edificio ${e.indirizzo || e.id}`;
  const daEnte = e.responsabile.enti.length ? e.responsabile.enti : [null];
  const lettere = e.daChiedere.length ? daEnte.map((ente, i) => {
    const r = richiesta(e, ente);
    return `<div class="lettera-box"><h3>${esc(`Richiesta di accesso civico ${conArticolo(ente ? ente.nome : 'l\'ente proprietario', 'a')}`)}</h3>
      <p><small>${esc(`${plurale(r.documenti, 'documento', 'documenti')} da chiedere. Completa i dati tra parentesi quadre: restano sul tuo dispositivo. Invia dalla tua PEC o, se l'ente lo accetta, dalla tua email.`)}</small></p>
      <textarea class="lettera" id="lettera-${esc(e.id)}-${i}" aria-label="Testo della richiesta">${esc(r.testo)}</textarea>
      <p class="azioni-doc"><button type="button" class="btn btn-primario" data-copia="lettera-${esc(e.id)}-${i}">Copia il testo</button>${r.destinatario ? `<a class="btn" data-pec="lettera-${esc(e.id)}-${i}" data-a="${esc(r.destinatario)}" data-oggetto="${esc(r.oggetto)}" href="${esc(mailto(r.destinatario, r.oggetto, r.testo))}">Apri la mail alla PEC</a>` : ''}<a class="btn" href="${esc(altroStrumento('chiedo-gli-atti'))}">Riesame e ricorsi con Chiedo gli atti</a><span class="avviso-copia" aria-live="polite"></span></p></div>`;
  }).join('') : '<p>La banca dati indica tutti i documenti che l\'ente deve avere. Restano da vedere la verifica sismica e gli eventuali lavori, che il Ministero non pubblica: chiedili se ti servono.</p>';
  const scuolaContatti = e.scuole.filter((x) => x.email || x.sito);
  return `
  <section class="pannello" id="ed-${esc(e.id)}" aria-labelledby="t-ed-${esc(e.id)}">
    <p class="occhiello">${esc(`Codice edificio ${e.id}${e.anno ? ` · costruito nel ${e.anno}` : e.periodo ? ` · costruito ${e.periodo}` : ''}${e.zona ? ` · zona sismica ${e.zona}` : ''}`)}</p>
    <h2 id="t-ed-${esc(e.id)}" tabindex="-1">${esc(titolo)}</h2>
    <ul class="scuole-ed">${e.scuole.map((x) => `<li><b>${esc(x.nome)}</b> <small>${esc(`${x.codice} · ${x.ordineNome}${x.alunni !== null && x.alunni !== undefined ? ` · ${plurale(x.alunni, 'alunno', 'alunni')} in ${plurale(x.classi, 'classe', 'classi')} (2024/25)` : ''}${x.edifici.length > 1 ? ` · usa ${x.edifici.length} edifici` : ''}${x.attiva ? '' : ' · codice non più attivo'}`)}</small></li>`).join('')}</ul>
    <div class="voci">${e.voci.map((v) => `<article class="ind" data-tono="${v.tono}">
      <h3>${esc(v.titolo)} <span class="stato" data-s="${v.stato}">${esc(STATO[v.stato] || v.stato)}</span></h3>
      ${v.valore !== (STATO[v.stato] || v.stato) ? `<p class="valore">${esc(v.valore)}</p>` : ''}
      <p>${esc(v.spiega)}</p>
      ${v.id === 'vulnerabilita' && e.scuole.some((x) => x.sito) ? `<p>${e.scuole.filter((x) => x.sito).slice(0, 2).map((x) => `<a href="${esc(x.sito)}" target="_blank" rel="noopener">${esc(`Sito di ${x.nome}`)}</a>`).join(' · ')}</p>` : ''}
      ${v.chiedi ? `<p class="chi">${esc(v.chi === 'scuola' ? 'Si chiede alla scuola' : `Si chiede ${e.responsabile.enti.map((x) => conArticolo(x.nome, 'a')).join(' o ') || 'all\'ente proprietario'}`)}</p>` : ''}
      <p class="norme">${v.norme.map(norma).join(' · ')}</p>
    </article>`).join('')}</div>
    <h3>Altri dati pubblicati</h3>
    <dl class="altri">${e.altri.map(([k, val]) => `<dt>${esc(k)}</dt><dd>${esc(val)}</dd>`).join('')}</dl>
    <h3>Chi risponde dell'edificio</h3>
    <ul class="enti-resp">${e.responsabile.enti.map((x) => `<li><b>${esc(x.nome)}</b>${esc(`per ${x.per}`)}${x.pec ? ` · PEC <a href="mailto:${esc(x.pec)}">${esc(x.pec)}</a>` : ` · PEC: cercala su ${fonte(FONTI.indicepa, 'IndicePA')}`}</li>`).join('')}${e.responsabile.nota ? `<li>${esc(e.responsabile.nota)}</li>` : ''}${e.responsabile.valle ? `<li>${esc(e.responsabile.valle)}</li>` : ''}</ul>
    ${e.daChiedereScuola.length && scuolaContatti.length ? `<p><small>${esc('Il documento di valutazione dei rischi e il piano di evacuazione si chiedono alla scuola:')} ${scuolaContatti.slice(0, 2).map((x) => (x.email ? `<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>` : `<a href="${esc(x.sito)}" target="_blank" rel="noopener">${esc(x.nome)}</a>`)).join(' · ')}</small></p>` : ''}
    <h3>Chiedi i documenti</h3>
    <p>L'accesso civico generalizzato è gratuito, non serve spiegare perché e l'ente risponde entro 30 giorni (${norma('accesso')}). Prima guarda se i documenti sono già pubblicati sul sito dell'ente o della scuola.</p>
    ${lettere}
  </section>`;
}

// ---------- spiegazioni e fonti ----------

function spiegazioni() {
  return `
  <section class="pannello" aria-labelledby="t-cosa">
    <p class="occhiello">In breve</p>
    <h2 id="t-cosa">Cosa sono questi documenti</h2>
    <dl class="glossario">
      <dt>Agibilità</dt><dd>Attesta che l'edificio è sicuro, salubre e conforme al progetto. Oggi si fa con una segnalazione certificata allo sportello unico per l'edilizia. ${norma('agibilita')}</dd>
      <dt>Prevenzione incendi</dt><dd>Le scuole con più di 100 persone presenti sono controllate dai Vigili del fuoco: l'ente presenta una SCIA (prima c'era il certificato, CPI) e ogni cinque anni l'attestazione di rinnovo. ${norma('attivita67')} · ${norma('rinnovo')}</dd>
      <dt>Collaudo statico</dt><dd>Un ingegnere o architetto che non ha lavorato all'opera certifica che la struttura regge. Serve per l'agibilità. ${norma('collaudo')}</dd>
      <dt>Verifica sismica</dt><dd>Dice quanto l'edificio resiste a un terremoto. Spetta al proprietario; i documenti vanno pubblicati sulla home page del sito della scuola. ${norma('sismica')} · ${norma('sismicaScuole')}</dd>
      <dt>Barriere architettoniche</dt><dd>Gli edifici scolastici devono poter essere usati anche da chi ha difficoltà a camminare. ${norma('barriere')}</dd>
    </dl>
    <ol class="passi">
      <li><b>Guarda i siti</b> della scuola e dell'ente: alcuni documenti, come le verifiche sismiche, devono essere pubblicati.</li>
      <li><b>Chiedi all'ente proprietario</b> quelli che non trovi, con la richiesta pronta nella scheda dell'edificio. Gli interventi sull'edificio spettano a lui, anche quando li segnala la scuola (${norma('interventi')}).</li>
      <li><b>Se non risponde entro 30 giorni</b> o rifiuta, puoi chiedere il riesame: <a href="${esc(altroStrumento('chiedo-gli-atti'))}">Chiedo gli atti</a> ti prepara il testo.</li>
      <li><b>Guarda i lavori finanziati</b> nel tuo Comune, compresi quelli sulle scuole: <a href="${esc(altroStrumento('progetti-comune'))}">I fondi europei nel mio Comune</a>.</li>
    </ol>
  </section>`;
}

function fonti(s) {
  const d = s.dati;
  return `<p class="fonti"><small>Dati: ${fonte(FONTI.edilizia, 'Anagrafe dell\'edilizia scolastica')} ${esc(d.edilizia?.anno || '')} (dati al ${esc(dataIt(d.edilizia?.dati_al))}; collaudo statico ${esc(d.edilizia?.collaudo_anno || '2018/19')}), ${fonte(FONTI.studenti, 'alunni e classi')} ${esc(d.studenti?.anno || '')}, ${fonte(FONTI.scuole, 'anagrafe delle scuole statali')} ${esc(d.anagrafe?.anno || '')}, Ministero dell'Istruzione e del Merito, licenza ${fonte(FONTI.licenza, 'IODL 2.0')}. PEC degli enti: ${fonte(FONTI.indicepa, 'IndicePA')}. Mediane: tra i Comuni con almeno un edificio scolastico statale. Quando le schede delle scuole nello stesso edificio dicono cose diverse il dato è «non concorda» e non conta come «sì». Norme verificate il ${esc(dataIt(VERIFICATO))}.</small></p>`;
}

// ---------- tabella degli edifici ----------

let righeTab = [];
const ORDINE_STATO = { si: 3, parte: 2, discorde: 1, no: 0, manca: -1 };
function righeEdifici(edifici, chiave, verso) {
  righeTab = edifici.map((e) => {
    const st = (id) => e.voci.find((v) => v.id === id)?.stato;
    return {
      id: e.id, indirizzo: e.indirizzo, scuole: e.scuole, alunni: e.numeri?.alunni ?? null, esatto: e.numeri?.esatto ?? true, anno: e.anno || null, periodo: periodoDi(e),
      agib: st('agib'), antincendio: st('antincendio'), barriere: st('barriere'), chiedere: e.daChiedere.filter((x) => !['vulnerabilita', 'adeguamento'].includes(x)).length,
    };
  });
  return ordinaEdifici(chiave, verso);
}
function ordinaEdifici(chiave, verso) {
  const val = (r) => (['agib', 'antincendio', 'barriere'].includes(chiave) ? ORDINE_STATO[r[chiave]] ?? -2 : r[chiave]);
  const righe = [...righeTab].sort((x, y) => {
    const va = val(x), vb = val(y);
    if (typeof va === 'string' || typeof vb === 'string') return String(va || '￿').localeCompare(String(vb || '￿')) * verso;
    return ((va ?? -Infinity) - (vb ?? -Infinity)) * verso;
  });
  const cella = (s) => `<span class="stato" data-s="${s}">${esc(STATO[s] || '—')}</span>`;
  return righe.map((r) => `<tr>
    <td><button type="button" class="link" data-edificio="${esc(r.id)}">${esc(r.indirizzo || r.id)}</button><small>${esc(r.scuole.map((x) => x.nome).join(' · '))}</small></td>
    <td class="n" data-e="Alunni">${r.alunni !== null ? numeroIt(r.alunni) : '—'}${r.alunni !== null && !r.esatto ? '<small>scuole anche in altri edifici</small>' : ''}</td>
    <td class="n" data-e="Costruito">${esc(r.anno ? String(r.anno) : r.periodo)}</td>
    <td data-e="Agibilità">${cella(r.agib)}</td>
    <td data-e="Antincendio">${cella(r.antincendio)}</td>
    <td data-e="Barriere">${cella(r.barriere)}</td>
    <td class="n" data-e="Da chiedere">${r.chiedere ? plurale(r.chiedere, 'documento', 'documenti') : 'niente oltre la sismica'}</td>
  </tr>`).join('') || '<tr><td colspan="7">Nessun edificio.</td></tr>';
}

// ---------- eventi ----------

function attiva(box) {
  const t = $('#tab-edifici', box);
  if (t) {
    $$('th button', t).forEach((b) => b.addEventListener('click', () => {
      const th = b.closest('th');
      const k = th.dataset.k;
      const testo = ['indirizzo'].includes(k);
      const scendi = th.getAttribute('aria-sort') ? th.getAttribute('aria-sort') === 'ascending' : !testo;
      $$('th', t).forEach((x) => x.removeAttribute('aria-sort'));
      th.setAttribute('aria-sort', scendi ? 'descending' : 'ascending');
      $('tbody', t).innerHTML = ordinaEdifici(k, scendi ? -1 : 1);
    }));
  }
  collegaPulsanti(box);
}

function collegaPulsanti(box) {
  $$('[data-copia]', box).forEach((b) => { if (b.dataset.legato) return; b.dataset.legato = '1'; b.addEventListener('click', () => copia($(`#${b.dataset.copia}`).value, b.parentElement.querySelector('.avviso-copia'))); });
  $$('[data-pec]', box).forEach((l) => { if (l.dataset.legato) return; l.dataset.legato = '1'; l.addEventListener('click', () => { l.href = mailto(l.dataset.a, l.dataset.oggetto, $(`#${l.dataset.pec}`).value); }); });
  $$('[data-ics]', box).forEach((b) => { if (b.dataset.legato) return; b.dataset.legato = '1'; b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))); });
  $$('[data-scuola]', box).forEach((b) => { if (b.dataset.legato) return; b.dataset.legato = '1'; b.addEventListener('click', () => apriScuola(b.dataset.scuola)); });
  $$('[data-comune]', box).forEach((b) => { if (b.dataset.legato) return; b.dataset.legato = '1'; b.addEventListener('click', () => apriComune(b.dataset.comune)); });
}

$('#esito').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-edificio]');
  if (!b || !corrente?.edifici) return;
  const e = corrente.edifici.find((x) => x.id === b.dataset.edificio);
  const posto = $('#scheda-edificio');
  if (!e || !posto) return;
  posto.innerHTML = schedaEdificio(e);
  collegaPulsanti(posto);
  posto.scrollIntoView({ block: 'start', behavior: lisci() });
  $(`#t-ed-${e.id}`)?.focus({ preventScroll: true });
});

// ---------- esempi, memoria, apertura diretta ----------

const apriAncora = (testo, scorri) => {
  const istat = /(?:^|[#&])istat=(\d{6})/.exec(testo)?.[1];
  const cod = /(?:^|[#&])scuola=([A-Za-z0-9]{10})/.exec(testo)?.[1];
  if (istat) return apriComune(istat, scorri);
  if (cod) return apriScuola(cod.toUpperCase(), scorri);
  return null;
};
$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => {
  $('#avviso-esempio').hidden = false;
  apriAncora(`#${b.dataset.esempio}`, true);
}));
$('#esci-esempio')?.addEventListener('click', () => {
  $('#avviso-esempio').hidden = true;
  campo.value = ''; $('#esito').innerHTML = ''; campo.focus();
});
$('#cancella')?.addEventListener('click', () => {
  memoria.cancella(); campo.value = ''; $('#esito').innerHTML = '';
  try { history.replaceState(null, '', location.pathname); } catch { /* niente */ }
});

addEventListener('hashchange', () => { apriAncora(location.hash, true); });

// Apertura diretta da un altro strumento: #istat=026086 oppure #scuola=TVPC01000R (l'ancora non arriva al server)
(async () => {
  if (apriAncora(location.hash, false)) return;
  const m = memoria.leggi({});
  if (m?.istat) await apriComune(m.istat, false);
  else if (m?.scuola) await apriScuola(m.scuola, false);
})().catch(() => {});
