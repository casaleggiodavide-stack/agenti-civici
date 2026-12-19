// Interfaccia di «Leggo la mia busta paga». Tutto gira nel browser: stipendio, nome e lettera restano sul dispositivo;
// nell'indirizzo va solo il codice ISTAT del Comune (#istat=072006), che è pubblico.
// Le addizionali vengono dai dati di «Dove finiscono le mie tasse» (tasse/dati).

import { $, $$, esc, copia, stampa, testoDa, mailto, vaiAllaDomanda } from '../src/comune/interfaccia.js';
import { creaModulo } from '../src/comune/modulo.js';
import { data } from '../src/comune/date.js';
import { pulsantiCalendario, scaricaIcs, incorporata } from '../src/comune/calendario.js';
import { caricaJSON, cercaIn, leggiAncora, scriviAncora } from '../src/comune/schede.js';
import { montaFoto } from '../src/comune/foto.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { valutaBusta, preparaComune, euro, tondi, GLOSSARIO, FONTI, VERIFICATO, P } from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';

const DATI = new URL('../../tasse/dati/', import.meta.url);
const statoDati = () => caricaJSON(new URL('stato.json', DATI));
const elenco = () => caricaJSON(new URL('comuni.json', DATI));
const provincia = (sigla) => caricaJSON(new URL(`p/${sigla}.json`, DATI));

const ESEMPI = {
  commessa: { r: { caso: 'netto', periodo: 'mese', lordo: 1720, mensilita: '14', rapporto: 'privato', apprendista: false, azienda: 'servizi', part_time: true, lordo_pieno: true, percentuale: 60, tutto_anno: true }, istat: '037006' },
  operaio: { r: { caso: 'netto', periodo: 'mese', lordo: 1950, mensilita: '13', rapporto: 'privato', apprendista: false, azienda: 'industria15', part_time: false, tutto_anno: true, coniuge_carico: true }, istat: '015146' },
  controllo: { r: { caso: 'controllo', periodo: 'mese', lordo: 1850, mensilita: '13', rapporto: 'privato', apprendista: false, azienda: 'industria15', part_time: false, tutto_anno: true, b_mese: '10', b_anno: P.anno, b_lordo: 1850, b_contributi: 175.57, b_imponibile: 1674.43, b_irpef_lorda: 385.12, b_detrazioni: 197, b_irpef: 188.12, b_bonus: 0, b_addizionali: 38, b_netto: 1410, lettera: 'chiarimenti' }, istat: '072006' },
  aumento: { r: { caso: 'aumento', periodo: 'anno', lordo: 27500, mensilita: '13', rapporto: 'privato', apprendista: false, azienda: 'industria15', part_time: false, tutto_anno: true, aumento: 120, aumento_periodo: 'mese', rinnovo: true, reddito_2025_ok: true }, istat: '001272' },
  insegnante: { r: { caso: 'netto', periodo: 'anno', lordo: 29500, mensilita: '13', rapporto: 'pubblico', ente: 'stato', tfs: false, part_time: false, tutto_anno: true, figli21: 1, quota_figli: '50' }, istat: '063049' },
};

let comuneScelto = null; // { riga, scheda }
let apertoGlossario = false;
let ordine = { k: 'lordo', verso: 1 };
let ultimo = null;

const modulo = creaModulo({ form: $('#questionario'), sezioni: SEZIONI, domande: DOMANDE, chiave: 'busta-paga-v1', alCambio: disegna });
const NOMI = Object.fromEntries(DOMANDE.map((d) => [d.id, d.etichetta.replace(/\?$/, '')]));
const fonte = (k) => (FONTI[k] ? ` <a class="fonte-breve" href="${esc(FONTI[k].url)}" target="_blank" rel="noopener" title="${esc(FONTI[k].titolo)}">fonte</a>` : '');
const lungo = (s) => data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const vai = (id, t) => ` <button type="button" class="vai-a" data-vai="${esc(id)}">${esc(t || `Rispondi: ${NOMI[id]}`)}</button>`;
const altro = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;
const VICINI = { pignoramento: 'Pignoramento', malattia: 'Malattia', dichiarazione: 'Il 730' };

// ---------- il Comune ----------

