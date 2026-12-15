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

export async function recommandationsMl(userId: string, k = 4) {
  const p = await profilMl(userId);
  const r = await post<{ recommandations: Reco[]; message?: string }>("/recommend", {
    favoris: p.favoris, depense_DT: p.depense_DT, commandes: p.commandes,
    niveau: p.niveau, solde_DT: p.solde_DT, k,
  });
  return r; // null si l'API ML est indisponible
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