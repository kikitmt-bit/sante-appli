"""La voie verte, le lieu : du club de l'aviron de Vichy au portail du parc Larbaud, à Saint-Yorre ; la cour, la terrasse, la rive de l'Allier, le talus et l'avenue au-dessus.

Repère : le même que le petit col (x vers l'est, z vers le sud, y la hauteur, en mètres), centré sur le club. Les formes viennent de la carte (© les contributeurs d'OpenStreetMap),
les largeurs et les hauteurs de la vidéo (PLAN-VOIE-VERTE.md, « Le relevé »). Près du club, on compte dans le repère de sa façade : (s, o) = le long du mur, vers la rivière (`facade`).
La balade se roule dans un seul sens (Kiki, 24/12) : du portail vert du club, où le chrono part au premier coup de pédale, au portail du parc de Saint-Yorre, où elle s'arrête. On roule à droite.
Le décor est fait en MORCEAUX, qui se remplacent pendant qu'on roule : chacun a sa fenêtre peinte. Un programme n'en connaît qu'un (la variable VOIE_MORCEAU, 0 sans rien dire) ; le pays, lui, est le même pour tous.
Ce fichier est lu avant tous les autres : il pose la fenêtre du pays dans relief.py."""
import os, threading
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import relief
# par morceau : le coin de sa fenêtre (l'une est décalée de l'autre d'un nombre entier de points peints), et ce qu'on y roule, du mètre au mètre de l'axe. En allant, le suivant prend la place dès qu'il commence ; en revenant, dès que l'autre finit
FENETRES, ROULES = [(-720, -110), (-333, 817), (306, 1654), (1026, 2473), (1440, 3328), (1494, 4129), (1377, 4975)], [(0, 1890), (1690, 2940), (2880, 4080), (4020, 5160), (5100, 6050), (5990, 6930), (6870, 1e9)]; MORCEAU = int(os.environ.get("VOIE_MORCEAU", 0)); (relief.X0, relief.Z0), relief.COTE = FENETRES[MORCEAU], 1152; relief.GX, relief.GZ, relief.GL, relief.GH = -1020, -430, 3520, 6464
import trace
from relief import lisse, ondes

ORIGINE, SENS = np.array([-19.3, -12.4]), np.array([.6, .8])   # le pied de la façade du club, et sa direction (vers Saint-Yorre)
def facade(*L): q = np.array(L, float).reshape(-1, 2); return ORIGINE + q[:, :1] * SENS + q[:, 1:] * [-SENS[1], SENS[0]]
def en_facade(x, z): a, b = x - ORIGINE[0], z - ORIGINE[1]; return a * SENS[0] + b * SENS[1], b * SENS[0] - a * SENS[1]


# le milieu du chemin : devant le club (repère de la façade), puis dans le pays
AXE = np.r_[[(-62, -36)], facade((-34, 20.7), (-24.5, 17.5), (-15.7, 15.4), (-6.8, 13.4), (2.8, 11), (11.8, 8.8), (20.7, 6.9), (27.3, 5.7), (33.9, 4.9), (43, 4.6), (52, 4.7), (61, 5.), (68, 4.8), (75, 1.4), (82, -2.9), (90, -4.7)),
            [(43, 63), (55, 77), (79, 104), (92, 124), (102, 138), (112, 155), (118, 165), (128, 175), (145, 189), (160, 203), (166, 212), (168, 224), (171, 248), (174, 259), (177, 272), (174, 283), (169, 292), (162, 303), (155, 317), (150, 332), (143, 343),
             (113, 362), (68, 389), (26, 414), (-2, 431), (-32, 445), (-59, 457), (-77, 464), (-102, 481), (-123, 496), (-142, 510), (-163, 525), (-189, 541), (-244, 566), (-270, 577), (-309, 590), (-332, 601), (-356, 614), (-370, 621), (-385, 633), (-409, 656), (-444, 691),   # la grande haie, le pré, le bois
             (-468, 711), (-484, 722), (-494, 735), (-502, 748), (-506, 760), (-503, 779), (-498, 787), (-479, 803), (-462, 829), (-445, 862), (-439, 876), (-436, 890), (-432, 904), (-426, 913), (-410, 926), (-394, 935), (-371, 940), (-328, 935), (-308, 936), (-253, 941), (-192, 940), (-90, 937),   # le grand virage, la prairie, la ligne droite
             (-77, 938), (-55, 953), (-34, 962), (-10, 973), (27, 984), (62, 994), (83, 1001), (112, 1016), (141, 1034), (161, 1051), (177, 1071), (195, 1090), (209, 1098), (228, 1103), (244, 1110), (256, 1126), (273, 1162), (288, 1199), (295, 1216), (311, 1249), (322, 1264), (349, 1296), (358, 1315),   # le jardin, le petit parc, la petite route
             (370, 1336), (374, 1345), (380, 1362), (384, 1374), (386, 1382), (392, 1413), (395, 1431), (398, 1458), (401, 1482), (404, 1499), (407, 1518), (410, 1541), (411, 1553), (412.5, 1585), (413, 1611), (419, 1630), (424, 1640), (441, 1662), (449, 1668), (461, 1671), (471, 1678), (484, 1690), (491, 1703), (490, 1721), (488, 1746), (488, 1756), (491, 1771), (492, 1789), (493, 1812),   # les pins, la grande courbe, le pré
             (497, 1838), (502, 1863), (511, 1888), (523, 1911), (534, 1934), (546, 1957), (558, 1980), (572, 2002), (584, 2025), (595, 2049), (606, 2073), (619, 2095), (633, 2116), (649, 2137), (667, 2155), (686, 2173), (705, 2191), (724, 2209), (743, 2227), (762, 2245), (780, 2263), (798, 2282), (816, 2301), (835, 2318), (855, 2335), (873, 2354), (890, 2374), (907, 2394), (925, 2413), (943, 2431), (962, 2449), (985, 2462), (1008, 2473), (1032, 2484), (1054, 2498), (1076, 2512), (1099, 2525), (1120, 2540), (1140, 2556), (1159, 2575), (1177, 2594), (1192, 2614), (1206, 2637), (1219, 2659),
             (1234, 2678), (1261, 2712), (1290, 2753), (1318, 2793), (1348, 2817), (1385, 2840), (1421, 2864), (1459, 2898), (1495, 2932), (1516, 2951), (1532, 2967), (1541, 2982), (1551, 3003), (1564, 3027), (1597, 3076), (1630, 3124), (1662, 3172), (1673, 3188), (1682, 3203), (1688, 3217), (1697, 3231), (1714, 3258), (1730, 3286), (1744, 3315), (1756, 3341), (1766, 3354), (1774, 3367), (1783, 3382), (1791, 3397), (1800, 3414), (1814, 3440), (1842, 3481), (1870, 3522), (1898, 3562), (1925, 3602),   # le coteau, le viaduc, le petit pont du chemin de fer, le bois ; la passerelle de bois, puis au ras de l'eau
             (1960, 3659), (1994, 3716), (2012, 3751), (2030, 3788), (2045, 3833), (2059, 3878), (2073, 3922), (2087, 3968), (2100, 4014), (2109, 4059), (2112, 4080), (2116, 4103), (2122, 4140), (2130, 4178), (2137, 4215), (2142, 4252), (2147, 4289), (2150, 4315), (2152, 4340), (2153, 4368), (2153, 4394), (2150, 4420), (2144, 4456), (2139, 4481), (2134, 4506), (2126, 4536), (2118, 4565), (2113, 4588), (2109, 4612), (2107, 4632), (2106.6, 4646),   # le belvédère, l'allée jusqu'à la placette
             (2107.4, 4652), (2110.5, 4657.2), (2116, 4659), (2122, 4658.8), (2128, 4658.6), (2133.6, 4660), (2137.4, 4664.6), (2138.4, 4671), (2138, 4680), (2137.4, 4697), (2137.4, 4718), (2138.4, 4738), (2140, 4758), (2142, 4777), (2145, 4797), (2145, 4812), (2144, 4826), (2142, 4845), (2141, 4869), (2140, 4885), (2140, 4902), (2138, 4928), (2135, 4952), (2129, 4980), (2123, 5006), (2121, 5030), (2120, 5048),   # l'avenue des Sources : à gauche sous le pont, puis à droite (Kiki, 24/12 : on roule sur la route) ; la montée, le pré aux deux maisons
             (2115, 5062), (2105, 5072), (2094, 5080), (2080, 5091), (2066, 5101), (2054, 5111), (2046, 5123), (2039, 5134), (2028, 5151), (2013, 5181), (2007, 5192), (1989, 5230), (1971, 5269), (1953, 5307), (1936, 5338), (1919, 5370), (1902, 5401), (1892, 5420), (1883, 5439), (1876, 5457), (1870, 5474), (1866, 5490), (1863, 5506), (1861, 5525), (1860, 5544), (1860.5, 5566), (1861, 5587), (1862, 5603), (1863.2, 5626), (1864.6, 5650)]]   # le parc, l'allée de platanes, le portail, l'esplanade jusqu'à la rue
