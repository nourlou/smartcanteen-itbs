import { prisma } from "@/lib/prisma";
import { basculerDisponibilite, creerProduit, majStock } from "@/lib/actions/staff";
import { dt } from "@/lib/utils";
import { ActionForm } from "@/components/ActionForm";
import { PageHeader } from "@/components/ui";

export default async function ProduitsStaff() {
  const produits = await prisma.produit.findMany({ include: { stock: true }, orderBy: [{ categorie: "asc" }, { nom: "asc" }] });
  const categories = [
  ...new Set(["Boissons", "Viennoiseries", "Sandwichs", "Snacks", ...produits.map((p) => p.categorie)]),
].sort((a, b) => a.localeCompare(b, "fr"));
  return (
    <>
      <PageHeader title="Produits & stock" sub="Disponible, presque épuisé ou indisponible : l'état est calculé depuis le stock et le seuil d'alerte." />
      <div className="card mb-8 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead><tr className="text-left text-ink/50"><th className="p-3 font-medium">Produit</th><th className="p-3 font-medium">Prix</th><th className="p-3 font-medium">État</th><th className="p-3 font-medium">Stock</th><th className="p-3 font-medium">Menu</th></tr></thead>
          <tbody>{produits.map((p) => {
            const q = p.stock?.quantite ?? 0;
            const etat = !p.disponible || q <= 0 ? ["Indisponible", "bg-ink/10"] : q <= (p.stock?.seuilAlerte ?? 10) ? ["Presque épuisé", "bg-tomato-soft text-tomato"] : ["Disponible", "bg-emerald-100 text-emerald-800"];
            return (
              <tr key={p.id} className="border-t border-ink/10">
                <td className="p-3"><p className="font-semibold">{p.nom}</p><p className="text-xs text-ink/50">{p.categorie}</p></td>
                <td className="p-3 tabular-nums">{dt(p.prix)}</td>
                <td className="p-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${etat[1]}`}>{etat[0]}</span></td>
                <td className="p-3">
                  <ActionForm action={majStock} className="flex items-center gap-2">
                    <input type="hidden" name="produitId" value={p.id} />
                    <input aria-label={`Stock de ${p.nom}`} name="quantite" type="number" min={0} defaultValue={q} className="input !w-20" />
                    <button className="btn-ghost !py-1.5">OK</button>
                  </ActionForm>
                </td>
                <td className="p-3"><form action={basculerDisponibilite.bind(null, p.id, !p.disponible)}><button className="btn-ghost !py-1.5">{p.disponible ? "Retirer" : "Remettre"}</button></form></td>
              </tr>);
          })}</tbody>
        </table>
      </div>

      <ActionForm action={creerProduit} className="card max-w-2xl p-5">
        <h2 className="mb-4 font-display text-lg font-bold">Ajouter un produit</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label" htmlFor="n">Nom</label><input id="n" name="nom" required className="input" /></div>
<div>
  <label className="label" htmlFor="c">Catégorie</label>
  <select id="c" name="categorie" className="input">
    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
  </select>
</div>
<div>
  <label className="label" htmlFor="nc">Ou nouvelle catégorie (facultatif)</label>
  <input id="nc" name="nouvelleCategorie" placeholder="Ex : Desserts" className="input" />
</div>          <div><label className="label" htmlFor="p">Prix (DT)</label><input id="p" name="prix" type="number" step="0.05" min={0} required className="input" /></div>
          <div><label className="label" htmlFor="q">Quantité en stock</label><input id="q" name="quantite" type="number" min={0} defaultValue={20} className="input" /></div>
          <div><label className="label" htmlFor="s">Seuil d'alerte</label><input id="s" name="seuil" type="number" min={0} defaultValue={10} className="input" /></div>
          <div><label className="label" htmlFor="d">Description</label><input id="d" name="description" className="input" /></div>
        </div>
        <button className="btn-primary mt-4">Ajouter au menu</button>
      </ActionForm>
    </>
  );
}
