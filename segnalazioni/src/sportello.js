// «Raccontalo al Polpo» per Segnalazioni urbane: dalla frase della persona alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.
// Il Comune passa nell'ancora (#istat=…, un codice pubblico): lo strumento lo cerca su IndicePA e lo sceglie.

const CATEGORIE = [
  ['buca', [' buca', ' buche', 'voragine', 'asfalto rotto', 'asfalto dissestato', 'strada dissestata', 'dissesto stradale', 'avvallamento']],
  ['marciapiede', ['marciapiede', 'marciapiedi']],
  ['lampione_spento', ['lampion', 'illuminazione pubblica', 'luce della strada', 'strada al buio', 'via al buio']],
  ['rifiuti_abbandonati', ['rifiuti abbandonat', 'discarica abusiva', 'abbandonato dei rifiuti', 'abbandonano rifiuti', 'sacchi abbandonat', 'materasso abbandonat', 'calcinacci', 'immondizia per terra', 'spazzatura per terra', 'mini discarica']],
  ['cassonetti_pieni', ['cassonett', 'bidoni pieni', 'campane del vetro']],
  ['veicolo_abbandonato', ['auto abbandonata', 'macchina abbandonata', 'veicolo abbandonato', 'carcassa di auto', 'motorino abbandonato', 'scooter abbandonato']],
  ['alberi_verde', ['albero pericolante', 'albero caduto', 'albero che sta per cadere', 'ramo caduto', 'rami caduti', 'rami pericolant', 'erba alta', 'verde incolto', 'aiuole', 'giardinetti']],
  ['barriere_architettoniche', ['barriere architettoniche', 'barriera architettonica', 'sedia a rotelle', 'carrozzina', 'scivolo', 'scivoli']],
  ['segnaletica', ['segnaletica', 'cartello stradale', 'cartello abbattuto', 'cartello divelto', 'strisce pedonali', 'semaforo rotto', 'semaforo spento', 'semaforo guasto', 'stop divelto']],
  ['perdita_acqua', ['perdita d\'acqua', 'perde acqua', 'tubo rotto', 'tombino', 'fogna', 'fognatura', 'allagat', 'acqua che esce']],
  ['scarichi_odori', ['scarich', 'puzza', 'cattivo odore', 'cattivi odori', 'miasm', 'fumo nero', 'sversament', 'inquinament']],
  ['amianto', ['amianto', 'eternit']],
  ['rumore', ['rumore', 'rumori', 'schiamazz', 'musica alta', 'inquinamento acustico']],
  ['edificio_pubblico_degrado', ['edificio pubblico', 'scuola cade a pezzi', 'calcinacci dalla scuola', 'crepe nella scuola', 'palestra comunale', 'edificio comunale']],
  ['animali', ['randag', 'animale morto', 'animali morti', 'carcassa di', 'cane ferito', 'gatto ferito', 'animale ferito', 'cinghiali']],
];
const NOMI = { buca: 'buca o dissesto', marciapiede: 'marciapiede rotto', lampione_spento: 'lampione spento', rifiuti_abbandonati: 'rifiuti abbandonati', cassonetti_pieni: 'cassonetti pieni o rotti', veicolo_abbandonato: 'veicolo abbandonato', alberi_verde: 'alberi o verde', barriere_architettoniche: 'barriere architettoniche', segnaletica: 'segnaletica', perdita_acqua: 'perdita d\'acqua o fogna', scarichi_odori: 'scarichi o cattivi odori', amianto: 'amianto', rumore: 'rumore', edificio_pubblico_degrado: 'edificio pubblico in degrado', animali: 'animali' };
const STRADALI = ['buca', 'marciapiede', 'lampione_spento', 'segnaletica', 'alberi_verde', 'animali'];
const STRADE = { urbana: 'nel centro abitato', comunale: 'strada comunale', provinciale: 'strada provinciale', statale: 'strada statale', regionale: 'strada regionale', autostrada: 'autostrada' };

