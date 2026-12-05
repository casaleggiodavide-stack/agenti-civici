// Problemi con la banca: reclamo e ABF, conto di base, trasferimento, mutuo, modifiche, segnalazioni.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaBanca, testo, giorniLavorativiDopo, aggiungiMesi, tassoSoglia, penaleTrasferimento, FONTI, VERIFICATO, CASI } from '../src/regole.js';
import { lettera, oggetto } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';
import { iso } from '../src/comune/date.js';

const OGGI = '2026-12-05';
const val = (s, oggi = OGGI) => valutaBanca(s, { oggi });
const voce = (e, re) => e.voci.find((v) => re.test(v.titolo));
const scad = (e, re) => e.scadenze.find((s) => re.test(s.titolo));

test('giorni lavorativi: salta sabati, domeniche e festivi nazionali (8 dicembre, Natale, Santo Stefano, Capodanno)', () => {
  assert.equal(iso(giorniLavorativiDopo('2026-11-02', 12)), '2026-11-18');
  // dal 4 dicembre 2026 (venerdì): 7, 9, 10, 11, 14 … l'8 dicembre è festa
  assert.equal(iso(giorniLavorativiDopo('2026-12-04', 2)), '2026-12-09');
  // a cavallo di Natale e Capodanno: 23 dic + 5 = 24, 28, 29, 30, 31
  assert.equal(iso(giorniLavorativiDopo('2026-12-23', 5)), '2026-12-31');
  assert.equal(iso(giorniLavorativiDopo('2026-12-23', 6)), '2027-01-04', 'il 1° gennaio è festivo, poi il fine settimana');
  assert.equal(iso(aggiungiMesi('2026-08-31', 6)), '2027-02-28');
});

test('reclamo sui servizi di pagamento: 15 giornate lavorative, poi ABF entro 12 mesi dal reclamo', () => {
  const e = val({ caso: 'reclamo', servizio: 'pagamenti', data_reclamo: '2026-11-02', risposta: 'no', data_fatti: '2026-10-20' });
  assert.equal(scad(e, /risposto/).data, '2026-11-23');
  assert.equal(scad(e, /ABF/).data, '2027-11-02');
  assert.equal(e.verdetto.tono, 'si', 'il termine di risposta è passato');
  assert.match(e.verdetto.titolo, /Arbitro Bancario Finanziario/);
  const provvisoria = val({ caso: 'reclamo', servizio: 'pagamenti', data_reclamo: '2026-11-02', risposta: 'interlocutoria', data_fatti: '2026-10-20' });
  assert.equal(scad(provvisoria, /risposto/).data, '2026-12-22', '35 giornate lavorative con la risposta provvisoria');
  assert.equal(provvisoria.verdetto.tono, 'forse');
});

test('reclamo ordinario: 60 giorni; prima di allora si aspetta, dopo 12 mesi serve un nuovo reclamo', () => {
  const attesa = val({ caso: 'reclamo', servizio: 'altro', data_reclamo: '2026-11-01', risposta: 'no', data_fatti: '2026-09-01' });
  assert.equal(scad(attesa, /risposto/).data, '2026-12-31');
  assert.equal(attesa.verdetto.tono, 'forse');
  const insoddisfatto = val({ caso: 'reclamo', servizio: 'altro', data_reclamo: '2026-11-01', risposta: 'insoddisfacente', data_fatti: '2026-09-01' });
  assert.equal(insoddisfatto.verdetto.tono, 'si', 'con una risposta insoddisfacente non serve aspettare i 60 giorni');
  const vecchio = val({ caso: 'reclamo', servizio: 'altro', data_reclamo: '2025-12-04', risposta: 'no', data_fatti: '2025-10-01' });
  assert.ok(voce(vecchio, /12 mesi/));
  assert.equal(vecchio.documento.tipo, 'reclamo');
  assert.equal(vecchio.documento.nuovo, true);
  const giusto = val({ caso: 'reclamo', servizio: 'altro', data_reclamo: '2025-12-05', risposta: 'no', data_fatti: '2025-10-01' });
  assert.equal(giusto.verdetto.tono, 'si', 'il 5/12/2026 è ancora l\'ultimo giorno utile');
});

