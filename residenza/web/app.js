// Interfaccia di «Cambio di residenza: chi avvisare». Tutto gira nel browser: le risposte restano
// sul dispositivo; nell'indirizzo della pagina vanno al massimo i codici ISTAT dei due Comuni
// (#istat=<arrivo>&da=<partenza>), che sono pubblici.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { cambioResidenza, testo, cercaComune, comuneDaRiga, REGIONI, VERIFICATO } from '../src/regole.js';
import { lettera, lista, oggetto } from '../src/documento.js';

const ESEMPI = {
  bologna: { tipo: 'altro_comune', data_trasloco: '2026-12-02', casa: 'proprieta', data_acquisto: '2026-10-09', mutuo_nuova: true, prima_casa: true, vecchia: 'affitto', medico: true, auto: true, utenze_nuova: 'attive', utenze_vecchia: true, internet: true, lavoro: true, dichiarata: false, _da: '037006', _istat: '058091' },
  stesso: { tipo: 'stesso_comune', data_trasloco: '2026-11-28', casa: 'affitto', vecchia: 'affitto', medico: true, auto: true, utenze_nuova: 'chiuse', utenze_vecchia: true, dichiarata: true, data_dichiarazione: '2026-12-01', esito: 'vigili', _da: '001272', _istat: '001272' },
  figli: { tipo: 'altro_comune', data_trasloco: '2026-10-20', casa: 'famiglia', vecchia: 'mia_tengo', mutuo_vecchia: true, per_lavoro: false, figli_minori: true, scuola: true, cambia_scuola: true, medico: true, lavoro: true, dichiarata: false, _da: '063049', _istat: '061022' },
  pensione: { tipo: 'altro_comune', data_trasloco: '2027-01-15', casa: 'affitto', vecchia: 'mia_vendo', medico: true, pensione: true, animale: true, utenze_nuova: 'non_so', utenze_vecchia: true, dichiarata: false, _da: '015146', _istat: '075035' },
  estero: { tipo: 'estero', data_trasloco: '2026-12-05', casa: 'comodato', medico: true, lavoro: true, dichiarata: false, _istat: '082053' },
};

// ---------- i Comuni ----------

let elenco = null;
const caricaComuni = async () => (elenco ||= fetch(new URL('../dati/comuni.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
const comuneDa = async (istat) => comuneDaRiga((await caricaComuni()).comuni.find((c) => c[0] === istat));
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'residenza-v1', alCambio: disegna });

/** L'ancora con i codici ISTAT dei due Comuni (mai dati personali). */
function scriviAncora() {
  const r = modulo.risposte;
  const p = [r.arrivo && `istat=${r.arrivo.istat}`, r.partenza && r.tipo === 'altro_comune' && `da=${r.partenza.istat}`].filter(Boolean).join('&');
  try { history.replaceState(null, '', p ? `#${p}` : location.pathname); } catch { /* niente */ }
}

/** Una casella di ricerca del Comune nella sezione del trasloco; la scelta va in risposte[chiave]. */
function ricerca({ chiave, etichetta, esempio }) {
  const box = document.createElement('div');
  box.className = 'domanda cerca-ente';
  box.id = `d-${chiave}`;
  box.innerHTML = `
    <label for="cerca-${chiave}">${esc(etichetta)}</label>
    <input type="text" id="cerca-${chiave}" placeholder="${esc(esempio)}" autocomplete="off" aria-controls="risultati-${chiave}" enterkeyhint="search">
    <ul class="risultati-enti" id="risultati-${chiave}" hidden></ul>
    <div id="scelto-${chiave}"></div>`;
  const campo = $('input', box), lista = $('ul', box);
  let attesa, trovati = [];
  campo.addEventListener('focus', () => { caricaComuni().catch(() => {}); });
  campo.addEventListener('input', () => {
    clearTimeout(attesa);
    attesa = setTimeout(async () => {
      if (campo.value.trim().length < 2) { lista.hidden = true; return; }
      lista.hidden = false;
      if (!elenco) lista.innerHTML = '<li><button type="button" disabled>Carico l\'elenco dei Comuni…</button></li>';
      try {
        trovati = cercaComune((await caricaComuni()).comuni, campo.value);
        lista.innerHTML = trovati.length
          ? trovati.map((c, i) => `<li><button type="button" data-c="${i}">${esc(c.nome)}<small>${esc(`${c.sigla} · ${REGIONI[c.regione] || ''}`)}</small></button></li>`).join('')
          : '<li><button type="button" disabled>Nessun Comune con questo nome: controlla come è scritto.</button></li>';
        $$('[data-c]', lista).forEach((b) => b.addEventListener('click', () => scegli(trovati[Number(b.dataset.c)])));
      } catch {
        lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco.</button></li>';
      }
    }, 120);
  });
  campo.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); if (trovati[0]) scegli(trovati[0]); }
    if (ev.key === 'ArrowDown') { ev.preventDefault(); $('button', lista)?.focus(); }
  });
  function scegli(c, aggiorna = true) {
    modulo.risposte[chiave] = c;
    lista.hidden = true;
    campo.value = '';
    if (aggiorna) { modulo.aggiorna(); scriviAncora(); }
  }
  function mostra(c) {
    $(`#scelto-${chiave}`).innerHTML = c
      ? `<div class="ente-scelto"><b>${esc(c.nome)} (${esc(c.sigla)})</b><span>${esc(REGIONI[c.regione] || '')}</span><span><button type="button" class="link" data-togli="${chiave}">Cambia Comune</button></span></div>`
      : '';
    $(`[data-togli="${chiave}"]`)?.addEventListener('click', () => { delete modulo.risposte[chiave]; modulo.aggiorna(); scriviAncora(); campo.focus(); });
  }
  return { box, scegli, mostra };
}

