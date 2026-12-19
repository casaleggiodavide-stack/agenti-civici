// Giocatori finti per le prove: bravo, medio, a caso e fermo. Giocano con gli stessi comandi del browser.
import * as G from '../src/regole.js';
import { caso } from '../../comune/premi.js';

/** sa: probabilità di decidere bene; attesa: passi fra un gesto e l'altro; prep: quanti preparativi. */
export const TIPI = {
  bravo: { sa: 0.97, attesa: [7, 11], prep: 8, sceglie: true },
  medio: { sa: 0.74, attesa: [14, 24], prep: 5, sceglie: false },
  caso: { sa: 0, attesa: [12, 24], prep: 3, sceglie: false },
};
const DOVE = (s, p) => { const S = G.scenario(s); return S.uscita ? 'attesa' : G.piano(p.nodo) === null || G.piano(p.nodo) < 2 ? '2S' : null; };

/** Cosa farebbe adesso chi conosce le regole. */
export function mossaGiusta(s) {
  if (s.fase === 'pace') return null;
  const S = G.scenario(s), id = G.idScenario(s);
  const trova = (p) => S.idee.find((i) => i.id === p.compito.id);
  const matto = s.persone.find((p) => !p.polpo && p.compito?.tipo === 'idea' && !trova(p).buona);
  if (matto) return ['f', matto.id];
  const liberi = s.persone.filter(G.libera), cose = G.cose(s).filter((c) => c.effetto === 'ok' && !c.fatta && !c.tardi);
  if (G.inScossa(s)) {
    for (const p of liberi.filter((x) => !x.riparo)) {
      const c = cose.filter((x) => x.riparo).sort((a, b) => G.distanza(p.nodo, a.nodo) - G.distanza(p.nodo, b.nodo))[0];
      if (c) return ['o', c.id, p.id];
    }
    return null;
  }
  const inPericolo = liberi.filter((p) => !G.sicuro(s, p.nodo)).sort((a, b) => (a.id === 'ada' ? -1 : 1));
  if (!S.uscita && inPericolo.length) {
    const p = inPericolo[0];
    if (id === 'alluvione' && p.nodo === '1R' && p.id !== 'leo' && cose.some((c) => c.id === 'luce') && G.tempo(s) < 70 && G.comanda(s, ['o', 'luce', p.id])) return ['o', 'luce', p.id];
    return ['p', p.id, DOVE(s, p)];
  }
  for (const c of cose.filter((x) => x.serve)) {
    if (id === 'alluvione' && c.id === 'luce' && G.tempo(s) > 55) continue;
    const m = ['o', c.id, '-'];
    if (G.comanda(s, m)) return m;
  }
  if (id === 'caldo') { const p = liberi.find((x) => x.caldo > 55); if (p) return ['o', 'acqua', p.id]; }
  if (S.uscita && inPericolo.length) return ['p', inPericolo[0].id, 'attesa'];
  return null;
}

export function gioca(seme, tipo, calma = false) {
  const T = TIPI[tipo], r = caso(`${seme}-${tipo}`);
  let s = G.nuovoStato(G.preparaPartita(seme), calma);
  const fasi = [[]];
  let prossima = 8;
  const prova = (cmd) => { const x = cmd && G.comanda(s, cmd); if (x) { fasi.at(-1).push([s.t, ...cmd]); s = x; } return !!x; };
  const rischi = new Set(s.partita.turni.map((t) => t.id));
  const lista = [...G.PREPARATIVI].sort((a, b) => (T.sceglie ? b.serve.filter((x) => rischi.has(x)).length - a.serve.filter((x) => rischi.has(x)).length : r() - 0.5)).slice(0, T.prep);
  while (!G.finita(s)) {
    if (s.fase === 'attesa') { s = G.avanti(s); fasi.push([]); prossima = 6; continue; }
    if (T.sa >= 0 && s.t >= prossima) {
      prossima = s.t + T.attesa[0] + Math.floor(r() * (T.attesa[1] - T.attesa[0]));
      if (s.fase === 'pace') { const p = lista[0]; if (p && prova(['r', p.id])) lista.shift(); }
      else if (r() < T.sa) prova(mossaGiusta(s));
      else {
        const c = G.cose(s), p = s.persone[Math.floor(r() * s.persone.length)], x = r();
        if (x < 0.45 && c.length) prova(['o', c[Math.floor(r() * c.length)].id, '-']);
        else if (x < 0.8) prova(['p', p.id, G.NODI[Math.floor(r() * G.NODI.length)]]);
        else prova(['f', p.id]);
      }
    }
    s = G.passo(s);
  }
  return { s, partita: { calma, fasi } };
}
