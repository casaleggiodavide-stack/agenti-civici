// Le strade del mio Comune sono sicure?: dal Comune agli incidenti con lesioni degli ultimi anni (ISTAT), con il
// confronto con i Comuni simili, chi si fa male, dove e quando, le multe incassate e come la legge dice di spenderle.
// Funzioni pure (niente DOM): i dati li prepara scripts/strade-dati.py (dati/comuni.json, confronto.json, p/<SIGLA>.json).
//
// Numeri piccoli: il caso pesa molto. Per questo si sommano cinque anni, non si fanno classifiche e si dice «più alto»,
// «più basso», «in aumento», «in calo» solo quando la differenza è più grande di quella che il caso da solo può fare.
// Si parla di persone morte e ferite: solo fatti, con parole sobrie.

export const VERIFICATO = '2026-12-19';

const NORMATTIVA = 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:';
const CDS = `${NORMATTIVA}stato:decreto.legislativo:1992-04-30;285`;
const REG = `${NORMATTIVA}presidente.repubblica:decreto:1992-12-16;495`;

/** Norme e pagine ufficiali, lette il 19/12/2026 (testo vigente su Normattiva). */
export const FONTI = {
  istat: { titolo: 'ISTAT, incidenti, morti e feriti per Comune (rilevazione ACI-ISTAT)', url: 'https://esploradati.istat.it/databrowser/' },
  istat2025: { titolo: 'ISTAT, Incidenti stradali in Italia, anno 2025', url: 'https://www.istat.it/comunicato-stampa/incidenti-stradali-in-italia-2025/' },
  regionali: { titolo: 'ISTAT, Incidenti stradali a livello regionale, anno 2025', url: 'https://www.istat.it/comunicato-territoriale/incidenti-stradali-a-livello-regionale-anno-2025/' },
  siope: { titolo: 'SIOPE, incassi degli enti pubblici (Ragioneria generale dello Stato e Banca d\'Italia)', url: 'https://www.siope.it/' },
  relazioni: { titolo: 'Ministero dell\'Interno, rendiconto dei proventi delle violazioni del Codice della strada, Comune per Comune', url: 'https://finanzalocale.interno.gov.it/apps/floc.php/in/cod/38' },
  cds7: { titolo: 'Codice della strada (d.lgs. 285/1992), art. 7: nei centri abitati il sindaco regola la circolazione con ordinanza, anche nelle zone scolastiche (comma 11-bis)', url: `${CDS}~art7` },
  cds14: { titolo: 'Codice della strada, art. 14: l\'ente proprietario cura manutenzione, impianti e segnaletica della strada', url: `${CDS}~art14` },
  cds36: { titolo: 'Codice della strada, art. 36, commi 1, 2, 4 e 5: il piano urbano del traffico è obbligatorio sopra i 30.000 abitanti, serve anche alla sicurezza e si aggiorna ogni due anni', url: `${CDS}~art36` },
  cds37: { titolo: 'Codice della strada, art. 37, comma 1: nei centri abitati la segnaletica la mette il Comune', url: `${CDS}~art37` },
  cds38: { titolo: 'Codice della strada, art. 38, comma 1: i segnali luminosi fanno parte della segnaletica', url: `${CDS}~art38` },
  cds142: { titolo: 'Codice della strada, art. 142, commi 1 e 2: 50 km/h nei centri abitati; l\'ente proprietario può fissare limiti diversi su strade e tratti determinati, seguendo le direttive del Ministero', url: `${CDS}~art142` },
  cds142bis: { titolo: 'Codice della strada, art. 142, commi 12-bis e 12-ter: i proventi degli autovelox vanno a manutenzione, sicurezza delle strade e controlli', url: `${CDS}~art142` },
  cds142quater: { titolo: 'Codice della strada, art. 142, comma 12-quater: relazione annuale entro il 31 maggio, pubblicata sul sito del Comune e su quello del Ministero dell\'Interno', url: `${CDS}~art142` },
  cds208: { titolo: 'Codice della strada, art. 208, commi 4 e 5: metà dei proventi delle multe ha una destinazione obbligata, decisa ogni anno con delibera della Giunta', url: `${CDS}~art208` },
  reg145: { titolo: 'Regolamento del Codice della strada (d.P.R. 495/1992), art. 145: gli attraversamenti pedonali', url: `${REG}~art145` },
  reg179: { titolo: 'Regolamento del Codice della strada (d.P.R. 495/1992), art. 179: i rallentatori di velocità e i dossi', url: `${REG}~art179` },
  tuel8: { titolo: 'Testo unico degli enti locali (d.lgs. 267/2000), art. 8, comma 3: istanze, petizioni e proposte dei cittadini, con garanzie di esame tempestivo nello statuto', url: `${NORMATTIVA}stato:decreto.legislativo:2000-08-18;267~art8` },
  accesso: { titolo: 'D.lgs. 33/2013, art. 5, commi 1-6: accesso civico, senza motivazione, gratis, risposta entro 30 giorni', url: `${NORMATTIVA}stato:decreto.legislativo:2013-03-14;33~art5` },
  l241: { titolo: 'L. 241/1990, art. 18-bis: ricevuta per ogni istanza o segnalazione', url: `${NORMATTIVA}stato:legge:1990-08-07;241~art18bis` },
};

