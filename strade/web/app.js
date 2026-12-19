// Interfaccia di «Le strade del mio Comune sono sicure?». Tutto gira nel browser: il Comune che scrivi e i dati
// della lettera non escono da qui (restano solo sul tuo dispositivo).
import { $, $$, esc, archivio, copia, stampa, mailto, testoDa } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { lettera, oggetto } from '../src/documento.js';
import {
  indicizza, cerca, stradeComune, fraseConfronto, richiestaAtti, competenza, INTERVENTI, QUOTE_208, FONTI, VERIFICATO,
  numero, unDecimale, euro, pc, nomeProvincia, incidenti, morti, feriti, dataLunga,
} from '../src/regole.js';

const memoria = archivio('strade-comune-v1');
let indice = null, esito = null, enti = null, pec = '';
const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const carica = async () => {
  if (!indice) { const [c, k] = await Promise.all([json('dati/comuni.json'), json('dati/confronto.json')]); indice = indicizza(c, k, {}); }
  return indice;
};
const caricaProvincia = async (sigla) => { if (!indice.province[sigla]) indice.province[sigla] = await json(`dati/p/${encodeURIComponent(sigla)}.json`); };
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;

// ---------- la pagina: ricerca del Comune, i dati a tutta larghezza, la lettera ----------

const ricerca = document.createElement('section');
ricerca.className = 'sezione';
ricerca.id = 'cerca-sezione';
ricerca.innerHTML = `
  <h2>Il tuo Comune</h2>
  <div class="domanda cerca-ente">
    <label for="cerca-comune">Scrivi il nome del Comune</label>
    <input type="text" id="cerca-comune" placeholder="es. Treviso, Lecce, San Giovanni in Persiceto" autocomplete="off" aria-controls="risultati-comuni" enterkeyhint="search">
    <ul class="risultati-enti" id="risultati-comuni" hidden></ul>
  </div>
  <p class="aiuto">Se ci sono più Comuni con lo stesso nome, aggiungi la sigla della provincia: «Castro LE».</p>`;
const corpo = $('main.corpo');
corpo.before(ricerca);
const largo = document.createElement('div');
largo.id = 'strade';
largo.setAttribute('aria-live', 'polite');
corpo.before(largo);
corpo.id = 'lettera';
corpo.style.marginTop = '16px';

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'strade-v1', alCambio: disegnaLettera });

const campo = $('#cerca-comune'), lista = $('#risultati-comuni');
let attesa, trovati = [];
campo.addEventListener('focus', () => { carica().catch(() => {}); });
campo.addEventListener('input', () => { clearTimeout(attesa); attesa = setTimeout(suggerisci, 120); });
campo.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); if (trovati[0]) scegli(trovati[0]); }
  if (e.key === 'ArrowDown') { e.preventDefault(); $('button', lista)?.focus(); }
});

async function suggerisci() {
  const q = campo.value;
  if (q.trim().length < 2) { lista.hidden = true; return; }
  lista.hidden = false;
  if (!indice) lista.innerHTML = '<li><button type="button" disabled>Carico l\'elenco dei Comuni…</button></li>';
  try {
    trovati = cerca(await carica(), q, 8);
    lista.innerHTML = trovati.length
      ? trovati.map((r, i) => `<li><button type="button" data-i="${i}">${esc(r.nome)}<small>${esc(`${r.sigla} · ${r.regioneNome}`)}</small></button></li>`).join('')
      : '<li><button type="button" disabled>Nessun Comune con questo nome: controlla come è scritto.</button></li>';
    $$('[data-i]', lista).forEach((b) => b.addEventListener('click', () => scegli(trovati[Number(b.dataset.i)])));
  } catch {
    lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco.</button></li>';
  }
}

