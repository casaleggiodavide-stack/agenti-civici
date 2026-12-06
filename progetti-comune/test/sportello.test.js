import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di I fondi europei nel mio Comune: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di I fondi europei nel mio Comune: si apre dal codice ISTAT, i numeri vengono da progettiComune', async () => {
  const l = leggi(caso, 'a Bari i fondi europei per le scuole come sono stati spesi?');
  assert.deepEqual(porta(caso, l.risposte), { href: 'progetti-comune/#istat=072006', chiave: null, risposte: l.risposte });
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /^A Bari ci sono [\d.]+ progetti con fondi europei/);
  assert.match(s[1].titolo, /^Scuola, università e ricerca/);
  assert.ok(s.every((x) => x.fonte));
});