// ---------- numeri e date ----------

const intero = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' });
const decimale = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
export const numero = (n) => (n === null || n === undefined ? '—' : intero.format(n));
export const unDecimale = (n) => (n === null || n === undefined ? '—' : decimale.format(n));
export const euro = (n) => (n === null || n === undefined ? '—' : `${intero.format(n)} €`);
/** Una percentuale intera, mai «0%» se il numero non è zero. */
export const pc = (n, tot) => {
  if (!tot) return '—';
  const p = (n / tot) * 100;
  if (n > 0 && p < 1) return 'meno dell\'1%';
  return `${intero.format(p)}%`;
};
/** «in Veneto», «nel Lazio», «nelle Marche». */
export const inRegione = (nome) => ({ Lazio: 'nel Lazio', Marche: 'nelle Marche' }[nome] || `in ${nome}`);
/** «Provincia di Treviso»; la Valle d'Aosta non ha province. */
export const nomeProvincia = (nome) => (/^Valle d/.test(nome) ? 'Valle d\'Aosta' : `Provincia di ${nome}`);
const plurale = (n, uno, tanti) => `${numero(n)} ${n === 1 ? uno : tanti}`;
export const incidenti = (n) => (n === 0 ? 'nessun incidente' : plurale(n, 'incidente', 'incidenti'));
export const morti = (n) => (n === 0 ? 'nessuna persona morta' : plurale(n, 'persona morta', 'persone morte'));
export const feriti = (n) => (n === 0 ? 'nessuna persona ferita' : plurale(n, 'persona ferita', 'persone ferite'));
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const dataLunga = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${Number(m[3])} ${MESI[Number(m[2]) - 1]} ${m[1]}` : '';
};

// ---------- la ricerca del Comune ----------

const normalizza = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export function indicizza(comuni, confronto = null, province = {}) {
  return {
    aggiornato: comuni.aggiornato, regioni: comuni.regioni, confronto, province,
    righe: comuni.comuni.map(([istat, nome, sigla, regione]) => ({ istat, nome, sigla, regione, regioneNome: comuni.regioni[regione] || '', n: normalizza(nome) })),
  };
}

/** Prima il nome intero, poi chi comincia così, poi chi lo contiene. «Castro LE» distingue gli omonimi. */
export function cerca(indice, testoCercato, limite = 8) {
  let t = normalizza(testoCercato);
  if (!t) return [];
  let sigla = '';
  const m = t.match(/^(.*?)\s+([a-z]{2})$/);
  if (m && indice.righe.some((r) => r.sigla.toLowerCase() === m[2] && r.n.startsWith(m[1]))) { t = m[1]; sigla = m[2].toUpperCase(); }
  const punti = (r) => (r.n === t ? 3 : r.n.startsWith(t) ? 2 : r.n.includes(` ${t}`) ? 1 : r.n.includes(t) ? 0.5 : -1);
  return indice.righe
    .filter((r) => (!sigla || r.sigla === sigla) && punti(r) >= 0)
    .sort((a, b) => punti(b) - punti(a) || a.n.length - b.n.length || a.n.localeCompare(b.n))
    .slice(0, limite);
}

// ---------- i conti ----------

export const ANNI_SOMMATI = 5;      // per il tasso e il confronto
export const ANNI_TENDENZA = 3;     // gli ultimi tre contro i tre prima della pandemia
export const POCHI_INCIDENTI = 30;  // sotto questa soglia, in cinque anni, lo diciamo: i numeri sono piccoli
export const VICINO = 0.15;         // fino al 15% di differenza dalla mediana il valore è «vicino a quello tipico»

/** Somma [incidenti, morti, feriti] degli anni indicati. */
export function somma(serie, anni, scelti) {
  return scelti.reduce((s, a) => { const r = serie[anni.indexOf(a)] || [0, 0, 0]; return [s[0] + r[0], s[1] + r[1], s[2] + r[2]]; }, [0, 0, 0]);
}

/**
 * Due conteggi su periodi della stessa durata sono diversi davvero o può essere il caso? Con conteggi di Poisson la
 * differenza «normale» arriva a circa due volte la radice della somma. Restituisce 'piu', 'meno' o 'caso'.
 */
export function diversi(a, b) {
  const d = a - b;
  if (a + b === 0 || Math.abs(d) <= 2 * Math.sqrt(a + b)) return 'caso';
  return d > 0 ? 'piu' : 'meno';
}

/** Gli ultimi tre anni contro il 2017-2019, i tre anni prima della pandemia. */
export function tendenza(serie, anni) {
  const ultimi = anni.slice(-ANNI_TENDENZA), prima = [2017, 2018, 2019].filter((a) => anni.includes(a));
  if (prima.length !== ANNI_TENDENZA) return null;
  const o = somma(serie, anni, ultimi), p = somma(serie, anni, prima);
  const esito = diversi(o[0], p[0]);
  const periodi = `${ultimi[0]}-${ultimi.at(-1)}`, primaTesto = `${prima[0]}-${prima.at(-1)}`;
  const conti = `${incidenti(o[0])} nel ${periodi}, ${numero(p[0])} nel ${primaTesto}`;
  const testoEsito = {
    piu: `Gli incidenti sono aumentati: ${conti}.`,
    meno: `Gli incidenti sono diminuiti: ${conti}.`,
    caso: o[0] + p[0] === 0 ? `Nessun incidente né nel ${periodi} né nel ${primaTesto}.` : `Nessun cambiamento chiaro: ${conti}. Una differenza così può essere dovuta al caso.`,
  }[esito];
  return { esito, ultimi, prima, ora: o, allora: p, testo: testoEsito };
}

export function fasciaDi(abitanti, limiti) {
  const i = limiti.findIndex((l) => abitanti < l);
  return i < 0 ? limiti.length : i;
}

/** «dei 24 Comuni», «degli 11 Comuni», «degli 82 Comuni». */
const conDei = (g) => ({ ...g, dei: `${/^(8|11(\D|$))/.test(numero(g.n)) ? 'degli' : 'dei'} ${g.dove}` });

/** Il gruppo dei Comuni simili: stessa classe di abitanti nella Regione; se sono troppo pochi, in tutta Italia. */
export function simili(confronto, regione, regioneNome, abitanti) {
  const f = fasciaDi(abitanti, confronto.limiti), fascia = confronto.fasce[f].replace(/^(meno|oltre)/, 'con $1');
  const r = confronto.mediane[`${regione}|${f}`];
  if (r && r.n >= confronto.minimoSimili) return conDei({ ...r, ambito: 'regione', fascia, dove: `${numero(r.n)} Comuni ${fascia} ${inRegione(regioneNome)}` });
  const i = confronto.mediane[`IT|${f}`];
  return i ? conDei({ ...i, ambito: 'italia', fascia, dove: `${numero(i.n)} Comuni ${fascia} in tutta Italia` }) : null;
}

/** Il tasso del Comune contro la mediana dei simili. Si dice «più alto» o «più basso» solo oltre il margine del caso. */
export function confronta(incidentiCinqueAnni, abitanti, gruppo) {
  if (!abitanti) return null;
  const tasso = incidentiCinqueAnni / ANNI_SOMMATI / abitanti * 1000;
  if (!gruppo) return { tasso, mediana: null, esito: 'dato' };
  const attesi = gruppo.t * abitanti / 1000 * ANNI_SOMMATI;
  const margine = 2 * Math.sqrt(Math.max(attesi, 1));
  const d = incidentiCinqueAnni - attesi;
  const esito = Math.abs(d) <= margine ? 'caso' : Math.abs(d) <= VICINO * attesi ? 'vicino' : d > 0 ? 'piu' : 'meno';
  return { tasso, mediana: gruppo.t, attesi, esito, gruppo };
}

// ---------- chi, dove, quando: i dati della provincia e della Regione ----------

const LUOGHI = { 1: 'Incrocio', 2: 'Rotatoria', 3: 'Passaggio a livello', 4: 'Rettilineo', 5: 'Curva', 6: 'Dosso, pendenza o strettoia', 7: 'Galleria' };
const STRADE = { 1: 'Strade urbane', 2: 'Autostrade e raccordi', 3: 'Altre strade fuori città' };
const RUOLI = { C: 'Chi guidava', P: 'Passeggeri', X: 'Persone a piedi' };
export const FASCE_ORE = [
  ['Notte, 0-6', 0, 6], ['Mattina presto, 6-9', 6, 9], ['Mattina, 9-12', 9, 12], ['Primo pomeriggio, 12-15', 12, 15], ['Pomeriggio, 15-18', 15, 18], ['Sera, 18-21', 18, 21], ['Tarda sera, 21-24', 21, 24],
];

/** Le tabelle della provincia (somma del 2021-2025). Righe ordinabili: { nome, n, tot }. */
export function provincia(p) {
  if (!p) return null;
  const ore = p.ore.slice(0, 24), conOra = ore.reduce((a, b) => a + b, 0);
  const totM = Object.entries(p.persone).filter(([k]) => RUOLI[k]).reduce((a, [, v]) => a + v[0], 0);
  const totF = Object.entries(p.persone).filter(([k]) => RUOLI[k]).reduce((a, [, v]) => a + v[1], 0);
  return {
    nome: p.nome, incidenti: p.tot,
    persone: ['X', 'C', 'P'].filter((k) => p.persone[k]).map((k) => ({ id: k, nome: RUOLI[k], morti: p.persone[k][0], feriti: p.persone[k][1], totMorti: totM, totFeriti: totF })),
    strade: [1, 3, 2].map((k) => ({ nome: STRADE[k], n: p.strada[k] || 0, tot: p.tot })),
    luoghi: Object.keys(LUOGHI).map((k) => ({ nome: LUOGHI[k], n: p.luogo[k] || 0, tot: p.tot })).filter((r) => r.n).sort((a, b) => b.n - a.n),
    ore: FASCE_ORE.map(([nome, da, a], i) => { const n = ore.slice(da, a).reduce((x, y) => x + y, 0); return { nome, ordine: i, n, tot: conOra, perOra: n / (a - da) }; }),
    pedoni: p.tipo?.[2] || 0,
  };
}

const UTENTI = [['pedoni', 'A piedi'], ['bici', 'In bici (anche elettrica) o monopattino'], ['motocicli', 'In moto o scooter'], ['ciclomotori', 'In ciclomotore'], ['altri', 'In auto, furgone, camion o altro']];
/** Le persone morte nel 2025 nella Regione (o Provincia autonoma), per mezzo: il Comune non ha questo dettaglio nei dati aperti. */
export function utentiRegione(utenti, regione, istat, regioneNome) {
  const k = regione === '04' ? istat.slice(0, 3) : regione;
  const u = utenti?.[k];
  if (!u) return null;
  const dove = { '021': 'in provincia di Bolzano', '022': 'in provincia di Trento' }[k] || inRegione(regioneNome);
  return { dove, totale: u.totale, righe: UTENTI.map(([id, nome]) => ({ id, nome, n: u[id] || 0, tot: u.totale })) };
}

// ---------- le multe ----------

/** Le quote obbligate dell'art. 208, comma 4, su 100 euro di proventi. */
export const QUOTE_208 = [
  { euro: '12,50', cosa: 'almeno, per la segnaletica delle strade del Comune: sostituirla, rifarla, metterla a norma' },
  { euro: '12,50', cosa: 'almeno, per i controlli sulla strada, anche comprando mezzi e attrezzature per la polizia locale' },
  { euro: '25', cosa: 'al massimo, per altri interventi di sicurezza stradale: manutenzione, barriere, asfalto, piano del traffico, tutela di bambini, anziani, persone con disabilità, pedoni, ciclisti e motociclisti, corsi nelle scuole, mobilità in bici' },
  { euro: '50', cosa: 'liberi: il Comune può usarli per altro, oppure aggiungerli alla sicurezza' },
];

export function multe(mu, anni, abitanti, gruppo) {
  if (!mu) return { stato: 'serve-dato', testo: 'Serve un dato: il Comune non è fra gli enti di SIOPE con incassi negli ultimi anni.' };
  const righe = anni.map((anno, i) => ({ anno, euro: mu[i], perAbitante: mu[i] === null || !abitanti ? null : mu[i] / abitanti }));
  const ultimo = righe.at(-1);
  if (ultimo.euro === null) return { stato: 'serve-dato', righe, testo: `Serve un dato: per il ${ultimo.anno} SIOPE non ha incassi di questo Comune.` };
  const tutti0 = righe.every((r) => !r.euro);
  return {
    stato: tutti0 ? 'zero' : 'ok', righe, ultimo, mediana: gruppo?.mu ?? null, nMediana: gruppo?.nmu ?? null, gruppo,
    testo: tutti0
      ? 'In SIOPE il Comune non ha incassi da multe stradali in questi anni. Può succedere se la polizia locale è gestita da un\'Unione di Comuni, che incassa al suo posto, o se l\'incasso è registrato sotto un\'altra voce: chiedilo al Comune.'
      : `Nel ${ultimo.anno} il Comune ha incassato ${euro(ultimo.euro)} di multe stradali, ${euro(ultimo.perAbitante)} per abitante.`,
  };
}

export const SOGLIA_PIANO = 30000; // art. 36, comma 1
export function pianoTraffico(abitanti) {
  return abitanti > SOGLIA_PIANO
    ? { obbligo: true, testo: `Con ${numero(abitanti)} abitanti il Comune deve avere un piano urbano del traffico, che serve anche a migliorare la sicurezza delle strade e va aggiornato ogni due anni.`, fonte: FONTI.cds36 }
    : { obbligo: false, testo: `Con ${numero(abitanti)} abitanti il piano urbano del traffico non è obbligatorio, salvo che la Regione abbia messo il Comune nell'elenco di quelli con molto turismo, pendolari o traffico. Puoi comunque chiedere se c'è.`, fonte: FONTI.cds36 };
}

// ---------- cosa chiedere al sindaco ----------

/** Gli interventi della lettera: cosa dice la norma, cosa chiedere, e le condizioni da sapere prima. */
export const INTERVENTI = {
  attraversamento: {
    nome: 'Attraversamento pedonale', oggetto: 'un attraversamento pedonale sicuro',
    chiedo: 'realizzare o rendere più visibile l\'attraversamento pedonale, con segnaletica, illuminazione e, se serve, un\'isola salvagente o un rialzo della carreggiata',
    sapere: 'Nei centri abitati la segnaletica la mette il Comune. La larghezza delle strisce va decisa in base a quante persone attraversano: conta i passaggi in mezz\'ora e scrivili.', fonti: ['reg145', 'cds37'],
  },
  dosso: {
    nome: 'Dosso o altro rallentatore', oggetto: 'un rallentatore di velocità',
    chiedo: 'installare un rallentatore di velocità del tipo ammesso su quella strada (bande trasversali oppure, dove la norma lo consente, dossi artificiali)',
    sapere: 'I dossi artificiali si possono mettere solo su strade residenziali, in parchi e residence, dove il limite è al massimo 50 km/h, e mai sui percorsi abituali dei mezzi di soccorso. Le bande ottiche o sonore invece sono ammesse su tutte le strade.', fonti: ['reg179'],
  },
  zona30: {
    nome: 'Limite di 30 km/h o zona 30', oggetto: 'il limite di 30 km/h',
    chiedo: 'fissare il limite di 30 km/h nelle strade indicate, con la segnaletica e gli interventi che aiutano a rispettarlo',
    sapere: 'Nei centri abitati il limite è 50 km/h. Il Comune può fissarne uno più basso su strade e tratti determinati, seguendo le direttive del Ministero: per questo indica le vie una per una e spiega il motivo.', fonti: ['cds142', 'cds7'],
  },
  scuola: {
    nome: 'Strada più sicura davanti a una scuola', oggetto: 'la sicurezza della strada davanti alla scuola',
    chiedo: 'istituire o rafforzare la zona scolastica, limitando il traffico negli orari di entrata e di uscita e proteggendo chi arriva a piedi o in bici',
    sapere: 'Nelle zone scolastiche il sindaco può limitare o escludere con ordinanza circolazione, sosta e fermata, in certi orari. Scuolabus e contrassegno disabili restano ammessi.', fonti: ['cds7'],
  },
  illuminazione: {
    nome: 'Illuminazione', oggetto: 'l\'illuminazione della strada',
    chiedo: 'installare o potenziare l\'illuminazione pubblica nel punto indicato',
    sapere: 'Alla manutenzione della strada e dei suoi impianti pensa l\'ente proprietario. Se il lampione c\'è già ed è spento, è più veloce una segnalazione.', fonti: ['cds14'],
  },
  semaforo: {
    nome: 'Semaforo', oggetto: 'un semaforo',
    chiedo: 'valutare con uno studio del traffico l\'installazione di un semaforo, anche a chiamata per i pedoni, o una soluzione equivalente come una rotatoria',
    sapere: 'I semafori fanno parte della segnaletica: nei centri abitati tocca al Comune. Chiedi lo studio, non solo l\'impianto: così devono risponderti con dei dati.', fonti: ['cds38', 'cds37'],
  },
};

/** A chi scrivere secondo la strada: dentro il centro abitato la segnaletica è del Comune; fuori, dell'ente proprietario. */
export function competenza(strada) {
  if (strada === 'fuori') return { tono: 'forse', testo: 'Fuori dal centro abitato decide il proprietario della strada: la Provincia per le strade provinciali (SP), l\'ANAS per le statali (SS). Scrivi a loro e metti il sindaco in copia: Segnalazioni urbane trova l\'indirizzo.', fonte: FONTI.cds37, altro: true };
  if (strada === 'non_so') return { tono: 'forse', testo: 'Se non sai di chi è la strada, scrivi al Comune e chiedi di inoltrare la lettera all\'ente competente: la frase è già nella lettera.', fonte: FONTI.cds37 };
  return { tono: 'si', testo: 'Dentro il centro abitato la segnaletica la mette il Comune e la circolazione la regola il sindaco con ordinanza.', fonte: FONTI.cds37 };
}

/** Le frasi con i dati del Comune da mettere nella lettera: solo fatti, con la fonte. */
export function datiPerLettera(e) {
  if (!e || e.errore) return [];
  const c = e.cinque, per = `${e.periodo[0]}-${e.periodo.at(-1)}`;
  const out = [c[0] === 0
    ? `Nel ${per} l'ISTAT non ha registrato incidenti stradali con lesioni nel Comune di ${e.comune.nome}: la richiesta serve a prevenire.`
    : `Nel ${per} nel Comune di ${e.comune.nome} l'ISTAT ha registrato ${incidenti(c[0])} con lesioni: ${morti(c[1])} e ${feriti(c[2])}.`];
  if (e.confronto?.esito === 'piu') out.push(`Sono ${unDecimale(e.confronto.tasso)} incidenti all'anno ogni 1.000 abitanti; il valore mediano ${e.simili.dei} è ${unDecimale(e.confronto.mediana)}.`);
  if (e.tendenza?.esito === 'piu') out.push(e.tendenza.testo);
  return out;
}

