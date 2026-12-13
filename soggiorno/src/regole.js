// Regole di «Permesso di soggiorno e cittadinanza». Funzioni pure, senza DOM: le usano
// la pagina, i test, lo sportello e il server MCP. Ogni importo, termine e requisito viene da
// soggiorno/dati/fonti.json (norme lette sul testo vigente di Normattiva il 13/12/2026, costi dal
// Portale Immigrazione e dalla Polizia di Stato, assegno sociale 2026 dall'INPS, soglie di reddito
// per la cittadinanza dalle Prefetture; vedi scripts/soggiorno-dati.py).
//
//   valutaSoggiorno(r, { oggi })      rinnovo, ricevuta, permesso UE, ricongiungimento, cittadinanza,
//                                     scadenze, costi, documenti, sollecito: l'esito completo
//   costoPermesso({ motivo, durata, eta, lungo })   le voci di spesa del kit postale
//   redditoRicongiungimento(n, sotto14)            il reddito minimo per n familiari (art. 29)
//   redditoCittadinanza({ coniuge, figli })        il parametro usato dalle Prefetture
//   anniCittadinanza(r)                            gli anni di residenza legale richiesti (art. 9 L. 91/1992)
//   terminePratica(pratica, dataDomanda)           il termine per la risposta dell'ufficio
//   testo(esito)                                   l'esito in testo semplice
//   riquadroPerTe(sigla)                           il riquadro per «Per te» (la Prefettura della provincia)
//
// Tool MCP proposto: permesso_soggiorno_cittadinanza({ origine, nato_italia, discendente, eta, titolo,
//   motivo, durata, scadenza, data_ricevuta, data_ingresso, inizio_permesso, inizio_residenza, assenze,
//   sposato_italiano, data_matrimonio, coniuge_naturalizzato, data_giuramento_coniuge, figli_coppia,
//   ricongiungere, ricong_sotto14, ricong_adulti, genitore_65, reddito, coniuge_carico, figli_carico,
//   alloggio, italiano, pratica, data_domanda, data_notifica_decreto, provincia, oggi })
//   → testo(valutaSoggiorno(argomenti, { oggi })).

import DATI from './dati/fonti.js';
import PREF from './dati/prefetture.js';
import { data, iso, oggi as oggiDi, giorniTra, aggiungiGiorni, festivo } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
export const IMPORTI = DATI.importi;
const R = DATI.regole;
const I = DATI.importi;
export const PREFETTURE = PREF.prefetture;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));

export const ORIGINI = {
  extra_ue: 'Cittadino di un Paese fuori dall\'Unione europea',
  ue: 'Cittadino di un Paese dell\'Unione europea',
  apolide: 'Apolide (senza cittadinanza)',
  rifugiato: 'Rifugiato riconosciuto in Italia',
};
export const MOTIVI = {
  lavoro_sub: 'Lavoro subordinato (dipendente)',
  lavoro_aut: 'Lavoro autonomo',
  spec: 'Lavoro: dirigente, lavoratore specializzato o Carta blu UE',
  famiglia: 'Motivi familiari',
  studio: 'Studio o formazione',
  attesa: 'Attesa occupazione',
  protezione_int: 'Asilo o protezione sussidiaria (protezione internazionale)',
  richiesta_asilo: 'Richiesta di asilo (in attesa di decisione)',
  speciale: 'Protezione speciale, casi speciali o altri permessi speciali',
  cure: 'Cure mediche',
  altro: 'Altro motivo',
};
export const DURATE = { breve: '3 mesi o meno', fino1: 'Più di 3 mesi, fino a 1 anno', fino2: 'Più di 1 anno, fino a 2 anni', oltre2: 'Più di 2 anni' };
export const PRATICHE = {
  rinnovo: 'Rilascio o rinnovo del permesso (Questura)',
  lungo: 'Permesso UE di lungo periodo (Questura)',
  ricongiungimento: 'Nulla osta al ricongiungimento (Prefettura)',
  cittadinanza_residenza: 'Cittadinanza per residenza',
  cittadinanza_matrimonio: 'Cittadinanza per matrimonio',
};

// ---------- utilità ----------

