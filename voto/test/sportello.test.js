import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Come si vota: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Come si vota: fuori sede, la scadenza della domanda viene dal motore', async () => {
  const l = leggi(caso, 'sono di Bari ma studio a Bologna fuori sede, posso votare qui al referendum?');
  assert.equal(l.risposte.istat, '072006');
  assert.equal(l.risposte.istat_domicilio, '037006');
  assert.equal(porta(caso, l.risposte).href, 'voto/#istat=072006');
  const s = await scoperte(caso, l.risposte, l.c);
  const d = s.find((x) => /domanda di voto fuori sede/.test(x.titolo));
  assert.ok(d, JSON.stringify(s));
  assert.match(d.titolo, /31 dicembre 2026/);
  assert.match(d.fonte, /180\/2026, art\. 8, comma 2/);
});

test('sportello di Come si vota: fuori sede senza dire che voto, si conta per i voti nazionali', async () => {
  const l = leggi(caso, 'sono fuori sede per studio, quando devo fare la domanda?');
  assert.equal(l.risposte.tipo, undefined);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /fuori sede.*31 dicembre 2026/.test(x.titolo) && /comunali e regionali/.test(x.testo)), JSON.stringify(s));
});

test('sportello di Come si vota: fuori sede nella stessa regione o per le comunali, il motore dice di no', async () => {
  const a = leggi(caso, 'sono residente a Lecce e studio a Bari fuori sede, voto alle politiche');
  const sa = await scoperte(caso, a.risposte, a.c);
  assert.match(sa[0].titolo, /solo da un'altra regione/);
  const b = leggi(caso, 'lavoro fuori sede, posso votare alle comunali dove lavoro?');
  const sb = await scoperte(caso, b.risposte, b.c);
  assert.match(sb[0].titolo, /comunali non c'è il voto fuori sede/);
});
