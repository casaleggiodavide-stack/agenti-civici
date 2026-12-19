// Cento euro di tasse: le regole del gioco, senza disegno, così si possono provare (e la classifica può rifare i conti).
// 100 monete, cioè 100 € di spesa pubblica, da versare nei vasi. Tre mani: l'Italia oggi, l'Italia di un altro
// anno, poi un altro Paese dell'Unione europea oppure una voce aperta nel dettaglio. Conta solo quante monete ci sono
// in ogni vaso quando le mostri: la fisica delle monete è disegno, il tempo è solo un limite.
// Si confrontano numeri. Il gioco non dice mai se una spesa è giusta o sbagliata.

import { META, VOCI, ITALIA, UE, PAESI, DETTAGLI } from './dati.js';
import { caso } from '../../comune/premi.js';

export { META, VOCI, ITALIA, UE, PAESI, DETTAGLI };

export const MONETE = 100;
export const MANI = 3;
export const SECONDI = [75, 65, 55];          // tempo per versare, mano per mano: parte dalla prima moneta
// punti di una mano, divisi fra i vasi da riempire: con meno vasi ogni vaso vale di più
export const MONTE = { spaccato: 120, centrato: 80, vicino: 32 };
// quanto puoi sbagliare: quota delle monete vere e minimo in monete
export const TOLLERANZE = [{ centrato: 0.1, vicino: 0.25, minimo: 3 }, { centrato: 0.05, vicino: 0.2, minimo: 2 }, { centrato: 0.05, vicino: 0.2, minimo: 2 }];
export const BONUS_SORPRESA = 25;
export const BONUS_SERIE = 5;                 // dal terzo vaso centrato di fila
export const SIGILLO_PERSO = 10;              // il sigillo su un vaso non centrato
export const ANNI = Object.keys(ITALIA).map(Number).filter((a) => a < META.anno).sort((a, b) => a - b);
const REGALI = [1, 2, 6, 7];                  // nella prima mano il Polpo ne riempie uno: sanità, istruzione, economia o il resto

