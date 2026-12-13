// Interfaccia di «Aspetto un bambino: congedi e aiuti». Tutto gira nel browser:
// le risposte restano sul dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaNascita, euro, lungo, VERIFICATO } from '../src/regole.js';
import { letteraPaternita, letteraParentale, promemoria } from '../src/documento.js';

const ESEMPI = {
  dipendenti: { evento: 'parto', data_presunta: '2027-03-15', nato: false, gemelli: false, lavoro_madre: 'dipendente_privata', lavoro_altro: 'dipendente_privata', opzione: '2+3', lordo_mensile_madre: 2100, mensilita_madre: '13', lordo_mensile_altro: 2400, mensilita_altro: '14', orario6_madre: true, paternita_dal: '2027-03-16', paternita_al: '2027-03-30', parentale_mesi_madre: 4, parentale_mesi_altro: 3, parentale_chi: 'madre', parentale_dal: '2027-07-01', parentale_al: '2027-09-30', parentale_ore: false },
  flessibilita: { evento: 'parto', data_presunta: '2027-02-20', nato: false, gemelli: false, lavoro_madre: 'dipendente_pubblica', lavoro_altro: 'gestione_separata', opzione: '0+5', lordo_mensile_madre: 1900, mensilita_madre: '13', orario6_madre: true, reddito_gs_altro: 22000 },
  autonoma: { evento: 'parto', data_presunta: '2027-05-10', nato: false, gemelli: false, lavoro_madre: 'autonoma', lavoro_altro: 'dipendente_privata', reddito_anno_prima: 7800, lordo_mensile_altro: 1800, mensilita_altro: '13', paternita_dal: '2027-05-11', paternita_al: '2027-05-24' },
  separata: { evento: 'parto', data_presunta: '2026-11-25', nato: true, data_parto: '2026-11-20', gemelli: false, lavoro_madre: 'gestione_separata', lavoro_altro: 'colf', opzione: '2+3', mensilita_gs: true, reddito_gs: 26000, reddito_anno_prima: 24000 },
  adozione: { evento: 'adozione_nazionale', data_ingresso: '2027-01-18', lavoro_madre: 'dipendente_privata', lavoro_altro: 'dipendente_pubblica', lordo_mensile_madre: 2300, mensilita_madre: '13', lordo_mensile_altro: 2200, mensilita_altro: '13', orario6_madre: true, paternita_dal: '2027-01-19', paternita_al: '2027-02-01' },
};

const oggi = () => new Date().toISOString().slice(0, 10);
const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'nascita-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], info: ['c-info', 'i'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const link = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => { const [a, m, g] = s.split('-').map(Number); return new Date(Date.UTC(a, m - 1, g, 12)).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); };

function tabellaCongedi(e) {
  const righe = [];
  const m = e.maternita;
  if (m?.dal) righe.push(['Maternità', `${breve(m.dal)} – ${breve(m.al)}`, `${m.giorni} giorni`, m.spetta === 'no' ? 'senza indennità' : m.indennita?.totale ? `circa ${euro(m.indennita.totale)}` : m.spetta === 'dato' ? 'serve un dato' : '80%']);
  if (m?.tre) righe.push(['Tre mesi in più', `${breve(m.tre.dal)} – ${breve(m.tre.al)}`, `${m.tre.giorni} giorni`, m.tre.totale ? `circa ${euro(m.tre.totale)}` : '80%']);
  const p = e.paternita;
  if (p) righe.push(['Paternità', p.spetta === 'si' ? `tra il ${breve(p.dal)} e il ${breve(p.al)}` : '—', p.spetta === 'si' ? `${p.giorni} giorni lavorativi` : '—', p.spetta === 'si' ? '100%' : p.spetta === 'forse' ? 'da verificare' : 'non spetta']);
  for (const x of e.parentale) if (x.mesi) righe.push([`Parentale: ${x.chi === 'madre' ? 'madre' : 'altro genitore'}`, `fino al ${breve(x.fino)}`, `${x.mesi} mesi`, x.mese80 ? `${euro(x.mese80)}/mese all'80%, ${euro(x.mese30)} al 30%` : x.mese30 ? `${euro(x.mese30)}/mese` : '30%']);
  if (e.riposi) righe.push(['Riposi giornalieri', `fino al ${breve(e.riposi.fino)}`, `${e.riposi.ore} ${e.riposi.ore === 1 ? 'ora' : 'ore'} al giorno`, 'pagate']);
  if (!righe.length) return '';
  return `<section class="pannello" aria-labelledby="t-congedi"><div class="occhiello">Chi sta a casa e quanto</div><h2 id="t-congedi">I congedi</h2>
    <ul class="lista-congedi">${righe.map((r) => `<li><b>${esc(r[0])}</b><span>${esc(r[1])} · ${esc(r[2])}<br><span class="cifra">${esc(r[3])}</span></span></li>`).join('')}</ul>
    ${m?.chi ? `<p class="aiuto" style="margin:8px 0 0">Indennità di maternità: ${esc(m.chi.charAt(0).toLowerCase() + m.chi.slice(1))}</p>` : ''}
  </section>`;
}

