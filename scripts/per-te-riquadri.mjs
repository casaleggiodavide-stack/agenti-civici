// I riquadri di «Per te» che vengono dagli strumenti con dati per Comune: fondi europei (PNRR),
// edifici scolastici, rischi naturali, IMU, addizionali IRPEF, chi guida il Comune.
// Ogni riquadro lo calcola la funzione riquadroPerTe (o riquadro) dello strumento stesso, con i suoi dati:
// qui non c'è nessuna regola. Scrive per-te/dati/r/<sigla>.json = { istat: [riquadri] }, pochi KB per provincia,
// così la pagina scarica un file solo invece dei dati interi di sei strumenti.
//
// Va rilanciato dopo l'aggiornamento dei dati di uno di questi strumenti (e dopo scripts/per-te-dati.py):
//   node scripts/per-te-riquadri.mjs
// I riquadri con date relative a oggi (progetti oltre la data di fine) si fermano al giorno in cui gira.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as progetti from '../progetti-comune/src/regole.js';
import * as scuole from '../scuole/src/regole.js';
import * as rischi from '../rischi/src/regole.js';
import * as imu from '../imu/src/regole.js';
import * as tasse from '../tasse/src/regole.js';
import * as eletti from '../eletti/src/regole.js';
import * as tari from '../tari/src/regole.js';
import * as patrocinio from '../patrocinio/src/regole.js';
import * as strade from '../strade/src/regole.js';
import * as acqua from '../acqua/src/regole.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = (rel) => JSON.parse(readFileSync(join(REPO, rel), 'utf8'));
const esiste = (rel) => existsSync(join(REPO, rel));
const oggi = new Date();

const perTe = json('per-te/dati/comuni.json');
const istatPerTe = new Map(perTe.comuni.map(([istat, , sigla]) => [istat, sigla]));
const uscita = new Map(); // istat → riquadri
const aggiungi = (istat, r) => { if (r && istatPerTe.has(istat)) { if (!uscita.has(istat)) uscita.set(istat, []); uscita.get(istat).push(r); } };
const conta = {};
const segna = (nome, r) => { if (r) conta[nome] = (conta[nome] || 0) + 1; return r; };

/** Ripete f su ogni provincia del file dati/p dello strumento, caricandone una alla volta. */
function perProvincia(cartella, sigle, f) {
  for (const sigla of sigle) {
    const rel = `${cartella}/dati/p/${sigla}.json`;
    if (!esiste(rel)) continue;
    f(sigla, json(rel));
  }
}
const sigleDi = (righe) => [...new Set(righe.map((r) => r.sigla))];

// ---------- fondi europei (PNRR) ----------
{
  const idx = progetti.indicizza(json('progetti-comune/dati/comuni.json'));
  perProvincia('progetti-comune', sigleDi(idx.righe), (sigla, prov) => {
    for (const r of idx.righe.filter((x) => x.sigla === sigla)) aggiungi(r.istat, segna('fondi-ue', progetti.riquadroPerTe(progetti.progettiComune({ elenco: idx, province: { [sigla]: prov } }, r.istat, oggi))));
  });
}

// ---------- edifici scolastici ----------
{
  const idx = scuole.indicizza(json('scuole/dati/comuni.json'));
  perProvincia('scuole', sigleDi(idx.righe), (sigla, prov) => {
    for (const r of idx.righe.filter((x) => x.sigla === sigla)) aggiungi(r.istat, segna('scuole', scuole.riquadroPerTe(scuole.scuoleComune({ elenco: idx, province: { [sigla]: prov } }, r.istat, oggi))));
  });
}

// ---------- rischi naturali ----------
{
  const idx = rischi.indicizza(json('rischi/dati/comuni.json'), json('rischi/dati/confronto.json'), {});
  perProvincia('rischi', sigleDi(idx.righe), (sigla, prov) => {
    idx.province = { [sigla]: prov };
    for (const r of idx.righe.filter((x) => x.sigla === sigla)) aggiungi(r.istat, segna('rischi', rischi.riquadro(rischi.rischiComune(idx, r.istat))));
  });
}

