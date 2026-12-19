// Regole di «La bolletta dell'acqua». Funzioni pure, senza DOM: le usano la pagina, lo sportello,
// i test e il server MCP. Ogni termine, soglia e importo viene da acqua/dati/fonti.json
// (delibere ARERA, leggi e codice civile letti il 19/12/2026; vedi scripts/acqua-dati.py).
//
//   consumo(r)                     litri a testa al giorno, confronto con la famiglia tipo ARERA e con il proprio storico
//   perditaOcculta(r)              soglia del doppio, acqua in più, quanto si può togliere dalla bolletta
//   prescrizione(r)                quali consumi hanno più di due anni, contando da quando andava emessa la fattura
//   morosita(r, oggi)              le date minime di sollecito, messa in mora, riduzione e sospensione
//   bonus(r)                       il bonus sociale idrico: spetta, non spetta o serve un dato; quanto vale
//   depurazione(r)                 la quota di depurazione è dovuta?
//   indennizzo(r, oggi)            lo standard superato e quanto spetta (30, 60 o 90 euro)
//   schedaComune(riga, confronto)  le perdite della rete e i gestori registrati nella provincia
//   valutaAcqua(r, { oggi, comune }) tutto l'esito · testo(esito) · riquadroPerTe(scheda)
//
// Le cifre che cambiano ogni anno (soglia ISEE, spesa della famiglia tipo) stanno solo in dati/fonti.json, «cifre».

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, giorniTra, festivo, oggi as oggiDi } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;
export const CIFRE = FONTI.cifre;

// ---------- utilità ----------

const num = (v) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const pos = (v) => { const n = num(v); return n !== null && n > 0 ? n : null; };
const cent = (n) => Math.round(n * 100) / 100;
const uno = (n) => Math.round(n * 10) / 10;
const euroInteri = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const euroCent = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
/** Euro all'italiana: 1.200 €, 121,10 €. */
export const fmtEur = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? euroInteri : euroCent).format(n);
export const fmtNum = (n, c = 1) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: c, useGrouping: 'always' }).format(n);
export const lungo = (s) => {
  if (!s) return '';
  const d = data(s);
  const t = d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return d.getUTCDate() === 1 ? t.replace(/^1 /, '1° ') : t;
};
const al = (s) => (/^(8|11) /.test(lungo(s)) ? `all'${lungo(s)}` : `al ${lungo(s)}`);
const il = (s) => (/^(8|11) /.test(lungo(s)) ? `l'${lungo(s)}` : `il ${lungo(s)}`);
const del = (s) => (/^(8|11) /.test(lungo(s)) ? `dell'${lungo(s)}` : `del ${lungo(s)}`);
const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const piu = (s, n) => iso(aggiungiGiorni(data(s), n));

/** Lo stesso giorno, n mesi dopo (o prima); se il giorno non esiste, l'ultimo del mese. */
export function piuMesi(s, n) {
  const d = data(s);
  const g = d.getUTCDate();
  const r = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1, 12));
  r.setUTCDate(Math.min(g, new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0, 12)).getUTCDate()));
  return iso(r);
}

/** Giorno lavorativo per la RQSII: da lunedì a venerdì, non festivo. Feriale: anche il sabato. */
const lavorativo = (d) => !festivo(d) && d.getUTCDay() !== 6;
const feriale = (d) => !festivo(d);
export function aggiungiLavorativi(s, n, conta = lavorativo) {
  let d = data(s), k = 0;
  while (k < n) { d = aggiungiGiorni(d, 1); if (conta(d)) k += 1; }
  return iso(d);
}
/** Quanti giorni lavorativi passano dopo il giorno a, fino al giorno b compreso. */
export function lavorativiTra(a, b, conta = lavorativo) {
  let d = data(a), k = 0;
  const fine = data(b);
  while (d < fine) { d = aggiungiGiorni(d, 1); if (conta(d)) k += 1; }
  return k;
}

// ---------- il consumo ----------

/** I giorni a cui si riferisce la bolletta: dalle date del periodo o dal numero scritto. */
export function giorniBolletta(r) {
  if (r.periodo_dal && r.periodo_al) { const g = giorniTra(data(r.periodo_dal), data(r.periodo_al)) + 1; return g > 0 ? g : null; }
  return null;
}

export const litriFamigliaTipo = () => (CIFRE.famiglia_tipo.mc_anno * 1000) / 365 / CIFRE.famiglia_tipo.persone;

/** Litri al giorno di tutta la casa e a testa, con i confronti. */
export function consumo(r) {
  const mc = pos(r.mc), giorni = giorniBolletta(r), persone = pos(r.componenti), medio = pos(r.consumo_medio_annuo);
  const servono = [];
  if (!mc) servono.push({ id: 'mc', testo: 'i metri cubi della bolletta' });
  if (!giorni) servono.push({ id: r.periodo_dal ? 'periodo_al' : 'periodo_dal', testo: 'le date del periodo' });
  if (!mc || !giorni) return { stato: 'serve', servono };
  const alGiorno = (mc * 1000) / giorni;
  const perMedio = medio ? (medio * 1000) / 365 : null;
  const out = {
    stato: 'ok', mc, giorni, litriGiorno: alGiorno, mcAnno: uno((mc / giorni) * 365),
    persone, litriPersona: persone ? alGiorno / persone : null,
    famigliaTipo: litriFamigliaTipo(), minimo: CIFRE.minimo_vitale.litri_giorno,
    medioGiorno: perMedio, rapportoStorico: perMedio ? alGiorno / perMedio : null,
  };
  out.rapportoTipo = out.litriPersona ? out.litriPersona / out.famigliaTipo : null;
  // il doppio del proprio storico è la soglia ARERA; il doppio della famiglia tipo è solo un nostro segnale
  out.anomalo = out.rapportoStorico !== null ? out.rapportoStorico >= 2 : null;
  out.segnale = out.anomalo === true || (out.anomalo === null && out.rapportoTipo !== null && out.rapportoTipo >= 2);
  return out;
}

/** La prova del contatore a rubinetti chiusi: litri passati in tot minuti → litri al giorno e metri cubi l'anno. */
export function provaContatore(r) {
  const litri = num(r.prova_litri), minuti = pos(r.prova_minuti);
  if (litri === null || !minuti) return null;
  const alGiorno = (litri / minuti) * 1440;
  return { litriGiorno: Math.round(alGiorno), mcAnno: Math.round((alGiorno * 365) / 1000), perde: litri > 0 };
}

// ---------- la perdita occulta ----------

/**
 * TIMSII, art. 19. La soglia è il doppio del consumo medio giornaliero di riferimento. Sull'acqua in più:
 * fognatura e depurazione a zero (se la perdita è finita nell'ambiente), acquedotto al massimo a metà della tariffa base,
 * salvo una franchigia fino al 30% dei volumi. Gli euro si calcolano solo con le tariffe scritte in bolletta.
 */
export function perditaOcculta(r) {
  const c = consumo(r);
  if (c.stato !== 'ok') return { stato: 'serve', servono: c.servono };
  const storicoMc = pos(r.storico_mc);
  const riferimento = storicoMc ? (storicoMc * 1000) / c.giorni : c.medioGiorno;
  if (!riferimento) return { stato: 'serve', servono: [{ id: 'storico_mc', testo: 'i metri cubi che consumi di solito nello stesso periodo' }] };
  const rapporto = c.litriGiorno / riferimento;
  const soglia = cent((2 * riferimento * c.giorni) / 1000);
  const eccedente = cent(Math.max(0, c.mc - (riferimento * c.giorni) / 1000));
  const out = { stato: 'ok', riferimento, esatto: !!storicoMc, rapporto, soglia, eccedente, supera: rapporto >= 2 - 1e-9 };
  const base = pos(r.tariffa_base), fogn = num(r.tariffa_fognatura), dep = num(r.tariffa_depurazione);
  if (out.supera && base && fogn !== null && dep !== null) {
    const conto = (mc) => ({ scarichi: cent(mc * (fogn + dep)), acquedotto: cent((mc * base) / 2) });
    // la franchigia è «sui volumi fatturabili»: per il minimo si usa la lettura meno favorevole, il 30% di tutta la bolletta
    const pieno = conto(eccedente), ridotto = conto(Math.max(0, eccedente - c.mc * 0.3));
    out.euro = { scarichi: pieno.scarichi, acquedottoMassimo: pieno.acquedotto, menoAlmeno: cent(pieno.scarichi + ridotto.acquedotto), menoSenzaFranchigia: cent(pieno.scarichi + pieno.acquedotto) };
  } else if (out.supera) {
    out.mancano = [[!base, 'tariffa_base'], [fogn === null, 'tariffa_fognatura'], [dep === null, 'tariffa_depurazione']].filter((x) => x[0]).map((x) => x[1]);
  }
  return out;
}

// ---------- la prescrizione di due anni ----------

/** Ogni quanti mesi il gestore deve fatturare, dal consumo medio annuo (RQSII, art. 38). Senza il dato, sei mesi: il caso più prudente. */
export function mesiFatturazione(mcAnno) {
  const m = pos(mcAnno);
  if (!m || m <= 100) return 6;
  if (m <= 1000) return 4;
  return m <= 3000 ? 3 : 2;
}

