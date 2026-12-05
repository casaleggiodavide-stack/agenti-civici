// Lavoro: termini di 60 e 180 giorni, festivi e agosto, tutele, contratto a termine, preavviso,
// dimissioni, contestazione, TFR, stipendio, ferie, lettere e dati preparati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  valutaLavoro, testo, termineGiorni, terminiLicenziamento, finePreavviso, terminiContratto, scadenzeFerie,
  ispettorato, regime, durata, FONTI, ITL, VERIFICATO, CASI,
} from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';

const OGGI = '2026-12-05';
const val = (s, oggi = OGGI) => valutaLavoro(s, { oggi });

test('60 giorni dalla ricezione: si conta dal giorno dopo, i festivi contano', () => {
  const t = termineGiorni('2026-11-20', 60);
  assert.equal(t.giorno, '2027-01-19');
  assert.equal(t.festivo, false);
  assert.equal(t.prorogata, null);
  assert.equal(terminiLicenziamento({ data_ricezione: '2026-11-20' }).impugnazione.giorno, '2027-01-19');
});

test('60 giorni a cavallo di agosto: la sospensione feriale non si applica al lavoro', () => {
  const t = terminiLicenziamento({ data_ricezione: '2026-07-10' }).impugnazione;
  assert.equal(t.giorno, '2026-09-08', 'agosto si conta: con la sospensione sarebbe il 9 ottobre');
  const e = val({ caso: 'licenziamento', tipo_licenziamento: 'economico', forma_scritta: true, motivi_indicati: true, data_ricezione: '2026-07-10' }, '2026-08-20');
  assert.ok(e.voci.some((v) => v.titolo === 'Agosto si conta'));
  assert.equal(e.scadenze[0].data, '2026-09-08');
});

test('60 giorni che finiscono a Natale: la scadenza resta il 25, la proroga va al primo giorno non festivo (non il sabato)', () => {
  const t = termineGiorni('2026-10-26', 60);
  assert.equal(t.giorno, '2026-12-25');
  assert.equal(t.festivo, true);
  assert.equal(t.prorogata, '2026-12-28', '26 dicembre (Santo Stefano) e 27 (domenica) sono festivi');
  // un 60° giorno di sabato non è festivo per l'impugnazione stragiudiziale
  const sab = termineGiorni('2026-10-03', 60);
  assert.equal(sab.giorno, '2026-12-02');
  assert.equal(termineGiorni('2026-08-08', 60).giorno, '2026-10-07');
  assert.equal(termineGiorni('2026-08-05', 60).festivo, true, '4 ottobre, San Francesco, festivo dal 2026 (ed è domenica)');
});

test('180 giorni dalla spedizione: sabato e festivi spostano al lunedì, agosto non sospende', () => {
  const t = terminiLicenziamento({ data_ricezione: '2026-06-20', data_impugnazione: '2026-08-10' });
  assert.equal(t.impugnazioneInTempo, true);
  assert.equal(t.deposito.giorno, '2027-02-06');
  assert.equal(t.deposito.festivo, true, 'è sabato: per gli atti del processo vale la proroga');
  assert.equal(t.deposito.prorogata, '2027-02-08');
  assert.equal(termineGiorni('2026-06-01', 180, { sabato: true }).giorno, '2026-11-28', 'nessun mese di agosto aggiunto');
  const c = terminiLicenziamento({ data_ricezione: '2026-06-20', data_impugnazione: '2026-08-10', data_rifiuto: '2026-10-01' });
  assert.equal(c.dopoConciliazione.giorno, '2026-11-30');
});

