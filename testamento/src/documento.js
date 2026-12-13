// I documenti di «Fare testamento»: la traccia di un testamento olografo da ricopiare
// interamente a mano (stampata non vale), il promemoria per il notaio e il promemoria di
// cosa elencare. Gli spazi da riempire restano evidenziati: nomi e beni li scrivi tu, a mano.
// Nessun dato personale passa di qui.

import { esc } from './comune/interfaccia.js';
import { legittima, massimo, famiglia, fr, aParole } from './regole.js';

const vuoto = (t) => `<span class="campo-vuoto">${esc(t)}</span>`;

export const TITOLI = {
  olografo: 'La traccia del testamento olografo',
  notaio: 'Il promemoria per il notaio',
  promemoria: 'Il promemoria di cosa elencare',
};

export const AVVERTENZE = [
  'Va ricopiato tutto a mano da te, dall\'inizio alla fine, con la tua grafia. Stampato, scritto al computer o da un\'altra persona, anche solo in parte, non vale (art. 602 e 606 del codice civile).',
  'Scrivi la data completa, giorno, mese e anno, e firma alla fine, dopo l\'ultima disposizione.',
  'Non firmare questo foglio stampato e non scriverci sopra: è solo una traccia.',
  'Un testamento per persona: due coniugi non possono scriverlo insieme nello stesso foglio (art. 589).',
  'Scrivi chiaro: nomi e cognomi completi delle persone, e i beni in modo che si riconoscano (indirizzo della casa, banca del conto).',
  'Niente password, PIN o codici nel testamento: dopo la morte lo leggono gli eredi e il notaio ne fa copie.',
  'Se cambi idea, scrivine uno nuovo con la data nuova; per sicurezza distruggi quello vecchio.',
];

/** Le righe con le quote, secondo lo scopo e la famiglia. */
function eredi(s) {
  const f = famiglia(s);
  const l = legittima(f);
  const coniugeNome = f.coppia === 'unione_civile' ? 'nome e cognome della parte dell\'unione civile' : 'nome e cognome del coniuge';
  const riga = (chi, quota) => `${vuoto(chi)} per ${quota}`;
  const ok = !l.mancano.length;
  const qC = ok ? l.righe.find((r) => r.chi === 'coniuge') : null;
  const qF = ok ? l.righe.find((r) => r.chi === 'figli') : null;
  if (s.scopo === 'coniuge' && ok && f.coniuge) {
    const m = massimo(f, 'coniuge');
    if (!qF) return `<p>Nomino mio erede ${riga(coniugeNome, m.parole === 'tutto' ? 'l\'intero' : m.parole)} del mio patrimonio${m.valore < 1 ? `, e per il resto ${vuoto('nomi e cognomi degli altri eredi')}` : ''}.</p>`;
    return `<p>Nomino miei eredi ${riga(coniugeNome, m.parole)} del mio patrimonio e i miei figli ${vuoto('nomi e cognomi dei figli')} per la parte restante, in parti uguali tra loro.</p>`;
  }
  if (s.scopo === 'figlio' && ok && f.figli > 0) {
    const m = massimo(f, 'figlio');
    const altri = f.figli > 1 ? `, ciascuno degli altri miei figli ${vuoto('nomi e cognomi')} per ${aParole(fr(...qF.ciascuno.split('/').map(Number)))}` : '';
    return `<p>Nomino miei eredi: ${riga('nome e cognome del figlio o della figlia', m.parole)} del mio patrimonio${altri}${qC ? `, ${riga(coniugeNome, qC.totale_parole)}` : ''}.</p>`;
  }
  if (s.scopo === 'convivente' || s.scopo === 'terzi') {
    const chi = s.scopo === 'convivente' ? 'nome e cognome del convivente' : 'nome e cognome, o nome dell\'ente con la sua sede';
    return `<p>Lascio a titolo di legato a ${vuoto(chi)} ${vuoto('il bene o la somma, per esempio: la somma di … euro, oppure l\'appartamento in via …')}.</p>
      <p>Per tutto il resto del mio patrimonio nomino miei eredi ${vuoto('nomi e cognomi')} ${vuoto('in parti uguali, oppure: per le quote di …')}.</p>`;
  }
  if (s.scopo === 'dividere') {
    return `<p>Nomino miei eredi ${vuoto('nomi e cognomi di tutti gli eredi, compresi coniuge e figli')} ${vuoto('in parti uguali, oppure: per le quote di …')}.</p>
      <p>Divido io i miei beni tra loro così: a ${vuoto('nome e cognome')} assegno ${vuoto('il bene, per esempio l\'appartamento in via …')}; a ${vuoto('nome e cognome')} assegno ${vuoto('il bene, per esempio il conto presso la banca …')}.</p>`;
  }
  return `<p>Nomino miei eredi ${vuoto('nomi e cognomi')} ${vuoto('in parti uguali, oppure: per le quote di …')}.</p>`;
}

