// Interfaccia di «Liti con i vicini». Tutto gira nel browser: i dati personali non lasciano
// il dispositivo e non entrano mai nell'indirizzo della pagina (nell'ancora solo la sigla della provincia).

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { caricaJSON } from '../src/comune/schede.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaVicini, VERIFICATO, NOME_CASO } from '../src/regole.js';
import { lettera, oggetto, TITOLI } from '../src/documento.js';
import PROVINCE from '../src/dati/province.js';

const ESEMPI = {
  siepe: { problema: 'alberi', problema_albero: 'distanza', tipo_pianta: 'alto_fusto', distanza_pianta: 1.2, muro_confine: false, regole_locali: 'non_so', anni_pianta: 8, provincia: 'TO', fatto: 'parlato', lettera: 'diffida', termine_giorni: 30, descrizione: 'Nel giardino confinante è stato piantato un cipresso a 1,20 metri dal confine, misurati alla base del tronco.', richiesta: 'spostare il cipresso ad almeno 3 metri dal confine o estirparlo' },
  cane: { problema: 'animali', problema_animale: 'abbaia', condominio: false, provincia: 'BO', fatto: 'parlato', lettera: 'cortese', descrizione: 'Da settembre il cane resta in giardino di notte e abbaia a lungo tra mezzanotte e le tre.', richiesta: 'di tenere il cane in casa durante la notte' },
  infiltrazione: { problema: 'infiltrazioni', provenienza: 'piano_sopra', condominio: true, data_danno: '2026-11-03', importo_danno: 2500, urgenza: true, provincia: 'NA', fatto: 'lettera', lettera: 'diffida', termine_giorni: 10 },
  veduta: { problema: 'vedute', tipo_apertura: 'veduta_diretta', distanza_apertura: 0.9, via_pubblica: false, anni_apertura: 3, provincia: 'BG', fatto: 'diffida', data_diffida: '2026-11-20', termine_giorni: 15, lettera: 'mediazione' },
  passaggio: { problema: 'confini', problema_confine: 'passaggio_chiuso', data_fatto: '2026-10-05', anni_uso: 25, opere_visibili: true, provincia: 'PG', fatto: 'niente', lettera: 'cortese' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'vicini-v1', alCambio: disegna });

