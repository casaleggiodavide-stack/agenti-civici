// Le lettere di «Quanto pago di TARI»: istanza di rettifica o di annullamento in autotutela,
// richiesta di rimborso, dichiarazione di cessazione. I campi mancanti restano evidenziati, da completare.
// Nessun dato lascia il dispositivo: la lettera la firma e la manda la persona.

import { esc } from './comune/interfaccia.js';
import { fmtEur, lungo, ultimoGiornoRicorso } from './regole.js';
import { ERRORI } from './domande.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const giorno = (s, t) => (s ? esc(lungo(s)) : vuoto(t));
const euro = (n, t = 'importo') => (n === undefined || n === null || n === '' ? vuoto(t) : esc(fmtEur(Number(n))));
const ERR = Object.fromEntries(ERRORI);

export const TITOLI = {
  rettifica: 'Istanza di rettifica',
  autotutela: 'Istanza di annullamento in autotutela',
  rimborso: 'Richiesta di rimborso',
  cessazione: 'Dichiarazione di cessazione',
};

const tipoDi = (r, tipo) => (tipo === 'rettifica' && r.caso === 'accertamento' ? 'autotutela' : tipo);

export function oggetto(r, tipo) {
  const t = tipoDi(r, tipo);
  const anno = r.anno_tari ? ` ${r.anno_tari}` : '';
  const testi = {
    rettifica: `TARI${anno}: richiesta di rettifica degli importi addebitati`,
    autotutela: `TARI${anno}: istanza di annullamento in autotutela dell'avviso di accertamento`,
    rimborso: `TARI${anno}: richiesta di rimborso di somme versate e non dovute (art. 1, c. 164, l. 296/2006)`,
    cessazione: 'TARI: dichiarazione di cessazione dell\'occupazione dei locali (art. 1, cc. 684-685, l. 147/2013)',
  };
  return `${testi[t]}${r.riferimento ? ` - rif. ${r.riferimento}` : ''}`;
}

/** Destinatario: l'ufficio tributi del Comune, o il gestore per la tariffa corrispettiva. */
export function destinatario(r, comune) {
  if (r.chi_riscuote === 'gestore') return { nome: null, ufficio: 'Ufficio tariffe e rapporti con gli utenti', pec: null, gestore: true };
  return { nome: comune?.nome ? `Comune di ${comune.nome}` : null, ufficio: 'Ufficio Tributi - TARI', pec: comune?.pec || null, gestore: false };
}

