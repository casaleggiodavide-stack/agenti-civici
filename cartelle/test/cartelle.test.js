// Cartelle e avvisi: termini per pagare e contestare, prescrizione, decadenza, rate, sospensione legale, lettere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaCartella, prescrizione, terminePagamento, normalizza, maxRate, rateEntiLocali, testo, piuAnni, FONTI, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';
import { iso } from '../src/comune/date.js';

const OGGI = { oggi: '2026-12-05' };
const v = (atto, o = OGGI) => valutaCartella(atto, o);
const via = (e, id) => e.vie.find((x) => x.id === id);

test('cartella: 60 giorni per pagare, il sabato conta come festivo', () => {
  const e = v({ tipo_atto: 'cartella', materia: 'imposte', data_notifica: '2026-11-20' });
  assert.equal(e.pagamento.data, '2027-01-19');
  // il sessantesimo giorno dal 17/11/2026 è sabato 16/01/2027: si va a lunedì 18
  assert.equal(terminePagamento(normalizza({ tipo_atto: 'cartella', materia: 'imposte', data_notifica: '2026-11-17' })).data, '2027-01-18');
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /19 gennaio 2027/);
  assert.ok(e.fonti.some((f) => /art\. 25/.test(f.titolo)));
});

test('ricorso tributario: 60 giorni senza contare agosto; opposizione INPS: 40 giorni con agosto', () => {
  const t = v({ tipo_atto: 'cartella', materia: 'tributi_locali', data_notifica: '2026-07-10' });
  assert.equal(via(t, 'ricorso_tributario').scadenza, '2026-10-09', '21 giorni a luglio, agosto sospeso, 39 tra settembre e ottobre');
  const i = v({ tipo_atto: 'addebito_inps', data_notifica: '2026-07-10' });
  assert.equal(i.materia, 'contributi');
  assert.equal(via(i, 'opposizione_inps').scadenza, '2026-08-19', 'la sospensione feriale non vale per la previdenza');
  assert.equal(via(i, 'ricorso_tributario'), undefined);
  assert.equal(i.pagamento.data, '2026-09-08');
});

test('avviso di accertamento: si paga entro il termine del ricorso, sanzioni a un terzo, adesione', () => {
  const e = v({ tipo_atto: 'accertamento', materia: 'contributi', data_notifica: '2026-10-01', anno: 2021, atti_prima: 'no', dichiarazione: true });
  assert.equal(e.materia, 'imposte', 'l\'avviso dell\'Agenzia delle Entrate riguarda imposte');
  assert.equal(e.pagamento.data, via(e, 'ricorso_tributario').scadenza);
  assert.ok(via(e, 'adesione'));
  assert.ok(e.fonti.some((f) => /218\/1997, art\. 15/.test(f.titolo)));
  assert.match(e.verdetto.testo, /un terzo/);
  // dichiarazione 2022 → avviso entro il 31/12/2027
  assert.equal(e.prescrizione.decadenza.esito, 'no');
  assert.equal(e.prescrizione.decadenza.limite, '2027-12-31');
});

test('bollo auto: prescrizione alla fine del terzo anno, con le sospensioni Covid', () => {
  const vecchio = prescrizione({ tipo_atto: 'cartella', materia: 'bollo', data_notifica: '2026-11-20', anno: 2021, atti_prima: 'no' });
  assert.equal(vecchio.anni, 3);
  assert.equal(vecchio.fine, '2024-12-31');
  assert.equal(vecchio.esito, 'possibile');
  const recente = prescrizione({ tipo_atto: 'cartella', materia: 'bollo', data_notifica: '2026-11-20', anno: 2023, atti_prima: 'no' });
  assert.equal(recente.fine, '2026-12-31');
  assert.equal(recente.esito, 'no');
  assert.equal(recente.covid, false);
  const e = v({ tipo_atto: 'cartella', materia: 'bollo', data_notifica: '2026-11-20', anno: 2021, atti_prima: 'no', importo: 312.5 });
  assert.equal(e.verdetto.tono, 'forse');
  assert.match(e.verdetto.testo, /segnale, non una certezza/);
  assert.ok(e.documenti.some((d) => d.tipo === 'sospensione'), 'prescrizione prima del ruolo: modulo di sospensione legale');
});

