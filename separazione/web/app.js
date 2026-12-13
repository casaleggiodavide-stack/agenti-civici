// Interfaccia di «Separazione e divorzio». Tutto gira nel browser: nomi, date e recapiti
// non lasciano il dispositivo.

import { $, $$, esc, eur, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE, situazione, comunePossibile } from '../src/domande.js';
import { valutaSeparazione, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, TITOLO } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  comune: { legame: 'matrimonio', fase: 'inizio', accordo: 'si', violenza: false, figli_minori: false, figli_non_autosufficienti: false, figli_disabili: false, casa: 'affitto', regime: 'separazione', trasferimenti: false, redditi: 'simili', tipo_separazione: 'comune', data_separazione: tra(20) },
  figli: { legame: 'matrimonio', fase: 'inizio', accordo: 'si', violenza: false, figli_minori: true, figli_non_autosufficienti: false, figli_disabili: false, casa: 'proprieta_comune', regime: 'comunione', trasferimenti: true, redditi: 'diversi', tipo_separazione: 'negoziazione' },
  divorzio: { legame: 'matrimonio', fase: 'separati', accordo: 'si', violenza: false, figli_minori: false, figli_non_autosufficienti: true, figli_disabili: false, casa: 'proprieta_uno', regime: 'separazione', trasferimenti: false, redditi: 'simili', tipo_separazione: 'consensuale', data_separazione: tra(-200), riconciliazione: false },
  giudiziale: { legame: 'matrimonio', fase: 'inizio', accordo: 'no', violenza: false, figli_minori: true, figli_non_autosufficienti: false, figli_disabili: false, casa: 'affitto', regime: 'comunione', trasferimenti: false, redditi: 'uno_senza', tipo_separazione: 'giudiziale', data_separazione: tra(45) },
  conviventi: { legame: 'convivenza', accordo: 'parziale', violenza: false, figli_minori: true, figli_non_autosufficienti: false, figli_disabili: false, casa: 'affitto', contratto: false, redditi: 'diversi' },
  unione: { legame: 'unione_civile', fase_unione: 'dichiarato', accordo: 'si', violenza: false, figli_minori: false, figli_non_autosufficienti: false, figli_disabili: false, casa: 'proprieta_comune', regime: 'comunione', trasferimenti: false, redditi: 'simili', data_dichiarazione: tra(-40) },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'separazione-v1', alCambio: disegna });

const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
NOMI.figli = NOMI.figli_minori;
const ALIAS = { figli: 'figli_minori' };
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const STATI = { si: ['Possibile', 'si'], forse: ['Da valutare', 'forse'], no: ['Non per voi', 'no'], fatto: ['Già fatto', 'si'] };
let FONTI_PER_ID = {};

function mancano(e) {
  if (!e.mancano.length) return '';
  return `<section class="pannello" aria-labelledby="t-manca"><div class="occhiello">Per essere precisi</div><h2 id="t-manca">Mi mancano ancora</h2>
    <ul class="controlli">${e.mancano.map((id) => { const q = ALIAS[id] || id; return `<li class="c-nd"><span class="segno" aria-hidden="true">?</span><div><b>${esc(NOMI[q] || id)}</b><small><button type="button" class="vai-a" data-vai="${q}">Rispondi</button></small></div></li>`; }).join('')}</ul></section>`;
}

function avvisi(e) {
  return e.avvisi.map((a) => `<section class="pannello ${a.tono === 'no' ? 'urgente' : a.tono === 'forse' ? 'attenzione' : ''}">
    <p style="margin:0"><b>${esc(a.titolo)}</b>. ${esc(a.testo)}</p>
    ${a.tono === 'no' ? '<p class="telefono-1522"><a class="btn btn-primario" href="tel:1522">Chiama il 1522</a> <a class="btn" href="tel:112">Emergenza: 112</a></p>' : ''}
    ${a.fonti ? `<ul class="fonti">${a.fonti.map((id) => FONTI_PER_ID[id]).filter(Boolean).map((f) => `<li>${fonte(f)}</li>`).join('')}</ul>` : ''}</section>`).join('');
}

