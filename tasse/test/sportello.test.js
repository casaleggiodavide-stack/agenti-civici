import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Dove finiscono le mie tasse: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Dove finiscono le mie tasse: IRPEF e addizionali dal motore, il Comune nell\'ancora', async () => {
  const l = leggi(caso, "sono dipendente, guadagno 28.000 euro lordi l'anno e abito a Bari: dove finiscono le mie tasse?");
  const p = porta(caso, l.risposte);
  assert.equal(p.href, 'tasse/#istat=072006');
  assert.equal(p.chiave, 'tasse-v1');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /IRPEF 2026 stimata: circa 3\.465 €/);
  assert.match(s[1].titolo, /comunale 224 € a Bari/);
  assert.match(s[2].fonte, /Eurostat/);
});

test('sportello di Dove finiscono le mie tasse: lo stipendio netto del mese non diventa reddito annuo', () => {
  const l = leggi(caso, 'sono dipendente e prendo 1.500 euro al mese netti');
  assert.equal(l.risposte.reddito, undefined);
  assert.equal(l.risposte.tipo, 'dipendente');
});
