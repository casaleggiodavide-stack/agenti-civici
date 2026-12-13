// Basta telefonate e pubblicità: Registro delle opposizioni, richiesta all'azienda, reclamo al Garante.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaTelemarketing, testo, rpoEfficace, termineRisposta, aggiungiMesi, FONTI, VERIFICATO, CANALI } from '../src/regole.js';
import { lettera, oggetto, destinatario } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';
import { iso } from '../src/comune/date.js';

const OGGI = '2026-12-13';
const val = (s, oggi = OGGI) => valutaTelemarketing(s, { oggi });
const voce = (e, re) => e.voci.find((v) => re.test(v.titolo));
const scad = (e, re) => e.scadenze.find((s) => re.test(s.titolo));
const testoDi = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('mesi di calendario e termini: un mese dalla richiesta, tre con la proroga, fine mese corretto', () => {
  assert.equal(iso(termineRisposta('2026-10-20')), '2026-11-20');
  assert.equal(iso(termineRisposta('2026-10-20', true)), '2027-01-20');
  assert.equal(iso(termineRisposta('2027-01-31')), '2027-02-28', '31 gennaio + 1 mese = 28 febbraio');
  assert.equal(iso(termineRisposta('2028-01-31')), '2028-02-29', 'anno bisestile');
  assert.equal(iso(aggiungiMesi('2026-03-31', 9)), '2026-12-31');
  assert.equal(termineRisposta(''), null);
});

test('Registro: 15 giorni per le telefonate, 30 per la posta (D.P.R. 26/2022, art. 8)', () => {
  assert.equal(iso(rpoEfficace('2026-12-01')), '2026-12-16');
  assert.equal(iso(rpoEfficace('2026-12-01', 'posta')), '2026-12-31');
  assert.equal(iso(rpoEfficace('2026-12-20', 'robot')), '2027-01-04', 'a cavallo dell\'anno');
  assert.equal(rpoEfficace(null), null);
});

test('senza canale: serve un dato, nessuna lettera', () => {
  const e = val({});
  assert.equal(e.verdetto.tono, 'dato');
  assert.equal(e.documenti.length, 0);
});

test('telefonate senza iscrizione: il primo passo è il Registro, gratis, con i numeri giusti', () => {
  const e = val({ canale: 'chiamata', iscritto: 'no', cliente: false, numero: 'richiamabile', azienda_nota: true });
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.titolo, /Registro delle opposizioni/);
  assert.match(voce(e, /Iscrivi/).spiegazione, /800 957 766/);
  assert.match(voce(e, /Iscrivi/).spiegazione, /06 42986411/);
  assert.ok(voce(e, /prefisso/), 'avvisa che dal prefisso non si capisce');
  assert.deepEqual(e.documenti.map((d) => d.tipo), ['richiesta']);
  assert.ok(e.fonti.some((f) => /26\/2022/.test(f.titolo)));
});

test('iscritto da poco: aspetta fino al quindicesimo giorno; poi è una possibile violazione', () => {
  const poco = val({ canale: 'chiamata', iscritto: 'si', data_iscrizione: '2026-12-05' });
  assert.equal(poco.verdetto.tono, 'forse');
  assert.equal(scad(poco, /fermarsi/).data, '2026-12-20');
  // il quindicesimo giorno esatto: da quel giorno vale
  const giusto = val({ canale: 'chiamata', iscritto: 'si', data_iscrizione: '2026-11-28', consenso_dopo: false, cliente: false });
  assert.match(giusto.verdetto.titolo, /segnala al Garante/);
  assert.ok(voce(giusto, /potrebbe non essere rispettato/));
  const vecchio = val({ canale: 'chiamata', iscritto: 'si', data_iscrizione: '2026-09-10', consenso_dopo: false, cliente: false });
  assert.match(vecchio.verdetto.titolo, /segnala al Garante/);
  const senzaData = val({ canale: 'chiamata', iscritto: 'si' });
  assert.equal(senzaData.verdetto.tono, 'dato');
});

test('iscritto ma cliente o con consensi dati dopo: il Registro non basta, rinnovo e lettera', () => {
  const cliente = val({ canale: 'chiamata', iscritto: 'si', data_iscrizione: '2025-01-10', cliente: true, consenso_dopo: false });
  assert.match(cliente.verdetto.titolo, /Opponiti/);
  assert.ok(voce(cliente, /non ferma le aziende di cui sei cliente/));
  const consensi = val({ canale: 'chiamata', iscritto: 'si', data_iscrizione: '2025-01-10', cliente: false, consenso_dopo: true });
  assert.ok(voce(consensi, /nuovi consensi/));
  assert.ok(consensi.passi.some((p) => /Rinnova/.test(p.titolo)));
});

