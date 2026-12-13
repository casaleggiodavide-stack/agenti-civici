// Le domande di «Il mio ISEE: stima e cosa cambia». Compaiono solo quelle che servono.
// Nessun dato personale: solo numeri e importi del nucleo, salvati in questo browser.

import { ANNI, OPZIONI_EVENTO, CAPOLUOGHI } from './regole.js';

export const SEZIONI = [
  { id: 'dsu', titolo: 'La dichiarazione' },
  { id: 'nucleo', titolo: 'Chi c\'è nel nucleo', aiuto: 'Di solito sono le persone del tuo stato di famiglia. Il coniuge conta anche se ha un\'altra residenza; un figlio maggiorenne a carico che vive fuori conta, se non è sposato e non ha figli.' },
  { id: 'redditi', titolo: 'I redditi', aiuto: 'Sono quelli del secondo anno prima della DSU (il 2025 per la DSU del 2027), di tutto il nucleo. Li trovi nella Certificazione Unica o nella dichiarazione dei redditi. I campi lasciati vuoti contano zero.' },
  { id: 'casa', titolo: 'La casa in cui vivete' },
  { id: 'patrimonio', titolo: 'Risparmi e altri immobili', aiuto: 'Valori al 31 dicembre del secondo anno prima (il 2025 per la DSU del 2027), sommati per tutto il nucleo. I campi lasciati vuoti contano zero.' },
  { id: 'cambi', titolo: 'È cambiato qualcosa? L\'ISEE corrente', aiuto: 'Se il lavoro o i redditi sono cambiati da allora, un ISEE più aggiornato può essere più basso.' },
  { id: 'attestazione', titolo: 'Se hai già presentato la DSU', aiuto: 'Facoltativo: serve per le scadenze e per capire cosa fare con un\'attestazione che segnala errori.' },
];

const figli = (r) => Number(r.figli) > 0;
const minori = (r) => Number(r.figli_minori) > 0;
const c = (id) => (r) => r[id] !== undefined && r[id] !== null && r[id] !== '';
const conEvento = (r) => r.evento && r.evento !== 'nessuno';

