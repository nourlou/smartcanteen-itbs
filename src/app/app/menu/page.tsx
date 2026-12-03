import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ventesParProduit } from "@/lib/services";
import { MenuClient, type MenuProduit } from "@/components/MenuClient";
import { PageHeader } from "@/components/ui";

export default async function MenuPage() {
  const user = await requireUser();
  const [abo, produits, ventes] = await Promise.all([
    prisma.abonnement.findUnique({ where: { userId: user.id } }),
    prisma.produit.findMany({ include: { stock: true }, orderBy: [{ categorie: "asc" }, { nom: "asc" }] }),
    ventesParProduit(),
  ]);
  const solde = abo?.solde ?? 0;
  const top = new Set([...ventes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id));

  const data: MenuProduit[] = produits.map((p) => {
    const reste = p.stock?.quantite ?? 0;
    const etat = !p.disponible || reste <= 0 ? "INDISPONIBLE" : reste <= (p.stock?.seuilAlerte ?? 10) ? "PRESQUE_EPUISE" : "DISPONIBLE";
    return {
  id: p.id, nom: p.nom, description: p.description, prix: p.prix, categorie: p.categorie,
  image: p.image, etat, reste,
  recommande: etat !== "INDISPONIBLE" && p.prix <= solde && top.has(p.id),
};
  });

  return (
    <>
      <PageHeader title="Menu" sub="Les disponibilités sont mises à jour en direct." />
      <MenuClient produits={data} solde={solde} />
    </>
  );
}
