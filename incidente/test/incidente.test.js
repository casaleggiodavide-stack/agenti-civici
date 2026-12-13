import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaIncidente, proceduraDi, termineOfferta, termineAzione, prescrizione, arbitro, subito, testo, aggiungiMesi, FONTI, VERIFICATO } from '../src/regole.js';
import { lettera, destinatario, TITOLI } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';

const OGGI = '2026-12-13';
const base = { dove: 'italia', ruolo: 'conducente', altro_veicolo: 'assicurato', due_veicoli: true, colpa: 'altro' };

test('procedura: due veicoli italiani assicurati, danni a cose → risarcimento diretto (art. 149)', () => {
  assert.equal(proceduraDi({ ...base, danni: 'cose' }).id, 'diretto');
  assert.equal(proceduraDi({ ...base, danni: 'lievi' }).id, 'diretto');
});

test('procedura: tre veicoli, ferite gravi, pedone → procedura ordinaria (art. 148)', () => {
  assert.equal(proceduraDi({ ...base, due_veicoli: false, danni: 'cose' }).id, 'ordinaria');
  assert.equal(proceduraDi({ ...base, danni: 'gravi' }).id, 'ordinaria');
  assert.equal(proceduraDi({ ...base, ruolo: 'pedone', danni: 'lievi' }).id, 'ordinaria');
});

test('procedura: passeggero, targa straniera, estero, Fondo, colpa propria, buca', () => {
  assert.equal(proceduraDi({ ...base, ruolo: 'trasportato' }).id, 'trasportato');
  assert.equal(proceduraDi({ ...base, altro_veicolo: 'estero' }).id, 'uci');
  assert.equal(proceduraDi({ ...base, dove: 'estero' }).id, 'estero');
  assert.equal(proceduraDi({ ...base, altro_veicolo: 'non_assicurato', danni: 'cose' }).id, 'fondo');
  assert.equal(proceduraDi({ ...base, altro_veicolo: 'non_identificato', danni: 'lievi' }).id, 'fondo');
  assert.equal(proceduraDi({ ...base, altro_veicolo: 'non_identificato', danni: 'cose' }).id, 'fondo_no');
  assert.equal(proceduraDi({ ...base, colpa: 'mia' }).id, 'colpa_mia');
  assert.equal(proceduraDi({ ...base, altro_veicolo: 'nessuno' }).id, 'strada');
  assert.deepEqual(proceduraDi({ ruolo: 'conducente' }).mancano, ['altro_veicolo']);
});

test('termine per l\'offerta: 60 giorni, 30 con il CAI firmato da entrambi, 90 con ferite (art. 148)', () => {
  const r = { ...base, data_richiesta: '2026-10-01' };
  assert.equal(termineOfferta({ ...r, danni: 'cose', cai: 'uno' }).scadenza, '2026-11-30');
  assert.equal(termineOfferta({ ...r, danni: 'cose', cai: 'entrambi' }).scadenza, '2026-10-31');
  assert.equal(termineOfferta({ ...r, danni: 'lievi', cai: 'entrambi' }).scadenza, '2026-12-30');
  assert.equal(termineOfferta({ ...base, danni: 'cose' }), null, 'senza la data della richiesta non si calcola');
});

test('integrazioni: i giorni ripartono dai documenti in più (art. 148, c. 5); controlli antifrode +30 (c. 2-bis)', () => {
  const t = termineOfferta({ ...base, danni: 'cose', cai: 'no', data_richiesta: '2026-09-01', risposta: 'integrazioni', data_integrazioni: '2026-10-15' });
  assert.equal(t.inizio, '2026-10-15');
  assert.equal(t.scadenza, '2026-12-14');
  const c = termineOfferta({ ...base, danni: 'cose', cai: 'no', data_richiesta: '2026-09-01', risposta: 'controlli', data_controlli: '2026-10-20' });
  assert.equal(c.controlli, '2026-11-19');
});

test('UCI e mandatario estero: tre mesi, anche a fine mese (artt. 125 e 152)', () => {
  assert.equal(termineOfferta({ ...base, altro_veicolo: 'estero', data_richiesta: '2026-11-30' }).scadenza, '2027-02-28');
  assert.equal(termineOfferta({ ...base, dove: 'estero', data_richiesta: '2026-08-31' }).scadenza, '2026-11-30');
});

