// Le lettere di «Cosa possono pignorarmi». I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo: le lettere le firmi e le mandi tu.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { sogliaConto, minimoVitale, ANNO_ASSEGNO, ASSEGNO_SOCIALE } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })) : vuoto(t));
const euro = (n, t = 'importo') => (n === undefined || n === null || n === '' ? vuoto(t) : esc(Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' })));

const TITOLI = {
  limiti: 'Pignoramento presso terzi: richiesta di applicare i limiti di pignorabilità',
  banca: 'Pignoramento del conto: richiesta del dettaglio delle somme bloccate',
  rate: 'Proposta di pagamento rateale',
};

export function oggetto(r, esito) {
  const t = TITOLI[esito.documento?.tipo] || 'Comunicazione';
  return `${t}${r.riferimento ? ` - ${r.riferimento}` : ''}`;
}

export function destinatario(r) {
  return { nome: r.destinatario || null, pec: r.pec_destinatario || null };
}

const testa = (r, esito, a) => `<p class="destra">Spett.le ${a || (r.destinatario ? esc(r.destinatario) : vuoto('destinatario'))}<br>PEC: ${r.pec_destinatario ? esc(r.pec_destinatario) : vuoto('PEC o email del destinatario')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, esito))}</p>`;
const chi = (r) => `Il/la sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${v(r.codice_fiscale, 'codice fiscale')}, recapito ${v(r.recapito, 'PEC o email')},`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const atto = (r) => `atto di pignoramento${r.data_atto ? ` notificato il ${giorno(r.data_atto)}` : ` notificato il ${vuoto('data di notifica')}`}${r.nome_creditore ? ` su istanza di ${esc(r.nome_creditore)}` : ` su istanza di ${vuoto('creditore')}`}${r.riferimento ? ` (${esc(r.riferimento)})` : ''}`;

function lettereLimiti(r, esito) {
  const c = esito.calcolo || {};
  const pensione = r.oggetto === 'pensione' || (r.oggetto === 'conto' && r.accredito === 'pensione');
  const ader = r.creditore === 'ader';
  const norma = pensione
    ? `l'art. 545, settimo comma, c.p.c., per cui la pensione non può essere pignorata per un ammontare pari al doppio della misura massima mensile dell'assegno sociale, con un minimo di 1.000 euro (per il ${ANNO_ASSEGNO}: ${euro(minimoVitale())}), e la parte eccedente è pignorabile nei limiti dei commi terzo, quarto e quinto`
    : ader
      ? 'l\'art. 72-ter del d.P.R. 602/1973, per cui lo stipendio può essere pignorato dall\'agente della riscossione per un decimo fino a 2.500 euro, per un settimo da 2.500 a 5.000 euro e per un quinto oltre'
      : 'l\'art. 545, commi quarto e quinto, c.p.c., per cui lo stipendio può essere pignorato nella misura di un quinto e, in caso di concorso di cause diverse, per non oltre la metà';
  return `${testa(r, esito)}
    <p>${chi(r)} ${pensione ? 'titolare di pensione' : 'dipendente'} presso codesto ${pensione ? 'ente' : 'datore di lavoro'}, con riferimento all'${atto(r)},</p>
    <p>CHIEDE</p>
    <p>che nelle trattenute siano rispettati i limiti di legge, in particolare ${norma}${r.cessione ? `, tenendo conto della cessione già in corso di ${euro(r.cessione)} al mese e del limite della metà previsto dall'art. 68 del d.P.R. 180/1950` : ''}.</p>
    <p>Secondo il mio calcolo, sul netto mensile di ${euro(c.netto ?? r.netto, 'netto mensile')} la trattenuta non può superare ${euro(c.pignorabile, 'trattenuta massima')} al mese.</p>
    <p>Chiede inoltre copia della dichiarazione resa al creditore e il prospetto delle somme accantonate e trattenute, con le date. Ricorda che il pignoramento eseguito oltre i limiti di legge è parzialmente inefficace (art. 545, nono comma, c.p.c.).</p>
    ${firma(r)}`;
}

function letteraBanca(r, esito) {
  const c = esito.calcolo || {};
  const ader = r.creditore === 'ader';
  return `${testa(r, esito)}
    <p>${chi(r)} titolare del conto ${vuoto('IBAN o numero del conto')} presso codesta banca, con riferimento all'${atto(r)},</p>
    <p>CHIEDE</p>
    <p>1. il dettaglio delle somme bloccate su ogni rapporto a lui intestato, con la data e l'importo del blocco;</p>
    <p>2. l'elenco degli accrediti di stipendio, salario o pensione arrivati prima e dopo la notifica, con le date;</p>
    <p>3. copia della dichiarazione resa al creditore ai sensi dell'art. 547 c.p.c.;</p>
    <p>e che siano rispettati i limiti dell'art. 545, ottavo comma, e dell'art. 546, secondo comma, c.p.c.: le somme da stipendio o pensione accreditate prima del pignoramento restano libere fino al triplo dell'assegno sociale (per il ${ANNO_ASSEGNO}: ${euro(sogliaConto())}, su un assegno di ${euro(ASSEGNO_SOCIALE)} al mese), quelle accreditate dopo si possono trattenere solo nei limiti dell'art. 545 c.p.c.${ader ? '; inoltre, ai sensi dell\'art. 72-ter, comma 2-bis, del d.P.R. 602/1973, il blocco non si estende all\'ultimo stipendio accreditato' : ''}.</p>
    ${c.bloccabile !== undefined ? `<p>Secondo il mio calcolo la somma che può restare bloccata è al massimo ${euro(c.bloccabile)}; il resto, ${euro(c.libero)}, deve restare a mia disposizione.</p>` : ''}
    <p>Chiede una risposta scritta entro dieci giorni, all'indirizzo indicato sopra.</p>
    ${firma(r)}`;
}

function letteraRate(r, esito) {
  const ader = r.creditore === 'ader';
  return `${testa(r, esito, r.nome_creditore ? esc(r.nome_creditore) : null)}
    <p>${chi(r)} con riferimento ${r.fase === 'precetto' ? `all'atto di precetto notificato il ${giorno(r.data_atto, 'data di notifica')}` : r.fase === 'pignoramento' ? `all'${atto(r)}` : `alla vostra richiesta di pagamento${r.riferimento ? ` (${esc(r.riferimento)})` : ''}`}, per un importo di ${euro(r.debito, 'importo richiesto')},</p>
    <p>non è in grado di pagare in un'unica soluzione per ${vuoto('motivo: reddito, famiglia, spese di salute, perdita del lavoro')}, ma intende saldare il debito e</p>
    <p>PROPONE</p>
    <p>il pagamento in rate mensili di ${euro(r.rata_proposta, 'rata mensile')}, a partire dal ${vuoto('data della prima rata')}, con bonifico sul conto che vorrete indicare.</p>
    <p>Chiede, in caso di accordo, di sospendere ogni iniziativa esecutiva${r.fase === 'pignoramento' ? ' e di rinunciare al pignoramento in corso' : ''} e di indicare per iscritto il conteggio del debito (capitale, interessi, spese).</p>
    ${ader ? '<p>Se la proposta riguarda somme iscritte a ruolo, chiede di considerare la presente come domanda di rateizzazione ai sensi dell\'art. 19 del d.P.R. 602/1973, dichiarando di trovarsi in temporanea situazione di obiettiva difficoltà economica.</p>' : ''}
    <p>Allega: ${vuoto('documenti che mostrano la situazione: busta paga, ISEE, spese')}</p>
    ${firma(r)}`;
}

export function lettera(r, esito) {
  const t = esito.documento?.tipo;
  if (t === 'limiti') return lettereLimiti(r, esito);
  if (t === 'banca') return letteraBanca(r, esito);
  if (t === 'rate') return letteraRate(r, esito);
  return '';
}
