// Regole di «Disabilità: permessi e agevolazioni». Funzioni pure, senza DOM: le usano la pagina,
// i test e il server MCP. Ogni importo, soglia e termine viene da disabilita/dati/fonti.json
// (norme lette su Normattiva e circolari e schede INPS lette il 5/12/2026, vedi scripts/disabilita-dati.py).
//
//   valutaDisabilita(persona, { oggi })  esito: riconoscimento, soldi, lavoro, auto, fisco, scuola, scadenze
//   procedura(provincia, eta, oggi)      vecchia o nuova procedura (riforma d.lgs. 62/2024) per quella provincia
//   testo(esito)                         l'esito in testo semplice
//
// Lo strumento informa: non è un parere medico né legale. Decidono l'INPS, il Comune, la scuola, il datore di lavoro.

import FONTI from './dati/fonti.js';
import PROVINCE from './dati/province.js';
import { data, iso, oggi as oggiDi, giorniTra } from './comune/date.js';

export const VERIFICATO = FONTI.verificato_il;
export { FONTI, PROVINCE };

const N = FONTI.norme;
const I = FONTI.importi_2026;
const C = FONTI.congedo_2026;
const L = FONTI.lavoro;
const R = FONTI.riconoscimento;
const A = FONTI.auto;
const F = FONTI.fisco;
const B = FONTI.barriere;

// ---------- utilità ----------

const fonti = (...ids) => ids.map((id) => {
  if (!N[id]) throw new Error(`fonte sconosciuta: ${id}`);
  return { id, titolo: N[id].titolo, url: N[id].url };
});
const unici = (lista) => [...new Map(lista.filter((f) => f?.url).map((f) => [f.titolo + f.url, f])).values()];
/** 20.029,55 € (con il punto delle migliaia anche sotto i 10.000). */
export function euro(n) {
  const [int, dec] = Math.abs(Number(n)).toFixed(2).split('.');
  return `${Number(n) < 0 ? '-' : ''}${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${dec} €`;
}
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/** 1° marzo 2026, 15 ottobre 2026. */
export const lungo = (d) => `${d.getUTCDate() === 1 ? '1°' : d.getUTCDate()} ${MESI[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const tonda = (n) => Math.round(n * 100) / 100;

/** Numero da stringa o numero; accetta la virgola decimale. null se manca o non è valido. */
export function num(x) {
  if (x === undefined || x === null || x === '') return null;
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  const n = Number(String(x).replace(/\s|€|%/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
/** true / false / null (non so o manca). */
export function bool(x) {
  if (x === true || x === 'si' || x === 'sì' || x === 'true') return true;
  if (x === false || x === 'no' || x === 'false') return false;
  return null;
}

/** Aggiunge mesi «secondo il calendario comune»: 31 agosto + 6 mesi = 28 (o 29) febbraio. */
export function aggiungiMesi(d, n) {
  const x = data(d);
  if (!x) return null;
  const anno = x.getUTCFullYear(), mese = x.getUTCMonth() + n, giorno = x.getUTCDate();
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0, 12)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(giorno, ultimo), 12));
}

// requisito: valore true → sì, false → no, null → serve un dato, 'forse' → da verificare
const req = (testo, v, dato, nota) => ({
  testo,
  esito: v === true ? 'si' : v === false ? 'no' : v === 'forse' ? 'forse' : 'dato',
  ...(dato && (v === null || v === undefined) ? { dato } : {}),
  ...(nota ? { nota } : {}),
});
/** Esito complessivo di una voce dai suoi requisiti: un no basta a escludere. */
function esitoDa(requisiti) {
  const e = requisiti.map((r) => r.esito);
  if (e.includes('no')) return 'no';
  if (e.includes('dato')) return 'dato';
  if (e.includes('forse')) return 'forse';
  return 'si';
}
const voce = (v) => ({ ...v, esito: v.esito || esitoDa(v.requisiti || []) });
const tra = (x, min, max) => (x === null ? null : x >= min && x <= max);

// ---------- la riforma: dove e da quando ----------

const NOMI = Object.fromEntries(PROVINCE);
const FASI = FONTI.province_riforma.fasi;

/** In quale fase della sperimentazione è entrata la provincia (o null). */
export function faseProvincia(sigla) {
  const s = String(sigla || '').toUpperCase();
  return FASI.find((f) => f.sigle.includes(s)) || null;
}

/**
 * Quale procedura si applica per chiedere il riconoscimento.
 * @returns {{ tipo: 'nuova'|'vecchia'|'over70'|null, dal: string|null, motivo: string }}
 */
export function procedura(sigla, eta, oggi) {
  const o = iso(oggiDi(oggi));
  const nazionale = R.regime_nazionale;
  if (o >= nazionale) {
    return { tipo: 'nuova', dal: nazionale, motivo: `Dal ${lungo(data(nazionale))} la valutazione di base si applica in tutta Italia.` };
  }
  if (!sigla) return { tipo: null, dal: null, motivo: 'Indica la provincia in cui vivi: la procedura dipende da lì fino al 31 dicembre 2026.' };
  const fase = faseProvincia(sigla);
  const nome = NOMI[String(sigla).toUpperCase()] || sigla;
  if (!fase || fase.dal > o) {
    return { tipo: 'vecchia', dal: nazionale, motivo: `La provincia di ${nome} non è tra le 60 della sperimentazione: fino al 31 dicembre 2026 vale la procedura di prima; dal 1° gennaio 2027 la nuova.` };
  }
  if (eta !== null && eta >= R.over70_eta) {
    return { tipo: 'over70', dal: fase.dal, motivo: `La provincia di ${nome} è nella sperimentazione dal ${lungo(data(fase.dal))}, ma per chi ha almeno 70 anni l'INPS applica ancora la procedura di prima (messaggio 1750 del 27 maggio 2026), in attesa della riforma per gli anziani rinviata al 1° gennaio 2027.` };
  }
  return { tipo: 'nuova', dal: fase.dal, motivo: `La provincia di ${nome} è nella sperimentazione della riforma dal ${lungo(data(fase.dal))}.` };
}

// ---------- lettura delle risposte ----------

const PARENTI_2 = ['coniuge', 'unito_civile', 'convivente', 'genitore', 'figlio', 'fratello', 'secondo_grado'];
export const PARENTELE = [
  ['coniuge', 'Coniuge'], ['unito_civile', 'Parte di un\'unione civile'], ['convivente', 'Convivente di fatto'],
  ['genitore', 'Genitore'], ['figlio', 'Figlio o figlia'], ['fratello', 'Fratello o sorella'],
  ['secondo_grado', 'Altro parente o affine di secondo grado (nonno, nipote figlio del figlio, cognato)'],
  ['terzo_grado', 'Parente o affine di terzo grado (zio, nipote figlio del fratello, bisnonno)'],
  ['altro', 'Altro'],
];

