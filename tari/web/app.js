// Interfaccia di «Quanto pago di TARI». Tutto gira nel browser: risposte e dati per le lettere restano
// su questo dispositivo; nell'indirizzo va solo il codice ISTAT del Comune (#istat=037006), che è pubblico.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { caricaJSON, cercaIn, leggiAncora, scriviAncora } from '../src/comune/schede.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE, ESEMPI } from '../src/domande.js';
import { valutaTari, schedaComune, costoPerFamiglia, fmtEur, VERIFICATO, FONTE_ISPRA, FONTI } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI } from '../src/documento.js';

const DATI = new URL('../dati/', import.meta.url);
const elenco = () => caricaJSON(new URL('comuni.json', DATI));
const confronto = () => caricaJSON(new URL('confronto.json', DATI));
const provincia = (sigla) => caricaJSON(new URL(`p/${sigla}.json`, DATI));
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const CHIAVE_COMUNE = 'tari-comune';
const ricorda = (istat) => { try { if (istat) localStorage.setItem(CHIAVE_COMUNE, istat); else localStorage.removeItem(CHIAVE_COMUNE); } catch { /* niente */ } };
const ricordato = () => { try { return localStorage.getItem(CHIAVE_COMUNE); } catch { return null; } };

const it = (n, c = 1) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: c }).format(n);
const fonte = (f) => `<a href="${esc(f.url)}"${f.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(f.titolo)}</a>`;
const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-si', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));

let comuneScelto = null; // schedaComune(...)
const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'tari-v1', alCambio: disegna });

// ---------- il Comune ----------

const box = document.createElement('div');
box.className = 'domanda cerca-ente';
box.innerHTML = `
  <label for="cerca-comune">Scrivi il nome del Comune</label>
  <input type="text" id="cerca-comune" placeholder="es. Bologna, Bari, San Giovanni in Persiceto" autocomplete="off" aria-controls="risultati-comuni" enterkeyhint="search">
  <ul class="risultati-enti" id="risultati-comuni" hidden></ul>
  <div id="comune-scelto"></div>`;
$('#s-comune h2').after(box);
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
  const { comuni } = await elenco();
  const riga = comuni.find((c) => c[0] === istat);
  if (!riga) return;
  const [prov, conf] = await Promise.all([provincia(riga[2]).catch(() => ({})), confronto()]);
  comuneScelto = schedaComune({ istat: riga[0], nome: riga[1], sigla: riga[2], regione: riga[3] }, prov[istat] || null, conf);
  scriviAncora({ istat });
  ricorda(istat);
  $('#comune-scelto').innerHTML = `<div class="ente-scelto"><b>${esc(riga[1])}</b> <span>${esc(`${riga[2]} · ${riga[3]}`)}</span><span><button type="button" class="link" id="togli-comune">Cambia Comune</button></span></div>`;
  $('#togli-comune').addEventListener('click', () => { comuneScelto = null; $('#comune-scelto').innerHTML = ''; scriviAncora({}); ricorda(null); modulo.aggiorna(); campo.focus(); });
  if (aggiorna) modulo.aggiorna();
}

// ---------- l'esito ----------

