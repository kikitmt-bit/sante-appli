"""Deux cloches de rechange, proposées à Kiki le 25/12 à la place de « clarines » (sons.py), et pas dans le jeu.   python atelier/cloches_au_choix.py dossier
Pour en mettre une dans le jeu : donner son texte à « clarines » dans sons.py, puis python atelier/sons.py"""
import sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from sons import FS, battant, coup, dehors, poser, tinte, tole


def seule(h):   # s_cloche_a : une seule vache, une cloche de tôle sèche, deux ou trois petits coups puis plus rien
    return dehors(coup(poser(4.6, [(t, g * tole(h, 545, mat=1., etoffe=.12)) for t, g in battant(h, 6, pause=(.9, 2.))]), 260, 2600, 1), h, .30, .9)


def ronde(h):   # s_cloche_c : une cloche de bronze, plus douce, qui sonne un peu plus longtemps
    M = lambda: tinte([(655 * (1 + .001 * h.normal()), 1, .42), (655 * 2.0, .42, .26), (655 * 2.42, .26, .24), (655 * 3.05, .10, .14)], 2.2, .003)
    return dehors(coup(poser(5.4, [(.06, .9 * M()), (.62, .45 * M()), (2.5, .8 * M()), (3.2, .35 * M())]), 240, 2200, 1), h, .30, 1.1)


if __name__ == "__main__":
    d = Path(sys.argv[1]); d.mkdir(parents=True, exist_ok=True)
    for f in (seule, ronde): s = f(np.random.default_rng(7)); s = (s - s.mean()) / np.abs(s).max() * .7; wavfile.write(d / f"{f.__name__}.wav", FS, (s * 32767).astype(np.int16)); print(f.__name__, f"{len(s) / FS:.1f} s")
