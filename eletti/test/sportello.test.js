import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Chi ti rappresenta: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Chi ti rappresenta: il Comune apre lo strumento con #istat= e il riquadro viene dallo strumento, senza liste né partiti', async () => {
  const l = leggi(caso, 'chi è il sindaco di Treviso?');
  assert.equal(porta(caso, l.risposte).href, 'eletti/#istat=026086');
  assert.equal(porta(caso, l.risposte).chiave, null);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /^Treviso\. Sindaco: /.test(x.titolo)), JSON.stringify(s));
  assert.doesNotMatch(JSON.stringify(s), /\blista\b|\bliste\b|partito|gruppo parlamentare/i);
});

test('sportello di Chi ti rappresenta: per il Parlamento la scadenza della legislatura dal motore', async () => {
  const l = leggi(caso, 'chi sono i miei deputati?');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /XIX legislatura/.test(x.testo)), JSON.stringify(s));
});