test('licenziamento: in tempo, tardivo, orale e lettera di impugnazione', () => {
  const base = { caso: 'licenziamento', tipo_licenziamento: 'disciplinare', forma_scritta: true, motivi_indicati: true, contestazione_ricevuta: true, data_contestazione: '2026-11-17', data_ricezione: '2026-11-20', data_assunzione: '2019-04-01', dipendenti: 'oltre15' };
  const e = val(base);
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /19 gennaio 2027/);
  assert.equal(e.documento.tipo, 'impugnazione');
  assert.ok(e.voci.some((v) => v.esito === 'no' && /3 giorni dopo la/.test(v.titolo)), 'licenziato prima dei 5 giorni');
  const tardi = val({ ...base, data_ricezione: '2026-09-01', data_impugnazione: '2026-11-03' });
  assert.equal(tardi.verdetto.tono, 'no');
  assert.equal(tardi.documento, null);
  const scaduto = val({ ...base, data_ricezione: '2026-09-01' });
  assert.equal(scaduto.verdetto.tono, 'no');
  const orale = val({ caso: 'licenziamento', tipo_licenziamento: 'orale' });
  assert.equal(orale.documento.tipo, 'impugnazione');
  assert.equal(orale.documento.orale, true);
  assert.equal(orale.scadenze.length, 0, 'senza comunicazione scritta i 60 giorni non partono');
  const html = lettera({ nome: 'Anna Bianchi', data_ricezione: '2026-11-20' }, e);
  assert.match(html, /IMPUGNA/);
  assert.match(html, /art\. 6 della legge 15 luglio 1966, n\. 604/);
  assert.match(html, /procedura dell(&#39;|')art\. 7 della legge 300\/1970/);
  assert.ok(!/undefined|null/.test(html));
});

test('le tutele: tutele crescenti dal 7 marzo 2015, art. 18, piccole imprese e Corte costituzionale', () => {
  assert.equal(regime({ data_assunzione: '2015-03-06', dipendenti: 'oltre15' }).id, 'art18');
  assert.equal(regime({ data_assunzione: '2015-03-07', dipendenti: 'oltre15' }).id, 'tc');
  assert.equal(regime({ data_assunzione: '2015-03-07', dipendenti: 'fino15' }).id, 'tc_piccole');
  const piccola = val({ caso: 'licenziamento', tipo_licenziamento: 'economico', forma_scritta: true, motivi_indicati: true, data_ricezione: '2026-11-20', data_assunzione: '2020-01-01', dipendenti: 'fino15' });
  assert.deepEqual(piccola.calcolo.righe[0], ['Senza giusta causa o giustificato motivo', 'tra 3 e 18 mensilità'], 'metà di 6-36, senza il tetto di 6 (Corte cost. 118/2025)');
  assert.ok(!piccola.calcolo.righe.some(([k]) => /insussistente/.test(k)), 'niente reintegra per fatto insussistente sotto i 15');
  const vecchio = val({ caso: 'licenziamento', tipo_licenziamento: 'economico', forma_scritta: true, motivi_indicati: true, data_ricezione: '2026-11-20', data_assunzione: '2010-01-01', dipendenti: 'fino15', anni_servizio: 16 });
  assert.match(vecchio.calcolo.righe[0][1], /tra 2,5 e 10 mensilità/, 'oltre 10 anni fino a 10 anche nelle piccole (Corte cost. 174/2026)');
  const grande = val({ caso: 'licenziamento', tipo_licenziamento: 'economico', forma_scritta: true, motivi_indicati: true, data_ricezione: '2026-11-20', data_assunzione: '2010-01-01', dipendenti: 'oltre60' });
  assert.match(grande.calcolo.regime, /Art\. 18/);
  assert.ok(grande.fonti.some((f) => f.id === 'gmo_conciliazione'));
});

test('licenziamento in gravidanza o con figlio sotto l\'anno: nullo; il padre solo con il congedo', () => {
  const b = { caso: 'licenziamento', tipo_licenziamento: 'economico', forma_scritta: true, motivi_indicati: true, data_ricezione: '2026-11-20', data_assunzione: '2020-01-01', dipendenti: 'fino15' };
  assert.ok(val({ ...b, situazione_protetta: 'gravidanza' }).voci.some((v) => v.titolo === 'Sei in un periodo protetto'));
  assert.ok(val({ ...b, situazione_protetta: 'figlio', genitore: 'madre', data_nascita_figlio: '2026-03-01' }).voci.some((v) => v.titolo === 'Sei in un periodo protetto'));
  assert.ok(!val({ ...b, situazione_protetta: 'figlio', genitore: 'madre', data_nascita_figlio: '2025-10-01' }).voci.some((v) => v.titolo === 'Sei in un periodo protetto'), 'oltre il primo anno');
  assert.ok(!val({ ...b, situazione_protetta: 'figlio', genitore: 'padre', congedo_paternita: false, data_nascita_figlio: '2026-03-01' }).voci.some((v) => v.titolo === 'Sei in un periodo protetto'));
});

test('contratto a termine: 12 mesi esatti, oltre 12 senza causale, 24 mesi, proroghe, stop and go', () => {
  assert.deepEqual(durata('2026-01-01', '2026-12-31').mesi, 12);
  assert.equal(terminiContratto({ data_inizio: '2026-01-01', data_fine: '2026-12-31', causale: 'nessuna' }).problemi.length, 0);
  const lungo = terminiContratto({ data_inizio: '2026-01-01', data_fine: '2027-01-01', causale: 'nessuna' });
  assert.equal(lungo.problemi[0].id, 'oltre_12');
  assert.equal(lungo.problemi[0].dal, '2027-01-01');
  assert.equal(terminiContratto({ data_inizio: '2026-01-01', data_fine: '2027-03-31', causale: 'sostituzione' }).problemi.length, 0);
  assert.ok(terminiContratto({ data_inizio: '2026-01-01', data_fine: '2026-12-31', causale: 'ccnl', mesi_precedenti: 14 }).problemi.some((p) => p.id === 'oltre_24'));
  assert.ok(terminiContratto({ data_inizio: '2026-01-01', data_fine: '2026-06-30', proroghe: 5 }).problemi.some((p) => p.id === 'proroghe'));
  assert.ok(terminiContratto({ data_inizio: '2026-01-01', data_fine: '2026-04-30', data_riassunzione: '2026-05-08' }).problemi.some((p) => p.id === 'stop_and_go'), '8 giorni dopo un contratto di 4 mesi');
  assert.ok(!terminiContratto({ data_inizio: '2026-01-01', data_fine: '2026-04-30', data_riassunzione: '2026-05-15' }).problemi.some((p) => p.id === 'stop_and_go'));
  assert.ok(terminiContratto({ data_inizio: '2026-01-01', data_fine: '2026-08-31', data_riassunzione: '2026-09-15' }).problemi.some((p) => p.id === 'stop_and_go'), '15 giorni dopo un contratto di 8 mesi');
  assert.ok(!terminiContratto({ data_inizio: '2026-01-01', data_fine: '2026-08-31', data_riassunzione: '2026-09-15', stagionale: true }).problemi.some((p) => p.id === 'stop_and_go'));
});

test('contratto a termine: 180 giorni per impugnare dalla fine, con festivi; poi 180 dalla spedizione', () => {
  const c = terminiContratto({ data_inizio: '2025-07-01', data_fine: '2026-06-30', data_impugnazione: '2026-09-15' });
  assert.equal(c.impugnazione.giorno, '2026-12-27');
  assert.equal(c.impugnazione.festivo, true, 'domenica');
  assert.equal(c.impugnazione.prorogata, '2026-12-28');
  assert.equal(c.deposito.giorno, '2027-03-14');
  assert.equal(c.precedenza, '2026-12-30');
  const e = val({ caso: 'termine', data_inizio: '2025-06-03', data_fine: '2026-09-30', proroghe: 2, causale: 'nessuna', scritto: true, mesi_precedenti: 0 });
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.documento.tipo, 'impugnazione_termine');
  assert.ok(e.scadenze.some((s) => s.data === '2027-03-29' && /impugnare/.test(s.titolo)));
  assert.ok(e.scadenze.some((s) => /precedenza/.test(s.titolo)));
});

