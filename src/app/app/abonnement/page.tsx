import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { dt, jour, heure } from "@/lib/utils";
import { RechargeForm } from "@/components/RechargeForm";
import { Empty, PageHeader, Stat } from "@/components/ui";

export default async function Abonnement() {
  const user = await requireUser();
  const abo = await prisma.abonnement.findUnique({
    where: { userId: user.id }, include: { recharges: { orderBy: { dateRecharge: "desc" }, take: 30 } },
  });
  return (
    <>
      <PageHeader title="Mon abonnement" sub="Rechargez selon votre budget : chaque commande est débitée automatiquement." />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Solde" value={dt(abo?.solde ?? 0)} tone="brand" />
        <Stat label="Statut" value={abo?.statut === "ACTIF" ? "Actif" : "Suspendu"} />
        <Stat label="Abonné depuis" value={abo ? jour(abo.dateSouscription) : "—"} />
      </div>
      <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
        <RechargeForm />
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Historique des recharges</h2>
          {!abo?.recharges.length ? <Empty>Aucune recharge pour le moment.</Empty> : (
            <div className="card divide-y divide-ink/10">
              {abo.recharges.map((r) => (
                <div key={r.id} className="flex justify-between p-4 text-sm">
                  <span>{jour(r.dateRecharge)} {heure(r.dateRecharge)} <span className="text-ink/50">· {r.modePaiement === "ESPECES" ? "Caisse" : "En ligne"}</span></span>
                  <span className="font-semibold tabular-nums">+{dt(r.montant)}{r.bonus > 0 && <span className="ml-1 text-brand">+{dt(r.bonus)} bonus</span>}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
