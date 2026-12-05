// Interfaccia di «Problemi con la banca». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaBanca, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';

const ESEMPI = {
  abf: { caso: 'reclamo', servizio: 'altro', data_fatti: '2026-06-10', importo_richiesto: 380, giudice: false, data_reclamo: '2026-09-15', risposta: 'no', descrizione: 'Il 10 giugno la banca mi ha addebitato 380 euro di commissioni di istruttoria su un fido che non ho mai chiesto.' },
  conto: { caso: 'conto_base', soggiorno_ue: true, altro_conto: false, isee: 9400, pensionato: false },
  trasferimento: { caso: 'trasferimento', data_autorizzazione: '2026-11-02', completato: true, data_completamento: '2026-11-27', saldo: 4200, banca_ritardo: 'vecchia', spese_trasferimento: false },
  surroga: { caso: 'mutuo', tema_mutuo: 'surroga', persona: 'fisica', data_richiesta_surroga: '2026-08-03', surroga_fatta: true, data_surroga: '2026-10-20', valore_finanziamento: 118000, colpa: 'vecchia', costi_surroga: false },
  sospensione: { caso: 'mutuo', tema_mutuo: 'sospensione', prima_casa: true, ammortamento_anno: true, ritardo_90: false, evento: 'sospensione_lavoro', giorni_evento: 180, importo_mutuo: 140000, isee_mutuo: 21500 },
  modifica: { caso: 'modifiche', contratto_tipo: 'indeterminato', cosa_cambia: 'spese', consumatore: true, data_ricevuta: '2026-11-20', data_applicazione: '2027-01-01', formula: true, clausola: true, motivo: false, recedere: false },
  crif: { caso: 'segnalazione', archivio: 'sic', consumatore: true, preavviso: 'no', pagato: 'si_breve', data_regolarizzazione: '2026-03-12', errore: false },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'banca-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}"${f.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(f.titolo)}</a>`;
const TITOLI_DOC = {
  reclamo: 'Il reclamo', conto_base: 'La richiesta del conto di base', reclamo_conto_base: 'Il reclamo per il conto di base',
  penale_trasferimento: 'La richiesta della penale', spese_trasferimento: 'La richiesta di rimborso', surroga: 'La lettera sulla surroga',
  estinzione: 'La contestazione della penale', sospensione: 'La domanda di sospensione', contesta_modifica: 'La contestazione della modifica',
  recesso_modifica: 'La lettera di recesso', rettifica: 'La richiesta di rettifica', contesta_segnalazione: 'La contestazione della segnalazione',
  accesso_dati: 'La richiesta dei tuoi dati',
};

function conto(c) {
  if (!c?.righe?.length) return '';
  return `<section class="pannello"><div class="occhiello">Il calcolo</div><ul class="conto-righe">${c.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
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
    <h2 id="t-doc">${esc(TITOLI_DOC[v.documento.tipo] || 'La lettera')}, pronta da completare</h2>
    <p style="margin:0 0 10px">${v.documento.tipo === 'conto_base' || v.documento.tipo === 'sospensione' ? 'Consegnala in filiale (fatti dare una copia con il timbro) o mandala per PEC.' : `Mandala per PEC o raccomandata all'ufficio reclami${d.pec ? `, <b>${esc(d.pec)}</b>` : ''}, e conserva la ricevuta: da lì partono i termini.`} I campi gialli sono da completare.</p>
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
  const v = valutaBanca(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.caso ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${rimandi(v.rimandi)}
    ${conto(v.calcolo)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Problemi con la banca. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul>
      <p class="aiuto" style="margin:8px 0 0">I giorni lavorativi escludono sabati, domeniche e festivi nazionali; non le feste del santo patrono.</p></section>` : ''}
    ${pannelloDocumento(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}${p.link ? ` <a href="${esc(p.link)}" target="_blank" rel="noopener">Apri</a>` : ''}</li>`).join('')}</ol></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Problemi con la banca', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la lettera della banca, la risposta al reclamo, l\'estratto conto, l\'attestazione ISEE o il preavviso di segnalazione',
  note: 'Leggi solo date, importi, tipo di servizio e cosa propone o risponde la banca. Non trascrivere nomi, indirizzi, codici fiscali, IBAN o numeri di conto.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
