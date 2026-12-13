import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Quanto pago di TARI: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Quanto pago di TARI: avviso di accertamento, scadenza del ricorso dal motore e Comune nell\'ancora', async () => {
  const l = leggi(caso, 'mi è arrivato a Napoli un avviso di accertamento tari 2021 notificato il 20 novembre 2026, 486 euro', '2026-12-13');
  assert.equal(l.risposte.caso, 'accertamento');
  assert.equal(l.risposte.data_notifica, '2026-11-20');
  const p = porta(caso, l.risposte);
  assert.equal(p.href, 'tari/#istat=063049');
  assert.equal(p.chiave, 'tari-v1');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /19 gennaio 2027/);
  assert.match(s[0].fonte, /546\/1992/);
});

test('sportello di Quanto pago di TARI: metri quadri dell\'avviso e veri, costo del servizio dai dati ISPRA', async () => {
  const l = leggi(caso, 'la tari è sbagliata: nell\'avviso mi contano 96 mq invece di 78 metri quadri, abito a Bologna');
  assert.equal(l.risposte.tipo_errore, 'mq');
  assert.equal(l.risposte.mq_avviso, 96);
  assert.equal(l.risposte.mq, 78);
  const s = await scoperte(caso, l.risposte, l.c);
  assert.match(s[0].titolo, /18 m² in più/);
  assert.ok(s.some((x) => /Bologna il servizio rifiuti costa/.test(x.titolo)));
});

test('sportello di Quanto pago di TARI: bonus sociale con l\'ISEE', async () => {
  const l = leggi(caso, 'ho un isee di 8.900 euro, il bonus tari me lo fanno da solo sulla tassa rifiuti?');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.equal(s[0].tono, 'si');
  assert.match(s[0].titolo, /25%/);
});
