"use server";

import { revalidatePath } from "next/cache";
import type { StatutCommande } from "@prisma/client";
import { prisma } from "../prisma";
import { requireStaff } from "../auth";
import { crediter } from "../services";
import { dt } from "../utils";

type State = { error?: string; ok?: string } | undefined;
const num = (f: FormData, k: string) => Number(f.get(k));
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const refresh = () => revalidatePath("/staff", "layout");

export async function changerStatut(id: string, statut: StatutCommande) {
  await requireStaff();
  const c = await prisma.commande.findUnique({ where: { id }, include: { lignes: true } });
  if (!c || c.statut === statut) return;
  await prisma.$transaction(async (tx) => {
    await tx.commande.update({ where: { id }, data: { statut } });
    if (statut === "ANNULEE" && c.statut !== "ANNULEE") {
      // remboursement + remise en stock
      await tx.abonnement.update({ where: { userId: c.userId }, data: { solde: { increment: c.montantTotal } } });
      await tx.historique.create({
        data: { userId: c.userId, typeOperation: "RECHARGE", montant: c.montantTotal, description: "Remboursement commande annulée" },
      });
      for (const l of c.lignes)
        await tx.stock.update({ where: { produitId: l.produitId }, data: { quantite: { increment: l.quantite } } });
    }
  });
  refresh();
}

/** Enregistrer une recharge en caisse. */
export async function rechargeCaisse(_: State, f: FormData): Promise<State> {
  const staff = await requireStaff();
  const email = str(f, "email").toLowerCase();
  const montant = Math.round(num(f, "montant") * 1000) / 1000;
  if (!(montant >= 1)) return { error: "Montant invalide." };
  const client = await prisma.user.findUnique({ where: { email }, include: { abonnement: true } });
  if (!client?.abonnement) return { error: "Aucun client avec cet e-mail." };
  try {
    const bonus = await prisma.$transaction((tx) => crediter(tx, client.id, montant, "ESPECES", staff.id));
    refresh();
    return { ok: `${client.prenom} ${client.nom} : +${dt(montant)}${bonus ? ` (+${dt(bonus)} bonus)` : ""}.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Recharge impossible." };
  }
}

export async function creerProduit(_: State, f: FormData): Promise<State> {
  await requireStaff();
  const nom = str(f, "nom"), prix = num(f, "prix");
  if (!nom || !(prix > 0)) return { error: "Nom et prix obligatoires." };
  await prisma.produit.create({
    data: {
      nom, prix, categorie: str(f, "nouvelleCategorie") || str(f, "categorie") || "Divers", description: str(f, "description") || null,
      stock: { create: { quantite: Math.max(0, num(f, "quantite") || 0), seuilAlerte: Math.max(0, num(f, "seuil") || 10) } },
    },
  });
  refresh();
  return { ok: `« ${nom} » ajouté au menu.` };
}

export async function majStock(_: State, f: FormData): Promise<State> {
  await requireStaff();
  await prisma.stock.update({ where: { produitId: str(f, "produitId") }, data: { quantite: Math.max(0, Math.floor(num(f, "quantite"))) } });
  refresh();
  return { ok: "Stock mis à jour." };
}

export async function basculerDisponibilite(produitId: string, disponible: boolean) {
  await requireStaff();
  await prisma.produit.update({ where: { id: produitId }, data: { disponible } });
  refresh();
}

export async function creerOffre(_: State, f: FormData): Promise<State> {
  await requireStaff();
  const type = str(f, "type") as "REDUCTION" | "PRODUIT_OFFERT" | "BONUS_RECHARGE";
  const titre = str(f, "titre");
  const jours = Math.max(1, num(f, "jours") || 30);
  if (!titre) return { error: "Donnez un titre à l'offre." };
  await prisma.offreBonus.create({
    data: {
      type, titre, description: str(f, "description") || null,
      valeur: num(f, "valeur") || 0,
      seuilDepense: num(f, "seuil") || null,
      nbCommandesMin: Math.floor(num(f, "nbCommandes")) || null,
      dateFin: new Date(Date.now() + jours * 864e5),
    },
  });
  refresh();
  return { ok: "Offre créée." };
}

export async function basculerOffre(id: string, actif: boolean) {
  await requireStaff();
  await prisma.offreBonus.update({ where: { id }, data: { actif } });
  refresh();
}
