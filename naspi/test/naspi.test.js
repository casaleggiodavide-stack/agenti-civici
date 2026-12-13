import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  importoMensile, retribuzioneMedia, settimaneIndennizzabili, termineDomanda, decorrenza, piano,
  valutaNaspi, testo, euro, aggiungiMesi, FONTI, VERIFICATO,
} from '../src/regole.js';
import { DOMANDE } from '../src/domande.js';
import { promemoria } from '../src/documento.js';

const OGGI = '2026-12-13';
const base = { tipo_lavoro: 'dipendente', motivo: 'licenziamento', licenziamento_giusta_causa: false, data_cessazione: '2026-11-30', evento_dopo: 'no', eta: 44, pensione: false, settimane: 156, dimissioni_12_mesi: false, modo_retribuzione: 'totale', imponibile_4anni: 78000 };
const v = (extra, oggi = OGGI) => valutaNaspi({ ...base, ...extra }, { oggi });

test('importo: 75% fino alla soglia 2026', () => {
  assert.equal(importoMensile(1000).importo, 750);
  assert.equal(importoMensile(1456.72).importo, 1092.54);
  assert.equal(importoMensile(1456.72).quota25, 0);
});

test('importo: sopra la soglia si aggiunge il 25% della differenza', () => {
  const i = importoMensile(2165);
  assert.equal(i.quota75, 1092.54);
  assert.equal(i.quota25, 177.07);
  assert.equal(i.importo, 1269.61);
  assert.equal(i.tagliato, false);
});

test('importo: mai sopra il massimale 2026 di 1.584,70 euro', () => {
  const i = importoMensile(4000);
  assert.equal(i.importo, 1584.7);
  assert.equal(i.tagliato, true);
  // il massimale si raggiunge intorno a 3.425 euro di retribuzione media
  assert.equal(importoMensile(3425).tagliato, false);
  assert.equal(importoMensile(3426).tagliato, true);
});

test('retribuzione media: imponibile / settimane × 4,33, oppure dallo stipendio lordo', () => {
  assert.equal(retribuzioneMedia({ imponibile: 78000, settimane: 156 }), 2165);
  assert.equal(retribuzioneMedia({ imponibile: '78.000', settimane: '156' }), 2165);
  assert.equal(retribuzioneMedia({ lordoMensile: 1500, mensilita: 13 }), 1623.75);
  assert.equal(retribuzioneMedia({}), null);
  // oltre 208 settimane (4 anni) non si va
  assert.equal(retribuzioneMedia({ imponibile: 208000, settimane: 300 }), 4330);
});

test('durata: metà delle settimane, al massimo 104, senza quelle già usate', () => {
  assert.deepEqual(settimaneIndennizzabili(208), { settimane: 104, giorni: 728 });
  assert.deepEqual(settimaneIndennizzabili(300), { settimane: 104, giorni: 728 });
  assert.deepEqual(settimaneIndennizzabili(208, 40), { settimane: 84, giorni: 588 });
  assert.deepEqual(settimaneIndennizzabili(13), { settimane: 6.5, giorni: 45 });
  assert.equal(settimaneIndennizzabili(null), null);
});

test('68 giorni per la domanda, anche nei casi indicati dall\'INPS', () => {
  assert.equal(termineDomanda({ cessazione: '2026-11-30' }).data, '2027-02-06');
  // licenziamento per giusta causa: dal trentesimo giorno dopo la cessazione
  assert.equal(termineDomanda({ cessazione: '2026-11-30', giustaCausa: true }).data, '2027-03-08');
  // preavviso pagato fino al 15 febbraio: dalla fine del preavviso
  assert.equal(termineDomanda({ cessazione: '2026-12-15', fineEvento: '2027-02-15' }).data, '2027-04-24');
  // anno bisestile
  assert.equal(termineDomanda({ cessazione: '2027-12-31' }).data, '2028-03-08');
});

