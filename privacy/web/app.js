// Interfaccia di «I miei dati personali». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaPrivacy, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI } from '../src/documento.js';

const ESEMPI = {
  accesso: { caso: 'vedere', chi: 'lavoro', per_conto: 'me' },
  palestra: { caso: 'cancellare', chi: 'azienda', per_conto: 'me', motivo_canc: 'non_servono' },
  google: { caso: 'motore', penale: true, inesatta: false, ruolo_pubblico: false },
  vicino: { caso: 'telecamere', tele_chi: 'vicino', riprende: 'mia' },
  salute: { caso: 'sanitari', chi: 'lavoro', per_conto: 'me', sanitari_cosa: 'diffusi' },
  furto: { caso: 'violazione', chi: 'web', dati_violati: 'password', danno: false },
  figlio: { caso: 'minori', dove: 'web', intime: false, eta_minore: 13, bullismo: true },
  reclamo: { caso: 'correggere', chi: 'azienda', per_conto: 'me', data_richiesta: '2026-10-15', risposta: 'no' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'privacy-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}"${f.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(f.titolo)}</a>`;
const COME_RECLAMO = 'Mandalo per PEC a <b>protocollo@pec.gpdp.it</b>, oppure per raccomandata con ricevuta di ritorno a Piazza Venezia 11, 00187 Roma. Firmalo con firma digitale, oppure a mano allegando un documento d\'identità. È gratuito. Per lo stesso fatto non puoi fare anche causa davanti al giudice.';

function rimandi(lista) {
  if (!lista?.length) return '';
  return `<section class="pannello" aria-labelledby="t-rim"><div class="occhiello">Gli strumenti giusti</div><h2 id="t-rim">Continua da qui</h2>
    <ul class="rimandi">${lista.map((r) => `<li><a class="btn" href="${esc(r.url)}">${esc(r.titolo)}</a><span>${esc(r.testo)}</span></li>`).join('')}</ul></section>`;
}

function pannelloDocumento(r, tipo, i, principale, dest) {
  const html = lettera(r, tipo, principale);
  if (!html) return '';
  const d = destinatario(r, tipo);
  const reclamo = tipo === 'reclamo';
  const occhiello = i === 0 ? 'Il documento' : reclamo ? 'Se non risponde entro il termine' : 'La richiesta già mandata, se devi riscriverla';
  const titolo = reclamo ? 'La traccia del reclamo al Garante privacy, con cosa allegare' : `La lettera pronta: ${TITOLI[tipo].replace(/ \(.*$/, '').toLowerCase()}`;
  const come = reclamo ? COME_RECLAMO : `${dest ? `${esc(dest.come)} ` : ''}Conserva la ricevuta: da quando la ricevono parte il termine per risponderti.`;
  return `<section class="pannello" aria-labelledby="t-doc-${i}">
    <div class="occhiello">${esc(occhiello)}</div>
    <h2 id="t-doc-${i}">${esc(titolo)}</h2>
    <p style="margin:0 0 10px">${come} I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio-${i}">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" data-copia="${i}">Copia il testo</button>
      <button type="button" class="btn" data-stampa="${i}">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(reclamo ? '' : d.pec || '', oggetto(r, tipo), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia-${i}" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaPrivacy(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const principale = v.documenti.find((d) => d.tipo !== 'reclamo')?.tipo;
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.caso ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${v.destinatario ? `<p class="a-chi"><b>A chi scrivere:</b> ${esc(v.destinatario.chi)}. ${esc(v.destinatario.come)}</p>` : ''}
    </section>
    ${rimandi(v.rimandi)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con I miei dati personali. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul>
      <p class="aiuto" style="margin:8px 0 0">Un mese si conta di calendario: dal 15 ottobre al 15 novembre.</p></section>` : ''}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}${p.link ? ` <a href="${esc(p.link)}" target="_blank" rel="noopener">Apri</a>` : ''}</li>`).join('')}</ol></section>` : ''}
    ${v.documenti.map((d, i) => pannelloDocumento(r, d.tipo, i, principale, v.destinatario)).join('')}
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
  contenitore: $('#foto'), strumento: 'I miei dati personali', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la comunicazione di una violazione dei dati, la risposta di un\'azienda o di un ente a una tua richiesta, o la ricevuta della PEC',
  note: 'Leggi solo il tipo di problema, chi tiene i dati (azienda, ente, sito), le date di invio e di risposta e cosa risponde. Non trascrivere nomi, indirizzi, numeri di telefono, email, codici fiscali, numeri di cliente né dati sanitari.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