export function leggi(p = {}) {
  const invalidita = num(p.invalidita);
  return {
    chi: p.chi === 'familiare' ? 'familiare' : p.chi === 'persona' ? 'persona' : null,
    eta: num(p.eta),
    provincia: p.provincia ? String(p.provincia).toUpperCase() : null,
    stato: ['nessuno', 'in_attesa', 'ottenuto'].includes(p.stato) ? p.stato : null,
    data_certificato: data(p.data_certificato) ? p.data_certificato : null,
    data_verbale: data(p.data_verbale) ? p.data_verbale : null,
    data_revisione: data(p.data_revisione) ? p.data_revisione : null,
    contesta: bool(p.contesta),
    invalidita: invalidita === null ? null : Math.max(0, Math.min(100, invalidita)),
    handicap: ['no', 'comma1', 'comma3'].includes(p.handicap) ? p.handicap : null,
    accompagnamento: bool(p.accompagnamento),
    cecita: ['no', 'assoluta', 'parziale', 'ipovedente'].includes(p.cecita) ? p.cecita : null,
    sordita: bool(p.sordita),
    difficolta_minore: bool(p.difficolta_minore),
    deambulazione: bool(p.deambulazione),
    limitazione: ['grave_deambulazione', 'motoria', 'psichica', 'nessuna'].includes(p.limitazione) ? p.limitazione : null,
    reddito: num(p.reddito),
    coniugato: bool(p.coniugato),
    reddito_coniuge: num(p.reddito_coniuge),
    ricoverato: bool(p.ricoverato),
    frequenta: bool(p.frequenta),
    lavora: ['no', 'dipendente_privato', 'dipendente_pubblico', 'autonomo'].includes(p.lavora) ? p.lavora : null,
    malattia_cronica: bool(p.malattia_cronica),
    fam_lavora: ['no', 'dipendente_privato', 'dipendente_pubblico', 'autonomo'].includes(p.fam_lavora) ? p.fam_lavora : null,
    fam_parentela: PARENTELE.some(([k]) => k === p.fam_parentela) ? p.fam_parentela : null,
    fam_convive: bool(p.fam_convive),
    fam_altri_impediti: bool(p.fam_altri_impediti),
    fam_prima_impediti: bool(p.fam_prima_impediti),
    fam_congedo_giorni: num(p.fam_congedo_giorni),
    fam_data_richiesta: data(p.fam_data_richiesta) ? p.fam_data_richiesta : null,
    auto: ['no', 'ha', 'compra'].includes(p.auto) ? p.auto : null,
    alimentazione: ['benzina', 'diesel', 'ibrido_benzina', 'ibrido_diesel', 'elettrico'].includes(p.alimentazione) ? p.alimentazione : null,
    cilindrata: num(p.cilindrata),
    kw: num(p.kw),
    adattata: bool(p.adattata),
    intestatario: ['persona', 'familiare_carico', 'altro'].includes(p.intestatario) ? p.intestatario : null,
    data_ultimo_acquisto: data(p.data_ultimo_acquisto) ? p.data_ultimo_acquisto : null,
    cude: bool(p.cude),
    data_cude: data(p.data_cude) ? p.data_cude : null,
    barriere: bool(p.barriere),
    abitazione_principale: bool(p.abitazione_principale),
    scuola: ['no', 'nido_infanzia', 'primo_ciclo', 'secondo_ciclo'].includes(p.scuola) ? p.scuola : null,
    nuova_certificazione: bool(p.nuova_certificazione),
  };
}

// ---------- 1. Il riconoscimento ----------

function riconoscimento(s, o, scadenze) {
  const voci = [];
  const proc = procedura(s.provincia, s.eta, o);
  const certificato = 'Vai da un medico certificatore (anche il medico di famiglia, se abilitato): compila il certificato medico introduttivo e lo invia online all\'INPS. Ti dà la ricevuta con il numero.';
  const passiVecchia = [
    certificato,
    `Entro ${R.certificato_giorni} giorni presenta la domanda all'INPS con il numero del certificato: online con SPID, CIE o CNS, oppure tramite un patronato o un'associazione di categoria. Nella domanda puoi chiedere insieme invalidità civile, legge 104 e collocamento mirato.`,
    'Vai alla visita con un documento e tutta la documentazione medica; puoi farti accompagnare da un medico di fiducia. Se non puoi spostarti, il medico certificatore chiede la visita a domicilio almeno 5 giorni prima.',
    'Ricevi il verbale: guarda percentuale, legge 104 (comma 1 o comma 3), accompagnamento e l\'eventuale data di revisione.',
  ];
  const passiNuova = [
    `${certificato} Nelle province della riforma il certificato basta: non serve un'altra domanda.`,
    'L\'INPS ti convoca per la valutazione di base davanti all\'Unità di valutazione di base (UVB), che sostituisce le vecchie commissioni. Porta documento e documentazione medica.',
    'Il certificato finale dice la condizione di disabilità e il livello di sostegno (lieve, medio, elevato o molto elevato). «Sostegno elevato o molto elevato» prende il posto della vecchia «situazione di gravità» (legge 104, art. 3, comma 3).',
    'Dopo la valutazione di base puoi chiedere il progetto di vita.',
  ];
  let passi; let esito; let sintesi;
  if (proc.tipo === 'nuova') { passi = passiNuova; esito = 'info'; sintesi = 'Nuova procedura: basta il certificato medico, poi la valutazione di base all\'INPS.'; }
  else if (proc.tipo === 'vecchia') { passi = passiVecchia; esito = 'info'; sintesi = 'Procedura di prima: certificato medico e domanda all\'INPS entro 90 giorni.'; }
  else if (proc.tipo === 'over70') {
    passi = [certificato, `Il medico indica se ci sono malattie croniche e una progressiva perdita di autonomia. Se ci sono entrambe, devi presentare anche la domanda all'INPS entro ${R.certificato_giorni} giorni; se no, il certificato basta.`, ...passiVecchia.slice(2)];
    esito = 'info'; sintesi = 'Dai 70 anni: procedura di prima, anche nelle province della riforma.';
  } else { passi = []; esito = 'dato'; sintesi = 'Serve la provincia per dirti quale procedura vale.'; }
  voci.push({
    id: 'procedura', nome: 'Come si ottiene il riconoscimento', esito, sintesi, aperta: s.stato !== 'ottenuto',
    requisiti: [req(proc.motivo, proc.tipo ? true : null, 'provincia')],
    come: passi,
    fonti: fonti('dlgs62_art40', 'dlgs62_art33', 'dl19_2026_art7', 'dlgs62_art5', 'dlgs62_art4', 'inps_accertamento', 'inps_terza_fase', ...(proc.tipo === 'over70' ? ['inps_over70'] : [])),
  });

  if (s.stato === 'in_attesa' && s.data_certificato && (proc.tipo === 'vecchia' || proc.tipo === 'over70')) {
    const d = new Date(data(s.data_certificato).getTime() + R.certificato_giorni * 86400000);
    scadenze.push(scad(d, o, 'Domanda all\'INPS con il numero del certificato', `Il certificato medico introduttivo vale ${R.certificato_giorni} giorni: se la domanda non arriva entro questa data, va rifatto.${proc.tipo === 'over70' ? ' Serve solo se il medico ha indicato malattie croniche e perdita di autonomia.' : ''}`, fonti('inps_accertamento')));
  }
  if (proc.tipo === 'vecchia' && iso(oggiDi(o)) < R.regime_nazionale) {
    scadenze.push(scad(data(R.regime_nazionale), o, 'La riforma della disabilità vale in tutta Italia', 'Da questa data basta il certificato medico anche nella tua provincia, salvo proroghe della legge di bilancio 2027.', fonti('dlgs62_art40')));
  }

  if (proc.tipo === 'nuova') {
    voci.push(voce({
      id: 'progetto_vita', nome: 'Progetto di vita', sintesi: 'Un piano personale con servizi, sostegni e accomodamenti per scuola, lavoro, casa e vita sociale. Lo chiedi tu.',
      requisiti: [req('Hai concluso la valutazione di base', s.stato === 'ottenuto' ? true : s.stato ? 'forse' : null, 'stato', s.stato && s.stato !== 'ottenuto' ? 'Lo potrai chiedere dopo la valutazione.' : null)],
      come: ['Dopo la valutazione di base l\'INPS ti dice come chiedere che il certificato sia inviato agli enti che fanno il progetto (Comune o ambito sociale e azienda sanitaria).', 'Partecipi tu, con chi vuoi accanto: il progetto segue i tuoi desideri e le tue scelte.'],
      fonti: fonti('dlgs62_art18', 'dl19_2026_art7'),
    }));
  }

  if (s.stato === 'ottenuto' && (s.contesta === true || (s.contesta === null && s.data_verbale))) {
    const termine = s.data_verbale ? aggiungiMesi(s.data_verbale, R.ricorso_mesi) : null;
    const inTempo = termine ? giorniTra(oggiDi(o), termine) >= 0 : null;
    voci.push(voce({
      id: 'ricorso', nome: 'Se non sei d\'accordo con il verbale',
      sintesi: 'Il ricorso va in tribunale con l\'accertamento tecnico preventivo, entro sei mesi dalla comunicazione.',
      requisiti: [
        req('Non sei d\'accordo con la valutazione scritta nel verbale', s.contesta === true ? true : null, 'contesta'),
        req(termine ? `Sei entro i ${R.ricorso_mesi} mesi: la scadenza è il ${lungo(termine)}` : 'Data in cui ti è stato comunicato il verbale', inTempo, 'data_verbale'),
      ],
      come: [
        'Prima di tutto chiedi un parere a un patronato, a un\'associazione o a un avvocato: il Polpo non valuta la parte medica.',
        'Il ricorso si presenta al tribunale (giudice del lavoro) del luogo in cui vivi, con la richiesta di accertamento tecnico preventivo: un medico nominato dal giudice ti visita di nuovo.',
        'Dopo la perizia hai 30 giorni per dire se non sei d\'accordo; se nessuno contesta, il giudice la conferma e l\'INPS paga entro 120 giorni, se ci sono gli altri requisiti.',
        'Se la tua salute è peggiorata dopo il verbale, la strada è un\'altra: la domanda di aggravamento, con un nuovo certificato medico.',
      ],
      fonti: fonti('dl269_art42', 'cpc_445bis', 'inps_accertamento'),
    }));
    if (termine) scadenze.push(scad(termine, o, 'Ultimo giorno per il ricorso contro il verbale', 'Sei mesi dalla comunicazione del verbale, a pena di decadenza (art. 42, comma 3, d.l. 269/2003). Se cade di sabato, domenica o in un festivo, deposita prima.', fonti('dl269_art42', 'cpc_445bis')));
  }

  if (s.data_revisione) {
    voci.push({
      id: 'revisione', nome: 'Visita di revisione', esito: 'info',
      sintesi: 'Il verbale è rivedibile. Fino alla visita conservi tutti i benefici, le prestazioni e le agevolazioni.',
      requisiti: [req(`Data di revisione scritta nel verbale: ${lungo(data(s.data_revisione))}`, true)],
      come: ['È l\'INPS a convocarti: controlla la posta e l\'area personale MyINPS.', 'Prepara per tempo la documentazione medica aggiornata.', 'Se non ricevi la convocazione, i benefici restano finché la revisione non è fatta.'],
      fonti: fonti('dl90_art25', 'inps_circ153'),
    });
    scadenze.push(scad(data(s.data_revisione), o, 'Revisione del verbale di invalidità', 'Data di revisione indicata nel verbale. L\'INPS ti convoca; intanto i benefici restano (art. 25, comma 6-bis, d.l. 90/2014).', fonti('dl90_art25')));
  }
  return voci;
}

