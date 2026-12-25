"""Range le décor pour le jeu : les maillages par carreaux de 32 m, les arêtes et les bords lissés, puis niveau/monde.gz."""
import gzip, json, struct
import numpy as np
import visibilite

NOMS = {"float32": "Float32Array", "int8": "Int8Array", "int16": "Int16Array", "uint8": "Uint8Array", "uint16": "Uint16Array", "uint32": "Uint32Array"}
octets = lambda v: np.clip(np.round(v), 0, 255).astype("u1")


class Paquet:
    def __init__(s): s.blob, s.mailles, s.panneaux, s.boites = bytearray(), [], [], {}   # boites : par maillage, la place qu'occupe chaque carreau ou feuillage, pour visibilite.py

    def tableau(s, a):
        a = np.ascontiguousarray(a); s.blob.extend(b"\0" * (-len(s.blob) % 8)); o = len(s.blob); s.blob.extend(a.tobytes()); return {"@": NOMS[a.dtype.name], "n": int(a.size), "o": o}

    def attributs(s, A):
        """A : {nom: tableau (sommets, n)} ; un tableau d'octets est lu de 0 à 1 (ou de -1 à 1) par la carte graphique"""
        return {k: [s.tableau(v.ravel()), v.shape[1]] + ([1] if v.dtype.kind in "iu" else []) for k, v in A.items()}

    def maille(s, matiere, ordre, A, I, portee=np.inf, cle=None, rang=None, **plus):
        """un maillage, rangé par carreaux : un sommet partagé par deux carreaux existe deux fois. portee : la distance au-delà de laquelle il n'est plus dessiné
        cle, rang (le Japon) : par triangle, son carreau s'il n'est pas de 32 m, et sa place dans le carreau, le plus petit d'abord ; portee est alors par triangle aussi"""
        A = {k: np.asarray(v) if np.asarray(v).dtype.kind in "iu" else np.asarray(v, "f4") for k, v in A.items()}; I = np.asarray(I, np.int64).reshape(-1, 3); P = A["position"]
        c = np.floor(P[I][:, :, [0, 2]].mean(1) / 32).astype(np.int64) + 2048; r = np.zeros(len(I), np.int64)
        for b in range(12): r |= ((c[:, 0] >> b & 1) << 2 * b) | ((c[:, 1] >> b & 1) << 2 * b + 1)   # les carreaux voisins restent voisins
        if cle is not None: r = np.asarray(cle, np.int64)
        o = np.argsort(r, kind="stable") if rang is None else np.lexsort((rang, r)); I, r = I[o], r[o]; portee = np.broadcast_to(portee, len(o))[o]; _, r = np.unique(r, return_inverse=True); v, I = np.unique((r[:, None] * len(P) + I).ravel(), return_inverse=True); q, v = v // len(P), v % len(P); A = {k: a[v] for k, a in A.items()}; P = A["position"]
        B = []
        for k in range(r.max() + 1): p = P[q == k]; m = (p.min(0) + p.max(0)) / 2; t = np.nonzero(r == k)[0]; B.append([*m, np.sqrt(((p - m) ** 2).sum(1).max()), t[0] * 3, len(t) * 3, portee[t[0]]])
        Q, J = P, I.reshape(-1, 3); Q, J, r = (np.r_[P, A["aB"]], np.r_[J, J + len(P)], np.r_[r, r]) if "aB" in A else (Q, J, r)   # une arête lissée : ses deux bouts
        s.boites[len(s.mailles)] = visibilite.cases(Q, J, r, 1.6 if matiere == "touffes" else .3);   # une touffe pousse au-dessus de son pied
        s.mailles.append({"matiere": matiere, "ordre": ordre, "a": s.attributs(A), "i": s.tableau(I.astype("u2" if len(P) < 65536 else "u4")), "carreaux": s.tableau(np.array(B, "f4").ravel()), **plus}); return len(I) // 3, len(P)

    def panneau(s, P, uv, I, image, loin=True):
        """une pancarte : image RVBA, la première ligne en bas"""
        s.panneaux.append({"a": s.attributs({"position": np.asarray(P, "f4"), "uv": np.asarray(uv, "f4")}), "i": s.tableau(np.asarray(I, "u2").ravel()), "image": s.tableau(image.ravel()), "w": image.shape[1], "h": image.shape[0], "loin": loin})

    def ecrire(s, fichier, serre=9, **tete):
        T = json.dumps({"mailles": s.mailles, "panneaux": s.panneaux, **tete}, separators=(",", ":")).encode(); d = (4 + len(T) + 7) // 8 * 8; tout = struct.pack("<I", len(T)) + T
        fichier.write_bytes(gzip.compress(tout + b"\0" * (d - len(tout)) + bytes(s.blob), serre, mtime=0)); return fichier.stat().st_size


