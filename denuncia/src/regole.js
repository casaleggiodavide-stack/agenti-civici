// Regole di «Denuncia e querela». Funzioni pure, senza DOM: le usano la pagina, i test, lo sportello
// e il server MCP. Ogni termine e ogni regola di procedibilità viene da denuncia/dati/fonti.json
// (codice penale e di procedura penale nel testo vigente letto su Normattiva il 13/12/2026, con le
// modifiche del d.lgs. 150/2022, del d.lgs. 31/2024, del d.l. 48/2025 e delle leggi sulla violenza
// di genere; Polizia di Stato, Carabinieri, Dipartimento per le pari opportunità e 1522 letti lo stesso
// giorno; vedi scripts/denuncia-dati.py e l'elenco dei siti e dei robots.txt in fonti.json).
//
//   valutaDenuncia(r, { oggi })   procedibilità, termine della querela, dove presentarla, cosa scrivere,
//                                 prove, diritti, archiviazione e opposizione, violenza e stalking, fonti
//   procedibilita(r)              d'ufficio, a querela, «dipende» o non è reato, con il perché
//   termineQuerela(r, mesi)       la data in cui scade la querela (art. 124 e art. 14 c.p.)
//   termineOpposizione(r)         i 20 o 30 giorni dall'avviso di archiviazione (art. 408 c.p.p.)
//   contestoViolenza(r)           se mostrare in testa la sezione «Violenza e stalking»
//   testo(esito)                  l'esito in testo semplice (per il server MCP)
//
// Tool MCP proposto: denuncia_querela({ fatto, furto_modo, truffa_tipo, truffa_pericolo, truffa_debolezza,
//   accesso_soldi, accesso_identita, minaccia_modo, ferite, aggressione_armi, sanitario, danno_cosa,
//   danno_violenza, diffamazione_tipo, domicilio_violenza, domicilio_furto, minacce_gravi, persona, autore,
//   ammonito, data_conoscenza, presentata, data_presentazione, chiesto_avviso, avviso, data_avviso, oggi })
//   → testo(valutaDenuncia(...))

import FONTI from './dati/fonti.js';
import { data, iso, aggiungiGiorni, oggi as oggiDi, giorniTra, scadenza as scadenzaGiorni } from './comune/date.js';

export const VERIFICATO = FONTI.verificato;
export { FONTI };
const R = FONTI.regole;

// ---------- le scelte del questionario ----------

export const FATTI = [
  ['furto', 'Un furto: mi hanno rubato qualcosa'],
  ['truffa', 'Una truffa o una frode, anche online'],
  ['minacce', 'Minacce'],
  ['aggressione', 'Un\'aggressione: botte, spinte, ferite'],
  ['danneggiamento', 'Mi hanno rotto o rovinato qualcosa'],
  ['diffamazione', 'Offese alla mia reputazione, anche online'],
  ['domicilio', 'Sono entrati in casa mia senza permesso'],
  ['stalking', 'Mi perseguita: messaggi, telefonate, appostamenti ripetuti'],
  ['molestie', 'Una molestia al telefono o in un luogo pubblico'],
  ['violenza_famiglia', 'Violenza in famiglia o dal partner, ripetuta nel tempo'],
  ['violenza_sessuale', 'Violenza sessuale'],
  ['immagini', 'Hanno diffuso mie foto o video intimi'],
  ['appropriazione', 'Si è tenuto soldi o cose che gli avevo affidato'],
];
export const MODI_FURTO = [
  ['casa', 'Entrando in casa, in cantina, in garage o in un altro luogo dove abito'],
  ['strappo', 'Strappandomi qualcosa di mano o di dosso (scippo)'],
  ['borseggio', 'Senza che me ne accorgessi, addosso a me: telefono, portafoglio, carte, documenti'],
  ['rapina', 'Con violenza o minacce'],
  ['strada', 'Dall\'auto, dalla bici o da una cosa lasciata in strada o in un luogo pubblico'],
  ['altro', 'In un altro modo (al lavoro, in un negozio, da una persona di fiducia)'],
];
export const TIPI_TRUFFA = [
  ['raggiro', 'Mi hanno convinto con un inganno a pagare o a dare qualcosa'],
  ['accesso', 'Hanno usato il mio conto, la mia carta o un mio account senza che lo sapessi'],
];
export const FERITE = [
  ['nessuna', 'Nessuna ferita: schiaffi, spinte, colpi senza conseguenze'],
  ['lievi', 'Ferite con una prognosi fino a 40 giorni'],
  ['gravi', 'Prognosi oltre 40 giorni, pericolo di vita o danni permanenti'],
  ['non_so', 'Non lo so ancora'],
];
export const COSE_DANNEGGIATE = [
  ['strada', 'Una cosa lasciata in strada o in un luogo pubblico: auto, moto, bici'],
  ['pubblica', 'Un edificio pubblico, un immobile in centro storico o in un cantiere'],
  ['privata', 'Una cosa in casa o in un luogo privato'],
];
export const DIFFAMAZIONI = [
  ['altri', 'Detto o scritto ad altre persone: social, chat di gruppo, recensioni, in pubblico'],
  ['a_me', 'Detto o scritto solo a me, anche in un messaggio privato'],
];
export const INGRESSI = [
  ['no', 'Senza violenza'],
  ['cose', 'Forzando porte, finestre o serrature'],
  ['persone', 'Con violenza contro qualcuno, o con un\'arma in vista'],
];
export const PERSONE = [
  ['adulto', 'Una persona maggiorenne (io o un\'altra persona)'],
  ['minore', 'Un minorenne'],
  ['incapace', 'Una persona che per età avanzata o malattia non può difendersi'],
  ['disabile', 'Una persona con disabilità riconosciuta (legge 104)'],
];
export const AUTORI = [
  ['partner', 'Il partner o un ex partner'],
  ['famiglia', 'Un familiare o una persona che vive con me'],
  ['conoscente', 'Una persona che conosco'],
  ['sconosciuto', 'Una persona che non conosco'],
  ['ignoto', 'Non so chi è stato'],
];

