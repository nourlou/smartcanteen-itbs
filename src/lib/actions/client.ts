"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "../prisma";
import { requireUser } from "../auth";
import { crediter, estimerAttente, meilleureOffreCommande, niveauFromPoints } from "../services";
import { UserError, dt, numero } from "../utils";

type State = { error?: string; ok?: string; needsRecharge?: boolean } | undefined;

/** Passer une commande : paiement par débit automatique du solde. */
export async function passerCommande(items: { produitId: string; quantite: number }[]): Promise<State> {
  const user = await requireUser();
  const clean = items.filter((i) => i.quantite > 0 && Number.isInteger(i.quantite));
  if (clean.length === 0) return { error: "Votre panier est vide." };

  try {
    const cmd = await prisma.$transaction(async (tx) => {
      const abo = await tx.abonnement.findUnique({ where: { userId: user.id } });
      if (!abo || abo.statut !== "ACTIF") throw new UserError("Votre abonnement n'est pas actif.");

      const produits = await tx.produit.findMany({
        where: { id: { in: clean.map((i) => i.produitId) } },
        include: { stock: true },
      });
      const lignes = clean.map((i) => {
        const p = produits.find((x) => x.id === i.produitId);
        if (!p || !p.disponible) throw new UserError("Un produit du panier n'est plus disponible.");
        if ((p.stock?.quantite ?? 0) < i.quantite) throw new UserError(`Stock insuffisant pour « ${p.nom} ».`);
        return { produitId: p.id, quantite: i.quantite, prixUnitaire: p.prix, sousTotal: p.prix * i.quantite };
      });

      const total = lignes.reduce((s, l) => s + l.sousTotal, 0);
      const offre = await meilleureOffreCommande(tx, user.id, total, Math.min(...lignes.map((l) => l.prixUnitaire)));
      const remise = offre?.remise ?? 0;
      const net = Math.max(0, Math.round((total - remise) * 1000) / 1000);

      if (abo.solde < net)
        throw new UserError(`Solde insuffisant : il manque ${dt(net - abo.solde)}. Rechargez votre abonnement.`);

      const enAttente = await tx.commande.count({ where: { statut: { in: ["NOUVELLE", "EN_PREPARATION"] } } });
      const nbArticles = lignes.reduce((s, l) => s + l.quantite, 0);

      const commande = await tx.commande.create({
        data: {
          userId: user.id, montantTotal: net, remise, offreId: offre?.id,
          tempsAttenteEstime: estimerAttente(enAttente, nbArticles),
          lignes: { create: lignes },
        },
      });
      for (const l of lignes)
        await tx.stock.update({ where: { produitId: l.produitId }, data: { quantite: { decrement: l.quantite } } });

      await tx.abonnement.update({ where: { id: abo.id }, data: { solde: { decrement: net } } });
      await tx.historique.create({
        data: { userId: user.id, typeOperation: "ACHAT", montant: net, description: `Commande ${numero(commande.id)}` },
      });

      // 1 point par dinar dépensé
      const pf = await tx.pointFidelite.upsert({
        where: { userId: user.id },
        create: { userId: user.id, points: Math.floor(net) },
        update: { points: { increment: Math.floor(net) } },
      });
      await tx.pointFidelite.update({ where: { id: pf.id }, data: { niveau: niveauFromPoints(pf.points) } });
      return commande;
    });
    revalidatePath("/app", "layout");
    return { ok: `Commande ${numero(cmd.id)} enregistrée · attente estimée ${cmd.tempsAttenteEstime} min.` };
  } catch (e) {
    if (e instanceof UserError) return { error: e.message, needsRecharge: e.message.includes("Solde") };
    console.error(e);
    return { error: "Une erreur est survenue. Réessayez." };
  }
}

/** Recharge libre depuis le compte (simulation de paiement en ligne). */
export async function rechargerSolde(_: State, f: FormData): Promise<State> {
  const user = await requireUser();
  const montant = Math.round(Number(f.get("montant")) * 1000) / 1000;
  if (!Number.isFinite(montant) || montant < 1 || montant > 500) return { error: "Choisissez un montant entre 1 et 500 DT." };
  try {
    // TODO: brancher ici une passerelle de paiement (Flouci, Konnect, Paymee…) avant de créditer.
    const bonus = await prisma.$transaction((tx) => crediter(tx, user.id, montant, "EN_LIGNE"));
    revalidatePath("/app", "layout");
    return { ok: `${dt(montant)} ajoutés à votre solde${bonus ? ` + ${dt(bonus)} de bonus` : ""}.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Recharge impossible." };
  }
}
