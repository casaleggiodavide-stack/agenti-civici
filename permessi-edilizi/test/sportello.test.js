import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Che permesso serve: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Che permesso serve: il titolo e la sanzione calcolati dal motore', async () => {
  const a = leggi(caso, 'devo abbattere un tramezzo non portante in cucina, serve la cila o la scia?');
  const sa = await scoperte(caso, a.risposte, a.c);
  assert.match(sa[0].titolo, /la CILA/);
  assert.ok(sa.some((x) => /Dal giorno in cui la presenti/i.test(x.titolo)), JSON.stringify(sa));
  const b = leggi(caso, 'ho gia fatto un bagno nuovo senza cila e non tocca muri portanti, cosa rischio?');
  assert.equal(b.risposte.strutture, false);
  const sb = await scoperte(caso, b.risposte, b.c);
  assert.ok(sb.some((x) => /1\.000 euro/.test(x.titolo)), JSON.stringify(sb));
});

test('sportello di Che permesso serve: veranda fissa con permesso di costruire, Regione dal Comune', async () => {
  const l = leggi(caso, 'a Trento voglio chiudere il balcone con una veranda fissa in muratura');
  assert.equal(l.risposte.veranda_tipo, 'fissa');
  assert.equal(l.risposte.regione, 'Provincia autonoma di Trento');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /permesso di costruire/);
});
