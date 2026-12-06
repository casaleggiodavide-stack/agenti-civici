// «Raccontalo al Polpo» per Condominio: i tuoi diritti: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CASI = {
  impugnare: 'contestare una delibera', delibera: 'la maggioranza di una delibera', documenti: 'vedere conti e documenti',
  assemblea: 'chiedere un\'assemblea', spese: 'chi paga una spesa', morosita: 'quote non pagate',
  amministratore: 'l\'amministratore che non fa il suo lavoro', lavori_urgenti: 'un lavoro urgente pagato da te',
};
const TONO = { si: 'si', forse: 'forse', no: 'forse', dato: 'info' };
const corto = (t, max = 240) => {
  const s = String(t || '').trim();
  if (s.length <= max) return s;
  let out = '';
  for (const f of s.match(/[^.]+\.(\s|$)/g) || [s]) { if ((out + f).length > max) break; out += f; }
  return (out || s.slice(0, max)).trim();
};

export default {
  strumento: 'condominio',
  nome: 'Condominio: i tuoi diritti',
  chiave: 'condominio-v1',
  parole: ['condomin', 'assemblea condominiale', 'amministratore di condominio', "l'amministratore", 'delibera condominiale', "delibera dell'assemblea", 'millesim', 'lastrico solare', 'rendiconto', 'parti comuni', 'impugnare', 'tubo comune', 'del palazzo', 'nel palazzo', ' quorum', 'senza la maggioranza', 'maggioranza giusta'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const caso = L.opzione(x, [
      ['impugnare', ['impugna', 'contestare la delibera', 'contestare una delibera', 'annullare la delibera', 'delibera illegittima', 'delibera nulla', 'ricorso contro la delibera', 'contro la delibera', 'non sono stato convocato', 'non sono stata convocata', 'non mi hanno convocato', 'senza convocarmi']],
      ['delibera', ['maggioranza', 'quorum', 'era valida la delibera', 'e passata la delibera', 'approvata con', 'bastavano i voti']],
      ['documenti', ['vedere i conti', 'vedere le fatture', 'fatture', 'giustificativi', 'registri', 'estratto conto', 'movimenti del conto', 'documenti', 'non mi fa vedere']],
      ['assemblea', ["convocare l'assemblea", "convocare un'assemblea", "chiedere l'assemblea", "chiedere un'assemblea", 'assemblea straordinaria', 'far convocare', 'non convoca mai']],
      ['spese', ['chi paga', 'chi deve pagare', 'ripartizione', 'ripartire', 'dividere la spesa', 'lastrico', 'balcon', 'solaio', 'staccarmi dal riscaldamento', 'distacco dal riscaldamento', 'rifare il tetto', 'rifacimento']],
      ['morosita', ['morosi', 'moroso', 'morosa', 'non pago le quote', 'non pago le rate', 'quote non pagate', 'rate non pagate', 'non ho pagato le rate', 'non ho pagato le quote', 'decreto ingiuntivo', 'non paga le spese', 'non paga le quote', 'in ritardo con le rate', 'sospeso il riscaldamento']],
      ['amministratore', ['revoca', 'revocare', 'cambiare amministratore', "cambiare l'amministratore", "mandare via l'amministratore", 'non presenta il rendiconto', 'mescola i soldi', 'soldi del condominio sul suo', 'non esegue']],
      ['lavori_urgenti', ['ho pagato io', 'ho anticipato', 'ho fatto riparare', 'a mie spese', 'di tasca mia', 'ho chiamato io']],
    ]);
    if (caso) { r.caso = caso; g.push({ etichetta: 'Ti serve', valore: CASI[caso], campi: ['caso'] }); }

    if (caso === 'impugnare') {
      const vizio = L.opzione(x, [
        ['convocazione', ['non sono stato convocato', 'non sono stata convocata', 'non mi hanno convocato', 'senza convocarmi', 'convocazione', "l'avviso", 'ordine del giorno']],
        ['maggioranza', ['maggioranza', 'quorum']],
        ['riparto_concreto', ['addebitat', 'mi hanno messo a carico', 'mi fanno pagare', 'spesa sbagliata', 'ripartit']],
        ['criteri_spese', ['criteri di ripartizione', 'tabelle millesimali']],
        ['regolamento', ['regolamento']],
        ['diritti_individuali', ['mio appartamento', 'mia proprieta', 'mio balcone', 'mio posto auto', 'mia cantina']],
      ]);
      if (vizio) { r.vizio = vizio; g.push({ etichetta: 'Cosa non va', valore: { convocazione: 'la convocazione', maggioranza: 'la maggioranza', riparto_concreto: 'una spesa addebitata male', criteri_spese: 'i criteri delle spese', regolamento: 'viola il regolamento', diritti_individuali: 'i tuoi diritti sulla tua proprietà' }[vizio], campi: ['vizio'] }); }
      const voto = L.opzione(x, [
        ['contrario', ['votato contro', 'ho votato no', 'voto contrario', 'mi sono opposto', 'mi sono opposta']],
        ['astenuto', ['astenut']],
        ['assente', ['assente', "non c'ero", 'non ero presente', 'non sono andato', 'non sono andata', 'non sono stato convocato', 'non sono stata convocata', 'non mi hanno convocato', 'senza convocarmi']],
        ['favorevole', ['votato a favore', 'ho votato si', 'ero favorevole']],
      ]);
      if (voto) { r.voto = voto; g.push({ etichetta: 'Il tuo voto', valore: { contrario: 'contro', astenuto: 'astenuto', assente: 'assente', favorevole: 'a favore' }[voto], campi: ['voto'] }); }
    }

    if (caso === 'documenti') {
      const cosa = L.opzione(x, [['giustificativi', ['fatture', 'giustificativi', 'ricevute', 'documenti delle spese']], ['registri', ['registri', 'verbali', 'anagrafe']], ['conto', ['estratto conto', 'conto corrente', 'movimenti']], ['attestazione', ['attestazione', 'stato dei pagamenti', 'cause in corso']], ['rendiconto', ['rendiconto', 'bilancio del condominio', 'consuntivo']]]);
      if (cosa) { r.documenti_cosa = cosa; g.push({ etichetta: 'Vuoi vedere', valore: { giustificativi: 'fatture e documenti delle spese', registri: 'i registri', conto: 'i movimenti del conto', attestazione: 'lo stato dei pagamenti', rendiconto: 'il rendiconto' }[cosa], campi: ['documenti_cosa'] }); }
    }

    if (caso === 'assemblea') {
      if (L.ce(x, "non c'e un amministratore", "non c'e l'amministratore", 'senza amministratore', "non abbiamo l'amministratore", 'non abbiamo un amministratore', 'non abbiamo amministratore')) { r.amministratore_presente = false; g.push({ etichetta: 'Amministratore', valore: 'non c\'è', campi: ['amministratore_presente'] }); }
      const m = L.opzione(x, [['barriere', ['barriere', 'servoscala', 'montascale', 'rampa', 'disabil']], ['ricarica', ['ricarica', 'colonnina', 'wallbox', 'auto elettrica']], ['innovazioni_agevolate', ['fotovoltaic', 'pannelli solari', 'cappotto', 'risparmio energetico', 'fibra', 'antenna', 'parcheggi']], ['irregolarita', ['revoca', 'irregolarita']]]);
      if (m) { r.motivo_assemblea = m; g.push({ etichetta: 'Per', valore: { barriere: 'eliminare barriere architettoniche', ricarica: 'un punto di ricarica', innovazioni_agevolate: 'lavori agevolati (energia, sicurezza, fibra)', irregolarita: 'revocare l\'amministratore' }[m], campi: ['motivo_assemblea'] }); }
      const n = x.match(/ siamo (?:in )?(\d+|due|tre|quattro|cinque|sei|sette|otto|nove|dieci)(?= )/);
      if (n) { r.richiedenti = L.numero(n[1]); g.push({ etichetta: 'Chi firma', valore: `${r.richiedenti} condòmini`, campi: ['richiedenti'] }); }
    }

    if (caso === 'spese') {
      const v = L.opzione(x, [['scale_ascensore', ['ascensore', 'scale', 'scala']], ['lastrico', ['lastrico', 'terrazza di copertura', 'terrazzo di copertura']], ['balcone', ['balcon']], ['solaio', ['solaio', 'soffitto']], ['riscaldamento', ['staccarmi', 'distacco', 'riscaldamento centralizzato']], ['generali', ['tetto', 'facciata', 'portone', 'pulizie', 'tubature comuni', 'colonna']], ['uso', ['acqua', 'consumi']]]);
      if (v) { r.voce_spesa = v; g.push({ etichetta: 'Spesa', valore: { scale_ascensore: 'scale o ascensore', lastrico: 'lastrico solare', balcone: 'balconi', solaio: 'solaio tra due piani', riscaldamento: 'staccarsi dal riscaldamento', generali: 'parti comuni di tutto l\'edificio', uso: 'servizi a consumo' }[v], campi: ['voce_spesa'] }); }
      if (v === 'solaio') {
        const p = L.opzione(x, [['sopra', ['sto sopra', 'abito sopra', 'piano di sopra io', 'io sopra']], ['sotto', ['sto sotto', 'abito sotto', 'io sotto']]]);
        if (p) { r.piano_solaio = p; g.push({ etichetta: 'Tu stai', valore: p === 'sopra' ? 'sopra' : 'sotto', campi: ['piano_solaio'] }); }
      }
    }

    if (caso === 'spese' || caso === 'lavori_urgenti') {
      const e = L.soldi(x)[0];
      if (e) { r.importo = e.euro; g.push({ etichetta: 'Importo', valore: L.euro(e.euro), campi: ['importo'] }); }
      const m = x.match(/ (?:ho|abbiamo|ne ho|sono) (\d+(?:[.,]\d+)?) millesimi/) || x.match(/ (?:i )?miei millesimi sono (\d+(?:[.,]\d+)?)(?= )/) || x.match(/ (\d+(?:[.,]\d+)?) millesimi (?:miei|di proprieta)/);
      if (m) { r.millesimi = L.numero(m[1]); g.push({ etichetta: 'I tuoi millesimi', valore: String(m[1]), campi: ['millesimi'] }); }
    }

    if (caso === 'morosita') {
      if (L.ce(x, 'non ho pagato', 'non riesco a pagare', 'sono in ritardo', 'sono moroso', 'sono morosa', 'non pago le', 'mi hanno sospeso', 'mi hanno staccato', 'mi hanno tolto', 'ho un debito', 'devo al condominio')) r.ruolo = 'io';
      else if (L.ce(x, 'non paga', 'morosi', 'un vicino', 'un condomino', 'una condomina', 'il moroso', 'la morosa')) r.ruolo = 'altro';
      if (r.ruolo) g.push({ etichetta: 'In ritardo', valore: r.ruolo === 'io' ? 'tu' : 'un altro condòmino', campi: ['ruolo'] });
      if (r.ruolo === 'io') {
        const e = L.soldi(x)[0];
        if (e) { r.debito = e.euro; g.push({ etichetta: 'Da pagare', valore: L.euro(e.euro), campi: ['debito'] }); }
        if (L.ce(x, 'mi hanno sospeso', 'mi hanno staccato', 'mi hanno tolto', 'sospeso il riscaldamento', 'staccato il riscaldamento')) { r.sospeso = true; g.push({ etichetta: 'Servizio sospeso', valore: 'sì', campi: ['sospeso'] }); }
      }
    }

    if (caso === 'amministratore') {
      const p = L.opzione(x, [['rendiconto', ['rendiconto', 'non convoca', 'bilancio']], ['registri', ['registri', 'documenti', 'non mi fa vedere', 'attestazione']], ['conto', ['conto corrente', 'conto del condominio']], ['fiscale', ['ritenute', 'fiscal', 'f24']], ['confusione', ['mescola', 'soldi sul suo', 'suo conto', 'si e preso i soldi', 'ammanco']], ['delibere', ['non esegue', 'non fa i lavori', 'sentenza']], ['riscossione', ['morosi']], ['citazione', ['causa contro il condominio', 'citazione']], ['fiducia', ['non ci fidiamo', 'non mi fido', 'fiducia']]]);
      if (p) { r.problema_amministratore = p; g.push({ etichetta: 'Cosa non va', valore: { rendiconto: 'niente rendiconto o assemblea', registri: 'registri e documenti', conto: 'il conto corrente', fiscale: 'irregolarità fiscali', confusione: 'soldi mescolati con i suoi', delibere: 'non esegue le delibere', riscossione: 'non segue i morosi', citazione: 'una causa non comunicata', fiducia: 'non vi fidate più' }[p], campi: ['problema_amministratore'] }); }
    }

    if (caso === 'lavori_urgenti') {
      const u = L.siNo(x, ['urgente', 'perdita', 'allag', 'tubo rotto', 'pericolo', 'crollo', 'cadeva', 'infiltrazion'], ['si poteva aspettare', 'non era urgente']);
      if (u !== null) { r.urgente = u ? 'si' : 'no'; g.push({ etichetta: 'Urgente', valore: u ? 'sì' : 'no', campi: ['urgente'] }); }
      const av = L.siNo(x, ["ho avvisato l'amministratore", 'avvisato', 'ho chiamato l\'amministratore', 'ho scritto all\'amministratore'], ['non ho avvisato', 'senza avvisare']);
      if (av !== null) { r.avvisato = av; g.push({ etichetta: 'Amministratore avvisato', valore: av ? 'sì' : 'no', campi: ['avvisato'] }); }
      if (L.ce(x, 'senza autorizzazione', 'senza chiedere', 'senza permesso')) { r.autorizzato = false; g.push({ etichetta: 'Autorizzato', valore: 'no', campi: ['autorizzato'] }); }
    }

    // le date: assemblea, verbale ricevuto, lavori
    for (const d of L.date(x, { oggi: c.oggi })) {
      if (caso === 'impugnare' && !r.data_comunicazione && L.vicino(x, d.i, ['verbale', 'arrivat', 'ricevut', ' pec', 'raccomandata'], 30, 4) && !L.vicino(x, d.i, ['assemblea del', 'riunione del'], 15, 4)) r.data_comunicazione = d.iso;
      else if ((caso === 'impugnare' || caso === 'delibera') && !r.data_assemblea && L.vicino(x, d.i, ['assemblea', 'riunione', 'delibera', 'votat', 'approvat'], 40, 4)) r.data_assemblea = d.iso;
      else if (caso === 'lavori_urgenti' && !r.data_lavori) r.data_lavori = d.iso;
    }
    if (r.data_comunicazione && r.voto !== 'assente') { r.data_assemblea ??= r.data_comunicazione; delete r.data_comunicazione; }
    if (r.data_assemblea && caso === 'impugnare') g.push({ etichetta: 'Assemblea', valore: L.breve(r.data_assemblea), campi: ['data_assemblea'] });
    if (r.data_comunicazione) g.push({ etichetta: 'Verbale arrivato', valore: L.breve(r.data_comunicazione), campi: ['data_comunicazione'] });
    if (r.data_lavori) g.push({ etichetta: 'Lavori', valore: L.breve(r.data_lavori), campi: ['data_lavori'] });
    if (caso === 'delibera') delete r.data_assemblea; // nel questionario delle maggioranze le date sono quelle delle convocazioni
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    if (!r.caso) return 'Un problema di condominio.';
    const extra = r.caso === 'impugnare' && r.data_assemblea ? `, assemblea del ${L.lungo(r.data_assemblea)}` : r.importo ? `, ${L.euro(r.importo)}` : '';
    return `Condominio: ${CASI[r.caso]}${extra}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso', testo: 'Cosa ti serve?', scelte: [['impugnare', 'Contestare una delibera dell\'assemblea'], ['documenti', 'Vedere i conti, i registri o le fatture'], ['assemblea', 'Far convocare un\'assemblea'], ['spese', 'Capire chi paga una spesa'], ['morosita', 'Ritardi nei pagamenti delle quote'], ['amministratore', 'L\'amministratore non fa il suo lavoro'], ['lavori_urgenti', 'Ho pagato io un lavoro urgente']] },
    { id: 'voto', quando: (r) => r.caso === 'impugnare' },
    { id: 'data_assemblea', testo: 'In che giorno c\'è stata l\'assemblea?', quando: (r) => r.caso === 'impugnare' && r.voto !== 'assente' },
    { id: 'data_comunicazione', testo: 'In che giorno ti è arrivato il verbale?', quando: (r) => r.caso === 'impugnare' && r.voto === 'assente' },
  ],

  async scoperte(r, L, c) {
    if (!r.caso) return [];
    const { valutaCondominio } = await import('./regole.js');
    const e = valutaCondominio(r, { oggi: c.oggi });
    const fonte = (e.fonti || [])[0]?.titolo || '';
    const out = [];
    const v = e.verdetto;
    if (v && !/^(Scegli|Servono altri dati)/.test(v.titolo)) out.push({ tono: TONO[v.tono] || 'info', titolo: v.titolo + (/[.?!]$/.test(v.titolo) ? '' : '.'), testo: corto(v.testo), fonte });
    const voce = (e.voci || []).find((m) => m.esito === 'si' || m.esito === 'no');
    if (voce) out.push({ tono: voce.esito === 'si' ? 'si' : 'forse', titolo: voce.titolo + (/[.?!]$/.test(voce.titolo) ? '' : '.'), testo: corto(voce.spiegazione), fonte: (e.fonti || [])[1]?.titolo || fonte });
    const prossime = (e.scadenze || []).filter((s) => !s.scaduta && !(v?.titolo || '').includes(L.lungo(s.data))).slice(0, 2);
    if (prossime.length) out.push({ tono: 'info', titolo: prossime.map((s) => `${s.titolo}: ${L.lungo(s.data)}`).join('. ') + '.', testo: 'Calcolata dalle date che mi hai detto: controllale sul verbale.', fonte });
    return out.slice(0, 3);
  },

  esempi: [
    ["voglio impugnare la delibera dell'assemblea del 20 novembre, ho votato contro", { caso: 'impugnare', voto: 'contrario', data_assemblea: 'AAAA-11-20' }],
    ['non sono stato convocato all\'assemblea condominiale e hanno deciso di rifare la facciata, il verbale mi e arrivato il 25 novembre', { caso: 'impugnare', vizio: 'convocazione', voto: 'assente', data_comunicazione: 'AAAA-11-25' }],
    ["l'amministratore non mi fa vedere le fatture del condominio", { caso: 'documenti', documenti_cosa: 'giustificativi' }],
    ['chi paga la riparazione del lastrico solare? sono 12000 euro', { caso: 'spese', voce_spesa: 'lastrico', importo: 12000 }],
    ["siamo in tre condomini e vogliamo convocare un'assemblea straordinaria per il fotovoltaico", { caso: 'assemblea', richiedenti: 3, motivo_assemblea: 'innovazioni_agevolate' }],
    ['non ho pagato le rate condominiali, devo 1.200 euro e mi hanno sospeso il riscaldamento', { caso: 'morosita', ruolo: 'io', debito: 1200, sospeso: true }],
    ["vogliamo la revoca dell'amministratore, non presenta il rendiconto da due anni", { caso: 'amministratore', problema_amministratore: 'rendiconto' }],
    ['si e rotto il tubo comune del palazzo in cantina e ho pagato io l\'idraulico, 650 euro, era urgente', { caso: 'lavori_urgenti', importo: 650, urgente: 'si' }],
    ['un condomino non paga le quote da un anno, cosa puo fare il condominio', { caso: 'morosita', ruolo: 'altro' }],
    ['la delibera e passata senza la maggioranza giusta? erano presenti in pochi', { caso: 'delibera' }],
  ],
};
