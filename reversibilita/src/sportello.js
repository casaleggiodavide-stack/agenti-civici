// «Raccontalo al Polpo» per Pensione di reversibilità: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il tono è quello del lutto: frasi brevi, solo i fatti e le date, niente battute.

const MORTE = ['e morto', 'e morta', 'morto ', 'morta ', 'mancat', 'a mancare', 'decedut', 'decesso', 'scompars', 'ci ha lasciat', 'perso mio', 'perso mia', 'vedov', 'morte'];
const CONIUGI = { si: 'coniuge o unione civile', separato: 'coniuge separato', risposato: 'ti sei risposato o risposata', convivente: 'conviventi, senza matrimonio', no: 'non era sposato' };

export default {
  strumento: 'reversibilita',
  nome: 'Pensione di reversibilità',
  chiave: 'reversibilita-v1',
  peso: 2, // parole molto specifiche: «reversibilità» detta una volta deve battere «è morto» dell'eredità
  parole: ['reversibilita', 'la reversibilita', 'di reversibilita', 'pensione di reversibilita', 'pensione ai superstiti', 'superstit', 'pensione indiretta', 'reversibile',
    'rimasta vedova', 'rimasto vedovo', 'sono vedova', 'sono vedovo', 'orfan', 'pensione di mio marito', 'pensione di mia moglie', 'pensione del marito', 'pensione della moglie',
    'pensione di mio padre', 'pensione di mia madre', 'pensione di mio papa', 'pensione del papa', 'pensione della mamma', 'pensione del defunto', 'tabella f', 'quota dell\'ex', 'quota della ex', 'quota del ex'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore: String(valore), campi: [id] }); };

    // chi era: pensionato o lavoratore
    const defunto = L.opzione(x, [
      ['lavoratore', ['pensione indiretta', 'non era ancora in pensione', 'non era in pensione', 'lavorava ancora', 'ancora lavorava', 'stava ancora lavorando', 'lavorava in', 'lavorava come', 'mentre lavorava', 'era un lavoratore', 'era una lavoratrice']],
      ['pensionato', ['era in pensione', 'era pensionat', 'pensionato', 'pensionata', 'prendeva la pensione', 'prendeva di pensione', 'la sua pensione', 'sua pensione', 'pensione di mio', 'pensione di mia', 'pensione del', 'pensione della', 'reversibilita']],
    ]);
    metti('defunto', defunto, 'Chi è mancato', defunto === 'lavoratore' ? 'lavorava, non era in pensione' : 'era in pensione');

    // la data della morte
    const d = L.date(x, { oggi: c.oggi });
    const morte = d.find((y) => L.vicino(x, y.i, MORTE, 40, 20) && !L.vicino(x, y.i, ['domanda'], 25, 5));
    metti('data_decesso', morte?.iso, 'Data della morte', morte && L.lungo(morte.iso));

    // il coniuge (chi scrive) e l'ex coniuge
    const ex = L.ce(x, 'ex marito', 'ex moglie', 'divorziat', 'divorzio');
    const p = L.parente(x.replace(/ ex (marito|moglie)/g, ' ex-$1'));
    let coniuge = null;
    if (L.ce(x, 'mi sono risposat', 'risposata', 'risposato') && !ex) coniuge = 'risposato';
    else if (L.ce(x, 'convivevo', 'conviveva', 'conviventi', 'convivente', 'il mio compagno', 'la mia compagna', 'mio compagno', 'mia compagna')) coniuge = 'convivente';
    else if (L.ce(x, 'separat') && !ex) coniuge = 'separato';
    else if (ex && L.ce(x, 'si era risposat', 'si e risposat', 'nuova moglie', 'nuovo marito', 'risposato', 'risposata', 'seconda moglie', 'secondo marito')) coniuge = 'si';
    else if (!ex && (p?.id === 'coniuge' || L.ce(x, 'vedova', 'vedovo', 'unione civile', 'unita civilmente', 'unito civilmente'))) coniuge = 'si';
    else if (['padre', 'madre'].includes(p?.id) && new RegExp(` (${p.id === 'padre' ? 'mia madre|mia mamma' : 'mio padre|mio papa|babbo'}) (e viva|e vivo|e ancora|vive|sta)`).test(x)) coniuge = 'si';
    else if (L.ce(x, 'non era sposat', 'non si era mai sposat', 'era single', 'celibe', 'nubile')) coniuge = 'no';
    metti('coniuge', coniuge, 'Coniuge', CONIUGI[coniuge]);
    if (ex) {
      const assegno = L.siNo(x, ['assegno di divorzio', 'assegno divorzile', 'assegno di mantenimento', 'mi passava l\'assegno', 'mi passava un assegno', 'ho l\'assegno', 'prendo l\'assegno', 'con assegno'], ['senza assegno', 'nessun assegno', 'non ho l\'assegno', 'non prendevo l\'assegno', 'non mi passava']);
      if (assegno !== null) metti('divorziato', assegno ? 'assegno' : 'senza_assegno', 'Ex coniuge divorziato', assegno ? 'con l\'assegno di divorzio' : 'senza assegno');
    }

    // i figli
    const n = L.conta(x, 'figli');
    const eta = L.eta(x);
    const orfano = ['padre', 'madre'].includes(p?.id) || L.ce(x, 'orfan');
    if (orfano && eta !== null) {
      if (eta < 18) metti('figli_minori', 1, 'Figli minorenni', 1);
      else if (eta <= 26 && L.ce(x, 'universita', 'studio', 'studente', 'studentessa', 'scuola', 'liceo', 'iscritt')) metti('figli_studenti', 1, 'Figli studenti', 1);
    } else if (n !== null && (L.ce(x, 'minorenn', 'piccol', 'bambin', 'ancora a scuola', 'alle elementari', 'alle medie') || (eta !== null && eta < 18))) metti('figli_minori', n, 'Figli minorenni', n);
    if (L.ce(x, 'non avevamo figli', 'non aveva figli', 'senza figli', 'nessun figlio', 'figli sono grandi', 'figli grandi', 'figli ormai grandi')) { metti('figli_minori', 0, 'Figli minorenni', 0); r.figli_studenti = 0; r.figli_inabili = 0; g[g.length - 1].campi.push('figli_studenti', 'figli_inabili'); }
    if (L.ce(x, 'figlio disabile', 'figlia disabile', 'figlio inabile', 'figlia inabile', 'figlio invalido', 'figlia invalida')) metti('figli_inabili', 1, 'Figli inabili a carico', 1);

    // genitori che restano: «nostro figlio è morto»
    if (L.ce(x, 'nostro figlio', 'nostra figlia') && MORTE.some((m) => x.includes(m))) metti('genitori', 2, 'Genitori', 2);

    // contributi del lavoratore
    const anni = x.match(/ (\d{1,2}) anni di contribut/);
    if (anni) metti('contributi_anni', Number(anni[1]), 'Anni di contributi', `${anni[1]} anni`);

    // soldi: la pensione lorda del defunto e il reddito annuo di chi resta
    for (const s of L.soldi(x)) {
      const dopo = x.slice(s.i, s.i + 40);
      if (r.pensione_lorda === undefined && /lord/.test(dopo) && L.vicino(x, s.i, ['pensione', 'prendeva'], 40, 40) && !L.vicino(x, s.i, ['all\'anno', 'l\'anno', 'annu'], 5, 30)) metti(r.defunto === 'lavoratore' ? 'pensione_lorda_ind' : 'pensione_lorda', s.euro, 'Pensione lorda al mese', L.euro(s.euro));
      else if (r.reddito_superstite === undefined && L.vicino(x, s.i, ['all\'anno', 'l\'anno', 'annu', 'reddito', 'guadagno', 'io prendo', 'dichiaro'], 30, 30) && s.euro >= 1000) metti('reddito_superstite', s.euro, 'Il tuo reddito annuo', L.euro(s.euro));
    }

    // la domanda all'INPS
    const fatta = L.siNo(x, ['ho fatto la domanda', 'ho presentato la domanda', 'fatto domanda', 'presentato domanda', 'domanda presentata', 'domanda fatta', 'ho chiesto la reversibilita', 'ho fatto richiesta'], ['non ho ancora fatto', 'non ho fatto la domanda', 'devo fare la domanda', 'come faccio la domanda', 'come si fa la domanda']);
    if (fatta !== null) metti('domanda_fatta', fatta, 'Domanda all\'INPS', fatta ? 'già fatta' : 'da fare');
    if (fatta) {
      const dd = d.find((y) => L.vicino(x, y.i, ['domanda', 'richiesta', 'presentat'], 40, 10) && y !== morte);
      metti('data_domanda', dd?.iso, 'Data della domanda', dd && L.lungo(dd.iso));
      if (L.ce(x, 'non mi hanno ancora risposto', 'non mi hanno risposto', 'nessuna risposta', 'non risponde', 'non rispondono', 'ancora niente', 'tutto fermo', 'e ferma', 'e ancora in lavorazione', 'sto ancora aspettando', 'aspetto ancora', 'sollecit')) metti('risposta_inps', false, 'Risposta dell\'INPS', 'non ancora');
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const quando = r.data_decesso ? ` il ${L.lungo(r.data_decesso)}` : '';
    if (r.domanda_fatta && r.risposta_inps === false) return `Hai fatto la domanda${r.data_domanda ? ` il ${L.lungo(r.data_domanda)}` : ''} e l'INPS non ha ancora risposto: vediamo i tempi e il sollecito.`;
    if (r.coniuge === 'risposato') return 'Ti sei risposato o risposata: vediamo cosa succede alla reversibilità.';
    if (r.coniuge === 'convivente') return 'Eravate conviventi: vediamo cosa prevede la legge.';
    if (r.divorziato) return 'C\'è un ex coniuge divorziato: vediamo chi ha diritto alla reversibilità.';
    if (r.defunto === 'lavoratore') return `È mancato un lavoratore non ancora in pensione${quando}: vediamo la pensione indiretta.`;
    if (r.coniuge === 'si') return `Ci dispiace. È mancato il tuo coniuge${quando}: vediamo la pensione di reversibilità.`;
    return 'Ci dispiace. Vediamo chi ha diritto alla pensione ai superstiti.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'defunto', quando: (r) => !r.defunto },
    { id: 'data_decesso', testo: 'In che giorno è mancato o mancata? La pensione parte dal mese dopo.', quando: (r) => !r.data_decesso },
    { id: 'coniuge', quando: (r) => !r.coniuge && !r.genitori },
    { id: 'pensione_lorda', testo: 'Quanto era la pensione lorda al mese? (dal cedolino)', segnaposto: 'es. 1.450', quando: (r) => r.defunto === 'pensionato' && r.pensione_lorda === undefined },
  ],

  async scoperte(r, L, c) {
    if (!r.defunto && !r.coniuge && !r.domanda_fatta) return [];
    const { valutaReversibilita, FONTI, euro, perc } = await import('./regole.js');
    const e = valutaReversibilita({ defunto: 'pensionato', ...r }, { oggi: c.oggi });
    const norma = (id) => FONTI.regole[id]?.norma.titolo || '';
    const out = [];
    if (e.verdetto.tono === 'no') {
      out.push({ tono: 'info', titolo: `${e.verdetto.titolo}.`, testo: e.verdetto.testo.split(/(?<=\.) /)[0], fonte: norma(r.coniuge === 'convivente' ? 'unione_civile' : e.tipo === 'indiretta' ? 'indiretta' : 'superstiti') });
      return out;
    }
    if (e.nuove_nozze) out.push({ tono: 'forse', titolo: 'Chi si risposa perde la pensione ai superstiti.', testo: `Riceve una volta sola due annualità della sua quota: circa ${euro(e.nuove_nozze.una_tantum)} lordi.`, fonte: norma('nuove_nozze') });
    else if (e.beneficiari.length) {
      const lista = e.beneficiari.map((b) => `${b.etichetta.toLowerCase()} ${perc(b.aliquota)}`).join(', ');
      out.push({ tono: 'si', titolo: e.totale_mensile !== null ? `Circa ${euro(e.totale_mensile)} lordi al mese.` : `Il ${perc(e.aliquota_totale)} della pensione.`, testo: `${r.defunto ? '' : 'Se era in pensione o aveva i contributi richiesti. '}Le quote: ${lista}.${e.beneficiari.some((b) => b.ridotto_ciascuno !== null && b.ridotto_ciascuno < b.mensile_ciascuno) ? ' Già ridotta per i tuoi redditi.' : ''}`, fonte: norma(e.beneficiari.some((b) => b.chi === 'coniuge') ? 'aliquote' : 'soli_figli') });
    }
    if (e.divorziato?.esito === 'tribunale') out.push({ tono: 'info', titolo: 'La quota dell\'ex coniuge la decide il tribunale.', testo: 'Conta la durata del matrimonio: non facciamo stime.', fonte: norma('divorziato_tribunale') });
    if (e.termine?.passato && !e.termine.risposta) out.push({ tono: 'forse', titolo: `Il termine per l'INPS è scaduto ${/^(8|11) /.test(L.lungo(e.termine.data)) ? 'l\'' : 'il '}${L.lungo(e.termine.data)}.`, testo: `${e.termine.giorni} giorni dalla domanda: puoi mandare il sollecito, che ti prepariamo noi.`, fonte: norma('termini') });
    else if (e.decorrenza) out.push({ tono: 'info', titolo: `Decorre dal ${L.lungo(e.decorrenza)}.`, testo: e.prescrizione?.persi ? 'Sono passati più di cinque anni: i mesi più vecchi sono prescritti.' : 'Gli arretrati si pagano da lì, ma i mesi più vecchi di cinque anni si perdono.', fonte: norma('decorrenza') });
    return out.slice(0, 3);
  },

  esempi: [
    ['e morto mio marito il 3 novembre, era in pensione, mi spetta la reversibilita?', { defunto: 'pensionato', data_decesso: 'AAAA-11-03', coniuge: 'si' }],
    ['sono rimasta vedova, mio marito prendeva 1.800 euro lordi di pensione, quanto mi spetta di reversibilita? io guadagno 25.000 euro l\'anno', { coniuge: 'si', defunto: 'pensionato', pensione_lorda: 1800, reddito_superstite: 25000 }],
    ['mia moglie lavorava ancora, aveva 20 anni di contributi, abbiamo due figli minorenni: ci spetta la pensione indiretta?', { defunto: 'lavoratore', coniuge: 'si', contributi_anni: 20, figli_minori: 2 }],
    ['e morto mio padre, ho 16 anni, prendo la pensione di reversibilita da orfano?', { figli_minori: 1 }],
    ['mio papa e mancato il 12 ottobre, era pensionato, io ho 23 anni e studio all\'universita, mi tocca la sua reversibilita?', { defunto: 'pensionato', data_decesso: 'AAAA-10-12', figli_studenti: 1 }],
    ['e morto il mio ex marito, ho l\'assegno di divorzio, mi spetta una parte della reversibilita? lui si era risposato', { divorziato: 'assegno', coniuge: 'si' }],
    ['ho fatto la domanda di reversibilita all\'inps il 10 luglio e non mi hanno ancora risposto, come sollecito?', { domanda_fatta: true, data_domanda: 'AAAA-07-10', risposta_inps: false }],
    ['convivevo con il mio compagno da 20 anni, ho diritto alla pensione di reversibilita?', { coniuge: 'convivente' }],
    ['mi sono risposata, perdo la reversibilita di mio marito?', { coniuge: 'risposato' }],
    ['quanto mi tagliano la reversibilita se ho un reddito di 30.000 euro l\'anno? sono vedova', { coniuge: 'si', reddito_superstite: 30000 }],
    ['pensione ai superstiti: nostro figlio e morto, non era sposato e lavorava come operaio', { genitori: 2, coniuge: 'no', defunto: 'lavoratore' }],
  ],
};
