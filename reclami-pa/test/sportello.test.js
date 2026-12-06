import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { DOMANDE } from '../src/domande.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

const PER_ID = Object.fromEntries(DOMANDE.map((d) => [d.id, d]));

test('sportello di Reclami alla PA: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Reclami alla PA: le risposte lette sono valide e visibili nel questionario', () => {
  for (const [frase] of caso.esempi) {
    const { risposte } = leggi(caso, frase);
    for (const [id, v] of Object.entries(risposte)) {
      const d = PER_ID[id];
      if (!d) continue;
      if (d.tipo === 'scelta' || d.tipo === 'elenco') assert.ok(d.opzioni.some(([o]) => o === v), `${frase}: ${id}=${v}`);
      if (d.visibile) assert.ok(d.visibile(risposte), `${frase}: ${id} non visibile`);
    }
  }
});

test('sportello di Reclami alla PA: pratica ferma oltre i 30 giorni, il motore indica il potere sostitutivo e il difensore civico', async () => {
  const l = leggi(caso, 'ho presentato una domanda al comune di Bari il 3 giugno e non mi rispondono');
  assert.equal(l.risposte.data_domanda, '2026-06-03');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /scaduto/.test(x.titolo) && /potere sostitutivo/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /TAR/.test(x.titolo)));
});

test('sportello di Reclami alla PA: un ente nazionale non ha il difensore civico regionale', async () => {
  const l = leggi(caso, "la mia pratica all'inps e ferma da mesi, domanda fatta il 10 marzo");
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /Ente nazionale/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di Reclami alla PA: il sollecito già mandato non diventa la data della domanda', () => {
  const l = leggi(caso, 'domanda presentata il 4 maggio, ho sollecitato il 2 novembre');
  assert.equal(l.risposte.data_domanda, '2026-05-04');
  assert.equal(l.risposte.data_invio, '2026-11-02');
});
