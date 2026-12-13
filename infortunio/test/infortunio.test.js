import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaInfortunio, copertura, stimaIndennita, retribuzioneGiornaliera, dannoBiologico, aggiungiMesi, testo, FONTI, VERIFICATO } from '../src/regole.js';
import { lettera, oggetto, TITOLI } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';

const OGGI = '2026-12-13';
const base = { tipo_evento: 'lavoro', chi: 'dipendente' };

test('dati preparati: fonti.js uguale a fonti.json, ogni regola con testo e indirizzo https, verificate a dicembre 2026', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.equal(VERIFICATO, '2026-12-13');
  assert.equal(Object.keys(FONTI.regole).length, json.regole.length);
  for (const r of json.regole) {
    assert.equal(FONTI.regole[r.id].testo, r.testo, r.id);
    assert.match(r.norma.url, /^https:\/\/(www\.normattiva\.it|www\.inail\.it|www\.brocardi\.it)\//, r.id);
  }
  const R = FONTI.regole;
  assert.equal(R.denuncia.giorni, 2);
  assert.equal(R.denuncia_malattia.giorni, 5);
  assert.equal(R.avviso_malattia.giorni, 15);
  assert.equal(R.temporanea.percentuale, 60);
  assert.equal(R.temporanea.percentuale_dopo, 75);
  assert.equal(R.temporanea.soglia_giorni, 90);
  assert.equal(R.opposizione.giorni, 60);
  assert.equal(R.prescrizione.anni, 3);
  assert.equal(R.danno_biologico.minimo, 6);
  assert.equal(R.danno_biologico.rendita_da, 16);
});

test('stima: 25 giorni a casa con 1.650 € al mese → 3 giorni di carenza al 60% dal datore, 22 giorni INAIL al 60% (artt. 68 e 73)', () => {
  const s = stimaIndennita({ ...base, data_evento: '2026-12-07', fine_inabilita: '2027-01-01', tipo_paga: 'mensile', paga_mensile: 1650 });
  assert.equal(s.giorni, 25);
  assert.equal(s.giornaliera, 63.46);
  assert.deepEqual([s.carenza.giorni, s.carenza.percentuale, s.carenza.euro], [3, 60, 114.23]);
  assert.deepEqual([s.inail60.giorni, s.inail75.giorni], [22, 0]);
  assert.equal(s.totaleInail, 837.67);
});

test('stima: oltre 90 giorni si passa al 75% dal novantunesimo giorno', () => {
  const s = stimaIndennita({ ...base, data_evento: '2026-01-01', fine_inabilita: '2026-05-01', tipo_paga: 'oraria', paga_oraria: 12, ore_settimanali: 36 });
  assert.equal(s.giorni, 120);
  assert.equal(s.giornaliera, 72);
  assert.equal(s.inail60.giorni, 87);
  assert.equal(s.inail75.giorni, 30);
  assert.equal(s.totaleInail, tondo(87 * 72 * 0.6 + 30 * 72 * 0.75));
});
const tondo = (n) => Math.round(n * 100) / 100;

