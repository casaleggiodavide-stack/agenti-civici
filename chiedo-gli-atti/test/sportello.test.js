import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { DOMANDE } from '../src/domande.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

const PER_ID = Object.fromEntries(DOMANDE.map((d) => [d.id, d]));

test('sportello di Chiedo gli atti: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di Chiedo gli atti: le risposte lette sono valide e visibili nel questionario', () => {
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

test('sportello di Chiedo gli atti: richiesta senza risposta da 30 giorni, il motore dice il passo dopo', async () => {
  const l = leggi(caso, 'ho mandato una richiesta foia il 20 agosto al comune di Palermo e non mi hanno risposto');
  assert.equal(l.risposte.data_invio, '2026-08-20');
  assert.equal(l.risposte.risposta, 'nessuna');
  assert.equal(l.risposte.comune, 'Palermo');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'forse' && /30 giorni/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /generalizzato/i.test(x.titolo)));
});

test('sportello di Chiedo gli atti: documenti che ti riguardano con dati di altri, accesso documentale', async () => {
  const l = leggi(caso, 'voglio fare un accesso agli atti per la pratica edilizia del mio vicino');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /documenti amministrativi/.test(x.titolo)), JSON.stringify(s));
});
