import clsx from "clsx";
import { STATUTS, STATUT_LABEL, dt, heure, numero } from "@/lib/utils";
import { StatutBadge } from "./ui";

type T = {
  id: string; statut: string; montantTotal: number; remise: number; tempsAttenteEstime: number; dateCommande: Date;
  lignes: { id: string; quantite: number; produit: { nom: string } }[];
  user?: { prenom: string; nom: string };
};

export function OrderTicket({ c, actions }: { c: T; actions?: React.ReactNode }) {
  const step = STATUTS.indexOf(c.statut as (typeof STATUTS)[number]);
  return (
    <article className="ticket">
      <div className="p-4 pb-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-display text-3xl font-bold leading-none">{numero(c.id)}</p>
            <p className="mt-1 text-xs text-ink/60">{c.user ? `${c.user.prenom} ${c.user.nom} · ` : ""}{heure(c.dateCommande)}</p>
          </div>
          <StatutBadge statut={c.statut} />
        </div>
        {step >= 0 && (
          <ol className="mt-4 flex gap-1" aria-label={`Étape : ${STATUT_LABEL[c.statut]}`}>
            {STATUTS.map((s, i) => (
              <li key={s} className={clsx("h-1.5 flex-1 rounded-full", i <= step ? "bg-brand" : "bg-ink/10")} />
            ))}
          </ol>
        )}
      </div>
      <div className="ticket-cut" />
      <div className="p-4 pt-3">
        <ul className="space-y-0.5 text-sm">
          {c.lignes.map((l) => (
            <li key={l.id} className="flex justify-between"><span>{l.quantite} × {l.produit.nom}</span></li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="font-semibold tabular-nums">{dt(c.montantTotal)}{c.remise > 0 && <span className="ml-1 text-xs font-normal text-brand">(−{dt(c.remise)})</span>}</span>
          {(c.statut === "NOUVELLE" || c.statut === "EN_PREPARATION") && <span className="text-ink/60">≈ {c.tempsAttenteEstime} min</span>}
        </div>
        {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
      </div>
    </article>
  );
}
