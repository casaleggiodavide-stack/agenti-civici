// Fondare un'associazione: forma, soglie, costi, scadenze, responsabilità, documenti, dati dei Comuni.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valutaAssociazione, scegliForma, testo, comuneDa, ufficioRunts, riquadroPerTe, FONTI, VERIFICATO, SOGLIE } from '../src/regole.js';
import { documento, denominazione, TITOLI } from '../src/documento.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import DATI from '../src/dati/comuni.js';

const OGGI = { oggi: '2026-12-13' };
const v = (r, o = {}) => valutaAssociazione(r, { ...OGGI, ...o });
const voce = (e, re) => e.voci.find((x) => re.test(x.titolo));
const costo = (e, re) => e.costi.find((x) => re.test(x.voce));
const scad = (e, id) => e.scadenze.find((x) => x.id === id);
const APS = { scopo: 'cultura', durata: 'stabile', beneficiari: 'tutti', persone: 9, volontari: true, pagati: false, contributi_pubblici: true, cinque_mille: true };
const ODV = { ...APS, scopo: 'volontariato', beneficiari: 'altri', persone: 12 };
const ASD = { scopo: 'sport', persone: 8, volontari: true, affiliazione: 'si', contributi_pubblici: false, cinque_mille: false };

test('senza scopo: serve un dato, nessuna forma', () => {
  const e = v({});
  assert.equal(e.forma, null);
  assert.equal(e.verdetto.tono, 'dato');
  assert.equal(e.voci[0].dato, 'scopo');
  assert.match(testo(e), /serve sapere cosa volete fare/);
});

test('un solo obiettivo, senza sport: comitato, con la responsabilità degli artt. 40-41 c.c.', () => {
  const e = v({ scopo: 'quartiere', durata: 'temporaneo', persone: 5 });
  assert.equal(e.forma, 'comitato');
  assert.equal(e.responsabilita.fonte.id, 'comitato');
  assert.deepEqual(e.documenti, ['verbale', 'codice_fiscale']);
  assert.equal(e.totale, 0, 'registrare l\'atto di un comitato è una scelta: non entra nel totale');
  assert.ok(costo(e, /registro/).facoltativo);
  assert.equal(scegliForma({ scopo: 'sport', durata: 'temporaneo' }).forma, 'asd', 'lo sport resta ASD anche per un torneo');
});

test('niente RUNTS: associazione non riconosciuta, 200 euro di registro più il bollo, modello EAS, art. 38 c.c.', () => {
  const e = v({ scopo: 'scuola', durata: 'stabile', beneficiari: 'soci', persone: 6, volontari: true, contributi_pubblici: false, cinque_mille: false });
  assert.equal(e.forma, 'non_riconosciuta');
  assert.equal(costo(e, /registro/).euro, 200);
  assert.equal(costo(e, /bollo/).euro, 16 * 3 * 2);
  assert.equal(e.totale, 296);
  assert.ok(e.passi.some((p) => /modello EAS/.test(p.titolo)));
  assert.equal(e.responsabilita.fonte.id, 'responsabilita_38');
  assert.deepEqual(e.documenti, ['atto_nr', 'statuto_nr', 'verbale', 'codice_fiscale']);
  // con almeno sette persone si propone anche l'APS
  assert.equal(scegliForma({ scopo: 'cultura', durata: 'stabile', persone: 7, volontari: true, contributi_pubblici: false, cinque_mille: false }).alternative[0].forma, 'aps');
});

test('APS: almeno 7 persone e volontari; forfetario fino a 85.000 euro al 3%', () => {
  const e = v({ ...APS, eventi: true, ricavi: 6000 });
  assert.equal(e.forma, 'aps');
  assert.equal(voce(e, /il minimo è 7/).esito, 'si');
  const f = voce(e, /regime forfetario/);
  assert.equal(f.esito, 'si');
  assert.match(f.spiegazione, /180 euro/);
  assert.equal(costo(e, /registro/).euro, 200);
  assert.equal(voce(v({ ...APS, eventi: true, ricavi: 85001 }), /oltre/).esito, 'forse');
  assert.equal(voce(v({ ...APS, eventi: true, ricavi: 85000 }), /regime forfetario/).esito, 'si');
  assert.ok(e.fonti.some((x) => x.id === 'no_398_ets'));
});