test('decorrenza: ottavo giorno, o il giorno dopo la domanda', () => {
  assert.equal(decorrenza({ cessazione: '2026-11-30', domanda: '2026-12-03' }).data, '2026-12-08');
  assert.equal(decorrenza({ cessazione: '2026-11-30', domanda: '2026-12-08' }).data, '2026-12-08');
  assert.equal(decorrenza({ cessazione: '2026-11-30', domanda: '2026-12-20' }).data, '2026-12-21');
  assert.equal(decorrenza({ cessazione: '2026-11-30', giustaCausa: true, domanda: '2026-12-05' }).data, '2027-01-07');
  const d = decorrenza({ cessazione: '2026-11-30', oggi: OGGI });
  assert.equal(d.data, '2026-12-14');
  assert.equal(d.ipotesi, 'oggi');
  assert.equal(decorrenza({ cessazione: '2026-12-31', oggi: OGGI }).ipotesi, 'in_tempo');
});

test('riduzione del 3% dal sesto mese, dall\'ottavo con 55 anni', () => {
  const p = piano({ importo: 1000, dal: '2027-01-01', giorni: 365, meseRiduzione: 6 });
  assert.equal(p.righe[4].mensile, 1000);
  assert.equal(p.righe[5].mensile, 970);
  assert.equal(p.righe[6].mensile, 940.9);
  assert.equal(p.righe[5].dal, '2027-06-01');
  const q = piano({ importo: 1000, dal: '2027-01-01', giorni: 365, meseRiduzione: 8 });
  assert.equal(q.righe[6].mensile, 1000);
  assert.equal(q.righe[7].mensile, 970);
  assert.equal(p.fine, '2027-12-31');
  assert.equal(p.righe.length, 12);
  const giovane = v({ eta: 54 });
  const anziano = v({ eta: 55 });
  assert.equal(giovane.piano.findIndex((r) => r.ridotto), 5);
  assert.equal(anziano.piano.findIndex((r) => r.ridotto), 7);
});

test('l\'ultimo mese incompleto si paga in proporzione ai giorni', () => {
  const p = piano({ importo: 1000, dal: '2027-01-01', giorni: 45, meseRiduzione: 6 });
  assert.equal(p.righe.length, 2);
  assert.equal(p.righe[1].giorni, 14);
  assert.equal(p.righe[1].intero, false);
  assert.equal(p.righe[1].pagato, 500);
  assert.equal(p.totale, 1500);
  assert.equal(aggiungiMesi('2027-01-31', 1), '2027-02-28');
});

