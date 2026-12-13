// Interfaccia di «Concorsi pubblici». Tutto gira nel browser: i dati personali non lasciano
// il dispositivo e non entrano mai nell'indirizzo della pagina (nell'ancora solo #regione=).

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaConcorsi, riepilogoBandi, filtraBandi, nomeRegione, VERIFICATO, PAGINE_UFFICIALI } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI_DOC } from '../src/documento.js';

const oggiIso = () => new Date().toISOString().slice(0, 10);
const giorniFa = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

const ESEMPI = {
  partecipare: { caso: 'partecipare', cittadinanza: 'italiana', eta: 31, titolo_richiesto: 'diploma', titolo: 'laurea', diritti_politici: true, licenziato: false, condanne: 'no', spid: true, pec: false, disabilita: 'dsa', militare: false, servizio_ente: false, figli: 1, regione: 'lombardia' },
  straniera: { caso: 'partecipare', cittadinanza: 'lungo_periodo', eta: 38, titolo_richiesto: 'laurea', titolo: 'magistrale', titolo_estero: true, diritti_politici: true, licenziato: false, condanne: 'no', spid: true, pec: true, disabilita: 'no', regione: 'lazio' },
  titoli: { caso: 'dopo', problema: 'titoli', data_conoscenza: giorniFa(12), verbali_visti: false, punti_attribuiti: 4.5, punti_attesi: 6, concorso: 'Concorso per 5 istruttori amministrativi' },
  idoneo: { caso: 'dopo', problema: 'scorrimento', ente_tipo: 'locale', polizia_locale: false, data_graduatoria: '2025-03-14', posti: 20, posizione: 23, eccezione_idonei: 'no' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'concorsi-v1', alCambio: disegna });


const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const TONO = { si: 'si', forse: 'forse', no: 'no', dato: 'neutro', neutro: 'neutro' };
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function elencoVoci(titolo, occhiello, voci) {
  if (!voci.length) return '';
  return `<section class="pannello"><div class="occhiello">${esc(occhiello)}</div><h2>${esc(titolo)}</h2>
    <ul class="controlli">${voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.fonte ? ` <span class="fonte-voce">(${esc(m.fonte.titolo)})</span>` : ''}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>`;
}

function pannelloDocumento(tipo, r) {
  const html = lettera(tipo, r);
  const d = destinatario(r);
  return `<section class="pannello" aria-labelledby="t-doc-${tipo}">
    <div class="occhiello">La lettera</div>
    <h2 id="t-doc-${tipo}">${esc(TITOLI_DOC[tipo])}, pronta da completare</h2>
    <p style="margin:0 0 10px">Mandala per PEC${d.pec ? ` a <b>${esc(d.pec)}</b>` : ' all\'ente che ha bandito il concorso'} e conserva la ricevuta. I campi gialli sono da completare.${tipo === 'correzione' ? ' Non ferma i termini per il ricorso.' : ''}</p>
    <div class="foglio" id="foglio-${tipo}">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" data-copia="${tipo}">Copia il testo</button>
      <button type="button" class="btn" data-stampa="${tipo}">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.pec || '', oggetto(tipo, r), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia-${tipo}" role="status"></span>
    </div>
  </section>`;
}

// ---------- l'elenco dei bandi aperti ----------

const cache = new Map();
const vista = { cerca: '', ordine: 'chiusura', verso: 1, tutti: false };
let indice = null;

async function prendi(url) {
  if (!cache.has(url)) cache.set(url, fetch(url).then((x) => { if (!x.ok) throw new Error(x.status); return x.json(); }));
  return cache.get(url);
}

function righeBandi(lista, scheda) {
  if (!lista.length) return '<tr><td colspan="5">Nessun bando con queste parole.</td></tr>';
  return lista.map((b) => `<tr>
    <td class="n" data-ordina="${esc(b.chiusura)}">${esc(breve(b.chiusura))}</td>
    <td>${esc(b.ente || '')}</td>
    <td><a href="${esc(scheda + b.id)}" target="_blank" rel="noopener">${esc(b.titolo.length > 220 ? b.titolo.slice(0, 217) + '…' : b.titolo)}</a></td>
    <td class="n">${b.posti ?? '–'}</td>
    <td>${esc(b.valutazione || '')}</td></tr>`).join('');
}

