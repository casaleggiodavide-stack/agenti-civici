// Interfaccia di «Incidente stradale e assicurazione». Tutto gira nel browser:
// nomi, targhe e recapiti non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaIncidente, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  tamponamento: { data_incidente: tra(-1), dove: 'italia', ruolo: 'conducente', altro_veicolo: 'assicurato', due_veicoli: true, colpa: 'altro', cai: 'entrambi', testimoni: false, polizia: false, danni: 'cose', importo_richiesto: 1850, denuncia_fatta: false, dinamica: 'Ero fermo al semaforo rosso quando sono stato tamponato dall\'altro veicolo.' },
  frusta: { data_incidente: tra(-150), dove: 'italia', ruolo: 'conducente', altro_veicolo: 'assicurato', due_veicoli: true, colpa: 'altro', cai: 'uno', testimoni: true, polizia: true, danni: 'lievi', importo_richiesto: 4200, denuncia_fatta: true, data_richiesta: tra(-100), risposta: 'nessuna' },
  offerta: { data_incidente: tra(-120), dove: 'italia', ruolo: 'conducente', altro_veicolo: 'assicurato', due_veicoli: true, colpa: 'altro', cai: 'entrambi', testimoni: false, polizia: false, danni: 'cose', importo_richiesto: 3400, denuncia_fatta: true, data_richiesta: tra(-90), risposta: 'offerta', importo_offerto: 1900, offerta_accettata: 'no', data_reclamo: tra(-60), risposta_reclamo: 'insoddisfacente' },
  pirata: { data_incidente: tra(-20), dove: 'italia', ruolo: 'pedone', altro_veicolo: 'non_identificato', testimoni: true, polizia: true, danni: 'lievi' },
  straniera: { data_incidente: tra(-10), dove: 'italia', ruolo: 'conducente', altro_veicolo: 'estero', colpa: 'altro', cai: 'entrambi', testimoni: false, polizia: false, danni: 'cose', importo_richiesto: 2300, denuncia_fatta: true },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'incidente-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?.*$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
let letteraScelta = null;

function subito(v) {
  if (!v.subito) return '';
  const p = v.subito.passi;
  const corpo = `<ol class="subito">${p.map((x) => `<li><b>${esc(x.titolo)}</b><span>${esc(x.testo)}${x.fonte ? ` <small>${fonte(x.fonte)}</small>` : ''}</span></li>`).join('')}</ol>`;
  if (v.subito.inEvidenza) return `<section class="pannello attenzione" aria-labelledby="t-subito"><div class="occhiello">Nelle prime ore e nei primi giorni</div><h2 id="t-subito">Cosa fare subito</h2>${corpo}</section>`;
  return `<section class="pannello"><details><summary><b>Cosa fare subito dopo un incidente</b></summary>${corpo}</details></section>`;
}

function procedura(v) {
  const p = v.procedura;
  if (!p || !p.destinatario) return '';
  return `<section class="pannello procedura" aria-labelledby="t-proc"><div class="occhiello">A chi chiedere il risarcimento</div><h2 id="t-proc">${esc(p.titolo)}</h2>
    <p>${esc(p.testo)}</p></section>`;
}

function voci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa abbiamo verificato</h2>
    <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 && s.tipo !== 'info' ? 'vicina' : ''}">
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.gia ? 'già possibile' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta || s.gia ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Incidente stradale e assicurazione»: verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function pannelloLettere(r, v) {
  if (!v.lettere.length) return '';
  if (!v.lettere.includes(letteraScelta)) letteraScelta = v.lettere[0];
  const html = lettera(letteraScelta, r, v);
  const d = destinatario(letteraScelta, r, v);
  const email = (d.recapito || '').match(/[\w.+-]+@[\w.-]+/)?.[0] || '';
  const schede = v.lettere.length > 1 ? `<div class="schede-lettere" role="tablist">${v.lettere.map((t) => `<button type="button" role="tab" aria-selected="${t === letteraScelta}" data-lettera="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>` : '';
  const come = letteraScelta === 'ivass'
    ? 'Mandala con PEC a tutela.consumatore@pec.ivass.it (solo da una casella PEC), con email a email@ivass.it o per posta. Allega il reclamo all\'assicurazione e la risposta, non i documenti medici.'
    : 'Mandala con raccomandata con ricevuta di ritorno o con PEC e conserva la ricevuta: la data in cui arriva fa partire i termini.';
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Le lettere</div>
    <h2 id="t-doc">${esc(TITOLI[letteraScelta])}, pronta da firmare</h2>
    ${schede}
    <p style="margin:0 0 10px">${esc(come)} I campi gialli sono da completare.</p>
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
  const v = valutaIncidente(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    ${v.subito?.inEvidenza ? subito(v) : ''}
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono === 'dato' ? 'neutro' : v.verdetto.tono)}">
      <div class="occhiello">${r.ruolo ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${v.avvocato ? '<section class="pannello attenzione"><p style="margin:0">Con ferite gravi o un decesso fatti assistere da un avvocato o da un\'associazione di vittime della strada o di consumatori. Qui trovi i termini e la prima lettera, non un parere.</p></section>' : ''}
    ${procedura(v)}
    ${scadenze(v)}
    ${voci(v)}
    ${pannelloLettere(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${v.subito?.inEvidenza ? '' : subito(v)}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-lettera]').forEach((b) => b.addEventListener('click', () => { letteraScelta = b.dataset.lettera; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'Incidente stradale e assicurazione', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la constatazione amichevole (modulo CAI), la lettera dell\'assicurazione o la ricevuta della raccomandata',
  note: 'Leggi solo date, tipo di danni, se ci sono firme di entrambi i conducenti, importi offerti o richiesti. Non trascrivere nomi, targhe, indirizzi, codici fiscali o numeri di polizza.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
