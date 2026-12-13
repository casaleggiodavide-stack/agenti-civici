// Interfaccia di «Aprire la partita IVA: quanto pago». Tutto gira nel browser:
// le risposte restano sul dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata, ics } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { calcola, GRUPPI, P, fmtEur, fmtPerc, VERIFICATO, ANNO_VALORI, FONTI, sogliaDipendente } from '../src/regole.js';
import { indice, cerca, voce, gruppoUnico } from '../src/ateco.js';
import { lista, calendarioStampabile, TITOLO_LISTA, TITOLO_CALENDARIO } from '../src/documento.js';

const ESEMPI = {
  grafica: { ateco: '74.12.09', gruppo: '8', previdenza: 'gestione_separata', altra_copertura: false, ricavi: 28000, spese: 2500, anno_inizio: 2027, mese_inizio: '2', attivita_prima: false, prosecuzione: false, subentro: false, altro_reddito: 'dipendente', reddito_dip: 24000, cessato: true, ex_datore: false, partecipazioni: false, spese_personale: false },
  parrucchiera: { ateco: '96.21.00', gruppo: '9', previdenza: 'artigiani', riduzione_35: true, ricavi: 38000, spese: 9000, anno_inizio: 2027, mese_inizio: '4', attivita_prima: false, prosecuzione: false, subentro: false, altro_reddito: 'nessuno', ex_datore: false, partecipazioni: false, spese_personale: false },
  ambulante: { gruppo: '4', previdenza: 'commercianti', riduzione_35: false, ricavi: 45000, spese: 25000, anno_inizio: 2023, attivita_prima: false, prosecuzione: false, subentro: false, altro_reddito: 'nessuno', ex_datore: false, partecipazioni: false, spese_personale: false },
  dipendente: { ateco: '62.10.00', gruppo: '9', previdenza: 'gestione_separata', altra_copertura: true, ricavi: 15000, anno_inizio: 2027, attivita_prima: false, prosecuzione: false, subentro: false, altro_reddito: 'dipendente', reddito_dip: 33000, cessato: false, ex_datore: false, partecipazioni: false, spese_personale: false },
  alto: { gruppo: '8', previdenza: 'gestione_separata', altra_copertura: false, ricavi: 92000, spese: 8000, anno_inizio: 2024, attivita_prima: false, prosecuzione: false, subentro: false, altro_reddito: 'nessuno', ex_datore: false, partecipazioni: false, spese_personale: false },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'partita-iva-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const link = (f) => `<a href="${esc(f.url)}"${/^https?:/.test(f.url) ? ' target="_blank" rel="noopener"' : ''}>${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const vai = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${esc(id)}">Rispondi: ${esc(NOMI[id])}</button>` : '');
const fonte = (k) => (FONTI[k] ? ` <a class="fonte-breve" href="${esc(FONTI[k].url)}" target="_blank" rel="noopener">fonte</a>` : '');
let ultime = null, ultimo = null;
let foglio = 'lista';
let ordine = { k: 'coeff', verso: -1 };

// ---------- la ricerca dell'attività (ATECO 2025, dati ISTAT) ----------
let VOCI = null, IDX = null;
const caricaAteco = () => (VOCI ? Promise.resolve(VOCI) : fetch('dati/ateco.json').then((x) => x.json()).then((d) => { VOCI = d.voci; IDX = indice(VOCI); return VOCI; }));

function preparaRicerca() {
  const posto = $('#d-ateco');
  posto.insertAdjacentHTML('afterbegin', `<div class="cerca-ateco">
    <label for="cerca-ateco">Cerca la tua attività</label>
    <input type="search" id="cerca-ateco" autocomplete="off" placeholder="es. grafico, parrucchiera, idraulico, sviluppo software" aria-describedby="cerca-ateco-aiuto" aria-controls="risultati-ateco">
    <p class="aiuto" id="cerca-ateco-aiuto">Dall'elenco ISTAT delle attività (ATECO 2025). Scegli la voce che descrive meglio il lavoro che fai.</p>
    <ul class="risultati-ateco" id="risultati-ateco" role="listbox" hidden></ul>
  </div>`);
  $('#d-ateco').insertAdjacentHTML('beforeend', '<div id="voce-ateco" aria-live="polite"></div>');
  const campo = $('#cerca-ateco');
  campo.addEventListener('input', async () => {
    const q = campo.value;
    const ul = $('#risultati-ateco');
    if (q.trim().length < 2) { ul.hidden = true; ul.innerHTML = ''; return; }
    await caricaAteco();
    const trovate = cerca(IDX, q);
    ul.hidden = false;
    ul.innerHTML = trovate.length ? trovate.map((v) => `<li><button type="button" role="option" data-codice="${esc(v[0])}"><b>${esc(v[0])}</b> ${esc(v[1])} <small>${v[2].length === 1 ? `coefficiente ${GRUPPI[v[2][0]].coeff}%` : v[2].length ? 'più coefficienti possibili' : 'coefficiente da scegliere'}</small></button></li>`).join('') : '<li class="aiuto">Nessuna voce: prova con un\'altra parola o con il codice.</li>';
    $$('[data-codice]', ul).forEach((b) => b.addEventListener('click', () => {
      const v = voce(VOCI, b.dataset.codice);
      const g = gruppoUnico(v);
      modulo.imposta({ ...modulo.risposte, ateco: v[0], ...(g ? { gruppo: String(g) } : {}) });
      ul.hidden = true; campo.value = '';
    }));
  });
}

async function mostraVoce(r) {
  const posto = $('#voce-ateco');
  if (!posto) return;
  if (!r.ateco) { posto.innerHTML = ''; return; }
  await caricaAteco();
  const v = voce(VOCI, r.ateco);
  if (!v) { posto.innerHTML = '<p class="aiuto">Codice non trovato tra le sottocategorie ATECO 2025: scrivilo con sei cifre (es. 62.10.00) o cercalo con una parola.</p>'; return; }
  const g = gruppoUnico(v);
  if (g && String(r.gruppo) !== String(g)) { modulo.imposta({ ...r, ateco: v[0], gruppo: String(g) }, { esempio: modulo.esempio }); return; }
  let html = `<p class="voce-scelta"><b>${esc(v[0])}</b> ${esc(v[1])}</p>`;
  if (g) html += `<p class="aiuto">Codice ATECO 2007 corrispondente nel gruppo ${g} dell'allegato 4: coefficiente ${GRUPPI[g].coeff}%.</p>`;
  else if (!v[2].length) html += '<p class="aiuto">L\'ISTAT non indica un codice ATECO 2007 corrispondente: scegli il gruppo nell\'elenco qui sotto.</p>';
  else {
    html += `<p class="aiuto">Questa voce corrisponde a codici ATECO 2007 con coefficienti diversi: il coefficiente si prende dal codice che corrisponde a quello che fai davvero. Scegli:</p><div class="alternative">${v[4].map(([gr, righe]) => `<button type="button" class="alternativa${String(r.gruppo) === String(gr) ? ' scelta' : ''}" data-gruppo="${gr}" aria-pressed="${String(r.gruppo) === String(gr)}"><b>${GRUPPI[gr].coeff}%: ${esc(GRUPPI[gr].nome)}</b>${righe.slice(0, 3).map(([c, t, x]) => `<small>${esc(c)} ${esc(t)}${x && !/^il contenuto/.test(x) ? `: ${esc(x)}` : ''}</small>`).join('')}</button>`).join('')}</div>`;
  }
  posto.innerHTML = html;
  $$('[data-gruppo]', posto).forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...modulo.risposte, gruppo: b.dataset.gruppo })));
}

