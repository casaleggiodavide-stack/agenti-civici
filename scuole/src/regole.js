// «Le scuole del mio Comune»: gli edifici delle scuole statali di un Comune come li descrive l'Anagrafe
// dell'edilizia scolastica del Ministero dell'Istruzione e del Merito, con gli studenti e le classi,
// il confronto con la mediana dei Comuni della provincia e della Regione e, per ogni dato che manca o è «no»,
// cosa dice la norma, chi ne risponde e la richiesta di accesso civico pronta.
// Funzioni pure (niente DOM, niente rete): i dati li prepara scripts/scuole-dati.py e li passano
// l'interfaccia o il server MCP.

import { numeroIt } from './comune/schede.js';

/** Norme e scadenze verificate sui testi ufficiali vigenti il 5/12/2026. */
export const VERIFICATO = '2026-12-05';

const NORMATTIVA = (urn) => `https://www.normattiva.it/uri-res/N2Ls?${urn}`;

/** Fonti dei dati e delle norme (lette il 5/12/2026; copie in ~/dati-civici/scuole/norme/). */
export const FONTI = {
  edilizia: {
    titolo: 'Ministero dell\'Istruzione e del Merito, Portale unico dei dati della scuola: open data «Edilizia scolastica» (Anagrafe dell\'edilizia scolastica), licenza IODL 2.0',
    url: 'https://dati.istruzione.it/opendata/opendata/catalogo/elements1/?area=Edilizia%20Scolastica',
  },
  scuole: {
    titolo: 'Ministero dell\'Istruzione e del Merito, open data «Scuole»: anagrafe delle scuole statali, licenza IODL 2.0',
    url: 'https://dati.istruzione.it/opendata/opendata/catalogo/elements1/?area=Scuole',
  },
  studenti: {
    titolo: 'Ministero dell\'Istruzione e del Merito, open data «Studenti»: classi e alunni per scuola, licenza IODL 2.0',
    url: 'https://dati.istruzione.it/opendata/opendata/catalogo/elements1/?area=Studenti',
  },
  licenza: { titolo: 'Italian Open Data License 2.0', url: 'https://www.dati.gov.it/iodl/2.0/' },
  scuolaInChiaro: { titolo: 'Scuola in Chiaro, la scheda della scuola del Ministero', url: 'https://unica.istruzione.gov.it/cercalatuascuola/' },
  indicepa: { titolo: 'IndicePA, l\'indice dei domicili digitali delle pubbliche amministrazioni (CC BY 4.0)', url: 'https://www.indicepa.gov.it/' },
  competenze: {
    titolo: 'Legge 11 gennaio 1996, n. 23, art. 3, comma 1 (i Comuni per le scuole dell\'infanzia, elementari e medie; le Province per le superiori, i convitti e le istituzioni educative statali)',
    url: NORMATTIVA('urn:nir:stato:legge:1996-01-11;23~art3'),
  },
  anagrafe: {
    titolo: 'Legge 11 gennaio 1996, n. 23, art. 7 (Anagrafe nazionale dell\'edilizia scolastica, aggiornata dal Ministero con gli enti locali)',
    url: NORMATTIVA('urn:nir:stato:legge:1996-01-11;23~art7'),
  },
  edr: {
    titolo: 'Friuli Venezia Giulia: gli Enti di decentramento regionale esercitano le funzioni delle ex Province, compresa l\'edilizia degli istituti superiori (legge regionale 29 novembre 2019, n. 21, artt. 30-33)',
    url: 'https://www.regione.fvg.it/enti-controllati/dettaglio?id=2159',
  },
  agibilita: {
    titolo: 'D.P.R. 6 giugno 2001, n. 380 (Testo unico dell\'edilizia), art. 24: agibilità attestata con segnalazione certificata; comma 5, lettera b): serve il certificato di collaudo statico',
    url: NORMATTIVA('urn:nir:stato:decreto.del.presidente.della.repubblica:2001-06-06;380~art24'),
  },
  collaudo: {
    titolo: 'D.P.R. 6 giugno 2001, n. 380, art. 67: collaudo statico delle costruzioni la cui sicurezza interessa la pubblica incolumità',
    url: NORMATTIVA('urn:nir:stato:decreto.del.presidente.della.repubblica:2001-06-06;380~art67'),
  },
  attivita67: {
    titolo: 'D.P.R. 1° agosto 2011, n. 151, Allegato I, attività 67: scuole di ogni ordine, grado e tipo con oltre 100 persone presenti (categoria A fino a 150, B fino a 300, C oltre 300)',
    url: NORMATTIVA('urn:nir:stato:decreto.del.presidente.della.repubblica:2011-08-01;151'),
  },
  scia: {
    titolo: 'D.P.R. 1° agosto 2011, n. 151, art. 4: SCIA al Comando dei Vigili del fuoco prima dell\'esercizio dell\'attività',
    url: NORMATTIVA('urn:nir:stato:decreto.del.presidente.della.repubblica:2011-08-01;151~art4'),
  },
  rinnovo: {
    titolo: 'D.P.R. 1° agosto 2011, n. 151, art. 5: attestazione di rinnovo periodico della conformità antincendio ogni cinque anni',
    url: NORMATTIVA('urn:nir:stato:decreto.del.presidente.della.repubblica:2011-08-01;151~art5'),
  },
  termineAntincendio: {
    titolo: 'Decreto-legge 30 dicembre 2016, n. 244, art. 4, comma 2: adeguamento antincendio degli edifici scolastici entro il 31 dicembre 2027 (termine fissato dalla legge 21 febbraio 2025, n. 15, di conversione del decreto-legge 202/2024)',
    url: NORMATTIVA('urn:nir:stato:decreto.legge:2016-12-30;244~art4'),
  },
  dm2026: {
    titolo: 'Decreto del Ministro dell\'interno 31 marzo 2026 (Gazzetta Ufficiale n. 81 dell\'8 aprile 2026), artt. 1 e 2: SCIA parziale entro nove mesi dalla pubblicazione, completo adeguamento entro il 31 dicembre 2027, misure gestionali fino ad allora',
    url: 'https://www.gazzettaufficiale.it/eli/gu/2026/04/08/81/sg/pdf',
  },
  sismica: {
    titolo: 'Ordinanza del Presidente del Consiglio dei ministri 20 marzo 2003, n. 3274, art. 2, comma 3: verifica sismica a cura dei proprietari degli edifici rilevanti per le conseguenze di un collasso',
    url: 'https://www.protezionecivile.gov.it/static/a4b877358f71ec28ec125592377423c1/opcm-n-3274-del-20-marzo-2003.pdf',
  },
  sismicaScuole: {
    titolo: 'Decreto-legge 9 febbraio 2017, n. 8, art. 20-bis, commi 1 e 3: i documenti delle verifiche di vulnerabilità sismica si pubblicano sulla home page del sito della scuola; gli interventi necessari entrano nella programmazione triennale',
    url: NORMATTIVA('urn:nir:stato:decreto.legge:2017-02-09;8~art20bis'),
  },
  barriere: {
    titolo: 'D.P.R. 24 luglio 1996, n. 503, art. 23: gli edifici scolastici devono poter essere usati anche da studenti con difficoltà di deambulazione; senza ascensore, la classe va al piano terra',
    url: NORMATTIVA('urn:nir:stato:decreto.del.presidente.della.repubblica:1996-07-24;503~art23'),
  },
  dvr: {
    titolo: 'D.lgs. 9 aprile 2008, n. 81, art. 17, comma 1, lettera a): la valutazione dei rischi e il documento (DVR) sono obblighi del datore di lavoro',
    url: NORMATTIVA('urn:nir:stato:decreto.legislativo:2008-04-09;81~art17'),
  },
  emergenza: {
    titolo: 'D.lgs. 9 aprile 2008, n. 81, art. 43: gestione delle emergenze e piano di evacuazione',
    url: NORMATTIVA('urn:nir:stato:decreto.legislativo:2008-04-09;81~art43'),
  },
  interventi: {
    titolo: 'D.lgs. 9 aprile 2008, n. 81, art. 18, commi 3 e 3.1: gli interventi strutturali e di manutenzione sugli edifici delle scuole restano a carico dell\'ente proprietario; la scuola li chiede',
    url: NORMATTIVA('urn:nir:stato:decreto.legislativo:2008-04-09;81~art18'),
  },
  accesso: {
    titolo: 'D.lgs. 14 marzo 2013, n. 33, art. 5, commi 2, 3 e 6: accesso civico generalizzato, senza motivazione, risposta entro 30 giorni',
    url: NORMATTIVA('urn:nir:stato:decreto.legislativo:2013-03-14;33~art5'),
  },
};

