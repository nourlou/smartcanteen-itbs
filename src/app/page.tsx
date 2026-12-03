import Link from "next/link";
import { ChefHat, Wallet, Timer } from "lucide-react";
import { OrderTicket } from "@/components/OrderTicket";

const demo = {
  id: "000000A4F2", statut: "EN_PREPARATION", montantTotal: 3.2, remise: 0.4, tempsAttenteEstime: 4,
  dateCommande: new Date(), lignes: [
    { id: "1", quantite: 1, produit: { nom: "Croissant au chocolat" } },
    { id: "2", quantite: 1, produit: { nom: "Jus d'orange" } },
  ],
};

export default function Home() {
  return (
    <main>
      <header className="mx-auto flex max-w-6xl items-center justify-between p-4">
        <span className="font-display text-xl font-bold text-brand-dark">SmartCanteen <span className="text-ink/50">ITBS</span></span>
        <nav className="flex gap-2"><Link href="/login" className="btn-ghost">Connexion</Link><Link href="/register" className="btn-primary">Créer un compte</Link></nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div>
          <h1 className="font-display text-4xl font-bold leading-tight md:text-6xl">Votre pause est trop courte pour faire la queue.</h1>
          <p className="mt-5 max-w-prose text-lg text-ink/70">Commandez depuis votre téléphone, payez avec votre solde prépayé et récupérez votre ticket quand il est prêt. Plus de monnaie à rendre, plus de file au comptoir.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/register" className="btn-primary !px-6 !py-3">Commencer</Link><Link href="/login" className="btn-ghost !px-6 !py-3">J'ai déjà un compte</Link></div>
        </div>
        <div className="mx-auto w-full max-w-xs rotate-2"><OrderTicket c={demo} /></div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 md:grid-cols-3">
        {[
          { i: Wallet, t: "Un abonnement, le montant que vous voulez", d: "Rechargez 5 ou 50 DT selon votre budget. Les bonus de recharge s'ajoutent automatiquement." },
          { i: Timer, t: "Une attente estimée avant de commander", d: "Suivez votre commande de « nouvelle » à « prête » et sachez combien de minutes il reste." },
          { i: ChefHat, t: "Pour le personnel : tout sur un écran", d: "Commandes en direct, stocks, quantités à préparer, statistiques et offres de fidélité." },
        ].map(({ i: I, t, d }) => (
          <div key={t} className="card p-5"><I className="mb-3 text-brand" aria-hidden /><h2 className="font-display text-lg font-semibold">{t}</h2><p className="mt-1 text-sm text-ink/65">{d}</p></div>
        ))}
      </section>
    </main>
  );
}
