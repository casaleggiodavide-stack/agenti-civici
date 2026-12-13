// Interfaccia di «NASpI: quanto e per quanto». Tutto gira nel browser:
// le risposte restano sul dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaNaspi, euro, lungo, VERIFICATO } from '../src/regole.js';
import { promemoria } from '../src/documento.js';

const ESEMPI = {
  licenziata: { tipo_lavoro: 'dipendente', motivo: 'licenziamento', licenziamento_giusta_causa: false, data_cessazione: '2026-11-30', evento_dopo: 'no', eta: 44, pensione: false, settimane: 156, dimissioni_12_mesi: false, modo_retribuzione: 'totale', imponibile_4anni: 78000, lavoro_nuovo: 'no' },
  termine: { tipo_lavoro: 'dipendente', motivo: 'scadenza', data_cessazione: '2026-12-31', evento_dopo: 'no', eta: 27, pensione: false, settimane: 40, dimissioni_12_mesi: false, modo_retribuzione: 'mensile', lordo_mensile: 1500, mensilita: '13', lavoro_nuovo: 'dipendente', data_inizio_lavoro: '2027-03-01', durata_contratto: 'fino6m' },
  over55: { tipo_lavoro: 'dipendente', motivo: 'conciliazione', data_cessazione: '2026-12-15', evento_dopo: 'preavviso', data_fine_evento: '2027-02-15', eta: 58, pensione: false, settimane: 208, dimissioni_12_mesi: false, modo_retribuzione: 'totale', imponibile_4anni: 190000, lavoro_nuovo: 'anticipata', data_inizio_lavoro: '2027-04-01' },
  collaboratore: { tipo_lavoro: 'collaboratore', motivo_coll: 'fine', data_cessazione: '2026-11-30', pensione: false, solo_gestione_separata: true, partita_iva: false, mesi_contributi: 14, reddito_collaborazioni: 21000, lavoro_nuovo: 'autonomo', data_inizio_lavoro: '2027-01-15', reddito_previsto: 3000 },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'naspi-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '').replace(/ \(facoltativo\)$/, '')]));
const link = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => { const [a, m, g] = s.split('-').map(Number); return new Date(Date.UTC(a, m - 1, g, 12)).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };

function calcolo(e) {
  if (!e.calcolo) return '';
  const c = e.calcolo;
  return `<section class="pannello" aria-labelledby="t-conto"><div class="occhiello">Il calcolo, valori ${esc(c.anno)}</div>
    <h2 id="t-conto">${esc(euro(c.importo))} lordi al mese all'inizio</h2>
    <ul class="conto-righe">${c.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="aiuto" style="margin:8px 0 0">Soglia ${esc(euro(c.soglia))} e massimale ${esc(euro(c.massimale))} dalla circolare INPS 4/2026. Mentre la prendi hai i contributi figurativi per la pensione, calcolati su ${esc(euro(c.figurativi))} al mese. È un importo lordo: l'INPS trattiene l'IRPEF.</p>
  </section>`;
}

function mesePerMese(e) {
  if (!e.piano.length) return '';
  return `<section class="pannello" aria-labelledby="t-piano"><div class="occhiello">${esc(e.durata.testo)}</div>
    <h2 id="t-piano">Mese per mese</h2>
    <div class="tabella-piano"><table>
      <thead><tr><th scope="col">Mese</th><th scope="col">Periodo</th><th scope="col" class="num">Lordo</th></tr></thead>
      <tbody>${e.piano.map((p) => `<tr${p.ridotto ? ' class="ridotto"' : ''}><th scope="row">${p.mese}°</th><td>${esc(breve(p.dal))} – ${esc(breve(p.al))}${p.intero ? '' : ` <small>(${p.giorni} giorni)</small>`}</td><td class="num">${esc(euro(p.pagato))}</td></tr>`).join('')}</tbody>
      ${e.totale ? `<tfoot><tr><th scope="row" colspan="2">In tutto, circa</th><td class="num">${esc(euro(e.totale))}</td></tr></tfoot>` : ''}
    </table></div>
    <p class="aiuto" style="margin:8px 0 0">${e.durata.ipotesi === 'oggi' ? 'Il primo giorno è calcolato come se facessi la domanda oggi. ' : e.durata.ipotesi === 'in_tempo' ? 'Il primo giorno è calcolato con la domanda fatta entro l\'ottavo giorno dalla fine del lavoro. ' : ''}Dal mese in grigio l'importo cala del 3% ogni mese. I mesi nel 2027 useranno i valori dell'anno nuovo.</p>
  </section>`;
}

function pannelloPromemoria(e) {
  const html = promemoria(e);
  if (!html) return '';
  return `<section class="pannello" aria-labelledby="t-doc"><div class="occhiello">Da portare al patronato</div>
    <h2 id="t-doc">Il promemoria</h2>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaNaspi(r);
  const v = e.verdetto;
  const futuri = e.scadenze;
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.tono)}">
      <div class="occhiello">${e.prestazione ? `${esc(e.nome)}: cosa dicono le regole` : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.titolo)}</p>
      <p>${esc(v.testo)}</p>
    </section>
    ${futuri.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2>
      <ul class="scadenze">${futuri.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.tipo === 'termine' && s.giorniMancanti <= 7 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con NASpI: quanto e per quanto. Verifica sempre le date.`, anticipo: s.tipo === 'termine' ? 7 : 1 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${calcolo(e)}
    ${mesePerMese(e)}
    ${e.requisiti.length || e.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${[...e.requisiti, ...e.voci].map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${e.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${e.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${pannelloPromemoria(e)}
    ${e.rimandi.length ? `<section class="pannello"><div class="occhiello">Dove rivolgersi</div><p style="margin:0 0 8px">Un <b>patronato</b> fa la domanda gratis e controlla l'estratto conto; il <b>centro per l'impiego</b> ti segue mentre la prendi; per il licenziamento un <b>sindacato</b> o un avvocato del lavoro.</p><ul class="fonti">${e.rimandi.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}
    ${e.prestazione && e.avvertenze.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="conto-righe" style="font-family:inherit">${e.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(lungo(VERIFICATO))}</div><ul class="fonti">${e.fonti.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}`;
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
  contenitore: $('#foto'), strumento: 'NASpI: quanto e per quanto', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'l\'estratto conto contributivo INPS, la lettera di licenziamento, il contratto a termine o l\'ultima busta paga',
  note: 'Leggi solo date (fine del lavoro, inizio del contratto), settimane di contributi degli ultimi 4 anni, retribuzione imponibile, stipendio lordo mensile. Non trascrivere nomi, indirizzi, codici fiscali o altri dati personali.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
