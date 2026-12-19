// Rendimenti e costi medi dei fondi pensione (COVIP). File generato da scripts/fondo-pensione-dati.py
// da fondo-pensione/dati/covip.json: non modificarlo a mano.

export default {
 "letto_il": "2026-12-19",
 "periodo": "dal 31 dicembre 2014 al 31 dicembre 2024",
 "fonte": {
  "titolo": "COVIP, Relazione per l'anno 2024, tavole 1.51, 1.53 e 1.56 (copia su cisl.it)",
  "url": "https://www.cisl.it/wp-content/uploads/2025/07/Relazione-per-lanno-2024.pdf"
 },
 "nota": "Rendimenti medi annui composti, in percento, al netto dei costi di gestione e dell'imposta sui rendimenti. ISC: indicatore sintetico dei costi, in percento l'anno, per chi resta 2, 5, 10 o 35 anni.",
 "rendimenti": [
  [
   "negoziale",
   "garantito",
   "Garantite",
   3.5,
   0.5,
   0.7,
   null
  ],
  [
   "negoziale",
   "obbligazionario",
   "Obbligazionarie pure",
   3.0,
   0.6,
   0.3,
   1.1
  ],
  [
   "negoziale",
   "misto",
   "Obbligazionarie miste",
   5.7,
   2.1,
   2.4,
   3.2
  ],
  [
   "negoziale",
   "bilanciato",
   "Bilanciate",
   6.4,
   2.0,
   2.5,
   3.4
  ],
  [
   "negoziale",
   "azionario",
   "Azionarie",
   10.4,
   4.7,
   4.4,
   4.5
  ],
  [
   "aperto",
   "garantito",
   "Garantite",
   3.1,
   0.2,
   0.4,
   1.5
  ],
  [
   "aperto",
   "obbligazionario",
   "Obbligazionarie pure",
   2.0,
   -0.9,
   0.0,
   1.5
  ],
  [
   "aperto",
   "misto",
   "Obbligazionarie miste",
   2.9,
   0.3,
   0.7,
   2.1
  ],
  [
   "aperto",
   "bilanciato",
   "Bilanciate",
   6.6,
   2.5,
   2.7,
   3.2
  ],
  [
   "aperto",
   "azionario",
   "Azionarie",
   10.4,
   5.1,
   4.7,
   4.1
  ],
  [
   "pip",
   "garantito",
   "Gestioni separate",
   1.4,
   1.3,
   1.6,
   null
  ],
  [
   "pip",
   "obbligazionario",
   "Obbligazionarie (unit linked)",
   2.0,
   -0.1,
   0.0,
   null
  ],
  [
   "pip",
   "bilanciato",
   "Bilanciate (unit linked)",
   7.0,
   1.8,
   1.7,
   null
  ],
  [
   "pip",
   "azionario",
   "Azionarie (unit linked)",
   12.9,
   5.1,
   4.7,
   null
  ]
 ],
 "colonne": [
  "tipo",
  "linea",
  "nome",
  "r1",
  "r5",
  "r10",
  "r20"
 ],
 "tfr": {
  "r1": 1.9,
  "r5": 3.3,
  "r10": 2.4,
  "r20": 2.5
 },
 "inflazione": {
  "r1": 1.1,
  "r5": 3.2,
  "r10": 1.9,
  "r20": 1.8
 },
 "isc": {
  "negoziale": {
   "2": 1.12,
   "5": 0.65,
   "10": 0.49,
   "35": 0.36
  },
  "aperto": {
   "2": 2.32,
   "5": 1.56,
   "10": 1.35,
   "35": 1.23
  },
  "pip": {
   "2": 3.73,
   "5": 2.6,
   "10": 2.17,
   "35": 1.82
  }
 },
 "aggiornamento_2025": {
  "testo": "Dati più recenti già noti: nel 2025 il TFR si è rivalutato dell'1,9% netto; nei dieci anni fino al 2025 le linee azionarie hanno reso tra il 4,8% e il 5,1% l'anno, il TFR il 2,5%. A fine 2025 il costo medio su dieci anni era 0,47% nei fondi negoziali, 1,36% negli aperti e 2,17% nei PIP.",
  "fonti": [
   {
    "titolo": "First CISL, Futuro Attuale n. 46, luglio 2026 (dati della Relazione COVIP per il 2025)",
    "url": "https://www.firstcisl.it/wp-content/uploads/2026/07/46_FuturoAttuale_luglio_2026-.pdf"
   },
   {
    "titolo": "Ekonomia.it, 17 giugno 2026 (dati della Relazione COVIP per il 2025)",
    "url": "https://www.ekonomia.it/2026/06/17/previdenza-complementare-104-milioni-di-iscritti-e-262-miliardi-di-risorse-i-dati-covip-sul-2025/"
   }
  ]
 }
};
