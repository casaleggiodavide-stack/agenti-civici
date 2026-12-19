// Interfaccia di «SPID, CIE e PEC: quale mi serve». Tutto gira nel browser: nomi, codice fiscale e
// recapiti non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, eur, copia, stampa, mailto, testoDa } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaIdentita, tabellaGestori, ordinaGestori, CESSATI, VERIFICATO, dataBreve } from '../src/regole.js';
import { lettera, oggetto, TITOLI, DESTINATARI, INDIRIZZO } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  cie: { obiettivo: 'servizi', dove: 'italia', cie: true, spid: false, telefono: 'semplice', lettore: false },
  canone: { obiettivo: 'paga', gestore: 'poste', dove: 'italia', cie: true, telefono: 'nfc', eta: 58 },
  madre: { obiettivo: 'aiutare', eta_aiutato: 82, ha_identita: false, si_muove: false },
  clonato: { obiettivo: 'clonato', clonato_cosa: 'attivato', gestore: 'non_so', data_sospensione: tra(-4) },
  puk: { obiettivo: 'codici', perso: 'puk', contatti: true, telefono: 'nfc' },
  inad: { obiettivo: 'comunicare', scopo_pec: 'sempre', controllo_pec: false },
  ufficio: { obiettivo: 'rifiuto', ente_tipo: 'pa', accetta: 'solo_spid' },
};

let ordine = { col: 'nome', giu: false };
let scelta = null;
let sceltaPer = null;
let ultimo = null;

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;

function strumenti(e) {
  if (!e.strumenti.length) return '';
  return `<section class="pannello" aria-labelledby="t-str"><div class="occhiello">Le strade, una per una</div><h2 id="t-str">Cosa usare e come</h2>
    <ul class="controlli">${e.strumenti.map((s) => {
      const [c, g] = SEGNI[s.esito] || SEGNI.dato;
      return `<li class="${c}"><span class="segno" aria-hidden="true">${g}</span><div><b>${esc(s.nome)}</b><p class="cosa-vale">${esc(s.testo)}</p>${s.passi.length ? `<ul class="passi">${s.passi.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div></li>`;
    }).join('')}</ul></section>`;
}

const manca = (s) => (s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : s.giorniMancanti === 1 ? 'domani' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`);
function scadenze(e) {
  if (!e.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai scritto</div><h2 id="t-scad">Le date</h2>
    <ul class="scadenze">${e.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 10 ? 'vicina' : ''}">
      <span class="quando">${esc(data(s.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }))}<small>${esc(manca(s))}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: s.testo }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

const COLONNE = [['nome', 'Gestore'], ['canone_mio', 'Canone l\'anno', true], ['livelli', 'Livello', true], ['area', 'Dove si attiva'], ['riconoscimento', 'Farsi riconoscere']];
const cifra = (g) => (g.canone_mio === null ? 'non letto' : g.canone_mio === 0 ? 'gratis' : eur(g.canone_mio));
function gestori(e, r) {
  if (!e.gestori) return '';
  const righe = ordinaGestori(tabellaGestori(r), ordine.col, ordine.giu);
  return `<section class="pannello" aria-labelledby="t-gest"><div class="occhiello">Elenco AgID, senza preferenze</div><h2 id="t-gest">I gestori SPID a confronto</h2>
    <p>Canone dal secondo anno, IVA compresa, letto sulle pagine dei gestori il ${esc(dataBreve(VERIFICATO))}. I prezzi cambiano: controlla sul sito del gestore prima di attivare.</p>
    <div class="scorri" tabindex="0" role="region" aria-labelledby="t-gest"><table class="tab-gestori">
      <thead><tr>${COLONNE.map(([k, n, num]) => `<th scope="col"${num ? ' class="num"' : ''} aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(n)}</button></th>`).join('')}</tr></thead>
      <tbody>${righe.map((g) => `<tr${g.mio ? ' class="mio"' : ''}><th scope="row"><a href="${esc(g.pagina)}" target="_blank" rel="noopener">${esc(g.nome)}</a>${g.mio ? '<small>il tuo</small>' : ''}</th>
        <td class="num"><b>${esc(cifra(g))}</b><small>${esc(g.canone_testo)}</small></td><td class="num">${g.livelli}</td><td>${esc(g.area)}</td><td class="lungo">${esc(g.riconoscimento)}${g.sms ? '' : ' Nell\'elenco ufficiale non risultano codici via SMS.'}${g.nota ? `<small>${esc(g.nota)}</small>` : ''}</td></tr>`).join('')}</tbody>
    </table></div>
    <p class="nota-fonti">Non più attivi: ${CESSATI.map((c) => `${esc(c.nome)} (dal ${esc(dataBreve(c.dal))})`).join(', ')}. Livello: il più alto indicato da <a href="https://www.spid.gov.it/cos-e-spid/come-scegliere-tra-gli-idp/" target="_blank" rel="noopener">spid.gov.it</a>.</p></section>`;
}

