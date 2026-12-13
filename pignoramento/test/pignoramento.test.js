// Cosa possono pignorarmi: quinto, fasce dell'agente della riscossione, minimo vitale, conto, casa, termini, lettere, dati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { minimoVitale, sogliaConto, frazioneRiscossione, bloccoMassimo, quotaStipendio, quotaPensione, sommeSulConto, termineAtti, valutaPignoramento, testo, FONTI, VERIFICATO, ASSEGNO_SOCIALE } from '../src/regole.js';
import { lettera } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';

const OGGI = '2026-12-13';

test('minimo vitale della pensione e soglia del conto dall\'assegno sociale 2026 (546,24 euro)', () => {
  assert.equal(ASSEGNO_SOCIALE, 546.24);
  assert.equal(minimoVitale(), 1092.48);
  assert.equal(sogliaConto(), 1638.72);
  assert.equal(minimoVitale(400), 1000, 'con un assegno basso vale il minimo assoluto di 1.000 euro');
});

test('stipendio con un creditore privato: un quinto del netto', () => {
  const q = quotaStipendio({ creditore: 'privato', netto: 1450 });
  assert.equal(q.pignorabile, 290);
  assert.equal(q.resta, 1160);
  assert.equal(quotaStipendio({ creditore: 'privato' }).manca, 'netto');
});

test('Agenzia delle entrate-Riscossione: un decimo fino a 2.500, un settimo fino a 5.000, un quinto oltre', () => {
  assert.deepEqual(frazioneRiscossione(2500), [1, 10], '2.500 euro è ancora nella prima fascia');
  assert.deepEqual(frazioneRiscossione(2500.01), [1, 7]);
  assert.deepEqual(frazioneRiscossione(5000), [1, 7]);
  assert.deepEqual(frazioneRiscossione(5000.01), [1, 5]);
  assert.equal(quotaStipendio({ creditore: 'ader', netto: 1500 }).pignorabile, 150);
  assert.equal(quotaStipendio({ creditore: 'ader', netto: 3000 }).pignorabile, 428.57);
  assert.equal(quotaStipendio({ creditore: 'ader', netto: 5200 }).pignorabile, 1040);
});

test('pensione: sotto il minimo niente; sopra, un quinto della parte eccedente', () => {
  const bassa = quotaPensione({ creditore: 'privato', netto: 1050 });
  assert.equal(bassa.pignorabile, 0);
  assert.equal(bassa.resta, 1050);
  assert.equal(valutaPignoramento({ creditore: 'privato', oggetto: 'pensione', netto: 1050 }, { oggi: OGGI }).verdetto.titolo, 'Non possono pignorare niente');
  const q = quotaPensione({ creditore: 'privato', netto: 1600 });
  assert.equal(q.sopra, 507.52);
  assert.equal(q.pignorabile, 101.5);
  const ader = quotaPensione({ creditore: 'ader', netto: 1600 });
  assert.equal(ader.pignorabile, 101.5, 'il massimo resta un quinto');
  assert.deepEqual(ader.conFasce, { frazione: [1, 10], pignorabile: 50.75 }, 'accanto, il conto con le fasce');
});

test('cumulo: cause diverse fino alla metà, stessa causa nello stesso quinto', () => {
  assert.equal(quotaStipendio({ creditore: 'privato', netto: 2000, altri: 'diversa', gia_trattenuto: 600 }).pignorabile, 400);
  assert.equal(quotaStipendio({ creditore: 'privato', netto: 2000, altri: 'diversa', gia_trattenuto: 800 }).pignorabile, 200, 'metà di 2.000 meno 800');
  assert.equal(quotaStipendio({ creditore: 'privato', netto: 2000, altri: 'stessa', gia_trattenuto: 400 }).pignorabile, 0);
  const alimenti = quotaStipendio({ creditore: 'alimenti', netto: 1800 });
  assert.equal(alimenti.pignorabile, null);
  assert.equal(alimenti.manca, 'quota_giudice');
  assert.equal(quotaStipendio({ creditore: 'alimenti', netto: 1800, quota_giudice: 500 }).pignorabile, 500);
});

