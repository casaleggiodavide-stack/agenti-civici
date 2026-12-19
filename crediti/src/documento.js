// I documenti di «Mi devono dei soldi»: sollecito, messa in mora, riconoscimento di debito con le rate,
// traccia del ricorso per decreto ingiuntivo. I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo: i documenti li firmi e li mandi tu.

import { esc } from './comune/interfaccia.js';
import { data, iso, aggiungiGiorni } from './comune/date.js';
import { fmtTasso, lungo, num, piuMesi, scadenzaPagamento } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(lungo(s)) : vuoto(t));
const euro = (n, t = 'importo') => (n === undefined || n === null || n === '' ? vuoto(t) : esc(Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' })));

export const TITOLI = {
  sollecito: 'Sollecito di pagamento',
  mora: 'Diffida e messa in mora ai sensi degli artt. 1219 e 2943 del codice civile',
  riconoscimento: 'Riconoscimento di debito e piano di rientro',
  ricorso: 'Ricorso per decreto ingiuntivo',
};

export const oggetto = (r, e) => TITOLI[e.documento?.tipo] || 'Comunicazione';
/** Dove mandarlo: solo un indirizzo email o PEC, se è stato scritto. */
export const destinatario = (r) => ({ nome: r.debitore_nome || null, pec: /^\S+@\S+\.\S+$/.test(r.debitore_indirizzo || '') ? r.debitore_indirizzo : null });

const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;
const testa = (r, e) => `<p class="destra">${v(r.debitore_nome, 'nome di chi ti deve i soldi')}<br>${v(r.debitore_indirizzo, 'indirizzo o PEC')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, e))}</p>`;
const io = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, codice fiscale ${v(r.codice_fiscale, 'codice fiscale')}, residente in ${v(r.indirizzo, 'indirizzo')}, recapito ${v(r.recapito, 'PEC o email')}`;
const motivo = (r) => v(r.descrizione, 'per che cosa sono i soldi: prestito, fattura, lavoro, con la data');
const giorniDati = (r) => { const n = num(r.giorni); return n && n > 0 ? Math.round(n) : 15; };

/** Il conto degli interessi in una tabella, com'è stato calcolato. */
function prospetto(e) {
  const i = e.interessi;
  if (!i?.righe?.length) return '';
  return `<table class="conto-doc"><thead><tr><th>Dal</th><th>Al</th><th>Giorni</th><th>Tasso annuo</th><th>Interessi</th></tr></thead><tbody>
    ${i.righe.map((x) => `<tr><td>${esc(lungo(x.dal))}</td><td>${esc(lungo(x.al))}</td><td>${x.giorni}</td><td>${esc(fmtTasso(x.tasso))}</td><td>${euro(x.importo)}</td></tr>`).join('')}
    </tbody></table>`;
}
const norma = (e) => (e.interessi?.regime === 'mora' ? 'artt. 4 e 5 del d.lgs. 231/2002' : 'artt. 1224 e 1284 del codice civile');

function sollecito(r, e, oggi) {
  const sc = scadenzaPagamento(r);
  return `${testa(r, e)}
    <p>Buongiorno,</p>
    <p>ricordo che devo ancora ricevere ${euro(e.interessi?.capitale, 'somma')} per ${motivo(r)}.${sc?.certo ? ` Il pagamento era previsto entro il ${giorno(sc.giorno)}.` : ''}</p>
    <p>Chiedo di versare la somma entro il ${giorno(iso(aggiungiGiorni(oggi, giorniDati(r))))} sul conto IBAN ${v(r.iban, 'IBAN')}.</p>
    <p>Se c'è una difficoltà, possiamo accordarci per iscritto su un pagamento a rate. In ogni caso chiedo una risposta scritta a ${v(r.recapito, 'PEC o email')}, con la conferma della somma dovuta.</p>
    ${firma(r)}`;
}

function mora(r, e) {
  const i = e.interessi || {}, g = giorniDati(r), titolo = r.tipo === 'sentenza', sc = scadenzaPagamento(r);
  return `${testa(r, e)}
    <p>${io(r)},</p>
    <p>PREMESSO CHE</p>
    <p>è creditore/creditrice nei Suoi confronti di ${euro(i.capitale, 'somma')} per ${motivo(r)}${titolo ? `, come da ${vuoto('sentenza o decreto n. ___, ufficio e data')}` : ''};</p>
    <p>${titolo ? 'la somma non è stata pagata' : sc?.certo ? `il pagamento era dovuto entro il ${giorno(sc.giorno)} e non è stato eseguito` : 'la somma non è stata restituita o pagata'};</p>
    <p>INTIMA E DIFFIDA</p>
    <p>a pagare entro ${g} giorni dal ricevimento della presente, sul conto IBAN ${v(r.iban, 'IBAN')}, la somma di:</p>
    <p>${euro(i.capitale, 'somma')} di capitale${i.totale ? `;<br>${euro(i.totale)} di interessi ${i.regime === 'mora' ? 'di mora' : 'legali'} maturati al ${esc(lungo(i.al))} (${norma(e)})` : ''}${i.forfait ? `;<br>${euro(i.forfait)} per le spese di recupero (art. 6 del d.lgs. 231/2002)` : ''}${i.totale || i.forfait ? `;<br>in totale ${euro(e.totale)}` : ''}, oltre agli interessi successivi fino al pagamento.</p>
    ${i.righe?.length ? `<p>Conto degli interessi:</p>${prospetto(e)}` : ''}
    <p>La presente vale come costituzione in mora ai sensi dell'art. 1219 del codice civile e interrompe la prescrizione ai sensi dell'art. 2943 del codice civile.</p>
    <p>In mancanza di pagamento, o di un accordo scritto, si rivolgerà al giudice per il recupero del credito, con le spese a Suo carico nei limiti di legge.</p>
    ${firma(r)}
    <p><small>Da inviare con PEC o raccomandata con ricevuta di ritorno. Allegati: ${vuoto('copia dei documenti che provano il credito')}.</small></p>`;
}

/** Le rate: quante, di quanto l'ultima e quando finisce. null se mancano importo o rata. */
export function pianoRate(totale, rata, prima) {
  const t = num(totale), x = num(rata);
  if (!t || !x || t <= 0 || x <= 0) return null;
  const n = Math.ceil(Math.round(t * 100) / Math.round(x * 100));
  return { rate: n, ultima: Math.round(t * 100 - (n - 1) * Math.round(x * 100)) / 100, fine: data(prima) ? iso(piuMesi(prima, n - 1)) : null };
}

function riconoscimento(r, e) {
  const p = pianoRate(e.totale, r.rata, r.prima_rata), i = e.interessi || {};
  return `<p class="oggetto">${esc(TITOLI.riconoscimento)}</p>
    <p>Il/La sottoscritto/a ${v(r.debitore_nome, 'nome di chi deve i soldi')}, codice fiscale ${v(r.debitore_cf, 'codice fiscale di chi deve i soldi')}, residente in ${v(r.debitore_indirizzo, 'indirizzo di chi deve i soldi')},</p>
    <p>RICONOSCE</p>
    <p>ai sensi dell'art. 1988 del codice civile, di dovere a ${v(r.nome, 'il tuo nome e cognome')}, codice fiscale ${v(r.codice_fiscale, 'il tuo codice fiscale')}, la somma di ${euro(e.totale, 'somma totale')}${i.totale || i.forfait ? ` (${euro(i.capitale)} di capitale${i.totale ? `, ${euro(i.totale)} di interessi fino al ${esc(lungo(i.al))}` : ''}${i.forfait ? `, ${euro(i.forfait)} di spese di recupero` : ''})` : ''}, per ${motivo(r)};</p>
    <p>SI IMPEGNA</p>
    <p>a pagarla ${p ? (p.rate === 1 ? 'in un\'unica soluzione' : `in ${p.rate} rate mensili di ${euro(r.rata)}${p.ultima !== num(r.rata) ? `, l'ultima di ${euro(p.ultima)}` : ''}`) : `in ${vuoto('numero')} rate mensili di ${euro(r.rata, 'importo della rata')}`}, ${p?.rate === 1 ? 'entro il' : 'la prima entro il'} ${giorno(r.prima_rata, 'data della prima rata')}${p?.fine && p.rate > 1 ? ` e l'ultima entro il ${giorno(p.fine)}` : ''}, con bonifico sul conto IBAN ${v(r.iban, 'IBAN')}.</p>
    <p>Se non paga due rate, anche non consecutive, il creditore può chiedere subito tutta la somma che resta. I pagamenti non cambiano la natura del debito e valgono come suo riconoscimento.</p>
    <p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p>
    <p>${v(r.debitore_nome, 'nome di chi deve i soldi')}<br>${vuoto('firma di chi deve i soldi')}</p>
    <p>Per accettazione delle rate: ${v(r.nome, 'il tuo nome e cognome')}<br>${vuoto('la tua firma')}</p>
    <p><small>Due originali, uno per ciascuno. Allega la copia dei documenti d'identità. Prima di usarlo davanti a un giudice chiedi all'Agenzia delle Entrate quali imposte sono dovute.</small></p>`;
}

const ALLEGATI = { firmato: 'documento firmato dal debitore', fattura: 'fattura elettronica con ricevuta di consegna del Sistema di interscambio', titolo: 'cambiale, assegno o atto del notaio', messaggi: 'messaggi o email in cui il debitore ammette il debito', bonifico: 'ricevuta del bonifico' };

function ricorso(r, e) {
  const i = e.interessi || {}, c = e.costi || {};
  const sc = scadenzaPagamento(r);
  const subito = ['firmato', 'titolo'].includes(r.prova);
  return `<p class="destra">Al Giudice di pace di ${v(r.sede_giudice, 'sede competente')}</p>
    <p class="oggetto">Ricorso per decreto ingiuntivo (artt. 633 e seguenti c.p.c.)</p>
    <p>${io(r)}, che sta in giudizio di persona ai sensi dell'art. 82, primo comma, c.p.c. perché il valore della causa non supera 1.100 euro, e che riceve le comunicazioni a ${v(r.recapito, 'la tua PEC da pubblici elenchi, oppure domicilio eletto nel Comune del giudice')},</p>
    <p>contro</p>
    <p>${v(r.debitore_nome, 'nome di chi ti deve i soldi')}, codice fiscale o partita IVA ${v(r.debitore_cf, 'codice fiscale o partita IVA')}, con residenza o sede in ${v(r.debitore_indirizzo, 'indirizzo')};</p>
    <p>ESPONE</p>
    <p>1. è creditore/creditrice di ${euro(i.capitale, 'somma')} per ${motivo(r)}, come risulta dai documenti allegati;</p>
    <p>2. ${sc?.certo ? `il pagamento era dovuto entro il ${giorno(sc.giorno)} e non è stato eseguito` : 'la somma non è stata pagata'};</p>
    <p>3. ${r.ultimo_atto === 'mora' ? `la richiesta scritta di pagamento, ricevuta il ${giorno(r.data_atto, 'data')}, è rimasta senza effetto` : `la richiesta scritta di pagamento, ricevuta il ${vuoto('data della messa in mora')}, è rimasta senza effetto`};</p>
    <p>4. il credito è certo, liquido ed esigibile ed è provato per iscritto (artt. 633 e 634 c.p.c.);</p>
    <p>5. sono maturati${i.totale ? ` ${euro(i.totale)} di interessi ${i.regime === 'mora' ? 'di mora' : 'legali'} al ${esc(lungo(i.al))} (${norma(e)})` : ` interessi (${norma(e)})`}${i.forfait ? ` e sono dovuti ${euro(i.forfait)} di spese di recupero (art. 6 del d.lgs. 231/2002)` : ''}.</p>
    <p>CHIEDE</p>
    <p>che il Giudice di pace ingiunga a ${v(r.debitore_nome, 'nome di chi ti deve i soldi')} di pagare, entro quaranta giorni dalla notificazione, ${euro(e.totale, 'somma')}, oltre agli interessi successivi sul capitale fino al pagamento e alle spese del procedimento${subito ? '; e che il decreto sia dichiarato provvisoriamente esecutivo ai sensi dell\'art. 642 c.p.c., perché il credito è provato da un documento proveniente dal debitore' : ''}.</p>
    <p>Dichiara che il valore del procedimento, senza gli interessi, è di ${euro(i.capitale, 'somma')} e che il contributo unificato dovuto è di ${euro(c.contributo, 'contributo')}.</p>
    <p>Allega: 1) ${r.prova && ALLEGATI[r.prova] ? esc(ALLEGATI[r.prova]) : vuoto('prova scritta del credito')}; 2) messa in mora con la prova del ricevimento; 3) conto degli interessi; 4) ricevuta del contributo unificato; 5) documento d'identità.</p>
    ${i.righe?.length ? `<p>Conto degli interessi:</p>${prospetto(e)}` : ''}
    ${firma(r)}`;
}

/** Il documento in HTML per l'esito di valutaCredito e le risposte r; stringa vuota se non c'è o è bloccato. */
export function lettera(r, e, oggi = data(e.interessi?.al)) {
  const d = e.documento;
  if (!d || d.bloccato) return '';
  return { sollecito, mora, riconoscimento, ricorso }[d.tipo]?.(r, e, oggi) || '';
}
