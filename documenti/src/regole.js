// Regole di «Carta d'identità, passaporto e patente»: quando scadono, da quando si rinnovano,
// quanto costano, cosa portare, cosa fare se li perdi o te li rubano e come viaggia un minore.
// Ogni cifra e ogni termine vengono da documenti/dati/fonti.json (verificato il 13/12/2026 su
// Normattiva, cartaidentita.interno.gov.it, poliziadistato.it e mit.gov.it): qui non c'è nessuna
// regola senza la sua fonte. Niente DOM: le stesse funzioni servono ai test e al server MCP.

import DATI from './dati/fonti.js';
import { data, iso, oggi as oggiDi, aggiungiGiorni, giorniTra } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
export const AVVERTENZE = DATI.avvertenze;
export const IMPORTI = DATI.importi;
export const LINK = DATI.link;
const R = DATI.regole;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));

export const REGIONI = {
  '01': 'Piemonte', '02': "Valle d'Aosta", '03': 'Lombardia', '04': 'Trentino-Alto Adige', '05': 'Veneto',
  '06': 'Friuli Venezia Giulia', '07': 'Liguria', '08': 'Emilia-Romagna', '09': 'Toscana', 10: 'Umbria',
  11: 'Marche', 12: 'Lazio', 13: 'Abruzzo', 14: 'Molise', 15: 'Campania', 16: 'Puglia', 17: 'Basilicata',
  18: 'Calabria', 19: 'Sicilia', 20: 'Sardegna',
};
/** Regioni e province con tariffe di motorizzazione proprie (pagina MIT node/2983). */
const TARIFFE_SPECIALI = new Set(['02', '04', '06', '19']);

export const CATEGORIE = {
  ab: 'AM, A1, A2, A, B1, B o BE (moto e auto)',
  c: 'C1, C1E, C o CE (camion)',
  d: 'D1, D1E, D o DE (autobus)',
  speciale: 'Patente speciale AM, A, B (per persone con disabilità)',
};

/** Date chiave. */
export const FINE_CARTA_ESPATRIO = R.ue_1208_5.data; // 3 agosto 2026
export const FINE_CARTA_ITALIA = R.dl108_11_c2.data; // 31 gennaio 2027
export const FINE_PROVVISORIO = R.dl108_11_c3.data; // 31 dicembre 2027
const CIE_NUOVO_MODELLO = '2016-07-04'; // CIE di terza generazione (sito del Ministero, «Cos'è la carta»)
const COMPLEANNO_PATENTE = '2012-09-17'; // allineamento al compleanno delle patenti (pagina MIT Rinnovo patente)
const GIORNI_RINNOVO_CIE = R.cie_rinnovo.giorni; // 180
const MESI_RINNOVO_PATENTE = R.mit_quattro_mesi.mesi; // 4

// ---------- date ----------

const breve = (s) => (s ? data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
export { breve as dataBreve };
const bisestile = (a) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
/** Lo stesso giorno n anni dopo (o prima); il 29 febbraio diventa 28 negli anni non bisestili. */
export function piuAnni(s, n) {
  const d = data(s);
  if (!d) return null;
  const a = d.getUTCFullYear() + n, m = d.getUTCMonth(), g = d.getUTCDate();
  return iso(new Date(Date.UTC(a, m, m === 1 && g === 29 && !bisestile(a) ? 28 : g, 12)));
}
/** Lo stesso giorno n mesi dopo (o prima), fermandosi all'ultimo giorno del mese. */
export function piuMesi(s, n) {
  const d = data(s);
  if (!d) return null;
  const g = d.getUTCDate();
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1, 12));
  const ultimo = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0, 12)).getUTCDate();
  x.setUTCDate(Math.min(g, ultimo));
  return iso(x);
}
const piuGiorni = (s, n) => (data(s) ? iso(aggiungiGiorni(data(s), n)) : null);
/** Gli anni compiuti alla data d. */
export function etaAl(nascita, d) {
  const n = data(nascita), x = data(d);
  if (!n || !x) return null;
  let e = x.getUTCFullYear() - n.getUTCFullYear();
  if (x.getUTCMonth() < n.getUTCMonth() || (x.getUTCMonth() === n.getUTCMonth() && x.getUTCDate() < n.getUTCDate())) e -= 1;
  return e;
}
/** Il primo compleanno uguale o successivo alla data d (il 29 febbraio, negli anni non bisestili, è il 28). */
export function compleannoDa(nascita, d) {
  const n = data(nascita), x = data(d);
  if (!n || !x) return null;
  for (let a = x.getUTCFullYear(); a <= x.getUTCFullYear() + 1; a++) {
    const c = piuAnni(nascita, a - n.getUTCFullYear());
    if (c >= iso(x)) return c;
  }
  return null;
}
const valida = (s) => Boolean(s && data(s) && /^\d{4}-\d{2}-\d{2}$/.test(s));

// ---------- le regole di durata ----------

/** Anni di validità della carta d'identità (TULPS art. 3; sito del Ministero) per l'età alla richiesta. */
export const anniCie = (eta) => (eta < 3 ? 3 : eta < 18 ? 5 : 9);

/**
 * Scadenza della carta d'identità elettronica (modello dal 4/7/2016) dalla data di rilascio e dalla data di nascita:
 * minori, primo compleanno dopo 3 o 5 anni; maggiorenni, primo compleanno dopo 9 anni (limite europeo dei 10 anni).
 */
export function scadenzaCie(rilascio, nascita) {
  if (!valida(rilascio) || !valida(nascita)) return null;
  const eta = etaAl(nascita, rilascio);
  if (eta === null || eta < 0) return null;
  return compleannoDa(nascita, piuAnni(rilascio, anniCie(eta)));
}

/** Anni di validità del passaporto (legge 1185/1967, art. 17). */
export const anniPassaporto = (eta) => (eta < 3 ? 3 : eta < 18 ? 5 : 10);

/** Anni di validità della patente rinnovata o rilasciata a quell'età (Codice della strada, art. 126, commi 2-6). */
export function anniPatente(cat, eta) {
  if (eta === null || eta === undefined || !CATEGORIE[cat]) return null;
  if (eta >= 80) return 2;
  if (cat === 'ab') return eta >= 70 ? 3 : eta >= 50 ? 5 : 10;
  if (cat === 'speciale') return eta >= 70 ? 3 : 5;
  if (cat === 'c') return eta >= 65 ? 2 : 5;
  return eta >= 70 ? 3 : 5; // d
}
const fontiPatente = (cat, eta) => [{ ab: 'cds_126_c2', c: 'cds_126_c3', d: 'cds_126_c4', speciale: 'cds_126_c5' }[cat], ...(eta >= 80 ? ['cds_126_c6'] : [])];
/** La patente segue la regola del compleanno? (pagina MIT: solo A e B, non in Commissione medica locale né dal diabetologo). */
export const patenteAlCompleanno = (cat, cml) => cat === 'ab' && !cml;

