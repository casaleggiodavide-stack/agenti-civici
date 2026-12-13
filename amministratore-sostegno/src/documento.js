// I documenti di «Amministratore di sostegno»: il ricorso al giudice tutelare, la lettera ai
// servizi sociali, l'elenco dei documenti da allegare e la bozza di designazione anticipata.
// I campi che mancano restano tra [parentesi quadre], evidenziati, da completare a mano.
// I documenti sono della persona: non portano il nome del sito.

import { esc } from './comune/interfaccia.js';
import { QUALITA, BISOGNI, CONDIZIONI } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">[${esc(t)}]</span>`;
const v = (x, t) => (x === undefined || x === null || String(x).trim() === '' ? vuoto(t) : esc(String(x)));
const righe = (x) => String(x || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);

export const TITOLI = {
  ricorso: 'Il ricorso al giudice tutelare',
  allegati: 'L\'elenco dei documenti da allegare',
  servizi: 'La lettera ai servizi sociali',
  designazione: 'La bozza di designazione da portare al notaio',
};

export function oggetto(tipo, r = {}) {
  const chi = r.persona_nome ? ` di ${r.persona_nome}` : '';
  if (tipo === 'ricorso') return `Ricorso per la nomina di un amministratore di sostegno${chi}`;
  if (tipo === 'servizi') return ['altro', 'affine_lontano'].includes(r.chi) ? `Segnalazione: persona${chi ? chi.replace(' di', '') : ''} che non riesce più a curare i propri interessi` : `Richiesta di relazione sociale per il ricorso di amministrazione di sostegno${chi}`;
  if (tipo === 'designazione') return 'Designazione anticipata dell\'amministratore di sostegno (art. 408 c.c.)';
  return 'Documenti da allegare al ricorso';
}

