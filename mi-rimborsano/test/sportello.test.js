import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { CASI } from '../src/domande.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

// Gli aeroporti si caricano con import() alla prima frase: nei test si aspetta che siano pronti.
await caso.prepara();

test('sportello di Mi rimborsano?: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Mi rimborsano?: gli esempi coprono tutti i casi del questionario', () => {
  const letti = new Set(caso.esempi.map(([f]) => leggi(caso, f).risposte.caso));
  for (const [id] of CASI) assert.ok(letti.has(id), `nessun esempio per il caso ${id}`);
});

test('sportello di Mi rimborsano?: gli aeroporti vengono dai dati del motore e la compensazione dalle sue regole', async () => {
  const l = leggi(caso, 'Il volo da Roma a Parigi del 28 novembre è arrivato con 4 ore di ritardo per un guasto');
  assert.equal(l.risposte.da, 'FCO');
  assert.equal(l.risposte.a, 'CDG');
  assert.ok(l.gettoni.some((g) => g.etichetta === 'Distanza' && /1\.1\d\d km/.test(g.valore)));
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /250 €/.test(x.titolo)), JSON.stringify(s));
  // con le sigle IATA e il trattino
  assert.deepEqual([leggi(caso, 'volo da CTA a CDG in ritardo').risposte.da, leggi(caso, 'volo da CTA a CDG in ritardo').risposte.a], ['CTA', 'CDG']);
  assert.deepEqual([leggi(caso, 'volo napoli-londra gatwick cancellato').risposte.da, leggi(caso, 'volo napoli-londra gatwick cancellato').risposte.a], ['NAP', 'LGW']);
  // un nome comune non diventa un aeroporto senza contesto
  const p = leggi(caso, 'volo da Roma cancellato, domani porto i documenti in agenzia').risposte;
  assert.equal(p.da, 'FCO');
  assert.equal(p.a, undefined);
});

test('sportello di Mi rimborsano?: la scadenza della bolletta può stare avanti, la prescrizione la calcola il motore', async () => {
  const l = leggi(caso, 'conguaglio della luce di 800 euro con consumi del 2022, la bolletta scade il 15 dicembre');
  assert.equal(l.risposte.scadenza_bolletta, '2026-12-15');
  const s = await scoperte(caso, { ...l.risposte, domestico: true }, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /prescritti/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Mi rimborsano?: banca, il reclamo senza risposta porta le scadenze dell\'ABF', async () => {
  const l = leggi(caso, 'carta clonata il 20 novembre: prelievi per 300 euro, ho gia fatto reclamo il 2 dicembre ma non mi hanno risposto');
  assert.equal(l.risposte.data_addebito, '2026-11-20');
  assert.equal(l.risposte.data_reclamo, '2026-12-02');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /250 €/.test(x.titolo)));
  assert.ok(s.some((x) => x.tono === 'info' && /entro il/.test(x.titolo)));
});
