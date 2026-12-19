// Interfaccia di «La bolletta dell'acqua». Tutto gira nel browser: risposte e dati per le lettere restano
// su questo dispositivo; nell'indirizzo va solo il codice ISTAT del Comune (#istat=037006), che è pubblico.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs } from '../src/comune/calendario.js';
import { caricaJSON, cercaIn, leggiAncora, scriviAncora } from '../src/comune/schede.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE, ESEMPI } from '../src/domande.js';
import { valutaAcqua, schedaComune, tempoDi, fmtEur, fmtNum, lungo, STANDARD, CIFRE, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, TITOLI } from '../src/documento.js';

const DATI = new URL('../dati/', import.meta.url);
const elenco = () => caricaJSON(new URL('comuni.json', DATI));
const confronto = () => caricaJSON(new URL('confronto.json', DATI));
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const CHIAVE_COMUNE = 'acqua-comune';
const ricorda = (istat) => { try { if (istat) localStorage.setItem(CHIAVE_COMUNE, istat); else localStorage.removeItem(CHIAVE_COMUNE); } catch { /* niente */ } };
const ricordato = () => { try { return localStorage.getItem(CHIAVE_COMUNE); } catch { return null; } };
const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-si', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));

let comuneScelto = null;
let ordine = { k: 'nome', verso: 1 };
const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'acqua-v1', alCambio: disegna });

// ---------- il Comune ----------

const box = document.createElement('div');
box.className = 'domanda cerca-ente';
box.innerHTML = `
  <label for="cerca-comune">Scrivi il nome del Comune</label>
  <input type="text" id="cerca-comune" placeholder="es. Bologna, Bari, San Giovanni in Persiceto" autocomplete="off" aria-controls="risultati-comuni" enterkeyhint="search">
  <ul class="risultati-enti" id="risultati-comuni" hidden></ul>
  <div id="comune-scelto"></div>`;
$('#s-comune').append(box);
const campo = $('#cerca-comune'), lista = $('#risultati-comuni');
let attesa, trovati = [];
campo.addEventListener('focus', () => { elenco().catch(() => {}); });
campo.addEventListener('input', () => { clearTimeout(attesa); attesa = setTimeout(suggerisci, 120); });
campo.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); if (trovati[0]) scegli(trovati[0][0]); }
  if (e.key === 'ArrowDown') { e.preventDefault(); $('button', lista)?.focus(); }
});

async function suggerisci() {
  const q = campo.value;
  if (q.trim().length < 2) { lista.hidden = true; return; }
  lista.hidden = false;
  lista.innerHTML = '<li><button type="button" disabled>Carico l\'elenco dei Comuni…</button></li>';
  try {
    const { comuni } = await elenco();
    trovati = cercaIn(comuni, q, { testoDi: (c) => `${c[1]} ${c[2]}`, nomeDi: (c) => c[1] });
    lista.innerHTML = trovati.length
      ? trovati.map((c) => `<li><button type="button" data-istat="${c[0]}">${esc(c[1])}<small>${esc(`${c[2]} · ${c[3]}`)}</small></button></li>`).join('')
      : '<li><button type="button" disabled>Nessun Comune con questo nome: controlla come è scritto.</button></li>';
    $$('[data-istat]', lista).forEach((b) => b.addEventListener('click', () => scegli(b.dataset.istat)));
  } catch {
    lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco.</button></li>';
  }
}

async function scegli(istat, { aggiorna = true } = {}) {
  lista.hidden = true;
  campo.value = '';
  const [{ comuni }, conf] = await Promise.all([elenco(), confronto()]);
  const riga = comuni.find((c) => c[0] === istat);
  if (!riga) return;
  comuneScelto = schedaComune(riga, conf);
  scriviAncora({ istat });
  ricorda(istat);
  $('#comune-scelto').innerHTML = `<div class="ente-scelto"><b>${esc(riga[1])}</b> <span>${esc(`${riga[2]} · ${riga[3]}`)}</span><span><button type="button" class="link" id="togli-comune">Cambia Comune</button></span></div>`;
  $('#togli-comune').addEventListener('click', () => { togliComune(); campo.focus(); });
  if (aggiorna) modulo.aggiorna();
}
function togliComune() { comuneScelto = null; $('#comune-scelto').innerHTML = ''; scriviAncora({}); ricorda(null); modulo.aggiorna(); }

