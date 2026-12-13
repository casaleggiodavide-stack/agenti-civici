// Interfaccia di «Il mio ISEE: stima e cosa cambia». Tutto gira nel browser:
// le risposte restano sul dispositivo e non entrano mai nell'indirizzo della pagina.
// Nell'ancora può esserci solo il codice ISTAT del Comune (#istat=015146), un dato pubblico.

import { $, $$, esc, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaIsee, VERIFICATO, TIPI, FONTI, euro, capoluogo } from '../src/regole.js';
import { documenti } from '../src/documento.js';

const ESEMPI = {
  famiglia: { anno: '2027', componenti: 4, figli: 2, figli_minori: 2, figli_sotto3: 1, genitori: 'due', lavoro_due: 'entrambi', disabili: 0, dip_1: 28000, dip_2: 16000, auu: 3000, casa: 'proprieta', comune_casa: 'altro', casa_rendita: 700, casa_mutuo: 40000, conti_saldo: 8000, conti_giacenza: 9500, titoli_stato: 20000, altri_investimenti: 5000, evento: 'nessuno' },
  affitto: { anno: '2027', componenti: 2, figli: 1, figli_minori: 1, figli_sotto3: 0, genitori: 'uno', lavoro_solo: true, disabili: 0, dip_1: 14000, auu: 1800, casa: 'affitto', canone: 6600, conti_saldo: 1200, conti_giacenza: 900, evento: 'nessuno' },
  pensionati: { anno: '2027', componenti: 2, figli: 0, disabili: 1, pens_1: 19000, pens_2: 11000, casa: 'proprieta', comune_casa: 'altro', casa_rendita: 900, conti_saldo: 15000, conti_giacenza: 14000, titoli_stato: 60000, evento: 'nessuno' },
  lavoro: { anno: '2026', componenti: 3, figli: 1, figli_minori: 1, figli_sotto3: 0, genitori: 'due', lavoro_due: 'entrambi', disabili: 0, dip_1: 30000, dip_2: 12000, auu: 1500, casa: 'affitto', canone: 8400, conti_saldo: 5000, conti_giacenza: 6000, evento: 'lavoro_indeterminato', data_evento: '2026-09-30', tipo_cambiato: 'dipendente', reddito_prima: 30000, reddito_ora: 21000 },
  capoluogo: { anno: '2027', componenti: 3, figli: 1, figli_minori: 1, figli_sotto3: 1, genitori: 'due', lavoro_due: 'entrambi', disabili: 0, dip_1: 32000, dip_2: 22000, auu: 1700, casa: 'proprieta', comune_casa: '015146', casa_rendita: 1300, casa_mutuo: 120000, conti_saldo: 12000, conti_giacenza: 11000, evento: 'nessuno' },
};

const ancora = () => (location.hash.match(/istat=(\d{6})/) || [])[1] || null;
const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'isee-v1', alCambio: disegna });

const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const link = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const dec = (n) => Number(n).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (x) => `${Math.abs(x * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`;
const norma = (id) => FONTI.regole[id]?.norma;
const rifNorma = (id) => { const n = norma(id); return n ? `<a class="rif" href="${esc(n.url)}" target="_blank" rel="noopener" title="${esc(n.titolo)}">${esc(n.titolo.split(';')[0])}</a>` : ''; };

const BREVI = { ordinario: 'Ordinario', familiari: 'Prestazioni familiari', senza_auu: 'Nido e nuovi nati' };

function righe(lista) {
  return lista.map((x) => `<tr><td>${esc(x.voce)}<br><small>${rifNorma(x.fonte)}</small></td><td class="euro-c">${esc(euro(x.valore))}</td></tr>`).join('');
}