function scad(d, o, titolo, testo, fonti_) {
  const g = giorniTra(oggiDi(o), d);
  return { data: iso(d), titolo, testo, giorniMancanti: g, scaduta: g < 0, fonti: fonti_ || [] };
}

// ---------- 2. I soldi: prestazioni INPS ----------

function soldi(s) {
  const voci = [];
  const inv = s.invalidita;
  const eta = s.eta;
  const sotto67 = eta === null ? null : eta < I.eta_assegno_sociale;
  const nota67 = `A ${I.eta_assegno_sociale} anni diventa assegno sociale sostitutivo, con un altro importo.`;
  const reddito = (limite) => req(`Reddito personale annuo fino a ${euro(limite)}${s.reddito !== null ? ` (indicato: ${euro(s.reddito)})` : ''}`, s.reddito === null ? null : s.reddito <= limite, 'reddito', 'Conta il reddito della persona ai fini IRPEF, non quello degli altri familiari.');
  const adulti = eta === null || eta >= 18;
  const minori = eta === null || eta < 18;

  if (adulti) {
    voci.push(voce({
      id: 'pensione_inabilita', nome: 'Pensione di inabilità',
      sintesi: `${euro(I.pensione_inabilita.mensile)} al mese per ${I.pensione_inabilita.mensilita} mensilità. Si può lavorare.`,
      requisiti: [
        req('Invalidità civile al 100%', inv === null ? null : inv >= 100, 'invalidita'),
        req('Età tra 18 e 66 anni', tra(eta, 18, I.eta_assegno_sociale - 1), 'eta', nota67),
        reddito(I.pensione_inabilita.limite_reddito),
      ],
      importo: { mensile: I.pensione_inabilita.mensile, annuo: tonda(I.pensione_inabilita.mensile * I.pensione_inabilita.mensilita) },
      come: ['Se il verbale riconosce il 100%, l\'INPS ti chiede i dati di reddito e dove pagare (domanda online, «Invalidità civile - dati socio-economici»), anche tramite patronato.', 'Spetta anche se sei ricoverato in un istituto pubblico.'],
      fonti: fonti('l118_art12', 'inps_inabilita', 'inps_circ153'),
    }));
    voci.push(voce({
      id: 'assegno_mensile', nome: 'Assegno mensile di assistenza',
      sintesi: `${euro(I.assegno_mensile.mensile)} al mese per ${I.assegno_mensile.mensilita} mensilità, per l'invalidità dal 74% al 99%.`,
      requisiti: [
        req('Invalidità civile dal 74% al 99%', inv === null ? null : inv >= 74 && inv < 100, 'invalidita'),
        req('Età tra 18 e 66 anni', tra(eta, 18, I.eta_assegno_sociale - 1), 'eta', nota67),
        reddito(I.assegno_mensile.limite_reddito),
        req(`Non lavori, oppure lavori con un reddito sotto ${euro(I.assegno_mensile.limite_reddito)}`, s.lavora === 'no' ? true : s.lavora === null || s.reddito === null ? null : s.reddito <= I.assegno_mensile.limite_reddito, s.lavora === null ? 'lavora' : 'reddito'),
      ],
      importo: { mensile: I.assegno_mensile.mensile, annuo: tonda(I.assegno_mensile.mensile * I.assegno_mensile.mensilita) },
      come: ['Dopo il verbale, l\'INPS ti chiede i dati socio-economici (online o con un patronato).', 'Ogni anno dichiari all\'INPS se lavori e quanto guadagni.'],
      fonti: fonti('l118_art13', 'dl146_art12ter', 'inps_assegno', 'inps_circ153'),
    }));
  }

  // accompagnamento: per gli adulti serve il 100%; per i minori basta il riconoscimento dell'assistenza continua
  const reqAcc = [
    eta !== null && eta < 18 ? null : req('Invalidità civile al 100%', inv === null ? null : inv >= 100, 'invalidita'),
    req('Il verbale riconosce l\'impossibilità di camminare senza un accompagnatore o il bisogno di assistenza continua negli atti quotidiani', s.accompagnamento, 'accompagnamento'),
    req('Non è ricoverato gratuitamente a tempo pieno in un istituto', s.ricoverato === null ? null : !s.ricoverato, 'ricoverato', 'Con un ricovero a carico dello Stato oltre 29 giorni il pagamento si sospende.'),
  ].filter(Boolean);
  voci.push(voce({
    id: 'accompagnamento', nome: 'Indennità di accompagnamento',
    sintesi: `${euro(I.accompagnamento.mensile)} al mese per ${I.accompagnamento.mensilita} mensilità, a ogni età e qualunque sia il reddito. Si può lavorare.`,
    requisiti: reqAcc,
    importo: { mensile: I.accompagnamento.mensile, annuo: tonda(I.accompagnamento.mensile * I.accompagnamento.mensilita) },
    come: ['Si chiede con lo stesso certificato medico dell\'invalidità: il medico deve indicare la richiesta di accompagnamento.', 'Se il verbale non la riconosce e la situazione è peggiorata, chiedi un aggravamento; se pensi che sia sbagliato, valuta il ricorso.'],
    fonti: fonti('l18_1980_art1', 'inps_accompagnamento', 'inps_msg628'),
  }));

  if (minori) {
    const accSi = s.accompagnamento === true;
    voci.push(voce({
      id: 'indennita_frequenza', nome: 'Indennità di frequenza (minori)',
      sintesi: `${euro(I.indennita_frequenza.mensile)} al mese, fino a ${I.indennita_frequenza.mensilita_max} mensilità, per i mesi in cui frequenta scuola, nido o terapie.`,
      requisiti: [
        req('Meno di 18 anni', eta === null ? null : eta < 18, 'eta'),
        req('Il verbale riconosce difficoltà persistenti a svolgere i compiti dell\'età, o una perdita uditiva oltre 60 decibel', s.difficolta_minore, 'difficolta_minore'),
        req('Frequenta scuola (anche nido), formazione o centri di terapia e riabilitazione', s.frequenta, 'frequenta'),
        reddito(I.indennita_frequenza.limite_reddito),
        req('Non riceve l\'indennità di accompagnamento (sono incompatibili: si sceglie la più favorevole)', s.accompagnamento === null ? null : !accSi, 'accompagnamento'),
        req('Non è ricoverato', s.ricoverato === null ? null : !s.ricoverato, 'ricoverato'),
      ],
      importo: { mensile: I.indennita_frequenza.mensile },
      come: ['Dopo il verbale, i dati di frequenza e reddito si inviano all\'INPS (online o con un patronato).', 'Ogni anno, tramite il genitore o il tutore, si conferma che i requisiti ci sono; va comunicato se cambia la scuola o se smette di frequentare.'],
      fonti: fonti('l289_1990_art1', 'inps_frequenza', 'inps_circ153'),
    }));
  }

  // cecità
  if (s.cecita === 'assoluta') {
    voci.push(voce({
      id: 'ciechi_assoluti', nome: 'Pensione e accompagnamento per ciechi assoluti',
      sintesi: `Pensione ${euro(I.ciechi_assoluti.pensione_non_ricoverati)} al mese (${euro(I.ciechi_assoluti.pensione_ricoverati)} se ricoverato), con il limite di reddito; indennità di accompagnamento ${euro(I.ciechi_assoluti.accompagnamento)} al mese, senza limiti di reddito.`,
      requisiti: [req('Cecità assoluta riconosciuta nel verbale', true), reddito(I.ciechi_assoluti.limite_reddito)],
      importo: { mensile: tonda((s.ricoverato ? I.ciechi_assoluti.pensione_ricoverati : I.ciechi_assoluti.pensione_non_ricoverati) + I.ciechi_assoluti.accompagnamento) },
      come: ['L\'indennità di accompagnamento spetta comunque, anche sopra il limite di reddito: in quel caso solo la pensione non spetta.'],
      fonti: fonti('inps_circ153'),
    }));
  } else if (s.cecita === 'parziale') {
    voci.push(voce({
      id: 'ciechi_parziali', nome: 'Pensione e indennità speciale per ciechi parziali',
      sintesi: `Pensione ${euro(I.ciechi_parziali.pensione)} al mese con il limite di reddito; indennità speciale ${euro(I.ciechi_parziali.indennita_speciale)} al mese, senza limiti di reddito.`,
      requisiti: [req('Cecità parziale (residuo visivo fino a un ventesimo) riconosciuta nel verbale', true), reddito(I.ciechi_parziali.limite_reddito)],
      importo: { mensile: tonda(I.ciechi_parziali.pensione + I.ciechi_parziali.indennita_speciale) },
      come: ['L\'indennità speciale spetta comunque, anche sopra il limite di reddito.'],
      fonti: fonti('inps_circ153', 'inps_msg628'),
    }));
  } else if (s.cecita === 'ipovedente') {
    voci.push(voce({
      id: 'ipovedenti_gravi', nome: 'Assegno a vita per ipovedenti gravi',
      sintesi: `${euro(I.ipovedenti_gravi.assegno)} al mese.`,
      requisiti: [req('Ipovisione grave (residuo visivo fino a un decimo) riconosciuta nel verbale', true), reddito(I.ipovedenti_gravi.limite_reddito)],
      importo: { mensile: I.ipovedenti_gravi.assegno },
      come: ['Dopo il verbale, l\'INPS ti chiede i dati di reddito (online o con un patronato).'],
      fonti: fonti('inps_circ153'),
    }));
  }

  if (s.sordita === true) {
    voci.push(voce({
      id: 'sordi_pensione', nome: 'Pensione per sordi',
      sintesi: `${euro(I.sordi.pensione)} al mese.`,
      requisiti: [req('Sordità riconosciuta nel verbale', true), req('Età tra 18 e 66 anni', tra(eta, 18, I.eta_assegno_sociale - 1), 'eta', nota67), reddito(I.sordi.limite_reddito)],
      importo: { mensile: I.sordi.pensione },
      come: ['Dopo il verbale, l\'INPS ti chiede i dati di reddito (online o con un patronato).'],
      fonti: fonti('inps_circ153'),
    }));
    voci.push(voce({
      id: 'sordi_comunicazione', nome: 'Indennità di comunicazione',
      sintesi: `${euro(I.sordi.indennita_comunicazione)} al mese, a ogni età e qualunque sia il reddito.`,
      requisiti: [req('Sordità riconosciuta nel verbale', true)],
      importo: { mensile: I.sordi.indennita_comunicazione },
      come: ['Spetta a titolo della sola minorazione: non conta il reddito.'],
      fonti: fonti('inps_circ153', 'inps_msg628'),
    }));
  }

  // incremento al milione
  const totale = (inv !== null && inv >= 100) || s.cecita === 'assoluta' || s.sordita === true;
  if (adulti && (totale || inv === null)) {
    const M = I.incremento_milione;
    let aumento = null;
    if (s.reddito !== null) aumento = Math.max(0, Math.min(M.massimo_mensile, (M.limite_solo - s.reddito - M.invciv_annuo) / M.mensilita));
    const coppia = s.coniugato === true
      ? req(`Reddito tuo, del coniuge e della pensione insieme fino a ${euro(M.limite_coniugato)}`, s.reddito === null || s.reddito_coniuge === null ? null : s.reddito + s.reddito_coniuge + M.invciv_annuo <= M.limite_coniugato, 'reddito_coniuge')
      : s.coniugato === false
        ? req('Non sei sposato: conta solo il tuo reddito', true)
        : req('Sei sposato? Se sì conta anche il reddito del coniuge', null, 'coniugato');
    voci.push(voce({
      id: 'incremento', nome: 'Aumento della pensione («incremento al milione»)',
      sintesi: `Fino a ${euro(M.massimo_mensile)} in più al mese per ${M.mensilita} mensilità, sopra la pensione di inabilità, per sordi o per ciechi assoluti.`,
      requisiti: [
        req('Titolare di pensione di inabilità (100%), pensione per sordi o pensione per ciechi assoluti', inv === null && !s.cecita && s.sordita === null ? null : totale, 'invalidita'),
        req(`Età tra ${M.eta_min} e ${M.eta_max} anni`, tra(eta, M.eta_min, M.eta_max), 'eta', 'Dopo i 65 anni valgono altre regole: chiedi all\'INPS.'),
        req(`Reddito personale più la pensione fino a ${euro(M.limite_solo)} l'anno`, s.reddito === null ? null : s.reddito + M.invciv_annuo < M.limite_solo, 'reddito'),
        coppia,
      ],
      importo: aumento === null ? null : { mensile: tonda(aumento), annuo: tonda(aumento * M.mensilita), stima: true },
      come: ['L\'INPS lo calcola dai redditi che dichiari: spetta il valore più basso tra il calcolo sul reddito personale e quello sul reddito di coppia.', 'Se pensi che ti spetti e non lo ricevi, chiedi la ricostituzione della pensione con un patronato.'],
      fonti: fonti('inps_circ153'),
    }));
  }
  return voci;
}

