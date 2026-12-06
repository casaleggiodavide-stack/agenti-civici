import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Un\'eredità: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Un\'eredità: solo le scadenze, calcolate dal motore', async () => {
  const l = leggi(caso, 'e morto mio padre il 20 novembre, io vivo nella sua casa');
  assert.equal(l.risposte.data_decesso, '2026-11-20');
  assert.equal(l.risposte.possesso, true);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 2 && s.length <= 3, JSON.stringify(s));
  assert.match(s[0].titolo, /^20 febbraio 2027: ultimo giorno per l'inventario/);
  assert.ok(s.some((x) => /^20 novembre 2027: ultimo giorno per la dichiarazione di successione/.test(x.titolo)));
  for (const x of s) {
    assert.ok(x.fonte, 'ogni scadenza ha la sua norma');
    assert.ok(x.titolo.length < 120, 'frasi brevi');
  }
});

test('sportello di Un\'eredità: senza il giorno, nessuna scoperta', async () => {
  const l = leggi(caso, 'e mancata mia madre, cosa devo fare');
  assert.equal(l.risposte.data_decesso, undefined);
  assert.deepEqual(await scoperte(caso, l.risposte, l.c), []);
});
