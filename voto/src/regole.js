// Regole di «Come si vota»: chi può votare, dove, con quale tessera, come votare fuori sede,
// dall'estero, a casa o in ospedale, e le scadenze calcolate dalla data del voto.
// Solo procedure: nessun partito, nessuna lista, nessun candidato, nessuna indicazione di voto.
// Ogni regola cita la sua fonte (voto/dati/fonti.json, verificata il 5/12/2026 su Normattiva e
// sul sito del Ministero dell'Interno). Niente DOM: le stesse funzioni servono al server MCP.

import DATI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, aggiungiGiorni, giorniTra } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
export const AVVERTENZE = DATI.avvertenze;
export const VOTI_FISSATI = DATI.voti_fissati;
const R = DATI.regole;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));

export const ELEZIONI = {
  comunali: 'Comunali (sindaco e consiglio comunale)',
  regionali: 'Regionali',
  politiche: 'Politiche (Camera e Senato)',
  europee: 'Europee (Parlamento europeo)',
  referendum: 'Referendum',
};
export const REFERENDUM = {
  abrogativo: 'Abrogativo: cancellare una legge (art. 75 della Costituzione)',
  costituzionale: 'Costituzionale: confermare una modifica della Costituzione (art. 138)',
};
export const REGIONI = {
  '01': 'Piemonte', '02': "Valle d'Aosta", '03': 'Lombardia', '04': 'Trentino-Alto Adige', '05': 'Veneto',
  '06': 'Friuli Venezia Giulia', '07': 'Liguria', '08': 'Emilia-Romagna', '09': 'Toscana', 10: 'Umbria',
  11: 'Marche', 12: 'Lazio', 13: 'Abruzzo', 14: 'Molise', 15: 'Campania', 16: 'Puglia', 17: 'Basilicata',
  18: 'Calabria', 19: 'Sicilia', 20: 'Sardegna',
};
const SPECIALI = new Set(['02', '04', '06', '19', '20']);
const NAZIONALI = new Set(['politiche', 'europee', 'referendum']);
const LOCALI = new Set(['comunali', 'regionali']);
/** Anno di scadenza naturale della legislatura in corso: Camere riunite per la prima volta nell'ottobre 2022, cinque anni (Cost. art. 60). */
export const SCADENZA_LEGISLATURA = 2027;

const lungo = (s) => (s ? data(s).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const breve = (s) => (s ? data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
export { breve as dataBreve, lungo as dataLunga };

/** Il giorno n-esimo prima della data del voto (si conta a ritroso dal primo giorno di voto). */
export const prima = (d, n) => (data(d) ? iso(aggiungiGiorni(data(d), -n)) : null);
const dopo = (d, n) => (data(d) ? iso(aggiungiGiorni(data(d), n)) : null);
const piuMesi = (d, n) => {
  const x = data(d);
  if (!x) return null;
  const g = x.getUTCDate();
  x.setUTCDate(1);
  x.setUTCMonth(x.getUTCMonth() + n);
  const ultimo = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0, 12)).getUTCDate();
  x.setUTCDate(Math.min(g, ultimo));
  return iso(x);
};
const minimo = (...d) => d.filter(Boolean).sort()[0] || null;
const numeroOk = (x) => x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x));

/** Normalizza un nome per la ricerca. */
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Da una riga di voto/dati/comuni.json all'oggetto Comune usato dalle regole. */
export function comuneDaRiga(r) {
  if (!r) return null;
  const [istat, nome, sigla, regione, pec, sito, pec_ufficio, ufficio, tipo] = r;
  return { istat, nome, sigla, regione, pec: pec || '', sito: sito || '', pec_ufficio: pec_ufficio || '', ufficio: ufficio || '', tipo_ufficio: tipo || '' };
}

/** Cerca un Comune per nome (con la sigla della provincia in fondo, se serve: «Castro LE»). */
export function cercaComune(righe, testo, limite = 8) {
  let t = norm(testo), sigla = '';
  const m = t.match(/^(.*?)\s+([a-z]{2})$/);
  if (m && righe.some((c) => c[2].toLowerCase() === m[2] && norm(c[1]).startsWith(m[1]))) { t = m[1]; sigla = m[2].toUpperCase(); }
  if (!t) return [];
  const punti = (n) => (n === t ? 3 : n.startsWith(t) ? 2 : n.includes(` ${t}`) ? 1 : -1);
  return righe
    .map((c) => ({ c, p: punti(norm(c[1])) }))
    .filter((x) => x.p >= 0 && (!sigla || x.c[2] === sigla))
    .sort((a, b) => b.p - a.p || a.c[1].localeCompare(b.c[1], 'it'))
    .slice(0, limite)
    .map((x) => comuneDaRiga(x.c));
}

/** La data del voto: quella indicata dalla persona o, se manca, un voto fissato ufficialmente. */
export function dataDelVoto(elezione = {}, oggiRif) {
  if (data(elezione.data)) return { data: iso(data(elezione.data)), data_fine: data(elezione.data_fine) ? iso(data(elezione.data_fine)) : null, origine: 'persona' };
  const oggi = iso(oggiDi(oggiRif));
  const fissato = (VOTI_FISSATI.voti || []).filter((v) => v.tipo === elezione.tipo && v.data >= oggi).sort((a, b) => a.data.localeCompare(b.data))[0];
  if (fissato) return { data: fissato.data, data_fine: fissato.data_fine || null, origine: 'ufficiale', fonte: fissato.fonte };
  return { data: null, data_fine: null, origine: null };
}

/** L'ufficio a cui scrivere per il voto: ufficio elettorale, servizi demografici o protocollo del Comune. */
export function ufficioElettorale(c) {
  if (!c) return null;
  if (c.pec_ufficio && c.tipo_ufficio === 'e') return { nome: c.ufficio || 'Ufficio elettorale', pec: c.pec_ufficio, tipo: 'elettorale' };
  if (c.pec_ufficio && c.tipo_ufficio === 'd') return { nome: c.ufficio || 'Servizi demografici', pec: c.pec_ufficio, tipo: 'demografici' };
  if (c.pec) return { nome: `Protocollo del Comune di ${c.nome}`, pec: c.pec, tipo: 'comune' };
  return null;
}

