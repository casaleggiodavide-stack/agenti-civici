import test from 'node:test';
import assert from 'node:assert/strict';
import { CLAUSOLE, CONTRATTI, LIVELLI, QUANTI, QUADRANTE, ERRORE, FALSO, MACCHIA, PULITO, BONUS_TEMPO, MEDAGLIE, TITOLI, TIPI, preparaPartita, nuovoStato, cerchia, firma, penna, esiti, rimaste, finita, trappola, puntiClausola, punteggio, medaglieGuadagnate, testoCondivisione } from '../src/regole.js';
import { NORME } from '../src/clausole.js';

const trap = (p, k) => p.contratti[k].clausole.map((i, pos) => (trappola(i) ? pos : -1)).filter((x) => x >= 0);
const oneste = (p, k) => p.contratti[k].clausole.map((i, pos) => (trappola(i) ? -1 : pos)).filter((x) => x >= 0);

/** Gioca tutta la partita: scegli(p, k) dà le posizioni da cerchiare. Restituisce stato e mosse. */
function gioca(seme, scegli, passo = 100) {
  const p = preparaPartita(seme); let s = nuovoStato(); const mosse = [];
  for (let k = 0; k < QUANTI; k++) {
    const m = []; let t = passo;
    for (const pos of scegli(p, k)) { if (penna(s, t) >= QUADRANTE) break; [s] = cerchia(s, p, pos, t); m.push([pos, t]); t += passo; }
    [s] = firma(s, p, t); m.push(['f', t]); mosse.push(m);
  }
  return { s, mosse, p };
}

test('il mazzo è ampio: almeno 60 clausole, circa metà regolari', () => {
  const n = CLAUSOLE.length, t = CLAUSOLE.filter((c) => c.esito).length;
  assert.ok(n >= 60); assert.ok(t / n > 0.4 && t / n < 0.6, `${t} su ${n}`);
  assert.equal(new Set(CLAUSOLE.map((c) => c.testo + c.tipi.join())).size, n);
});

