// «Raccontalo al Polpo» per Una cartella o un avviso da pagare: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const ATTI = { cartella: 'Cartella di pagamento', addebito_inps: 'Avviso di addebito INPS', accertamento: 'Accertamento dell\'Agenzia delle Entrate', accertamento_locale: 'Accertamento del Comune o della Regione', ingiunzione: 'Ingiunzione di pagamento', intimazione: 'Intimazione o sollecito' };
const MATERIE = { imposte: 'imposte statali', contributi: 'contributi INPS', multe: 'multa', tributi_locali: 'IMU o TARI', bollo: 'bollo auto' };
const FRASE = { cartella: 'una cartella di pagamento', addebito_inps: 'un avviso di addebito dell\'INPS', accertamento: 'un avviso di accertamento dell\'Agenzia delle Entrate', accertamento_locale: 'un avviso di accertamento del Comune o della Regione', ingiunzione: 'un\'ingiunzione di pagamento', intimazione: 'un\'intimazione o un sollecito' };
const PER = { imposte: 'imposte statali', contributi: 'contributi INPS', multe: 'una multa', tributi_locali: 'IMU o TARI', bollo: 'il bollo auto' };
const PAGATO = { no: 'no', tutto_prima: 'già tutto, prima dell\'atto', parte: 'in parte', rate: 'a rate' };