/**
 * Come si vota: procedure, documenti e scadenze per una persona e un'elezione.
 * @param {object} persona
 *   comune: { istat, nome, sigla, regione, pec, pec_ufficio, ufficio, tipo_ufficio } Comune nelle cui liste sei iscritto
 *   eta: numero;  diciotto: true|false (se ha 17 anni: li compie entro il primo giorno del voto?)
 *   cittadinanza: 'italiana' | 'ue' | 'altra';  ue_iscritto: true|false|'non_so' (già nella lista aggiunta)
 *   estero: 'no' | 'aire' (residente all'estero) | 'temporaneo' (all'estero per un periodo);  estero_ue: true|false
 *   motivo_estero: 'studio' | 'lavoro' | 'cure' | 'familiare';  mesi_estero: numero
 *   fuori_sede: 'no' | 'studio' | 'lavoro' | 'cure' | 'caregiver';  comune_domicilio: { … } oppure regione_domicilio: '01'…'20'
 *   mesi_fuori: numero (permanenza prevista);  dal: 'AAAA-MM-GG' (da quando sei fuori sede);  comprende_voto: true|false
 *   tessera: 'ok' | 'piena' | 'persa' | 'rovinata' | 'mai'
 *   aiuto_cabina, barriere, casa, ricoverato: true|false;  stesso_comune: true|false (casa o ospedale nel Comune in cui voti)
 * @param {object} elezione { tipo: 'comunali'|'regionali'|'politiche'|'europee'|'referendum', referendum: 'abrogativo'|'costituzionale', data: 'AAAA-MM-GG' (primo giorno), data_fine }
 * @param {{oggi?: string}} opz
 */
