// Le lettere di «Troppi debiti: come uscirne»: richiesta dei propri dati alla Centrale dei rischi
// della Banca d'Italia, richiesta di accesso a un sistema di informazioni creditizie (CRIF e gli altri),
// proposta di piano di rientro a un creditore, richiesta di primo colloquio a un OCC.
// I campi mancanti restano evidenziati, da completare. Le lettere sono documenti della persona:
// nessun riferimento al sito. Nessun dato lascia il dispositivo.

import { esc } from './comune/interfaccia.js';
import { TIPI, SIC, rataProposta, conti, eur } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;
const v = (x, t) => (x === undefined || x === null || x === '' ? vuoto(t) : esc(String(x)));
const NOME_TIPO = Object.fromEntries(TIPI);
const NOME_SIC = Object.fromEntries(SIC);

export const TITOLI = {
  cr: 'Richiesta di accesso ai dati della Centrale dei rischi',
  sic: 'Richiesta di accesso ai dati personali (art. 15 del Regolamento UE 2016/679)',
  rientro: 'Proposta di piano di rientro',
  occ: 'Richiesta di primo colloquio per la composizione della crisi da sovraindebitamento',
};

/** A chi va la lettera. */
export function destinatario(r, tipo) {
  if (tipo === 'cr') return { nome: 'Banca d\'Italia, Filiale competente, Servizio Centrale dei rischi', pec: '' };
  if (tipo === 'sic') return { nome: r.sic_scelto ? `${NOME_SIC[r.sic_scelto]}, gestore del sistema di informazioni creditizie` : 'Gestore del sistema di informazioni creditizie', pec: '' };
  if (tipo === 'rientro') return { nome: r.creditore || 'Creditore', pec: r.creditore_recapito && /@/.test(r.creditore_recapito) ? r.creditore_recapito : '' };
  return { nome: r.occ_nome || 'Organismo di composizione della crisi', pec: r.occ_recapito && /@/.test(r.occ_recapito) ? r.occ_recapito : '' };
}

export function oggetto(r, tipo) {
  return `${TITOLI[tipo]}${tipo === 'rientro' && r.numero_contratto ? ` - contratto n. ${r.numero_contratto}` : ''}`;
}

const testa = (r, tipo) => {
  const d = destinatario(r, tipo);
  const dove = tipo === 'rientro' ? (r.creditore_recapito ? esc(r.creditore_recapito) : vuoto('PEC o indirizzo del creditore'))
    : tipo === 'occ' ? (r.occ_recapito ? esc(r.occ_recapito) : vuoto('PEC o email dell\'OCC'))
      : vuoto(tipo === 'cr' ? 'indirizzo della Filiale (oppure usa il servizio online)' : 'indirizzo dal sito del gestore');
  return `<p class="destra">Spett.le ${esc(d.nome)}<br>${dove}</p>
    <p class="oggetto">Oggetto: ${esc(oggetto(r, tipo))}</p>`;
};
const chi = (r, nascita = false) => `Il/La sottoscritto/a ${v(r.nome, 'nome e cognome')}${nascita ? `, nato/a a ${v(r.nascita, 'luogo e data di nascita')}` : ''}, codice fiscale ${v(r.codice_fiscale, 'codice fiscale')}, residente in ${v(r.indirizzo, 'indirizzo')}, recapito per le comunicazioni ${v(r.recapito, 'PEC, email o telefono')},`;
const firma = (r, allegati = []) => `<p>${v(r.comune_firma, 'luogo')}, ${vuoto('data')}</p><p class="destra">${v(r.nome, 'nome e cognome')}<br>${vuoto('firma')}</p>
  ${allegati.length ? `<p>Allegati:</p><ul>${allegati.map((a) => `<li>${a}</li>`).join('')}</ul>` : ''}`;

function cr(r) {
  return `${testa(r, 'cr')}
    <p>${chi(r, true)}</p>
    <p class="centro"><b>chiede</b></p>
    <p>di ricevere i dati a lui/lei riferiti registrati nella Centrale dei rischi, relativi alle ultime ${vuoto('numero')} segnalazioni mensili (o al periodo dal ${vuoto('mese e anno')} al ${vuoto('mese e anno')}), comprese le informazioni sugli intermediari che hanno effettuato le segnalazioni.</p>
    <p>Chiede che la risposta sia inviata al recapito sopra indicato.</p>
    ${firma(r, ['copia di un documento d\'identità in corso di validità', 'copia del codice fiscale'])}`;
}

