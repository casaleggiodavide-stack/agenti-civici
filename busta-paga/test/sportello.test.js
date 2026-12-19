import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { valutaBusta } from '../src/regole.js';

test('sportello di Leggo la mia busta paga: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: il netto delle scoperte viene dal motore', async () => {
  const l = leggi(caso, 'guadagno 1.800 euro lordi al mese per 14 mensilità, quanto prendo netto?', '2026-12-19');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].titolo, `${valutaBusta(l.risposte).verdetto.titolo}.`);
  assert.ok(s.some((x) => /tredicesima/.test(x.titolo)));
});

test('sportello: il netto visto non diventa lordo, l\'aumento non diventa paga', () => {
  const a = leggi(caso, 'la busta paga non torna, 1.450 euro netti invece di 1.500');
  assert.equal(a.risposte.b_netto, 1450);
  assert.equal(a.risposte.lordo, undefined);
  const b = leggi(caso, 'aumento lordo di 90 euro al mese su uno stipendio lordo di 1.900 euro');
  assert.equal(b.risposte.aumento, 90);
  assert.equal(b.risposte.lordo, 1900);
  assert.equal(b.risposte.periodo, 'mese');
});
