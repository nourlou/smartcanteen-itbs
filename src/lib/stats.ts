import { prisma } from "./prisma";

const DAY = 864e5;

export async function getDashboard(jours = 14) {
  const since = new Date(Date.now() - jours * DAY);
  const startToday = new Date(); startToday.setHours(0, 0, 0, 0);

  const [commandes, produits, abos, recharges, nbClients] = await Promise.all([
    prisma.commande.findMany({
      where: { dateCommande: { gte: since }, statut: { not: "ANNULEE" } },
      include: { lignes: true },
    }),
    prisma.produit.findMany({ include: { stock: true } }),
    prisma.abonnement.aggregate({ _sum: { solde: true } }),
    prisma.recharge.aggregate({ _sum: { montant: true, bonus: true }, where: { dateRecharge: { gte: since } } }),
    prisma.user.count({ where: { role: { in: ["ETUDIANT", "ENSEIGNANT"] } } }),
  ]);

  const aujourdhui = commandes.filter((c) => c.dateCommande >= startToday);
  const ca = (l: typeof commandes) => l.reduce((s, c) => s + c.montantTotal, 0);

  // Évolution des ventes par jour
  const parJour = new Map<string, number>();
  for (let i = jours - 1; i >= 0; i--) parJour.set(new Date(Date.now() - i * DAY).toISOString().slice(5, 10), 0);
  commandes.forEach((c) => {
    const k = c.dateCommande.toISOString().slice(5, 10);
    parJour.set(k, (parJour.get(k) ?? 0) + c.montantTotal);
  });

  // Heures de forte demande
  const parHeure = new Map<number, number>();
  for (let h = 7; h <= 18; h++) parHeure.set(h, 0);
  commandes.forEach((c) => {
    const h = c.dateCommande.getHours();
    if (parHeure.has(h)) parHeure.set(h, (parHeure.get(h) ?? 0) + 1);
  });

  // Produits populaires + quantité à préparer (moyenne/jour actif + 10 % de marge)
  const qte = new Map<string, number>();
  commandes.forEach((c) => c.lignes.forEach((l) => qte.set(l.produitId, (qte.get(l.produitId) ?? 0) + l.quantite)));
  const joursActifs = Math.max(1, new Set(commandes.map((c) => c.dateCommande.toDateString())).size);
  const classement = produits
    .map((p) => ({
      id: p.id, nom: p.nom, vendus: qte.get(p.id) ?? 0, stock: p.stock?.quantite ?? 0,
      aPreparer: Math.ceil(((qte.get(p.id) ?? 0) / joursActifs) * 1.1),
    }))
    .sort((a, b) => b.vendus - a.vendus);

  const ruptures = produits.filter((p) => !p.disponible || (p.stock?.quantite ?? 0) <= 0).length;
  const presqueEpuises = produits.filter((p) => (p.stock?.quantite ?? 0) > 0 && (p.stock?.quantite ?? 0) <= (p.stock?.seuilAlerte ?? 10));
  const attenteMoy = commandes.length ? commandes.reduce((s, c) => s + c.tempsAttenteEstime, 0) / commandes.length : 0;

  return {
    jours, nbCommandes: commandes.length, nbAujourdhui: aujourdhui.length,
    ca: ca(commandes), caAujourdhui: ca(aujourdhui),
    panierMoyen: commandes.length ? ca(commandes) / commandes.length : 0,
    parJour: [...parJour.entries()], parHeure: [...parHeure.entries()],
    classement, ruptures, tauxRupture: produits.length ? (ruptures / produits.length) * 100 : 0,
    presqueEpuises, attenteMoy,
    totalRecharges: recharges._sum.montant ?? 0, totalBonus: recharges._sum.bonus ?? 0,
    soldesTotaux: abos._sum.solde ?? 0, nbClients,
    depenseMoyenneClient: nbClients ? ca(commandes) / nbClients : 0,
  };
}
