// «Raccontalo al Polpo» per Un'eredità: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il tono è quello del lutto: frasi brevi, solo le scadenze, niente battute.

// Chi è morto (dal punto di vista di chi scrive) → che legame ha chi scrive con lui o lei.
const LEGAME = { padre: 'figlio', madre: 'figlio', coniuge: 'coniuge', figlio: 'genitore', fratello: 'fratello', nonno: 'nipote_retta', zio: 'parente', suocero: 'parente' };
const TU_SEI = { coniuge: 'il coniuge', figlio: 'figlio o figlia', nipote_retta: 'nipote', genitore: 'genitore', fratello: 'fratello o sorella', parente: 'un altro parente' };
const MORTE = ['e morto', 'e morta', 'morto ', 'morta ', 'mancat', 'a mancare', 'decedut', 'decesso', 'scompars', 'funeral', 'ci ha lasciat', 'lutto', 'morte'];
const PAROLA_NUMERO = 'due|tre|quattro|cinque|sei|sette|otto';

export default {
  strumento: 'eredita',
  nome: 'Un\'eredità: cosa fare e entro quando',
  chiave: 'eredita-v1',
  parole: ['ha lasciato un testamento', 'lasciato un testamento', 'lasciato il testamento', 'eredita', 'successione', 'rinuncia all\'eredita', 'rinunciare all\'eredita', 'beneficio d\'inventario', 'testamento', ' erede ', ' eredi ', 'e morto', 'e morta', 'morto mio', 'morta mia', 'e mancato', 'e mancata', 'venuto a mancare', 'venuta a mancare', 'decesso', 'deceduto', 'deceduta', 'defunto', 'defunta', 'funerale', ' lutto', 'voltura'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null) return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    const p = L.parente(x);
    const legame = p ? LEGAME[p.id] : null;
    metti('legame', legame || undefined, 'Tu sei', TU_SEI[legame]);
    if (legame === 'coniuge') { r.coniuge = true; g[g.length - 1].campi.push('coniuge'); }
    else if (['padre', 'madre'].includes(p?.id) && new RegExp(` (${p.id === 'padre' ? 'mia madre|mia mamma' : 'mio padre|mio papa|babbo'}) (e viva|e vivo|e ancora|vive|sta)`).test(x)) metti('coniuge', true, 'Coniuge', 'vivo');

    const d = L.date(x, { oggi: c.oggi });
    const morte = d.find((y) => L.vicino(x, y.i, MORTE, 40, 20)) || d[0];
    metti('data_decesso', morte?.iso, 'Il giorno', morte && `${morte.circa ? 'circa ' : ''}${L.breve(morte.iso)}`);

    // quanti figli: «siamo tre fratelli», «ha lasciato due figli», «io e mio fratello», «figlio unico»
    let figli = null;
    const siamo = x.match(new RegExp(` siamo (?:in )?(${PAROLA_NUMERO}) (?:figli|fratelli|sorelle)`));
    if (siamo && legame === 'figlio') figli = L.numero(siamo[1]);
    else if (legame === 'figlio' && L.ce(x, 'figlio unico', 'figlia unica')) figli = 1;
    else if (legame === 'figlio' && L.ce(x, ' io e mio fratello', ' io e mia sorella')) figli = 2;
    else if (['coniuge', 'figlio'].includes(legame) || !legame) figli = L.conta(x, 'figli');
    if (L.ce(x, 'non avevamo figli', 'non aveva figli', 'senza figli', 'nessun figlio', 'non ha figli', 'non ha avuto figli')) figli = 0;
    metti('figli', figli ?? undefined, 'Figli', figli);

    const test = L.ce(x, 'senza testamento', 'nessun testamento', 'non ha lasciato testamento', 'non ha fatto testamento', 'non c\'e testamento', 'non ha lasciato nessun testamento') ? 'no'
      : L.ce(x, 'non so se c\'e un testamento', 'non so se ha fatto testamento', 'non so se ha lasciato') ? 'non_so'
      : L.ce(x, 'testamento') ? 'si' : null;
    metti('testamento', test || undefined, 'Testamento', { si: 'sì', no: 'no', non_so: 'non si sa' }[test]);
    if (test === 'si') {
      const tipo = L.opzione(x, [['olografo', ['olografo', 'scritto a mano', 'di suo pugno']], ['notaio', ['notaio', 'notarile']]]);
      metti('testamento_tipo', tipo || undefined, 'Tipo di testamento', { olografo: 'scritto a mano', notaio: 'dal notaio' }[tipo]);
    }

    if (L.ce(x, ' una casa', 'la casa', 'sua casa', 'appartament', 'immobil', 'terren', 'villetta', 'seconda casa')) metti('immobili', true, 'Casa o terreni', 'sì');
    if (L.ce(x, 'conto corrente', ' conti ', ' conto ', 'libretto', 'titoli', 'cassetta di sicurezza', 'in banca', 'risparmi')) metti('conti', true, 'Conti o risparmi', 'sì');
    if (L.ce(x, ' auto ', ' macchina', ' moto ')) metti('veicoli', true, 'Auto o moto', 'sì');
    if (L.ce(x, 'ditta', 'impresa', 'partita iva', 'quote di societa', 'negozio')) metti('impresa', true, 'Impresa', 'sì');
    if (L.ce(x, 'all\'estero')) metti('estero', true, 'Beni all\'estero', 'sì');

    const debiti = L.ce(x, 'nessun debito', 'senza debiti', 'non aveva debiti', 'non ci sono debiti') ? 'no'
      : L.ce(x, 'non so se aveva debiti', 'non so se ci sono debiti', 'forse debiti', 'paura dei debiti', 'temo debiti', 'temo che avesse debiti') ? 'non_so'
      : L.ce(x, 'debit', 'mutuo', 'prestito', 'finanziaria', 'cartelle esattoriali') ? 'si' : null;
    metti('debiti_ns', debiti || undefined, 'Debiti', { si: 'sì', no: 'no', non_so: 'non si sa' }[debiti]);

    const possesso = L.siNo(x, ['vivo nella sua casa', 'abito nella sua casa', 'vivo in casa sua', 'abito in casa sua', 'vivevo con', 'abitavo con', 'ho le chiavi', 'ho le sue chiavi', 'uso la sua', 'ho la sua', 'ho preso la sua', 'ho i suoi'], ['non ho toccato niente', 'non ho preso niente', 'non ho niente di suo']);
    metti('possesso', possesso ?? undefined, 'Beni in mano', possesso ? 'sì' : 'no');

    const intenzione = L.ce(x, 'non so se accettare', 'non so se rinunciare', 'accettare o rinunciare') ? 'non_so'
      : L.ce(x, 'rinunciare', 'voglio rinunciare', 'fare la rinuncia', 'non voglio l\'eredita') ? 'rinunciare'
      : L.ce(x, 'accettare', 'voglio accettare') ? 'accettare' : null;
    metti('intenzione', intenzione || undefined, 'Pensi di', { non_so: 'non hai ancora deciso', rinunciare: 'rinunciare', accettare: 'accettare' }[intenzione]);
    if (L.ce(x, 'minorenn', 'figlio minore', 'figlia minore', 'figli minori')) metti('minori', true, 'Minori tra gli eredi', 'sì');
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    return r.data_decesso ? `Le scadenze partono dal ${L.lungo(r.data_decesso)}. Ti dico solo quelle.` : 'Ti dico solo le scadenze. Per calcolarle serve il giorno.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'data_decesso', testo: 'In che giorno è mancata la persona? Da lì partono le scadenze.' },
    { id: 'possesso', testo: 'Hai in mano qualcosa di suo? Per esempio vivi nella sua casa o hai le chiavi, l\'auto, i conti.' },
    { id: 'legame' },
  ],

  async scoperte(r, L, c) {
    if (!r.data_decesso) return [];
    const [{ valutaEredita, FONTI }, { situazione }] = await Promise.all([import('./regole.js'), import('./domande.js')]);
    const e = valutaEredita(situazione(r), { oggi: c.oggi });
    const out = [];
    const minuscola = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    // un termine già passato si dice una volta, senza allarme
    const passata = e.scadenze.find((s) => s.scaduta && s.importante);
    if (passata) out.push({ tono: 'forse', titolo: `${L.lungo(passata.data)}: era l'${minuscola(passata.titolo)}.`, testo: 'Si può ancora rimediare: lo strumento ti dice come.', fonte: FONTI[passata.fonte]?.titolo || '' });
    for (const s of e.scadenze.filter((s) => !s.scaduta)) {
      if (out.length >= 3) break;
      out.push({ tono: s.id === 'tre_mesi' ? 'forse' : 'info', titolo: `${L.lungo(s.data)}: ${minuscola(s.titolo)}.`, testo: s.condizionale ? 'Solo se è dovuta.' : '', fonte: FONTI[s.fonte]?.titolo || '' });
    }
    return out;
  },

  esempi: [
    ['e morto mio padre il 20 novembre, viveva da solo, ha lasciato una casa e un conto in banca', { legame: 'figlio', data_decesso: 'AAAA-11-20', immobili: true, conti: true }],
    ['mia madre e mancata la settimana scorsa, io vivo nella sua casa', { legame: 'figlio', possesso: true, immobili: true }],
    ['mio marito e morto ieri, abbiamo due figli', { legame: 'coniuge', coniuge: true, figli: 2 }],
    ['vorrei rinunciare all\'eredita di mio zio perche aveva tanti debiti', { legame: 'parente', intenzione: 'rinunciare', debiti_ns: 'si' }],
    ['devo fare la dichiarazione di successione per mia nonna, deceduta il 3 marzo', { legame: 'nipote_retta', data_decesso: 'AAAA-03-03' }],
    ['e mancato mio fratello, non ha lasciato testamento e non aveva figli', { legame: 'fratello', testamento: 'no', figli: 0 }],
    ['mio padre ha lasciato un testamento scritto a mano, siamo tre fratelli', { legame: 'figlio', testamento: 'si', testamento_tipo: 'olografo', figli: 3 }],
    ['non so se accettare l\'eredita, non so se ci sono debiti', { intenzione: 'non_so', debiti_ns: 'non_so' }],
    ['lutto in famiglia, cosa devo fare con la successione', {}],
  ],
};
