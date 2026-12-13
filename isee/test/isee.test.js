// Il mio ISEE: scala di equivalenza, franchigie, casa, titoli di Stato, affitto, versioni 2026,
// ISEE corrente, scadenze, difformità, aiuti di Mi spetta, dati preparati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  valutaIsee, testo, calcola, scala, parametroBase, maggiorazioneFigli, maggiorazioneLavoro, franchigiaMobiliare,
  sogliaCasa, valoreImu, iseeCorrente, scadenze, difformita, riquadroPerTe, piuMesi, FONTI, CAPOLUOGHI, VERIFICATO,
} from '../src/regole.js';
import { aiutiDaSoglie, intervalli } from '../src/soglie.js';
import { DOMANDE } from '../src/domande.js';
import { vociDocumenti } from '../src/documento.js';

const OGGI = '2026-12-13';
const FAMIGLIA = { anno: '2027', componenti: 4, figli: 2, figli_minori: 2, figli_sotto3: 1, genitori: 'due', lavoro_due: 'entrambi', disabili: 0, dip_1: 28000, dip_2: 16000, auu: 3000, casa: 'proprieta', comune_casa: 'altro', casa_rendita: 700, casa_mutuo: 40000, conti_saldo: 8000, conti_giacenza: 9500, titoli_stato: 20000, altri_investimenti: 5000 };

test('scala di equivalenza: parametri base e 0,35 per ogni persona oltre la quinta', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(parametroBase), [1, 1.57, 2.04, 2.46, 2.85, 3.2, 3.55]);
  assert.equal(parametroBase(0), null);
});

test('maggiorazioni per i figli: ordinario dai tre figli, prestazioni familiari dai due (legge 199/2025)', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 7].map((n) => maggiorazioneFigli(n, 'ordinario')), [0, 0, 0.2, 0.35, 0.5, 0.5]);
  assert.deepEqual([1, 2, 3, 4, 5, 7].map((n) => maggiorazioneFigli(n, 'familiari')), [0, 0.1, 0.25, 0.4, 0.55, 0.55]);
});

test('maggiorazione per genitori che lavorano: 0,2, 0,3 con un figlio sotto i 3 anni; genitore solo non lavoratore', () => {
  assert.equal(maggiorazioneLavoro({ componenti: 3, figli: 1, figli_minori: 1, genitori: 'due', lavoro_due: 'entrambi' }).valore, 0.2);
  assert.equal(maggiorazioneLavoro({ componenti: 3, figli: 1, figli_minori: 1, figli_sotto3: 1, genitori: 'due', lavoro_due: 'entrambi' }).valore, 0.3);
  assert.equal(maggiorazioneLavoro({ componenti: 3, figli: 1, figli_minori: 1, genitori: 'due', lavoro_due: 'uno' }).valore, 0);
  assert.equal(maggiorazioneLavoro({ componenti: 2, figli: 1, figli_minori: 1, genitori: 'uno', lavoro_solo: true }).valore, 0.2);
  assert.equal(maggiorazioneLavoro({ componenti: 2, figli: 1, figli_minori: 1, genitori: 'uno', lavoro_solo: false, altro_genitore: 'assente' }).valore, 0.2, 'lettera c)');
  assert.equal(maggiorazioneLavoro({ componenti: 2, figli: 1, figli_minori: 1, genitori: 'uno', lavoro_solo: false, altro_genitore: 'presente' }).valore, 0);
  assert.equal(maggiorazioneLavoro({ componenti: 3, figli: 1, figli_minori: 1, genitori: 'uno', lavoro_solo: false, altro_genitore: 'assente' }).valore, 0, 'nel nucleo c\'è un\'altra persona');
  assert.equal(maggiorazioneLavoro({ componenti: 3, figli: 1, figli_minori: 1 }).dato, 'genitori');
  const s = scala({ componenti: 5, figli: 3, figli_minori: 3, genitori: 'due', lavoro_due: 'entrambi', disabili: 1 });
  assert.equal(s.totale, 3.75, '2,85 + 0,2 (tre figli) + 0,2 (lavoro) + 0,5 (disabilità)');
});

