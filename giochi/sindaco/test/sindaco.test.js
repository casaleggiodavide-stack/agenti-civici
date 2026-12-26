import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/regole.js';
import { META, CLASSI, classeDi } from '../src/mediane.js';
import { caso } from '../../comune/premi.js';

const { TURNI, PER_ID, preparaPartita, nuovoStato, prova, chiudi, punteggio, indicatori, previsione } = R;
const legge = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

/** Tutte le mosse possibili di un semestre. */
function mosse(s) {
  const base = prova(s, ['', '', '']);
  let out = [''];
  s.carte.forEach((c, i) => { const l = [...'cimand'].filter((f) => !base.carte[i].perche[f] || (f === 'd' && c.obbligo)); out = out.flatMap((w) => l.map((f) => w + f)); });
  return out.filter((w) => prova(s, w).pronto);
}
const sotto = (x) => (x >= 45 ? x : 45 - 1.6 * (45 - x));
/** Un giocatore attento: guarda lavori in arrivo, riserva e margine dell'anno dopo. p: quanto pesa ogni indicatore. */
const attento = (p, { mutui = true } = {}) => (partita, s) => {
  let scelta = null, meglio = -Infinity;
  for (const m of mosse(s)) {
    if (!mutui && s.carte.some((c, i) => m[i] === 'm' && !c.obbligo)) continue;
    const t = chiudi(partita, s, m).stato;
    if (t.dissesto) continue;
    const v = { ...t.ind }, resta = Math.min(5, t.turni - t.turno);
    for (const a of t.arrivi) for (const k of ['s', 'm', 'f']) v[k] += a[k] * Math.min(1.2, (100 - v[k]) / 50);
    v.m -= t.usura * resta * 0.7; v.s -= R.BISOGNI * resta * 0.7;
    const c = indicatori(t).c + 0.5 * Math.min(t.borse.c, Math.max(0, 70 - t.borse.a)) - (t.turni - t.turno) * 0.7;
    const val = p.m * sotto(v.m) + p.s * sotto(v.s) + p.f * sotto(v.f) + p.c * sotto(c);
    if (val > meglio) { meglio = val; scelta = m; }
  }
  return scelta || mosse(s)[0];
};
const rinvia = (partita, s) => mosse(s).sort((a, b) => b.split('n').length - a.split('n').length)[0];
function gioca(seme, giocatore) {
  const p = preparaPartita(seme), m = [];
  let s = nuovoStato(p);
  while (!s.finito) { const x = giocatore(p, s); m.push(x); s = chiudi(p, s, x).stato; }
  return { p, s, m };
}
const mediana = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const carta = (id, extra = {}) => ({ id, costo: PER_ID[id].costo, obbligo: false, volta: 0, trascurato: false, ...extra });
const conCarte = (carte, extra = {}) => ({ ...nuovoStato(preparaPartita('x')), carte, ...extra });

test('la partita dipende solo dal seme', () => {
  assert.deepEqual(preparaPartita('2026-12-19'), preparaPartita('2026-12-19'));
  assert.notDeepEqual(preparaPartita('2026-12-19').mazzo, preparaPartita('2026-12-20').mazzo);
  const a = gioca('2026-12-19', rinvia), b = gioca('2026-12-19', rinvia);
  assert.deepEqual(a.s, b.s);
});

test('ogni richiesta ha tipo, missione, costo e testo; ogni regola ha la sua fonte ufficiale', () => {
  const ids = new Set();
  for (const x of [...R.RICHIESTE, ...R.IMPREVISTI]) {
    assert.ok(!ids.has(x.id), `doppia: ${x.id}`); ids.add(x.id);
    assert.ok(R.TIPI[x.tipo] && R.MISSIONI[x.mis] && x.costo > 0 && x.t && x.x.length > 14, x.id);
  }
  for (const x of R.RICHIESTE) assert.ok(['peggiora', 'torna', 'perde', 'passa'].includes(x.rinvio), x.id);
  for (const x of [...R.IMPREVISTI, ...R.ENTRATE]) assert.ok(R.REGOLE[x.regola], `${x.id}: regola ${x.regola}`);
  for (const [k, r] of Object.entries(R.REGOLE)) assert.ok(r.length === 4 && /art/.test(r[2]) && r[3].startsWith('https://www.normattiva.it/'), k);
});