// ---------- 3. Il lavoro ----------

function lavoro(s, o, scadenze) {
  const voci = [];
  const grave = s.handicap === null ? null : s.handicap === 'comma3';
  const dip = (x) => (x === null ? null : x === 'dipendente_privato' || x === 'dipendente_pubblico');
  const eta = s.eta;

  // la persona stessa
  if (s.chi !== 'familiare' || s.lavora) {
    if (eta === null || eta >= 18) {
      voci.push(voce({
        id: 'permessi_persona', nome: 'Permessi retribuiti per chi lavora (legge 104)',
        sintesi: `${L.permessi_giorni_mese} giorni al mese oppure ${L.ore_giorno} ore al giorno di permesso pagato, in alternativa tra loro.`,
        requisiti: [
          req('Maggiorenne', eta === null ? null : eta >= 18, 'eta'),
          req('Legge 104 con situazione di gravità (art. 3, comma 3) o sostegno elevato o molto elevato', grave, 'handicap'),
          req('Lavoro dipendente, pubblico o privato', dip(s.lavora), 'lavora'),
        ],
        come: ['Chiedi i permessi al datore di lavoro; chi lavora nel privato presenta anche la domanda all\'INPS (online o con un patronato).', 'Puoi scegliere la sede di lavoro più vicina a casa, se possibile, e non puoi essere trasferito senza il tuo consenso.'],
        fonti: fonti('l104_art33', 'dlgs62_art4'),
      }));
      voci.push(voce({
        id: 'sede_persona', nome: 'Sede vicina e niente trasferimento senza consenso',
        sintesi: 'Hai diritto a scegliere, se possibile, la sede più vicina a casa e non puoi essere trasferito senza il tuo consenso.',
        requisiti: [req('Legge 104 con situazione di gravità o sostegno elevato o molto elevato', grave, 'handicap'), req('Lavoro dipendente', dip(s.lavora), 'lavora')],
        come: ['Se ti propongono un trasferimento, rispondi per iscritto che non dai il consenso, citando l\'art. 33, comma 6, della legge 104.'],
        fonti: fonti('l104_art33'),
      }));
      voci.push(voce({
        id: 'agile_persona', nome: 'Priorità nel lavoro agile',
        sintesi: 'Se l\'azienda fa accordi di lavoro agile, la tua richiesta passa prima. Chi la chiede non può essere penalizzato.',
        requisiti: [req('Legge 104 con situazione di gravità o sostegno elevato o molto elevato', grave, 'handicap'), req('Lavoro dipendente', dip(s.lavora), 'lavora')],
        come: ['Fai la richiesta per iscritto al datore di lavoro. Un rifiuto o una ritorsione per la richiesta sono nulli.'],
        fonti: fonti('l81_art18', 'l104_art33'),
      }));
      if (s.lavora === 'dipendente_pubblico') {
        voci.push(voce({
          id: 'sede_pubblico', nome: 'Scelta della sede nel pubblico impiego',
          sintesi: 'Chi è assunto da un ente pubblico con invalidità oltre i due terzi sceglie per primo la sede e ha la precedenza nei trasferimenti a domanda.',
          requisiti: [req('Invalidità oltre i due terzi (dal 67%)', s.invalidita === null ? null : s.invalidita > 66.66, 'invalidita'), req('Lavori per un ente pubblico', true)],
          come: ['Fallo valere al momento dell\'assunzione o della domanda di trasferimento.'],
          fonti: fonti('l104_art21'),
        }));
      }
      if (s.lavora === 'no' || s.lavora === null) {
        voci.push(voce({
          id: 'collocamento', nome: 'Collocamento mirato (legge 68/1999)',
          sintesi: 'Iscrizione alle liste del collocamento mirato: le aziende con almeno 15 dipendenti devono assumere una quota di persone con disabilità.',
          requisiti: [
            req(`Invalidità civile oltre il ${L.collocamento_soglia}%`, s.invalidita === null ? null : s.invalidita > L.collocamento_soglia, 'invalidita'),
            req('Età da lavoro (dai 18 anni)', eta === null ? null : eta >= 18 && eta < I.eta_assegno_sociale, 'eta'),
            req('Non lavori', s.lavora === 'no' ? true : null, 'lavora'),
          ],
          come: ['Iscriviti al servizio di collocamento mirato del centro per l\'impiego della tua provincia, con il verbale.'],
          fonti: fonti('l68_art1'),
        }));
      }
      if (dip(s.lavora) !== false) {
        voci.push(voce({
          id: 'congedo_malattia', nome: 'Congedo per malattie oncologiche, invalidanti o croniche',
          sintesi: `Fino a ${L.legge106_mesi} mesi, continuativi o a pezzi, con il posto conservato ma senza stipendio. Poi priorità nel lavoro agile.`,
          requisiti: [
            req('Lavoro dipendente, pubblico o privato', dip(s.lavora), 'lavora'),
            req(`Invalidità almeno al ${L.legge106_soglia}%`, s.invalidita === null ? null : s.invalidita >= L.legge106_soglia, 'invalidita'),
            req('L\'invalidità deriva da una malattia oncologica, invalidante o cronica, anche rara', s.malattia_cronica, 'malattia_cronica'),
          ],
          come: ['Serve il certificato del medico di famiglia o dello specialista che ti cura.', 'Il congedo parte dopo aver usato gli altri periodi di assenza giustificata; non conta per l\'anzianità né per la pensione, ma si può riscattare.'],
          fonti: fonti('l106_2025_art1'),
        }));
      }
    }
  }

  // il familiare che assiste
  if (s.chi === 'familiare' || s.fam_lavora) {
    const par = s.fam_parentela;
    const entro2 = par === null ? null : PARENTI_2.includes(par);
    const parReq = par === 'terzo_grado'
      ? req('Parente o affine di terzo grado: i genitori o il coniuge della persona mancano, sono morti, hanno almeno 65 anni o sono malati', s.fam_altri_impediti, 'fam_altri_impediti')
      : req('Coniuge, parte di unione civile, convivente di fatto, parente o affine fino al secondo grado', entro2, 'fam_parentela');
    const nonRic = req('La persona non è ricoverata a tempo pieno', s.ricoverato === null ? null : !s.ricoverato, 'ricoverato');
    voci.push(voce({
      id: 'permessi_familiare', nome: 'Permessi per assistere un familiare (legge 104)',
      sintesi: `${L.permessi_giorni_mese} giorni al mese di permesso pagato e coperto da contributi, anche di seguito. Possono dividerseli più familiari, sempre entro i 3 giorni.`,
      requisiti: [
        req('La persona assistita ha la legge 104 con situazione di gravità o sostegno elevato o molto elevato', grave, 'handicap'),
        req('Il familiare è lavoratore dipendente, pubblico o privato', dip(s.fam_lavora), 'fam_lavora'),
        parReq, nonRic,
      ],
      come: ['Chiedi i permessi al datore di lavoro; nel privato presenta anche la domanda all\'INPS (online o con un patronato).', 'Se la persona abita a più di 150 km, conserva il biglietto o un\'altra prova del viaggio.', 'Chi usa i permessi ha diritto, se possibile, alla sede più vicina alla persona assistita, non può essere trasferito senza consenso e ha priorità nel lavoro agile.'],
      fonti: fonti('l104_art33', 'dlgs62_art4'),
    }));
    if (par === 'genitore' && (eta === null || eta < 3)) {
      voci.push(voce({
        id: 'genitore_3anni', nome: 'Genitori di un bambino sotto i 3 anni',
        sintesi: `In alternativa al prolungamento del congedo parentale, ${L.ore_giorno} ore di riposo pagato al giorno fino ai 3 anni del bambino.`,
        requisiti: [req('Il bambino ha meno di 3 anni', eta === null ? null : eta < 3, 'eta'), req('Legge 104 con situazione di gravità', grave, 'handicap'), req('Lavoro dipendente', dip(s.fam_lavora), 'fam_lavora')],
        come: ['Lo chiedi al datore di lavoro e, nel privato, all\'INPS. Spetta anche se l\'altro genitore non ne ha diritto.'],
        fonti: fonti('dlgs151_art42', 'l104_art33'),
      }));
    }
    const usati = s.fam_congedo_giorni;
    const massimo = C.anni_max * 365;
    const conviveServe = par !== 'genitore';
    const primo = ['coniuge', 'unito_civile', 'convivente'].includes(par);
    voci.push(voce({
      id: 'congedo_straordinario', nome: 'Congedo straordinario retribuito (fino a 2 anni)',
      sintesi: `Fino a 2 anni nell'arco della vita lavorativa per ogni persona assistita, pagato come l'ultima retribuzione fino a ${euro(C.indennita_annua_max)} l'anno nel 2026 (${euro(C.giornaliera_max)} al giorno), con i contributi.`,
      requisiti: [
        req('La persona assistita ha la legge 104 con situazione di gravità o sostegno elevato o molto elevato', grave, 'handicap'),
        req('Il familiare è lavoratore dipendente', dip(s.fam_lavora), 'fam_lavora'),
        req('Coniuge, unito civilmente o convivente di fatto; se mancano o sono malati, i genitori; poi i figli, i fratelli e i parenti fino al terzo grado', par === null ? null : par !== 'altro', 'fam_parentela'),
        ...(conviveServe ? [req('Il familiare convive con la persona (la convivenza può iniziare anche dopo la domanda, purché ci sia per tutto il congedo)', s.fam_convive, 'fam_convive')] : []),
        ...(par && !primo && par !== 'altro' && !(par === 'genitore' && eta !== null && eta < 18) ? [req('Chi viene prima nell\'ordine manca, è morto o ha patologie invalidanti', s.fam_prima_impediti, 'fam_prima_impediti')] : []),
        req(`Restano giorni dei 2 anni${usati !== null ? ` (usati: ${usati}, restano ${Math.max(0, massimo - usati)})` : ''}`, usati === null ? true : usati < massimo, null),
        nonRic,
      ],
      come: [`Chiedilo al datore di lavoro e, nel privato, all'INPS: deve essere concesso entro ${C.giorni_risposta} giorni dalla richiesta.`, 'Il congedo non matura ferie, tredicesima e TFR, ma vale per la pensione.', 'Negli stessi giorni un altro familiare non può usare permessi o congedo per la stessa persona.'],
      fonti: fonti('dlgs151_art42', 'inps_congedo'),
    }));
    if (s.fam_data_richiesta) {
      const d = new Date(data(s.fam_data_richiesta).getTime() + C.giorni_risposta * 86400000);
      scadenze.push(scad(d, o, 'Il datore di lavoro deve concedere il congedo straordinario', `Il congedo va concesso entro ${C.giorni_risposta} giorni dalla richiesta (art. 42, comma 5, d.lgs. 151/2001).`, fonti('dlgs151_art42')));
    }
  }
  return voci;
}