function pannelloComune(c) {
  if (!c) return `<section class="pannello"><div class="occhiello">Il servizio rifiuti</div><p>Scegli il Comune qui a sinistra: ti mostriamo quanto costa il servizio per abitante, accanto ai Comuni simili, e la raccolta differenziata.</p></section>`;
  if (!c.costo && !c.rd) return `<section class="pannello"><div class="occhiello">${esc(c.nome)}</div><p>Per questo Comune il Catasto rifiuti di ISPRA non ha dati sui costi né sulla raccolta.</p></section>`;
  const k = c.costo;
  const max = k ? Math.max(k.euro, k.mediana || 0) * 1.05 : 1;
  const barraCosto = k ? `<ul class="barre">
      <li><div class="testa"><b>${esc(c.nome)}</b><span class="val">${fmtEur(k.euro)} per abitante</span></div><div class="pista" role="img" aria-label="${esc(`${c.nome}: ${fmtEur(k.euro)} per abitante`)}"><span class="pieno" style="width:${(100 * k.euro) / max}%"></span></div></li>
      ${k.mediana ? `<li><div class="testa"><b>Tipico dei simili</b><span class="val">${fmtEur(k.mediana)}</span></div><div class="pista" role="img" aria-label="${esc(`mediana dei Comuni simili: ${fmtEur(k.mediana)}`)}"><span class="pieno simili" style="width:${(100 * k.mediana) / max}%"></span></div><small>Mediana di ${k.nSimili} ${esc(k.ambito)}: metà spende di più, metà di meno.</small></li>` : ''}
    </ul>` : '';
  const famiglia = costoPerFamiglia(c, modulo.risposte.componenti);
  return `<section class="pannello" aria-labelledby="t-servizio">
    <div class="occhiello">${esc(`${c.nome} · ${c.sigla} · ${c.regione}`)}</div>
    <h2 id="t-servizio">Quanto costa il servizio rifiuti</h2>
    ${k ? `<p>Nel ${k.anno} il servizio di igiene urbana (raccolta, trattamento, spazzamento e costi comuni) è costato <b>${fmtEur(k.euro)} per abitante</b>${k.mediana ? `: ${k.rispetto.tono === 'pari' ? 'in linea con' : `<b class="tono-${k.rispetto.tono}">${esc(k.rispetto.parola)}</b> rispetto al`} valore tipico dei ${esc(k.ambito)}` : ''}.${k.anno < 2024 ? ' Il 2024 per questo Comune non c\'è: è il dato più recente.' : ''}</p>
    ${k.unione ? `<p><small>Il dato è dell'unione «${esc(k.unione.nome)}» (${k.unione.n} Comuni, capofila ${esc(k.unione.capofila)}): ISPRA ha i costi solo per l'insieme.</small></p>` : ''}
    ${barraCosto}
    ${famiglia ? `<p><small>Per ${modulo.risposte.componenti} persone il servizio costa circa ${fmtEur(famiglia)} l'anno. Non è la tua TARI: le tariffe le pagano anche negozi, uffici e imprese, e si dividono secondo la delibera.</small></p>` : ''}
    <details><summary>Dove vanno i soldi, voce per voce</summary><div class="scorre"><table class="servizi" id="tab-voci">
      <thead><tr><th data-k="nome"><button type="button">Voce</button></th><th data-k="euro" aria-sort="descending"><button type="button">Per abitante</button></th><th data-k="quota"><button type="button">Su 100 euro</button></th></tr></thead>
      <tbody>${righeVoci(k.voci, 'euro', -1)}</tbody></table></div></details>` : '<p>ISPRA non ha i costi di questo Comune (non è nel campione del Catasto rifiuti).</p>'}
    ${c.rd ? `<div class="cifre">
      <div><b>${it(c.rd.percento)}%</b><span>raccolta differenziata ${c.rd.anno}${c.rd.mediana ? ` · tipico ${it(c.rd.mediana)}%` : ''}</span></div>
      ${c.kg ? `<div><b>${it(c.kg.kg, 0)} kg</b><span>rifiuti per abitante${c.kg.mediana ? ` · tipico ${it(c.kg.mediana, 0)} kg` : ''}</span></div>` : ''}
    </div>${c.rd.unione ? `<p><small>Raccolta differenziata dell'insieme «${esc(c.rd.unione.nome)}».</small></p>` : ''}` : ''}
    <p class="azioni-doc"><a class="btn" href="${esc(altroStrumento('raccolta'))}#istat=${esc(c.istat)}">Chi raccoglie i rifiuti e quando</a><a class="btn" href="${esc(altroStrumento('tasse'))}#istat=${esc(c.istat)}">Dove finiscono le mie tasse</a></p>
    <ul class="fonti"><li>${fonte(FONTE_ISPRA)}</li></ul>
  </section>`;
}

let vociCorrenti = [];
function righeVoci(voci, chiave, verso) { vociCorrenti = voci; return ordinaVoci(chiave, verso); }
function ordinaVoci(chiave, verso) {
  return [...vociCorrenti].sort((a, b) => (chiave === 'nome' ? a.nome.localeCompare(b.nome) : a[chiave] - b[chiave]) * verso)
    .map((x) => `<tr><td>${esc(x.nome)}</td><td class="n">${fmtEur(x.euro)}</td><td class="n">${it(x.quota)}</td></tr>`).join('');
}
function attivaOrdinamento() {
  const t = $('#tab-voci');
  if (!t) return;
  $$('th button', t).forEach((b) => b.addEventListener('click', () => {
    const th = b.closest('th');
    const verso = th.getAttribute('aria-sort') === 'descending' ? 1 : -1;
    $$('th', t).forEach((x) => x.removeAttribute('aria-sort'));
    th.setAttribute('aria-sort', verso < 0 ? 'descending' : 'ascending');
    $('tbody', t).innerHTML = ordinaVoci(th.dataset.k, th.dataset.k === 'nome' ? -verso : verso);
  }));
}

