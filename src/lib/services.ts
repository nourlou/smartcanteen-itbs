import type { Niveau, Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export type Tx = Prisma.TransactionClient;

export const niveauFromPoints = (p: number): Niveau => (p >= 500 ? "OR" : p >= 150 ? "ARGENT" : "BRONZE");
export const NIVEAU_SEUILS = { BRONZE: 0, ARGENT: 150, OR: 500 } as const;

/** Temps d'attente estimé (min) : file actuelle + taille de la commande. */
export const estimerAttente = (enAttente: number, nbArticles: number) =>
  Math.max(2, Math.ceil(enAttente * 1.5 + nbArticles * 0.5));

/** Meilleure offre applicable à une commande (réduction ou produit offert). */
export async function meilleureOffreCommande(
  tx: Tx,
  userId: string,
  total: number,
  prixMin: number
) {
  const now = new Date();
  const [offres, nbCmd] = await Promise.all([
    tx.offreBonus.findMany({
      where: { actif: true, dateDebut: { lte: now }, dateFin: { gte: now }, type: { in: ["REDUCTION", "PRODUIT_OFFERT"] } },
    }),
    tx.commande.count({ where: { userId, statut: { not: "ANNULEE" } } }),
  ]);
  let best: { id: string; remise: number } | null = null;
  for (const o of offres) {
    if (o.seuilDepense && total < o.seuilDepense) continue;
    if (o.nbCommandesMin && nbCmd < o.nbCommandesMin) continue;
    const remise = o.type === "REDUCTION" ? (total * o.valeur) / 100 : prixMin;
    if (!best || remise > best.remise) best = { id: o.id, remise: Math.round(remise * 1000) / 1000 };
  }
  return best;
}

/** Crédite l'abonnement (recharge + bonus éventuel) et trace l'historique. */
export async function crediter(
  tx: Tx,
  userId: string,
  montant: number,
  mode: "ESPECES" | "EN_LIGNE",
  enregistreParId?: string
) {
  const abo = await tx.abonnement.findUnique({ where: { userId } });
  if (!abo || abo.statut !== "ACTIF") throw new Error("Abonnement inactif ou introuvable.");
  const now = new Date();
  const offres = await tx.offreBonus.findMany({
    where: { actif: true, type: "BONUS_RECHARGE", dateDebut: { lte: now }, dateFin: { gte: now } },
  });
  const bonus = offres
    .filter((o) => !o.seuilDepense || montant >= o.seuilDepense)
    .reduce((m, o) => Math.max(m, (montant * o.valeur) / 100), 0);
  const bonusArrondi = Math.round(bonus * 1000) / 1000;

  await tx.abonnement.update({ where: { id: abo.id }, data: { solde: { increment: montant + bonusArrondi } } });
  await tx.recharge.create({
    data: { abonnementId: abo.id, montant, bonus: bonusArrondi, modePaiement: mode, enregistreParId },
  });
  await tx.historique.create({
    data: { userId, typeOperation: "RECHARGE", montant, description: `Recharge (${mode === "ESPECES" ? "caisse" : "en ligne"})` },
  });
  if (bonusArrondi > 0)
    await tx.historique.create({ data: { userId, typeOperation: "BONUS", montant: bonusArrondi, description: "Bonus de recharge" } });
  return bonusArrondi;
}

/** Produits les plus vendus (id → quantité) sur N jours. */
export async function ventesParProduit(jours = 14) {
  const since = new Date(Date.now() - jours * 864e5);
  const lignes = await prisma.ligneCommande.findMany({
    where: { commande: { dateCommande: { gte: since }, statut: { not: "ANNULEE" } } },
    select: { produitId: true, quantite: true },
  });
  const map = new Map<string, number>();
  for (const l of lignes) map.set(l.produitId, (map.get(l.produitId) ?? 0) + l.quantite);
  return map;
}