const NOMI_REATI = {
  furto: ['Furto', 'art. 624 c.p.'],
  furto_casa: ['Furto in abitazione, con strappo o con destrezza', 'art. 624-bis c.p.'],
  rapina: ['Rapina', 'art. 628 c.p.'],
  truffa: ['Truffa', 'art. 640 c.p.'],
  frode_informatica: ['Frode informatica', 'art. 640-ter c.p.'],
  appropriazione: ['Appropriazione indebita', 'art. 646 c.p.'],
  minaccia: ['Minaccia', 'art. 612 c.p.'],
  percosse: ['Percosse', 'art. 581 c.p.'],
  lesioni: ['Lesioni personali', 'art. 582 c.p.'],
  danneggiamento: ['Danneggiamento', 'art. 635 c.p.'],
  danno_civile: ['Danno a cose (illecito civile)', 'd.lgs. 7/2016, art. 4'],
  diffamazione: ['Diffamazione', 'art. 595 c.p.'],
  ingiuria: ['Ingiuria (illecito civile)', 'd.lgs. 7/2016, art. 4'],
  domicilio: ['Violazione di domicilio', 'art. 614 c.p.'],
  stalking: ['Atti persecutori, o stalking', 'art. 612-bis c.p.'],
  molestia: ['Molestia o disturbo alle persone', 'art. 660 c.p.'],
  maltrattamenti: ['Maltrattamenti contro familiari e conviventi', 'art. 572 c.p.'],
  violenza_sessuale: ['Violenza sessuale', 'art. 609-bis c.p.'],
  immagini: ['Diffusione illecita di immagini o video sessualmente espliciti', 'art. 612-ter c.p.'],
};

// ---------- utilità ----------

const fonte = (id) => (R[id] ? { id, titolo: R[id].norma.titolo, url: R[id].norma.url } : null);
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
const lungo = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ');
const lungoIso = (s) => lungo(data(s));
const entro = (s) => { const t = lungoIso(s); return /^(8|11) /.test(t) ? `entro l'${t}` : `entro il ${t}`; };
const vero = (x) => x === true || x === 'si';
const etichetta = (lista, v) => lista.find(([k]) => k === v)?.[1] || '';

/** Aggiunge mesi secondo il calendario comune: 30 novembre + 3 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

/** Il fatto riguarda la violenza di genere, domestica o lo stalking? Allora la sezione va in testa e non si salva nulla. */
export function contestoViolenza(r = {}) {
  if (['stalking', 'violenza_famiglia', 'violenza_sessuale', 'immagini'].includes(r.fatto)) return true;
  return ['partner', 'famiglia'].includes(r.autore) && ['aggressione', 'minacce', 'domicilio', 'danneggiamento', 'molestie'].includes(r.fatto);
}
const domestica = (r) => ['partner', 'famiglia'].includes(r.autore);

// ---------- procedibilità ----------

/**
 * Si procede d'ufficio o a querela?
 * @returns {{ esito: 'querela'|'ufficio'|'dipende'|'non_reato'|null, reato, regole: string[], motivi: string[],
 *            mesi: number|null, cautela: boolean, irrevocabile: boolean, soloProcessuale: boolean, mancano: string[] }}
 *   cautela: probabilmente d'ufficio, ma conviene presentare comunque querela entro il termine.
 */
