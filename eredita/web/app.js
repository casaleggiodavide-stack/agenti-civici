// Interfaccia di «Un'eredità: cosa fare e entro quando». Tutto gira nel browser:
// nomi, codici fiscali e indirizzi non lasciano il dispositivo.

import { $, $$, esc, eur, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE, situazione } from '../src/domande.js';
import { valutaEredita, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, TITOLI } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  casa: { data_decesso: tra(-40), legame: 'figlio', testamento: 'no', coniuge: true, figli: 2, figli_premorti: false, rinunce: false, minori: false, immobili: true, conti: true, veicoli: true, debiti_ns: 'no', impresa: false, estero: false, possesso: true, intenzione: 'accettare', prima_casa: true, rendita_prima_casa: 820, rendita_abitazioni: 95, altri_beni: 48000, spese_funerarie: 3200 },
  debiti: { data_decesso: tra(-25), legame: 'figlio', testamento: 'non_so', coniuge: false, figli: 1, figli_premorti: false, rinunce: false, minori: false, immobili: false, conti: true, veicoli: false, debiti_ns: 'non_so', impresa: false, estero: false, possesso: false, intenzione: 'non_so' },
  fratello: { data_decesso: tra(-120), legame: 'fratello', testamento: 'no', coniuge: false, figli: 0, genitori: '0', nonni: false, fratelli: 2, fratelli_unilaterali: false, rinunce: false, minori: false, immobili: true, conti: true, veicoli: false, debiti_ns: 'no', impresa: false, estero: false, possesso: false, intenzione: 'accettare', prima_casa: false, rendita_abitazioni: 1150, altri_beni: 210000, spese_funerarie: 2500 },
  piccola: { data_decesso: tra(-60), legame: 'coniuge', testamento: 'no', coniuge: true, figli: 1, figli_premorti: false, rinunce: false, minori: false, immobili: false, conti: true, veicoli: false, debiti_ns: 'no', impresa: false, estero: false, possesso: true, intenzione: 'accettare', altri_beni: 38000 },
  rinuncia: { data_decesso: tra(-15), legame: 'figlio', testamento: 'no', coniuge: false, figli: 3, figli_premorti: false, rinunce: false, minori: true, immobili: false, conti: true, veicoli: false, debiti_ns: 'si', impresa: false, estero: false, possesso: false, intenzione: 'rinunciare', debiti_importo: 85000, altri_beni: 4000 },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'eredita-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-nd', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const ALIAS = { debiti: 'debiti_ns' };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const pct = (x) => `${(x * 100).toLocaleString('it-IT', { maximumFractionDigits: 0 })}%`;
const QUANDO = [['subito', 'Nei primi giorni'], ['tre_mesi', 'Entro tre mesi'], ['dodici_mesi', 'Entro dodici mesi'], ['poi', 'Quando serve']];
let letteraScelta = null;
const ordine = { col: null, giu: false };

function voci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
    <ul class="controlli">${v.voci.map((m) => {
      const [c, s] = SEGNI[m.esito] || SEGNI.dato;
      const id = ALIAS[m.dato] || m.dato;
      return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${id}">Rispondi: ${esc(NOMI[id])}</button>` : ''}</small></div></li>`;
    }).join('')}</ul></section>`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalla data del decesso</div><h2 id="t-scad">Entro quando</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 15 ? 'vicina' : ''}">
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}${s.condizionale ? ' (se dovuta)' : ''}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Un'eredità: cosa fare e entro quando»: verifica le date con un notaio o un professionista.`, anticipo: 15 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function scelte(v) {
  if (!v.scelte.length) return '';
  return `<section class="pannello" aria-labelledby="t-scelte"><div class="occhiello">Accettare o rinunciare</div><h2 id="t-scelte">Le strade possibili</h2>
    <ul class="strade">${v.scelte.map((x) => `<li data-tono="${x.tono === 'consigliata' || x.tono === 'scelta' ? 'forse' : ''}"><b>${esc(x.titolo)}</b><span>${esc(x.testo)}</span>${x.fonte ? `<small>${fonte(x.fonte)}</small>` : ''}</li>`).join('')}</ul></section>`;
}

