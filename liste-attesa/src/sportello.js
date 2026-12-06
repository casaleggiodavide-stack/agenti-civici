// «Raccontalo al Polpo» per La visita nei tempi: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Legge solo i dati della prenotazione (classe, date, cosa ha proposto il CUP): mai diagnosi o dati personali.

const CLASSI = { U: 'U, urgente', B: 'B, breve', D: 'D, differibile', P: 'P, programmata', nessuna: 'non indicata' };
const PROPOSTE = { data: 'una data', prelista: 'lista d\'attesa senza data', niente: 'niente, agende chiuse' };
const ESAMI = ['ecografia', 'risonanza', ' tac ', 'radiografia', 'mammografia', 'colonscopia', 'gastroscopia', 'elettrocardiogramma', ' ecg ', 'holter', 'ecocardio', 'moc ', 'densitometria', 'spirometria', 'esame', 'esami', 'doppler', 'elettromiografia'];
const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
const TRA = / tra (\d+|un|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta) (giorn[oi]|settiman[ae]|mes[ei]|ann[oi])(?= )/;
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const MESE = / (?:a|ad|per|nel mese di|a fine|a meta) (gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?: (\d{4}))?(?= )/;

export default {
  strumento: 'liste-attesa',
  nome: 'La visita nei tempi',
  chiave: 'liste-attesa-v1',
  parole: ['lista d\'attesa', 'liste d\'attesa', 'lista di attesa', 'liste di attesa', 'tempi d\'attesa', 'tempi di attesa', ' cup ', 'al cup', 'prenotazion', 'prenotare una visita', 'prima visita', 'visita specialistica', 'impegnativa', 'classe di priorita', 'priorita b', 'priorita d', 'priorita p', 'codice b', 'agende chiuse', 'agenda chiusa', 'mi hanno dato la data', 'mi hanno dato appuntamento', 'ecografia', 'risonanza', 'mammografia', 'colonscopia', 'gastroscopia', 'visita cardiologica', 'visita dermatologica', 'visita oculistica', 'visita di controllo', 'dal dermatologo', 'dal cardiologo', 'dall\'oculista', 'dal neurologo', 'dall\'ortopedico', 'percorso di tutela'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const sintomi = L.siNo(x, ['peggior', 'sto male', 'dolore forte', 'molto urgente', 'e urgente', 'ho paura che sia grave'], ['non e urgente', 'niente di urgente', 'non e niente di grave']);
    if (sintomi !== null) { r.sintomi = sintomi; g.push({ etichetta: 'Urgente', valore: sintomi ? 'sì: prima la salute' : 'no', campi: ['sintomi'] }); }

    // classe di priorità scritta sulla ricetta
    const m = x.match(/ (?:classe|priorita|codice|lettera)(?: di priorita)? ?([ubdp])(?= )/) || x.match(/ ricetta (?:con|in) ([ubdp])(?= )/);
    let classe = m ? m[1].toUpperCase() : L.opzione(x, [['B', ['priorita breve', 'classe breve', 'entro 10 giorni', 'entro dieci giorni']], ['D', ['differibile']], ['P', ['programmabile', 'programmata', 'entro 120 giorni']], ['nessuna', ['senza priorita', 'senza classe', 'nessuna classe', 'non c\'e la classe', 'non c\'e scritto']]]);
    const accesso = L.opzione(x, [['primo', ['prima visita', 'primo accesso', 'per la prima volta', 'primo esame', 'mai fatto']], ['successivo', ['visita di controllo', 'di controllo', 'controllo annuale', 'follow up', 'follow-up', 'da rifare ogni']]]) || (classe ? 'primo' : null);
    if (accesso) { r.accesso = accesso; g.push({ etichetta: 'Accesso', valore: accesso === 'primo' ? 'prima visita o primo esame' : 'controllo', campi: ['accesso'] }); }
    if (accesso !== 'primo') classe = null;
    if (classe) { r.classe = classe; g.push({ etichetta: 'Classe', valore: CLASSI[classe], campi: ['classe'] }); }
    const esame = L.opzione(x, [['esame', ESAMI], ['visita', [' visita']]]);
    if (classe === 'D' && esame) { r.tipo = esame; g.push({ etichetta: 'Tipo', valore: esame, campi: ['tipo'] }); }

    // la prestazione, in poche parole e senza diagnosi
    const p = x.match(/ ((?:prima )?visita (?:[a-z]+(?:ica|ologica|istica|iatrica))|(?:ecografia|risonanza magnetica|risonanza|tac|mammografia|colonscopia|gastroscopia|radiografia|ecocardiogramma|elettrocardiogramma|holter|doppler|spirometria|densitometria)(?: (?:del|della|dell'|al|alla|all'|ai|alle|di) ?[a-z']+)?)(?= )/);
    if (p) { r.prestazione = p[1].replace(/^./, (x0) => x0.toUpperCase()); g.push({ etichetta: 'Prestazione', valore: r.prestazione, campi: ['prestazione'] }); }

    if (accesso === 'primo') {
      const proposta = L.opzione(x, [
        ['niente', ['agende chiuse', 'agenda chiusa', 'agende piene', 'non ci sono posti', 'non c\'e posto', 'nessuna data', 'di richiamare', 'richiamare tra', 'non mi hanno dato nessuna']],
        ['prelista', ['mi richiameranno', 'mi richiamano', 'mi hanno messo in lista', 'messo in lista d\'attesa', 'prelista', 'mi faranno sapere']],
        ['data', ['mi hanno dato la data', 'mi hanno dato appuntamento', 'appuntamento per', 'appuntamento a', 'appuntamento il', 'mi hanno fissato', 'mi hanno proposto', 'data a ', 'data per ', 'la prima data', 'mi danno la data', 'mi danno appuntamento', 'mi hanno dato il', 'me la danno', 'me lo danno', 'me l\'hanno data', 'me l\'hanno dato', 'me l\'hanno fissata', 'me l\'hanno fissato']],
      ]);
      if (proposta) { r.proposta = proposta; g.push({ etichetta: 'Proposta del CUP', valore: PROPOSTE[proposta], campi: ['proposta'] }); }

      const contatto = ['chiamat', 'telefonat', ' cup', 'prenotat', 'sono andat', 'contattat', 'ho provato'];
      for (const d of L.date(x, { oggi: c.oggi })) {
        if (!r.data_contatto && L.vicino(x, d.i, contatto, 40, 20) && !L.vicino(x, d.i, ['appuntament', 'proposto', 'fissat', 'dato la data', 'data a', 'data per', 'per il'], 25, 0)) r.data_contatto = d.iso;
      }
      if (proposta === 'data') {
        // la data proposta sta di solito avanti: «appuntamento il 15 giugno», «a marzo», «tra otto mesi»
        let prop = null;
        for (const d of L.date(x, { oggi: c.oggi, futuro: true })) if (!prop && d.iso !== r.data_contatto && L.vicino(x, d.i, ['appuntament', 'proposto', 'fissat', 'data', 'per il', 'dato il'], 30, 0)) prop = d.iso;
        const base = r.data_contatto || c.oggi;
        const tra = x.match(TRA), mese = x.match(MESE);
        if (!prop && tra) { const n = L.numero(tra[1]), u = tra[2][0]; prop = L.iso(u === 'g' ? L.piuGiorni(base, n) : u === 's' ? L.piuGiorni(base, 7 * n) : L.piuMesi(base, u === 'm' ? n : 12 * n)); }
        if (!prop && mese) { const anno = mese[2] ? Number(mese[2]) : Number(c.oggi.slice(0, 4)); prop = `${anno}-${String(MESI.indexOf(mese[1]) + 1).padStart(2, '0')}-01`; }
        if (prop && prop < base) prop = L.iso(L.piuMesi(prop, 12));
        if (prop) r.data_proposta = prop;
      }
      if (r.data_contatto) g.push({ etichetta: 'Primo contatto col CUP', valore: L.breve(r.data_contatto), campi: ['data_contatto'] });
      if (r.data_proposta) g.push({ etichetta: 'Data proposta', valore: L.lungo(r.data_proposta), campi: ['data_proposta'] });
      if (r.proposta === 'data' && L.ce(x, 'lontan', 'fuori provincia', 'fuori zona', 'altra citta', 'altra provincia', ' km ', 'chilometri')) { r.ambito = 'lontano'; g.push({ etichetta: 'Dove', valore: 'lontano da casa', campi: ['ambito'] }); }
      const rifiutato = L.siNo(x, ['ho rifiutato', 'l\'ho rifiutata', 'ho detto di no'], ['non ho rifiutato']);
      if (rifiutato !== null) { r.rifiutato = rifiutato; g.push({ etichetta: 'Prima data rifiutata', valore: rifiutato ? 'sì' : 'no', campi: ['rifiutato'] }); }
      const pagato = L.siNo(x, ['ho pagato', 'l\'ho fatta privatamente', 'l\'ho fatto privatamente', 'sono andato dal privato', 'sono andata dal privato', 'ho fatto privatamente', 'fatta a pagamento', 'fatto a pagamento', 'pagato la visita'], ['non ho pagato', 'non voglio pagare', 'non posso pagare']);
      if (pagato !== null) { r.pagato = pagato; g.push({ etichetta: 'Già fatta a pagamento', valore: pagato ? 'sì' : 'no', campi: ['pagato'] }); }
      const esente = L.siNo(x, ['sono esente', 'ho l\'esenzione', 'ho esenzione', 'esente ticket', 'esente dal ticket'], ['non sono esente', 'non ho l\'esenzione', 'non ho esenzione']);
      if (esente !== null) { r.esente = esente; g.push({ etichetta: 'Esente dal ticket', valore: esente ? 'sì' : 'no', campi: ['esente'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const cosa = r.prestazione ? r.prestazione.toLowerCase() : r.tipo === 'esame' ? 'un esame' : 'una visita o un esame';
    return `${cosa[0].toUpperCase()}${cosa.slice(1)}${r.classe && r.classe !== 'nessuna' ? ` con classe ${r.classe}` : ''}${r.proposta === 'niente' ? ', e il CUP non ti dà una data' : r.proposta === 'prelista' ? ', in lista d\'attesa senza data' : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'accesso' },
    { id: 'classe', testo: 'Quale lettera c\'è sulla ricetta, accanto a «priorità»?' },
    { id: 'tipo', quando: (r) => r.classe === 'D' },
    { id: 'data_contatto', testo: 'In che giorno hai chiamato il CUP la prima volta?' },
  ],

  async scoperte(r, L, c) {
    const { valuta, FONTI } = await import('./regole.js');
    const v = valuta(r, { oggi: c.oggi });
    const piano = FONTI.pngla.titolo.split(' (')[0];
    const out = [];
    if (v.urgente && r.sintomi === true) out.push({ tono: 'forse', titolo: 'Se i sintomi peggiorano, prima la salute.', testo: 'Chiama il tuo medico o la guardia medica; nei casi gravi il 112 o il 118. La lettera all\'ASL può aspettare.', fonte: piano });
    const vt = v.verdetto;
    if (vt?.titolo && !/\?$/.test(vt.titolo)) out.push({ tono: { si: 'si', forse: 'info', no: 'forse' }[vt.tono] || 'info', titolo: punto(vt.titolo), testo: vt.testo, fonte: vt.tono === 'si' ? FONTI.dl73.titolo.split(':')[0] : piano });
    const termine = v.voci.find((x) => /^Termine massimo|^Devono richiamarti|oltre il termine/.test(x.titolo));
    if (termine && !vt?.titolo?.includes(termine.titolo.replace(/^Termine massimo: /, ''))) out.push({ tono: termine.esito === 'no' ? 'forse' : 'info', titolo: `${termine.titolo}.`, testo: termine.spiegazione, fonte: piano });
    else {
      const prossima = v.scadenze.find((s) => !s.scaduta);
      if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${L.lungo(prossima.data)}.`, testo: prossima.testo, fonte: piano });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['ho una ricetta con priorita b per una prima visita cardiologica, ho chiamato il cup il 2 dicembre e non ci sono posti', { accesso: 'primo', classe: 'B', proposta: 'niente', data_contatto: '2026-12-02', prestazione: 'Prima visita cardiologica' }],
    ['ecografia con classe d, al cup mi hanno dato appuntamento tra otto mesi', { accesso: 'primo', classe: 'D', tipo: 'esame', proposta: 'data', data_proposta: '2027-08-06' }],
    ['prenotazione della risonanza: classe p, chiamato il cup il 10 novembre, mi hanno messo in lista d\'attesa e mi richiameranno', { classe: 'P', proposta: 'prelista', data_contatto: '2026-11-10' }],
    ['visita di controllo dal dermatologo tra un anno, e normale?', { accesso: 'successivo' }],
    ['la mammografia me l\'hanno fissata a marzo 2027 a 80 km da casa, priorita d', { classe: 'D', tipo: 'esame', proposta: 'data', data_proposta: '2027-03-01', ambito: 'lontano' }],
    ['ho fatto privatamente la visita perche il cup non aveva posto, posso avere il rimborso? era una prima visita', { accesso: 'primo', pagato: true }],
    ['tempi di attesa troppo lunghi per la colonscopia, non so la classe', {}],
    ['codice u sulla impegnativa ma al cup mi dicono di richiamare', { classe: 'U', proposta: 'niente' }],
    ['sto male e la prima visita neurologica me la danno tra 5 mesi', { sintomi: true, accesso: 'primo', proposta: 'data', data_proposta: '2027-05-06', prestazione: 'Prima visita neurologica' }],
  ],
};