/** Le lettere del campo «v» di ogni edificio, nell'ordine di scripts/scuole-dati.py. */
export const VOCI = ['agib', 'cpi', 'scia', 'rinnovo', 'inail', 'dvr', 'piano', 'barriere', 'rampe', 'ascensore', 'servoscala', 'bagni', 'porte',
  'tutelato', 'nato', 'palestra', 'mensa', 'fotovoltaico', 'collaudo'];

/** Cosa vuol dire ogni lettera. */
export const VALORI = { S: 'sì', N: 'no', P: 'in parte', X: 'non indicato', D: 'le schede non concordano', R: 'non richiesto', '-': 'edificio non presente' };

/** Gli indicatori del riepilogo per Comune (con le mediane calcolate dallo script dei dati). */
export const INDICATORI = {
  agib: 'Certificato di agibilità',
  antincendio: 'Prevenzione incendi (CPI o SCIA presentata)',
  collaudo: 'Collaudo statico (dato 2018/19)',
  barriere: 'Accorgimenti per le barriere architettoniche',
  dvr: 'Documento di valutazione dei rischi',
  piano: 'Piano di evacuazione',
};

export const ORDINI = {
  infanzia: 'scuola dell\'infanzia', primaria: 'scuola primaria', media: 'scuola secondaria di primo grado', comprensivo: 'istituto comprensivo',
  superiore: 'scuola secondaria di secondo grado', cpia: 'centro per l\'istruzione degli adulti', altro: 'scuola',
};

/** Le scadenze antincendio per gli edifici scolastici non ancora adeguati (DM 31/3/2026, art. 1; DL 244/2016, art. 4, c. 2). */
export const SCADENZE = {
  sciaParziale: { data: '2027-01-08', titolo: 'Prima SCIA antincendio degli edifici scolastici non adeguati', testo: 'Entro nove mesi dalla pubblicazione del decreto del 31 marzo 2026 (Gazzetta Ufficiale dell\'8 aprile 2026) l\'ente presenta ai Vigili del fuoco la SCIA che attesta almeno illuminazione di sicurezza, allarme, estintori, segnaletica e norme di esercizio.' },
  completo: { data: '2027-12-31', titolo: 'Completo adeguamento antincendio degli edifici scolastici', testo: 'Entro il 31 dicembre 2027 vanno attuate tutte le disposizioni del decreto del 26 agosto 1992 e presentata la SCIA di completo adeguamento.' },
};

/** La soglia dell'attività 67 del d.P.R. 151/2011: oltre 100 persone presenti. */
export const SOGLIA_PERSONE = 100;

export const AVVERTENZA_DATI = 'Un dato che manca o un «no» può dipendere da un ritardo nell\'aggiornamento della banca dati: l\'Anagrafe la compilano gli enti proprietari e il Ministero la pubblica circa un anno dopo. Non è la prova che il documento non esista: per saperlo si chiede all\'ente.';
export const AVVERTENZA_NORME = 'Le scadenze antincendio sono state spostate più volte: il decreto «milleproroghe» di fine anno e la legge di bilancio 2027 possono cambiarle di nuovo. Verifica sul testo vigente.';

