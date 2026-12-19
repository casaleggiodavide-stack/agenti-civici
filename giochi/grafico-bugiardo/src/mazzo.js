// Il grafico bugiardo: il mazzo. Da una serie vera e da un trucco costruisce un grafico con un titolo a effetto
// (il disegno mente) e il suo raddrizzamento (stessi dati, titolo vero). Tutto il caso arriva da rnd().
// I titoli sono inventati da noi; i numeri sono quelli di dati.js.
import { TEMPO, CONFRONTI, QUOTE, MULTI, DECIMI } from './dati.js';

const ONS = { titolo: 'ONS, Service manual: axes and gridlines', url: 'https://service-manual.ons.gov.uk/data-visualisation/guidance/axes-and-gridlines' };
const GAF = { titolo: 'Government Analysis Function, Data visualisation: charts', url: 'https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-charts/' };
const UNECE = { titolo: 'UNECE, Making Data Meaningful 2', url: 'https://digitallibrary.un.org/record/682692' };

/** I dodici trucchi: dove stanno (zone giuste), che cosa è quasi giusto, la regola, il gesto, chi lo scrive. */
export const TRUCCHI = {
  asse: { nome: 'L\'asse tagliato', icona: '✂️', zone: ['y'], quasi: { segni: 'Le barre ubbidiscono all\'asse: guarda da che numero parte.' },
    regola: 'Nelle barre conta l\'altezza: se l\'asse non parte da zero, una differenza piccola sembra enorme.', gesto: 'Tira giù l\'asse fino a zero', fonte: ONS },
  spezzata: { nome: 'La scala spezzata', icona: '⚡', zone: ['y'], quasi: { segni: 'Ci sei vicino: segui i numeri dell\'asse, uno per uno.' },
    regola: 'Se la scala salta un pezzo, la barra più alta viene accorciata e le distanze non si leggono più.', gesto: 'Ricuci la scala: tira giù lo strappo', fonte: GAF },
  unita: { nome: 'I numeri spariti', icona: '🏷️', zone: ['y', 'unita'], quasi: { segni: 'Le barre da sole non dicono quanto: che cosa manca di fianco?' },
    regola: 'Senza numeri e unità di misura sull\'asse non sai se la differenza è un abisso o un capello.', gesto: 'Scrivi i numeri lungo l\'asse', fonte: UNECE },
  ordine: { nome: 'Gli anni rimescolati', icona: '🔀', zone: ['x'], quasi: { segni: 'Le barre sono giuste una per una: controlla che cosa c\'è scritto sotto.' },
    regola: 'Il tempo va da sinistra a destra. Con gli anni rimescolati una discesa diventa una salita.', gesto: 'Rimetti in fila gli anni', fonte: ONS },
  anni: { nome: 'Gli anni scelti ad arte', icona: '📅', zone: ['x', 'fonte'], quasi: { segni: 'La linea è vera: ma quanta ne stai vedendo?' },
    regola: 'Basta scegliere l\'anno da cui partire per raccontare un boom o un crollo. Guarda sempre la serie intera.', gesto: 'Allarga la finestra degli anni', fonte: null },
  torta3d: { nome: 'La torta in 3D', icona: '🍰', zone: ['segni'], quasi: {},
    regola: 'Con la prospettiva la fetta davanti sembra più grande e quella dietro si schiaccia.', gesto: 'Raddrizza la torta', fonte: UNECE },
  cento: { nome: 'La torta oltre il 100%', icona: '🥧', zone: ['segni'], quasi: { unita: 'Quasi: ora somma le percentuali scritte sulle fette.' },
    regola: 'Una torta è un intero diviso in parti: se le percentuali sommate superano 100, non è una torta.', gesto: 'Apri la torta in barre', fonte: GAF },
  pittogramma: { nome: 'Il disegno gonfiato', icona: '🎈', zone: ['segni'], quasi: {},
    regola: 'Un\'icona alta il doppio occupa quattro volte lo spazio. L\'occhio misura l\'area, non l\'altezza.', gesto: 'Sgonfia il disegno', fonte: null },
  assoluti: { nome: 'Il totale al posto della media a testa', icona: '👥', zone: ['unita', 'y'], quasi: { segni: 'Le barre sono giuste. Ma che cosa contano?', x: 'Pensa a quante persone vivono in ognuno di questi posti.' },
    regola: 'I posti grandi hanno quasi sempre i totali più grandi. Per confrontare le abitudini si divide per gli abitanti.', gesto: 'Dividi per gli abitanti', fonte: null },
  media: { nome: 'La media spacciata per tipica', icona: '⚖️', zone: ['linea', 'unita'], quasi: { segni: 'Le barre sono giuste: guarda dove le taglia la linea.', y: 'L\'asse è in regola. La linea, invece?' },
    regola: 'Pochi valori molto alti tirano su la media. Chi sta nel mezzo della fila si trova con la mediana.', gesto: 'Porta la linea a metà della fila', fonte: null },
  doppio: { nome: 'Il doppio asse', icona: '🪜', zone: ['y2', 'y'], quasi: { segni: 'Le due linee sono vere, ma usano lo stesso metro?' },
    regola: 'Con due scale diverse, due linee qualsiasi si possono far camminare insieme.', gesto: 'Porta le due linee sulla stessa scala', fonte: UNECE },
  causa: { nome: 'La coincidenza spacciata per causa', icona: '🔗', zone: ['titolo'], quasi: { segni: 'Le linee salgono davvero insieme. Ma chi dice che una spinge l\'altra?' },
    regola: 'Due cose che crescono insieme non sono una causa e il suo effetto: spesso passa solo il tempo.', gesto: 'Fai entrare una terza linea', fonte: UNECE },
};

// ---------------------------------------------------------------- numeri e parole

