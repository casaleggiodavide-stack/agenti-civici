#!/usr/bin/env python3
"""TFR: in azienda o nel fondo pensione: prepara i dati dello strumento (cartella fondo-pensione/).

Uso: python3 -I -B scripts/fondo-pensione-dati.py

Scrive due moduli, e nient'altro:
  fondo-pensione/src/dati/fonti.js   le norme verificate e le cifre che cambiano ogni anno, da dati/fonti.json
  fondo-pensione/src/dati/covip.js   rendimenti e costi medi per tipo di fondo e di linea, da dati/covip.json

Da dove vengono i dati: la Relazione COVIP per l'anno 2024 (tavole 1.51 e 1.56). Il sito covip.it risponde
403 al nostro User-Agent anche sul robots.txt e quindi non si usa: il PDF è la copia pubblicata da cisl.it
(robots.txt letto il 19/12/2026: /wp-content/uploads/ consentita, Crawl-delay 10), scaricata una volta in
~/dati-civici/fondo-pensione/grezzi/relazione2024.pdf. Se il PDF (o il testo estratto) c'è, lo script
controlla che ogni riga di covip.json sia uguale alla tavola; se non c'è, lo dice e scrive i moduli lo stesso.

Aggiornamento annuale:
  - cifre fiscali e assegno sociale: «cifre_annuali» in dati/fonti.json;
  - rendimenti e costi: quando è leggibile la Relazione COVIP dell'anno dopo, si aggiorna dati/covip.json.
"""
import json
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUI = os.path.join(REPO, 'fondo-pensione')
TESTO = os.path.expanduser('~/dati-civici/fondo-pensione/grezzi/relazione2024.txt')
NOMI = {'garantito': 'Garantiti', 'obbligazionario': 'Obbligazionari puri', 'misto': 'Obbligazionari misti', 'bilanciato': 'Bilanciati', 'azionario': 'Azionari'}


def numeri(riga):
    return [None if x == '-' else float(x.replace(',', '.')) for x in re.findall(r'(?<=\s)(-?\d+,\d+|-)(?=\s|$)', riga)]


def controlla(covip):
    """Confronta covip.json con le tavole 1.56 (rendimenti) e 1.51 (ISC) della Relazione."""
    if not os.path.exists(TESTO):
        print('Relazione COVIP non presente in locale: controllo saltato')
        return
    righe = open(TESTO, encoding='utf-8').read().split('\n')
    def blocco(titolo, quante):
        i = [k for k, r in enumerate(righe) if r.strip() == titolo][-1]
        return righe[i:i + quante]
    tav = blocco('Forme pensionistiche complementari – Rendimenti netti medi annui', 45)
    tipo, trovate = None, {}
    for r in tav:
        s = r.strip()
        if s.startswith('Fondi negoziali'): tipo = 'negoziale'
        elif s.startswith('Fondi aperti'): tipo = 'aperto'
        elif s.startswith('PIP “nuovi”'): tipo = 'pip'
        n = numeri(r)
        if len(n) == 5:
            trovate[(tipo if not s.startswith(('Rivalutazione', 'Tasso')) else 'memo', re.split(r'\s{2,}', s)[0])] = n
    for t, linea, _, r1, r5, r10, r20 in covip['rendimenti']:
        nome = NOMI[linea] if t != 'pip' else {'garantito': 'Gestioni separate', 'obbligazionario': 'Obbligazionari', 'bilanciato': 'Bilanciati', 'azionario': 'Azionari'}[linea]
        x = trovate.get((t, nome))
        if not x or [x[0], x[2], x[3], x[4]] != [r1, r5, r10, r20]:
            sys.exit(f'{t} {linea}: {x} nella Relazione, {[r1, r5, r10, r20]} in covip.json')
    for chiave, nome in (('tfr', 'Rivalutazione del TFR'), ('inflazione', 'Tasso di inflazione')):
        x, y = trovate[('memo', nome)], covip[chiave]
        if [x[0], x[2], x[3], x[4]] != [y['r1'], y['r5'], y['r10'], y['r20']]:
            sys.exit(f'{chiave}: non coincide')
    isc = [numeri(r) for r in blocco('Fondi pensione e PIP “nuovi” – Indicatore sintetico dei costi', 20) if r.strip().startswith('Media')]
    if len(isc) != 3:
        sys.exit('ISC: tavola 1.51 non trovata')
    for t, x in zip(('negoziale', 'aperto', 'pip'), isc):
        if list(covip['isc'][t].values()) != x:
            sys.exit(f'ISC {t}: {x} nella Relazione')
    print('controllate', len(covip['rendimenti']), 'linee e', len(isc), 'righe di costi con la Relazione COVIP')


def main():
    f = json.load(open(os.path.join(QUI, 'dati', 'fonti.json'), encoding='utf-8'))
    covip = json.load(open(os.path.join(QUI, 'dati', 'covip.json'), encoding='utf-8'))
    controlla(covip)
    regole = {}
    for r in f['regole']:
        if r['id'] in regole:
            sys.exit(f"{r['id']}: ripetuta")
        regole[r['id']] = {k: v for k, v in r.items() if k not in ('id', 'nota')}
    testa = '// {} File generato da scripts/fondo-pensione-dati.py\n// da fondo-pensione/dati/{}: non modificarlo a mano.\n\nexport default {};\n'
    os.makedirs(os.path.join(QUI, 'src', 'dati'), exist_ok=True)
    with open(os.path.join(QUI, 'src', 'dati', 'fonti.js'), 'w', encoding='utf-8') as out:
        out.write(testa.format('Fonti verificate per «TFR: in azienda o nel fondo pensione».', 'fonti.json', json.dumps({'verificato': f['verificato_il'], 'cifre': f['cifre_annuali'], 'regole': regole}, ensure_ascii=False, indent=1)))
    with open(os.path.join(QUI, 'src', 'dati', 'covip.js'), 'w', encoding='utf-8') as out:
        out.write(testa.format('Rendimenti e costi medi dei fondi pensione (COVIP).', 'covip.json', json.dumps(covip, ensure_ascii=False, indent=1)))
    print(len(regole), 'regole')


if __name__ == '__main__':
    main()