test('limiti dell\'ABF: 200.000 euro, sesto anno precedente, causa già in corso, investimenti alla CONSOB', () => {
  const base = { caso: 'reclamo', servizio: 'altro', data_reclamo: '2026-08-01', risposta: 'insoddisfacente' };
  assert.equal(val({ ...base, data_fatti: '2026-01-10', importo_richiesto: 200000 }).verdetto.tono, 'si');
  assert.equal(val({ ...base, data_fatti: '2026-01-10', importo_richiesto: 200000.01 }).verdetto.tono, 'no');
  assert.equal(val({ ...base, data_fatti: '2019-12-31' }).verdetto.tono, 'no', 'nel 2026 restano fuori i fatti anteriori al 2020');
  assert.equal(voce(val({ ...base, data_fatti: '2020-03-01' }), /vicini al limite/).esito, 'forse');
  assert.equal(val({ ...base, data_fatti: '2026-01-10', giudice: true }).verdetto.tono, 'no');
  const inv = val({ caso: 'reclamo', servizio: 'investimenti' });
  assert.match(inv.verdetto.titolo, /CONSOB/);
  const senzaReclamo = val({ caso: 'reclamo', servizio: 'altro', data_fatti: '2026-10-01' });
  assert.equal(senzaReclamo.documento.tipo, 'reclamo');
});

test('conto di base: gratuito sotto 11.600 euro di ISEE (non uguale), pensionati fino a 18.000 euro lordi', () => {
  const sotto = val({ caso: 'conto_base', soggiorno_ue: true, altro_conto: false, isee: 11599.99 });
  assert.equal(sotto.documento.gratuito, 'isee');
  assert.match(sotto.verdetto.titolo, /gratuito, senza bollo/);
  assert.equal(scad(sotto, /ISEE/).data, '2027-05-31', 'dopo il 31 maggio si guarda all\'anno dopo');
  const uguale = val({ caso: 'conto_base', soggiorno_ue: true, altro_conto: false, isee: 11600, pensionato: false });
  assert.equal(uguale.documento.gratuito, null);
  assert.match(uguale.verdetto.titolo, /canone/);
  const pens = val({ caso: 'conto_base', soggiorno_ue: true, altro_conto: false, isee: 15000, pensionato: true, pensione_lorda: 18000 });
  assert.equal(pens.documento.gratuito, 'pensione');
  assert.ok(pens.voci.some((v) => /34,20/.test(v.spiegazione)), 'il bollo resta per i pensionati');
  assert.equal(val({ caso: 'conto_base', soggiorno_ue: true, pensionato: true, pensione_lorda: 18000.5 }).documento.gratuito, null);
  assert.equal(val({ caso: 'conto_base', soggiorno_ue: false }).verdetto.tono, 'no');
  assert.equal(val({ caso: 'conto_base', soggiorno_ue: true, altro_conto: true, isee: 5000 }).verdetto.tono, 'forse', 'con un altro conto la banca può rifiutare');
});

test('conto di base rifiutato senza risposta in 10 giorni lavorativi: reclamo pronto', () => {
  const e = val({ caso: 'conto_base', soggiorno_ue: true, altro_conto: false, isee: 8000, data_richiesta_conto: '2026-11-16', esito_richiesta: 'nessuna_risposta' });
  assert.equal(scad(e, /rifiuto/).data, '2026-11-30');
  assert.equal(e.documento.tipo, 'reclamo_conto_base');
  const presto = val({ caso: 'conto_base', soggiorno_ue: true, altro_conto: false, isee: 8000, data_richiesta_conto: '2026-12-01', esito_richiesta: 'nessuna_risposta' });
  assert.equal(presto.documento.tipo, 'conto_base', 'i 10 giorni lavorativi non sono ancora passati');
});