/** 1234.5 → «1.234,5» (cifre: decimali al massimo, senza zeri finali se fisse è falso). */
export function num(v, cifre = 1, fisse = false) {
  let [i, d = ''] = Math.abs(v).toFixed(cifre).split('.');
  if (!fisse) d = d.replace(/0+$/, '');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${v < 0 && (Number(i.replace(/\./g, '')) || Number(d)) ? '-' : ''}${i}${d ? `,${d}` : ''}`;
}
const volte = (a, b) => { const r = a / b; return r < 10 ? num(r, 1) : num(r, 0); };

// confronti: che cosa si misura, le parole per i titoli, come si scrive il valore
const C = {
  c_notti: { tema: 'Notti in hotel', sotto: 'Notti dei turisti in alberghi, case vacanza e campeggi, totale del Paese, in milioni', un: ' milioni', cifre: 0, icona: '🛏️', per: 100, perNome: '100 milioni di notti',
    testa: { f: 1e6, sotto: 'Notti dei turisti per ogni abitante', un: ' notti', cifre: 1 }, gente: (a) => `${a}, il Paese più affollato di turisti`, record: (a) => `${a}, record di notti in hotel` },
  r_notti: { tema: 'Notti in hotel', sotto: 'Notti dei turisti, totale della Regione o Provincia autonoma, in milioni', un: ' milioni', cifre: 0, icona: '🛏️', per: 10, perNome: '10 milioni di notti',
    testa: { f: 1e6, sotto: 'Notti dei turisti per ogni abitante', un: ' notti', cifre: 1 }, gente: (a) => `${a}, il posto più affollato di turisti`, record: (a) => `Turismo: ${a} fa il pieno di notti` },
  c_treni: { tema: 'Viaggi in treno', sotto: 'Chilometri fatti dai passeggeri in treno, totale del Paese, in miliardi', un: ' miliardi', cifre: 1, icona: '🚆', per: 10, perNome: '10 miliardi di chilometri',
    testa: { f: 1e9, sotto: 'Chilometri in treno per ogni abitante, in un anno', un: ' km', cifre: 0 }, gente: (a) => `${a}: qui la gente vive in treno`, record: (a) => `${a}, il gigante dei treni` },
  c_aerei: { tema: 'Passeggeri in aereo', sotto: 'Passeggeri degli aerei, totale del Paese, in milioni', un: ' milioni', cifre: 0, icona: '✈️', per: 20, perNome: '20 milioni di passeggeri',
    testa: { f: 1e6, sotto: 'Passeggeri degli aerei per ogni abitante', un: '', cifre: 1 }, gente: (a) => `${a}: nessuno vola quanto loro`, record: (a) => `${a}, aeroporti da record` },
  c_formaggio: { tema: 'Formaggio', sotto: 'Formaggio di latte vaccino prodotto, totale del Paese, in migliaia di tonnellate', un: ' mila tonnellate', cifre: 0, icona: '🧀', per: 100, perNome: '100 mila tonnellate',
    testa: { f: 1e6, sotto: 'Formaggio vaccino prodotto per ogni abitante, in chili', un: ' kg', cifre: 0 }, gente: (a) => `Formaggio: nessuno ne fa a testa quanto ${a}`, record: (a) => `Formaggio, il colosso è ${a}` },
  c_rifiuti: { tema: 'Rifiuti', sotto: 'Rifiuti urbani, totale del Paese, in milioni di tonnellate', un: ' milioni di tonnellate', cifre: 1, icona: '🗑️', per: 2, perNome: '2 milioni di tonnellate',
    testa: { f: 1e9, sotto: 'Rifiuti urbani per ogni abitante, in chili', un: ' kg', cifre: 0 }, gente: (a) => `${a}: sono loro a buttare di più, a testa`, record: (a) => `${a}, montagna di rifiuti` },
  c_vita: { tema: 'Speranza di vita', sotto: 'Speranza di vita alla nascita, in anni', un: ' anni', cifre: 1, falsi: [(a, b) => `Si vive molto di più: ${a} stacca ${b}`, (a, b) => `Speranza di vita, un abisso fra ${a} e ${b}`] },
  c_ore: { tema: 'Ore di lavoro', sotto: 'Ore di lavoro abituali in una settimana', un: ' ore', cifre: 1, falsi: [(a, b) => `Orari di lavoro: ${a} e ${b}, due mondi`, (a) => `${a}, settimane di lavoro senza fine`] },
  c_internet: { tema: 'Internet in casa', sotto: 'Famiglie con internet in casa, in percentuale', un: '%', cifre: 1, falsi: [(a, b) => `Internet in casa: ${b} tagliata fuori`.replace('Paesi Bassi tagliata', 'Paesi Bassi tagliati').replace(/(Portogallo|Belgio) tagliata/, '$1 tagliato'), (a, b) => `Famiglie connesse, ${a} doppia ${b}`] },
  c_auto: { tema: 'Auto', sotto: 'Auto ogni mille abitanti', un: '', cifre: 0, falsi: [(a, b) => `Auto: ${a} invasa, ${b} quasi senza`.replace(/(Portogallo|Belgio) invasa/, '$1 invaso'), (a, b) => `${a} sommersa dalle auto, altro che ${b}`.replace(/(Portogallo|Belgio) sommersa/, '$1 sommerso')] },
  c_madri: { tema: 'Primo figlio', sotto: 'Età media delle madri al primo figlio, in anni', un: ' anni', cifre: 1, falsi: [(a, b) => `Primo figlio: ${a} e ${b} agli antipodi`, (a) => `Mamme sempre più tardi: ${a} fa storia a sé`] },
  c_casa: { tema: 'Via di casa', sotto: 'Età media in cui si lascia la casa dei genitori, in anni', un: ' anni', cifre: 1, falsi: [(a, b) => `Giovani fuori casa: ${b} vola, ${a} non si muove`, (a, b) => `Via di casa: ${a} e ${b}, due pianeti`],
    forte: (a, b, r) => `Via di casa: ${a} ${r} volte l'età di ${b}` },
  c_laurea: { tema: 'Giovani laureati', sotto: 'Laureati fra chi ha 25-34 anni, in percentuale', un: '%', cifre: 1, forte: (a, b) => `Giovani laureati: ${a} doppia ${b}` },
  c_rinnovabili: { tema: 'Energia rinnovabile', sotto: 'Energia da fonti rinnovabili, in percentuale sui consumi', un: '%', cifre: 1, forte: (a, b) => `Rinnovabili: ${a} doppia ${b}` },
  c_bio: { tema: 'Campi biologici', sotto: 'Terreni coltivati a biologico, in percentuale', un: '%', cifre: 1, forte: (a, b) => `Campi biologici: ${a} doppia ${b}` },
};

