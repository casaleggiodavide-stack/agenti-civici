import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { calcolaCosto } from '../src/regole.js';

test('sportello di Colf, badanti e baby sitter: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: il costo e la scadenza della badante convivente vengono dal motore', async () => {
  const l = leggi(caso, 'devo assumere una badante convivente per mia madre di 86 anni che ha l\'accompagnamento ed e allettata, 54 ore a settimana');
  assert.equal(l.risposte.livello, 'CS');
  assert.equal(l.risposte.ore_settimana, 54);
  const atteso = calcolaCosto(l.risposte, { oggi: '2026-12-06' });
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.length >= 2, JSON.stringify(s));
  assert.equal(s[0].titolo, `${atteso.verdetto.titolo}.`);
  assert.match(s[0].titolo, /1\.648,79 € al mese/);
  assert.match(s[0].fonte, /circolare n\. 9/);
  assert.ok(s.some((x) => /Prestazione universale/.test(x.titolo)), JSON.stringify(s));
});

test('sportello: la colf a ore sotto il minimo e le ore lette da «3 ore al giorno dal lunedi al venerdi»', async () => {
  const a = leggi(caso, 'la colf viene 10 ore a settimana a 6 euro l\'ora');
  assert.equal(a.risposte.paga, 6);
  const sa = await scoperte(caso, a.risposte, a.c);
  assert.ok(sa[0].tono === 'forse' || /Ti costa/.test(sa[0].titolo), JSON.stringify(sa));
  const b = leggi(caso, 'la signora delle pulizie viene 3 ore al giorno dal lunedi al venerdi');
  assert.equal(b.risposte.ore_settimana, 15);
  // l'età dei bambini non diventa l'età della persona assistita
  const c = leggi(caso, 'baby sitter per mia figlia di 4 anni');
  assert.equal(c.risposte.eta_assistito, undefined);
  assert.equal(c.risposte.bambini_6, true);
});