export const normalizza = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/** «2027-01-08» → «8 gennaio 2027». */
export function dataIt(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${Number(m[3])} ${MESI[Number(m[2]) - 1]} ${m[1]}` : '';
}
const isoDi = (d) => (typeof d === 'string' ? d.slice(0, 10) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
const plurale = (n, uno, molti) => `${numeroIt(n)} ${n === 1 ? uno : molti}`;

/** Le lettere di un edificio in un oggetto: { agib: 'S', cpi: 'N', … }. */
export function leggiVoci(v) {
  const o = {};
  VOCI.forEach((k, i) => { o[k] = (v || '')[i] || 'X'; });
  return o;
}

/** Il codice meccanografico di una scuola: 2 lettere di provincia, 2 di tipo, 6 tra lettere e cifre. */
export const eCodiceScuola = (t) => /^[A-Z]{4}[0-9A-Z]{6}$/.test(String(t || '').trim().toUpperCase());

/** Un indicatore è «sì» per un edificio? «Antincendio» vale se c'è il CPI o la SCIA. */
export function indicatoreSi(voci, chiave) {
  if (chiave === 'antincendio') return voci.cpi === 'S' || voci.scia === 'S';
  return voci[chiave] === 'S';
}

/** La quota (0-100) di edifici con «sì» per un indicatore. */
export function quota(vociEdifici, chiave) {
  if (!vociEdifici.length) return null;
  return (100 * vociEdifici.filter((v) => indicatoreSi(v, chiave)).length) / vociEdifici.length;
}

/** Confronto in punti percentuali con la mediana: entro 5 punti è «in linea». */
export function confronta(valore, mediana) {
  if (valore === null || valore === undefined || mediana === null || mediana === undefined) return null;
  const d = Math.round(valore - mediana);
  if (Math.abs(valore - mediana) < 5) return { tono: 'pari', parola: 'in linea con la mediana' };
  return d > 0 ? { tono: 'piu', parola: `${d} punti sopra la mediana` } : { tono: 'meno', parola: `${-d} punti sotto la mediana` };
}

// ---------- ricerca ----------

/** Prepara l'indice dei Comuni dal file dati/comuni.json. */
export function indicizza(elenco) {
  if (elenco.righe) return elenco;
  return {
    ...elenco,
    righe: elenco.comuni.map(([istat, nome, sigla, regione, edifici, scuole]) => ({ istat, nome, sigla, regione, edifici, scuole, k: normalizza(nome) })),
  };
}

/** I Comuni che corrispondono a quello che hai scritto: prima il nome esatto, poi chi comincia così. Accetta «Castro LE». */
export function cerca(indice, testo, limite = 8) {
  const idx = indicizza(indice);
  let t = normalizza(testo).replace(/^comune di /, '');
  if (!t) return [];
  let sigla = '';
  const m = t.match(/^(.*?)\s+([a-z]{2})$/);
  if (m && idx.righe.some((r) => r.sigla.toLowerCase() === m[2] && r.k.startsWith(m[1]))) { t = m[1]; sigla = m[2].toUpperCase(); }
  const punti = (r) => (r.k === t ? 3 : r.k.startsWith(t) ? 2 : r.k.includes(` ${t}`) ? 1 : r.k.includes(t) ? 0.5 : -1);
  return idx.righe
    .filter((r) => (!sigla || r.sigla === sigla) && punti(r) >= 0)
    .sort((a, b) => punti(b) - punti(a) || b.edifici - a.edifici || a.k.localeCompare(b.k))
    .slice(0, limite);
}

/**
 * Le scuole che corrispondono a un nome o a un codice meccanografico (dati/scuole.json: [codice, nome, istat, attiva]).
 * Con un codice completo torna solo quella scuola; con un nome, tutte le parole devono comparire. Prima le scuole attive.
 */
export function cercaScuole(indiceScuole, testo, limite = 8, comuni = null) {
  const q = String(testo || '').trim().toUpperCase();
  const righe = indiceScuole.scuole || indiceScuole;
  if (eCodiceScuola(q)) return righe.filter((r) => r[0] === q).map(rigaScuola(comuni));
  const parole = normalizza(testo).split(' ').filter((p) => p.length > 1 || /\d/.test(p));
  if (!parole.length) return [];
  if (parole.length === 1 && /^[a-z]{4}\d/.test(parole[0])) return righe.filter((r) => r[0].toLowerCase().startsWith(parole[0])).slice(0, limite).map(rigaScuola(comuni));
  const nomeComune = (istat) => comuni?.get?.(istat)?.k || '';
  const q2 = parole.join(' ');
  const trovate = [];
  for (const r of righe) {
    const n = normalizza(r[1]);
    const t = ` ${n} ${nomeComune(r[2])} `;
    if (!parole.every((p) => t.includes(` ${p}`))) continue;
    // prima il nome uguale, poi chi comincia così, poi le parole nel nome, poi solo nel nome del Comune
    const punti = n === q2 ? 3 : n.startsWith(q2) ? 2 : parole.every((p) => ` ${n} `.includes(` ${p}`)) ? 1 : 0;
    trovate.push([punti, n, r]);
  }
  return trovate.sort((a, b) => b[0] - a[0] || b[2][3] - a[2][3] || a[1].length - b[1].length || a[1].localeCompare(b[1]))
    .slice(0, limite).map((x) => rigaScuola(comuni)(x[2]));
}
const rigaScuola = (comuni) => ([codice, nome, istat, attiva]) => {
  const c = comuni?.get?.(istat);
  return { codice, nome, istat, attiva: !!attiva, comune: c?.nome || '', sigla: c?.sigla || '' };
};

/** Mappa istat → riga del Comune, per la ricerca delle scuole. */
export const mappaComuni = (elenco) => new Map(indicizza(elenco).righe.map((r) => [r.istat, r]));

// ---------- chi è responsabile ----------

/** «Comune di Treviso» → «del Comune di Treviso» (prep 'di') o «al Comune di Treviso» (prep 'a'). */
export function conArticolo(nome, prep = 'di') {
  const n = String(nome || '');
  if (/^l'/.test(n)) return `${prep === 'a' ? 'al' : 'del'}${n}`;
  const genere = /^(Provincia|Città|Citta|Regione)/i.test(n) ? 'f' : /^(Ente|Unione|Istituto)/i.test(n) ? 'apo' : 'm';
  const art = { di: { m: 'del ', f: 'della ', apo: "dell'" }, a: { m: 'al ', f: 'alla ', apo: "all'" } }[prep === 'a' ? 'a' : 'di'][genere];
  return `${art}${n}`;
}

/**
 * L'ente che deve realizzare, fornire e mantenere l'edificio (legge 23/1996, art. 3): il Comune per infanzia,
 * primaria e media, la Provincia o Città metropolitana per le superiori (in Friuli Venezia Giulia l'Ente di
 * decentramento regionale, in Valle d'Aosta la Regione). Per i CPIA la legge non lo dice: «nd».
 */
export function responsabile(enti, ctx) {
  const tipi = (enti && enti.length ? enti : ['nd']).filter((t, i, a) => a.indexOf(t) === i);
  const lista = [];
  if (tipi.includes('comune')) lista.push({ tipo: 'comune', nome: `Comune di ${ctx.comune.nome}`, pec: ctx.comune.pec || '', sito: ctx.comune.sito || '', per: 'infanzia, primaria e secondaria di primo grado' });
  if (tipi.includes('provincia')) {
    if (ctx.ente) lista.push({ tipo: 'provincia', nome: ctx.ente.nome, pec: ctx.ente.pec || '', sito: ctx.ente.sito || '', per: 'scuole superiori, convitti ed educandati' });
    else lista.push({ tipo: 'provincia', nome: `l'ente di area vasta della provincia di ${ctx.comune.sigla}`, pec: '', sito: '', per: 'scuole superiori, convitti ed educandati' });
  }
  const fvg = ['GO', 'PN', 'TS', 'UD'].includes(ctx.comune.sigla);
  const norme = ['competenze'];
  if (fvg && tipi.includes('provincia')) norme.push('edr');
  return {
    tipi, enti: lista, norme,
    nd: tipi.includes('nd'),
    nota: tipi.includes('nd') ? 'Per i centri per l\'istruzione degli adulti (CPIA) e per le scuole senza ordine indicato la legge 23/1996 non dice chi fornisce l\'edificio: chiedi alla scuola chi è il proprietario.' : '',
    valle: ctx.comune.sigla === 'AO' && tipi.includes('provincia') ? 'In Valle d\'Aosta non ci sono Province: le loro funzioni le esercita la Regione.' : '',
  };
}

