// «Raccontalo al Polpo» per Raccolte firme in corso: dalla frase alle parole da cercare nei titoli delle raccolte,
// al tipo (referendum o proposta di legge) e a quelle in corso o concluse. Contratto comune: sportello/LEGGIMI.md.
// Nessun import statico: i dati (dati/raccolte.js) e la stima si caricano solo per le scoperte.
// Lo strumento non usa creaModulo: web/app.js prende il passaggio con la stessa chiave.

// le parole dopo le quali viene l'argomento: «referendum sulla caccia», «firmare per il salario minimo»
const INNESCHI = / (?:raccolt[ae] (?:di )?firme|referendum|proposta di legge|proposte di legge|legge di iniziativa popolare|iniziativa popolare|legge popolare|petizion[ei]|firmare|firmato|firma online|firme online|firme)(?= )/g;
// parole da saltare prima dell'argomento e in mezzo all'argomento
const SALTA = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'una', 'uno', 'di', 'del', 'dello', 'della', 'dei', 'degli', 'delle', 'dell', 'per', 'su', 'sul', 'sullo', 'sulla', 'sui', 'sugli', 'sulle', 'sull', 'contro', 'a', 'al', 'allo', 'alla', 'ai', 'agli', 'alle', 'all', 'favore', 'in', 'nel', 'nella', 'nei', 'nelle', 'nell', 'online', 'on', 'line', 'popolare', 'iniziativa', 'abrogativo', 'proposta', 'proposte', 'legge', 'referendum', 'firme', 'firma', 'raccolta', 'raccolte', 'petizione', 'petizioni', 'concluse', 'conclusa', 'chiuse', 'chiusa', 'scadute', 'attive', 'nuova', 'nuove', 'difesa', 'tema', 'materia', 'riguardo', 'quella', 'quello']);
// parole che chiudono l'argomento
const FERMA = new Set(['e', 'ed', 'o', 'ma', 'che', 'chi', 'come', 'dove', 'quando', 'quanto', 'quante', 'quanti', 'perche', 'se', 'mi', 'ti', 'ci', 'vi', 'si', 'ne', 'non', 'ho', 'hai', 'ha', 'abbiamo', 'sono', 'sei', 'e\'', 'c\'e', 'ce', 'era', 'sara', 'voglio', 'vorrei', 'posso', 'puoi', 'devo', 'serve', 'servono', 'manca', 'mancano', 'ancora', 'gia', 'anche', 'solo', 'corso', 'punto', 'fatta', 'fatto', 'andata', 'andato', 'riuscita', 'arrivata', 'qualcosa', 'tutti', 'tutte', 'tutto', 'mio', 'mia', 'miei', 'nostro', 'nostra', 'questa', 'questo', 'quale', 'quali', 'dei', 'oggi', 'ieri', 'grazie', 'ciao', 'chiamo', 'sapere', 'fare', 'firmare', 'firmato']);

