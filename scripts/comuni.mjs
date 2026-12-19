// Una pagina fissa per ogni Comune: quello che i dati pubblici dicono del Comune e a chi rivolgersi,
// con le stesse schede di «Per te» (per-te/src/regole.js) e quindi gli stessi numeri, le stesse fonti.
// Le pagine si possono trovare con un motore di ricerca e condividere: «Per te» resta la scheda personale.
//
// Non si salvano nel repository (sono quasi ottomila): le scrive il workflow «Pagine» a ogni pubblicazione.
// Uso: node scripts/comuni.mjs [--out <cartella del sito>] [--solo TV]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { riquadri, indicizza, conta, normalizza } from '../per-te/src/regole.js';
import { PREFETTURE } from '../faccio-ricorso/src/dati/prefetture.js';
import fontiReclami from '../reclami-pa/src/dati/fonti.js';
import { PRESTAZIONI } from '../mi-spetta/src/motore.js';

const radice = new URL('../', import.meta.url);
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const uscita = arg('--out') ? new URL(arg('--out').replace(/\/?$/, '/'), `file://${process.cwd()}/`) : radice;
const solo = arg('--solo');
// L'indirizzo pubblico del sito: lo stesso di scripts/vetrina.py.
export const BASE = 'https://casaleggiodavide-stack.github.io/agenti-civici/';
const SITO = 'Il Polpo civico';

const leggi = (p) => JSON.parse(readFileSync(new URL(p, radice), 'utf8'));
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const indirizzo = (nome, sigla) => `${normalizza(nome).replace(/ /g, '-')}-${sigla.toLowerCase()}`;

const CITTA = { OT: 'Olbia-Tempio', AO: 'Aosta', VS: 'Medio Campidano', OG: 'Ogliastra', SU: 'Sud Sardegna', ...Object.fromEntries(PREFETTURE.map((p) => [p.sigla, p.citta])) };
const GRUPPI = [['comune', 'Come va il Comune', 'I conti, gli appalti, le tasse locali e il territorio, accanto ai Comuni simili.'],
  ['diritti', 'A chi rivolgersi', 'Gli uffici giusti per le cose che capitano, con gli indirizzi già pronti.'],
  ['soldi', 'Soldi e aiuti dove abiti', 'Quello che cambia con la Regione in cui vivi.']];

function testa({ titolo, descrizione, percorso, prof, scheda }) {
  const url = BASE + percorso, img = `${BASE}comune/vetrina/polpo.jpg`;
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="${prof}comune/icona-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="${prof}comune/marchio.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${prof}comune/icona-180.png">
<title>${esc(titolo)}</title>
<meta name="description" content="${esc(descrizione)}">
<!--vetrina--><link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITO}">
<meta property="og:locale" content="it_IT">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(titolo.replace(` · ${SITO}`, ''))}">
<meta property="og:description" content="${esc(descrizione)}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(scheda).replace(/<\//g, '<\\/')}</script><!--/vetrina-->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Atkinson+Hyperlegible+Next:wght@400;600;800&family=Atkinson+Hyperlegible+Mono:wght@400;600&display=swap">
<link rel="stylesheet" href="${prof}comune/stile.css">
<link rel="stylesheet" href="${prof}comune/pagine/pagine.css">
<link rel="stylesheet" href="${prof}comuni/comuni.css">
</head>
<body>
<div class="max">
`;
}

const EDITORE = { '@type': 'Organization', name: 'Associazione Gianroberto Casaleggio', url: 'https://www.gianrobertocasaleggio.com/' };
const banda = (prof, briciole) => `  <div class="banda-sostieni"><span><a href="${prof}">← ${SITO}</a>${briciole}</span><span>Promosso dall'<a href="https://www.gianrobertocasaleggio.com/" target="_blank" rel="noopener">Associazione Gianroberto Casaleggio</a></span></div>\n`;
const piede = (nota) => `  <footer class="piede">
    <p class="crediti">${SITO} è promosso dall'<a href="https://www.gianrobertocasaleggio.com/" target="_blank" rel="noopener">Associazione Gianroberto Casaleggio</a>, senza fini di lucro. Gli strumenti sono gratuiti, senza pubblicità e senza tracciamento: vivono grazie a chi li sostiene. <a class="sostieni" href="https://www.gianrobertocasaleggio.com/donazioni/" target="_blank" rel="noopener">Sostieni l'iniziativa</a></p>
    <p>${nota}</p>
  </footer>
</div>
</body>
</html>
`;