export default {
  strumento: 'cartelle',
  nome: 'Una cartella o un avviso da pagare',
  chiave: 'cartelle-v1',
  parole: ['cartella esattoriale', 'cartelle esattoriali', 'cartella di pagamento', 'una cartella', 'cartelle', 'agenzia delle entrate riscossione', 'agenzia entrate riscossione', 'riscossione', 'equitalia', 'avviso di addebito', 'avviso di accertamento', 'ingiunzione', 'intimazione', 'sollecito di pagamento', 'rottamazione', 'rateizza', 'sospensione legale', 'sgravio', 'fermo amministrativo', 'ganasce', 'pignora', 'prescritt', 'bollo non pagato', 'bollo auto non pagato'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const locale = L.ce(x, ' comune', ' tari', ' imu', '\'imu', '\'imposta municipale', 'tassa rifiuti', 'regione', 'bollo');
    const atto = L.ce(x, 'avviso di addebito', 'addebito inps', 'avviso dell\'inps', 'avviso inps') ? 'addebito_inps'
      : L.ce(x, 'intimazione', 'sollecito') ? 'intimazione'
      : L.ce(x, 'ingiunzione') ? 'ingiunzione'
      : L.ce(x, 'accertamento') ? (locale ? 'accertamento_locale' : 'accertamento')
      : L.ce(x, 'cartell', 'equitalia', 'riscossione') ? 'cartella' : null;
    metti('tipo_atto', atto, 'Atto', ATTI[atto]);

    if (!['addebito_inps', 'accertamento'].includes(atto)) {
      const m = L.opzione(x, [
        ['bollo', ['bollo']],
        ['multe', [' multa', ' multe', 'verbale', 'autovelox', 'contravvenzion', 'sanzione amministrativa', 'codice della strada']],
        ['tributi_locali', [' imu', '\'imu', ' tari', 'tassa rifiuti', 'tassa sui rifiuti', 'tassa della spazzatura', ' tasi']],
        ['contributi', ['contribut', 'inps']],
        ['imposte', ['irpef', ' iva ', '\'iva ', 'imposta di registro', 'dichiarazione dei redditi', ' 730', 'unico']],
      ]);
      metti('materia', m, 'Per', MATERIE[m]);
    }

    const date = L.date(x, { oggi: c.oggi });
    const not = date.find((d) => L.vicino(x, d.i, ['arrivat', 'notificat', 'ricevut', 'consegnat', 'raccomandata', ' pec', 'postino', 'messo'], 40, 15)) || date[0];
    metti('data_notifica', not?.iso, 'Arrivato il', not && L.breve(not.iso));
    const viol = r.materia === 'multe' ? date.find((d) => d !== not && L.vicino(x, d.i, ['multa', 'verbale', 'violazione', 'presa'], 30, 5)) : null;
    metti('data_violazione', viol?.iso, 'Multa del', viol && L.breve(viol.iso));

    const anno = x.match(/ (?:del|dell'anno|anno|per il|relativ[ao] al|bollo|tari|imu|irpef|multa|tasse|contributi) (19[89]\d|20[0-2]\d)(?= )/);
    const a = anno && +anno[1] <= +c.oggi.slice(0, 4) ? +anno[1] : null;
    metti('anno', a, 'Anno del debito', a);

    const e = L.soldi(x)[0];
    metti('importo', e?.euro, 'Importo', e && L.euro(e.euro));

    const pagato = L.ce(x, 'non ho pagato', 'mai pagat', 'non l\'ho pagat', 'non l\'ho ancora pagat', 'ancora da pagare') ? 'no'
      : L.ce(x, 'sto pagando a rate', 'pago a rate', 'sto pagando le rate', 'ho la rateizzazione') ? 'rate'
      : L.ce(x, 'pagato una parte', 'pagato in parte', 'pagata in parte', 'pagato solo una parte') ? 'parte'
      : L.ce(x, 'gia pagat', 'l\'avevo pagat', 'avevo pagato', 'pagato tutto', 'ho la ricevuta') ? 'tutto_prima' : null;
    metti('pagato', pagato, 'Pagato', PAGATO[pagato]);

    const prima = L.ce(x, 'prima volta', 'mai ricevuto niente', 'mai arrivato niente', 'non mi era mai arrivat', 'non ho mai ricevuto', 'e il primo', 'nessun avviso prima', 'nessun sollecito') ? 'no'
      : L.ce(x, 'mi era gia arrivat', 'avevo gia ricevuto', 'gia ricevuto un', 'dopo la cartella', 'dopo un sollecito') ? 'si' : null;
    metti('atti_prima', prima, 'Atti prima', prima === 'no' ? 'nessuno' : 'sì');
    if (r.materia === 'multe') {
      const verb = L.siNo(x, ['il verbale mi era arrivato', 'avevo ricevuto la multa', 'avevo ricevuto il verbale'], ['mai ricevuto il verbale', 'mai ricevuto la multa', 'verbale mai arrivato', 'multa mai arrivata', 'non mi era mai arrivat', 'non mi era arrivata la multa', 'non mi era arrivato il verbale', 'mai arrivata la multa']);
      metti('verbale_notificato', verb ?? undefined, 'Verbale ricevuto', verb ? 'sì' : 'no');
    }
    const ann = L.opzione(x, [['sgravio', ['sgravio', 'annullato dal comune', 'annullata dal comune', 'in autotutela']], ['sentenza', ['sentenza']]]);
    metti('annullato', ann, 'Annullato', { sgravio: 'con sgravio', sentenza: 'da una sentenza' }[ann]);
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const cosa = FRASE[r.tipo_atto] || 'un atto da pagare';
    const f = ['cartella', 'ingiunzione', 'intimazione'].includes(r.tipo_atto);
    return `Ti è arrivat${f ? 'a' : 'o'} ${cosa}${r.materia ? ` per ${PER[r.materia]}` : ''}${r.anno ? ` del ${r.anno}` : ''}${r.importo ? `, da ${L.euro(r.importo)}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tipo_atto', testo: 'Che cosa ti è arrivato? Il nome è scritto in alto.' },
    { id: 'data_notifica', testo: 'In che giorno ti è stato consegnato? Da lì partono tutti i termini.' },
    { id: 'materia' },
    { id: 'anno', testo: 'Di che anno è il debito? Serve per la prescrizione.' },
  ],

  async scoperte(r, L, c) {
    if (!r.tipo_atto) return [];
    const { valutaCartella, FONTI } = await import('./regole.js');
    const e = valutaCartella(r, { oggi: c.oggi });
    const norma = (id) => FONTI.regole[id]?.norma.titolo || '';
    const out = [];
    const p = e.prescrizione;
    if (p && p.esito === 'possibile') out.push({ tono: 'si', titolo: `Il debito potrebbe essere prescritto (${p.anni} anni).`, testo: 'Vale solo se nel frattempo non ti è arrivato altro e non hai chiesto le rate: lo strumento fa il conto.', fonte: norma(p.regola) });
    const fonteScadenza = (s) => {
      if (s.tipo === 'pagamento') return norma(e.pagamento?.regola);
      if (s.tipo === 'sospensione') return norma('sospensione_legale');
      const via = (e.vie || []).find((v) => v.scadenza === s.data);
      return norma(via?.id) || norma(via?.fonti?.[0]);
    };
    const prossime = (e.scadenze || []).filter((s) => !s.scaduta).sort((a, b) => a.data.localeCompare(b.data));
    // prima il termine per contestare (o per la sospensione), poi quello per pagare
    const ordinate = [...prossime.filter((s) => s.tipo !== 'pagamento'), ...prossime.filter((s) => s.tipo === 'pagamento')];
    for (const s of ordinate) {
      if (out.length >= 3) break;
      if (s.tipo === 'sospensione' && !(p && p.esito === 'possibile')) continue;
      out.push({ tono: s.tipo === 'pagamento' ? 'info' : 'forse', titolo: /^Ultimo giorno: /.test(s.titolo) ? `${s.titolo.slice(15, 16).toUpperCase()}${s.titolo.slice(16)}: ultimo giorno ${L.lungo(s.data)}.` : `${s.titolo}: ${L.lungo(s.data)}.`, testo: s.giorniMancanti ? `Mancano ${s.giorniMancanti} giorni.` : 'È oggi.', fonte: fonteScadenza(s) });
    }
    if (!out.length && e.verdetto && e.verdetto.tono !== 'dato') out.push({ tono: e.verdetto.tono === 'si' ? 'si' : 'forse', titolo: `${e.verdetto.titolo}.`, testo: String(e.verdetto.testo || '').split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0], fonte: e.fonti[0]?.titolo || '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['mi e arrivata una cartella esattoriale per il bollo del 2018, notificata il 25 novembre, 1.200 euro', { tipo_atto: 'cartella', materia: 'bollo', anno: 2018, data_notifica: 'AAAA-11-25', importo: 1200 }],
    ['cartella di equitalia per una multa del 2019 che non mi era mai arrivata', { tipo_atto: 'cartella', materia: 'multe', anno: 2019, verbale_notificato: false }],
    ['avviso di addebito inps ricevuto con pec il 1 dicembre', { tipo_atto: 'addebito_inps', data_notifica: 'AAAA-12-01' }],
    ['il comune mi ha mandato un avviso di accertamento della tari 2021', { tipo_atto: 'accertamento_locale', materia: 'tributi_locali', anno: 2021 }],
    ['agenzia delle entrate riscossione mi chiede 5.000 euro di irpef, posso rateizzare?', { tipo_atto: 'cartella', materia: 'imposte', importo: 5000 }],
    ['ingiunzione di pagamento del comune per l\'imu del 2017, avevo gia pagato tutto', { tipo_atto: 'ingiunzione', materia: 'tributi_locali', anno: 2017, pagato: 'tutto_prima' }],
    ['mi hanno messo il fermo amministrativo sulla macchina per delle cartelle vecchie', { tipo_atto: 'cartella' }],
    ['ho ricevuto un sollecito di pagamento ieri, sto pagando a rate', { tipo_atto: 'intimazione', pagato: 'rate' }],
    ['mi e arrivata una cartella per contributi del 2015, e la prima volta che mi arriva qualcosa', { tipo_atto: 'cartella', atti_prima: 'no', materia: 'contributi', anno: 2015 }],
  ],
};
