// Interfaccia di «Ditte e artigiani: lavori fatti male». Tutto gira nel browser: i dati personali
// non lasciano il dispositivo e non entrano mai nell'indirizzo della pagina.

import { $, $$, esc, copia, stampa, mailto, testoDa, vaiAllaDomanda, archivio } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data, iso } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaLavori, VERIFICATO, NOME_CASO, STATO_TERMINE, euro } from '../src/regole.js';
import { lettera, oggetto, tipoLettera, TITOLI } from '../src/documento.js';

// Gli esempi usano date vicine a oggi, così le scadenze restano sensate.
const giorniFa = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12))); };
const ESEMPI = {
  bagno: () => ({ caso: 'vizi', lavoro: 'ristrutturazione', esecutore: 'impresa', consumatore: true, accordo: 'contratto', gravita: 'serio', data_consegna: giorniFa(120), visibile: 'no', accettazione: 'niente', data_scoperta: giorniFa(20), riconosciuto: false, denunciato: false, rimedio: 'riparare', prezzo: 14000, pagato: 12000, costo_rimedio: 1800, descrizione: 'La doccia perde acqua verso il corridoio e quattro piastrelle si sono staccate.' }),
  fermo: () => ({ caso: 'ritardo', lavoro: 'ristrutturazione', esecutore: 'impresa', consumatore: true, accordo: 'contratto', data_termine: giorniFa(45), cantiere: 'fermo', diffidato: false, giorni_diffida: 15, prezzo: 32000, pagato: 20000, anticipo: 'acconto', lavori_fatti: 13000, descrizione: 'Da un mese non viene più nessuno. Mancano gli impianti del bagno e tutti i pavimenti.' }),
  acconto: () => ({ caso: 'sparita', lavoro: 'infissi', esecutore: 'impresa', consumatore: true, accordo: 'messaggi', diffidato: false, pagato: 4500, anticipo: 'acconto', data_pagamento: giorniFa(90), lavori_fatti: 0, prezzo: 9000, descrizione: 'Ho versato metà del prezzo per sei finestre. Non sono mai arrivate e non rispondono al telefono.' }),
  extra: () => ({ caso: 'prezzo', lavoro: 'ristrutturazione', esecutore: 'impresa', consumatore: true, accordo: 'contratto', prezzo: 18000, tipo_prezzo: 'corpo', prezzo_chiesto: 23500, motivo_extra: 'ditta', extra_scritto: false, pagato: 15000 }),
  caldaia: () => ({ caso: 'documenti', lavoro: 'caldaia', esecutore: 'artigiano', consumatore: true, accordo: 'messaggi', data_consegna: giorniFa(60), documento: 'conformita', prezzo: 3200, pagato: 3200, chiede_saldo: false }),
  prima: () => ({ caso: 'prima', lavoro: 'ristrutturazione', esecutore: 'impresa', consumatore: true, prezzo: 24000, giorni_lavori: 45, data_inizio: giorniFa(-30), acconto_percento: 10, trattenuta_percento: 10, penale_giorno: 60 }),
};

const spunte = archivio('lavori-fatti-male-lista-v1');
const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'lavori-fatti-male-v1', alCambio: disegna });

