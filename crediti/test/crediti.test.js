import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FONTI, TIPI, contaInteressi, interessi, prescrizione, giudice, costiDecreto, costiEsecuzione, primaDellaCausa, valutaProva, valutaCredito, transazioneCommerciale, scadenzaPagamento, piuMesi, testo, num } from '../src/regole.js';
import { iso } from '../src/comune/date.js';
import { lettera, pianoRate, destinatario } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';

const OGGI = '2026-12-19';
const O = { oggi: new Date(`${OGGI}T12:00:00`) };
const prestito = { tipo: 'prestito', debitore: 'privato', importo: 900, estero: 'italia', termine: true, data_scadenza: '2025-06-30', ultimo_atto: 'nessuno', prova: 'firmato', beni: true };
const fattura = { tipo: 'fattura', debitore: 'impresa', natura: 'servizio', importo: 3400, estero: 'italia', termine: true, data_scadenza: '2026-04-30', ultimo_atto: 'nessuno', prova: 'fattura', beni: true };

test('interessi legali: un anno intero di 1.000 euro al 2% (2025) fa 20 euro', () => {
  const c = contaInteressi(1000, '2024-12-31', '2025-12-31');
  assert.equal(c.totale, 20);
  assert.deepEqual(c.righe, [{ dal: '2025-01-01', al: '2025-12-31', giorni: 365, tasso: 2, provvisorio: false, importo: 20 }]);
});

test('interessi legali: il cambio di tasso del 1° gennaio 2027 (da 1,60% a 3,40%)', () => {
  const c = contaInteressi(10000, '2026-12-30', '2027-01-01');
  assert.deepEqual(c.righe.map((r) => [r.giorni, r.tasso]), [[1, 1.6], [1, 3.4]]);
  assert.equal(c.totale, 1.37); // 10.000 × 1,6% / 365 + 10.000 × 3,4% / 365
});

test('interessi di mora: secondo semestre 2026 al 10,40%, primo al 10,15%', () => {
  const c = contaInteressi(36500, '2026-06-29', '2026-07-01', true);
  assert.deepEqual(c.righe.map((r) => [r.giorni, r.tasso]), [[1, 10.15], [1, 10.4]]);
  assert.equal(c.totale, 20.55); // 10,15 + 10,40
});

test('fuori tabella: il conto si ferma e lo dice, non inventa un tasso', () => {
  const c = contaInteressi(1000, '2027-06-30', '2027-12-31', true);
  assert.equal(c.totale, 0);
  assert.equal(c.tagliatoDopo, true);
  const i = interessi(fattura, { oggi: new Date('2028-03-01T12:00:00') });
  assert.ok(i.note.some((n) => /30 giugno 2027/.test(n)));
});

test('i 40 euro e la mora solo nelle transazioni commerciali', () => {
  assert.equal(transazioneCommerciale(fattura), true);
  assert.equal(transazioneCommerciale({ ...fattura, debitore: 'privato' }), false, 'il debitore è un consumatore');
  assert.equal(transazioneCommerciale({ tipo: 'occasionale', debitore: 'impresa' }), true, 'legge 81/2017');
  assert.equal(transazioneCommerciale({ tipo: 'danno', debitore: 'impresa' }), false, 'esclusi i risarcimenti');
  assert.equal(interessi(fattura, O).forfait, 40);
  assert.equal(interessi({ ...fattura, debitore: 'privato' }, O).forfait, 0);
});

test('fattura senza termine: 30 giorni, 60 per la sanità pubblica', () => {
  const s = { tipo: 'fattura', debitore: 'pa', termine: false, data_inizio: '2026-03-02' };
  assert.equal(scadenzaPagamento(s).giorno, '2026-04-01');
  assert.equal(scadenzaPagamento({ ...s, sanita: true }).giorno, '2026-05-01');
});

test('prestito senza scadenza: nessun interesse finché non c\'è una richiesta scritta', () => {
  const s = { tipo: 'prestito', debitore: 'privato', importo: 1000, termine: false, data_inizio: '2024-01-10', ultimo_atto: 'messaggio', data_atto: '2025-01-10' };
  assert.equal(interessi(s, O).totale, 0);
  const i = interessi({ ...s, ultimo_atto: 'mora', data_atto: '2026-09-30' }, O);
  assert.equal(i.dal, '2026-09-30');
  assert.equal(i.righe[0].giorni, 80);
});

