"""Le récap du matin de l'Infirmière Joëlle (Kiki, 06/11) : moqueuse, taquine, passive-agressive, et au courant de ce qui se passe dans le vrai monde : dès qu'un jour va contre
le sport (GTA 6, le lendemain du Super Bowl, le 1er janvier), elle s'en sert. Coquine dans le ton, jamais au-delà : du sous-entendu de comptoir, rien de sexuel.
Comme pour le rival : jamais le poids ; une montre oubliée ne se reproche pas au joueur ; pas de vanne sur le sport si sa montre ne le mesure pas (sport_vu) ; pas de genre dans ses phrases (« Tu as », pas « tu es fatigué »).
Ni points ni règles ici : du texte, choisi d'après la date, pour que deux jours de suite ne se ressemblent pas. {nom} et {bonus} sont remplis par le téléphone.

Chaque matin : un jour spécial (SORTIES, evenement, FIXES), sinon l'air du temps deux jours sur trois (air : politique, pop culture, saison, petites choses de la vie), puis la
nuit, puis hier. Les listes sont longues exprès (Kiki, 16/12 : « beaucoup plus de lignes ») : une phrase ne revient pas avant plusieurs semaines. Politique : on se moque de la
vie politique en général, jamais d'un parti, d'un camp ni d'une personne.

SORTIES : les dates qui changent d'une année à l'autre, à tenir à jour (une sortie repoussée se corrige ici, et seulement ici)."""
import datetime as dt
import hashlib

from chiffres import hm, nombre

SORTIES = {
    dt.date(2026, 11, 18): "Demain, GTA 6. Tu as préparé tes excuses, ta manette et ton canapé. Moi, j'ai préparé ton dossier. Sors marcher aujourd'hui, parce que demain, je sais déjà.",
    dt.date(2026, 11, 19): "GTA 6 sort aujourd'hui. Treize ans que tu attends ça, et treize ans que tu remets le sport à plus tard. Ton personnage va courir des kilomètres. Toi, tu fais comment ?",
    dt.date(2026, 11, 20): "Alors, cette première nuit à Vice City ? Ça se voit d'ici. Ton personnage a fait plus de pas que toi cette semaine, et lui, il n'existe pas.",
    dt.date(2026, 12, 17): "Dune et les Avengers sont sortis le même jour. Si tu vas voir les deux, ça fait une journée entière dans un fauteuil. Le cinéma est à combien de pas, exactement ?",
    dt.date(2026, 12, 18): "Un Cadoizo géant débarque aujourd'hui, et vous devez le battre ensemble. J'ai préparé des lits. Pas pour lui.",
    dt.date(2026, 12, 23): "Il te reste un jour pour les cadeaux, et tu n'as rien acheté, je le lis sur ton visage. Bonne nouvelle : courir les magasins en panique, ça compte dans tes pas.",
    dt.date(2027, 1, 6): "Les soldes et la galette le même jour. Tu vas courir vers l'un, et marcher pour oublier l'autre. Le destin fait parfois bien les choses.",
    dt.date(2027, 1, 7): "The Pitt revient : des soignants épuisés qui courent quinze heures d'affilée. Toi, tu appelles ça une série. Moi, j'appelle ça un jeudi.",
    dt.date(2027, 1, 14): "Wembanyama joue à Paris ce soir. Deux mètres vingt-quatre, et il court quand même. Toi, c'est quoi l'excuse, déjà ?",
    dt.date(2027, 1, 28): "Metroid Ravenous sort aujourd'hui. Samus explore des kilomètres de couloirs en armure, toute seule, sans se plaindre. Je dis ça, je regarde tes chaussons.",
    dt.date(2027, 1, 29): "Alors, Metroid ? Tu as cherché la sortie toute la nuit. Elle est derrière toi, c'est la porte d'entrée. Elle donne sur la rue. On peut y marcher.",
    dt.date(2027, 1, 31): "Finale du Mondial de handball aujourd'hui. Soixante minutes à courir, sauter et tomber. Rien que d'en parler, j'ai senti ton canapé se crisper.",
    dt.date(2027, 2, 6): "Les Bleus entrent dans le Tournoi des Six Nations aujourd'hui. Quatre-vingts minutes d'effort, dont zéro pour toi. Marche avant le coup d'envoi.",
    dt.date(2027, 2, 25): "Nouveau Hyrule Warriors : mille ennemis à la minute, et un seul pouce qui travaille. Ce n'est pas une séance de musculation, j'ai vérifié.",
    dt.date(2027, 4, 8): "La fin du remake de Final Fantasy VII sort aujourd'hui. Ils ont mis des années, mais ils sont allés au bout. Je dis ça pour tes résolutions de janvier.",
    dt.date(2027, 4, 17): "Veille d'élection : plus personne n'a le droit de faire campagne. Profites-en, c'est le jour le plus calme depuis un an. Va marcher dans le silence.",
    dt.date(2027, 4, 18): "Premier tour de la présidentielle. Vote pour qui tu veux, je ne veux rien savoir. Mais vas-y à pied : au moins une décision que tu ne regretteras pas.",
    dt.date(2027, 4, 19): "Lendemain de premier tour. Tout le monde a gagné, à les entendre. Toi, au moins, j'ai les chiffres officiels.",
    dt.date(2027, 4, 28): "Zelda arrive au cinéma. Link traverse un royaume entier à pied pour rendre service. Toi, tu demandes s'il y a un parking.",
    dt.date(2027, 5, 2): "Second tour aujourd'hui. Ne prends pas la voiture pour aller au bureau de vote. Fais même un détour, la démocratie t'attendra jusqu'à ce soir.",
    dt.date(2027, 5, 3): "Le pays a fait son choix. Il reste le tien : escalier ou ascenseur ? Attention, il n'y a pas de vote blanc.",
    dt.date(2027, 5, 15): "Finale de l'Eurovision ce soir. Des gens vont courir, sauter et prendre feu en chantant. Toi, tu vas tenir une télécommande et donner ton avis.",
    dt.date(2027, 5, 16): "Lendemain d'Eurovision. Tu cries au scandale, je suppose, comme tous les ans. Tes pas d'hier, en revanche, personne ne te les a volés.",
    dt.date(2027, 5, 26): "Un nouveau Star Wars au cinéma. La Force est avec eux. Pour toi, il y a des pompes dans l'appli, c'est le même principe.",
    dt.date(2027, 6, 24): "La Coupe du monde de football commence au Brésil. Les joueuses vont courir dix kilomètres par match. Toi, dix allers-retours au frigo. Compte-les, ça peut aider.",
    dt.date(2027, 7, 2): "Le Tour de France part d'Édimbourg. Trois semaines de vélo pour eux, trois semaines de sieste devant l'étape pour toi. Un coup de pédale te ferait du bien, entre nous.",
    dt.date(2027, 7, 25): "Le Tour de France se termine aujourd'hui. Plus de sieste officielle l'après-midi. Je sais, c'est une période difficile. On est là.",
    dt.date(2027, 10, 1): "La Coupe du monde de rugby commence en Australie. Les matchs tombent le matin chez nous : plus besoin de veiller, donc plus d'excuse pour tes nuits.",
    dt.date(2027, 11, 13): "Finale de la Coupe du monde de rugby. Quoi qu'il arrive, avant ce soir, tu donneras des cours de mêlée. Montre-moi d'abord que tu sais te relever du canapé.",
}


