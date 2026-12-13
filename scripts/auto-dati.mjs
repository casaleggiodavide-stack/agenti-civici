// Prepara i dati di «Bollo, RC e revisione dell'auto»:
//   auto/src/dati/regioni.js  le tariffe del bollo e le regole regionali, Regione per Regione
//   auto/dati/fonti.json      le fonti delle norme e delle tariffe, con cosa è stato controllato e i robots.txt
//
// Uso: node scripts/auto-dati.mjs
//
// Ingresso: ~/dati-civici/auto/regioni.json, scritto a mano leggendo i tariffari 2026 pubblicati da ACI
// (aci.gov.it, nessun robots.txt) e dalle Regioni dove il robots.txt lo consente (Toscana, Piemonte,
// Veneto, Molise), con User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta e almeno
// un secondo di pausa (10 secondi sul sito del Veneto). Copie dei file letti in ~/dati-civici/auto/regioni/.
// Le norme nazionali si rileggono con ~/dati-civici/auto/leggi.py (Normattiva, testo vigente a una data);
// copie in ~/dati-civici/auto/norme/, documenti IVASS in ~/dati-civici/auto/ivass/.
//
// Calabria, Liguria e Marche: il sito della Regione vieta i programmi (Calabria, Liguria) o li blocca
// (Marche) e ACI non pubblica il loro tariffario: lo strumento usa la tariffa base e scrive «da verificare».
//
// Quando cambia una tariffa: aggiornare regioni.json e la tabella REGOLE qui sotto, rilanciare questo
// script e i test (node --test auto/test/*.test.js). Ogni gennaio: nuovi tariffari ACI dell'anno.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const QUI = dirname(fileURLToPath(import.meta.url));
const REPO = join(QUI, '..');
const INGRESSO = join(homedir(), 'dati-civici', 'auto', 'regioni.json');
const grezzo = JSON.parse(readFileSync(INGRESSO, 'utf8'));

const BASE = { 0: [3.0, 4.5], 1: [2.9, 4.35], 2: [2.8, 4.2], 3: [2.7, 4.05], 4: [2.58, 3.87], 5: [2.58, 3.87], 6: [2.58, 3.87] };

/**
 * Regole regionali in forma di dati, ricavate dai testi di regioni.json (campi elettriche, storiche, altro).
 * elettriche: anni di esenzione dalla prima immatricolazione (null = per sempre); poi un quarto (L. 449/1997, art. 17, c. 5).
 * soloGasEsente: auto solo a GPL o metano esenti (altrove pagano un quarto).
 * storiche20: auto di 20-29 anni con certificato di rilevanza storica annotato: 'esente' o percentuale di riduzione.
 * circolazione: tassa forfettaria annua delle ultratrentennali che circolano (euro), se letta.
 * minimo: importo minimo del bollo (euro), se letto. domiciliazione: sconto in % per il pagamento con addebito.
 * speciale: Regione a statuto speciale o Provincia autonoma (per l'esenzione 2027 serve un accordo con lo Stato).
 */
const REGOLE = {
  abruzzo: { nome: 'Abruzzo', chiave: 'Abruzzo', elettriche: 5, storiche20: 50, circolazione: 31.24, minimo: 23.12 },
  basilicata: { nome: 'Basilicata', chiave: 'Basilicata', elettriche: 5, storiche20: 50, circolazione: 25.82, minimo: 19.11 },
  calabria: { nome: 'Calabria', chiave: 'Calabria', elettriche: 5, storiche20: 50 },
  campania: { nome: 'Campania', chiave: 'Campania', elettriche: 5, storiche20: 50, circolazione: 31.24, minimo: 23.12, domiciliazione: 10 },
  emilia_romagna: { nome: 'Emilia-Romagna', chiave: 'Emilia-Romagna', elettriche: 5, storiche20: 'esente', circolazione: 28.40 },
  friuli: { nome: 'Friuli Venezia Giulia', chiave: 'Friuli Venezia Giulia', elettriche: 5, storiche20: 50, circolazione: 25.82, minimo: 19.11, speciale: true },
  lazio: { nome: 'Lazio', chiave: 'Lazio', elettriche: 5, storiche20: 50, circolazione: 28.40, minimo: 21.02, domiciliazione: 10 },
  liguria: { nome: 'Liguria', chiave: 'Liguria', elettriche: 5, storiche20: 50 },
  lombardia: { nome: 'Lombardia', chiave: 'Lombardia', elettriche: null, soloGasEsente: true, storiche20: 'esente', circolazione: 30, minimo: 20, domiciliazione: 15 },
  marche: { nome: 'Marche', chiave: 'Marche', elettriche: 5, storiche20: 50 },
  molise: { nome: 'Molise', chiave: 'Molise', elettriche: 5, storiche20: 50 },
  piemonte: { nome: 'Piemonte', chiave: 'Piemonte', elettriche: null, soloGasEsente: true, storiche20: 50, domiciliazione: 5 },
  puglia: { nome: 'Puglia', chiave: 'Puglia', elettriche: 5, storiche20: 50, circolazione: 30, minimo: 19.11 },
  sardegna: { nome: 'Sardegna', chiave: 'Sardegna', elettriche: 5, storiche20: 50, circolazione: 25.82, minimo: 19.11, speciale: true },
  sicilia: { nome: 'Sicilia', chiave: 'Sicilia', elettriche: 5, storiche20: 50, circolazione: 25.82, speciale: true },
  toscana: { nome: 'Toscana', chiave: 'Toscana', elettriche: 5, storiche20: 50, circolazione: 29.82, minimo: 23.12 },
  umbria: { nome: 'Umbria', chiave: 'Umbria', elettriche: 5, storiche20: 50, circolazione: 25.82, minimo: 19.11 },
  valle_aosta: { nome: 'Valle d\'Aosta', chiave: 'Valle d\'Aosta', elettriche: 5, elettricheDal2019: 8, storiche20: 50, circolazione: 25.82, speciale: true },
  veneto: { nome: 'Veneto', chiave: 'Veneto', elettriche: 5, storiche20: 75 },
  trento: { nome: 'Provincia autonoma di Trento', chiave: 'Provincia autonoma di Trento', elettriche: 5, storiche20: 'esente', circolazione: 25.82, minimo: 19.11, speciale: true },
  bolzano: { nome: 'Provincia autonoma di Bolzano', chiave: 'Provincia autonoma di Bolzano', elettriche: 5, storiche20: 50, circolazione: 25.82, speciale: true },
};