function passoPasso(e) {
  const o = e.varianti.ordinario;
  if (o.isee === null) return '';
  const vs = ['ordinario', 'familiari', 'senza_auu'].map((k) => e.varianti[k]).filter((x, i, a) => i === 0 || x.isee !== a[i - 1].isee);
  return `<section class="pannello" aria-labelledby="t-calc"><div class="occhiello">Il calcolo passo per passo</div><h2 id="t-calc">Come si arriva a ${esc(euro(o.isee))}</h2>
    <h3 class="passo">1. I redditi: ISR</h3>
    <div class="scorri"><table class="calc conto"><tbody>${righe(o.isr.righe) || '<tr><td>Nessun reddito indicato</td><td class="euro-c">0 €</td></tr>'}
      <tr class="totale"><td>ISR, indicatore della situazione reddituale</td><td class="euro-c">${esc(euro(o.isr.totale))}</td></tr></tbody></table></div>
    <h3 class="passo">2. Il patrimonio: ISP</h3>
    <div class="scorri"><table class="calc conto"><tbody>${righe(o.isp.righe) || '<tr><td>Nessun patrimonio indicato</td><td class="euro-c">0 €</td></tr>'}
      <tr class="totale"><td>ISP, indicatore della situazione patrimoniale</td><td class="euro-c">${esc(euro(o.isp.totale))}</td></tr></tbody></table></div>
    <h3 class="passo">3. ISE = ISR + 20% dell'ISP</h3>
    <p class="formula">${esc(euro(o.isr.totale))} + 20% × ${esc(euro(o.isp.totale))} = <b>${esc(euro(o.ise))}</b> <small>${rifNorma('isee_formula')}</small></p>
    <h3 class="passo">4. La scala di equivalenza</h3>
    <div class="scorri"><table class="calc conto"><tbody>${o.scala.righe.map(([t, x]) => `<tr><td>${esc(t)}</td><td class="euro-c">${esc(dec(x))}</td></tr>`).join('')}
      <tr class="totale"><td>Parametro</td><td class="euro-c">${esc(dec(o.scala.totale))}</td></tr></tbody></table></div>
    <p class="aiuto">${esc(o.scala.lavoro?.motivo || '')} ${rifNorma('scala')}</p>
    <h3 class="passo">5. ISEE = ISE diviso la scala</h3>
    <p class="formula">${esc(euro(o.ise))} ÷ ${esc(dec(o.scala.totale))} = <b>${esc(euro(o.isee))}</b></p>
    ${vs.length > 1 ? `<h3 class="passo">Le altre versioni dell'ISEE</h3>
      <p class="aiuto">Dal 2026 per alcune prestazioni la casa conta meno e i figli contano di più (${rifNorma('familiari_2026')}); per bonus nido e nuovi nati l'Assegno unico non conta (${rifNorma('auu_escluso')}).</p>
      <div class="scorri"><table class="calc versioni"><thead><tr><th scope="col">Voce</th>${vs.map((x) => `<th scope="col">${esc(BREVI[x.tipo])}</th>`).join('')}</tr></thead><tbody>
        <tr><td>ISR</td>${vs.map((x) => `<td class="euro-c">${esc(euro(x.isr.totale))}</td>`).join('')}</tr>
        <tr><td>Soglia della casa</td>${vs.map((x) => `<td class="euro-c">${x.isp.sogliaCasa === null ? '–' : esc(euro(x.isp.sogliaCasa))}</td>`).join('')}</tr>
        <tr><td>ISP</td>${vs.map((x) => `<td class="euro-c">${esc(euro(x.isp.totale))}</td>`).join('')}</tr>
        <tr><td>ISE</td>${vs.map((x) => `<td class="euro-c">${esc(euro(x.ise))}</td>`).join('')}</tr>
        <tr><td>Scala</td>${vs.map((x) => `<td class="euro-c">${esc(dec(x.scala.totale))}</td>`).join('')}</tr>
        <tr class="totale"><td>ISEE</td>${vs.map((x) => `<td class="euro-c">${esc(euro(x.isee))}</td>`).join('')}</tr>
      </tbody></table></div>` : ''}
  </section>`;
}

let ordine = { k: 'esito', verso: -1 };
function righeAiuti(voci) {
  const val = (a) => ({ nome: a.nome, esito: a.dentro ? (a.margine ?? 1e9) : -1 - (a.valore - (a.intervalli[0]?.[1] ?? 0)) / 1e6 }[ordine.k]);
  const ord = [...voci].sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'string' ? x.localeCompare(y, 'it') : x - y) * ordine.verso; });
  return ord.map((a) => `<tr><td><b>${esc(a.nome)}</b><br><small>${esc(a.soglia)}</small>${a.altriNo ? '<br><small>Un altro requisito non torna con queste risposte</small>' : ''}</td>
    <td>${a.dentro ? '<span class="pill-si">Dentro</span>' : '<span class="pill-no">Fuori</span>'}<br><small>${esc(euro(a.valore))}, ${esc(TIPI[a.variante].replace(/^ISEE /, ''))}${a.dentro && a.margine !== null ? `; ${esc(euro(a.margine))} sotto il tetto` : ''}</small></td></tr>`).join('');
}