const tribunale = (t) => (t ? esc(t.nome.replace(/^Tribunale/, 'Tribunale')) : vuoto('Tribunale di …'));
const persona = (r) => `${v(r.persona_nome, 'nome e cognome della persona')}, nato/a a ${v(r.persona_nascita, 'luogo e data di nascita')}, codice fiscale ${v(r.persona_cf, 'codice fiscale')}, residente in ${v(r.persona_indirizzo, 'indirizzo di residenza')}`;
const tu = (r) => `${v(r.nome, 'nome e cognome')}, nato/a a ${v(r.nascita, 'luogo e data di nascita')}, codice fiscale ${v(r.codice_fiscale, 'codice fiscale')}, residente in ${v(r.indirizzo, 'indirizzo')}, recapiti ${v(r.recapito, 'telefono ed email o PEC')}`;
const firma = (r) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>`;

/** L'elenco dei documenti (dall'esito) come lista HTML. */
const listaAllegati = (esito) => `<ol>${(esito?.documenti || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ol>`;

function ricorso(r, esito) {
  const t = esito?.tribunale;
  const proprio = r.chi === 'se_stesso';
  const condizione = CONDIZIONI[r.condizione] ? CONDIZIONI[r.condizione].toLowerCase() : null;
  const capacita = { si: 'pur comprendendo, non riesce a provvedere da sé ai propri interessi', a_volte: 'ha una capacità di comprendere che va e viene', no: 'non è più in grado di comprendere né di esprimere la propria volontà' }[r.capisce];
  const fatti = righe(r.fatti);
  const familiari = righe(r.familiari);
  const bisogni = Object.keys(BISOGNI).filter((k) => r[k] === true);
  const poteri = (esito?.poteri || []).map((p) => `<li>${esc(p.testo)};</li>`).join('');
  const proposto = r.proposto === 'ricorrente' ? 'il/la sottoscritto/a ricorrente'
    : ['familiare', 'designato'].includes(r.proposto) ? v(r.proposto_nome, 'nome, cognome e indirizzo della persona proposta')
    : 'la persona idonea che il Giudice riterrà di scegliere';
  const sede = t?.sede ? ` (${esc(t.sede.nome.split(' - ')[1] || t.sede.nome)})` : '';
  return `<p class="destra"><b>AL GIUDICE TUTELARE<br>DEL ${tribunale(t).toUpperCase()}${sede}</b><br>Cancelleria della volontaria giurisdizione</p>
    <p class="oggetto">Oggetto: ricorso per la nomina di un amministratore di sostegno (artt. 404 e seguenti del codice civile; artt. 473-bis e 473-bis.58 del codice di procedura civile)</p>
    <p>Il/La sottoscritto/a ${tu(r)},${proprio ? ' in proprio,' : ` in qualità di ${esc(QUALITA[r.chi] || '') || vuoto('legame con la persona')} di`}</p>
    ${proprio ? '' : `<p>${persona(r)}${r.persona_dimora ? `, con dimora abituale in ${esc(r.persona_dimora)}` : ''},</p>`}
    <p class="centro"><b>ESPONE</b></p>
    <ol>
      <li>che ${proprio ? 'il/la sottoscritto/a' : 'la persona sopra indicata'}, per effetto di ${condizione ? esc(condizione) : vuoto('malattia o condizione')}, si trova nell'impossibilità, ${r.capisce === 'si' ? 'parziale' : 'anche parziale'}, di provvedere ai propri interessi${capacita ? `: ${esc(capacita)}` : ''}, come risulta dalla documentazione medica allegata;</li>
      ${fatti.length ? fatti.map((f) => `<li>${esc(f)};</li>`).join('') : `<li>${vuoto('i fatti, in poche righe: da quando, cosa non riesce più a fare, cosa è successo')};</li>`}
      ${bisogni.length ? `<li>che occorre in particolare: ${bisogni.map((b) => esc(BISOGNI[b][0])).join('; ')};</li>` : ''}
      ${r.urgente === true ? `<li>che vi è urgenza di provvedere perché ${vuoto('cosa scade e quando')};</li>` : ''}
      ${r.procura === 'generale' || r.procura === 'speciale' ? `<li>che ${proprio ? 'il/la sottoscritto/a ha' : 'la persona ha'} rilasciato in passato una procura a ${vuoto('nome del procuratore')}, di cui si allega copia;</li>` : ''}
      ${r.designato === true ? `<li>che ${proprio ? 'il/la sottoscritto/a ha' : 'la persona ha'} designato quale amministratore di sostegno ${vuoto('nome')}, con atto del notaio ${vuoto('nome del notaio, data e repertorio')}, che si allega (art. 408 c.c.);</li>` : ''}
      ${r.servizi_seguono === true ? `<li>che la persona è seguita da ${v(r.servizi_ufficio, 'servizio sociale o sanitario')};</li>` : ''}
      <li>che i familiari e i conviventi da indicare ai sensi dell'art. 407 c.c. sono:${familiari.length ? `<br>${familiari.map((f) => esc(f)).join('<br>')}` : `<br>${vuoto('coniuge o convivente: nome, indirizzo')}<br>${vuoto('figli: nome, indirizzo')}<br>${vuoto('genitori e fratelli: nome, indirizzo')}`};</li>
      <li>che non sono pendenti altri procedimenti relativi alla stessa persona ${vuoto('oppure: indicare quali')};</li>
    </ol>
    <p class="centro"><b>CHIEDE</b></p>
    <p>che il Giudice tutelare, sentita personalmente la persona${r.si_sposta === false ? ' nel luogo in cui si trova, poiché non è in grado di recarsi in tribunale (art. 407, secondo comma, c.c.)' : ''}, voglia nominare amministratore di sostegno ${proprio ? 'del/della sottoscritto/a' : 'della persona sopra indicata'} ${proposto}, a tempo ${vuoto('indeterminato / determinato fino al …')}, con i seguenti poteri:</p>
    <ul>${poteri || `<li>${vuoto('gli atti che l\'amministratore dovrà compiere in nome e per conto della persona')};</li>`}
      <li>gli altri atti che il Giudice riterrà utili, fermo restando che la persona conserva la capacità di compiere gli atti della vita quotidiana (art. 409 c.c.).</li></ul>
    ${r.urgente === true ? '<p>Chiede inoltre, data l\'urgenza, che il Giudice adotti i provvedimenti urgenti per la cura della persona e del patrimonio e, se necessario, nomini un amministratore di sostegno provvisorio (art. 405, quarto comma, c.c.).</p>' : ''}
    <p>Dichiara che il presente procedimento è esente dal contributo unificato ai sensi dell'art. 10, comma 3, del d.P.R. 115/2002, trattandosi di procedimento in materia di amministrazione di sostegno (libro II, titolo IV-bis, capo III, sezione III, del codice di procedura civile).</p>
    <p>Chiede che le comunicazioni siano inviate a: ${v(r.recapito, 'email o PEC')}.</p>
    <p>Allega:</p>
    ${listaAllegati(esito)}
    ${firma(r)}`;
}

function allegati(r, esito) {
  return `<p class="oggetto">Documenti da allegare al ricorso per l'amministrazione di sostegno${r.persona_nome ? ` di ${esc(r.persona_nome)}` : ''}</p>
    <p>Porta l'originale del ricorso firmato e una copia per te, da farti timbrare. Alcuni tribunali chiedono altre copie o moduli propri: controlla la pagina del tribunale o chiedi in cancelleria.</p>
    ${listaAllegati(esito)}`;
}

function servizi(r, esito) {
  const segnala = ['altro', 'affine_lontano'].includes(r.chi);
  const t = esito?.tribunale;
  return `<p class="destra">Spett.le ${v(r.servizi_ufficio, 'Servizi sociali del Comune di …, indirizzo o PEC')}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto('servizi', r))}</p>
    <p>Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}, recapiti ${v(r.recapito, 'telefono ed email')}, ${segnala ? 'con riferimento a' : `${esc(QUALITA[r.chi] || 'familiare')} di`} ${persona(r)}${r.persona_dimora ? `, che vive in ${esc(r.persona_dimora)}` : ''},</p>
    ${segnala
      ? `<p>segnala che la persona, a quanto gli/le risulta, non riesce più a curare i propri interessi: ${righe(r.fatti).length ? righe(r.fatti).map((f) => esc(f)).join('; ') : vuoto('cosa hai visto, da quando')}.</p>
    <p>Chiede a codesto servizio di valutare la situazione e, se lo ritiene opportuno, di presentare ricorso al giudice tutelare per la nomina di un amministratore di sostegno o di darne notizia al pubblico ministero, come prevede l'art. 406, terzo comma, del codice civile.</p>`
      : `<p>comunica che intende presentare ricorso al giudice tutelare${t ? ` del ${esc(t.nome)}` : ''} per la nomina di un amministratore di sostegno (artt. 404 e seguenti del codice civile).</p>
    <p>Chiede a codesto servizio, che conosce la situazione della persona, una relazione sociale aggiornata da allegare al ricorso: condizioni di vita, autonomia, rete familiare, servizi e aiuti in corso. Se il servizio lo ritiene opportuno, può presentare il ricorso direttamente o darne notizia al pubblico ministero (art. 406, terzo comma, c.c.).</p>
    <p>Resta disponibile per un colloquio.</p>`}
    ${firma(r)}`;
}

function designazione(r) {
  const desideri = righe(r.desideri);
  return `<p class="oggetto">${esc(oggetto('designazione', r))}</p>
    <p><i>Bozza da portare al notaio: la designazione vale solo come atto pubblico o scrittura privata autenticata.</i></p>
    <p>Il/La sottoscritto/a ${tu(r)},</p>
    <p>in previsione di una propria eventuale futura incapacità, ai sensi dell'art. 408, secondo comma, del codice civile,</p>
    <p class="centro"><b>DESIGNA</b></p>
    <p>quale proprio amministratore di sostegno ${v(r.scelto_nome, 'nome, cognome, luogo e data di nascita della persona scelta')}${r.scelto_riserva ? `, e, nel caso in cui questi non possa o non voglia assumere l'incarico, ${esc(r.scelto_riserva)}` : ''}.</p>
    ${desideri.length ? `<p>Chiede che l'amministratore e il Giudice tutelare tengano conto dei seguenti desideri:</p><ul>${desideri.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : `<p>Chiede che si tenga conto dei seguenti desideri: ${vuoto('dove vuoi vivere, chi vuoi vicino, come usare i tuoi soldi, cosa non vuoi')}.</p>`}
    <p>Si riserva di revocare questa designazione nelle stesse forme (art. 408, quarto comma, c.c.).</p>
    ${firma(r)}`;
}

/** Il documento in HTML, pronto da completare e firmare. tipo: 'ricorso' | 'allegati' | 'servizi' | 'designazione'. */
export function documento(tipo, r = {}, esito = null) {
  if (tipo === 'ricorso') return ricorso(r, esito);
  if (tipo === 'allegati') return allegati(r, esito);
  if (tipo === 'servizi') return servizi(r, esito);
  if (tipo === 'designazione') return designazione(r);
  return '';
}