test('imposte: 10 anni per l\'imposta, 5 per sanzioni e interessi; ogni atto fa ripartire il termine', () => {
  const prima = prescrizione({ tipo_atto: 'intimazione', materia: 'imposte', data_notifica: '2026-12-01', atti_prima: 'si', data_atto_precedente: '2017-05-12' });
  assert.equal(prima.anni, 10);
  assert.equal(prima.esito, 'no');
  // 10 anni finiti il 12/05/2026, ma con le sospensioni Covid il termine arriva al 2027: serve una verifica
  assert.equal(prescrizione({ tipo_atto: 'intimazione', materia: 'imposte', data_notifica: '2026-12-01', atti_prima: 'si', data_atto_precedente: '2016-05-12' }).esito, 'verifica');
  assert.equal(prima.sanzioni.possibile, true, 'le sanzioni si prescrivono in 5 anni');
  assert.equal(prima.prossima, '2036-12-01');
  // 12/05/2015 + 10 anni = 12/05/2025, + 542 giorni di sospensione Covid = 5/11/2026: prima della notifica
  const vecchia = prescrizione({ tipo_atto: 'intimazione', materia: 'imposte', data_notifica: '2026-12-01', atti_prima: 'si', data_atto_precedente: '2015-05-12' });
  assert.equal(vecchia.covid, true);
  assert.equal(vecchia.fine_con_sospensioni, '2026-11-05');
  assert.equal(vecchia.esito, 'possibile');
});

test('Covid: se il termine cade nella finestra delle sospensioni il risultato è «serve una verifica»', () => {
  const p = prescrizione({ tipo_atto: 'cartella', materia: 'contributi', data_notifica: '2025-07-01', atti_prima: 'si', data_atto_precedente: '2020-06-01' });
  assert.equal(p.anni, 5);
  assert.equal(p.fine, '2025-06-01');
  assert.equal(p.esito, 'verifica');
  // multa del 2014 notificata nel 2019: nessuna sospensione nel mezzo
  const m = prescrizione({ tipo_atto: 'cartella', materia: 'multe', data_notifica: '2019-06-01', data_violazione: '2014-01-10', atti_prima: 'no' });
  assert.equal(m.covid, false);
  assert.equal(m.fine, '2019-01-10');
  assert.equal(m.esito, 'possibile');
  assert.equal(m.prudente, false);
});

test('prescrizione: date mancanti o atti sconosciuti danno «serve un dato» e la richiesta degli atti', () => {
  assert.equal(prescrizione({ tipo_atto: 'cartella', data_notifica: '2026-11-01' }).esito, 'dato');
  assert.equal(prescrizione({ tipo_atto: 'cartella', materia: 'imposte', data_notifica: '2026-11-01', atti_prima: 'si' }).mancano.includes('data_atto_precedente'), true);
  const e = v({ tipo_atto: 'cartella', materia: 'tributi_locali', data_notifica: '2026-11-01', anno: 2020, atti_prima: 'non_so' });
  assert.equal(e.prescrizione.esito, 'dato');
  assert.ok(e.documenti.some((d) => d.tipo === 'atti'));
  // il conto prudente parte dal 31 dicembre dell'anno dopo: non segnala prescrizioni che non ci sono
  const p = prescrizione({ tipo_atto: 'cartella', materia: 'tributi_locali', data_notifica: '2026-11-01', anno: 2021, atti_prima: 'no' });
  assert.equal(p.inizio, '2022-12-31');
  assert.equal(p.prudente, true);
  assert.equal(p.esito, 'no');
});

test('decadenza della cartella per imposte dichiarate: terzo o quarto anno dopo la dichiarazione', () => {
  const forse = prescrizione({ tipo_atto: 'cartella', materia: 'imposte', data_notifica: '2026-11-20', anno: 2021, atti_prima: 'no' }).decadenza;
  assert.equal(forse.limite, '2025-12-31');
  assert.equal(forse.limite_largo, '2026-12-31');
  assert.equal(forse.esito, 'forse');
  assert.equal(prescrizione({ tipo_atto: 'cartella', materia: 'imposte', data_notifica: '2026-11-20', anno: 2020, atti_prima: 'no' }).decadenza.esito, 'possibile');
  assert.equal(prescrizione({ tipo_atto: 'cartella', materia: 'imposte', data_notifica: '2026-11-20', anno: 2018, atti_prima: 'no' }).decadenza.esito, 'verifica', 'dichiarazioni 2017-2020: proroghe Covid');
  // tributi locali: quinto anno, sesto se il tributo andava pagato l'anno dopo
  const imu = prescrizione({ tipo_atto: 'accertamento_locale', materia: 'tributi_locali', data_notifica: '2027-03-01', anno: 2021, atti_prima: 'no' }).decadenza;
  assert.equal(imu.esito, 'forse');
});