export function procedibilita(r = {}) {
  const p = { esito: null, reato: null, regole: [], motivi: [], mesi: null, cautela: false, irrevocabile: false, soloProcessuale: false, mancano: [] };
  const incapace = r.persona === 'incapace';
  const minore = r.persona === 'minore';
  const ammonito = vero(r.ammonito);
  const fine = (esito, reato, regole, motivo, extra = {}) => {
    Object.assign(p, { esito, reato, regole: [...p.regole, ...regole] }, extra);
    if (motivo) p.motivi.unshift(motivo);
    if ((esito === 'querela' || esito === 'dipende' || p.cautela) && p.mesi === null) p.mesi = R.cp124.mesi;
    return p;
  };
  if (!r.fatto) { p.mancano.push('fatto'); return p; }
  if (minore) { p.motivi.push(R.cp120.testo); p.regole.push('cp120'); }

  switch (r.fatto) {
    case 'furto': {
      const m = r.furto_modo;
      if (m === 'rapina') return fine('ufficio', 'rapina', ['rapina', 'cpp50'], R.rapina.testo);
      if (['casa', 'strappo', 'borseggio'].includes(m)) {
        const motivo = m === 'borseggio' ? `${R.furto_casa.testo} Se ti hanno preso solo contanti, senza un danno di rilevante gravità, torna il furto semplice e serve la querela: nel dubbio presentala entro tre mesi.` : R.furto_casa.testo;
        return fine('ufficio', 'furto_casa', ['furto_casa', 'cpp50'], motivo, { cautela: m === 'borseggio' });
      }
      if (!m) p.mancano.push('furto_modo');
      if (incapace) return fine('ufficio', 'furto', ['furto'], 'La persona offesa è incapace per età o per infermità: si procede d\'ufficio.');
      return fine('querela', 'furto', ['furto'], R.furto.testo);
    }
    case 'truffa': {
      if (!r.truffa_tipo) p.mancano.push('truffa_tipo');
      if (r.truffa_tipo === 'accesso') {
        const soldi = vero(r.accesso_soldi), id = vero(r.accesso_identita);
        if (soldi || id || vero(r.truffa_debolezza) || incapace) {
          return fine('ufficio', 'frode_informatica', ['frode_informatica', 'cpp50'], `${R.frode_informatica.testo} Nel tuo caso ${soldi ? 'sono stati trasferiti soldi' : id ? 'è stata usata la tua identità digitale' : 'hanno approfittato della tua condizione'}. Può trattarsi anche di altri reati (per esempio l'uso indebito di carte di pagamento): la qualificazione la fa il pubblico ministero. Per sicurezza presenta comunque querela entro tre mesi.`, { cautela: true });
        }
        if (r.accesso_soldi === undefined) p.mancano.push('accesso_soldi');
        return fine('querela', 'frode_informatica', ['frode_informatica'], R.frode_informatica.testo);
      }
      if (vero(r.truffa_pericolo)) return fine('ufficio', 'truffa', ['truffa', 'cpp50'], `${R.truffa.testo} Ti hanno fatto temere un pericolo o credere a un ordine dell'Autorità: si procede d'ufficio.`);
      if (vero(r.truffa_debolezza) || incapace) {
        return fine('ufficio', 'truffa', ['truffa', 'cpp50'], `${R.truffa.testo} Se il pubblico ministero riconosce che hanno approfittato della tua età o della tua condizione, si procede d'ufficio: è una valutazione sua, quindi presenta comunque querela entro tre mesi.`, { cautela: true });
      }
      return fine('querela', 'truffa', ['truffa'], R.truffa.testo);
    }
    case 'appropriazione':
      return fine('querela', 'appropriazione', ['appropriazione'], R.appropriazione.testo);
    case 'minacce': {
      if (vero(r.minaccia_modo)) return fine('ufficio', 'minaccia', ['minaccia', 'cpp50'], `${R.minaccia.testo} Nel tuo caso la minaccia è arrivata in uno di questi modi: si procede d'ufficio.`);
      if (incapace) return fine('ufficio', 'minaccia', ['minaccia'], 'La persona minacciata è incapace per età o per infermità: si procede d\'ufficio.');
      if (ammonito && domestica(r) && vero(r.minacce_gravi)) return fine('ufficio', 'minaccia', ['minaccia', 'ammonito'], R.ammonito.testo);
      if (r.minaccia_modo === undefined) p.mancano.push('minaccia_modo');
      return fine('querela', 'minaccia', ['minaccia'], R.minaccia.testo);
    }
    case 'aggressione': {
      const f = r.ferite;
      if (!f) p.mancano.push('ferite');
      if (f === 'nessuna') {
        if (vero(r.sanitario)) return fine('ufficio', 'percosse', ['percosse'], `${R.percosse.testo} Eri al lavoro nella sanità o nel soccorso: si procede d'ufficio.`);
        if (ammonito && domestica(r)) return fine('ufficio', 'percosse', ['percosse', 'ammonito'], R.ammonito.testo);
        return fine('querela', 'percosse', ['percosse'], R.percosse.testo);
      }
      if (f === 'gravi') return fine('ufficio', 'lesioni', ['lesioni', 'lesioni_gravi', 'cpp50'], `${R.lesioni_gravi.testo} In questi casi si procede d'ufficio.`);
      if (vero(r.aggressione_armi)) return fine('ufficio', 'lesioni', ['lesioni'], `${R.lesioni.testo} Nel tuo caso c'erano armi, oggetti, più persone o il volto coperto: si procede d'ufficio.`);
      if (vero(r.sanitario)) return fine('ufficio', 'lesioni', ['lesioni'], `${R.lesioni.testo} Eri al lavoro nella sanità, nella scuola o nel soccorso: si procede d'ufficio.`);
      if (ammonito && domestica(r) && f === 'lievi') return fine('ufficio', 'lesioni', ['lesioni', 'ammonito'], R.ammonito.testo);
      if (f === 'non_so') return fine('dipende', 'lesioni', ['lesioni', 'lesioni_gravi'], `${R.lesioni.testo} Se la prognosi supera i ${R.lesioni_gravi.giorni} giorni si procede d'ufficio. Finché non lo sai, presenta querela entro tre mesi.`);
      if (incapace) return fine('dipende', 'lesioni', ['lesioni'], 'La vittima è incapace per età o per infermità: se la malattia dura più di venti giorni si procede d\'ufficio, altrimenti serve la querela. Presentala entro tre mesi.');
      return fine('querela', 'lesioni', ['lesioni'], R.lesioni.testo);
    }
    case 'danneggiamento': {
      const c = r.danno_cosa;
      if (!c) p.mancano.push('danno_cosa');
      if (c === 'pubblica') return fine('ufficio', 'danneggiamento', ['danneggiamento', 'cpp50'], R.danneggiamento.testo);
      if (incapace && (c === 'strada' || vero(r.danno_violenza))) return fine('ufficio', 'danneggiamento', ['danneggiamento'], 'La persona offesa è incapace per età o per infermità: si procede d\'ufficio.');
      if (ammonito && domestica(r) && (c === 'strada' || vero(r.danno_violenza))) return fine('ufficio', 'danneggiamento', ['danneggiamento', 'ammonito'], R.ammonito.testo);
      if (c === 'strada' || vero(r.danno_violenza)) return fine('querela', 'danneggiamento', ['danneggiamento'], R.danneggiamento.testo);
      if (c === 'privata' && r.danno_violenza === false) return fine('non_reato', 'danno_civile', ['danneggiamento', 'danno_civile'], R.danno_civile.testo, { mesi: null });
      if (c === 'privata') p.mancano.push('danno_violenza');
      return fine('dipende', 'danneggiamento', ['danneggiamento', 'danno_civile'], `${R.danneggiamento.testo} ${R.danno_civile.testo}`);
    }
    case 'diffamazione': {
      if (r.diffamazione_tipo === 'a_me') return fine('non_reato', 'ingiuria', ['danno_civile', 'diffamazione'], `${R.danno_civile.testo} Se l'offesa è stata letta o sentita anche da altre persone, è diffamazione e serve la querela.`, { mesi: null });
      if (!r.diffamazione_tipo) p.mancano.push('diffamazione_tipo');
      return fine('querela', 'diffamazione', ['diffamazione'], R.diffamazione.testo);
    }
    case 'domicilio': {
      if (vero(r.domicilio_furto)) return fine('ufficio', 'furto_casa', ['furto_casa', 'domicilio', 'cpp50'], `Hanno anche portato via qualcosa: ${R.furto_casa.testo.charAt(0).toLowerCase()}${R.furto_casa.testo.slice(1)}`);
      if (r.domicilio_violenza === 'persone') return fine('ufficio', 'domicilio', ['domicilio'], `${R.domicilio.testo} Nel tuo caso c'è stata violenza alle persone o un'arma in vista.`);
      if (r.domicilio_violenza === 'cose' && incapace) return fine('ufficio', 'domicilio', ['domicilio'], 'Violenza sulle cose contro una persona incapace per età o per infermità: si procede d\'ufficio.');
      if (ammonito && domestica(r)) return fine('ufficio', 'domicilio', ['domicilio', 'ammonito'], R.ammonito.testo);
      if (!r.domicilio_violenza) p.mancano.push('domicilio_violenza');
      return fine('querela', 'domicilio', ['domicilio'], R.domicilio.testo);
    }
    case 'stalking': {
      if (minore || r.persona === 'disabile') return fine('ufficio', 'stalking', ['stalking'], `${R.stalking.testo} La vittima è minorenne o una persona con disabilità: si procede d'ufficio.`);
      if (ammonito) return fine('ufficio', 'stalking', ['stalking', 'ammonito'], R.ammonito.testo);
      return fine('querela', 'stalking', ['stalking', 'ammonimento_stalking'], R.stalking.testo, { mesi: R.stalking.mesi, soloProcessuale: true, irrevocabile: vero(r.minacce_gravi) });
    }
    case 'immagini': {
      if (['incapace', 'disabile'].includes(r.persona)) return fine('ufficio', 'immagini', ['immagini'], `${R.immagini.testo} Se il pubblico ministero riconosce la condizione di inferiorità fisica o psichica si procede d'ufficio: presenta comunque querela entro sei mesi.`, { cautela: true, mesi: R.immagini.mesi, soloProcessuale: true });
      if (ammonito) return fine('ufficio', 'immagini', ['immagini', 'ammonito'], R.ammonito.testo);
      return fine('querela', 'immagini', ['immagini'], R.immagini.testo, { mesi: R.immagini.mesi, soloProcessuale: true });
    }
    case 'violenza_famiglia':
      return fine('ufficio', 'maltrattamenti', ['maltrattamenti', 'cpp50'], R.maltrattamenti.testo);
    case 'violenza_sessuale': {
      if (minore) return fine('ufficio', 'violenza_sessuale', ['violenza_sessuale'], `${R.violenza_sessuale.testo} La vittima è minorenne: si procede d'ufficio.`);
      return fine('querela', 'violenza_sessuale', ['violenza_sessuale'], R.violenza_sessuale.testo, { mesi: R.violenza_sessuale.mesi, irrevocabile: true });
    }
    case 'molestie': {
      if (incapace) return fine('ufficio', 'molestia', ['molestia'], 'La persona molestata è incapace per età o per infermità: si procede d\'ufficio.');
      return fine('querela', 'molestia', ['molestia'], R.molestia.testo);
    }
    default:
      p.mancano.push('fatto');
      return p;
  }
}