function quote(v) {
  const q = v.quote;
  if (!q || (!q.righe.length && !q.motivi.length)) return '';
  const tit = q.tipo === 'legittima' ? 'La legittima: quanto la legge riserva ai familiari' : 'Chi eredita senza testamento';
  const righe = q.righe.map((r) => `<tr><th scope="row">${esc(r.nome.charAt(0).toUpperCase() + r.nome.slice(1))}${r.persone > 1 ? ` (${r.persone})` : ''}</th><td>${esc(r.totale)}</td><td>${r.persone > 1 ? esc(r.ciascuno) : '—'}</td><td>${pct(r.quota)}</td></tr>`).join('');
  return `<section class="pannello" aria-labelledby="t-quote"><div class="occhiello">${q.tipo === 'legittima' ? 'C\'è un testamento' : 'Le quote fissate dalla legge'}</div><h2 id="t-quote">${tit}</h2>
    ${q.avviso ? `<p class="nota">${esc(q.avviso)}</p>` : ''}
    ${righe ? `<div class="tabella"><table><thead><tr><th scope="col">Chi</th><th scope="col">In tutto</th><th scope="col">Ciascuno</th><th scope="col">Ciascuno, in %</th></tr></thead><tbody>${righe}</tbody></table></div>` : ''}
    ${q.tipo === 'legittima' && q.disponibile ? `<p class="nota">Del resto (${esc(q.disponibile)}) il testamento può disporre liberamente. Al coniuge spetta in più il diritto di abitare nella casa della famiglia.</p>` : ''}
    ${q.motivi.length ? `<ul class="controlli">${q.motivi.map((m) => `<li class="c-nd"><span class="segno" aria-hidden="true">!</span><div><b>Qui serve un notaio o un avvocato</b><small>${esc(m)}</small></div></li>`).join('')}</ul>` : ''}
  </section>`;
}

const COLONNE = [['nome', 'Erede', false], ['valore', 'Quota netta', true], ['franchigia', 'Franchigia', true], ['aliquota', 'Aliquota', true], ['imposta', 'Imposta', true]];

function imposte(v) {
  const c = v.calcolo;
  if (!c) return '';
  let eredi = [...c.eredi];
  if (c.tua && c.tua.chi === 'tu') eredi = [c.tua];
  if (ordine.col) eredi.sort((a, b) => { const x = a[ordine.col], y = b[ordine.col]; const d = typeof x === 'string' ? x.localeCompare(y) : x - y; return ordine.giu ? -d : d; });
  const imm = c.immobili.voci.map((x) => `<li>${esc(x.etichetta)}: rendita ${eur(x.rendita)} × ${x.campo === 'reddito_dominicale' ? '1,25' : '1,05'} × ${String(x.moltiplicatore).replace('.', ',')} = <b>${eur(x.valore)}</b></li>`).join('');
  return `<section class="pannello" aria-labelledby="t-imp"><div class="occhiello">Calcolo indicativo con i dati inseriti</div><h2 id="t-imp">Le imposte</h2>
    <ul class="conto-righe">${imm}
      <li>Conti, titoli e altri beni: ${eur(c.altri_beni)}</li>
      <li>Debiti e spese deducibili: − ${eur(c.passivo)}${c.funerale_dedotto ? ` (funerale contato fino a 1.032,91 €)` : ''}</li>
      <li><b>Valore netto dell'eredità: ${eur(c.netto)}</b></li></ul>
    ${eredi.length ? `<div class="tabella"><table><thead><tr>${COLONNE.map(([k, n, num]) => `<th scope="col"${num ? ' class="num"' : ''} aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(n)}</button></th>`).join('')}</tr></thead>
      <tbody>${eredi.map((x) => `<tr${x.tu ? ' class="tua"' : ''}><th scope="row">${esc(x.nome.charAt(0).toUpperCase() + x.nome.slice(1))}${x.persone > 1 ? ' (ciascuno)' : ''}${x.tu ? ' <small>sei tu</small>' : ''}</th><td class="num">${eur(x.valore)}</td><td class="num">${eur(x.franchigia)}</td><td class="num">${pct(x.aliquota)}</td><td class="num"><b>${eur(x.imposta)}</b></td></tr>`).join('')}</tbody></table></div>` : ''}
    ${c.ipocatastali.totale ? `<p class="nota">Imposte sugli immobili, da pagare prima di presentare la dichiarazione: ipotecaria ${eur(c.ipocatastali.ipotecaria)} e catastale ${eur(c.ipocatastali.catastale)}${c.immobili.prima_casa ? ' (sulla prima casa 200 € + 200 €)' : ''}, più bollo e tasse ipotecarie in misura fissa.</p>` : ''}
    ${c.rate ? `<p class="nota">La tua imposta si può pagare a rate: almeno il 20% entro 90 giorni dalla scadenza della dichiarazione e il resto in ${c.rate} rate trimestrali, con gli interessi.</p>` : ''}
    <p class="nota">Il valore catastale degli immobili è quello che il Fisco non contesta; puoi dichiarare un valore più alto. Il conto non considera donazioni fatte in vita, aziende, diritti di abitazione e usufrutto: è una stima, non la liquidazione.</p>
  </section>`;
}