const box = document.createElement('div');
box.className = 'domanda cerca-ente';
box.innerHTML = `
  <label for="cerca-comune">Scrivi il nome del Comune</label>
  <input type="text" id="cerca-comune" placeholder="es. Bari, Torino, San Giovanni in Persiceto" autocomplete="off" aria-controls="risultati-comuni" enterkeyhint="search">
  <ul class="risultati-enti" id="risultati-comuni" hidden></ul>
  <div id="comune-scelto"></div>`;
$('#s-comune h2').after(box);
const campo = $('#cerca-comune'), lista = $('#risultati-comuni');
let attesa, trovati = [];
campo.addEventListener('focus', () => { elenco().catch(() => {}); });
campo.addEventListener('input', () => { clearTimeout(attesa); attesa = setTimeout(suggerisci, 120); });
campo.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter') { ev.preventDefault(); if (trovati[0]) scegli(trovati[0][0], { ricorda: true }); }
  if (ev.key === 'ArrowDown') { ev.preventDefault(); $('button', lista)?.focus(); }
});

async function suggerisci() {
  const q = campo.value;
  if (q.trim().length < 2) { lista.hidden = true; return; }
  lista.hidden = false;
  try {
    const { comuni } = await elenco();
    trovati = cercaIn(comuni, q, { testoDi: (c) => `${c[1]} ${c[2]}`, nomeDi: (c) => c[1] });
    lista.innerHTML = trovati.length
      ? trovati.map((c) => `<li><button type="button" data-istat="${c[0]}">${esc(c[1])}<small>${esc(`${c[2]} · ${c[3]}`)}</small></button></li>`).join('')
      : '<li class="aiuto">Nessun Comune con questo nome: controlla come è scritto.</li>';
    $$('[data-istat]', lista).forEach((b) => b.addEventListener('click', () => scegli(b.dataset.istat, { ricorda: true })));
  } catch {
    lista.innerHTML = '<li class="aiuto">Non riesco a caricare l\'elenco. Riprova tra poco.</li>';
  }
}

async function scegli(istat, { aggiorna = true, ricorda = false } = {}) {
  lista.hidden = true;
  campo.value = '';
  const { comuni } = await elenco();
  const riga = comuni.find((c) => c[0] === istat);
  if (!riga) return;
  comuneScelto = { riga, scheda: (await provincia(riga[2]))[istat] || null };
  scriviAncora({ istat });
  if (ricorda) try { localStorage.setItem('busta-paga-comune', istat); } catch { /* niente */ }
  $('#comune-scelto').innerHTML = `<div class="ente-scelto"><b>${esc(riga[1])}</b> <span>${esc(`${riga[2]} · ${riga[3]}`)}</span><button type="button" class="link" id="togli-comune">Cambia Comune</button></div>`;
  $('#togli-comune').addEventListener('click', () => { dimentica(); modulo.aggiorna(); campo.focus(); });
  if (aggiorna) modulo.aggiorna();
}
function dimentica() {
  comuneScelto = null;
  $('#comune-scelto').innerHTML = '';
  scriviAncora({});
  try { localStorage.removeItem('busta-paga-comune'); } catch { /* niente */ }
}

// ---------- i pannelli ----------

const riga = (voce, importo, nota = '', cl = '') => `<tr${cl ? ` class="${cl}"` : ''}><td>${voce}${nota ? `<small>${nota}</small>` : ''}</td><td class="n">${importo}</td></tr>`;
const meno = (n) => (n < 0 ? `+ ${euro(-n)}` : `− ${euro(n)}`);
const p2 = (n) => `${n.toLocaleString('it-IT', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}%`;

function striscia(c) {
  const fette = [['s-netto', 'Netto', Math.max(0, c.netto)], ['s-contr', c.fondo ? 'Contributi e fondo pensione' : 'Contributi', c.contributi.totale + c.fondo], ['s-irpef', 'IRPEF', c.fisco.netta], ['s-add', 'Addizionali', c.addizionali]].filter((x) => x[2] > 0);
  const tot = fette.reduce((a, x) => a + x[2], 0);
  const su = (x) => Math.round((100 * x[2]) / tot);
  return `<div class="striscia" role="img" aria-label="${esc(fette.map((x) => `${x[1]} ${su(x)} su 100`).join(', '))}">${fette.map((x) => `<span class="${x[0]}" style="width:${((100 * x[2]) / tot).toFixed(2)}%"></span>`).join('')}</div>
    <div class="legenda">${fette.map((x) => `<span><i class="${x[0]}"></i>${x[1]} ${su(x)} su 100</span>`).join('')}</div>`;
}