// ---------- termini ----------

/** La scadenza della querela: mesi dal giorno in cui hai saputo del fatto (art. 124 e art. 14 c.p.). */
export function termineQuerela(r = {}, mesi = R.cp124.mesi, oggiRif) {
  const inizio = data(r.data_conoscenza);
  if (!inizio) return null;
  const fine = aggiungiMesi(inizio, mesi);
  const oggi = oggiDi(oggiRif);
  const n = giorniTra(oggi, fine);
  return { mesi, inizio: iso(inizio), scadenza: iso(fine), giorniMancanti: n, scaduta: n < 0 };
}

const VIOLENZA_PERSONA = ['aggressione', 'violenza_famiglia', 'violenza_sessuale', 'stalking'];
/** Le opposizioni hanno 30 giorni per i delitti con violenza alla persona e per il furto in abitazione o con strappo. */
export function violenzaAllaPersona(r = {}, p = procedibilita(r)) {
  if (VIOLENZA_PERSONA.includes(r.fatto)) return true;
  if (p.reato === 'rapina') return true;
  return p.reato === 'furto_casa' && r.furto_modo !== 'borseggio';
}

/** Entro quando fare opposizione alla richiesta di archiviazione (art. 408 e art. 172 c.p.p.). */
export function termineOpposizione(r = {}, oggiRif, p = procedibilita(r)) {
  if (!vero(r.avviso) || !r.data_avviso || !data(r.data_avviso)) return null;
  const giorni = violenzaAllaPersona(r, p) ? R.archiviazione.giorni_violenza : R.archiviazione.giorni;
  const fine = scadenzaGiorni(r.data_avviso, giorni, { slitta: true });
  const n = giorniTra(oggiDi(oggiRif), fine);
  return { giorni, inizio: r.data_avviso, scadenza: iso(fine), giorniMancanti: n, scaduta: n < 0 };
}

