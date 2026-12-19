import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  SPORTELLI, DOCUMENTI, RICHIESTE, TURNI, PERSONE, BRACCIA, BRACCIA_PRATICA, VITE, NIENTE, CALMA, TITOLI, MEDAGLIE, LIVELLI, BONUS_SOLA,
  preparaPartita, nuovoStato, passo, azione, impedimento, persona, richiesta, pazienzaMassima, aperti, bracciaLibere, bracciaOccupate, punteggio, rigioca,
  medaglieGuadagnate, testoCondivisione,
} from '../src/regole.js';
import { NORME } from '../src/pratiche.js';

const posto = (s, id) => SPORTELLI.findIndex((x) => x.id === richiesta(s, id).sportello);
const giusto = (s, i) => { const id = s.sportelli[i].id, serve = richiesta(s, id).serve; return serve === NIENTE ? ['n', i] : ['d', i, persona(s, id).vassoio.indexOf(serve)]; };

/** Gioca una partita: ogni `ogni` passi sceglie una mossa; `scegli` può cambiarla. */
function gioca(seme, ogni = 15, scegli = (s, m) => m) {
  let s = nuovoStato(preparaPartita(seme)); const mosse = [], stati = [];
  while (!s.finita) {
    if (s.t % ogni === 0) {
      let m = null;
      const t = s.sportelli.findIndex((x) => x?.fase === 'timbro'), d = s.sportelli.findIndex((x, i) => x?.fase === 'documento' && !impedimento(s, giusto(s, i)));
      if (s.calma) m = ['r'];
      else if (t >= 0) m = ['t', t];
      else if (d >= 0) m = giusto(s, d);
      else { const p = s.sala.find((x) => !impedimento(s, ['m', x.id, posto(s, x.id)])); if (p) m = ['m', p.id, posto(s, p.id)]; }
      m = m && scegli(s, m);
      if (m && !impedimento(s, m)) { mosse.push([s.t, ...m]); s = azione(s, m); }
    }
    stati.push(s);
    s = passo(s);
  }
  return { s, mosse, stati };
}

/** Porta la partita al momento in cui c'è almeno una persona in sala. */
function conUno(seme) { let s = nuovoStato(preparaPartita(seme)); while (!s.sala.length) s = passo(s); return s; }

test('le richieste: sportello, documenti e norme esistono, testi brevi, due modi di dirlo', () => {
  assert.ok(RICHIESTE.length >= 40);
  assert.equal(new Set(RICHIESTE.map((r) => r.id)).size, RICHIESTE.length);
  for (const r of RICHIESTE) {
    assert.ok(SPORTELLI.some((s) => s.id === r.sportello), r.id);
    assert.ok(r.serve === NIENTE || DOCUMENTI[r.serve], `${r.id}: documento`);
    assert.equal(r.trappole.length, r.serve === NIENTE ? 3 : 2, `${r.id}: nel vassoio ci sono sempre tre documenti`);
    assert.ok(r.trappole.every((d) => DOCUMENTI[d] && d !== r.serve), `${r.id}: trappole`);
    assert.ok(r.norme.length && r.norme.every((n) => NORME[n]), `${r.id}: norma`);
    assert.equal(r.frasi.length, 2);
    for (const f of r.frasi) assert.ok(f.length >= 20 && f.length <= 105, `${r.id}: «${f}» (${f.length})`);
    assert.ok(r.perche.length >= 40 && r.perche.length <= 190, `${r.id}: perché (${r.perche.length})`);
    assert.ok(existsSync(new URL(`../../../${r.strumento}/index.html`, import.meta.url)), `${r.id}: strumento ${r.strumento}`);
  }
});