function contoPannello(e) {
  const c = e.annuo;
  const add = (nome, a, id) => riga(nome, a.euro === null ? '<i>serve il Comune</i>' : a.euro > 0 ? `− ${euro(a.euro)}` : euro(0), (a.perche ? esc(a.perche) : 'Trattenuta a rate l\'anno dopo') + fonte(id));
  return `<section class="pannello" aria-labelledby="t-conto"><div class="occhiello">Anno ${e.anno}, voce per voce</div><h2 id="t-conto">Dal lordo al netto</h2>
    ${striscia(c)}
    <div class="scorri"><table class="tabella-conto"><tbody>
      ${riga('Lordo', euro(c.lordo), `${e.lordo.mensilita} mensilità${e.lordo.mesi < 12 ? `, ${e.lordo.mesi} mesi` : ''} da ${euro(e.lordo.mensile)}`)}
      ${c.contributi.righe.map((x) => riga(esc(x.nome), meno(x.euro), `${x.perc !== null ? p2(x.perc) : ''}${fonte(x.fonte)}`)).join('')}
      ${c.fondo ? riga('Fondo pensione, la tua parte', `− ${euro(c.fondo)}`, `Si toglie dal reddito${fonte('fondo')}`) : ''}
      ${riga('Imponibile fiscale', euro(c.imponibile), 'La cifra su cui si calcola l\'IRPEF', 'tot')}
      ${riga('IRPEF lorda', euro(c.fisco.lorda), `23% fino a 28.000 euro, 33% fino a 50.000, 43% oltre${fonte('tuir11')}`)}
      ${c.fisco.detrazioni.map((x) => riga(esc(x.nome), `− ${euro(x.euro)}`, `Sconto sull'IRPEF${fonte(x.fonte)}`)).join('')}
      ${riga('IRPEF che paghi', `− ${euro(c.fisco.netta)}`, '', 'tot')}
      ${add('Addizionale regionale', c.regionale, 'regionale')}
      ${add('Addizionale comunale', c.comunale, 'comunale')}
      ${c.fisco.bonus.map((x) => riga(esc(x.nome), `+ ${euro(x.euro)}`, `Non è tassata${fonte(x.fonte)}`)).join('')}
      ${riga('Netto dell\'anno', euro(c.netto), c.completo ? '' : 'Prima delle addizionali', 'tot')}
    </tbody></table></div>
    <p class="aiuto">IRPEF e addizionali sono calcolate come in <a href="${esc(altro('tasse'))}">Dove finiscono le mie tasse</a>.</p>
  </section>`;
}

function mesePannello(e) {
  const { ordinario: o, aggiuntiva: a, rataAddizionali: rata, conguaglio, nettoConRate, quante } = e.mese;
  const col = (x, y, nome, nota = '') => `<tr><td>${nome}${nota ? `<small>${nota}</small>` : ''}</td><td class="n">${x}</td>${a ? `<td class="n">${y}</td>` : ''}</tr>`;
  return `<section class="pannello" aria-labelledby="t-mese"><div class="occhiello">Che cosa vedi in busta</div><h2 id="t-mese">Il mese normale${a ? ' e la mensilità in più' : ''}</h2>
    <div class="scorri"><table class="tabella-conto"><thead><tr><th></th><th class="n">Mese normale</th>${a ? `<th class="n">${quante > 1 ? 'Tredicesima e altre, ognuna' : 'Tredicesima'}</th>` : ''}</tr></thead><tbody>
      ${col(euro(o.lordo), a && euro(a.lordo), 'Lordo')}
      ${col(`− ${euro(o.contributi)}`, a && `− ${euro(a.contributi)}`, 'Contributi')}
      ${o.fondo ? col(`− ${euro(o.fondo)}`, a && `− ${euro(a.fondo)}`, 'Fondo pensione') : ''}
      ${col(`− ${euro(o.lorda)}`, a && `− ${euro(a.lorda)}`, 'IRPEF lorda', `Gli scaglioni dell'anno divisi per dodici${fonte('ritenute')}`)}
      ${col(`+ ${euro(o.detrazioni)}`, a && 'nessuna', 'Detrazioni', a ? 'Sulla mensilità in più non ci sono: per questo è più bassa' : '')}
      ${o.somma || o.integrativo ? col(`+ ${euro(o.somma + o.integrativo)}`, a && `+ ${euro(a.somma)}`, 'Bonus non tassati') : ''}
      <tr class="tot"><td>Netto</td><td class="n">${euro(o.netto)}</td>${a ? `<td class="n">${euro(a.netto)}</td>` : ''}</tr>
      ${rata ? col(`− ${euro(rata)}`, a && '–', 'Rata delle addizionali', 'Circa, fino a novembre. A dicembre non c\'è') : ''}
      ${rata ? `<tr class="tot"><td>Netto con la rata</td><td class="n">${euro(nettoConRate)}</td>${a ? '<td class="n">–</td>' : ''}</tr>` : ''}
    </tbody></table></div>
    ${Math.abs(conguaglio) > 15 ? `<p>A fine anno il datore rifà il conto: con questi dati dovrebbe ${conguaglio > 0 ? `<b>trattenerti circa ${tondi(conguaglio)} in più</b>` : `<b>restituirti circa ${tondi(-conguaglio)}</b>`} con il conguaglio.${fonte('ritenute')}</p>` : ''}
    <p class="aiuto">Le detrazioni si contano a giorni: in un mese di 31 giorni sono un po' più alte che a febbraio.</p>
  </section>`;
}

function tfrPannello(e) {
  if (!e.tfr) return `<section class="pannello"><div class="occhiello">Fuori dal netto</div><h2>La liquidazione</h2><p>Nel pubblico TFR e TFS li gestisce l'INPS con regole proprie: qui non li calcolo.${fonte('pubblici')}</p></section>`;
  const t = e.tfr;
  return `<section class="pannello" aria-labelledby="t-tfr"><div class="occhiello">Fuori dal netto</div><h2 id="t-tfr">Il TFR che maturi: circa ${tondi(t.anno)} in un anno</h2>
    <p>Sono ${euro(t.mese)} al mese: il lordo diviso 13,5${fonte('tfr')}, meno lo 0,50% che il datore toglie per l'INPS${fonte('tfr_contributo')}. Non lo vedi nel netto: resta in azienda o va al fondo pensione.</p>
    <p class="aiuto">Quando arriva, come si chiede l'anticipo e che cosa fare se non lo pagano: <a href="${esc(altro('lavoro'))}">Lavoro: i tuoi diritti</a>.</p></section>`;
}

