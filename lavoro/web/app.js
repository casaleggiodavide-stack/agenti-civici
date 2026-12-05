// Interfaccia di «Lavoro: i tuoi diritti». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaLavoro, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI } from '../src/documento.js';

const ESEMPI = {
  licenziamento: { caso: 'licenziamento', tipo_licenziamento: 'disciplinare', forma_scritta: true, motivi_indicati: true, data_ricezione: '2026-11-20', contestazione_ricevuta: true, data_contestazione: '2026-11-17', situazione_protetta: 'nessuna', data_assunzione: '2019-04-01', dipendenti: 'oltre15', provincia: 'BO', data_lettera: '2026-11-19' },
  agosto: { caso: 'licenziamento', tipo_licenziamento: 'economico', forma_scritta: true, motivi_indicati: true, data_ricezione: '2026-07-10', data_impugnazione: '2026-08-31', conciliazione: 'no', situazione_protetta: 'nessuna', data_assunzione: '2012-09-03', dipendenti: 'fino15', anni_servizio: 14 },
  dimissioni: { caso: 'dimissioni', motivo_dimissioni: 'volontarie', domestico: false, situazione_protetta: 'nessuna', data_dimissioni: '2026-12-10', preavviso_quantita: 15, preavviso_unita: 'giorni', preavviso_decorrenza: 'meta_mese' },
  termine: { caso: 'termine', data_inizio: '2025-06-03', data_fine: '2026-09-30', proroghe: 2, causale: 'nessuna', scritto: true, mesi_precedenti: 0, stagionale: false },
  stipendio: { caso: 'stipendio', data_prima_non_pagata: '2026-09-27', mesi_non_pagati: 3, importo_dovuto: 4350, rapporto_finito: false, buste_paga: true, azienda_insolvente: false },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'lavoro-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const link = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function tutele(c) {
  if (!c?.regime) return '';
  return `<section class="pannello" aria-labelledby="t-tutele"><div class="occhiello">${esc(c.regime)}</div>
    <h2 id="t-tutele">Cosa può decidere il giudice</h2>
    <div class="tabella-tutele"><table>
      <thead><tr><th scope="col">Se il giudice accerta…</th><th scope="col">Tutela</th></tr></thead>
      <tbody>${c.righe.map(([k, x]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(x)}</td></tr>`).join('')}</tbody>
    </table></div>
    <p class="aiuto" style="margin:8px 0 0">${esc(c.nota)}</p>
  </section>`;
}

function conto(c) {
  if (!c?.righe?.length || c.regime) return '';
  return `<section class="pannello"><div class="occhiello">Il calcolo</div><ul class="conto-righe">${c.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
}

function ispettorato(i) {
  if (!i) return '';
  if (i.fuori) return `<section class="pannello"><div class="occhiello">Ispettorato del lavoro, ${esc(i.provincia)}</div><p style="margin:0">${esc(i.fuori)}</p></section>`;
  return `<section class="pannello" aria-labelledby="t-itl"><div class="occhiello">Per la provincia di ${esc(i.provincia)}</div>
    <h2 id="t-itl">${esc(i.nome)}</h2>
    <p style="margin:0">${i.indirizzo ? `${esc(i.indirizzo)}<br>` : ''}${i.telefono ? `Telefono ${esc(i.telefono)}<br>` : ''}PEC <b>${esc(i.pec)}</b>${i.email ? `<br>Email ${esc(i.email)}` : ''}</p>
    <p class="aiuto" style="margin:8px 0 0">Recapiti letti sul <a href="${esc(i.url)}" target="_blank" rel="noopener">sito dell'Ispettorato</a>${i.aggiornata ? ` (pagina aggiornata il ${esc(i.aggiornata)})` : ''}: controllali prima di scrivere.</p>
  </section>`;
}

function pannelloDocumento(r, v) {
  if (!v.documento) return '';
  const html = lettera(r, v);
  if (!html) return '';
  const d = destinatario(r);
  const chiave = v.documento.tipo === 'diffida' ? `diffida_${v.documento.oggetto}` : v.documento.tipo;
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Il documento</div>
    <h2 id="t-doc">${esc(TITOLI[chiave])}: pronta da completare</h2>
    <p style="margin:0 0 10px">Mandala per PEC o raccomandata con ricevuta di ritorno${d.pec ? ` a <b>${esc(d.pec)}</b>` : ''} e conserva la ricevuta: la data di spedizione è la tua prova. I campi gialli sono da completare. La firma è tua.</p>
    ${['impugnazione', 'impugnazione_termine'].includes(v.documento.tipo) ? '<p class="avviso-segnale" style="margin:0 0 10px">Questa lettera ferma i primi termini, ma poi entro 180 giorni serve il ricorso al giudice o la richiesta di conciliazione: rivolgiti a un sindacato o a un avvocato.</p>' : ''}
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
  const v = valutaLavoro(r);
  const verificato = data(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.caso ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 7 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Lavoro: i tuoi diritti. Verifica sempre le date.`, anticipo: 7 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${tutele(v.calcolo)}
    ${conto(v.calcolo)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${pannelloDocumento(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${ispettorato(v.ispettorato)}
    ${r.caso ? `<section class="pannello"><div class="occhiello">Dove rivolgersi</div><p style="margin:0 0 8px">Un <b>sindacato</b> o un <b>patronato</b> ti assistono gratis o a basso costo; l'<b>Ispettorato territoriale del lavoro</b> riceve le richieste di intervento e fa le conciliazioni; per la causa serve un <b>avvocato del lavoro</b>.</p><ul class="fonti">${v.rimandi.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}
    ${v.avvertenze?.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="conto-righe" style="font-family:inherit">${v.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}`;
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
  contenitore: $('#foto'), strumento: 'Lavoro: i tuoi diritti', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la lettera di licenziamento, la contestazione disciplinare, il contratto a termine o la busta paga',
  note: 'Leggi solo date (ricezione, assunzione, inizio e fine del contratto), tipo di licenziamento, numero di proroghe, importi. Non trascrivere nomi, indirizzi, codici fiscali o altri dati personali.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