test('franchigia del patrimonio mobiliare: 6.000 + 2.000 a persona fino a 10.000, più 1.000 dal terzo figlio', () => {
  assert.equal(franchigiaMobiliare(1, 0), 6000);
  assert.equal(franchigiaMobiliare(2, 0), 8000);
  assert.equal(franchigiaMobiliare(3, 1), 10000);
  assert.equal(franchigiaMobiliare(6, 4), 12000);
});

test('casa di abitazione: 52.500 € ordinario, 91.500 o 120.000 € per le prestazioni familiari, 2.500 € per figlio', () => {
  assert.equal(sogliaCasa('ordinario', 2), 52500);
  assert.equal(sogliaCasa('ordinario', 4), 57500);
  assert.equal(sogliaCasa('familiari', 1), 91500);
  assert.equal(sogliaCasa('familiari', 3), 96500);
  assert.equal(sogliaCasa('familiari', 2, true), 122500);
  assert.equal(valoreImu(700), 117600);
});

test('esempio calcolato a mano: famiglia di quattro con casa e mutuo', () => {
  const o = calcola(FAMIGLIA, 'ordinario');
  assert.equal(o.isr.totale, 41130, '25.000 + 13.000 + 3.000 di Assegno unico + 130 di reddito figurativo');
  assert.equal(o.isp.mobiliare, 4500, '9.500 di giacenza + 5.000 - 10.000; i 20.000 di BTP non contano');
  assert.equal(o.isp.casa, 16733.33, '(117.600 - 40.000 - 52.500) × 2/3');
  assert.equal(o.ise, 45376.67);
  assert.equal(o.scala.totale, 2.76);
  assert.equal(o.isee, 16440.82);
  const f = calcola(FAMIGLIA, 'familiari');
  assert.equal(f.isp.casa, 0, 'sotto i 94.000 €');
  assert.equal(f.scala.totale, 2.86);
  assert.equal(f.isee, 14695.8);
  assert.equal(calcola(FAMIGLIA, 'senza_auu').isee, 13646.85);
});

test('titoli di Stato oltre i 50.000 € contano, anche per il reddito figurativo; affitto con il suo tetto', () => {
  const p = calcola({ anno: '2026', componenti: 2, pens_1: 19000, pens_2: 11000, casa: 'altro', titoli_stato: 60000 }, 'ordinario');
  assert.equal(p.isp.totale, 2000, '10.000 sopra i 50.000 meno 8.000 di franchigia');
  assert.equal(p.isr.totale, 19000 - 1000 + 11000 - 1000 + 260);
  const a = calcola({ anno: '2027', componenti: 2, figli: 1, figli_minori: 1, genitori: 'uno', lavoro_solo: true, dip_1: 14000, casa: 'affitto', canone: 9000 }, 'ordinario');
  assert.equal(a.isr.affitto, 7000);
  assert.equal(a.isr.totale, 14000 - 2800 - 7000);
  assert.equal(a.isee, Math.round(((4200) / 1.77) * 100) / 100);
  const zero = calcola({ anno: '2027', componenti: 1, dip_1: 5000, casa: 'affitto', canone: 6000 }, 'ordinario');
  assert.equal(zero.isr.totale, 0, 'l\'affitto si toglie fino a concorrenza');
});

test('dati mancanti: niente stima ma «servono risposte»', () => {
  const e = valutaIsee({ anno: '2027', dip_1: 20000 }, { oggi: OGGI });
  assert.equal(e.varianti.ordinario.isee, null);
  assert.equal(e.verdetto.tono, 'dato');
  assert.deepEqual(e.mancano, ['componenti', 'casa']);
  assert.ok(calcola({ componenti: 3, figli: 1, figli_minori: 1, casa: 'altro' }).mancano.includes('genitori'));
});