test('rate con l\'Agenzia delle entrate-Riscossione: 84, poi 96 e 108; oltre 120.000 euro solo documentate', () => {
  assert.equal(maxRate(50000, '2026-12-05').semplice, 84);
  assert.deepEqual(maxRate(50000, '2026-12-05').prossimo, { dal: '2027-01-01', rate: 96 });
  assert.equal(maxRate(50000, '2027-03-01').semplice, 96);
  assert.equal(maxRate(50000, '2029-01-01').semplice, 108);
  assert.equal(maxRate(120000, '2026-12-05').semplice, 84, '120.000 euro esatti rientrano');
  const alto = maxRate(150000, '2026-12-05');
  assert.equal(alto.semplice, null);
  assert.equal(alto.documentate, 120);
  const e = v({ tipo_atto: 'addebito_inps', data_notifica: '2026-11-25', importo: 4870, anno: 2023, atti_prima: 'no' });
  assert.equal(e.rateizzazione.semplice, 84);
  assert.equal(e.rateizzazione.rata, 57.98);
  assert.ok(e.voci.some((x) => /8 rate/.test(x.spiegazione)), 'chi salta 8 rate perde la rateizzazione');
});

test('rate con Comune e Regione senza regolamento: scaglioni della legge 160/2019', () => {
  assert.deepEqual(rateEntiLocali(80), { min: 0, max: 0 });
  assert.deepEqual(rateEntiLocali(100.01), { min: 1, max: 4 });
  assert.deepEqual(rateEntiLocali(2500), { min: 5, max: 12 });
  assert.deepEqual(rateEntiLocali(6000), { min: 13, max: 24 });
  assert.deepEqual(rateEntiLocali(25000), { min: 37, max: 72 });
  const e = v({ tipo_atto: 'ingiunzione', materia: 'tributi_locali', data_notifica: '2026-12-01', importo: 2500 });
  assert.equal(e.pagamento.data, '2026-12-31', 'ingiunzione: 30 giorni');
  assert.equal(e.rateizzazione.ente, 'locale');
  assert.ok(e.documenti.some((d) => d.tipo === 'rateizzazione'));
});

test('già pagato prima: sospensione legale entro 60 giorni, con la dichiarazione pronta', () => {
  const e = v({ tipo_atto: 'cartella', materia: 'tributi_locali', data_notifica: '2026-11-02', anno: 2022, pagato: 'tutto_prima', data_pagamento: '2022-12-16', atti_prima: 'si', data_atto_precedente: '2024-03-01' });
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /fermare la riscossione/);
  assert.equal(e.sospensione_legale.scadenza, '2027-01-01');
  assert.equal(e.documenti[0].tipo, 'sospensione');
  assert.ok(!e.documenti.some((d) => d.tipo === 'rateizzazione'), 'niente rate per chi ha già pagato');
  const r = { tipo_atto: 'cartella', materia: 'tributi_locali', data_notifica: '2026-11-02', anno: 2022, pagato: 'tutto_prima', data_pagamento: '2022-12-16', numero_atto: '123 2026 0001' };
  const html = lettera(r, e, 'sospensione');
  assert.match(html, /commi 537 e 538/);
  assert.match(html, /16 dicembre 2022/);
  assert.match(html, /campo-vuoto">nome e cognome/);
  assert.doesNotMatch(html, /Polpo|assistente/i, 'la lettera è della persona');
  assert.match(oggetto(r, e, 'sospensione'), /n\. 123 2026 0001/);
  assert.equal(lettera(r, e, 'inesistente'), '');
});

test('multa mai notificata in cartella: opposizione al giudice di pace e rimando a «Faccio ricorso?»', () => {
  const e = v({ tipo_atto: 'cartella', materia: 'multe', data_notifica: '2026-11-28', data_violazione: '2023-03-14', verbale_notificato: false, atti_prima: 'no' });
  const o = via(e, 'opposizione_multa');
  assert.ok(o);
  assert.equal(o.link, '../faccio-ricorso/');
  assert.equal(o.scadenza, '2026-12-28');
  assert.equal(via(e, 'ricorso_tributario'), undefined, 'le multe non vanno alla Corte tributaria');
  assert.equal(e.prescrizione.anni, 5);
  assert.equal(e.prescrizione.fine, '2028-03-14');
});

