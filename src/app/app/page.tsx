import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ventesParProduit } from "@/lib/services";
import { recommandationsMl } from "@/lib/ml";
import { dt } from "@/lib/utils";
import { AutoRefresh } from "@/components/AutoRefresh";
import { OrderTicket } from "@/components/OrderTicket";
import { PageHeader, Stat } from "@/components/ui";

export default async function Accueil() {
  const user = await requireUser();
  const [abo, pf, actives, ventes, ml] = await Promise.all([
    prisma.abonnement.findUnique({ where: { userId: user.id } }),
    prisma.pointFidelite.findUnique({ where: { userId: user.id } }),
    prisma.commande.findMany({
      where: { userId: user.id, statut: { in: ["NOUVELLE", "EN_PREPARATION", "PRETE"] } },
      include: { lignes: { include: { produit: true } } },
      orderBy: { dateCommande: "desc" },
    }),
    ventesParProduit(),
    recommandationsMl(user.id, 4), // null si l'API ML est éteinte
  ]);
  const solde = abo?.solde ?? 0;

  // Solution de repli (sans ML) : produits populaires et abordables avec le solde
  const produits = await prisma.produit.findMany({
    where: { disponible: true, prix: { lte: solde } },
    include: { stock: true },
  });
  const reco = produits
    .filter((p) => (p.stock?.quantite ?? 0) > 0)
    .sort((a, b) => (ventes.get(b.id) ?? 0) - (ventes.get(a.id) ?? 0))
    .slice(0, 4);

  return (
    <>
      <AutoRefresh />
      <PageHeader
        title={`Bonjour ${user.prenom}`}
        sub="Préparez votre commande avant la pause."
        action={<Link href="/app/menu" className="btn-primary">Commander</Link>}
      />
      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <Stat label="Solde disponible" value={dt(solde)} tone={solde < 2 ? "tomato" : "brand"} hint={solde < 2 ? "Pensez à recharger" : undefined} />
        <Stat label="Points de fidélité" value={String(pf?.points ?? 0)} />
        <Stat label="Niveau" value={pf?.niveau ?? "BRONZE"} tone="saffron" />
      </div>

      <h2 className="mb-3 font-display text-xl font-bold">Commandes en cours</h2>
      {actives.length === 0 ? (
        <p className="mb-8 text-ink/60">Aucune commande en cours.</p>
      ) : (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {actives.map((c) => <OrderTicket key={c.id} c={c} />)}
        </div>
      )}

      <h2 className="mb-3 font-display text-xl font-bold">Recommandé pour vous</h2>
      {ml?.recommandations?.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {ml.recommandations.map((r) => (
            <li key={r.produit} className="card p-4">
              <p className="font-semibold">{r.produit}</p>
              <p className="text-sm text-ink/60">{dt(r.prix)}</p>
              <p className="mt-1 text-xs text-ink/50">{r.raison}</p>
            </li>
          ))}
        </ul>
      ) : ml?.message ? (
        <p className="text-ink/60">{ml.message}</p>
      ) : reco.length === 0 ? (
        <p className="text-ink/60">Rechargez votre abonnement pour voir des suggestions.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {reco.map((p) => (
            <li key={p.id} className="card p-4">
              <p className="font-semibold">{p.nom}</p>
              <p className="text-sm text-ink/60">{dt(p.prix)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}