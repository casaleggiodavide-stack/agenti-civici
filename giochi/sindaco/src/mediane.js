// Generato da scripts/giochi-sindaco-dati.py da bilancio-comune/dati/confronto.json: non modificare a mano.
// Mediane per classe di abitanti, in euro per abitante all'anno.
export const META = {"aggiornato": "2026-10-25", "fonte": "Ragioneria Generale dello Stato, OpenBDAP: rendiconti dei Comuni (schemi di bilancio e piano degli indicatori); ISTAT, popolazione residente al 1° gennaio 2025 (CC BY 4.0)", "anni": [2025, 2024], "url": "https://openbdap.rgs.mef.gov.it/it/FET/Analizza"};
export const CLASSI = [
  {"nome": "da 5.000 a 10.000 abitanti", "da": 5000, "a": 10000, "comuni": 1155, "spesa": 1165, "investimenti": 309, "libera": 89, "riscossione": 81.3, "debito": 137, "rigidita": 24.9, "correnti": 852, "missioni": {"01": 316, "03": 37, "04": 131, "05": 22, "06": 24, "07": 1, "08": 20, "09": 193, "10": 98, "11": 1, "12": 133, "14": 2, "50": 28}},
  {"nome": "da 10.000 a 20.000 abitanti", "da": 10000, "a": 20000, "comuni": 681, "spesa": 1161, "investimenti": 288, "libera": 79, "riscossione": 78.6, "debito": 158, "rigidita": 25.2, "correnti": 882, "missioni": {"01": 287, "03": 40, "04": 130, "05": 25, "06": 26, "07": 2, "08": 23, "09": 206, "10": 92, "11": 1, "12": 148, "14": 5, "50": 27}},
  {"nome": "da 20.000 a 60.000 abitanti", "da": 20000, "a": 60000, "comuni": 401, "spesa": 1239, "investimenti": 279, "libera": 61, "riscossione": 76.2, "debito": 217, "rigidita": 24.1, "correnti": 996, "missioni": {"01": 296, "03": 48, "04": 119, "05": 35, "06": 29, "07": 4, "08": 28, "09": 246, "10": 100, "11": 1, "12": 187, "14": 7, "50": 31}},
];

export const classeDi = (abitanti) => CLASSI.find((x) => abitanti >= x.da && abitanti < x.a);
