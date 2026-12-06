// «Raccontalo al Polpo» per Problemi con la banca: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const CASI = { reclamo: 'reclamo e Arbitro Bancario', conto_base: 'conto di base', trasferimento: 'cambiare banca', mutuo: 'mutuo', modifiche: 'condizioni cambiate', addebiti: 'addebito o truffa', segnalazione: 'segnalazione in Centrale rischi o CRIF' };
const TEMI = { surroga: 'portarlo in un\'altra banca', estinzione: 'chiuderlo in anticipo', sospensione: 'sospendere le rate' };
const EVENTI = { fine_lavoro: 'lavoro perso', fine_parasubordinato: 'collaborazione finita', sospensione_lavoro: 'cassa integrazione', riduzione_orario: 'orario ridotto', salute: 'morte, handicap o invalidità', altro: 'altro' };

export default {
  strumento: 'banca',
  nome: 'Problemi con la banca',
  chiave: 'banca-v1',
  parole: ['problemi con la banca', 'la mia banca', 'la banca', 'reclamo alla banca', 'reclamo banca', 'arbitro bancario', ' abf', 'conto di base', 'conto base', 'conto gratuito', 'conto corrente', 'aprire un conto', 'cambiare banca', 'trasferire il conto', 'trasferimento del conto', 'portabilita del conto', 'surroga', 'mutuo', 'estinzione anticipata', 'estinguere il mutuo', 'sospendere le rate', 'sospensione delle rate', 'sospensione rate', 'fondo gasparrini', 'fondo di solidarieta', 'modifica unilaterale', 'proposta di modifica', 'centrale dei rischi', 'centrale rischi', ' crif', 'experian', 'cattivo pagatore', 'segnalato alla', 'segnalata alla', 'segnalato in', 'segnalata in', 'commissioni', 'canone del conto', 'tasso del mutuo', 'euribor', 'non mi vogliono aprire', 'aprirmi un conto', 'aprire il conto', 'non ho un conto', 'rate del mutuo', 'pagare il mutuo', 'pagare le rate del mutuo'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const caso = L.ce(x, 'centrale dei rischi', 'centrale rischi', ' crif', 'experian', ' ctc ', 'cattivo pagatore', 'segnalat', 'negato il prestito', 'negato un prestito', 'negato il finanziamento', 'rifiutato il prestito') ? 'segnalazione'
      : L.ce(x, 'surroga', 'estinguere', 'estinzione', 'chiudere il mutuo', 'sospendere le rate', 'sospensione delle rate', 'sospendere il mutuo', 'fondo gasparrini', 'fondo di solidarieta', 'non riesco a pagare le rate', 'non riesco piu a pagare il mutuo', 'portare il mutuo', 'spostare il mutuo') ? 'mutuo'
        : L.ce(x, 'reclamo', 'arbitro bancario', ' abf', 'ricorso') ? 'reclamo'
          : L.ce(x, 'cambiare banca', 'trasferire il conto', 'trasferimento del conto', 'portare il conto', 'portabilita del conto', 'spostare il conto', 'nuova banca') ? 'trasferimento'
            : L.ce(x, 'conto di base', 'conto base', 'conto gratuito', 'conto gratis', 'non mi aprono il conto', 'non mi vogliono aprire', 'rifiutato il conto', 'rifiutato di aprire', 'aprire un conto', 'senza conto', 'non ho un conto') ? 'conto_base'
              : L.ce(x, 'modifica unilaterale', 'proposta di modifica', 'cambiato le condizioni', 'nuove condizioni', 'aumentato il canone', 'aumento del canone', 'aumentato le commissioni', 'aumentato il tasso', 'aumentato le spese', 'alzato il canone', 'alzato il tasso', 'aumentano il canone', 'modificato il contratto') ? 'modifiche'
                : L.ce(x, 'non autorizzat', "non l'ho fatto io", 'non ho fatto io', 'clonat', 'phishing', 'truffa', 'truffat', 'addebito sconosciuto', 'addebiti sconosciuti', 'non riconosco') ? 'addebiti'
                  : L.ce(x, 'mutuo') ? 'mutuo' : L.ce(x, 'commission', 'spese non', 'interessi', 'fido', 'prestito', 'non mi risponde', 'contestare') ? 'reclamo' : null;
    if (caso) { r.caso = caso; g.push({ etichetta: 'Situazione', valore: CASI[caso], campi: ['caso'] }); }
    const date = L.date(x, { oggi: c.oggi });
    const usate = new Set();
    const dataVicino = (parole, primaCar = 40, dopo = 12) => { const d = date.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, primaCar, dopo)); if (d) usate.add(d.i); return d?.iso; };
    const libera = () => { const d = date.find((d) => !usate.has(d.i)); if (d) usate.add(d.i); return d?.iso; };
    const soldiVicino = (parole) => L.soldi(x).find((s) => L.vicino(x, s.i, parole, 40, 25));
    const sn = (id, si, no, etichetta, testi = ['sì', 'no']) => { const v = L.siNo(x, si, no); if (v !== null) { r[id] = v; g.push({ etichetta, valore: v ? testi[0] : testi[1], campi: [id] }); } };

    if (caso === 'reclamo') {
      const serv = L.opzione(x, [['investimenti', ['titoli', 'fondi', 'obbligazion', 'investiment', 'azioni', 'consulenza finanziaria', 'polizza vita']], ['pagamenti', ['bonifico', 'carta', 'prelievo', 'bancomat', 'addebito diretto', ' rid ', ' sdd', 'pagamento']], ['altro', ['conto', 'mutuo', 'prestito', 'fido', 'commission', 'spese', 'canone', 'interessi', 'garanzia', 'segnalazion']]]);
      if (serv) { r.servizio = serv; g.push({ etichetta: 'Su cosa', valore: { investimenti: 'investimenti', pagamenti: 'pagamenti e carte', altro: 'conto, prestiti, altri servizi' }[serv], campi: ['servizio'] }); }
      const dr = dataVicino(['reclamo', 'pec', 'raccomandata', 'scritto', 'mandato', 'ricevuto il']);
      if (dr && serv !== 'investimenti') {
        r.data_reclamo = dr; g.push({ etichetta: 'Reclamo del', valore: L.breve(dr), campi: ['data_reclamo'] });
        const risp = L.opzione(x, [['soddisfacente', ['mi ha dato ragione', 'hanno accolto', 'ha accolto']], ['interlocutoria', ['risposta provvisoria', 'stanno verificando', 'mi hanno detto di aspettare']], ['insoddisfacente', ['mi ha risposto di no', 'hanno respinto', 'ha respinto', 'rifiutato', 'risposta non mi soddisfa', 'mi hanno dato torto', 'ha risposto male']], ['no', ['non mi ha risposto', 'non mi hanno risposto', 'nessuna risposta', 'non risponde', 'non rispondono', 'mai risposto']]]);
        if (risp) { r.risposta = risp; g.push({ etichetta: 'Risposta', valore: { no: 'nessuna', interlocutoria: 'solo provvisoria', insoddisfacente: 'non ti soddisfa', soddisfacente: 'ti ha dato ragione' }[risp], campi: ['risposta'] }); }
      }
      const df = serv !== 'investimenti' ? (dataVicino(['addebit', 'successo', 'pagat', 'operazion', 'applicat', 'tolt']) || libera()) : null;
      if (df) { r.data_fatti = df; g.push({ etichetta: 'Successo il', valore: L.breve(df), campi: ['data_fatti'] }); }
      const imp = soldiVicino(['chiedo', 'rivoglio', 'commission', 'addebit', 'spese', 'tolt', 'pagat', 'restituire', 'rimborso']) || L.soldi(x)[0];
      if (imp) { r.importo_richiesto = imp.euro; g.push({ etichetta: 'Chiedi', valore: L.euro(imp.euro), campi: ['importo_richiesto'] }); }
      if (serv !== 'investimenti') sn('giudice', ['giudice', 'tribunale', 'fatto causa', 'mediazione', 'conciliatore', 'conciliazione'], ['nessuna causa', 'senza avvocato'], 'Già davanti a un giudice');
    }

    if (caso === 'conto_base') {
      sn('soggiorno_ue', ['permesso di soggiorno', 'vivo in italia', 'residente in italia', 'abito in italia', 'richiedente asilo', 'senza fissa dimora', 'sono italian', 'cittadino italiano', 'cittadina italiana'], ['non ho il permesso', 'senza permesso'], 'Vivi in Italia o nell\'UE');
      sn('altro_conto', ['ho gia un conto', 'ho un conto', 'ho gia il conto'], ['non ho un conto', 'non ho nessun conto', 'senza conto', 'nessun conto', 'non ho conti'], 'Hai già un conto');
      const isee = soldiVicino(['isee']);
      if (isee) { r.isee = isee.euro; g.push({ etichetta: 'ISEE', valore: L.euro(isee.euro), campi: ['isee'] }); }
      sn('pensionato', ['pensionat', 'in pensione', 'prendo la pensione', 'ho la pensione'], ['non sono in pensione', 'non prendo la pensione'], 'Pensione');
      const pens = r.pensionato ? soldiVicino(['pensione']) : null;
      if (pens && L.ce(x, 'lord')) { r.pensione_lorda = pens.euro * (L.ce(x, 'al mese', 'mensil') ? 13 : 1); g.push({ etichetta: 'Pensione lorda', valore: `${L.euro(r.pensione_lorda)} l'anno`, campi: ['pensione_lorda'] }); }
      const dr = dataVicino(['chiesto', 'richiesta', 'domanda', 'andato in banca', 'sono andat']);
      if (dr) {
        r.data_richiesta_conto = dr; g.push({ etichetta: 'Chiesto il', valore: L.breve(dr), campi: ['data_richiesta_conto'] });
        const es = L.ce(x, 'a voce', 'senza motivo', 'senza spiegazion', 'senza dirmi perche') ? 'rifiutato_senza_motivi' : L.ce(x, 'rifiutat', 'detto di no', 'negato') ? 'rifiutato' : L.ce(x, 'non mi hanno risposto', 'nessuna risposta', 'non rispondono') ? 'nessuna_risposta' : L.ce(x, 'aperto il conto', 'me lo hanno aperto') ? 'aperto' : null;
        if (es) { r.esito_richiesta = es; g.push({ etichetta: 'Com\'è andata', valore: { nessuna_risposta: 'nessuna risposta', rifiutato: 'rifiutato', rifiutato_senza_motivi: 'rifiutato senza motivi', aperto: 'aperto' }[es], campi: ['esito_richiesta'] }); }
      }
    }

    if (caso === 'trasferimento') {
      const da = dataVicino(['autorizzazion', 'firmat', 'chiesto', 'richiesta', 'modulo', 'nuova banca']);
      if (da) {
        r.data_autorizzazione = da; g.push({ etichetta: 'Autorizzazione del', valore: L.breve(da), campi: ['data_autorizzazione'] });
        const fatto = L.ce(x, 'non e ancora', 'non si e ancora', 'ancora fermo', 'ancora non', 'non e concluso', 'non e finito', 'ancora in corso', 'aspetto ancora') ? false : L.ce(x, 'concluso', 'completato', 'finito', 'arrivato tutto', 'e andato a buon fine') ? true : null;
        if (fatto !== null) { r.completato = fatto; g.push({ etichetta: 'Concluso', valore: fatto ? 'sì' : 'non ancora', campi: ['completato'] }); }
        if (fatto) { const dc = dataVicino(['concluso', 'completato', 'finito', 'arrivat']) || libera(); if (dc) { r.data_completamento = dc; g.push({ etichetta: 'Concluso il', valore: L.breve(dc), campi: ['data_completamento'] }); } }
        const saldo = soldiVicino(['saldo', 'sul conto', 'sul vecchio conto', 'c\'erano', 'avevo']) || L.soldi(x)[0];
        if (saldo) { r.saldo = saldo.euro; g.push({ etichetta: 'Saldo', valore: L.euro(saldo.euro), campi: ['saldo'] }); }
        const colpa = L.ce(x, 'colpa della vecchia', 'vecchia banca non', 'vecchia banca ritarda', 'vecchia banca e in ritardo') ? 'vecchia' : L.ce(x, 'colpa della nuova', 'nuova banca non', 'nuova banca ritarda', 'nuova banca e in ritardo') ? 'nuova' : null;
        if (colpa) { r.banca_ritardo = colpa; g.push({ etichetta: 'In ritardo', valore: `la ${colpa} banca`, campi: ['banca_ritardo'] }); }
      }
      sn('spese_trasferimento', ['spese per il trasferimento', 'costo del trasferimento', 'mi hanno fatto pagare il trasferimento', 'commissione di trasferimento', 'spese di chiusura', 'mi hanno addebitato le spese'], ['senza spese', 'gratis'], 'Spese per il trasferimento');
    }

    if (caso === 'mutuo') {
      const tema = L.ce(x, 'surroga', 'portare il mutuo', 'spostare il mutuo', 'trasferire il mutuo', 'altra banca') ? 'surroga'
        : L.ce(x, 'sospend', 'sospension', 'fondo gasparrini', 'fondo di solidarieta', 'non riesco a pagare', 'non riesco piu a pagare', 'difficolta') ? 'sospensione'
          : L.ce(x, 'estingu', 'estinzion', 'chiudere il mutuo', 'chiuderlo', 'restituire tutto', 'rimborsare in anticipo', 'pagare in anticipo', 'anticipata', 'anticipare') ? 'estinzione' : null;
      if (tema) { r.tema_mutuo = tema; g.push({ etichetta: 'Vuoi', valore: TEMI[tema], campi: ['tema_mutuo'] }); }
      if (tema === 'surroga') {
        const p = L.ce(x, 'societa', 'srl', 'spa') ? 'altro' : L.ce(x, 'microimpresa', 'la mia ditta', 'la mia impresa') ? 'microimpresa' : null;
        if (p) { r.persona = p; g.push({ etichetta: 'Intestato a', valore: p === 'altro' ? 'una società' : 'una microimpresa', campi: ['persona'] }); }
        const dr = dataVicino(['chiest', 'richiest', 'domanda', 'avviat', 'iniziat']);
        if (dr) {
          r.data_richiesta_surroga = dr; g.push({ etichetta: 'Richiesta del', valore: L.breve(dr), campi: ['data_richiesta_surroga'] });
          const f = L.ce(x, 'non e ancora', 'ancora ferma', 'ancora non', 'non si e ancora', 'aspetto ancora') ? false : L.ce(x, 'firmata', 'firmato la surroga', 'conclusa', 'fatta') ? true : null;
          if (f !== null) { r.surroga_fatta = f; g.push({ etichetta: 'Firmata', valore: f ? 'sì' : 'non ancora', campi: ['surroga_fatta'] }); }
          const v = soldiVicino(['debito', 'residuo', 'mutuo', 'finanziamento']);
          if (v) { r.valore_finanziamento = v.euro; g.push({ etichetta: 'Debito residuo', valore: L.euro(v.euro), campi: ['valore_finanziamento'] }); }
          const colpa = L.ce(x, 'vecchia banca', 'conteggio') && L.ce(x, 'non manda', 'non ha mandato', 'ritard', 'colpa') ? 'vecchia' : L.ce(x, 'colpa della nuova', 'nuova banca ritarda') ? 'nuova' : null;
          if (colpa) { r.colpa = colpa; g.push({ etichetta: 'In ritardo', valore: `la ${colpa} banca`, campi: ['colpa'] }); }
        }
        sn('costi_surroga', ['penale', 'commission', 'spese per la surroga', 'mi chiedono soldi', 'costi'], ['senza costi', 'gratis'], 'Costi chiesti');
      }
      if (tema === 'estinzione') {
        const s = L.opzione(x, [['attivita', ['negozio', 'locali', 'laboratorio', 'capannone', 'ufficio', 'attivita']], ['casa', ['casa', 'appartamento', 'abitazione', 'ristruttur']], ['altro', ['liquidita', 'auto', 'consolidamento', 'macchina']]]);
        if (s) { r.scopo_mutuo = s; g.push({ etichetta: 'Mutuo per', valore: { casa: 'la casa', attivita: 'i locali dell\'attività', altro: 'altro' }[s], campi: ['scopo_mutuo'] }); }
        const soc = L.ce(x, 'societa', ' srl', ' spa ');
        if (soc) { r.persona_fisica = false; g.push({ etichetta: 'Intestato a', valore: 'una società', campi: ['persona_fisica'] }); }
        sn('prima_2007', ['prima del 2007', 'nel 200', 'negli anni 90', 'nel 199'], ['dopo il 2007', 'nel 201', 'nel 202'], 'Firmato prima del 2007');
        sn('penale_chiesta', ['penale', 'compenso per l\'estinzione', 'commissione di estinzione', 'mi chiedono soldi', 'mi chiedono una commissione'], ['senza penale', 'nessuna penale'], 'Ti chiedono una penale');
      }
      if (tema === 'sospensione') {
        sn('prima_casa', ['prima casa', 'casa dove vivo', 'casa dove abito', 'abitazione principale', 'la casa in cui vivo'], ['seconda casa', 'casa al mare', 'non ci vivo'], 'Prima casa');
        sn('ammortamento_anno', ['da anni', 'da piu di un anno', 'da tre anni', 'da due anni', 'da cinque anni', 'da dieci anni'], ['da pochi mesi', 'da meno di un anno', 'appena acceso', 'appena fatto'], 'Paghi le rate da almeno un anno');
        sn('ritardo_90', ['rate arretrate da mesi', 'non pago da mesi', 'non pago da tre mesi', 'non pago da quattro mesi', 'piu di 90 giorni'], ['sono in regola', 'ho sempre pagato', 'nessuna rata arretrata', 'mai saltato'], 'Rate non pagate da più di 90 giorni');
        const ev = L.ce(x, 'cassa integrazione', 'sospeso dal lavoro') ? 'sospensione_lavoro' : L.ce(x, 'ridotto l\'orario', 'riduzione dell\'orario', 'ridotto le ore', 'orario ridotto') ? 'riduzione_orario' : L.ce(x, 'collaborazione', 'co.co.co', 'agente di commercio', 'rappresentante', 'contratto di agenzia') ? 'fine_parasubordinato' : L.ce(x, 'perso il lavoro', 'licenziat', 'disoccupat', 'scaduto il contratto', 'finito il contratto', 'senza lavoro') ? 'fine_lavoro' : L.ce(x, 'invalidita', 'handicap', 'morto', 'morta', 'deceduto', 'deceduta', 'legge 104') ? 'salute' : null;
        if (ev) { r.evento = ev; g.push({ etichetta: 'Cosa è successo', valore: EVENTI[ev], campi: ['evento'] }); }
        const imp = L.soldi(x).find((s) => L.vicino(x, s.i, ['mutuo', 'concesso', 'acceso', 'preso', 'importo'], 40, 25) && !L.vicino(x, s.i, ['isee'], 12, 0));
        if (imp && imp.euro >= 10000) { r.importo_mutuo = imp.euro; g.push({ etichetta: 'Mutuo di', valore: L.euro(imp.euro), campi: ['importo_mutuo'] }); }
        const isee = soldiVicino(['isee']);
        if (isee) { r.isee_mutuo = isee.euro; g.push({ etichetta: 'ISEE', valore: L.euro(isee.euro), campi: ['isee_mutuo'] }); }
      }
    }

    if (caso === 'modifiche') {
      const ct = L.ce(x, 'mutuo', 'prestito', 'finanziamento') ? 'durata' : L.ce(x, 'conto', 'carta', 'deposito', 'canone') ? 'indeterminato' : null;
      if (ct) { r.contratto_tipo = ct; g.push({ etichetta: 'Contratto', valore: ct === 'durata' ? 'mutuo o prestito' : 'conto o carta', campi: ['contratto_tipo'] }); }
      const cc = L.ce(x, 'euribor', 'indice') ? 'indice' : L.ce(x, 'tasso', 'interess') ? 'tassi' : L.ce(x, 'canone', 'commission', 'spese', 'costo', 'costi') ? 'spese' : null;
      if (cc) { r.cosa_cambia = cc; g.push({ etichetta: 'Cambia', valore: { indice: 'il tasso segue un indice', tassi: 'il tasso', spese: 'canone o spese' }[cc], campi: ['cosa_cambia'] }); }
      if (cc !== 'indice') {
        // la data da cui si applica di solito sta avanti: si legge anche nel futuro
        const futura = L.date(x, { oggi: c.oggi, futuro: true }).map((d) => (d.iso < c.oggi && !/ \d{4} /.test(x.slice(d.i, d.i + 25)) ? { ...d, iso: `${+d.iso.slice(0, 4) + 1}${d.iso.slice(4)}` } : d)).find((d) => !usate.has(d.i) && L.vicino(x, d.i, ['dal', 'decorr', 'applic', 'a partire', 'scatta', 'in vigore'], 20, 4));
        if (futura) usate.add(futura.i);
        const app = futura?.iso;
        const ric = dataVicino(['ricevut', 'arrivat', 'lettera', 'comunicazione', 'email', 'mail', 'pec', 'scritto', 'avvisat']) || libera();
        if (ric) { r.data_ricevuta = ric; g.push({ etichetta: 'Ricevuta il', valore: L.breve(ric), campi: ['data_ricevuta'] }); }
        if (app) { r.data_applicazione = app; g.push({ etichetta: 'Si applica dal', valore: L.breve(app), campi: ['data_applicazione'] }); }
        sn('formula', ['proposta di modifica unilaterale'], ['senza la scritta', 'non c\'e la scritta', 'senza la formula'], 'La scritta «Proposta di modifica unilaterale»');
        sn('motivo', ['per via di', 'perche dicono', 'motivando', 'spiegano che'], ['senza motivo', 'senza spiegare', 'senza spiegazion', 'non spiega', 'nessun motivo'], 'Motivo spiegato');
        sn('recedere', ['voglio chiudere', 'vorrei chiudere', 'chiudere il conto', 'cambiare banca', 'recedere', 'andarmene'], ['non voglio chiudere', 'voglio restare', 'tenere il conto'], 'Vuoi chiudere');
      }
    }

    if (caso === 'segnalazione') {
      const ar = L.ce(x, 'centrale dei rischi', 'centrale rischi', "banca d'italia") ? 'cr' : L.ce(x, ' crif', 'experian', ' ctc ') ? 'sic' : L.ce(x, 'negato', 'rifiutato', 'non mi danno', 'non so dove') ? 'non_so' : null;
      if (ar) { r.archivio = ar; g.push({ etichetta: 'Archivio', valore: { cr: 'Centrale dei rischi', sic: 'CRIF, Experian o CTC', non_so: 'non lo sai' }[ar], campi: ['archivio'] }); }
      const pre = L.ce(x, 'senza preavviso', 'senza avvisarmi', 'non mi hanno avvisato', 'nessun preavviso', 'nessun avviso', 'senza dirmi niente') ? 'no' : L.ce(x, 'mi hanno avvisato', 'preavviso', 'lettera di avviso') ? 'si' : null;
      if (pre) { r.preavviso = pre; g.push({ etichetta: 'Preavviso', valore: pre === 'si' ? 'arrivato' : 'non arrivato', campi: ['preavviso'] }); }
      if (pre === 'si') { const dp = dataVicino(['preavviso', 'avvis', 'lettera']); if (dp) { r.data_preavviso = dp; g.push({ etichetta: 'Preavviso del', valore: L.breve(dp), campi: ['data_preavviso'] }); } }
      const nonPagato = L.ce(x, 'non ho ancora pagato', 'non ho pagato', 'ancora da pagare', 'debito aperto', 'non riesco a pagare');
      const pagato = L.ce(x, 'ho pagato', 'ho saldato', 'ho estinto', 'ho regolarizzato', 'pagato tutto', 'gia pagato', 'ho chiuso il debito');
      const pg = nonPagato ? 'no' : pagato ? (L.ce(x, 'una rata', 'due rate', 'un mese', 'due mesi', 'qualche giorno') ? 'si_breve' : L.ce(x, 'tre rate', 'quattro rate', 'cinque rate', 'molte rate', 'mesi di ritardo', 'piu di due') ? 'si_lungo' : null) : null;
      if (pg) { r.pagato = pg; g.push({ etichetta: 'Debito', valore: { no: 'non ancora pagato', si_breve: 'pagato, ritardo breve', si_lungo: 'pagato, ritardo lungo' }[pg], campi: ['pagato'] }); }
      if (pagato && !nonPagato) { const dr = dataVicino(['pagat', 'saldat', 'estint', 'regolarizzat', 'chiuso']); if (dr) { r.data_regolarizzazione = dr; g.push({ etichetta: 'Pagato il', valore: L.breve(dr), campi: ['data_regolarizzazione'] }); } }
      sn('errore', ['sbagliat', 'errore', 'non e mio', 'non e il mio', 'gia pagato', 'mai avuto', 'importo diverso', 'per sbaglio'], ['i dati sono giusti'], 'Dati sbagliati');
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    if (r.caso === 'mutuo') return `Il mutuo${r.tema_mutuo ? `: vuoi ${TEMI[r.tema_mutuo]}` : ''}.`;
    return r.caso ? `Un problema con la banca: ${CASI[r.caso]}.` : 'Un problema con la banca.';
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'caso' },
    // reclamo
    { id: 'servizio', quando: (r) => r.caso === 'reclamo' },
    { id: 'data_reclamo', testo: 'Quando la banca ha ricevuto il tuo reclamo? Se non l\'hai ancora fatto, salta.', quando: (r) => r.caso === 'reclamo' && r.servizio !== 'investimenti' },
    { id: 'risposta', quando: (r) => r.caso === 'reclamo' && Boolean(r.data_reclamo) },
    // conto di base
    { id: 'soggiorno_ue', quando: (r) => r.caso === 'conto_base' },
    { id: 'isee', quando: (r) => r.caso === 'conto_base' },
    { id: 'altro_conto', quando: (r) => r.caso === 'conto_base' },
    // trasferimento
    { id: 'data_autorizzazione', testo: 'Quando hai firmato l\'autorizzazione al trasferimento alla nuova banca?', quando: (r) => r.caso === 'trasferimento' },
    { id: 'completato', quando: (r) => r.caso === 'trasferimento' && Boolean(r.data_autorizzazione) },
    // mutuo
    { id: 'tema_mutuo', quando: (r) => r.caso === 'mutuo' },
    { id: 'evento', quando: (r) => r.caso === 'mutuo' && r.tema_mutuo === 'sospensione' },
    { id: 'prima_casa', quando: (r) => r.caso === 'mutuo' && r.tema_mutuo === 'sospensione' },
    { id: 'scopo_mutuo', quando: (r) => r.caso === 'mutuo' && r.tema_mutuo === 'estinzione' },
    { id: 'data_richiesta_surroga', testo: 'Quando hai chiesto alla nuova banca di avviare la surroga?', quando: (r) => r.caso === 'mutuo' && r.tema_mutuo === 'surroga' },
    // modifiche
    { id: 'cosa_cambia', quando: (r) => r.caso === 'modifiche' },
    { id: 'data_ricevuta', testo: 'Quando hai ricevuto la comunicazione?', quando: (r) => r.caso === 'modifiche' && r.cosa_cambia !== 'indice' },
    { id: 'data_applicazione', testo: 'Da quando si applica la modifica?', quando: (r) => r.caso === 'modifiche' && r.cosa_cambia !== 'indice' },
    // segnalazioni
    { id: 'archivio', quando: (r) => r.caso === 'segnalazione' },
    { id: 'preavviso', quando: (r) => r.caso === 'segnalazione' },
    { id: 'errore', quando: (r) => r.caso === 'segnalazione' },
  ],

  async scoperte(r, L, c) {
    // «entro l'11 marzo», «entro il 1° aprile»
    const entro = (d) => { const t = L.lungo(d); return /^(8|11) /.test(t) ? `entro l'${t}` : /^1 /.test(t) ? `entro il 1°${t.slice(1)}` : `entro il ${t}`; };
    if (!r.caso) return [];
    const { valutaBanca } = await import('./regole.js');
    const e = valutaBanca(r, { oggi: c.oggi });
    const out = [];
    const frasi = (t, n = 2) => (String(t || '').match(/[^.]+\./g) || []).slice(0, n).join('').trim();
    const fonte = e.fonti[0]?.titolo || '';
    const punto = (t) => (/[.?!]$/.test(t) ? t : `${t}.`);
    if (r.caso === 'addebiti') {
      out.push({ tono: 'forse', titolo: punto(e.verdetto.titolo), testo: frasi(e.verdetto.testo, 1), fonte: '' });
      out.push({ tono: 'info', titolo: 'Per contestare l\'addebito c\'è Mi rimborsano?; per capire se è una truffa, È una truffa?', testo: e.rimandi[0]?.testo || '', fonte: e.fonti.map((f) => f.titolo).join('; ') });
      return out;
    }
    const v = e.verdetto;
    if (v && v.tono !== 'dato') out.push({ tono: { si: 'si', forse: 'forse', no: 'info' }[v.tono] || 'info', titolo: punto(v.titolo), testo: frasi(v.testo), fonte });
    else {
      const si = e.voci.filter((x) => x.esito === 'si');
      if (si.length) out.push({ tono: 'si', titolo: punto(si.map((x) => x.titolo).slice(0, 2).join('. ')), testo: si[0].spiegazione || frasi(v?.testo), fonte });
    }
    const attenzione = e.voci.find((x) => (x.esito === 'no' || x.esito === 'forse') && !out.some((o) => o.titolo.includes(x.titolo)));
    if (attenzione) out.push({ tono: attenzione.esito === 'no' ? 'forse' : 'forse', titolo: punto(attenzione.titolo), testo: attenzione.spiegazione || '', fonte });
    const manca = !attenzione && e.voci.find((x) => x.esito === 'dato');
    if (manca) out.push({ tono: 'info', titolo: `Da controllare: ${manca.titolo.charAt(0).toLowerCase()}${manca.titolo.slice(1)}`, testo: manca.spiegazione || '', fonte });
    const prossima = e.scadenze.find((s) => !s.scaduta);
    if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${entro(prossima.data)}.`, testo: frasi(prossima.testo, 1), fonte });
    return out.slice(0, 3);
  },

  esempi: [
    ['ho fatto reclamo alla banca il 15 settembre per 380 euro di commissioni non dovute e non mi ha risposto', { caso: 'reclamo', servizio: 'altro', data_reclamo: 'AAAA-09-15', risposta: 'no', importo_richiesto: 380 }],
    ['non mi vogliono aprire un conto, ho il permesso di soggiorno e un isee di 9.000 euro, non ho un conto', { caso: 'conto_base', soggiorno_ue: true, isee: 9000, altro_conto: false }],
    ['voglio cambiare banca, ho firmato l\'autorizzazione il 1 novembre ma il trasferimento non è ancora concluso, sul conto c\'erano 5.000 euro', { caso: 'trasferimento', data_autorizzazione: 'AAAA-11-01', completato: false, saldo: 5000 }],
    ['ho perso il lavoro e non riesco a pagare le rate del mutuo della prima casa, isee 18.000 euro', { caso: 'mutuo', tema_mutuo: 'sospensione', evento: 'fine_lavoro', prima_casa: true, isee_mutuo: 18000 }],
    ['vorrei estinguere il mutuo della casa ma la banca mi chiede una penale', { caso: 'mutuo', tema_mutuo: 'estinzione', scopo_mutuo: 'casa', penale_chiesta: true }],
    ['la banca mi ha mandato una proposta di modifica unilaterale: aumentano il canone del conto dal 20 gennaio, l\'ho ricevuta il 20 novembre', { caso: 'modifiche', contratto_tipo: 'indeterminato', cosa_cambia: 'spese', formula: true, data_ricevuta: 'AAAA-11-20' }],
    ['sono segnalato in crif senza preavviso per un debito che ho già pagato', { caso: 'segnalazione', archivio: 'sic', preavviso: 'no', errore: true }],
    ['la surroga del mutuo è ferma: l\'ho chiesta il 1 settembre e la vecchia banca non manda il conteggio', { caso: 'mutuo', tema_mutuo: 'surroga', data_richiesta_surroga: 'AAAA-09-01', colpa: 'vecchia' }],
    ['problemi con la banca per una truffa sul conto', { caso: 'addebiti' }],
    ['mi hanno negato il prestito, forse sono segnalato come cattivo pagatore', { caso: 'segnalazione', archivio: 'non_so' }],
  ],
};
