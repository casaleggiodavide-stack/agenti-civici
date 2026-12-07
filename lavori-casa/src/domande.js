// Le domande di «Lavori in casa: quanto detrai». Nessun dato personale: solo importi,
// anni e caratteristiche dei lavori, salvati sul dispositivo.

import { LAVORI } from './regole.js';

export const SEZIONI = [
  { id: 'spesa', titolo: 'La casa e il pagamento' },
  { id: 'lavori', titolo: 'I lavori e quanto spendi', aiuto: 'Scrivi l\'importo, IVA compresa, solo accanto ai lavori che fai. Lascia vuoto il resto.' },
  { id: 'dettagli', titolo: 'Qualche dettaglio sui lavori' },
  { id: 'reddito', titolo: 'Il tuo reddito (facoltativo)', aiuto: 'Serve solo se supera 75.000 euro: da lì le spese detraibili di ogni anno hanno un tetto.' },
];

const AIUTI = {
  ristrutturazione: 'Bagno o cucina rifatti, impianti nuovi, pareti spostate, tetto, porta blindata, ascensore. Anche progetto e direzione lavori.',
  manutenzione_ordinaria: 'Tinteggiatura, piastrelle, riparazioni: si detrae solo sulle parti comuni del condominio.',
  caldaia: 'Sostituzione dell\'impianto di riscaldamento.',
  pompa_calore: 'Per riscaldamento o acqua calda.',
  infissi: 'Finestre comprensive di infissi, con i requisiti di isolamento.',
  cappotto: 'Isolamento di pareti, coperture o pavimenti verso l\'esterno.',
  solare_termico: 'Pannelli per l\'acqua calda.',
  schermature: 'Tende da sole, persiane e schermature fisse o mobili.',
  fotovoltaico: 'Impianto per produrre elettricità, con o senza batteria.',
  sismico: 'Lavori sulle strutture dell\'intero edificio per ridurre il rischio sismico.',
  barriere: 'Scale, rampe, ascensori, servoscala, bagni accessibili.',
  mobili: 'Mobili nuovi e grandi elettrodomestici (forni almeno classe A, lavatrici e lavastoviglie almeno E, frigoriferi almeno F) per la casa che ristrutturi.',
  verde: 'Giardino, prato, siepi, irrigazione, terrazzi verdi.',
};

const conSpesa = (tipo) => (r) => Number(r[tipo]) > 0;
const lavoriCasa = (r) => ['ristrutturazione', 'manutenzione_ordinaria', 'fotovoltaico', 'barriere'].some((t) => Number(r[t]) > 0);