// ---------- i pannelli ----------

const barra = (nome, valore, max, testo, classe = '') => `<li><div class="testa"><b>${esc(nome)}</b><span class="val">${esc(testo)}</span></div><div class="pista" role="img" aria-label="${esc(`${nome}: ${testo}`)}"><span class="pieno ${classe}" style="width:${Math.min(100, (100 * valore) / max)}%"></span></div></li>`;

function pannelloConsumo(c) {
  if (c?.stato !== 'ok') return '';
  const tua = c.litriPersona;
  const righe = tua ? [['Tu', tua, ''], ['Famiglia tipo ARERA', c.famigliaTipo, 'simili'], ['Quantità essenziale', c.minimo, 'simili']]
    : c.medioGiorno ? [['Questa bolletta', c.litriGiorno, ''], ['Il tuo consumo medio', c.medioGiorno, 'simili']] : [['Questa bolletta', c.litriGiorno, '']];
  const max = Math.max(...righe.map((x) => x[1])) * 1.05;
  return `<section class="pannello" aria-labelledby="t-consumo">
    <div class="occhiello">${fmtNum(c.mc)} metri cubi in ${c.giorni} giorni</div>
    <h2 id="t-consumo">Litri al giorno${tua ? ', a testa' : ''}</h2>
    <ul class="barre">${righe.map(([n, x, k]) => barra(n, x, max, `${fmtNum(x, 0)} litri`, k)).join('')}</ul>
    ${tua && c.medioGiorno ? `<p>In tutta la casa sono ${fmtNum(c.litriGiorno, 0)} litri al giorno. Di solito ne consumate ${fmtNum(c.medioGiorno, 0)}.</p>` : ''}
    <p><small>La famiglia tipo ha ${CIFRE.famiglia_tipo.persone} persone, consuma ${CIFRE.famiglia_tipo.mc_anno} metri cubi l'anno e nel ${CIFRE.famiglia_tipo.anno} ha speso in media ${fmtEur(CIFRE.famiglia_tipo.spesa)}. In estate o con un giardino il consumo cresce.</small></p>
  </section>`;
}

function pannelloPerdita(p) {
  if (p?.stato !== 'ok' || !p.supera) return '';
  return `<section class="pannello" aria-labelledby="t-perdita">
    <div class="occhiello">La tutela minima, in numeri</div>
    <h2 id="t-perdita">Quanto togliere dalla bolletta</h2>
    <ul class="conto-righe">
      <li><span>Consumo normale per il periodo</span><span>${fmtNum(p.soglia / 2)} m³</span></li>
      <li><span>Soglia della tutela, il doppio</span><span>${fmtNum(p.soglia)} m³</span></li>
      <li><span>Acqua in più</span><span>${fmtNum(p.eccedente)} m³</span></li>
      ${p.euro ? `<li><span>Fognatura e depurazione da togliere</span><span>${fmtEur(p.euro.scarichi)}</span></li>
      <li><span>Acquedotto sull'acqua in più, al massimo</span><span>${fmtEur(p.euro.acquedottoMassimo)}</span></li>
      <li class="tot"><span>Sconto minimo</span><span>${fmtEur(p.euro.menoAlmeno)}</span></li>
      <li class="tot"><span>Sconto senza franchigia</span><span>${fmtEur(p.euro.menoSenzaFranchigia)}</span></li>` : ''}
    </ul>
    <p><small>${p.euro ? 'Cifre senza IVA. Lo sconto minimo conta la franchigia più alta possibile, il 30% di tutti i volumi della bolletta. Per l\'acqua in più partiamo dalla tariffa base: se è stata fatturata con gli scaglioni più cari, lo sconto cresce. ' : 'Con le tariffe della bolletta facciamo il conto in euro. '}Fognatura e depurazione si tolgono se dimostri che l'acqua è finita nel terreno e non negli scarichi.</small></p>
  </section>`;
}

