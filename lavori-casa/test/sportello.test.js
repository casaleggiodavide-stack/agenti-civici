import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Lavori in casa: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Lavori in casa: detrazione e rate calcolate dal motore', async () => {
  const l = leggi(caso, 'devo rifare il bagno nella casa dove abito, sono il proprietario, spendo 20.000 euro nel 2026 con bonifico parlante');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].tono, 'si');
  assert.match(s[0].titolo, /Detrai 10\.000 euro: 10 rate da 1\.000 euro/);
  assert.ok(s.some((x) => /31 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Lavori in casa: la sola caldaia a gas non dà detrazione, e la pompa di calore ha la scadenza ENEA', async () => {
  const a = leggi(caso, 'cambio la caldaia a condensazione nel 2026');
  const sa = await scoperte(caso, a.risposte, a.c);
  assert.ok(sa.some((x) => /Caldaia: niente detrazione/.test(x.titolo)), JSON.stringify(sa));
  const b = leggi(caso, 'pompa di calore da 8.000 euro pagata nel 2026, lavori finiti il 30 novembre');
  const sb = await scoperte(caso, b.risposte, b.c);
  assert.ok(sb.some((x) => /ENEA: 28 febbraio 2027/.test(x.titolo)), JSON.stringify(sb));
});
