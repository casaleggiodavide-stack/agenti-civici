import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  cambioResidenza, testo, riquadroPerTe, cercaComune, comuneDaRiga, ufficioAnagrafe, tipoDi,
  piuLavorativi, piuMesi, annoDal, imuDalMese, FONTI, VERIFICATO,
} from '../src/regole.js';
import { lettera, lista } from '../src/documento.js';
import DATI from '../src/dati/fonti.js';

const OGGI = '2026-12-13';
const comuni = JSON.parse(readFileSync(new URL('../dati/comuni.json', import.meta.url), 'utf8'));
const C = (istat) => comuneDaRiga(comuni.comuni.find((r) => r[0] === istat));
const BOLOGNA = C('037006'), ROMA = C('058091'), MODENA = C('036023'), TORINO = C('001272');
const voce = (e, id) => e.gruppi.flatMap((g) => g.voci).find((v) => v.id === id);
const scad = (e, id) => e.scadenze.find((s) => s.id === id);

test('fonti: verificate a dicembre 2026, ogni regola con norma https e testo', () => {
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, f] of Object.entries(FONTI)) {
    assert.ok(f.url.startsWith('https://'), id);
    assert.ok(f.titolo && f.testo, id);
  }
  assert.equal(DATI.regole.termine20.giorni, 20);
  assert.equal(DATI.regole.silenzio45.giorni, 45);
  assert.equal(DATI.regole.tari.giorni, 90);
  assert.ok(DATI.avvertenze.some((a) => /1° gennaio 2027/.test(a)));
});

test('dati: tutti i Comuni, con PEC e codici ISTAT validi; Roma con la PEC dell\'anagrafe', () => {
  assert.ok(comuni.comuni.length > 7800, `${comuni.comuni.length}`);
  assert.ok(comuni.comuni.every((r) => /^\d{6}$/.test(r[0]) && r[1] && /^[A-Z]{2}$/.test(r[2])));
  const conPec = comuni.comuni.filter((r) => r[4]).length;
  assert.ok(conPec / comuni.comuni.length > 0.98);
  assert.equal(ROMA.pec_anagrafe, 'protocollo.anagrafe@pec.comune.roma.it');
  assert.equal(ufficioAnagrafe(ROMA).tipo, 'anagrafe');
  assert.equal(ufficioAnagrafe(BOLOGNA).tipo, 'comune');
  // nessuna PEC del sindaco o della segreteria spacciata per anagrafe
  assert.ok(comuni.comuni.every((r) => !r[6] || !/sindac|segreteri/.test(r[6].split('@')[0])));
});

test('ricerca del Comune: per nome e con la sigla della provincia', () => {
  assert.equal(cercaComune(comuni.comuni, 'roma')[0].istat, '058091');
  assert.equal(cercaComune(comuni.comuni, 'castro le')[0].sigla, 'LE');
  assert.deepEqual(cercaComune(comuni.comuni, ''), []);
});

test('date: 2 giorni lavorativi saltano sabato, domenica e festivi; mesi a fine mese', () => {
  assert.equal(piuLavorativi('2026-12-04', 2), '2026-12-09'); // ven → lun 7, mar 8 festivo → mer 9
  assert.equal(piuLavorativi('2026-12-23', 2), '2026-12-28'); // 24 gio, 25 e 26 festivi, 27 dom → 28
  assert.equal(piuMesi('2026-01-31', 1), '2026-02-28');
  assert.equal(annoDal('2027-01-01'), 2027);
  assert.equal(annoDal('2026-12-31'), 2027);
  assert.equal(annoDal('2027-02-20'), 2028);
});