BOUCLE, RECUL = 8., 17.   # le rayon de la boucle autour du tilleul, derrière le départ, et la distance de son milieu au bout du chemin
SUITES = {"nord": [(-77.5, -55.5), (-86, -88), (-99, -113), (-126, -146), (-200, -230), (-330, -380), (-420, -480)],
          "halage": [(280.5, 1180.5), (273, 1162), (263, 1139), (251, 1110), (246, 1085), (238, 1050), (222, 1000), (205, 962), (190, 925), (182, 860), (176, 780), (150, 700)], "rue": [(337.7, 1282.6), (342.9, 1288.7), (356, 1304.8), (370, 1322), (401, 1358), (430, 1390), (440, 1396), (453, 1396), (466, 1395), (476, 1402), (482, 1414), (487, 1445), (495, 1473), (506, 1494), (515, 1524), (522, 1545), (531, 1586), (547, 1677), (557, 1701), (578, 1722), (601, 1745), (635, 1778), (669, 1783), (724, 1790), (900, 1810)],   # le vieux chemin de halage arrive du nord ; la petite route, elle, continue vers le village
          "piste": [(176, 276), (193, 279), (208, 281), (214, 293), (218, 306), (230, 322), (246, 336), (300, 360), (420, 420), (560, 500), (700, 580)],
          "berge": [(1553.5, 3007), (1546, 3022), (1538, 3042), (1534, 3065), (1534, 3092)],   # après la passerelle, un chemin de terre descend à l'eau
          "parc": [(2120, 5050), (2121.5, 5080), (2123, 5104), (2126, 5140), (2125, 5160), (2112, 5170), (2086, 5172), (2047, 5171), (2029, 5174), (2015, 5179)],   # l'allée qui fait le tour du kiosque
          "route": [(1500, 5070), (1692, 4921), (1813, 4831), (2001, 4705), (2045, 4676), (2069, 4665), (2084, 4661.6), (2097, 4660.2), (2108, 4659.2), (2117, 4658.8), (2127, 4658.5), (2137, 4657.6), (2160, 4654), (2186, 4650), (2231, 4646), (2272, 4647), (2303, 4650), (2480, 4668)],   # l'avenue des Sources, qui passe sous la voie ferrée
          "rue du bout": [(1660, 5652), (1790, 5652), (1830, 5652), (1870, 5650), (1905, 5640), (1945, 5618), (2010, 5600), (2160, 5590)]}   # devant le portail