// ---------- esito ----------

const PROVE = {
  base: [
    'Scrivi subito un promemoria con date, ore, luoghi e persone presenti, finché ricordi bene.',
    'Non cancellare nulla: messaggi, email, chat, registro delle chiamate. Fai copie e tienile anche fuori dal telefono.',
    'Annota nome e recapito di chi ha visto o sentito qualcosa.',
  ],
  furto: ['Scontrini, fatture o foto degli oggetti; per i telefoni il codice IMEI (è sulla scatola o nella fattura).', 'Se ci sono telecamere sul posto, segnalalo subito alla polizia: le registrazioni spesso vengono cancellate dopo pochi giorni.', 'Se hai perso carte o documenti, bloccali subito e conserva la conferma del blocco.'],
  truffa: ['Ricevute dei pagamenti, estratti conto, IBAN o numero di carta a cui hai pagato.', 'Screenshot dell\'annuncio, del profilo, del sito o dei messaggi, con data, ora e indirizzo (URL) visibili.', 'Numeri di telefono, indirizzi email e nomi utente usati da chi ti ha contattato.'],
  online: ['Screenshot completi, con data, ora, nome del profilo e indirizzo (URL) della pagina o del post.', 'Salva le chat intere (esportazione della conversazione), non solo i pezzi.', 'Prima di segnalare o bloccare un profilo, salva le prove: dopo potrebbero sparire.'],
  corpo: ['Vai al pronto soccorso o dal medico: il referto con la prognosi è una prova e decide anche se serve la querela.', 'Foto delle ferite con la data, nei giorni seguenti; certificati e ricevute delle spese mediche.', 'Conserva i vestiti o gli oggetti rovinati, senza lavarli.'],
  sessuale: ['Vai al pronto soccorso il prima possibile, anche se non hai ancora deciso se presentare querela: i medici possono raccogliere tracce e il referto resta.', 'Se puoi, porta con te i vestiti di quel momento in una busta di carta.'],
  diario: ['Tieni un diario degli episodi: data, ora, cosa è successo, chi c\'era, come ti sei sentito o sentita e cosa hai dovuto cambiare nelle tue abitudini.'],
  cose: ['Foto del danno, preventivo o fattura della riparazione.'],
  casa: ['Foto della porta, della finestra o della serratura forzata, prima di ripararle.'],
};

const PER_FATTO = {
  furto: ['furto'], truffa: ['truffa', 'online'], minacce: ['online', 'diario'], aggressione: ['corpo'],
  danneggiamento: ['cose'], diffamazione: ['online'], domicilio: ['casa'], stalking: ['diario', 'online'],
  molestie: ['online'], violenza_famiglia: ['corpo', 'diario'], violenza_sessuale: ['sessuale', 'corpo'],
  immagini: ['online'], appropriazione: ['truffa'],
};

/**
 * Valuta il fatto e prepara tutto: procedibilità, termine, dove, cosa scrivere, prove, diritti, archiviazione.
 * @param {object} r le risposte del questionario (vedi src/domande.js)
 * @param {{oggi?: string}} opz
 */
