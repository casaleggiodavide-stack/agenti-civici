// Interfaccia di «Malattia: visite fiscali e stipendio». Tutto gira nel browser:
// nomi, recapiti e dati di salute non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaMalattia, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI, COME } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  influenza: { tema: 'adesso', chi: 'privato', categoria: 'operaio', contratto: 'indeterminato', data_inizio: tra(-1), certificato_tipo: 'telematico', data_certificato: tra(-1), fine_prognosi: tra(8), esenzione: 'nessuna', paga_mensile: 1650, mensilita: '13', giorni_anno: 4, integrazione: 100 },
  visita: { tema: 'visita', chi: 'privato', categoria: 'impiegato', contratto: 'indeterminato', data_inizio: tra(-6), fine_prognosi: tra(9), esenzione: 'nessuna', assenze: '1', data_visita: tra(-1), motivo: 'medica', prova: true, data_ambulatorio: tra(2), paga_mensile: 1800, mensilita: '14', spiegazione: 'Alle 10.40 ero al pronto soccorso, come risulta dal verbale allegato.' },
  comporto: { tema: 'comporto', chi: 'privato', categoria: 'impiegato', data_inizio: tra(-92), fine_prognosi: tra(20), comporto_limite: 180, comporto_finestra: 'mobile', comporto_fatti: 60, contratto_nome: 'CCNL Terziario' },
  terapie: { tema: 'grave', chi: 'privato', categoria: 'impiegato', contratto: 'indeterminato', malattia_tipo: 'oncologica', invalidita: 80, esenzione: 'salvavita', certificato_tipo: 'telematico', data_inizio: tra(-40), fine_prognosi: tra(30), paga_mensile: 1900, mensilita: '13' },
  statale: { tema: 'adesso', chi: 'pubblico', data_inizio: tra(-2), certificato_tipo: 'telematico', data_certificato: tra(-2), fine_prognosi: tra(11), esenzione: 'nessuna', accessorio_mese: 180 },
  colf: { tema: 'adesso', chi: 'domestico', anzianita: '6m2a', data_inizio: tra(-1), certificato_tipo: 'cartaceo', data_certificato: tra(0), fine_prognosi: tra(12), paga_mensile: 1200 },
  figlio: { tema: 'figlio', chi: 'privato', figlio_eta: 6 },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'malattia-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-nd', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?.*$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
let letteraScelta = null;

function subito(v) {
  if (!v.subito.length) return '';
  return `<section class="pannello"><details open><summary><b>Cosa fare oggi</b></summary><ol class="subito">${v.subito.map((x) => `<li><b>${esc(x.titolo)}</b><span>${esc(x.testo)}</span></li>`).join('')}</ol></details></section>`;
}

function fasce(v) {
  const r = v.reperibilita;
  if (!r) return '';
  const no = r.obbligo === 'no';
  return `<section class="pannello" aria-labelledby="t-fasce"><div class="occhiello">Visite fiscali</div><h2 id="t-fasce">${no ? 'Non devi rispettare gli orari' : 'Quando devi essere in casa'}</h2>
    ${no ? '' : '<ul class="fasce"><li>10–12<small>mattina</small></li><li>17–19<small>pomeriggio</small></li></ul>'}
    <p class="nota">${no ? '' : 'Tutti i giorni del certificato, anche sabato, domenica e festivi. '}${esc(r.motivo)}</p></section>`;
}

function stima(v) {
  const s = v.stima;
  if (!s || (!s.righe.length && !s.note.length)) return '';
  return `<section class="pannello" aria-labelledby="t-stima"><div class="occhiello">Stima sulle cifre che hai indicato</div><h2 id="t-stima">${esc(s.titolo)}</h2>
    <table class="conti"><tbody>${s.righe.map(([a, b, c]) => `<tr><th scope="row">${esc(a)}${c ? `<small>${esc(c)}</small>` : ''}</th><td>${esc(b)}</td></tr>`).join('')}
    ${s.totale ? `<tr class="totale"><th scope="row">${esc(s.totale[0])}</th><td>${esc(s.totale[1])}</td></tr>` : ''}</tbody></table>
    ${s.note.map((n) => `<p class="nota">${esc(n)}</p>`).join('')}</section>`;
}

function barra(v) {
  const c = v.comporto;
  if (!c?.limite) return '';
  const p = (n) => `${Math.min(100, Math.max(0, (n / c.limite) * 100)).toFixed(1)}%`;
  const prima = Math.max(0, c.fatti - c.esclusi), ora = c.usati - prima;
  return `<section class="pannello" aria-labelledby="t-comp"><div class="occhiello">Il conto del comporto</div><h2 id="t-comp">${c.usati.toLocaleString('it-IT')} giorni su ${c.limite.toLocaleString('it-IT')}</h2>
    <div class="barra-comporto" role="img" aria-label="${c.usati} giorni usati su ${c.limite}, ne restano ${Math.max(0, c.residui)}"><span class="prima" style="width:${p(prima)}"></span><span class="ora" style="width:${p(ora)}"></span></div>
    <p class="legenda"><span class="l-prima">Prima: ${prima}</span><span class="l-ora">Questa malattia, a oggi: ${ora}</span><span>Restano: ${Math.max(0, c.residui)}</span></p>
    <p class="nota">Limite: ${esc(c.come)}. Il conto vero è quello del contratto: chiedilo per iscritto al datore.</p></section>`;
}

function voci(v) {
  if (!v.voci.length) return '';
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Il nostro controllo</div><h2 id="t-voci">Cosa dicono le regole</h2>
    <ul class="controlli">${v.voci.map((m) => { const [c, s] = SEGNI[m.esito] || SEGNI.dato; return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`; }).join('')}</ul></section>`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 && s.tipo !== 'info' ? 'vicina' : ''}">
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : s.giorniMancanti === 1 ? 'domani' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Malattia: visite fiscali e stipendio»: verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function pannelloLettere(r, v) {
  if (!v.lettere.length) return '';
  if (!v.lettere.includes(letteraScelta)) letteraScelta = v.lettere[0];
  const html = lettera(letteraScelta, r);
  const d = destinatario(letteraScelta, r);
  const schede = v.lettere.length > 1 ? `<div class="schede-lettere" role="tablist">${v.lettere.map((t) => `<button type="button" role="tab" aria-selected="${t === letteraScelta}" data-lettera="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>` : '';
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Le lettere</div>
    <h2 id="t-doc">${esc(TITOLI[letteraScelta])}, pronta da firmare</h2>
    ${schede}
    <p style="margin:0 0 10px">${esc(COME[letteraScelta])} I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(d.recapito || '', oggetto(letteraScelta, r), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaMalattia(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const tono = { dato: 'neutro', info: 'neutro' }[v.verdetto.tono] || v.verdetto.tono;
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(tono)}">
      <div class="occhiello">${r.tema && r.chi ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${subito(v)}
    ${barra(v)}
    ${fasce(v)}
    ${stima(v)}
    ${scadenze(v)}
    ${voci(v)}
    ${pannelloLettere(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${v.rimandi.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="rimandi">${v.rimandi.map((x) => `<li><a href="${esc(x.href)}">${esc(x.testo)}</a></li>`).join('')}</ul></section>` : ''}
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
  contenitore: $('#foto'), strumento: 'Malattia: visite fiscali e stipendio', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi' && d.sezione !== 'grave'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'l\'attestato di malattia o l\'avviso della visita fiscale',
  note: 'Leggi solo date, tipo di certificato e appuntamento in ambulatorio. Non trascrivere nomi, codici fiscali, indirizzi, diagnosi o numeri di protocollo.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