function azione(a, prof) {
  if (a.href) return `<a class="btn" href="${esc(a.href)}" target="_blank" rel="noopener">${esc(a.testo)}</a>`;
  return `<a class="btn" href="${prof}${esc(a.strumento)}/${a.ancora ? `#${esc(a.ancora)}` : ''}">${esc(a.testo || 'Apri lo strumento')}</a>`;
}

function paginaComune(c, schede, oggi) {
  const prof = '../../', percorso = `comuni/${indirizzo(c.nome, c.sigla)}/`;
  const sezioni = GRUPPI.map(([g, titolo, sotto]) => {
    const sue = schede.filter((r) => r.gruppo === g);
    if (!sue.length) return '';
    return `  <section class="capitolo" aria-labelledby="t-${g}">
    <h2 id="t-${g}">${titolo}${g === 'diritti' ? ` a ${esc(c.nome)}` : ''}</h2>
    <p>${sotto}</p>
    <div class="riquadri">
${sue.map((r) => `      <article class="riquadro"><div class="occhiello">${esc(r.etichetta)}</div><h3>${esc(r.titolo)}</h3><p>${esc(r.testo || '')}</p>${r.fonte ? `<p class="fonte">Fonte: ${esc(r.fonte)}</p>` : ''}<div class="mosse">${(r.azioni || []).map((a) => azione(a, prof)).join('')}</div></article>`).join('\n')}
    </div>
  </section>\n`;
  }).join('');
  const temi = [...new Set(schede.filter((r) => r.gruppo === 'comune').map((r) => r.etichetta.replace(/ \d{4}.*$/, '').toLowerCase()))].slice(0, 6).join(', ');
  const descrizione = `Comune di ${c.nome} (${c.sigla}): ${temi || 'servizi e uffici'}, chi raccoglie i rifiuti e a chi scrivere. Dati pubblici, ognuno con la sua fonte.`;
  const titolo = `${c.nome} (${c.sigla}): bilancio, appalti, rifiuti, IMU e uffici del Comune · ${SITO}`;
  const scheda = { '@context': 'https://schema.org', '@type': 'WebPage', name: `${c.nome}: i dati pubblici del Comune`, url: BASE + percorso, inLanguage: 'it', description: descrizione,
    about: { '@type': 'City', name: c.nome, containedInPlace: { '@type': 'AdministrativeArea', name: c.regione } }, isPartOf: { '@type': 'WebSite', name: SITO, url: BASE }, publisher: EDITORE };
  return testa({ titolo, descrizione, percorso, prof, scheda })
    + banda(prof, ` · <a href="../">Tutti i Comuni</a> · <a href="../p/${c.sigla.toLowerCase()}/">${esc(CITTA[c.sigla] || c.sigla)} (${c.sigla})</a>`)
    + `  <header class="storie-testa comune-testa">
    <img class="logo-polpo" src="${prof}comune/marchio.svg" alt="" width="110" height="110">
    <div>
      <div class="occhiello">Comune · ${esc(CITTA[c.sigla] || c.sigla)} (${c.sigla}) · ${esc(c.regione)}</div>
      <h1>${esc(c.nome)}</h1>
      <p>Quello che i dati pubblici dicono del Comune di ${esc(c.nome)}, e a chi rivolgersi quando serve. Ogni numero ha la sua fonte; i confronti sono con i Comuni simili, senza giudizi.</p>
      <p class="comune-per-te"><a class="btn btn-primario" href="${prof}per-te/" data-comune="${esc(c.nome)}">Fai la tua scheda di ${esc(c.nome)}</a> <span>Aggiunge gli aiuti per la tua famiglia. Resta sul tuo dispositivo.</span></p>
    </div>
  </header>
${sezioni}  <script>document.querySelector('[data-comune]').addEventListener('click', (e) => { try { sessionStorage.setItem('polpo-per-te-cerca', e.currentTarget.dataset.comune); } catch { /* niente */ } });</script>
` + piede(`Non è un sito del Comune né della pubblica amministrazione. Pagina preparata il ${oggi.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' })} dai dati pubblici indicati in ogni riquadro: la data di ogni dato è nello strumento collegato. Un indicatore non è un illecito.`);
}

