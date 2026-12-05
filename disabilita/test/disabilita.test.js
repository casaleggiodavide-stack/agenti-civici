// Disabilità: riforma per provincia, prestazioni INPS 2026, permessi e congedo, auto, fisco, scuola, scadenze.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaDisabilita, testo, procedura, faseProvincia, veicoloNeiLimiti, aggiungiMesi, euro, FONTI, VERIFICATO, PROVINCE } from '../src/regole.js';
import { DOMANDE, SEZIONI } from '../src/domande.js';

const OGGI = '2026-12-05';
const val = (p, oggi = OGGI) => valutaDisabilita(p, { oggi });
const voce = (e, id) => e.sezioni.flatMap((s) => s.voci).find((v) => v.id === id);
const req = (v, parola) => v.requisiti.find((r) => r.testo.includes(parola));

test('riforma: Milano dal 1° marzo 2026 nuova procedura, Napoli ancora la vecchia fino al 31 dicembre 2026', () => {
  assert.equal(procedura('MI', 45, OGGI).tipo, 'nuova');
  assert.equal(procedura('MI', 45, '2026-02-15').tipo, 'vecchia', 'prima del 1° marzo 2026 Milano non era nella sperimentazione');
  assert.equal(procedura('NA', 45, OGGI).tipo, 'vecchia');
  assert.equal(procedura('BS', 45, '2025-01-01').tipo, 'nuova', 'Brescia è nella prima fase');
  assert.equal(procedura('GE', 30, '2025-09-29').tipo, 'vecchia');
  assert.equal(procedura('GE', 30, '2025-09-30').tipo, 'nuova', 'Genova dal 30 settembre 2025');
});

test('riforma: dal 1° gennaio 2027 vale in tutta Italia; dai 70 anni procedura di prima anche nelle province della riforma', () => {
  assert.equal(procedura('NA', 45, '2027-01-01').tipo, 'nuova');
  assert.equal(procedura('RM', 72, OGGI).tipo, 'over70');
  assert.equal(procedura(null, 40, OGGI).tipo, null);
  const e = val({ provincia: 'NA', eta: 50, stato: 'in_attesa', data_certificato: '2026-11-20' });
  const s = e.scadenze.find((x) => x.titolo.startsWith('Domanda all\'INPS'));
  assert.equal(s.data, '2027-02-18', '90 giorni dal certificato');
  assert.ok(e.scadenze.some((x) => x.data === '2027-01-01'), 'in calendario il passaggio alla riforma');
});

test('le 60 province della sperimentazione, divise in tre fasi e tutte con un nome', () => {
  const sigle = FONTI.province_riforma.fasi.flatMap((f) => f.sigle);
  assert.equal(sigle.length, 60);
  assert.equal(new Set(sigle).size, 60);
  const nomi = new Map(PROVINCE);
  for (const s of sigle) assert.ok(nomi.has(s), `manca il nome della provincia ${s}`);
  assert.equal(faseProvincia('an').dal, '2026-03-01', 'Ancona nella terza fase (scheda INPS aggiornata il 5/6/2026)');
  assert.equal(faseProvincia('NA'), null);
});

test('pensione di inabilità 2026: 100%, 18-66 anni, reddito fino a 20.029,55 €', () => {
  const base = { eta: 40, invalidita: 100, reddito: 20029.55 };
  const ok = voce(val(base), 'pensione_inabilita');
  assert.equal(ok.esito, 'si');
  assert.equal(ok.importo.mensile, 340.71);
  assert.equal(ok.importo.annuo, 4429.23, '13 mensilità');
  assert.equal(voce(val({ ...base, reddito: 20029.56 }), 'pensione_inabilita').esito, 'no');
  assert.equal(voce(val({ ...base, eta: 67 }), 'pensione_inabilita').esito, 'no', 'a 67 anni diventa assegno sociale');
  assert.equal(voce(val({ ...base, invalidita: 99 }), 'pensione_inabilita').esito, 'no');
  assert.equal(voce(val({ eta: 40, invalidita: 100 }), 'pensione_inabilita').esito, 'dato', 'senza reddito serve un dato');
});

test('assegno mensile: dal 74% al 99%, reddito fino a 5.852,21 €, si può lavorare sotto il limite', () => {
  const base = { eta: 52, invalidita: 74, reddito: 5000, lavora: 'no' };
  assert.equal(voce(val(base), 'assegno_mensile').esito, 'si');
  assert.equal(voce(val({ ...base, invalidita: 73 }), 'assegno_mensile').esito, 'no');
  assert.equal(voce(val({ ...base, reddito: 5852.22 }), 'assegno_mensile').esito, 'no');
  assert.equal(voce(val({ ...base, lavora: 'dipendente_privato', reddito: 5800 }), 'assegno_mensile').esito, 'si', 'art. 12-ter d.l. 146/2021');
  assert.equal(voce(val({ ...base, lavora: 'dipendente_privato', reddito: 9000 }), 'assegno_mensile').esito, 'no');
});

