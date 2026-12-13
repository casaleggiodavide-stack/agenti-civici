// Interfaccia di «Denuncia e querela». Tutto gira nel browser: nomi, racconto dei fatti e recapiti non
// lasciano il dispositivo e non entrano mai nell'indirizzo della pagina. Quando il fatto riguarda violenza
// o stalking le risposte non vengono salvate nemmeno nel browser: si cancellano a ogni modifica.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda, archivio } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaDenuncia, contestoViolenza, VERIFICATO } from '../src/regole.js';
import { traccia, oggetto, TITOLI } from '../src/documento.js';

const CHIAVE = 'denuncia-v1';
const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  auto: { fatto: 'danneggiamento', danno_cosa: 'strada', danno_violenza: false, data_conoscenza: tra(-5), persona: 'adulto', autore: 'ignoto', presentata: false },
  truffa: { fatto: 'truffa', truffa_tipo: 'raggiro', truffa_pericolo: false, truffa_debolezza: false, data_conoscenza: tra(-20), persona: 'adulto', autore: 'sconosciuto', presentata: false },
  borseggio: { fatto: 'furto', furto_modo: 'borseggio', data_conoscenza: tra(-2), persona: 'adulto', autore: 'ignoto', presentata: false },
  diffamazione: { fatto: 'diffamazione', diffamazione_tipo: 'altri', data_conoscenza: tra(-75), persona: 'adulto', autore: 'conoscente', presentata: false },
  aggressione: { fatto: 'aggressione', ferite: 'lievi', aggressione_armi: false, sanitario: false, data_conoscenza: tra(-3), persona: 'adulto', autore: 'sconosciuto', presentata: false },
  stalking: { fatto: 'stalking', minacce_gravi: false, data_conoscenza: tra(-1), persona: 'adulto', autore: 'partner', ammonito: false, pericolo: false, presentata: false },
};

const memoria = archivio(CHIAVE);
// Se per qualunque motivo è rimasto salvato un caso di violenza, si cancella prima di tutto.
if (contestoViolenza(memoria.leggi({}))) memoria.cancella();

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: CHIAVE, alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?.*$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;

function protezione(v) {
  if (!v.protezione) return '';
  return `<section class="pannello protezione" aria-labelledby="t-prot">
    <div class="occhiello">Violenza e stalking</div>
    <h2 id="t-prot">${v.protezione.pericolo ? 'Se sei in pericolo adesso, chiama il 112' : 'Chi chiamare e quali protezioni puoi chiedere'}</h2>
    <div class="numeri">
      <a href="tel:112"><b>112</b><span>Emergenza, gratuito, anche senza credito</span></a>
      <a href="tel:1522"><b>1522</b><span>Antiviolenza e antistalking: gratuito, 24 ore su 24, anonimo</span></a>
    </div>
    <p style="margin:0">Puoi anche scrivere in chat a un'operatrice del 1522 su <a href="https://www.1522.eu/" target="_blank" rel="noopener noreferrer">1522.eu</a> o con la sua app.</p>
    <ul class="passi-protezione">${v.protezione.passi.slice(2).map((p) => `<li><b>${esc(p.titolo)}</b><span>${esc(p.testo)}${p.fonte ? ` <small>${fonte(p.fonte)}</small>` : ''}</span></li>`).join('')}</ul>
    <div class="tracce">
      <b>Questa pagina non salva le tue risposte.</b> Per non lasciare tracce:
      <ul>
        <li>usa una finestra di navigazione privata (in incognito), soprattutto se il telefono o il computer è condiviso o controllato da qualcuno;</li>
        <li>se non l'hai fatto, cancella dalla cronologia del browser questa pagina e le ricerche che hai fatto;</li>
        <li>il pulsante <b>Esci subito</b>, in basso a destra, apre una pagina del meteo al posto di questa, ma la visita resta nella cronologia;</li>
        <li>se stampi o scarichi la querela, non lasciarla dove può trovarla chi ti fa del male.</li>
      </ul>
    </div>
  </section>`;
}

function voci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">D'ufficio o a querela</h2>
    <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 10 && s.tipo !== 'info' ? 'vicina' : ''}">
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.gia ? 'già possibile' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta || s.gia || v.violenza ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Denuncia e querela»: verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

const lista = (titolo, occhiello, voci, ordinata = false) => (voci.length ? `<section class="pannello"><div class="occhiello">${esc(occhiello)}</div><h2>${esc(titolo)}</h2><${ordinata ? 'ol' : 'ul'} class="passi">${voci.map((p) => (typeof p === 'string' ? `<li>${esc(p)}</li>` : `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}${p.link ? ` <a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Vai al sito</a>` : ''}</li>`)).join('')}</${ordinata ? 'ol' : 'ul'}></section>` : '');

function pannelloDocumento(r, v) {
  if (!v.documento) return '';
  const html = traccia(r, v);
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Da completare, firmare e depositare</div>
    <h2 id="t-doc">${esc(TITOLI[v.documento.tipo])}</h2>
    <p style="margin:0 0 10px">Portala in una Stazione dei Carabinieri, in Questura o in Procura, con un documento d'identità, e fatti dare copia con la data. Puoi anche presentarla a voce: il verbale lo scrivono loro. I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      ${v.violenza ? '' : `<a class="btn" href="${esc(mailto('', oggetto(r, v), testoDa(html)))}">Apri nel programma di posta</a>`}
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaDenuncia(r);
  // Violenza e stalking: niente resta salvato nel browser.
  if (v.violenza) memoria.cancella();
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    ${protezione(v)}
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono === 'dato' ? 'neutro' : v.verdetto.tono)}">
      <div class="occhiello">${r.fatto ? esc(v.reato ? `${v.reato.nome}, ${v.reato.articolo}` : v.etichetta) : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${scadenze(v)}
    ${voci(v)}
    ${lista('Dove presentarla', 'Gratis, senza avvocato', v.dove)}
    ${lista('Cosa scrivere', 'La querela in pratica', v.scrivere, true)}
    ${pannelloDocumento(r, v)}
    ${v.prove.length ? `<section class="pannello"><div class="occhiello">Da fare subito</div><h2>Le prove da conservare</h2><ul class="elenco-prove">${v.prove.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    ${lista('I tuoi diritti', 'Persona offesa', v.diritti)}
    ${lista('Dopo la querela', 'Archiviazione, parte civile, remissione', v.dopo)}
    ${v.collegamenti.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${v.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento))}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

// «Esci subito»: cancella le risposte e sostituisce questa pagina con una neutra, senza lasciarla nella cronologia della scheda.
$('#esci-subito').addEventListener('click', (ev) => {
  ev.preventDefault();
  memoria.cancella();
  try { sessionStorage.removeItem('polpo-passaggio-v1'); } catch { /* niente */ }
  $('#esito').innerHTML = '';
  $('#questionario').innerHTML = '';
  location.replace(ev.currentTarget.href);
});

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