test('cessione del quinto: il pignoramento prende solo fino alla metà del netto', () => {
  assert.equal(quotaStipendio({ creditore: 'privato', netto: 1500, cessione: 300 }).pignorabile, 300, '300 + 300 non supera la metà');
  const q = quotaStipendio({ creditore: 'privato', netto: 1500, cessione: 600 });
  assert.equal(q.pignorabile, 150);
  assert.equal(q.resta, 750);
});

test('conto: stipendio già accreditato protetto fino al triplo dell\'assegno sociale, e il tetto del blocco', () => {
  assert.equal(bloccoMassimo(1100), 2100);
  assert.equal(bloccoMassimo(1100.01), 2700.01);
  assert.equal(bloccoMassimo(3200), 4800);
  assert.equal(bloccoMassimo(4000), 6000);
  const c = sommeSulConto({ creditore: 'privato', saldo: 3000, accredito: 'stipendio', debito: 800 });
  assert.equal(c.bloccabile, 1361.28);
  assert.equal(c.libero, 1638.72);
  assert.equal(sommeSulConto({ creditore: 'privato', saldo: 3000, accredito: 'stipendio', debito: 200 }).bloccabile, 1200, 'il debito più 1.000 euro');
  assert.equal(sommeSulConto({ creditore: 'privato', saldo: 1500, accredito: 'pensione' }).bloccabile, 0);
  assert.equal(sommeSulConto({ creditore: 'privato', saldo: 3000, accredito: 'misti', saldo_lavoro: 1000 }).bloccabile, 2000);
  assert.equal(sommeSulConto({ creditore: 'ader', saldo: 3000, accredito: 'stipendio', ultimo_accredito: 2000 }).bloccabile, 1000, 'l\'ultimo stipendio resta libero');
  assert.equal(sommeSulConto({ creditore: 'privato', saldo: 3000, accredito: 'misti' }).manca, 'saldo_lavoro');
});

test('casa con l\'Agenzia delle entrate-Riscossione: unica casa protetta, 120.000 e 20.000 euro', () => {
  const unica = valutaPignoramento({ creditore: 'ader', oggetto: 'casa', unico_immobile: true, residenza: true, lusso: false, debito: 35000 }, { oggi: OGGI });
  assert.equal(unica.verdetto.tono, 'si');
  assert.match(unica.verdetto.testo, /ipoteca/);
  assert.equal(valutaPignoramento({ creditore: 'ader', oggetto: 'casa', unico_immobile: false, debito: 100000 }, { oggi: OGGI }).verdetto.tono, 'si');
  assert.equal(valutaPignoramento({ creditore: 'ader', oggetto: 'casa', unico_immobile: false, debito: 130000 }, { oggi: OGGI }).verdetto.tono, 'no');
  assert.equal(valutaPignoramento({ creditore: 'ader', oggetto: 'casa', unico_immobile: true, residenza: true }, { oggi: OGGI }).verdetto.tono, 'dato', 'serve sapere se è di lusso');
  assert.equal(valutaPignoramento({ creditore: 'privato', oggetto: 'casa' }, { oggi: OGGI }).verdetto.tono, 'no', 'i privati possono pignorare anche la prima casa');
});

test('termini: 20 giorni per l\'opposizione agli atti, con sabati e festivi, senza pausa di agosto', () => {
  assert.equal(termineAtti('2026-12-04'), '2026-12-24');
  assert.equal(termineAtti('2026-12-06'), '2026-12-28', '26 dicembre è sabato e Santo Stefano: si va a lunedì');
  assert.equal(termineAtti('2026-07-20'), '2026-08-10', 'il 9 agosto è domenica; agosto non sospende');
  const e = valutaPignoramento({ creditore: 'privato', oggetto: 'stipendio', netto: 1450, fase: 'precetto', data_atto: '2026-12-04' }, { oggi: OGGI });
  const date = Object.fromEntries(e.scadenze.map((s) => [s.fonte, s.data]));
  assert.equal(date.precetto, '2026-12-14');
  assert.equal(date.opposizione_atti, '2026-12-24');
  assert.equal(date.precetto_90, '2027-03-04');
  const f = valutaPignoramento({ creditore: 'ader', oggetto: 'auto', fase: 'preavviso', data_atto: '2026-12-05' }, { oggi: OGGI });
  assert.equal(f.scadenze[0].data, '2027-01-04');
});

