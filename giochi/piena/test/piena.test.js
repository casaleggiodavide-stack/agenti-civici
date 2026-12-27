// Allerta: la piena. Le regole del gioco senza disegno: la pianta, l'acqua, le idee, i salvagenti, e i giocatori finti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/regole.js';

const legge = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const prova = (s, cmd) => { try { return R.comanda(s, cmd); } catch { return s; } };
const ROBOT = {
  fermo: (s) => s,
  fermaTutti: (s) => { for (const p of s.persone) if (p.idea) s = prova(s, { tipo: 'ferma', chi: p.id }); return s; },
  faiSalire: (s) => { if (s.fase === 'piena') for (const p of s.persone) if (!p.idea && !p.viaggio && p.liv === 0) s = prova(s, { tipo: 'sicuro', chi: p.id }); return s; },
  attento: (s) => {
    if (s.fase === 'pace') { const x = ['tombino', 'cantina', 'assistenza', 'kit'].find((id) => !s.prep[id]); return x && !s.lavoro ? prova(s, { tipo: 'prep', id: x }) : s; }
    for (const p of s.persone) {
      if (p.idea && !p.idea.buona) s = prova(s, { tipo: 'ferma', chi: p.id });
      else if (!p.idea && !p.viaggio && p.liv === 0 && R.arrivo(s, p.cella[0], p.cella[1], 0) < 160 * (s.calma ? R.CALMA : 1)) s = prova(s, { tipo: 'sicuro', chi: p.id });
    }
    return s;
  },
};
function gioca(seme, robot, calma = false) { let s = R.nuovoStato(R.preparaPartita(seme), calma); while (!R.finita(s)) s = R.passo(robot(s)); return s; }
const mediana = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const inPiena = (seme = 'x') => { let s = R.nuovoStato(R.preparaPartita(seme)); while (s.fase === 'pace') s = R.passo(s); return s; };

test('la pianta e le quote: stesse misure, il fiume in basso, ogni persona nella sua casa', () => {
  assert.equal(R.PIANTA.length, R.RIGHE); assert.equal(R.QUOTE.length, R.RIGHE);
  for (let r = 0; r < R.RIGHE; r++) { assert.equal(R.PIANTA[r].length, R.COLONNE); assert.match(R.QUOTE[r], /^\d{12}$/); }
  for (const [c, r] of R.caselle('~')) assert.equal(R.quota(c, r), 0);
  for (const p of R.PERSONE) assert.match(R.segno(...p.casa), /[cgP]/, p.nome);
  for (const x of R.PREPARATIVI) assert.ok(R.segno(...x.in), x.id);
  assert.ok(R.quota(...R.caselle('u')[0]) < 4, 'il sottopasso è fra i punti più bassi');
});

test('ogni idea e ogni preparativo ha una regola della Protezione Civile con la sua fonte, dal verso giusto', () => {
  for (const [id, x] of Object.entries(R.IDEE)) {
    const r = R.REGOLE[x.regola];
    assert.ok(r && R.FONTI[r.fonte]?.url.startsWith('https://'), id);
    assert.equal(r.verso, x.buona === false ? 'no' : 'si', `${id}: verso della regola`);
    assert.ok(['alluvione', 'pace'].includes(r.rischio), id);
  }
  for (const x of R.PREPARATIVI) assert.equal(R.REGOLE[x.regola]?.rischio, 'pace', x.id);
});

test('l\'acqua: ferma in tempo di pace, poi sale senza mai scendere, prima dove è basso', () => {
  let s = R.nuovoStato(R.preparaPartita('acqua'));
  assert.equal(R.livello(s), 1);
  s = inPiena('acqua');
  const base = { ...s }, u = R.caselle('u')[0];
  assert.ok(R.arrivo(base, ...u) < R.arrivo(base, ...R.PERSONE[0].casa), 'il sottopasso si allaga prima delle case');
  assert.ok(R.arrivo(base, 2, 7, -1) < R.arrivo(base, 2, 7, 0), 'la cantina prima del piano terra');
  assert.equal(R.arrivo(base, 2, 7, 1), Infinity, 'al piano di sopra si sta all\'asciutto');
  let prima = 0, allagate = 0;
  while (!R.finita(s)) { s = R.passo({ ...s, vite: 5 }); const l = R.livello(s); assert.ok(l >= prima); prima = l; allagate = Math.max(allagate, R.caselle('cgP').filter(([c, r]) => R.allagata(s, c, r)).length); }
  assert.ok(Math.abs(prima - R.PICCO) < 1e-9); assert.ok(allagate >= 8);
  const conTombino = { ...base, prep: { tombino: true } };
  assert.ok(R.arrivo(conTombino, 4, 3) > R.arrivo(base, 4, 3) && R.arrivo(conTombino, 1, 3) === R.arrivo(base, 1, 3), 'il tombino aiuta le strade');
});