def _dimanche(annee, mois, rang):
    """Le rang-ième dimanche du mois (-1 : le dernier)."""
    if rang < 0:
        suivant = dt.date(annee + mois // 12, mois % 12 + 1, 1)
        j = suivant - dt.timedelta(days=1)
        return j - dt.timedelta(days=(j.weekday() + 1) % 7)
    j = dt.date(annee, mois, 1)
    return j + dt.timedelta(days=(6 - j.weekday()) % 7 + 7 * (rang - 1))


def _jeudi(annee, mois, rang):
    j = dt.date(annee, mois, 1)
    return j + dt.timedelta(days=(3 - j.weekday()) % 7 + 7 * (rang - 1))


def paques(annee):
    """Le dimanche de Pâques (calcul grégorien)."""
    a, b, c = annee % 19, annee // 100, annee % 100
    d, e, f = b // 4, b % 4, (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    mois, jour = (h + l - 7 * m + 114) // 31, (h + l - 7 * m + 114) % 31 + 1
    return dt.date(annee, mois, jour)


FIXES = {
    (1, 1): "Bonne année. Tu sens encore le champagne depuis l'accueil. Ta bonne résolution, c'est moi qui l'ai prise pour toi : aujourd'hui, on marche. Doucement, je sais, ta tête.",
    (1, 6): "Galette des rois aujourd'hui. Une part, c'est environ 6 000 pas. Je dis ça, je ne dis rien. Si tu as la fève, ta couronne ne te dispense de rien.",
    (1, 2): "Deuxième jour de tes bonnes résolutions. En général, c'est là que ça se gâte. Fais-moi mentir, j'adore ça.",
    (1, 15): "Mi-janvier. Les salles de sport commencent à se vider, les abonnements restent. Toi, tu n'as même pas besoin d'abonnement : le trottoir est gratuit.",
    (2, 2): "Chandeleur. Chaque crêpe se paie en pas, et j'ai ta montre. Fais-les sauter tant que tu veux, le seul qui ne saute pas, c'est toi.",
    (2, 14): "Joyeuse Saint-Valentin. Personne ne t'a écrit ? Moi, je pense à toi tous les matins. Enfin, à ton cœur au repos. Il faut bien que quelqu'un s'y intéresse.",
    (2, 27): "C'est l'anniversaire de Pokémon. Plus de trente ans qu'ils se battent à ta place. Aujourd'hui, c'est toi qui sors de ta ball.",
    (3, 8): "Journée des droits des femmes. Garde ta rose. Ce que je veux, c'est qu'on m'écoute, au moins une fois dans l'année.",
    (3, 14): "3,14 : c'est la journée de pi. Trois kilomètres quatorze, ça se marche très bien. Les autres décimales, je te les laisse pour demain.",
    (3, 17): "Saint-Patrick. Le trèfle est vert, la bière est verte, et demain, ton teint sera assorti. Marche tant que tu tiens droit.",
    (3, 20): "C'est le printemps. Les bourgeons sortent, les oiseaux sortent, même les escargots sortent. Je n'insiste pas.",
    (4, 1): "J'ai regardé tes chiffres : tu es en pleine forme, tu marches beaucoup, je suis impressionnée. Poisson d'avril.",
    (5, 1): "Fête du Travail. Tu ne travailles pas : tu n'as donc aucune excuse. Le muguet ne pousse pas sur ton canapé.",
    (5, 4): "May the Fourth. Yoda a près de neuf cents ans, une canne, et il saute encore partout. Toi, tu fais du bruit en te levant.",
    (5, 8): "8 Mai. Encore un jour férié. Au mois de mai, tu travailles moins que mes Leveinard, et eux, ils ont le dos en miettes.",
    (6, 21): "Fête de la musique. Ce soir, tout le monde danse. Si ta montre ne voit rien bouger, je le saurai, et je le répéterai.",
    (7, 14): "14 Juillet. Des gens défilent au pas depuis ce matin, et eux, ils les font. Regarder le feu d'artifice assis, ça ne compte pas.",
    (8, 15): "15 août. Tout est fermé : plus de courses, plus de prétexte, rien à faire qu'aller marcher. Quelle malchance pour toi.",
    (9, 1): "C'est la rentrée. Les enfants reprennent le chemin de l'école à pied. Prends-en de la graine.",
    (9, 21): "Dernier jour de l'été, ou presque. Le maillot de bain peut retourner dans son tiroir. Les baskets, non.",
    (10, 31): "Halloween ce soir. Avec ta tête de ce matin, tu peux économiser le déguisement. Les bonbons, en revanche, je les compte.",
    (11, 1): "Lendemain d'Halloween. Je ne demande pas combien de bonbons tu as volés aux enfants. Je demande juste combien de pas tu vas faire pour les rendre.",
    (11, 11): "Jour férié. Tu vas me dire que c'est un jour de repos. Ils ont défilé, eux. À pied.",
    (12, 21): "C'est l'un des jours les plus courts de l'année. Tu as donc encore moins de temps que d'habitude pour ne rien faire. Dépêche-toi.",
    (12, 24): "Réveillon ce soir. Je ne te demande pas d'être sage, je te demande d'avoir marché avant. Après, je ne réponds plus de rien.",
    (12, 25): "Joyeux Noël. La dinde n'a pas fait ses 5 000 pas, et regarde comment ça a fini pour elle. Je dis ça pour toi.",
    (12, 26): "Encore de la bûche au petit-déjeuner, je le vois d'ici. Le Père Noël a fait le tour du monde en une nuit. Toi, le tour du pâté de maisons, ce serait déjà ça.",
    (12, 31): "Ce soir, tu vas jurer de te mettre au sport. Je note. Je note tous les ans.",
}
# Les phrases, sans accord qui dirait si la personne est un homme ou une femme. Pour en ajouter : une ligne de plus, c'est tout.
LUNDI = (
    "Lundi. Je sais. Moi aussi. Mais moi, je suis debout depuis 5 h.",
    "Lundi matin, et ta semaine commence aussi fort que la précédente s'est finie. C'est-à-dire pas fort.",
    "Une nouvelle semaine toute propre. On va voir combien de temps elle le reste.",
    "Lundi. Les compteurs sont à zéro. Les tiens ont l'habitude, remarque.",
    "C'est lundi. Même Ronflex a soupiré en te voyant arriver.",
    "Lundi. Tu avais dit que tu commençais lundi. J'ai noté la phrase. Pas le lundi.",
    "Un lundi de plus. Garfield les déteste aussi, et tu as vu sa silhouette.",
    "Lundi. Première réunion de la semaine : toi, tes baskets, dans dix minutes devant la porte.",
    "C'est lundi, et ton café a l'air plus motivé que toi. Bois-le en marchant, vous serez deux.",
    "Nouvelle semaine. Tes amis repartent de zéro, eux aussi : profite, ça ne va pas durer.",
    "Lundi. Le week-end t'a fait du mal, ça se voit. Ne t'excuse pas, marche.",
)
VENDREDI = (
    "Vendredi. Ce n'est pas une autorisation.",
    "Vendredi : je sens que ta montre va passer une soirée très calme.",
    "C'est vendredi, tu as déjà la tête au canapé. Fais au moins le chemin à pied.",
    "Vendredi. L'apéro est à 19 h, tes pas sont à faire avant. L'ordre est important.",
    "Enfin vendredi. Tu as survécu à la semaine. La semaine a un avis plus réservé.",
    "Vendredi. Je ne veux rien savoir de ta soirée. Ta montre me racontera tout demain.",
    "C'est vendredi, et il paraît que tu vas te coucher tôt. J'ai ri. Les Leveinard ont ri.",
    "Vendredi. Dernière chance de sauver ta semaine. Personne ne te regarde. Sauf moi.",
    "Vendredi. Mets un vrai pantalon, sors, reviens. Tu verras, c'est dehors que ça se passe.",
    "C'est vendredi. Commande ce que tu veux ce soir, mais va le chercher à pied.",
    "Vendredi. Deux jours devant toi sans aucune excuse. J'ai hâte de découvrir les nouvelles.",
)
CAMPAGNE = (
    "Encore un candidat à la présidentielle ce matin. Il y en a tellement qu'à force, tu vas en croiser un sur le trottoir. À condition d'y aller.",
    "Les candidats promettent tous de remettre le pays debout. Commence par toi, ça fera déjà une personne.",
    "Il faut 500 parrainages pour viser l'Élysée. Pour aller marcher, il faut une paire de chaussures. Je te laisse comparer.",
    "Un sondage de plus. Marge d'erreur : trois points. Chez toi, la marge d'erreur, c'est le canapé.",
    "À la télé, des politiques se sont coupé la parole pendant deux heures. Ta montre, elle, ne dit rien. C'est bien plus violent.",
    "Ils parlent tous du pouvoir d'achat. La marche est toujours gratuite. Profite avant que quelqu'un ne le remarque.",
    "Les candidats serrent des mains et arpentent les marchés toute la journée. La politique, finalement, c'est du cardio.",
    "Tout le monde a un programme, en ce moment. Le tien tient en trois mots : debout, baskets, dehors.",
    "On vote au mois d'avril. Moi, je dépouille tes résultats tous les matins, et personne ne conteste.",
    "Tu as promis de t'y remettre. Eux aussi promettent. Vous faites la même campagne, finalement.",
    "« Je vous ai compris », disait l'autre. Moi aussi, je t'ai compris. C'est bien le problème.",
    "Encore un grand débat à la télé. Deux heures d'affrontement, aucune solution. Fais le tour du quartier, tu apprendras plus de choses.",
    "Ils se disputent pour savoir qui est vraiment au centre. Au Centre Pokémon, c'est moi. Le débat est clos.",
    "Les affiches électorales fleurissent. Sors en compter vingt : tu auras fait tes pas et ton devoir de citoyenneté.",
    "Alliances, trahisons, retournements de veste. La campagne ? Non, je parlais de toi et de tes amis.",
    "L'un propose de travailler plus, l'autre de travailler moins. Personne n'ose proposer de marcher. Je devrais me présenter.",
)
POLITIQUE = (
    "Le 49.3, c'est pratique : on décide, et personne ne vote. Alors voilà : tu marches aujourd'hui. Adopté.",
    "J'ai déposé une motion de censure contre ton canapé. Il va survivre, lui aussi.",
    "Un ministre a encore découvert le prix d'un ticket de métro. Toi, tu vas découvrir que marcher, c'est gratuit.",
    "À l'Assemblée, des adultes dorment assis, en costume, au travail. Et c'est toi que je gronde.",
    "Le budget du pays n'est pas équilibré. Ton petit-déjeuner non plus, et je n'en fais pas toute une commission.",
    "On annonce une grande réforme. On en reparlera dans deux ans. Comme de ton abonnement à la salle.",
    "En politique, on dit « je n'ai jamais dit ça » devant sa propre vidéo. Moi aussi, j'ai des preuves. Elles sont à ton poignet.",
    "Un jour de grève, marcher, ce n'est plus du sport, c'est un moyen de transport. Entraîne-toi pour la prochaine.",
    "J'ouvre une commission d'enquête : où sont passés tes pas du week-end ? Tu témoigneras sous serment.",
    "Ils cherchent des milliards. Je cherche tes 5 000 pas. Chacun sa misère.",
    "Une taxe de plus, un rond-point de plus. Fais-en le tour, du rond-point. Plusieurs fois.",
    "Remaniement ici aussi : le canapé perd son portefeuille, les baskets entrent à l'Intérieur. Enfin, à l'extérieur.",
)
POP = (
    "Dans GTA, ton personnage court, nage et grimpe toute la journée. Puis tu poses la manette, et c'est la doublure qui prend le relais.",
    "Netflix t'a demandé si tu étais toujours là. Moi, je n'ai pas eu besoin de demander.",
    "Une série de huit épisodes en une soirée. Tu as couru après l'intrigue, au moins ? Non. Évidemment.",
    "Mario a plus de quarante ans, une moustache, une passion pour les pâtes, et il saute encore. Réfléchis à ça.",
    "Link, Samus, Donkey Kong : que des gens qui n'attendent pas la notification pour sortir de chez eux.",
    "Mon téléphone me propose des recettes. Le tien te propose des gens qui font du sport. Il essaie de te parler.",
    "Batman sort toutes les nuits, lui aussi, et il a un majordome pour ses cernes. Toi, tu n'as que moi.",
    "Rocky montait des marches sur une musique entraînante. Tu as les marches, tu as la musique. Il manque quelqu'un.",
    "Frodon est allé au Mordor à pied. Toi, tu regardes s'il y a un bus.",
    "J'ai demandé à une intelligence artificielle ce qu'elle pensait de tes chiffres. Elle a demandé à changer de sujet.",
    "Harry Potter avait un balai volant, et il courait quand même dans les couloirs. Toi, le balai, tu ne l'as pas sorti non plus.",
    "Tu connais des centaines de Pokémon par cœur, et tu ne sais toujours pas où est rangé ton tapis de gym.",
    "Ils refont tous les vieux films, en ce moment. Voilà une idée : un remake de ta journée d'hier, avec des pas dedans.",
    "Sacha a dix ans depuis la fin des années 90. Toi, en revanche, ça se voit.",
    "Les influenceurs se lèvent à 5 h pour un bain glacé et un jus de céleri. Je t'en demande beaucoup moins, et tu négocies.",
    "Pikachu a refusé d'entrer dans sa ball dès le premier jour. Toi, la tienne s'appelle une couette, et tu y es très bien.",
)
VIE = (
    "Ton livreur fait plus de pas que toi, et il monte les étages. C'est peut-être à lui que je devrais donner des Poké Balls.",
    "Ton voisin est déjà parti courir. Je ne compare pas. Je t'informe.",
    "L'ascenseur commence à se demander si c'est sérieux, entre vous.",
    "J'ai croisé ton canapé. Il a ta forme. Il m'a demandé des nouvelles de tes baskets.",
    "Le chien d'en face sort trois fois par jour, qu'il pleuve ou qu'il vente. Il a une laisse. Toi, tu m'as, moi.",
    "Tu cherches le nom de ce film depuis hier soir. Marche un peu, ça revient toujours au bout de dix minutes.",
    "Trois applis de méditation sur ton téléphone, et pas une minute de calme. Viens, je te prescris un trottoir.",
    "Tu as lavé tes affaires de sport. Elles étaient propres. On le savait tous les deux.",
    "Le télétravail, c'est merveilleux : douze mètres par jour, et des chaussons neufs en fin d'année.",
    "Un Métamorph s'est transformé en toi ce matin. Il n'a pas bougé de la journée. Personne n'a vu la différence.",
    "M. Mime a nettoyé tout le centre avant ton réveil. Il n'a rien dit. Il a juste mimé quelqu'un qui dort.",
    "Tes amis passent ici aussi, tu sais. Je ne dirai pas qui dit quoi sur toi. Mais ça parle.",
    "J'ai rangé ton dossier ce matin. Il va falloir un deuxième classeur. Pas celui des félicitations.",
    "Quelqu'un a laissé un tapis de yoga à l'accueil, encore emballé. J'ai tout de suite pensé à toi.",
)
SAISONS = {
    "hiver": (
        "Il fait froid, il fait gris. Même Artikodin reste chez lui. Mais lui, il n'a pas d'amis à battre.",
        "Tu as sorti le plaid. Je respecte le plaid. Je dis juste qu'il n'a pas été conçu pour seize heures par jour.",
        "Saison de la raclette. Une pomme de terre, mille pas. Je te laisse faire le total.",
        "Tout le monde tousse dehors. Tant mieux : ils s'écarteront pour te laisser passer.",
        "Trop froid pour sortir, d'après toi. Les manchots marchent des semaines sur la banquise. Sans chaussettes.",
        "Il fait nuit avant la fin du goûter. Si tu attends qu'il fasse beau, on se revoit en avril.",
        "Bonnet, gants, écharpe : en t'habillant, tu as déjà fait la moitié de l'échauffement. Finis, maintenant.",
    ),
    "printemps": (
        "Les pollens sont de retour. Tu as les yeux rouges, on dirait que tu as lu tes statistiques.",
        "Les beaux jours arrivent. Tu as perdu ta meilleure excuse. Toutes mes condoléances.",
        "Les terrasses rouvrent. Choisis-en une loin. Très loin.",
        "Les jours rallongent. Tes excuses aussi, j'ai remarqué.",
        "Grand ménage de printemps. Passer l'aspirateur, ça compte. Le regarder aussi, mais moins.",
        "Les Rattata sortent dans les hautes herbes. Va donc voir, tu leur manques.",
        "La météo change d'avis toutes les heures. Presque autant que toi devant tes baskets.",
    ),
    "ete": (
        "Trop chaud pour marcher ? Vas-y à 8 h. Ou à 21 h. Tu vois, moi aussi, je sais négocier.",
        "L'été, c'est fait pour se reposer. De quoi, exactement ? Je feuillette ton dossier, je cherche.",
        "La plage, c'est parfait : marcher dans le sable, c'est bien plus dur. J'ai tout de suite pensé à toi.",
        "Rosé, barbecue, hamac. Trois mots, et ta montre vient de se mettre en veille toute seule.",
        "Bois de l'eau. C'est mon seul conseil sérieux de l'année, alors écoute-le.",
        "Des bouchons sur toutes les routes du soleil. Sur les trottoirs, en revanche, c'est toujours très fluide.",
        "Même les Carapuce cherchent l'ombre. Bouge tôt, bois, et fais semblant que c'était ton idée.",
    ),
    "automne": (
        "Les feuilles tombent. Elles, au moins, elles bougent.",
        "La pluie revient. Tu ne fondras pas, j'ai consulté ton dossier : tu n'es pas de type Roche.",
        "C'est la saison des champignons. Deux heures en forêt, trois girolles, huit mille pas. Une affaire.",
        "Il fait gris. Ça tombe bien, ça va avec ton teint. Une petite marche, et on rallume tout ça.",
        "Les nouvelles séries sont arrivées. Moi aussi, j'en ai une pour toi : trois séries de dix.",
        "Le chauffage ou les pompes : les deux réchauffent, un seul t'envoie une facture.",
        "Premier rhume de la saison à l'accueil. Couvre-toi, et marche vite : les microbes sont encore plus lents que toi.",
    ),
}
BONUS, SANS_BONUS = " Shiny <b>{bonus} fois</b> plus fréquents aujourd'hui.", " Pas de bonus shiny aujourd'hui."  # ajoutés à la phrase de la nuit
NUIT_BONNE = (
    "{duree} de sommeil ? Je reprends ton pouls, ça ne te ressemble pas. Essaie de ne pas tout gâcher.",
    "{duree} de sommeil. Je le note dans ton dossier, pour une fois qu'il y a une bonne nouvelle dedans.",
    "{duree}, et tu as presque bonne mine. Presque. Allez, je branche tes Pokémon.",
    "{duree} de sommeil. Comme une grande personne. Ça m'émeut, ne le répète pas.",
    "{duree}. Ton oreiller demande une pause, il a fait des heures supplémentaires.",
    "{duree} de sommeil. Ronflex a hoché la tête. Il ne le fait pas pour n'importe qui.",
    "{duree} ! Qui es-tu, et où est passé mon cas désespéré ?",
    "{duree} de sommeil. Tu n'as donc plus aucune excuse pour aujourd'hui. Le piège vient de se refermer.",
    "{duree}. Tes cernes ont rendu leur blouse. On les regrettera, elles faisaient partie de l'équipe.",
    "{duree} de sommeil. Ton téléphone a donc un bouton pour s'éteindre ? Tu vois, on apprend.",
    "{duree}. Rondoudou réclame sa part : d'après elle, c'est grâce à sa chanson.",
    "{duree} de sommeil. Même la machine s'est allumée plus vite. Elle aussi a du mal à y croire.",
    "{duree}. C'est beau, une nuit complète. Encadre-la, on ne sait jamais quand viendra la prochaine.",
    "{duree} de sommeil. J'avais préparé trois remarques méchantes. Je les garde au frais pour demain.",
    "{duree}. Tu brilles presque. C'est peut-être la lampe de l'accueil, mais laisse-moi rêver.",
    "{duree} de sommeil. Voilà quelqu'un qui écoute mes conseils. Une nuit sur combien, déjà ?",
)
NUIT_LONGUE = (
    "{duree} de sommeil. Ce n'est plus une nuit, c'est un déménagement.",
    "{duree} ! Ronflex a appelé, il veut récupérer son titre.",
    "{duree} de sommeil. J'ai failli envoyer quelqu'un vérifier.",
    "{duree}. Les ours font pareil, mais ils préviennent, et ils attendent l'hiver.",
    "{duree} de sommeil. À ce stade, ton matelas peut te demander un loyer.",
    "{duree}. Tu as dormi pour toi, pour moi, et pour deux de mes Leveinard. Merci pour eux.",
    "{duree} de sommeil. Avec une batterie pareille, tu dois pouvoir tenir trois jours.",
)
NUIT_COURTE = (
    "{duree} de sommeil. Tes cernes sont arrivées à l'accueil avant toi.",
    "Seulement {duree} ? Je ne demande pas ce que tu faisais. Enfin si, mais tu ne me le diras pas.",
    "{duree}. Même mes Leveinard dorment plus, et ils sont de garde.",
    "{duree} de sommeil. Je ne dis rien. Je le dis à ton dossier.",
    "{duree}. « Encore un épisode », c'est ça ? Le générique t'appelle par ton prénom.",
    "{duree} de sommeil. Ton café va devoir travailler pour deux, et il n'a rien demandé.",
    "{duree}. Soporifik propose ses services. Gratuitement. C'est dire s'il a pitié.",
    "{duree} de sommeil. Tu as fixé le plafond, ou le plafond t'a fixé ? Dans les deux cas, il a gagné.",
    "{duree}. Ton téléphone, lui, a passé toute la nuit à se recharger. Prends exemple.",
    "{duree} de sommeil. Je connais des siestes plus ambitieuses.",
    "{duree}. Tu as le regard d'un Ramoloss devant une équation. Je t'apporte un café.",
    "{duree} de sommeil. Évite les décisions importantes aujourd'hui. Pizza ou salade, par exemple.",
    "{duree}. Le marchand de sable est passé, il a vu de la lumière, il n'a pas osé déranger.",
    "{duree} de sommeil. Rondoudou a chanté trois fois, et tu as demandé un rappel.",
    "{duree}. C'est une nuit, ça ? On dirait la bande-annonce.",
    "{duree} de sommeil. Avec des valises pareilles sous les yeux, tu pars où ?",
    "{duree}. Ce soir, tu poses ce téléphone. Je le dis d'une voix douce, mais j'ai les bras croisés.",
)
NUIT_TRES_COURTE = (
    "{duree} de sommeil. Assieds-toi. Non, pas là, tu vas t'endormir.",
    "{duree}. Doucement aujourd'hui, je suis sérieuse deux minutes. Voilà, c'est fini : tu as une tête affreuse.",
    "{duree} de sommeil. J'ai vu des Abra disparaître moins vite que ta nuit.",
    "{duree}. Je ne me moque pas. J'attends que tu sois en état de comprendre.",
    "{duree} de sommeil. Pas d'exploit aujourd'hui : une petite marche, et au lit tôt. C'est une ordonnance.",
    "{duree}. Même Fantominus a dormi plus, et c'est un fantôme.",
    "{duree} de sommeil. Bois de l'eau, prends l'air, et ne conduis pas si tes yeux se ferment. Là, je ne ris pas.",
)
NUIT_INCONNUE = (
    "Ta nuit n'est pas arrivée. Ta montre a découché ? Je la comprends.",
    "Aucune nouvelle de ta nuit. Ta montre garde tes secrets, elle. Pas moi.",
    "Ta nuit n'est pas dans mes papiers. Soit tu as dormi sans ta montre, soit tu n'as pas dormi. Je ne sais pas ce que je préfère.",
    "Pas de chiffres pour cette nuit. Je vais imaginer le pire, j'ai de l'entraînement.",
    "Nuit inconnue. J'écris « mystère » dans la case, ça te donnera un genre.",
    "Ta nuit s'est perdue en route. Nosferapti dit qu'il n'y est pour rien, mais il a regardé ailleurs.",
    "Aucune trace de ta nuit. Ta montre chargeait, je parie. Elle, au moins, elle recharge ses batteries.",
)
HIER_RIEN = (
    "Hier, ta montre n'a rien envoyé. Tu l'as oubliée sur la table de nuit, ou elle a demandé le divorce ?",
    "Pas un chiffre pour hier. Ta montre a pris un jour de congé. Toi, je n'ose pas demander.",
    "Hier : rien. Ta montre est restée dans un tiroir, et le tiroir n'a pas fait beaucoup de pas.",
    "Aucune donnée pour hier. Ta montre boude ? Dis-lui que je la soutiens.",
    "Hier, silence radio de ta montre. Officiellement, tu as couru un marathon. Je ne peux pas prouver le contraire.",
    "Je n'ai rien reçu hier. Une montre, ça se met au poignet. Je peux faire un dessin.",
    "Hier n'a pas existé, d'après ta montre. C'est très philosophique de sa part.",
)
HIER_MARCHEUR = (
    "Tu allais où, au juste ? Tu as pensé à prévenir quelqu'un ?",
    "Doduo demande si tu veux bien ralentir. Il a deux têtes, et aucune n'a suivi.",
    "À ce rythme, tu vas user le trottoir. La mairie va m'appeler.",
    "Tes chaussures demandent l'asile. Je les ai installées au fond, elles se reposent.",
    "Frodon faisait moins, certains jours. Et il avait un vrai motif.",
)
HIER_EXPLOIT = (
    "Bon. Je n'ai rien à redire. Ça m'agace.",
    "Tu cherches à m'impressionner ? Continue, ça commence à marcher.",
    "Je vérifie que ce n'est pas la montre de quelqu'un d'autre.",
    "J'ai relu deux fois. J'ai même nettoyé mes lunettes, et je n'en porte pas.",
    "Mackogneur a sifflé d'admiration. Puis il est parti s'entraîner, vexé.",
    "C'est très bien. Voilà, je l'ai dit. Ça m'a coûté.",
    "Tes amis vont faire une drôle de tête. Je veux être là quand tu leur montreras.",
    "Tu caches quelque chose, ou c'est vraiment toi, maintenant ?",
    "Je range ça dans la chemise dorée. Je n'en avais qu'une, elle prenait la poussière.",
    "Impressionnant. Tes jambes ont déposé un préavis de grève, je transmets.",
    "D'accord, d'accord. Tu peux aller t'asseoir. Cinq minutes.",
    "J'avais une pique toute prête. Je la range, la mort dans l'âme.",
    "Même le professeur a levé la tête de ses fiches. Profite, ça n'arrive pas souvent.",
    "Attention, je vais finir par croire en toi. On aurait l'air de quoi, tous les deux ?",
    "Les Leveinard t'ont fait une haie d'honneur. Tu n'as rien remarqué, comme d'habitude.",
)
HIER_BIEN = (
    "Correct. N'attends pas que je m'emballe.",
    "Pas mal, pour quelqu'un qui part de si bas.",
    "C'est bien. Je le dis une fois, ne t'habitue pas.",
    "Honnête. Pas de quoi réveiller la presse, mais honnête.",
    "Voilà une journée que je peux laisser traîner sur le comptoir sans avoir honte.",
    "Tu as fait ce qu'il fallait. Rien de plus, j'ai bien vu. Rien de moins non plus.",
    "Propre. Refais la même aujourd'hui, et je te souris. De loin.",
    "Je mets une gommette verte. Je commençais à manquer de rouges, de toute façon.",
    "Tu vois, quand tu veux. Le problème, c'est la fréquence.",
    "Pas de reproche à faire. Je cherche quand même, donne-moi la matinée.",
    "C'est dans la moyenne des gens bien. Reste avec eux, évite tes amis.",
    "Objectif rempli, dignité intacte. On a vu pire ici, et souvent avec ton nom dessus.",
    "Bien. Le canapé a demandé où tu étais. Je n'ai rien dit.",
    "Une bonne journée. Je l'ai entourée sur le calendrier, au cas où ce serait la seule.",
    "Ça se tient. Encore un petit effort, et je te dis bonjour avec le sourire.",
    "Rattata est content, Doduo est content. Moi, je suis difficile.",
    "Pas mal du tout. Si tu le répètes, je nierai.",
)
HIER_PEU = (
    "Tu as fait le tour de ton canapé, ou il y avait une deuxième pièce ?",
    "C'est ça, ta journée ? Mon chariot de soins fait plus de kilomètres.",
    "Je range ça dans ton dossier, rubrique « à ne montrer à personne ».",
    "Ton lit t'a manqué à ce point ?",
    "Un Kokiyas, au moins, a une excuse : il n'a pas de jambes.",
    "J'ai vu des plantes vertes plus remuantes.",
    "Le frigo, aller-retour, combien de fois ? Je demande pour mes statistiques.",
    "Ramoloss trouve que tu pourrais te dépêcher un peu. Ramoloss.",
    "On va dire que tu récupérais. De quoi, on cherchera ensemble.",
    "Si l'immobilité était un sport, je serais en train de te remettre une médaille. Allongée, la médaille.",
    "Tes baskets m'ont écrit. Une lettre très digne. Elles demandent si c'est leur faute.",
    "Chrysacier bouge plus que ça, et lui, c'est une chrysalide.",
    "Tu économisais tes forces pour aujourd'hui, je suppose. Aujourd'hui, c'est maintenant.",
    "Je l'ai lu à voix haute à l'accueil. Il y a eu un long silence.",
    "Ta montre a cru à une panne. Je l'ai rassurée, puis je lui ai dit la vérité.",
    "Même dans ma salle d'attente, les gens marchent plus que toi.",
    "Pas terrible. Mais il y a une bonne nouvelle : aujourd'hui, ça ne peut que monter.",
)
HIER_IMMOBILE = (
    "Je préviens la famille, ou tu comptes te relever ?",
    "J'ai approché un miroir de ton nez. Il y avait de la buée, on continue.",
    "C'est le trajet du lit à la cafetière, ça. Aller simple.",
    "Ta montre a vérifié deux fois si quelqu'un la portait.",
    "Le musée Grévin a appelé, il te propose une place fixe.",
    "Un Racaillou au repos fait pareil. Il te salue, d'ailleurs.",
)


def _au_choix(jour, cle, liste, joueur="", tous_les=1):
    """Toujours la même phrase pour ce jour et ce joueur ; elle ne revient pas avant len(liste) × tous_les jours (tous_les = 7 : une phrase par semaine)."""
    decalage = int(hashlib.sha256(f"{cle}{joueur}".encode()).hexdigest(), 16) % len(liste)
    return liste[(jour.toordinal() // tous_les + decalage) % len(liste)]


CAMPAGNE_DU, PREMIER_TOUR, SECOND_TOUR = dt.date(2026, 12, 1), dt.date(2027, 4, 18), dt.date(2027, 5, 2)


def air(jour, joueur=""):
    """L'air du temps, les jours ordinaires : le lundi et le vendredi ont leurs phrases ; les autres jours, deux fois sur trois, la politique, la pop culture, la saison ou la
    vie de tous les jours, à tour de rôle. Sinon None : la place revient au conseil du jour ou au champion qui attend."""
    if jour.weekday() in (0, 4):
        return _au_choix(jour, "semaine", LUNDI if jour.weekday() == 0 else VENDREDI, joueur, 7)
    n = jour.toordinal()
    if n % 3 == 0:
        return None
    saison = SAISONS["hiver" if jour.month in (12, 1, 2) else "printemps" if jour.month < 6 else "ete" if jour.month < 9 else "automne"]
    politique = CAMPAGNE if CAMPAGNE_DU <= jour < PREMIER_TOUR else VIE if PREMIER_TOUR <= jour <= SECOND_TOUR else POLITIQUE
    return _au_choix(jour, f"air{n % 4}", (politique, POP, saison, VIE)[n % 4], joueur, 4)


def evenement(jour):
    """La phrase du jour, s'il se passe quelque chose qui va contre le sport, ou None. Le plus marquant d'abord."""
    if jour in SORTIES:
        return SORTIES[jour]
    bowl = _dimanche(jour.year, 2, 2)  # le Super Bowl : le 2e dimanche de février
    if jour == bowl:
        return ("Super Bowl ce soir, et c'est aussi la Saint-Valentin. Bon courage pour expliquer ça à quelqu'un. Marche avant : cette nuit, tu ne bougeras que pour les ailes de poulet."
                if (jour.month, jour.day) == (2, 14) else "Super Bowl ce soir. Marche avant : cette nuit, tu ne bougeras que pour les ailes de poulet et les chips.")
    if jour == bowl + dt.timedelta(days=1):
        return "Lendemain de Super Bowl. Tu as veillé jusqu'à 4 h pour regarder d'autres gens courir. Les chips ne comptent pas comme un sport, je me suis renseignée."
    p = paques(jour.year)
    if jour == p:
        return "Joyeuses Pâques. Tu as cherché des œufs dans le jardin, c'est ton sport de l'année ? Chaque lapin en chocolat se paie en pas."
    if jour == p + dt.timedelta(days=1):
        return "Lundi de Pâques. Il reste du chocolat, je le sens d'ici. Lapin, ça court vite, normalement. Inspire-toi."
    if jour == _dimanche(jour.year, 3, -1):
        return "On t'a volé une heure de sommeil cette nuit. Tu vas en parler toute la journée, je le sais. Ce n'est pas une excuse."
    if jour == _dimanche(jour.year, 10, -1):
        return "Une heure de plus cette nuit, cadeau. Tu l'as passée à dormir, évidemment, pas à marcher."
    if jour == _jeudi(jour.year, 11, 3):
        return "Beaujolais nouveau ce soir. Goûter avec modération, marcher sans. Je vérifierai les deux."
    if jour == _jeudi(jour.year, 11, 4) + dt.timedelta(days=1):
        return "Black Friday. Tes nouvelles baskets soldées ne marcheront pas toutes seules, j'ai demandé."
    if jour == p - dt.timedelta(days=47):
        return "Mardi gras. Beignets, bugnes, crêpes, et un déguisement de personne raisonnable pour demain. Marche entre deux fournées."
    if jour == p + dt.timedelta(days=39):
        return "Jeudi de l'Ascension. Ça veut dire « monter ». Je te montre l'escalier ?"
    if jour == p + dt.timedelta(days=50):
        return "Lundi de Pentecôte. Personne n'a jamais compris si ce jour est férié. Dans le doute, marche."
    if (jour.month, jour.day) not in FIXES:
        if jour.month == 1 and jour.weekday() == 0 and 15 <= jour.day <= 21:
            return "Blue Monday : le jour le plus déprimant de l'année, paraît-il. C'est une invention de publicitaires. Ta tête de ce matin, en revanche, est authentique."
        if jour.weekday() == 4 and jour.day == 13:
            return "Vendredi 13. Ne passe pas sous une échelle. Les escaliers, en revanche, tu peux. Ils portent même chance."
    return FIXES.get((jour.month, jour.day))


def recap(jour, sommeil, hier, balls=0, sport_vu=False, joueur=""):
    """Le récap du matin : {"evenement", "nuit", "hier"} ({nom} et {bonus} : remplis par le téléphone)."""
    ev = evenement(jour) or air(jour, joueur)
    if sommeil and sommeil >= 420:
        nuit = _au_choix(jour, "nuit+", NUIT_LONGUE if sommeil >= 570 else NUIT_BONNE, joueur) + BONUS
    elif sommeil:
        nuit = _au_choix(jour, "nuit-", NUIT_TRES_COURTE if sommeil < 270 else NUIT_COURTE, joueur) + SANS_BONUS
    else:
        nuit = _au_choix(jour, "nuit?", NUIT_INCONNUE, joueur)
    texte_hier = None
    if hier:
        pas, zone = hier.get("pas") or 0, hier.get("zone") or 0
        if not pas and not balls:
            texte_hier = _au_choix(jour, "rien", HIER_RIEN, joueur)
        else:
            faits = [f"<b>{nombre(pas)} pas</b>"] + ([f"{zone} min de sport"] if sport_vu and zone else []) + ([f"{balls} Pokémon attrapé{'s' if balls > 1 else ''}"] if balls else [])
            liste = (HIER_MARCHEUR if pas >= 15000 else HIER_EXPLOIT if hier.get("hyper") else HIER_BIEN if pas >= 5000 or zone >= 10
                     else HIER_IMMOBILE if pas < 1000 else HIER_PEU)
            texte_hier = f"Hier : {', '.join(faits)}. {_au_choix(jour, 'hier', liste, joueur)}"
    return {"evenement": ev, "nuit": nuit.replace("{duree}", hm(sommeil) if sommeil else ""), "hier": texte_hier}
