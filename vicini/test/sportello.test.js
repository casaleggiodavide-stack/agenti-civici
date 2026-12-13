import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, prossima, domandeDi } from '../../sportello/src/motore.js';

test('sportello di Liti con i vicini: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Liti con i vicini: la distanza dell\'albero viene dal motore dello strumento', async () => {
  const l = leggi(caso, 'il mio vicino ha piantato un cipresso a 1,20 metri dal confine');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /mancano 1,8 metri/);
  assert.match(s[0].fonte, /892/);
  assert.ok(s.some((x) => /mediazione/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Liti con i vicini: i lavori in corso danno l\'anno per la denuncia di nuova opera', async () => {
  const l = leggi(caso, 'il vicino sta costruendo un garage a 2 metri dalla mia casa, i lavori sono iniziati il 10 settembre');
  assert.equal(l.risposte.data_inizio_lavori, '2026-09-10');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /nuova opera: 10 settembre 2027/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Liti con i vicini: senza problema la prima domanda è il problema, poi la provincia', async () => {
  const perId = await domandeDi(caso);
  const a = leggi(caso, 'ho una lite con il mio vicino');
  assert.equal(prossima(caso, a.risposte, new Set(), perId).id, 'problema');
  const b = leggi(caso, 'i rami del noce della vicina sporgono nel mio giardino');
  const p = prossima(caso, b.risposte, new Set(), perId);
  assert.equal(p.id, 'provincia');
  assert.equal(p.tipo, 'comune');
  const r = { ...b.risposte };
  p.imposta(r, { sigla: 'MI', nome: 'Milano' });
  assert.equal(r.provincia, 'MI');
  assert.equal(caso.ancora(r), 'provincia=MI');
});
