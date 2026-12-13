import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

test('sportello di Denuncia e querela: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
  assert.ok(caso.esempi.length >= 8);
});

test('sportello di Denuncia e querela: auto rigata in strada, la querela entro tre mesi la calcola il motore', async () => {
  const l = leggi(caso, 'ieri mi hanno rigato la macchina parcheggiata sotto casa, non so chi e stato, voglio fare denuncia', '2026-12-13');
  assert.equal(l.risposte.fatto, 'danneggiamento');
  assert.equal(l.risposte.data_conoscenza, '2026-12-12');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /12 marzo 2027/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /archiviare/.test(x.titolo)));
});

test('sportello di Denuncia e querela: stalking da un ex, prima il 112 e il 1522, poi i sei mesi', async () => {
  const l = leggi(caso, 'il mio ex mi perseguita dal 3 dicembre, mi scrive di continuo e lo trovo sotto casa', '2026-12-13');
  assert.equal(l.risposte.fatto, 'stalking');
  assert.equal(l.risposte.autore, 'partner');
  const s = await scoperte(caso, { ...l.risposte, persona: 'adulto' }, l.c);
  assert.match(s[0].titolo, /112.*1522/);
  assert.ok(s.some((x) => /3 giugno 2027/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Denuncia e querela: avviso di archiviazione, i 20 giorni per l\'opposizione', async () => {
  const l = leggi(caso, 'mi e arrivato il 1 dicembre l avviso di richiesta di archiviazione della querela per truffa, come faccio opposizione?', '2026-12-13');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /opporti all'archiviazione entro il 21 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Denuncia e querela: «ex collega» non è un ex partner; un pugno non è stalking', () => {
  assert.equal(leggi(caso, 'una mia ex collega mi diffama su facebook').risposte.autore, 'conoscente');
  assert.notEqual(leggi(caso, 'mi hanno rigato la macchina sotto casa').risposte.fatto, 'stalking');
});