test('ODV: per gli altri, con volontari; niente imposta di registro (art. 82, c. 3)', () => {
  const e = v({ ...ODV, eventi: true, ricavi: 10000 });
  assert.equal(e.forma, 'odv');
  assert.equal(costo(e, /registro/).euro, 0);
  assert.equal(e.totale, 96);
  assert.match(voce(e, /regime forfetario/).spiegazione, /1% .*100 euro/);
  assert.equal(voce(e, /5 per mille/).esito, 'si');
  assert.equal(voce(e, /Convenzioni/).esito, 'si');
});

test('meno di sette persone o senza volontari: sezione «altri enti del Terzo settore»', () => {
  const sei = v({ ...ODV, persone: 6 });
  assert.equal(sei.forma, 'altro_ets');
  assert.equal(voce(sei, /servono almeno 7/).esito, 'no');
  assert.equal(sei.verdetto.tono, 'forse');
  assert.equal(v({ ...APS, persone: 7 }).forma, 'aps', 'sette basta');
  assert.equal(v({ ...APS, volontari: false }).forma, 'altro_ets');
});

test('lavoratori: ODV al massimo metà dei volontari, APS metà dei volontari o 20% dei soci', () => {
  const odv = (lav) => voce(v({ ...ODV, pagati: true, lavoratori: lav, n_volontari: 6 }), /persone? pagat/);
  assert.equal(odv(3).esito, 'si');
  assert.equal(odv(4).esito, 'no');
  // APS con 10 volontari e 30 soci: limite max(5, 6) = 6
  const aps = (lav) => voce(v({ ...APS, persone: 30, pagati: true, lavoratori: lav, n_volontari: 10 }), /persone? pagat/);
  assert.equal(aps(6).esito, 'si');
  assert.equal(aps(7).esito, 'no');
  assert.equal(voce(v({ ...APS, pagati: true }), /Quante persone pagate/).esito, 'dato');
});

test('ASD: affiliazione, legge 398/1991 fino a 400.000 euro al 3%, registro fisso', () => {
  const e = v({ ...ASD, eventi: true, ricavi: 18000 });
  assert.equal(e.forma, 'asd');
  assert.equal(voce(e, /affiliate/).esito, 'si');
  assert.match(voce(e, /legge 398/).spiegazione, /540 euro/);
  assert.equal(voce(v({ ...ASD, eventi: true, ricavi: SOGLIE.l398 + 1 }), /oltre/).esito, 'forse');
  assert.equal(voce(v({ ...ASD, affiliazione: 'no' }), /Senza affiliazione/).esito, 'no');
  assert.equal(costo(e, /registro/).fonte.id, 'asd_registro_imposta');
  assert.ok(e.obblighi.some((o) => /31 gennaio/.test(o.testo)));
  assert.equal(scegliForma({ ...ASD, persone: 9 }).alternative[0].forma, 'aps', 'APS sportiva iscritta ai due registri');
});

test('personalità giuridica: 15.000 euro per il Terzo settore, la Prefettura per gli altri', () => {
  const poco = v({ ...APS, tutela: true, patrimonio: 10000 });
  assert.equal(voce(poco, /ne servono almeno/).esito, 'no');
  assert.equal(poco.responsabilita.fonte.id, 'responsabilita_38');
  const ok = v({ ...APS, tutela: true, patrimonio: 15000 });
  assert.equal(ok.responsabilita.fonte.id, 'personalita_ets');
  assert.equal(costo(ok, /notaio/).euro, null);
  assert.ok(!ok.passi.some((p) => /Registrate atto/.test(p.titolo)), 'con il notaio la registrazione la fa lui');
  const milano = comuneDa(DATI, '015146');
  const nr = v({ scopo: 'cultura', durata: 'stabile', persone: 4, contributi_pubblici: false, cinque_mille: false, tutela: true }, { comune: milano });
  assert.equal(voce(nr, /Prefettura/).esito, 'forse');
  assert.match(nr.riconoscimento.testo, /Prefettura di Milano/);
});