/** I documenti da chiedere con l'accesso civico. */
export function richiestaAtti(e) {
  const nome = e?.comune?.nome || '…', anno = e?.anni?.at(-1) || 2025;
  return [
    { id: 'piano', titolo: 'Il piano del traffico e gli studi sulla sicurezza', fonti: [FONTI.cds36, FONTI.accesso],
      testo: `Il piano urbano del traffico vigente del Comune di ${nome}, con l'ultimo aggiornamento e la delibera di approvazione; gli eventuali piani, studi o analisi sulla sicurezza stradale e sugli incidenti degli ultimi cinque anni, con l'indicazione dei punti dove se ne verificano di più. Se uno di questi documenti non esiste, chiedo che mi venga comunicato.` },
    { id: 'multe', titolo: 'Come sono stati usati i soldi delle multe', fonti: [FONTI.cds208, FONTI.cds142quater, FONTI.accesso],
      testo: `Le relazioni annuali sui proventi delle sanzioni previste dall'art. 142, comma 12-quater, del Codice della strada per gli anni ${anno - 2}, ${anno - 1} e ${anno}; le delibere della Giunta del Comune di ${nome} che hanno stabilito le quote da destinare alle finalità dell'art. 208, comma 4, per gli stessi anni; l'elenco degli interventi pagati con quelle somme, con l'importo di ciascuno.` },
  ];
}

