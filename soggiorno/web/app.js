// Interfaccia di «Permesso di soggiorno e cittadinanza». Tutto gira nel browser:
// nomi, indirizzi e numeri di pratica non lasciano il dispositivo.

import { $, $$, esc, eur, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso, aggiungiGiorni, oggi } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { leggiAncora } from '../src/comune/schede.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaSoggiorno, VERIFICATO, FONTI, prefetturaDi } from '../src/regole.js';
import { lettera, oggetto, destinatario, TITOLI } from '../src/documento.js';

const tra = (n) => iso(aggiungiGiorni(oggi(), n));
const anniFa = (n, g = 0) => tra(-Math.round(n * 365.25) - g);
const ESEMPI = {
  rinnovo: { origine: 'extra_ue', eta: 38, titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino2', scadenza: tra(110), inizio_permesso: anniFa(3), inizio_residenza: anniFa(3), assenze: false, ricongiungere: 0, reddito: 21000, italiano: 'no', pratica: 'nessuna', provincia: 'BS' },
  scaduto: { origine: 'extra_ue', eta: 29, titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino1', scadenza: tra(-25), inizio_permesso: anniFa(2), inizio_residenza: anniFa(2), ricongiungere: 0, reddito: 14000, italiano: 'a2', pratica: 'nessuna', provincia: 'MI' },
  ricevuta: { origine: 'extra_ue', eta: 44, titolo: 'ricevuta', motivo: 'famiglia', durata: 'fino2', scadenza: tra(-60), data_ricevuta: tra(-120), inizio_permesso: anniFa(4), inizio_residenza: anniFa(4), ricongiungere: 0, reddito: 16000, italiano: 'a2', pratica: 'rinnovo', data_domanda: tra(-120), provincia: 'RM' },
  lungo: { origine: 'extra_ue', eta: 41, titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino2', scadenza: tra(200), inizio_permesso: anniFa(6), inizio_residenza: anniFa(6), assenze: false, ricongiungere: 2, ricong_sotto14: 1, ricong_adulti: true, genitore_65: false, reddito: 19500, alloggio: 'si', italiano: 'a2', pratica: 'nessuna', provincia: 'TO' },
  cittadinanza: { origine: 'extra_ue', eta: 47, titolo: 'lungo', inizio_permesso: anniFa(11), inizio_residenza: anniFa(10, -40), ricongiungere: 0, reddito: 24000, coniuge_carico: true, figli_carico: 2, italiano: 'b1', pratica: 'nessuna', provincia: 'BO' },
  matrimonio: { origine: 'extra_ue', eta: 33, titolo: 'permesso', motivo: 'famiglia', durata: 'fino2', scadenza: tra(300), inizio_permesso: anniFa(3), inizio_residenza: anniFa(3), sposato_italiano: true, data_matrimonio: anniFa(3, 20), coniuge_naturalizzato: false, figli_coppia: true, ricongiungere: 0, reddito: 30000, italiano: 'b1', pratica: 'nessuna', provincia: 'FI' },
  ferma: { origine: 'extra_ue', eta: 52, titolo: 'lungo', inizio_permesso: anniFa(15), inizio_residenza: anniFa(14), ricongiungere: 0, reddito: 26000, italiano: 'b1', pratica: 'cittadinanza_residenza', data_domanda: anniFa(3, 30), provincia: 'NA' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'soggiorno-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-nd', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => (f ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>` : '');
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const breve = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let letteraScelta = null;

function controlli(lista) {
  return `<ul class="controlli">${lista.map((m) => {
    const [c, s] = SEGNI[m.esito] || SEGNI.dato;
    return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${m.fonte ? ` ${fonte(m.fonte)}.` : ''}${m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${m.dato}">Rispondi: ${esc(NOMI[m.dato])}</button>` : ''}</small></div></li>`;
  }).join('')}</ul>`;
}

function costi(c, titolo = 'Quanto costa') {
  if (!c) return '';
  return `<h3 class="sottotitolo">${esc(titolo)}</h3><div class="tabella"><table class="costi"><tbody>
    ${c.voci.map((v) => `<tr><th scope="row">${esc(v.voce)}</th><td class="num">${eur(v.importo)}</td></tr>`).join('')}
    <tr class="totale"><th scope="row">Totale</th><td class="num"><b>${eur(c.totale)}</b></td></tr></tbody></table></div>
    ${c.manca ? `<p class="nota">${esc(c.manca)}</p>` : ''}`;
}

const elenco = (l) => `<ul class="passi">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const ordinato = (l) => `<ol class="passi">${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;

function scadenze(v) {
  if (!v.scadenze.length) return '';
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle tue date</div><h2 id="t-scad">Le date che contano</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 15 ? 'vicina' : ''}">
      <span class="quando">${esc(breve(s.data))}<small>${s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : `tra ${s.giorniMancanti.toLocaleString('it-IT')} giorni`}</small></span>
      <span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}${s.fonte ? ` <small>${fonte(s.fonte)}</small>` : ''}</span>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con «Permesso di soggiorno e cittadinanza»: controlla le date con la Questura, la Prefettura o un patronato.`, anticipo: s.id === 'rinnovo' ? 30 : 15 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function permesso(v) {
  const p = v.rinnovo;
  if (!p) return '';
  return `<section class="pannello" aria-labelledby="t-perm"><div class="occhiello">Il tuo permesso</div><h2 id="t-perm">${esc(p.titolo)}</h2>
    <p>${esc(p.testo)}</p>
    ${costi(p.costi)}
    <h3 class="sottotitolo">Come fare</h3>${ordinato(p.come)}
    <h3 class="sottotitolo">I documenti</h3>${elenco(p.documenti)}
    <p class="nota">Il kit è gratuito. Nessuno può farti pagare per «velocizzare» la pratica. ${fonte(FONTI.kit_postale)}.</p>
  </section>`;
}

function ricevuta(v) {
  if (!v.ricevuta) return '';
  return `<section class="pannello" aria-labelledby="t-ric"><div class="occhiello">In attesa del permesso</div><h2 id="t-ric">Cosa puoi fare con la ricevuta</h2>
    <ul class="strade">${v.ricevuta.map((x) => `<li><b>${esc(x.titolo)}</b><span>${esc(x.testo)}</span><small>${fonte(x.fonte)}</small></li>`).join('')}</ul></section>`;
}

function lungoPeriodo(v) {
  const l = v.lungo;
  if (!l) return '';
  return `<section class="pannello" aria-labelledby="t-lungo"><div class="occhiello">Il permesso che non scade ogni anno</div><h2 id="t-lungo">Permesso UE di lungo periodo</h2>
    <p>${esc(l.testo)}${l.quando && l.stato !== 'si' ? ` Requisito degli anni: dal ${esc(lungo(l.quando))}.` : ''}</p>
    ${controlli(l.requisiti)}
    ${costi(l.costi)}
    <h3 class="sottotitolo">I documenti</h3><p class="nota" style="margin-top:0">${esc(l.documenti)}</p>
    <h3 class="sottotitolo">Dopo</h3>${elenco(l.dopo)}
  </section>`;
}

function ricongiungimento(v) {
  const g = v.ricongiungimento;
  if (!g) return '';
  return `<section class="pannello" aria-labelledby="t-ric2"><div class="occhiello">Far venire la famiglia</div><h2 id="t-ric2">Ricongiungimento familiare</h2>
    <p>${esc(g.testo)}</p>
    ${controlli(g.requisiti)}
    <h3 class="sottotitolo">Il reddito minimo nel 2026</h3>
    <div class="tabella"><table><thead><tr><th scope="col">Familiari da far venire</th><th scope="col" class="num">Reddito minimo all'anno</th><th scope="col" class="num">Con due o più figli sotto i 14 anni</th></tr></thead>
    <tbody>${g.tabella.map((t) => `<tr><th scope="row">${t.familiari}</th><td class="num">${eur(t.reddito)}</td><td class="num">${t.conDueSotto14 ? eur(t.conDueSotto14) : '—'}</td></tr>`).join('')}</tbody></table></div>
    <p class="nota">Assegno sociale 2026 (${eur(7101.12)}) più la metà per ogni familiare; con due o più figli sotto i 14 anni almeno il doppio. Conta anche il reddito dei familiari che vivono con te. ${fonte(FONTI.ricong_reddito)}.</p>
    ${costi(g.costi)}
    <h3 class="sottotitolo">Come fare</h3>${elenco(g.come)}
    <h3 class="sottotitolo">I documenti</h3>${elenco(g.documenti)}
  </section>`;
}

function cittadinanza(v) {
  if (!v.cittadinanza.length) return '';
  const blocchi = v.cittadinanza.map((c) => `<h3 class="sottotitolo">${esc(c.titolo)}</h3>
    <p style="margin:0 0 6px">${esc(c.testo)}${c.quando && c.stato !== 'si' && c.id !== 'nato_18' ? ` Requisito degli anni: dal ${esc(lungo(c.quando))}.` : ''}</p>
    ${controlli(c.requisiti)}`).join('');
  const c0 = v.cittadinanza.find((c) => c.costi);
  return `<section class="pannello" aria-labelledby="t-citt"><div class="occhiello">Diventare italiano</div><h2 id="t-citt">La cittadinanza</h2>
    ${blocchi}
    ${costi(c0?.costi, 'Quanto costa la domanda')}
    <h3 class="sottotitolo">Tempi e giuramento</h3>
    ${elenco([FONTI.citt_tempi.testo, FONTI.citt_giuramento.testo, FONTI.citt_figli.testo])}
    <h3 class="sottotitolo">I documenti</h3><p class="nota" style="margin-top:0">${esc(FONTI.citt_documenti.testo)} <a href="${esc(FONTI.citt_portale.url)}" target="_blank" rel="noopener">Portale del Ministero dell'Interno</a>.</p>
  </section>`;
}

function pannelloPratica(r, v) {
  const p = v.pratica;
  if (!p) return '';
  if (p.stato === 'dato') return `<section class="pannello"><div class="occhiello">La tua domanda</div><h2>${esc(p.nome)}</h2><p>${esc(p.testo)}</p><p><button type="button" class="vai-a" data-vai="data_domanda">Rispondi: ${esc(NOMI.data_domanda)}</button></p></section>`;
  let lettere = '';
  if (v.lettere.length) {
    if (!v.lettere.includes(letteraScelta)) letteraScelta = v.lettere[0];
    const html = lettera(letteraScelta, r, v);
    const d = destinatario(r);
    const schede = v.lettere.length > 1 ? `<div class="schede-lettere" role="tablist">${v.lettere.map((t) => `<button type="button" role="tab" aria-selected="${t === letteraScelta}" data-lettera="${t}">${esc(TITOLI[t])}</button>`).join('')}</div>` : '';
    lettere = `<h3 class="sottotitolo">${esc(TITOLI[letteraScelta])}, pronta da firmare</h3>${schede}
      <p style="margin:0 0 10px">Mandala con PEC o raccomandata con ricevuta di ritorno, oppure consegnala allo sportello facendoti dare una copia timbrata. I campi gialli sono da completare.${!r.provincia ? ' Scegli la provincia per avere la PEC della Prefettura.' : ''}</p>
      <div class="foglio" id="foglio">${html}</div>
      <div class="azioni-doc">
        <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
        <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
        <a class="btn" href="${esc(mailto(d.pec, oggetto(letteraScelta, r), testoDa(html)))}">Apri nel programma di posta</a>
        <span class="esito-copia" id="esito-copia" role="status"></span>
      </div>
      <p class="nota">Per una richiesta di accesso più completa, con riesame e ricorsi: <a href="${esc(altroStrumento('chiedo-gli-atti'))}">Chiedo gli atti</a>. ${fonte(FONTI.accesso)}.</p>`;
  }
  return `<section class="pannello" aria-labelledby="t-prat"><div class="occhiello">La tua domanda</div><h2 id="t-prat">${esc(p.nome)}</h2>
    <p>${esc(p.testo)} ${fonte(p.fonte)}.</p>
    ${p.stato === 'scaduto' ? `<p class="nota">${esc(FONTI.silenzio.testo)} ${fonte(FONTI.silenzio)}.</p>` : ''}
    ${lettere}
  </section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaSoggiorno(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const prossima = v.scadenze.find((x) => !x.scaduta);
  const pref = prefetturaDi(r.provincia);
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.origine ? 'Il primo passo' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
      ${prossima || pref ? `<ul class="sintesi">${prossima ? `<li><b>Prossima data</b> ${esc(lungo(prossima.data))}: ${esc(prossima.titolo.charAt(0).toLowerCase() + prossima.titolo.slice(1))}</li>` : ''}${pref ? `<li><b>La tua Prefettura</b> ${esc(pref.nome)}, PEC ${esc(pref.pec)}</li>` : ''}</ul>` : ''}
    </section>
    ${scadenze(v)}
    ${permesso(v)}
    ${ricevuta(v)}
    ${pannelloPratica(r, v)}
    ${lungoPeriodo(v)}
    ${ricongiungimento(v)}
    ${cittadinanza(v)}
    ${v.avvisi.map((a) => `<section class="pannello attenzione"><p style="margin:0">${esc(a)}</p></section>`).join('')}
    <section class="pannello"><div class="occhiello">Chi ti può aiutare gratis</div><p style="margin:0">Patronati, sportelli per stranieri del Comune e associazioni aiutano a compilare il kit e le domande senza costi. Per un diniego o un'espulsione serve un avvocato: se hai un reddito basso puoi chiedere il <a href="../patrocinio/">patrocinio a spese dello Stato</a>.</p></section>
    ${v.collegamenti.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="passi">${v.collegamenti.map((l) => `<li><a href="${esc(altroStrumento(l.strumento))}"><b>${esc(l.titolo)}</b></a>. ${esc(l.testo)}</li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-lettera]').forEach((b) => b.addEventListener('click', () => { letteraScelta = b.dataset.lettera; disegna(modulo.risposte, { esempio: modulo.esempio }); }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio], { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());

// #provincia=MI dall'ancora (per esempio da «Per te»): solo un codice pubblico, mai dati personali.
const ancora = leggiAncora();
const sigla = String(ancora.provincia || '').toUpperCase();
if (prefetturaDi(sigla) && modulo.risposte.provincia !== sigla) modulo.imposta({ ...modulo.risposte, provincia: sigla });
else modulo.aggiorna();

montaFoto({
  contenitore: $('#foto'), strumento: 'Permesso di soggiorno e cittadinanza', domande: DOMANDE.filter((d) => d.sezione !== 'tuoi'), oggi: new Date().toISOString().slice(0, 10),
  cosa: 'il permesso di soggiorno, la ricevuta delle Poste o la ricevuta della domanda di cittadinanza',
  note: 'Leggi solo il motivo del permesso, la data di scadenza, la data della ricevuta o della domanda. Non trascrivere nome, data di nascita, numero del documento, codice fiscale né indirizzo.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
