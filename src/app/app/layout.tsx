import { Shell } from "@/components/Shell";
import { requireUser } from "@/lib/auth";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <Shell user={user} nav={[
      { href: "/app", label: "Accueil", icon: "LayoutDashboard", exact: true },
      { href: "/app/menu", label: "Menu & commande", icon: "ShoppingBag" },
      { href: "/app/commandes", label: "Mes commandes", icon: "ReceiptText" },
      { href: "/app/abonnement", label: "Abonnement", icon: "Wallet" },
      { href: "/app/fidelite", label: "Fidélité & offres", icon: "Gift" },
    ]}>{children}</Shell>
  );
}
