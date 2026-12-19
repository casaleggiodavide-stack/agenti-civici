import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CASI, CASO, FONTI, PACCHI, VITE, SIMBOLI, MEDAGLIE, TITOLI, PUNTI_VERBALE, PUNTI_RICONTO, BONUS_IMMACOLATO, BONUS_STACCO, COSTO_STACCO, preparaPartita, nuovoStato, finita, schedaOra,
  giudica, assegna, verbale, decidi, punteggio, storpia, descrivi, fonte, nomePila, sindacoDi, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { disegnaScheda, manifesto, posizioni } from '../src/disegno.js';
import { caso, titolo } from '../../comune/premi.js';

const SEMI = Array.from({ length: 300 }, (_, i) => `seme-${i}`);

/** Gioca una partita con le scelte di un giocatore: scheda(s, pacco) → [pila, rimasto, stacca], conto(v) → firma o riconta. */
function gioca(seme, { scheda = (s) => [s.pila, 0.8, s.doppia ? 1 : 0], conto = (v) => (v.quadra ? 'firma' : 'riconta') } = {}) {
  const p = preparaPartita(seme), mosse = [], passi = [];
  let s = nuovoStato(p);
  while (!finita(s)) {
    if (s.fase === 'verbale') {
      const x = conto(verbale(p, s)); mosse.push([x === '-' ? '-v' : x]); const r = decidi(p, s, x); passi.push(r); s = r.stato;
    } else { const m = scheda(schedaOra(p, s), p[s.p]); mosse.push(m); const r = assegna(p, s, m); passi.push(r); s = r.stato; }
  }
  return { p, mosse, s, passi };
}

test('ogni caso ha regola, pagina ufficiale, norma e un testo breve che sta in due righe', () => {
  assert.equal(new Set(CASI.map((c) => c.id)).size, CASI.length);
  assert.ok(CASI.length >= 50);
  for (const c of CASI) {
    assert.ok(FONTI[c.doc].url.startsWith('https://dait.interno.gov.it/documenti/') && FONTI[c.doc].url.endsWith('.pdf'), c.id);
    assert.ok(Number.isInteger(c.pag) && c.pag > 10 && c.pag < 290, `${c.id}: pagina`);
    assert.ok(/art|paragrafo/.test(c.norma), `${c.id}: norma`);
    assert.ok(c.breve.length <= 95 && c.perche.length > 30 && c.nome.length > 5, c.id);
    assert.ok(['voto', 'nulla', 'bianca', 'contestata'].includes(c.pila) && [1, 2, 3].includes(c.liv), c.id);
    assert.ok(/^(R|A?M?G?)$/.test(c.tipi) && c.tipi, c.id);
    assert.ok(c.tipi === 'R' ? c.doc === 'ref' : c.doc === 'com', `${c.id}: documento`);
    if (c.pila === 'contestata') assert.deepEqual(c.ammesse, ['voto', 'nulla'], `${c.id}: un caso dubbio accetta risposte difendibili`);
    assert.equal(fonte(c).url, `${FONTI[c.doc].url}#page=${c.pag}`);
  }
  assert.equal(fonte(CASO['pref-altra'], 'G').pagina, 282);
});

test('stesso seme, stessa partita; semi diversi, partite diverse', () => {
  assert.deepEqual(preparaPartita('2026-12-19'), preparaPartita('2026-12-19'));
  assert.notDeepEqual(preparaPartita('a'), preparaPartita('b'));
});

test('quattro pacchi: casi adatti al Comune, pile giuste, votanti uguali alle schede', () => {
  const visti = new Set();
  for (const seme of SEMI) {
    const p = preparaPartita(seme);
    assert.equal(p.length, 4);
    p.forEach((k, n) => {
      assert.equal(k.tipo, PACCHI[n].tipo);
      assert.equal(k.votanti, k.schede.length);
      assert.ok(k.schede.length >= 8 && k.schede.length <= 10);
      for (const s of k.schede) {
        visti.add(s.caso);
        assert.ok(CASO[s.caso].tipi.includes(k.tipo), `${s.caso} in ${k.tipo}`);
        assert.ok(k.pile.includes(s.pila), `${s.caso}: pila ${s.pila}`);
        s.ammesse.forEach((x) => assert.ok(k.pile.includes(x)));
      }
      assert.ok(k.schede.filter((s) => s.pila === 'nulla').length >= 1, 'almeno una nulla');
      assert.ok(k.schede.some((s) => s.doppia) && !k.schede.at(-1).doppia, 'schede attaccate, mai l\'ultima');
      k.schede.forEach((s, i) => assert.ok(!(s.doppia && k.schede[i + 1].doppia), 'mai tre attaccate'));
    });
    assert.ok(p.some((k) => k.svista) && !p[0].svista, 'una svista del segretario c\'è, ma non nel primo pacco');
  }
  assert.deepEqual(CASI.map((c) => c.id).filter((id) => !visti.has(id)), [], 'ogni caso della tabella può uscire');
});

