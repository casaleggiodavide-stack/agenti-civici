// L'elenco dei documenti da preparare per la DSU, secondo le risposte. Da stampare o portare al CAF.
// Nessun dato personale: solo cosa cercare, non i valori.

import { esc } from './comune/interfaccia.js';

/** Le voci dell'elenco: [titolo, dettaglio]. */
export function vociDocumenti(r = {}) {
  const anno = Number(r.anno || 2027);
  const redditi = anno - 2, prima = anno - 1;
  const v = [
    ['Documento d\'identità e codice fiscale di chi firma', 'E i codici fiscali di tutte le persone del nucleo.'],
    [`Redditi del ${redditi} di ogni componente`, `Certificazione Unica ${redditi + 1} o dichiarazione dei redditi (730 o Redditi PF) presentata nel ${redditi + 1}. Con la DSU precompilata arrivano dagli archivi.`],
    [`Conti, carte con IBAN e libretti al 31 dicembre ${redditi}`, 'Per ogni rapporto: saldo al 31 dicembre e giacenza media annua (li dà la banca o la posta).'],
    [`Titoli, fondi, polizze e altri investimenti al 31 dicembre ${redditi}`, 'L\'estratto del dossier titoli o della polizza. Titoli di Stato, buoni e libretti postali fino a 50.000 € in tutto non contano nell\'ISEE.'],
    ['Targhe di auto, moto da 500 cc in su e imbarcazioni', 'Intestate a qualcuno del nucleo alla data della DSU.'],
  ];
  if (r.casa === 'proprieta' || Number(r.altri_rendita) > 0 || Number(r.altri_valore) > 0) {
    v.push(['Visure catastali degli immobili', 'Per rendita e categoria di ogni immobile, anche all\'estero.']);
    v.push([`Mutuo residuo al 31 dicembre ${redditi}`, 'La dichiarazione della banca con il debito che restava.']);
  }
  if (r.casa === 'affitto') v.push([`Contratto d'affitto registrato e canone del ${prima}`, 'Servono gli estremi di registrazione.']);
  if (Number(r.disabili) > 0) v.push(['Certificazioni di disabilità', 'Verbale dell\'INPS o della commissione medica, con la data e l\'ente che l\'ha rilasciato.']);
  if (Number(r.mantenimento_ricevuto) > 0 || Number(r.mantenimento_versato) > 0) v.push(['Sentenza o accordo sugli assegni di mantenimento', 'E le prove dei pagamenti fatti o ricevuti.']);
  if (Number(r.autonomo) > 0 || Number(r.forfettari) > 0) v.push(['Per chi ha una partita IVA o quote di società', 'Patrimonio netto o rimanenze e beni ammortizzabili dell\'ultimo bilancio o dei registri.']);
  if (r.evento && r.evento !== 'nessuno') v.push(['Per l\'ISEE corrente', 'Lettera di licenziamento, fine contratto, sospensione o chiusura della partita IVA; buste paga, compensi o indennità degli ultimi 12 mesi (o degli ultimi 2).']);
  return v;
}

/** L'elenco in HTML, per il foglio da stampare. */
export function documenti(r = {}) {
  const anno = Number(r.anno || 2027);
  return `<p class="oggetto">Documenti per la DSU del ${anno}</p>
  <ol>${vociDocumenti(r).map(([t, d]) => `<li><b>${esc(t)}</b>. ${esc(d)}</li>`).join('')}</ol>
  <p>Al CAF l'assistenza per la DSU è gratuita. Online: Portale unico ISEE dell'INPS, con SPID, CIE o CNS.</p>`;
}