export function valutaDenuncia(r = {}, opz = {}) {
  const oggi = iso(oggiDi(opz.oggi));
  const p = procedibilita(r);
  const violenza = contestoViolenza(r);
  const e = {
    fatto: r.fatto || null,
    etichetta: etichetta(FATTI, r.fatto),
    violenza,
    procedibilita: p,
    reato: p.reato ? { id: p.reato, nome: NOMI_REATI[p.reato][0], articolo: NOMI_REATI[p.reato][1] } : null,
    termine: null,
    verdetto: null,
    voci: [],
    scadenze: [],
    dove: [],
    scrivere: [],
    prove: [],
    diritti: [],
    dopo: [],
    protezione: null,
    collegamenti: [],
    documento: null,
    fonti: [],
  };
  const usa = (...ids) => ids.forEach((id) => e.fonti.push(fonte(id)));
  const voce = (esito, titolo, spiegazione, dato) => e.voci.push({ esito, titolo, spiegazione, ...(dato ? { dato } : {}) });
  const scad = (s) => e.scadenze.push(s);
  usa(...p.regole);

  if (!r.fatto) {
    e.verdetto = { tono: 'dato', titolo: 'Dimmi cosa è successo', testo: 'Scegli il fatto: ti diciamo se serve la querela o basta una denuncia, entro quando presentarla, dove e cosa scrivere.' };
    return chiudi(e);
  }

  // il termine della querela
  const serveQuerela = p.esito === 'querela' || p.esito === 'dipende' || p.cautela;
  if (serveQuerela && p.mesi) {
    e.termine = termineQuerela(r, p.mesi, oggi);
    const reg = p.mesi === R.cp124.mesi ? 'cp124' : p.reato === 'violenza_sessuale' ? 'violenza_sessuale' : p.reato;
    usa('cp124', 'cp14', reg);
    if (e.termine) e.termine.regola = reg;
  }
  const presentata = vero(r.presentata);

  // verdetto
  const mesiTesto = p.mesi === 12 ? 'dodici mesi' : p.mesi === 6 ? 'sei mesi' : 'tre mesi';
  const nomeReato = e.reato ? `${e.reato.nome} (${e.reato.articolo})` : '';
  if (p.esito === 'non_reato') {
    e.verdetto = { tono: 'forse', titolo: 'Non è un reato: è un illecito civile', testo: `${p.motivi[0]} Non puoi presentare querela, ma puoi chiedere il risarcimento con una causa civile, di solito con un avvocato.` };
  } else if (p.esito === 'ufficio' && !p.cautela) {
    e.verdetto = { tono: 'si', titolo: presentata ? 'Si procede d\'ufficio: la denuncia che hai fatto basta' : 'Si procede d\'ufficio: basta una denuncia', testo: `${nomeReato}. Non serve la querela e non c'è un termine di mesi: però prima denunci, più prove si salvano. La denuncia la puoi fare anche se non sai chi è stato.` };
  } else if (presentata) {
    e.verdetto = { tono: 'si', titolo: 'Hai già presentato la querela', testo: `${nomeReato}. Ora controlla i passi che seguono: l'avviso dell'archiviazione, le informazioni sul procedimento, la parte civile.` };
  } else if (e.termine?.scaduta) {
    e.verdetto = { tono: 'no', titolo: `Il termine per la querela sembra passato: era il ${lungoIso(e.termine.scadenza)}`, testo: `Per ${nomeReato.toLowerCase()} la querela va presentata entro ${mesiTesto} da quando hai saputo del fatto. Se lo hai saputo più tardi del giorno indicato, conta la data in cui lo hai saputo davvero. Se il fatto rientra in un caso d'ufficio, la denuncia resta possibile: chiedi a un avvocato o a un centro antiviolenza.` };
  } else if (p.esito === 'ufficio' && p.cautela) {
    e.verdetto = { tono: 'forse', titolo: e.termine ? `Probabilmente si procede d'ufficio, ma presenta querela ${entro(e.termine.scadenza)}` : 'Probabilmente si procede d\'ufficio, ma presenta comunque querela', testo: `${nomeReato}. Decide il pubblico ministero se il caso è d'ufficio: una querela presentata in tempo ti protegge se la pensa diversamente.` };
  } else if (p.esito === 'dipende') {
    e.verdetto = { tono: 'forse', titolo: e.termine ? `Dipende: intanto presenta querela ${entro(e.termine.scadenza)}` : 'Dipende: intanto presenta querela', testo: p.motivi[0] };
  } else {
    e.verdetto = e.termine
      ? { tono: 'si', titolo: `Serve la querela: hai tempo fino al ${lungoIso(e.termine.scadenza)}`, testo: `${nomeReato}. La querela va presentata entro ${mesiTesto} da quando hai saputo del fatto.${e.termine.giorniMancanti <= 15 ? ' Mancano pochi giorni: non aspettare l\'ultimo.' : ''}` }
      : { tono: 'si', titolo: `Serve la querela, entro ${mesiTesto} da quando hai saputo del fatto`, testo: `${nomeReato}. Indica il giorno in cui lo hai saputo e calcoliamo la data.` };
  }

  // il nostro controllo
  if (p.esito) {
    voce(p.esito === 'ufficio' && !p.cautela ? 'si' : p.esito === 'non_reato' ? 'no' : p.esito === 'querela' ? 'si' : 'forse',
      { querela: 'A querela', ufficio: p.cautela ? 'Probabilmente d\'ufficio' : 'D\'ufficio', dipende: 'Dipende da un dato', non_reato: 'Non è un reato' }[p.esito], p.motivi.join(' '));
  }
  for (const id of p.mancano) {
    const testi = {
      furto_modo: 'Il modo in cui è avvenuto il furto decide se serve la querela.',
      truffa_tipo: 'Truffa e frode informatica hanno regole diverse.',
      accesso_soldi: 'Se sono stati trasferiti soldi si procede d\'ufficio.',
      minaccia_modo: 'Con un\'arma, più persone, volto coperto o scritto anonimo si procede d\'ufficio.',
      ferite: 'La prognosi decide se serve la querela: oltre 40 giorni si procede d\'ufficio.',
      danno_cosa: 'Dipende da quale cosa è stata danneggiata.',
      danno_violenza: 'Senza violenza o minaccia, il danno a una cosa privata non è reato.',
      diffamazione_tipo: 'Detta solo a te è un illecito civile; detta ad altri è diffamazione.',
      domicilio_violenza: 'Con violenza alle persone o un\'arma si procede d\'ufficio.',
    };
    if (testi[id]) voce('dato', 'Serve un dato', testi[id], id);
  }
  if (serveQuerela && !e.termine && !presentata) voce('dato', 'Quando hai saputo del fatto?', 'Da quel giorno partono i mesi per la querela.', 'data_conoscenza');
  if (p.irrevocabile) voce('forse', 'La querela non si può ritirare', p.reato === 'violenza_sessuale' ? 'Per la violenza sessuale la querela, una volta presentata, è irrevocabile (art. 609-septies c.p.).' : 'Le minacce ripetute sono gravi: la querela per stalking diventa irrevocabile (art. 612-bis c.p.).');
  else if (p.soloProcessuale) voce('forse', 'La querela si ritira solo davanti al giudice', 'Per stalking e diffusione di immagini intime la remissione può essere solo processuale.');
  if (r.persona === 'minore') voce('forse', 'Per un minorenne', R.cp120.testo);
  if (p.esito !== 'non_reato') {
    const nonSai = r.autore === 'ignoto';
    if (nonSai) voce('si', 'Anche se non sai chi è stato', 'Puoi presentare denuncia o querela contro ignoti: saranno le indagini a cercare chi è stato.');
  }

  // le scadenze
  if (e.termine && !presentata) {
    scad({ tipo: 'querela', data: e.termine.scadenza, titolo: `Ultimo giorno per la querela (${mesiTesto})`, testo: 'Contati dal giorno in cui hai saputo del fatto. Non aspettare l\'ultimo giorno: se cade di domenica o in un festivo, non contare su una proroga.', giorniMancanti: e.termine.giorniMancanti, scaduta: e.termine.scaduta });
  }
  if (presentata && r.data_presentazione && data(r.data_presentazione)) {
    const sei = iso(aggiungiMesi(r.data_presentazione, R.stato_procedimento.mesi));
    const n = giorniTra(oggiDi(oggi), data(sei));
    scad({ tipo: 'info', data: sei, titolo: 'Puoi chiedere a che punto è il procedimento', testo: R.stato_procedimento.testo, giorniMancanti: n, scaduta: false, gia: n <= 0 });
    usa('stato_procedimento');
  }
  const opp = termineOpposizione(r, oggi, p);
  if (opp) {
    scad({ tipo: 'opposizione', data: opp.scadenza, titolo: `Ultimo giorno per l'opposizione all'archiviazione (${opp.giorni} giorni)`, testo: `${R.opposizione.testo} Se nel periodo c'è agosto, chiedi in Procura se vale la sospensione feriale: non contarci.`, giorniMancanti: opp.giorniMancanti, scaduta: opp.scaduta });
    usa('archiviazione', 'opposizione', 'termini_giorni');
  }

  // dove presentarla
  if (p.esito !== 'non_reato') {
    e.dove.push(
      { titolo: 'Carabinieri o Polizia', testo: 'In qualsiasi Stazione dei Carabinieri, Commissariato o Questura, anche lontano da dove è successo: a voce (scrivono loro il verbale, che firmi) o portando la querela scritta. Ti identificano e ti danno copia con la data.' },
      { titolo: 'In Procura', testo: 'Puoi depositarla scritta alla Procura della Repubblica presso il tribunale del luogo del fatto, oppure spedirla per raccomandata con la firma autenticata (da un notaio, dal Comune o da un avvocato).' },
    );
    if (['furto', 'truffa', 'diffamazione'].includes(r.fatto) && r.furto_modo !== 'rapina') {
      e.dove.push({ titolo: 'Online, come pre-denuncia', testo: R.polizia_online.testo, link: 'https://denunceonline.poliziadistato.it/' });
      usa('polizia_online');
    }
    if (r.fatto === 'furto' && ['ignoto', undefined, 'sconosciuto'].includes(r.autore) && r.furto_modo !== 'rapina') {
      e.dove.push({ titolo: 'Online con i Carabinieri, per alcuni oggetti', testo: R.carabinieri_online.testo, link: 'https://denunciaviaweb.carabinieri.it/' });
      usa('carabinieri_online');
    }
    if (['truffa', 'diffamazione', 'immagini', 'stalking', 'minacce', 'molestie'].includes(r.fatto)) e.dove.push({ titolo: 'Per i fatti online', testo: 'Puoi rivolgerti anche alla Polizia Postale, che si occupa dei reati commessi su internet.', link: 'https://www.commissariatodips.it/' });
    usa('cpp333', 'cpp337', 'costo');
  }

  // cosa scrivere
  if (p.esito !== 'non_reato') {
    e.scrivere = [
      'I fatti in ordine di tempo: cosa è successo, quando, dove, in che ordine. Distingui ciò che hai visto da ciò che pensi.',
      'Il giorno in cui hai saputo del fatto, se è diverso da quello in cui è successo: serve a dimostrare che la querela è in tempo.',
      'Le persone presenti e i testimoni, con i recapiti se li hai.',
      'Chi è stato, se lo sai (nome, soprannome, profilo, targa, descrizione); altrimenti scrivi che si tratta di persone sconosciute.',
      'Le prove che alleghi o che puoi consegnare, e i danni che hai subito.',
      p.esito === 'ufficio' && !p.cautela ? 'Per i reati d\'ufficio basta la denuncia; se vuoi puoi comunque aggiungere che chiedi la punizione dei responsabili.' : 'Che chiedi di procedere penalmente e la punizione dei responsabili: è la frase che rende l\'atto una querela.',
      'Che chiedi di essere avvisato o avvisata se il pubblico ministero chiede l\'archiviazione (art. 408 c.p.p.): senza questa frase l\'avviso può non arrivarti.',
      'Dove ricevere gli atti del procedimento: un indirizzo o una PEC (art. 153-bis c.p.p.).',
    ];
    usa('cpp153bis', 'archiviazione', 'calunnia');
    e.documento = { tipo: p.esito === 'ufficio' && !p.cautela ? 'denuncia' : 'querela' };
  }

  // prove da conservare
  e.prove = [...new Set([...(PER_FATTO[r.fatto] || []).flatMap((k) => PROVE[k]), ...PROVE.base])];

  // i diritti e i passi dopo
  if (p.esito !== 'non_reato') {
    e.diritti.push(
      { titolo: 'Essere informato', testo: R.diritti.testo },
      { titolo: 'Un avvocato e il patrocinio gratuito', testo: `${R.difensore.testo} ${R.patrocinio.testo}` },
      { titolo: 'Sapere a che punto è', testo: R.stato_procedimento.testo },
      { titolo: 'Costo zero', testo: `${R.costo.testo} ${p.esito === 'ufficio' && !p.cautela ? '' : R.spese_querelante.testo}`.trim() },
    );
    usa('diritti', 'difensore', 'patrocinio', 'stato_procedimento');
    if (!(p.esito === 'ufficio' && !p.cautela)) usa('spese_querelante');
    const g = violenzaAllaPersona(r, p) ? R.archiviazione.giorni_violenza : R.archiviazione.giorni;
    e.dopo.push(
      { titolo: 'Se chiedono di archiviare', testo: `${R.archiviazione.testo} Nel tuo caso i giorni sono ${g}. ${R.opposizione.testo}` },
      { titolo: 'La parte civile', testo: R.parte_civile.testo },
    );
    usa('archiviazione', 'opposizione', 'parte_civile');
    if (p.esito === 'querela' || p.esito === 'dipende' || p.cautela) {
      e.dopo.push({ titolo: 'Ritirare la querela', testo: p.irrevocabile ? 'Nel tuo caso la querela non si può ritirare.' : `${R.cp152.testo} ${R.cpp340.testo}${p.soloProcessuale ? ' Per questo reato la remissione può essere fatta solo davanti al giudice.' : ''}` });
      usa('cp152', 'cpp340');
    }
  }

  // violenza e stalking
  if (violenza) {
    const passi = [
      { titolo: 'Se sei in pericolo adesso, chiama il 112', testo: 'È il numero unico di emergenza, gratuito, anche da cellulare senza credito.' },
      { titolo: 'Chiama il 1522, anche solo per un consiglio', testo: R.numero1522.testo, fonte: fonte('numero1522') },
      { titolo: 'Un centro antiviolenza', testo: R.centri.testo, fonte: fonte('centri') },
    ];
    if (['stalking', 'immagini'].includes(r.fatto)) passi.push({ titolo: 'L\'ammonimento del questore', testo: R.ammonimento_stalking.testo, fonte: fonte('ammonimento_stalking') });
    if (domestica(r) || r.fatto === 'violenza_famiglia') passi.push({ titolo: 'L\'ammonimento anche senza querela', testo: R.ammonimento_domestica.testo, fonte: fonte('ammonimento_domestica') });
    passi.push(
      { titolo: 'Codice rosso', testo: R.codice_rosso.testo, fonte: fonte('codice_rosso') },
      { titolo: 'Allontanamento e divieto di avvicinamento', testo: R.misure_penali.testo, fonte: fonte('misure_penali') },
    );
    if (domestica(r) || r.fatto === 'violenza_famiglia') passi.push({ titolo: 'Ordine di protezione del giudice civile', testo: R.ordini_protezione.testo, fonte: fonte('ordini_protezione') });
    passi.push({ titolo: 'Avvisi sulla scarcerazione', testo: R.scarcerazione.testo, fonte: fonte('scarcerazione') });
    e.protezione = { pericolo: vero(r.pericolo), passi };
    usa('numero1522', 'centri', 'codice_rosso', 'misure_penali', 'scarcerazione');
    if (['stalking', 'immagini'].includes(r.fatto)) usa('ammonimento_stalking');
    if (domestica(r) || r.fatto === 'violenza_famiglia') usa('ammonimento_domestica', 'ordini_protezione');
  }

  // altri strumenti
  if (r.fatto === 'truffa') e.collegamenti.push({ strumento: 'truffe', titolo: 'È una truffa?', testo: 'Per riconoscere la truffa, bloccare la carta e contestare i pagamenti alla banca nei tempi giusti.' });
  if (['diffamazione', 'immagini', 'stalking'].includes(r.fatto)) e.collegamenti.push({ strumento: 'privacy', titolo: 'Privacy e dati personali', testo: 'Per chiedere di togliere post, foto o dati che ti riguardano.' });
  if (p.esito !== 'non_reato') e.collegamenti.push({ strumento: 'patrocinio', titolo: 'Patrocinio gratuito', testo: 'Per sapere se puoi avere l\'avvocato pagato dallo Stato.' });
  return chiudi(e);
}

