// Interfaccia di «I rischi del mio territorio». Tutto gira nel browser: il Comune che scrivi non esce da qui
// (resta solo sul tuo dispositivo, per ritrovarlo la prossima volta).
import { $, $$, esc, archivio, copia } from '../src/comune/interfaccia.js';
import { indicizza, cerca, rischiComune, numero, pc, dataLunga, VERIFICATO } from '../src/regole.js';

const memoria = archivio('rischi-v1');
let indice = null;
const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const carica = async () => {
  if (!indice) { const [c, k] = await Promise.all([json('dati/comuni.json'), json('dati/confronto.json')]); indice = indicizza(c, k, {}); }
  return indice;
};
const caricaProvincia = async (sigla) => { if (!indice.province[sigla]) indice.province[sigla] = await json(`dati/p/${encodeURIComponent(sigla)}.json`); };
const altroStrumento = (nome) => $(`.famiglia a[data-strumento="${nome}"]`)?.getAttribute('href') || `../${nome}/`;

// ---------- la ricerca del Comune ----------

$('#questionario').innerHTML = `
  <section class="sezione" id="s-comune">
    <h2>Il tuo Comune</h2>
    <div class="domanda cerca-ente">
      <label for="cerca-comune">Scrivi il nome del Comune</label>
      <input type="text" id="cerca-comune" placeholder="es. L'Aquila, Ferrara, Pozzuoli" autocomplete="off" aria-controls="risultati-comuni" enterkeyhint="search">
      <ul class="risultati-enti" id="risultati-comuni" hidden></ul>
    </div>
    <p class="aiuto">Se ci sono più Comuni con lo stesso nome, aggiungi la sigla della provincia: «Castro LE».</p>
  </section>`;
const campo = $('#cerca-comune'), lista = $('#risultati-comuni');
const largo = document.createElement('div');
largo.id = 'rischi';
largo.setAttribute('aria-live', 'polite');
$('main.corpo').after(largo);

let attesa, trovati = [];
campo.addEventListener('focus', () => { carica().catch(() => {}); });
campo.addEventListener('input', () => { clearTimeout(attesa); attesa = setTimeout(suggerisci, 120); });
campo.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); if (trovati[0]) scegli(trovati[0]); }
  if (e.key === 'ArrowDown') { e.preventDefault(); $('button', lista)?.focus(); }
});

async function suggerisci() {
  const q = campo.value;
  if (q.trim().length < 2) { lista.hidden = true; return; }
  lista.hidden = false;
  if (!indice) lista.innerHTML = '<li><button type="button" disabled>Carico l\'elenco dei Comuni…</button></li>';
  try {
    trovati = cerca(await carica(), q, 8);
    lista.innerHTML = trovati.length
      ? trovati.map((r, i) => `<li><button type="button" data-i="${i}">${esc(r.nome)}<small>${esc(`${r.sigla} · ${r.regioneNome}`)}</small></button></li>`).join('')
      : '<li><button type="button" disabled>Nessun Comune con questo nome: controlla come è scritto.</button></li>';
    $$('[data-i]', lista).forEach((b) => b.addEventListener('click', () => scegli(trovati[Number(b.dataset.i)])));
  } catch {
    lista.innerHTML = '<li><button type="button" disabled>Non riesco a caricare l\'elenco. Riprova tra poco.</button></li>';
  }
}

async function scegli(riga, scorri = true) {
  lista.hidden = true;
  campo.value = `${riga.nome} (${riga.sigla})`;
  memoria.scrivi({ istat: riga.istat });
  $('#esito').innerHTML = '<section class="pannello"><p>Carico i dati della provincia…</p></section>';
  try {
    await caricaProvincia(riga.sigla);
    mostra(rischiComune(indice, riga.istat), scorri);
  } catch {
    $('#esito').innerHTML = '<section class="pannello" data-tono="forse"><p>Non riesco a caricare i dati di questa provincia. Riprova tra poco.</p></section>';
  }
}

// ---------- l'esito ----------

const link = (url, testo, cls = 'link') => (url ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(testo)}</a>` : '');
const fonteLink = (f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titolo)}</a>`;
const elencoFonti = (fonti) => (fonti?.length ? `<ul class="fonti">${fonti.map((f) => `<li>${fonteLink(f)}</li>`).join('')}</ul>` : '');
const servedato = (t) => `<p class="serve-dato">${esc(t)}</p>`;

