// «Raccontalo al Polpo» per Affitto: i tuoi diritti: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const SITUAZIONI = {
  recesso: 'andarsene prima della scadenza', disdetta: 'la disdetta del proprietario', deposito: 'il deposito cauzionale',
  aumento: 'l\'aumento del canone', spese: 'le spese condominiali', registrazione: 'il contratto non registrato',
  morosita: 'l\'affitto non pagato e lo sfratto', riparazioni: 'guasti e riparazioni',
};
const TIPI = { libero: '4+4 a canone libero', concordato: '3+2 a canone concordato', transitorio: 'transitorio', studenti: 'per studenti' };
const TONO = { si: 'si', forse: 'forse', no: 'forse', dato: 'info' };

/** Le prime frasi di un testo lungo, per il riquadro della scoperta. */
const corto = (t, max = 240) => {
  const s = String(t || '').trim();
  if (s.length <= max) return s;
  const frasi = s.match(/[^.]+\.(\s|$)/g) || [s];
  let out = '';
  for (const f of frasi) { if ((out + f).length > max) break; out += f; }
  return (out || s.slice(0, max)).trim();
};

export default {
  strumento: 'affitto',
  nome: 'Affitto: i tuoi diritti',
  chiave: 'affitto-v1',
  parole: [' affitt', ' inquilin', 'padrone di casa', 'proprietario di casa', 'proprietaria di casa', 'locazione', ' locatore', 'cauzione', 'deposito cauzionale', 'sfratt', 'morosita', 'cedolare secca', 'aumento istat', 'canone mensile', ' 4+4', ' 3+2', 'contratto transitorio', 'contratto non registrato', ' deposito', 'padrona di casa', 'sono inquilin', 'andarmene prima', 'lasciare la casa', 'canone di locazione'],

  leggi(x, L, c) {
    const r = {}, g = [];
    // chi sei: prima i modi del proprietario, che contengono anche «il proprietario»
    if (L.ce(x, 'il mio inquilino', 'la mia inquilina', 'mio inquilino', 'mia inquilina', 'i miei inquilini', 'sono il proprietario', 'sono la proprietaria', 'sono proprietari', 'ho affittato', 'do in affitto', 'ho dato in affitto', 'affitto la mia casa', 'affitto il mio appartamento', "l'inquilino non", "l'inquilina non", "l'inquilino vuole", "l'inquilina vuole")) r.ruolo = 'proprietario';
    else if (L.ce(x, 'sono in affitto', 'vivo in affitto', 'abito in affitto', 'sto in affitto', ' inquilin', 'padrone di casa', 'proprietario di casa', 'proprietaria di casa', 'il proprietario', 'la proprietaria', "pago l'affitto", 'il mio affitto', 'casa in affitto', 'appartamento in affitto', 'locatore')) r.ruolo = 'inquilino';
    if (r.ruolo) g.push({ etichetta: 'Sei', valore: r.ruolo === 'proprietario' ? 'chi affitta' : 'in affitto', campi: ['ruolo'] });

    let sit = L.opzione(x, [
      ['recesso', ['andarmene prima', 'andare via prima', 'andarsene prima', 'lasciare la casa prima', 'lasciare casa prima', 'recesso', 'recedere', 'mi trasferisco', 'disdire il contratto', "disdire l'affitto", 'dare la disdetta', 'mandare la disdetta', 'dare disdetta', 'uscire dal contratto', 'trasferimento di lavoro']],
      ['disdetta', ['disdetta', 'non rinnovare', 'non vuole rinnovare', 'non mi rinnova', 'riavere la casa', 'rivuole la casa', 'vuole la casa', 'mi manda via', 'mandarmi via', 'finita locazione', 'vuole vendere']],
      ['deposito', ['deposito', 'cauzione', 'caparra']],
      ['aumento', ['aumento', 'aumentare', 'aumentato', ' istat', 'adeguamento del canone', 'aggiornamento del canone']],
      ['spese', ['spese condominiali', 'conguaglio', 'oneri accessori', 'spese di condominio', 'quote condominiali']],
      ['registrazione', ['non registrato', 'non e registrato', 'non e stato registrato', 'mai registrato', 'in nero', 'senza contratto', 'contratto a voce', 'canone piu basso', 'due contratti']],
      ['morosita', ['sfratt', 'morosita', 'moroso', 'morosa', "non pago l'affitto", 'non riesco a pagare', 'non mi paga', "non paga l'affitto", 'arretrat', 'mensilita non pagate', 'mesi non pagati', 'non ho pagato']],
      ['riparazioni', ['caldaia', 'guast', 'riparazion', 'riparare', 'infiltrazion', 'muffa', "perdita d'acqua", 'tubo rotto', 'si e rotto', 'si e rotta', 'non funziona', 'allagat', 'umidita']],
    ]);
    // la disdetta mandata dall'inquilino è un recesso; quella mandata dal proprietario resta una disdetta
    if (sit === 'recesso' && r.ruolo === 'proprietario' && L.ce(x, 'disdetta', 'riavere la casa')) sit = 'disdetta';
    if (sit) { r.situazione = sit; g.push({ etichetta: 'Il problema', valore: SITUAZIONI[sit], campi: ['situazione'] }); }

    const tipo = L.opzione(x, [['libero', ['4+4', '4 + 4', 'quattro piu quattro', 'canone libero']], ['concordato', ['3+2', '3 + 2', 'tre piu due', 'concordato', 'agevolato']], ['transitorio', ['transitori']], ['studenti', ['per studenti', 'universitari', 'fuori sede']]]);
    if (tipo) { r.tipo_contratto = tipo; g.push({ etichetta: 'Contratto', valore: TIPI[tipo], campi: ['tipo_contratto'] }); }

    const reg = L.opzione(x, [['a_voce', ['senza contratto', 'contratto a voce', 'nessun contratto', "non c'e un contratto", 'non ho un contratto', 'non abbiamo un contratto']], ['no', ['non registrato', 'non e registrato', 'non e stato registrato', "non l'ha registrato", 'mai registrato']], ['si', ['registrato']]]);
    if (reg) { r.registrato = reg; g.push({ etichetta: 'Registrato', valore: { si: 'sì', no: 'no', a_voce: 'non c\'è un contratto scritto' }[reg], campi: ['registrato'] }); }

    const ced = L.siNo(x, ['cedolare secca', 'cedolare'], ['senza cedolare', 'non ha la cedolare', 'niente cedolare', 'non ha scelto la cedolare', 'non ha optato per la cedolare']);
    if (ced !== null) { r.cedolare = ced; g.push({ etichetta: 'Cedolare secca', valore: ced ? 'sì' : 'no', campi: ['cedolare'] }); }

    // le date: inizio del contratto, disdetta ricevuta, riconsegna delle chiavi, atto di sfratto
    for (const d of L.date(x, { oggi: c.oggi })) {
      if (d.iso > c.oggi) continue;
      if (sit === 'morosita' && L.vicino(x, d.i, ['udienza'], 25, 4)) continue;
      if (sit === 'disdetta' && !r.data_disdetta && L.vicino(x, d.i, ['disdetta', 'raccomandata', 'arrivat', 'ricevut', 'lettera', ' pec'], 45, 4)) r.data_disdetta = d.iso;
      else if (sit === 'deposito' && !r.data_riconsegna && L.vicino(x, d.i, ['riconsegn', 'chiavi', 'lasciato', 'lasciata', 'uscit', 'andato via', 'andata via', 'andati via', 'trasloc', 'liberato'], 35, 4)) r.data_riconsegna = d.iso;
      else if (sit === 'morosita' && !r.data_notifica && L.vicino(x, d.i, ['notificat', 'intimazione', 'atto', 'citazione', 'arrivato lo sfratt', 'arrivata', 'arrivato', 'ricevut'], 30, 4)) r.data_notifica = d.iso;
      else if (!r.inizio && L.vicino(x, d.i, ['contratto', 'inizio', 'iniziato', 'firmat', 'decorre', 'entrat', 'in affitto dal', 'ci abito dal', 'ci vivo dal', 'abito li dal', 'vivo li dal', 'abito qui dal', 'vivo qui dal'], 35, 4)) r.inizio = d.iso;
    }
    // le date avanti: il giorno in cui vuoi lasciare la casa, l'udienza
    for (const d of L.date(x, { oggi: c.oggi, futuro: true })) {
      let iso = d.iso;
      if (iso < c.oggi && !/ \d{4}(?= )/.test(L.intorno(x, d.i, 0, 22))) iso = L.iso(L.piuMesi(iso, 12));
      if (iso < c.oggi) continue;
      if (sit === 'recesso' && !r.data_uscita && L.vicino(x, d.i, ['andarmene', 'lasciare', 'uscire', 'andare via', 'trasferisco', 'trasferimento', 'liberare'], 35, 4)) r.data_uscita = iso;
      else if (sit === 'morosita' && !r.data_udienza && L.vicino(x, d.i, ['udienza'], 25, 4)) r.data_udienza = iso;
    }
    if (r.inizio) g.push({ etichetta: 'Inizio del contratto', valore: L.breve(r.inizio), campi: ['inizio'] });
    if (r.data_disdetta) g.push({ etichetta: 'Disdetta arrivata', valore: L.breve(r.data_disdetta), campi: ['data_disdetta'] });
    if (r.data_riconsegna) g.push({ etichetta: 'Chiavi riconsegnate', valore: L.breve(r.data_riconsegna), campi: ['data_riconsegna'] });
    if (r.data_uscita) g.push({ etichetta: 'Vuoi lasciare la casa', valore: L.lungo(r.data_uscita), campi: ['data_uscita'] });
    if (r.data_notifica) g.push({ etichetta: 'Atto arrivato', valore: L.breve(r.data_notifica), campi: ['data_notifica'] });
    if (r.data_udienza) g.push({ etichetta: 'Udienza', valore: L.lungo(r.data_udienza), campi: ['data_udienza'] });

    // gli importi: canone, deposito, somma trattenuta, spese, nuovo canone chiesto
    const classe = (t) => {
      if (L.ce(t, 'deposit', 'cauzion', 'caparra')) return 'deposito';
      if (L.ce(t, 'spese', 'conguaglio', 'condominio')) return 'importo_spese';
      if (L.ce(t, 'al mese', 'mensil', 'canone', 'affitto', ' pago ', 'pagavo', 'pagando')) return 'canone';
      return null;
    };
    for (const s of L.soldi(x)) {
      const prima = x.slice(Math.max(0, s.i - 28), s.i + 1), dopo = x.slice(s.i, s.i + 28);
      let k = null;
      if (sit === 'deposito' && L.ce(prima, 'trattenut', 'trattien', 'tenuto', 'tenersi', 'si tiene', 'togliere', 'tolto')) k = 'trattenuta';
      else if (sit === 'aumento' && L.ce(prima, 'aumento a', 'aumentare a', 'portarlo a', 'portare a', 'passare a', 'nuovo canone', 'chiede ', 'vuole ')) k = 'canone_richiesto';
      else k = classe(dopo) || classe(prima);
      if (k === 'importo_spese' && sit !== 'spese') k = null;
      if (k && r[k] === undefined) r[k] = s.euro;
    }
    if (r.canone !== undefined) g.push({ etichetta: 'Canone', valore: `${L.euro(r.canone)} al mese`, campi: ['canone'] });
    if (r.deposito !== undefined) g.push({ etichetta: 'Deposito', valore: L.euro(r.deposito), campi: ['deposito'] });
    if (r.trattenuta !== undefined) g.push({ etichetta: 'Trattenuti', valore: L.euro(r.trattenuta), campi: ['trattenuta'] });
    if (r.canone_richiesto !== undefined) g.push({ etichetta: 'Nuovo canone chiesto', valore: L.euro(r.canone_richiesto), campi: ['canone_richiesto'] });
    if (r.importo_spese !== undefined) g.push({ etichetta: 'Spese chieste', valore: L.euro(r.importo_spese), campi: ['importo_spese'] });

    if (sit === 'recesso') {
      const m = L.opzione(x, [['gravi', ['trasferimento', 'trasferit', 'trasferisco', 'nuovo lavoro', 'lavoro in un', 'malattia', 'perso il lavoro', 'licenziat', 'gravi motivi']], ['clausola', ['clausola', 'il contratto permette', 'il contratto prevede']]]);
      if (m) { r.motivo_recesso = m; g.push({ etichetta: 'Motivo', valore: m === 'gravi' ? 'gravi motivi' : 'clausola del contratto', campi: ['motivo_recesso'] }); }
    }
    if (sit === 'disdetta') {
      const m = L.opzione(x, [['uso_proprio', ['per suo figlio', 'per sua figlia', 'per i figli', 'andarci a vivere', 'viverci lui', 'viverci lei', 'uso proprio', 'per sua madre', 'per suo padre', 'ci vuole abitare', 'ci vuole tornare', 'per un familiare']], ['vendita', ['vendere', 'vendita']], ['ristrutturazione', ['ristruttur', 'demolizion']], ['nessuno', ['senza motivo', 'nessun motivo', 'senza un motivo', 'senza dire perche', 'senza spiegare']]]);
      if (m) { r.motivo_disdetta = m; g.push({ etichetta: 'Motivo della disdetta', valore: { uso_proprio: 'uso per sé o per i familiari', vendita: 'vendita', ristrutturazione: 'ristrutturazione', nessuno: 'nessun motivo' }[m], campi: ['motivo_disdetta'] }); }
    }
    if (sit === 'morosita') {
      const m = x.match(/ (\d+|un|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici) (mesi|mese|mensilita|rate|canoni)(?: di affitto)? (?:non pagat|arretrat|di arretrat|indietro|senza pagare)/) || x.match(/ non (?:pago|paga|pagano|ho pagato|ha pagato) (?:l'affitto )?da (\d+|un|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici) mes/);
      const n = m ? L.numero(m[1]) : null;
      if (n) { r.rate_non_pagate = n; g.push({ etichetta: 'Mensilità non pagate', valore: String(n), campi: ['rate_non_pagate'] }); }
      if (r.ruolo !== 'proprietario' && L.ce(x, 'perso il lavoro', 'licenziat', 'cassa integrazione', 'disoccupat', 'malattia', 'sono malat', 'mi sono ammalat')) { r.difficolta = true; g.push({ etichetta: 'Difficoltà arrivate dopo', valore: 'sì', campi: ['difficolta'] }); }
    }
    if (sit === 'riparazioni') {
      const t = L.opzione(x, [['urgente', ['urgente', "perdita d'acqua", 'allag', 'senza riscaldamento', 'niente riscaldamento', 'senza acqua calda', "niente acqua calda", 'senza acqua', ' gas ']], ['vecchiaia', ['infiltrazion', 'vecchia', 'vecchio', 'usurat', 'muffa', 'umidita']], ['uso', ['lampadina', 'rubinetto che gocciola', 'piccola manutenzione', 'sciacquone', 'guarnizion']]]);
      if (t) { r.tipo_guasto = t; g.push({ etichetta: 'Guasto', valore: { urgente: 'urgente', vecchiaia: 'vecchiaia o evento', uso: 'usura da uso quotidiano' }[t], campi: ['tipo_guasto'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const chi = r.ruolo === 'proprietario' ? 'Affitti una casa' : r.ruolo === 'inquilino' ? 'Sei in affitto' : 'Un problema con l\'affitto';
    return `${chi}${r.situazione ? `: ${SITUAZIONI[r.situazione]}` : ''}${r.tipo_contratto ? `, contratto ${TIPI[r.tipo_contratto]}` : ''}${r.canone ? `, ${L.euro(r.canone)} al mese` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    {
      id: 'situazione', testo: 'Che cosa succede?',
      scelte: [['recesso', 'Voglio andarmene prima della scadenza'], ['disdetta', 'Il proprietario vuole riavere la casa'], ['deposito', 'Il deposito va restituito'], ['aumento', 'Aumento del canone'], ['spese', 'Spese condominiali'], ['morosita', 'Affitto non pagato, sfratto'], ['riparazioni', 'Guasti e riparazioni']],
    },
    { id: 'ruolo' },
    { id: 'tipo_contratto', quando: (r) => ['recesso', 'disdetta', 'aumento'].includes(r.situazione) },
    { id: 'inizio', testo: 'Da quando è iniziato il contratto? È la data scritta nel contratto.', quando: (r) => ['recesso', 'disdetta', 'deposito'].includes(r.situazione) },
  ],

  async scoperte(r, L, c) {
    if (!r.situazione) return [];
    const { valutaAffitto, daRisposte } = await import('./regole.js');
    const { situazione, contratto } = daRisposte(r);
    const e = valutaAffitto(situazione, contratto, { oggi: c.oggi });
    const fonte = (e.fonti || [])[0]?.titolo || '';
    const out = [];
    const v = e.verdetto;
    if (v && !/^(Scegli|Servono)/.test(v.titolo)) out.push({ tono: TONO[v.tono] || 'info', titolo: v.titolo + (/[.?!]$/.test(v.titolo) ? '' : '.'), testo: corto(v.testo), fonte });
    const voce = (e.voci || []).find((m) => m.esito === 'si' || m.esito === 'no');
    if (voce) out.push({ tono: voce.esito === 'si' ? 'si' : 'forse', titolo: voce.titolo + '.', testo: corto(voce.spiegazione), fonte: (e.fonti || [])[1]?.titolo || fonte });
    const prossime = (e.scadenze || []).filter((s) => !s.scaduta && !(v?.titolo || '').includes(L.lungo(s.data))).slice(0, 2);
    if (prossime.length) out.push({ tono: 'info', titolo: prossime.map((s) => `${s.titolo}: ${L.lungo(s.data)}`).join('. ') + '.', testo: 'Le date sono calcolate da quello che mi hai detto: controllale sul contratto.', fonte });
    return out.slice(0, 3);
  },

  esempi: [
    ['Il proprietario non mi vuole ridare il deposito di 1500 euro, ho lasciato la casa il 31 ottobre', { ruolo: 'inquilino', situazione: 'deposito', deposito: 1500, data_riconsegna: 'AAAA-10-31' }],
    ['mi e arrivata la disdetta del contratto di affitto il 20 novembre, contratto 4+4 iniziato il 1 maggio 2023, il padrone di casa dice che serve per suo figlio', { ruolo: 'inquilino', situazione: 'disdetta', tipo_contratto: 'libero', data_disdetta: 'AAAA-11-20', inizio: '2023-05-01', motivo_disdetta: 'uso_proprio' }],
    ['devo andarmene prima della scadenza per un trasferimento di lavoro, pago 750 euro al mese', { situazione: 'recesso', motivo_recesso: 'gravi', canone: 750 }],
    ['il proprietario vuole aumentare l\'affitto con l\'istat ma ha la cedolare secca', { ruolo: 'inquilino', situazione: 'aumento', cedolare: true }],
    ['sono in affitto da 3 anni senza contratto, pago 500 euro in nero', { ruolo: 'inquilino', situazione: 'registrazione', registrato: 'a_voce', canone: 500 }],
    ['ho perso il lavoro e ho tre mesi di affitto non pagati, mi e arrivato lo sfratto il 10 novembre', { situazione: 'morosita', rate_non_pagate: 3, difficolta: true, data_notifica: 'AAAA-11-10' }],
    ['la caldaia e rotta da una settimana e il padrone di casa non la ripara, siamo senza riscaldamento', { ruolo: 'inquilino', situazione: 'riparazioni', tipo_guasto: 'urgente' }],
    ['il mio inquilino non paga l\'affitto da 4 mesi, il canone e di 900 euro', { ruolo: 'proprietario', situazione: 'morosita', rate_non_pagate: 4, canone: 900 }],
    ['mi chiedono 800 euro di conguaglio delle spese condominiali, sono inquilina', { ruolo: 'inquilino', situazione: 'spese', importo_spese: 800 }],
    ['contratto 3+2 concordato, voglio dare la disdetta per andare a vivere col mio compagno', { situazione: 'recesso', tipo_contratto: 'concordato' }],
  ],
};
