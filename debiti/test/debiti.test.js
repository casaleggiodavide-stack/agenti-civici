import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  scala, conti, strade, valutaTasso, tabellaSoglie, trimestre, tribunaleDi, valutaDebiti, testo,
  riquadroPerTe, rataProposta, normalizza, FONTI, TASSI, CATEGORIE_TASSO,
} from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';

const OGGI = '2026-12-13';
const FAMIGLIA = { chi: 'consumatore', reddito_mensile: 1450, mensilita: '13', spese: 1250, persone: 3, prestiti_residuo: 18000, prestiti_rata: 390, carte_residuo: 6500, carte_rata: 220, finanziarie_residuo: 3200, finanziarie_rata: 150, casa: 'affitto', beni: false, esdebitato_prima: 'no' };
const strada = (r, id) => strade(r).find((s) => s.id === id);

test('scala di equivalenza dell\'ISEE per numero di persone (DPCM 159/2013)', () => {
  assert.equal(scala(1), 1);
  assert.equal(scala(3), 2.04);
  assert.equal(scala(5), 2.85);
  assert.equal(scala(6), 3.2);
  assert.equal(scala(7), 3.55);
  assert.equal(scala(0), null);
  assert.equal(scala(''), null);
});

test('conti del mese: tredicesima divisa su 12 mesi, quanto resta per le rate', () => {
  const c = conti(FAMIGLIA);
  assert.equal(c.redditoMese, 1570.83);
  assert.equal(c.redditoAnno, 18850);
  assert.equal(c.rate, 760);
  assert.equal(c.residui, 27700);
  assert.equal(c.disponibile, 320.83);
  assert.equal(c.resta, -439.17);
  assert.equal(c.quota, 48.38);
});

test('minimo per vivere (art. 68, comma 3) e soglia dell\'incapiente (art. 283, comma 2) dall\'assegno sociale 2026', () => {
  assert.equal(FONTI.valori.assegno_sociale_anno, 7101.12);
  const uno = conti({ reddito_mensile: 780, mensilita: 13, spese: 690, persone: 1 });
  assert.equal(uno.sogliaIncapiente, 10651.68); // 7.101,12 × 1,5 × 1
  assert.equal(uno.redditoAnno, 10140);
  assert.equal(uno.incapiente, true);
  const quattro = conti({ reddito_mensile: 2300, mensilita: 14, spese: 1300, persone: 4 });
  assert.equal(quattro.minimoMese, 1455.73); // 7.101,12 × 2,46 / 12
  assert.equal(quattro.sogliaIncapiente, 26203.13);
  assert.equal(quattro.incapiente, false);
});

test('reddito sopra la soglia ma sotto le spese per vivere: incapiente da valutare (seconda parte del comma 2)', () => {
  const c = conti({ reddito_mensile: 1200, spese: 1300, persone: 1 });
  assert.equal(c.incapiente, true);
  assert.equal(c.incapienteSoloSpese, true);
  const s = strada({ chi: 'consumatore', reddito_mensile: 1200, spese: 1300, persone: 1, casa: 'affitto', beni: false, prestiti_rata: 200, esdebitato_prima: 'no' }, 'incapiente');
  assert.equal(s.esito, 'forse');
});

test('consumatore sovraindebitato: ristrutturazione sì, concordato minore no', () => {
  assert.equal(strada(FAMIGLIA, 'ristrutturazione').esito, 'si');
  assert.equal(strada(FAMIGLIA, 'concordato_minore').esito, 'no');
  assert.equal(strada(FAMIGLIA, 'liquidazione').esito, 'forse'); // senza beni e sotto la soglia: prima l'incapiente
  assert.equal(strada(FAMIGLIA, 'incapiente').esito, 'si');
});

test('rate che ci stanno: nessuna procedura, piano di rientro', () => {
  const r = { ...FAMIGLIA, spese: 700 };
  const e = valutaDebiti(r, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'forse');
  assert.equal(strada(r, 'ristrutturazione').esito, 'forse');
  assert.match(e.passi[0].titolo, /Parla con i creditori/);
});

