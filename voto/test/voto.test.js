// Come si vota: diritto di voto, scadenze dalla data del voto, fuori sede, estero, domicilio, UE, dati.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { comeSiVota, testo, prima, cercaComune, comuneDaRiga, dataDelVoto, ufficioElettorale, FONTI, VERIFICATO, ELEZIONI, VOTI_FISSATI, SCADENZA_LEGISLATURA } from '../src/regole.js';
import { DOMANDE, SEZIONI, argomenti } from '../src/domande.js';

const OGGI = { oggi: '2026-12-05' };
const ROMA = { istat: '058091', nome: 'Roma', sigla: 'RM', regione: '12', pec: 'protocollo.segretariato@pec.comune.roma.it', pec_ufficio: 'protocollo.servizielettorali@pec.comune.roma.it', ufficio: 'Direzione Servizi elettorali', tipo_ufficio: 'e' };
const BOLOGNA = { istat: '037006', nome: 'Bologna', sigla: 'BO', regione: '08' };
const LATINA = { istat: '059011', nome: 'Latina', sigla: 'LT', regione: '12' };
const ADULTO = { comune: ROMA, eta: 40, cittadinanza: 'italiana', estero: 'no', fuori_sede: 'no', tessera: 'ok' };
const v = (persona, elezione) => comeSiVota(persona, elezione, OGGI);
const scad = (e, id) => e.scadenze.find((s) => s.id === id);
const COMUNI = JSON.parse(readFileSync(new URL('../dati/comuni.json', import.meta.url), 'utf-8'));

