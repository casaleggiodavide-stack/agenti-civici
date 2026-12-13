// «Raccontalo al Polpo» per Il mio ISEE: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Si leggono solo numeri e scelte (persone, figli, casa, affitto, cambiamenti): mai nomi, codici fiscali o importi personali dei redditi.

const CAPOLUOGHI = ['072006', '037006', '118006', '087015', '048017', '010025', '083048', '015146', '063049', '082053', '080063', '058091', '112050', '001272', '027042'];
const EVENTI = { lavoro_indeterminato: 'lavoro perso o ridotto', termine: 'contratto a termine finito', autonomo: 'partita IVA chiusa', trattamenti: 'sostegno finito', calo: 'redditi scesi' };
const CASE = { proprieta: 'di proprietà', affitto: 'in affitto', altro: 'in comodato o altro' };

export default {
  strumento: 'isee',
  nome: 'Il mio ISEE: stima e cosa cambia',
  chiave: 'isee-v1',
  ancora: (r) => (r.comune_casa && r.comune_casa !== 'altro' ? `istat=${r.comune_casa}` : ''),
  peso: 2,
  parole: [
    'isee corrente', 'calcolare l\'isee', 'calcolare isee', 'calcolo dell\'isee', 'calcolo isee', 'calcola l\'isee', 'stima dell\'isee', 'stimare l\'isee', 'simulare l\'isee', 'simulazione isee',
    'quanto viene l\'isee', 'viene l\'isee', 'verrebbe l\'isee', 'quanto mi viene l\'isee', 'quanto mi verrebbe l\'isee', 'quanto sara il mio isee', 'quanto e il mio isee', 'come si calcola l\'isee', 'come viene calcolato l\'isee',
    'rifare l\'isee', 'rinnovare l\'isee', 'aggiornare l\'isee', 'fare l\'isee', 'fare il nuovo isee', 'nuovo isee', 'isee scadut', 'isee scade', 'scadenza dell\'isee', 'scadenza isee', 'isee 2027',
    ' dsu', 'dichiarazione sostitutiva unica', 'attestazione isee', 'attestazione dell\'isee', 'difformit', 'omission', 'isee precompilat', 'dsu precompilata',
    'scala di equivalenza', 'giacenza media', 'patrimonio mobiliare', 'isee ordinario', 'isee troppo alto', 'abbassare l\'isee', 'isee piu basso', 'isee al caf', 'titoli di stato nell\'isee', 'btp nell\'isee',
  ],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore: String(valore), campi: [id] }); };

    const a = x.match(/ (?:isee|dsu)(?: del| per il)? (2026|2027)(?= )/);
    if (a) metti('anno', a[1], 'Anno della DSU', a[1]);

    const n = x.match(/ siamo (?:in )?(\d+|due|tre|quattro|cinque|sei|sette|otto)(?: persone| in famiglia| nel nucleo)?(?= )/) || x.match(/ (?:famiglia|nucleo) (?:familiare )?(?:di|da) (\d+|due|tre|quattro|cinque|sei|sette|otto) (?:persone|componenti)/);
    const comp = n ? L.numero(n[1]) : L.ce(x, 'vivo da solo', 'vivo da sola', 'sono solo nel nucleo', 'sono sola nel nucleo') ? 1 : null;
    if (comp && comp >= 1 && comp <= 20) metti('componenti', comp, 'Persone nel nucleo', comp);

    const f = L.conta(x, 'figli') ?? L.conta(x, 'figlio') ?? L.conta(x, 'bambini') ?? (L.ce(x, 'un figlio', 'una figlia', 'mio figlio', 'mia figlia') ? 1 : null);
    if (f !== null && f >= 0 && f <= 15) metti('figli', f, 'Figli', f);
    if (L.ce(x, 'neonat', 'appena nato', 'appena nata', 'mesi di vita') || x.match(/ (?:bambin[oa]|figli[oa]) di (?:\d+ mesi|un anno|1 anno|due anni|2 anni)(?= )/)) {
      metti('figli_sotto3', 1, 'Figli sotto i 3 anni', 'almeno uno');
      if (r.figli === undefined) metti('figli', 1, 'Figli', 1);
      metti('figli_minori', Math.max(1, r.figli_minori || 0), 'Figli minorenni', 'almeno uno');
    }
    if (L.ce(x, 'mamma sola', 'madre sola', 'papa solo', 'padre solo', 'genitore solo', 'mamma single', 'separata con', 'separato con')) metti('genitori', 'uno', 'Genitori nel nucleo', 'uno solo');

    const casa = L.opzione(x, [
      ['affitto', ['in affitto', 'pago l\'affitto', 'affitto di', 'canone']],
      ['proprieta', ['casa di proprieta', 'casa mia', 'prima casa', 'mutuo', 'proprietari']],
      ['altro', ['comodato', 'ospite da', 'ospiti da', 'vivo dai miei', 'senza contratto']],
    ]);
    metti('casa', casa, 'Casa', CASE[casa]);
    if (casa === 'affitto') {
      const s = L.soldi(x).find((s) => L.vicino(x, s.i, ['affitto', 'canone'], 30, 25));
      if (s) {
        const mese = L.vicino(x, s.i, ['al mese', 'mensil'], 5, 25) || s.euro < 2500;
        metti('canone', mese ? s.euro * 12 : s.euro, 'Affitto annuo', L.euro(mese ? s.euro * 12 : s.euro));
      }
    }
    const t = L.soldi(x).find((s) => L.vicino(x, s.i, ['btp', 'bot ', 'titoli di stato', 'buoni postali', 'buoni fruttiferi', 'libretto postale'], 35, 30));
    if (t) metti('titoli_stato', t.euro, 'Titoli di Stato e buoni postali', L.euro(t.euro));

    const evento = L.opzione(x, [
      ['autonomo', ['chiuso la partita iva', 'chiusa la partita iva', 'chiuso l\'attivita', 'chiusa l\'attivita', 'cessato l\'attivita', 'chiuso il negozio']],
      ['termine', ['contratto a termine', 'tempo determinato', 'contratto e scaduto', 'contratto scaduto', 'non mi hanno rinnovato']],
      ['trattamenti', ['finita la naspi', 'naspi finita', 'naspi e finita', 'finita la cassa integrazione', 'non prendo piu la naspi', 'finito l\'assegno']],
      ['lavoro_indeterminato', ['perso il lavoro', 'licenziat', 'cassa integrazione', 'ridotto l\'orario', 'part time forzato', 'sospeso dal lavoro']],
      ['calo', ['guadagno meno', 'guadagniamo meno', 'redditi sono scesi', 'reddito e sceso', 'reddito sceso', 'calo del reddito', 'calato il reddito']],
    ]);
    metti('evento', evento, 'Cosa è cambiato', EVENTI[evento]);
    if (evento && evento !== 'calo') {
      const d = L.date(x, { oggi: c.oggi })[0];
      if (d) metti('data_evento', d.iso, 'Quando', L.breve(d.iso));
    }
    if (L.ce(x, 'difformit', 'omission')) {
      metti('difformita', 'si', 'Attestazione', 'con difformità');
      const tipo = L.opzione(x, [['miei', ['conto', 'giacenza', 'saldo', 'carta', 'auto', 'veicol', 'immobil']], ['archivi', ['reddit', '730', 'certificazione unica', 'naspi', 'trattament']]]);
      metti('tipo_difformita', tipo, 'Su quali dati', tipo === 'miei' ? 'scritti da te' : 'presi dagli archivi');
    }
    const cm = c.comuni.find((x) => CAPOLUOGHI.includes(x.istat));
    if (cm && r.casa === 'proprieta') metti('comune_casa', cm.istat, 'Comune', cm.nome);
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const p = [];
    if (r.evento) p.push(`Vuoi capire se conviene l'ISEE corrente (${EVENTI[r.evento]})`);
    else if (r.difformita === 'si') p.push('La tua attestazione ISEE segnala difformità');
    else p.push('Vuoi stimare il tuo ISEE');
    if (r.componenti) p.push(`nucleo di ${r.componenti}`);
    if (r.casa) p.push(`casa ${CASE[r.casa]}`);
    return `${p.join(', ')}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'anno', quando: (r) => !r.anno && !r.evento },
    { id: 'componenti', testo: 'Quante persone ci sono nel nucleo, tu compreso?', segnaposto: 'es. 4', quando: (r) => !r.difformita },
    { id: 'casa', quando: (r) => !r.difformita },
    { id: 'data_evento', testo: 'Quando è cambiato il lavoro? Per l\'ISEE corrente deve essere dopo il 1° gennaio dell\'anno dei redditi.', quando: (r) => ['lavoro_indeterminato', 'termine', 'autonomo', 'trattamenti'].includes(r.evento) },
  ],

  async scoperte(r, L, c) {
    const m = await import('./regole.js');
    const R = m.FONTI.regole;
    const out = [];
    if (r.evento) {
      const base = { isee: 0, isr: { lordo: 0, affitto: 0, totale: 0 }, isp: { totale: 0 }, scala: { totale: 1 } };
      const k = m.iseeCorrente({ anno: r.anno || '2027', ...r }, base, { oggi: c.oggi });
      if (k.condizione === true) out.push({ tono: 'si', titolo: 'Il tuo caso è tra quelli dell\'ISEE corrente.', testo: `Si calcola con i redditi degli ultimi 12 mesi e vale ${k.dueMesi ? 'sei mesi; se il lavoro cambia ancora va aggiornato entro due mesi' : 'sei mesi'}.`, fonte: R.corrente.norma.titolo });
      else if (k.condizione === false) out.push({ tono: 'forse', titolo: 'Con questa data l\'evento non basta.', testo: k.motivi[0] || '', fonte: R.corrente.norma.titolo });
      else out.push({ tono: 'info', titolo: 'L\'ISEE corrente si chiede se il reddito cambia di più del 25% o se cambia il lavoro.', testo: 'Nello strumento metti i redditi di prima e degli ultimi 12 mesi: ti diciamo se conviene.', fonte: R.corrente.norma.titolo });
    }
    if (r.difformita === 'si') {
      const d = m.difformita(r);
      out.push({ tono: 'info', titolo: `${d.passi[1].titolo}.`, testo: d.passi[1].testo, fonte: R[d.passi[1].fonte].norma.titolo });
    }
    if (r.casa === 'proprieta') {
      const figli = Number(r.figli) || 0;
      const cap = Boolean(r.comune_casa && m.capoluogo(r.comune_casa));
      out.push({ tono: 'info', titolo: `La casa in cui vivi non conta fino a ${L.euro(m.sogliaCasa('ordinario', figli))}; per Assegno unico e bonus per i figli fino a ${L.euro(m.sogliaCasa('familiari', figli, cap))}.`, testo: 'Sopra la soglia conta per due terzi della parte in più, al netto del mutuo.', fonte: `${R.casa.norma.titolo}; ${R.familiari_2026.norma.titolo}` });
    } else if (r.casa === 'affitto') {
      const figli = Number(r.figli) || 0;
      const tetto = R.affitto.numeri.tetto + R.affitto.numeri.per_figlio_oltre_secondo * Math.max(0, figli - 2);
      out.push({ tono: 'info', titolo: `L'affitto si toglie dai redditi fino a ${L.euro(tetto)} l'anno.`, testo: 'Serve un contratto registrato.', fonte: R.affitto.norma.titolo });
    }
    if (r.componenti && out.length < 3) {
      const s = m.scala({ ...r, genitori: r.genitori || 'due', lavoro_due: 'nessuno', lavoro_solo: false, altro_genitore: 'presente' });
      out.push({ tono: 'info', titolo: `Con ${r.componenti} ${r.componenti === 1 ? 'persona' : 'persone'} la scala di equivalenza parte da ${String(s.base).replace('.', ',')}.`, testo: `L'ISEE è la somma di redditi e del 20% del patrimonio, divisa per la scala. Dai risparmi si tolgono ${L.euro(m.franchigiaMobiliare(r.componenti, Number(r.figli) || 0))}.`, fonte: R.scala.norma.titolo });
    }
    if (!out.length) {
      const s = m.scadenze({ anno: r.anno || '2027' }, { oggi: c.oggi })[0];
      out.push({ tono: 'info', titolo: `La DSU vale fino al ${L.lungo(s.data)}.`, testo: 'Si fa gratis online con la precompilata dell\'INPS o al CAF.', fonte: R.validita.norma.titolo });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['vorrei calcolare l\'isee prima di andare al caf, siamo in 4 con due figli e casa di proprieta con mutuo', { componenti: 4, figli: 2, casa: 'proprieta' }],
    ['ho perso il lavoro a settembre, conviene fare l\'isee corrente?', { evento: 'lavoro_indeterminato' }],
    ['mi hanno licenziato il 30 settembre, posso fare l\'isee corrente per abbassarlo?', { evento: 'lavoro_indeterminato', data_evento: 'AAAA-09-30' }],
    ['l\'attestazione isee mi segnala delle difformita sul saldo del conto', { difformita: 'si', tipo_difformita: 'miei' }],
    ['quanto mi viene l\'isee? mamma sola con un figlio, in affitto a 550 euro al mese', { figli: 1, genitori: 'uno', casa: 'affitto', canone: 6600 }],
    ['ho 40.000 euro di btp, contano nel calcolo dell\'isee?', { titoli_stato: 40000 }],
    ['il mio isee scade il 31 dicembre, quando devo rifare la dsu per il 2027?', { anno: '2027' }],
    ['ho chiuso la partita iva a marzo e guadagno meno, isee corrente si puo fare?', { evento: 'autonomo' }],
    ['come si calcola l\'isee con la scala di equivalenza? siamo 3 persone', { componenti: 3 }],
    ['abitiamo a Milano in una casa di proprieta, siamo in tre, vorrei stimare l\'isee', { componenti: 3, casa: 'proprieta', comune_casa: '015146' }],
    ['isee precompilato o al caf? quale conviene, vivo da sola in affitto', { componenti: 1, casa: 'affitto' }],
  ],
};
