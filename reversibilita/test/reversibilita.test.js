import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valutaReversibilita as valuta, aliquote, soglie, riduzionePerRedditi, requisitiIndiretta, decorrenza, testo, VERIFICATO, FONTI } from '../src/regole.js';
import { sollecito, promemoria } from '../src/documento.js';
import { DOMANDE } from '../src/domande.js';

const OGGI = '2026-12-13';
const tot = (q) => Math.round(q.totale * 100);

test('percentuali: coniuge solo 60%, con un figlio 80%, con due o più 100%', () => {
  assert.equal(tot(aliquote({ coniuge: true })), 60);
  assert.equal(tot(aliquote({ coniuge: true, figli: 1 })), 80);
  assert.equal(tot(aliquote({ coniuge: true, figli: 2 })), 100);
  assert.equal(tot(aliquote({ coniuge: true, figli: 4 })), 100);
  const q = aliquote({ coniuge: true, figli: 3 });
  assert.equal(Math.round(q.gruppi[1].ciascuno * 1000) / 10, 13.3);
});

test('percentuali: soli figli 70, 80, 100; genitori e fratelli 15% ciascuno, al massimo 100%', () => {
  assert.equal(tot(aliquote({ figli: 1 })), 70);
  assert.equal(tot(aliquote({ figli: 2 })), 80);
  assert.equal(tot(aliquote({ figli: 3 })), 100);
  assert.equal(tot(aliquote({ genitori: 1 })), 15);
  assert.equal(tot(aliquote({ genitori: 2 })), 30);
  assert.equal(tot(aliquote({ genitori: 3 })), 30, 'i genitori sono al massimo due');
  assert.equal(tot(aliquote({ fratelli: 4 })), 60);
  assert.equal(tot(aliquote({ fratelli: 8 })), 100);
  // i genitori contano solo senza coniuge e figli; i fratelli solo senza genitori
  assert.deepEqual(aliquote({ coniuge: true, genitori: 2 }).gruppi.map((g) => g.chi), ['coniuge']);
  assert.deepEqual(aliquote({ genitori: 1, fratelli: 2 }).gruppi.map((g) => g.chi), ['genitori']);
});

test('Tabella F 2026: soglie da 611,85 € × 13 = 7.954,05 €', () => {
  assert.equal(FONTI.valori.trattamento_minimo_mensile, 611.85);
  assert.deepEqual(soglie().map((s) => s.limite), [23862.15, 31816.2, 39770.25]);
});

test('riduzione per redditi: nessuna fino a 3 volte, 25% oltre, 40% e 50% più su', () => {
  assert.equal(riduzionePerRedditi(11700, 23862.15).ridotto, 11700, 'al limite esatto nessuna riduzione');
  assert.equal(riduzionePerRedditi(11700, 28000).ridotto, 8775);
  assert.equal(riduzionePerRedditi(11700, 28000).riduzione, 0.25);
  assert.equal(riduzionePerRedditi(11700, 45000).ridotto, 5850);
  assert.equal(riduzionePerRedditi(11700, 45000).riduzione, 0.5);
});

test('salvaguardia: appena sopra la soglia il taglio è solo la parte di reddito in più', () => {
  const r = riduzionePerRedditi(11700, 24000);
  // reddito + pensione non meno di 23.862,15 + 11.700
  assert.equal(r.ridotto, 11562.15);
  assert.equal(r.salvaguardia, true);
  const r40 = riduzionePerRedditi(11700, 33000);
  // al limite di 4 volte: 31.816,20 + 8.775 = 40.591,20; meno 33.000
  assert.equal(r40.ridotto, 7591.2);
  assert.equal(r40.fascia, 2);
});

test('tetto della Corte costituzionale 162/2022: il taglio non supera mai i redditi', () => {
  // con la salvaguardia il taglio resta sotto il reddito oltre la prima soglia; il tetto è una rete in più
  for (const annuo of [6000, 11700, 30000, 80000, 200000]) {
    for (let y = 20000; y <= 120000; y += 1750) {
      const r = riduzionePerRedditi(annuo, y);
      assert.ok(r.taglio <= y, `${annuo} ${y} ${JSON.stringify(r)}`);
      assert.ok(r.ridotto >= annuo * 0.5 - 0.01 && r.ridotto <= annuo, `${annuo} ${y}`);
    }
  }
  // e il taglio cresce con il reddito
  let prima = -1;
  for (let y = 23000; y <= 60000; y += 500) { const r = riduzionePerRedditi(30000, y); assert.ok(r.taglio >= prima - 0.01, String(y)); prima = r.taglio; }
});