// ---------- le voci di un edificio ----------

/** Il numero di alunni e classi delle scuole che usano l'edificio (2024/25). Se una scuola usa più edifici gli alunni non si possono dividere: `esatto` è falso. */
export function alunniEdificio(edificio, scuole) {
  let alunni = 0, classi = 0, noti = 0, esatto = true;
  for (const c of edificio.sc) {
    const s = scuole[c];
    if (!s || s.alunni === undefined) continue;
    alunni += s.alunni; classi += s.classi || 0; noti += 1;
    if ((s.edifici || []).length > 1) esatto = false;
  }
  return noti ? { alunni, classi, esatto } : null;
}

/** L'edificio supera la soglia dei 100 presenti dell'attività 67? «si» se lo dicono gli alunni da soli, altrimenti «dipende». */
export function sopraSoglia(numeri) {
  if (!numeri) return 'dipende';
  return numeri.esatto && numeri.alunni > SOGLIA_PERSONE ? 'si' : 'dipende';
}

const statoDa = (x) => ({ S: 'si', N: 'no', P: 'parte', X: 'manca', D: 'discorde', R: 'non_richiesto', '-': 'assente' }[x] || 'manca');
const TONO = { si: 'si', no: 'forse', parte: 'forse', manca: 'forse', discorde: 'forse', non_pubblicato: 'neutro', non_richiesto: 'neutro', assente: 'neutro' };
const DA_CHIEDERE = new Set(['no', 'parte', 'manca', 'discorde', 'non_pubblicato', 'assente']);

/**
 * Le voci di un edificio: per ognuna lo stato, il valore scritto nella banca dati, cosa dice la norma e chi ne risponde.
 * oggi: per dire se la scadenza della prima SCIA antincendio è passata.
 */
export function vociEdificio(edificio, scuole, oggi = new Date()) {
  const v = leggiVoci(edificio.v);
  const oggiIso = isoDi(oggi);
  const numeri = alunniEdificio(edificio, scuole);
  const out = [];
  const voce = (id, titolo, stato, valore, spiega, norme, chi = 'ente', extra = {}) => out.push({
    id, titolo, stato, tono: TONO[stato] || 'neutro', valore, spiega, norme, chi, chiedi: DA_CHIEDERE.has(stato), ...extra,
  });

  // 1. Agibilità
  {
    const st = statoDa(v.agib);
    const spiega = st === 'si'
      ? 'L\'ente ha indicato il certificato di agibilità o la segnalazione certificata che lo sostituisce.'
      : 'L\'agibilità attesta sicurezza, igiene e salubrità dell\'edificio e la conformità al progetto; oggi si attesta con una segnalazione certificata allo sportello unico per l\'edilizia, che comprende il collaudo statico.';
    voce('agib', 'Certificato di agibilità', st, VALORI[v.agib], spiega, ['agibilita']);
  }

  // 2. Prevenzione incendi: CPI, SCIA, rinnovo periodico
  {
    const lettere = [v.cpi, v.scia];
    let st = 'manca';
    if (lettere.includes('S')) st = 'si';
    else if (lettere.includes('P')) st = 'parte';
    else if (lettere.includes('D')) st = 'discorde';
    else if (lettere.includes('N')) st = 'no';
    const soglia = sopraSoglia(numeri);
    const parti = [];
    if (st === 'si') parti.push(v.cpi === 'S' ? 'L\'ente ha indicato il certificato di prevenzione incendi (CPI).' : 'L\'ente ha indicato la SCIA antincendio presentata ai Vigili del fuoco.');
    else {
      parti.push(`La scuola è un'attività controllata dai Vigili del fuoco se ci sono più di ${SOGLIA_PERSONE} persone presenti, insegnanti e personale compresi (attività 67).`);
      if (soglia === 'si') parti.push(`Le scuole di questo edificio hanno ${numeroIt(numeri.alunni)} alunni: la soglia è superata.`);
      else if (numeri) parti.push(`Le scuole di questo edificio hanno ${numeroIt(numeri.alunni)} alunni${numeri.esatto ? '' : ', ma alcune usano anche altri edifici'}: se la soglia è superata dipende da quante persone ci sono in tutto.`);
      parti.push(`Per gli edifici scolastici non ancora adeguati la legge fissa il termine al ${dataIt(SCADENZE.completo.data)}.`);
      parti.push(oggiIso <= SCADENZE.sciaParziale.data
        ? `Prima, entro l'${dataIt(SCADENZE.sciaParziale.data)}, l'ente deve presentare una SCIA che attesti almeno allarme, estintori, segnaletica, illuminazione di sicurezza e norme di esercizio.`
        : `Il termine per la prima SCIA (allarme, estintori, segnaletica, illuminazione di sicurezza) è scaduto l'${dataIt(SCADENZE.sciaParziale.data)}.`);
      parti.push('Fino all\'adeguamento scuola ed ente devono adottare misure di gestione del rischio, tra cui due esercitazioni antincendio in più all\'anno.');
    }
    const dettaglio = [`CPI: ${VALORI[v.cpi]}`, `SCIA antincendio: ${VALORI[v.scia]}`, `attestazione di rinnovo periodico: ${VALORI[v.rinnovo]}`];
    voce('antincendio', 'Prevenzione incendi', st, dettaglio.join(' · '), parti.join(' '), ['attivita67', 'scia', 'rinnovo', 'termineAntincendio', 'dm2026'], 'ente', { soglia, scadenze: st === 'si' ? [] : [SCADENZE.sciaParziale, SCADENZE.completo] });
  }

  // 3. Collaudo statico (ultimo dato pubblicato: 2018/19)
  {
    const st = statoDa(v.collaudo);
    const spiega = {
      si: 'Nel 2018/19 l\'ente aveva indicato il certificato di collaudo statico. Dopo quell\'anno il Ministero non pubblica più questo campo.',
      non_richiesto: 'Nel 2018/19 l\'ente aveva indicato il collaudo statico come «non richiesto» (per esempio per edifici costruiti prima che fosse obbligatorio).',
      assente: 'L\'edificio non compare nei dati 2018/19, gli ultimi in cui il Ministero ha pubblicato il collaudo statico: il dato non si conosce.',
    }[st] || 'Nel 2018/19, l\'ultimo anno pubblicato, il certificato di collaudo statico non risultava. Ogni costruzione la cui sicurezza interessa la pubblica incolumità va collaudata da un ingegnere o architetto indipendente, e il certificato serve per l\'agibilità.';
    voce('collaudo', 'Collaudo statico', st, `${VALORI[v.collaudo]} (dato 2018/19)`, spiega, ['collaudo', 'agibilita'], 'ente', { vecchio: true });
  }

  // 4-5. Sismica: il dato non è negli open data
  {
    const zona = edificio.zona;
    const zonaTesto = zona ? `Il Comune è in zona sismica ${zona} (1 è la più pericolosa, 4 la meno pericolosa).` : 'La zona sismica del Comune non è indicata.';
    voce('vulnerabilita', 'Verifica di vulnerabilità sismica', 'non_pubblicato', 'non pubblicato negli open data',
      `${zonaTesto} Il Ministero non pubblica negli open data se l'edificio ha la verifica. La verifica spetta al proprietario dell'edificio e i documenti delle verifiche vanno pubblicati sulla home page del sito della scuola che lo usa: guarda lì, poi chiedi all'ente.`,
      ['sismica', 'sismicaScuole'], 'ente', { zona });
    voce('adeguamento', 'Adeguamento o miglioramento sismico', 'non_pubblicato', 'non pubblicato negli open data',
      'Se la verifica mostra che servono lavori, gli interventi di miglioramento o adeguamento sismico entrano nella programmazione triennale nazionale dell\'edilizia scolastica. Se e quando sono stati fatti lo sa l\'ente proprietario.',
      ['sismicaScuole'], 'ente');
  }

  // 6. Barriere architettoniche
  {
    const st = statoDa(v.barriere);
    const dett = [['rampe', 'rampe d\'accesso'], ['ascensore', 'ascensore'], ['servoscala', 'servoscala o piattaforma'], ['bagni', 'servizi igienici a norma'], ['porte', 'porte larghe almeno 90 cm']]
      .map(([k, n]) => `${n}: ${VALORI[v[k]]}`);
    const piani = edificio.piani;
    let spiega = st === 'si'
      ? 'L\'ente ha indicato accorgimenti per superare le barriere architettoniche. Il dettaglio dice quali.'
      : 'Gli edifici scolastici devono poter essere usati anche da chi ha difficoltà a camminare.';
    if (piani > 1 && v.ascensore !== 'S' && v.servoscala !== 'S') spiega += ` L'edificio ha ${piani} piani e non risulta un ascensore o un servoscala: in questo caso la classe di un alunno che non cammina va al piano terra, raggiungibile senza gradini.`;
    voce('barriere', 'Barriere architettoniche', st, `${VALORI[v.barriere]} · ${dett.join(' · ')}`, spiega, ['barriere'], 'ente');
  }

  // 7. Documenti della scuola: DVR e piano di evacuazione
  for (const [id, titolo, norma, cosa] of [['dvr', 'Documento di valutazione dei rischi', 'dvr', 'Il documento di valutazione dei rischi'], ['piano', 'Piano di evacuazione', 'emergenza', 'Il piano di emergenza e di evacuazione']]) {
    const st = statoDa(v[id]);
    voce(id, titolo, st, VALORI[v[id]],
      st === 'si' ? `${cosa} risulta. Lo tiene e lo aggiorna la scuola.` : `${cosa} è un obbligo del datore di lavoro della scuola: si chiede alla scuola. Gli interventi sull'edificio che il documento indica restano invece all'ente proprietario.`,
      [norma, 'interventi'], 'scuola');
  }
  return out;
}

