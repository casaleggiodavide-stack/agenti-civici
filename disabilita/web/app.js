// Interfaccia di «Disabilità: permessi e agevolazioni». Tutto gira nel browser:
// le risposte restano sul dispositivo e non entrano mai nell'indirizzo della pagina.
// Niente lettura delle foto del verbale: sono dati sanitari e qui non lasciano il dispositivo.

import { $, $$, esc, copia, stampa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaDisabilita, testo, euro, lungo, VERIFICATO } from '../src/regole.js';

const ESEMPI = {
  lavoratore: { chi: 'persona', eta: 45, provincia: 'MI', stato: 'ottenuto', invalidita: 100, handicap: 'comma3', accompagnamento: true, cecita: 'no', sordita: false, deambulazione: true, reddito: 3000, coniugato: false, ricoverato: false, lavora: 'dipendente_privato', malattia_cronica: false, auto: 'compra', limitazione: 'grave_deambulazione', alimentazione: 'ibrido_benzina', cilindrata: 1500, intestatario: 'persona', cude: false, barriere: false, scuola: 'no' },
  bambino: { chi: 'familiare', eta: 7, provincia: 'NA', stato: 'ottenuto', handicap: 'comma3', accompagnamento: false, cecita: 'no', sordita: false, difficolta_minore: true, deambulazione: false, reddito: 0, ricoverato: false, frequenta: true, fam_lavora: 'dipendente_pubblico', fam_parentela: 'genitore', fam_congedo_giorni: 0, auto: 'no', barriere: false, scuola: 'primo_ciclo', nuova_certificazione: true },
  madre: { chi: 'familiare', eta: 78, provincia: 'TO', stato: 'ottenuto', invalidita: 100, handicap: 'comma3', accompagnamento: true, cecita: 'no', sordita: false, deambulazione: true, reddito: 9000, coniugato: false, ricoverato: false, fam_lavora: 'dipendente_privato', fam_parentela: 'figlio', fam_convive: true, fam_prima_impediti: true, fam_congedo_giorni: 120, auto: 'ha', limitazione: 'grave_deambulazione', alimentazione: 'benzina', cilindrata: 1200, intestatario: 'persona', cude: true, data_cude: '2022-03-10', barriere: true, abitazione_principale: true },
  assegno: { chi: 'persona', eta: 52, provincia: 'BA', stato: 'ottenuto', invalidita: 80, handicap: 'comma1', accompagnamento: false, cecita: 'no', sordita: false, deambulazione: false, reddito: 4000, coniugato: true, reddito_coniuge: 18000, ricoverato: false, lavora: 'no', auto: 'no', barriere: false, scuola: 'no' },
  ricorso: { chi: 'persona', eta: 60, provincia: 'PA', stato: 'ottenuto', invalidita: 60, handicap: 'no', accompagnamento: false, cecita: 'no', sordita: false, data_verbale: '2026-07-15', contesta: true, reddito: 12000, lavora: 'autonomo', auto: 'no', scuola: 'no' },
  inizio: { chi: 'persona', eta: 40, provincia: 'FI', stato: 'nessuno', lavora: 'dipendente_privato' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'disabilita-v1', alCambio: disegna });

const PILL = { si: ['p-si', 'Sì'], no: ['p-no', 'No'], dato: ['p-dato', 'Serve un dato'], forse: ['p-forse', 'Da verificare'], info: ['p-neutro', 'Come fare'] };
const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;

function scheda(v) {
  const [cl, et] = PILL[v.esito] || PILL.dato;
  const imp = v.importo && v.esito !== 'no' ? (v.importo.mensile ? `<p class="importo"><b>${esc(euro(v.importo.mensile))}</b> al mese${v.importo.annuo ? `, ${esc(euro(v.importo.annuo))} l'anno` : ''}${v.importo.stima ? ' (stima)' : ''}</p>` : v.importo.una_tantum ? `<p class="importo">Fino a <b>${esc(euro(v.importo.una_tantum))}</b>${v.importo.stima ? ' (stima)' : ''}</p>` : '') : '';
  return `<article class="voce" data-esito="${esc(v.esito)}">
    <header><h3>${esc(v.nome)}</h3><span class="pill ${cl}">${esc(et)}</span></header>
    <p class="sintesi">${esc(v.sintesi)}</p>${imp}
    ${v.requisiti?.length ? `<ul class="controlli">${v.requisiti.map((q) => { const [c, s] = SEGNI[q.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><span class="sr-only">${esc(PILL[q.esito]?.[1] || '')}: </span>${esc(q.testo)}${q.nota || (q.dato && NOMI[q.dato]) ? `<small>${q.nota ? esc(q.nota) : ''}${q.dato && NOMI[q.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(q.dato)}">Rispondi: ${esc(NOMI[q.dato])}</button>` : ''}</small>` : ''}</div></li>`; }).join('')}</ul>` : ''}
    ${v.come?.length ? `<details${v.aperta ? ' open' : ''}><summary>Come fare</summary><ol class="passi">${v.come.map((c) => `<li>${esc(c)}</li>`).join('')}</ol></details>` : ''}
    ${v.rimando ? `<p class="rimando">Vedi anche <a href="${esc(v.rimando.href)}">${esc(v.rimando.titolo)}</a>.</p>` : ''}
    ${v.fonti?.length ? `<details class="fonti-voce"><summary>Fonti</summary><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></details>` : ''}
  </article>`;
}

function sezione(s) {
  const aperte = s.voci.filter((v) => v.esito !== 'no');
  const chiuse = s.voci.filter((v) => v.esito === 'no');
  return `<section class="pannello" aria-labelledby="t-${esc(s.id)}">
    <h2 id="t-${esc(s.id)}">${esc(s.titolo)}</h2>
    <div class="voci">${aperte.map(scheda).join('')}</div>
    ${chiuse.length ? `<details class="non-risultano"><summary>Non risultano con queste risposte (${chiuse.length})</summary><div class="voci">${chiuse.map(scheda).join('')}</div></details>` : ''}
  </section>`;
}

let ultimo = null;

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaDisabilita(r);
  ultimo = v;
  const verificato = lungo(data(VERIFICATO));
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">Cosa dicono le regole</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 15 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Disabilità: permessi e agevolazioni. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${v.sezioni.map(sezione).join('')}
    <section class="pannello avviso-segnale"><div class="occhiello">Da sapere</div><ul class="passi">${v.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>
    <section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${v.rimandi.map((x) => `<li><a href="${esc(x.href)}">${esc(x.titolo)}</a>: ${esc(x.testo)}</li>`).join('')}</ul>
      <div class="azioni-doc"><button type="button" class="btn btn-primario" id="copia">Copia il riepilogo</button><button type="button" class="btn" id="stampa">Stampa o salva in PDF</button><span class="esito-copia" id="esito-copia" role="status"></span></div>
    </section>
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Tutte le fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testo(ultimo), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa(`<pre style="white-space:pre-wrap;font:inherit">${esc(testo(ultimo))}</pre>`));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