// ---------- l'esito ----------

/**
 * Tutto quello che si sa del Comune. indice: indicizza(comuni, confronto, {SIGLA: dati della provincia}); istat: sei cifre.
 */
export function stradeComune(indice, istat) {
  const codice = String(istat || '').padStart(6, '0');
  const riga = indice?.righe?.find((r) => r.istat === codice);
  if (!riga) return { errore: `Non trovo un Comune con codice ISTAT ${codice}: controlla il codice o cerca il Comune per nome.` };
  const prov = indice.province?.[riga.sigla], conf = indice.confronto;
  if (!prov || !conf) return { errore: `Servono i dati della provincia ${riga.sigla} (strade/dati/p/${riga.sigla}.json).`, sigla: riga.sigla };
  const d = prov[codice];
  if (!d) return { errore: `Il Comune ${riga.nome} non è nei dati preparati: serve un dato.` };
  const anni = conf.anni, periodo = anni.slice(-ANNI_SOMMATI);
  const cinque = somma(d.y, anni, periodo);
  const gruppo = simili(conf, riga.regione, riga.regioneNome, d.ab);
  const s = d.s ? { urbane: d.s.slice(0, 3), fuori: d.s.slice(3, 6), anno: anni.at(-1) } : null;
  return {
    comune: { istat: codice, nome: riga.nome, sigla: riga.sigla, regione: riga.regione, regioneNome: riga.regioneNome, abitanti: d.ab },
    anni, periodo, serie: anni.map((anno, i) => ({ anno, incidenti: d.y[i][0], morti: d.y[i][1], feriti: d.y[i][2] })),
    cinque, pochi: cinque[0] < POCHI_INCIDENTI,
    tendenza: tendenza(d.y, anni), simili: gruppo, confronto: confronta(cinque[0], d.ab, gruppo),
    strade: s, provincia: provincia(conf.province[d.p]), italia: provincia(conf.province.IT),
    utenti: utentiRegione(conf.utenti, riga.regione, codice, riga.regioneNome),
    multe: multe(d.mu, conf.anniMulte, d.ab, gruppo), piano: pianoTraffico(d.ab),
    aggiornato: conf.aggiornato, fonti: conf.fonti,
  };
}

