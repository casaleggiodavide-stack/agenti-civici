import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, prossima, domandeDi } from '../../sportello/src/motore.js';

const OGGI = '2026-12-19';

test('sportello di Mi devono dei soldi: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: termine e interessi vengono dal motore dello strumento', async () => {
  const l = leggi(caso, caso.esempi[0][0], OGGI);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /30 giugno 2035/);
  assert.match(s[1].titolo, /923\s€/);
  assert.match(s[2].titolo, /senza avvocato/);
});

test('sportello: fattura tra imprese con mora e 40 euro', async () => {
  const l = leggi(caso, caso.esempi[1][0], OGGI);
  assert.equal(l.risposte.data_scadenza, '2026-04-30');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[1].testo, /di mora e 40\s€/);
});

test('sportello: senza tipo la prima domanda è perché', async () => {
  const l = leggi(caso, 'mia cugina mi deve ancora 350 euro, niente di scritto', OGGI);
  assert.equal(prossima(caso, l.risposte, new Set(), await domandeDi(caso)).id, 'tipo');
});