test('trasferimento in ritardo: 40 euro più saldo × 24,5% / 365 per giorno nel quarto trimestre 2026', () => {
  const e = val({ caso: 'trasferimento', data_autorizzazione: '2026-11-02', completato: true, data_completamento: '2026-11-27', saldo: 4200, banca_ritardo: 'vecchia' });
  assert.equal(e.calcolo.giorni, 9);
  assert.equal(e.calcolo.totale, Math.round((40 + 4200 * 0.245 / 365 * 9) * 100) / 100);
  assert.equal(e.documento.tipo, 'penale_trasferimento');
  const nei = val({ caso: 'trasferimento', data_autorizzazione: '2026-11-02', completato: true, data_completamento: '2026-11-18' });
  assert.equal(nei.verdetto.tono, 'no');
  // oltre il trimestre letto la parte giornaliera non si inventa
  const p = penaleTrasferimento({ termine: '2026-12-28', fine: '2027-01-05', saldo: 1000 });
  assert.equal(p.giorni, 8);
  assert.equal(p.giorniSenzaTasso, 5);
  assert.equal(p.totale, Math.round((40 + 1000 * 0.245 / 365 * 3) * 100) / 100);
  assert.equal(tassoSoglia('2027-01-01'), null);
  assert.equal(tassoSoglia('2026-10-01').massimo, 24.5);
  const senzaSaldo = val({ caso: 'trasferimento', data_autorizzazione: '2026-11-02', completato: false }, '2026-11-25');
  assert.equal(senzaSaldo.calcolo.totale, 40);
  assert.ok(voce(senzaSaldo, /Quanto c'era/));
});

test('surroga: 30 giorni lavorativi, 1% del finanziamento per mese o frazione di ritardo', () => {
  const e = val({ caso: 'mutuo', tema_mutuo: 'surroga', persona: 'fisica', data_richiesta_surroga: '2026-08-03', surroga_fatta: true, data_surroga: '2026-10-20', valore_finanziamento: 118000, colpa: 'vecchia' });
  assert.equal(scad(e, /surroga/).data, '2026-09-14');
  assert.equal(e.calcolo.mesi, 2, 'dal 14/9 al 20/10: un mese e una frazione');
  assert.equal(e.calcolo.importo, 2360);
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.documento.tipo, 'surroga');
  assert.equal(val({ caso: 'mutuo', tema_mutuo: 'surroga', persona: 'altro' }).verdetto.tono, 'no');
  const colpaNuova = val({ caso: 'mutuo', tema_mutuo: 'surroga', persona: 'fisica', data_richiesta_surroga: '2026-08-03', surroga_fatta: true, data_surroga: '2026-10-20', valore_finanziamento: 118000, colpa: 'nuova' });
  assert.equal(colpaNuova.verdetto.tono, 'forse');
});

test('estinzione anticipata: niente penale per i mutui casa o attività delle persone fisiche', () => {
  const e = val({ caso: 'mutuo', tema_mutuo: 'estinzione', scopo_mutuo: 'casa', persona_fisica: true, penale_chiesta: true });
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.documento.tipo, 'estinzione');
  assert.ok(e.fonti.some((f) => /120ter/.test(f.url)));
  assert.equal(val({ caso: 'mutuo', tema_mutuo: 'estinzione', scopo_mutuo: 'altro', persona_fisica: true }).verdetto.tono, 'no');
  assert.equal(val({ caso: 'mutuo', tema_mutuo: 'estinzione', scopo_mutuo: 'casa', persona_fisica: true, prima_2007: true }).verdetto.tono, 'forse');
});

test('Fondo mutui prima casa: soglie 250.000 euro e ISEE 30.000, durata secondo i giorni di sospensione', () => {
  const ok = { caso: 'mutuo', tema_mutuo: 'sospensione', prima_casa: true, ammortamento_anno: true, ritardo_90: false, evento: 'sospensione_lavoro', giorni_evento: 180, importo_mutuo: 250000, isee_mutuo: 30000 };
  const e = val(ok);
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.calcolo.mesi, 12);
  assert.equal(val({ ...ok, giorni_evento: 150 }).calcolo.mesi, 6);
  assert.equal(val({ ...ok, giorni_evento: 400 }).calcolo.mesi, 18);
  assert.equal(val({ ...ok, giorni_evento: 29 }).verdetto.tono, 'no');
  assert.equal(val({ ...ok, importo_mutuo: 250001 }).verdetto.tono, 'no');
  assert.equal(val({ ...ok, isee_mutuo: 30000.01 }).verdetto.tono, 'no');
  assert.equal(val({ ...ok, ritardo_90: true }).verdetto.tono, 'no');
  assert.equal(val({ ...ok, evento: 'fine_lavoro', mesi_gia_sospesi: 10 }).calcolo.mesi, 8, '18 mesi in tutto');
  assert.equal(val({ ...ok, isee_mutuo: undefined }).verdetto.tono, 'dato');
});