test('pensione indiretta: 15 anni, oppure 5 di cui 3 negli ultimi cinque', () => {
  assert.equal(requisitiIndiretta(15, null), true);
  assert.equal(requisitiIndiretta(6, 3), true);
  assert.equal(requisitiIndiretta(6, 2), false);
  assert.equal(requisitiIndiretta(4, 4), false);
  assert.equal(requisitiIndiretta(8, null), null);
  assert.equal(requisitiIndiretta(null, null), null);
  const e = valuta({ defunto: 'lavoratore', data_decesso: '2026-10-02', contributi_anni: 4, coniuge: 'si' }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'no');
  assert.match(e.verdetto.testo, /una tantum/);
});

test('decorrenza dal primo giorno del mese dopo la morte, anche a fine anno', () => {
  assert.equal(decorrenza('2026-11-20'), '2026-12-01');
  assert.equal(decorrenza('2026-12-31'), '2027-01-01');
  assert.equal(decorrenza('2024-01-31'), '2024-02-01');
});

test('vedova senza figli con reddito: 60%, riduzione del 25%, domanda entro 5 anni', () => {
  const e = valuta({ defunto: 'pensionato', data_decesso: '2026-11-08', pensione_lorda: 1650, coniuge: 'si', divorziato: 'no', figli_minori: 0, reddito_superstite: 26000 }, { oggi: OGGI });
  assert.equal(e.verdetto.tono, 'si');
  const c = e.beneficiari[0];
  assert.equal(c.mensile_ciascuno, 990);
  assert.equal(c.riduzione.riduzione, 0.25);
  // 990 × 13 = 12.870; 75% = 9.652,50; salvaguardia 23.862,15 + 12.870 − 26.000 = 10.732,15
  assert.equal(c.riduzione.ridotto, 10732.15);
  assert.equal(e.decorrenza, '2026-12-01');
  assert.equal(e.prescrizione.limite, '2031-12-01');
  assert.ok(e.scadenze.some((s) => s.data === '2031-11-30'));
});

test('con figli minorenni o studenti nessuna riduzione per redditi', () => {
  const e = valuta({ defunto: 'pensionato', data_decesso: '2026-11-08', pensione_lorda: 2000, coniuge: 'si', figli_studenti: 1, reddito_superstite: 60000 }, { oggi: OGGI });
  assert.equal(e.beneficiari.find((b) => b.chi === 'coniuge').riduzione, null);
  assert.equal(e.totale_mensile, 1600);
  assert.ok(e.voci.some((v) => /non riducono/.test(v.titolo)));
});

test('ex coniuge divorziato: con il coniuge decide il tribunale; da solo prende il posto del coniuge', () => {
  const t = valuta({ defunto: 'pensionato', data_decesso: '2026-06-15', pensione_lorda: 2100, coniuge: 'si', divorziato: 'assegno', divorziato_risposato: false, divorziato_prima: true }, { oggi: OGGI });
  assert.equal(t.divorziato.esito, 'tribunale');
  assert.ok(t.fonti.some((f) => /898\/1970, art\. 9, commi 3/.test(f.titolo)));
  assert.ok(!/€/.test(t.divorziato.testo), 'nessuna stima della quota');
  const s = valuta({ defunto: 'pensionato', data_decesso: '2026-06-15', pensione_lorda: 2100, coniuge: 'no', divorziato: 'assegno', divorziato_risposato: false, divorziato_prima: true, reddito_superstite: 10000 }, { oggi: OGGI });
  assert.equal(s.beneficiari[0].chi, 'divorziato');
  assert.equal(s.beneficiari[0].mensile_ciascuno, 1260);
  const n = valuta({ defunto: 'pensionato', data_decesso: '2026-06-15', pensione_lorda: 2100, coniuge: 'no', divorziato: 'senza_assegno' }, { oggi: OGGI });
  assert.equal(n.verdetto.tono, 'no');
  const d = valuta({ defunto: 'pensionato', data_decesso: '2026-06-15', pensione_lorda: 2100, coniuge: 'no', divorziato: 'assegno' }, { oggi: OGGI });
  assert.ok(d.mancano.includes('divorziato_prima'));
});