/**
 * I due anni partono dal termine entro cui la fattura andava emessa: 45 giorni dopo la fine del periodo di fatturazione.
 * Una fattura emessa il giorno E colpisce quindi i periodi finiti prima di E − 2 anni − 45 giorni (limite).
 * Il singolo consumo può stare all'inizio di un periodo: perciò è «di sicuro» prescritto solo se viene prima di un periodo intero dal limite.
 */
export function prescrizione(r) {
  const servono = [];
  if (r.utente === 'impresa') return { stato: 'no', motivo: 'impresa' };
  if (!r.data_emissione) servono.push({ id: 'data_emissione', testo: 'la data di emissione della bolletta' });
  if (!r.consumi_dal) servono.push({ id: 'consumi_dal', testo: 'da quando partono i consumi fatturati' });
  if (servono.length) return { stato: 'serve', servono };
  if (r.data_scadenza && r.data_scadenza <= '2020-01-01') return { stato: 'no', motivo: 'vecchia' };
  const mesi = mesiFatturazione(r.consumo_medio_annuo);
  const limite = piu(piuMesi(r.data_emissione, -24), -45);
  const sicuro = piuMesi(limite, -mesi);
  const inizio = r.consumi_dal;
  const esito = inizio < sicuro ? 'si' : inizio < limite ? 'forse' : 'no';
  const out = { stato: esito, mesi, limite, sicuro };
  // quanta parte del conguaglio, in proporzione ai giorni
  const fine = r.consumi_al, tot = pos(r.mc);
  if (esito !== 'no' && fine && fine > inizio && tot) {
    const giorni = giorniTra(data(inizio), data(fine)) + 1;
    const quota = (s) => Math.max(0, Math.min(giorni, giorniTra(data(inizio), data(s)))) / giorni;
    out.mcSicuri = uno(tot * quota(sicuro));
    out.mcMassimi = uno(tot * quota(limite));
  }
  if (r.gia_richiesti === true) out.interrotta = true;
  if (r.gia_pagata === true) out.pagata = true;
  return out;
}

// ---------- bolletta non pagata ----------

export function morosita(r, oggi) {
  if (!r.data_scadenza) return { stato: 'serve', servono: [{ id: 'data_scadenza', testo: 'la scadenza della bolletta' }] };
  const s = r.data_scadenza;
  const date = [
    { id: 'rate', data: piu(s, 10), titolo: 'Ultimo giorno per chiedere le rate (e per il reclamo che ferma la messa in mora)', testo: 'Dieci giorni dopo la scadenza: le rate si chiedono se la bolletta supera dell\'80% la media degli ultimi 12 mesi.', fonte: 'rate', termine: true },
    { id: 'sollecito', data: piu(s, 10), titolo: 'Da questo giorno può partire il sollecito bonario', testo: 'Prima no. Arriva per raccomandata o PEC.', fonte: 'sollecito' },
    { id: 'mora', data: piu(s, 25), titolo: 'Da questo giorno può partire la messa in mora', testo: 'Solo se prima ti ha mandato il sollecito.', fonte: 'mora' },
  ];
  let termine = null;
  if (r.data_sollecito) {
    const minimo = piu(r.data_sollecito, 40);
    termine = r.termine_mora || minimo;
    date.push({ id: 'termine', data: termine, titolo: r.termine_mora ? 'Ultimo giorno per pagare, scritto nella messa in mora' : 'Ultimo giorno per pagare: non può cadere prima', testo: 'Almeno 40 giorni da quando hai ricevuto il sollecito.', fonte: 'mora', termine: true });
    date.push({ id: 'rate_mora', data: piu(termine, -5), titolo: 'Ultimo giorno per aderire alle rate della messa in mora', testo: 'Con l\'adesione si paga la prima rata. Il piano dura almeno 12 mesi.', fonte: 'mora_rate', termine: true });
    if (r.termine_mora && r.termine_mora < minimo) date.irregolare = minimo;
  }
  const protetto = r.bonus_attivo === true && r.contatore_tipo !== 'condominio';
  return { stato: 'ok', date: date.map((d) => ({ ...d })), termine, irregolare: date.irregolare || null, protetto, oggi };
}

/** La bolletta è abbastanza alta per le rate? (RQSII, art. 42) */
export function rate(r) {
  const imp = pos(r.importo), media = pos(r.importo_medio);
  if (!imp || !media) return { stato: 'serve', servono: [!imp ? { id: 'importo', testo: 'l\'importo della bolletta' } : { id: 'importo_medio', testo: 'l\'importo medio delle bollette dell\'ultimo anno' }] };
  const inPiu = Math.round((imp / media - 1) * 1000) / 10;
  return { stato: inPiu > 80 ? 'si' : 'no', inPiu, allegati: inPiu > 150, ultimo: r.data_scadenza ? piu(r.data_scadenza, 10) : null, soglia: cent(media * 1.8) };
}

// ---------- il bonus sociale idrico ----------

export function bonus(r) {
  const B = CIFRE.bonus;
  const isee = num(r.isee);
  const persone = pos(r.componenti);
  const mc = persone ? cent(persone * CIFRE.minimo_vitale.mc_anno) : null;
  const tar = [num(r.tariffa_agevolata), num(r.tariffa_fognatura), num(r.tariffa_depurazione)];
  const euro = mc && tar.every((t) => t !== null) && tar[0] > 0 ? cent(mc * (tar[0] + tar[1] + tar[2])) : null;
  const comune = { mc, euro };
  if (isee === null) return { esito: 'dato', dato: 'isee', titolo: 'Per il bonus serve l\'ISEE', testo: `La soglia è ${fmtEur(B.soglia)}, o ${fmtEur(B.soglia_numerose)} con almeno ${B.figli_numerose} figli a carico.`, ...comune };
  if (isee > B.soglia_numerose) return { esito: 'no', titolo: 'L\'ISEE supera la soglia del bonus', testo: `Il limite è ${fmtEur(B.soglia)}, o ${fmtEur(B.soglia_numerose)} con almeno quattro figli a carico. Alcuni ambiti danno un bonus integrativo con altre soglie: guarda sul sito del gestore.`, ...comune };
  if (isee > B.soglia) {
    if (r.figli4 === undefined || r.figli4 === null) return { esito: 'dato', dato: 'figli4', titolo: 'Dipende dai figli a carico', testo: `Con questo ISEE il bonus spetta solo con almeno ${B.figli_numerose} figli a carico.`, ...comune };
    if (r.figli4 === false) return { esito: 'no', titolo: 'L\'ISEE supera la soglia del bonus', testo: `Con meno di quattro figli a carico il limite è ${fmtEur(B.soglia)}.`, ...comune };
  }
  if (r.intestatario === 'altri') return { esito: 'no', titolo: 'Il contratto è intestato a un\'altra persona', testo: 'Il bonus arriva solo se il contratto è intestato a un componente della famiglia indicata nell\'ISEE. Con la voltura a tuo nome lo puoi avere.', dato: null, ...comune };
  if (r.intestatario === 'famiglia' && r.residente === false) return { esito: 'no', titolo: 'Serve una fornitura per uso domestico residente', testo: 'Per una seconda casa il bonus non spetta.', ...comune };
  if (r.contatore_tipo === 'condominio' || r.intestatario === 'condominio') {
    if (r.luce_intestata === false) return { esito: 'no', titolo: 'Nel condominio serve la luce intestata in famiglia', testo: 'Senza un contratto della luce domestico e attivo, intestato a uno della famiglia, il gestore dell\'acqua non riesce a riconoscerti.', ...comune };
    if (r.luce_intestata === undefined) return { esito: 'dato', dato: 'luce_intestata', titolo: 'Nel condominio conta il contratto della luce', testo: 'Il bonus arriva se un componente della famiglia ha un contratto della luce domestico e attivo.', ...comune };
    return { esito: 'si', titolo: 'Il bonus sociale idrico ti spetta', testo: 'È automatico: basta la DSU dell\'anno. Con l\'acqua del condominio arriva in una volta sola, con un assegno o in altro modo, entro 60 giorni dalle verifiche del gestore.', condominio: true, ...comune };
  }
  return { esito: 'si', titolo: 'Il bonus sociale idrico ti spetta', testo: 'È automatico: basta la DSU dell\'anno. Dura 12 mesi e arriva come sconto in bolletta, di solito 6-7 mesi dopo l\'attestazione ISEE.', ...comune };
}

// ---------- la depurazione ----------