// ---------- 4. Auto e parcheggio ----------

/** Categoria per le agevolazioni sull'auto: quale norma e se serve l'adattamento. */
export function categoriaAuto(s) {
  if (s.cecita === 'assoluta' || s.cecita === 'parziale') return { id: 'non_vedente', esito: true, testo: 'Persona non vedente', adattamento: false };
  if (s.sordita === true) return { id: 'sordo', esito: true, testo: 'Persona sorda', adattamento: false };
  if (s.limitazione === 'psichica') return { id: 'psichica', esito: s.accompagnamento, testo: 'Disabilità psichica o intellettiva con indennità di accompagnamento', adattamento: false, dato: 'accompagnamento' };
  if (s.limitazione === 'grave_deambulazione') return { id: 'deambulazione', esito: true, testo: 'Grave limitazione della capacità di camminare o pluriamputazioni', adattamento: false };
  if (s.limitazione === 'motoria') return { id: 'motoria', esito: s.handicap === null ? null : s.handicap !== 'no', testo: 'Ridotte o impedite capacità motorie permanenti, con legge 104', adattamento: true, dato: 'handicap' };
  if (s.limitazione === 'nessuna') return { id: 'nessuna', esito: false, testo: 'Nessuna delle categorie previste dalla legge' };
  if (s.cecita === 'ipovedente') return { id: 'ipovedente', esito: 'forse', testo: 'Ipovisione grave: verifica con il CAF se rientra tra i non vedenti' };
  return { id: null, esito: null, testo: 'Che tipo di limitazione ha la persona', dato: 'limitazione' };
}