export function comeSiVota(persona = {}, elezione = {}, opz = {}) {
  const p = persona || {};
  const e = elezione || {};
  const oggi = oggiDi(opz.oggi);
  const tipo = ELEZIONI[e.tipo] ? e.tipo : null;
  const usate = new Set();
  const usa = (...ids) => { for (const id of ids.flat()) { if (!R[id]) throw new Error(`Fonte mancante: ${id}`); usate.add(id); } };
  const out = {
    elezione: { tipo, etichetta: tipo ? ELEZIONI[tipo] : null, referendum: e.referendum || null, data: null, data_fine: null, origine_data: null },
    puoiVotare: null, modo: null, verdetto: null, dove: null,
    blocchi: [], scadenze: [], serve: [], documenti: [], passi: [], collegamenti: [], fonti: [], avvertenze: [],
  };
  const serve = (dato, titolo) => { if (!out.serve.some((s) => s.dato === dato)) out.serve.push({ dato, titolo }); };
  const blocco = (id, titolo, voci, occhiello = '') => {
    const v = voci.filter(Boolean);
    v.forEach((x) => usa(x.fonti || []));
    if (v.length) out.blocchi.push({ id, titolo, occhiello, voci: v });
  };
  const voce = (titolo, testo, esito, fonti = []) => ({ titolo, testo, esito, fonti });
  const scad = (id, titolo, testo, d, fonte, azione = false) => {
    if (!d) return null;
    usa(fonte);
    const g = giorniTra(oggi, data(d));
    const s = { id, titolo, testo, data: d, giorniMancanti: g, scaduta: g < 0, azione, fonte: FONTI[fonte] };
    out.scadenze.push(s);
    return s;
  };

  const c = p.comune && p.comune.istat ? p.comune : null;
  const quando = dataDelVoto(e, opz.oggi);
  const D = tipo ? quando.data : null;
  Object.assign(out.elezione, { data: D, data_fine: quando.data_fine, origine_data: quando.origine });
  const annoVoto = D ? Number(D.slice(0, 4)) : null;

  const chiudi = () => {
    out.scadenze.sort((a, b) => a.data.localeCompare(b.data));
    out.fonti = [...usate].map((id) => ({ id, ...FONTI[id] }));
    out.collegamenti = collegamenti(tipo, c);
    return out;
  };

  // ---------- l'elezione ----------
  if (!tipo) {
    serve('tipo', 'Che elezione');
    out.verdetto = { tono: 'neutro', titolo: 'Dimmi che elezione', testo: 'Scegli se voti per il Comune, la Regione, il Parlamento, il Parlamento europeo o un referendum: le regole cambiano.' };
    return chiudi();
  }
  if (!D) {
    serve('data', 'La data del voto');
    out.avvertenze.push(`Il ${breve(VOTI_FISSATI.letto_il)} sul sito del Ministero dell'Interno non risultava nessun voto di questo tipo già fissato. Scrivi la data quando viene annunciata: calcolo le scadenze da lì.`);
  } else if (data(D) < oggi) {
    out.avvertenze.push(`La data che hai indicato (${breve(D)}) è già passata: le scadenze qui sotto risultano scadute.`);
  }
  if (D && tipo === 'referendum' && e.referendum === 'abrogativo') {
    const md = D.slice(5);
    if (md < '04-15' || md > '06-15' || data(D).getUTCDay() !== 0) {
      usa('l352_34');
      out.avvertenze.push('Di regola il referendum abrogativo si tiene di domenica tra il 15 aprile e il 15 giugno (legge 352/1970, art. 34): controlla la data sul decreto di indizione.');
    }
  }
  if (c && LOCALI.has(tipo) && SPECIALI.has(c.regione)) {
    out.avvertenze.push(`${REGIONI[c.regione]} è una Regione a statuto speciale: per ${tipo === 'comunali' ? 'le comunali' : 'le regionali'} valgono anche leggi regionali, con termini che possono essere diversi. Conferma con l'ufficio elettorale.`);
    if (['02', '04'].includes(c.regione)) usa('dpr299_2_taa');
  }

  // ---------- chi può votare ----------
  const diritto = [];
  const cittadinanza = p.cittadinanza;
  if (!cittadinanza) serve('cittadinanza', 'La cittadinanza');
  if (cittadinanza === 'altra') {
    out.puoiVotare = false;
    diritto.push(voce('Serve la cittadinanza italiana o di un Paese dell\'Unione europea', 'In Italia votano i cittadini italiani. Alle comunali e alle europee votano anche i cittadini degli altri Paesi dell\'Unione residenti in Italia. Con un\'altra cittadinanza non puoi votare, anche se risiedi qui da tanto.', 'no', ['cost_48', 'dlgs197', 'l18_3']));
  } else if (cittadinanza === 'ue' && !['comunali', 'europee'].includes(tipo)) {
    out.puoiVotare = false;
    diritto.push(voce('Per questa elezione serve la cittadinanza italiana', 'Come cittadino di un altro Paese dell\'Unione puoi votare in Italia solo alle comunali (sindaco e consiglio) e alle europee, iscrivendoti nella lista aggiunta del tuo Comune.', 'no', ['dlgs197', 'l18_3']));
  }
  if (out.puoiVotare !== false) {
    const eta = numeroOk(p.eta) ? Number(p.eta) : null;
    if (eta === null) serve('eta', 'L\'età');
    else if (eta < 17 || (eta === 17 && p.diciotto === false)) {
      out.puoiVotare = false;
      diritto.push(voce('Si vota dai 18 anni', 'Conta l\'età nel primo giorno del voto: se in quel giorno non hai ancora 18 anni, questa volta non voti.', 'no', ['dpr223_1', 'dpr223_33']));
    } else if (eta === 17 && p.diciotto !== true) {
      serve('diciotto', 'Se compi 18 anni entro il primo giorno del voto');
    } else if (eta === 17) {
      diritto.push(voce('Compi 18 anni in tempo: voti', `Conta l'età nel primo giorno del voto${D ? ` (${breve(D)})` : ''}. Il Comune ti iscrive d'ufficio nelle liste: non devi chiederlo. La tessera elettorale te la manda il Comune; se non arriva, chiedila all'ufficio elettorale.`, 'si', ['dpr223_1', 'dpr223_33', 'dpr223_4']));
    } else {
      diritto.push(voce('Hai l\'età per votare', 'Votano tutti i cittadini che hanno compiuto 18 anni nel primo giorno del voto.', 'si', ['cost_48', 'dpr223_1']));
    }
  }
  blocco('diritto', 'Puoi votare', diritto, 'Chi vota');

  if (out.puoiVotare === false) {
    out.verdetto = { tono: 'no', titolo: 'Per questa elezione non puoi votare', testo: diritto.find((v) => v.esito === 'no')?.testo || '' };
    return chiudi();
  }

  // ---------- cittadini dell'Unione: la lista aggiunta ----------
  if (cittadinanza === 'ue') {
    const voci = [];
    if (tipo === 'comunali') {
      const gia = p.ue_iscritto === true;
      voci.push(voce(gia ? 'Sei già nella lista aggiunta del Comune' : 'Chiedi l\'iscrizione nella lista elettorale aggiunta',
        gia ? 'Controlla con l\'ufficio elettorale che l\'iscrizione valga anche per questo voto e che la tessera sia aggiornata.'
          : `Fai domanda al sindaco del Comune in cui risiedi, anche online dall'area riservata dell'Anagrafe nazionale (ANPR), entro il 40° giorno prima del voto${D ? `: entro ${lungo(prima(D, 40))}` : ''}. Dichiari cittadinanza, residenza e indirizzo nel tuo Paese di origine. Potrai votare per sindaco e consiglio comunale.`,
        gia ? 'si' : 'forse', ['dlgs197', 'faq_ue_amm', 'dpr570_18']));
      if (!gia && D) scad('ue_comunali', 'Ultimo giorno per iscriverti nella lista aggiunta (comunali)', 'Domanda al sindaco del Comune di residenza, anche online da ANPR. Il manifesto del voto esce il 45° giorno prima; la domanda va fatta entro i 5 giorni successivi.', prima(D, 40), 'faq_ue_amm', true);
      if (p.ue_iscritto === undefined) serve('ue_iscritto', 'Se sei già nella lista aggiunta del Comune');
    }
    if (tipo === 'europee') {
      const gia = p.ue_iscritto === true;
      voci.push(voce(gia ? 'Sei già nella lista aggiunta per le europee' : 'Chiedi l\'iscrizione nella lista aggiunta per le europee',
        gia ? 'Resti iscritto finché non chiedi di essere cancellato: voti nella sezione della zona in cui risiedi.'
          : `Fai domanda al sindaco del Comune in cui risiedi entro il 90° giorno prima del voto${D ? `: entro ${lungo(prima(D, 90))}` : ''}. Dichiari che voterai solo in Italia. Una volta iscritto, resti nella lista anche per le europee successive.`,
        gia ? 'si' : 'forse', ['l18_3', 'dl408_2']));
      voci.push(voce('Si vota una volta sola', 'Se voti in Italia non puoi votare anche nel tuo Paese di origine per le stesse europee.', 'forse', ['l18_49']));
      if (!gia && D) scad('ue_europee', 'Ultimo giorno per iscriverti nella lista aggiunta (europee)', 'Domanda al sindaco del Comune di residenza. Fa fede l\'arrivo: mandala con PEC o consegnala a mano.', prima(D, 90), 'l18_3', true);
      if (p.ue_iscritto === undefined) serve('ue_iscritto', 'Se sei già nella lista aggiunta del Comune');
    }
    blocco('ue', 'Cittadini dell\'Unione europea', voci, 'Lista aggiunta');
  }

  // ---------- dove e come: estero, fuori sede, seggio ----------
  let modo = 'seggio';
  let aCasa = false, inOspedale = false;
  const estero = cittadinanza === 'ue' ? 'no' : p.estero;
  if (cittadinanza !== 'ue' && !estero) serve('estero', 'Se vivi o sei all\'estero');

  if (estero === 'aire') modo = votoAire();
  else if (estero === 'temporaneo') modo = votoTemporaneo();
  else if (cittadinanza !== 'ue') modo = votoFuoriSede();
  out.modo = modo;

  function votoAire() {
    const voci = [];
    let m;
    if (tipo === 'politiche' || tipo === 'referendum') {
      m = 'corrispondenza';
      voci.push(voce('Voti per corrispondenza dal Paese in cui vivi', 'Il consolato ti manda a casa un plico con la scheda, il certificato elettorale con un tagliando da firmare e la busta affrancata. Voti, chiudi la scheda nella busta, aggiungi il tagliando firmato e spedisci.', 'si', ['l459_1', 'l459_12']));
      voci.push(voce('Tieni aggiornato il tuo indirizzo al consolato', `Il plico parte non oltre il 18° giorno prima del voto. Se 14 giorni prima del voto non è arrivato, chiedilo al consolato. La busta va spedita entro il 10° giorno prima del voto in Italia${D ? ` (${breve(prima(D, 10))})` : ''}.`, 'forse', ['l459_12']));
      if (D) {
        scad('aire_plico', 'Il consolato spedisce il plico entro oggi', 'Ultimo giorno per l\'invio del plico elettorale da parte del consolato.', prima(D, 18), 'l459_12');
        scad('aire_sollecito', 'Plico non arrivato? Chiedilo al consolato', 'Da oggi puoi chiedere al capo dell\'ufficio consolare un nuovo certificato e una seconda scheda.', prima(D, 14), 'l459_12');
        scad('aire_spedisci', 'Ultimo giorno per spedire la busta con il voto', 'Spedisci la busta affrancata con la scheda e il tagliando firmato.', prima(D, 10), 'l459_12', true);
      }
      if (tipo === 'politiche') {
        voci.push(voce('Se preferisci votare in Italia', `Comunica per iscritto al consolato l'opzione per il voto in Italia: vale solo per questo voto. Se si vota alla scadenza naturale della legislatura (${SCADENZA_LEGISLATURA}), il termine è il 31 dicembre ${SCADENZA_LEGISLATURA - 1}; se le Camere vengono sciolte prima, entro il 10° giorno dopo l'indizione del voto.`, 'forse', ['l459_1', 'l459_4', 'cost_60']));
        if (!annoVoto || annoVoto === SCADENZA_LEGISLATURA) scad('aire_opzione', 'Ultimo giorno per scegliere di votare in Italia (politiche alla scadenza naturale)', 'Comunicazione scritta al consolato. Se le Camere vengono sciolte prima, il termine diventa il 10° giorno dopo l\'indizione.', `${SCADENZA_LEGISLATURA - 1}-12-31`, 'l459_4');
      } else {
        voci.push(voce('Se preferisci votare in Italia', 'Per un referendum comunica per iscritto al consolato l\'opzione per il voto in Italia entro il 10° giorno dopo l\'indizione (la data del decreto la pubblica il Ministero). Vale solo per questo voto.', 'forse', ['l459_1', 'l459_4']));
      }
    } else if (tipo === 'europee') {
      if (p.estero_ue === undefined) serve('estero_ue', 'Se vivi in un Paese dell\'Unione europea');
      if (p.estero_ue === true) {
        m = 'consolato';
        voci.push(voce('Voti nelle sezioni aperte dal consolato', 'Se vivi in un altro Paese dell\'Unione voti per i candidati italiani nelle sezioni istituite presso consolati, istituti di cultura o scuole. In alternativa puoi votare per i candidati del Paese in cui vivi, ma non per tutti e due.', 'si', ['dl408_3', 'l18_49']));
      } else if (p.estero_ue === false) {
        m = 'rientro';
        voci.push(voce('Per le europee voti in Italia', 'Fuori dall\'Unione europea non ci sono seggi per le europee: voti tornando in Italia, nel Comune in cui sei iscritto.', 'forse', ['dl408_3', 'faq_aire_amm']));
      }
    } else {
      m = 'rientro';
      voci.push(voce(`Per le ${tipo} voti solo in Italia`, 'Non c\'è il voto dall\'estero: voti tornando nel Comune in cui sei iscritto. Il Comune ti manda una cartolina-avviso con la data, che dà diritto alle agevolazioni di viaggio. La tessera la ritiri all\'ufficio elettorale del Comune.', 'forse', ['faq_aire_amm']));
    }
    blocco('estero', 'Se vivi all\'estero (AIRE)', voci, 'Italiani all\'estero');
    return m || 'rientro';
  }

  function votoTemporaneo() {
    const voci = [];
    let m = 'rientro';
    const mesi = numeroOk(p.mesi_estero) ? Number(p.mesi_estero) : null;
    const motivo = p.motivo_estero;
    if (tipo === 'politiche' || tipo === 'referendum') {
      if (!motivo) serve('motivo_estero', 'Perché sei all\'estero');
      if (mesi === null) serve('mesi_estero', 'Per quanti mesi resti all\'estero');
      const ok = mesi !== null && mesi >= 3 && p.comprende_voto_estero !== false;
      if (mesi !== null && mesi < 3) {
        voci.push(voce('Per votare dall\'estero servono almeno tre mesi fuori', 'L\'opzione vale per chi è all\'estero per lavoro, studio o cure per almeno tre mesi che comprendono il giorno del voto. Con un periodo più breve voti in Italia, nel tuo Comune.', 'no', ['l459_4bis']));
      } else {
        voci.push(voce('Puoi votare per corrispondenza dal Paese in cui ti trovi', `Manda al tuo Comune l'opzione in carta libera, firmata, con la copia di un documento valido, l'indirizzo all'estero dove ricevere il plico e la dichiarazione che sei all'estero per ${motivo === 'familiare' ? 'accompagnare un familiare convivente' : 'lavoro, studio o cure'} per almeno tre mesi che comprendono il giorno del voto. Deve arrivare entro il 32° giorno prima del voto${D ? `: entro ${lungo(prima(D, 32))}` : ''}. Vale solo per questo voto e si può revocare entro lo stesso termine.`, ok ? 'si' : 'forse', ['l459_4bis']));
        voci.push(voce('Poi voti come gli italiani all\'estero', `Ricevi il plico dal consolato; la busta va spedita entro il 10° giorno prima del voto${D ? ` (${breve(prima(D, 10))})` : ''}.`, 'forse', ['l459_12']));
        if (D) {
          const s = scad('temp_opzione', 'Ultimo giorno perché l\'opzione arrivi al Comune', 'Opzione per il voto per corrispondenza dall\'estero: carta libera, firma, copia del documento, indirizzo all\'estero.', prima(D, 32), 'l459_4bis', true);
          scad('temp_spedisci', 'Ultimo giorno per spedire la busta con il voto', 'Dal Paese in cui ti trovi, con il tagliando firmato.', prima(D, 10), 'l459_12', true);
          m = s.scaduta ? 'rientro' : 'corrispondenza';
          if (s.scaduta) voci.push(voce('Il termine per l\'opzione è passato', 'Per questo voto puoi votare solo in Italia, nel tuo Comune.', 'no', ['l459_4bis']));
        } else m = 'corrispondenza';
      }
    } else if (tipo === 'europee') {
      if (p.estero_ue === undefined) serve('estero_ue', 'Se ti trovi in un Paese dell\'Unione europea');
      if (!motivo) serve('motivo_estero', 'Perché sei all\'estero');
      if (p.estero_ue === true && ['studio', 'lavoro', 'familiare'].includes(motivo)) {
        const fine = e.data_fine || D;
        voci.push(voce('Puoi votare nelle sezioni del consolato', `Se sei in un altro Paese dell'Unione per lavoro o studio (o sei un familiare convivente), fai arrivare al consolato una domanda rivolta al sindaco del tuo Comune, con i motivi attestati dal datore di lavoro o dall'istituto di studio, entro l'80° giorno prima dell'ultimo giorno del periodo di voto fissato dall'Unione${fine ? `: entro ${lungo(prima(fine, 80))}` : ''}. Il Ministero pubblica il termine esatto in Gazzetta Ufficiale.`, 'si', ['dl408_3']));
        if (fine) {
          const s = scad('temp_ue', 'Ultimo giorno perché la domanda arrivi al consolato (europee)', 'Calcolato dall\'ultimo giorno di voto che hai indicato: verifica il termine pubblicato in Gazzetta Ufficiale.', prima(fine, 80), 'dl408_3', true);
          m = s.scaduta ? 'rientro' : 'consolato';
        } else m = 'consolato';
      } else if (p.estero_ue === false || motivo === 'cure') {
        voci.push(voce('Per le europee voti in Italia', p.estero_ue === false ? 'Fuori dall\'Unione europea non ci sono seggi per le europee: voti nel tuo Comune.' : 'Il voto nelle sezioni consolari è previsto per chi è all\'estero per lavoro o studio: per le europee voti nel tuo Comune.', 'forse', ['dl408_3']));
      }
    } else {
      voci.push(voce(`Per le ${tipo} voti solo in Italia`, 'Il voto dall\'estero per chi è fuori per un periodo vale solo per Camera, Senato e referendum: per votare torni nel tuo Comune.', 'forse', ['l459_4bis', 'faq_fuori_sede_amm']));
    }
    blocco('estero', 'Se sei all\'estero per un periodo', voci, 'Temporaneamente all\'estero');
    return m;
  }

  function votoFuoriSede() {
    const fs = p.fuori_sede;
    if (!fs) { serve('fuori_sede', 'Se studi, lavori o ti curi in un\'altra regione'); return 'seggio'; }
    if (fs === 'no') return 'seggio';
    const voci = [];
    if (LOCALI.has(tipo)) {
      voci.push(voce(`Per le ${tipo} non c'è il voto fuori sede`, 'Il voto fuori sede vale per politiche, europee e referendum. Per comunali e regionali voti nel Comune in cui sei iscritto, anche se studi o lavori altrove.', 'no', ['l180_8_c1', 'faq_fuori_sede_amm']));
      blocco('fuori_sede', 'Voto fuori sede', voci, 'Studio, lavoro, cure');
      return 'seggio';
    }
    const dom = p.comune_domicilio && p.comune_domicilio.regione ? p.comune_domicilio : null;
    const regDom = dom ? dom.regione : p.regione_domicilio;
    if (!regDom) serve('comune_domicilio', 'Dove abiti per studio, lavoro o cure');
    if (!c) serve('comune', 'Il Comune in cui sei iscritto');
    const stessaRegione = regDom && c && String(regDom) === String(c.regione);
    const cura = fs === 'cure' || fs === 'caregiver';
    const minimoMesi = cura ? R.l180_8_c4.mesi : R.l180_8_c2.mesi;
    const mesi = numeroOk(p.mesi_fuori) ? Number(p.mesi_fuori) : null;
    if (mesi === null) serve('mesi_fuori', cura ? 'Per quanti mesi durano le cure' : 'Per quanti mesi resti fuori sede');
    let ammesso = true;
    if (stessaRegione) {
      ammesso = false;
      voci.push(voce('Il voto fuori sede vale solo da un\'altra regione', `Il Comune dove abiti${dom ? ` (${dom.nome})` : ''} è nella stessa regione del tuo Comune (${REGIONI[c.regione] || c.regione}): voti nel tuo Comune. Dal 2026 non basta essere in un'altra provincia.`, 'no', ['l180_8_c2']));
    }
    if (mesi !== null && mesi < minimoMesi) {
      ammesso = false;
      voci.push(voce(`Servono almeno ${minimoMesi} mesi`, cura ? 'Le cure (o l\'assistenza) devono durare almeno tre mesi e comprendere il giorno del voto.' : 'Per studio o lavoro la permanenza prevista nel Comune dove abiti deve essere di almeno nove mesi.', 'no', [cura ? 'l180_8_c4' : 'l180_8_c2']));
    }
    let comprende = p.comprende_voto;
    if (cura && comprende === undefined && data(p.dal) && mesi !== null && D) comprende = D >= iso(data(p.dal)) && D <= piuMesi(p.dal, mesi);
    if (cura && comprende === false) {
      ammesso = false;
      voci.push(voce('Il periodo di cure deve comprendere il giorno del voto', 'Se il voto cade fuori dal periodo di cure, voti nel tuo Comune.', 'no', ['l180_8_c4']));
    } else if (cura && comprende === undefined) serve('comprende_voto', 'Se il periodo di cure comprende il giorno del voto');

    let termine = null;
    if (ammesso) {
      const dove = dom ? `al Comune di ${dom.nome}` : 'al Comune dove abiti temporaneamente (non al tuo Comune di residenza)';
      if (cura) {
        voci.push(voce('Puoi votare dove ti curi', `${fs === 'caregiver' ? 'Come caregiver familiare, o genitore o familiare convivente di un minore in cura, ' : ''}chiedi l'iscrizione nell'elenco degli elettori fuori sede ${dove}, non oltre il 45° giorno prima del voto${D ? `: entro ${lungo(prima(D, 45))}` : ''}. Allega la copia di un documento valido e l'attestazione della struttura sanitaria con la durata delle cure.`, 'si', [fs === 'caregiver' ? 'l180_8_c5' : 'l180_8_c4', 'l180_8_c6']));
        if (D) termine = scad('fs_domanda', 'Ultimo giorno per la domanda di voto fuori sede', `Domanda ${dove}, di persona o online, con documento e attestazione della struttura sanitaria.`, prima(D, 45), 'l180_8_c4', true);
      } else {
        const fineAnno = (a) => `${a}-12-31`;
        const annoRif = annoVoto || oggi.getUTCFullYear() + 1;
        const ordinario = fineAnno(annoRif - 1);
        const dal = data(p.dal) ? iso(data(p.dal)) : null;
        if (dal && dal > ordinario) {
          // Condizione nata dopo il 31 dicembre: 30 giorni, ma non oltre il 45° giorno prima del voto.
          const t = minimo(dopo(dal, 30), D ? prima(D, 45) : null);
          voci.push(voce('Puoi votare dove studi o lavori', `Sei fuori sede dal ${breve(dal)}: chiedi l'iscrizione nell'elenco degli elettori fuori sede ${dove} entro 30 giorni da quella data e comunque non oltre il 45° giorno prima del voto${t ? `: entro ${lungo(t)}` : ''}.`, 'si', ['l180_8_c3', 'l180_8_c6']));
          termine = scad('fs_domanda', 'Ultimo giorno per la domanda di voto fuori sede', `Domanda ${dove}, con documento e prova di studio o lavoro (anche autodichiarata).`, t, 'l180_8_c3', true);
        } else {
          voci.push(voce('Puoi votare dove studi o lavori', `Chiedi l'iscrizione nell'elenco degli elettori fuori sede ${dove} entro il 31 dicembre ${annoRif - 1}, per votare fuori sede nei voti del ${annoRif}. Allega la copia di un documento valido e una prova di studio o lavoro (iscrizione, contratto, attestazione del datore di lavoro; si può anche autodichiarare). L'iscrizione vale un anno.`, 'si', ['l180_8_c2', 'l180_8_c6', 'circ65']));
          termine = scad('fs_domanda', `Ultimo giorno per la domanda di voto fuori sede (voti del ${annoRif})`, `Domanda ${dove}, di persona, con email o PEC, con il modulo del Ministero.`, ordinario, 'l180_8_c2', true);
          if (termine && termine.scaduta) {
            voci.push(voce('Sei diventato fuori sede dopo il 31 dicembre?', `Allora hai 30 giorni da quando hai i requisiti, e comunque non oltre il 45° giorno prima del voto${D ? ` (${breve(prima(D, 45))})` : ''}. Se eri già fuori sede prima, per i voti del ${annoRif} voti nel tuo Comune.`, 'forse', ['l180_8_c3']));
            if (!dal) serve('dal', 'Da quando sei fuori sede');
            if (D) scad('fs_domanda_tardi', 'Ultimo giorno per chi è diventato fuori sede dopo il 31 dicembre', 'Entro 30 giorni dai requisiti e comunque non oltre questa data.', prima(D, 45), 'l180_8_c3');
          }
        }
      }
      voci.push(voce('L\'attestazione con il tuo seggio', `Entro il 10° giorno prima del voto${D ? ` (${breve(prima(D, 10))})` : ''} il Comune dove abiti ti manda, anche online, l'attestazione di ammissione con numero e indirizzo della sezione. Voti per le liste e i candidati di quel collegio. Se non hai i requisiti te lo comunica e voti nel tuo Comune.`, 'forse', ['l180_8_c8', 'l180_8_c11']));
      if (D) scad('fs_attestazione', 'Entro oggi ti arriva l\'attestazione di ammissione', 'Se non è arrivata, chiedila subito all\'ufficio elettorale del Comune dove abiti.', prima(D, 10), 'l180_8_c8');
      voci.push(voce('Il modulo e il ritiro della domanda', 'Il modulo di domanda è sul sito del Ministero dell\'Interno e dei Comuni. Puoi ritirare la domanda con le stesse modalità ed entro lo stesso termine.', 'forse', ['circ65', 'l180_8_c6']));
    }
    blocco('fuori_sede', 'Voto fuori sede', voci, 'Studio, lavoro, cure');
    if (!ammesso || (termine && termine.scaduta)) return 'seggio';
    return 'fuori_sede';
  }

  // ---------- disabilità, casa, ospedale ----------
  const alSeggio = ['seggio', 'fuori_sede', 'rientro'].includes(modo);
  if (alSeggio || modo === 'consolato') {
    const voci = [];
    const locali = LOCALI.has(tipo);
    if (p.aiuto_cabina === true) {
      voci.push(voce('Puoi votare con un accompagnatore', 'Se non puoi votare da solo (vista, mani, paralisi o impedimento simile) ti aiuta in cabina un familiare o un altro elettore che scegli tu, iscritto in qualsiasi Comune; ogni accompagnatore può aiutare una sola persona. Basta che l\'impedimento sia evidente, oppure l\'annotazione sulla tessera, un certificato del medico dell\'azienda sanitaria o la Carta europea della disabilità con la lettera «A». Non vale per infermità solo psichiche.', 'si', [locali ? 'dpr570_41' : 'dpr361_55', 'faq_avd']));
      voci.push(voce('Fai annotare il voto assistito sulla tessera', 'Chiedi al tuo Comune, con il certificato, di inserire il codice del voto assistito nella tessera: vale per tutti i voti successivi e non devi rifare il certificato. Il certificato è gratuito e lo rilasciano subito i medici designati dall\'azienda sanitaria.', 'forse', ['l17_2003', 'dpr361_56']));
      if (D && alSeggio) scad('asl_medici', 'Da oggi l\'azienda sanitaria garantisce medici per i certificati', 'Nei tre giorni prima del voto ci sono medici disponibili in ogni Comune per il certificato del voto assistito.', prima(D, 3), 'l104_29');
    }
    if (p.barriere === true) {
      voci.push(voce('Puoi votare in una sezione senza barriere', 'Se il tuo seggio non è raggiungibile in sedia a ruote, voti in un\'altra sezione del Comune senza barriere, mostrando la tessera e un certificato dell\'azienda sanitaria (anche fatto per altri scopi) o la copia autentica della patente speciale. In ogni seggio c\'è una cabina per le persone con disabilità.', 'si', ['l15_1991', 'dpr361_42']));
      voci.push(voce('Il trasporto al seggio', 'Per ogni voto il Comune organizza il trasporto delle persone con disabilità fino al seggio: chiedi all\'ufficio elettorale o ai servizi sociali come prenotarlo.', 'forse', ['l104_29']));
    }
    if (p.casa === true) {
      if (locali && tipo === 'regionali') {
        voci.push(voce('Voto a casa: per le regionali dipende dalla Regione', 'La legge sul voto a domicilio nomina Camera, Senato, europee, referendum e comunali. Per le regionali si applicano le regole delle comunali in quanto compatibili o la legge della tua Regione: chiedi all\'ufficio elettorale prima del 40° giorno dal voto.', 'forse', ['dl1_2006', 'l108_1']));
      } else if (tipo === 'comunali' && p.stesso_comune === false) {
        voci.push(voce('Per le comunali il voto a casa vale solo nel tuo Comune', 'Puoi votare a casa per le comunali solo se la casa in cui ti trovi è nel Comune in cui sei elettore.', 'no', ['dl1_2006']));
      } else {
        if (tipo === 'comunali' && p.stesso_comune === undefined) serve('stesso_comune', 'Se la casa in cui ti trovi è nel Comune in cui voti');
        aCasa = true;
        voci.push(voce('Puoi votare a casa', `Se per infermità gravissime non puoi uscire di casa, neanche con il trasporto del Comune, o dipendi da apparecchiature elettromedicali, il voto lo raccoglie a casa il presidente del seggio. Fai arrivare al sindaco del Comune in cui sei iscritto, tra il 40° e il 20° giorno prima del voto${D ? ` (dal ${breve(prima(D, 40))} al ${breve(prima(D, 20))})` : ''}: una dichiarazione con l'indirizzo completo della casa e un certificato del medico designato dall'azienda sanitaria, fatto non prima del 45° giorno prima del voto${D ? ` (${breve(prima(D, 45))})` : ''}, con prognosi di almeno 60 giorni. Se serve un accompagnatore, lo dice il certificato.`, 'si', ['dl1_2006']));
        if (D) {
          scad('dom_certificato', 'Da oggi il medico dell\'azienda sanitaria può fare il certificato', 'Un certificato fatto prima di questa data non vale per il voto a domicilio.', prima(D, 45), 'dl1_2006');
          scad('dom_inizio', 'Da oggi puoi mandare la domanda di voto a domicilio', 'Dichiarazione e certificato al sindaco del Comune in cui sei iscritto.', prima(D, 40), 'dl1_2006');
          scad('dom_fine', 'Ultimo giorno perché la domanda di voto a domicilio arrivi al Comune', 'Dichiarazione con l\'indirizzo e certificato del medico dell\'azienda sanitaria.', prima(D, 20), 'dl1_2006', true);
        }
      }
    }
    if (p.ricoverato === true) {
      if (tipo === 'regionali') {
        voci.push(voce('Voto in ospedale: chiedi al Comune', 'Per le regionali valgono le regole delle comunali in quanto compatibili o la legge della tua Regione. Chiedi all\'ufficio elettorale e fai comunque la dichiarazione entro il terzo giorno prima del voto.', 'forse', ['dpr570_42', 'l108_1']));
      } else if (tipo === 'comunali' && p.stesso_comune === false) {
        voci.push(voce('Per le comunali voti in ospedale solo nel tuo Comune', 'Puoi votare nel luogo di cura solo se l\'ospedale o la casa di cura è nel Comune in cui sei elettore.', 'no', ['dpr570_42']));
      } else {
        if (tipo === 'comunali' && p.stesso_comune === undefined) serve('stesso_comune', 'Se l\'ospedale è nel Comune in cui voti');
        inOspedale = true;
        voci.push(voce('Puoi votare in ospedale o nella casa di cura', `Fai arrivare al sindaco del Comune in cui sei iscritto, non oltre il terzo giorno prima del voto${D ? ` (${breve(prima(D, 3))})` : ''}, una dichiarazione con il numero della tua sezione e il numero di iscrizione (sono sulla tessera) e l'attestazione del direttore sanitario. La inoltra la struttura. Negli ospedali grandi c'è un seggio; negli altri il voto lo raccoglie il presidente del seggio vicino.`, 'si', [tipo === 'comunali' ? 'dpr570_42' : 'dpr361_51']));
        if (D) scad('ospedale', 'Ultimo giorno perché la dichiarazione per votare in ospedale arrivi al Comune', 'Con l\'attestazione del direttore sanitario, tramite la struttura.', prima(D, 3), tipo === 'comunali' ? 'dpr570_42' : 'dpr361_51', true);
      }
    }
    blocco('salute', 'Disabilità, casa, ospedale', voci, 'Se ti serve un aiuto');
  }

  // ---------- la tessera elettorale ----------
  if (alSeggio && estero !== 'aire') {
    const t = p.tessera;
    const voci = [];
    if (!t) serve('tessera', 'Com\'è la tua tessera elettorale');
    const aperto = D ? ` L'ufficio elettorale è aperto anche dalle 9 alle 18 il ${breve(prima(D, 2))} e il ${breve(prima(D, 1))}, e per tutta la durata del voto: meglio andarci prima.` : ' L\'ufficio elettorale resta aperto anche nei due giorni prima del voto, dalle 9 alle 18, e per tutta la durata delle votazioni: meglio andarci prima.';
    if (t === 'ok') voci.push(voce('Tessera a posto', 'Controlla che ci sia almeno uno spazio libero per il timbro (sono almeno 18).', 'si', ['dpr299_2']));
    if (t === 'piena') voci.push(voce('Spazi finiti: chiedi il rinnovo', 'Vai all\'ufficio elettorale del Comune in cui sei iscritto con la vecchia tessera e un documento: te ne danno una nuova.' + aperto, 'forse', ['dpr299_4', 'faq_tessera']));
    if (t === 'rovinata') voci.push(voce('Tessera rovinata: chiedi il duplicato', 'All\'ufficio elettorale del tuo Comune, con una domanda e consegnando la tessera rovinata.' + aperto, 'forse', ['dpr299_4', 'faq_tessera']));
    if (t === 'persa') voci.push(voce('Tessera persa o rubata: denuncia e duplicato', 'Fai la denuncia a Polizia o Carabinieri, poi chiedi il duplicato all\'ufficio elettorale del tuo Comune allegando la denuncia.' + aperto, 'forse', ['dpr299_4', 'faq_tessera']));
    if (t === 'mai') voci.push(voce('Tessera mai arrivata', 'Il Comune in cui sei iscritto la consegna a casa (chi cambia Comune riceve la nuova tessera dal nuovo Comune). Se non è arrivata, chiedila all\'ufficio elettorale: se nei giorni del voto non riescono a dartela subito, ti danno un attestato del sindaco che vale per quel voto.' + aperto, 'forse', ['dpr299_4', 'dpr299_7', 'faq_tessera']));
    if (t && t !== 'ok' && D) {
      scad('tessera_aperto', 'Ufficio elettorale aperto per rinnovi e duplicati', 'Dalle 9 alle 18 oggi e domani, e poi per tutta la durata del voto. Puoi andarci anche prima, negli orari normali.', prima(D, 2), 'faq_tessera', true);
    }
    blocco('tessera', 'La tessera elettorale', voci, 'Il documento per votare');
  }

  // ---------- il referendum ----------
  if (tipo === 'referendum') {
    const voci = [];
    const r = e.referendum;
    if (!r) serve('referendum', 'Che referendum');
    if (!r || r === 'abrogativo') voci.push(voce('Abrogativo: serve il quorum', 'Decide se cancellare in tutto o in parte una legge. È valido solo se vota più della metà degli aventi diritto; poi conta la maggioranza dei voti validi. Sulla scheda: «Volete che sia abrogata…?». Sì vuol dire cancellare la norma, No tenerla.', 'forse', ['cost_75']));
    if (!r || r === 'costituzionale') voci.push(voce('Costituzionale: niente quorum', 'Decide se entra in vigore una legge che modifica la Costituzione. Non c\'è quorum: vince la maggioranza dei voti validi, qualunque sia il numero dei votanti. Sulla scheda: «Approvate il testo della legge…?». Sì vuol dire confermare la legge, No respingerla.', 'forse', ['cost_138']));
    voci.push(voce('Si vota come alle altre elezioni', 'Stesso seggio, stessa tessera, stesso documento. Valgono anche il voto fuori sede, il voto dall\'estero, a casa e in ospedale.', 'si', ['rinvio_361', 'l180_8_c1']));
    blocco('referendum', 'Il referendum', voci, 'Come funziona');
  }

  // ---------- dove si vota ----------
  const uff = ufficioElettorale(c);
  const comune = c ? `${c.nome} (${c.sigla})` : 'il tuo Comune';
  const DOVE = {
    seggio: ['Al seggio scritto sulla tessera', `Voti nella sezione indicata sulla tessera elettorale (numero e indirizzo), a ${comune}.`],
    rientro: ['In Italia, al seggio del tuo Comune', `Voti nella sezione di ${comune} in cui sei iscritto.`],
    fuori_sede: ['Nella sezione dell\'attestazione', 'Voti nella sezione indicata nell\'attestazione di ammissione del Comune dove abiti temporaneamente.'],
    corrispondenza: ['Per posta, dal Paese in cui ti trovi', 'Ricevi il plico dal consolato e rispedisci la busta con il voto.'],
    consolato: ['Nella sezione del consolato', 'Voti nella sezione istituita dal consolato del Paese dell\'Unione in cui ti trovi.'],
  };
  let [titoloDove, testoDove] = DOVE[modo] || DOVE.seggio;
  if (aCasa) [titoloDove, testoDove] = ['A casa tua', 'Durante le ore di voto il presidente del seggio, con uno scrutatore e il segretario, viene a raccogliere il voto a casa, se la domanda è arrivata al Comune nei termini.'];
  else if (inOspedale) [titoloDove, testoDove] = ['Nel luogo di cura', 'Voti nel seggio dell\'ospedale o con il presidente del seggio che passa nella struttura, se la dichiarazione è arrivata al Comune nei termini.'];
  out.dove = { titolo: titoloDove, testo: testoDove, comune: c, ufficio: uff, a_casa: aCasa, in_ospedale: inOspedale };
  if (out.blocchi.some((b) => b.id === 'fuori_sede') && p.comune_domicilio && p.comune_domicilio.istat && modo === 'fuori_sede') {
    out.dove.domicilio = p.comune_domicilio;
    out.dove.ufficio_domicilio = ufficioElettorale(p.comune_domicilio);
  }
  usa('dpr299_2', 'indicepa');
  if (!c) serve('comune', 'Il Comune in cui sei iscritto');

  // ---------- cosa portare ----------
  if (modo === 'corrispondenza') out.documenti = ['Il plico del consolato con scheda, certificato e tagliando da firmare', 'La busta affrancata già indirizzata al consolato'];
  else {
    out.documenti = ['Un documento di riconoscimento con foto (anche scaduto da non più di tre anni)'];
    if (modo !== 'consolato') out.documenti.push(estero === 'aire' && modo === 'rientro' ? 'La tessera elettorale (la ritiri all\'ufficio elettorale del Comune) e la cartolina-avviso' : 'La tessera elettorale (o l\'attestato sostitutivo del sindaco)');
    if (modo === 'fuori_sede') out.documenti.push('L\'attestazione di ammissione al voto fuori sede');
    if (p.aiuto_cabina === true) out.documenti.push('Se l\'impedimento non è evidente: la tessera con il codice del voto assistito, il certificato dell\'azienda sanitaria o la Carta europea della disabilità con la «A»');
    if (p.barriere === true) out.documenti.push('Per votare in un\'altra sezione senza barriere: certificato dell\'azienda sanitaria o copia autentica della patente speciale');
    usa('faq_documenti');
  }

  // ---------- il verdetto ----------
  const azioni = out.scadenze.filter((s) => s.azione).sort((a, b) => a.data.localeCompare(b.data));
  const prossima = azioni.find((s) => !s.scaduta);
  const mancaEssenziale = out.serve.some((s) => ['cittadinanza', 'eta', 'diciotto', 'tipo'].includes(s.dato));
  out.puoiVotare = mancaEssenziale ? null : true;
  const MODI = {
    seggio: 'Voti al seggio del tuo Comune',
    rientro: 'Voti in Italia, nel tuo Comune',
    fuori_sede: 'Puoi votare dove abiti per studio, lavoro o cure',
    corrispondenza: 'Voti per corrispondenza dall\'estero',
    consolato: 'Voti nella sezione del consolato',
  };
  let titolo = MODI[modo];
  if (aCasa) titolo = 'Puoi votare a casa, con la domanda nei termini';
  else if (inOspedale) titolo = 'Puoi votare nel luogo di cura, con la dichiarazione nei termini';
  else if (cittadinanza === 'ue' && p.ue_iscritto !== true) titolo = 'Puoi votare, se ti iscrivi nella lista aggiunta';
  const scadute = azioni.filter((s) => s.scaduta);
  let tono = mancaEssenziale ? 'neutro' : prossima || !scadute.length ? 'si' : 'forse';
  let testo = prossima
    ? `Prossima scadenza, ${lungo(prossima.data)}${prossima.giorniMancanti === 0 ? ' (oggi)' : ` (tra ${prossima.giorniMancanti} giorni)`}: ${prossima.titolo.charAt(0).toLowerCase()}${prossima.titolo.slice(1)}.`
    : scadute.length ? `Il termine per ${scadute[scadute.length - 1].titolo.replace(/^Ultimo giorno (per|perché) /i, '').toLowerCase()} è passato (${breve(scadute[scadute.length - 1].data)}).` : D ? `Il voto è ${lungo(D)}${out.elezione.origine_data === 'ufficiale' ? ' (data ufficiale)' : ''}. Porta i documenti qui sotto.` : 'Scrivi la data del voto per calcolare le scadenze.';
  if (mancaEssenziale) { titolo = 'Mancano alcune risposte'; testo = `Per dirti come voti mi serve: ${out.serve.filter((s) => ['cittadinanza', 'eta', 'diciotto', 'tipo'].includes(s.dato)).map((s) => s.titolo.toLowerCase()).join(', ')}.`; }
  out.verdetto = { tono, titolo, testo };
  out.avvertenze.push(...AVVERTENZE.slice(0, 2));
  return chiudi();
}