const breve = (t) => (t ? String(t).replace(/\s+/g, ' ').trim() : null);
const territori = {};
for (const [id, r] of Object.entries(REGOLE)) {
  const g = grezzo.regioni[r.chiave];
  if (!g) throw new Error(`Manca ${r.chiave} in regioni.json`);
  const verificato = g.stato === 'verificato';
  const t = {
    nome: r.nome,
    stato: verificato ? 'verificato' : 'da_verificare',
    tariffe: verificato ? g.tariffe : null,
    fasce: id === 'piemonte' ? g.tariffe_per_fascia : null,
    elettriche: r.elettriche,
    ...(r.elettricheDal2019 ? { elettricheDal2019: r.elettricheDal2019 } : {}),
    soloGasEsente: !!r.soloGasEsente,
    storiche20: r.storiche20,
    circolazione: r.circolazione ?? null,
    minimo: r.minimo ?? null,
    domiciliazione: r.domiciliazione ?? null,
    speciale: !!r.speciale,
    note: { elettriche: breve(g.elettriche), ibride: breve(g.ibride), storiche: breve(g.storiche), altro: breve(g.altro) },
    fonte: verificato ? g.fonte : null,
    fonteTitolo: verificato ? breve(g.fonte_titolo) : null,
    norma: breve(g.norma),
  };
  if (id === 'piemonte' && t.fasce) delete t.fasce.nota;
  if (verificato && !t.tariffe && !t.fasce) throw new Error(`${id}: verificato senza tariffe`);
  territori[id] = t;
}

const datiJs = `// Tariffe del bollo auto e regole regionali per «Bollo, RC e revisione dell'auto».
// File generato da scripts/auto-dati.mjs da ~/dati-civici/auto/regioni.json: non modificarlo a mano.
// Tariffe in euro per kW per le autovetture a uso privato: [fino a 100 kW, per ogni kW oltre 100].

export const LETTO_IL = ${JSON.stringify(grezzo.letto_il)};
export const BASE = ${JSON.stringify(BASE)};
export default ${JSON.stringify(territori, null, 1)};
`;
writeFileSync(join(REPO, 'auto', 'src', 'dati', 'regioni.js'), datiJs);

// ---------- fonti.json ----------
const { FONTI, VERIFICATO } = await import('../auto/src/regole.js');

