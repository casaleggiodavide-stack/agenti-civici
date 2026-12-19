// Interfaccia di «TFR: in azienda o nel fondo pensione». Tutto gira nel browser:
// i dati personali non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaTfr, VERIFICATO, COVIP, TIPI, fmtEur, fmtPct, NON_CONSULENZA } from '../src/regole.js';
import { lettera, oggetto, destinatario, titolo } from '../src/documento.js';

const giorniFa = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ESEMPI = {
  neoassunto: { obiettivo: 'scelta', settore: 'privato', data_assunzione: giorniFa(25), prima_assunzione: true, contratto_breve: false, fondo_contratto: true, decisione: 'non_so', retribuzione: 22000, contributo_datore: 1.5, contributo_mio: 1 },
  conti: { obiettivo: 'confronto', retribuzione: 28000, anni: 30, contributo_datore: 1.5, contributo_mio: 1, scenario: 'mio', rendimento: 3, tipo_fondo: 'negoziale' },
  lavoro: { obiettivo: 'soldi', motivo: 'senza_lavoro', anni_fondo: 11, posizione: 34000, data_fine_lavoro: giorniFa(430) },
  trasferimento: { obiettivo: 'trasferimento', perche_trasferisci: 'volontario', data_adesione: giorniFa(1200) },
  esposto: { obiettivo: 'problema', problema: 'fondo_ritardo', data_reclamo: giorniFa(60), risposta: 'no' },
};

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'fondo-pensione-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const quantiAnni = (n) => `${n} ${n === 1 ? 'anno' : 'anni'}`;
let ordine = { col: 'ordine', giu: false };

function numeri(v) {
  if (!v.numeri.length) return '';
  return `<section class="pannello"><div class="occhiello">I conti</div><dl class="numeri">${v.numeri.map(([a, b, d]) => `<div><dt>${esc(a)}</dt><dd><b>${esc(b)}</b>${d ? `<small>${esc(d)}</small>` : ''}</dd></div>`).join('')}</dl></section>`;
}

/** Barre con la stessa scala: importo netto, con la tacca di quanto è stato versato. Il testo dice tutto quello che dicono le barre. */
function barre(c) {
  const voci = [['TFR in azienda', c.azienda]];
  if (c.fondo) voci.push(['TFR nel fondo', c.fondo]);
  if (c.fondoConContributi) voci.push(['Nel fondo, con i contributi', c.fondoConContributi]);
  const max = Math.max(...voci.map(([, x]) => Math.max(x.netto, x.versato)));
  return `<ul class="barre">${voci.map(([nome, x]) => `<li><span class="nome">${esc(nome)}</span><b>${esc(fmtEur(x.netto))}</b><span class="pista" aria-hidden="true"><i style="width:${(x.netto / max * 100).toFixed(1)}%"></i><em style="left:${(x.versato / max * 100).toFixed(1)}%"></em></span><small>versati ${esc(fmtEur(x.versato))}, tassa finale ${esc(fmtEur(x.tassa))} (${esc(fmtPct(x.aliquota, 1))})</small></li>`).join('')}</ul>
    <p class="nota">La barra è l'importo netto dopo ${quantiAnni(c.anni)}; la tacca segna quanto è stato versato.${c.fondoConContributi ? ' La terza barra comprende soldi in più, tuoi e del datore: non si confronta da sola con le prime due.' : ''}</p>`;
}

function costi(v) {
  if (!v.costi) return '';
  return `<h3>Quanto pesano i costi, a parità di rendimento</h3>
    <div class="scorri-x"><table class="tab-fp"><thead><tr><th scope="col">Tipo di fondo</th><th scope="col" class="num">Costo medio l'anno</th><th scope="col" class="num">Solo TFR, netto</th></tr></thead>
    <tbody>${v.costi.map((x) => `<tr><th scope="row">${esc(TIPI[x.tipo])}</th><td class="num">${esc(fmtPct(x.isc))}</td><td class="num">${esc(fmtEur(x.netto))}</td></tr>`).join('')}</tbody></table></div>
    <p class="nota">Costi medi COVIP a fine 2024 (ISC). Anche tra fondi dello stesso tipo le differenze sono grandi: guarda la scheda dei costi del tuo.</p>`;
}