test('scadenze dalla data dell\'assemblea: 30 giorni per registrare, 60 per l\'EAS, 180 dal 31/12 per il rendiconto', () => {
  const nr = v({ scopo: 'scuola', durata: 'stabile', persone: 6, contributi_pubblici: false, cinque_mille: false, data_costituzione: '2026-12-20' });
  assert.equal(scad(nr, 'registrazione').data, '2027-01-19');
  assert.equal(scad(nr, 'eas').data, '2027-02-18');
  const aps = v({ ...APS, data_costituzione: '2026-12-20' });
  assert.equal(scad(aps, 'bilancio').data, '2027-06-29');
  assert.equal(scad(aps, 'cinque_mille').data, '2027-04-10');
  assert.equal(scad(aps, 'eas'), undefined, 'gli enti del Terzo settore non mandano l\'EAS');
  const tardi = v({ ...APS, data_costituzione: '2026-10-01' });
  assert.ok(scad(tardi, 'registrazione').scaduta);
  assert.ok(tardi.avvisi.some((a) => /ravvedimento/.test(a)));
  assert.ok(v(APS).voci.some((x) => x.dato === 'data_costituzione'));
});

test('il nome: la sigla ODV, APS o «sportiva dilettantistica» deve esserci', () => {
  assert.equal(voce(v({ ...APS, nome_associazione: 'Note di quartiere' }), /Nel nome manca/).esito, 'forse');
  assert.equal(voce(v({ ...APS, nome_associazione: 'Note di quartiere APS' }), /Nel nome manca/), undefined);
  assert.equal(denominazione({ nome_associazione: 'Spesa sospesa' }, 'odv'), 'Spesa sospesa ODV');
  assert.equal(denominazione({ nome_associazione: 'Volley Borgo' }, 'asd'), 'Volley Borgo associazione sportiva dilettantistica');
});

test('uffici: RUNTS della Regione o della Provincia autonoma; Comune dai dati; riquadro per «Per te»', () => {
  assert.equal(ufficioRunts('Trentino-Alto Adige', 'TN'), 'ufficio del RUNTS della Provincia autonoma di Trento');
  assert.equal(ufficioRunts('Trentino-Alto Adige', 'BZ'), 'ufficio del RUNTS della Provincia autonoma di Bolzano');
  assert.equal(ufficioRunts('Puglia', 'LE'), 'ufficio regionale del RUNTS della Regione Puglia');
  const c = comuneDa(DATI, '075035');
  assert.equal(c.nome, 'Lecce');
  assert.equal(c.prefettura.nome, 'Prefettura di Lecce');
  assert.equal(c.runts, null);
  assert.match(c.runts_motivo, /robots\.txt/);
  const e = v(APS, { comune: c });
  assert.equal(e.territorio.enti, null, 'senza dati RUNTS: serve un dato');
  assert.ok(e.passi.some((p) => /Regione Puglia/.test(p.testo)));
  const q = riquadroPerTe(c);
  assert.equal(q.azioni[0].ancora, 'istat=075035');
  assert.match(q.testo, /Regione Puglia/);
  assert.equal(riquadroPerTe({ nome: 'X' }), null);
  assert.equal(comuneDa(DATI, '999999'), null);
});