const SEGNI = { torna: ['c-si', '✓'], diverso: ['c-att', '!'], dato: ['c-nd', '?'] };
const CAMPO = { contributi: 'b_contributi', imponibile: 'b_imponibile', irpef_lorda: 'b_irpef_lorda', detrazioni: 'b_detrazioni', bonus: 'b_bonus', irpef: 'b_irpef', addizionali: 'b_addizionali' };

function voceControllo(x) {
  const [c, s] = SEGNI[x.esito];
  const visto = x.visto === null ? 'non scritta' : `${euro(x.visto)} in busta`;
  const atteso = x.atteso === null ? '' : `, ${euro(x.atteso)} secondo le regole`;
  return `<li class="${c}"><span class="segno" aria-hidden="true">${s}</span><div><b>${esc(x.nome)}</b>: ${visto}${atteso}<small>${esc(x.testo)}${fonte(x.fonte)}${x.visto === null ? vai(CAMPO[x.id], 'Scrivila') : ''}</small></div></li>`;
}

function controlloPannello(e) {
  const k = e.controllo;
  if (!k) return '';
  const nota = `${k.altre ? `Tolti ${euro(k.altre)} di altre trattenute. ` : ''}${k.esenti ? `Aggiunti ${euro(k.esenti)} non tassati. ` : ''}${k.lette < 7 ? 'Per le voci che non hai scritto uso la stima' : ''}`;
  return `<section class="pannello" aria-labelledby="t-ctrl"><div class="occhiello">Il controllo, voce per voce</div><h2 id="t-ctrl">Che cosa torna e che cosa no</h2>
    <ul class="controlli">${k.voci.map(voceControllo).join('')}</ul>
    <div class="scorri"><table class="tabella-conto"><tbody>
      ${riga('Netto che risulta dalle voci', euro(k.calcolato), nota)}
      ${riga('Netto in busta', euro(k.netto))}
      ${riga('Differenza', `${k.differenza > 0 ? '+ ' : ''}${euro(k.differenza)}`, '', 'tot')}
    </tbody></table></div>
  </section>
  ${k.cause.length ? `<section class="pannello" aria-labelledby="t-cause"><div class="occhiello">Prima di pensare a un errore</div><h2 id="t-cause">Che cosa può spiegare la differenza</h2>
    <ul class="conto-righe">${k.cause.map((c) => `<li><b>${esc(c.titolo)}.</b> ${esc(c.testo)}${c.fonte ? fonte(c.fonte) : ''}${c.link ? ` <a href="${esc(altro(c.link))}">${esc(VICINI[c.link])}</a>` : ''}</li>`).join('')}</ul>
    <p class="aiuto">Se trovi la riga, scrivila tra le altre trattenute o tra i rimborsi: rifaccio il conto.${vai('b_altre', 'Altre trattenute')}${vai('b_esenti', 'Rimborsi')}</p></section>` : ''}`;
}