function confronto(v) {
  const c = v.confronto;
  if (!c) return '';
  return `<section class="pannello" aria-labelledby="t-conf"><div class="occhiello">Il confronto</div><h2 id="t-conf">Dopo ${quantiAnni(c.anni)}, al netto delle tasse</h2>
    ${barre(c)}
    ${c.come ? `<p class="nota">Rendimento usato per il fondo: ${esc(c.come)}.</p>` : ''}
    ${costi(v)}
    <p class="nota"><b>${esc(NON_CONSULENZA)}</b></p></section>`;
}

function tabellaLinee(v) {
  if (!v.linee) return '';
  const con = v.linee.some((l) => l.conContributi !== null);
  const col = [['ordine', 'Tipo di linea'], ['r5', '5 anni'], ['r10', '10 anni'], ['r20', '20 anni'], ['solo', 'Solo TFR, netto']];
  if (con) col.push(['conContributi', 'Con i contributi']);
  const val = (l) => l[ordine.col] ?? -99;
  const righe = [...v.linee].sort((a, b) => (ordine.giu ? -1 : 1) * (val(a) - val(b)));
  const p = (x) => (x === null ? 'n.d.' : esc(fmtPct(x, 1)));
  const T = COVIP.tfr;
  return `<section class="pannello" aria-labelledby="t-linee"><div class="occhiello">Cosa è successo in passato</div><h2 id="t-linee">Le medie per tipo di linea</h2>
    <p class="nota">Rendimenti medi annui fino al 31 dicembre 2024, già al netto di costi e imposta sui rendimenti. Gli importi dicono quanto avresti se si ripetesse la media dei dieci anni: non è una previsione.</p>
    <div class="scorri-x" tabindex="0" role="region" aria-labelledby="t-linee"><table class="tab-fp"><thead><tr>${col.map(([k, n], i) => `<th scope="col"${i ? ' class="num"' : ''} aria-sort="${ordine.col === k ? (ordine.giu ? 'descending' : 'ascending') : 'none'}"><button type="button" class="ordina" data-ordina="${k}">${esc(n)}</button></th>`).join('')}</tr></thead><tbody>
    <tr class="rif"><th scope="row">TFR in azienda</th><td class="num">${p(T.r5)}</td><td class="num">${p(T.r10)}</td><td class="num">${p(T.r20)}</td><td class="num">${esc(fmtEur(v.confronto.azienda.netto))}</td>${con ? '<td class="num">–</td>' : ''}</tr>
    ${righe.map((l) => `<tr><th scope="row">${esc(l.nome)}<small>${esc(TIPI[l.tipo])}</small></th><td class="num">${p(l.r5)}</td><td class="num">${p(l.r10)}</td><td class="num">${p(l.r20)}</td><td class="num">${esc(fmtEur(l.solo))}</td>${con ? `<td class="num">${esc(fmtEur(l.conContributi))}</td>` : ''}</tr>`).join('')}
    </tbody></table></div>
    <p class="nota">Il risultato dipende dal periodo: tra fine 2019 e fine 2024, con i prezzi in forte aumento, il TFR ha reso il ${p(T.r5)} l'anno, più di tutte le linee tranne le azionarie. L'importo del TFR in azienda usa l'inflazione indicata nei numeri. Fonte: ${fonte(COVIP.fonte)}.</p></section>`;
}

