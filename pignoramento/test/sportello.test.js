import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, prossima, domandeDi } from '../../sportello/src/motore.js';

test('sportello di Cosa possono pignorarmi: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: il quinto dello stipendio viene dal motore dello strumento', async () => {
  const l = leggi(caso, 'mi e arrivato un atto di precetto da una finanziaria il 4 dicembre, chiedono 6.800 euro, il mio stipendio e di 1.450 euro', '2026-12-13');
  assert.equal(l.risposte.netto, 1450);
  assert.equal(l.risposte.debito, 6800);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /290\s€/);
  assert.match(s[0].fonte, /545/);
  assert.ok(s.some((x) => /24 dicembre 2026/.test(x.titolo)), 'i 20 giorni per l\'opposizione agli atti');
});

test('sportello: la pensione con le cartelle protegge il minimo vitale', async () => {
  const l = leggi(caso, 'quanto mi possono pignorare della pensione per le cartelle? prendo 1.600 euro al mese', '2026-12-13');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /101,50\s€/);
  assert.match(s[0].testo, /1\.092,48\s€/);
});

test('sportello: senza creditore la prima domanda decisiva è chi vuole essere pagato', async () => {
  const l = leggi(caso, 'mi hanno bloccato il conto dove arriva lo stipendio, c\'erano 2.300 euro');
  const p = prossima(caso, l.risposte, new Set(), await domandeDi(caso));
  assert.equal(p.id, 'creditore');
  assert.equal(p.tipo, 'scelta');
});