test('ogni norma è usata e porta a una fonte ufficiale; chi non vuole carte cita la regola giusta', () => {
  const usate = new Set([...RICHIESTE.flatMap((r) => r.norme), 'dpr445_40', 'dpr445_74']);
  for (const [k, n] of Object.entries(NORME)) {
    assert.ok(usate.has(k), `${k} non usata`);
    assert.match(n.url, /^https:\/\/(www\.normattiva\.it|www\.inps\.it|www\.cartaidentita\.interno\.gov\.it)\//);
    assert.ok(n.titolo.length > 10);
  }
  const generali = ['dpr445_40', 'dpr445_43', 'dpr445_46', 'dpr445_47', 'l241_18', 'l212_6'], proprie = ['liste', 'patente', 'naspi', 'assegno-rinnovo', 'malattia', 'fisco-residenza'];
  for (const r of RICHIESTE.filter((x) => x.serve === NIENTE)) assert.ok(r.norme.some((n) => generali.includes(n)) || proprie.includes(r.id), r.id);
});

test('la pagina ha una riga per ogni richiesta, con la norma collegata', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const r of RICHIESTE) for (const n of r.norme) assert.ok(html.includes(NORME[n].url.replace(/&/g, '&amp;')), `${r.id}: ${n}`);
  assert.ok(html.includes('art. 40') && html.includes('art. 18'));
});

test('la partita dipende solo dal seme', () => {
  assert.deepEqual(preparaPartita('2026-12-19'), preparaPartita('2026-12-19'));
  assert.notDeepEqual(preparaPartita('2026-12-19'), preparaPartita('2026-12-20'));
});

test('300 partite: sportelli aperti, niente richieste ripetute, facili all\'inizio, la quota giusta senza carte', () => {
  for (let k = 0; k < 300; k++) {
    const { persone } = preparaPartita(`seme-${k}`);
    assert.equal(persone.length, PERSONE);
    assert.equal(new Set(persone.map((p) => p.richiesta)).size, PERSONE, 'una richiesta ripetuta');
    TURNI.forEach((turno, t) => {
      const q = persone.filter((p) => p.turno === t);
      assert.equal(q.length, turno.persone);
      assert.equal(q.filter((p) => RICHIESTE[p.richiesta].serve === NIENTE).length, turno.sole);
      for (const p of q) {
        const r = RICHIESTE[p.richiesta];
        assert.ok(SPORTELLI.findIndex((s) => s.id === r.sportello) < turno.sportelli);
        if (t === 0) assert.ok(r.facile);
        assert.equal(p.vassoio.length, 3);
        if (r.serve !== NIENTE) assert.ok(p.vassoio.includes(r.serve));
      }
      for (let i = 1; i < q.length; i++) assert.ok(q[i].arrivo > q[i - 1].arrivo);
    });
    assert.notEqual(RICHIESTE[persone[0].richiesta].serve, NIENTE, 'la prima persona mostra il giro intero');
  }
});

test('lo stato non si modifica: passo e azione ne fanno uno nuovo', () => {
  const s = conUno('immutabile'), prima = JSON.stringify(s), id = s.sala[0].id;
  passo(s); azione(s, ['m', id, posto(s, id)]); azione(s, ['a', id]);
  assert.equal(JSON.stringify(s), prima);
});

test('sportello sbagliato: resta in sala, perde un quinto della pazienza, la serie si azzera', () => {
  const s = conUno('sbaglio'), id = s.sala[0].id, b = (posto(s, id) + 1) % aperti(s);
  const n = azione({ ...s, serie: 4 }, ['m', id, b]);
  assert.equal(n.sala[0].id, id);
  assert.equal(n.serie, 0);
  assert.equal(n.errori, 1);
  assert.equal(n.vite, VITE, 'un errore non costa una vita');
  assert.ok(Math.abs(s.sala[0].pazienza - n.sala[0].pazienza - pazienzaMassima(s, id) * 0.2) <= 1);
});