test('preavviso: giorni dal giorno dopo, dal 1° o 16 del mese, in mesi', () => {
  assert.deepEqual(finePreavviso({ data: '2026-12-10', quantita: 15, unita: 'giorni' }), { inizio: '2026-12-11', ultimoGiorno: '2026-12-25' });
  assert.deepEqual(finePreavviso({ data: '2026-12-10', quantita: 15, unita: 'giorni', decorrenza: 'meta_mese' }), { inizio: '2026-12-16', ultimoGiorno: '2026-12-30' });
  assert.deepEqual(finePreavviso({ data: '2026-12-20', quantita: 1, unita: 'mesi', decorrenza: 'meta_mese' }), { inizio: '2027-01-01', ultimoGiorno: '2027-01-31' });
  assert.deepEqual(finePreavviso({ data: '2026-12-10', quantita: 2, unita: 'mesi' }), { inizio: '2026-12-11', ultimoGiorno: '2027-02-10' });
  assert.equal(finePreavviso({ data: '2026-12-10', quantita: 2, unita: 'settimane' }).ultimoGiorno, '2026-12-24');
  const e = val({ caso: 'dimissioni', motivo_dimissioni: 'volontarie', situazione_protetta: 'nessuna', data_dimissioni: '2026-12-10', preavviso_quantita: 15, preavviso_unita: 'giorni', preavviso_decorrenza: 'meta_mese' });
  assert.match(e.verdetto.titolo, /30 dicembre 2026/);
  assert.ok(e.voci.some((v) => /NASpI/.test(v.titolo)));
});