// ---------- i Comuni ----------

export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Da una riga di documenti/dati/comuni.json all'oggetto Comune. */
export function comuneDaRiga(r) {
  if (!r) return null;
  const [istat, nome, sigla, regione, pec, sito, pec_ufficio, ufficio] = r;
  return { istat, nome, sigla, regione, pec: pec || '', sito: sito || '', pec_ufficio: pec_ufficio || '', ufficio: ufficio || '' };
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

/** Dove si fanno i documenti per quel Comune: ufficio anagrafe, Agenda CIE, Agenda passaporto. */
export function sportelli(c) {
  const out = {
    agenda_cie: LINK.agenda_cie, agenda_passaporto: LINK.agenda_passaporto, medici: LINK.medici_patente,
    comune: null, tariffe_speciali: null,
  };
  if (c && c.istat) {
    out.comune = {
      nome: c.nome, sigla: c.sigla, sito: c.sito || '',
      ufficio: c.pec_ufficio ? { nome: c.ufficio || 'Servizi demografici', pec: c.pec_ufficio } : c.pec ? { nome: `Protocollo del Comune di ${c.nome}`, pec: c.pec } : null,
    };
    if (TARIFFE_SPECIALI.has(String(c.regione).padStart(2, '0'))) out.tariffe_speciali = { regione: REGIONI[String(c.regione).padStart(2, '0')] || '', ...LINK.tariffe_speciali };
  }
  return out;
}

// ---------- il calcolo ----------

const eur = (n) => `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} €`;
const numeroOk = (x) => x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x));
const NOMI = { ci: "Carta d'identità", passaporto: 'Passaporto', patente: 'Patente' };

/**
 * Scadenze, rinnovi, costi e passi per carta d'identità, passaporto e patente.
 * @param {object} p risposte (tutte facoltative):
 *   per_chi: 'me' | 'figlio';  nascita: 'AAAA-MM-GG' (resta nel browser) oppure eta: numero
 *   comune: { istat, nome, sigla, regione, pec, sito, pec_ufficio, ufficio };  diritti_comune: euro (se li conosci)
 *   ci_tipo: 'cie' | 'cartacea' | 'nessuna';  ci_scadenza, ci_rilascio: 'AAAA-MM-GG';  ci_espatrio: true | false | 'non_so'
 *   pass_ha: true | false;  pass_scadenza, pass_rilascio
 *   pat_cat: 'ab' | 'c' | 'd' | 'speciale' | 'nessuna';  pat_scadenza, pat_rilascio;  pat_cml: true | false
 *   perso: 'nessuno' | 'ci' | 'passaporto' | 'patente' | 'tutti';  perso_dove: 'italia' | 'estero'
 *   viaggio: 'no' | 'ue' | 'extra';  partenza: 'AAAA-MM-GG'
 *   con_chi: 'genitore' | 'altri' | 'compagnia' | 'solo';  assenso: 'entrambi' | 'uno_assente' | 'contrario'
 * @param {{oggi?: string}} opz
 */