function pannelloMora(m) {
  if (m?.stato !== 'ok') return '';
  return `<section class="pannello" aria-labelledby="t-mora"><div class="occhiello">Cosa può fare il gestore, e da quando</div><h2 id="t-mora">Prima di togliere l'acqua</h2>
    <ol class="passi">${m.date.filter((d) => !d.termine).map((d) => `<li><b>${esc(lungo(d.data))}</b>. ${esc(d.titolo)}. ${esc(d.testo)}</li>`).join('')}
      <li><b>${m.termine ? `Dopo il ${esc(lungo(m.termine))}` : 'Almeno 40 giorni dopo il sollecito'}</b>. Può ridurre il flusso, garantendo 50 litri al giorno a testa.</li>
      <li>${m.protetto ? '<b>Mai</b>. Con il bonus sociale sul tuo contratto l\'acqua non si può sospendere.' : '<b>Altri 20 o 25 giorni</b>. Solo dopo può sospendere l\'acqua a una famiglia residente, mai di sabato, nei festivi o il giorno prima.'}</li></ol></section>`;
}

function pannelloComune(c) {
  if (!c) return '';
  const t = c.rete, max = t ? Math.max(t.perdite, t.mediana || 0, t.regione || 0, 1) * 1.1 : 1;
  const g = c.gestori.provincia;
  return `<section class="pannello" aria-labelledby="t-rete">
    <div class="occhiello">${esc(`${c.nome} · ${c.sigla} · ${c.regione}`)}</div>
    <h2 id="t-rete">L'acqua che si perde per strada</h2>
    ${t ? `<p>Nel ${t.anno} la rete ha perso il <b>${fmtNum(t.perdite)}%</b> dell'acqua immessa. È l'ultimo anno con i dati di tutti i Comuni.</p>
    <ul class="barre">${barra(c.nome, t.perdite, max, `${fmtNum(t.perdite)}%`)}
      ${t.mediana !== null ? barra('Comuni simili', t.mediana, max, `${fmtNum(t.mediana)}%`, 'simili') : ''}
      ${t.regione !== null ? barra(`${c.regione}, ${t.annoRegioni}`, t.regione, max, `${fmtNum(t.regione)}%`, 'simili') : ''}</ul>
    <p><small>${t.mediana !== null ? `Comuni simili: la mediana di ${t.nSimili} ${esc(t.ambito)}. ` : ''}Tra le perdite ISTAT conta anche errori di misura e allacci abusivi. Non sono nel tuo consumo, che si misura al contatore.</small></p>` : '<p>Per questo Comune ISTAT non ha i volumi del 2018, l\'ultimo anno con i dati di tutti i Comuni. Può essere nato dopo, da una fusione, o non avere una rete pubblica.</p>'}
    <h3>Chi gestisce l'acqua</h3>
    ${c.gestori.inEconomia ? `<p>${esc(c.gestori.inEconomia)} è tra i gestori registrati: può occuparsene direttamente, in tutto il territorio o in parte.</p>` : ''}
    <p>Il nome sicuro è quello della tua bolletta. <a href="${esc(c.link)}" target="_blank" rel="noopener">Cercalo su ARERA per ${esc(c.nome)}</a>.</p>
    ${g.length ? `<details><summary>${g.length === 1 ? 'Il gestore dell\'acquedotto registrato' : `I ${g.length} gestori dell'acquedotto registrati`} nella provincia</summary><ul>${g.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
    <p class="azioni-doc"><a class="btn" href="${esc(altroStrumento('tari'))}#istat=${esc(c.istat)}">Quanto pago di TARI</a><a class="btn" href="${esc(altroStrumento('bilancio-comune'))}#istat=${esc(c.istat)}">Il bilancio del Comune</a></p>
    <ul class="fonti"><li>${fonte({ titolo: 'ISTAT, Censimento delle acque per uso civile (CC BY 4.0)', url: 'https://esploradati.istat.it/' })}</li><li>${fonte({ titolo: 'ARERA, Ricerca operatori (CC BY-SA 4.0)', url: 'https://www.arera.it/area-operatori/ricerca-operatori' })}</li></ul>
  </section>`;
}

const ore = (s) => s.n * ({ l: 24 * 1.4, f: 24 * 1.17, g: 24 }[s.unita] || 1);
const righeStandard = () => [...STANDARD].sort((a, b) => (ordine.k === 'nome' ? a.nome.localeCompare(b.nome) : ore(a) - ore(b)) * ordine.verso)
  .map((s) => `<tr><td>${esc(s.nome)}<small>${esc(s.articolo)}</small></td><td class="n">${esc(tempoDi(s))}</td></tr>`).join('');
function pannelloStandard(aperto) {
  return `<section class="pannello" aria-labelledby="t-std"><div class="occhiello">30 euro, 60 oltre il doppio del tempo, 90 oltre il triplo</div><h2 id="t-std">I tempi del gestore</h2>
    <details ${aperto ? 'open' : ''}><summary>Tutti gli standard con indennizzo automatico</summary><div class="scorre"><table class="servizi" id="tab-standard">
      <thead><tr><th data-k="nome"><button type="button">Cosa deve fare</button></th><th data-k="tempo"><button type="button">Tempo massimo</button></th></tr></thead><tbody>${righeStandard()}</tbody></table></div></details>
    <p><small>Giorni lavorativi: da lunedì a venerdì. La Carta dei servizi del tuo gestore può fissare tempi più brevi. Non c'è indennizzo se il ritardo dipende da forza maggiore, da te o da altri.</small></p></section>`;
}
function attivaOrdinamento() {
  const t = $('#tab-standard');
  if (!t) return;
  const segna = () => $$('th', t).forEach((th) => { if (th.dataset.k === ordine.k) th.setAttribute('aria-sort', ordine.verso > 0 ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); });
  segna();
  $$('th button', t).forEach((b) => b.addEventListener('click', () => {
    const k = b.closest('th').dataset.k;
    ordine = { k, verso: ordine.k === k ? -ordine.verso : 1 };
    segna();
    $('tbody', t).innerHTML = righeStandard();
  }));
}

function pannelloDocumento(r, tipo, i) {
  const html = lettera(r, tipo, oggi());
  if (!html) return '';
  const conc = tipo === 'conciliazione';
  return `<section class="pannello" aria-labelledby="t-doc-${i}">
    <div class="occhiello">${conc ? 'Prima del giudice' : 'Pronta da completare'}</div>
    <h2 id="t-doc-${i}">${esc(TITOLI[tipo])}</h2>
    <p>${conc ? 'La domanda si manda online, dal <a href="https://www.arera.it/consumatori/conciliazione" target="_blank" rel="noopener">Servizio Conciliazione ARERA</a>.' : 'Mandala a uno dei recapiti per i reclami scritti in bolletta, per PEC o raccomandata, e tieni la ricevuta. I campi gialli sono da completare.'}</p>
    <div class="foglio" id="foglio-${i}">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" data-copia="${i}">Copia il testo</button>
      <button type="button" class="btn" data-stampa="${i}">Stampa o salva in PDF</button>
      ${conc ? '' : `<a class="btn" href="${esc(mailto('', oggetto(r, tipo), testoDa(html)))}">Apri nel programma di posta</a>`}
      <span class="esito-copia" id="esito-copia-${i}" role="status"></span>
    </div>
  </section>`;
}

const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const traQuanto = (s) => (s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : s.giorniMancanti === 1 ? 'domani' : `tra ${s.giorniMancanti} giorni`);
function pannelloScadenze(date) {
  if (!date.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date da segnare</h2>
    <ul class="scadenze">${date.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 10 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${traQuanto(s)}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: s.testo })}</span></li>`).join('')}</ul></section>`;
}

