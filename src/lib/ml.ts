import { prisma } from "@/lib/prisma";

const ML = process.env.ML_API_URL ?? "http://localhost:8000";
const NIVEAU = { BRONZE: "BRONZE", ARGENT: "SILVER", OR: "GOLD" } as const;

async function post<T>(path: string, body: unknown): Promise<T | null> {
  try {
    const r = await fetch(`${ML}${path}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body), cache: "no-store",
    });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null; // API éteinte : l'application continue de fonctionner
  }
}

export async function profilMl(userId: string) {
  const where = { userId, statut: { not: "ANNULEE" as const } };
  const [abo, pf, cmds, top] = await Promise.all([
    prisma.abonnement.findUnique({ where: { userId } }),
    prisma.pointFidelite.findUnique({ where: { userId } }),
    prisma.commande.findMany({ where, select: { montantTotal: true, dateCommande: true } }),
    prisma.ligneCommande.groupBy({
      by: ["produitId"], where: { commande: where },
      _sum: { quantite: true }, orderBy: { _sum: { quantite: "desc" } }, take: 3,
    }),
  ]);
  const produits = await prisma.produit.findMany({ where: { id: { in: top.map((t) => t.produitId) } } });
  const favoris = top.map((t) => produits.find((p) => p.id === t.produitId)?.nom).filter(Boolean) as string[];
  const dernier = cmds.reduce((m, c) => (c.dateCommande > m ? c.dateCommande : m), new Date(0));
  return {
    favoris,
    depense_DT: cmds.reduce((s, c) => s + c.montantTotal, 0),
    commandes: cmds.length,
    niveau: NIVEAU[pf?.niveau ?? "BRONZE"],
    solde_DT: abo?.solde ?? 0,
    recence_jours: cmds.length ? Math.floor((Date.now() - dernier.getTime()) / 864e5) : 0,
  };
}

export type Reco = { produit: string; categorie: string; prix: number; score: number; raison: string };

/** Catégorie achetée -> catégories qui l'accompagnent naturellement. */
const PAIRES: Record<string, string[]> = {
  Sandwichs: ["Boissons"],
  Viennoiseries: ["Boissons"],
  Snacks: ["Boissons"],
  Boissons: ["Viennoiseries", "Sandwichs"],
};

/**
 * Recommandations = historique RÉEL du client (poids 85 %) + score du modèle ML (poids 15 %).
 *  - 40 % produits déjà commandés (réachat)
 *  - 30 % catégories que le client aime
 *  - 15 % compléments logiques (sandwich -> boisson)
 *  - 15 % score ML (départage les produits proches)
 * Rien n'est recommandé tant que le client n'a passé aucune commande.
 */
export async function recommandationsMl(
  userId: string,
  k = 4
): Promise<{ recommandations: Reco[]; message?: string }> {
  const p = await profilMl(userId);

  // Aucune commande : pas assez d'informations, même si le solde a été rechargé
  if (p.commandes === 0) {
    return {
      recommandations: [],
      message: "Passez votre première commande : vos recommandations personnalisées apparaîtront ensuite.",
    };
  }

  const [ml, produits, lignes] = await Promise.all([
    post<{ recommandations: Reco[] }>("/recommend", {
      favoris: p.favoris, depense_DT: p.depense_DT, commandes: p.commandes,
      niveau: p.niveau, solde_DT: p.solde_DT, k: 14, filtre_budget: false,
    }),
    prisma.produit.findMany({ where: { disponible: true }, include: { stock: true } }),
      prisma.ligneCommande.findMany({
      where: { commande: { userId, statut: { not: "ANNULEE" as const } } },
      select: {
        quantite: true,
        produit: { select: { nom: true, categorie: true } },
        commande: { select: { dateCommande: true } },
      },
    }),
  ]);

  // Historique du client : quantités par produit et par catégorie, et date du dernier achat
  const qteProd = new Map<string, number>();
  const qteCat = new Map<string, number>();
  const dernierAchat = new Map<string, number>();
  let total = 0;
  for (const l of lignes) {
    qteProd.set(l.produit.nom, (qteProd.get(l.produit.nom) ?? 0) + l.quantite);
    qteCat.set(l.produit.categorie, (qteCat.get(l.produit.categorie) ?? 0) + l.quantite);
    total += l.quantite;
    const t = l.commande.dateCommande.getTime();
    if (t > (dernierAchat.get(l.produit.nom) ?? 0)) dernierAchat.set(l.produit.nom, t);
  }
  const maxProd = Math.max(1, ...qteProd.values());
  const catsClient = [...qteCat.entries()].sort((a, b) => b[1] - a[1]);
  const tMin = Math.min(...dernierAchat.values());
  const tMax = Math.max(...dernierAchat.values());
  const recent01 = (nom: string) => {
    const t = dernierAchat.get(nom);
    return t === undefined || tMax === tMin ? 0 : (t - tMin) / (tMax - tMin);
  };

  // Score ML normalisé entre 0 et 1 (0,5 si l'API est éteinte ou ne connaît pas le produit)
  const brut = ml?.recommandations ?? [];
  const mn = brut.length ? Math.min(...brut.map((r) => r.score)) : 0;
  const mx = brut.length ? Math.max(...brut.map((r) => r.score)) : 0;
  const scoreMl = (nom: string) => {
    const r = brut.find((x) => x.produit === nom);
    return !r || mx === mn ? 0.5 : (r.score - mn) / (mx - mn);
  };

  // Produits proposables : en stock et abordables avec le solde
  const candidats = produits.filter((pr) => (pr.stock?.quantite ?? 0) > 0 && pr.prix <= p.solde_DT);
  if (candidats.length === 0) {
    return { recommandations: [], message: "Solde insuffisant pour acheter un produit : pensez à recharger votre abonnement." };
  }

  const notes = candidats.map((pr) => {
    const qte = qteProd.get(pr.nom) ?? 0;
    const prodAff = qte / maxProd;
    const catAff = (qteCat.get(pr.categorie) ?? 0) / total;
    const pairAff = Math.min(
      1,
      catsClient.filter(([c]) => PAIRES[c]?.includes(pr.categorie)).reduce((s, [, q]) => s + q / total, 0)
    );
    const ml01 = scoreMl(pr.nom);
    const parts = { achat: 0.4 * prodAff, cat: 0.3 * catAff, paire: 0.15 * pairAff, ml: 0.15 * ml01 };
    const score = parts.achat + parts.cat + parts.paire + parts.ml;
    const dominant = (Object.keys(parts) as (keyof typeof parts)[]).reduce((a, b) => (parts[a] >= parts[b] ? a : b));
    const compagnon = catsClient.find(([c]) => PAIRES[c]?.includes(pr.categorie))?.[0] ?? "";
    const raison =
      dominant === "achat" ? `Un de vos favoris (commandé ${qte} fois)`
      : dominant === "cat" ? `Vous aimez les ${pr.categorie.toLowerCase()}`
      : dominant === "paire" ? `Accompagne bien vos ${compagnon.toLowerCase()}`
      : brut.find((x) => x.produit === pr.nom)?.raison ?? "Apprécié par des clients au profil proche du vôtre";
    return { reco: { produit: pr.nom, categorie: pr.categorie, prix: pr.prix, score: Math.round(score * 1000) / 1000, raison }, dejaAchete: qte > 0, score };
  }).sort((a, b) => b.score - a.score);

  // Mélange : au plus 3 produits déjà achetés (sur 4) et au plus 2 produits par catégorie
  const maxReachats = Math.ceil(k * 0.75);
  const maxParCat = 2;
  const choisis: typeof notes = [];
  const parCat = new Map<string, number>();
  let reachats = 0;
  const ajouter = (n: (typeof notes)[number]) => {
    choisis.push(n);
    parCat.set(n.reco.categorie, (parCat.get(n.reco.categorie) ?? 0) + 1);
    if (n.dejaAchete) reachats++;
  };

  // 1re passe : respecte les deux limites
  for (const n of notes) {
    if (choisis.length >= k) break;
    if (n.dejaAchete && reachats >= maxReachats) continue;
    if ((parCat.get(n.reco.categorie) ?? 0) >= maxParCat) continue;
    ajouter(n);
  }
  // 2e passe : complète si le catalogue abordable est trop petit
  for (const n of notes) {
    if (choisis.length >= k) break;
    if (!choisis.includes(n)) ajouter(n);
  }

  return { recommandations: choisis.map((n) => n.reco) };

}

export type SegmentIn = {
  depense_DT: number;
  commandes: number;
  solde_DT: number;
  recence_jours: number;
};

/** Segments de plusieurs clients en un seul appel (même ordre que la liste envoyée). */
export async function segmentsMl(items: SegmentIn[]) {
  if (items.length === 0) return [];
  return post<{ segment: string; action: string }[]>("/segment/batch", items); // null si l'API ML est éteinte
}