test('ogni clausola ha perché, norma ufficiale, difficoltà e, se è una trappola, cosa fare', () => {
  for (const c of CLAUSOLE) {
    assert.ok(c.perche.length > 10 && c.norme.length, c.testo);
    assert.ok(c.testo.length <= 125, `troppo lunga: ${c.testo}`);
    assert.ok([1, 2, 3].includes(c.liv));
    assert.ok(c.tipi.length && c.tipi.every((t) => CONTRATTI[t]));
    for (const n of c.norme) { assert.ok(NORME[n], n); assert.match(NORME[n].url, /^https:\/\/www\.normattiva\.it\//); assert.ok(NORME[n].dice); }
    if (c.esito) { assert.ok(TIPI[c.esito]); assert.ok(c.fare, c.testo); }
  }
});

test('il timbro corrisponde alla norma: vessatoria solo con l\'art. 33, firma a parte solo con l\'art. 1341 e la partita IVA', () => {
  for (const c of CLAUSOLE) {
    if (c.esito === 'vessatoria') { assert.ok(c.norme.includes('cdc33'), c.testo); assert.ok(!c.tipi.includes('affitto') && !c.tipi.includes('ufficio')); }
    if (c.esito === 'firma') { assert.ok(c.norme.includes('cc1341')); assert.deepEqual(c.tipi, ['ufficio']); }
    if (c.esito === 'nulla') assert.ok(!c.norme.includes('cdc33'), c.testo);
    if (c.tipi.includes('affitto')) assert.ok(c.norme.every((n) => !n.startsWith('cdc')), 'fra privati non c\'è il Codice del consumo');
  }
});

test('la stessa parola dà la stessa partita, parole diverse partite diverse', () => {
  assert.deepEqual(preparaPartita('2026-12-19'), preparaPartita('2026-12-19'));
  const viste = new Set(Array.from({ length: 200 }, (_, i) => JSON.stringify(preparaPartita(`s${i}`))));
  assert.equal(viste.size, 200);
});

test('contratti ben fatti su 1000 semi: numero di clausole, trappole, temi e tipi', () => {
  const usate = new Set();
  for (let n = 0; n < 1000; n++) {
    const p = preparaPartita(`g${n}`), tutte = p.contratti.flatMap((c) => c.clausole);
    assert.equal(p.contratti.length, QUANTI);
    assert.equal(new Set(tutte).size, tutte.length, 'nessuna clausola ripetuta');
    assert.equal(new Set(p.contratti.map((c) => c.tipo)).size, QUANTI);
    assert.ok(CONTRATTI[p.contratti[0].tipo].facile); assert.equal(p.contratti[QUANTI - 1].tipo, 'ufficio');
    p.contratti.forEach((c, k) => {
      const L = LIVELLI[k], t = trap(p, k).length;
      assert.equal(c.clausole.length, L.clausole); assert.equal(t, c.trappole);
      assert.ok(t >= L.trappole[0] && t <= L.trappole[1]);
      assert.equal(new Set(c.clausole.map((i) => CLAUSOLE[i].tema)).size, c.clausole.length, 'temi diversi');
      assert.ok(c.clausole.every((i) => CLAUSOLE[i].tipi.includes(c.tipo)));
      assert.ok(c.postilla === -1 || (L.postilla && c.postilla === c.clausole.length - 1));
    });
    tutte.forEach((i) => usate.add(i));
  }
  assert.equal(usate.size, CLAUSOLE.length, 'tutte le clausole prima o poi compaiono');
});

test('la difficoltà cresce: più clausole sottili nel quarto contratto che nel primo', () => {
  const media = (k) => { let s = 0, n = 0; for (let i = 0; i < 300; i++) { const p = preparaPartita(`d${i}`); for (const j of p.contratti[k].clausole) if (trappola(j)) { s += CLAUSOLE[j].liv; n++; } } return s / n; };
  assert.ok(media(0) < 1.1); assert.ok(media(1) < media(3)); assert.ok(media(3) >= 2);
});

test('cerchiare una trappola dà punti, una clausola regolare li toglie e manda avanti la penna', () => {
  const p = preparaPartita('uno'); const [a, b] = trap(p, 0), [x] = oneste(p, 0);
  let [s, ok] = cerchia(nuovoStato(), p, a, 100);
  assert.ok(ok); assert.equal(s.punti, puntiClausola(1, 1, false)); assert.equal(rimaste(s, p), 1);
  const prima = s; [s, ok] = cerchia(s, p, x, 150);
  assert.ok(!ok); assert.equal(s.punti, prima.punti - FALSO); assert.equal(penna(s, 150), 150 + ERRORE); assert.equal(s.serie, 0);
  assert.equal(prima.cerchiate.length, 1, 'lo stato di prima non cambia');
  [s, ok] = cerchia(s, p, b, 200); assert.ok(ok); assert.equal(rimaste(s, p), 0);
});

test('i punti non vanno sotto zero', () => {
  const p = preparaPartita('uno'); const [s] = cerchia(nuovoStato(), p, oneste(p, 0)[0], 10);
  assert.equal(s.punti, 0);
});

test('serie e postilla: dalla terza +5, la postilla vale doppio, alla quinta la penna torna indietro', () => {
  assert.equal(puntiClausola(1, 2, false), 10); assert.equal(puntiClausola(1, 3, false), 15); assert.equal(puntiClausola(3, 3, true), 50);
  const { s } = gioca('serie', trap); assert.ok(s.macchie >= 2);
  const p = preparaPartita('serie'); let t = nuovoStato();
  t = { ...t, serie: 4 }; [t] = cerchia(t, p, trap(p, 0)[0], 400);
  assert.equal(penna(t, 400), 400 - MACCHIA);
});

test('firma: contratto pulito con bonus di tempo, altrimenti niente bonus e serie azzerata', () => {
  const p = preparaPartita('due'); let s = nuovoStato();
  for (const pos of trap(p, 0)) [s] = cerchia(s, p, pos, 200);
  const punti = s.punti; let r; [s, r] = firma(s, p, 500);
  assert.ok(r.pulito); assert.equal(r.bonus, PULITO + BONUS_TEMPO / 2); assert.equal(s.punti, punti + r.bonus); assert.equal(s.contratto, 1); assert.deepEqual(s.cerchiate, []);
  [s, r] = firma(s, p, 100);
  assert.ok(!r.pulito); assert.equal(r.bonus, 0); assert.equal(s.serie, 0); assert.equal(s.sfuggite, p.contratti[1].trappole);
  assert.equal(r.esiti.filter((e) => e.esito === 'sfuggita').length, p.contratti[1].trappole);
});

test('punteggio rifà gli stessi punti, anche con errori e firme allo scadere', () => {
  for (let n = 0; n < 200; n++) {
    const { s, mosse } = gioca(`p${n}`, (p, k) => p.contratti[k].clausole.map((_, i) => i).filter((i) => (i * 7 + n + k) % 3 !== 0), 60 + (n % 120));
    assert.equal(punteggio({ mosse }, `p${n}`), s.punti);
    assert.equal(punteggio(JSON.parse(JSON.stringify({ mosse })), `p${n}`), s.punti);
    assert.ok(JSON.stringify({ mosse }).length < 2000);
  }
});

test('punteggio rifiuta le mosse impossibili', () => {
  const { mosse } = gioca('no', trap), copia = () => structuredClone(mosse), a = trap(preparaPartita('no'), 0)[0];
  const rifiuta = (f, re) => { const m = copia(); const x = f(m) ?? { mosse: m }; assert.throws(() => punteggio(x, 'no'), re); };
  assert.throws(() => punteggio(null, 'no')); assert.throws(() => punteggio({}, 'no')); assert.throws(() => punteggio({ mosse }, ''));
  rifiuta((m) => { m.pop(); }, /non finita/);
  rifiuta((m) => { m.push([['f', 1]]); }, /non finita/);
  rifiuta((m) => { m[0] = [[a, 10], [a, 20], ['f', 30]]; }, /già cerchiata/);
  rifiuta((m) => { m[0] = [[99, 10], ['f', 30]]; }, /non valida/);
  rifiuta((m) => { m[0] = [[a, 50], ['f', 30]]; }, /tempo/);
  rifiuta((m) => { m[0] = [[a, 1.5], ['f', 30]]; }, /tempo/);
  rifiuta((m) => { m[0] = [[a, -5], ['f', 30]]; }, /tempo/);
  rifiuta((m) => { m[0] = [[a, 1000], ['f', 1000]]; }, /già firmato/);
  rifiuta((m) => { m[0] = [['f', 1], [a, 30]]; }, /firma/);
  rifiuta((m) => { m[0] = [[a, 10]]; }, /firma/);
  rifiuta((m) => { m[0] = []; }, /non valide/);
});

test('partita perfetta: tutte le medaglie di abilità raggiungibili e il titolo più alto', () => {
  const viste = new Set(); let minimo = Infinity;
  for (let n = 0; n < 200; n++) { const { s } = gioca(`m${n}`, trap); minimo = Math.min(minimo, s.punti); assert.equal(s.puliti, QUANTI); assert.equal(s.sfuggite, 0); medaglieGuadagnate(s).forEach((m) => viste.add(m)); }
  assert.deepEqual([...viste].sort(), Object.keys(MEDAGLIE).sort());
  assert.ok(minimo >= TITOLI.at(-1)[0], `la partita perfetta più magra fa ${minimo}`);
});

test('partita pessima: solo clausole regolari cerchiate, zero punti e solo la medaglia di partecipazione', () => {
  const { s, mosse } = gioca('male', oneste);
  assert.equal(s.punti, 0); assert.equal(s.prese, 0); assert.deepEqual(medaglieGuadagnate(s), ['prima']);
  assert.equal(punteggio({ mosse }, 'male'), 0); assert.ok(finita(s));
});

test('cerchiare tutto non conviene', () => {
  let tutto = 0, bravo = 0;
  for (let n = 0; n < 100; n++) { tutto += gioca(`t${n}`, (p, k) => p.contratti[k].clausole.map((_, i) => i), 40).s.punti; bravo += gioca(`t${n}`, trap).s.punti; }
  assert.ok(tutto < bravo * 0.35, `${tutto / 100} contro ${bravo / 100}`);
});

test('dopo la fine non si gioca più, e il testo da condividere dice i conti giusti', () => {
  const { s, p } = gioca('fine', trap);
  assert.throws(() => cerchia(s, p, 0, 10)); assert.throws(() => firma(s, p, 10));
  assert.match(testoCondivisione(s), new RegExp(`${s.prese} clausole scorrette su ${s.prese}`));
  assert.equal(esiti(nuovoStato(), p).length, LIVELLI[0].clausole);
});
