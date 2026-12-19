// Le lettere di «Un genitore non autosufficiente: casa o RSA»: domanda di valutazione alla ASL, domanda di
// integrazione della retta al Comune, richiesta alla struttura della certificazione per il 730, risposta
// a chi chiede soldi ai figli. I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo; le lettere non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s && data(s) ? esc(data(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/^1 /, '1° ')) : vuoto(t));
const righe = (t) => esc(t).replace(/\n/g, '<br>');
const euro = (n) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, useGrouping: 'always' }).format(Number(n));
const oggiIt = () => new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1° ');

export const TITOLI = {
  valutazione: 'La domanda di valutazione alla ASL',
  comune: 'La domanda al Comune per la retta',
  fisco: 'La certificazione per il 730',
  figli: 'La risposta a chi chiede soldi ai figli',
};
export const COME = {
  valutazione: 'Consegnala al Punto unico di accesso e fatti dare la ricevuta con la data, oppure mandala con PEC. Se la ASL ha un suo modulo, allegala al modulo.',
  comune: 'Consegnala ai servizi sociali o al protocollo del Comune, oppure mandala con PEC, se possibile prima dell\'ingresso in struttura.',
  fisco: 'Mandala alla struttura per email o PEC all\'inizio dell\'anno: serve prima di preparare la dichiarazione.',
  figli: 'Mandala con PEC o raccomandata con ricevuta di ritorno. Se i parenti hanno firmato un impegno, falla leggere prima a un avvocato.',
};

export function oggetto(tipo, r) {
  const anno = r.anno || '...';
  if (tipo === 'valutazione') return 'Richiesta di valutazione multidimensionale per una persona non autosufficiente';
  if (tipo === 'comune') return 'Domanda di integrazione della retta per il ricovero in struttura residenziale';
  if (tipo === 'fisco') return `Richiesta della certificazione delle spese sanitarie e di assistenza dell'anno ${anno}`;
  return r.richiesta_figli === 'comune' ? 'Richiesta di pagamento rivolta ai familiari: osservazioni' : 'Richiesta di pagamento della retta rivolta ai familiari: contestazione';
}

const sePersona = (r) => r.ruolo === 'persona';
const VESTE = { figlio: 'figlio/figlia', coniuge: 'coniuge', ads: 'amministratore di sostegno o tutore', altro: 'familiare o persona di riferimento' };
const ospite = (r) => v(r.assistito, 'nome e cognome della persona');
const mittente = (r) => `<p>${v(r.nome, 'nome e cognome')}${sePersona(r) ? '' : `<br>${esc(VESTE[r.ruolo] || '')}${VESTE[r.ruolo] ? ' di ' : 'per '}${ospite(r)}`}<br>${v(r.recapito, 'indirizzo, PEC o email')}</p>`;
const firma = (r) => `<p>${v(r.luogo_firma, 'luogo')}, ${esc(oggiIt())}</p><p class="destra">Firma<br><br>${v(r.nome, 'nome e cognome')}</p>`;
const testa = (tipo, r, a) => `${mittente(r)}\n<p class="destra">${a}</p>\n<p><b>Oggetto: ${esc(oggetto(tipo, r))}</b></p>`;
const nati = `nato/a il ${vuoto('data di nascita')}, residente in ${vuoto('indirizzo')}, codice fiscale ${vuoto('codice fiscale')}`;
const per = (r) => (sePersona(r) ? `per me, ${nati},` : `per ${ospite(r)}, ${nati},`);

