// Interfaccia di «Mi devono dei soldi». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, eur, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaCredito, fmtTasso, lungo, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI } from '../src/documento.js';

const ESEMPI = {
  prestito: { tipo: 'prestito', debitore: 'privato', importo: 900, estero: 'italia', termine: true, data_scadenza: '2025-06-30', ultimo_atto: 'messaggio', data_atto: '2026-03-10', legame: 'nessuno', prova: 'messaggi', beni: true, documento: 'mora', descrizione: 'prestito di 900 euro con bonifico del 3 marzo 2025' },
  fattura: { tipo: 'fattura', debitore: 'impresa', natura: 'servizio', importo: 3400, estero: 'italia', termine: true, data_scadenza: '2026-04-30', ultimo_atto: 'mora', data_atto: '2026-09-15', prova: 'fattura', beni: 'non_so', documento: 'mora', descrizione: 'fattura n. 12 del 31 marzo 2026 per la grafica del catalogo' },
  occasionale: { tipo: 'occasionale', debitore: 'impresa', natura: 'servizio', importo: 600, estero: 'italia', termine: false, data_inizio: '2026-05-20', ultimo_atto: 'mora', data_atto: '2026-10-05', prova: 'firmato', beni: true, documento: 'ricorso', descrizione: 'lavoro occasionale di volantinaggio, lettera di incarico del 2 maggio 2026' },
  caparra: { tipo: 'caparra', debitore: 'impresa', io: 'privato', importo: 1500, caparra_doppio: true, estero: 'italia', termine: false, data_inizio: '2026-07-01', ultimo_atto: 'nessuno', prova: 'firmato', beni: 'non_so', documento: 'mora', descrizione: 'caparra confirmatoria per l\'acquisto di una cucina, contratto del 1° luglio 2026' },
  comune: { tipo: 'fattura', debitore: 'pa', sanita: false, natura: 'servizio', importo: 7800, termine: false, data_inizio: '2026-03-02', ultimo_atto: 'nessuno', prova: 'fattura', documento: 'mora', descrizione: 'fattura n. 4 del 2 marzo 2026 per la manutenzione del verde' },
  sentenza: { tipo: 'sentenza', debitore: 'privato', importo: 4200, estero: 'italia', data_titolo: '2025-02-10', data_precetto: '2026-12-01', ultimo_atto: 'causa', data_atto: '2026-12-01', beni: true, documento: 'mora', descrizione: 'condanna al pagamento del prezzo di un\'auto usata' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'crediti-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const DOVE = {
  sollecito: 'Mandalo per email o messaggio, e conserva la risposta.',
  mora: 'Mandala con PEC o raccomandata con ricevuta di ritorno, e conserva la prova che l\'ha ricevuta.',
  riconoscimento: 'Compilatelo insieme e firmatelo in due copie. Deve firmare chi ti deve i soldi.',
  ricorso: 'È una traccia: prima di depositarla chiedi alla cancelleria del giudice di pace competente come si deposita, quante copie servono e come si paga.',
};
/** Il testo semplice del documento: nelle tabelle le colonne restano separate. */
const piano = (html) => testoDa(html.replace(/<\/t[hd]>\s*<t[hd]>/g, ' | ').replace(/<\/tr>/g, '</tr><br>'));
const giornoBreve = (g) => esc(data(g).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }));
let ordine = { campo: 'dal', su: true };

function tabella(i) {
  const campi = [['dal', 'Dal'], ['al', 'Al'], ['giorni', 'Giorni'], ['tasso', 'Tasso annuo'], ['importo', 'Interessi']];
  const righe = [...i.righe].sort((a, b) => (a[ordine.campo] < b[ordine.campo] ? -1 : a[ordine.campo] > b[ordine.campo] ? 1 : 0) * (ordine.su ? 1 : -1));
  return `<div class="scorri"><table class="conto-tab"><thead><tr>${campi.map(([c, t]) => `<th scope="col"${ordine.campo === c ? ` aria-sort="${ordine.su ? 'ascending' : 'descending'}"` : ''}><button type="button" data-ordina="${c}">${t}</button></th>`).join('')}</tr></thead><tbody>
    ${righe.map((x) => `<tr><td>${giornoBreve(x.dal)}</td><td>${giornoBreve(x.al)}</td><td>${x.giorni}</td><td>${esc(fmtTasso(x.tasso))}${x.provvisorio ? ' *' : ''}</td><td>${esc(eur(x.importo))}</td></tr>`).join('')}
    </tbody></table></div>`;
}