test('piccola impresa: soglie dell\'impresa minore e attività chiusa (artt. 2 e 74)', () => {
  const base = { chi: 'impresa', reddito_mensile: 1900, spese: 1200, persone: 2, fisco_rata: 420, fornitori_rata: 600, esdebitato_prima: 'no' };
  assert.equal(strada({ ...base, sopra_soglie: false, attivita_prosegue: true }, 'concordato_minore').esito, 'si');
  assert.equal(strada({ ...base, sopra_soglie: true }, 'concordato_minore').esito, 'no');
  assert.equal(strada({ ...base, sopra_soglie: false, attivita_prosegue: false }, 'concordato_minore').esito, 'forse');
  assert.equal(strada({ ...base }, 'concordato_minore').esito, 'dato');
  assert.equal(strada({ ...base, sopra_soglie: false }, 'ristrutturazione').esito, 'no');
});

test('esdebitazione negli ultimi cinque anni: niente ristrutturazione (art. 69), incapiente da verificare', () => {
  const r = { ...FAMIGLIA, esdebitato_prima: 'meno5' };
  assert.equal(strada(r, 'ristrutturazione').esito, 'no');
  assert.equal(strada(r, 'concordato_minore').esito, 'no');
  assert.equal(strada(r, 'incapiente').esito, 'forse');
  assert.equal(strada({ ...FAMIGLIA, esdebitato_prima: 'oltre5' }, 'ristrutturazione').esito, 'si');
});

test('la casa: mutuo in pari (art. 67, comma 5), casa venduta nella liquidazione, niente incapienza', () => {
  const r = { ...FAMIGLIA, casa: 'proprieta_mutuo', mutuo_in_regola: true, mutuo_rata: 610, mutuo_residuo: 96000 };
  assert.match(strada(r, 'ristrutturazione').casa, /rate del mutuo con ipoteca sulla casa dove vivi/);
  assert.match(strada(r, 'liquidazione').casa, /vende il liquidatore/);
  assert.equal(strada(r, 'incapiente').esito, 'no');
  assert.match(strada({ ...r, mutuo_in_regola: false }, 'ristrutturazione').casa, /non sei in pari/);
});

test('tasso soglia in vigore (4° trimestre 2026): sopra, uguale, sotto', () => {
  const sopra = valutaTasso({ taeg: 24.6, categoria: 'revolving' }, OGGI);
  assert.equal(sopra.esito, 'sopra');
  assert.equal(sopra.soglia, 24.5);
  assert.equal(valutaTasso({ taeg: 24.5, categoria: 'revolving' }, OGGI).esito, 'vicino'); // uguale non supera
  assert.equal(valutaTasso({ taeg: 15, categoria: 'personale' }, OGGI).esito, 'sotto');
  assert.equal(valutaTasso({ taeg: '18,5', categoria: 'personale' }, OGGI).esito, 'vicino'); // soglia 19,10
});

test('conta il trimestre della firma (d.l. 394/2000) e le classi di importo', () => {
  const t = valutaTasso({ taeg: 18, categoria: 'personale', data: '2025-08-15' }, OGGI);
  assert.equal(t.trimestre.dal, '2025-07-01');
  assert.equal(t.soglia, 17.78);
  assert.equal(t.esito, 'sopra');
  assert.equal(valutaTasso({ taeg: 20, categoria: 'quinto', importo: 15000 }, OGGI).soglia, 21.7875); // «fino a 15.000» comprende 15.000
  assert.equal(valutaTasso({ taeg: 20, categoria: 'quinto', importo: 15000.01 }, OGGI).soglia, 16.35);
  assert.equal(valutaTasso({ taeg: 18, categoria: 'quinto' }, OGGI).esito, 'dato'); // tra le due soglie: serve l'importo
  assert.equal(valutaTasso({ taeg: 30, categoria: 'quinto' }, OGGI).esito, 'sopra'); // sopra tutte
});