test('ISEE corrente: perdita del lavoro dopo il 1° gennaio dell\'anno dei redditi, variazione oltre il 25%, sei mesi', () => {
  const r = { anno: '2026', componenti: 3, figli: 1, figli_minori: 1, genitori: 'due', lavoro_due: 'entrambi', dip_1: 30000, dip_2: 12000, casa: 'affitto', canone: 8400, conti_saldo: 5000, conti_giacenza: 6000, evento: 'lavoro_indeterminato', data_evento: '2026-09-30', tipo_cambiato: 'dipendente', reddito_prima: 30000, reddito_ora: 21000 };
  const base = calcola(r, 'ordinario');
  const c = iseeCorrente(r, base, { oggi: OGGI });
  assert.equal(c.possibile, true);
  assert.equal(c.condizione, true);
  assert.ok(c.isee < base.isee);
  assert.equal(c.isr, base.isr.totale - 9000, 'da 30.000 a 21.000: la detrazione resta 3.000 in tutti e due i casi');
  assert.equal(c.validita.fino, '2027-06-13');
  // evento troppo vecchio e calo piccolo: no
  const vecchio = iseeCorrente({ ...r, data_evento: '2023-05-01', reddito_ora: 28000 }, base, { oggi: OGGI });
  assert.equal(vecchio.possibile, false);
  // solo calo di reddito: serve più del 25%
  assert.equal(iseeCorrente({ ...r, evento: 'calo', data_evento: undefined, reddito_ora: 15000 }, base, { oggi: OGGI }).possibile, true);
  assert.equal(iseeCorrente({ ...r, evento: 'calo', data_evento: undefined, reddito_ora: 27000 }, base, { oggi: OGGI }).possibile, false);
  // contratto a termine senza 120 giorni: serve il dato
  const t = iseeCorrente({ ...r, evento: 'termine', reddito_ora: 28000 }, base, { oggi: OGGI });
  assert.equal(t.possibile, null);
  assert.equal(t.dato, 'giorni_120');
  assert.equal(piuMesi('2026-08-31', 6), '2027-02-28');
});

test('ISEE corrente per il patrimonio: oltre il 20% e dal 1° aprile', () => {
  const r = { ...FAMIGLIA, evento: 'calo', tipo_cambiato: 'dipendente', reddito_prima: 16000, reddito_ora: 16000, patrimonio_cambiato: true, conti_prec: 30000, altri_prec: 5000 };
  const c = iseeCorrente(r, calcola(r, 'ordinario'), { oggi: OGGI });
  assert.equal(c.patrimonio.possibile, true);
  assert.equal(c.patrimonio.dal, '2027-04-01');
  assert.equal(c.patrimonio.giaAperto, false);
});

test('validità al 31 dicembre e scadenze dell\'Assegno unico', () => {
  const s = scadenze({ anno: '2027', figli: 1 }, { oggi: OGGI });
  assert.deepEqual(s.map((x) => x.data), ['2027-02-28', '2027-06-30', '2027-12-31']);
  const d = scadenze({ anno: '2026', data_dsu: '2026-02-10' }, { oggi: OGGI });
  assert.equal(d[0].data, '2026-12-31');
  assert.equal(d[0].giorniMancanti, 18);
  assert.equal(scadenze({ anno: '2028', figli: 2 }, { oggi: OGGI })[0].data, '2028-02-29', 'anno bisestile');
});

test('difformità: passi diversi per i dati scritti da te e per quelli degli archivi', () => {
  assert.equal(difformita({ difformita: 'no' }), null);
  assert.match(difformita({ difformita: 'si', tipo_difformita: 'archivi' }).passi[1].titolo, /10 giorni/);
  assert.match(difformita({ difformita: 'si', tipo_difformita: 'miei' }).passi[1].titolo, /DSU corretta/);
});

