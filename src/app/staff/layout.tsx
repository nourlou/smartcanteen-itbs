import { Shell } from "@/components/Shell";
import { requireStaff } from "@/lib/auth";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return (
    <Shell user={user} nav={[
      { href: "/staff", label: "Tableau de bord", icon: "LayoutDashboard", exact: true },
      { href: "/staff/commandes", label: "Commandes", icon: "ChefHat" },
      { href: "/staff/recharges", label: "Caisse & recharges", icon: "Wallet" },
      { href: "/staff/produits", label: "Produits & stock", icon: "Boxes" },
      { href: "/staff/offres", label: "Offres & bonus", icon: "Percent" },
      { href: "/staff/clients", label: "Clients", icon: "Users" },
    ]}>{children}</Shell>
  );
}
