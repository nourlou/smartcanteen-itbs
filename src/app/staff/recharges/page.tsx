import { prisma } from "@/lib/prisma";
import { rechargeCaisse } from "@/lib/actions/staff";
import { dt, heure, jour } from "@/lib/utils";
import { ActionForm } from "@/components/ActionForm";
import { Empty, PageHeader } from "@/components/ui";

export default async function RechargesStaff({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [recentes, client] = await Promise.all([
    prisma.recharge.findMany({ orderBy: { dateRecharge: "desc" }, take: 20, include: { abonnement: { include: { user: true } } } }),
    q ? prisma.user.findFirst({ where: { email: q.toLowerCase() }, include: { abonnement: true } }) : null,
  ]);
  return (
    <>
      <PageHeader title="Caisse & recharges" sub="Enregistrez une recharge en espèces et vérifiez le solde d'un client." />
      <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
        <div className="space-y-4">
          <form className="card p-5">
            <label className="label" htmlFor="q">Vérifier le solde (e-mail)</label>
            <div className="flex gap-2"><input id="q" name="q" defaultValue={q} className="input" type="email" /><button className="btn-ghost">Chercher</button></div>
            {q && (client?.abonnement
              ? <p className="mt-3 text-sm"><strong>{client.prenom} {client.nom}</strong> — solde <strong className="text-brand">{dt(client.abonnement.solde)}</strong></p>
              : <p className="mt-3 text-sm text-tomato">Aucun client trouvé.</p>)}
          </form>
          <ActionForm action={rechargeCaisse} className="card p-5">
            <h2 className="mb-3 font-display text-lg font-bold">Nouvelle recharge</h2>
            <div className="space-y-3">
              <div><label className="label" htmlFor="e">E-mail du client</label><input id="e" name="email" type="email" defaultValue={q} required className="input" /></div>
              <div><label className="label" htmlFor="m">Montant (DT)</label><input id="m" name="montant" type="number" min={1} step="0.5" required className="input" /></div>
              <button className="btn-primary w-full">Enregistrer la recharge</button>
            </div>
          </ActionForm>
        </div>
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Dernières recharges</h2>
          {recentes.length === 0 ? <Empty>Aucune recharge enregistrée.</Empty> : (
            <div className="card divide-y divide-ink/10">{recentes.map((r) => (
              <div key={r.id} className="flex justify-between gap-2 p-4 text-sm">
                <span>{r.abonnement.user.prenom} {r.abonnement.user.nom} <span className="text-ink/50">· {jour(r.dateRecharge)} {heure(r.dateRecharge)} · {r.modePaiement === "ESPECES" ? "caisse" : "en ligne"}</span></span>
                <span className="font-semibold tabular-nums">+{dt(r.montant)}{r.bonus > 0 && <span className="ml-1 text-brand">+{dt(r.bonus)}</span>}</span>
              </div>))}</div>
          )}
        </section>
      </div>
    </>
  );
}