test('prescrizione: dieci anni, con slittamento se il giorno è festivo', () => {
  assert.equal(prescrizione(prestito, O).scade, '2035-06-30');
  assert.equal(prescrizione({ ...prestito, data_scadenza: '2016-12-25' }, O).scade, '2026-12-28', 'Natale, Santo Stefano e domenica');
  assert.equal(iso(piuMesi('2024-02-29', 12)), '2025-02-28', 'il giorno che manca: ultimo del mese');
});

test('prescrizione: anni secondo il tipo', () => {
  const m = (s) => prescrizione({ termine: true, data_scadenza: '2026-01-10', data_inizio: '2026-01-10', data_titolo: '2026-01-10', ...s }, O).mesi;
  assert.equal(m({ tipo: 'danno' }), 60);
  assert.equal(m({ tipo: 'sentenza' }), 120);
  assert.equal(m({ tipo: 'fattura', natura: 'periodico' }), 60);
  assert.equal(m({ tipo: 'fattura', natura: 'trasporto' }), 12);
  assert.equal(m({ tipo: 'fattura', natura: 'mediazione' }), 12);
  assert.equal(m({ tipo: 'fattura', natura: 'professione' }), 120);
});

test('prescrizione presuntiva: tre anni per i professionisti, uno per lezioni e merce ai privati', () => {
  const p = (s) => prescrizione({ termine: true, data_scadenza: '2023-06-01', tipo: 'fattura', debitore: 'privato', ...s }, O).presuntiva;
  assert.deepEqual([p({ natura: 'professione' }).mesi, p({ natura: 'professione' }).passata], [36, true]);
  assert.equal(p({ natura: 'lezioni' }).mesi, 12);
  assert.equal(p({ natura: 'beni' }).mesi, 12);
  assert.equal(p({ natura: 'beni', debitore: 'impresa' }), null);
});

test('interruzioni: in tempo riapre il conto, tardiva no, riconoscimento tardivo da valutare', () => {
  const s = { tipo: 'danno', data_inizio: '2018-03-01', importo: 500 };
  assert.equal(prescrizione(s, O).stato, 'scaduta');
  assert.equal(prescrizione({ ...s, ultimo_atto: 'mora', data_atto: '2022-05-10' }, O).scade, '2027-05-10');
  assert.equal(prescrizione({ ...s, ultimo_atto: 'mora', data_atto: '2024-05-10' }, O).stato, 'scaduta', 'arrivata dopo i cinque anni');
  assert.equal(prescrizione({ ...s, ultimo_atto: 'mora', data_atto: '2024-05-10', data_atto_prima: '2021-05-10' }, O).scade, '2029-05-10', 'quella in mezzo la salva');
  assert.equal(prescrizione({ ...s, ultimo_atto: 'messaggio', data_atto: '2022-05-10' }, O).stato, 'scaduta', 'i messaggi per prudenza non si contano');
  assert.equal(prescrizione({ ...s, ultimo_atto: 'riconoscimento', data_atto: '2024-05-10' }, O).incerto, true);
});

test('tra coniugi e conviventi la prescrizione è ferma', () => {
  assert.equal(prescrizione({ ...prestito, legame: 'coniuge' }, O).stato, 'ferma');
  assert.equal(prescrizione({ ...prestito, legame: 'convivente' }, O).stato, 'ferma');
  assert.equal(prescrizione({ ...prestito, legame: 'nessuno' }, O).stato, 'viva');
});

test('giudice: soglie 1.100 e 10.000 euro, interessi compresi', () => {
  assert.equal(giudice(1100).daSolo, true);
  assert.equal(giudice(1100.01).daSolo, false);
  assert.equal(giudice(10000).chi, 'giudice_pace');
  assert.equal(giudice(10000.01).chi, 'tribunale');
  const e = valutaCredito({ ...prestito, importo: 1095 }, { oggi: OGGI });
  assert.equal(e.giudice.daSolo, false, 'con gli interessi si supera la soglia');
});

