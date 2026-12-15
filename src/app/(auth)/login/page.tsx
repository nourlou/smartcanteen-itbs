import Link from "next/link";
import { redirect } from "next/navigation";
import { Gift, Timer, Wallet } from "lucide-react";
import { ActionForm } from "@/components/ActionForm";
import { EmailInput, PasswordInput, SubmitButton } from "@/components/AuthParts";
import { login } from "@/lib/actions/auth";
import { getUser } from "@/lib/auth";
import { isStaff } from "@/lib/jwt";

const AVANTAGES = [
  { icon: Wallet, titre: "Un solde prépayé", texte: "Rechargez le montant de votre choix, fini la monnaie à rendre." },
  { icon: Timer, titre: "Zéro file d'attente", texte: "Commandez avant la pause et suivez la préparation en direct." },
  { icon: Gift, titre: "Des avantages à chaque commande", texte: "Points de fidélité, bonus de recharge et offres personnalisées." },
];

function Logo({ clair = false }: { clair?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand font-display text-lg font-bold text-white">SC</span>
      <div className="leading-tight">
        <p className={`font-display text-lg font-bold ${clair ? "text-white" : "text-ink"}`}>SmartCanteen</p>
        <p className={`text-xs ${clair ? "text-white/60" : "text-ink/50"}`}>Buvette ITBS</p>
      </div>
    </div>
  );
}

export default async function LoginPage() {
  const user = await getUser(); // vérifie en base : un cookie périmé est ignoré
  if (user) redirect(isStaff(user.role) ? "/staff" : "/app");

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* ───── Panneau de marque (masqué sur mobile) ───── */}
      <aside className="relative hidden overflow-hidden bg-charcoal p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-saffron/15 blur-3xl" />

        <div className="relative"><Logo clair /></div>

        <div className="relative max-w-md">
          <h1 className="font-display text-4xl font-bold leading-tight xl:text-5xl">
            Votre pause est trop courte pour faire la queue.
          </h1>
          <ul className="mt-10 space-y-5">
            {AVANTAGES.map(({ icon: Icon, titre, texte }) => (
              <li key={titre} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/10 text-saffron">
                  <Icon size={20} aria-hidden />
                </span>
                <div>
                  <p className="font-semibold">{titre}</p>
                  <p className="text-sm text-white/65">{texte}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Aperçu d'une commande */}
        <div className="relative max-w-sm rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
          <div className="flex items-center justify-between">
            <p className="font-display text-2xl font-bold">#A4F2</p>
            <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-semibold">En préparation</span>
          </div>
          <div className="mt-4 flex gap-1" aria-hidden>
            <span className="h-1.5 flex-1 rounded-full bg-brand" />
            <span className="h-1.5 flex-1 rounded-full bg-brand" />
            <span className="h-1.5 flex-1 rounded-full bg-white/15" />
            <span className="h-1.5 flex-1 rounded-full bg-white/15" />
          </div>
          <p className="mt-3 text-sm text-white/65">Prête dans environ 4 min · payée avec votre solde</p>
        </div>
      </aside>

      {/* ───── Formulaire ───── */}
      <section className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden"><Logo /></div>

          <h2 className="font-display text-3xl font-bold">Bon retour 👋</h2>
          <p className="mb-8 mt-2 text-ink/60">Connectez-vous pour commander et suivre votre solde.</p>

          <ActionForm action={login} className="space-y-5">
            <div>
              <label className="label" htmlFor="email">Adresse e-mail</label>
              <EmailInput />
            </div>
            <div>
              <label className="label" htmlFor="pwd">Mot de passe</label>
              <PasswordInput />
            </div>
            <SubmitButton>Se connecter</SubmitButton>
          </ActionForm>

          <div className="my-8 flex items-center gap-3 text-xs uppercase tracking-wide text-ink/40" aria-hidden>
            <span className="h-px flex-1 bg-ink/15" /> ou <span className="h-px flex-1 bg-ink/15" />
          </div>

          <p className="text-center text-sm text-ink/70">
            Pas encore de compte ?{" "}
            <Link href="/register" className="font-semibold text-brand underline-offset-4 hover:underline">
              Créer un compte
            </Link>
          </p>
        </div>

        <p className="mt-12 text-xs text-ink/40">© {new Date().getFullYear()} ITBS · SmartCanteen</p>
      </section>
    </main>
  );
}