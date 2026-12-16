import { PrismaClient, type Role, type Produit } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const PASSWORD = "Password123!";
const DAY = 864e5;
const rnd = (n: number) => Math.floor(Math.random() * n);

const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const PRODUITS = [
  ["Café express", "Boissons", 1.2, 80], ["Cappuccino", "Boissons", 1.8, 60], ["Thé à la menthe", "Boissons", 1.0, 60],
  ["Jus d'orange", "Boissons", 2.0, 40], ["Eau minérale 50cl", "Boissons", 0.8, 100], ["Boisson gazeuse", "Boissons", 1.5, 70],
  ["Croissant", "Viennoiseries", 1.2, 50], ["Croissant au chocolat", "Viennoiseries", 1.5, 40],
  ["Sandwich thon", "Sandwichs", 3.5, 35], ["Sandwich poulet", "Sandwichs", 4.0, 30], ["Panini fromage", "Sandwichs", 3.0, 8],
  ["Chips", "Snacks", 1.0, 60], ["Barre chocolatée", "Snacks", 1.3, 45], ["Gaufrette", "Snacks", 0.7, 0],
] as const;

async function main() {
  await prisma.$transaction([
    prisma.ligneCommande.deleteMany(), prisma.commande.deleteMany(), prisma.historique.deleteMany(),
    prisma.recharge.deleteMany(), prisma.pointFidelite.deleteMany(), prisma.abonnement.deleteMany(),
    prisma.stock.deleteMany(), prisma.produit.deleteMany(), prisma.offreBonus.deleteMany(), prisma.user.deleteMany(),
  ]);
  const hash = await bcrypt.hash(PASSWORD, 10);

  const mk = (prenom: string, nom: string, email: string, role: Role, extra = {}) =>
    prisma.user.create({
      data: { prenom, nom, email, role, motDePasse: hash, ...extra, abonnement: { create: { solde: 0 } }, pointFidelite: { create: {} } },
    });

  await mk("Sami", "Gharbi", "staff@itbs.tn", "PERSONNEL", { roleBuvette: "Responsable" });
  await mk("Admin", "ITBS", "admin@itbs.tn", "ADMIN");
  const ens = await mk("Karim", "Ben Salah", "enseignant@itbs.tn", "ENSEIGNANT", { codeEnseignant: "ENS-014" });
  const etudiants = [await mk("Yasmine", "Trabelsi", "etudiant@itbs.tn", "ETUDIANT", { matricule: "ITBS-2024-001" })];
  for (const [p, n] of [["Aymen", "Jlassi"], ["Ines", "Mejri"], ["Omar", "Hamdi"], ["Salma", "Dridi"], ["Firas", "Zouari"]])
    etudiants.push(await mk(p, n, `${p.toLowerCase()}@itbs.tn`, "ETUDIANT"));

  const produits: Produit[] = [];
  for (const [nom, categorie, prix, q] of PRODUITS) {
    produits.push(
      await prisma.produit.create({
        data: {
          nom,
          categorie,
          prix,
          image: `/produits/${slug(nom)}.jpg`,
          stock: { create: { quantite: q, seuilAlerte: 10 } },
        },
      })
    );
  }

  const fin = new Date(Date.now() + 60 * DAY);
  await prisma.offreBonus.createMany({
    data: [
      { type: "REDUCTION", titre: "Fidèle : −10 %", description: "10 % de réduction dès 5 commandes et 3 DT d'achat.", valeur: 10, seuilDepense: 3, nbCommandesMin: 5, dateFin: fin },
      { type: "BONUS_RECHARGE", titre: "Bonus recharge 10 %", description: "10 % offerts pour toute recharge d'au moins 20 DT.", valeur: 10, seuilDepense: 20, dateFin: fin },
      { type: "PRODUIT_OFFERT", titre: "Le moins cher offert", description: "Pour toute commande de 8 DT ou plus.", valeur: 0, seuilDepense: 8, dateFin: fin },
    ],
  });

  // Historique de ventes sur 14 jours (pics à 10h et 12h30) pour alimenter les statistiques
  for (const u of etudiants.concat(ens)) {
    const recharge = 20 + rnd(5) * 10;
    const abo = await prisma.abonnement.findUniqueOrThrow({ where: { userId: u.id } });
    let depense = 0;
    const nb = 6 + rnd(10);
    for (let i = 0; i < nb; i++) {
      const date = new Date(Date.now() - (1 + rnd(13)) * DAY);
      const pic = Math.random() < 0.6;
      date.setHours(pic ? 10 : 12 + rnd(2), rnd(40), 0, 0);
      const choix = Array.from({ length: 1 + rnd(3) }, () => produits[rnd(produits.length)]);
      const lignes = choix.map((p) => ({ produitId: p.id, quantite: 1, prixUnitaire: p.prix, sousTotal: p.prix }));
      const total = lignes.reduce((s, l) => s + l.sousTotal, 0);
      depense += total;
      await prisma.commande.create({
        data: { userId: u.id, dateCommande: date, statut: "RECUPEREE", montantTotal: total, tempsAttenteEstime: 2 + rnd(8), lignes: { create: lignes } },
      });
    }
    const solde = Math.max(2, Math.round((recharge - depense + 15) * 1000) / 1000);
    await prisma.abonnement.update({ where: { id: abo.id }, data: { solde } });
    await prisma.recharge.create({
      data: {
        abonnementId: abo.id,
        montant: recharge,
        modePaiement: Math.random() < 0.5 ? "ESPECES" : "EN_LIGNE",
        dateRecharge: new Date(Date.now() - 13 * DAY),
      },
    });
    await prisma.pointFidelite.update({
      where: { userId: u.id },
      data: { points: Math.floor(depense), niveau: depense >= 500 ? "OR" : depense >= 150 ? "ARGENT" : "BRONZE" },
    });
  }

  console.log(`Seed terminé. Comptes de démo (mot de passe : ${PASSWORD})
  Personnel   : staff@itbs.tn
  Admin       : admin@itbs.tn
  Étudiant    : etudiant@itbs.tn
  Enseignant  : enseignant@itbs.tn`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());