export function depurazione(r) {
  const testi = {
    attivo: ['no', 'La quota di depurazione è dovuta', 'La tua fognatura arriva a un depuratore che funziona: la quota di depurazione si paga.'],
    assente: ['si', 'La quota di depurazione non è dovuta', 'Se il depuratore non c\'è e non ci sono lavori in corso, non paghi la depurazione. La fognatura invece, se c\'è, si paga.'],
    fermo: ['si', 'La quota di depurazione non è dovuta finché l\'impianto è fermo', 'Vale per il periodo in cui il depuratore è rimasto inattivo. Se sono stati avviati lavori programmati per rimetterlo in funzione, la parte che copre quei costi resta dovuta.'],
    lavori: ['forse', 'Dipende dai lavori', 'Con il depuratore in progetto o in costruzione è dovuta solo la parte di tariffa che copre quei costi, dall\'avvio dell\'affidamento e se i tempi sono rispettati. Chiedi al gestore il programma dei lavori e quanto di quella quota lo riguarda.'],
    pozzo: ['forse', 'Senza allaccio alla fognatura il servizio non c\'è', 'Se scarichi in una fossa tua, e non nella fognatura pubblica, chiedi al gestore perché fattura fognatura e depurazione. La legge esclude la tariffa per chi ha un suo sistema di raccolta e depurazione approvato.'],
    non_so: ['dato', 'Guarda il quadro di sintesi della bolletta', 'La prima pagina deve dire se sei servito da un depuratore attivo, se è fermo, se i lavori sono in corso o se non c\'è nessun progetto. Se non lo trovi, chiedilo al gestore per iscritto.'],
  };
  const t = testi[r.depuratore];
  if (!t) return { esito: 'dato', dato: 'depuratore', titolo: 'Serve sapere se c\'è il depuratore', testo: 'Lo dice il quadro di sintesi nella prima pagina della bolletta.' };
  return { esito: t[0], titolo: t[1], testo: t[2], euro: pos(r.depurazione_pagata) };
}

// ---------- gli standard e gli indennizzi ----------

/** Standard specifici: [id, prestazione, quanto, unità, articolo]. Unità: l = giorni lavorativi, f = feriali, g = giorni di calendario, o = ore, x = non cresce. */
export const STANDARD = [
  ['reclamo', 'Risposta scritta a un reclamo', 30, 'l', 'RQSII, artt. 46 e 67'],
  ['informazioni', 'Risposta a una richiesta scritta di informazioni', 30, 'l', 'RQSII, artt. 47 e 67'],
  ['rettifica', 'Accredito di una bolletta sbagliata già pagata (o rateizzabile)', 60, 'l', 'RQSII, artt. 43 e 67'],
  ['voltura', 'Voltura', 5, 'l', 'RQSII, artt. 17 e 67'],
  ['subentro', 'Subentro o riattivazione', 5, 'l', 'RQSII, artt. 11 e 67'],
  ['subentro_portata', 'Subentro o riattivazione con cambio di portata del contatore', 10, 'l', 'RQSII, artt. 11 e 67'],
  ['attivazione', 'Attivazione di una nuova fornitura', 5, 'l', 'RQSII, artt. 10 e 67'],
  ['disattivazione', 'Disattivazione chiesta da te', 7, 'l', 'RQSII, artt. 14 e 67'],
  ['morosita', 'Riattivazione dopo aver pagato gli arretrati', 2, 'f', 'RQSII, artt. 12 e 67'],
  ['verifica_contatore', 'Intervento per la verifica del contatore', 10, 'l', 'RQSII, artt. 28 e 67'],
  ['esito_loco', 'Esito della verifica del contatore fatta sul posto', 10, 'l', 'RQSII, artt. 29 e 67'],
  ['esito_laboratorio', 'Esito della verifica del contatore in laboratorio', 30, 'l', 'RQSII, artt. 29 e 67'],
  ['sostituzione', 'Sostituzione del contatore guasto', 10, 'l', 'RQSII, artt. 30 e 67'],
  ['pressione', 'Intervento per la verifica della pressione', 10, 'l', 'RQSII, artt. 31 e 67'],
  ['esito_pressione', 'Esito della verifica della pressione', 10, 'l', 'RQSII, artt. 32 e 67'],
  ['preventivo', 'Preventivo di allaccio o lavori senza sopralluogo', 10, 'l', 'RQSII, artt. 5, 6, 19 e 67'],
  ['preventivo_sopralluogo', 'Preventivo di allaccio o lavori con sopralluogo', 20, 'l', 'RQSII, artt. 5, 6, 19 e 67'],
  ['allaccio_acqua', 'Allaccio all\'acquedotto con lavori semplici', 15, 'l', 'RQSII, artt. 8 e 67'],
  ['allaccio_fogna', 'Allaccio alla fognatura con lavori semplici', 20, 'l', 'RQSII, artt. 9 e 67'],
  ['lavori', 'Altri lavori semplici', 10, 'l', 'RQSII, artt. 23 e 67'],
  ['fattura', 'Emissione della bolletta dopo la fine del periodo', 45, 'g', 'RQSII, artt. 36 e 67'],
  ['appuntamento', 'Puntualità all\'appuntamento (fascia massima)', 3, 'x', 'RQSII, artt. 26, 67 e 72'],
  ['interruzione', 'Durata di un\'interruzione programmata', 24, 'o', 'RQTI, artt. 3 e 5'],
  ['sostitutivo', 'Avvio delle autobotti o di un altro servizio se manca l\'acqua potabile', 48, 'o', 'RQTI, artt. 3 e 5'],
  ['preavviso', 'Preavviso di un\'interruzione programmata (minimo)', 48, 'p', 'RQTI, artt. 3 e 5'],
].map(([id, nome, n, unita, articolo]) => ({ id, nome, n, unita, articolo }));
const perId = Object.fromEntries(STANDARD.map((s) => [s.id, s]));
const TECNICI = new Set(['interruzione', 'sostitutivo', 'preavviso']);
export const tempoDi = (s) => ({ l: `${s.n} giorni lavorativi`, f: `${s.n} giorni feriali`, g: `${s.n} giorni`, o: `${s.n} ore`, x: `${s.n} ore`, p: `${s.n} ore prima` }[s.unita]);

/** Quanto spetta per uno standard superato: 30 euro, il doppio oltre il doppio del tempo, il triplo oltre il triplo (RQSII, art. 72; RQTI, art. 5.2). */
export function indennizzo(r, oggi) {
  const s = perId[r.standard];
  if (!s) return { stato: 'serve', servono: [{ id: 'standard', testo: 'che cosa ha fatto in ritardo il gestore' }] };
  const base = CIFRE.indennizzo_base;
  const fatto = { standard: s, fonti: TECNICI.has(s.id) ? ['continuita'] : ['indennizzi', 'indennizzi_esclusi'] };
  const scala = (usato) => (usato <= s.n ? 0 : usato <= 2 * s.n ? 1 : usato <= 3 * s.n ? 2 : 3);
  if (s.unita === 'x') return { ...fatto, stato: 'si', euro: base, livello: 1, testo: 'Se il gestore non si presenta nella fascia concordata spettano 30 euro, che non crescono con il ritardo.' };
  if (s.unita === 'o' || s.unita === 'p') {
    const ore = num(r.ore);
    if (ore === null || ore < 0) return { ...fatto, stato: 'serve', servono: [{ id: 'ore', testo: s.unita === 'p' ? 'quante ore prima ti hanno avvisato' : 'quante ore sono passate' }] };
    const liv = s.unita === 'p' ? (ore >= 48 ? 0 : ore >= 24 ? 1 : ore >= 16 ? 2 : 3) : scala(ore);
    return { ...fatto, stato: liv ? 'si' : 'no', livello: liv, euro: liv * base, usato: ore };
  }
  if (!r.data_richiesta) return { ...fatto, stato: 'serve', servono: [{ id: 'data_richiesta', testo: s.id === 'fattura' ? 'l\'ultimo giorno del periodo fatturato' : 'il giorno in cui il gestore ha ricevuto la richiesta' }] };
  const conta = s.unita === 'f' ? feriale : lavorativo;
  const fine = r.data_fatto || oggi;
  const usato = s.unita === 'g' ? Math.max(0, giorniTra(data(r.data_richiesta), data(fine))) : lavorativiTra(r.data_richiesta, fine, conta);
  const ultimo = s.unita === 'g' ? piu(r.data_richiesta, s.n) : aggiungiLavorativi(r.data_richiesta, s.n, conta);
  const liv = scala(usato);
  return { ...fatto, stato: liv ? 'si' : r.data_fatto ? 'no' : 'attesa', livello: liv, euro: liv * base, usato, ultimo, aperto: !r.data_fatto, accredito: piu(r.data_richiesta, 180) };
}

// ---------- il Comune ----------

export function fasciaDi(pop) {
  const p = num(pop);
  if (!p || p <= 0) return null;
  if (p <= 2000) return 'fino a 2.000 abitanti';
  if (p <= 5000) return 'da 2.001 a 5.000 abitanti';
  if (p <= 15000) return 'da 5.001 a 15.000 abitanti';
  return p <= 50000 ? 'da 15.001 a 50.000 abitanti' : 'oltre 50.000 abitanti';
}

/** La ricerca operatori di ARERA già compilata per quel Comune. */
export function linkGestore(istat, sigla, confronto) {
  const a = confronto?.arera?.[sigla];
  if (!a) return 'https://www.arera.it/area-operatori/ricerca-operatori';
  return `https://www.arera.it/area-operatori/ricerca-operatori?territorio_ck=acqua_acquedotto_distribuzione&tiporicerca=PER_TERRITORIO&RA_comuni=&cercaPerComuneComboRegione=${a[0]}&Ricercaoperatori_Province=${a[1]}&Ricercaoperatori_Comuni=${istat}`;
}

