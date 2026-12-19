// Le lettere di «Leggo la mia busta paga». I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';
import { data } from './comune/date.js';
import { MESI, P } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const euro = (n) => esc(Number(n).toLocaleString('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' }));

export const TITOLI = {
  chiarimenti: 'Richiesta di chiarimenti sulla busta paga',
  correzione: 'Richiesta di correzione della busta paga e di pagamento delle differenze',
  consegna: 'Richiesta di consegna della busta paga (legge 5 gennaio 1953, n. 4)',
};

/** Quale lettera proporre: quella scelta, oppure i chiarimenti. */
export const tipoLettera = (r) => (TITOLI[r.lettera] ? r.lettera : 'chiarimenti');

const periodo = (r) => (r.b_mese ? `${MESI[Number(r.b_mese) - 1]} ${r.b_anno || P.anno}` : null);

export function oggetto(r) {
  const p = periodo(r);
  return `${TITOLI[tipoLettera(r)]}${p ? ` - ${p}` : ''}`;
}

/** Il testo della lettera in HTML, dall'esito di valutaBusta e dalle risposte r. */
export function lettera(r, e) {
  const tipo = tipoLettera(r);
  const mese = v(periodo(r), 'mese e anno');
  const k = e?.controllo;
  const righe = (k?.diverse || []).filter((x) => x.visto !== null && x.atteso !== null)
    .map((x) => `<li>${esc(x.nome)}: in busta ${euro(x.visto)}; secondo il mio conto circa ${euro(x.atteso)}.</li>`);
  if (k && !k.chiude) righe.push(`<li>Netto: in busta ${euro(k.netto)}; dalla somma delle voci risulta circa ${euro(k.calcolato)}.</li>`);
  const punti = `${r.errore ? `<p>${esc(r.errore).replace(/\n+/g, '<br>')}</p>` : ''}${righe.length ? `<ul>${righe.join('')}</ul>` : ''}${!r.errore && !righe.length ? `<p>${vuoto('che cosa non torna: la voce, l\'importo in busta e quello che ti aspettavi')}</p>` : ''}`;
  const testa = `<p class="destra">Spett.le ${v(r.datore, 'datore di lavoro')}<br>${v(r.sede_datore, 'sede del datore')}<br>PEC: ${v(r.pec_datore, 'PEC del datore')}</p>
  <p class="oggetto">Oggetto: ${esc(oggetto(r))}</p>`;
  const chi = `Il/la sottoscritto/a ${v(r.nome, 'nome e cognome')}, alle vostre dipendenze con mansione di ${v(r.mansione, 'mansione e livello')},`;
  const firma = `<p>Chiedo di ricevere la risposta a ${v(r.recapito, 'PEC o email')}.</p><p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;

  if (tipo === 'consegna') {
    return `${testa}
      <p>${chi} premesso che non ha ricevuto la busta paga relativa a ${mese},</p>
      <p>CHIEDE</p>
      <p>la consegna del prospetto di paga di ${mese}${r.b_mese ? '' : ` e di ${vuoto('altri mesi, se mancano')}`}, entro ${vuoto('numero')} giorni dal ricevimento della presente.</p>
      <p>Ricorda che gli articoli 1 e 3 della legge 5 gennaio 1953, n. 4, obbligano il datore di lavoro a consegnarlo nel momento in cui paga la retribuzione, con tutti gli elementi che la compongono e le singole trattenute, e che l'articolo 5 prevede una sanzione amministrativa per la mancata o ritardata consegna.</p>
      ${firma}`;
  }
  if (tipo === 'correzione') {
    return `${testa}
      <p>${chi} esaminata la busta paga di ${mese}, rileva quanto segue:</p>
      ${punti}
      <p>CHIEDE</p>
      <p>la verifica e la correzione della busta paga e il pagamento delle differenze dovute, entro ${vuoto('numero')} giorni dal ricevimento della presente, con gli interessi legali e la rivalutazione monetaria (art. 429 c.p.c.) e con il versamento dei contributi corrispondenti.</p>
      <p>La presente vale come costituzione in mora ai sensi dell'art. 1219 c.c. e interrompe la prescrizione ai sensi dell'art. 2943 c.c.</p>
      <p>In mancanza, si riserva di rivolgersi all'organizzazione sindacale, all'Ispettorato territoriale del lavoro e al giudice del lavoro.</p>
      ${firma}`;
  }
  return `${testa}
      <p>${chi} ha esaminato la busta paga di ${mese} e non riesce a ricostruire questi importi:</p>
      ${punti}
      <p>CHIEDE</p>
      <p>di sapere per iscritto come sono stati calcolati, con il dettaglio delle trattenute e degli eventuali conguagli, entro ${vuoto('numero')} giorni dal ricevimento della presente.</p>
      <p>Ricorda che la busta paga deve indicare distintamente gli elementi della retribuzione e le singole trattenute (art. 1 della legge 5 gennaio 1953, n. 4) e corrispondere alle registrazioni del datore di lavoro (art. 2).</p>
      <p>Se dalla verifica risultano somme non pagate, la presente vale anche come richiesta di pagamento delle differenze, ai sensi degli articoli 1219 e 2943 c.c.</p>
      ${firma}`;
}