test('dimissioni: revoca in 7 giorni, fatti concludenti dal 16° giorno, convalida con figlio sotto i 3 anni, giusta causa', () => {
  const t = val({ caso: 'dimissioni', motivo_dimissioni: 'volontarie', situazione_protetta: 'nessuna', data_trasmissione: '2026-12-01', preavviso_quantita: 1, preavviso_unita: 'mesi' });
  assert.ok(t.scadenze.some((s) => s.data === '2026-12-08' && /revocare/.test(s.titolo)));
  assert.ok(t.scadenze.some((s) => s.data === '2027-01-01'));
  const a = val({ caso: 'dimissioni', motivo_dimissioni: 'assenza', data_inizio_assenza: '2026-11-02' });
  assert.equal(a.scadenze[0].data, '2026-11-17', 'più di 15 giorni: dal sedicesimo');
  assert.equal(val({ caso: 'dimissioni', motivo_dimissioni: 'assenza', data_inizio_assenza: '2026-11-02', giorni_ccnl: 5 }).scadenze[0].data, '2026-11-07');
  const conv = val({ caso: 'dimissioni', motivo_dimissioni: 'volontarie', situazione_protetta: 'figlio', genitore: 'padre', congedo_paternita: false, data_nascita_figlio: '2025-02-01' });
  assert.match(conv.verdetto.titolo, /convalidate/);
  assert.ok(conv.scadenze.some((s) => s.data === '2028-02-01'));
  const madre = val({ caso: 'dimissioni', motivo_dimissioni: 'volontarie', situazione_protetta: 'figlio', genitore: 'madre', data_nascita_figlio: '2026-06-01' });
  assert.ok(madre.voci.some((v) => /Niente preavviso/.test(v.titolo)));
  const gc = val({ caso: 'dimissioni', motivo_dimissioni: 'giusta_causa', situazione_protetta: 'nessuna' });
  assert.ok(gc.voci.some((v) => v.titolo === 'La NASpI spetta'));
  assert.ok(gc.rimandi.some((r) => r.url === '../mi-spetta/'));
});

test('contestazione disciplinare: 5 giorni, giustificazioni e collegio in 20 giorni', () => {
  const e = val({ caso: 'contestazione', data_contestazione: '2026-12-01', fatti_contestati: 'ritardo', difese: 'treno soppresso', chiedi_audizione: true, data_sanzione: '2026-12-03' });
  assert.equal(e.scadenze[0].data, '2026-12-06');
  assert.match(e.scadenze[0].testo, /festivo/, 'il 6 dicembre 2026 è domenica');
  assert.ok(e.scadenze.some((s) => s.data === '2026-12-23'));
  const html = lettera({ nome: 'Luca', fatti_contestati: 'ritardo', difese: 'treno soppresso', chiedi_audizione: true, data_contestazione: '2026-12-01' }, e);
  assert.match(html, /cinque giorni/);
  assert.match(html, /essere sentito/);
});

test('TFR: anticipo dopo 8 anni al 70%, una volta; fondo di garanzia; prescrizione in 5 anni', () => {
  assert.equal(val({ caso: 'tfr', domanda_tfr: 'anticipo', fondo_pensione: false, anni_servizio: 7, motivo_anticipo: 'casa' }).verdetto.tono, 'no');
  const ok = val({ caso: 'tfr', domanda_tfr: 'anticipo', fondo_pensione: false, anni_servizio: 9, motivo_anticipo: 'casa', tfr_maturato: 20000 });
  assert.equal(ok.verdetto.tono, 'si');
  assert.equal(ok.documento.tipo, 'anticipo_tfr');
  assert.match(ok.calcolo.righe[0], /14\.000,00/);
  assert.equal(val({ caso: 'tfr', domanda_tfr: 'anticipo', fondo_pensione: false, anni_servizio: 9, motivo_anticipo: 'casa', anticipo_gia: true }).verdetto.tono, 'no');
  assert.equal(val({ caso: 'tfr', domanda_tfr: 'anticipo', fondo_pensione: false, anni_servizio: 9, motivo_anticipo: 'altro' }).verdetto.tono, 'no');
  const fp = val({ caso: 'tfr', domanda_tfr: 'anticipo', fondo_pensione: true });
  assert.ok(fp.avvertenze.some((a) => /1° gennaio 2027/.test(a)));
  const ins = val({ caso: 'tfr', domanda_tfr: 'insolvente', data_cessazione: '2026-03-31' });
  assert.match(ins.verdetto.titolo, /Fondo di garanzia/);
  assert.equal(ins.scadenze[0].data, '2031-03-31');
  assert.equal(val({ caso: 'tfr', domanda_tfr: 'pagamento', data_cessazione: '2026-09-30', tfr_pagato: false }).documento.oggetto, 'tfr');
});

