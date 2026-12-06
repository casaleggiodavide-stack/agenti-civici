import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Per te: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Per te: dal Comune ai riquadri già calcolati', async () => {
  const l = leggi(caso, 'abito a Treviso, cosa c\'è per me?');
  assert.equal(l.risposte.regione, 'Veneto');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 2);
  assert.ok(s.some((x) => /Addizionali IRPEF/.test(x.titolo)));
});
