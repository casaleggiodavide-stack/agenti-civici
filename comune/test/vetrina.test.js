// Ogni pagina pubblicata ha la sua vetrina (indirizzo canonico, anteprima, scheda) ed è nella mappa del sito.
// Se questo test fallisce dopo aver rigenerato una pagina: python3 -I -B scripts/vetrina.py
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';

const radice = new URL('../../', import.meta.url);
const FUORI = new Set(['dist', 'node_modules', 'docs', 'mcp', 'classifica', 'sentinella', 'scripts', 'comune', 'comuni']);
const DENTRO = new Set(['test', 'src', 'web', 'dati']);

function pagine(rel = '') {
  const out = [];
  // le pagine che rimandano soltanto a un'altra non hanno vetrina
  if (existsSync(new URL(rel + 'index.html', radice)) && !readFileSync(new URL(rel + 'index.html', radice), 'utf8').slice(0, 2000).includes('http-equiv="refresh"')) out.push(rel);
  for (const c of readdirSync(new URL(rel || './', radice))) {
    if (c.startsWith('.') || c.startsWith('_') || DENTRO.has(c) || (!rel && FUORI.has(c))) continue;
    if (statSync(new URL(rel + c, radice)).isDirectory()) out.push(...pagine(`${rel}${c}/`));
  }
  return out;
}

const elenco = pagine();
const mappa = readFileSync(new URL('sitemap.xml', radice), 'utf8');

test('vetrina: ogni pagina ha indirizzo canonico, anteprima e scheda', () => {
  assert.ok(elenco.length > 100);
  for (const p of elenco) {
    const s = readFileSync(new URL(p + 'index.html', radice), 'utf8');
    const m = s.match(/<!--vetrina-->([\s\S]*?)<!--\/vetrina-->/);
    assert.ok(m, `${p || 'home'}: manca la vetrina`);
    const canonico = m[1].match(/<link rel="canonical" href="([^"]+)">/)?.[1] || '';
    assert.ok(canonico.endsWith('/agenti-civici/' + p), `${p || 'home'}: indirizzo canonico sbagliato`);
    const img = m[1].match(/og:image" content="[^"]*\/agenti-civici\/([^"]+)"/)?.[1];
    assert.ok(img && existsSync(new URL(img, radice)), `${p || 'home'}: immagine dell'anteprima mancante`);
    assert.doesNotThrow(() => JSON.parse(m[1].match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1].replaceAll('<\\/', '</')), `${p || 'home'}: scheda non leggibile`);
    assert.ok(mappa.includes(`<loc>${canonico}</loc>`), `${p || 'home'}: non è nella mappa del sito`);
    const titolo = s.match(/<title>([^<]*)<\/title>/)[1];
    assert.ok(titolo.length <= 110, `${p || 'home'}: titolo troppo lungo (${titolo.length})`);
  }
});
