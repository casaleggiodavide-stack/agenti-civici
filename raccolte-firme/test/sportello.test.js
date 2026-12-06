import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello delle raccolte firme: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello delle raccolte firme: la ricerca per parole del titolo trova la raccolta, con firme e quorum dai dati', async () => {
  const l = leggi(caso, 'c\'e una raccolta firme per il salario minimo?');
  assert.equal(porta(caso, l.risposte).chiave, 'raccolte-firme-v1');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /^«Salario minimo subito»: 70\.336 firme online su 50\.000/);
  assert.match(s[0].fonte, /Ministero della Giustizia/);
});

test('sportello delle raccolte firme: una parola che non c\'è lo dice, senza inventare', async () => {
  const l = leggi(caso, 'raccolta firme per gli zzzwombat');
  assert.equal(l.risposte.cerca, 'zzzwombat');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /^Nessuna raccolta con «zzzwombat»/);
});
