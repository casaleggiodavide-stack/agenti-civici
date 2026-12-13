import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Comprare casa: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Comprare casa: imposte con e senza prima casa calcolate dal motore', async () => {
  const l = leggi(caso, 'voglio comprare casa da un privato a 220.000 euro, e la mia prima casa, rendita catastale 650 euro');
  assert.equal(l.risposte.rendita, 650);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].tono, 'si');
  assert.match(s[0].titolo, /Con la prima casa paghi 4\.500 € di imposte invece di 19\.900 €/);
  assert.ok(s.some((x) => /prezzo-valore/.test(x.titolo) && /1\.602|75\.075/.test(x.testo + x.titolo)) || s.some((x) => /valore catastale/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Comprare casa: Fondo Consap per una famiglia numerosa e under 36 scaduto', async () => {
  const a = leggi(caso, 'abbiamo 4 figli, isee 38.000 euro, mutuo prima casa di 230.000 euro su una casa da 260.000 euro: fondo di garanzia?');
  const sa = await scoperte(caso, a.risposte, a.c);
  assert.ok(sa.some((x) => /garanzia all'85% del mutuo \(195\.500 €\)/.test(x.titolo)), JSON.stringify(sa));
  const b = leggi(caso, 'ho 30 anni e compro casa con un mutuo di 150.000 euro');
  const sb = await scoperte(caso, b.risposte, b.c);
  assert.ok(sb.some((x) => /under 36 non c'è più/.test(x.titolo)), JSON.stringify(sb));
});
