// Copia di comune/passaggio.js: non modificare qui, usa npm run sincronizza.
// Il passaggio dallo sportello della home a uno strumento: le risposte capite dalla frase della persona
// passano nella memoria della scheda del browser (sessionStorage), mai nell'indirizzo della pagina,
// e valgono 15 minuti. Lo strumento le prende una volta sola.

const CHIAVE = 'polpo-passaggio-v1';
const VALIDO = 15 * 60 * 1000;

export function scriviPassaggio(chiave, risposte, { memoria = globalThis.sessionStorage } = {}) {
  try { memoria.setItem(CHIAVE, JSON.stringify({ chiave, risposte, scritto: Date.now() })); return true; } catch { return false; }
}

/** Le risposte per questa chiave, se ci sono e sono fresche; poi il passaggio si cancella. */
export function prendiPassaggio(chiave, { memoria = globalThis.sessionStorage, ora = Date.now() } = {}) {
  try {
    const p = JSON.parse(memoria.getItem(CHIAVE) || 'null');
    if (!p || p.chiave !== chiave) return null;
    memoria.removeItem(CHIAVE);
    if (!(ora - p.scritto < VALIDO) || !p.risposte || typeof p.risposte !== 'object') return null;
    return p.risposte;
  } catch { return null; }
}
