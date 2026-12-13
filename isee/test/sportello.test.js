import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { CAPOLUOGHI, sogliaCasa } from '../src/regole.js';

test('sportello di Il mio ISEE: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Il mio ISEE: i capoluoghi sono quelli dei dati dello strumento', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/sportello.js', import.meta.url), 'utf8');
  for (const [istat] of CAPOLUOGHI) assert.ok(src.includes(`'${istat}'`), istat);
});

test('sportello di Il mio ISEE: la soglia della casa e il caso dell\'ISEE corrente vengono dal motore', async () => {
  const l = leggi(caso, 'abitiamo a Milano in una casa di proprieta, siamo in tre con un figlio, vorrei stimare l\'isee');
  assert.equal(l.risposte.comune_casa, '015146');
  const s = await scoperte(caso, l.risposte, l.c);
  const casa = s.find((x) => /non conta fino a/.test(x.titolo));
  assert.ok(casa, JSON.stringify(s));
  assert.ok(casa.titolo.includes(sogliaCasa('familiari', 1, true).toLocaleString('it-IT')), casa.titolo);
  assert.match(casa.titolo, /120\.000/);
  const k = leggi(caso, 'mi hanno licenziato il 30 settembre, posso fare l\'isee corrente?');
  const sk = await scoperte(caso, k.risposte, k.c);
  assert.ok(sk.some((x) => x.tono === 'si' && /ISEE corrente/.test(x.titolo)), JSON.stringify(sk));
  assert.match(sk[0].fonte, /DPCM 159\/2013, art\. 9/);
});
