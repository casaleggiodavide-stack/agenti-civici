import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta, prossima, domandeDi } from '../../sportello/src/motore.js';

test('sportello della bolletta dell\'acqua: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: la voltura in ritardo dà l\'indennizzo calcolato dal motore', async () => {
  const l = leggi(caso, 'ho chiesto la voltura dell\'acqua il 24 novembre e non l\'hanno ancora fatta, sto a Napoli', '2026-12-19');
  assert.equal(l.risposte.data_richiesta, '2026-11-24');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /90/);
  assert.match(s[0].fonte, /RQSII/);
  const p = porta(caso, l.risposte);
  assert.equal(p.href, 'acqua/#istat=063049');
  assert.equal(p.chiave, 'acqua-v1');
});

test('sportello: il bonus con ISEE e famiglia, e la prossima domanda quando manca l\'ISEE', async () => {
  const l = leggi(caso, 'ho un isee di 8.700 euro e siamo in 4, mi spetta il bonus acqua?', '2026-12-19');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].tono, 'si');
  assert.ok(s.some((x) => /73 metri cubi/.test(x.titolo)), JSON.stringify(s));
  const b = leggi(caso, 'come funziona il bonus idrico?', '2026-12-19');
  assert.equal(prossima(caso, b.risposte, new Set(), await domandeDi(caso)).id, 'isee');
});

test('sportello: la perdita nascosta, la data della bolletta scaduta', async () => {
  const a = leggi(caso, 'bolletta dell\'acqua di 480 euro per un tubo interrato rotto', '2026-12-19');
  assert.match((await scoperte(caso, a.risposte, a.c))[0].titolo, /sconto minimo/);
  const b = leggi(caso, 'non ho pagato la bolletta dell\'acqua scaduta il 30 novembre', '2026-12-19');
  assert.equal(b.risposte.data_scadenza, '2026-11-30');
  assert.ok((await scoperte(caso, b.risposte, b.c)).some((x) => /non si può sospendere/.test(x.titolo)));
});