// #provincia=XX: solo una sigla pubblica, per arrivare da «Per te» con la provincia già scelta
(() => {
  const m = location.hash.match(/provincia=([A-Z]{2})/);
  if (m && PROVINCE.some(([s]) => s === m[1]) && !modulo.risposte.provincia) modulo.imposta({ ...modulo.risposte, provincia: m[1] });
})();

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-nd', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const NOME_PROV = Object.fromEntries(PROVINCE);
const fonte = (f) => (f ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>` : '');
const metri = (n) => (n === null || n === undefined ? '–' : `${Number(n).toLocaleString('it-IT', { maximumFractionDigits: 2 })} m`);
const GIUDICE = { giudice_pace: 'Giudice di pace', tribunale: 'Tribunale', valore: 'Dipende dal valore', polizia: 'Polizia locale' };
const MED = { si: 'Obbligatoria prima della causa', forse: 'Da verificare: nel dubbio conviene farla', no: 'Non obbligatoria' };

function misura(m) {
  if (!m || m.minima === null || m.minima === undefined) return '';
  const stato = m.rispettata === null ? '<span class="q-nd">serve la misura</span>' : m.rispettata ? '<span class="q-si">rispettata</span>' : `<span class="q-no">mancano ${metri(m.manca)}</span>`;
  return `<section class="pannello" aria-labelledby="t-misura"><div class="occhiello">La misura</div><h2 id="t-misura">Distanza minima e distanza misurata</h2>
    <div class="tabella-misura"><table><thead><tr><th scope="col">Minimo di legge</th><th scope="col">Misurata</th><th scope="col">Esito</th></tr></thead>
    <tbody><tr><td>${metri(m.minima)}</td><td>${metri(m.misurata)}</td><td>${stato}</td></tr></tbody></table></div>
    ${(m.mancano || []).length ? `<ul class="conto-righe">${m.mancano.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  </section>`;
}

function pannelloDocumento(r, v) {
  const html = lettera(r, v);
  if (!html) return '';
  const consiglio = {
    cortese: 'Puoi consegnarla a mano o mandarla per email. I campi gialli sono da completare.',
    diffida: 'Mandala per raccomandata con ricevuta di ritorno o per PEC e conserva la ricevuta. I campi gialli sono da completare.',
    esposto: 'Consegnalo al protocollo del Comune o mandalo per PEC; tieni la ricevuta con il numero di protocollo.',
    mediazione: 'È una traccia: molti organismi hanno un loro modulo, da compilare con gli stessi dati. Nella mediazione obbligatoria serve un avvocato.',
  }[r.lettera];
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Il documento</div>
    <h2 id="t-doc">${esc(TITOLI[r.lettera])}, da completare</h2>
    <p style="margin:0 0 10px">${esc(consiglio)}</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto('', oggetto(r), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

// ---------- organismi di mediazione della provincia ----------

const cache = {};
let ordine = { k: 'comune', su: true };
let filtro = '';

async function organismi(sigla) {
  if (!sigla) return null;
  if (!cache[sigla]) cache[sigla] = caricaJSON(new URL(`../dati/organismi/${sigla}.json`, import.meta.url).href).catch(() => ({ sedi: [], errore: true }));
  return cache[sigla];
}

function righeOrganismi(sedi) {
  const f = filtro.trim().toLowerCase();
  const lista = sedi.filter((s) => !f || `${s.comune} ${s.nome}`.toLowerCase().includes(f));
  const k = ordine.k;
  lista.sort((a, b) => String(a[k] || '').localeCompare(String(b[k] || ''), 'it') * (ordine.su ? 1 : -1) || a.nome.localeCompare(b.nome, 'it'));
  const link = (href, t) => `<a href="${esc(href)}" target="_blank" rel="noopener">${t}</a>`;
  return lista.map((s) => `<tr>
    <td data-e="Comune">${esc(s.comune)}</td>
    <td data-e="Organismo">${esc(s.nome)}<small>${esc(s.indirizzo)} · n. ${s.num} del registro${/CCIAA|Ordine/i.test(s.natura) ? ' · Camera di commercio o Ordine' : ''}</small></td>
    <td data-e="Contatti" class="contatti">${[s.telefono ? esc(s.telefono) : '', s.pec ? link(`mailto:${s.pec}`, 'PEC') : '', s.email && s.email !== s.pec ? link(`mailto:${s.email}`, 'email') : '', s.sito ? link(/^https?:/.test(s.sito) ? s.sito : `https://${s.sito}`, 'sito') : ''].filter(Boolean).join('<br>')}</td>
  </tr>`).join('') || '<tr><td colspan="3">Nessuna sede con questo nome.</td></tr>';
}

async function disegnaOrganismi(sigla) {
  const box = $('#organismi');
  if (!box) return;
  if (!sigla) { box.innerHTML = `<p>Scegli la provincia nella prima sezione: ti mostro gli organismi di mediazione che hanno una sede lì. <button type="button" class="vai-a" data-vai="provincia">Rispondi: ${esc(NOMI.provincia)}</button></p>`; legaVai(box); return; }
  const d = await organismi(sigla);
  if ($('#organismi') !== box) return;
  if (d.errore || !d.sedi?.length) { box.innerHTML = `<p>Per la provincia ${esc(sigla)} non ho sedi nell'elenco preparato. Cercale nel <a href="https://mediazione.giustizia.it/ROM/ALBOORGANISMIMEDIAZIONE.ASPX" target="_blank" rel="noopener">registro del Ministero della Giustizia</a>.</p>`; return; }
  const n = new Set(d.sedi.map((s) => s.num)).size;
  const th = (k, t) => `<th scope="col" data-k="${k}"${ordine.k === k ? ` aria-sort="${ordine.su ? 'ascending' : 'descending'}"` : ''}><button type="button">${t}</button></th>`;
  box.innerHTML = `<p>In provincia di ${esc(NOME_PROV[sigla] || sigla)} ci sono <b>${d.sedi.length} sedi</b> di <b>${n} organismi</b> iscritti al registro. Le tariffe le fissa ogni organismo: chiedile prima.${d.letto_il ? ` Registro letto il ${esc(new Date(d.letto_il).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }))}.` : ''}</p>
    <label for="filtro-org" class="etichetta">Cerca per Comune o nome</label>
    <input type="text" id="filtro-org" value="${esc(filtro)}" autocomplete="off" placeholder="es. ${esc(d.sedi[0].comune)}">
    <div class="tabella"><table id="tab-org"><thead><tr>${th('comune', 'Comune')}${th('nome', 'Organismo e indirizzo')}<th scope="col">Contatti</th></tr></thead><tbody>${righeOrganismi(d.sedi)}</tbody></table></div>`;
  $('#filtro-org', box).addEventListener('input', (ev) => { filtro = ev.target.value; $('#tab-org tbody', box).innerHTML = righeOrganismi(d.sedi); });
  $$('th button', box).forEach((b) => b.addEventListener('click', () => {
    const k = b.closest('th').dataset.k;
    ordine = { k, su: ordine.k === k ? !ordine.su : true };
    disegnaOrganismi(sigla);
  }));
}

function legaVai(box = document) { $$('[data-vai]', box).forEach((b) => { if (b.dataset.legato) return; b.dataset.legato = '1'; b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)); }); }

