import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello delle scuole: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello delle scuole: edifici dal riquadro dello strumento, chi risponde dell\'edificio, scadenze antincendio dal motore', async () => {
  const l = leggi(caso, 'il liceo di Bari ha il certificato antincendio?');
  assert.equal(porta(caso, l.risposte).href, 'scuole/#istat=072006');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /edifici di scuole statali/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /provincia di BA/.test(x.titolo) && /23\/1996|n\. 23/.test(x.fonte)), JSON.stringify(s));
  assert.ok(s.some((x) => /entro l'8 gennaio 2027/.test(x.titolo)), JSON.stringify(s));
});

test('sportello delle scuole: il codice meccanografico apre la scheda della scuola, un codice fiscale no', () => {
  const l = leggi(caso, 'codice meccanografico tvpc01000r');
  assert.equal(l.risposte.codice, 'TVPC01000R');
  assert.equal(porta(caso, l.risposte).href, 'scuole/#scuola=TVPC01000R');
  assert.equal(leggi(caso, 'scuola, codice fiscale RSSMRA80A01H501U').risposte.codice, undefined);
  assert.equal(leggi(caso, 'la scuola elementare è sicurissima').risposte.codice, undefined);
});