/** Le parole dell'argomento (al massimo due), senza articoli e preposizioni: «referendum sulla caccia» → «caccia». */
function argomento(x) {
  for (const m of x.matchAll(INNESCHI)) {
    const dopo = x.slice(m.index + m[0].length).replace(/'/g, ' ').split(' ').filter(Boolean);
    const prese = [];
    for (const w of dopo) {
      if (FERMA.has(w) || /\d/.test(w)) break;
      if (SALTA.has(w) || w.length < 3) continue;
      prese.push(w);
      if (prese.length === 2) break;
    }
    if (prese.length) return prese.join(' ');
  }
  return '';
}

const normale = (s) => ` ${String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
const radice = (p) => (p.length > 4 ? p.slice(0, -1) : p);
const titoletto = (t) => { const s = String(t || '').trim(); return s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s; };

export default {
  strumento: 'raccolte-firme',
  nome: 'Raccolte firme in corso',
  chiave: 'raccolte-firme-v1',
  parole: ['raccolta firme', 'raccolta di firme', 'raccolte firme', 'raccolte di firme', 'referendum', 'proposta di legge', 'iniziativa popolare', 'legge popolare', 'petizion', 'firmare per', 'firmare il ', 'firmare la ', 'firmare online', 'firma online', 'firme online', 'ho firmato per', 'quante firme', 'le firme', '500.000 firme', '50.000 firme'],

  leggi(x, L) {
    const r = {}, g = [];
    const tipo = L.opzione(x, [['referendum', ['referendum']], ['legge', ['proposta di legge', 'proposte di legge', 'iniziativa popolare', 'legge popolare', ' legge ']]]);
    if (tipo) { r.tipo = tipo; g.push({ etichetta: 'Tipo', valore: tipo === 'referendum' ? 'referendum' : 'proposta di legge', campi: ['tipo'] }); }
    if (L.ce(x, 'conclus', 'chiuse', 'chiusa', 'scadut', 'finit', 'ce l\'ha fatta', 'ce l\'hanno fatta', 'com\'e andata', 'come e andata')) { r.filtro = 'concluse'; g.push({ etichetta: 'Quali', valore: 'anche quelle concluse', campi: ['filtro'] }); }
    const a = argomento(x);
    if (a) { r.cerca = a; g.push({ etichetta: 'Cerchi', valore: `«${a}»`, campi: ['cerca'] }); }
    return { risposte: r, gettoni: g };
  },

  riassunto(r) {
    const cosa = r.tipo === 'referendum' ? 'I referendum' : r.tipo === 'legge' ? 'Le proposte di legge di iniziativa popolare' : 'Le raccolte firme';
    return `${cosa}${r.filtro === 'concluse' ? ' concluse' : ' in corso'}${r.cerca ? ` che parlano di «${r.cerca}»` : ''}.`;
  },

  decisive: [
    { id: 'tipo', tipo: 'scelta', testo: 'Cerchi un referendum o una proposta di legge?', scelte: [['referendum', 'Un referendum'], ['legge', 'Una proposta di legge'], ['tutte', 'Tutte e due']], quando: (r) => !r.tipo },
  ],

  async scoperte(r, L, c) {
    const [{ default: RACCOLTE, LETTO, SERIE }, { stima, LIVELLI, FONTI }] = await Promise.all([import('../dati/raccolte.js'), import('./stima.js')]);
    const oggi = c?.oggi || new Date().toISOString().slice(0, 10);
    const righe = RACCOLTE.filter((x) => !r.tipo || r.tipo === 'tutte' || x.tipo === r.tipo).map((x) => ({ ...x, s: stima(x, { oggi: LETTO, serie: SERIE[x.id] }) }));
    const out = [];
    const parole = (r.cerca || '').split(' ').filter(Boolean).map(radice);
    if (parole.length) {
      // la ricerca per parole: ogni parola all'inizio di una parola del titolo (2 punti) o della descrizione (1);
      // servono tutte le parole; se nessuna raccolta le ha tutte, basta la prima se è lunga (la parola che conta)
      const tutte = (x, ps) => { const t = normale(x.titolo), b = normale(x.breve); let n = ps.length > 1 && (t + b).includes(` ${ps.join(' ')}`) ? 3 : 0; for (const p of ps) { if (t.includes(` ${p}`)) n += 2; else if (b.includes(` ${p}`)) n += 1; else return 0; } return n; };
      let trovate = righe.map((x) => ({ x, p: tutte(x, parole) })).filter((t) => t.p > 0);
      if (!trovate.length && parole.length > 1 && parole[0].length >= 5) trovate = righe.map((x) => ({ x, p: tutte(x, parole.slice(0, 1)) })).filter((t) => t.p > 0);
      const prima = r.filtro === 'concluse' ? (t) => (t.x.s.attiva ? 1 : 0) : (t) => (t.x.s.attiva ? 0 : 1);
      trovate.sort((a, b) => prima(a) - prima(b) || b.p - a.p || String(b.x.fine || '9999').localeCompare(String(a.x.fine || '9999')));
      for (const { x } of trovate.slice(0, 2)) {
        const chiusa = !x.s.attiva || (x.fine && x.fine < oggi);
        const quota = x.s.quota !== null ? ` (${Math.floor(x.s.quota)}%)` : '';
        const quando = x.fine ? (chiusa ? ` La raccolta online si è chiusa il ${L.lungo(x.fine)}.` : ` Scade il ${L.lungo(x.fine)}.`) : '';
        const nome = titoletto(x.titolo);
        const corto = nome.length > 110 ? `${nome.slice(0, 109).replace(/\s+\S*$/, '')}…` : nome;
        out.push({
          tono: 'info',
          titolo: `«${corto}»: ${L.intero(x.firme)} firme online su ${L.intero(x.quorum)}${quota}.`,
          testo: `${x.tipo === 'referendum' ? 'Referendum' : 'Proposta di legge di iniziativa popolare'}.${quando}${!chiusa && x.fine ? ` Stima dello strumento: ${LIVELLI[x.s.livello][0].toLowerCase()}.` : ''}`,
          fonte: `${FONTI.piattaforma.titolo}, lettura del ${L.lungo(LETTO)}`,
        });
      }
      if (!trovate.length) out.push({ tono: 'info', titolo: `Nessuna raccolta con «${r.cerca}» nel titolo o nella descrizione.`, testo: 'Nello strumento puoi cercare con altre parole o guardare tutte quelle in corso.', fonte: `${FONTI.piattaforma.titolo}, lettura del ${L.lungo(LETTO)}` });
    }
    if (out.length < 3) {
      const attive = righe.filter((x) => x.s.attiva && (!x.fine || x.fine >= oggi));
      const f = r.tipo === 'referendum' ? FONTI.art75 : r.tipo === 'legge' ? FONTI.art71 : null;
      const n = attive.length;
      const cosa = r.tipo === 'referendum' ? (n === 1 ? ['referendum', 'aperto'] : ['referendum', 'aperti']) : r.tipo === 'legge' ? (n === 1 ? ['proposta di legge', 'aperta'] : ['proposte di legge', 'aperte']) : (n === 1 ? ['raccolta', 'aperta'] : ['raccolte', 'aperte']);
      out.push({ tono: 'info', titolo: n ? `${n} ${cosa[0]} ancora ${cosa[1]} online, con la scadenza non passata: si firma con SPID o CIE.` : `Alla lettura del ${L.lungo(LETTO)} non c'erano ${cosa[0]} aperti online.`, testo: f ? f.titolo.split(': ').slice(1).join(': ').replace(/^./, (s) => s.toUpperCase()) + '.' : 'Per una proposta di legge di iniziativa popolare servono 50.000 firme, per un referendum abrogativo 500.000.', fonte: f ? f.titolo.split(': ')[0] : `${FONTI.art71.titolo.split(': ')[0]}; ${FONTI.art75.titolo.split(': ')[0]}` });
    }
    return out.slice(0, 3);
  },

  esempi: [
    ['voglio firmare il referendum sulla cittadinanza', { tipo: 'referendum', cerca: 'cittadinanza' }],
    ['c\'e una raccolta firme per il salario minimo?', { cerca: 'salario minimo' }],
    ['proposta di legge di iniziativa popolare sulla sanita pubblica, quante firme mancano', { tipo: 'legge', cerca: 'sanita pubblica' }],
    ['referendum contro la caccia: a che punto sono le firme', { tipo: 'referendum', cerca: 'caccia' }],
    ['dove si firma online per il nucleare', { cerca: 'nucleare' }],
    ['quanti referendum ci sono in corso?', { tipo: 'referendum' }],
    ['raccolte firme concluse sugli animali', { filtro: 'concluse', cerca: 'animali' }],
    ['ho firmato per la legge sul fine vita, ce l\'ha fatta?', { tipo: 'legge', filtro: 'concluse', cerca: 'fine vita' }],
    ['petizione contro la guerra', { cerca: 'guerra' }],
  ],
};
