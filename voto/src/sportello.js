// «Raccontalo al Polpo» per Come si vota: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Solo procedure: niente partiti, liste o candidati, nemmeno se la frase li nomina.

const ELEZIONI = { comunali: 'comunali', regionali: 'regionali', politiche: 'politiche', europee: 'europee', referendum: 'referendum' };
const FUORI = { studio: 'per studio', lavoro: 'per lavoro', cure: 'per cure', caregiver: 'per assistere un familiare' };
const TESSERA = { piena: 'spazi finiti', persa: 'persa o rubata', rovinata: 'rovinata', mai: 'mai ricevuta', ok: 'in regola' };
const NAZIONALI = ['politiche', 'europee', 'referendum'];
const PAROLA_NUMERO = 'un|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici';

export default {
  strumento: 'voto',
  nome: 'Come si vota',
  chiave: 'voto-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['votare', 'come voto', 'voto alle', 'alle comunali', 'alle regionali', 'alle europee', 'alle politiche', 'si vota il', 'fuori sede', 'tessera elettorale', 'seggio', 'sezione elettorale', 'come si vota', 'voto a domicilio', 'votare a casa', 'aire ', '\'aire', 'elezioni', 'liste elettorali', 'ufficio elettorale', 'scheda elettorale', 'voto per corrispondenza', 'lista aggiunta', 'cabina elettorale'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    const tipo = L.opzione(x, [
      ['europee', ['europee', 'parlamento europeo', 'europarlament']],
      ['comunali', ['comunali', 'amministrative', 'sindaco', 'consiglio comunale']],
      ['regionali', ['regionali', 'presidente della regione', 'consiglio regionale']],
      ['referendum', ['referendum']],
      ['politiche', ['politiche', 'camera', 'senato', 'parlamento']],
    ]);
    metti('tipo', tipo, 'Si vota per', ELEZIONI[tipo]);
    if (tipo === 'referendum') {
      const ref = L.opzione(x, [['abrogativo', ['abrogativ', 'quorum']], ['costituzionale', ['costituzional', 'confermativ']]]);
      metti('referendum', ref, 'Referendum', ref);
    }
    // la data del voto è nel futuro: «il 12 aprile» detto a dicembre è quello dell'anno prossimo
    const futuro = L.date(x, { oggi: c.oggi, futuro: true }).map((d) => (d.iso < c.oggi && !/ \d{4} /.test(x.slice(d.i, d.i + 25)) ? { ...d, iso: `${+d.iso.slice(0, 4) + 1}${d.iso.slice(4)}` } : d)).filter((d) => d.iso >= c.oggi);
    const dv = futuro.find((d) => L.vicino(x, d.i, ['si vota', 'elezioni', 'voto', 'votazion', 'referendum', 'urne'], 40, 15));
    metti('data', dv?.iso, 'Si vota il', dv && L.breve(dv.iso));

    const eta = L.eta(x);
    metti('eta', eta, 'Età', eta !== null && `${eta} anni`);
    const citt = L.ce(x, 'extracomunitar', 'permesso di soggiorno', 'cittadino straniero', 'non sono cittadino') ? 'altra'
      : L.ce(x, 'cittadino europeo', 'cittadina europea', 'cittadino ue', 'cittadina ue', 'sono francese', 'sono tedesc', 'sono spagnol', 'sono rumen', 'sono romen', 'sono polacc', 'sono belga', 'sono olandese', 'sono portoghese', 'sono greco', 'sono greca', 'sono bulgar', 'sono austriac', 'lista aggiunta') ? 'ue'
      : L.ce(x, 'sono italian', 'cittadino italiano', 'cittadina italiana', 'aire', 'fuori sede') ? 'italiana' : null;
    metti('cittadinanza', citt, 'Cittadinanza', { italiana: 'italiana', ue: 'Unione europea', altra: 'fuori dall\'UE' }[citt]);

    // all'estero: iscritto all'AIRE o fuori per un periodo
    const estero = L.ce(x, 'aire', 'vivo all\'estero', 'residente all\'estero', 'abito all\'estero') ? 'aire'
      : L.ce(x, 'erasmus', 'sono all\'estero per', 'all\'estero per qualche mese', 'all\'estero per lavoro', 'all\'estero per studio', 'temporaneamente all\'estero') ? 'temporaneo' : null;
    // fuori sede in Italia: «fuori sede», «studio a Bologna», «in un'altra regione»
    const fs = !estero && L.ce(x, 'fuori sede', 'fuorisede', 'in un\'altra regione', 'altra regione')
      ? (L.opzione(x, [['caregiver', ['assisto', 'accompagno mio', 'accompagno mia']], ['cure', ['mi curo', 'cure', 'ricoverat', 'terapi']], ['studio', ['studi', 'universita', 'studente', 'studentessa']], ['lavoro', ['lavor']]]) || null)
      : null;
    if (estero) metti('estero', estero, 'Estero', estero === 'aire' ? 'iscritto all\'AIRE' : 'all\'estero per un periodo');
    else if (fs || L.ce(x, 'vivo in italia', 'abito in italia')) metti('estero', 'no', 'Vivi in', 'Italia');
    if (estero === 'temporaneo') {
      const mot = L.opzione(x, [['studio', ['erasmus', 'studi', 'universita']], ['lavoro', ['lavor']], ['cure', ['cure', 'mi curo']]]);
      metti('motivo_estero', mot, 'All\'estero', FUORI[mot]);
    }
    if (fs) {
      metti('fuori_sede', fs, 'Fuori sede', FUORI[fs]);
    }
    if (fs || estero === 'temporaneo') {
      const m = x.match(new RegExp(` (\\d{1,2}|${PAROLA_NUMERO}) mesi`));
      const mesi = m ? L.numero(m[1]) : L.ce(x, 'tutto l\'anno', 'anno accademico') ? 12 : null;
      metti(estero === 'temporaneo' ? 'mesi_estero' : 'mesi_fuori', mesi, 'Per', mesi && `${mesi} mesi`);
      const dal = L.date(x, { oggi: c.oggi }).find((d) => L.vicino(x, d.i, [' dal', 'da quando', 'trasferit', 'sono qui da', 'mi sono spostat'], 20, 8));
      metti('dal', dal?.iso, 'Fuori sede dal', dal && L.breve(dal.iso));
    } else if (L.ce(x, 'non sono fuori sede', 'voto dove abito')) metti('fuori_sede', 'no', 'Fuori sede', 'no');

    // i Comuni: dove sei iscritto (va nell'ancora #istat=) e dove abiti per studio o lavoro (solo per i calcoli)
    let iscritto = null, domicilio = null;
    for (const k of c.comuni) {
      const prima = x.slice(Math.max(0, k.i - 30), k.i);
      if (fs && !domicilio && /(studi\w*|lavor\w*|abito|vivo|sto|domicili\w*|mi curo|curo|ricoverat\w*|universita|sede|trasferit\w*) (a|ad|in|di) $/.test(prima)) domicilio = k;
      else if (!iscritto) iscritto = k;
    }
    if (iscritto) { r.istat = iscritto.istat; g.push({ etichetta: 'Iscritto a', valore: iscritto.nome, campi: ['istat'] }); }
    if (domicilio) { r.istat_domicilio = domicilio.istat; g.push({ etichetta: 'Abiti a', valore: domicilio.nome, campi: ['istat_domicilio'] }); }

    const tess = L.opzione(x, [['piena', ['tessera piena', 'e piena', 'pieni i timbri', 'tessera e piena', 'finiti gli spazi', 'spazi finiti', 'non ci sono piu spazi', 'senza spazi']], ['persa', ['persa', 'perso la tessera', 'smarrit', 'rubat']], ['rovinata', ['rovinat', 'rotta', 'strappat']], ['mai', ['mai ricevut', 'non ho la tessera', 'non ho mai avuto la tessera', 'non mi e arrivata la tessera']]]);
    if (tess && L.ce(x, 'tessera')) metti('tessera', tess, 'Tessera', TESSERA[tess]);
    if (L.ce(x, 'non posso uscire di casa', 'non puo uscire di casa', 'allettat', 'votare a casa', 'voto a domicilio', 'votare da casa', 'attaccato alla macchina', 'ossigeno')) metti('casa', true, 'Voto a casa', 'sì');
    if (L.ce(x, 'ricoverat', 'in ospedale')) metti('ricoverato', true, 'In ospedale', 'sì');
    if (L.ce(x, 'non vedente', 'non vedo', 'cieco', 'cieca', 'accompagnatore in cabina', 'qualcuno in cabina')) metti('aiuto_cabina', true, 'Aiuto in cabina', 'sì');
    if (L.ce(x, 'sedia a rotelle', 'sedia a ruote', 'carrozzina', 'barriere architettoniche')) metti('barriere', true, 'Sedia a ruote', 'sì');
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const per = r.tipo ? (r.tipo === 'referendum' ? ' al referendum' : ` alle ${r.tipo}`) : '';
    if (r.fuori_sede && r.fuori_sede !== 'no') return `Votare${per} da fuori sede, ${FUORI[r.fuori_sede]}.`;
    if (r.estero === 'aire') return `Votare${per} dall'estero, con l'AIRE.`;
    if (r.estero === 'temporaneo') return `Votare${per} mentre sei all'estero per un periodo.`;
    if (r.tessera && r.tessera !== 'ok') return `La tessera elettorale: ${TESSERA[r.tessera]}.`;
    if (r.casa || r.ricoverato) return `Votare${per} ${r.casa ? 'da casa' : 'in ospedale'}.`;
    return `Come si vota${per}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tipo', testo: 'Per che cosa si vota?' },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune sei iscritto per votare? Di solito è quello di residenza.', imposta: (r, k) => { r.istat = k.istat; } },
    { id: 'mesi_fuori', testo: 'Per quanti mesi in tutto resti fuori sede?', quando: (r) => ['studio', 'lavoro', 'cure', 'caregiver'].includes(r.fuori_sede) && (!r.tipo || NAZIONALI.includes(r.tipo)) },
  ],

  async scoperte(r, L, c) {
    const fuori = ['studio', 'lavoro', 'cure', 'caregiver'].includes(r.fuori_sede);
    if (!r.tipo && !fuori && !r.estero && !r.tessera && !r.casa) return [];
    const [{ comeSiVota, REGIONI }, { argomenti }] = await Promise.all([import('./regole.js'), import('./domande.js')]);
    // i Comuni per il confronto delle regioni, dai Comuni letti nella frase (codice ISTAT e regione: dati pubblici)
    const codice = Object.fromEntries(Object.entries(REGIONI).map(([k, v]) => [v, String(k).padStart(2, '0')]));
    const comune = (istat) => { const k = c.comuni.find((y) => y.istat === istat); return k ? { istat: k.istat, nome: k.nome, sigla: k.sigla, regione: codice[k.regione] || '' } : undefined; };
    // il voto fuori sede vale per politiche, europee e referendum: se non sai ancora quale, il motore conta per i voti nazionali
    // (tessera e voto a casa hanno le stesse regole per tutti i voti nazionali)
    const nazionale = !r.tipo && (fuori || r.estero || r.tessera || r.casa);
    const { persona, elezione } = argomenti({ ...r, tipo: r.tipo || (nazionale ? 'politiche' : undefined) });
    delete persona.istat; delete persona.istat_domicilio;
    if (fuori) { persona.cittadinanza ??= 'italiana'; persona.estero ??= 'no'; }
    const v = comeSiVota({ ...persona, comune: comune(r.istat), comune_domicilio: comune(r.istat_domicilio) }, elezione, { oggi: c.oggi });
    const frase = (t) => String(t || '').split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0];
    const fonte = (x) => (x?.fonti?.[0] ? (v.fonti.find((f) => f.id === x.fonti[0])?.titolo || '') : '');
    const out = [];
    const voci = v.blocchi.flatMap((b) => b.voci.map((x) => ({ ...x, blocco: b.id })));
    // prima un «no» che cambia tutto (per le comunali non c'è il voto fuori sede, stessa regione…)
    const no = voci.find((x) => x.esito === 'no' && ['fuori_sede', 'estero', 'salute'].includes(x.blocco));
    if (no) out.push({ tono: 'forse', titolo: `${no.titolo}.`, testo: frase(no.testo), fonte: fonte(no) });
    // poi quello che puoi fare, e le scadenze da rispettare calcolate dal motore (domanda di voto fuori sede, opzione AIRE, voto a casa)
    const scad = v.scadenze.filter((s) => !s.scaduta && s.azione);
    const si = voci.find((x) => x.esito === 'si' && ['fuori_sede', 'estero', 'salute', 'tessera'].includes(x.blocco)) || voci.find((x) => x.esito === 'forse' && x.blocco === 'tessera');
    if (si && out.length < 3) out.push({ tono: si.esito === 'si' ? 'si' : 'info', titolo: `${si.titolo}.`, testo: scad.length && si.blocco === 'fuori_sede' ? '' : frase(si.testo), fonte: fonte(si) });
    for (const s of scad) {
      if (out.length >= 3) break;
      out.push({ tono: 'forse', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: nazionale && /fuori sede/.test(s.titolo) ? 'Vale per politiche, europee e referendum; per comunali e regionali voti nel tuo Comune.' : frase(s.testo), fonte: s.fonte?.titolo || '' });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['sono di Bari ma studio a Bologna fuori sede da settembre, posso votare qui al referendum?', { tipo: 'referendum', fuori_sede: 'studio', cittadinanza: 'italiana', estero: 'no' }],
    ['lavoro a Milano fuori sede per tutto l\'anno, sono residente a Palermo: come voto alle politiche?', { tipo: 'politiche', fuori_sede: 'lavoro', mesi_fuori: 12 }],
    ['la mia tessera elettorale e piena, come faccio per le comunali?', { tipo: 'comunali', tessera: 'piena' }],
    ['ho perso la tessera elettorale', { tessera: 'persa' }],
    ['vivo all\'estero e sono iscritto all\'aire, posso votare per corrispondenza?', { estero: 'aire', cittadinanza: 'italiana' }],
    ['sono in erasmus a Madrid per 6 mesi, come voto alle europee?', { tipo: 'europee', estero: 'temporaneo', motivo_estero: 'studio' }],
    ['mia madre e allettata e non puo uscire di casa, puo votare a casa?', { casa: true }],
    ['sono un cittadino europeo, sono francese e vivo a Torino: posso votare alle comunali?', { cittadinanza: 'ue', tipo: 'comunali' }],
    ['si vota il 12 aprile per le regionali, sono in sedia a rotelle', { tipo: 'regionali', data: 'AAAA-04-12', barriere: true }],
    ['sono fuori sede per studio, quando devo fare la domanda?', { fuori_sede: 'studio' }],
  ],
};
