import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Troppi debiti: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Troppi debiti: i conti e la strada vengono dal motore dello strumento', async () => {
  const l = leggi(caso, 'io e mio marito abbiamo due figli, prendiamo 1.900 euro al mese, spendiamo 1.300 euro per vivere e abbiamo prestiti per 900 euro al mese, abitiamo a Bari');
  assert.equal(l.risposte.istat, '072006');
  const s = await scoperte(caso, { ...l.risposte, chi: 'consumatore' }, l.c);
  assert.match(s[0].titolo, /Ti mancano 300 € al mese/);
  assert.ok(s.some((x) => /ristrutturazione dei debiti del consumatore/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.every((x) => x.fonte), 'ogni scoperta ha la sua norma');
});

test('sportello di Troppi debiti: un tasso sopra la soglia è un segnale, con la legge sull\'usura', async () => {
  const l = leggi(caso, 'la finanziaria mi ha fatto un prestito personale al 27% e adesso non riesco a pagare i debiti, e usura?');
  const s = await scoperte(caso, l.risposte, l.c);
  const u = s.find((x) => /TAEG del 27%/.test(x.titolo));
  assert.ok(u, JSON.stringify(s));
  assert.equal(u.tono, 'forse');
  assert.match(u.fonte, /108\/1996/);
});

test('sportello di Troppi debiti: «tra prestiti e carte» non attribuisce la rata a un solo tipo', () => {
  const l = leggi(caso, 'tra prestiti e carte revolving pago 760 euro di rate');
  assert.equal(l.risposte.carte_rata, undefined);
  assert.equal(l.risposte.prestiti_rata, undefined);
});