function sic(r) {
  return `${testa(r, 'sic')}
    <p>${chi(r, true)}</p>
    <p class="centro"><b>chiede</b></p>
    <p>ai sensi dell'art. 15 del Regolamento (UE) 2016/679, di sapere se nel sistema di informazioni creditizie da Voi gestito sono registrati dati che lo/la riguardano e, in tal caso, di ricevere:</p>
    <ul>
      <li>copia dei dati registrati (richieste e rapporti di credito, importi, rate, eventuali ritardi o mancati pagamenti);</li>
      <li>l'indicazione dei partecipanti che li hanno comunicati e di quelli a cui sono stati comunicati;</li>
      <li>i tempi di conservazione di ciascun dato;</li>
      <li>le informazioni sull'eventuale uso di sistemi di punteggio (credit scoring) e sulla loro logica.</li>
    </ul>
    <p>Ricorda che la risposta è gratuita e va data senza ingiustificato ritardo e comunque entro un mese dal ricevimento della richiesta (art. 12, paragrafi 3 e 5, del Regolamento).</p>
    ${firma(r, ['copia di un documento d\'identità in corso di validità'])}`;
}

function rientro(r) {
  const c = conti(r);
  const tipo = r.rientro_tipo;
  const x = c.perTipo.find((p) => p.tipo === tipo);
  const p = rataProposta(r, tipo, c);
  return `${testa(r, 'rientro')}
    <p>${chi(r)}</p>
    <p>in relazione al contratto n. ${v(r.numero_contratto, 'numero del contratto o della pratica')} (${esc((NOME_TIPO[tipo] || 'debito').toLowerCase())}), sul quale risulta un debito residuo di ${x?.residuo ? esc(eur(x.residuo)) : vuoto('importo residuo')},</p>
    <p class="centro"><b>premesso che</b></p>
    <p>la propria situazione economica non consente oggi di pagare regolarmente tutte le rate: le entrate della famiglia sono di ${c.redditoMese !== null ? esc(eur(c.redditoMese)) : vuoto('importo')} al mese, le spese essenziali di ${c.spese !== null ? esc(eur(c.spese)) : vuoto('importo')} e le rate di tutti i debiti di ${c.rate ? esc(eur(c.rate)) : vuoto('importo')};</p>
    <p>intende pagare il debito e chiede di farlo in modo sostenibile, trattando tutti i creditori in proporzione,</p>
    <p class="centro"><b>propone</b></p>
    <p>di pagare il debito con rate mensili di ${p ? esc(eur(p.rata)) : vuoto('importo della rata')}${p?.mesi ? `, per ${esc(String(p.mesi))} mesi` : ''}, a partire dal ${vuoto('data della prima rata')}, con la sospensione di interessi di mora, penali e spese di recupero per tutta la durata del piano, e chiede di non procedere a segnalazioni negative o azioni di recupero finché il piano è rispettato.</p>
    <p>Chiede una risposta scritta entro 30 giorni e, in caso di accordo, il piano firmato con il dettaglio delle rate. Si riserva, se il piano non sarà possibile, di rivolgersi a un Organismo di composizione della crisi da sovraindebitamento (d.lgs. 14/2019).</p>
    ${firma(r, ['documentazione delle entrate (buste paga, cedolino della pensione o dichiarazione dei redditi)'])}`;
}

function occ(r) {
  const c = conti(r);
  return `${testa(r, 'occ')}
    <p>${chi(r)}</p>
    <p class="centro"><b>chiede</b></p>
    <p>un primo colloquio per valutare la propria situazione di sovraindebitamento e l'eventuale accesso a una delle procedure previste dal Codice della crisi d'impresa e dell'insolvenza (d.lgs. 14/2019): ristrutturazione dei debiti del consumatore, concordato minore, liquidazione controllata o esdebitazione del debitore incapiente.</p>
    <p>Riassume la situazione: entrate della famiglia ${c.redditoMese !== null ? esc(eur(c.redditoMese)) : vuoto('importo')} al mese, spese essenziali ${c.spese !== null ? esc(eur(c.spese)) : vuoto('importo')}, rate di tutti i debiti ${c.rate ? esc(eur(c.rate)) : vuoto('importo')} al mese, debiti complessivi ${c.residui ? esc(eur(c.residui)) : vuoto('importo')}.</p>
    <p>Chiede di conoscere i documenti da portare e il preventivo dei compensi dell'Organismo.</p>
    ${firma(r)}`;
}

/** Il testo della lettera in HTML. */
export function lettera(r, tipo) {
  return { cr, sic, rientro, occ }[tipo]?.(r) || '';
}
