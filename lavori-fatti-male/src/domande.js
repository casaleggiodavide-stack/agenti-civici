// Le domande di «Ditte e artigiani: lavori fatti male». Compaiono solo quelle che servono al caso scelto.
// I dati per le lettere (sezione «tuoi») restano nel browser e non entrano mai nell'indirizzo.

import { CASI, LAVORI } from './regole.js';

export const SEZIONI = [
  { id: 'cosa', titolo: 'Che cosa è successo' },
  { id: 'ditta', titolo: 'Chi ha fatto i lavori', aiuto: 'Le regole cambiano: un\'impresa, un artigiano che lavora da solo e un negozio che vende e monta hanno termini diversi.' },
  { id: 'fatti', titolo: 'I fatti e le date', aiuto: 'Dalle date calcolo le scadenze. Se non ne ricordi una, lasciala vuota: te la chiedo se serve.' },
  { id: 'soldi', titolo: 'Prezzo e pagamenti', aiuto: 'Importi IVA compresa.' },
  { id: 'lettera', titolo: 'La lettera', aiuto: 'Scegli il documento: lo trovi pronto a destra, da completare.' },
  { id: 'tuoi', titolo: 'I dati per la lettera', aiuto: 'Restano su questo dispositivo e servono solo a riempire il documento.' },
];

const caso = (...c) => (r) => c.includes(r.caso);
const prima = (r) => r.caso === 'prima';
const scelto = (r) => !!r.caso;
const difetti = caso('vizi');
const diffidabile = caso('ritardo', 'in_corso', 'sparita');