const piatto = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** riga: [istat, nome, sigla, regione, immessa, erogata, abitanti] di dati/comuni.json. */
export function schedaComune(riga, confronto) {
  const [istat, nome, sigla, regione, immessa, erogata, abitanti] = riga;
  const s = { istat, nome, sigla, regione, abitanti, link: linkGestore(istat, sigla, confronto) };
  if (immessa) {
    const perdite = uno((100 * (immessa - erogata)) / immessa);
    const f = fasciaDi(abitanti);
    const qui = f && confronto.gruppi[`${regione}|${f}`], italia = f && confronto.gruppi[`Italia|${f}`];
    const g = qui || italia;
    s.rete = { anno: confronto.anno, perdite, immessa, erogata, litri: abitanti ? Math.round((erogata * 1e6) / 365 / abitanti) : null,
      mediana: g ? g.perdite : null, nSimili: g ? g.n : null, ambito: g ? (qui ? `Comuni ${f} in ${regione}` : `Comuni ${f} in Italia`) : null,
      regione: confronto.regioni[regione] ?? null, italia: confronto.regioni.Italia, annoRegioni: confronto.anno_regioni };
    s.rete.differenza = g ? uno(perdite - g.perdite) : null;
  }
  const lista = confronto.gestori[sigla] || [];
  const attesi = new Set([`comune di ${piatto(nome)}`, `comune ${piatto(nome)}`]);
  s.gestori = { provincia: lista, inEconomia: lista.find((x) => attesi.has(piatto(x))) || null };
  return s;
}

// ---------- l'esito ----------

const NOMI_CASO = { alta: 'bolletta alta', perdita: 'perdita', prescrizione: 'consumi vecchi', non_pagata: 'bolletta non pagata', bonus: 'bonus', depurazione: 'depurazione', ritardo: 'ritardo del gestore', contatore: 'contatore', contratto: 'contratto', qualita: 'qualità' };

