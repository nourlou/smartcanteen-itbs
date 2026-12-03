import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { NIVEAU_SEUILS } from "@/lib/services";
import { OFFRE_LABEL, dt, jour } from "@/lib/utils";
import { Bar, Empty, PageHeader, Stat } from "@/components/ui";

export default async function Fidelite() {
  const user = await requireUser();
  const now = new Date();
  const [pf, commandes, offres] = await Promise.all([
    prisma.pointFidelite.findUnique({ where: { userId: user.id } }),
    prisma.commande.findMany({ where: { userId: user.id, statut: { not: "ANNULEE" } }, include: { lignes: { include: { produit: true } } } }),
    prisma.offreBonus.findMany({ where: { actif: true, dateFin: { gte: now } }, orderBy: { dateFin: "asc" } }),
  ]);
  const points = pf?.points ?? 0;
  const prochain = points >= NIVEAU_SEUILS.OR ? null : points >= NIVEAU_SEUILS.ARGENT ? { n: "Or", s: NIVEAU_SEUILS.OR } : { n: "Argent", s: NIVEAU_SEUILS.ARGENT };
  const total = commandes.reduce((s, c) => s + c.montantTotal, 0);
  const fav = new Map<string, number>();
  commandes.forEach((c) => c.lignes.forEach((l) => fav.set(l.produit.nom, (fav.get(l.produit.nom) ?? 0) + l.quantite)));
  const top = [...fav.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <>
      <PageHeader title="Fidélité & offres" sub="1 point par dinar dépensé. Les offres s'appliquent automatiquement quand vous remplissez leurs conditions." />
      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <Stat label="Points" value={String(points)} />
        <Stat label="Niveau" value={pf?.niveau ?? "BRONZE"} tone="saffron" hint={prochain ? `${prochain.s - points} pts avant ${prochain.n}` : "Niveau maximum"} />
        <Stat label="Commandes" value={String(commandes.length)} />
        <Stat label="Panier moyen" value={commandes.length ? dt(total / commandes.length) : "—"} />
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Offres en cours</h2>
          {offres.length === 0 ? <Empty>Aucune offre pour le moment.</Empty> : (
            <ul className="space-y-3">{offres.map((o) => (
              <li key={o.id} className="card border-l-4 !border-l-saffron p-4">
                <p className="font-semibold">{o.titre} <span className="ml-1 rounded-full bg-saffron-soft px-2 py-0.5 text-xs">{OFFRE_LABEL[o.type]}</span></p>
                <p className="text-sm text-ink/65">{o.description}</p>
                <p className="mt-1 text-xs text-ink/50">
                  {o.seuilDepense ? `Dès ${dt(o.seuilDepense)} · ` : ""}{o.nbCommandesMin ? `Après ${o.nbCommandesMin} commandes · ` : ""}jusqu'au {jour(o.dateFin)}
                </p>
              </li>))}</ul>
          )}
        </section>
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Vos produits préférés</h2>
          {top.length === 0 ? <Empty>Passez une première commande pour voir vos statistiques.</Empty> : (
            <div className="card space-y-3 p-4">{top.map(([n, q]) => <Bar key={n} label={n} value={q} max={top[0][1]} sub={`${q} fois`} />)}</div>
          )}
        </section>
      </div>
    </>
  );
}
