import clsx from "clsx";
import { STATUT_LABEL } from "@/lib/utils";

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-bold">{title}</h1>
        {sub && <p className="mt-1 max-w-prose text-ink/60">{sub}</p>}
      </div>
      {action}
    </header>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "brand" | "saffron" | "tomato" }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-ink/60">{label}</p>
      <p className={clsx("mt-1 font-display text-2xl font-bold", tone === "brand" && "text-brand", tone === "saffron" && "text-saffron", tone === "tomato" && "text-tomato")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
    </div>
  );
}

const TONES: Record<string, string> = {
  NOUVELLE: "bg-saffron-soft text-ink",
  EN_PREPARATION: "bg-blue-100 text-blue-900",
  PRETE: "bg-emerald-100 text-emerald-800",
  RECUPEREE: "bg-ink/10 text-ink/70",
  ANNULEE: "bg-tomato-soft text-tomato",
};
export const StatutBadge = ({ statut }: { statut: string }) => (
  <span className={clsx("rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[statut])}>{STATUT_LABEL[statut]}</span>
);

export const Empty = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-xl border border-dashed border-ink/20 p-8 text-center text-ink/60">{children}</div>
);

export function Bar({ value, max, label, sub }: { value: number; max: number; label: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-28 shrink-0 truncate">{label}</span>
      <div className="h-2.5 flex-1 rounded-full bg-ink/10">
        <div className="h-full rounded-full bg-brand" style={{ width: `${max ? Math.max(3, (value / max) * 100) : 0}%` }} />
      </div>
      <span className="w-20 shrink-0 text-right tabular-nums text-ink/70">{sub ?? value}</span>
    </div>
  );
}