test('il voto disgiunto è nullo fino a 15.000 abitanti e valido sopra', () => {
  for (const seme of SEMI.slice(0, 60)) {
    const [, m, g] = preparaPartita(seme);
    const a = m.schede.find((s) => s.caso === 'disgiunto-piccolo'), b = g.schede.find((s) => s.caso === 'disgiunto-grande');
    assert.equal(a.pila, 'nulla');
    assert.equal(b.pila, `s${sindacoDi('G', b.L)}`, 'il voto va al sindaco con la croce');
    assert.notEqual(sindacoDi('G', b.L), sindacoDi('G', b.O), 'la lista è dell\'altro sindaco');
  }
});

test('i candidati scritti sono davvero quelli della lista, e gli errori di ortografia non creano omonimi', () => {
  for (const seme of SEMI) for (const k of preparaPartita(seme)) {
    const tutti = k.liste.flatMap((l) => l.candidati.map((c) => c.cognome));
    assert.equal(new Set([...tutti, ...k.sindaci.map((x) => x.cognome)]).size, tutti.length + k.sindaci.length, 'cognomi unici nel pacco');
    const di = (i) => k.liste[i].candidati.map((c) => c.cognome);
    for (const s of k.schede) {
      const scritti = s.segni.filter((g) => g.t === 'testo').map((g) => g.txt);
      if (['pref', 'solo-pref', 'due-liste-pref', 'due-croci-incrociate', 'pref-casa-sbagliata'].includes(s.caso)) assert.ok(di(s.L).includes(scritti[0]), s.caso);
      if (['pref-altra', 'disgiunto-pref'].includes(s.caso)) assert.ok(di(s.O).includes(scritti[0]), s.caso);
      if (s.caso === 'ortografia') { assert.ok(!tutti.includes(scritti[0])); assert.equal(di(s.L).filter((c) => storpia(c) === scritti[0]).length, 1); assert.equal(tutti.filter((c) => storpia(c) === scritti[0]).length, 1); }
      if (s.caso === 'sconosciuto') assert.ok(!tutti.includes(scritti[0]));
      if (s.caso.startsWith('due-pref')) {
        const c = scritti.map((x) => k.liste[s.L].candidati.find((z) => x.endsWith(z.cognome)));
        assert.equal(c[0].sesso === c[1].sesso, s.caso === 'due-pref-stesso' || (s.caso === 'due-pref-piccolo' && false), s.caso);
      }
    }
  }
});

test('la partita perfetta: tutto giusto, verbali che tornano, tutte le medaglie', () => {
  const { s, p, mosse } = gioca('2026-12-19');
  assert.ok(s.completa);
  assert.equal(s.giuste, p.reduce((a, k) => a + k.votanti, 0));
  assert.equal(s.sbagliate + s.perse, 0);
  assert.equal(s.verbali, 4); assert.equal(s.immacolati, 4);
  assert.deepEqual(medaglieGuadagnate(s).sort(), Object.keys(MEDAGLIE).sort());
  assert.ok(s.punti >= TITOLI.at(-1)[0]);
  assert.equal(titolo(s.punti, TITOLI), TITOLI.at(-1)[1]);
  assert.equal(punteggio({ mosse }, '2026-12-19'), s.punti);
});

test('la partita pessima: quattro errori e si va a casa', () => {
  const { s, mosse } = gioca('x', { scheda: () => ['-', 0, 0] });
  assert.equal(s.vite, 0); assert.equal(mosse.length, VITE); assert.equal(s.punti, 0); assert.ok(!s.completa);
  assert.deepEqual(medaglieGuadagnate(s), ['prima']);
  assert.equal(punteggio({ mosse }, 'x'), 0);
});

test('punteggio rifà gli stessi punti di partite a caso', () => {
  for (const seme of SEMI.slice(0, 120)) {
    const r = caso(`mosse-${seme}`);
    const { s, mosse } = gioca(seme, {
      scheda: (x, k) => { const pila = r() < 0.8 ? x.pila : r() < 0.2 ? '-' : k.pile[Math.floor(r() * k.pile.length)]; return [pila, pila === '-' ? 0 : Math.round(r() * 100) / 100, r() < 0.4 ? 1 : 0]; },
      conto: () => ['firma', 'riconta', '-'][Math.floor(r() * 3)],
    });
    assert.ok(s.punti >= 0);
    assert.equal(punteggio(JSON.parse(JSON.stringify({ mosse })), seme), s.punti);
    assert.ok(JSON.stringify({ mosse }).length < 2000, 'partita piccola');
  }
});

