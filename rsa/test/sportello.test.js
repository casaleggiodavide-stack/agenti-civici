import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di RSA: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
  assert.ok(caso.esempi.length >= 8);
});

test('sportello di RSA: retta e pensione, quanto resta lo calcola il motore', async () => {
  const l = leggi(caso, 'mio padre e in rsa, la retta e 62 euro al giorno, ha una pensione di 1.150 euro e prende l\'accompagnamento', '2026-12-19');
  assert.equal(l.risposte.quota_ospite, 62);
  assert.equal(l.risposte.pensione, 1150);
  assert.equal(l.risposte.accompagnamento, 'si');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /circa 88\s€ al mese/);
  for (const x of s) assert.ok(x.titolo.length < 160);
});

test('sportello di RSA: valutazione chiesta da più di 30 giorni', async () => {
  const l = leggi(caso, 'ho chiesto la valutazione uvm il 3 novembre per mia madre e non risponde nessuno', '2026-12-19');
  assert.equal(l.risposte.data_uvm, '2026-11-03');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /in ritardo/);
});

test('sportello di RSA: la badante e l\'invalidità non vengono qui', () => {
  for (const f of [' devo assumere una badante convivente per mia madre ', ' domanda di invalidita civile per mio padre ']) assert.ok(!caso.parole.some((p) => f.includes(p)), f);
});
