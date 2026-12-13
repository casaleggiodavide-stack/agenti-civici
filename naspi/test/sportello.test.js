import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';
import { valutaNaspi } from '../src/regole.js';

test('sportello della NASpI: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello della NASpI: i 68 giorni e l\'importo vengono dal motore', async () => {
  const l = leggi(caso, 'lavoravo in fabbrica, licenziato il 30 novembre, stipendio 1.800 euro lordi, quanto prendo di disoccupazione? ho lavorato 3 anni');
  assert.equal(l.risposte.data_cessazione, '2026-11-30');
  assert.equal(l.risposte.settimane, 156);
  const e = valutaNaspi(l.risposte, { oggi: '2026-12-06' });
  assert.equal(e.scadenze.find((s) => /Ultimo giorno per la domanda/.test(s.titolo)).data, '2027-02-06');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /Domanda entro il 6 febbraio 2027/.test(x.titolo) && /art\. 6/.test(x.fonte)), JSON.stringify(s));
  assert.ok(s.some((x) => x.tono === 'si' && x.titolo.includes(e.calcolo.importo.toLocaleString('it-IT').split(',')[0].replace('.', ''))) || s.some((x) => /lordi al mese/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /Dura circa 18 mesi/.test(x.titolo)), JSON.stringify(s));
});

test('sportello della NASpI: dimissioni volontarie e licenziamento in tronco', async () => {
  const d = leggi(caso, 'mi sono dimesso il 10 novembre, mi spetta la naspi?');
  assert.equal(d.risposte.motivo, 'dimissioni');
  const sd = await scoperte(caso, d.risposte, d.c);
  assert.ok(sd.some((x) => /non spetta/.test(x.titolo)), JSON.stringify(sd));
  const g = leggi(caso, 'licenziato in tronco il 2 dicembre, entro quando la domanda di naspi?');
  assert.equal(g.risposte.licenziamento_giusta_causa, true);
  const sg = await scoperte(caso, g.risposte, g.c);
  // per l'INPS i 68 giorni partono dal trentesimo giorno: 2 dicembre + 98 giorni
  assert.ok(sg.some((x) => /10 marzo 2027/.test(x.titolo)), JSON.stringify(sg));
});
