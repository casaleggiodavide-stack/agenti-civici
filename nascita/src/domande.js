// Le domande di «Aspetto un bambino: congedi e aiuti». Compaiono solo quelle che servono.
// Date, lavoro e importi restano nel browser; nome e datore servono solo per le lettere e non
// lasciano mai il dispositivo.

import { EVENTI, LAVORI_MADRE, LAVORI_ALTRO, OPZIONI, OPZIONI_PER } from './regole.js';

export const SEZIONI = [
  { id: 'evento', titolo: 'Il bambino', aiuto: 'La data presunta del parto è nel certificato di gravidanza. Se è già nato, aggiungi la data vera: i congedi si ricalcolano.' },
  { id: 'lavoro', titolo: 'Il lavoro dei genitori', aiuto: 'Congedi e indennità cambiano molto tra dipendenti, autonome, Gestione separata e lavoro domestico.' },
  { id: 'dettagli', titolo: 'Per la maternità', aiuto: 'Solo le domande che servono per il tuo lavoro.' },
  { id: 'soldi', titolo: 'Per stimare le indennità', aiuto: 'Facoltativo. Bastano cifre arrotondate: è una stima lorda.' },
  { id: 'parentale', titolo: 'Il congedo parentale e la paternità', aiuto: 'Facoltativo: per controllare i limiti e preparare le lettere con il preavviso giusto.' },
  { id: 'lettere', titolo: 'Per le lettere al datore', aiuto: 'Facoltativo. Restano sul tuo dispositivo: non vengono inviati a nessuno.' },
];

const parto = (r) => (r.evento || 'parto') === 'parto';
const lavMadre = (...l) => (r) => l.includes(r.lavoro_madre);
const lavAltro = (...l) => (r) => l.includes(r.lavoro_altro);
const DIP = ['dipendente_privata', 'dipendente_pubblica'];
const dipQualcuno = (r) => DIP.includes(r.lavoro_madre) || DIP.includes(r.lavoro_altro);