// serie nel tempo dell'Italia: unità, titoli quando sale e quando scende
const T = {
  notti: { nome: 'Notti dei turisti', sotto: 'Notti dei turisti in Italia, in milioni', un: ' milioni', cifre: 0 },
  treni: { nome: 'Viaggi in treno', sotto: 'Chilometri fatti dai passeggeri in treno in Italia, in miliardi', un: ' miliardi', cifre: 1 },
  rifiuti: { nome: 'Rifiuti a testa', sotto: 'Rifiuti urbani per abitante in Italia, in chili', un: ' kg', cifre: 0 },
  discarica: { nome: 'Rifiuti in discarica', sotto: 'Rifiuti urbani finiti in discarica in Italia, chili per abitante', un: ' kg', cifre: 0, su: 'Discariche sempre più piene', giu: 'Discariche, il grande svuotamento' },
  riciclo: { nome: 'Riciclo dei rifiuti', sotto: 'Rifiuti urbani riciclati in Italia, in percentuale', un: '%', cifre: 1, su: 'Il riciclo prende il volo', giu: 'Riciclo, gli italiani mollano', piu: 'riciclo dei rifiuti' },
  rinnovabili: { nome: 'Energia rinnovabile', sotto: 'Energia da fonti rinnovabili in Italia, in percentuale sui consumi', un: '%', cifre: 1, su: 'Rinnovabili, avanzata continua', giu: 'Rinnovabili, la lunga ritirata', piu: 'energia rinnovabile' },
  elettricita: { nome: 'Elettricità verde', sotto: 'Elettricità da fonti rinnovabili in Italia, in percentuale', un: '%', cifre: 1, su: 'Elettricità verde, sempre di più', giu: 'L\'elettricità verde si spegne', piu: 'elettricità verde' },
  auto: { nome: 'Auto in circolazione', sotto: 'Auto ogni mille abitanti in Italia', un: '', cifre: 0, su: 'Sempre più auto per abitante', giu: 'Gli italiani dicono addio all\'auto' },
  laurea: { nome: 'Giovani laureati', sotto: 'Laureati fra chi ha 25-34 anni in Italia, in percentuale', un: '%', cifre: 1, su: 'Giovani laureati, mai così tanti', giu: 'Lauree, la grande fuga' },
  abbandoni: { nome: 'Abbandoni scolastici', sotto: 'Giovani di 18-24 anni usciti presto dalla scuola in Italia, in percentuale', un: '%', cifre: 1, su: 'Abbandoni scolastici, cresce l\'allarme', giu: 'Abbandoni scolastici in ritirata' },
  internet: { nome: 'Internet in casa', sotto: 'Famiglie italiane con internet in casa, in percentuale', un: '%', cifre: 0, su: 'Internet entra in tutte le case', giu: 'Le famiglie staccano internet', piu: 'internet nelle case' },
  banca: { nome: 'Banca online', sotto: 'Persone che usano la banca online in Italia, in percentuale', un: '%', cifre: 0, su: 'Banca online, crescita senza soste', giu: 'Banca online, si torna allo sportello' },
  bio: { nome: 'Campi biologici', sotto: 'Terreni coltivati a biologico in Italia, in percentuale', un: '%', cifre: 1, su: 'Il biologico conquista i campi', giu: 'Il biologico perde terreno', piu: 'campi biologici' },
  nati: { nome: 'Nascite', sotto: 'Bambini nati in Italia in un anno, in migliaia', un: ' mila', cifre: 0, su: 'Nascite, la grande ripresa', giu: 'Nascite, una lunga discesa' },
  eta: { nome: 'Età mediana', sotto: 'Età mediana degli abitanti in Italia, in anni', un: ' anni', cifre: 1 },
  vita: { nome: 'Speranza di vita', sotto: 'Speranza di vita alla nascita in Italia, in anni', un: ' anni', cifre: 1 },
  madri: { nome: 'Età al primo figlio', sotto: 'Età media delle madri al primo figlio in Italia, in anni', un: ' anni', cifre: 1 },
  emissioni: { nome: 'Gas serra a testa', sotto: 'Emissioni nette di gas serra in Italia, tonnellate per abitante', un: ' t', cifre: 1, su: 'Gas serra, si torna a salire', giu: 'Gas serra a testa, si scende' },
  case: { nome: 'Prezzi delle case', sotto: 'Prezzi delle case in Italia, indice: 2015 = 100', un: '', cifre: 0 },
  casalavoro: { nome: 'Lavoro da casa', sotto: 'Chi lavora di solito da casa in Italia, in percentuale degli occupati', un: '%', cifre: 1 },
  diesel: { nome: 'Auto diesel', sotto: 'Auto nuove solo diesel immatricolate in Italia, in migliaia', un: ' mila', cifre: 0 },
  benzina: { nome: 'Auto a benzina', sotto: 'Auto nuove solo a benzina immatricolate in Italia, in migliaia', un: ' mila', cifre: 0 },
  elettriche: { nome: 'Auto elettriche', sotto: 'Auto nuove solo elettriche immatricolate in Italia, in migliaia', un: ' mila', cifre: 1 },
  formaggio: { nome: 'Formaggio', sotto: 'Formaggio di latte vaccino prodotto in Italia, in migliaia di tonnellate', un: ' mila t', cifre: 0 },
};
export const NOMI_TEMPO = T, NOMI_CONFRONTI = C;

// le finestre di anni scelte ad arte: serie, da, a, titolo bugiardo, titolo vero (con i numeri presi dai dati)
export const FINESTRE = [
  { s: 'notti', da: 2020, a: 2024, lv: 1, falso: 'Turismo, il boom: notti più che raddoppiate', vero: (v) => `Turismo: dal 2019 al 2024 le notti sono cresciute del ${num(100 * (v(2024) / v(2019) - 1), 0)}%`, nota: 'Il balzo era la ripresa dopo il 2020, l\'anno in cui si è viaggiato pochissimo.' },
  { s: 'treni', da: 2020, a: 2025, lv: 1, falso: 'Treni pieni: i viaggi sono più che raddoppiati', vero: (v) => `Treni: ${num(v(2019))} miliardi di km nel 2019, ${num(v(2025))} nel 2025`, nota: 'I viaggi sono tornati dov\'erano prima del 2020.' },
  { s: 'casalavoro', da: 2020, a: 2025, lv: 1, falso: 'Lavoro da casa, un crollo senza precedenti', vero: () => 'Lavoro da casa: il 2020 era l\'eccezione', nota: 'Tolti il 2020 e il 2021, la quota è sempre stata sotto il 6%.' },
  { s: 'diesel', da: 2013, a: 2017, lv: 1, falso: 'Auto nuove: il diesel non si ferma più', vero: (v) => `Diesel: ${num(v(2017), 0)} mila auto nuove nel 2017, ${num(v(2025), 0)} mila nel 2025`, nota: 'Il grafico si fermava nell\'anno del picco.' },
  { s: 'benzina', da: 2013, a: 2019, lv: 2, falso: 'Auto a benzina, vendite alle stelle', vero: (v) => `Benzina: dopo il 2019 vendite più che dimezzate`, nota: 'Nel 2025 le auto solo a benzina sono meno che nel 2013.' },
  { s: 'elettricita', da: 2014, a: 2018, lv: 2, falso: 'Elettricità verde: tutto fermo', vero: (v) => `Elettricità verde: dal ${num(v(2004), 0)}% al ${num(v(2025), 0)}% in ventun anni`, nota: 'Quei cinque anni erano la pausa in mezzo a una salita.' },
  { s: 'nati', da: 1995, a: 2008, lv: 3, falso: 'Culle di nuovo piene: nascite in ripresa', vero: (v) => `Nascite: ${num(v(1960), 0)} mila nel 1960, ${num(v(2024), 0)} mila nel 2024`, nota: 'La piccola salita c\'è stata, dentro una discesa molto più lunga.' },
  { s: 'case', da: 2018, a: 2025, lv: 3, falso: 'Case, i prezzi non sono mai stati così alti', vero: (v) => 'Case: nel 2025 i prezzi sono ancora sotto il 2010', nota: 'La salita dal 2018 è vera, ma recupera la discesa di prima. I prezzi non tengono conto dell\'inflazione.' },
  { s: 'rifiuti', da: 2007, a: 2014, lv: 3, falso: 'Rifiuti: gli italiani ne fanno sempre meno', vero: (v) => `Rifiuti a testa: ${num(v(1995), 0)} chili nel 1995, ${num(v(2024), 0)} nel 2024`, nota: 'La discesa c\'è stata, ma prima e dopo si sale.' },
];