function pannelloStima(e) {
  const s = e.stima;
  if (s?.stato === 'ok') {
    return `<section class="pannello" aria-labelledby="t-stima">
      <div class="occhiello">Con le cifre della delibera che hai scritto</div>
      <h2 id="t-stima">La tua TARI, voce per voce</h2>
      <ul class="conto-righe">${s.righe.map((x) => `<li><span>${esc(x.voce)}</span><span>${x.euro < 0 ? '− ' : ''}${fmtEur(Math.abs(x.euro))}</span></li>`).join('')}
        <li class="tot"><span>Totale dell'anno</span><span>${fmtEur(s.totale)}</span></li></ul>
      ${s.note.map((n) => `<p><small>${esc(n)}</small></p>`).join('')}
      <p><small>Se hai avuto la casa solo per una parte dell'anno, la TARI si conta per il periodo di occupazione secondo il regolamento.</small></p>
    </section>`;
  }
  return `<section class="pannello" aria-labelledby="t-leggi">
    <div class="occhiello">Come si calcola</div>
    <h2 id="t-leggi">Come leggere la tua tariffa</h2>
    <p>Non esiste un elenco ufficiale aperto con le tariffe di tutti i Comuni: ogni Comune le approva ogni anno con una delibera. Per una casa la TARI ha due parti (metodo del d.P.R. 158/1999):</p>
    <ol class="passi">
      <li><b>Quota fissa</b>: euro al metro quadro × metri quadri calpestabili. Il valore al metro quadro cresce con il numero di occupanti (coefficiente Ka).</li>
      <li><b>Quota variabile</b>: un importo all'anno che dipende solo dal numero di occupanti (coefficiente Kb); con la tariffa puntuale anche dai rifiuti conferiti.</li>
      <li>Si tolgono le <b>riduzioni</b> del regolamento e si aggiunge il <b>tributo provinciale</b> (TEFA, di solito il 5%).</li>
    </ol>
    ${s?.stato === 'serve' ? `<p>Per fare il conto mi servono: ${s.servono.map((x) => `<button type="button" class="vai-a" data-vai="${esc(x.id)}">${esc(x.testo)}</button>`).join(', ')}.</p>` : ''}
    <ul class="fonti"><li>${fonte(FONTI.regole.metodo.norma)}</li><li>${fonte(FONTI.regole.trasparenza_titr.norma)}</li></ul>
  </section>`;
}

const TITOLI_DOC = { rettifica: 'La richiesta di rettifica', autotutela: 'L\'istanza di autotutela', rimborso: 'La richiesta di rimborso', cessazione: 'La dichiarazione di cessazione' };
function pannelloDocumento(r, tipo, i) {
  const html = lettera(r, tipo, comuneScelto);
  if (!html) return '';
  const d = destinatario(r, comuneScelto);
  const t = tipo === 'rettifica' && r.caso === 'accertamento' ? 'autotutela' : tipo;
  return `<section class="pannello" aria-labelledby="t-doc-${i}">
    <div class="occhiello">${esc(TITOLI[t])}</div>
    <h2 id="t-doc-${i}">${esc(TITOLI_DOC[t])}, pronta da completare</h2>
    <p style="margin:0 0 10px">Mandala per PEC o raccomandata con ricevuta di ritorno ${d.gestore ? 'al gestore che ti manda la fattura' : `all'ufficio tributi${d.pec ? `, <b>${esc(d.pec)}</b>` : ' del Comune'}`}, o consegnala allo sportello facendoti dare una copia con il timbro. Se il Comune o il gestore hanno un modulo, puoi usare quello. I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio-${i}">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" data-copia="${i}">Copia il testo</button>
      <button type="button" class="btn" data-stampa="${i}">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.pec || '', oggetto(r, tipo), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia-${i}" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaTari(r, { comune: comuneScelto });
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(e.verdetto.tono === 'info' ? 'si' : e.verdetto.tono)}">
      <div class="occhiello">${r.caso && r.caso !== 'capire' ? 'Cosa dicono le regole' : 'La tua TARI'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${pannelloComune(comuneScelto)}
    ${e.stima?.stato === 'ok' || !r.caso || r.caso === 'capire' || r.caso === 'errore' ? pannelloStima(e) : ''}
    ${e.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Riduzioni, bonus ed errori</h2>
      <ul class="controlli">${e.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${e.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 10 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Quanto pago di TARI. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${e.documenti.map((d, i) => pannelloDocumento(r, d, i)).join('')}
    ${e.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${e.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}${p.link ? ` <a href="${esc(p.link)}">Apri</a>` : ''}</li>`).join('')}</ol></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul>
      <p><small>Dal 1° gennaio 2027 il processo tributario segue il nuovo testo unico (d.lgs. 175/2024): i 60 giorni restano, cambiano i numeri degli articoli. La legge di bilancio 2027 è in approvazione: controlla se cambia qualcosa sulla TARI.</small></p></section>` : ''}`;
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
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => {
  modulo.azzera();
  comuneScelto = null; $('#comune-scelto').innerHTML = ''; scriviAncora({}); ricorda(null); modulo.aggiorna();
});

// il Comune si ricorda sul dispositivo e si può aprire da un altro strumento con #istat=...
(async () => {
  const istat = leggiAncora().istat || ricordato();
  if (istat && /^\d{6}$/.test(istat)) await scegli(istat).catch(() => modulo.aggiorna());
  else modulo.aggiorna();
})();
window.addEventListener('hashchange', () => { const istat = leggiAncora().istat; if (istat && /^\d{6}$/.test(istat) && istat !== comuneScelto?.istat) scegli(istat).catch(() => {}); });

montaFoto({
  contenitore: $('#foto'), strumento: 'Quanto pago di TARI', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'l\'avviso di pagamento della TARI, l\'avviso di accertamento o la tabella delle tariffe della delibera',
  note: 'Leggi solo metri quadri, numero di occupanti, quota fissa al metro quadro e quota variabile della riga giusta, percentuale TEFA, anno, importi e date (notifica, pagamento). Non trascrivere nome, codice fiscale, indirizzo, codice utente o IBAN.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
