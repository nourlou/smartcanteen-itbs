import { prisma } from "@/lib/prisma";
import { basculerOffre, creerOffre } from "@/lib/actions/staff";
import { OFFRE_LABEL, dt, jour } from "@/lib/utils";
import { ActionForm } from "@/components/ActionForm";
import { PageHeader } from "@/components/ui";

export default async function OffresStaff() {
  const offres = await prisma.offreBonus.findMany({ orderBy: { dateFin: "desc" }, include: { _count: { select: { commandes: true } } } });
  return (
    <>
      <PageHeader title="Offres & bonus" sub="Définissez des règles : seuil de dépense, nombre de commandes. Elles s'appliquent automatiquement aux clients éligibles." />
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-3">
          {offres.map((o) => (
            <li key={o.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{o.titre} <span className="ml-1 rounded-full bg-saffron-soft px-2 py-0.5 text-xs font-medium">{OFFRE_LABEL[o.type]}</span></p>
                <p className="text-sm text-ink/60">
                  {o.type !== "PRODUIT_OFFERT" ? `${o.valeur} % · ` : ""}{o.seuilDepense ? `dès ${dt(o.seuilDepense)} · ` : ""}{o.nbCommandesMin ? `après ${o.nbCommandesMin} cmd · ` : ""}fin {jour(o.dateFin)}
                </p>
                <p className="text-xs text-ink/50">Utilisée sur {o._count.commandes} commande(s)</p>
              </div>
              <form action={basculerOffre.bind(null, o.id, !o.actif)}><button className="btn-ghost">{o.actif ? "Désactiver" : "Activer"}</button></form>
            </li>
          ))}
        </ul>

        <ActionForm action={creerOffre} className="card h-fit p-5">
          <h2 className="mb-4 font-display text-lg font-bold">Nouvelle offre</h2>
          <div className="space-y-3">
            <div><label className="label" htmlFor="t">Type</label>
              <select id="t" name="type" className="input">{Object.entries(OFFRE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div><label className="label" htmlFor="ti">Titre</label><input id="ti" name="titre" required className="input" /></div>
            <div><label className="label" htmlFor="de">Description</label><input id="de" name="description" className="input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="v">Valeur (%)</label><input id="v" name="valeur" type="number" min={0} max={100} className="input" /></div>
              <div><label className="label" htmlFor="se">Seuil (DT)</label><input id="se" name="seuil" type="number" min={0} step="0.5" className="input" /></div>
              <div><label className="label" htmlFor="nb">Commandes min.</label><input id="nb" name="nbCommandes" type="number" min={0} className="input" /></div>
              <div><label className="label" htmlFor="j">Durée (jours)</label><input id="j" name="jours" type="number" min={1} defaultValue={30} className="input" /></div>
            </div>
            <button className="btn-primary w-full">Créer l'offre</button>
          </div>
        </ActionForm>
      </div>
    </>
  );
}