function aiuti(e) {
  const a = e.aiuti;
  if (!a?.voci?.length) return '';
  return `<section class="pannello" aria-labelledby="t-aiuti"><div class="occhiello">Con le soglie di Mi spetta</div><h2 id="t-aiuti">Gli aiuti che dipendono dall'ISEE</h2>
    <p>Le soglie vengono dalle regole di <a href="../mi-spetta/">Mi spetta</a>, verificate${a.verificato ? ` il ${esc(lungo(a.verificato))}` : ''}. «Dentro» vuol dire solo che l'ISEE stimato rispetta la soglia: gli altri requisiti li controlli lì.</p>
    <div class="scorri"><table class="calc ordinabile" id="tab-aiuti"><thead><tr>
      <th scope="col" data-k="nome"><button type="button">Aiuto e soglia</button></th>
      <th scope="col" data-k="esito" aria-sort="descending"><button type="button">Con la tua stima</button></th>
    </tr></thead><tbody>${righeAiuti(a.voci)}</tbody></table></div>
    <p class="aiuto">Le misure delle Regioni e dei Comuni hanno altre soglie: le trovi in Mi spetta indicando la Regione.</p>
  </section>`;
}

function corrente(e) {
  const c = e.corrente;
  if (!c || !c.evento || c.evento === 'nessuno') {
    return `<section class="pannello" aria-labelledby="t-corr"><div class="occhiello">Se cambia il lavoro</div><h2 id="t-corr">L'ISEE corrente</h2>
      <p>L'ISEE usa redditi di due anni prima. Se nel frattempo qualcuno ha perso il lavoro, ha chiuso la partita IVA, ha smesso di ricevere un sostegno, o i redditi sono cambiati di più del 25%, puoi chiedere un ISEE corrente con gli ultimi 12 mesi. Dal 1° aprile puoi aggiornare anche il patrimonio, se è cambiato di più del 20%. Rispondi alla sezione «È cambiato qualcosa?».</p>
      <p class="aiuto">${rifNorma('corrente')}</p></section>`;
  }
  const tono = c.possibile === true ? (c.conviene === false ? 'neutro' : 'si') : c.possibile === false ? 'no' : 'forse';
  const titolo = c.possibile === true ? (c.isee !== null ? `ISEE corrente stimato: ${euro(c.isee)}${c.conviene ? ', più basso' : ', non più basso'}` : 'Puoi chiedere l\'ISEE corrente') : c.possibile === false ? 'Con questi dati l\'ISEE corrente non si può chiedere' : 'Serve ancora un dato';
  const p = c.patrimonio;
  return `<section class="pannello verdetto" data-tono="${tono}" aria-labelledby="t-corr"><div class="occhiello">ISEE corrente</div>
    <p class="titolo" id="t-corr">${esc(titolo)}</p>
    <ul class="passi">${c.motivi.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>
    ${c.dato && NOMI[c.dato] ? `<p><button type="button" class="vai-a" data-vai="${esc(c.dato)}">Rispondi: ${esc(NOMI[c.dato])}</button></p>` : ''}
    ${c.possibile && c.validita ? `<p>Vale ${esc(c.validita.testo)}: fino al ${esc(lungo(c.validita.fino))}${c.dueMesi ? '. Se la situazione cambia di nuovo, va aggiornato entro due mesi' : ''}. Prima serve una DSU ordinaria valida: poi si presenta il modulo sostitutivo con i documenti del cambiamento.</p>` : ''}
    ${p ? `<p>Patrimonio dell'anno scorso: ${esc(euro(p.isp))}, ${p.variazione < 0 ? 'meno' : 'più'} ${esc(pct(p.variazione))} rispetto all'ISEE ordinario. ${p.possibile ? `Supera il 20%: puoi aggiornarlo ${p.giaAperto ? 'già ora' : `dal ${esc(lungo(p.dal))}`} (ISEE stimato ${esc(euro(p.isee))}), e allora l'ISEE corrente vale fino al 31 dicembre.` : 'Non supera il 20%: non si può aggiornare.'}</p>` : ''}
    <p class="aiuto">${rifNorma('corrente')} · ${rifNorma('corrente_validita')}</p>
  </section>`;
}