const righeScaletta = (e) => [...e.scaletta].sort((a, b) => (a[ordine.k] - b[ordine.k]) * ordine.verso).map((x) => `<tr><td class="n">${tondi(x.lordo)}</td><td class="n">${tondi(x.netto)}</td><td class="n">${tondi(x.annuo)}</td></tr>`).join('');

function aumentoPannello(e) {
  const a = e.aumento;
  if (!a) return '';
  const n = a.rinnovo;
  return `<section class="pannello" aria-labelledby="t-aum"><div class="occhiello">In un anno, con la tassazione ordinaria</div><h2 id="t-aum">Dove va l'aumento</h2>
    <div class="scorri"><table class="tabella-conto"><tbody>
      ${riga('Aumento lordo', `+ ${euro(a.lordo)}`)}
      ${a.righe.map((x) => riga(esc(x.nome), `${x.euro > 0 ? '+ ' : ''}${euro(x.euro)}`)).join('')}
      ${riga('Ti restano', euro(a.netto), `Circa ${tondi(a.perMensilita.netto)} su ${tondi(a.perMensilita.lordo)} per ogni mensilità`, 'tot')}
    </tbody></table></div>
    <p class="aiuto">Quando il reddito sale, detrazioni e bonus possono scendere: è il motivo per cui resta meno di quanto dice lo scaglione.</p>
    ${n?.esito === 'si' ? `<h3>Se è un rinnovo del contratto collettivo: il 5%</h3><p>L'aumento pagato nel 2026 si tassa al ${P.rinnovi.aliquota}% al posto di IRPEF e addizionali: ${euro(n.imposta)} di imposta, dopo ${euro(n.contributi)} di contributi. <b>Ti restano ${euro(n.netto)}</b> invece di ${euro(a.netto)}. Lo applica il datore, salvo tua rinuncia scritta.${fonte('rinnovi')}</p>` : ''}
    ${n?.esito === 'no' ? `<p>L'imposta del ${P.rinnovi.aliquota}% sui rinnovi vale fino a ${P.rinnovi.reddito.toLocaleString('it-IT')} euro di reddito da lavoro nel 2025: per te l'aumento si tassa a scaglioni.${fonte('rinnovi')}</p>` : ''}
    ${n?.esito === 'dato' ? `<p>Per l'imposta del ${P.rinnovi.aliquota}% sui rinnovi manca il tuo reddito del 2025.${vai('reddito_2025_ok', 'Rispondi')}</p>` : ''}
    <h3>Altri aumenti, con la tua paga</h3>
    <div class="scorri"><table class="tabella-conto ordinabile" id="tab-aumenti"><thead><tr><th class="n" data-k="lordo"><button type="button">Lordi al mese</button></th><th class="n" data-k="netto"><button type="button">Netti al mese</button></th><th class="n" data-k="annuo"><button type="button">Netti in un anno</button></th></tr></thead><tbody>${righeScaletta(e)}</tbody></table></div>
  </section>`;
}

function letteraPannello(r, e) {
  if (e.caso !== 'controllo') return '';
  const p = e.prescrizione;
  return `<section class="pannello" aria-labelledby="t-lett"><div class="occhiello">La lettera al datore di lavoro</div><h2 id="t-lett">${esc(oggetto(r))}</h2>
    <p>Prima chiedi a voce o per email all'ufficio paghe. Se non basta, manda questa per PEC o raccomandata con ricevuta di ritorno. I campi gialli sono da completare; la firma è tua.${vai('lettera', 'Cambia lettera')}</p>
    <div class="foglio" id="foglio">${lettera(r, e)}</div>
    <div class="azioni-doc">
      <button type="button" class="btn btn-primario" id="copia">Copia il testo</button>
      <button type="button" class="btn" id="stampa">Stampa o salva in PDF</button>
      ${r.pec_datore ? '<a class="btn" id="posta" href="#">Apri nella posta</a>' : ''}
      <span class="esito-copia" id="esito-copia" role="status"></span>
    </div></section>
  <section class="pannello" aria-labelledby="t-presc"><div class="occhiello">I tempi</div><h2 id="t-presc">Hai cinque anni</h2>
    <p>Le differenze di stipendio si prescrivono in cinque anni.${fonte('prescrizione')} Da quando si contano dipende dal tipo di rapporto: i dettagli sono in <a href="${esc(altro('lavoro'))}">Lavoro: i tuoi diritti</a>. Per prudenza contali dal giorno di paga. Una richiesta scritta li fa ripartire da capo.${fonte('interruzione')}</p>
    ${p ? `<ul class="scadenze"><li><span class="quando">${esc(lungo(p))}</span><span class="cosa"><b>Ultimo giorno prudente per questa busta</b>${pulsantiCalendario({ titolo: 'Busta paga: chiedere le differenze per iscritto', data: p, descrizione: 'Cinque anni dal giorno di paga (codice civile, art. 2948 n. 4). Promemoria creato con «Leggo la mia busta paga».', anticipo: 30 }, { conIcs: !incorporata() })}</span></li></ul>` : `<p>Scrivi quando ti hanno pagato e calcolo la data.${vai('data_pagamento', 'Scrivi la data')}</p>`}
    <p>Anche i contributi non versati hanno un termine di cinque anni: controlla l'estratto conto sul sito dell'INPS.${fonte('contributi5')} Se non ti pagano lo stipendio o serve l'Ispettorato, passa a <a href="${esc(altro('lavoro'))}">Lavoro: i tuoi diritti</a>.</p></section>`;
}

