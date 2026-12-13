import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Permesso di soggiorno e cittadinanza: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello: rinnovo, la scadenza detta senza anno è quella che viene e le scoperte vengono dal motore', async () => {
  const l = leggi(caso, 'il mio permesso di soggiorno per lavoro scade il 15 marzo', '2026-12-06');
  assert.equal(l.risposte.scadenza, '2027-03-15');
  const s = await scoperte(caso, { ...l.risposte, durata: 'fino2' }, l.c);
  assert.ok(s.length >= 1 && s.length <= 3);
  assert.match(s[0].titolo, /^Chiedi il rinnovo entro il 15 dicembre 2026/);
  assert.match(s[0].testo, /126,46\s€/);
  assert.ok(s.every((x) => x.fonte));
});

test('sportello: pratica di cittadinanza ferma, termine passato e Prefettura dalla città', async () => {
  const l = leggi(caso, 'ho fatto la domanda di cittadinanza 3 anni fa e la pratica e ferma, nessuna risposta dalla prefettura di torino', '2026-12-06');
  assert.equal(l.risposte.pratica, 'cittadinanza_residenza');
  assert.equal(l.risposte.provincia, 'TO');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /^Il termine dell'ufficio è passato il 6 dicembre 2025/);
  assert.equal(s[0].tono, 'forse');
});

test('sportello: ricongiungimento, reddito minimo calcolato', async () => {
  const l = leggi(caso, 'voglio far venire mia moglie e mio figlio', '2026-12-06');
  assert.equal(l.risposte.ricongiungere, 2);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /14\.202,24\s€/.test(x.titolo)), JSON.stringify(s));
});