test('causa: dopo 60 o 90 giorni (art. 145); Fondo 60 giorni, sei mesi con la compagnia in liquidazione (art. 287)', () => {
  assert.equal(termineAzione({ ...base, danni: 'cose', data_richiesta: '2026-10-01' }).data, '2026-11-30');
  assert.equal(termineAzione({ ...base, danni: 'lievi', data_richiesta: '2026-10-01' }).data, '2026-12-30');
  assert.equal(termineAzione({ ...base, altro_veicolo: 'non_assicurato', danni: 'cose', data_richiesta: '2026-10-01' }).data, '2026-11-30');
  assert.equal(termineAzione({ ...base, altro_veicolo: 'liquidazione', danni: 'cose', data_richiesta: '2026-10-01' }).data, '2027-04-01');
});

test('prescrizione: due anni, ripartono da ogni richiesta arrivata in tempo, non da quelle tardive', () => {
  assert.deepEqual(prescrizione({ data_incidente: '2026-02-28' }).scadenza, '2028-02-28');
  assert.equal(prescrizione({ data_incidente: '2024-02-29' }).scadenza, '2026-02-28', '29 febbraio: si va all\'ultimo giorno del mese');
  const p = prescrizione({ data_incidente: '2024-03-10', data_richiesta: '2024-05-02', data_sollecito: '2026-04-20' });
  assert.equal(p.scadenza, '2028-04-20');
  assert.equal(p.da, 'sollecito');
  const tardi = prescrizione({ data_incidente: '2023-01-10', data_sollecito: '2025-03-01' });
  assert.equal(tardi.persa, true);
  assert.equal(tardi.scadenza, '2025-01-10');
});

test('Arbitro Assicurativo: reclamo prima, 45 giorni, 12 mesi, transitorio fino al 15/1/2027, limite 2.500 €', () => {
  const s = { ...base, danni: 'cose', data_incidente: '2026-05-01', data_richiesta: '2026-06-01', risposta: 'offerta', importo_richiesto: 3400, importo_offerto: 1900 };
  assert.equal(arbitro(s, undefined, '2026-12-13').stato, 'dopo_reclamo');
  const a = arbitro({ ...s, data_reclamo: '2026-11-20' }, undefined, '2026-12-13');
  assert.equal(a.stato, 'aspetta');
  assert.equal(a.fineRisposta, '2027-01-04');
  assert.equal(a.fineRicorso, '2027-11-20');
  assert.equal(arbitro({ ...s, data_reclamo: '2026-10-01' }, undefined, '2026-12-13').stato, 'si');
  assert.equal(arbitro({ ...s, data_reclamo: '2026-10-01' }, undefined, '2026-12-13').contestato, 1500);
  // reclamo del 3/3/2025: dodici mesi finiti, ma nel primo anno vale fino al 15/1/2027
  assert.equal(arbitro({ ...s, data_incidente: '2025-01-20', data_reclamo: '2025-03-03' }, undefined, '2026-12-13').fineRicorso, '2027-01-15');
  assert.equal(arbitro({ ...s, data_incidente: '2024-11-20', data_reclamo: '2024-12-20' }, undefined, '2026-12-13').stato, 'no');
  // oltre i 2.500 euro contestati
  assert.equal(arbitro({ ...s, importo_offerto: 500, data_reclamo: '2026-10-01' }, undefined, '2026-12-13').stato, 'no');
  // Fondo di garanzia: escluso
  assert.equal(arbitro({ ...s, altro_veicolo: 'non_assicurato', data_reclamo: '2026-10-01' }, undefined, '2026-12-13').stato, 'no');
});

test('caso vero: colpo di frusta, richiesta del 4 settembre, nessuna risposta: termine passato, sollecito e reclamo', () => {
  const e = valutaIncidente({ ...base, cai: 'uno', danni: 'lievi', data_incidente: '2026-07-16', data_richiesta: '2026-09-04', risposta: 'nessuna', importo_richiesto: 4200 }, { oggi: OGGI });
  assert.equal(e.procedura.id, 'diretto');
  assert.match(e.verdetto.titolo, /finito il 3 dicembre 2026/);
  assert.deepEqual(e.lettere.slice(0, 2), ['sollecito', 'reclamo']);
  assert.ok(e.scadenze.some((s) => s.data === '2028-09-04' && s.tipo === 'prescrizione'));
  assert.ok(e.voci.some((v) => /oltre i 2\.500/.test(v.spiegazione)), 'oltre il limite dell\'Arbitro');
  assert.ok(e.voci.some((v) => /negoziazione assistita/.test(v.spiegazione)));
});