test('conversione: almeno un sesto da depositare, il resto fino a 48 rate', () => {
  const e = valutaPignoramento({ creditore: 'privato', oggetto: 'beni', fase: 'pignoramento', data_atto: '2026-12-10', debito: 6000 }, { oggi: OGGI });
  assert.equal(e.calcolo.conversione.sesto, 1000);
  assert.ok(e.passi.some((p) => /104,17/.test(p.testo)), '5.000 euro in 48 rate');
  assert.ok(e.scadenze.some((s) => s.fonte === 'pignoramento_45' && s.data === '2027-01-24'));
});

test('dal 1° gennaio 2027 le fonti della riscossione citano il testo unico', () => {
  const s = { creditore: 'ader', oggetto: 'stipendio', netto: 1500 };
  assert.ok(valutaPignoramento(s, { oggi: OGGI }).fonti.some((f) => /72-ter/.test(f.titolo)));
  assert.ok(valutaPignoramento(s, { oggi: '2027-01-05' }).fonti.some((f) => /art\. 171/.test(f.titolo)));
});

test('testo semplice, mancanze e lettere', () => {
  const vuoto = valutaPignoramento({}, { oggi: OGGI });
  assert.equal(vuoto.verdetto.tono, 'dato');
  const e = valutaPignoramento({ creditore: 'privato', oggetto: 'stipendio', netto: 1450, debito: 6800, lettera: 'limiti' }, { oggi: OGGI });
  const t = testo(e);
  assert.match(t, /Al massimo 290\s€ al mese/);
  assert.match(t, /circa 24 mesi/);
  assert.match(t, /non un parere legale/);
  const l = lettera({ creditore: 'privato', oggetto: 'stipendio', netto: 1450 }, e);
  assert.match(l, /545/);
  assert.match(l, /290,00/);
  assert.match(l, /campo-vuoto/, 'i dati mancanti restano da completare');
  const b = valutaPignoramento({ creditore: 'privato', oggetto: 'conto', saldo: 3000, accredito: 'stipendio' }, { oggi: OGGI });
  assert.equal(b.documento.tipo, 'banca');
  assert.match(lettera({ creditore: 'privato', oggetto: 'conto' }, b), /1\.638,72/);
  const r = valutaPignoramento({ creditore: 'ader', oggetto: 'auto', lettera: 'rate' }, { oggi: OGGI });
  assert.match(lettera({ creditore: 'ader', debito: 2400 }, r), /art\. 19 del d\.P\.R\. 602\/1973/);
  for (const d of DOMANDE.filter((d) => ['numero', 'euro'].includes(d.tipo))) assert.ok(d.segnaposto, `segnaposto per ${d.id}`);
});

test('dati: fonti.js generato da fonti.json, indirizzi ufficiali, nessuna regola senza norma', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.equal(Object.keys(FONTI.regole).length, json.regole.length);
  assert.equal(FONTI.assegno_sociale.mensile, json.assegno_sociale.mensile);
  for (const [id, r] of Object.entries(FONTI.regole)) {
    assert.ok(/^https:\/\/www\.(normattiva|inps)\.it\//.test(r.norma.url), id);
    assert.ok(r.testo && r.testo.length > 20, id);
    if (r.dal2027) assert.match(r.dal2027.url, /2025-03-24;33:1~art\d+$/, id);
  }
  assert.ok(json.regole.every((r) => !r.norma.url.includes('normattiva') || r.note), 'ogni norma letta ha la data di vigore');
});