const partenza = ricerca({ chiave: 'partenza', etichetta: 'Il Comune da cui parti', esempio: 'es. Bologna, Castro LE' });
const arrivo = ricerca({ chiave: 'arrivo', etichetta: 'Il Comune in cui vai ad abitare', esempio: 'es. Roma, San Giovanni in Persiceto' });
$('#d-tipo').after(partenza.box);
partenza.box.after(arrivo.box);

// ---------- l'esito ----------

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '!'], info: ['c-no', '·'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/[?…]$/, '')]));
NOMI.partenza = 'Il Comune da cui parti';
NOMI.arrivo = 'Il Comune in cui vai';
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const giorno = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const collega = (l) => (l?.strumento
  ? `<a href="${esc(altroStrumento(l.strumento) + (l.ancora || ''))}">${esc(l.testo)}</a>`
  : l?.url ? `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.testo)}</a>` : '');
let ultimo = null;

function voce(m) {
  const [c, s] = SEGNI[m.esito] || SEGNI.info;
  const extra = [
    m.dato && NOMI[m.dato] ? `<button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : '',
    collega(m.link), collega(m.link2),
    m.fonti?.length ? `<span class="fonte-voce">${m.fonti.map(fonte).join(' · ')}</span>` : '',
  ].filter(Boolean).join(' · ');
  return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.testo)}</small>${extra ? `<small class="voce-link">${extra}</small>` : ''}</div></li>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  partenza.mostra(r.partenza);
  arrivo.mostra(r.arrivo);
  partenza.box.hidden = r.tipo !== 'altro_comune';
  arrivo.box.hidden = !r.tipo;
  $('label', arrivo.box).textContent = r.tipo === 'stesso_comune' ? 'Il tuo Comune' : 'Il Comune in cui vai ad abitare';
  if (r.tipo === 'stesso_comune' && r.arrivo && r.partenza?.istat !== r.arrivo.istat) r.partenza = r.arrivo;
  if (r.tipo === 'estero') delete r.partenza;

  const e = cambioResidenza(r);
  ultimo = e;
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const serve = e.serve.filter((s) => NOMI[s.dato]);
  const pronto = Boolean(e.tipo && e.data_trasloco);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${e.verdetto.tono}">
      <div class="occhiello">${e.tipo ? esc(e.etichetta) : 'Inizia da qui'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
      ${e.ufficio && pronto ? `<ul class="sintesi"><li><b>Anagrafe di arrivo</b> ${esc(e.ufficio.nome)} · <span class="pec">PEC ${esc(e.ufficio.pec)}</span>${e.arrivo?.sito ? ` · <a href="${esc(e.arrivo.sito)}" target="_blank" rel="noopener">sito del Comune</a>` : ''}</li></ul>` : ''}
    </section>
    ${serve.length ? `<section class="pannello"><div class="occhiello">Serve un dato</div><ul class="controlli">${serve.map((s) => `<li class="c-nd"><span class="segno" aria-hidden="true">?</span><div><b>${esc(s.titolo)}</b><small><button type="button" class="vai-a" data-vai="${esc(s.dato)}">Rispondi: ${esc(NOMI[s.dato])}</button></small></div></li>`).join('')}</ul></section>` : ''}
    ${e.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(giorno(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Fonte: ${s.fonte?.titolo || ''}. Promemoria creato con Cambio di residenza: chi avvisare; verifica sempre con il tuo Comune.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${pronto ? e.gruppi.map((g) => `<section class="pannello" aria-labelledby="t-${g.id}"><div class="occhiello">${esc(g.occhiello)}</div><h2 id="t-${g.id}">${esc(g.titolo)}</h2><ul class="controlli">${g.voci.map(voce).join('')}</ul></section>`).join('') : ''}
    ${pronto ? `<section class="pannello" aria-labelledby="t-doc">
      <div class="occhiello">I documenti</div>
      <h2 id="t-doc">La lettera per il nuovo indirizzo, pronta da firmare</h2>
      <p style="margin:0 0 10px">Una lettera sola, da adattare a banca, assicurazione e fornitori: cambia il destinatario e il numero di conto o di contratto. Mandala per PEC, email o dal sito del servizio clienti. I campi gialli sono da completare (anche nella sezione «La lettera» del questionario).</p>
      <div class="foglio" id="foglio">${lettera(r, e)}</div>
      <div class="azioni-doc">
        <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
        <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
        <a class="btn" href="${esc(mailto('', oggetto(r), testoDa(lettera(r, e))))}">Apri nel programma di posta</a>
        <span class="esito-copia" id="esito-copia" role="status"></span>
      </div>
      <h3 class="sottotitolo">La lista da stampare</h3>
      <p style="margin:0 0 10px">Tutte le voci con una casella da spuntare, e le scadenze.</p>
      <div class="azioni-doc">
        <button type="button" class="btn" id="stampa-lista">Stampa la lista</button>
        <button type="button" class="btn" id="copia-riepilogo">Copia il riepilogo</button>
        <span class="esito-copia" id="esito-riepilogo" role="status"></span>
      </div>
    </section>` : ''}
    ${pronto && e.collegamenti.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${e.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento) + l.ancora)}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>` : ''}
    ${pronto && e.avvertenze.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="avvertenze">${e.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.vai;
    if (id === 'partenza' || id === 'arrivo') { $(`#d-${id}`).hidden = false; $(`#cerca-${id}`)?.focus(); } else vaiAllaDomanda(id);
  }));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
  $('#stampa-lista')?.addEventListener('click', () => stampa(lista(ultimo)));
  $('#copia-riepilogo')?.addEventListener('click', () => copia(testo(ultimo), $('#esito-riepilogo')));
}

