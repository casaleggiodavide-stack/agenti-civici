// Le domande di «Carta d'identità, passaporto e patente». La data di nascita serve solo per
// il calcolo del compleanno e resta su questo dispositivo: non va mai nell'indirizzo della pagina.
// Il Comune lo sceglie la ricerca dell'interfaccia; nell'ancora va al massimo il codice ISTAT.

import { CATEGORIE } from './regole.js';

export const SEZIONI = [
  { id: 'chi', titolo: 'Per chi', aiuto: 'Le scadenze dipendono dall\'età e dal giorno del compleanno. Le risposte restano su questo dispositivo.' },
  { id: 'comune', titolo: 'Il tuo Comune', sempre: true, aiuto: 'Il Comune di residenza: è lì che si chiede la carta d\'identità. Facoltativo.' },
  { id: 'ci', titolo: 'Carta d\'identità' },
  { id: 'passaporto', titolo: 'Passaporto' },
  { id: 'patente', titolo: 'Patente' },
  { id: 'imprevisti', titolo: 'Se hai perso un documento' },
  { id: 'viaggio', titolo: 'Se devi partire' },
  { id: 'minore', titolo: 'Se è per un minore' },
];

const anni = (r) => {
  if (r.nascita && /^\d{4}-\d{2}-\d{2}$/.test(r.nascita)) {
    const n = new Date(`${r.nascita}T12:00:00Z`), o = new Date();
    return o.getUTCFullYear() - n.getUTCFullYear() - (o.getUTCMonth() * 100 + o.getUTCDate() < n.getUTCMonth() * 100 + n.getUTCDate() ? 1 : 0);
  }
  return r.eta === undefined || r.eta === '' || !Number.isFinite(Number(r.eta)) ? null : Number(r.eta);
};
const minore = (r) => r.per_chi === 'figlio' || (anni(r) !== null && anni(r) < 18);

