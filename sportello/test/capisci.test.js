import { test } from 'node:test';
import assert from 'node:assert/strict';
import { norm, date, soldi, oreRitardo, velocita, eta, conta, comuni, via, parente, opzione, siNo, numero, lungo, euro } from '../src/capisci.js';
import { prendiPassaggio, scriviPassaggio } from '../../comune/passaggio.js';
import { INDICE } from './aiuto.js';

const oggi = '2026-12-06';
const d = (t) => date(norm(t), { oggi }).map((x) => x.iso);

test('norm: minuscolo, senza accenti, punteggiatura come spazi', () => {
  assert.equal(norm('È arrivata, ieri: 175€!'), ' e arrivata ieri 175€ ');
});

test('date: assolute, senza anno (l\'ultima passata), relative, «fa»', () => {
  assert.deepEqual(d('il 2 agosto'), ['2026-08-02']);
  assert.deepEqual(d('il 20 dicembre'), ['2025-12-20']);
  assert.deepEqual(d('il 3 marzo 2025'), ['2025-03-03']);
  assert.deepEqual(d('del 2/8'), ['2026-08-02']);
  assert.deepEqual(d('il 15/01/27'), ['2027-01-15']);
  assert.deepEqual(d('ieri'), ['2026-12-05']);
  assert.deepEqual(d("l'altro ieri"), ['2026-12-04']);
  assert.deepEqual(d('tre settimane fa'), ['2026-11-15']);
  assert.deepEqual(d('due mesi fa'), ['2026-10-06']);
  assert.deepEqual(d('il 31 febbraio'), []);
  assert.deepEqual(d('arrivata ieri, multa del 2 agosto'), ['2026-12-05', '2026-08-02']);
  assert.deepEqual(date(norm('il 20 dicembre'), { oggi, futuro: true }).map((x) => x.iso), ['2026-12-20']);
});

test('importi, ore, velocità, età, quantità', () => {
  assert.deepEqual(soldi(norm('175 euro')).map((x) => x.euro), [175]);
  assert.deepEqual(soldi(norm('€ 1.200,50 di conguaglio')).map((x) => x.euro), [1200.5]);
  assert.deepEqual(soldi(norm('2 mila euro')).map((x) => x.euro), [2000]);
  assert.equal(oreRitardo(norm('4 ore di ritardo')), 4);
  assert.equal(oreRitardo(norm('un ritardo di tre ore e mezza')), 3.5);
  assert.equal(velocita(norm('a 72 all\'ora')), 72);
  assert.equal(eta(norm('ho 67 anni')), 67);
  assert.equal(conta(norm('ho due figli'), 'figli'), 2);
  assert.equal(numero('dieci'), 10);
});

test('Comuni: con la preposizione o la maiuscola, omonimi con la sigla, parole comuni scartate', () => {
  const c = (t) => comuni(norm(t), INDICE, t).map((x) => `${x.nome} ${x.sigla}`);
  assert.deepEqual(c('multa a Bari'), ['Bari BA']);
  assert.deepEqual(c('abito a san giovanni in persiceto'), ['San Giovanni in Persiceto BO']);
  assert.deepEqual(c('sono di Castro LE'), ['Castro LE']);
  assert.ok(comuni(norm('a Castro'), INDICE, 'a Castro')[0].omonimi.length === 2);
  assert.deepEqual(c('la casa di mio padre'), []);
  assert.deepEqual(c('ho chiamato la banca in centro'), []);
  assert.deepEqual(c('Roma'), ['Roma RM']);
});

test('via, parenti, opzioni, sì e no', () => {
  assert.equal(via(norm('una buca in via garibaldi a Lecce')), 'Via Garibaldi');
  assert.equal(via(norm('in piazza del popolo davanti al bar')), 'Piazza del Popolo');
  assert.equal(parente(norm('è morto mio padre')).id, 'padre');
  assert.equal(opzione(norm('multa per autovelox'), [['ztl', ['ztl']], ['velocita', ['autovelox']]]), 'velocita');
  assert.equal(siNo(norm("non l'ho pagata"), ["l'ho pagata"], ["non l'ho pagata"]), false);
  assert.equal(lungo('2027-01-04'), '4 gennaio 2027');
  assert.equal(euro(1200.5), '1.200,50 €');
});

test('passaggio: solo per la sua chiave, una volta sola, per 15 minuti', () => {
  const m = new Map();
  const memoria = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  scriviPassaggio('faccio-ricorso-v1', { tipo: 'velocita' }, { memoria });
  assert.equal(prendiPassaggio('mi-spetta-v1', { memoria }), null);
  assert.deepEqual(prendiPassaggio('faccio-ricorso-v1', { memoria }), { tipo: 'velocita' });
  assert.equal(prendiPassaggio('faccio-ricorso-v1', { memoria }), null);
  scriviPassaggio('faccio-ricorso-v1', { tipo: 'ztl' }, { memoria });
  assert.equal(prendiPassaggio('faccio-ricorso-v1', { memoria, ora: Date.now() + 16 * 60 * 1000 }), null);
});