/** La frase del confronto, sempre con la stessa prudenza. */
export function fraseConfronto(e) {
  const k = e.confronto;
  if (!k || k.mediana === null) return 'Serve un dato: non c\'è un gruppo di Comuni simili per il confronto.';
  const base = `${unDecimale(k.tasso)} incidenti all'anno ogni 1.000 abitanti; mediana ${e.simili.dei}: ${unDecimale(k.mediana)}.`;
  if (k.esito === 'caso') return `${base} ${e.pochi ? 'Con numeri così piccoli' : 'Con questi numeri'} non si può dire che sia diverso dai Comuni simili.`;
  if (k.esito === 'vicino') return `${base} È vicino al valore tipico.`;
  return `${base} È ${k.esito === 'piu' ? 'più alto' : 'più basso'} del valore tipico, con una differenza troppo grande per essere solo un caso.`;
}

// ---------- il riquadro per «Per te» ----------

export function riquadroPerTe(e) {
  if (!e || e.errore) return null;
  const per = `${e.periodo[0]}-${e.periodo.at(-1)}`;
  return {
    id: 'strade', gruppo: 'comune', etichetta: 'Sicurezza stradale',
    titolo: e.cinque[0] === 0 ? `Nessun incidente con lesioni nel ${per}` : `${numero(e.cinque[0])} ${e.cinque[0] === 1 ? 'incidente' : 'incidenti'} con lesioni nel ${per}`,
    testo: e.cinque[0] === 0 ? 'Dati ISTAT su tutte le strade del Comune.' : `${morti(e.cinque[1]).replace(/^./, (x) => x.toUpperCase())}, ${feriti(e.cinque[2])}. ${fraseConfronto(e)}`,
    tono: null,
    azioni: [{ strumento: 'strade', ancora: `istat=${e.comune.istat}`, testo: 'Le strade del tuo Comune' }],
    fonte: 'ISTAT, rilevazione ACI-ISTAT',
  };
}

