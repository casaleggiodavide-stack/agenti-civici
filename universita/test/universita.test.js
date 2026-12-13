import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  valutaUniversita, contributoMassimo, riduzioneDm1014, requisitoCrediti, bonusDisponibile, anniBorsa, importoBorsa,
  tassaRegionale, enteDi, entiDi, areaDa, riquadroPerTe, testo, FONTI, ENTI, AREE, VERIFICATO,
} from '../src/regole.js';
import { DOMANDE } from '../src/domande.js';
import { lettera } from '../src/documento.js';

const OGGI = { oggi: '2026-12-13' };

test('no tax area: fino a 22.000 euro di ISEE, nei tempi e con i crediti, niente contributo', () => {
  assert.equal(contributoMassimo({ isee: 22000, corso: 'laurea', anno: 2, cfu: 10 }).massimo, 0);
  assert.equal(contributoMassimo({ isee: 9000, corso: 'ciclo6', anno: 7, cfu: 25 }).stato, 'esonero');
  // al primo anno conta solo l'ISEE (comma 256)
  assert.equal(contributoMassimo({ isee: 21999, corso: 'magistrale', anno: 1 }).stato, 'esonero');
});

test('tra 22.000 e 30.000: 7% della parte sopra 13.000, meno le riduzioni del D.M. 1014/2021', () => {
  assert.equal(riduzioneDm1014(22000.01), 80);
  assert.equal(riduzioneDm1014(24000), 80);
  assert.equal(riduzioneDm1014(24000.01), 50);
  assert.equal(riduzioneDm1014(30000), 10);
  assert.equal(riduzioneDm1014(30000.01), 0);
  // 23.000: 7% di 10.000 = 700, meno 80% = 140
  assert.equal(contributoMassimo({ isee: 23000, corso: 'laurea', anno: 3, cfu: 40 }).massimo, 140);
  // 30.000: 7% di 17.000 = 1.190, meno 10% = 1.071
  assert.equal(contributoMassimo({ isee: 30000, corso: 'laurea', anno: 2, cfu: 12 }).massimo, 1071);
});

test('crediti: 10 per il secondo anno, 25 dopo; senza crediti il tetto di legge non vale', () => {
  assert.equal(contributoMassimo({ isee: 15000, corso: 'laurea', anno: 2, cfu: 9 }).stato, 'libero');
  assert.equal(contributoMassimo({ isee: 15000, corso: 'laurea', anno: 3, cfu: 24 }).stato, 'libero');
  assert.equal(contributoMassimo({ isee: 15000, corso: 'laurea', anno: 3, cfu: 25 }).stato, 'esonero');
  assert.equal(contributoMassimo({ isee: 15000, corso: 'laurea', anno: 3 }).mancante, 'cfu_anno');
  assert.equal(contributoMassimo({ isee: 30000.5, corso: 'laurea', anno: 2, cfu: 60 }).stato, 'libero');
});

test('fuori corso oltre la durata più uno: tetto aumentato del 50% con un minimo di 200 euro (comma 258)', () => {
  // triennale al 5° anno: fuori dal limite di 4
  assert.deepEqual([contributoMassimo({ isee: 12000, corso: 'laurea', anno: 5, cfu: 30 }).stato, contributoMassimo({ isee: 12000, corso: 'laurea', anno: 5, cfu: 30 }).massimo], ['tetto_fuori_corso', 200]);
  // 20.000: 7% di 7.000 = 490 × 1,5 = 735
  assert.equal(contributoMassimo({ isee: 20000, corso: 'laurea', anno: 5, cfu: 30 }).massimo, 735);
  // al 4° anno della triennale si è ancora nei tempi
  assert.equal(contributoMassimo({ isee: 20000, corso: 'laurea', anno: 4, cfu: 30 }).stato, 'esonero');
  // il comma 258 vale solo sotto i 30.000
  assert.equal(contributoMassimo({ isee: 30000, corso: 'laurea', anno: 5, cfu: 30 }).stato, 'libero');
});

