import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Il bilancio del mio Comune: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Il bilancio del mio Comune: si apre dal codice ISTAT e i controlli vengono dalle regole dello strumento', async () => {
  const l = leggi(caso, 'come spende i soldi il comune di Bari?');
  assert.deepEqual(porta(caso, l.risposte), { href: 'bilancio-comune/#istat=072006', chiave: null, risposte: l.risposte });
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s.length, 3);
  assert.match(s[0].titolo, /^Su 100 euro spesi nel \d{4}/);
  assert.ok(s.every((x) => x.fonte));
});

test('sportello di Il bilancio del mio Comune: in Sardegna il file è quello della provincia ISTAT', async () => {
  const l = leggi(caso, 'il bilancio comunale di Cagliari');
  assert.equal(l.risposte.sigla, 'CA');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 2 && !/non c'è un rendiconto/.test(s[0].titolo), JSON.stringify(s));
});