test('costi del decreto: metà contributo, 27 euro solo sopra 1.033', () => {
  assert.deepEqual([costiDecreto(900).contributo, costiDecreto(900).vive], [21.5, 21.5]);
  assert.equal(costiDecreto(1050).vive, 48.5);
  assert.equal(costiDecreto(3400).vive, 76);
  assert.equal(costiDecreto(5200, 5400).contributo, 49, 'gli interessi non contano per il contributo');
  assert.equal(costiDecreto(26000).contributo, 118.5);
  assert.equal(costiDecreto(3400).onorario, 473);
  assert.equal(costiEsecuzione(2499).contributo, 43);
  assert.equal(costiEsecuzione(2500).contributo, 139);
});

test('prima della causa: negoziazione, mediazione o niente', () => {
  assert.equal(primaDellaCausa({ ...prestito, importo: 3000 }).serve, 'negoziazione');
  assert.equal(primaDellaCausa(prestito).serve, 'niente', 'si può stare da soli');
  assert.equal(primaDellaCausa({ ...prestito, importo: 60000 }).serve, 'niente', 'oltre 50.000 euro');
  assert.equal(primaDellaCausa({ ...fattura, natura: 'beni', debitore: 'privato' }).serve, 'niente', 'contratto con un consumatore');
  assert.equal(primaDellaCausa({ tipo: 'occasionale', natura: 'servizio', importo: 2000, debitore: 'impresa' }).serve, 'mediazione');
  assert.equal(primaDellaCausa(fattura).serve, 'verificare');
});

test('prove: la fattura elettronica basta per il decreto, i testimoni no', () => {
  assert.equal(valutaProva({ prova: 'fattura' }).decreto, 'si');
  assert.equal(valutaProva({ prova: 'messaggi' }).decreto, 'forse');
  assert.equal(valutaProva({ prova: 'testimoni' }).decreto, 'no');
});

test('esito completo: prestito di 900 euro, da solo dal giudice di pace', () => {
  const e = valutaCredito(prestito, { oggi: OGGI });
  // 184 giorni al 2% (1/7-31/12/2025) = 9,07 + 353 giorni all'1,6% = 13,93
  assert.equal(e.interessi.totale, 23);
  assert.equal(e.totale, 923);
  assert.equal(e.verdetto.tono, 'si');
  assert.equal(e.giudice.daSolo, true);
  assert.equal(e.conviene.tono, 'si');
  assert.ok(e.strada.find((x) => x.id === 'decreto').consigliato);
});

test('prescritto: il verdetto lo dice, niente decreto', () => {
  const e = valutaCredito({ ...prestito, data_scadenza: '2015-01-10', documento: 'ricorso' }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'no');
  assert.equal(e.conviene.tono, 'no');
  assert.ok(e.documento.bloccato);
  assert.ok(!e.strada.some((x) => x.consigliato));
});

test('ente pubblico: mora, certificazione e 120 giorni', () => {
  const e = valutaCredito({ tipo: 'fattura', debitore: 'pa', natura: 'servizio', importo: 7800, termine: false, data_inizio: '2026-03-02', prova: 'fattura' }, { oggi: OGGI });
  assert.equal(e.interessi.regime, 'mora');
  assert.ok(e.fonti.some((f) => f.id === 'certificazione') && e.fonti.some((f) => f.id === 'pa_120'));
});

test('altro Paese UE: strada europea, niente ricorso italiano', () => {
  const e = valutaCredito({ ...fattura, estero: 'ue', documento: 'ricorso' }, { oggi: OGGI });
  assert.ok(e.strada.some((x) => x.id === 'europeo') && !e.strada.some((x) => x.id === 'decreto'));
  assert.ok(e.documento.bloccato);
});

test('sentenza: precetto, 10 e 90 giorni, poi dieci anni', () => {
  const e = valutaCredito({ tipo: 'sentenza', debitore: 'privato', importo: 4200, data_titolo: '2025-02-10', data_precetto: '2026-12-01', beni: true }, { oggi: OGGI });
  assert.deepEqual(e.scadenze.map((s) => s.data), ['2026-12-11', '2027-03-01', '2035-02-10']);
  assert.ok(!e.strada.some((x) => x.id === 'decreto'));
});

test('stipendio, affitto e condominio rimandano allo strumento giusto', () => {
  for (const [t, d] of [['stipendio', 'lavoro'], ['affitto', 'affitto'], ['condominio', 'condominio']]) {
    const e = valutaCredito({ tipo: t }, { oggi: OGGI });
    assert.equal(e.rimandi[0].href, `../${d}/`);
    assert.equal(e.strada.length, 0);
  }
});