// ---------- IMU ----------
{
  const ind = json('imu/dati/indice.json');
  const anno = Math.max(...ind.anni);
  const righe = ind.comuni.map(([cat, nome, sigla, istat]) => ({ cat, nome, sigla, istat }));
  perProvincia('imu', sigleDi(righe), (sigla, prov) => {
    for (const r of righe.filter((x) => x.sigla === sigla)) {
      const c = prov.comuni?.[r.cat];
      aggiungi(r.istat, segna('imu', imu.riquadroPerTe({ istat: r.istat, nome: r.nome, sigla, anni: c?.anni || {} }, anno, ind.anni)));
    }
  });
}

// ---------- addizionali IRPEF ----------
{
  const stato = json('tasse/dati/stato.json');
  const elenco = json('tasse/dati/comuni.json').comuni;
  perProvincia('tasse', [...new Set(elenco.map((r) => r[2]))], (sigla, prov) => {
    for (const riga of elenco.filter((r) => r[2] === sigla)) aggiungi(riga[0], segna('tasse', tasse.riquadroPerTe(tasse.preparaComune(stato, riga, prov[riga[0]]))));
  });
}

// ---------- chi guida il Comune ----------
{
  const idx = eletti.indicizza(json('eletti/dati/comuni.json'), json('eletti/dati/nazionale.json'), {});
  perProvincia('eletti', sigleDi(idx.righe), (sigla, prov) => {
    idx.province = { [sigla]: prov };
    for (const r of idx.righe.filter((x) => x.sigla === sigla)) aggiungi(r.istat, segna('eletti', eletti.riquadroPerTe(eletti.rappresentanti(idx, r.istat))));
  });
}

// ---------- TARI: costo del servizio rifiuti per abitante ----------
{
  const elenco = json('tari/dati/comuni.json').comuni;
  const confronto = json('tari/dati/confronto.json');
  perProvincia('tari', [...new Set(elenco.map((r) => r[2]))], (sigla, prov) => {
    for (const [istat, nome, s, regione] of elenco.filter((r) => r[2] === sigla)) aggiungi(istat, segna('tari', tari.riquadroPerTe(tari.schedaComune({ istat, nome, sigla: s, regione }, prov[istat] || null, confronto))));
  });
}

// ---------- avvocato pagato dallo Stato: il Consiglio dell'ordine ----------
for (const [istat] of perTe.comuni) aggiungi(istat, segna('patrocinio', patrocinio.riquadroPerTe(istat)));

// ---------- incidenti stradali (ISTAT) ----------
{
  const comuni = json('strade/dati/comuni.json'), confronto = json('strade/dati/confronto.json');
  const idx = strade.indicizza(comuni, confronto);
  perProvincia('strade', sigleDi(idx.righe), (sigla, prov) => {
    const qui = strade.indicizza(comuni, confronto, { [sigla]: prov });
    for (const r of idx.righe.filter((x) => x.sigla === sigla)) aggiungi(r.istat, segna('strade', strade.riquadroPerTe(strade.stradeComune(qui, r.istat))));
  });
}

// ---------- acqua persa dalla rete (ISTAT) ----------
{
  const confronto = json('acqua/dati/confronto.json');
  for (const r of json('acqua/dati/comuni.json').comuni) aggiungi(r[0], segna('acqua', acqua.riquadroPerTe(acqua.schedaComune(r, confronto))));
}

// ---------- scrittura, un file per provincia (le sigle di Per te) ----------
const dir = join(REPO, 'per-te/dati/r');
if (existsSync(dir)) for (const f of readdirSync(dir)) rmSync(join(dir, f));
mkdirSync(dir, { recursive: true });
const perSigla = {};
for (const [istat, lista] of uscita) (perSigla[istatPerTe.get(istat)] ||= {})[istat] = lista;
for (const [sigla, dati] of Object.entries(perSigla)) writeFileSync(join(dir, `${sigla}.json`), JSON.stringify(dati));
writeFileSync(join(REPO, 'per-te/dati/r/info.json'), JSON.stringify({ calcolato: oggi.toISOString().slice(0, 10), riquadri: conta }));
console.log(`${uscita.size} Comuni, ${Object.keys(perSigla).length} province;`, conta);
