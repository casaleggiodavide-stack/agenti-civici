// «Raccontalo al Polpo» per Un genitore non autosufficiente: casa o RSA. Dalla frase della persona alle
// risposte del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si
// caricano solo per le scoperte. Mai nomi, recapiti o diagnosi precise: solo la situazione, date e importi.

const MOMENTI = { inizio: 'si comincia adesso', casa: 'resta a casa', cerca: 'si cerca una RSA', dentro: 'è già in RSA' };
const UVM = { no: 'non ancora fatta', chiesta: 'chiesta, in attesa', fatta: 'già fatta', negata: 'negata' };
const FIRME = { nessuna: 'nessuno', rappresentante: 'per conto dell\'ospite', garante: 'come garante' };
const GENITORI = [' mamma', ' madre', ' papa', ' padre', ' genitor', ' suocer'];

export default {
  strumento: 'rsa',
  nome: 'Un genitore non autosufficiente: casa o RSA',
  chiave: 'rsa-v1',
  parole: [' rsa ', ' rsa,', 'casa di riposo', 'casa di cura per anziani', 'residenza sanitaria', 'residenza per anziani', 'struttura per anziani', 'strutture per anziani', 'retta della struttura', 'retta della casa', 'retta del ricovero', 'retta di mi', 'retta alberghiera', 'quota alberghiera', 'quota sociale', 'quota sanitaria', 'integrazione della retta', 'integrare la retta', 'non e piu autosufficiente', 'non sono piu autosufficienti', 'genitore non autosufficiente', 'madre non autosufficiente', 'padre non autosufficiente', 'anziano non autosufficiente', 'anziana non autosufficiente', 'valutazione multidimensionale', ' uvm', ' uvg ', 'punto unico di accesso', ' pua ', 'assistenza domiciliare', 'cure domiciliari', 'prestazione universale', 'bonus anziani', 'dimissione protetta', 'centro diurno', 'ricovero di sollievo', 'non ce la fa piu da sol', 'non riesce piu a stare da sol', 'non puo piu stare da sol'],
  peso: 2,

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === null || v === undefined || r[id] !== undefined) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const struttura = L.ce(x, ' rsa ', 'casa di riposo', 'residenza sanitaria', 'residenza per anziani', 'struttura', 'ricovero definitivo');

    // a che punto sono
    let momento = null;
    if (struttura && L.ce(x, 'e in rsa', 'sta in rsa', 'e gia in', 'e ricoverat', 'e in casa di riposo', 'e in una casa di riposo', 'e in una rsa', 'sta in una', 'e in struttura', 'vive in rsa', 'vive in una', 'ricoverata in', 'ricoverato in', 'ospite in', 'ospite di', 'la struttura mi', 'la struttura ci', 'la rsa mi', 'la rsa ci', 'la rsa chiede', 'la struttura chiede', 'la casa di riposo mi', 'la casa di riposo ci', 'la casa di riposo chiede')) momento = 'dentro';
    else if (struttura && !L.ce(x, 'non voglio metter', 'non vogliamo metter', 'non vogliamo portar', 'invece della rsa', 'evitare la rsa')) momento = 'cerca';
    else if (L.ce(x, 'a casa', 'assistenza domiciliare', 'cure domiciliari', 'prestazione universale', 'bonus anziani', 'centro diurno')) momento = 'casa';
    else if (L.ce(x, 'da dove', 'cosa devo fare', 'cosa faccio', 'a chi mi rivolgo', 'non ce la fa', 'autosufficient', 'stare da sol', ' uvm', ' uvg ', 'multidimensionale', ' pua ', 'punto unico')) momento = 'inizio';
    metti('momento', momento, 'Adesso', MOMENTI[momento]);

    // chi scrive
    if (GENITORI.some((p) => x.includes(p))) metti('ruolo', 'figlio', 'Chi sei', 'figlio o figlia');
    else if (L.ce(x, 'mio marito', 'mia moglie')) metti('ruolo', 'coniuge', 'Chi sei', 'coniuge');
    else if (L.ce(x, 'sono amministratore di sostegno', 'sono l\'amministratore di sostegno', 'sono l\'amministratrice di sostegno')) metti('ruolo', 'ads', 'Chi sei', 'amministratore di sostegno');

    const eta = L.eta(x);
    if (eta !== null && eta >= 50) metti('eta', eta, 'Età', `${eta} anni`);

    // accompagnamento, malattia, bisogno
    if (x.includes('accompagnamento')) {
      const acc = L.ce(x, 'senza accompagnamento', 'non ha l\'accompagnamento', 'niente accompagnamento', 'non prende l\'accompagnamento') ? 'no'
        : L.ce(x, 'chiesto l\'accompagnamento', 'domanda di accompagnamento', 'domanda per l\'accompagnamento') ? 'attesa'
          : L.ce(x, 'ha l\'accompagnamento', 'prende l\'accompagnamento', 'con l\'accompagnamento', 'con accompagnamento', 'e l\'accompagnamento', 'e accompagnamento', 'riceve l\'accompagnamento') ? 'si' : null;
      metti('accompagnamento', acc, 'Accompagnamento', { si: 'sì', no: 'no', attesa: 'in attesa' }[acc]);
    }
    if (struttura && L.ce(x, 'alzheimer', 'demenza', 'parkinson')) metti('demenza', true, 'Malattia neurologica', 'sì');
    if (momento !== 'dentro' && L.ce(x, '24 ore su 24', 'giorno e notte', 'ventiquattro ore')) metti('gravissimo', true, 'Assistenza', '24 ore su 24');

    // le date, ognuna vicino alla sua parola
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const vicina = (parole, prima = 45, dopo = 12) => { const d = date.find((k) => !usate.has(k.i) && L.vicino(x, k.i, parole, prima, dopo)); if (d) usate.add(d.i); return d?.iso; };

    // la valutazione della ASL
    if (L.ce(x, 'valutazione', ' uvm', ' uvg ', ' asl ')) {
      const uvm = L.ce(x, 'asl ha detto di no', 'asl ha negato', 'asl ci ha negato', 'asl mi ha negato', 'asl ha rifiutato', 'asl ha respinto', 'negato la valutazione', 'negato l\'assistenza', 'negato il posto') ? 'negata'
        : L.ce(x, 'chiesto la valutazione', 'chiesta la valutazione', 'domanda di valutazione', 'richiesta di valutazione', 'aspettiamo la valutazione', 'aspetto la valutazione', 'chiesto l\'uvm', 'in attesa della valutazione') ? 'chiesta'
          : L.ce(x, 'fatto la valutazione', 'fatta la valutazione', 'gia valutat', 'abbiamo il verbale uvm', 'valutazione fatta') ? 'fatta' : null;
      metti('uvm', uvm, 'Valutazione ASL', UVM[uvm]);
      if (uvm === 'chiesta') { const d = vicina(['valutazione', 'uvm']); if (d) metti('data_uvm', d, 'Chiesta il', L.breve(d)); }
      if (uvm === 'negata') { const d = vicina(['asl', 'negat', 'rifiut', 'respint', 'detto di no']); if (d) metti('data_uvm_no', d, 'No della ASL il', L.breve(d)); }
    }

    // il Comune
    const rsa = momento === 'dentro' || momento === 'cerca';
    if (rsa && x.includes('comune')) {
      const no = L.ce(x, 'comune ha detto di no', 'comune ha detto no', 'comune ha negato', 'comune ci ha negato', 'comune mi ha negato', 'comune ha rifiutato', 'comune ha respinto', 'comune non vuole', 'comune dice di no');
      const att = L.ce(x, 'domanda al comune', 'chiesto al comune', 'richiesta al comune');
      metti('comune_domanda', no ? 'negata' : att ? 'attesa' : null, 'Comune', no ? 'ha detto di no' : 'domanda fatta');
      if (no) { const d = vicina(['comune', 'negat', 'rifiut', 'respint', 'lettera', 'risposta']); if (d) metti('data_comune_no', d, 'Risposta del', L.breve(d)); }
      else if (att) { const d = vicina(['comune', 'domanda', 'richiesta']); if (d) metti('data_comune', d, 'Domanda del', L.breve(d)); }
    }
    if (momento !== 'dentro') { const d = vicina(['dimess', 'dimission', 'uscita dall\'ospedale', 'uscito dall\'ospedale']); if (d) metti('data_dimissione', d, 'Dimissione', L.breve(d)); }

    // i soldi
    const soldi = L.soldi(x);
    const preso = new Set();
    const cifra = (parole, prima, dopo) => { const s = soldi.find((k) => !preso.has(k.i) && L.vicino(x, k.i, parole, prima, dopo)); if (s) preso.add(s.i); return s; };
    const isee = cifra([' isee'], 28, 0);
    if (isee) metti('isee', isee.euro, 'ISEE', L.euro(isee.euro));
    if (rsa) {
      const pens = cifra(['pensione'], 28, 26);
      if (pens) metti('pensione', pens.euro, 'Pensione', `${L.euro(pens.euro)} al mese`);
      const retta = cifra(['retta', 'al giorno', 'costa', 'quota', ' rsa ', 'riposo', 'chiede', 'chiedono', 'paghiamo', 'pago'], 34, 24);
      if (retta) {
        const giorno = L.ce(x.slice(retta.i, retta.i + 34), 'al giorno', 'giornalier', 'il giorno');
        const mese = L.ce(x.slice(retta.i, retta.i + 34), 'al mese', 'mensil', 'il mese');
        const unita = giorno ? 'giorno' : mese || retta.euro >= 400 ? 'mese' : 'giorno';
        metti('unita', unita, 'Retta', `al ${unita}`);
        metti('quota_ospite', retta.euro, 'Quota', L.euro(retta.euro));
      }
      // chi chiede i soldi ai figli
      const chiede = L.ce(x, 'chiede i soldi a me', 'chiede a me', 'chiedono a me', 'chiede ai figli', 'chiedono ai figli', 'vuole i soldi da me', 'vogliono i soldi da me', 'vuole che paghi io', 'vogliono che paghi io', 'vuole che paghiamo noi figli', 'devono pagare i figli', 'devo pagare io', 'decreto ingiuntivo', 'mi chiede di pagare', 'ci chiede di pagare', 'mi chiedono di pagare');
      if (chiede) {
        const com = L.ce(x, 'il comune chiede', 'il comune vuole', 'il comune mi chiede', 'il comune ci chiede');
        metti('richiesta_figli', com ? 'comune' : 'struttura', 'Chiede i soldi', com ? 'il Comune' : 'la struttura');
        if (!com) {
          const firma = L.ce(x, 'non ho firmato', 'non abbiamo firmato', 'senza aver firmato', 'mai firmato') ? 'nessuna'
            : L.ce(x, 'garante', 'in solido', 'fideiussione', 'impegno a pagare', 'impegno di pagamento') ? 'garante'
              : L.ce(x, 'per conto di', 'in nome di') ? 'rappresentante' : null;
          metti('firma', firma, 'Firma dei parenti', FIRME[firma]);
        }
      }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const chi = r.eta ? `una persona di ${r.eta} anni non autosufficiente` : 'una persona non autosufficiente';
    const dove = { casa: ', da assistere a casa', cerca: ', per cui si cerca una RSA', dentro: ' che è in RSA' }[r.momento] || '';
    const retta = r.quota_ospite ? `, con una quota di ${L.euro(r.quota_ospite)} al ${r.unita}` : '';
    return `${chi.charAt(0).toUpperCase()}${chi.slice(1)}${dove}${retta}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'momento' },
    { id: 'firma', quando: (r) => r.richiesta_figli === 'struttura' },
    { id: 'uvm', quando: (r) => r.momento !== 'dentro' && r.momento !== undefined },
    { id: 'accompagnamento', quando: (r) => r.momento !== undefined },
  ],

  async scoperte(r, L, c) {
    if (!r.momento) return [];
    const { valutaAssistenza, FONTI } = await import('./regole.js');
    const e = valutaAssistenza(r, { oggi: c.oggi });
    const R = FONTI.regole;
    const out = [];
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const prima = (t) => (String(t || '').match(/^.*?[.?!](?=\s|$)/) || [String(t || '')])[0];
    if (e.verdetto && e.verdetto.tono !== 'dato') out.push({ tono: e.verdetto.tono, titolo: punto(e.verdetto.titolo), testo: prima(e.verdetto.testo), fonte: '' });
    const rsa = r.momento === 'cerca' || r.momento === 'dentro';
    if (rsa) {
      out.push({ tono: 'info', titolo: 'Nei posti accreditati la ASL paga metà della tariffa.', testo: 'Se il resto è troppo alto per la persona, si può chiedere un aiuto al Comune.', fonte: R.quota.norma.titolo });
      if (r.demenza) out.push({ tono: 'forse', titolo: 'Con una demenza chi paga tutta la retta è una questione aperta.', testo: 'I giudici non decidono tutti allo stesso modo e una modifica della legge è in discussione.', fonte: R.cass16601.norma.titolo.split(' (')[0] });
      else out.push({ tono: 'info', titolo: 'L\'integrazione spetta al Comune di residenza prima del ricovero.', testo: 'Va informato prima dell\'ingresso in struttura.', fonte: R.comune.norma.titolo });
    } else {
      const p = e.prestazione;
      if (p && p.esito !== 'no' && p.titolo !== e.verdetto?.titolo) out.push({ tono: p.esito === 'forse' ? 'forse' : 'info', titolo: punto(p.titolo), testo: prima(p.testo), fonte: R.prestazione_universale.norma.titolo });
      out.push({ tono: 'info', titolo: 'Le cure a casa della ASL le può chiedere anche la famiglia.', testo: prima(R.adi.testo), fonte: R.adi.norma.titolo });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['mia madre ha 84 anni e non e piu autosufficiente, da dove comincio?', { momento: 'inizio', ruolo: 'figlio', eta: 84 }],
    ['mio padre è in rsa, la retta è 62 euro al giorno e ha una pensione di 1.150 euro, chi paga il resto?', { momento: 'dentro', ruolo: 'figlio', unita: 'giorno', quota_ospite: 62, pensione: 1150 }],
    ['la casa di riposo chiede i soldi a me che sono il figlio ma io non ho firmato niente, mia mamma e ricoverata da due anni', { momento: 'dentro', ruolo: 'figlio', richiesta_figli: 'struttura', firma: 'nessuna' }],
    ['cerchiamo una rsa per mia suocera di 88 anni con l\'alzheimer e con l\'accompagnamento', { momento: 'cerca', ruolo: 'figlio', eta: 88, demenza: true, accompagnamento: 'si' }],
    ['ho chiesto la valutazione uvm alla asl il 3 novembre per mio papà e nessuno risponde, non riesce piu a stare da solo', { momento: 'inizio', ruolo: 'figlio', uvm: 'chiesta', data_uvm: 'AAAA-11-03' }],
    ['mia madre è in una rsa e il comune ha detto di no all\'integrazione della retta, la lettera è arrivata il 20 novembre, isee 8.500 euro', { momento: 'dentro', comune_domanda: 'negata', data_comune_no: 'AAAA-11-20', isee: 8500 }],
    ['vogliamo tenere la nonna a casa, ha 91 anni e ha bisogno giorno e notte, esiste l\'assistenza domiciliare? isee 5.000 euro', { momento: 'casa', eta: 91, gravissimo: true, isee: 5000 }],
    ['prestazione universale 850 euro per mia mamma di 86 anni che ha l\'accompagnamento, come si chiede', { momento: 'casa', ruolo: 'figlio', eta: 86, accompagnamento: 'si' }],
    ['quanto costa una casa di riposo? ci chiedono 1900 euro al mese di retta e mio papa prende 900 euro di pensione', { momento: 'cerca', unita: 'mese', quota_ospite: 1900, pensione: 900 }],
    ['ho firmato come garante per la rsa di mia madre, adesso la struttura chiede a me 14.000 euro di arretrati', { momento: 'dentro', ruolo: 'figlio', richiesta_figli: 'struttura', firma: 'garante' }],
  ],
};
