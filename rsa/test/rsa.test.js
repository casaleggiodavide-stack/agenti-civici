import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valutaAssistenza, contoRetta, prestazioneUniversale, componenteFiglio, fiscoRetta, scala, num, testo, riquadroPerTe, FONTI, IMPORTI, VERIFICATO } from '../src/regole.js';
import { SEZIONI, DOMANDE } from '../src/domande.js';
import { lettera, oggetto, TITOLI } from '../src/documento.js';

const OGGI = '2026-12-19';
const valuta = (s, oggi = OGGI) => valutaAssistenza(s, { oggi });
const giorno = (s) => new Date(`${s}T12:00:00Z`);
const scadenza = (e, regola) => e.scadenze.find((x) => x.regola === regola)?.data;

test('le fonti: il modulo generato coincide con fonti.json, ogni norma ha titolo e indirizzo', () => {
  const f = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(f.verificato_il, VERIFICATO);
  assert.deepEqual(f.importi, IMPORTI);
  assert.equal(f.regole.length, Object.keys(FONTI.regole).length);
  for (const r of f.regole) {
    assert.equal(FONTI.regole[r.id].testo, r.testo);
    assert.match(r.norma.url, /^https:\/\//);
    assert.doesNotMatch(r.testo, /\{|undefined/);
  }
});

test('senza risposte: dice da dove si comincia e non inventa niente', () => {
  const e = valuta({});
  assert.equal(e.verdetto.tono, 'dato');
  assert.equal(e.conto, null);
  assert.equal(e.lettere.length, 0);
  assert.ok(e.passi.length >= 2);
});

test('il conto della retta al giorno: quota annua meno pensione e accompagnamento', () => {
  const c = contoRetta({ unita: 'giorno', quota_ospite: 62, pensione: 1150, accompagnamento: 'si' });
  assert.equal(c.annua, 22630);
  assert.equal(c.totale, 14950 + 6618.36);
  assert.equal(c.resta, 1061.64);
  assert.equal(c.restaMese, 88.47);
  assert.equal(c.avanza, 0);
});

test('il conto al mese: 12 mensilità senza tredicesima, spese personali, Comune e altri aiuti', () => {
  const c = contoRetta({ unita: 'mese', quota_ospite: 2000, pensione: 1000, tredicesima: false, accompagnamento: 'no', spese_personali: 100, contributo_comune: 300, altri_aiuti: 150, altri_redditi: 1200 });
  assert.equal(c.annua, 24000);
  assert.equal(c.totale, 12000 + 1200 + 3600 + 1800);
  assert.equal(c.resta, 24000 + 1200 - 18600);
});

test('se manca la pensione il resto non si calcola; se le entrate bastano dice quanto avanza', () => {
  assert.equal(contoRetta({ unita: 'giorno', quota_ospite: 60 }).resta, null);
  assert.equal(contoRetta({ unita: 'giorno' }), null);
  assert.equal(contoRetta({ unita: 'giorno', quota_ospite: 0 }), null);
  const c = contoRetta({ unita: 'mese', quota_ospite: 1000, pensione: 2000 });
  assert.equal(c.resta, 0);
  assert.equal(c.avanza, 14000);
  const v = valuta({ momento: 'dentro', unita: 'giorno', quota_ospite: 60 }).verdetto;
  assert.equal(v.tono, 'dato');
  assert.match(v.titolo, /manca la pensione/);
});

test('la ASL sotto la metà è un segnale da chiarire, dalla metà in su è in regola', () => {
  const base = { momento: 'dentro', struttura: 'convenzionata', unita: 'giorno', pensione: 900 };
  const sotto = valuta({ ...base, quota_ospite: 60, quota_asl: 45 });
  assert.ok(sotto.voci.some((x) => x.esito === 'forse' && /42,9%/.test(x.titolo)));
  const pari = valuta({ ...base, quota_ospite: 60, quota_asl: 60 });
  assert.ok(pari.voci.some((x) => x.esito === 'si' && /50%/.test(x.titolo)));
});

test('prestazione universale: tutti i requisiti, 80 anni e 6.000 euro compresi', () => {
  const s = { momento: 'casa', eta: 80, isee: 6000, accompagnamento: 'si', gravissimo: true };
  assert.equal(prestazioneUniversale(s, giorno(OGGI)).esito, 'forse');
  assert.match(prestazioneUniversale(s, giorno(OGGI)).testo, /entro il 31 dicembre 2026/);
  assert.equal(prestazioneUniversale({ ...s, eta: 79 }, giorno(OGGI)).esito, 'no');
  assert.equal(prestazioneUniversale({ ...s, momento: 'dentro' }, giorno(OGGI)).esito, 'no');
  assert.equal(prestazioneUniversale({ ...s, gravissimo: false }, giorno(OGGI)).esito, 'no');
  assert.equal(prestazioneUniversale({ ...s, isee: undefined }, giorno(OGGI)).esito, 'dato');
});

test('prestazione universale: tra 6.000 e 12.000 euro cita la proposta, che non è legge; dal 2027 chiede di controllare', () => {
  const s = { momento: 'casa', eta: 85, isee: 9000, accompagnamento: 'si', gravissimo: true };
  const p = prestazioneUniversale(s, giorno(OGGI));
  assert.equal(p.proposta, true);
  assert.match(p.testo, /non è legge/);
  assert.equal(prestazioneUniversale({ ...s, isee: 12001 }, giorno(OGGI)).esito, 'no');
  assert.match(prestazioneUniversale({ ...s, isee: 3000 }, giorno('2027-01-02')).titolo, /prolungata/);
  assert.equal(valuta({ ...s, isee: 3000 }, '2027-01-02').scadenze.length, 0);
});

test('componente aggiuntiva: la formula dell\'allegato 2 del d.P.C.M. 159/2013', () => {
  const c = componenteFiglio({ ise: 28000, nucleo: 3, coniuge: false });
  assert.equal(c.scalaFiglio, 2.04);
  assert.equal(c.scalaGenitore, 1.5);
  assert.equal(c.aggiunta, Math.round(((28000 / 2.04 - 9000) * 0.2 / 1.5) * 100) / 100);
  assert.equal(componenteFiglio({ ise: 9000, nucleo: 1 }).aggiunta, 0);
  assert.equal(componenteFiglio({ ise: 20000, nucleo: 1, coniuge: true }).scalaGenitore, 2.07);
  assert.equal(componenteFiglio({ ise: 20000 }), null);
  assert.equal(scala(6), 3.2);
});

test('le date: 30 giorni alla ASL, 15 per l\'opposizione, 60 per il TAR con la pausa di agosto', () => {
  assert.equal(scadenza(valuta({ momento: 'casa', uvm: 'chiesta', data_uvm: '2026-12-01' }), 'termine'), '2026-12-31');
  assert.equal(scadenza(valuta({ momento: 'casa', uvm: 'negata', data_uvm_no: '2026-12-10' }), 'opposizione_asl'), '2026-12-25');
  const tar = (d) => scadenza(valuta({ momento: 'dentro', comune_domanda: 'negata', data_comune_no: d }), 'tar');
  assert.equal(tar('2026-11-20'), '2027-01-19');
  // 20 luglio + 60 giorni senza agosto = 19 ottobre
  assert.equal(tar('2026-07-20'), '2026-10-19');
  assert.equal(scadenza(valuta({ momento: 'casa', data_dimissione: '2026-12-10' }), 'adi_tutelare'), '2027-01-09');
});

test('dopo 30 giorni senza risposta il primo messaggio è il ritardo della ASL; l\'opposizione scaduta lo dice', () => {
  assert.match(valuta({ momento: 'inizio', uvm: 'chiesta', data_uvm: '2026-11-03' }).verdetto.titolo, /in ritardo/);
  assert.match(valuta({ momento: 'casa', uvm: 'negata', data_uvm_no: '2026-11-01' }).verdetto.titolo, /sono finiti/);
  assert.match(valuta({ momento: 'casa', uvm: 'negata', data_uvm_no: '2026-12-10' }).verdetto.titolo, /entro il 25 dicembre 2026/);
});

test('soldi chiesti ai figli: senza firma no, come garante forse, per conto dell\'ospite no, senza dato si chiede', () => {
  const v = (firma) => valuta({ momento: 'dentro', richiesta_figli: 'struttura', firma });
  assert.equal(v('nessuna').verdetto.tono, 'si');
  assert.equal(v('rappresentante').verdetto.tono, 'si');
  assert.equal(v('garante').verdetto.tono, 'forse');
  assert.equal(v(undefined).verdetto.tono, 'dato');
  assert.equal(v('non_so').verdetto.tono, 'dato');
  assert.equal(v('nessuna').lettere[0], 'figli');
  assert.equal(valuta({ momento: 'dentro' }).figli, null);
});

test('demenza: orientamenti senza promesse, con la modifica in discussione e l\'accompagnamento', () => {
  const e = valuta({ momento: 'dentro', demenza: true, accompagnamento: 'si' });
  const v = e.voci.find((x) => /questione aperta/.test(x.titolo));
  assert.equal(v.esito, 'forse');
  assert.match(v.spiegazione, /La diagnosi da sola non basta/);
  assert.ok(e.voci.some((x) => /non è legge/.test(x.spiegazione)));
  assert.ok(e.voci.some((x) => /Attenzione all'accompagnamento/.test(x.titolo)));
  assert.ok(!valuta({ momento: 'dentro', demenza: false }).voci.some((x) => /questione aperta/.test(x.titolo)));
});

test('le tasse: deduzione con la 104 anche per chi non è a carico, detrazione al 19% sopra 129,11 euro', () => {
  assert.equal(fiscoRetta({ chi_paga: 'familiare', a_carico: false, disabilita_104: true, spesa_sanitaria: 8000 }).euro, 8000);
  assert.equal(fiscoRetta({ chi_paga: 'persona', disabilita_104: false, spesa_sanitaria: 8000 }).euro, Math.round((8000 - 129.11) * 19) / 100);
  assert.equal(fiscoRetta({ chi_paga: 'persona', disabilita_104: false, spesa_sanitaria: 100 }).euro, 0);
  assert.equal(fiscoRetta({ chi_paga: 'familiare', a_carico: false, disabilita_104: false, spesa_sanitaria: 8000 }).tipo, 'nessuna');
  assert.equal(fiscoRetta({ chi_paga: 'persona', disabilita_104: 'non_so' }).esito, 'dato');
  assert.equal(fiscoRetta({ chi_paga: 'persona' }), null);
});

test('numeri scritti all\'italiana; i negativi e le parole non passano', () => {
  assert.equal(num('1.150,50'), 1150.5);
  assert.equal(num('62 €'), 62);
  assert.equal(num(-5), null);
  assert.equal(num('boh'), null);
});

test('domande: sezioni valide, segnaposto realistico su ogni numero, visibilità senza errori', () => {
  const sez = new Set(SEZIONI.map((s) => s.id));
  assert.equal(new Set(DOMANDE.map((d) => d.id)).size, DOMANDE.length);
  for (const d of DOMANDE) {
    assert.ok(sez.has(d.sezione), d.id);
    if (d.tipo === 'numero' || d.tipo === 'euro') assert.match(d.segnaposto || '', /^es\. \d/, d.id);
    if (d.tipo === 'scelta') assert.ok(d.opzioni.length > 1, d.id);
    if (d.visibile) d.visibile({});
  }
});

test('le lettere: oggetto, norme giuste, campi vuoti evidenziati, niente HTML dalle risposte, nessun nome del sito', () => {
  const r = { momento: 'dentro', ruolo: 'figlio', nome: '<b>X</b>', unita: 'giorno', quota_ospite: 62, isee: 8000, richiesta_figli: 'struttura', firma: 'nessuna' };
  const e = valuta(r);
  for (const tipo of Object.keys(TITOLI)) {
    const html = lettera(tipo, r, e);
    assert.ok(html.includes('campo-vuoto'), tipo);
    assert.ok(!html.includes('<b>X</b>'), tipo);
    assert.ok(oggetto(tipo, r).length > 20);
    assert.doesNotMatch(html, /polpo|undefined|null|NaN/i);
  }
  assert.match(lettera('comune', r, e), /328/);
  assert.match(lettera('valutazione', r, e), /art\. 21/);
  assert.match(lettera('figli', r, e), /non è un riconoscimento di debito/);
  assert.match(lettera('figli', { ...r, richiesta_figli: 'comune' }, e), /componente aggiuntiva/);
});

test('testo semplice e riquadro «Per te»', () => {
  const t = testo(valuta({ momento: 'cerca', unita: 'giorno', quota_ospite: 62, pensione: 1150, accompagnamento: 'si', uvm: 'fatta' }));
  assert.match(t, /88,47\s€/);
  assert.match(t, /Fonti \(verificate il 19 dicembre 2026\)/);
  assert.doesNotMatch(t, /undefined|\[object|NaN/);
  const q = riquadroPerTe({ istat: '056059', nome: 'Viterbo' });
  assert.equal(q.azioni[0].strumento, 'rsa');
  assert.match(q.testo, /Viterbo/);
  assert.equal(riquadroPerTe(null), null);
});