test('le braccia: una allo sportello, tre con la pratica, tornano libere con il timbro', () => {
  let s = conUno('braccia'); const id = s.sala[0].id, i = posto(s, id); // la prima persona porta sempre un documento
  assert.equal(bracciaLibere(s), BRACCIA);
  s = azione(s, ['m', id, i]); assert.equal(bracciaOccupate(s), 1);
  s = azione(s, giusto(s, i)); assert.equal(bracciaOccupate(s), BRACCIA_PRATICA);
  assert.equal(impedimento(s, ['t', i]), 'non-pronta');
  while (s.sportelli[i].fase !== 'timbro') s = passo(s);
  assert.equal(bracciaOccupate(s), BRACCIA_PRATICA, 'finché non timbri le braccia restano occupate');
  s = azione(s, ['t', i]);
  assert.equal(bracciaLibere(s), BRACCIA); assert.equal(s.serviti, 1); assert.ok(s.punti >= 10);
});

test('braccia finite: non si manda nessuno e non si comincia una pratica', () => {
  const s = conUno('finite'), id = s.sala[0].id, i = posto(s, id);
  assert.equal(impedimento({ ...s, acqua: Array(8).fill(9) }, ['m', id, i]), 'braccia');
  const q = azione(s, ['m', id, i]);
  assert.equal(impedimento({ ...q, acqua: Array(6).fill(9) }, giusto(q, i)), 'braccia');
  assert.equal(impedimento({ ...q, acqua: Array(5).fill(9) }, giusto(q, i)), null);
});

test('«una volta sola»: chiude subito e vale di più solo al primo colpo', () => {
  const trova = (sbaglia) => {
    let fatto = null;
    gioca('sola', 12, (s, m) => {
      if (fatto || m[0] !== 'n') return m;
      let q = s;
      if (sbaglia) { q = azione(q, ['d', m[1], 0]); assert.equal(impedimento(q, ['d', m[1], 0]), 'provato'); }
      const n = azione(q, m); fatto = n.eventi.find((e) => e.tipo === 'servita');
      assert.equal(n.sportelli[m[1]], null, 'lo sportello si libera subito');
      return m;
    });
    return fatto;
  };
  assert.equal(trova(false).voci.sola, BONUS_SOLA);
  assert.equal(trova(true).voci.sola, 0);
});

test('l\'acqua: ridà pazienza una volta sola a persona e tiene un braccio per tre secondi', () => {
  let s = conUno('acqua'); const id = s.sala[0].id;
  for (let k = 0; k < 150; k++) s = passo(s);
  const n = azione(s, ['a', id]);
  assert.ok(n.sala.find((x) => x.id === id).pazienza > s.sala.find((x) => x.id === id).pazienza);
  assert.equal(impedimento(n, ['a', id]), 'bevuto');
  assert.equal(bracciaLibere(n), bracciaLibere(s) - 1);
  let q = n; for (let k = 0; k < 30; k++) q = passo(q);
  assert.equal(q.acqua.length, 0);
});

test('chi non gioca perde: quattro persone se ne vanno e l\'ufficio chiude con zero punti', () => {
  const s = rigioca({ mosse: [] }, 'fermo');
  assert.equal(s.andati, VITE); assert.equal(s.vite, 0); assert.equal(s.punti, 0);
  assert.deepEqual(medaglieGuadagnate(s), ['prima']);
});

test('partita perfetta: tutti serviti, tre turni perfetti, tutte le soglie raggiungibili', () => {
  for (const seme of ['2026-12-19', 'abc', 'zeta']) {
    const { s, mosse } = gioca(seme, 14);
    assert.equal(s.serviti, PERSONE); assert.equal(s.andati, 0); assert.equal(s.turniPerfetti, 3);
    assert.ok(s.punti >= TITOLI.at(-1)[0], `${s.punti} punti`);
    for (const m of ['sola', 'serie', 'turno', 'nessuno', 'polpo']) assert.ok(medaglieGuadagnate(s).includes(m), m);
    assert.ok(JSON.stringify({ mosse }).length < 10000);
    assert.ok(s.t / 10 > 110 && s.t / 10 < 260, `dura ${s.t / 10} secondi`);
  }
});