test('i comandi: un preparativo per volta, si ferma solo chi ha un\'idea, si fa salire solo chi è in casa a terra', () => {
  let s = R.nuovoStato(R.preparaPartita('cmd'));
  assert.throws(() => R.comanda(s, { tipo: 'ferma', chi: 'marta' }), /non disponibile/);
  s = R.comanda(s, { tipo: 'prep', id: 'kit' });
  assert.throws(() => R.comanda(s, { tipo: 'prep', id: 'piano' }), /alla volta/);
  while (!s.prep.kit) s = R.passo(s);
  assert.equal(s.punti, R.PUNTI.preparativo);
  assert.throws(() => R.comanda(s, { tipo: 'prep', id: 'kit' }), /già fatto/);
  s = inPiena('cmd');
  assert.throws(() => R.comanda(s, { tipo: 'prep', id: 'piano' }), /impossibile/);
  assert.throws(() => R.comanda(s, { tipo: 'ferma', chi: 'marta' }), /nessuna idea/);
  const su = R.comanda(s, { tipo: 'sicuro', chi: 'marta' });
  assert.throws(() => R.comanda(su, { tipo: 'sicuro', chi: 'marta' }), /non può/);
  let t = su; for (let i = 0; i < 30; i++) t = R.passo(t);
  assert.equal(t.persone[0].liv, 1); assert.ok(R.alSicuro(t, t.persone[0]));
  assert.equal(s.persone[0].viaggio, null, 'lo stato di prima non cambia');
});

test('staccare la luce è giusto all\'asciutto e sbagliato con l\'acqua in casa', () => {
  const s = inPiena('luce'), alto = { ...s.persone[0], liv: 1 };
  assert.equal(R.ideaBuona(s, alto, 'luce'), true);
  const tardi = { ...s, t: R.durataPace(s) + Math.round(R.durataPiena(s) * 0.85) };
  assert.equal(R.ideaBuona(tardi, alto, 'luce'), false);
  let visti = 0;
  for (let i = 0; i < 40; i++) { let x = R.nuovoStato(R.preparaPartita(`l${i}`)); while (!R.finita(x)) { x = R.passo(ROBOT.attento(x)); if (x.persone.some((p) => p.idea?.id === 'luce' && !p.idea.buona)) { visti += 1; break; } } }
  assert.ok(visti > 8, `la luce con l'acqua in casa capita in ${visti} partite su 40`);
});

test('le strategie pigre non pagano, chi decide bene salva tutti', () => {
  const semi = Array.from({ length: 40 }, (_, i) => `s${i}`);
  const per = (r) => semi.map((x) => gioca(x, ROBOT[r]));
  for (const r of ['fermo', 'fermaTutti']) assert.ok(mediana(per(r).map((s) => s.punti)) < 20, r);
  assert.ok(mediana(per('faiSalire').map((s) => s.punti)) < R.TITOLI[1][0], 'far salire tutti senza ascoltare non basta');
  const bravi = per('attento');
  assert.ok(bravi.every((s) => s.conta.salvi === R.PERSONE.length && s.vite === R.VITE), 'con le decisioni giuste si salvano sempre tutti');
  assert.ok(mediana(bravi.map((s) => s.punti)) >= R.TITOLI[R.TITOLI.length - 1][0], 'il titolo più alto si raggiunge');
  for (const s of per('fermo')) assert.ok(s.vite >= 0 && s.punti >= 0);
});

test('la partita dipende solo dal seme e si rifà dai comandi, anche con più tempo', () => {
  assert.deepEqual(R.preparaPartita('2026-12-27'), R.preparaPartita('2026-12-27'));
  assert.notDeepEqual(R.preparaPartita('2026-12-27').eventi, R.preparaPartita('2026-12-28').eventi);
  for (const calma of [false, true]) for (const seme of ['a', '2026-12-27']) {
    const s = gioca(seme, ROBOT.attento, calma);
    assert.equal(R.punteggio({ comandi: s.comandi, calma }, seme), s.punti);
    assert.equal(s.conta.salvi, R.PERSONE.length);
  }
  assert.ok(R.durataPiena({ calma: true }) > R.durataPiena({ calma: false }));
  assert.throws(() => R.rigioca({ comandi: [[5, 'ferma', 'marta']] }, 'a'));
  assert.throws(() => R.rigioca({}, 'a'), /mancanti/);
});

test('titoli, medaglie e testi', () => {
  assert.ok(R.TITOLI.every(([n], i) => !i || n > R.TITOLI[i - 1][0]));
  const s = gioca('m', ROBOT.attento);
  const tutte = R.medaglieGuadagnate({ ...s, migliore: 9, conta: { ...s.conta, fermate: 7, fermateBuone: 0 } }, { luceFermata: true });
  assert.deepEqual(new Set(tutte), new Set(Object.keys(R.MEDAGLIE)));
  assert.deepEqual(R.medaglieGuadagnate({ ...s, vite: 0 }), []);
  assert.match(R.testoCondivisione(s), /Allerta: la piena/);
  const testi = legge('../src/regole.js') + legge('../web/gioco.js') + legge('../web/scena.js') + legge('../index.html');
  assert.ok(!/claude|anthropic|piovra|\bpartiti\b|movimento 5|olimpiad/i.test(testi));
  assert.match(legge('../index.html'), /non è una previsione/);
});