/** Cosa è stato controllato su ogni fonte, il 13/12/2026. */
const CONTROLLATO = {
  dpr39_20: 'Testo unico (atto esportato da Normattiva, vigente al 13/12/2026), art. 20: autoveicoli, motocicli e ciclomotori nuovi a motore elettrico esenti per cinque anni dalla data del collaudo.',
  l449_17: 'Art. 17, comma 5: tassa ridotta a un quarto per le auto solo a GPL o metano e per le elettriche dopo i cinque anni di esenzione.',
  l449_8: 'Art. 8, comma 7: bollo non dovuto per i veicoli dei commi 1 e 3 (persone con disabilità; benzina o ibrido fino a 2.000 cc, diesel o ibrido fino a 2.800 cc, elettrico fino a 150 kW).',
  l296_321: 'Comma 321 letto sul testo vigente: dai pagamenti successivi al 1° gennaio 2007 la tabella del DM 27/12/1997 è sostituita dalla Tabella 2 della legge. La Tabella 2 non è nel testo esportato: valori riscontrati sui tariffari 2026 di Friuli Venezia Giulia e Sardegna (tassa gestita dall\'Agenzia delle Entrate) e di Basilicata, Puglia, Sicilia, Umbria, Valle d\'Aosta e Lombardia.',
  dlgs147_20: 'Art. 20: nella tabella le parole «Euro 4 e Euro 5» diventano «Euro 4, Euro 5 e superiori» (le Euro 6 pagano come le Euro 4 e 5).',
  dlgs147_13: 'Art. 13, comma 2: dal 1° gennaio 2027 le esenzioni decise dalle Regioni non tolgono il superbollo, per il quale valgono solo le esenzioni di legge statale.',
  dlgs147_15: 'Art. 15: dal 1° gennaio 2028 paga chi è proprietario il primo giorno del periodo; per i veicoli immatricolati da allora un pagamento l\'anno nel mese di immatricolazione (il primo entro la fine del mese dopo); abrogato il DM 462/1998; per i veicoli già immatricolati al 31/12/2027 restano le scadenze di prima, salvo leggi regionali.',
  dlgs147_16: 'Art. 16: dal 1° gennaio 2027 per i contratti di noleggio a lungo termine senza conducente annotati al PRA paga l\'utilizzatore.',
  dl162_2: 'Art. 2 (testo coordinato con la legge di conversione 209/2026): esenzione per il 2027, per i pagamenti con termine ordinario dal 1° gennaio al 31 dicembre 2027, per una sola auto assicurata di una persona fisica, a benzina o gasolio anche in combinazione con altra alimentazione, fino a 80 kW; con più auto vale per quella con meno kW (a parità, il bollo più basso). Moto e ciclomotori a benzina solo se la persona non ha auto fino a 80 kW. Regioni a statuto speciale e Province autonome: previo accordo con lo Stato.',
  dl953_5: 'Art. 5, comma 31 e seguenti: soggetti obbligati, periodi fissi, perdita del possesso, fermo amministrativo (testo aggiornato dal d.lgs. 147/2026); comma 51: prescrizione con il decorso del terzo anno successivo a quello in cui doveva essere effettuato il pagamento, stesso termine per i rimborsi.',
  dm462: 'Art. 1: autovetture oltre 35 kW con periodi annuali dal 1° gennaio, 1° maggio o 1° settembre; fino a 35 kW e moto dal 1° febbraio o 1° agosto; si paga nel mese iniziale del periodo. Art. 2: auto nuove, si paga nel mese di immatricolazione (o nel mese dopo se negli ultimi dieci giorni), per più di otto mesi fino alla scadenza di aprile, agosto o dicembre (oltre 35 kW) o per più di sei mesi fino a gennaio o luglio (fino a 35 kW).',
  dl98_23: 'Art. 23, comma 21: addizionale erariale (superbollo) di 20 euro per ogni kW oltre 185 kW, dal 2012; sanzione del 30% per omesso versamento.',
  dl201_16: 'Art. 16, comma 15-ter (nota all\'art. 23 del d.l. 98/2011): superbollo ridotto al 60, 30 e 15% dopo cinque, dieci e quindici anni dalla costruzione; non dovuto dopo venti anni.',
  l342_63: 'Art. 63: esenti dal trentesimo anno dalla costruzione (salvo uso professionale), con tassa di circolazione forfettaria se circolano (comma 4); comma 1-bis (legge 145/2018, art. 1, c. 1048): riduzione del 50% per le auto di 20-29 anni con certificato di rilevanza storica annotato sulla carta di circolazione.',
  cap_134: 'Art. 134: attestazione telematica (comma 1), classe riferita al proprietario (comma 3), comma 4-bis (legge Bersani come modificata dal d.l. 124/2019, art. 55-bis): per un ulteriore veicolo, anche di diversa tipologia, della persona già assicurata o di un familiare stabilmente convivente, nuovo contratto o rinnovo, se non ci sono sinistri con responsabilità esclusiva, principale o paritaria negli ultimi cinque anni, classe non peggiore di quella dell\'ultimo attestato; comma 4-ter.2: dopo un sinistro oltre 5.000 euro con il veicolo di diversa tipologia, fino a cinque classi in più.',
  cap_170bis: 'Art. 170-bis: durata annuale, niente tacito rinnovo, preavviso di scadenza di almeno trenta giorni, garanzia operante non oltre il quindicesimo giorno dopo la scadenza fino all\'effetto della nuova polizza.',
  cap_132: 'Art. 132: obbligo a contrarre (comma 1-bis), salvo dati non corretti (1-ter, con nuovo preventivo); comma 3-bis: per le segnalazioni di violazione dell\'obbligo a contrarre, incluso il rinnovo, i termini dei reclami all\'IVASS sono dimezzati.',
  cap_136: 'Art. 136, comma 3-bis: servizio pubblico di confronto delle tariffe sul profilo individuale (Preventivass).',
  ivass58: 'Regolamento IVASS n. 58 del 10 febbraio 2026 (PDF dal sito IVASS, robots.txt consentito con 5 secondi di pausa): art. 4, classe CU 14 per prima immatricolazione o voltura; art. 5 e Tabella 1, evoluzione della classe CU per numero di sinistri con responsabilità principale; art. 6, periodo di osservazione che termina sessanta giorni prima della scadenza; art. 8, attestato valido cinque anni e dichiarazione di mancato utilizzo dopo 15 giorni. Sostituisce il Provvedimento 72/2018 (stessa Tabella 1).',
  preventivass: 'Robots.txt letto: consentite solo home e pagine informative; il servizio di preventivo non è stato usato da programma.',
  cds_80: 'Art. 80, comma 3: autovetture, prima revisione entro quattro anni dalla prima immatricolazione, poi ogni due anni; comma 4: ogni anno per taxi, noleggio con conducente e ambulanze; comma 14: da 173 a 694 euro, raddoppiabile se omessa più volte, veicolo sospeso fino alla revisione; se circola sospeso da 1.998 a 7.993 euro e fermo di 90 giorni.',
  mit_revisione: 'Pagina del Ministero letta il 13/12/2026 (robots.txt consentito): prima revisione dopo 4 anni entro il mese di rilascio della carta di circolazione, poi ogni 2 anni entro il mese dell\'ultima revisione.',
  cds_193: 'Art. 193, comma 2: senza assicurazione da 866 a 3.464 euro; comma 4: il veicolo viene rimosso e depositato.',
  aci: 'Pagine «Guida al bollo auto» e tariffari 2026 delle Regioni convenzionate (aci.gov.it, nessun robots.txt; www.aci.it consente tutto).',
};
const mancanti = Object.keys(FONTI).filter((id) => !CONTROLLATO[id]);
if (mancanti.length) throw new Error(`Manca la nota di verifica per: ${mancanti.join(', ')}`);