/** Tutto l'esito. r: le risposte; opz.oggi: 'AAAA-MM-GG'; opz.comune: schedaComune(...). */
export function valutaAcqua(r = {}, { oggi, comune = null } = {}) {
  const giorno = typeof oggi === 'string' ? oggi : iso(oggiDi(oggi));
  const voci = [], scadenze = [], documenti = [], passi = [], fonti = [];
  const add = (...ids) => fonti.push(...ids);
  const voce = (esito, titolo, spiegazione, dato, ...ids) => { voci.push({ esito, titolo, spiegazione, dato: dato || null }); add(...ids); };
  const scad = (quando, titolo, testoScad) => scadenze.push({ data: quando, titolo, testo: testoScad, giorniMancanti: giorniTra(data(giorno), data(quando)), scaduta: quando < giorno });
  const serve = (x, titolo, ...ids) => x.servono.forEach((s) => voce('dato', titolo, `Manca: ${s.testo}.`, s.id, ...ids));
  const caso = r.caso;
  const e = { caso, consumo: null, perdita: null, prescrizione: null, morosita: null, rate: null, bonus: null, depurazione: null, indennizzo: null, prova: provaContatore(r) };

  if (!caso || caso === 'alta' || caso === 'perdita') {
    e.consumo = consumo(r);
    add('famiglia_tipo', 'minimo_vitale', 'bolletta_contenuto');
    if (e.consumo.stato === 'ok') {
      const c = e.consumo;
      if (c.anomalo === true) voce('si', `Consumi ${fmtNum(c.rapportoStorico)} volte il tuo solito`, 'È almeno il doppio del consumo medio: puoi chiedere la tutela per le perdite occulte, se la perdita è nascosta.', null, 'perdita', 'perdita_definizione');
      else if (c.anomalo === false) voce('no', c.rapportoStorico > 1.1 ? `Consumi ${fmtNum((c.rapportoStorico - 1) * 100, 0)}% più del solito` : 'Il consumo è in linea con il tuo solito', 'È sotto il doppio del consumo medio, la soglia che fa scattare la tutela per le perdite occulte.', null, 'perdita');
      else voce('dato', 'Confronta con il tuo solito', 'La bolletta riporta il «consumo medio annuo»: scrivilo per sapere se questo consumo è anomalo.', 'consumo_medio_annuo', 'bolletta_contenuto');
      if (c.litriPersona === null) voce('dato', 'Quante persone siete?', 'Serve per i litri al giorno a testa.', 'componenti');
      else if (c.rapportoTipo >= 2 && c.anomalo !== true) voce('forse', `${fmtNum(c.litriPersona, 0)} litri al giorno a testa: più del doppio della famiglia tipo`, 'È un nostro segnale, non una soglia di legge. Fai la prova del contatore a rubinetti chiusi e controlla se in casa si usa acqua per un giardino o una piscina.', 'prova_litri');
    } else if (caso) serve(e.consumo, 'Per valutare il consumo serve un dato');
    if (e.prova) voce(e.prova.perde ? 'si' : 'no', e.prova.perde ? `A rubinetti chiusi il contatore gira: circa ${fmtNum(e.prova.litriGiorno, 0)} litri al giorno` : 'A rubinetti chiusi il contatore è fermo', e.prova.perde ? `In un anno sarebbero circa ${fmtNum(e.prova.mcAnno, 0)} metri cubi. La perdita è dopo il contatore: chiama un idraulico e conserva fattura e foto.` : 'Nel momento della prova non c\'era una perdita dopo il contatore. Se il consumo resta alto, chiedi la verifica del contatore.', null);
  }

  if (caso === 'alta') {
    e.rate = rate(r);
    if (r.tipo_consumi === 'stimati') voce('si', 'La bolletta è su consumi stimati: manda l\'autolettura', 'L\'autolettura convalidata vale come una lettura del gestore. Se il contatore segna meno, chiedi la rettifica.', null, 'letture');
    if (r.tipo_consumi === 'conguaglio') voce('forse', 'È un conguaglio: controlla da quando partono i consumi', 'Se ci sono consumi di oltre due anni, possono essere prescritti: torna alla prima domanda e scegli «consumi vecchi».', null, 'prescrizione_legge');
    documenti.push('reclamo');
    passi.push({ titolo: 'Leggi il contatore', testo: 'Confronta la cifra con la lettura in bolletta, e fotografala con la data.' });
  }

  if (caso === 'perdita') {
    const p = perditaOcculta(r);
    e.perdita = p;
    add('perdita', 'perdita_definizione');
    if (p.stato === 'serve') serve(p, 'Per la tutela serve un dato');
    else {
      if (!p.supera) voce('no', `Il consumo è sotto la soglia di ${fmtNum(p.soglia)} metri cubi`, 'La tutela minima scatta al doppio del consumo medio di riferimento. Il gestore può averne una migliore: guarda sul suo sito la pagina sulle perdite occulte.', null);
      else voce('si', `Il consumo supera la soglia: ${fmtNum(p.eccedente)} metri cubi in più`, `La soglia è ${fmtNum(p.soglia)} metri cubi, il doppio del tuo consumo di riferimento nello stesso numero di giorni.`, null);
      if (!p.esatto) voce('dato', 'Il riferimento giusto è lo stesso periodo degli ultimi due anni', 'Per ora usiamo il consumo medio annuo della bolletta. Se hai le bollette vecchie, scrivi i metri cubi dello stesso periodo.', 'storico_mc');
      if (p.mancano?.length) voce('dato', 'Per gli euro servono le tariffe', 'Sono scritte nel dettaglio della bolletta, in euro al metro cubo.', p.mancano[0]);
    }
    if (r.perdita_visibile === true) voce('no', 'Una perdita che si vede non è occulta', 'La tutela riguarda perdite nascoste (tubo interrato o nel muro). Puoi comunque chiedere le rate, e il gestore può decidere altrimenti.', null);
    else if (r.perdita_visibile === undefined) voce('dato', 'La perdita si vedeva?', 'La tutela vale per le perdite che non si vedono.', 'perdita_visibile');
    if (r.perdita_riparata === false) voce('forse', 'Ripara subito', 'La tutela copre anche le bollette successive, per almeno tre mesi: serve proprio a darti il tempo di riparare.', null);
    if (r.tutela_gia_avuta === true) voce('forse', 'L\'hai già avuta: conta la data', 'Il gestore può fartela richiedere di nuovo solo dopo un certo tempo, al massimo tre anni dalla bolletta anomala precedente.', null);
    if (!(p.stato === 'ok' && !p.supera) && r.perdita_visibile !== true) documenti.push('perdita');
    passi.push({ titolo: 'Trova e ripara la perdita', testo: 'Conserva la fattura dell\'idraulico e le foto, prima e dopo, con la lettura del contatore: sono la prova della perdita.' });
    passi.push({ titolo: 'Guarda il regolamento del gestore', testo: 'Il link alla pagina sulle perdite occulte è in bolletta. Lì trovi entro quando chiedere, quali documenti servono e se c\'è un fondo o un\'assicurazione: la regola nazionale non fissa un termine per la domanda.' });
    passi.push({ titolo: 'Manda la richiesta', testo: 'Usa il modulo del gestore o la lettera qui sotto, e chiedi anche le rate.' });
    e.rate = rate(r);
  }

  if (caso === 'prescrizione') {
    const p = prescrizione(r);
    e.prescrizione = p;
    add('prescrizione_legge', 'prescrizione_arera', 'fatturazione', 'prescrizione_pagata', 'prescrizione_interrotta');
    if (p.stato === 'serve') serve(p, 'Per la prescrizione serve un dato');
    else if (p.motivo === 'impresa') voce('no', 'I due anni valgono per famiglie, microimprese e professionisti', 'Per le altre imprese questa regola non si applica.', null);
    else if (p.motivo === 'vecchia') voce('no', 'La regola vale per le bollette con scadenza dopo il 1° gennaio 2020', 'Per quelle precedenti il termine è diverso: fatti aiutare da un\'associazione di consumatori.', null);
    else {
      if (p.stato === 'si') voce('si', `I consumi fino ${al(p.sicuro)} sono prescritti`, `La bolletta è del ${lungo(r.data_emissione)}. Il gestore doveva fatturare quei consumi entro 45 giorni dalla fine del periodo, e da allora sono passati più di due anni.${p.mcSicuri ? ` In proporzione ai giorni sono circa ${fmtNum(p.mcSicuri)} metri cubi.` : ''}`, null);
      if (p.stato !== 'no' && p.sicuro < p.limite) voce('forse', `Dipende dal periodo: i consumi ${r.consumi_dal > p.sicuro ? `fino ${al(p.limite)}` : `tra ${il(p.sicuro)} e ${il(p.limite)}`}`, `Sono prescritti se il periodo di fatturazione a cui appartengono è finito prima ${del(p.limite)}. Abbiamo contato periodi di ${p.mesi} mesi${pos(r.consumo_medio_annuo) ? ', quelli del tuo consumo medio' : ''}. Chiedi al gestore di indicare i periodi.`, null);
      if (p.stato === 'no') voce('no', 'Nessun consumo di questa bolletta è prescritto', `Con una bolletta del ${lungo(r.data_emissione)} la prescrizione riguarda i periodi finiti prima ${del(p.limite)}.`, null);
      if (p.interrotta && p.stato !== 'no') voce('forse', 'Ti avevano già chiesto quei soldi', 'Se era una richiesta di pagamento scritta che vale come messa in mora, i due anni sono ripartiti da lì. Controlla la data e cosa c\'era scritto.', null);
      if (p.pagata && p.stato !== 'no') voce('no', 'Se hai già pagato di tua volontà, non puoi chiedere indietro', 'La legge esclude la restituzione di un debito prescritto pagato spontaneamente. Se l\'addebito è partito da solo sul conto, scrivilo nel reclamo: la regolazione lo vieta per gli importi prescritti.', null);
      if (r.avviso_prescrizione === false && p.stato !== 'no') voce('si', 'La bolletta doveva dirtelo', 'Con importi prescritti serve una pagina iniziale con l\'avviso, la cifra e il modulo per l\'eccezione. Segnala che manca.', null);
      if (p.stato !== 'no' && !p.pagata) documenti.push('prescrizione');
      if (p.stato !== 'no') {
        passi.push({ titolo: 'Dillo per iscritto', testo: 'La prescrizione non scatta da sola: manda il modulo allegato alla bolletta o la lettera qui sotto, a un recapito per i reclami.' });
        passi.push({ titolo: 'Paga la parte non prescritta', testo: 'Chiedi la bolletta corretta, e paga entro la scadenza i consumi più recenti.' });
      }
    }
    if (r.data_scadenza) scad(piu(r.data_scadenza, 10), 'Ultimo giorno per un reclamo che blocca la messa in mora', 'Dieci giorni dopo la scadenza della bolletta.');
    add('mora_reclamo');
  }

  if (caso === 'non_pagata') {
    const m = morosita(r, giorno);
    e.morosita = m;
    e.rate = rate(r);
    add('sollecito', 'mora', 'mora_reclamo', 'mora_rate', 'sospensione', 'non_disalimentabili', 'mora_indennizzi', 'riattivazione');
    if (m.stato === 'serve') serve(m, 'Per le date serve un dato');
    else {
      for (const d of m.date) if (d.termine) scad(d.data, d.titolo, d.testo);
      if (m.irregolare) voce('si', 'Il termine della messa in mora è troppo vicino', `Non può cadere prima ${del(m.irregolare)}: 40 giorni da quando hai ricevuto il sollecito.`, null);
    }
    const prot = r.bonus_attivo;
    if (r.contatore_tipo === 'condominio') { voce('forse', 'Nel condominio basta pagare metà del debito in una volta', 'Se il condominio versa almeno metà entro il termine, il gestore non può ridurre né sospendere l\'acqua. Il resto va saldato entro sei mesi.', null, 'mora_condominio'); } else if (prot === true) voce('si', 'L\'acqua non te la possono togliere', 'Con il bonus sociale idrico sul tuo contratto il gestore può solo ridurre il flusso, garantendo 50 litri al giorno a testa.', null);
    else if (r.residente === false) voce('no', 'Per le seconde case le tutele sono minori', 'La riduzione prima della sospensione e la soglia minima di debito valgono per le famiglie residenti. Sollecito, messa in mora e termini valgono per tutti.', null);
    else voce('forse', 'L\'acqua non si può togliere subito', 'Se sei residente, il debito deve superare il costo annuo della fascia agevolata, e prima il gestore deve ridurre il flusso se è possibile. Per la sospensione servono altri 20 o 25 giorni.', prot === undefined ? 'bonus_attivo' : null);
    if (r.sospesa === 'senza_mora') voce('si', 'Ti spettano 30 euro', 'L\'acqua è stata ridotta o tolta senza la messa in mora. Il gestore non può farti pagare chiusura e riapertura.', null);
    if (r.sospesa === 'bonus') voce('si', 'Ti spettano 30 euro', 'Chi ha il bonus sociale idrico non può restare senz\'acqua: chiedi subito la riattivazione.', null);
    if (r.sospesa === 'pagato') voce('si', 'Ti spettano 30 euro', 'Avevi comunicato il pagamento nei tempi. L\'acqua deve tornare entro 2 giorni feriali.', null);
    if (r.sospesa === 'anticipo') voce('si', 'Ti spettano 10 euro', 'Il gestore ha agito prima del termine, nonostante la richiesta di rate o senza il sollecito bonario.', null);
    if (r.sospesa && r.sospesa !== 'no') documenti.push('reclamo');
    documenti.push('rate');
    passi.push({ titolo: 'Se hai già pagato, mandalo a dire', testo: 'Comunica il pagamento con la ricevuta, anche per email o allo sportello: vale come autocertificazione.' });
    passi.push({ titolo: 'Chiedi le rate', testo: 'Dopo la messa in mora il piano dura almeno 12 mesi; l\'adesione va mandata con la prima rata pagata.' });
    passi.push({ titolo: 'Controlla se hai diritto al bonus', testo: 'Con un ISEE basso il bonus riduce la bolletta e impedisce la sospensione: basta la DSU.' });
  }

  if (e.rate && e.rate.stato !== 'serve' && caso !== 'bonus') {
    const q = e.rate;
    if (q.stato === 'si') {
      const tardi = q.ultimo && q.ultimo < giorno;
      const coda = !tardi ? ' La domanda va mandata entro il decimo giorno dopo la scadenza.' : caso === 'non_pagata' ? ' I dieci giorni per la domanda semplice sono passati: resta il piano di almeno 12 mesi dopo la messa in mora.' : ' I dieci giorni per la domanda sono passati: chiedi lo stesso, ma decide il gestore.';
      voce(tardi ? 'forse' : 'si', `${tardi ? 'Le rate' : 'Puoi pagare a rate'}: la bolletta è ${fmtNum(q.inPiu, 0)}% sopra la media`, `La soglia è l'80%.${q.allegati ? ' Oltre il 150% i bollettini delle rate devono essere già allegati.' : ''}${coda}`, null, 'rate');
      if (!documenti.includes('rate')) documenti.push('rate');
      if (q.ultimo && caso !== 'non_pagata') scad(q.ultimo, 'Ultimo giorno per chiedere le rate', 'Dieci giorni dopo la scadenza della bolletta.');
    } else voce('no', `La bolletta è ${q.inPiu >= 0 ? `${fmtNum(q.inPiu, 0)}% sopra` : `${fmtNum(-q.inPiu, 0)}% sotto`} la media`, `Il diritto alle rate scatta oltre l'80%, cioè sopra ${fmtEur(q.soglia)}. Il gestore può concederle lo stesso.`, null, 'rate');
  } else if (e.rate && (caso === 'alta' || caso === 'perdita')) voce('dato', 'Puoi pagarla a rate?', `Dipende dall'importo rispetto alla media dell'ultimo anno. Manca: ${e.rate.servono[0].testo}.`, e.rate.servono[0].id, 'rate');

  if (caso === 'bonus') {
    const b = bonus(r);
    e.bonus = b;
    add('bonus', 'bonus_calcolo', 'bonus_requisiti', 'bonus_tempi', 'bonus_legge', 'minimo_vitale');
    voce(b.esito, b.titolo, b.testo, b.dato);
    if (b.mc) voce('info', `Lo sconto copre ${fmtNum(b.mc, 2)} metri cubi l'anno`, b.euro ? `Con le tariffe che hai scritto sono ${fmtEur(b.euro)} l'anno, IVA esclusa.` : 'Per gli euro servono tre tariffe della bolletta: agevolata, fognatura e depurazione.', b.euro ? null : 'tariffa_agevolata');
    else voce('dato', 'Quante persone siete?', 'Il bonus vale 50 litri al giorno per ogni persona.', 'componenti');
    if (b.esito === 'si' && r.bonus_attivo === false) { voce('forse', 'Non l\'hai ancora visto?', 'In bolletta arriva circa 6-7 mesi dopo l\'ISEE. Se è passato più tempo, scrivi al gestore: deve dirti l\'esito delle verifiche.', null); documenti.push('reclamo'); }
    passi.push({ titolo: 'Presenta la DSU ogni anno', testo: 'Sul sito dell\'INPS o al CAF. Non c\'è altro da chiedere: i dati arrivano al gestore da soli.' });
    passi.push({ titolo: 'Se il bonus non arriva', testo: 'Chiama lo Sportello per il consumatore di ARERA, numero verde 800 166 654. La conciliazione non si occupa del bonus.' });
    add('conciliazione_esclusa');
  }

  if (caso === 'depurazione') {
    const d = depurazione(r);
    e.depurazione = d;
    add('depurazione_corte', 'depurazione_lavori', 'depurazione_bolletta', 'indebito', 'dieci_anni');
    voce(d.esito, d.titolo, d.testo, d.dato);
    if (d.esito === 'si' || d.esito === 'forse') {
      if (d.euro && d.esito === 'si') voce('si', `Chiedi indietro ${fmtEur(d.euro)}`, 'Se il gestore ha avviato lavori programmati può trattenere la parte che li copre: deve dimostrarlo.', null);
      else if (!d.euro) voce('dato', 'Quanto hai pagato di depurazione?', 'Somma la voce «depurazione» di tutte le bollette del periodo.', 'depurazione_pagata');
      voce('info', 'Fino a quando puoi chiederla', 'Per le somme non dovute vale di regola la prescrizione di dieci anni dal pagamento.', null);
      documenti.push('depurazione');
    }
    passi.push({ titolo: 'Chiedi la situazione del depuratore', testo: 'Al gestore o all\'ente d\'ambito, per iscritto: se c\'è, da quando funziona, quando è stato fermo, quali lavori sono programmati.' });
  }

  if (caso === 'ritardo') {
    const i = indennizzo(r, giorno);
    e.indennizzo = i;
    add(...(i.fonti || ['indennizzi', 'indennizzi_esclusi', 'continuita']));
    if (i.stato === 'serve') serve(i, 'Per l\'indennizzo serve un dato');
    else if (i.stato === 'si') {
      voce('si', `${i.standard.nome}: ti spettano ${fmtEur(i.euro)}`, i.testo || (i.standard.unita === 'o' ? `Sono passate ${fmtNum(i.usato)} ore, lo standard è ${tempoDi(i.standard)}.` : i.standard.unita === 'p' ? `Ti hanno avvisato ${fmtNum(i.usato)} ore prima; il minimo è ${i.standard.n}.` : `Il tempo massimo è ${tempoDi(i.standard)} e ${i.aperto ? 'a oggi ne sono passati' : 'ce ne sono voluti'} ${i.usato}.${i.aperto && i.livello < 3 ? ' Se il ritardo continua, l\'importo sale.' : ''}`), null);
      if (i.standard.id !== 'preavviso' && !TECNICI.has(i.standard.id)) voce('info', 'Arriva da solo in bolletta', `Deve comparire come «indennizzo automatico» nella prima bolletta utile${i.accredito ? `, al più tardi entro il ${lungo(i.accredito)}` : ', al più tardi entro 180 giorni'}. Se non lo vedi, reclama.`, null);
      documenti.push('reclamo');
    } else if (i.stato === 'attesa') { voce('no', 'Il gestore è ancora nei tempi', `Ha tempo fino ${al(i.ultimo)}: ${tempoDi(i.standard)}.`, null); scad(i.ultimo, `${i.standard.nome}: ultimo giorno per il gestore`, `Dal giorno dopo ti spettano ${CIFRE.indennizzo_base} euro.`); } else voce('no', 'Il gestore ha rispettato i tempi', `Lo standard è ${tempoDi(i.standard)}.`, null);
    if (i.stato === 'si' && giorno < '2027-01-01' && !TECNICI.has(r.standard)) voce('info', 'Uno all\'anno, fino al 31 dicembre 2026', 'Per lo stesso tipo di ritardo l\'indennizzo si prende una volta l\'anno. Dal 2027 il limite resta solo per i reclami sullo stesso problema.', null);
  }

  if (caso === 'contatore') {
    add('contatore', 'ricostruzione', 'letture');
    voce('si', 'Chiedi la verifica del contatore', 'Il gestore deve venire entro 10 giorni lavorativi e mandarti l\'esito entro altri 10, o 30 se serve il laboratorio.', null);
    voce('forse', 'Se funziona bene, la verifica può costare', 'Il gestore deve dirti la cifra quando la chiedi. Se invece è guasto, lo cambia gratis entro 10 giorni lavorativi.', null);
    voce('info', 'I consumi si ricostruiscono con la tua media', 'Se era guasto, il gestore ricalcola dall\'ultima lettura disponibile con il tuo consumo medio annuo.', null);
    documenti.push('contatore');
    passi.push({ titolo: 'Fai la prova a rubinetti chiusi', testo: 'Chiudi tutto e guarda il contatore per 30 minuti. Se gira c\'è una perdita; se resta fermo ma la bolletta è alta, può essere guasto.' });
    passi.push({ titolo: 'Non farlo togliere senza una foto', testo: 'Fotografa matricola e cifre prima della sostituzione. Dal 1° gennaio 2027 puoi chiedere la copia del verbale anche quando lo cambia di sua iniziativa.' });
  }

  if (caso === 'contratto') {
    add('voltura', 'deposito');
    if (r.contratto === 'decesso') voce('si', 'La voltura è gratis', 'La chiede l\'erede o chi vive nella casa, con l\'autolettura. Si paga solo l\'ultima fattura a saldo e il deposito passa a te.', null, 'voltura_gratis');
    else if (r.contratto === 'debiti') voce('si', 'I debiti di chi c\'era prima non sono tuoi', 'Il gestore può chiederti un\'autocertificazione che lo dica. Può pretendere il pagamento solo se accerta che occupavi già la casa.', null, 'voltura_debiti');
    else if (r.contratto === 'deposito') {
      const mc = pos(r.consumo_medio_annuo);
      if (r.domiciliazione === true && (!mc || mc <= 500)) voce('si', 'Con la domiciliazione il deposito non è dovuto', 'Vale per chi consuma fino a 500 metri cubi l\'anno. Se l\'hai versato e poi hai attivato la domiciliazione, il gestore deve restituirlo nella prima bolletta utile.', null);
      else if (r.bonus_attivo === true) voce('si', 'Con il bonus sociale il deposito non è dovuto', 'Chi ha un\'agevolazione sociale nota al gestore non lo paga.', null);
      else if (r.domiciliazione === undefined) voce('dato', 'Paghi con la domiciliazione?', 'Se sì, e consumi fino a 500 metri cubi l\'anno, il deposito non è dovuto.', 'domiciliazione');
      voce('info', 'Al massimo tre mesi di consumo', 'All\'attivazione se ne paga metà, il resto in due bollette. A fine contratto torna con gli interessi legali, entro 30 giorni e senza presentare ricevute.', null);
      documenti.push('reclamo');
    } else if (r.contratto === 'disdetta') voce('si', 'La disattivazione si fa entro 7 giorni lavorativi', 'Poi arriva la bolletta di chiusura, con il conguaglio e la restituzione del deposito.', null, 'disattivazione');
    else if (r.contratto === 'subentro') voce('si', 'Il subentro si fa entro 5 giorni lavorativi', 'È la riapertura di un contatore chiuso. I giorni diventano 10 se cambi la portata del contatore.', null);
    else if (r.contratto === 'voltura') voce('si', 'La voltura si fa entro 5 giorni lavorativi', 'L\'acqua resta aperta e cambia l\'intestatario. Comunica l\'autolettura: chiude i conti di chi c\'era prima.', null);
    else voce('dato', 'Che cosa ti serve?', 'Voltura, subentro, disdetta e deposito hanno regole diverse.', 'contratto');
    passi.push({ titolo: 'Segna il giorno della richiesta', testo: 'I tempi partono da lì. Se il gestore li supera, ti spetta un indennizzo: scegli «il gestore è in ritardo».' });
  }

  if (caso === 'qualita') {
    if (r.qualita === 'manca') {
      voce('si', 'Ogni interruzione programmata ha dei limiti', 'Al massimo 24 ore, annunciata 48 ore prima. Se l\'acqua manca a lungo, entro 48 ore devono arrivare le autobotti.', null, 'continuita');
      voce('forse', 'Superati i limiti, l\'indennizzo è automatico', 'Da 30 a 90 euro per famiglia, anche in condominio. Per il conto scegli «il gestore è in ritardo».', null, 'indennizzi');
    } else if (r.qualita === 'ordinanza') {
      voce('si', 'Segui l\'ordinanza del sindaco', 'Dice per quali usi l\'acqua è vietata e quando il divieto finisce. Sindaco, azienda sanitaria e gestore devono informarti.', null, 'potabilita');
      voce('si', 'Entro 48 ore deve partire un servizio sostitutivo', 'Autobotti o simili. Se parte più tardi spettano 30 euro, 60 oltre le 96 ore, 90 oltre le 144.', null, 'continuita');
      voce('forse', 'La riduzione della bolletta non è automatica', 'La regolazione nazionale che abbiamo letto non fissa uno sconto per i giorni di divieto. Guarda la Carta dei servizi e il regolamento del gestore, e chiedilo con il reclamo.', null);
    } else if (r.qualita === 'torbida') {
      voce('si', 'Chiama il pronto intervento del gestore', 'Il numero è in bolletta. Per l\'acqua che cambia colore, odore o sapore deve arrivare entro 3 ore in almeno 9 casi su 10.', null, 'pronto_intervento');
      voce('si', 'Non berla finché non sai che è sicura', 'Avvisa anche l\'azienda sanitaria locale: è lei che controlla e che propone al sindaco eventuali divieti.', null, 'potabilita');
      voce('forse', 'Controlla se succede anche ai vicini', 'Il gestore risponde fino al punto di consegna. Se il problema è solo nel palazzo, può dipendere dai tubi interni o dall\'autoclave.', null, 'potabilita_casa');
    } else voce('dato', 'Che problema c\'è?', 'Acqua torbida, divieto di berla e interruzioni hanno regole diverse.', 'qualita');
    documenti.push('reclamo');
    voce('info', 'La conciliazione ARERA non tratta la qualità dell\'acqua', 'Per le interruzioni e gli indennizzi sì, per la qualità no: restano il reclamo, l\'azienda sanitaria e il giudice.', null, 'conciliazione_esclusa');
    passi.push({ titolo: 'Raccogli le prove', testo: 'Foto, date, ore, avvisi affissi e scontrini dell\'acqua comprata.' });
  }

  // ---------- il reclamo e la conciliazione, per tutti i casi ----------
  if (r.data_reclamo) {
    const risposta = aggiungiLavorativi(r.data_reclamo, 30);
    const apertura = r.risposta === 'insoddisfacente' ? r.data_reclamo : piu(r.data_reclamo, 50);
    add('reclamo', 'indennizzi', 'conciliazione');
    if (r.risposta === 'insoddisfacente') voce('si', 'Puoi chiedere subito la conciliazione', 'La risposta c\'è ma non ti soddisfa: non devi aspettare altro.', null);
    else if (r.risposta !== 'risolto') {
      if (giorno > risposta) {
        const i = indennizzo({ standard: 'reclamo', data_richiesta: r.data_reclamo }, giorno);
        voce('si', `La risposta al reclamo è in ritardo: ti spettano ${fmtEur(i.euro)}`, `Il gestore doveva rispondere entro il ${lungo(risposta)}, 30 giorni lavorativi. L'indennizzo è automatico.`, null);
      } else scad(risposta, 'Il gestore deve rispondere al reclamo', '30 giorni lavorativi. Se tarda ti spettano 30 euro, che salgono a 60 e 90.');
      if (apertura > giorno) scad(apertura, 'Da questo giorno puoi chiedere la conciliazione', '50 giorni dal reclamo senza risposta.');
      else voce('si', 'Puoi chiedere la conciliazione', 'Sono passati 50 giorni dal reclamo senza una risposta.', null);
    }
    if (r.risposta !== 'risolto' && caso !== 'bonus' && !(caso === 'qualita' && r.qualita !== 'manca') && (r.risposta === 'insoddisfacente' || apertura <= giorno)) documenti.push('conciliazione');
  } else if (caso && documenti.length && caso !== 'bonus') {
    passi.push({ titolo: 'Se non risolvono, reclamo scritto', testo: 'A un recapito per i reclami scritto in bolletta. Il gestore deve rispondere entro 30 giorni lavorativi; se tarda ti spetta un indennizzo.' });
    add('reclamo', 'indennizzi');
  }
  if (caso && caso !== 'bonus') {
    passi.push({ titolo: 'Poi la conciliazione ARERA', testo: `Gratuita, online con SPID o CIE, obbligatoria prima del giudice. Si chiede dopo una risposta che non va bene o dopo 50 giorni di silenzio.${caso === 'prescrizione' ? ' Le regole escludono le controversie in cui è intervenuta la prescrizione: chiedi prima allo Sportello per il consumatore, 800 166 654, se la tua è ammessa.' : ''}`, link: 'https://www.arera.it/consumatori/conciliazione' });
    add('conciliazione', 'conciliazione_esclusa');
  }

  if (r.contatore_tipo === 'condominio' && caso) voce('info', 'Il contatore è del condominio', 'Il cliente è il condominio: reclami e rate li manda l\'amministratore. Tu puoi comunicare quanti siete, perché le fasce di consumo contano le persone.', null, 'condominio', 'pro_capite');

  const rimandi = [];
  if (r.contatore_tipo === 'condominio') rimandi.push({ strumento: 'condominio', titolo: 'Spese e lettere del condominio', testo: 'Come si divide la spesa e cosa chiedere all\'amministratore.' });
  if (caso === 'non_pagata') rimandi.push({ strumento: 'debiti', titolo: 'Debiti che non riesci a pagare', testo: 'Se le bollette arretrate non sono l\'unico debito.' });
  if (caso === 'bonus') rimandi.push({ strumento: 'isee', titolo: 'Calcola l\'ISEE', testo: 'Per sapere se sei sotto la soglia.' }, { strumento: 'mi-spetta', titolo: 'Mi spetta', testo: 'Gli altri bonus e aiuti per la tua famiglia.' });
  if (caso === 'qualita') rimandi.push({ strumento: 'segnalazioni', titolo: 'Una perdita in strada?', testo: 'La segnalazione pronta per Comune e gestore.' });
  if (caso === 'perdita') rimandi.push({ strumento: 'vicini', titolo: 'L\'acqua è finita dal vicino?', testo: 'Infiltrazioni tra appartamenti: chi paga e cosa scrivere.' });
  rimandi.push({ strumento: 'mi-rimborsano', titolo: 'Bollette di luce e gas', testo: 'Doppie fatture, conguagli e prescrizione per gli altri contratti.' });

  const ORDINE = ['perdita', 'prescrizione', 'depurazione', 'contatore', 'rate', 'reclamo', 'conciliazione'];
  e.comune = comune;
  e.voci = voci;
  e.scadenze = scadenze.sort((a, b) => a.data.localeCompare(b.data));
  e.documenti = [...new Set(documenti)].sort((a, b) => ORDINE.indexOf(a) - ORDINE.indexOf(b));
  e.passi = passi;
  e.rimandi = rimandi;
  e.fonti = [...new Set(fonti)].map(fonte).filter(Boolean);
  e.verificato = VERIFICATO;
  e.verdetto = verdettoDi(r, e);
  return e;
}