test('appena successo: cosa fare subito, avviso entro tre giorni (art. 1913 c.c.), lettera di richiesta', () => {
  const e = valutaIncidente({ ...base, cai: 'entrambi', danni: 'cose', data_incidente: '2026-12-12' }, { oggi: OGGI });
  assert.equal(e.subito.inEvidenza, true);
  assert.ok(e.subito.passi.some((p) => /112/.test(p.titolo)));
  assert.ok(e.scadenze.some((s) => s.tipo === 'avviso' && s.data === '2026-12-15'));
  assert.deepEqual(e.lettere, ['richiesta']);
  assert.equal(subito({ ruolo: 'pedone' }).avviso, null, 'il pedone non ha un\'assicurazione da avvisare');
});

test('senza dati: niente verdetto inventato, chiede le risposte', () => {
  const e = valutaIncidente({}, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'dato');
  assert.ok(e.voci.some((v) => v.dato === 'ruolo'));
  assert.equal(e.lettere.length, 0);
});

test('prescrizione compiuta: verdetto negativo, ma con ferite si rimanda all\'avvocato (art. 2947, c. 3)', () => {
  const cose = valutaIncidente({ ...base, danni: 'cose', data_incidente: '2024-01-10' }, { oggi: OGGI });
  assert.equal(cose.verdetto.tono, 'no');
  const ferite = valutaIncidente({ ...base, danni: 'gravi', data_incidente: '2024-01-10' }, { oggi: OGGI });
  assert.equal(ferite.verdetto.tono, 'forse');
  assert.equal(ferite.avvocato, true);
});

test('lettere: niente nome del sito, campi gialli dove mancano i dati, destinatari giusti', () => {
  const r = { ...base, danni: 'cose', data_incidente: '2026-12-01', data_richiesta: '2026-12-05', risposta: 'nessuna', data_reclamo: '2026-12-06' };
  const e = valutaIncidente(r, { oggi: OGGI });
  for (const tipo of Object.keys(TITOLI)) {
    const h = lettera(tipo, r, e);
    assert.ok(h.length > 200, tipo);
    assert.ok(!/polpo|assistente ai|claude/i.test(h), `${tipo}: niente nomi del sito`);
    assert.match(h, /campo-vuoto/);
  }
  assert.equal(destinatario('ivass', r, e).recapito, 'tutela.consumatore@pec.ivass.it');
  assert.match(destinatario('richiesta', r, e).copia, /per conoscenza/);
  const uci = valutaIncidente({ ...base, altro_veicolo: 'estero', danni: 'cose' }, { oggi: OGGI });
  assert.equal(destinatario('richiesta', {}, uci).recapito, 'uci@pec.ucimi.it');
});

test('testo semplice per il server MCP: verdetto, date e fonti', () => {
  const t = testo(valutaIncidente({ ...base, danni: 'cose', cai: 'entrambi', data_incidente: '2026-11-20', data_richiesta: '2026-11-25' }, { oggi: OGGI }));
  assert.match(t, /25 dicembre 2026/);
  assert.match(t, /normattiva\.it/);
  assert.match(t, /non un parere legale/);
});

test('domande: ogni scelta ha opzioni, i numeri hanno un segnaposto realistico', () => {
  for (const d of DOMANDE) {
    if (d.tipo === 'scelta') assert.ok(d.opzioni.length >= 2 && d.opzioni.length <= 7, d.id);
    if (d.tipo === 'euro' || d.tipo === 'numero') assert.match(d.segnaposto || '', /^es\. \d/, d.id);
  }
});

test('dati preparati: fonti.js generato da fonti.json, ogni regola con norma https e verifica di dicembre 2026', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.equal(VERIFICATO, '2026-12-13');
  assert.equal(Object.keys(FONTI.regole).length, json.regole.length);
  for (const r of json.regole) {
    const g = FONTI.regole[r.id];
    assert.ok(g, r.id);
    assert.equal(g.testo, r.testo, `${r.id}: fonti.js non aggiornato, rilancia scripts/incidente-dati.py`);
    assert.match(g.norma.url, /^https:\/\//);
    assert.ok(!/claude|anthropic/i.test(g.testo), r.id);
  }
  assert.equal(FONTI.regole.offerta_cose.giorni, 60);
  assert.equal(FONTI.regole.offerta_cose.giorni_cai, 30);
  assert.equal(FONTI.regole.offerta_lesioni.giorni, 90);
  assert.equal(FONTI.regole.prescrizione.anni, 2);
  assert.equal(FONTI.regole.aas_valore.euro, 2500);
  assert.ok(json.robots['normattiva.it'] && json.robots['ivass.it'] && json.robots['consap.it']);
  assert.equal(aggiungiMesi('2026-01-31', 1).toISOString().slice(0, 10), '2026-02-28');
});
