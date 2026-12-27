"""Le petit col repeint, ses morceaux de décor : de quel mètre à quel mètre du tour on roule dans chacun. On passe de l'un à l'autre dans un virage, là où la vue est la plus courte, et jamais quand la vallée s'ouvre (d'où 1100, juste avant le sommet). Le premier commence 7 m avant le départ (40 m avant la ligne) : il est le seul à être là quand on s'élance, les autres arrivent en roulant."""
LONG = 2197
ROULES = [(-47, 330), (330, 625), (625, 880), (880, 1100), (1100, 1530), (1530, 1850), (1850, LONG - 47)]
SUITE = [[max(a, 0), k] for k, (a, _) in enumerate(ROULES)] + [[ROULES[-1][1], 0]]   # pour le jeu (suite.js) : à partir de quel mètre du tour, lequel
lequel = lambda m: [k for a, k in SUITE if a <= m % LONG][-1]