test('aiuti con la soglia: le soglie vengono dalle regole di Mi spetta, con l\'ISEE giusto per ciascuno', () => {
  const e = valutaIsee(FAMIGLIA, { oggi: OGGI });
  const per = Object.fromEntries(e.aiuti.voci.map((v) => [v.id, v]));
  assert.equal(per.assegno_inclusione.variante, 'familiari');
  assert.equal(per.assegno_inclusione.valore, 14695.8);
  assert.equal(per.assegno_inclusione.intervalli[0][1], 10140);
  assert.equal(per.bonus_nuovi_nati.variante, 'senza_auu');
  assert.equal(per.bonus_sociale_bollette.dentro, false);
  assert.equal(per.bonus_psicologo.dentro, true);
  assert.equal(per.bonus_psicologo.margine, 50000 - 16440.82);
  const luce = per.contributo_luce_isee_25000.intervalli[0];
  assert.ok(luce[0] > 9796 && luce[0] < 9796.02 && luce[1] === 25000, JSON.stringify(luce));
  assert.ok(!e.aiuti.voci.some((v) => v.id === 'assegno_unico'), 'l\'Assegno unico non ha una soglia di accesso');
});

test('testo semplice, fonti verificate e riquadro per «Per te»', () => {
  const e = valutaIsee(FAMIGLIA, { oggi: OGGI });
  const t = testo(e);
  assert.match(t, /ISEE stimato: 16\.440,82 €/);
  assert.match(t, /Scala di equivalenza: .* = 2,76/);
  assert.match(t, /non sostituisce la DSU/);
  assert.ok(e.fonti.every((f) => /^https:\/\/(www\.normattiva\.it|www\.inps\.it|www\.gazzettaufficiale\.it|www\.bancaditalia\.it|servizi2\.inps\.it)/.test(f.url)), JSON.stringify(e.fonti));
  const milano = riquadroPerTe({ istat: '015146' });
  assert.match(milano.titolo, /120\.000/);
  assert.equal(milano.azioni[0].ancora, 'istat=015146');
  assert.match(riquadroPerTe({ istat: '001001' }).titolo, /91\.500/);
  assert.equal(riquadroPerTe(null), null);
});

test('dati preparati: fonti, capoluoghi, domande con segnaposto, documenti', () => {
  const j = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(j.verificato_il, VERIFICATO);
  assert.equal(Object.keys(FONTI.regole).length, j.regole.length);
  for (const r of j.regole) assert.ok(r.testo && r.norma?.titolo && /^https:\/\//.test(r.norma.url), r.id);
  assert.ok(!JSON.stringify(j).includes('alberiperil' + 'futuro'));
  assert.equal(CAPOLUOGHI.length, 15);
  assert.ok(CAPOLUOGHI.every(([istat, nome, sigla]) => /^\d{6}$/.test(istat) && nome && /^[A-Z]{2}$/.test(sigla)));
  const comuni = JSON.parse(readFileSync(new URL('../../per-te/dati/comuni.json', import.meta.url), 'utf8')).comuni;
  for (const [istat, , sigla] of CAPOLUOGHI) assert.ok(comuni.some((c) => c[0] === istat && c[2] === sigla), istat);
  for (const d of DOMANDE.filter((x) => ['numero', 'euro'].includes(x.tipo))) assert.match(d.segnaposto || '', /^es\. \d/, d.id);
  assert.ok(vociDocumenti({ anno: '2027', casa: 'affitto' }).some(([t]) => /Contratto d'affitto registrato e canone del 2026/.test(t)));
  assert.ok(vociDocumenti({ anno: '2027' }).some(([t]) => /Redditi del 2025/.test(t)));
});

test('intervalli: una soglia trovata con la bisezione al centesimo', () => {
  const finta = { valuta: (s) => ({ requisiti: [{ testo: 'x', ok: s.isee === null ? null : s.isee <= 12345.67, dato: 'isee' }] }) };
  assert.deepEqual(intervalli(finta, { isee: null }, new Date()), [[0, 12345.67]]);
  assert.equal(aiutiDaSoglie({ componenti: 1, casa: 'altro' }, { ordinario: 5000, familiari: 5000, senza_auu: 5000 }, { oggi: OGGI }).voci.length > 5, true);
});