ROUTES = {"route": (3.1, 6388), "rue du bout": (3.1, 7421)}   # les vraies routes : leur demi-largeur ; à quel mètre du chemin elles prennent sa hauteur
APPARAIT = facade((-29, 19.5))[0]; PORTAIL = 7405   # où l'on part, devant la grille ; le mètre de l'axe où l'on arrive : entre les piliers du portail
DEMI, VOIE = 1.8, .7   # la demi-largeur du chemin ; ma place, à droite de son milieu
LARGEURS = np.array([(0, 1.8), (90, 1.8), (125, 1.67), (300, 1.67), (345, 1.8), (400, 1.8), (440, 1.95), (520, 1.95), (580, 1.8), (860, 1.8), (905, 1.68), (1075, 1.68), (1125, 1.8), (1255, 1.8), (1300, 1.92), (1470, 1.92), (1520, 1.82), (1680, 1.82), (1720, 1.7), (1870, 1.7), (1910, 1.8), (2120, 1.8), (2215, 2.15), (2386, 2.15), (2425, 1.86), (2700, 1.86), (2775, 2.05), (3030, 2.05), (3100, 1.74), (3225, 1.74), (3275, 2.), (3335, 2.), (3385, 1.7),
                     (3570, 1.7), (3600, 1.8), (3630, 1.8), (3670, 1.7), (4080, 1.7), (4130, 1.8), (4290, 1.8), (4340, 1.7), (4490, 1.7), (4515, 1.8), (4560, 1.8), (4610, 1.72), (4900, 1.72), (4960, 1.67), (5600, 1.67), (5650, 1.8), (5830, 1.8), (5880, 1.7), (6180, 1.7), (6240, 1.8), (6396, 1.8), (6424, 2.2), (6780, 2.2), (6800, 2.), (6900, 2.), (6950, 2.3), (7380, 2.3), (7398, 2.05), (7424, 2.05), (7440, 2.6), (7500, 2.6)], float)   # sa demi-largeur n'est pas partout la même (Kiki, 30/12) : plus serré sous les arbres, plus large dans les prés, d'après la vidéo ; toujours sur trente mètres au moins, on ne le voit pas changer
def demi(u): return np.interp(u, *LARGEURS.T)
# la cour de gravier : la grille et le mur du club à gauche, l'herbe de la rive à droite ; puis la place après la véranda
COUR = facade((-33, 19.4), (-20, 15.2), (-11.6, 12.6), (-4.4, 10.2), (-1.2, 8.4), (-.4, -.4), (40.6, -.4), (40.6, 2.4), (61.9, 2.4), (62.3, .6), (69, -1.8), (76, -3.6), (84, -5.7), (101, -5.4), (101, -4), (84, -1.1), (77, 2.4), (70, 6.2), (68.4, 8.1), (45.6, 12.2), (45.2, 7.9), (38, 8.8), (20.9, 11.8), (10.9, 14.2), (-8.5, 18.2), (-18, 19.6), (-33, 21.6))
DALLE = facade((45.6, 5.7), (66.4, 5.6), (67.6, 6.4), (68.4, 8.1), (45.6, 12.2))   # la terrasse du club, à fleur du chemin, et du même ton que lui : deux tons presque pareils faisaient une couture droite sous la roue
CABANE = facade((73.2, -3.9), (78.8, -6.6), (77.6, -9.1), (72, -6.4))   # la petite cabane blanche, contre le talus
STATION, PRE_CLOS = [(205.5, 252.), (180.5, 226.8)], [(152., 257.), (149.5, 227.)]   # les terrains clos des deux côtés du passage : leurs coins du fond ; le reste suit le chemin
TOLE = (181.6, 245.)   # le coin du bâtiment bleu-gris
PLACETTE = np.array([(2084.5, 4633), (2097, 4630.5), (2106, 4630), (2108, 4652), (2100, 4655.6), (2086, 4657.2), (2081.5, 4650)], float)   # la petite place de sable, au bord de l'avenue
PARVIS = np.array([(1857.2, 5589.4), (1865, 5589.4), (1867.6, 5604), (1869.6, 5626), (1872, 5649), (1857, 5650), (1857.4, 5626), (1856.6, 5604)], float)   # l'esplanade de gravillon clair, derrière le portail, jusqu'à la rue
TERRAIN = np.array([(400, 1384), (411, 1379), (434, 1404), (422, 1412)], float)   # le terrain de boules, en terre rouge, derrière les sapins
BATIS = [facade((0, -20), (40.1, -20), (40.1, 0), (0, 0)), facade((40.1, -20), (43.8, -20), (43.8, -6.3), (59.2, -6.3), (61.6, 0), (61.6, 2.8), (40.1, 2.8)), CABANE]   # le sol y est plat
# l'eau : la rive de notre côté, puis celle d'en face
RIVE = np.r_[[(-700, -260), (-325, -117), (-268, -105), (-205, -86), (-173, -71), (-110, -43), (-86, -30), (-53, -6), (-42, -1)], facade((14, 19.6), (30.7, 17), (44.4, 14), (45.2, 12.75), (68.9, 8.5), (70.6, 9.6), (86, 5.6)),
             [(47, 74), (83, 115), (108, 166), (101, 184), (85, 199), (84, 211), (64, 250), (53, 301), (6, 345), (-28, 392), (-70, 436), (-137, 477), (-154, 496), (-226, 510), (-254, 543), (-304, 556), (-361, 564), (-446, 596), (-498, 619), (-545, 655), (-625, 679), (-673, 706), (-774, 800), (-801, 851), (-808, 887), (-784, 959), (-663, 1031), (-555, 1040), (-427, 1012), (-329, 1001), (-218, 969), (-118, 955), (53, 1010), (134, 1052), (175, 1094), (226, 1132), (261, 1184), (291, 1233), (330, 1300), (350, 1338), (355, 1377), (366, 1390), (376, 1463), (389, 1501), (397, 1582), (395, 1613), (418, 1671), (427, 1727), (412, 1787), (441, 1835), (490, 1888), (536, 1964), (568, 2022), (574, 2049), (622, 2132), (646, 2199), (721, 2403), (810, 2478), (1033, 2621), (1200, 2750), (1411, 2965), (1624, 3204), (1662, 3233), (1789, 3417), (1921, 3612), (2006, 3755), (2093, 4014), (2103, 4060), (2110, 4104), (2128, 4223), (2094, 4260), (1985, 4314), (1948, 4357), (1909, 4372), (1856, 4366), (1849, 4379), (1713, 4448), (1650, 4492), (1609, 4541), (1575, 4640), (1544, 4686), (1485, 4770), (1420, 4929), (1340, 5040), (1220, 5140), (1150, 5220), (1130, 5350), (1170, 5500), (1300, 5640), (1420, 5730), (1500, 5790), (1600, 5830), (1740, 5870), (1960, 6030), (2100, 6170)]]
