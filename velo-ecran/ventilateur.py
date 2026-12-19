"""Le ventilateur Xiaomi, commandé directement par le Wi-Fi (protocole miIO, d'après python-miio), sans Jeedom.
  python velo-ecran/ventilateur.py token      une fois : coller le token (il ne s'affiche pas)
  python velo-ecran/ventilateur.py etat       modèle, allumé ou non, vitesse (ne change rien)
  python velo-ecran/ventilateur.py 40         allume à 40 % ; 0 = éteint
Le token reste dans un fichier du PC, hors du dépôt (public) : jamais ici."""
import getpass, hashlib, json, pathlib, re, socket, struct, sys, time
from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

IP, PORT = "192.168.0.15", 54321
FICHIER = pathlib.Path.home() / ".ventilateur-token"
# (service, propriété) de la vitesse en % ; l'allumage est (2, 1) pour tous ceux-là
VITESSE = {"dmaker.fan.p9": (2, 11), "dmaker.fan.p39": (2, 11), "dmaker.fan.p10": (2, 10), "dmaker.fan.p18": (2, 10),
           "dmaker.fan.p11": (2, 6), "dmaker.fan.p15": (2, 6), "dmaker.fan.p33": (2, 6), "dmaker.fan.p45": (8, 1),
           "zhimi.fan.za5": (6, 8)}
# anciens modèles : lecture, allumage, vitesse par leur nom
ANCIENS = {"dmaker.fan.p5": (["power", "speed"], "s_power", True, False, "s_speed")}
for _m in ("v2", "v3", "sa1", "za1", "za3", "za4"):
    ANCIENS["zhimi.fan." + _m] = (["power", "speed_level"], "set_power", "on", "off", "set_speed_level")


class Ventilateur:
    def __init__(self, token, ip=IP, port=PORT):
        self.token, self.adresse, self.n = token, (ip, port), int(time.time()) % 9000
        cle = hashlib.md5(token).digest()
        self.aes = Cipher(algorithms.AES(cle), modes.CBC(hashlib.md5(cle + token).digest()))
        self.s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.s.settimeout(2)

    def echange(self, paquet):
        for _ in range(3):
            self.s.sendto(paquet, self.adresse)
            try:
                return self.s.recvfrom(4096)[0]
            except (TimeoutError, ConnectionResetError):
                pass
        return None

    def envoyer(self, methode, params):
        r = self.echange(bytes.fromhex("21310020" + "ff" * 28))
        if not r:
            sys.exit("Le ventilateur ne répond pas : débranché, ou plus à l'adresse %s ?" % self.adresse[0])
        appareil, heure = r[8:12], struct.unpack(">I", r[12:16])[0]
        self.n += 1
        p = padding.PKCS7(128).padder()
        clair = json.dumps({"id": self.n, "method": methode, "params": params}).encode() + b"\0"
        e = self.aes.encryptor()
        corps = e.update(p.update(clair) + p.finalize()) + e.finalize()
        tete = struct.pack(">HHI", 0x2131, 32 + len(corps), 0) + appareil + struct.pack(">I", heure + 1)
        r = self.echange(tete + hashlib.md5(tete + self.token + corps).digest() + corps)
        if not r or len(r) <= 32:
            sys.exit("Il est bien là, mais il refuse l'ordre : le token n'est sans doute pas le bon.")
        d, u = self.aes.decryptor(), padding.PKCS7(128).unpadder()
        clair = u.update(d.update(r[32:]) + d.finalize()) + u.finalize()
        rep = json.loads(clair.rstrip(b"\0"))
        if "error" in rep:
            sys.exit("Réponse du ventilateur : %s" % rep["error"])
        return rep["result"]

    def modele(self):
        return self.envoyer("miIO.info", [])["model"]

    def etat(self, modele):
        """(allumé, vitesse en %)"""
        if modele in ANCIENS:
            a, v = self.envoyer("get_prop", ANCIENS[modele][0])
            return a in (True, "on"), v
        r = self.envoyer("get_properties", [{"did": "x%d" % i, "siid": s, "piid": p}
                                            for i, (s, p) in enumerate([(2, 1), VITESSE[modele]])])
        return tuple(x.get("value") for x in r)

    def regler(self, modele, pct):
        if modele in ANCIENS:
            _, allumer, oui, non, vitesse = ANCIENS[modele]
            self.envoyer(allumer, [oui if pct else non])
            if pct:
                self.envoyer(vitesse, [pct])
            return
        ordres = [((2, 1), pct > 0)] + ([(VITESSE[modele], pct)] if pct else [])
        for (s, p), v in ordres:
            r = self.envoyer("set_properties", [{"did": "x", "siid": s, "piid": p, "value": v}])
            if r[0].get("code"):
                sys.exit("Ordre refusé : %s" % r)


def main():
    quoi = sys.argv[1] if len(sys.argv) == 2 else ""
    if quoi == "token":
        t = getpass.getpass("Colle le token puis Entrée (rien ne s'affiche, c'est normal) : ").strip()
        if not re.fullmatch("[0-9a-fA-F]{32}", t):
            sys.exit("Ce n'est pas un token : il en faut 32 caractères (chiffres et lettres de a à f), reçu %d." % len(t))
        FICHIER.write_text(t)
        quoi = "etat"
    if quoi != "etat" and not (quoi.isdigit() and int(quoi) <= 100):
        sys.exit(__doc__)
    if not FICHIER.exists():
        sys.exit("Pas encore de token : python velo-ecran/ventilateur.py token")
    v = Ventilateur(bytes.fromhex(FICHIER.read_text().strip()))
    m = v.modele()
    print("Modèle :", m)
    if m not in VITESSE and m not in ANCIENS:
        sys.exit("Modèle pas encore géré : à ajouter dans VITESSE.")
    if quoi != "etat":
        v.regler(m, int(quoi))
    allume, pct = v.etat(m)
    print("Allumé" if allume else "Éteint", "· vitesse réglée à", pct, "%")


if __name__ == "__main__":
    main()