test('dichiarazione entro 20 giorni: in tempo, poi in ritardo con la sanzione ridotta fino a 90 giorni', () => {
  const r = { tipo: 'altro_comune', data_trasloco: '2026-12-02', partenza: BOLOGNA, arrivo: ROMA };
  const e = cambioResidenza(r, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(scad(e, 'dichiarazione').data, '2026-12-22');
  assert.match(voce(e, 'come').testo, /protocollo\.anagrafe@pec\.comune\.roma\.it/);
  const tardi = cambioResidenza({ ...r, data_trasloco: '2026-11-01' }, { oggi: OGGI });
  assert.equal(tardi.verdetto.tono, 'no');
  assert.match(voce(tardi, 'termine').testo, /10 euro/);
  const moltoTardi = cambioResidenza({ ...r, data_trasloco: '2026-06-01' }, { oggi: OGGI });
  assert.match(voce(moltoTardi, 'termine').testo, /da 100 a 500 euro/);
});

test('dichiarazione fatta: registrazione in 2 giorni lavorativi e silenzio-assenso a 45 giorni', () => {
  const e = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-11-10', partenza: BOLOGNA, arrivo: ROMA, dichiarata: true, data_dichiarazione: '2026-11-20', esito: 'vigili' }, { oggi: OGGI });
  assert.match(voce(e, 'fatta').testo, /24 novembre 2026/);
  assert.equal(scad(e, 'silenzio').data, '2027-01-04');
  assert.match(voce(e, 'silenzio').testo, /già passati/);
  const passato = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-09-01', partenza: BOLOGNA, arrivo: ROMA, dichiarata: true, data_dichiarazione: '2026-09-10' }, { oggi: OGGI });
  assert.equal(voce(passato, 'silenzio').esito, 'si');
  assert.equal(scad(passato, 'silenzio'), undefined);
  const preavviso = cambioResidenza({ tipo: 'stesso_comune', data_trasloco: '2026-11-10', arrivo: TORINO, dichiarata: true, data_dichiarazione: '2026-11-12', esito: 'preavviso' }, { oggi: OGGI });
  assert.equal(preavviso.verdetto.tono, 'no');
  assert.match(voce(preavviso, 'preavviso').titolo, /10 giorni/);
});

test('chi lo sa da solo: Comune di partenza, Agenzia delle Entrate, Motorizzazione solo con l\'auto, tessera elettorale solo se cambi Comune', () => {
  const fuori = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-12-02', partenza: BOLOGNA, arrivo: ROMA, auto: true }, { oggi: OGGI });
  const soli = fuori.gruppi.find((g) => g.id === 'soli').voci.map((v) => v.id);
  assert.deepEqual(soli, ['cancellazione', 'entrate', 'motorizzazione', 'tessera']);
  const stesso = cambioResidenza({ tipo: 'stesso_comune', data_trasloco: '2026-12-02', arrivo: TORINO }, { oggi: OGGI });
  assert.deepEqual(stesso.gruppi.find((g) => g.id === 'soli').voci.map((v) => v.id), ['entrate']);
});

test('TARI: 90 giorni per la casa nuova e per lasciare la vecchia; con una famiglia che ci abita già, la variazione è di chi paga', () => {
  const e = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-12-02', partenza: BOLOGNA, arrivo: ROMA, casa: 'affitto', vecchia: 'affitto' }, { oggi: OGGI });
  assert.equal(scad(e, 'tari_nuova').data, '2027-03-02');
  assert.equal(scad(e, 'tari_vecchia').data, '2027-03-02');
  assert.match(voce(e, 'tari_vecchia').testo, /Comune di Bologna/);
  const fam = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-12-02', partenza: BOLOGNA, arrivo: ROMA, casa: 'famiglia', vecchia: 'altri' }, { oggi: OGGI });
  assert.equal(voce(fam, 'tari_nuova').esito, 'forse');
  assert.equal(scad(fam, 'tari_nuova'), undefined);
  assert.equal(voce(fam, 'tari_vecchia'), undefined);
});

test('IMU della casa che tieni: il mese del trasloco conta se ci hai abitato più di metà dei giorni', () => {
  assert.deepEqual(imuDalMese('2026-12-02'), { anno: 2026, mese: 12, rata: '2026-12-16', semestre: 'saldo' });
  assert.deepEqual(imuDalMese('2026-12-20'), { anno: 2027, mese: 1, rata: '2027-06-16', semestre: 'acconto' });
  assert.deepEqual(imuDalMese('2027-03-10'), { anno: 2027, mese: 3, rata: '2027-06-16', semestre: 'acconto' });
  assert.deepEqual(imuDalMese('2027-06-17'), { anno: 2027, mese: 7, rata: '2027-12-16', semestre: 'saldo' });
  const e = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-12-20', partenza: BOLOGNA, arrivo: ROMA, vecchia: 'mia_tengo' }, { oggi: OGGI });
  assert.match(voce(e, 'imu_vecchia').titolo, /gennaio 2027/);
  assert.equal(scad(e, 'imu').data, '2027-06-16');
  assert.match(voce(e, 'imu_vecchia').link.ancora, /037006/);
});

test('mutuo e prima casa: un anno per abitarci, 18 mesi per la residenza; la detrazione sulla casa lasciata finisce, salvo lavoro', () => {
  const base = { tipo: 'altro_comune', partenza: BOLOGNA, arrivo: ROMA, casa: 'proprieta', mutuo_nuova: true, prima_casa: true, data_acquisto: '2025-10-09' };
  const ok = cambioResidenza({ ...base, data_trasloco: '2026-10-01' }, { oggi: OGGI });
  assert.equal(voce(ok, 'mutuo_nuova').esito, 'si');
  assert.match(voce(ok, 'prima_casa').titolo, /9 aprile 2027/);
  const tardi = cambioResidenza({ ...base, data_trasloco: '2026-11-01' }, { oggi: OGGI });
  assert.equal(voce(tardi, 'mutuo_nuova').esito, 'no');
  const vecchia = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-12-02', partenza: BOLOGNA, arrivo: ROMA, vecchia: 'mia_tengo', mutuo_vecchia: true }, { oggi: OGGI });
  assert.match(voce(vecchia, 'mutuo_vecchia').titolo, /fino al 2026/);
  const lavoro = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-12-02', partenza: BOLOGNA, arrivo: ROMA, vecchia: 'mia_tengo', mutuo_vecchia: true, per_lavoro: true }, { oggi: OGGI });
  assert.equal(voce(lavoro, 'mutuo_vecchia').esito, 'si');
});

test('addizionali: al nuovo Comune dal 1° gennaio dopo i 60 giorni; la Regione solo se cambia', () => {
  const dic = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-10-01', partenza: BOLOGNA, arrivo: ROMA, dichiarata: true, data_dichiarazione: '2026-10-15' }, { oggi: OGGI });
  assert.match(voce(dic, 'addizionali').titolo, /comunale e regionale: al nuovo Comune dal 2027/); // 15/10 + 60 = 14/12/2026
  const tardi = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-11-01', partenza: BOLOGNA, arrivo: ROMA, dichiarata: true, data_dichiarazione: '2026-11-05' }, { oggi: OGGI });
  assert.match(voce(tardi, 'addizionali').titolo, /dal 2028/); // 5/11 + 60 = 4/1/2027
  const regione = cambioResidenza({ tipo: 'altro_comune', data_trasloco: '2026-10-01', partenza: BOLOGNA, arrivo: MODENA }, { oggi: OGGI });
  assert.doesNotMatch(voce(regione, 'addizionali').titolo, /regionale/);
  assert.equal(voce(cambioResidenza({ tipo: 'stesso_comune', data_trasloco: '2026-10-01', arrivo: TORINO }, { oggi: OGGI }), 'addizionali'), undefined);
});

test('medico: nuova scelta se cambi Regione, da controllare nella stessa Regione, si tiene nello stesso Comune', () => {
  const r = { data_trasloco: '2026-12-02', medico: true };
  assert.equal(voce(cambioResidenza({ ...r, tipo: 'altro_comune', partenza: BOLOGNA, arrivo: ROMA }, { oggi: OGGI }), 'medico').esito, 'si');
  assert.equal(voce(cambioResidenza({ ...r, tipo: 'altro_comune', partenza: BOLOGNA, arrivo: MODENA }, { oggi: OGGI }), 'medico').esito, 'forse');
  assert.equal(voce(cambioResidenza({ ...r, tipo: 'stesso_comune', arrivo: TORINO }, { oggi: OGGI }), 'medico').esito, 'info');
  assert.match(voce(cambioResidenza({ ...r, figli_minori: true, tipo: 'altro_comune', partenza: BOLOGNA, arrivo: ROMA }, { oggi: OGGI }), 'medico').titolo, /pediatra/);
});

test('serve un dato: senza data o senza Comuni l\'esito non inventa', () => {
  const e = cambioResidenza({}, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'neutro');
  assert.deepEqual(e.serve.map((s) => s.dato), ['tipo', 'data_trasloco', 'arrivo']);
  assert.equal(e.scadenze.length, 0);
  assert.equal(tipoDi({ partenza: TORINO, arrivo: TORINO }), 'stesso_comune');
  assert.equal(voce(cambioResidenza({ tipo: 'altro_comune', arrivo: ROMA }, { oggi: OGGI }), 'termine').esito, 'dato');
});

test('testo, lettera, lista e riquadro per «Per te»', () => {
  const r = { tipo: 'altro_comune', data_trasloco: '2026-12-02', partenza: BOLOGNA, arrivo: ROMA, casa: 'affitto', nome: 'Anna Bianchi', indirizzo: 'via Garibaldi 3, 00153 Roma' };
  const e = cambioResidenza(r, { oggi: OGGI });
  const t = testo(e);
  assert.match(t, /22 dicembre 2026/);
  assert.match(t, /normattiva\.it/);
  assert.doesNotMatch(t, /Claude|Anthropic/);
  const l = lettera(r, e);
  assert.match(l, /Anna Bianchi/);
  assert.match(l, /campo-vuoto/); // il destinatario manca
  assert.match(lista(e), /☐/);
  const q = riquadroPerTe(ROMA);
  assert.equal(q.azioni[0].ancora, 'istat=058091');
  assert.match(q.testo, /protocollo\.anagrafe@pec\.comune\.roma\.it/);
  assert.equal(riquadroPerTe(null), null);
});