test('senza elezione serve un dato; ogni elezione dà un esito con fonti ufficiali', () => {
  assert.equal(v(ADULTO, {}).verdetto.tono, 'neutro');
  for (const tipo of Object.keys(ELEZIONI)) {
    const e = v(ADULTO, { tipo, data: '2027-05-23', referendum: 'abrogativo' });
    assert.equal(e.puoiVotare, true, tipo);
    assert.ok(e.fonti.length > 0, tipo);
    assert.ok(e.fonti.every((f) => f.url.startsWith('https://')), tipo);
    assert.ok(testo(e).includes(e.verdetto.titolo), tipo);
  }
  for (const f of Object.values(FONTI)) assert.match(f.url, /^https:\/\/(www\.normattiva\.it|dait\.interno\.gov\.it|indicepa\.gov\.it)\//);
  assert.equal(VERIFICATO, '2026-12-05');
});

test('le scadenze si contano a ritroso dal primo giorno del voto (esempi veri del 2025 e del 2026)', () => {
  // Amministrative 24-25 maggio 2026: cittadini UE entro il 14 aprile 2026 (FAQ del Ministero).
  assert.equal(prima('2026-05-24', 40), '2026-04-14');
  // Referendum 8-9 giugno 2025: opzione dei temporaneamente all'estero entro il 7 maggio 2025 (32° giorno).
  assert.equal(prima('2025-06-08', 32), '2025-05-07');
  const e = v({ ...ADULTO, estero: 'temporaneo', motivo_estero: 'studio', mesi_estero: 6 }, { tipo: 'referendum', referendum: 'abrogativo', data: '2025-06-08' });
  assert.equal(scad(e, 'temp_opzione').data, '2025-05-07');
  assert.equal(scad(e, 'temp_opzione').scaduta, true);
});

test('età: si vota con 18 anni compiuti il primo giorno; a 17 anni serve sapere se li compi in tempo', () => {
  assert.equal(v({ ...ADULTO, eta: 16 }, { tipo: 'comunali', data: '2027-05-23' }).puoiVotare, false);
  const diciassette = v({ ...ADULTO, eta: 17 }, { tipo: 'comunali', data: '2027-05-23' });
  assert.equal(diciassette.puoiVotare, null);
  assert.ok(diciassette.serve.some((s) => s.dato === 'diciotto'));
  assert.equal(v({ ...ADULTO, eta: 17, diciotto: true }, { tipo: 'comunali', data: '2027-05-23' }).puoiVotare, true);
  assert.equal(v({ ...ADULTO, eta: 17, diciotto: false }, { tipo: 'comunali', data: '2027-05-23' }).puoiVotare, false);
});

test('cittadinanza: UE solo comunali ed europee, con i termini di 40 e 90 giorni; fuori UE non si vota', () => {
  const ue = { comune: ROMA, eta: 30, cittadinanza: 'ue', ue_iscritto: false, tessera: 'mai' };
  const com = v(ue, { tipo: 'comunali', data: '2027-05-23' });
  assert.equal(com.puoiVotare, true);
  assert.equal(scad(com, 'ue_comunali').data, '2027-04-13');
  const eur = v(ue, { tipo: 'europee', data: '2029-06-10' });
  assert.equal(scad(eur, 'ue_europee').data, '2029-03-12');
  assert.ok(eur.fonti.some((f) => f.id === 'l18_49'));
  assert.equal(v(ue, { tipo: 'politiche', data: '2027-09-26' }).puoiVotare, false);
  assert.equal(v(ue, { tipo: 'referendum', data: '2027-05-16' }).puoiVotare, false);
  assert.equal(v({ ...ADULTO, cittadinanza: 'altra' }, { tipo: 'comunali', data: '2027-05-23' }).puoiVotare, false);
  // Già iscritto: nessuna scadenza da rispettare.
  assert.equal(scad(v({ ...ue, ue_iscritto: true }, { tipo: 'europee', data: '2029-06-10' }), 'ue_europee'), undefined);
});

test('fuori sede per studio: regione diversa, almeno 9 mesi, domanda entro il 31 dicembre 2026 per i voti del 2027', () => {
  const studente = { ...ADULTO, eta: 21, fuori_sede: 'studio', comune_domicilio: BOLOGNA, mesi_fuori: 10, dal: '2026-09-15' };
  const e = v(studente, { tipo: 'politiche' });
  assert.equal(e.modo, 'fuori_sede');
  assert.equal(scad(e, 'fs_domanda').data, '2026-12-31');
  assert.equal(scad(e, 'fs_domanda').giorniMancanti, 26);
  // Con la data del voto: attestazione entro il 10° giorno prima.
  const conData = v(studente, { tipo: 'referendum', referendum: 'costituzionale', data: '2027-03-21' });
  assert.equal(scad(conData, 'fs_attestazione').data, '2027-03-11');
  // Stessa regione o meno di 9 mesi: si vota nel proprio Comune.
  assert.equal(v({ ...studente, comune_domicilio: LATINA }, { tipo: 'politiche' }).modo, 'seggio');
  assert.equal(v({ ...studente, mesi_fuori: 6 }, { tipo: 'politiche' }).modo, 'seggio');
  // Comunali e regionali: niente voto fuori sede.
  const com = v(studente, { tipo: 'comunali', data: '2027-05-23' });
  assert.equal(com.modo, 'seggio');
  assert.ok(com.fonti.some((f) => f.id === 'faq_fuori_sede_amm'));
});

test('fuori sede dopo il 31 dicembre: 30 giorni dai requisiti ma non oltre il 45° giorno prima del voto', () => {
  const lavoro = { ...ADULTO, fuori_sede: 'lavoro', comune_domicilio: BOLOGNA, mesi_fuori: 12 };
  const presto = comeSiVota({ ...lavoro, dal: '2027-01-10' }, { tipo: 'europee', data: '2027-06-13' }, { oggi: '2027-01-12' });
  assert.equal(scad(presto, 'fs_domanda').data, '2027-02-09');
  const tardi = comeSiVota({ ...lavoro, dal: '2027-04-20' }, { tipo: 'europee', data: '2027-06-13' }, { oggi: '2027-04-21' });
  assert.equal(scad(tardi, 'fs_domanda').data, '2027-04-29'); // 45° giorno prima del 13 giugno, prima dei 30 giorni
  // Era già fuori sede nel 2026 e non ha fatto domanda entro il 31 dicembre: termine passato.
  const scaduto = comeSiVota({ ...lavoro, dal: '2026-03-01' }, { tipo: 'politiche', data: '2027-09-26' }, { oggi: '2027-02-01' });
  assert.equal(scad(scaduto, 'fs_domanda').scaduta, true);
  assert.equal(scaduto.modo, 'seggio');
});

test('fuori sede per cure: almeno 3 mesi che comprendono il voto, domanda entro il 45° giorno prima', () => {
  const cure = { ...ADULTO, fuori_sede: 'cure', comune_domicilio: BOLOGNA, mesi_fuori: 4, comprende_voto: true };
  const e = v(cure, { tipo: 'referendum', referendum: 'abrogativo', data: '2027-05-16' });
  assert.equal(e.modo, 'fuori_sede');
  assert.equal(scad(e, 'fs_domanda').data, '2027-04-01');
  assert.equal(v({ ...cure, mesi_fuori: 2 }, { tipo: 'referendum', data: '2027-05-16' }).modo, 'seggio');
  // Il periodo si ricava da inizio e durata: dal 1/1 per 3 mesi non comprende il 16 maggio.
  assert.equal(v({ ...cure, comprende_voto: undefined, dal: '2027-01-01', mesi_fuori: 3 }, { tipo: 'referendum', data: '2027-05-16' }).modo, 'seggio');
  assert.ok(v({ ...cure, fuori_sede: 'caregiver' }, { tipo: 'europee', data: '2029-06-10' }).fonti.some((f) => f.id === 'l180_8_c5'));
});

test('voto a domicilio: domanda tra il 40° e il 20° giorno, certificato non prima del 45°; comunali solo nel proprio Comune', () => {
  const e = v({ ...ADULTO, eta: 84, casa: true }, { tipo: 'politiche', data: '2027-09-26' });
  assert.equal(scad(e, 'dom_inizio').data, '2027-08-17');
  assert.equal(scad(e, 'dom_fine').data, '2027-09-06');
  assert.equal(scad(e, 'dom_certificato').data, '2027-08-12');
  assert.equal(e.dove.titolo, 'A casa tua');
  assert.equal(scad(v({ ...ADULTO, casa: true, stesso_comune: false }, { tipo: 'comunali', data: '2027-05-23' }), 'dom_fine'), undefined);
  const reg = v({ ...ADULTO, casa: true }, { tipo: 'regionali', data: '2027-05-23' });
  assert.equal(scad(reg, 'dom_fine'), undefined);
  assert.ok(reg.blocchi.find((b) => b.id === 'salute').voci.some((x) => x.esito === 'forse'));
});

test('ospedale, accompagnatore e barriere: dichiarazione entro il 3° giorno, medici ASL nei 3 giorni prima', () => {
  const e = v({ ...ADULTO, ricoverato: true, aiuto_cabina: true, barriere: true }, { tipo: 'europee', data: '2029-06-10' });
  assert.equal(scad(e, 'ospedale').data, '2029-06-07');
  assert.equal(scad(e, 'asl_medici').data, '2029-06-07');
  const ids = e.fonti.map((f) => f.id);
  for (const id of ['dpr361_51', 'dpr361_55', 'l17_2003', 'l15_1991', 'l104_29']) assert.ok(ids.includes(id), id);
  assert.ok(v({ ...ADULTO, aiuto_cabina: true }, { tipo: 'comunali', data: '2027-05-23' }).fonti.some((f) => f.id === 'dpr570_41'));
  assert.equal(scad(v({ ...ADULTO, ricoverato: true, stesso_comune: false }, { tipo: 'comunali', data: '2027-05-23' }), 'ospedale'), undefined);
});

test('AIRE: corrispondenza con busta da spedire entro il 10° giorno; opzione per votare in Italia entro il 31/12/2026', () => {
  const aire = { comune: ROMA, eta: 34, cittadinanza: 'italiana', estero: 'aire' };
  const pol = v(aire, { tipo: 'politiche', data: '2027-09-26' });
  assert.equal(pol.modo, 'corrispondenza');
  assert.equal(scad(pol, 'aire_spedisci').data, '2027-09-16');
  assert.equal(scad(pol, 'aire_plico').data, '2027-09-08');
  assert.equal(scad(pol, 'aire_opzione').data, `${SCADENZA_LEGISLATURA - 1}-12-31`);
  assert.equal(v(aire, { tipo: 'comunali', data: '2027-05-23' }).modo, 'rientro');
  assert.equal(v({ ...aire, estero_ue: true }, { tipo: 'europee', data: '2029-06-10' }).modo, 'consolato');
  assert.equal(v({ ...aire, estero_ue: false }, { tipo: 'europee', data: '2029-06-10' }).modo, 'rientro');
  // Nessuna tessera da rinnovare per chi vota per posta.
  assert.equal(pol.blocchi.find((b) => b.id === 'tessera'), undefined);
});

test('temporaneamente all\'estero: opzione entro il 32° giorno se almeno 3 mesi; europee al consolato entro l\'80° giorno', () => {
  const temp = { ...ADULTO, estero: 'temporaneo', motivo_estero: 'lavoro', mesi_estero: 5 };
  const e = v(temp, { tipo: 'politiche', data: '2027-09-26' });
  assert.equal(e.modo, 'corrispondenza');
  assert.equal(scad(e, 'temp_opzione').data, '2027-08-25');
  assert.equal(v({ ...temp, mesi_estero: 2 }, { tipo: 'politiche', data: '2027-09-26' }).modo, 'rientro');
  const eu = v({ ...temp, estero_ue: true }, { tipo: 'europee', data: '2029-06-09', data_fine: '2029-06-10' });
  assert.equal(scad(eu, 'temp_ue').data, '2029-03-22');
  assert.equal(eu.modo, 'consolato');
  assert.equal(v(temp, { tipo: 'regionali', data: '2027-05-23' }).modo, 'rientro');
});

test('tessera: duplicato, rinnovo e ufficio aperto nei due giorni prima del voto', () => {
  const e = v({ ...ADULTO, tessera: 'persa' }, { tipo: 'comunali', data: '2027-05-23' });
  assert.equal(scad(e, 'tessera_aperto').data, '2027-05-21');
  assert.ok(e.blocchi.find((b) => b.id === 'tessera').voci[0].testo.includes('denuncia'));
  assert.ok(v({ ...ADULTO, tessera: 'mai' }, { tipo: 'comunali', data: '2027-05-23' }).fonti.some((f) => f.id === 'dpr299_7'));
  assert.equal(scad(v(ADULTO, { tipo: 'comunali', data: '2027-05-23' }), 'tessera_aperto'), undefined);
});

test('referendum: quorum per l\'abrogativo, niente quorum per il costituzionale; nessuna indicazione di voto', () => {
  const abr = v(ADULTO, { tipo: 'referendum', referendum: 'abrogativo', data: '2027-05-16' });
  const cost = v(ADULTO, { tipo: 'referendum', referendum: 'costituzionale', data: '2027-03-21' });
  assert.ok(abr.blocchi.find((b) => b.id === 'referendum').voci.some((x) => /quorum/.test(x.titolo)));
  assert.ok(cost.blocchi.find((b) => b.id === 'referendum').voci.some((x) => /niente quorum/i.test(x.titolo)));
  assert.ok(abr.collegamenti.some((l) => l.strumento === 'raccolte-firme'));
  // Data fuori dalla finestra 15 aprile - 15 giugno: avviso.
  assert.ok(v(ADULTO, { tipo: 'referendum', referendum: 'abrogativo', data: '2027-03-21' }).avvertenze.some((a) => /15 aprile/.test(a)));
  // Neutralità: nessun invito a votare in un senso o a non votare.
  const tutto = [abr, cost].map(testo).join(' ').toLowerCase();
  for (const parola of ['vota sì', 'vota no', 'ti consigliamo', 'astieniti', 'partito', 'candidato sindaco']) assert.ok(!tutto.includes(parola), parola);
});

test('data del voto: quella indicata o una ufficiale; a dicembre 2026 nessun voto fissato', () => {
  assert.deepEqual(VOTI_FISSATI.voti, []);
  assert.equal(dataDelVoto({ tipo: 'politiche' }, '2026-12-05').data, null);
  const e = v(ADULTO, { tipo: 'politiche' });
  assert.ok(e.serve.some((s) => s.dato === 'data'));
  assert.equal(e.puoiVotare, true);
  assert.equal(dataDelVoto({ tipo: 'comunali', data: '2027-05-23' }).origine, 'persona');
  assert.ok(v(ADULTO, { tipo: 'comunali', data: '2026-11-15' }).avvertenze.some((a) => /già passata/.test(a)));
});

test('Regioni a statuto speciale: avviso per comunali e regionali', () => {
  const aosta = { ...ADULTO, comune: { istat: '007003', nome: 'Aosta', sigla: 'AO', regione: '02' } };
  const e = v(aosta, { tipo: 'comunali', data: '2027-05-23' });
  assert.ok(e.avvertenze.some((a) => /statuto speciale/.test(a)));
  assert.ok(e.fonti.some((f) => f.id === 'dpr299_2_taa'));
  assert.ok(!v(aosta, { tipo: 'politiche', data: '2027-09-26' }).avvertenze.some((a) => /statuto speciale/.test(a)));
});

test('domande: ogni scelta ha opzioni, le risposte diventano persona ed elezione, nessun dato personale', () => {
  const sezioni = new Set(SEZIONI.map((s) => s.id));
  for (const d of DOMANDE) {
    assert.ok(sezioni.has(d.sezione), d.id);
    if (d.tipo === 'scelta') assert.ok(d.opzioni.length >= 2, d.id);
  }
  for (const vietato of ['nome', 'codice_fiscale', 'indirizzo', 'nascita', 'telefono', 'email']) assert.ok(!DOMANDE.some((d) => d.id === vietato), vietato);
  const { persona, elezione } = argomenti({ tipo: 'europee', data: '2029-06-10', eta: 30, cittadinanza: 'italiana' });
  assert.deepEqual(elezione, { tipo: 'europee', referendum: undefined, data: '2029-06-10', data_fine: undefined });
  assert.equal(persona.tipo, undefined);
  assert.equal(persona.eta, 30);
});

test('dati dei Comuni: tutti i Comuni con codice ISTAT, quasi tutti con la PEC da IndicePA; la ricerca trova Roma e Castro LE', () => {
  assert.ok(COMUNI.comuni.length > 7800);
  assert.ok(COMUNI.comuni.every((c) => /^\d{6}$/.test(c[0]) && c[1] && /^[A-Z]{2}$/.test(c[2]) && COMUNI.regioni[c[3]]));
  const conPec = COMUNI.comuni.filter((c) => /@/.test(c[4])).length;
  assert.ok(conPec / COMUNI.comuni.length > 0.98, `PEC: ${conPec}`);
  assert.ok(COMUNI.comuni.every((c) => c.length === 6 || (c.length === 9 && /@/.test(c[6]) && ['e', 'd'].includes(c[8]))));
  const roma = cercaComune(COMUNI.comuni, 'roma')[0];
  assert.equal(roma.istat, '058091');
  assert.equal(ufficioElettorale(roma).tipo, 'elettorale');
  const castro = cercaComune(COMUNI.comuni, 'Castro LE');
  assert.equal(castro.length, 1);
  assert.equal(castro[0].sigla, 'LE');
  assert.equal(comuneDaRiga(['001272', 'Torino', 'TO', '01', 'x@pec.it', '']).pec_ufficio, '');
  assert.equal(ufficioElettorale({ nome: 'Torino', pec: 'x@pec.it' }).tipo, 'comune');
});
