import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcolaCosto, minimo, scatti, indennita, fasciaContributi, pagaOrariaEffettiva, preavviso, scadenzeContributi,
  tabellaMinimi, testo, num, anniInteri, FONTI, VERIFICATO, LIVELLI, VITTO_MESE,
} from '../src/regole.js';
import { lettera, prospetto } from '../src/documento.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';

const OGGI = '2026-12-13';

test('dati: minimi 2026 della tabella ministeriale, vitto e alloggio, contributi INPS e fonti', () => {
  assert.equal(FONTI.anno, 2026);
  assert.match(VERIFICATO, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(LIVELLI, ['A', 'AS', 'B', 'BS', 'C', 'CS', 'D', 'DS']);
  const m = FONTI.minimi.livelli;
  assert.equal(m.A.conviventi, 908.10);
  assert.equal(m.CS.conviventi, 1193.84);
  assert.equal(m.DS.orario, 9.97);
  assert.equal(m.B.tabella_b, 702.25); // tabella ministeriale (il libretto del CCNL ha 702,35)
  // i minimi crescono con il livello
  for (let i = 1; i < LIVELLI.length; i += 1) {
    assert.ok(m[LIVELLI[i]].conviventi > m[LIVELLI[i - 1]].conviventi, LIVELLI[i]);
    assert.ok(m[LIVELLI[i]].orario > m[LIVELLI[i - 1]].orario, LIVELLI[i]);
  }
  assert.equal(VITTO_MESE, 199.8);
  assert.equal(FONTI.inps.fasce[0].con_cuaf, 1.70);
  assert.equal(FONTI.inps.oltre24.con_cuaf, 1.24);
  for (const [id, r] of Object.entries(FONTI.regole)) {
    assert.ok(r.testo && r.norma?.titolo, id);
    assert.match(r.norma.url, /^https:\/\/(www\.normattiva\.it|www\.inps\.it|lavorodomestico\.assindatcolf\.it|www\.informazionefiscale\.it)\//, id);
  }
  assert.equal(tabellaMinimi().length, 8);
});

test('minimo: tabelle A, B e C; convivenza ridotta solo per B, B super e C', () => {
  assert.deepEqual(minimo('CS', 'convivente'), { tipo: 'mensile', importo: 1193.84, tabella: 'A' });
  assert.deepEqual(minimo('BS', 'convivente_ridotto'), { tipo: 'mensile', importo: 737.39, tabella: 'B' });
  assert.equal(minimo('CS', 'convivente_ridotto'), null);
  assert.equal(minimo('A', 'convivente_ridotto'), null);
  assert.deepEqual(minimo('B', 'non_convivente'), { tipo: 'orario', importo: 7.01, tabella: 'C' });
  assert.equal(minimo('Z', 'convivente'), null);
});

test('scatti: uno ogni due anni dal mese dopo il biennio, al massimo 7', () => {
  assert.deepEqual(scatti('2024-03-15', '2026-03-31'), { n: 0, prossimo: '2026-04-01' });
  assert.deepEqual(scatti('2024-03-15', '2026-04-01'), { n: 1, prossimo: '2028-04-01' });
  assert.equal(scatti('2000-01-10', OGGI).n, 7);
  assert.equal(scatti('2000-01-10', OGGI).prossimo, null);
  // 29 febbraio: il biennio si compie il 28 febbraio
  assert.equal(scatti('2024-02-29', '2026-03-01').n, 1);
  assert.equal(anniInteri('2021-12-14', OGGI), 4);
  assert.equal(anniInteri('2021-12-13', OGGI), 5);
});

test('indennità: baby sitter sotto i 6 anni, più persone non autosufficienti, certificazione UNI', () => {
  assert.equal(indennita({ bambini_6: true }, 'BS', 'convivente').voci[0].mensile, 138.54);
  assert.equal(indennita({ bambini_6: true }, 'BS', 'convivente_ridotto').voci[0].mensile, 97.06);
  assert.equal(indennita({ bambini_6: true }, 'BS', 'non_convivente').voci[0].orario, 0.84);
  assert.equal(indennita({ bambini_6: true }, 'B', 'convivente').voci.length, 0);
  assert.equal(indennita({ piu_persone: true }, 'DS', 'non_convivente').voci[0].orario, 0.70);
  assert.equal(indennita({ uni: true }, 'CS', 'convivente').voci[0].mensile, 30.27);
  assert.equal(indennita({ uni: true }, 'CS', 'non_convivente').senzaOrario, true);
  assert.equal(indennita({ uni: true }, 'DS', 'convivente').voci.length, 0);
});

test('contributi INPS 2026: le tre fasce, la soglia delle 24 ore, contratto a termine e senza CUAF', () => {
  // esempio della scheda INPS: 8 € l'ora, 30 ore, vitto e alloggio -> sopra le 24 ore è fisso
  assert.equal(fasciaContributi({ ore: 30, effettiva: 10 }).orario, 1.24);
  assert.equal(fasciaContributi({ ore: 25 }).orario, 1.24);
  assert.equal(fasciaContributi({ ore: 24, effettiva: 9.61 }).orario, 1.70); // «fino a 9,61» compreso
  assert.equal(fasciaContributi({ ore: 24, effettiva: 9.62 }).orario, 1.92);
  assert.equal(fasciaContributi({ ore: 10, effettiva: 11.70 }).orario, 1.92);
  assert.equal(fasciaContributi({ ore: 10, effettiva: 11.71 }).orario, 2.34);
  assert.equal(fasciaContributi({ ore: 10, effettiva: 12, td: true }).orario, 2.50);
  assert.equal(fasciaContributi({ ore: 10, effettiva: 12, td: true, sostituzione: true }).orario, 2.34);
  assert.equal(fasciaContributi({ ore: 40, cuaf: false }).orario, 1.25);
  assert.equal(fasciaContributi({ ore: 40 }).lavoratore, 0.31);
  assert.equal(fasciaContributi({ ore: 40 }).datore, 0.93);
  assert.equal(fasciaContributi({ ore: 10 }), null); // sotto le 24 ore serve la paga
  // paga oraria effettiva: 8 € + vitto 6,66 × 6 / 30 + 1/12 (metodo della scheda INPS)
  assert.equal(pagaOrariaEffettiva({ pagaOraria: 8, ore: 30, vitto: true }), 10.11);
  assert.equal(pagaOrariaEffettiva({ pagaOraria: 7.01, ore: 10 }), 7.59);
});

test('preavviso: 25 ore e oltre 15 o 30 giorni, dimissioni a metà; sotto le 25 ore 8 o 15 giorni', () => {
  assert.deepEqual(preavviso(54, '2024-01-10', OGGI), { licenziamento: 15, dimissioni: 7.5, oltre: false, pieno: true, soglia: 5 });
  assert.equal(preavviso(54, '2021-12-12', OGGI).licenziamento, 30);
  assert.equal(preavviso(54, '2021-12-13', OGGI).licenziamento, 15); // 5 anni esatti: non ancora «oltre»
  assert.deepEqual(preavviso(12, '2025-01-10', OGGI), { licenziamento: 8, dimissioni: 8, oltre: false, pieno: false, soglia: 2 });
  assert.equal(preavviso(12, '2020-01-10', OGGI).dimissioni, 15);
  assert.equal(preavviso(null, '2020-01-10', OGGI), null);
});

test('scadenze dei contributi: il 10 dopo ogni trimestre, domenica e festivi spostano, il sabato no', () => {
  const s = scadenzeContributi(OGGI);
  assert.deepEqual(s.map((x) => x.data), ['2027-01-11', '2027-04-10', '2027-07-10', '2027-10-11']);
  assert.equal(s[0].periodo, 'ottobre-dicembre 2026');
  // terzo trimestre 2026: sabato 10 ottobre (notizia INPS del 5/10/2026)
  assert.equal(scadenzeContributi('2026-10-01')[0].data, '2026-10-10');
  // i trimestri prima dell'assunzione non contano
  assert.equal(scadenzeContributi(OGGI, { inizio: '2027-01-11' })[0].data, '2027-04-10');
});

test('badante convivente CS 54 ore: paga, tredicesima con vitto e alloggio, TFR, contributi, costo', () => {
  const e = calcolaCosto({ convivenza: 'convivente', livello: 'CS', ore_settimana: 54, data_inizio: '2027-01-11' }, { oggi: OGGI });
  assert.equal(e.conto.denaroMese, 1193.84);
  assert.equal(e.conto.tredicesima, 1393.64); // 1.193,84 + 199,80
  assert.equal(e.conto.tfrAnno, 1342.02); // 1.393,64 × 13 / 13,5
  assert.equal(e.contributi.orario, 1.24);
  assert.equal(e.contributi.trimestre, 912.6); // (1,24 + 0,06) × 54 × 13
  assert.equal(e.conto.costoAnno, 19785.5);
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /1\.648,79 € al mese/);
  const com = e.scadenze.find((x) => /Comunicare/.test(x.titolo));
  assert.equal(com.data, '2027-01-10'); // il giorno prima, anche se è domenica
  assert.equal(e.prova, 30);
  assert.equal(e.preavviso.licenziamento, 15);
});

test('colf a ore sotto il minimo: segnale e conto sul minimo; sopra il minimo: superminimo', () => {
  const sotto = calcolaCosto({ convivenza: 'non_convivente', livello: 'B', ore_settimana: 10, paga: 6.5 }, { oggi: OGGI });
  assert.ok(sotto.voci.some((v) => v.esito === 'no' && /sotto il minimo di 7,01/.test(v.titolo)));
  assert.equal(sotto.conto.pagaOraria, 7.01);
  assert.equal(sotto.verdetto.tono, 'forse');
  const sopra = calcolaCosto({ convivenza: 'non_convivente', livello: 'B', ore_settimana: 10, paga: 9 }, { oggi: OGGI });
  assert.equal(sopra.conto.denaroMese, 390);
  assert.ok(sopra.conto.righe.some((r) => /Superminimo/.test(r.voce) && r.importo === 1.99));
  assert.equal(sopra.contributi.orario, 1.92); // 9 × 13/12 = 9,75 > 9,61
  assert.equal(sopra.prova, 8);
});

test('scatti e anzianità nel conto; dati mancanti chiesti senza inventare', () => {
  const e = calcolaCosto({ convivenza: 'non_convivente', livello: 'B', ore_settimana: 12, data_inizio: '2020-03-02' }, { oggi: OGGI });
  assert.ok(e.conto.righe.some((r) => /3 scatti/.test(r.voce) && r.importo === 0.84));
  assert.equal(e.preavviso.licenziamento, 15);
  const vuoto = calcolaCosto({}, { oggi: OGGI });
  assert.equal(vuoto.verdetto.tono, 'dato');
  assert.deepEqual(vuoto.voci.map((v) => v.dato), ['convivenza', 'livello']);
  const senzaOre = calcolaCosto({ convivenza: 'non_convivente', livello: 'BS' }, { oggi: OGGI });
  assert.equal(senzaOre.verdetto.tono, 'dato');
  assert.equal(senzaOre.contributi, null);
  assert.ok(senzaOre.voci.some((v) => v.dato === 'ore_settimana'));
  const ridotta = calcolaCosto({ convivenza: 'convivente_ridotto', livello: 'CS', ore_settimana: 20 }, { oggi: OGGI });
  assert.equal(ridotta.verdetto.tono, 'no');
  const troppe = calcolaCosto({ convivenza: 'convivente', livello: 'B', ore_settimana: 60 }, { oggi: OGGI });
  assert.ok(troppe.voci.some((v) => v.esito === 'no' && /massimo è 54/.test(v.titolo)));
});

test('agevolazioni: deduzione fino a 1.549,37 €, detrazione 19% su 2.100 € fino a 40.000 € di reddito', () => {
  const e = calcolaCosto({ convivenza: 'convivente', livello: 'CS', ore_settimana: 54, non_autosufficiente: true, reddito: 30000 }, { oggi: OGGI });
  const ded = e.agevolazioni.find((a) => a.id === 'deduzione');
  assert.equal(ded.importo, 1549.37);
  const det = e.agevolazioni.find((a) => a.id === 'detrazione');
  assert.equal(det.importo, 399);
  assert.equal(det.esito, 'si');
  const ricco = calcolaCosto({ convivenza: 'convivente', livello: 'CS', ore_settimana: 54, non_autosufficiente: true, reddito: 40000.01 }, { oggi: OGGI });
  assert.equal(ricco.agevolazioni.find((a) => a.id === 'detrazione').esito, 'no');
  const piccola = calcolaCosto({ convivenza: 'non_convivente', livello: 'A', ore_settimana: 4 }, { oggi: OGGI });
  assert.ok(piccola.agevolazioni.find((a) => a.id === 'deduzione').importo < 1549.37);
  assert.ok(e.fonti.some((f) => /i-septies/.test(f.titolo)));
  assert.ok(e.avvertenze.some((a) => /art\. 14, comma 1, lettera bb\)/.test(a)));
});