test('modifiche unilaterali: due mesi di preavviso, formula, niente tassi nei contratti a durata', () => {
  const base = { caso: 'modifiche', contratto_tipo: 'indeterminato', cosa_cambia: 'spese', formula: true, clausola: true, motivo: true };
  const ok = val({ ...base, data_ricevuta: '2026-11-01', data_applicazione: '2027-01-01' });
  assert.equal(ok.verdetto.tono, 'forse');
  assert.equal(scad(ok, /recedere/).data, '2026-12-31');
  const corto = val({ ...base, data_ricevuta: '2026-11-02', data_applicazione: '2027-01-01' });
  assert.equal(corto.verdetto.tono, 'si');
  assert.equal(corto.documento.tipo, 'contesta_modifica');
  assert.ok(voce(corto, /Preavviso più corto/));
  assert.equal(val({ ...base, formula: false, data_ricevuta: '2026-10-01', data_applicazione: '2027-01-01' }).documento.tipo, 'contesta_modifica');
  const mutuoTasso = val({ ...base, contratto_tipo: 'durata', cosa_cambia: 'tassi', data_ricevuta: '2026-10-01', data_applicazione: '2027-01-01' });
  assert.ok(voce(mutuoTasso, /durata fissa/));
  assert.equal(val({ ...base, cosa_cambia: 'indice' }).verdetto.tono, 'no', 'l\'Euribor che varia non è una modifica unilaterale');
});

test('addebiti e truffe: rimanda a Mi rimborsano? e a È una truffa? senza duplicare', () => {
  const e = val({ caso: 'addebiti' });
  assert.deepEqual(e.rimandi.map((r) => r.url), ['../mi-rimborsano/', '../truffe/']);
  assert.equal(e.documento, null);
  assert.equal(e.scadenze.length, 0);
});

test('segnalazioni: preavviso mancante, 15 giorni nei sistemi privati, conservazione 12/24/36 mesi', () => {
  const senza = val({ caso: 'segnalazione', archivio: 'sic', preavviso: 'no', pagato: 'si_breve', data_regolarizzazione: '2026-03-12' });
  assert.equal(senza.documento.tipo, 'contesta_segnalazione');
  assert.equal(scad(senza, /sparire/).data, '2027-03-12');
  assert.equal(scad(val({ caso: 'segnalazione', archivio: 'sic', pagato: 'si_lungo', data_regolarizzazione: '2026-03-12' }), /sparire/).data, '2028-03-12');
  assert.equal(scad(val({ caso: 'segnalazione', archivio: 'sic', pagato: 'no', data_scadenza_contratto: '2025-06-30' }), /sparire/).data, '2028-06-30');
  const preav = val({ caso: 'segnalazione', archivio: 'sic', preavviso: 'si', data_preavviso: '2026-11-25' });
  assert.equal(scad(preav, /visibile/).data, '2026-12-10');
  const cr = val({ caso: 'segnalazione', archivio: 'cr', errore: true });
  assert.equal(cr.documento.tipo, 'rettifica');
  assert.ok(cr.fonti.some((f) => /accesso-cr/.test(f.url)));
  const passato = val({ caso: 'segnalazione', archivio: 'sic', pagato: 'si_breve', data_regolarizzazione: '2025-10-01' });
  assert.equal(voce(passato, /già cancellato/).esito, 'no');
});

