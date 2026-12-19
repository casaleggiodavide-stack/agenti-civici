// Interfaccia di «Iscrivere i figli a scuola e al nido». Tutto gira nel browser: risposte e dati per le
// lettere restano su questo dispositivo; nell'indirizzo va solo il codice ISTAT del Comune (#istat=037006), che è pubblico.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { caricaJSON, cercaIn, leggiAncora, scriviAncora } from '../src/comune/schede.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaIscrizione, luogoDa, VERIFICATO, AVVERTENZA_2027 } from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';

const ESEMPI = {
  primaria: { caso: 'iscrivere', nascita: '2021-06-14', classe: 'infanzia', luogo: 'ordinaria', tipo_scuola: 'statale', straniero: false, bisogno: 'no', vaccini: true, separati: false },
  anticipo: { caso: 'iscrivere', nascita: '2022-03-09', classe: 'infanzia', luogo: 'ordinaria', tipo_scuola: 'statale', straniero: false, bisogno: 'no', vaccini: true, separati: true },
  superiori: { caso: 'iscrivere', nascita: '2013-09-30', classe: 'media3', luogo: 'ordinaria', tipo_scuola: 'statale', straniero: false, bisogno: 'dsa', vaccini: true, separati: false },
  documenti: { caso: 'iscrivere', nascita: '2017-05-20', classe: 'nessuna', luogo: 'ordinaria', tipo_scuola: 'statale', straniero: true, senza_documenti: true, bisogno: 'no', vaccini: 'non_so', separati: false },
  nido: { caso: 'nido', nascita: '2025-11-03', isee: 22000, retta: 420, mesi: 10, autorizzato: true, extra_ue: false, malattia: false },
  piena: { caso: 'rifiuto', nascita: '2024-08-21', classe: 'nido', luogo: 'ordinaria', tipo_scuola: 'statale', motivo_rifiuto: 'posti', data_rifiuto: '2026-12-09' },
  trasferimento: { caso: 'trasferire', nascita: '2018-02-11', classe: 'primaria', luogo: 'ordinaria', momento: 'corso', trasloco: true, nulla_osta_negato: false },
  contributo: { caso: 'soldi', classe: 'superiore1', tipo_scuola: 'statale', richiesta: 'contributo', importo: 150 },
};

const CHIAVE_COMUNE = 'iscrizioni-comune';
const ricorda = (istat) => { try { if (istat) localStorage.setItem(CHIAVE_COMUNE, istat); else localStorage.removeItem(CHIAVE_COMUNE); } catch { /* niente */ } };
const ricordato = () => { try { return localStorage.getItem(CHIAVE_COMUNE); } catch { return null; } };
const elenco = () => caricaJSON(new URL('../dati/comuni.json', import.meta.url));

let comune = null; // { istat, nome, sigla, regione }
const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'iscrizioni-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}"${f.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// ---------- il Comune (facoltativo) ----------

const box = document.createElement('div');
box.className = 'domanda cerca-ente';
box.innerHTML = `
  <label for="cerca-comune">In quale Comune?</label>
  <p class="aiuto" id="aiuto-comune">Facoltativo. Apre l'elenco delle scuole statali del Comune.</p>
  <input type="text" id="cerca-comune" placeholder="es. Bologna, Bari, San Giovanni in Persiceto" autocomplete="off" aria-controls="risultati-comuni" aria-describedby="aiuto-comune" enterkeyhint="search">
  <ul class="risultati-enti" id="risultati-comuni" hidden></ul>
  <div id="comune-scelto"></div>`;
$('#s-dove').append(box);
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

function mostraComune() {
  $('#comune-scelto').innerHTML = comune ? `<div class="ente-scelto"><b>${esc(comune.nome)}</b> <span>${esc(`${comune.sigla} · ${comune.regione}`)}</span><span><button type="button" class="link" id="togli-comune">Cambia Comune</button></span></div>` : '';
  $('#togli-comune')?.addEventListener('click', () => { togliComune(); modulo.aggiorna(); campo.focus(); });
}
function togliComune() { comune = null; mostraComune(); ricorda(null); scriviAncora({}); }

async function scegli(istat) {
  lista.hidden = true;
  campo.value = '';
  const riga = (await elenco()).comuni.find((c) => c[0] === istat);
  if (!riga) return;
  comune = { istat: riga[0], nome: riga[1], sigla: riga[2], regione: riga[3], scuole: riga[4] };
  scriviAncora({ istat });
  ricorda(istat);
  mostraComune();
  // la zona si capisce dalla provincia
  const luogo = luogoDa(comune.sigla);
  if (!modulo.esempio && modulo.risposte.caso && DOMANDE.find((d) => d.id === 'luogo').visibile(modulo.risposte) && modulo.risposte.luogo !== luogo) modulo.imposta({ ...modulo.risposte, luogo });
  else modulo.aggiorna();
}

// ---------- l'esito ----------