test('accompagnamento: 551,53 € (rettifica del messaggio 628/2026), senza reddito; niente con ricovero gratuito', () => {
  const v = voce(val({ eta: 80, invalidita: 100, accompagnamento: true, ricoverato: false, reddito: 50000 }), 'accompagnamento');
  assert.equal(v.esito, 'si');
  assert.equal(v.importo.mensile, 551.53);
  assert.equal(voce(val({ eta: 80, invalidita: 100, accompagnamento: true, ricoverato: true }), 'accompagnamento').esito, 'no');
  const minore = voce(val({ eta: 5, accompagnamento: true, ricoverato: false }), 'accompagnamento');
  assert.equal(minore.esito, 'si', 'per i minori non serve la percentuale');
});

test('indennità di frequenza: sotto i 18 anni, frequenza, reddito; incompatibile con l\'accompagnamento', () => {
  const base = { eta: 7, difficolta_minore: true, frequenta: true, reddito: 0, accompagnamento: false, ricoverato: false };
  assert.equal(voce(val(base), 'indennita_frequenza').esito, 'si');
  assert.equal(voce(val({ ...base, accompagnamento: true }), 'indennita_frequenza').esito, 'no');
  assert.equal(voce(val({ ...base, frequenta: false }), 'indennita_frequenza').esito, 'no');
  assert.equal(voce(val({ ...base, eta: 18 }), 'indennita_frequenza'), undefined, 'dai 18 anni non compare');
});

test('incremento al milione: fino a 407,58 € al mese con reddito zero, calcolo sul reddito personale', () => {
  const zero = voce(val({ eta: 30, invalidita: 100, reddito: 0, coniugato: false }), 'incremento');
  assert.equal(zero.esito, 'si');
  assert.equal(zero.importo.mensile, 407.58);
  const meta = voce(val({ eta: 30, invalidita: 100, reddito: 3000, coniugato: false }), 'incremento');
  assert.equal(meta.importo.mensile, 176.81, '(9.727,77 - 3.000 - 4.429,23) / 13');
  assert.equal(voce(val({ eta: 30, invalidita: 100, reddito: 6000, coniugato: false }), 'incremento').esito, 'no');
  assert.equal(voce(val({ eta: 66, invalidita: 100, reddito: 0, coniugato: false }), 'incremento').esito, 'no', 'la tabella M.5 punto 1 vale fino a 65 anni');
  assert.equal(voce(val({ eta: 30, invalidita: 100, reddito: 0, coniugato: true }), 'incremento').esito, 'dato', 'se sposato serve il reddito del coniuge');
});

test('ciechi e sordi: importi 2026 con le rettifiche del messaggio 628/2026', () => {
  const ass = voce(val({ eta: 50, cecita: 'assoluta', reddito: 1000, ricoverato: false }), 'ciechi_assoluti');
  assert.equal(ass.importo.mensile, 1433.44, '368,46 + 1.064,98');
  const par = voce(val({ eta: 50, cecita: 'parziale', reddito: 1000 }), 'ciechi_parziali');
  assert.equal(par.importo.mensile, 577.85, '340,71 + 237,14');
  const comunicazione = voce(val({ eta: 10, sordita: true }), 'sordi_comunicazione');
  assert.equal(comunicazione.esito, 'si');
  assert.equal(comunicazione.importo.mensile, 272.13);
});

test('permessi del familiare: 104 grave, dipendente, entro il secondo grado; il terzo grado solo se gli altri mancano', () => {
  const base = { chi: 'familiare', eta: 78, handicap: 'comma3', fam_lavora: 'dipendente_privato', fam_parentela: 'figlio', ricoverato: false };
  assert.equal(voce(val(base), 'permessi_familiare').esito, 'si');
  assert.equal(voce(val({ ...base, handicap: 'comma1' }), 'permessi_familiare').esito, 'no');
  assert.equal(voce(val({ ...base, fam_lavora: 'autonomo' }), 'permessi_familiare').esito, 'no');
  assert.equal(voce(val({ ...base, ricoverato: true }), 'permessi_familiare').esito, 'no');
  assert.equal(voce(val({ ...base, fam_parentela: 'terzo_grado' }), 'permessi_familiare').esito, 'dato');
  assert.equal(voce(val({ ...base, fam_parentela: 'terzo_grado', fam_altri_impediti: true }), 'permessi_familiare').esito, 'si');
  assert.equal(voce(val({ ...base, fam_parentela: 'altro' }), 'permessi_familiare').esito, 'no');
});