test('lettere: i campi mancanti restano gialli e i dati personali finiscono solo nel foglio', () => {
  const r = { caso: 'trasferimento', data_autorizzazione: '2026-11-02', completato: true, data_completamento: '2026-11-27', saldo: 4200, nome: 'Anna Rossi', banca: 'Banca Esempio', pec_banca: 'reclami@pec.esempio.it' };
  const e = val(r);
  const html = lettera(r, e);
  assert.match(html, /Anna Rossi/);
  assert.match(html, /126-septiesdecies/);
  assert.match(html, /campo-vuoto">IBAN/);
  assert.match(oggetto(r, e), /penale/);
  for (const caso of ['reclamo', 'conto_base', 'modifiche', 'segnalazione']) {
    const x = val({ caso, servizio: 'altro', soggiorno_ue: true, isee: 5000, contratto_tipo: 'indeterminato', cosa_cambia: 'spese', formula: false, archivio: 'cr', errore: true });
    assert.ok(lettera({}, x).includes('campo-vuoto'), caso);
  }
});

test('testo semplice per il server MCP, e ogni situazione ha verdetto e fonti', () => {
  for (const [caso] of CASI) {
    const e = val({ caso, tema_mutuo: 'sospensione' });
    assert.ok(e.verdetto?.titolo, caso);
    assert.ok(e.fonti.length > 0, caso);
    assert.ok(e.fonti.every((f) => f.url && f.titolo), caso);
  }
  const t = testo(val({ caso: 'reclamo', servizio: 'pagamenti', data_reclamo: '2026-11-02', risposta: 'no', data_fatti: '2026-10-20' }));
  assert.match(t, /Arbitro Bancario Finanziario/);
  assert.match(t, /Scadenze:/);
  assert.match(t, /Fonti \(verificate il 5 dicembre 2026\)/);
  assert.match(t, /non un parere legale/);
  assert.match(testo(valutaBanca({})), /Scegli la situazione/);
});

test('domande: ogni dato richiesto dalle regole ha una domanda, e i dati personali stanno nella sezione «tuoi»', () => {
  const ids = new Set(DOMANDE.map((d) => d.id));
  const casi = [
    { caso: 'reclamo', servizio: 'altro' }, { caso: 'conto_base' }, { caso: 'trasferimento' }, { caso: 'trasferimento', data_autorizzazione: '2026-11-02', completato: true },
    { caso: 'mutuo' }, { caso: 'mutuo', tema_mutuo: 'surroga', persona: 'fisica' }, { caso: 'mutuo', tema_mutuo: 'estinzione' }, { caso: 'mutuo', tema_mutuo: 'sospensione', evento: 'riduzione_orario' },
    { caso: 'modifiche' }, { caso: 'segnalazione' }, { caso: 'segnalazione', archivio: 'sic', pagato: 'si_breve' },
  ];
  for (const s of casi) for (const v of val(s).voci) if (v.dato) assert.ok(ids.has(v.dato), `${s.caso}: ${v.dato}`);
  for (const id of ['nome', 'indirizzo', 'recapito', 'rapporto']) assert.equal(DOMANDE.find((d) => d.id === id).sezione, 'tuoi');
  assert.ok(!DOMANDE.some((d) => /codice_fiscale|iban/.test(d.id)), 'codice fiscale e IBAN restano campi da completare nel foglio');
});

test('dati preparati: fonti.js coincide con fonti.json, ogni norma ha un link ufficiale e la data di verifica', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf-8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.equal(Object.keys(FONTI.regole).length, json.regole.length);
  for (const r of json.regole) {
    assert.deepEqual(FONTI.regole[r.id].norma, r.norma, r.id);
    assert.ok(/^(https:\/\/(www\.normattiva\.it|www\.bancaditalia\.it|economiapertutti\.bancaditalia\.it|www\.arbitrobancariofinanziario\.it|www\.consap\.it|www\.garanteprivacy\.it|eur-lex\.europa\.eu)\/|\.\.\/)/.test(r.norma.url), `${r.id}: ${r.norma.url}`);
  }
  assert.equal(FONTI.regole.conto_base_isee.euro, 11600);
  assert.equal(FONTI.regole.conto_base_pensionati.euro, 18000);
  assert.equal(FONTI.regole.abf_valore.euro, 200000);
  assert.equal(FONTI.regole.abf_contributo.euro, 20);
  assert.equal(FONTI.regole.trasferimento_12.giorni_lavorativi, 12);
  assert.equal(FONTI.regole.surroga_termine.giorni_lavorativi, 30);
  assert.ok(json.tassi_soglia.every((t) => t.dal <= t.al && t.massimo > 0 && t.norma.url));
  assert.ok(json.robots['normattiva.it'], 'robots.txt annotato');
});
