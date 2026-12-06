import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { trova } from '../src/cerca.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello del Navigatore: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello del Navigatore: ogni pratica letta esiste tra le schede', () => {
  for (const [frase] of caso.esempi) {
    const { risposte } = leggi(caso, frase);
    if (risposte.pratica) assert.ok(trova(risposte.pratica), `${frase}: ${risposte.pratica}`);
  }
});

test('sportello del Navigatore: la porta apre la scheda della pratica', async () => {
  const l = leggi(caso, 'mi scade il passaporto a gennaio, quanto ci vuole per rifarlo');
  assert.equal(porta(caso, l.risposte).href, 'navigatore/#passaporto');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 2 && /Passaporto/.test(s[0].titolo), JSON.stringify(s));
});

test('sportello del Navigatore: se le parole non bastano, la ricerca dello strumento trova la scheda e la porta la apre', async () => {
  const l = leggi(caso, 'come si fa la domanda di disoccupazione');
  assert.equal(l.risposte.pratica, undefined);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(l.risposte.pratica, 'naspi-disoccupazione');
  assert.ok(/NASpI/.test(s[0].titolo), JSON.stringify(s));
  assert.equal(porta(caso, l.risposte).href, 'navigatore/#naspi-disoccupazione');
});