export const DOMANDE = [
  { id: 'evento', sezione: 'evento', tipo: 'scelta', etichetta: 'Cosa sta succedendo?', opzioni: EVENTI },
  { id: 'data_presunta', sezione: 'evento', tipo: 'data', etichetta: 'Data presunta del parto', aiuto: 'Quella del certificato di gravidanza: fa fede anche se poi il parto arriva in un altro giorno.', visibile: parto },
  { id: 'nato', sezione: 'evento', tipo: 'si_no', etichetta: 'Il bambino è già nato?', visibile: parto },
  { id: 'data_parto', sezione: 'evento', tipo: 'data', etichetta: 'Data di nascita', visibile: (r) => parto(r) && r.nato === true },
  { id: 'gemelli', sezione: 'evento', tipo: 'si_no', etichetta: 'Sono gemelli (parto plurimo)?', aiuto: 'Il congedo di paternità passa da 10 a 20 giorni e i riposi giornalieri raddoppiano.', visibile: parto },
  { id: 'data_ingresso', sezione: 'evento', tipo: 'data', etichetta: 'Giorno di ingresso del bambino in famiglia', aiuto: 'Per l\'adozione internazionale: il giorno di ingresso in Italia.', visibile: (r) => Boolean(r.evento) && !parto(r) },

  { id: 'lavoro_madre', sezione: 'lavoro', tipo: 'scelta', etichetta: 'Che lavoro fa la madre?', opzioni: LAVORI_MADRE, visibile: (r) => Boolean(r.evento || r.data_presunta) },
  { id: 'lavoro_altro', sezione: 'lavoro', tipo: 'scelta', etichetta: 'E l\'altro genitore (il padre, o l\'altra madre)?', opzioni: LAVORI_ALTRO, visibile: (r) => Boolean(r.evento || r.data_presunta) },

  { id: 'opzione', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Come vuoi dividere i cinque mesi di maternità?', aiuto: 'Per lavorare oltre i due mesi prima del parto servono le attestazioni del ginecologo del Servizio sanitario e del medico competente del lavoro (nella Gestione separata no).', opzioni: OPZIONI, visibile: (r) => parto(r) && Boolean(OPZIONI_PER[r.lavoro_madre]) },
  { id: 'contributi_colf', sezione: 'dettagli', tipo: 'si_no', nonSo: true, etichetta: 'Hai almeno 26 settimane di contributi nell\'ultimo anno, o 52 negli ultimi due?', aiuto: 'Le vedi nell\'estratto conto contributivo su MyINPS, o te le legge un patronato.', visibile: lavMadre('colf') },
  { id: 'mensilita_gs', sezione: 'dettagli', tipo: 'si_no', nonSo: true, etichetta: 'Nei 12 mesi prima della maternità hai almeno un mese di contributi pieni alla Gestione separata?', visibile: lavMadre('gestione_separata') },
  { id: 'data_fine_lavoro', sezione: 'dettagli', tipo: 'data', etichetta: 'Ultimo giorno di lavoro', aiuto: 'L\'indennità di maternità spetta se il congedo inizia entro 60 giorni da qui, oppure se prendi la NASpI.', visibile: lavMadre('disoccupata') },
  { id: 'naspi', sezione: 'dettagli', tipo: 'si_no', etichetta: 'Prendi la NASpI (o un\'altra indennità di disoccupazione)?', visibile: lavMadre('disoccupata') },
  { id: 'reddito_anno_prima', sezione: 'dettagli', tipo: 'euro', segnaposto: 'es. 8.000', etichetta: 'Reddito dichiarato l\'anno prima della maternità', aiuto: 'Sotto 9.532,18 euro (valore 2026) l\'indennità continua per altri tre mesi.', visibile: lavMadre('gestione_separata', 'autonoma', 'agricola', 'professionista') },
  { id: 'reddito_professionale', sezione: 'dettagli', tipo: 'euro', segnaposto: 'es. 32.000', etichetta: 'Reddito professionale dichiarato due anni prima del parto', visibile: lavMadre('professionista') },

  { id: 'lordo_mensile_madre', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 2.100', etichetta: 'Stipendio lordo mensile della madre', aiuto: 'Il lordo dell\'ultima busta paga prima del congedo, non il netto. Se hai perso il lavoro, l\'ultimo stipendio.', visibile: lavMadre('dipendente_privata', 'dipendente_pubblica', 'disoccupata') },
  { id: 'mensilita_madre', sezione: 'soldi', tipo: 'scelta', etichetta: 'Quante mensilità all\'anno?', opzioni: [['12', '12'], ['13', '13 (con la tredicesima)'], ['14', '14 (con la quattordicesima)']], visibile: lavMadre('dipendente_privata', 'dipendente_pubblica', 'disoccupata') },
  { id: 'reddito_gs', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 24.000', etichetta: 'Compensi lordi degli ultimi 12 mesi (Gestione separata)', visibile: lavMadre('gestione_separata') },
  { id: 'lordo_mensile_altro', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 2.400', etichetta: 'Stipendio lordo mensile dell\'altro genitore', aiuto: 'Serve per stimare il congedo parentale all\'80% e al 30%.', visibile: lavAltro('dipendente_privata', 'dipendente_pubblica') },
  { id: 'mensilita_altro', sezione: 'soldi', tipo: 'scelta', etichetta: 'Quante mensilità all\'anno (altro genitore)?', opzioni: [['12', '12'], ['13', '13 (con la tredicesima)'], ['14', '14 (con la quattordicesima)']], visibile: lavAltro('dipendente_privata', 'dipendente_pubblica') },
  { id: 'reddito_gs_altro', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 20.000', etichetta: 'Compensi lordi degli ultimi 12 mesi dell\'altro genitore (Gestione separata)', visibile: lavAltro('gestione_separata') },
  { id: 'orario6_madre', sezione: 'soldi', tipo: 'si_no', etichetta: 'La madre lavora almeno 6 ore al giorno?', aiuto: 'Per i riposi giornalieri: due ore al giorno con almeno 6 ore di lavoro, una sotto.', visibile: lavMadre('dipendente_privata', 'dipendente_pubblica') },

  { id: 'paternita_dal', sezione: 'parentale', tipo: 'data', etichetta: 'Congedo di paternità: primo giorno che vuoi prendere', aiuto: 'Il congedo va comunicato al datore almeno 5 giorni prima.', visibile: lavAltro('dipendente_privata', 'dipendente_pubblica', 'colf') },
  { id: 'paternita_al', sezione: 'parentale', tipo: 'data', etichetta: 'Congedo di paternità: ultimo giorno', aiuto: 'Se li prendi di seguito. Altrimenti indica il primo blocco: gli altri giorni li scrivi nella lettera.', visibile: (r) => lavAltro('dipendente_privata', 'dipendente_pubblica', 'colf')(r) && Boolean(r.paternita_dal) },
  { id: 'parentale_mesi_madre', sezione: 'parentale', tipo: 'numero', segnaposto: 'es. 3', passo: '0.5', etichetta: 'Quanti mesi di congedo parentale pensa di prendere la madre?', visibile: dipQualcuno },
  { id: 'parentale_mesi_altro', sezione: 'parentale', tipo: 'numero', segnaposto: 'es. 2', passo: '0.5', etichetta: 'E l\'altro genitore?', visibile: (r) => dipQualcuno(r) && r.lavoro_altro !== 'solo' },
  { id: 'parentale_chi', sezione: 'parentale', tipo: 'scelta', etichetta: 'Chi chiede il prossimo periodo di congedo parentale?', opzioni: [['madre', 'La madre'], ['altro', 'L\'altro genitore']], visibile: dipQualcuno },
  { id: 'parentale_dal', sezione: 'parentale', tipo: 'data', etichetta: 'Congedo parentale: dal', visibile: (r) => dipQualcuno(r) && Boolean(r.parentale_chi) },
  { id: 'parentale_al', sezione: 'parentale', tipo: 'data', etichetta: 'Congedo parentale: al', visibile: (r) => dipQualcuno(r) && Boolean(r.parentale_dal) },
  { id: 'parentale_ore', sezione: 'parentale', tipo: 'si_no', etichetta: 'Lo prendi a ore?', aiuto: 'A ore il preavviso è di 2 giorni invece di 5.', visibile: (r) => dipQualcuno(r) && Boolean(r.parentale_dal) },

  { id: 'nome', sezione: 'lettere', tipo: 'testo', etichetta: 'Nome e cognome di chi scrive', visibile: (r) => dipQualcuno(r) || lavAltro('colf')(r) },
  { id: 'datore', sezione: 'lettere', tipo: 'testo', etichetta: 'Datore di lavoro (ragione sociale o nome)', visibile: (r) => dipQualcuno(r) || lavAltro('colf')(r) },
  { id: 'luogo', sezione: 'lettere', tipo: 'testo', etichetta: 'Luogo della firma', segnaposto: 'es. Bologna', visibile: (r) => dipQualcuno(r) || lavAltro('colf')(r) },
];
