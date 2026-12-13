// Bollo, RC e revisione: tariffe regionali, superbollo, esenzioni, scadenze, prescrizione, classe CU, revisione.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  valuta, testo, bolloAnnuo, tariffa, superbollo, primoPeriodo, prossimoBollo, prescrizioneBollo, classeCU,
  prossimaRevisione, riquadroPerTe, regioneDaComune, fineMese, FONTI, VERIFICATO, TERRITORI, BASE, ELENCO_REGIONI,
} from '../src/regole.js';
import { DOMANDE, SEZIONI, daRisposte } from '../src/domande.js';

const OGGI = '2026-12-13';
const voce = (parte, re) => parte.voci.find((v) => re.test(v.titolo));

test('tariffe: base nazionale per kW, con la tariffa più alta sui kW oltre 100', () => {
  assert.deepEqual(BASE['4'], [2.58, 3.87]);
  assert.deepEqual(BASE['0'], [3, 4.5]);
  assert.equal(bolloAnnuo('lombardia', 85, 6).importo, 219.3); // 85 × 2,58
  assert.equal(bolloAnnuo('lombardia', 100, 6).importo, 258);
  assert.equal(bolloAnnuo('lombardia', 150, 4).importo, 451.5); // 258 + 50 × 3,87
  assert.equal(bolloAnnuo('sicilia', 120, 0).importo, 390); // 300 + 20 × 4,50
  assert.equal(bolloAnnuo('lazio', 150, 4).importo, 497); // +10%: 284 + 50 × 4,26
  assert.equal(bolloAnnuo('campania', 70, 6).importo, 218.4); // 70 × 3,12
});

test('tariffe: Piemonte per fasce di potenza, Trento e Bolzano più basse per le Euro 5 e 6', () => {
  assert.equal(tariffa('piemonte', 6, 50).a, 2.58);
  assert.equal(tariffa('piemonte', 6, 80).a, 2.73);
  assert.equal(bolloAnnuo('piemonte', 80, 6).importo, 218.4);
  assert.equal(bolloAnnuo('piemonte', 120, 6).importo, 362.6); // 100 × 2,79 + 20 × 4,18
  assert.equal(bolloAnnuo('piemonte', 140, 6).importo, 454.4); // 100 × 2,84 + 40 × 4,26
  assert.ok(tariffa('trento', 6, 80).a < tariffa('trento', 4, 80).a);
  assert.equal(tariffa('bolzano', 6, 80).a, 1.96);
});

test('Regioni senza tariffe leggibili: tariffa base e «da verificare»', () => {
  for (const id of ['calabria', 'liguria', 'marche']) {
    assert.equal(TERRITORI[id].stato, 'da_verificare');
    assert.equal(tariffa(id, 6, 80).stato, 'da_verificare');
    assert.equal(bolloAnnuo(id, 80, 6).importo, 206.4);
    const e = valuta({ regione: id, kw: 80, euro: '6', alimentazione: 'benzina', oggi: OGGI });
    assert.equal(e.bollo.stato, 'forse');
    assert.ok(voce(e.bollo, /da verificare/));
  }
});

test('importo minimo regionale', () => {
  assert.equal(bolloAnnuo('abruzzo', 5, 6).importo, 23.12);
  assert.equal(bolloAnnuo('lombardia', 5, 6).importo, 20);
});

test('superbollo: 20 euro per kW oltre 185, ridotto dopo 5, 10 e 15 anni, niente dopo 20', () => {
  assert.equal(superbollo(185, 0), null);
  assert.equal(superbollo(220, 2).importo, 700);
  assert.equal(superbollo(220, 5).importo, 420);
  assert.equal(superbollo(220, 10).importo, 210);
  assert.equal(superbollo(220, 15).importo, 105);
  assert.equal(superbollo(220, 20).importo, 0);
  const e = valuta({ regione: 'lazio', kw: 220, euro: '6', alimentazione: 'benzina', immatricolazione: '2020-05-15', mese_bollo: '5', anno_bollo: 2027, oggi: OGGI });
  // periodo da giugno 2027: l'auto ha 7 anni → 60%
  assert.equal(e.bollo.superbollo.importo, 420);
  assert.equal(e.bollo.importo, 284 + 120 * 4.26);
  assert.equal(e.bollo.totale, Math.round((284 + 120 * 4.26 + 420) * 100) / 100);
});