/** Divide `quante` monete intere in proporzione ai valori: la somma è sempre esatta (metodo dei resti più grandi). */
export function inMonete(valori, quante = MONETE) {
  const tot = valori.reduce((a, b) => a + b, 0);
  const quote = valori.map((v) => (quante * v) / tot);
  const monete = quote.map(Math.floor);
  const resti = quote.map((q, i) => [q - monete[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0, n = quante - monete.reduce((a, b) => a + b, 0); k < n; k++) monete[resti[k][1]] += 1;
  return monete;
}

const quote = (valori) => { const t = valori.reduce((a, b) => a + b, 0); return valori.map((v) => (100 * v) / t); };

/** Il vaso a sorpresa: la voce che si stacca di più dal termine di confronto, in punti su 100. Regola fissa, uguale in ogni partita. */
export function vasoSorpresa(mln, confronto, escluso = -1) {
  const a = quote(mln), b = quote(confronto);
  let meglio = -1, max = -1;
  a.forEach((x, i) => { const d = Math.abs(x - b[i]); if (i !== escluso && d > max + 1e-9) { max = d; meglio = i; } });
  return meglio;
}

function costruisci(m) {
  return { regalo: -1, tacche: null, ...m, vere: inMonete(m.mln), sorpresa: vasoSorpresa(m.mln, m.confronto.mln, m.regalo ?? -1) };
}

const italiaOggi = () => ITALIA[META.anno];

export function manoOggi(regalo) {
  const it = italiaOggi();
  return costruisci({ tipo: 'oggi', titolo: `L'Italia nel ${META.anno}`, dove: 'in Italia', anno: META.anno, voci: VOCI, mln: it.mln, totale: it.totale, pop: it.pop, regalo,
    confronto: { nome: 'media UE', frase: 'nella media dell\'Unione europea', mln: UE.mln, totale: UE.totale, pop: UE.pop } });
}

export function manoAnno(anno) {
  const it = italiaOggi(), x = ITALIA[anno];
  return costruisci({ tipo: 'anno', titolo: `L'Italia nel ${anno}`, dove: `in Italia nel ${anno}`, anno, voci: VOCI, mln: x.mln, totale: x.totale, pop: x.pop,
    tacche: inMonete(it.mln), confronto: { nome: `Italia ${META.anno}`, frase: `in Italia nel ${META.anno}`, mln: it.mln, totale: it.totale, pop: it.pop } });
}

export function manoPaese(id) {
  const it = italiaOggi(), p = PAESI.find((x) => x.id === id);
  if (!p) throw new Error('Paese sconosciuto');
  return costruisci({ tipo: 'paese', id, titolo: `${p.nome} nel ${META.anno}`, dove: p.dove, anno: META.anno, voci: VOCI, mln: p.mln, totale: p.totale, pop: p.pop, provvisorio: !!p.provvisorio,
    tacche: inMonete(it.mln), confronto: { nome: `Italia ${META.anno}`, frase: 'in Italia', mln: it.mln, totale: it.totale, pop: it.pop } });
}

export function manoDettaglio(id) {
  const d = DETTAGLI.find((x) => x.id === id);
  if (!d) throw new Error('dettaglio sconosciuto');
  return costruisci({ tipo: 'dettaglio', id, titolo: d.titolo, dove: 'in Italia', anno: META.anno, voci: d.voci, mln: d.mln,
    totale: d.mln.reduce((a, b) => a + b, 0), pop: italiaOggi().pop, madre: VOCI.find((v) => v.id === id).nome,
    confronto: { nome: 'media UE', frase: 'nella media dell\'Unione europea', mln: d.ue, totale: d.ue.reduce((a, b) => a + b, 0), pop: UE.pop } });
}

/** Le tre mani della partita, dal seme. */
export function preparaPartita(seme) {
  const rnd = caso(`${seme}-cento-euro`);
  const pesca = (a) => a[Math.floor(rnd() * a.length)];
  const mani = [manoOggi(pesca(REGALI)), manoAnno(pesca(ANNI))];
  mani.push(rnd() < 0.55 ? manoPaese(pesca(PAESI).id) : manoDettaglio(pesca(DETTAGLI).id));
  return { mani };
}

/** Come partono i vasi: vuoti, tranne quello che nella prima mano riempie il Polpo. */
export const vasiIniziali = (mano) => mano.vere.map((v, i) => (i === mano.regalo ? v : 0));
export const restanti = (versate) => MONETE - versate.reduce((a, b) => a + b, 0);

/** Una moneta in più (+1) o in meno (-1) nel vaso i: restituisce i vasi nuovi, o gli stessi se non si può. */
export function muovi(mano, versate, i, verso) {
  if (i === mano.regalo || i < 0 || i >= versate.length) return versate;
  if (verso > 0 && restanti(versate) <= 0) return versate;
  if (verso < 0 && versate[i] <= 0) return versate;
  return versate.map((v, k) => (k === i ? v + (verso > 0 ? 1 : -1) : v));
}

/** Quanto vale un vaso: 'spaccato' (preciso), 'centrato', 'vicino' o 'lontano'. Un vaso lasciato vuoto non prende punti. */
export function esitoVaso(vera, messa, quale) {
  const t = TOLLERANZE[quale], d = Math.abs(vera - messa);
  if (d === 0) return 'spaccato';
  if (messa === 0) return 'lontano';
  if (d <= Math.max(1, Math.round(vera * t.centrato))) return 'centrato';
  if (d <= Math.max(t.minimo, Math.round(vera * t.vicino))) return 'vicino';
  return 'lontano';
}

/** L'ordine in cui il Polpo svela i vasi: dal più piccolo al più grande, quello a sorpresa per ultimo. */
export function ordineSvelamento(mano) {
  return mano.vere.map((_, i) => i).filter((i) => i !== mano.regalo)
    .sort((a, b) => (a === mano.sorpresa) - (b === mano.sorpresa) || mano.vere[a] - mano.vere[b] || a - b);
}

export function puntiVaso(esito, quantiVasi) {
  return esito === 'lontano' ? 0 : Math.round(MONTE[esito] / quantiVasi);
}

export const nuovoStato = () => ({ punti: 0, mano: 0, serie: 0, migliore: 0, spaccati: 0, centrati: 0, vasi: 0, giuste: 0, sorprese: 0, sigilli: 0, sigilloGrande: 0, piuSpaccati: 0, manoPiena: 0, annoGiuste: 0, svelati: [] });

/**
 * Chiude una mano. mossa = { v: monete per vaso, s: vaso con il sigillo o -1 }.
 * Restituisce lo stato nuovo; stato.svelati ha un passo per ogni vaso, nell'ordine in cui il Polpo li svela.
 */
export function chiudiMano(stato, mano, mossa) {
  const quale = stato.mano, n = mano.vere.length - (mano.regalo >= 0 ? 1 : 0);
  const s = { ...stato, svelati: [] };
  let spaccati = 0, lontani = 0;
  for (const i of ordineSvelamento(mano)) {
    const vera = mano.vere[i], messa = mossa.v[i], esito = esitoVaso(vera, messa, quale);
    const preso = esito === 'spaccato' || esito === 'centrato';
    const passo = { i, vera, messa, esito, punti: puntiVaso(esito, n), serie: 0, sorpresa: 0, sigillo: 0 };
    s.vasi += 1;
    if (preso) {
      s.centrati += 1; s.serie += 1;
      if (s.serie >= 3) passo.serie = BONUS_SERIE;
      if (i === mano.sorpresa) { passo.sorpresa = BONUS_SORPRESA; s.sorprese += 1; }
    } else s.serie = 0;
    if (esito === 'spaccato') spaccati += 1;
    if (esito === 'lontano') lontani += 1;
    if (i === mossa.s) {
      passo.sigillo = preso ? vera : -SIGILLO_PERSO;
      if (preso) { s.sigilli += 1; s.sigilloGrande = Math.max(s.sigilloGrande, vera); }
    }
    s.migliore = Math.max(s.migliore, s.serie);
    passo.serieOra = s.serie;
    passo.totale = passo.punti + passo.serie + passo.sorpresa + passo.sigillo;
    s.punti = Math.max(0, s.punti + passo.totale);
    s.svelati.push(passo);
  }
  const giuste = mano.vere.reduce((t, v, i) => t + Math.min(v, mossa.v[i]), 0);
  s.giuste += giuste; s.spaccati += spaccati;
  s.piuSpaccati = Math.max(s.piuSpaccati, spaccati);
  if (!lontani) s.manoPiena += 1;
  if (mano.tipo === 'anno') s.annoGiuste = giuste;
  s.mano += 1;
  s.ultimaGiuste = giuste;
  return s;
}

export const finita = (s) => s.mano >= MANI;

/** Controlla che una mossa sia possibile; lancia un errore se non lo è. */
export function controllaMossa(mano, mossa) {
  if (!mossa || typeof mossa !== 'object' || !Array.isArray(mossa.v)) throw new Error('mano non valida');
  const { v, s } = mossa;
  if (v.length !== mano.vere.length) throw new Error('numero di vasi sbagliato');
  if (v.some((x) => !Number.isInteger(x) || x < 0 || x > MONETE)) throw new Error('monete non valide');
  if (restanti(v) < 0) throw new Error('più di cento monete');
  if (mano.regalo >= 0 && v[mano.regalo] !== mano.vere[mano.regalo]) throw new Error('il vaso del Polpo non si tocca');
  if (!Number.isInteger(s) || s < -1 || s >= v.length || (s >= 0 && s === mano.regalo)) throw new Error('sigillo non valido');
}

/**
 * I punti veri di una partita, dalle sole mosse: partita = { mani: [{ v: [monete per vaso], s: vaso col sigillo o -1 }, ...] }.
 * Lancia un errore se le mosse sono impossibili o la partita non è finita.
 */
export function punteggio(partita, seme) {
  if (!partita || typeof partita !== 'object' || !Array.isArray(partita.mani)) throw new Error('mani mancanti');
  if (partita.mani.length !== MANI) throw new Error('servono tre mani');
  if (typeof seme !== 'string' || !seme || seme.length > 40) throw new Error('seme non valido');
  const p = preparaPartita(seme);
  let s = nuovoStato();
  partita.mani.forEach((mossa, k) => { controllaMossa(p.mani[k], mossa); s = chiudiMano(s, p.mani[k], mossa); });
  return s.punti;
}

// ---------------------------------------------------------------- numeri e frasi (solo fatti calcolati dai dati)

/** 2478.3 → «2.478» (sempre con il punto delle migliaia). */
export const migliaia = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const virgola = (x, cifre = 1) => x.toFixed(cifre).replace('.', ',');
/** Milioni di euro → «1.109 miliardi», «30,3 miliardi». */
export const miliardi = (mln) => { const m = mln / 1000; return `${m >= 100 ? migliaia(m) : virgola(m)} miliardi`; };
/** Euro a testa di una voce: milioni di euro diviso la popolazione media dell'anno. */
export const aTesta = (mln, pop) => (mln * 1e6) / pop;
export const monete = (n) => `${n} ${n === 1 ? 'moneta' : 'monete'}`;

/** La frase sul vaso a sorpresa: due numeri, nessun giudizio. */
export function fraseSorpresa(mano) {
  const i = mano.sorpresa, a = quote(mano.mln)[i], b = quote(mano.confronto.mln)[i];
  return `${mano.voci[i].nome}: ${virgola(a)} € su 100 ${mano.dove}, ${virgola(b)} ${mano.confronto.frase}.`;
}

/** Le righe della tabella dopo ogni mano. */
export function riepilogo(mano, mossa) {
  return mano.voci.map((v, i) => ({ i, nome: v.nome, icona: v.icona, dentro: v.dentro, vera: mano.vere[i], messa: mossa.v[i], regalo: i === mano.regalo,
    testa: aTesta(mano.mln[i], mano.pop), confronto: aTesta(mano.confronto.mln[i], mano.confronto.pop) }));
}

// ---------------------------------------------------------------- premi

export const LIVELLI = ['', 'Mano 1: l\'Italia oggi', 'Mano 2: la macchina del tempo', 'Mano 3: fuori casa o dentro una voce'];

export const MEDAGLIE = {
  prima: { icona: '🌱', nome: 'Prima partita', come: 'Finisci una partita' },
  mira: { icona: '🎯', nome: 'Mira da tesoriere', come: 'Tre vasi spaccati nella stessa mano' },
  fila: { icona: '🔥', nome: 'Otto di fila', come: '8 vasi centrati di fila' },
  sigillo: { icona: '🔖', nome: 'Sigillo pesante', come: 'Il sigillo su un vaso da 30 monete o più, centrato' },
  sorpresa: { icona: '🎁', nome: 'Niente mi sorprende', come: 'Centra tutti e tre i vasi a sorpresa' },
  tempo: { icona: '⏳', nome: 'Macchina del tempo', come: '95 monete al posto giusto nella mano dell\'altro anno' },
  piena: { icona: '🏺', nome: 'Nessun vaso lontano', come: 'In tutte e tre le mani, ogni vaso almeno vicino' },
  polpo: { icona: '🐙', nome: 'Otto braccia contabili', come: '290 monete al posto giusto su 300' },
};

export function medaglieGuadagnate(s) {
  const m = ['prima'];
  if (s.piuSpaccati >= 3) m.push('mira');
  if (s.migliore >= 8) m.push('fila');
  if (s.sigilloGrande >= 30) m.push('sigillo');
  if (s.sorprese >= 3) m.push('sorpresa');
  if (s.annoGiuste >= 95) m.push('tempo');
  if (s.manoPiena >= 3) m.push('piena');
  if (s.giuste >= 290) m.push('polpo');
  return m;
}

export const TITOLI = [[0, 'Salvadanaio curioso'], [100, 'Contabile in prova'], [200, 'Lettore di bilanci'], [300, 'Ragioniere dei vasi'], [420, 'Tesoriere con otto braccia']];

export function testoCondivisione(s) {
  return `Ho messo al posto giusto ${s.giuste} monete su ${MANI * MONETE} a «Cento euro di tasse» del Polpo civico: ${s.punti} punti. Sai come si dividono 100 € di spesa pubblica?`;
}