function collegamenti(tipo, c) {
  const l = [{ strumento: 'eletti', ancora: c ? `#istat=${c.istat}` : '', titolo: 'Chi ti rappresenta', testo: 'Chi è in carica nel tuo Comune, in Regione e in Parlamento, e quando scade il consiglio comunale.' }];
  if (tipo === 'referendum') l.push({ strumento: 'raccolte-firme', ancora: '', titolo: 'Raccolte firme in corso', testo: 'I referendum e le proposte di legge per cui si stanno raccogliendo le firme online.' });
  return l;
}

/** L'esito in testo semplice (per l'assistente AI, il server MCP e la copia negli appunti). */
export function testo(esito) {
  if (!esito || !esito.verdetto) return '';
  const r = [];
  const el = esito.elezione || {};
  if (el.etichetta) r.push(`${el.etichetta}${el.data ? `, ${lungo(el.data)}${el.origine_data === 'ufficiale' ? ' (data ufficiale)' : ''}` : ''}`);
  r.push(`${esito.verdetto.titolo}. ${esito.verdetto.testo}`);
  if (esito.dove) {
    r.push(`\nDove: ${esito.dove.titolo}. ${esito.dove.testo}`);
    if (esito.dove.ufficio) r.push(`Ufficio: ${esito.dove.ufficio.nome}, PEC ${esito.dove.ufficio.pec}`);
    if (esito.dove.ufficio_domicilio) r.push(`Domanda di voto fuori sede: ${esito.dove.ufficio_domicilio.nome} (${esito.dove.domicilio.nome}), PEC ${esito.dove.ufficio_domicilio.pec}`);
  }
  if (esito.scadenze?.length) {
    r.push('\nScadenze:');
    for (const s of esito.scadenze) r.push(`- ${breve(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`);
  }
  for (const b of esito.blocchi || []) {
    r.push(`\n${b.titolo}:`);
    for (const v of b.voci) r.push(`- ${v.titolo}. ${v.testo}`);
  }
  if (esito.documenti?.length) r.push(`\nDa portare: ${esito.documenti.join('; ')}.`);
  if (esito.serve?.length) r.push(`\nServe un dato: ${esito.serve.map((s) => s.titolo.toLowerCase()).join(', ')}.`);
  if (esito.avvertenze?.length) r.push(`\nAttenzione: ${esito.avvertenze.join(' ')}`);
  if (esito.fonti?.length) r.push(`\nFonti (verificate il ${breve(VERIFICATO)}): ${esito.fonti.map((f) => `${f.titolo} ${f.url}`).join('; ')}`);
  return r.join('\n');
}