function verdettoDi(r, e) {
  const c = e.consumo;
  const primo = (esito) => e.voci.find((v) => v.esito === esito);
  switch (e.caso) {
    case 'alta':
      if (c?.stato !== 'ok') break;
      if (c.anomalo) return { tono: 'si', titolo: `Il consumo è anomalo: ${fmtNum(c.rapportoStorico)} volte il tuo solito`, testo: 'Controlla prima se c\'è una perdita, poi se il contatore o la lettura sono giusti. Se trovi una perdita nascosta, c\'è una tutela.' };
      if (c.segnale) return { tono: 'forse', titolo: `${fmtNum(c.litriPersona, 0)} litri al giorno a testa sono tanti`, testo: `La famiglia tipo di ARERA ne consuma circa ${fmtNum(c.famigliaTipo, 0)}. Confronta con il consumo medio annuo scritto in bolletta.` };
      return { tono: 'info', titolo: c.litriPersona ? `Consumi circa ${fmtNum(c.litriPersona, 0)} litri al giorno a testa` : `In casa consumate circa ${fmtNum(c.litriGiorno, 0)} litri al giorno`, testo: `La famiglia tipo di ARERA ne consuma circa ${fmtNum(c.famigliaTipo, 0)} a testa.${c.anomalo === false ? ' Rispetto al tuo solito non è un consumo anomalo.' : ''}` };
    case 'perdita': {
      const p = e.perdita;
      if (p.stato !== 'ok') break;
      if (!p.supera) return { tono: 'no', titolo: 'Il consumo non arriva al doppio del solito', testo: 'La tutela minima nazionale non scatta. Guarda se il gestore ne ha una migliore e controlla se puoi pagare a rate.' };
      if (r.perdita_visibile === true) return { tono: 'forse', titolo: 'Il consumo è doppio, ma la perdita si vedeva', testo: 'La tutela riguarda le perdite nascoste. Puoi chiedere le rate.' };
      return { tono: 'si', titolo: p.euro ? `Puoi chiedere uno sconto di almeno ${fmtEur(p.euro.menoAlmeno)}` : 'Puoi chiedere la tutela per la perdita', testo: p.euro ? `Sono ${fmtNum(p.eccedente)} metri cubi in più. Se l'acqua è finita nel terreno non paghi fognatura e depurazione su quei volumi, e l'acquedotto costa al massimo metà della tariffa base. Cifre senza IVA.` : `Sono ${fmtNum(p.eccedente)} metri cubi in più: se l'acqua è finita nel terreno, niente fognatura e depurazione, e acquedotto al massimo a metà della tariffa base.` };
    }
    case 'prescrizione': {
      const p = e.prescrizione;
      if (p.stato === 'serve') break;
      if (p.stato === 'no') return { tono: 'no', titolo: p.motivo ? primo('no').titolo : 'Questi consumi vanno pagati', testo: p.motivo ? primo('no').spiegazione : 'Nessuno è più vecchio di due anni, contando da quando il gestore doveva emettere la fattura.' };
      if (p.pagata) return { tono: 'forse', titolo: 'C\'erano consumi prescritti, ma hai già pagato', testo: 'Di regola quei soldi non tornano. Fa eccezione l\'addebito automatico sul conto, che per gli importi prescritti è vietato.' };
      if (p.interrotta) return { tono: 'forse', titolo: 'La prescrizione potrebbe essere stata interrotta', testo: 'Controlla la data della richiesta precedente: da lì i due anni ripartono.' };
      if (p.stato === 'forse') return { tono: 'forse', titolo: 'Una parte può essere prescritta', testo: 'Dipende da quando sono finiti i periodi di fatturazione. Chiedilo per iscritto e intanto eccepisci la prescrizione.' };
      return { tono: 'si', titolo: `Puoi non pagare i consumi fino ${al(p.sicuro)}`, testo: 'Hanno più di due anni. Devi però dirlo al gestore per iscritto: la lettera è pronta qui sotto.' };
    }
    case 'non_pagata': {
      const s = e.scadenze.filter((x) => !x.scaduta)[0];
      if (r.sospesa && r.sospesa !== 'no') return { tono: 'si', titolo: primo('si')?.titolo || 'Ti spetta un indennizzo', testo: 'Chiedi subito la riattivazione e l\'indennizzo con il reclamo qui sotto.' };
      if (e.morosita?.stato !== 'ok') break;
      if (s) return { tono: 'forse', titolo: `Prossima data: ${lungo(s.data)}`, testo: `${s.titolo}. L'acqua non si toglie senza sollecito, messa in mora e termini.` };
      return { tono: 'forse', titolo: 'I primi termini sono passati', testo: 'Se hai ricevuto il sollecito scrivi la data: calcoliamo fino a quando puoi pagare o chiedere le rate.' };
    }
    case 'bonus': return { tono: e.bonus.esito === 'dato' ? 'forse' : e.bonus.esito, titolo: e.bonus.esito === 'si' && e.bonus.euro ? `Il bonus ti spetta: circa ${fmtEur(e.bonus.euro)} l'anno` : e.bonus.titolo, testo: e.bonus.testo };
    case 'depurazione': return { tono: e.depurazione.esito === 'dato' ? 'forse' : e.depurazione.esito, titolo: e.depurazione.titolo, testo: e.depurazione.testo };
    case 'ritardo': {
      const i = e.indennizzo;
      if (i.stato === 'si') return { tono: 'si', titolo: `Ti spettano ${fmtEur(i.euro)}`, testo: 'L\'indennizzo è automatico: controlla che sia nella prossima bolletta. Se non c\'è, il reclamo è pronto.' };
      if (i.stato === 'attesa') return { tono: 'no', titolo: `Il gestore ha tempo fino ${al(i.ultimo)}`, testo: 'Se supera quel giorno, ti spettano 30 euro.' };
      if (i.stato === 'no') return { tono: 'no', titolo: 'Nessun indennizzo: i tempi sono rispettati', testo: `Lo standard è ${tempoDi(i.standard)}.` };
      break;
    }
    case 'contatore': return { tono: 'si', titolo: 'Puoi far controllare il contatore', testo: 'Se è guasto lo cambiano gratis e ricalcolano i consumi. La richiesta è pronta qui sotto.' };
    case 'contratto': case 'qualita': { const v = e.voci[0]; return { tono: v.esito === 'dato' ? 'forse' : v.esito, titolo: v.titolo, testo: v.spiegazione }; }
    default:
      if (c?.stato === 'ok') return { tono: 'info', titolo: `In casa consumate circa ${fmtNum(c.litriGiorno, 0)} litri al giorno`, testo: 'Scegli qui a sinistra che problema hai.' };
      return { tono: 'forse', titolo: 'Che problema hai con l\'acqua?', testo: 'Prendi la bolletta e scegli qui a sinistra: ti diciamo cosa prevedono le regole e prepariamo la lettera.' };
  }
  const dato = primo('dato');
  return { tono: 'forse', titolo: dato?.titolo || 'Serve qualche dato', testo: dato?.spiegazione || 'Rispondi alle domande qui a sinistra.' };
}