// ---------- i pannelli dell'esito ----------
function contoPannello(e) {
  const c = e.conto;
  if (!c) return '';
  const riga = (voce, importo, nota = '') => `<tr><td>${voce}${nota ? `<small>${nota}</small>` : ''}</td><td class="n">${importo}</td></tr>`;
  const k = c.contributi;
  const notaContr = !k ? '' : k.gestione === 'gs' ? `Gestione separata, ${fmtPerc(k.aliquota)} del reddito forfettario` : k.gestione === 'ac' ? `${k.tipo}: ${fmtEur(k.fisso)} fissi sul minimale${k.eccedenza ? ` e ${fmtEur(k.eccedenza)} sul reddito oltre ${fmtEur(P.ac.minimale)}` : ''}${k.ridotti ? ', con la riduzione del 35%' : ''}` : 'Quelli che hai indicato per la tua cassa';
  return `<section class="pannello" aria-labelledby="t-conto"><div class="occhiello">${e.possibile ? 'Il conto del forfettario' : 'Solo per confronto'}, anno ${e.anno}</div><h2 id="t-conto">Quanto paghi in un anno</h2>
    <div class="scorri"><table class="tabella-conto"><tbody>
      ${riga('Ricavi o compensi incassati', fmtEur(c.ricavi))}
      ${riga(`Coefficiente di redditività ${c.coeff}%`, fmtEur(c.base), `Gruppo ${c.gruppo}: ${esc(GRUPPI[c.gruppo].nome)}. È il reddito su cui si calcolano i contributi`)}
      ${riga('Contributi previdenziali', k ? `− ${fmtEur(k.totale)}` : '<i>serve un dato</i>', esc(notaContr) + vai(k ? '' : 'previdenza'))}
      ${riga('Reddito imponibile', fmtEur(c.imponibile), 'Il reddito forfettario meno i contributi versati')}
      ${riga(`<b>Imposta sostitutiva ${c.aliquota}%</b>`, `<b>${fmtEur(c.imposta)}</b>`, 'Al posto di IRPEF, addizionali regionale e comunale e IRAP')}
      ${c.spese !== null ? riga('Spese dell\'attività', `− ${fmtEur(c.spese)}`, 'Non si scaricano: le togli solo per sapere quanto ti resta') : ''}
      ${c.netto !== null ? riga('<b>Ti restano</b>', `<b>${fmtEur(c.netto)}</b>`, `Circa ${fmtEur(c.nettoMese)} al mese${c.spese === null ? ', prima delle spese dell\'attività' : ''}`) : ''}
      ${c.netto !== null ? riga('Su 100 euro incassati', `${fmtEur((c.contributi.totale + c.imposta) / c.ricavi * 100)}`, 'Vanno tra contributi e imposta') : ''}
    </tbody></table></div>
    ${e.conto5 ? `<p class="aiuto">Con il 5% dei primi cinque anni l'imposta sarebbe ${fmtEur(e.conto5.imposta)}.${vai('attivita_prima')}</p>` : ''}
    <p class="aiuto">${esc(e.startUp.perche)}${fonte('l190_65')}</p>
  </section>`;
}

function soglie(e) {
  if (!e.soglie) return '';
  const s = e.soglie;
  const perc = Math.min(100, s.ricavi / P.sogliaUscita * 100);
  return `<section class="pannello" aria-labelledby="t-soglie"><div class="occhiello">Le soglie</div><h2 id="t-soglie">85.000 e 100.000 euro</h2>
    <div class="barra-soglie" role="img" aria-label="Ricavi di ${esc(fmtEur(s.ricavi))} su una scala fino a 100.000 euro"><span class="pieno" style="width:${perc.toFixed(1)}%"></span><span class="tacca" style="left:85%"></span></div>
    <ul class="conto-righe">
      <li>Fino a <b>${fmtEur(P.sogliaAccesso)}</b> di incassi l'anno (riportati a un anno intero se apri in corso d'anno) resti nel forfettario anche l'anno dopo.</li>
      <li>Tra ${fmtEur(P.sogliaAccesso)} e ${fmtEur(P.sogliaUscita)} resti nel forfettario fino al 31 dicembre, poi passi all'ordinario.</li>
      <li>Oltre <b>${fmtEur(P.sogliaUscita)}</b> esci subito: l'IVA si applica dalla fattura che fa superare il limite.${s.mesiPrimo < 12 ? ` Nel primo anno, con ${s.mesiPrimo} mesi di attività, incasseresti circa ${fmtEur(s.incassoAnno)}.` : ''}${fonte('l190_71')}</li>
    </ul>
  </section>`;
}

function esclusioniPannello(e) {
  const soglia = sogliaDipendente(e.anno);
  return `<section class="pannello" aria-labelledby="t-escl"><div class="occhiello">Puoi usare il forfettario?</div><h2 id="t-escl">Le cause che escludono</h2>
    <ul class="controlli">${e.esclusioni.map((x) => { const [c, s] = x.esito === 'si' ? ['c-escl', '✗'] : x.esito === 'no' ? ['c-si', '✓'] : SEGNI[x.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(x.titolo)}</b><small>${esc(x.testo)}${fonte(x.fonte)}${x.esito === 'dato' ? vai(x.dato) : ''}</small></div></li>`; }).join('')}</ul>
    <p class="aiuto">Escludono anche: i regimi speciali IVA o altri regimi forfettari, la residenza all'estero (salvo chi vive nell'Unione europea o nello Spazio economico europeo e produce in Italia almeno il 75% del reddito) e la vendita, in via esclusiva o prevalente, di fabbricati, terreni edificabili o mezzi di trasporto nuovi. Limite per stipendi e pensioni nel ${e.anno}: ${fmtEur(soglia)}.${fonte('l190_57')}</p>
  </section>`;
}

function confrontoPannello(e) {
  const k = e.confronto;
  if (!k) return '';
  const o = e.ordinario;
  const riga = (voce, a, b, nota = '') => `<tr><td>${voce}${nota ? `<small>${nota}</small>` : ''}</td><td class="n">${a}</td><td class="n">${b}</td></tr>`;
  return `<section class="pannello" aria-labelledby="t-conf"><div class="occhiello">Il confronto</div><h2 id="t-conf">Forfettario e regime ordinario</h2>
    <div class="scorri"><table class="tabella-conto confronto"><thead><tr><th></th><th class="n">Forfettario</th><th class="n">Ordinario</th></tr></thead><tbody>
      ${riga('Spese dell\'attività', `− ${fmtEur(k.spese)}`, `− ${fmtEur(k.spese)}`, k.speseStimate ? 'Non le hai indicate: uso quelle che il forfettario presume' : 'Quelle che hai indicato')}
      ${riga('Contributi', `− ${fmtEur(k.forfettario.contributi)}`, `− ${fmtEur(k.ordinario.contributi)}`, e.ordinario.contributi.gestione === 'ac' ? 'Nell\'ordinario si calcolano sul reddito vero e senza la riduzione del 35%' : 'Nell\'ordinario si calcolano sul reddito vero')}
      ${riga('Imposta', `− ${fmtEur(k.forfettario.imposta)}`, `− ${fmtEur(k.ordinario.imposta)}`, o.insieme ? `IRPEF in più rispetto ai soli ${fmtEur(o.insieme)} di stipendio o pensione, a scaglioni; le detrazioni da lavoro dipendente o pensione scendono un po' e qui non sono calcolate` : `IRPEF a scaglioni (23%, 33%, 43%) meno la detrazione per lavoro autonomo di ${fmtEur(o.detrazione)}`)}
      ${riga('<b>Ti restano</b>', `<b>${fmtEur(k.forfettario.netto)}</b>`, `<b>${fmtEur(k.ordinario.netto)}</b>`)}
    </tbody></table></div>
    <p class="aiuto">Differenza: ${fmtEur(Math.abs(k.differenza))} ${k.differenza >= 0 ? 'in più' : 'in meno'} con il forfettario. Nell'ordinario si aggiungono le addizionali regionale e comunale (dipendono da dove vivi, non calcolate), si applica l'IVA alle fatture e si tengono i registri; in cambio si scaricano le spese vere e si possono usare le detrazioni. ${e.possibile ? '' : 'Il forfettario per te non è possibile: la colonna del forfettario è solo un confronto.'}${fonte('tuir11')}</p>
  </section>`;
}

function calendarioPannello(e) {
  const righe = (e.calendario || []).filter((s) => !s.scaduta);
  if (!righe.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Da segnare in calendario</div><h2 id="t-scad">Saldo e acconti</h2>
    <p class="aiuto" style="margin-top:0">Con gli stessi ricavi ogni anno. Il primo anno non si versano acconti: si paga tutto a giugno dell'anno dopo, insieme al primo acconto.</p>
    <ul class="scadenze">${righe.map((s) => `<li class="${s.giorniMancanti <= 7 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}${s.importo !== null ? `: ${esc(fmtEur(s.importo))}` : ''}</b><span>${esc(s.testo)}</span>${fonte(s.fonte)}${pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Aprire la partita IVA: quanto pago». Verifica sempre importi e date.`, anticipo: 7 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul>
    ${incorporata() ? '' : '<p><button type="button" class="btn" id="tutte-ics">Scarica tutte le scadenze (.ics)</button></p>'}
  </section>`;
}

function fatturePannello() {
  return `<section class="pannello" aria-labelledby="t-fatt"><div class="occhiello">Le fatture</div><h2 id="t-fatt">Elettroniche, senza IVA, con il bollo</h2>
    <ul class="conto-righe">
      <li>Fattura <b>elettronica</b> tramite il Sistema di Interscambio, anche nel forfettario, dal 1° gennaio 2024.${fonte('fattura_el')}</li>
      <li><b>Senza IVA</b>: non la addebiti al cliente e non la versi.${fonte('l190_58')}</li>
      <li><b>Bollo da ${fmtEur(P.bollo.importo)}</b> su ogni fattura oltre ${fmtEur(P.bollo.soglia)}. Sulle fatture elettroniche non si mette la marca: si paga con F24, alle scadenze indicate dall'Agenzia delle Entrate.${fonte('bollo')}</li>
      <li><b>Niente ritenuta d'acconto</b>: i clienti ti pagano l'intero compenso.${fonte('l190_67')}</li>
    </ul>
  </section>`;
}

function documenti(r, e) {
  const html = foglio === 'calendario' ? calendarioStampabile(e) : lista(r);
  return `<section class="pannello" aria-labelledby="t-doc"><div class="occhiello">I documenti</div>
    <h2 id="t-doc">${esc(foglio === 'calendario' ? TITOLO_CALENDARIO : TITOLO_LISTA)}</h2>
    <div class="scelta-doc" role="group" aria-label="Quale documento">
      <button type="button" class="btn${foglio === 'lista' ? ' btn-primario' : ''}" data-foglio="lista" aria-pressed="${foglio === 'lista'}">Le cose da fare per aprire</button>
      <button type="button" class="btn${foglio === 'calendario' ? ' btn-primario' : ''}" data-foglio="calendario" aria-pressed="${foglio === 'calendario'}"${calendarioStampabile(e) ? '' : ' disabled'}>Il calendario da stampare</button>
    </div>
    ${html ? `<div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>` : '<p class="aiuto">Servono attività, ricavi e gestione dei contributi.</p>'}
  </section>`;
}

function righeGruppi() {
  const t = Object.entries(GRUPPI).map(([k, g]) => ({ k: Number(k), ...g })).sort((a, b) => {
    const x = a[ordine.k], y = b[ordine.k];
    if (typeof x === 'number') return (x - y) * ordine.verso;
    return String(x).localeCompare(String(y), 'it') * ordine.verso;
  });
  return t.map((g) => `<tr${String(ultime?.gruppo) === String(g.k) ? ' class="qui"' : ''}><td class="n">${g.k}</td><td><b>${esc(g.nome)}</b><small>Codici ATECO 2007: ${esc(g.codici)}</small></td><td class="n">${g.coeff}%</td></tr>`).join('');
}

function gruppiPannello() {
  return `<section class="pannello" aria-labelledby="t-gruppi"><div class="occhiello">Allegato 4 della legge 190/2014</div><h2 id="t-gruppi">I coefficienti di redditività</h2>
    <div class="scorri"><table class="confronto ordinabile" id="tab-gruppi"><thead><tr>
      <th scope="col" data-k="k"><button type="button">Gruppo</button></th>
      <th scope="col" data-k="nome"><button type="button">Attività</button></th>
      <th scope="col" data-k="coeff"><button type="button">Coefficiente</button></th>
    </tr></thead><tbody>${righeGruppi()}</tbody></table></div>
    <p class="aiuto">Finché non escono i coefficienti per i codici ATECO 2025, vale il codice ATECO 2007 corrispondente all'attività.${fonte('dlgs81')}</p>
  </section>`;
}

async function disegna(r, stato) {
  ultime = r;
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = calcola(r);
  ultimo = e;
  if (!e.calendario.some((s) => !s.scaduta) && foglio === 'calendario') foglio = 'lista';
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(e.verdetto.tono)}">
      <div class="occhiello">${e.conto ? `Il conto delle regole, anno ${e.anno}` : 'Inizia da qui'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${contoPannello(e)}
    ${soglie(e)}
    ${esclusioniPannello(e)}
    ${confrontoPannello(e)}
    ${calendarioPannello(e)}
    ${fatturePannello()}
    ${documenti(r, e)}
    ${gruppiPannello()}
    <section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="conto-righe">${e.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>
    <section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(lungo(VERIFICATO))} · valori ${ANNO_VALORI}</div><ul class="fonti">${e.fonti.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#tutte-ics')?.addEventListener('click', () => {
    const eventi = e.calendario.filter((s) => !s.scaduta).map((s) => ({ titolo: s.titolo, data: s.data, descrizione: s.testo, anticipo: 7 }));
    const blob = new Blob([ics(eventi)], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'scadenze-partita-iva.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $$('[data-foglio]').forEach((b) => b.addEventListener('click', () => { foglio = b.dataset.foglio; disegna(ultime, stato); }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML.replace(/<\/tr>/g, '<br>').replace(/<\/t[dh]>/g, ' · ').replace(/<\/li>/g, '<br>')), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
  const t = $('#tab-gruppi');
  $$('th', t).forEach((th) => { th.removeAttribute('aria-sort'); if (th.dataset.k === ordine.k) th.setAttribute('aria-sort', ordine.verso > 0 ? 'ascending' : 'descending'); });
  $$('th button', t).forEach((b) => b.addEventListener('click', () => {
    const k = b.closest('th').dataset.k;
    ordine = { k, verso: ordine.k === k ? -ordine.verso : 1 };
    $$('th', t).forEach((x) => x.removeAttribute('aria-sort'));
    b.closest('th').setAttribute('aria-sort', ordine.verso > 0 ? 'ascending' : 'descending');
    $('tbody', t).innerHTML = righeGruppi();
  }));
  mostraVoce(r);
}

preparaRicerca();
$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