test('over 80: prestazione universale fino al 31/12/2026, esonero solo per le assunzioni entro il 2025', () => {
  const base = { convivenza: 'convivente', livello: 'CS', ore_settimana: 54, eta_assistito: 86, accompagnamento: true };
  const pu = (s, oggi = OGGI) => calcolaCosto({ ...base, ...s }, { oggi }).agevolazioni.find((a) => a.id === 'prestazione_universale');
  assert.equal(pu({ isee_sociosanitario: 5200 }).esito, 'forse');
  assert.equal(pu({ isee_sociosanitario: 5200 }).importo, 850);
  assert.equal(pu({ isee_sociosanitario: 6000.5 }).esito, 'no');
  assert.equal(pu({}).esito, 'dato');
  assert.equal(pu({ accompagnamento: false }).esito, 'no');
  assert.match(pu({ isee_sociosanitario: 5200 }, '2027-01-05').titolo, /finiva il 31 dicembre 2026/);
  const es = (inizio) => calcolaCosto({ ...base, data_inizio: inizio }, { oggi: OGGI }).agevolazioni.find((a) => a.id === 'esonero_over80');
  assert.equal(es('2026-02-01').esito, 'no');
  assert.equal(es('2025-06-01').esito, 'forse');
  const giovane = calcolaCosto({ ...base, eta_assistito: 70 }, { oggi: OGGI });
  assert.ok(!giovane.agevolazioni.some((a) => a.id === 'prestazione_universale'));
});