test('esenzione 2027: auto a benzina o gasolio fino a 80 kW, una sola, di una persona', () => {
  const base = { regione: 'veneto', kw: 70, euro: '6', alimentazione: 'benzina', mese_bollo: '2', anno_bollo: 2027, oggi: OGGI };
  const si = valuta({ ...base, intestatario: 'persona', altra_auto: false });
  assert.equal(si.bollo.importo, 0);
  assert.equal(si.bollo.esenzione2027.pieno, 198.8); // 70 × 2,84
  assert.equal(voce(si.bollo, /Esenzione 2027/).esito, 'si');
  assert.equal(valuta({ ...base, intestatario: 'persona', altra_auto: true }).bollo.importo, 198.8, 'tocca all\'auto con meno kW');
  assert.equal(valuta({ ...base, intestatario: 'societa' }).bollo.importo, 198.8, 'non per le società');
  assert.equal(valuta({ ...base, kw: 81 }).bollo.importo, 230.04, 'oltre 80 kW si paga');
  assert.equal(valuta({ ...base, anno_bollo: 2027, mese_bollo: '12' }).bollo.importo, 198.8, 'termine nel 2028: fuori');
  assert.equal(valuta({ ...base, anno_bollo: 2026, mese_bollo: '12' }).bollo.importo, 0, 'termine 31 gennaio 2027: dentro');
  assert.equal(valuta({ ...base, alimentazione: 'ibrida', intestatario: 'persona' }).bollo.importo, 0, 'ibrida a benzina compresa');
  const speciale = valuta({ ...base, regione: 'sicilia', intestatario: 'persona', altra_auto: false });
  assert.equal(voce(speciale.bollo, /Esenzione 2027/).esito, 'forse', 'statuto speciale: serve l\'accordo');
  const dubbio = valuta(base);
  assert.equal(voce(dubbio.bollo, /Esenzione 2027/).esito, 'forse');
});

test('elettriche, solo gas, auto storiche e disabilità', () => {
  const el = (regione, imm) => valuta({ regione, kw: 150, alimentazione: 'elettrica', immatricolazione: imm, mese_bollo: '8', anno_bollo: 2027, oggi: OGGI }).bollo;
  assert.equal(el('piemonte', '2015-09-04').importo, 0, 'Piemonte: per sempre');
  assert.equal(el('lazio', '2023-09-04').importo, 0, 'meno di 5 anni');
  assert.equal(el('lazio', '2020-09-04').importo, 124.25, 'dopo 5 anni un quarto: (284 + 50 × 4,26) / 4');
  assert.equal(el('valle_aosta', '2020-09-04').importo, 0, 'Valle d\'Aosta: 8 anni dal 2019');
  assert.equal(valuta({ regione: 'toscana', kw: 80, euro: '4', alimentazione: 'solo_gas', oggi: OGGI }).bollo.importo, 54.2);
  assert.equal(valuta({ regione: 'lombardia', kw: 80, euro: '4', alimentazione: 'solo_gas', oggi: OGGI }).bollo.importo, 0);
  const st = (regione, storica) => valuta({ regione, kw: 95, euro: '3', alimentazione: 'benzina', immatricolazione: '2004-06-01', storica, mese_bollo: '6', anno_bollo: 2027, oggi: OGGI }).bollo;
  assert.equal(st('toscana', true).importo, Math.round(95 * 3.12 / 2 * 100) / 100);
  assert.equal(st('lombardia', true).importo, 0);
  assert.equal(st('veneto', true).importo, Math.round(95 * 2.97 * 0.25 * 100) / 100);
  assert.equal(voce(st('toscana', undefined), /certificato/).esito, 'dato');
  const vecchia = valuta({ regione: 'puglia', kw: 60, euro: '0', alimentazione: 'benzina', immatricolazione: '1990-04-01', oggi: OGGI }).bollo;
  assert.equal(vecchia.importo, 0);
  assert.equal(vecchia.circolazione, 30);
  const dis = valuta({ regione: 'puglia', kw: 90, euro: '6', alimentazione: 'gasolio', disabilita: true, oggi: OGGI }).bollo;
  assert.equal(dis.importo, 0);
  assert.match(voce(dis, /disabilità/).spiegazione, /Disabilità: permessi e agevolazioni/);
});