export default {
  strumento: 'segnalazioni',
  nome: 'Segnalazioni urbane',
  chiave: 'segnalazioni-v1',
  ancora: (r) => (r.istat ? `istat=${r.istat}` : ''),
  parole: [' buca', ' buche', 'voragine', 'marciapiede', 'lampion', 'illuminazione pubblica', 'strada al buio', 'rifiuti abbandonat', 'discarica abusiva', 'calcinacci', 'cassonett', 'auto abbandonata', 'macchina abbandonata', 'veicolo abbandonato', 'albero pericolante', 'albero caduto', 'ramo caduto', 'rami caduti', 'erba alta', 'barriere architettoniche', 'segnaletica', 'cartello stradale', 'semaforo rotto', 'semaforo spento', 'semaforo guasto', 'tombino', 'fogna', 'perdita d\'acqua', 'tubo rotto', 'puzza', 'cattivo odore', 'cattivi odori', 'amianto', 'eternit', 'schiamazz', 'randag', 'animale morto', 'carcassa', 'degrado', 'segnalare al comune', 'segnalazione al comune', 'fare una segnalazione', 'asfalto'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const categoria = L.opzione(x, CATEGORIE);
    if (categoria) { r.categoria = categoria; g.push({ etichetta: 'Problema', valore: NOMI[categoria], campi: ['categoria'] }); }

    const pericolo = L.siNo(x, ['pericol', 'qualcuno si fa male', 'si e fatto male', 'si sono fatti male', 'cadut', 'cavi scoperti', 'fili scoperti', 'voragine', 'sta per cadere', 'brucia', 'incendio', 'rischio'], ['nessun pericolo', 'non e pericolos', 'non c\'e pericolo', 'niente di pericoloso']);
    if (pericolo !== null) { r.pericolo = pericolo; g.push({ etichetta: 'Pericolo', valore: pericolo ? 'sì, subito' : 'no', campi: ['pericolo'] }); }

    // la segnalazione già fatta: data di invio e cosa è successo dopo
    const giaFatta = L.ce(x, 'ho gia segnalato', 'ho segnalato', 'ho gia scritto', 'ho scritto al comune', 'ho mandato una segnalazione', 'ho fatto una segnalazione', 'ho fatto la segnalazione', 'ho mandato la pec', 'segnalato al comune');
    for (const d of L.date(x, { oggi: c.oggi })) {
      if (giaFatta && !r.data_invio && L.vicino(x, d.i, ['segnalat', 'scritto', 'mandat', 'pec', 'segnalazione'], 40, 0)) r.data_invio = d.iso;
      else if (!r.dal) r.dal = d.iso;
    }
    // «c'è da tre settimane»
    const da = x.match(/ (?:c'e |e li |da) (?:almeno |piu di |quasi )?(\d+|un|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci) (giorn[oi]|settiman[ae]|mes[ei]|ann[oi])(?= )/);
    if (!r.dal && da) {
      const n = L.numero(da[1]), u = da[2][0];
      r.dal = L.iso(u === 'g' ? L.piuGiorni(c.oggi, -n) : u === 's' ? L.piuGiorni(c.oggi, -7 * n) : L.piuMesi(c.oggi, u === 'm' ? -n : -12 * n));
    }
    if (r.dal) g.push({ etichetta: 'Da quando', valore: L.breve(r.dal), campi: ['dal'] });
    if (r.data_invio) g.push({ etichetta: 'Segnalata il', valore: L.breve(r.data_invio), campi: ['data_invio'] });
    if (r.data_invio) {
      const risposta = L.opzione(x, [
        ['risolto', ['hanno risolto', 'hanno sistemato', 'hanno riparato', 'e stato risolto', 'risolto']],
        ['inoltrata', ['non e di loro competenza', 'non e competenza', 'non e compito loro', 'non tocca a loro']],
        ['presa', ['mi hanno risposto ma', 'hanno risposto ma', 'presa in carico', 'ma non hanno fatto niente', 'ma non e cambiato niente']],
        ['nessuna', ['nessuno ha risposto', 'nessuna risposta', 'non hanno risposto', 'non mi hanno risposto', 'non rispondono', 'non e successo niente', 'non hanno fatto niente', 'tutto come prima', 'ancora li']],
      ]);
      if (risposta) { r.risposta = risposta; g.push({ etichetta: 'Dopo', valore: { risolto: 'risolto', inoltrata: 'dicono che non è loro', presa: 'risposta, ma niente di fatto', nessuna: 'nessuna risposta' }[risposta], campi: ['risposta'] }); }
    }

    const foto = L.conta(x, 'foto') || (L.ce(x, 'ho fatto una foto', 'ho la foto', 'con la foto', 'ho fotografato') ? 1 : null);
    if (foto) { r.foto = foto; g.push({ etichetta: 'Foto', valore: String(foto), campi: ['foto'] }); }

    const via = L.via(x);
    if (via) { r.luogo = via; g.push({ etichetta: 'Dove', valore: via, campi: ['luogo'] }); }

    if (STRADALI.includes(categoria)) {
      const strada = L.opzione(x, [
        ['statale', ['strada statale', ' ss ', 'anas']], ['provinciale', ['strada provinciale', 'provinciale', ' sp ']], ['regionale', ['strada regionale', ' sr ']],
        ['autostrada', ['autostrada', 'tangenziale']], ['comunale', ['strada comunale', 'strada di campagna', 'strada vicinale']],
        ['urbana', ['sotto casa', 'davanti casa', 'davanti a casa', 'in centro', 'centro abitato', 'in paese', 'in citta', 'nel quartiere', 'in via ', 'in piazza', 'in corso ', 'in viale ']],
      ]);
      if (strada) { r.strada = strada; g.push({ etichetta: 'Strada', valore: STRADE[strada], campi: ['strada'] }); }
    }
    if (categoria === 'edificio_pubblico_degrado') {
      const sup = L.siNo(x, ['liceo', 'istituto tecnico', 'itis', 'istituto professionale', 'scuola superiore', 'superiori'], ['elementar', 'scuola media', 'scuole medie', 'asilo', 'materna', 'primaria']);
      if (sup !== null) { r.scuola_superiore = sup; g.push({ etichetta: 'Scuola superiore', valore: sup ? 'sì' : 'no', campi: ['scuola_superiore'] }); }
    }

    const cm = c.comuni[0];
    if (cm) { Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }); g.push({ etichetta: 'Comune', valore: `${cm.nome} (${cm.sigla})`, campi: ['istat', 'comune', 'sigla'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const cosa = r.categoria ? `Da segnalare: ${NOMI[r.categoria]}` : 'Un problema da segnalare';
    return `${cosa}${r.luogo ? `, ${r.luogo}` : ''}${r.comune ? ` a ${r.comune}` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'categoria', testo: 'Di che problema si tratta?', scelte: [['buca', 'Buca o strada dissestata'], ['marciapiede', 'Marciapiede rotto'], ['lampione_spento', 'Lampione spento'], ['rifiuti_abbandonati', 'Rifiuti abbandonati'], ['alberi_verde', 'Alberi o verde'], ['segnaletica', 'Segnaletica o semaforo'], ['perdita_acqua', 'Perdita d\'acqua o fogna']] },
    { id: 'istat', tipo: 'comune', testo: 'In quale Comune si trova?', imposta: (r, cm) => Object.assign(r, { istat: cm.istat, comune: cm.nome, sigla: cm.sigla }) },
    { id: 'pericolo' },
    { id: 'strada', quando: (r) => STRADALI.includes(r.categoria) },
  ],

  async scoperte(r, L, c) {
    if (!r.categoria) return [];
    const { valuta } = await import('./regole.js');
    const ente = r.comune ? { nome: `Comune di ${r.comune}`, cat: 'L6', comune: r.comune, prov: r.sigla } : null;
    const v = valuta({ ...r, ente }, { oggi: c.oggi });
    const out = [];
    const norma = (re) => (v.fonti.find((f) => re.test(f.titolo)) || v.norme[0] || v.fonti[0])?.titolo || '';
    if (r.pericolo === true) out.push({ tono: 'forse', titolo: 'C\'è un pericolo: prima chiama il 112, poi scrivi.', testo: v.categoria.urgenza || '', fonte: 'Numero unico di emergenza 112' });
    const principale = v.destinatari.find((d) => d.ruolo === 'principale');
    if (principale) out.push({ tono: 'si', titolo: `Di solito deve intervenire: ${principale.nome}.`, testo: `${principale.perche}${principale.dove && !/^http/.test(principale.dove) ? ` ${principale.dove.replace(/Scegli il Comune qui sopra[^.]*\./, '').trim()}` : ''}`.trim(), fonte: norma(/codice della strada|art\. 14|56\/2014|152\/2006|447\/1995|257\/1992|281\/1991|41\/1986|23\/1996/i) });
    const sollecito = v.scadenze.find((s) => !s.scaduta);
    if (r.data_invio && r.risposta !== 'risolto' && v.documento?.tipo === 'sollecito') out.push({ tono: 'forse', titolo: 'È passato più di un mese: puoi mandare il sollecito.', testo: 'Lo strumento lo prepara. Puoi anche chiedere gli atti, cioè lo stato della pratica e gli interventi programmati.', fonte: 'L. 241/1990, art. 18-bis' });
    else if (sollecito) out.push({ tono: 'info', titolo: `Se non cambia niente, sollecita dal ${L.lungo(sollecito.data)}.`, testo: sollecito.testo, fonte: 'Promemoria, non un termine di legge' });
    else out.push({ tono: 'info', titolo: 'Hai diritto a una ricevuta con il numero di protocollo.', testo: 'Ogni segnalazione o istanza va protocollata: se la ricevuta non arriva, chiedila.', fonte: 'L. 241/1990, art. 18-bis' });
    return out.slice(0, 3);
  },

  esempi: [
    ['c\'e una buca enorme in via Garibaldi a Lecce, due scooter sono gia caduti', { categoria: 'buca', luogo: 'Via Garibaldi', istat: '075035', pericolo: true }],
    ['il lampione sotto casa e spento da tre settimane', { categoria: 'lampione_spento', strada: 'urbana', dal: '2026-11-15' }],
    ['rifiuti abbandonati e un materasso vicino al canale a Bari, ho fatto due foto', { categoria: 'rifiuti_abbandonati', foto: 2, comune: 'Bari' }],
    ['sulla strada statale il cartello stradale della curva e abbattuto, e pericoloso', { categoria: 'segnaletica', strada: 'statale', pericolo: true }],
    ['tombino che perde acqua da giorni in piazza Duomo a Milano', { categoria: 'perdita_acqua', luogo: 'Piazza Duomo', comune: 'Milano' }],
    ['ho gia segnalato il 2 ottobre una macchina abbandonata ma nessuno ha risposto', { categoria: 'veicolo_abbandonato', data_invio: 'AAAA-10-02', risposta: 'nessuna' }],
    ['tettoia in eternit rotta nel cortile di fianco, ho paura dell amianto', { categoria: 'amianto' }],
    ['il marciapiede e tutto rotto, mia madre in carrozzina non passa, Torino', { categoria: 'marciapiede', comune: 'Torino' }],
    ['ci sono cani randagi vicino alla scuola a Palermo', { categoria: 'animali', comune: 'Palermo' }],
    ['voglio fare una segnalazione al comune per il degrado del parco', {}],
  ],
};