/** Gli altri dati pubblicati sull'edificio, senza giudizio. */
export function altriDati(edificio) {
  const v = leggiVoci(edificio.v);
  const righe = [];
  if (edificio.anno) righe.push(['Anno di costruzione', String(edificio.anno)]);
  else if (edificio.periodo) righe.push(['Periodo di costruzione', edificio.periodo]);
  else righe.push(['Anno di costruzione', 'non indicato']);
  if (v.nato === 'S') righe.push(['Costruito come scuola', 'sì']);
  else if (v.nato === 'N') righe.push(['Costruito come scuola', `no, adattato${edificio.adatt ? ` nel ${edificio.adatt}` : ''}`]);
  if (edificio.piani) righe.push(['Piani', String(edificio.piani)]);
  if (edificio.zona) righe.push(['Zona sismica del Comune', String(edificio.zona)]);
  righe.push(['Libretto INAIL della centrale termica', VALORI[v.inail]]);
  righe.push(['Edificio tutelato (beni culturali)', VALORI[v.tutelato]]);
  righe.push(['Palestra', VALORI[v.palestra]]);
  righe.push(['Mensa', VALORI[v.mensa]]);
  righe.push(['Impianto fotovoltaico', VALORI[v.fotovoltaico]]);
  return righe;
}

/** La scheda completa di un edificio. */
export function schedaEdificio(id, edificio, scuole, ctx, oggi = new Date()) {
  const voci = vociEdificio(edificio, scuole, oggi);
  const resp = responsabile(edificio.enti, ctx);
  return {
    id, indirizzo: [edificio.ind, edificio.cap].filter(Boolean).join(', '), istat: edificio.istat,
    anno: edificio.anno, periodo: edificio.periodo, zona: edificio.zona, piani: edificio.piani,
    scuole: edificio.sc.map((c) => schedaScuolaBreve(c, scuole[c])),
    numeri: alunniEdificio(edificio, scuole),
    voci, altri: altriDati(edificio), responsabile: resp,
    daChiedere: voci.filter((x) => x.chiedi && x.chi === 'ente').map((x) => x.id),
    daChiedereScuola: voci.filter((x) => x.chiedi && x.chi === 'scuola').map((x) => x.id),
  };
}

function schedaScuolaBreve(codice, s) {
  if (!s) return { codice, nome: codice, ordine: 'altro', ordineNome: ORDINI.altro };
  return {
    codice, nome: s.nome || codice, tipo: s.tipo, ordine: s.ordine, ordineNome: ORDINI[s.ordine] || ORDINI.altro, indirizzo: s.ind,
    istituto: s.istituto, nomeIstituto: s.nomeIstituto, alunni: s.alunni ?? null, classi: s.classi ?? null,
    attiva: !!s.attiva, sito: s.sito || '', email: s.email || '', pec: s.pec || '', edifici: s.edifici || [],
    scuolaInChiaro: `${FONTI.scuolaInChiaro.url}istituti/${encodeURIComponent(codice)}/`,
  };
}