test('luce e gas: chiamate vietate da giugno 2026, contratto nullo, segnalazione a Garante e AGCOM', () => {
  const e = val({ canale: 'chiamata', energia: true, iscritto: 'no', contratto: true, numero: 'non_richiamabile', azienda_nota: true });
  assert.match(e.verdetto.titolo, /luce e gas/);
  assert.ok(voce(e, /vietate/));
  assert.match(voce(e, /nullo/).spiegazione, /nulli/);
  assert.ok(e.fonti.some((f) => /art\. 51, commi 8-bis/.test(f.titolo)));
  assert.ok(e.passi.some((p) => /Segnala la chiamata/.test(p.titolo)));
  assert.ok(voce(e, /non si può richiamare/), 'numero non richiamabile segnalato');
  assert.ok(e.rimandi.some((r) => r.url === '../garanzia/'));
});

test('chiamate automatiche: sempre il consenso prima; numeri diversi = spoofing con le date AGCOM', () => {
  const e = val({ canale: 'robot', consenso: 'no', iscritto: 'no', numero: 'diversi', azienda_nota: false });
  assert.ok(voce(e, /Senza il tuo consenso le chiamate automatiche/));
  const sp = voce(e, /numero mostrato può essere falso/);
  assert.match(sp.spiegazione, /19 agosto 2025/);
  assert.match(sp.spiegazione, /19 novembre 2025/);
  assert.ok(e.fonti.some((f) => /106\/25\/CONS/.test(f.titolo)));
  assert.ok(e.fonti.some((f) => /21\/26\/CIR/.test(f.titolo)));
  const senza = val({ canale: 'robot', iscritto: 'no' });
  assert.ok(voce(senza, /consenso/) && senza.voci.some((v) => v.dato === 'consenso'));
});

test('SMS ed email: il Registro non serve; email al cliente ammessa finché non ti opponi', () => {
  const sms = val({ canale: 'sms', consenso: 'no', cliente: false, azienda_nota: true });
  assert.match(sms.verdetto.titolo, /Senza consenso non possono/);
  assert.ok(voce(sms, /Registro delle opposizioni qui non serve/));
  const email = val({ canale: 'email', cliente: true, azienda_nota: true });
  assert.ok(voce(email, /Sei cliente/));
  assert.ok(email.fonti.some((f) => /art\. 130, comma 4/.test(f.titolo)));
  assert.equal(email.verdetto.titolo, 'Opponiti con la lettera all\'azienda');
});

test('richiesta all\'azienda: attesa entro il mese, reclamo dopo, proroga fino a tre mesi', () => {
  const attesa = val({ canale: 'email', consenso: 'non_so', data_richiesta: '2026-11-25', risposta: 'no' });
  assert.equal(attesa.verdetto.tono, 'forse');
  assert.equal(scad(attesa, /Ultimo giorno/).data, '2026-12-25');
  assert.equal(scad(attesa, /reclamo/).data, '2026-12-26');
  assert.deepEqual(attesa.documenti.map((d) => d.tipo), ['richiesta']);
  const scaduta = val({ canale: 'email', consenso: 'non_so', data_richiesta: '2026-10-20', risposta: 'no' });
  assert.equal(scaduta.verdetto.titolo, 'Puoi fare reclamo al Garante privacy');
  assert.deepEqual(scaduta.documenti.map((d) => d.tipo), ['reclamo', 'richiesta']);
  const proroga = val({ canale: 'email', consenso: 'non_so', data_richiesta: '2026-10-20', risposta: 'proroga' });
  assert.equal(proroga.verdetto.tono, 'forse', 'con la proroga ha tempo fino al 20 gennaio');
  assert.equal(scad(proroga, /Ultimo giorno/).data, '2027-01-20');
  const ancora = val({ canale: 'chiamata', iscritto: 'si', data_iscrizione: '2025-01-01', data_richiesta: '2026-12-01', risposta: 'ok', continua: true });
  assert.equal(ancora.verdetto.titolo, 'Puoi fare reclamo al Garante privacy');
});

test('reclamo già fatto: tre mesi per lo stato, nove per la decisione (Codice privacy, art. 143)', () => {
  const e = val({ canale: 'chiamata', iscritto: 'no', data_richiesta: '2026-09-01', risposta: 'no', data_reclamo: '2026-10-15' });
  assert.equal(scad(e, /a che punto/).data, '2027-01-15');
  assert.equal(scad(e, /decidere/).data, '2027-07-15');
  assert.match(e.verdetto.titolo, /Garante/);
});

test('truffa e volantini: niente lettera privacy, il rimando giusto', () => {
  const t = val({ canale: 'chiamata', chiede_dati: true });
  assert.equal(t.verdetto.tono, 'no');
  assert.ok(t.rimandi.some((r) => r.url === '../truffe/'));
  assert.equal(t.documenti.length, 0);
  const v = val({ canale: 'volantini' });
  assert.equal(v.documenti.length, 0);
  assert.match(v.verdetto.titolo, /volantini/);
});