/** La tabella di frane o alluvioni: una riga per elemento esposto, una colonna per classe. */
function tabellaClassi(d, classi, conP3P4) {
  const testa = `<tr><th scope="col">Nel Comune</th><th scope="col" class="n">Totale</th>${classi.map(([c, nome]) => `<th scope="col" class="n"><abbr title="pericolosità ${esc(nome)}">${esc(c)}</abbr></th>`).join('')}${conP3P4 ? '<th scope="col" class="n">P3 e P4</th>' : ''}</tr>`;
  const cella = (x) => (x === null || x === undefined ? '<td class="n">—</td>' : `<td class="n">${numero(x.n)}${x.pc !== null && x.pc !== undefined ? `<small>${pc(x.pc)}</small>` : ''}</td>`);
  const righe = d.righe.map((r) => `<tr><th scope="row">${esc(r.etichetta)}</th><td class="n">${numero(r.totale)}</td>${r.classi.map(cella).join('')}${conP3P4 ? cella(r.p3p4) : ''}</tr>`).join('');
  return `<div class="scorri"><table class="classi"><thead>${testa}</thead><tbody>${righe}</tbody></table></div>`;
}

function barre(r) {
  const voci = [['Il Comune', r.valore, 'c'], ['Mediana della Regione', r.regione?.mediana, 'm'], [`Mediana dei Comuni con altitudine ${r.simili?.fascia || ''}`.trim(), r.simili?.mediana, 'm']]
    .filter(([, v]) => v !== null && v !== undefined);
  const max = Math.max(1, ...voci.map(([, v]) => v));
  return `<div class="barre" role="list">${voci.map(([e, v, k]) => `<div class="barra" role="listitem"><span class="b-etichetta">${esc(e)}</span><span class="b-traccia"><span class="b-pieno b-${k}" style="width:${Math.max(0.5, (v / max) * 100).toFixed(1)}%"></span></span><span class="b-valore">${pc(v)}</span></div>`).join('')}</div>`;
}

const frase = (r, chi) => (r && r.relazione ? `${r.relazione === 'uguale' ? 'uguale alla' : `${r.relazione} della`} mediana ${chi}` : '');

