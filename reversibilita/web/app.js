// Interfaccia di «Pensione di reversibilità». Tutto gira nel browser:
// le risposte restano sul dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaReversibilita, soglie, euro, perc, lungo, ilGiorno, mese, VERIFICATO } from '../src/regole.js';
import { sollecito, promemoria } from '../src/documento.js';

const ESEMPI = {
  vedova: { defunto: 'pensionato', data_decesso: '2026-11-08', pensione_lorda: 1650, cumulo_gestioni: false, coniuge: 'si', divorziato: 'no', figli_minori: 0, figli_studenti: 0, figli_inabili: 0, reddito_superstite: 26000, domanda_fatta: false },
  figli: { defunto: 'lavoratore', data_decesso: '2026-10-02', contributi_anni: 12, contributi_ultimi5: 5, pensione_lorda_ind: 1100, cumulo_gestioni: false, coniuge: 'si', divorziato: 'no', figli_minori: 1, figli_studenti: 1, figli_inabili: 0, domanda_fatta: false },
  divorzio: { defunto: 'pensionato', data_decesso: '2026-06-15', pensione_lorda: 2100, cumulo_gestioni: false, coniuge: 'si', divorziato: 'assegno', divorziato_risposato: false, divorziato_prima: true, figli_minori: 0, figli_studenti: 0, figli_inabili: 0, reddito_superstite: 12000, domanda_fatta: true, data_domanda: '2026-07-20', risposta_inps: false },
  genitori: { defunto: 'lavoratore', data_decesso: '2026-09-10', contributi_anni: 6, contributi_ultimi5: 4, cumulo_gestioni: false, coniuge: 'no', divorziato: 'no', figli_minori: 0, figli_studenti: 0, figli_inabili: 0, genitori: 2, reddito_superstite: 9000, domanda_fatta: false },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'reversibilita-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '').replace(/ \(facoltativo\)$/, '')]));
const link = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => { const [a, m, g] = s.split('-').map(Number); return new Date(Date.UTC(a, m - 1, g, 12)).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };

function quote(e) {
  if (!e.beneficiari.length) return '';
  const righe = e.beneficiari.map((b) => {
    const r = b.riduzione;
    const ridotto = b.ridotto_ciascuno !== null && b.ridotto_ciascuno < b.mensile_ciascuno;
    const importo = b.mensile_ciascuno === null ? '<span class="aiuto">serve l\'importo</span>'
      : `${esc(euro(ridotto ? b.ridotto_ciascuno : b.mensile_ciascuno))}${ridotto ? `<small>prima ${esc(euro(b.mensile_ciascuno))}</small>` : ''}`;
    const nota = r?.dato ? 'redditi da indicare' : r && !r.senza_base && r.fascia ? `ridotta del ${perc(r.riduzione)}${r.salvaguardia ? ', con la salvaguardia' : ''}${r.tetto ? ', taglio pari ai redditi' : ''}` : r ? 'nessuna riduzione' : '';
    return `<tr><th scope="row">${esc(b.etichetta)}${b.n > 1 ? ` <small>(${b.n})</small>` : ''}</th><td class="num" data-v="${b.aliquota_ciascuno}">${esc(perc(b.aliquota_ciascuno))}${b.n > 1 ? '<small>ciascuno</small>' : ''}</td><td class="num" data-v="${b.ridotto_ciascuno ?? b.mensile_ciascuno ?? 0}">${importo}</td><td>${esc(nota)}</td></tr>`;
  }).join('');
  const S = soglie();
  return `<section class="pannello" aria-labelledby="t-quote"><div class="occhiello">Le quote, valori ${esc(e.anno)}</div>
    <h2 id="t-quote">${e.totale_mensile !== null ? `${esc(euro(e.totale_mensile))} lordi al mese in tutto` : `Il ${esc(perc(e.aliquota_totale))} della pensione`}</h2>
    <div class="tabella-quote"><table>
      <thead><tr><th scope="col">Chi</th><th scope="col" class="num">Quota</th><th scope="col" class="num">Al mese, lordo</th><th scope="col">Redditi</th></tr></thead>
      <tbody>${righe}</tbody>
    </table></div>
    <p class="aiuto" style="margin:8px 0 0">${e.base !== null ? `Calcolato su una pensione di ${esc(euro(e.base))} lordi al mese, per 13 mensilità. ` : ''}Limiti di reddito ${esc(e.anno)} (Tabella F, trattamento minimo di ${esc(euro(e.minimo.mensile))} al mese): fino a ${esc(euro(S[0].limite))} l'anno nessuna riduzione, poi 25%, oltre ${esc(euro(S[1].limite))} 40%, oltre ${esc(euro(S[2].limite))} 50%. È lordo: l'INPS trattiene l'IRPEF.</p>
  </section>`;
}

function pannelloLettera(r, e) {
  const html = sollecito({ ...r, data_decesso: r.data_decesso, data_domanda: r.data_domanda }, e);
  if (!html) {
    if (e.termine && !e.termine.risposta && !e.termine.passato) return `<section class="pannello"><div class="occhiello">Se l'INPS tarda</div><p style="margin:0">Se ${esc(ilGiorno(e.termine.data))} passa senza una decisione, qui trovi la lettera di sollecito pronta da firmare.</p></section>`;
    return '';
  }
  return `<section class="pannello" aria-labelledby="t-lettera"><div class="occhiello">Il termine è passato</div>
    <h2 id="t-lettera">Il sollecito all'INPS, pronto da firmare</h2>
    <div class="foglio" id="foglio-lettera">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" data-copia="foglio-lettera">Copia il testo</button>
      <button type="button" class="btn" data-stampa="foglio-lettera">Stampa o salva in PDF</button>
      <span class="esito-copia" id="esito-copia-lettera" role="status"></span>
    </div>
    <p class="aiuto" style="margin:8px 0 0">Mandala con PEC alla sede INPS, oppure fatti aiutare da un patronato. Il codice fiscale scrivilo tu sul foglio: qui non lo chiediamo.</p>
  </section>`;
}

function pannelloDocumenti(e) {
  const html = promemoria(e);
  if (!html) return '';
  return `<section class="pannello" aria-labelledby="t-doc"><div class="occhiello">Da preparare</div>
    <h2 id="t-doc">I documenti per la domanda</h2>
    <div class="foglio" id="foglio-doc">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn" data-copia="foglio-doc">Copia la lista</button>
      <button type="button" class="btn" data-stampa="foglio-doc">Stampa</button>
      <span class="esito-copia" id="esito-copia-doc" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaReversibilita(r);
  const v = e.verdetto;
  const p = e.prescrizione;
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.tono)}">
      <div class="occhiello">${e.tipo ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.titolo)}</p>
      <p>${esc(v.testo)}</p>
    </section>
    ${quote(e)}
    ${e.nuove_nozze ? `<section class="pannello" data-tono="forse"><div class="occhiello">Nuove nozze</div><h2>Un assegno di circa ${esc(euro(e.nuove_nozze.una_tantum))} lordi</h2><p>Due annualità della quota del coniuge (${esc(euro(e.nuove_nozze.quota))} al mese per 13 mensilità), una volta sola, nella misura in pagamento alla data del nuovo matrimonio.</p></section>` : ''}
    ${e.scadenze.length || p ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2>
      ${e.decorrenza ? `<p style="margin:0 0 6px">La pensione decorre dal <b>${esc(lungo(e.decorrenza))}</b>, il primo giorno del mese dopo la morte. Se la domanda arriva dopo, gli arretrati si pagano dalla decorrenza.</p>` : ''}
      ${p?.persi ? `<p style="margin:0 0 6px" data-tono="forse">Sono passati più di cinque anni: i mesi fino a ${esc(mese(p.persi.fino_a))} sono prescritti e non si recuperano.</p>` : ''}
      ${e.scadenze.length ? `<ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.tipo === 'termine' && s.giorniMancanti <= 30 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Pensione di reversibilità. Verifica sempre le date.`, anticipo: s.tipo === 'termine' ? 30 : 1 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul>` : ''}
    </section>` : ''}
    ${e.requisiti.length || e.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${[...e.requisiti, ...e.voci].map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${e.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${e.passi.map((x) => `<li><b>${esc(x.titolo)}</b>. ${esc(x.testo)}</li>`).join('')}</ol></section>` : ''}
    ${pannelloLettera(r, e)}
    ${pannelloDocumenti(e)}
    ${e.tipo ? `<section class="pannello"><div class="occhiello">Dove rivolgersi</div><p style="margin:0 0 8px">Un <b>patronato</b> fa la domanda gratis e controlla l'estratto conto; per la quota dell'ex coniuge serve un <b>avvocato</b>. Dopo un lutto ci sono anche altre cose da fare: <a href="../eredita/">Un'eredità: cosa fare e entro quando</a>. Per la tua pensione: <a href="../pensione/">Quando vado in pensione?</a>.</p><ul class="fonti">${e.rimandi.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}
    ${e.tipo && e.avvertenze.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere per il 2027</div><ul class="conto-righe">${e.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(lungo(VERIFICATO))}</div><ul class="fonti">${e.fonti.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-copia]').forEach((b) => b.addEventListener('click', () => copia(testoDa($(`#${b.dataset.copia}`).innerHTML), $(`#esito-copia-${b.dataset.copia === 'foglio-doc' ? 'doc' : 'lettera'}`))));
  $$('[data-stampa]').forEach((b) => b.addEventListener('click', () => stampa($(`#${b.dataset.stampa}`).innerHTML)));
  ordinabili();
}

/** Tabella delle quote ordinabile: clic sull'intestazione. */
function ordinabili() {
  const t = $('.tabella-quote table');
  if (!t) return;
  $$('.tabella-quote thead th').forEach((th, i) => {
    th.style.cursor = 'pointer';
    th.title = 'Ordina';
    th.addEventListener('click', () => {
      const corpo = t.tBodies[0];
      const su = th.dataset.ordine !== 'su';
      th.dataset.ordine = su ? 'su' : 'giu';
      const val = (tr) => { const c = tr.children[i]; return c.dataset.v !== undefined ? Number(c.dataset.v) : c.textContent.trim(); };
      [...corpo.rows].sort((a, b) => { const x = val(a), y = val(b); const d = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'it'); return su ? d : -d; }).forEach((tr) => corpo.appendChild(tr));
    });
  });
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Pensione di reversibilità', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'il cedolino della pensione del defunto, il modello ObisM o la ricevuta della domanda all\'INPS',
  note: 'Leggi solo date (morte, domanda), importo lordo mensile della pensione e anni di contributi. Non trascrivere nomi, indirizzi, codici fiscali, IBAN o altri dati personali.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