test('avvertenze di fine anno e testo semplice per il server MCP', () => {
  const e = calcolaCosto({ convivenza: 'non_convivente', livello: 'BS', ore_settimana: 25, bambini_6: true }, { oggi: OGGI });
  assert.ok(e.avvertenze.some((a) => /minimi 2027/.test(a)));
  assert.equal(e.conto.pagaOraria, 8.29);
  const t = testo(e);
  assert.match(t, /Ti costa circa/);
  assert.match(t, /Contributi INPS 2026: 1,24 €/);
  assert.match(t, /Fonti \(verificate il/);
  const dopo = calcolaCosto({ convivenza: 'non_convivente', livello: 'BS', ore_settimana: 25 }, { oggi: '2027-02-01' });
  assert.match(dopo.avvertenze[0], /valori del 2026/);
  assert.equal(num('1.300,50'), 1300.5);
});

test('documenti: lettera con gli elementi dell\'art. 6 e prospetto con trattenute e netto', () => {
  const r = { convivenza: 'convivente', livello: 'CS', ore_settimana: 54, data_inizio: '2027-01-11', lavoratore: 'Ana' };
  const e = calcolaCosto(r, { oggi: OGGI });
  const l = lettera(r, e);
  for (const pezzo of ['CNEL H501', '11 gennaio 2027', 'C super', '30 giorni di lavoro effettivo', 'convivente', 'Ana', '0,06 €', 'campo-vuoto']) assert.ok(l.includes(pezzo), pezzo);
  const p = prospetto({ ...r, mese: 'gennaio 2027' }, e);
  assert.match(p, /1\.193,84 €/);
  assert.match(p, /Netto da pagare/);
  assert.match(p, /199,80 €/);
  // nessun dato personale nelle domande con nomi «personali» fuori dalla sezione dei documenti
  const personali = DOMANDE.filter((d) => ['datore', 'lavoratore', 'luogo_lavoro'].includes(d.id));
  assert.ok(personali.every((d) => d.sezione === 'tuoi'));
  assert.ok(SEZIONI.some((s) => s.id === 'tuoi'));
  // ogni domanda numerica ha un segnaposto
  for (const d of DOMANDE.filter((x) => ['numero', 'euro'].includes(x.tipo))) assert.ok(d.segnaposto, d.id);
});
