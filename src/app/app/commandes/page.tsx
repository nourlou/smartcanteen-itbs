import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { dt, jour, heure, numero } from "@/lib/utils";
import { AutoRefresh } from "@/components/AutoRefresh";
import { OrderTicket } from "@/components/OrderTicket";
import { Empty, PageHeader, StatutBadge, Stat } from "@/components/ui";

export default async function Commandes() {
  const user = await requireUser();
  const commandes = await prisma.commande.findMany({
    where: { userId: user.id }, orderBy: { dateCommande: "desc" }, take: 50,
    include: { lignes: { include: { produit: true } } },
  });
  const actives = commandes.filter((c) => ["NOUVELLE", "EN_PREPARATION", "PRETE"].includes(c.statut));
  const passees = commandes.filter((c) => !actives.includes(c));
  const depense = commandes.filter((c) => c.statut !== "ANNULEE").reduce((s, c) => s + c.montantTotal, 0);

  return (
    <>
      <AutoRefresh />
      <PageHeader title="Mes commandes" sub="Suivi en direct et historique de vos dépenses." />
      <div className="mb-6 grid gap-3 sm:grid-cols-2"><Stat label="Total dépensé" value={dt(depense)} /><Stat label="Commandes passées" value={String(commandes.length)} /></div>

      {actives.length > 0 && <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{actives.map((c) => <OrderTicket key={c.id} c={c} />)}</div>}

      <h2 className="mb-3 font-display text-xl font-bold">Historique</h2>
      {passees.length === 0 ? <Empty>Vos commandes terminées apparaîtront ici.</Empty> : (
        <div className="card divide-y divide-ink/10">
          {passees.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
              <div><p className="font-semibold">{numero(c.id)} <span className="font-normal text-ink/60">· {jour(c.dateCommande)} {heure(c.dateCommande)}</span></p>
                <p className="text-ink/60">{c.lignes.map((l) => `${l.quantite}× ${l.produit.nom}`).join(", ")}</p></div>
              <div className="flex items-center gap-3"><StatutBadge statut={c.statut} /><span className="font-semibold tabular-nums">{dt(c.montantTotal)}</span></div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
