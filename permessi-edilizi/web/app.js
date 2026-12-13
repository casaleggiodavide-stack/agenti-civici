// Interfaccia di «Che permesso serve per i lavori». Tutto gira nel browser: le risposte
// restano sul dispositivo e nell'indirizzo della pagina non va nessun dato.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE, datiTolleranza } from '../src/domande.js';
import { valutaPermesso, tolleranza, testo, GLOSSARIO, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';

const ESEMPI = {
  tramezzi: { intervento: 'tramezzi', strutture: false, centro_storico: false, vincolo_paesaggio: 'no', vincolo_culturale: false, condominio: true, regione: 'Lombardia', stato_lavori: 'da_fare', data_presentazione: '2027-01-11' },
  vepa: { intervento: 'veranda', veranda_tipo: 'vepa', centro_storico: false, vincolo_paesaggio: 'no', vincolo_culturale: false, condominio: true, regione: 'Lazio', stato_lavori: 'da_fare' },
  pannelli: { intervento: 'fotovoltaico', pannelli_posa: 'sopraelevati', centro_storico: true, vincolo_paesaggio: 'no', vincolo_culturale: false, condominio: false, regione: 'Toscana', stato_lavori: 'da_fare', data_presentazione: '2027-02-01' },
  uso: { intervento: 'cambio_uso', uso_da: 'commerciale', uso_a: 'residenziale', opere_uso: 'leggere', zona_abc: true, piano_terra: false, centro_storico: false, vincolo_paesaggio: 'no', vincolo_culturale: false, condominio: true, regione: 'Piemonte', stato_lavori: 'da_fare' },
  tardiva: { intervento: 'bagno', bagno_tipo: 'nuovo', strutture: false, centro_storico: false, vincolo_paesaggio: 'no', vincolo_culturale: false, condominio: false, regione: 'Veneto', stato_lavori: 'finiti', motivo_atti: 'verifica', titolo_richiedente: 'proprietario' },
  lago: { intervento: 'pergola', pergola_tipo: 'tenda', centro_storico: false, vincolo_paesaggio: 'legge', vincolo_culturale: false, condominio: false, regione: 'Lombardia', stato_lavori: 'da_fare' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'permessi-edilizi-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '').replace(/ \(facoltativ[oa]\)$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const vai = (id) => (id && NOMI[id] ? ` <button type="button" class="vai-a" data-vai="${esc(id)}">Rispondi: ${esc(NOMI[id])}</button>` : '');

function voce(m) {
  const [c, s] = SEGNI[m.esito] || SEGNI.dato;
  return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.norma ? ` <a href="${esc(m.norma.url)}" target="_blank" rel="noopener">Norma</a>` : ''}${m.link ? ` <a href="${esc(m.link)}">Apri lo strumento</a>` : ''}${vai(m.dato)}</small></div></li>`;
}

function scheda(e) {
  const T = e.scheda;
  if (!T) return '';
  const righe = [['Chi la presenta', T.chi], ['Quando inizi', T.inizio], ['Il Comune', T.comune], ['Silenzio-assenso', T.silenzio], ['Durata', T.validita], ['Se manca', T.sanzione]].filter(([, v]) => v);
  return `<section class="pannello" aria-labelledby="t-titolo"><div class="occhiello">Il titolo</div><h2 id="t-titolo">${esc(T.nome)}</h2>
    <dl class="scheda-titolo">${righe.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`;
}

function vincoli(e) {
  const blocchi = [];
  if (e.culturale) blocchi.push(['Bene culturale', e.culturale.nome, [['Come', e.culturale.chi], ['Tempi', e.culturale.tempi]]]);
  if (e.paesaggio && e.paesaggio.regime !== 'dato') blocchi.push(['Paesaggio', `${e.paesaggio.nome}${e.paesaggio.voce ? ` (voce ${e.paesaggio.voce})` : ''}`, [['Perché', e.paesaggio.motivo], ['Come', e.paesaggio.chi], ['Tempi', e.paesaggio.tempi], ['Silenzio-assenso', e.paesaggio.silenzio], ['Durata', e.paesaggio.validita]]]);
  return blocchi.map(([occ, tit, righe]) => `<section class="pannello"><div class="occhiello">${esc(occ)}</div><h2>${esc(tit)}</h2>
    <dl class="scheda-titolo">${righe.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`).join('');
}

// ---------- il glossario, ordinabile ----------
let ordine = { col: 'n', su: true };
function tabellaGlossario(voci) {
  const righe = [...voci].sort((a, b) => {
    const x = a[ordine.col], y = b[ordine.col];
    const r = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'it');
    return ordine.su ? r : -r;
  });
  const col = [['n', 'N.'], ['elemento', 'Opera'], ['opere', 'Cosa puoi fare'], ['categoria', 'Categoria']];
  return `<div class="scorri-x"><table class="tab-glossario"><thead><tr>${col.map(([k, t]) => `<th aria-sort="${ordine.col === k ? (ordine.su ? 'ascending' : 'descending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(t)}</button></th>`).join('')}</tr></thead>
    <tbody>${righe.map((g) => `<tr><td class="num">${g.n}</td><td>${esc(g.elemento)}${g.oggi ? `<small>Oggi: ${esc(g.oggi)}</small>` : ''}</td><td>${esc(g.opere)}</td><td>${esc(g.categoria)}</td></tr>`).join('')}</tbody></table></div>`;
}
function pannelloGlossario(e) {
  const tutte = e.intervento === 'altro';
  const mie = e.glossario || [];
  if (!tutte && !mie.length) return `<section class="pannello"><details><summary>Le 58 opere libere del glossario unico (d.m. 2 marzo 2018)</summary>${tabellaGlossario(GLOSSARIO)}</details></section>`;
  return `<section class="pannello" aria-labelledby="t-gl"><div class="occhiello">Glossario unico dell'edilizia libera</div><h2 id="t-gl">${tutte ? 'Le 58 opere libere' : 'Le voci che riguardano il tuo lavoro'}</h2>
    ${tabellaGlossario(tutte ? GLOSSARIO : mie)}
    ${tutte ? '' : `<details><summary>Tutte le 58 opere</summary>${tabellaGlossario(GLOSSARIO)}</details>`}
    <p class="aiuto">L'elenco non è completo: è libero anche ciò che rientra nelle categorie dell'art. 6 del testo unico. Le note «Oggi» segnalano le voci cambiate dopo il 2018.</p></section>`;
}

function pannelloTolleranza(r) {
  if (r.misura_titolo === undefined && r.superficie_utile === undefined && r.prima_2024 === undefined) return '';
  const t = tolleranza(datiTolleranza(r));
  return `<section class="pannello" aria-labelledby="t-toll"><div class="occhiello">Tolleranze costruttive</div><h2 id="t-toll">${t.percentuale ? `Tolleranza del ${t.percentuale}%` : 'Serve un dato'}</h2>
    <p>${esc(t.motivo)}${t.manca ? vai(t.manca) : ''}</p>
    ${t.controllo ? `<p><b>${esc(t.controllo.testo)}</b></p>` : '<p class="aiuto">Scrivi la misura del titolo e quella reale per il controllo.</p>'}
    <ul class="passi">${t.note.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
    <p class="aiuto"><a href="${esc(t.fonte.url)}" target="_blank" rel="noopener">${esc(t.fonte.titolo)}</a></p></section>`;
}

function pannelloLettera(r) {
  const html = lettera(r);
  const d = destinatario(r);
  return `<section class="pannello" aria-labelledby="t-doc"><div class="occhiello">Lo stato legittimo della casa</div>
    <h2 id="t-doc">La richiesta degli atti all'ufficio tecnico, pronta da completare</h2>
    <p style="margin:0 0 10px">Lo stato legittimo è quello del titolo con cui la casa è stata costruita, o dell'ultimo intervento su tutto l'immobile, più i titoli successivi: senza, il tecnico non può asseverare la pratica. Mandala per PEC${d.pec ? ` a <b>${esc(d.pec)}</b>` : ''} e conserva la ricevuta: il Comune ha 30 giorni. I campi gialli sono da completare. Per trovare la PEC o chiedere altri documenti usa <a href="../chiedo-gli-atti/">Chiedo gli atti</a>.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia-lettera">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.pec || '', oggetto(r), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-lettera" role="status"></span>
    </div></section>`;
}

const RIMANDI = `<section class="pannello"><div class="occhiello">Gli altri bracci del Polpo</div><ul class="rimandi">
  <li><a href="../lavori-casa/">Lavori in casa: quanto detrai</a>: bonus ristrutturazione, ecobonus, mobili.</li>
  <li><a href="../condominio/">Condominio: i tuoi diritti</a>: assemblea, maggioranze e spese per le parti comuni.</li>
  <li><a href="../vicini/">I rapporti con i vicini</a>: distanze, vedute e luci.</li>
  <li><a href="../chiedo-gli-atti/">Chiedo gli atti</a>: la PEC di ogni ente e le altre richieste di accesso.</li>
</ul></section>`;

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaPermesso(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const conLavoro = Boolean(e.intervento);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(e.verdetto.tono)}">
      <div class="occhiello">${conLavoro ? 'Cosa dicono le regole nazionali' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>
    </section>
    ${scheda(e)}
    ${vincoli(e)}
    ${e.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2><ul class="controlli">${e.voci.map(voce).join('')}</ul></section>` : ''}
    ${e.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 7 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Che permesso serve per i lavori. Verifica sempre le date con il tecnico.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${e.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${e.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${conLavoro ? pannelloTolleranza(r) : ''}
    ${conLavoro ? pannelloGlossario(e) : ''}
    ${e.documenti.length ? `<section class="pannello"><div class="occhiello">Da portare al tecnico</div><h2>La lista dei documenti</h2><ul class="passi">${e.documenti.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="azioni-doc"><button type="button" class="btn" id="copia">Copia il riepilogo</button><span class="esito-copia" id="esito-copia" role="status"></span></div></section>` : ''}
    ${conLavoro ? pannelloLettera(r) : ''}
    ${conLavoro ? RIMANDI : ''}
    ${e.avvertenze.length ? `<section class="pannello"><div class="occhiello">Da sapere</div><ul class="passi">${e.avvertenze.map((a) => `<li><b>${esc(a.titolo)}</b>. ${esc(a.testo)}</li>`).join('')}</ul></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine = { col: k, su: ordine.col === k ? !ordine.su : true };
    disegna(modulo.risposte, { esempio: modulo.esempio });
  }));
  $('#copia')?.addEventListener('click', () => copia(testo(e), $('#esito-copia')));
  $('#copia-lettera')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-lettera')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