// linee oneste: la serie intera, con un titolo forte ma vero
export const LINEE_VERE = [
  { s: 'nati', t: 'Nascite, una discesa lunga sessant\'anni' }, { s: 'discarica', t: 'Discariche, il grande svuotamento' },
  { s: 'internet', t: 'Internet, da una casa su tre a quasi tutte' }, { s: 'notti', t: 'Turismo: caduta nel 2020, poi il nuovo record' },
  { s: 'abbandoni', t: 'Abbandoni scolastici crollati in trent\'anni' }, { s: 'rinnovabili', t: 'Rinnovabili più che triplicate dal 2004' },
  { s: 'elettriche', t: 'Auto elettriche, da curiosità a quasi centomila l\'anno' }, { s: 'formaggio', t: 'Formaggio, produzione cresciuta di metà' }, { s: 'treni', t: 'Treni: il buco del 2020, poi tutto come prima' },
];

// torte: nome, unità, nomi con l'articolo, coppie (fetta piccola, fetta grande), titolo onesto
const Q = {
  q_casa: { tema: 'Energia in casa', sotto: 'Per che cosa si usa l\'energia in casa in Italia, in percentuale', art: ['il riscaldamento', 'luci ed elettrodomestici', 'l\'acqua calda', 'la cucina', 'il resto'], coppie: [[3, 1], [3, 2]], vero: 'Energia in casa: due terzi vanno in riscaldamento', controlla: (v) => v[0] > 63 && v[0] < 69 },
  q_rifiuti: { tema: 'Rifiuti', sotto: 'Dove finiscono i rifiuti urbani trattati in Italia, in percentuale', art: ['il riciclo dei materiali', 'il compost', 'l\'inceneritore', 'la discarica'], coppie: [[3, 1], [2, 0], [3, 0]], vero: 'Riciclo e compost battono tutto il resto', controlla: (v) => v[0] + v[1] > 55 },
  q_viaggi: { tema: 'Viaggi via terra', sotto: 'Chilometri percorsi in Italia per mezzo di trasporto, in percentuale', art: ['l\'auto', 'l\'autobus', 'il treno'], coppie: [[2, 1]], vero: 'In viaggio comanda l\'auto: otto chilometri su dieci', controlla: (v) => v[0] > 80 && v[0] < 85 },
  q_spesa: { tema: 'Spesa delle famiglie', sotto: 'Come spendono le famiglie in Italia, in percentuale sul totale', art: ['casa e bollette', 'il cibo', 'i trasporti', 'bar e ristoranti', 'il resto'], coppie: [[3, 1], [1, 0], [2, 0]], vero: 'La casa pesa più del cibo sulla spesa', controlla: (v) => v[0] > v[1] * 1.3 },
  q_motori: { tema: 'Auto nuove', sotto: 'Auto nuove immatricolate in Italia per motore, in percentuale', art: ['le ibride', 'la benzina', 'il diesel', 'l\'elettrico', 'gas e altro'], coppie: [[3, 2], [3, 4], [2, 1]], vero: 'Auto nuove: una su due è ibrida', controlla: (v) => v[0] > 48 && v[0] < 53 },
  q_eta: { tema: 'Italiani per età', sotto: 'Abitanti in Italia per età, in percentuale', art: ['chi ha 15-39 anni', 'chi ha 40-64 anni', 'chi ha 65 anni e più', 'i ragazzi fino a 14 anni'], coppie: [[3, 2], [2, 1], [0, 1]], vero: 'Per ogni ragazzo ci sono due over 65', controlla: (v) => v[2] / v[3] > 1.95 && v[2] / v[3] < 2.2 },
  q_abitazione: { tema: 'Casa', sotto: 'Come vivono le famiglie in Italia, in percentuale', art: ['la casa di proprietà', 'l\'affitto', 'le altre soluzioni'], coppie: [[2, 1]], vero: 'Tre famiglie su quattro in casa propria', controlla: (v) => v[0] > 72 && v[0] < 78 },
};
const M = {
  m_attivita: { sotto: 'Persone fra 16 e 74 anni in Italia che usano internet per…, in percentuale', falsi: ['Internet: chiamate ed email si prendono la torta', 'Come si divide la torta di internet'] },
  m_dispositivi: { sotto: 'Persone fra 16 e 74 anni in Italia che vanno online con…, in percentuale', falsi: ['Il telefono si mangia la torta degli schermi', 'La torta degli schermi: il telefono batte tutti'] },
  m_connessi: { sotto: 'Persone fra 16 e 74 anni in Italia che usano questi oggetti online, in percentuale', falsi: ['Oggetti connessi: metà torta alla tv', 'La torta degli oggetti connessi'] },
  m_carte: { sotto: 'Famiglie in Italia che hanno…, in percentuale', falsi: ['Portafogli: il bancomat prende metà della torta', 'La torta delle carte in tasca'] },
};
const DN = {
  d_redditi: { una: 'La famiglia tipica', metaDi: 'Metà delle famiglie', sotto: 'Reddito netto di una famiglia in un anno, in euro: dieci gruppi uguali, dal più povero al più ricco', f: (m) => `La famiglia italiana tipica? Incassa ${num(m, 0)} euro l'anno`, v: (m) => `Metà delle famiglie italiane incassa meno di ${num(m, 0)} euro` },
  d_ricchezza: { sotto: 'Patrimonio netto di una famiglia, in euro: dieci gruppi uguali, dal più povero al più ricco', f: (m) => `La famiglia italiana tipica ha ${num(m, 0)} euro da parte, casa compresa`, v: (m) => `Metà delle famiglie italiane ha meno di ${num(m, 0)} euro, casa compresa` },
};
const dn = (k) => DN[k] || { sotto: 'Reddito netto a persona in un anno (equivalente), in euro: dieci gruppi uguali, dal più povero al più ricco',
  f: (m) => `${DECIMI[k].chi}: la persona tipica vive con ${num(m, 0)} euro l'anno`, v: (m) => `${DECIMI[k].chi}: metà delle persone vive con meno di ${num(m, 0)} euro` };
export const NOMI_QUOTE = Q, NOMI_MULTI = M, sottoDecimi = (k) => dn(k).sotto;

// ---------------------------------------------------------------- arnesi del caso

const scegli = (rnd, a) => a[Math.floor(rnd() * a.length)];
function mescola(rnd, a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
const fonteTesto = (f, resto) => `Fonte: ${f.ente} (${f.codice})${resto ? `, ${resto}` : ''}`;
const serieDa = (s) => `serie disponibile dal ${TEMPO[s].punti[0][0]} al ${TEMPO[s].punti.at(-1)[0]}`;
const valore = (s) => { const m = new Map(TEMPO[s].punti); return (y) => m.get(y); };
const rotture = (s, da = 0) => { const r = TEMPO[s].rotture.filter((y) => y > Math.max(da, TEMPO[s].punti[0][0])); return r.length ? ` L'ente segnala cambi di metodo nel ${r.join(', ')}: i confronti lunghi vanno presi con un po' di margine.` : ''; };

// ---------------------------------------------------------------- confronti fra Paesi (barre)

const base = (v, lv) => taglio(v[3][1], v[0][1], lv === 3 ? 0.8 : 0.28);

/** Quattro posti con valori vicini: per l'asse tagliato e per i numeri spariti. */
function vicini(rnd, lv) {
  const k = scegli(rnd, ['c_vita', 'c_ore', 'c_internet', 'c_auto', 'c_madri', 'c_casa']);
  const voci = CONFRONTI[k].voci;
  const max = { c_vita: 1.11, c_ore: 1.2, c_internet: 1.14, c_auto: 1.22, c_madri: 1.2, c_casa: 1.2 }[k];
  for (let n = 0; n < 400; n++) {
    const s = mescola(rnd, voci).slice(0, 4).sort((a, b) => b[1] - a[1]);
    const r = s[0][1] / s[3][1];
    if (r < (lv === 3 ? 1.03 : 1.05) || r > max) continue;
    if (s[0][1] - s[1][1] > (s[0][1] - s[3][1]) * 0.75) continue;
    const m = base(s, lv);
    if ((s[0][1] - m) / (s[3][1] - m) < (lv === 3 ? 1.7 : 2.6)) continue; // il trucco si deve vedere
    return { k, voci: s };
  }
  throw new Error('nessun confronto vicino');
}

/** Da dove far partire l'asse tagliato: un numero tondo, così la barra bassa resta un moncone. */
function taglio(min, max, quota) {
  const d = max - min, base = min - d * quota;
  const p = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 25, 50, 100].filter((x) => x <= d * Math.max(0.5, quota)).pop() || 0.1;
  return Math.round(Math.floor(base / p) * p * 100) / 100;
}