const testa = (r, comune, tipo) => {
  const d = destinatario(r, comune);
  return `<p class="destra">Spett.le ${d.nome ? esc(d.nome) : vuoto(d.gestore ? 'nome del gestore dei rifiuti' : 'Comune di …')}<br>${esc(d.ufficio)}<br>PEC: ${d.pec ? esc(d.pec) : vuoto('PEC o indirizzo')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, tipo))}</p>`;
};
const chi = (r) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, nato/a a ${vuoto('luogo')} il ${vuoto('data di nascita')}, codice fiscale ${vuoto('codice fiscale')}, residente in ${vuoto('indirizzo di residenza')}, recapito per le comunicazioni ${v(r.recapito, 'PEC o email')}${r.riferimento ? `, codice utente / avviso n. ${esc(r.riferimento)}` : ''},`;
const casa = (r) => `abitazione in ${v(r.indirizzo, 'indirizzo della casa')}, dati catastali foglio ${vuoto('…')} particella ${vuoto('…')} subalterno ${vuoto('…')}`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;

function motivi(r) {
  const m = [];
  const t = r.tipo_errore;
  if (t === 'mq') m.push(`la superficie tassata è di ${v(r.mq_avviso, 'm² dell\'avviso')} m², mentre la superficie calpestabile dell'abitazione è di ${v(r.mq, 'm² veri')} m², come risulta dalla planimetria allegata (art. 1, commi 645 e 648, della legge 147/2013)`);
  if (t === 'occupanti') m.push(`sono stati considerati ${v(r.occupanti_avviso, 'occupanti dell\'avviso')} occupanti, mentre l'abitazione è occupata da ${v(r.componenti, 'occupanti veri')} persone dal ${vuoto('data')}`);
  if (t === 'riduzione') m.push(`non è stata applicata la riduzione prevista dal regolamento comunale TARI (art. ${vuoto('articolo')}) per ${r.compostaggio ? 'il compostaggio domestico (art. 1, comma 658, della legge 147/2013)' : vuoto('motivo della riduzione')}, richiesta il ${vuoto('data della domanda')}`);
  if (t === 'bonus') m.push('non è stato applicato il bonus sociale rifiuti (d.P.C.M. 21 gennaio 2025, n. 24, e delibera ARERA 355/2025/R/rif), pur avendo il nucleo familiare presentato la DSU con un ISEE entro la soglia e l\'utenza domestica intestata a un suo componente');
  if (t === 'non_servita') m.push(`l'abitazione si trova in una zona in cui la raccolta non è effettuata (il punto di raccolta più vicino dista circa ${vuoto('metri')} metri), per cui la TARI è dovuta in misura non superiore al 40 per cento della tariffa (art. 1, comma 657, della legge 147/2013)`);
  if (t === 'venduto') m.push(`dal ${giorno(r.data_cessazione, 'data')} il/la sottoscritto/a non possiede né detiene più l'immobile (${vuoto('rogito di vendita / verbale di riconsegna')}, allegato), per cui manca il presupposto del tributo per il periodo successivo (art. 1, comma 641, della legge 147/2013)`);
  if (t === 'gia_pagato') m.push(`l'importo richiesto risulta già versato il ${giorno(r.data_pagamento, 'data del pagamento')}, come da ricevuta allegata`);
  if (t === 'altro' || !t) m.push(vuoto('descrivi l\'errore'));
  return m;
}