// ---------- esito ----------

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaVicini(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const conMediazione = v.passi.some((p) => p.id === 'mediazione');
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono === 'info' ? 'dato' : v.verdetto.tono)}">
      <div class="occhiello">${r.problema ? esc(NOME_CASO[r.problema]) : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${misura(v.misura)}
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Da sapere</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le scadenze</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 15 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}${s.fonte ? ` (${esc(s.fonte.titolo)})` : ''}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Liti con i vicini. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${v.passi.length ? `<section class="pannello" aria-labelledby="t-passi"><div class="occhiello">Cosa puoi fare</div><h2 id="t-passi">Passo per passo</h2><ol class="passi">${v.passi.map((p) => `<li${p.fatto ? ' class="fatto"' : ''}><b>${esc(p.titolo)}</b>${p.fatto ? ' <small>(fatto)</small>' : p.in_corso ? ' <small>(in corso)</small>' : p.prossimo ? ' <small>(il prossimo passo)</small>' : ''}. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${v.mediazione?.obbligatoria ? `<section class="pannello" aria-labelledby="t-med"><div class="occhiello">Mediazione e giudice</div><h2 id="t-med">${esc(MED[v.mediazione.obbligatoria])}</h2>
      <p>${esc(v.mediazione.testo)}</p>
      ${v.giudice?.chi ? `<p><b>${esc(GIUDICE[v.giudice.chi])}.</b> ${esc(v.giudice.testo)}</p>` : ''}
      ${conMediazione ? '<div id="organismi"></div>' : ''}</section>` : ''}
    ${pannelloDocumento(r, v)}
    ${v.legge.length ? `<section class="pannello" aria-labelledby="t-legge"><div class="occhiello">Le regole, con le misure</div><h2 id="t-legge">Cosa dice la legge</h2>
      <ul class="legge">${v.legge.map((l) => `<li><b>${fonte(l.fonte)}</b><span>${esc(l.testo)}</span></li>`).join('')}</ul></section>` : ''}
    ${v.rimandi.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="rimandi">${v.rimandi.map((x) => `<li><a href="${esc(x.href)}">${esc(x.testo)}</a></li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  legaVai($('#esito'));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
  if (conMediazione) disegnaOrganismi(r.provincia);
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