function mostra(e, scorri = true) {
  if (e.errore) { $('#esito').innerHTML = `<section class="pannello" data-tono="forse"><p>${esc(e.errore)}</p></section>`; largo.innerHTML = ''; return; }
  const c = e.comune, s = e.sismica, f = e.frane, a = e.alluvioni;
  const voci = [
    ['terremoti', 'Terremoti', s.stato === 'ok' ? s.titolo : 'Serve un dato'],
    ['frane', 'Frane', f.stato === 'ok' ? (f.nessuna ? 'Nessun abitante in aree a pericolosità' : `${pc(f.righe[0].p3p4?.pc)} degli abitanti in P3 e P4`) : 'Serve un dato'],
    ['alluvioni', 'Alluvioni', a.stato === 'ok' ? (a.nessuna ? 'Nessun abitante in aree allagabili' : `${pc(a.righe[0].classi[1]?.pc)} degli abitanti nello scenario P2`) : 'Serve un dato'],
    ['vulcani', 'Vulcani', e.vulcani.length ? e.vulcani.map((v) => v.titolo).join(' · ') : 'Nessuna zona rossa ufficiale'],
  ];
  $('#esito').innerHTML = `
    <section class="pannello verdetto" data-tono="neutro">
      <p class="occhiello">${esc(`${c.nome} · ${c.sigla} · ${c.regioneNome}`)}</p>
      <p class="titolo">I rischi del territorio di ${esc(c.nome)}</p>
      <dl class="sintesi">${voci.map(([id, t, v]) => `<div><dt><a href="#r-${id}">${esc(t)}</a></dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <p class="aiuto">${c.abitanti ? `${numero(c.abitanti)} abitanti al 1° gennaio 2025 (ISTAT). ` : ''}Dati ufficiali, gli stessi per tutti i Comuni: dicono dove le mappe segnano un pericolo, non quanto è sicura una singola casa.</p>
      <p class="azioni-doc"><a class="btn" href="#r-fare">Cosa fare</a></p>
    </section>`;

  const conf = e.confronto;
  largo.innerHTML = `
    <section class="pannello livello" id="r-terremoti" aria-labelledby="t-terremoti" ${s.stato !== 'ok' ? 'data-tono="forse"' : ''}>
      <p class="occhiello">Terremoti</p>
      <h2 id="t-terremoti">${s.stato === 'ok' ? esc(s.titolo) : 'Zona sismica: serve un dato'}</h2>
      ${s.stato === 'ok' ? `<div class="scala-zone" aria-hidden="true">${[1, 2, 3, 4].map((z) => `<span class="${s.zone.includes(z) ? 'attiva' : ''}">Zona ${z}</span>`).join('')}</div>
        ${s.righe.map((t) => `<p>${esc(t)}</p>`).join('')}
        ${s.regione ? `<p class="nota">Nella Regione ${esc(c.regioneNome)}: ${[1, 2, 3, 4].filter((z) => s.regione.perZona[z]).map((z) => `${numero(s.regione.perZona[z])} Comuni in zona ${z}`).join(', ')}, su ${numero(s.regione.totale)} (contando per ogni Comune la zona più pericolosa presente).</p>` : ''}` : servedato(s.testo)}
      ${elencoFonti(s.fonti)}
    </section>

    <section class="pannello livello" id="r-frane" aria-labelledby="t-frane" ${f.stato !== 'ok' ? 'data-tono="forse"' : ''}>
      <p class="occhiello">Frane</p>
      <h2 id="t-frane">Chi vive e cosa c'è nelle aree a pericolosità da frana</h2>
      ${f.stato === 'ok' ? `<p>${esc(f.sintesi)}</p>
        ${f.nessuna ? '' : tabellaClassi(f, f.classi, true)}
        <p class="nota">Classi dei Piani di assetto idrogeologico: P4 molto elevata, P3 elevata, P2 media, P1 moderata, AA aree di attenzione (possibili dissesti non ancora classificati). Le classi sono separate. Percentuali sul totale del Comune; abitanti del Censimento 2021, ${esc(f.aggiornato)}.</p>` : servedato(f.testo)}
      <p class="nota">La parte di superficie del Comune in aree a pericolosità e le scuole non sono nei dati aperti per Comune che possiamo leggere: guarda la ${link(e.idrogeo, 'scheda del Comune sulla piattaforma IdroGEO di ISPRA')}.</p>
      ${elencoFonti(f.fonti)}
    </section>

    <section class="pannello livello" id="r-alluvioni" aria-labelledby="t-alluvioni" ${a.stato !== 'ok' ? 'data-tono="forse"' : ''}>
      <p class="occhiello">Alluvioni</p>
      <h2 id="t-alluvioni">Chi vive e cosa c'è nelle aree allagabili</h2>
      ${a.stato === 'ok' ? `<p>${esc(a.sintesi)}</p>
        ${a.nessuna ? '' : tabellaClassi(a, a.scenari, false)}
        <ul class="scenari">${a.scenari.map(([k, n, t]) => `<li><b>${esc(k)}</b> pericolosità ${esc(n)}: ${esc(t)}.</li>`).join('')}</ul>
        <p class="nota">Ogni colonna è uno scenario a sé: i numeri non vanno sommati. Abitanti del Censimento 2011, ${esc(a.aggiornato)}; le Autorità di bacino stanno aggiornando le mappe (terzo ciclo della direttiva alluvioni, aggiornamento previsto nel 2026).</p>` : servedato(a.testo)}
      ${elencoFonti(a.fonti)}
    </section>

    <section class="pannello livello" id="r-confronto" aria-labelledby="t-confronto">
      <p class="occhiello">Confronto</p>
      <h2 id="t-confronto">Rispetto agli altri Comuni</h2>
      ${conf.stato === 'ok' ? `<p class="aiuto">La mediana è il valore di mezzo: metà dei Comuni sta sopra, metà sotto. «Comuni simili» sono quelli con l'altitudine mediana del territorio nella stessa fascia${conf.altitudine !== null ? ` (qui ${numero(conf.altitudine)} m, fascia ${esc(conf.fascia)})` : ''}, perché frane e alluvioni dipendono anzitutto dalla forma del territorio.</p>
        ${conf.righe.map((r) => `<div class="indicatore"><h3>${esc(r.etichetta)}</h3>${barre(r)}<p class="nota">${esc([frase(r.regione, 'della Regione'), frase(r.simili, 'dei Comuni simili')].filter(Boolean).join('; ') || '')}${r.regione || r.simili ? '.' : ''}</p></div>`).join('')}
        <p class="nota">Un valore più alto della mediana non è un giudizio sul Comune: dice dove le mappe ufficiali segnano più aree a pericolosità.</p>` : servedato('Serve un dato: per questo Comune mancano gli indicatori per il confronto.')}
    </section>

    <section class="pannello livello" id="r-vulcani" aria-labelledby="t-vulcani">
      <p class="occhiello">Vulcani</p>
      <h2 id="t-vulcani">${e.vulcani.length ? 'Zone rosse e piani nazionali' : 'Nessuna zona rossa ufficiale'}</h2>
      ${e.vulcani.length ? e.vulcani.map((v) => `<div class="vulcano"><h3>${esc(v.titolo)}</h3><p>${v.intero ? `Tutto il territorio di ${esc(c.nome)} è nella zona.` : `Riguarda ${esc(v.parte)}.`} ${esc(v.testo)}</p><p class="nota">${esc(v.atto)}. IT-alert: ${v.itAlert === 'attivo' ? 'attivo per questo vulcano' : 'in sperimentazione fino al 31 dicembre 2026'}.</p><p>${link(v.url, 'Il piano sul sito del Dipartimento della Protezione Civile')}</p></div>`).join('')
        : '<p>Il Comune non è nella zona rossa del Vesuvio o dei Campi Flegrei, né nei piani nazionali delle isole di Vulcano e Stromboli. Sono le sole delimitazioni ufficiali per Comune: per gli altri vulcani (come l\'Etna) non c\'è un elenco di Comuni.</p>'}
    </section>

    <section class="pannello" id="r-fare" aria-labelledby="t-fare">
      <p class="occhiello">Cosa fare</p>
      <h2 id="t-fare">Quattro passi, gli stessi per tutti</h2>
      <ol class="passi">${e.cosaFare.map((p) => `<li id="f-${p.id}"><b>${esc(p.titolo)}.</b> ${esc(p.testo)}
        ${p.elenchi ? p.elenchi.map((l) => `<div class="comportamenti"><h3>${esc(l.titolo)}</h3><ul>${l.voci.map((v) => `<li>${esc(v)}</li>`).join('')}</ul><small>Fonte: ${fonteLink(l.fonte)} (Dipartimento della Protezione Civile, CC BY 4.0)</small></div>`).join('') : ''}
        ${p.richiesta ? `<div class="richiesta"><p class="aiuto">Cosa chiedere, da copiare nella richiesta:</p><p class="da-copiare">${esc(p.richiesta)}</p><p class="azioni-doc"><button type="button" class="btn" data-copia="${esc(p.id)}">Copia il testo</button><a class="btn btn-primario" href="${esc(altroStrumento('chiedo-gli-atti'))}">Chiedi il piano al Comune</a></p></div>` : ''}
        ${elencoFonti(p.fonti)}</li>`).join('')}</ol>
      <p class="azioni-doc"><a class="btn" href="${esc(altroStrumento('bilancio-comune'))}#istat=${esc(c.istat)}">Il bilancio del tuo Comune</a><a class="btn" href="${esc(altroStrumento('eletti'))}#istat=${esc(c.istat)}">Chi ti rappresenta</a></p>
    </section>
    <p class="fonti">Dati: ${Object.values(e.fonti).map((x) => `${link(x.url, x.titolo)}${x.licenza ? ` (${esc(x.licenza)})` : ''}${x.letto ? `, letto il ${esc(dataLunga(x.letto))}` : ''}`).join('; ')}. Scheda del Comune sulla piattaforma ISPRA: ${link(e.idrogeo, 'IdroGEO')}. Regole verificate il ${esc(dataLunga(VERIFICATO))}. Un dato sbagliato? ${link(`https://github.com/casaleggiodavide-stack/agenti-civici/issues/new?title=${encodeURIComponent(`I rischi del mio territorio: dato da correggere per ${c.nome} (${c.sigla})`)}`, 'Segnalalo')} (serve un account GitHub).</p>`;
  $$('[data-copia]', largo).forEach((b) => b.addEventListener('click', () => {
    const p = e.cosaFare.find((x) => x.id === b.dataset.copia);
    if (p?.richiesta) copia(p.richiesta, b);
  }));
  if (scorri) $('#esito').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

// ---------- esempi, memoria ----------

$$('[data-esempio]').forEach((b) => b.addEventListener('click', async () => {
  const idx = await carica();
  const r = cerca(idx, b.dataset.esempio, 1)[0];
  if (r) { $('#avviso-esempio')?.removeAttribute('hidden'); scegli(r); }
}));
$('#esci-esempio')?.addEventListener('click', () => { campo.value = ''; $('#esito').innerHTML = ''; largo.innerHTML = ''; $('#avviso-esempio')?.setAttribute('hidden', ''); campo.focus(); });
$('#cancella')?.addEventListener('click', () => { memoria.cancella(); campo.value = ''; $('#esito').innerHTML = ''; largo.innerHTML = ''; });

// Apertura diretta da un altro strumento: #istat=026086 (l'ancora non arriva al server)
async function apriDaAncora(primaVolta) {
  const ancora = /(?:^|[#&])istat=(\d{6})/.exec(location.hash)?.[1];
  const ultimo = ancora ? { istat: ancora } : primaVolta ? memoria.leggi({}) : null;
  if (ultimo?.istat) {
    const idx = await carica();
    const r = idx.righe.find((x) => x.istat === ultimo.istat);
    if (r) scegli(r, !primaVolta);
  }
}
apriDaAncora(true).catch(() => {});
addEventListener('hashchange', () => { apriDaAncora(false).catch(() => {}); });