export function lettera(r, tipo, comune = null) {
  const t = tipoDi(r, tipo);
  const T = testa(r, comune, tipo);
  const anno = r.anno_tari ? esc(String(r.anno_tari)) : vuoto('anno');

  if (t === 'rettifica') {
    return `${T}
      <p>${chi(r)} intestatario/a dell'utenza TARI relativa all'${casa(r)},</p>
      <p>premesso che nell'avviso di pagamento TARI ${anno} ${r.importo ? `(importo richiesto ${euro(r.importo)})` : ''}:</p>
      <ol>${motivi(r).map((m) => `<li>${m};</li>`).join('')}</ol>
      <p>CHIEDE</p>
      <p>la rettifica degli importi addebitati e il ricalcolo della TARI ${anno}, con l'aggiornamento dei dati dell'utenza anche per gli anni successivi e, per le somme eventualmente già versate e non dovute, l'accredito nel primo avviso utile o il rimborso, ai sensi degli articoli 16, 17 e 28 dell'allegato A alla delibera ARERA 15/2022/R/rif (TQRIF) e dell'art. 1, comma 164, della legge 296/2006.</p>
      <p>La presente vale anche come dichiarazione di variazione ai sensi dell'art. 1, comma 685, della legge 147/2013.</p>
      <p>Allega: copia dell'avviso; ${vuoto('planimetria / stato di famiglia / ricevute / altri documenti')}; copia del documento d'identità.</p>
      ${firma(r)}`;
  }

  if (t === 'autotutela') {
    const ricorso = r.data_notifica ? ultimoGiornoRicorso(r.data_notifica) : null;
    return `${T}
      <p>${chi(r)} destinatario/a dell'avviso di accertamento TARI ${anno} n. ${v(r.riferimento, 'numero dell\'avviso')}, notificato il ${giorno(r.data_notifica, 'data di notifica')}${r.importo ? `, per un importo di ${euro(r.importo)}` : ''}, relativo all'${casa(r)},</p>
      <p>rileva che l'avviso è illegittimo o infondato per i seguenti motivi:</p>
      <ol>${motivi(r).map((m) => `<li>${m};</li>`).join('')}</ol>
      <p>CHIEDE</p>
      <p>l'annullamento totale o parziale dell'avviso in autotutela, secondo il regolamento comunale e i principi degli articoli 10-quater e 10-quinquies della legge 212/2000 (Statuto dei diritti del contribuente), richiamati per gli enti locali dall'articolo 1, comma 3-bis, della stessa legge, e la sospensione della riscossione fino alla decisione.</p>
      <p>Il/La sottoscritto/a si riserva di proporre ricorso alla Corte di giustizia tributaria di primo grado nel termine di legge${ricorso ? ` (che scade il ${esc(lungo(ricorso))})` : ''}, che la presente istanza non sospende.</p>
      <p>Allega: copia dell'avviso; ${vuoto('documenti che provano l\'errore')}; copia del documento d'identità.</p>
      ${firma(r)}`;
  }

  if (t === 'rimborso') {
    return `${T}
      <p>${chi(r)} intestatario/a dell'utenza TARI relativa all'${casa(r)},</p>
      <p>premesso di aver versato il ${giorno(r.data_pagamento, 'data del pagamento')}, a titolo di TARI ${anno}, somme non dovute per ${euro(r.importo_rimborso, 'importo pagato in più')}, perché ${vuoto('pagamento doppio / importo superiore al dovuto / altro motivo')}, come risulta dalle ricevute allegate,</p>
      <p>CHIEDE</p>
      <p>ai sensi dell'art. 1, commi 164 e 165, della legge 296/2006, il rimborso di ${euro(r.importo_rimborso, 'importo')} con gli interessi dalla data del versamento, entro 180 giorni dalla presente, mediante accredito sul conto con IBAN ${vuoto('IBAN (scrivilo a mano)')} intestato a ${v(r.nome, 'nome e cognome')}.</p>
      <p>In mancanza di risposta, il/la sottoscritto/a si riserva di ricorrere alla Corte di giustizia tributaria contro il rifiuto tacito (art. 21, comma 2, del d.lgs. 546/1992).</p>
      <p>Allega: ricevute dei versamenti; copia dell'avviso; copia del documento d'identità.</p>
      ${firma(r)}`;
  }

  if (t === 'cessazione') {
    const motivo = { vendita: 'vendita dell\'immobile (rogito del …)', fine_affitto: 'cessazione della locazione e riconsegna delle chiavi', trasloco: 'trasferimento e rilascio dell\'abitazione, priva di mobili e di allacci', decesso: 'decesso dell\'intestatario dell\'utenza' }[r.motivo_cessazione];
    return `${T}
      <p>${chi(r)} intestatario/a dell'utenza TARI relativa all'${casa(r)}, superficie ${v(r.mq, 'm²')} m²,</p>
      <p>DICHIARA</p>
      <p>ai sensi dell'art. 1, commi 684 e 685, della legge 147/2013 e dell'art. 10 dell'allegato A alla delibera ARERA 15/2022/R/rif (TQRIF), di aver cessato il possesso e la detenzione dei locali dal ${giorno(r.data_cessazione, 'data')} per ${motivo ? esc(motivo).replace('…', vuoto('data')) : vuoto('motivo')}, come documentato da ${vuoto('rogito / verbale di riconsegna / disdetta delle utenze')}, e che ${vuoto('il nuovo occupante o proprietario è … / i locali sono vuoti')}.</p>
      <p>CHIEDE</p>
      <p>la chiusura dell'utenza con effetto dalla data indicata, il ricalcolo della TARI dovuta per l'anno in corso e il rimborso o l'accredito delle somme eventualmente versate per il periodo successivo.</p>
      <p>Allega: ${vuoto('copia del rogito o del verbale di riconsegna')}; copia del documento d'identità.</p>
      ${firma(r)}`;
  }
  return '';
}
