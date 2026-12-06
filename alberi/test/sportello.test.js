import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Alberi per il futuro: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Alberi per il futuro: il 21 novembre già passato vale per l\'anno dopo, e il vivaio viene dalla guida', async () => {
  const l = leggi(caso, 'vorrei piantare 30 alberi nel parco di via roma a Treviso il 21 novembre');
  assert.equal(l.risposte.data, '2027-11-21');
  assert.equal(porta(caso, l.risposte).chiave, 'alberi-v1');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /Veneto Agricoltura/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /tra 350 giorni/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Alberi per il futuro: Trentino-Alto Adige va alle Province autonome; mai l\'indirizzo di casa', () => {
  assert.equal(leggi(caso, 'piantare alberi a Trento').risposte.regione, 'Provincia autonoma di Trento');
  const l = leggi(caso, 'abito in via Garibaldi 3 e vorrei piantare alberi');
  assert.equal(l.risposte.area, undefined);
});