test('stipendio non pagato: diffida, prescrizione prudente e dalla fine del rapporto', () => {
  const e = val({ caso: 'stipendio', data_prima_non_pagata: '2026-09-27', mesi_non_pagati: 3, importo_dovuto: 4350, rapporto_finito: true, data_cessazione: '2026-11-30', buste_paga: true });
  assert.equal(e.documento.tipo, 'diffida');
  assert.deepEqual(e.scadenze.map((s) => s.data), ['2031-09-27', '2031-11-30']);
  const html = lettera({ nome: 'Maria', importo_dovuto: 4350, mesi_non_pagati: 3, data_prima_non_pagata: '2026-09-27' }, e);
  assert.match(html, /DIFFIDA E METTE IN MORA/);
  assert.match(html, /4\.?350,00/, 'le cifre di 4 cifre in italiano non hanno il punto delle migliaia');
  assert.match(oggetto({ nome: 'Maria' }, e), /retribuzioni/);
});

test('ferie: 2 settimane nell\'anno, le altre entro 18 mesi; pagate solo a fine rapporto', () => {
  assert.deepEqual(scadenzeFerie(2025), { dueSettimane: '2025-12-31', resto: '2027-06-30' });
  assert.deepEqual(scadenzeFerie(2024), { dueSettimane: '2024-12-31', resto: '2026-06-30' });
  assert.equal(val({ caso: 'ferie', anno_ferie: 2025, settimane_godute: 1, rapporto_finito: false }).verdetto.tono, 'no');
  assert.equal(val({ caso: 'ferie', anno_ferie: 2025, settimane_godute: 3, rapporto_finito: false }).verdetto.tono, 'si');
  const fine = val({ caso: 'ferie', rapporto_finito: true, giorni_non_goduti: 6, ferie_pagate: false });
  assert.equal(fine.documento.oggetto, 'ferie');
  assert.ok(val({ caso: 'busta_paga' }).voci.length >= 10);
});

test('testo semplice per il server MCP e nessun dato mancante non dichiarato', () => {
  const e = val({ caso: 'licenziamento', tipo_licenziamento: 'giusta_causa', forma_scritta: true, motivi_indicati: false, data_ricezione: '2026-11-20', data_assunzione: '2016-05-02', dipendenti: 'oltre15', contestazione_ricevuta: false, provincia: 'NA' });
  const t = testo(e);
  assert.match(t, /Fonti \(verificate il 5 dicembre 2026\)/);
  assert.match(t, /IAM Napoli/);
  assert.match(t, /non un parere legale/);
  assert.ok(!/Claude|Anthropic/i.test(t));
  const ids = new Set(DOMANDE.map((d) => d.id));
  for (const [c] of CASI) {
    for (const v of val({ caso: c }).voci) if (v.dato) assert.ok(ids.has(v.dato), `${c}: domanda ${v.dato} mancante`);
  }
  assert.equal(val({}).verdetto.titolo, 'Scegli la situazione');
});

test('dati preparati: fonti con URL ufficiali, ogni fonte citata esiste, sedi dell\'Ispettorato per ogni provincia', () => {
  assert.equal(VERIFICATO, '2026-12-05');
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url)));
  assert.equal(json.regole.length, Object.keys(FONTI.regole).length);
  for (const r of json.regole) assert.match(r.norma.url, /^https:\/\/www\.normattiva\.it\/uri-res\/N2Ls\?urn:nir:stato:/, r.id);
  const codice = readFileSync(new URL('../src/regole.js', import.meta.url), 'utf8');
  for (const [, id] of codice.matchAll(/fonte\('([a-z0-9_]+)'\)/g)) assert.ok(FONTI.regole[id], `fonte ${id} assente`);
  for (const [, id] of codice.matchAll(/\bR\.([a-z0-9_]+)\./g)) assert.ok(FONTI.regole[id], `regola ${id} assente`);
  assert.equal(Object.keys(ITL.province).length, 110);
  for (const [sigla, p] of Object.entries(ITL.province)) {
    if (p.fuori) continue;
    const s = ITL.sedi[p.sede];
    assert.ok(s, sigla);
    assert.match(s.pec, /@pec\.ispettorato\.gov\.it$/i, sigla);
    assert.match(s.url, /^https:\/\/www\.ispettorato\.gov\.it\/dettaglio-sede\//);
  }
  assert.ok(ispettorato('PA').fuori, 'Sicilia');
  assert.ok(ispettorato('TN').fuori);
  assert.equal(ispettorato('MB').id, 'iam-milano');
  assert.equal(ispettorato('xx'), null);
});