test('caso tipico: licenziata a fine novembre con 3 anni di contributi', () => {
  const e = v({});
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.calcolo.importo, 1269.61);
  assert.equal(e.durata.giorni, 546);
  assert.equal(e.durata.dal, '2026-12-14');
  assert.equal(e.durata.al, '2028-06-11');
  const t = e.scadenze.find((s) => /Ultimo giorno per la domanda/.test(s.titolo));
  assert.equal(t.data, '2027-02-06');
  assert.ok(e.rimandi.some((r) => r.url === '../lavoro/'));
  assert.ok(e.rimandi.some((r) => r.url === '../mi-spetta/'));
  assert.ok(e.fonti.every((f) => /^https:\/\//.test(f.url)));
});

test('dimissioni volontarie, poche settimane, pensione: non spetta', () => {
  assert.equal(v({ motivo: 'dimissioni' }).verdetto.tono, 'no');
  assert.equal(v({ motivo: 'fatti_concludenti' }).verdetto.tono, 'no');
  assert.equal(v({ motivo: 'giusta_causa' }).verdetto.tono, 'si');
  assert.equal(v({ motivo: 'conciliazione' }).verdetto.tono, 'si');
  assert.equal(v({ settimane: 12 }).verdetto.tono, 'no');
  assert.equal(v({ settimane: 13, imponibile_4anni: 6000 }).verdetto.tono, 'si');
  assert.equal(v({ pensione: true }).verdetto.tono, 'no');
  assert.equal(v({ tipo_lavoro: 'pubblico' }).verdetto.tono, 'no');
});

test('dal 2025: 13 settimane dopo le dimissioni da un altro lavoro nei 12 mesi prima', () => {
  assert.equal(v({ dimissioni_12_mesi: true, settimane_dopo_dimissioni: 10 }).verdetto.tono, 'no');
  assert.equal(v({ dimissioni_12_mesi: true, settimane_dopo_dimissioni: 13 }).verdetto.tono, 'si');
  assert.equal(v({ dimissioni_12_mesi: true }).verdetto.tono, 'forse');
  // per una disoccupazione del 2024 il requisito non c'è
  const vecchia = v({ data_cessazione: '2024-11-30', dimissioni_12_mesi: true, settimane_dopo_dimissioni: 5, data_domanda: '2024-12-02' }, '2024-12-10');
  assert.ok(!vecchia.requisiti.some((r) => /dopo le dimissioni/.test(r.titolo)));
});

test('termine passato senza domanda: la NASpI è persa', () => {
  const e = v({ data_cessazione: '2026-09-01' });
  assert.equal(e.verdetto.tono, 'no');
  assert.match(e.verdetto.titolo, /passato il 8 novembre 2026/);
  // con la domanda fatta in tempo resta valida
  assert.equal(v({ data_cessazione: '2026-09-01', data_domanda: '2026-09-20' }).verdetto.tono, 'si');
});

test('lavoro durante la NASpI: breve, reddito basso, troppo alto', () => {
  const breve = v({ lavoro_nuovo: 'dipendente', durata_contratto: 'fino6m' });
  assert.ok(breve.voci.some((x) => x.esito === 'si' && /sospende/.test(x.titolo)));
  const basso = v({ lavoro_nuovo: 'dipendente', durata_contratto: 'oltre', stesso_datore: false, reddito_previsto: 4000, data_inizio_lavoro: '2027-02-01' });
  assert.ok(basso.voci.some((x) => /266,67/.test(x.titolo)));
  assert.equal(basso.scadenze.find((s) => /reddito del nuovo lavoro/.test(s.titolo)).data, '2027-03-03');
  const alto = v({ lavoro_nuovo: 'dipendente', durata_contratto: 'oltre', stesso_datore: false, reddito_previsto: 9000 });
  assert.ok(alto.voci.some((x) => x.esito === 'no'));
  const stesso = v({ lavoro_nuovo: 'dipendente', durata_contratto: 'oltre', stesso_datore: true });
  assert.ok(stesso.voci.some((x) => x.esito === 'no' && /stesso datore/.test(x.titolo)));
  const auto = v({ lavoro_nuovo: 'autonomo', reddito_previsto: 5500, data_inizio_lavoro: '2027-01-31' });
  assert.equal(auto.scadenze.find((s) => /reddito dell'attività/.test(s.titolo)).data, '2027-02-28');
  assert.ok(auto.scadenze.some((s) => s.data === '2028-03-31'));
});

test('NASpI anticipata: 70% subito, 30% dopo, domanda entro 30 giorni', () => {
  const e = v({ lavoro_nuovo: 'anticipata', data_inizio_lavoro: '2027-04-01' });
  assert.ok(e.anticipata.totale > 0);
  assert.equal(e.anticipata.prima, Math.round(e.anticipata.totale * 70) / 100);
  assert.equal(Math.round((e.anticipata.prima + e.anticipata.seconda) * 100), Math.round(e.anticipata.totale * 100));
  assert.ok(e.anticipata.totale < e.totale);
  assert.equal(e.scadenze.find((s) => /anticipata/.test(s.titolo)).data, '2027-05-01');
});

test('DIS-COLL per i collaboratori: mesi di contributi, al massimo 12', () => {
  const coll = { tipo_lavoro: 'collaboratore', motivo_coll: 'fine', data_cessazione: '2026-11-30', pensione: false, solo_gestione_separata: true, partita_iva: false, mesi_contributi: 14, reddito_collaborazioni: 21000 };
  const e = valutaNaspi(coll, { oggi: OGGI });
  assert.equal(e.prestazione, 'discoll');
  assert.equal(e.calcolo.importo, 1103.36);
  assert.equal(e.durata.mesi, 12);
  assert.equal(e.piano.length, 12);
  assert.equal(e.piano.findIndex((r) => r.ridotto), 5);
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(valutaNaspi({ ...coll, partita_iva: true }, { oggi: OGGI }).verdetto.tono, 'no');
  assert.equal(valutaNaspi({ ...coll, mesi_contributi: 5, reddito_collaborazioni: 5000 }, { oggi: OGGI }).durata.mesi, 5);
  const lavoro = valutaNaspi({ ...coll, lavoro_nuovo: 'dipendente', durata_contratto: 'fino6m' }, { oggi: OGGI });
  assert.ok(lavoro.voci.some((x) => x.esito === 'no'));
});

test('contributi figurativi fino a 1,4 volte il massimale', () => {
  assert.equal(v({ imponibile_4anni: 78000 }).calcolo.figurativi, 2165);
  assert.equal(v({ imponibile_4anni: 200000 }).calcolo.figurativi, 2218.58);
});

test('dati mancanti: «serve un dato», mai un\'ipotesi', () => {
  const e = valutaNaspi({ tipo_lavoro: 'dipendente', motivo: 'licenziamento' }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'forse');
  assert.equal(e.calcolo, null);
  assert.ok(e.requisiti.some((r) => r.esito === 'dato' && r.dato === 'settimane'));
  assert.ok(e.requisiti.some((r) => r.esito === 'dato' && r.dato === 'data_cessazione'));
  assert.equal(valutaNaspi({}, { oggi: OGGI }).verdetto.tono, 'neutro');
});

test('testo semplice e promemoria', () => {
  const e = v({});
  const t = testo(e);
  assert.match(t, /1\.269,61 € lordi al mese/);
  assert.match(t, /6 febbraio 2027/);
  assert.match(t, /normattiva\.it/);
  assert.match(promemoria(e), /Promemoria per la domanda di NASpI/);
  assert.equal(testo(null), '');
  assert.equal(euro(1584.7), '1.584,70 €');
});

test('le domande hanno id unici, i numeri un segnaposto e le dipendenze esistono', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE) if (['numero', 'euro'].includes(d.tipo)) assert.ok(d.segnaposto?.startsWith('es. '), d.id);
  const e = v({});
  for (const r of [...e.requisiti, ...e.voci]) if (r.dato) assert.ok(ids.includes(r.dato), r.dato);
});

test('dati preparati: fonti.js uguale a fonti.json, valori INPS 2026, norme con indirizzo', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf-8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.equal(FONTI.valori.retribuzione_riferimento, 1456.72);
  assert.equal(FONTI.valori.massimale, 1584.7);
  assert.equal(FONTI.valori.soglia_reddito_dipendente, 8500);
  assert.deepEqual(Object.keys(FONTI.regole), json.regole.map((r) => r.id));
  for (const r of json.regole) {
    assert.match(r.norma.url, /^https:\/\/www\.(normattiva|inps)\.it\//, r.id);
    assert.equal(FONTI.regole[r.id].testo, r.testo);
  }
  assert.ok(json.regole.find((r) => r.id === 'dimissioni_precedenti').norma.titolo.includes('207/2024, art. 1, comma 171'));
  assert.ok(json.regole.find((r) => r.id === 'anticipata').norma.titolo.includes('199/2025, art. 1, comma 176'));
  assert.ok(json.siti.every((s) => s.robots));
});
