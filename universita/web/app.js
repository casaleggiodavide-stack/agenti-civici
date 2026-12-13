// Interfaccia di «Università: tasse e borse di studio». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.
// Apertura da un altro strumento: #area=puglia (solo il codice pubblico della Regione).

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaUniversita, VERIFICATO, ANNO, AREE, fmtEur } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';

const ESEMPI = {
  notax: { caso: 'tasse', area: 'puglia', statale: true, corso: 'laurea', anno: 2, cfu_anno: 30, isee: 25000, disabilita: false },
  fuoricorso: { caso: 'tasse', area: 'campania', statale: true, corso: 'laurea', anno: 5, cfu_anno: 30, isee: 16000, disabilita: false },
  borsa: { caso: 'borsa', area: 'sicilia', ente: 'ERSU Catania', corso: 'laurea', anno: 3, cfu_totali: 70, bonus_usato: 0, gia_titolo: false, isee: 12000, ispe: 20000, abitazione: 'fuori_sede', stem: false, disabilita: false },
  matricola: { caso: 'borsa', area: 'emilia', corso: 'ciclo5', anno: 1, gia_titolo: false, isee: 9800, ispe: 15000, abitazione: 'fuori_sede', stem: false, disabilita: false },
  esclusa: { caso: 'esito', area: 'lazio', esito_tipo: 'escluso', motivo: 'merito', corso: 'laurea', anno: 2, cfu_totali: 27, isee: 15000, ispe: 22000, abitazione: 'pendolare', data_esito: '2026-11-20', giorni_ente: 10 },
  revoca: { caso: 'esito', area: 'toscana', esito_tipo: 'revoca', corso: 'laurea', anno: 1, cfu_30nov: 15, data_esito: '2026-12-05', giorni_ente: 15 },
  detrazioni: { caso: 'detrazioni', statale: true, tasse_pagate: 1250, affitto: 4200, distanza: true, provincia_diversa: true, contratto: true, tracciabile: true },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'universita-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}"${f.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(f.titolo)}</a>`;
const giorno = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function conto(c) {
  if (!c?.righe?.length) return '';
  return `<section class="pannello"><div class="occhiello">Il calcolo</div><ul class="conto-righe">${c.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
}

function pannelloEnte(e) {
  if (!e) return '';
  const soglie = e.soglie?.isee ? `ISEE fino a ${fmtEur(e.soglie.isee)}${e.soglie.ispe ? `, ISPE fino a ${fmtEur(e.soglie.ispe)}` : ''}` : '';
  return `<section class="pannello" aria-labelledby="t-ente"><div class="occhiello">Chi gestisce la borsa${e.regione ? ` in ${esc(e.regione)}` : ''}</div>
    <h2 id="t-ente">${esc(e.breve || 'Scegli l\'ente')}</h2>
    <p style="margin:0">${esc(e.testo)}</p>
    ${e.breve ? `<dl class="ente-dati">
      ${soglie ? `<dt>Soglie del bando ${esc(ANNO)}</dt><dd>${esc(soglie)}</dd>` : ''}
      ${e.scadenza ? `<dt>Scadenza della domanda ${esc(ANNO)}</dt><dd>${esc(giorno(e.scadenza))}${e.scadenze_note ? `. ${esc(e.scadenze_note)}` : ''}</dd>` : ''}
      ${e.tassa_testo ? `<dt>Tassa regionale</dt><dd>${esc(e.tassa_testo)}</dd>` : ''}
    </dl>
    <p style="margin:8px 0 0">${e.bando ? `<a class="btn" href="${esc(e.bando)}" target="_blank" rel="noopener">Il bando ${esc(ANNO)}</a> ` : ''}<a class="btn" href="${esc(e.sito)}" target="_blank" rel="noopener">Il sito</a></p>` : ''}
    <p class="aiuto" style="margin:8px 0 0">Il bando ${esc(ANNO.replace(/\d{4}\/(\d{4})/, (m, b) => `${b}/${Number(b) + 1}`))} esce di solito tra la primavera e l'estate: controlla il sito da maggio.</p>
  </section>`;
}

function misure(lista) {
  if (!lista?.length) return '';
  return `<section class="pannello" aria-labelledby="t-mis"><div class="occhiello">Non solo la borsa</div><h2 id="t-mis">Gli altri aiuti</h2>
    <ul class="misure">${lista.map((m) => `<li><b>${esc(m.titolo)}</b><span>${esc(m.testo)}${m.fonte ? ` (${fonte(m.fonte)})` : ''}</span></li>`).join('')}</ul></section>`;
}

function rimandi(lista) {
  if (!lista?.length) return '';
  return `<section class="pannello" aria-labelledby="t-rim"><div class="occhiello">Gli strumenti giusti</div><h2 id="t-rim">Continua da qui</h2>
    <ul class="rimandi">${lista.map((r) => `<li><a class="btn" href="${esc(r.url)}">${esc(r.titolo)}</a><span>${esc(r.testo)}</span></li>`).join('')}</ul></section>`;
}

function pannelloDocumento(r, v) {
  if (!v.documento) return '';
  const html = lettera(r, v);
  if (!html) return '';
  const d = destinatario(r);
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Il documento</div>
    <h2 id="t-doc">${v.documento.tipo === 'proroga' ? 'La richiesta di proroga e di rate' : 'La richiesta di riesame'}, pronta da completare</h2>
    <p style="margin:0 0 10px">Mandala per PEC all'ente${d.pec ? `, <b>${esc(d.pec)}</b>` : ''} o dal suo portale, entro il termine del bando, e conserva la ricevuta. I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.pec || '', oggetto(r, v), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaUniversita(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.caso ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${conto(v.calcolo)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${pannelloEnte(v.ente)}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Il promemoria</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Università: tasse e borse di studio. Verifica sempre le date sul bando.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${pannelloDocumento(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}${p.link ? ` <a href="${esc(p.link)}" target="_blank" rel="noopener">Apri</a>` : ''}</li>`).join('')}</ol></section>` : ''}
    ${misure(v.misure)}
    ${rimandi(v.rimandi)}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul>
      <p class="aiuto" style="margin:8px 0 0">Soglie e importi valgono per il ${esc(ANNO)}. Quelli del prossimo anno li fissa il Ministero entro fine febbraio; il regolamento del tuo ateneo e il bando della tua Regione possono darti di più.</p></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());

// #area=… da «Per te»: imposta la Regione dell'università se non è già scritta.
const area = /(?:^|[#&])area=([a-z-]+)/.exec(location.hash)?.[1];
if (area && AREE.some(([id]) => id === area) && !modulo.risposte.area) modulo.imposta({ ...modulo.risposte, area });
else modulo.aggiorna();

montaFoto({
  contenitore: $('#foto'), strumento: 'Università: tasse e borse di studio', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'l\'attestazione ISEE, il libretto degli esami, la graduatoria o la comunicazione dell\'ente',
  note: 'Leggi solo ISEE, ISPE, crediti, anno di corso, date ed esito. Non trascrivere nomi, codici fiscali, matricole o indirizzi.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
