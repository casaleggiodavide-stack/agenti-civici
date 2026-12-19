#!/usr/bin/env python3
"""Sindaco per un mandato: le mediane dei Comuni veri per il confronto di fine mandato.

Legge bilancio-comune/dati/confronto.json (rendiconti OpenBDAP, mediane per classe di abitanti) e tiene le tre
classi in cui possono cadere i Comuni inventati del gioco. Scrive giochi/sindaco/src/mediane.js.

Uso: python3 -I -B scripts/giochi-sindaco-dati.py
"""
import json
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLASSI = [('da 5.000 a 10.000 abitanti', 5000, 10000), ('da 10.000 a 20.000 abitanti', 10000, 20000), ('da 20.000 a 60.000 abitanti', 20000, 60000)]


def main():
    c = json.load(open(os.path.join(REPO, 'bilancio-comune', 'dati', 'confronto.json'), encoding='utf-8'))
    classi = []
    for nome, da, a in CLASSI:
        f = c['fasce'][nome]
        classi.append({'nome': nome, 'da': da, 'a': a, 'comuni': f['comuni'], 'spesa': f['spesa_pc'], 'investimenti': f['investimenti_pc'],
                       'libera': f['libera_pc'], 'riscossione': f['riscossione'], 'debito': round(f['pdi']['debito_pc']), 'rigidita': round(f['pdi']['rigidita'], 1),
                       'correnti': sum(f['entrate_pc'][t] for t in ('01', '02', '03')), 'missioni': dict(sorted(f['missioni_pc'].items()))})
    meta = {'aggiornato': c['aggiornato'], 'fonte': c['fonte'], 'anni': c['anni'], 'url': 'https://openbdap.rgs.mef.gov.it/it/FET/Analizza'}
    with open(os.path.join(REPO, 'giochi', 'sindaco', 'src', 'mediane.js'), 'w', encoding='utf-8') as f:
        f.write('// Generato da scripts/giochi-sindaco-dati.py da bilancio-comune/dati/confronto.json: non modificare a mano.\n'
                '// Mediane per classe di abitanti, in euro per abitante all\'anno.\n'
                f'export const META = {json.dumps(meta, ensure_ascii=False)};\nexport const CLASSI = [\n'
                + ''.join(f'  {json.dumps(x, ensure_ascii=False)},\n' for x in classi)
                + '];\n\nexport const classeDi = (abitanti) => CLASSI.find((x) => abitanti >= x.da && abitanti < x.a);\n')
    print('giochi/sindaco/src/mediane.js scritto:', ', '.join(f"{x['nome']} ({x['comuni']} Comuni)" for x in classi))


if __name__ == '__main__':
    main()