// ---------- in testo semplice (assistente e server MCP) ----------

export function testo(e) {
  if (!e) return '';
  if (e.errore) return e.errore;
  const c = e.comune, per = `${e.periodo[0]}-${e.periodo.at(-1)}`, u = e.serie.at(-1);
  const out = [
    `Sicurezza stradale nel Comune di ${c.nome} (${c.sigla}, ${c.regioneNome}), ${numero(c.abitanti)} abitanti. Dati ISTAT sugli incidenti con lesioni, contati dove sono avvenuti, su tutte le strade che attraversano il Comune.`,
    `Nel ${per}: ${incidenti(e.cinque[0])}, ${morti(e.cinque[1])}, ${feriti(e.cinque[2])}. Nel ${u.anno}: ${incidenti(u.incidenti)}, ${morti(u.morti)}, ${feriti(u.feriti)}.`,
  ];
  if (e.pochi) out.push('Numeri piccoli: un solo incidente in più o in meno cambia molto il risultato. Non vanno usati per fare classifiche.');
  out.push(`Confronto: ${fraseConfronto(e)}`);
  if (e.tendenza) out.push(`Tendenza: ${e.tendenza.testo}`);
  if (e.strade) out.push(`Nel ${e.strade.anno} su strade urbane ${incidenti(e.strade.urbane[0])} e ${morti(e.strade.urbane[1])}; fuori città ${incidenti(e.strade.fuori[0])} e ${morti(e.strade.fuori[1])}.`);
  const p = e.provincia;
  if (p) {
    const ped = p.persone.find((x) => x.id === 'X'), punta = [...p.ore].sort((a, b) => b.perOra - a.perOra)[0];
    out.push(`${nomeProvincia(p.nome)}, ${per} (per il singolo Comune l'ISTAT non pubblica questa tavola): incidenti su strade urbane ${pc(p.strade[0].n, p.incidenti)}; persone a piedi ${pc(ped?.morti, ped?.totMorti)} dei morti e ${pc(ped?.feriti, ped?.totFeriti)} dei feriti; fascia con più incidenti all'ora: ${punta.nome.toLowerCase()}.`);
  }
  if (e.utenti) out.push(`Persone morte sulla strada ${e.utenti.dove} nel 2025: ${numero(e.utenti.totale)}, di cui ${e.utenti.righe.map((r) => `${numero(r.n)} ${r.nome.toLowerCase()}`).join(', ')}.`);
  out.push(`Multe: ${e.multe.testo}${e.multe.stato === 'ok' && e.multe.mediana !== null ? ` Mediana ${e.simili.dei}: ${euro(e.multe.mediana)} per abitante.` : ''} È l'incasso dell'anno, anche di multe di anni prima.`);
  out.push('Per legge metà dei proventi delle multe va alla sicurezza stradale (art. 208, comma 4: almeno un quarto di questa metà alla segnaletica e almeno un quarto ai controlli); i proventi degli autovelox vanno tutti a manutenzione, sicurezza delle strade e controlli (art. 142, comma 12-ter). Ogni Comune ne dà conto in una relazione pubblica entro il 31 maggio.');
  out.push(`Piano del traffico: ${e.piano.testo}`);
  out.push(`Cosa puoi fare: scrivere al sindaco per chiedere un intervento su una strada precisa (la pagina prepara la lettera con questi dati) e chiedere gli atti sul piano del traffico e sull'uso delle multe.`);
  out.push(`Fonti: ISTAT (CC BY 4.0), SIOPE, Codice della strada. Regole verificate il ${dataLunga(VERIFICATO)}.`);
  return out.join('\n');
}
