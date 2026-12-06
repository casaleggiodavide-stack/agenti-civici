import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { valutaLavoro } from '../src/regole.js';

test('sportello di Lavoro: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Lavoro: il termine per impugnare il licenziamento viene dal motore', async () => {
  const l = leggi(caso, 'mi hanno licenziato con una lettera arrivata il 20 novembre, dicono per motivi economici');
  assert.equal(l.risposte.data_ricezione, '2026-11-20');
  const atteso = valutaLavoro(l.risposte, { oggi: '2026-12-06' }).scadenze.find((s) => /impugnare il licenziamento/.test(s.titolo));
  assert.equal(atteso.data, '2027-01-19');
  const s = await scoperte(caso, l.risposte, l.c);
  const t = s.find((x) => /impugnare il licenziamento/.test(x.titolo));
  assert.ok(t, JSON.stringify(s));
  assert.match(t.titolo, /19 gennaio 2027/);
  assert.match(t.fonte, /604\/1966, art\. 6/);
});

test('sportello di Lavoro: contestazione e contratto a termine danno i loro termini', async () => {
  const a = leggi(caso, 'mi e arrivata una contestazione disciplinare il 3 dicembre');
  const sa = await scoperte(caso, a.risposte, a.c);
  assert.ok(sa.some((x) => /giustificazioni: 8 dicembre 2026/.test(x.titolo)), JSON.stringify(sa));
  const b = leggi(caso, 'il mio contratto a termine e scaduto il 30 novembre');
  assert.equal(b.risposte.data_fine, '2026-11-30');
  const sb = await scoperte(caso, b.risposte, b.c);
  assert.ok(sb.some((x) => /impugnare il contratto a termine/.test(x.titolo)), JSON.stringify(sb));
});

test('sportello di Lavoro: licenziamento solo a voce, niente 60 giorni ma il consiglio del motore', async () => {
  const l = leggi(caso, 'mi hanno licenziato a voce, niente per iscritto');
  assert.equal(l.risposte.tipo_licenziamento, 'orale');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /per iscritto/i.test(x.titolo + x.testo)), JSON.stringify(s));
});
