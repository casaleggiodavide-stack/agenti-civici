// «Raccontalo al Polpo» per Lavori in casa: quanto detrai: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

// I lavori e come la gente li nomina (l'ordine conta: «pannelli solari per l'acqua» prima di «pannelli solari»).
const LAVORI = [
  ['solare_termico', ['solare termico', 'pannelli solari per l\'acqua', 'pannelli per l\'acqua calda']],
  ['pompa_calore', ['pompa di calore', 'pompe di calore', 'climatizzator', 'condizionator']],
  ['caldaia', ['caldaia']],
  ['infissi', ['infissi', 'finestre', 'serramenti']],
  ['cappotto', ['cappotto', 'isolamento', 'coibent']],
  ['schermature', ['tende da sole', 'schermature', 'persiane', 'tapparelle']],
  ['fotovoltaico', ['fotovoltaic', 'pannelli solari', 'accumulo', 'batteria']],
  ['sismico', ['sismabonus', 'antisismic', 'sismico']],
  ['barriere', ['barriere architettoniche', 'montascale', 'servoscala', 'ascensore', 'rampa']],
  ['mobili', ['mobili', 'cucina nuova', 'arredament', 'elettrodomestic', 'lavatrice', 'frigorifero', 'lavastoviglie', 'divano']],
  ['verde', ['giardino', 'terrazzo verde', 'siepe', 'irrigazione']],
  ['manutenzione_ordinaria', ['tinteggiatura', 'imbiancare', 'pittura delle scale']],
  ['ristrutturazione', ['ristruttur', 'rifare il bagno', 'rifaccio il bagno', 'bagno nuovo', 'impianto elettrico', 'impianti', 'pavimenti', 'porta blindata', 'rifare il tetto', 'manutenzione straordinaria', 'lavori in casa', 'lavori di casa']],
];
const NOMI = { ristrutturazione: 'ristrutturazione', manutenzione_ordinaria: 'manutenzione ordinaria', caldaia: 'caldaia', pompa_calore: 'pompa di calore', infissi: 'finestre e infissi', cappotto: 'cappotto', solare_termico: 'solare termico', schermature: 'tende e schermature', fotovoltaico: 'fotovoltaico', sismico: 'antisismica', barriere: 'barriere architettoniche', mobili: 'mobili ed elettrodomestici', verde: 'giardino e verde' };
const breveNorma = (t) => String(t || '').split(':')[0].replace(/ \(testo dato.*$/, '');

export default {
  strumento: 'lavori-casa',
  nome: 'Lavori in casa: quanto detrai',
  chiave: 'lavori-casa-v1',
  parole: ['bonus ristrutturazione', 'ristrutturazion', 'ristrutturare', 'detrazione', 'detrarre', 'detragg', 'detraibil', 'ecobonus', 'bonus mobili', 'sismabonus', 'superbonus', 'bonus casa', 'caldaia', 'infissi', 'cappotto', 'pompa di calore', 'fotovoltaic', 'pannelli solari', 'bonifico parlante', ' enea', 'lavori in casa', 'rifare il bagno', 'tende da sole', 'manutenzione straordinaria'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };
    const annoOggi = +c.oggi.slice(0, 4);

    const a = x.match(/ (?:nel|pago nel|pagati nel|pagato nel|entro il|anno) (2025|2026|2027)(?= )/);
    const anno = a ? a[1] : L.ce(x, 'quest\'anno', 'entro fine anno', 'entro dicembre') ? String(annoOggi) : L.ce(x, 'l\'anno prossimo', 'il prossimo anno') ? String(annoOggi + 1) : null;
    metti('anno', ['2025', '2026', '2027'].includes(anno) ? anno : undefined, 'Pagamento nel', anno);

    const imm = L.ce(x, 'seconda casa', 'casa al mare', 'casa in montagna', 'casa che affitto', 'appartamento che affitto', 'casa vuota', 'casa affittata') ? 'altro'
      : L.ce(x, 'prima casa', 'abitazione principale', 'casa dove abito', 'casa dove vivo', 'casa in cui vivo', 'casa in cui abito', 'dove abito', 'dove vivo', 'casa mia') ? 'principale' : null;
    metti('immobile', imm, 'Casa', { altro: 'un\'altra casa', principale: 'dove abiti' }[imm]);
    const tit = L.ce(x, 'sono in affitto', 'inquilin', 'in comodato', 'casa in affitto dove') ? 'inquilino'
      : L.ce(x, 'proprietari', 'di proprieta', 'casa mia', 'usufrutt') ? 'proprietario'
      : L.ce(x, 'casa dei miei', 'casa di mia madre', 'casa di mio padre', 'casa dei miei genitori') ? 'familiare' : null;
    metti('titolo', tit, 'Chi paga', { inquilino: 'l\'inquilino', proprietario: 'il proprietario', familiare: 'un familiare convivente' }[tit]);
    if (L.ce(x, 'condomin', 'parti comuni')) metti('condominio', true, 'Condominio', 'parti comuni');
    const bon = L.siNo(x, ['bonifico parlante', 'bonifico per le detrazioni', 'bonifico per i bonus'], ['in contanti', 'contanti', 'con assegno', 'pagato in nero']);
    metti('bonifico', bon ?? undefined, 'Bonifico parlante', bon ? 'sì' : 'no');

    // i lavori nominati, con tutte le posizioni nel testo (una parola già presa da un altro lavoro non conta)
    const citati = [];
    const prese = [];
    for (const [tipo, parole] of LAVORI) {
      const pos = [];
      for (const p of parole) for (let i = x.indexOf(p); i >= 0; i = x.indexOf(p, i + 1)) if (!prese.some(([a, b]) => a <= i && i < b)) { pos.push(i); prese.push([i, i + p.length]); }
      if (pos.length) citati.push({ tipo, pos });
    }
    citati.sort((p, q) => Math.min(...p.pos) - Math.min(...q.pos));
    // gli importi: il reddito a parte, gli altri al lavoro nominato più vicino (meglio se nominato prima dell'importo)
    const distanza = (k, i) => Math.min(...k.pos.map((p) => (p <= i ? i - p : 2 * (p - i))));
    for (const s of L.soldi(x)) {
      if (L.vicino(x, s.i, ['reddito', 'guadagno', 'guadagnamo', 'dichiaro'], 30, 0)) { if (r.reddito === undefined) metti('reddito', s.euro, 'Reddito', L.euro(s.euro)); continue; }
      const k = citati.filter((k) => r[k.tipo] === undefined).sort((p, q) => distanza(p, s.i) - distanza(q, s.i))[0];
      if (k) metti(k.tipo, s.euro, NOMI[k.tipo].replace(/^./, (y) => y.toUpperCase()), L.euro(s.euro));
    }
    const senza = citati.filter((k) => r[k.tipo] === undefined).map((k) => k.tipo);
    if (senza.length) { r.lavori_citati = senza; g.push({ etichetta: 'Lavori', valore: senza.map((t) => NOMI[t]).join(', '), campi: ['lavori_citati'] }); }

    if (citati.some((k) => k.tipo === 'caldaia')) {
      const ct = L.opzione(x, [['ibrido', ['ibrid']], ['biomassa', ['pellet', 'legna', 'biomassa']], ['fossile', ['condensazione', ' a gas', 'metano', 'gasolio', 'gpl']]]);
      metti('caldaia_tipo', ct, 'Tipo di caldaia', { ibrido: 'sistema ibrido', biomassa: 'a biomassa', fossile: 'a gas o gasolio' }[ct]);
    }
    const d = L.date(x, { oggi: c.oggi, futuro: true }).find((y) => L.vicino(x, y.i, ['fine lavori', 'finiti', 'finito', 'finiscono', 'finiranno', 'terminati', 'conclusi'], 40, 5));
    metti('fine_lavori', d?.iso, 'Fine lavori', d && L.breve(d.iso));
    return { risposte: r, gettoni: g };
  },

  riassunto(r, L) {
    const tipi = Object.keys(NOMI).filter((t) => Number(r[t]) > 0 || r.lavori_citati?.includes(t));
    const cosa = tipi.length ? tipi.map((t) => NOMI[t]).join(', ') : 'lavori in casa';
    const spesa = tipi.reduce((t, k) => t + (Number(r[k]) || 0), 0);
    return `Lavori: ${cosa}${spesa ? `, ${L.euro(spesa)} di spesa` : ''}${r.anno ? `, pagati nel ${r.anno}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'anno', testo: 'In che anno paghi i lavori? Conta la data del bonifico.' },
    { id: 'immobile' },
    { id: 'titolo' },
  ],

  async scoperte(r, L, c) {
    const [{ calcolaDetrazione, FONTI }, { daRisposte }] = await Promise.all([import('./regole.js'), import('./domande.js')]);
    const annoOggi = +c.oggi.slice(0, 4);
    const anno = r.anno || String(annoOggi);
    const se = (t) => (r.anno ? t : `Se paghi nel ${anno}, ${t.charAt(0).toLowerCase()}${t.slice(1)}`);
    const frase = (t) => String(t || '').split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0];
    const calcola = (extra = {}) => { const { lavori, opz } = daRisposte({ ...r, ...extra, anno }); return calcolaDetrazione(lavori, { ...opz, oggi: c.oggi }); };
    const out = [];
    const conSpesa = Object.keys(NOMI).filter((t) => Number(r[t]) > 0);
    if (conSpesa.length) {
      const e = calcola();
      const v = e.verdetto;
      const norma = breveNorma(e.voci[0]?.norma?.titolo);
      if (e.voci.some((x) => x.stato === 'dato') && (!r.immobile || !r.titolo)) {
        // casa e chi paga non si sanno ancora: il motore fa il conto per il caso migliore e per un'altra casa
        const alta = calcola({ immobile: r.immobile || 'principale', titolo: r.titolo || 'proprietario' }).totale?.detrazione;
        const bassa = calcola({ immobile: r.immobile || 'altro', titolo: r.titolo || 'inquilino' }).totale?.detrazione;
        if (alta) out.push({ tono: 'info', titolo: se(alta === bassa ? `Detrai fino a ${L.euro(alta)} in 10 anni.` : `Detrai da ${L.euro(bassa)} a ${L.euro(alta)} in 10 anni.`), testo: alta === bassa ? 'Se rispetti i requisiti, a partire dal bonifico parlante.' : 'Il massimo vale per il proprietario della casa dove abita, con il bonifico parlante.', fonte: norma });
      } else if (v && v.tono !== 'neutro') out.push({ tono: v.tono === 'si' ? 'si' : 'forse', titolo: se(`${v.titolo}.`), testo: frase(v.testo), fonte: norma });
      for (const voce of e.voci.filter((x) => x.stato === 'no').slice(0, 1)) out.push({ tono: 'forse', titolo: se(`${voce.etichetta}: niente detrazione.`), testo: frase(voce.motivo), fonte: breveNorma(voce.norma?.titolo) });
      const fonteScadenza = (t) => breveNorma((/ENEA/.test(t) ? FONTI.dm_requisiti : /730/.test(t) ? FONTI.dichiarazione : null)?.titolo) || norma;
      const prossime = (e.scadenze || []).filter((s) => !s.scaduta).sort((p, q) => p.data.localeCompare(q.data));
      for (const s of prossime) { if (out.length >= 3) break; out.push({ tono: /ENEA|pagare/.test(s.titolo) ? 'forse' : 'info', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: s.giorniMancanti <= 365 ? `Mancano ${s.giorniMancanti} giorni.` : '', fonte: fonteScadenza(s.titolo) }); }
      return out.slice(0, 3);
    }
    // lavori nominati senza importo: l'aliquota non dipende dalla spesa, la calcola il motore su una spesa di prova
    for (const tipo of (r.lavori_citati || []).slice(0, 2)) {
      const prova = (extra) => calcola({ ...extra, [tipo]: 10000 }).voci.find((v) => v.tipo === tipo);
      const v = prova({});
      if (!v) continue;
      const nome = NOMI[tipo].replace(/^./, (y) => y.toUpperCase());
      if (v.stato === 'no') out.push({ tono: 'forse', titolo: se(`${nome}: niente detrazione.`), testo: frase(v.motivo), fonte: breveNorma(v.norma?.titolo) });
      else if (v.aliquota) out.push({ tono: 'si', titolo: se(`${nome}: detrai il ${v.aliquota}% della spesa in 10 anni.`), testo: '', fonte: breveNorma(v.norma?.titolo) });
      else {
        const alta = prova({ immobile: r.immobile || 'principale', titolo: r.titolo || 'proprietario' }), bassa = prova({ immobile: r.immobile || 'altro', titolo: r.titolo || 'inquilino' });
        if (alta?.aliquota && alta.aliquota === bassa?.aliquota) out.push({ tono: 'si', titolo: se(`${nome}: detrai il ${alta.aliquota}% della spesa in 10 anni.`), testo: '', fonte: breveNorma(alta.norma?.titolo) });
        else if (alta?.aliquota && bassa?.aliquota) out.push({ tono: 'info', titolo: se(`${nome}: dal ${bassa.aliquota}% al ${alta.aliquota}% della spesa, in 10 anni.`), testo: `Il ${alta.aliquota}% vale per il proprietario della casa dove abita.`, fonte: breveNorma(alta.norma?.titolo) });
      }
    }
    // la scadenza per pagare con le regole di quest'anno, dal motore
    const primo = r.lavori_citati?.[0];
    const fine = primo && out.length < 3 && out.some((x) => x.tono !== 'forse') ? calcola({ [primo]: 10000 }).scadenze?.find((x) => /pagare con le regole/.test(x.titolo) && !x.scaduta) : null;
    if (fine) out.push({ tono: 'forse', titolo: `${fine.titolo}: ${L.lungo(fine.data)}.`, testo: frase(fine.testo), fonte: breveNorma(FONTI.dl63_16?.titolo) });
    return out.slice(0, 3);
  },

  esempi: [
    ['devo rifare il bagno nella casa dove abito, sono il proprietario, spendo 20.000 euro nel 2026', { ristrutturazione: 20000, immobile: 'principale', titolo: 'proprietario', anno: '2026' }],
    ['cambio la caldaia a condensazione, posso avere una detrazione?', { lavori_citati: ['caldaia'], caldaia_tipo: 'fossile' }],
    ['voglio mettere il fotovoltaico con batteria sulla seconda casa, costa 12 mila euro', { fotovoltaico: 12000, immobile: 'altro' }],
    ['bonus mobili: ho comprato una cucina nuova da 6.000 euro dopo la ristrutturazione', { mobili: 6000 }],
    ['sono in affitto e vorrei cambiare gli infissi, quanto detraggo?', { titolo: 'inquilino', lavori_citati: ['infissi'] }],
    ['pompa di calore da 8.000 euro, lavori finiti il 30 novembre, quando devo mandare la comunicazione all\'enea?', { pompa_calore: 8000, fine_lavori: 'AAAA-11-30' }],
    ['il condominio rifa il cappotto, la mia quota e 15.000 euro: quanto detraggo se pago l\'anno prossimo?', { condominio: true, cappotto: 15000, anno: '2027' }],
    ['ecobonus per le finestre nuove 7.000 euro e la caldaia ibrida 9.000 euro', { infissi: 7000, caldaia: 9000, caldaia_tipo: 'ibrido' }],
    ['ho un reddito di 90.000 euro, quanto posso detrarre per la ristrutturazione da 50.000 euro?', { reddito: 90000, ristrutturazione: 50000 }],
  ],
};
