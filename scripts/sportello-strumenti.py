"""Scrive sportello/src/strumenti.js: l'elenco dei src/sportello.js degli strumenti, nell'ordine che decide
i pareggi dello sportello della home (prima gli strumenti specifici, in fondo quelli che coprono molto:
Navigatore, Mi spetta, Per te). L'ordine segue le braccia di scripts/casa-polpo.py.
Uso: python3 -I -B scripts/sportello-strumenti.py
"""
import importlib.util
import os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_spec = importlib.util.spec_from_file_location('casa', os.path.join(REPO, 'scripts', 'casa-polpo.py'))
casa = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(casa)

IN_FONDO = ['navigatore', 'mi-spetta', 'naspi', 'per-te']


def main():
    ordine = []
    for b in casa.BRACCIA:
        for _, h in b[4]:
            c = h.strip('/')
            if not h.startswith('http') and c not in ordine:
                ordine.append(c)
    ordine += [c for c in sorted(os.listdir(REPO)) if c not in ordine and os.path.isfile(os.path.join(REPO, c, 'src', 'sportello.js'))]
    ordine = [c for c in ordine if c not in IN_FONDO] + IN_FONDO
    presenti = [c for c in ordine if os.path.isfile(os.path.join(REPO, c, 'src', 'sportello.js'))]
    nome = lambda c: 's_' + c.replace('-', '_')
    righe = ['// Scritto da scripts/sportello-strumenti.py: non modificare a mano.',
             '// Gli strumenti dello sportello della home, nell\'ordine che decide i pareggi.', '']
    righe += [f"import {nome(c)} from '../../{c}/src/sportello.js';" for c in presenti]
    righe += ['', 'export default [', *[f'  {nome(c)},' for c in presenti], '];', '']
    open(os.path.join(REPO, 'sportello', 'src', 'strumenti.js'), 'w', encoding='utf-8').write('\n'.join(righe))
    print(len(presenti), 'strumenti nello sportello')


if __name__ == '__main__':
    main()
