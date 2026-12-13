// Le domande di «Bollo, RC e revisione dell'auto». Nessun dato personale: niente targa né nomi,
// solo le caratteristiche dell'auto e le date, salvate sul dispositivo.

import { ELENCO_REGIONI, ALIMENTAZIONI, NOMI_MESI } from './regole.js';

export const SEZIONI = [
  { id: 'auto', titolo: 'La tua auto', aiuto: 'Trovi tutto sulla carta di circolazione: kW alla riga P.2, classe Euro alla riga V.9, prima immatricolazione alla riga B.' },
  { id: 'bollo', titolo: 'Il bollo' },
  { id: 'rc', titolo: 'L\'assicurazione (RC auto)', aiuto: 'La classe CU è scritta sull\'attestato di rischio, nell\'area riservata della compagnia.' },
  { id: 'revisione', titolo: 'La revisione' },
];

const anni = (r) => {
  const d = r.immatricolazione ? new Date(r.immatricolazione) : null;
  return d && !Number.isNaN(d.getTime()) ? new Date().getFullYear() - d.getFullYear() : null;
};
const piccola = (r) => Number(r.kw) > 0 && Number(r.kw) <= 80 && !['elettrica', 'solo_gas'].includes(r.alimentazione);

export const DOMANDE = [
  { id: 'regione', sezione: 'auto', tipo: 'elenco', etichetta: 'In che Regione abiti?', aiuto: 'Il bollo va alla Regione dove risiede chi lo paga. In Trentino-Alto Adige scegli la tua Provincia.', opzioni: ELENCO_REGIONI },
  { id: 'kw', sezione: 'auto', tipo: 'numero', segnaposto: 'es. 85', etichetta: 'Potenza in kW', aiuto: 'Riga P.2 della carta di circolazione. Se trovi solo i cavalli (CV), dividi per 1,36.' },
  { id: 'euro', sezione: 'auto', tipo: 'scelta', etichetta: 'Classe ambientale', opzioni: [['0', 'Euro 0'], ['1', 'Euro 1'], ['2', 'Euro 2'], ['3', 'Euro 3'], ['4', 'Euro 4'], ['5', 'Euro 5'], ['6', 'Euro 6 o successive']], visibile: (r) => r.alimentazione !== 'elettrica' },
  { id: 'alimentazione', sezione: 'auto', tipo: 'scelta', etichetta: 'Alimentazione', opzioni: ALIMENTAZIONI },
  { id: 'immatricolazione', sezione: 'auto', tipo: 'data', etichetta: 'Data di prima immatricolazione', aiuto: 'Riga B della carta di circolazione. Serve per scadenze, esenzioni, superbollo e revisione.' },
  { id: 'uso', sezione: 'auto', tipo: 'scelta', etichetta: 'Come la usi?', opzioni: [['privato', 'Uso privato'], ['taxi_ncc', 'Taxi o noleggio con conducente']] },
  { id: 'storica', sezione: 'auto', tipo: 'si_no', etichetta: 'Ha il certificato di rilevanza storica annotato sulla carta di circolazione?', aiuto: 'Lo rilasciano i registri storici (ASI, Storico Lancia, Italiano Fiat, Italiano Alfa Romeo, FMI) per le auto di 20-29 anni.', visibile: (r) => anni(r) !== null && anni(r) >= 19 && anni(r) < 31 },
  { id: 'disabilita', sezione: 'auto', tipo: 'si_no', etichetta: 'L\'auto è di una persona con disabilità, o di chi la ha fiscalmente a carico, con le agevolazioni della legge 104?', aiuto: 'Benzina o ibrida fino a 2.000 cc, diesel fino a 2.800 cc, elettrica fino a 150 kW: il bollo non si paga.' },

  { id: 'mese_bollo', sezione: 'bollo', tipo: 'elenco', etichetta: 'Mese di scadenza dell\'ultimo bollo pagato', aiuto: 'È scritto sulla ricevuta («validità fino a» o «mese di scadenza»). Se non lo sai, calcolo dalla data di immatricolazione.', opzioni: NOMI_MESI.map((m, i) => [String(i + 1), m.charAt(0).toUpperCase() + m.slice(1)]) },
  { id: 'anno_bollo', sezione: 'bollo', tipo: 'numero', segnaposto: 'es. 2026', etichetta: 'Anno di quella scadenza', visibile: (r) => !!r.mese_bollo },
  { id: 'intestatario', sezione: 'bollo', tipo: 'scelta', etichetta: 'A chi è intestata l\'auto?', aiuto: 'Serve per l\'esenzione del 2027, che vale solo per le persone.', opzioni: [['persona', 'A me (persona fisica)'], ['societa', 'A una società o a una ditta']], visibile: piccola },
  { id: 'altra_auto', sezione: 'bollo', tipo: 'si_no', etichetta: 'Hai un\'altra auto a benzina o gasolio fino a 80 kW con meno kW di questa?', aiuto: 'L\'esenzione del 2027 vale per una sola auto: quella con meno kW.', visibile: (r) => piccola(r) && r.intestatario !== 'societa' },
  { id: 'arretrato_anno', sezione: 'bollo', tipo: 'numero', segnaposto: 'es. 2022', etichetta: 'Hai un bollo mai pagato? In che anno andava pagato?', aiuto: 'Lascia vuoto se no. Calcolo quando si prescrive.' },

  { id: 'classe_cu', sezione: 'rc', tipo: 'numero', segnaposto: 'es. 9', etichetta: 'Classe di merito CU (da 1 a 18)', aiuto: 'La classe di conversione universale, uguale per tutte le compagnie. Non la classe interna della compagnia.', visibile: (r) => r.nuova_auto !== true },
  { id: 'sinistri', sezione: 'rc', tipo: 'numero', segnaposto: 'es. 0', etichetta: 'Quanti incidenti con colpa tua (oltre il 50%) la compagnia ha pagato nell\'ultimo anno?', aiuto: 'Conta il periodo che finisce 60 giorni prima della scadenza.', visibile: (r) => r.nuova_auto !== true },
  { id: 'scadenza_rc', sezione: 'rc', tipo: 'data', etichetta: 'Quando scade l\'RC auto?' },
  { id: 'nuova_auto', sezione: 'rc', tipo: 'si_no', etichetta: 'Stai assicurando un\'auto o una moto in più, comprata da te o da un familiare che vive con te?' },
  { id: 'classe_familiare', sezione: 'rc', tipo: 'numero', segnaposto: 'es. 3', etichetta: 'La classe CU migliore tra i veicoli già assicurati da te o da un familiare convivente', visibile: (r) => r.nuova_auto === true },
  { id: 'sinistri_familiare', sezione: 'rc', tipo: 'si_no', etichetta: 'Su quella polizza ci sono sinistri con colpa esclusiva, principale o pari negli ultimi 5 anni?', aiuto: 'Li trovi nella tabella dei sinistri dell\'attestato di rischio.', visibile: (r) => r.nuova_auto === true },
  { id: 'non_rinnova', sezione: 'rc', tipo: 'si_no', etichetta: 'La compagnia ti ha detto che non vuole rinnovare?' },

  { id: 'ultima_revisione', sezione: 'revisione', tipo: 'data', etichetta: 'Data dell\'ultima revisione', aiuto: 'È sul tagliando adesivo della carta di circolazione. Lascia vuoto se l\'auto ha meno di 4 anni e non l\'ha mai fatta.' },
  { id: 'mai_revisionata', sezione: 'revisione', tipo: 'si_no', etichetta: 'L\'auto non ha mai fatto la revisione?', visibile: (r) => !r.ultima_revisione && anni(r) !== null && anni(r) >= 4 },
];

/** Dalle risposte del questionario agli argomenti di valuta. */
export function daRisposte(r = {}, oggi) {
  const o = { ...r };
  for (const k of Object.keys(o)) if (o[k] === '' || o[k] === null || o[k] === undefined || o[k] === 'non_so') delete o[k];
  if (oggi) o.oggi = oggi;
  return o;
}
