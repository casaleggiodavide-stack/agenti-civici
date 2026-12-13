import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  valutaSoggiorno, costoPermesso, redditoRicongiungimento, redditoCittadinanza, anniCittadinanza,
  terminePratica, giorniLavorativi, aggiungiMesi, testo, riquadroPerTe, FONTI, IMPORTI, VERIFICATO, PREFETTURE,
} from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';
import { lettera, destinatario } from '../src/documento.js';
import DATI from '../src/dati/fonti.js';
import { iso } from '../src/comune/date.js';

const OGGI = '2026-12-13';
const v = (r) => valutaSoggiorno(r, { oggi: OGGI });
const scad = (e, id) => e.scadenze.find((s) => s.id === id);

test('dati: fonti verificate, importi coerenti, ogni regola con norma e URL https', () => {
  assert.equal(VERIFICATO, '2026-12-13');
  assert.equal(IMPORTI.assegno_sociale_2026, 7101.12);
  assert.ok(Math.abs(IMPORTI.assegno_sociale_mese_2026 * 13 - IMPORTI.assegno_sociale_2026) < 0.01);
  for (const [id, f] of Object.entries(FONTI)) {
    assert.ok(f.titolo && f.testo, id);
    assert.match(f.url, /^https:\/\//, id);
  }
  assert.equal(DATI.regole.rinnovo_termine.giorni, 90, 'testo dell\'art. 5, comma 4, in vigore dal 4/6/2026');
  assert.equal(DATI.regole.ricong_nulla_osta.giorni, 150, 'art. 29, comma 8, in vigore dal 4/10/2025');
  assert.ok(PREFETTURE.length >= 100 && PREFETTURE.every((p) => p.sigla && p.pec.includes('@')));
});

test('costi del kit postale: 116,46 € fino a un anno, 126,46 € fino a due, 176,46 € per il permesso UE', () => {
  assert.equal(costoPermesso({ motivo: 'lavoro_sub', durata: 'fino1', eta: 30 }).totale, 116.46);
  assert.equal(costoPermesso({ motivo: 'famiglia', durata: 'fino2', eta: 30 }).totale, 126.46);
  assert.equal(costoPermesso({ lungo: true }).totale, 176.46);
  assert.equal(costoPermesso({ motivo: 'spec', durata: 'fino2', eta: 40 }).totale, 176.46);
  // minori e protezione internazionale: niente contributo
  assert.equal(costoPermesso({ motivo: 'famiglia', durata: 'fino2', eta: 15 }).totale, 76.46);
  assert.equal(costoPermesso({ motivo: 'protezione_int', durata: 'oltre2', eta: 30 }).totale, 76.46);
  // oltre due anni: la tabella non lo dice, serve un dato
  const oltre = costoPermesso({ motivo: 'lavoro_sub', durata: 'oltre2', eta: 30 });
  assert.ok(oltre.manca && oltre.totale === 76.46);
});

test('rinnovo: 90 giorni prima della scadenza e limite di 60 giorni dopo', () => {
  const e = v({ origine: 'extra_ue', titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino2', scadenza: '2027-04-02' });
  assert.equal(scad(e, 'rinnovo').data, '2027-01-02');
  assert.equal(scad(e, 'limite60').data, '2027-06-01');
  assert.equal(e.rinnovo.tono, 'si');
  assert.match(e.rinnovo.titolo, /2 gennaio 2027/);
  // dentro i 90 giorni: subito
  assert.equal(v({ origine: 'extra_ue', titolo: 'permesso', scadenza: '2027-02-10' }).rinnovo.tono, 'forse');
  // scaduto da 25 giorni: ancora entro i 60
  const s = v({ origine: 'extra_ue', titolo: 'permesso', scadenza: '2026-11-18' });
  assert.equal(s.rinnovo.tono, 'no');
  assert.match(s.rinnovo.titolo, /17 gennaio 2027/);
  // scaduto da più di 60 giorni
  assert.match(v({ origine: 'extra_ue', titolo: 'permesso', scadenza: '2026-09-01' }).rinnovo.titolo, /più di 60 giorni/);
  // senza data: serve un dato
  assert.equal(v({ origine: 'extra_ue', titolo: 'permesso' }).rinnovo.tono, 'dato');
});

test('primo permesso: otto giorni lavorativi dall\'ingresso, festivi esclusi', () => {
  // ingresso venerdì 18 dicembre 2026: 21-24, 28-31 dicembre (25 e 26 festivi, sabati e domeniche esclusi)
  assert.equal(iso(giorniLavorativi('2026-12-18', 8)), '2026-12-31');
  const e = v({ origine: 'extra_ue', titolo: 'nessuno', data_ingresso: '2026-12-10', motivo: 'lavoro_sub', durata: 'fino2' });
  assert.equal(scad(e, 'primo').data, '2026-12-22');
});

test('ricevuta: termine di 90 giorni per la Questura, restare e lavorare, sollecito dopo il termine', () => {
  const e = v({ origine: 'extra_ue', titolo: 'ricevuta', motivo: 'famiglia', data_ricevuta: '2026-08-01', pratica: 'rinnovo', provincia: 'RM' });
  assert.equal(scad(e, 'termine_questura').data, '2026-10-30');
  assert.ok(e.ricevuta.some((x) => x.titolo === 'Restare e lavorare' && /9-bis/.test(x.fonte.titolo)));
  assert.equal(e.pratica.stato, 'scaduto');
  assert.deepEqual(e.lettere, ['sollecito', 'accesso']);
  assert.equal(e.pratica.ufficio, 'questura');
  assert.equal(destinatario({ pratica: 'rinnovo', provincia: 'RM' }).nome, 'Questura di Roma – Ufficio immigrazione');
});

test('permesso UE di lungo periodo: cinque anni, assegno sociale, test A2, esclusioni', () => {
  const ok = v({ origine: 'extra_ue', titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino2', inizio_permesso: '2021-06-01', assenze: false, reddito: 7101.12, italiano: 'a2' });
  assert.equal(ok.lungo.stato, 'si');
  assert.equal(ok.lungo.quando, '2026-06-01');
  assert.equal(ok.lungo.costi.totale, 176.46);
  const poco = v({ origine: 'extra_ue', titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino2', inizio_permesso: '2021-06-01', reddito: 7101.11, italiano: 'a2' });
  assert.equal(poco.lungo.requisiti.find((x) => x.titolo === 'Reddito').esito, 'no');
  const giovane = v({ origine: 'extra_ue', titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino2', inizio_permesso: '2023-02-28' });
  assert.equal(giovane.lungo.quando, '2028-02-28');
  assert.ok(scad(giovane, 'lungo'));
  const studio = v({ origine: 'extra_ue', titolo: 'permesso', motivo: 'studio', durata: 'fino1', inizio_permesso: '2018-01-01' });
  assert.equal(studio.lungo.stato, 'no');
  // protezione internazionale: niente test di italiano
  const prot = v({ origine: 'extra_ue', titolo: 'permesso', motivo: 'protezione_int', durata: 'oltre2', inizio_permesso: '2020-01-01', reddito: 9000 });
  assert.equal(prot.lungo.requisiti.find((x) => /italiano/.test(x.titolo)).esito, 'si');
});

test('ricongiungimento: assegno sociale più metà per familiare, doppio con due figli sotto i 14 anni', () => {
  assert.equal(redditoRicongiungimento(1), 10651.68);
  assert.equal(redditoRicongiungimento(2), 14202.24);
  assert.equal(redditoRicongiungimento(3), 17752.8);
  assert.equal(redditoRicongiungimento(1, 0), 10651.68);
  // due figli sotto i 14: almeno il doppio (14.202,24), qui coincide con la regola base per 2
  assert.equal(redditoRicongiungimento(2, 2), 14202.24);
  // un solo familiare sotto i 14: niente doppio
  assert.equal(redditoRicongiungimento(1, 1), 10651.68);
  const e = v({ origine: 'extra_ue', titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino2', inizio_permesso: '2025-06-01', ricongiungere: 3, ricong_sotto14: 2, ricong_adulti: true, reddito: 17000, alloggio: 'si' });
  const due = e.ricongiungimento.requisiti.find((x) => /Due anni/.test(x.titolo));
  assert.equal(due.esito, 'no');
  assert.equal(scad(e, 'ricong_due').data, '2027-06-01');
  assert.equal(e.ricongiungimento.requisiti.find((x) => x.titolo === 'Reddito').esito, 'no');
  // rifugiato: niente reddito e alloggio
  const rif = v({ origine: 'rifugiato', titolo: 'permesso', motivo: 'protezione_int', durata: 'oltre2', ricongiungere: 2, ricong_adulti: true });
  assert.equal(rif.ricongiungimento.minimo, null);
  assert.equal(rif.ricongiungimento.stato, 'si');
});

test('cittadinanza per residenza: 10, 4, 5, 3 e 2 anni secondo il caso', () => {
  assert.equal(anniCittadinanza({ origine: 'extra_ue' }).anni, 10);
  assert.equal(anniCittadinanza({ origine: 'ue' }).anni, 4);
  assert.equal(anniCittadinanza({ origine: 'apolide' }).anni, 5);
  assert.equal(anniCittadinanza({ origine: 'rifugiato' }).anni, 5);
  assert.equal(anniCittadinanza({ origine: 'extra_ue', nato_italia: true }).anni, 3);
  assert.equal(anniCittadinanza({ origine: 'extra_ue', nato_italia: true, discendente: true }).anni, 2);
  const e = v({ origine: 'extra_ue', titolo: 'lungo', inizio_residenza: '2017-02-15', reddito: 20000, coniuge_carico: true, figli_carico: 2 });
  const c = e.cittadinanza.find((x) => x.id === 'residenza');
  assert.equal(c.quando, '2027-02-15');
  assert.equal(scad(e, 'citt_residenza').data, '2027-02-15');
  assert.equal(c.requisiti.find((x) => /B1/.test(x.titolo)).esito, 'si', 'con il permesso UE non serve il certificato');
  assert.equal(c.costi.totale, 266);
});

test('reddito per la cittadinanza: parametro delle Prefetture', () => {
  assert.equal(redditoCittadinanza({}), 8263.31);
  assert.equal(redditoCittadinanza({ coniuge: true }), 11362.05);
  assert.equal(redditoCittadinanza({ coniuge: true, figli: 2 }), 12394.97);
  const e = v({ origine: 'extra_ue', inizio_residenza: '2010-01-01', reddito: 8000, italiano: 'b1' });
  assert.equal(e.cittadinanza[0].requisiti.find((x) => /Reddito/.test(x.titolo)).esito, 'forse');
});

test('cittadinanza per matrimonio: due anni dopo il matrimonio, uno con figli, dal giuramento del coniuge', () => {
  const e = v({ origine: 'extra_ue', titolo: 'permesso', sposato_italiano: true, data_matrimonio: '2025-03-10', inizio_residenza: '2020-01-01', figli_coppia: false, italiano: 'b1' });
  assert.equal(e.cittadinanza.find((x) => x.id === 'matrimonio').quando, '2027-03-10');
  const f = v({ origine: 'extra_ue', sposato_italiano: true, data_matrimonio: '2025-03-10', inizio_residenza: '2020-01-01', figli_coppia: true, italiano: 'b1' });
  assert.equal(f.cittadinanza.find((x) => x.id === 'matrimonio').quando, '2026-03-10');
  assert.equal(f.cittadinanza.find((x) => x.id === 'matrimonio').stato, 'si');
  // la residenza in Italia arriva dopo il matrimonio: si conta da lì
  const r = v({ origine: 'extra_ue', sposato_italiano: true, data_matrimonio: '2024-05-01', inizio_residenza: '2025-09-01' });
  assert.equal(r.cittadinanza.find((x) => x.id === 'matrimonio').quando, '2027-09-01');
  // coniuge diventato italiano dopo: dal giuramento
  const g = v({ origine: 'extra_ue', sposato_italiano: true, data_matrimonio: '2020-05-01', inizio_residenza: '2019-01-01', coniuge_naturalizzato: true, data_giuramento_coniuge: '2026-02-29'.replace('29', '28') });
  assert.equal(g.cittadinanza.find((x) => x.id === 'matrimonio').quando, '2028-02-28');
});

test('tempi della cittadinanza: 24 mesi (fino a 36) dal 20/12/2020, 48 prima; giuramento in sei mesi', () => {
  const t = terminePratica('cittadinanza_residenza', '2024-03-31');
  assert.equal(t.data, '2026-03-31');
  assert.equal(t.massimo, '2027-03-31');
  assert.equal(terminePratica('cittadinanza_matrimonio', '2020-12-19').data, '2024-12-19');
  assert.equal(terminePratica('ricongiungimento', '2025-10-04').data, iso(new Date(Date.UTC(2026, 2, 3, 12))));
  assert.equal(terminePratica('ricongiungimento', '2025-10-03').data, '2026-01-01', 'domande prima del 4/10/2025: 90 giorni');
  assert.equal(terminePratica('lungo', '2026-12-01').data, '2027-03-01');
  const e = v({ origine: 'extra_ue', pratica: 'cittadinanza_residenza', data_domanda: '2024-01-15', data_notifica_decreto: '2026-08-31' });
  assert.equal(scad(e, 'giuramento').data, '2027-02-28');
  assert.equal(e.pratica.stato, 'scaduto');
  assert.equal(scad(e, 'tar').data, '2027-01-15');
  assert.equal(aggiungiMesi('2024-08-31', 6).toISOString().slice(0, 10), '2025-02-28');
});

test('nato in Italia: dichiarazione entro un anno dai 18 anni', () => {
  const e = v({ origine: 'extra_ue', nato_italia: true, data_18: '2026-05-20', sempre_in_italia: true });
  const c = e.cittadinanza.find((x) => x.id === 'nato_18');
  assert.equal(c.stato, 'si');
  assert.equal(scad(e, 'nato_18').data, '2027-05-20');
  const passato = v({ origine: 'extra_ue', nato_italia: true, data_18: '2025-01-10', sempre_in_italia: true });
  assert.equal(passato.cittadinanza.find((x) => x.id === 'nato_18').stato, 'no');
});

test('cittadino UE: niente permesso, cittadinanza dopo 4 anni', () => {
  const e = v({ origine: 'ue', inizio_residenza: '2022-12-14', reddito: 15000, italiano: 'b1' });
  assert.match(e.verdetto.titolo, /non ti serve il permesso/);
  assert.equal(e.rinnovo, null);
  assert.equal(e.lungo, null);
  assert.equal(e.cittadinanza[0].quando, '2026-12-14');
  assert.ok(e.fonti.some((f) => /30\/2007/.test(f.titolo)));
});

test('lettere: sollecito alla Prefettura con la PEC, accesso agli atti; nessun nome del sito', () => {
  const r = { origine: 'extra_ue', pratica: 'cittadinanza_residenza', data_domanda: '2023-05-02', provincia: 'MI', nome: 'Amina Test', riferimento: 'K10/C/123' };
  const e = v(r);
  const s = lettera('sollecito', r, e);
  assert.match(s, /Prefettura di Milano/);
  assert.match(s, /@pec\.interno\.it/);
  assert.match(s, /9-ter della legge 91\/1992/);
  assert.match(s, /2 maggio 2025/);
  const a = lettera('accesso', r, e);
  assert.match(a, /artt\. 22 e seguenti della legge 241\/1990/);
  assert.ok(!/polpo|civico/i.test(s + a));
  assert.match(lettera('sollecito', {}, null), /campo-vuoto/);
});

test('testo e riquadro per «Per te»', () => {
  const t = testo(v({ origine: 'extra_ue', titolo: 'permesso', motivo: 'lavoro_sub', durata: 'fino1', scadenza: '2027-05-01', inizio_residenza: '2018-01-01', ricongiungere: 1, reddito: 12000, alloggio: 'si', italiano: 'a2' }));
  assert.match(t, /Chiedi il rinnovo entro il 31 gennaio 2027/);
  assert.match(t, /116,46\s€/);
  assert.match(t, /10\.651,68\s€/);
  assert.match(t, /Fonti verificate il 13 dicembre 2026/);
  assert.ok(!/claude|anthropic/i.test(t));
  const q = riquadroPerTe('to');
  assert.equal(q.titolo, 'Prefettura di Torino');
  assert.equal(q.azioni[0].ancora, 'provincia=TO');
  assert.equal(riquadroPerTe('XX'), null);
});

test('domande: id unici, sezioni esistenti, segnaposto nei campi numerici', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  const sez = new Set(SEZIONI.map((s) => s.id));
  for (const d of DOMANDE) {
    assert.ok(sez.has(d.sezione), d.id);
    if (['numero', 'euro'].includes(d.tipo)) assert.match(d.segnaposto || '', /^es\. /, d.id);
  }
  // le domande con dati personali restano nella sezione delle lettere
  for (const id of ['nome', 'nascita', 'indirizzo', 'recapito', 'riferimento', 'comune_firma']) assert.equal(DOMANDE.find((d) => d.id === id).sezione, 'tuoi');
});