test('le regole vere: quali borse pagano cosa', () => {
  const s = conCarte([carta('buche'), carta('nido'), carta('luminarie')]);
  const [opera, ogniAnno, unaVolta] = prova(s, ['', '', '']).carte.map((c) => c.perche);
  for (const f of 'cima') assert.equal(opera[f], null, `un'opera si può pagare con ${f}`);
  assert.equal(ogniAnno.c, null);
  assert.equal(ogniAnno.m.regola, 'mutuo'); assert.equal(ogniAnno.i.regola, 'investimenti'); assert.equal(ogniAnno.a.regola, 'avanzo');
  assert.equal(unaVolta.c, null); assert.equal(unaVolta.a, null);
  assert.equal(unaVolta.m.regola, 'mutuo'); assert.equal(unaVolta.i.regola, 'investimenti');
});

test('senza copertura non si spende, e il bilancio dell\'anno dopo deve tornare', () => {
  const s = conCarte([carta('ponte'), carta('anziani'), carta('nidobando')], { borse: { c: 20, i: 5, a: 3 }, rate: 21 });
  const [ponte, anziani, bando] = prova(s, ['', '', '']).carte.map((c) => c.perche);
  assert.equal(ponte.i.regola, 'copertura'); assert.equal(ponte.a.regola, 'copertura');
  assert.equal(ponte.m.regola, 'triennio', 'la rata non ci sta');
  assert.equal(anziani.c.regola, 'triennio', 'quest\'anno ci sono i soldi, dall\'anno prossimo no');
  assert.equal(bando.c.regola, 'gestione', 'il nido nuovo va poi gestito');
});

test('il tetto del 10% agli interessi', () => {
  const s = conCarte([carta('buche'), carta('nido'), carta('mensa')], { debito: 2100, fcde: -200 });
  assert.equal(prova(s, ['', '', '']).carte[0].perche.m.regola, 'limite');
});

test('il mutuo non tocca le borse ma porta una rata dall\'anno dopo', () => {
  const s = conCarte([carta('ponte'), carta('nido'), carta('luminarie')]);
  const q = prova(s, ['m', 'n', 'n']).stato;
  assert.deepEqual(q.borse, s.borse);
  assert.equal(q.debito, PER_ID.ponte.costo);
  assert.ok(Math.abs((previsione(s) - previsione(q)) - PER_ID.ponte.costo * R.RATA) < 0.11);
  assert.ok(Math.abs(R.RATA - 0.0899) < 0.0005, 'rata di un mutuo a 15 anni al 4%');
});

test('il contributo vincolato paga solo le opere del suo tema', () => {
  const s = conCarte([carta('tetto'), carta('buche'), carta('mensa')], { vincoli: { scuola: 10 } });
  const c = prova(s, ['', '', '']).carte;
  assert.equal(c[0].sconto, 10); assert.equal(c[1].sconto, 0); assert.equal(c[2].sconto, 0, 'la mensa è un servizio, non un\'opera');
  assert.equal(prova(s, ['i', 'n', 'n']).stato.vincoli.scuola, 0);
});

test('un lavoro rinviato torna più caro, e la seconda volta è un obbligo', () => {
  const p = preparaPartita('rinvii');
  let s = { ...nuovoStato(p), carte: [carta('frana'), carta('estate'), carta('sport')] };
  s = chiudi(p, s, 'nnn').stato;
  const r1 = s.ritorni.find((x) => x.id === 'frana');
  assert.ok(r1.costo > PER_ID.frana.costo && !r1.obbligo && r1.turno === 2);
  s = { ...s, turno: 2, carte: [carta('frana', { costo: r1.costo, volta: 1, prima: r1.prima }), carta('estate'), carta('sport')], ritorni: [] };
  const r2 = chiudi(p, s, 'nnn').stato.ritorni[0];
  assert.ok(r2.obbligo && r2.costo > r1.costo);
  const ob = { ...s, carte: [carta('frana', { costo: r2.costo, volta: 2, obbligo: true })] };
  assert.ok(prova(ob, ['']).carte[0].perche.n, 'un obbligo non si rinvia');
});

test('il disavanzo si può lasciare solo se nessuna borsa basta, e poi si recupera', () => {
  const ricco = conCarte([carta('bollette', { obbligo: true }), carta('nido'), carta('sport')]);
  assert.ok(prova(ricco, ['', '', '']).carte[0].perche.d);
  const povero = { ...ricco, borse: { c: 2, i: 9, a: 1 }, turno: 1 };
  const x = prova(povero, ['d', 'n', 'n']);
  assert.ok(x.pronto && x.carte[0].scoperto);
  assert.equal(x.stato.disavanzo, R.r1(PER_ID.bollette.costo - 3), 'prima si usa quello che c\'è; i soldi per opere non si toccano');
  assert.equal(x.stato.borse.i, 9);
  const t = chiudi(preparaPartita('x'), povero, 'dnn');
  assert.ok(t.notizie.some((n) => n.tipo === 'ripiano') && t.stato.disavanzo < x.stato.disavanzo);
});

