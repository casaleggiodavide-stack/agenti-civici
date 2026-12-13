import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, prossima, domandeDi } from '../../sportello/src/motore.js';

test('sportello di Concorsi pubblici: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Concorsi pubblici: i 60 giorni per il TAR vengono dal motore dello strumento', async () => {
  const l = leggi(caso, 'mi hanno escluso dal concorso, la pec e arrivata il 2 dicembre');
  assert.equal(l.risposte.data_conoscenza, '2026-12-02');
  const s = await scoperte(caso, l.risposte, l.c);
  // 2 dicembre + 60 = 31 gennaio 2027, domenica: slitta a lunedì 1° febbraio
  assert.match(s[0].titolo, /1° febbraio 2027/);
  assert.match(s[0].testo, /1° aprile 2027/);
});

test('sportello di Concorsi pubblici: la Regione va nell\'ancora, e la decisiva chiede la cittadinanza', async () => {
  const l = leggi(caso, 'ci sono concorsi aperti in puglia? ho la maturita');
  assert.equal(l.risposte.regione, 'puglia');
  assert.equal(caso.ancora(l.risposte), 'regione=puglia');
  const p = prossima(caso, l.risposte, new Set(), await domandeDi(caso));
  assert.equal(p.id, 'cittadinanza');
});

test('sportello di Concorsi pubblici: da idoneo conta il 20% dei posti', async () => {
  const l = leggi(caso, 'sono idoneo non vincitore in un concorso del comune per 20 posti, sono 23esimo in graduatoria');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /idonei/i.test(x.titolo)), JSON.stringify(s));
});