function scadenze(e) {
  if (!e.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Da segnare</div><h2 id="t-scad">Validità e scadenze</h2>
    <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 20 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Il mio ISEE. Verifica sempre le date sul sito dell'INPS.`, anticipo: 15 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul>
    <p class="aiuto">${rifNorma('validita')} · ${rifNorma('auu_rinnovo')}</p></section>`;
}

function difformita(e) {
  const d = e.difformita;
  if (!d) return '';
  return `<section class="pannello" data-tono="forse" aria-labelledby="t-diff"><div class="occhiello">Omissioni e difformità</div><h2 id="t-diff">Cosa fare con l'attestazione</h2>
    <ol class="passi">${d.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)} <small>${rifNorma(p.fonte)}</small></li>`).join('')}</ol></section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const istat = ancora();
  const rr = { ...r };
  if (!rr.comune_casa && istat && rr.casa === 'proprieta') rr.comune_casa = capoluogo(istat) ? istat : 'altro';
  const e = valutaIsee(rr, { oggi: new Date().toISOString().slice(0, 10) });
  const verificato = lungo(VERIFICATO);
  const v = e.verdetto;
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.tono === 'dato' ? 'neutro' : v.tono)}">
      <div class="occhiello">${e.varianti.ordinario.isee === null ? 'Inizia da qui' : 'La stima'}</div>
      <p class="titolo">${esc(v.titolo)}</p>
      <p>${esc(v.testo)}</p>
      ${e.mancano.filter((m) => NOMI[m]).map((m) => `<button type="button" class="vai-a" data-vai="${esc(m)}">Rispondi: ${esc(NOMI[m])}</button>`).join(' ')}
      <p class="aiuto">Non sostituisce la DSU: l'ISEE vero lo calcola l'INPS dalla dichiarazione.</p>
    </section>
    ${passoPasso(e)}
    ${aiuti(e)}
    ${corrente(e)}
    ${scadenze(e)}
    ${difformita(e)}
    <section class="pannello" aria-labelledby="t-come"><div class="occhiello">Come si fa</div><h2 id="t-come">Per avere l'ISEE vero</h2>
      <ol class="passi">${e.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)} <small>${rifNorma(p.fonte)}</small></li>`).join('')}</ol>
      <ul class="fonti" style="margin-top:10px">${e.rimandi.map((f) => `<li>${link(f)}</li>`).join('')}</ul>
    </section>
    <section class="pannello" aria-labelledby="t-doc"><div class="occhiello">Da preparare</div><h2 id="t-doc">I documenti per la DSU</h2>
      <div class="foglio" id="foglio">${documenti(rr)}</div>
      <div class="azioni-doc">
        <button type="button" class="btn btn-primario" id="copia">Copia l'elenco</button>
        <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
        <span class="esito-copia" id="esito-copia" role="status"></span>
      </div>
    </section>
    ${e.avvertenze.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="passi">${e.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    <section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>`;
  collega(e);
}

function collega(e) {
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
  const t = $('#tab-aiuti');
  if (!t) return;
  $$('th', t).forEach((th) => { th.removeAttribute('aria-sort'); if (th.dataset.k === ordine.k) th.setAttribute('aria-sort', ordine.verso > 0 ? 'ascending' : 'descending'); });
  $$('th button', t).forEach((b) => b.addEventListener('click', () => {
    const k = b.closest('th').dataset.k;
    ordine = { k, verso: ordine.k === k ? -ordine.verso : 1 };
    $('tbody', t).innerHTML = righeAiuti(e.aiuti.voci);
    $$('th', t).forEach((x) => x.removeAttribute('aria-sort'));
    b.closest('th').setAttribute('aria-sort', ordine.verso > 0 ? 'ascending' : 'descending');
  }));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
addEventListener('hashchange', () => modulo.aggiorna());
modulo.aggiorna();