test('congedo straordinario: convivenza, ordine dei familiari, 2 anni al massimo, risposta entro 30 giorni', () => {
  const base = { chi: 'familiare', eta: 78, handicap: 'comma3', fam_lavora: 'dipendente_privato', fam_parentela: 'figlio', fam_convive: true, fam_prima_impediti: true, ricoverato: false, fam_congedo_giorni: 120, fam_data_richiesta: '2026-12-01' };
  const e = val(base);
  assert.equal(voce(e, 'congedo_straordinario').esito, 'si');
  assert.ok(req(voce(e, 'congedo_straordinario'), 'restano 610'));
  assert.equal(e.scadenze.find((s) => s.titolo.includes('congedo')).data, '2026-12-31');
  assert.equal(voce(val({ ...base, fam_convive: false }), 'congedo_straordinario').esito, 'no');
  assert.equal(voce(val({ ...base, fam_congedo_giorni: 730 }), 'congedo_straordinario').esito, 'no');
  assert.equal(voce(val({ ...base, fam_parentela: 'coniuge', fam_prima_impediti: undefined }), 'congedo_straordinario').esito, 'si', 'il coniuge convivente viene per primo');
  const genitore = voce(val({ ...base, eta: 10, fam_parentela: 'genitore', fam_convive: undefined }), 'congedo_straordinario');
  assert.ok(!genitore.requisiti.some((r) => r.testo.startsWith('Il familiare convive')), 'per i genitori la convivenza non serve');
  assert.equal(genitore.esito, 'si');
});

test('lavoratore con disabilità grave: permessi, sede vicina, lavoro agile; collocamento mirato oltre il 45%', () => {
  const e = val({ chi: 'persona', eta: 45, handicap: 'comma3', lavora: 'dipendente_pubblico', invalidita: 70 });
  for (const id of ['permessi_persona', 'sede_persona', 'agile_persona', 'sede_pubblico']) assert.equal(voce(e, id).esito, 'si', id);
  assert.equal(voce(val({ chi: 'persona', eta: 30, invalidita: 46, lavora: 'no' }), 'collocamento').esito, 'si');
  assert.equal(voce(val({ chi: 'persona', eta: 30, invalidita: 45, lavora: 'no' }), 'collocamento').esito, 'no', 'serve più del 45%');
  assert.equal(voce(val({ chi: 'persona', eta: 50, invalidita: 74, lavora: 'dipendente_privato', malattia_cronica: true }), 'congedo_malattia').esito, 'si');
});

test('auto: limiti di cilindrata e potenza, categorie, una volta ogni 4 anni', () => {
  assert.equal(veicoloNeiLimiti('benzina', 2000, null), true);
  assert.equal(veicoloNeiLimiti('ibrido_benzina', 2001, null), false);
  assert.equal(veicoloNeiLimiti('diesel', 2800, null), true);
  assert.equal(veicoloNeiLimiti('elettrico', null, 151), false);
  assert.equal(veicoloNeiLimiti('elettrico', null, null), null);
  const base = { eta: 45, auto: 'compra', limitazione: 'grave_deambulazione', alimentazione: 'benzina', cilindrata: 1400, intestatario: 'persona' };
  assert.equal(voce(val(base), 'iva_auto').esito, 'si');
  assert.equal(voce(val({ ...base, intestatario: 'altro' }), 'iva_auto').esito, 'no');
  const recente = val({ ...base, data_ultimo_acquisto: '2024-03-01' });
  assert.equal(voce(recente, 'iva_auto').esito, 'no', 'meno di 4 anni dall\'ultimo acquisto agevolato');
  assert.equal(recente.scadenze.find((s) => s.titolo.includes('altra auto')).data, '2028-03-01');
  assert.equal(voce(val({ ...base, limitazione: 'motoria', handicap: 'comma1' }), 'iva_auto').esito, 'dato', 'serve sapere se l\'auto è adattata');
  assert.equal(voce(val({ ...base, limitazione: 'psichica', accompagnamento: false }), 'iva_auto').esito, 'no');
  assert.equal(voce(val(base), 'detrazione_auto').importo.una_tantum, 3434.44, '19% di 18.075,99 €');
  assert.equal(voce(val({ ...base, limitazione: undefined, sordita: true }), 'bollo_auto').esito, 'forse');
});