async function scegli(riga, { scorri = true, prova = false } = {}) {
  lista.hidden = true;
  campo.value = `${riga.nome} (${riga.sigla})`;
  const avviso = $('#avviso-esempio');
  if (avviso) avviso.hidden = !prova;
  if (!prova) memoria.scrivi({ istat: riga.istat });
  largo.innerHTML = '<section class="pannello"><p>Carico i dati della provincia…</p></section>';
  try {
    await caricaProvincia(riga.sigla);
    esito = stradeComune(indice, riga.istat);
    mostra(esito, scorri);
  } catch {
    esito = null;
    largo.innerHTML = '<section class="pannello" data-tono="forse"><p>Non riesco a caricare i dati di questa provincia. Riprova tra poco.</p></section>';
  }
  pec = '';
  modulo.aggiorna();
  trovaPec(riga).catch(() => {});
}

/** La PEC del Comune dall'Indice delle pubbliche amministrazioni, se il nome e la provincia coincidono. */
async function trovaPec(riga) {
  const m = await import('../../chiedo-gli-atti/src/enti.js');
  enti ||= await m.caricaEnti();
  const ok = m.cerca(enti, `comune ${riga.nome}`, 50).find((t) => t.cat === 'L6' && t.prov === riga.sigla && /^comune di /i.test(t.nome) && m.normalizza(t.comune) === m.normalizza(riga.nome));
  if (ok?.pec && esito?.comune?.istat === riga.istat) { pec = ok.pec; modulo.aggiorna(); }
}

// ---------- i dati ----------

const link = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const elencoFonti = (fonti) => `<ul class="fonti">${fonti.map((f) => `<li>${link(f)}</li>`).join('')}</ul>`;

// Tabelle ordinabili: colonne [chiave, titolo, formato, numerica?]; la prima è l'intestazione di riga.
let tabelle = [];
function tabella(didascalia, colonne, righe, ordine = null) {
  const id = tabelle.push({ colonne, righe }) - 1;
  return `<div class="scorri"><table class="dati" data-t="${id}" aria-label="${esc(didascalia)}"><thead><tr>${colonne.map(([k, t, , n]) => `<th scope="col" data-k="${k}"${n ? ' class="n"' : ''}${ordine?.[0] === k ? ` aria-sort="${ordine[1]}"` : ''}><button type="button">${esc(t)}</button></th>`).join('')}</tr></thead><tbody>${corpoTabella(colonne, righe)}</tbody></table></div>`;
}
const corpoTabella = (colonne, righe) => righe.map((r) => `<tr>${colonne.map(([k, , f, n], i) => (i === 0 ? `<th scope="row">${esc(f ? f(r) : r[k])}</th>` : `<td${n ? ' class="n"' : ''}>${esc(f ? f(r) : r[k])}</td>`)).join('')}</tr>`).join('');
function attivaOrdinamento() {
  $$('table.dati', largo).forEach((t) => {
    const { colonne, righe } = tabelle[Number(t.dataset.t)];
    $$('th button', t).forEach((b) => b.addEventListener('click', () => {
      const th = b.closest('th'), k = th.dataset.k;
      const verso = th.getAttribute('aria-sort') === 'descending' ? 1 : th.getAttribute('aria-sort') === 'ascending' ? -1 : typeof righe[0]?.[k] === 'number' ? -1 : 1;
      $$('thead th', t).forEach((x) => x.removeAttribute('aria-sort'));
      th.setAttribute('aria-sort', verso > 0 ? 'ascending' : 'descending');
      const valore = (r) => (k === 'nome' && r.ordine !== undefined ? r.ordine : r[k]);
      const ordinate = [...righe].sort((a, x) => (typeof valore(a) === 'number' ? (valore(a) ?? -1) - (valore(x) ?? -1) : String(valore(a) ?? '').localeCompare(String(valore(x) ?? ''), 'it')) * verso);
      $('tbody', t).innerHTML = corpoTabella(colonne, ordinate);
    }));
  });
}

function colonne(e) {
  const max = Math.max(1, ...e.serie.map((r) => r.incidenti));
  return `<div class="colonne" role="img" aria-label="${esc(`Incidenti per anno: ${e.serie.map((r) => `${r.anno}, ${r.incidenti}`).join('; ')}`)}">${e.serie.map((r) => `<div class="${e.periodo.includes(r.anno) ? 'dentro' : ''}"><span>${numero(r.incidenti)}</span><i style="height:${(r.incidenti / max * 74).toFixed(1)}%"></i><span>${r.anno}</span></div>`).join('')}</div>`;
}