const lungo = (d) => (d ? data(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const EURO_INTERI = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
const EURO_CENT = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
const eur = (n) => (n === null || n === undefined ? '' : (Math.abs(n - Math.round(n)) < 0.005 ? EURO_INTERI : EURO_CENT).format(n));
const tondo = (n) => Math.round(n * 100) / 100;
const fonte = (id) => ({ id, titolo: R[id].norma.titolo, url: R[id].norma.url });

/** Numero da stringa o numero; accetta la virgola decimale. null se manca o non è valido. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const sn = (x) => (x === true || x === 'si' ? true : x === false || x === 'no' ? false : null);

/** Aggiunge mesi «secondo il calendario comune»: 29 febbraio + 12 mesi = 28 febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}
const piuAnni = (d, n) => aggiungiMesi(d, Math.round(n * 12));

/** n giorni lavorativi dopo una data (esclusi sabati, domeniche e festivi nazionali). */
export function giorniLavorativi(d, n) {
  let x = data(d);
  if (!x) return null;
  let contati = 0;
  while (contati < n) {
    x = aggiungiGiorni(x, 1);
    if (x.getUTCDay() !== 6 && !festivo(x)) contati += 1;
  }
  return x;
}

// ---------- calcoli ----------

/** Le voci di spesa per una domanda con il kit postale. */
export function costoPermesso({ motivo, durata, eta, lungo: perLungo = false, aggiornamento = false } = {}) {
  const voci = [];
  const minore = num(eta) !== null && num(eta) < 18;
  if (aggiornamento) {
    voci.push({ voce: 'Bollettino per aggiornamento, conversione o duplicato', importo: I.permesso_elettronico, fonte: 'costi' });
    voci.push({ voce: 'Marca da bollo', importo: I.marca_bollo, fonte: 'costi' });
    voci.push({ voce: 'Spedizione allo Sportello Amico', importo: I.spedizione_poste, fonte: 'costi' });
    return { voci, totale: tondo(voci.reduce((s, v) => s + v.importo, 0)), manca: null };
  }
  voci.push({ voce: 'Marca da bollo (sul modulo)', importo: I.marca_bollo, fonte: 'costi' });
  if (perLungo || durata !== 'breve') voci.push({ voce: 'Permesso elettronico (bollettino)', importo: I.permesso_elettronico, fonte: 'costi' });
  let manca = null;
  const esente = ['protezione_int', 'richiesta_asilo', 'cure'].includes(motivo);
  if (perLungo) voci.push({ voce: 'Contributo per il permesso UE di lungo periodo (nello stesso bollettino)', importo: I.contributo_lungo_periodo, fonte: 'costi' });
  else if (minore) voci.push({ voce: 'Contributo: non previsto per i minori', importo: 0, fonte: 'costi' });
  else if (esente) voci.push({ voce: 'Contributo: non dovuto per asilo, protezione internazionale e cure mediche', importo: 0, fonte: 'contributo' });
  else if (motivo === 'speciale') manca = 'Per alcuni permessi speciali (artt. 18, 18-bis, 20-bis, 22 comma 12-quater, 42-bis) il contributo non è dovuto: controlla il tuo caso con la Questura o il patronato.';
  else if (motivo === 'spec') voci.push({ voce: 'Contributo per dirigenti e lavoratori specializzati (nello stesso bollettino)', importo: I.contributo_lungo_periodo, fonte: 'costi' });
  else if (durata === 'fino1') voci.push({ voce: 'Contributo per permesso da più di 3 mesi fino a 1 anno (nello stesso bollettino)', importo: I.contributo_fino_1_anno, fonte: 'costi' });
  else if (durata === 'fino2') voci.push({ voce: 'Contributo per permesso da più di 1 anno fino a 2 anni (nello stesso bollettino)', importo: I.contributo_fino_2_anni, fonte: 'costi' });
  else if (durata === 'oltre2') manca = 'La tabella del Portale Immigrazione non indica il contributo per i permessi di più di due anni: chiedi l\'importo allo Sportello Amico o al patronato prima di pagare.';
  else if (durata === 'breve') voci.push({ voce: 'Contributo: per i permessi fino a 3 mesi la tabella non prevede contributo né permesso elettronico', importo: 0, fonte: 'costi' });
  else manca = 'Per il contributo serve sapere quanto dura il permesso.';
  voci.push({ voce: 'Spedizione allo Sportello Amico', importo: I.spedizione_poste, fonte: 'costi' });
  return { voci, totale: tondo(voci.reduce((s, v) => s + v.importo, 0)), manca };
}

/** Reddito minimo annuo per ricongiungere n familiari (art. 29, comma 3, lettera b). */
export function redditoRicongiungimento(n, sotto14 = 0, assegno = I.assegno_sociale_2026) {
  const k = Math.max(0, Math.floor(num(n) ?? 0));
  const u = Math.max(0, Math.floor(num(sotto14) ?? 0));
  const base = assegno * (1 + 0.5 * k);
  return tondo(u >= 2 ? Math.max(base, 2 * assegno) : base);
}

/** Il parametro di reddito che le Prefetture usano per la cittadinanza per residenza. */
export function redditoCittadinanza({ coniuge = false, figli = 0 } = {}) {
  const f = Math.max(0, Math.floor(num(figli) ?? 0));
  return tondo((coniuge ? I.reddito_cittadinanza_coniuge : I.reddito_cittadinanza_solo) + f * I.reddito_cittadinanza_figlio);
}

/** Gli anni di residenza legale per la cittadinanza (art. 9 L. 91/1992): il caso più favorevole che si applica. */
export function anniCittadinanza(r = {}) {
  const casi = [];
  if (r.origine === 'ue') casi.push([4, 'sei cittadino di un Paese dell\'Unione europea (lettera d)']);
  if (r.origine === 'apolide') casi.push([5, 'sei apolide (lettera e)']);
  if (r.origine === 'rifugiato') casi.push([5, 'sei rifugiato, equiparato all\'apolide (art. 16, comma 2)']);
  if (sn(r.nato_italia)) casi.push([3, 'sei nato in Italia (lettera a-bis)']);
  if (sn(r.discendente)) casi.push([2, 'un tuo genitore o nonno è o era cittadino italiano per nascita (lettera a)']);
  casi.push([10, 'regola generale per chi viene da un Paese fuori dall\'UE (lettera f)']);
  casi.sort((a, b) => a[0] - b[0]);
  return { anni: casi[0][0], perche: casi[0][1] };
}

/** Il termine per la risposta dell'ufficio, dalla data della domanda. */
export function terminePratica(pratica, dataDomanda) {
  const d = data(dataDomanda);
  if (!d || !PRATICHE[pratica]) return null;
  if (pratica === 'rinnovo') return { data: iso(aggiungiGiorni(d, R.termine_rilascio.giorni)), ufficio: 'questura', fonte: 'termine_rilascio', durata: `${R.termine_rilascio.giorni} giorni` };
  if (pratica === 'lungo') return { data: iso(aggiungiGiorni(d, R.lungo_durata.giorni)), ufficio: 'questura', fonte: 'lungo_durata', durata: `${R.lungo_durata.giorni} giorni` };
  if (pratica === 'ricongiungimento') {
    const g = iso(d) >= R.ricong_nulla_osta.dal ? R.ricong_nulla_osta.giorni : R.ricong_nulla_osta.giorni_prima;
    return { data: iso(aggiungiGiorni(d, g)), ufficio: 'prefettura', fonte: 'ricong_nulla_osta', durata: `${g} giorni` };
  }
  const T = R.citt_tempi;
  const vecchia = iso(d) < T.dal;
  return {
    data: iso(aggiungiMesi(d, vecchia ? T.mesi_vecchie : T.mesi)),
    massimo: vecchia ? null : iso(aggiungiMesi(d, T.mesi_max)),
    ufficio: 'prefettura', fonte: 'citt_tempi', durata: vecchia ? `${T.mesi_vecchie} mesi` : `${T.mesi} mesi (prorogabili fino a ${T.mesi_max})`,
  };
}

export function prefetturaDi(sigla) {
  return PREFETTURE.find((p) => p.sigla === String(sigla || '').toUpperCase()) || null;
}

// ---------- la valutazione ----------

const voce = (titolo, esito, spiegazione, fonteId, dato) => ({ titolo, esito, spiegazione, fonte: fonteId ? fonte(fonteId) : null, dato: dato || null });

function scad(lista, oggi, s) {
  const d = data(s.data);
  if (!d) return;
  const g = giorniTra(oggi, d);
  lista.push({ ...s, scaduta: g < 0, giorniMancanti: g, fonte: s.fonte ? fonte(s.fonte) : null });
}

/**
 * L'esito completo. r: le risposte del questionario (vedi src/domande.js).
 * Restituisce { verificato, verdetto, avvisi, scadenze, rinnovo, ricevuta, lungo, ricongiungimento,
 *   cittadinanza, pratica, lettere, collegamenti, fonti }.
 */
export function valutaSoggiorno(r = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const oggiIso = iso(oggi);
  const ue = r.origine === 'ue';
  const eta = num(r.eta);
  const reddito = num(r.reddito);
  const AS = I.assegno_sociale_2026;
  const scadenze = [];
  const avvisi = [];
  const usate = new Set();
  const usa = (...ids) => ids.forEach((i) => usate.add(i));

  // ---------- 1. il permesso: rinnovo, ricevuta, primo rilascio ----------
  let rinnovo = null;
  const conPermesso = !ue && ['permesso', 'ricevuta'].includes(r.titolo);
  if (!ue && r.titolo === 'nessuno') {
    const ingresso = data(r.data_ingresso);
    const ultimo = ingresso ? giorniLavorativi(ingresso, R.primo_rilascio.giorni_lavorativi) : null;
    if (ultimo) scad(scadenze, oggi, { id: 'primo', titolo: 'Ultimo giorno per chiedere il primo permesso', data: iso(ultimo), testo: 'Otto giorni lavorativi dall\'ingresso in Italia.', fonte: 'primo_rilascio', importante: true });
    rinnovo = {
      titolo: 'Il primo permesso di soggiorno', tono: ultimo && iso(ultimo) < oggiIso ? 'no' : 'forse',
      testo: ultimo ? `Va chiesto entro il ${lungo(ultimo)}: otto giorni lavorativi dall'ingresso.` : 'Va chiesto entro otto giorni lavorativi dall\'ingresso in Italia. Scrivi la data di ingresso per calcolare il giorno.',
      costi: costoPermesso({ motivo: r.motivo, durata: r.durata, eta }),
      come: comeFare(r),
      documenti: documentiPermesso(r),
    };
    usa('primo_rilascio', 'kit_postale', 'costi');
  } else if (conPermesso) {
    const sc = data(r.scadenza);
    let tono = 'info', titolo, testo;
    if (r.titolo === 'ricevuta') {
      tono = 'si'; titolo = 'Hai già chiesto il rinnovo';
      testo = 'Con la ricevuta resti in Italia in modo regolare in attesa della decisione. Sotto trovi cosa puoi fare con la ricevuta e quando scade il termine della Questura.';
    } else if (!sc) {
      tono = 'dato'; titolo = 'Serve la data di scadenza del permesso';
      testo = 'Dalla data di scadenza calcolo il termine per chiedere il rinnovo e il limite dopo la scadenza.';
    } else {
      const da = aggiungiGiorni(sc, -R.rinnovo_termine.giorni);
      const limite = aggiungiGiorni(sc, R.scaduto_60.giorni);
      scad(scadenze, oggi, { id: 'rinnovo', titolo: 'Termine per chiedere il rinnovo', data: iso(da), testo: 'La legge chiede di presentare la domanda almeno 90 giorni prima della scadenza.', fonte: 'rinnovo_termine', importante: true });
      scad(scadenze, oggi, { id: 'scadenza', titolo: 'Scadenza del permesso', data: iso(sc), testo: 'Il giorno scritto sul permesso.', fonte: 'rinnovo_termine' });
      scad(scadenze, oggi, { id: 'limite60', titolo: 'Limite di 60 giorni dopo la scadenza', data: iso(limite), testo: 'Dopo questa data, senza domanda di rinnovo, il Prefetto può disporre l\'espulsione, salvo forza maggiore.', fonte: 'scaduto_60', importante: true });
      if (oggiIso <= iso(da)) {
        tono = 'si'; titolo = `Chiedi il rinnovo entro il ${lungo(da)}`;
        testo = `Il permesso scade il ${lungo(sc)}. La legge chiede la domanda almeno 90 giorni prima: hai ancora ${giorniTra(oggi, da)} giorni.`;
      } else if (oggiIso <= iso(sc)) {
        tono = 'forse'; titolo = 'Chiedi il rinnovo subito';
        testo = `Il permesso scade il ${lungo(sc)}: il termine dei 90 giorni prima è passato il ${lungo(da)}. La domanda si può ancora presentare: fallo il prima possibile.`;
      } else if (oggiIso <= iso(limite)) {
        tono = 'no'; titolo = `Permesso scaduto: chiedi il rinnovo entro il ${lungo(limite)}`;
        testo = `Il permesso è scaduto il ${lungo(sc)}. Se chiedi il rinnovo entro 60 giorni dalla scadenza non scatta l'espulsione per la sola scadenza. Mancano ${giorniTra(oggi, limite)} giorni.`;
      } else {
        tono = 'no'; titolo = 'Il permesso è scaduto da più di 60 giorni';
        testo = 'In questo caso il Prefetto può disporre l\'espulsione, salvo che il ritardo dipenda da forza maggiore. Rivolgiti subito a un patronato, a uno sportello per stranieri o a un avvocato, con i documenti che spiegano il ritardo.';
      }
    }
    rinnovo = {
      titolo, tono, testo,
      costi: costoPermesso({ motivo: r.motivo, durata: r.durata, eta }),
      come: comeFare(r),
      documenti: documentiPermesso(r),
    };
    usa('rinnovo_termine', 'scaduto_60', 'rinnovo_durata', 'kit_postale', 'costi', 'contributo');
  }

  // ---------- 2. la ricevuta ----------
  let ricevuta = null;
  if (!ue && r.titolo === 'ricevuta') {
    ricevuta = [
      { titolo: 'Restare e lavorare', testo: R.ricevuta_lavoro.testo, fonte: fonte('ricevuta_lavoro') },
      { titolo: 'Stessi diritti del permesso', testo: R.ricevuta_diritti.testo, fonte: fonte('ricevuta_diritti') },
      { titolo: 'Medico e Servizio sanitario', testo: R.ricevuta_ssn.testo, fonte: fonte('ricevuta_ssn') },
      { titolo: 'Viaggiare nel tuo Paese', testo: R.ricevuta_viaggio.testo, fonte: fonte('ricevuta_viaggio') },
      { titolo: 'Se perdi il lavoro', testo: R.perdita_lavoro.testo, fonte: fonte('perdita_lavoro') },
    ];
    usa('ricevuta_lavoro', 'ricevuta_diritti', 'ricevuta_ssn', 'ricevuta_viaggio', 'perdita_lavoro', 'termine_rilascio');
    const t = terminePratica('rinnovo', r.data_ricevuta);
    if (t) scad(scadenze, oggi, { id: 'termine_questura', titolo: 'Termine della Questura per decidere', data: t.data, testo: `Novanta giorni dalla domanda. ${['lavoro_sub', 'famiglia', 'attesa'].includes(r.motivo) ? 'Per il permesso unico di lavoro sono 30 giorni da quando la domanda è completa. ' : ''}Passato il termine puoi mandare un sollecito.`, fonte: 'termine_rilascio' });
  }

  // ---------- 3. permesso UE di lungo periodo ----------
  let lungoP = null;
  if (!ue && r.titolo !== 'lungo') {
    const requisiti = [];
    const protInt = r.motivo === 'protezione_int' || r.origine === 'rifugiato';
    const escluso = ['studio', 'richiesta_asilo', 'speciale', 'cure'].includes(r.motivo) || r.durata === 'breve';
    if (escluso) requisiti.push(voce('Il tipo di permesso', 'no', `Con un permesso per ${MOTIVI[r.motivo] ? MOTIVI[r.motivo].toLowerCase() : 'breve durata'} non si può chiedere e quegli anni non contano.`, 'lungo_esclusi'));
    const inizio = data(r.inizio_permesso);
    let quando = null;
    if (!inizio) requisiti.push(voce('Cinque anni di permesso valido', 'dato', protInt ? 'Scrivi la data della domanda di protezione: da lì partono i cinque anni.' : 'Scrivi da quando hai un permesso valido senza interruzioni.', 'lungo_requisiti', 'inizio_permesso'));
    else {
      quando = piuAnni(inizio, R.lungo_requisiti.anni);
      const ok = iso(quando) <= oggiIso;
      requisiti.push(voce('Cinque anni di permesso valido', ok ? 'si' : 'no', ok ? `Li hai compiuti il ${lungo(quando)}.` : `Li compi il ${lungo(quando)}.`, protInt ? 'lungo_protezione' : 'lungo_requisiti'));
      if (!ok && !escluso) scad(scadenze, oggi, { id: 'lungo', titolo: 'Da questo giorno puoi chiedere il permesso UE di lungo periodo', data: iso(quando), testo: 'Cinque anni di permesso valido, se ci sono anche gli altri requisiti.', fonte: 'lungo_requisiti' });
    }
    if (sn(r.assenze) === true) requisiti.push(voce('Assenze dall\'Italia', 'forse', R.lungo_assenze.testo, 'lungo_assenze'));
    else if (sn(r.assenze) === false) requisiti.push(voce('Assenze dall\'Italia', 'si', 'Nessuna assenza lunga: i cinque anni non si interrompono.', 'lungo_assenze'));
    if (reddito === null) requisiti.push(voce('Reddito', 'dato', `Serve almeno l'assegno sociale annuo: ${eur(AS)} nel 2026.`, 'assegno_sociale', 'reddito'));
    else requisiti.push(voce('Reddito', reddito >= AS ? 'si' : 'no', `${eur(reddito)} ${reddito >= AS ? 'raggiunge' : 'non raggiunge'} l'assegno sociale annuo 2026 (${eur(AS)}). Con i familiari la soglia sale: vedi la tabella del ricongiungimento.`, 'lungo_requisiti'));
    if (protInt || (eta !== null && eta < 14)) requisiti.push(voce('Test di italiano A2', 'si', protInt ? 'Con la protezione internazionale il test non serve.' : 'Sotto i 14 anni il test non serve.', 'lungo_italiano'));
    else if (['a2', 'b1', 'esonero'].includes(r.italiano)) requisiti.push(voce('Test di italiano A2', 'si', r.italiano === 'esonero' ? 'Con il certificato di una struttura sanitaria pubblica il test non serve.' : 'Il certificato o il titolo di studio sostituisce il test.', 'lungo_italiano'));
    else if (r.italiano === 'no') requisiti.push(voce('Test di italiano A2', 'no', 'Serve il test: si chiede online alla Prefettura, che ti convoca. Oppure un certificato A2 di un ente riconosciuto.', 'lungo_italiano'));
    else requisiti.push(voce('Test di italiano A2', 'dato', 'Serve il livello A2: dimmi se hai un certificato o un diploma italiano.', 'lungo_italiano', 'italiano'));
    const esiti = requisiti.map((x) => x.esito);
    const stato = esiti.includes('no') ? 'no' : esiti.includes('dato') ? 'dato' : esiti.includes('forse') ? 'forse' : 'si';
    lungoP = {
      stato, quando: quando ? iso(quando) : null, requisiti,
      testo: stato === 'si' ? 'Hai i requisiti che ho potuto controllare: puoi chiederlo con il kit postale.' : stato === 'no' ? 'Per ora manca almeno un requisito.' : stato === 'forse' ? 'Hai i requisiti, ma le assenze lunghe vanno spiegate con documenti.' : 'Per dirlo mi serve ancora qualche dato.',
      costi: costoPermesso({ lungo: true }),
      documenti: R.lungo_documenti.testo,
      dopo: [R.lungo_durata.testo, R.lungo_revoca.testo],
    };
    usa('lungo_requisiti', 'lungo_italiano', 'lungo_esclusi', 'lungo_documenti', 'lungo_durata', 'lungo_revoca', 'assegno_sociale');
    if (protInt) usa('lungo_protezione');
    if (sn(r.assenze) !== null) usa('lungo_assenze');
  }

  // ---------- 4. ricongiungimento ----------
  let ricong = null;
  const quanti = num(r.ricongiungere);
  if (!ue && quanti !== null && quanti > 0) {
    const requisiti = [];
    const rifugiato = r.origine === 'rifugiato';
    const motiviOk = ['lavoro_sub', 'lavoro_aut', 'spec', 'famiglia', 'studio', 'protezione_int', 'altro'];
    if (r.titolo === 'lungo') requisiti.push(voce('Il tuo permesso', 'si', 'Con il permesso UE di lungo periodo puoi chiederlo.', 'ricong_chi'));
    else if (!r.motivo || !r.durata) requisiti.push(voce('Il tuo permesso', 'dato', 'Serve un permesso di almeno un anno per lavoro, protezione internazionale, studio, religione o famiglia.', 'ricong_chi', r.motivo ? 'durata' : 'motivo'));
    else if (!motiviOk.includes(r.motivo) || r.durata === 'breve') requisiti.push(voce('Il tuo permesso', 'no', 'Con questo tipo di permesso il ricongiungimento non è previsto.', 'ricong_chi'));
    else if (r.durata === 'fino1') requisiti.push(voce('Il tuo permesso', 'forse', 'Serve un permesso di almeno un anno: va bene se dura esattamente un anno. Il motivo «altro» va bene solo se è per religione.', 'ricong_chi'));
    else requisiti.push(voce('Il tuo permesso', r.motivo === 'altro' ? 'forse' : 'si', r.motivo === 'altro' ? 'Va bene se il permesso è per motivi religiosi.' : 'Dura più di un anno e il motivo lo permette.', 'ricong_chi'));
    if (sn(r.ricong_adulti) === true) {
      const esente = r.motivo === 'protezione_int' || rifugiato || r.motivo === 'spec';
      const inizio = data(r.inizio_permesso);
      if (esente) requisiti.push(voce('Due anni di soggiorno in Italia', r.motivo === 'spec' ? 'forse' : 'si', r.motivo === 'spec' ? 'Per alcuni permessi di lavoro qualificato i due anni non servono: controlla il tuo articolo di legge.' : 'Con la protezione internazionale i due anni non servono.', 'ricong_due_anni'));
      else if (!inizio) requisiti.push(voce('Due anni di soggiorno in Italia', 'dato', 'Per coniuge, genitori e figli maggiorenni servono due anni di soggiorno regolare senza interruzioni.', 'ricong_due_anni', 'inizio_permesso'));
      else {
        const dueAnni = piuAnni(inizio, R.ricong_due_anni.anni);
        const ok = iso(dueAnni) <= oggiIso;
        requisiti.push(voce('Due anni di soggiorno in Italia', ok ? 'si' : 'no', ok ? `Compiuti il ${lungo(dueAnni)}.` : `Li compi il ${lungo(dueAnni)}. Per i figli minori non servono.`, 'ricong_due_anni'));
        if (!ok) scad(scadenze, oggi, { id: 'ricong_due', titolo: 'Da questo giorno puoi chiedere il ricongiungimento di coniuge o genitori', data: iso(dueAnni), testo: 'Due anni di soggiorno regolare senza interruzioni.', fonte: 'ricong_due_anni' });
      }
    }
    const minimo = redditoRicongiungimento(quanti, r.ricong_sotto14);
    if (rifugiato) requisiti.push(voce('Reddito e alloggio', 'si', 'Con lo status di rifugiato non servono i requisiti di reddito e di alloggio.', 'ricong_rifugiati'));
    else {
      if (reddito === null) requisiti.push(voce('Reddito', 'dato', `Per ${quanti} ${quanti === 1 ? 'familiare' : 'familiari'} servono almeno ${eur(minimo)} all'anno.`, 'ricong_reddito', 'reddito'));
      else requisiti.push(voce('Reddito', reddito >= minimo ? 'si' : 'no', `Servono almeno ${eur(minimo)} all'anno per ${quanti} ${quanti === 1 ? 'familiare' : 'familiari'}; tu hai indicato ${eur(reddito)}${reddito < minimo ? `: mancano ${eur(tondo(minimo - reddito))}` : ''}.`, 'ricong_reddito'));
      if (r.alloggio === 'si') requisiti.push(voce('Alloggio idoneo', 'si', 'Hai il certificato del Comune.', 'ricong_alloggio'));
      else if (r.alloggio === 'no') requisiti.push(voce('Alloggio idoneo', 'no', 'Chiedi al Comune il certificato di idoneità alloggiativa: serve per la domanda.', 'ricong_alloggio'));
      else requisiti.push(voce('Alloggio idoneo', 'dato', 'Serve il certificato di idoneità alloggiativa del Comune.', 'ricong_alloggio', 'alloggio'));
    }
    if (sn(r.genitore_65) === true) requisiti.push(voce('Assicurazione per il genitore sopra i 65 anni', 'forse', R.ricong_genitori65.testo, 'ricong_genitori65'));
    const esiti = requisiti.map((x) => x.esito);
    const stato = esiti.includes('no') ? 'no' : esiti.includes('dato') ? 'dato' : esiti.includes('forse') ? 'forse' : 'si';
    const tabella = [1, 2, 3, 4, 5].map((n) => ({ familiari: n, reddito: redditoRicongiungimento(n, 0), conDueSotto14: n >= 2 ? redditoRicongiungimento(n, 2) : null }));
    ricong = {
      stato, minimo: rifugiato ? null : minimo, requisiti, tabella,
      testo: stato === 'si' ? 'Hai i requisiti che ho potuto controllare: la domanda di nulla osta si fa online.' : stato === 'no' ? 'Per ora manca almeno un requisito.' : stato === 'forse' ? 'Ci sono punti da controllare con lo Sportello unico.' : 'Per dirlo mi serve ancora qualche dato.',
      costi: { voci: [{ voce: 'Marca da bollo sulla comunicazione di nulla osta', importo: I.marca_bollo, fonte: 'ricong_procedura' }], totale: I.marca_bollo, manca: 'Alcune Prefetture chiedono una marca da bollo anche per la domanda: controlla le istruzioni della tua. Poi il familiare paga il visto e, in Italia, il suo permesso.' },
      documenti: [
        'Passaporto e permesso di soggiorno (o ricevuta del rinnovo) di chi chiede',
        'Certificato di idoneità alloggiativa del Comune (per un figlio sotto i 14 anni basta il consenso del titolare della casa, modello S1)',
        'Documenti sul reddito: dichiarazione dei redditi o Certificazione Unica, buste paga, contratto di lavoro',
        'Passaporto dei familiari; i certificati di parentela li controlla il consolato quando rilascia il visto',
        'Per i genitori: prova che sono a carico; sopra i 65 anni, l\'assicurazione sanitaria',
        'Credenziali SPID o CIE per il Portale ALI',
      ],
      come: [R.ricong_procedura.testo, R.ricong_nulla_osta.testo],
    };
    usa('ricong_chi', 'ricong_familiari', 'ricong_reddito', 'ricong_alloggio', 'ricong_nulla_osta', 'ricong_procedura', 'assegno_sociale');
    if (sn(r.ricong_adulti) === true) usa('ricong_due_anni');
    if (rifugiato) usa('ricong_rifugiati');
    if (sn(r.genitore_65) === true) usa('ricong_genitori65');
  }

  // ---------- 5. cittadinanza ----------
  const cittadinanza = [];
  const lingua = () => {
    if (r.titolo === 'lungo') return voce('Italiano B1', 'si', 'Con il permesso UE di lungo periodo non devi presentare il certificato.', 'citt_lingua');
    if (r.italiano === 'b1') return voce('Italiano B1', 'si', 'Hai il certificato o il titolo di studio.', 'citt_lingua');
    if (r.italiano === 'esonero') return voce('Italiano B1', 'si', 'Con il certificato di una struttura sanitaria pubblica sei esonerato.', 'citt_lingua');
    if (r.italiano === 'a2' || r.italiano === 'no') return voce('Italiano B1', 'no', 'Serve un certificato B1 di un ente riconosciuto o un titolo di studio di una scuola italiana. Se hai firmato l\'accordo di integrazione non devi presentarlo.', 'citt_lingua');
    return voce('Italiano B1', 'dato', 'Serve il livello B1: dimmi se hai un certificato.', 'citt_lingua', 'italiano');
  };
  const costiCitt = { voci: [{ voce: 'Contributo', importo: I.contributo_cittadinanza, fonte: 'citt_contributo' }, { voce: 'Marca da bollo', importo: I.marca_bollo, fonte: 'citt_contributo' }], totale: I.contributo_cittadinanza + I.marca_bollo, manca: 'In più legalizzazione e traduzione dei documenti esteri: il costo dipende dal Paese.' };
  const stato = (req) => { const e = req.map((x) => x.esito); return e.includes('no') ? 'no' : e.includes('dato') ? 'dato' : e.includes('forse') ? 'forse' : 'si'; };

  // per residenza
  {
    const { anni, perche } = anniCittadinanza(r);
    const requisiti = [];
    const inizio = data(r.inizio_residenza);
    let quando = null;
    if (!inizio) requisiti.push(voce(`${anni} anni di residenza legale`, 'dato', `Nel tuo caso servono ${anni} anni: ${perche}. Scrivi da quando sei iscritto all'anagrafe di un Comune.`, 'citt_residenza', 'inizio_residenza'));
    else {
      quando = piuAnni(inizio, anni);
      const ok = iso(quando) <= oggiIso;
      requisiti.push(voce(`${anni} anni di residenza legale`, ok ? 'si' : 'no', `${ok ? 'Compiuti' : 'Li compi'} il ${lungo(quando)} (${perche}). Contano permesso valido e iscrizione all'anagrafe, senza interruzioni.`, 'citt_residenza'));
      if (!ok) scad(scadenze, oggi, { id: 'citt_residenza', titolo: 'Da questo giorno puoi chiedere la cittadinanza per residenza', data: iso(quando), testo: `${anni} anni di residenza legale, se ci sono anche gli altri requisiti.`, fonte: 'citt_residenza' });
    }
    requisiti.push(lingua());
    const soglia = redditoCittadinanza({ coniuge: sn(r.coniuge_carico) === true, figli: r.figli_carico });
    if (reddito === null) requisiti.push(voce('Reddito negli ultimi tre anni', 'dato', `Le Prefetture usano come parametro ${eur(soglia)} all'anno nel tuo caso.`, 'citt_reddito', 'reddito'));
    else requisiti.push(voce('Reddito negli ultimi tre anni', reddito >= soglia ? 'si' : 'forse', `Parametro delle Prefetture nel tuo caso: ${eur(soglia)} all'anno, per ognuno degli ultimi tre anni. ${reddito >= soglia ? 'L\'ultimo anno lo raggiunge: controlla anche gli altri due.' : `L'ultimo anno non lo raggiunge (${eur(reddito)}).`}`, 'citt_reddito'));
    cittadinanza.push({ id: 'residenza', titolo: 'Cittadinanza per residenza', stato: stato(requisiti), quando: quando ? iso(quando) : null, requisiti, costi: costiCitt, testo: 'È una concessione: la decide il Ministero dell\'Interno, che valuta anche l\'integrazione e l\'assenza di precedenti penali.' });
    usa('citt_residenza', 'residenza_legale', 'citt_lingua', 'citt_reddito', 'citt_contributo', 'citt_tempi', 'citt_giuramento', 'citt_documenti', 'citt_portale', 'citt_figli');
  }

  // per matrimonio
  if (sn(r.sposato_italiano) === true) {
    const requisiti = [];
    const anni = sn(r.figli_coppia) === true ? 1 : 2;
    const partenze = [r.data_matrimonio, r.inizio_residenza, sn(r.coniuge_naturalizzato) === true ? r.data_giuramento_coniuge : null].filter(Boolean).map(data).filter(Boolean);
    let quando = null;
    if (!data(r.data_matrimonio) || !data(r.inizio_residenza) || (sn(r.coniuge_naturalizzato) === true && !data(r.data_giuramento_coniuge))) {
      const manca = !data(r.data_matrimonio) ? 'data_matrimonio' : !data(r.inizio_residenza) ? 'inizio_residenza' : 'data_giuramento_coniuge';
      requisiti.push(voce(`${anni === 1 ? 'Un anno' : 'Due anni'} di residenza legale dopo il matrimonio`, 'dato', 'Servono la data del matrimonio, quella dell\'iscrizione all\'anagrafe e, se il coniuge è diventato italiano dopo, quella del suo giuramento.', 'citt_matrimonio', manca));
    } else {
      const da = new Date(Math.max(...partenze));
      quando = piuAnni(da, anni);
      const ok = iso(quando) <= oggiIso;
      requisiti.push(voce(`${anni === 1 ? 'Un anno' : 'Due anni'} di residenza legale dopo il matrimonio`, ok ? 'si' : 'no', `${ok ? 'Compiuti' : 'Li compi'} il ${lungo(quando)}${anni === 1 ? ': con figli della coppia i tempi si dimezzano' : ''}.`, 'citt_matrimonio'));
      if (!ok) scad(scadenze, oggi, { id: 'citt_matrimonio', titolo: 'Da questo giorno puoi chiedere la cittadinanza per matrimonio', data: iso(quando), testo: 'Residenza legale in Italia dopo il matrimonio, se ci sono anche gli altri requisiti.', fonte: 'citt_matrimonio' });
    }
    requisiti.push(lingua());
    requisiti.push(voce('Matrimonio ancora valido', 'si', 'Al momento del decreto non devono esserci separazione, divorzio o annullamento.', 'citt_matrimonio'));
    cittadinanza.push({ id: 'matrimonio', titolo: 'Cittadinanza per matrimonio', stato: stato(requisiti), quando: quando ? iso(quando) : null, requisiti, costi: costiCitt, testo: 'Se hai i requisiti è un diritto: la negano solo alcune condanne o motivi di sicurezza.' });
    usa('citt_matrimonio', 'citt_ostacoli_matrimonio');
    if (sn(r.coniuge_naturalizzato) === true) usa('citt_coniuge_naturalizzato');
  }

  // nato in Italia: la dichiarazione entro un anno dai 18 anni
  if (sn(r.nato_italia) === true && data(r.data_18) && sn(r.sempre_in_italia) !== false) {
    const fine = aggiungiMesi(r.data_18, 12);
    const iniziata = r.data_18 <= oggiIso;
    const passata = iso(fine) < oggiIso;
    cittadinanza.unshift({
      id: 'nato_18', titolo: 'Nato in Italia: la dichiarazione a 18 anni', stato: passata ? 'no' : iniziata ? 'si' : 'forse', quando: r.data_18,
      requisiti: [voce('Residenza legale senza interruzioni dalla nascita', sn(r.sempre_in_italia) === true ? 'si' : 'dato', 'Serve aver vissuto in Italia in modo regolare, senza interruzioni, fino a 18 anni.', 'citt_nato_18', sn(r.sempre_in_italia) === true ? null : 'sempre_in_italia')],
      costi: costiCitt,
      testo: passata ? `L'anno per dichiararlo è finito il ${lungo(fine)}: resta la domanda per residenza (3 anni per chi è nato in Italia).` : `Si dichiara all'ufficiale di stato civile del Comune entro il ${lungo(fine)}. Non è una concessione: è un diritto.`,
    });
    if (!passata) scad(scadenze, oggi, { id: 'nato_18', titolo: 'Ultimo giorno per dichiarare di voler diventare italiano', data: iso(fine), testo: 'Un anno dal compimento dei 18 anni, all\'ufficio di stato civile del Comune.', fonte: 'citt_nato_18', importante: true });
    usa('citt_nato_18');
  }
  if (sn(r.discendente) === true) usa('citt_discendenza');

  // ---------- 6. la pratica in corso ----------
  let pratica = null;
  const dataDomanda = r.data_domanda || (r.pratica === 'rinnovo' ? r.data_ricevuta : null);
  if (r.pratica && PRATICHE[r.pratica]) {
    const t = terminePratica(r.pratica, dataDomanda);
    const pref = prefetturaDi(r.provincia);
    if (!t) pratica = { tipo: r.pratica, nome: PRATICHE[r.pratica], stato: 'dato', testo: 'Scrivi la data della domanda per calcolare il termine dell\'ufficio.', dato: 'data_domanda' };
    else {
      const passato = t.data < oggiIso;
      pratica = {
        tipo: r.pratica, nome: PRATICHE[r.pratica], termine: t.data, massimo: t.massimo || null, durata: t.durata, ufficio: t.ufficio, prefettura: pref,
        stato: passato ? 'scaduto' : 'in_corso',
        testo: passato
          ? `Il termine di ${t.durata} è passato il ${lungo(t.data)}${t.massimo && t.massimo >= oggiIso ? ` (con la proroga arriva al ${lungo(t.massimo)})` : ''}. Puoi mandare un sollecito${t.ufficio === 'prefettura' ? ' alla Prefettura' : ' alla Questura'} e chiedere di vedere gli atti della pratica.`
          : `L'ufficio ha tempo fino al ${lungo(t.data)} (${t.durata}). Se non risponde, dopo puoi mandare un sollecito.`,
        fonte: fonte(t.fonte),
      };
      scad(scadenze, oggi, { id: 'termine_pratica', titolo: `Termine per la risposta: ${PRATICHE[r.pratica].toLowerCase()}`, data: t.data, testo: `${t.durata} dalla domanda.`, fonte: t.fonte });
      if (passato) {
        const tar = aggiungiMesi(t.data, 12);
        scad(scadenze, oggi, { id: 'tar', titolo: 'Ultimo giorno per il ricorso al TAR contro il silenzio', data: iso(tar), testo: 'Un anno dalla scadenza del termine (se l\'ufficio ha prorogato il termine, dalla fine della proroga). Serve un avvocato.', fonte: 'silenzio' });
        usa('silenzio');
      }
    }
    if (r.pratica.startsWith('cittadinanza') && data(r.data_notifica_decreto)) {
      const g = aggiungiMesi(r.data_notifica_decreto, R.citt_giuramento.mesi);
      scad(scadenze, oggi, { id: 'giuramento', titolo: 'Ultimo giorno per il giuramento', data: iso(g), testo: 'Sei mesi dalla notifica del decreto: senza giuramento il decreto non ha effetto.', fonte: 'citt_giuramento', importante: true });
    }
    usa('accesso');
  }

  // ---------- verdetto ----------
  let verdetto;
  if (ue) { verdetto = { tono: 'info', titolo: 'Da cittadino dell\'Unione europea non ti serve il permesso di soggiorno', testo: `${R.ue_soggiorno.testo} La cittadinanza italiana per residenza si può chiedere dopo 4 anni di residenza legale.` }; usa('ue_soggiorno'); }
  else if (rinnovo && ['no', 'forse'].includes(rinnovo.tono)) verdetto = { tono: rinnovo.tono, titolo: rinnovo.titolo, testo: rinnovo.testo };
  else if (pratica?.stato === 'scaduto') verdetto = { tono: 'forse', titolo: 'L\'ufficio è in ritardo: puoi mandare un sollecito', testo: pratica.testo };
  else if (rinnovo) verdetto = { tono: rinnovo.tono === 'dato' ? 'dato' : 'si', titolo: rinnovo.titolo, testo: rinnovo.testo };
  else if (r.titolo === 'lungo') verdetto = { tono: 'si', titolo: 'Hai il permesso UE di lungo periodo', testo: 'Vale dieci anni e si rinnova in automatico con nuove foto. Sotto trovi da quando puoi chiedere la cittadinanza e, se vuoi, il ricongiungimento.' };
  else verdetto = { tono: 'dato', titolo: 'Inizia dal tuo permesso', testo: 'Dimmi che documento hai e quando scade: calcolo le scadenze, i costi e da quando puoi chiedere il permesso UE o la cittadinanza.' };

  avvisi.push(`L'assegno sociale (${eur(AS)} nel 2026) è la base del reddito minimo per il permesso UE e per il ricongiungimento. Dal 1° gennaio 2027 cambia con la rivalutazione e la legge di bilancio 2027 è ancora in approvazione: le soglie dell'anno nuovo vanno ricontrollate.`);
  if (rinnovo || lungoP || cittadinanza.length) avvisi.push('Dal 1° gennaio 2027 entrano in vigore i nuovi testi unici fiscali: l\'importo della marca da bollo (16 €) va ricontrollato all\'inizio dell\'anno.');

  const lettere = [];
  if (pratica && pratica.stato === 'scaduto') lettere.push('sollecito');
  if (pratica && pratica.stato !== 'dato') lettere.push('accesso');

  scadenze.sort((a, b) => a.data.localeCompare(b.data));
  const fonti = [...usate].filter((id) => R[id]).map((id) => ({ titolo: R[id].norma.titolo, url: R[id].norma.url }))
    .filter((f, i, a) => a.findIndex((x) => x.titolo === f.titolo && x.url === f.url) === i);

  return {
    verificato: VERIFICATO, oggi: oggiIso, verdetto, avvisi, scadenze, rinnovo, ricevuta, lungo: lungoP, ricongiungimento: ricong,
    cittadinanza, pratica, lettere,
    collegamenti: [
      ...(pratica ? [{ strumento: 'chiedo-gli-atti', titolo: 'Chiedo gli atti', testo: 'Per una richiesta di accesso più completa, con riesame e ricorsi già pronti.' }, { strumento: 'reclami-pa', titolo: 'Reclami alla PA', testo: 'Se la pratica è ferma: il titolare del potere sostitutivo e i passi successivi.' }] : []),
      ...(r.motivo === 'lavoro_sub' || r.titolo === 'ricevuta' ? [{ strumento: 'lavoro', titolo: 'Lavoro: i tuoi diritti', testo: 'Licenziamento, stipendi non pagati, contratto a termine.' }] : []),
      { strumento: 'mi-spetta', titolo: 'Mi spetta', testo: 'Bonus e prestazioni a cui hai diritto: per alcuni conta il tipo di permesso.' },
    ],
    fonti,
  };
}

function comeFare(r) {
  const passi = [
    'Ritira il kit gratuito (busta con la striscia gialla) in un ufficio postale, oppure fatti aiutare gratis da un patronato o dal Comune.',
    'Compila il primo modulo; il secondo solo se hai un reddito o chiedi un permesso per lavoro. Per i figli sopra i 14 anni serve un kit per ciascuno.',
    'Paga il bollettino sul conto 67422402 e metti la marca da bollo da 16 € sul modulo.',
    'Consegna la busta aperta a uno Sportello Amico e paga 30 € di spedizione: conserva la ricevuta.',
    'Vai in Questura il giorno della convocazione, con le foto, per le impronte; poi ritira il permesso quando è pronto.',
  ];
  if (['protezione_int', 'richiesta_asilo', 'speciale', 'cure'].includes(r.motivo)) passi.unshift('Per asilo, protezione e permessi speciali di solito la domanda si fa direttamente in Questura: chiedi all\'Ufficio immigrazione se ti serve il kit.');
  return passi;
}

function documentiPermesso(r) {
  const d = ['Moduli del kit compilati e firmati', 'Copia del passaporto (tutte le pagine con timbri) e del permesso in scadenza o del visto', 'Marca da bollo da 16 € e ricevuta del bollettino', 'Quattro fotografie formato tessera per la Questura'];
  if (['lavoro_sub', 'spec'].includes(r.motivo)) d.push('Contratto di lavoro o dichiarazione del datore, ultime buste paga, Certificazione Unica o dichiarazione dei redditi');
  if (r.motivo === 'lavoro_aut') d.push('Iscrizione alla Camera di commercio o all\'albo, partita IVA, dichiarazione dei redditi');
  if (r.motivo === 'famiglia') d.push('Certificato di stato di famiglia o documenti del legame familiare; reddito del familiare che ti ospita');
  if (r.motivo === 'studio') d.push('Iscrizione all\'università o alla scuola, esami superati, mezzi di sostentamento, assicurazione sanitaria');
  if (r.motivo === 'attesa') d.push('Dichiarazione di disponibilità al lavoro (DID) e documenti sul reddito');
  d.push('Documenti di alloggio: contratto d\'affitto o dichiarazione di ospitalità');
  return d;
}

// ---------- l'esito in testo ----------

const SEGNO = { si: 'ok', no: 'manca', forse: 'da controllare', dato: 'serve un dato' };

export function testo(e) {
  if (!e?.verdetto) return '';
  const righe = [e.verdetto.titolo, e.verdetto.testo];
  if (e.scadenze.length) righe.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${lungo(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  const costi = (c) => [...c.voci.map((v) => `  · ${v.voce}: ${eur(v.importo)}`), `  · Totale: ${eur(c.totale)}`, ...(c.manca ? [`  · ${c.manca}`] : [])];
  if (e.rinnovo) righe.push('', `Il permesso: ${e.rinnovo.titolo}`, '- Costi:', ...costi(e.rinnovo.costi), '- Come fare:', ...e.rinnovo.come.map((p) => `  · ${p}`), '- Documenti:', ...e.rinnovo.documenti.map((p) => `  · ${p}`));
  if (e.ricevuta) righe.push('', 'Con la ricevuta puoi:', ...e.ricevuta.map((x) => `- ${x.titolo}: ${x.testo}`));
  const req = (l) => l.map((v) => `  · [${SEGNO[v.esito]}] ${v.titolo}: ${v.spiegazione}`);
  if (e.lungo) righe.push('', `Permesso UE di lungo periodo: ${e.lungo.testo}`, ...req(e.lungo.requisiti), '- Costi:', ...costi(e.lungo.costi), `- Documenti: ${e.lungo.documenti}`);
  if (e.ricongiungimento) {
    const g = e.ricongiungimento;
    righe.push('', `Ricongiungimento familiare: ${g.testo}`, ...req(g.requisiti), '- Reddito minimo 2026 per numero di familiari:', ...g.tabella.map((t) => `  · ${t.familiari}: ${eur(t.reddito)}${t.conDueSotto14 && t.conDueSotto14 !== t.reddito ? ` (con due o più figli sotto i 14 anni: ${eur(t.conDueSotto14)})` : ''}`), '- Documenti:', ...g.documenti.map((d) => `  · ${d}`));
  }
  for (const c of e.cittadinanza) righe.push('', `${c.titolo}: ${c.testo}`, ...req(c.requisiti), '- Costi:', ...costi(c.costi));
  if (e.pratica) righe.push('', `La tua pratica (${e.pratica.nome}): ${e.pratica.testo}`);
  if (e.avvisi.length) righe.push('', ...e.avvisi);
  if (e.fonti.length) righe.push('', `Fonti verificate il ${lungo(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  righe.push('', 'Informazioni sulle regole, non un parere legale: decidono la Questura, la Prefettura e il Ministero dell\'Interno. Per i casi difficili rivolgiti a un patronato o a un avvocato.');
  return righe.join('\n');
}

// ---------- «Per te» ----------

/** Il riquadro per «Per te» (gruppo «diritti»): la Prefettura della tua provincia, con la PEC. */
export function riquadroPerTe(sigla) {
  const p = prefetturaDi(sigla);
  if (!p) return null;
  return {
    id: 'soggiorno', gruppo: 'diritti', etichetta: 'Permesso e cittadinanza',
    titolo: p.nome,
    testo: `Qui ci sono lo Sportello unico per l'immigrazione (ricongiungimenti) e l'ufficio cittadinanza della tua provincia. ${p.indirizzo}. PEC ${p.pec}.`,
    tono: null,
    azioni: [{ strumento: 'soggiorno', ancora: `provincia=${p.sigla}`, testo: 'Scadenze, costi e requisiti' }],
    fonte: `IndicePA (CC BY 4.0), aggiornato il ${PREF.aggiornato}; d.lgs. 286/1998, art. 29, comma 7`,
  };
}