const contesto = (indice, istat) => {
  const elenco = indicizza(indice.elenco);
  const riga = elenco.righe.find((r) => r.istat === istat);
  if (!riga) return null;
  const prov = indice.province?.[riga.sigla];
  const datiComune = prov?.comuni?.[istat] || {};
  return {
    elenco, prov,
    comune: { istat, nome: riga.nome, sigla: riga.sigla, regione: riga.regione, pec: datiComune.pec || '', sito: datiComune.sito || '' },
    ente: prov?.ente || elenco.enti?.[riga.sigla] || null,
    datiComune,
  };
};

const fontiDati = (elenco) => ({
  edilizia: elenco.edilizia, studenti: elenco.studenti, anagrafe: elenco.anagrafe, licenza: elenco.licenza || 'IODL 2.0',
});

// ---------- il Comune ----------

/** I periodi di costruzione usati dal Ministero, dal più vecchio. */
export const PERIODI = [[1799, 'prima del 1800'], [1899, 'tra il 1800 e il 1899'], [1933, 'tra il 1900 e il 1933'], [1949, 'tra il 1934 e il 1949'],
  [1970, 'tra il 1950 e il 1970'], [1975, 'tra il 1971 e il 1975'], [1992, 'tra il 1976 e il 1992'], [1996, 'tra il 1993 e il 1996'],
  [2008, 'tra il 1997 e il 2008'], [2017, 'tra il 2009 e il 2017'], [9999, 'dal 2018 in poi']];

/** Il periodo di costruzione di un edificio: dall'anno se c'è, altrimenti quello indicato dall'ente. */
export function periodoDi(e) {
  if (e.anno) return PERIODI.find(([fine]) => e.anno <= fine)[1];
  return PERIODI.some(([, p]) => p === e.periodo) ? e.periodo : 'non indicato';
}

/**
 * Il riepilogo degli edifici scolastici di un Comune.
 * indice: { elenco: contenuto di dati/comuni.json, province: { SIGLA: contenuto di dati/p/SIGLA.json } }
 */
export function scuoleComune(indice, istat, oggi = new Date()) {
  const ctx = contesto(indice, istat);
  if (!ctx) return { trovato: false, istat };
  const { elenco, prov, comune } = ctx;
  const base = { trovato: true, tipo: 'comune', comune, dati: fontiDati(elenco), verificato: VERIFICATO };
  if (['TN', 'BZ'].includes(comune.sigla)) {
    return { ...base, esito: 'fuori', motivo: 'In Trentino-Alto Adige le scuole sono delle Province autonome di Trento e di Bolzano: l\'Anagrafe dell\'edilizia scolastica del Ministero non le comprende. Chiedi alla Provincia autonoma.' };
  }
  if (!prov) return { ...base, esito: 'serve_dato', motivo: `Mancano i dati della provincia ${comune.sigla}.` };
  const ids = ctx.datiComune.edifici || [];
  const scuoleComuneCodici = ctx.datiComune.scuole || [];
  if (!ids.length) {
    return {
      ...base, esito: 'nessuno', n: 0,
      scuole: scuoleComuneCodici.map((c) => schedaScuolaBreve(c, prov.scuole[c])),
      motivo: 'L\'Anagrafe dell\'edilizia scolastica non indica edifici di scuole statali in questo Comune.',
    };
  }
  const edifici = ids.map((id) => schedaEdificio(id, prov.edifici[id], prov.scuole, ctx, oggi));
  const vociE = ids.map((id) => leggiVoci(prov.edifici[id].v));
  const medP = elenco.mediane?.provincia?.[comune.sigla] || {};
  const medR = elenco.mediane?.regione?.[comune.regione] || {};
  const indicatori = Object.entries(INDICATORI).map(([id, nome]) => {
    const q = quota(vociE, id);
    return {
      id, nome, si: vociE.filter((x) => indicatoreSi(x, id)).length, n: vociE.length, quota: q,
      medianaProvincia: medP[id] ?? null, medianaRegione: medR[id] ?? null,
      confrontoProvincia: confronta(q, medP[id]), confrontoRegione: confronta(q, medR[id]),
    };
  });
  const perEnte = { comune: 0, provincia: 0, entrambi: 0, nd: 0 };
  for (const e of edifici) {
    const t = e.responsabile.tipi.filter((x) => x !== 'nd');
    if (t.length === 2) perEnte.entrambi += 1;
    else if (t.length === 1) perEnte[t[0]] += 1;
    else perEnte.nd += 1;
  }
  const attive = scuoleComuneCodici.filter((c) => prov.scuole[c]?.attiva);
  let alunni = 0, classi = 0;
  const contate = new Set();
  for (const e of edifici) for (const s of e.scuole) if (!contate.has(s.codice) && s.alunni !== null && s.alunni !== undefined) { contate.add(s.codice); alunni += s.alunni; classi += s.classi || 0; }
  const periodi = {};
  for (const e of edifici) {
    const p = periodoDi(e);
    periodi[p] = (periodi[p] || 0) + 1;
  }
  return {
    ...base, esito: 'ok', n: edifici.length, scuoleAttive: attive.length, alunni, classi, perEnte, indicatori,
    medianeComuni: { provincia: medP.comuni ?? null, regione: medR.comuni ?? null }, periodi,
    enti: responsabile(['comune', 'provincia'], ctx).enti,
    edifici,
    daChiedere: edifici.filter((e) => e.daChiedere.some((x) => !['vulnerabilita', 'adeguamento'].includes(x))).length,
    avvertenze: [AVVERTENZA_DATI, AVVERTENZA_NORME],
    scadenze: [SCADENZE.sciaParziale, SCADENZE.completo].map((s) => ({ ...s, passata: isoDi(oggi) > s.data })),
  };
}

// ---------- la scuola ----------

/**
 * La scheda di una scuola (codice meccanografico del plesso) con i suoi edifici.
 * indice: { elenco, scuole: contenuto di dati/scuole.json, province: { SIGLA: … } }
 */