FACE = np.array([(2060, 6260), (1900, 6110), (1690, 5945), (1590, 5905), (1470, 5860), (1360, 5790), (1230, 5700), (1080, 5520), (1040, 5350), (1060, 5200), (1130, 5110), (1260, 5000), (1363, 4880), (1402, 4819), (1474, 4625), (1585, 4454), (1726, 4371), (1768, 4336), (1905, 4240), (2050, 4155), (2068, 4099), (2042, 3999), (1975, 3869), (1962, 3822), (1717, 3465), (1519, 3217), (1322, 2997), (1221, 2860), (1115, 2785), (985, 2688), (907, 2632), (784, 2562), (718, 2492), (655, 2421), (578, 2321), (496, 2215), (436, 2133), (366, 2031), (318, 1917), (290, 1830), (288, 1799), (267, 1663), (278, 1498), (273, 1366), (231, 1254), (119, 1118), (46, 1066), (-72, 1036), (-135, 1021), (-208, 1020), (-285, 1045), (-504, 1096), (-650, 1130), (-758, 1150), (-817, 1098), (-847, 1024), (-880, 975), (-879, 907), (-855, 868), (-846, 827), (-799, 744), (-699, 617), (-600, 549), (-357, 440), (-240, 420), (-150, 380), (-70, 330), (-20, 290), (-12, 240), (5, 204), (12, 173), (-3, 132), (-10, 116), (-27, 105), (-47, 94), (-74, 74), (-117, 45), (-141, 29), (-198, 0), (-282, -27), (-420, -60), (-700, -130)], float)
AVENUE = np.array([(-700, -900), (-126, -196), (-21, -48), (-10, -37), (25, 7), (46, 36), (65, 63), (86, 89), (121, 136), (138, 159), (160, 184), (197, 225), (231, 259), (268, 289), (360, 370), (900, 840), (2100, 1885)], float)   # la ville est au-dessus du talus
ILES = [np.array([(-192, 459), (-156, 450), (-137, 438), (-128, 426), (-131, 422), (-150, 429), (-181, 444)], float),   # une petite île de galets, en face du pré
        np.array([(399, 1772), (412, 1742), (404, 1688), (394, 1655), (381, 1623), (379, 1579), (376, 1540), (366, 1494), (356, 1468), (355, 1474), (358, 1516), (358, 1548), (359, 1597), (354, 1641), (357, 1689), (373, 1730)], float), np.array([(389, 1812), (361, 1831), (357, 1851), (384, 1965), (426, 2021), (470, 2085), (503, 2122), (557, 2217), (602, 2275), (684, 2358), (671, 2298), (646, 2230), (615, 2154), (584, 2089), (533, 1994), (474, 1917), (429, 1872)], float),
        np.array([(312, 1692), (332, 1663), (340, 1615), (341, 1561), (335, 1502), (320, 1424), (310, 1403), (307, 1431), (311, 1515), (292, 1597), (284, 1665)], float), np.array([(1051, 2721), (1014, 2688), (1074, 2718), (1182, 2822)], float), np.array([(1291, 2892), (1275, 2888), (1325, 2959), (1376, 3020), (1406, 3033), (1409, 3016), (1380, 2976)], float)]   # les longues îles, en face des pins et du grand pré ; puis celles d'après le viaduc
SENTIER = [(724, 1195), (1890, 2190), (2436, 2640)]   # la trace de pas dans l'herbe, à deux mètres du chemin
BUTTES = [(1372, 1505, 4.6, 9., 1.25), (1690, 1840, 4.8, 9., 1.4), (1885, 2205, 4.2, 8., 1.5), (2190, 2400, 3.4, 5., 1.3), (3330, 3780, 2.7, 7., -.9)]   # un talus d'herbe à droite du chemin : du mètre au mètre de l'axe, où il commence, sa largeur, sa hauteur
# le coteau, à gauche : (au mètre de l'axe, où il commence, sur combien de mètres il monte, de combien) ; il reste haut ensuite. En haut passe le chemin de fer, puis c'est le village d'Abrest
COTEAU = np.array([(2960, 9, 45, 0), (3015, 8.5, 42, 4.6), (3090, 6, 30, 6.4), (3150, 2.9, 15, 7), (3240, 2.6, 13, 6.4), (3312, 2.5, 14, 5.8), (3345, 2.6, 12, 6.2), (3480, 2.8, 14, 7), (3560, 2.6, 11, 5.4), (3612, 2.5, 9.6, 4.7), (3680, 2.6, 12, 6), (3850, 2.7, 13, 7.4), (3990, 3.2, 15, 6.6), (4120, 4.5, 18, 5),
                   (4300, 3.4, 14, 5.4), (4480, 4., 14, 5), (4534, 5.5, 12, 4.6), (4610, 5., 16, 4.4), (4760, 4., 13, 5), (4940, 2.9, 11, 5.2), (5160, 2.8, 10, 4.8), (5400, 2.8, 10, 5.2), (5600, 2.8, 9.5, 5), (5760, 3., 8.5, 4.8), (5774, 6.4, 7, 4.7), (5801, 6.4, 7, 4.7), (5806, 3.2, 5.4, 4.7), (5818, 3.2, 5.4, 4.7), (5832, 3.2, 8, 4.7), (5900, 5, 10, 4.4), (6080, 7, 11, 4.5), (6220, 8.5, 10, 4), (6310, 9, 10, 0),
                   (6406, 3.6, 7.5, 0), (6424, 3.5, 7.2, 4.4), (6450, 3.4, 7., 5.4), (6485, 3.5, 7.4, 4.9), (6540, 3.8, 8.5, 3.2), (6610, 4.8, 12, 1.4), (6680, 7, 20, 0), (7500, 7, 20, 0)], float)
