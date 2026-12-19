import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Iscrivere i figli: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Iscrivere i figli: prima elementare, Comune nell\'ancora, scoperte dal motore', async () => {
  const l = leggi(caso, 'devo iscrivere a scuola mia figlia nata il 14 giugno 2021, va alla materna a Bologna', '2026-12-19');
  assert.equal(l.risposte.nascita, '2021-06-14');
  const p = porta(caso, l.risposte);
  assert.equal(p.href, 'iscrizioni/#istat=037006');
  assert.equal(p.chiave, 'iscrizioni-v1');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].tono, 'si');
  assert.match(s[0].titolo, /prima elementare/);
});

test('sportello di Iscrivere i figli: bonus nido calcolato dall\'ISEE e dalla retta', async () => {
  const l = leggi(caso, 'bonus nido: figlia nata il 3 novembre 2025, isee 22.000 euro, pago 420 euro al mese per 10 mesi', '2026-12-19');
  assert.deepEqual([l.risposte.isee, l.risposte.retta, l.risposte.mesi], [22000, 420, 10]);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /3\.272,70/);
});
