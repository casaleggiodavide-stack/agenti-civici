import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { valutaNascita } from '../src/regole.js';

test('sportello di Aspetto un bambino: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Aspetto un bambino: maternità e paternità vengono dal motore', async () => {
  const l = leggi(caso, 'sono incinta, data presunta del parto 15 marzo 2027, lavoro come impiegata e mio marito e operaio: quando inizia la maternita?');
  assert.equal(l.risposte.data_presunta, '2027-03-15');
  assert.equal(l.risposte.lavoro_madre, 'dipendente_privata');
  assert.equal(l.risposte.lavoro_altro, 'dipendente_privata');
  const e = valutaNascita(l.risposte, { oggi: '2026-12-06' });
  assert.equal(e.maternita.dal, '2027-01-15');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /dal 15 gennaio 2027 al 15 giugno 2027/.test(x.titolo) && /art\. 16/.test(x.fonte)), JSON.stringify(s));
  assert.ok(s.some((x) => /10 giorni di congedo di paternità/.test(x.titolo) && /27-bis/.test(x.fonte)), JSON.stringify(s));
});

test('sportello di Aspetto un bambino: la data senza anno è quella che deve ancora venire', async () => {
  const l = leggi(caso, 'aspetto un bambino per il 20 febbraio, sono insegnante');
  assert.equal(l.risposte.data_presunta, '2027-02-20');
  assert.equal(l.risposte.lavoro_madre, 'dipendente_pubblica');
  const p = leggi(caso, 'mia moglie e incinta, io sono commerciante, nasce il 10 maggio 2027');
  assert.equal(p.risposte.lavoro_altro, 'autonoma');
  assert.equal(p.risposte.lavoro_madre, undefined);
  const s = await scoperte(caso, { ...p.risposte, lavoro_madre: 'dipendente_privata' }, p.c);
  assert.ok(!s.some((x) => /paternità, pagati/.test(x.titolo)), 'il padre autonomo non ha la paternità obbligatoria');
});
