// Le domande di «Infortunio sul lavoro e malattia professionale». Compaiono solo quelle che servono.
// I dati per le lettere (sezione «tuoi») restano nel browser e non entrano mai nell'indirizzo.

import { EVENTI, CHI, MEZZI, DECISIONI, ANZIANITA } from './regole.js';

export const SEZIONI = [
  { id: 'evento', titolo: 'Che cosa è successo', aiuto: 'Bastano tre risposte per sapere chi deve fare cosa e entro quando.' },
  { id: 'avvisi', titolo: 'Avviso e certificato' },
  { id: 'soldi', titolo: 'Quanto ti spetta per i giorni a casa', aiuto: 'Servono per stimare l\'indennità giornaliera. Usa le cifre lorde della busta paga.' },
  { id: 'inail', titolo: 'La decisione dell\'INAIL', aiuto: 'Se l\'INAIL ti ha già scritto: da lì partono i termini per l\'opposizione.' },
  { id: 'tuoi', titolo: 'I dati per le lettere', aiuto: 'Restano su questo dispositivo e servono solo a riempire le lettere.' },
];

const pronto = (r) => Boolean(r.tipo_evento && r.chi);
const itinere = (r) => r.tipo_evento === 'itinere';
const malattia = (r) => r.tipo_evento === 'malattia';
const paga = (r) => pronto(r) && r.chi !== 'studente';