export function valutaDocumenti(p = {}, opz = {}) {
  const r = p || {};
  const oggiD = oggiDi(opz.oggi);
  const oggi = iso(oggiD);
  const usate = new Set();
  const usa = (...ids) => { for (const id of ids.flat().filter(Boolean)) { if (!R[id]) throw new Error(`Fonte mancante: ${id}`); usate.add(id); } };
  const out = {
    oggi, eta: null, etaStimata: false, minore: null,
    verdetto: null, documenti: [], scadenze: [], blocchi: [], serve: [], lettere: [],
    sportelli: sportelli(r.comune), avvertenze: [], fonti: [],
  };
  const serve = (dato, titolo) => { if (!out.serve.some((s) => s.dato === dato)) out.serve.push({ dato, titolo }); };
  const voce = (titolo, testo, esito, fonti = []) => { usa(fonti); return { titolo, testo, esito, fonti }; };
  const scad = (id, titolo, testo, d, fonte, tipo = 'scadenza') => {
    if (!d) return;
    usa(fonte);
    const g = giorniTra(oggiD, data(d));
    out.scadenze.push({ id, titolo, testo, data: d, giorniMancanti: g, scaduta: g < 0, tipo, fonte: FONTI[fonte] });
  };

  // ---------- età ----------
  const nascita = valida(r.nascita) && r.nascita <= oggi ? r.nascita : null;
  if (nascita) out.eta = etaAl(nascita, oggi);
  else if (numeroOk(r.eta) && Number(r.eta) >= 0 && Number(r.eta) < 120) { out.eta = Math.floor(Number(r.eta)); out.etaStimata = true; }
  out.minore = out.eta === null ? null : out.eta < 18;
  /** L'età a una data: esatta con la data di nascita, stimata con la sola età. */
  const etaA = (d) => (nascita ? etaAl(nascita, d) : out.eta === null ? null : out.eta + Math.floor(giorniTra(oggiD, data(d)) / 365.25));
  const chi = r.per_chi === 'figlio' ? 'tuo figlio o tua figlia' : 'te';

  // ---------- carta d'identità ----------
  const ci = { id: 'ci', nome: NOMI.ci, tipo: r.ci_tipo || null, stato: 'dato', scadenza: null, stimata: false, rinnovoDal: null, voci: [], costi: [], totale: null, portare: [] };
  if (!r.ci_tipo) serve('ci_tipo', "Che carta d'identità hai");
  else if (r.ci_tipo === 'cartacea') {
    ci.stato = 'non_valido';
    if (valida(r.ci_scadenza)) ci.scadenza = r.ci_scadenza;
    const scaduta = ci.scadenza && ci.scadenza < oggi;
    ci.voci.push(voce('Non vale più per viaggiare all\'estero',
      `Dal ${breve(FINE_CARTA_ESPATRIO)} la carta d'identità di carta non vale più per l'espatrio, anche se la data di scadenza non è passata: non ha la zona a lettura ottica chiesta dalle regole europee.`,
      oggi >= FINE_CARTA_ESPATRIO ? 'no' : 'forse', ['ue_1208_5']));
    if (scaduta) ci.voci.push(voce('È anche scaduta', `La data stampata (${breve(ci.scadenza)}) è passata: non vale più per nessun uso.`, 'no', ['tulps_3']));
    else if (oggi <= FINE_CARTA_ITALIA) {
      ci.voci.push(voce(`In Italia vale solo per alcune cose, fino al ${breve(FINE_CARTA_ITALIA)}`,
        'Se non è scaduta puoi ancora usarla per cure e prestazioni sanitarie, pensione e previdenza, assicurazioni, uffici pubblici e servizi pubblici, posta e atti giudiziari, prelievi e versamenti in banca o alla posta. Per altri usi chiedono già la carta elettronica.',
        'forse', ['dl108_11_c2']));
      scad('carta_italia', "Ultimo giorno per usare in Italia la carta d'identità di carta", 'Dopo questa data la carta di carta non si può più usare neanche per sanità, pensione, banca e posta. Chiedi prima la carta elettronica.', FINE_CARTA_ITALIA, 'dl108_11_c2');
    } else {
      ci.voci.push(voce('In Italia non si può più usare', `L'uso limitato in Italia era consentito fino al ${breve(FINE_CARTA_ITALIA)}.`, 'no', ['dl108_11_c2']));
    }
    ci.voci.push(voce('Per i contratti firmati entro il 3 agosto 2026 resta valida', 'Se ti sei identificato con questa carta in un contratto firmato entro il 3 agosto 2026, per quel contratto vale fino alla scadenza stampata: non devi aggiornare i documenti.', 'si', ['dl108_11_c1']));
    ci.voci.push(voce('Chiedi la carta elettronica quando vuoi', 'Con la carta di carta puoi chiedere la carta elettronica in qualsiasi momento, senza aspettare la scadenza. Arriva entro 6 giorni lavorativi dalla richiesta.', 'si', ['cie_rinnovo']));
    if (oggi <= FINE_PROVVISORIO) ci.voci.push(voce('Se devi partire subito', `Fino al ${breve(FINE_PROVVISORIO)}, nei casi urgenti, il sindaco può darti un documento provvisorio valido al massimo sei mesi, in attesa della carta elettronica. Vale per l'espatrio, ma alcuni Stati possono non accettarlo.`, 'forse', ['dl108_11_c3']));
    ci.rinnovoDal = oggi;
  } else if (r.ci_tipo === 'cie') {
    if (valida(r.ci_scadenza)) ci.scadenza = r.ci_scadenza;
    else if (valida(r.ci_rilascio)) {
      if (r.ci_rilascio < CIE_NUOVO_MODELLO) serve('ci_scadenza', 'La data di scadenza stampata sulla carta (le carte elettroniche rilasciate prima del 4 luglio 2016 seguivano altre regole)');
      else if (!nascita) {
        serve('nascita', 'La data di nascita (la carta scade al compleanno)');
        const e = etaA(r.ci_rilascio);
        if (e !== null && e >= 0) {
          // senza il compleanno: la scadenza cade nell'anno che segue i 3, 5 o 9 anni dalla richiesta
          const da = piuAnni(r.ci_rilascio, anniCie(e)), a = piuGiorni(piuAnni(r.ci_rilascio, anniCie(e) + 1), -1);
          ci.finestra = { da, a };
          ci.voci.push(voce('Scade al tuo compleanno', `Con la carta fatta il ${breve(r.ci_rilascio)}, la scadenza è il giorno del tuo compleanno tra il ${breve(da)} e il ${breve(a)}. La data esatta è stampata sulla carta; dal compleanno calcolo anche quando puoi rinnovarla (180 giorni prima).`, 'forse', ['cie_validita', 'cie_rinnovo']));
        }
      }
      else { ci.scadenza = scadenzaCie(r.ci_rilascio, nascita); ci.stimata = true; usa('cie_validita', 'dl5_7'); }
    } else {
      serve('ci_scadenza', 'La data di scadenza della carta d\'identità');
      ci.voci.push(voce('Si rinnova da 180 giorni prima della scadenza', `La carta elettronica si chiede al Comune di residenza o di dimora da 180 giorni prima della scadenza, o subito se è scaduta, persa o rovinata. Costa ${eur(IMPORTI.cie_corrispettivo)} più i diritti del Comune e arriva entro 6 giorni lavorativi.`, 'forse', ['cie_rinnovo', 'cie_costo']));
    }
    if (ci.scadenza) {
      ci.rinnovoDal = piuGiorni(ci.scadenza, -GIORNI_RINNOVO_CIE);
      const g = giorniTra(oggiD, data(ci.scadenza));
      ci.stato = g < 0 ? 'scaduto' : oggi >= ci.rinnovoDal ? 'in_scadenza' : 'valido';
      const stima = ci.stimata ? ' (calcolata dalla data di rilascio: conta quella stampata sulla carta)' : '';
      if (ci.stato === 'scaduto') ci.voci.push(voce('È scaduta', `È scaduta il ${breve(ci.scadenza)}${stima}. Chiedi subito la nuova carta al Comune: arriva entro 6 giorni lavorativi dalla richiesta.`, 'no', ['cie_rinnovo']));
      else if (ci.stato === 'in_scadenza') ci.voci.push(voce('Puoi già rinnovarla', `Scade il ${breve(ci.scadenza)}${stima}. Dal ${breve(ci.rinnovoDal)} puoi chiedere la nuova carta: prenota adesso, gli appuntamenti possono essere lontani.`, 'forse', ['cie_rinnovo']));
      else ci.voci.push(voce('È valida', `Scade il ${breve(ci.scadenza)}${stima}. Potrai rinnovarla dal ${breve(ci.rinnovoDal)}, 180 giorni prima.`, 'si', ['cie_rinnovo']));
      if (ci.stimata) ci.voci.push(voce('Come si conta la scadenza', 'Ai minori di 3 anni la carta dura fino al primo compleanno dopo 3 anni, tra 3 e 18 anni fino al primo compleanno dopo 5 anni; ai maggiorenni fino al primo compleanno dopo 9 anni (il limite europeo è 10 anni).', 'si', ['cie_validita', 'tulps_3', 'dl5_7']));
      if (ci.stato !== 'scaduto') scad('ci_scadenza', "Scade la carta d'identità", 'Dopo questa data la carta non vale più. Prenota il rinnovo su Agenda CIE o in Comune.', ci.scadenza, 'cie_validita');
      if (ci.rinnovoDal >= oggi) scad('ci_rinnovo', "Da oggi puoi rinnovare la carta d'identità", 'Si apre la finestra di 180 giorni prima della scadenza: prenota l\'appuntamento in Comune.', ci.rinnovoDal, 'cie_rinnovo', 'rinnovo');
    }
    if (r.ci_espatrio === false) ci.voci.push(voce('Non è valida per l\'espatrio', 'Sulla carta c\'è scritto «non valida per l\'espatrio»: per uscire dall\'Italia serve un altro documento, di solito il passaporto.', 'no', ['tulps_3']));
  } else if (r.ci_tipo === 'nessuna') {
    ci.stato = 'nessuno';
    ci.voci.push(voce('Puoi chiederla quando vuoi', 'La carta d\'identità elettronica si chiede al Comune di residenza o di dimora. Per la prima carta porti un altro documento valido, oppure vai con due testimoni.', 'forse', ['tulps_3', 'cie_documenti']));
  }
  if (r.ci_tipo) {
    usa('cie_costo');
    ci.costi.push({ voce: 'Corrispettivo allo Stato', euro: IMPORTI.cie_corrispettivo, fonte: FONTI.cie_costo.titolo });
    if (numeroOk(r.diritti_comune)) ci.costi.push({ voce: 'Diritti fissi e di segreteria del Comune', euro: Number(r.diritti_comune), fonte: 'Importo indicato da te' });
    else ci.costi.push({ voce: 'Diritti fissi e di segreteria del Comune, se previsti', euro: null, fonte: 'Li decide il Comune: chiedi l\'importo all\'anagrafe' });
    ci.totale = numeroOk(r.diritti_comune) ? IMPORTI.cie_corrispettivo + Number(r.diritti_comune) : null;
    usa('cie_documenti');
    ci.portare = [
      'una fototessera recente, formato passaporto (non serve se l\'hai caricata su Agenda CIE)',
      'il codice fiscale o la tessera sanitaria',
      r.ci_tipo === 'nessuna' ? 'un altro documento d\'identità valido; se non ce l\'hai, due testimoni' : 'la vecchia carta d\'identità (o la denuncia, se l\'hai persa o te l\'hanno rubata)',
      'la ricevuta del pagamento, se hai già pagato',
    ];
    if (out.minore) { usa('cie_minori'); ci.portare.push('per la carta valida per l\'espatrio di un minore: entrambi i genitori allo sportello (o la dichiarazione di assenso di chi non c\'è)'); }
  }
  out.documenti.push(ci);

  // ---------- passaporto ----------
  const pa = { id: 'passaporto', nome: NOMI.passaporto, stato: 'dato', scadenza: null, stimata: false, rinnovoDal: null, voci: [], costi: [], totale: null, portare: [] };
  if (r.pass_ha === undefined || r.pass_ha === null) serve('pass_ha', 'Se hai il passaporto');
  else if (r.pass_ha === false) {
    pa.stato = 'nessuno';
    pa.voci.push(voce('Serve per i Paesi fuori dall\'Unione europea', 'Per andare fuori dall\'Unione europea di solito serve il passaporto; alcuni Paesi accettano la carta d\'identità. Si chiede in Questura con appuntamento sull\'Agenda passaporto.', 'forse', ['pol_passaporto', 'cie_viaggiare']));
  } else {
    if (valida(r.pass_scadenza)) pa.scadenza = r.pass_scadenza;
    else if (valida(r.pass_rilascio)) {
      const e = etaA(r.pass_rilascio);
      if (e === null) serve('nascita', 'La data di nascita o l\'età (la durata del passaporto dipende dall\'età al rilascio)');
      else { pa.scadenza = piuAnni(r.pass_rilascio, anniPassaporto(e)); pa.stimata = true; usa('l1185_17'); }
    } else serve('pass_scadenza', 'La data di scadenza del passaporto');
    if (pa.scadenza) {
      const g = giorniTra(oggiD, data(pa.scadenza));
      pa.stato = g < 0 ? 'scaduto' : g <= 180 ? 'in_scadenza' : 'valido';
      pa.rinnovoDal = oggi;
      const stima = pa.stimata ? ' (circa: conta la data stampata sul passaporto)' : '';
      if (pa.stato === 'scaduto') pa.voci.push(voce('È scaduto', `È scaduto il ${breve(pa.scadenza)}${stima}. Per viaggiare ne serve uno nuovo: porta il vecchio in Questura, viene annullato.`, 'no', ['pol_passaporto']));
      else if (pa.stato === 'in_scadenza') pa.voci.push(voce('Scade tra meno di sei mesi', `Scade il ${breve(pa.scadenza)}${stima}. Alcuni Paesi chiedono che il passaporto valga ancora per qualche mese dopo il viaggio: controlla su Viaggiare sicuri. Puoi chiederne uno nuovo quando vuoi.`, 'forse', ['pol_passaporto']));
      else pa.voci.push(voce('È valido', `Scade il ${breve(pa.scadenza)}${stima}. Per il passaporto non c'è una finestra di rinnovo: puoi chiederne uno nuovo quando vuoi.`, 'si', ['l1185_17']));
      if (pa.stato !== 'scaduto') {
        scad('pass_scadenza', 'Scade il passaporto', 'Dopo questa data il passaporto non vale più. Prenota il nuovo sull\'Agenda passaporto.', pa.scadenza, 'l1185_17');
        const avviso = piuMesi(pa.scadenza, -6);
        if (avviso > oggi) scad('pass_sei_mesi', 'Al passaporto restano sei mesi', 'Alcuni Paesi chiedono qualche mese di validità residua: se hai viaggi in programma, valuta il rinnovo.', avviso, 'pol_passaporto', 'rinnovo');
      }
    }
  }
  if (r.pass_ha !== undefined && r.pass_ha !== null) {
    usa('l1185_18', 'pol_passaporto');
    pa.costi = [
      { voce: 'Contributo amministrativo (contrassegno da comprare in tabaccheria)', euro: IMPORTI.passaporto_contributo, fonte: FONTI.l1185_18.titolo },
      { voce: 'Costo del libretto (PagoPA o Poste)', euro: IMPORTI.passaporto_libretto, fonte: FONTI.pol_passaporto.titolo },
    ];
    pa.totale = IMPORTI.passaporto_contributo + IMPORTI.passaporto_libretto;
    pa.portare = [
      'la ricevuta dell\'appuntamento e il modulo arrivati per email (o il modulo stampato dal sito della Polizia)',
      'un documento di riconoscimento valido e una sua fotocopia',
      'una foto recente a colori, 35×45 mm, sfondo bianco (norme ICAO)',
      `la ricevuta del pagamento di ${eur(IMPORTI.passaporto_libretto)}`,
      `il contrassegno da ${eur(IMPORTI.passaporto_contributo)}`,
      'il vecchio passaporto, anche se scaduto (o la denuncia, se l\'hai perso o te l\'hanno rubato)',
    ];
    if (out.minore) { usa('pol_minori'); pa.portare.push('per un minore: il minore presente, le copie dei documenti di entrambi i genitori e il loro assenso (o la dichiarazione di assenso di chi non c\'è)'); }
  }
  out.documenti.push(pa);

  // ---------- patente ----------
  const pt = { id: 'patente', nome: NOMI.patente, cat: r.pat_cat || null, stato: 'dato', scadenza: null, stimata: false, rinnovoDal: null, nuovaScadenza: null, anniNuovi: null, voci: [], costi: [], totale: null, portare: [] };
  const cat = CATEGORIE[r.pat_cat] ? r.pat_cat : null;
  if (!r.pat_cat) serve('pat_cat', 'Se hai la patente e di che categoria');
  else if (r.pat_cat === 'nessuna') pt.stato = 'nessuno';
  else if (out.minore === true && cat !== 'ab') pt.stato = 'nessuno';
  else {
    const cml = r.pat_cml === true || cat === 'speciale' || (cat === 'c' && (etaA(oggi) ?? 0) >= 65);
    const compleanno = patenteAlCompleanno(cat, cml);
    if (valida(r.pat_scadenza)) pt.scadenza = r.pat_scadenza;
    else if (valida(r.pat_rilascio)) {
      const e = etaA(r.pat_rilascio);
      if (e === null) serve('nascita', 'La data di nascita o l\'età (la durata della patente dipende dall\'età)');
      else {
        const base = piuAnni(r.pat_rilascio, anniPatente(cat, e));
        pt.scadenza = compleanno && nascita && r.pat_rilascio >= COMPLEANNO_PATENTE ? compleannoDa(nascita, base) : base;
        pt.stimata = true;
        usa(fontiPatente(cat, e), compleanno ? 'mit_compleanno' : null);
      }
    } else serve('pat_scadenza', 'La data di scadenza della patente (campo 4b)');
    if (pt.scadenza) {
      const g = giorniTra(oggiD, data(pt.scadenza));
      pt.rinnovoDal = piuMesi(pt.scadenza, -MESI_RINNOVO_PATENTE);
      pt.stato = g < 0 ? 'scaduto' : oggi >= pt.rinnovoDal ? 'in_scadenza' : 'valido';
      const stima = pt.stimata ? ' (calcolata dalla data di rilascio: conta quella stampata nel campo 4b)' : '';
      // la nuova durata dipende dall'età alla visita: si conta il giorno prima della scadenza (rinnovo in tempo)
      const visita = pt.stato === 'scaduto' ? oggi : piuGiorni(pt.scadenza, -1);
      const eVisita = etaA(visita);
      pt.anniNuovi = anniPatente(cat, eVisita);
      if (pt.anniNuovi) {
        usa(fontiPatente(cat, eVisita));
        pt.nuovaScadenza = compleanno ? piuAnni(pt.scadenza, pt.anniNuovi) : null;
      }
      usa('mit_quattro_mesi');
      if (pt.stato === 'scaduto') {
        const anniScaduta = giorniTra(data(pt.scadenza), oggiD) / 365.25;
        pt.voci.push(voce('È scaduta: non puoi guidare', `È scaduta il ${breve(pt.scadenza)}${stima}. Chi guida con la patente scaduta paga da ${IMPORTI.patente_multa_min} a ${IMPORTI.patente_multa_max} euro e gli ritirano la patente.`, 'no', ['cds_126_c11']));
        if (anniScaduta > 5) pt.voci.push(voce('Scaduta da più di cinque anni: serve anche la prova di guida', 'Oltre alla visita medica devi rifare una prova pratica di guida. La pratica si fa alla Motorizzazione civile.', 'no', ['cds_126_c8ter', 'mit_quattro_mesi']));
        else if (anniScaduta > 3) pt.voci.push(voce('Scaduta da più di tre anni: si rinnova alla Motorizzazione', 'Dopo la visita medica la pratica non si chiude dal medico: va completata all\'Ufficio della Motorizzazione civile.', 'forse', ['mit_quattro_mesi']));
        else pt.voci.push(voce('Puoi rinnovarla con la visita medica', 'Prenota la visita da un medico abilitato. Se la patente scade al compleanno, la nuova durata si conta comunque dalla vecchia scadenza: i giorni passati sono persi.', 'forse', ['mit_rinnovo', compleanno ? 'mit_compleanno' : null]));
      } else if (pt.stato === 'in_scadenza') {
        pt.voci.push(voce('Puoi già rinnovarla', `Scade il ${breve(pt.scadenza)}${stima}. Dal ${breve(pt.rinnovoDal)} puoi fare la visita medica per il rinnovo: prenotala prima della scadenza.`, 'forse', ['mit_rinnovo', 'mit_quattro_mesi']));
      } else {
        pt.voci.push(voce('È valida', `Scade il ${breve(pt.scadenza)}${stima}. Potrai fare la visita per il rinnovo dal ${breve(pt.rinnovoDal)}, quattro mesi prima. Prima di allora serve un duplicato, che costa di più.`, 'si', ['mit_quattro_mesi']));
      }
      if (pt.anniNuovi) {
        const quanto = pt.anniNuovi === 1 ? 'un anno' : `${pt.anniNuovi} anni`;
        const testo = compleanno
          ? `Con il rinnovo la patente varrà ${quanto}${pt.nuovaScadenza ? `: fino al ${breve(pt.nuovaScadenza)}, perché la nuova durata si conta dalla vecchia scadenza` : ''}.`
          : `Con il rinnovo la patente varrà ${quanto} dalla visita, salvo una durata più corta decisa dalla Commissione medica.`;
        pt.voci.push(voce(`Il prossimo rinnovo: ${quanto}`, `${testo} Conta l'età il giorno della visita${out.etaStimata || !nascita ? ': con la sola età il calcolo è indicativo' : ''}.`, 'si', [...fontiPatente(cat, eVisita), compleanno ? 'mit_compleanno' : 'mit_cml']));
      }
      if (cat === 'c' && eVisita >= 63 && eVisita < 65) pt.voci.push(voce('Dai 65 anni rinnovo in Commissione medica', 'Dopo i 65 anni la patente C vale due anni e la visita si fa in Commissione medica locale. A 65 anni le patenti C e CE abilitano ad autotreni e autoarticolati solo fino a 20 tonnellate.', 'forse', ['cds_126_c3', 'mit_cml']));
      if (cat === 'd' && eVisita >= 58 && eVisita < 60) pt.voci.push(voce('A 60 anni cambia cosa puoi guidare', 'Dai 60 anni le patenti D1 e D abilitano solo ai veicoli della patente B (D1E e DE a quelli della BE), salvo l\'attestato annuale.', 'forse', ['cds_126_c4']));
      if (cml) pt.voci.push(voce('Rinnovo in Commissione medica locale', 'Se non riesci ad avere la visita prima della scadenza, la Commissione può darti, una sola volta, un permesso provvisorio di guida fino alla fine del rinnovo.', 'forse', ['cds_126_c8bis', 'mit_cml']));
      if (pt.stato !== 'scaduto') scad('pat_scadenza', 'Scade la patente', 'Dopo questa data non puoi guidare finché non la rinnovi con la visita medica.', pt.scadenza, cat === 'ab' ? 'cds_126_c2' : fontiPatente(cat, eVisita)[0]);
      if (pt.rinnovoDal >= oggi) scad('pat_rinnovo', 'Da oggi puoi fare la visita per rinnovare la patente', 'Si aprono i quattro mesi prima della scadenza: prenota la visita da un medico abilitato.', pt.rinnovoDal, 'mit_quattro_mesi', 'rinnovo');
    }
    usa('mit_rinnovo');
    pt.costi = [
      { voce: 'Diritti di motorizzazione (PagoPA, tariffa N004)', euro: IMPORTI.patente_rinnovo_diritti, fonte: FONTI.mit_rinnovo.titolo },
      { voce: 'Imposta di bollo (nella stessa tariffa N004)', euro: IMPORTI.patente_rinnovo_bollo, fonte: FONTI.mit_rinnovo.titolo },
      { voce: cml ? 'Visita in Commissione medica locale' : 'Visita medica', euro: null, fonte: 'Il costo lo decide la struttura medica' },
      { voce: 'Spedizione della patente nuova (posta assicurata, al postino)', euro: null, fonte: 'Tariffa di Poste, indicata sul Portale dell\'automobilista' },
    ];
    pt.totale = IMPORTI.patente_rinnovo_diritti + IMPORTI.patente_rinnovo_bollo;
    pt.portare = [
      'una foto recente formato tessera',
      `la ricevuta PagoPA della tariffa N004 (${eur(pt.totale)})`,
      'la ricevuta del pagamento della visita',
      'la patente e un documento d\'identità valido',
    ];
    if (out.sportelli.tariffe_speciali) out.avvertenze.push(`${out.sportelli.tariffe_speciali.regione} ha tariffe di motorizzazione proprie: controlla gli importi sulla pagina del Ministero prima di pagare.`);
  }
  out.documenti.push(pt);

  // ---------- documenti persi o rubati ----------
  const perso = r.perso && r.perso !== 'nessuno' ? r.perso : null;
  if (perso) {
    const quali = perso === 'tutti' ? ['ci', 'passaporto', 'patente'] : [perso];
    const estero = r.perso_dove === 'estero';
    const voci = [];
    voci.push(voce('Prima di tutto la denuncia', `Vai da Polizia o Carabinieri e fai denuncia${quali.includes('patente') ? ' (per la patente entro 48 ore)' : ''}. Tieni la copia: serve per ogni documento nuovo.${estero ? ' All\'estero fai denuncia al consolato o all\'ambasciata italiana; se la fai alla polizia del posto, ripetila in Italia.' : ''}`, 'forse', [quali.includes('patente') ? 'mit_smarrimento' : null, 'cie_furto']));
    if (estero) voci.push(voce('Se sei all\'estero e devi rientrare', 'Il consolato italiano può darti un documento di viaggio provvisorio (ETD) per tornare.', 'forse', ['cie_viaggiare']));
    if (quali.includes('ci')) voci.push(voce("Carta d'identità", `Porta la denuncia al Comune con un altro documento di riconoscimento e chiedi la nuova carta elettronica${perso === 'tutti' ? '. Se non hai più nessun documento, spiega la situazione all\'anagrafe: ti diranno come identificarti' : ''}. Costa ${eur(IMPORTI.cie_corrispettivo)} più i diritti del Comune.`, 'forse', ['cie_furto', 'cie_costo']));
    if (quali.includes('passaporto')) voci.push(voce('Passaporto', `Prenota il nuovo passaporto e porta la copia della denuncia al posto del vecchio. Costa ${eur(IMPORTI.passaporto_contributo + IMPORTI.passaporto_libretto)}. Per un'urgenza motivata (lavoro, salute, studio, viaggio) rivolgiti direttamente alla Questura; in casi urgenti si può avere un passaporto temporaneo, valido al massimo 12 mesi.`, 'forse', ['pol_passaporto', 'l1185_17']));
    if (quali.includes('patente')) {
      const scade = pt.scadenza && giorniTra(oggiD, data(pt.scadenza)) <= 183;
      voci.push(voce('Patente', `Con la denuncia ricevi un permesso provvisorio per guidare, valido solo in Italia; la vecchia patente da quel momento non vale più. ${scade ? `La patente è scaduta o scade entro 6 mesi: paghi la tariffa N003 (${eur(IMPORTI.patente_duplicato_diritti)} di diritti più ${eur(IMPORTI.patente_duplicato_rinnovo_bolli)} di bolli) e porti anche il certificato della visita medica.` : `Porta 2 foto tessera uguali e paga con PagoPA la tariffa N007 (${eur(IMPORTI.patente_duplicato_diritti)}): il duplicato arriva per posta.`} Se la polizia ti dice che la patente non è duplicabile, il duplicato si chiede alla Motorizzazione con il modulo TT 2112.`, 'forse', ['mit_smarrimento']));
    }
    out.blocchi.push({ id: 'perso', titolo: perso === 'tutti' ? 'Hai perso i documenti o te li hanno rubati' : `Hai perso ${perso === 'ci' ? 'la carta d\'identità' : perso === 'passaporto' ? 'il passaporto' : 'la patente'} o te l'hanno rubata`, occhiello: 'Smarrimento o furto', voci });
  }

  // ---------- il viaggio ----------
  const viaggio = r.viaggio && r.viaggio !== 'no' ? r.viaggio : null;
  if (viaggio) {
    const partenza = valida(r.partenza) ? r.partenza : null;
    if (!partenza) serve('partenza', 'Il giorno della partenza');
    const quando = partenza || oggi;
    const ciOk = r.ci_tipo === 'cie' && r.ci_espatrio !== false && ci.scadenza && ci.scadenza >= quando && !(perso === 'ci' || perso === 'tutti');
    const paOk = r.pass_ha === true && pa.scadenza && pa.scadenza >= quando && !(perso === 'passaporto' || perso === 'tutti');
    const voci = [];
    if (viaggio === 'ue') {
      if (ciOk || paOk) voci.push(voce('Hai un documento valido per l\'Unione europea', `${ciOk ? 'La carta d\'identità elettronica' : 'Il passaporto'} ${partenza ? `sarà ancora valido il ${breve(partenza)}` : 'è valido oggi'}. Controlla che lo sia anche per il ritorno.`, 'si', ciOk ? ['cie_viaggiare'] : ['l1185_17']));
      else voci.push(voce(`Ti serve un documento per l'espatrio${partenza ? ` entro il ${breve(partenza)}` : ''}`, 'Nell\'Unione europea vale la carta d\'identità elettronica valida per l\'espatrio, oppure il passaporto. La carta di carta non vale più. La carta elettronica arriva entro 6 giorni lavorativi dalla richiesta in Comune.', 'no', ['cie_viaggiare', 'ue_1208_5', 'cie_rinnovo']));
    } else {
      if (paOk) {
        const residuo = partenza ? giorniTra(data(partenza), data(pa.scadenza)) : null;
        voci.push(voce('Hai il passaporto valido', `${partenza ? `Il ${breve(partenza)} il passaporto sarà valido${residuo !== null && residuo < 183 ? `, ma per meno di sei mesi: alcuni Paesi non lo accettano` : ''}.` : 'Il passaporto è valido oggi.'} Controlla su Viaggiare sicuri cosa chiede il Paese (validità residua, visto).`, residuo !== null && residuo < 183 ? 'forse' : 'si', ['l1185_17']));
      } else voci.push(voce(`Ti serve il passaporto${partenza ? ` entro il ${breve(partenza)}` : ''}`, 'Fuori dall\'Unione europea di solito serve il passaporto; alcuni Paesi accettano la carta d\'identità. Prenota sull\'Agenda passaporto; per un\'urgenza motivata rivolgiti direttamente alla Questura.', 'no', ['pol_passaporto']));
    }
    if (r.ci_tipo === 'cartacea' && !ciOk && !paOk && oggi <= FINE_PROVVISORIO) voci.push(voce('Se non fai in tempo con la carta elettronica', 'Nei casi urgenti il sindaco può darti un documento provvisorio valido per l\'espatrio, al massimo sei mesi. Alcuni Stati possono non accettarlo: controlla prima.', 'forse', ['dl108_11_c3']));
    out.blocchi.push({ id: 'viaggio', titolo: viaggio === 'ue' ? 'Il viaggio nell\'Unione europea' : 'Il viaggio fuori dall\'Unione europea', occhiello: 'Per partire', voci });
    if (partenza && partenza >= oggi) scad('partenza', 'Partenza', 'Il giorno in cui parti: i documenti devono essere validi anche al ritorno.', partenza, viaggio === 'ue' ? 'cie_viaggiare' : 'pol_passaporto', 'viaggio');
  }

  // ---------- il minore ----------
  if (out.minore) {
    const voci = [];
    voci.push(voce('Serve l\'assenso di entrambi i genitori', 'Per il passaporto del minore e per la sua carta d\'identità valida per l\'espatrio servono entrambi i genitori allo sportello.', 'forse', ['l1185_3', 'pol_minori', 'cie_minori']));
    if (r.assenso === 'uno_assente') voci.push(voce('Se un genitore non può venire', 'Il genitore assente firma la dichiarazione di assenso e ci unisce la fotocopia fronte e retro di un suo documento valido, firmata. L\'altro genitore la porta allo sportello. Qui sotto trovi una traccia; la Polizia ha anche un suo modello.', 'forse', ['pol_minori']));
    if (r.assenso === 'contrario') voci.push(voce('Se l\'altro genitore non dà l\'assenso', 'Senza l\'assenso di uno dei genitori serve l\'autorizzazione del giudice tutelare del tribunale. Lo strumento non sostituisce un avvocato: per i casi di contrasto rivolgiti a un legale o al patronato.', 'no', ['l1185_3']));
    if (out.eta < 14) {
      if (r.con_chi === 'genitore') voci.push(voce('Viaggia con un genitore', 'Non serve altro. Se sul documento non ci sono i nomi dei genitori, al controllo di frontiera il genitore deve poter dimostrare il legame (per esempio con l\'estratto di nascita o lo stato di famiglia).', 'si', ['l1185_14', 'tulps_3_minori', 'pol_accompagno']));
      else if (r.con_chi === 'altri' || r.con_chi === 'compagnia' || r.con_chi === 'solo') voci.push(voce('Serve la dichiarazione di accompagnamento', `Sotto i 14 anni, senza un genitore, i genitori firmano in Questura una dichiarazione con il nome ${r.con_chi === 'compagnia' ? 'della compagnia di trasporto (verifica prima che la compagnia accetti minori affidati)' : 'della persona o dell\'ente a cui affidano il minore'}. Vale per un viaggio, entro al massimo 6 mesi. Non la rilascia la polizia di frontiera: chiedila per tempo.`, 'forse', ['l1185_14', 'tulps_3_minori', 'pol_accompagno']));
      else if (viaggio) serve('con_chi', 'Con chi viaggia il minore');
    } else if (viaggio) voci.push(voce('Dai 14 anni può viaggiare da solo', 'Con il passaporto, compiuti i 14 anni, il minore può viaggiare senza accompagnatori. Le compagnie di trasporto possono avere regole proprie: controlla prima.', 'si', ['pol_accompagno', 'l1185_14']));
    usa('pol_genitori');
    out.blocchi.push({ id: 'minore', titolo: 'Documenti e viaggi del minore', occhiello: 'Minorenni', voci });
    out.lettere.push('assenso');
  }

  // ---------- verdetto ----------
  const attivi = out.documenti.filter((d) => !['dato', 'nessuno'].includes(d.stato));
  const brutti = attivi.filter((d) => ['scaduto', 'non_valido'].includes(d.stato));
  const vicini = attivi.filter((d) => d.stato === 'in_scadenza');
  const prossima = out.scadenze.filter((s) => !s.scaduta && s.tipo === 'scadenza').sort((a, b) => a.data.localeCompare(b.data))[0];
  const nome = (d) => (d.id === 'ci' ? (d.tipo === 'cartacea' ? 'la carta d\'identità di carta' : 'la carta d\'identità') : d.id === 'passaporto' ? 'il passaporto' : 'la patente');
  const elenco = (ds) => ds.map(nome).join(' e ').replace(/^./, (c) => c.toUpperCase());
  if (!attivi.length && !perso && !viaggio) {
    out.verdetto = { tono: 'neutro', titolo: 'Dimmi che documenti hai', testo: 'Scegli la carta d\'identità, il passaporto o la patente e scrivi la data di scadenza (o di rilascio): calcolo quando scadono e da quando puoi rinnovarli.' };
  } else if (perso) {
    out.verdetto = { tono: 'no', titolo: 'Fai subito la denuncia', testo: `Poi chiedi i documenti nuovi: qui sotto i passi per ognuno, con i costi.${r.perso_dove === 'estero' ? ' Se sei all\'estero, rivolgiti al consolato italiano.' : ''}` };
  } else if (brutti.length) {
    const d = brutti[0];
    out.verdetto = { tono: 'no', titolo: `${elenco(brutti)} ${brutti.length > 1 ? 'vanno rifatti' : d.stato === 'non_valido' ? 'non vale più per l\'estero' : d.id === 'passaporto' ? 'è scaduto' : 'è scaduta'}`, testo: d.stato === 'non_valido' ? `Chiedi la carta elettronica al Comune: in Italia la carta di carta si usa solo per alcune cose fino al ${breve(FINE_CARTA_ITALIA)}.` : 'Prenota subito il rinnovo: qui sotto dove, cosa portare e quanto costa.' };
  } else if (vicini.length) {
    const d = vicini[0];
    out.verdetto = { tono: 'forse', titolo: `${elenco(vicini)} ${vicini.length > 1 ? 'scadono presto' : 'scade presto'}`, testo: `${nome(d).replace(/^./, (c) => c.toUpperCase())} scade il ${breve(d.scadenza)}${d.id !== 'passaporto' ? `: puoi già rinnovar${d.id === 'patente' ? 'la con la visita medica' : 'la in Comune'}` : ''}. Segna le date in calendario.` };
  } else if (prossima) {
    out.verdetto = { tono: 'si', titolo: 'I documenti sono in regola', testo: `La prossima scadenza è il ${breve(prossima.data)}: ${prossima.titolo.charAt(0).toLowerCase() + prossima.titolo.slice(1)}. Mettila in calendario.` };
  } else {
    out.verdetto = { tono: 'neutro', titolo: 'Serve qualche data', testo: 'Scrivi la data di scadenza stampata sui documenti: calcolo il resto.' };
  }
  if (viaggio && out.blocchi.find((b) => b.id === 'viaggio')?.voci.some((v) => v.esito === 'no') && out.verdetto.tono !== 'no') {
    out.verdetto = { tono: 'no', titolo: 'Per il viaggio ti manca un documento valido', testo: 'Guarda qui sotto quale serve e come averlo in tempo.' };
  }
  if (r.per_chi === 'figlio') out.verdetto.testo += ` (Calcolato per ${chi}.)`;

  out.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  out.avvertenze.push(...AVVERTENZE);
  if (out.etaStimata && attivi.length) out.avvertenze.push('Con la sola età e senza la data di nascita alcune durate sono stimate: la data che conta è quella stampata sul documento.');
  const viste = new Set();
  out.fonti = [...usate].map((id) => ({ id, ...FONTI[id] })).filter((f) => !viste.has(f.titolo) && viste.add(f.titolo));
  return out;
}