test('troppi debiti portano al dissesto, che chiude il mandato senza premio finale', () => {
  const s = conCarte([carta('cornicione', { obbligo: true, costo: 60 }), carta('nido'), carta('sport')], { borse: { c: 0, i: 0, a: 0 }, rate: 22 });
  const { stato, guadagno } = chiudi(preparaPartita('x'), s, 'dnn');
  assert.ok(stato.dissesto && stato.finito); assert.equal(guadagno, 0); assert.equal(R.finale(stato), 0);
  assert.deepEqual(R.medaglieGuadagnate(stato, { vietate: 0 }), []);
});

test('quello che resta della spesa corrente a fine anno diventa avanzo; i soldi per opere restano alle opere', () => {
  const p = preparaPartita('x');
  let s = { ...nuovoStato(p), carte: [carta('estate'), carta('sport'), carta('centri')] };
  s = chiudi(p, s, 'nnn').stato;
  const c = s.borse.c, a = s.borse.a, i = s.borse.i;
  s = chiudi(p, { ...s, carte: [carta('estate'), carta('sport'), carta('centri')] }, 'nnn').stato;
  assert.equal(s.borse.a, R.r1(a + c)); assert.equal(s.borse.i, R.r1(i + R.OPERE_ANNO));
});

test('punteggio(partita, seme) rifà gli stessi punti e sta in poco spazio', () => {
  for (const seme of ['2026-12-19', 'b-k3', 'abc', 'x1']) {
    const { s, m } = gioca(seme, attento({ m: 1, s: 1, f: 0.6, c: 2.4 }));
    assert.equal(m.length, R.turniDi(seme));
    assert.equal(punteggio({ mosse: m }, seme), s.punti);
    assert.ok(JSON.stringify({ mosse: m }).length < 200);
  }
});

test('punteggio rifiuta le mosse impossibili', () => {
  const { m } = gioca('a', rinvia);
  assert.throws(() => punteggio({ mosse: m.slice(0, 4) }, 'a'), /non finito/);
  assert.throws(() => punteggio({ mosse: [...m, 'nn'] }, 'a'), /numero/);
  assert.throws(() => punteggio({ mosse: ['zz'] }, 'a'), /impossibile/);
  assert.throws(() => punteggio({ mosse: ['n'] }, 'a'), /ogni richiesta/);
  assert.throws(() => punteggio({ mosse: [['n', 'n']] }, 'a'));
  assert.throws(() => punteggio({ mosse: [] }, 'a')); assert.throws(() => punteggio(null, 'a')); assert.throws(() => punteggio({ mosse: m }, ''));
  const seme = ['a', 'b', 'c', 'd', 'e', 'f'].find((x) => nuovoStato(preparaPartita(x)).carte.some((c) => PER_ID[c.id].tipo !== 'inv'));
  const s = nuovoStato(preparaPartita(seme)), i = s.carte.findIndex((c) => PER_ID[c.id].tipo !== 'inv');
  const w = s.carte.map(() => 'n'); w[i] = 'm';
  assert.throws(() => punteggio({ mosse: [w.join('')] }, seme), /impossibile/, 'un mutuo per la spesa corrente');
});

test('rinviare tutto non paga: chi è attento fa molto meglio', () => {
  const semi = Array.from({ length: 12 }, (_, i) => `t${i}`);
  const bene = mediana(semi.map((x) => gioca(x, attento({ m: 1, s: 1, f: 0.6, c: 2.4 })).s.punti)), male = mediana(semi.map((x) => gioca(x, rinvia).s.punti));
  assert.ok(bene > male * 3, `${bene} contro ${male}`);
  assert.equal(R.TITOLI.filter(([n]) => male >= n).length, 1, 'chi rinvia tutto resta al primo titolo');
  assert.ok(bene >= R.TITOLI[3][0], `l'attento arriva al quarto titolo: ${bene}`);
});

