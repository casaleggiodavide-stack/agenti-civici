// «Raccontalo al Polpo» per Colf, badanti e baby sitter: dalla frase di chi assume alle risposte del questionario.
// Contratto comune: sportello/LEGGIMI.md. Nessun import statico: le regole si caricano solo per le scoperte.

const LIVELLI = { A: 'A (solo pulizie)', AS: 'A super (compagnia)', B: 'B (colf)', BS: 'B super (baby sitter o assistenza a persona autosufficiente)', C: 'C (cuoco)', CS: 'C super (badante di persona non autosufficiente)', D: 'D (governante)', DS: 'D super (badante formata)' };
const CONV = { convivente: 'vive in casa', convivente_ridotto: 'vive in casa, fino a 30 ore', non_convivente: 'a ore' };
const PAROLA_NUMERO = 'un|una|uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta';
const frase = (t) => String(t || '').split(/(?<=[.!?]) (?=[A-ZÀ-Ý])/)[0];

export default {
  strumento: 'colf-badanti',
  nome: 'Colf, badanti e baby sitter',
  chiave: 'colf-badanti-v1',
  parole: [' colf', 'badante', 'badanti', 'baby sitter', 'babysitter', 'baby-sitter', ' tata ', 'lavoro domestico', 'lavoratore domestico', 'lavoratrice domestica', 'collaboratrice domestica', 'collaboratore domestico', 'collaboratrice familiare', 'assistente familiare', 'donna delle pulizie', 'donna di servizio', 'signora delle pulizie', 'signora che fa le pulizie', 'cassa colf', 'cassacolf', 'contratto domestico', 'vitto e alloggio', 'lettera di assunzione', 'assumere una', 'assumere la', 'assumerla', 'metterla in regola', 'mettere in regola la', 'regolarizzare la', 'contributi inps della', 'contributi della', 'quanto mi costa', 'quanto costa una', 'quanto costa assumere', 'convivente', 'ore a settimana', 'ore alla settimana'],

  leggi(x, L, c) {
    const r = {}, g = [];
    const metti = (id, v, etichetta, valore) => { if (v === undefined || v === null || v === '') return; r[id] = v; g.push({ etichetta, valore, campi: [id] }); };

    // convivenza: prima i «non», poi la convivenza
    const conv = L.opzione(x, [
      ['non_convivente', ['non convivente', 'non vive', 'non dorme', 'a ore', 'ad ore', 'qualche ora', 'ore a settimana', 'ore alla settimana', 'ore al giorno', 'mattine', 'pomeriggi', 'la mattina', 'il pomeriggio']],
      ['convivente', ['convivente', 'vive in casa', 'vive con', 'vivra con', 'dorme da', 'dorme a casa', 'giorno e notte', '24 ore su 24', ' h24', 'fissa in casa', 'a tempo pieno in casa']],
    ]);
    const ore = (() => {
      const n = `(\\d+(?:,\\d)?|${PAROLA_NUMERO})`;
      const sett = x.match(new RegExp(` ${n} ore (?:a|alla|per) settimana`)) || x.match(new RegExp(` ${n} ore settimanali`));
      if (sett) return L.numero(sett[1]);
      const gg = x.match(new RegExp(` ${n} ore al giorno`));
      if (!gg) return null;
      const giorni = x.match(new RegExp(` (\\d|${PAROLA_NUMERO}) (?:giorni|volte) (?:a|alla|la) settimana`));
      const quanti = giorni ? L.numero(giorni[1]) : L.ce(x, 'dal lunedi al venerdi') ? 5 : L.ce(x, 'dal lunedi al sabato') ? 6 : null;
      return quanti ? L.numero(gg[1]) * quanti : null;
    })();
    const convivenza = conv === 'convivente' && ore !== null && ore <= 30 && L.ce(x, 'fino a 30', 'ridott') ? 'convivente_ridotto' : conv;
    metti('convivenza', convivenza, 'Convivenza', CONV[convivenza]);
    metti('ore_settimana', ore, 'Ore a settimana', ore);

    // il livello dalla mansione
    const badante = L.ce(x, 'badante', 'badanti', 'assistente familiare', 'assistenza a', 'assiste ');
    const nonAuto = L.siNo(x, ['non autosufficient', 'non e autosufficient', 'allettat', 'alzheimer', 'demenza', 'non cammina', 'in carrozzina', 'non si alza', 'accompagnamento'], ['e autosufficient', 'ancora autosufficient']);
    const formata = L.ce(x, ' oss ', 'diplomata', 'diplomato', 'formata', 'qualificata', 'corso di 500', 'operatrice socio sanitaria', 'operatore socio sanitario');
    let livello = L.opzione(x, [
      ['BS', ['baby sitter', 'babysitter', 'baby-sitter', ' tata ']],
      ['C', ['cuoco', 'cuoca']],
      ['D', ['governante', 'maggiordomo']],
      ['AS', ['solo compagnia', 'per compagnia', 'fare compagnia']],
      ['A', ['solo pulizie', 'solo le pulizie', 'solo per le pulizie', 'pulizie e basta']],
      ['B', [' colf', 'collaboratrice', 'collaboratore domestico', 'donna delle pulizie', 'donna di servizio', 'signora delle pulizie', 'signora che fa le pulizie', 'lavoratrice domestica', 'pulizie', 'stirare']],
    ]);
    if (badante && !['BS', 'C', 'D', 'AS'].includes(livello)) livello = formata ? 'DS' : nonAuto === true ? 'CS' : nonAuto === false ? 'BS' : null;
    metti('livello', livello, 'Livello', LIVELLI[livello]);
    if (nonAuto !== null && badante) metti('non_autosufficiente', nonAuto, 'Persona assistita', nonAuto ? 'non autosufficiente' : 'autosufficiente');

    // la baby sitter: bambini sotto i 6 anni
    if (livello === 'BS' && L.ce(x, 'bambin', 'figli', 'neonat', 'piccol', 'bimb')) {
      const m = x.match(/ (?:di|ha|hanno|da) (\d{1,2}) (?:anni|anno)/) || x.match(/ (\d{1,2}) anni/);
      const piccolo = L.ce(x, 'neonat', 'mesi', 'asilo nido', 'materna') ? true : m ? Number(m[1]) < 6 : null;
      metti('bambini_6', piccolo, 'Bambini sotto i 6 anni', piccolo ? 'sì' : 'no');
    }

    // la persona assistita anziana (solo età da anziano, mai quella dei bambini)
    const p = L.parente(x);
    const eta = L.eta(x);
    if (eta !== null && livello !== 'BS' && (eta >= 60 || ['padre', 'madre', 'nonno', 'suocero', 'zio'].includes(p?.id))) metti('eta_assistito', eta, 'Età della persona assistita', `${eta} anni`);
    if (r.eta_assistito >= 80) {
      const acc = L.siNo(x, ['accompagnamento'], ['senza accompagnamento', 'non ha l\'accompagnamento', 'niente accompagnamento']);
      metti('accompagnamento', acc === null ? undefined : acc, 'Indennità di accompagnamento', acc ? 'sì' : 'no');
    }

    // la paga, se detta con l'unità giusta
    for (const s of L.soldi(x)) {
      const dopo = x.slice(s.i, s.i + 30);
      const oraria = /l'ora|all'ora|orari|a ora|per ora/.test(dopo);
      const mese = /al mese|mensil/.test(dopo);
      if ((oraria && r.convivenza === 'non_convivente') || (mese && r.convivenza && r.convivenza !== 'non_convivente')) { metti('paga', s.euro, 'Paga', `${L.euro(s.euro)} ${oraria ? 'l\'ora' : 'al mese'}`); break; }
    }

    // contratto a termine
    if (L.ce(x, 'tempo determinato', 'a termine', 'sostituire', 'sostituzione', 'solo per l\'estate', 'per qualche mese')) {
      metti('tempo_determinato', true, 'Contratto', 'a termine');
      if (L.ce(x, 'sostituire', 'sostituzione', 'in maternita', 'in malattia')) metti('sostituzione', true, 'Sostituisce', 'un lavoratore assente');
    }

    // la data di inizio (anche futura)
    const date = L.date(x, { oggi: c.oggi, futuro: true });
    const d = date.find((d) => L.vicino(x, d.i, ['dal ', 'inizia', 'comincia', 'cominci', 'parte', 'assum', 'entra', 'lavora da', 'da noi da'], 30, 8));
    if (d) metti('data_inizio', d.iso, 'Inizio', L.breve(d.iso));
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const chi = { A: 'una colf per le pulizie', AS: 'una persona di compagnia', B: 'una colf', BS: 'una baby sitter o assistente', C: 'un cuoco', CS: 'una badante', D: 'una governante', DS: 'una badante formata' }[r.livello] || 'un lavoratore domestico';
    const come = r.convivenza === 'non_convivente' ? ' a ore' : r.convivenza ? ' che vive in casa' : '';
    return `Vuoi assumere ${chi}${come}${r.ore_settimana ? `, ${r.ore_settimana} ore a settimana` : ''}.`;
  },

  domande: () => import('./domande.js'),
  decisive: [
    { id: 'convivenza' },
    { id: 'livello', testo: 'Che lavoro farà?', scelte: [['B', 'Colf: pulizie, cucina, stiro'], ['CS', 'Badante di una persona non autosufficiente'], ['DS', 'Badante con diploma o corso di 500 ore'], ['BS', 'Baby sitter o assistenza a persona autosufficiente'], ['A', 'Solo pulizie'], ['AS', 'Solo compagnia'], ['C', 'Cuoco']] },
    { id: 'ore_settimana', testo: 'Quante ore a settimana?', segnaposto: 'es. 25' },
  ],

  async scoperte(r, L, c) {
    if (!r.livello || !r.convivenza) return [];
    const { calcolaCosto, FONTI } = await import('./regole.js');
    const e = calcolaCosto(r, { oggi: c.oggi });
    const R = FONTI.regole;
    const out = [];
    const v = e.verdetto;
    if (v) out.push({ tono: v.tono === 'no' ? 'forse' : 'info', titolo: `${v.titolo}.`, testo: frase(v.testo), fonte: e.contributi ? R.contributi.norma.titolo : R.minimi.norma.titolo });
    const s = e.scadenze.find((x) => !x.scaduta);
    if (s) out.push({ tono: /Comunicare/.test(s.titolo) ? 'forse' : 'info', titolo: `${s.titolo}: ${L.lungo(s.data)}.`, testo: s.giorniMancanti <= 365 ? `Mancano ${s.giorniMancanti} giorni.` : '', fonte: /Comunicare/.test(s.titolo) ? R.comunicazione.norma.titolo : R.scadenze_contributi.norma.titolo });
    const a = e.agevolazioni.find((x) => x.id === 'prestazione_universale' && x.esito !== 'no') || e.agevolazioni.find((x) => x.id === 'detrazione' && x.esito === 'si') || e.agevolazioni.find((x) => x.id === 'deduzione');
    if (a) out.push({ tono: a.esito === 'si' ? 'si' : a.esito === 'dato' ? 'info' : 'forse', titolo: `${a.titolo}.`, testo: frase(a.testo), fonte: a.fonte?.titolo || '' });
    return out.slice(0, 3);
  },

  esempi: [
    ['devo assumere una badante convivente per mia madre di 86 anni che ha l\'accompagnamento ed e allettata, quanto mi costa?', { convivenza: 'convivente', livello: 'CS', non_autosufficiente: true, eta_assistito: 86, accompagnamento: true }],
    ['vorrei mettere in regola la colf, viene 10 ore a settimana e le do 9 euro l\'ora', { convivenza: 'non_convivente', livello: 'B', ore_settimana: 10, paga: 9 }],
    ['cerco una baby sitter per mio figlio di 3 anni, 25 ore alla settimana, quanto costa con i contributi?', { livello: 'BS', bambini_6: true, ore_settimana: 25, convivenza: 'non_convivente' }],
    ['la signora delle pulizie viene 3 ore al giorno dal lunedi al venerdi, come la assumo?', { livello: 'B', ore_settimana: 15, convivenza: 'non_convivente' }],
    ['badante oss diplomata per mio padre, vive con noi, inizia il 7 gennaio', { livello: 'DS', convivenza: 'convivente', data_inizio: 'AAAA-01-07' }],
    ['quanto mi costa una badante a ore per mio nonno di 92 anni non autosufficiente, 30 ore settimanali', { livello: 'CS', convivenza: 'non_convivente', ore_settimana: 30, eta_assistito: 92 }],
    ['contributi inps della colf: quando si pagano e quanto?', { livello: 'B' }],
    ['ho una collaboratrice domestica in nero da due anni, voglio regolarizzarla', { livello: 'B' }],
    ['quanto mi costa una tata per il neonato a tempo determinato? deve sostituire quella in maternita', { livello: 'BS', bambini_6: true, tempo_determinato: true, sostituzione: true }],
    ['badante convivente a 1.300 euro al mese con vitto e alloggio per mia nonna con l\'alzheimer', { convivenza: 'convivente', livello: 'CS', paga: 1300, non_autosufficiente: true }],
  ],
};