test('dati mancanti: chiede, non inventa', () => {
  for (const s of [{}, { tipo: 'prestito' }, { tipo: 'fattura', importo: 100 }, { tipo: 'sentenza', importo: 100 }]) {
    const e = valutaCredito(s, { oggi: OGGI });
    assert.equal(e.verdetto.tono, 'dato', JSON.stringify(s));
    assert.ok(!/undefined|NaN/.test(testo(e)));
  }
});

test('documenti: importi calcolati, campi mancanti evidenziati, HTML protetto', () => {
  for (const documento of ['sollecito', 'mora', 'riconoscimento', 'ricorso']) {
    const r = { ...prestito, documento, rata: 200, prima_rata: '2027-01-31', nome: '<b>Prova</b>' };
    const h = lettera(r, valutaCredito(r, { oggi: OGGI }));
    assert.ok(h.length > 400, documento);
    assert.ok(!/undefined|NaN|<b>Prova/.test(h), documento);
    assert.match(h, /campo-vuoto/);
    assert.ok(!/polpo/i.test(h), 'il documento è del cittadino');
  }
  const m = { ...fattura, documento: 'mora' };
  const h = lettera(m, valutaCredito(m, { oggi: OGGI }));
  assert.match(h, /40,00\s€/);
  assert.match(h, /10,15%/);
  assert.match(h, /artt\. 4 e 5 del d\.lgs\. 231\/2002/);
});

test('ricorso: solo fino a 1.100 euro e con una prova scritta', () => {
  const b = (s) => valutaCredito({ ...prestito, documento: 'ricorso', ...s }, { oggi: OGGI }).documento.bloccato;
  assert.equal(b({}), undefined);
  assert.match(b({ importo: 3000 }), /avvocato/);
  assert.match(b({ prova: 'niente' }), /prova scritta/);
});

test('piano di rientro: numero di rate, ultima rata, data finale', () => {
  assert.deepEqual(pianoRate(923, 200, '2027-01-31'), { rate: 5, ultima: 123, fine: '2027-05-31' });
  assert.deepEqual(pianoRate(600, 200, '2027-01-31'), { rate: 3, ultima: 200, fine: '2027-03-31' });
  assert.equal(pianoRate(600, undefined), null);
  assert.equal(destinatario({ debitore_indirizzo: 'via Roma 1' }).pec, null);
});

test('dati preparati: fonti ufficiali e modulo uguale al JSON', () => {
  const j = JSON.parse(readFileSync(new URL('../dati/fonti.json', import.meta.url), 'utf8'));
  assert.equal(Object.keys(FONTI.regole).length, j.regole.length);
  assert.equal(FONTI.tassi_mora.length, j.tassi_mora.length);
  for (const r of j.regole) assert.equal(FONTI.regole[r.id].testo, r.testo);
  for (const r of Object.values(FONTI.regole)) assert.match(r.norma.url, /^https:\/\/(www\.normattiva\.it|www\.gazzettaufficiale\.it|e-justice\.europa\.eu)\//);
  assert.equal(FONTI.tassi_legali.at(-1).tasso, 3.4);
  assert.equal(FONTI.tassi_mora.find((t) => t.dal === '2026-07-01').bce, 2.4);
});

test('tutte le combinazioni: fonti con indirizzo, nessun buco nel testo; segnaposto nei campi numerici', () => {
  for (const [tipo] of TIPI) for (const debitore of ['privato', 'impresa', 'pa']) for (const prova of ['firmato', 'messaggi', 'bonifico', 'niente', undefined]) for (const importo of [500, 2500, 800000]) {
    const e = valutaCredito({ tipo, debitore, prova, natura: 'servizio', importo, termine: true, data_scadenza: '2025-01-10', data_inizio: '2025-01-10', data_titolo: '2025-01-10', ultimo_atto: 'mora', data_atto: '2026-01-10' }, { oggi: OGGI });
    assert.ok(e.fonti.every((f) => f.url && f.titolo));
    assert.ok(!/undefined|NaN|null/.test(testo(e)), `${tipo} ${debitore} ${prova} ${importo}`);
  }
  for (const d of DOMANDE) if (['numero', 'euro'].includes(d.tipo)) assert.ok(d.segnaposto, d.id);
  assert.equal(num('1.234,50'), 1234.5);
});
