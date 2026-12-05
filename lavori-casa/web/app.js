// Interfaccia di «Lavori in casa: quanto detrai». Tutto gira nel browser: le risposte
// restano sul dispositivo e nell'indirizzo della pagina non va nessun dato.

import { $, $$, esc, copia, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE, daRisposte } from '../src/domande.js';
import { calcolaDetrazione, testo, euro, VERIFICATO } from '../src/regole.js';

const ESEMPI = {
  bagno: { anno: '2026', immobile: 'principale', titolo: 'proprietario', condominio: false, bonifico: true, ristrutturazione: 28000, mobili: 7000, inizio_lavori: 'stesso' },
  caldaia: { anno: '2026', immobile: 'principale', titolo: 'proprietario', condominio: false, bonifico: true, caldaia: 3500, caldaia_tipo: 'fossile', pompa_calore: 9000, fine_lavori: '2026-11-20' },
  seconda: { anno: '2027', immobile: 'altro', titolo: 'proprietario', condominio: false, bonifico: true, infissi: 16000, cappotto: 30000, fine_lavori: '2027-05-31' },
  inquilino: { anno: '2026', immobile: 'principale', titolo: 'inquilino', condominio: false, bonifico: true, fotovoltaico: 11000, fine_lavori: '2026-09-30' },
  reddito: { anno: '2026', immobile: 'principale', titolo: 'proprietario', condominio: false, bonifico: true, ristrutturazione: 110000, reddito: 130000, figli: 1, figlio_disabile: false, altri_oneri: 1500 },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'lavori-casa-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const STATI = { si: 'Spetta', forse: 'Da verificare', dato: 'Serve un dato', no: 'Non spetta' };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const pc = (n) => (n ? `${n}%` : '');
const vai = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${id}">Rispondi: ${esc(NOMI[id])}</button>` : '');

// ---------- tabella dei lavori, ordinabile ----------
let ordine = { col: 'detrazione', giu: true };
const COLONNE = [['etichetta', 'Lavoro'], ['spesa', 'Spesa', 1], ['aliquota', 'Aliquota', 1], ['ammessa', 'Spesa ammessa', 1], ['detrazione', 'Detrazione', 1], ['rata', 'Rata annua', 1], ['stato', 'Esito']];
function tabella(voci) {
  const righe = [...voci].sort((a, b) => {
    const x = a[ordine.col] ?? -1, y = b[ordine.col] ?? -1;
    const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
    return ordine.giu ? -r : r;
  });
  const cella = (v, [k, , n]) => {
    let t = v[k];
    if (['spesa', 'ammessa', 'detrazione', 'rata'].includes(k)) t = t ? euro(t) : '–';
    else if (k === 'aliquota') t = pc(t) || '–';
    else if (k === 'stato') t = STATI[t] || t;
    return `<td${n ? ' class="num"' : ''}>${esc(t)}</td>`;
  };
  return `<div class="scorri-x"><table class="tab-lavori">
    <thead><tr>${COLONNE.map(([k, nome, n]) => `<th${n ? ' class="num"' : ''} aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(nome)}</button></th>`).join('')}</tr></thead>
    <tbody>${righe.map((v) => `<tr data-stato="${v.stato}">${COLONNE.map((c) => cella(v, c)).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function pannelloVoci(e) {
  if (!e.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Lavoro per lavoro</div><h2 id="t-voci">Aliquota, tetto e rate</h2>
    ${tabella(e.voci)}
    <ul class="controlli">${e.voci.map((v) => { const [c, s] = SEGNI[v.stato] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(v.etichetta)}${v.detrazione ? `: ${esc(euro(v.detrazione))} in ${v.rate} rate da ${esc(euro(v.rata))}` : ''}</b><small>${v.tetto ? `Tetto: ${esc(v.tetto.testo)}. ` : ''}${esc(v.motivo || '')}${v.norma ? ` <a href="${esc(v.norma.url)}" target="_blank" rel="noopener">Norma</a>` : ''}</small></div></li>`; }).join('')}</ul>
  </section>`;
}

function numeri(e) {
  const t = e.totale;
  if (!t?.detrazione) return '';
  const n = [
    ['Detrazione totale', euro(t.detrazione), `su ${euro(t.ammessa)} di spesa ammessa`],
    ['Ogni anno, per 10 anni', euro(t.rata), `dal 730 del ${t.primoAnno + 1} al 730 del ${t.ultimoAnno + 1}`],
  ];
  if (e.limiteReddito?.applicato) n.push(['Persi ogni anno per il limite di reddito', euro(e.limiteReddito.persaOgniAnno), `tetto delle spese detraibili: ${euro(e.limiteReddito.tetto)}`]);
  return `<section class="pannello"><div class="occhiello">I conti</div><dl class="numeri">${n.map(([a, b, d]) => `<div><dt>${esc(a)}</dt><dd><b>${esc(b)}</b>${d ? `<small>${esc(d)}</small>` : ''}</dd></div>`).join('')}</dl>
    ${e.limiteReddito ? `<p class="aiuto">${esc(e.limiteReddito.testo)}</p>` : ''}</section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const { lavori, opz } = daRisposte(r);
  const e = calcolaDetrazione(lavori, opz);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${e.verdetto.tono}">
      <div class="occhiello">${e.anno ? `Spese pagate nel ${e.anno}` : 'Inizia da qui'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${numeri(e)}
    ${pannelloVoci(e)}
    ${e.voci.length ? `<section class="pannello" aria-labelledby="t-req"><div class="occhiello">Il nostro controllo</div><h2 id="t-req">I requisiti, uno per uno</h2>
      <ul class="controlli">${e.requisiti.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${vai(m.dato)}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${e.voci.length && e.documenti.length ? `<section class="pannello"><div class="occhiello">Da tenere nel cassetto</div><h2>I documenti da conservare</h2><ul class="passi">${e.documenti.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    ${e.voci.length && e.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 15 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Lavori in casa: quanto detrai.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${e.voci.length && e.avvertenze.length ? `<section class="pannello"><div class="occhiello">Da sapere</div><ul class="passi">${e.avvertenze.map((a) => `<li><b>${esc(a.titolo)}</b>. ${esc(a.testo)}</li>`).join('')}</ul></section>` : ''}
    ${e.voci.length ? `<section class="pannello"><div class="occhiello">Da portare al CAF</div><div class="azioni-doc"><button type="button" class="btn" id="copia">Copia il riepilogo</button><span class="esito-copia" id="esito-copia" role="status"></span></div></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine = { col: k, giu: ordine.col === k ? !ordine.giu : ['etichetta', 'stato'].includes(k) ? false : true };
    disegna(modulo.risposte, { esempio: modulo.esempio });
  }));
  $('#copia')?.addEventListener('click', () => copia(testo(e), $('#esito-copia')));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio], { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
