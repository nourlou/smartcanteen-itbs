import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const users = new Set((await prisma.user.findMany({ select: { id: true } })).map((u) => u.id));

  // Abonnements sans utilisateur, et leurs recharges
  const abos = await prisma.abonnement.findMany({ select: { id: true, userId: true } });
  const aboOrph = abos.filter((a) => !users.has(a.userId)).map((a) => a.id);
  const r1 = await prisma.recharge.deleteMany({ where: { abonnementId: { in: aboOrph } } });
  const r2 = await prisma.abonnement.deleteMany({ where: { id: { in: aboOrph } } });

  // Points de fidélité et historique sans utilisateur
  const pts = await prisma.pointFidelite.findMany({ select: { id: true, userId: true } });
  const r3 = await prisma.pointFidelite.deleteMany({ where: { id: { in: pts.filter((p) => !users.has(p.userId)).map((p) => p.id) } } });
  const his = await prisma.historique.findMany({ select: { id: true, userId: true } });
  const r4 = await prisma.historique.deleteMany({ where: { id: { in: his.filter((h) => !users.has(h.userId)).map((h) => h.id) } } });

  // Commandes sans utilisateur, et leurs lignes
  const cmds = await prisma.commande.findMany({ select: { id: true, userId: true } });
  const cmdOrph = cmds.filter((c) => !users.has(c.userId)).map((c) => c.id);
  const r5 = await prisma.ligneCommande.deleteMany({ where: { commandeId: { in: cmdOrph } } });
  const r6 = await prisma.commande.deleteMany({ where: { id: { in: cmdOrph } } });

  console.log(`Supprimés : ${r2.count} abonnements, ${r1.count} recharges, ${r3.count} points fidélité, ${r4.count} historiques, ${r6.count} commandes (${r5.count} lignes).`);
}

main().finally(() => prisma.$disconnect());