function asse(rnd, lv, trucco = 'asse') {
  const { k, voci } = vicini(rnd, lv), w = C[k], a = voci[0], b = voci[3];
  const falso = scegli(rnd, w.falsi)(a[0], b[0]), m0 = base(voci, lv);
  return { tipo: 'barre', trucco, serie: k, voci, evidenza: [0, 3], un: w.un, cifre: w.cifre, min0: m0,
    titolo: falso, vero: `${w.tema}: ${a[0]} ${num(a[1], w.cifre)}${w.un}, ${b[0]} ${num(b[1], w.cifre)}`,
    sotto: trucco === 'unita' ? `${w.tema}, confronto fra quattro Paesi` : w.sotto, sottoVero: w.sotto, fonte: CONFRONTI[k].fonte, piede: fonteTesto(CONFRONTI[k].fonte, CONFRONTI[k].anno),
    spiega: `Fra ${a[0]} e ${b[0]} la differenza vera è del ${num(100 * (a[1] / b[1] - 1), 0)}%. Nel disegno una barra era ${volte(a[1] - m0, b[1] - m0)} volte l'altra.` };
}

function spezzata(rnd) {
  const pronte = [];
  for (const k of ['c_notti', 'c_treni', 'c_aerei', 'c_formaggio', 'c_rifiuti', 'r_notti']) {
    const v = CONFRONTI[k].voci;
    for (let i = 0; i < 4; i++) { const bassi = v.filter((x) => v[i][1] / x[1] >= 4 && v[i][1] / x[1] <= 9); if (bassi.length >= 3) pronte.push([k, v[i], bassi]); }
  }
  const [k, alto, bassi] = scegli(rnd, pronte), w = C[k];
  const b = mescola(rnd, bassi).slice(0, 3).sort((x, y) => y[1] - x[1]);
  const passo = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find((p) => b[0][1] / p <= 3);
  const sotto = Math.ceil(b[0][1] / passo) * passo, sopra = Math.floor(alto[1] / passo - 0.4) * passo;
  return { tipo: 'barre', trucco: 'spezzata', serie: k, voci: [alto, ...b], evidenza: [0, 1], un: w.un, cifre: w.cifre, rottura: { sotto, sopra, passo, cima: sopra + passo * 2 },
    titolo: scegli(rnd, [`${w.tema}: ${b[0][0]} a un passo da ${alto[0]}`, `${w.tema}: fra ${alto[0]} e ${b[0][0]} è quasi testa a testa`]), vero: `${w.tema}: ${alto[0]} fa ${volte(alto[1], b[0][1])} volte ${b[0][0]}`,
    sotto: w.sotto, sottoVero: w.sotto, fonte: CONFRONTI[k].fonte, piede: fonteTesto(CONFRONTI[k].fonte, CONFRONTI[k].anno),
    spiega: `La scala saltava da ${num(sotto)} a ${num(sopra)}. Con i numeri tutti in fila: ${alto[0]} ${num(alto[1], w.cifre)}${w.un}, ${b[0][0]} ${num(b[0][1], w.cifre)}.` };
}

function assoluti(rnd) {
  const k = scegli(rnd, ['c_notti', 'c_treni', 'c_aerei', 'c_formaggio', 'c_rifiuti', 'r_notti']), w = C[k];
  const voci = CONFRONTI[k].voci.map((v) => [...v, v[1] * w.testa.f / v[2]]);
  for (let n = 0; n < 500; n++) {
    const s = mescola(rnd, voci).slice(0, 4).sort((a, b) => b[1] - a[1]);
    const primo = s.reduce((m, x) => (x[3] > m[3] ? x : m));
    if (primo === s[0] || primo[3] / s[0][3] < (k === 'c_rifiuti' ? 1.2 : k === 'c_treni' ? 1.18 : 1.6) || s[0][1] / primo[1] < 1.8 || s[0][1] / s[3][1] > 40) continue;
    return { tipo: 'barre', trucco: 'assoluti', serie: k, voci: s, evidenza: [0, s.indexOf(primo)], un: w.un, cifre: w.cifre, testa: w.testa, titolo: w.gente(s[0][0]),
      vero: `A testa il primato è un altro: ${primo[0]}, ${num(primo[3], w.testa.cifre)}${w.testa.un}`, sotto: w.sotto, sottoVero: w.testa.sotto, fonte: CONFRONTI[k].fonte, piede: fonteTesto(CONFRONTI[k].fonte, CONFRONTI[k].anno),
      spiega: `Diviso per gli abitanti: ${s[0][0]} ${num(s[0][3], w.testa.cifre)}${w.testa.un}, ${primo[0]} ${num(primo[3], w.testa.cifre)}. La popolazione è quella di Eurostat al 1° gennaio ${CONFRONTI[k].anno}.` };
  }
  throw new Error(`assoluti: ${k}`);
}

function pittogramma(rnd, onesto = false) {
  const k = scegli(rnd, ['c_notti', 'c_treni', 'c_aerei', 'c_formaggio', 'c_rifiuti', 'r_notti']), w = C[k], v = CONFRONTI[k].voci;
  const coppie = [];
  for (const a of v) for (const b of v) { const r = a[1] / b[1]; if (r >= 1.9 && r <= 3.2 && a[1] / w.per <= 12 && b[1] / w.per >= 1.5) coppie.push([a, b]); }
  const [a, b] = scegli(rnd, coppie), r = a[1] / b[1];
  const base = { tipo: 'pitto', serie: k, voci: [a, b], icona: w.icona, per: w.per, perNome: w.perNome, un: w.un, cifre: w.cifre, sotto: w.sotto, sottoVero: w.sotto, fonte: CONFRONTI[k].fonte, piede: fonteTesto(CONFRONTI[k].fonte, CONFRONTI[k].anno) };
  if (onesto) { const t = `${w.tema}: ${a[0]} fa ${volte(a[1], b[1])} volte ${b[0]}`; return { ...base, trucco: null, titolo: t, vero: t, spiega: `Ogni disegno vale ${w.perNome}: basta contarli. ${a[0]} ${num(a[1], w.cifre)}${w.un}, ${b[0]} ${num(b[1], w.cifre)}.` }; }
  return { ...base, trucco: 'pittogramma', titolo: scegli(rnd, [`${w.tema}: ${a[0]} gigante, ${b[0]} quasi scompare`, `${w.tema}: ${a[0]} schiaccia ${b[0]}`]), vero: `${w.tema}: ${a[0]} fa ${volte(a[1], b[1])} volte ${b[0]}`,
    spiega: `${a[0]} ${num(a[1], w.cifre)}${w.un}, ${b[0]} ${num(b[1], w.cifre)}: ${volte(a[1], b[1])} volte. Il disegno però occupava ${num(r * r, 0)} volte lo spazio.` };
}

