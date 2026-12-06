// Aiuti per i test dello sportello (anche quelli di ogni strumento: <strumento>/test/sportello.test.js).
import { readFileSync } from 'node:fs';
import { indiceComuni } from '../src/capisci.js';
import { capisci, scoperte, domandeDi, prossima } from '../src/motore.js';

const dati = JSON.parse(readFileSync(new URL('../../per-te/dati/comuni.json', import.meta.url), 'utf8'));
export const INDICE = indiceComuni(dati.comuni, dati.regioni);
export const OGGI = '2026-12-06';

/** Legge una frase con un solo strumento: { risposte, gettoni, c }. */
export const leggi = (caso, frase, oggi = OGGI) => capisci([caso], frase, { indice: INDICE, oggi, strumento: caso.strumento });

/** Le risposte attese sono un sottoinsieme; «AAAA-» nelle date vale per qualunque anno. */
export function confronta(risposte, attese) {
  const errori = [];
  for (const [k, v] of Object.entries(attese)) {
    const r = risposte[k];
    const ok = typeof v === 'string' && v.startsWith('AAAA-') ? typeof r === 'string' && r.slice(4) === v.slice(4) : JSON.stringify(r) === JSON.stringify(v);
    if (!ok) errori.push(`${k}: atteso ${JSON.stringify(v)}, letto ${JSON.stringify(r)}`);
  }
  return errori;
}

/** Controlli comuni a ogni src/sportello.js: forma, esempi letti, decisive valide, scoperte che non rompono. */
export async function controllaStrumento(caso, assert) {
  for (const k of ['strumento', 'nome', 'parole', 'leggi', 'riassunto', 'esempi']) assert.ok(caso[k] !== undefined, `manca ${k}`);
  assert.ok(caso.esempi.length >= 6, 'servono almeno 6 esempi');
  assert.ok(caso.parole.every((p) => p === p.toLowerCase() && !/[àèéìòù]/.test(p)), 'parole in minuscolo e senza accenti');
  const perId = await domandeDi(caso);
  for (const q of caso.decisive || []) assert.ok(q.tipo || q.scelte || perId[q.id], `decisiva ${q.id} senza domanda`);
  for (const [frase, attese] of caso.esempi) {
    const l = leggi(caso, frase);
    assert.deepEqual(confronta(l.risposte, attese), [], frase);
    assert.equal(typeof caso.riassunto(l.risposte, (await import('../src/capisci.js')).LETTORI), 'string');
    for (const g of l.gettoni) assert.ok(g.etichetta && g.valore !== undefined && Array.isArray(g.campi), JSON.stringify(g));
    const p = prossima(caso, l.risposte, new Set(), perId);
    if (p) assert.ok(p.testo, frase);
    const s = await scoperte(caso, l.risposte, l.c);
    for (const x of s) assert.ok(['si', 'forse', 'info'].includes(x.tono) && (x.titolo || x.testo), JSON.stringify(x));
  }
  // nessun dato personale letto: nome, codice fiscale, IBAN, telefono, email
  const l = leggi(caso, `${caso.esempi[0][0]} mi chiamo Mario Rossi, codice fiscale RSSMRA80A01H501U, IBAN IT60X0542811101000000123456, tel 3331234567, mario@example.com`);
  const tutto = JSON.stringify(l.risposte) + JSON.stringify(l.gettoni);
  assert.ok(!/rossi|rssmra|it60x|3331234567|example\.com/i.test(tutto), 'letto un dato personale');
}