const voceHtml = (m) => {
  const [c, s] = SEGNI[m.esito] || SEGNI.dato;
  return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`;
};

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaAcqua(r, { oggi: oggi(), comune: comuneScelto });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(e.verdetto.tono === 'info' ? 'si' : e.verdetto.tono)}">
      <div class="occhiello">${r.caso ? 'Cosa dicono le regole' : 'La bolletta dell\'acqua'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${pannelloConsumo(r.caso === 'alta' ? e.consumo : null)}
    ${pannelloPerdita(e.perdita)}
    ${e.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Punto per punto</div><h2 id="t-voci">Il nostro controllo</h2><ul class="controlli">${e.voci.map(voceHtml).join('')}</ul></section>` : ''}
    ${pannelloMora(e.morosita)}
    ${pannelloScadenze(e.scadenze)}
    ${e.documenti.map((d, i) => pannelloDocumento(r, d, i)).join('')}
    ${e.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${e.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}${p.link ? ` <a href="${esc(p.link)}" target="_blank" rel="noopener">Apri</a>` : ''}</li>`).join('')}</ol></section>` : ''}
    ${pannelloComune(comuneScelto)}
    ${!r.caso || ['ritardo', 'contatore', 'contratto', 'qualita'].includes(r.caso) ? pannelloStandard(r.caso === 'ritardo') : ''}
    ${r.caso ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="rimandi">${e.rimandi.map((x) => `<li><a href="${esc(altroStrumento(x.strumento))}">${esc(x.titolo)}</a>. ${esc(x.testo)}</li>`).join('')}</ul></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(lungo(VERIFICATO))}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul>
      <p><small>Dal 1° gennaio 2027 cambiano alcune regole sui reclami e sugli indennizzi (delibera ARERA 579/2025/R/idr): dove contano, sono indicate. La soglia ISEE del bonus è quella del ${CIFRE.bonus.anno}.</small></p></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-copia]').forEach((b) => b.addEventListener('click', () => copia(testoDa($(`#foglio-${b.dataset.copia}`).innerHTML), $(`#esito-copia-${b.dataset.copia}`))));
  $$('[data-stampa]').forEach((b) => b.addEventListener('click', () => stampa($(`#foglio-${b.dataset.stampa}`).innerHTML)));
  attivaOrdinamento();
}