/** Il veicolo rientra nei limiti di cilindrata o potenza? */
export function veicoloNeiLimiti(alimentazione, cilindrata, kw) {
  if (!alimentazione) return null;
  if (alimentazione === 'elettrico') return kw === null ? null : kw <= A.elettrico_kw;
  if (cilindrata === null) return null;
  return cilindrata <= (alimentazione === 'benzina' || alimentazione === 'ibrido_benzina' ? A.benzina_ibrido_cc : A.diesel_ibrido_cc);
}

function auto(s, o, scadenze) {
  const voci = [];
  if (s.auto && s.auto !== 'no') {
    const cat = categoriaAuto(s);
    const reqCat = req(`Categoria: ${cat.testo}`, cat.esito, cat.dato || 'limitazione');
    const reqAdatt = cat.adattamento ? req('L\'auto è adattata alle limitazioni (vale anche il solo cambio automatico prescritto dalla commissione medica patenti)', s.adattata, 'adattata') : null;
    const limiti = req(`Fino a ${A.benzina_ibrido_cc} cc a benzina o ibrida a benzina, ${A.diesel_ibrido_cc} cc diesel o ibrida diesel, ${A.elettrico_kw} kW elettrica`, veicoloNeiLimiti(s.alimentazione, s.cilindrata, s.kw), s.alimentazione ? (s.alimentazione === 'elettrico' ? 'kw' : 'cilindrata') : 'alimentazione');
    const intest = req(`Intestata alla persona o a un familiare di cui è fiscalmente a carico (reddito fino a ${euro(A.carico_reddito)}, ${euro(A.carico_figli_24)} per i figli fino a 24 anni)`, s.intestatario === null ? null : s.intestatario !== 'altro', 'intestatario');
    const prossima = s.data_ultimo_acquisto ? aggiungiMesi(s.data_ultimo_acquisto, A.anni * 12) : null;
    const quattro = req(`Una volta ogni ${A.anni} anni${prossima ? ` (di nuovo dal ${lungo(prossima)})` : ''}, salvo che l'auto precedente sia stata cancellata dal PRA`, prossima ? giorniTra(oggiDi(o), prossima) <= 0 : true, null, prossima ? null : 'Vale se negli ultimi 4 anni non hai comprato un\'altra auto con le agevolazioni.');
    const pieni = [reqCat, reqAdatt, limiti, intest].filter(Boolean);
    const norme = ['l449_art8', 'l388_art30'];

    if (s.auto === 'compra') {
      voci.push(voce({
        id: 'iva_auto', nome: 'IVA al 4% sull\'auto',
        sintesi: 'Al posto del 22%, sull\'acquisto dell\'auto e sui lavori di adattamento.',
        requisiti: [...pieni, quattro],
        come: ['Prima dell\'acquisto consegna al concessionario il verbale e, per l\'auto adattata, la patente speciale o la carta di circolazione con l\'adattamento.', 'Se l\'auto è adattata alla guida, la patente speciale va presa entro un anno dall\'acquisto, altrimenti si restituisce la differenza di IVA.'],
        fonti: fonti('dpr633_tabA', 'l97_1986_art1', ...norme),
      }));
      const maxDetr = tonda(A.detrazione_limite * F.aliquota / 100);
      voci.push(voce({
        id: 'detrazione_auto', nome: 'Detrazione del 19% sull\'auto',
        sintesi: `Il 19% della spesa fino a ${euro(A.detrazione_limite)}: al massimo ${euro(maxDetr)}, anche in 4 rate annuali.`,
        requisiti: [reqCat, reqAdatt, intest, quattro].filter(Boolean),
        importo: { una_tantum: maxDetr, stima: true },
        come: ['La detrazione si indica nella dichiarazione dei redditi (730 o Redditi) di chi paga ed è intestatario: conserva fattura e verbale.', 'Se il reddito della persona non basta, la detrazione spetta al familiare di cui è a carico.'],
        fonti: fonti('tuir_art15', 'l449_art8', 'l388_art30', 'tuir_art12'),
      }));
      voci.push(voce({
        id: 'trascrizione_auto', nome: 'Niente imposta di trascrizione al PRA',
        sintesi: 'Al passaggio di proprietà non si pagano l\'imposta di trascrizione e la sua addizionale provinciale.',
        requisiti: [cat.id === 'non_vedente' || cat.id === 'sordo' ? req('Per non vedenti e sordi la legge 449/1997 non lo dice in modo esplicito', 'forse') : reqCat, reqAdatt, limiti].filter(Boolean),
        come: ['Presenta il verbale all\'agenzia o allo sportello che fa il passaggio di proprietà.'],
        fonti: fonti('l449_art8', 'l388_art30'),
      }));
    }
    voci.push(voce({
      id: 'bollo_auto', nome: 'Esenzione dal bollo auto',
      sintesi: 'Per un solo veicolo, intestato alla persona o al familiare di cui è a carico.',
      requisiti: [cat.id === 'non_vedente' || cat.id === 'sordo' ? req('Per non vedenti e sordi la legge 449/1997 non lo dice in modo esplicito: chiedi all\'ufficio tributi della Regione', 'forse') : reqCat, reqAdatt, limiti, intest].filter(Boolean),
      come: ['Chiedi l\'esenzione all\'ufficio tributi della tua Regione o alle delegazioni ACI, con il verbale: tempi e moduli li decide la Regione.', 'L\'esenzione vale per un solo veicolo.'],
      fonti: fonti('l449_art8', 'l388_art30'),
    }));
    if (s.data_ultimo_acquisto && prossima && giorniTra(oggiDi(o), prossima) > 0) {
      scadenze.push(scad(prossima, o, 'Di nuovo le agevolazioni per un\'altra auto', `Sono passati ${A.anni} anni dall'ultimo acquisto agevolato (prima si può solo se l'auto è stata cancellata dal PRA).`, fonti('l97_1986_art1', 'tuir_art15')));
    }
  }

  // contrassegno
  if (s.deambulazione !== null || s.cude !== null || s.limitazione === 'grave_deambulazione' || s.limitazione === 'motoria') {
    const deamb = s.deambulazione !== null ? s.deambulazione : s.limitazione === 'grave_deambulazione' ? true : null;
    voci.push(voce({
      id: 'cude', nome: 'Contrassegno di parcheggio per disabili (CUDE)',
      sintesi: 'Parcheggi riservati e accesso alle zone a traffico limitato. È personale: vale su qualsiasi auto che ti trasporta, in tutta Italia.',
      requisiti: [req('Capacità di camminare impedita o molto ridotta, accertata dall\'ufficio medico-legale dell\'ASL', deamb, 'deambulazione')],
      come: ['Chiedi la certificazione all\'ufficio medico-legale dell\'ASL.', 'Presenta la domanda al Comune di residenza con la certificazione.', 'Vale 5 anni; per il rinnovo basta il certificato del medico di famiglia. Per un\'invalidità temporanea vale per il periodo indicato.', 'Usarlo senza la persona a bordo è un illecito.'],
      fonti: fonti('dpr495_art381'),
    }));
    if (s.data_cude) {
      const d = aggiungiMesi(s.data_cude, 60);
      scadenze.push(scad(d, o, 'Rinnovo del contrassegno di parcheggio (CUDE)', 'Il contrassegno vale 5 anni dal rilascio: per rinnovarlo serve il certificato del medico di famiglia.', fonti('dpr495_art381')));
    }
  }
  return voci;
}

