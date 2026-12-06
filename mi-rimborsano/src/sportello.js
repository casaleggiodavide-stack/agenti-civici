// «Raccontalo al Polpo» per Mi rimborsano?: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Gli aeroporti vengono da src/dati/aeroporti.js (gli stessi del motore): il file si carica con import()
// la prima volta che il Polpo legge una frase per questo strumento; da lì in poi li riconosce.

let AEROPORTI = null;   // { alias: [[testo normalizzato, codice, specifico]], nome: { codice: nome }, distanzaKm }
let caricamento = null;

const senzaAccenti = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const normNome = (s) => senzaAccenti(s).toLowerCase().replace(/[()]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();

// Come la gente chiama gli aeroporti di una città con più scali (la città da sola vale il principale) e gli scali per soprannome.
const CITTA = { milano: 'MXP', roma: 'FCO', londra: 'LHR', parigi: 'CDG', 'new york': 'JFK', tokyo: 'NRT', bergamo: 'BGY', tenerife: 'TFS', maiorca: 'PMI', lamezia: 'SUF', creta: 'HER', cipro: 'LCA', maldive: 'MLE', sharm: 'SSH', cairo: 'CAI', 'monaco di baviera': 'MUC', avana: 'HAV', cuba: 'HAV' };
const SOPRANNOMI = { malpensa: 'MXP', linate: 'LIN', fiumicino: 'FCO', ciampino: 'CIA', 'orio al serio': 'BGY', orio: 'BGY', gatwick: 'LGW', heathrow: 'LHR', luton: 'LTN', stansted: 'STN', orly: 'ORY', 'charles de gaulle': 'CDG', newark: 'EWR', jfk: 'JFK', narita: 'NRT', haneda: 'HND', charleroi: 'CRL', capodichino: 'NAP', 'marco polo': 'VCE', caselle: 'TRN', peretola: 'FLR', 'punta raisi': 'PMO', fontanarossa: 'CTA', elmas: 'CAG' };

function preparaAeroporti(m) {
  const alias = [];
  const nome = {};
  for (const [codice, n] of m.AEROPORTI) {
    nome[codice] = n;
    const k = normNome(n);
    alias.push([k, codice, k.includes(' ')]);
    const base = k.replace(/ (creta|cipro|maldive)$/, '');
    if (base !== k) alias.push([base, codice, false]);
  }
  for (const [k, c] of Object.entries(CITTA)) if (m.PER_CODICE[c]) alias.push([k, c, k.includes(' ')]);
  for (const [k, c] of Object.entries(SOPRANNOMI)) if (m.PER_CODICE[c]) alias.push([k, c, true]);
  alias.sort((a, b) => b[0].length - a[0].length);
  return { alias, nome, distanzaKm: m.distanzaKm, codici: new Set(Object.keys(m.PER_CODICE)) };
}

/** Carica gli aeroporti la prima volta (nel browser parte alla prima frase; nei test si aspetta). */
function prepara() {
  if (!caricamento) caricamento = import('./dati/aeroporti.js').then((m) => { AEROPORTI = preparaAeroporti(m); }).catch(() => {});
  return caricamento;
}

const PREP_DA = ['da', "dall'", 'partito da', 'partita da', 'partenza da', 'partiti da', 'decollato da'];
const PREP_A = ['a', 'ad', 'per', 'verso', "all'", 'arrivo a', 'diretto a', 'diretta a', 'destinazione'];

/** Gli aeroporti nominati, in ordine: [{ codice, i, verso: 'da' | 'a' | null }]. */
function aeroportiNella(x, originale) {
  if (!AEROPORTI) return [];
  const xx = x.replace(/-/g, ' ');
  const orig = ' ' + senzaAccenti(originale).replace(/[-,;:!?()«»"]/g, ' ') + ' ';
  const prese = [];
  const libero = (i, n) => !prese.some((p) => i < p.i + p.n && p.i < i + n);
  for (const [k, codice, specifico] of AEROPORTI.alias) {
    let da = 0;
    for (;;) {
      const i = xx.indexOf(` ${k} `, da);
      if (i < 0) break;
      da = i + 1;
      if (!libero(i, k.length + 1)) continue;
      const prima = xx.slice(Math.max(0, i - 24), i + 1);
      const prep = PREP_DA.find((p) => prima.endsWith(` ${p} `) || prima.endsWith(` ${p}`)) ? 'da' : PREP_A.find((p) => prima.endsWith(` ${p} `)) ? 'a' : null;
      const maiuscolo = new RegExp(`[\\s'](${k.split(' ').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')}|${k.toUpperCase()})[\\s']`).test(orig);
      const trattino = x.includes(` ${k}-`) || x.includes(`-${k} `);
      if (!specifico && !prep && !maiuscolo && !trattino && !/ (aeroporto|scalo|volo|aereo) (di )?$/.test(prima)) continue;
      prese.push({ codice, i, n: k.length + 1, verso: prep });
    }
  }
  // Codici IATA scritti in maiuscolo («da CTA a CDG»), solo se il testo non è tutto maiuscolo.
  if (originale && originale !== originale.toUpperCase()) {
    for (const m of originale.matchAll(/(?<![\p{L}\d])([A-Z]{3})(?![\p{L}\d])/gu)) {
      if (!AEROPORTI.codici.has(m[1])) continue;
      const i = xx.indexOf(` ${m[1].toLowerCase()} `);
      if (i < 0 || !libero(i, 4)) continue;
      const prima = xx.slice(Math.max(0, i - 24), i + 1);
      prese.push({ codice: m[1], i, n: 4, verso: PREP_DA.some((p) => prima.endsWith(` ${p} `)) ? 'da' : PREP_A.some((p) => prima.endsWith(` ${p} `)) ? 'a' : null });
    }
  }
  return prese.sort((a, b) => a.i - b.i);
}

const NUMERI = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, quindici: 15, venti: 20, trenta: 30 };
const PAROLA_NUMERO = '\\d+|un|una|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta';
const n = (t) => (t in NUMERI ? NUMERI[t] : Number(t));

const COMPAGNIE = [
  ['ita airways', 'ITA Airways', true], ['alitalia', 'Alitalia', true], ['ryanair', 'Ryanair', true], ['easyjet', 'easyJet', null], ['wizz', 'Wizz Air', true],
  ['volotea', 'Volotea', true], ['vueling', 'Vueling', true], ['aeroitalia', 'Aeroitalia', true], ['neos', 'Neos', true], ['lufthansa', 'Lufthansa', true],
  ['air france', 'Air France', true], [' klm ', 'KLM', true], ['iberia', 'Iberia', true], [' tap ', 'TAP Air Portugal', true], ['eurowings', 'Eurowings', true],
  ['transavia', 'Transavia', true], ['british airways', 'British Airways', false], ['emirates', 'Emirates', false], ['qatar', 'Qatar Airways', false],
  ['turkish', 'Turkish Airlines', false], ['etihad', 'Etihad', false], ['delta', 'Delta', false], ['american airlines', 'American Airlines', false], ['united airlines', 'United Airlines', false],
];
const IMPRESE = [['trenitalia', 'Trenitalia'], ['frecciarossa', 'Trenitalia'], ['frecciargento', 'Trenitalia'], ['intercity', 'Trenitalia'], ['italo', 'Italo'], ['trenord', 'Trenord'], ['tper', 'Trenitalia Tper'], ['ferrovie nord', 'Trenord'], ['circumvesuviana', 'EAV'], [' eav ', 'EAV']];
const OPERATORI = [[' tim ', 'TIM'], ['vodafone', 'Vodafone'], ['windtre', 'WindTre'], ['wind tre', 'WindTre'], [' wind ', 'WindTre'], ['iliad', 'Iliad'], ['fastweb', 'Fastweb'], [' sky ', 'Sky'], ['ho mobile', 'ho. Mobile'], [' kena', 'Kena Mobile'], ['very mobile', 'Very Mobile'], ['postemobile', 'PosteMobile'], ['poste mobile', 'PosteMobile'], ['tiscali', 'Tiscali'], [' eolo', 'Eolo'], ['open fiber', 'Open Fiber'], ['linkem', 'Linkem']];
const prima = (x, elenco) => { for (const [p, nome, ue] of elenco) if (x.includes(p)) return { nome, ue }; return null; };

const ETICHETTE = {
  caso: { volo: 'Un volo', bagaglio: 'Un bagaglio', treno: 'Un treno', bolletta: 'Una bolletta', telefono: 'Telefono o internet', banca: 'Un addebito in banca' },
  volo_tipo: { ritardo: 'in ritardo', cancellazione: 'cancellato', negato_imbarco: 'imbarco negato' },
  causa_volo: { guasto: 'guasto tecnico', sciopero_vettore: 'sciopero della compagnia', ritardo_precedente: 'ritardo del volo prima', meteo: 'maltempo', atc: 'traffico aereo', sciopero_esterno: 'sciopero esterno', sicurezza: 'sicurezza', non_detta: 'non detto' },
  bagaglio_tipo: { danneggiato: 'danneggiato', ritardo: 'arrivato in ritardo', smarrito: 'non ancora arrivato' },
  causa_treno: { guasto: 'guasto', sciopero: 'sciopero', terzi: 'cause esterne', meteo: 'maltempo', non_detta: 'non detto' },
  servizio: { luce: 'luce', gas: 'gas', acqua: 'acqua', rifiuti: 'rifiuti (TARI)' },
  problema_bolletta: { vecchia: 'consumi vecchi o conguaglio', errata: 'importi sbagliati', doppia: 'fatturata due volte', altro: 'altro' },
  disservizio: { interruzione: 'non funziona', malfunzionamento: 'funziona male', attivazione: 'attivazione in ritardo', sospensione: 'linea sospesa', non_richiesti: 'servizi non richiesti', portabilita: 'passaggio di operatore', costi_recesso: 'costi per disdire' },
  banca_tipo: { non_autorizzata: 'operazione non tua', altro: 'altro problema' },
  risposta: { no: 'nessuna risposta', negativa: 'respinto', positiva: 'accolto' },
};

function quale(x) {
  const conta = {
    bagaglio: ['bagagl', 'valigi', 'trolley', 'zaino imbarcato', ' pir ', 'ufficio bagagli', 'lost and found'],
    volo: [' volo', ' voli ', 'aereo', 'aerea', 'aeroporto', 'overbooking', 'imbarco', 'atterrat', 'decollat', 'gate ', 'ryanair', 'easyjet', 'ita airways', 'wizz', 'volotea', 'vueling', 'lufthansa'],
    treno: ['treno', 'treni', 'trenitalia', 'frecciarossa', 'frecciargento', 'intercity', 'italo', 'trenord', 'regionale veloce', 'ferrovi', 'stazione', 'binario', 'capotreno'],
    telefono: ['internet', ' telefono', 'fibra', 'adsl', 'modem', 'linea telefonica', 'linea fissa', 'telefono fisso', 'cellulare', 'sim ', ' tim ', 'vodafone', 'windtre', ' wind ', 'iliad', 'fastweb', ' sky ', 'pay tv', 'portabilita', 'operatore telefonico', 'disservizio', 'servizi non richiesti', 'servizi a pagamento', 'abbonamenti non richiesti'],
    bolletta: ['bollett', 'conguaglio', 'maxi', 'luce', ' gas', 'acqua', ' tari', 'rifiuti', 'fornitore', 'venditore di', ' pod', ' pdr', 'letture', 'contatore', 'consumi'],
    banca: ['banca', 'carta di credito', 'bancomat', 'carta clonata', 'clonat', 'addebit', 'prelievo', 'prelievi', 'bonifico', 'conto corrente', 'non autorizzat', 'phishing', 'estratto conto', 'postepay', 'carta prepagata'],
  };
  const punti = Object.fromEntries(Object.entries(conta).map(([k, ps]) => [k, ps.filter((p) => x.includes(p)).length]));
  if (punti.bagaglio && (punti.volo || /valigi|bagagl/.test(x))) return 'bagaglio';
  if (punti.telefono && punti.bolletta && !/luce|gas|acqua|tari|rifiuti/.test(x)) punti.bolletta = 0;
  const ordine = ['volo', 'treno', 'telefono', 'bolletta', 'banca'];
  let best = null;
  for (const k of ordine) if (punti[k] && (!best || punti[k] > punti[best])) best = k;
  return best;
}

export default {
  strumento: 'mi-rimborsano',
  nome: 'Mi rimborsano?',
  chiave: 'mi-rimborsano-v1',
  parole: [' volo', ' voli ', 'aereo', 'aeroporto', 'overbooking', 'imbarco negato', 'volo cancellato', 'bagaglio', 'valigia', 'treno', 'trenitalia', 'frecciarossa', 'italo ', 'trenord', 'compensazione', 'indennizzo', 'risarcimento', 'rimborso', 'rimborsare', 'rimborsano', 'conguaglio', 'maxi bolletta', 'maxibolletta', 'bolletta sbagliata', 'bolletta errata', 'bolletta vecchia', 'bollette vecchie', 'consumi vecchi', 'prescrizione biennale', 'prescrizione dei consumi', 'fatturato due volte', 'doppia fatturazione', 'internet non funziona', 'senza internet', 'linea isolata', 'senza linea', 'la fibra', 'disservizio', 'servizi non richiesti', 'abbonamenti non richiesti', 'portabilita del numero', 'addebito non autorizzato', 'addebiti non autorizzati', 'operazione non autorizzata', 'pagamento non autorizzato', 'carta clonata', 'non l\'ho fatto io', 'non li ho fatti io', 'mi hanno prelevato', 'prelievo che non ho fatto', 'non riconosco', 'addebito sconosciuto', 'addebiti sconosciuti', ' addebit', 'che non ho fatto', 'non ho fatto io', 'non funziona internet', 'internet non va', 'fibra non funziona', 'servizi a pagamento', 'servizi che non ho chiesto', 'non mi rimborsa', 'clonato la carta', 'clonata', 'rubato il bancomat', 'rubato la carta', 'prelevato', 'prelievi', 'altissima', 'bolletta esagerata', 'bolletta assurda', 'bolletta del telefono', 'fattura del telefono'],

  leggi(x, L, c) {
    prepara();
    const r = {}, g = [];
    const caso = quale(x);
    if (caso) { r.caso = caso; g.push({ etichetta: 'Caso', valore: ETICHETTE.caso[caso], campi: ['caso'] }); }
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const dataVicino = (parole, primaCar = 40, dopo = 12) => { const d = date.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, primaCar, dopo)); if (d) usate.add(d.i); return d?.iso; };
    const dataLibera = () => { const d = date.find((d) => !usate.has(d.i)); if (d) usate.add(d.i); return d?.iso; };
    const soldiVicino = (parole) => L.soldi(x).find((s) => L.vicino(x, s.i, parole, 45, 30));

    // Il reclamo, comune a tutti i casi: la sua data si toglie per prima.
    const reclamo = L.siNo(x, ['ho fatto reclamo', 'ho gia fatto reclamo', 'fatto un reclamo', 'ho reclamato', 'ho mandato un reclamo', 'ho presentato reclamo', 'ho inviato un reclamo', 'ho gia scritto', 'ho scritto alla compagnia', "ho scritto all'", 'ho mandato una pec', 'ho fatto la segnalazione'], ['non ho ancora fatto reclamo', 'non ho fatto reclamo', 'non ho ancora reclamato', 'non ho reclamato', 'non ho ancora scritto', 'non ho scritto', 'non ho mai scritto', 'senza reclamo']);
    if (reclamo !== null) {
      r.gia_reclamato = reclamo;
      g.push({ etichetta: 'Reclamo', valore: reclamo ? 'già fatto' : 'non ancora', campi: ['gia_reclamato'] });
      if (reclamo) {
        const d = dataVicino(['reclamo', 'reclamato', 'ho scritto', 'ho mandato', 'pec', 'raccomandata', 'segnalazione'], 30, 4);
        if (d) { r.data_reclamo = d; g.push({ etichetta: 'Reclamo del', valore: L.breve(d), campi: ['data_reclamo'] }); }
        const risposta = L.opzione(x, [
          ['negativa', ['hanno respinto', 'hanno rifiutato', 'mi hanno detto di no', 'risposto di no', 'hanno risposto male', 'respinto il reclamo', 'rifiutato il rimborso', 'mi hanno dato torto']],
          ['no', ['non mi hanno risposto', 'non mi hanno ancora risposto', 'nessuna risposta', 'non rispondono', 'mai risposto', 'nessuno mi ha risposto', 'non hanno risposto', 'non mi rispondono']],
          ['positiva', ['hanno accolto', 'mi hanno dato ragione']],
        ]);
        if (risposta) { r.risposta = risposta; g.push({ etichetta: 'Risposta', valore: ETICHETTE.risposta[risposta], campi: ['risposta'] }); }
      }
    }

    if (caso === 'volo') {
      const tipo = L.opzione(x, [
        ['cancellazione', ['cancellat', 'annullat', 'soppress']],
        ['negato_imbarco', ['overbooking', 'imbarco negato', "negato l'imbarco", 'negato imbarco', 'non mi hanno fatto salire', 'non ci hanno fatto salire', 'non mi hanno imbarcat', 'non ci hanno imbarcat', 'lasciato a terra', 'lasciati a terra']],
        ['ritardo', ['ritardo', 'ritardat', 'in ritardo']],
      ]);
      if (tipo) { r.volo_tipo = tipo; g.push({ etichetta: 'Volo', valore: ETICHETTE.volo_tipo[tipo], campi: ['volo_tipo'] }); }
      let ore = L.oreRitardo(x);
      if (ore === null && / un'ora( e mezz[ao])? (di|in) ritardo/.test(x)) ore = / e mezz[ao]/.test(x.match(/ un'ora( e mezz[ao])? (di|in) ritardo/)[0]) ? 1.5 : 1;
      if (ore === null && L.minutiRitardo(x) !== null) ore = Math.round(L.minutiRitardo(x) / 60 * 4) / 4;
      if (ore !== null && r.volo_tipo !== 'cancellazione' && r.volo_tipo !== 'negato_imbarco') {
        if (!r.volo_tipo) { r.volo_tipo = 'ritardo'; g.push({ etichetta: 'Volo', valore: 'in ritardo', campi: ['volo_tipo'] }); }
        r.ritardo_ore = ore; g.push({ etichetta: 'Ritardo', valore: `${String(ore).replace('.', ',')} ore`, campi: ['ritardo_ore'] });
      } else if (ore !== null && r.volo_tipo) {
        r.alt_ritardo_ore = ore; g.push({ etichetta: 'Arrivato dopo', valore: `${String(ore).replace('.', ',')} ore`, campi: ['alt_ritardo_ore'] });
      }
      if (r.volo_tipo === 'cancellazione') {
        const pre = x.match(new RegExp(` (${PAROLA_NUMERO}) giorn[oi] prima`)) || x.match(new RegExp(` con (${PAROLA_NUMERO}) giorn[oi] di (preavviso|anticipo)`));
        let giorni = pre ? n(pre[1]) : null;
        if (giorni === null && / (il giorno prima|la sera prima)/.test(x)) giorni = 1;
        if (giorni === null && / (una settimana prima|una settimana di anticipo)/.test(x)) giorni = 7;
        if (giorni === null && / (due settimane prima|quindici giorni prima)/.test(x)) giorni = 14;
        if (giorni === null && / (in aeroporto|al gate|all'imbarco|al check.in|all'ultimo momento|il giorno stesso|lo stesso giorno)/.test(x)) giorni = 0;
        if (giorni !== null) { r.preavviso_giorni = giorni; g.push({ etichetta: 'Avvisato', valore: giorni === 0 ? 'il giorno stesso' : `${giorni} giorni prima`, campi: ['preavviso_giorni'] }); }
        const alt = L.siNo(x, ['volo alternativo', 'altro volo', 'riprotett', 'riprotezione', 'spostato su un altro'], ['nessun volo alternativo', 'nessuna alternativa', 'senza alternativa', 'non mi hanno offerto', 'non ci hanno offerto', 'nessun altro volo', 'niente alternativa']);
        if (alt !== null && r.preavviso_giorni !== undefined && r.preavviso_giorni < 14) { r.alternativa = alt; g.push({ etichetta: 'Volo alternativo', valore: alt ? 'offerto' : 'nessuno', campi: ['alternativa'] }); }
      }
      if (r.volo_tipo !== 'negato_imbarco') {
        const causa = L.opzione(x, [
          ['guasto', ['guasto', 'problema tecnico', 'problemi tecnici', 'avaria', 'manutenzione']],
          ['sciopero_esterno', ['sciopero dei controllori', 'sciopero dell\'aeroporto', 'sciopero aeroportuale', 'sciopero degli addetti', 'sciopero del personale di terra', 'sciopero dei controllori di volo']],
          ['sciopero_vettore', ['sciopero dei piloti', 'sciopero del personale della compagnia', 'sciopero degli assistenti', 'sciopero dell\'equipaggio', 'sciopero della compagnia', 'sciopero delle hostess']],
          ['ritardo_precedente', ['volo precedente', 'aereo arrivato in ritardo', 'ritardo dell\'aereo in arrivo', 'aereo in ritardo dal volo prima']],
          ['meteo', ['maltempo', 'neve', 'nebbia', 'tempesta', 'temporale', 'bufera', 'vento forte', 'meteo', 'cenere']],
          ['atc', ['controllo del traffico', 'traffico aereo', ' slot', 'controllori di volo']],
          ['sicurezza', ['allarme bomba', 'motivi di sicurezza', 'rischio sicurezza', 'instabilita politica']],
          ['non_detta', ['senza motivo', 'senza spiegazion', 'nessuna spiegazione', 'nessun motivo', 'non hanno detto il motivo', 'non ci hanno detto il motivo', 'non mi hanno detto il motivo', 'non hanno spiegato']],
        ]);
        if (causa) { r.causa_volo = causa; g.push({ etichetta: 'Motivo', valore: ETICHETTE.causa_volo[causa], campi: ['causa_volo'] }); }
      }
      const d = dataVicino(['volo', 'partenza', 'partito', 'partita', 'decollo', 'aereo', 'viaggio']) || dataLibera();
      if (d) { r.data_volo = d; g.push({ etichetta: 'Giorno', valore: L.breve(d), campi: ['data_volo'] }); }
      const prezzo = soldiVicino(['biglietto', 'pagato', 'pagata', 'costato', 'costata', 'speso', 'tariffa']);
      if (prezzo) { r.prezzo_volo = prezzo.euro; g.push({ etichetta: 'Biglietto', valore: L.euro(prezzo.euro), campi: ['prezzo_volo'] }); }
    }

    if (caso === 'volo' || caso === 'bagaglio') {
      const scali = aeroportiNella(x, c.originale);
      let da = scali.find((s) => s.verso === 'da');
      let a = [...scali].reverse().find((s) => s.verso === 'a' && s !== da);
      const liberi = scali.filter((s) => s !== da && s !== a && s.codice !== da?.codice && s.codice !== a?.codice);
      if (!da && liberi.length) da = liberi.shift();
      if (!a && liberi.length) a = liberi.pop();
      if (caso === 'volo') {
        if (da) { r.da = da.codice; g.push({ etichetta: 'Da', valore: `${AEROPORTI.nome[da.codice]} (${da.codice})`, campi: ['da'] }); }
        if (a && a.codice !== r.da) { r.a = a.codice; g.push({ etichetta: 'A', valore: `${AEROPORTI.nome[a.codice]} (${a.codice})`, campi: ['a'] }); }
        if (r.da && r.a) { const km = AEROPORTI.distanzaKm(r.da, r.a); if (km) g.push({ etichetta: 'Distanza', valore: `circa ${L.intero(km)} km`, campi: ['da', 'a'] }); }
      }
      const comp = prima(x, COMPAGNIE);
      if (comp) {
        r.compagnia = comp.nome; g.push({ etichetta: 'Compagnia', valore: comp.nome, campi: ['compagnia', 'vettore_ue'] });
        if (caso === 'volo' && comp.ue !== null) r.vettore_ue = comp.ue;
      }
      const nv = String(c.originale || '').match(/\bvol[oi]\s+(?:n\.?\s*|numero\s+)?([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?(\d{2,4})\b/i);
      if (nv && /[A-Z]/.test(nv[1].toUpperCase())) { r.numero_volo = `${nv[1].toUpperCase()} ${nv[2]}`; g.push({ etichetta: 'Numero', valore: r.numero_volo, campi: ['numero_volo'] }); }
    }

    if (caso === 'bagaglio') {
      const tipo = L.opzione(x, [
        ['danneggiato', ['rott', 'danneggiat', 'rovinat', 'manomess', 'aperta', 'aperto', 'scassat', 'bagnat', 'sfondat', 'rubato qualcosa', 'mancava']],
        ['smarrito', [' perso', ' persa', ' persi ', 'smarrit', 'non e arrivat', 'non e mai arrivat', 'mai arrivat', 'non arriva', 'non e ancora arrivat', 'non lo trovano', 'non la trovano', 'introvabil', 'scompars', 'sparit']],
        ['ritardo', ['in ritardo', 'giorni dopo', 'il giorno dopo', 'arrivata dopo', 'arrivato dopo', 'consegnata dopo', 'consegnato dopo', 'riconsegnat']],
      ]);
      if (tipo) { r.bagaglio_tipo = tipo; g.push({ etichetta: 'Bagaglio', valore: ETICHETTE.bagaglio_tipo[tipo], campi: ['bagaglio_tipo'] }); }
      const arrivo = dataVicino(['volo', 'atterrat', 'arrivat', 'arrivo', 'viaggio', 'rientro', 'tornat', 'partit']) || dataLibera();
      if (arrivo) { r.data_arrivo_volo = arrivo; g.push({ etichetta: 'Arrivo del volo', valore: L.breve(arrivo), campi: ['data_arrivo_volo'] }); }
      if (r.bagaglio_tipo && r.bagaglio_tipo !== 'smarrito') {
        let ric = dataLibera();
        const dopo = x.match(new RegExp(` (${PAROLA_NUMERO}) giorni dopo`));
        if (!ric && dopo && r.data_arrivo_volo) ric = L.iso(L.piuGiorni(r.data_arrivo_volo, n(dopo[1])));
        if (!ric && / il giorno dopo/.test(x) && r.data_arrivo_volo) ric = L.iso(L.piuGiorni(r.data_arrivo_volo, 1));
        if (!ric && r.bagaglio_tipo === 'danneggiato' && r.data_arrivo_volo) ric = r.data_arrivo_volo;
        if (ric) { r.data_bagaglio = ric; g.push({ etichetta: 'Ricevuto', valore: L.breve(ric), campi: ['data_bagaglio'] }); }
      }
      const pir = L.siNo(x, [' pir ', 'ufficio bagagli', 'lost and found', 'denuncia di smarrimento', 'rapporto di irregolarita', 'ho fatto la denuncia in aeroporto'], ['non ho fatto il pir', 'senza pir', 'non ho compilato', 'non ho fatto denuncia', 'non sapevo del pir']);
      if (pir !== null) { r.pir = pir; g.push({ etichetta: 'Modulo PIR', valore: pir ? 'fatto' : 'non fatto', campi: ['pir'] }); }
      const spese = soldiVicino(['spes', 'valore', 'costat', 'pagat', 'comprat', 'danno', 'chiedo', 'rimborso']);
      if (spese) { r.spese_bagaglio = spese.euro; g.push({ etichetta: 'Chiedi', valore: L.euro(spese.euro), campi: ['spese_bagaglio'] }); }
    }

    if (caso === 'treno') {
      const sopp = L.siNo(x, ['soppress', 'cancellat', 'annullat', 'non e partito', 'non e mai partito'], ['non e stato soppresso', 'non soppresso']);
      if (sopp !== null) { r.soppresso = sopp; g.push({ etichetta: 'Soppresso', valore: sopp ? 'sì' : 'no', campi: ['soppresso'] }); }
      let min = L.minutiRitardo(x);
      if (min === null) { const o = L.oreRitardo(x); if (o !== null) min = Math.round(o * 60); }
      if (min === null && / un'ora (di|in) ritardo/.test(x)) min = 60;
      if (min === null && / un'ora e mezz[ao] (di|in) ritardo/.test(x)) min = 90;
      if (min === null && / mezz'ora (di|in) ritardo/.test(x)) min = 30;
      if (min !== null) { r.ritardo_minuti = min; g.push({ etichetta: 'Ritardo', valore: `${min} minuti`, campi: ['ritardo_minuti'] }); }
      const d = dataVicino(['treno', 'viaggio', 'partenza', 'partito', 'corsa']) || dataLibera();
      if (d) { r.data_treno = d; g.push({ etichetta: 'Giorno', valore: L.breve(d), campi: ['data_treno'] }); }
      const prezzo = soldiVicino(['biglietto', 'pagato', 'pagata', 'costato', 'costata', 'speso', 'tratta']) || L.soldi(x)[0];
      if (prezzo) { r.prezzo_treno = prezzo.euro; g.push({ etichetta: 'Biglietto', valore: L.euro(prezzo.euro), campi: ['prezzo_treno'] }); }
      const causa = L.opzione(x, [
        ['guasto', ['guasto', 'problema tecnico', 'problemi tecnici', 'guasto alla linea', 'problema alla linea', 'linea interrotta']],
        ['sciopero', ['sciopero']],
        ['terzi', ['persona investita', 'investimento di una persona', 'persone sui binari', 'furto di rame', 'furto di cavi', 'intervento della polizia', 'animali sui binari']],
        ['meteo', ['maltempo', 'neve', 'alluvione', 'frana', 'tempesta']],
        ['non_detta', ['senza motivo', 'nessuna spiegazione', 'nessun motivo', 'non hanno detto il motivo', 'non hanno spiegato']],
      ]);
      if (causa) { r.causa_treno = causa; g.push({ etichetta: 'Motivo', valore: ETICHETTE.causa_treno[causa], campi: ['causa_treno'] }); }
      const abb = L.siNo(x, ['abbonat', 'abbonamento'], ['non sono abbonat', 'senza abbonamento', 'biglietto singolo']);
      if (abb !== null) { r.abbonato = abb; g.push({ etichetta: 'Abbonato', valore: abb ? 'sì' : 'no', campi: ['abbonato'] }); }
      const imp = prima(x, IMPRESE);
      if (imp) { r.impresa = imp.nome; g.push({ etichetta: 'Impresa', valore: imp.nome, campi: ['impresa'] }); }
    }

    if (caso === 'bolletta') {
      const serv = L.opzione(x, [['luce', ['luce', 'elettric', ' kwh', ' pod ', 'enel']], ['gas', [' gas', ' smc', ' pdr ', 'metano']], ['acqua', ['acqua', 'idric', 'acquedotto']], ['rifiuti', [' tari', 'rifiuti', 'spazzatura', 'immondizia']]]);
      if (serv) { r.servizio = serv; g.push({ etichetta: 'Bolletta', valore: ETICHETTE.servizio[serv], campi: ['servizio'] }); }
      // il problema più preciso vince, anche se viene dopo nella frase: doppia, poi vecchia, poi sbagliata
      const prob = L.ce(x, 'due volte', 'doppia fattur', 'fatturato doppio', 'doppio addebito', 'bolletta doppia', 'due bollette uguali') ? 'doppia'
        : L.ce(x, 'conguaglio', 'maxi', 'anni fa', 'consumi vecchi', 'consumi di', 'vecchi consumi', 'arretrat', 'prescri', 'consumi del 20', 'consumi dal 20', 'periodo vecchio') ? 'vecchia'
          : L.ce(x, 'sbagliat', 'errat', 'errore', 'troppo alta', 'esagerat', 'lettura stimata', 'letture stimate', 'consumi stimati', 'non torna', 'non tornano', 'non e giusta', 'gonfiat') ? 'errata' : null;
      if (prob) { r.problema_bolletta = prob; g.push({ etichetta: 'Problema', valore: ETICHETTE.problema_bolletta[prob], campi: ['problema_bolletta'] }); }
      const dom = L.siNo(x, ['casa', 'abitazione', 'appartamento', 'famiglia', 'domestic', 'professionist', 'partita iva'], ['azienda grande', 'grande impresa', 'capannone', 'stabilimento']);
      if (dom !== null) { r.domestico = dom; g.push({ etichetta: 'Contratto', valore: dom ? 'per la casa' : 'di un\'impresa', campi: ['domestico'] }); }
      // la scadenza può stare avanti: si legge con le date senza anno anche nel futuro
      const futura = L.date(x, { oggi: c.oggi, futuro: true }).map((d) => (d.iso < c.oggi && !/ \d{4} /.test(x.slice(d.i, d.i + 25)) ? { ...d, iso: `${+d.iso.slice(0, 4) + 1}${d.iso.slice(4)}` } : d)).find((d) => !usate.has(d.i) && L.vicino(x, d.i, ['scade', 'scadenza', 'da pagare entro', 'entro il', 'entro'], 25, 4));
      if (futura) usate.add(futura.i);
      const scad = futura?.iso;
      if (scad) { r.scadenza_bolletta = scad; g.push({ etichetta: 'Scadenza', valore: L.breve(scad), campi: ['scadenza_bolletta'] }); }
      const anno = x.match(/ (?:consumi |conguaglio )?(?:dal|del|dall'|di|da) (20[12]\d)(?= )/);
      const dal = dataVicino(['consumi', 'conguaglio', 'dal', 'periodo', 'letture', 'a partire']);
      const cons = dal || (anno ? `${anno[1]}-01-01` : null);
      if (cons && r.problema_bolletta === 'vecchia') { r.consumi_dal = cons; g.push({ etichetta: 'Consumi dal', valore: dal ? L.breve(dal) : anno[1], campi: ['consumi_dal'] }); }
      const imp = soldiVicino(['bolletta', 'conguaglio', 'importo', 'pagare', 'chiedono', 'arrivat', 'totale', 'da ']) || L.soldi(x)[0];
      if (imp) { r.importo_bolletta = imp.euro; g.push({ etichetta: 'Importo', valore: L.euro(imp.euro), campi: ['importo_bolletta'] }); }
    }

    if (caso === 'telefono') {
      const dis = L.opzione(x, [
        ['costi_recesso', ['costi di disattivazione', 'costi per disdire', 'costi di recesso', 'penale', 'costi di uscita', 'mi chiedono soldi per disdire', 'mi fanno pagare la disdetta']],
        ['non_richiesti', ['servizi non richiesti', 'abbonamenti non richiesti', 'servizi a pagamento', 'servizio a pagamento', 'servizi premium', 'abbonamento che non ho chiesto', 'servizi che non ho chiesto', 'non ho mai chiesto', 'non ho mai attivato', 'attivato senza']],
        ['portabilita', ['portabilita', 'passaggio a', 'passare a', 'cambio operatore', 'cambiare operatore', 'migrazione']],
        ['sospensione', ['sospes', 'staccat', 'bloccato la linea', 'tagliato la linea', 'disattivato la linea']],
        ['attivazione', ['attivazion', 'non mi hanno ancora attivato', 'non e ancora attiva', 'trasloco', 'allaccio', 'aspetto il tecnico', 'non e mai stata attivata']],
        ['malfunzionamento', [' lent', 'a singhiozzo', 'intermittenz', 'cade la linea', 'cade sempre', 'va e viene', 'funziona male', 'disturbat', 'non funziona bene', 'si interrompe']],
        ['interruzione', ['non funziona', 'non va', 'isolat', 'senza linea', 'senza internet', 'niente internet', 'non ho linea', 'non ho internet', 'guasto', 'interrott', 'non prende', 'muto']],
      ]);
      if (dis) { r.disservizio = dis; g.push({ etichetta: 'Problema', valore: ETICHETTE.disservizio[dis], campi: ['disservizio'] }); }
      const ris = / non (ha|hanno|e|e stato|e stata|mi hanno)( ancora)? (risolto|sistemato|riparato|ripristinat)| ancora non (funziona|va|risolto)| ancora senza| tuttora| ancora niente| ancora fermo/.test(x) ? false
        : / (risolto|e tornata|e tornato|riparat|ora funziona|adesso funziona|hanno sistemato|ripristinat)/.test(x) ? true : null;
      const inizio = dataVicino(['dal', 'da', 'inizi', 'senza', 'non funziona', 'non va', 'guasto', 'staccat', 'sospes', 'doveva', 'attivazion', 'richiesto']) || dataLibera();
      if (inizio) { r.data_inizio = inizio; g.push({ etichetta: 'Da quando', valore: L.breve(inizio), campi: ['data_inizio'] }); }
      if (ris !== null) {
        r.risolto = ris; g.push({ etichetta: 'Risolto', valore: ris ? 'sì' : 'non ancora', campi: ['risolto'] });
        if (ris) { const fine = dataVicino(['risolto', 'tornat', 'riparat', 'al', 'fino', 'sistemat', 'ripristinat'], 40, 12) || dataLibera(); if (fine && fine >= (r.data_inizio || '')) { r.data_fine = fine; g.push({ etichetta: 'Risolto il', valore: L.breve(fine), campi: ['data_fine'] }); } }
      }
      if (['interruzione', 'malfunzionamento', 'attivazione'].includes(r.disservizio)) {
        const fibra = L.siNo(x, ['fibra', 'ftth', 'fttc', 'banda ultralarga', '1 giga', '2,5 giga'], ['adsl', 'solo telefono', 'linea voce']);
        if (fibra !== null) { r.fibra = fibra; g.push({ etichetta: 'Fibra', valore: fibra ? 'sì' : 'no', campi: ['fibra'] }); }
      }
      const aff = L.siNo(x, ['partita iva', 'contratto affari', 'business', 'linea dell\'ufficio', 'della ditta', 'del negozio'], ['per casa', 'di casa', 'privato', 'privata']);
      if (aff !== null) { r.affari = aff; g.push({ etichetta: 'Contratto', valore: aff ? 'affari' : 'per la casa', campi: ['affari'] }); }
      const op = prima(x, OPERATORI);
      if (op) { r.operatore = op.nome; g.push({ etichetta: 'Operatore', valore: op.nome, campi: ['operatore'] }); }
    }

    if (caso === 'banca') {
      const tipo = L.opzione(x, [
        ['non_autorizzata', ['non autorizzat', "non l'ho fatto io", "non l'ho fatta io", 'non li ho fatti io', 'non le ho fatte io', 'non ho fatto io', 'clonat', 'rubat', 'smarrit', 'carta persa', 'ho perso la carta', 'phishing', 'truffa', 'truffat', 'sconosciut', 'che non riconosco', 'non riconosco', 'mi hanno prelevato', 'mi hanno svuotato', 'frode', 'fraudolent', 'hackerat', 'non ho autorizzato']],
        ['altro', ['commission', 'spese del conto', 'canone', 'mutuo', 'prestito', 'interessi', 'conto bloccato', 'fido']],
      ]);
      if (tipo) { r.banca_tipo = tipo; g.push({ etichetta: 'Problema', valore: ETICHETTE.banca_tipo[tipo], campi: ['banca_tipo'] }); }
      const d = dataVicino(['addebit', 'prelev', 'pagamento', 'operazion', 'bonifico', 'tolto', 'tolti', 'sparit', 'transazion', 'movimento']) || dataLibera();
      if (d) { r.data_addebito = d; g.push({ etichetta: 'Addebito', valore: L.breve(d), campi: ['data_addebito'] }); }
      const imp = soldiVicino(['addebit', 'prelev', 'tolt', 'pagament', 'sparit', 'rubat', 'operazion', 'bonifico', 'transazion']) || L.soldi(x)[0];
      if (imp) { r.importo_banca = imp.euro; g.push({ etichetta: 'Importo', valore: L.euro(imp.euro), campi: ['importo_banca'] }); }
      if (r.banca_tipo === 'non_autorizzata') {
        const blocco = L.siNo(x, ['dopo aver bloccato', 'dopo il blocco', 'dopo che avevo bloccato', 'anche dopo il blocco', 'carta gia bloccata', 'avevo gia bloccato'], []);
        if (blocco !== null) { r.bloccato = blocco; g.push({ etichetta: 'Dopo il blocco', valore: 'sì', campi: ['bloccato'] }); }
        const codici = L.siNo(x, ['ho dato il codice', 'ho dato i codici', 'gli ho dato il codice', 'ho detto il codice', 'ho comunicato il codice', 'ho confermato dall\'app', 'ho confermato sull\'app', 'ho confermato l\'operazione', 'ho dato il pin', 'ho dato la password', 'ho inserito i dati', 'ho inserito il codice', 'ho cliccato'], ['non ho dato', 'non ho mai dato', 'non ho detto', 'nessun codice', 'non ho comunicato', 'non ho confermato']);
        if (codici !== null) { r.codici_dati = codici; g.push({ etichetta: 'Codici dati', valore: codici ? 'sì' : 'no', campi: ['codici_dati'] }); }
      }
    }

    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const e = (v) => (typeof v === 'number' ? L.euro(v) : '');
    switch (r.caso) {
      case 'volo': {
        const tratta = AEROPORTI && r.da && r.a ? ` da ${AEROPORTI.nome[r.da]} a ${AEROPORTI.nome[r.a]}` : AEROPORTI && r.a ? ` per ${AEROPORTI.nome[r.a]}` : '';
        const cosa = r.volo_tipo === 'cancellazione' ? ' cancellato' : r.volo_tipo === 'negato_imbarco' ? ': non ti hanno fatto salire' : typeof r.ritardo_ore === 'number' ? `, arrivato con ${String(r.ritardo_ore).replace('.', ',')} ore di ritardo` : r.volo_tipo === 'ritardo' ? ' in ritardo' : '';
        return r.volo_tipo === 'cancellazione' ? `Un volo cancellato${tratta}.` : `Un volo${tratta}${cosa}.`;
      }
      case 'bagaglio': return `Un bagaglio${r.bagaglio_tipo ? ` ${ETICHETTE.bagaglio_tipo[r.bagaglio_tipo]}` : ''}${r.compagnia ? ` con ${r.compagnia}` : ''}.`;
      case 'treno': return `Un treno${r.soppresso ? ' soppresso' : ''}${typeof r.ritardo_minuti === 'number' ? ` con ${r.ritardo_minuti} minuti di ritardo` : ''}${r.impresa ? ` di ${r.impresa}` : ''}.`;
      case 'bolletta': return `Una bolletta${r.servizio ? ` ${ETICHETTE.servizio[r.servizio] === 'rifiuti (TARI)' ? 'dei rifiuti' : `del${r.servizio === 'acqua' ? "l'acqua" : r.servizio === 'luce' ? 'la luce' : ' gas'}`}` : ''}${r.problema_bolletta ? `: ${ETICHETTE.problema_bolletta[r.problema_bolletta]}` : ''}${r.importo_bolletta ? `, ${e(r.importo_bolletta)}` : ''}.`;
      case 'telefono': return `Un problema con telefono o internet${r.disservizio ? `: ${ETICHETTE.disservizio[r.disservizio]}` : ''}${r.operatore ? `, con ${r.operatore}` : ''}.`;
      case 'banca': return `${r.banca_tipo === 'non_autorizzata' ? 'Un\'operazione che non hai fatto tu' : 'Un problema con la banca'}${r.importo_banca ? `, ${e(r.importo_banca)}` : ''}.`;
      default: return 'Un rimborso da chiedere: volo, bagaglio, treno, bolletta, telefono o banca.';
    }
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso' },
    // volo
    { id: 'volo_tipo', quando: (r) => r.caso === 'volo' },
    { id: 'ritardo_ore', testo: 'Con quante ore di ritardo sei arrivato alla destinazione finale?', quando: (r) => r.caso === 'volo' && r.volo_tipo === 'ritardo' },
    { id: 'preavviso_giorni', testo: 'Quanti giorni prima ti hanno avvisato della cancellazione? Scrivi 0 se l\'hai saputo in aeroporto.', quando: (r) => r.caso === 'volo' && r.volo_tipo === 'cancellazione' },
    { id: 'causa_volo', tipo: 'scelta', scelte: [['guasto', 'Un guasto tecnico'], ['sciopero_vettore', 'Sciopero del personale della compagnia'], ['ritardo_precedente', 'Ritardo del volo precedente'], ['meteo', 'Maltempo'], ['atc', 'Controllo del traffico aereo'], ['sciopero_esterno', 'Sciopero esterno (controllori, aeroporto)'], ['non_detta', 'Non l\'hanno detto']], quando: (r) => r.caso === 'volo' && ['ritardo', 'cancellazione'].includes(r.volo_tipo) },
    // bagaglio
    { id: 'bagaglio_tipo', quando: (r) => r.caso === 'bagaglio' },
    { id: 'data_arrivo_volo', testo: 'In che giorno è arrivato il volo?', quando: (r) => r.caso === 'bagaglio' },
    { id: 'data_bagaglio', testo: 'In che giorno hai ricevuto il bagaglio?', quando: (r) => r.caso === 'bagaglio' && r.bagaglio_tipo && r.bagaglio_tipo !== 'smarrito' },
    // treno
    { id: 'ritardo_minuti', testo: 'Con quanti minuti di ritardo sei arrivato?', quando: (r) => r.caso === 'treno' && r.soppresso !== true },
    { id: 'prezzo_treno', quando: (r) => r.caso === 'treno' && (r.ritardo_minuti >= 60) },
    { id: 'data_treno', testo: 'In che giorno era il viaggio?', quando: (r) => r.caso === 'treno' },
    // bolletta
    { id: 'problema_bolletta', quando: (r) => r.caso === 'bolletta' },
    { id: 'servizio', quando: (r) => r.caso === 'bolletta' },
    { id: 'scadenza_bolletta', testo: 'Quando scade la bolletta?', quando: (r) => r.caso === 'bolletta' && r.problema_bolletta === 'vecchia' },
    { id: 'consumi_dal', testo: 'Da quando partono i consumi più vecchi fatturati?', quando: (r) => r.caso === 'bolletta' && r.problema_bolletta === 'vecchia' },
    // telefono
    { id: 'disservizio', quando: (r) => r.caso === 'telefono' },
    { id: 'data_inizio', testo: 'Da quando c\'è il problema?', quando: (r) => r.caso === 'telefono' && r.disservizio !== 'costi_recesso' },
    { id: 'risolto', quando: (r) => r.caso === 'telefono' && r.disservizio !== 'costi_recesso' },
    // banca
    { id: 'banca_tipo', quando: (r) => r.caso === 'banca' },
    { id: 'data_addebito', testo: 'In che giorno c\'è stato l\'addebito?', quando: (r) => r.caso === 'banca' && r.banca_tipo === 'non_autorizzata' },
    { id: 'codici_dati', testo: 'Hai dato a qualcuno codici, PIN o conferme dall\'app?', quando: (r) => r.caso === 'banca' && r.banca_tipo === 'non_autorizzata' },
  ],

  async scoperte(r, L, c) {
    // «entro l'11 marzo», «entro il 1° aprile»
    const entro = (d) => { const t = L.lungo(d); return /^(8|11) /.test(t) ? `entro l'${t}` : /^1 /.test(t) ? `entro il 1°${t.slice(1)}` : `entro il ${t}`; };
    if (!r.caso) return [];
    const { valuta, FONTI } = await import('./regole.js');
    // la norma di ogni scadenza del motore (le scadenze non hanno la fonte: si prende quella della regola che le fissa)
    const FONTE_SCADENZA = { prudente: FONTI.enac, richiesta: FONTI.riforma, enac: FONTI.enac, conciliazione: r.caso === 'bolletta' ? FONTI.conciliazioneArera : FONTI.art21, conciliazione_fine: FONTI.art21, reclamo: r.caso === 'treno' ? FONTI.reg782 : FONTI.montreal, smarrito: FONTI.montreal, azione: FONTI.montreal, art: FONTI.art21, rate: FONTI.rateArera, risposta: r.caso === 'bolletta' ? FONTI.tiqv : r.caso === 'telefono' ? FONTI.agcom45 : FONTI.bdiReclami, segnalazione: FONTI.agcomIndennizzi, conciliaweb: FONTI.agcomProcedure, tredici: FONTI.dlgs11art9, abf: FONTI.abf };
    const v = valuta(r, { oggi: c.oggi });
    const out = [];
    const fonte = (voce) => voce?.fonti?.[0]?.titolo || v.fonti[0]?.titolo || '';
    const nomeImporto = { volo: 'compensazione', bagaglio: 'richiesta di risarcimento', treno: 'indennizzo', telefono: 'indennizzo', banca: 'rimborso' }[r.caso];
    if (v.importo && nomeImporto && (v.verdetto.tono === 'si' || v.verdetto.tono === 'forse')) {
      const voceImporto = v.voci.find((x) => x.esito === 'si' && x.fonti?.length);
      out.push({ tono: v.verdetto.tono === 'si' ? 'si' : 'forse', titolo: `Possibile ${nomeImporto}: ${L.euro(v.importo.valore)}${r.caso === 'volo' ? ' a passeggero' : ''}.`, testo: v.importo.testo, fonte: fonte(voceImporto) });
    } else if (v.verdetto.tono === 'si' || v.verdetto.tono === 'no') {
      const voce = v.voci.find((x) => x.esito === v.verdetto.tono);
      out.push({ tono: v.verdetto.tono === 'si' ? 'si' : 'info', titolo: v.verdetto.tono === 'si' ? `${voce?.titolo || v.verdetto.titolo}.` : `${v.verdetto.titolo}: da controllare nello strumento.`, testo: voce?.spiegazione || v.verdetto.testo, fonte: fonte(voce) });
    }
    // un'attenzione: circostanza eccezionale, termine incerto, prescrizione, colpa grave
    const attenzione = v.voci.find((x) => x.esito === 'forse' && !out.some((o) => o.testo === x.spiegazione));
    if (attenzione) out.push({ tono: 'forse', titolo: `${attenzione.titolo}.`, testo: attenzione.spiegazione, fonte: fonte(attenzione) });
    // se non c'è ancora niente di concreto, quello che già si sa (un diritto o un motivo che non esclude)
    if (!out.length) {
      const si = v.voci.find((x) => x.esito === 'si');
      if (si) out.push({ tono: 'si', titolo: `${si.titolo}.`, testo: si.spiegazione, fonte: fonte(si) });
    }
    const prossime = (v.scadenze || []).filter((s) => !s.scaduta).slice(0, 2);
    if (prossime.length) out.push({ tono: 'info', titolo: prossime.map((s) => `${s.titolo}: ${entro(s.data)}`).join('. ') + '.', testo: prossime[0].testo, fonte: [...new Set(prossime.map((s) => FONTE_SCADENZA[s.id]?.titolo).filter(Boolean))].join('; ') });
    return out.slice(0, 3);
  },

  /** Facoltativo, fuori contratto: carica subito gli aeroporti (lo usano i test; nel browser parte alla prima lettura). */
  prepara,

  esempi: [
    ['Il volo da Roma a Parigi del 28 novembre è arrivato con 4 ore di ritardo', { caso: 'volo', volo_tipo: 'ritardo', da: 'FCO', a: 'CDG', ritardo_ore: 4, data_volo: 'AAAA-11-28' }],
    ['volo ryanair catania-bergamo cancellato, ce l\'hanno detto in aeroporto e nessun volo alternativo', { caso: 'volo', volo_tipo: 'cancellazione', da: 'CTA', a: 'BGY', compagnia: 'Ryanair', preavviso_giorni: 0 }],
    ['overbooking sul volo per Londra da Milano Malpensa, non mi hanno fatto salire', { caso: 'volo', volo_tipo: 'negato_imbarco', da: 'MXP', a: 'LHR' }],
    ['il mio aereo per new york ha fatto 5 ore di ritardo per un guasto tecnico, il biglietto l\'ho pagato 650 euro', { caso: 'volo', volo_tipo: 'ritardo', a: 'JFK', ritardo_ore: 5, causa_volo: 'guasto', prezzo_volo: 650 }],
    ['la valigia è arrivata rotta, il volo è atterrato ieri a Bari e ho fatto il PIR', { caso: 'bagaglio', bagaglio_tipo: 'danneggiato', pir: true, data_arrivo_volo: '2026-12-05' }],
    ['mi hanno perso il bagaglio sul volo del 2 dicembre', { caso: 'bagaglio', bagaglio_tipo: 'smarrito', data_arrivo_volo: 'AAAA-12-02' }],
    ['frecciarossa arrivato con 2 ore di ritardo il 20 novembre, biglietto 89 euro', { caso: 'treno', ritardo_minuti: 120, data_treno: 'AAAA-11-20', prezzo_treno: 89, impresa: 'Trenitalia' }],
    ['treno regionale soppresso stamattina per sciopero, sono abbonato', { caso: 'treno', soppresso: true, causa_treno: 'sciopero', abbonato: true, data_treno: '2026-12-06' }],
    ['mi è arrivato un conguaglio del gas di 1.240 euro con consumi del 2022, la bolletta scade il 15 dicembre', { caso: 'bolletta', servizio: 'gas', problema_bolletta: 'vecchia', importo_bolletta: 1240, scadenza_bolletta: 'AAAA-12-15', consumi_dal: '2022-01-01' }],
    ['bolletta della luce sbagliata, mi hanno fatturato due volte lo stesso mese', { caso: 'bolletta', servizio: 'luce', problema_bolletta: 'doppia' }],
    ['internet in fibra non funziona dal 1 ottobre e vodafone non ha ancora risolto', { caso: 'telefono', disservizio: 'interruzione', data_inizio: 'AAAA-10-01', risolto: false, fibra: true, operatore: 'Vodafone' }],
    ['mi hanno attivato servizi a pagamento che non ho chiesto sulla sim tim', { caso: 'telefono', disservizio: 'non_richiesti', operatore: 'TIM' }],
    ['ho trovato un addebito di 900 euro sulla carta di credito che non ho fatto io, il 20 novembre, non ho dato nessun codice', { caso: 'banca', banca_tipo: 'non_autorizzata', importo_banca: 900, data_addebito: 'AAAA-11-20', codici_dati: false }],
    ['carta clonata: prelievi per 300 euro, ho gia fatto reclamo il 2 novembre ma non mi hanno risposto', { caso: 'banca', banca_tipo: 'non_autorizzata', importo_banca: 300, gia_reclamato: true, data_reclamo: 'AAAA-11-02', risposta: 'no' }],
  ],
};