# les ruisseaux qui passent sous le chemin : (au mètre de l'axe, la demi-largeur du fond, la largeur de sa pente, jusqu'où à gauche, jusqu'où à droite, sa profondeur) ; la passerelle de bois, puis la vieille arche du belvédère
RUS = [(4534, 1.3, 1.9, 26, 70, 1.75), (5811, 2.5, .8, 12.5, 14, 2.5)]
# la voie ferrée autour de l'avenue des Sources : sa ligne, sa hauteur (elle ne change pas), la demi-largeur de sa plate-forme, la pente de ses talus
RAIL, RAIL_HAUT, PLATE, TALUTE = np.array([(2153, 4450), (2150, 4480), (2139.5, 4550), (2131.5, 4598), (2125.5, 4628), (2122.3, 4648), (2122, 4668), (2122.5, 4700), (2123, 4760), (2122.5, 4815), (2119, 4850), (2112, 4890), (2101, 4930), (2089, 4966), (2051, 5061), (2027, 5100), (2007, 5135), (1978, 5182), (1861, 5400), (1845, 5434), (1836, 5464), (1832, 5510), (1832, 5700)], float), 7.5, 3., 1.35
# le viaduc d'Abrest (la ligne de Vichy à Riom), à sa vraie place : ses deux bouts, la hauteur de sa voie au-dessus du chemin, sa demi-largeur ; le chemin passe dessous
VIADUC, VOIE_HAUTE, DEMI_PONT = np.array([(667, 2112), (563, 2406)], float), 16.6, 4.6
def en_viaduc(x, z):
    """(le long du viaduc depuis le coteau, à côté de son milieu : positif vers Vichy)"""
    e = VIADUC[1] - VIADUC[0]; e = e / np.hypot(*e); a, b = x - VIADUC[0, 0], z - VIADUC[0, 1]; return a * e[0] + b * e[1], b * e[0] - a * e[1]
PONCEAU, FOSSE, CREUX = 3612, 2.6, 1.75   # où passe le petit pont du chemin de fer, à gauche, et la passerelle ; la demi-largeur du fossé qu'ils franchissent, sa profondeur
EAU, HAUT, RETRAIT, TALUS = -1.35, 6., 4., 11.   # le niveau de l'eau, celui de l'avenue ; le haut du talus passe à RETRAIT mètres de l'avenue, il s'étale sur TALUS mètres au plus
NIVEAUX = [(0, 0), (150, 0), (205, -.3), (265, .05), (330, .45), (400, .25), (470, .5), (600, .2), (760, .6), (900, .3), (1060, .7), (1200, .35), (1360, .9), (1520, .5), (1700, .75), (1900, .6), (2050, .8), (2180, 1.1), (2300, 1.3), (2400, 1.15), (2550, 1.5), (2700, 1.05), (2820, .9), (2960, 1.25), (3100, 1.6), (3230, 1.25), (3312, 1.05), (3420, 1.5), (3540, 1.3), (3612, 1.1), (3760, 1.65), (3900, 1.3), (4010, 1.6), (4140, 1.4), (4300, 1.7), (4450, 1.35), (4516, 1.35), (4526, 1.75), (4534, 1.95), (4542, 1.75), (4552, 1.35), (4640, 1.4), (4800, 1.15), (5000, 1.35), (5200, 1.1), (5400, 1.4), (5600, 1.2), (5750, 1.55), (5830, 1.6), (5950, 1.4), (6100, 1.9), (6250, 2.5), (6340, 3.), (6410, 3.), (6440, 3.5),
           (6590, 8.1), (6640, 8.4), (6720, 8.1), (6795, 7.3), (6962, 7.3), (7100, 7.7), (7250, 7.2), (7360, 7.4), (7422, 7.4)]   # la hauteur du chemin, mètre par mètre : presque plat, sauf la petite côte après l'avenue (3 %)


def ligne(P, flou=4., pas=1.):
    """des points de passage -> une ligne douce, un point par mètre"""
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; s = np.linspace(0, d[-1], int(d[-1] * 2) + 1); Q = np.stack([trace.flouter(np.interp(s, d, P[:, k]), flou * 2) for k in (0, 1)], 1); d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; s = np.linspace(0, d[-1], int(round(d[-1] / pas)) + 1)
    return np.stack([np.interp(s, d, Q[:, k]) for k in (0, 1)], 1)


def droite(P, ferme=False):
    """la droite de chaque point, dans le sens de la marche"""
    w = np.roll(P, -1, 0) - np.roll(P, 1, 0) if ferme else np.gradient(P, axis=0); w /= np.hypot(*w.T)[:, None]; return np.c_[-w[:, 1], w[:, 0]]


def large(nom): return ROUTES[nom][0] if nom in ROUTES else DEMI


def goutte(p, w):
    """le demi-tour : deux branches qui s'écartent, et l'arc qui les joint, pris par la droite. p : le bout du chemin ; w : sa direction"""
    w = np.array(w) / np.hypot(*w); r = np.array([-w[1], w[0]]); a = np.arcsin(BOUCLE / RECUL); c = p + w * RECUL
    A = [c + BOUCLE * (r * np.cos(u) + w * np.sin(u)) for u in np.linspace(-a, np.pi + a, 60)]; return np.r_[[p], A, [p]], c


def polygone(P, x, z):
    """la distance au bord d'un polygone, négative dedans ; à plus de 40 m, à peu près"""
    P = np.asarray(P, float); c = P.mean(0); d = np.hypot(x - c[0], z - c[1]) - np.hypot(*(P - c).T).max(); k = d < 40
    if not k.all(): D = np.maximum(d, 0); D[k] = polygone(P, x[k], z[k]) if k.any() else 0; return D
    D, dedans = np.full(len(x), 1e9), np.zeros(len(x), bool)
    for a, b in zip(P, np.roll(P, -1, 0)):
        w = b - a; u, v = x - a[0], z - a[1]; t = np.clip((u * w[0] + v * w[1]) / (w @ w), 0, 1); D = np.minimum(D, np.hypot(u - t * w[0], v - t * w[1])); k = (a[1] > z) != (b[1] > z)
        dedans ^= k & (x < a[0] + (z - a[1]) * w[0] / (w[1] if w[1] else 1e-9))
    return np.where(dedans, -D, D)