// ---------- 5. Tasse, casa e salute ----------

function fisco(s) {
  const voci = [];
  const conosciuto = s.handicap !== null || s.invalidita !== null || s.cecita || s.sordita !== null;
  if (!conosciuto && s.stato !== 'ottenuto') return voci;
  const l104 = s.handicap === null ? null : s.handicap !== 'no' ? true : (s.invalidita ? 'forse' : false);
  voci.push(voce({
    id: 'spese_sanitarie', nome: 'Spese mediche e ausili nella dichiarazione dei redditi',
    sintesi: `Detrazione del ${F.aliquota}% delle spese sanitarie oltre ${euro(F.franchigia_sanitarie)}; per carrozzine, protesi, sussidi tecnici e informatici il ${F.aliquota}% su tutta la spesa; deduzione intera delle spese mediche generiche e di assistenza specifica.`,
    requisiti: [req('Riconoscimento della legge 104 (art. 3)', l104, 'handicap', l104 === 'forse' ? 'Con la sola invalidità civile: il sito dell\'Agenzia delle Entrate non è leggibile dai programmi, chiedi al CAF.' : null)],
    come: ['Conserva fatture e scontrini con il codice fiscale della persona. Per gli ausili serve anche la prescrizione o il verbale che collega l\'ausilio alla disabilità.', 'Le spese sostenute per un familiare a carico le detrae chi le paga.'],
    fonti: fonti('tuir_art15', 'tuir_art10', 'l449_art8'),
  }));
  voci.push(voce({
    id: 'assistenza_personale', nome: 'Spese per chi assiste (badante)',
    sintesi: `Detrazione del ${F.aliquota}% su una spesa fino a ${euro(F.badante_limite)} l'anno.`,
    requisiti: [
      req('Non autosufficienza negli atti della vita quotidiana', s.accompagnamento === true ? true : s.accompagnamento === false ? 'forse' : null, 'accompagnamento', 'Serve un certificato medico; l\'indennità di accompagnamento è un indizio forte.'),
      req(`Reddito complessivo di chi paga fino a ${euro(F.badante_reddito)}`, 'forse'),
    ],
    come: ['Conserva le ricevute con i dati di chi presta l\'assistenza.'],
    fonti: fonti('tuir_art15'),
  }));
  if (s.cecita === 'assoluta' || s.cecita === 'parziale') {
    voci.push(voce({
      id: 'cani_guida', nome: 'Cane guida', sintesi: `Detrazione forfettaria di ${euro(F.cani_guida)} l'anno per il mantenimento; il 19% sull'acquisto.`,
      requisiti: [req('Persona non vedente', true)], come: ['Si indica nella dichiarazione dei redditi.'], fonti: fonti('tuir_art15'),
    }));
  }
  // ticket
  const T = FONTI.ticket;
  let codice = null;
  if (s.invalidita !== null && s.invalidita >= 100) codice = s.accompagnamento ? 'C02' : 'C01';
  else if (s.invalidita !== null && s.invalidita >= 67) codice = 'C03';
  if (!codice && s.cecita === 'assoluta') codice = 'C05';
  if (!codice && s.sordita === true) codice = 'C06';
  const t = T.find((x) => x.codice === codice);
  voci.push(voce({
    id: 'ticket', nome: 'Esenzione dal ticket per invalidità',
    sintesi: t ? `Codice ${t.codice}: esenzione per ${t.esenzione}.` : 'Esenzione totale dal 67% di invalidità civile, per i ciechi assoluti o con residuo fino a 1/10 e per i sordi prelinguali.',
    requisiti: [req('Invalidità civile almeno al 67%, cecità assoluta o con residuo fino a 1/10, o sordità prelinguale', codice ? true : s.invalidita === null && !s.cecita && s.sordita === null ? null : s.cecita === 'parziale' ? 'forse' : false, 'invalidita')],
    come: [codice ? `Chiedi all'ASL o al medico di famiglia di registrare il codice ${codice} con il verbale.` : 'Sotto il 67% l\'esenzione può arrivare per reddito o per una malattia cronica: guarda «Mi spetta».', 'Per i farmaci le regole le decide la Regione.'],
    fonti: fonti('ticket_dm1991'),
  }));
  if (s.barriere === true) {
    const perc = s.abitazione_principale === false ? B.altri : s.abitazione_principale === true ? B.abitazione_principale : null;
    voci.push(voce({
      id: 'barriere', nome: 'Lavori per eliminare le barriere architettoniche',
      sintesi: `Nel ${B.anno} detrazione del ${B.abitazione_principale}% sull'abitazione principale (${B.altri}% negli altri casi) fino a ${euro(B.limite)} per immobile, in 10 anni. IVA al 4% su servoscala e mezzi simili. La detrazione speciale del 75% è finita il 31 dicembre 2025.`,
      requisiti: [
        req('Lavori su un immobile in cui vive o deve muoversi la persona (ascensori, rampe, servoscala, bagno adattato)', true),
        req(perc ? `Percentuale per te: ${perc}%` : 'È l\'abitazione principale di chi paga?', perc ? true : null, 'abitazione_principale', `Nel 2027 scende al ${B.anno_2027_abitazione_principale}% sull'abitazione principale e al ${B.anno_2027_altri}% negli altri casi.`),
      ],
      come: ['Paga con il bonifico «parlante» per le ristrutturazioni e conserva fatture e titoli edilizi.', 'Per i lavori sulle parti comuni del condominio la delibera ha una maggioranza ridotta: guarda «Condominio: i tuoi diritti».'],
      fonti: fonti('tuir_art16bis', 'dl63_art16', 'dl34_art119ter', 'dpr633_tabA'),
      rimando: { titolo: 'Condominio: i tuoi diritti', href: '../condominio/' },
    }));
  }
  return voci;
}

// ---------- 6. La scuola ----------

