// Calendario, novità, «E adesso?», pagine dei Comuni e pagina d'ingresso: quello che tiene insieme il sito
// e fa tornare le persone. Se un test fallisce dopo una modifica, rilanciare lo script indicato nel messaggio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const radice = new URL('../../', import.meta.url);
const leggi = (p) => readFileSync(new URL(p, radice), 'utf8');
const esiste = (p) => existsSync(new URL(p, radice));

test('calendario: ogni file .ics è ben formato e ogni scadenza ha strumento e norma', () => {
  const dati = JSON.parse(leggi('calendario/dati/scadenze.json'));
  const ids = dati.scadenze.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'due scadenze con lo stesso id');
  for (const s of dati.scadenze) {
    assert.ok(esiste(`${s.strumento}/index.html`), `${s.id}: lo strumento ${s.strumento} non esiste`);
    assert.ok(s.norma && s.prova && s.testo && /^\d{4}-\d{2}-\d{2}$/.test(s.data), `${s.id}: manca norma, prova, testo o data`);
    assert.ok(s.profili.length && s.profili.every((p) => p in dati.profili && p !== 'tutte'), `${s.id}: profilo sconosciuto`);
  }
  for (const profilo of Object.keys(dati.profili)) {
    const ics = leggi(`calendario/${profilo}.ics`);
    assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'), `${profilo}.ics: inizio o fine`);
    const righe = ics.split('\r\n');
    for (const r of righe) assert.ok(Buffer.byteLength(r, 'utf8') <= 75, `${profilo}.ics: riga più lunga di 75 ottetti`);
    const eventi = ics.split('BEGIN:VEVENT').length - 1;
    assert.equal(eventi, ics.split('END:VEVENT').length - 1);
    const attesi = dati.scadenze.filter((s) => profilo === 'tutte' || s.profili.includes(profilo)).length;
    assert.equal(eventi, attesi, `${profilo}.ics: ${eventi} eventi, attesi ${attesi} (python3 -I -B scripts/calendario.py)`);
    assert.ok(eventi > 0);
    for (const m of ics.matchAll(/DTSTART;VALUE=DATE:(\d{8})\r\nDTEND;VALUE=DATE:(\d{8})/g)) assert.ok(m[2] > m[1], 'la fine viene dopo l\'inizio');
  }
  // la domenica sposta i contributi domestici al lunedì: 10 gennaio 2027 è domenica
  assert.match(leggi('calendario/colf-badanti.ics'), /DTSTART;VALUE=DATE:20270111/);
  assert.match(leggi('calendario/colf-badanti.ics'), /DTSTART;VALUE=DATE:20270410/);
});

test('novità: pagina, feed e ultime dicono le stesse cose', () => {
  const dati = JSON.parse(leggi('novita/dati.json'));
  const ultime = JSON.parse(leggi('novita/ultime.json')).voci;
  const feed = leggi('feed.xml'), pagina = leggi('novita/index.html');
  const piuRecente = dati.voci.map((v) => v.data).sort().at(-1);
  assert.equal(ultime[0].data, piuRecente, 'python3 -I -B scripts/novita.py');
  assert.equal(feed.split('<item>').length - 1, Math.min(40, dati.voci.length));
  for (const v of dati.voci) {
    assert.ok(['regola', 'strumento', 'lettura', 'gioco'].includes(v.tipo));
    if (v.tipo === 'regola') assert.ok(v.norma && v.prova && v.strumento, `${v.titolo}: una regola ha norma, prova e strumento`);
    const scritto = v.titolo.replaceAll('&', '&amp;').replaceAll("'", '&#x27;');
    assert.ok(pagina.includes(scritto), `${v.titolo}: non è nella pagina (python3 -I -B scripts/novita.py)`);
  }
});

test('«E adesso?»: ogni strumento del menu rimanda a tre strumenti che esistono', () => {
  let quanti = 0;
  for (const c of readdirSync(radice)) {
    if (!esiste(`${c}/index.html`)) continue;
    const s = leggi(`${c}/index.html`);
    if (!s.includes('<!--braccia-->') || ['assistente', 'per-te'].includes(c)) continue;
    const m = s.match(/<!--adesso-->([\s\S]*?)<!--\/adesso-->/);
    assert.ok(m, `${c}: manca «E adesso?» (python3 -I -B scripts/adesso.py)`);
    const link = [...m[1].matchAll(/href="\.\.\/([^"#]+)"/g)].map((x) => x[1]);
    assert.ok(link.length >= 5, `${c}: pochi collegamenti`);
    for (const l of link) assert.ok(esiste(`${l}index.html`), `${c}: ${l} non esiste`);
    assert.ok(!link.slice(0, 3).includes(`${c}/`), `${c}: rimanda a sé stesso`);
    quanti++;
  }
  assert.ok(quanti >= 70, `solo ${quanti} strumenti`);
});

test('pagina d\'ingresso: le scadenze e le novità sono quelle dei dati, i collegamenti esistono', () => {
  const casa = leggi('index.html');
  const prossime = JSON.parse(leggi('calendario/prossime.json')).scadenze;
  assert.equal(casa.split('<li data-giorno=').length - 1, prossime.length, 'python3 -I -B scripts/casa-polpo.py');
  for (const p of ['novita/', 'calendario/', 'in-classe/', 'per-chi-aiuta/']) {
    assert.ok(casa.includes(`href="${p}"`), `manca il collegamento a ${p}`);
    assert.ok(esiste(`${p}index.html`), `${p} non esiste`);
  }
  assert.equal(casa.split('class="br-apri"').length - 1, 8, 'le otto braccia');
});

test('Comuni: le pagine di una provincia si costruiscono, con vetrina e mappa', () => {
  const dove = mkdtempSync(join(tmpdir(), 'polpo-comuni-'));
  try {
    execFileSync(process.execPath, [fileURLToPath(new URL('scripts/comuni.mjs', radice)), '--out', dove, '--solo', 'AO'], { stdio: 'pipe' });
    const pagina = readFileSync(join(dove, 'comuni', 'aosta-ao', 'index.html'), 'utf8');
    assert.match(pagina, /<h1>Aosta<\/h1>/);
    assert.match(pagina, /<link rel="canonical" href="[^"]+\/comuni\/aosta-ao\/">/);
    assert.ok(pagina.split('class="riquadro"').length - 1 >= 6, 'pochi riquadri');
    assert.ok(!/undefined|\[object Object\]|NaN/.test(pagina), 'un valore non scritto');
    for (const m of pagina.matchAll(/href="\.\.\/\.\.\/([a-z-]+)\/(?:#[^"]*)?"/g)) assert.ok(esiste(`${m[1]}/index.html`), `strumento ${m[1]} inesistente`);
    const mappa = readFileSync(join(dove, 'sitemap-comuni.xml'), 'utf8');
    assert.ok(mappa.includes('/comuni/aosta-ao/</loc>') && mappa.includes('/comuni/p/ao/</loc>'));
    assert.ok(existsSync(join(dove, 'comuni', 'index.html')) && existsSync(join(dove, 'comuni', 'comuni.css')));
  } finally { rmSync(dove, { recursive: true, force: true }); }
});

test('Comuni: nessun indirizzo doppio', async () => {
  const { indirizzo } = await import('../../scripts/comuni.mjs');
  const comuni = JSON.parse(leggi('per-te/dati/comuni.json')).comuni;
  const visti = new Set(comuni.map(([, nome, sigla]) => indirizzo(nome, sigla)));
  assert.equal(visti.size, comuni.length);
});