function paginaProvincia(sigla, regione, comuni) {
  const prof = '../../../', percorso = `comuni/p/${sigla.toLowerCase()}/`, citta = CITTA[sigla] || sigla;
  const titolo = `I Comuni della provincia ${sigla} (${citta}): dati pubblici e uffici · ${SITO}`;
  const descrizione = `${comuni.length} Comuni della provincia ${sigla} (${citta}, ${regione}): per ognuno bilancio, appalti, rifiuti, IMU, scuole, rischi e gli uffici a cui rivolgersi.`;
  const scheda = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: titolo.replace(` · ${SITO}`, ''), url: BASE + percorso, inLanguage: 'it', description: descrizione, isPartOf: { '@type': 'WebSite', name: SITO, url: BASE }, publisher: EDITORE };
  return testa({ titolo, descrizione, percorso, prof, scheda }) + banda(prof, ' · <a href="../../">Tutti i Comuni</a>')
    + `  <header class="storie-testa comune-testa">
    <img class="logo-polpo" src="${prof}comune/marchio.svg" alt="" width="110" height="110">
    <div><div class="occhiello">${esc(regione)}</div><h1>${esc(citta)} (${sigla})</h1><p>${comuni.length} Comuni: scegli il tuo.</p></div>
  </header>
  <section class="capitolo"><ul class="elenco-comuni">
${comuni.map((c) => `    <li><a href="../../${indirizzo(c.nome, c.sigla)}/">${esc(c.nome)}</a></li>`).join('\n')}
  </ul></section>
` + piede('Non è un sito della pubblica amministrazione. I dati vengono dalle fonti pubbliche indicate in ogni pagina.');
}

function paginaIndice(perRegione, quanti) {
  const prof = '../', percorso = 'comuni/';
  const titolo = `Tutti i Comuni d'Italia: dati pubblici e uffici, uno per uno · ${SITO}`;
  const descrizione = `${quanti.toLocaleString('it-IT')} Comuni: per ognuno bilancio, appalti, rifiuti, IMU, addizionali, fondi europei, scuole, rischi e gli uffici a cui rivolgersi. Dati pubblici con la fonte.`;
  const scheda = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Tutti i Comuni', url: BASE + percorso, inLanguage: 'it', description: descrizione, isPartOf: { '@type': 'WebSite', name: SITO, url: BASE }, publisher: EDITORE };
  const regioni = [...perRegione.keys()].sort((a, b) => a.localeCompare(b, 'it'));
  return testa({ titolo, descrizione, percorso, prof, scheda }) + banda(prof, '')
    + `  <header class="storie-testa comune-testa">
    <img class="logo-polpo" src="${prof}comune/marchio.svg" alt="" width="110" height="110">
    <div><div class="occhiello">${SITO} · dove abiti</div><h1>Tutti i Comuni</h1>
      <p>Una pagina per ogni Comune d'Italia: come vanno i conti e gli appalti, chi raccoglie i rifiuti, quanto si paga di IMU, e gli uffici a cui rivolgersi. Ogni numero con la sua fonte.</p></div>
  </header>
  <section class="capitolo" aria-labelledby="t-cerca">
    <h2 id="t-cerca">Cerca il tuo Comune</h2>
    <div class="cerca-comune"><label class="sr-only" for="cerca">Il nome del Comune</label><input id="cerca" type="search" placeholder="es. Treviso" autocomplete="off" enterkeyhint="search"><ul id="trovati" class="elenco-comuni" hidden></ul></div>
  </section>
  <section class="capitolo" aria-labelledby="t-province">
    <h2 id="t-province">Oppure parti dalla provincia</h2>
${regioni.map((r) => `    <h3 class="regione">${esc(r)}</h3>\n    <ul class="elenco-comuni">${[...perRegione.get(r)].sort((a, b) => (CITTA[a[0]] || a[0]).localeCompare(CITTA[b[0]] || b[0], 'it')).map(([s, n]) => `<li><a href="p/${s.toLowerCase()}/">${esc(CITTA[s] || s)} (${s})</a> <small>${n}</small></li>`).join('')}</ul>`).join('\n')}
  </section>
  <script type="module">
  const campo = document.getElementById('cerca'), lista = document.getElementById('trovati');
  const norma = (s) => s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  let comuni = null;
  const carica = async () => (comuni ||= (await (await fetch('../per-te/dati/comuni.json')).json()).comuni.map(([, nome, sigla]) => ({ nome, sigla, n: norma(nome) })));
  campo.addEventListener('focus', carica, { once: true });
  campo.addEventListener('input', async () => {
    const q = norma(campo.value); lista.textContent = '';
    if (q.length < 2) { lista.hidden = true; return; }
    const tutti = await carica();
    const trovati = [...tutti.filter((c) => c.n.startsWith(q)), ...tutti.filter((c) => !c.n.startsWith(q) && c.n.includes(q))].slice(0, 12);
    for (const c of trovati) { const li = document.createElement('li'), a = document.createElement('a'); a.href = c.n.replace(/ /g, '-') + '-' + c.sigla.toLowerCase() + '/'; a.textContent = c.nome + ' (' + c.sigla + ')'; li.append(a); lista.append(li); }
    if (!trovati.length) { const li = document.createElement('li'); li.textContent = 'Nessun Comune con questo nome.'; lista.append(li); }
    lista.hidden = false;
  });
  </script>
` + piede('Non è un sito della pubblica amministrazione. I dati vengono dalle fonti pubbliche indicate in ogni pagina.');
}

