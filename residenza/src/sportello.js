// «Raccontalo al Polpo» per Cambio di residenza: chi avvisare. Dalla frase di chi trasloca alle
// risposte del questionario. Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole
// si caricano con import() solo per le scoperte. I due Comuni vanno nell'ancora (#istat=<arrivo>&da=<partenza>),
// mai i dati personali.

const TIPI = { altro_comune: 'in un altro Comune', stesso_comune: 'nello stesso Comune', estero: 'rientro dall\'estero' };
const CASA = { proprieta: 'di proprietà', affitto: 'in affitto', comodato: 'in comodato', famiglia: 'con chi ci abita già' };
const VECCHIA = { mia_tengo: 'tua, la tieni', mia_vendo: 'tua, la vendi', affitto: 'in affitto', altri: 'non tua' };
const ESITO = { attesa: 'aspetti i controlli', vigili: 'sono passati i vigili', confermata: 'confermata', preavviso: 'preavviso di rigetto' };
const PASSATO = ['ho traslocato', 'abbiamo traslocato', 'ho gia traslocato', 'mi sono trasferit', 'ci siamo trasferit', 'sono andat', 'traslocato', 'ho cambiato casa', 'abbiamo cambiato casa', 'mi sono spostat'];
const FUTURO = ['traslochero', 'traslocheremo', 'traslochiamo', 'trasloco il', 'trasloco a', 'trasloco da', 'trasloco nel', 'trasloco tra', 'il trasloco e', 'trasloco sara', 'mi trasferisco', 'ci trasferiamo', 'mi trasferiro', 'andro a vivere', 'andremo a vivere', 'devo traslocare', 'dobbiamo traslocare'];

