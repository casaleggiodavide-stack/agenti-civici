// Controcorrente: le curiosità fra un tratto e l'altro e i ritorni dopo un errore, ognuno con la sua fonte.
// Letti e controllati il 19/12/2026. Dove una cifra seria non c'è, il gioco lo dice.
export const CONTROLLATO = '19 dicembre 2026';

export const FONTI = {
  ispra: { titolo: 'ISPRA, Lo stato delle acque in Italia, Rapporto 427/2026 (tabella 4.5 e paragrafo 4.3)', url: 'https://www.isprambiente.gov.it/files2026/pubblicazioni/rapporti/rapporto-427_26.pdf' },
  ispraStampa: { titolo: 'ISPRA, comunicato sul Rapporto «Lo stato delle acque in Italia», 2026', url: 'https://www.isprambiente.gov.it/it/istituto-informa/comunicati-stampa/anno-2026-1/lo-stato-delle-acque-in-italia' },
  meijer: { titolo: 'Meijer e altri, Science Advances, 30 aprile 2021 (testo completo su PubMed Central)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8087412/' },
  noaa: { titolo: 'NOAA Marine Debris Program, The Mystery of How Long Until It\'s Gone, 2020', url: 'https://blog.marinedebris.noaa.gov/node/372' },
  noaa2: { titolo: 'NOAA National Ocean Service, How long does it take for trash to biodegrade?', url: 'https://oceanservice.noaa.gov/facts/degrade.html' },
  arpaPiemonte: { titolo: 'Arpa Piemonte, 112: numero unico per le emergenze ambientali', url: 'https://www.arpa.piemonte.it/scheda-informativa/112-numero-unico-per-emergenze-ambientali' },
  arpaLombardia: { titolo: 'ARPA Lombardia, Emergenze ambientali', url: 'https://www.arpalombardia.it/emergenze/emergenze-ambientali/' },
  arpae: { titolo: 'Arpae Emilia-Romagna, notizia con il numero 1515 dei Carabinieri forestali', url: 'https://www.arpae.it/it/notizie/incendi-nei-boschi-dal-25-giugno-stato-di-grave-pericolosita' },
  pesci: { titolo: 'ISPRA e altri, Linee guida nazionali per la trota mediterranea, progetto LIFE STREAMS, 2023', url: 'https://www.isprambiente.gov.it/files2023/eventi/trota-mediterranea/lg_v1_20230515.pdf' },
  ue: { titolo: 'Commissione europea, regolamento sul ripristino della natura', url: 'https://environment.ec.europa.eu/topics/nature-and-biodiversity/nature-restoration-regulation_en' },
};

/** Una curiosità alla fine di ogni tratto; l'ultima è alla sorgente. */
export const FATTI = [
  { id: 'mare', tratto: 'foce', tema: 'Dal fiume al mare', titolo: 'I fiumi piccoli contano', testo: 'Secondo uno studio del 2021, l\'80% della plastica che i fiumi portano in mare passa da più di 1.000 fiumi. E i piccoli fiumi di città sono fra i più inquinanti.', fonti: ['meijer'] },
  { id: 'stato', tratto: 'pianura', tema: 'Come stanno i fiumi', titolo: 'Meno della metà sta bene', testo: 'Su 6.876 tratti di fiume italiani censiti, 2.973 sono in stato ecologico buono o elevato: il 43%. Fra tutte le acque, la pressione più diffusa è quella sparsa sul territorio, soprattutto agricola.', fonti: ['ispra', 'ispraStampa'] },
  { id: 'scarico', tratto: 'citta', tema: 'Chi chiamare', titolo: 'Vedi uno scarico strano?', testo: 'Schiuma, colore insolito, pesci morti: se succede adesso chiama il 112. I Carabinieri forestali rispondono al 1515. ARPA fa i controlli tecnici: i suoi contatti cambiano da Regione a Regione. Segna luogo, ora e, da lontano, fai una foto.', fonti: ['arpaPiemonte', 'arpaLombardia', 'arpae'] },
  { id: 'scala', tratto: 'collina', tema: 'La scala dei pesci', titolo: 'Una briglia è un muro', testo: 'Briglie, traverse e dighe spezzano il fiume: i pesci restano divisi in gruppi piccoli e fragili. I passaggi per pesci servono a farli risalire. Entro il 2030 l\'Unione europea vuole liberare almeno 25.000 km di fiumi.', fonti: ['pesci', 'ue'] },
  { id: 'bottiglia', tratto: 'montagna', tema: 'Quanto dura una bottiglia', titolo: 'Nessuno lo sa di preciso', testo: 'Girano cifre esatte, ma chi studia i rifiuti in mare dice che i dati affidabili sono pochi: dipende da luce, calore, onde e spessore. La plastica si spezza in pezzi sempre più piccoli, senza sparire del tutto.', fonti: ['noaa', 'noaa2'] },
];

/** Il ritorno dopo un errore: cosa succede nel gioco e cosa vale nella realtà. */
export const RITORNI = {
  scarico: { nome: 'Acqua dello scarico', testo: 'Nei fiumi veri uno scarico anomalo si segnala: 112 se è in corso.', fonte: 'arpaPiemonte' },
  rete: { nome: 'Rete abbandonata', testo: 'Nel gioco servono tre bracciate per uscirne. Una rete vera non toccarla: segnalala.', fonte: null },
  tronco: { nome: 'Tronco', testo: 'Scende con la corrente: passagli di lato.', fonte: null },
};
