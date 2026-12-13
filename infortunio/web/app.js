// Interfaccia di «Infortunio sul lavoro e malattia professionale». Tutto gira nel browser:
// nomi, recapiti e dati di salute non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaInfortunio, fmtEur, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const ESEMPI = {
  magazzino: { tipo_evento: 'lavoro', chi: 'dipendente', data_evento: tra(-6), prognosi_giorni: 25, data_avviso: tra(-5), denuncia_fatta: 'non_so', fine_inabilita: tra(19), tipo_paga: 'mensile', paga_mensile: 1650, dinamica: 'Scendendo dalla scala del magazzino per prendere uno scatolone sono scivolato e ho battuto il polso destro.' },
  bici: { tipo_evento: 'itinere', chi: 'dipendente', mezzo: 'bici', deviazione: false, data_evento: tra(-30), prognosi_giorni: 40, data_avviso: tra(-29), denuncia_fatta: 'si', fine_inabilita: tra(10), tipo_paga: 'oraria', paga_oraria: 10.5, ore_settimanali: 30 },
  badante: { tipo_evento: 'lavoro', chi: 'domestico', data_evento: tra(-3), prognosi_giorni: 12, anzianita: '6m2a', fine_inabilita: tra(9), tipo_paga: 'mensile', paga_mensile: 1150, dinamica: 'Aiutando la signora ad alzarsi dal letto ho sentito un forte dolore alla schiena.' },
  rumore: { tipo_evento: 'malattia', chi: 'dipendente', tabellata: 'si', data_evento: tra(-8), data_avviso: tra(-6), decisione: 'attesa' },
  opposizione: { tipo_evento: 'lavoro', chi: 'dipendente', data_evento: tra(-200), prognosi_giorni: 30, fine_inabilita: tra(-120), tipo_paga: 'mensile', paga_mensile: 1900, decisione: 'postumi', grado: 4, grado_giusto: 8, data_decisione: tra(-20) },
  studente: { tipo_evento: 'itinere', chi: 'studente', scuola_lavoro: true, mezzo: 'privato', mezzo_necessario: true, deviazione: false, data_evento: tra(-2) },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'infortunio-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?.*$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
let letteraScelta = null;

function subito(v) {
  if (!v.subito?.length) return '';
  return `<section class="pannello"><details${v.verdetto?.tono === 'dato' ? ' open' : ''}><summary><b>Cosa fare subito</b></summary><ol class="subito">${v.subito.map((x) => `<li><b>${esc(x.titolo)}</b><span>${esc(x.testo)}</span></li>`).join('')}</ol></details></section>`;
}

function stima(v) {
  const s = v.stima;
  if (!s || s.niente || s.giornaliera === null) return '';
  const righe = [
    ['Retribuzione giornaliera stimata', `${fmtEur(s.giornaliera)}`, s.come],
    ['Giorni in cui non puoi lavorare', `${s.giorni}`, 'dal giorno dopo l\'evento all\'ultimo giorno indicato'],
    [`Carenza, ${s.carenza.giorni} giorni al ${s.carenza.percentuale}%`, fmtEur(s.carenza.euro), 'paga il datore (il giorno dell\'evento lo paga per intero)'],
    [`INAIL, ${s.inail60.giorni} giorni al 60%`, fmtEur(s.inail60.euro), 'dal quarto al novantesimo giorno'],
  ];
  if (s.inail75.giorni) righe.push([`INAIL, ${s.inail75.giorni} giorni al 75%`, fmtEur(s.inail75.euro), 'dal novantunesimo giorno']);
  return `<section class="pannello" aria-labelledby="t-stima"><div class="occhiello">Stima sulle cifre che hai indicato</div><h2 id="t-stima">L'indennità per i giorni a casa</h2>
    <table class="conti"><tbody>${righe.map(([a, b, c]) => `<tr><th scope="row">${esc(a)}<small>${esc(c)}</small></th><td>${esc(b)}</td></tr>`).join('')}
    <tr class="totale"><th scope="row">Totale stimato dall'INAIL</th><td>${esc(fmtEur(s.totaleInail))}</td></tr></tbody></table>
    <p class="nota">Importi lordi. ${s.nota ? esc(s.nota) + ' ' : ''}Il tuo contratto collettivo può prevedere un'integrazione del datore. La liquidazione esatta la fa l'INAIL.</p></section>`;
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
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Infortunio sul lavoro e malattia professionale»: verifica sempre le date.` }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function pannelloLettere(r, v) {
  if (!v.lettere.length) return '';
  if (!v.lettere.includes(letteraScelta)) letteraScelta = v.lettere.includes('opposizione') ? 'opposizione' : v.lettere[0];
  const html = lettera(letteraScelta, r, v);
  const d = destinatario(letteraScelta, r);
  const schede = `<div class="schede-lettere" role="tablist">${v.lettere.map((t) => `<button type="button" role="tab" aria-selected="${t === letteraScelta}" data-lettera="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>`;
  const come = letteraScelta === 'avviso'
    ? 'Consegnala a mano facendoti firmare una copia, oppure mandala con PEC o raccomandata con ricevuta di ritorno.'
    : letteraScelta === 'atti'
      ? 'Mandala con PEC alla sede INAIL del tuo domicilio (l\'INAIL ha anche un modulo e un servizio online). Se dopo 30 giorni non hai risposta, apri «Chiedo gli atti» per i passi successivi.'
      : 'Mandala con raccomandata con ricevuta di ritorno o con PEC alla sede INAIL del tuo domicilio, con il certificato medico. Un patronato può presentarla per te, gratis.';
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">Le lettere</div>
    <h2 id="t-doc">${esc(TITOLI[letteraScelta])}, pronta da firmare</h2>
    ${schede}
    <p style="margin:0 0 10px">${esc(come)} I campi gialli sono da completare.</p>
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
  const v = valutaInfortunio(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono === 'dato' ? 'neutro' : v.verdetto.tono)}">
      <div class="occhiello">${r.tipo_evento ? 'Cosa dicono le regole' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${subito(v)}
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
  contenitore: $('#foto'), strumento: 'Infortunio sul lavoro e malattia professionale', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'il certificato medico di infortunio o la lettera dell\'INAIL',
  note: 'Leggi solo date, giorni di prognosi, tipo di decisione dell\'INAIL e percentuale di danno. Non trascrivere nomi, codici fiscali, indirizzi, diagnosi o numeri di pratica.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
