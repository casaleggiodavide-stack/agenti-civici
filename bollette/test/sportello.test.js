import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { quoteRegolate } from '../src/regole.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte, porta } from '../../sportello/src/motore.js';

test('sportello di Quanto risparmi in bolletta?: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Quanto risparmi in bolletta?: il Comune va nell\'ancora, le quote regolate vengono dal motore', async () => {
  const l = leggi(caso, 'vorrei cambiare fornitore della luce, consumo 2.700 kWh l\'anno, 3 kW, residente, abito a Milano');
  assert.equal(porta(caso, l.risposte).href, 'bollette/#istat=015146');
  const s = await scoperte(caso, l.risposte, l.c);
  const q = quoteRegolate({ fornitura: 'luce', consumo: 2700, potenza: 3, residente: true, regione: '03', comune: '015146' });
  const atteso = Math.round(q.rete + q.oneri + q.accise);
  const voce = s.find((x) => /trasporto, oneri di sistema e imposte/.test(x.titolo));
  assert.ok(voce, JSON.stringify(s));
  assert.ok(voce.titolo.includes(new Intl.NumberFormat('it-IT', { useGrouping: 'always' }).format(atteso)), voce.titolo);
  assert.ok(s.some((x) => x.tono === 'si' && /non costa niente/.test(x.titolo)));
});

test('sportello di Quanto risparmi in bolletta?: il gas in Sardegna avvisa che il calcolo non è affidabile', async () => {
  const l = leggi(caso, 'offerte gas per casa a Cagliari, 900 smc');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'forse' && /Sardegna/.test(x.titolo)), JSON.stringify(s));
});