test('più di una strategia buona: servizi, lavori, con o senza mutui', () => {
  const semi = Array.from({ length: 200 }, (_, i) => `s${i}`);
  const stili = { servizi: attento({ m: 0.8, s: 2, f: 0.5, c: 2.8 }), lavori: attento({ m: 2, s: 0.8, f: 0.5, c: 2.8 }), senzaMutui: attento({ m: 1, s: 1, f: 0.6, c: 2.6 }, { mutui: false }) };
  const med = Object.values(stili).map((g) => mediana(semi.map((x) => gioca(x, g).s.punti)));
  assert.ok(Math.max(...med) - Math.min(...med) <= 0.05 * Math.max(...med), med.join(', '));
  assert.ok(Math.min(...med) >= R.TITOLI[2][0]);
});

test('partite a caso: mai uno stato impossibile, c\'è sempre una mossa', () => {
  const r = caso('a-caso');
  for (let n = 0; n < 60; n++) {
    const { s, p } = gioca(`caso-${n}`, (_, st) => {
      assert.ok(st.carte.length >= 1 && st.carte.length <= 3);
      for (const b of Object.values(st.borse)) assert.ok(b >= 0, 'borsa negativa');
      const m = mosse(st); assert.ok(m.length, 'nessuna mossa possibile');
      return m[Math.floor(r() * m.length)];
    });
    assert.ok(Object.values(indicatori(s)).every((v) => v >= 0 && v <= 100));
    assert.ok(classeDi(p.abitanti), `${p.abitanti} abitanti fuori dalle classi`);
    for (const v of R.scelteCheHannoPesato(s)) assert.ok(!/undefined|NaN|\{€[^}]*$/.test(R.testo(v.testo, p.abitanti)), v.testo);
  }
});

/** Chi paga con la borsa più ovvia quello che può, senza guardare gli indicatori. */
const medio = (r) => (_, s) => {
  const w = s.carte.map(() => '');
  s.carte.forEach((c, i) => {
    const x = PER_ID[c.id], pr = prova(s, w), ordine = c.obbligo ? 'caimd' : x.tipo === 'inv' ? 'in' : x.tipo === 'ric' && r() >= 0.6 ? 'nc' : 'cn';
    w[i] = [...ordine].find((f) => !pr.carte[i].perche[f]) || '';
  });
  return prova(s, w).pronto ? w.join('') : rinvia(null, s);
};
const aCaso = (r) => (_, s) => { const m = mosse(s); return m[Math.floor(r() * m.length)]; };

test('le scelte contano: caso, medio e bravo sono distanti almeno 150 punti', () => {
  const semi = Array.from({ length: 150 }, (_, i) => `livello-${i}`);
  const med = [aCaso(caso('a')), medio(caso('b')), attento({ m: 0.8, s: 0.8, f: 0.5, c: 2.6 })].map((g) => mediana(semi.map((x) => gioca(x, g).s.punti)));
  assert.ok(med[1] - med[0] >= 150 && med[2] - med[1] >= 150, med.join(', '));
});

test('la stessa spesa rende di più dove il Comune è debole', () => {
  assert.equal(R.resa(50, 10), 10);
  assert.ok(R.resa(30, 10) > 15 && R.resa(75, 10) < 4);
});

test('un indicatore trascurato trascina giù gli altri, e la notizia lo dice', () => {
  const p = preparaPartita('x'), base = nuovoStato(p), carte = [carta('estate'), carta('sport')];
  const sano = chiudi(p, { ...base, carte }, 'nn'), malato = chiudi(p, { ...base, carte, ind: { ...base.ind, m: 30 } }, 'nn');
  assert.ok(malato.stato.ind.s < sano.stato.ind.s);
  assert.ok(malato.notizie.some((n) => n.tipo === 'catena') && !sano.notizie.some((n) => n.tipo === 'catena'));
  const cantiere = { turno: 2, id: 'ponte', s: 0, m: 12, f: 1, fcde: 0 };
  const poveri = chiudi(p, { ...base, carte, arrivi: [cantiere], borse: { c: 0, i: 0, a: 0 }, rate: 20 }, 'nn');
  assert.equal(poveri.stato.arrivi[0].turno, 3, 'con i conti deboli il cantiere slitta');
});

test('gli errori ripetuti costano punti e viaggiano nella mossa', () => {
  const { m, s } = gioca('a', attento({ m: 1, s: 1, f: 0.6, c: 2.4 })), w = [...m];
  w[3] += '2';
  assert.equal(punteggio({ mosse: w }, 'a'), s.punti - 2 * R.COSTO_ERRORE);
  assert.throws(() => punteggio({ mosse: [`${m[0]}12`, ...m.slice(1)] }, 'a'));
});