// ---------- testo semplice ----------

const STATI = { valido: 'valido', in_scadenza: 'in scadenza', scaduto: 'scaduto', non_valido: 'non valido per l\'estero', nessuno: 'non ce l\'hai', dato: 'serve un dato' };

/** L'esito in testo semplice (per copiarlo, per il server MCP). */
export function testo(esito) {
  if (!esito || !esito.verdetto) return '';
  const r = [`${esito.verdetto.titolo}. ${esito.verdetto.testo}`];
  for (const d of esito.documenti) {
    if (d.stato === 'dato' && !d.voci.length) continue;
    r.push(`\n${d.nome}: ${STATI[d.stato] || d.stato}${d.scadenza ? `, scadenza ${breve(d.scadenza)}${d.stimata ? ' (stimata)' : ''}` : ''}${d.rinnovoDal && d.stato !== 'non_valido' && d.id !== 'passaporto' ? `, rinnovabile dal ${breve(d.rinnovoDal)}` : ''}.`);
    for (const v of d.voci) r.push(`- ${v.titolo}. ${v.testo}`);
    if (d.costi.length) r.push(`Costi: ${d.costi.map((c) => `${c.voce} ${c.euro === null ? '(variabile)' : eur(c.euro)}`).join('; ')}.`);
    if (d.portare.length) r.push(`Da portare: ${d.portare.join('; ')}.`);
  }
  for (const b of esito.blocchi || []) {
    r.push(`\n${b.titolo}:`);
    for (const v of b.voci) r.push(`- ${v.titolo}. ${v.testo}`);
  }
  if (esito.scadenze?.length) {
    r.push('\nDate da segnare:');
    for (const s of esito.scadenze) r.push(`- ${breve(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}.`);
  }
  const sp = esito.sportelli || {};
  if (sp.comune?.ufficio) r.push(`\nAnagrafe del Comune di ${sp.comune.nome}: ${sp.comune.ufficio.nome}, PEC ${sp.comune.ufficio.pec}`);
  r.push(`Prenotazioni: ${LINK.agenda_cie.titolo} ${LINK.agenda_cie.url}; ${LINK.agenda_passaporto.titolo} ${LINK.agenda_passaporto.url}`);
  if (esito.serve?.length) r.push(`\nServe un dato: ${esito.serve.map((s) => s.titolo.toLowerCase()).join(', ')}.`);
  if (esito.avvertenze?.length) r.push(`\nAttenzione: ${esito.avvertenze.join(' ')}`);
  if (esito.fonti?.length) r.push(`\nFonti (verificate il ${breve(VERIFICATO)}): ${esito.fonti.map((f) => `${f.titolo} ${f.url}`).join('; ')}`);
  return r.join('\n');
}

