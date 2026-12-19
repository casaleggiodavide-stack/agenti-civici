import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FONTI, APPARECCHI, DASOLI, SPRECHI, FRIGO, CONTATORE, PREZZI, SOLE, BATTERIA } from '../src/dati.js';
import { GIORNO, CUORI, GRAZIA, BUIO, LIVELLI, MEDAGLIE, TITOLI, PUNTI, orologio, fascia, prezzo, potenza, durataCiclo, soleSereno, livelloDelSeme, preparaPartita, nuovoStato, richiestaDi,
  applica, passo, carichi, puntiSpreco, rigioca, punteggio, bolletta, costoMedio, quotaSpesa, medaglieGuadagnate, testoCondivisione, kw, durata } from '../src/regole.js';
import { pianoMigliore } from '../src/piano.js';

const vicino = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} invece di ${b}`);
/** Una partita finta: solo le richieste che servono alla prova. */
const finta = (richieste, altro = {}) => ({ seme: 'prova', livello: 1, richieste: richieste.map((r) => ({ da: 0, entro: 1400, chi: 'Ada', testo: 'Prova', ...r })), eventi: [], sprechi: [], sole: null, nuvole: [], batteria: false, ...altro });
const avanti = (p, s, n) => { for (let k = 0; k < n; k++) s = passo(p, s); return s; };
const accendi = (p, s, ...app) => app.reduce((t, a) => { const u = applica(p, t, a); assert.ok(u, `${a} non si accende`); return u; }, s);

test('ogni apparecchio, spreco e regola ha una fonte ufficiale con indirizzo https', () => {
  for (const x of [...Object.values(APPARECCHI), ...Object.values(DASOLI), ...Object.values(SPRECHI), FRIGO, SOLE, BATTERIA]) assert.ok(FONTI[x.fonte], `senza fonte: ${x.nome}`);
  for (const f of Object.values(FONTI)) assert.match(f.url, /^https:\/\/([\w-]+\.)*(arera|enea|e-distribuzione|ilportaleofferte)\.it\/|^https:\/\/energy-efficient-products\.ec\.europa\.eu\//);
});

test('i cicli consumano i kWh indicati da ENEA: lavatrice 0,91, lavastoviglie 1,49, un\'ora di forno 1,4, il phon circa 0,3', () => {
  const kwh = (app) => Array.from({ length: durataCiclo(app) }, (_, k) => potenza(app, k) / 60).reduce((a, b) => a + b, 0);
  vicino(kwh('l'), 0.91, 0.01); vicino(kwh('p'), 1.49, 0.01);
  vicino(APPARECCHI.f.kw, 1.4); vicino(DASOLI.phon.kw * DASOLI.phon.minuti / 60, 0.33, 0.01);
  vicino(FRIGO.kw * 24, 0.77);
});

test('le fasce di un giorno feriale sono quelle di ARERA', () => {
  const alle = (h, m = 0) => fascia(((h * 60 + m - 360) + GIORNO) % GIORNO);
  assert.deepEqual([alle(6, 59), alle(7), alle(7, 59), alle(8), alle(18, 59), alle(19), alle(22, 59), alle(23), alle(3)], ['F3', 'F2', 'F2', 'F1', 'F1', 'F2', 'F2', 'F3', 'F3']);
  assert.equal(orologio(0), '6:00'); assert.equal(orologio(1140), '1:00');
});

test('il prezzo del gioco torna dalle sue parti, e F2 è la fascia più cara', () => {
  for (const f of ['F1', 'F2', 'F3']) vicino(PREZZI.kwh[f], (PREZZI.energia[f] + PREZZI.dispacciamento + PREZZI.rete + PREZZI.oneri + PREZZI.accisa) * (1 + PREZZI.iva), 1e-4);
  assert.ok(PREZZI.kwh.F2 > PREZZI.kwh.F1 && PREZZI.kwh.F1 > PREZZI.kwh.F3);
  assert.equal(prezzo(0), PREZZI.kwh.F3);
});

test('il contatore: fino a 3,3 kW non scatta mai', () => {
  const p = finta([{ app: 'b', minuti: 900 }, { app: 'a', minuti: 900 }, { app: 'c', minuti: 900 }]); // 3,0 + frigo
  const s = avanti(p, accendi(p, nuovoStato(p), 'b', 'a', 'c'), 800);
  assert.equal(s.scatti, 0); assert.equal(s.gialloMax, 0);
});

test('il contatore: fra 3,3 e 4 kW resiste tre ore esatte, e scendere azzera il conto', () => {
  const p = finta([{ app: 'e', minuti: 900 }, { app: 'b', minuti: 900 }]); // 3,5 + frigo
  const via = accendi(p, nuovoStato(p), 'e', 'b');
  assert.equal(avanti(p, via, CONTATORE.minutiTolleranza - 1).scatti, 0);
  assert.equal(avanti(p, via, CONTATORE.minutiTolleranza).scatti, 1);
  let s = avanti(p, via, 170);
  s = avanti(p, accendi(p, s, 'b'), 1);           // in pausa per un minuto
  s = avanti(p, accendi(p, s, 'b'), 170);
  assert.equal(s.scatti, 0);
});

test('il contatore: oltre i 4 kW scatta entro due minuti, spegne tutto e costa un cuore', () => {
  const p = finta([{ app: 'l', minuti: 90 }, { app: 'p', minuti: 110 }]);
  let s = avanti(p, accendi(p, nuovoStato(p), 'l', 'p'), 1);
  assert.equal(s.scatti, 0); assert.equal(s.rosso, 1);
  const salvo = avanti(p, accendi(p, s, 'p'), 60);
  assert.equal(salvo.scatti, 0);                  // chi stacca in tempo si salva
  s = avanti(p, s, 1);
  assert.equal(s.scatti, 1); assert.equal(s.cuori, CUORI - 1); assert.deepEqual(s.accesi, {}); assert.ok(s.buio);
  assert.equal(applica(p, s, 'l'), null);          // al buio non parte niente
  const fatto = s.fatto[0];
  assert.equal(avanti(p, s, 10).fatto[0], fatto);
  const t = applica(p, s, 'R');
  assert.equal(t.buio, 0); assert.ok(applica(p, t, 'l'));
  assert.equal(avanti(p, s, BUIO).buio, 0);        // prima o poi la luce torna comunque
});

test('richieste: in orario, in ritardo, perse; la serie alza i punti', () => {
  const p = finta([{ app: 'f', minuti: 60, entro: 100 }]);
  const in_orario = avanti(p, accendi(p, nuovoStato(p), 'f'), 60);
  assert.deepEqual(in_orario.esiti, ['ok']); assert.equal(in_orario.punti, PUNTI.ok); assert.equal(in_orario.accesi.f, undefined);
  const tardi = avanti(p, accendi(p, avanti(p, nuovoStato(p), 80), 'f'), 60);
  assert.deepEqual(tardi.esiti, ['tardi']); assert.equal(tardi.punti, PUNTI.tardi); assert.equal(tardi.serie, 0);
  const persa = avanti(p, nuovoStato(p), 100 + GRAZIA);
  assert.deepEqual(persa.esiti, ['persa']); assert.equal(persa.cuori, CUORI - 1);
  const due = finta([{ app: 'f', minuti: 10 }, { app: 'a', minuti: 20 }]);
  assert.equal(avanti(due, accendi(due, nuovoStato(due), 'f', 'a'), 20).punti, 2 * PUNTI.ok + PUNTI.serie);
});

test('uno stesso apparecchio serve prima la richiesta più urgente, e non si accende se non serve', () => {
  const p = finta([{ app: 'b', minuti: 30, entro: 900 }, { app: 'b', minuti: 30, entro: 200 }, { app: 'f', minuti: 30, da: 300 }]);
  const s = nuovoStato(p);
  assert.equal(richiestaDi(p, s, 'b'), 1);
  assert.equal(applica(p, s, 'f'), null); assert.equal(applica(p, s, 'e'), null); assert.equal(applica(p, s, 'toString'), null);
});

test('sprechi: valgono sempre meno, si spengono una volta sola e finché sono accesi pesano sul contatore', () => {
  assert.equal(puntiSpreco(0), 40); assert.equal(puntiSpreco(240), 10); assert.equal(puntiSpreco(900), 10);
  const p = finta([{ app: 'f', minuti: 10 }], { sprechi: [{ tipo: 'tv', m: 5 }] });
  let s = nuovoStato(p);
  assert.equal(applica(p, s, 's0'), null);
  s = avanti(p, s, 5);
  assert.ok(carichi(p, s).some(([v, x]) => v === 'sprechi' && x === 0.1));
  s = applica(p, s, 's0');
  assert.equal(s.punti, 40); assert.equal(applica(p, s, 's0'), null); assert.ok(!carichi(p, s).some(([v]) => v === 'sprechi'));
});

test('sole e batteria: quello che arriva dal tetto non passa dal contatore e non si paga', () => {
  const p = finta([{ app: 'l', minuti: 90 }, { app: 'p', minuti: 110 }], { sole: new Array(GIORNO).fill(2) });
  const s = avanti(p, accendi(p, nuovoStato(p), 'l', 'p'), 20);
  assert.equal(s.scatti, 0);                       // 4,7 kW in casa, 2,7 dalla rete
  vicino(s.kw.rete, s.kw.casa - 2, 1e-9);
  const b = finta([{ app: 'f', minuti: 60, da: 120 }], { batteria: true, sole: Array.from({ length: GIORNO }, (_, k) => (k < 120 ? 2 : 0)) });
  let t = avanti(b, nuovoStato(b), 120);
  vicino(t.batteria, 2 * (2 - FRIGO.kw), 1e-6);
  t = avanti(b, accendi(b, t, 'f'), 60);
  vicino(t.conti.f.euro, 0); vicino(t.conti.f.gratis, 1.4);
  let r = applica(b, avanti(b, nuovoStato(b), 120), 'B');
  r = avanti(b, accendi(b, r, 'f'), 60);
  vicino(r.conti.f.euro, 1.4 * PREZZI.kwh.F1); assert.ok(r.batteria > 3.9); // in serbo non si scarica
});

test('il sole di giugno: buio la notte, mai sopra il picco, in media circa i 14,6 kWh al giorno di ENEA', () => {
  assert.equal(soleSereno(17 * 60), 0);
  let tot = 0; const n = 200;
  for (let i = 0; i < n; i++) { const { sole } = preparaPartita(`L3-sole${i}`); assert.ok(Math.max(...sole) <= SOLE.picco); tot += sole.reduce((a, b) => a + b, 0) / 60; }
  vicino(tot / n, SOLE.giugno, 1.2);
});

test('stesso seme, stessa giornata; il livello è nel seme e la sfida del giorno ruota', () => {
  assert.deepEqual(preparaPartita('L2-abc'), preparaPartita('L2-abc'));
  assert.notDeepEqual(preparaPartita('L2-abc').richieste, preparaPartita('L2-abd').richieste);
  assert.deepEqual(['L1-x', 'L4-x', 'xyz'].map(livelloDelSeme), [1, 4, 1]);
  assert.deepEqual(new Set(['2026-12-19', '2026-12-20', '2026-12-21'].map(livelloDelSeme)), new Set([2, 3, 4]));
});

test('ogni giornata si può risolvere: il piano del Polpo accontenta tutti, senza scatti, in 60 giornate per livello', () => {
  for (let l = 1; l <= 4; l++) for (let i = 0; i < 60; i++) {
    const p = preparaPartita(`L${l}-giorno${i}`), { stato } = pianoMigliore(p);
    assert.equal(stato.scatti, 0, p.seme); assert.ok(stato.esiti.every((x) => x === 'ok'), p.seme); assert.equal(stato.cuori, CUORI);
    for (const r of p.richieste) assert.ok(r.da >= 0 && r.entro <= GIORNO && r.entro - r.da >= r.minuti, `${p.seme}: ${r.testo}`);
    assert.ok(p.sprechi.every((x) => x.m >= 0 && x.m < GIORNO) && p.sprechi.length === LIVELLI[l].sprechi);
  }
});

test('partita perfetta, partita persa e punteggio rifatto dalle mosse', () => {
  for (const l of [1, 2, 3, 4]) {
    const p = preparaPartita(`L${l}-prova`), { mosse, stato } = pianoMigliore(p);
    assert.equal(punteggio({ mosse }, p.seme), stato.punti);
    assert.equal(punteggio(JSON.parse(JSON.stringify({ mosse })), p.seme), stato.punti);
    assert.ok(JSON.stringify({ mosse }).length < 10000);
    const niente = rigioca(p, []);
    assert.equal(niente.punti, 0); assert.equal(niente.cuori, 0); assert.ok(niente.m < GIORNO); assert.deepEqual(medaglieGuadagnate(p, niente), []);
  }
});

test('punteggio rifiuta le mosse impossibili', () => {
  const si = (mosse, seme = 'L1-prova') => () => punteggio({ mosse }, seme);
  assert.throws(si([[0, 'f']]), /impossibile/);          // il forno alle 6 non serve
  assert.throws(si([[0, 'e']]), /impossibile/);          // niente auto al livello 1
  assert.throws(si([[0, 's0']]), /impossibile/);         // spreco non ancora acceso
  assert.throws(si([[0, 'R']]), /impossibile/); assert.throws(si([[0, 'B']]), /impossibile/);
  assert.throws(si([[10, 'b'], [5, 'b']]), /ordine/);
  assert.throws(si([[1439, 'b']]), /dopo la fine/);      // la casa ha perso la pazienza prima
  assert.throws(si([[-1, 'b']]), /non valida/); assert.throws(si([[1.5, 'b']]), /non valida/); assert.throws(si([['0', 'b']]), /non valida/); assert.throws(si([[0, 7]]), /non valida/);
  assert.throws(si(new Array(601).fill([0, 'b'])), /non valide/); assert.throws(() => punteggio({}, 'L1-x')); assert.throws(() => punteggio(null, 'L1-x')); assert.throws(si([], ''));
});

test('la bolletta torna: le righe sommano al totale e il costo medio sta fra il gratis e la fascia più cara', () => {
  const p = preparaPartita('L4-conti'), { stato } = pianoMigliore(p), b = bolletta(stato);
  vicino(b.righe.reduce((t, r) => t + r.euro, 0), b.euro); assert.ok(b.righe[0].euro >= b.righe.at(-1).euro);
  const c = costoMedio(stato); assert.ok(c.medio >= 0 && c.medio <= PREZZI.kwh.F2); assert.ok(c.gratis > 0 && c.gratis <= 1);
  assert.ok(quotaSpesa(p, stato) >= 0 && quotaSpesa(p, stato) <= 1);
  const attesi = p.richieste.reduce((t, r) => t + Array.from({ length: r.minuti }, (_, k) => potenza(r.app, k) / 60).reduce((x, y) => x + y, 0), 0);
  vicino(c.kwh, attesi, 1e-6);
});

test('medaglie e titoli: tutte raggiungibili, soglie crescenti', () => {
  const prese = new Set();
  for (const l of [1, 2, 3, 4]) for (let i = 0; i < 25; i++) { const p = preparaPartita(`L${l}-m${i}`), { stato, mosse } = pianoMigliore(p); medaglieGuadagnate(p, stato, mosse).forEach((m) => prese.add(m)); }
  // «sul filo»: auto e scaldabagno insieme, 3,5 kW per più di mezz'ora
  const p = finta([{ app: 'e', minuti: 60 }, { app: 'b', minuti: 60 }]);
  medaglieGuadagnate(p, rigioca(p, [[0, 'e'], [0, 'b']]), [[0, 'e'], [0, 'b']]).forEach((m) => prese.add(m));
  assert.deepEqual([...prese].sort(), Object.keys(MEDAGLIE).sort());
  assert.ok(TITOLI.every(([x], i) => i === 0 ? x === 0 : x > TITOLI[i - 1][0]));
  assert.ok(pianoMigliore(preparaPartita('L4-m1')).stato.punti >= TITOLI.at(-1)[0]);
});

test('testi: numeri leggibili, niente nomi di modelli, niente partiti, la parola vietata non c\'è', () => {
  assert.deepEqual([kw(2.3), kw(0.0034), kw(0.1), durata(130), durata(45)], ['2,3 kW', '3,4 W', '100 W', '2 h 10 min', '45 min']);
  const p = preparaPartita('L1-prova');
  assert.match(testoCondivisione(p, pianoMigliore(p).stato), /6 richieste su 6 senza far scattare il contatore, per \d+,\d\d €/);
  for (const f of ['src/regole.js', 'src/dati.js', 'src/piano.js', 'web/gioco.js', 'index.html']) assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /claude|anthropic|piovra|alberiperilfuturo/i, f);
});