function passi(v) {
  if (!v.passi.length) return '';
  const gruppi = QUANDO.map(([k, t]) => {
    const p = v.passi.filter((x) => x.quando === k);
    return p.length ? `<h3 class="sottotitolo">${t}</h3><ol class="passi">${p.map((x) => `<li><b>${esc(x.titolo)}</b>. ${esc(x.testo)}${x.dove ? ` <em>Dove: ${esc(x.dove)}.</em>` : ''}${x.link ? ` <a href="${esc(altroStrumento(x.link))}">Apri lo strumento</a>` : ''}</li>`).join('')}</ol>` : '';
  }).join('');
  return `<section class="pannello" aria-labelledby="t-passi"><div class="occhiello">Cosa fare e dove</div><h2 id="t-passi">I passi, in ordine</h2>${gruppi}</section>`;
}

function documenti(v) {
  if (!v.documenti.length) return '';
  return `<section class="pannello"><div class="occhiello">Da preparare</div><h2>I documenti</h2><ul class="passi">${v.documenti.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></section>`;
}

function professionista(v) {
  if (!v.professionista.length) return '';
  return `<section class="pannello attenzione"><div class="occhiello">Oltre le regole semplici</div><h2>Qui serve un notaio o un avvocato</h2><ul class="passi">${v.professionista.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>`;
}

function pannelloLettere(r, v) {
  if (!v.lettere.length) return '';
  if (!v.lettere.includes(letteraScelta)) letteraScelta = v.lettere[0];
  const html = lettera(letteraScelta, { ...r, legame: r.legame, data_decesso: r.data_decesso });
  const email = (r.banca_recapito || '').match(/[\w.+-]+@[\w.-]+/)?.[0] || '';
  const schede = v.lettere.length > 1 ? `<div class="schede-lettere" role="tablist">${v.lettere.map((t) => `<button type="button" role="tab" aria-selected="${t === letteraScelta}" data-lettera="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>` : '';
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">La lettera</div>
    <h2 id="t-doc">${esc(TITOLI[letteraScelta])}, pronta da firmare</h2>
    ${schede}
    <p style="margin:0 0 10px">Mandala con PEC o raccomandata con ricevuta di ritorno, oppure consegnala in filiale facendoti dare una copia timbrata. I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(email, oggetto(letteraScelta, r), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const s = situazione(r);
  const v = valutaEredita(s);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const prossima = v.scadenze.find((x) => !x.scaduta);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.data_decesso ? 'Il primo passo' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${prossima ? `<ul class="sintesi"><li><b>Prossima scadenza</b> ${esc(lungo(prossima.data))}: ${esc(prossima.titolo.charAt(0).toLowerCase() + prossima.titolo.slice(1))}</li>${v.dichiarazione?.dovuta === false ? '<li><b>Dichiarazione di successione</b> non obbligatoria</li>' : ''}</ul>` : ''}
    </section>
    ${v.avvisi.map((a) => `<section class="pannello attenzione"><p style="margin:0">${esc(a)}</p></section>`).join('')}
    ${scadenze(v)}
    ${voci(v)}
    ${scelte(v)}
    ${quote(v)}
    ${imposte(v)}
    ${passi(v)}
    ${documenti(v)}
    ${professionista(v)}
    ${pannelloLettere(r, v)}
    ${v.collegamenti.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${v.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento))}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-lettera]').forEach((b) => b.addEventListener('click', () => { letteraScelta = b.dataset.lettera; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine.giu = ordine.col === k ? !ordine.giu : k !== 'nome';
    ordine.col = k;
    disegna(modulo.risposte, { esempio: modulo.esempio });
  }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio], { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Un\'eredità: cosa fare e entro quando', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'il certificato di morte, una visura catastale o un estratto conto alla data della morte',
  note: 'Leggi solo la data del decesso, le rendite catastali per categoria e i saldi alla data della morte. Non trascrivere nomi, codici fiscali, indirizzi né numeri di conto, né di chi è morto né degli eredi.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