// ---------- «Per te» ----------

/** Il riquadro per la pagina «Per te»: dove si fa la carta d'identità in quel Comune e quanto costa. */
export function riquadroPerTe(comune, oggiRif) {
  if (!comune || !comune.istat) return null;
  const oggi = iso(oggiDi(oggiRif));
  const s = sportelli(comune);
  const righe = [`Si prenota su Agenda CIE del Ministero dell'Interno o all'anagrafe del Comune; costa ${eur(IMPORTI.cie_corrispettivo)} più i diritti del Comune.`];
  if (s.comune?.ufficio?.pec) righe.push(`Ufficio: ${s.comune.ufficio.nome}, PEC ${s.comune.ufficio.pec}.`);
  if (oggi <= FINE_CARTA_ITALIA) righe.push(`La carta di carta non vale più per l'estero e in Italia si usa solo per alcune cose fino al ${breve(FINE_CARTA_ITALIA)}.`);
  return {
    id: 'documenti', gruppo: 'comune', etichetta: 'Carta d\'identità',
    titolo: `Carta d'identità elettronica a ${comune.nome}`,
    testo: righe.join(' '), tono: oggi <= FINE_CARTA_ITALIA ? 'forse' : null,
    azioni: [{ strumento: 'documenti', ancora: `istat=${comune.istat}`, testo: 'Quando scadono i tuoi documenti' }],
    fonte: `${FONTI.cie_costo.titolo}; ${FONTI.dl108_11_c2.titolo}`,
  };
}