test('punteggio rifiuta le mosse impossibili', () => {
  const { mosse } = gioca('z');
  const con = (f) => { const m = JSON.parse(JSON.stringify(mosse)); f(m); return { mosse: m }; };
  const no = (d, seme = 'z') => assert.throws(() => punteggio(d, seme));
  no(null); no({}); no({ mosse: [] }); no({ mosse }, ''); no({ mosse }, 'x'.repeat(50));
  no(con((m) => m.pop())); no(con((m) => m.push(['firma'])));
  no(con((m) => { m[0][0] = 'l9'; })); no(con((m) => { m[0][0] = 's0'; })); no(con((m) => { m[0][1] = 1.2; })); no(con((m) => { m[0][1] = '0.5'; })); no(con((m) => { m[0][2] = 2; }));
  no(con((m) => { m[0] = ['firma']; })); no(con((m) => { m[0] = ['-', 0.9, 0]; })); no(con((m) => { m[0] = 'l0'; }));
  no(con((m) => { m[m.findIndex((x) => x.length === 1)] = ['l0', 0.5, 0]; }));
});

test('due schede attaccate: se non le stacchi una si perde e il verbale non quadra', () => {
  for (const seme of SEMI.slice(0, 80)) {
    const { passi, s } = gioca(seme, { scheda: (x) => [x.pila, 0.5, 0] });
    const v = passi.filter((x) => x.verbale).map((x) => x.verbale);
    v.forEach((x) => { assert.equal(x.quadra, false); assert.equal(x.totale + x.mancanti, x.votanti); assert.equal(x.svista, null); });
    assert.equal(s.immacolati, 0); assert.equal(s.perse, 5);
  }
  const p = preparaPartita('q'), i = p[0].schede.findIndex((x) => x.doppia);
  let s = nuovoStato(p); for (let k = 0; k < i; k++) s = assegna(p, s, [p[0].schede[k].pila, 0.5, 0]).stato;
  const senza = assegna(p, s, [p[0].schede[i].pila, 0.5, 0]), conS = assegna(p, s, [p[0].schede[i].pila, 0.5, 1]);
  assert.equal(conS.punti - senza.punti, BONUS_STACCO);
  assert.equal(senza.stato.i - conS.stato.i, 1);
  const vuoto = assegna(p, { ...s, i: i + 1 }, [p[0].schede[i + 1].pila, 0.5, 1]), piano = assegna(p, { ...s, i: i + 1 }, [p[0].schede[i + 1].pila, 0.5, 0]);
  assert.equal(piano.punti - vuoto.punti, COSTO_STACCO);
});

test('il verbale: firmare quando torna, fermarsi quando il segretario ha copiato male', () => {
  let sviste = 0, buoni = 0;
  for (const seme of SEMI.slice(0, 80)) for (const x of gioca(seme).passi.filter((y) => y.verbale)) {
    const v = x.verbale;
    assert.equal(v.quadra, !v.svista);
    assert.ok(x.ok && x.immacolato);
    assert.equal(x.punti, (v.quadra ? PUNTI_VERBALE : PUNTI_RICONTO) + BONUS_IMMACOLATO);
    v.righe.forEach((r) => assert.ok(r.n >= 0));
    if (v.svista) { sviste += 1; assert.equal(Math.abs(v.svista.n - v.svista.vera), 1); } else buoni += 1;
  }
  assert.ok(sviste > 60 && buoni > 60, `${sviste} sviste, ${buoni} buoni`);
});

test('mai punire una risposta difendibile: nei casi dubbi valida, nulla e presidente non tolgono vite', () => {
  let n = 0;
  for (const seme of SEMI.slice(0, 60)) for (const k of preparaPartita(seme)) for (const s of k.schede) {
    if (s.pila === 'contestata') { n += 1; assert.equal(giudica(s, 'contestata'), 'giusta'); assert.equal(giudica(s, 'nulla'), 'difendibile'); s.ammesse.forEach((x) => assert.equal(giudica(s, x), 'difendibile')); } else assert.equal(giudica(s, 'contestata'), 'prudente');
  }
  assert.ok(n >= 100);
  const { s } = gioca('k', { scheda: (x) => ['contestata', 0.9, x.doppia ? 1 : 0] });
  assert.ok(s.completa && s.vite === VITE, 'chiedere sempre al presidente non costa vite');
  assert.ok(s.punti < 400, `ma non rende: ${s.punti}`);
});