export function scuola(indice, codice, oggi = new Date()) {
  const cod = String(codice || '').trim().toUpperCase();
  const riga = (indice.scuole?.scuole || indice.scuole || []).find((r) => r[0] === cod);
  if (!riga) return { trovato: false, codice: cod, motivo: eCodiceScuola(cod) ? 'Codice non presente nell\'anagrafe delle scuole statali 2024/25-2026/27.' : 'Il codice meccanografico ha 10 caratteri: 4 lettere e 6 tra lettere e cifre, per esempio RMIC8DZ00R.' };
  const ctx = contesto(indice, riga[2]);
  if (!ctx) return { trovato: false, codice: cod, motivo: 'Comune della scuola non trovato.' };
  const base = { trovato: true, tipo: 'scuola', comune: ctx.comune, dati: fontiDati(ctx.elenco), verificato: VERIFICATO };
  if (!ctx.prov) return { ...base, esito: 'serve_dato', codice: cod, motivo: `Mancano i dati della provincia ${ctx.comune.sigla}.` };
  const s = ctx.prov.scuole[cod];
  if (!s) return { ...base, esito: 'serve_dato', codice: cod, motivo: 'La scuola non è nel file della provincia.' };
  const scheda = schedaScuolaBreve(cod, s);
  let edificiDi = s.edifici || [];
  let codicePrima = null;
  if (!edificiDi.length && s.codicePrima && ctx.prov.scuole[s.codicePrima]) {
    codicePrima = s.codicePrima;
    edificiDi = ctx.prov.scuole[s.codicePrima].edifici || [];
  }
  const edifici = edificiDi.filter((id) => ctx.prov.edifici[id]).map((id) => schedaEdificio(id, ctx.prov.edifici[id], ctx.prov.scuole, ctx, oggi));
  return {
    ...base, esito: edifici.length ? 'ok' : 'senza_edifici', scuola: scheda, codicePrima, edifici,
    motivo: edifici.length ? '' : 'Per questo codice l\'Anagrafe dell\'edilizia scolastica 2024/25 non indica edifici. Succede quando la scuola ha cambiato codice dopo il 2024/25 o quando l\'ente non ha ancora aggiornato la banca dati. Puoi chiedere all\'ente i documenti dell\'edificio.',
    avvertenze: [AVVERTENZA_DATI, AVVERTENZA_NORME],
    scadenze: [SCADENZE.sciaParziale, SCADENZE.completo].map((x) => ({ ...x, passata: isoDi(oggi) > x.data })),
  };
}

// ---------- la richiesta di accesso civico ----------

const DOCUMENTI = {
  agib: 'il certificato di agibilità o la segnalazione certificata per l\'agibilità (d.P.R. 380/2001, art. 24)',
  antincendio: 'il certificato di prevenzione incendi o la SCIA antincendio con la ricevuta del Comando dei Vigili del fuoco, l\'ultima attestazione di rinnovo periodico, la SCIA prevista dal decreto del Ministro dell\'interno 31 marzo 2026 se già presentata, e il cronoprogramma dei lavori di adeguamento antincendio',
  collaudo: 'il certificato di collaudo statico (d.P.R. 380/2001, art. 67) o la dichiarazione che lo sostituisce',
  vulnerabilita: 'la verifica di vulnerabilità sismica dell\'edificio, con la data e l\'esito (OPCM 3274/2003, art. 2, comma 3; d.l. 8/2017, art. 20-bis)',
  adeguamento: 'i progetti e gli atti di eventuali interventi di miglioramento o adeguamento sismico, eseguiti o programmati',
  barriere: 'gli atti sugli accorgimenti per il superamento delle barriere architettoniche e su eventuali lavori programmati (d.P.R. 503/1996, art. 23)',
  dvr: 'il documento di valutazione dei rischi della scuola, per le parti che riguardano l\'edificio (d.lgs. 81/2008, art. 17)',
  piano: 'il piano di emergenza e di evacuazione (d.lgs. 81/2008, art. 43)',
};

/**
 * Il testo della richiesta di accesso civico generalizzato (d.lgs. 33/2013, art. 5, comma 2) per i documenti di un edificio.
 * I dati di chi scrive restano segnaposto da completare: non passano da qui.
 */
export function richiesta(edificio, ente, voci = edificio.daChiedere) {
  const documenti = voci.filter((v) => DOCUMENTI[v]).map((v) => DOCUMENTI[v]);
  const scuole = edificio.scuole.map((s) => `${s.nome} (${s.codice})`).join(', ');
  const oggetto = `Richiesta di accesso civico generalizzato: documenti di sicurezza dell'edificio scolastico ${edificio.indirizzo || ''} (codice edificio ${edificio.id})`.replace(/\s+/g, ' ');
  const corpo = [
    `Spett.le ${ente?.nome || '[ente proprietario dell\'edificio]'}`,
    ente?.pec ? `PEC: ${ente.pec}` : 'PEC: [indirizzo PEC dell\'ente, da IndicePA]',
    '',
    `Oggetto: ${oggetto}`,
    '',
    `Il/la sottoscritto/a [nome e cognome], ai sensi dell'articolo 5, comma 2, del decreto legislativo 14 marzo 2013, n. 33, chiede di ricevere copia dei seguenti documenti, o l'indicazione della pagina in cui sono già pubblicati, relativi all'edificio scolastico di ${edificio.indirizzo || '[indirizzo]'}, codice edificio ${edificio.id} dell'Anagrafe dell'edilizia scolastica, che ospita: ${scuole || '[scuole]'}.`,
    '',
    ...documenti.map((d, i) => `${i + 1}. ${d};`),
    '',
    'Nell\'Anagrafe dell\'edilizia scolastica pubblicata dal Ministero dell\'Istruzione e del Merito (dati 2024/25) questi documenti risultano assenti, incompleti o non indicati. Se nel frattempo l\'Anagrafe va aggiornata, chiedo di aggiornarla.',
    'Chiedo di ricevere i documenti in formato elettronico all\'indirizzo [email o PEC]. La richiesta non richiede motivazione e va conclusa con un provvedimento espresso entro 30 giorni (d.lgs. 33/2013, art. 5, commi 3 e 6).',
    '',
    '[luogo e data]',
    '[firma]',
  ];
  return { oggetto, testo: corpo.join('\n'), destinatario: ente?.pec || '', documenti: documenti.length };
}

// ---------- testo per l'assistente e per il server MCP ----------

const pct = (x) => (x === null || x === undefined ? 'n.d.' : `${Math.round(x)}%`);

function testoEdificio(e) {
  const righe = [`- Edificio ${e.id}, ${e.indirizzo || 'indirizzo non indicato'}${e.anno ? `, costruito nel ${e.anno}` : e.periodo ? `, costruito ${e.periodo}` : ''}${e.zona ? `, zona sismica ${e.zona}` : ''}.`];
  righe.push(`  Scuole: ${e.scuole.map((s) => `${s.nome} (${s.codice}, ${s.ordineNome}${s.alunni !== null && s.alunni !== undefined ? `, ${numeroIt(s.alunni)} alunni in ${numeroIt(s.classi)} classi` : ''})`).join('; ')}.`);
  for (const v of e.voci) righe.push(`  ${v.titolo}: ${v.valore}.${v.chiedi ? ` ${v.spiega}` : ''}`);
  const r = e.responsabile;
  righe.push(`  Responsabile dell'edificio (legge 23/1996, art. 3): ${r.enti.map((x) => `${x.nome}${x.pec ? `, PEC ${x.pec}` : ''}`).join(' e ') || 'non indicato dalla legge'}.${r.nota ? ` ${r.nota}` : ''}${r.valle ? ` ${r.valle}` : ''}`);
  return righe.join('\n');
}