// ---------------------------------------------------------------- serie nel tempo

/** Quattro anni a distanza (quasi) uguale, dal primo all'ultimo della serie. */
export function anniSpaziati(s, quanti = 4) {
  const p = TEMPO[s].punti, a = p[0][0], z = p.at(-1)[0];
  return Array.from({ length: quanti }, (_, i) => { const y = a + (z - a) * i / (quanti - 1); return p.reduce((m, x) => (Math.abs(x[0] - y) < Math.abs(m[0] - y) ? x : m)); });
}
export const MONOTONE = ['discarica', 'riciclo', 'rinnovabili', 'elettricita', 'auto', 'laurea', 'abbandoni', 'internet', 'banca', 'bio', 'nati', 'emissioni']
  .filter((s) => { const v = anniSpaziati(s).map((x) => x[1]); return v.every((x, i) => !i || x > v[i - 1] * 1.02) || v.every((x, i) => !i || x < v[i - 1] * 0.98); });

function ordine(rnd, onesto = false) {
  const s = scegli(rnd, MONOTONE), w = T[s], p = anniSpaziati(s), su = p.at(-1)[1] > p[0][1];
  const base = { tipo: 'barre', tempo: true, serie: s, voci: p.map(([y, v]) => [String(y), v]), evidenza: [0, 1, 2, 3], un: w.un, cifre: w.cifre, sotto: w.sotto, sottoVero: w.sotto, fonte: TEMPO[s].fonte, piede: fonteTesto(TEMPO[s].fonte, serieDa(s)) };
  const vero = su ? w.su : w.giu, dati = `${w.nome}: ${num(p[0][1], w.cifre)}${w.un} nel ${p[0][0]}, ${num(p[3][1], w.cifre)}${w.un} nel ${p[3][0]}.${rotture(s)}`;
  if (onesto) return { ...base, trucco: null, titolo: vero, vero, spiega: `${dati} Gli anni sono in fila e l'asse parte da zero.` };
  // rimescolati: al contrario, oppure (più difficile da vedere) con i due di mezzo scambiati
  const fila = rnd() < 0.5 ? [3, 2, 1, 0] : [3, 1, 2, 0];
  return { ...base, trucco: 'ordine', fila, titolo: su ? w.giu : w.su, vero, spiega: dati };
}

function anni(rnd, lv, gia) {
  const pos = FINESTRE.filter((f) => f.lv <= lv && f.lv >= (lv === 3 ? 2 : 1) && !gia.has(f.s)), f = scegli(rnd, pos.length ? pos : FINESTRE), w = T[f.s], v = valore(f.s);
  return { tipo: 'linea', trucco: 'anni', serie: f.s, punti: TEMPO[f.s].punti, da: f.da, a: f.a, un: w.un, cifre: w.cifre, titolo: f.falso, vero: f.vero(v), sotto: w.sotto, sottoVero: w.sotto,
    fonte: TEMPO[f.s].fonte, piede: fonteTesto(TEMPO[f.s].fonte, serieDa(f.s)), spiega: `${f.nota} Il grafico mostrava solo ${f.a - f.da + 1} anni su ${TEMPO[f.s].punti.at(-1)[0] - TEMPO[f.s].punti[0][0] + 1}.${rotture(f.s)}` };
}

function linea(rnd) {
  const f = scegli(rnd, LINEE_VERE), w = T[f.s], p = TEMPO[f.s].punti;
  return { tipo: 'linea', trucco: null, serie: f.s, punti: p, da: p[0][0], a: p.at(-1)[0], un: w.un, cifre: w.cifre, titolo: f.t, vero: f.t, sotto: w.sotto, sottoVero: w.sotto, fonte: TEMPO[f.s].fonte,
    piede: fonteTesto(TEMPO[f.s].fonte, serieDa(f.s)), spiega: `La serie c'è tutta, dal ${p[0][0]} (${num(p[0][1], w.cifre)}${w.un}) al ${p.at(-1)[0]} (${num(p.at(-1)[1], w.cifre)}${w.un}), e l'asse parte da zero.${rotture(f.s)}` };
}

/** Più serie sugli stessi anni, portate a 100 nel primo anno comune. */
export function indici(serie) {
  const m = serie.map((s) => new Map(TEMPO[s].punti)), anni_ = [...m[0].keys()].filter((y) => m.every((x) => x.has(y)));
  return { anni: anni_, vere: m.map((x) => anni_.map((y) => x.get(y))), indici: m.map((x) => anni_.map((y) => 100 * x.get(y) / x.get(anni_[0]))) };
}
export const LENTE = ['auto', 'vita', 'eta', 'madri', 'formaggio'], VELOCI = ['internet', 'bio', 'riciclo', 'rinnovabili', 'laurea', 'elettricita', 'banca'];

function doppio(rnd) {
  const a = scegli(rnd, LENTE), b = scegli(rnd, VELOCI), x = indici([a, b]), fa = x.indici[0].at(-1), fb = x.indici[1].at(-1), da = x.anni[0], z = x.anni.at(-1);
  return { tipo: 'coppia', trucco: 'doppio', serie: a, altre: [b], ...x, nomi: [T[a].nome, T[b].nome], un: [T[a].un, T[b].un], cifre: [T[a].cifre, T[b].cifre],
    titolo: scegli(rnd, [`${T[a].nome} e ${T[b].nome.toLowerCase()}: crescita fotocopia`, `${T[a].nome} e ${T[b].nome.toLowerCase()} vanno di pari passo`]),
    vero: `Da 100 a ${num(fb, 0)} contro da 100 a ${num(fa, 0)}: passi molto diversi`, sotto: `${T[a].nome} (scala a sinistra) e ${T[b].nome.toLowerCase()} (scala a destra), Italia`, sottoVero: `Italia, indice: ${da} = 100`,
    fonte: TEMPO[a].fonte, fonte2: TEMPO[b].fonte, piede: `Fonte: Eurostat (${TEMPO[a].fonte.codice}, ${TEMPO[b].fonte.codice}), anni comuni alle due serie: ${da}-${z}`,
    spiega: `${T[a].nome}: da ${num(x.vere[0][0], 1)}${T[a].un} a ${num(x.vere[0].at(-1), 1)}${T[a].un}. ${T[b].nome}: da ${num(x.vere[1][0], 1)}${T[b].un} a ${num(x.vere[1].at(-1), 1)}${T[b].un}. Ognuna aveva la sua scala, tagliata su misura.` };
}