test('scadenze del bollo: entro la fine del mese dopo; auto nuove secondo il DM 462/1998', () => {
  assert.equal(fineMese(2027, 2), '2027-02-28');
  assert.equal(fineMese(2028, 2), '2028-02-29');
  const p = prossimoBollo({ mese: 4, anno: 2027, oggi: OGGI });
  assert.equal(p.entro, '2027-05-31');
  assert.deepEqual(p.scade, { anno: 2028, mese: 4 });
  assert.equal(prossimoBollo({ mese: 12, anno: 2026, oggi: OGGI }).entro, '2027-01-31');
  // auto nuova oltre 35 kW a marzo: periodo fino a dicembre (10 mesi), si paga a marzo
  const n = primoPeriodo('2026-03-05', 85);
  assert.deepEqual(n.scade, { anno: 2026, mese: 12 });
  assert.equal(n.mesi, 10);
  assert.equal(n.entro, '2026-03-31');
  assert.equal(primoPeriodo('2026-03-25', 85).entro, '2026-04-30', 'ultimi dieci giorni: il mese dopo');
  assert.deepEqual(primoPeriodo('2026-05-10', 85).scade, { anno: 2027, mese: 4 });
  assert.deepEqual(primoPeriodo('2026-03-05', 30).scade, { anno: 2027, mese: 1 }, 'fino a 35 kW: gennaio o luglio');
  // senza ricevuta: dalla data di immatricolazione, anno dopo anno
  const c = prossimoBollo({ immatricolazione: '2019-06-10', kw: 85, oggi: OGGI });
  assert.equal(c.entro, '2027-05-31');
  assert.equal(c.calcolata, true);
});

test('prescrizione del bollo: fine del terzo anno dopo quello in cui andava pagato', () => {
  assert.equal(prescrizioneBollo(2022), '2025-12-31');
  assert.equal(prescrizioneBollo(2023), '2026-12-31');
  const e = valuta({ arretrato_anno: 2022, oggi: OGGI });
  assert.equal(e.bollo.prescrizione.passata, true);
  assert.match(voce(e.bollo, /Bollo del 2022/).spiegazione, /Una cartella o un avviso da pagare/);
  const f = valuta({ arretrato_anno: 2023, oggi: OGGI });
  assert.equal(f.bollo.prescrizione.passata, false);
  assert.ok(f.scadenze.some((s) => s.data === '2026-12-31' && /Prescrizione/.test(s.titolo)));
});

test('classe CU: Tabella 1 del Regolamento IVASS 58/2026', () => {
  assert.equal(classeCU(9, 0), 8);
  assert.equal(classeCU(1, 0), 1);
  assert.equal(classeCU(9, 1), 11, 'malus: +2');
  assert.equal(classeCU(1, 1), 3);
  assert.equal(classeCU(1, 2), 6);
  assert.equal(classeCU(3, 4), 14);
  assert.equal(classeCU(3, 7), 14, 'quattro o più');
  assert.equal(classeCU(17, 1), 18);
  assert.equal(classeCU(14, 2), 18);
  assert.equal(classeCU(19, 0), null);
});

test('RC auto: legge Bersani, 15 giorni di tolleranza, mancato rinnovo', () => {
  const b = valuta({ nuova_auto: true, classe_familiare: 3, sinistri_familiare: false, oggi: OGGI }).rc;
  assert.equal(b.classe, 3);
  assert.equal(valuta({ nuova_auto: true, classe_familiare: 3, sinistri_familiare: true, oggi: OGGI }).rc.classe, 14);
  assert.equal(valuta({ nuova_auto: true, oggi: OGGI }).rc.voci[0].esito, 'dato');
  const s = valuta({ scadenza_rc: '2027-01-20', oggi: OGGI });
  assert.equal(s.rc.tolleranza, '2027-02-04');
  assert.ok(s.scadenze.some((x) => x.data === '2026-12-21' && /preventivi/.test(x.titolo)));
  assert.ok(s.scadenze.some((x) => x.data === '2027-02-04'));
  const passata = valuta({ scadenza_rc: '2026-11-20', oggi: OGGI });
  assert.equal(voce(passata.rc, /Copertura/).esito, 'no');
  assert.equal(passata.verdetto.tono, 'forse');
  assert.match(voce(valuta({ non_rinnova: true, oggi: OGGI }).rc, /non vuole rinnovare/).spiegazione, /obbligo a contrarre/);
});

test('revisione: dopo 4 anni nel mese di immatricolazione, poi ogni 2; taxi ogni anno; sanzioni se scaduta', () => {
  assert.equal(prossimaRevisione({ immatricolazione: '2024-03-15' }).entro, '2028-03-31');
  assert.equal(prossimaRevisione({ ultima: '2025-03-10' }).entro, '2027-03-31');
  assert.equal(prossimaRevisione({ ultima: '2026-02-10', uso: 'taxi_ncc' }).entro, '2027-02-28');
  const scaduta = valuta({ ultima_revisione: '2024-10-01', oggi: OGGI });
  assert.equal(scaduta.revisione.scaduta, true);
  assert.match(scaduta.revisione.voci[0].spiegazione, /173 euro a 694 euro/);
  assert.equal(scaduta.verdetto.tono, 'no');
  // auto vecchia senza data dell'ultima revisione: serve il dato, non «scaduta»
  const vecchia = valuta({ immatricolazione: '2018-05-01', oggi: OGGI });
  assert.equal(vecchia.revisione.stato, 'dato');
  assert.equal(valuta({ immatricolazione: '2018-05-01', mai_revisionata: true, oggi: OGGI }).revisione.scaduta, true);
});

