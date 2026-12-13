// Le domande di «NASpI: quanto e per quanto». Compaiono solo quelle che servono.
// Nessun dato personale: date, settimane e importi restano nel browser.

import { TIPI, MOTIVI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Come è finito il lavoro', aiuto: 'La data la trovi nella lettera di licenziamento, nel contratto a termine o nell\'ultima busta paga.' },
  { id: 'contributi', titolo: 'I contributi degli ultimi 4 anni', aiuto: 'Li trovi nell\'estratto conto contributivo su MyINPS (con SPID o CIE), oppure te li legge un patronato.' },
  { id: 'soldi', titolo: 'Quanto guadagnavi', aiuto: 'Serve per l\'importo. Bastano cifre arrotondate.' },
  { id: 'dopo', titolo: 'Se trovi un lavoro mentre la prendi', aiuto: 'Facoltativo: per sapere se l\'indennità si ferma, si riduce o finisce.' },
];

const dip = (r) => r.tipo_lavoro === 'dipendente';
const coll = (r) => r.tipo_lavoro === 'collaboratore';
const coperto = (r) => dip(r) || coll(r);

export const DOMANDE = [
  { id: 'tipo_lavoro', sezione: 'cosa', tipo: 'scelta', etichetta: 'Che lavoro facevi?', opzioni: TIPI },
  { id: 'motivo', sezione: 'cosa', tipo: 'scelta', etichetta: 'Come è finito?', opzioni: MOTIVI, visibile: dip },
  { id: 'licenziamento_giusta_causa', sezione: 'cosa', tipo: 'si_no', etichetta: 'Ti hanno licenziato per giusta causa, in tronco, senza preavviso?', aiuto: 'Per l\'INPS in questo caso i 68 giorni per la domanda partono dal trentesimo giorno dopo la fine del lavoro.', visibile: (r) => dip(r) && r.motivo === 'licenziamento' },
  { id: 'motivo_coll', sezione: 'cosa', tipo: 'scelta', etichetta: 'Come è finita la collaborazione?', opzioni: [['fine', 'Il contratto è scaduto o il committente lo ha interrotto'], ['recesso', 'L\'ho interrotta io']], visibile: coll },
  { id: 'data_cessazione', sezione: 'cosa', tipo: 'data', etichetta: 'Ultimo giorno di lavoro', aiuto: 'Il giorno in cui il rapporto è finito (anche se è nei prossimi giorni). Da qui partono i 68 giorni per la domanda.', visibile: coperto },
  {
    id: 'evento_dopo', sezione: 'cosa', tipo: 'scelta', etichetta: 'Alla fine del lavoro eri in una di queste situazioni?', visibile: dip,
    aiuto: 'In questi casi per l\'INPS i 68 giorni partono dalla fine di quel periodo.',
    opzioni: [['no', 'Nessuna'], ['preavviso', 'Mi pagano il preavviso non lavorato (indennità di mancato preavviso)'], ['malattia', 'Ero in malattia o infortunio pagati'], ['maternita', 'Ero in maternità pagata']],
  },
  { id: 'data_fine_evento', sezione: 'cosa', tipo: 'data', etichetta: 'Quando finisce (o è finito) quel periodo?', aiuto: 'Per il preavviso: l\'ultimo giorno coperto dall\'indennità di mancato preavviso.', visibile: (r) => dip(r) && r.evento_dopo && r.evento_dopo !== 'no' },
  { id: 'data_domanda', sezione: 'cosa', tipo: 'data', etichetta: 'Hai già fatto la domanda? In che giorno? (facoltativo)', aiuto: 'Se non l\'hai ancora fatta lascia vuoto: calcolo l\'ultimo giorno utile.', visibile: coperto },
  { id: 'eta', sezione: 'cosa', tipo: 'numero', segnaposto: 'es. 48', etichetta: 'Quanti anni hai (o avrai) il giorno della domanda?', aiuto: 'Da 55 anni in su la riduzione del 3% al mese parte dall\'ottavo mese invece che dal sesto.', visibile: dip },
  { id: 'pensione', sezione: 'cosa', tipo: 'si_no', etichetta: 'Sei già in pensione o hai già i requisiti per la pensione di vecchiaia o anticipata?', visibile: coperto },

  // dipendenti
  { id: 'settimane', sezione: 'contributi', tipo: 'numero', segnaposto: 'es. 156', etichetta: 'Settimane di contributi da lavoro dipendente negli ultimi 4 anni', aiuto: 'Al massimo 208. Se non le sai: circa 52 per ogni anno lavorato tutto, anche part-time.', visibile: dip },
  { id: 'settimane_usate', sezione: 'contributi', tipo: 'numero', segnaposto: 'es. 40', etichetta: 'Di queste, quante ti hanno già dato una NASpI in passato? (facoltativo)', aiuto: 'Le settimane già usate per un\'altra disoccupazione non contano per la durata. Se non hai mai preso la NASpI lascia vuoto.', visibile: dip },
  { id: 'dimissioni_12_mesi', sezione: 'contributi', tipo: 'si_no', etichetta: 'Nei 12 mesi prima ti eri dimesso da un altro lavoro a tempo indeterminato?', aiuto: 'Anche con una risoluzione consensuale. Non contano le dimissioni per giusta causa o in maternità.', visibile: (r) => dip(r) && !['dimissioni', 'consensuale', 'fatti_concludenti'].includes(r.motivo) },
  { id: 'settimane_dopo_dimissioni', sezione: 'contributi', tipo: 'numero', segnaposto: 'es. 20', etichetta: 'Quante settimane di contributi hai dopo quelle dimissioni?', visibile: (r) => dip(r) && r.dimissioni_12_mesi === true },
  { id: 'solo_gestione_separata', sezione: 'contributi', tipo: 'si_no', etichetta: 'Versavi i contributi solo alla Gestione separata INPS?', aiuto: 'Cioè nessun\'altra cassa previdenziale nello stesso periodo.', visibile: coll },
  { id: 'partita_iva', sezione: 'contributi', tipo: 'si_no', etichetta: 'Hai una partita IVA?', visibile: coll },
  { id: 'mesi_contributi', sezione: 'contributi', tipo: 'numero', segnaposto: 'es. 14', etichetta: 'Mesi di contributi nella Gestione separata dal 1° gennaio dell\'anno scorso alla fine della collaborazione', visibile: coll },

  { id: 'modo_retribuzione', sezione: 'soldi', tipo: 'scelta', etichetta: 'Cosa sai della tua retribuzione?', visibile: dip, opzioni: [['totale', 'Il totale imponibile degli ultimi 4 anni (dall\'estratto conto o dalle CU)'], ['mensile', 'Solo lo stipendio lordo mensile']] },
  { id: 'imponibile_4anni', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 78.000', etichetta: 'Retribuzione imponibile previdenziale degli ultimi 4 anni, in tutto', aiuto: 'È il lordo su cui si pagano i contributi, compresi tredicesima e straordinari. Nell\'estratto conto è la colonna «retribuzione».', visibile: (r) => dip(r) && r.modo_retribuzione === 'totale' },
  { id: 'lordo_mensile', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 1.800', etichetta: 'Stipendio lordo mensile', aiuto: 'Il lordo in busta paga, non il netto. È una stima: il calcolo vero usa i 4 anni.', visibile: (r) => dip(r) && r.modo_retribuzione === 'mensile' },
  { id: 'mensilita', sezione: 'soldi', tipo: 'scelta', etichetta: 'Quante mensilità all\'anno?', visibile: (r) => dip(r) && r.modo_retribuzione === 'mensile', opzioni: [['12', '12'], ['13', '13 (con la tredicesima)'], ['14', '14 (con tredicesima e quattordicesima)']] },
  { id: 'reddito_collaborazioni', sezione: 'soldi', tipo: 'euro', segnaposto: 'es. 21.000', etichetta: 'Compensi imponibili delle collaborazioni nello stesso periodo', aiuto: 'Dal 1° gennaio dell\'anno scorso alla fine della collaborazione.', visibile: coll },

  { id: 'lavoro_nuovo', sezione: 'dopo', tipo: 'scelta', etichetta: 'Pensi di lavorare mentre la prendi?', visibile: coperto, opzioni: [['no', 'No, per ora no'], ['dipendente', 'Un lavoro dipendente'], ['autonomo', 'Un lavoro autonomo o con partita IVA'], ['anticipata', 'Voglio aprire un\'attività e chiedere la NASpI in anticipo'], ['occasionale', 'Lavoretti occasionali (libretto famiglia, prestazione occasionale)']] },
  { id: 'data_inizio_lavoro', sezione: 'dopo', tipo: 'data', etichetta: 'Da quando?', visibile: (r) => coperto(r) && ['dipendente', 'autonomo', 'anticipata'].includes(r.lavoro_nuovo) },
  { id: 'durata_contratto', sezione: 'dopo', tipo: 'scelta', etichetta: 'Quanto dura il contratto?', visibile: (r) => coperto(r) && r.lavoro_nuovo === 'dipendente', opzioni: [['fino5g', 'Fino a 5 giorni'], ['fino6m', 'Fino a 6 mesi'], ['oltre', 'Più di 6 mesi o a tempo indeterminato']] },
  { id: 'stesso_datore', sezione: 'dopo', tipo: 'si_no', etichetta: 'È lo stesso datore di prima, o un\'azienda collegata?', visibile: (r) => dip(r) && r.lavoro_nuovo === 'dipendente' && r.durata_contratto === 'oltre' },
  { id: 'reddito_previsto', sezione: 'dopo', tipo: 'euro', segnaposto: 'es. 4.000', etichetta: 'Reddito lordo che prevedi da questo lavoro in un anno', visibile: (r) => coperto(r) && (r.lavoro_nuovo === 'autonomo' || (dip(r) && r.lavoro_nuovo === 'dipendente' && r.durata_contratto === 'oltre' && r.stesso_datore !== true)) },
];