// ---------- esempi, memoria, foto ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const es = ESEMPI[b.dataset.esempio];
  await scegli(es.istat, { aggiorna: false }).catch(() => {});
  modulo.imposta(es.r, { esempio: true });
}));
$('#esci-esempio').addEventListener('click', () => { modulo.ricarica(); togliComune(); });
$('#cancella').addEventListener('click', () => { modulo.azzera(); togliComune(); });

// il Comune si ricorda sul dispositivo e si può aprire da un altro strumento con #istat=...
(async () => {
  const istat = leggiAncora().istat || ricordato();
  if (istat && /^\d{6}$/.test(istat)) await scegli(istat).catch(() => {});
  if (!comuneScelto) modulo.aggiorna();
})();
window.addEventListener('hashchange', () => { const istat = leggiAncora().istat; if (istat && /^\d{6}$/.test(istat) && istat !== comuneScelto?.istat) scegli(istat).catch(() => {}); });

montaFoto({
  contenitore: $('#foto'), strumento: 'La bolletta dell\'acqua', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: oggi(),
  cosa: 'la bolletta dell\'acqua, il sollecito o la messa in mora',
  note: 'Leggi solo metri cubi fatturati, periodo, consumo medio annuo, tipo di consumi, date di emissione e scadenza, importo, tariffe in euro al metro cubo e cosa dice del depuratore. Non trascrivere nome, codice fiscale, indirizzo, codice utente o IBAN.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