/** La traccia di un testamento olografo. Va ricopiata a mano: stampata non vale. */
export function traccia(s = {}) {
  const parti = [
    `<p class="oggetto">Testamento</p>`,
    `<p>Io sottoscritto/a ${vuoto('nome e cognome')}, nato/a a ${vuoto('luogo di nascita')} il ${vuoto('data di nascita')}, dispongo con questo testamento delle mie sostanze per il tempo in cui avrò cessato di vivere.</p>`,
    `<p>Revoco ogni mio precedente testamento.</p>`,
    eredi(s),
  ];
  if (s.esecutore === true) parti.push(`<p>Nomino esecutore testamentario ${vuoto('nome e cognome')} e, se non può o non vuole accettare, ${vuoto('nome e cognome di un sostituto')}.</p>`);
  if (s.figli_minori === true) parti.push(`<p>Se alla mia morte i miei figli saranno minorenni, indico come loro tutore ${vuoto('nome e cognome')}.</p>`);
  parti.push(`<p>${vuoto('luogo')}, ${vuoto('giorno, mese e anno, per esteso')}</p>`, `<p class="destra">${vuoto('firma: nome e cognome')}</p>`);
  return parti.join('\n');
}

/** Il promemoria da portare al notaio per un testamento pubblico. */
export function perIlNotaio(s = {}) {
  const f = famiglia(s);
  const l = legittima(f);
  const righe = [
    `<p class="oggetto">Promemoria per il testamento dal notaio</p>`,
    `<p>Porta un documento d'identità e il codice fiscale. Il testamento pubblico si fa davanti al notaio e a due testimoni: chiedi prima se li trova lui o se devi portarli tu, e quanto costa.</p>`,
    `<ol>
      <li>La mia famiglia: ${vuoto('coniuge o parte dell\'unione civile, figli, genitori, fratelli')}.</li>
      <li>Cosa voglio: ${vuoto('chi deve ricevere cosa')}.</li>
      ${l.disponibile ? `<li>Secondo i calcoli, la quota di cui posso disporre liberamente è ${esc(l.disponibile_parole)} del patrimonio: lo verifico con il notaio.</li>` : ''}
      <li>Donazioni già fatte: ${vuoto('a chi, cosa, quando')}.</li>
      <li>Domande da fare: ${vuoto('per esempio: come lascio la casa al coniuge e il resto ai figli?')}.</li>
    </ol>`,
  ];
  if (s.esecutore === true) righe.push(`<p>Voglio nominare esecutore testamentario ${vuoto('nome e cognome')}.</p>`);
  if (s.figli_minori === true) righe.push(`<p>Voglio indicare un tutore per i figli minorenni: ${vuoto('nome e cognome')}.</p>`);
  return righe.join('\n');
}

const VOCI = [
  ['Case e terreni', 'Indirizzo, Comune, dati catastali (foglio, particella, subalterno: sono nella visura), quanta parte è tua, eventuale mutuo.'],
  ['Conti, libretti e depositi', 'Banca o Poste e filiale, se il conto è cointestato e con chi. I numeri di conto e i codici non scriverli qui.'],
  ['Titoli e investimenti', 'Dove sono depositati (banca, intermediario) e che tipo di investimento.'],
  ['Polizze vita', 'Compagnia, numero della polizza, chi hai indicato come beneficiario. Controlla che il beneficiario sia ancora quello che vuoi.'],
  ['Cassetta di sicurezza', 'Banca e filiale, dove si trova la chiave.'],
  ['Auto, moto, barche', 'Modello e targa.'],
  ['Impresa e quote di società', 'Nome dell\'impresa o della società, quote, chi conosce l\'attività.'],
  ['Crediti e debiti', 'Chi ti deve soldi e a chi li devi: mutui, prestiti, finanziamenti, garanzie firmate per altri.'],
  ['Oggetti di valore e ricordi', 'Gioielli, quadri, collezioni, e a chi vorresti che andassero.'],
  ['La vita digitale', 'L\'elenco degli account (email, social, archivi di foto, abbonamenti) e dove si trovano le credenziali, per esempio un gestore di password con l\'accesso di emergenza o una busta chiusa dal notaio. Le password non scriverle qui e non metterle nel testamento. Per ogni servizio online puoi anche lasciare scritto, al fornitore, se vietare o permettere l\'accesso ai tuoi dati dopo la morte.'],
  ['Le persone da avvisare', 'Chi sa dove si trova il testamento, il notaio a cui lo hai lasciato, chi hai nominato esecutore.'],
  ['Desideri non economici', 'Il tutore per i figli minori, le volontà sul funerale, a chi lasciare gli animali.'],
];

/** Il promemoria di cosa elencare: solo le voci, da compilare su carta. */
export function promemoria() {
  return `<p class="oggetto">Promemoria: cosa elencare per chi resta</p>
    <p>Compila questo elenco su carta e tienilo con il testamento, o dallo a una persona di fiducia. Non serve scriverlo nel testamento: serve a chi dovrà ritrovare tutto.</p>
    <ol>${VOCI.map(([t, d]) => `<li><b>${esc(t)}</b>. ${esc(d)}<br>${vuoto('da compilare a mano')}</li>`).join('')}</ol>`;
}

export function documento(tipo, s = {}) {
  if (tipo === 'notaio') return perIlNotaio(s);
  if (tipo === 'promemoria') return promemoria(s);
  return traccia(s);
}
