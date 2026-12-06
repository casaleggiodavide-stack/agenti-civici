// «Raccontalo al Polpo»: i lettori comuni dello sportello della home. Funzioni pure, senza DOM e
// senza intelligenza artificiale: leggono da una frase scritta come si parla date, importi, ore,
// velocità, Comuni, vie, parentele. Ogni strumento le usa nel suo src/sportello.js (che le riceve
// come secondo argomento di leggi, così non importa niente).
// Non leggono mai nome, codice fiscale, IBAN, telefono o email: se la persona li scrive, restano fuori.

export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const NUMERI = { un: 1, uno: 1, una: 1, "un'": 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, quindici: 15, venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, cento: 100, mezzo: 0.5, mezza: 0.5 };
const PAROLA_NUMERO = 'un|una|uno|un\'|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta';

/** Il testo come lo leggono i lettori: minuscolo, senza accenti, punteggiatura come spazi, uno spazio ai due capi. */
export function norm(testo) {
  return ' ' + String(testo || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’`´]/g, "'").replace(/(?<!\d),|,(?!\d)/g, ' ').replace(/[;:!?()«»"[\]{}]/g, ' ').replace(/\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

/** «tre» → 3, «2,5» → 2.5, «mezza» → 0.5. */
export function numero(x) {
  if (x === undefined || x === null) return null;
  const t = String(x).trim();
  if (t in NUMERI) return NUMERI[t];
  const n = Number(t.replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

// ---------- date ----------

const mezzogiorno = (d) => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
export const oggiDi = (o) => mezzogiorno(o ? (typeof o === 'string' ? new Date(o + 'T12:00:00') : o) : new Date());
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daIso = (s) => new Date(s + 'T12:00:00');
export const piuGiorni = (d, n) => { const x = new Date(typeof d === 'string' ? daIso(d) : d); x.setDate(x.getDate() + n); return x; };
export function piuMesi(d, n) {
  const x = new Date(typeof d === 'string' ? daIso(d) : d);
  const g = x.getDate();
  x.setDate(1); x.setMonth(x.getMonth() + n);
  x.setDate(Math.min(g, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
  return x;
}
export const giorniTra = (a, b) => Math.round(((typeof b === 'string' ? daIso(b) : b) - (typeof a === 'string' ? daIso(a) : a)) / 864e5);
/** «2 agosto 2026». */
export const lungo = (d) => { const x = typeof d === 'string' ? daIso(d) : d; return `${x.getDate() === 1 ? '1°' : x.getDate()} ${MESI[x.getMonth()]} ${x.getFullYear()}`; };
/** «entro l'11 marzo 2027», «entro il 1° aprile 2027», «entro il 5 maggio 2027». */
export const entro = (d) => { const t = lungo(d); return /^(8|11) /.test(t) ? `entro l'${t}` : `entro il ${t}`; };
/** «2 ago». */
export const breve = (d) => { const x = typeof d === 'string' ? daIso(d) : d; return `${x.getDate()} ${MESI[x.getMonth()].slice(0, 3)}`; };

/**
 * Tutte le date della frase, in ordine: { iso, i (posizione nel testo normalizzato), circa (se «tre mesi fa») }.
 * Senza anno vale l'ultima volta che quel giorno è passato (il «2 agosto» di dicembre è quello di quest'anno,
 * quello di gennaio è dell'anno prima). Con futuro: true le date senza anno possono stare anche avanti.
 */
export function date(x, { oggi, futuro = false } = {}) {
  const o = oggiDi(oggi);
  const out = [];
  const indietro = (d) => { if (!futuro && d > o) d.setFullYear(d.getFullYear() - 1); return d; };
  const valida = (d, g, m) => d.getDate() === g && d.getMonth() === m;
  for (const m of x.matchAll(/ (?:il |l'|dal |del |entro il )?(\d{1,2}|primo)(?:°|o)? (gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?: (\d{4}))?(?= )/g)) {
    const g = m[1] === 'primo' ? 1 : +m[1], me = MESI.indexOf(m[2]);
    const d = new Date(m[3] ? +m[3] : o.getFullYear(), me, g, 12);
    if (valida(d, g, me)) out.push({ iso: iso(m[3] ? d : indietro(d)), i: m.index });
  }
  for (const m of x.matchAll(/ (\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?(?= )/g)) {
    const g = +m[1], me = +m[2] - 1;
    if (me < 0 || me > 11) continue;
    const a = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : o.getFullYear();
    const d = new Date(a, me, g, 12);
    if (valida(d, g, me)) out.push({ iso: iso(m[3] ? d : indietro(d)), i: m.index });
  }
  for (const m of x.matchAll(/ (\d{4})-(\d{2})-(\d{2})(?= )/g)) out.push({ iso: `${m[1]}-${m[2]}-${m[3]}`, i: m.index });
  for (const m of x.matchAll(/ (oggi|stamattina|stasera|stanotte|ieri|ieri sera|l'altro ieri|altroieri|l'altroieri)(?= )/g)) {
    out.push({ iso: iso(piuGiorni(o, /ieri/.test(m[1]) ? (/altro/.test(m[1]) ? -2 : -1) : 0)), i: m.index });
  }
  for (const m of x.matchAll(new RegExp(` (\\d+|${PAROLA_NUMERO}) (giorn[oi]|settiman[ae]|mes[ei]|ann[oi]) fa(?= )`, 'g'))) {
    const n = numero(m[1]); const u = m[2][0];
    out.push({ iso: iso(u === 'g' ? piuGiorni(o, -n) : u === 's' ? piuGiorni(o, -7 * n) : piuMesi(o, u === 'm' ? -n : -12 * n)), i: m.index, circa: u !== 'g' });
  }
  for (const m of x.matchAll(/ (la settimana scorsa|il mese scorso|l'anno scorso)(?= )/g)) {
    out.push({ iso: iso(/settimana/.test(m[1]) ? piuGiorni(o, -7) : /mese/.test(m[1]) ? piuMesi(o, -1) : piuMesi(o, -12)), i: m.index, circa: true });
  }
  // togli i doppioni (la stessa data letta da due regole)
  const viste = new Set();
  return out.sort((a, b) => a.i - b.i).filter((d) => { const k = `${d.i}|${d.iso}`; if (viste.has(k)) return false; viste.add(k); return true; });
}

/** Le parole intorno a una posizione (40 caratteri prima, 15 dopo): per capire di quale data si parla. */
export const intorno = (x, i, prima = 40, dopo = 15) => x.slice(Math.max(0, i - prima), i + dopo);
export const vicino = (x, i, parole, prima = 40, dopo = 15) => { const t = intorno(x, i, prima, dopo); return parole.some((p) => t.includes(p)); };

// ---------- numeri ----------

/** Gli importi in euro, in ordine: { euro, i }. «175 euro», «€ 175», «1.200 €», «2 mila euro», «1,5 milioni». */
export function soldi(x) {
  const out = [];
  for (const m of x.matchAll(/ (?:€ ?)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))? ?(mila|milioni)? ?(?:€|euro|eur)(?= )/g)) {
    let v = Number(m[1].replace(/\./g, '')) + (m[2] ? Number(`0.${m[2]}`) : 0);
    if (m[3] === 'mila') v *= 1000; else if (m[3] === 'milioni') v *= 1e6;
    out.push({ euro: v, i: m.index });
  }
  for (const m of x.matchAll(/ € ?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?(?= )/g)) {
    if (!out.some((s) => Math.abs(s.i - m.index) < 3)) out.push({ euro: Number(m[1].replace(/\./g, '')) + (m[2] ? Number(`0.${m[2]}`) : 0), i: m.index });
  }
  return out.sort((a, b) => a.i - b.i);
}

/** Ore di ritardo: «4 ore di ritardo», «ritardo di tre ore e mezza», «5 ore in ritardo». */
export function oreRitardo(x) {
  const n = `(\\d+(?:,\\d)?|${PAROLA_NUMERO})`;
  const m = x.match(new RegExp(` ${n} or[ae]( e mezz[ao])? (?:di|in) ritardo`)) || x.match(new RegExp(` ritardo di ${n} or[ae]( e mezz[ao])?`)) || x.match(new RegExp(` ${n} or[ae]( e mezz[ao])? dopo`));
  return m ? numero(m[1]) + (m[2] ? 0.5 : 0) : null;
}
/** Minuti di ritardo: «90 minuti di ritardo». */
export function minutiRitardo(x) {
  const m = x.match(/ (\d+) minuti (?:di|in) ritardo/) || x.match(/ ritardo di (\d+) minuti/);
  return m ? Number(m[1]) : null;
}

/** Velocità in km/h: «a 72 all'ora», «72 km/h». */
export function velocita(x) {
  const m = x.match(/ (\d{2,3}) ?(?:km\/h|kmh|km orari|all'ora|chilometri orari)/);
  return m ? Number(m[1]) : null;
}

/** Età: «ho 67 anni», «67enne», «mia madre di 80 anni» (la prima). */
export function eta(x) {
  const m = x.match(/ (?:ho|di|ha|hai|compio|con) (\d{1,3}) anni/) || x.match(/ (\d{2,3})enne /);
  const n = m ? Number(m[1]) : null;
  return n !== null && n > 0 && n < 120 ? n : null;
}

/** Quanti di qualcosa: conta(x, 'figli') legge «due figli», «3 figli», «un figlio». */
export function conta(x, parola) {
  const radice = parola.replace(/[aeio]$/, '');
  const m = x.match(new RegExp(` (\\d+|${PAROLA_NUMERO}) ${radice}[aeio]`));
  return m ? numero(m[1]) : null;
}

// ---------- luoghi ----------

const PAROLE_VUOTE = new Set(['ne', 're', 'lu', 'po', 'lei', 'ora', 'casa', 'castello', 'calcio', 'cento', 'pace', 'vita', 'porto', 'fiume', 'monte', 'valle', 'piazza', 'corte', 'colle', 'bene', 'campo', 'santo', 'ponte', 'villa', 'torre', 'mare', 'sole', 'nove', 'tre', 'dieci', 'ville', 'paese', 'scuola', 'ospedale', 'banca', 'posta', 'volo', 'treno', 'comune', 'regione', 'provincia', 'stato']);

/** L'elenco dei Comuni pronto per la lettura: { perNome: Map(nome normalizzato → [comuni]), lunghezzaMax }. comuni = [[istat, nome, sigla], …]. */
export function indiceComuni(comuni, regioni = {}) {
  const perNome = new Map();
  let lunghezzaMax = 1;
  for (const [istat, nome, sigla] of comuni) {
    const k = norm(nome).trim();
    if (!perNome.has(k)) perNome.set(k, []);
    perNome.get(k).push({ istat, nome, sigla, regione: regioni[sigla] || '' });
    lunghezzaMax = Math.max(lunghezzaMax, k.split(' ').length);
  }
  return { perNome, lunghezzaMax };
}

/**
 * I Comuni nominati nella frase: { istat, nome, sigla, regione, i, omonimi }. Un nome conta se viene dopo
 * «a», «di», «in», «da», «comune di», «abito a»… oppure, nel testo originale, ha l'iniziale maiuscola.
 * La sigla tra parentesi o dopo il nome («Castro LE», «Castro (LE)») sceglie tra gli omonimi.
 */
export function comuni(x, indice, originale = '') {
  if (!indice) return [];
  const parole = x.trim().split(' ');
  const posizioni = [];
  let p = 1;
  for (const w of parole) { posizioni.push(p); p += w.length + 1; }
  const maiuscole = new Set();
  for (const m of String(originale).matchAll(/(?:^|[\s(,.;:'’])([A-ZÀ-Ý][\p{L}'’-]*(?:\s+(?:di|del|della|dei|delle|in|sul|sulla|al|d'|de|sant'|san|santa)?\s*[A-ZÀ-Ý][\p{L}'’-]*)*)/gu)) {
    maiuscole.add(norm(m[1]).trim());
  }
  const out = [];
  for (let a = 0; a < parole.length; a++) {
    for (let n = Math.min(indice.lunghezzaMax, parole.length - a); n >= 1; n--) {
      const k = parole.slice(a, a + n).join(' ');
      const trovati = indice.perNome.get(k);
      if (!trovati) continue;
      const prima = parole.slice(Math.max(0, a - 3), a).join(' ');
      const preposizione = /(^| )(a|ad|di|da|in|per|comune di|citta di|provincia di|abito a|vivo a|sto a|residente a|nato a)$/.test(prima) || /(^| )(a|ad|di|da|in)$/.test(prima);
      const maiuscolo = [...maiuscole].some((m) => m === k || m.endsWith(' ' + k) || m.startsWith(k + ' '));
      const corto = k.length < 4 || PAROLE_VUOTE.has(k);
      if (corto && !(maiuscolo && preposizione)) continue;
      if (!preposizione && !maiuscolo) continue;
      const dopo = parole[a + n];
      const sigla = dopo && /^[a-z]{2}$/.test(dopo) ? dopo.toUpperCase() : null;
      const scelti = sigla && trovati.some((c) => c.sigla === sigla) ? trovati.filter((c) => c.sigla === sigla) : trovati;
      out.push({ ...scelti[0], i: posizioni[a], omonimi: scelti.length > 1 ? scelti : null });
      a += n - 1;
      break;
    }
  }
  return out;
}

/** La via: «in via Garibaldi», «in piazza del Popolo 3». Restituisce il testo con le iniziali maiuscole. */
export function via(x) {
  const m = x.match(/ (via|viale|piazza|piazzale|corso|largo|vicolo|strada|lungomare|contrada|localita) ((?:[a-z'.]+ ){0,4}?[a-z'.]+)(?= (?:a|ad|in|nel|nella|vicino|davanti|angolo|all'altezza|e|che|dove|di fronte|\d+|$))/);
  if (!m) return null;
  return maiuscolo(`${m[1]} ${m[2]}`);
}

/** Iniziali maiuscole, tranne gli articoli e le preposizioni in mezzo. */
export const maiuscolo = (t) => t.split(' ').map((w, i) => (i > 0 && /^(di|del|della|dei|delle|degli|da|in|e|al|alla|d'|de|la|il|lo)$/.test(w) ? w : w.replace(/^(\p{L})/u, (c) => c.toUpperCase()).replace(/'(\p{L})/u, (m, c) => "'" + c.toUpperCase()))).join(' ');

// ---------- persone ----------

const PARENTI = [
  ['padre', 'padre', 'mio padre|mio papa|papa|babbo'], ['madre', 'madre', 'mia madre|mia mamma|mamma'], ['coniuge', 'coniuge', 'mio marito|mia moglie|marito|moglie'],
  ['convivente', 'convivente', 'il mio compagno|la mia compagna|mio compagno|mia compagna|convivente'], ['figlio', 'figlio', 'mio figlio|mia figlia'],
  ['fratello', 'fratello o sorella', 'mio fratello|mia sorella'], ['nonno', 'nonno o nonna', 'mio nonno|mia nonna'], ['zio', 'zio o zia', 'mio zio|mia zia'], ['suocero', 'suocero o suocera', 'mio suocero|mia suocera'],
];
/** Il primo parente nominato: { id, nome, testo } (id: padre, madre, coniuge, convivente, figlio, fratello, nonno, zio, suocero). */
export function parente(x) {
  let best = null;
  for (const [id, nome, re] of PARENTI) {
    const m = x.match(new RegExp(` (${re})(?= )`));
    if (m && (!best || m.index < best.i)) best = { id, nome, testo: m[1], i: m.index };
  }
  return best;
}

// ---------- scelte ----------

/** La prima opzione le cui parole compaiono: opzione(x, [['velocita', ['autovelox', 'tutor']], …]) → 'velocita'. */
export function opzione(x, regole) {
  let best = null;
  for (const [valore, parole] of regole) {
    for (const p of parole) {
      const i = x.indexOf(p);
      if (i >= 0 && (!best || i < best.i)) best = { valore, i };
    }
  }
  return best ? best.valore : null;
}
export const ce = (x, ...parole) => parole.some((p) => x.includes(p));

/** Il negato: «non ho pagato» → true per pagato? no. siNo(x, ['ho pagato', 'pagata'], ['non ho pagato', 'non l'ho pagata']) → true | false | null. */
export function siNo(x, si, no) {
  if (no.some((p) => x.includes(p))) return false;
  if (si.some((p) => x.includes(p))) return true;
  return null;
}

// ---------- formati ----------

export const euro = (n) => `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2, useGrouping: 'always' }).format(n)} €`;
export const intero = (n) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' }).format(n);

/** Tutti i lettori, passati a leggi(x, L) di ogni src/sportello.js. */
export const LETTORI = { norm, numero, date, intorno, vicino, soldi, oreRitardo, minutiRitardo, velocita, eta, conta, comuni, via, parente, opzione, ce, siNo, iso, daIso, oggiDi, piuGiorni, piuMesi, giorniTra, lungo, entro, breve, euro, intero, maiuscolo };
