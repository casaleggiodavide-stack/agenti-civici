// Interfaccia di «Sanità: i tuoi diritti». Tutto gira nel browser: le risposte,
// compresi i dati sanitari, restano su questo dispositivo e non entrano mai
// nell'indirizzo della pagina. Niente lettura da foto: i documenti sanitari non
// vengono passati a nessun assistente.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { caricaEnti, cerca } from '../../chiedo-gli-atti/src/enti.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaSanita, VERIFICATO, FONTI } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';

const ESEMPI = {
  cartella: { caso: 'cartella', chi: 'io', struttura: 'pubblica', documenti: 'cartella clinica del ricovero in ortopedia dal 3 al 10 ottobre 2026, con gli esami', formato: 'digitale', data_richiesta: '2026-11-20', ricevuto: 'no', ente: 'asl bari' },
  fse: { caso: 'fse', fse_cosa: 'delega', data_delega: '2026-11-28' },
  pediatra: { caso: 'medico', per_chi: 'figlio', data_nascita_figlio: '2012-06-10', condizione_cronica: true, ente: 'asl roma 1' },
  reclamo: { caso: 'reclamo', motivo_reclamo: 'comportamento', fatti_reclamo: 'Il 10 novembre, al pronto soccorso, ho atteso sette ore senza ricevere informazioni sullo stato di mio padre.', data_fatto: '2026-11-10', data_reclamo: '2026-11-12', risposta: 'no', regione: 'Toscana', ente: 'usl toscana centro' },
  dat: { caso: 'dat', dat_cosa: 'redigere', maggiorenne: true, modo_dat: 'comune', tr_rianimazione: 'fiduciario', tr_ventilazione: 'fiduciario', tr_nutrizione: 'rifiuto', tr_idratazione: 'fiduciario', tr_dialisi: 'non_indico' },
  estero: { caso: 'estero', estero_cosa: 'programmata', paese: 'Francia', ricovero_notte: false, cura_estero: 'visita specialistica ortopedica, ospedale di Lione', data_prestazione: '2026-11-03', importo_estero: 180 },
};

let indice = null;
const enti = async () => (indice ||= await caricaEnti());
const SANITARIE = ['L7', 'L8'];
const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'sanita-v1', alCambio: disegna });

// ---------- L'azienda sanitaria o l'ospedale (IndicePA) ----------

const box = document.createElement('div');
box.className = 'domanda cerca-ente';
box.id = 'd-ente';
box.innerHTML = `
  <label for="cerca-ente">Cerca l'ASL o l'ospedale</label>
  <input type="text" id="cerca-ente" placeholder="es. ASL Bari, ASST Santi Paolo e Carlo, Policlinico Umberto I" autocomplete="off" aria-controls="risultati-enti">
  <ul class="risultati-enti" id="risultati-enti" hidden></ul>
  <div id="ente-scelto"></div>`;
$('#s-struttura h2').after(box);

let attesa;
$('#cerca-ente').addEventListener('focus', () => { enti().catch(() => {}); });
$('#cerca-ente').addEventListener('input', (ev) => {
  clearTimeout(attesa);
  const q = ev.target.value;
  attesa = setTimeout(async () => {
    const lista = $('#risultati-enti');
    if (q.trim().length < 2) { lista.hidden = true; return; }
    lista.hidden = false;
    lista.innerHTML = '<li><button type="button" disabled>Carico l\'elenco delle aziende sanitarie…</button></li>';
    try {
      const idx = await enti();
      let trovati = cerca(idx, q, 40).filter((t) => SANITARIE.includes(t.cat));
      if (!trovati.length) trovati = cerca(idx, `azienda sanitaria ${q}`, 40).filter((t) => SANITARIE.includes(t.cat));
      trovati = trovati.slice(0, 8);
      lista.innerHTML = trovati.length
        ? trovati.map((t, i) => `<li><button type="button" data-ente="${i}">${esc(t.nome)}<small>${esc(`${t.comune || ''} (${t.prov || ''})`)}</small></button></li>`).join('')
        : '<li><button type="button" disabled>Nessuna azienda sanitaria pubblica trovata: prova con la sigla (ASL, ASP, ATS, ASST, USL) o con la città. Per una clinica privata scrivi nome e PEC qui sotto.</button></li>';
      $$('[data-ente]', lista).forEach((b) => b.addEventListener('click', () => {
        const t = trovati[Number(b.dataset.ente)];
        modulo.risposte.ente = { nome: t.nome, pec: t.pec, comune: t.comune, prov: t.prov };
        lista.hidden = true;
        $('#cerca-ente').value = '';
        modulo.aggiorna();
      }));
    } catch {
      lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco o scrivi la PEC a mano.</button></li>';
    }
  }, 150);
});

