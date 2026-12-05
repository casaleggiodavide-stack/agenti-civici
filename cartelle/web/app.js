// Interfaccia di «Una cartella o un avviso da pagare». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaCartella, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';

const ESEMPI = {
  bollo: { tipo_atto: 'cartella', materia: 'bollo', data_notifica: '2026-11-20', anno: 2021, importo: 312.5, pagato: 'no', annullato: 'no', atti_prima: 'no' },
  inps: { tipo_atto: 'addebito_inps', data_notifica: '2026-11-25', anno: 2023, importo: 4870, pagato: 'no', annullato: 'no', atti_prima: 'no' },
  imu: { tipo_atto: 'accertamento_locale', materia: 'tributi_locali', data_notifica: '2026-07-15', anno: 2021, importo: 1240, pagato: 'tutto_prima', data_pagamento: '2021-12-16', annullato: 'no', atti_prima: 'no' },
  multa: { tipo_atto: 'cartella', materia: 'multe', data_notifica: '2026-11-28', anno: 2023, data_violazione: '2023-03-14', verbale_notificato: false, importo: 187, pagato: 'no', annullato: 'no', atti_prima: 'no' },
  irpef: { tipo_atto: 'intimazione', materia: 'imposte', data_notifica: '2026-12-01', anno: 2012, importo: 9650, pagato: 'no', annullato: 'no', atti_prima: 'si', data_atto_precedente: '2015-05-12' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'cartelle-v1', alCambio: disegna });
let docScelto = null;

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function pannelloVie(v) {
  if (!v.vie.length) return '';
  return `<section class="pannello" aria-labelledby="t-vie"><div class="occhiello">Se non sei d'accordo</div><h2 id="t-vie">Come contestare</h2>
    <ul class="vie">${v.vie.map((x) => `<li><b>${esc(x.titolo)}</b>${x.scadenza ? ` <span class="entro">entro il ${esc(lungo(x.scadenza))}</span>` : ''}<p>${esc(x.testo)}</p>${x.link ? `<p><a href="${esc(x.link)}">Apri «Faccio ricorso?»</a></p>` : ''}</li>`).join('')}</ul></section>`;
}

function pannelloPagamento(v) {
  const p = v.pagamento;
  if (!p) return '';
  return `<section class="pannello" aria-labelledby="t-pag"><div class="occhiello">Se paghi</div><h2 id="t-pag">Entro il ${esc(lungo(p.data))}</h2>
    <p>${esc(p.testo)}</p><p class="aiuto">Dopo: ${esc(p.dopo)}</p></section>`;
}

function pannelloDocumento(r, v) {
  if (!v.documenti.length) return '';
  if (!v.documenti.some((d) => d.tipo === docScelto)) docScelto = v.documenti[0].tipo;
  const html = lettera(r, v, docScelto);
  const d = destinatario(r, v, docScelto);
  const titolo = v.documenti.find((x) => x.tipo === docScelto).titolo;
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Le lettere</div>
    <h2 id="t-doc">${esc(titolo)}, pronta da completare</h2>
    ${v.documenti.length > 1 ? `<div class="scelta-doc" role="group" aria-label="Scegli la lettera">${v.documenti.map((x) => `<button type="button" class="btn" data-doc="${esc(x.tipo)}" aria-pressed="${x.tipo === docScelto}">${esc(x.titolo.replace(/^L[ae]? ?'?/, '').replace(/^(.)/, (c) => c.toUpperCase()))}</button>`).join('')}</div>` : ''}
    <p style="margin:0 0 10px">Destinatario: <b>${esc(d.nome)}</b>. Mandala per PEC o raccomandata con ricevuta di ritorno e conserva la ricevuta. I campi gialli sono da completare.</p>
    ${docScelto === 'autotutela' ? '<p class="avviso-segnale" style="margin:0 0 10px">Questa richiesta non ferma i termini per il ricorso o l\'opposizione.</p>' : ''}
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.pec || '', oggetto(r, v, docScelto), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaCartella(r);
  const verificato = lungo(VERIFICATO);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.tipo_atto ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalla data di notifica</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 7 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Una cartella o un avviso da pagare. Verifica sempre le date sull'atto.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Prescrizione, rate e altro</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${pannelloPagamento(v)}
    ${pannelloVie(v)}
    ${pannelloDocumento(r, v)}
    ${v.passi.length && r.tipo_atto ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${v.aiuto.length && r.tipo_atto ? `<section class="pannello"><div class="occhiello">Persone vere</div><h2>A chi chiedere aiuto</h2><ul class="aiuto-lista">${v.aiuto.map((x) => `<li><b>${esc(x.chi)}</b>. ${esc(x.quando)}</li>`).join('')}</ul></section>` : ''}
    ${v.avvertenze.length && r.tipo_atto ? `<section class="pannello attenzione"><div class="occhiello">Da sapere</div><ul class="aiuto-lista">${v.avvertenze.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate su Normattiva il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-doc]').forEach((b) => b.addEventListener('click', () => { docScelto = b.dataset.doc; disegna(modulo.risposte, { esempio: modulo.esempio }); $('#t-doc')?.scrollIntoView({ block: 'nearest' }); }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Una cartella o un avviso da pagare', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la cartella di pagamento, l\'avviso di addebito, l\'avviso di accertamento o l\'ingiunzione',
  note: 'Leggi solo il tipo di atto, a cosa si riferisce (imposte, contributi, multe, tributi del Comune, bollo), l\'anno, il totale e il numero dell\'atto. La data di notifica di solito non è sull\'atto: lasciala vuota. Non trascrivere nomi, codici fiscali, indirizzi o altri dati personali.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
