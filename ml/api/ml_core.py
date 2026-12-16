"""ml_core.py : fonctions d'inférence SmartCanteen (recommandation + segmentation), partagées par le notebook et l'API."""
import numpy as np

PRODUITS = [
    ("Café express", "Boissons", 1.2), ("Cappuccino", "Boissons", 1.8), ("Thé à la menthe", "Boissons", 1.0),
    ("Jus d'orange", "Boissons", 2.0), ("Eau minérale 50cl", "Boissons", 0.8), ("Boisson gazeuse", "Boissons", 1.5),
    ("Croissant", "Viennoiseries", 1.2), ("Croissant au chocolat", "Viennoiseries", 1.5),
    ("Sandwich thon", "Sandwichs", 3.5), ("Sandwich poulet", "Sandwichs", 4.0), ("Panini fromage", "Sandwichs", 3.0),
    ("Chips", "Snacks", 1.0), ("Barre chocolatée", "Snacks", 1.3), ("Gaufrette", "Snacks", 0.7),
]
ITEMS = [p[0] for p in PRODUITS]
CATEG = [p[1] for p in PRODUITS]
PRIX = np.array([p[2] for p in PRODUITS])
IDX = {n: i for i, n in enumerate(ITEMS)}
N = len(ITEMS)
NIVEAUX = {"BRONZE": 0, "SILVER": 1, "GOLD": 2, "PLATINUM": 3}
RANK_W = (3.0, 2.0, 1.0)          # poids du 1er, 2e, 3e favori
ALPHA = 0.5                       # poids du profil dans la distance KNN
MODELES = ["knn", "svd", "nmf", "rf"]
RAISONS = {
    "knn": "Aimé par des clients au profil proche du vôtre",
    "svd": "Complète bien vos favoris (goûts similaires)",
    "nmf": "Correspond à vos familles de goûts",
    "rf": "Prédit par le modèle Random Forest d'après votre profil",
}
ACTIONS = {
    "Clients à fortes dépenses": "Programme VIP : bonus de fidélité, accès anticipé aux nouveautés, remerciement personnalisé.",
    "Clients actifs récents": "Consolider l'habitude : offre « 5 commandes = réduction » et points doublés aux heures creuses.",
    "Clients à recharger": "Solde faible : rappel de recharge avant la pause et bonus de recharge dès un petit montant.",
    "Clients peu actifs": "Gros solde peu utilisé : recommandations personnalisées et offre « produit offert » pour relancer les achats.",
    "Clients occasionnels": "Encourager la fréquence : menu étudiant, offre de bienvenue, réduction sur la 3e commande.",
    "Nouveau client": "Offre de bienvenue : bonus sur la première recharge et découverte du menu.",
}


def pref_vector(prefs, ranks=None):
    """Vecteur (N,) des favoris ; `ranks` = rang d'origine (0,1,2) de chaque favori si on en a caché un."""
    v = np.zeros(N)
    for j, p in enumerate(prefs):
        if p in IDX:
            r = ranks[j] if ranks is not None else j
            v[IDX[p]] = RANK_W[min(r, 2)]
    return v


def profile_vector(depense, commandes, niveau):
    return np.array([np.log1p(max(depense, 0)), np.log1p(max(commandes, 0)), NIVEAUX.get(str(niveau).upper(), 0)], dtype=float)


def _rows01(S):
    mn, mx = S.min(1, keepdims=True), S.max(1, keepdims=True)
    return (S - mn) / np.where(mx - mn == 0, 1, mx - mn)


def score_knn(art, U, P):
    k = art["knn"]
    Q = np.hstack([U, ALPHA * k["scaler"].transform(P)])
    dist, idx = k["nn"].kneighbors(Q)
    w = np.clip(1 - dist, 1e-6, None)
    return (w[:, :, None] * k["U"][idx]).sum(1) / w.sum(1, keepdims=True)


def score_svd(art, U):
    return art["svd"].inverse_transform(art["svd"].transform(U))


def score_nmf(art, U):
    return art["nmf"].inverse_transform(art["nmf"].transform(U))


def score_rf(art, U, P):
    rf = art["rf"]
    S = np.zeros((len(U), N))
    S[:, rf.classes_] = rf.predict_proba(np.hstack([U, P]))
    return S


def all_scores(art, U, P):
    """Scores bruts normalisés ligne par ligne [0,1], pour chaque modèle."""
    return {"knn": _rows01(score_knn(art, U, P)), "svd": _rows01(score_svd(art, U)),
            "nmf": _rows01(score_nmf(art, U)), "rf": _rows01(score_rf(art, U, P))}


def hybrid(art, U, P):
    parts = all_scores(art, U, P)
    w = art["weights"]
    S = sum(w[m] * parts[m] for m in MODELES) / sum(w.values())
    return S, parts


def recommend(art, favoris, depense, commandes, niveau, solde=None, k=5, budget=True):
    """Recommandations pour UN client. Exclut les favoris ; si budget=True, ne garde que les produits abordables."""
    favoris = [p for p in favoris if p in IDX]
    U = pref_vector(favoris)[None, :]
    P = profile_vector(depense, commandes, niveau)[None, :]
    S, parts = hybrid(art, U, P)
    S = S[0].copy()
    S[[IDX[p] for p in favoris]] = -np.inf
    if budget and solde is not None:
        S[PRIX > solde] = -np.inf
    order = [j for j in np.argsort(-S) if np.isfinite(S[j])][:k]
    recos = []
    for j in order:
        contrib = {m: art["weights"][m] * parts[m][0][j] for m in MODELES}
        recos.append({"produit": ITEMS[j], "categorie": CATEG[j], "prix": float(PRIX[j]),
                      "score": round(float(S[j]), 4), "raison": RAISONS[max(contrib, key=contrib.get)]})
    out = {"recommandations": recos}
    if budget and solde is not None and not recos:
        out["message"] = "Solde insuffisant pour acheter un produit : pensez à recharger votre abonnement."
    return out


def segment_of(seg, depense, commandes, solde, recence):
    """Segment K-Means d'un client. `seg` = dict {pipe, names, features}."""
    if commandes < 1:
        return {"segment": "Nouveau client", "action": ACTIONS["Nouveau client"]}
    row = {"depense_DT": depense, "commandes": commandes, "solde_DT": solde, "recence_jours": recence}
    X = np.array([[row[f] for f in seg["features"]]], dtype=float)
    name = seg["names"][int(seg["pipe"].predict(X)[0])]
    return {"segment": name, "action": ACTIONS.get(name.split(" (")[0], "")}
