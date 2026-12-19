// «Raccontalo al Polpo» per TFR: in azienda o nel fondo pensione.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const PCT = / (\d{1,2}(?:,\d{1,3})?) ?(?:%|per ?cento)/g;

export default {
  strumento: 'fondo-pensione',
  nome: 'TFR: in azienda o nel fondo pensione',
  chiave: 'fondo-pensione-v1',
  // La scelta sul TFR e la vita nel fondo. Il TFR non pagato e l'anticipo del TFR in azienda sono di Lavoro,
  // la deduzione dei contributi è del 730: qui non ci sono « tfr», «dedurre», «anticipo del tfr» da soli.
  parole: ['tfr al fondo', 'tfr nel fondo', 'tfr in un fondo', 'tfr a un fondo', 'tfr nei fondi', 'tfr in azienda', 'lasciare il tfr', 'lascio il tfr', 'destinazione del tfr', 'destinare il tfr', 'scelta del tfr', 'scelta sul tfr', 'scegliere il tfr', 'dove va il tfr', 'dove mettere il tfr', 'versare il tfr', 'modulo tfr', ' tfr2', ' tfr3', 'silenzio assenso', 'silenzio-assenso', 'adesione automatica', 'iscritto in automatico', 'iscritta in automatico',
    'fondo pensione', 'fondi pensione', 'fondo negoziale', 'fondo aperto', 'fondo di categoria', 'previdenza complementare', 'pensione integrativa', 'pensione complementare', ' covip', ' rita ', 'riscattare il fondo', 'riscatto del fondo', 'riscattare la posizione', 'trasferire il fondo', 'trasferire la posizione', 'cambiare fondo', 'contributo del datore', 'contributo dell\'azienda', ' pip '],
  peso: 1.6,

  leggi(x, L, c) {
    const r = {}, g = [];
    const scrivi = (id, v, etichetta, valore) => { r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // il problema, il trasferimento, i soldi prima della pensione, i conti, la scelta: in ordine di specificità
    const datoreNonVersa = /(datore|azienda|ditta|capo)[^.]{0,40} non (mi )?(ha |sta )?(versa|versato|versando|paga|pagato)/.test(x) && L.ce(x, 'al fondo', 'fondo pensione', 'fondo di categoria');
    const fondoProblema = L.ce(x, 'reclamo', 'esposto', ' covip', 'non risponde', 'non mi risponde', 'non mi rispondono', 'in ritardo', 'errore', 'non mi paga', 'non ha ancora pagato') && L.ce(x, 'fondo', 'previdenza complementare', ' pip ');
    const trasf = /(trasferi\w+|cambia\w*|spostar\w*|passare|portare)[^.]{0,30} (fondo|posizione|pip)/.test(x) && !L.ce(x, 'passare il tfr', 'spostare il tfr');
    const soldi = L.ce(x, 'anticipo', 'anticipazione', 'riscatt', ' rita ', 'ritirare', 'prendere i soldi', 'avere i soldi', 'prelevare');
    const conti = L.ce(x, 'conviene', 'convien', 'quanto rende', 'quanto prendo', 'quanto diventa', 'confront', 'meglio lasciare', 'meglio il fondo', 'fare i conti', 'quanto ci guadagno', 'quanto ci perdo', 'calcol');
    const scelta = L.ce(x, 'assunt', 'assunzione', 'silenzio', 'automatic', 'entro quando', 'quanto tempo', 'modulo', 'scegliere', 'scelta', 'decidere', 'non dico niente', 'primo lavoro', ' tfr2', ' tfr3');
    const o = datoreNonVersa || fondoProblema ? 'problema' : trasf ? 'trasferimento' : soldi ? 'soldi' : conti ? 'confronto' : scelta ? 'scelta' : null;
    const NOMI = { problema: 'risolvere un problema', trasferimento: 'cambiare fondo', soldi: 'avere i soldi prima della pensione', confronto: 'fare i conti', scelta: 'scegliere dove va il TFR' };
    if (o) scrivi('obiettivo', o, 'Vuoi', NOMI[o]);
    const date = L.date(x, { oggi: c.oggi });
    const vicina = (parole, prima = 45, dopo = 18) => date.find((d) => L.vicino(x, d.i, parole, prima, dopo))?.iso;

    if (o === 'problema') {
      const ritardo = L.ce(x, 'in ritardo', 'da mesi', 'non mi paga', 'non ha ancora pagato', 'trasferiment', 'non arriva');
      const p = datoreNonVersa ? 'datore_non_versa' : L.ce(x, 'errore', 'sbagliat', 'mancano versamenti') ? 'fondo_errore' : ritardo ? 'fondo_ritardo' : 'fondo_tace';
      scrivi('problema', p, 'Problema', { datore_non_versa: 'il datore non versa al fondo', fondo_errore: 'errore nella posizione', fondo_ritardo: 'fondo in ritardo', fondo_tace: 'il fondo non risponde' }[p]);
      const d = p !== 'datore_non_versa' && vicina(['reclamo']);
      if (d) scrivi('data_reclamo', d, 'Reclamo del', L.breve(d));
      if (d && L.ce(x, 'non risponde', 'non mi risponde', 'non mi rispondono', 'nessuna risposta', 'non hanno risposto', 'non ha risposto')) scrivi('risposta', 'no', 'Risposta', 'non ancora');
    }

    if (o === 'trasferimento') {
      const nuovoLavoro = L.ce(x, 'cambiato lavoro', 'nuovo lavoro', 'cambio lavoro', 'cambiato contratto', 'cambiato azienda');
      scrivi('perche_trasferisci', nuovoLavoro ? 'cambio_lavoro' : 'volontario', 'Perché', nuovoLavoro ? 'hai cambiato lavoro' : 'vuoi un altro fondo');
      const ric = vicina(['chiesto', 'richiesta', 'domanda', 'richiesto']);
      const ad = !nuovoLavoro && !ric && vicina(['iscritt', 'aderit', 'adesione', 'dal ']);
      if (ric) scrivi('data_richiesta', ric, 'Chiesto il', L.breve(ric));
      if (ad) scrivi('data_adesione', ad, 'Nel fondo dal', L.lungo(ad));
    }

    if (o === 'soldi') {
      const m = L.ce(x, ' rita ', 'vicino alla pensione', 'vicina alla pensione', 'manca poco alla pensione') ? 'pensione_vicina' : L.opzione(x, [
        ['cassa_integrazione', ['cassa integrazione', 'mobilita']],
        ['invalidita', ['invalidita', 'invalido', 'invalida']],
        ['sanitarie', ['operazione', 'intervento', 'spese mediche', 'spese sanitarie', ' cure ', 'malattia']],
        ['casa', ['comprare casa', 'prima casa', 'acquisto della casa', 'ristruttur', 'per la casa']],
        ['senza_lavoro', ['perso il lavoro', 'licenziat', 'disoccupat', 'senza lavoro', 'non lavoro piu', 'finito il lavoro']],
        ['cambio', ['cambiato lavoro', 'nuovo lavoro', 'cambiato settore']],
        ['altro', ['altre esigenze', 'senza motivo', '30%', 'qualsiasi motivo']],
      ]);
      const N = { pensione_vicina: 'pensione vicina (RITA)', cassa_integrazione: 'cassa integrazione', invalidita: 'invalidità', sanitarie: 'spese sanitarie', casa: 'prima casa', senza_lavoro: 'lavoro perso', cambio: 'lavoro cambiato', altro: 'altre esigenze' };
      if (m) scrivi('motivo', m, 'Motivo', N[m]);
      const anni = x.match(/ (\d{1,2}|un|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti) anni[^.]{0,25}(fondo|iscritt)/) || x.match(/iscritt\w[^.]{0,25} da (\d{1,2}|un|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti) anni/);
      const n = anni && L.numero(anni[1]);
      if (n) scrivi('anni_fondo', n, 'Anni nel fondo', String(n));
      const s = L.soldi(x).find((y) => L.vicino(x, y.i, ['fondo', 'posizione', 'maturat', 'accumulat'], 40, 25));
      if (s) scrivi('posizione', s.euro, 'Nel fondo', L.euro(s.euro));
      if (m === 'senza_lavoro' || m === 'pensione_vicina') {
        const d = vicina(['perso il lavoro', 'licenziat', 'disoccupat', 'senza lavoro', 'finito', 'dal ']);
        if (d) scrivi('data_fine_lavoro', d, 'Senza lavoro dal', L.lungo(d));
      }
    }

    if (o === 'confronto') {
      const anni = x.match(/ (?:tra|fra|per|mancano|mancan|altri|dopo) (\d{1,2}) anni/);
      if (anni && Number(anni[1]) > 0) scrivi('anni', Number(anni[1]), 'Anni', anni[1]);
    }
    if (o === 'confronto' || o === 'scelta') {
      for (const y of L.soldi(x)) {
        const mese = /al mese|mensil/.test(x.slice(y.i, y.i + 30));
        if (!mese && y.euro >= 6000 && r.retribuzione === undefined && L.vicino(x, y.i, ['guadagno', 'prendo', 'stipendio', 'lord', ' ral', 'retribuzione'], 35, 25)) scrivi('retribuzione', y.euro, 'Retribuzione annua', L.euro(y.euro));
      }
      for (const m of x.matchAll(PCT)) {
        const v = L.numero(m[1]), prima = x.slice(Math.max(0, m.index - 45), m.index + 2), dopo = x.slice(m.index, m.index + 40);
        if (v <= 15 && /(datore|azienda|ditta)/.test(prima + dopo) && r.contributo_datore === undefined) scrivi('contributo_datore', v, 'Contributo del datore', `${m[1]}%`);
        else if (/inflazione|prezzi/.test(prima) && o === 'confronto' && r.inflazione === undefined) scrivi('inflazione', v, 'Inflazione', `${m[1]}%`);
      }
    }

    if (o === 'scelta') {
      const set = L.opzione(x, [['domestico', [' colf', 'badante', 'baby sitter']], ['pubblico', ['dipendente pubblic', 'dipendente del comune', 'dipendente statale', 'insegnante']]]);
      scrivi('settore', set || 'privato', 'Lavoro', { domestico: 'domestico', pubblico: 'pubblico' }[set] || 'dipendente privato');
      if (!set) {
        const d = vicina(['assunt', 'assunzione', 'iniziato', 'comincia', 'contratto', 'lavoro dal', 'lavoro da']);
        if (d) scrivi('data_assunzione', d, 'Assunzione', L.lungo(d));
        const prima = L.siNo(x, ['primo lavoro', 'prima assunzione', 'prima volta', 'mai lavorato', 'primo impiego'], ['non e il mio primo lavoro', 'non e il primo lavoro', 'cambiato lavoro', 'nuovo lavoro', 'cambio lavoro', 'cambiato azienda', 'lavoro precedente']);
        if (prima !== null) scrivi('prima_assunzione', prima, 'Primo lavoro', prima ? 'sì' : 'no');
        if (prima === false) {
          const f = L.opzione(x, [['no', ['non ho un fondo', 'non ho fondi', 'nessun fondo', 'mai avuto un fondo']], ['si_tfr', ['ho gia un fondo', 'avevo il tfr nel fondo', 'ho un fondo pensione', 'avevo gia il fondo', 'sono gia iscritt', 'ero iscritt']]]);
          if (f) scrivi('fondo_attivo', f, 'Fondo pensione', f === 'no' ? 'no' : 'sì, con il TFR');
        }
        const dec = L.opzione(x, [['azienda', ['lasciare il tfr in azienda', 'lascio il tfr in azienda', 'tenere il tfr in azienda', 'lasciarlo in azienda', 'tenerlo in azienda']], ['altro_fondo', ['un altro fondo', 'fondo diverso']]]);
        if (dec) scrivi('decisione', dec, 'Vorresti', dec === 'azienda' ? 'lasciarlo in azienda' : 'un altro fondo');
      }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    if (r.obiettivo === 'scelta') return `Devi scegliere dove va il tuo TFR${r.data_assunzione ? `: sei stato assunto il ${L.lungo(r.data_assunzione)}` : ''}.`;
    if (r.obiettivo === 'confronto') return `Vuoi confrontare il TFR in azienda e nel fondo pensione${r.anni ? `, per ${r.anni} anni` : ''}.`;
    if (r.obiettivo === 'soldi') return `Vuoi avere i soldi del fondo pensione prima della pensione${r.posizione ? `: hai ${L.euro(r.posizione)}` : ''}.`;
    if (r.obiettivo === 'trasferimento') return 'Vuoi portare la tua posizione in un altro fondo pensione.';
    if (r.obiettivo === 'problema') return r.problema === 'datore_non_versa' ? 'Il datore non versa al fondo pensione.' : 'Hai un problema con il tuo fondo pensione.';
    return 'Una domanda sul TFR e sul fondo pensione.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'obiettivo' },
    { id: 'data_assunzione', testo: 'In che giorno sei stato assunto?', quando: (r) => r.obiettivo === 'scelta' && (!r.settore || r.settore === 'privato') },
    { id: 'prima_assunzione', quando: (r) => r.obiettivo === 'scelta' && (!r.settore || r.settore === 'privato') },
    { id: 'fondo_attivo', quando: (r) => r.obiettivo === 'scelta' && r.prima_assunzione === false && r.data_assunzione >= '2026-07-01' },
    { id: 'retribuzione', testo: 'Quanto guadagni all\'anno, lordo?', quando: (r) => r.obiettivo === 'confronto' },
    { id: 'anni', testo: 'Tra quanti anni vuoi fare il confronto?', quando: (r) => r.obiettivo === 'confronto' },
    { id: 'motivo', quando: (r) => r.obiettivo === 'soldi', scelte: [['sanitarie', 'Spese sanitarie gravi'], ['casa', 'Prima casa'], ['altro', 'Altre esigenze'], ['senza_lavoro', 'Ho perso il lavoro'], ['cassa_integrazione', 'Cassa integrazione'], ['cambio', 'Ho cambiato lavoro'], ['pensione_vicina', 'Manca poco alla pensione']] },
    { id: 'anni_fondo', testo: 'Da quanti anni sei iscritto a un fondo pensione?', quando: (r) => r.obiettivo === 'soldi' && ['casa', 'altro'].includes(r.motivo) },
    { id: 'data_fine_lavoro', testo: 'Quando è finito il lavoro?', quando: (r) => r.obiettivo === 'soldi' && r.motivo === 'senza_lavoro' },
    { id: 'data_adesione', testo: 'Quando hai aderito al fondo?', quando: (r) => r.obiettivo === 'trasferimento' && r.perche_trasferisci !== 'cambio_lavoro' && !r.data_richiesta },
    { id: 'problema', quando: (r) => r.obiettivo === 'problema' },
    { id: 'data_reclamo', testo: 'Hai già mandato un reclamo? Quando è arrivato?', quando: (r) => r.obiettivo === 'problema' && Boolean(r.problema) && r.problema !== 'datore_non_versa' },
  ],

  async scoperte(r, L, c) {
    const { valutaTfr, FONTI } = await import('./regole.js');
    const settore = r.obiettivo === 'scelta' && !r.settore ? 'privato' : r.settore;
    const e = valutaTfr({ ...r, ...(settore ? { settore } : {}) }, { oggi: c.oggi });
    const norma = { scelta: 'rinuncia', confronto: 'tfr', soldi: ['sanitarie', 'casa', 'altro'].includes(r.motivo) ? 'anticipazioni' : r.motivo === 'pensione_vicina' ? 'rita' : 'riscatti', trasferimento: 'trasferimento', problema: r.problema === 'datore_non_versa' ? 'omessi' : 'reclamo' }[r.obiettivo];
    const base = e.scelta?.regime === 'vecchio' ? 'regime_prima' : e.scelta?.prima === false ? 'non_prima' : norma;
    const fonte = FONTI.regole[base]?.norma.titolo || '';
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    const out = [];
    if (e.verdetto.tono !== 'dato') out.push({ tono: { si: 'si', no: 'forse', forse: 'forse', neutro: 'info' }[e.verdetto.tono] || 'info', titolo: punto(e.verdetto.titolo), testo: e.verdetto.testo, fonte });
    const s = e.scadenze.find((y) => !y.scaduta);
    if (s) out.push({ tono: 'info', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: s.testo, fonte });
    if (r.obiettivo === 'scelta' || r.obiettivo === 'confronto') out.push({ tono: 'info', titolo: 'Il contributo del datore può fare la differenza.', testo: FONTI.regole.contributo_datore.testo, fonte: FONTI.regole.contributo_datore.norma.titolo });
    if (!out.length) out.push({ tono: 'info', titolo: 'Ogni caso ha la sua regola.', testo: FONTI.regole[norma]?.testo || e.verdetto.testo, fonte });
    return out.slice(0, 3);
  },

  esempi: [
    ['mi hanno assunto il 3 novembre, e il mio primo lavoro: entro quando devo scegliere dove va il tfr?', { obiettivo: 'scelta', settore: 'privato', data_assunzione: 'AAAA-11-03', prima_assunzione: true }],
    ['se non dico niente il mio tfr finisce nel fondo pensione con il silenzio assenso?', { obiettivo: 'scelta', settore: 'privato' }],
    ['mi conviene lasciare il tfr in azienda o metterlo nel fondo pensione? guadagno 28.000 euro lordi e mi mancano 25 anni', { obiettivo: 'confronto', retribuzione: 28000, anni: 25 }],
    ['ho cambiato lavoro a settembre e ho gia un fondo pensione, devo compilare il modulo tfr3?', { obiettivo: 'scelta', prima_assunzione: false, fondo_attivo: 'si_tfr' }],
    ['ho perso il lavoro il 10 ottobre 2025, posso riscattare il fondo pensione? ho 22.000 euro nel fondo', { obiettivo: 'soldi', motivo: 'senza_lavoro', data_fine_lavoro: '2025-10-10', posizione: 22000 }],
    ['vorrei un anticipo dal fondo pensione per comprare casa, sono iscritto da 9 anni', { obiettivo: 'soldi', motivo: 'casa', anni_fondo: 9 }],
    ['voglio trasferire il fondo pensione in un altro, sono iscritta dal 15 marzo 2023', { obiettivo: 'trasferimento', perche_trasferisci: 'volontario', data_adesione: '2023-03-15' }],
    ['ho mandato un reclamo al fondo pensione il 5 ottobre e non mi rispondono, posso scrivere alla covip?', { obiettivo: 'problema', data_reclamo: 'AAAA-10-05', risposta: 'no' }],
    ['la mia azienda non versa il tfr al fondo pensione da sei mesi ma in busta paga c\'e la trattenuta', { obiettivo: 'problema', problema: 'datore_non_versa' }],
    ['sono senza lavoro e mi manca poco alla pensione, come funziona la rita del fondo pensione?', { obiettivo: 'soldi', motivo: 'pensione_vicina' }],
  ],
};