test('trimestri senza tabella: serve un dato, mai un\'ipotesi', () => {
  // dal 2018 a fine 2026 non ci sono buchi: il 1° trimestre 2026 viene dal comunicato del 30/12/2025
  assert.equal(trimestre('2026-03-01').dal, '2026-01-01');
  assert.equal(trimestre('2017-12-31'), null);
  const t = valutaTasso({ taeg: 20, categoria: 'personale', data: '2017-05-01' }, OGGI);
  assert.equal(t.esito, 'dato');
  assert.match(t.testo, /serie storica della Banca d'Italia/);
  assert.equal(valutaTasso({ taeg: 20, categoria: 'personale', data: '2016-05-01' }, OGGI).esito, 'dato');
  assert.equal(valutaTasso({ categoria: 'personale' }, OGGI).dato, 'taeg');
  assert.equal(tabellaSoglie(OGGI).scaduta, undefined);
  assert.equal(tabellaSoglie('2027-01-10').scaduta, true);
});

test('tribunale del circondario e riquadro per «Per te»', () => {
  assert.equal(tribunaleDi('072006').nome, 'Tribunale di Bari');
  assert.equal(tribunaleDi('999999'), null);
  const q = riquadroPerTe('072006');
  assert.equal(q.titolo, 'Tribunale di Bari');
  assert.deepEqual(q.azioni[0], { strumento: 'debiti', ancora: 'istat=072006', testo: 'Fai i conti e trova la strada' });
  assert.equal(riquadroPerTe('999999'), null);
  assert.equal(normalizza({ comune: { istat: '001272' } }).istat, '001272');
});

test('esito completo e testo semplice: fonti, avvertenze 2027, nessun parere legale', () => {
  const e = valutaDebiti({ ...FAMIGLIA, istat: '072006', taeg: 23.9, categoria_taeg: 'revolving', data_contratto: '2024-03-10', debiti_esclusi: true }, { oggi: OGGI });
  assert.equal(e.usura.esito, 'vicino');
  assert.equal(e.usura.soglia, 24.04);
  assert.ok(e.voci.some((v) => /non si cancellano mai/.test(v.titolo)));
  assert.ok(e.avvertenze.some((a) => /1° gennaio 2027/.test(a)));
  assert.ok(e.fonti.length > 20 && e.fonti.every((f) => /^https:\/\//.test(f.url)));
  const t = testo(e);
  assert.match(t, /Tribunale di Bari/);
  assert.match(t, /non un parere legale/);
});

test('lettere: rata proposta in proporzione ai debiti, campi mancanti evidenziati', () => {
  const r = { ...FAMIGLIA, documento: 'rientro', rientro_tipo: 'carte' };
  const p = rataProposta(r, 'carte');
  assert.equal(p.rata, 75); // 320,83 × 6.500 / 27.700
  assert.equal(p.mesi, 87);
  const html = lettera(r, 'rientro');
  assert.match(html, /75 €/);
  assert.match(html, /campo-vuoto">nome e cognome/);
  assert.equal(rataProposta({ ...r, rata_proposta: 120 }, 'carte').rata, 120);
  assert.match(lettera(r, 'sic'), /art\. 15 del Regolamento/);
  assert.match(lettera(r, 'cr'), /Centrale dei rischi/);
  assert.match(lettera(r, 'occ'), /sovraindebitamento/);
  assert.equal(oggetto({ numero_contratto: 'X1' }, 'rientro'), 'Proposta di piano di rientro - contratto n. X1');
});

test('dati preparati: tassi soglia completi e coerenti con la legge, fonti, Comuni e tribunali', () => {
  const chiavi = CATEGORIE_TASSO.map(([k]) => k).sort();
  let prima = null;
  for (const t of TASSI.trimestri) {
    assert.deepEqual([...new Set(t.righe.map((r) => r[0]))].sort(), chiavi, t.dal);
    for (const [, , , tegm, soglia] of t.righe) assert.ok(Math.abs(Math.min(tegm * 1.25 + 4, tegm + 8) - soglia) < 0.011, `${t.dal} ${tegm} ${soglia}`);
    if (prima && prima.al !== '2025-09-30') assert.equal(new Date(t.dal) - new Date(prima.al), 86400000, `buco prima del ${t.dal}`);
    prima = t;
  }
  assert.equal(TASSI.trimestri[0].dal, '2018-01-01');
  assert.equal(TASSI.trimestri.at(-1).al, '2026-12-31');
  for (const [id, r] of Object.entries(FONTI.regole)) assert.match(r.norma.url, /^https:\/\/(www\.normattiva\.it|www\.bancaditalia\.it|www\.inps\.it|eur-lex\.europa\.eu|www\.giustizia\.it)\//, id);
  const comuni = JSON.parse(readFileSync(new URL('../dati/comuni.json', import.meta.url), 'utf8'));
  assert.ok(comuni.comuni.length > 7800);
  const conTribunale = comuni.comuni.filter(([istat]) => tribunaleDi(istat)).length;
  assert.ok(conTribunale / comuni.comuni.length > 0.99, `${conTribunale} Comuni con tribunale`);
});