// ---------- esempi, ancora, cancella ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const { _istat, _da, ...es } = ESEMPI[b.dataset.esempio];
  const [a, p] = await Promise.all([_istat && comuneDa(_istat), _da && comuneDa(_da)].map((x) => Promise.resolve(x).catch(() => undefined)));
  modulo.imposta({ ...es, ...(a ? { arrivo: a } : {}), ...(p ? { partenza: p } : {}) }, { esempio: true });
}));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => { modulo.azzera(); try { history.replaceState(null, '', location.pathname); } catch { /* niente */ } });

(async () => {
  const a = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  const d = /(?:^|[#&])da=(\d{6})/.exec(location.hash)?.[1];
  const r = modulo.risposte;
  let cambiato = false;
  if (a && r.arrivo?.istat !== a) { const c = await comuneDa(a).catch(() => undefined); if (c) { arrivo.scegli(c, false); cambiato = true; } }
  if (d && r.partenza?.istat !== d) { const c = await comuneDa(d).catch(() => undefined); if (c) { partenza.scegli(c, false); cambiato = true; } }
  // dall'ancora con i due Comuni si capisce anche il tipo di trasloco (imposta lo segna nel questionario)
  if (cambiato && !r.tipo && a && d) { modulo.imposta({ ...r, tipo: a === d ? 'stesso_comune' : 'altro_comune' }); return; }
  modulo.aggiorna();
})();