test('convivente di fatto e coniuge risposato', () => {
  const c = valuta({ defunto: 'pensionato', data_decesso: '2026-06-15', pensione_lorda: 1500, coniuge: 'convivente' }, { oggi: OGGI });
  assert.equal(c.verdetto.tono, 'no');
  const r = valuta({ defunto: 'pensionato', data_decesso: '2026-06-15', pensione_lorda: 1500, coniuge: 'risposato' }, { oggi: OGGI });
  // 60% di 1.500 = 900 × 13 × 2
  assert.equal(r.nuove_nozze.una_tantum, 23400);
});

test('domanda ferma oltre i 50 giorni: lettera di sollecito con interessi e potere sostitutivo', () => {
  const r = { defunto: 'pensionato', data_decesso: '2026-06-15', pensione_lorda: 2100, coniuge: 'si', domanda_fatta: true, data_domanda: '2026-07-20', risposta_inps: false, protocollo: 'INPS.1234' };
  const e = valuta(r, { oggi: OGGI });
  assert.equal(e.termine.giorni, 50);
  assert.equal(e.termine.data, '2026-09-08');
  assert.equal(e.termine.silenzio, '2026-11-17');
  assert.equal(e.lettera, true);
  const l = sollecito(r, e);
  assert.match(l, /412\/1991/);
  assert.match(l, /9-ter/);
  assert.match(l, /533\/1973/);
  assert.match(l, /INPS\.1234/);
  // indiretta: 55 giorni; cumulo: 90
  assert.equal(valuta({ ...r, defunto: 'lavoratore', contributi_anni: 20 }, { oggi: OGGI }).termine.giorni, 55);
  assert.equal(valuta({ ...r, cumulo_gestioni: true }, { oggi: OGGI }).termine.giorni, 90);
  // risposta arrivata: niente lettera
  assert.equal(sollecito({ ...r, risposta_inps: true }, valuta({ ...r, risposta_inps: true }, { oggi: OGGI })), '');
});

test('prescrizione: oltre cinque anni i mesi più vecchi sono persi', () => {
  const e = valuta({ defunto: 'pensionato', data_decesso: '2020-03-10', pensione_lorda: 1000, coniuge: 'si', reddito_superstite: 0 }, { oggi: OGGI });
  assert.equal(e.decorrenza, '2020-04-01');
  assert.equal(e.prescrizione.persi.fino_a, '2021-12-13');
});

test('senza importo: percentuali sì, importi «serve un dato»', () => {
  const e = valuta({ defunto: 'lavoratore', data_decesso: '2026-10-02', contributi_anni: 20, coniuge: 'si', figli_minori: 2 }, { oggi: OGGI });
  assert.equal(e.aliquota_totale, 1);
  assert.equal(e.totale_mensile, null);
  assert.ok(e.mancano.includes('pensione_lorda_ind'));
  assert.ok(e.voci.some((v) => v.esito === 'dato' && v.dato === 'pensione_lorda_ind'));
});

test('testo, documenti e fonti', () => {
  const e = valuta({ defunto: 'pensionato', data_decesso: '2026-11-08', pensione_lorda: 1650, coniuge: 'separato', figli_inabili: 1 }, { oggi: OGGI });
  const t = testo(e);
  assert.match(t, /80%/);
  assert.match(t, /2027/);
  assert.ok(e.documenti.some((d) => /separazione/.test(d)));
  assert.ok(e.documenti.some((d) => /inabilità/.test(d)));
  assert.match(promemoria(e), /<ol>/);
  for (const f of e.fonti) assert.match(f.url, /^https:\/\/(www\.normattiva\.it|www\.inps\.it)\//);
  assert.equal(VERIFICATO, '2026-12-13');
});

test('le domande: id unici, segnaposto sui numeri e decisive esistenti', () => {
  const ids = DOMANDE.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const d of DOMANDE.filter((x) => ['numero', 'euro'].includes(x.tipo))) assert.match(d.segnaposto || '', /^es\. /, d.id);
});

test('i dati preparati: ogni regola ha testo e indirizzo, avvertenza per il 2027', () => {
  const regole = Object.entries(FONTI.regole);
  assert.ok(regole.length >= 20);
  for (const [id, r] of regole) {
    assert.ok(r.testo.length > 20, id);
    assert.match(r.norma.url, /^https:\/\//, id);
  }
  assert.ok(FONTI.avvertenze.some((a) => /1° gennaio 2027/.test(a) && /3,2%/.test(a)));
  assert.equal(Math.round(FONTI.valori.trattamento_minimo_mensile * 13 * 100) / 100, FONTI.valori.trattamento_minimo_annuo);
});
