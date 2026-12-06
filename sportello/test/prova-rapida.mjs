import caso from '../../faccio-ricorso/src/sportello.js';
import { leggi } from './aiuto.js';
import { scoperte } from '../src/motore.js';
for (const [f] of caso.esempi) { const l = leggi(caso, f); console.log(f.slice(0, 40), '=>', JSON.stringify(l.risposte), l.c.comuni.map((c) => c.nome + ' ' + c.sigla)); }
const l = leggi(caso, caso.esempi[0][0]); console.log(await scoperte(caso, l.risposte, l.c));