function date(e) {
  if (!e.date.length) return '';
  return `<section class="pannello" aria-labelledby="t-date"><div class="occhiello">Calcolate dalla data che hai scritto</div><h2 id="t-date">Le date</h2>
    <ul class="scadenze">${e.date.map((d) => {
      const g = Math.round((data(d.data) - data(e.oggi)) / 864e5);
      return `<li class="${d.passata ? 'scaduta' : ''}">
      <span class="quando">${esc(breve(d.data))}<small>${d.passata ? 'già passata' : g === 0 ? 'oggi' : `tra ${g.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(d.titolo)}</b><span>${esc(d.testo)}</span>${d.passata ? '' : pulsantiCalendario({ titolo: d.titolo, data: d.data, descrizione: `${d.testo} Promemoria creato con «Separazione e divorzio»: verifica la data con l'ufficio o con un avvocato.`, anticipo: 7 }, { conIcs: !incorporata() })}</span></li>`;
    }).join('')}</ul></section>`;
}

function strade(e) {
  if (!e.strade.length) return '';
  const ordine = { fatto: 0, si: 1, forse: 2, no: 3 };
  const lista = [...e.strade].sort((a, b) => ordine[a.stato] - ordine[b.stato]);
  return `<section class="pannello" aria-labelledby="t-strade"><div class="occhiello">Le regole sono le stesse per tutti e due</div><h2 id="t-strade">Le strade possibili</h2>
    <ul class="strade">${lista.map((s) => {
      const [et, tono] = STATI[s.stato] || STATI.forse;
      return `<li data-tono="${tono}">
        <span class="pill p-${tono}">${esc(et)}</span>
        <b>${esc(s.titolo)}</b><span>${esc(s.perche)}</span>
        ${s.stato !== 'no' && s.comporta?.length ? `<details><summary>Cosa comporta</summary><ul class="passi">${s.comporta.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>${s.costo ? `<p class="nota"><b>Costo:</b> ${esc(s.costo)}</p>` : ''}</details>` : ''}
        <small>${s.fonti.map((id) => FONTI_PER_ID[id]).filter(Boolean).map(fonte).join(' · ')}</small></li>`;
    }).join('')}</ul></section>`;
}

function costi(e) {
  if (!e.costi.length) return '';
  return `<section class="pannello" aria-labelledby="t-costi"><div class="occhiello">Solo cifre scritte nelle norme</div><h2 id="t-costi">I costi certi</h2>
    <ul class="conti">${e.costi.map((c) => `<li><span>${esc(c.voce)}${c.testo ? `<small>${esc(c.testo)}</small>` : ''}</span><b>${c.euro === null ? '—' : c.euro === 0 ? 'nulla' : esc(eur(c.euro))}</b>${c.fonte && FONTI_PER_ID[c.fonte] ? `<small class="fonte-voce">${fonte(FONTI_PER_ID[c.fonte])}</small>` : ''}</li>`).join('')}</ul>
    ${e.collegamenti.some((l) => l.strumento === 'patrocinio') ? `<p class="nota">Il reddito basso dà diritto all'avvocato pagato dallo Stato: <a href="${esc(altroStrumento('patrocinio'))}">controlla se ti spetta il patrocinio</a>.</p>` : ''}
  </section>`;
}

function criteri(e) {
  if (!e.criteri.length) return '';
  return `<section class="pannello" aria-labelledby="t-criteri"><div class="occhiello">Criteri, non cifre: la legge non ha tabelle</div><h2 id="t-criteri">Come si decide su figli, casa e assegni</h2>
    <ul class="strade">${e.criteri.map((c) => `<li${c.tono === 'forse' ? ' data-tono="forse"' : ''}><b>${esc(c.titolo)}</b><span>${esc(c.testo)}</span>${FONTI_PER_ID[c.fonte] ? `<small>${fonte(FONTI_PER_ID[c.fonte])}</small>` : ''}</li>`).join('')}</ul>
    <p class="nota">Le cifre degli assegni le concordate voi o le decide il giudice caso per caso. Diffida di chi ti dà un importo «di legge»: non esiste.</p></section>`;
}

function documenti(e) {
  if (!e.documenti.length) return '';
  return `<section class="pannello"><div class="occhiello">Da preparare</div><h2>I documenti</h2><ul class="passi">${e.documenti.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></section>`;
}

function promemoria(e) {
  if (!e.promemoria.length) return '';
  return `<section class="pannello" aria-labelledby="t-prom"><div class="occhiello">Una lista da usare insieme</div><h2 id="t-prom">Le cose da decidere</h2>
    <div id="lista-prom">${e.promemoria.map((p) => `<h3 class="sottotitolo">${esc(p.tema)}</h3><ul class="passi">${p.voci.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}</div>
    <div class="azioni-doc"><button type="button" class="btn" id="copia-prom">Copia la lista</button><span class="esito-copia" id="esito-prom" role="status"></span></div></section>`;
}

function pannelloLettera(r) {
  if (!comunePossibile(r)) return '';
  const html = lettera(r);
  const email = ''; // l'indirizzo dell'ufficio lo scrivi tu: è sul sito del Comune
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">La traccia</div>
    <h2 id="t-doc">${esc(TITOLO)}</h2>
    <p style="margin:0 0 10px">Molti Comuni hanno un modulo o una prenotazione online: guarda prima sul sito del Comune. Altrimenti mandate questa richiesta all'ufficio di stato civile, firmata da tutti e due. I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(email, oggetto(r), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaSeparazione(situazione(r));
  FONTI_PER_ID = Object.fromEntries(e.fonti.map((f) => [f.id, f]));
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(e.verdetto.tono === 'dato' ? 'neutro' : e.verdetto.tono)}">
      <div class="occhiello">${e.legame ? 'Il quadro' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${avvisi(e)}
    ${mancano(e)}
    ${date(e)}
    ${strade(e)}
    ${costi(e)}
    ${criteri(e)}
    ${documenti(e)}
    ${promemoria(e)}
    ${pannelloLettera(r)}
    ${e.collegamenti.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${e.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento))}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
  $('#copia-prom')?.addEventListener('click', () => copia(testoDa($('#lista-prom').innerHTML), $('#esito-prom')));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio], { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