function dettagli(e) {
  const pezzi = [];
  const m = e.maternita;
  if (m && (m.righe.length || m.note.length || m.testo)) {
    pezzi.push(`<section class="pannello" aria-labelledby="t-mat"><div class="occhiello">Congedo di maternità</div><h2 id="t-mat">${esc(m.titolo || 'La maternità')}</h2>
      ${m.testo ? `<p>${esc(m.testo)}</p>` : ''}
      ${m.righe.length ? `<ul class="conto-righe">${m.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${m.note.length ? `<ul class="aiuto" style="margin:8px 0 0;padding-left:18px">${m.note.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</section>`);
  }
  const p = e.paternita;
  if (p) pezzi.push(`<section class="pannello" aria-labelledby="t-pat"><div class="occhiello">Congedo di paternità obbligatorio</div><h2 id="t-pat">${p.spetta === 'si' ? `${p.giorni} giorni lavorativi al 100%` : p.spetta === 'forse' ? 'Da verificare' : 'Non spetta'}</h2><p>${esc(p.testo)}</p>${p.chi ? `<p class="aiuto">${esc(p.chi)}</p>` : ''}${(p.note || []).map((x) => `<p class="aiuto">${esc(x)}</p>`).join('')}</section>`);
  if (e.parentale.length) pezzi.push(`<section class="pannello" aria-labelledby="t-par"><div class="occhiello">Congedo parentale</div><h2 id="t-par">Fino a quando e quanto</h2>
    <ul class="passi" style="list-style:none;padding-left:0">${e.parentale.map((x) => `<li>${esc(x.testo)}${x.mese80 ? ` Circa <b>${esc(euro(x.mese80))}</b> lordi al mese all'80%, ${esc(euro(x.mese30))} al 30%.` : x.mese30 ? ` Circa ${esc(euro(x.mese30))} lordi al mese.` : ''}</li>`).join('')}</ul>
    ${e.parentaleCoppia ? `<p>${esc(e.parentaleCoppia.testo)}</p><p class="aiuto">${esc(e.parentaleCoppia.reddito)}</p>` : ''}</section>`);
  if (e.riposi) pezzi.push(`<section class="pannello"><div class="occhiello">Riposi per l'allattamento</div><p style="margin:0">${esc(e.riposi.testo)}</p></section>`);
  return pezzi.join('');
}

function lettere(r, e) {
  const lp = letteraPaternita(r, e, oggi());
  const lc = letteraParentale(r, e, oggi());
  const pr = promemoria(e);
  const blocchi = [];
  if (pr) blocchi.push(['promemoria', 'Le domande INPS', pr]);
  if (lp) blocchi.push(['paternita', 'Lettera per la paternità', lp]);
  if (lc) blocchi.push(['parentale', 'Lettera per il congedo parentale', lc]);
  if (!blocchi.length) return '';
  return blocchi.map(([id, titolo, html]) => `<section class="pannello" aria-labelledby="t-${id}"><div class="occhiello">${id === 'promemoria' ? 'Da stampare o portare al patronato' : 'Da firmare e consegnare'}</div>
    <h2 id="t-${id}">${esc(titolo)}</h2>
    <div class="foglio" id="foglio-${id}">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" data-copia="${id}">Copia il testo</button>
      <button type="button" class="btn" data-stampa="${id}">Stampa o salva in PDF</button>
      <span class="esito-copia" id="esito-${id}" role="status"></span>
    </div></section>`).join('');
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaNascita(r, { oggi: oggi() });
  const v = e.verdetto;
  const date = e.scadenze;
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.tono)}">
      <div class="occhiello">${e.evento ? 'Il tuo calendario' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.titolo)}</p>
      <p>${esc(v.testo)}</p>
    </section>
    ${date.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2>
      <ul class="scadenze">${date.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.tipo === 'termine' && s.giorniMancanti <= 7 ? 'vicina' : ''}${s.stimata ? ' stimata' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Aspetto un bambino: congedi e aiuti». Verifica sempre le date.`, anticipo: s.tipo === 'termine' ? 7 : 1 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul>
      ${e.stimata ? '<p class="aiuto" style="margin:8px 0 0">Le date dopo la nascita sono calcolate sulla data presunta: quando nasce, indica la data vera e si ricalcolano.</p>' : ''}</section>` : ''}
    ${tabellaCongedi(e)}
    ${dettagli(e)}
    ${e.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${e.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${e.tutele.length ? `<section class="pannello" aria-labelledby="t-tut"><div class="occhiello">Il lavoro è protetto</div><h2 id="t-tut">Licenziamento e dimissioni</h2><ul class="passi" style="list-style:none;padding-left:0">${e.tutele.map((t) => `<li><b>${esc(t.titolo)}</b>. ${esc(t.testo)}</li>`).join('')}</ul></section>` : ''}
    ${e.aiuti.length ? `<section class="pannello" aria-labelledby="t-aiu"><div class="occhiello">Gli aiuti per la famiglia</div><h2 id="t-aiu">Assegno unico, bonus e nido</h2><ul class="passi" style="list-style:none;padding-left:0">${e.aiuti.map((a) => `<li><b>${esc(a.titolo)}</b>. ${esc(a.testo)}${a.link ? ` <a href="${esc(a.link)}">Apri Mi spetta</a>` : ''}</li>`).join('')}</ul></section>` : ''}
    ${lettere(r, e)}
    ${e.rimandi.length && e.evento ? `<section class="pannello"><div class="occhiello">Dove rivolgersi</div><p style="margin:0 0 8px">Un <b>patronato</b> fa le domande all'INPS gratis; per il lavoro un <b>sindacato</b> o l'<b>Ispettorato territoriale del lavoro</b>; per i bonus anche il <b>CAF</b> per l'ISEE.</p><ul class="fonti">${e.rimandi.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}
    ${e.evento && e.avvertenze.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="conto-righe" style="font-family:inherit">${e.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul><p class="aiuto" style="margin:8px 0 0">Fonte sulla legge di bilancio 2027: ${link(e.bilancio2027)}.</p></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(lungo(VERIFICATO))}</div><ul class="fonti">${e.fonti.map((f) => `<li>${link(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-copia]').forEach((b) => b.addEventListener('click', () => copia(testoDa($('#foglio-' + b.dataset.copia).innerHTML), $('#esito-' + b.dataset.copia))));
  $$('[data-stampa]').forEach((b) => b.addEventListener('click', () => stampa($('#foglio-' + b.dataset.stampa).innerHTML)));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Aspetto un bambino: congedi e aiuti', domande: DOMANDE, oggi: oggi(),
  cosa: 'il certificato di gravidanza, il certificato di nascita o l\'ultima busta paga',
  note: 'Leggi solo la data presunta del parto, la data di nascita e lo stipendio lordo mensile. Non trascrivere nomi, indirizzi, codici fiscali o altri dati personali.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
