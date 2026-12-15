import { prisma } from "@/lib/prisma";
import { segmentsMl } from "@/lib/ml";
import { dt, jour } from "@/lib/utils";
import { Empty, PageHeader } from "@/components/ui";

export default async function ClientsStaff() {
  const groupes = await prisma.commande.groupBy({
    by: ["userId"], where: { statut: { not: "ANNULEE" } },
    _sum: { montantTotal: true }, _count: { _all: true }, _max: { dateCommande: true },
    orderBy: { _sum: { montantTotal: "desc" } }, take: 20,
  });
  const ids = groupes.map((g) => g.userId);
  const [users, lignes] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: ids } }, include: { abonnement: true, pointFidelite: true } }),
    prisma.ligneCommande.findMany({
      where: { commande: { userId: { in: ids }, statut: { not: "ANNULEE" } } },
      include: { produit: true, commande: { select: { userId: true } } },
    }),
  ]);

  // Segments ML : un seul appel pour tous les clients (null si l'API ML est éteinte)
  const segs = await segmentsMl(
    groupes.map((g) => {
      const u = users.find((x) => x.id === g.userId);
      const dernier = g._max.dateCommande;
      return {
        depense_DT: g._sum.montantTotal ?? 0,
        commandes: g._count._all,
        solde_DT: u?.abonnement?.solde ?? 0,
        recence_jours: dernier ? Math.max(0, Math.floor((Date.now() - dernier.getTime()) / 864e5)) : 0,
      };
    })
  );

  const fav = (uid: string) => {
    const m = new Map<string, number>();
    lignes
      .filter((l) => l.commande.userId === uid)
      .forEach((l) => m.set(l.produit.nom, (m.get(l.produit.nom) ?? 0) + l.quantite));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n]) => n).join(", ") || "—";
  };

  return (
    <>
      <PageHeader
        title="Meilleurs clients"
        sub="Classés par montant dépensé : fréquence d'achat, produits préférés, niveau de fidélité et segment ML."
      />
      {groupes.length === 0 ? (
        <Empty>Les statistiques apparaîtront après les premières commandes.</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="text-left text-ink/50">
                <th className="p-3 font-medium">Client</th>
                <th className="p-3 font-medium">Dépensé</th>
                <th className="p-3 font-medium">Commandes</th>
                <th className="p-3 font-medium">Dernier achat</th>
                <th className="p-3 font-medium">Préférés</th>
                <th className="p-3 font-medium">Niveau</th>
                <th className="p-3 font-medium">Segment (ML)</th>
                <th className="p-3 font-medium">Solde</th>
              </tr>
            </thead>
            <tbody>
              {groupes.map((g, i) => {
                const u = users.find((x) => x.id === g.userId);
                if (!u) return null;
                const s = segs?.[i];
                return (
                  <tr key={g.userId} className="border-t border-ink/10">
                    <td className="p-3">
                      <p className="font-semibold">{u.prenom} {u.nom}</p>
                      <p className="text-xs text-ink/50">{u.email}</p>
                    </td>
                    <td className="p-3 font-semibold tabular-nums">{dt(g._sum.montantTotal ?? 0)}</td>
                    <td className="p-3 tabular-nums">{g._count._all}</td>
                    <td className="p-3">{g._max.dateCommande ? jour(g._max.dateCommande) : "—"}</td>
                    <td className="p-3">{fav(u.id)}</td>
                    <td className="p-3">
                      <span className="rounded-full bg-saffron-soft px-2.5 py-0.5 text-xs font-semibold">
                        {u.pointFidelite?.niveau ?? "BRONZE"}
                      </span>
                    </td>
                    <td className="p-3">
                      {s ? (
                        <span title={s.action} className="rounded-full bg-ink/10 px-2.5 py-0.5 text-xs font-semibold">
                          {s.segment}
                        </span>
                      ) : (
                        <span className="text-ink/40">—</span>
                      )}
                    </td>
                    <td className="p-3 tabular-nums">{dt(u.abonnement?.solde ?? 0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}