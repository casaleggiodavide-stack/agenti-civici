// I diciannove strumenti aggiunti a dicembre 2026: ogni tool risponde a un caso vero, con fonti e link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gestisci, TOOLS } from '../nucleo.js';
import { SCHEDE_STRUMENTI } from '../strumenti.js';

const chiama = (name, args) => gestisci({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }).result;
const OGGI = '2026-12-05';

const CASI = {
  quando_pensione: [{ nascita_mese: '3', nascita_anno: 1960, sesso: 'uomo', contributi_anni: 28, contributi_mesi: 0, mesi_anno: 12, prima_1996: true, gestione: 'privato', lavoro: 'no', precoce: false, invalidita74: false, caregiver: false, disoccupato: 'no' }, /Pensione di vecchiaia/],
  calcola_imu: [{ anno: 2026, immobili: [{ comune: 'Roma', tipo: 'fabbricato', categoria: 'A/3', rendita: 545.06, uso: 'disposizione', quota: 100 }] }, /codice ente H501/],
  confronta_bollette: [{ fornitura: 'luce', consumo_luce: 2700, potenza: '3', residente: true, come_paghi: 'spesa', spesa_luce: 950, comune: 'Roma' }, /prezzo fisso/],
  disdetta_contratto: [{ tipo: 'telefonia', fornitore: 'Operatore della fibra', motivo_tlc: 'chiudo', data_firma: '2024-03-12', durata_mesi: 24, rinnovo: true, canale: 'negozio', documento: true, oggi: OGGI }, /## Lettera/],
  affitto_casa: [{ ruolo: 'inquilino', situazione: 'disdetta', tipo_contratto: 'libero', inizio: '2023-05-01', registrato: 'si', canone: 820, data_disdetta: '2026-10-20', motivo_disdetta: 'nessuno', oggi: OGGI }, /disdetta/i],
  condominio: [{ caso: 'impugnare', vizio: 'convocazione', voto: 'assente', data_assemblea: '2026-10-20', data_comunicazione: '2026-11-03', mediazione: 'no', oggi: OGGI }, /30 giorni/],
  progetti_pnrr_comune: [{ comune: 'Treviso' }, /PNRR/],
  dove_vanno_le_tasse: [{ modo: 'stima', tipo: 'dipendente', reddito: 28000, comune: 'Roma' }, /IRPEF netta/],
  chi_mi_rappresenta: [{ comune: 'Treviso' }, /Comune di Treviso/],
  detrazioni_lavori_casa: [{ anno: '2026', immobile: 'principale', titolo: 'proprietario', condominio: false, bonifico: true, ristrutturazione: 28000, oggi: OGGI }, /10 rate/],
  disabilita_diritti: [{ chi: 'persona', eta: 45, provincia: 'MI', stato: 'ottenuto', invalidita: 100, handicap: 'comma3', accompagnamento: true, oggi: OGGI }, /accompagnamento/i],
  cartella_esattoriale: [{ tipo_atto: 'cartella', materia: 'bollo', data_notifica: '2026-11-20', anno: 2021, importo: 312.5, pagato: 'no', annullato: 'no', atti_prima: 'no', documento: true, oggi: OGGI }, /prescritt/],
  diritti_sanita: [{ caso: 'cartella', chi: 'io', struttura: 'pubblica', formato: 'digitale', data_richiesta: '2026-11-20', ricevuto: 'no', ente_nome: 'asl bari', documento: true, oggi: OGGI }, /7 giorni/],
  eredita: [{ data_decesso: '2026-10-20', legame: 'figlio', testamento: 'no', coniuge: true, figli: 2, immobili: true, conti: true, possesso: true, intenzione: 'accettare', oggi: OGGI }, /dichiarazione di successione/i],
  come_si_vota: [{ tipo: 'politiche', cittadinanza: 'italiana', eta: 21, estero: 'no', fuori_sede: 'studio', mesi_fuori: 10, dal: '2026-09-15', tessera: 'piena', comune: 'Roma', comune_domicilio: 'Bologna', oggi: OGGI }, /31 dicembre 2026/],
  diritti_lavoro: [{ caso: 'licenziamento', tipo_licenziamento: 'disciplinare', forma_scritta: true, motivi_indicati: true, data_ricezione: '2026-11-20', dipendenti: 'oltre15', data_assunzione: '2019-04-01', provincia: 'BO', oggi: OGGI }, /60 giorni/],
  problemi_banca: [{ caso: 'reclamo', servizio: 'altro', data_fatti: '2026-06-10', importo_richiesto: 380, giudice: false, data_reclamo: '2026-09-15', risposta: 'no', oggi: OGGI }, /Arbitro Bancario Finanziario/],
  rischi_territorio: [{ comune: 'Pozzuoli' }, /Zona sismica/],
  scuole_comune: [{ comune: 'Treviso' }, /edifici delle scuole statali/],
};

test('tools/list: i diciannove strumenti nuovi, in sola lettura, con schema e scheda', () => {
  const nomi = gestisci({ jsonrpc: '2.0', id: 1, method: 'tools/list' }).result.tools.map((t) => t.name);
  for (const n of Object.keys(CASI)) assert.ok(nomi.includes(n), n);
  for (const t of TOOLS.filter((x) => x.name in CASI)) {
    assert.equal(t.annotations.readOnlyHint, true, t.name);
    assert.equal(t.inputSchema.type, 'object', t.name);
    assert.ok(t.description.length > 120, t.name);
    assert.ok(!/claude|anthropic/i.test(t.description), t.name);
    for (const k of ['nome', 'codice_fiscale', 'indirizzo', 'iban', 'recapito']) assert.ok(!(k in (t.inputSchema.properties || {})), `${t.name}: ${k}`);
  }
  assert.equal(SCHEDE_STRUMENTI.length, 19);
});

for (const [nome, [args, atteso]] of Object.entries(CASI)) {
  test(`${nome}: risposta con fonti e link allo strumento`, () => {
    const r = chiama(nome, args);
    assert.ok(!r.isError, r.content?.[0]?.text);
    const t = r.content[0].text;
    assert.ok(t.length > 200, t);
    assert.match(t, atteso);
    assert.match(t, /https:\/\/[^\s]+/);
    assert.match(t, /agenti-civici\//);
    assert.ok(r.structuredContent);
  });
}

test('chi_mi_rappresenta: nessuna lista e nessun gruppo politico nei dati restituiti', () => {
  const r = chiama('chi_mi_rappresenta', { comune: 'Bari', provincia: 'BA' });
  const visita = (x) => {
    if (Array.isArray(x)) return x.forEach(visita);
    if (x && typeof x === 'object') {
      for (const [k, v] of Object.entries(x)) {
        if (['lista', 'gruppo', 'partito'].includes(k)) assert.ok(!v, `${k}: ${v}`);
        visita(v);
      }
    }
  };
  visita(r.structuredContent);
  assert.ok(!/\bpartit[oi]\b/i.test(r.content[0].text));
});

test('Comuni con lo stesso nome: chiede la provincia', () => {
  const r = chiama('rischi_territorio', { comune: 'Castro' });
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /Castro \(BG\).*Castro \(LE\)/);
  assert.match(chiama('rischi_territorio', { comune: 'Castro', provincia: 'LE' }).content[0].text, /Castro \(LE, Puglia\)/);
});

test('dati mancanti: lo strumento dice cosa serve invece di inventare', () => {
  assert.match(chiama('dove_vanno_le_tasse', {}).content[0].text, /serve/i);
  assert.equal(chiama('confronta_bollette', { fornitura: 'gas', consumo_gas: 1000 }).isError, true);
  assert.equal(chiama('calcola_imu', { immobili: [] }).isError, true);
  assert.match(chiama('scuole_comune', { codice_scuola: 'RMIC8DZ00R' }).content[0].text, /RMIC8DZ00R/);
});

test('search trova le schede dei nuovi strumenti', () => {
  const r = gestisci({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'search', arguments: { query: 'IMU aliquote' } } }).result;
  assert.ok(r.structuredContent.results.some((x) => x.id === 'strumento:imu'));
});

test('scheda_comune: la scheda di Per te, con i riquadri degli strumenti e gli aiuti se ci sono le risposte', () => {
  const r = chiama('scheda_comune', { comune: 'Treviso', eta: '30-59', partner: true, figli_sotto_3: 1, isee: '25000', oggi: '2026-12-05' });
  const t = r.content[0].text;
  assert.match(t, /^Treviso \(TV\), Veneto\./);
  assert.match(t, /Assegno unico e universale per i figli: probabile/);
  assert.match(t, /Addizionali IRPEF/);
  assert.match(t, /Prefettura di Treviso/);
  assert.match(t, /per-te\//);
  assert.ok(!/\.\. /.test(t));
  const senza = chiama('scheda_comune', { comune: 'Treviso' }).content[0].text;
  assert.match(senza, /aiuti nazionali e \d+ del Veneto da controllare/);
  assert.match(chiama('scheda_comune', { comune: 'Castro' }).content[0].text, /Indica la provincia/);
});