test('la medaglia dei timbri a raffica: due timbri vicini valgono di più', () => {
  // timbra solo quando ce ne sono due pronti, uno dopo l'altro
  let migliore = 0;
  for (let k = 0; k < 12; k++) {
    const { s } = gioca(`raffica-${k}`, 4, (q, m) => (m[0] === 't' && q.sportelli.filter((x) => x?.fase === 'timbro').length < 2 && q.t - q.ultimoTimbro > 15
      && q.sportelli.some((x) => x?.fase === 'lavora') ? null : m));
    migliore = Math.max(migliore, s.raffiche);
  }
  assert.ok(migliore >= 3, `al massimo ${migliore}`);
});

test('punteggio(partita, seme) rifà gli stessi punti, anche di una partita con errori', () => {
  for (const seme of ['2026-12-19', 'x1', 'x2', 'x3']) {
    let k = 0;
    const { s, mosse } = gioca(seme, 18, (q, m) => { k += 1; if (k % 7 === 0 && m[0] === 'm') return ['m', m[1], (m[2] + 1) % aperti(q)]; return m; });
    assert.ok(s.errori > 0);
    assert.equal(punteggio({ mosse }, seme), s.punti);
    assert.equal(punteggio(JSON.parse(JSON.stringify({ mosse })), seme), s.punti);
  }
});

test('punteggio rifiuta le mosse impossibili', () => {
  const { mosse } = gioca('2026-12-19', 14), seme = '2026-12-19';
  const no = (m, s = seme) => assert.throws(() => punteggio({ mosse: m }, s));
  assert.throws(() => punteggio(null, seme)); assert.throws(() => punteggio({}, seme));
  no(mosse, ''); no(mosse, 'un-altro-seme');
  no([[0, 'm', 0, 0]]);                                  // la persona non è ancora arrivata
  no([mosse[0], mosse[0]]);                              // due mosse nello stesso passo
  no([...mosse].reverse());                              // indietro nel tempo
  no([[mosse[0][0], 'x', 0]]); no([['0', 'm', 0, 0]]); no([[mosse[0][0], 'm', 0, 9]]); no([[mosse[0][0], 'm', 0, 0.5]]); no([[mosse[0][0], 't', 'a']]);
  no(mosse.filter((m) => m[1] !== 'd'));                 // timbri senza documento
  no([...mosse, [99999, 'r']]);                          // dopo la fine
  no(Array.from({ length: 401 }, (_, i) => [i, 'r']));
});

test('il momento di calma: nessuno arriva, dura dodici secondi, si può riaprire prima', () => {
  const { stati } = gioca('calma', 14, (s, m) => (m[0] === 'r' ? null : m));
  const calmi = stati.filter((s) => s.calma > 0);
  assert.equal(calmi.length, CALMA * 2);
  assert.ok(calmi.every((s) => !s.sala.length && s.sportelli.every((x) => !x)));
  assert.equal(impedimento(calmi[0], ['r']), null);
  assert.equal(azione(calmi[0], ['r']).turno, calmi[0].turno + 1);
});

test('titoli e medaglie in ordine, testi del gioco senza parole vietate', () => {
  for (let i = 1; i < TITOLI.length; i++) assert.ok(TITOLI[i][0] > TITOLI[i - 1][0]);
  assert.ok(Object.keys(MEDAGLIE).length >= 6 && Object.keys(MEDAGLIE).length <= 8);
  assert.equal(LIVELLI.length, TURNI.length + 1);
  assert.match(testoCondivisione(rigioca({ mosse: [] }, 'fermo')), /Sportello aperto/);
  const testo = ['../src/regole.js', '../src/pratiche.js', '../web/gioco.js', '../index.html'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/claude|anthropic|piovra|alberiperilfuturo|border-left:\s*[2-9]/i.test(testo));
});