const CSS = `/* Scritto da scripts/comuni.mjs. */
.comune-testa .logo-polpo { border-radius: 22px; }
.comune-per-te { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin-top: 16px !important; }
.comune-per-te span { font-size: var(--s-1); color: var(--inchiostro-3); }
.riquadro .occhiello { margin-bottom: -2px; }
.riquadro .fonte { font-size: var(--s-1); color: var(--inchiostro-3); }
.elenco-comuni { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 2px 24px; }
.elenco-comuni li { padding: 5px 0; border-bottom: 1px solid var(--riga-tenue); }
.elenco-comuni a { color: var(--inchiostro); text-decoration-color: var(--inchiostro-3); }
.elenco-comuni a:hover { text-decoration-color: var(--accento); text-decoration-thickness: 2px; }
.elenco-comuni small { color: var(--inchiostro-3); font-family: var(--cifre); font-size: 12px; }
h3.regione { font-family: var(--cifre); font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--inchiostro-3); margin: 26px 0 8px; font-weight: 500; }
.cerca-comune input { width: 100%; max-width: 460px; background: var(--carta); color: var(--inchiostro); border: 1px solid var(--inchiostro-3); border-radius: 999px; padding: 12px 20px; font-size: 18px; }
.cerca-comune ul { margin-top: 12px; }
`;

function scrivi(percorso, testo) {
  const u = new URL(percorso, uscita);
  mkdirSync(new URL('./', u), { recursive: true });
  writeFileSync(u, testo);
}

export function costruisci({ oggi = new Date() } = {}) {
  const dati = leggi('per-te/dati/comuni.json');
  const righe = indicizza(dati).righe;
  const perSigla = new Map();
  for (const c of righe) { if (!perSigla.has(c.sigla)) perSigla.set(c.sigla, []); perSigla.get(c.sigla).push(c); }
  const conteggi = new Map();
  const indirizzi = ['comuni/'];
  let scritte = 0;
  for (const [sigla, comuni] of perSigla) {
    if (solo && sigla !== solo) continue;
    const p = existsSync(new URL(`per-te/dati/p/${sigla}.json`, radice)) ? leggi(`per-te/dati/p/${sigla}.json`) : {};
    const r = existsSync(new URL(`per-te/dati/r/${sigla}.json`, radice)) ? leggi(`per-te/dati/r/${sigla}.json`) : {};
    const regione = comuni[0].regione;
    if (!conteggi.has(regione)) conteggi.set(regione, conta(PRESTAZIONI, regione));
    for (const c of comuni) {
      const t = { comune: c, x: p[c.istat] || {}, prefetture: PREFETTURE, difensori: fontiReclami.difensori || {}, conteggio: conteggi.get(regione), extra: r[c.istat] || [], oggi };
      const schede = riquadri(t, { famiglia: 'saltata' }, null);
      scrivi(`comuni/${indirizzo(c.nome, c.sigla)}/index.html`, paginaComune(c, schede, oggi));
      indirizzi.push(`comuni/${indirizzo(c.nome, c.sigla)}/`);
      scritte++;
    }
    scrivi(`comuni/p/${sigla.toLowerCase()}/index.html`, paginaProvincia(sigla, regione, comuni));
    indirizzi.push(`comuni/p/${sigla.toLowerCase()}/`);
  }
  const perRegione = new Map();
  for (const [sigla, comuni] of perSigla) { const reg = comuni[0].regione || 'Altro'; if (!perRegione.has(reg)) perRegione.set(reg, []); perRegione.get(reg).push([sigla, comuni.length]); }
  scrivi('comuni/index.html', paginaIndice(perRegione, righe.length));
  scrivi('comuni/comuni.css', CSS);
  const giorno = oggi.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  scrivi('sitemap-comuni.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indirizzi.map((i) => `  <url><loc>${BASE}${i}</loc><lastmod>${giorno}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  return { scritte, province: perSigla.size, indirizzi: indirizzi.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const t0 = Date.now();
  const r = costruisci();
  console.log(`${r.scritte} Comuni, ${r.province} province, ${r.indirizzi} indirizzi nella mappa (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