def paquets(f, x, z, n=10000):
    """f(x, z) calculé par paquets, côte à côte ; f rend un tableau ou plusieurs"""
    if len(x) <= 2 * n: return f(x, z)
    with ThreadPoolExecutor(8) as E: L = list(E.map(lambda i: f(x[i:i + n], z[i:i + n]), range(0, len(x), n)))
    return tuple(np.concatenate(v) for v in zip(*L)) if isinstance(L[0], tuple) else np.concatenate(L)


def fondre(a, b, k, coin=1.):
    """la réunion de deux formes, avec un congé dans le coin ; coin : 0 là où il n'en faut pas. Règle (30/12) : c'est la taille du congé qui diminue, jamais sa force ; un demi-congé laissait un angle vif"""
    k = np.maximum(k * coin, 1e-3); h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4


class Arbre:
    """l'index d'une ligne, un seul fil par question : les paquets occupent déjà tous les cœurs"""
    def __init__(s, a): s.a = a
    def query(s, q, workers=1, **k): return s.a.query(q, workers=1, **k)


class Lieu:
    """le sol de la voie verte ; les autres fichiers de l'atelier s'en servent comme du relief du petit col (hauteur, eau, lignes, chemin, arbre)"""
    ponts, panneaux = [], []

    def __init__(s):
        s.bords_eau = [trace.Ligne("", np.c_[q, q[:, 0] * 0], 0) for q in (ligne(RIVE, 5.), ligne(FACE, 7.))]; s.ville = trace.Ligne("", np.c_[ligne(AVENUE, 3.), np.zeros(len(ligne(AVENUE, 3.)))], 0); s.axe = ligne(AXE); s.n = len(s.axe); s.y = trace.flouter(np.interp(np.arange(s.n), *np.array(NIVEAUX, float).T), 8); g0, s.c0 = goutte(s.axe[0], s.axe[0] - s.axe[5])
        plein = lambda P, y: trace.Ligne("", np.c_[P, np.broadcast_to(y, len(P))], DEMI, "terre"); s.voie = plein(s.axe, s.y); s.tours = [trace.Ligne("", np.c_[ligne(g, 1.5), np.full(len(ligne(g, 1.5)), y)], DEMI + .9, "terre") for g, y in ((g0, s.y[0]),)]; s.branches = {}
        for nom, P in SUITES.items():
            k = int(np.hypot(*(s.axe - P[0]).T).argmin()); Q = ligne(P); y = np.full(len(Q), s.y[k])
            if nom == "piste": y = s.y[k] + (HAUT - s.y[k]) * lisse(35, 95, np.arange(len(Q)))
            if nom in ROUTES: y = np.full(len(Q), s.y[ROUTES[nom][1]])
            if nom == "route": q = np.maximum(Q[:, 0] - 2146, 0); y = y + trace.flouter(np.where(q < 210, .068 * q, .068 * 210 + .02 * (q - 210)), 10)   # après le pont, l'avenue est une vraie côte (vidéo, 23 min 48 ; Kiki, 24/12)
            l = s.branches[nom] = plein(Q, y); l.demi = large(nom); l.depart = l.demi if nom in ROUTES else max(l.demi, float(demi(k)))   # règle : un chemin qui part a d'abord la largeur du nôtre, puis prend la sienne : pas de cran au croisement
        t, o = en_viaduc(*s.axe.T); s.sous_pont = float(s.y[np.where((t > 20) & (t < 60), np.abs(o), 99).argmin()])   # la hauteur du chemin sous le viaduc
        s.lignes = [s.voie, *s.tours, *s.branches.values()]; s.vus = threading.local(); s.rail = trace.Ligne("", np.c_[ligne(RAIL, 5.), np.full(len(ligne(RAIL, 5.)), RAIL_HAUT)], PLATE)
        for l in [*s.lignes, *s.bords_eau, s.ville, s.rail]: l.arbre = Arbre(l.arbre)
        for l in s.branches.values(): d, _, _, c = s.voie.place(*l.P[:, :2].T)[:4]; l.cote = d * c; l.sens = np.sign(l.cote[5:120].sum()); l.ecart = l.place(*s.axe.T)[0]   # de quel côté du chemin elle est, tout du long ; à quelle distance d'elle passe le chemin
        s.chemin = s.tour(); s.arbre = trace.cKDTree(np.c_[s.chemin[0], s.chemin[1]])

    def dalles(s):
        """sous la grande arche, le chemin est une dalle de ciment, en quatre morceaux : à quels mètres de l'axe ils se touchent"""
        return int(np.abs(en_viaduc(*s.axe.T)[1]).argmin()) + 4.6 * np.arange(-2, 3)

    def tour(s):
        """la ligne du cycliste, un point par mètre, dans un seul sens : du départ (le mètre 0) au portail (arrivee), puis l'esplanade. Le jeu, lui, ne connaît que des boucles : les derniers points sont ceux d'avant le départ,
        où la caméra se tient quand on part ; personne ne roule d'un bout à l'autre du saut"""
        P = s.axe + droite(s.axe) * VOIE; k = int(np.hypot(*(P[:200] - APPARAIT).T).argmin()); s.n0 = k; P = np.r_[P[k:-2], P[:k]]; s.saut = s.n - 2 - k; s.arrivee = PORTAIL - k; return P[:, 0], P[:, 1], np.r_[s.y[k:-2], s.y[:k]]

    def place(s, l, x, z):
        """l.place, gardé tant qu'on parle des mêmes points : le sol, l'eau et la hauteur posent tous la même question"""
        v = s.vus.__dict__
        if v.get("x") is not x or v.get("z") is not z: v.clear(); v["x"], v["z"] = x, z
        if id(l) not in v: v[id(l)] = l.place(x, z)
        return v[id(l)]

    def plat(s, x, z):
        """la hauteur du chemin en face de chaque point ; entre deux branches, un mélange : jamais de marche"""
        S, Y = np.zeros(len(x)), np.zeros(len(x))
        for l in s.lignes: d, _, y = s.place(l, x, z)[:3]; w = 1 / (np.maximum(d - DEMI, 0) + .15) ** 3; S += w; Y += w * y
        return Y / S

    def roule(s, x, z):
        """la distance au bord de ce qui se roule (négative dedans) : le chemin et ses boucles, la cour, la terrasse"""
        u = s.place(s.voie, x, z); f = np.where(u[0] < 1e3, u[0] - demi(u[1]) - .035 * np.sin(u[1] * .9) * np.sin(u[1] * .23 + u[3]), 1e3); v = u[0] * u[3]
        for l in s.tours: f = fondre(f, s.place(l, x, z)[0] - l.demi, 3.)
        for l in s.branches.values():   # règle (Kiki, 24/12 : « jamais de bosse en face d'un croisement ») : seul le coin entre deux chemins s'arrondit ; le bord d'en face continue tout droit
            d, i = s.place(l, x, z)[:2]; c = np.interp(i, np.arange(len(l.cote)), l.cote); coin = lisse(.9, 3.2, c) * lisse(-.6, .6, v) + lisse(-.9, -3.2, c) * lisse(.6, -.6, v)
            large_ = np.interp(i, (0, 18, 55), (l.depart, l.depart, l.demi))
            if l.demi <= DEMI:   # règle (Kiki, 30/12 : « il se rétrécit bizarrement », « un petit bourrelet ») : l'arrondi ne se fait que là où les deux bords se coupent (na, nb : vers où l'on s'éloigne de chacun) ; deux bords qui se suivent n'en ont pas besoin
                q = [x - np.interp(i, np.arange(len(l.P)), l.P[:, 0]), z - np.interp(i, np.arange(len(l.P)), l.P[:, 1])]; na = [x - np.interp(u[1], np.arange(s.n), s.axe[:, 0]), z - np.interp(u[1], np.arange(s.n), s.axe[:, 1])]
                coin = np.clip(1.5 * (1 - (na[0] * q[0] + na[1] * q[1]) / np.maximum(u[0] * d, 1e-3)), 0, 1) * lisse(-.6, .6, v * np.where(np.abs(c) > .5, np.sign(c), l.sens))
            if l.demi <= DEMI: d = np.where((np.minimum(i, len(l.cote) - 1 - i) < 14) & (v * l.sens < 0), np.maximum(d, f + large_), d)   # et le bout de ce chemin ne dépasse pas de l'autre côté du nôtre
            if l.demi > DEMI: coin = coin * lisse(1.6, 4.6, np.interp(u[1], np.arange(s.n), l.ecart))   # une route plus large que nous : pareil, vu d'elle
            f = fondre(f, d - large_, 5. if l.demi > DEMI else 4., coin)
        for P, k in ((COUR, 2.), (PLACETTE, 2.2), (PARVIS, .8)): f = fondre(f, polygone(P, x, z), k)
        return f

    def rive(s, x, z, f=None):
        """la distance à l'eau : positive sur la terre. L'eau reste à 3,4 m au moins du bord du chemin, sauf devant la terrasse et sous le belvédère"""
        a, b = (s.place(l, x, z) for l in s.bords_eau); e = np.maximum(np.maximum(-a[0] * a[3], -b[0] * b[3]), s.ile(x, z)); f = s.roule(x, z) if f is None else f; d = polygone(DALLE, x, z); u = s.place(s.voie, x, z)[1]; pres = 3.4 - 1.6 * lisse(5750, 5765, u) * lisse(5835, 5820, u); return np.maximum(np.maximum(e, (pres - f) * lisse(.5, 5, d) - 9 * lisse(5, .5, d)), .3 - f)

    def ile(s, x, z):
        """la distance au bord de l'île la plus proche, positive dedans ; ses bords sont découpés par le courant"""
        return -np.min([polygone(P, x, z) for P in ILES], 0) + .9 * np.sin(x * .23 + 1.7 * np.sin(z * .11)) + .5 * np.sin(z * .47 + x * .19)
    def en_ile(s, x, z): a, b = (s.place(l, x, z) for l in s.bords_eau); return (np.maximum(-a[0] * a[3], -b[0] * b[3]) < -.5) & (s.ile(x, z) > -.5)   # sur une île, et pas sur une rive

    def eau(s, x, z): return paquets(s.rive, np.asarray(x, float).ravel(), np.asarray(z, float).ravel())

    def haut(s, x, z):
        """la distance au haut du talus, positive en bas ; le talus lui-même va de 0 à TALUS"""
        d = s.place(s.ville, x, z); return d[0] * d[3] - RETRAIT

    def coteau(s, h, Y, x, z, f, u, v):
        """après le grand pré : le coteau, à gauche ; les deux bouts du viaduc, à la hauteur de sa voie ; le fossé du petit pont"""
        d, l, k = (np.interp(u, COTEAU[:, 0], c) for c in COTEAU[:, 1:].T); d_ = np.abs(v); k = k * lisse(5.4, 11, s.place(s.branches["route"], x, z)[0]) * np.where(u > 6330, lisse(95, 45, d_), 1.); h = h + k * lisse(0, 1, (-v - d) / l) + .5 * k * lisse(12, 110, -v - d - l)
        t, o = en_viaduc(x, z); L = np.hypot(*(VIADUC[1] - VIADUC[0])); haut = s.sous_pont + VOIE_HAUTE - .4; bout = lambda b, large: lisse(0, 1, b) * lisse(large, 5.5, np.abs(o)); a = bout((1. - t) / 7, 34) * lisse(-190, -70, t); b = bout((t - L + 2) / 7, 30) * lisse(L + 230, L + 90, t); q = np.maximum(a, b); h = np.where(q > 0, np.maximum(h, h + (haut - h) * q), h)
        p, w = s.axe[PONCEAU], s.axe[PONCEAU + 3] - s.axe[PONCEAU - 3]; w = w / np.hypot(*w); m, g = (x - p[0]) * w[0] + (z - p[1]) * w[1], (z - p[1]) * w[0] - (x - p[0]) * w[1]
        gauche = lisse(FOSSE + .45, FOSSE, np.abs(m)) * lisse(-34, -29, g) * (g < 0); droit = lisse(FOSSE + .9, FOSSE - 1.1, np.abs(m)) * lisse(70, 30, g) * (g > 0); creux = lisse(.06, .5, f); fond = Y - CREUX + .5 * lisse(.4, FOSSE, np.abs(m))
        h = h * (1 - gauche * creux) + fond * gauche * creux; return h * (1 - droit * creux) + np.minimum(h, fond) * droit * creux

    def sud(s, h, Y, x, z, f, u, v):
        """passé le bois d'Abrest : les fossés des deux ruisseaux ; la voie ferrée, en remblai ou en déblai, avec ses talus ; l'avenue la coupe à pic, entre les murs du pont"""
        creux = lisse(.2, 1., f)
        for u0, demi, bord, g, d, fond in RUS:
            p, w = s.axe[u0], s.axe[u0 + 3] - s.axe[u0 - 3]; w = w / np.hypot(*w); m, o = np.abs((x - p[0]) * w[0] + (z - p[1]) * w[1]), (z - p[1]) * w[0] - (x - p[0]) * w[1]
            q = creux * np.clip((demi + bord - m) / bord, 0, 1) * lisse(-g - .5, -g, o) * lisse(d + 8, d, o); q = q * q * (3 - 2 * q); h = h * (1 - q) + (Y - fond) * q
        d, a, y = s.place(s.rail, x, z)[:3]; k = np.maximum(d - PLATE, 0) / TALUTE; q = np.clip(h, y - k, y + k); return h + (q - h) * lisse(20, 80, a) * lisse(5.6, 6.3, s.place(s.branches["route"], x, z)[0]) * lisse(.1, .9, f)

    def hauteur(s, x, z, tout=False):
        x, z = np.asarray(x, float).ravel(), np.asarray(z, float).ravel()
        if len(x) > 20000: L = paquets(lambda a, b: s.hauteur(a, b, True), x, z); return L if tout else L[0]
        f = s.roule(x, z); w = s.rive(x, z, f); Y = s.plat(x, z); b = np.min([polygone(P, x, z) for P in BATIS], 0); e = np.maximum(np.minimum(f - .45, b - .3), 0)
        h2 = np.maximum(s.haut(x, z), 0); p = np.clip(1 - h2 / np.clip(e + h2, 1., TALUS), 0, 1); r = lisse(.0, .16, p) * p; h = Y + (HAUT - Y) * (1 - (1 - r) ** 1.35) + (.35 * ondes(x * 1.3, z * 1.3) * lisse(3, 16, e) + .22 * ondes(x * 4.1, z * 4.1) * lisse(.6, 2.5, e) * lisse(0, .25, p) * lisse(1, .8, p)) * lisse(1, 9, w)
        d, u, _, v = s.place(s.voie, x, z)[:4]; v = v * d
        for u0, u1, d, l, k in BUTTES: h = h + k * lisse(u0, u0 + 25, u) * lisse(u1, u1 - 25, u) * lisse(d, d + l, v) * lisse(d + 40, d + l + 6, v)
        if u.max() > COTEAU[0, 0]: h = s.coteau(h, Y, x, z, f, u, v)
        if u.max() > 4100: h = s.sud(h, Y, x, z, f, u, v)
        B = np.clip(np.maximum(w, 0) + e, .3, 7.); q = np.clip(w / B, 0, 1); h = np.where(w < 7, EAU + (h - EAU) * (1 - (1 - q) ** 1.9), h); h = np.where(w <= 0, EAU, h)
        ile = s.en_ile(x, z) & (w > 0); h = np.where(ile, EAU + .82 * (1 - (1 - np.clip(w / 10, 0, 1)) ** 1.7) + .1 * ondes(x * 2.3, z * 2.3) * lisse(1, 5, w), h)   # règle (Kiki, 30/12, qui y passe en kayak) : une île de l'Allier est un banc de galets, à peine sorti de l'eau
        return (h, w, f, np.full(len(x), 99.)) if tout else h