test('una partita è breve: venti richieste, testi corti', () => {
  for (let n = 0; n < 20; n++) {
    let k = 0;
    gioca(`breve-${n}`, (p, s) => { k += s.carte.length; return rinvia(p, s); });
    assert.ok(k <= 20, `${k} richieste`);
  }
  for (const x of [...R.RICHIESTE, ...R.IMPREVISTI]) assert.ok(x.x.split(/\s+/).length <= 9, `${x.id}: ${x.x}`);
});

test('titoli crescenti e medaglie tutte raggiungibili in linea di principio', () => {
  assert.ok(R.TITOLI.every(([n], i) => !i || n > R.TITOLI[i - 1][0]));
  assert.ok(Object.keys(R.MEDAGLIE).length >= 6 && Object.keys(R.MEDAGLIE).length <= 9);
  const s = { ...nuovoStato(preparaPartita('x')), finito: true, ind: { s: 70, m: 72, f: 60 }, borse: { c: 0, i: 0, a: 60 }, migliore: 9, bandi: 3 };
  assert.deepEqual(new Set([...R.medaglieGuadagnate(s, { vietate: 0 }), ...R.medaglieGuadagnate({ ...s, turni: R.TURNI_BREVE }, { vietate: 0 })]), new Set(Object.keys(R.MEDAGLIE)));
  assert.ok(!R.medaglieGuadagnate(s, { vietate: 2 }).includes('ragioniere'));
});

test('la partita breve: due anni, la sfida del giorno lo è sempre, i punti restano sulla scala del mandato', () => {
  assert.equal(R.turniDi('2026-12-26'), R.TURNI_BREVE);
  assert.equal(R.turniDi(R.semeBreve('k3x9')), R.TURNI_BREVE);
  assert.equal(R.turniDi('k3x9'), TURNI);
  assert.equal(R.turniDi('bk3x9'), TURNI, 'solo il prefisso «b-» accorcia');
  const g = attento({ m: 1, s: 1, f: 0.6, c: 2.4 });
  const corte = [], lunghe = [];
  for (let i = 0; i < 12; i++) {
    const b = gioca(`b-t${i}`, g), l = gioca(`t${i}`, g);
    assert.equal(b.m.length, R.TURNI_BREVE); assert.equal(b.s.turno, R.TURNI_BREVE); assert.ok(b.s.finito && !b.s.dissesto);
    assert.deepEqual(b.p.mazzo, preparaPartita(`b-t${i}`).mazzo);
    corte.push(b.s.punti); lunghe.push(l.s.punti);
    assert.ok(R.medaglieGuadagnate(b.s, { vietate: 0 }).every((m) => m === 'breve'), 'le altre medaglie sono del mandato intero');
  }
  // chi gioca bene prende punti simili nei due formati, e la partita breve non arriva al titolo più alto
  assert.ok(mediana(corte) > 0.7 * mediana(lunghe) && mediana(corte) < 1.1 * mediana(lunghe), `${mediana(corte)} contro ${mediana(lunghe)}`);
  assert.ok(Math.max(...corte) < R.TITOLI[R.TITOLI.length - 1][0]);
  // chi rinvia tutto non va lontano nemmeno in due anni
  assert.ok(gioca('b-pigro', rinvia).s.punti < R.TITOLI[2][0]);
  assert.throws(() => punteggio({ mosse: gioca('t1', rinvia).m }, 'b-t1'), /numero di mosse/);
  assert.match(R.testoCondivisione(gioca('b-t1', rinvia).s, preparaPartita('b-t1')), /^Due anni/);
});

test('le mediane sono quelle del «Bilancio del mio Comune»', () => {
  const c = JSON.parse(legge('../../../bilancio-comune/dati/confronto.json'));
  for (const k of CLASSI) { assert.equal(k.spesa, c.fasce[k.nome].spesa_pc); assert.deepEqual(k.missioni, Object.fromEntries(Object.entries(c.fasce[k.nome].missioni_pc).sort())); }
  assert.equal(META.aggiornato, c.aggiornato);
});

test('i Comuni del gioco non esistono, e i testi non prendono parte', () => {
  const { comuni } = JSON.parse(legge('../../../bilancio-comune/dati/comuni.json'));
  const veri = new Set(comuni.map((c) => c.nome.toLowerCase()));
  assert.ok(veri.size > 7000);
  for (const n of R.NOMI) assert.ok(!veri.has(n.toLowerCase()), `${n} esiste`);
  const testi = legge('../src/richieste.js') + legge('../src/regole.js') + legge('../web/gioco.js') + legge('../index.html');
  assert.ok(!/claude|anthropic|piovra|\bpartiti\b|destra o|sinistra o|movimento 5/i.test(testi));
});
