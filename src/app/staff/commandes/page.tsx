import { prisma } from "@/lib/prisma";
import { changerStatut } from "@/lib/actions/staff";
import { AutoRefresh } from "@/components/AutoRefresh";
import { OrderTicket } from "@/components/OrderTicket";
import { PageHeader } from "@/components/ui";

const COLS = [
  { statut: "NOUVELLE", titre: "Nouvelles", next: "EN_PREPARATION", cta: "Commencer" },
  { statut: "EN_PREPARATION", titre: "En préparation", next: "PRETE", cta: "Marquer prête" },
  { statut: "PRETE", titre: "Prêtes", next: "RECUPEREE", cta: "Remise au client" },
] as const;

export default async function CommandesStaff() {
  const since = new Date(); since.setHours(0, 0, 0, 0);
  const commandes = await prisma.commande.findMany({
    where: { dateCommande: { gte: since }, statut: { in: ["NOUVELLE", "EN_PREPARATION", "PRETE"] } },
    include: { lignes: { include: { produit: true } }, user: true }, orderBy: { dateCommande: "asc" },
  });
  return (
    <>
      <AutoRefresh every={5} />
      <PageHeader title="Commandes en direct" sub="La page se met à jour toutes les 5 secondes." />
      <div className="grid gap-6 lg:grid-cols-3">
        {COLS.map((col) => {
          const liste = commandes.filter((c) => c.statut === col.statut);
          return (
            <section key={col.statut} aria-label={col.titre}>
              <h2 className="mb-3 font-display text-lg font-bold">{col.titre} <span className="text-ink/40">({liste.length})</span></h2>
              <div className="space-y-4">
                {liste.length === 0 && <p className="text-sm text-ink/50">Rien ici pour le moment.</p>}
                {liste.map((c) => (
                  <OrderTicket key={c.id} c={c} actions={<>
                    <form action={changerStatut.bind(null, c.id, col.next)}><button className="btn-primary !py-1.5">{col.cta}</button></form>
                    {col.statut === "NOUVELLE" && <form action={changerStatut.bind(null, c.id, "ANNULEE")}><button className="btn-ghost !py-1.5 !text-tomato">Annuler et rembourser</button></form>}
                  </>} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