export const DOMANDE = [
  { id: 'caso', sezione: 'cosa', tipo: 'scelta', etichetta: 'Qual è il problema?', opzioni: CASI },
  { id: 'lavoro', sezione: 'cosa', tipo: 'elenco', etichetta: 'Di che lavoro si tratta?', opzioni: LAVORI, visibile: scelto },

  { id: 'esecutore', sezione: 'ditta', tipo: 'scelta', etichetta: 'Chi ha preso il lavoro?', aiuto: 'Conta come è organizzato chi lavora, non il nome sul biglietto da visita: nel dubbio scegli «Non lo so» e calcolo i termini più brevi.', visibile: scelto, opzioni: [
    ['impresa', 'Un\'impresa: una società o una ditta con operai e mezzi propri'],
    ['artigiano', 'Un artigiano che lavora soprattutto da solo'],
    ['venditore', 'Un negozio o un produttore che ha venduto un oggetto e l\'ha montato (infissi, cucina, condizionatore, mobili su misura)'],
    ['non_so', 'Non lo so'],
  ] },
  { id: 'consumatore', sezione: 'ditta', tipo: 'si_no', etichetta: 'I lavori sono per casa tua o per te, non per un\'attività?', visibile: scelto },
  { id: 'accordo', sezione: 'ditta', tipo: 'scelta', etichetta: 'Che cosa c\'è di scritto?', visibile: (r) => scelto(r) && !prima(r), opzioni: [
    ['contratto', 'Un contratto o un preventivo firmato da tutti e due'],
    ['messaggi', 'Un preventivo non firmato, email o messaggi'],
    ['niente', 'Niente: solo accordi a voce'],
  ] },

  // lavori finiti con difetti
  { id: 'gravita', sezione: 'fatti', tipo: 'scelta', etichetta: 'Quanto è grave?', visibile: difetti, opzioni: [
    ['lieve', 'È un difetto estetico o di poco conto'],
    ['serio', 'Non funziona bene o è diverso da quello che avevamo concordato'],
    ['inutile', 'È del tutto inutilizzabile: va rifatto'],
    ['edificio', 'Riguarda l\'edificio: crepe importanti, infiltrazioni dal tetto, distacchi, pericolo di crollo'],
  ] },
  { id: 'data_consegna', sezione: 'fatti', tipo: 'data', etichetta: 'Quando ti hanno consegnato i lavori finiti?', aiuto: 'Il giorno in cui hanno finito e ti hanno lasciato il lavoro, non quello della fattura.', visibile: caso('vizi', 'documenti') },
  { id: 'visibile', sezione: 'fatti', tipo: 'scelta', etichetta: 'Il difetto si vedeva già alla consegna?', visibile: difetti, opzioni: [['si', 'Sì, si vedeva'], ['no', 'No, è uscito dopo o era nascosto'], ['non_so', 'Non lo so']] },
  { id: 'accettazione', sezione: 'fatti', tipo: 'scelta', etichetta: 'Alla consegna che cosa hai fatto?', visibile: difetti, opzioni: [
    ['riserve', 'Ho contestato subito, per iscritto o davanti a testimoni'],
    ['accettato', 'Ho firmato o detto che andava bene'],
    ['niente', 'Ho preso il lavoro senza dire niente'],
  ] },
  { id: 'data_scoperta', sezione: 'fatti', tipo: 'data', etichetta: 'Quando hai scoperto il difetto?', visibile: difetti },
  { id: 'riconosciuto', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'La ditta ha ammesso il difetto, o te l\'aveva nascosto?', aiuto: 'Per esempio un messaggio in cui scrive «veniamo a sistemarlo».', visibile: difetti },
  { id: 'denunciato', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai già segnalato il difetto alla ditta per iscritto?', visibile: difetti },
  { id: 'data_denuncia', sezione: 'fatti', tipo: 'data', etichetta: 'In che giorno gliel\'hai scritto?', visibile: (r) => difetti(r) && r.denunciato === true },
  { id: 'rimedio', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che cosa vuoi ottenere?', visibile: difetti, opzioni: [
    ['riparare', 'Che sistemino il lavoro a spese loro'],
    ['sconto', 'Uno sconto sul prezzo'],
    ['sciogliere', 'Sciogliere il contratto e riavere i soldi'],
  ] },

  // in corso, ritardo, sparita
  { id: 'data_termine', sezione: 'fatti', tipo: 'data', etichetta: 'Entro quando dovevano finire (o cominciare)?', aiuto: 'La data scritta nel contratto, o quella promessa in un messaggio. Se non c\'è, lascia vuoto.', visibile: caso('ritardo', 'sparita') },
  { id: 'essenziale', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Nel contratto quella data è indicata come «termine essenziale»?', visibile: (r) => caso('ritardo')(r) && !!r.data_termine },
  { id: 'cantiere', sezione: 'fatti', tipo: 'scelta', etichetta: 'A che punto sono?', visibile: caso('ritardo'), opzioni: [
    ['rilento', 'Vengono ogni tanto, vanno a rilento'],
    ['fermo', 'Il cantiere è fermo, non viene più nessuno'],
    ['mai', 'Non hanno mai cominciato'],
  ] },
  { id: 'diffidato', sezione: 'fatti', tipo: 'si_no', etichetta: 'Hai già mandato una diffida scritta con un termine?', visibile: diffidabile },
  { id: 'data_diffida', sezione: 'fatti', tipo: 'data', etichetta: 'In che giorno l\'hanno ricevuta?', aiuto: 'La data sulla ricevuta di ritorno della raccomandata o della PEC.', visibile: (r) => diffidabile(r) && r.diffidato === true },
  { id: 'giorni_diffida', sezione: 'fatti', tipo: 'numero', etichetta: 'Quanti giorni gli hai dato (o vuoi dargli)?', segnaposto: 'es. 15', aiuto: 'Di regola almeno 15.', visibile: diffidabile },

  // documenti
  { id: 'documento', sezione: 'fatti', tipo: 'scelta', etichetta: 'Che cosa non ti danno?', visibile: caso('documenti'), opzioni: [
    ['conformita', 'La dichiarazione di conformità dell\'impianto'],
    ['fattura', 'La fattura'],
    ['entrambi', 'Tutte e due'],
  ] },

  // detrazione
  { id: 'causa_bonus', sezione: 'fatti', tipo: 'scelta', etichetta: 'Perché hai perso (o rischi di perdere) la detrazione?', visibile: caso('detrazione'), opzioni: [
    ['fattura', 'La ditta non ha fatto la fattura, o l\'ha fatta sbagliata'],
    ['lavori', 'I lavori non sono stati finiti, o non hanno i requisiti promessi'],
    ['carte', 'Mancano documenti che doveva darmi la ditta: certificazioni, asseverazioni, contratto applicato agli operai'],
    ['mie', 'Un errore mio: il bonifico, la comunicazione all\'ENEA, la dichiarazione dei redditi'],
  ] },
  { id: 'importo_bonus', sezione: 'fatti', tipo: 'euro', etichetta: 'Quanta detrazione perdi in tutto?', segnaposto: 'es. 9.000', visibile: caso('detrazione') },

  // recesso
  { id: 'dove_firmato', sezione: 'fatti', tipo: 'scelta', etichetta: 'Dove hai concluso il contratto?', visibile: caso('recesso'), opzioni: [
    ['casa', 'A casa mia, dove avevo chiesto di venire, o comunque fuori dalla sede della ditta'],
    ['visita', 'A casa mia: si sono presentati senza che li chiamassi'],
    ['distanza', 'A distanza: online, per email o per telefono'],
    ['sede', 'Nella sede o nel negozio della ditta'],
  ] },
  { id: 'data_contratto', sezione: 'fatti', tipo: 'data', etichetta: 'In che giorno hai firmato o accettato?', visibile: caso('recesso') },
  { id: 'informato', sezione: 'fatti', tipo: 'si_no', nonSo: true, etichetta: 'Ti hanno informato per iscritto del diritto di ripensarci?', visibile: (r) => caso('recesso')(r) && ['casa', 'visita', 'distanza'].includes(r.dove_firmato) },
  { id: 'iniziati', sezione: 'fatti', tipo: 'si_no', etichetta: 'I lavori sono già cominciati?', visibile: caso('recesso') },

  // soldi
  { id: 'prezzo', sezione: 'soldi', tipo: 'euro', etichetta: 'Qual era il prezzo concordato?', segnaposto: 'es. 18.000', aiuto: 'Se non l\'avete mai concordato, lascia vuoto.', visibile: scelto },
  { id: 'tipo_prezzo', sezione: 'soldi', tipo: 'scelta', etichetta: 'Come era stabilito il prezzo?', visibile: caso('prezzo'), opzioni: [
    ['corpo', 'Un prezzo unico per tutto il lavoro (a corpo)'],
    ['misura', 'A misura: un tanto al metro, all\'ora o al pezzo'],
    ['nessuno', 'Non l\'avevamo concordato'],
  ] },
  { id: 'prezzo_chiesto', sezione: 'soldi', tipo: 'euro', etichetta: 'Quanto ti chiedono adesso in tutto?', segnaposto: 'es. 23.500', visibile: caso('prezzo') },
  { id: 'motivo_extra', sezione: 'soldi', tipo: 'scelta', etichetta: 'Come giustificano l\'aumento?', visibile: (r) => caso('prezzo')(r) && r.tipo_prezzo !== 'nessuno', opzioni: [
    ['ditta', 'Lavori in più decisi dalla ditta'],
    ['mie', 'Modifiche che ho chiesto io'],
    ['necessarie', 'Modifiche indispensabili emerse durante i lavori'],
    ['costi', 'Materiali o manodopera rincarati'],
    ['niente', 'Non lo spiegano'],
  ] },
  { id: 'extra_scritto', sezione: 'soldi', tipo: 'si_no', etichetta: 'Hai autorizzato per iscritto i lavori in più?', aiuto: 'Vale anche un\'email o un messaggio.', visibile: (r) => caso('prezzo')(r) && ['ditta', 'mie'].includes(r.motivo_extra) },
  { id: 'pagato', sezione: 'soldi', tipo: 'euro', etichetta: 'Quanto hai già pagato?', segnaposto: 'es. 6.000', visibile: (r) => scelto(r) && !prima(r) },
  { id: 'anticipo', sezione: 'soldi', tipo: 'scelta', etichetta: 'La somma versata all\'inizio come era chiamata?', visibile: caso('sparita', 'ritardo'), opzioni: [['acconto', 'Acconto o anticipo'], ['caparra', 'Caparra confirmatoria'], ['non_so', 'Non lo so o non è scritto']] },
  { id: 'data_pagamento', sezione: 'soldi', tipo: 'data', etichetta: 'Quando l\'hai versata?', visibile: caso('sparita') },
  { id: 'lavori_fatti', sezione: 'soldi', tipo: 'euro', etichetta: 'Quanto valgono i lavori già fatti bene?', segnaposto: 'es. 4.000', aiuto: 'Una stima: meglio se di un tecnico. Scrivi 0 se non hanno fatto niente.', visibile: caso('ritardo', 'recesso', 'sparita') },
  { id: 'costo_rimedio', sezione: 'soldi', tipo: 'euro', etichetta: 'Quanto costa rimediare, secondo un altro preventivo?', segnaposto: 'es. 3.200', visibile: caso('vizi', 'in_corso', 'ritardo') },
  { id: 'chiede_saldo', sezione: 'soldi', tipo: 'si_no', etichetta: 'La ditta ti chiede ancora dei soldi?', visibile: caso('vizi', 'in_corso', 'documenti') },

  // prima di cominciare: i numeri del contratto
  { id: 'giorni_lavori', sezione: 'soldi', tipo: 'numero', etichetta: 'Quanti giorni dura il cantiere?', segnaposto: 'es. 45', visibile: prima },
  { id: 'data_inizio', sezione: 'soldi', tipo: 'data', etichetta: 'Quando cominciano?', visibile: prima },
  { id: 'acconto_percento', sezione: 'soldi', tipo: 'numero', etichetta: 'Quanto vuoi dare alla firma, in percentuale?', segnaposto: 'es. 10', aiuto: 'Non c\'è una misura di legge: più è basso, meno rischi.', visibile: prima },
  { id: 'trattenuta_percento', sezione: 'soldi', tipo: 'numero', etichetta: 'Quanto vuoi trattenere a garanzia, in percentuale?', segnaposto: 'es. 10', aiuto: 'La paghi dopo la verifica finale. Vale se è scritta nel contratto.', visibile: prima },
  { id: 'penale_giorno', sezione: 'soldi', tipo: 'euro', etichetta: 'Quale penale per ogni giorno di ritardo?', segnaposto: 'es. 50', visibile: prima },

  // lettera
  { id: 'lettera', sezione: 'lettera', tipo: 'scelta', etichetta: 'Quale documento ti serve?', aiuto: 'Se non scegli, ti preparo quello adatto al tuo caso.', visibile: scelto, opzioni: [
    ['vizi', 'Denuncia dei difetti con richiesta di rimedio'],
    ['diffida', 'Diffida ad adempiere'],
    ['risoluzione', 'Scioglimento del contratto e restituzione dei soldi'],
    ['conformita', 'Richiesta della dichiarazione di conformità e della fattura'],
    ['extra', 'Contestazione del prezzo in più'],
    ['recesso', 'Comunicazione di recesso'],
    ['contratto', 'Traccia di contratto per i lavori'],
  ] },
  { id: 'descrizione', sezione: 'lettera', tipo: 'area', etichetta: 'Descrivi i fatti in poche righe', segnaposto: 'es. Le piastrelle del bagno si staccano e la doccia perde acqua verso il corridoio', visibile: scelto },

  // dati personali: solo nel browser
  { id: 'nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo nome e cognome', visibile: scelto },
  { id: 'indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Il tuo indirizzo', visibile: scelto },
  { id: 'recapito', sezione: 'tuoi', tipo: 'testo', etichetta: 'Email, PEC o telefono per la risposta', visibile: scelto },
  { id: 'ditta_nome', sezione: 'tuoi', tipo: 'testo', etichetta: 'Nome della ditta o dell\'artigiano', visibile: scelto },
  { id: 'ditta_indirizzo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Sede o PEC della ditta', aiuto: 'La PEC di ditte e artigiani si cerca gratis su inipec.gov.it.', visibile: scelto },
  { id: 'luogo', sezione: 'tuoi', tipo: 'testo', etichetta: 'Indirizzo dove si fanno i lavori', visibile: scelto },
  { id: 'comune_firma', sezione: 'tuoi', tipo: 'testo', etichetta: 'Luogo della firma', segnaposto: 'es. Pavia', visibile: scelto },
];
