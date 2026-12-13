// Interfaccia di «Basta telefonate e pubblicità». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaTelemarketing, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';

const ESEMPI = {
  cellulare: { canale: 'chiamata', chiede_dati: false, energia: false, iscritto: 'no', intestatario: true, cliente: false, numero: 'richiamabile', azienda_nota: true, contratto: false },
  iscritto: { canale: 'chiamata', chiede_dati: false, energia: false, iscritto: 'si', data_iscrizione: '2026-09-10', consenso_dopo: false, cliente: false, numero: 'richiamabile', azienda_nota: true, contratto: false },
  luce: { canale: 'chiamata', chiede_dati: false, energia: true, iscritto: 'si', data_iscrizione: '2025-03-01', consenso_dopo: false, cliente: false, numero: 'non_richiamabile', azienda_nota: true, contratto: false },
  robot: { canale: 'robot', chiede_dati: false, energia: false, consenso: 'no', iscritto: 'no', intestatario: true, cliente: false, numero: 'diversi', azienda_nota: false },
  sms: { canale: 'sms', chiede_dati: false, energia: false, cliente: false, consenso: 'no', azienda_nota: true },
  reclamo: { canale: 'email', chiede_dati: false, cliente: false, consenso: 'non_so', azienda_nota: true, data_richiesta: '2026-10-20', risposta: 'no' },
  posta: { canale: 'posta', elenco: false, azienda_nota: true },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'telemarketing-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}"${f.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(f.titolo)}</a>`;
const TITOLI_DOC = { richiesta: 'La lettera all\'azienda, pronta da completare', reclamo: 'Il reclamo al Garante privacy, pronto da completare' };
const COME = {
  richiesta: (d) => `Mandala per PEC o email all'indirizzo privacy dell'azienda${d.pec ? `, <b>${esc(d.pec)}</b>` : ''}, e conserva la ricevuta: da quando la ricevono parte il mese per risponderti.`,
  reclamo: () => 'Mandalo per PEC a <b>protocollo@pec.gpdp.it</b>, oppure per raccomandata con ricevuta di ritorno. Firmalo con firma digitale, oppure a mano allegando un documento d\'identità. È gratuito.',
};

function rimandi(lista) {
  if (!lista?.length) return '';
  return `<section class="pannello" aria-labelledby="t-rim"><div class="occhiello">Gli strumenti giusti</div><h2 id="t-rim">Continua da qui</h2>
    <ul class="rimandi">${lista.map((r) => `<li><a class="btn" href="${esc(r.url)}">${esc(r.titolo)}</a><span>${esc(r.testo)}</span></li>`).join('')}</ul></section>`;
}

function pannelloDocumento(r, tipo, i) {
  const html = lettera(r, tipo);
  if (!html) return '';
  const d = destinatario(r, tipo);
  return `<section class="pannello" aria-labelledby="t-doc-${i}">
    <div class="occhiello">${i === 0 ? 'Il documento' : 'Se devi riscriverla'}</div>
    <h2 id="t-doc-${i}">${esc(TITOLI_DOC[tipo])}</h2>
    <p style="margin:0 0 10px">${COME[tipo](d)} I campi gialli sono da completare.</p>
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
  const v = valutaTelemarketing(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.canale ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${rimandi(v.rimandi)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Basta telefonate e pubblicità. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul>
      <p class="aiuto" style="margin:8px 0 0">Un mese si conta di calendario: dal 20 ottobre al 20 novembre.</p></section>` : ''}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}${p.link ? ` <a href="${esc(p.link)}" target="_blank" rel="noopener">Apri</a>` : ''}</li>`).join('')}</ol></section>` : ''}
    ${v.documenti.map((d, i) => pannelloDocumento(r, d.tipo, i)).join('')}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-copia]').forEach((b) => b.addEventListener('click', () => copia(testoDa($(`#foglio-${b.dataset.copia}`).innerHTML), $(`#esito-copia-${b.dataset.copia}`))));
  $$('[data-stampa]').forEach((b) => b.addEventListener('click', () => stampa($(`#foglio-${b.dataset.stampa}`).innerHTML)));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Basta telefonate e pubblicità', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la schermata delle chiamate ricevute, l\'SMS o l\'email pubblicitaria, la conferma del Registro delle opposizioni o la risposta dell\'azienda',
  note: 'Leggi solo il tipo di contatto, le date, se propongono luce o gas, se il numero è nascosto e cosa risponde l\'azienda. Non trascrivere nomi, numeri di telefono, indirizzi email o postali, codici fiscali.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
