// «Raccontalo al Polpo» per È una truffa?: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il testo del messaggio NON passa allo strumento (può contenere nomi, numeri, codici): la persona lo incolla lì.
// Le scoperte lo leggono solo qui, nel browser, con i segnali del motore. Mai dire che un messaggio è sicuro.

const CANALI = { sms: 'SMS', email: 'email', chat: 'chat', telefono: 'telefonata', social: 'social o annuncio', sito: 'un sito' };
const CHI = { banca: 'la banca o Poste', corriere: 'un corriere o un negozio', pa: 'un ente pubblico', polizia: 'polizia o tribunale', familiare: 'un familiare o un amico', investimento: 'un investimento', venditore: 'chi compra o vende', altro: 'altro' };
const FATTO = { niente: 'niente, per ora', cliccato: 'hai aperto il link', dati: 'hai scritto dati o password', codici: 'hai dato un codice', pagato: 'hai pagato o ti hanno tolto soldi' };
const COME = { carta: 'carta o addebito', bonifico: 'bonifico', istantaneo: 'bonifico istantaneo', ricarica: 'ricarica', buono: 'buono regalo', cripto: 'criptovalute' };

export default {
  strumento: 'truffe',
  nome: 'È una truffa?',
  chiave: 'truffe-v1',
  parole: ['truffa', 'truffe', 'truffat', 'truffator', ' sms', 'messaggio strano', 'messaggio sospetto', 'sms strano', 'email strana', 'mail strana', 'email sospetta', 'mail sospetta', 'chiamata strana', 'telefonata strana', 'numero strano', 'link strano', ' link', 'phishing', 'ciao mamma', 'ciao papa', 'nuovo numero', 'finto operatore', 'falso operatore', 'finto carabiniere', 'finto avvocato', 'finto corriere', 'sospett', 'whatsapp', 'codice otp', ' otp', 'mi chiedono il codice', 'mi ha chiesto il codice', 'mi hanno chiesto il codice', 'hai vinto', 'giacenza', 'conto di sicurezza', 'anydesk', 'teamviewer', 'trading', 'criptovalut', 'bitcoin', 'gift card', 'carta regalo', 'fregatura', 'raggiro', 'mi hanno fregato', 'mi hanno raggirato', 'e vero questo', 'e affidabile', 'rimborso fiscale', 'dati della carta', 'chiedono i dati', 'dicendo di essere', 'spacciandosi', 'fingendosi', 'finti carabinieri', 'bonifico istantaneo', 'ha fatto un incidente'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const canale = L.opzione(x, [
      ['sms', [' sms', ' messaggino', 'messaggio sul telefono', 'messaggio sul cellulare']],
      ['email', ['email', ' mail', 'e-mail', 'posta elettronica', ' pec ']],
      ['chat', ['whatsapp', 'telegram', 'messenger', ' chat', 'signal']],
      ['telefono', ['telefonata', 'mi ha chiamato', 'mi hanno chiamato', 'mi ha telefonato', 'mi hanno telefonato', 'al telefono', 'chiamata', 'ha chiamato', 'una voce']],
      ['social', ['facebook', 'instagram', 'tiktok', 'social', 'annuncio', 'marketplace', 'inserzione', 'pubblicita', 'vinted', 'subito.it', 'subito it', 'wallapop', 'ebay']],
      ['sito', [' sito', 'pagina web', 'sito web', 'negozio online']],
    ]);
    if (canale) { r.canale = canale; g.push({ etichetta: 'Arriva da', valore: CANALI[canale], campi: ['canale'] }); }

    const chi = L.opzione(x, [
      ['familiare', ['ciao mamma', 'ciao papa', 'mio figlio', 'mia figlia', 'mio nipote', 'mia nipote', 'nuovo numero', 'un familiare', 'un parente', 'mio fratello', 'mia sorella', 'un amico', "un'amica"]],
      ['investimento', ['investiment', 'trading', 'cripto', 'bitcoin', 'rendiment', 'guadagn', 'broker', 'borsa']],
      ['polizia', ['polizia', 'carabinier', 'tribunale', 'avvocato', 'guardia di finanza', 'questura', 'magistrat']],
      ['pa', ['inps', 'agenzia delle entrate', 'pagopa', 'app io', 'comune di', 'ministero', 'rimborso fiscale', 'multa', 'bollo auto', 'agenzia entrate']],
      ['corriere', ['pacco', 'corriere', 'spedizion', 'giacenza', 'consegna', ' dhl', ' brt', ' gls', ' sda', ' ups', 'amazon']],
      ['banca', ['banca', 'bancari', ' poste', 'postepay', 'bancoposta', 'conto corrente', 'il conto', 'mio conto', 'conto bloccato', 'carta di credito', 'carta bloccata', 'antifrode', 'intesa', 'unicredit', 'bnl', 'fineco', 'nexi', 'paypal']],
      ['venditore', ['vendo', 'vendevo', 'compratore', 'acquirente', 'vinted', 'subito.it', 'subito it', 'chi vende', 'chi compra']],
    ]);
    if (chi) { r.chi = chi; g.push({ etichetta: 'Dice di essere', valore: CHI[chi], campi: ['chi'] }); }

    if (L.ce(x, 'codice', ' otp', ' pin', 'password', 'credenziali', 'dati della carta', 'numero della carta', 'i miei dati', 'inserire i dati')) {
      const codici = L.ce(x, 'chied', 'vuole', 'vogliono', 'dare', 'dettare', 'leggere', 'inserire', 'comunicare', 'confermare', 'detto', 'dato', 'inserito');
      if (codici) { r.chiede_codici = true; g.push({ etichetta: 'Chiede codici', valore: 'sì', campi: ['chiede_codici'] }); }
    }
    if (L.ce(x, 'pagare', 'bonifico', 'ricarica', 'ricaricare', 'versare', 'spostare i soldi', 'spostare i risparmi', 'mettere al sicuro', 'mandare soldi', 'mandargli soldi', 'mandarle soldi', 'chiede soldi', 'chiedono soldi', 'chiesto soldi', 'chiede dei soldi', 'pagamento', 'cauzione', 'soldi per', ' paga ', 'pagando')) {
      r.chiede_soldi = true; g.push({ etichetta: 'Chiede soldi', valore: 'sì', campi: ['chiede_soldi'] });
    }
    if (L.ce(x, 'installare', 'scaricare', 'scarica', 'anydesk', 'teamviewer', 'quick support', 'accesso remoto', 'controllo del telefono', 'guidare sul telefono', 'mi guida', 'condividere lo schermo')) {
      r.chiede_app = true; g.push({ etichetta: 'Chiede di installare', valore: 'sì', campi: ['chiede_app'] });
    }

    // Che cosa hai già fatto: il più grave che si legge
    const fatto = L.ce(x, 'ho pagato', 'ho fatto il bonifico', 'ho fatto un bonifico', 'ho fatto la ricarica', 'ho ricaricato', 'ho versato', 'ho mandato i soldi', 'ho mandato dei soldi', 'mi hanno tolto', 'mi hanno preso', 'mi hanno rubato', 'mi hanno svuotato', 'hanno svuotato', 'addebit', 'mi hanno prelevato', 'ho perso', 'ho comprato i buoni', 'ho comprato una gift card', 'ho trasferito')
      ? 'pagato'
      : L.ce(x, 'ho dato il codice', 'ho dato i codici', 'gli ho dato il codice', 'le ho dato il codice', 'ho detto il codice', 'ho letto il codice', 'ho confermato', 'ho autorizzato', 'ho approvato') ? 'codici'
        : L.ce(x, 'ho inserito', 'ho scritto i dati', 'ho scritto la password', 'ho messo i dati', 'ho dato i dati', 'ho dato la password', 'ho dato il pin', 'ho compilato', 'ho messo la password', 'ho installato') ? 'dati'
          : L.ce(x, 'ho cliccato', 'ho aperto il link', 'ho toccato il link', 'ho premuto il link', 'ho aperto la pagina', 'sono entrato nel link', 'ho cliccato sul link') ? 'cliccato'
            : L.ce(x, 'non ho fatto niente', 'non ho fatto nulla', 'non ho cliccato', 'non ho aperto', 'non ho risposto', 'non ho ancora fatto', 'per ora niente', 'non ho pagato', 'non ho dato niente', 'prima di cliccare', 'prima di pagare', 'prima di rispondere', 'devo cliccare', 'devo pagare', 'cosa faccio', 'e vero', 'e affidabile') ? 'niente' : null;
    if (fatto) { r.fatto = fatto; g.push({ etichetta: 'Hai fatto', valore: FATTO[fatto], campi: ['fatto'] }); }

    if (fatto === 'pagato') {
      const come = L.ce(x, 'istantaneo') ? 'istantaneo' : L.ce(x, 'bitcoin', 'cripto', 'usdt') ? 'cripto' : L.ce(x, 'gift card', 'buono', 'buoni', 'carta regalo', 'paysafecard') ? 'buono'
        : L.ce(x, 'ricarica', 'ricaricat', 'ricaricare') ? 'ricarica' : L.ce(x, 'bonifico', 'ho trasferito') ? 'bonifico'
          : L.ce(x, 'carta', 'addebit', 'prelev', 'bancomat', 'mi hanno tolto', 'mi hanno preso', 'mi hanno rubato', 'svuotato') ? 'carta' : null;
      if (come) { r.come = come; g.push({ etichetta: 'Come', valore: COME[come], campi: ['come'] }); }
      const date = L.date(x, { oggi: c.oggi });
      const usate = new Set();
      const vicinaA = (parole) => { const d = date.find((d) => !usate.has(d.i) && L.vicino(x, d.i, parole, 40, 12)); if (d) usate.add(d.i); return d?.iso; };
      const scoperta = vicinaA(['accort', 'scopert', 'capito', 'visto', 'notato', 'trovato']);
      const addebito = vicinaA(['addebit', 'pagat', 'bonifico', 'tolt', 'ricaric', 'versat', 'prelev', 'preso', 'rubat', 'trasferit', 'mandat']) || date.find((d) => !usate.has(d.i))?.iso;
      if (addebito) { r.data_addebito = addebito; g.push({ etichetta: 'Pagamento del', valore: L.breve(addebito), campi: ['data_addebito'] }); }
      if (scoperta) { r.data_scoperta = scoperta; g.push({ etichetta: 'Te ne sei accorto il', valore: L.breve(scoperta), campi: ['data_scoperta'] }); }
      const e = L.soldi(x)[0];
      if (e) { r.importo = e.euro; g.push({ etichetta: 'Quanto', valore: L.euro(e.euro), campi: ['importo'] }); }
    }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const da = r.canale ? { sms: 'Un SMS', email: 'Un\'email', chat: 'Un messaggio in chat', telefono: 'Una telefonata', social: 'Un contatto sui social', sito: 'Un sito' }[r.canale] : 'Un messaggio';
    const chi = r.chi && r.chi !== 'altro' ? ` di chi dice di essere ${CHI[r.chi]}` : '';
    const cosa = [r.chiede_codici && 'codici', r.chiede_soldi && 'soldi', r.chiede_app && 'di installare un\'app'].filter(Boolean);
    return `${da}${chi}${cosa.length ? ` che ti chiede ${cosa.join(' e ')}` : ''}${r.fatto === 'pagato' ? ': hai già pagato' : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'fatto' },
    { id: 'come', quando: (r) => r.fatto === 'pagato' },
    { id: 'chi', quando: (r) => !r.chi },
    { id: 'chiede_codici', quando: (r) => r.fatto !== 'pagato' },
  ],

  async scoperte(r, L, c) {
    // «entro l'11 marzo», «entro il 1° aprile»
    const entro = (d) => { const t = L.lungo(d); return /^(8|11) /.test(t) ? `entro l'${t}` : /^1 /.test(t) ? `entro il 1°${t.slice(1)}` : `entro il ${t}`; };
    const { valuta, FONTI } = await import('./regole.js');
    // il testo della persona si analizza qui, senza mandarlo da nessuna parte e senza passarlo allo strumento
    const v = valuta({ ...r, testo: c.originale || '' }, { oggi: c.oggi });
    const out = [];
    const fonteAzioni = r.fatto === 'pagato' ? (r.come === 'carta' ? FONTI.art11 : ['bonifico', 'istantaneo'].includes(r.come) ? FONTI.vop : FONTI.postale) : r.chi === 'investimento' ? FONTI.consob : FONTI.postale;
    if (v.azioni.length) {
      out.push({ tono: 'forse', titolo: `Cosa fare subito: ${v.azioni[0].charAt(0).toLowerCase()}${v.azioni[0].slice(1)}`, testo: v.azioni.slice(1, 3).join(' '), fonte: fonteAzioni.titolo });
    }
    const forte = v.segnali.find((s) => s.forza === 'forte') || v.segnali.find((s) => s.forza === 'verifica' && s.id !== 'urgenza');
    if (forte) out.push({ tono: 'forse', titolo: `${forte.forza === 'forte' ? 'Segnale forte di truffa' : 'Da verificare'}: ${forte.titolo.charAt(0).toLowerCase()}${forte.titolo.slice(1)}.`, testo: forte.testo, fonte: (forte.id.startsWith('consob') || forte.id === 'investimento' ? FONTI.consob : FONTI.postale).titolo });
    else if (v.livello === 'nessuno') out.push({ tono: 'forse', titolo: `${v.verdetto.titolo}: non vuol dire che sia sicuro.`, testo: v.verdetto.testo.replace(/^Non vuol dire che sia sicuro: (.)/, (m, a) => a.toUpperCase()), fonte: FONTI.postale.titolo });
    const prossima = (v.scadenze || []).find((s) => !s.scaduta);
    if (prossima) out.push({ tono: 'info', titolo: `${prossima.titolo}: ${entro(prossima.data)}.`, testo: prossima.testo, fonte: (/querela/i.test(prossima.titolo) ? FONTI.cp124 : FONTI.art9).titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['Mi è arrivato un SMS strano dalla banca che mi chiede di cliccare un link perché il conto è bloccato', { canale: 'sms', chi: 'banca' }],
    ['ciao mamma ho cambiato numero, mi arriva su whatsapp e mi chiede soldi per un bonifico urgente', { canale: 'chat', chi: 'familiare', chiede_soldi: true }],
    ['mi ha chiamato un finto operatore della banca, gli ho dato il codice arrivato per sms e mi hanno tolto 2.000 euro dalla carta ieri', { canale: 'telefono', chi: 'banca', chiede_codici: true, fatto: 'pagato', come: 'carta', importo: 2000, data_addebito: '2026-12-05' }],
    ['sms del pacco in giacenza da pagare 1,99 euro, ho cliccato sul link', { canale: 'sms', chi: 'corriere', fatto: 'cliccato', chiede_soldi: true }],
    ['su instagram mi propongono un investimento in bitcoin con rendimento garantito, è affidabile?', { canale: 'social', chi: 'investimento', fatto: 'niente' }],
    ['email dell\'agenzia delle entrate per un rimborso fiscale, chiedono i dati della carta', { canale: 'email', chi: 'pa', chiede_codici: true }],
    ['mi hanno chiamato dicendo di essere i carabinieri, mio figlio ha fatto un incidente e serve una cauzione, ho fatto un bonifico istantaneo di 5000 euro il 2 dicembre', { canale: 'telefono', chi: 'polizia', chiede_soldi: true, fatto: 'pagato', come: 'istantaneo', importo: 5000, data_addebito: 'AAAA-12-02' }],
    ['su vinted l\'acquirente mi manda un link per ricevere i soldi', { chi: 'venditore', canale: 'social' }],
    ['mi chiedono di installare anydesk per sbloccare il conto, non ho fatto niente', { chiede_app: true, fatto: 'niente', chi: 'banca' }],
  ],
};