const GEMELLE = ['riciclo', 'bio', 'internet', 'rinnovabili', 'elettricita'];
/** Le terne che crescono allo stesso modo; rinnovabili ed elettricità verde mai insieme, perché lì il legame c'è. */
export const TERNE = (() => {
  const t = [], lega = (a, b) => ['rinnovabili', 'elettricita'].includes(a) && ['rinnovabili', 'elettricita'].includes(b);
  for (const a of GEMELLE) for (const b of GEMELLE) for (const c of GEMELLE) {
    if (new Set([a, b, c]).size < 3 || lega(a, b) || lega(a, c) || lega(b, c)) continue;
    const f = indici([a, b, c]).indici.map((x) => x.at(-1));
    if (Math.max(...f) / Math.min(...f) <= 1.35) t.push([a, b, c]);
  }
  return t;
})();

// coppie oneste: due serie che crescono davvero negli stessi anni, diverse da quelle usate per la coincidenza
const COPPIE_VERE = [['auto', 'formaggio'], ['laurea', 'auto'], ['formaggio', 'laurea'], ['banca', 'laurea']];

function causa(rnd, onesto = false) {
  const t = onesto ? scegli(rnd, COPPIE_VERE) : scegli(rnd, TERNE), [a, b, c] = t, x = indici(t), da = x.anni[0], z = x.anni.at(-1);
  const neutro = `${T[a].nome} e ${T[b].nome.toLowerCase()}: crescono negli stessi anni`;
  const base = { tipo: 'coppia', serie: a, altre: onesto ? [b] : [b, c], anni: x.anni, vere: x.vere, indici: x.indici, nomi: t.map((s) => T[s].nome), un: t.map((s) => T[s].un), cifre: t.map((s) => T[s].cifre),
    sotto: `Italia, indice: ${da} = 100`, sottoVero: `Italia, indice: ${da} = 100`, fonte: TEMPO[a].fonte, fonte2: TEMPO[b].fonte, piede: `Fonte: Eurostat (${TEMPO[a].fonte.codice}, ${TEMPO[b].fonte.codice}), anni ${da}-${z}` };
  if (onesto) return { ...base, trucco: null, titolo: neutro, vero: neutro, spiega: 'Il titolo dice solo quello che si vede: due linee che salgono negli stessi anni, sulla stessa scala. Non dice che una spinge l\'altra.' };
  return { ...base, trucco: 'causa', fonte3: TEMPO[c].fonte, titolo: scegli(rnd, [`Più ${T[a].piu}, perciò più ${T[b].piu}`, `Più ${T[b].piu}? Merito di: ${T[a].piu}`]), vero: `Crescono insieme. Ma è cresciuta anche un'altra cosa: ${T[c].piu}`,
    spiega: `Anche «${T[c].nome}» fa la stessa curva. Nessuna delle tre è la prova che una spinge l'altra: i dati dicono solo che sono cresciute negli stessi anni.` };
}

// ---------------------------------------------------------------- torte, risposte multiple, redditi

function torta(rnd, trucco) {
  const k = scegli(rnd, Object.keys(Q)), q = Q[k], voci = QUOTE[k].voci, base = { tipo: 'torta', trucco, serie: k, voci, un: '%', cifre: 1, sotto: q.sotto, sottoVero: q.sotto, fonte: QUOTE[k].fonte, piede: fonteTesto(QUOTE[k].fonte, QUOTE[k].anno) };
  if (!trucco) return { ...base, titolo: q.vero, vero: q.vero, spiega: `Le fette sommate fanno 100 e la torta è piatta: ogni angolo è proporzionale al suo numero.` };
  const [x, y] = scegli(rnd, q.coppie), vx = voci[x][1], vy = voci[y][1];
  return { ...base, davanti: x, titolo: scegli(rnd, [`${q.tema}: ${q.art[x]} come ${q.art[y]}`, `${q.tema}: ${q.art[x]} in primo piano`]), vero: `${q.tema}: ${q.art[y]} ${num(vy)}%, ${q.art[x]} ${num(vx)}%`,
    spiega: `«${voci[y][0]}» è ${volte(vy, vx)} volte «${voci[x][0]}». La prospettiva metteva davanti la fetta più piccola e le regalava anche il bordo.` };
}

function cento(rnd) {
  const k = scegli(rnd, Object.keys(M)), voci = MULTI[k].voci, tot = voci.reduce((t, v) => t + v[1], 0);
  return { tipo: 'torta', trucco: 'cento', serie: k, voci, un: '%', cifre: 1, titolo: scegli(rnd, M[k].falsi), vero: `${voci[0][0]} ${num(voci[0][1])}%, ${voci[1][0].toLowerCase()} ${num(voci[1][1])}%: si può dire sì a tutto`,
    sotto: M[k].sotto, sottoVero: M[k].sotto, fonte: MULTI[k].fonte, piede: fonteTesto(MULTI[k].fonte, MULTI[k].anno), somma: tot,
    spiega: `Le percentuali sommate fanno ${num(tot, 0)}. Ognuno poteva dare più risposte: ogni voce va misurata da sola, da 0 a 100.` };
}

function decimi(rnd, trucco) {
  const k = scegli(rnd, Object.keys(DECIMI)), d = DECIMI[k], w = dn(k), v = w.v(d.mediana), sopra = d.gruppi.filter((g) => g > d.media).length;
  return { tipo: 'decimi', trucco, serie: k, gruppi: d.gruppi, media: d.media, mediana: d.mediana, un: ' €', cifre: 0, titolo: trucco ? w.f(d.media) : v, vero: v, sotto: w.sotto, sottoVero: w.sotto, fonte: d.fonte, piede: fonteTesto(d.fonte, `indagine ${d.anno}`),
    spiega: trucco ? `Sopra la media ci sono solo ${sopra} gruppi su 10: i più ricchi la tirano su. A metà della fila c'è la mediana, ${num(d.mediana, 0)} euro.` : `La linea è la mediana, ${num(d.mediana, 0)} euro: metà sta sotto e metà sopra. È il numero giusto per dire chi sta nel mezzo.` };
}