function scuola(s, o, scadenze) {
  const voci = [];
  if (!s.scuola || s.scuola === 'no') return voci;
  const cert = s.handicap === null ? (s.stato === 'ottenuto' ? 'forse' : null) : s.handicap !== 'no';
  voci.push(voce({
    id: 'sostegno', nome: 'Insegnante di sostegno e PEI',
    sintesi: 'Docenti specializzati per la classe e un Piano educativo individualizzato (PEI) scritto ogni anno dal gruppo di lavoro della scuola (GLO), con la famiglia.',
    requisiti: [req('Accertamento della disabilità ai fini dell\'inclusione scolastica (verbale della legge 104)', cert, 'handicap')],
    come: [
      'Consegna il verbale e il profilo di funzionamento alla segreteria della scuola.',
      'Il PEI lo elabora e approva il GLO, di cui fa parte la famiglia: indica obiettivi, strumenti, ore di sostegno con la loro motivazione e l\'assistenza.',
      'Per chi è nuovo nella scuola o ha una nuova certificazione: PEI provvisorio entro giugno, definitivo entro il 15 ottobre. Per chi resta nella stessa scuola: definitivo entro giugno.',
      'Nel passaggio da un anno all\'altro si valuta per prima cosa di mantenere le ore di sostegno dell\'anno prima.',
    ],
    fonti: fonti('l104_art13', 'dlgs66_art7'),
  }));
  voci.push(voce({
    id: 'trasporto', nome: 'Trasporto scolastico',
    sintesi: 'Comune, Provincia e Regione assicurano, nei limiti delle risorse, il trasporto per l\'inclusione scolastica; i Comuni anche il trasporto individuale per chi non può usare i mezzi pubblici.',
    requisiti: [req('Disabilità riconosciuta', cert, 'handicap')],
    come: ['Chiedi il servizio per iscritto al Comune (scuole dell\'infanzia, primarie e medie) o alla Provincia o Città metropolitana (superiori), con il verbale. Le regole precise le fissa la Regione.'],
    fonti: fonti('dlgs66_art3', 'l104_art26'),
  }));
  if (s.nuova_certificazione === true) {
    const t = oggiDi(o);
    let anno = t.getUTCFullYear();
    const [mm, gg] = FONTI.scuola.pei_definitivo.split('-').map(Number);
    let d = new Date(Date.UTC(anno, mm - 1, gg, 12));
    if (giorniTra(t, d) < 0) d = new Date(Date.UTC(anno + 1, mm - 1, gg, 12));
    scadenze.push(scad(d, o, 'PEI definitivo per le nuove certificazioni', 'Entro questa data la scuola approva il PEI definitivo (il provvisorio entro giugno).', fonti('dlgs66_art7')));
  }
  return voci;
}

// ---------- la funzione principale ----------

/**
 * Valuta permessi e agevolazioni per una persona con disabilità e per chi la assiste.
 * @param {object} persona  risposte al questionario (vedi leggi()): chi, eta, provincia, stato,
 *   invalidita (%), handicap ('no'|'comma1'|'comma3'), accompagnamento, cecita, sordita, reddito,
 *   lavora, fam_lavora, fam_parentela, auto, scuola, date (data_certificato, data_verbale, data_revisione…)
 * @param {{ oggi?: string }} opzioni  data di riferimento 'AAAA-MM-GG' (di default oggi)
 */
export function valutaDisabilita(persona = {}, { oggi } = {}) {
  const s = leggi(persona);
  const o = oggi || iso(oggiDi());
  const scadenze = [];
  const sezioni = [
    { id: 'riconoscimento', titolo: 'Il riconoscimento', voci: riconoscimento(s, o, scadenze) },
    { id: 'soldi', titolo: 'Le prestazioni economiche', voci: soldi(s) },
    { id: 'lavoro', titolo: 'Il lavoro', voci: lavoro(s, o, scadenze) },
    { id: 'auto', titolo: 'Auto e parcheggio', voci: auto(s, o, scadenze) },
    { id: 'fisco', titolo: 'Tasse, casa e salute', voci: fisco(s) },
    { id: 'scuola', titolo: 'La scuola', voci: scuola(s, o, scadenze) },
  ].filter((x) => x.voci.length);
  scadenze.sort((a, b) => a.data.localeCompare(b.data));

  // il verdetto conta i benefici, non i passi del riconoscimento (procedura, ricorso, revisione)
  const tutte = sezioni.filter((x) => x.id !== 'riconoscimento').flatMap((x) => x.voci).filter((v) => v.esito !== 'info');
  const si = tutte.filter((v) => v.esito === 'si');
  const dato = tutte.filter((v) => v.esito === 'dato');
  const forse = tutte.filter((v) => v.esito === 'forse');
  const mensile = tonda(si.filter((v) => v.importo?.mensile).reduce((t, v) => t + v.importo.mensile, 0));

  let verdetto;
  const vuoto = !Object.values(persona || {}).some((x) => x !== undefined && x !== null && x !== '');
  if (vuoto) verdetto = { tono: 'neutro', titolo: 'Rispondi alle domande', testo: 'Ti dico, requisito per requisito, permessi, prestazioni e agevolazioni, e ti segno le scadenze. Bastano le risposte che conosci.' };
  else if (si.length) verdetto = { tono: 'si', titolo: `${si.length === 1 ? 'Una cosa risulta' : `${si.length} cose risultano`} con tutti i requisiti`, testo: `${si.map((v) => v.nome).join('; ')}.${mensile ? ` Prestazioni economiche: circa ${euro(mensile)} al mese, secondo gli importi 2026.` : ''}${dato.length ? ` Per altre ${dato.length} serve ancora un dato.` : ''} Decidono l'INPS e gli altri enti: qui trovi requisiti e passi.` };
  else if (dato.length) verdetto = { tono: 'neutro', titolo: `Mancano alcuni dati per ${dato.length === 1 ? 'una voce' : `${dato.length} voci`}`, testo: 'Rispondi alle domande indicate accanto ai requisiti con il punto di domanda.' };
  else if (forse.length) verdetto = { tono: 'forse', titolo: 'Ci sono cose da verificare', testo: 'Alcuni requisiti dipendono da documenti o da scelte di altri enti: guarda le voci con il punto esclamativo.' };
  else verdetto = { tono: 'no', titolo: 'Con queste risposte non risultano benefici', testo: 'Controlla il verbale: percentuale, legge 104 e accompagnamento cambiano molto. Un patronato può aiutarti gratis.' };

  const fontiUsate = unici(sezioni.flatMap((x) => x.voci.flatMap((v) => v.fonti || [])));
  return {
    verificato: VERIFICATO,
    oggi: o,
    verdetto,
    procedura: procedura(s.provincia, s.eta, o),
    sezioni,
    scadenze,
    stima_mensile: mensile,
    fonti: fontiUsate,
    avvertenze: FONTI.avvertenze,
    rimandi: [
      { titolo: 'Mi spetta', href: '../mi-spetta/', testo: 'Assegno unico, ADI, esenzione dal ticket per reddito e gli altri aiuti per la famiglia.' },
      { titolo: 'Condominio: i tuoi diritti', href: '../condominio/', testo: 'La maggioranza per i lavori contro le barriere architettoniche nelle parti comuni.' },
    ],
  };
}

const SEGNO = { si: 'SÌ', no: 'NO', dato: 'SERVE UN DATO', forse: 'DA VERIFICARE', info: 'COME FARE' };

/** L'esito in testo semplice (per la chat e per il server MCP). */
export function testo(esito) {
  if (!esito) return '';
  const r = [];
  r.push(`${esito.verdetto.titolo}.`, esito.verdetto.testo, '');
  for (const sez of esito.sezioni || []) {
    r.push(`== ${sez.titolo} ==`);
    for (const v of sez.voci) {
      r.push(`[${SEGNO[v.esito] || v.esito}] ${v.nome}: ${v.sintesi}`);
      if (v.importo?.mensile && v.esito === 'si') r.push(`  Importo 2026: ${euro(v.importo.mensile)} al mese${v.importo.annuo ? ` (${euro(v.importo.annuo)} l'anno)` : ''}${v.importo.stima ? ', stima' : ''}.`);
      for (const q of v.requisiti || []) r.push(`  - ${q.testo.replace(/\.$/, '')}: ${SEGNO[q.esito].toLowerCase()}${q.nota ? ` (${q.nota.replace(/\.$/, '')})` : ''}`);
      if (v.come?.length) { r.push('  Come fare:'); v.come.forEach((c, i) => r.push(`  ${i + 1}. ${c}`)); }
    }
    r.push('');
  }
  if (esito.scadenze?.length) {
    r.push('== Scadenze ==');
    for (const s of esito.scadenze) r.push(`- ${lungo(data(s.data))}: ${s.titolo}${s.scaduta ? ' (passata)' : ''}. ${s.testo}`);
    r.push('');
  }
  if (esito.avvertenze?.length) { r.push('Avvertenze:'); esito.avvertenze.forEach((a) => r.push(`- ${a}`)); }
  if (esito.fonti?.length) {
    r.push(`Fonti (verificate il ${lungo(data(esito.verificato))}):`);
    for (const f of esito.fonti) r.push(`- ${f.titolo}: ${f.url}`);
  }
  r.push('Informazioni sulle regole, non un parere medico o legale: decidono l\'INPS e gli altri enti. Un patronato ti aiuta gratis.');
  return r.join('\n');
}