export const DOMANDE = [
  { id: 'anno', sezione: 'dsu', tipo: 'scelta', etichetta: 'Per quale anno vuoi la stima?', aiuto: 'La DSU vale fino al 31 dicembre dell\'anno in cui la presenti.', opzioni: ANNI },

  { id: 'componenti', sezione: 'nucleo', tipo: 'numero', segnaposto: 'es. 4', etichetta: 'Quante persone ci sono nel nucleo, tu compreso?', min: 1, max: 20 },
  { id: 'figli', sezione: 'nucleo', tipo: 'numero', segnaposto: 'es. 2', etichetta: 'Quanti figli ci sono nel nucleo?', aiuto: 'Di qualunque età, purché facciano parte del nucleo.', min: 0, max: 15 },
  { id: 'figli_minori', sezione: 'nucleo', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Quanti di loro hanno meno di 18 anni?', visibile: figli, min: 0, max: 15 },
  { id: 'figli_sotto3', sezione: 'nucleo', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Quanti hanno meno di 3 anni?', visibile: minori, min: 0, max: 15 },
  { id: 'genitori', sezione: 'nucleo', tipo: 'scelta', etichetta: 'Nel nucleo ci sono', visibile: minori, opzioni: [['due', 'Tutti e due i genitori'], ['uno', 'Un solo genitore']] },
  {
    id: 'lavoro_due', sezione: 'nucleo', tipo: 'scelta', etichetta: 'Nell\'anno dei redditi, chi ha lavorato almeno sei mesi?', aiuto: 'Lavoro dipendente, autonomo o d\'impresa.',
    visibile: (r) => minori(r) && r.genitori === 'due', opzioni: [['entrambi', 'Tutti e due'], ['uno', 'Uno solo'], ['nessuno', 'Nessuno dei due']],
  },
  { id: 'lavoro_solo', sezione: 'nucleo', tipo: 'si_no', etichetta: 'Nell\'anno dei redditi il genitore ha lavorato almeno sei mesi?', visibile: (r) => minori(r) && r.genitori === 'uno' },
  {
    id: 'altro_genitore', sezione: 'nucleo', tipo: 'scelta', etichetta: 'E l\'altro genitore, che non vive con voi?', visibile: (r) => minori(r) && r.genitori === 'uno' && r.lavoro_solo === false,
    opzioni: [
      ['assente', 'Non ha riconosciuto i figli, oppure non c\'è più'],
      ['eccezione', 'Li ha riconosciuti, ma è sposato o ha figli con un\'altra persona, oppure il giudice ha fissato un assegno, oppure è escluso dalla responsabilità genitoriale o è estraneo (accertato)'],
      ['presente', 'Li ha riconosciuti e non è in nessuno di questi casi'],
    ],
  },
  { id: 'disabili', sezione: 'nucleo', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Quante persone del nucleo hanno una disabilità media, grave o non sono autosufficienti?', aiuto: 'Per esempio invalidità civile dal 67%, indennità di frequenza o di accompagnamento, handicap grave (legge 104/1992, art. 3, comma 3). L\'elenco completo è nell\'allegato 3 del DPCM 159/2013.', min: 0, max: 20 },

  { id: 'dip_1', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 24.000', etichetta: 'Reddito da lavoro dipendente di una persona', aiuto: 'Lavoro dipendente e assimilati (anche NASpI, collaborazioni, borse). Una persona per riga: il 20% si toglie fino a 3.000 € a testa.' },
  { id: 'dip_2', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 16.000', etichetta: 'Reddito da lavoro dipendente di una seconda persona', visibile: c('dip_1') },
  { id: 'dip_3', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 9.000', etichetta: 'Di una terza persona', visibile: c('dip_2') },
  { id: 'dip_4', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 6.000', etichetta: 'Di una quarta persona', visibile: c('dip_3') },
  { id: 'pens_1', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 14.000', etichetta: 'Pensione di una persona', aiuto: 'Il 20% si toglie fino a 1.000 € a testa.' },
  { id: 'pens_2', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 9.000', etichetta: 'Pensione di una seconda persona', visibile: c('pens_1') },
  { id: 'autonomo', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 18.000', etichetta: 'Redditi da lavoro autonomo o d\'impresa tassati con l\'IRPEF', aiuto: 'Per tutto il nucleo.' },
  { id: 'forfettari', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 12.000', etichetta: 'Redditi a imposta sostitutiva', aiuto: 'Regime forfettario, affitti con cedolare secca, premi di risultato tassati al 5 o 10%.' },
  { id: 'altri_irpef', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 3.000', etichetta: 'Altri redditi della dichiarazione', aiuto: 'Affitti tassati con l\'IRPEF, terreni, redditi diversi.' },
  { id: 'auu', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 2.400', etichetta: 'Assegno unico ricevuto nell\'anno', visibile: figli },
  { id: 'trattamenti', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 1.200', etichetta: 'Altri sostegni pubblici non tassati', aiuto: 'Assegno di inclusione, bonus, contributi del Comune. Non mettere quelli legati alla disabilità: non contano.' },
  { id: 'mantenimento_ricevuto', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 3.600', etichetta: 'Assegni per i figli ricevuti dall\'altro genitore' },
  { id: 'rendite_libere', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 600', etichetta: 'Case non affittate diverse da quella in cui vivete: somma delle rendite catastali', aiuto: 'Di solito il loro reddito non è nella dichiarazione perché si paga l\'IMU: per l\'ISEE conta la rendita più il 5%.' },
  { id: 'mantenimento_versato', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 4.800', etichetta: 'Assegni versati al coniuge separato o per i figli che non vivono con voi' },
  { id: 'spese_disabili', sezione: 'redditi', tipo: 'euro', segnaposto: 'es. 2.000', etichetta: 'Spese sanitarie e di assistenza per persone con disabilità (dalla dichiarazione dei redditi)', visibile: (r) => Number(r.disabili) > 0 },

  { id: 'casa', sezione: 'casa', tipo: 'scelta', etichetta: 'La casa in cui vive il nucleo è', opzioni: [['proprieta', 'Di proprietà, anche in parte, di qualcuno del nucleo'], ['affitto', 'In affitto, con contratto registrato'], ['altro', 'In comodato, ospiti o in affitto senza contratto registrato']] },
  {
    id: 'comune_casa', sezione: 'casa', tipo: 'elenco', etichetta: 'Si trova in uno di questi Comuni?', aiuto: 'Nei capoluoghi delle città metropolitane la casa conta meno per Assegno unico, Assegno di inclusione e bonus per i figli.',
    visibile: (r) => r.casa === 'proprieta', opzioni: [...CAPOLUOGHI.map(([istat, nome]) => [istat, nome]), ['altro', 'No, in un altro Comune']],
  },
  { id: 'casa_rendita', sezione: 'casa', tipo: 'euro', segnaposto: 'es. 650', etichetta: 'Rendita catastale della casa e delle pertinenze (box, cantina)', aiuto: 'La trovi nella visura catastale o nel rogito. Il valore per l\'IMU è la rendita × 1,05 × 160.', visibile: (r) => r.casa === 'proprieta' },
  { id: 'casa_quota', sezione: 'casa', tipo: 'numero', segnaposto: 'es. 100', etichetta: 'Che percentuale della casa è del nucleo?', aiuto: 'Lascia vuoto se è tutta vostra.', visibile: (r) => r.casa === 'proprieta', min: 0, max: 100 },
  { id: 'casa_mutuo', sezione: 'casa', tipo: 'euro', segnaposto: 'es. 60.000', etichetta: 'Mutuo che restava da pagare al 31 dicembre', aiuto: 'Dello stesso anno del patrimonio (il 2025 per la DSU del 2027).', visibile: (r) => r.casa === 'proprieta' },
  { id: 'canone', sezione: 'casa', tipo: 'euro', segnaposto: 'es. 7.200', etichetta: 'Affitto pagato nell\'anno prima della DSU', aiuto: 'Il 2026 per la DSU del 2027. Senza le spese condominiali.', visibile: (r) => r.casa === 'affitto' },

  { id: 'conti_saldo', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 8.000', etichetta: 'Conti correnti, depositi e carte con IBAN: saldo al 31 dicembre' },
  { id: 'conti_giacenza', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 9.500', etichetta: 'Gli stessi conti: giacenza media dell\'anno', aiuto: 'Conta il valore più alto tra saldo e giacenza media. Te li dà la banca o l\'home banking.' },
  { id: 'titoli_stato', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 20.000', etichetta: 'Titoli di Stato, buoni fruttiferi postali e libretti postali', aiuto: 'Fino a 50.000 € in tutto non contano.' },
  { id: 'altri_investimenti', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 5.000', etichetta: 'Altri investimenti: fondi, azioni, obbligazioni, polizze vita, quote di società' },
  { id: 'altri_rendita', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 500', etichetta: 'Altre case, box o cantine (non quella dove vivete): somma delle rendite catastali' },
  { id: 'altri_valore', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 30.000', etichetta: 'Negozi, uffici, terreni, aree edificabili: valore ai fini IMU', aiuto: 'È la base del conteggio dell\'IMU.' },
  { id: 'altri_mutuo', sezione: 'patrimonio', tipo: 'euro', segnaposto: 'es. 20.000', etichetta: 'Mutuo residuo su questi altri immobili', visibile: (r) => c('altri_rendita')(r) || c('altri_valore')(r) },

  { id: 'evento', sezione: 'cambi', tipo: 'scelta', etichetta: 'Dall\'anno dei redditi è cambiato il lavoro o il reddito di qualcuno?', opzioni: OPZIONI_EVENTO },
  { id: 'data_evento', sezione: 'cambi', tipo: 'data', etichetta: 'Quando è successo?', visibile: (r) => ['lavoro_indeterminato', 'termine', 'autonomo', 'trattamenti'].includes(r.evento) },
  { id: 'giorni_120', sezione: 'cambi', tipo: 'si_no', etichetta: 'Nei 12 mesi prima della fine aveva lavorato almeno 120 giorni?', visibile: (r) => r.evento === 'termine' },
  { id: 'mesi_12', sezione: 'cambi', tipo: 'si_no', etichetta: 'L\'attività era durata almeno 12 mesi di fila?', visibile: (r) => r.evento === 'autonomo' },
  { id: 'tipo_cambiato', sezione: 'cambi', tipo: 'scelta', etichetta: 'Che reddito aveva chi è cambiato?', visibile: conEvento, opzioni: [['dipendente', 'Lavoro dipendente'], ['pensione', 'Pensione o sostegno pubblico'], ['autonomo', 'Lavoro autonomo o impresa']] },
  { id: 'reddito_prima', sezione: 'cambi', tipo: 'euro', segnaposto: 'es. 22.000', etichetta: 'Quanto aveva nell\'anno dei redditi della DSU', aiuto: 'Solo il reddito delle persone la cui situazione è cambiata, di quel tipo.', visibile: conEvento },
  { id: 'reddito_ora', sezione: 'cambi', tipo: 'euro', segnaposto: 'es. 6.000', etichetta: 'Quanto ha avuto negli ultimi 12 mesi', aiuto: 'Per chi ha perso un lavoro a tempo indeterminato o un sostegno puoi moltiplicare per 6 quello degli ultimi 2 mesi.', visibile: conEvento },
  { id: 'patrimonio_cambiato', sezione: 'cambi', tipo: 'si_no', etichetta: 'Il patrimonio al 31 dicembre dell\'anno scorso è molto diverso?', aiuto: 'Dal 1° aprile si può aggiornare se cambia di più del 20%.' },
  { id: 'conti_prec', sezione: 'cambi', tipo: 'euro', segnaposto: 'es. 3.000', etichetta: 'Conti e depositi al 31 dicembre dell\'anno scorso (il più alto tra saldo e giacenza media)', visibile: (r) => r.patrimonio_cambiato === true },
  { id: 'titoli_prec', sezione: 'cambi', tipo: 'euro', segnaposto: 'es. 10.000', etichetta: 'Titoli di Stato e risparmio postale, alla stessa data', visibile: (r) => r.patrimonio_cambiato === true },
  { id: 'altri_prec', sezione: 'cambi', tipo: 'euro', segnaposto: 'es. 2.000', etichetta: 'Altri investimenti, alla stessa data', visibile: (r) => r.patrimonio_cambiato === true },

  { id: 'data_dsu', sezione: 'attestazione', tipo: 'data', etichetta: 'Quando hai presentato la DSU?' },
  { id: 'data_corrente', sezione: 'attestazione', tipo: 'data', etichetta: 'Quando hai presentato l\'ISEE corrente?', visibile: conEvento },
  { id: 'difformita', sezione: 'attestazione', tipo: 'scelta', etichetta: 'L\'attestazione segnala omissioni o difformità?', opzioni: [['no', 'No'], ['si', 'Sì'], ['non_ancora', 'Non l\'ho ancora ricevuta']] },
  {
    id: 'tipo_difformita', sezione: 'attestazione', tipo: 'scelta', etichetta: 'Su quali dati?', visibile: (r) => r.difformita === 'si',
    opzioni: [['miei', 'Su dati scritti da me: conti, saldi, immobili, affitto, veicoli'], ['archivi', 'Su dati presi dagli archivi: redditi, trattamenti INPS, valori comunicati dalle banche']],
  },
];
