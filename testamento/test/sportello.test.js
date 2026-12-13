import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Fare testamento: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Fare testamento: la quota disponibile calcolata dal motore, in euro', async () => {
  const l = leggi(caso, 'voglio fare testamento, sono sposato con due figli e un patrimonio di 400.000 euro');
  assert.deepEqual([l.risposte.coppia, l.risposte.figli, l.risposte.patrimonio], ['coniuge', 2, 400000]);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 2 && s.length <= 3, JSON.stringify(s));
  assert.equal(s[0].titolo, 'Puoi decidere tu di un quarto del patrimonio, circa 100.000 €.');
  assert.match(s[1].titolo, /^Senza testamento: il coniuge un terzo, i figli due terzi/);
  for (const x of s) assert.ok(x.fonte, 'ogni scoperta ha la sua norma');
});

test('sportello di Fare testamento: convivente e lascito oltre il limite', async () => {
  const l = leggi(caso, 'conviviamo da anni, ho un figlio, vorrei lasciare 150.000 euro alla mia compagna su un patrimonio di 200.000 euro');
  assert.equal(l.risposte.coppia, 'convivente');
  assert.equal(l.risposte.lascito, 150000);
  assert.equal(l.risposte.patrimonio, 200000);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /supera la quota disponibile/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Fare testamento: senza coppia e figli nessuna scoperta', async () => {
  const l = leggi(caso, 'come si scrive un testamento olografo');
  assert.deepEqual(await scoperte(caso, l.risposte, l.c), []);
});
