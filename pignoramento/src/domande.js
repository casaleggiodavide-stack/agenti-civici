// Le domande di «Cosa possono pignorarmi». Compaiono solo quelle che servono per il creditore
// e per il bene scelti. I dati personali (sezione «tuoi») restano nel browser.

import { CREDITORI, OGGETTI, FASI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'La situazione' },
  { id: 'atto', titolo: 'L\'atto che ti è arrivato', aiuto: 'Le date sono quelle della notifica: la relata dell\'ufficiale giudiziario, la ricevuta della raccomandata o della PEC.' },
  { id: 'numeri', titolo: 'I numeri', aiuto: 'Gli importi netti li trovi nella busta paga, nel cedolino della pensione o nell\'estratto conto.' },
  { id: 'lettera', titolo: 'La lettera' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const ogg = (...o) => (r) => o.includes(r.oggetto);
const ader = (r) => r.creditore === 'ader';
const conLettera = (r) => Boolean(r.creditore && r.oggetto) && r.lettera !== 'nessuna';

export const DOMANDE = [
  { id: 'creditore', sezione: 'cosa', tipo: 'scelta', etichetta: 'Chi vuole essere pagato?', opzioni: CREDITORI },
  { id: 'oggetto', sezione: 'cosa', tipo: 'scelta', etichetta: 'Cosa vogliono pignorare (o cosa ti preoccupa)?', opzioni: OGGETTI },

  { id: 'fase', sezione: 'atto', tipo: 'scelta', etichetta: 'A che punto sei?', opzioni: FASI, visibile: (r) => Boolean(r.creditore) },
  { id: 'data_atto', sezione: 'atto', tipo: 'data', etichetta: 'Quando ti è stato notificato?', aiuto: 'Il giorno della consegna, non quello scritto in testa all\'atto.', visibile: (r) => Boolean(r.fase) && r.fase !== 'nessuno' },
  { id: 'debito', sezione: 'atto', tipo: 'euro', segnaposto: 'es. 4.800', etichetta: 'Quanto chiede il creditore, in tutto?', aiuto: 'Il totale scritto nel precetto, nella cartella o nel pignoramento.', visibile: (r) => Boolean(r.oggetto) },

  // stipendio e pensione (e gli accrediti futuri sul conto)
  { id: 'netto', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 1.450', etichetta: 'Quanto ti arriva al mese, netto?', aiuto: 'Stipendio: il netto in busta paga. Pensione: il netto del cedolino. Per il conto: lo stipendio o la pensione che ti arriva ogni mese.', visibile: (r) => ogg('stipendio', 'pensione')(r) || (r.oggetto === 'conto' && ['stipendio', 'pensione'].includes(r.accredito)) },
  { id: 'quota_giudice', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 350', etichetta: 'Quanto ha stabilito il giudice al mese?', aiuto: 'Per il mantenimento la misura del pignoramento la fissa il presidente del tribunale con un decreto.', visibile: (r) => r.creditore === 'alimenti' && ogg('stipendio', 'pensione')(r) },
  { id: 'altri', sezione: 'numeri', tipo: 'scelta', etichetta: 'Ci sono già altri pignoramenti su questa somma?', opzioni: [['no', 'No'], ['stessa', 'Sì, di un altro creditore dello stesso tipo'], ['diversa', 'Sì, per un\'altra causa (per esempio tasse o mantenimento)']], visibile: (r) => ogg('stipendio', 'pensione')(r) },
  { id: 'gia_trattenuto', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 290', etichetta: 'Quanto ti trattengono già al mese per gli altri pignoramenti?', visibile: (r) => ogg('stipendio', 'pensione')(r) && ['stessa', 'diversa'].includes(r.altri) },
  { id: 'cessione', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 280', etichetta: 'Rata della cessione del quinto o della delega, se ne hai una', aiuto: 'Lascia vuoto se non hai cessioni.', visibile: ogg('stipendio') },

  // conto
  { id: 'accredito', sezione: 'numeri', tipo: 'scelta', etichetta: 'Da dove arrivano i soldi sul conto?', opzioni: [['stipendio', 'Dallo stipendio'], ['pensione', 'Dalla pensione'], ['misti', 'In parte da stipendio o pensione, in parte da altro'], ['altro', 'Da altro: risparmi, affitti, lavoro autonomo, regali']], visibile: ogg('conto') },
  { id: 'saldo', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 2.300', etichetta: 'Quanto c\'era sul conto il giorno del pignoramento?', visibile: ogg('conto') },
  { id: 'saldo_lavoro', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 1.600', etichetta: 'Di quel saldo, quanto veniva da stipendio o pensione?', visibile: (r) => r.oggetto === 'conto' && r.accredito === 'misti' },
  { id: 'ultimo_accredito', sezione: 'numeri', tipo: 'euro', segnaposto: 'es. 1.380', etichetta: 'Ultimo stipendio accreditato prima del pignoramento', aiuto: 'Con l\'Agenzia delle entrate-Riscossione l\'ultimo stipendio sul conto non si blocca.', visibile: (r) => r.oggetto === 'conto' && ader(r) && ['stipendio', 'misti'].includes(r.accredito) },

  // casa
  { id: 'unico_immobile', sezione: 'numeri', tipo: 'si_no', etichetta: 'È l\'unico immobile di cui sei proprietario?', aiuto: 'Contano anche le quote di case ereditate e i terreni edificabili.', visibile: (r) => r.oggetto === 'casa' && ader(r) },
  { id: 'residenza', sezione: 'numeri', tipo: 'si_no', etichetta: 'Ci abiti e hai lì la residenza?', visibile: (r) => r.oggetto === 'casa' && ader(r) && r.unico_immobile === true },
  { id: 'lusso', sezione: 'numeri', tipo: 'si_no', etichetta: 'È di lusso o di categoria catastale A/8 o A/9?', aiuto: 'La categoria è nella visura catastale: A/8 ville, A/9 castelli e palazzi di pregio.', visibile: (r) => r.oggetto === 'casa' && ader(r) && r.residenza === true },

  // auto e beni
  { id: 'strumentale', sezione: 'numeri', tipo: 'si_no', etichetta: 'Il veicolo ti serve per la tua impresa o professione?', visibile: ogg('auto') },
  { id: 'beni_altri', sezione: 'numeri', tipo: 'si_no', etichetta: 'In casa ci sono cose di altre persone (coniuge, figli, coinquilini)?', visibile: ogg('beni') },

  // lettera
  {
    id: 'lettera', sezione: 'lettera', tipo: 'scelta', etichetta: 'Quale lettera ti serve?', visibile: (r) => Boolean(r.creditore && r.oggetto),
    opzioni: [['limiti', 'Al datore di lavoro o all\'INPS: applicate i limiti di legge'], ['banca', 'Alla banca: il dettaglio delle somme bloccate'], ['rate', 'Al creditore: proposta di pagare a rate'], ['nessuna', 'Nessuna lettera']],
  },

  // dati per la lettera
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: conLettera },
  { id: 'codice_fiscale', sezione: 'tuoi', tipo: 'testo', etichetta: 'Codice fiscale', visibile: conLettera },
  { id: 'destinatario', sezione: 'tuoi', tipo: 'testo', etichetta: 'A chi scrivi', segnaposto: 'es. Ufficio personale di Rossi srl, INPS sede di Bari, Banca X filiale di Y', visibile: conLettera },
  { id: 'pec_destinatario', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email del destinatario', visibile: conLettera },
  { id: 'riferimento', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero della procedura o della pratica', segnaposto: 'es. R.G.E. 1234/2026 Tribunale di Bari', visibile: conLettera },
  { id: 'nome_creditore', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome del creditore', visibile: conLettera },
  { id: 'rata_proposta', sezione: 'tuoi', tipo: 'euro', segnaposto: 'es. 150', etichetta: 'Rata mensile che puoi pagare', visibile: (r) => conLettera(r) && r.lettera === 'rate' },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'PEC o email dove ricevere la risposta', visibile: conLettera },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bari', visibile: conLettera },
];