function valutazione(r) {
  const acc = { si: 'riceve l\'indennità di accompagnamento', attesa: 'ha fatto domanda di indennità di accompagnamento', no: 'non ha ancora l\'indennità di accompagnamento' }[r.accompagnamento];
  return `${testa('valutazione', r, `Spett.le ${v(r.asl, 'ASL e distretto')}<br>Punto unico di accesso`)}
<p>Chiedo ${per(r)} la valutazione multidimensionale prevista dall'art. 21 del d.P.C.M. 12 gennaio 2017 e la definizione del Progetto di assistenza individuale (PAI), con la partecipazione della persona e della famiglia.</p>
<p>La persona${r.eta ? `, di ${esc(String(r.eta))} anni,` : ''} non è autosufficiente. In particolare: ${r.bisogni ? righe(r.bisogni) : vuoto('che cosa non riesce più a fare da sola')}.${acc ? ` ${sePersona(r) ? 'Segnalo che la persona' : 'La persona'} ${esc(acc)}.` : ''}</p>
<p>Chiedo di valutare:</p>
<ul>${r.momento === 'cerca' || r.momento === 'dentro' ? '<li>l\'inserimento in una struttura residenziale accreditata con la quota sanitaria a carico del Servizio sanitario e l\'iscrizione nella relativa lista;</li>' : ''}<li>le cure domiciliari integrate e l'aiuto alla persona (art. 22 dello stesso decreto);</li><li>il centro diurno e i ricoveri di sollievo (art. 30);</li><li>gli interventi sociali del Comune e dell'ambito.</li></ul>
<p>Chiedo inoltre di sapere per iscritto il nome del responsabile, la data della valutazione, il termine fissato per la conclusione (in mancanza, 30 giorni secondo l'art. 2 della legge 241/1990) e, se c'è una lista d'attesa, i criteri e la posizione.</p>
<p>Allego: copia del documento d'identità; certificato del medico curante; verbale di invalidità, se presente; eventuale lettera di dimissione dall'ospedale.</p>
<p>Distinti saluti.</p>
${firma(r)}`;
}

function comune(r, e) {
  const c = e?.conto;
  return `${testa('comune', r, `Spett.le ${v(r.comune_nome, 'Comune di residenza prima del ricovero')}<br>Servizi sociali`)}
<p>Chiedo ${per(r)} l'integrazione economica della retta per il ricovero stabile ${r.momento === 'dentro' ? 'in corso' : 'in programma'} presso ${v(r.nome_struttura, 'nome e indirizzo della struttura')}, ai sensi dell'art. 6, comma 4, della legge 8 novembre 2000, n. 328. ${r.momento === 'dentro' ? 'La presente vale anche come informazione del ricovero.' : 'La presente vale come informazione preventiva del ricovero.'}</p>
<p>La quota a carico della persona è di ${c ? `${esc(euro(c.quota))} al ${c.unita}, cioè circa ${esc(euro(Math.round(c.annua)))} in un anno` : vuoto('quota al giorno o al mese')}. L'ISEE per prestazioni sociosanitarie residenziali è di ${r.isee ? esc(euro(r.isee)) : vuoto('importo ISEE')}. Le sue entrate non bastano a pagare la quota.</p>
<p>Chiedo che la compartecipazione sia calcolata sulla base dell'ISEE, come prevedono gli artt. 2 e 6 del d.P.C.M. 5 dicembre 2013, n. 159, e che gli aiuti ricevuti per la disabilità ed esenti da IRPEF, come l'indennità di accompagnamento, non siano contati come reddito ai fini ISEE.</p>
<p>Chiedo una risposta scritta e motivata, con il calcolo e il regolamento applicato, entro il termine fissato dal Comune o, in mancanza, entro 30 giorni (art. 2 della legge 241/1990).</p>
<p>Allego: attestazione ISEE; copia del contratto o del preventivo della struttura; verbale della valutazione della ASL; copia del documento d'identità.</p>
<p>Distinti saluti.</p>
${firma(r)}`;
}

function fisco(r) {
  return `${testa('fisco', r, `Spett.le ${v(r.nome_struttura, 'nome e indirizzo della struttura')}<br>Amministrazione`)}
<p>${sePersona(r) ? 'Sono ospite della vostra struttura.' : `${ospite(r)} è ospite della vostra struttura.`} Per la dichiarazione dei redditi vi chiedo la certificazione delle rette pagate nell'anno ${v(r.anno, 'anno')}, con l'indicazione separata di:</p>
<ul><li>quota sanitaria a carico del Servizio sanitario;</li><li>quota pagata dall'ospite o dai familiari, divisa tra spese mediche e di assistenza specifica e spese per vitto, alloggio e altri servizi;</li><li>se la divisione segue una percentuale fissata dalla Regione, gli estremi della delibera;</li><li>chi ha pagato, gli importi e le date dei pagamenti;</li><li>i supplementi e i servizi facoltativi addebitati.</li></ul>
<p>La certificazione serve per la deduzione prevista dall'art. 10, comma 1, lettera b), o per la detrazione prevista dall'art. 15, comma 1, lettera c), del d.P.R. 917/1986 (dal 1° gennaio 2027, artt. 10 e 14 del d.lgs. 117/2026).</p>
<p>Vi chiedo di inviarla all'indirizzo ${v(r.recapito, 'PEC o email')}.</p>
<p>Distinti saluti.</p>
${firma(r)}`;
}

