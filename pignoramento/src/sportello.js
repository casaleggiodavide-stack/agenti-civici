// «Raccontalo al Polpo» per Cosa possono pignorarmi: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CREDITORE = { privato: 'un creditore privato', ader: 'l\'Agenzia delle entrate-Riscossione', alimenti: 'il mantenimento' };
const OGGETTO = { stipendio: 'lo stipendio', pensione: 'la pensione', conto: 'il conto', casa: 'la casa', auto: 'l\'auto', beni: 'le cose in casa' };
const FASE = { nessuno: 'non è arrivato ancora niente', precetto: 'atto di precetto', cartella: 'cartella', intimazione: 'intimazione', preavviso: 'preavviso di fermo o ipoteca', pignoramento: 'atto di pignoramento' };
const TONO = { si: 'si', forse: 'forse', no: 'forse', dato: 'info' };
const corto = (t, max = 240) => {
  const s = String(t || '').trim();
  if (s.length <= max) return s;
  let out = '';
  for (const f of s.match(/[^.]+\.(\s|$)/g) || [s]) { if ((out + f).length > max) break; out += f; }
  return (out || s.slice(0, max)).trim();
};

export default {
  strumento: 'pignoramento',
  nome: 'Cosa possono pignorarmi',
  chiave: 'pignoramento-v1',
  peso: 1.5, // parole specifiche: «pignorato» pesa più di «stipendio» detto di passaggio
  parole: ['pignorament', 'pignorat', 'pignorare', 'pignorano', 'pignorarmi', 'pignorino', 'pignorabil', 'impignorabil', 'precetto', 'ufficiale giudiziario', 'quinto dello stipendio', 'minimo vitale', 'conto bloccato', 'bloccato il conto', 'bloccati i soldi', 'bloccato i soldi', 'opposizione all\'esecuzione', 'opposizione agli atti', 'preavviso di fermo', 'mi trattengono', 'pignori', 'pignorata la casa', 'pignori la casa', 'pignorare la casa', 'pignorarmi la casa', 'possono pignorar', 'puo pignorar', 'pignorare lo stipendio', 'pignorare la pensione', 'pignorare il conto', 'unica casa'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    const creditore = L.ce(x, 'mantenimento', 'alimenti', 'assegno per i figli', 'assegno di mantenimento', 'la mia ex', 'il mio ex') ? 'alimenti'
      : L.ce(x, 'agenzia delle entrate', 'agenzia entrate', 'riscossione', 'equitalia', 'cartell', ' fisco', ' ader ', 'tasse non pagate', 'bollo non pagato', 'intimazione', 'preavviso di fermo', 'fermo amministrativo') ? 'ader'
        : L.ce(x, 'finanziaria', 'prestito', 'recupero crediti', 'decreto ingiuntivo', 'fornitore', 'condominio', 'precetto', 'creditore', 'societa', 'carta di credito', 'debito con la banca', 'rate del mutuo', 'mutuo non pagato', 'la banca vuole', 'avvocato', 'una ditta') ? 'privato' : null;
    metti('creditore', creditore, 'Creditore', CREDITORE[creditore]);

    const oggetto = L.opzione(x, [
      ['conto', [' conto', 'libretto', 'bloccati i soldi', 'bloccato i soldi', 'saldo']],
      ['stipendio', ['stipendio', 'busta paga', 'salario', 'datore di lavoro', 'naspi', 'cassa integrazione', 'quinto']],
      ['pensione', ['pensione']],
      ['auto', [' auto', 'macchina', ' moto', 'furgone', 'fermo amministrativo', 'preavviso di fermo', 'ganasce', 'veicolo']],
      ['beni', ['ufficiale giudiziario', 'mobili', 'televisore', ' tv ', 'oggetti', 'cose di casa', 'cose in casa', 'in casa mia', 'gioielli']],
      ['casa', ['la casa', 'mia casa', 'prima casa', 'unica casa', 'casa di proprieta', 'appartamento', 'immobile', 'ipoteca', "all'asta", 'la villetta']],
    ]);
    metti('oggetto', oggetto, 'Vogliono pignorare', OGGETTO[oggetto]);

    const fase = L.ce(x, 'precetto') ? 'precetto'
      : L.ce(x, 'intimazione') ? 'intimazione'
        : L.ce(x, 'preavviso', 'comunicazione preventiva', 'iscrizione di ipoteca', 'iscrivere ipoteca') ? 'preavviso'
          : L.ce(x, 'atto di pignoramento', 'mi hanno pignorato', 'hanno pignorato', 'e stato pignorato', 'e stata pignorata', 'ho il pignoramento', 'pignoramento in corso', 'bloccato', 'bloccati', 'mi trattengono', 'trattenuta', 'e venuto l\'ufficiale', 'e passato l\'ufficiale') ? 'pignoramento'
            : creditore === 'ader' && L.ce(x, 'cartell', 'avviso di addebito') ? 'cartella'
              : L.ce(x, 'possono pignorar', 'potrebbero', 'rischio', 'ho paura', 'cosa possono', 'possono prendermi', 'possono toccare') ? 'nessuno' : null;
    metti('fase', fase, 'A che punto', FASE[fase]);

    const date = L.date(x, { oggi: c.oggi });
    if (fase && fase !== 'nessuno') {
      const d = date.find((d) => L.vicino(x, d.i, ['notificat', 'arrivat', 'ricevut', 'consegnat', 'raccomandata', ' pec', 'postino', 'ufficiale', 'precetto', 'pignorament', 'intimazione', 'preavviso'], 40, 15)) || date[0];
      metti('data_atto', d?.iso, 'Notificato il', d && L.breve(d.iso));
    }

    // gli importi: debito, netto mensile, saldo del conto, rata della cessione
    const usati = new Set();
    const importo = (parole, prima = 40, dopo = 20) => { const s = L.soldi(x).find((s) => !usati.has(s.i) && L.vicino(x, s.i, parole, prima, dopo)); if (s) usati.add(s.i); return s?.euro; };
    const cessione = L.ce(x, 'cessione del quinto', 'delega') ? importo(['cessione', 'delega'], 30, 20) : undefined;
    metti('cessione', cessione, 'Cessione del quinto', cessione !== undefined && `${L.euro(cessione)} al mese`);
    if (oggetto === 'conto') {
      const saldo = importo(['sul conto', 'saldo', "c'erano", 'avevo', 'bloccat', 'ci sono'], 40, 20);
      metti('saldo', saldo, 'Sul conto', saldo !== undefined && L.euro(saldo));
      const acc = L.opzione(x, [['stipendio', ['stipendio', 'busta paga', 'salario']], ['pensione', ['pensione']]]);
      metti('accredito', acc, 'Ci arriva', acc && (acc === 'stipendio' ? 'lo stipendio' : 'la pensione'));
    }
    const netto = importo(['stipendio', 'pensione', 'prendo', 'guadagno', 'netti', 'netto', 'al mese', 'busta paga', 'mi arrivano'], 30, 25);
    if (['stipendio', 'pensione'].includes(oggetto) || r.accredito) metti('netto', netto, 'Al mese, netto', netto !== undefined && L.euro(netto));
    else if (netto !== undefined) usati.delete([...usati].pop());
    const debito = importo(['debit', 'devo', 'chiede', 'chiedono', 'precetto', 'cartell', 'per un totale', 'vogliono', 'di ', 'da '], 40, 20);
    metti('debito', debito, 'Debito', debito !== undefined && L.euro(debito));

    if (oggetto === 'casa' && creditore === 'ader') {
      if (L.ce(x, 'unica casa', 'unico immobile', 'prima casa', 'solo quella casa', 'non ho altre case', 'unica proprieta')) metti('unico_immobile', true, 'Unica casa', 'sì');
      if (L.ce(x, 'ci abito', 'ci vivo', 'residenza', 'dove abito', 'dove vivo', 'ci abitiamo', 'ci viviamo')) metti('residenza', true, 'Ci abiti', 'sì');
    }
    if (oggetto === 'auto' && L.ce(x, 'per lavoro', 'per lavorare', 'mi serve per il lavoro', 'lavoro con', 'per la ditta', 'per la mia attivita', 'sono un artigiano', 'faccio consegne')) metti('strumentale', true, 'Serve per lavoro', 'sì');
    if (oggetto === 'beni' && L.ce(x, 'di mia moglie', 'di mio marito', 'dei miei figli', 'di mia figlia', 'di mio figlio', 'del coinquilino', 'della mia compagna', 'del mio compagno', 'dei miei genitori', 'non sono miei', 'non e mio', 'non e roba mia')) metti('beni_altri', true, 'Cose di altri', 'sì');
    if (['stipendio', 'pensione'].includes(oggetto) && L.ce(x, 'un altro pignoramento', 'gia un pignoramento', 'gia pignorato', 'secondo pignoramento')) metti('altri', L.ce(x, 'mantenimento', 'tasse', 'cartell') ? 'diversa' : 'stessa', 'Altri pignoramenti', 'sì');
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    if (!r.oggetto && !r.creditore) return 'Un pignoramento: cosa possono prendere e cosa resta.';
    const chi = r.creditore ? ` ${{ privato: 'da un creditore privato', ader: 'dall\'Agenzia delle entrate-Riscossione', alimenti: 'per il mantenimento' }[r.creditore]}` : '';
    return `Pignoramento${r.oggetto ? ` del${{ stipendio: 'lo stipendio', pensione: 'la pensione', conto: ' conto', casa: 'la casa', auto: 'l\'auto', beni: 'le cose in casa' }[r.oggetto]}` : ''}${chi}${r.netto ? `, ${L.euro(r.netto)} netti al mese` : ''}${r.debito ? `, debito di ${L.euro(r.debito)}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'creditore', testo: 'Chi vuole essere pagato?', scelte: [['privato', 'Un privato, una banca o una finanziaria'], ['ader', 'Agenzia delle entrate-Riscossione'], ['alimenti', 'Chi aspetta il mantenimento']] },
    { id: 'oggetto', testo: 'Cosa vogliono pignorare?', scelte: [['stipendio', 'Lo stipendio'], ['pensione', 'La pensione'], ['conto', 'Il conto'], ['casa', 'La casa'], ['auto', 'L\'auto'], ['beni', 'Le cose in casa']] },
    { id: 'netto', testo: 'Quanto ti arriva al mese, netto?', tipo: 'euro', segnaposto: 'es. 1.450', quando: (r) => ['stipendio', 'pensione'].includes(r.oggetto) },
    { id: 'data_atto', testo: 'In che giorno ti è stato notificato?', tipo: 'data', quando: (r) => Boolean(r.fase) && r.fase !== 'nessuno' },
  ],

  async scoperte(r, L, c) {
    if (!r.creditore || !r.oggetto) return [];
    const { valutaPignoramento } = await import('./regole.js');
    const e = valutaPignoramento(r, { oggi: c.oggi });
    const out = [];
    const v = e.verdetto;
    const f0 = (e.fonti || [])[0]?.titolo || '';
    if (v && v.tono !== 'dato') out.push({ tono: TONO[v.tono] || 'info', titolo: v.titolo + (/[.?!]$/.test(v.titolo) ? '' : '.'), testo: corto(v.testo), fonte: f0 });
    else if (v) out.push({ tono: 'info', titolo: v.titolo, testo: corto(v.testo), fonte: f0 });
    const voce = (e.voci || []).find((m) => m.esito === 'forse' || m.esito === 'si');
    if (voce) out.push({ tono: voce.esito === 'si' ? 'si' : 'forse', titolo: voce.titolo + (/[.?!]$/.test(voce.titolo) ? '' : '.'), testo: corto(voce.spiegazione), fonte: (e.fonti || [])[1]?.titolo || f0 });
    const prossime = (e.scadenze || []).filter((s) => !s.scaduta).slice(0, 2);
    if (prossime.length) out.push({ tono: 'info', titolo: prossime.map((s) => `${s.titolo}: ${L.lungo(s.data)}`).join('. ') + '.', testo: 'Calcolata dalla data di notifica che mi hai detto: controllala sull\'atto.', fonte: 'Codice di procedura civile, art. 155' });
    return out.slice(0, 3);
  },

  esempi: [
    ['mi e arrivato un atto di precetto da una finanziaria il 4 dicembre, chiedono 6.800 euro, il mio stipendio e di 1.450 euro', { creditore: 'privato', oggetto: 'stipendio', fase: 'precetto', data_atto: 'AAAA-12-04', debito: 6800, netto: 1450 }],
    ['quanto mi possono pignorare della pensione per le cartelle? prendo 1.600 euro al mese', { creditore: 'ader', oggetto: 'pensione', netto: 1600 }],
    ['mi hanno bloccato il conto dove arriva lo stipendio, c\'erano 2.300 euro', { oggetto: 'conto', fase: 'pignoramento', saldo: 2300, accredito: 'stipendio' }],
    ['agenzia delle entrate riscossione puo pignorare la mia unica casa? ci abito e ho debiti per 35.000 euro', { creditore: 'ader', oggetto: 'casa', unico_immobile: true, residenza: true, debito: 35000 }],
    ['e passato l\'ufficiale giudiziario a casa mia per pignorare i mobili, alcuni sono di mia moglie', { oggetto: 'beni', fase: 'pignoramento', beni_altri: true }],
    ['la mia ex mi ha fatto pignorare lo stipendio per il mantenimento, prendo 1800 euro netti', { creditore: 'alimenti', oggetto: 'stipendio', netto: 1800 }],
    ['ho ricevuto il preavviso di fermo sulla macchina il 5 dicembre, mi serve per lavorare', { creditore: 'ader', oggetto: 'auto', fase: 'preavviso', data_atto: 'AAAA-12-05', strumentale: true }],
    ['atto di pignoramento presso terzi dello stipendio notificato il 2 dicembre, ho gia la cessione del quinto di 280 euro', { oggetto: 'stipendio', fase: 'pignoramento', data_atto: 'AAAA-12-02', cessione: 280 }],
    ['ho paura che la banca mi pignori la casa per il mutuo non pagato', { creditore: 'privato', oggetto: 'casa', fase: 'nessuno' }],
    ['cosa e impignorabile in casa se viene l ufficiale giudiziario?', { oggetto: 'beni' }],
  ],
};
