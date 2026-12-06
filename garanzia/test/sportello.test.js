import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Si è rotto o ci ho ripensato: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Si è rotto o ci ho ripensato: in negozio la consegna è il giorno dell\'acquisto e la garanzia la calcola il motore', async () => {
  const l = leggi(caso, 'la lavatrice comprata da mediaworld il 10 marzo 2025 si è rotta');
  assert.equal(l.risposte.data_consegna, '2025-03-10');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /gratis/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /10 marzo 2027/.test(x.titolo + x.testo)));
  assert.ok(s.some((x) => x.tono === 'forse' && /prova tocca a te/.test(x.titolo)));
});

test('sportello di Si è rotto o ci ho ripensato: il rimborso del reso in ritardo, e «rimborsato» non è una borsa', async () => {
  const l = leggi(caso, 'ho fatto il reso su zalando il 10 novembre ma non mi hanno ancora rimborsato');
  assert.equal(l.risposte.cosa_comprato, undefined);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /in ritardo/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Si è rotto o ci ho ripensato: tra privati niente Codice del consumo', async () => {
  const l = leggi(caso, 'ho comprato una bici da un privato su subito.it e si è rotta');
  assert.equal(l.risposte.venditore, 'privato');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /privati/.test(x.titolo)));
});