test('ricorso entro 6 mesi dalla comunicazione del verbale, anche a fine mese', () => {
  assert.equal(aggiungiMesi('2026-08-31', 6).toISOString().slice(0, 10), '2027-02-28');
  const e = val({ stato: 'ottenuto', data_verbale: '2026-07-15', contesta: true });
  assert.equal(voce(e, 'ricorso').esito, 'si');
  assert.equal(e.scadenze.find((s) => s.titolo.includes('ricorso')).data, '2027-01-15');
  const tardi = val({ stato: 'ottenuto', data_verbale: '2026-05-01', contesta: true });
  assert.equal(voce(tardi, 'ricorso').esito, 'no', 'i 6 mesi sono passati il 1° novembre 2026');
  assert.equal(voce(val({ stato: 'ottenuto', contesta: false }), 'ricorso'), undefined);
});

test('CUDE, revisione, scuola e ticket: scadenze e codici', () => {
  const e = val({ eta: 7, stato: 'ottenuto', handicap: 'comma3', deambulazione: true, cude: true, data_cude: '2022-03-10', data_revisione: '2027-06-30', scuola: 'primo_ciclo', nuova_certificazione: true });
  assert.equal(voce(e, 'cude').esito, 'si');
  assert.equal(e.scadenze.find((s) => s.titolo.includes('CUDE')).data, '2027-03-10', '5 anni dal rilascio');
  assert.ok(e.scadenze.some((s) => s.data === '2027-06-30' && s.titolo.includes('Revisione')));
  assert.equal(e.scadenze.find((s) => s.titolo.includes('PEI')).data, '2027-10-15');
  assert.equal(voce(e, 'sostegno').esito, 'si');
  assert.match(voce(val({ invalidita: 100, accompagnamento: true }), 'ticket').sintesi, /C02/);
  assert.match(voce(val({ invalidita: 70 }), 'ticket').sintesi, /C03/);
  assert.equal(voce(val({ invalidita: 50 }), 'ticket').esito, 'no');
});

test('verdetto, testo semplice e fonti: niente pareri, fonti con indirizzo, date in italiano', () => {
  const vuoto = val({});
  assert.equal(vuoto.verdetto.titolo, 'Rispondi alle domande');
  const e = val({ chi: 'persona', eta: 45, provincia: 'MI', stato: 'ottenuto', invalidita: 100, accompagnamento: true, ricoverato: false, reddito: 0, coniugato: false });
  assert.equal(e.verdetto.tono, 'si');
  assert.match(e.verdetto.testo, /1\.299,82 €/, '340,71 + 551,53 + 407,58');
  const t = testo(e);
  assert.match(t, /Pensione di inabilità/);
  assert.match(t, /non un parere medico o legale/);
  assert.match(t, /1° marzo 2026/);
  for (const f of e.fonti) assert.match(f.url, /^https:\/\//);
  assert.equal(euro(5852.21), '5.852,21 €');
});

test('dati preparati: fonti.js coerente con fonti.json, domande valide', () => {
  const json = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf-8'));
  assert.equal(VERIFICATO, json.verificato_il);
  assert.deepEqual(FONTI.importi_2026, json.importi_2026, 'rilancia scripts/disabilita-dati.py');
  assert.deepEqual(FONTI.norme, json.norme);
  assert.equal(FONTI.importi_2026.accompagnamento.mensile, 551.53);
  assert.equal(FONTI.importi_2026.pensione_inabilita.limite_reddito, 20029.55);
  assert.equal(FONTI.importi_2026.assegno_mensile.limite_reddito, 5852.21);
  for (const n of Object.values(FONTI.norme)) assert.match(n.url, /^https:\/\/www\.(normattiva|inps|regione\.piemonte)\.it\//);
  const sezioni = new Set(SEZIONI.map((s) => s.id));
  const ids = new Set();
  for (const d of DOMANDE) {
    assert.ok(sezioni.has(d.sezione), `${d.id}: sezione ${d.sezione}`);
    assert.ok(!ids.has(d.id), `domanda doppia ${d.id}`);
    ids.add(d.id);
  }
  // ogni «serve un dato» deve rimandare a una domanda che esiste
  const e = val({ chi: 'familiare', stato: 'ottenuto', auto: 'compra', barriere: true, scuola: 'primo_ciclo' });
  for (const v of e.sezioni.flatMap((s) => s.voci)) for (const r of v.requisiti || []) if (r.dato) assert.ok(ids.has(r.dato), `${v.id}: dato ${r.dato} senza domanda`);
  // nessun dato personale chiesto
  for (const vietato of ['nome', 'codice_fiscale', 'indirizzo', 'telefono', 'iban']) assert.ok(!ids.has(vietato));
});