function disegnaEnte(e) {
  $('#ente-scelto').innerHTML = e
    ? `<div class="ente-scelto"><b>${esc(e.nome)}</b><span>${esc(`${e.comune || ''} (${e.prov || ''})`)}</span><span>PEC: ${esc(e.pec)}</span><span><button type="button" class="link" id="togli-ente">Cambia</button></span></div>`
    : '';
  $('#togli-ente')?.addEventListener('click', () => { delete modulo.risposte.ente; modulo.aggiorna(); $('#cerca-ente').focus(); });
}

// ---------- Esito ----------

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const TITOLI_DOC = {
  cartella: 'La richiesta della documentazione sanitaria', oscuramento: 'La richiesta di oscuramento', integrazione_fse: 'La richiesta di inserimento nel FSE',
  prolungamento: 'La richiesta di prolungamento del pediatra', reclamo: 'Il reclamo all\'URP', difensore: 'La segnalazione al difensore civico',
  autorizzazione: 'La domanda di autorizzazione preventiva', istanza_dg: 'L\'istanza al direttore generale', rimborso_estero: 'La domanda di rimborso',
  dat: 'Il modulo delle DAT', rifiuto: 'La dichiarazione di rifiuto o revoca',
};

function pannelloDocumento(r, v) {
  if (!v.documento) return '';
  const html = lettera(r, v);
  if (!html) return '';
  const d = destinatario(r, v);
  const tipo = v.documento.tipo;
  const titolo = tipo === 'cartella' && v.documento.sollecito ? 'Il sollecito per la documentazione sanitaria' : tipo === 'dat' && v.documento.revoca ? 'La revoca o modifica delle DAT' : TITOLI_DOC[tipo];
  const daStampare = tipo === 'dat' || tipo === 'rifiuto';
  const istruzioni = tipo === 'dat'
    ? 'Stampalo, completalo a mano, firmalo e consegnalo di persona al tuo Comune o al notaio. Non mandarlo per email.'
    : tipo === 'rifiuto'
      ? 'Stampala, firmala e consegnala al medico o al reparto, chiedendo che sia messa in cartella.'
      : `Mandala per PEC o raccomandata${d.pec ? ` a <b>${esc(d.pec)}</b>` : ''} e conserva la ricevuta.`;
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Il documento</div>
    <h2 id="t-doc">${esc(titolo)}, da completare</h2>
    <p style="margin:0 0 10px">${istruzioni} I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="stampa">Stampa o salva in PDF</button>
      <button type="button" class="btn" id="copia">Copia il testo</button>
      ${daStampare ? '' : `<a class="btn" href="${esc(mailto(d.pec || '', oggetto(r, v), testoDa(html)))}">Apri nel programma di posta</a>`}
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  disegnaEnte(r.ente);
  const v = valutaSanita(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    ${v.sobrio ? '<section class="pannello urgente"><p class="titolo">Se stai male adesso</p><p>Chiama il tuo medico o la guardia medica; nei casi gravi il <b>112</b> o il <b>118</b>. Queste regole possono aspettare.</p></section>' : ''}
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.caso ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${v.rimandi.length ? `<p class="azioni-doc">${v.rimandi.map((x) => `<a class="btn" href="${esc(altroStrumento(x.strumento))}">Apri ${esc(x.titolo)}</a>`).join(' ')}</p>` : ''}
    </section>
    ${v.voci.length ? `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
      <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>` : ''}
    ${v.scadenze.length ? `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2>
      <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti} giorni`}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Sanità: i tuoi diritti. Verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>` : ''}
    ${pannelloDocumento(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul>${FONTI.avvertenze.length ? `<p class="aiuto">${esc(FONTI.avvertenze[0])}</p>` : ''}</section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const { ente, ...es } = ESEMPI[b.dataset.esempio];
  const idx = ente ? await enti().catch(() => null) : null;
  const t = idx ? cerca(idx, ente, 20).find((x) => SANITARIE.includes(x.cat)) : null;
  modulo.imposta({ ...es, ente: t ? { nome: t.nome, pec: t.pec, comune: t.comune, prov: t.prov } : undefined }, { esempio: true });
}));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