const SEGNI = { si: ['c-si', '✓'], forse: ['c-att', '!'], dato: ['c-nd', '?'], no: ['c-no', '–'], info: ['c-nd', 'i'] };
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const GIUDICE = { giudice_pace: 'Giudice di pace', tribunale: 'Tribunale', valore: 'Dipende dalla somma' };
const MED = { si: 'Mediazione obbligatoria prima della causa', forse: 'Mediazione: da verificare', no: 'Mediazione non obbligatoria', negoziazione: 'Negoziazione assistita prima della causa' };
const breve = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const fonte = (f) => (f ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>` : '');
const vai = (id) => (id && NOMI[id] ? ` <button type="button" class="link vai-a" data-vai="${esc(id)}">Rispondi: ${esc(NOMI[id])}</button>` : '');
const pannello = (id, occhiello, titolo, corpo) => `<section class="pannello" aria-labelledby="t-${id}"><div class="occhiello">${esc(occhiello)}</div><h2 id="t-${id}">${esc(titolo)}</h2>${corpo}</section>`;

function termini(v) {
  if (!v.termini.length) return '';
  const righe = v.termini.map((t) => {
    const tono = t.aperta === false ? 'p-no' : t.aperta ? 'p-si' : 'p-dato';
    const stato = t.aperta === false ? 'passato' : t.tipo === 'consumo' && t.aperta ? 'in garanzia' : STATO_TERMINE[t.stato];
    const denuncia = t.tipo === 'consumo' ? 'nessun termine' : t.denuncia ? breve(t.denuncia) : '–';
    const causa = t.azione ? breve(t.azione) : t.tipo === 'gravi' ? 'un anno dalla denuncia' : '–';
    return `<tr><td>${esc(t.nome)}</td><td>${denuncia}</td><td>${causa}</td><td><span class="pill ${tono}">${esc(stato)}</span></td></tr>`;
  }).join('');
  return pannello('termini', 'I termini di legge', 'Entro quando contestare', `<div class="tabella"><table>
    <thead><tr><th scope="col">Regola</th><th scope="col">Denuncia entro</th><th scope="col">Causa entro</th><th scope="col">Stato</th></tr></thead><tbody>${righe}</tbody></table></div>`);
}

function scadenze(v) {
  if (!v.scadenze.length) return '';
  const quanto = (s) => (s.scaduta ? 'passata' : s.giorniMancanti === 0 ? 'oggi' : s.giorniMancanti === 1 ? 'domani' : `tra ${s.giorniMancanti} giorni`);
  const righe = v.scadenze.map((s) => {
    const promemoria = { titolo: s.titolo, data: s.data, descrizione: `${s.testo} Promemoria creato con Ditte e artigiani: lavori fatti male. Verifica sempre le date.` };
    return `<li class="${s.scaduta ? 'scaduta' : s.giorniMancanti <= 15 ? 'vicina' : ''}"><span class="quando">${esc(breve(data(s.data)))}<small>${quanto(s)}</small></span><span class="cosa"><b>${esc(s.titolo)}</b><span>${esc(s.testo)}${s.fonte ? ` (${esc(s.fonte.titolo)})` : ''}</span>${s.scaduta ? '' : pulsantiCalendario(promemoria, { conIcs: !incorporata() })}</span></li>`;
  }).join('');
  return pannello('scad', 'Calcolate dalle date che hai indicato', 'Le scadenze', `<ul class="scadenze">${righe}</ul>`);
}

function conto(v) {
  if (v.conto.length < 2) return '';
  const righe = v.conto.map(([k, n]) => `<tr><th scope="row">${esc(k)}</th><td class="cifra">${esc(euro(n))}</td></tr>`).join('');
  return pannello('conto', 'Con gli importi che hai indicato', 'I conti', `<div class="tabella"><table><tbody>${righe}</tbody></table></div>`);
}

function prima(v) {
  if (!v.lista.length) return '';
  const fatte = spunte.leggi({});
  const p = v.piano;
  const voci = v.lista.map((x) => {
    const sotto = x.href ? `<a href="${esc(x.href)}">Apri lo strumento</a>` : fonte(x.fonte);
    return `<li><label><input type="checkbox" data-lista="${esc(x.id)}"${fatte[x.id] ? ' checked' : ''}><span><b>${esc(x.cosa)}</b><small>${esc(x.perche)}</small></span></label>${sotto ? `<small class="sotto">${sotto}</small>` : ''}</li>`;
  }).join('');
  let html = pannello('lista', 'Prima di cominciare', 'La lista di controllo', `<ul class="lista">${voci}</ul>`);
  if (!p.righe.length) return html;
  const righe = p.righe.map((x) => `<tr><td>${esc(x.quando)}</td><td class="cifra">${(Math.round(x.percento * 10) / 10).toLocaleString('it-IT')}%</td><td class="cifra">${x.importo === null ? '–' : esc(euro(x.importo))}</td></tr>`).join('');
  html += pannello('piano', 'Proposta da trattare, non una regola di legge', 'Paga a lavori fatti', `<div class="tabella"><table><thead><tr><th scope="col">Quando</th><th scope="col" class="cifra">Quota</th><th scope="col" class="cifra">Importo</th></tr></thead><tbody>${righe}</tbody></table></div>
    ${p.prezzo === null ? `<p>Scrivi il prezzo e calcolo gli importi.${vai('prezzo')}</p>` : ''}
    ${p.penale ? `<p>Penale: ${esc(euro(p.penale.giorno))} al giorno, cioè ${esc(euro(p.penale.dieci))} per 10 giorni di ritardo e ${esc(euro(p.penale.trenta))} per 30.</p>` : ''}`);
  return html;
}

function documento(r, v) {
  const tipo = tipoLettera(r, v);
  const html = lettera(r, v);
  if (!html) return '';
  const consiglio = tipo === 'contratto'
    ? 'È una traccia semplice: completa i campi gialli, allega il preventivo e fai firmare tutte le pagine.'
    : 'Mandala per raccomandata con ricevuta di ritorno o per PEC e conserva la ricevuta. I campi gialli sono da completare.';
  const posta = tipo === 'contratto' ? '' : `<a class="btn" href="${esc(mailto('', oggetto(tipo), testoDa(html)))}">Apri nel programma di posta</a>`;
  return pannello('doc', 'Il documento', `${TITOLI[tipo]}, da completare`, `<p style="margin:0 0 10px">${esc(consiglio)}</p>
    <div class="foglio" id="foglio">${html}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      ${posta}
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div>`);
}

function daSapere(v) {
  if (!v.voci.length) return '';
  const righe = v.voci.map((m) => {
    const [c, s] = SEGNI[m.esito] || SEGNI.dato;
    return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(m.titolo)}</b><small>${esc(m.spiegazione)}${vai(m.dato)}</small></div></li>`;
  }).join('');
  return pannello('voci', 'Il nostro controllo', 'Da sapere', `<ul class="controlli">${righe}</ul>`);
}

