// Interfaccia di «Cosa possono pignorarmi». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, eur, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaPignoramento, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';

const ESEMPI = {
  stipendio: { creditore: 'privato', oggetto: 'stipendio', fase: 'precetto', data_atto: '2026-12-04', debito: 6800, netto: 1450, altri: 'no', lettera: 'rate' },
  pensione: { creditore: 'ader', oggetto: 'pensione', fase: 'intimazione', data_atto: '2026-12-09', debito: 9200, netto: 1600, altri: 'no', lettera: 'limiti' },
  conto: { creditore: 'privato', oggetto: 'conto', fase: 'pignoramento', data_atto: '2026-12-02', debito: 3500, accredito: 'stipendio', saldo: 2300, netto: 1380, lettera: 'banca' },
  casa: { creditore: 'ader', oggetto: 'casa', fase: 'preavviso', data_atto: '2026-12-01', debito: 35000, unico_immobile: true, residenza: true, lusso: false, lettera: 'rate' },
  auto: { creditore: 'ader', oggetto: 'auto', fase: 'preavviso', data_atto: '2026-12-05', debito: 2400, strumentale: false, lettera: 'rate' },
  beni: { creditore: 'privato', oggetto: 'beni', fase: 'pignoramento', data_atto: '2026-12-10', debito: 4200, beni_altri: true, lettera: 'nessuna' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'pignoramento-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const TITOLI_DOC = { limiti: 'La richiesta di applicare i limiti', banca: 'La richiesta alla banca', rate: 'La proposta di pagare a rate' };
const A_CHI = { limiti: 'al datore di lavoro o all\'INPS (l\'ufficio che fa le trattenute)', banca: 'alla filiale o all\'ufficio pignoramenti della banca', rate: 'al creditore o al suo avvocato; per l\'Agenzia delle entrate-Riscossione usa i moduli del suo sito' };

function cifre(c) {
  if (!c) return '';
  const caselle = [];
  if (c.pignorabile !== undefined && c.pignorabile !== null) caselle.push(['Al massimo trattenuti', eur(c.pignorabile), 'al mese'], ['Ti restano', eur(c.resta), 'al mese']);
  if (c.minimo) caselle.push(['Minimo che non si tocca', eur(c.minimo), 'della pensione']);
  if (c.bloccabile !== undefined) caselle.push(['Si può bloccare', eur(c.bloccabile), 'sul saldo'], ['Resta libero', eur(c.libero), 'sul saldo']);
  if (c.conversione) caselle.push(['Per la conversione', eur(c.conversione.sesto), 'almeno un sesto, da depositare']);
  const box = caselle.length ? `<div class="cifre-esito">${caselle.map(([t, n, s]) => `<div><small>${esc(t)}</small><b>${esc(n)}</b><small>${esc(s)}</small></div>`).join('')}</div>` : '';
  const righe = c.righe?.length ? `<ul class="conto-righe" style="margin-top:10px">${c.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  if (!box && !righe) return '';
  return `<section class="pannello" aria-labelledby="t-conto"><div class="occhiello">Il calcolo</div><h2 id="t-conto">Quanto possono prendere</h2>${box}${righe}</section>`;
}

function pannelloDocumento(r, v) {
  if (!v.documento) return '';
  const html = lettera(r, v);
  if (!html) return '';
  const d = destinatario(r);
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Il documento</div>
    <h2 id="t-doc">${esc(TITOLI_DOC[v.documento.tipo])}, pronta da completare</h2>
    <p style="margin:0 0 10px">Mandala ${esc(A_CHI[v.documento.tipo])}${d.pec ? `, a <b>${esc(d.pec)}</b>` : ''}, per PEC o raccomandata, e conserva la ricevuta. I campi gialli sono da completare.</p>
    ${v.documento.tipo !== 'rate' ? '<p class="avviso-segnale" style="margin:0 0 10px">Questa lettera non sostituisce l\'opposizione: se i termini stanno per scadere, parla subito con un avvocato.</p>' : ''}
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
  const v = valutaPignoramento(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.creditore && r.oggetto ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${cifre(v.calcolo)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalla data di notifica</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Cosa possono pignorarmi. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${pannelloDocumento(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${v.rimandi.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="rimandi">${v.rimandi.map((x) => `<li><a href="${esc(x.href)}">${esc(x.titolo)}</a>: ${esc(x.testo)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul>${(v.avvertenze || []).map((a) => `<p class="avviso-segnale" style="margin:10px 0 0">${esc(a)}</p>`).join('')}</section>` : ''}`;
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
  contenitore: $('#foto'), strumento: 'Cosa possono pignorarmi', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'l\'atto di precetto, l\'atto di pignoramento, la cartella, il preavviso di fermo o la busta paga',
  note: 'Leggi solo il tipo di creditore, cosa viene pignorato, la data di notifica, gli importi (debito, netto mensile, saldo del conto). Non trascrivere nomi, codici fiscali, indirizzi, IBAN o altri dati personali.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
