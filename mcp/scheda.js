// «Per te» per il server MCP: la scheda di un Comune, con gli stessi riquadri della pagina per-te/.
// Le regole sono quelle di per-te/src/regole.js; i riquadri degli strumenti con dati per Comune
// vengono da per-te/dati/r (scripts/per-te-riquadri.mjs). Le risposte a fasce sono facoltative.

import { readFileSync } from 'node:fs';
import { valuta, PRESTAZIONI } from '../mi-spetta/src/motore.js';
import { PREFETTURE } from '../faccio-ricorso/src/dati/prefetture.js';
import fontiReclami from '../reclami-pa/src/dati/fonti.js';
import { cerca } from '../raccolta/src/regole.js';
import { indicizza, aiuti, riquadri, conta, regioneId, testo, FASCE_ETA, FASCE_ISEE } from '../per-te/src/regole.js';

const SITO = 'https://casaleggiodavide-stack.github.io/agenti-civici/';
const json = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const memo = {};
const una = (k, f) => (memo[k] ??= f());
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const prova = (f) => { try { return f(); } catch { return {}; } };

export const TOOL_SCHEDA = {
  name: 'scheda_comune', title: 'Per te: la scheda del Comune',
  description: 'La scheda «Per te» di un Comune italiano: in un colpo solo il dato che conta da ogni strumento del Polpo civico, con il confronto e il passo da fare. Chi raccoglie i rifiuti, Prefettura per le multe, difensore civico, PEC del Comune, Ispettorato del lavoro, bilancio e appalti accanto alla mediana dei Comuni simili, addizionali IRPEF e IMU, progetti del PNRR, edifici scolastici, rischi naturali, sindaco e scadenza del consiglio, elezioni comunali vicine. Con le risposte facoltative a fasce (età, famiglia, disabilità, ISEE) aggiunge gli aiuti probabili e possibili di Mi spetta, la pensione dell\'anno e la procedura per la disabilità. Per i dettagli usa gli strumenti dedicati (bilancio_comune, appalti_ente, valuta_prestazioni…).',
  inputSchema: {
    type: 'object',
    properties: {
      comune: { type: 'string', description: 'Nome del Comune, es. «Treviso»' },
      provincia: { type: 'string', description: 'Sigla della provincia, se ci sono Comuni con lo stesso nome, es. «LE»' },
      istat: { type: 'string', description: 'Codice ISTAT a 6 cifre, in alternativa al nome' },
      eta: { type: 'string', enum: FASCE_ETA.map((f) => f[0]), description: 'Fascia d\'età di chi chiede' },
      partner: { type: 'boolean', description: 'Vive con un coniuge, unito civilmente o convivente' },
      figli_sotto_3: { type: 'number' }, figli_3_17: { type: 'number' }, figli_18_20: { type: 'number' },
      altri_conviventi: { type: 'number', description: 'Altre persone nello stato di famiglia' },
      altri_60: { type: 'boolean', description: 'Almeno uno degli altri conviventi ha 60 anni o più' },
      disabile: { type: 'boolean', description: 'In casa c\'è una persona con disabilità riconosciuta' },
      isee: { type: 'string', enum: FASCE_ISEE.map((f) => f[0]), description: FASCE_ISEE.map((f) => `${f[0]}: ${f[1]}`).join('; ') },
      oggi: { type: 'string', description: 'Data di riferimento AAAA-MM-GG' },
    },
  },
};

export function rispostaScheda(a = {}) {
  const idx = una('per-te', () => indicizza(json('../per-te/dati/comuni.json')));
  let r = a.istat ? idx.righe.find((x) => x.istat === String(a.istat)) : null;
  if (!r) {
    const trovati = cerca(idx, `${a.comune || ''} ${a.provincia || ''}`.trim(), 5);
    if (!trovati.length) return { isError: true, content: [{ type: 'text', text: `Nessun Comune trovato per «${a.comune || a.istat || ''}». Controlla come è scritto o aggiungi la sigla della provincia.` }] };
    const uguali = trovati.filter((x) => norm(x.nome) === norm(trovati[0].nome));
    if (!a.provincia && uguali.length > 1) return { isError: true, content: [{ type: 'text', text: `Ci sono più Comuni di nome ${trovati[0].nome}: ${uguali.map((x) => `${x.nome} (${x.sigla}, ${x.regione})`).join('; ')}. Indica la provincia.` }] };
    r = trovati[0];
  }
  const oggi = a.oggi ? new Date(`${a.oggi}T12:00:00`) : new Date();
  const conRisposte = ['eta', 'partner', 'figli_sotto_3', 'figli_3_17', 'figli_18_20', 'altri_conviventi', 'disabile'].some((k) => a[k] !== undefined);
  const n = (x) => Math.max(0, Math.min(10, Math.round(Number(x) || 0)));
  const p = {
    istat: r.istat, nome: r.nome, sigla: r.sigla, regione: r.regione,
    famiglia: conRisposte ? { eta: a.eta || null, partner: a.partner ?? null, figli: { piccoli: n(a.figli_sotto_3), minori: n(a.figli_3_17), grandi: n(a.figli_18_20) }, altri: n(a.altri_conviventi), altri60: !!a.altri_60, disabile: a.disabile ?? null } : undefined,
    isee: a.isee,
  };
  const x = una('p-' + r.sigla, () => prova(() => json(`../per-te/dati/p/${r.sigla}.json`)))[r.istat] || {};
  const extra = una('r-' + r.sigla, () => prova(() => json(`../per-te/dati/r/${r.sigla}.json`)))[r.istat] || [];
  const t = { comune: { istat: r.istat, nome: r.nome, sigla: r.sigla, regione: r.regione }, x, prefetture: PREFETTURE, difensori: fontiReclami.difensori || {}, conteggio: conta(PRESTAZIONI, regioneId(r.regione, r.sigla)), extra, oggi };
  const ai = p.famiglia ? aiuti(valuta, p, oggi) : null;
  const elenco = riquadri(t, p, ai);
  const link = (az) => az.map((z) => (z.strumento ? `${SITO}${z.strumento}/${z.ancora ? `#${z.ancora}` : ''}` : z.href || (z.tel ? `tel ${z.tel}` : ''))).filter(Boolean);
  const righe = [testo(t.comune, elenco), '', 'Dove approfondire:'];
  const viste = new Set();
  for (const q of elenco) { const riga = `- ${q.etichetta}: ${link(q.azioni).join(' ; ')}`; if (link(q.azioni).length && !viste.has(riga)) { viste.add(riga); righe.push(riga); } }
  if (!p.famiglia) righe.push('', 'Gli aiuti di Mi spetta compaiono indicando le risposte a fasce (età, famiglia, ISEE); per il controllo completo usa valuta_prestazioni.');
  righe.push('', `Scheda: ${SITO}per-te/. Ogni riquadro viene dallo strumento indicato, con le sue fonti ufficiali; «probabile» non è «certo». Non è un parere legale.`);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: { comune: t.comune, riquadri: elenco } };
}