const fonti = {
  verificato_il: VERIFICATO,
  nota: 'Norme lette sui testi vigenti al 13/12/2026 su Normattiva (parametro !vig=2026-12-13), regolamento IVASS e pagina del Ministero dei trasporti dai siti ufficiali; tariffe regionali dai tariffari 2026 pubblicati da ACI e dalle Regioni. User-Agent «PolpoCivico/1.0 (strumenti civici)», una richiesta per volta, almeno un secondo di pausa (5 secondi su ivass.it, 10 sul sito del Veneto). I testi normativi non sono coperti da diritto d\'autore (legge 633/1941, art. 5). Generato da scripts/auto-dati.mjs.',
  robots: {
    'www.normattiva.it': 'consentito tranne /ricerca/ e /mfr/ricerca/: lette solo pagine uri-res ed esporta',
    'www.ivass.it': 'consentito per le pagine e i documenti, Crawl-delay 5 rispettato; vietate le pagine di ricerca',
    'www.preventivass.it': 'consentite solo home e pagine informative: il servizio non è stato usato da programma',
    'www.mit.gov.it': 'consentito (vietate solo cartelle tecniche e di amministrazione)',
    'www.aci.it': 'consentito (Disallow vuoto)',
    ...grezzo.robots,
  },
  fonti: Object.entries(FONTI).map(([id, f]) => ({ id, titolo: f.titolo, url: f.url, letto_il: VERIFICATO, controllato: CONTROLLATO[id] })),
  regioni: Object.fromEntries(Object.entries(territori).map(([id, t]) => [id, { nome: t.nome, stato: t.stato, fonte: t.fonte || grezzo.regioni[REGOLE[id].chiave].fonte || null, fonte_titolo: t.fonteTitolo, robots: grezzo.regioni[REGOLE[id].chiave].robots, note: breve(grezzo.regioni[REGOLE[id].chiave].note) }])),
  legge_bilancio_2027: 'Disegno di legge in discussione al 13/12/2026: nel calcolo nessuna regola nuova, solo l\'avvertenza (secondo la stampa potrebbe rendere stabile l\'esenzione per le auto fino a 80 kW; non verificato su fonte ufficiale).',
};
writeFileSync(join(REPO, 'auto', 'dati', 'fonti.json'), JSON.stringify(fonti, null, 1) + '\n');
console.log('auto: scritti src/dati/regioni.js e dati/fonti.json;', Object.values(territori).filter((t) => t.stato === 'verificato').length, 'territori verificati su', Object.keys(territori).length);