// ---------- testo semplice ----------

const TITOLI_LETTERE = { perdita: 'richiesta di tutela per perdita occulta', prescrizione: 'eccezione di prescrizione', depurazione: 'rimborso della depurazione', contatore: 'verifica del contatore', rate: 'richiesta di rateizzazione', reclamo: 'reclamo al gestore', conciliazione: 'traccia per la conciliazione ARERA' };

export function testo(e) {
  const righe = [`${e.verdetto.titolo}. ${e.verdetto.testo}`];
  if (e.caso) righe.push(`Caso: ${NOMI_CASO[e.caso]}.`);
  const p = e.perdita;
  if (p?.euro) righe.push(`Perdita: ${fmtNum(p.eccedente)} metri cubi in più; sconto tra ${fmtEur(p.euro.menoAlmeno)} (con la franchigia massima) e ${fmtEur(p.euro.menoSenzaFranchigia)}, IVA esclusa.`);
  for (const v of e.voci) righe.push(`- ${v.titolo}. ${v.spiegazione}`);
  if (e.morosita?.date) for (const d of e.morosita.date.filter((x) => !x.termine)) righe.push(`${lungo(d.data)}: ${d.titolo}.`);
  for (const s of e.scadenze) righe.push(`Scadenza ${lungo(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}.`);
  const c = e.comune;
  if (c?.rete) righe.push(`${c.nome} (${c.sigla}): nel ${c.rete.anno} la rete perdeva il ${fmtNum(c.rete.perdite)}% dell'acqua immessa${c.rete.mediana !== null ? `; valore tipico dei ${c.rete.ambito}: ${fmtNum(c.rete.mediana)}%` : ''} (ISTAT).`);
  if (c) righe.push(`Chi gestisce l'acqua: ${c.link}`);
  if (e.documenti.length) righe.push(`Lettere pronte: ${e.documenti.map((d) => TITOLI_LETTERE[d]).join(', ')}.`);
  for (const x of e.passi) righe.push(`Passo: ${x.titolo}. ${x.testo}`);
  if (e.fonti.length) righe.push(`Fonti (verificate il ${lungo(e.verificato)}): ${e.fonti.map((f) => f.titolo).join('; ')}.`);
  righe.push('Informazioni, non un parere legale. La Carta dei servizi del gestore può prevedere condizioni migliori.');
  return righe.join('\n');
}

// ---------- il riquadro di «Per te» ----------

export function riquadroPerTe(s) {
  if (!s?.rete) return null;
  const t = s.rete;
  return {
    id: 'acqua', gruppo: 'comune', etichetta: `Acqua persa dalla rete ${t.anno}`,
    titolo: `${fmtNum(t.perdite)}% dell'acqua immessa${t.mediana !== null ? `, tipico ${fmtNum(t.mediana)}%` : ''}`,
    testo: `${t.ambito ? `Il valore tipico è la mediana dei ${t.ambito}. ` : ''}${t.regione !== null ? `In regione nel ${t.annoRegioni}: ${fmtNum(t.regione)}%.` : ''}`.trim(),
    tono: t.differenza !== null && t.differenza > 10 ? 'forse' : null,
    azioni: [{ strumento: 'acqua', ancora: `istat=${s.istat}`, testo: 'La bolletta dell\'acqua' }],
    fonte: 'ISTAT, Censimento delle acque per uso civile',
  };
}