test('una vita torna con un verbale giusto, mai oltre il massimo', () => {
  const p = preparaPartita('vite'); let s = nuovoStato(p);
  s = assegna(p, s, ['-', 0, 0]).stato;
  while (s.fase === 'scheda') { const c = schedaOra(p, s); s = assegna(p, s, [c.pila, 0.5, c.doppia ? 1 : 0]).stato; }
  assert.equal(s.vite, VITE - 1);
  const d = decidi(p, s, 'firma');
  assert.ok(d.ok && d.vita && !d.immacolato); assert.equal(d.stato.vite, VITE);
});

test('bravo, medio e a caso: i punti li separano', () => {
  const mediana = (acc, stacca, conto) => {
    const x = SEMI.slice(0, 200).map((seme) => { const r = caso(`g-${seme}`); return gioca(seme, {
      scheda: (c, k) => [r() < acc[CASO[c.caso].liv - 1] ? c.pila : k.pile[Math.floor(r() * k.pile.length)], r(), c.doppia && r() < stacca ? 1 : 0],
      conto: (v) => ((r() < conto) === v.quadra ? 'firma' : 'riconta') }).s.punti; }).sort((a, b) => a - b);
    return x[100];
  };
  const bravo = mediana([0.99, 0.96, 0.9], 0.95, 0.97), medio = mediana([0.95, 0.82, 0.6], 0.6, 0.85), acaso = mediana([0, 0, 0], 0, 0.5);
  assert.ok(bravo > medio * 1.25 && medio > 300 && acaso < 100, `${bravo} ${medio} ${acaso}`);
  assert.ok(bravo >= TITOLI.at(-1)[0] - 60);
});

test('il disegno: ogni caso si disegna e si racconta, senza numeri rotti né segni fuori dal foglio', () => {
  for (const seme of SEMI.slice(0, 60)) for (const k of preparaPartita(seme)) for (const s of k.schede) {
    const svg = disegnaScheda(k, s);
    assert.ok(svg.startsWith('<svg') && !/NaN|undefined|null/.test(svg), s.caso);
    for (const m of svg.matchAll(/class="matita[^"]*" d="([^"]+)"/g)) {
      const [x, y] = m[1].match(/-?[\d.]+/g).map(Number);
      assert.ok(x > -4 && x < 304 && y > -4 && y < 298, `${s.caso}: ${x},${y}`);
    }
    const d = descrivi(k, s);
    assert.ok(!/undefined|NaN/.test(d));
    if (!s.bollo) assert.ok(d.includes('manca il bollo')); if (!s.firma) assert.ok(d.includes('manca la firma'));
    if (CASO[s.caso].pila === 'bianca') assert.ok(d.startsWith('Nessun segno') && s.bollo && s.firma);
    k.pile.forEach((x) => assert.ok(nomePila(k, x)));
  }
  assert.equal(posizioni('G').liste.length, 4);
});

test('sopra 15.000 abitanti la pila del sindaco mostra le sue due liste', () => {
  const g = preparaPartita('m')[2];
  assert.deepEqual(manifesto(g, 's1').map((x) => x.simbolo), [g.liste[2].simbolo, g.liste[3].simbolo]);
  assert.deepEqual(manifesto(g, 'nulla'), []);
});

test('neutralità: solo cose di casa, niente partiti, niente parole vietate, pagina con le fonti e i link giusti', () => {
  assert.deepEqual([...SIMBOLI].sort(), ['bicicletta', 'chiave', 'innaffiatoio', 'ombrello', 'scarpa', 'sedia', 'sveglia', 'teiera']);
  const base = new URL('../', import.meta.url);
  const testi = ['src/casi.js', 'src/regole.js', 'src/disegno.js', 'web/gioco.js', 'index.html'].map((f) => readFileSync(new URL(f, base), 'utf8')).join('\n');
  assert.ok(!/piovra|claude|anthropic|alberiperilfuturo|movimento 5|cinque stelle|partito democratico|fratelli d'italia|\blega\b|forza italia/i.test(testi));
  const pagina = readFileSync(new URL('index.html', base), 'utf8');
  for (const x of ['../../voto/', '../../eletti/', 'id="fine-premi"', 'id="fine-classifica"', 'id="in-testa"', 't-casi']) assert.ok(pagina.includes(x), x);
  for (const c of CASI) assert.ok(pagina.includes(`${FONTI[c.doc].url}#page=${c.pag}`), c.id);
  assert.ok(testoCondivisione({ viste: 3, giuste: 2, punti: 40 }).includes('40 punti'));
});
