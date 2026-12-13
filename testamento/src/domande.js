// Le domande di «Fare testamento». Compaiono solo quelle che servono.
// Nessun dato personale: niente nomi, codici fiscali o numeri di conto. La traccia del
// testamento ha gli spazi vuoti, da riempire a mano quando la ricopi.

import { COPPIA, SCOPI } from './regole.js';

export const SEZIONI = [
  { id: 'famiglia', titolo: 'La tua famiglia', aiuto: 'Conta la famiglia di oggi: le quote si calcolano su chi c\'è al momento della morte, quindi rifai il conto se cambia qualcosa.' },
  { id: 'patrimonio', titolo: 'Il patrimonio, per l\'esempio in euro', aiuto: 'Basta una cifra tonda. Resta su questo dispositivo.' },
  { id: 'scopo', titolo: 'Cosa vuoi fare' },
  { id: 'altro', titolo: 'Altre cose che cambiano il quadro' },
];

const senzaFigli = (r) => r.figli === 0;

/** Dalle risposte del questionario alla situazione per valutaTestamento. */
export function situazione(r = {}) {
  const s = { ...r };
  if (r.genitori !== undefined && r.genitori !== null && r.genitori !== '') s.genitori = Number(r.genitori);
  return s;
}

export const DOMANDE = [
  { id: 'coppia', sezione: 'famiglia', tipo: 'scelta', etichetta: 'Qual è la tua situazione di coppia?', opzioni: Object.entries(COPPIA) },
  { id: 'figli', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Quanti figli hai? (anche adottivi)', aiuto: 'Conta anche un figlio morto che ha lasciato figli: i suoi figli prendono il suo posto. Scrivi 0 se non ne hai.' },
  { id: 'genitori', sezione: 'famiglia', tipo: 'scelta', etichetta: 'Quanti dei tuoi genitori sono vivi?', opzioni: [['0', 'Nessuno'], ['1', 'Uno'], ['2', 'Tutti e due']], visibile: senzaFigli },
  { id: 'nonni', sezione: 'famiglia', tipo: 'si_no', etichetta: 'Hai dei nonni ancora vivi?', visibile: (r) => senzaFigli(r) && r.genitori === '0' },
  { id: 'fratelli', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Quanti fratelli e sorelle hai, con gli stessi genitori?', aiuto: 'Non hanno la legittima, ma senza testamento ereditano se non hai figli. Scrivi 0 se non ne hai.', visibile: senzaFigli },
  { id: 'unilaterali', sezione: 'famiglia', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'E fratelli o sorelle con un solo genitore in comune?', aiuto: 'Senza testamento prendono la metà degli altri. Scrivi 0 se non ne hai.', visibile: senzaFigli },

  { id: 'patrimonio', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 250.000', etichetta: 'Quanto vale oggi, più o meno, il tuo patrimonio, tolti i debiti?', aiuto: 'Case (al valore di mercato), conti, titoli, quote, meno mutui e prestiti.' },
  { id: 'donazioni', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 40.000', etichetta: 'Quanto valgono le donazioni che hai già fatto?', aiuto: 'Per esempio una casa o dei soldi dati a un figlio. Contano per calcolare la legittima. Scrivi 0 se nessuna.' },
  { id: 'casa', sezione: 'patrimonio', tipo: 'si_no', etichetta: 'La casa in cui vive la famiglia è tua, o in comune con il coniuge?', visibile: (r) => ['coniuge', 'unione_civile', 'separato', 'convivente'].includes(r.coppia) },

  { id: 'scopo', sezione: 'scopo', tipo: 'scelta', etichetta: 'Cosa vuoi ottenere?', opzioni: Object.entries(SCOPI) },
  { id: 'lascito', sezione: 'scopo', tipo: 'euro', segnaposto: 'es. 60.000', etichetta: 'Quanto vorresti lasciare, più o meno, a quella persona o a quell\'ente?', aiuto: 'Controllo se sta dentro il limite della legge.', visibile: (r) => ['coniuge', 'figlio', 'convivente', 'terzi'].includes(r.scopo) },
  { id: 'forma', sezione: 'scopo', tipo: 'scelta', etichetta: 'Come pensi di farlo?', opzioni: [['olografo', 'Lo scrivo io, a mano'], ['pubblico', 'Dal notaio'], ['non_so', 'Non so ancora']] },
  { id: 'esecutore', sezione: 'scopo', tipo: 'si_no', etichetta: 'Vuoi nominare una persona che si occupi di eseguire il testamento?', aiuto: 'È l\'esecutore testamentario: non è obbligatorio.' },

  { id: 'gia_testamento', sezione: 'altro', tipo: 'si_no', etichetta: 'Hai già fatto un testamento?' },
  { id: 'figli_minori', sezione: 'altro', tipo: 'si_no', etichetta: 'Hai figli minorenni?', visibile: (r) => Number(r.figli) > 0 },
  { id: 'polizze', sezione: 'altro', tipo: 'si_no', etichetta: 'Hai polizze vita con un beneficiario?' },
  { id: 'cointestati', sezione: 'altro', tipo: 'si_no', etichetta: 'Hai conti cointestati?' },
  { id: 'impresa', sezione: 'altro', tipo: 'si_no', etichetta: 'Hai un\'impresa o quote di una società?' },
  { id: 'estero', sezione: 'altro', tipo: 'si_no', etichetta: 'Vivi all\'estero, hai un\'altra cittadinanza o beni all\'estero?' },
];