test('rottamazione chiusa, avvertenze 2027 e testo semplice', () => {
  const e = v({ tipo_atto: 'cartella', materia: 'contributi', data_notifica: '2026-11-20', anno: 2021, atti_prima: 'no', importo: 1000 });
  assert.equal(e.definizione.aperta, false);
  assert.ok(e.voci.some((x) => /Nessuna «rottamazione» aperta/.test(x.titolo)));
  assert.ok(e.avvertenze.some((x) => /1° gennaio 2027/.test(x)));
  const t = testo(e);
  assert.match(t, /Fonti \(verificate il 5 dicembre 2026\)/);
  assert.match(t, /non un parere legale/);
  assert.match(t, /opposizione al giudice del lavoro/i);
  const dopo = v({ tipo_atto: 'cartella', materia: 'contributi', data_notifica: '2027-02-01', anno: 2024, atti_prima: 'no', importo: 1000 }, { oggi: '2027-02-01' });
  assert.equal(dopo.rateizzazione.semplice, 96);
  assert.ok(!dopo.avvertenze.some((x) => /testo unico/.test(x)));
  // senza dati
  const vuoto = v({});
  assert.equal(vuoto.verdetto.tono, 'dato');
  assert.ok(testo(vuoto).length > 0);
  assert.equal(v({ tipo_atto: 'cartella' }).verdetto.tono, 'dato');
});

test('piuAnni e normalizza: 29 febbraio, importi con la virgola, valori non validi', () => {
  assert.equal(iso(piuAnni('2024-02-29', 1)), '2025-02-28');
  const a = normalizza({ tipo_atto: 'boh', materia: 'imposte', importo: '1.234,56', anno: '1800', atti_prima: true, verbale_notificato: 'no' });
  assert.equal(a.tipo_atto, null);
  assert.equal(a.importo, 1234.56);
  assert.equal(a.anno, null);
  assert.equal(a.atti_prima, 'si');
  assert.equal(a.verbale_notificato, false);
});

test('dati preparati: fonti.js generato da fonti.json, ogni regola con norma su Normattiva', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf-8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.equal(Object.keys(FONTI.regole).length, json.regole.length, 'rilancia python3 -I -B scripts/cartelle-dati.py');
  for (const r of json.regole) {
    assert.ok(r.testo.length > 40, r.id);
    assert.match(r.norma.url, /^https:\/\/www\.normattiva\.it\/uri-res\/N2Ls\?urn:nir:/, r.id);
    assert.deepEqual(FONTI.regole[r.id].norma, r.norma, r.id);
    assert.equal(FONTI.regole[r.id].testo, r.testo, r.id);
  }
  const R = FONTI.regole;
  assert.equal(R.pagamento_cartella.giorni, 60);
  assert.equal(R.ricorso_tributario.giorni, 60);
  assert.equal(R.opposizione_inps.giorni, 40);
  assert.equal(R.sospensione_legale.giorni, 60);
  assert.equal(R.sospensione_legale_esito.giorni_annullamento, 220);
  assert.equal(R.rate_ader.euro, 120000);
  assert.deepEqual(R.rate_ader.rate.map((x) => x[1]), [84, 96, 108]);
  assert.equal(R.prescrizione_bollo.anni, 3);
  assert.equal(R.prescrizione_ordinaria.anni, 10);
  assert.equal(R.rottamazione_quinquies.data, '2026-04-30');
  // i dati personali stanno solo nella sezione delle lettere
  for (const id of ['nome', 'codice_fiscale', 'indirizzo', 'recapito', 'comune_firma']) assert.ok(DOMANDE.some((d) => d.id === id && d.sezione === 'tuoi'), id);
  // nessun testo pubblico nomina modelli o aziende di AI
  const pubblici = JSON.stringify(json) + readFileSync(new URL('../index.html', import.meta.url), 'utf-8');
  assert.doesNotMatch(pubblici, /Claude|Anthropic|alberiperilfuturo/i);
});

test('intimazione dopo una cartella: la prescrizione maturata dopo il ruolo non apre la sospensione legale', () => {
  const e = valutaCartella({ tipo_atto: 'intimazione', materia: 'imposte', data_notifica: '2026-12-01', anno: 2012, atti_prima: 'si', data_atto_precedente: '2015-05-12', importo: 9650 }, { oggi: '2026-12-05' });
  assert.equal(e.prescrizione.esito, 'possibile');
  assert.equal(e.verdetto.tono, 'forse');
  assert.ok(!e.documenti.some((d) => d.tipo === 'sospensione'));
  assert.ok(e.documenti.some((d) => d.tipo === 'autotutela'));
  assert.equal(e.pagamento.data, '2026-12-07', 'l\'intimazione dà 5 giorni; il 6 dicembre è domenica');
  assert.equal(e.vie.find((x) => x.id === 'ricorso_tributario').scadenza, '2027-02-01', '30 gennaio 2027 è sabato: si va a lunedì');
});
