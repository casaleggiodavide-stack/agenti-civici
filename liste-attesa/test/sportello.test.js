import { test } from 'node:test';
import assert from 'node:assert/strict';
import caso from '../src/sportello.js';
import { DOMANDE } from '../src/domande.js';
import { controllaStrumento, leggi } from '../../sportello/test/aiuto.js';
import { scoperte } from '../../sportello/src/motore.js';

const PER_ID = Object.fromEntries(DOMANDE.map((d) => [d.id, d]));

test('sportello di La visita nei tempi: contratto, esempi, nessun dato personale', async () => {
  await controllaStrumento(caso, assert);
});

test('sportello di La visita nei tempi: le risposte lette sono valide e visibili nel questionario', () => {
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

test('sportello di La visita nei tempi: classe B senza posti al CUP, il motore dà il termine e il diritto al percorso di tutela', async () => {
  const l = leggi(caso, 'ho una ricetta con priorita b per una prima visita cardiologica, ho chiamato il cup il 2 dicembre e non ci sono posti');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => x.tono === 'si' && /diritto/.test(x.titolo)), JSON.stringify(s));
  assert.ok(s.some((x) => /12 dicembre 2026/.test(x.titolo)), JSON.stringify(s));
});

test('sportello di La visita nei tempi: «tra otto mesi» per un esame in classe D è oltre i 60 giorni', async () => {
  const l = leggi(caso, 'ecografia con classe d, al cup mi hanno dato appuntamento tra otto mesi');
  assert.equal(l.risposte.data_proposta, '2027-08-06');
  const s = await scoperte(caso, { ...l.risposte, data_contatto: '2026-12-01' }, l.c);
  assert.ok(s.some((x) => x.tono === 'si'), JSON.stringify(s));
});

test('sportello di La visita nei tempi: per i controlli niente tempo massimo garantito', async () => {
  const l = leggi(caso, 'visita di controllo dal dermatologo tra un anno, e normale?');
  const s = await scoperte(caso, l.risposte, l.c);
  assert.ok(s.some((x) => /controlli/.test(x.titolo)), JSON.stringify(s));
});