function chiudi(e) {
  e.fonti = unici(e.fonti);
  e.scadenze.sort((a, b) => a.data.localeCompare(b.data));
  return e;
}

// ---------- testo semplice ----------

/** L'esito di valutaDenuncia in testo semplice, per il server MCP e l'assistente. */
export function testo(esito) {
  if (!esito) return '';
  const righe = [];
  if (esito.violenza) righe.push('Se sei in pericolo chiama il 112. Per violenza e stalking c\'è il 1522: gratuito, 24 ore su 24, anonimo.');
  const v = esito.verdetto;
  if (v) righe.push(`${v.titolo}.`, v.testo);
  if (esito.reato) righe.push(`Reato: ${esito.reato.nome} (${esito.reato.articolo}).`);
  for (const x of esito.voci || []) righe.push(`- ${x.titolo}: ${x.spiegazione}`);
  if (esito.scadenze?.length) {
    righe.push('Date:');
    for (const s of esito.scadenze) righe.push(`- ${lungoIso(s.data)}: ${s.titolo}${s.scaduta ? ' (passata)' : s.gia ? ' (già possibile)' : ''}.`);
  }
  if (esito.protezione) {
    righe.push('Violenza e stalking:');
    esito.protezione.passi.forEach((p, i) => righe.push(`${i + 1}. ${p.titolo}. ${p.testo}`));
  }
  if (esito.dove?.length) {
    righe.push('Dove presentarla:');
    for (const d of esito.dove) righe.push(`- ${d.titolo}: ${d.testo}${d.link ? ` (${d.link})` : ''}`);
  }
  if (esito.scrivere?.length) {
    righe.push('Cosa scrivere:');
    for (const s of esito.scrivere) righe.push(`- ${s}`);
  }
  if (esito.prove?.length) {
    righe.push('Prove da conservare:');
    for (const s of esito.prove) righe.push(`- ${s}`);
  }
  for (const d of [...(esito.diritti || []), ...(esito.dopo || [])]) righe.push(`${d.titolo}: ${d.testo}`);
  if (esito.fonti?.length) {
    righe.push(`Fonti (verificate il ${lungoIso(VERIFICATO)}):`);
    for (const f of esito.fonti) righe.push(`- ${f.titolo}: ${f.url}`);
  }
  righe.push('Informazioni sulle regole, non un parere legale: nessuna valutazione su chi abbia colpa. La decisione su come procedere è del pubblico ministero e del giudice.');
  return righe.join('\n');
}