/** L'esito in testo semplice. Per un Comune elenca al massimo `edifici` edifici (gli altri si chiedono per codice della scuola). */
export function testo(esito, { edifici: quanti = 30 } = {}) {
  if (!esito?.trovato) return `Non trovato${esito?.istat ? ` (codice ISTAT ${esito.istat})` : esito?.codice ? ` (codice ${esito.codice})` : ''}. ${esito?.motivo || ''}`.trim();
  const c = esito.comune;
  const d = esito.dati || {};
  const intestazione = `Anagrafe dell'edilizia scolastica ${d.edilizia?.anno || ''} (dati al ${dataIt(d.edilizia?.dati_al)}), alunni e classi ${d.studenti?.anno || ''}, Ministero dell'Istruzione e del Merito, licenza IODL 2.0.`;
  const righe = [];
  if (esito.tipo === 'scuola') {
    if (esito.esito === 'serve_dato') return `Serve un dato: ${esito.motivo}`;
    const s = esito.scuola;
    righe.push(`${s.nome} (${s.codice}), ${s.ordineNome}, ${c.nome} (${c.sigla}), ${c.regione}. Istituto: ${s.nomeIstituto || s.istituto || 'non indicato'}${s.attiva ? '' : '. Il codice non risulta più attivo nel 2026/27'}.`);
    if (s.alunni !== null && s.alunni !== undefined) righe.push(`Nel 2024/25: ${numeroIt(s.alunni)} alunni in ${numeroIt(s.classi)} classi.`);
    righe.push(intestazione);
    if (esito.codicePrima) righe.push(`La scuola ha un codice nuovo: gli edifici sono quelli del codice precedente ${esito.codicePrima}, stesso indirizzo.`);
    if (esito.esito === 'senza_edifici') righe.push(esito.motivo);
    for (const e of esito.edifici) righe.push(testoEdificio(e));
  } else {
    righe.push(`${c.nome} (${c.sigla}), ${c.regione}: edifici delle scuole statali.`);
    if (esito.esito === 'fuori' || esito.esito === 'serve_dato') return `${righe[0]}\n${esito.esito === 'serve_dato' ? 'Serve un dato: ' : ''}${esito.motivo}`;
    righe.push(intestazione);
    if (esito.esito === 'nessuno') return `${righe.join('\n')}\n${esito.motivo}`;
    righe.push(`${plurale(esito.n, 'edificio', 'edifici')}: ${numeroIt(esito.perEnte.comune)} del Comune (infanzia, primaria, media), ${numeroIt(esito.perEnte.provincia)} della Provincia o Città metropolitana (superiori)${esito.perEnte.entrambi ? `, ${numeroIt(esito.perEnte.entrambi)} con scuole di entrambi` : ''}${esito.perEnte.nd ? `, ${numeroIt(esito.perEnte.nd)} senza ente indicato dalla legge` : ''}. Alunni 2024/25: ${numeroIt(esito.alunni)} in ${numeroIt(esito.classi)} classi.`);
    righe.push('Edifici con il documento, rispetto alla mediana dei Comuni della provincia e della Regione:');
    for (const i of esito.indicatori) righe.push(`- ${i.nome}: ${numeroIt(i.si)} su ${numeroIt(i.n)} (${pct(i.quota)}); mediana provincia ${pct(i.medianaProvincia)}, Regione ${pct(i.medianaRegione)}${i.confrontoProvincia ? ` (${i.confrontoProvincia.parola} della provincia)` : ''}.`);
    righe.push('Verifica di vulnerabilità sismica e adeguamento sismico: non pubblicati negli open data; i documenti delle verifiche vanno sulla home page del sito della scuola (d.l. 8/2017, art. 20-bis).');
    righe.push(`Scadenze antincendio per gli edifici non adeguati: prima SCIA entro l'${dataIt(SCADENZE.sciaParziale.data)}, completo adeguamento entro il ${dataIt(SCADENZE.completo.data)} (DM 31/3/2026; d.l. 244/2016, art. 4).`);
    righe.push(`Enti: ${esito.enti.map((x) => `${x.nome} (${x.per})${x.pec ? `, PEC ${x.pec}` : ''}`).join('; ')}.`);
    righe.push('Edifici:');
    for (const e of esito.edifici.slice(0, quanti)) righe.push(testoEdificio(e));
    if (esito.edifici.length > quanti) righe.push(`… e altri ${numeroIt(esito.edifici.length - quanti)} edifici: per il dettaglio di una scuola cercala con il suo codice meccanografico.`);
  }
  righe.push(AVVERTENZA_DATI);
  righe.push(AVVERTENZA_NORME);
  righe.push(`Fonti: ${FONTI.edilizia.url}; norme verificate il ${dataIt(VERIFICATO)}. Per chiedere i documenti: accesso civico generalizzato (d.lgs. 33/2013, art. 5), gratuito, risposta entro 30 giorni.`);
  return righe.join('\n');
}

// ---------- «Per te» ----------

/** Il riquadro per «Per te» (gruppo «Come va il tuo Comune»): edifici, agibilità e antincendio accanto alla mediana della provincia. */
export function riquadroPerTe(esito) {
  if (!esito?.trovato || esito.tipo !== 'comune' || ['serve_dato', 'fuori'].includes(esito.esito)) return null;
  const azioni = [{ strumento: 'scuole', ancora: `istat=${esito.comune.istat}`, testo: 'Vedi gli edifici' }];
  const fonte = `Ministero dell'Istruzione e del Merito, Anagrafe dell'edilizia scolastica ${esito.dati.edilizia?.anno || ''}`.trim();
  if (esito.esito === 'nessuno') return { id: 'scuole', gruppo: 'comune', etichetta: 'Scuole', titolo: 'Nessun edificio scolastico statale nell\'Anagrafe', testo: '', tono: null, azioni, fonte };
  const ag = esito.indicatori.find((i) => i.id === 'agib');
  const an = esito.indicatori.find((i) => i.id === 'antincendio');
  const frase = (i, nome) => `${nome} ${numeroIt(i.si)} su ${numeroIt(i.n)}${i.medianaProvincia !== null ? ` (mediana della provincia ${pct(i.medianaProvincia)})` : ''}`;
  return {
    id: 'scuole', gruppo: 'comune', etichetta: 'Edifici scolastici',
    titolo: `${plurale(esito.n, 'edificio', 'edifici')} di scuole statali, ${numeroIt(esito.alunni)} alunni`,
    testo: `${frase(ag, 'Con l\'agibilità')}; ${frase(an, 'con CPI o SCIA antincendio')}. Un dato mancante può essere un ritardo della banca dati.`,
    tono: null, azioni, fonte,
  };
}