function pannelloLettera(e, r) {
  if (!e.lettere.length) return '';
  // Cambiato il problema, si riparte dalla lettera principale.
  if (sceltaPer !== e.obiettivo || !e.lettere.includes(scelta)) { scelta = e.lettere[0]; sceltaPer = e.obiettivo; }
  const html = lettera(scelta, r);
  return `<section class="pannello" aria-labelledby="t-doc"><div class="occhiello">Da completare e firmare</div><h2 id="t-doc">${esc(TITOLI[scelta])}</h2>
    ${e.lettere.length > 1 ? `<div class="quale-lettera" role="group" aria-label="Scegli la lettera">${e.lettere.map((l) => `<button type="button" class="btn" data-lettera="${l}" aria-pressed="${l === scelta}">${esc(TITOLI[l])}</button>`).join('')}</div>` : ''}
    <p>${esc(DESTINATARI[scelta])} I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc"><button type="button" class="btn btn-primario" id="copia">Copia il testo</button><button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(INDIRIZZO[scelta] || '', oggetto(scelta, r), testoDa(html)))}">Apri nel programma di posta</a><span class="esito-copia" id="esito-copia" role="status"></span></div></section>`;
}

const elenco = (titolo, occhiello, voci, tag = 'ul') => (voci.length ? `<section class="pannello"><div class="occhiello">${esc(occhiello)}</div><h2>${esc(titolo)}</h2><${tag} class="passi">${voci.map((p) => `<li>${esc(p)}</li>`).join('')}</${tag}></section>` : '');

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const e = valutaIdentita(r);
  ultimo = { r, stato };
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(e.verdetto.tono === 'dato' ? 'neutro' : e.verdetto.tono)}">
      <div class="occhiello">${esc(e.subito ? 'Da fare adesso' : e.etichetta || 'Inizia da qui')}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p><p>${esc(e.verdetto.testo)}</p>
      ${e.subito && r.clonato_cosa === 'cie' ? '<p><a class="btn btn-primario" href="tel:800098558">Chiama 800 098558</a></p>' : ''}
    </section>
    ${elenco('Cosa fare, in ordine', e.subito ? 'Oggi' : 'Passo per passo', e.passi, 'ol')}
    ${scadenze(e)}
    ${strumenti(e)}
    ${pannelloLettera(e, r)}
    ${gestori(e, r)}
    ${elenco('Da sapere', 'Prima di decidere', e.avvisi)}
    ${e.collegamenti.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${e.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento))}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>` : ''}
    ${e.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, lette il ${esc(dataBreve(VERIFICATO))}</div><ul class="fonti">${e.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-lettera]').forEach((b) => b.addEventListener('click', () => {
    scelta = b.dataset.lettera;
    disegna(ultimo.r, ultimo.stato);
    $(`[data-lettera="${scelta}"]`)?.focus({ preventScroll: true });
  }));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine = { col: k, giu: ordine.col === k ? !ordine.giu : false };
    const x = $('.scorri')?.scrollLeft || 0;
    disegna(ultimo.r, ultimo.stato);
    if ($('.scorri')) $('.scorri').scrollLeft = x;
    $(`[data-ordina="${k}"]`)?.focus({ preventScroll: true });
  }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'identita-digitale-v1', alCambio: disegna });
$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