test('esito completo, testo semplice e fonti', () => {
  const e = valuta({ regione: 'lombardia', kw: 70, euro: '6', alimentazione: 'benzina', immatricolazione: '2021-03-12', mese_bollo: '3', anno_bollo: 2027, intestatario: 'persona', altra_auto: false, ultima_revisione: '2025-03-20', classe_cu: 9, sinistri: 0, scadenza_rc: '2027-02-10', oggi: OGGI });
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /niente da pagare/);
  assert.equal(e.rc.prossima, 8);
  assert.equal(e.revisione.entro, '2027-03-31');
  const t = testo(e);
  assert.match(t, /Esenzione 2027/);
  assert.match(t, /Fonti verificate il 13 dicembre 2026/);
  assert.doesNotMatch(t, /Claude|Anthropic/);
  for (const f of e.fonti) assert.ok(f.url.startsWith('https://'), f.id);
  assert.equal(VERIFICATO, '2026-12-13');
  assert.ok(Object.values(FONTI).every((f) => f.titolo && f.url));
  assert.equal(valuta({ oggi: OGGI }).verdetto.tono, 'neutro');
});

test('Regione dal Comune e riquadro per «Per te»', () => {
  assert.equal(regioneDaComune({ sigla: 'BZ', regione: 'Trentino-Alto Adige' }), 'bolzano');
  assert.equal(regioneDaComune({ sigla: 'TN', regione: 'Trentino-Alto Adige' }), 'trento');
  assert.equal(regioneDaComune({ sigla: 'AO', regione: 'Valle d\'Aosta' }), 'valle_aosta');
  assert.equal(regioneDaComune({ sigla: 'MI', regione: 'Lombardia' }), 'lombardia');
  const r = riquadroPerTe({ istat: '015146', nome: 'Milano', sigla: 'MI', regione: 'Lombardia' }, OGGI);
  assert.equal(r.id, 'auto');
  assert.match(r.titolo, /180,60 euro/);
  assert.equal(r.azioni[0].ancora, 'regione=lombardia');
  assert.match(riquadroPerTe({ sigla: 'GE', regione: 'Liguria' }, OGGI).titolo, /da verificare/);
  assert.equal(riquadroPerTe({ sigla: 'XX', regione: 'Atlantide' }), null);
});

test('dati preparati: 21 territori, tariffe complete e coerenti, fonti con robots', () => {
  const comuni = JSON.parse(readFileSync(new URL('../../per-te/dati/comuni.json', import.meta.url), 'utf8'));
  const regioni = new Set(Object.values(comuni.regioni));
  assert.equal(Object.keys(TERRITORI).length, 21);
  assert.equal(ELENCO_REGIONI.length, 21);
  for (const [sigla, nome] of Object.entries(comuni.regioni)) assert.ok(regioneDaComune({ sigla, regione: nome }), `${sigla} ${nome}`);
  assert.ok(regioni.size >= 20);
  for (const [id, t] of Object.entries(TERRITORI)) {
    if (t.stato !== 'verificato') { assert.equal(t.tariffe, null, id); continue; }
    assert.ok(t.fonte?.startsWith('https://'), id);
    if (t.fasce) continue;
    for (let e = 0; e <= 6; e++) {
      const [a, b] = t.tariffe[e];
      assert.ok(a > 1.5 && a < 4 && b > a && b < 6, `${id} Euro ${e}: ${a}/${b}`);
      if (e > 0) assert.ok(a <= t.tariffe[e - 1][0], `${id}: le classi più nuove non pagano di più`);
    }
  }
  const fonti = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(fonti.verificato_il, VERIFICATO);
  assert.deepEqual(fonti.fonti.map((f) => f.id).sort(), Object.keys(FONTI).sort());
  assert.match(fonti.robots['www.regione.calabria.it'], /VIETATO/);
  assert.equal(Object.keys(fonti.regioni).length, 21);
});

test('domande: id unici, segnaposto realistici sui numeri, nessun dato personale', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE) {
    assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
    if (d.tipo === 'numero') assert.match(d.segnaposto || '', /^es\. \d/, d.id);
  }
  assert.ok(!ids.some((id) => /targa|nome|codice_fiscale|indirizzo|telefono|email|iban/.test(id)));
  assert.equal(daRisposte({ kw: '', storica: 'non_so', regione: 'lazio' }).regione, 'lazio');
  assert.equal(daRisposte({ storica: 'non_so' }).storica, undefined);
});
