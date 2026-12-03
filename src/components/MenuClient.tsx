"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState, useTransition } from "react";
import clsx from "clsx";
import { Minus, Plus, ShoppingBag, Sparkles, Utensils } from "lucide-react";
import { passerCommande } from "@/lib/actions/client";
import { dt } from "@/lib/utils";

export type MenuProduit = {
  id: string; nom: string; description: string | null; prix: number; categorie: string;
  image: string | null;
  etat: "DISPONIBLE" | "PRESQUE_EPUISE" | "INDISPONIBLE"; reste: number; recommande: boolean;
};

function ProductImage({ src, alt }: { src: string | null; alt: string }) {
  const [erreur, setErreur] = useState(false);
  return (
    <div className="relative -mx-4 -mt-4 mb-3 aspect-[4/3] overflow-hidden rounded-t-xl bg-ink/5">
      {src && !erreur ? (
        <Image
          src={src} alt={alt} fill onError={() => setErreur(true)}
          sizes="(min-width: 1280px) 280px, (min-width: 640px) 33vw, 100vw"
          className="object-cover"
        />
      ) : (
        <div className="grid h-full place-items-center text-ink/25"><Utensils size={36} aria-hidden /></div>
      )}
    </div>
  );
}

export function MenuClient({ produits, solde }: { produits: MenuProduit[]; solde: number }) {
  const [panier, setPanier] = useState<Record<string, number>>({});
  const [cat, setCat] = useState("Tout");
  const [msg, setMsg] = useState<{ error?: string; ok?: string; needsRecharge?: boolean }>();
  const [pending, start] = useTransition();

  const cats = useMemo(() => ["Tout", ...new Set(produits.map((p) => p.categorie))], [produits]);
  const lignes = produits.filter((p) => panier[p.id]);
  const total = lignes.reduce((s, p) => s + p.prix * panier[p.id], 0);

  const change = (p: MenuProduit, d: number) =>
    setPanier((c) => {
      const q = Math.min(p.reste, Math.max(0, (c[p.id] ?? 0) + d));
      const { [p.id]: _, ...rest } = c;
      return q ? { ...rest, [p.id]: q } : rest;
    });

  const commander = () =>
    start(async () => {
      const r = await passerCommande(lignes.map((p) => ({ produitId: p.id, quantite: panier[p.id] })));
      setMsg(r);
      if (r?.ok) setPanier({});
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <section>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Catégories">
          {cats.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
              className={clsx("rounded-full px-3.5 py-1.5 text-sm font-medium", cat === c ? "bg-brand text-white" : "bg-white ring-1 ring-ink/10 hover:bg-ink/5")}>
              {c}
            </button>
          ))}
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {produits.filter((p) => cat === "Tout" || p.categorie === cat).map((p) => {
            const off = p.etat === "INDISPONIBLE";
            return (
              <li key={p.id} className={clsx("card flex flex-col p-4", off && "opacity-55")}>
                <ProductImage src={p.image} alt={p.nom} />
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold leading-tight">{p.nom}</h3>
                  <span className="font-semibold tabular-nums">{dt(p.prix)}</span>
                </div>
                {p.description && <p className="mt-1 text-sm text-ink/60">{p.description}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  {p.recommande && <span className="inline-flex items-center gap-1 rounded-full bg-saffron-soft px-2 py-0.5 font-medium"><Sparkles size={12} aria-hidden /> Pour vous</span>}
                  {p.etat === "PRESQUE_EPUISE" && <span className="rounded-full bg-tomato-soft px-2 py-0.5 font-medium text-tomato">Plus que {p.reste}</span>}
                  {off && <span className="rounded-full bg-ink/10 px-2 py-0.5 font-medium">Indisponible</span>}
                </div>
                <div className="mt-auto flex items-center justify-end gap-2 pt-3">
                  {panier[p.id] ? (
                    <>
                      <button aria-label={`Retirer un ${p.nom}`} onClick={() => change(p, -1)} className="btn-ghost !p-2"><Minus size={16} /></button>
                      <span className="w-6 text-center font-semibold tabular-nums">{panier[p.id]}</span>
                      <button aria-label={`Ajouter un ${p.nom}`} onClick={() => change(p, 1)} className="btn-primary !p-2"><Plus size={16} /></button>
                    </>
                  ) : (
                    <button disabled={off} onClick={() => change(p, 1)} className="btn-ghost">Ajouter</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="card h-fit p-4 lg:sticky lg:top-8">
        <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold"><ShoppingBag size={20} aria-hidden /> Mon panier</h2>
        {lignes.length === 0 ? (
          <p className="text-sm text-ink/60">Ajoutez des produits pour préparer votre commande avant la pause.</p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {lignes.map((p) => (
              <li key={p.id} className="flex justify-between"><span>{panier[p.id]} × {p.nom}</span><span className="tabular-nums">{dt(p.prix * panier[p.id])}</span></li>
            ))}
          </ul>
        )}
        <div className="mt-4 space-y-1 border-t border-ink/10 pt-3 text-sm">
          <div className="flex justify-between"><span>Total</span><span className="font-semibold tabular-nums">{dt(total)}</span></div>
          <div className="flex justify-between text-ink/60"><span>Solde actuel</span><span className="tabular-nums">{dt(solde)}</span></div>
          {total > solde && <p className="text-tomato">Solde insuffisant pour ce panier.</p>}
        </div>
        <button onClick={commander} disabled={pending || lignes.length === 0} className="btn-primary mt-4 w-full">
          {pending ? "Envoi…" : "Payer avec mon solde"}
        </button>
        {msg?.error && <p role="alert" className="mt-3 rounded-lg bg-tomato-soft px-3 py-2 text-sm text-tomato">{msg.error} {msg.needsRecharge && <Link href="/app/abonnement" className="font-semibold underline">Recharger</Link>}</p>}
        {msg?.ok && <p role="status" className="mt-3 rounded-lg bg-emerald-100 px-3 py-2 text-sm text-emerald-800">{msg.ok} <Link href="/app/commandes" className="font-semibold underline">Suivre</Link></p>}
        <p className="mt-3 text-xs text-ink/50">Une offre applicable est appliquée automatiquement.</p>
      </aside>
    </div>
  );
}