test('stima: casi limite, 3 giorni (niente INAIL), giorno 90 e 91, date al contrario, paga mancante', () => {
  const tre = stimaIndennita({ ...base, data_evento: '2026-12-01', fine_inabilita: '2026-12-04', paga_mensile: 2600 });
  assert.equal(tre.totaleInail, 0);
  assert.match(tre.nota, /non paga/);
  const n90 = stimaIndennita({ ...base, data_evento: '2026-01-01', fine_inabilita: aggiungiGiorniIso('2026-01-01', 90), paga_mensile: 2600 });
  assert.deepEqual([n90.inail60.giorni, n90.inail75.giorni], [87, 0]);
  const n91 = stimaIndennita({ ...base, data_evento: '2026-01-01', fine_inabilita: aggiungiGiorniIso('2026-01-01', 91), paga_mensile: 2600 });
  assert.deepEqual([n91.inail60.giorni, n91.inail75.giorni], [87, 1]);
  assert.equal(stimaIndennita({ ...base, data_evento: '2026-12-10', fine_inabilita: '2026-12-01' }), null);
  assert.equal(stimaIndennita({ ...base, data_evento: '2026-12-01', fine_inabilita: '2026-12-20' }).totaleInail, null);
});
function aggiungiGiorniIso(s, n) { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

test('colf e badanti: carenza pagata al 100% dalla famiglia (CCNL art. 29) e posto conservato 45 giorni', () => {
  const r = { ...base, chi: 'domestico', data_evento: '2026-12-10', fine_inabilita: '2026-12-22', tipo_paga: 'mensile', paga_mensile: 1300, anzianita: '6m2a', data_avviso: '2026-12-11' };
  const s = stimaIndennita(r);
  assert.equal(s.carenza.percentuale, 100);
  assert.equal(s.carenza.euro, 150);
  const e = valutaInfortunio(r, { oggi: OGGI });
  const posto = e.scadenze.find((x) => x.regola === 'colf_posto');
  assert.equal(posto.data, '2027-01-24');
  assert.equal(e.scadenze.find((x) => x.regola === 'colf_denuncia').data, '2026-12-13');
  assert.match(e.verdetto.testo, /dalla famiglia/);
});

test('studenti: niente indennità giornaliera (circolare INAIL 1/2026); tragitto coperto solo verso la formazione scuola-lavoro', () => {
  const s = stimaIndennita({ tipo_evento: 'lavoro', chi: 'studente', data_evento: '2026-12-01', fine_inabilita: '2026-12-20' });
  assert.equal(s.niente, true);
  assert.equal(copertura({ tipo_evento: 'itinere', chi: 'studente', mezzo: 'piedi', scuola_lavoro: false }).stato, 'no');
  assert.equal(copertura({ tipo_evento: 'itinere', chi: 'studente', mezzo: 'piedi', scuola_lavoro: true, deviazione: false }).stato, 'si');
  assert.ok(valutaInfortunio({ tipo_evento: 'lavoro', chi: 'studente', data_evento: '2026-12-01', fine_inabilita: '2026-12-20' }, { oggi: OGGI }).rimandi.every((x) => x.href !== '../lavoro/'));
});

test('itinere: bicicletta sempre necessaria, mezzo privato non necessario o deviazione → da verificare (art. 2)', () => {
  assert.equal(copertura({ tipo_evento: 'itinere', chi: 'dipendente', mezzo: 'bici', deviazione: false }).stato, 'si');
  assert.equal(copertura({ tipo_evento: 'itinere', chi: 'dipendente', mezzo: 'privato', mezzo_necessario: false, deviazione: false }).stato, 'forse');
  assert.equal(copertura({ tipo_evento: 'itinere', chi: 'dipendente', mezzo: 'piedi', deviazione: true }).stato, 'forse');
  const e = valutaInfortunio({ tipo_evento: 'itinere', chi: 'dipendente', mezzo: 'privato', mezzo_necessario: true, data_evento: '2026-12-01' }, { oggi: OGGI });
  assert.ok(e.rimandi.some((x) => x.href === '../incidente/'));
  assert.equal(copertura({ chi: 'dipendente' }).stato, 'dato');
});

test('denuncia: 2 giorni dai riferimenti del certificato (art. 53); niente obbligo con prognosi fino a 3 giorni', () => {
  const e = valutaInfortunio({ ...base, data_evento: '2026-12-07', prognosi_giorni: 10, data_avviso: '2026-12-08' }, { oggi: OGGI });
  const d = e.scadenze.find((x) => x.regola === 'denuncia');
  assert.equal(d.data, '2026-12-10');
  assert.equal(d.scaduta, true);
  const breve = valutaInfortunio({ ...base, data_evento: '2026-12-07', prognosi_giorni: 2, data_avviso: '2026-12-08' }, { oggi: OGGI });
  assert.ok(!breve.scadenze.some((x) => x.regola === 'denuncia'));
  assert.match(copertura({ ...base, prognosi_giorni: 2 }).motivi.join(' '), /non paga l'indennità/);
});

test('malattia professionale: 15 giorni per avvisare il datore, 5 giorni per la denuncia, non tabellata da dimostrare', () => {
  const r = { tipo_evento: 'malattia', chi: 'dipendente', data_evento: '2026-12-01', data_avviso: '2026-12-05', tabellata: 'non_so' };
  const e = valutaInfortunio(r, { oggi: OGGI });
  assert.equal(e.scadenze.find((x) => x.regola === 'avviso_malattia').data, '2026-12-16');
  assert.equal(e.scadenze.find((x) => x.regola === 'denuncia_malattia').data, '2026-12-10');
  assert.equal(e.copertura.stato, 'forse');
  assert.equal(copertura({ ...r, tabellata: 'si' }).stato, 'si');
});

test('prescrizione: 3 anni dall\'evento (art. 112), 150 giorni in più con l\'opposizione (art. 111); finita → avviso', () => {
  const e = valutaInfortunio({ ...base, data_evento: '2024-02-29' }, { oggi: OGGI });
  assert.equal(e.scadenze.find((x) => x.regola === 'prescrizione').data, '2027-02-28');
  const o = valutaInfortunio({ ...base, data_evento: '2025-01-10', decisione: 'respinto', data_decisione: '2025-03-01', data_opposizione: '2025-03-20' }, { oggi: OGGI });
  assert.equal(o.scadenze.find((x) => x.regola === 'prescrizione').data, iso(aggiungiMesi('2025-01-10', 36), 150));
  const vecchio = valutaInfortunio({ ...base, data_evento: '2023-06-01' }, { oggi: OGGI });
  assert.match(vecchio.verdetto.titolo, /prescrizione di tre anni sembra finita il 1° giugno 2026/);
});
function iso(d, piu = 0) { const x = new Date(d); x.setUTCDate(x.getUTCDate() + piu); return x.toISOString().slice(0, 10); }

test('opposizione: 60 giorni dalla comunicazione (art. 104), lettera pronta; scaduta → resta il giudice', () => {
  const e = valutaInfortunio({ ...base, data_evento: '2026-05-27', decisione: 'postumi', grado: 4, data_decisione: '2026-11-23' }, { oggi: OGGI });
  assert.equal(e.scadenze.find((x) => x.regola === 'opposizione').data, '2027-01-22');
  assert.match(e.verdetto.titolo, /entro il 22 gennaio 2027/);
  assert.deepEqual(e.lettere, ['avviso', 'atti', 'opposizione']);
  const tardi = valutaInfortunio({ ...base, data_evento: '2026-03-01', decisione: 'respinto', data_decisione: '2026-09-01' }, { oggi: OGGI });
  assert.match(tardi.verdetto.titolo, /sono finiti il 31 ottobre 2026/);
  const fatta = valutaInfortunio({ ...base, data_evento: '2026-03-01', decisione: 'respinto', data_decisione: '2026-09-01', data_opposizione: '2026-10-01' }, { oggi: OGGI });
  assert.equal(fatta.scadenze.find((x) => x.regola === 'opposizione_inail').data, '2027-02-28');
});

test('danno biologico: sotto il 6% niente, dal 6 al 15% capitale, dal 16% rendita (d.lgs. 38/2000, art. 13); prima del 25/7/2000 vecchie regole', () => {
  assert.equal(dannoBiologico({ grado: 5 }).fascia, 'franchigia');
  assert.equal(dannoBiologico({ grado: 6 }).fascia, 'capitale');
  assert.equal(dannoBiologico({ grado: 15 }).fascia, 'capitale');
  assert.equal(dannoBiologico({ grado: 16 }).fascia, 'rendita');
  assert.equal(dannoBiologico({ grado: 20, data_evento: '1999-05-01' }).fascia, 'vecchie');
  assert.equal(dannoBiologico({}), null);
  assert.ok(!/\d+[.,]\d+ ?€/.test(dannoBiologico({ grado: 10 }).testo), 'niente cifre inventate per il capitale');
});

test('revisione: aggravamento entro 10 anni dall\'infortunio (15 per la malattia), rendita dopo un anno e sei mesi', () => {
  const c = valutaInfortunio({ ...base, data_evento: '2026-03-15', decisione: 'postumi', grado: 9, data_decisione: '2026-11-30' }, { oggi: OGGI });
  assert.equal(c.scadenze.find((x) => x.regola === 'aggravamento').data, '2036-03-15');
  const m = valutaInfortunio({ tipo_evento: 'malattia', chi: 'dipendente', tabellata: 'si', data_evento: '2026-03-15', decisione: 'postumi', grado: 9, data_decisione: '2026-11-30' }, { oggi: OGGI });
  assert.equal(m.scadenze.find((x) => x.regola === 'aggravamento').data, '2041-03-15');
  const r = valutaInfortunio({ ...base, data_evento: '2026-01-10', decisione: 'postumi', grado: 20, data_decisione: '2026-09-01', data_rendita: '2026-08-01' }, { oggi: OGGI });
  const rev = r.scadenze.filter((x) => x.regola === 'revisione').map((x) => x.data);
  assert.deepEqual(rev, ['2027-02-01', '2036-08-01']);
});

test('retribuzione giornaliera: un sesto della settimana (artt. 116-117); stipendio mensile / 26', () => {
  assert.equal(retribuzioneGiornaliera({ tipo_paga: 'oraria', paga_oraria: '10,50', ore_settimanali: 30 }).euro, 52.5);
  assert.equal(retribuzioneGiornaliera({ paga_mensile: '2.600' }).euro, 100);
  assert.equal(retribuzioneGiornaliera({ tipo_paga: 'oraria', paga_oraria: 10 }), null);
});

test('esito vuoto: chiede che cosa è successo; testo() per il server MCP con fonti e avvertenza', () => {
  const e = valutaInfortunio({}, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'dato');
  assert.ok(e.voci.some((v) => v.dato === 'tipo_evento'));
  const t = testo(valutaInfortunio({ ...base, data_evento: '2026-12-07', fine_inabilita: '2027-01-01', paga_mensile: 1650 }, { oggi: OGGI }));
  assert.match(t, /837,67/);
  assert.match(t, /normattiva\.it/);
  assert.match(t, /non un parere legale/);
  assert.ok(!/Claude|Anthropic/.test(t));
});

test('lettere: tre modelli, campi mancanti evidenziati, nessun nome del sito; domande con segnaposto per i numeri', () => {
  const r = { ...base, data_evento: '2026-12-07', decisione: 'fine_temporanea', data_decisione: '2026-12-01', fine_inabilita: '2026-12-31' };
  for (const t of Object.keys(TITOLI)) {
    const h = lettera(t, r);
    assert.match(h, /campo-vuoto/);
    assert.ok(!/Polpo/.test(h));
    assert.ok(oggetto(t, r).includes('07/12/2026'));
  }
  assert.match(lettera('opposizione', r), /art\. 104/);
  assert.match(lettera('opposizione', r), /31 dicembre 2026/);
  assert.match(lettera('atti', r), /legge 7 agosto 1990, n\. 241/);
  for (const d of DOMANDE.filter((x) => ['numero', 'euro'].includes(x.tipo))) assert.match(d.segnaposto || '', /^es\. /, d.id);
});
