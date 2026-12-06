import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello dei rischi: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello dei rischi: zona sismica dal riquadro dello strumento, zona rossa dal motore, apertura con #istat=', async () => {
  const l = leggi(caso, 'vivo a pozzuoli, siamo nella zona rossa dei campi flegrei?');
  assert.equal(porta(caso, l.risposte).href, 'rischi/#istat=063060');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /^Zona sismica \d/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /zona rossa dei Campi Flegrei/.test(x.titolo) && /24 giugno 2016/.test(x.fonte)), JSON.stringify(s));
});

test('sportello dei rischi: senza Comune, cosa fare per il rischio di cui parli', async () => {
  const l = leggi(caso, 'allerta rossa per pioggia domani, cosa faccio');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /alluvione/.test(x.titolo) && /cantine/.test(x.testo)), JSON.stringify(s));
});
