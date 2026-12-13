// Regole di «Amministratore di sostegno». Funzioni pure, senza DOM: le usano la pagina,
// i test, lo sportello e il server MCP. Ogni termine e ogni testo viene da
// amministratore-sostegno/dati/fonti.json (norme lette sul testo vigente di Normattiva il
// 13/12/2026, vedi scripts/amministratore-sostegno-dati.py); il tribunale di ogni Comune
// viene dalla Giustizia Map del Ministero della Giustizia (src/dati/tribunali.js).
//
//   valutaSostegno(situazione, { oggi })  serve o no, chi può chiedere, dove, costi, tempi, poteri, passi, documenti, fonti
//   tribunaleDi(istat)                    il tribunale (giudice tutelare) competente per un Comune
//   legittimato(chi)                      chi può presentare il ricorso (artt. 406 e 417 c.c.)
//   prossimoRendiconto(nomina, cadenza, oggi)  la prossima scadenza del rendiconto
//   testo(esito)                          l'esito in testo semplice
//   riquadroPerTe(istat)                  il riquadro per «Per te»
//
// Tool MCP proposto: amministratore_sostegno({ obiettivo, chi, eta, condizione, capisce,
//   pensione_conti, firma_banca, pratiche, cure, casa, eredita, rischi, procura, cointestato, dat,
//   designato, servizi_seguono, proposto, urgente, si_sposta, istat, data_ricorso, data_comunicazione,
//   data_nomina, cadenza, data_fine, oggi }) → testo(valutaSostegno(situazione(argomenti), { oggi })),
//   più il documento scelto con documento(tipo, argomenti, esito) per tipo tra esito.lettere.

import DATI from './dati/fonti.js';
import TRIB from './dati/tribunali.js';
import { data, iso, oggi as oggiDi, giorniTra, aggiungiGiorni, scadenza } from './comune/date.js';

export const VERIFICATO = DATI.verificato;
const R = DATI.regole;
const N = DATI.importi;

/** Le fonti: id → { titolo, url, testo }. */
export const FONTI = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, { titolo: r.norma.titolo, url: r.norma.url, testo: r.testo }]));
export const GIUSTIZIA_MAP = TRIB.url;

/** Chi presenta il ricorso, rispetto alla persona da aiutare. */
export const CHI = {
  se_stesso: 'Sono io la persona da aiutare',
  coniuge: 'Coniuge o parte dell\'unione civile',
  convivente: 'Convivo stabilmente con la persona',
  figlio: 'Figlio o figlia',
  genitore: 'Padre o madre',
  fratello: 'Fratello o sorella',
  nipote_nonno: 'Nipote (figlio di un figlio) oppure nonno o nonna',
  zio_nipote: 'Zio o zia, oppure nipote (figlio di un fratello o di una sorella)',
  cugino: 'Cugino o cugina di primo grado, prozio, pronipote',
  affine_1: 'Suocero o suocera, genero o nuora',
  affine_2: 'Cognato o cognata',
  affine_lontano: 'Altro parente acquisito (per esempio la moglie di uno zio)',
  servizi: 'Lavoro nei servizi sociali o sanitari che la seguono',
  altro: 'Amico, vicino o altra persona',
};

/** Come chi scrive si definisce nel ricorso («in qualità di…»). */
export const QUALITA = {
  se_stesso: 'diretto interessato', coniuge: 'coniuge', convivente: 'persona stabilmente convivente', figlio: 'figlio/a', genitore: 'genitore',
  fratello: 'fratello/sorella', nipote_nonno: 'parente di secondo grado (nipote/nonno)', zio_nipote: 'parente di terzo grado (zio/nipote)', cugino: 'parente di quarto grado',
  affine_1: 'affine di primo grado', affine_2: 'affine di secondo grado', servizi: 'responsabile del servizio che ha in cura la persona', altro: '', affine_lontano: '',
};

export const CONDIZIONI = {
  demenza: 'Demenza, Alzheimer, perdita di memoria',
  psichica: 'Malattia psichica',
  intellettiva: 'Disabilità intellettiva',
  fisica: 'Malattia o menomazione fisica grave (ictus, coma, malattia avanzata)',
  dipendenza: 'Dipendenza da alcol, droghe o gioco',
  fragilita: 'Età avanzata e fragilità',
  altro: 'Altro',
};

/** I bisogni: id → [nel testo, potere da chiedere nel ricorso, serve sempre la firma della persona o di chi la rappresenta?] */
export const BISOGNI = {
  pensione_conti: ['riscuotere la pensione, pagare le spese e gestire il conto', 'riscuotere pensioni, rendite e ogni altra entrata; gestire i conti correnti e i depositi; pagare le spese ordinarie (utenze, affitto, assistenza, cure), entro i limiti di spesa che il Giudice vorrà fissare'],
  firma_banca: ['firmare in banca o alla posta', 'rappresentare la persona davanti a banche e Poste Italiane per le operazioni di ordinaria amministrazione'],
  pratiche: ['fare le pratiche con INPS, Comune e ASL', 'rappresentare la persona davanti a INPS, Comune, Azienda sanitaria e agli altri uffici pubblici (domande di invalidità e di indennità di accompagnamento, ISEE, esenzioni), e presentare la sua dichiarazione dei redditi'],
  cure: ['decidere su cure, ricoveri o una struttura di assistenza', 'esprimere o rifiutare il consenso informato ai trattamenti sanitari, tenendo conto della volontà della persona (legge 219/2017, art. 3), e curarne l\'eventuale inserimento in una struttura di assistenza'],
  casa: ['vendere o affittare la casa o altri beni importanti', 'compiere, previa autorizzazione del Giudice tutelare, la vendita o la locazione degli immobili e gli altri atti di straordinaria amministrazione'],
  eredita: ['accettare o rinunciare a un\'eredità', 'accettare l\'eredità che spetta alla persona, o rinunciarvi, previa autorizzazione del Giudice tutelare'],
  rischi: ['protezione da spese, debiti o raggiri', 'assistere la persona negli atti di straordinaria amministrazione, nei prestiti, nei finanziamenti e negli acquisti sopra l\'importo che il Giudice vorrà fissare, che la persona potrà compiere solo con l\'assistenza dell\'amministratore (art. 405, n. 4, c.c.)'],
};