function figli(r) {
  if (r.richiesta_figli === 'comune') {
    return `${testa('figli', r, `Spett.le ${v(r.comune_nome, 'Comune')}<br>Servizi sociali`)}
<p>Ho ricevuto il ${vuoto('data')} la vostra richiesta di ${vuoto('importo')} per la retta di ${ospite(r)}, rivolta ai figli o ad altri familiari.</p>
<p>Osservo che la situazione economica dei figli fuori dal nucleo conta soltanto attraverso la componente aggiuntiva dell'ISEE, nei casi e nella misura dell'art. 6, comma 3, lettera b), e dell'allegato 2 del d.P.C.M. 159/2013, e che gli alimenti possono essere chiesti solo da chi versa in stato di bisogno (art. 438 del codice civile).</p>
<p>Chiedo quindi di ritirare la richiesta o di indicare per iscritto la norma su cui si fonda, il regolamento applicato e il calcolo, e di definire l'integrazione della retta sulla base dell'ISEE della persona ricoverata.</p>
<p>Questa lettera non è un riconoscimento di debito.</p>
<p>Distinti saluti.</p>
${firma(r)}`;
  }
  const f = {
    nessuna: 'Non ho firmato alcun impegno a pagare la retta. Il contratto produce effetti tra chi lo ha firmato (art. 1372 del codice civile) e il solo rapporto di parentela non obbliga a pagare la struttura.',
    rappresentante: 'All\'ingresso ho firmato in nome e per conto dell\'ospite, non in proprio: gli effetti del contratto riguardano l\'ospite (art. 1388 del codice civile).',
    garante: 'Contesto la richiesta e mi riservo di verificare la validità, l\'oggetto, la durata e le condizioni di recesso dell\'impegno che dite firmato.',
  }[r.firma] || 'Non mi risulta un impegno personale a pagare la retta.';
  return `${testa('figli', r, `Spett.le ${v(r.nome_struttura, 'nome e indirizzo della struttura')}<br>Amministrazione`)}
<p>Ho ricevuto il ${vuoto('data')} la vostra richiesta di ${vuoto('importo')} per la retta di ${ospite(r)}.</p>
<p>${esc(f)}</p>
<p>Preciso che gli alimenti tra parenti possono essere chiesti solo dalla persona in stato di bisogno (artt. 433 e 438 del codice civile), non dalla struttura.</p>
<p>Vi chiedo, entro 15 giorni:</p>
<ul><li>copia completa del contratto di ingresso e di ogni modulo firmato, con il nome di chi ha firmato e a quale titolo;</li><li>il conteggio delle somme, mese per mese, diviso tra quota sanitaria, quota sociale e supplementi;</li><li>le comunicazioni inviate all'ospite, alla ASL e al Comune per l'integrazione della retta.</li></ul>
<p>Nel frattempo vi invito a rivolgere ogni richiesta all'ospite o a chi lo rappresenta e a garantire la continuità dell'assistenza.</p>
<p>Questa lettera non è un riconoscimento di debito.</p>
<p>Distinti saluti.</p>
${firma(r)}`;
}

export function destinatario(tipo, r) {
  const t = tipo === 'valutazione' ? r.asl : tipo === 'comune' || (tipo === 'figli' && r.richiesta_figli === 'comune') ? r.comune_nome : r.nome_struttura;
  return { nome: t || null, recapito: (t || '').match(/[\w.+-]+@[\w.-]+/)?.[0] || null };
}

export function lettera(tipo, r, e) {
  if (tipo === 'comune') return comune(r, e);
  if (tipo === 'fisco') return fisco(r);
  if (tipo === 'figli') return figli(r);
  return valutazione(r);
}