/** Barre oneste: una differenza grande davvero, con l'asse da zero. */
function barre(rnd) {
  if (rnd() < 0.5) { // totali, con un titolo che parla di totali
    const k = scegli(rnd, ['c_notti', 'c_treni', 'c_aerei', 'c_formaggio', 'c_rifiuti', 'r_notti']), w = C[k], v = CONFRONTI[k].voci;
    const s = [v[0], ...mescola(rnd, v.slice(1, 9)).slice(0, 3)].sort((a, b) => b[1] - a[1]), t = w.record(s[0][0]);
    return { tipo: 'barre', trucco: null, serie: k, voci: s, evidenza: [0], un: w.un, cifre: w.cifre, titolo: t, vero: t, sotto: w.sotto, sottoVero: w.sotto, fonte: CONFRONTI[k].fonte, piede: fonteTesto(CONFRONTI[k].fonte, CONFRONTI[k].anno),
      spiega: `Il titolo parla del totale e il grafico mostra il totale, con l'asse da zero: ${s[0][0]} ${num(s[0][1], w.cifre)}${w.un}, ${s[1][0]} ${num(s[1][1], w.cifre)}.` };
  }
  const k = scegli(rnd, ['c_laurea', 'c_rinnovabili', 'c_bio']), w = C[k], v = CONFRONTI[k].voci;
  for (let n = 0; n < 500; n++) {
    const s = mescola(rnd, v).slice(0, 4).sort((a, b) => b[1] - a[1]), r = s[0][1] / s[3][1];
    if (r < 2 || r > 2.3) continue;
    const t = w.forte(s[0][0], s[3][0]);
    return { tipo: 'barre', trucco: null, serie: k, voci: s, evidenza: [0, 3], un: w.un, cifre: w.cifre, titolo: t, vero: t, sotto: w.sotto, sottoVero: w.sotto, fonte: CONFRONTI[k].fonte, piede: fonteTesto(CONFRONTI[k].fonte, CONFRONTI[k].anno),
      spiega: `È proprio così: ${s[0][0]} ${num(s[0][1], w.cifre)}%, ${s[3][0]} ${num(s[3][1], w.cifre)}%. L'asse parte da zero e le altezze sono giuste.` };
  }
  throw new Error(`barre: ${k}`);
}

const FABBRICA = {
  asse: (r, lv) => asse(r, lv), unita: (r, lv) => asse(r, lv, 'unita'), spezzata, assoluti, pittogramma: (r) => pittogramma(r), ordine: (r) => ordine(r), anni, torta3d: (r) => torta(r, 'torta3d'), cento,
  media: (r) => decimi(r, 'media'), doppio, causa: (r) => causa(r),
};
const ONESTI = { barre, colonne: (r) => ordine(r, true), linea, torta: (r) => torta(r, null), pitto: (r) => pittogramma(r, true), mediana: (r) => decimi(r, null), coppia: (r) => causa(r, true) };
export const TIPI_ONESTI = Object.keys(ONESTI);

/** Un grafico con quel trucco (o onesto, di quel genere) che non usa una serie già vista nella partita. */
export function costruisci(rnd, { trucco = null, onesto = 'barre', livello = 1, gia = new Set() }) {
  let g = null;
  for (let n = 0; n < 60; n++) {
    g = trucco ? FABBRICA[trucco](rnd, livello, gia) : ONESTI[onesto](rnd);
    if (!gia.has(g.serie) && !(g.altre || []).some((s) => gia.has(s))) break;
  }
  return { ...g, livello };
}

// ---------------------------------------------------------------- le zone da toccare

/** Le parti del grafico che si possono toccare. */
export function zone(g) {
  const z = ['titolo', 'unita'];
  if (['barre', 'linea', 'decimi', 'coppia'].includes(g.tipo)) z.push('y');
  if (g.trucco === 'doppio') z.push('y2');
  z.push('segni');
  if (g.tipo === 'decimi') z.push('linea');
  if (g.tipo !== 'torta') z.push('x');
  return [...z, 'fonte'];
}

/** Quello che è vero di una parte del grafico che non è il trucco: lo dice il Polpo dopo un tocco sbagliato. */
export function verita(g, z) {
  if (z === 'fonte') return 'La fonte c\'è, con l\'anno: qui è tutto in regola.';
  if (z === 'unita') return 'Dice che cosa si misura e come: qui è in regola.';
  if (z === 'linea') return 'È la mediana: divide la fila in due metà uguali. Va bene così.';
  if (z === 'y') return g.tipo === 'coppia' ? 'Una sola scala per tutte e due le linee, da zero: è in regola.' : 'L\'asse parte da zero e i numeri salgono tutti in fila: è in regola.';
  if (z === 'x') return g.tipo === 'linea' ? 'Gli anni sono in ordine e c\'è tutta la serie: è in regola.' : g.tipo === 'coppia' ? 'Gli anni sono in ordine, gli stessi per tutte le linee: è in regola.' : g.tipo === 'decimi' ? 'Dieci gruppi uguali, in ordine: è in regola.' : g.tempo ? 'Gli anni sono in ordine: è in regola.' : 'I nomi sono al loro posto: qui è in regola.';
  if (z === 'segni') return { barre: 'Le barre sono alte quanto dice l\'asse: sono in regola.', linea: 'La linea segue i numeri: è in regola.', torta: 'La torta è piatta e le fette fanno 100: è in regola.', pitto: 'I disegni sono tutti uguali, basta contarli: è in regola.', decimi: 'Le barre sono alte quanto dice l\'asse: sono in regola.', coppia: 'Le linee seguono i numeri: sono in regola.' }[g.tipo];
  return 'Il titolo da solo non basta: cerca il segno nel disegno, se c\'è.';
}

// ---------------------------------------------------------------- «I dati del gioco»: l'elenco di tutte le serie

/** Una riga per serie: genere, che cosa misura, anni, valori, fonte. */
export function elencoSerie() {
  const r = [];
  for (const [k, s] of Object.entries(TEMPO)) { const w = T[k], p = s.punti; r.push({ genere: 'Serie nel tempo', nome: w.nome, misura: w.sotto, anni: `${p[0][0]}-${p.at(-1)[0]}`, valori: `${num(p[0][1], w.cifre)} → ${num(p.at(-1)[1], w.cifre)}${w.un}`, fonte: s.fonte, rotture: s.rotture }); }
  for (const [k, s] of Object.entries(CONFRONTI)) { const w = C[k], v = s.voci; r.push({ genere: k.startsWith('r_') ? 'Regioni italiane' : 'Paesi europei', nome: w.tema, misura: w.sotto, anni: String(s.anno), valori: `${v[0][0]} ${num(v[0][1], w.cifre)} … ${v.at(-1)[0]} ${num(v.at(-1)[1], w.cifre)}${w.un}`, fonte: s.fonte, rotture: [] }); }
  for (const [k, s] of Object.entries(QUOTE)) r.push({ genere: 'Parti di un totale', nome: Q[k].tema, misura: Q[k].sotto, anni: String(s.anno), valori: s.voci.map((v) => `${v[0]} ${num(v[1])}%`).join(', '), fonte: s.fonte, rotture: [] });
  for (const [k, s] of Object.entries(MULTI)) r.push({ genere: 'Più risposte possibili', nome: s.voci.map((v) => v[0]).slice(0, 2).join(', ') + '…', misura: M[k].sotto, anni: String(s.anno), valori: s.voci.map((v) => `${v[0]} ${num(v[1])}%`).join(', '), fonte: s.fonte, rotture: [] });
  for (const [k, s] of Object.entries(DECIMI)) r.push({ genere: 'Dieci gruppi', nome: k === 'd_ricchezza' ? 'Patrimonio delle famiglie italiane' : k === 'd_redditi' ? 'Reddito delle famiglie italiane' : `Reddito a persona, ${s.chi}`, misura: dn(k).sotto, anni: String(s.anno), valori: `media ${num(s.media, 0)} €, mediana ${num(s.mediana, 0)} €`, fonte: s.fonte, rotture: [] });
  return r;
}
