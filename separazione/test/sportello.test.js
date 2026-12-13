import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Separazione e divorzio: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Separazione e divorzio: la data del divorzio calcolata dal motore', async () => {
  const l = leggi(caso, 'ci siamo separati in comune il 10 giugno, siamo d\'accordo e non abbiamo figli');
  assert.equal(l.risposte.data_separazione, '2026-06-10');
  assert.equal(l.risposte.tipo_separazione, 'comune');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 1 && s.length <= 3, JSON.stringify(s));
  // 10 giugno + 6 mesi = 10 dicembre, il divorzio dal giorno dopo
  assert.match(s[0].titolo, /^11 dicembre 2026: da questo giorno si può chiedere il divorzio/);
  for (const x of s) assert.ok(x.fonte, 'ogni scoperta ha la sua norma');
});

test('sportello di Separazione e divorzio: con la violenza, prima il 1522', async () => {
  const l = leggi(caso, 'mio marito mi picchia e voglio separarmi, abbiamo un bambino');
  assert.equal(l.risposte.violenza, true);
  assert.match(caso.riassunto(l.risposte, {}), /1522/);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /1522/);
});

test('sportello di Separazione e divorzio: «separazione dei beni» non è la separazione della coppia', () => {
  const l = leggi(caso, 'siamo sposati in separazione dei beni e vorremmo comprare casa');
  assert.equal(l.risposte.regime, 'separazione');
  assert.equal(l.risposte.fase, undefined);
});
