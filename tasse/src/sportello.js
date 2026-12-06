// «Raccontalo al Polpo» per Dove finiscono le mie tasse: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il Comune passa nell'indirizzo come codice ISTAT (#istat=), che è pubblico; il reddito resta nel passaggio.

const TIPI = { dipendente: 'lavoro dipendente', pensionato: 'pensione', autonomo: 'lavoro autonomo' };
const breveFonte = (f) => String(f?.titolo || '').split(':')[0];
const euroTondi = (L, n) => L.euro(Math.round(n));

/** I dati dello strumento: nel browser con fetch, nei test (Node) dal disco. */
async function datiJSON(percorso) {
  const url = new URL(percorso, import.meta.url);
  if (typeof process !== 'undefined' && process.versions?.node && typeof window === 'undefined') {
    const { readFileSync } = await import('node:fs');
    return JSON.parse(readFileSync(url, 'utf8'));
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export default {
  strumento: 'tasse',
  nome: 'Dove finiscono le mie tasse',
  chiave: 'tasse-v1',
  ancora: (r) => (/^\d{6}$/.test(r.istat || '') ? `istat=${r.istat}` : ''),
  parole: ['dove finiscono le tasse', 'dove finiscono le mie tasse', 'dove vanno le tasse', 'dove vanno le mie tasse', 'le mie tasse', 'quante tasse', 'tasse che pago', ' irpef', 'addizionale regionale', 'addizionale comunale', 'addizionali', 'cuneo fiscale', 'aliquote irpef', 'spesa pubblica', 'debito pubblico', 'certificazione unica', 'forfettari', 'reddito imponibile', 'regime ordinario', 'quanta irpef', 'tasse pago'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const tipo = L.opzione(x, [
      ['pensionato', ['pension']],
      ['autonomo', ['partita iva', 'autonom', 'libero professionista', 'libera professionista', 'freelance', 'forfettari', 'artigian', 'commerciante', 'ho una ditta']],
      ['dipendente', ['dipendente', 'stipendio', 'busta paga', 'impiegat', 'operai', 'lavoro in un', 'lavoro per un', 'contratto a tempo']],
    ]);
    if (tipo) { r.tipo = tipo; g.push({ etichetta: 'Reddito da', valore: TIPI[tipo], campi: ['tipo'] }); }
    if (tipo === 'autonomo') {
      const f = L.ce(x, 'forfettario al 5', 'forfettaria al 5', 'al 5%', 'primi cinque anni', 'primi 5 anni', 'start up', 'startup') ? '5' : L.ce(x, 'forfettari', 'flat tax') ? '15' : L.ce(x, 'regime ordinario', 'ordinario') ? '0' : null;
      if (f) { r.forfettario = f; g.push({ etichetta: 'Regime', valore: f === '0' ? 'ordinario' : `forfettario al ${f}%`, campi: ['forfettario'] }); }
    }

    // dalla Certificazione Unica o dal 730: le cifre dell'IRPEF e delle addizionali
    const dichiarazione = L.ce(x, 'certificazione unica', ' cu ', ' 730', 'dichiarazione dei redditi', 'ritenute irpef', 'irpef netta');
    for (const s of L.soldi(x)) {
      const prima = x.slice(Math.max(0, s.i - 32), s.i + 1);
      const dopo = x.slice(s.i, s.i + 26);
      if (/ (?:al|il) mese|mensil|netti al mese/.test(dopo)) continue; // lo stipendio netto del mese non è il reddito imponibile
      if (dichiarazione && r.add_reg === undefined && L.ce(prima, 'regionale')) r.add_reg = s.euro;
      else if (dichiarazione && r.add_com === undefined && L.ce(prima, 'comunale')) r.add_com = s.euro;
      else if (dichiarazione && r.irpef === undefined && L.ce(prima, 'irpef', 'ritenute')) r.irpef = s.euro;
      else if (r.reddito === undefined && (L.ce(prima, 'guadagn', 'reddito', 'imponibile', 'stipendio', 'pensione', 'prendo', 'fatturo', 'lordi', 'lordo', ' ral') || L.ce(dopo, "all'anno", 'annu', 'lordi', 'lordo', 'di reddito', 'imponibil'))) r.reddito = s.euro;
    }
    if (r.irpef !== undefined) {
      r.modo = 'dichiarazione';
      if (r.reddito !== undefined) { r.reddito_d = r.reddito; delete r.reddito; }
      g.push({ etichetta: 'Parti da', valore: 'Certificazione Unica o 730', campi: ['modo'] }, { etichetta: 'IRPEF', valore: L.euro(r.irpef), campi: ['irpef'] });
      if (r.add_reg !== undefined) g.push({ etichetta: 'Addizionale regionale', valore: L.euro(r.add_reg), campi: ['add_reg'] });
      if (r.add_com !== undefined) g.push({ etichetta: 'Addizionale comunale', valore: L.euro(r.add_com), campi: ['add_com'] });
      if (r.reddito_d !== undefined) g.push({ etichetta: 'Reddito', valore: L.euro(r.reddito_d), campi: ['reddito_d'] });
    } else {
      delete r.add_reg; delete r.add_com;
      if (r.tipo || r.reddito !== undefined) r.modo = 'stima';
      if (r.reddito !== undefined) g.push({ etichetta: 'Reddito imponibile', valore: `${L.euro(r.reddito)} l'anno`, campi: ['reddito'] });
    }

    const cm = c.comuni[0];
    if (cm) { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; r.regione = cm.regione; g.push({ etichetta: 'Comune', valore: cm.nome, campi: ['istat', 'comune', 'sigla', 'regione'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const chi = r.tipo ? ` da ${TIPI[r.tipo]}` : '';
    const quanto = r.reddito ? `, ${L.euro(r.reddito)} l'anno` : r.irpef ? `, ${L.euro(r.irpef)} di IRPEF` : '';
    return `Le tue tasse${chi}${quanto}${r.comune ? `, residenza a ${r.comune}` : ''}: dove finiscono.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'tipo', quando: (r) => r.modo !== 'dichiarazione' },
    { id: 'reddito', testo: 'Qual è il tuo reddito imponibile dell\'anno? È il lordo meno i contributi: lo trovi nella Certificazione Unica.', quando: (r) => r.modo !== 'dichiarazione' },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune hai la residenza?', imposta: (r, cm) => { r.istat = cm.istat; r.comune = cm.nome; r.sigla = cm.sigla; r.regione = cm.regione; } },
  ],

  async scoperte(r, L) {
    const { doveVanno, preparaComune, FONTI } = await import('./regole.js');
    const { contribuente } = await import('./domande.js');
    const c = contribuente({ modo: r.modo || 'stima', ...r });
    if (c.modo === 'stima' && !(r.tipo && Number(r.reddito) > 0)) return [];
    const stato = await datiJSON('../dati/stato.json');
    let comune = null;
    if (/^\d{6}$/.test(r.istat || '') && r.sigla) {
      const prov = await datiJSON(`../dati/p/${r.sigla}.json`).catch(() => ({}));
      const regione = { TN: 'Trento', BZ: 'Bolzano' }[r.sigla] || r.regione || '';
      comune = preparaComune(stato, [r.istat, r.comune || '', r.sigla, regione], prov[r.istat] || null);
    }
    const e = doveVanno(c, stato.cofog, comune);
    if (e.servono?.length) return [];
    const out = [];
    if (e.sostitutiva) out.push({ tono: 'info', titolo: `Imposta sostitutiva del ${e.sostitutiva.aliquota}%: circa ${euroTondi(L, e.sostitutiva.euro)} per il ${e.anno}.`, testo: 'Nel regime forfettario prende il posto di IRPEF e addizionali.', fonte: breveFonte(FONTI.forfettario) });
    else if (e.irpef?.dichiarata) out.push({ tono: 'info', titolo: `IRPEF dalla tua dichiarazione: ${euroTondi(L, e.irpef.netta)}.`, testo: 'Lo strumento la divide tra le funzioni della spesa pubblica.', fonte: breveFonte(FONTI.scaglioni) });
    else if (e.irpef) {
      const det = e.irpef.detrazioni.reduce((a, d) => a + d.euro, 0);
      out.push({ tono: 'info', titolo: `IRPEF ${e.anno} stimata: circa ${euroTondi(L, e.irpef.netta)}.`, testo: `Imposta lorda ${euroTondi(L, e.irpef.lorda)}${det ? `, meno ${euroTondi(L, det)} di detrazioni` : ''}, su ${L.euro(e.reddito)} di reddito imponibile da ${TIPI[e.tipo]}.${e.bonus ? ` In più, in busta paga, ${euroTondi(L, e.bonus)} tra somma esente e trattamento integrativo.` : ''}`, fonte: breveFonte(FONTI.scaglioni) });
    }
    if (comune && (e.regionale?.euro || e.comunale?.euro)) {
      out.push({ tono: 'info', titolo: `Addizionali: ${e.regionale?.euro != null ? `regionale ${euroTondi(L, e.regionale.euro)}` : ''}${e.regionale?.euro != null && e.comunale?.euro != null ? ', ' : ''}${e.comunale?.euro != null ? `comunale ${euroTondi(L, e.comunale.euro)} a ${comune.nome}` : ''}.`, testo: [...(e.regionale?.note || []), ...(e.comunale?.note || [])].filter((n) => !/^Non calcolat/.test(n)).slice(0, 2).join(' ') || 'Calcolate con le aliquote pubblicate dalla Regione e dal Comune.', fonte: `${breveFonte(FONTI.regionale)}; ${breveFonte(FONTI.comunale)}` });
    }
    const f = e.funzioni?.[0];
    if (f) out.push({ tono: 'info', titolo: `Su 100 euro di spesa pubblica, ${String(f.su100).replace('.', ',')} vanno a ${f.nome.toLowerCase()}: delle tue tasse, circa ${L.euro(f.euro)}.`, testo: `Dati ${e.anno_spesa}. ${f.dentro}.`, fonte: breveFonte(FONTI.cofog) });
    return out.slice(0, 3);
  },

  esempi: [
    ['sono dipendente, guadagno 28.000 euro lordi l\'anno e abito a Bari: dove finiscono le mie tasse?', { tipo: 'dipendente', reddito: 28000, modo: 'stima', istat: '072006' }],
    ['quanta irpef pago con una pensione di 15000 euro?', { tipo: 'pensionato', reddito: 15000 }],
    ['ho la partita iva nel forfettario, reddito 30 mila euro', { tipo: 'autonomo', forfettario: '15', reddito: 30000 }],
    ['nella certificazione unica ho ritenute irpef 3.465 euro, addizionale regionale 484,40 euro e addizionale comunale 252 euro', { modo: 'dichiarazione', irpef: 3465, add_reg: 484.4, add_com: 252 }],
    ['dove vanno le mie tasse? vivo a Milano', { istat: '015146' }],
    ['quanto pago di addizionale comunale a Roma con 40000 euro di reddito da dipendente', { tipo: 'dipendente', reddito: 40000, istat: '058091' }],
    ['prendo 1.500 euro al mese netti, quante tasse pago?', {}],
    ['libero professionista in regime ordinario, imponibile 60.000 euro, residente a Torino', { tipo: 'autonomo', forfettario: '0', reddito: 60000, comune: 'Torino' }],
  ],
};
