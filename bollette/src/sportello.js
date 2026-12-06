// «Raccontalo al Polpo» per Quanto risparmi in bolletta?: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il confronto delle offerte vuole i dati del Portale Offerte (più di un mega): qui non si carica. Le scoperte
// usano solo i parametri regolati (src/dati/parametri.js, piccolo): trasporto, oneri, imposte, e i passi per cambiare.

const soloLettere = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
const intero = (n) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0, useGrouping: 'always' }).format(n);
const NOMI = { luce: 'la luce', gas: 'il gas', entrambe: 'luce e gas' };

/** Il numero davanti a un'unità: «2.700 kWh», «1400 smc», «1.200 metri cubi». */
function quantita(x, unita) {
  const m = x.match(new RegExp(` (\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,\\d+)? ?(?:${unita})(?= )`));
  return m ? Number(m[1].replace(/\./g, '')) : null;
}

export default {
  strumento: 'bollette',
  nome: 'Quanto risparmi in bolletta?',
  chiave: 'bollette-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: ['cambiare fornitore', 'cambio fornitore', 'cambiare gestore', 'cambiare venditore', 'nuovo fornitore', 'offerte luce', 'offerte gas', 'offerta luce', 'offerta gas', 'offerte della luce', 'offerte del gas', 'offerta della luce', 'offerta del gas', 'offerte di luce', 'mercato libero', 'tutele graduali', 'maggior tutela', 'risparmiare sulla bolletta', 'risparmiare in bolletta', 'risparmiare sulle bollette', 'risparmiare sulla luce', 'risparmiare sul gas', 'risparmio in bolletta', 'risparmio sulla bolletta', 'bolletta cara', 'bollette care', 'bolletta troppo cara', 'bolletta alta', 'bollette alte', 'bolletta troppo alta', 'pago troppo di luce', 'pago troppo di gas', 'pago troppo la luce', 'pago troppo il gas', ' kwh', ' smc', 'metri cubi', 'prezzo fisso', 'prezzo variabile', 'portale offerte', 'tariffa luce', 'tariffa gas', 'tariffa della luce', 'tariffa del gas', 'fornitore di luce', 'fornitore del gas', 'fornitore della luce', 'quanto pago di luce', 'quanto pago di gas', 'conviene cambiare', 'offerta piu conveniente', 'fornitore piu conveniente', 'gestore piu conveniente', 'offerta migliore', 'spesa annua', ' pun ', ' psv ', 'spesa del gas', 'spesa della luce', 'spesa per il gas', 'spesa per la luce', 'euro di gas', 'euro di luce', 'consumo annuo'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const luce = L.ce(x, 'luce', 'elettric', ' kwh', 'energia elettrica', ' pun ');
    const gas = L.ce(x, ' gas', ' smc', 'metano', 'metri cubi', ' psv ');
    const entrambe = L.ce(x, 'luce e gas', 'luce e il gas', 'gas e luce', 'luce che gas', 'entrambe', 'tutte e due', 'dual');
    const fornitura = entrambe || (luce && gas) ? 'entrambe' : luce ? 'luce' : gas ? 'gas' : null;
    if (fornitura) { r.fornitura = fornitura; g.push({ etichetta: 'Bolletta', valore: NOMI[fornitura], campi: ['fornitura'] }); }
    const conLuce = fornitura === 'luce' || fornitura === 'entrambe';
    const conGas = fornitura === 'gas' || fornitura === 'entrambe';

    if (conLuce) {
      const kwh = quantita(x, 'kwh|kilowattora|chilowattora');
      if (kwh && kwh >= 100 && kwh <= 20000) { r.consumo_luce = kwh; g.push({ etichetta: 'Consumo luce', valore: `${intero(kwh)} kWh l'anno`, campi: ['consumo_luce'] }); }
      const kw = x.match(/ (\d(?:[.,]\d)?) ?kw(?= )/);
      if (kw) {
        const p = Number(kw[1].replace(',', '.'));
        if ([3, 4.5, 6].includes(p)) r.potenza = String(p);
        else { r.potenza = 'altra'; r.potenza_altra = p; }
        g.push({ etichetta: 'Potenza', valore: `${String(p).replace('.', ',')} kW`, campi: ['potenza', 'potenza_altra'] });
      }
      const res = L.siNo(x, ['residente', 'ci abito', 'ci vivo', 'casa dove vivo', 'casa dove abito', 'prima casa', 'abitazione principale'], ['non residente', 'non ci abito', 'non ci vivo', 'seconda casa', 'casa al mare', 'casa in montagna', 'casa vacanze', 'casa delle vacanze', 'casa sfitta']);
      if (res !== null) { r.residente = res; g.push({ etichetta: 'Residenza', valore: res ? 'ci abiti' : 'non ci abiti', campi: ['residente'] }); }
    }
    if (conGas) {
      const smc = quantita(x, 'smc|metri cubi|mc|standard metri cubi');
      if (smc && smc >= 50 && smc <= 10000) { r.consumo_gas = smc; g.push({ etichetta: 'Consumo gas', valore: `${intero(smc)} Smc l'anno`, campi: ['consumo_gas'] }); }
      const risc = L.siNo(x, ['riscaldamento', 'riscaldare', 'caldaia', 'termosifoni', 'scaldo casa'], ['solo per cucinare', 'solo cucina', 'solo il fornello', 'solo i fornelli', 'riscaldamento centralizzato', 'senza riscaldamento', 'non per il riscaldamento']);
      if (risc !== null) { r.riscaldamento = risc; g.push({ etichetta: 'Riscaldamento a gas', valore: risc ? 'sì' : 'no', campi: ['riscaldamento'] }); }
    }

    // Quanto paghi oggi: la spesa annua, o al mese (×12), oppure il prezzo al kWh o allo Smc.
    const prezzo = x.match(/ (0[,.]\d{2,4}) ?(?:€|euro)? ?(?:al|a|per|\/) ?(kwh|smc|metro cubo)(?= )/) || x.match(/ (\d{1,2}(?:[,.]\d)?) centesimi (?:al|a|per) (kwh|smc|metro cubo)(?= )/);
    if (prezzo) {
      const v = /centesimi/.test(prezzo[0]) ? Number(prezzo[1].replace(',', '.')) / 100 : Number(prezzo[1].replace(',', '.'));
      const f = prezzo[2] === 'kwh' ? 'luce' : 'gas';
      if ((f === 'luce' && conLuce) || (f === 'gas' && conGas)) {
        r.come_paghi = 'prezzo'; r[`prezzo_${f}`] = v;
        g.push({ etichetta: `Prezzo ${f}`, valore: `${String(v).replace('.', ',')} €/${f === 'luce' ? 'kWh' : 'Smc'}`, campi: ['come_paghi', `prezzo_${f}`] });
      }
    }
    if (!r.come_paghi && fornitura && fornitura !== 'entrambe') {
      const s = L.soldi(x).find((s) => L.vicino(x, s.i, ['pago', 'spendo', 'spesa', 'costa', 'mi costa', 'bolletta'], 40, 40));
      if (s) {
        const dopo = x.slice(s.i, s.i + 45);
        const mese = / (al mese|ogni mese|mensil)/.test(dopo);
        const anno = / (all'anno|l'anno|annu|in un anno|ogni anno|di spesa annua)/.test(dopo) || /spesa annua/.test(L.intorno(x, s.i));
        if (mese || anno) {
          r.come_paghi = 'spesa'; r[`spesa_${fornitura}`] = mese ? s.euro * 12 : s.euro;
          g.push({ etichetta: 'Spesa di oggi', valore: mese ? `${L.euro(s.euro * 12)} l'anno (${L.euro(s.euro)} al mese)` : `${L.euro(s.euro)} l'anno`, campi: ['come_paghi', `spesa_${fornitura}`] });
        }
      }
    }
    const tipo = L.opzione(x, [['F', ['prezzo fisso', 'prezzo bloccato', 'tariffa fissa', 'offerta fissa', 'a prezzo fisso']], ['V', ['prezzo variabile', 'tariffa variabile', 'offerta variabile', 'indicizzat', 'legato al pun', 'legata al pun']]]);
    if (tipo && L.ce(x, 'voglio', 'vorrei', 'cerco', 'preferisco', 'meglio', 'conviene')) { r.tipo_prezzo = tipo; g.push({ etichetta: 'Preferisci', valore: tipo === 'F' ? 'prezzo fisso' : 'prezzo variabile', campi: ['tipo_prezzo'] }); }

    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; r.regione = cm.regione; g.push({ etichetta: 'Dove', valore: cm.nome, campi: ['istat', 'comune', 'regione'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const cosa = r.fornitura ? NOMI[r.fornitura] : 'luce o gas';
    return `Le offerte per ${cosa}${r.comune ? ` a ${r.comune}` : ''}${r.consumo_luce ? `, ${intero(r.consumo_luce)} kWh l'anno` : ''}${r.consumo_gas ? `, ${intero(r.consumo_gas)} Smc l'anno` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'fornitura' },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune arriva la fornitura?', imposta: (r, comune) => { r.istat = comune.istat; r.comune = comune.nome; r.regione = comune.regione; } },
    { id: 'consumo_luce', testo: 'Quanti kWh di luce consumi in un anno? È il «consumo annuo» in bolletta.', quando: (r) => r.fornitura === 'luce' || r.fornitura === 'entrambe' },
    { id: 'consumo_gas', testo: 'Quanti Smc di gas consumi in un anno? È il «consumo annuo» in bolletta.', quando: (r) => r.fornitura === 'gas' || r.fornitura === 'entrambe' },
    { id: 'residente', quando: (r) => r.fornitura === 'luce' || r.fornitura === 'entrambe' },
  ],

  async scoperte(r, L) {
    if (!r.fornitura) return [];
    const { quoteRegolate, spesaAttuale, exCassaMezzogiorno, CAMBIO, FONTI } = await import('./regole.js');
    const { default: PARAMETRI } = await import('./dati/parametri.js');
    const regione = r.regione ? Object.keys(PARAMETRI.regioni).find((k) => soloLettere(PARAMETRI.regioni[k]) === soloLettere(r.regione)) : null;
    const out = [];
    const forniture = r.fornitura === 'entrambe' ? ['luce', 'gas'] : [r.fornitura];
    for (const f of forniture) {
      const consumo = f === 'luce' ? r.consumo_luce : r.consumo_gas;
      const potenza = r.potenza === 'altra' ? Number(r.potenza_altra) : r.potenza ? Number(r.potenza) : null;
      if (f === 'gas' && regione && !PARAMETRI.ambiti_gas[regione]) {
        out.push({ tono: 'forse', titolo: 'In Sardegna il gas ha reti e tariffe proprie: il confronto qui non è affidabile.', testo: 'Confronta le offerte del gas sul Portale Offerte di ARERA e Acquirente Unico.', fonte: FONTI.portale.titolo });
        continue;
      }
      const pronto = consumo > 0 && regione && (f === 'gas' || (potenza > 0 && typeof r.residente === 'boolean'));
      if (!pronto) continue;
      const p = { fornitura: f, consumo, potenza: f === 'luce' ? potenza : undefined, residente: f === 'luce' ? r.residente : undefined, regione, comune: r.istat, riscaldamento: r.riscaldamento !== false, attuale: {} };
      if (r.come_paghi === 'prezzo' && r[`prezzo_${f}`] > 0) p.attuale = { prezzo: r[`prezzo_${f}`] };
      const q = quoteRegolate(p);
      if (!q) continue;
      const fisse = q.rete + q.oneri + q.accise + (q.addizionale || 0);
      const unita = f === 'luce' ? 'kWh' : 'Smc';
      out.push({ tono: 'info', titolo: `Su ${intero(consumo)} ${unita} di ${f}, circa ${L.euro(Math.round(fisse))} l'anno (IVA esclusa) sono trasporto, oneri di sistema e imposte: uguali con ogni venditore.`, testo: 'Si risparmia sul prezzo dell\'energia e sulla quota fissa del venditore: lo strumento confronta tutte le offerte del Portale Offerte per il tuo Comune.', fonte: f === 'luce' ? `${FONTI.regole.titolo}; ${FONTI.accise_luce.titolo}` : `${FONTI.regole.titolo}; ${FONTI.accise_gas.titolo}` });
      const oggi = p.attuale.prezzo ? spesaAttuale(p) : null;
      if (oggi?.totale) out.push({ tono: 'info', titolo: `Con il tuo prezzo, la ${f === 'luce' ? 'luce' : 'spesa del gas'} ti costa circa ${L.euro(Math.round(oggi.totale))} l'anno, tasse comprese.`, testo: `Calcolato con ${oggi.testo}. È il numero con cui lo strumento confronta le offerte.`, fonte: FONTI.regole.titolo });
      if (f === 'gas' && r.istat) {
        const sud = exCassaMezzogiorno(regione, r.istat);
        if (sud === true) out.push({ tono: 'info', titolo: 'Il tuo Comune è nei territori dell\'ex Cassa per il Mezzogiorno: l\'accisa sul gas è più bassa.', testo: 'Lo strumento ne tiene conto nel calcolo di ogni offerta.', fonte: FONTI.ex_casmez.titolo });
        else if (sud === null) out.push({ tono: 'forse', titolo: 'In questa provincia solo una parte dei Comuni ha l\'accisa sul gas ridotta.', testo: 'Lo trovi nella bolletta del gas, alla voce delle imposte: lo strumento te lo chiede.', fonte: FONTI.ex_casmez.titolo });
      }
    }
    const gratis = CAMBIO[1], basta = CAMBIO[0];
    out.push({ tono: 'si', titolo: 'Cambiare venditore non costa niente e la fornitura non si interrompe.', testo: `${basta.testo.split('. ').slice(0, 2).join('. ')}. ${gratis.testo.split('. ')[0]}.`, fonte: `${basta.fonte.titolo}; ${gratis.fonte.titolo}` });
    if (out.length < 3 && (r.fornitura === 'luce' || r.fornitura === 'entrambe')) out.push({ tono: 'forse', titolo: 'Solo la luce a prezzo fisso con una scadenza può avere un costo se esci prima.', testo: 'Deve essere scritto nel contratto, con l\'importo massimo, e nella scheda sintetica: guardala prima di cambiare.', fonte: CAMBIO[3].fonte.titolo });
    return out.slice(0, 3);
  },

  esempi: [
    ['vorrei cambiare fornitore della luce, consumo 2.700 kWh l\'anno, 3 kW, abito a Bologna', { fornitura: 'luce', consumo_luce: 2700, potenza: '3', istat: '037006' }],
    ['la bolletta del gas è troppo cara, uso il gas anche per il riscaldamento, 1400 smc, sono a Milano', { fornitura: 'gas', consumo_gas: 1400, riscaldamento: true, comune: 'Milano' }],
    ['offerte luce e gas a Bari', { fornitura: 'entrambe', comune: 'Bari' }],
    ['pago 80 euro al mese di luce, conviene cambiare?', { fornitura: 'luce', come_paghi: 'spesa', spesa_luce: 960 }],
    ['ho un prezzo di 0,18 euro al kwh, è una seconda casa al mare', { fornitura: 'luce', come_paghi: 'prezzo', prezzo_luce: 0.18, residente: false }],
    ['vorrei un\'offerta a prezzo fisso per il gas, solo per cucinare', { fornitura: 'gas', tipo_prezzo: 'F', riscaldamento: false }],
    ['quanto posso risparmiare sulla bolletta della luce? 4,5 kw, residente', { fornitura: 'luce', potenza: '4.5', residente: true }],
    ['mercato libero: qual è l\'offerta migliore per la luce a Cagliari', { fornitura: 'luce', comune: 'Cagliari' }],
    ['spesa annua 1.100 euro di gas, caldaia autonoma', { fornitura: 'gas', come_paghi: 'spesa', spesa_gas: 1100, riscaldamento: true }],
  ],
};