const LEGITTIMATI = new Set(['se_stesso', 'coniuge', 'convivente', 'figlio', 'genitore', 'fratello', 'nipote_nonno', 'zio_nipote', 'cugino', 'affine_1', 'affine_2']);

// ---------- utilità ----------

const lungo = (d) => (d ? d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const giorno = (s) => (s ? lungo(data(s)) : '');
const num = (x) => {
  if (x === undefined || x === null || x === '') return null;
  const n = typeof x === 'number' ? x : Number(String(x).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/** Aggiunge mesi «secondo il calendario comune»: 31 agosto + 6 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, g = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(g, ultimo), 12));
}

// ---------- tribunale ----------

/**
 * Il tribunale ordinario competente per il Comune: lì c'è il giudice tutelare (art. 404 c.c.).
 * @param {string} istat codice ISTAT del Comune (6 cifre)
 * @returns {null | { nome, citta, indirizzo, cap, pec, email, telefono, tel_volontaria, sito, sede?: {...}, fonte, url, letto }}
 */
export function tribunaleDi(istat) {
  const k = String(istat || '').padStart(6, '0');
  const v = TRIB.comuni[k];
  if (v === undefined) return null;
  const [i, s] = Array.isArray(v) ? v : [v, null];
  const t = TRIB.tribunali[i];
  if (!t) return null;
  const sede = s !== null && s !== undefined ? TRIB.tribunali[s] : null;
  return { ...t, ...(sede ? { sede } : {}), fonte: TRIB.fonte, url: TRIB.url, letto: TRIB.letto };
}

/** Quanti Comuni hanno il tribunale nei dati preparati. */
export const COMUNI_CON_TRIBUNALE = Object.keys(TRIB.comuni).length;

// ---------- chi può chiedere ----------

/**
 * Chi può presentare il ricorso (artt. 406 e 417 c.c.).
 * @returns {{ puo: boolean|null, tipo: 'diretto'|'familiare'|'servizi'|'altro'|null, testo, fonte }}
 */
export function legittimato(chi) {
  if (!CHI[chi]) return { puo: null, tipo: null, testo: 'Dimmi chi sei rispetto alla persona da aiutare.', fonte: 'chi_puo' };
  if (chi === 'se_stesso') return { puo: true, tipo: 'diretto', testo: 'Puoi presentare il ricorso tu stesso: la legge lo permette alla persona interessata, anche in vista di una difficoltà futura.', fonte: 'chi_puo' };
  if (chi === 'servizi') return { puo: true, tipo: 'servizi', testo: R.servizi_obbligo.testo, fonte: 'servizi_obbligo' };
  if (LEGITTIMATI.has(chi)) return { puo: true, tipo: 'familiare', testo: `Puoi presentare il ricorso. ${R.chi_puo.testo}`, fonte: 'chi_puo' };
  return {
    puo: false, tipo: 'altro',
    testo: 'Non puoi presentare il ricorso tu: la legge lo riserva alla persona, ai familiari stretti, al convivente e al pubblico ministero. Puoi però segnalare la situazione ai servizi sociali del Comune, che devono presentarlo o avvisare il pubblico ministero, oppure scrivere direttamente al pubblico ministero presso il tribunale.',
    fonte: 'servizi_obbligo',
  };
}

// ---------- rendiconto ----------

const CADENZE = { annuale: 12, semestrale: 6, trimestrale: 3 };

/** La prossima scadenza del rendiconto dopo «oggi», contando dalla data del decreto di nomina. */
export function prossimoRendiconto(nomina, cadenza = 'annuale', oggiRif) {
  const d = data(nomina);
  const mesi = CADENZE[cadenza] || 12;
  if (!d) return null;
  const o = oggiDi(oggiRif);
  for (let k = 1; k < 200; k++) {
    const x = aggiungiMesi(d, mesi * k);
    if (x >= o) return x;
  }
  return null;
}

// ---------- la valutazione ----------

function nuovoEsito(oggi) {
  return { verificato: VERIFICATO, oggi: iso(oggi), verdetto: null, legittimazione: null, voci: [], alternative: [], tribunale: null, costi: [], scadenze: [], poteri: [], passi: [], documenti: [], lettere: [], professionista: [], collegamenti: [], avvisi: [], fonti: [] };
}

const bisogniDi = (s) => Object.keys(BISOGNI).filter((k) => s[k] === true);
const istatDi = (s) => (typeof s.comune === 'object' && s.comune ? s.comune.istat : s.istat || null);

/**
 * Valuta la situazione e prepara quello che serve.
 * @param {object} s la situazione:
 *   obiettivo 'capire' | 'nomina' | 'designare' | 'in_corso' | 'revoca'
 *   chi (vedi CHI); eta (della persona); condizione (vedi CONDIZIONI); capisce 'si' | 'a_volte' | 'no'
 *   interdetto bool; bisogni: pensione_conti, firma_banca, pratiche, cure, casa, eredita, rischi (bool)
 *   procura 'generale' | 'speciale' | 'no' | 'non_so'; cointestato bool; dat bool; designato bool
 *   urgente bool; si_sposta bool (può andare in tribunale); proposto 'ricorrente' | 'familiare' | 'designato' | 'giudice'
 *   comune { istat, nome, sigla } oppure istat; data_ricorso, data_comunicazione, data_nomina, data_fine (AAAA-MM-GG)
 *   cadenza 'annuale' | 'semestrale' | 'trimestrale'
 * @param {{oggi?: string}} opz
 */
export function valutaSostegno(s = {}, opz = {}) {
  const oggi = oggiDi(opz.oggi);
  const e = nuovoEsito(oggi);
  const usate = new Set(['presupposti']);
  const usa = (...ids) => ids.forEach((id) => R[id] && usate.add(id));
  const voce = (esito, titolo, spiegazione, dato, fonte) => { e.voci.push({ esito, titolo, spiegazione, ...(dato ? { dato } : {}) }); if (fonte) usa(fonte); };
  const scad = (id, d, titolo, testo, fonte, extra = {}) => {
    if (!d) return;
    const g = giorniTra(oggi, d);
    e.scadenze.push({ id, data: iso(d), titolo, testo, fonte, scaduta: g < 0, giorniMancanti: g, ...extra });
    usa(fonte);
  };
  const passo = (titolo, testo, fonte, extra = {}) => { e.passi.push({ titolo, testo, ...extra }); if (fonte) usa(fonte); };
  const alt = (titolo, testo, basta, fonte) => { e.alternative.push({ titolo, testo, basta, fonte: FONTI[fonte] ? { titolo: FONTI[fonte].titolo, url: FONTI[fonte].url } : null }); usa(fonte); };

  const obiettivo = ['capire', 'nomina', 'designare', 'in_corso', 'revoca'].includes(s.obiettivo) ? s.obiettivo : null;
  const chi = CHI[s.chi] ? s.chi : null;
  const eta = num(s.eta);
  const capisce = ['si', 'a_volte', 'no'].includes(s.capisce) ? s.capisce : null;
  const bisogni = bisogniDi(s);
  const straordinari = bisogni.filter((b) => ['casa', 'eredita'].includes(b));
  const leg = legittimato(chi);
  e.legittimazione = chi && obiettivo !== 'designare' ? { ...leg, fonte: FONTI[leg.fonte] ? { titolo: FONTI[leg.fonte].titolo, url: FONTI[leg.fonte].url } : null } : null;
  usa(leg.fonte);

  if (!obiettivo) voce('dato', 'Cosa ti serve?', 'Capire se serve, chiedere la nomina, scegliere oggi chi ti aiuterà domani, oppure gestire un\'amministrazione già aperta.', 'obiettivo');
  if (!chi) voce('dato', 'Chi sei rispetto alla persona?', 'Cambia chi può presentare il ricorso.', 'chi');

  // ---------- il tribunale ----------
  const istat = istatDi(s);
  if (obiettivo !== 'designare') {
    if (istat) {
      const t = tribunaleDi(istat);
      if (t) {
        e.tribunale = t;
        usa('competenza_fusioni');
      } else {
        voce('dato', 'Non ho il tribunale di questo Comune', `Nei dati del Ministero della Giustizia non trovo questo Comune (succede con alcuni Comuni nati da fusioni recenti). Cerca il nome del Comune nella Giustizia Map: ${TRIB.url} (voce «Tribunale»). ${R.competenza_fusioni.testo}`, null, 'competenza_fusioni');
      }
    } else {
      voce('dato', 'In quale Comune vive la persona?', 'Il ricorso va al giudice tutelare del tribunale del luogo di residenza o di domicilio della persona: dal Comune trovo il tribunale.', 'comune');
    }
  }

  // ---------- età e situazioni particolari ----------
  if (eta !== null && eta < 17 && obiettivo !== 'designare') {
    usa('minore');
    voce('no', 'Per un minorenne è presto', `${R.minore.testo} Fino ad allora decidono i genitori o il tutore.`, null, 'minore');
  } else if (eta !== null && eta >= 17 && eta < 18) {
    voce('forse', 'Compie presto 18 anni', R.minore.testo, null, 'minore');
  }
  if (eta !== null && eta < 18 && obiettivo === 'designare') voce('no', 'La designazione la fa una persona maggiorenne', 'Per scegliere oggi il tuo amministratore serve un atto dal notaio, che si firma da maggiorenni.', null, 'designazione');
  if (s.interdetto === true) {
    usa('interdetto');
    voce('forse', 'La persona è già interdetta o inabilitata', R.interdetto.testo, null, 'interdetto');
    e.professionista.push('La persona è interdetta o inabilitata: il ricorso va insieme alla revoca, davanti al tribunale. Di solito serve un avvocato.');
  }

  // ---------- serve o no ----------
  let serve = null; // true | false (forse basta altro) | null (serve un dato)
  if (obiettivo === 'designare') {
    usa('designazione', 'dat');
  } else if (obiettivo === 'in_corso' || obiettivo === 'revoca') {
    serve = true;
  } else {
    if (!capisce) voce('dato', 'La persona capisce e può firmare?', 'Se capisce e può firmare, a volte basta una procura o una delega. Se non può più farlo, la procura non si può dare.', 'capisce');
    if (!bisogni.length) voce('dato', 'Cosa c\'è da fare per lei?', 'Per esempio riscuotere la pensione, firmare in banca, decidere sulle cure, vendere la casa, accettare un\'eredità.', 'pensione_conti');
    if (capisce && bisogni.length) {
      const soloOrdinari = bisogni.every((b) => ['pensione_conti', 'firma_banca', 'pratiche'].includes(b));
      if (capisce === 'si') {
        serve = bisogni.includes('rischi') ? true : false;
      } else {
        serve = true;
        // una procura già firmata, il conto cointestato o le DAT a volte coprono il bisogno
        const coperto = (soloOrdinari && (s.procura === 'generale' || s.cointestato === true) && !bisogni.includes('pratiche'))
          || (bisogni.length === 1 && bisogni[0] === 'cure' && s.dat === true);
        if (coperto) serve = false;
      }
    }
    // alternative, con i loro limiti
    if (capisce === 'si') {
      alt('Una procura', `Finché la persona capisce e può firmare, può dare una procura a chi si fida. ${R.procura_generale.testo} ${R.procura_forma.testo} La procura non impedisce alla persona di fare da sola scelte che la danneggiano.`, !bisogni.includes('rischi'), 'procura_forma');
      usa('procura_generale');
      if (bisogni.includes('cure')) alt('Le DAT e un fiduciario per le cure', R.dat.testo, true, 'dat');
      alt('Scegliere oggi l\'amministratore di domani', R.designazione.testo, true, 'designazione');
    } else if (capisce) {
      alt('Una procura nuova', `Chi non è in grado di capire non può dare una procura valida: ${R.incapacita_naturale.testo.charAt(0).toLowerCase()}${R.incapacita_naturale.testo.slice(1)}`, false, 'incapacita_naturale');
      if (s.procura === 'generale' || s.procura === 'speciale') {
        alt('La procura già firmata', `${R.procura_fine.testo} Una procura firmata quando la persona era in grado resta valida, ma copre solo gli atti che indica: ${R.procura_generale.testo.charAt(0).toLowerCase()}${R.procura_generale.testo.slice(1)} La banca può chiedere verifiche.`, s.procura === 'generale' && bisogni.every((b) => ['pensione_conti', 'firma_banca'].includes(b)) ? true : false, 'procura_fine');
        usa('procura_generale');
      }
      if (s.cointestato === true) alt('Il conto cointestato', `${R.cointestato.testo} ${R.quote_uguali.testo} Basta per le spese di tutti i giorni, non per pratiche, cure, casa o eredità, né per cambiare dove arriva la pensione.`, bisogni.every((b) => b === 'pensione_conti'), 'cointestato');
      if (s.cointestato === true) usa('quote_uguali');
      if (bisogni.includes('cure')) alt('Le DAT', s.dat === true ? `${R.dat.testo} Le DAT e il fiduciario valgono per le cure, non per i soldi e i beni.` : 'Le disposizioni anticipate di trattamento si fanno solo quando si è in grado di capire: ora non si possono più fare.', s.dat === true, 'dat');
    }
    if (bisogni.includes('cure')) usa('consenso_cure');
    if (straordinari.length) usa('autorizzazioni');
    if (bisogni.includes('rischi')) usa('effetti', 'annullamento');
  }

  // ---------- chi presenta il ricorso ----------
  if (chi && leg.puo === false && obiettivo !== 'designare') {
    e.lettere.push('servizi');
    voce('forse', 'Il ricorso non lo puoi presentare tu', leg.testo, null, 'servizi_obbligo');
  }
  if (chi === 'servizi') {
    usa('incompatibili');
    voce('forse', 'Il ricorso lo presenti tu, ma non puoi essere l\'amministratore', `${R.servizi_obbligo.testo} ${R.incompatibili.testo}`, null, 'servizi_obbligo');
  }
  if (obiettivo === 'designare' && chi && chi !== 'se_stesso') voce('forse', 'La designazione la fa solo la persona interessata', 'Solo chi sceglie per sé può designare il suo futuro amministratore, dal notaio. Tu puoi accompagnarla e aiutarla a prepararsi.', null, 'designazione');

  // ---------- amministratore proposto ----------
  if (['nomina', 'capire'].includes(obiettivo)) {
    usa('scelta');
    if (s.designato === true) voce('si', 'La persona aveva già scelto il suo amministratore', `${R.designazione.testo} Allega l'atto al ricorso.`, null, 'designazione');
    if (s.proposto === 'ricorrente' && chi === 'servizi') voce('no', 'Un operatore che segue la persona non può essere amministratore', R.incompatibili.testo, 'proposto', 'incompatibili');
  }

  // ---------- urgenza e audizione ----------
  if (['nomina', 'capire'].includes(obiettivo)) {
    usa('audizione', 'esame');
    if (s.urgente === true) voce('forse', 'C\'è un\'urgenza: chiedila nel ricorso', `${R.urgenti.testo} Spiega nel ricorso cosa scade e quando, e allega i documenti.`, null, 'urgenti');
    if (s.si_sposta === false) voce('si', 'Se la persona non può venire in tribunale', `${R.audizione.testo.split('. ')[0]}. ${R.esame.testo} Scrivilo nel ricorso e allega il certificato del medico.`, null, 'esame');
  }

  // ---------- costi ----------
  if (['nomina', 'capire', 'revoca', 'in_corso'].includes(obiettivo) || !obiettivo) {
    usa('esenzione', 'anticipazione', 'avvocato', 'gratuito');
    e.costi.push(
      { titolo: 'Contributo unificato', importo: 0, testo: `${R.esenzione.testo} Nel ricorso pronto c'è già la frase.`, fonte: 'esenzione' },
      { titolo: 'Anticipazione per le notifiche', importo: N.anticipazione_forfettaria, testo: R.anticipazione.testo, fonte: 'anticipazione', da_verificare: true },
      { titolo: 'Avvocato', importo: 0, testo: R.avvocato.testo, fonte: 'avvocato' },
      { titolo: 'Copie del decreto', importo: null, testo: 'Le copie conformi del decreto (che chiedono banca, INPS e uffici) si pagano con i diritti di copia: l\'importo lo dice la cancelleria.', fonte: 'esenzione' },
      { titolo: 'Compenso dell\'amministratore', importo: 0, testo: R.gratuito.testo, fonte: 'gratuito' },
    );
  }

  // ---------- scadenze ----------
  const ricorso = data(s.data_ricorso);
  if (ricorso && ricorso > oggi) voce('no', 'La data del ricorso è nel futuro', 'Controlla la data in cui hai depositato il ricorso.', 'data_ricorso');
  else if (ricorso && ['nomina', 'capire'].includes(obiettivo)) {
    scad('decreto', aggiungiGiorni(ricorso, N.giorni_decreto), 'Il giudice decide entro 60 giorni dal ricorso', `${R.sessanta_giorni.testo} È un termine per il giudice: se passa, il ricorso resta valido e puoi chiedere notizie in cancelleria.`, 'sessanta_giorni', { per_te: false });
  }
  const comunicazione = data(s.data_comunicazione);
  if (comunicazione && comunicazione <= oggi) {
    usa('feriale', 'computo');
    scad('reclamo', scadenza(comunicazione, N.giorni_reclamo, { slitta: true, sabato: true }), 'Ultimo giorno per il reclamo contro il decreto', `${R.reclamo.testo} ${R.feriale.testo} ${R.computo.testo}`, 'reclamo', { importante: true });
  }
  if (obiettivo === 'in_corso') {
    usa('rendiconto', 'autorizzazioni', 'notaio', 'vendita', 'doveri', 'dieci_anni', 'modifica', 'norme_tutela');
    const pr = prossimoRendiconto(s.data_nomina, s.cadenza, opz.oggi);
    if (pr) scad('rendiconto', pr, 'Prossimo rendiconto al giudice tutelare', `${R.rendiconto.testo} La cadenza esatta è scritta nel decreto di nomina: se è diversa, conta quella.`, 'rendiconto', { importante: true });
    else voce('dato', 'Quando ti hanno nominato?', 'Dalla data del decreto calcolo la scadenza del rendiconto.', 'data_nomina', 'rendiconto');
  }
  if (obiettivo === 'revoca') {
    usa('revoca', 'conto_finale', 'modifica');
    const fine = data(s.data_fine);
    if (fine) scad('conto_finale', aggiungiMesi(fine, N.mesi_conto_finale), 'Ultimo giorno per il conto finale', R.conto_finale.testo, 'conto_finale', { importante: true });
  }

  // ---------- poteri da chiedere ----------
  if (['nomina', 'capire'].includes(obiettivo)) {
    usa('contenuto_decreto', 'effetti');
    for (const b of bisogni) e.poteri.push({ id: b, testo: BISOGNI[b][1] });
  }

  // ---------- passi ----------
  const nomeTrib = e.tribunale ? `${e.tribunale.nome}${e.tribunale.sede ? ` (${e.tribunale.sede.nome.split(' - ')[1]})` : ''}` : 'tribunale del Comune della persona';
  if (obiettivo === 'designare') {
    passo('Scegli la persona e parlane con lei', 'Deve essere una persona di cui ti fidi e che accetta. Puoi indicare anche una seconda persona, se la prima non potesse.', 'designazione');
    passo('Vai dal notaio', `${R.designazione.testo} Puoi portare la bozza preparata qui e scrivere cosa ti sta a cuore (dove vuoi vivere, chi vuoi vicino, come usare i tuoi soldi).`, 'designazione', { lettera: 'designazione' });
    passo('Dai una copia a chi hai scelto e ai familiari', 'Quando servirà, la copia va allegata al ricorso al giudice tutelare.', 'designazione');
    passo('Per le cure, pensa anche alle DAT', R.dat.testo, 'dat', { link: 'sanita' });
    e.lettere.push('designazione');
    e.collegamenti.push({ strumento: 'sanita', titolo: 'Sanità: i tuoi diritti', testo: 'Le DAT con il fiduciario, con il modulo da stampare.' });
  } else if (obiettivo === 'in_corso') {
    passo('Giuramento e primi passi', `${R.giuramento.testo} Porta copia del decreto a banca, Poste, INPS e uffici che seguono la persona.`, 'giuramento');
    passo('Tieni i conti', `${R.rendiconto.testo} Conserva ricevute ed estratti conto.`, 'rendiconto');
    passo('Per gli atti importanti chiedi prima l\'autorizzazione', `${R.autorizzazioni.testo} ${R.notaio.testo}`, 'autorizzazioni', { dove: `Giudice tutelare del ${nomeTrib}, oppure il notaio che stipula l'atto` });
    passo('Ascolta la persona', R.doveri.testo, 'doveri');
    passo('Se serve cambiare il decreto', `${R.modifica.testo} Fai un'istanza scritta al giudice tutelare spiegando cosa è cambiato.`, 'modifica');
  } else if (obiettivo === 'revoca') {
    passo('Scrivi un\'istanza motivata al giudice tutelare', R.revoca.testo, 'revoca', { dove: `Giudice tutelare del ${nomeTrib}` });
    passo('Alla fine dell\'incarico: il conto finale', R.conto_finale.testo, 'conto_finale');
  } else if (!obiettivo) {
    // niente passi finché non so cosa ti serve
  } else if (leg.puo !== false) {
    if (s.servizi_seguono === true || chi === 'servizi') passo('Chiedi ai servizi sociali una relazione', 'Una relazione dei servizi che seguono la persona aiuta il giudice a capire i bisogni. Puoi chiederla con la lettera pronta qui sotto.', 'servizi_obbligo', { lettera: 'servizi' });
    passo('Prepara i documenti', 'L\'elenco è qui sotto. Il certificato del medico è il più importante: deve dire la malattia, cosa la persona riesce a fare da sola e se può venire in tribunale.', 'contenuto_ricorso');
    passo('Completa e firma il ricorso', `Il ricorso pronto è qui sotto: completa i campi tra parentesi quadre. ${R.contenuto_ricorso.testo}`, 'contenuto_ricorso', { lettera: 'ricorso' });
    usa('forma_ricorso', 'rito');
    passo('Deposita il ricorso', `Nella cancelleria della volontaria giurisdizione (giudice tutelare) del ${nomeTrib}, di persona oppure nei modi indicati sul sito del tribunale. Porta una copia in più da farti timbrare. Chiedi se vanno pagati i ${N.anticipazione_forfettaria} euro per le notifiche.`, 'anticipazione', { dove: e.tribunale ? `${e.tribunale.nome}, ${e.tribunale.indirizzo}${e.tribunale.citta ? `, ${e.tribunale.citta}` : ''}` : undefined });
    passo('Notifica, se il giudice lo chiede', R.notifica.testo, 'notifica');
    passo('L\'udienza', `${R.audizione.testo} ${R.esame.testo}`, 'audizione');
    passo('Il decreto', `${R.sessanta_giorni.testo} ${R.contenuto_decreto.testo} ${R.pubblicita.testo}`, 'sessanta_giorni');
    usa('pubblicita', 'reclamo', 'feriale');
    passo('Se non sei d\'accordo con il decreto', `${R.reclamo.testo} ${R.feriale.testo}`, 'reclamo');
    passo('Dopo la nomina', `${R.giuramento.testo} ${R.rendiconto.testo} ${R.autorizzazioni.testo.split(':')[0]}.`, 'rendiconto');
    usa('giuramento', 'autorizzazioni', 'norme_tutela');
    if (serve !== false || obiettivo === 'nomina') e.lettere.push('ricorso', 'allegati');
    if (!['servizi', 'se_stesso'].includes(chi)) e.lettere.push('servizi');
  } else {
    passo('Segnala la situazione ai servizi sociali', `${R.servizi_obbligo.testo} La lettera pronta è qui sotto.`, 'servizi_obbligo', { lettera: 'servizi', dove: 'Servizi sociali del Comune in cui vive la persona (protocollo o PEC del Comune)' });
    passo('Oppure avvisa il pubblico ministero', `Puoi scrivere alla Procura della Repubblica presso il ${e.tribunale ? e.tribunale.nome.replace('Tribunale', 'tribunale') : 'tribunale competente'}: il pubblico ministero può presentare il ricorso.`, 'chi_puo');
  }

  // ---------- documenti da allegare ----------
  if (['nomina', 'capire'].includes(obiettivo) && leg.puo !== false) {
    e.documenti.push(
      'Copia del documento d\'identità e del codice fiscale di chi presenta il ricorso',
      'Copia del documento d\'identità e del codice fiscale della persona da aiutare',
      'Certificato di residenza e stato di famiglia della persona (o autocertificazione, se il tribunale la accetta)',
      'Certificato o relazione del medico, recente: la malattia, cosa la persona riesce a fare da sola, se può venire in tribunale',
    );
    if (s.invalidita === true) e.documenti.push('Verbale di invalidità civile o di handicap (legge 104), se c\'è');
    e.documenti.push('Un riepilogo di redditi e beni: pensioni, conti, immobili, debiti (serve al giudice per fissare poteri e limiti di spesa)');
    if (s.servizi_seguono === true || chi === 'servizi') e.documenti.push('Relazione dei servizi sociali o sanitari che seguono la persona');
    if (s.designato === true) e.documenti.push('Atto con cui la persona ha designato il suo amministratore (dal notaio)');
    if (s.dat === true) e.documenti.push('Copia delle DAT, se ci sono');
    if (s.proposto === 'familiare') e.documenti.push('Dichiarazione di disponibilità della persona proposta come amministratore, con copia del suo documento');
    if (s.urgente === true) e.documenti.push('I documenti dell\'urgenza: per esempio la lettera della banca, la proposta di vendita, la data del ricovero, l\'eredità aperta');
    if (s.procura === 'generale' || s.procura === 'speciale') e.documenti.push('Copia della procura già firmata, se c\'è');
    e.documenti.push(`Ricevuta del pagamento dei ${N.anticipazione_forfettaria} euro per le notifiche, se la cancelleria lo chiede`);
  }

  // ---------- professionista ----------
  if (s.contrasti === true) e.professionista.push('In famiglia non siete d\'accordo su chi debba fare l\'amministratore o su cosa fare: puoi presentare il ricorso da solo, ma un avvocato può aiutarti a preparare l\'udienza.');
  if (straordinari.includes('casa') && obiettivo !== 'designare') e.professionista.push('Per vendere o comprare un immobile serve l\'autorizzazione del giudice tutelare o del notaio che stipula: chiedi al notaio come preparare la richiesta.');

  // ---------- avvisi ----------
  usa('tpmf');
  e.avvisi.push(`Il procedimento segue dal ${giorno(N.rito_dal)} le regole del rito unificato per persone e famiglie (riforma Cartabia): il reclamo va al tribunale, non più alla corte d'appello. ${R.tpmf.testo}`);
  if (['nomina', 'capire', 'in_corso', 'revoca'].includes(obiettivo)) e.avvisi.push(`La legge di bilancio 2027 è in approvazione: l'anticipazione forfettaria di ${N.anticipazione_forfettaria} euro e i diritti di copia possono cambiare dal 1° gennaio 2027. Le regole del codice civile non cambiano.`);

  // collegamenti
  if (bisogni.includes('eredita')) e.collegamenti.push({ strumento: 'eredita', titolo: 'Un\'eredità: cosa fare e entro quando', testo: 'Le scadenze dell\'eredità: per chi ha un amministratore servono un\'autorizzazione e, spesso, il beneficio d\'inventario.' });
  if (bisogni.includes('pratiche') || s.condizione === 'demenza' || s.condizione === 'intellettiva') e.collegamenti.push({ strumento: 'disabilita', titolo: 'Disabilità: permessi e agevolazioni', testo: 'Invalidità, accompagnamento, legge 104 e permessi per chi assiste.' });
  if (bisogni.includes('cure') || obiettivo === 'designare') e.collegamenti.push({ strumento: 'sanita', titolo: 'Sanità: i tuoi diritti', testo: 'Le DAT, la cartella clinica, il Fascicolo sanitario con la delega.' });

  e.verdetto = verdetto(e, { obiettivo, chi, leg, capisce, bisogni, serve, eta, s });
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return chiudi(e, usate);
}

function verdetto(e, { obiettivo, chi, leg, capisce, bisogni, serve, eta, s }) {
  const t = e.tribunale;
  const dove = t ? `Il ricorso va al giudice tutelare del ${t.nome}.` : '';
  if (!obiettivo) return { tono: 'dato', titolo: 'Inizia da qui', testo: 'Dimmi cosa ti serve e chi sei rispetto alla persona: ti dico se serve l\'amministratore di sostegno, dove chiederlo e cosa scrivere.' };
  if (obiettivo === 'designare') {
    if (chi && chi !== 'se_stesso') return { tono: 'forse', titolo: 'Può farlo solo la persona interessata', testo: 'Chi vuole scegliere oggi il suo futuro amministratore va dal notaio di persona. Tu puoi aiutarla a prepararsi.' };
    return { tono: 'si', titolo: 'Puoi scegliere oggi chi ti aiuterà domani', testo: 'Si fa dal notaio, con un atto pubblico o una firma autenticata. Il giudice se ne discosta solo per gravi motivi. Puoi cambiarla quando vuoi, nello stesso modo.' };
  }
  if (eta !== null && eta < 17) return { tono: 'no', titolo: 'Per un minorenne si chiede dai 17 anni', testo: `${R.minore.testo}` };
  if (obiettivo === 'in_corso') {
    const r = e.scadenze.find((x) => x.id === 'rendiconto');
    return { tono: 'si', titolo: r ? `Prossimo rendiconto entro il ${giorno(r.data)}` : 'Cosa fa l\'amministratore', testo: 'Tieni i conti e presentali al giudice con la cadenza del decreto. Per vendere, comprare, accettare eredità o fare cause chiedi prima l\'autorizzazione al giudice tutelare (o, per gli atti dal notaio, al notaio).' };
  }
  if (obiettivo === 'revoca') return { tono: 'si', titolo: 'Si chiede al giudice tutelare con un\'istanza motivata', testo: `${R.revoca.testo} ${dove}`.trim() };
  if (leg.puo === false) return { tono: 'forse', titolo: 'Segnala la situazione ai servizi sociali', testo: 'Il ricorso lo possono presentare la persona, i familiari stretti, il convivente e il pubblico ministero. Tu puoi segnalare: i servizi sociali devono presentarlo o avvisare il pubblico ministero.' };
  if (serve === null) return { tono: 'dato', titolo: 'Ancora due risposte', testo: 'Dimmi se la persona capisce e può firmare, e cosa c\'è da fare per lei: ti dico se basta una procura o serve l\'amministratore.' };
  if (serve === false) {
    const testo = capisce === 'si'
      ? 'Finché la persona capisce e può firmare, una procura, una delega o le DAT possono bastare. Se vuole, può anche scegliere oggi il suo futuro amministratore. L\'amministratore di sostegno si può chiedere lo stesso, anche dalla persona stessa.'
      : 'Con quello che c\'è già (procura, conto cointestato, DAT) per ora il bisogno può essere coperto, con i limiti scritti qui sotto. Appena serve un atto in più, serve l\'amministratore.';
    return { tono: 'forse', titolo: 'Forse per ora basta altro', testo };
  }
  const urg = s.urgente === true ? ' Nel ricorso chiedi i provvedimenti urgenti.' : '';
  return { tono: 'si', titolo: 'Serve l\'amministratore di sostegno', testo: `${capisce === 'si' ? 'La persona capisce, ma ha bisogno di protezione da spese o raggiri: una procura non basta.' : 'La persona non può più firmare da sola quello che serve.'} Il ricorso si presenta senza avvocato e senza contributo unificato; il giudice decide entro 60 giorni.${dove ? ' ' + dove : ''}${urg}` };
}

function chiudi(e, usate) {
  const fonti = [];
  for (const id of usate) {
    const r = R[id];
    if (r) fonti.push({ id, titolo: r.norma.titolo, url: r.norma.url });
  }
  if (e.tribunale) fonti.push({ id: 'giustizia_map', titolo: `${TRIB.fonte} (letta il ${giorno(TRIB.letto)})`, url: TRIB.url });
  e.fonti = [...new Map(fonti.map((f) => [f.titolo + f.url, f])).values()];
  e.professionista = [...new Set(e.professionista)];
  e.lettere = [...new Set(e.lettere)];
  e.collegamenti = [...new Map(e.collegamenti.map((c) => [c.strumento, c])).values()];
  return e;
}

// ---------- testo semplice ----------

const segno = { si: 'Sì', forse: 'Attenzione', no: 'No', dato: 'Serve un dato' };

/** L'esito in testo semplice (per il server MCP e per chi copia). */
export function testo(e) {
  if (!e?.verdetto) return '';
  const righe = [e.verdetto.titolo, e.verdetto.testo];
  if (e.legittimazione) righe.push('', `Chi può chiedere: ${e.legittimazione.testo}`);
  if (e.tribunale) {
    const t = e.tribunale;
    righe.push('', `Dove: giudice tutelare del ${t.nome}${t.sede ? ` (${t.sede.nome})` : ''}, ${t.indirizzo}${t.citta ? `, ${t.cap ? t.cap + ' ' : ''}${t.citta}` : ''}.${t.pec ? ` PEC ${t.pec}.` : ''}${t.email ? ` Email ${t.email}.` : ''}${t.tel_volontaria ? ` Volontaria giurisdizione: ${t.tel_volontaria}.` : ''}`);
  }
  if (e.scadenze.length) righe.push('', 'Scadenze:', ...e.scadenze.map((s) => `- ${giorno(s.data)}${s.scaduta ? ' (passata)' : ''}: ${s.titolo}. ${s.testo}`));
  if (e.voci.length) righe.push('', 'Da sapere:', ...e.voci.map((v) => `- [${segno[v.esito] || v.esito}] ${v.titolo}. ${v.spiegazione}`));
  if (e.alternative.length) righe.push('', 'Le alternative e i loro limiti:', ...e.alternative.map((a) => `- ${a.titolo}${a.basta === true ? ' (può bastare)' : a.basta === false ? ' (non basta)' : ''}: ${a.testo}`));
  if (e.costi.length) righe.push('', 'Costi:', ...e.costi.map((c) => `- ${c.titolo}: ${c.importo === 0 ? 'niente' : c.importo ? `${c.importo} euro` : 'secondo la cancelleria'}. ${c.testo}`));
  if (e.poteri.length) righe.push('', 'Poteri da chiedere nel ricorso:', ...e.poteri.map((p) => `- ${p.testo}`));
  if (e.passi.length) righe.push('', 'I passi:', ...e.passi.map((p, i) => `${i + 1}. ${p.titolo}. ${p.testo}${p.dove ? ` Dove: ${p.dove}.` : ''}`));
  if (e.documenti.length) righe.push('', 'Documenti da allegare:', ...e.documenti.map((d) => `- ${d}`));
  if (e.professionista.length) righe.push('', 'Quando può servire un avvocato o un notaio:', ...e.professionista.map((p) => `- ${p}`));
  if (e.avvisi.length) righe.push('', ...e.avvisi);
  if (e.fonti.length) righe.push('', `Fonti verificate il ${giorno(e.verificato)}:`, ...e.fonti.map((f) => `- ${f.titolo}: ${f.url}`));
  righe.push('', 'Informazioni sulle regole, non un parere legale: decide il giudice tutelare, le firme sono tue.');
  return righe.join('\n');
}

// ---------- «Per te» ----------

/** Il riquadro per «Per te» (gruppo «diritti»): il giudice tutelare del tuo Comune. */
export function riquadroPerTe(istat) {
  const t = tribunaleDi(istat);
  if (!t) return null;
  return {
    id: 'amministratore-sostegno', gruppo: 'diritti', etichetta: 'Giudice tutelare',
    titolo: t.nome,
    testo: `Qui si chiede l'amministratore di sostegno per chi vive nel tuo Comune: senza avvocato e senza contributo unificato. ${t.indirizzo}${t.citta ? `, ${t.citta}` : ''}.${t.pec ? ` PEC ${t.pec}.` : ''}`,
    tono: null,
    azioni: [{ strumento: 'amministratore-sostegno', ancora: `istat=${String(istat).padStart(6, '0')}`, testo: 'Prepara il ricorso' }],
    fonte: `${TRIB.fonte}; codice civile, art. 404`,
  };
}