function disegnaBandi(box, regione, dati) {
  const { aperti, bandi, posti, inScadenza } = riepilogoBandi(dati.bandi, oggiIso());
  const filtrati = filtraBandi(aperti, vista);
  const mostrati = vista.tutti ? filtrati : filtrati.slice(0, 50);
  const freccia = (k) => (vista.ordine === k ? (vista.verso > 0 ? 'ascending' : 'descending') : null);
  const th = (k, t) => `<th scope="col" data-k="${k}"${freccia(k) ? ` aria-sort="${freccia(k)}"` : ''}><button type="button">${t}</button></th>`;
  box.innerHTML = `<div class="occhiello">Dal portale inPA, aggiornato al ${esc(breve(indice.aggiornato))}</div>
    <h2>${bandi ? `${bandi.toLocaleString('it-IT')} bandi aperti ${regione === 'nazionali' ? 'nazionali' : `in ${esc(nomeRegione(regione))}`}` : 'Nessun bando aperto in questo elenco'}</h2>
    ${bandi ? `<p style="margin:0 0 10px">Per ${posti.toLocaleString('it-IT')} posti in tutto${inScadenza ? `; ${inScadenza} chiudono entro una settimana` : ''}. Molti bandi nazionali valgono per tutta Italia: guarda anche l'elenco «Bandi nazionali». Il bando completo e la candidatura sono sulla scheda di inPA.</p>
    <label for="cerca-bandi">Cerca per ente o profilo</label>
    <input type="search" id="cerca-bandi" value="${esc(vista.cerca)}" placeholder="es. istruttore amministrativo, Bergamo, infermiere" autocomplete="off">
    <div class="tabella-bandi"><table id="tab-bandi">
      <thead><tr>${th('chiusura', 'Chiude')}${th('ente', 'Ente')}<th scope="col">Concorso</th>${th('posti', 'Posti')}<th scope="col">Valutazione</th></tr></thead>
      <tbody>${righeBandi(mostrati, indice.scheda)}</tbody>
    </table></div>
    ${filtrati.length > mostrati.length ? `<p><button type="button" class="link" id="tutti-bandi">Mostra tutti i ${filtrati.length} bandi</button></p>` : ''}` : ''}
    <p class="aiuto">Fonte: ${esc(indice.fonte)}, licenza ${esc(indice.licenza)}. Controlla sempre il bando: date e requisiti possono cambiare con una rettifica.</p>`;
  const campo = $('#cerca-bandi', box);
  campo?.addEventListener('input', () => {
    vista.cerca = campo.value;
    const f = filtraBandi(aperti, vista);
    $('#tab-bandi tbody', box).innerHTML = righeBandi(vista.tutti ? f : f.slice(0, 50), indice.scheda);
  });
  $('#tutti-bandi', box)?.addEventListener('click', () => { vista.tutti = true; disegnaBandi(box, regione, dati); });
  $$('#tab-bandi th[data-k] button', box).forEach((b) => b.addEventListener('click', () => {
    const k = b.closest('th').dataset.k;
    vista.verso = vista.ordine === k ? -vista.verso : (k === 'posti' ? -1 : 1);
    vista.ordine = k;
    disegnaBandi(box, regione, dati);
    $(`#tab-bandi th[data-k="${k}"] button`, box)?.focus();
  }));
}

async function caricaBandi(regione) {
  const box = $('#bandi');
  if (!box) return;
  try {
    indice = await prendi('dati/regioni.json');
    const file = indice.regioni[regione === 'nazionali' ? 'nazionali' : nomeRegione(regione)]?.file || regione;
    const dati = await prendi(`dati/r/${file}.json`);
    if ($('#bandi') === box) disegnaBandi(box, regione, dati);
  } catch {
    box.innerHTML = '<div class="occhiello">I bandi aperti</div><p>Non riesco a leggere l\'elenco adesso. Cerca direttamente sul portale inPA o nella Gazzetta Ufficiale.</p>';
  }
}

// ---------- l'esito ----------

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaConcorsi(r, { oggi: oggiIso() });
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const ufficiali = `<ul class="fonti">${PAGINE_UFFICIALI.map((p) => `<li>${fonte(p)}</li>`).join('')}</ul>`;
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(TONO[v.verdetto.tono] || 'neutro')}">
      <div class="occhiello">${r.caso ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${elencoVoci(r.caso === 'partecipare' ? 'I requisiti generali' : 'Cosa abbiamo verificato', 'Il nostro controllo', v.voci)}
    ${elencoVoci('Aiuti, riserve e preferenze', 'Quello che puoi chiedere', v.aiuti)}
    ${v.calcolo?.righe ? `<section class="pannello"><div class="occhiello">Il calcolo</div><ul class="conto-righe">${v.calcolo.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Concorsi pubblici. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${r.caso === 'partecipare' && r.regione ? '<section class="pannello" id="bandi" aria-live="polite"><div class="occhiello">I bandi aperti</div><p>Leggo l\'elenco…</p></section>' : ''}
    ${r.caso === 'partecipare' && !r.regione ? `<section class="pannello"><div class="occhiello">I bandi aperti</div><p>Scegli una Regione nel questionario per vedere l'elenco, oppure cerca sulle pagine ufficiali:</p>${ufficiali}</section>` : ''}
    ${v.documenti.map((t) => pannelloDocumento(t, r)).join('')}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}${p.link ? ` <a href="${esc(p.link)}"${p.link.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${p.link.startsWith('http') ? 'Apri' : 'Chiedo gli atti'}</a>` : ''}</li>`).join('')}</ol></section>` : ''}
    ${r.caso === 'partecipare' ? `<section class="pannello"><details><summary><b>I titoli di preferenza, nell'ordine di legge</b></summary><p class="aiuto">Valgono solo a parità di punteggio, se li hai dichiarati nella domanda (D.P.R. 487/1994, art. 5, comma 4).</p><ol class="preferenze">${v.preferenze.map(([l, t]) => `<li><b>${esc(l)})</b> ${esc(t)}</li>`).join('')}</ol></details></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-copia]').forEach((b) => b.addEventListener('click', () => copia(testoDa($('#foglio-' + b.dataset.copia).innerHTML), $('#esito-copia-' + b.dataset.copia))));
  $$('[data-stampa]').forEach((b) => b.addEventListener('click', () => stampa($('#foglio-' + b.dataset.stampa).innerHTML)));
  if (r.caso === 'partecipare' && r.regione) caricaBandi(r.regione);
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());

// #regione=lombardia (da «Per te» o da un link): apre l'elenco dei bandi di quella Regione
const daAncora = new URLSearchParams(location.hash.slice(1)).get('regione');
if (daAncora && nomeRegione(daAncora) && modulo.risposte.regione !== daAncora) {
  modulo.imposta({ ...modulo.risposte, caso: modulo.risposte.caso || 'partecipare', regione: daAncora });
} else {
  modulo.aggiorna();
}