function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const v = valutaLavori(r);
  const verificato = new Date(VERIFICATO).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(v.verdetto.tono)}">
      <div class="occhiello">${v.caso ? esc(NOME_CASO[v.caso]) : 'Inizia da qui'}</div>
      <p class="titolo">${esc(v.verdetto.titolo)}</p>
      <p>${esc(v.verdetto.testo)}${vai(v.verdetto.dato)}</p>
    </section>
    ${termini(v)}${scadenze(v)}${prima(v)}${conto(v)}${daSapere(v)}${documento(r, v)}
    ${v.passi.length ? pannello('passi', 'Cosa puoi fare', 'Passo per passo', `<ol class="passi">${v.passi.map((p) => `<li><b>${esc(p.titolo)}</b>. ${esc(p.testo)}</li>`).join('')}</ol>`) : ''}
    ${v.mediazione ? pannello('strada', 'Se non basta la lettera', 'Accordo, tecnico, giudice', `<p><b>${esc(MED[v.mediazione.obbligatoria])}.</b> ${esc(v.mediazione.testo)}</p><p><b>${esc(GIUDICE[v.giudice.chi])}.</b> ${esc(v.giudice.testo)}</p>`) : ''}
    ${v.legge.length ? pannello('legge', 'Le regole, in parole semplici', 'Cosa dice la legge', `<ul class="legge">${v.legge.map((l) => `<li><b>${fonte(l.fonte)}</b><span>${esc(l.testo)}</span></li>`).join('')}</ul>`) : ''}
    ${v.rimandi.length ? `<section class="pannello"><div class="occhiello">Altri strumenti</div><ul class="rimandi">${v.rimandi.map((x) => `<li><a href="${esc(x.href)}">${esc(x.testo)}</a></li>`).join('')}</ul></section>` : ''}
    ${v.fonti.length ? `<section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(verificato)}</div><ul class="fonti">${v.fonti.map((f) => `<li>${fonte(f)}</li>`).join('')}</ul></section>` : ''}`;
  $$('[data-vai]', $('#esito')).forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]').forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $$('[data-lista]').forEach((c) => c.addEventListener('change', () => spunte.scrivi({ ...spunte.leggi({}), [c.dataset.lista]: c.checked })));
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
}

$$('[data-esempio]').forEach((b) => b.addEventListener('click', () => modulo.imposta(ESEMPI[b.dataset.esempio](), { esempio: true })));
$('#esci-esempio').addEventListener('click', () => modulo.ricarica());
$('#cancella').addEventListener('click', () => { spunte.cancella(); modulo.azzera(); });
modulo.aggiorna();
