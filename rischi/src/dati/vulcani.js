// Le zone rosse ufficiali dei vulcani, Comune per Comune (codice ISTAT). Solo dove esiste una delimitazione
// ufficiale per Comune: Vesuvio (Direttiva del Presidente del Consiglio dei Ministri del 14/2/2014) e Campi Flegrei
// (DPCM del 24/6/2016). Per le isole di Vulcano e Stromboli c'è un piano nazionale per l'isola (non una zona rossa
// per Comune): le isole fanno parte del Comune di Lipari. Per l'Etna non c'è una delimitazione per Comune.
// Pagine lette il 5/12/2026 su rischi.protezionecivile.gov.it (Dipartimento della Protezione Civile, CC BY 4.0).

const VESUVIO = 'https://rischi.protezionecivile.gov.it/it/vulcanico/vulcani-italia/vesuvio/piano-nazionale-di-protezione-civile-il-rischio-vulcanico-al-vesuvio/';
const FLEGREI = 'https://rischi.protezionecivile.gov.it/it/vulcanico/vulcani-italia/campi-flegrei/la-pianificazione-nazionale-di-emergenza-il-rischio-vulcanico-i-campi-flegrei/';
const VULCANO = 'https://rischi.protezionecivile.gov.it/it/vulcanico/vulcani-italia/vulcano/la-pianificazione-nazionale-di-protezione-civile-il-rischio-vulcanico-sullisola-di-vulcano/';
const STROMBOLI = 'https://rischi.protezionecivile.gov.it/it/vulcanico/vulcani-italia/stromboli/la-pianificazione-nazionale-di-emergenza-stromboli/';

export const PIANI = {
  vesuvio: {
    vulcano: 'Vesuvio', tipo: 'zona-rossa', itAlert: 'attivo',
    titolo: 'Zona rossa del Vesuvio',
    atto: 'Direttiva del Presidente del Consiglio dei Ministri del 14 febbraio 2014',
    testo: 'La zona rossa è l\'area da evacuare prima di un\'eventuale eruzione: comprende 25 Comuni, in tutto o in parte. Ogni Comune è gemellato con una Regione o Provincia autonoma che accoglie la popolazione.',
    url: VESUVIO,
  },
  flegrei: {
    vulcano: 'Campi Flegrei', tipo: 'zona-rossa', itAlert: 'attivo',
    titolo: 'Zona rossa dei Campi Flegrei',
    atto: 'Decreto del Presidente del Consiglio dei Ministri del 24 giugno 2016',
    testo: 'La zona rossa è l\'area da evacuare in via preventiva: comprende Pozzuoli, Bacoli, Monte di Procida e Quarto e una parte di Giugliano in Campania, Marano di Napoli e Napoli. Nell\'area c\'è anche il piano per il bradisismo.',
    url: FLEGREI,
  },
  vulcano: {
    vulcano: 'Vulcano (isole Eolie)', tipo: 'piano-isola', itAlert: 'attivo',
    titolo: 'Piano nazionale per l\'isola di Vulcano',
    atto: 'Pianificazione nazionale condivisa il 7 dicembre 2021 dal Dipartimento della Protezione Civile, Regione Siciliana, Prefettura di Messina e Comune di Lipari',
    testo: 'Il piano riguarda l\'isola di Vulcano, che fa parte del Comune di Lipari. Non è una zona rossa per Comune: vale per l\'isola.',
    url: VULCANO,
  },
  stromboli: {
    vulcano: 'Stromboli (isole Eolie)', tipo: 'piano-isola', itAlert: 'sperimentazione',
    titolo: 'Piano nazionale per l\'isola di Stromboli',
    atto: 'Piano nazionale di emergenza per l\'isola di Stromboli, ultima versione approvata nell\'agosto 2015',
    testo: 'Il piano riguarda l\'isola di Stromboli, che fa parte del Comune di Lipari, compreso il maremoto che una frana della Sciara del Fuoco potrebbe provocare.',
    url: STROMBOLI,
  },
};

/** istat → [[piano, parte del territorio o null se tutto il Comune]] */
export const ZONE = {
  // Vesuvio: i 18 Comuni del piano del 2001 e i 4 aggiunti nel 2014, interi
  '063008': [['vesuvio', null]], // Boscoreale
  '063009': [['vesuvio', null]], // Boscotrecase
  '063026': [['vesuvio', null]], // Cercola
  '063064': [['vesuvio', null]], // Ercolano
  '063092': [['vesuvio', null]], // Massa di Somma
  '063051': [['vesuvio', null]], // Ottaviano
  '063056': [['vesuvio', null]], // Pollena Trocchia
  '063058': [['vesuvio', null]], // Pompei
  '063059': [['vesuvio', null]], // Portici
  '063072': [['vesuvio', null]], // Sant'Anastasia
  '063067': [['vesuvio', null]], // San Giorgio a Cremano
  '063070': [['vesuvio', null]], // San Sebastiano al Vesuvio
  '063068': [['vesuvio', null]], // San Giuseppe Vesuviano
  '063079': [['vesuvio', null]], // Somma Vesuviana
  '063082': [['vesuvio', null]], // Terzigno
  '063083': [['vesuvio', null]], // Torre Annunziata
  '063084': [['vesuvio', null]], // Torre del Greco
  '063091': [['vesuvio', null]], // Trecase
  '063052': [['vesuvio', null]], // Palma Campania
  '063055': [['vesuvio', null]], // Poggiomarino
  '063066': [['vesuvio', null]], // San Gennaro Vesuviano
  '065137': [['vesuvio', null]], // Scafati (SA)
  // Vesuvio, in parte
  '063050': [['vesuvio', 'una parte del territorio di Nola']],
  '063057': [['vesuvio', 'l\'enclave di Pomigliano d\'Arco nel territorio di Sant\'Anastasia']],
  // Campi Flegrei, interi
  '063060': [['flegrei', null]], // Pozzuoli
  '063006': [['flegrei', null]], // Bacoli
  '063047': [['flegrei', null]], // Monte di Procida
  '063063': [['flegrei', null]], // Quarto
  // Campi Flegrei, in parte
  '063034': [['flegrei', 'una parte del territorio di Giugliano in Campania']],
  '063041': [['flegrei', 'una parte del territorio di Marano di Napoli']],
  // Napoli è in due zone rosse, con quartieri diversi
  '063049': [
    ['vesuvio', 'i quartieri di Barra, Ponticelli e San Giovanni a Teduccio'],
    ['flegrei', 'i quartieri di Soccavo, Pianura, Bagnoli e Fuorigrotta e, in tutto o in parte, San Ferdinando, Chiaia, Posillipo, Vomero, Arenella, Montecalvario e Chiaiano'],
  ],
  // Isole Eolie: piani nazionali per l'isola
  '083041': [['vulcano', 'l\'isola di Vulcano'], ['stromboli', 'l\'isola di Stromboli']], // Lipari
};
