import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Fondare un\'associazione: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Fondare un\'associazione: la forma e i costi vengono dal motore', async () => {
  const l = leggi(caso, 'siamo 12 volontari e vogliamo creare un\'associazione di volontariato per aiutare gli anziani soli a Bergamo, vorremmo il 5 per mille');
  assert.equal(l.risposte.scopo, 'volontariato');
  assert.equal(l.risposte.persone, 12);
  assert.equal(l.risposte.istat, '016024');
  assert.equal(caso.ancora(l.risposte), 'istat=016024');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s.length, 3, JSON.stringify(s));
  assert.match(s[0].titolo, /Organizzazione di volontariato \(ODV\)/);
  assert.match(s[1].titolo, /Per partire: circa 96 €/, 'ODV: niente registro, solo il bollo di esempio');
  assert.match(s[2].titolo, /Regione Lombardia/);
  for (const x of s) assert.ok(x.fonte, 'ogni scoperta ha la sua fonte');
});

test('sportello di Fondare un\'associazione: senza scopo nessuna scoperta, e la prima decisiva è lo scopo', async () => {
  const l = leggi(caso, 'come si scrive lo statuto?');
  assert.equal(l.risposte.scopo, undefined);
  assert.deepEqual(await scoperte(caso, l.risposte, l.c), []);
  assert.equal(caso.decisive[0].id, 'scopo');
});