test('tasse: università non statale, disabilità e Trento', () => {
  const ns = valutaUniversita({ caso: 'tasse', statale: false, isee: 10000, corso: 'laurea', anno: 1 }, OGGI);
  assert.match(ns.verdetto.titolo, /decide l'ateneo/);
  const dis = valutaUniversita({ caso: 'tasse', statale: true, disabilita: true, isee: 60000 }, OGGI);
  assert.equal(dis.verdetto.tono, 'si');
  const tn = valutaUniversita({ caso: 'tasse', area: 'trento', statale: true, isee: 15000, corso: 'laurea', anno: 1 }, OGGI);
  assert.ok(tn.voci.some((v) => /Trento/.test(v.titolo)));
});

test('tassa regionale: fasce lette nei bandi, altrimenti da 120 a 200 euro', () => {
  assert.equal(tassaRegionale(enteDi('ADISU Puglia'), 26000).euro, 146);
  assert.equal(tassaRegionale(enteDi('ADISU Puglia'), 26000.01).euro, 170);
  assert.equal(tassaRegionale(enteDi('ADISU Puglia'), 90000).euro, 195);
  assert.equal(tassaRegionale(enteDi('Regione Lombardia'), 26887.93).euro, 130);
  assert.equal(tassaRegionale(enteDi("Ca' Foscari"), null).euro, 192);
  assert.equal(tassaRegionale(enteDi('ADISU Puglia'), null), null);
  assert.equal(tassaRegionale(enteDi('ER.GO'), 10000), null);
  const e = valutaUniversita({ caso: 'tasse', area: 'emilia', statale: true, isee: 10000, corso: 'laurea', anno: 1 }, OGGI);
  assert.ok(e.voci.some((v) => /da 120 a 200/.test(v.titolo)));
});

test('borsa: crediti richiesti per corso e anno, con il bonus', () => {
  assert.equal(requisitoCrediti('laurea', 2), 25);
  assert.equal(requisitoCrediti('laurea', 4), 135);
  assert.equal(requisitoCrediti('magistrale', 2), 30);
  assert.equal(requisitoCrediti('ciclo5', 6), 245);
  assert.equal(requisitoCrediti('ciclo6', 7), 300);
  assert.equal(requisitoCrediti('laurea', 1), null);
  assert.equal(bonusDisponibile({ corso: 'laurea', anno: 2 }), 5);
  assert.equal(bonusDisponibile({ corso: 'laurea', anno: 3, usato: 5 }), 7);
  assert.equal(bonusDisponibile({ corso: 'ciclo5', anno: 5, usato: 20 }), 0);
  assert.equal(bonusDisponibile({ corso: 'magistrale', anno: 2, residuo: 4 }), 4);
  assert.deepEqual(anniBorsa('laurea'), { semestri: 7, anni: 4 });
  assert.deepEqual(anniBorsa('laurea', true), { semestri: 9, anni: 5 });
  assert.deepEqual(anniBorsa('ciclo6', true), { semestri: 15, anni: 8 });
});

test('borsa: soglie del bando, ISPE, fuori durata e già laureati', () => {
  const base = { caso: 'borsa', corso: 'laurea', anno: 3, cfu_totali: 80, isee: 24000, ispe: 50000, abitazione: 'pendolare', gia_titolo: false };
  // ER.GO: ISEE 25.000 e ISPE 50.000 nel bando
  assert.equal(valutaUniversita({ ...base, area: 'emilia' }, OGGI).verdetto.tono, 'si');
  assert.equal(valutaUniversita({ ...base, area: 'emilia', ispe: 50000.01 }, OGGI).verdetto.tono, 'no');
  // ERSU Messina: ISEE 22.500
  assert.equal(valutaUniversita({ ...base, area: 'sicilia', ente: 'ERSU Messina' }, OGGI).verdetto.tono, 'no');
  // senza Regione valgono i limiti nazionali
  assert.equal(valutaUniversita({ ...base, isee: 28339.88, ispe: 61608.48 }, OGGI).verdetto.tono, 'si');
  assert.equal(valutaUniversita({ ...base, anno: 5 }, OGGI).verdetto.tono, 'no');
  assert.equal(valutaUniversita({ ...base, gia_titolo: true }, OGGI).verdetto.tono, 'no');
  // crediti: 75 + 12 di bonus bastano per gli 80 del terzo anno; 60 no
  assert.equal(valutaUniversita({ ...base, cfu_totali: 75 }, OGGI).verdetto.tono, 'si');
  assert.equal(valutaUniversita({ ...base, cfu_totali: 60 }, OGGI).verdetto.tono, 'no');
});

test('borsa: importi 2026/27 con gli aumenti e l\'ultimo semestre', () => {
  assert.equal(importoBorsa({ abitazione: 'fuori_sede', isee: 20000 }).totale, 7171.11);
  assert.equal(importoBorsa({ abitazione: 'pendolare', isee: 20000 }).totale, 4190.71);
  assert.equal(importoBorsa({ abitazione: 'in_sede', isee: 20000, ultimoSemestre: true }).totale, 1445.08);
  // ISEE fino a 14.169,94: +15%
  assert.equal(importoBorsa({ abitazione: 'fuori_sede', isee: 14169.94 }).totale, 8246.78);
  assert.equal(importoBorsa({ abitazione: 'fuori_sede', isee: 14169.95 }).totale, 7171.11);
  // con due aumenti si conta il più alto (la somma la decide il bando)
  assert.equal(importoBorsa({ abitazione: 'fuori_sede', isee: 10000, stem: true }).totale, 8605.33);
  assert.equal(importoBorsa({ abitazione: 'fuori_sede', isee: 20000 }).intera, false);
  assert.equal(importoBorsa({ abitazione: 'castello' }), null);
});

test('borsa del primo anno: il promemoria dei 20 crediti al 30 novembre dell\'anno dopo', () => {
  const e = valutaUniversita({ caso: 'borsa', area: 'toscana', corso: 'laurea', anno: 1, isee: 9000, ispe: 10000, abitazione: 'fuori_sede', gia_titolo: false }, OGGI);
  assert.equal(e.verdetto.tono, 'si');
  assert.ok(e.scadenze.some((s) => s.data === '2027-11-30'), JSON.stringify(e.scadenze));
  assert.ok(e.scadenze.some((s) => s.data === '2027-08-10'));
  assert.ok(e.scadenze.some((s) => s.data === '2027-02-28'));
  assert.ok(e.misure.length >= 5);
});

test('esito: esclusione con un segnale di errore, termini per TAR e ricorso straordinario', () => {
  const e = valutaUniversita({ caso: 'esito', area: 'lazio', esito_tipo: 'escluso', motivo: 'merito', corso: 'laurea', anno: 2, cfu_totali: 26, isee: 15000, data_esito: '2026-07-20', giorni_ente: 10 }, OGGI);
  assert.equal(e.documento.tipo, 'riesame');
  assert.equal(e.verdetto.tono, 'si');
  // 60 giorni dal 20 luglio con agosto sospeso: 19 ottobre
  assert.equal(e.scadenze.find((s) => /TAR/.test(s.titolo)).data, '2026-10-19');
  // 120 giorni senza sospensione: 17 novembre
  assert.equal(e.scadenze.find((s) => /straordinario/.test(s.titolo)).data, '2026-11-17');
  assert.equal(e.scadenze.find((s) => /istanza/.test(s.titolo)).data, '2026-07-30');
  // con 20 crediti al secondo anno (25 richiesti, 5 di bonus) il segnale c'è; con 15 no
  const no = valutaUniversita({ caso: 'esito', esito_tipo: 'escluso', motivo: 'merito', corso: 'laurea', anno: 2, cfu_totali: 15, isee: 15000 }, OGGI);
  assert.equal(no.verdetto.tono, 'forse');
});

test('esito: revoca del primo anno, idoneo non beneficiario', () => {
  const r = valutaUniversita({ caso: 'esito', esito_tipo: 'revoca', cfu_30nov: 18 }, OGGI);
  assert.equal(r.documento.tipo, 'proroga');
  const ok = valutaUniversita({ caso: 'esito', esito_tipo: 'revoca', cfu_30nov: 20 }, OGGI);
  assert.equal(ok.documento.tipo, 'riesame');
  const id = valutaUniversita({ caso: 'esito', esito_tipo: 'idoneo' }, OGGI);
  assert.equal(id.documento, null);
  assert.match(id.verdetto.titolo, /esonero/);
  const html = lettera({ caso: 'esito', esito_tipo: 'revoca', cfu_30nov: 18, area: 'toscana' }, r);
  assert.match(html, /90 giorni/);
  assert.match(html, /Azienda regionale per il diritto allo studio universitario della Toscana/);
});

test('detrazioni: 19% delle tasse e dell\'affitto fino a 2.633 euro', () => {
  const e = valutaUniversita({ caso: 'detrazioni', statale: true, tasse_pagate: 1000, affitto: 5000, distanza: true, provincia_diversa: true, contratto: true, tracciabile: true }, OGGI);
  // 190 + 19% di 2.633 = 500,27
  assert.match(e.verdetto.titolo, /690,27/);
  const vicino = valutaUniversita({ caso: 'detrazioni', statale: true, tasse_pagate: 1000, affitto: 5000, distanza: false, provincia_diversa: true, contratto: true, tracciabile: true }, OGGI);
  assert.match(vicino.verdetto.titolo, /190/);
  const contanti = valutaUniversita({ caso: 'detrazioni', tracciabile: false, tasse_pagate: 1000 }, OGGI);
  assert.equal(contanti.verdetto.tono, 'no');
  // 180.000 di reddito: metà della detrazione
  const alto = valutaUniversita({ caso: 'detrazioni', statale: true, tasse_pagate: 2000, tracciabile: true, reddito: 180000 }, OGGI);
  assert.match(alto.verdetto.titolo, /190/);
});

test('aree, enti, riquadro per «Per te» e testo semplice', () => {
  assert.equal(areaDa('Trentino-Alto Adige', 'BZ'), 'bolzano');
  assert.equal(areaDa('Trentino-Alto Adige', 'TN'), 'trento');
  assert.equal(areaDa("Valle d'Aosta"), 'valle-aosta');
  assert.equal(areaDa('Emilia-Romagna'), 'emilia');
  assert.equal(areaDa('Atlantide'), null);
  const r = riquadroPerTe({ regione: 'Puglia', sigla: 'BA' });
  assert.equal(r.id, 'universita');
  assert.match(r.titolo, /ADISU Puglia/);
  assert.match(r.testo, /26\.000/);
  assert.equal(r.azioni[0].ancora, 'area=puglia');
  assert.match(riquadroPerTe({ regione: 'Sicilia', sigla: 'PA' }).titolo, /4 enti/);
  assert.equal(riquadroPerTe({}), null);
  const t = testo(valutaUniversita({ caso: 'tasse', statale: true, isee: 25000, corso: 'laurea', anno: 2, cfu_anno: 30 }, OGGI));
  assert.match(t, /420\s€/);
  assert.match(t, /2027\/2028/);
  assert.match(t, /normattiva\.it/);
});

test('dati: fonti verificate, 21 aree tutte con un ente, domande coerenti', () => {
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, r] of Object.entries(FONTI.regole)) assert.ok(r.norma.url.startsWith('https://') && r.norma.titolo && r.testo, id);
  assert.equal(FONTI.valori.isee_borsa, 28339.88);
  assert.equal(FONTI.valori.ispe_borsa, 61608.48);
  assert.equal(AREE.length, 21);
  for (const [id] of AREE) assert.ok(entiDi(id).length >= 1, id);
  assert.ok(ENTI.enti.length >= 30);
  for (const e of ENTI.enti) {
    assert.ok(e.sito.startsWith('https://'), e.breve);
    if (e.scadenza) assert.match(e.scadenza, /^2026-\d\d-\d\d$/, e.breve);
    // le soglie dei bandi non superano i limiti nazionali e non scendono oltre il 30%
    if (e.soglie.isee) assert.ok(e.soglie.isee <= 28339.88 && e.soglie.isee >= 28339.88 * 0.7 - 0.01, e.breve);
    if (e.soglie.ispe) assert.ok(e.soglie.ispe <= 61608.48 && e.soglie.ispe >= 61608.48 * 0.7 - 0.01, e.breve);
  }
  // un ente il cui robots.txt vieta la lettura resta senza dati letti
  const chpe = enteDi('ADSU Chieti-Pescara');
  assert.equal(chpe.bando, null);
  assert.equal(chpe.scadenza, null);
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE.filter((x) => ['numero', 'euro'].includes(x.tipo))) assert.match(d.segnaposto || '', /^es\. \d/, d.id);
});