test('posta: Registro solo per gli indirizzi negli elenchi, 30 giorni; altrimenti la lettera', () => {
  const el = val({ canale: 'posta', elenco: true });
  assert.match(el.verdetto.titolo, /numero e indirizzo/);
  const iscr = val({ canale: 'posta', elenco: true, iscritto: 'si', data_iscrizione: '2026-12-01' });
  assert.equal(scad(iscr, /posta deve fermarsi/).data, '2026-12-31');
  const no = val({ canale: 'posta', elenco: false });
  assert.ok(voce(no, /Registro qui non basta/));
});

test('lettere: richiesta con gli articoli 7, 15, 17 e 21, reclamo sul modello del Garante; campi vuoti evidenziati', () => {
  const r = { canale: 'chiamata', iscritto: 'si', data_iscrizione: '2026-03-02', data_richiesta: '2026-10-20', risposta: 'no', azienda: 'Esempio Srl', recapito_azienda: 'privacy@esempio.it' };
  const ric = testoDi(lettera(r, 'richiesta'));
  for (const a of ['art. 15', 'art. 7, par. 3', 'art. 21', 'art. 17', 'lett. g', 'entro un mese']) assert.ok(ric.includes(a), a);
  assert.match(ric, /Registro pubblico delle opposizioni dal 2 marzo 2026/);
  assert.match(lettera(r, 'richiesta'), /campo-vuoto/);
  const rec = testoDi(lettera(r, 'reclamo'));
  assert.match(rec, /protocollo@pec\.gpdp\.it/);
  assert.match(rec, /20 ottobre 2026/);
  assert.match(rec, /non ha fornito riscontro entro un mese/);
  assert.match(rec, /legge 5\/2018/);
  assert.equal(destinatario(r, 'reclamo').pec, 'protocollo@pec.gpdp.it');
  assert.equal(destinatario(r, 'richiesta').pec, 'privacy@esempio.it');
  assert.match(oggetto(r, 'reclamo'), /Esempio Srl/);
  assert.equal(lettera(r, 'altro'), '');
});

test('testo semplice per il server MCP: verdetto, scadenze, fonti e avvertenza', () => {
  const t = testo(val({ canale: 'email', consenso: 'non_so', data_richiesta: '2026-10-20', risposta: 'no' }));
  assert.match(t, /^Puoi fare reclamo al Garante privacy\./);
  assert.match(t, /Scadenze:/);
  assert.match(t, /Fonti \(verificate il 13 dicembre 2026\)/);
  assert.match(t, /non un parere legale/);
  assert.equal(testo(null), '');
});

test('domande: ogni canale ha la sua domanda; le opzioni del canale sono quelle delle regole', () => {
  const canale = DOMANDE.find((d) => d.id === 'canale');
  assert.deepEqual(canale.opzioni, CANALI);
  const ids = new Set(DOMANDE.map((d) => d.id));
  assert.equal(ids.size, DOMANDE.length, 'id unici');
  for (const d of DOMANDE) if (d.tipo === 'numero' || d.tipo === 'euro') assert.ok(d.segnaposto, d.id);
  const vis = (r) => DOMANDE.filter((d) => !d.visibile || d.visibile(r)).map((d) => d.id);
  assert.ok(vis({ canale: 'chiamata' }).includes('iscritto'));
  assert.ok(!vis({ canale: 'sms' }).includes('iscritto'));
  assert.ok(!vis({ canale: 'volantini' }).includes('nome'), 'per i volantini niente lettera');
});

test('dati preparati: fonti.js generato da fonti.json, ogni regola con norma e indirizzo ufficiale', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.equal(Object.keys(FONTI.regole).length, json.regole.length);
  for (const r of json.regole) {
    assert.ok(FONTI.regole[r.id], r.id);
    assert.equal(FONTI.regole[r.id].testo, r.testo, `${r.id}: fonti.js non aggiornato, rilancia scripts/telemarketing-dati.py`);
    assert.match(r.norma.url, /^https:\/\/(www\.normattiva\.it|eur-lex\.europa\.eu|www\.garanteprivacy\.it|registrodelleopposizioni\.it|www\.agcom\.it)\//, r.id);
  }
  assert.equal(FONTI.regole.rpo_efficacia.giorni, 15);
  assert.equal(FONTI.regole.rpo_efficacia.giorni_posta, 30);
  assert.equal(FONTI.regole.gdpr_termine.mesi, 1);
  assert.equal(FONTI.regole.gdpr_termine.mesi_proroga, 2);
  assert.equal(FONTI.regole.garante_tempi.mesi_decisione, 9);
  assert.ok(json.robots['eur-lex.europa.eu'] && json.robots['garanteprivacy.it']);
  // neutralità: nessun nome di azienda nei testi delle regole
  assert.ok(!/(S\.p\.A\.|S\.r\.l\.|\bSpA\b|\bSrl\b)/.test(JSON.stringify(json.regole.map((r) => r.testo))));
});