def aretes(T, C, pres):
    """les arêtes à lisser. T : des triangles (n, 3, 3) ; C : leur couleur (n, 3) de 0 à 1 ; pres(x, z) : assez près du chemin ?
    Une arête est un contour quand une seule de ses deux faces regarde la caméra (matieres.js, lisseAretes)."""
    k = pres(T[:, :, 0].mean(1), T[:, :, 2].mean(1)); T, C = T[k], C[k]; _, I = np.unique(np.round(T.reshape(-1, 3) * 400).astype(np.int64), axis=0, return_inverse=True); I = I.reshape(-1, 3); V = np.zeros((I.max() + 1, 3)); V[I.ravel()] = T.reshape(-1, 3)
    bon = (I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2]); I, C = I[bon], C[bon]; n = len(I); t = np.tile(np.arange(n), 3); a, b, c = (np.concatenate([I[:, (e + j) % 3] for e in range(3)]) for j in range(3))
    cle = np.minimum(a, b).astype(np.int64) * len(V) + np.maximum(a, b); o = np.argsort(cle, kind="stable"); _, d, m = np.unique(cle[o], return_index=True, return_counts=True); d, m = d[m < 3], m[m < 3]; f, g = o[d], np.where(m == 2, o[np.minimum(d + 1, len(o) - 1)], o[d])
    un = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9); p, q = V[a[f]], V[b[f]]; L = np.linalg.norm(q - p, axis=1); x = un(q - p)
    def face(e): w = V[c[e]] - p; u = un(w - x * (w * x).sum(1)[:, None]); return u, np.cross(x, u)
    (u, N), (v, M) = face(f), face(g); deux = m == 2; M = -M; v = np.where(deux[:, None], v, u); s = -(u + v); garde = (deux | (L > .45)) & ~(deux & ((N * M).sum(1) > .9994)) & (np.linalg.norm(s, axis=1) > 1e-3)
    s = un(s); z = deux & ((N * s).sum(1) < 0); N[z] *= -1; M[z] *= -1; f, g, p, q, N, M, s = (y[garde] for y in (f, g, p, q, N, M, s)); r4 = lambda y: np.repeat(y, 4, 0); sg = lambda y: np.c_[r4(np.round(y * 127)), np.zeros(len(y) * 4)].astype("i1"); k = np.arange(len(p))[:, None] * 4
    return {"position": r4(p), "aB": r4(q), "aN": sg(N), "aM": sg(M), "aO": sg(s), "aC": octets(np.c_[r4(C[t[f]] * 255), np.tile(np.arange(4), len(p))]), "aD": octets(np.c_[r4(C[t[g]] * 255), np.zeros(len(p) * 4)])}, np.concatenate([k + [0, 1, 2], k + [2, 1, 3]])


def liseres(p, q, dehors, couleur):
    """un liseré d'un pixel le long de chaque arête p-q d'une surface plate, du côté « dehors » (vecteur unité), de la couleur de la surface à chacun de ses deux bouts"""
    k = np.arange(len(p))[:, None] * 4; r4 = lambda y: np.repeat(y, 4, 0)
    return {"position": r4(p), "aB": r4(q), "aO": np.c_[r4(dehors), np.tile(np.arange(4.), len(p))], "aSoleil": octets(np.repeat(couleur, 2, 1).reshape(-1, 4))}, np.concatenate([k + [0, 1, 2], k + [2, 1, 3]])
