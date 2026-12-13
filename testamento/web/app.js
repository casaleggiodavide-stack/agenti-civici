// Interfaccia di «Fare testamento». Tutto gira nel browser: le cifre restano sul dispositivo,
// e nomi e beni non si scrivono qui ma a mano, sul testamento.

import { $, $$, esc, eur, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { SEZIONI, DOMANDE, situazione } from '../src/domande.js';
import { valutaTestamento, VERIFICATO } from '../src/regole.js';
import { documento, TITOLI, AVVERTENZE } from '../src/documento.js';

const NO = { gia_testamento: false, figli_minori: false, polizze: false, cointestati: false, impresa: false, estero: false, esecutore: false };
const ESEMPI = {
  coppia: { ...NO, coppia: 'coniuge', figli: 2, patrimonio: 320000, donazioni: 0, casa: true, scopo: 'coniuge', lascito: 160000, forma: 'olografo', polizze: true, cointestati: true },
  convivente: { ...NO, coppia: 'convivente', figli: 1, patrimonio: 180000, donazioni: 0, casa: true, scopo: 'convivente', lascito: 60000, forma: 'olografo', gia_testamento: true },
  figlio: { ...NO, coppia: 'nessuno', figli: 3, patrimonio: 240000, donazioni: 30000, scopo: 'figlio', lascito: 120000, forma: 'pubblico', esecutore: true },
  fratelli: { ...NO, coppia: 'nessuno', figli: 0, genitori: '0', nonni: false, fratelli: 2, unilaterali: 0, patrimonio: 150000, donazioni: 0, scopo: 'capire', forma: 'non_so' },
  ente: { ...NO, coppia: 'coniuge', figli: 0, genitori: '1', fratelli: 1, unilaterali: 0, patrimonio: 400000, donazioni: 0, casa: true, scopo: 'terzi', lascito: 50000, forma: 'olografo', esecutore: true },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'testamento-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-nd', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-si', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (x) => `${(x * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`;
let docScelto = null;
const STAMPA_OLOGRAFO = '<p class="oggetto">TRACCIA DA RICOPIARE A MANO. QUESTO FOGLIO STAMPATO NON È UN TESTAMENTO.</p>';
const ordine = { col: null, giu: false };

function voci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Da sapere per la tua situazione</h2>
    <ul class="controlli">${v.voci.map((m) => {
      const [c, s] = SEGNI[m.esito] || SEGNI.dato;
      return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.fonte ? ` ${fonte(m.fonte)}.` : ''}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${m.dato}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`;
    }).join('')}</ul></section>`;
}

const COLONNE = [['nome', 'Chi', false], ['legittima_valore', 'Con testamento, almeno', true], ['senza_valore', 'Senza testamento', true]];
const quotaCella = (q, ciascuno, persone, euroT, euroC) => {
  const perOgnuno = persone > 1 && ciascuno ? `<small>${esc(ciascuno)} ciascuno${euroC !== null && euroC !== undefined ? `, ${eur(euroC)}` : ''}</small>` : '';
  return `${q === '0' ? 'niente' : esc(q)}${euroT !== undefined ? `<small>${eur(euroT)}</small>` : ''}${perOgnuno}`;
};

function confronto(v) {
  if (!v.confronto.length) return '';
  const righe = [...v.confronto];
  if (ordine.col) righe.sort((a, b) => { const x = a[ordine.col], y = b[ordine.col]; const d = typeof x === 'string' ? x.localeCompare(y) : x - y; return ordine.giu ? -d : d; });
  const l = v.legittima;
  const disp = l.disponibile ? `<tr class="disponibile"><th scope="row">Quota disponibile<small>decidi tu a chi va</small></th><td class="num">${esc(l.disponibile)}${v.esempio ? `<small>${eur(v.esempio.disponibile)}</small>` : ''}</td><td class="num">—</td></tr>` : '';
  return `<section class="pannello" aria-labelledby="t-conf"><div class="occhiello">Con e senza testamento</div><h2 id="t-conf">Persona per persona</h2>
    <p class="nota" style="margin-top:0">«Con testamento, almeno» è la legittima: quello che la legge garantisce anche se il testamento dice altro. «Senza testamento» è la quota fissata dalla legge.${v.esempio ? ` Euro calcolati su ${eur(v.esempio.massa)}${v.esempio.donazioni ? ` (patrimonio ${eur(v.esempio.patrimonio)} più donazioni ${eur(v.esempio.donazioni)}; senza testamento si divide il patrimonio, e le donazioni a figli e coniuge si mettono in conto)` : ''}.` : ''}</p>
    <div class="tabella"><table><thead><tr>${COLONNE.map(([k, n, num]) => `<th scope="col"${num ? ' class="num"' : ''} aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(n)}</button></th>`).join('')}</tr></thead>
    <tbody>${righe.map((c) => `<tr><th scope="row">${esc(maiuscola(c.nome))}${c.persone > 1 ? ` (${c.persone})` : ''}</th>
      <td class="num">${quotaCella(c.legittima, c.legittima_ciascuno, c.persone, c.euro_legittima, c.euro_legittima_ciascuno)}</td>
      <td class="num">${quotaCella(c.senza, c.senza_ciascuno, c.persone, c.euro_senza, c.euro_senza_ciascuno)}</td></tr>`).join('')}${disp}</tbody></table></div>
    ${v.senza.residuo ? '<p class="nota">Senza testamento e senza questi familiari, l\'eredità va ai parenti più vicini fino al sesto grado e, se non ce ne sono, allo Stato.</p>' : ''}
    ${v.confronto.some((c) => c.chi === 'nonni') ? '<p class="nota">Tra i nonni la quota si divide per metà alla linea del padre e per metà a quella della madre.</p>' : ''}
  </section>`;
}

function scelta(v) {
  const s = v.scelta;
  if (!s) return '';
  const tono = s.esito === 'no' ? 'no' : s.esito === 'si' ? 'si' : 'neutro';
  return `<section class="pannello parere" data-tono="${tono}" aria-labelledby="t-scelta"><div class="occhiello">Quello che vuoi fare</div><h2 id="t-scelta">${esc(s.titolo)}</h2>
    <p style="margin:0">${esc(s.testo)}</p>
    ${s.massimo && s.massimo_euro !== null && s.massimo.valore < 1 ? `<ul class="sintesi" style="list-style:none;padding:0;margin:10px 0 0"><li><b>Al massimo</b> ${esc(s.massimo.parole)} del patrimonio, circa ${eur(s.massimo_euro)}</li></ul>` : ''}
  </section>`;
}

function forme(v) {
  return `<section class="pannello" aria-labelledby="t-forme"><div class="occhiello">Come si fa</div><h2 id="t-forme">Le forme del testamento</h2>
    <ul class="strade">${v.forme.map((x) => `<li data-tono="${x.scelta ? 'si' : ''}"><b>${esc(x.titolo)}</b><span>${esc(x.testo)}</span><span>Pro: ${esc(x.pro)} Contro: ${esc(x.contro)}</span><small>${fonte(x.fonte)}</small></li>`).join('')}</ul>
    <h3 class="sottotitolo">Cosa rende nullo o attaccabile un olografo</h3>
    <ul class="controlli">${v.nullita.map((x) => { const [c, s] = SEGNI[x.esito]; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><small>${esc(x.testo)} ${fonte(x.fonte)}.</small></div></li>`; }).join('')}</ul>
  </section>`;
}

function conservare(v) {
  return `<section class="pannello" aria-labelledby="t-cons"><div class="occhiello">Perché qualcuno lo trovi</div><h2 id="t-cons">Dove conservarlo</h2>
    <ul class="strade">${v.conservare.map((x) => `<li><b>${esc(x.titolo)}</b><span>${esc(x.testo)}</span><small>${fonte(x.fonte)}</small></li>`).join('')}</ul></section>`;
}

function pannelloDocumento(s, v) {
  const tipi = [v.documento, 'promemoria'];
  if (!tipi.includes(docScelto)) docScelto = tipi[0];
  const html = documento(docScelto, s);
  const schede = `<div class="schede-lettere" role="tablist">${tipi.map((t) => `<button type="button" role="tab" aria-selected="${t === docScelto}" data-doc="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>`;
  const avvertenze = docScelto === 'olografo' ? `<ol class="avvertenze" aria-label="Avvertenze">${AVVERTENZE.map((a) => `<li>${esc(a)}</li>`).join('')}</ol>` : '';
  const intro = { olografo: 'Questa è una traccia: <b>stampata non vale come testamento</b>. Ricopiala tutta a mano su un foglio, con le tue parole se preferisci, riempiendo gli spazi gialli.', notaio: 'Da portare al primo incontro con il notaio: è lui che scrive il testamento pubblico.', promemoria: 'L\'elenco di cosa lasciare scritto per chi resta. Lo compili a mano: qui non si scrive niente.' }[docScelto];
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Il documento</div>
    <h2 id="t-doc">${esc(TITOLI[docScelto])}</h2>
    ${schede}
    <p style="margin:0 0 10px">${intro}</p>
    ${avvertenze}
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">${docScelto === 'olografo' ? 'Stampa la traccia da ricopiare' : 'Stampa o salva in PDF'}</button>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function barra(v) {
  const l = v.legittima;
  if (l.disponibile_valore === null) return '';
  const libera = l.disponibile_valore;
  return `<div class="barra-quote" role="img" aria-label="Riservata dalla legge ${pct(1 - libera)}, libera ${pct(libera)}"><span class="riservata" style="width:${(1 - libera) * 100}%"></span><span class="libera" style="width:${libera * 100}%"></span></div>
    <p class="legenda-barra"><span>Riservata dalla legge: ${esc(l.riservato_parole || 'niente')}</span><span>Decidi tu: ${esc(l.disponibile_parole)}</span></p>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const s = situazione(r);
  const v = valutaTestamento(s);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${v.verdetto.tono === 'dato' ? 'Inizia da qui' : 'Quanto puoi decidere tu'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${barra(v)}
    </section>
    ${scelta(v)}
    ${confronto(v)}
    ${voci(v)}
    ${forme(v)}
    ${conservare(v)}
    ${pannelloDocumento(s, v)}
    ${v.avvisi.map((a) => `<section class="pannello attenzione"><p style="margin:0">${esc(a)}</p></section>`).join('')}
    ${v.collegamenti.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${v.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento))}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-doc]').forEach((b) => b.addEventListener('click', () => { docScelto = b.dataset.doc; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine.giu = ordine.col === k ? !ordine.giu : k !== 'nome';
    ordine.col = k;
    disegna(modulo.risposte, { esempio: modulo.esempio });
  }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa((docScelto === 'olografo' ? STAMPA_OLOGRAFO : '') + $('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio], { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
