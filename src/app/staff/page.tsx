import { getDashboard } from "@/lib/stats";
import { dt } from "@/lib/utils";
import { Bar, PageHeader, Stat } from "@/components/ui";

export default async function Dashboard() {
  const s = await getDashboard(14);
  const maxJour = Math.max(...s.parJour.map(([, v]) => v), 1);
  const maxHeure = Math.max(...s.parHeure.map(([, v]) => v), 1);
  const maxVendus = s.classement[0]?.vendus ?? 1;

  return (
    <>
      <PageHeader title="Tableau de bord" sub={`Activité des ${s.jours} derniers jours.`} />

      <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Commandes aujourd'hui" value={String(s.nbAujourdhui)} hint={`${s.nbCommandes} sur ${s.jours} jours`} />
        <Stat label="Chiffre d'affaires" value={dt(s.ca)} tone="brand" hint={`${dt(s.caAujourdhui)} aujourd'hui`} />
        <Stat label="Panier moyen" value={dt(s.panierMoyen)} />
        <Stat label="Attente moyenne" value={`${s.attenteMoy.toFixed(1)} min`} />
        <Stat label="Recharges encaissées" value={dt(s.totalRecharges)} hint={`dont ${dt(s.totalBonus)} de bonus offerts`} />
        <Stat label="Soldes des abonnements" value={dt(s.soldesTotaux)} hint={`${s.nbClients} clients`} />
        <Stat label="Dépense moyenne / client" value={dt(s.depenseMoyenneClient)} />
        <Stat label="Taux de rupture" value={`${s.tauxRupture.toFixed(0)} %`} tone={s.tauxRupture > 15 ? "tomato" : undefined} hint={`${s.ruptures} produit(s) en rupture`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-display text-lg font-bold">Évolution des ventes</h2>
          <div className="flex h-40 items-end gap-1" role="img" aria-label="Ventes par jour">
            {s.parJour.map(([d, v]) => (
              <div key={d} className="group flex flex-1 flex-col items-center justify-end gap-1" title={`${d} : ${dt(v)}`}>
                <div className="w-full rounded-t bg-brand" style={{ height: `${(v / maxJour) * 100}%`, minHeight: v ? 3 : 1 }} />
                <span className="text-[10px] text-ink/50">{d.slice(3)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-display text-lg font-bold">Heures de forte demande</h2>
          <div className="space-y-2">
            {s.parHeure.map(([h, n]) => <Bar key={h} label={`${h}h – ${h + 1}h`} value={n} max={maxHeure} sub={`${n} cmd`} />)}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-display text-lg font-bold">Produits populaires</h2>
          <div className="space-y-2">{s.classement.slice(0, 8).map((p) => <Bar key={p.id} label={p.nom} value={p.vendus} max={maxVendus} sub={`${p.vendus} vendus`} />)}</div>
        </section>

        <section className="card p-5">
          <h2 className="mb-1 font-display text-lg font-bold">Quantités à préparer demain</h2>
          <p className="mb-4 text-sm text-ink/60">Moyenne journalière des ventes + 10 % de marge.</p>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-ink/50"><th className="pb-2 font-medium">Produit</th><th className="pb-2 text-right font-medium">À préparer</th><th className="pb-2 text-right font-medium">En stock</th></tr></thead>
            <tbody>{s.classement.slice(0, 8).map((p) => (
              <tr key={p.id} className="border-t border-ink/10">
                <td className="py-1.5">{p.nom}</td><td className="text-right font-semibold tabular-nums">{p.aPreparer}</td>
                <td className={`text-right tabular-nums ${p.stock < p.aPreparer ? "font-semibold text-tomato" : ""}`}>{p.stock}</td>
              </tr>))}</tbody>
          </table>
        </section>
      </div>
    </>
  );
}