function scheda(righe) {
  if (!righe?.length) return '';
  return `<section class="pannello" aria-labelledby="t-scheda"><div class="occhiello">In breve</div><h2 id="t-scheda">Dove, quando e come</h2>
    <dl class="scheda-scuola">${righe.map((x) => `<dt>${esc(x.etichetta)}</dt><dd>${esc(x.valore)}${x.link ? ` <a href="${esc(x.link.url)}"${x.link.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(x.link.testo)}</a>` : ''}</dd>`).join('')}</dl></section>`;
}

function conto(righe) {
  if (!righe?.length) return '';
  return `<section class="pannello"><div class="occhiello">Il calcolo</div><ul class="conto-righe">${righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
}

function voci(lista) {
  if (!lista.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
    <ul class="controlli">${lista.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>`;
}

function scadenze(lista) {
  if (!lista.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Il promemoria</div><h2 id="t-scad">Le date da segnare</h2>
    <ul class="scadenze">${lista.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : s.giorniMancanti === 1 ? 'domani' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Controlla sempre la data sul sito della scuola, del Ministero, del Comune o dell'INPS.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function lettere(r, v) {
  if (!v.documenti.length) return '';
  return `<section class="pannello" aria-labelledby="t-doc"><div class="occhiello">${v.documenti.length > 1 ? 'Le lettere' : 'La lettera'}</div>
    <h2 id="t-doc">${v.documenti.length > 1 ? 'Pronte da completare' : 'Pronta da completare'}</h2>
    <p style="margin:0 0 12px">I campi gialli sono da completare. Consegnala in segreteria e fatti dare una copia con il numero di protocollo, oppure mandala per email o PEC e conserva la ricevuta.</p>
    ${v.documenti.map((d) => {
      const html = lettera(r, d.tipo, comune);
      return `<div class="lettera"><h3>${esc(d.titolo)}</h3><p class="aiuto">${esc(d.quando)}</p>
      <div class="foglio" id="foglio-${d.tipo}">${html}</div>
      <div class="azioni-doc">
        <button type="button" class="btn btn-primario" data-copia="${d.tipo}">Copia il testo</button>
        <button type="button" class="btn" data-stampa="${d.tipo}">Stampa o salva in PDF</button>
        <a class="btn" href="${esc(mailto('', oggetto(r, d.tipo), testoDa(html)))}">Apri nel programma di posta</a>
        <span class="esito-copia" id="esito-copia-${d.tipo}" role="status"></span>
      </div></div>`;
    }).join('')}
  </section>`;
}

function temi(lista) {
  if (!lista.length) return '';
  return `<section class="pannello" aria-labelledby="t-temi"><div class="occhiello">Da sapere</div><h2 id="t-temi">Le regole, una per una</h2>
    <div class="temi">${lista.map((t) => `<details data-tema="${esc(t.id)}"><summary>${esc(t.titolo)}</summary><p>${esc(t.testo)}</p>${t.fonti.length ? `<p><small>${t.fonti.map(fonte).join(' · ')}</small></p>` : ''}</details>`).join('')}</div></section>`;
}

function rimandi(lista) {
  if (!lista.length) return '';
  return `<section class="pannello" aria-labelledby="t-rim"><div class="occhiello">Gli strumenti giusti</div><h2 id="t-rim">Continua da qui</h2>
    <ul class="rimandi">${lista.map((x) => `<li><a class="btn" href="${esc(x.url)}"${x.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(x.titolo)}</a><span>${esc(x.testo)}</span></li>`).join('')}</ul></section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const aperti = new Set($$('.temi details[open]').map((d) => d.dataset.tema));
  const v = valutaIscrizione(r, { comune });
  const verificato = data(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.caso ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${scheda(v.scheda)}
    ${conto(v.calcolo)}
    ${voci(v.voci)}
    ${scadenze(v.scadenze)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${lettere(r, v)}
    ${temi(v.temi)}
    ${rimandi(v.rimandi)}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul>
      <p class="aiuto" style="margin:8px 0 0">${esc(AVVERTENZA_2027)}</p></section>` : ''}`;
  $$('.temi details').forEach((d) => { if (aperti.has(d.dataset.tema)) d.open = true; });
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-copia]').forEach((b) => b.addEventListener('click', () => copia(testoDa($(`#foglio-${b.dataset.copia}`).innerHTML), $(`#esito-copia-${b.dataset.copia}`))));
  $$('[data-stampa]').forEach((b) => b.addEventListener('click', () => stampa($(`#foglio-${b.dataset.stampa}`).innerHTML)));
}

// ---------- esempi e memoria ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => { togliComune(); modulo.azzera(); });

// il Comune si ricorda sul dispositivo e si può aprire da un altro strumento con #istat=...
const daAncora = () => { const i = leggiAncora().istat; return /^\d{6}$/.test(i || '') ? i : null; };
(async () => {
  const istat = daAncora() || ricordato();
  if (istat) await scegli(istat).catch(() => modulo.aggiorna()); else modulo.aggiorna();
})();
window.addEventListener('hashchange', () => { const i = daAncora(); if (i && i !== comune?.istat) scegli(i).catch(() => {}); });