export default {
  strumento: 'residenza',
  nome: 'Cambio di residenza: chi avvisare',
  chiave: 'residenza-v1',
  ancora: (r) => [r.istat && `istat=${r.istat}`, r.da && r.da !== r.istat && `da=${r.da}`].filter(Boolean).join('&'),
  parole: [' trasloc', 'chi devo avvisare', 'chi avvisare', 'chi va avvisato', 'a chi va comunicato', 'a chi devo comunicare', 'comunicare il nuovo indirizzo', 'nuovo indirizzo', 'cambio di indirizzo', 'cambio indirizzo', 'cambiare indirizzo', 'cambio di residenza', 'cambiare residenza', 'cambio residenza', 'dichiarazione di residenza', 'residenza online', 'residenza su anpr', ' anpr', 'spostare la residenza', 'sposto la residenza', 'trasferire la residenza', 'trasferito la residenza', 'prendo la residenza', 'fatto la residenza', 'fare la residenza', 'nello stesso comune', 'passati i vigili', 'passano i vigili', 'i vigili per la residenza', 'controllo della residenza', 'rigetto della residenza', 'respinto la residenza', 'casa nuova'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // i due Comuni: «da Bologna a Roma», «lascio Napoli per Caserta», «vado a vivere a Monza»
    let da = null, a = null;
    for (const k of c.comuni) {
      const prima = x.slice(Math.max(0, k.i - 16), k.i);
      if (!da && /(?:^| )(da|dal comune di|lascio|lasciamo|via da|parto da|partiamo da)\s*$/.test(prima)) da = k;
      else if (!a) a = k;
    }
    const stesso = L.ce(x, 'stesso comune', 'stessa citta', 'stesso paese', 'nella stessa via', 'nello stesso');
    const estero = L.ce(x, 'dall\'estero', 'rientro in italia', 'rientrare in italia', 'torno in italia', 'tornato in italia', 'tornata in italia', 'torno a vivere in italia', 'dall\'aire');
    if (stesso && !a && da) { a = da; }
    const tipo = estero ? 'estero' : stesso ? 'stesso_comune' : (da && a && da.istat !== a.istat) || L.ce(x, 'altro comune', 'un\'altra citta') ? 'altro_comune' : null;
    metti('tipo', tipo, 'Trasloco', TIPI[tipo]);
    if (a) {
      Object.assign(r, { istat: a.istat, comune: a.nome, sigla: a.sigla, regione: a.regione });
      g.push({ etichetta: tipo === 'stesso_comune' ? 'Comune' : 'Vai a', valore: `${a.nome} (${a.sigla})`, campi: ['istat', 'comune', 'sigla', 'regione'] });
    }
    if (da && tipo !== 'stesso_comune' && tipo !== 'estero') {
      Object.assign(r, { da: da.istat, da_nome: da.nome, da_regione: da.regione });
      g.push({ etichetta: 'Parti da', valore: `${da.nome} (${da.sigla})`, campi: ['da', 'da_nome', 'da_regione'] });
    }

    // le date: quella del trasloco e quella della dichiarazione
    const futuro = L.ce(x, ...FUTURO) && !L.ce(x, ...PASSATO);
    const tutte = L.date(x, { oggi: c.oggi, futuro })
      .map((d) => (futuro && d.iso < c.oggi && !/ \d{4} /.test(x.slice(d.i, d.i + 25)) ? { ...d, iso: `${+d.iso.slice(0, 4) + 1}${d.iso.slice(4)}` } : d));
    const dDich = tutte.find((d) => L.vicino(x, d.i, ['dichiarazione', 'anpr', 'cambio di residenza', 'fatto la residenza', 'presentat', 'inviat', 'richiesta', 'domanda'], 40, 12));
    const dTras = tutte.find((d) => d !== dDich && L.vicino(x, d.i, ['trasloc', 'trasferit', 'trasferisc', 'trasferiamo', 'cambiato casa', 'casa nuova', 'spostat', 'vado a vivere', 'andro a vivere', 'entro in casa', 'chiavi'], 40, 25))
      || (!dDich && tutte.length === 1 ? tutte[0] : null);
    metti('data_trasloco', dTras?.iso, 'Trasloco il', dTras && L.lungo(dTras.iso));

    const fatta = L.siNo(x,
      ['ho fatto il cambio di residenza', 'ho fatto la residenza', 'fatto la dichiarazione', 'presentato la dichiarazione', 'inviato la dichiarazione', 'ho chiesto la residenza', 'ho fatto la richiesta', 'ho fatto domanda', 'fatto il cambio di residenza', 'passati i vigili', 'sono passati i vigili', 'rigetto', 'respinto la residenza'],
      ['non ho ancora fatto', 'non ho fatto', 'devo ancora fare', 'devo fare la residenza', 'devo fare il cambio', 'non ho ancora chiesto', 'non abbiamo ancora fatto', 'entro quando devo fare', 'entro quando la dichiarazione']);
    metti('dichiarata', fatta, 'Dichiarazione', fatta === null ? null : fatta ? 'già fatta' : 'da fare');
    if (fatta) {
      if (dDich) metti('data_dichiarazione', dDich.iso, 'Dichiarata il', L.lungo(dDich.iso));
      const es = L.ce(x, 'rigetto', 'respint') ? 'preavviso'
        : L.ce(x, 'confermat', 'accolt', 'e andata bene') ? 'confermata'
          : L.ce(x, 'non sono ancora passati', 'non sono passati', 'vigili non', 'non e passato nessuno', 'non e ancora passato') ? 'attesa'
            : L.ce(x, 'passati i vigili', 'vigili sono passati', 'e passato il vigile', 'sono venuti i vigili') ? 'vigili' : null;
      metti('esito', es, 'A che punto', ESITO[es]);
    }

    // la casa nuova e quella che lasci
    const casa = L.opzione(x, [
      ['famiglia', ['vado a vivere con', 'andiamo a vivere con', 'dal mio compagno', 'dalla mia compagna', 'dal mio ragazzo', 'dalla mia ragazza', 'torno dai miei', 'coinquilin', 'a casa di']],
      ['comodato', ['comodato']],
      ['proprieta', ['comprato casa', 'comprato una casa', 'comprato un appartamento', 'casa di proprieta', 'casa mia', 'col mutuo', 'con il mutuo', 'rogito']],
      ['affitto', ['in affitto', 'prendo in affitto', 'affittato una casa']],
    ]);
    metti('casa', casa, 'Casa nuova', CASA[casa]);
    if (casa === 'proprieta' && L.ce(x, 'mutuo')) metti('mutuo_nuova', true, 'Mutuo', 'sì');
    const vecchia = L.opzione(x, [
      ['mia_vendo', ['vendo la vecchia', 'venduto la vecchia', 'ho venduto casa', 'vendere la vecchia']],
      ['mia_tengo', ['tengo la vecchia', 'la vecchia la tengo', 'la vecchia la affitto', 'tengo anche la vecchia']],
      ['affitto', ['ero in affitto', 'lascio l\'affitto', 'disdetto l\'affitto']],
      ['altri', ['dai miei', 'dai genitori', 'casa dei miei', 'vivevo con i miei']],
    ]);
    metti('vecchia', vecchia, 'Casa che lasci', VECCHIA[vecchia]);

    // cosa si porta dietro
    const si = (id, parole, etichetta) => { if (L.ce(x, ...parole)) metti(id, true, etichetta, 'sì'); };
    si('figli_minori', ['figli', 'figlio', 'figlia', 'bambin', 'ragazzi'], 'Figli');
    if (r.figli_minori) {
      si('scuola', ['scuola', 'nido', 'asilo', 'materna', 'elementar', 'medie'], 'Scuola');
      if (r.scuola) si('cambia_scuola', ['cambiano scuola', 'cambiare scuola', 'cambia scuola', 'nuova scuola', 'altra scuola'], 'Cambia scuola');
    }
    si('medico', ['medico di base', 'medico di famiglia', 'il medico', 'pediatra'], 'Medico');
    si('auto', ['libretto', 'macchina', ' auto ', ' moto ', 'automobil'], 'Auto o moto');
    si('pensione', ['pensione', 'pensionat'], 'Pensione');
    si('lavoro', ['datore di lavoro', 'dipendente', 'busta paga', 'ufficio del personale'], 'Lavoro dipendente');
    si('animale', ['cane', 'gatto', 'microchip', 'animale'], 'Animale con microchip');
    si('internet', ['internet', 'fibra', 'telefono fisso', 'wifi', 'adsl'], 'Internet');
    const ut = L.ce(x, 'voltura') ? 'attive' : L.ce(x, 'subentro', 'allaccio', 'contatore staccato', 'contatori staccati', 'attivare la luce', 'attivare il gas') ? 'chiuse' : null;
    metti('utenze_nuova', ut, 'Luce e gas', { attive: 'voltura', chiuse: 'subentro o allaccio' }[ut]);
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const dove = r.tipo === 'stesso_comune' ? `Cambio di casa${r.comune ? ` a ${r.comune}` : ' nello stesso Comune'}`
      : r.tipo === 'estero' ? `Rientro dall'estero${r.comune ? ` a ${r.comune}` : ''}`
        : `Trasloco${r.da_nome ? ` da ${r.da_nome}` : ''}${r.comune ? ` a ${r.comune}` : ''}`;
    const quando = r.data_trasloco ? ` il ${L.lungo(r.data_trasloco)}` : '';
    return `${dove}${quando}: chi avvisare ed entro quando.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'data_trasloco', testo: 'In che giorno traslochi (o hai traslocato)?' },
    { id: 'tipo' },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune vai ad abitare?', imposta: (r, k) => Object.assign(r, { istat: k.istat, comune: k.nome, sigla: k.sigla, regione: k.regione }) },
    { id: 'dichiarata' },
  ],

  async scoperte(r, L, c) {
    if (!r.data_trasloco) return [];
    const { cambioResidenza, FONTI, piuGiorni } = await import('./regole.js');
    const comune = (istat, nome, regione) => (istat ? { istat, nome, regione, sigla: '' } : null);
    const arrivo = comune(r.istat, r.comune, r.regione);
    const partenza = r.tipo === 'stesso_comune' ? arrivo : comune(r.da, r.da_nome, r.da_regione);
    const e = cambioResidenza({ ...r, partenza, arrivo }, { oggi: c.oggi });
    const out = [];
    const prima = e.gruppi.find((g) => g.id === 'dichiarazione')?.voci[0];
    if (prima && prima.esito !== 'dato') out.push({ tono: prima.esito === 'no' || prima.esito === 'forse' ? 'forse' : 'si', titolo: `${prima.titolo}.`, testo: prima.testo, fonte: prima.fonti?.[0]?.titolo || FONTI.termine20.titolo });
    const sil = e.gruppi.find((g) => g.id === 'dichiarazione')?.voci.find((v) => v.id === 'silenzio' || v.id === 'preavviso');
    if (sil) out.push({ tono: sil.esito === 'no' ? 'forse' : 'info', titolo: `${sil.titolo}.`, testo: sil.testo, fonte: sil.fonti?.map((f) => f.titolo).join('; ') || FONTI.silenzio45.titolo });
    const tari = piuGiorni(r.data_trasloco, 90);
    out.push({ tono: 'info', titolo: `Lo sanno da soli Agenzia delle Entrate${r.auto ? ' e Motorizzazione' : ''}; la TARI no: dichiarala ${L.entro(tari)}.`, testo: 'Con la dichiarazione di residenza il domicilio fiscale cambia da solo; la tassa sui rifiuti della casa nuova va dichiarata a parte entro 90 giorni.', fonte: `${FONTI.domicilio_fiscale.titolo.split(' (')[0]}; ${FONTI.tari.titolo}` });
    return out.slice(0, 3);
  },

  esempi: [
    ['ho traslocato il 2 dicembre da Bologna a Roma, chi devo avvisare?', { tipo: 'altro_comune', data_trasloco: 'AAAA-12-02', istat: '058091', da: '037006' }],
    ['il 15 gennaio trasloco da Milano a Lecce, sono in pensione e ho un cane col microchip: a chi devo comunicare il nuovo indirizzo?', { tipo: 'altro_comune', data_trasloco: 'AAAA-01-15', pensione: true, animale: true, istat: '075035', da: '015146' }],
    ['cambio casa nello stesso comune a Torino, sono in affitto: entro quando la dichiarazione di residenza?', { tipo: 'stesso_comune', casa: 'affitto', istat: '001272', dichiarata: false }],
    ['ho fatto il cambio di residenza online su anpr il 20 novembre ma i vigili non sono ancora passati', { dichiarata: true, data_dichiarazione: 'AAAA-11-20', esito: 'attesa' }],
    ['traslochiamo da Napoli a Caserta con due figli che cambiano scuola, a chi va comunicato il nuovo indirizzo?', { tipo: 'altro_comune', figli_minori: true, scuola: true, cambia_scuola: true, istat: '061022', da: '063049' }],
    ['torno a vivere in italia dall\'estero e prendo la residenza a Palermo, chi devo avvisare', { tipo: 'estero', istat: '082053' }],
    ['dopo il trasloco devo fare la voltura della luce e avvisare la banca del nuovo indirizzo', { utenze_nuova: 'attive' }],
    ['ho comprato casa a Monza col mutuo e il 10 gennaio trasloco da Milano: chi devo avvisare?', { tipo: 'altro_comune', casa: 'proprieta', mutuo_nuova: true, istat: '108033', da: '015146', data_trasloco: 'AAAA-01-10' }],
    ['sono passati 25 giorni dal trasloco e non ho ancora fatto la residenza, cosa rischio?', { dichiarata: false }],
    ['cambio di indirizzo: mi sono spostato il 1 dicembre e sono dipendente, devo dirlo al datore di lavoro?', { data_trasloco: 'AAAA-12-01', lavoro: true }],
  ],
};