if __name__ == "__main__":   # le plan, à regarder : python atelier/voie_trace.py image.png
    import sys
    from PIL import Image
    L = Lieu(); g = np.arange(0, relief.COTE, 1.5); X, Z = np.meshgrid(relief.X0 + g, relief.Z0 + g); h, w, f, _ = L.hauteur(X, Z, True); C = np.stack([90 + 12 * h, 130 + 12 * h, 70 + 12 * h], 1); C[f < 0] = 214, 200, 170; C[polygone(DALLE, X.ravel(), Z.ravel()) < 0] = 230, 230, 235; C[L.place(L.rail, X.ravel(), Z.ravel())[0] < 1.4] = 60, 50, 60; C[w < 0] = 90, 150, 170
    im = np.clip(C, 0, 255).reshape(*X.shape, 3).astype("u1"); x, z, y = L.chemin; j, i = ((z - relief.Z0) / 1.5).astype(int), ((x - relief.X0) / 1.5).astype(int); k = (np.minimum(i, j) >= 0) & (np.maximum(i, j) < len(g)); im[j[k], i[k]] = 200, 30, 30
    for P in BATIS: im[(polygone(P, X.ravel(), Z.ravel()) < 0).reshape(X.shape)] = 120, 90, 80
    Image.fromarray(im).save(sys.argv[1]); X, Z = x, z; W = droite(np.c_[X, Z], True); D = [np.array([L.roule(X + W[:, 0] * d, Z + W[:, 1] * d) for d in np.arange(0, 5, .1) * s]) for s in (-1, 1)]; g, d = (np.r_[q < 0, np.zeros((1, len(x)), bool)].argmin(0) * .1 for q in D)
    print(len(x), "m de tour ; l'aller", L.n, "m ; à gauche", g.min(), int(g.argmin()), "à droite", d.min(), int(d.argmin()), "; pente au plus", round(float(np.abs(np.diff(y)).max()) * 100, 1), "%")