export const DOMANDE = [
  { id: 'tipo_evento', sezione: 'evento', tipo: 'scelta', etichetta: 'Che cosa è successo?', opzioni: EVENTI },
  { id: 'chi', sezione: 'evento', tipo: 'scelta', etichetta: 'Che rapporto di lavoro hai?', opzioni: CHI },
  { id: 'data_evento', sezione: 'evento', tipo: 'data', etichetta: 'In che giorno è successo?', aiuto: 'Per una malattia: il giorno della prima diagnosi o del primo certificato che la collega al lavoro.' },
  { id: 'mezzo', sezione: 'evento', tipo: 'scelta', etichetta: 'Come ti spostavi?', opzioni: MEZZI, visibile: itinere },
  { id: 'mezzo_necessario', sezione: 'evento', tipo: 'si_no', etichetta: 'Usare il mezzo privato era necessario?', aiuto: 'Per esempio: niente mezzi pubblici adatti, orari incompatibili, troppa strada a piedi.', visibile: (r) => itinere(r) && r.mezzo === 'privato' },
  { id: 'deviazione', sezione: 'evento', tipo: 'si_no', etichetta: 'Ti eri fermato o avevi cambiato strada per motivi tuoi?', aiuto: 'Una spesa, un caffè, una deviazione. Non contano le soste necessarie (forza maggiore, esigenze essenziali e improrogabili).', visibile: itinere },
  { id: 'scuola_lavoro', sezione: 'evento', tipo: 'si_no', etichetta: 'Andavi o tornavi dal luogo della formazione scuola-lavoro?', visibile: (r) => itinere(r) && r.chi === 'studente' },
  { id: 'tabellata', sezione: 'evento', tipo: 'scelta', etichetta: 'La malattia è nelle tabelle INAIL delle malattie professionali?', aiuto: 'Per esempio sordità da rumore, malattie da amianto, malattie della schiena da carichi pesanti. Se non lo sai, chiedi al medico o al patronato.', opzioni: [['si', 'Sì, con la lavorazione che ho fatto'], ['no', 'No'], ['non_so', 'Non lo so']], visibile: malattia },
  { id: 'prognosi_giorni', sezione: 'evento', tipo: 'numero', segnaposto: 'es. 10', etichetta: 'Quanti giorni di prognosi ha scritto il medico nel primo certificato?', aiuto: 'Il giorno dell\'infortunio non si conta.', visibile: (r) => pronto(r) && !malattia(r) },

  { id: 'data_avviso', sezione: 'avvisi', tipo: 'data', etichetta: 'In che giorno hai dato i riferimenti del certificato al datore (o alla scuola, al committente, alla famiglia)?', aiuto: 'Il numero del certificato, la data e i giorni di prognosi. Se non l\'hai ancora fatto, lascia vuoto.', visibile: pronto },
  { id: 'denuncia_fatta', sezione: 'avvisi', tipo: 'scelta', etichetta: 'La denuncia all\'INAIL è stata fatta?', opzioni: [['si', 'Sì'], ['no', 'No'], ['non_so', 'Non lo so']], visibile: (r) => Boolean(r.data_avviso) },

  { id: 'fine_inabilita', sezione: 'soldi', tipo: 'data', etichetta: 'Qual è l\'ultimo giorno in cui non puoi lavorare?', aiuto: 'L\'ultimo giorno di prognosi del certificato, o la data di guarigione se la conosci.', visibile: pronto },
  { id: 'tipo_paga', sezione: 'soldi', tipo: 'scelta', etichetta: 'Come sei pagato?', opzioni: [['mensile', 'Con uno stipendio mensile'], ['oraria', 'A ore']], visibile: paga },
  { id: 'paga_mensile', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 1.650', etichetta: 'Retribuzione lorda mensile', aiuto: 'La trovi in busta paga. Senza tredicesima e straordinari occasionali.', visibile: (r) => paga(r) && r.tipo_paga !== 'oraria' },
  { id: 'paga_oraria', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 9,50', etichetta: 'Paga oraria lorda', visibile: (r) => paga(r) && r.tipo_paga === 'oraria' },
  { id: 'ore_settimanali', sezione: 'soldi', tipo: 'numero', segnaposto: 'es. 25', etichetta: 'Ore di lavoro in una settimana normale', visibile: (r) => paga(r) && r.tipo_paga === 'oraria' },
  { id: 'anzianita', sezione: 'soldi', tipo: 'scelta', etichetta: 'Da quanto lavori per quella famiglia?', opzioni: ANZIANITA, visibile: (r) => r.chi === 'domestico' },

  { id: 'decisione', sezione: 'inail', tipo: 'scelta', etichetta: 'Che cosa ti ha comunicato l\'INAIL?', opzioni: DECISIONI, visibile: pronto },
  { id: 'data_decisione', sezione: 'inail', tipo: 'data', etichetta: 'In che giorno hai ricevuto la comunicazione dell\'INAIL?', visibile: (r) => ['respinto', 'fine_temporanea', 'postumi'].includes(r.decisione) },
  { id: 'grado', sezione: 'inail', tipo: 'numero', segnaposto: 'es. 8', etichetta: 'Che percentuale di danno biologico ha riconosciuto l\'INAIL?', visibile: (r) => r.decisione === 'postumi' },
  { id: 'grado_giusto', sezione: 'inail', tipo: 'numero', segnaposto: 'es. 12', etichetta: 'Che percentuale ritieni giusta, secondo il tuo medico? (facoltativo)', aiuto: 'Va scritta nell\'opposizione, con il certificato del medico.', visibile: (r) => r.decisione === 'postumi' },
  { id: 'data_rendita', sezione: 'inail', tipo: 'data', etichetta: 'Da quando ricevi la rendita?', visibile: (r) => r.decisione === 'postumi' && Number(r.grado) >= 16 },
  { id: 'data_opposizione', sezione: 'inail', tipo: 'data', etichetta: 'Hai già fatto opposizione? In che giorno è arrivata all\'INAIL?', aiuto: 'Se non l\'hai ancora fatta, lascia vuoto.', visibile: (r) => ['respinto', 'fine_temporanea', 'postumi'].includes(r.decisione) },

  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome e cognome', visibile: pronto },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo, PEC o email dove ricevere la risposta', visibile: pronto },
  { id: 'destinatario', sezione: 'tuoi', tipo: 'testo', etichetta: 'Datore di lavoro, scuola, committente o famiglia a cui scrivi', segnaposto: 'es. il nome dell\'azienda e l\'indirizzo', visibile: pronto },
  { id: 'sede_inail', sezione: 'tuoi', tipo: 'testo', etichetta: 'Sede INAIL del tuo domicilio e la sua PEC', segnaposto: 'es. INAIL, sede di Bergamo', aiuto: 'La trovi su inail.it, alla voce «Sedi».', visibile: pronto },
  { id: 'numero_caso', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero del caso INAIL, se te l\'hanno dato', segnaposto: 'es. 123456789', visibile: pronto },
  { id: 'numero_certificato', sezione: 'tuoi', tipo: 'testo', etichetta: 'Numero identificativo del certificato medico', visibile: pronto },
  { id: 'dinamica', sezione: 'tuoi', tipo: 'area', etichetta: 'Come è successo', segnaposto: 'es. alle 10 nel magazzino, scendendo dalla scala per prendere uno scatolone, sono scivolato e ho battuto il polso', visibile: pronto },
  { id: 'motivi', sezione: 'tuoi', tipo: 'area', etichetta: 'Perché non sei d\'accordo con l\'INAIL', segnaposto: 'es. il mio medico certifica che a fine ottobre non potevo ancora usare la mano destra', visibile: (r) => ['respinto', 'fine_temporanea', 'postumi'].includes(r.decisione) },
  { id: 'luogo_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo in cui firmi', segnaposto: 'es. Bergamo', visibile: pronto },
];