function barreConfronto(e) {
  const k = e.confronto;
  if (!k || k.mediana === null) return '';
  const max = Math.max(0.1, k.tasso, k.mediana);
  const riga = (nome, v, c) => `<div class="barra" role="listitem"><span class="b-etichetta">${esc(nome)}</span><span class="b-traccia"><span class="b-pieno b-${c}" style="width:${Math.max(0.5, v / max * 100).toFixed(1)}%"></span></span><span class="b-valore">${unDecimale(v)}</span></div>`;
  return `<div class="barre" role="list">${riga(e.comune.nome, k.tasso, 'c')}${riga('Mediana dei Comuni simili', k.mediana, 'm')}</div>`;
}

function mostra(e, scorri) {
  tabelle = [];
  if (e.errore) { largo.innerHTML = `<section class="pannello" data-tono="forse"><p>${esc(e.errore)}</p></section>`; return; }
  const c = e.comune, per = `${e.periodo[0]}-${e.periodo.at(-1)}`, ultimo = e.serie.at(-1), p = e.provincia, m = e.multe;
  const atti = richiestaAtti(e);
  largo.innerHTML = `
    <section class="pannello verdetto" data-tono="neutro" id="s-numeri" aria-labelledby="t-numeri">
      <p class="occhiello">${esc(`${c.nome} · ${c.sigla} · ${c.regioneNome} · ${numero(c.abitanti)} abitanti`)}</p>
      <h2 class="titolo" id="t-numeri">${e.cinque[0] === 0 ? `Nessun incidente con persone ferite o morte dal ${e.periodo[0]} al ${e.periodo.at(-1)}` : `Cosa è successo sulle strade di ${esc(c.nome)}, ${per}`}</h2>
      <div class="tre">
        <div><b>${numero(e.cinque[0])}</b><span>${e.cinque[0] === 1 ? 'incidente' : 'incidenti'} con persone ferite o morte</span></div>
        <div><b>${numero(e.cinque[1])}</b><span>${e.cinque[1] === 1 ? 'persona morta' : 'persone morte'}</span></div>
        <div><b>${numero(e.cinque[2])}</b><span>${e.cinque[2] === 1 ? 'persona ferita' : 'persone ferite'}</span></div>
      </div>
      <p>Nel ${ultimo.anno}, l'ultimo anno disponibile: ${esc(`${incidenti(ultimo.incidenti)}, ${morti(ultimo.morti)}, ${feriti(ultimo.feriti)}`)}.</p>
      ${e.pochi ? `<p class="avvertenza"><b>Sono numeri piccoli.</b> Un solo incidente in più o in meno cambia molto il risultato: per questo sommiamo cinque anni e non facciamo classifiche. ${e.cinque[0] === 0 ? 'Nessun incidente registrato non vuol dire nessun pericolo.' : ''}</p>` : ''}
      <p class="nota">Contano tutte le strade che attraversano il Comune, anche autostrade, statali e provinciali, e chiunque ci passi, non solo chi ci abita.</p>
    </section>

    <div class="coppia">
      <section class="pannello" id="s-anni" aria-labelledby="t-anni">
        <p class="occhiello">Anno per anno</p>
        <h2 id="t-anni">Come sta cambiando</h2>
        ${e.tendenza ? `<p>${esc(e.tendenza.testo)}</p>` : ''}
        ${colonne(e)}
        <p class="nota">Incidenti per anno; le colonne più marcate sono gli anni sommati qui sopra. Nel 2020 e nel 2021 si è viaggiato meno per la pandemia: per questo confrontiamo gli ultimi tre anni con il 2017-2019. Un salto netto da un anno all'altro può dipendere anche da come gli incidenti sono stati registrati: chiedi alla polizia locale.</p>
        ${tabella('Incidenti, persone morte e ferite per anno', [['anno', 'Anno', (r) => String(r.anno)], ['incidenti', 'Incidenti', (r) => numero(r.incidenti), 1], ['morti', 'Persone morte', (r) => numero(r.morti), 1], ['feriti', 'Persone ferite', (r) => numero(r.feriti), 1]], [...e.serie].reverse(), ['anno', 'descending'])}
      </section>

      <section class="pannello" id="s-confronto" aria-labelledby="t-confronto">
        <p class="occhiello">Confronto</p>
        <h2 id="t-confronto">Rispetto ai Comuni simili</h2>
        <p>${esc(fraseConfronto(e))}</p>
        ${barreConfronto(e)}
        <p class="nota">Incidenti in media all'anno nel ${per} ogni 1.000 abitanti. Simili sono i Comuni con un numero di abitanti vicino${e.simili?.ambito === 'regione' ? ', nella stessa Regione' : '; nella Regione sono troppo pochi, quindi guardiamo tutta Italia'}. La mediana è il valore di mezzo: metà sta sopra, metà sotto.</p>
        <p class="nota">Il confronto non è un voto al Comune. Un'autostrada, una statale trafficata, i turisti o i pendolari fanno salire il numero anche dove le strade comunali sono curate.</p>
        ${e.strade ? `<h3>Dentro e fuori città, nel ${e.strade.anno}</h3>${tabella('Incidenti su strade urbane ed extraurbane', [['nome', 'Strade'], ['i', 'Incidenti', (r) => numero(r.i), 1], ['m', 'Persone morte', (r) => numero(r.m), 1], ['f', 'Persone ferite', (r) => numero(r.f), 1]], [{ nome: 'Urbane', i: e.strade.urbane[0], m: e.strade.urbane[1], f: e.strade.urbane[2] }, { nome: 'Extraurbane e autostrade', i: e.strade.fuori[0], m: e.strade.fuori[1], f: e.strade.fuori[2] }])}` : ''}
        ${elencoFonti([FONTI.istat, ...(e.strade ? [FONTI.regionali] : [])])}
      </section>
    </div>

    ${p ? `<section class="pannello" id="s-provincia" aria-labelledby="t-provincia">
      <p class="occhiello">${esc(nomeProvincia(p.nome))}, ${per}</p>
      <h2 id="t-provincia">Chi si fa male, dove e a che ora</h2>
      <p>Per quasi tutti i Comuni l'ISTAT non pubblica tavole con questi dettagli. Ecco quelli di tutta la provincia${c.regione === '20' ? ' (la Sardegna con le province usate dall\'ISTAT fino al 2025)' : ''}, su ${esc(incidenti(p.incidenti))}. Per il tuo Comune puoi chiedere i dati alla polizia locale.</p>
      <div class="coppia">
        <div><h3>Chi</h3>${tabella('Persone morte e ferite per ruolo', [['nome', 'Persone'], ['morti', 'Morte', (r) => `${numero(r.morti)} (${pc(r.morti, r.totMorti)})`, 1], ['feriti', 'Ferite', (r) => `${numero(r.feriti)} (${pc(r.feriti, r.totFeriti)})`, 1]], p.persone)}
          ${e.utenti ? `<h3>Con quale mezzo</h3><p class="nota">Persone morte ${esc(e.utenti.dove)} nel 2025: ${numero(e.utenti.totale)}.</p>${tabella('Persone morte per mezzo', [['nome', 'Come si muovevano'], ['n', 'Persone morte', (r) => `${numero(r.n)} (${pc(r.n, r.tot)})`, 1]], e.utenti.righe)}` : ''}</div>
        <div><h3>A che ora</h3>${tabella('Incidenti per fascia oraria', [['nome', 'Fascia'], ['n', 'Incidenti', (r) => `${numero(r.n)} (${pc(r.n, r.tot)})`, 1], ['perOra', 'In media per ogni ora', (r) => numero(r.perOra), 1]], p.ore, ['nome', 'ascending'])}</div>
        <div><h3>Su quali strade</h3>${tabella('Incidenti per tipo di strada', [['nome', 'Strada'], ['n', 'Incidenti', (r) => `${numero(r.n)} (${pc(r.n, r.tot)})`, 1]], p.strade)}</div>
        <div><h3>In quali punti</h3>${tabella('Incidenti per punto della strada', [['nome', 'Punto'], ['n', 'Incidenti', (r) => `${numero(r.n)} (${pc(r.n, r.tot)})`, 1]], p.luoghi, ['n', 'descending'])}</div>
      </div>
      ${elencoFonti([FONTI.istat, FONTI.regionali])}
    </section>` : ''}

    <section class="pannello" id="s-multe" aria-labelledby="t-multe">
      <p class="occhiello">I soldi delle multe</p>
      <h2 id="t-multe">Quanto incassa il Comune e come deve spenderlo</h2>
      <div class="coppia">
        <div>
          <p>${esc(m.testo)}${m.stato === 'ok' && m.mediana !== null ? ` La mediana ${esc(e.simili.dei)} è ${esc(euro(m.mediana))} per abitante.` : ''}</p>
          ${m.stato === 'ok' ? tabella('Incassi da multe per anno', [['anno', 'Anno', (r) => String(r.anno)], ['euro', 'Incasso', (r) => euro(r.euro), 1], ['perAbitante', 'Per abitante', (r) => euro(r.perAbitante), 1]], [...m.righe].reverse(), ['anno', 'descending']) : ''}
          <p class="nota">È quanto è entrato in cassa nell'anno, anche per multe di anni prima. Le multe fatte da Polizia stradale e Carabinieri di regola vanno allo Stato. Un incasso alto o basso non dice da solo se il Comune controlla bene.</p>
        </div>
        <div>
          <p>Su <b>100 euro</b> di multe del Comune, la legge dice:</p>
          <ul class="quote">${QUOTE_208.map((q) => `<li><b>${esc(q.euro)} €</b><span>${esc(q.cosa)}</span></li>`).join('')}</ul>
          <p>Per gli <b>autovelox</b> la regola è più stretta: tutti i proventi vanno a manutenzione, sicurezza delle strade e controlli, divisi a metà fra chi possiede la strada e chi ha fatto la multa.</p>
          <p>Ogni anno, entro il 31 maggio, il Comune manda ai Ministeri una relazione su quanto ha ricevuto e cosa ci ha fatto, e poi la pubblica sul suo sito. Se non la manda, o usa i soldi per altro, perde il 90% della sua parte di proventi degli autovelox.</p>
        </div>
      </div>
      <p class="azioni-doc"><a class="btn" href="${esc(FONTI.relazioni.url)}" target="_blank" rel="noopener">Cerca la relazione sul sito del Ministero</a></p>
      ${elencoFonti([FONTI.siope, FONTI.cds208, FONTI.cds142bis, FONTI.cds142quater])}
    </section>

    <section class="pannello" id="s-atti" aria-labelledby="t-atti">
      <p class="occhiello">Cosa puoi chiedere</p>
      <h2 id="t-atti">Il piano del traffico e i conti delle multe</h2>
      <p>${esc(e.piano.testo)} Chiunque può chiedere questi documenti, gratis e senza spiegare perché: il Comune risponde entro 30 giorni.</p>
      ${atti.map((a) => `<div class="richiesta"><h3>${esc(a.titolo)}</h3><p class="da-copiare">${esc(a.testo)}</p><p class="azioni-doc"><button type="button" class="btn" data-copia="${a.id}">Copia il testo</button><a class="btn btn-primario" href="${esc(altroStrumento('chiedo-gli-atti'))}">Prepara la richiesta</a> <span class="esito-copia" role="status"></span></p>${elencoFonti(a.fonti)}</div>`).join('')}
      <p class="azioni-doc"><a class="btn btn-primario" href="#lettera">Scrivi al sindaco</a><a class="btn" href="${esc(altroStrumento('segnalazioni'))}#istat=${esc(c.istat)}">Segnala una buca o un lampione spento</a><a class="btn" href="${esc(altroStrumento('eletti'))}#istat=${esc(c.istat)}">Chi ti rappresenta</a><a class="btn" href="${esc(altroStrumento('bilancio-comune'))}#istat=${esc(c.istat)}">Il bilancio del Comune</a></p>
    </section>
    <p class="fonti">Dati: ${Object.values(e.fonti).map((f) => `${link(f)}${f.licenza ? ` (${esc(f.licenza)})` : ''}, letto il ${esc(dataLunga(f.letto))}`).join('; ')}. Elaborazione nostra. Regole verificate il ${esc(dataLunga(VERIFICATO))}. Un dato sbagliato? <a href="https://github.com/casaleggiodavide-stack/agenti-civici/issues/new?title=${encodeURIComponent(`Le strade del mio Comune: dato da correggere per ${c.nome} (${c.sigla})`)}" target="_blank" rel="noopener">Segnalalo</a> (serve un account GitHub).</p>`;
  attivaOrdinamento();
  $$('[data-copia]', largo).forEach((b) => b.addEventListener('click', () => copia(atti.find((a) => a.id === b.dataset.copia).testo, $('.esito-copia', b.parentElement))));
  if (scorri) largo.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

// ---------- la lettera al sindaco ----------

function disegnaLettera(r) {
  const i = INTERVENTI[r.intervento], k = competenza(r.strada), html = lettera(r, esito, pec);
  $('#esito').innerHTML = `
    ${i ? `<section class="pannello" aria-labelledby="t-sapere"><p class="occhiello">Prima di scrivere</p><h2 id="t-sapere">${esc(i.nome)}: cosa sapere</h2>
      <p>${esc(i.sapere)}</p><p>${esc(k.testo)}</p>
      ${k.altro || r.intervento === 'illuminazione' ? `<p class="azioni-doc"><a class="btn" href="${esc(altroStrumento('segnalazioni'))}${esito?.comune ? `#istat=${esc(esito.comune.istat)}` : ''}">Apri Segnalazioni urbane</a></p>` : ''}
      ${elencoFonti([...new Set([...i.fonti.map((f) => FONTI[f]), k.fonte])])}</section>` : ''}
    <section class="pannello" aria-labelledby="t-doc">
      <p class="occhiello">La lettera al sindaco</p>
      <h2 id="t-doc">Pronta da completare</h2>
      <p>${esito?.comune ? `I dati di ${esc(esito.comune.nome)} sono già dentro.` : 'Scegli il Comune in cima alla pagina: mettiamo noi i suoi dati.'} I campi evidenziati sono da completare. Mandala${pec ? ` dalla tua PEC a <b>${esc(pec)}</b>` : ' per PEC'} o consegnala al protocollo del Comune.</p>
      <div class="foglio" id="foglio">${html}</div>
      <div class="azioni-doc">
        <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
        <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
        <a class="btn" href="${esc(mailto(pec, oggetto(r, esito), testoDa(html)))}">Apri nel programma di posta</a>
        <span class="esito-copia" id="esito-copia" role="status"></span>
      </div>
      <p class="nota">Il Comune non è obbligato a fare l'intervento, ma deve protocollare la lettera; lo statuto dice come e in quanto tempo esamina le istanze dei cittadini.</p>
      ${elencoFonti([FONTI.tuel8, FONTI.l241])}
    </section>`;
  $('#copia').addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa').addEventListener('click', () => stampa($('#foglio').innerHTML));
}

// ---------- esempi, memoria, apertura diretta ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const r = cerca(await carica(), b.dataset.esempio, 1)[0];
  if (r) scegli(r, { prova: true });
}));
function svuota() { campo.value = ''; largo.innerHTML = ''; esito = null; pec = ''; const a = $('#avviso-esempio'); if (a) a.hidden = true; }
$('#esci-esempio')?.addEventListener('click', () => { svuota(); modulo.aggiorna(); campo.focus(); });
$('#cancella')?.addEventListener('click', () => { memoria.cancella(); svuota(); modulo.azzera(); });

// #istat=026086 (l'ancora non arriva al server)
async function apriDaAncora(primaVolta) {
  const ancora = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  const istat = ancora || (primaVolta ? memoria.leggi({})?.istat : null);
  if (!istat) return;
  const r = (await carica()).righe.find((x) => x.istat === istat);
  if (r) scegli(r, { scorri: !primaVolta });
}
modulo.aggiorna();
apriDaAncora(true).catch(() => {});
addEventListener('hashchange', () => { apriDaAncora(false).catch(() => {}); });