export const DOMANDE = [
  { id: 'per_chi', sezione: 'chi', tipo: 'scelta', etichetta: 'Di chi sono i documenti?', opzioni: [['me', 'Miei'], ['figlio', 'Di mio figlio o mia figlia minorenne']] },
  { id: 'nascita', sezione: 'chi', tipo: 'data', etichetta: 'Data di nascita', aiuto: 'Serve per il compleanno: carta d\'identità e patente scadono quel giorno. Se preferisci non scriverla, indica solo l\'età qui sotto: il calcolo sarà indicativo.' },
  { id: 'eta', sezione: 'chi', tipo: 'numero', segnaposto: 'es. 47', etichetta: 'Oppure solo l\'età', visibile: (r) => !r.nascita },

  { id: 'diritti_comune', sezione: 'comune', tipo: 'euro', segnaposto: 'es. 5,42', etichetta: 'Diritti del Comune per la carta d\'identità, se li conosci', aiuto: 'Ogni Comune decide i suoi diritti fissi e di segreteria: li trovi sul sito del Comune o li chiedi all\'anagrafe.' },

  { id: 'ci_tipo', sezione: 'ci', tipo: 'scelta', etichetta: 'Che carta d\'identità hai?', opzioni: [['cie', 'Elettronica (la tessera di plastica con il chip)'], ['cartacea', 'Di carta (il libretto)'], ['nessuna', 'Non ce l\'ho']] },
  { id: 'ci_scadenza', sezione: 'ci', tipo: 'data', etichetta: 'Data di scadenza scritta sulla carta', visibile: (r) => ['cie', 'cartacea'].includes(r.ci_tipo) },
  { id: 'ci_rilascio', sezione: 'ci', tipo: 'data', etichetta: 'Se non trovi la scadenza: data di emissione', aiuto: 'Calcolo la scadenza con la data di nascita; vale per le carte elettroniche dal luglio 2016.', visibile: (r) => r.ci_tipo === 'cie' && !r.ci_scadenza },
  { id: 'ci_espatrio', sezione: 'ci', tipo: 'si_no', nonSo: true, etichetta: 'È valida per l\'espatrio?', aiuto: 'Se sul retro c\'è scritto «non valida per l\'espatrio», rispondi no.', visibile: (r) => r.ci_tipo === 'cie' },

  { id: 'pass_ha', sezione: 'passaporto', tipo: 'si_no', etichetta: 'Hai il passaporto?' },
  { id: 'pass_scadenza', sezione: 'passaporto', tipo: 'data', etichetta: 'Data di scadenza del passaporto', visibile: (r) => r.pass_ha === true },
  { id: 'pass_rilascio', sezione: 'passaporto', tipo: 'data', etichetta: 'Se non trovi la scadenza: data di rilascio', visibile: (r) => r.pass_ha === true && !r.pass_scadenza },

  { id: 'pat_cat', sezione: 'patente', tipo: 'scelta', etichetta: 'Hai la patente? Di che categoria?', opzioni: [...Object.entries(CATEGORIE), ['nessuna', 'Non ho la patente']] },
  { id: 'pat_scadenza', sezione: 'patente', tipo: 'data', etichetta: 'Data di scadenza (campo 4b della patente)', visibile: (r) => CATEGORIE[r.pat_cat] !== undefined },
  { id: 'pat_rilascio', sezione: 'patente', tipo: 'data', etichetta: 'Se non trovi la scadenza: data di rilascio (campo 4a)', visibile: (r) => CATEGORIE[r.pat_cat] !== undefined && !r.pat_scadenza },
  { id: 'pat_cml', sezione: 'patente', tipo: 'si_no', etichetta: 'Rinnovi in Commissione medica locale o con il diabetologo dell\'ASL?', aiuto: 'Succede per alcune malattie, per le patenti speciali e per le patenti C dopo i 65 anni.', visibile: (r) => ['ab', 'c', 'd'].includes(r.pat_cat) },

  { id: 'perso', sezione: 'imprevisti', tipo: 'scelta', etichetta: 'Hai perso un documento o te l\'hanno rubato?', opzioni: [['nessuno', 'No'], ['ci', 'La carta d\'identità'], ['passaporto', 'Il passaporto'], ['patente', 'La patente'], ['tutti', 'Tutto il portafoglio']] },
  { id: 'perso_dove', sezione: 'imprevisti', tipo: 'scelta', etichetta: 'Dove è successo?', opzioni: [['italia', 'In Italia'], ['estero', 'All\'estero']], visibile: (r) => r.perso && r.perso !== 'nessuno' },

  { id: 'viaggio', sezione: 'viaggio', tipo: 'scelta', etichetta: 'Devi andare all\'estero?', opzioni: [['no', 'No'], ['ue', 'Sì, in un Paese dell\'Unione europea'], ['extra', 'Sì, fuori dall\'Unione europea']] },
  { id: 'partenza', sezione: 'viaggio', tipo: 'data', etichetta: 'Quando parti?', visibile: (r) => r.viaggio === 'ue' || r.viaggio === 'extra' },

  { id: 'assenso', sezione: 'minore', tipo: 'scelta', etichetta: 'I genitori possono andare insieme allo sportello?', visibile: minore,
    opzioni: [['entrambi', 'Sì, veniamo tutti e due'], ['uno_assente', 'Uno dei due non può venire, ma è d\'accordo'], ['contrario', 'L\'altro genitore non è d\'accordo o non si trova']] },
  { id: 'con_chi', sezione: 'minore', tipo: 'scelta', etichetta: 'Con chi viaggia?', visibile: (r) => minore(r) && (r.viaggio === 'ue' || r.viaggio === 'extra'),
    opzioni: [['genitore', 'Con almeno un genitore'], ['altri', 'Con un\'altra persona, la scuola o un gruppo'], ['compagnia', 'Affidato alla compagnia aerea o di navigazione'], ['solo', 'Da solo']] },
];

/** Dalle risposte del questionario all'argomento di valutaDocumenti (il Comune scelto è in r.comune). */
export function argomenti(r = {}) {
  return { ...r };
}