function pannelloDocumento(r, v) {
  if (!v.documento) return '';
  const html = lettera(r, v);
  if (!html) return '';
  const d = destinatario(r, v), t = v.documento.tipo;
  let come = 'Mandala per PEC o raccomandata e conserva la ricevuta.';
  if (t === 'comunica_scelta') come = 'Consegnala insieme al modulo e fatti firmare una copia per ricevuta: conta il giorno in cui arriva al datore.';
  if (t === 'esposto') come = `Mandala per PEC a <b>${esc(d.recapito)}</b> o per posta, con gli allegati: senza nome e numero d'Albo del fondo non viene esaminata.`;
  if (t === 'trasferimento') come = 'Molti fondi chiedono il loro modulo: allegalo. Mandala per PEC o raccomandata e conserva la ricevuta.';
  return `<section class="pannello" aria-labelledby="t-doc">
    <div class="occhiello">La lettera</div>
    <h2 id="t-doc">${esc(titolo(v))}</h2>
    <p style="margin:0 0 10px">${come} I campi gialli sono da completare.</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      <a class="btn" href="${esc(mailto(/@/.test(d.recapito || '') ? d.recapito : '', oggetto(r, v), testoDa(html)))}">Apri nel programma di posta</a>
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>
  </section>`;
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  const tra = (s) => (s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : s.giorniMancanti === 1 ? 'domani' : `tra ${s.giorniMancanti} giorni`);
  const breve = (d) => data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `<section class="pannello" aria-labelledby="t-scad"><div class="occhiello">Calcolate dalle date che hai indicato</div><h2 id="t-scad">Le date</h2>
    <ul class="scadenze">${v.scadenze.map((s) => `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 5 ? 'vicina' : ''}"><span class="quando">${esc(breve(s.data))}<small>${tra(s)}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><small>${esc(s.testo)}</small>${s.scaduta ? '' : pulsantiCalendario({ titolo: s.titolo, data: s.data, descrizione: s.testo, anticipo: 7 }, { conIcs: !incorporata() })}</span></li>`).join('')}</ul></section>`;
}

function controlli(v) {
  if (!v.voci.length) return '';
  const riga = (m) => {
    const [c, s] = SEGNI[m.esito] || SEGNI.dato;
    const vai = m.dato && NOMI[m.dato] ? ` <button type="button" class="vai-a" data-vai="${esc(m.dato)}">Rispondi: ${esc(NOMI[m.dato])}</button>` : '';
    return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${vai}</small></div></li>`;
  };
  return `<section class="pannello" aria-labelledby="t-voci"><div class="occhiello">Punto per punto</div><h2 id="t-voci">Cosa devi sapere</h2><ul class="controlli">${v.voci.map(riga).join('')}</ul></section>`;
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaTfr(r);
  const verificato = data(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${r.obiettivo ? 'Cosa dicono le regole e i conti' : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}</p>
    </section>
    ${scadenze(v)}
    ${numeri(v)}
    ${confronto(v)}
    ${controlli(v)}
    ${tabellaLinee(v)}
    ${pannelloDocumento(r, v)}
    ${v.passi.length ? `<section class="pannello"><div class="occhiello">Come si procede</div><h2>I passi</h2><ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol></section>` : ''}
    ${v.rimandi.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="rimandi">${v.rimandi.map((x) => `<li><a class="btn" href="${esc(x.url)}">${esc(x.titolo)}</a><span>${esc(x.testo)}</span></li>`).join('')}</ul></section>` : ''}
    ${v.avvertenze.length ? `<section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div>${v.avvertenze.map((a) => `<p>${esc(a)}</p>`).join('')}</section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]').forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-ordina]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.ordina;
    ordine = { col: k, giu: ordine.col === k ? !ordine.giu : k !== 'ordine' };
    disegna(modulo.risposte, stato);
    $(`[data-ordina="${k}"]`)?.focus({ preventScroll: true });
  }));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta({ ...ESEMPI[b.dataset.esempio] }, { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => modulo.azzera());
modulo.aggiorna();
montaFoto({
  contenitore: $('#foto'), strumento: 'TFR: in azienda o nel fondo pensione', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la busta paga, la lettera di assunzione, la Certificazione Unica o il prospetto annuale del fondo pensione',
  note: 'Leggi solo numeri e date: data di assunzione, retribuzione annua lorda, reddito imponibile, percentuali dei contributi al fondo, posizione maturata, data di adesione. Non trascrivere nomi, indirizzi, codici fiscali, IBAN o numeri di iscrizione.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, ...r }),
});