function pannelloConto(v) {
  const i = v.interessi;
  if (!i?.capitale || !v.totale) return '';
  const box = [['Ti devono', i.capitale, 'senza interessi'], ['Interessi', i.totale || 0, i.regime === 'mora' ? 'di mora' : 'legali'], ...(i.forfait ? [['Spese fisse', i.forfait, 'di recupero']] : []), ['Oggi vale', v.totale, `al ${lungo(i.al)}`]];
  return `<section class="pannello" aria-labelledby="t-conto"><div class="occhiello">Il calcolo</div><h2 id="t-conto">Quanto vale oggi</h2>
    <div class="cifre-esito">${box.map(([t, n, s]) => `<div><small>${esc(t)}</small><b>${esc(eur(n))}</b><small>${esc(s)}</small></div>`).join('')}</div>
    ${i.righe.length ? tabella(i) : ''}
    ${i.note.length ? `<ul class="conto-righe" style="margin-top:10px">${i.note.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</section>`;
}

function pannelloStrada(v) {
  if (!v.strada.length) return '';
  return `<section class="pannello" aria-labelledby="t-strada"><div class="occhiello">Un passo alla volta</div><h2 id="t-strada">La strada e quanto costa</h2>
    <ol class="gradini">${v.strada.map((x) => `<li${x.consigliato ? ' data-si' : x.escluso ? ' data-no' : ''}><h3>${esc(x.titolo)}${x.consigliato ? ' <small>(adatto al tuo caso)</small>' : x.escluso ? ' <small>(per ora no)</small>' : ''}</h3><p>${esc(x.testo)}</p><dl><dt>Costo</dt><dd>${esc(x.costo)}</dd><dt>Avvocato</dt><dd>${esc(x.avvocato)}</dd></dl></li>`).join('')}</ol></section>`;
}

function pannelloConviene(v) {
  const c = v.conviene;
  if (!c) return '';
  return `<section class="pannello verdetto" data-tono="${esc(c.tono)}" aria-labelledby="t-conviene"><div class="occhiello">Conviene?</div><h2 id="t-conviene">${esc(c.titolo)}</h2><p>${esc(c.testo)}</p>
    <ul class="conto-righe">${c.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`;
}

function pannelloDocumento(r, v) {
  const d = v.documento;
  if (!d) return '';
  if (d.bloccato) return `<section class="pannello"><div class="occhiello">Il documento</div><h2>${esc(TITOLI[d.tipo])}: non per questo caso</h2><p>${esc(d.bloccato)}</p></section>`;
  if (!v.interessi?.capitale) return '';
  const html = lettera(r, v), a = destinatario(r);
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Il documento</div>
    <h2 id="t-doc">${esc({ sollecito: 'Il sollecito', mora: 'La messa in mora', riconoscimento: 'Il riconoscimento di debito con le rate', ricorso: 'La traccia del ricorso' }[d.tipo])}</h2>
    <p style="margin:0 0 10px">${esc(DOVE[d.tipo])} I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      ${['sollecito', 'mora'].includes(d.tipo) ? `<a class="btn" href="${esc(mailto(a.pec || '', oggetto(r, v), piano(html)))}">Apri nel programma di posta</a>` : ''}
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

const manca = (g) => (g === 0 ? 'oggi' : g > 730 ? `tra ${Math.floor(g / 365)} anni` : g === 1 ? 'domani' : `tra ${g} giorni`);

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaCredito(r);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.tipo ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${pannelloConto(v)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Tempo, prove, giudice</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${pannelloStrada(v)}
    ${pannelloConviene(v)}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle tue date</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 30 ? 'vicina' : ''}"><span class="quando">${giornoBreve(s.data)}<small>${s.scaduta ? 'passata' : manca(s.giorniMancanti)}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Mi devono dei soldi. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${pannelloDocumento(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${v.rimandi.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="rimandi">${v.rimandi.map((x) => `<li><a href="${esc(x.href)}">${esc(x.titolo)}</a>: ${esc(x.testo)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(lungo(VERIFICATO))}</div><ul class="fonti">${v.fonti.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a></li>`).join('')}</ul>${v.avvertenze.map((a) => `<p class="avviso-segnale" style="margin:10px 0 0">${esc(a)}</p>`).join('')}</section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    ordine = { campo: b.dataset.ordina, su: ordine.campo === b.dataset.ordina ? !ordine.su : true };
    disegna(r, stato);
    $(`[data-ordina="${ordine.campo}"]`)?.focus();
  }));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(piano($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Mi devono dei soldi', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la fattura, il contratto, la ricevuta del bonifico, la sentenza o il decreto',
  note: 'Leggi solo il tipo di credito, gli importi e le date. Non trascrivere nomi, codici fiscali, indirizzi, IBAN o altri dati personali.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