test('documenti: campi tra parentesi quadre, clausole della forma, niente dati personali inventati', () => {
  const r = { ...ODV, nome_associazione: 'Spesa sospesa', comune: 'Padova', sigla: 'PD', data_costituzione: '2026-12-20', quote: true, quota_importo: 10 };
  const st = documento('statuto_ets', r, 'odv');
  assert.match(st, /Spesa sospesa ODV/);
  assert.match(st, /cinquanta per cento dei volontari/);
  assert.match(st, /Fondazione Italia Sociale/);
  assert.match(st, /\[nome e cognome\]|\[firma\]/);
  const atto = documento('atto_ets', r, 'odv');
  assert.match(atto, /20 dicembre 2026/);
  assert.match(atto, /Organizzazioni di volontariato/);
  assert.equal((atto.match(/\[nome e cognome\]<\/span>, nato/g) || []).length, 12, 'una riga per ogni fondatore');
  const asd = documento('statuto_nr', { scopo: 'sport' }, 'asd');
  assert.match(asd, /fini sportivi/);
  assert.match(asd, /\[sport praticato\]/);
  const nr = documento('statuto_nr', {}, 'non_riconosciuta');
  assert.match(nr, /non può essere temporaneo/);
  assert.match(nr, /non si rivaluta/);
  assert.match(documento('codice_fiscale', {}, 'comitato'), /AA5\/6/);
  assert.match(documento('verbale', { persone: 5 }, 'comitato'), /gestisce i fondi/);
  for (const k of Object.keys(TITOLI)) assert.ok(documento(k, {}, k.endsWith('ets') ? 'aps' : 'non_riconosciuta').length > 200, k);
});

test('fonti: verificate il 13/12/2026, ogni voce dell\'esito ha una norma con indirizzo https', () => {
  assert.equal(VERIFICATO, '2026-12-13');
  for (const [id, f] of Object.entries(FONTI)) assert.ok(f.url.startsWith('https://') && f.titolo && f.testo, id);
  for (const r of [APS, ODV, ASD, { scopo: 'quartiere', durata: 'temporaneo' }, { ...APS, tutela: true, patrimonio: 20000 }]) {
    const e = v({ ...r, eventi: true, ricavi: 5000, data_costituzione: '2026-12-20' });
    for (const x of [...e.voci, ...e.passi, ...e.costi, ...e.obblighi, ...e.fiscale, ...e.scadenze]) if (x.fonte !== undefined) assert.ok(x.fonte?.url, JSON.stringify(x).slice(0, 80));
    assert.ok(new Set(e.fonti.map((f) => f.url)).size === e.fonti.length, 'fonti senza doppioni');
    const t = testo(e);
    assert.match(t, /Forma adatta/);
    assert.match(t, /non una consulenza/);
  }
  assert.ok(FONTI.tuir_148.dal_2027.url.includes('2026-06-19;117~art157'));
});

test('domande: id unici, segnaposto realistici nei numeri, sezione del Comune sempre visibile', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE.filter((x) => ['numero', 'euro'].includes(x.tipo))) assert.match(d.segnaposto || '', /^es\. \d/, d.id);
  assert.ok(SEZIONI.find((s) => s.id === 'dove').sempre);
  for (const d of DOMANDE) assert.ok(SEZIONI.some((s) => s.id === d.sezione), d.id);
});

test('dati preparati: tutti i Comuni con codice ISTAT, Regione e (quasi sempre) Prefettura', () => {
  assert.ok(DATI.comuni.length > 7800, `${DATI.comuni.length} Comuni`);
  for (const [istat, nome, sigla] of DATI.comuni) {
    assert.match(istat, /^\d{6}$/);
    assert.ok(nome && DATI.regioni[sigla], `${istat} ${nome} ${sigla}`);
  }
  const conPref = DATI.comuni.filter((c) => DATI.prefetture[c[2]]).length;
  assert.ok(conPref / DATI.comuni.length > 0.95, `Prefettura per ${conPref}`);
  assert.equal(DATI.runts, null);
  assert.match(DATI.runts_motivo, /servizi\.lavoro\.gov\.it/);
  assert.ok(DATI.fonti.comuni && DATI.fonti.prefetture);
});