const glossario = () => `<section class="pannello" aria-labelledby="t-glo"><div class="occhiello">Glossario</div><h2 id="t-glo">Che cosa vuol dire</h2>
  <details${apertoGlossario ? ' open' : ''} id="glossario"><summary>Le ${GLOSSARIO.length} voci della busta paga, spiegate</summary><dl class="glossario">${GLOSSARIO.map(([t, x, f]) => `<div><dt>${esc(t)}</dt><dd>${esc(x)}${f ? fonte(f) : ''}</dd></div>`).join('')}</dl></details></section>`;

// ---------- disegno ----------

async function disegna(r, stato) {
  $('#avviso-esempio').hidden = !stato.esempio;
  const giro = Symbol('giro');
  ultimo = giro;
  let comune = null;
  if (comuneScelto) {
    try { comune = preparaComune(await statoDati(), comuneScelto.riga, comuneScelto.scheda); } catch { comune = null; }
    if (ultimo !== giro) return;
  }
  // l'aliquota comunale si chiede solo quando i dati pubblicati non bastano
  const serve = !!comune && (!comune.add || comune.add.da_verificare === true);
  if (serve !== (r._serve_aliquota === true)) { r._serve_aliquota = serve; modulo.aggiorna(); return; }
  const e = valutaBusta(r, { comune });
  const manca = e.servono.length ? `<p>${e.servono.map((s) => vai(s.id)).join('<br>')}</p>` : '';
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="${esc(e.verdetto.tono)}">
      <div class="occhiello">${e.servono.length ? 'Inizia da qui' : `Stima con le regole del ${e.anno}${comune ? ` · ${esc(comune.nome)}` : ''}`}</div>
      <p class="titolo">${esc(e.verdetto.titolo)}</p>
      <p>${esc(e.verdetto.testo)}</p>${manca}
    </section>
    ${controlloPannello(e)}
    ${aumentoPannello(e)}
    ${e.annuo && e.caso !== 'aumento' ? mesePannello(e) : ''}
    ${e.annuo ? contoPannello(e) : ''}
    ${letteraPannello(r, e)}
    ${e.annuo && e.caso === 'netto' ? tfrPannello(e) : ''}
    ${e.note.length ? `<section class="pannello"><div class="occhiello">Su questo conto</div><ul class="conto-righe">${e.note.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>` : ''}
    ${glossario()}
    <section class="pannello" data-tono="forse"><div class="occhiello">Da sapere</div><ul class="conto-righe">${e.avvertenze.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>
    <section class="pannello"><div class="occhiello">Fonti, verificate il ${esc(lungo(VERIFICATO))}</div><ul class="fonti">${e.fonti.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a></li>`).join('')}</ul></section>`;
  attiva(r, e);
}

function attiva(r, e) {
  const esito = $('#esito');
  $$('[data-vai]', esito).forEach((b) => b.addEventListener('click', () => vaiAllaDomanda(b.dataset.vai)));
  $$('[data-ics]', esito).forEach((b) => b.addEventListener('click', () => scaricaIcs(JSON.parse(b.dataset.ics))));
  $('#glossario')?.addEventListener('toggle', (ev) => { apertoGlossario = ev.target.open; });
  $('#copia')?.addEventListener('click', () => copia(testoDa($('#foglio').innerHTML), $('#esito-copia')));
  $('#stampa')?.addEventListener('click', () => stampa($('#foglio').innerHTML));
  const posta = $('#posta');
  if (posta) posta.href = mailto(r.pec_datore, oggetto(r), testoDa($('#foglio').innerHTML));
  const t = $('#tab-aumenti');
  if (!t) return;
  const segna = () => $$('th', t).forEach((th) => { th.removeAttribute('aria-sort'); if (th.dataset.k === ordine.k) th.setAttribute('aria-sort', ordine.verso > 0 ? 'ascending' : 'descending'); });
  segna();
  $$('th button', t).forEach((b) => b.addEventListener('click', () => {
    const k = b.closest('th').dataset.k;
    ordine = { k, verso: ordine.k === k ? -ordine.verso : 1 };
    segna();
    $('tbody', t).innerHTML = righeScaletta(e);
  }));
}

// ---------- esempi, memoria, foto ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const es = ESEMPI[b.dataset.esempio];
  await scegli(es.istat, { aggiorna: false }).catch(() => {});
  modulo.imposta(es.r, { esempio: true });
}));
const valido = (istat) => /^\d{6}$/.test(istat || '');
const ricordato = () => { try { return localStorage.getItem('busta-paga-comune'); } catch { return null; } };
$('#esci-esempio').addEventListener('click', async () => {
  const mio = ricordato();
  dimentica();
  if (valido(mio)) await scegli(mio, { aggiorna: false, ricorda: true }).catch(() => {});
  modulo.ricarica();
});
$('#cancella').addEventListener('click', () => { dimentica(); modulo.azzera(); });

(async () => {
  const daIndirizzo = leggiAncora().istat;
  const istat = valido(daIndirizzo) ? daIndirizzo : ricordato();
  if (valido(istat)) await scegli(istat).catch(() => modulo.aggiorna());
  else modulo.aggiorna();
})();
window.addEventListener('hashchange', () => { const { istat } = leggiAncora(); if (valido(istat) && istat !== comuneScelto?.riga[0]) scegli(istat).catch(() => {}); });

montaFoto({
  contenitore: $('#foto'), strumento: 'Leggo la mia busta paga', domande: DOMANDE, oggi: new Date().toISOString().slice(0, 10),
  cosa: 'la busta paga di un mese',
  note: 'Imposta caso = controllo. Leggi mese e anno, paga lorda fissa, totale competenze, contributi trattenuti, imponibile fiscale, IRPEF lorda, detrazioni, IRPEF netta, trattamento integrativo e somma del cuneo, addizionali, altre trattenute, netto. Non trascrivere nome, codice fiscale, indirizzo, IBAN o dati del datore di lavoro.',
  alRisultato: (r) => modulo.imposta({ ...modulo.risposte, caso: 'controllo', ...r }),
});
