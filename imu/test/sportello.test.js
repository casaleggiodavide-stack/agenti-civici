import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di IMU: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di IMU: la stima con l\'aliquota di base viene da calcolaImu', async () => {
  const l = leggi(caso, 'quanto pago di imu per la seconda casa a Rimini? rendita catastale 545 euro, categoria A/3');
  assert.equal(l.risposte.istat, '099014');
  const s = await scoperte(caso, l.risposte, l.c);
  // 545 × 1,05 × 160 = 91.560 €; allo 0,86% fanno 787 €
  assert.match(s[0].titolo, /0,86%.*787 €/);
  assert.match(s[0].fonte, /comma 745/);
  // il passaggio va allo strumento con la sua chiave, senza dati nell'indirizzo
  assert.deepEqual(porta(caso, l.risposte), { href: 'imu/', chiave: 'imu-v1', risposte: l.risposte });
});

test('sportello di IMU: abitazione principale non di lusso esente; a Trento non c\'è l\'IMU', async () => {
  const a = leggi(caso, "devo pagare l'imu sulla prima casa dove abito a Bergamo? e un a2");
  const s = await scoperte(caso, a.risposte, a.c);
  assert.equal(s[0].tono, 'si');
  assert.match(s[0].titolo, /non si paga/);
  const t = leggi(caso, 'imu della seconda casa a Trento, rendita 600 euro');
  const st = await scoperte(caso, t.risposte, t.c);
  assert.match(st[0].titolo, /IMIS/);
});