export const DOMANDE = [
  { id: 'anno', sezione: 'spesa', tipo: 'scelta', etichetta: 'In che anno paghi i lavori?', aiuto: 'Conta la data del bonifico.', opzioni: [['2025', '2025'], ['2026', '2026'], ['2027', '2027']] },
  { id: 'immobile', sezione: 'spesa', tipo: 'scelta', etichetta: 'Che casa è?', opzioni: [['principale', 'La casa dove abito (abitazione principale)'], ['altro', 'Un\'altra casa: seconda casa, casa affittata o vuota']] },
  { id: 'titolo', sezione: 'spesa', tipo: 'scelta', etichetta: 'Chi paga i lavori?', opzioni: [['proprietario', 'Il proprietario, o chi ha l\'usufrutto o un altro diritto reale'], ['inquilino', 'L\'inquilino o chi ha la casa in comodato'], ['familiare', 'Un familiare che convive con il proprietario']] },
  { id: 'condominio', sezione: 'spesa', tipo: 'si_no', etichetta: 'Sono lavori sulle parti comuni di un condominio?', aiuto: 'In questo caso scrivi sotto la tua quota, come indicata dall\'amministratore.' },
  { id: 'bonifico', sezione: 'spesa', tipo: 'si_no', etichetta: 'Paghi con il bonifico «parlante» per le detrazioni edilizie?', aiuto: 'È il bonifico apposito che la banca offre per i bonus casa: indica la norma, il tuo codice fiscale e la partita IVA dell\'impresa.' },

  ...Object.entries(LAVORI).filter(([k]) => k !== 'superbonus').map(([id, d]) => ({
    id, sezione: 'lavori', tipo: 'euro', etichetta: d.etichetta, aiuto: AIUTI[id], segnaposto: 'lascia vuoto se non lo fai',
    visibile: id === 'manutenzione_ordinaria' ? (r) => r.condominio === true : undefined,
  })),
  { id: 'superbonus', sezione: 'lavori', tipo: 'si_no', etichetta: 'Hai un cantiere del superbonus già avviato?', aiuto: 'Il superbonus resta solo in pochi casi del 2025 e del 2026.', visibile: (r) => r.anno && r.anno !== '2027' },

  { id: 'caldaia_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Che caldaia o generatore metti?', visibile: conSpesa('caldaia'), opzioni: [['fossile', 'Solo caldaia a gas o gasolio (anche a condensazione)'], ['ibrido', 'Sistema ibrido: pompa di calore con caldaia'], ['biomassa', 'Generatore a biomassa (legna, pellet)']] },
  { id: 'barriere_tipo', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Che lavori contro le barriere architettoniche?', visibile: (r) => conSpesa('barriere')(r) && r.anno === '2025', opzioni: [['ammessi', 'Scale, rampe, ascensori, servoscala o piattaforme elevatrici'], ['altro', 'Altri lavori (per esempio il bagno accessibile)']] },
  { id: 'edificio', sezione: 'dettagli', tipo: 'scelta', etichetta: 'In che edificio?', visibile: (r) => conSpesa('barriere')(r) && r.anno === '2025' && r.barriere_tipo === 'ammessi', opzioni: [['unifamiliare', 'Casa indipendente, o unità con ingresso autonomo dall\'esterno'], ['piccolo', 'Edificio da 2 a 8 unità'], ['grande', 'Edificio con più di 8 unità']] },
  { id: 'unita', sezione: 'dettagli', tipo: 'numero', segnaposto: 'es. 8', etichetta: 'Quante unità ha l\'edificio?', visibile: (r) => conSpesa('barriere')(r) && r.anno === '2025' && ['piccolo', 'grande'].includes(r.edificio) },
  { id: 'inizio_lavori', sezione: 'dettagli', tipo: 'scelta', etichetta: 'Quando sono iniziati i lavori di ristrutturazione della casa che arredi?', aiuto: 'Il bonus mobili spetta se i lavori sono iniziati dal 1° gennaio dell\'anno prima dell\'acquisto.', visibile: conSpesa('mobili'), opzioni: [['stesso', 'Nello stesso anno in cui compro i mobili'], ['anno_prima', 'L\'anno prima'], ['prima', 'Ancora prima']] },
  { id: 'mobili_anno_prima', sezione: 'dettagli', tipo: 'euro', segnaposto: 'es. 2.500', etichetta: 'Quanto hai già detratto per mobili l\'anno prima, per gli stessi lavori?', aiuto: 'Si toglie dal tetto di 5.000 euro. Lascia vuoto se niente.', visibile: (r) => conSpesa('mobili')(r) && r.inizio_lavori === 'anno_prima' },
  { id: 'carta', sezione: 'dettagli', tipo: 'si_no', etichetta: 'I mobili li paghi con carta di debito o di credito?', aiuto: 'Per i mobili vanno bene bonifico e carta; contanti e assegni no.', visibile: (r) => conSpesa('mobili')(r) && r.bonifico === false },
  { id: 'spese_anni_prima', sezione: 'dettagli', tipo: 'euro', segnaposto: 'es. 20.000', etichetta: 'Gli stessi lavori sono iniziati negli anni prima? Quanto hai già speso e detratto?', aiuto: 'Se è la prosecuzione dello stesso intervento, il tetto di 96.000 euro vale per tutti gli anni insieme. Lascia vuoto se no.', visibile: lavoriCasa },
  { id: 'fine_lavori', sezione: 'dettagli', tipo: 'data', etichetta: 'Quando finiscono (o sono finiti) i lavori?', aiuto: 'Serve per la comunicazione all\'ENEA: 90 giorni da quel giorno.', visibile: (r) => ['caldaia', 'pompa_calore', 'infissi', 'cappotto', 'solare_termico', 'schermature', 'fotovoltaico'].some((t) => Number(r[t]) > 0) },

  { id: 'reddito', sezione: 'reddito', tipo: 'euro', segnaposto: 'es. 35.000', etichetta: 'Reddito complessivo dell\'anno', aiuto: 'Dalla dichiarazione dei redditi, senza la rendita della casa dove abiti.' },
  { id: 'figli', sezione: 'reddito', tipo: 'numero', segnaposto: 'es. 1', etichetta: 'Quanti figli a carico?', visibile: (r) => Number(r.reddito) > 75000 },
  { id: 'figlio_disabile', sezione: 'reddito', tipo: 'si_no', etichetta: 'Almeno un figlio a carico ha una disabilità riconosciuta (legge 104)?', visibile: (r) => Number(r.reddito) > 75000 },
  { id: 'altri_oneri', sezione: 'reddito', tipo: 'euro', segnaposto: 'es. 1.500', etichetta: 'Altre spese detraibili dell\'anno (escluse le spese mediche)', aiuto: 'Per esempio rate di altri lavori iniziati dal 2025, scuola, sport, assicurazioni stipulate dal 2025. Contano nello stesso tetto.', visibile: (r) => Number(r.reddito) > 75000 },
];

/** Dalle risposte del questionario agli argomenti di calcolaDetrazione. */
export function daRisposte(r = {}) {
  const lavori = Object.keys(LAVORI).filter((k) => k !== 'superbonus' && Number(r[k]) > 0).map((tipo) => ({ tipo, spesa: Number(r[tipo]) }));
  if (r.superbonus === true) lavori.push({ tipo: 'superbonus', spesa: null });
  const opz = {
    anno: r.anno ? Number(r.anno) : undefined,
    immobile: r.immobile, titolo: r.titolo, condominio: r.condominio, bonifico: r.bonifico, carta: r.carta,
    caldaia: r.caldaia_tipo, barriere_tipo: r.barriere_tipo, edificio: r.edificio, unita: r.unita,
    inizio_lavori: r.inizio_lavori, mobili_anno_prima: r.mobili_anno_prima, spese_anni_prima: r.spese_anni_prima,
    fine_lavori: r.fine_lavori, reddito: r.reddito, figli: r.figli, figlio_disabile: r.figlio_disabile, altri_oneri: r.altri_oneri,
  };
  for (const k of Object.keys(opz)) if (opz[k] === undefined || opz[k] === 'non_so') delete opz[k];
  return { lavori, opz };
}
